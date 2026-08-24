import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Mail } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-16">
      <div className="container-page py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <h4 className="text-white font-semibold mb-3">ShopSphere</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            <li><Link to="/products" className="hover:text-white">All Products</Link></li>
            <li><Link to="/register?role=seller" className="hover:text-white">Sell on ShopSphere</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3">Customer Care</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/orders" className="hover:text-white">Track Order</Link></li>
            <li><Link to="/help" className="hover:text-white">Help Center</Link></li>
            <li><Link to="/help#returns" className="hover:text-white">Returns & Refunds</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3">Policy</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/policy#privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/policy#terms" className="hover:text-white">Terms of Use</Link></li>
            <li><Link to="/policy#shipping" className="hover:text-white">Shipping Policy</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-3">Stay Connected</h4>
          <div className="flex gap-3">
            <a href="#" className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600"><Facebook size={16} /></a>
            <a href="#" className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600"><Twitter size={16} /></a>
            <a href="#" className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600"><Instagram size={16} /></a>
            <a href="#" className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center hover:bg-brand-600"><Mail size={16} /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} ShopSphere. Built as a portfolio marketplace project. All products are demo listings.
      </div>
    </footer>
  );
};

export default Footer;
