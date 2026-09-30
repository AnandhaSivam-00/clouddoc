import { EventEmitter } from 'events';

import { AuditCreatedEventPayload, NotificationEventPayload } from './types';

import { EventTypes } from '../utils/enums/events.enum';

class NotificationEventEmitter extends EventEmitter {
    emitAuditCreated(payload: AuditCreatedEventPayload): boolean {
        return this.emit(EventTypes.AUDIT_CREATED, payload);
    }

    emitNotificationSend(payload: NotificationEventPayload): boolean {
        return this.emit(EventTypes.NOTIFICATION_SEND, payload);
    }

    onAuditCreated(listener: (payload: AuditCreatedEventPayload) => void): this {
        return this.on(EventTypes.AUDIT_CREATED, listener);
    }

    onNotificationSend(listener: (payload: NotificationEventPayload) => void): this {
        return this.on(EventTypes.NOTIFICATION_SEND, listener);
    }
}

export const notificationEventEmitter = new NotificationEventEmitter();

notificationEventEmitter.setMaxListeners(Number(process.env.WEBSOCKET_MAX_LISTENERS) || 100)
