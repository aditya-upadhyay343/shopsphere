import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Package, IndianRupee, ShoppingBag, AlertTriangle } from 'lucide-react';
import { sellerService } from '../../services/adminSellerServices';
import { PageLoader, ErrorState } from '../../components/common/States';
import { formatCurrency, statusColor } from '../../utils/format';

const TONE_CLASSES = {
  brand: 'bg-brand-50 text-brand-600',
  accent: 'bg-orange-50 text-accent-600',
};

const StatCard = ({ icon: Icon, label, value, tone = 'brand' }) => (
  <div className="card p-4 flex items-center gap-3">
    <div className={`w-11 h-11 rounded-lg ${TONE_CLASSES[tone] || TONE_CLASSES.brand} flex items-center justify-center shrink-0`}>
      <Icon size={20} />
    </div>
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

const SellerDashboardHome = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await sellerService.getDashboard();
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

  if (loading) return <PageLoader label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { stats, recentOrders, salesTrend, bestSellers } = data;

  if (stats.approvalStatus !== 'approved') {
    return (
      <div className="card p-8 text-center max-w-lg mx-auto">
        <AlertTriangle className="mx-auto text-yellow-500 mb-3" size={36} />
        <h2 className="text-lg font-bold text-gray-900 mb-2">
          {stats.approvalStatus === 'pending' && 'Your seller account is pending approval'}
          {stats.approvalStatus === 'rejected' && 'Your seller application was rejected'}
          {stats.approvalStatus === 'suspended' && 'Your seller account is suspended'}
        </h2>
        <p className="text-sm text-gray-500">
          {stats.approvalStatus === 'pending' &&
            "An admin needs to review and approve your store before you can list products. This usually doesn't take long."}
          {stats.approvalStatus === 'rejected' && 'Contact support for more details on why your application was rejected.'}
          {stats.approvalStatus === 'suspended' && 'Contact support to resolve this. Your existing products are currently unpublished.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={IndianRupee} label="Total Revenue" value={formatCurrency(stats.totalRevenue)} />
        <StatCard icon={ShoppingBag} label="Total Orders" value={stats.totalOrders} tone="accent" />
        <StatCard icon={Package} label="Total Products" value={stats.totalProducts} />
        <StatCard icon={AlertTriangle} label="Low / Out of Stock" value={`${stats.lowStockProducts} / ${stats.outOfStockProducts}`} tone="accent" />
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Sales Trend (Last 30 Days)</h3>
          {salesTrend.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">No delivered sales yet in this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Line type="monotone" dataKey="revenue" stroke="#0061e6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Best Selling Products</h3>
          {bestSellers.length === 0 ? (
            <p className="text-sm text-gray-500">No sales yet.</p>
          ) : (
            <div className="space-y-3">
              {bestSellers.map((p) => (
                <div key={p._id} className="flex items-center gap-3">
                  <img
                    src={p.images?.[0]?.url || 'https://picsum.photos/seed/best/80'}
                    alt={p.title}
                    className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 line-clamp-1">{p.title}</p>
                    <p className="text-xs text-gray-500">{p.numSold} sold</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">Recent Orders</h3>
          <Link to="/seller/orders" className="text-sm text-brand-600 font-medium hover:underline">
            View all
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-sm text-gray-500">No orders yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentOrders.map((o, idx) => (
              <div key={idx} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-gray-800">{o.orderNumber}</p>
                  <p className="text-gray-500 line-clamp-1">{o.items.titleSnapshot} × {o.items.quantity}</p>
                </div>
                <div className="text-right">
                  <span className={`badge ${statusColor(o.items.status)}`}>{o.items.status}</span>
                  <p className="text-gray-700 mt-1">{formatCurrency(o.items.lineTotal)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerDashboardHome;
