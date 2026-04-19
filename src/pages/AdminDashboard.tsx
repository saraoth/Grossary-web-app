import { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  Package, 
  ShoppingBag, 
  Plus, 
  LogOut, 
  LayoutDashboard,
  Settings,
  Store,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AdminProductList from './dashboard/AdminProductList';
import AdminOrderList from './dashboard/AdminOrderList';
import ProductForm from './dashboard/ProductForm';
import AdminPromotions from './dashboard/AdminPromotions';
import { useTranslation } from 'react-i18next';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { formatPrice } from '../lib/utils';

export default function AdminDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t, i18n } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Close sidebar on mobile by default
  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { label: t('admin.dashboard.inventory'), path: '/admin/dashboard/products', icon: Package },
    { label: t('admin.dashboard.orders'), path: '/admin/dashboard/orders', icon: ShoppingBag },
    { label: t('admin.promotions.title'), path: '/admin/dashboard/promotions', icon: Plus },
  ];

  return (
    <div className="flex min-h-screen bg-brand-bg md:rounded-[3rem] md:overflow-hidden border-t md:border border-brand-line shadow-2xl relative">
      {/* Sidebar */}
      <aside className={`bg-white border-brand-line flex flex-col transition-all duration-500 ease-in-out relative z-30 ${i18n.language === 'ar' ? 'border-l' : 'border-r'} ${isSidebarOpen ? 'w-72' : 'w-24'}`}>
        <div className="p-8 border-b border-brand-line flex items-center justify-between">
          <div className={`overflow-hidden transition-all duration-300 ${isSidebarOpen ? 'w-auto opacity-100' : 'w-0 opacity-0'}`}>
            <span className="font-black text-[12px] uppercase tracking-[0.3em] text-brand-ink whitespace-nowrap">{t('admin.dashboard.settings')}</span>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
            className="p-3 hover:bg-brand-bg rounded-2xl transition-all active:scale-95"
          >
            <Settings className={`w-5 h-5 text-brand-muted transition-transform duration-500 ${isSidebarOpen ? 'rotate-90' : 'rotate-0'}`} />
          </button>
        </div>

        <nav className="flex-grow p-6 space-y-3 overflow-y-auto no-scrollbar">
          <Link
            to="/admin/dashboard"
            className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all group border ${
              location.pathname === '/admin/dashboard' 
                ? 'bg-brand-ink text-white border-brand-ink shadow-2xl shadow-brand-ink/20' 
                : 'text-brand-muted border-transparent hover:border-brand-line hover:text-brand-ink'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 shrink-0 transition-transform ${location.pathname === '/admin/dashboard' ? 'scale-110' : 'group-hover:scale-110'}`} />
            <span className={`transition-all duration-300 absolute left-20 ${i18n.language === 'ar' ? 'right-20' : 'left-20'} whitespace-nowrap ${!isSidebarOpen && 'opacity-0 pointer-events-none translate-x-10'}`}>
              {i18n.language === 'ar' ? 'نظرة عامة' : 'Overview'}
            </span>
          </Link>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-4 px-5 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all group border relative ${
                location.pathname === item.path 
                  ? 'bg-brand-ink text-white border-brand-ink shadow-2xl shadow-brand-ink/20' 
                  : 'text-brand-muted border-transparent hover:border-brand-line hover:text-brand-ink'
              }`}
            >
              <item.icon className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110" />
              <span className={`transition-all duration-300 absolute left-20 ${i18n.language === 'ar' ? 'right-20' : 'left-20'} whitespace-nowrap ${!isSidebarOpen && 'opacity-0 pointer-events-none translate-x-10'}`}>
                {item.label}
              </span>
            </Link>
          ))}
        </nav>

        <div className="p-6 border-t border-brand-line space-y-3 bg-brand-bg/20">
          <Link 
            to="/" 
            className="flex items-center gap-4 px-5 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] text-brand-muted hover:bg-white hover:text-brand-ink transition-all border border-transparent hover:border-brand-line"
          >
             <Store className="w-5 h-5 shrink-0" />
             <span className={`transition-opacity duration-300 whitespace-nowrap ${!isSidebarOpen && 'opacity-0 pointer-events-none'}`}>{t('navbar.store')}</span>
          </Link>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] text-red-500 hover:bg-red-50 transition-all border border-transparent hover:border-red-100"
          >
            <LogOut className="w-5 h-5 shrink-0 rtl:rotate-180" />
            <span className={`transition-opacity duration-300 whitespace-nowrap ${!isSidebarOpen && 'opacity-0 pointer-events-none'}`}>{t('admin.dashboard.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow overflow-x-hidden bg-brand-bg min-h-screen">
        <div className="p-4 md:p-12 lg:p-16">
          <Routes>
            <Route path="/" element={<DashboardOverview />} />
            <Route path="/products" element={<AdminProductList />} />
            <Route path="/products/add" element={<ProductForm />} />
            <Route path="/products/edit/:id" element={<ProductForm />} />
            <Route path="/orders" element={<AdminOrderList />} />
            <Route path="/promotions" element={<AdminPromotions />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function DashboardOverview() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const adminName = user?.email?.split('@')[0] || 'Admin';

  const [stats, setStats] = useState({
    orders: 0,
    revenue: 0,
    products: 0,
    recentOrders: [] as any[]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const productsSnap = await getDocs(collection(db, 'products'));
        const ordersSnap = await getDocs(collection(db, 'orders'));
        
        let totalRevenue = 0;
        const orders: any[] = [];
        
        ordersSnap.forEach(doc => {
          const data = doc.data();
          totalRevenue += data.totalAmount || 0;
          orders.push({ id: doc.id, ...data });
        });

        // Sort for recent activity
        const sortedOrders = orders.sort((a, b) => 
          (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
        ).slice(0, 5);

        setStats({
          orders: ordersSnap.size,
          revenue: totalRevenue,
          products: productsSnap.size,
          recentOrders: sortedOrders
        });
      } catch (error) {
        console.error("Dashboard stats error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-12 max-w-5xl">
      <header className="relative">
        <div className="absolute -left-8 top-0 bottom-0 w-1 bg-brand-accent rounded-full opacity-0 lg:opacity-100" />
        <span className="text-brand-accent font-black text-[10px] uppercase tracking-[0.3em] mb-3 block">{t('admin.dashboard.settings')}</span>
        <h1 className="text-4xl md:text-5xl font-black text-brand-ink tracking-tighter leading-none">{t('admin.dashboard.inventory')}</h1>
        <p className="text-brand-muted mt-4 font-medium max-w-lg leading-relaxed">{t('admin.dashboard.greeting', { name: adminName })}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-10 rounded-[2.5rem] border border-brand-line flex items-center gap-8 group hover:border-brand-accent transition-all shadow-sm hover:shadow-xl hover:shadow-brand-accent/5">
           <div className="bg-brand-bg p-5 rounded-2xl border border-brand-line group-hover:bg-brand-accent-light group-hover:border-brand-accent transition-all text-brand-muted group-hover:text-brand-accent shadow-inner">
             <ShoppingBag className="w-7 h-7" />
           </div>
           <div>
             <p className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-2">{t('admin.dashboard.orders')}</p>
             <p className="text-4xl font-black text-brand-ink tabular-nums">{stats.orders}</p>
           </div>
        </div>
        <div className="bg-white p-10 rounded-[2.5rem] border border-brand-line flex items-center gap-8 group hover:border-brand-accent transition-all shadow-sm hover:shadow-xl hover:shadow-brand-accent/5">
           <div className="bg-brand-bg p-5 rounded-2xl border border-brand-line group-hover:bg-brand-accent-light group-hover:border-brand-accent transition-all text-brand-muted group-hover:text-brand-accent shadow-inner">
             <TrendingUp className="w-7 h-7" />
           </div>
           <div>
             <p className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-2">{t('admin.dashboard.total_revenue')}</p>
             <p className="text-3xl font-black text-brand-ink tabular-nums">{formatPrice(stats.revenue).egp}</p>
           </div>
        </div>
        <div className="bg-white p-10 rounded-[2.5rem] border border-brand-line flex items-center gap-8 group hover:border-brand-accent transition-all shadow-sm hover:shadow-xl hover:shadow-brand-accent/5">
           <div className="bg-brand-bg p-5 rounded-2xl border border-brand-line group-hover:bg-brand-accent-light group-hover:border-brand-accent transition-all text-brand-muted group-hover:text-brand-accent shadow-inner">
             <Package className="w-7 h-7" />
           </div>
           <div>
             <p className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] mb-2">{t('admin.dashboard.active_items')}</p>
             <p className="text-4xl font-black text-brand-ink tabular-nums">{stats.products}</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-10 rounded-[2.5rem] border border-brand-line shadow-sm">
           <div className="flex items-center justify-between mb-10 pb-6 border-b border-brand-line">
              <h2 className="text-xl font-black text-brand-ink tracking-tighter uppercase text-[12px] tracking-[0.3em]">{t('admin.dashboard.recent_orders')}</h2>
              <Link to="/admin/dashboard/orders" className="text-[10px] font-black text-brand-accent uppercase tracking-widest flex items-center gap-2 hover:gap-4 transition-all">
                {t('common.view_all')} <ChevronRight className="w-4 h-4" />
              </Link>
           </div>
           
           <div className="space-y-4">
              {stats.recentOrders.length > 0 ? (
                stats.recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-5 rounded-2xl bg-brand-bg/50 border border-brand-line/50 hover:bg-white hover:border-brand-accent transition-all group">
                    <div className="flex items-center gap-5">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center font-black text-[10px] text-brand-muted border border-brand-line group-hover:border-brand-accent transition-all">
                        {order.customerName?.[0]?.toUpperCase() || 'G'}
                      </div>
                      <div>
                        <p className="text-sm font-black text-brand-ink leading-none mb-1">{order.customerName}</p>
                        <p className="text-[9px] font-bold text-brand-muted uppercase tracking-widest">#{order.id.slice(-6).toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-brand-ink leading-none mb-2">{formatPrice(order.totalAmount).egp}</p>
                      <span className={`text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                        order.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-green-50 text-green-600 border-green-100'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-brand-muted">
                  <BarChart3 className="w-12 h-12 text-brand-line mb-4 opacity-50" />
                  <p className="text-sm font-medium">{t('admin.dashboard.no_recent')}</p>
                </div>
              )}
           </div>
        </div>

        <div className="bg-brand-ink p-10 rounded-[2.5rem] text-white overflow-hidden relative group">
           <div className="absolute top-0 right-0 w-64 h-64 bg-brand-accent/20 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="relative z-10 flex flex-col h-full">
              <h3 className="text-3xl font-black tracking-tighter mb-4 leading-tight">Quick<br/>Management</h3>
              <p className="text-white/40 text-sm font-medium mb-12 leading-relaxed">Fast-track your daily operations with these convenient links.</p>
              
              <div className="space-y-4 mt-auto">
                 <Link to="/admin/dashboard/products/add" className="flex items-center justify-between w-full p-6 bg-white/5 rounded-2xl border border-white/10 hover:bg-white hover:text-brand-ink transition-all group/btn">
                    <span className="text-[10px] font-black uppercase tracking-widest">New Product</span>
                    <Plus className="w-4 h-4 group-hover/btn:rotate-90 transition-transform" />
                 </Link>
                 <Link to="/admin/dashboard/promotions" className="flex items-center justify-between w-full p-6 bg-white/5 rounded-2xl border border-white/10 hover:bg-white hover:text-brand-ink transition-all group/btn">
                    <span className="text-[10px] font-black uppercase tracking-widest">Campaigns</span>
                    <ChevronRight className="w-4 h-4" />
                 </Link>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
