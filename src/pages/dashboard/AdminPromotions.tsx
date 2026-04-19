import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Plus, Trash2, Megaphone, Ticket, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';

interface Promotion {
  id: string;
  title: string;
  subtitle?: string;
  code?: string;
  discount?: number;
  isActive: boolean;
  type: 'banner' | 'coupon';
  imageUrl?: string;
}

export default function AdminPromotions() {
  const { t, i18n } = useTranslation();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    code: '',
    discount: '0',
    type: 'banner' as 'banner' | 'coupon',
    imageUrl: '',
    isActive: true
  });

  useEffect(() => {
    fetchPromotions();
  }, []);

  const fetchPromotions = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'promotions'));
      const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Promotion));
      setPromotions(data);
    } catch (error) {
      console.error('Fetch promotions failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const promoData = {
        ...formData,
        discount: parseInt(formData.discount),
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'promotions'), promoData);
      setFormData({
        title: '',
        subtitle: '',
        code: '',
        discount: '0',
        type: 'banner',
        imageUrl: '',
        isActive: true
      });
      setIsAdding(false);
      fetchPromotions();
    } catch (error) {
      console.error('Add promotion failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (promo: Promotion) => {
    try {
      await updateDoc(doc(db, 'promotions', promo.id), {
        isActive: !promo.isActive
      });
      fetchPromotions();
    } catch (error) {
      console.error('Toggle status failed:', error);
    }
  };

  const deletePromotion = async (id: string) => {
    if (!window.confirm(i18n.language === 'ar' ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?')) return;
    try {
      await deleteDoc(doc(db, 'promotions', id));
      fetchPromotions();
    } catch (error) {
      console.error('Delete promotion failed:', error);
    }
  };

  if (loading && promotions.length === 0) return <div className="flex justify-center py-24"><Loader2 className="w-8 h-8 text-brand-accent animate-spin" /></div>;

  return (
    <div className="space-y-12 max-w-5xl">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-brand-accent font-black text-[10px] uppercase tracking-widest mb-2 block">Marketing & Growth</span>
          <h1 className="text-4xl font-black text-brand-ink tracking-tighter leading-none">{t('admin.promotions.title')}</h1>
          <p className="text-brand-muted mt-2 font-medium">Manage store-wide announcements and coupon codes.</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-brand-ink text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-black transition-all flex items-center gap-3 shadow-xl shadow-gray-200"
        >
          {isAdding ? <Ticket className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {isAdding ? t('common.cancel') : t('admin.promotions.add_btn')}
        </button>
      </header>

      <AnimatePresence mode="wait">
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-10 rounded-[2.5rem] border border-brand-line shadow-sm"
          >
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-3">{t('admin.promotions.form_type')}</label>
                  <div className="flex gap-4">
                    {['banner', 'coupon'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFormData({ ...formData, type: type as any })}
                        className={`flex-grow py-4 rounded-xl border font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2 ${
                          formData.type === type ? 'bg-brand-ink text-white border-brand-ink' : 'bg-transparent text-brand-muted border-brand-line hover:border-brand-accent'
                        }`}
                      >
                        {type === 'banner' ? <Megaphone className="w-4 h-4" /> : <Ticket className="w-4 h-4" />}
                        {t(`admin.promotions.types.${type}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-3">{t('admin.promotions.form_title')}</label>
                  <input
                    required
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-6 py-4 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent text-brand-ink font-bold"
                  />
                </div>

                {formData.type === 'banner' ? (
                  <>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-3">{t('admin.promotions.form_subtitle')}</label>
                      <input
                        type="text"
                        value={formData.subtitle}
                        onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                        className="w-full px-6 py-4 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent text-brand-ink font-medium"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-3">{t('admin.promotions.form_img')}</label>
                      <input
                        required
                        type="text"
                        value={formData.imageUrl}
                        onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-6 py-4 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent text-brand-ink font-mono text-sm"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-3">{t('admin.promotions.form_code')}</label>
                      <input
                        required
                        type="text"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        className="w-full px-6 py-4 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent text-brand-ink font-black tracking-widest"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-3">{t('admin.promotions.form_discount')}</label>
                      <input
                        required
                        type="number"
                        min="0"
                        max="100"
                        value={formData.discount}
                        onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                        className="w-full px-6 py-4 bg-brand-bg/50 border border-brand-line rounded-xl focus:outline-none focus:border-brand-accent text-brand-ink font-bold"
                      />
                    </div>
                  </>
                )}
              </div>

              <button
                disabled={loading}
                type="submit"
                className="w-full bg-brand-accent text-white py-5 rounded-xl font-black uppercase tracking-widest text-[11px] hover:bg-brand-ink transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {t('admin.promotions.save_btn')}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {promotions.map((promo) => (
          <motion.div
            layout
            key={promo.id}
            className={`bg-white rounded-[2rem] border transition-all overflow-hidden flex flex-col ${
              promo.isActive ? 'border-brand-line shadow-sm' : 'border-brand-line opacity-60 grayscale'
            }`}
          >
            {promo.type === 'banner' && promo.imageUrl ? (
              <div className="h-40 relative group">
                <img src={promo.imageUrl} alt={promo.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-brand-ink/40 flex items-center justify-center" />
              </div>
            ) : (
              <div className="h-40 bg-brand-bg flex items-center justify-center border-b border-brand-line">
                <Ticket className="w-12 h-12 text-brand-muted" />
              </div>
            )}

            <div className="p-8 flex-grow">
              <div className="flex items-start justify-between mb-4">
                <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                  promo.type === 'banner' ? 'bg-brand-bg text-brand-muted' : 'bg-brand-accent-light text-brand-accent'
                }`}>
                  {t(`admin.promotions.types.${promo.type}`)}
                </div>
                <button
                  onClick={() => toggleStatus(promo)}
                  className={`p-1.5 rounded-lg transition-colors ${
                    promo.isActive ? 'text-green-500 hover:bg-green-50' : 'text-brand-muted hover:bg-gray-100'
                  }`}
                >
                  {promo.isActive ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                </button>
              </div>

              <h3 className="text-lg font-black text-brand-ink tracking-tight mb-1">{promo.title}</h3>
              {promo.type === 'banner' && <p className="text-xs text-brand-muted font-medium mb-4">{promo.subtitle}</p>}
              {promo.type === 'coupon' && (
                <div className="mt-4 p-4 bg-brand-bg rounded-xl border border-brand-line border-dashed text-center">
                  <span className="text-xl font-black text-brand-ink tracking-widest">{promo.code}</span>
                  <p className="text-[10px] font-bold text-brand-accent uppercase tracking-widest mt-1">
                    {promo.discount}% {t('admin.promotions.off')}
                  </p>
                </div>
              )}
            </div>

            <div className="px-8 py-6 bg-brand-bg/50 border-t border-brand-line flex justify-end">
              <button
                onClick={() => deletePromotion(promo.id)}
                className="p-2 text-brand-muted hover:text-red-500 transition-colors"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}

        {promotions.length === 0 && !isAdding && (
          <div className="md:col-span-2 lg:col-span-3 py-24 bg-white rounded-[2.5rem] border border-brand-line border-dashed flex flex-col items-center justify-center text-brand-muted">
            <Megaphone className="w-12 h-12 mb-4 opacity-20" />
            <p className="font-bold uppercase tracking-widest text-[11px]">{t('admin.promotions.empty')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
