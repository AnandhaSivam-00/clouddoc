import { Request } from "express";
import { Types } from "mongoose";
import { ResourceType } from "../utils/enums/audit.enum";

export type ResourceInfoExtractor = (req: Request, result?: any) => Promise<{
  resourceId?: string | null;
  resourceName?: string;
  details?: any;
  bulkOperations?: Array<{
    resourceId: string;
    resourceName: string;
    resourceType?: ResourceType;
    details?: any;
  }>;
}> | {
  resourceId?: string;
  resourceName?: string;
  details?: any;
  bulkOperations?: Array<{
    resourceId: string;
    resourceName: string;
    resourceType?: ResourceType;
    details?: any;
  }>;
};

export interface ResourceInfo {
    resourceId: Types.ObjectId;
    resourceType: 'file' | 'folder';
    resourceName: string;
    org: {
      _id: Types.ObjectId,
      orgName: string
    }
    createdBy: {
      _id: Types.ObjectId;
      name: string;
    };
}

export type PermissionOperator = 'AND' | 'OR';