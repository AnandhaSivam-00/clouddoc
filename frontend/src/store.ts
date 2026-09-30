import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storageSession from 'redux-persist/lib/storage/session';

import { authReducer } from "./features/auth/authSlice";
import { adminReducer } from "./features/super-admin/admin/adminSlice";
import { userReducer } from "./features/super-admin/user/userSlice";
import { fileManagerReducer } from "./features/file-manager/fileManagerSlice";
import { organisationReducer } from "./features/super-admin/organisation/organisationSlice";
import { notifyReducer } from "./features/notify/notifySlice";
import { dashboardReducer } from "./features/dashboard/dashboardSlice";
import { sharedFileReducer } from "./features/super-admin/file_share/file.shareSlice";
import { superAdminProfileReducer } from "./features/super-admin/profile/profileSlice";
import { activityReducer } from "./features/super-admin/activity/activitySlice";
import { permissionsReducer } from "./features/permissions/permissionsSlice";
import { healthcheckReducer } from "./features/health/healthcheckSlice";
import { userDashboardReducer } from "./features/user/dashboard/dashboardSlice";
import { emailReducer } from "./features/super-admin/email/emailSlice";
import { passwordResetReducer } from "./features/password-reset/passwordResetSlice";
import { sharePolicyReducer } from "./features/policy-file-sharing/policySlice";
import { sharedWithMeReducer } from "./features/sharedwithme/sharedWithMeSlice";
import { uploadManagerSliceReducer } from "./features/upload-manager/uploadManagerSlice";
import { archiveReducer } from "./features/archive/archiveSlice";


// Configuration for redux-persist (sessionStorage)
const permissionsPersistConfig = {
  key: 'permissions',
  storage: storageSession,
  whitelist: ['permissionsFlowPersist']
};

const notifyPersistConfig = {
  key: 'notification',
  storage: storageSession,
  blacklist: ['error', 'loading', 'notifications']
};

const authPersistConfig = {
  key: 'auth',
  storage: storageSession,
  blacklist: ['loading', 'error']
};

// Root Reducers
const rootReducer = combineReducers({
        auth: persistReducer(authPersistConfig, authReducer),
        admin: adminReducer,
        user: userReducer,
        fileManager: fileManagerReducer,
        sharedWithMe: sharedWithMeReducer,
        org: organisationReducer,
        notify: persistReducer(notifyPersistConfig, notifyReducer),
        dashboard: dashboardReducer,
        sharedFile: sharedFileReducer,
        superAdminProfile: superAdminProfileReducer,
        activity: activityReducer,
        health: healthcheckReducer,
        permissions: persistReducer(permissionsPersistConfig, permissionsReducer),
        userDashboard: userDashboardReducer,
        email:emailReducer,
        passwordReset:passwordResetReducer,
        sharePolicy:sharePolicyReducer,
        uploadManager: uploadManagerSliceReducer,
        archive: archiveReducer,
})

const persistConfig = {
  key: "root",
  storage: storageSession,
  whitelist: ["activity"]
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          "persist/PERSIST",
          "persist/REHYDRATE",
          'fileManager/downloadFile/fulfilled'
        ],
      },
    }),
  devTools: true
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
