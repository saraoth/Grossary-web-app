import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc, addDoc, updateDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { ArrowLeft, ArrowRight, Loader2, Upload, Trash2, Package, RefreshCcw, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getConvertedPrices, formatPrice } from '../../lib/utils';

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    currency: 'USD',
    category: 'vegetables',
    quantity: '1',
    imageUrl: '',
    isDiscounted: false,
    discountPercentage: '0'
  });

  useEffect(() => {
    if (isEdit && id) {
      const getProduct = async () => {
        try {
          const docRef = doc(db, 'products', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setFormData({
              name: data.name,
              price: data.price.toString(),
              currency: data.currency || 'USD',
              category: data.category,
              quantity: data.quantity.toString(),
              imageUrl: data.imageUrl,
              isDiscounted: data.isDiscounted || false,
              discountPercentage: (data.discountPercentage || 0).toString()
            });
            setImagePreview(data.imageUrl);
          }
        } catch (error) {
          console.error('Fetch product failed:', error);
        } finally {
          setFetching(false);
        }
      };
      getProduct();
    }
  }, [id, isEdit]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaveStatus(i18n.language === 'ar' ? 'بدء الحفظ...' : 'Starting save process...');
    console.log('Form submission started');

    try {
      let finalImageUrl = formData.imageUrl;

      if (imageFile) {
        setSaveStatus(i18n.language === 'ar' ? 'جاري ضغط الصورة ومعالجتها...' : 'Optimizing and compressing image...');
        console.log('Original image size:', (imageFile.size / 1024).toFixed(2), 'KB');
        
        // Dynamic import for speed and code splitting
        const imageCompression = (await import('browser-image-compression')).default;
        
        const options = {
          maxSizeMB: 0.2, // Aim for under 200KB
          maxWidthOrHeight: 800, // Reasonable size for product thumbnails
          useWebWorker: true,
          initialQuality: 0.7
        };

        const compressedFile = await imageCompression(imageFile, options);
        console.log('Compressed image size:', (compressedFile.size / 1024).toFixed(2), 'KB');

        setSaveStatus(i18n.language === 'ar' ? 'جاري رفع الصورة المحسنة...' : 'Uploading optimized image...');
        setUploadProgress(10);
        const storageRef = ref(storage, `products/${Date.now()}_${compressedFile.name}`);
        
        const { uploadBytes } = await import('firebase/storage');
        const uploadResult = await uploadBytes(storageRef, compressedFile);
        console.log('Image uploaded successfully');
        setUploadProgress(90);
        
        finalImageUrl = await getDownloadURL(uploadResult.ref);
        console.log('Download URL obtained:', finalImageUrl);
        setUploadProgress(100);
      }

      const basePrice = parseFloat(formData.price);
      if (isNaN(basePrice) || basePrice < 0) {
        alert(i18n.language === 'ar' ? 'يرجى إدخال سعر صالح.' : 'Please enter a valid price.');
        setLoading(false);
        setSaveStatus(null);
        return;
      }

      setSaveStatus(i18n.language === 'ar' ? 'جاري حفظ البيانات في قاعدة البيانات...' : 'Saving product data to Firestore...');
      console.log('Saving to Firestore instance:', (db as any)._databaseId?.database || '(default)');
      
      const { usd: priceUSD, egp: priceEGP } = getConvertedPrices(basePrice, formData.currency);

      const productData = {
        name: formData.name,
        price: basePrice,
        currency: formData.currency,
        priceUSD,
        priceEGP,
        category: formData.category,
        quantity: parseInt(formData.quantity) || 0,
        imageUrl: finalImageUrl,
        updatedAt: serverTimestamp(),
        isDiscounted: formData.isDiscounted,
        discountPercentage: parseFloat(formData.discountPercentage) || 0
      };

      const quantityValue = parseFloat(formData.quantity);
      if (isNaN(quantityValue) || quantityValue < 0 || !Number.isInteger(quantityValue)) {
         alert(t('admin.products.validation_quantity'));
         setLoading(false);
         setSaveStatus(null);
         return;
      }

      if (!finalImageUrl) {
         alert(i18n.language === 'ar' ? 'يرجى تقديم صورة للمنتج.' : 'Please provide a product image.');
         setLoading(false);
         setSaveStatus(null);
         return;
      }

      if (isEdit && id) {
        console.log('Updating existing product:', id);
        await updateDoc(doc(db, 'products', id), productData);
      } else {
        console.log('Adding new product...');
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: serverTimestamp()
        });
      }

      console.log('Product saved successfully!');
      setSaveStatus(i18n.language === 'ar' ? 'تم الحفظ بنجاح!' : 'Saved successfully!');
      setSuccess(true);
      setTimeout(() => {
        navigate('/admin/dashboard/products');
      }, 1500);
    } catch (err: any) {
      console.error('CRITICAL SAVE ERROR:', err);
      console.error('Error Code:', err.code);
      console.error('Error Message:', err.message);
      
      setSaveStatus(null);
      
      let errorMsg = t('common.error');
      if (err.code === 'permission-denied') {
        errorMsg = i18n.language === 'ar' 
          ? 'تم رفض الوصول. يرجى التأكد من أنك تملك صلاحيات مسؤول.' 
          : 'Permission denied. Firestore security rules blocked the operation.';
      } else if (err.message) {
        errorMsg = `Error: ${err.message}`;
      }
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="flex flex-col items-center justify-center py-24 gap-4">
    <Loader2 className="w-8 h-8 text-brand-accent animate-spin" />
    <p className="text-[10px] font-black uppercase tracking-widest text-brand-muted">Fetching Inventory Data...</p>
  </div>;

  if (success) return (
    <div className="flex flex-col items-center justify-center py-24 gap-6">
      <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center border border-green-100 animate-bounce">
        <CheckCircle2 className="w-10 h-10 text-green-500" />
      </div>
      <div className="text-center">
        <h2 className="text-2xl font-black text-brand-ink tracking-tighter">Success!</h2>
        <p className="text-brand-muted font-medium">Redirecting you to the products list...</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-12">
      <button onClick={() => navigate(-1)} className="flex items-center gap-3 text-brand-muted hover:text-brand-accent transition-all font-black uppercase text-[10px] tracking-widest group">
        {i18n.language === 'ar' ? <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" /> : <ArrowLeft className="w-3 h-3 transition-transform group-hover:-translate-x-1" />} 
        {i18n.language === 'ar' ? 'الرجوع للمنتجات' : 'Back to Products'}
      </button>

      <div className="bg-white p-6 md:p-12 rounded-[2.5rem] border border-brand-line relative overflow-hidden shadow-sm">
        <div className="relative z-10">
          <header className="mb-12 text-center border-b border-brand-line pb-10">
            <span className="text-brand-accent font-black text-[10px] uppercase tracking-[0.2em] mb-3 block">System Inventory</span>
            <h2 className="text-3xl md:text-4xl font-black text-brand-ink tracking-tighter">
              {isEdit ? t('admin.products.edit_title') : t('admin.products.add_title')}
            </h2>
          </header>

          <form onSubmit={handleSubmit} className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
              <div className="md:col-span-2">
                 <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_img')}</label>
                 <div className="relative group cursor-pointer border-2 border-dashed border-brand-line rounded-[2rem] p-4 md:p-8 transition-all hover:border-brand-accent hover:bg-brand-bg text-center">
                    {imagePreview ? (
                      <div className="relative inline-block w-48 h-48 md:w-56 md:h-56 rounded-3xl overflow-hidden shadow-inner border border-brand-line">
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        <label htmlFor="image-input" className="absolute inset-0 bg-brand-ink/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white cursor-pointer backdrop-blur-sm">
                           <Upload className="w-8 h-8" />
                        </label>
                      </div>
                    ) : (
                      <label htmlFor="image-input" className="flex flex-col items-center gap-4 cursor-pointer py-12 md:py-16 text-brand-muted font-bold">
                         <div className="bg-brand-bg p-6 rounded-full border border-brand-line group-hover:bg-brand-accent-light group-hover:border-brand-accent transition-all text-brand-muted group-hover:text-brand-accent shadow-sm">
                           <Upload className="w-10 h-10" />
                         </div>
                         <span className="text-[11px] uppercase tracking-[0.2em] font-black">{t('admin.products.upload_btn')}</span>
                      </label>
                    )}
                    <input id="image-input" type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                 </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_name')}</label>
                <input required type="text" placeholder={t('admin.products.form_name')} value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-base font-bold tracking-tight shadow-sm active:scale-[0.99]" />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_price')}</label>
                <div className="flex gap-2">
                  <input required type="number" step="0.01" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} className="flex-grow px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-base font-medium tracking-tight" />
                  <select value={formData.currency} onChange={(e) => setFormData({...formData, currency: e.target.value})} className="w-32 px-4 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all font-black text-[12px] uppercase tracking-widest text-brand-ink cursor-pointer">
                    <option value="USD">USD</option>
                    <option value="EGP">EGP</option>
                  </select>
                </div>
                {formData.price && !isNaN(parseFloat(formData.price)) && (
                  <div className="mt-4 p-4 bg-brand-bg rounded-xl border border-brand-line flex items-center justify-between text-[11px] font-bold">
                    <div className="flex items-center gap-2 text-brand-muted uppercase tracking-widest">
                       <RefreshCcw className="w-3 h-3" />
                       {i18n.language === 'ar' ? 'المعادل التقريبي:' : 'Approximate Equivalent:'}
                    </div>
                    <div className="flex gap-4">
                       <span className={formData.currency === 'USD' ? 'text-brand-muted' : 'text-brand-accent'}>
                         {formatPrice(parseFloat(formData.price), formData.currency).egp}
                       </span>
                       <span className={formData.currency === 'EGP' ? 'text-brand-muted' : 'text-brand-accent'}>
                         {formatPrice(parseFloat(formData.price), formData.currency).usd}
                       </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_category')}</label>
                <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-[12px] font-black uppercase tracking-widest text-brand-ink cursor-pointer">
                  <option value="vegetables">{t('common.vegetables')}</option>
                  <option value="fruits">{t('common.fruits')}</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_stock')}</label>
                <input 
                  required 
                  type="number" 
                  min="1"
                  step="1"
                  value={formData.quantity} 
                  onChange={(e) => setFormData({...formData, quantity: e.target.value})} 
                  className="w-full px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-base font-medium tracking-tight" 
                />
              </div>

              <div className="md:col-span-2 space-y-6 bg-brand-bg/50 p-8 rounded-[2rem] border border-brand-line">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-brand-ink uppercase tracking-widest leading-none mb-1">{t('admin.promotions.form_active')}</h3>
                    <p className="text-[10px] text-brand-muted font-medium italic">{t('home.offers.badge')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isDiscounted: !formData.isDiscounted })}
                    className={`relative w-12 h-6 rounded-full transition-colors ${formData.isDiscounted ? 'bg-brand-accent' : 'bg-brand-line'}`}
                  >
                    <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${formData.isDiscounted ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
                </div>

                {formData.isDiscounted && (
                  <div className="pt-4 border-t border-brand-line/50">
                    <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.promotions.form_discount')}</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={formData.discountPercentage}
                        onChange={(e) => setFormData({ ...formData, discountPercentage: e.target.value })}
                        className="w-full px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-base font-bold tracking-tight"
                      />
                      <div className="absolute inset-y-0 right-6 flex items-center pointer-events-none">
                        <span className="text-sm font-black text-brand-muted">%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <button disabled={loading} type="submit" className="w-full bg-brand-ink text-white py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-[13px] hover:bg-black transition-all flex flex-col items-center justify-center gap-2 shadow-xl shadow-gray-200 disabled:opacity-50 mt-8 relative overflow-hidden">
                <div className="flex items-center gap-4 relative z-10 text-brand-bg">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-brand-accent" /> : (isEdit ? t('admin.products.edit_btn_action') : t('admin.products.add_btn'))}
                </div>
                {loading && (
                    <>
                    <div className="w-full h-1 bg-white/10 absolute bottom-0 left-0">
                        <div 
                            className="h-full bg-brand-accent transition-all duration-300" 
                            style={{ width: `${uploadProgress}%` }}
                        />
                    </div>
                    <span className="text-[8px] font-black uppercase tracking-widest text-brand-muted opacity-60">Saving Progress: {Math.round(uploadProgress)}%</span>
                    </>
                )}
              </button>
              {saveStatus && (
                <p className="text-center mt-4 text-[10px] font-black uppercase tracking-[0.2em] text-brand-accent animate-pulse">
                  {saveStatus}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
