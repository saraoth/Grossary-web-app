import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../lib/utils';
import { format } from 'date-fns';
import { Loader2, ShoppingBag, ArrowRight, Package, Truck, CheckCircle2, Clock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';

interface Order {
  id: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  totalAmount: number;
  createdAt: any;
  items: any[];
}

export default function OrderHistory() {
  const { user, loading: authLoading } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid)
      );
      const snapshot = await getDocs(q);
      const data: Order[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Order);
      });
      
      data.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      
      setOrders(data);
    } catch (error) {
      console.error("Order history fetch failed:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    fetchOrders();
  }, [user, authLoading]);

  const handleCancelOrder = async (orderId: string) => {
    const confirmMessage = i18n.language === 'ar' 
      ? 'هل أنت متأكد أنك تريد إلغاء هذا الطلب؟' 
      : 'Are you sure you want to cancel this order?';
    
    if (window.confirm(confirmMessage)) {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          updatedAt: new Date()
        });
        // Refresh orders after cancellation
        fetchOrders();
      } catch (error) {
        console.error("Cancellation failed:", error);
        alert(i18n.language === 'ar' ? 'فشل إلغاء الطلب' : 'Failed to cancel order');
      }
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <Loader2 className="w-12 h-12 text-brand-accent animate-spin mb-4" />
      <p className="text-brand-muted font-black uppercase tracking-[0.2em] text-[10px]">{t('common.harvesting')}</p>
    </div>
  );

  if (!user) {
    return (
      <div className="max-w-md mx-auto text-center py-20 bg-white rounded-[3rem] border border-brand-line p-12">
        <div className="bg-brand-bg w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8">
           <ShoppingBag className="w-8 h-8 text-brand-muted opacity-50" />
        </div>
        <h2 className="text-2xl font-black text-brand-ink mb-4">{t('auth.login.title')}</h2>
        <p className="text-brand-muted mb-8 font-medium">{t('auth.login.subtitle')}</p>
        <Link 
          to="/login"
          className="inline-block bg-brand-ink text-white px-10 py-5 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-black transition-all"
        >
          {t('navbar.login')}
        </Link>
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'confirmed': return <CheckCircle2 className="w-4 h-4" />;
      case 'processing': return <Package className="w-4 h-4" />;
      case 'shipped': return <Truck className="w-4 h-4" />;
      case 'delivered': return <CheckCircle2 className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'confirmed': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'processing': return 'bg-indigo-50 text-indigo-600 border-indigo-100';
      case 'shipped': return 'bg-brand-accent-light text-brand-accent border-brand-accent-light';
      case 'delivered': return 'bg-brand-ink text-white border-brand-ink';
      case 'cancelled': return 'bg-red-50 text-red-600 border-red-100';
      default: return 'bg-brand-bg text-brand-muted border-brand-line';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-brand-accent font-black text-[10px] uppercase tracking-[0.3em] mb-3 block">Account</span>
          <h1 className="text-5xl font-black text-brand-ink tracking-tighter leading-none">{t('auth.profile.my_orders')}</h1>
        </div>
        <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-brand-line shadow-sm">
           <div className="text-right rtl:text-left">
              <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest leading-none mb-1">Signed in as</p>
              <p className="text-sm font-bold text-brand-ink tracking-tight">{user.email}</p>
           </div>
           <div className="w-10 h-10 rounded-full bg-brand-bg border border-brand-line flex items-center justify-center overflow-hidden">
              {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : <ShoppingBag className="w-5 h-5 text-brand-muted opacity-50" />}
           </div>
        </div>
      </header>

      <div className="space-y-6">
        {orders.length > 0 ? (
          orders.map((order, index) => (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={order.id} 
              className="bg-white rounded-[2.5rem] border border-brand-line p-8 md:p-10 hover:border-brand-accent transition-all group shadow-sm flex flex-col md:flex-row gap-8 items-start md:items-center justify-between"
            >
              <div className="flex gap-8 items-center">
                 <div className="hidden sm:flex w-20 h-20 rounded-[1.5rem] bg-brand-bg border border-brand-line items-center justify-center group-hover:bg-brand-accent-light group-hover:border-brand-accent transition-all flex-shrink-0">
                    <Package className="w-8 h-8 text-brand-muted group-hover:text-brand-accent opacity-50 group-hover:opacity-100" />
                 </div>
                 <div>
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                       <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-2 ${getStatusColor(order.status)}`}>
                          {getStatusIcon(order.status)}
                          {t(`admin.orders.status.${order.status}`)}
                       </span>
                       <span className="text-[10px] font-bold text-brand-muted uppercase tracking-widest">#{order.id.slice(-8).toUpperCase()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-brand-muted text-[11px] font-bold mb-3">
                       <Clock className="w-3.5 h-3.5" />
                       {order.createdAt?.seconds ? format(new Date(order.createdAt.seconds * 1000), 'MMM dd, yyyy') : 'Just now'}
                    </div>
                    <p className="text-brand-ink font-bold text-sm tracking-tight line-clamp-1 max-w-xs">
                       {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                    </p>
                 </div>
              </div>

              <div className="flex flex-col md:items-end w-full md:w-auto mt-4 md:mt-0 pt-6 md:pt-0 border-t md:border-t-0 border-brand-line">
                 <div className="mb-6 md:text-right rtl:md:text-left">
                    <p className="text-2xl font-black text-brand-ink leading-none tracking-tighter">{formatPrice(order.totalAmount).egp}</p>
                    <p className="text-[10px] text-brand-muted font-bold tracking-[0.2em] uppercase mt-2">{formatPrice(order.totalAmount).usd}</p>
                 </div>
                 <div className="flex flex-col sm:flex-row items-center gap-4">
                    {(order.status === 'pending' || order.status === 'confirmed') && (
                      <button 
                        onClick={() => handleCancelOrder(order.id)}
                        className="text-red-500 font-bold uppercase tracking-[0.2em] text-[10px] hover:text-red-700 transition-colors"
                      >
                        {i18n.language === 'ar' ? 'إلغاء الطلب' : 'Cancel Order'}
                      </button>
                    )}
                    <Link 
                      to={`/orders/track/${order.id}`}
                      className="flex items-center gap-3 text-brand-accent font-black uppercase tracking-[0.2em] text-[10px] group/link hover:underline transition-all"
                    >
                      {t('auth.profile.view_details')}
                      {i18n.language === 'ar' ? <ArrowRight className="w-3.5 h-3.5 rotate-180 group-hover/link:-translate-x-1 transition-transform" /> : <ArrowRight className="w-3.5 h-3.5 group-hover/link:translate-x-1 transition-transform" />}
                    </Link>
                 </div>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="py-32 bg-white rounded-[3rem] border border-brand-line text-center flex flex-col items-center gap-6 justify-center">
             <div className="bg-brand-bg p-8 rounded-full">
                <ShoppingBag className="w-12 h-12 text-brand-muted opacity-20" />
             </div>
             <div>
                <h3 className="text-xl font-black text-brand-ink mb-2">{t('admin.orders.empty')}</h3>
                <Link to="/" className="text-brand-accent font-black uppercase tracking-widest text-[10px] hover:underline">
                   Start Shopping
                </Link>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
