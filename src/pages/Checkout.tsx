import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useShoppingCart } from '../context/ShoppingCartContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../lib/utils';
import { CheckCircle2, Loader2, ArrowLeft, ArrowRight, Tag, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Checkout() {
  const { cartItems, totalPrice, clearCart } = useShoppingCart();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: ''
  });

  // Coupon Logic
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const finalTotal = appliedCoupon 
    ? totalPrice * (1 - appliedCoupon.discount / 100) 
    : totalPrice;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCheckingCoupon(true);
    setCouponError('');
    try {
      const q = query(
        collection(db, 'promotions'), 
        where('code', '==', couponCode.trim()), 
        where('isActive', '==', true),
        limit(1)
      );
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        setCouponError(t('admin.promotions.invalid_code'));
      } else {
        const promo = snapshot.docs[0].data();
        setAppliedCoupon({ code: couponCode.trim(), discount: promo.discount });
        setCouponCode('');
      }
    } catch (error) {
      console.error('Coupon error:', error);
      setCouponError(t('admin.promotions.error_applying'));
    } finally {
      setCheckingCoupon(false);
    }
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    setLoading(true);
    try {
      const { runTransaction, doc } = await import('firebase/firestore');
      
      await runTransaction(db, async (transaction) => {
        // 1. Verify and Update Inventory for all items
        const itemUpdates = [];
        for (const item of cartItems) {
          const productRef = doc(db, 'products', item.id);
          const productSnap = await transaction.get(productRef);
          
          if (!productSnap.exists()) {
            throw new Error(`Product ${item.name} not found`);
          }
          
          const currentStock = productSnap.data().quantity || 0;
          if (currentStock < item.quantity) {
            throw new Error(i18n.language === 'ar' 
              ? `عذراً، الكمية المتوفرة من ${item.name} هي ${currentStock} فقط` 
              : `Sorry, only ${currentStock} units of ${item.name} are in stock`);
          }
          
          itemUpdates.push({ ref: productRef, newQuantity: currentStock - item.quantity });
        }

        // 2. Perform inventory updates
        for (const update of itemUpdates) {
          transaction.update(update.ref, { quantity: update.newQuantity });
        }

        // 3. Create the Order
        const orderRef = doc(collection(db, 'orders'));
        transaction.set(orderRef, {
          userId: user?.uid || null,
          customerName: formData.fullName,
          phone: formData.phone,
          address: formData.address,
          items: cartItems.map(item => ({
            productId: item.id,
            name: item.name,
            price: item.price,
            currency: item.currency,
            quantity: item.quantity
          })),
          totalAmount: finalTotal,
          originalTotal: totalPrice,
          couponApplied: appliedCoupon ? appliedCoupon.code : null,
          discountAmount: totalPrice - finalTotal,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      });

      setSuccess(true);
      clearCart();
    } catch (error: any) {
      console.error('Order failed:', error);
      alert(error.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="bg-green-100 p-8 rounded-full mb-8">
          <CheckCircle2 className="w-16 h-16 text-green-600" />
        </div>
        <h2 className="text-4xl font-black text-brand-ink tracking-tighter mb-4">{t('checkout.success_title')}</h2>
        <p className="text-brand-muted mt-2 max-w-md font-medium text-lg leading-relaxed">{t('checkout.success_msg')}</p>
        <button 
          onClick={() => navigate('/')}
          className="mt-12 bg-brand-ink text-white px-12 py-5 rounded-xl font-black hover:bg-black transition-all shadow-xl shadow-gray-200 uppercase tracking-[0.2em] text-xs"
        >
          {t('checkout.continue_shopping')}
        </button>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="text-center py-32 bg-white rounded-3xl border border-brand-line max-w-2xl mx-auto mt-12">
        <h2 className="text-2xl font-black text-brand-ink mb-4">{t('cart.empty')}</h2>
        <Link to="/" className="text-brand-accent font-black hover:underline mt-4 inline-flex items-center gap-2 uppercase tracking-widest text-xs">
          {i18n.language === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />} {t('cart.browse')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <Link to="/cart" className="flex items-center gap-3 text-brand-muted hover:text-brand-accent mb-12 group transition-all font-black uppercase tracking-[0.2em] text-[10px]">
        {i18n.language === 'ar' ? <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" /> : <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />} {t('checkout.back_to_cart')}
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
        <div>
          <h2 className="text-3xl font-black text-brand-ink mb-10 tracking-tighter">{t('checkout.delivery_details')}</h2>
          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <label className="block text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-3">{t('checkout.full_name')}</label>
              <input 
                required
                type="text" 
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder={t('checkout.full_name_placeholder')}
                className="w-full px-5 py-4 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-3">{t('checkout.phone')}</label>
              <input 
                required
                type="tel" 
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder={t('checkout.phone_placeholder')}
                className="w-full px-5 py-4 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-3">{t('checkout.address')}</label>
              <textarea 
                required
                rows={4}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder={t('checkout.address_placeholder')}
                className="w-full px-5 py-5 bg-white border border-brand-line rounded-2xl focus:outline-none focus:border-brand-accent transition-all text-sm font-medium resize-none"
              ></textarea>
            </div>
            
            <button 
              disabled={loading}
              type="submit"
              className="w-full bg-brand-ink text-white py-6 rounded-xl font-black hover:bg-black transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-[12px] shadow-xl shadow-gray-200 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('checkout.confirm_order')}
            </button>
          </form>
        </div>

        <div>
          <h2 className="text-3xl font-black text-brand-ink mb-10 tracking-tighter">{t('checkout.order_summary')}</h2>
          <div className="bg-white border border-brand-line rounded-[2.5rem] p-10 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-bg rounded-full -mr-16 -mt-16 blur-3xl opacity-50"></div>
            
            {/* Coupon Application */}
            <div className="mb-10 relative z-10">
              <label className="block text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-3">
                {t('admin.promotions.form_code')}
              </label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-brand-accent/10 border border-brand-accent/20 p-4 rounded-2xl">
                  <div className="flex items-center gap-3 text-brand-accent">
                    <Tag className="w-4 h-4" />
                    <span className="font-black uppercase tracking-widest text-xs font-mono">{appliedCoupon.code}</span>
                    <span className="text-[10px] font-bold">(-{appliedCoupon.discount}%)</span>
                  </div>
                  <button onClick={removeCoupon} className="text-brand-accent hover:bg-brand-accent hover:text-white p-1 rounded-lg transition-all">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder={t('admin.promotions.code_placeholder')}
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      className="flex-1 px-4 py-3 bg-white border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent text-sm font-medium uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal"
                    />
                    <button 
                      onClick={handleApplyCoupon}
                      disabled={checkingCoupon || !couponCode}
                      className="bg-brand-ink text-white px-6 py-3 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-black transition-all disabled:opacity-50"
                    >
                      {checkingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : t('admin.promotions.apply')}
                    </button>
                  </div>
                  {couponError && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest ml-1">{couponError}</p>}
                </div>
              )}
            </div>

            <div className="space-y-6 max-h-[30rem] overflow-y-auto pr-3 rtl:pr-0 rtl:pl-3 no-scrollbar mb-10 relative z-10">
              {cartItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center text-sm border-b border-brand-line pb-6 last:border-0 last:pb-0 group">
                   <div className="flex gap-4 items-center">
                     <span className="w-9 h-9 rounded-xl bg-brand-bg flex items-center justify-center text-[11px] font-black text-brand-accent border border-brand-line transition-colors group-hover:bg-brand-accent group-hover:text-white group-hover:border-brand-accent">{item.quantity}x</span>
                     <span className="text-brand-ink font-bold tracking-tight text-base">{item.name}</span>
                   </div>
                   <div className="text-right rtl:text-left">
                     <p className="text-brand-ink font-black text-lg leading-none">{formatPrice(item.price * item.quantity, item.currency).egp}</p>
                     <p className="text-[10px] text-brand-muted font-bold tracking-widest uppercase mt-1">{formatPrice(item.price * item.quantity, item.currency).usd}</p>
                   </div>
                </div>
              ))}
            </div>
            
            <div className="border-t border-brand-line pt-10 space-y-4 relative z-10">
              <div className="flex justify-between items-center text-brand-muted font-bold uppercase tracking-widest text-[10px]">
                <span>{t('cart.subtotal')}</span>
                <span>{formatPrice(totalPrice).egp}</span>
              </div>
              
              {appliedCoupon && (
                <div className="flex justify-between items-center text-brand-accent font-bold uppercase tracking-widest text-[10px]">
                  <span>{t('admin.promotions.discount_label')}</span>
                  <span>-{formatPrice(totalPrice - finalTotal).egp}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-brand-muted font-bold uppercase tracking-widest text-[10px]">
                <span>{t('cart.delivery')}</span>
                <span className="text-brand-accent">{t('cart.delivery_free')}</span>
              </div>

              <div className="pt-6 flex justify-between items-center">
                <span className="text-brand-ink font-black text-xl uppercase tracking-tighter">{t('common.total')}</span>
                <div className="text-right rtl:text-left">
                  <p className="text-brand-accent font-black text-3xl leading-none tracking-tighter">{formatPrice(finalTotal).egp}</p>
                  <p className="text-[11px] text-brand-muted font-black tracking-[0.2em] uppercase mt-2">{formatPrice(finalTotal).usd}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-8 flex items-center gap-4 bg-white p-6 rounded-3xl border border-brand-line shadow-sm">
             <div className="bg-brand-accent p-2 rounded-full text-white shadow-lg shadow-green-100 flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
             </div>
             <p className="text-[11px] text-brand-muted font-bold leading-relaxed tracking-tight">{t('checkout.protection_badge')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
