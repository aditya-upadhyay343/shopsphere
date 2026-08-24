import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, MapPin, XCircle, RotateCcw, Star } from 'lucide-react';
import { orderService } from '../../services/transactionServices';
import { reviewService } from '../../services/transactionServices';
import ReviewModal from '../../components/common/ReviewModal';
import { PageLoader, ErrorState } from '../../components/common/States';
import { formatCurrency, formatDate, statusColor } from '../../utils/format';

const ITEM_STATUS_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];

const OrderDetail = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyItemId, setBusyItemId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null); // { itemId, productId, title }
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { order: o } = await orderService.getOrder(id);
      setOrder(o);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (searchParams.get('success')) {
      toast.success('Order placed successfully!');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleCancel = async (itemId) => {
    const reason = window.prompt('Reason for cancellation (optional):') || 'Cancelled by customer';
    setBusyItemId(itemId);
    try {
      await orderService.cancelItem(id, itemId, reason);
      toast.success('Item cancelled');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleReturn = async (itemId) => {
    const reason = window.prompt('Reason for return:');
    if (!reason) return;
    setBusyItemId(itemId);
    try {
      await orderService.requestReturn(id, itemId, reason);
      toast.success('Return requested');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleSubmitReview = async ({ rating, title, comment }) => {
    setSubmittingReview(true);
    try {
      await reviewService.createReview(reviewTarget.productId, {
        rating,
        title,
        comment,
        orderId: id,
      });
      toast.success('Review submitted. Thank you!');
      setReviewTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <PageLoader label="Loading order..." />;
  if (error) return <div className="container-page py-10"><ErrorState message={error} onRetry={load} /></div>;
  if (!order) return null;

  return (
    <div className="container-page py-6 max-w-4xl">
      {searchParams.get('success') && (
        <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4 mb-6 flex items-center gap-3">
          <CheckCircle2 size={22} />
          <div>
            <p className="font-medium">Your order has been placed!</p>
            <p className="text-sm">We'll notify you as your items ship.</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{order.orderNumber}</h1>
          <p className="text-sm text-gray-500">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <span className={`badge ${statusColor(order.orderStatus)}`}>{order.orderStatus}</span>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2 mb-2">
            <MapPin size={16} /> Shipping Address
          </h3>
          <p className="text-sm text-gray-600">
            {order.shippingAddress.fullName}<br />
            {order.shippingAddress.line1}, {order.shippingAddress.line2 && `${order.shippingAddress.line2}, `}
            {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}<br />
            Phone: {order.shippingAddress.phone}
          </p>
        </div>
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-2">Payment</h3>
          <p className="text-sm text-gray-600 capitalize">Method: {order.payment.method}</p>
          <p className="text-sm text-gray-600 capitalize">Status: {order.payment.status}</p>
          <p className="text-sm font-semibold text-gray-900 mt-2">Total: {formatCurrency(order.pricing.grandTotal)}</p>
        </div>
      </div>

      <div className="space-y-4">
        {order.items.map((item) => {
          const isTerminal = ['Cancelled', 'Returned', 'Refunded'].includes(item.status);
          const stepIndex = ITEM_STATUS_STEPS.indexOf(item.status);

          return (
            <div key={item._id} className="card p-4">
              <div className="flex gap-4">
                <img
                  src={item.imageSnapshot || 'https://picsum.photos/seed/orderitem/150'}
                  alt={item.titleSnapshot}
                  className="w-20 h-20 rounded-lg object-cover bg-gray-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{item.titleSnapshot}</p>
                  <p className="text-sm text-gray-500">
                    Qty: {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                  <span className={`badge ${statusColor(item.status)} mt-1`}>{item.status}</span>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold text-gray-900">{formatCurrency(item.lineTotal)}</p>
                </div>
              </div>

              {!isTerminal && stepIndex >= 0 && (
                <div className="flex items-center mt-4 px-2">
                  {ITEM_STATUS_STEPS.map((step, idx) => (
                    <React.Fragment key={step}>
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            idx <= stepIndex ? 'bg-brand-600' : 'bg-gray-200'
                          }`}
                        />
                        <span className="text-[10px] text-gray-500 mt-1 hidden sm:block text-center w-16">{step}</span>
                      </div>
                      {idx < ITEM_STATUS_STEPS.length - 1 && (
                        <div className={`flex-1 h-0.5 ${idx < stepIndex ? 'bg-brand-600' : 'bg-gray-200'}`} />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              <div className="flex gap-2 mt-4">
                {['Pending', 'Confirmed', 'Processing'].includes(item.status) && (
                  <button
                    disabled={busyItemId === item._id}
                    onClick={() => handleCancel(item._id)}
                    className="btn-ghost border border-gray-300 text-red-600 text-xs"
                  >
                    <XCircle size={14} /> Cancel Item
                  </button>
                )}
                {item.status === 'Delivered' && (
                  <>
                    <button
                      disabled={busyItemId === item._id}
                      onClick={() => handleReturn(item._id)}
                      className="btn-ghost border border-gray-300 text-xs"
                    >
                      <RotateCcw size={14} /> Request Return
                    </button>
                    <button
                      onClick={() =>
                        setReviewTarget({ itemId: item._id, productId: item.product, title: item.titleSnapshot })
                      }
                      className="btn-secondary text-xs"
                    >
                      <Star size={14} /> Write a Review
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {reviewTarget && (
        <ReviewModal
          productTitle={reviewTarget.title}
          onSubmit={handleSubmitReview}
          onCancel={() => setReviewTarget(null)}
          saving={submittingReview}
        />
      )}
    </div>
  );
};

export default OrderDetail;
