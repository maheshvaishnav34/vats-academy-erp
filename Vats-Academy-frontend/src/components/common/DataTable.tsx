import React from 'react';
import { SkeletonRow } from './SkeletonLoader';
import { EmptyState } from './EmptyState';
import { PaginationMeta } from '../../types/api.types';
import { ChevronLeft, ChevronRight, ArrowUpDown, Search } from 'lucide-react';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T | string;
  cell?: (row: T) => React.ReactNode;
  className?: string;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  pagination?: PaginationMeta;
  isLoading?: boolean;
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  headerActions?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends { id?: string | number }>({
  columns,
  data,
  pagination,
  isLoading = false,
  onPageChange,
  onLimitChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  headerActions,
  emptyTitle = 'No data available',
  emptyDescription,
  onRowClick,
}: DataTableProps<T>) {
  return (
    <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden flex flex-col">
      {/* Top Filter and Actions Bar */}
      {(onSearchChange || headerActions) && (
        <div className="p-4 border-b border-surface-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          {onSearchChange ? (
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={searchValue || ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-surface-50 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white transition-all"
              />
            </div>
          ) : (
            <div />
          )}

          {headerActions && <div className="flex items-center gap-2 self-end sm:self-auto">{headerActions}</div>}
        </div>
      )}

      {/* Main Table Content */}
      <div className="overflow-x-auto min-h-[300px]">
        <table className="w-full text-left text-sm text-surface-700">
          <thead className="bg-surface-50 text-xs font-semibold uppercase tracking-wider text-surface-500 border-b border-surface-200">
            <tr>
              {columns.map((col, index) => (
                <th key={index} className={`px-4 py-3 ${col.className || ''}`}>
                  <div className="flex items-center gap-1.5">
                    {col.header}
                    {col.sortable && <ArrowUpDown className="w-3.5 h-3.5 text-surface-400 cursor-pointer" />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, idx) => <SkeletonRow key={idx} cols={columns.length} />)
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <EmptyState title={emptyTitle} description={emptyDescription} className="border-0 rounded-none py-12" />
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => (
                <tr
                  key={row.id ?? rowIdx}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`hover:bg-surface-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col, colIdx) => (
                    <td key={colIdx} className={`px-4 py-3.5 ${col.className || ''}`}>
                      {col.cell
                        ? col.cell(row)
                        : (col.accessorKey ? (row as any)[col.accessorKey] : null) ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls Footer */}
      {pagination && (
        <div className="p-3 border-t border-surface-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-surface-500 bg-surface-50">
          <div className="flex items-center gap-2">
            <span>
              Showing {(pagination.page - 1) * pagination.limit + (data.length > 0 ? 1 : 0)} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
            </span>
            {onLimitChange && (
              <select
                value={pagination.limit}
                onChange={(e) => onLimitChange(Number(e.target.value))}
                className="ml-2 bg-white border border-surface-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-brandBlue focus:outline-none"
              >
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
              </select>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange && onPageChange(pagination.page - 1)}
              disabled={!pagination.hasPrevPage || isLoading}
              className="p-1.5 rounded border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 font-medium text-surface-700">
              Page {pagination.page} of {pagination.totalPages || 1}
            </span>
            <button
              onClick={() => onPageChange && onPageChange(pagination.page + 1)}
              disabled={!pagination.hasNextPage || isLoading}
              className="p-1.5 rounded border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
