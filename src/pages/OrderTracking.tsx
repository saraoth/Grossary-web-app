import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../lib/utils';
import { format } from 'date-fns';
import { Loader2, ArrowLeft, ArrowRight, Package, Truck, CheckCircle2, Clock, MapPin, Phone, CreditCard, ChevronRight, XCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface Order {
  id: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  totalAmount: number;
  createdAt: any;
  updatedAt: any;
  items: any[];
  customerName: string;
  phone: string;
  address: string;
}

export default function OrderTracking() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchOrder = async () => {
      try {
        const orderRef = doc(db, 'orders', id);
        const docSnap = await getDoc(orderRef);
        if (docSnap.exists()) {
          setOrder({ id: docSnap.id, ...docSnap.data() } as Order);
        }
      } catch (error) {
        console.error("Order tracking failed:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id]);

  const handleCancelOrder = async () => {
    if (!order) return;
    
    const confirmMessage = i18n.language === 'ar' 
      ? 'هل أنت متأكد أنك تريد إلغاء هذا الطلب؟' 
      : 'Are you sure you want to cancel this order?';
    
    if (window.confirm(confirmMessage)) {
      try {
        setLoading(true);
        await updateDoc(doc(db, 'orders', order.id), {
          status: 'cancelled',
          updatedAt: new Date()
        });
        
        // Update local state
        setOrder({ ...order, status: 'cancelled' });
      } catch (error) {
        console.error("Cancellation failed:", error);
        alert(i18n.language === 'ar' ? 'فشل إلغاء الطلب' : 'Failed to cancel order');
      } finally {
        setLoading(false);
      }
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <Loader2 className="w-12 h-12 text-brand-accent animate-spin mb-4" />
      <p className="text-brand-muted font-black uppercase tracking-[0.2em] text-[10px]">{t('common.harvesting')}</p>
    </div>
  );

  if (!order) {
    return (
      <div className="max-w-md mx-auto text-center py-20 bg-white rounded-[3rem] border border-brand-line p-12">
        <h2 className="text-2xl font-black text-brand-ink mb-4">{t('order_tracking.no_order')}</h2>
        <Link to="/" className="text-brand-accent font-black uppercase tracking-widest text-[10px] hover:underline">
          {t('checkout.continue_shopping')}
        </Link>
      </div>
    );
  }

  const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentStatusIndex = statuses.indexOf(order.status);

  const getStepIcon = (status: string, index: number) => {
    const isActive = index <= currentStatusIndex;
    const isCompleted = index < currentStatusIndex || order.status === 'delivered';
    
    if (status === 'pending') return <Clock className={`w-5 h-5 ${isActive ? 'text-white' : 'text-brand-muted'}`} />;
    if (status === 'confirmed') return <CheckCircle2 className={`w-5 h-5 ${isActive ? 'text-white' : 'text-brand-muted'}`} />;
    if (status === 'processing') return <Package className={`w-5 h-5 ${isActive ? 'text-white' : 'text-brand-muted'}`} />;
    if (status === 'shipped') return <Truck className={`w-5 h-5 ${isActive ? 'text-white' : 'text-brand-muted'}`} />;
    if (status === 'delivered') return <CheckCircle2 className={`w-5 h-5 ${isActive ? 'text-white' : 'text-brand-muted'}`} />;
    return null;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <Link to="/orders" className="flex items-center gap-3 text-brand-muted hover:text-brand-accent mb-12 group transition-all font-black uppercase tracking-[0.2em] text-[10px]">
        {i18n.language === 'ar' ? <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" /> : <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />} {t('auth.profile.my_orders')}
      </Link>

      <div className="bg-white rounded-[3rem] border border-brand-line overflow-hidden shadow-sm">
        {/* Header */}
        <div className="bg-brand-ink text-white p-10 md:p-14">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
            <div>
              <span className="text-brand-accent-light/60 font-black text-[10px] uppercase tracking-[0.3em] mb-4 block">{t('order_tracking.order_id')}</span>
              <h1 className="text-3xl md:text-4xl font-black tracking-tighter uppercase whitespace-break-spaces break-all leading-none">#{order.id}</h1>
              <p className="mt-6 flex items-center gap-2 text-brand-accent-light/80 font-bold text-sm tracking-tight">
                <Clock className="w-4 h-4" />
                Placed on {order.createdAt?.seconds ? format(new Date(order.createdAt.seconds * 1000), 'MMM dd, yyyy · hh:mm a') : 'Just now'}
              </p>
            </div>
            <div className="text-right rtl:text-left flex flex-col items-start md:items-end">
               <span className="text-brand-accent-light/60 font-black text-[10px] uppercase tracking-[0.3em] mb-4 block">{t('common.total')}</span>
               <p className="text-4xl font-black leading-none tracking-tighter">{formatPrice(order.totalAmount).egp}</p>
               <p className="text-[11px] font-black tracking-[0.2em] uppercase mt-4 opacity-60">{formatPrice(order.totalAmount).usd}</p>
               
               {(order.status === 'pending' || order.status === 'confirmed') && (
                 <button 
                   onClick={handleCancelOrder}
                   className="mt-8 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white px-6 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] border border-red-500/50 transition-all shadow-lg shadow-red-500/10"
                 >
                   {i18n.language === 'ar' ? 'إلغاء الطلب' : 'Cancel Order'}
                 </button>
               )}
            </div>
          </div>
        </div>

        {/* Stepper or Cancelled Alert */}
        {order.status === 'cancelled' ? (
          <div className="p-10 md:p-14 bg-red-50 border-b border-red-100 flex flex-col items-center text-center">
             <div className="bg-red-500 p-4 rounded-full text-white shadow-xl shadow-red-500/20 mb-6">
                <XCircle className="w-8 h-8" />
             </div>
             <h2 className="text-2xl font-black text-red-600 tracking-tighter uppercase mb-2">Order Cancelled</h2>
             <p className="text-red-500 font-medium text-sm max-w-xs">{i18n.language === 'ar' ? 'تم إلغاء هذا الطلب ولن تتم معالجته.' : 'This order has been cancelled and will not be processed.'}</p>
          </div>
        ) : (
          <div className="p-10 md:p-14 bg-white border-b border-brand-line">
            <div className="relative flex justify-between items-start">
                {/* Progress Line */}
                <div className="absolute top-7 left-10 right-10 h-0.5 bg-brand-line z-0">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(currentStatusIndex / (statuses.length - 1)) * 100}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-brand-accent"
                  />
                </div>

                {statuses.map((status, index) => {
                  const isActive = index <= currentStatusIndex;
                  const isCurrent = index === currentStatusIndex;
                  
                  return (
                    <div key={status} className="relative z-10 flex flex-col items-center w-16 group">
                      <motion.div 
                        initial={false}
                        animate={{ 
                          scale: isCurrent ? 1.2 : 1,
                          backgroundColor: isActive ? '#2D6A4F' : '#E9ECEF',
                          borderColor: isActive ? '#2D6A4F' : '#E9ECEF'
                        }}
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all shadow-xl ${isCurrent ? 'shadow-brand-accent/30' : 'shadow-none'}`}
                      >
                        {getStepIcon(status, index)}
                      </motion.div>
                      <span className={`mt-6 text-[10px] font-black uppercase tracking-[0.1em] text-center whitespace-nowrap transition-colors ${isActive ? 'text-brand-ink' : 'text-brand-muted'}`}>
                        {t(`admin.orders.status.${status}`)}
                      </span>
                      {isCurrent && (
                        <motion.div 
                          layoutId="active-indicator"
                          className="w-1.5 h-1.5 bg-brand-accent rounded-full mt-2" 
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2">
           <div className="p-10 md:p-14 border-b md:border-b-0 md:border-r border-brand-line space-y-12">
              <section>
                 <h3 className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-6 border-b border-brand-line pb-2 flex items-center gap-3">
                   <MapPin className="w-3.5 h-3.5" />
                   {t('checkout.delivery_details')}
                 </h3>
                 <div className="space-y-4">
                    <p className="text-xl font-black text-brand-ink tracking-tighter leading-tight">{order.customerName}</p>
                    <div className="flex items-center gap-3 text-brand-muted font-bold text-sm">
                       <Phone className="w-4 h-4" />
                       {order.phone}
                    </div>
                    <div className="flex items-start gap-3 text-brand-ink font-medium text-sm leading-relaxed bg-brand-bg/50 p-6 rounded-3xl border border-brand-line">
                       <MapPin className="w-4 h-4 mt-1 text-brand-accent" />
                       {order.address}
                    </div>
                 </div>
              </section>

              <section>
                 <h3 className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-6 border-b border-brand-line pb-2 flex items-center gap-3">
                   <CreditCard className="w-3.5 h-3.5" />
                   Payment Method
                 </h3>
                 <p className="text-sm font-bold text-brand-ink">{i18n.language === 'ar' ? 'الدفع عند الاستلام' : 'Cash on Delivery'}</p>
              </section>
           </div>

           <div className="p-10 md:p-14 bg-brand-bg/20 space-y-10">
              <h3 className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-6 border-b border-brand-line pb-2 flex items-center gap-3">
                <Package className="w-3.5 h-3.5" />
                {t('admin.orders.items')}
              </h3>
              
              <div className="space-y-6">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center group">
                    <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-xl bg-white border border-brand-line flex items-center justify-center text-[11px] font-black text-brand-accent group-hover:bg-brand-accent group-hover:text-white transition-all">
                          {item.quantity}x
                       </div>
                       <div>
                          <p className="text-brand-ink font-bold tracking-tight">{item.name}</p>
                          <p className="text-[10px] text-brand-muted font-bold uppercase tracking-widest">{formatPrice(item.price).egp} / unit</p>
                       </div>
                    </div>
                    <div className="text-right rtl:text-left">
                       <p className="text-brand-ink font-black">{formatPrice(item.price * item.quantity).egp}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-10 border-t border-brand-line space-y-4">
                 <div className="flex justify-between items-center text-brand-muted font-bold uppercase tracking-widest text-[10px]">
                   <span>{t('cart.subtotal')}</span>
                   <span>{formatPrice(order.totalAmount).egp}</span>
                 </div>
                 <div className="flex justify-between items-center text-brand-muted font-bold uppercase tracking-widest text-[10px]">
                   <span>{t('cart.delivery')}</span>
                   <span className="text-brand-accent">{t('cart.delivery_free')}</span>
                 </div>
                 <div className="flex justify-between items-center pt-4">
                    <span className="text-brand-ink font-black uppercase tracking-widest text-xs">Final Total</span>
                    <span className="text-brand-accent font-black text-2xl tracking-tighter">{formatPrice(order.totalAmount).egp}</span>
                 </div>
              </div>
           </div>
        </div>
      </div>
      
      {/* Help Banner */}
      <div className="bg-brand-accent-light/30 border border-brand-accent/20 p-8 rounded-[2.5rem] flex items-center justify-between gap-6">
         <div className="flex items-center gap-5">
            <div className="bg-brand-accent p-3 rounded-full text-white shadow-lg shadow-brand-accent/20">
               <Package className="w-5 h-5" />
            </div>
            <div>
               <p className="text-brand-ink font-black text-sm tracking-tight">Need help with your order?</p>
               <p className="text-[11px] text-brand-muted font-medium">Contact our fresh support team 24/7</p>
            </div>
         </div>
         <button className="bg-brand-ink text-white px-8 py-4 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-black transition-all whitespace-nowrap">
            Support Chat
         </button>
      </div>
    </div>
  );
}
