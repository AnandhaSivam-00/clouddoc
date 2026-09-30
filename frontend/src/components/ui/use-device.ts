import { useState, useEffect } from 'react';

export type DeviceType = 
  | 'phone-small'      // < 375px (small phones)
  | 'phone-medium'     // 375px - 425px (iPhone SE, Pixel 7)
  | 'phone-large'      // 425px - 480px (iPhone 12, 14, XR)
  | 'phone-xlarge'     // 480px - 640px (iPhone 14 Pro Max, Galaxy S20 Ultra)
  | 'tablet-small'     // 640px - 768px (iPad Mini, Surface Duo)
  | 'tablet-medium'    // 768px - 1024px (iPad Air, Galaxy Tab)
  | 'tablet-large'     // 1024px - 1280px (iPad Pro, Surface Pro)
  | 'laptop'           // 1280px - 1440px (MacBook Air, Windows laptops)
  | 'desktop'          // 1440px - 1920px (Desktop monitors)
  | 'desktop-large'    // 1920px - 2560px (Large monitors)
  | 'desktop-xlarge';  // >= 2560px (Ultra-wide monitors)

interface DeviceInfo {
  // Device categories
  isPhoneSmall: boolean;
  isPhoneMedium: boolean;
  isPhoneLarge: boolean;
  isPhoneXLarge: boolean;
  isTabletSmall: boolean;
  isTabletMedium: boolean;
  isTabletLarge: boolean;
  isLaptopDevice: boolean;
  isDesktopDevice: boolean;
  isDesktopLarge: boolean;
  isDesktopXLarge: boolean;

  // Grouped categories
  isMobile: boolean;        // All phones
  isTablet: boolean;        // All tablets
  isLaptop: boolean;        // Laptops
  isDesktop: boolean;       // All desktops (1440px+)
  isLargeScreen: boolean;   // Tablets and up (640px+)
  isSmallScreen: boolean;   // Phones only (< 640px)

  // Device type
  deviceType: DeviceType;
  screenWidth: number;
  screenHeight: number;
  isPortrait: boolean;
  isLandscape: boolean;
}

export function useDevice(): DeviceInfo {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>({
    isPhoneSmall: false,
    isPhoneMedium: false,
    isPhoneLarge: false,
    isPhoneXLarge: false,
    isTabletSmall: false,
    isTabletMedium: false,
    isTabletLarge: false,
    isLaptopDevice: false,
    isDesktopDevice: false,
    isDesktopLarge: false,
    isDesktopXLarge: false,
    isMobile: false,
    isTablet: false,
    isLaptop: false,
    isDesktop: false,
    isLargeScreen: false,
    isSmallScreen: false,
    deviceType: 'desktop',
    screenWidth: typeof window !== 'undefined' ? window.innerWidth : 1024,
    screenHeight: typeof window !== 'undefined' ? window.innerHeight : 768,
    isPortrait: false,
    isLandscape: false,
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isPortrait = height >= width;
      const isLandscape = width > height;

      let deviceType: DeviceType;
      let isPhoneSmall = false;
      let isPhoneMedium = false;
      let isPhoneLarge = false;
      let isPhoneXLarge = false;
      let isTabletSmall = false;
      let isTabletMedium = false;
      let isTabletLarge = false;
      let isLaptopDevice = false;
      let isDesktopDevice = false;
      let isDesktopLarge = false;
      let isDesktopXLarge = false;

      // Determine device type based on width
      if (width < 375) {
        deviceType = 'phone-small';
        isPhoneSmall = true;
      } else if (width >= 375 && width < 425) {
        deviceType = 'phone-medium';
        isPhoneMedium = true;
      } else if (width >= 425 && width < 480) {
        deviceType = 'phone-large';
        isPhoneLarge = true;
      } else if (width >= 480 && width < 640) {
        deviceType = 'phone-xlarge';
        isPhoneXLarge = true;
      } else if (width >= 640 && width < 768) {
        deviceType = 'tablet-small';
        isTabletSmall = true;
      } else if (width >= 768 && width < 1024) {
        deviceType = 'tablet-medium';
        isTabletMedium = true;
      } else if (width >= 1024 && width < 1280) {
        deviceType = 'tablet-large';
        isTabletLarge = true;
      } else if (width >= 1280 && width < 1440) {
        deviceType = 'laptop';
        isLaptopDevice = true;
      } else if (width >= 1440 && width < 1920) {
        deviceType = 'desktop';
        isDesktopDevice = true;
      } else if (width >= 1920 && width < 2560) {
        deviceType = 'desktop-large';
        isDesktopLarge = true;
      } else {
        deviceType = 'desktop-xlarge';
        isDesktopXLarge = true;
      }

      // Grouped categories
      const isMobile = isPhoneSmall || isPhoneMedium || isPhoneLarge || isPhoneXLarge;
      const isTablet = isTabletSmall || isTabletMedium || isTabletLarge;
      const isLargeScreen = isTablet || isLaptopDevice || isDesktopDevice || isDesktopLarge || isDesktopXLarge;
      const isSmallScreen = isMobile;
      const isDesktopCategory = isDesktopDevice || isDesktopLarge || isDesktopXLarge;

      setDeviceInfo({
        isPhoneSmall,
        isPhoneMedium,
        isPhoneLarge,
        isPhoneXLarge,
        isTabletSmall,
        isTabletMedium,
        isTabletLarge,
        isLaptopDevice,
        isDesktopDevice,
        isDesktopLarge,
        isDesktopXLarge,
        isMobile,
        isTablet,
        isLaptop: isLaptopDevice,
        isDesktop: isDesktopCategory,
        isLargeScreen,
        isSmallScreen,
        deviceType,
        screenWidth: width,
        screenHeight: height,
        isPortrait,
        isLandscape,
      });
    };

    // Set initial state
    handleResize();

    // Add event listener with debouncing
    let resizeTimeout: ReturnType<typeof setTimeout>;
    const debouncedResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(handleResize, 150);
    };

    window.addEventListener('resize', debouncedResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', debouncedResize);
      window.removeEventListener('orientationchange', handleResize);
      clearTimeout(resizeTimeout);
    };
  }, []);

  return deviceInfo;
}
