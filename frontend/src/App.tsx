import { JSX, useEffect, lazy, Suspense, useState } from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PersistGate } from "redux-persist/integration/react";
import { ThemeProvider } from "next-themes";

import { Toaster } from "./components/ui/sonner";

import { useAppDispatch, useAppSelector } from "./hooks/redux-hooks";
import { persistor, store } from "./store";

import { pushNotificationManager } from "./services/pushNotificationManager";
import { socketService } from "./services/socket";
import { ThemeProvider as ColorThemeProvider } from "./contexts/ThemeContext";

import {
  authLoading,
  authUser,
  checkMe,
  selectIsTwoFactorRequired
} from "./features/auth/authSlice";
import { checkSystemHealth } from "./features/health/healthcheckApi";
import { addNotification } from "./features/notify/notifySlice";

// Components
import { TwoFactorAuth } from "./pages/login-page/TwoFactorAuth";
import { Login } from "./pages/login-page/Login";
import SharedPolicyFilesViewPage from "./pages/share-policy-management/SharedPolicyFilesViewPage"
import { SharedWithMe } from "./pages/shared-with-me/components/SharedWithMe";
import ComponentLoadingAnimation from "./components/ComponentLoadingAnimation";
import { UploadProgressWidget } from "./features/upload-manager/UploadProgressWidget";
import NotFound from "./pages/error-page/NotFound";

// Pages
const FolderManagement = lazy(() => import("./pages/folder-management").then(m => ({ default: m.FolderManagement })));
const AdminModule = lazy(() => import("./pages/admin-management").then(m => ({ default: m.AdminModule })));
const CompleteUserManagement = lazy(() => import("./pages/user-management").then(m => ({ default: m.CompleteUserManagement })));
const OrganizationsPage = lazy(() => import("./pages/organisation-management").then(m => ({ default: m.OrganizationsPage })));
const ActivityPage = lazy(() => import("./pages/activitylogs-management").then(m => ({ default: m.ActivityPage })));
const SettingsPage = lazy(() => import("./pages/profile/views/Settings"));
const ProfilePage = lazy(() => import("./pages/profile/views/Profile"));
const FileViewPage = lazy(() => import("./components/FileViewPage"));
const SharedFileViewPage = lazy(() => import("./components/SharedFileViewPage"));
const HealthCheckPage = lazy(() => import("./pages/health-check"));
const HomePage = lazy(() => import("./pages/home-page").then(m => ({ default: m.HomePage })));
const ResourceAccessDetails = lazy(() => import("./pages/access-management/views/ResourcePermissionsDetails").then(m => ({ default: m.ResourcePermissionsDetails })));
const ResourceAccess = lazy(() => import("./pages/access-management/views/ResourceList").then(m => ({ default: m.ResourceList })));
const PermissionsFlow = lazy(() => import("./pages/access-management/views/permissions-flow/PermissionsFlow").then(m => ({ default: m.PermissionsFlow })));
const MailPage = lazy(() => import("./pages/email-management"));
const PasswordResetPage = lazy(() => import("./pages/password-reset").then(m => ({ default: m.PasswordResetPage })));
const WelcomePage = lazy(() => import("./pages/welcome-page"));
const Archive = lazy(() => import("./pages/archive/Archive").then(m => ({ default: m.Archive })));

// Layouts
const SuperAdminMainLayout = lazy(() => import("./main-layouts/SuperAdminMainLayout"));
const AdminMainLayout = lazy(() => import("./main-layouts/AdminMainLayout"));
const UserMainLayout = lazy(() => import("./main-layouts/UserMainLayout"));
const AccessManagementLayout = lazy(() => import("./pages/access-management").then(m => ({ default: m.AccessManagementLayout })));
const ProfileLayout = lazy(() => import("./pages/profile").then(m => ({ default: m.ProfileLayout })));
  
// Dashboards
const SuperAdminDashboard = lazy(() => import("./dashboards/SuperAdminDashboard"));
const AdminDashboard = lazy(() => import("./dashboards/AdminDashboard").then(m => ({ default: m.AdminDashboard })));
const UserDashboard = lazy(() => import("./dashboards/UserDashboard").then(m => ({ default: m.UserDashboard })));

// Loading component
const LoadingFallback = () => (
  <ComponentLoadingAnimation 
    folderSize={80}
    iconSize={32}
    displayFooter={true} 
  />
);

// ================================================================
// 1. Protected Route Wrapper
// ================================================================
type UserTypes = "super-admin" | "admin" | "user" | ""
interface ProtectedRouteProps {
  children: JSX.Element;
  allowedRoles: UserTypes[]
}

