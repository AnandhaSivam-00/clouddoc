import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { toast } from 'sonner';
import { applyTheme, ThemeType, THEMES } from '../styles/theme';

export type ThemeColor = ThemeType;

interface ThemeContextType {
  themeColor: ThemeColor;
  setThemeColor: (theme: ThemeColor) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const themeNames: Record<ThemeColor, string> = {
  blue: 'Blue Theme',
  cyan: 'Cyan Theme',
  green: 'Green Theme',
  white: 'White Theme'
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeColor, setThemeColorState] = useState<ThemeColor>(() => {
    const saved = localStorage.getItem('theme-color') as ThemeColor;
    return (saved && THEMES[saved]) ? saved : 'green';
  });

  const isInitialMount = useRef(true);

  useEffect(() => {
    // Skip application on initial mount because main.tsx handles it
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    // Apply theme using the centralized theme system
    applyTheme(themeColor);
  }, [themeColor]);

  const setThemeColor = (theme: ThemeColor) => {
    setThemeColorState(theme);
    applyTheme(theme);
    toast.success(`${themeNames[theme]} applied successfully`, {
      description: 'Your color theme has been updated',
      duration: 2000,
    });
  };

  return (
    <ThemeContext.Provider value={{ themeColor, setThemeColor }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
