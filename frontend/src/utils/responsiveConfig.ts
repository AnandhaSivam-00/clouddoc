// Comprehensive responsive configuration for all device types
export const RESPONSIVE_CONFIG = {
  // Detailed breakpoints for all devices
  breakpoints: {
    // Phones
    phoneSmall: 0,        // < 375px (small phones)
    phoneMedium: 375,     // 375px - 425px (iPhone SE, Pixel 7)
    phoneLarge: 425,      // 425px - 480px (iPhone 12, 14, XR)
    phoneXLarge: 480,     // 480px - 640px (iPhone 14 Pro Max, Galaxy S20 Ultra)
    
    // Tablets
    tabletSmall: 640,     // 640px - 768px (iPad Mini, Surface Duo)
    tabletMedium: 768,    // 768px - 1024px (iPad Air, Galaxy Tab)
    tabletLarge: 1024,    // 1024px - 1280px (iPad Pro, Surface Pro)
    
    // Laptops & Desktops
    laptop: 1280,         // 1280px - 1440px (MacBook Air, Windows laptops)
    desktop: 1440,        // 1440px - 1920px (Desktop monitors)
    desktopLarge: 1920,   // 1920px - 2560px (Large monitors)
    desktopXLarge: 2560,  // >= 2560px (Ultra-wide monitors)
  },

  // Device-specific grid columns
  gridCols: {
    phoneSmall: 1,
    phoneMedium: 1,
    phoneLarge: 1,
    phoneXLarge: 1,
    tabletSmall: 2,
    tabletMedium: 2,
    tabletLarge: 3,
    laptop: 3,
    desktop: 4,
    desktopLarge: 4,
    desktopXLarge: 5,
  },

  // Device-specific padding
  padding: {
    phoneSmall: 'p-2',
    phoneMedium: 'p-2 sm:p-3',
    phoneLarge: 'p-3 sm:p-3',
    phoneXLarge: 'p-3 sm:p-4',
    tabletSmall: 'p-4 md:p-4',
    tabletMedium: 'p-4 md:p-5',
    tabletLarge: 'p-5 lg:p-6',
    laptop: 'p-6 lg:p-7',
    desktop: 'p-7 xl:p-8',
    desktopLarge: 'p-8 2xl:p-10',
    desktopXLarge: 'p-10 2xl:p-12',
  },

  // Device-specific gaps
  gap: {
    phoneSmall: 'gap-2',
    phoneMedium: 'gap-2 sm:gap-2',
    phoneLarge: 'gap-2 sm:gap-3',
    phoneXLarge: 'gap-3 sm:gap-3',
    tabletSmall: 'gap-3 md:gap-3',
    tabletMedium: 'gap-3 md:gap-4',
    tabletLarge: 'gap-4 lg:gap-5',
    laptop: 'gap-5 lg:gap-6',
    desktop: 'gap-6 xl:gap-7',
    desktopLarge: 'gap-7 2xl:gap-8',
    desktopXLarge: 'gap-8 2xl:gap-10',
  },

  // Device-specific font sizes
  fontSize: {
    phoneSmall: 'text-xs',
    phoneMedium: 'text-xs sm:text-sm',
    phoneLarge: 'text-sm sm:text-sm',
    phoneXLarge: 'text-sm sm:text-base',
    tabletSmall: 'text-sm md:text-base',
    tabletMedium: 'text-base md:text-base',
    tabletLarge: 'text-base lg:text-lg',
    laptop: 'text-lg lg:text-lg',
    desktop: 'text-lg xl:text-xl',
    desktopLarge: 'text-xl 2xl:text-2xl',
    desktopXLarge: 'text-2xl 2xl:text-3xl',
  },

  // Device-specific heading sizes
  headingSizes: {
    h1: {
      phoneSmall: 'text-xl',
      phoneMedium: 'text-xl sm:text-2xl',
      phoneLarge: 'text-2xl sm:text-2xl',
      phoneXLarge: 'text-2xl sm:text-3xl',
      tabletSmall: 'text-3xl md:text-3xl',
      tabletMedium: 'text-3xl md:text-4xl',
      tabletLarge: 'text-4xl lg:text-5xl',
      laptop: 'text-5xl lg:text-5xl',
      desktop: 'text-5xl xl:text-6xl',
      desktopLarge: 'text-6xl 2xl:text-7xl',
      desktopXLarge: 'text-7xl 2xl:text-8xl',
    },
    h2: {
      phoneSmall: 'text-lg',
      phoneMedium: 'text-lg sm:text-xl',
      phoneLarge: 'text-xl sm:text-xl',
      phoneXLarge: 'text-xl sm:text-2xl',
      tabletSmall: 'text-2xl md:text-2xl',
      tabletMedium: 'text-2xl md:text-3xl',
      tabletLarge: 'text-3xl lg:text-4xl',
      laptop: 'text-4xl lg:text-4xl',
      desktop: 'text-4xl xl:text-5xl',
      desktopLarge: 'text-5xl 2xl:text-6xl',
      desktopXLarge: 'text-6xl 2xl:text-7xl',
    },
  },

  // Device-specific button sizes
  button: {
    phoneSmall: 'h-8 px-2 text-xs',
    phoneMedium: 'h-8 px-2 text-xs sm:h-9 sm:px-3 sm:text-xs',
    phoneLarge: 'h-9 px-3 text-xs sm:h-9 sm:px-3 sm:text-sm',
    phoneXLarge: 'h-9 px-3 text-sm sm:h-10 sm:px-4 sm:text-sm',
    tabletSmall: 'h-10 px-4 text-sm md:h-10 md:px-4 md:text-sm',
    tabletMedium: 'h-10 px-4 text-sm md:h-11 md:px-5 md:text-base',
    tabletLarge: 'h-11 px-5 text-base lg:h-12 lg:px-6 lg:text-base',
    laptop: 'h-12 px-6 text-base lg:h-12 lg:px-6 lg:text-base',
    desktop: 'h-12 px-6 text-base xl:h-13 xl:px-7 xl:text-lg',
    desktopLarge: 'h-13 px-7 text-lg 2xl:h-14 2xl:px-8 2xl:text-lg',
    desktopXLarge: 'h-14 px-8 text-lg 2xl:h-16 2xl:px-10 2xl:text-xl',
  },

  // Device-specific input sizes
  input: {
    phoneSmall: 'h-8 text-xs',
    phoneMedium: 'h-8 text-xs sm:h-9 sm:text-xs',
    phoneLarge: 'h-9 text-xs sm:h-9 sm:text-sm',
    phoneXLarge: 'h-9 text-sm sm:h-10 sm:text-sm',
    tabletSmall: 'h-10 text-sm md:h-10 md:text-sm',
    tabletMedium: 'h-10 text-sm md:h-11 md:text-base',
    tabletLarge: 'h-11 text-base lg:h-12 lg:text-base',
    laptop: 'h-12 text-base lg:h-12 lg:text-base',
    desktop: 'h-12 text-base xl:h-13 xl:text-lg',
    desktopLarge: 'h-13 text-lg 2xl:h-14 2xl:text-lg',
    desktopXLarge: 'h-14 text-lg 2xl:h-16 2xl:text-xl',
  },

  // Device-specific icon sizes
  icon: {
    phoneSmall: 'w-3 h-3',
    phoneMedium: 'w-3 h-3 sm:w-4 sm:h-4',
    phoneLarge: 'w-4 h-4 sm:w-4 sm:h-4',
    phoneXLarge: 'w-4 h-4 sm:w-5 sm:h-5',
    tabletSmall: 'w-5 h-5 md:w-5 md:h-5',
    tabletMedium: 'w-5 h-5 md:w-6 md:h-6',
    tabletLarge: 'w-6 h-6 lg:w-7 lg:h-7',
    laptop: 'w-7 h-7 lg:w-7 lg:h-7',
    desktop: 'w-7 h-7 xl:w-8 xl:h-8',
    desktopLarge: 'w-8 h-8 2xl:w-9 2xl:h-9',
    desktopXLarge: 'w-9 h-9 2xl:w-10 2xl:h-10',
  },

  // Device-specific modal sizes
  modal: {
    phoneSmall: 'w-[calc(100vw-1rem)]',
    phoneMedium: 'w-[calc(100vw-1rem)] sm:w-[calc(100vw-1rem)]',
    phoneLarge: 'w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-1.5rem)]',
    phoneXLarge: 'w-[calc(100vw-2rem)] sm:w-[calc(100vw-2rem)]',
    tabletSmall: 'w-[calc(100vw-2rem)] md:w-[calc(100vw-2rem)] md:max-w-xl',
    tabletMedium: 'w-[calc(100vw-3rem)] md:w-[calc(100vw-3rem)] md:max-w-2xl',
    tabletLarge: 'w-[calc(100vw-4rem)] lg:w-[calc(100vw-4rem)] lg:max-w-3xl',
    laptop: 'w-[calc(100vw-6rem)] lg:max-w-3xl',
    desktop: 'w-[calc(100vw-8rem)] xl:max-w-4xl',
    desktopLarge: 'w-[calc(100vw-10rem)] 2xl:max-w-5xl',
    desktopXLarge: 'w-[calc(100vw-12rem)] 2xl:max-w-6xl',
  },

  // Device-specific card sizes
  card: {
    phoneSmall: 'rounded-lg p-2',
    phoneMedium: 'rounded-lg p-2 sm:p-3',
    phoneLarge: 'rounded-lg p-3 sm:p-3',
    phoneXLarge: 'rounded-lg p-3 sm:p-4',
    tabletSmall: 'rounded-xl p-4 md:p-4',
    tabletMedium: 'rounded-xl p-4 md:p-5',
    tabletLarge: 'rounded-2xl p-5 lg:p-6',
    laptop: 'rounded-2xl p-6 lg:p-7',
    desktop: 'rounded-2xl p-7 xl:p-8',
    desktopLarge: 'rounded-3xl p-8 2xl:p-10',
    desktopXLarge: 'rounded-3xl p-10 2xl:p-12',
  },
};

