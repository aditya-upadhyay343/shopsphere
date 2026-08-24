import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Trash2, ShoppingCart } from 'lucide-react';
import { wishlistService } from '../../services/shoppingServices';
import { useCart } from '../../context/CartContext';
import { PageLoader, EmptyState } from '../../components/common/States';
import { formatCurrency, finalPrice } from '../../utils/format';

const Wishlist = () => {
  const [wishlist, setWishlist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const { refreshCart } = useCart();

  const load = async () => {
    setLoading(true);
    try {
      const { wishlist: wl } = await wishlistService.getWishlist();
      setWishlist(wl);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRemove = async (productId) => {
    setBusyId(productId);
    try {
      const { wishlist: wl } = await wishlistService.removeFromWishlist(productId);
      setWishlist(wl);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveToCart = async (productId) => {
    setBusyId(productId);
    try {
      await wishlistService.moveToCart(productId);
      toast.success('Moved to cart');
      await refreshCart();
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <PageLoader label="Loading your wishlist..." />;

  if (!wishlist || wishlist.products.length === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Your wishlist is empty"
          description="Save items you love for later."
          action={
            <Link to="/products" className="btn-primary">
              Browse Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <h1 className="text-xl font-bold text-gray-900 mb-6">My Wishlist ({wishlist.products.length})</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {wishlist.products.map((p) => (
          <div key={p._id} className="card p-3">
            <Link to={`/products/${p._id}`} className="block aspect-square rounded-lg overflow-hidden bg-gray-100 mb-3">
              <img
                src={p.images?.[0]?.url || 'https://picsum.photos/seed/wishlist/300'}
                alt={p.title}
                className="w-full h-full object-cover"
              />
            </Link>
            <Link to={`/products/${p._id}`} className="text-sm font-medium text-gray-800 line-clamp-2 hover:text-brand-600">
              {p.title}
            </Link>
            <p className="text-base font-semibold text-gray-900 mt-1">
              {formatCurrency(finalPrice(p.price, p.discountPercent))}
            </p>
            {p.stock === 0 && <p className="text-xs text-red-600 mt-1">Out of stock</p>}
            <div className="flex gap-2 mt-3">
              <button
                disabled={busyId === p._id || p.stock === 0}
                onClick={() => handleMoveToCart(p._id)}
                className="btn-primary flex-1 text-xs py-1.5"
              >
                <ShoppingCart size={13} /> Add to Cart
              </button>
              <button
                disabled={busyId === p._id}
                onClick={() => handleRemove(p._id)}
                className="btn-ghost border border-gray-300 px-2"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Wishlist;
