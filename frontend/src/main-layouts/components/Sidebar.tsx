import { LayoutDashboard, Users, Shield, Folder, Building2, UserCog, TrafficCone, Mail, Activity, Home, FolderGit2, ArchiveRestore } from "lucide-react";
import { ActivePage } from "../../types/navigation";
import { useAppSelector } from "../../hooks/redux-hooks";
import { captializeFirstLetter } from "../../utils/textFormattor";
import { useEffect, useState } from "react";
import { useIsMobile } from "../../components/ui/use-mobile";
import { healthStatus } from "../../features/health/healthcheckSlice";

interface SidebarProps {
  activePage: ActivePage;
  onPageChange: (page: ActivePage) => void;
}

export function Sidebar({ activePage, onPageChange }: SidebarProps) {
  // const { role } = useAuth();
  const isMobile = useIsMobile();
  const role = useAppSelector(state => state.auth.user?.role)
  const status = useAppSelector(healthStatus);
  const [currentTheme, setCurrentTheme] = useState<string>('green');
  const [currentStatus, setCurrentStatus] = useState<string | undefined>(undefined);

  useEffect(() => {
    setCurrentStatus(status);
  }, [status]);
  
  useEffect(() => {
    // Get current theme from localStorage or data attribute
    const theme = localStorage.getItem('theme-color') || document.documentElement.getAttribute('data-theme') || 'green';
    setCurrentTheme(theme);
    
    // Listen for theme changes
    const handleThemeChange = (e: CustomEvent<{ theme: string }>) => {
      setCurrentTheme(e.detail.theme);
    };
    window.addEventListener('themeChanged', handleThemeChange as EventListener);
    return () => window.removeEventListener('themeChanged', handleThemeChange as EventListener);
  }, []);
  
  // Determine tooltip colors based on theme
  const getTooltipColors = () => {
    if (currentTheme === 'white') {
      return {
        backgroundColor: '#f3f4f6',
        color: '#000000',
        borderColor: '#d1d5db'
      };
    }
    // For green and blue themes
    return {
      backgroundColor: '#1a1a2e',
      color: '#ffffff',
      borderColor: 'rgba(255, 255, 255, 0.1)'
    };
  };
  
  const tooltipColors = getTooltipColors();

  // Menu items based on user role
  const superAdminMenuItems = [
    { id: "home" as ActivePage, icon: Home, tooltip: "Home" },
    { id: "dashboard" as ActivePage, icon: LayoutDashboard, tooltip: "Dashboard" },
    { id: "admin" as ActivePage, icon: UserCog, tooltip: "Admin Management" },
    { id: "users" as ActivePage, icon: Users, tooltip: "User Management" },
    { id: "organizations" as ActivePage, icon: Building2, tooltip: "Organizations" },
    { id: "folders" as ActivePage, icon: Folder, tooltip: "Folder Management" },
    { id: "access" as ActivePage, icon: TrafficCone, tooltip: "Access Management" },
    { id: "archive" as ActivePage, icon: ArchiveRestore, tooltip: "Archive" },
    { id: "email" as ActivePage, icon: Mail, tooltip: "Email Management" },
    { id: "activity" as ActivePage, icon: Activity, tooltip: "Activity Logs" },
  ];

  const adminMenuItems = [
    { id: "home" as ActivePage, icon: Home, tooltip: "Home" },
    { id: "dashboard" as ActivePage, icon: LayoutDashboard, tooltip: "Dashboard" },
    { id: "users" as ActivePage, icon: Users, tooltip: "User Management" },
    { id: "folders" as ActivePage, icon: Folder, tooltip: "Folder Management" },
    { id: "shared" as ActivePage, icon: FolderGit2, tooltip: "Shared with Me" },
    { id: "access" as ActivePage, icon: TrafficCone, tooltip: "Access Management" },
    { id: "archive" as ActivePage, icon: ArchiveRestore, tooltip: "Archive" },
  ];

  const userMenuItems = [
    { id: "home" as ActivePage, icon: Home, tooltip: "Home" },
    { id: "dashboard" as ActivePage, icon: LayoutDashboard, tooltip: "Dashboard" },
    { id: "folders" as ActivePage, icon: Folder, tooltip: "Folder Management" },
    { id: "shared" as ActivePage, icon: FolderGit2, tooltip: "Shared with Me" },
    { id: "access" as ActivePage, icon: TrafficCone, tooltip: "Access Management" },
    { id: "archive" as ActivePage, icon: ArchiveRestore, tooltip: "Archive" },
  ];
  const menuItems = role === 'super-admin' ? superAdminMenuItems : 
                    role === 'admin' ? adminMenuItems : 
                    userMenuItems;

  console.log('System Health Status:', status)

  return (
    <aside className={`fixed ${isMobile ? 'bottom-0 left-0 right-0 h-20 rounded-t-3xl' : 'left-6 top-24 h-[calc(100vh-120px)] w-16 rounded-3xl'} backdrop-blur-xl border border-white/10 flex ${isMobile ? 'flex-row justify-around' : 'flex-col items-center'} py-2 z-40 px-2 sm:px-4`} 
      style={{ 
        backgroundColor: 'var(--theme-bg-card)',
        boxShadow: 'var(--theme-card-shadow)'
      }}>
      {/* Main Menu */}
      <div className={`${isMobile ? 'flex gap-1 sm:gap-2 flex-1 justify-around' : 'space-y-1 mb-6'}`}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <div key={item.id} className="relative group">
              <button
                onClick={() => {
                  onPageChange(item.id)
                }}
                className={`${isMobile ? 'w-10 h-10 sm:w-12 sm:h-12' : 'w-12 h-12'} rounded-2xl flex items-center justify-center transition-all relative cursor-pointer ${
                  isActive
                    ? "text-white"
                    : "hover:text-white hover:bg-white/10"
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: `0 0 20px rgba(var(--theme-primary-rgb), 0.4), 0 0 40px rgba(var(--theme-primary-rgb), 0.2)`,
                        color: '#ffffff'
                      }
                    : {
                        color: 'var(--theme-text-secondary)'
                      }
                }
              >
                <Icon className="w-5 h-5" />
              </button>
              {/* Tooltip */}
              <div 
                className={`sidebar-tooltip absolute ${isMobile ? 'hidden' : 'left-16 top-1/2 -translate-y-1/2 ml-2'} px-3 py-1.5 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity border shadow-xl z-50 ${currentTheme === 'white' ? 'tooltip-white' : 'tooltip-dark'}`}
                style={{
                  backgroundColor: tooltipColors.backgroundColor,
                  color: tooltipColors.color,
                  borderColor: tooltipColors.borderColor,
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)'
                }}
              >
                <span style={{ color: tooltipColors.color }}>{item.tooltip}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Health Check / Security Score Indicator */}
      <div className={`${isMobile ? '' : 'mt-auto'}`}>
        <div className="relative group">
          <button
            onClick={() => onPageChange('health')}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all relative ${
              activePage === 'health'
                ? "text-white"
                : (currentStatus === 'healthy' ? "text-green-400 border border-green-400 bg-green-500/15 hover:text-white hover:bg-emerald-500/10" : (
                    currentStatus === 'degraded' ? "text-yellow-400 border border-yellow-400 bg-yellow-500/15 hover:text-white hover:bg-yellow-500/10" : (
                      currentStatus === 'unhealthy' ? "text-red-400 border border-red-400 bg-red-500/15 hover:text-white hover:bg-red-500/10" : "hover:text-white hover:bg-white/10"
                    )
                ))
            }`}
          >
            <Shield className="w-5 h-5" />
            {activePage !== 'health' && (
              <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${currentStatus === 'healthy' ? "bg-green-400" : (
                    currentStatus === 'degraded' ? "bg-yellow-400" : (
                      currentStatus === 'unhealthy' ? "bg-red-400" : "bg-white/10"
                    )
                )}`} style={{ borderColor: 'var(--theme-bg-card)' }}></div>
            )}
          </button>
          {/* Tooltip */}
          <div 
            className={`sidebar-tooltip absolute ${isMobile ? 'hidden' : 'left-16 top-1/2 -translate-y-1/2 ml-2'} px-3 py-2 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity border shadow-xl z-50 ${currentTheme === 'white' ? 'tooltip-white' : 'tooltip-dark'}`}
            style={{
              backgroundColor: tooltipColors.backgroundColor,
              color: tooltipColors.color,
              borderColor: tooltipColors.borderColor,
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)'
            }}
          >
            <p className="text-xs mb-1" style={{ color: currentTheme === 'white' ? '#4b5563' : '#9ca3af' }}>
              <span style={{ color: currentTheme === 'white' ? '#4b5563' : '#9ca3af' }}>System Health</span>
            </p>
            <p className={`${currentStatus === 'healthy' ? 'text-green-400' : (currentStatus === 'degraded' ? 'text-yellow-400' : (
                currentStatus === 'unhealthy' ? 'text-red-400' : 'text-gray-400'
              ))}`}>{captializeFirstLetter(currentStatus!)}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}