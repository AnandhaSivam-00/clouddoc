import { Check, Shield } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Theme Test Page
 * 
 * This page demonstrates that the theme system is working correctly.
 * Use this to verify theme colors are applied properly.
 */
export function ThemeTestPage() {
  const { themeColor, setThemeColor } = useTheme();

  return (
    <div className="min-h-screen bg-[#0a0a0f] p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">
            Theme System Test Page
          </h1>
          <p className="text-gray-400 mb-6">
            Current theme: <span className="text-theme-primary font-semibold">{themeColor}</span>
          </p>
          
          {/* Theme Switcher */}
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => setThemeColor('blue')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                themeColor === 'blue'
                  ? 'bg-theme-accent text-white'
                  : 'bg-white/10 text-gray-400 hover:bg-white/20'
              }`}
            >
              Blue Theme
            </button>
            <button
              onClick={() => setThemeColor('green')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                themeColor === 'green'
                  ? 'bg-theme-accent text-white'
                  : 'bg-white/10 text-gray-400 hover:bg-white/20'
              }`}
            >
              Green Theme
            </button>
            <button
              onClick={() => setThemeColor('white')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                themeColor === 'white'
                  ? 'bg-theme-accent text-white'
                  : 'bg-white/10 text-gray-400 hover:bg-white/20'
              }`}
            >
              White Theme
            </button>
          </div>
        </div>

        {/* Dashboard-like Cards (Similar to the image) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Total Active Nodes */}
          <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-theme-primary/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-theme-primary" />
              </div>
              <p className="text-gray-400 text-sm">Total Active Nodes</p>
            </div>
            <h2 className="text-4xl font-bold text-white mb-2">1,247</h2>
            <p className="text-sm text-gray-400">
              Compared to last month: <span className="text-theme-primary">+85%</span>
            </p>
          </div>

          {/* Card 2: Security Pulse Tracker */}
          <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
            <p className="text-gray-400 text-sm mb-4">Security Pulse Tracker</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="text-2xl font-bold text-white">8,942</h3>
                <p className="text-xs text-gray-400">Malware Files</p>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">342</h3>
                <p className="text-xs text-theme-primary">+24%</p>
              </div>
            </div>
          </div>

          {/* Card 3: Security Council */}
          <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
            <p className="text-gray-400 text-sm mb-4">Security Council</p>
            <div className="flex gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-pink-500"></div>
              <div className="w-8 h-8 rounded-full bg-purple-500"></div>
              <div className="w-8 h-8 rounded-full bg-cyan-500"></div>
              <div className="w-8 h-8 rounded-full bg-theme-primary flex items-center justify-center text-white text-xs">
                +
              </div>
            </div>
            <p className="text-xs text-gray-400">
              Emily, John, Maria and 2 others have access
            </p>
          </div>
        </div>

        {/* Database Capacity (Progress Bar) */}
        <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-400">Database Capacity</p>
            <p className="text-theme-primary font-bold text-xl">68%</p>
          </div>
          <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-theme-primary rounded-full transition-all" style={{ width: '68%' }}></div>
          </div>
          <p className="text-sm text-gray-400 mt-2">
            88 GB used of 130 GB total
          </p>
        </div>

        {/* Admin Access Card (Like in the image) */}
        <div className="bg-theme-gradient rounded-2xl p-8 shadow-theme-primary">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-white font-bold text-xl">Admin Access</h3>
              <p className="text-white/80 text-sm">MASTER ADMIN KEY</p>
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-4">
            <p className="text-white/60 text-xs mb-1">ADMIN-2287-SYSX</p>
            <p className="text-white font-mono text-lg">████████████</p>
          </div>
        </div>

        {/* Security Activity Table */}
        <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white font-bold text-xl">Security Activity</h3>
            <div className="flex gap-2">
              <button className="px-4 py-2 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 transition-all">
                Search
              </button>
              <button className="px-4 py-2 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 transition-all">
                Filter
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {[
              { name: 'Security Scan Initiated', status: 'Complete' },
              { name: 'Bulk File Encryption', status: 'Complete' },
              { name: 'Unauthorized Intrusion Blocked', status: 'Complete' },
              { name: 'Log Integrity Verified', status: 'Complete' },
            ].map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:border-theme-primary/30 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-theme-primary/20 flex items-center justify-center">
                    <Check className="w-5 h-5 text-theme-primary" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{item.name}</p>
                    <p className="text-gray-400 text-sm">#31293556</p>
                  </div>
                </div>
                <span className="text-theme-primary font-medium">{item.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Buttons Demo */}
        <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
          <h3 className="text-white font-bold text-xl mb-6">Button Styles</h3>
          <div className="flex flex-wrap gap-4">
            <button className="bg-theme-primary hover:bg-theme-primary-dark text-white px-6 py-3 rounded-lg font-medium transition-all">
              Primary Button
            </button>
            <button className="bg-theme-accent hover:bg-theme-accent-dark text-white px-6 py-3 rounded-lg font-medium transition-all">
              Accent Button
            </button>
            <button className="border-2 border-theme-primary text-theme-primary hover:bg-theme-primary hover:text-white px-6 py-3 rounded-lg font-medium transition-all">
              Outline Button
            </button>
            <button className="bg-theme-primary/20 text-theme-primary hover:bg-theme-primary/30 px-6 py-3 rounded-lg font-medium transition-all">
              Subtle Button
            </button>
          </div>
        </div>

        {/* Status Badges */}
        <div className="bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
          <h3 className="text-white font-bold text-xl mb-6">Status Badges</h3>
          <div className="flex flex-wrap gap-3">
            <span className="bg-theme-primary text-white px-4 py-2 rounded-full text-sm font-medium">
              Active
            </span>
            <span className="bg-theme-primary/20 text-theme-primary border border-theme-primary px-4 py-2 rounded-full text-sm font-medium">
              Complete
            </span>
            <span className="bg-theme-gradient text-white px-4 py-2 rounded-full text-sm font-medium">
              Gradient
            </span>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6">
          <h3 className="text-blue-400 font-bold text-lg mb-3">✅ Theme System is Working!</h3>
          <p className="text-gray-300 mb-4">
            The theme system is fully functional. Switch between themes using the buttons above to see all colors change instantly.
          </p>
          <ul className="text-gray-400 space-y-2 text-sm">
            <li>• <span className="text-theme-primary">Primary colors</span> change based on theme</li>
            <li>• Progress bars use theme colors</li>
            <li>• Buttons adapt to the selected theme</li>
            <li>• Status indicators use theme colors</li>
            <li>• Gradients use theme colors</li>
          </ul>
          <p className="text-gray-400 mt-4 text-sm">
            To apply these colors to other components, replace hardcoded colors (like <code className="bg-white/10 px-2 py-1 rounded">bg-emerald-500</code>) 
            with theme classes (like <code className="bg-white/10 px-2 py-1 rounded">bg-theme-primary</code>).
          </p>
        </div>
      </div>
    </div>
  );
}
