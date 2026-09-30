import { createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import { HealthStatus } from "./healthcheckTypes";
import { BasicErrorType, BasicResponseType } from "../types";


export const checkSystemHealth = createAsyncThunk<
    BasicResponseType & { data: HealthStatus | null },
    {},
    { rejectValue: BasicErrorType & { data?: any } }
>("health/checkSystemHealth", async (_, { rejectWithValue }) => {
    try {
        const res = await api.get("/health", { preserveDataOnError: true });
        return res.data;
    }
    catch(error: any) {
        return rejectWithValue(error);
    }
});

export const exportHealthLogs = async (): Promise<any> => {
    try {
        const response = await api.get("/health/export", {  responseType: 'blob' });
        return response.data;
    } 
    catch(error: any) {
        throw error;
    }
};
