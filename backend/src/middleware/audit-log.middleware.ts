import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { UAParser } from 'ua-parser-js';

import { createAuditLog, createBulkAuditLog } from '../services/audit-logger.service';

import { logger } from '../config/logger.config';

import { AuditLogParamsType, BulkAuditLogCommonParamsType, BulkAuditLogParamsType } from '../services/types';
import { ResourceInfo, ResourceInfoExtractor } from './types';

import { notificationEventEmitter } from '../config/notification.events';
import { AuditAction, OperationStatus, ResourceType } from '../utils/enums/audit.enum';

// Extending the Express Request Type to include audit logging methods
declare global {
  namespace Express {
    interface Request {
      auditMetadata?: {
        ipAddress: string;
        userAgent: string;
        startTime: number;
      };
      resourceInfo?: ResourceInfo
    }
  }
}

// Middleware to attach audit logging methods to the request object
export const auditLogMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const ipAddress = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || req.id;
  let userAgent;

  const parser = new UAParser(req.headers['user-agent'] as string).getResult();

  if(parser) {
    userAgent = `${parser.browser.name} ${parser.browser.version?.split('.')[0]} on ${parser.os.name} ${parser.os.version}`
  }
  else {
    userAgent = req.headers['user-agent'] as string;
  }

  req.auditMetadata = {
    ipAddress,
    userAgent,
    startTime: Date.now()
  };

  next();
};

// Wrapper function to automatically log the controller actions (this the magic of Claude Ai)
// If you don't understand this code, don't blame me :)
export const withAudit = (action: AuditAction, getResourceInfo?: ResourceInfoExtractor) => {
  return (
    controller: (req: Request, res: Response, next?: NextFunction) => Promise<any>
  ) => {
    return async (req: Request, res: Response, next?: NextFunction) => {
      let status: OperationStatus = OperationStatus.SUCCESS;
      let errorMessage: string | undefined;
      let resourceInfo: any = {};
      let responseData: any;

      // Store original json method to capture response
      const originalJson = res.json.bind(res);

      // Override json to capture response data
      res.json = function (data: any) {
        responseData = data;
        return originalJson(data);
      };

      try {
        // Execute the controller
        await controller(req, res, next);

        // Determine status from response code
        if (res.statusCode >= 400) {
          status = OperationStatus.FAILURE;
          errorMessage = responseData?.error?.details || responseData?.message || `Operation failed with status ${res.statusCode}`;
        }
      }
      catch (error: any) {
        status = OperationStatus.FAILURE;
        errorMessage = error.message;
        throw error; // Re-throw for error handler
      }
      finally {
        // Only log if user is authenticated
        // logger.debug(`User id: ${req.user?.userId} - Audit: ${req.auditMetadata}`)
        if (req.user?.userId && req.auditMetadata) {
          try {
            // Extract resource information
            if (getResourceInfo) {
              const info = await getResourceInfo(req, responseData?.data);
              resourceInfo = info || {};
            }
            // logger.debug(`Path: ${req.originalUrl} - Info: ${JSON.stringify(resourceInfo)}`);
            const duration = Date.now() - req.auditMetadata.startTime;
            // logger.debug(`Path: ${req.originalUrl} - Details: ${JSON.stringify(details)}`);
            let auditDetails;
            let notifyDetails;

            // Check if this is a bulk operation
            if(resourceInfo.bulkOperations && Array.isArray(resourceInfo.bulkOperations)) {
              const bulkParamsArray: BulkAuditLogParamsType[] = resourceInfo.bulkOperations.map((op: any) => {
                const { metadata, ...rest } = op.details;

                return {
                  resourceId: op.resourceId,
                  resourceName: op.resourceName,
                  details: {
                    ...rest,
                    metadata: {
                      ...metadata,
                      duration,
                      statusCode: res.statusCode,
                      method: req.method,
                    },
                  },
                  orgId: new Types.ObjectId(req.user?.orgId)
                };
              });

              const commonParams: BulkAuditLogCommonParamsType = {
                userId: req.user.userId,
                action,
                resourceType: getResourceTypeFromAction(action),
                status,
                ipAddress: req.auditMetadata!.ipAddress,
                userAgent: req.auditMetadata!.userAgent,
                ...(errorMessage && { errorMessage })
              };

              // Emit notifications for non-skipped operations
              resourceInfo.bulkOperations.forEach((op: any) => {
                const { metadata, ...rest } = op.details;

                if(metadata.status !== 'skipped') {
                  try {
                    const updatedAction = metadata.status === 'updated' ? AuditAction.PERMISSION_UPDATE : action;

                    notificationEventEmitter.emitAuditCreated({
                      userId: req?.user?.userId!,
                      action: updatedAction,
                      resourceType: getResourceTypeFromAction(updatedAction),
                      resourceId: op.resourceId,
                      resourceName: op.resourceName,
                      status,
                      details: {
                        ...rest,
                        metadata: {
                          ...metadata,
                          duration,
                          statusCode: res.statusCode,
                          method: req.method,
                        }
                      },
                      timestamp: new Date()
                    });
                  } 
                  catch(eventError: any) {
                    logger.error('Failed to emit audit:created event:', eventError.message);
                  }
                }
              });

              // Create bulk audit logs only if not super-admin
              if(bulkParamsArray.length > 0 && req.user?.role !== 'super-admin') {
                await createBulkAuditLog(bulkParamsArray, commonParams);
              }
            }
            else {
              // Build details object
              auditDetails = {
                ...resourceInfo.details,
                duration,
                statusCode: res.statusCode,
                method: req.method,
                orgId: new Types.ObjectId(req.user?.orgId)
              };

              notifyDetails = { ...resourceInfo.details };

              // Bypassing for the super-admin create a audit log for the operations related to the organsisation and logins
              if (
                req?.user?.role !== 'super-admin' ||
                auditDetails?.metadata?.resourceType === ResourceType.ORGANISATION ||
                auditDetails?.metadata?.resourceType === ResourceType.AUTH
              ) {
                // Use the appropriate service function based on action type
                await logActionUsingService(
                  action,
                  req.user.userId,
                  resourceInfo.resourceId,
                  resourceInfo.resourceName,
                  auditDetails,
                  status,
                  req.auditMetadata.ipAddress,
                  req.auditMetadata.userAgent,
                  errorMessage
                );
              }

              // Emit audit:created event
              try {
                if (auditDetails?.metadata?.resourceType === ResourceType.AUTH) {
                  notifyDetails = {
                    ...notifyDetails,
                    ipAddress: req.auditMetadata!.ipAddress,
                    userAgent: req.auditMetadata!.userAgent
                  }
                }

                // logger.debug('Email notify content details: ', notifyDetails);

                notificationEventEmitter.emitAuditCreated({
                  userId: req.user.userId,
                  action,
                  resourceType: getResourceTypeFromAction(action),
                  resourceId: resourceInfo.resourceId,
                  resourceName: resourceInfo.resourceName,
                  status,
                  details: notifyDetails,
                  timestamp: new Date()
                });
              }
              catch (eventError: any) {
                logger.error('Failed to emit audit:created event:', eventError.message);
              }
            }

          }
          catch (auditError: any) {
            // Never let audit logging break the response
            console.error('Audit logging failed:', auditError);
          }
        }
      }
    };
  };
};


