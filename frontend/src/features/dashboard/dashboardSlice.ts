import { createSlice } from "@reduxjs/toolkit"

import { 
    addQuickAccessAdmins, 
    deleteAdminFromQA, 
    getAdminDashboardMetrics, 
    getRecentSharedResourcesForDashboard,
    getSharedFiles,
    getSuperAdminDashboardMetrics, 
    getUserDashboardMetrics
} from "./dashboardApi"

import { RootState } from "../../store"

import { BasicErrorType } from "../types"
import { DashboardState } from "./dashboardTypes"


const initialState: DashboardState = {
    metrics: { 
        data: null, 
        loading: false 
    },
    quickAccessUsers: {
        data: [],
        loading: false
    },
    sharedFiles: {
        data: [],
        loading: false
    },
    error: null
}
const dashboardSlice = createSlice({
    name:"dashboard",
    initialState,
    reducers:{

    },
    extraReducers: builder => {
        builder
        /* ================= QUICK ACCESS RELATED FOR SUPER-ADMIN ================= */
        .addCase(addQuickAccessAdmins.pending, (state) => {
            state.quickAccessUsers.loading = true;
            state.error = null
        })
        .addCase(addQuickAccessAdmins.fulfilled, (state, action) => {
            state.quickAccessUsers.data = action.payload;
            state.quickAccessUsers.loading = false;
            state.error = null
        })
        .addCase(addQuickAccessAdmins.rejected, (state, action) => {
            state.quickAccessUsers.loading = false;
            state.error = action.payload as BasicErrorType;
        })

        .addCase(deleteAdminFromQA.pending, (state) => {
            state.quickAccessUsers.loading = true;
            state.error = null
        })
        .addCase(deleteAdminFromQA.fulfilled, (state, action) => {
            state.quickAccessUsers.data = action.payload;
            state.quickAccessUsers.loading = false;
            state.error = null
        })
        .addCase(deleteAdminFromQA.rejected, (state, action) => {
            state.quickAccessUsers.loading = false;
            state.error = action.payload as BasicErrorType;
        })

        /* ================= RECENT SHARED FILES ================= */
        .addCase(getRecentSharedResourcesForDashboard.pending, (state) => {
            state.sharedFiles.loading = true;
            state.error = null
        })
        .addCase(getRecentSharedResourcesForDashboard.fulfilled, (state, action) => {
            state.sharedFiles.data = action.payload.data.items;
            state.sharedFiles.loading = false;
            state.error = null
        })
        .addCase(getRecentSharedResourcesForDashboard.rejected, (state, action) => {
            state.sharedFiles.loading = false;
            state.error = action.payload as BasicErrorType;
        })

        /* ================= SHARED FILES LIST (FOR ADMIN/SUPER-ADMIN) ================= */
        .addCase(getSharedFiles.pending, (state) => {
            state.sharedFiles.loading = true;
            state.error = null
        })
        .addCase(getSharedFiles.fulfilled, (state, action) => {
            state.sharedFiles.data = action.payload;
            state.sharedFiles.loading = false;
            state.error = null
        })
        .addCase(getSharedFiles.rejected, (state, action) => {
            state.sharedFiles.loading = false;
            state.sharedFiles.data =[]
            state.error = action.payload as BasicErrorType;
        })

        /* ================= SUPER-ADMIN DASHBOARD METRICS ================= */
        .addCase(getSuperAdminDashboardMetrics.pending, (state) => {
            state.metrics.loading = true;
            state.error = null
        })
        .addCase(getSuperAdminDashboardMetrics.fulfilled, (state, action) => {
            state.metrics.loading = false;
            state.metrics.data = action.payload.data;
            state.quickAccessUsers.data = action.payload.data.quickAccessUsers || [];
            state.error = null;
        })
        .addCase(getSuperAdminDashboardMetrics.rejected, (state, action) => {
            state.metrics.loading = false;
            state.error = action.payload as BasicErrorType;
        })

        /* ================= ADMIN DASHBOARD METRICS ================= */
        .addCase(getAdminDashboardMetrics.pending, (state) => {
            state.metrics.loading = true;
            state.error = null
        })
        .addCase(getAdminDashboardMetrics.fulfilled, (state, action) => {
            state.metrics.loading = false;
            state.metrics.data = action.payload.data;
            state.error = null;
        })
        .addCase(getAdminDashboardMetrics.rejected, (state, action) => {
            state.metrics.loading = false;
            state.error = action.payload as BasicErrorType;
        })

        /* ================= USER DASHBOARD METRICS ================= */
        .addCase(getUserDashboardMetrics.pending, (state) => {
            state.metrics.loading = true;
            state.error = null
        })
        .addCase(getUserDashboardMetrics.fulfilled, (state, action) => {
            state.metrics.loading = false;
            state.metrics.data = action.payload.data;
            state.error = null;
        })
        .addCase(getUserDashboardMetrics.rejected, (state, action) => {
            state.metrics.loading = false;
            state.error = action.payload as BasicErrorType;
        })
    }
}) 

export const dashboardReducer = dashboardSlice.reducer

export const dashboardMetrics = (state: RootState) => state.dashboard.metrics;
export const dashboardError = (state: RootState) => state.dashboard.error;
export const dashboardQuickAccessUsers = (state: RootState) => state.dashboard.quickAccessUsers;
export const dashboardSharedFiles = (state: RootState) => state.dashboard.sharedFiles;
