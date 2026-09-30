/**
 * ============================================================================
 * CENTRALIZED THEME CONFIGURATION
 * ============================================================================
 * 
 * THIS IS THE SINGLE SOURCE OF TRUTH FOR ALL WEBSITE COLORS
 * 
 * To change the entire website theme:
 * 1. Modify the colors in the theme objects below
 * 2. Save this file
 * 3. All colors across the website will update automatically
 * 
 * ============================================================================
 */

// ============================================================================
// THEME DEFINITIONS
// ============================================================================

export const THEMES = {
  green: {
    name: 'Green',
    primary: {
      main: '#10b981',
      light: '#34d399',
      dark: '#059669',
      rgb: '16, 185, 129',
    },
    background: {
      page: '#0a0f0a',
      card: '#0d1410',
      cardHover: '#12211a',
      secondary: '#12211a',
      tertiary: '#0d1410',
    },
    text: {
      primary: '#e0f2e9',
      secondary: '#9ca3af',
      muted: '#6b7280',
      accent: '#10b981',
      white: '#ffffff',
      black: '#000000',
    },
    border: {
      primary: 'rgba(16, 185, 129, 0.2)',
      secondary: 'rgba(255, 255, 255, 0.1)',
      accent: 'rgba(16, 185, 129, 0.3)',
    },
    status: {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6',
      active: '#10b981',
      inactive: '#6b7280',
    },
    gradient: {
      from: '#10b981',
      to: '#14b8a6',
    },
    keepOriginalColors: false,
  },
  
  blue: {
    name: 'Blue',
    primary: {
      main: '#FF7619',
      light: '#ff8b3d',
      dark: '#e66610',
      rgb: '255, 118, 25',
    },
    secondary: {
      orange: '#FF7619',
      orangeRgb: '255, 118, 25',
      purple: '#8b5cf6',
      purpleRgb: '139, 92, 246',
    },
    background: {
      page: '#0a0a0f',
      card: '#1a1a2e',
      cardHover: '#252545',
      secondary: '#16213e',
      tertiary: '#1a1a2e',
    },
    text: {
      primary: '#e0f2fe',
      secondary: '#9ca3af',
      muted: '#6b7280',
      accent: '#FF7619',
      white: '#ffffff',
      black: '#000000',
    },
    border: {
      primary: 'rgba(255, 118, 25, 0.2)',
      secondary: 'rgba(255, 255, 255, 0.1)',
      accent: 'rgba(255, 118, 25, 0.3)',
    },
    status: {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6',
      active: '#FF7619',
      inactive: '#6b7280',
    },
    gradient: {
      from: '#FF7619',
      to: '#e66610',
    },
    keepOriginalColors: true, // Flag to keep orange/purple
  },
  
  white: {
    name: 'White',
    primary: {
      main: '#FF7619',
      light: '#ff8b3d',
      dark: '#e66610',
      rgb: '255, 118, 25',
    },
    background: {
      page: '#f3f4f6',
      card: '#ffffff',
      cardHover: '#f9fafb',
      secondary: '#e5e7eb',
      tertiary: '#f9fafb',
    },
    text: {
      primary: '#111827',
      secondary: '#4b5563',
      muted: '#6b7280',
      accent: '#FF7619',
      white: '#ffffff',
      black: '#000000',
    },
    border: {
      primary: 'rgba(255, 118, 25, 0.2)',
      secondary: 'rgba(0, 0, 0, 0.1)',
      accent: 'rgba(255, 118, 25, 0.3)',
    },
    status: {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6',
      active: '#FF7619',
      inactive: '#9ca3af',
    },
    gradient: {
      from: '#FF7619',
      to: '#e66610',
    },
    keepOriginalColors: true, // Keep orange colors in white theme
  },

  cyan: {
    name: 'Cyan',
    primary: {
      main: '#06b6d4',
      light: '#22d3ee',
      dark: '#0891b2',
      rgb: '6, 182, 212',
    },
    background: {
      page: '#0a0f0f',
      card: '#0d1517',
      cardHover: '#122a2e',
      secondary: '#122a2e',
      tertiary: '#0d1517',
    },
    text: {
      primary: '#e0f2fe',
      secondary: '#9ca3af',
      muted: '#6b7280',
      accent: '#06b6d4',
      white: '#ffffff',
      black: '#000000',
    },
    border: {
      primary: 'rgba(6, 182, 212, 0.2)',
      secondary: 'rgba(255, 255, 255, 0.1)',
      accent: 'rgba(6, 182, 212, 0.3)',
    },
    status: {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6',
      active: '#06b6d4',
      inactive: '#6b7280',
    },
    gradient: {
      from: '#06b6d4',
      to: '#0891b2',
    },
    keepOriginalColors: false,
  },
};

