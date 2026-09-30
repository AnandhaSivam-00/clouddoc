import { createSlice } from "@reduxjs/toolkit";
import { PolicyState } from "./policyType";
import { deleteSharedPolicyFiles, getSharedPolicyFileDetails, getSharedPolicyFileStats, statusUpdateOfSharedPolicy } from "./policyApi";


const initialState: PolicyState = {
    data: {
        fileDetails: {
            data: [],
            pagination: {
                limit: 10,
                page: 0,
                totalPages: 0,
                totalRecords: 0
            }
        },
        stats: {
            data: [],
            pagination: {
                limit: 10,
                page: 0,
                totalPages: 0,
                totalRecords: 0
            }
        }
    },
    error: null,
    statsLoading: false,
    detailsLoading: false,
    deleteLoading: false

}

const sharePolicySchema = createSlice({
    name: "sharing-policy",
    initialState,
    reducers: {},
    extraReducers: builder => {
        builder

            .addCase(getSharedPolicyFileStats.pending, (state) => {
                state.statsLoading = true
            })
            .addCase(getSharedPolicyFileStats.fulfilled, (state, action) => {
                state.statsLoading = false
                state.data.stats = action.payload.data
            })
            .addCase(getSharedPolicyFileStats.rejected, (state, action) => {
                state.statsLoading = false
                state.error = action.payload as string
            })

            .addCase(getSharedPolicyFileDetails.pending, (state) => {
                state.detailsLoading = true
            })
            .addCase(getSharedPolicyFileDetails.fulfilled, (state, action) => {
                console.log(action.payload.data)
                state.detailsLoading = false
                state.data.fileDetails = action.payload.data
            })
            .addCase(getSharedPolicyFileDetails.rejected, (state, action) => {
                state.detailsLoading = false
                state.error = action.payload as string
            })

            .addCase(deleteSharedPolicyFiles.pending, (state) => {
                state.detailsLoading = true
            })
            .addCase(deleteSharedPolicyFiles.fulfilled, (state, action) => {
                console.log(action.payload.data.files)
                state.detailsLoading = false
                state.data.fileDetails.data = state.data.fileDetails.data.filter(file => !action.payload.data.files.includes(file._id))
            })
            .addCase(deleteSharedPolicyFiles.rejected, (state, action) => {
                state.detailsLoading = false
                state.error = action.payload as string
            })
    }
})

export const sharePolicyReducer = sharePolicySchema.reducer