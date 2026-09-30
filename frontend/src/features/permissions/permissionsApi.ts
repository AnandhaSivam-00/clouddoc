import { createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import {
    PermissionsQueryParams,
    ResourcePermissionsType,
    ResourcePermissionsQueryParams,
    ManageResourcesPermissionType,
    BasicResourceDataType,
    ManageUsersQueryParams,
    ManageUsersPermissionType,
    UpdatePermissionType,
    PermissionMetadataType
} from "./permissionTypes";
import { BasicErrorType, BasicResponseType, Pagination } from "../types";
import { Permissions } from "../../features/permissions/permissionTypes";

export const getAllResourcePermissions = createAsyncThunk<
    BasicResponseType & {
        data: { resources: ResourcePermissionsType[], pagination: Pagination }
    },
    Partial<PermissionsQueryParams>,
    { rejectValue: BasicErrorType }
>("permissions/getPermissions", async ({ page, limit, sortKey, search, searchBy, resourceType, status, orgId }, { rejectWithValue }) => {
    try {
        let finalOrdId 
        if (orgId !== "all") {
            finalOrdId = orgId
        }
        const res = await api.get("/permissions", {
            params: { page, limit, sortKey, search, searchBy, resourceType, status, orgId:finalOrdId }
        });

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
});

export const getResourcePermissions = createAsyncThunk<
    BasicResponseType & {
        data: {
            permissions: Permissions[],
            metadata: PermissionMetadataType,
            pagination: Pagination
        }
    },
    Pick<BasicResourceDataType, 'resourceId'> & Partial<ResourcePermissionsQueryParams>,
    { rejectValue: BasicErrorType }
>("permissions/getResourcePermissions", async ({ resourceId, ...params }, { rejectWithValue }) => {
    try {
        // Serialize arrays properly for Express.js (Stackoverflow)
        const serializedParams: any = { ...params };

        if (params.filterBy && Array.isArray(params.filterBy) && params.filterBy.length > 0) {
            serializedParams.filterBy = params.filterBy;
        }
        if (params.actions && Array.isArray(params.actions) && params.actions.length > 0) {
            serializedParams.actions = params.actions;
        }

        const res = await api.get(`/permissions/resource/${resourceId}`, {
            params: serializedParams,
            paramsSerializer: (params: any) => {
                const searchParams = new URLSearchParams();
                Object.keys(params).forEach((key) => {
                    const value = params[key];
                    if (value !== undefined && value !== null) {
                        if (Array.isArray(value)) {
                            // For arrays, append each value with the same key
                            value.forEach((item) => {
                                searchParams.append(key, item);
                            });
                        } else {
                            searchParams.append(key, value.toString());
                        }
                    }
                });
                return searchParams.toString();
            }
        });

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
});

export const getResourcesHavingPermission = createAsyncThunk<
    BasicResponseType & {
        data: { resources: ManageResourcesPermissionType[], pagination: Pagination }
    },
    Partial<PermissionsQueryParams>,
    { rejectValue: BasicErrorType }
>("permissions/getResourcesHavingPermission", async ({ search, limit = 5, resourceType, orgId }, { rejectWithValue }) => {
    try {
        const res = await api.get("/permissions/resources", {
            params: { search, sortKey: '-createdAt', limit, resourceType, orgId }
        });

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
});

export const getUsers = createAsyncThunk<
    BasicResponseType & {
        data: { users: ManageUsersPermissionType[], pagination: Pagination }
    },
    Partial<ManageUsersQueryParams>,
    { rejectValue: BasicErrorType }
>("permissions/getUsers", async ({ ...params }, { rejectWithValue }) => {
    try {
        const serializedParams: any = { ...params };

        if (params.filterBy && Array.isArray(params.filterBy) && params.filterBy.length > 0) {
            serializedParams.filterBy = params.filterBy;
        }

        const res = await api.get("/user", {
            params: serializedParams,
            paramsSerializer: (params: any) => {
                const searchParams = new URLSearchParams();
                Object.keys(params).forEach((key) => {
                    const value = params[key];
                    if (value !== undefined && value !== null) {
                        if (Array.isArray(value)) {
                            // For arrays, append each value with the same key
                            value.forEach((item) => { searchParams.append(key, item); });
                        }
                        else {
                            searchParams.append(key, value.toString());
                        }
                    }
                });
                return searchParams.toString();
            }
        })

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
})

export const bulkGrantPermissions = createAsyncThunk<
    BasicResponseType & {
        data: { results: any, summary: any, bulkResult: any }
    },
    { grants: Array<{ userId: string; resourceId: string; resourceType: "file" | "folder"; actions: string[]; expireAt?: string; override?: boolean }> },
    { rejectValue: BasicErrorType }
>("permissions/bulkGrantPermissions", async ({ grants }, { rejectWithValue }) => {
    try {
        const res = await api.post("/permissions/bulk-grant", { grants });

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
})

export const updatePermission = createAsyncThunk<
    BasicResponseType & { data: any },
    { updates: Partial<Pick<UpdatePermissionType, 'actions' | 'expireAt' | 'override'>> & { permissionId: string } },
    { rejectValue: BasicErrorType }
>("permissions/updatePermission", async ({ updates }, { rejectWithValue }) => {
    try {
        const res = await api.patch(`/permissions/${updates.permissionId}`, updates);

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
});

export const deleteResourcePermissions = createAsyncThunk<
    BasicResponseType & {
        data: Pick<BasicResourceDataType, 'resourceId' | 'resourceType' | 'resourceName'> & {
            revokedCount: number,
            revokedUsers: { userId: string, name: string }[]
        }
    },
    Pick<BasicResourceDataType, 'resourceId' | 'resourceType'>,
    { rejectValue: BasicErrorType }
>("permissions/deleteResourcePermissions", async ({ resourceId, resourceType }, { rejectWithValue }) => {
    try {
        const res = await api.delete(`/permissions/${resourceType}/${resourceId}`);

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
});

export const deletePermission = createAsyncThunk<
    BasicResponseType & {
        data: { _id: string, resourceId: string }
    },
    { permissionId: string },
    { rejectValue: BasicErrorType }
>("permissions/deletePermission", async ({ permissionId }, { rejectWithValue }) => {
    try {
        const res = await api.delete(`/permissions/${permissionId}`);

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
});

export const getPermissionById = createAsyncThunk<
    BasicResponseType & {
        data: {
            resources: ManageResourcesPermissionType,
            users: ManageUsersPermissionType,
            permissions: Pick<Permissions, 'actions' | 'override'> & { expireAt?: string }
        }
    },
    { permissionId: string },
    { rejectValue: BasicErrorType }
>("permissions/getPermissionById", async ({ permissionId }, { rejectWithValue }) => {
    try {
        const res = await api.get(`/permissions/${permissionId}`);

        return res.data;
    }
    catch (error: any) {
        return rejectWithValue(error);
    }
})

