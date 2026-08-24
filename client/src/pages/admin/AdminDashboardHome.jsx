import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Users, Store, Package, ShoppingBag, IndianRupee, Clock } from 'lucide-react';
import { adminService } from '../../services/adminSellerServices';
import { PageLoader, ErrorState } from '../../components/common/States';
import { formatCurrency, formatDate, statusColor } from '../../utils/format';

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="card p-4 flex items-center gap-3">
    <div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
      <Icon size={20} />
    </div>
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

const AdminDashboardHome = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <PageLoader label="Loading admin dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { stats, recentUsers, recentOrders, salesChart } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Customers" value={stats.totalUsers} />
        <StatCard icon={Store} label="Active Sellers" value={stats.totalSellers} />
        <StatCard icon={Package} label="Total Products" value={stats.totalProducts} />
        <StatCard icon={ShoppingBag} label="Total Orders" value={stats.totalOrders} />
        <StatCard icon={IndianRupee} label="Gross Sales" value={formatCurrency(stats.grossSales)} />
        <StatCard icon={IndianRupee} label="Platform Revenue" value={formatCurrency(stats.platformRevenue)} />
        <StatCard icon={IndianRupee} label="Seller Earnings" value={formatCurrency(stats.sellerEarnings)} />
        <StatCard icon={Clock} label="Pending Approvals" value={stats.pendingSellers} />
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Sales & Commission (Last 30 Days)</h3>
        {salesChart.length === 0 ? (
          <p className="text-sm text-gray-500 py-8 text-center">No delivered sales yet in this period.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={salesChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => formatCurrency(val)} />
              <Legend />
              <Line type="monotone" dataKey="grossSales" name="Gross Sales" stroke="#0061e6" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="commission" name="Platform Commission" stroke="#ff8114" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Recent Customers</h3>
          {recentUsers.length === 0 ? (
            <p className="text-sm text-gray-500">No customers yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentUsers.map((u) => (
                <div key={u._id} className="flex justify-between py-2 text-sm">
                  <div>
                    <p className="text-gray-800">{u.name}</p>
                    <p className="text-xs text-gray-500">{u.email}</p>
                  </div>
                  <span className="text-xs text-gray-400">{formatDate(u.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Recent Orders</h3>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-gray-500">No orders yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentOrders.map((o) => (
                <div key={o._id} className="flex justify-between items-center py-2 text-sm">
                  <div>
                    <p className="text-gray-800">{o.orderNumber}</p>
                    <p className="text-xs text-gray-500">{o.customer?.name}</p>
                  </div>
                  <div className="text-right">
                    <span className={`badge ${statusColor(o.orderStatus)}`}>{o.orderStatus}</span>
                    <p className="text-xs text-gray-600 mt-1">{formatCurrency(o.pricing.grandTotal)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardHome;
