import { THEMES } from '../styles/theme';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Theme Demo Component
 * 
 * This component demonstrates the centralized theme system.
 * All colors are managed in: frontend/src/styles/theme.ts
 */
export function ThemeDemo() {
  const { themeColor } = useTheme();
  const currentTheme = THEMES[themeColor];

  return (
    <div className="min-h-screen p-8 space-y-8" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">
          Centralized Theme System
        </h1>
        <p className="text-gray-400 mb-4">
          All colors are managed in: <code className="bg-white/10 px-2 py-1 rounded" style={{ color: 'var(--theme-primary)' }}>frontend/src/styles/theme.ts</code>
        </p>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg" style={{ 
          backgroundColor: `rgba(${currentTheme.primary.rgb}, 0.1)`,
          border: `1px solid rgba(${currentTheme.primary.rgb}, 0.3)`
        }}>
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: currentTheme.primary.main }}></div>
          <span className="font-semibold" style={{ color: currentTheme.primary.main }}>
            Current Theme: {currentTheme.name} ({currentTheme.primary.main})
          </span>
        </div>
      </div>

      {/* Color Palette */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Color Palette</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl p-4 text-center" style={{ 
            backgroundColor: currentTheme.background.card,
            border: `1px solid ${currentTheme.border.primary}`
          }}>
            <div className="w-full h-20 rounded-lg mb-3" style={{ backgroundColor: currentTheme.primary.main }}></div>
            <p className="text-white text-sm font-medium">Primary</p>
            <p className="text-gray-400 text-xs">{currentTheme.primary.main}</p>
          </div>
          <div className="rounded-xl p-4 text-center" style={{ 
            backgroundColor: currentTheme.background.card,
            border: `1px solid ${currentTheme.border.primary}`
          }}>
            <div className="w-full h-20 rounded-lg mb-3" style={{ backgroundColor: currentTheme.primary.light }}></div>
            <p className="text-white text-sm font-medium">Primary Light</p>
            <p className="text-gray-400 text-xs">{currentTheme.primary.light}</p>
          </div>
          <div className="rounded-xl p-4 text-center" style={{ 
            backgroundColor: currentTheme.background.card,
            border: `1px solid ${currentTheme.border.primary}`
          }}>
            <div className="w-full h-20 rounded-lg mb-3" style={{ backgroundColor: currentTheme.primary.dark }}></div>
            <p className="text-white text-sm font-medium">Primary Dark</p>
            <p className="text-gray-400 text-xs">{currentTheme.primary.dark}</p>
          </div>
          <div className="rounded-xl p-4 text-center" style={{ 
            backgroundColor: currentTheme.background.card,
            border: `1px solid ${currentTheme.border.primary}`
          }}>
            <div className="w-full h-20 rounded-lg mb-3" style={{ 
              background: `linear-gradient(to right, ${currentTheme.gradient.from}, ${currentTheme.gradient.to})`
            }}></div>
            <p className="text-white text-sm font-medium">Gradient</p>
            <p className="text-gray-400 text-xs">from → to</p>
          </div>
        </div>
      </section>

      {/* Buttons */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Buttons</h2>
        <div className="flex gap-4 flex-wrap">
          <button 
            className="text-white px-6 py-3 rounded-lg transition-colors font-medium"
            style={{ backgroundColor: currentTheme.primary.main }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = currentTheme.primary.dark}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = currentTheme.primary.main}
          >
            Primary Button
          </button>
          <button 
            className="px-6 py-3 rounded-lg transition-colors font-medium"
            style={{ 
              backgroundColor: `rgba(${currentTheme.primary.rgb}, 0.2)`,
              color: currentTheme.primary.main,
              border: `1px solid rgba(${currentTheme.primary.rgb}, 0.3)`
            }}
          >
            Secondary Button
          </button>
          <button 
            className="px-6 py-3 rounded-lg transition-colors font-medium"
            style={{ 
              border: `2px solid ${currentTheme.primary.main}`,
              color: currentTheme.primary.main,
              backgroundColor: 'transparent'
            }}
          >
            Outline Button
          </button>
          <button 
            className="text-white px-6 py-3 rounded-lg transition-colors font-medium"
            style={{ 
              background: `linear-gradient(to right, ${currentTheme.gradient.from}, ${currentTheme.gradient.to})`
            }}
          >
            Gradient Button
          </button>
        </div>
      </section>

      {/* Cards */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Cards</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div 
            className="p-6 rounded-xl shadow-lg"
            style={{ 
              background: `linear-gradient(to bottom right, ${currentTheme.gradient.from}, ${currentTheme.gradient.to})`
            }}
          >
            <h3 className="text-white font-semibold mb-2">Gradient Card</h3>
            <p className="text-white/80 text-sm">Using theme gradient colors</p>
          </div>
          
          <div 
            className="p-6 rounded-xl"
            style={{ 
              backgroundColor: currentTheme.background.card,
              border: `2px solid ${currentTheme.primary.main}`
            }}
          >
            <h3 className="text-white font-semibold mb-2">Bordered Card</h3>
            <p className="text-gray-400 text-sm">With primary border</p>
          </div>
          
          <div 
            className="p-6 rounded-xl"
            style={{ 
              backgroundColor: `rgba(${currentTheme.primary.rgb}, 0.1)`,
              border: `1px solid rgba(${currentTheme.primary.rgb}, 0.3)`
            }}
          >
            <h3 className="font-semibold mb-2" style={{ color: currentTheme.primary.main }}>Subtle Card</h3>
            <p className="text-gray-400 text-sm">With theme tint</p>
          </div>
        </div>
      </section>

      {/* Instructions */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">How to Change Themes</h2>
        <div 
          className="rounded-xl p-6"
          style={{ 
            backgroundColor: currentTheme.background.card,
            border: `1px solid ${currentTheme.border.primary}`
          }}
        >
          <ol className="space-y-3 text-gray-400">
            <li className="flex items-start gap-3">
              <span 
                className="text-white w-6 h-6 rounded-full flex items-center justify-center text-sm shrink-0"
                style={{ backgroundColor: currentTheme.primary.main }}
              >1</span>
              <span>Go to <strong className="text-white">Settings → Appearance</strong> tab</span>
            </li>
            <li className="flex items-start gap-3">
              <span 
                className="text-white w-6 h-6 rounded-full flex items-center justify-center text-sm shrink-0"
                style={{ backgroundColor: currentTheme.primary.main }}
              >2</span>
              <span>Click on your preferred color theme (Blue, Green, or White)</span>
            </li>
            <li className="flex items-start gap-3">
              <span 
                className="text-white w-6 h-6 rounded-full flex items-center justify-center text-sm shrink-0"
                style={{ backgroundColor: currentTheme.primary.main }}
              >3</span>
              <span>The theme will apply instantly across the entire website! 🎉</span>
            </li>
            <li className="flex items-start gap-3">
              <span 
                className="text-white w-6 h-6 rounded-full flex items-center justify-center text-sm shrink-0"
                style={{ backgroundColor: currentTheme.primary.main }}
              >4</span>
              <span>To customize colors, edit <code className="bg-white/10 px-2 py-1 rounded" style={{ color: currentTheme.primary.main }}>frontend/src/styles/theme.ts</code></span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
