import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminSellerServices';
import { PageLoader, EmptyState } from '../../components/common/States';
import { statusColor } from '../../utils/format';

const FILTERS = ['', 'pending', 'approved', 'rejected', 'suspended'];

const AdminSellers = () => {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [editingCommission, setEditingCommission] = useState(null);
  const [commissionValue, setCommissionValue] = useState('');

  const load = async (status = filter) => {
    setLoading(true);
    try {
      const params = status ? { status } : {};
      const { sellers: list } = await adminService.getSellers(params);
      setSellers(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleApprove = async (id) => {
    setBusyId(id);
    try {
      await adminService.approveSeller(id);
      toast.success('Seller approved');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Reason for rejection:');
    if (!reason) return;
    setBusyId(id);
    try {
      await adminService.rejectSeller(id, reason);
      toast.success('Seller rejected');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspend = async (id) => {
    if (!window.confirm('Suspend this seller? Their products will be unpublished.')) return;
    setBusyId(id);
    try {
      await adminService.suspendSeller(id);
      toast.success('Seller suspended');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleCommissionSave = async (id) => {
    try {
      await adminService.updateCommission(id, Number(commissionValue));
      toast.success('Commission updated');
      setEditingCommission(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Sellers</h2>

      <div className="flex gap-2 mb-5">
        {FILTERS.map((f) => (
          <button
            key={f || 'all'}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border ${
              filter === f ? 'bg-brand-600 text-white border-brand-600' : 'border-gray-300 text-gray-600'
            }`}
          >
            {f || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : sellers.length === 0 ? (
        <EmptyState title="No sellers found" />
      ) : (
        <div className="space-y-3">
          {sellers.map((s) => (
            <div key={s._id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-gray-800">
                  {s.storeName} <span className={`badge ${statusColor(s.approvalStatus)} ml-2 capitalize`}>{s.approvalStatus}</span>
                </p>
                <p className="text-sm text-gray-500">{s.user?.name} · {s.user?.email}</p>
                {editingCommission === s._id ? (
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="number"
                      value={commissionValue}
                      onChange={(e) => setCommissionValue(e.target.value)}
                      className="input w-24"
                    />
                    <button onClick={() => handleCommissionSave(s._id)} className="btn-primary text-xs">
                      Save
                    </button>
                    <button onClick={() => setEditingCommission(null)} className="btn-ghost text-xs">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setEditingCommission(s._id);
                      setCommissionValue(s.commissionPercent);
                    }}
                    className="text-xs text-brand-600 mt-1 hover:underline"
                  >
                    Commission: {s.commissionPercent}% (edit)
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                {s.approvalStatus === 'pending' && (
                  <>
                    <button disabled={busyId === s._id} onClick={() => handleApprove(s._id)} className="btn-primary text-xs">
                      Approve
                    </button>
                    <button disabled={busyId === s._id} onClick={() => handleReject(s._id)} className="btn-ghost border border-gray-300 text-xs">
                      Reject
                    </button>
                  </>
                )}
                {s.approvalStatus === 'approved' && (
                  <button disabled={busyId === s._id} onClick={() => handleSuspend(s._id)} className="btn-danger text-xs">
                    Suspend
                  </button>
                )}
                {s.approvalStatus === 'suspended' && (
                  <button disabled={busyId === s._id} onClick={() => handleApprove(s._id)} className="btn-primary text-xs">
                    Reinstate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminSellers;
