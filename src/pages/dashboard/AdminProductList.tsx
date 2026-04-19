import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Plus, Pencil, Trash2, Loader2, PackageOpen, ImageOff, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../lib/utils';
import { useTranslation } from 'react-i18next';
import { DEFAULT_PRODUCT_IMAGE } from '../../constants';

interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  category: string;
  imageUrl: string;
}

export default function AdminProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, i18n } = useTranslation();

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
  };

  useEffect(() => {
    const q = query(collection(db, 'products'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Product[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Product);
      });
      data.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setProducts(data);
      setLoading(false);
    }, (error) => {
      console.error("Admin products sync failed:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (window.confirm(i18n.language === 'ar' ? 'هل أنت متأكد من حذف هذا المنتج؟' : 'Are you sure you want to delete this product?')) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (err) {
        console.error('Delete failed:', err);
        alert(t('common.error'));
      }
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-accent animate-spin" /></div>;

  return (
    <div className="space-y-10 max-w-6xl pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-brand-ink tracking-tighter">{t('admin.products.title')}</h1>
          <p className="text-brand-muted font-medium text-sm mt-1">Manage your boutique selection and inventory.</p>
        </div>
        <Link to="/admin/dashboard/products/add" className="bg-brand-ink text-white px-10 py-4 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl shadow-brand-ink/10 text-[10px] uppercase tracking-widest whitespace-nowrap">
          <Plus className="w-4 h-4" /> {t('admin.products.add_btn')}
        </Link>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-brand-line shadow-sm p-4 flex flex-col md:flex-row gap-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0">
          {['all', 'vegetables', 'fruits'].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-8 py-3 rounded-xl font-black uppercase tracking-widest text-[9px] transition-all whitespace-nowrap border ${
                activeCategory === cat 
                  ? 'bg-brand-ink text-white border-brand-ink shadow-lg shadow-brand-ink/20' 
                  : 'bg-brand-bg text-brand-muted border-transparent hover:border-brand-line'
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
            className="w-full pl-14 pr-8 py-4 bg-brand-bg/50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent-light/50 transition-all text-sm font-bold"
          />
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-brand-line shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right min-w-[800px]">
          <thead className="bg-brand-bg border-b border-brand-line uppercase text-[10px] font-black tracking-[0.2em] text-brand-muted">
            <tr>
              <th className="px-10 py-6">{t('admin.products.table_product')}</th>
              <th className="px-6 py-6">{t('admin.products.table_category')}</th>
              <th className="px-6 py-6">{t('admin.products.table_price')}</th>
              <th className="px-6 py-6">{t('admin.products.form_stock')}</th>
              <th className="px-10 py-6 rtl:text-left text-right">{t('admin.products.table_actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product: any) => (
                <tr key={product.id} className="hover:bg-brand-bg transition-colors group">
                  <td className="px-10 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-brand-bg border border-brand-line flex items-center justify-center p-1 shrink-0">
                        {product.imageUrl ? (
                          <img 
                            src={product.imageUrl} 
                            alt={product.name} 
                            className="w-full h-full object-cover rounded-lg" 
                            referrerPolicy="no-referrer"
                            onError={handleImageError}
                          />
                        ) : (
                          <ImageOff className="w-5 h-5 text-brand-muted opacity-40" />
                        )}
                      </div>
                      <span className="font-bold text-brand-ink tracking-tight">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <span className="px-3 py-1 rounded bg-brand-accent-light text-brand-accent text-[9px] font-black uppercase tracking-widest">
                      {t(`common.${product.category}`)}
                    </span>
                  </td>
                  <td className="px-6 py-6 font-medium">
                    <div className="flex flex-col">
                      <span className="font-black text-brand-accent leading-none tracking-tight">{formatPrice(product.price, product.currency).egp}</span>
                      <span className="text-[10px] text-brand-muted font-bold tracking-widest uppercase mt-1">{formatPrice(product.price, product.currency).usd}</span>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex items-center gap-2">
                       <span className={`w-2 h-2 rounded-full ${product.quantity > 5 ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
                       <span className={`font-black text-xs tabular-nums ${(product.quantity || 0) <= 5 ? 'text-red-600' : 'text-brand-ink'}`}>
                         {product.quantity || 0}
                       </span>
                    </div>
                  </td>
                  <td className="px-10 py-6 text-right rtl:text-left">
                    <div className="flex items-center justify-end rtl:justify-start gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link to={`/admin/dashboard/products/edit/${product.id}`} className="p-2 text-brand-muted hover:text-brand-accent transition-colors border border-brand-line rounded-lg hover:border-brand-accent">
                        <Pencil className="w-4 h-4" />
                      </Link>
                      <button onClick={() => handleDelete(product.id)} className="p-2 text-brand-muted hover:text-red-500 transition-colors border border-brand-line rounded-lg hover:border-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center text-gray-400 font-medium">
                   <div className="flex flex-col items-center gap-2">
                     <PackageOpen className="w-10 h-10 opacity-20" />
                     {t('admin.products.empty')}
                   </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
