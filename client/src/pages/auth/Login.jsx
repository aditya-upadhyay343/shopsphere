import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@shopsphere.test', password: 'Admin@123' },
  { role: 'Seller (approved)', email: 'seller1@shopsphere.test', password: 'Seller@123' },
  { role: 'Customer', email: 'customer1@shopsphere.test', password: 'Customer@123' },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login({ email, password });
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'seller') navigate('/seller/dashboard');
      else if (user.role === 'admin') navigate('/admin/dashboard');
      else navigate(from === '/login' ? '/' : from);
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
  };

  return (
    <div className="container-page py-12 max-w-md">
      <div className="card p-6">
        <h1 className="text-xl font-bold text-gray-900 mb-1">Welcome back</h1>
        <p className="text-sm text-gray-500 mb-6">Log in to your ShopSphere account</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              required
              className="input pl-9"
            />
          </div>
          <div className="relative">
            <Lock size={16} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="input pl-9"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="text-sm text-gray-500 mt-4 text-center">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-600 font-medium hover:underline">
            Sign up
          </Link>
        </p>

        <div className="mt-6 bg-brand-50 rounded-lg p-3">
          <p className="text-xs font-medium text-brand-800 flex items-center gap-1 mb-2">
            <Info size={13} /> Demo accounts (seeded)
          </p>
          <div className="space-y-1">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                onClick={() => fillDemo(acc)}
                type="button"
                className="text-xs text-brand-700 hover:underline block"
              >
                {acc.role}: {acc.email} / {acc.password}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
