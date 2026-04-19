import React from 'react';
import { ShoppingCart, Leaf, ImageOff } from 'lucide-react';
import { useShoppingCart } from '../context/ShoppingCartContext';
import { formatPrice } from '../lib/utils';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_PRODUCT_IMAGE } from '../constants';
import BoutiqueImage from './BoutiqueImage';

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  currency: string;
  category: string;
  imageUrl: string;
  isDiscounted?: boolean;
  discountPercentage?: number;
}

export default function ProductCard({ id, name, price, currency, category, imageUrl, isDiscounted, discountPercentage }: ProductCardProps) {
  const { addToCart } = useShoppingCart();
  const { t, i18n } = useTranslation();

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
  };

  const discountedPrice = isDiscounted && discountPercentage 
    ? price * (1 - discountPercentage / 100)
    : price;

  const originalPriceFormatted = formatPrice(price, currency);
  const currentPriceFormatted = formatPrice(discountedPrice, currency);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -12, scale: 1.02 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      className="bg-white rounded-[3rem] overflow-hidden border border-brand-line hover:border-brand-gold/30 transition-all group flex flex-col shadow-sm hover:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] relative"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-brand-bg p-2 flex items-center justify-center">
        {imageUrl ? (
          <BoutiqueImage 
            src={imageUrl} 
            alt={name} 
            aspectRatio="auto"
            borderRadius="rounded-[2.5rem]"
            className="w-full h-full group-hover:scale-110 transition-transform duration-1000"
          />
        ) : (
          <div className="w-full h-full bg-brand-accent-light rounded-[2.5rem] flex flex-col items-center justify-center gap-4">
             <Leaf className="w-16 h-16 text-brand-accent opacity-20" />
             <span className="text-[9px] font-black uppercase tracking-[0.4em] text-brand-accent opacity-40">{t('common.harvesting')}</span>
          </div>
        )}
        
        {/* Floating Badges */}
        <div className={`absolute top-8 flex flex-col gap-3 ${i18n.language === 'ar' ? 'right-8' : 'left-8'} items-${i18n.language === 'ar' ? 'end' : 'start'} z-20`}>
           <span className="bg-brand-ink text-white text-[8px] font-black uppercase tracking-[0.3em] px-4 py-2 rounded-full shadow-xl">
             {t(`common.${category}`)}
           </span>
           {isDiscounted && discountPercentage && (
             <span className="bg-brand-gold text-brand-ink text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-full shadow-xl">
               -{discountPercentage}%
             </span>
           )}
        </div>

        {/* Dynamic Action Overlay */}
        <div className="absolute inset-x-4 bottom-4 z-30 translate-y-20 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
           <button 
             onClick={(e) => {
               e.stopPropagation();
               addToCart({ id, name, price: discountedPrice, currency, imageUrl, quantity: 1 });
             }}
             className="w-full bg-brand-ink hover:bg-brand-gold text-white hover:text-brand-ink py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl transition-all active:scale-95"
           >
             {t('product.add_to_cart')}
           </button>
        </div>
      </div>
      
      <div className="px-8 py-8 flex flex-col flex-grow bg-white">
        <div className="space-y-3">
          <h3 className="font-black text-brand-ink tracking-tight text-xl leading-tight font-serif italic text-shadow group-hover:text-brand-accent transition-colors line-clamp-1">
            {name}
          </h3>
          
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-black text-brand-ink tracking-tighter">{currentPriceFormatted.egp}</span>
              {isDiscounted && (
                <span className="text-sm text-brand-muted line-through opacity-40 decoration-brand-gold decoration-2">{originalPriceFormatted.egp}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
               <div className="h-px w-4 bg-brand-gold" />
               <span className="text-[10px] text-brand-muted font-black tracking-widest uppercase opacity-60">
                 {currentPriceFormatted.usd}
               </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
