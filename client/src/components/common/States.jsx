import React from 'react';
import { PackageX, AlertTriangle, Loader2 } from 'lucide-react';

export const Spinner = ({ size = 20, className = '' }) => (
  <Loader2 className={`animate-spin ${className}`} size={size} />
);

export const PageLoader = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-24 text-gray-500">
    <Spinner size={32} className="mb-3 text-brand-600" />
    <p className="text-sm">{label}</p>
  </div>
);

export const EmptyState = ({ icon: Icon = PackageX, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
      <Icon className="text-gray-400" size={28} />
    </div>
    <h3 className="text-base font-semibold text-gray-800">{title}</h3>
    {description && <p className="text-sm text-gray-500 mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ message = 'Something went wrong.', onRetry }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
      <AlertTriangle className="text-red-500" size={28} />
    </div>
    <h3 className="text-base font-semibold text-gray-800">Couldn't load this</h3>
    <p className="text-sm text-gray-500 mt-1 max-w-sm">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="btn-secondary mt-4">
        Try again
      </button>
    )}
  </div>
);

export const ProductCardSkeleton = () => (
  <div className="card p-3">
    <div className="skeleton w-full aspect-square mb-3" />
    <div className="skeleton h-4 w-4/5 mb-2" />
    <div className="skeleton h-4 w-2/5 mb-2" />
    <div className="skeleton h-3 w-1/3" />
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export const RowSkeleton = () => (
  <div className="flex items-center gap-4 p-4 border-b border-gray-100">
    <div className="skeleton w-14 h-14 rounded-lg shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton h-3 w-1/3" />
    </div>
  </div>
);
