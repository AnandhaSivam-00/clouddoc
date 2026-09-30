import { CheckIcon, ChevronDown, Clock, Filter, Search } from 'lucide-react';
import { FC, useEffect, useState } from 'react'
import { formatActionName, getActionStyle } from '../../../utils';
import { getActionIcon } from '../../activitylogs-management';
import { Badge } from '../../../components/ui/badge';
import LiveTime from '../../../components/LiveTime';
import { getInitials } from '../../../utils/textFormattor';
import { ActivityDataType } from '../../../features/super-admin/activity/activityTypes';
import { formatTimestamp } from '../../../utils/datetimeFormattor';
import { Organisation } from '../../../features/super-admin/organisation/organisationTypes';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@radix-ui/react-dropdown-menu';
import { cn } from '../../../components/ui/utils';
import { useIsMobile } from '../../../components/ui/use-mobile';
import Pagination from '../../../components/ui/pagination';
import { useAppDispatch } from '../../../hooks/redux-hooks';
import { getActivities } from '../../../features/super-admin/activity/activityApit';
import { toast } from 'sonner';
import { errorToastStyle } from '../../../utils/toastBgColors';

type RecentAdminActivitiesProps = {
    organisations: Organisation[]
}


const RecentAdminActivities: FC<RecentAdminActivitiesProps> = (props) => {
    const { organisations } = props
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(10)
    const [orgId, setOrgId] = useState("")
    const [orgName, setOrgName] = useState("All")
    const [adminLogs, setAdminLogs] = useState<ActivityDataType[]>([])
    const [pagination, setPagination] = useState({totalPages:0})


    const dispatch = useAppDispatch()

    useEffect(() => {
        getAdminActivities(limit, page, orgId)
    }, [limit, page, orgId])


    const getAdminActivities = async (
        limit?: number,
        page?: number,
        orgId?: string
    ) => {
        const role = "admin"

        // 🔥 Calculate last 3 hours
        const endDate = new Date()
        const startDate = new Date(Date.now() - 10 * 60 * 60 * 1000)

        const res = await dispatch(
            getActivities({
                limit,
                page,
                role,
                startDate: startDate,
                endDate: endDate,
                ...(orgId && { orgId }),
            })
        )

        if (getActivities.fulfilled.match(res)) {
            const adminsActivity = res.payload.logs
            setAdminLogs(adminsActivity)
            setPagination(res.payload.pagination)
        }

        if (getActivities.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }
    }


    const isMobile = useIsMobile()
    return (
        <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50"></div>
            <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
                <div className={`p-6 border-b border-white/10 flex justify-between ${isMobile ? 'flex-col gap-3':"flex-row"}`}>
                    <div>
                        <h2 className="text-lg font-semibold text-white">Recent Admin's Activities</h2>
                        <p className="text-sm text-gray-400 mt-1">
                            {adminLogs?.length
                                ? `${adminLogs.length} activities in the past 10 hours`
                                : "No activities in the past 10 hours"}
                        </p>
                    </div>
                    <div className='flex gap-2'>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                className={`${isMobile ? 'flex-1 h-9 text-xs px-2 min-w-0' : 'w-32 h-11'} bg-white/5 border border-white/10 text-[var(--theme-text-primary)] rounded-xl flex items-center gap-2 hover:bg-white/10 overflow-hidden`}
                            >
                                <span className="truncate pl-2 text-xs">Limit</span>
                                <span className="text-xs">{limit}</span>
                                <ChevronDown
                                    className="ml-auto w-4 h-4 opacity-60 mr-2" />
                            </DropdownMenuTrigger>

                            <DropdownMenuContent
                                align="start"
                                className="bg-[#1a1a2e] border border-white/10 text-white min-w-[120px] max-h-60 overflow-y-auto z-50 rounded-lg"
                            >
                                {[5, 10, 20, 50, 100].map((value) => (
                                    <DropdownMenuItem
                                        key={value}
                                        onClick={() => {
                                            setLimit(value)
                                            setPage(1)   // 👈 reset page
                                        }}

                                        className={cn(
                                            "flex justify-between cursor-pointer p-2 ",
                                            limit === value && "bg-white/10 text-orange-400 "
                                        )}
                                    >
                                        {value}
                                        {limit === value && <CheckIcon className="w-4 h-4" />}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                </div>

                <div className="divide-y divide-white/5">
                    {adminLogs?.length === 0 ? (
                        <div className="p-8 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                                <Search className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-white mb-2">No Activities Found</h3>

                        </div>
                    ) : (
                        adminLogs?.map((activity) => {
                            const style = getActionStyle(activity.action);
                            return (
                                <button
                                    key={activity._id}
                                    className="p-5 hover:bg-white/5 transition-all group/item cursor-pointer w-full"
                                    onClick={() => {
                                        console.log('Activity details:', activity);
                                        //  setShowDrawer(true)
                                        //  setSelectedCA(activity)
                                        // TODO: Add activity detail modal or navigation
                                    }}
                                >
                                    <div className="flex items-center gap-4">
                                        <div
                                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                            style={{ backgroundColor: style.bg, border: `1px solid ${style.border}` }}
                                        >
                                            <div style={{ color: style.color }}>
                                                {getActionIcon(activity.action)}
                                            </div>
                                        </div>

                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1  ">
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
                                            <div className="flex items-center gap-2 mb-1">
                                                <p className="text-xs text-gray-400">
                                                    Resource: {activity.resourceType} • IP: {activity.ipAddress}
                                                    {activity.details?.metadata?.targetUserId && (
                                                        <span> • Target: {activity.details.metadata.targetUserId.slice(-8)}</span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center flex-col justify-center gap-2 text-xs text-gray-400">
                                            <div className="flex items-center gap-1.5">
                                                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center text-white text-xs">
                                                    {getInitials(activity?.user?.firstName ? activity?.user?.firstName.charAt(0) : activity?.user.name)}
                                                </div>
                                                {/* <span className="hidden md:block max-w-[120px] truncate">{activity.userId.firstName?.charAt(0)}</span> */}
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Clock className="w-3 h-3" />
                                                <span><LiveTime date={activity?.timestamp} formatter={formatTimestamp} /></span>
                                            </div>
                                        </div>
                                    </div>

                                </button>
                            );
                        })
                    )}
                </div>
                <Pagination className='m-3' currentPage={page} onPageChange={setPage} totalPages={pagination.totalPages} />
            </div>
        </div>
    )
}

export default RecentAdminActivities