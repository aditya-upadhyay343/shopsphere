import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapPin, Plus, CreditCard, Wallet, CheckCircle2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { addressService } from '../../services/shoppingServices';
import { orderService, paymentService } from '../../services/transactionServices';
import AddressForm from '../../components/common/AddressForm';
import { PageLoader, EmptyState } from '../../components/common/States';
import { formatCurrency } from '../../utils/format';

// Dynamically loads the Razorpay checkout script only when needed (real payment mode)
const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const Checkout = () => {
  const { cart, loading: cartLoading, clearCartLocal } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [placing, setPlacing] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const { addresses: list } = await addressService.getAddresses();
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddressId(def._id);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleSaveAddress = async (data) => {
    setSavingAddress(true);
    try {
      const { address } = await addressService.createAddress(data);
      setAddresses((prev) => [address, ...prev]);
      setSelectedAddressId(address._id);
      setShowAddressForm(false);
      toast.success('Address added');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select a shipping address');
      return;
    }
    setPlacing(true);
    try {
      const { order } = await orderService.createOrder({
        addressId: selectedAddressId,
        paymentMethod,
      });

      const paymentResult = await paymentService.createPayment(order._id);

      if (paymentResult.codOrder) {
        toast.success('Order placed with Cash on Delivery');
        clearCartLocal();
        navigate(`/orders/${order._id}?success=1`);
        return;
      }

      if (paymentResult.demoMode) {
        toast.success('Payment completed in demo mode (no live gateway configured)');
        clearCartLocal();
        navigate(`/orders/${paymentResult.order._id}?success=1`);
        return;
      }

      // Real Razorpay flow
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway. Please try again.');
        setPlacing(false);
        return;
      }

      const options = {
        key: paymentResult.razorpayKeyId,
        amount: paymentResult.amount,
        currency: paymentResult.currency,
        name: 'ShopSphere',
        description: `Order ${order.orderNumber}`,
        order_id: paymentResult.razorpayOrderId,
        handler: async (response) => {
          try {
            await paymentService.verifyPayment({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment successful!');
            clearCartLocal();
            navigate(`/orders/${order._id}?success=1`);
          } catch (err) {
            toast.error(err.message || 'Payment verification failed');
            navigate(`/orders/${order._id}`);
          }
        },
        modal: {
          ondismiss: async () => {
            await paymentService.markFailed(order._id, 'Checkout closed by user');
            toast.error('Payment cancelled');
            setPlacing(false);
          },
        },
        theme: { color: '#0061e6' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.message || 'Failed to place order');
      setPlacing(false);
    }
  };

  if (cartLoading && !cart) return <PageLoader label="Preparing checkout..." />;

  if (!cart || !cart.sellers || cart.sellers.length === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Nothing to checkout" description="Your cart is empty." />
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Checkout</h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-6">
          {/* Address */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <MapPin size={18} /> Shipping Address
              </h3>
              <button onClick={() => setShowAddressForm(true)} className="text-sm text-brand-600 font-medium flex items-center gap-1">
                <Plus size={14} /> Add New
              </button>
            </div>

            {loadingAddresses ? (
              <p className="text-sm text-gray-500">Loading addresses...</p>
            ) : addresses.length === 0 ? (
              <p className="text-sm text-gray-500">No saved addresses. Add one to continue.</p>
            ) : (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer ${
                      selectedAddressId === addr._id ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr._id}
                      onChange={() => setSelectedAddressId(addr._id)}
                      className="mt-1"
                    />
                    <div className="text-sm">
                      <p className="font-medium text-gray-800">
                        {addr.fullName} <span className="badge bg-gray-100 text-gray-600 capitalize ml-1">{addr.label}</span>
                      </p>
                      <p className="text-gray-600">
                        {addr.line1}, {addr.line2 && `${addr.line2}, `}
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <p className="text-gray-500">Phone: {addr.phone}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Payment method */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Payment Method</h3>
            <div className="space-y-2">
              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${
                  paymentMethod === 'razorpay' ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
                }`}
              >
                <input type="radio" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} />
                <CreditCard size={18} className="text-gray-600" />
                <div className="text-sm">
                  <p className="font-medium text-gray-800">Pay Online (Razorpay)</p>
                  <p className="text-gray-500 text-xs">
                    Card, UPI, Netbanking, Wallets. Falls back to demo mode automatically if the gateway isn't configured.
                  </p>
                </div>
              </label>
              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${
                  paymentMethod === 'cod' ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
                }`}
              >
                <input type="radio" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                <Wallet size={18} className="text-gray-600" />
                <div className="text-sm">
                  <p className="font-medium text-gray-800">Cash on Delivery</p>
                  <p className="text-gray-500 text-xs">Pay when your order arrives.</p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="card p-5 h-fit sticky top-20">
          <h3 className="font-semibold text-gray-800 mb-4">Order Summary</h3>
          {cart.sellers.map((group) => (
            <div key={group.seller?._id} className="mb-3 pb-3 border-b border-gray-100 last:border-0">
              <p className="text-xs font-medium text-gray-500 mb-1">{group.seller?.storeName}</p>
              {group.items.map((item) => (
                <div key={item._id} className="flex justify-between text-sm text-gray-700">
                  <span className="line-clamp-1">
                    {item.product.title} × {item.quantity}
                  </span>
                  <span>{formatCurrency(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          ))}

          <div className="space-y-2 text-sm text-gray-600 pt-2">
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

          <button
            onClick={handlePlaceOrder}
            disabled={placing || !selectedAddressId}
            className="btn-primary w-full mt-5 py-3"
          >
            <CheckCircle2 size={18} /> {placing ? 'Placing Order...' : 'Place Order'}
          </button>
        </div>
      </div>

      {showAddressForm && (
        <AddressForm onSave={handleSaveAddress} onCancel={() => setShowAddressForm(false)} saving={savingAddress} />
      )}
    </div>
  );
};

export default Checkout;