// Default theme
export type ThemeType = keyof typeof THEMES;
export const DEFAULT_THEME: ThemeType = 'green';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get current theme from localStorage or default
 */
export const getCurrentTheme = (): ThemeType => {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  const saved = localStorage.getItem('theme-color') as ThemeType;
  return saved && THEMES[saved] ? saved : DEFAULT_THEME;
};

/**
 * Get theme color by path
 * @example getThemeColor('primary.main', 'green') => '#10b981'
 */
export const getThemeColor = (path: string, theme?: ThemeType): string => {
  const currentTheme = theme || getCurrentTheme();
  const themeObj = THEMES[currentTheme];
  
  const keys = path.split('.');
  let value: any = themeObj;
  
  for (const key of keys) {
    value = value[key];
    if (value === undefined) {
      console.warn(`Theme color path "${path}" not found in theme "${currentTheme}"`);
      return THEMES[DEFAULT_THEME].primary.main;
    }
  }
  
  return value;
};

/**
 * Apply theme to document root
 * Call this function to apply the theme globally
 */
export const applyTheme = (themeName?: ThemeType) => {
  const theme = themeName || getCurrentTheme();
  const themeObj = THEMES[theme];
  
  if (!themeObj) {
    console.error(`Theme "${theme}" not found`);
    return;
  }
  
  const root = document.documentElement;
  
  // Set data attribute for CSS selectors
  root.setAttribute('data-theme', theme);
  
  // Apply CSS variables
  root.style.setProperty('--theme-primary', themeObj.primary.main);
  root.style.setProperty('--theme-primary-light', themeObj.primary.light);
  root.style.setProperty('--theme-primary-dark', themeObj.primary.dark);
  root.style.setProperty('--theme-primary-rgb', themeObj.primary.rgb);
  
  root.style.setProperty('--theme-bg-page', themeObj.background.page);
  root.style.setProperty('--theme-bg-card', themeObj.background.card);
  root.style.setProperty('--theme-bg-secondary', themeObj.background.secondary);
  
  root.style.setProperty('--theme-text-primary', themeObj.text.primary);
  root.style.setProperty('--theme-text-secondary', themeObj.text.secondary);
  root.style.setProperty('--theme-text-accent', themeObj.text.accent);
  
  root.style.setProperty('--theme-border-primary', themeObj.border.primary);
  root.style.setProperty('--theme-border-secondary', themeObj.border.secondary);
  
  root.style.setProperty('--theme-gradient-from', themeObj.gradient.from);
  root.style.setProperty('--theme-gradient-to', themeObj.gradient.to);
  
  // Set shadow color - minimal shadows for cleaner look
  root.style.setProperty('--theme-shadow', `0 1px 3px 0 rgba(0, 0, 0, 0.1)`);
  root.style.setProperty('--theme-shadow-sm', `0 1px 2px 0 rgba(0, 0, 0, 0.05)`);
  root.style.setProperty('--theme-shadow-lg', `0 4px 6px -1px rgba(0, 0, 0, 0.1)`);
  
  // Set card shadow - greyish shadow for white theme, subtle for dark themes
  if (theme === 'white') {
    root.style.setProperty('--theme-card-shadow', `0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)`);
  } else {
    root.style.setProperty('--theme-card-shadow', `0 1px 3px 0 rgba(0, 0, 0, 0.3)`);
  }
  
  // Also update the dark mode variables to use theme colors
  root.style.setProperty('--background', themeObj.background.page);
  root.style.setProperty('--foreground', themeObj.text.primary);
  root.style.setProperty('--card', themeObj.background.card);
  root.style.setProperty('--card-foreground', themeObj.text.primary);
  root.style.setProperty('--primary', themeObj.primary.main);
  root.style.setProperty('--border', themeObj.border.primary);
  
  // CRITICAL: Set popover colors for dropdown menus
  root.style.setProperty('--popover', themeObj.background.card);
  root.style.setProperty('--popover-foreground', themeObj.text.primary);
  
  // Set accent color for sidebar and header
  root.style.setProperty('--theme-accent', themeObj.primary.main);
  
  // Force text colors for visibility
  if (theme === 'white') {
    document.body.style.color = themeObj.text.primary;
  } else {
    document.body.style.color = themeObj.text.primary;
  }
  
  // Force body background update
  if (document.body) {
    document.body.style.backgroundColor = themeObj.background.page;
  }
  
  // Update root div if it exists
  const rootDiv = document.getElementById('root');
  if (rootDiv) {
    rootDiv.style.backgroundColor = themeObj.background.page;
    // Also update the first child (main app container)
    const appContainer = rootDiv.firstElementChild as HTMLElement;
    if (appContainer) {
      appContainer.style.backgroundColor = themeObj.background.page;
    }
  }
  
  // Inject global style to override ALL hardcoded backgrounds and colors
  let styleEl = document.getElementById('theme-override-styles');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'theme-override-styles';
    document.head.appendChild(styleEl);
  }
  
  // Also inject inline style overrides for elements with inline styles
  let inlineStyleEl = document.getElementById('theme-inline-override');
  if (!inlineStyleEl) {
    inlineStyleEl = document.createElement('style');
    inlineStyleEl.id = 'theme-inline-override';
    document.head.appendChild(inlineStyleEl);
  }
  
  // Override inline styles that use #FF7619
  inlineStyleEl.textContent = `
    /* Override all inline styles with #FF7619 */
    [style*="#FF7619"],
    [style*="#ff7619"],
    [style*="rgb(255, 118, 25)"],
    [style*="rgba(255, 118, 25"] {
      background-color: ${themeObj.primary.main} !important;
      border-color: ${themeObj.primary.main} !important;
    }
    
    /* Override specific color values in inline styles */
    * {
      --inline-orange: ${themeObj.primary.main} !important;
    }
  `;
  
  styleEl.textContent = `
    /* Theme Override Styles - Generated dynamically */
    .bg-\\[\\#0a0a0f\\],
    .bg-\\[\\#0f0f1a\\] {
      background-color: ${themeObj.background.page} !important;
    }
    
    .bg-\\[\\#1a1a2e\\],
    .bg-\\[\\#16213e\\],
    .bg-\\[\\#0f1a12\\] {
      background-color: ${themeObj.background.card} !important;
    }
    
    .bg-\\[\\#1a1a2e\\]\\/90,
    .bg-\\[\\#1a1a2e\\]\\/80,
    .bg-\\[\\#1a1a2e\\]\\/60,
    .bg-\\[\\#1a1a2e\\]\\/50 {
      background-color: ${themeObj.background.card} !important;
    }
    
    .bg-\\[\\#0a0a0f\\]\\/95,
    .bg-\\[\\#0a0a0f\\]\\/50,
    .bg-\\[\\#0a0a0f\\]\\/30 {
      background-color: ${themeObj.background.page} !important;
    }
    
    .bg-gradient-to-br.from-\\[\\#0a0a0f\\] {
      background-image: linear-gradient(to bottom right, ${themeObj.background.page}, ${themeObj.background.card}) !important;
    }
    
    /* CRITICAL: Override dropdown menu colors */
    [data-slot="dropdown-menu-content"] {
      background-color: ${themeObj.background.card} !important;
      border-color: ${themeObj.border.secondary} !important;
      color: ${themeObj.text.primary} !important;
    }
    
    [data-slot="dropdown-menu-item"] {
      color: ${themeObj.text.primary} !important;
    }
    
    [data-slot="dropdown-menu-item"]:hover,
    [data-slot="dropdown-menu-item"]:focus {
      background-color: ${theme === 'white' ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.1)'} !important;
    }
    
    [data-slot="dropdown-menu-item"] svg {
      color: ${themeObj.text.secondary} !important;
    }
    
    [data-slot="dropdown-menu-separator"] {
      background-color: ${themeObj.border.secondary} !important;
    }
    
    /* Fix all text in dropdown */
    [data-slot="dropdown-menu-content"] * {
      color: ${themeObj.text.primary} !important;
    }
    
    [data-slot="dropdown-menu-content"] .text-gray-400,
    [data-slot="dropdown-menu-content"] .text-xs {
      color: ${themeObj.text.secondary} !important;
    }
    
    ${!themeObj.keepOriginalColors ? `
    /* Override orange and purple gradients to use theme colors (only for non-blue themes) */
    .from-orange-500,
    .from-orange-200,
    .from-orange-400 {
      --tw-gradient-from: ${themeObj.primary.main} !important;
      --tw-gradient-to: rgb(255 255 255 / 0) !important;
      --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to) !important;
    }
    
    .to-orange-600,
    .to-red-500 {
      --tw-gradient-to: ${themeObj.primary.dark} !important;
    }
    
    .bg-gradient-to-br.from-orange-500,
    .bg-gradient-to-br.from-orange-200,
    .bg-gradient-to-br.from-orange-400 {
      background-image: linear-gradient(to bottom right, ${themeObj.primary.main}, ${themeObj.primary.dark}) !important;
    }
    
    .bg-gradient-to-xl.from-orange-500 {
      background-image: linear-gradient(to right, ${themeObj.primary.main}, ${themeObj.primary.dark}) !important;
    }
    
    .from-purple-500,
    .from-purple-400 {
      --tw-gradient-from: ${themeObj.primary.main} !important;
      --tw-gradient-to: rgb(255 255 255 / 0) !important;
      --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to) !important;
    }
    
    .to-purple-600,
    .to-cyan-500 {
      --tw-gradient-to: ${themeObj.primary.dark} !important;
    }
    
    .bg-gradient-to-r.from-purple-500,
    .bg-gradient-to-r.from-purple-400 {
      background-image: linear-gradient(to right, ${themeObj.primary.main}, ${themeObj.primary.dark}) !important;
    }
    
    /* Override border colors */
    .border-orange-500\\/20,
    .border-purple-500\\/20 {
      border-color: ${themeObj.border.primary} !important;
    }
    
    /* Override shadow colors - use subtle neutral shadows */
    .shadow-orange-500\\/20,
    .shadow-orange-500\\/30,
    .shadow-purple-500\\/30 {
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
    }
    
    /* Override glow effects */
    .from-orange-500\\/20,
    .from-purple-500\\/20,
    .from-purple-500\\/10 {
      --tw-gradient-from: rgba(${themeObj.primary.rgb}, 0.1) !important;
    }
    
    .to-orange-600\\/20,
    .to-purple-600\\/20,
    .to-cyan-500\\/10,
    .to-cyan-500\\/20 {
      --tw-gradient-to: rgba(${themeObj.primary.rgb}, 0.05) !important;
    }
    
    /* Override hardcoded #FF7619 orange color */
    .bg-\\[\\#FF7619\\],
    .border-\\[\\#FF7619\\] {
      background-color: ${themeObj.primary.main} !important;
      border-color: ${themeObj.primary.main} !important;
    }
    
    .text-\\[\\#FF7619\\] {
      color: ${themeObj.primary.main} !important;
    }
    
    .bg-\\[\\#FF7619\\]\\/10 {
      background-color: rgba(${themeObj.primary.rgb}, 0.1) !important;
    }
    
    .focus\\:border-\\[\\#FF7619\\]\\/50:focus {
      border-color: rgba(${themeObj.primary.rgb}, 0.5) !important;
    }
    
    .focus\\:ring-\\[\\#FF7619\\]\\/20:focus {
      --tw-ring-color: rgba(${themeObj.primary.rgb}, 0.2) !important;
    }
    
    .focus\\:ring-\\[\\#FF7619\\]\\/50:focus {
      --tw-ring-color: rgba(${themeObj.primary.rgb}, 0.5) !important;
    }
    
    .hover\\:bg-\\[\\#ff8b3d\\]:hover {
      background-color: ${themeObj.primary.light} !important;
    }
    
    .data-\\[state\\=active\\]\\:bg-\\[\\#FF7619\\][data-state="active"] {
      background-color: ${themeObj.primary.main} !important;
    }
    
    /* Override Tailwind purple classes */
    .bg-purple-500,
    .bg-purple-400,
    .bg-purple-600 {
      background-color: ${themeObj.primary.main} !important;
    }
    
    .text-purple-500,
    .text-purple-400,
    .text-purple-600 {
      color: ${themeObj.primary.main} !important;
    }
    
    .border-purple-500,
    .border-purple-400,
    .border-purple-600 {
      border-color: ${themeObj.primary.main} !important;
    }
    
    /* Override Tailwind orange classes */
    .bg-orange-500,
    .bg-orange-400,
    .bg-orange-600 {
      background-color: ${themeObj.primary.main} !important;
    }
    
    .text-orange-500,
    .text-orange-400,
    .text-orange-600 {
      color: ${themeObj.primary.main} !important;
    }
    
    .border-orange-500,
    .border-orange-400,
    .border-orange-600 {
      border-color: ${themeObj.primary.main} !important;
    }
    
    /* Override ring colors */
    .ring-orange-500,
    .ring-purple-500 {
      --tw-ring-color: ${themeObj.primary.main} !important;
    }
    
    /* Override shadow colors - use subtle neutral shadows */
    .shadow-orange-500,
    .shadow-purple-500 {
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
    }
    ` : ''}
    
    /* Override ALL shadow utilities to use subtle neutral shadows */
    .shadow-xl {
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important;
    }
    
    .shadow-2xl {
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
    }
    
    .shadow-lg {
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05) !important;
    }
    
    .shadow,
    .shadow-md {
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
    }
    
    .shadow-sm {
      box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
    }
    
    /* Fix progress bar visibility in white theme */
    ${theme === 'white' ? `
    progress,
    [role="progressbar"],
    .progress,
    .progress-bar {
      background-color: ${themeObj.primary.main} !important;
      accent-color: ${themeObj.primary.main} !important;
    }
    
    progress::-webkit-progress-bar {
      background-color: #e5e7eb !important;
    }
    
    progress::-webkit-progress-value {
      background-color: ${themeObj.primary.main} !important;
    }
    
    progress::-moz-progress-bar {
      background-color: ${themeObj.primary.main} !important;
    }
    ` : ''}
    
    /* Fix dropdown icons visibility in all themes */
    [data-slot="dropdown-menu-content"] svg,
    [data-slot="dropdown-menu-item"] svg,
    .dropdown-icon,
    [role="menuitem"] svg {
      color: ${themeObj.text.secondary} !important;
      opacity: 1 !important;
      visibility: visible !important;
    }
    
    [data-slot="dropdown-menu-item"]:hover svg,
    [data-slot="dropdown-menu-item"]:focus svg {
      color: ${themeObj.text.primary} !important;
    }
    
    /* Override header background */
    .bg-gradient-to-r.from-\\[\\#0a0a0f\\]\\/95 {
      background-image: linear-gradient(to right, ${themeObj.background.page}, ${themeObj.background.card}, ${themeObj.background.page}) !important;
    }
    
    /* Override any remaining hardcoded colors */
    .border-\\[\\#1a1a2e\\] {
      border-color: ${themeObj.background.card} !important;
    }
    
    .bg-\\[\\#1a1a2e\\]\\/50,
    .bg-\\[\\#1a1a2e\\]\\/60,
    .bg-\\[\\#1a1a2e\\]\\/70,
    .bg-\\[\\#1a1a2e\\]\\/80 {
      background-color: ${themeObj.background.card} !important;
    }
    
    /* Override ALL inline boxShadow styles - use subtle neutral shadows */
    [style*="boxShadow"] {
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
    }
    
    button[style*="boxShadow"]:hover {
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.15), 0 2px 4px -1px rgba(0, 0, 0, 0.08) !important;
    }
    
    /* Force text colors for visibility - but not on elements with inline styles */
    body:not([style*="color"]),
    .text-white:not([style*="color"]) {
      color: ${themeObj.text.primary} !important;
    }
    
    .text-gray-400:not([style*="color"]),
    .text-gray-300:not([style*="color"]) {
      color: ${themeObj.text.secondary} !important;
    }
    
    /* Override white text in light theme */
    ${theme === 'white' ? `
    h1, h2, h3, h4, h5, h6,
    .text-white,
    button,
    span,
    p,
    div {
      color: ${themeObj.text.primary} !important;
    }
    
    .text-gray-400 {
      color: ${themeObj.text.secondary} !important;
    }
    
    /* But keep white text on colored buttons even in light theme */
    button[style*="background"],
    .bg-\\[\\#FF7619\\],
    .bg-orange-500,
    .bg-purple-500,
    .bg-theme-primary,
    button[style*="var(--theme-accent)"],
    .bg-theme-accent {
      color: #ffffff !important;
    }
    
    /* Toast/Sonner notification fixes for white theme */
    [data-sonner-toaster][data-theme] [data-sonner-toast],
    [data-sonner-toaster] [data-sonner-toast] {
      background-color: #ffffff !important;
      border: 1px solid rgba(0, 0, 0, 0.1) !important;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1) !important;
    }
    
    [data-sonner-toaster] [data-sonner-toast] [data-content],
    [data-sonner-toaster] [data-sonner-toast] [data-title],
    [data-sonner-toaster] [data-sonner-toast] div,
    [data-sonner-toaster] [data-sonner-toast] span {
      color: #111827 !important;
    }
    
    [data-sonner-toaster] [data-sonner-toast] [data-description] {
      color: #4b5563 !important;
    }
    
    [data-sonner-toaster] [data-sonner-toast] svg {
      color: #111827 !important;
    }
    
    [data-sonner-toaster] [data-sonner-toast] [data-close-button] {
      color: #6b7280 !important;
    }
    ` : ''}
  `;
  
  // Save to localStorage
  localStorage.setItem('theme-color', theme);
  
  console.log(`✅ Theme applied: ${theme} (${themeObj.name})`);
  console.log(`   Primary: ${themeObj.primary.main}`);
  console.log(`   Background: ${themeObj.background.page}`);
  console.log(`   Card: ${themeObj.background.card}`);
  
  // Trigger a custom event so components can react to theme changes
  window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme, themeObj } }));
  
  // Override inline styles after a short delay to ensure DOM is ready
  // Skip for blue theme to keep original orange/purple colors
  if (!themeObj.keepOriginalColors) {
    setTimeout(() => {
      // Find all elements with inline styles containing #FF7619
      const elementsWithOrange = document.querySelectorAll('[style*="#FF7619"], [style*="#ff7619"], [style*="255, 118, 25"]');
      elementsWithOrange.forEach((el: any) => {
        const style = el.getAttribute('style');
        if (style) {
          const newStyle = style
            .replace(/#FF7619/gi, themeObj.primary.main)
            .replace(/rgba?\(255,\s*118,\s*25[^)]*\)/gi, (match: string) => {
              // Extract opacity if present
              const opacityMatch = match.match(/,\s*([\d.]+)\s*\)/);
              if (opacityMatch) {
                const opacity = opacityMatch[1];
                return `rgba(${themeObj.primary.rgb}, ${opacity})`;
              }
              return themeObj.primary.main;
            });
          el.setAttribute('style', newStyle);
        }
      });
      
      // Find elements with purple colors
      const elementsWithPurple = document.querySelectorAll('[style*="purple"], [style*="#8b5cf6"], [style*="#a78bfa"]');
      elementsWithPurple.forEach((el: any) => {
        const style = el.getAttribute('style');
        if (style) {
          const newStyle = style
            .replace(/#8b5cf6/gi, themeObj.primary.main)
            .replace(/#a78bfa/gi, themeObj.primary.light)
            .replace(/#7c3aed/gi, themeObj.primary.dark);
          el.setAttribute('style', newStyle);
        }
      });
    }, 100);
  }
  
  // CRITICAL FIX: Restore inline color styles that were overridden
  setTimeout(() => {
    // Find all elements with both backgroundColor and color in inline styles
    const elementsWithInlineColors = document.querySelectorAll('[style*="color"]');
    elementsWithInlineColors.forEach((el: any) => {
      const style = el.getAttribute('style');
      if (style && style.includes('color')) {
        // Extract the color value
        const colorMatch = style.match(/color:\s*([^;]+)/);
        if (colorMatch) {
          const colorValue = colorMatch[1].trim();
          // Re-apply the color to ensure it's not overridden
          el.style.color = colorValue;
        }
      }
    });
  }, 150);
};

// Backward compatibility
export const GREEN_THEME = THEMES.green;
export default THEMES;
