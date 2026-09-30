import React from 'react';
import { cn } from './utils';

interface TableScrollWrapperProps {
  children: React.ReactNode;
  className?: string;
  minWidth?: string;
}

/**
 * Wrapper component for tables that need horizontal scrolling on smaller screens
 * Provides smooth scrolling and proper styling
 */
export const TableScrollWrapper: React.FC<TableScrollWrapperProps> = ({
  children,
  className = '',
  minWidth = '600px',
}) => {
  return (
    <div
      className={cn(
        'overflow-x-auto rounded-lg border border-[var(--theme-border-secondary)]',
        'scrollbar-thin scrollbar-thumb-[var(--theme-bg-secondary)] scrollbar-track-[var(--theme-bg-card)]',
        className
      )}
      style={{
        scrollBehavior: 'smooth',
      }}
    >
      <div style={{ minWidth }}>
        {children}
      </div>
    </div>
  );
};

export default TableScrollWrapper;
