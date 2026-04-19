import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ArrowRight, ArrowLeft, ShoppingBasket, ImageOff } from 'lucide-react';
import { useShoppingCart } from '../context/ShoppingCartContext';
import { formatPrice } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_PRODUCT_IMAGE } from '../constants';

export default function Cart() {
  const { cartItems, addToCart, decreaseQuantity, removeFromCart, totalPrice } = useShoppingCart();
  const { t, i18n } = useTranslation();

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="bg-green-50 p-6 rounded-full mb-6">
          <ShoppingBasket className="w-16 h-16 text-green-500" />
        </div>
        <h2 className="text-3xl font-black text-brand-ink tracking-tighter">{t('cart.empty')}</h2>
        <p className="text-brand-muted mt-2 max-w-md font-medium">{t('cart.empty_sub')}</p>
        <Link to="/" className="mt-8 bg-brand-ink text-white px-10 py-4 rounded-xl font-bold hover:bg-black transition-colors flex items-center gap-3 text-sm uppercase tracking-widest shadow-lg shadow-gray-200">
          {t('cart.browse')} {i18n.language === 'ar' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-4xl font-black text-brand-ink mb-12 tracking-tighter">{t('cart.title')}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-4">
          <AnimatePresence>
            {cartItems.map((item) => (
              <motion.div 
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white p-6 rounded-3xl border border-brand-line flex gap-6 items-center hover:border-brand-accent transition-all group"
              >
                <div className="w-24 h-24 rounded-2xl overflow-hidden bg-brand-bg border border-brand-line flex items-center justify-center p-1 shrink-0">
                  {item.imageUrl ? (
                    <img 
                      src={item.imageUrl} 
                      alt={item.name} 
                      className="w-full h-full object-cover rounded-xl"
                      referrerPolicy="no-referrer"
                      onError={handleImageError}
                    />
                  ) : (
                    <ImageOff className="w-8 h-8 text-brand-muted opacity-40" />
                  )}
                </div>
                
                <div className="flex-grow">
                  <h3 className="font-black text-brand-ink text-lg tracking-tight">{item.name}</h3>
                  <div className="flex flex-col mt-1">
                    <p className="text-brand-accent font-black leading-tight text-xl">{formatPrice(item.price, item.currency).egp}</p>
                    <p className="text-[10px] text-brand-muted font-black tracking-widest uppercase mt-1">{formatPrice(item.price, item.currency).usd}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 bg-white px-4 py-2 border border-brand-line rounded-2xl">
                  <button 
                    onClick={() => decreaseQuantity(item.id)}
                    className="p-1 hover:text-brand-accent transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center font-black text-brand-ink text-sm">{item.quantity}</span>
                  <button 
                    onClick={() => addToCart(item)}
                    className="p-1 hover:text-brand-accent transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button 
                  onClick={() => removeFromCart(item.id)}
                  className="p-2 text-brand-line hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-10 rounded-3xl border border-brand-line sticky top-24 shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-bg rounded-full -mr-16 -mt-16 blur-3xl opacity-50"></div>
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted mb-8 border-b border-brand-line pb-4 relative z-10">{t('cart.order_summary')}</h3>
            <div className="space-y-6 mb-10 relative z-10">
              <div className="flex justify-between items-start text-brand-muted font-bold text-[11px] uppercase tracking-widest">
                <span>{t('cart.subtotal')}</span>
                <div className="text-right rtl:text-left">
                  <p className="text-brand-ink font-black text-sm">{formatPrice(totalPrice).egp}</p>
                  <p className="text-[9px] opacity-70 tracking-widest uppercase mt-1">{formatPrice(totalPrice).usd}</p>
                </div>
              </div>
              <div className="flex justify-between items-center text-brand-muted font-bold text-[11px] uppercase tracking-widest">
                <span>{t('cart.delivery')}</span>
                <span className="text-brand-accent font-black tracking-widest text-[10px] bg-brand-accent-light px-3 py-1 rounded-sm">{t('cart.delivery_free')}</span>
              </div>
              <div className="border-t border-brand-line pt-8 flex justify-between items-center">
                <span className="text-lg font-black text-brand-ink tracking-tighter uppercase">{t('common.total')}</span>
                <div className="text-right rtl:text-left">
                  <p className="text-3xl font-black text-brand-accent leading-none tracking-tighter">{formatPrice(totalPrice).egp}</p>
                  <p className="text-[10px] text-brand-muted font-black tracking-[0.2em] uppercase mt-2">{formatPrice(totalPrice).usd}</p>
                </div>
              </div>
            </div>
            
            <Link to="/checkout" className="w-full bg-brand-ink text-white py-5 rounded-xl font-black hover:bg-black transition-colors flex items-center justify-center gap-3 text-[12px] uppercase tracking-[0.2em] relative z-10 shadow-lg shadow-gray-200">
              {t('cart.checkout')} {i18n.language === 'ar' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
