import React, { useEffect, useState } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../../components/ui/dropdown-menu';
import { Check, CheckIcon, ChevronDown, Clock, Filter, Search } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { setSelectedActivity } from '../../../features/super-admin/activity/activitySlice';
import { getActionIcon } from '..';
import { formatActionName, getActionStyle } from '../../../utils';
import { Badge } from '../../../components/ui/badge';
import { getInitials } from '../../../utils/textFormattor';
import { formatTimestamp } from '../../../utils/datetimeFormattor';
import { cn } from '../../../components/ui/utils';
import { ActivityDataType } from '../../../features/super-admin/activity/activityTypes';
import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks';
import { getActivities } from '../../../features/super-admin/activity/activityApit';
import { useIsMobile } from '../../../components/ui/use-mobile';
import { getThemeColor } from '../../../styles/theme';
import LiveTime from '../../../components/LiveTime';
import { organisationDetails } from '../../../features/super-admin/organisation/organisationSlice';
import { getOrganisations } from '../../../features/super-admin/organisation/organisationApi';

interface ActivityListProps {
    filteredActions: ActivityDataType[],
    filterType: string,
    setFilterType: React.Dispatch<React.SetStateAction<string>>,
    orgId: string,
    dateRange: string,
    setActivities: React.Dispatch<React.SetStateAction<any>>,
    page: number,
    limit: number,
    setLimit: React.Dispatch<React.SetStateAction<number>>
    setPage: React.Dispatch<React.SetStateAction<number>>,
    searchQuery: string,
    setSearchQuery: React.Dispatch<React.SetStateAction<string>>,
    setShowDrawer: React.Dispatch<React.SetStateAction<boolean>>

}
const actionsByType = [
    { _id: "LOGIN_SUCCESS" },
    { _id: "PERMISSION_GRANT" },
    { _id: "PERMISSION_DENIED" },
    { _id: "PERMISSION_REVOKE" },
    { _id: "FOLDER_CREATE" },
    { _id: "FILE_SHARE" },
    { _id: "USER_CREATE" },
    { _id: "ORGANISATION_UPDATE" },
    { _id: "ORGANISATION_CREATE" },
    { _id: "ORGANISATION_DELETE" },
    { _id: "USER_DELETE" },
    { _id: "FOLDER_RENAME" }

]


