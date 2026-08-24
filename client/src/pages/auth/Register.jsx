import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState(searchParams.get('role') === 'seller' ? 'seller' : 'customer');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', storeName: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register({ ...form, role });
      if (role === 'seller') {
        toast.success('Seller account created! Awaiting admin approval.');
        navigate('/seller/dashboard');
      } else {
        toast.success(`Welcome to ShopSphere, ${user.name}!`);
        navigate('/');
      }
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page py-12 max-w-md">
      <div className="card p-6">
        <h1 className="text-xl font-bold text-gray-900 mb-1">Create an account</h1>
        <p className="text-sm text-gray-500 mb-5">Join ShopSphere as a shopper or seller</p>

        <div className="flex rounded-lg border border-gray-300 p-1 mb-5">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`flex-1 py-2 rounded-md text-sm font-medium ${
              role === 'customer' ? 'bg-brand-600 text-white' : 'text-gray-600'
            }`}
          >
            I'm a Customer
          </button>
          <button
            type="button"
            onClick={() => setRole('seller')}
            className={`flex-1 py-2 rounded-md text-sm font-medium ${
              role === 'seller' ? 'bg-brand-600 text-white' : 'text-gray-600'
            }`}
          >
            I'm a Seller
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input name="name" value={form.name} onChange={handleChange} placeholder="Full Name" required className="input" />
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email address"
            required
            className="input"
          />
          <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone Number" className="input" />
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Password (min 6 characters)"
            required
            minLength={6}
            className="input"
          />
          {role === 'seller' && (
            <input
              name="storeName"
              value={form.storeName}
              onChange={handleChange}
              placeholder="Store Name"
              required
              className="input"
            />
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        {role === 'seller' && (
          <p className="text-xs text-gray-500 mt-3">
            Seller accounts require admin approval before you can list products.
          </p>
        )}

        <p className="text-sm text-gray-500 mt-4 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
