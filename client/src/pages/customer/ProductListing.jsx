import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { productService } from '../../services/productService';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'popular', label: 'Popularity' },
  { value: 'priceLowHigh', label: 'Price: Low to High' },
  { value: 'priceHighLow', label: 'Price: High to Low' },
  { value: 'rating', label: 'Customer Rating' },
];

const ProductListing = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Local filter form state, synced from URL
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [selectedBrands, setSelectedBrands] = useState(
    searchParams.get('brand') ? searchParams.get('brand').split(',') : []
  );
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = Object.fromEntries(searchParams.entries());
      const { products: fetched, pagination: pag } = await productService.getProducts(params);
      setProducts(fetched);
      setPagination(pag);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    productService.getBrands().then(({ brands }) => setBrands(brands)).catch(() => {});
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null || value === undefined) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    next.delete('page');
    setSearchParams(next);
  };

  const applyFilters = () => {
    const next = new URLSearchParams(searchParams);
    minPrice ? next.set('minPrice', minPrice) : next.delete('minPrice');
    maxPrice ? next.set('maxPrice', maxPrice) : next.delete('maxPrice');
    selectedBrands.length ? next.set('brand', selectedBrands.join(',')) : next.delete('brand');
    minRating ? next.set('minRating', minRating) : next.delete('minRating');
    inStock ? next.set('inStock', 'true') : next.delete('inStock');
    next.delete('page');
    setSearchParams(next);
    setFiltersOpen(false);
  };

  const clearFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setSelectedBrands([]);
    setMinRating('');
    setInStock(false);
    const next = new URLSearchParams();
    if (search) next.set('search', search);
    if (category) next.set('category', category);
    setSearchParams(next);
  };

  const toggleBrand = (brand) => {
    setSelectedBrands((prev) => (prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]));
  };

  const goToPage = (p) => updateParam('page', p);

  const FiltersPanel = (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-semibold text-gray-800 mb-3">Price Range</h4>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="input"
          />
          <span className="text-gray-400">-</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="input"
          />
        </div>
      </div>

      {brands.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-800 mb-3">Brand</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {brands.map((b) => (
              <label key={b} className="flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b)}
                  onChange={() => toggleBrand(b)}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                {b}
              </label>
            ))}
          </div>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold text-gray-800 mb-3">Minimum Rating</h4>
        <div className="flex gap-2">
          {[4, 3, 2, 1].map((r) => (
            <button
              key={r}
              onClick={() => setMinRating(minRating === String(r) ? '' : String(r))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                minRating === String(r)
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'border-gray-300 text-gray-600'
              }`}
            >
              {r}★+
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => setInStock(e.target.checked)}
          className="rounded text-brand-600 focus:ring-brand-500"
        />
        In stock only
      </label>

      <div className="flex gap-2 pt-2">
        <button onClick={applyFilters} className="btn-primary flex-1">
          Apply Filters
        </button>
        <button onClick={clearFilters} className="btn-ghost">
          Clear
        </button>
      </div>
    </div>
  );

  return (
    <div className="container-page py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {search ? `Results for "${search}"` : 'All Products'}
          </h1>
          {pagination && <p className="text-sm text-gray-500">{pagination.totalCount} products found</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFiltersOpen(true)}
            className="btn-secondary lg:hidden"
          >
            <SlidersHorizontal size={16} /> Filters
          </button>
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="input w-auto"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-[240px_1fr] gap-6">
        <aside className="hidden lg:block card p-4 h-fit sticky top-20">{FiltersPanel}</aside>

        {filtersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setFiltersOpen(false)} />
            <div className="absolute right-0 top-0 bottom-0 w-80 bg-white p-5 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-800">Filters</h3>
                <button onClick={() => setFiltersOpen(false)}>
                  <X size={20} />
                </button>
              </div>
              {FiltersPanel}
            </div>
          </div>
        )}

        <div>
          {error && <ErrorState message={error} onRetry={loadProducts} />}
          {!error && loading && <ProductGridSkeleton count={12} />}
          {!error && !loading && products.length === 0 && (
            <EmptyState
              title="No products found"
              description="Try adjusting your filters or search term."
              action={
                <button onClick={clearFilters} className="btn-secondary">
                  Clear filters
                </button>
              }
            />
          )}
          {!error && !loading && products.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    disabled={!pagination.hasPrevPage}
                    onClick={() => goToPage(page - 1)}
                    className="btn-ghost disabled:opacity-40"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={!pagination.hasNextPage}
                    onClick={() => goToPage(page + 1)}
                    className="btn-ghost disabled:opacity-40"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductListing;
