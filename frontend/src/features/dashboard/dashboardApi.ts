import { createAsyncThunk } from "@reduxjs/toolkit"
import { api } from "../../services/api"

import { 
    AdminDashboardMetricsType,
    File, 
    RecentSharedItem, 
    SuperAdminDashboardMetricsType, 
    UserDashboardMetricsType
} from "./dashboardTypes"
import { Admin } from "../super-admin/admin/adminTypes"
import { ApiResponse } from "../file-manager/fileManagerType"
import { BasicErrorType, BasicResponseType } from "../types"

export const getSuperAdminDashboardMetrics = createAsyncThunk<
    BasicResponseType & { data: SuperAdminDashboardMetricsType },
    { orgId?: string },
    { rejectValue: BasicErrorType }
>("dashboard/getSuperAdminDashboardMetrics", async ({ orgId }, { rejectWithValue }) => {
    try {
        const res = await api.get("/dashboard/super-admin", { params: { orgId } });

        return res.data;
    }
    catch(error: any) {
        return rejectWithValue(error)
    }
})

export const getAdminDashboardMetrics = createAsyncThunk<
    BasicResponseType & { data: AdminDashboardMetricsType },
    {},
    { rejectValue: BasicErrorType }
>("dashboard/getAdminDashboardMetrics", async (_, { rejectWithValue }) => {
    try {
        const res = await api.get("/dashboard/admin");

        return res.data;
    }
    catch(error: any) {
        return rejectWithValue(error)
    }
})

export const getUserDashboardMetrics = createAsyncThunk<
    BasicResponseType & { data: UserDashboardMetricsType },
    {},
    { rejectValue: BasicErrorType }
>("dashboard/getUserDashboardMetrics", async (_, { rejectWithValue }) => {
    try {
        const res = await api.get("/dashboard/user");

        return res.data;
    }
    catch(error: any) {
        return rejectWithValue(error)
    }
})

export const addQuickAccessAdmins = createAsyncThunk<Admin[], { orgId: string, admins: string[] }, { rejectValue: BasicErrorType }
>("/get/quickAccessAdmins", async ({ orgId, admins }, { rejectWithValue }) => {
        try {
            const res = await api.patch(`/superadmin/${orgId}/addQAadmins`, { admins })
            return res.data.data
        }
        catch (err: any) {
            return rejectWithValue(err)
        }
    }
)

export const deleteAdminFromQA = createAsyncThunk<
    Admin[], { adminId: string }, { rejectValue: BasicErrorType }
>("delete/adminFormQA", async ({ adminId }, { rejectWithValue }) => {
    try {
        const res = await api.patch(`/superadmin/deleteQAadmin/${adminId}`)
        return res.data.data
    } catch (err: any) {
        return rejectWithValue(err)
    }
}
)

export const removeSharedFile = createAsyncThunk<
File, {fileId:string,userId:string},{rejectValue:BasicErrorType}
>
(
    "/remove/sharedFile", async ({fileId,userId }, { rejectWithValue }) => {
            try {
                const res = await api.delete(`/file/shared/${fileId}/${userId}`)
                return res.data.data
            } catch (err: any) {
                return rejectWithValue(err)
            }
        }
)

export const getSharedFiles = createAsyncThunk<
File[],{orgId?:string,userId?:string},{rejectValue:BasicErrorType}
>(
    "/get/sharedfiles", async({orgId,userId},{rejectWithValue})=>{
        try{
            const res = await api.get(`/file/sharedfiles/`,{
                params:{
                    ...(userId && {userId}),
                    ...(orgId && {orgId})
                }
            })
            return res.data.data
        }catch(err:any){
            return rejectWithValue(err)
        }
    }
)

export const getRecentSharedResourcesForDashboard = createAsyncThunk<
  ApiResponse<{ items: RecentSharedItem[] }>,
  void,
  { rejectValue: BasicErrorType }
>(
  "dashboard/getRecentSharedResources",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/dashboard/recent-shared");

      // ✅ Validate structure
      if (!response.data?.data?.items) {
        throw new Error("Invalid response structure from backend");
      }

      return response.data;
    } catch (error: any) {
      console.error("Failed to fetch recent shared resources:", error);

      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch recent shared resources"
      );
    }
  }
);

