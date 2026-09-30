import { createAsyncThunk } from "@reduxjs/toolkit"
import { api } from "../../../services/api"
import { BasicResponseType } from "../../types"
import { DashboardData } from "./dashboardType"

export const getUserDashboardDetails = createAsyncThunk<
    BasicResponseType & {
        data: DashboardData["stats"]
    }, void, { rejectValue: string }
>(
    "/get/dashboard", async (_, { rejectWithValue }) => {
        try {
            const res = await api.get(`/user/dash/`)
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    }
)