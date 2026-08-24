import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminSellerServices';
import { PageLoader, EmptyState } from '../../components/common/States';
import { formatCurrency, formatDate, statusColor } from '../../utils/format';

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = status ? { status } : {};
      const { orders: list } = await adminService.getAllOrders(params);
      setOrders(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-800 mb-4">All Orders</h2>

      <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto mb-5">
        <option value="">All Statuses</option>
        <option value="Pending">Pending</option>
        <option value="Confirmed">Confirmed</option>
        <option value="Processing">Processing</option>
        <option value="Shipped">Shipped</option>
        <option value="Delivered">Delivered</option>
        <option value="Cancelled">Cancelled</option>
      </select>

      {loading ? (
        <PageLoader />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Order</th>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Total</th>
                <th className="text-left px-4 py-3">Payment</th>
                <th className="text-left px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id} className="border-t border-gray-100">
                  <td className="px-4 py-3 text-gray-800">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-gray-600">{o.customer?.name}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(o.createdAt)}</td>
                  <td className="px-4 py-3 text-gray-700">{formatCurrency(o.pricing.grandTotal)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${o.payment.status === 'paid' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                      {o.payment.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${statusColor(o.orderStatus)}`}>{o.orderStatus}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
