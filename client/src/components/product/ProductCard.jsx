import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import StarRating from '../common/StarRating';
import { formatCurrency, finalPrice } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { wishlistService } from '../../services/shoppingServices';
import toast from 'react-hot-toast';

const ProductCard = ({ product, onWishlistToggle, isWishlisted = false }) => {
  const { isCustomer } = useAuth();
  const price = finalPrice(product.price, product.discountPercent);
  const image = product.images?.[0]?.url || 'https://picsum.photos/seed/placeholder/400/400';

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCustomer) {
      toast('Log in as a customer to use wishlist');
      return;
    }
    try {
      if (isWishlisted) {
        await wishlistService.removeFromWishlist(product._id);
        toast.success('Removed from wishlist');
      } else {
        await wishlistService.addToWishlist(product._id);
        toast.success('Added to wishlist');
      }
      onWishlistToggle && onWishlistToggle(product._id);
    } catch (err) {
      toast.error(err.message || 'Failed to update wishlist');
    }
  };

  return (
    <Link
      to={`/products/${product._id}`}
      className="card group relative flex flex-col p-3 hover:shadow-md transition-shadow"
    >
      <button
        onClick={handleWishlist}
        className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-white/90 shadow flex items-center justify-center hover:scale-105 transition-transform"
        aria-label="Toggle wishlist"
      >
        <Heart size={16} className={isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-500'} />
      </button>

      <div className="w-full aspect-square rounded-lg overflow-hidden bg-gray-100 mb-3">
        <img
          src={image}
          alt={product.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      {product.brand && <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-0.5">{product.brand}</p>}
      <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-1">{product.title}</h3>

      {product.ratingCount > 0 && (
        <div className="mb-1">
          <StarRating rating={product.ratingAverage} count={product.ratingCount} />
        </div>
      )}

      <div className="flex items-baseline gap-2 mt-auto">
        <span className="text-base font-semibold text-gray-900">{formatCurrency(price)}</span>
        {product.discountPercent > 0 && (
          <>
            <span className="text-xs text-gray-400 line-through">{formatCurrency(product.price)}</span>
            <span className="text-xs text-green-600 font-medium">{product.discountPercent}% off</span>
          </>
        )}
      </div>

      {product.stock === 0 && (
        <span className="badge bg-red-50 text-red-600 mt-2 w-fit">Out of stock</span>
      )}
    </Link>
  );
};

export default ProductCard;
