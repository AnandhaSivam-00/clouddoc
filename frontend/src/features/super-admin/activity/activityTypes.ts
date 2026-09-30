import { AuditAction, OperationStatus, ResourceType } from "../../../utils/enums/audit.enum";

export interface ActivityDataType {
  _id: string
  user: {
    email:string,
    firstName:string,
    name:string
    role:string
  };
  orgId?:string;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId?: string | null;
  resourceName?: string;
  details: {
    oldValues?: any;
    newValues?: any;
    metadata?: any;
    reason?: string;
    affectedCount?: number;
  };
  ipAddress?: string;
  userAgent?: string;
  status: OperationStatus;
  errorMessage?: string;
  timestamp: Date;
}

export type ActivityState = {
  data: ActivityDataType[],
  selectedActivity?:ActivityDataType | null;
  loading: boolean,
  error: string | null
}

export interface AuditLogDashboardStats {
  period: {
    days: number,
    startDate: Date,
    endDate: Date
  },
  totalActions: number,
  failedActions: number,
  actionsByType: any,
  topUsers: any,
  recentCriticalActions: any
}

export interface SelectedCriticalActivityType {
  action: string,
  details: {
    metadata: {
      checkDuration: number,
      reason: string,
      requiredPermissions: string[],
      role: string,
      userPermissions: string[]
    },
    newValues?:any
  },
  errorMessage: string,
  ipAddress: string,
  orgId: string,
  resourceId: string,
  resourceName: string,
  resourceType: string,
  status: string,
  timestamp: Date,
  userAgent: string,
  userId: {
    email: string,
    name: string,
    _id: string
  },
  _id: string,
}