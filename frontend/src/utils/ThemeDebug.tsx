import { useTheme } from '../contexts/ThemeContext';

/**
 * Theme Debug Component
 * 
 * Shows current theme and demonstrates that CSS variables are working.
 * Add this to any page to verify theme is changing.
 */
export function ThemeDebug() {
  const { themeColor } = useTheme();

  return (
    <div className="fixed bottom-4 right-4 bg-black/90 backdrop-blur-xl border border-white/20 rounded-xl p-4 shadow-2xl z-50">
      <div className="space-y-3">
        <div>
          <p className="text-xs text-gray-400 mb-1">Current Theme:</p>
          <p className="text-white font-bold text-lg">{themeColor.toUpperCase()}</p>
        </div>
        
        <div className="space-y-2">
          <p className="text-xs text-gray-400">Theme Colors:</p>
          
          {/* Primary Color */}
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-lg border border-white/20"
              style={{ backgroundColor: 'var(--theme-primary)' }}
            ></div>
            <span className="text-xs text-gray-300">Primary</span>
          </div>
          
          {/* Accent Color */}
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-lg border border-white/20"
              style={{ backgroundColor: 'var(--theme-accent)' }}
            ></div>
            <span className="text-xs text-gray-300">Accent</span>
          </div>
          
          {/* Secondary Color */}
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-lg border border-white/20"
              style={{ backgroundColor: 'var(--theme-secondary)' }}
            ></div>
            <span className="text-xs text-gray-300">Secondary</span>
          </div>
        </div>

        <div className="pt-2 border-t border-white/10">
          <p className="text-xs text-green-400">✓ Theme system working!</p>
        </div>
      </div>
    </div>
  );
}
