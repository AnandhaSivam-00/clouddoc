import React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { useAppDispatch } from '../../../hooks/redux-hooks';
import { formatActionName, getActionStyle } from '../../../utils/index';
import { Badge } from '../../../components/ui/badge';
import { getInitials } from '../../../utils/textFormattor';
import { formatTimestamp } from '../../../utils/datetimeFormattor';
import { Clock } from 'lucide-react';
import { AuditLogDashboardStats } from '../../../features/super-admin/activity/activityTypes';
import { setSelectedActivity } from '../../../features/super-admin/activity/activitySlice';
import { getActionIcon } from '..';
import LiveTime from '../../../components/LiveTime';

interface RcaProps {
    showRCA: boolean,
    setshowRCA: React.Dispatch<React.SetStateAction<boolean>>,
    stats: AuditLogDashboardStats | undefined,
    setShowDrawer: React.Dispatch<React.SetStateAction<boolean>>

}

const Rca: React.FC<RcaProps> = (props) => {
    const dispatch = useAppDispatch()
    const { setshowRCA, showRCA, stats, setShowDrawer } = props
    return (
        <Dialog open={showRCA} onOpenChange={setshowRCA}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-md max-h-2/3 overflow-scroll" style={{ scrollbarWidth: "none" }}>
                <DialogHeader>
                    <DialogTitle>Critical Actions</DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Actions that require immediate attention
                    </DialogDescription>
                </DialogHeader>


                {/* Selection cards */}
                <div className="flex flex-col gap-4 mt-4">

                    {
                        stats?.recentCriticalActions.map((activity: any) => {
                            const style = getActionStyle(activity.action);
                            return (
                                <button
                                    key={activity._id}
                                    className="p-1.5 hover:bg-white/5 transition-all group/item cursor-pointer rounded-xl"
                                    onClick={() => {
                                        console.log('Activity details:', activity);
                                        dispatch(setSelectedActivity(activity))
                                        setShowDrawer(true)
                                    }}
                                >
                                    <div className="flex items-center gap-3">
                                        <div
                                            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                                            style={{ backgroundColor: style.bg, border: `1px solid ${style.border}` }}
                                        >
                                            <div style={{ color: style.color }}>
                                                {getActionIcon(activity.action)}
                                            </div>
                                        </div>

                                        <div className="flex-1">
                                            <div className="flex  gap-2 mb-1">
                                                <p className="text-white text-sm font-medium">{formatActionName(activity.action)}</p>
                                                <Badge
                                                    className="capitalize text-xs"
                                                    style={{
                                                        backgroundColor: style.bg,
                                                        color: style.color,
                                                        borderColor: style.border
                                                    }}
                                                >
                                                    {activity.status}
                                                </Badge>
                                            </div>
                                            <div className="mb-1 text-left">
                                                <p className="text-xs text-gray-400">
                                                    Resource: {activity.resourceType} • IP: {activity.ipAddress}
                                                    {activity?.user?.firstName && (
                                                        <span className='block'> • Target: {activity?.user?.firstName}</span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 text-xs text-gray-400 flex-col">
                                            <div className="flex items-center gap-1.5">
                                                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center text-white text-xs">
                                                    {getInitials(activity?.user?.firstName?.charAt(0) || '')}
                                                </div>
                                                {/* <span className="hidden md:block max-w-[120px] truncate">{activity.userId.name.charAt(0)}</span> */}
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Clock className="w-3 h-3" />
                                                <span><LiveTime date={activity.timestamp} formatter={formatTimestamp} /></span>
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            );
                        })
                    }
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default Rca