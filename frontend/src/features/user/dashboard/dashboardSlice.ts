import { createSlice } from "@reduxjs/toolkit"
import { UserDashboardState } from "./dashboardType"
import { getUserDashboardDetails } from "./dashboardApi"
import { getSharedFiles } from "../../dashboard/dashboardApi"

const initialState: UserDashboardState = {
    data: {
        stats:{
            totalFiles: 0,
        totalFolders: 0,
        sharedFromYou: 0,
        sharedToYou: 0
        },
        sharedFiles:[]
    },
    sharedFilesLoading:false,
    loading: false,
    error: null
}

const dashboardSlice = createSlice(
    {
        name: "user dashboard",
        initialState,
        reducers: {},
        extraReducers(builder) {
            builder
                .addCase(getUserDashboardDetails.pending, (state) => {
                    state.loading = true
                    state.error = null
                })
                .addCase(getUserDashboardDetails.fulfilled, (state, action) => {
                    state.loading = false
                    state.data.stats = action.payload.data
                    state.error = null
                })
                .addCase(getUserDashboardDetails.rejected, (state, action) => {
                    state.loading = false
                    state.error = action.payload as string
                })
                .addCase(getSharedFiles.pending, (state) => {
                    state.sharedFilesLoading = true
                    state.error = null
                })
                .addCase(getSharedFiles.fulfilled, (state, action) => {
                    state.sharedFilesLoading=false
                    state.data.sharedFiles = action.payload
                })
                .addCase(getSharedFiles.rejected, (state, action) => {
                    state.sharedFilesLoading = false
                    state.error = action.payload as string
                })

        },
    }
)

export const userDashboardReducer = dashboardSlice.reducer