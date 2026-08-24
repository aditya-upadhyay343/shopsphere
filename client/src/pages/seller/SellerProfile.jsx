import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { sellerService } from '../../services/adminSellerServices';
import { PageLoader } from '../../components/common/States';
import { statusColor } from '../../utils/format';

const SellerProfile = () => {
  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ storeName: '', storeDescription: '', gstNumber: '' });
  const [logoFile, setLogoFile] = useState(null);

  useEffect(() => {
    sellerService
      .getMyProfile()
      .then(({ seller: s }) => {
        setSeller(s);
        setForm({
          storeName: s.storeName,
          storeDescription: s.storeDescription || '',
          gstNumber: s.gstNumber || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (logoFile) formData.append('logo', logoFile);
      const { seller: updated } = await sellerService.updateMyProfile(formData);
      setSeller(updated);
      toast.success('Store profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading store profile..." />;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card p-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold text-gray-800">Approval Status</h3>
          <span className={`badge ${statusColor(seller.approvalStatus)} capitalize`}>{seller.approvalStatus}</span>
        </div>
        <p className="text-sm text-gray-500">Marketplace commission: {seller.commissionPercent}%</p>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">Store Details</h3>
        <div className="flex items-center gap-4">
          <img
            src={logoFile ? URL.createObjectURL(logoFile) : seller.logo?.url || 'https://picsum.photos/seed/storelogo/100'}
            alt="Store logo"
            className="w-16 h-16 rounded-lg object-cover bg-gray-100"
          />
          <label className="btn-secondary cursor-pointer text-xs">
            Change Logo
            <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files[0])} className="hidden" />
          </label>
        </div>
        <div>
          <label className="text-xs text-gray-500">Store Name</label>
          <input name="storeName" value={form.storeName} onChange={handleChange} required className="input" />
        </div>
        <div>
          <label className="text-xs text-gray-500">Store Description</label>
          <textarea name="storeDescription" value={form.storeDescription} onChange={handleChange} rows={3} className="input" />
        </div>
        <div>
          <label className="text-xs text-gray-500">GST Number (optional)</label>
          <input name="gstNumber" value={form.gstNumber} onChange={handleChange} className="input" />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default SellerProfile;
