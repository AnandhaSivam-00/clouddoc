import React from 'react';
import { ChevronLeft, ChevronRight, ChevronFirst, ChevronLast } from 'lucide-react';
import { Button } from './button';
import { useIsMobile } from './use-mobile';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage?: number;
  onItemsPerPageChange?: (items: number) => void;
  showItemsPerPage?: boolean;
  className?: string;
  align?: 'start' | 'center' | 'end';
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage = 10,
  onItemsPerPageChange,
  showItemsPerPage = false,
  className = '',
  align = 'center',
}) => {
  const isMobile = useIsMobile();

  const alignClass = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
  }[align];

  const handlePrevious = () => {
    if (currentPage > 1) onPageChange(currentPage - 1);
  };

  const handleNext = () => {
    if (currentPage < safeTotalPages) onPageChange(currentPage + 1);
  };
  
  const safeTotalPages = Math.max(totalPages, 1);
  const handleFirst = () => onPageChange(1);
  const handleLast = () => onPageChange(totalPages);

  return (
    <div className={`flex flex-col ${isMobile ? 'gap-2' : 'gap-3'} ${className}`}>
      <div className={`flex ${alignClass} items-center gap-2 sm:gap-5! flex-wrap`}>
        {/* First Page Button */}
        <Button
          variant="outline"
          size="icon"
          onClick={handleFirst}
          disabled={currentPage === 1}
          className="h-9 md:h-11! w-9 md:w-11! rounded-lg border-[var(--theme-border-secondary)] text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-bg-secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="First page"
        >
          <ChevronFirst className="w-3 sm:w-4 h-3 sm:h-4" />
        </Button>

        {/* Previous Button */}
        <Button
          variant="outline"
          size="icon"
          onClick={handlePrevious}
          disabled={currentPage === 1}
          className="h-8 md:h-10! w-8 md:w-10! rounded-lg border-[var(--theme-border-secondary)] text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-bg-secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="Previous page"
        >
          <ChevronLeft className="w-3 sm:w-4 h-3 sm:h-4" />
        </Button>

        {/* Page Info */}
        <div className={`flex items-center gap-1 sm:gap-2 ${isMobile ? 'text-xs' : 'text-sm'}`}>
          <span className="text-[var(--theme-text-secondary)] hidden xs:inline">
            Page
          </span>
          {/* <input
            type="number"
            min="1"
            max={totalPages}
            value={currentPage}
            onChange={(e) => {
              const page = parseInt(e.target.value);
              if (page >= 1 && page <= totalPages) {
                onPageChange(page);
              }
            }}
            className={`appearance-none! -px-2! rounded-lg bg-[var(--theme-bg-secondary)]! border border-[var(--theme-border-secondary)]! text-[var(--theme-text-primary)]! text-center transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] overflow-hidden ${isMobile ? 'w-10 text-sm!' : 'w-12 text-base!'}`}
          /> */}
          <span className="text-white px-3 text-sm! md:text-base!">
            Page {currentPage} of {totalPages || 1}
          </span>
          {/* <span className="text-[var(--theme-text-secondary)]! text-sm! md:text-base! ml-1">
            / {totalPages}
          </span> */}
        </div>

        {/* Next Button */}
        <Button
          variant="outline"
          size="icon"
          onClick={handleNext}
          disabled={currentPage === safeTotalPages}
          className="h-8 md:h-10! w-8 md:w-10! rounded-lg border-[var(--theme-border-secondary)] text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-bg-secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="Next page"
        >
          <ChevronRight className="w-3 sm:w-4 h-3 sm:h-4" />
        </Button>

        {/* Last Page Button */}
        <Button
          variant="outline"
          size="icon"
          onClick={handleLast}
          disabled={currentPage === safeTotalPages}
          className="h-9 md:h-11! w-9 md:w-11! rounded-lg border-[var(--theme-border-secondary)] text-[var(--theme-text-secondary)] hover:text-[var(--theme-text-primary)] hover:bg-[var(--theme-bg-secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="Last page"
        >
          <ChevronLast className="w-3 sm:w-4 h-3 sm:h-4" />
        </Button>
      </div>

      {/* Items Per Page Selector */}
      {showItemsPerPage && onItemsPerPageChange && (
        <div className={`flex items-center justify-center gap-2 ${isMobile ? 'text-xs' : 'text-sm'}`}>
          <span className="text-[var(--theme-text-secondary)]">Items per page:</span>
          <select
            value={itemsPerPage}
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            className={`px-2 sm:px-3 py-1 rounded-lg bg-[var(--theme-bg-secondary)] border border-[var(--theme-border-secondary)] text-[var(--theme-text-primary)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] ${isMobile ? 'text-xs' : 'text-sm'}`}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
        </div>
      )}
    </div>
  );
};

export default Pagination;
