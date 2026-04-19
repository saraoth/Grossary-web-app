import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Leaf, User as UserIcon, Globe, LogOut, LayoutDashboard, Menu, X, Package } from 'lucide-react';
import { useShoppingCart } from '../context/ShoppingCartContext';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export default function Navbar() {
  const { totalItems } = useShoppingCart();
  const { user, isAdmin, logout } = useAuth();
  const { i18n, t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'ar' ? 'en' : 'ar';
    i18n.changeLanguage(nextLang);
    document.dir = nextLang === 'ar' ? 'rtl' : 'ltr';
  };

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-700 ${scrolled ? 'py-2' : 'py-6'}`}>
      <div className="container mx-auto px-6">
        <div className={`flex items-center justify-between transition-all duration-700 rounded-[2.5rem] px-8 py-3 ${scrolled ? 'bg-white/90 backdrop-blur-2xl shadow-premium border border-brand-line' : 'bg-transparent'}`}>
          <Link to="/" className="flex items-center gap-4 group">
            <div className="relative w-14 h-14 md:w-16 md:h-16 flex items-center justify-center">
               {/* Decorative frames for the boutique look */}
               <div className="absolute inset-0 bg-white rounded-2xl shadow-lg border border-brand-line rotate-3 group-hover:rotate-6 transition-transform duration-500" />
               <div className="absolute inset-0 bg-brand-bg rounded-2xl border border-brand-line -rotate-2 group-hover:rotate-0 transition-transform duration-500" />
               
               {/* Salla El Nile Logo Integration */}
               <div className="relative z-10 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center overflow-hidden rounded-xl">
                  <img 
                    src="https://res.cloudinary.com/dsc0lzmdt/image/upload/v1776565826/nile_r4qop4.jpg" 
                    alt="Salla El Nile Logo"
                    className="w-full h-full object-contain transform group-hover:scale-110 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
               </div>
            </div>
            
            <div className="flex flex-col">
              <span className={`text-xl md:text-2xl font-black tracking-tight font-serif italic italic-shadow transition-colors duration-300 ${scrolled ? 'text-brand-ink' : 'text-white md:text-brand-ink'}`}>
                {i18n.language === 'ar' ? 'سلة النيل' : 'Salla El Nile'}
              </span>
              <span className={`text-[9px] font-black uppercase tracking-[0.4em] transition-colors duration-300 ${scrolled ? 'text-brand-gold' : 'text-brand-gold/60 md:text-brand-gold'}`}>
                {i18n.language === 'ar' ? 'جودتنا من نهر النيل' : 'Nile Freshness'}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-4 lg:gap-8">
             <div className="hidden lg:flex items-center gap-8">
                <NavLink to="/" label={t('common.home')} scrolled={scrolled} />
                <NavLink to="/track" label={t('navbar.track')} scrolled={scrolled} />
             </div>

             <div className="flex items-center gap-3">
                <button 
                  onClick={toggleLanguage} 
                  className={`hidden sm:flex items-center gap-2 group px-4 py-2 rounded-xl border transition-all ${
                    scrolled 
                      ? 'bg-white/50 hover:bg-white border-brand-line' 
                      : 'bg-white/10 hover:bg-white/20 border-white/20'
                  }`}
                >
                   <Globe className={`w-3.5 h-3.5 transition-transform group-hover:rotate-12 ${scrolled ? 'text-brand-gold' : 'text-white'}`} />
                   <span className={`text-[10px] font-black uppercase tracking-widest ${scrolled ? 'text-brand-ink' : 'text-white'}`}>
                     {i18n.language === 'ar' ? 'EN' : 'عربي'}
                   </span>
                </button>

                <Link 
                  to="/cart" 
                  className={`relative p-3.5 rounded-2xl transition-all shadow-xl group ${
                    scrolled 
                      ? 'bg-brand-ink text-white hover:bg-brand-accent shadow-brand-ink/20' 
                      : 'bg-white text-brand-ink hover:bg-brand-gold'
                  }`}
                >
                   <ShoppingCart className="w-5 h-5 group-hover:scale-110 transition-transform" />
                   {totalItems > 0 && (
                     <span className="absolute -top-2 -right-2 w-6 h-6 bg-brand-gold text-brand-ink rounded-full text-[10px] font-black flex items-center justify-center border-4 border-white shadow-lg">
                       {totalItems}
                     </span>
                   )}
                </Link>

                {user ? (
                  <div className="flex items-center gap-3 ml-1">
                     {isAdmin && (
                       <Link 
                         to="/admin/dashboard" 
                         className={`p-3.5 rounded-2xl transition-all shadow-sm ${
                           scrolled 
                             ? 'bg-brand-accent-light text-brand-accent hover:bg-brand-accent hover:text-white' 
                             : 'bg-white/10 text-white hover:bg-white hover:text-brand-ink border border-white/20'
                         }`}
                       >
                          <LayoutDashboard className="w-5 h-5" />
                       </Link>
                     )}
                     <button 
                       onClick={() => navigate('/orders')}
                       className={`p-3.5 rounded-2xl transition-all shadow-sm group border ${
                         scrolled 
                           ? 'bg-white border-brand-line hover:border-brand-accent' 
                           : 'bg-white/10 border-white/20 text-white hover:bg-white hover:text-brand-ink'
                       }`}
                     >
                       <Package className="w-5 h-5 group-hover:scale-110 transition-transform" />
                     </button>
                  </div>
                ) : (
                  <Link 
                    to="/login" 
                    className={`hidden sm:flex items-center gap-3 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-xl ${
                      scrolled 
                        ? 'bg-brand-ink text-white hover:bg-brand-accent shadow-brand-ink/10' 
                        : 'bg-white text-brand-ink hover:bg-brand-gold'
                    }`}
                  >
                     {t('navbar.login')}
                  </Link>
                )}

                <button 
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
                  className={`lg:hidden p-3.5 rounded-2xl transition-all active:scale-95 border ${
                    scrolled 
                      ? 'bg-white border-brand-line text-brand-ink' 
                      : 'bg-white/10 border-white/20 text-white'
                  }`}
                >
                   {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
             </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
         {mobileMenuOpen && (
           <motion.div 
             initial={{ opacity: 0, x: '100%' }}
             animate={{ opacity: 1, x: 0 }}
             exit={{ opacity: 0, x: '100%' }}
             className="lg:hidden fixed inset-0 z-[60] bg-white p-6 pt-32 flex flex-col"
           >
              <div className="mb-12 text-center">
                <div className="w-20 h-20 bg-brand-bg rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-brand-line">
                  <img 
                    src="https://res.cloudinary.com/dsc0lzmdt/image/upload/v1776565826/nile_r4qop4.jpg" 
                    alt="Logo"
                    className="w-14 h-14 object-contain"
                  />
                </div>
                <h2 className="text-4xl font-black text-brand-ink italic font-serif italic-shadow">
                   {i18n.language === 'ar' ? 'سلة النيل' : 'Salla El Nile'}
                </h2>
              </div>

              <div className="flex flex-col gap-10 items-center text-center">
                 <Link to="/" onClick={() => setMobileMenuOpen(false)} className="text-3xl font-black tracking-tighter uppercase italic text-brand-ink">{t('common.home')}</Link>
                 <Link to="/track" onClick={() => setMobileMenuOpen(false)} className="text-3xl font-black tracking-tighter uppercase italic text-brand-ink">{t('navbar.track')}</Link>
                 <div className="w-12 h-px bg-brand-line" />
                 {!user ? (
                   <div className="flex flex-col gap-4 w-full px-6">
                      <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="w-full py-6 bg-brand-ink text-white rounded-3xl font-black uppercase tracking-widest text-xs shadow-xl shadow-brand-ink/20">{t('navbar.login')}</Link>
                      <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="w-full py-6 bg-white border border-brand-line text-brand-ink rounded-3xl font-black uppercase tracking-widest text-xs">{t('common.register')}</Link>
                   </div>
                 ) : (
                   <div className="flex flex-col gap-4 w-full px-6">
                      <Link to="/orders" onClick={() => setMobileMenuOpen(false)} className="w-full py-6 bg-brand-bg border border-brand-line rounded-3xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3">
                        <Package className="w-5 h-5 text-brand-accent" />
                        {t('auth.profile.my_orders')}
                      </Link>
                      <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="w-full py-6 bg-red-50 text-red-500 rounded-3xl font-black uppercase tracking-widest text-xs border border-red-100 flex items-center justify-center gap-3">
                        <LogOut className="w-5 h-5" />
                        {t('common.logout')}
                      </button>
                   </div>
                 )}
                 
                 <button onClick={() => { toggleLanguage(); setMobileMenuOpen(false); }} className="mt-4 flex items-center gap-3 px-6 py-3 bg-brand-accent-light text-brand-accent rounded-2xl font-black uppercase tracking-widest text-[10px]">
                   <Globe className="w-4 h-4" />
                   {i18n.language === 'ar' ? 'English Version' : 'النسخة العربية'}
                 </button>
              </div>
           </motion.div>
         )}
      </AnimatePresence>
    </nav>
  );
}

const NavLink = ({ to, label, scrolled }: { to: string; label: string; scrolled: boolean }) => (
  <Link to={to} className={`text-[10px] font-black uppercase tracking-[0.3em] transition-colors relative group py-2 ${scrolled ? 'text-brand-muted hover:text-brand-ink' : 'text-white/70 hover:text-white'}`}>
    {label}
    <span className={`absolute bottom-0 left-0 w-0 h-0.5 transition-all duration-300 group-hover:w-full ${scrolled ? 'bg-brand-gold' : 'bg-white'}`} />
  </Link>
);
