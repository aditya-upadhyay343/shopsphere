import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, MapPin } from 'lucide-react';
import { addressService } from '../../services/shoppingServices';
import AddressForm from '../../components/common/AddressForm';
import { PageLoader, EmptyState } from '../../components/common/States';

const Addresses = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { addresses: list } = await addressService.getAddresses();
      setAddresses(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await addressService.updateAddress(editing._id, data);
        toast.success('Address updated');
      } else {
        await addressService.createAddress(data);
        toast.success('Address added');
      }
      setShowForm(false);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await addressService.deleteAddress(id);
      toast.success('Address deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader label="Loading addresses..." />;

  return (
    <div className="container-page py-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">My Addresses</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary">
          <Plus size={16} /> Add Address
        </button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No addresses saved" description="Add a shipping address to speed up checkout." />
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => (
            <div key={addr._id} className="card p-4 flex items-start justify-between">
              <div className="text-sm">
                <p className="font-medium text-gray-800">
                  {addr.fullName}{' '}
                  <span className="badge bg-gray-100 text-gray-600 capitalize ml-1">{addr.label}</span>
                  {addr.isDefault && <span className="badge bg-brand-50 text-brand-700 ml-1">Default</span>}
                </p>
                <p className="text-gray-600 mt-1">
                  {addr.line1}, {addr.line2 && `${addr.line2}, `}
                  {addr.city}, {addr.state} - {addr.pincode}
                </p>
                <p className="text-gray-500">Phone: {addr.phone}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => { setEditing(addr); setShowForm(true); }} className="btn-ghost border border-gray-300 p-2">
                  <Pencil size={14} />
                </button>
                <button onClick={() => handleDelete(addr._id)} className="btn-ghost border border-gray-300 p-2 text-red-600">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <AddressForm
          initial={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
          saving={saving}
        />
      )}
    </div>
  );
};

export default Addresses;
