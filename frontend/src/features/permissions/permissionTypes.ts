import { BasicErrorType, Pagination } from "../types"

export interface BasicUserDataType {
    _id: string,
    name: string,
    email: string,
    role?: 'super-admin' | 'admin' | 'user',
    orgName?: string,
}

export interface BasicQueryParamsPaginationMetadata {
    page: number,
    limit: number,
    sortKey: string,
    search: string,
}

export interface BasicResourceDataType {
    resourceId: string,
    resourceName: string,
    resourceType: "folder" | "file",
    org: {
        orgId: string,
        orgName: string
    },
    createdBy: BasicUserDataType,
    updatedBy: BasicUserDataType,
    createdAt: Date,
    updatedAt: Date,
}

export interface PermissionsQueryParams extends BasicQueryParamsPaginationMetadata {
    searchBy?: string,
    resourceType?: string,
    status?: string,
    orgId?: string
}

export interface ResourcePermissionsQueryParams extends BasicQueryParamsPaginationMetadata {
    role?: string,
    filterBy?: string[],
    actions?: string[],
    orgId?: string
}

export type ManageUsersQueryParams = BasicQueryParamsPaginationMetadata & Pick<ResourcePermissionsQueryParams, 'filterBy' | 'role'> & { orgId?: string }

export interface Permissions {
    _id: string,
    userId: BasicUserDataType,
    actions: string[],
    grantedBy: Omit<BasicUserDataType, 'role' | 'orgName'>,
    updatedBy: Omit<BasicUserDataType, 'role' | 'orgName'>,
    grantedAt: Date,
    updatedAt: Date,
    expireAt: Date | null,
    isInherited: boolean,
    override: boolean
}

export type UpdatePermissionType = Pick<Permissions, '_id' | 'actions' | 'expireAt' | 'override' | 'updatedBy' | 'updatedAt'>

export interface ManageResourcesPermissionType extends BasicResourceDataType {
    parentId: string,
    path: any,
    mimeType: string | null,
    fileSize: number | null,
    severity: string | null,
    category: string | null,
}

export interface ManageUsersPermissionType extends BasicUserDataType {
    isActive: boolean,
    lastLoginAt: Date,
    createdAt: Date,
    updatedAt: Date,
    orgId: string,
    category?: string,
}

export interface ResourcePermissionsType extends BasicResourceDataType {
    totalPermissions: number,
}

export type PermissionMetadataType = Partial<Pick<BasicResourceDataType, 'resourceId' | 'resourceType' | 'resourceName' | 'org' | 'createdBy'> & { totalPermissionsCount?: number }>

export type PermissionStateType = {
    resources: {
        data: ResourcePermissionsType[],
        pagination: Pagination,
        loading: boolean,
        affectedCount: number
    },
    permissions: {
        data: Permissions[],
        pagination: Pagination,
        metadata: PermissionMetadataType,
        loading: boolean,
        affectedCount: number
    },
    managepermissions: {
        searchResources: {
            data: ManageResourcesPermissionType[],
            pagination: Pagination,
            loading: boolean,
        },
        searchUsers: {
            data: ManageUsersPermissionType[],
            pagination: Pagination,
            loading: boolean,
        }
    },
    permissionsFlowPersist: {
        data: {
            selectedResources: any,
            selectedUsers: any,
            selectedCapabilities: any,
            overrideParent: boolean,
            expirationDate: string,
            lastestStep: number
        },
        isLoading: boolean;
    }
    error: BasicErrorType | null,
    message: string | null,
}
