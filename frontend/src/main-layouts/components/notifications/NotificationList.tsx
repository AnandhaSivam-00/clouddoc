import { useEffect, useRef } from 'react';
import { Loader } from 'lucide-react';
import { NotificationItem as NotificationItemType } from '../../../features/notify/notifyTypes';
import { NotificationItem } from './NotificationItem';
import { ScrollArea } from '../../../components/ui/scroll-area';
import CustomLoadingSpinner from '../../../components/CustomLoadingSpinner';
import NoDataFound from '../../../components/NoDataFound';

interface Props {
  notifications: NotificationItemType[];
  loading: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  id: string
}

export const NotificationList: React.FC<Props> = ({ notifications, loading, hasMore, onLoadMore, id }) => {
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
        if(entries[0].isIntersecting && hasMore && !loading && onLoadMore) {
          onLoadMore();
        }
      },
      { threshold: 1.0 }
    );

    if(observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if(observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, loading, onLoadMore]);

  if(loading && notifications.length === 0) {
    return (
      <CustomLoadingSpinner
        isTable={false}
        loading={loading}
      />
    );
  }

  if(notifications.length === 0) {
    return (
      <NoDataFound
        isTable={false}
        loading={loading}
        dataLength={notifications.length}
        customText="No notifications found"
      />
    );
  }

  return (
    <ScrollArea
      className="h-[320px]! bg-transparent rounded-md"
    >
      <div className="h-[320px]! px-2">
        {notifications.map((notification) => (
          <NotificationItem key={notification.id} notification={notification} />
        ))}
        
        {/* Sentinel for infinite scroll */}
        {hasMore && (
            <div ref={id === 'old' ? observerTarget : null} className="h-8 w-full flex items-center justify-center mt-2 mb-2">
                {loading && <Loader className="w-4 h-4 animate-spin text-[#FF7619]" />}
            </div>
        )}

        {/* End of list message */}
        {!hasMore && notifications.length > 0 && (
          <div className="text-center py-4 text-xs text-gray-500">
            No future notifications hacked
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
