import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { LogIn, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    
    try {
      const result = await signInWithPopup(auth, provider);
      const adminDoc = await getDoc(doc(db, 'admins', result.user.uid));
      const adminEmails = ['hudahussain258@gmail.com', 'bedobodda22@gmail.com'];
      
      if (adminDoc.exists() || (result.user.email && adminEmails.includes(result.user.email))) {
        navigate('/admin/dashboard');
      } else {
        setError(`${t('admin.login.error_prefix')} (${result.user.uid}) ${t('admin.login.error_suffix')}`);
      }
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.code === 'auth/unauthorized-domain') {
        setError(i18n.language === 'ar'
          ? 'عملية الدخول مرفوضة. هذا النطاق غير مصرح به في إعدادات Firebase الخاصة بك.'
          : 'Access denied. This domain is not authorized in your Firebase Console.');
      } else {
        setError(t('common.error'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 px-4">
      <div className="bg-white p-12 rounded-3xl border border-brand-line text-center">
        <div className="bg-brand-bg w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8 border border-brand-line">
          <ShieldCheck className="w-10 h-10 text-brand-accent" />
        </div>
        
        <h1 className="text-3xl font-black text-brand-ink tracking-tighter">{t('admin.login.title')}</h1>
        <p className="text-brand-muted mt-2 font-medium">{t('admin.login.subtitle')}</p>

        {error && (
          <div className="mt-8 flex items-center gap-3 bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 text-[11px] font-black uppercase tracking-widest text-left rtl:text-right">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <button 
          onClick={handleLogin}
          disabled={loading}
          className="mt-10 w-full bg-white border border-brand-line text-brand-ink py-4 rounded-xl font-bold hover:bg-brand-bg transition-colors flex items-center justify-center gap-4 text-xs uppercase tracking-widest disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-brand-accent" />
          ) : (
            <>
              <img src="https://www.gstatic.com/firebase/builtins/external/google_g_logo.svg" alt="Google" className="w-5 h-5" />
              {t('admin.login.google_btn')}
            </>
          )}
        </button>
        
        <div className="mt-10 pt-8 border-t border-brand-line flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-brand-muted">
          <LogIn className="w-3 h-3" />
          {t('admin.login.title')}
        </div>
      </div>
    </div>
  );
}
