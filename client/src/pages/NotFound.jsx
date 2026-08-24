import React from 'react';
import { Link } from 'react-router-dom';
import { CompassIcon } from 'lucide-react';

const NotFound = () => (
  <div className="container-page py-24 flex flex-col items-center text-center">
    <CompassIcon className="text-brand-600 mb-4" size={48} />
    <h1 className="text-3xl font-extrabold text-gray-900 mb-2">404</h1>
    <p className="text-gray-500 mb-6">The page you're looking for doesn't exist or has been moved.</p>
    <Link to="/" className="btn-primary">
      Back to Home
    </Link>
  </div>
);

export default NotFound;
