import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { orderService } from '../../services/transactionServices';
import { PageLoader, EmptyState, ErrorState } from '../../components/common/States';
import { formatCurrency, formatDate, statusColor } from '../../utils/format';

const NEXT_STATUS_MAP = {
  Pending: 'Confirmed',
  Confirmed: 'Processing',
  Processing: 'Shipped',
  Shipped: 'Out for Delivery',
  'Out for Delivery': 'Delivered',
};

const FILTERS = ['All', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

const SellerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [busyItemId, setBusyItemId] = useState(null);

  const load = async (statusFilter = filter) => {
    setLoading(true);
    setError(null);
    try {
      const params = statusFilter !== 'All' ? { status: statusFilter } : {};
      const { orders: list } = await orderService.getSellerOrders(params);
      setOrders(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleAdvanceStatus = async (orderId, itemId, currentStatus) => {
    const next = NEXT_STATUS_MAP[currentStatus];
    if (!next) return;
    setBusyItemId(itemId);
    try {
      await orderService.updateItemStatus(orderId, itemId, next);
      toast.success(`Marked as ${next}`);
      load(filter);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyItemId(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={() => load(filter)} />;

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Orders</h2>

      <div className="flex gap-2 overflow-x-auto mb-6 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border ${
              filter === f ? 'bg-brand-600 text-white border-brand-600' : 'border-gray-300 text-gray-600'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading orders..." />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" description="Orders containing your products will appear here." />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-3 border-b border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{order.orderNumber}</p>
                  <p className="text-xs text-gray-500">
                    {order.customer?.name} · {formatDate(order.createdAt)}
                  </p>
                </div>
                <span className={`badge ${order.payment.status === 'paid' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                  Payment: {order.payment.status}
                </span>
              </div>

              {order.items.map((item) => (
                <div key={item._id} className="flex items-center gap-4 py-2">
                  <img
                    src={item.imageSnapshot || 'https://picsum.photos/seed/sellerorder/100'}
                    alt={item.titleSnapshot}
                    className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 line-clamp-1">{item.titleSnapshot}</p>
                    <p className="text-xs text-gray-500">
                      Qty: {item.quantity} · You earn: {formatCurrency(item.sellerEarning)}
                    </p>
                  </div>
                  <span className={`badge ${statusColor(item.status)} shrink-0`}>{item.status}</span>
                  {NEXT_STATUS_MAP[item.status] && (
                    <button
                      disabled={busyItemId === item._id}
                      onClick={() => handleAdvanceStatus(order._id, item._id, item.status)}
                      className="btn-secondary text-xs shrink-0"
                    >
                      Mark as {NEXT_STATUS_MAP[item.status]}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SellerOrders;
