import { 
  ManageResourcesPermissionType, 
  ResourcePermissionsType, 
  ManageUsersPermissionType,
  Permissions,
  BasicResourceDataType
} from "../../features/permissions/permissionTypes"

// State types
export type FilterStateType = {
    searchTerm: string,
    filterCategory: string,
    filterStatus: string,
    searchBy: string,
    sortKey: string,
    currentPage: number,
    itemsPerPage: number,
    currentOrg: null | string
}

export type DeleteAccessModalType = {
    isOpen: boolean,
    resourceId: string | null,
    resourceName: string | null,
    resourceType: string | null,
}

export type DeletePermissionModalType = {
    isOpen: boolean;
    permissionId: string | null;
    userName: string | null;
}

export type MetadataAccessModalType = {
    isOpen: boolean,
    resource: ResourcePermissionsType | null
}

export type PermissionDetailsModalType = {
    isOpen: boolean,
    permission: Permissions | null
}

export type OutletContextType = {
    selectedResourceData?: SelectedResourceDataType | null,
    setSelectedResourceData: (data: SelectedResourceDataType | null) => void
}

export interface CapabilityType {
  id: string;
  name: string;
  description: string;
  category: 'folder' | 'file' | 'admin';
}

export interface FlowStateType {
  lastestStep?: number;
  step: number;
  selectedResources: ManageResourcesPermissionType[];
  selectedUsers: ManageUsersPermissionType[];
  selectedCapabilities: string[];
  overrideParent: boolean;
  expirationDate: string;
}

export type SelectedResourceDataType = Pick<BasicResourceDataType, 'resourceId' | 'resourceName' | 'resourceType'> & Partial<Pick<BasicResourceDataType, 'org' | 'createdBy'>>
