export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

export const finalPrice = (price, discountPercent) => {
  const discount = (price * (discountPercent || 0)) / 100;
  return Math.round((price - discount) * 100) / 100;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const statusColor = (status) => {
  const map = {
    Pending: 'bg-yellow-100 text-yellow-800',
    Confirmed: 'bg-blue-100 text-blue-800',
    Processing: 'bg-indigo-100 text-indigo-800',
    Shipped: 'bg-purple-100 text-purple-800',
    'Out for Delivery': 'bg-cyan-100 text-cyan-800',
    Delivered: 'bg-green-100 text-green-800',
    Cancelled: 'bg-red-100 text-red-800',
    'Return Requested': 'bg-orange-100 text-orange-800',
    Returned: 'bg-gray-200 text-gray-800',
    Refunded: 'bg-gray-200 text-gray-800',
    'Partially Delivered': 'bg-teal-100 text-teal-800',
    'Partially Cancelled': 'bg-red-100 text-red-800',
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    suspended: 'bg-gray-200 text-gray-800',
  };
  return map[status] || 'bg-gray-100 text-gray-700';
};
