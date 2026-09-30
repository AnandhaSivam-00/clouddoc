import { createSlice } from "@reduxjs/toolkit";

import { RootState } from "../../store";

import { checkSystemHealth } from "./healthcheckApi";
import { HealthStateType } from "./healthcheckTypes";
import { BasicErrorType } from "../types";


const initialState: HealthStateType = {
    status: null,
    loading: false,
    error: null,
    message: null
}

const healthcheckSlice = createSlice({
    name: "healthcheck",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(checkSystemHealth.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(checkSystemHealth.fulfilled, (state, action) => {
                state.loading = false;
                state.status = action.payload.data;
                state.message = action.payload.message;
            })
            .addCase(checkSystemHealth.rejected, (state, action) => {
                state.loading = false;
                state.status = action.payload?.data || null;
                state.error = {
                    ...(action.payload?.title && { title: action.payload?.title }),
                    ...(action.payload?.status && { status: action.payload?.status }),
                    ...(action.payload?.details && { details: action.payload?.details }),
                    ...(action.payload?.instance && { instance: action.payload?.instance }),
                    ...(action.payload?.message && { message: action.payload?.message })
                } as BasicErrorType;
            });
    }
});

export const healthcheckReducer = healthcheckSlice.reducer;

export const storageDetails = (state: RootState) => state.health.status?.services?.database?.details;
export const delayLoading = (state: RootState) => state.health.loading;
export const healthStatus = (state: RootState) => state.health.status?.status;
