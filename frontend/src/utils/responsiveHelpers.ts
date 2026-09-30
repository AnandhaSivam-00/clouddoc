/**
 * Responsive Helper Utilities
 * Provides consistent responsive patterns across the application
 */

export const responsiveClasses = {
  // Modal responsive sizing
  modal: {
    container: 'w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] md:max-w-lg lg:max-w-2xl',
    padding: 'p-4 sm:p-6 md:p-8',
    gap: 'gap-3 sm:gap-4 md:gap-6',
  },

  // Table responsive sizing
  table: {
    container: 'w-full overflow-x-auto rounded-lg border',
    padding: 'p-2 sm:p-3 md:p-4',
    headerPadding: 'px-2 sm:px-3 md:px-4 py-2 sm:py-3',
  },

  // Search bar responsive sizing
  searchBar: {
    container: 'w-full sm:w-64 md:w-80 lg:w-96',
    input: 'h-9 sm:h-10 text-sm sm:text-base px-3 sm:px-4',
    icon: 'size-4 sm:size-5',
  },

  // Button responsive sizing
  button: {
    small: 'h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm',
    medium: 'h-9 sm:h-10 px-3 sm:px-4 text-sm sm:text-base',
    large: 'h-10 sm:h-11 px-4 sm:px-6 text-base sm:text-lg',
  },

  // Input responsive sizing
  input: {
    small: 'h-8 sm:h-9 text-xs sm:text-sm px-2 sm:px-3',
    medium: 'h-9 sm:h-10 text-sm sm:text-base px-3 sm:px-4',
    large: 'h-10 sm:h-11 text-base sm:text-lg px-4 sm:px-6',
  },

  // Grid responsive columns
  grid: {
    auto: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    twoCol: 'grid-cols-1 sm:grid-cols-2',
    threeCol: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3',
    fourCol: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
  },

  // Spacing responsive
  spacing: {
    containerPadding: 'px-3 sm:px-4 md:px-6 lg:px-8',
    sectionGap: 'gap-3 sm:gap-4 md:gap-6 lg:gap-8',
    cardPadding: 'p-3 sm:p-4 md:p-6',
  },

  // Typography responsive
  typography: {
    h1: 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl',
    h2: 'text-xl sm:text-2xl md:text-3xl lg:text-4xl',
    h3: 'text-lg sm:text-xl md:text-2xl lg:text-3xl',
    h4: 'text-base sm:text-lg md:text-xl lg:text-2xl',
    body: 'text-sm sm:text-base md:text-lg',
    small: 'text-xs sm:text-sm md:text-base',
  },

  // Drawer responsive
  drawer: {
    width: 'w-full sm:w-96 md:w-[500px]',
    padding: 'p-4 sm:p-6',
  },

  // Breadcrumb responsive
  breadcrumb: {
    fontSize: 'text-xs sm:text-sm md:text-base',
    gap: 'gap-1 sm:gap-2',
  },

  // Pagination responsive
  pagination: {
    container: 'flex flex-wrap justify-center sm:justify-end gap-1 sm:gap-2',
    button: 'h-8 sm:h-9 w-8 sm:w-9 text-xs sm:text-sm',
  },

  // Card responsive
  card: {
    container: 'rounded-lg border p-3 sm:p-4 md:p-6',
    gap: 'gap-2 sm:gap-3 md:gap-4',
  },

  // Badge responsive
  badge: {
    padding: 'px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm',
  },
};

/**
 * Get responsive class based on screen size
 * @param baseClass - The base class name
 * @param category - The category from responsiveClasses
 * @param size - The size variant
 */
export const getResponsiveClass = (
  category: keyof typeof responsiveClasses,
  size: string
): string => {
  const classes = responsiveClasses[category];
  return classes[size as keyof typeof classes] || '';
};

/**
 * Combine multiple responsive classes
 */
export const combineResponsiveClasses = (...classes: string[]): string => {
  return classes.filter(Boolean).join(' ');
};
