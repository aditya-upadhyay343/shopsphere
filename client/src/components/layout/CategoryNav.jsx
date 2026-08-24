import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryService } from '../../services/categoryService';

const CategoryNav = () => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    categoryService
      .getCategories()
      .then(({ categories }) => setCategories(categories))
      .catch(() => setCategories([]));
  }, []);

  if (categories.length === 0) return null;

  return (
    <nav className="bg-white border-b border-gray-200 hidden sm:block">
      <div className="container-page">
        <div className="flex items-center gap-6 overflow-x-auto py-2.5 text-sm text-gray-600 scrollbar-hide">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/products?category=${cat.slug}`}
              className="whitespace-nowrap hover:text-brand-600 font-medium"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default CategoryNav;
