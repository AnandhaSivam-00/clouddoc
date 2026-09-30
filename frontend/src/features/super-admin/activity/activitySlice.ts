import { createSlice, PayloadAction } from "@reduxjs/toolkit"
import { ActivityDataType, ActivityState } from "./activityTypes"
import { getActivities } from "./activityApit"
import { RootState } from "../../../store"

const initialState: ActivityState = {
    data: [],
    loading: true,
    error: null
}

const activitySlice = createSlice({
    name: "activity audit logs",
    initialState,
    reducers: {
        setSelectedActivity: (
            state,
            action: PayloadAction<ActivityDataType | null>) => {
                state.selectedActivity=action.payload
        },
        clearSelectedActivity: (state)=>{
            state.selectedActivity= null
        }
    },
    extraReducers: builders => {
        builders
            .addCase(getActivities.fulfilled, (state, action) => {
                state.data = action.payload
                state.loading = false
                state.error = null
            })
            .addCase(getActivities.rejected, (state, action) => {
                state.data = []
                state.loading = false
                state.error = action.payload!
            })
    }
})

export const getAuditLogs = (state: RootState) => state.activity.data

export const activityReducer = activitySlice.reducer

export const {setSelectedActivity,clearSelectedActivity} = activitySlice.actions

export const selectedActivity = (state:RootState) => state.activity.selectedActivity