import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, getDocFromServer } from 'firebase/firestore';
import { db } from '../lib/firebase';
import ProductCard from '../components/ProductCard';
import PromotionBanner from '../components/PromotionBanner';
import { Search, Filter, ShoppingBag, Leaf, Sparkles, Sprout, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ProductSkeleton } from '../components/Skeleton';
import { motion, AnimatePresence } from 'motion/react';

interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  category: string;
  imageUrl: string;
  isDiscounted?: boolean;
  discountPercentage?: number;
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [permissionError, setPermissionError] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const q = query(collection(db, 'products'));
        const snapshot = await getDocs(q);
        const productData: Product[] = [];
        snapshot.forEach((doc) => {
          productData.push({ id: doc.id, ...doc.data() } as Product);
        });
        
        productData.sort((a: any, b: any) => {
          const dateA = (a.createdAt as any)?.seconds || 0;
          const dateB = (b.createdAt as any)?.seconds || 0;
          return dateB - dateA;
        });
        
        setProducts(productData);
        setPermissionError(false);
      } catch (error: any) {
        console.error("Home products fetch failed:", error);
        if (error.code === 'permission-denied') {
          setPermissionError(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-12 space-y-12 pt-32">
        <div className="h-96 bg-brand-bg/50 animate-pulse rounded-[3rem] border border-brand-line" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[...Array(8)].map((_, i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (permissionError) {
    return (
      <div className="max-w-2xl mx-auto py-32 px-6 text-center">
        <div className="bg-white p-12 rounded-[3rem] border border-brand-line shadow-premium">
          <Filter className="w-16 h-16 text-brand-gold mx-auto mb-8 opacity-20" />
          <h2 className="text-4xl font-black text-brand-ink tracking-tighter mb-6 font-serif italic italic-shadow">{t('home.access_denied')}</h2>
          <p className="text-brand-muted font-medium mb-10 leading-relaxed uppercase tracking-widest text-xs opacity-60">
            {t('home.access_denied_sub')}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="px-12 py-5 bg-brand-ink text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl hover:bg-brand-accent transition-all"
          >
            {t('common.retry') || 'Retry Refresh'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg overflow-x-hidden">
      {/* Hero Section - The Boutique Experience */}
      <section className="relative min-h-screen flex items-center pt-20 overflow-hidden">
        {/* Dynamic Background Atmosphere */}
        <div className="absolute inset-0 z-0">
            <div className="absolute top-0 right-0 w-full h-full bg-brand-ink transform skew-y-6 origin-top-right transition-transform duration-1000" />
            <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/harvest/1920/1080?blur=4')] bg-cover bg-center opacity-10 mix-blend-overlay" />
            <div className="absolute inset-0 bg-gradient-to-br from-brand-ink via-transparent to-transparent opacity-80" />
        </div>

        <div className="container mx-auto px-6 relative z-10 grid lg:grid-cols-2 gap-20 items-center">
          <div className="space-y-10">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4 py-2 px-6 bg-white/10 backdrop-blur-md rounded-full border border-white/20 w-fit"
            >
              <div className="w-2 h-2 rounded-full bg-brand-gold animate-ping" />
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white">
                {t('home.hero.badge')}
              </span>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-6xl md:text-8xl font-black leading-[0.85] tracking-tighter text-white font-serif italic italic-shadow"
            >
              {t('home.hero.title')}
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-lg md:text-xl text-white/60 leading-relaxed font-medium max-w-lg mb-8"
            >
              {t('home.hero.subtitle')}
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap gap-6"
            >
              <button className="bg-brand-gold text-brand-ink px-12 py-6 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white transition-all shadow-2xl shadow-brand-gold/20 transform hover:-translate-y-1">
                {t('home.shop_now')}
              </button>
              <div className="flex items-center gap-4 text-white/40">
                 <div className="h-px w-12 bg-white/20" />
                 <span className="text-[10px] uppercase font-black tracking-widest leading-none">Established by the Nile</span>
              </div>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            transition={{ duration: 1, ease: [0.23, 1, 0.32, 1] }}
            className="relative hidden lg:block"
          >
             <div className="relative aspect-square">
               <div className="absolute inset-4 rounded-[4rem] border-2 border-white/10 rotate-6" />
               <div className="absolute inset-4 rounded-[4rem] border-2 border-brand-gold/20 -rotate-3" />
               <img 
                 src="https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&q=80&w=1200" 
                 alt="Boutique Harvest"
                 className="w-full h-full object-cover rounded-[3.5rem] shadow-2xl relative z-10"
               />
               <div className="absolute -bottom-12 -right-12 w-80 h-80 bg-brand-gold/20 rounded-full blur-[120px]" />
             </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div 
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10"
        >
           <div className="w-px h-20 bg-gradient-to-b from-brand-gold to-transparent opacity-40 mx-auto" />
        </motion.div>
      </section>

      {/* Boutique Navigation & Search */}
      <div className="sticky top-4 z-40 my-10">
        <div className="max-w-5xl mx-auto px-6">
          <div className="bg-white rounded-[2.5rem] shadow-premium border border-brand-line p-3 flex flex-col md:flex-row gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {['all', 'vegetables', 'fruits', 'organic'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all whitespace-nowrap shadow-sm border ${
                    activeCategory === cat 
                      ? 'bg-brand-ink text-white border-brand-ink' 
                      : 'bg-brand-bg text-brand-muted border-transparent hover:border-brand-accent-light'
                  }`}
                >
                  {t(`common.${cat}`)}
                </button>
              ))}
            </div>

            <div className="relative flex-grow">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted z-10" />
              <input 
                type="text" 
                placeholder={t('home.search_placeholder')} 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-14 pr-8 py-4.5 bg-brand-bg/50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-gold/20 transition-all text-sm font-bold tracking-tight"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Visual Divider */}
      <div className="container mx-auto px-6">
         <div className="flex items-center gap-6 mb-20 opacity-20">
            <div className="h-px flex-grow bg-brand-ink" />
            <Leaf className="w-12 h-12 text-brand-ink" />
            <div className="h-px flex-grow bg-brand-ink" />
         </div>
      </div>

      {/* Main Showcase */}
      <main className="container mx-auto px-6 pb-40">
        {/* Featured Header */}
        <div className="mb-20 space-y-4 text-center">
           <div className="flex items-center justify-center gap-3">
              <div className="w-12 h-px bg-brand-gold" />
              <span className="text-[10px] font-black uppercase tracking-[0.5em] text-brand-gold">{t('home.hero.badge')}</span>
              <div className="w-12 h-px bg-brand-gold" />
           </div>
           <h2 className="text-4xl md:text-6xl font-black text-brand-ink tracking-tighter uppercase italic font-serif italic-shadow">
              {activeCategory === 'all' ? (i18n.language === 'ar' ? 'المجموعة الكاملة' : 'The Nile Boutique') : t(`common.${activeCategory}`)}
           </h2>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-16">
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product, idx) => (
                <motion.div 
                   key={product.id}
                   layout
                   initial={{ opacity: 0, scale: 0.9 }}
                   animate={{ opacity: 1, scale: 1 }}
                   exit={{ opacity: 0, scale: 0.9 }}
                   transition={{ delay: idx * 0.05, duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                >
                  <ProductCard {...product} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-40 bg-white rounded-[4rem] border border-brand-line shadow-inner max-w-4xl mx-auto"
          >
             <ShoppingBag className="w-20 h-20 text-brand-gold opacity-10 mx-auto mb-8" />
             <h3 className="text-3xl font-black text-brand-ink tracking-tighter mb-4 uppercase italic font-serif">{t('home.no_products')}</h3>
             <p className="text-brand-muted font-medium mb-12 max-w-xs mx-auto text-xs uppercase tracking-widest leading-loose opacity-60">{t('home.no_products_sub')}</p>
             <button onClick={() => { setSearchTerm(''); setActiveCategory('all'); }} className="bg-brand-ink text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-brand-gold hover:text-brand-ink transition-all shadow-xl">
                Return to Boutique
             </button>
          </motion.div>
        )}

        {/* Values Showcase */}
        <section className="mt-40 grid lg:grid-cols-3 gap-12">
           <ValuePromo 
             icon={<Sprout />} 
             title="Wild Harvest" 
             desc="Untouched, organic treasures plucked from the fertile Nile basin daily."
           />
           <ValuePromo 
             icon={<Sparkles />} 
             title="Royal Quality" 
             desc="Every item hand-selected by our boutique curators for absolute perfection."
           />
           <ValuePromo 
             icon={<ArrowRight />} 
             title="Swift Flow" 
             desc="Hyper-local delivery logic ensuring your boutique basket arrives in 60 minutes."
           />
        </section>
      </main>

      {/* Footer Branding */}
      <footer className="bg-brand-ink text-white py-32 rounded-t-[5rem]">
         <div className="container mx-auto px-6 text-center space-y-12">
            <div className="w-24 h-24 bg-white/10 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-2xl backdrop-blur-3xl border border-white/10 overflow-hidden">
               <img src="https://res.cloudinary.com/dsc0lzmdt/image/upload/v1776565826/nile_r4qop4.jpg" alt="Logo" className="w-16 h-16 object-contain" />
            </div>
            <div className="space-y-4">
               <h3 className="text-4xl font-black tracking-tighter uppercase italic font-serif italic-shadow">
                  {i18n.language === 'ar' ? 'سلة النيل' : 'Salla El Nile'}
               </h3>
               <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.5em]">The Authentic Nile Harvest Boutique</p>
            </div>
            <div className="flex justify-center gap-10">
               <a href="#" className="text-white/40 hover:text-brand-gold transition-colors text-[10px] font-black uppercase tracking-widest">About</a>
               <a href="#" className="text-white/40 hover:text-brand-gold transition-colors text-[10px] font-black uppercase tracking-widest">Sustainability</a>
               <a href="#" className="text-white/40 hover:text-brand-gold transition-colors text-[10px] font-black uppercase tracking-widest">Contact</a>
            </div>
         </div>
      </footer>
    </div>
  );
}

const ValuePromo = ({ icon, title, desc }: { icon: any, title: string, desc: string }) => (
  <div className="bg-white p-12 rounded-[4rem] border border-brand-line hover:shadow-premium transition-all group hover:-translate-y-2">
     <div className="w-16 h-16 bg-brand-bg rounded-2xl flex items-center justify-center mb-8 border border-brand-line group-hover:bg-brand-gold group-hover:text-brand-ink transition-all">
        {icon}
     </div>
     <h4 className="text-2xl font-black text-brand-ink mb-4 font-serif italic tracking-tight uppercase group-hover:text-brand-accent transition-colors">{title}</h4>
     <p className="text-brand-muted text-sm font-medium leading-relaxed opacity-60">{desc}</p>
  </div>
);