const ActivityList: React.FC<ActivityListProps> = (props) => {
    const { filteredActions, filterType, setFilterType, dateRange, setActivities, limit, page, setLimit, setPage, searchQuery, setSearchQuery, setShowDrawer } = props
    const dispatch = useAppDispatch()
    const isMobile = useIsMobile()
    const [expandedActivityId, setExpandedActivityId] = useState<string | null>(null)
    const organisations = useAppSelector(organisationDetails)
    const [orgId, setOrgId] = useState("")
    const [orgName, setOrgName] = useState("All")

    useEffect(() => {
        dispatch(getOrganisations());
    }, []); // runs once

    useEffect(() => {
        getActivitesByActions(filterType, page, limit);
    }, [page, limit, filterType, dateRange, orgId]);


    const getActivitesByActions = async (filterType: string, page?: number, limit?: number) => {
        const endDate = new Date();
        endDate.setHours(23, 59, 59, 999);

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - Number(dateRange));
        startDate.setHours(0, 0, 0, 0);

        const res = await dispatch(
            getActivities({
                action: filterType === "all" ? undefined : filterType,
                ...(page !== undefined && { page }),
                ...(limit !== undefined && { limit }),
                ...(orgId && { orgId }), // ✅ now actually used
                startDate,
                endDate
            })
        );

        if (getActivities.fulfilled.match(res)) {
            setActivities({
                logs: res.payload.logs,
                pagination: res.payload.pagination
            });
        }
    };
    return (
        <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50"></div>
            <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl border border-white/10 ">
                <div className={`p-6 border-b border-white/10 w-full flex ${isMobile ? 'flex-col gap-4' : 'justify-between'}`}>
                    <div>
                        <h2 className="text-lg font-semibold text-white">Recent Activities</h2>
                        <p className="text-sm text-gray-400 mt-1">{filteredActions?.length} activities found</p>
                    </div>
                    <div>
                        {/*Filter Bar */}
                        <div className={`flex gap-3 ${isMobile ? 'flex-col' : 'flex-wrap'} w-full ${isMobile ? '' : 'justify-end'}`}>
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    className={`${isMobile ? 'flex-1 h-9 text-xs px-2 min-w-0' : 'w-32 h-11'} bg-white/5 border border-white/10 text-[var(--theme-text-primary)] rounded-xl flex items-center gap-2 hover:bg-white/10 `}
                                >
                                    <span className="pl-2"><Filter className='w-4 h-4' /></span>
                                    <span className="text-xs truncate">{orgName === "All" ? "By Org" : orgName}</span>
                                    <ChevronDown
                                        className="ml-auto w-4 h-4 opacity-60 mr-2" />
                                </DropdownMenuTrigger>

                                <DropdownMenuContent
                                    align="start"
                                    className="bg-[#1a1a2e] border border-white/10 text-white min-w-[120px] max-h-60 overflow-y-auto z-50 rounded-lg"
                                >
                                    <DropdownMenuItem key={"all"}
                                        onClick={() => {
                                            setOrgName("All")
                                            setOrgId("")
                                            setPage(1)
                                        }}
                                        className={cn(
                                            "flex justify-between cursor-pointer p-2 items-center",
                                            orgId === "all" && "bg-white/10 text-orange-400 "
                                        )}>
                                        All
                                        {orgId === "all" && <CheckIcon className="w-4 h-4" />}
                                    </DropdownMenuItem>
                                    {organisations?.map((value) => (
                                        <DropdownMenuItem
                                            key={value._id}
                                            onClick={() => {
                                                setOrgId(value._id)
                                                setOrgName(value.name)
                                                setPage(1)
                                            }}
                                            className={cn(
                                                "flex justify-between cursor-pointer p-2 gap-3 items-center",
                                                orgId === value._id && "bg-white/10 text-orange-400 "
                                            )}
                                        >
                                            {value.name}
                                            {orgId === value._id && <CheckIcon className="w-4 h-4" />}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    className={`${isMobile ? 'w-full' : 'w-[180px]'} h-12 px-4 bg-[#1a1a2e]/60 border border-${getThemeColor("white")}/20  text-white rounded-xl flex items-center gap-2 hover:bg-white/5 justify-center`}
                                >
                                    <Filter className="w-4 h-4" />

                                    <span className="text-sm truncate">
                                        {filterType === "all"
                                            ? "All Activities"
                                            : formatActionName(filterType)}
                                    </span>

                                    <ChevronDown className="ml-auto w-4 h-4 text-white/60" />
                                </DropdownMenuTrigger>

                                <DropdownMenuContent
                                    align="start"
                                    className="bg-[#1a1a2e] border border-white/10 text-white min-w-[220px] max-h-[350px] overflow-y-auto light-scrollbar"
                                >
                                    {/* All */}
                                    <DropdownMenuItem
                                        onClick={() => {
                                            setFilterType("all");
                                            getActivitesByActions("all", page, limit);
                                        }}
                                        className={filterType === "all" ? "bg-white/10 text-orange-400" : ""}
                                    >
                                        All Activities
                                    </DropdownMenuItem>

                                    <DropdownMenuSeparator className="bg-white/10" />

                                    {/* Dynamic actions */}
                                    {actionsByType.map((actionType) => (
                                        <DropdownMenuItem
                                            key={actionType._id}
                                            onClick={() => {
                                                setFilterType(actionType._id);
                                                getActivitesByActions(actionType._id, page, limit);
                                            }}
                                            className={cn(
                                                "cursor-pointer",
                                                filterType === actionType._id &&
                                                "bg-white/10 text-orange-400"
                                            )}
                                        >
                                            {formatActionName(actionType._id)}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <div className="flex justify-between items-center ">
                                <div className="flex items-center gap-2">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            className={`h-12 px-3 bg-[#1a1a2e]/60 border border-${getThemeColor("white")}/20 text-white rounded-lg flex items-center gap-2 text-sm hover:bg-white/5 ${isMobile ? 'flex-1 justify-center' : ''}`}
                                        >
                                            Limit {limit}
                                            <ChevronDown className="w-3.5 h-3.5 text-white/60" />
                                        </DropdownMenuTrigger>

                                        <DropdownMenuContent
                                            align="start"
                                            className=" bg-[#1a1a2e] border border-white/10 text-white min-w-[80px] max-h-[220px] overflow-y-auto light-scrollbar"
                                        >
                                            {[5, 10, 20, 50, 100].map((value) => (
                                                <DropdownMenuItem
                                                    key={value}
                                                    onClick={() => {
                                                        setLimit(value);
                                                        setPage(1); // reset page
                                                    }}
                                                    className={cn(
                                                        "cursor-pointer text-sm",
                                                        limit === value && "bg-white/10 text-orange-400"
                                                    )}
                                                >
                                                    {value}
                                                    {limit === value && (
                                                        <Check className="ml-auto w-4 h-4" />
                                                    )}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>

                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="divide-y divide-white/5">
                    {filteredActions?.length === 0 ? (
                        <div className="p-8 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                                <Search className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-white mb-2">No Activities Found</h3>
                            <p className="text-gray-400 text-sm">
                                {searchQuery || filterType !== 'all'
                                    ? 'Try adjusting your search or filter criteria'
                                    : 'No activities available for the selected time period'
                                }
                            </p>
                            {(searchQuery || filterType !== 'all') && (
                                <Button
                                    onClick={() => {
                                        setSearchQuery('');
                                        setFilterType('all');
                                        getActivitesByActions("all")
                                    }}
                                    variant="outline"
                                    className="mt-4 border-white/10 text-gray-300 hover:bg-white/10"
                                >
                                    Clear Filters
                                </Button>
                            )}
                        </div>
                    ) : (
                        filteredActions?.map((activity) => {
                            const style = getActionStyle(activity.action);
                            const activityId = activity._id;
                            const isExpanded = expandedActivityId === activityId;

                            return (
                                <div key={activity._id} className="hover:bg-white/5 transition-all">
                                    {isMobile ? (
                                        // Mobile Expandable Card Layout
                                        <div>
                                            {/* Compact Header */}
                                            <div
                                                className="p-4 cursor-pointer flex items-center justify-between"
                                                onClick={() => setExpandedActivityId(isExpanded ? null : activityId)}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                                                        style={{ backgroundColor: style.bg, border: `1px solid ${style.border}` }}
                                                    >
                                                        <div style={{ color: style.color }}>
                                                            {getActionIcon(activity.action)}
                                                        </div>
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <p className="text-white text-sm font-medium truncate">{formatActionName(activity.action)}</p>
                                                            <Badge
                                                                className="capitalize text-xs shrink-0"
                                                                style={{
                                                                    backgroundColor: style.bg,
                                                                    color: style.color,
                                                                    borderColor: style.border
                                                                }}
                                                            >
                                                                {activity.status}
                                                            </Badge>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-xs text-gray-400">
                                                            <Clock className="w-3 h-3" />
                                                            <span><LiveTime date={activity?.timestamp} formatter={formatTimestamp} /></span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <svg
                                                    className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </div>

                                            {/* Expanded Details */}
                                            {isExpanded && (
                                                <div className="px-4 pb-4 space-y-3 border-t border-white/10 pt-3">
                                                    <div className="text-xs text-gray-400">
                                                        <span className="font-medium">Resource:</span> {activity.resourceType}
                                                    </div>
                                                    <div className="text-xs text-gray-400">
                                                        <span className="font-medium">IP Address:</span> {activity.ipAddress}
                                                    </div>
                                                    {activity.details?.metadata?.targetUserId && (
                                                        <div className="text-xs text-gray-400">
                                                            <span className="font-medium">Target:</span> {activity.details.metadata.targetUserId.slice(-8)}
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-2 text-xs text-gray-400">
                                                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center text-white text-xs">
                                                            {getInitials(activity?.user?.firstName ? activity?.user?.firstName.charAt(0) : activity?.user?.name)}
                                                        </div>
                                                        <span className="font-medium">User:</span> {activity.user.firstName}
                                                    </div>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setShowDrawer(true);
                                                            dispatch(setSelectedActivity(activity));
                                                        }}
                                                        className="mt-2 text-xs bg-emerald-500/20 text-blue-400 px-3 py-2 rounded border border-blue-500/30 hover:bg-emerald-500/30 transition-colors w-full"
                                                    >
                                                        View Full Details
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        // Desktop Layout
                                        <button
                                            className="p-5 hover:bg-white/5 transition-all group/item cursor-pointer w-full"
                                            onClick={() => {
                                                setShowDrawer(true)
                                                dispatch(setSelectedActivity(activity))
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

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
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

                                                <div className="flex items-center gap-6 text-xs text-gray-400">
                                                    <div className="flex items-center gap-1.5">
                                                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center text-white text-xs">
                                                            {getInitials(activity?.user?.firstName ? activity?.user?.firstName.charAt(0) : activity?.user?.name)}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <Clock className="w-3 h-3" />
                                                        <span><LiveTime date={activity?.timestamp} formatter={formatTimestamp} /></span>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    )
}

export default ActivityList