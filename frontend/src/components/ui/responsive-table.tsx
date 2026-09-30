import React from 'react';
import { useIsMobile } from './use-mobile';
import { cn } from './utils';

interface ResponsiveTableProps {
  headers: string[];
  data: any[];
  renderRow: (item: any, index: number) => React.ReactNode;
  renderMobileCard: (item: any, index: number) => React.ReactNode;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
  containerClassName?: string;
}

export const ResponsiveTable: React.FC<ResponsiveTableProps> = ({
  headers,
  data,
  renderRow,
  renderMobileCard,
  loading = false,
  emptyMessage = 'No data found',
  className = '',
  containerClassName = '',
}) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <div className={cn('space-y-3', containerClassName)}>
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--theme-primary)]"></div>
          </div>
        ) : data.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-[var(--theme-text-secondary)] text-sm">{emptyMessage}</p>
          </div>
        ) : (
          data.map((item, index) => (
            <div key={index} className={cn('bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-colors', className)}>
              {renderMobileCard(item, index)}
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className={cn('overflow-x-auto rounded-lg border border-[var(--theme-border-secondary)]', containerClassName)}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-[var(--theme-border-secondary)] bg-[var(--theme-bg-secondary)]/50">
            {headers.map((header, index) => (
              <th
                key={index}
                className="text-left py-3 px-4 text-xs uppercase text-[var(--theme-text-secondary)] font-semibold whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={headers.length} className="text-center py-8">
                <div className="flex justify-center items-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--theme-primary)]"></div>
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="text-center py-8">
                <p className="text-[var(--theme-text-secondary)] text-sm">{emptyMessage}</p>
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr
                key={index}
                className={cn(
                  'border-b border-[var(--theme-border-secondary)] hover:bg-[var(--theme-bg-secondary)]/30 transition-colors',
                  className
                )}
              >
                {renderRow(item, index)}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ResponsiveTable;
