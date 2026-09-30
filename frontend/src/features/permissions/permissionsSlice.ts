import { createSlice } from '@reduxjs/toolkit';

import { RootState } from '../../store';

import {
    deleteResourcePermissions,
    getAllResourcePermissions,
    getResourcePermissions,
    deletePermission,
    getResourcesHavingPermission,
    getUsers,
    bulkGrantPermissions,
    updatePermission,
    getPermissionById
} from './permissionsApi';

import { PermissionStateType } from './permissionTypes';
import { BasicErrorType } from '../types';
import { EXTERNAL_CATEGORIES, CategoryTypes } from '../../utils/category.enums';


const initialState: PermissionStateType = {
    resources: {
        data: [],
        pagination: {
            currentPage: 1,
            totalPages: 0,
            totalCount: 0,
            limit: 5,
            hasNextPage: false,
            hasPrevPage: false,
        },
        affectedCount: 0,
        loading: false,
    },
    permissions: {
        data: [],
        pagination: {
            currentPage: 1,
            totalPages: 0,
            totalCount: 0,
            limit: 5,
            hasNextPage: false,
            hasPrevPage: false,
        },
        metadata: {
            resourceId: '',
            resourceType: 'file',
            resourceName: '',
            totalPermissionsCount: 0,
        },
        affectedCount: 0,
        loading: false,
    },
    managepermissions: {
        searchResources: {
            data: [],
            pagination: {
                currentPage: 1,
                totalPages: 0,
                totalCount: 0,
                limit: 5,
                hasNextPage: false,
                hasPrevPage: false,
            },
            loading: false,
        },
        searchUsers: {
            data: [],
            pagination: {
                currentPage: 1,
                totalPages: 0,
                totalCount: 0,
                limit: 5,
                hasNextPage: false,
                hasPrevPage: false,
            },
            loading: false,
        }
    },
    permissionsFlowPersist: {
        data: {
            selectedResources: [],
            selectedUsers: [],
            selectedCapabilities: [],
            overrideParent: false,
            expirationDate: '',
            lastestStep: 1
        },
        isLoading: false,
    },
    error: null,
    message: null,
}

