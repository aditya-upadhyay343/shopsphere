import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const Header = () => {
  const { user, isAuthenticated, isCustomer, isSeller, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchTerm.trim() ? `/products?search=${encodeURIComponent(searchTerm.trim())}` : '/products');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  const dashboardLink = isSeller ? '/seller/dashboard' : isAdmin ? '/admin/dashboard' : null;

  return (
    <header className="sticky top-0 z-40 bg-brand-600 shadow-md">
      <div className="container-page">
        <div className="flex items-center gap-4 h-16">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center">
              <span className="text-brand-600 font-extrabold text-lg">S</span>
            </div>
            <span className="text-white font-extrabold text-xl tracking-tight hidden sm:inline">
              Shop<span className="text-accent-400">Sphere</span>
            </span>
          </Link>

          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl">
            <div className="relative w-full">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                type="text"
                placeholder="Search for products, brands and more"
                className="w-full rounded-lg pl-4 pr-10 py-2 text-sm border-0 focus:outline-none focus:ring-2 focus:ring-accent-400"
              />
              <button type="submit" className="absolute right-0 top-0 h-full px-3 text-gray-500">
                <Search size={18} />
              </button>
            </div>
          </form>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <button
              className="md:hidden text-white p-2"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle search"
            >
              <Search size={20} />
            </button>

            {isCustomer && (
              <>
                <Link to="/wishlist" className="text-white p-2 hover:bg-brand-700 rounded-lg hidden sm:block">
                  <Heart size={20} />
                </Link>
                <Link to="/cart" className="relative text-white p-2 hover:bg-brand-700 rounded-lg">
                  <ShoppingCart size={20} />
                  {itemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-accent-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {itemCount > 9 ? '9+' : itemCount}
                    </span>
                  )}
                </Link>
              </>
            )}

            {!isAuthenticated ? (
              <Link to="/login" className="btn-accent ml-1">
                <User size={16} /> Login
              </Link>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 text-white p-2 hover:bg-brand-700 rounded-lg"
                >
                  <div className="w-7 h-7 rounded-full bg-white text-brand-700 flex items-center justify-center text-xs font-bold">
                    {user?.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="hidden lg:inline text-sm">{user?.name?.split(' ')[0]}</span>
                </button>
                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 text-sm text-gray-700"
                    onMouseLeave={() => setMenuOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="font-medium text-gray-900">{user?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                      <span className="badge bg-brand-50 text-brand-700 mt-1 capitalize">{user?.role}</span>
                    </div>
                    {dashboardLink && (
                      <Link
                        to={dashboardLink}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50"
                      >
                        {isAdmin ? <ShieldCheck size={16} /> : <LayoutDashboard size={16} />}
                        Dashboard
                      </Link>
                    )}
                    {isCustomer && (
                      <Link
                        to="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50"
                      >
                        <Package size={16} /> My Orders
                      </Link>
                    )}
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50"
                    >
                      <User size={16} /> Profile
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 w-full text-left text-red-600"
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {mobileOpen && (
          <form onSubmit={handleSearch} className="md:hidden pb-3">
            <div className="relative w-full">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                type="text"
                autoFocus
                placeholder="Search products..."
                className="w-full rounded-lg pl-4 pr-10 py-2 text-sm border-0 focus:outline-none focus:ring-2 focus:ring-accent-400"
              />
              <button type="submit" className="absolute right-0 top-0 h-full px-3 text-gray-500">
                <Search size={18} />
              </button>
            </div>
          </form>
        )}
      </div>
    </header>
  );
};

export default Header;