const ProtectedRoute = ({ allowedRoles, children }: ProtectedRouteProps) => {
  const user = useAppSelector(authUser);
  const loading = useAppSelector(authLoading);
  const location = useLocation()

  // Show loading state while checking authentication
  // if(loading) {
  //   return <LoadingFallback />;
  // }

  // If no user, redirect to login
  if (!user) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location }}
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace state={{ from: location }} /> // We need to change this route
  }

  // User is authenticated, show protected content
  return <>{children}</>;
};

// ================================================================
// 2. Two-Factor Auth Wrapper
// ================================================================
const TwoFactorAuthWrapper = () => {
  const location = useLocation();
  const isTwoFactorRequired = useAppSelector(selectIsTwoFactorRequired);
  const user = useAppSelector(authUser);
  const loading = useAppSelector(authLoading);

  if (location.pathname !== "/two-factor") {
    return null;
  }

  if (loading) return null;

  // If already fully logged in, go to dashboard
  if (user && !isTwoFactorRequired) {
    if (user.role === "super-admin") {
      const redirectTo = location.state?.from || "/super-admin";
      return <Navigate to={redirectTo} />;
    }

    if (user.role === "admin") {
      const redirectTo = location.state?.from || "/admin";
      return <Navigate to={redirectTo} />
    }
  }

  // If 2FA not required, go back to login
  if (!isTwoFactorRequired) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  // Show 2FA component
  return <TwoFactorAuth />;
};