const permissionsSlice = createSlice({
    name: 'permissions',
    initialState,
    reducers: {
        erasePermissionsFlowPersist: (state) => {
            state.permissionsFlowPersist.data = {
                selectedResources: [],
                selectedUsers: [],
                selectedCapabilities: [],
                overrideParent: false,
                expirationDate: '',
                lastestStep: 1
            };
            state.permissionsFlowPersist.isLoading = false;
        },
        setPermissionsFlowPersist: (state, action) => {
            state.permissionsFlowPersist.data = action.payload;
        },
        clearError: (state) => {
            state.error = null;
        },
        clearMessage: (state) => {
            state.message = null;
        },
    },
    extraReducers: (builder) => {
        builder
            /* ================= GET ALL PERMISSIONS FOR SUPER-ADMIN ================= */
            .addCase(getAllResourcePermissions.pending, (state) => {
                state.resources.loading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(getAllResourcePermissions.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.resources.loading = false;
                state.resources.data = data.resources;
                state.resources.pagination = data.pagination;
                state.message = action.payload.message;
            })
            .addCase(getAllResourcePermissions.rejected, (state, action) => {
                state.resources.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;
            })

            /* ================= GET RESOURCE PERMISSIONS ================= */
            .addCase(getResourcePermissions.pending, (state) => {
                state.permissions.loading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(getResourcePermissions.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.permissions.loading = false;
                state.permissions.data = data.permissions;
                state.permissions.pagination = data.pagination;
                state.permissions.metadata = data.metadata;
                state.message = action.payload.message;
            })
            .addCase(getResourcePermissions.rejected, (state, action) => {
                state.permissions.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;;
            })

            /* ================= GET RESOURCES HAVING PERMISSION FULL CONTROL ================= */
            .addCase(getResourcesHavingPermission.pending, (state) => {
                state.managepermissions.searchResources.loading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(getResourcesHavingPermission.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.managepermissions.searchResources.loading = false;
                state.managepermissions.searchResources.data = data.resources;
                state.managepermissions.searchResources.pagination = data.pagination;
                state.message = action.payload.message;
            })
            .addCase(getResourcesHavingPermission.rejected, (state, action) => {
                state.managepermissions.searchResources.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;;
            })

            /* ================= GET USERS (EXCEPT SUPER-ADMIN) ================= */
            .addCase(getUsers.pending, (state) => {
                state.managepermissions.searchUsers.loading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(getUsers.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.managepermissions.searchUsers.loading = false;
                state.managepermissions.searchUsers.data = data.users.filter((user) => user.category && !EXTERNAL_CATEGORIES.includes(user.category as CategoryTypes));
                state.managepermissions.searchUsers.pagination = data.pagination;
                state.message = action.payload.message;
            })
            .addCase(getUsers.rejected, (state, action) => {
                state.managepermissions.searchUsers.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;;
            })

            /* ================= DELETE ALL RESOURCE PERMISSIONS ================= */
            .addCase(deleteResourcePermissions.pending, (state) => {
                state.resources.loading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(deleteResourcePermissions.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.resources.loading = false;
                state.resources.data = state.resources.data.filter(
                    (resource) => resource.resourceId !== data.resourceId
                );
                state.resources.affectedCount = data.revokedCount;
                state.message = action.payload.message;

                if(state.resources.pagination.totalCount > 0) {
                    state.resources.pagination.totalCount -= 1;
                }
            })
            .addCase(deleteResourcePermissions.rejected, (state, action) => {
                state.resources.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;;
            })

            /* ================= DELETE INDIVIDUAL PERMISSION ================= */
            .addCase(deletePermission.pending, (state) => {
                state.permissions.loading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(deletePermission.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.permissions.loading = false;
                state.permissions.data = state.permissions.data.filter(
                    (perm) => perm._id !== data._id
                );

                if(state.permissions.pagination.totalCount > 0) {
                    state.permissions.pagination.totalCount -= 1;
                }

                // Decrement totalPermissions for the affected resource
                const resource = state.resources.data.find(
                    (resource) => resource.resourceId === data.resourceId
                );
                if(resource && resource.totalPermissions > 0) {
                    resource.totalPermissions -= 1;
                }

                state.message = action.payload.message;
            })
            .addCase(deletePermission.rejected, (state, action) => {
                state.permissions.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;
            })

            /* ================= BULK GRANT PERMISSIONS ================= */
            .addCase(bulkGrantPermissions.pending, (state) => {
                state.error = null;
                state.message = null;
            })
            .addCase(bulkGrantPermissions.fulfilled, (state, action) => {
                state.error = null;
                state.message = action.payload.message;
            })
            .addCase(bulkGrantPermissions.rejected, (state, action) => {
                state.error = action.payload as BasicErrorType;
                state.message = (action.payload as BasicErrorType)?.message || action.error?.message || null;
            })

            /* ================= SINGLE UPDATE PERMISSION ================= */
            .addCase(updatePermission.pending, (state) => {
                state.error = null;
                state.message = null;
            })
            .addCase(updatePermission.fulfilled, (state, action) => {
                const data = action.payload.data.permission;
                const index = state.permissions.data.findIndex((perm) => perm._id === data._id);
                if(index !== -1) {
                    state.permissions.data[index].actions = data.actions;
                    state.permissions.data[index].expireAt = data.expireAt;
                    state.permissions.data[index].override = data.override;
                    state.permissions.data[index].updatedAt = data.updatedAt;
                    state.permissions.data[index].updatedBy = data.updatedBy;
                }
                state.error = null;
                state.message = action.payload.message;
            })
            .addCase(updatePermission.rejected, (state, action) => {
                state.error = action.payload as BasicErrorType;
                state.message = (action.payload as BasicErrorType)?.message || action.error?.message || null;
            })

            /* ================= GET PERMISSION DETAILS WITH PERMISSION ID ================= */
            .addCase(getPermissionById.pending, (state) => {
                state.managepermissions.searchResources.loading = true;
                state.managepermissions.searchUsers.loading = true;
                state.permissionsFlowPersist.isLoading = true;
                state.error = null;
                state.message = null;
            })
            .addCase(getPermissionById.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.managepermissions.searchResources.loading = false;
                state.managepermissions.searchUsers.loading = false;

                state.permissionsFlowPersist.data = {
                    ...state.permissionsFlowPersist.data,
                    selectedResources: [data.resources],
                    selectedUsers: [data.users],
                    selectedCapabilities: data.permissions.actions,
                    overrideParent: data.permissions.override,
                    expirationDate: data.permissions.expireAt || '',
                    lastestStep: 3
                }
                state.permissionsFlowPersist.isLoading = false;
                state.message = action.payload.message;
            })
            .addCase(getPermissionById.rejected, (state, action) => {
                state.managepermissions.searchResources.loading = false;
                state.managepermissions.searchUsers.loading = false;
                state.permissionsFlowPersist.isLoading = false;
                state.error = action.payload as BasicErrorType;
                state.message = (action.payload as BasicErrorType)?.message || action.error?.message || null;
            })
    }
})

export const permissionsReducer = permissionsSlice.reducer;

export const {
    erasePermissionsFlowPersist,
    setPermissionsFlowPersist,
    clearError,
    clearMessage,
} = permissionsSlice.actions;

export const resourceList = (state: RootState) => state.permissions.managepermissions.searchResources;
export const userList = (state: RootState) => state.permissions.managepermissions.searchUsers;
export const permissionsList = (state: RootState) => state.permissions.permissions;
export const resourcesWithPermissionsList = (state: RootState) => state.permissions.resources;
export const permissionsFlowPersist = (state: RootState) => state.permissions.permissionsFlowPersist;
export const permissionError = (state: RootState) => state.permissions.error;
export const permissionMessage = (state: RootState) => state.permissions.message;
