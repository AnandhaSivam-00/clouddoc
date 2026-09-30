import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks.ts';
import { getNotifications } from '../../../features/notify/notifyApi.ts';
import { authUser } from '../../../features/auth/authSlice.ts';
import { NotificationList } from './NotificationList.tsx';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../../../components/ui/popover';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../../components/ui/tabs';
import { toast } from '../../../components/ui/sonner';
import { GlassBellIcon } from '../../../assets/Icons/Icons.tsx';

interface Props {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const NotificationsLayout: React.FC<Props> = ({ children, open: controlledOpen, onOpenChange: setControlledOpen }) => {
  const dispatch = useAppDispatch();
  const { 
    notifications, 
    newNotifications, 
    loading, 
    hasMore, 
    totalMessages,
    page,
    error ,
    message
  } = useAppSelector((state) => state.notify);
  const user = useAppSelector(authUser);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = setControlledOpen ?? setUncontrolledOpen;

  // Initial fetch
  useEffect(() => {
    if(open && notifications.length === 0 && !loading) {
      try {
        dispatch(getNotifications({ page: 0, limit: 5 }));
      }
      catch(err) {
        toast.error(message || 'An error occurred');
      }
    }
  }, [open, notifications.length, dispatch, error]);

  const handleLoadMore = () => {
    if(!loading && hasMore) {
      try {
        dispatch(getNotifications({ page: page + 1, limit: 5 }));
      }
      catch(err) {
        toast.error(message || 'An error occurred');
      }
    }
  };

  // Close the container when the outside clicks happen
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const popoverElement = document.querySelector('[data-notification-popover]');
      if(popoverElement && !popoverElement.contains(event.target as Node)) {
        setOpen(false);
      }

      if(open) {
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
      }
    };
  }, [open, setOpen]);

  // Close on scroll outside the container
  useEffect(() => {
    const handleScroll = (event: Event) => {
      if(event.target === document || event.target === document.documentElement || event.target === document.body) {
      const popoverElement = document.querySelector('[data-notification-popover]');
      
      // Only close if popover exists and we're scrolling the page
      if(popoverElement && open) {
        setOpen(false);
      }
    }
    };

    if(open) {
      // Listen for scroll events on the window. 
      // Scroll events on elements (like our notification list) do not bubble, so they won't trigger this listener.
      window.addEventListener('scroll', handleScroll, true);
      return () => window.removeEventListener('scroll', handleScroll, true);
    }
  }, [open, setOpen]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent 
        data-notification-popover
        className="w-[calc(100vw-4rem)] sm:w-[380px] max-w-[380px] p-0 bg-[#1a1a2e]/90 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 select-none ml-2 sm:ml-0" 
        align="end"
        sideOffset={10}
        side="bottom"
      >
          <Tabs defaultValue="new" className="w-full flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-white/10 relative">
               <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-md! bg-white/20!"
                    // style={{ backgroundColor: '#FF7619' }}
                  >
                    <GlassBellIcon width={24} height={24} />
                  </div>
                  <span className="text-lg font-bold text-white">Notifications</span>
                  {/* Close button for mobile */}
                  <button
                    onClick={() => setOpen(false)}
                    className="sm:hidden absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                    aria-label="Close notifications"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              
              <TabsList className="w-full bg-black/20 p-1 rounded-lg border border-white/5">
                <TabsTrigger 
                  value="new"
                  className="flex-1 rounded-lg! data-[state=active]:bg-[#FF7619] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-200 cursor-pointer"
                >
                  New
                  <span className="ml-2 text-xs bg-white/20 text-white px-1.5 py-0.5 rounded-full">
                     {newNotifications.length}
                  </span>
                </TabsTrigger>
                <TabsTrigger 
                  value="old"
                  className="flex-1 rounded-lg! data-[state=active]:bg-[#FF7619] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-200 cursor-pointer"
                >
                  History
                  <span className="ml-2 text-xs bg-white/20 text-white px-1.5 py-0.5 rounded-full">
                    {loading && totalMessages === 0 ? '-' : totalMessages}
                  </span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="new" className="m-0 min-h-[100px]">
               <NotificationList 
                  notifications={newNotifications} 
                  loading={false}
                  id='new' 
                />
            </TabsContent>
            <TabsContent value="old" className="m-0 min-h-[100px]">
               <NotificationList 
                  notifications={notifications} 
                  loading={loading} 
                  hasMore={hasMore}
                  onLoadMore={handleLoadMore}
                  id='old'
               />
            </TabsContent>
          </Tabs>
      </PopoverContent>
    </Popover>
  );
}