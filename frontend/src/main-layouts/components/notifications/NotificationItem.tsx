import React, { useState } from 'react';
import { Mail, Bell, FileText, Check, X, Clock, User, ChevronDown, ChevronUp } from 'lucide-react';

import { NotificationItem as NotificationItemType } from '../../../features/notify/notifyTypes';

import LiveTime from '../../../components/LiveTime';

import { getInitials } from '../../../utils/textFormattor';
import { formatTimestamp } from '../../../utils/datetimeFormattor';

interface Props {
  notification: NotificationItemType;
}

export const NotificationItem: React.FC<Props> = ({ notification }) => {
  const [expanded, setExpanded] = useState(false);

  const getNotificationIcon = (action: string) => {
    if(action.includes('SHARE')) {
      return <FileText className="w-5 h-5 text-blue-400" />;
    } 
    else if(action.includes('GRANT')) {
      return <Check className="w-5 h-5 text-green-400" />;
    } 
    else if(action.includes('UPDATE')) {
      return <Bell className="w-5 h-5 text-orange-400" />;
    }
    else if(action.includes('REVOKE')) {
      return <X className="w-5 h-5 text-red-400" />;
    }
    else {
      return <Mail className="w-5 h-5 text-gray-400" />;
    }
  };

  const getNotificationColor = (action: string) => {
    if(action.includes('SHARE')) {
      return 'from-blue-500/20 to-cyan-500/20';
    } 
    else if(action.includes('GRANT')) {
      return 'from-blue-500/20 to-cyan-500/20';
    } 
    else if(action.includes('UPDATE')) {
      return 'from-orange-500/20 to-orange-600/20';
    }
    else if(action.includes('REVOKE')) {
      return 'from-red-500/20 to-red-600/20';
    }
    else {
      return 'from-gray-500/20 to-gray-600/20';
    }
  };

  return (
    <div
      className="p-3 border-b border-white/5 hover:bg-white/5 transition-colors duration-300 group last:border-b-0"
    >
      {/* Main Content Row */}
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${getNotificationColor(notification.action)} flex items-center justify-center shrink-0`}>
          {getNotificationIcon(notification.action)}
        </div>

        {/* Text Content */}
        <div className="flex-1 min-w-0">
          {/* Title Row */}
          <div className="flex items-center justify-between mb-1">
            <h6 className="text-sm font-normal text-gray-300 text-wrap">
              {notification.message?.notifyMessage}
            </h6>
            <div className="flex justify-center items-start gap-1 ml-3">
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-[#FF7619] hover:text-[#FF7619]/80 pt-0! p-1 rounded hover:bg-orange-50"
              >
                {expanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Sender */}
          <div className="w-full flex justify-between items-center gap-2 mt-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center">
                <span className="text-white text-[8px] font-medium">
                  {getInitials(notification.performerName)}
                </span>
              </div>
              <span className="text-xs text-gray-500">{notification.performerName}</span>
            </div>
            <span className="text-xs text-gray-400"><LiveTime date={notification.timestamp} formatter={formatTimestamp} /></span>
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="mt-3 ml-11 transition-all duration-500">
          <div className="bg-gradient-to-br from-[#FF7619]/5 to-orange-600/5 rounded-lg p-3 border border-[#FF7619]/20">
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="w-3 h-3 text-gray-400" />
                <span className="text-gray-400">
                  <strong>Received:</strong> {new Date(notification.timestamp).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-3 h-3 text-gray-400" />
                <span className="text-gray-400">
                  <strong>From:</strong> {notification.performerName}
                </span>
              </div>
              {/* <div className="pt-2">
                <p className="text-gray-700 leading-relaxed">{notification.message}</p>
              </div> */}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