// ================================================================
// 3. Main Routes Component
// ================================================================
function AppRoutes() {
  const dispatch = useAppDispatch();
  const loading = useAppSelector(authLoading);
  const user = useAppSelector(authUser);

  // Check authentication status on app load
  useEffect(() => {
    dispatch(checkMe());
    // dispatch(initializeOrganisationFromStorage());
  }, [dispatch]);

  // When an app starts load the health api with some delay
  useEffect(() => {
    const delayRequest = setTimeout(async () => {
      try {
        await dispatch(checkSystemHealth({}) as any);
      } catch (err) {
        // Health check failed silently - non-critical
      }
    }, 2000);

    return () => clearTimeout(delayRequest);
  }, [dispatch]);

  // Handle Socket Connection
  useEffect(() => {
    const requestNotificationPermission = async () => {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    };
    
    // Requesting the notification permission
    requestNotificationPermission();
    
    if (user) {
      socketService.connect();
    } else {
      socketService.disconnect();
    }
  }, [user]);

  // Handle push notifications
  useEffect(() => {
    let isMounted = true;
    
    const initializePushNotifications = async () => {
      // Wait a bit for user authentication to complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if component is still mounted
      if (!isMounted) return;

      const isInitialized = await pushNotificationManager.initialize();

      if(isInitialized && isMounted) {
        const subscribed = await pushNotificationManager.subscribe();
        console.log('Push notification subscription status:', subscribed);
      }
    }

    const handleNotificationState = (event: MessageEvent) => {
      if(event.data?.type === 'notification-received') {
        dispatch(addNotification(event.data.data));
        console.log(event.data.data)
      }
    }

    if(user) {
      initializePushNotifications();
    }

    // Listen for the service worker message
    if('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleNotificationState);
    }

    return () => {
      isMounted = false;
      if('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleNotificationState);
      }
    }
  }, [user, dispatch]);

  // Initial loading screen
  if (loading && !user) {
    return (
      <ComponentLoadingAnimation />
    );
  }


  type PublicRouteProps = {
    children: React.ReactNode
  }


  const PublicRoute = ({ children }: PublicRouteProps) => {
    const location = useLocation();

    // Not logged in → show login
    if (!user) {
      return <>{children}</>;
    }

    // 🔥 Redirect to originally requested page
    const from = location.state?.from;

    if (from) {
      return (<Navigate
        to={`${from.pathname}${from.search}`} replace

      />)

    }
    if (user.role === "super-admin") {
      return <Navigate to={"/super-admin"} />
    }
    else if (user.role === "admin") {
      return <Navigate to={"/admin"} />
    }
    else if (user.role === "user") {
      return <Navigate to={"/user"} />
    }

    return <>{children}</>;
  };



  return (

    <Routes>
      {/* ============ PUBLIC ROUTES ============ */}

      {/* Login Page */}

      <Route
        path="/"
        element={<PublicRoute>
          <Login />
        </PublicRoute>}
      />

      {/* Two-Factor Authentication */}
      <Route
        path="/two-factor"
        element={<TwoFactorAuthWrapper />}
      />

      {/* Welcome Page */}
      <Route
        path="/welcome"
        element={
          <ProtectedRoute allowedRoles={["super-admin", "admin", "user"]}>
            {/* <Suspense fallback={<LoadingFallback />}> */}
              <WelcomePage />
            {/* </Suspense> */}
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFound />} />

      {/* ============ PROTECTED ROUTES ============ */}

      <Route
        path="/super-admin"
        element={
          <ProtectedRoute allowedRoles={["super-admin"]}>
            {/* <Suspense fallback={<LoadingFallback />}> */}
              <SuperAdminMainLayout />
            {/* </Suspense> */}
          </ProtectedRoute>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="dashboard" element={<SuperAdminDashboard />} />
        <Route path="admin" element={<AdminModule />} />
        <Route path="users" element={<CompleteUserManagement />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="folders">
            <Route index element={<FolderManagement />} />
            <Route path=":folderId" element={<FolderManagement />} />
        </Route>

        <Route path="access" element={<AccessManagementLayout />} >
          <Route index element={<ResourceAccess />} />
          <Route path=":resourceId/details" element={<ResourceAccessDetails />} />
          <Route path="permissions-flow" element={<PermissionsFlow />} />
        </Route>

        <Route path="activity" element={<ActivityPage />} />
        <Route path=":userName" element={<ProfileLayout />} >
          <Route index element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="health" element={<HealthCheckPage />} />
        <Route path="email" element={<MailPage />} />
        <Route path="archive" element={<Archive />} />
      </Route>

      <Route path="/file-view/:fileId" element={<FileViewPage />} />
      <Route path="file/policy/shared/:fileId/:randomBytes" element={<SharedPolicyFilesViewPage/>}/>

      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={["admin"]}>
          <Suspense fallback={<LoadingFallback />}>
            <AdminMainLayout />
          </Suspense>
        </ProtectedRoute>
      }>
        <Route index element={<HomePage />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<CompleteUserManagement />} />
        <Route path="folders">
            <Route index element={<FolderManagement />} />
            <Route path=":folderId" element={<FolderManagement />} />
        </Route>
        <Route path="shared">
           <Route index element={<SharedWithMe />} />
           <Route path=":folderId" element={<SharedWithMe />} />
        </Route>
        <Route path="access" element={<AccessManagementLayout />} >
          <Route index element={<ResourceAccess />} />
          <Route path=":resourceId/details" element={<ResourceAccessDetails />} />
          <Route path="permissions-flow" element={<PermissionsFlow />} />
        </Route>
        <Route path=":userName" element={<ProfileLayout />} >
          <Route index element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="health" element={<HealthCheckPage />} />
        <Route path="archive" element={<Archive />} />
      </Route>

      <Route path="/reset/password" element={<PasswordResetPage />} />

      <Route path="/user" element={
        <ProtectedRoute allowedRoles={["user"]}>
          <Suspense fallback={<LoadingFallback />}>
            <UserMainLayout />
          </Suspense>
        </ProtectedRoute>
      }>

        <Route index element={<HomePage />} />
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="folders">
            <Route index element={<FolderManagement />} />
            <Route path=":folderId" element={<FolderManagement />} />
        </Route>
        <Route path="shared">
           <Route index element={<SharedWithMe />} />
           <Route path=":folderId" element={<SharedWithMe />} />
        </Route>
        <Route path=":userName" element={<ProfileLayout />} >
          <Route index element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="access" element={<AccessManagementLayout />} >
          <Route index element={<ResourceAccess />} />
          <Route path=":resourceId/details" element={<ResourceAccessDetails />} />
          <Route path="permissions-flow" element={<PermissionsFlow />} />
        </Route>
        <Route path="health" element={<HealthCheckPage />} />
        <Route path="archive" element={<Archive />} />
      </Route>

      {/* ============ DEFAULT ROUTES ============ */}

      <Route path="/shared/file/:fileId" element={<ProtectedRoute allowedRoles={["user", "admin"]}>
        <Suspense fallback={<LoadingFallback />}>
          <SharedFileViewPage />
        </Suspense>
      </ProtectedRoute>} />
    </Routes>
  );
}


// ================================================================
// 4. Root App Component
// ================================================================
export default function App() {
  return (
    <Provider store={store}>
      <PersistGate 
        loading={<ComponentLoadingAnimation displayFooter={true} />} 
        persistor={persistor}
      >
        <ColorThemeProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            disableTransitionOnChange
          >
            <BrowserRouter>
              <div className="dark size-full bg-[#0a0a0f] min-h-screen overflow-auto">
                <AppRoutes />
                <Toaster />
                <UploadProgressWidget />
              </div>
            </BrowserRouter>
          </ThemeProvider>
        </ColorThemeProvider>
      </PersistGate>
    </Provider>
  );
}
