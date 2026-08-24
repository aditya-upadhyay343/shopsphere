import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronLeft, ChevronRight } from 'lucide-react';
import { orderService } from '../../services/transactionServices';
import { PageLoader, EmptyState, ErrorState } from '../../components/common/States';
import { formatCurrency, formatDate, statusColor } from '../../utils/format';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async (p = 1) => {
    setLoading(true);
    setError(null);
    try {
      const { orders: list, pagination: pag } = await orderService.getMyOrders({ page: p });
      setOrders(list);
      setPagination(pag);
      setPage(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, []);

  if (loading) return <PageLoader label="Loading your orders..." />;
  if (error) return <div className="container-page py-10"><ErrorState message={error} onRetry={() => load(page)} /></div>;

  if (orders.length === 0) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="When you place an order, it will show up here."
          action={
            <Link to="/products" className="btn-primary">
              Start Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <h1 className="text-xl font-bold text-gray-900 mb-6">My Orders</h1>
      <div className="space-y-4">
        {orders.map((order) => (
          <Link key={order._id} to={`/orders/${order._id}`} className="card block p-4 hover:shadow-md transition-shadow">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">{order.orderNumber}</p>
                <p className="text-xs text-gray-500">Placed on {formatDate(order.createdAt)}</p>
              </div>
              <span className={`badge ${statusColor(order.orderStatus)}`}>{order.orderStatus}</span>
            </div>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {order.items.slice(0, 4).map((item) => (
                <img
                  key={item._id}
                  src={item.imageSnapshot || 'https://picsum.photos/seed/order/100'}
                  alt={item.titleSnapshot}
                  className="w-14 h-14 rounded-lg object-cover shrink-0 bg-gray-100"
                />
              ))}
              {order.items.length > 4 && (
                <div className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-gray-500 shrink-0">
                  +{order.items.length - 4}
                </div>
              )}
            </div>
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
              <span className="text-sm text-gray-600">{order.items.length} item(s)</span>
              <span className="font-semibold text-gray-900">{formatCurrency(order.pricing.grandTotal)}</span>
            </div>
          </Link>
        ))}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button disabled={!pagination.hasPrevPage} onClick={() => load(page - 1)} className="btn-ghost disabled:opacity-40">
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button disabled={!pagination.hasNextPage} onClick={() => load(page + 1)} className="btn-ghost disabled:opacity-40">
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
};

export default MyOrders;
