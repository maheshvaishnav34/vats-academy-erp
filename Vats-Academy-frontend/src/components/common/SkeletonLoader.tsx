import React from 'react';

export const SkeletonRow: React.FC<{ cols?: number }> = ({ cols = 5 }) => {
  return (
    <tr className="animate-pulse border-b border-surface-100">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-surface-200 rounded w-3/4"></div>
        </td>
      ))}
    </tr>
  );
};

export const SkeletonCard: React.FC = () => {
  return (
    <div className="p-5 bg-white rounded-xl border border-surface-200 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-4 bg-surface-200 rounded w-1/3"></div>
        <div className="w-8 h-8 bg-surface-200 rounded-lg"></div>
      </div>
      <div className="h-7 bg-surface-200 rounded w-1/2 mb-2"></div>
      <div className="h-3 bg-surface-100 rounded w-2/3"></div>
    </div>
  );
};
