import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { X, Plus, UploadCloud } from 'lucide-react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { PageLoader } from '../../components/common/States';

const emptySpec = { key: '', value: '' };

const SellerProductForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    brand: '',
    category: '',
    price: '',
    discountPercent: '0',
    stock: '',
    lowStockThreshold: '5',
    freeShipping: true,
    shippingCharge: '0',
    estimatedDays: '5',
  });
  const [specifications, setSpecifications] = useState([{ ...emptySpec }]);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);

  useEffect(() => {
    categoryService.getCategories().then(({ categories }) => setCategories(categories));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    productService.getProduct(id).then(({ product }) => {
      setForm({
        title: product.title,
        description: product.description,
        brand: product.brand || '',
        category: product.category?._id || '',
        price: product.price,
        discountPercent: product.discountPercent,
        stock: product.stock,
        lowStockThreshold: product.lowStockThreshold,
        freeShipping: product.shipping?.freeShipping,
        shippingCharge: product.shipping?.shippingCharge || 0,
        estimatedDays: product.shipping?.estimatedDays || 5,
      });
      setSpecifications(product.specifications?.length ? product.specifications : [{ ...emptySpec }]);
      setExistingImages(product.images || []);
      setLoading(false);
    });
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSpecChange = (idx, field, value) => {
    setSpecifications((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const addSpecRow = () => setSpecifications((prev) => [...prev, { ...emptySpec }]);
  const removeSpecRow = (idx) => setSpecifications((prev) => prev.filter((_, i) => i !== idx));

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    setNewImages((prev) => [...prev, ...files].slice(0, 8));
  };

  const removeNewImage = (idx) => setNewImages((prev) => prev.filter((_, i) => i !== idx));

  const removeExistingImage = async (publicId) => {
    if (!isEdit) return;
    try {
      const { product } = await productService.deleteProductImage(id, publicId);
      setExistingImages(product.images);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      formData.append(
        'specifications',
        JSON.stringify(specifications.filter((s) => s.key.trim() && s.value.trim()))
      );
      formData.append(
        'shipping',
        JSON.stringify({
          freeShipping: form.freeShipping,
          shippingCharge: Number(form.shippingCharge),
          estimatedDays: Number(form.estimatedDays),
        })
      );
      newImages.forEach((file) => formData.append('images', file));

      if (isEdit) {
        await productService.updateProduct(id, formData);
        toast.success('Product updated');
      } else {
        await productService.createProduct(formData);
        toast.success('Product created');
      }
      navigate('/seller/products');
    } catch (err) {
      toast.error(err.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading product..." />;

  return (
    <div className="max-w-3xl">
      <h2 className="text-lg font-semibold text-gray-800 mb-6">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-5 space-y-4">
          <h3 className="font-medium text-gray-700">Basic Information</h3>
          <div>
            <label className="text-xs text-gray-500">Product Title</label>
            <input name="title" value={form.title} onChange={handleChange} required className="input" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} required rows={4} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500">Brand</label>
              <input name="brand" value={form.brand} onChange={handleChange} className="input" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Category</label>
              <select name="category" value={form.category} onChange={handleChange} required className="input">
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <h3 className="font-medium text-gray-700">Pricing & Inventory</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-gray-500">Price (₹)</label>
              <input name="price" type="number" min="1" value={form.price} onChange={handleChange} required className="input" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Discount %</label>
              <input name="discountPercent" type="number" min="0" max="90" value={form.discountPercent} onChange={handleChange} className="input" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Stock Quantity</label>
              <input name="stock" type="number" min="0" value={form.stock} onChange={handleChange} required className="input" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Low Stock Alert At</label>
              <input name="lowStockThreshold" type="number" min="0" value={form.lowStockThreshold} onChange={handleChange} className="input" />
            </div>
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <h3 className="font-medium text-gray-700">Shipping</h3>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="freeShipping" checked={form.freeShipping} onChange={handleChange} className="rounded" />
            Offer free shipping
          </label>
          {!form.freeShipping && (
            <div>
              <label className="text-xs text-gray-500">Shipping Charge (₹)</label>
              <input name="shippingCharge" type="number" min="0" value={form.shippingCharge} onChange={handleChange} className="input" />
            </div>
          )}
          <div>
            <label className="text-xs text-gray-500">Estimated Delivery (days)</label>
            <input name="estimatedDays" type="number" min="1" value={form.estimatedDays} onChange={handleChange} className="input w-32" />
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-700">Specifications</h3>
            <button type="button" onClick={addSpecRow} className="text-sm text-brand-600 flex items-center gap-1">
              <Plus size={14} /> Add Row
            </button>
          </div>
          {specifications.map((spec, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                placeholder="Key (e.g. Material)"
                value={spec.key}
                onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                className="input"
              />
              <input
                placeholder="Value (e.g. Cotton)"
                value={spec.value}
                onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                className="input"
              />
              <button type="button" onClick={() => removeSpecRow(idx)} className="btn-ghost border border-gray-300 px-3">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-medium text-gray-700">Product Images</h3>
          {existingImages.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {existingImages.map((img) => (
                <div key={img.public_id} className="relative w-20 h-20">
                  <img src={img.url} alt="" className="w-full h-full object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img.public_id)}
                    className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {newImages.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {newImages.map((file, idx) => (
                <div key={idx} className="relative w-20 h-20">
                  <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removeNewImage(idx)}
                    className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <label className="btn-secondary w-fit cursor-pointer">
            <UploadCloud size={16} /> Upload Images
            <input type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
          </label>
          <p className="text-xs text-gray-400">JPEG, PNG or WEBP. Up to 8 images, 5MB each.</p>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary px-8">
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
          </button>
          <button type="button" onClick={() => navigate('/seller/products')} className="btn-ghost">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default SellerProductForm;
