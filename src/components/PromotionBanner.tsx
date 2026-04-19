import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Promotion {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  type: 'banner' | 'coupon';
  discount?: number;
  code?: string;
  isActive: boolean;
}

export default function PromotionBanner() {
  const { i18n } = useTranslation();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchPromos = async () => {
      try {
        const q = query(collection(db, 'promotions'));
        const snapshot = await getDocs(q);
        const allPromos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Promotion));
        // Filter in memory for now to debug
        const data = allPromos.filter(p => p.isActive && p.type === 'banner');
        setPromotions(data);
      } catch (err: any) {
        console.error("Promotion fetch failed detail:", {
          message: err.message,
          code: err.code,
          name: err.name,
          path: 'promotions'
        });
      }
    };
    fetchPromos();
  }, []);

  useEffect(() => {
    if (promotions.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % promotions.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [promotions.length]);

  if (promotions.length === 0) return null;

  const current = promotions[currentIndex];

  const next = () => setCurrentIndex((prev) => (prev + 1) % promotions.length);
  const prev = () => setCurrentIndex((prev) => (prev - 1 + promotions.length) % promotions.length);

  return (
    <div className="relative w-full h-[400px] rounded-[2.5rem] overflow-hidden group border border-brand-line shadow-2xl shadow-gray-100">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0"
        >
          <img 
            src={current.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80'} 
            alt={current.title} 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-ink/80 via-brand-ink/40 to-transparent rtl:bg-gradient-to-l" />
          
          <div className="absolute inset-0 flex flex-col justify-center px-12 md:px-24 max-w-2xl">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              {current.discount && (
                <div className="inline-flex items-center gap-2 bg-brand-accent text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-6">
                  <Tag className="w-3 h-3" />
                  {current.discount}% OFF
                </div>
              )}
              <h2 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter leading-tight">
                {current.title}
              </h2>
              <p className="text-lg md:text-xl text-white/80 font-medium mb-8">
                {current.subtitle}
              </p>
              {current.code && (
                <div className="inline-block bg-white/10 backdrop-blur-md border border-white/20 px-6 py-3 rounded-xl">
                  <span className="text-white/60 text-[10px] uppercase font-bold block mb-1 tracking-widest">Coupon Code</span>
                  <span className="text-white font-mono text-xl font-bold tracking-[0.2em]">{current.code}</span>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>

      {promotions.length > 1 && (
        <>
          <button 
            onClick={prev}
            className="absolute left-6 top-1/2 -translate-y-1/2 p-4 rounded-full bg-white/10 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button 
            onClick={next}
            className="absolute right-6 top-1/2 -translate-y-1/2 p-4 rounded-full bg-white/10 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
          
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
            {promotions.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`h-1.5 rounded-full transition-all ${i === currentIndex ? 'w-8 bg-brand-accent' : 'w-2 bg-white/30'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
