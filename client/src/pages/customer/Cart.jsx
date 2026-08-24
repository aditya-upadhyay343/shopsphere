import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, Tag, ArrowRight, Store } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { cartService } from '../../services/shoppingServices';
import { PageLoader, EmptyState } from '../../components/common/States';
import { formatCurrency } from '../../utils/format';

const Cart = () => {
  const { cart, loading, refreshCart, updateItem, removeItem } = useCart();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [busyItemId, setBusyItemId] = useState(null);

  const handleQtyChange = async (itemId, newQty) => {
    if (newQty < 1) return;
    setBusyItemId(itemId);
    try {
      await updateItem(itemId, newQty);
    } catch (err) {
      toast.error(err.message || 'Could not update quantity');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId) => {
    setBusyItemId(itemId);
    try {
      await removeItem(itemId);
      toast.success('Item removed');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      await cartService.applyCoupon(couponInput.trim());
      await refreshCart();
      toast.success('Coupon applied');
    } catch (err) {
      toast.error(err.message || 'Invalid coupon');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await cartService.removeCoupon();
      await refreshCart();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !cart) return <PageLoader label="Loading your cart..." />;

  const hasItems = cart && cart.sellers && cart.sellers.length > 0;

  if (!hasItems) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Your cart is empty"
          description="Looks like you haven't added anything yet. Start exploring our marketplace."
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
      <h1 className="text-xl font-bold text-gray-900 mb-6">Shopping Cart</h1>

      {cart.issues?.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm rounded-lg p-3 mb-4">
          {cart.issues.map((issue, i) => (
            <p key={i}>{issue}</p>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-4">
          {cart.sellers.map((group) => (
            <div key={group.seller?._id || 'unknown'} className="card overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b border-gray-100">
                <Store size={16} className="text-gray-500" />
                <span className="text-sm font-medium text-gray-700">
                  {group.seller?.storeName || 'Seller'}
                </span>
              </div>
              <div>
                {group.items.map((item) => (
                  <div key={item._id} className="flex gap-4 p-4 border-b border-gray-100 last:border-0">
                    <Link to={`/products/${item.product._id}`} className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      <img
                        src={item.product.images?.[0]?.url || 'https://picsum.photos/seed/cart/200'}
                        alt={item.product.title}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link to={`/products/${item.product._id}`} className="text-sm font-medium text-gray-800 hover:text-brand-600 line-clamp-2">
                        {item.product.title}
                      </Link>
                      <p className="text-sm font-semibold text-gray-900 mt-1">{formatCurrency(item.unitPrice)}</p>

                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-gray-300 rounded-lg">
                          <button
                            disabled={busyItemId === item._id}
                            onClick={() => handleQtyChange(item._id, item.quantity - 1)}
                            className="p-1.5 hover:bg-gray-100 disabled:opacity-50"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-8 text-center text-sm">{item.quantity}</span>
                          <button
                            disabled={busyItemId === item._id}
                            onClick={() => handleQtyChange(item._id, item.quantity + 1)}
                            className="p-1.5 hover:bg-gray-100 disabled:opacity-50"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <button
                          disabled={busyItemId === item._id}
                          onClick={() => handleRemove(item._id)}
                          className="text-red-500 hover:text-red-700 p-1.5 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Order summary */}
        <div className="card p-5 h-fit sticky top-20">
          <h3 className="font-semibold text-gray-800 mb-4">Order Summary</h3>

          <div className="flex gap-2 mb-4">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              className="input"
            />
            <button onClick={handleApplyCoupon} disabled={applyingCoupon} className="btn-secondary shrink-0">
              <Tag size={14} /> Apply
            </button>
          </div>

          {cart.coupon && (
            <div className="flex items-center justify-between bg-green-50 text-green-700 text-xs rounded-lg px-3 py-2 mb-4">
              <span>Coupon "{cart.coupon.code}" applied</span>
              <button onClick={handleRemoveCoupon} className="underline">
                Remove
              </button>
            </div>
          )}

          <div className="space-y-2 text-sm text-gray-600 border-t border-gray-100 pt-4">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(cart.pricing.subtotal)}</span>
            </div>
            {cart.pricing.discountTotal > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{formatCurrency(cart.pricing.discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{cart.pricing.shippingTotal > 0 ? formatCurrency(cart.pricing.shippingTotal) : 'Free'}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatCurrency(cart.pricing.taxTotal)}</span>
            </div>
          </div>
          <div className="flex justify-between font-bold text-gray-900 text-base border-t border-gray-100 pt-4 mt-4">
            <span>Total</span>
            <span>{formatCurrency(cart.pricing.grandTotal)}</span>
          </div>

          <button onClick={() => navigate('/checkout')} className="btn-primary w-full mt-5 py-3">
            Proceed to Checkout <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
