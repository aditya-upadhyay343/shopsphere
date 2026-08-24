import React from 'react';
import { Star } from 'lucide-react';

const StarRating = ({ rating = 0, count, size = 14, showCount = true }) => {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center bg-green-600 text-white text-xs font-medium px-1.5 py-0.5 rounded gap-0.5">
        <span>{rating.toFixed(1)}</span>
        <Star size={size - 3} fill="white" strokeWidth={0} />
      </div>
      {showCount && count !== undefined && (
        <span className="text-xs text-gray-500">({count.toLocaleString('en-IN')})</span>
      )}
    </div>
  );
};

export default StarRating;
