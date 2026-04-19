import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc, addDoc, setDoc, updateDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import { db, storage, auth } from '../../lib/firebase';
import { ArrowLeft, ArrowRight, Loader2, Upload, Trash2, RefreshCcw, CheckCircle2, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getConvertedPrices, formatPrice } from '../../lib/utils';

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isEdit = Boolean(id);
  
  // Pre-generate product ID for structured storage paths if not editing
  const [currentProductId] = useState<string>(id || doc(collection(db, 'products')).id);
  
  const [loading, setLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const uploadTaskRef = React.useRef<Promise<any> | null>(null);
  const [success, setSuccess] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<{ main: string; thumb: string }>({ main: '', thumb: '' });
  
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    currency: 'USD',
    category: 'vegetables',
    quantity: '1',
    imageUrl: '',
    thumbnailUrl: '',
    isDiscounted: false,
    discountPercentage: '0',
    variants: [] as { id: string; name: string; price: string; quantity: string; imageUrl: string }[]
  });

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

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
              thumbnailUrl: data.thumbnailUrl || '',
              isDiscounted: data.isDiscounted || false,
              discountPercentage: (data.discountPercentage || 0).toString(),
              variants: (data.variants || []).map((v: any) => ({
                id: Math.random().toString(36).substr(2, 9),
                name: v.name,
                price: v.price.toString(),
                quantity: v.quantity.toString(),
                imageUrl: v.imageUrl || ''
              }))
            });
            setImagePreview(data.imageUrl);
            setUploadedUrls({ main: data.imageUrl, thumb: data.thumbnailUrl || '' });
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

  // Helper to upload a single version
  const uploadVersion = async (file: File, path: string, onProgress: (p: number) => void): Promise<string> => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          onProgress(progress || 0);
        },
        (error) => reject(error),
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        }
      );
    });
  };

  const uploadImages = async (imageFile: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setSaveStatus(i18n.language === 'ar' ? 'جاري معالجة وتحسين الصور...' : 'Processing and optimizing images...');

    const task = (async () => {
      try {
        console.log('Starting image optimization flow...');
        
        let mainBlob: Blob | File = imageFile;
        let thumbBlob: Blob | File = imageFile;

        try {
          const mainOptions = {
            maxSizeMB: 0.3,
            maxWidthOrHeight: 800,
            useWebWorker: true,
            initialQuality: 0.65,
            fileType: 'image/webp'
          };
          mainBlob = await imageCompression(imageFile, mainOptions);
          
          const thumbOptions = {
            maxSizeMB: 0.1,
            maxWidthOrHeight: 300,
            useWebWorker: true,
            initialQuality: 0.6,
            fileType: 'image/webp'
          };
          thumbBlob = await imageCompression(imageFile, thumbOptions);
          console.log('Compression successful');
        } catch (compErr) {
          console.error('Compression failed, falling back to original file:', compErr);
          // Fallback to original if compression fails for any reason
          mainBlob = imageFile;
          thumbBlob = imageFile;
        }

        setSaveStatus(i18n.language === 'ar' ? 'جاري رفع الصور...' : 'Uploading images...');

        let mainProgress = 0;
        let thumbProgress = 0;

        const updateOverallProgress = () => {
          const total = (mainProgress + thumbProgress) / 2;
          setUploadProgress(total);
        };

        // Upload sequentially with retries for resilience
        const uploadWithRetry = async (file: File, path: string, onProgress: (p: number) => void) => {
          let lastErr: any;
          for (let i = 0; i < 3; i++) {
            try {
              return await uploadVersion(file, path, onProgress);
            } catch (err) {
              lastErr = err;
              console.warn(`Upload attempt ${i + 1} failed for ${path}:`, err);
              if (i < 2) await new Promise(r => setTimeout(r, 2000 * (i + 1))); // Incremental backoff
            }
          }
          throw lastErr;
        };

        const mainUrl = await uploadWithRetry(
          new File([mainBlob], 'main.webp', { type: mainBlob.type }),
          `products/${currentProductId}/main.webp`,
          (p) => { mainProgress = p; updateOverallProgress(); }
        );

        const thumbUrl = await uploadWithRetry(
          new File([thumbBlob], 'thumb.webp', { type: thumbBlob.type }),
          `products/${currentProductId}/thumb.webp`,
          (p) => { thumbProgress = p; updateOverallProgress(); }
        );

        console.log('Upload complete. URLs:', { mainUrl, thumbUrl });
        setUploadedUrls({ main: mainUrl, thumb: thumbUrl });
        setIsUploading(false);
        setSaveStatus(i18n.language === 'ar' ? 'تم تجهيز الصور' : 'Images ready');
        return { main: mainUrl, thumb: thumbUrl };
      } catch (err) {
        console.error('Optimization/Upload error details:', err);
        setIsUploading(false);
        setSaveStatus(i18n.language === 'ar' ? 'فشل معالجة الصور' : 'Failed to process images');
        uploadTaskRef.current = null; // Clear failing task so user can retry
        throw err;
      }
    })();

    uploadTaskRef.current = task;
    return task;
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagePreview(URL.createObjectURL(file));
      uploadImages(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!auth.currentUser) {
      alert(i18n.language === 'ar' ? 'يرجى تسجيل الدخول أولاً كمسؤول.' : 'Please sign in as an admin first.');
      return;
    }

    setLoading(true);
    setSaveStatus(i18n.language === 'ar' ? 'جاري الحفظ النهائي...' : 'Finalizing save...');

    try {
      let finalMainUrl = uploadedUrls.main || formData.imageUrl;
      let finalThumbUrl = uploadedUrls.thumb || formData.thumbnailUrl;

      if (uploadTaskRef.current) {
        setSaveStatus(i18n.language === 'ar' ? 'بانتظار اكتمال رفع الصور...' : 'Waiting for images to finish uploading...');
        try {
          const urls = await uploadTaskRef.current;
          finalMainUrl = urls.main;
          finalThumbUrl = urls.thumb;
        } catch (err) {
          throw new Error(i18n.language === 'ar' ? 'فشل رفع الصورة المحسنة. يرجى المحاولة مرة أخرى.' : 'Optimized image upload failed. Please try again.');
        }
      }

      if (!finalMainUrl) {
        alert(i18n.language === 'ar' ? 'يرجى تقديم صورة للمنتج.' : 'Please provide a product image.');
        setLoading(false);
        setSaveStatus(null);
        return;
      }

      const basePrice = parseFloat(formData.price);
      if (isNaN(basePrice) || basePrice < 0) {
        alert(i18n.language === 'ar' ? 'يرجى إدخال سعر صالح.' : 'Please enter a valid price.');
        setLoading(false);
        setSaveStatus(null);
        return;
      }

      const { usd: priceUSD, egp: priceEGP } = getConvertedPrices(basePrice, formData.currency);

      const productData = {
        name: formData.name,
        price: basePrice,
        currency: formData.currency,
        priceUSD,
        priceEGP,
        category: formData.category,
        quantity: parseInt(formData.quantity) || 0,
        imageUrl: finalMainUrl,
        thumbnailUrl: finalThumbUrl,
        updatedAt: serverTimestamp(),
        isDiscounted: formData.isDiscounted,
        discountPercentage: parseFloat(formData.discountPercentage) || 0,
        variants: formData.variants.map(v => ({
          name: v.name,
          price: parseFloat(v.price) || 0,
          quantity: parseInt(v.quantity) || 0,
          imageUrl: v.imageUrl || ''
        }))
      };

      // Use setDoc with currentProductId to ensure paths match
      const productRef = doc(db, 'products', currentProductId);
      
      if (isEdit) {
        await updateDoc(productRef, productData);
      } else {
        await setDoc(productRef, {
          ...productData,
          createdAt: serverTimestamp()
        });
      }

      setSaveStatus(i18n.language === 'ar' ? 'تم الحفظ بنجاح!' : 'Saved successfully!');
      setSuccess(true);
      setTimeout(() => {
        navigate('/admin/dashboard/products');
      }, 1500);
    } catch (err: any) {
      console.error('SAVE ERROR:', err);
      setSaveStatus(null);
      let errorMsg = t('common.error');
      if (err.code === 'permission-denied') {
        errorMsg = i18n.language === 'ar' ? 'تم رفض الوصول. يرجى التأكد من أنك مسؤول.' : 'Permission denied. Only admins can modify products.';
      } else if (err.message) {
        errorMsg = err.message;
      }
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <Loader2 className="w-8 h-8 text-brand-accent animate-spin" />
      <p className="text-[10px] font-black uppercase tracking-widest text-brand-muted">Fetching Inventory Data...</p>
    </div>
  );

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
                        {isUploading && (
                          <div className="absolute inset-0 bg-brand-ink/40 flex flex-col items-center justify-center backdrop-blur-[2px] transition-all">
                             <div className="flex flex-col items-center gap-3 w-full px-8">
                               <Loader2 className="w-10 h-10 text-brand-accent animate-spin" />
                               <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden border border-white/10 shadow-inner">
                                 <div 
                                   className="h-full bg-brand-accent transition-all duration-300 ease-out"
                                   style={{ width: `${uploadProgress}%` }}
                                 />
                               </div>
                               <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] drop-shadow-md">
                                 {Math.round(uploadProgress)}%
                               </span>
                             </div>
                          </div>
                        )}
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
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_category')}</label>
                <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all font-black text-[12px] uppercase tracking-widest text-brand-ink cursor-pointer">
                  <option value="vegetables">{t('common.vegetables')}</option>
                  <option value="fruits">{t('common.fruits')}</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-4">{t('admin.products.form_stock')}</label>
                <input required type="number" step="1" value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: e.target.value})} className="w-full px-6 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-base font-medium tracking-tight" />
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

              <div className="md:col-span-2 space-y-6 bg-brand-bg/30 p-6 md:p-8 rounded-[2rem] border border-brand-line">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-brand-ink uppercase tracking-widest leading-none mb-1">
                      {i18n.language === 'ar' ? 'خيارات المنتج' : 'Product Variants'}
                    </h3>
                    <p className="text-[10px] text-brand-muted font-medium italic">
                      {i18n.language === 'ar' ? 'أضف أحجاماً أو أوزاناً مختلفة لهذا المنتج' : 'Add different sizes or weights for this product'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                        setFormData({
                            ...formData,
                            variants: [
                                ...formData.variants,
                                { id: Math.random().toString(36).substr(2, 9), name: '', price: formData.price, quantity: '1', imageUrl: '' }
                            ]
                        });
                    }}
                    className="bg-brand-bg text-brand-muted hover:text-brand-accent transition-all p-3 rounded-full border border-brand-line hover:border-brand-accent shadow-sm"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  {formData.variants.map((variant, index) => (
                    <div key={variant.id} className="relative bg-white p-6 rounded-[1.5rem] border border-brand-line shadow-sm group">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                        <div className="md:col-span-11 grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                            <label className="block text-[8px] font-black uppercase tracking-[0.2em] text-brand-muted mb-2">
                                {i18n.language === 'ar' ? 'اسم الخيار' : 'Variant Name'}
                            </label>
                            <input
                                required
                                type="text"
                                value={variant.name}
                                onChange={(e) => {
                                    const newVariants = [...formData.variants];
                                    newVariants[index].name = e.target.value;
                                    setFormData({ ...formData, variants: newVariants });
                                }}
                                className="w-full px-4 py-3 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent transition-all text-sm font-bold"
                                placeholder={i18n.language === 'ar' ? 'الاسم' : 'Name'}
                            />
                            </div>
                            <div>
                            <label className="block text-[8px] font-black uppercase tracking-[0.2em] text-brand-muted mb-2">
                                {i18n.language === 'ar' ? 'السعر' : 'Price'}
                            </label>
                            <input
                                required
                                type="number"
                                step="0.01"
                                value={variant.price}
                                onChange={(e) => {
                                    const newVariants = [...formData.variants];
                                    newVariants[index].price = e.target.value;
                                    setFormData({ ...formData, variants: newVariants });
                                }}
                                className="w-full px-4 py-3 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent transition-all text-sm font-bold"
                            />
                            </div>
                            <div>
                            <label className="block text-[8px] font-black uppercase tracking-[0.2em] text-brand-muted mb-2">
                                {i18n.language === 'ar' ? 'الكمية' : 'Stock'}
                            </label>
                            <input
                                required
                                type="number"
                                min="0"
                                value={variant.quantity}
                                onChange={(e) => {
                                    const newVariants = [...formData.variants];
                                    newVariants[index].quantity = e.target.value;
                                    setFormData({ ...formData, variants: newVariants });
                                }}
                                className="w-full px-4 py-3 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent transition-all text-sm font-bold"
                            />
                            </div>
                        </div>
                        <div className="md:col-span-1 flex justify-center">
                          <button
                            type="button"
                            onClick={() => {
                                const newVariants = formData.variants.filter((_, i) => i !== index);
                                setFormData({ ...formData, variants: newVariants });
                            }}
                            className="text-brand-muted hover:text-red-500 transition-colors p-2"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <button disabled={loading || isUploading} type="submit" className="w-full bg-brand-ink text-white py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-[13px] hover:bg-black transition-all flex flex-col items-center justify-center gap-2 shadow-xl shadow-gray-200 disabled:opacity-50 mt-8 relative overflow-hidden">
                <div className="flex items-center gap-4 relative z-10 text-brand-bg">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-brand-accent" /> : (isEdit ? t('admin.products.edit_btn_action') : t('admin.products.add_btn'))}
                </div>
                {(loading || isUploading) && (
                    <>
                    <div className="w-full h-1 bg-white/10 absolute bottom-0 left-0">
                        <div 
                            className="h-full bg-brand-accent transition-all duration-300" 
                            style={{ width: `${uploadProgress}%` }}
                        />
                    </div>
                    <span className="text-[8px] font-black uppercase tracking-widest text-brand-muted opacity-60">
                      {isUploading ? `${i18n.language === 'ar' ? 'جاري الرفع...' : 'Uploading Image...'} ${Math.round(uploadProgress)}%` : `Saving Progress: ${Math.round(uploadProgress)}%`}
                    </span>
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