// Helper function to log action using appropriate service function
const logActionUsingService = async (
  action: AuditAction,
  userId: Types.ObjectId,
  resourceId?: Types.ObjectId,
  resourceName?: string,
  details?: any,
  status: OperationStatus = OperationStatus.SUCCESS,
  ipAddress?: string,
  userAgent?: string,
  errorMessage?: string
): Promise<any> => {
  let resourceType: ResourceType;
  let finalResourceId: Types.ObjectId | undefined = resourceId;
  let finalResourceName: string | undefined = resourceName;

  if (action.startsWith('FILE_')) {
    resourceType = ResourceType.FILE;
    finalResourceName = resourceName || 'Unknown File';
  }
  else if (action.startsWith('FOLDER_')) {
    resourceType = ResourceType.FOLDER;
    finalResourceName = resourceName || 'Unknown Folder';
  }
  else if (action.startsWith('USER_')) {
    resourceType = ResourceType.USER;
    finalResourceName = resourceName || 'Unknown User';
  }
  else if (action.startsWith('PERMISSION_')) {
    resourceType = ResourceType.PERMISSION;
    finalResourceName = resourceName;
  }
  else if (action.startsWith('LOGIN') || action.startsWith('LOGOUT') || action.startsWith('TOKEN')) {
    resourceType = ResourceType.AUTH;
    finalResourceId = undefined;
    finalResourceName = undefined;
  }
  else if (action.startsWith('ORGANISATION_')) {
    resourceType = ResourceType.ORGANISATION;
    finalResourceName = resourceName || 'Unknown Organisation';
  }
  else {
    resourceType = getResourceTypeFromAction(action);
    if ([ResourceType.FILE, ResourceType.FOLDER, ResourceType.USER, ResourceType.ORGANISATION].includes(resourceType)) {
      finalResourceName = resourceName || `Unknown ${resourceType.charAt(0) + resourceType.slice(1).toLowerCase()}`;
    }
  }

  const params: AuditLogParamsType = {
    userId,
    action,
    resourceType,
    resourceId: finalResourceId ? new Types.ObjectId(finalResourceId) : null,
    details: details || {},
    status,
    ...(ipAddress && { ipAddress }),
    ...(userAgent && { userAgent }),
    ...(errorMessage && { errorMessage }),
    ...(finalResourceName && { resourceName: finalResourceName }),
  };

  await createAuditLog(params);
};

// Helper to determine resource type from action
const getResourceTypeFromAction = (action: AuditAction): ResourceType => {
  if (action.startsWith('FILE_')) return ResourceType.FILE;
  if (action.startsWith('FOLDER_')) return ResourceType.FOLDER;
  if (action.startsWith('USER_')) return ResourceType.USER;
  if (action.startsWith('PERMISSION_')) return ResourceType.PERMISSION;
  if (action.startsWith('ORGANISATION_')) return ResourceType.ORGANISATION;
  return ResourceType.AUTH;
};