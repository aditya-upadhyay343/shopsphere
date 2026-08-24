import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search } from 'lucide-react';
import { adminService } from '../../services/adminSellerServices';
import { PageLoader, EmptyState } from '../../components/common/States';
import { formatCurrency } from '../../utils/format';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (status) params.status = status;
      const { products: list } = await adminService.getAllProducts(params);
      setProducts(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  const handleStatusChange = async (id, newStatus) => {
    setBusyId(id);
    try {
      await adminService.setProductStatus(id, newStatus);
      toast.success(`Product ${newStatus}`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-800 mb-4">All Products</h2>

      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." className="input pl-9" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {loading ? (
        <PageLoader />
      ) : products.length === 0 ? (
        <EmptyState title="No products found" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-left px-4 py-3">Seller</th>
                <th className="text-left px-4 py-3">Price</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id} className="border-t border-gray-100">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images?.[0]?.url || 'https://picsum.photos/seed/adminprod/80'}
                        alt={p.title}
                        className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                      />
                      <span className="line-clamp-1 max-w-xs">{p.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.seller?.storeName}</td>
                  <td className="px-4 py-3 text-gray-700">{formatCurrency(p.price)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${p.status === 'active' ? 'bg-green-50 text-green-700' : p.status === 'blocked' ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status !== 'blocked' ? (
                      <button
                        disabled={busyId === p._id}
                        onClick={() => handleStatusChange(p._id, 'blocked')}
                        className="btn-ghost border border-gray-300 text-xs text-red-600"
                      >
                        Block
                      </button>
                    ) : (
                      <button
                        disabled={busyId === p._id}
                        onClick={() => handleStatusChange(p._id, 'active')}
                        className="btn-ghost border border-gray-300 text-xs text-green-600"
                      >
                        Unblock
                      </button>
                    )}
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

export default AdminProducts;
