import { createAsyncThunk } from "@reduxjs/toolkit"
import { AuditLogDashboardStats } from "./activityTypes"
import { api } from "../../../services/api"

export const getAuditLogDashboardStats = createAsyncThunk<
    AuditLogDashboardStats, { orgId?: string, days: string }, { rejectValue: string }
>
    (
        "/get/auditlog/stats", async ({ orgId, days }, { rejectWithValue }) => {
            try {
                const res = await api.get(`/superadmin/auditlogs/stats`, {
                    params: {
                        days,
                        ...(orgId && { orgId })
                    }
                })
                return res.data.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )


export const getActivities = createAsyncThunk<
    any, { orgId?: string, action?: string, page?: number, limit?: number, startDate?: Date, endDate?: Date, role?: "admin" | "user" }, { rejectValue: string }
>(
    "get/auditlogs", async ({ orgId, action, page, limit, startDate, endDate, role }, { rejectWithValue }) => {
        try {
            const res = await api.get(`/superadmin/auditlogs/logs`, {
                params: {
                    ...(action && { action }),
                    ...(page !== undefined && { page: page - 1 }), // ✅ convert 1-based → 0-based
                    ...(limit !== undefined && { limit }),          // ✅ fix falsy 0 bug
                    ...(startDate && { startDate: startDate.toISOString() }),
                    ...(endDate && { endDate: endDate.toISOString() }),
                    ...(orgId && { orgId }),
                    ...(role && { role }),
                }
            })
            return res.data.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    }
)