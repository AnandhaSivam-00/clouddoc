import { useState, useEffect, Activity } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, LogOut, Settings, Building2, ChevronDown, Menu, Home, LayoutDashboard, UserCog, Users, Folder, FolderGit2, TrafficCone, Mail, Activity as ActivityIcon, User, ArchiveRestore } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { Button } from "../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { Sheet, SheetContent, SheetTrigger } from "../../components/ui/sheet";
import { useIsMobile } from "../../components/ui/use-mobile";

import { useAppDispatch, useAppSelector } from "../../hooks/redux-hooks";

import { authUser, logoutUser, selectOrgName } from "../../features/auth/authSlice";
import { erasePermissionsFlowPersist } from "../../features/permissions/permissionsSlice";
import { clearNotifications, socketNotifications } from "../../features/notify/notifySlice";

import { NotificationsLayout } from "./notifications";

import { getInitials } from "../../utils/textFormattor";

import BrandLogo from '../../assets/image.png'


interface HeaderProps {
  activePage?: string;
  onPageChange?: (page: any) => void;
}

export function Header({ activePage = "dashboard", onPageChange }: HeaderProps) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()

  const currentUser = useAppSelector(authUser);
  const newNotifications = useAppSelector(socketNotifications);
  const currentOrgName = useAppSelector(selectOrgName);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isMobile = useIsMobile();

  // Track session time
  const [sessionDuration, setSessionDuration] = useState('0m');

  // Update session duration every minute
  useEffect(() => {
    const sessionTime = sessionStorage.getItem('sessionTime');

    if (!sessionTime) {
      sessionStorage.setItem('sessionTime', new Date().toISOString());
    }

    const updateDuration = () => {
      const loginTime = new Date(sessionStorage.getItem('sessionTime') || '')
      if (loginTime) {
        const start = loginTime;
        const now = new Date();
        const diffMs = now.getTime() - start.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const hours = Math.floor(diffMins / 60);
        const mins = diffMins % 60;

        if (hours > 0) {
          setSessionDuration(`${hours}h ${mins}m`);
        }
        else {
          setSessionDuration(`${mins}m`);
        }
      }
    };

    updateDuration();
    const interval = setInterval(updateDuration, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Format last login time
  const formatLastLogin = (isoString: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else if (diffMins < 1440) {
      const hours = Math.floor(diffMins / 60);
      return `${hours}h ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
  };


  const handleLogout = async () => {

    const logout = await dispatch(logoutUser())

    if (logoutUser.fulfilled.match(logout)) {
      // Save theme before clearing
      const savedTheme = localStorage.getItem('theme-color');

      // Removing the persisted store
      localStorage.clear();
      sessionStorage.clear();

      // Restore theme after clearing
      if (savedTheme) {
        localStorage.setItem('theme-color', savedTheme);
      }

      erasePermissionsFlowPersist();
      clearNotifications();
      navigate("/")

    }
    if (logoutUser.rejected.match(logout)) {
      alert("logout failed")
    }

  }

  if (!currentUser) {
    return (
      <header className="sticky top-0 z-50 px-4 py-4" style={{ background: `var(--theme-bg-page)` }}>
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 rounded-xl animate-pulse bg-white/10" />
          <div className="w-24 h-4 rounded animate-pulse bg-white/10" />
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 px-4 py-4" style={{ background: `var(--theme-bg-page)` }}>
      <div className="flex items-center justify-between">
        {/* Mobile Menu Button */}
        {isMobile && (
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="md:hidden rounded-full hover:bg-white/10 text-white w-10 h-10"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-[#0a0a0f]/95 backdrop-blur-xl border-white/10 w-80 overflow-y-scroll light-scrollbar">
              <div className="flex flex-col h-full">
                {/* Header in mobile menu */}
                <div className="flex items-center gap-3 mb-8 pt-6 px-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg">
                    <img src={BrandLogo} alt="logo" className="w-8 h-8" />
                  </div>
                  <div>
                    <h1 className="text-white tracking-tight text-lg font-bold">
                      {currentUser?.role === 'super-admin' ? 'Super Admin' : currentUser?.role === 'admin' ? 'Admin' : 'User'}
                    </h1>
                    <p className="text-gray-400 text-sm">Management Portal</p>
                  </div>
                </div>

                {/* Mobile Navigation */}
                <nav className="flex-1 space-y-3">
                  {/* Home - shown for all roles */}
                  <button
                    onClick={() => {
                      onPageChange?.('home');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'home'
                      ? 'text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    style={activePage === 'home' ? {
                      backgroundColor: 'var(--theme-accent)',
                      boxShadow: '0 4px 15px -3px var(--theme-accent)'
                    } : undefined}
                  >
                    <Home />
                    <span className="font-medium">Home</span>
                  </button>

                  {/* Dashboard - shown for all roles */}
                  <button
                    onClick={() => {
                      onPageChange?.('dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'dashboard'
                      ? 'text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    style={activePage === 'dashboard' ? {
                      backgroundColor: 'var(--theme-accent)',
                      boxShadow: '0 4px 15px -3px var(--theme-accent)'
                    } : undefined}
                  >
                    <LayoutDashboard />
                    <span className="font-medium">Dashboard</span>
                  </button>

                  {/* Super Admin - Admin Management */}
                  {currentUser?.role === 'super-admin' && (
                    <button
                      onClick={() => {
                        onPageChange?.('admin');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'admin'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'admin' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <UserCog />
                      <span className="font-medium">Admin Management</span>
                    </button>
                  )}

                  {/* Super Admin & Admin - User Management */}
                  {(currentUser?.role === 'super-admin' || currentUser?.role === 'admin') && (
                    <button
                      onClick={() => {
                        onPageChange?.('users');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'users'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'users' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <Users />
                      <span className="font-medium">Users</span>
                    </button>
                  )}

                  {/* Super Admin - Organizations */}
                  {currentUser?.role === 'super-admin' && (
                    <button
                      onClick={() => {
                        onPageChange?.('organizations');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'organizations'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'organizations' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <Building2 />
                      <span className="font-medium">Organizations</span>
                    </button>
                  )}

                  {/* All roles - Folder Management */}
                  <button
                    onClick={() => {
                      onPageChange?.('folders');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'folders' || activePage === 'files'
                      ? 'text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    style={activePage === 'folders' || activePage === 'files' ? {
                      backgroundColor: 'var(--theme-accent)',
                      boxShadow: '0 4px 15px -3px var(--theme-accent)'
                    } : undefined}
                  >
                    <Folder />
                    <span className="font-medium">Folders</span>
                  </button>

                  {/* All roles - Shared With Me */}
                  {currentUser?.role !== 'super-admin' && (
                    <button
                      onClick={() => {
                        onPageChange?.('shared');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'shared'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'shared' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <FolderGit2 />
                      <span className="font-medium">Shared With Me</span>
                    </button>)}

                  {/* All roles - Access Management */}
                  <button
                    onClick={() => {
                      onPageChange?.('access');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'access'
                      ? 'text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    style={activePage === 'access' ? {
                      backgroundColor: 'var(--theme-accent)',
                      boxShadow: '0 4px 15px -3px var(--theme-accent)'
                    } : undefined}
                  >
                    <TrafficCone />
                    <span className="font-medium">Access</span>
                  </button>

                  <button
                    onClick={() => {
                      onPageChange?.('archive');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'archive'
                      ? 'text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    style={activePage === 'archive' ? {
                      backgroundColor: 'var(--theme-accent)',
                      boxShadow: '0 4px 15px -3px var(--theme-accent)'
                    } : undefined}
                  >
                    <ArchiveRestore />
                    <span className="font-medium">Archive</span>
                  </button>

                  {/* Super Admin - Email Management */}
                  {currentUser?.role === 'super-admin' && (
                    <button
                      onClick={() => {
                        onPageChange?.('email');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'email'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'email' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <Mail />
                      <span className="font-medium">Email Management</span>
                    </button>
                  )}

                  {/* Super Admin - Activity */}
                  {currentUser?.role === "super-admin" && (
                    <button
                      onClick={() => {
                        onPageChange?.('activity');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'activity'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'activity' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <ActivityIcon />
                      <span className="font-medium">Activity</span>
                    </button>
                  )}

                  {/* Super Admin - Health Check */}
                  {currentUser?.role === "super-admin" && (
                    <button
                      onClick={() => {
                        onPageChange?.('health');
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'health'
                        ? 'text-white shadow-lg'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      style={activePage === 'health' ? {
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 15px -3px var(--theme-accent)'
                      } : undefined}
                    >
                      <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-current"></div>
                      </div>
                      <span className="font-medium">Health Check</span>
                    </button>
                  )}

                  {/* All roles - Profile */}
                  <button
                    onClick={() => {
                      onPageChange?.('profile');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all text-left ${activePage === 'profile'
                      ? 'text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    style={activePage === 'profile' ? {
                      backgroundColor: 'var(--theme-accent)',
                      boxShadow: '0 4px 15px -3px var(--theme-accent)'
                    } : undefined}
                  >
                    <User />
                    <span className="font-medium">Profile</span>
                  </button>
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        )}

        {/* Logo - Desktop */}
        {!isMobile && (
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--theme-accent)',
                boxShadow: '0 10px 40px -10px var(--theme-accent)'
              }}
            >
              <span className="text-white font-bold text-lg">{currentUser?.firstName.charAt(0)}</span>
            </div>
            <div>
              <h1 className="text-white tracking-tight font-semibold">{currentUser?.firstName}</h1>
              <p className="text-gray-400 text-xs">
                {currentUser?.role === 'super-admin' ? 'Super Administrator' : currentUser?.role === 'admin' ? 'Administrator' : 'User'}
              </p>
            </div>
          </div>
        )}

        {/* Mobile Logo/Title */}
        {isMobile && (
          <div className=" ml-2">
            <div className={`flex items-center ${isMobile ? "flex-col gap-1" : "flex-row gap-2"}`}>
              <h1 className="text-white text-sm font-semibold">{currentUser?.title + ' ' + currentUser?.firstName + ' ' + currentUser?.lastName}</h1>
              <p className="text-gray-400 text-xs">
                {currentUser?.role === 'super-admin' ? 'Super Admin' : currentUser?.role === 'admin' ? 'Admin' : 'User'}
              </p>
            </div>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Session Info - Desktop Only */}
          {!isMobile && (
            <div className="mr-4 text-right">
              <div className="text-xs text-gray-400">Last login: {currentUser?.lastLoginAt ? formatLastLogin(currentUser.lastLoginAt.toString()) : '-'}</div>
              <div className="text-xs text-gray-400">Session: {sessionDuration}</div>
            </div>
          )}

          <NotificationsLayout open={showNotifications} onOpenChange={setShowNotifications}>
            <Button
              size="icon"
              variant="ghost"
              className={`rounded-full relative w-10 h-10 transition-all cursor-pointer ${showNotifications
                ? 'text-white'
                : 'hover:bg-white/10 text-gray-400 hover:text-white'
                }`}
              style={showNotifications ? { backgroundColor: 'var(--theme-accent)' } : undefined}
            >
              <Bell className="w-5 h-5" />
              <Activity mode={newNotifications.length > 0 ? 'visible' : 'hidden'}>
                <span className="absolute top-0 right-0 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500/30"></span>
                </span>
              </Activity>
            </Button>
          </NotificationsLayout>

          {/* Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 hover:bg-white/10 rounded-full pr-3 transition-all cursor-pointer">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold"
                  style={{
                    backgroundColor: 'var(--theme-accent)',
                    boxShadow: '0 4px 10px -2px var(--theme-accent)',
                    color: '#ffffff'
                  }}
                >
                  <span style={{ color: '#ffffff' }}>{getInitials(currentUser?.firstName!)}</span>
                </div>
                {!isMobile && <ChevronDown className="w-4 h-4 text-gray-400" />}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#1a1a2e] border-white/10 w-64 mr-4" align="end" style={{ backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)' }}>
              <DropdownMenuItem
                className="hover:bg-white/10 cursor-pointer px-3 py-2"
                style={{ color: 'var(--theme-text-primary)' }}
                onClick={() => {
                  onPageChange?.(`${currentUser?.firstName}`)
                }}
              >
                {/* User Info */}
                <div style={{ borderColor: 'var(--theme-border-secondary)' }}>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center font-bold"
                      style={{
                        backgroundColor: 'var(--theme-accent)',
                        boxShadow: '0 4px 10px -2px var(--theme-accent)',
                        color: '#ffffff'
                      }}
                    >
                      <span style={{ color: '#ffffff' }}>{getInitials(currentUser?.firstName!)}</span>
                    </div>
                    <div>
                      <p className="font-medium" style={{ color: 'var(--theme-text-primary)' }}>{currentUser?.firstName}</p>
                      {currentOrgName && (
                        <p className="text-xs flex items-center gap-1 mt-2" style={{ color: 'var(--theme-text-secondary)' }}>
                          <Building2 className="w-3 h-3" />
                          {currentOrgName}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-white/10" style={{ backgroundColor: 'var(--theme-border-secondary)' }} />

              {/* Menu Items */}
              <DropdownMenuItem
                className="hover:bg-white/10 cursor-pointer px-3 py-2"
                style={{ color: 'var(--theme-text-primary)' }}
                onClick={() => {
                  onPageChange?.(`${currentUser?.firstName}/settings`)
                }}
              >
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-white/10" style={{ backgroundColor: 'var(--theme-border-secondary)' }} />

              <DropdownMenuItem
                className="text-red-400 hover:bg-red-500/10 cursor-pointer px-3 py-2"
                onClick={() => setShowLogoutModal(true)}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <Dialog open={showLogoutModal} onOpenChange={setShowLogoutModal}>
        <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: '#FF7619',
                  boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                }}
              >
                <LogOut className="w-5 h-5 text-white" />
              </div>
              Confirm Logout
            </DialogTitle>
            <DialogDescription className="text-gray-400 mt-2">
              Are you sure you want to logout from your account?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex w-[80%] gap-3 mt-6 mx-auto">
            <Button
              variant="outline"
              onClick={() => setShowLogoutModal(false)}
              className="flex-1 border-white/10 text-gray-400 hover:bg-white/10 bg-white/5 hover:text-white h-11 rounded-xl"
            >
              Cancel
            </Button>

            <Button
              onClick={async () => {
                setShowLogoutModal(false);
                await handleLogout();
              }}
              className="flex-1 h-11 rounded-xl font-semibold text-white"
              style={{
                backgroundColor: 'var(--theme-accent)',
                boxShadow: '0 10px 15px -3px var(--theme-accent)',
              }}
            >
              Logout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


    </header>
  );
}