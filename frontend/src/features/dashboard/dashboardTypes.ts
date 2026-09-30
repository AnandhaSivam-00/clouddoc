import { CategoryTypes } from "../../utils/category.enums";
import { BasicResourceDataType, BasicUserDataType } from "../permissions/permissionTypes";
import { Admin } from "../super-admin/admin/adminTypes";
import { BasicErrorType } from "../types";

interface RecentUserDetailsType extends BasicUserDataType {
  createdAt: Date;
  updatedAt: Date;
  is2FEnabled: boolean;
  category: CategoryTypes;
}

type CategoryType = {
  _id: string;
  count: number;
}[] | [];

type ByUsersType = {
  count: number;
  name: string;
  role: string;
}[] | [];

type CommonFileMetricsType = {
  total: number;
  todayTotal?: number;
  byCategory: CategoryType;
  bySeverity?: CategoryType;
  thisMonth?: number;
}

type CommonFolderMetricsType = {
  total: number;
  todayTotal?: number;
  thisMonth?: number;
}

export type SuperAdminDashboardMetricsType = {
  orgMetrics: { orgs: number };
  usersMetrics: {
    totalUsers: number;
    superadmin: number;
    admins: number;
    users: number;
    twoMFA: {
      enabled: number;
      disabled: number;
    },
    userStatus: {
      active: number;
      inactive: number;
    },
    userGrowth: {
      internal: number;
      external: number;
      year: string;
      quarter: string;
    }[] | [],
  };
  fileMetrics: CommonFileMetricsType;
  folderMetrics: CommonFolderMetricsType;
  sharingMetrics: { total?: number; expiredSoon?: number; };
  permissionMetrics: {
    tp: number;
    top: number;
    tip: number;
  } | Record<string, never>;
  activityMetrics: {
    granted: number;
    revoked: number;
    updated: number;
    week: string;
  } | Record<string, never>;
  quickAccessUsers: Admin[];
};

export type AdminDashboardMetricsType = {
  usersMetrics: {
    totalUsers: number;
    admins: number;
    users: number;
    internal: [{
      total: number;
      breakdown: CategoryType;
    }] | [],
    external: [{
      total: number;
      breakdown: CategoryType
    }] | [];
    recentUserDetails: RecentUserDetailsType[]
  };
  fileMetrics: CommonFileMetricsType & {
    byUsers: ByUsersType,
    sharedFiles: number;
    expiredSoon: number;
  };
  folderMetrics: CommonFolderMetricsType & { byUsers: ByUsersType };
  permissionMetrics: {
    name: BasicResourceDataType["resourceName"];
    resourceType: BasicResourceDataType["resourceType"];
    createdAt: BasicResourceDataType["createdAt"];
    createdBy: string;
    grants: {
      grantedAt: Date;
      grantedBy: Omit<BasicUserDataType, 'role' | 'orgName'>;
      grantedTo: BasicUserDataType & { orgId: string };
    }[] | []
  }[] | Record<string, never>;
  activityMetrics: {
    resourceId: BasicResourceDataType["resourceId"];
    resourceName: BasicResourceDataType["resourceName"];
    action: string;
    timestamp: Date;
    performer: BasicUserDataType & { category: CategoryTypes };
  }[] | Record<string, never>;
};

export type UserDashboardMetricsType = {
  fileMetrics: CommonFileMetricsType;
  sharingMetrics: {
    total: number;
    expiringSoon: number;
  },
  folderMetrics: CommonFolderMetricsType;
  permissionMetrics: {
    total: number;
    permanent: number;
  },
  activityMetrics: {
    recentActivity: {
      resourceId: BasicResourceDataType["resourceId"];
      resourceName: BasicResourceDataType["resourceName"];
      action: string;
      timestamp: Date;
    }[] | [];
    weeklyActivity: {
      _id: {
        week: number;
        day: number;
      },
      uploads: 1,
      downloads: 0,
      views: 0,
      edits: 0
    }[] | []
  }
}

export interface DashboardState {
  metrics: {
    data: SuperAdminDashboardMetricsType | AdminDashboardMetricsType | UserDashboardMetricsType | null;
    loading: boolean;
  };
  quickAccessUsers: {
    data: Admin[];
    loading: boolean;
  };
  sharedFiles: {
    data: RecentSharedItem[];
    loading: boolean;
  };
  error: BasicErrorType | null;
}

export interface RecentSharedItem {
  _id: string;
  fileId: string;
  fileName: string;
  userId: string;
  fileType: string;
  sharedWith: string;
  email: string;
  orgId: string;
  sharedBy: string;
  sharedByName: string;
  token: string;
  permission: string;
  expiresAt: Date;
  __v: number;
  createdAt: Date;
  updatedAt: Date;
}
