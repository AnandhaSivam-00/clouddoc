import React from 'react';
import { cn } from './utils';

interface TableCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

interface TableCardRowProps {
  label: string;
  value: React.ReactNode;
  className?: string;
}

interface TableCardActionsProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Mobile-optimized card component for displaying table data
 * Used as an alternative to tables on mobile devices
 */
export const TableCard: React.FC<TableCardProps> = ({
  children,
  className = '',
  onClick,
}) => {
  return (
    <div
      className={cn(
        'bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-colors',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

/**
 * Row component for displaying key-value pairs in a card
 */
export const TableCardRow: React.FC<TableCardRowProps> = ({
  label,
  value,
  className = '',
}) => {
  return (
    <div className={cn('flex justify-between items-center text-sm', className)}>
      <span className="text-[var(--theme-text-secondary)]">{label}</span>
      <span className="text-[var(--theme-text-primary)] font-medium truncate ml-2">{value}</span>
    </div>
  );
};

/**
 * Actions container for card buttons
 */
export const TableCardActions: React.FC<TableCardActionsProps> = ({
  children,
  className = '',
}) => {
  return (
    <div className={cn('flex gap-2 pt-3 border-t border-white/10', className)}>
      {children}
    </div>
  );
};

export default TableCard;
