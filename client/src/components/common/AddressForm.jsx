import React, { useState } from 'react';
import { X } from 'lucide-react';

const emptyAddress = {
  label: 'home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
};

const AddressForm = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(initial || emptyAddress);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">{initial ? 'Edit Address' : 'Add New Address'}</h3>
          <button onClick={onCancel}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input name="fullName" value={form.fullName} onChange={handleChange} placeholder="Full Name" required className="input" />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone Number" required className="input" />
          </div>
          <input name="line1" value={form.line1} onChange={handleChange} placeholder="Address Line 1" required className="input" />
          <input name="line2" value={form.line2} onChange={handleChange} placeholder="Address Line 2 (optional)" className="input" />
          <div className="grid grid-cols-3 gap-3">
            <input name="city" value={form.city} onChange={handleChange} placeholder="City" required className="input" />
            <input name="state" value={form.state} onChange={handleChange} placeholder="State" required className="input" />
            <input name="pincode" value={form.pincode} onChange={handleChange} placeholder="Pincode" required className="input" />
          </div>
          <select name="label" value={form.label} onChange={handleChange} className="input">
            <option value="home">Home</option>
            <option value="work">Work</option>
            <option value="other">Other</option>
          </select>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : 'Save Address'}
            </button>
            <button type="button" onClick={onCancel} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddressForm;
