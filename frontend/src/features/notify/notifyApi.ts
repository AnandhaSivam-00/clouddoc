import { createAsyncThunk } from "@reduxjs/toolkit";

import { api } from "../../services/api";

import { GetNotificationsResponse } from "./notifyTypes";
import { BasicErrorType, BasicResponseType } from "../types";


export const getNotifications = createAsyncThunk<
    BasicResponseType & { data: GetNotificationsResponse },
    { page?: number; limit?: number; since?: string; direction?: string },
    { rejectValue: BasicErrorType }
>("notify/getNotifications", async ({ page = 0, limit = 5, since, direction }, { rejectWithValue }) => {
    try {
        const response = await api.get("/notify", { 
            params: { page, limit, since, direction } 
        });
        return response.data;
    } 
    catch(error: any) {
        return rejectWithValue(error);
    }
});
