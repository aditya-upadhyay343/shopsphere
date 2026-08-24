import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Store, Star } from 'lucide-react';
import { sellerService } from '../../services/adminSellerServices';
import ProductCard from '../../components/product/ProductCard';
import { PageLoader, ErrorState, EmptyState } from '../../components/common/States';

const Storefront = () => {
  const { idOrSlug } = useParams();
  const [seller, setSeller] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { seller: s, products: p } = await sellerService.getStorefront(idOrSlug);
      setSeller(s);
      setProducts(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [idOrSlug]);

  if (loading) return <PageLoader label="Loading store..." />;
  if (error) return <div className="container-page py-10"><ErrorState message={error} onRetry={load} /></div>;
  if (!seller) return null;

  return (
    <div>
      <div className="bg-gradient-to-r from-brand-700 to-brand-500 text-white py-10">
        <div className="container-page flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-white flex items-center justify-center overflow-hidden shrink-0">
            {seller.logo?.url ? (
              <img src={seller.logo.url} alt={seller.storeName} className="w-full h-full object-cover" />
            ) : (
              <Store className="text-brand-600" size={28} />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{seller.storeName}</h1>
            {seller.ratingCount > 0 && (
              <p className="flex items-center gap-1 text-sm text-brand-100 mt-1">
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
                {seller.ratingAverage.toFixed(1)} ({seller.ratingCount} ratings)
              </p>
            )}
            {seller.storeDescription && <p className="text-sm text-brand-100 mt-1 max-w-xl">{seller.storeDescription}</p>}
          </div>
        </div>
      </div>

      <div className="container-page py-8">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Products from this store ({products.length})</h2>
        {products.length === 0 ? (
          <EmptyState title="No products listed yet" />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Storefront;
