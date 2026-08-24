import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Heart, ShoppingCart, Zap, Truck, ShieldCheck, Store, Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../../services/productService';
import { reviewService } from '../../services/transactionServices';
import { wishlistService } from '../../services/shoppingServices';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import StarRating from '../../components/common/StarRating';
import ProductCard from '../../components/product/ProductCard';
import { PageLoader, ErrorState, EmptyState } from '../../components/common/States';
import { formatCurrency, finalPrice, formatDate } from '../../utils/format';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isCustomer, isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { product: p, related: r } = await productService.getProduct(id);
      setProduct(p);
      setRelated(r);
      setActiveImage(0);
      setQuantity(1);

      const { reviews: revs } = await reviewService.getProductReviews(id, { limit: 10 });
      setReviews(revs);

      if (isCustomer) {
        try {
          const { wishlist } = await wishlistService.getWishlist();
          setIsWishlisted(wishlist.products.some((wp) => wp._id === id));
        } catch (e) {
          // non-critical
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAddToCart = async (buyNow = false) => {
    if (!isAuthenticated) {
      toast('Please log in to continue');
      navigate('/login');
      return;
    }
    if (!isCustomer) {
      toast.error('Only customer accounts can shop. Log in with a customer account.');
      return;
    }
    setAdding(true);
    try {
      await addToCart(product._id, quantity);
      toast.success('Added to cart');
      if (buyNow) navigate('/cart');
    } catch (err) {
      toast.error(err.message || 'Failed to add to cart');
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!isCustomer) {
      toast('Log in as a customer to use wishlist');
      return;
    }
    try {
      if (isWishlisted) {
        await wishlistService.removeFromWishlist(product._id);
        setIsWishlisted(false);
        toast.success('Removed from wishlist');
      } else {
        await wishlistService.addToWishlist(product._id);
        setIsWishlisted(true);
        toast.success('Added to wishlist');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader label="Loading product..." />;
  if (error) return <div className="container-page py-10"><ErrorState message={error} onRetry={load} /></div>;
  if (!product) return null;

  const price = finalPrice(product.price, product.discountPercent);
  const images = product.images?.length ? product.images : [{ url: 'https://picsum.photos/seed/placeholder/700/700' }];

  return (
    <div className="container-page py-6">
      <div className="text-xs text-gray-500 mb-4 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-brand-600">Home</Link> /
        <Link to={`/products?category=${product.category?.slug}`} className="hover:text-brand-600">
          {product.category?.name}
        </Link>{' '}
        / <span className="text-gray-700">{product.title}</span>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div className="card p-4 mb-3 aspect-square overflow-hidden">
            <img
              src={images[activeImage]?.url}
              alt={product.title}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImage(idx)}
                className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                  activeImage === idx ? 'border-brand-600' : 'border-gray-200'
                }`}
              >
                <img src={img.url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div>
          {product.brand && <p className="text-sm text-gray-500 mb-1">{product.brand}</p>}
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{product.title}</h1>

          {product.ratingCount > 0 && (
            <div className="mb-3">
              <StarRating rating={product.ratingAverage} count={product.ratingCount} />
            </div>
          )}

          <div className="flex items-baseline gap-3 mb-1">
            <span className="text-3xl font-bold text-gray-900">{formatCurrency(price)}</span>
            {product.discountPercent > 0 && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatCurrency(product.price)}</span>
                <span className="text-base text-green-600 font-semibold">{product.discountPercent}% off</span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-500 mb-4">Inclusive of all taxes</p>

          {product.seller && (
            <Link
              to={`/store/${product.seller.storeSlug}`}
              className="flex items-center gap-2 text-sm text-gray-600 mb-4 hover:text-brand-600 w-fit"
            >
              <Store size={16} /> Sold by <span className="font-medium">{product.seller.storeName}</span>
              {product.seller.ratingAverage > 0 && (
                <span className="text-xs text-gray-400">({product.seller.ratingAverage.toFixed(1)}★)</span>
              )}
            </Link>
          )}

          <div className="flex items-center gap-4 text-xs text-gray-600 mb-5">
            <span className="flex items-center gap-1">
              <Truck size={14} />
              {product.shipping?.freeShipping ? 'Free shipping' : `Shipping: ${formatCurrency(product.shipping?.shippingCharge)}`}
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck size={14} /> Secure payment
            </span>
          </div>

          {product.stock > 0 ? (
            <p className="text-sm text-green-600 font-medium mb-4">
              In stock {product.stock <= 10 && `(only ${product.stock} left)`}
            </p>
          ) : (
            <p className="text-sm text-red-600 font-medium mb-4">Out of stock</p>
          )}

          {product.stock > 0 && (
            <div className="flex items-center gap-3 mb-5">
              <span className="text-sm text-gray-600">Quantity:</span>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 hover:bg-gray-100"
                >
                  <Minus size={14} />
                </button>
                <span className="w-10 text-center text-sm">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2 hover:bg-gray-100"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 mb-6">
            <button
              onClick={() => handleAddToCart(false)}
              disabled={product.stock === 0 || adding}
              className="btn-secondary flex-1 py-3 text-base"
            >
              <ShoppingCart size={18} /> Add to Cart
            </button>
            <button
              onClick={() => handleAddToCart(true)}
              disabled={product.stock === 0 || adding}
              className="btn-accent flex-1 py-3 text-base"
            >
              <Zap size={18} /> Buy Now
            </button>
            <button
              onClick={handleWishlist}
              className="btn-ghost border border-gray-300 px-4"
              aria-label="Wishlist"
            >
              <Heart size={18} className={isWishlisted ? 'fill-red-500 text-red-500' : ''} />
            </button>
          </div>

          <div className="card p-4">
            <p className="text-sm text-gray-700 whitespace-pre-line">{product.description}</p>
          </div>
        </div>
      </div>

      {/* Specifications */}
      {product.specifications?.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Specifications</h2>
          <div className="card p-5 max-w-2xl">
            <table className="w-full text-sm">
              <tbody>
                {product.specifications.map((spec, idx) => (
                  <tr key={idx} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 pr-4 text-gray-500 w-1/3">{spec.key}</td>
                    <td className="py-2 text-gray-800">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Reviews */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-gray-900 mb-4">
          Customer Reviews {product.ratingCount > 0 && `(${product.ratingCount})`}
        </h2>
        {reviews.length === 0 ? (
          <EmptyState title="No reviews yet" description="Be the first to review this product after your purchase is delivered." />
        ) : (
          <div className="space-y-4 max-w-2xl">
            {reviews.map((r) => (
              <div key={r._id} className="card p-4">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <StarRating rating={r.rating} showCount={false} />
                    <span className="text-sm font-medium text-gray-800">{r.user?.name}</span>
                    {r.isVerifiedPurchase && (
                      <span className="badge bg-green-50 text-green-700 text-[10px]">Verified Purchase</span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">{formatDate(r.createdAt)}</span>
                </div>
                {r.title && <p className="text-sm font-medium text-gray-800 mt-1">{r.title}</p>}
                <p className="text-sm text-gray-600 mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-gray-900 mb-4">You may also like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetail;