// Tailwind responsive classes helper
export const responsiveClasses = {
  // Grid layouts for all devices
  gridResponsive: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5',
  gridResponsiveAuto: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6',
  
  // Flex layouts
  flexResponsive: 'flex-col sm:flex-row',
  flexResponsiveCenter: 'flex-col sm:flex-row items-center justify-between',
  
  // Spacing
  spacingResponsive: 'space-y-2 sm:space-y-3 md:space-y-4 lg:space-y-5 xl:space-y-6 2xl:space-y-8',
  
  // Text
  textResponsive: 'text-xs sm:text-sm md:text-base lg:text-lg xl:text-xl 2xl:text-2xl',
  textResponsiveLarge: 'text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl 2xl:text-3xl',
  
  // Padding
  paddingResponsive: 'p-2 sm:p-3 md:p-4 lg:p-5 xl:p-6 2xl:p-8',
  paddingResponsiveLarge: 'p-3 sm:p-4 md:p-5 lg:p-6 xl:p-8 2xl:p-10',
  
  // Gap
  gapResponsive: 'gap-2 sm:gap-3 md:gap-4 lg:gap-5 xl:gap-6 2xl:gap-8',
  gapResponsiveLarge: 'gap-3 sm:gap-4 md:gap-5 lg:gap-6 xl:gap-8 2xl:gap-10',

  // Rounded corners
  roundedResponsive: 'rounded-lg sm:rounded-lg md:rounded-xl lg:rounded-2xl xl:rounded-2xl 2xl:rounded-3xl',
};

// Device-specific display utilities
export const deviceDisplay = {
  // Show only on specific devices
  showPhoneSmall: 'block sm:hidden',
  showPhoneMedium: 'hidden sm:block md:hidden',
  showPhoneLarge: 'hidden md:block lg:hidden',
  showTablet: 'hidden lg:block xl:hidden',
  showLaptop: 'hidden xl:block 2xl:hidden',
  showDesktop: 'hidden 2xl:block',

  // Hide on specific devices
  hidePhoneSmall: 'hidden sm:block',
  hidePhoneMedium: 'block md:hidden',
  hidePhoneLarge: 'block lg:hidden',
  hideTablet: 'block xl:hidden',
  hideLaptop: 'block 2xl:hidden',
  hideDesktop: 'block',
};
