import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, ShieldCheck, RotateCcw, Headphones } from 'lucide-react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton, ErrorState } from '../../components/common/States';
import shoppingImage from "../../assets/shoping.jpg";

const PERKS = [
  { icon: Truck, title: 'Free Shipping', desc: 'On orders above ₹499' },
  { icon: ShieldCheck, title: 'Secure Payments', desc: 'Razorpay powered checkout' },
  { icon: RotateCcw, title: 'Easy Returns', desc: '7-day return window' },
  { icon: Headphones, title: '24/7 Support', desc: "We're here to help" },
];

const Home = () => {
  const [featured, setFeatured] = useState([]);
  const [popular, setPopular] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [featuredRes, popularRes, categoriesRes] = await Promise.all([
        productService.getProducts({ sort: 'newest', limit: 8 }),
        productService.getProducts({ sort: 'popular', limit: 8 }),
        categoryService.getCategories(),
      ]);
      setFeatured(featuredRes.products);
      setPopular(popularRes.products);
      setCategories(categoriesRes.categories);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500">
        <div className="container-page py-14 lg:py-20 grid lg:grid-cols-2 gap-8 items-center">
          <div className="text-white">
            <span className="badge bg-accent-500 text-white mb-4">Multi-Vendor Marketplace</span>
            <h1 className="text-3xl lg:text-5xl font-extrabold leading-tight mb-4">
              Everything you need, <br /> from sellers you trust.
            </h1>
            <p className="text-brand-100 text-base lg:text-lg mb-6 max-w-md">
              Shop electronics, fashion, home essentials and more — all from independent
              sellers on one marketplace.
            </p>
            <div className="flex gap-3">
              <Link to="/products" className="btn-accent text-base px-6 py-3">
                Shop Now
              </Link>
              <Link to="/register?role=seller" className="btn-secondary text-base px-6 py-3 bg-white/10 text-white border-white/30 hover:bg-white/20">
                Become a Seller
              </Link>
            </div>
          </div>
          <div className="hidden lg:flex justify-center">
            <img
              src={shoppingImage}
              alt="ShopSphere marketplace"
              className="rounded-2xl shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Perks */}
      <section className="border-b border-gray-200 bg-white">
        <div className="container-page py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          {PERKS.map((perk) => (
            <div key={perk.title} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 shrink-0">
                <perk.icon size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800">{perk.title}</p>
                <p className="text-xs text-gray-500">{perk.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div className="container-page py-10">
          <ErrorState message={error} onRetry={load} />
        </div>
      )}

      {!error && (
        <>
          {/* Top Categories */}
          {categories.length > 0 && (
            <section className="container-page py-10">
              <h2 className="text-xl font-bold text-gray-900 mb-5">Shop by Category</h2>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-4">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/products?category=${cat.slug}`}
                    className="flex flex-col items-center gap-2 text-center group"
                  >
                    <div className="w-16 h-16 rounded-full bg-brand-50 group-hover:bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-lg overflow-hidden transition-colors">
                      {cat.image?.url ? (
                        <img src={cat.image.url} alt={cat.name} className="w-full h-full object-cover" />
                      ) : (
                        cat.name[0]
                      )}
                    </div>
                    <span className="text-xs font-medium text-gray-700 line-clamp-2">{cat.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Featured */}
          <section className="container-page py-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-900">Featured Products</h2>
              <Link to="/products?sort=newest" className="text-sm text-brand-600 font-medium hover:underline">
                View all
              </Link>
            </div>
            {loading ? (
              <ProductGridSkeleton />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {featured.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </section>

          {/* Popular */}
          <section className="container-page py-6 pb-16">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-900">Best Sellers</h2>
              <Link to="/products?sort=popular" className="text-sm text-brand-600 font-medium hover:underline">
                View all
              </Link>
            </div>
            {loading ? (
              <ProductGridSkeleton />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {popular.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Home;
