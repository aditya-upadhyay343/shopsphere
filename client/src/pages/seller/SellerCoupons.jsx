import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Tag } from 'lucide-react';
import { couponService } from '../../services/transactionServices';
import { PageLoader, EmptyState } from '../../components/common/States';
import { formatDate } from '../../utils/format';

const emptyForm = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: '',
  maxDiscountAmount: '',
  minOrderAmount: '',
  usageLimit: '',
  expiresAt: '',
};

const SellerCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { coupons: list } = await couponService.getManagedCoupons();
      setCoupons(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await couponService.createCoupon({
        ...form,
        discountValue: Number(form.discountValue),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        minOrderAmount: Number(form.minOrderAmount || 0),
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      });
      toast.success('Coupon created');
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await couponService.deleteCoupon(id);
      toast.success('Coupon deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader label="Loading coupons..." />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-800">My Coupons</h2>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          <Plus size={16} /> New Coupon
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card p-5 mb-6 grid md:grid-cols-2 gap-4">
          <input name="code" value={form.code} onChange={handleChange} placeholder="COUPON CODE" required className="input uppercase" />
          <input name="description" value={form.description} onChange={handleChange} placeholder="Description" className="input" />
          <select name="discountType" value={form.discountType} onChange={handleChange} className="input">
            <option value="percent">Percentage Off</option>
            <option value="flat">Flat Amount Off</option>
          </select>
          <input
            name="discountValue"
            type="number"
            value={form.discountValue}
            onChange={handleChange}
            placeholder={form.discountType === 'percent' ? 'Discount %' : 'Discount ₹'}
            required
            className="input"
          />
          <input name="maxDiscountAmount" type="number" value={form.maxDiscountAmount} onChange={handleChange} placeholder="Max discount ₹ (optional)" className="input" />
          <input name="minOrderAmount" type="number" value={form.minOrderAmount} onChange={handleChange} placeholder="Min order amount ₹" className="input" />
          <input name="usageLimit" type="number" value={form.usageLimit} onChange={handleChange} placeholder="Usage limit (optional)" className="input" />
          <input name="expiresAt" type="date" value={form.expiresAt} onChange={handleChange} required className="input" />
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Coupon'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      )}

      {coupons.length === 0 ? (
        <EmptyState icon={Tag} title="No coupons yet" description="Create a coupon to offer discounts on your products." />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {coupons.map((c) => (
            <div key={c._id} className="card p-4 flex items-start justify-between">
              <div>
                <p className="font-mono font-semibold text-brand-700">{c.code}</p>
                <p className="text-sm text-gray-600">{c.description}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {c.discountType === 'percent' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} · Min order ₹{c.minOrderAmount} · Expires {formatDate(c.expiresAt)}
                </p>
              </div>
              <button onClick={() => handleDelete(c._id)} className="btn-ghost border border-gray-300 p-2 text-red-600 shrink-0">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SellerCoupons;
