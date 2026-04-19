import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { LogIn, UserPlus, Globe } from 'lucide-react';

export default function UserAuth() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/unauthorized-domain') {
        setError(i18n.language === 'ar' 
          ? 'عذراً، هذا النطاق غير مصرح به في إعدادات Firebase. يرجى إضافة النطاق الحالي إلى قائمة النطاقات المصرح بها في وحدة تحكم Firebase.' 
          : 'This domain is not authorized in your Firebase settings. Please add this domain to the "Authorized Domains" list in your Firebase Authentication console.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white p-10 rounded-[2.5rem] border border-brand-line shadow-xl shadow-gray-100 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-bg rounded-full -mr-16 -mt-16 blur-3xl opacity-50"></div>
        
        <div className="text-center mb-10 relative z-10">
          <div className="w-16 h-16 bg-brand-accent-light rounded-2xl flex items-center justify-center mx-auto mb-6">
            {isRegister ? <UserPlus className="w-8 h-8 text-brand-accent" /> : <LogIn className="w-8 h-8 text-brand-accent" />}
          </div>
          <h1 className="text-3xl font-black text-brand-ink tracking-tighter mb-2">
            {isRegister ? t('auth.register.title') : t('auth.login.title')}
          </h1>
          <p className="text-brand-muted font-medium text-sm">
            {isRegister ? t('auth.register.subtitle') : t('auth.login.subtitle')}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-xs font-bold mb-6 border border-red-100 uppercase tracking-widest">
            {error}
          </div>
        )}

        <div className="space-y-4 relative z-10">
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-brand-line hover:border-brand-accent py-4 rounded-2xl transition-all font-black text-[11px] uppercase tracking-[0.15em] text-brand-ink disabled:opacity-50"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            {isRegister ? t('auth.register.google_btn') : t('auth.login.google_btn')}
          </button>

          <div className="text-center pt-6">
            {isRegister ? (
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted">
                {t('auth.login.login_link').split(' ')[0]}{' '}
                <Link to="/login" className="text-brand-accent hover:underline">
                    {t('auth.login.login_link').split(' ').slice(1).join(' ')}
                </Link>
              </p>
            ) : (
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted">
                {t('auth.login.register_link').split(' ').slice(0, -1).join(' ')}{' '}
                <Link to="/register" className="text-brand-accent hover:underline">
                    {t('auth.login.register_link').split(' ').slice(-1).join(' ')}
                </Link>
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
