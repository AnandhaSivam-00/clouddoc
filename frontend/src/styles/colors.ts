/**
 * Centralized Color Management System
 * 
 * This file contains all color definitions used throughout the application.
 * To change the color scheme, simply update the values here.
 */

// ============================================================================
// PRIMARY COLORS
// ============================================================================

export const colors = {
  // Primary brand colors
  primary: {
    main: '#3b82f6',        // blue-500
    light: '#60a5fa',       // blue-400
    dark: '#2563eb',        // blue-600
    gradient: {
      from: '#3b82f6',      // blue-500
      to: '#06b6d4',        // cyan-500
    }
  },

  // Secondary brand colors
  secondary: {
    main: '#8b5cf6',        // purple-500
    light: '#a78bfa',       // purple-400
    dark: '#7c3aed',        // purple-600
    gradient: {
      from: '#8b5cf6',      // purple-500
      to: '#7c3aed',        // purple-600
    }
  },

  // Accent colors
  accent: {
    main: '#f59e0b',        // orange-500
    light: '#fbbf24',       // orange-400
    dark: '#d97706',        // orange-600
    gradient: {
      from: '#fcd34d',      // orange-200
      to: '#d97706',        // orange-600
    }
  },

  // Background colors
  background: {
    primary: '#1a1a2e',
    secondary: '#16213e',
    tertiary: '#0f0f1a',
    dark: '#0a0a0f',
  },

  // Status colors
  status: {
    success: '#10b981',     // green-500
    error: '#ef4444',       // red-500
    warning: '#f59e0b',     // orange-500
    info: '#3b82f6',        // blue-500
  },

  // Border colors
  border: {
    primary: '#3b82f6',     // blue-500
    secondary: '#8b5cf6',   // purple-500
    accent: '#f59e0b',      // orange-500
    light: '#fbbf24',       // orange-400
  },

  // Text colors
  text: {
    primary: '#3b82f6',     // blue-500
    secondary: '#8b5cf6',   // purple-500
    accent: '#f59e0b',      // orange-500
  },

  // Shadow colors
  shadow: {
    primary: '#3b82f6',     // blue-500
    secondary: '#8b5cf6',   // purple-500
  },

  // Ring colors (focus states)
  ring: {
    primary: '#3b82f6',     // blue-500
    accent: '#f59e0b',      // orange-500
  }
};

// ============================================================================
// TAILWIND CLASS MAPPINGS
// ============================================================================

/**
 * Tailwind CSS class names for colors
 * Use these in your components for consistent styling
 */
export const tailwindColors = {
  // Background classes
  bg: {
    primary: 'bg-blue-500',
    secondary: 'bg-purple-500',
    accent: 'bg-orange-500',
  },

  // Text classes
  text: {
    primary: 'text-blue-500',
    secondary: 'text-purple-500',
    accent: 'text-orange-500',
  },

  // Border classes
  border: {
    primary: 'border-blue-500',
    secondary: 'border-purple-500',
    accent: 'border-orange-400',
  },

  // Gradient classes
  gradient: {
    primary: 'from-blue-500 to-cyan-500',
    secondary: 'from-purple-500 to-purple-600',
    accent: 'from-orange-200 to-orange-600',
  },

  // Shadow classes
  shadow: {
    primary: 'shadow-blue-500',
    secondary: 'shadow-purple-500',
  },

  // Ring classes
  ring: {
    primary: 'ring-blue-500',
    accent: 'ring-orange',
  }
};

// ============================================================================
// TOAST NOTIFICATION COLORS
// ============================================================================

export const toastColors = {
  success: {
    background: colors.status.success,
    border: '#059669',      // green-600
  },
  error: {
    background: colors.status.error,
    border: '#dc2626',      // red-600
  },
  warning: {
    background: colors.status.warning,
    border: '#d97706',      // orange-600
  },
  info: {
    background: colors.status.info,
    border: '#2563eb',      // blue-600
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get a color value by path
 * @example getColor('primary.main') => '#3b82f6'
 */
export const getColor = (path: string): string => {
  const keys = path.split('.');
  let value: any = colors;
  
  for (const key of keys) {
    value = value[key];
    if (value === undefined) {
      console.warn(`Color path "${path}" not found`);
      return '#000000';
    }
  }
  
  return value;
};

/**
 * Get a Tailwind class by path
 * @example getTailwindClass('bg.primary') => 'bg-blue-500'
 */
export const getTailwindClass = (path: string): string => {
  const keys = path.split('.');
  let value: any = tailwindColors;
  
  for (const key of keys) {
    value = value[key];
    if (value === undefined) {
      console.warn(`Tailwind class path "${path}" not found`);
      return '';
    }
  }
  
  return value;
};

export default colors;
