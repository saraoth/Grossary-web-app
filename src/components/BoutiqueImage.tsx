import React, { useState } from 'react';
import { Leaf, ImageOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Skeleton from './Skeleton';
import { useTranslation } from 'react-i18next';

interface BoutiqueImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectRatio?: 'square' | 'portrait' | 'landscape' | 'video' | 'auto';
  borderRadius?: string;
}

export default function BoutiqueImage({ 
  src, 
  alt, 
  className = '', 
  aspectRatio = 'auto',
  borderRadius = 'rounded-2xl'
}: BoutiqueImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const { t, i18n } = useTranslation();

  const getAspectRatioClass = () => {
    switch (aspectRatio) {
      case 'square': return 'aspect-square';
      case 'portrait': return 'aspect-[4/5]';
      case 'landscape': return 'aspect-[1.5/1]';
      case 'video': return 'aspect-video';
      default: return '';
    }
  };

  return (
    <div className={`relative overflow-hidden bg-brand-bg ${getAspectRatioClass()} ${borderRadius} ${className}`}>
      <AnimatePresence>
        {!isLoaded && !hasError && (
          <motion.div
            key="skeleton"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10"
          >
            <Skeleton className="w-full h-full" />
          </motion.div>
        )}
      </AnimatePresence>

      {hasError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-brand-accent-light/30">
          <ImageOff className="w-8 h-8 text-brand-accent opacity-20" />
          <span className="text-[8px] font-black uppercase tracking-[0.3em] text-brand-accent opacity-60 text-center px-4">
            {i18n.language === 'ar' ? 'الصورة غير متوفرة' : 'Image Unavailable'}
          </span>
        </div>
      ) : (
        <motion.img
          initial={{ opacity: 0 }}
          animate={{ opacity: isLoaded ? 1 : 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          src={src}
          alt={alt}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      )}

      {/* Decorative Brand Accent (Top Right) */}
      {!hasError && isLoaded && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
           <Leaf className="w-3 h-3 text-brand-accent rotate-12" />
        </div>
      )}
    </div>
  );
}
