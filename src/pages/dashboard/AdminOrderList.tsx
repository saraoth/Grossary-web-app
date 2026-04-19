import { useState, useEffect } from 'react';
import { collection, getDocs, updateDoc, doc, query, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Loader2, PackageCheck, Clock, Trash2, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../../lib/utils';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';

interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: any;
  items: any[];
}

export default function AdminOrderList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        const data: Order[] = [];
        snapshot.forEach((doc) => {
          data.push({ id: doc.id, ...doc.data() } as Order);
        });
        setOrders(data);
      } catch (error) {
        console.error("Admin orders fetch failed:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), { status });
    } catch (err) {
      console.error('Update failed:', err);
    }
  };

  const deleteOrder = async (id: string) => {
    if(window.confirm(i18n.language === 'ar' ? 'حذف هذا الطلب؟' : 'Delete this order?')) {
      await deleteDoc(doc(db, 'orders', id));
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-accent animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-6xl">
      <h2 className="text-3xl font-black text-brand-ink tracking-tighter">{t('admin.orders.title')}</h2>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {orders.length > 0 ? (
          orders.map((order) => (
            <div key={order.id} className="bg-white rounded-3xl border border-brand-line p-8 flex flex-col h-full relative group hover:border-brand-accent transition-all shadow-sm">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-xl font-black text-brand-ink tracking-tighter">{order.customerName}</h3>
                  <div className="flex items-center gap-2 mt-2 text-brand-muted text-[10px] font-black uppercase tracking-widest">
                    <Clock className="w-3.5 h-3.5" />
                    {order.createdAt?.seconds ? format(new Date(order.createdAt.seconds * 1000), 'MMM dd, yyyy · hh:mm a') : 'Just now'}
                  </div>
                </div>
                
                <select 
                  value={order.status}
                  onChange={(e) => updateStatus(order.id, e.target.value)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border focus:outline-none transition-all cursor-pointer ${
                    order.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                    order.status === 'confirmed' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                    order.status === 'processing' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :
                    order.status === 'shipped' ? 'bg-brand-accent-light text-brand-accent border-brand-accent-light' :
                    order.status === 'delivered' ? 'bg-brand-ink text-white border-brand-ink' :
                    'bg-red-50 text-red-600 border-red-100'
                  }`}
                >
                  <option value="pending">{t('admin.orders.status.pending')}</option>
                  <option value="confirmed">{t('admin.orders.status.confirmed')}</option>
                  <option value="processing">{t('admin.orders.status.processing')}</option>
                  <option value="shipped">{t('admin.orders.status.shipped')}</option>
                  <option value="delivered">{t('admin.orders.status.delivered')}</option>
                  <option value="cancelled">{t('admin.orders.status.cancelled')}</option>
                </select>
              </div>

              <div className="space-y-8 flex-grow">
                <div className="grid grid-cols-2 gap-8 text-sm">
                  <div>
                    <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3 border-b border-brand-line pb-1">{t('admin.orders.contact')}</p>
                    <p className="font-bold text-brand-ink tracking-tight">{order.phone}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3 border-b border-brand-line pb-1">{t('admin.orders.amount')}</p>
                    <div className="flex flex-col">
                      <p className="font-black text-brand-accent text-xl leading-none tracking-tighter">{formatPrice(order.totalAmount).egp}</p>
                      {(order as any).couponApplied && (
                        <p className="text-[9px] font-black text-brand-gold uppercase tracking-widest mt-2 flex items-center gap-1">
                          Applied: {(order as any).couponApplied} (-{formatPrice((order as any).discountAmount || 0).egp})
                        </p>
                      )}
                      <p className="text-[10px] text-brand-muted font-bold tracking-widest uppercase mt-2">{formatPrice(order.totalAmount).usd}</p>
                    </div>
                  </div>
                </div>

                <div>
                   <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3 border-b border-brand-line pb-1">{t('admin.orders.address')}</p>
                   <p className="text-sm text-brand-ink leading-relaxed font-medium">{order.address}</p>
                </div>

                <div>
                  <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest mb-4 border-b border-brand-line pb-1">{t('admin.orders.items')}</p>
                  <div className="bg-brand-bg rounded-[2rem] p-6 space-y-4 border border-brand-line max-h-56 overflow-y-auto no-scrollbar">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[13px] border-b border-brand-line/50 last:border-0 pb-3 last:pb-0 group/item">
                        <span className="text-brand-ink font-bold tracking-tight">
                          <span className="bg-brand-accent-light text-brand-accent font-black mr-2 rtl:mr-0 rtl:ml-2 text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-sm">{item.quantity}x</span> {item.name}
                        </span>
                        <div className="text-right rtl:text-left">
                          <p className="text-brand-ink font-black leading-none">{formatPrice(item.price * item.quantity, item.currency).egp}</p>
                          <p className="text-[9px] text-brand-muted font-black uppercase tracking-widest mt-1">{formatPrice(item.price * item.quantity, item.currency).usd}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button 
                onClick={() => deleteOrder(order.id)}
                className={`absolute top-4 ${i18n.language === 'ar' ? 'left-4' : 'right-4'} p-2 text-gray-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        ) : (
          <div className="col-span-full py-32 bg-white rounded-[3rem] border border-dashed border-brand-line text-center text-brand-muted font-medium flex flex-col items-center gap-4">
             <div className="bg-brand-bg p-6 rounded-full">
               <ShoppingBag className="w-12 h-12 opacity-20" />
             </div>
             <p className="font-bold tracking-tight">{t('admin.orders.empty')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
