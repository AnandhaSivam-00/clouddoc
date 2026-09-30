import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { File, Share2, Folder, LockKeyholeOpen } from "lucide-react";

import { useIsMobile } from "../components/ui/use-mobile";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

import { MetricCard } from "./components/MetricCard";
import CustomLoadingSpinner from "../components/CustomLoadingSpinner";
import TilesLayout from "./components/TilesLayout";
import CustomPermissionErrorBlock from "../components/CustomPermissionErrorBlock";

import { useAppDispatch, useAppSelector } from "../hooks/redux-hooks";

import { authUser } from "../features/auth/authSlice";
import { dashboardError, dashboardMetrics } from "../features/dashboard/dashboardSlice";

import { getUserDashboardMetrics } from "../features/dashboard/dashboardApi";

import { UserDashboardMetricsType } from "../features/dashboard/dashboardTypes";
import { allUnderscoreToSpace, captializeFirstLetter } from "../utils/textFormattor";
import { ACTION_COLOR, AXIS_STYLE, CHART_COLOR, DAYS_MAP, TOOLTIP_STYLE } from "../utils/constant";
import { formatTimestamp } from "../utils/datetimeFormattor";

export function UserDashboard() {
    const dispatch = useAppDispatch()
    const user = useAppSelector(authUser)

    const isMobile = useIsMobile();

    const { data: metricsData, loading: metricsLoading } = useAppSelector(dashboardMetrics);
    const metrics = metricsData as UserDashboardMetricsType;
    const error = useAppSelector(dashboardError);

    const [selectedWeek, setSelectedWeek] = useState<string>("0");

    useEffect(() => {
        if(user?.orgId && metrics === null) {
            dispatch(getUserDashboardMetrics({ orgId: user?.orgId }))
        }
    }, [dispatch, user?.orgId])

    // Get unique weeks from data for the dropdown
    const availableWeeks = useMemo(() => {
        if(!metrics?.activityMetrics?.weeklyActivity) return [];
        const weeks = metrics.activityMetrics.weeklyActivity.map(item => item._id.week);
        return Array.from(new Set(weeks)).sort((a, b) => a - b);
    }, [metrics?.activityMetrics?.weeklyActivity]);

    // Update selected week if current one is not available anymore
    useEffect(() => {
        if(availableWeeks.length > 0 && !availableWeeks.includes(parseInt(selectedWeek))) {
            setSelectedWeek(availableWeeks[0].toString());
        }
    }, [availableWeeks]);

    const formattedResouceActivityData = useMemo(() => {
        if(!metrics?.activityMetrics?.weeklyActivity) return [];

        const weekNum = parseInt(selectedWeek);
        const weekData = metrics.activityMetrics.weeklyActivity.filter(item => item._id.week === weekNum);

        const chartData = DAYS_MAP.map((dayName, index) => ({
            day: dayName,
            dayNum: index + 1,
            uploads: 0,
            downloads: 0,
            views: 0,
            edits: 0
        }));

        weekData.forEach(item => {
            const dayIndex = item._id.day - 1;
            if(chartData[dayIndex]) {
                chartData[dayIndex].uploads = item.uploads;
                chartData[dayIndex].downloads = item.downloads;
                chartData[dayIndex].views = item.views;
                chartData[dayIndex].edits = item.edits;
            }
        });

        return chartData;
    }, [metrics?.activityMetrics?.weeklyActivity, selectedWeek])

    const formattedCategoryData = useMemo(() => {
        const formattedCategoryData = metrics?.fileMetrics?.byCategory?.map((item) => ({
            _id: captializeFirstLetter(item._id),
            count: item.count,
        }));

        return formattedCategoryData
    }, [metrics?.fileMetrics?.byCategory])

    if(error) {
        return (
            <CustomPermissionErrorBlock
                error={error as any}
                className='w-full h-dvh!'
            />
        )
    }

    return (
        <main className="w-full min-h-screen overflow-x-hidden flex flex-col gap-y-5">
            <section className="flex flex-col gap-1 md:gap-3!">
                <p className="text-white/50 text-sm">{`WORKSPACE: ${user?.orgName || 'AREA 51'}`}</p>
                <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold text-white`}>User Dashboard</h1>
                <p className="text-white/50">{new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </section>

            {/* Basic User Details */}
            <section className="relative overflow-hidden bg-[#1a1a2e] rounded-xl p-3 border border-white/5 backdrop-blur-sm">
                <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10 flex flex-row justify-start h-full gap-x-5">
                    <div
                        className="w-13 h-13 rounded-full flex items-center justify-center text-white shadow-! shadow-gray-100! shrink-0 text-md! font-semibold"
                        style={{
                            background: 'linear-gradient(to bottom right, #FF7619, rgba(154, 24, 251, 1))',
                            boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                        }}
                    >
                        {user && (user?.firstName?.charAt(0) + user?.lastName?.charAt(0))}
                    </div>

                    <div className="flex flex-col justify-start items-start gap-x-2 gap-y-1">
                        <h1 className="text-white font-semibold text-lg">{user && (user?.title + " " + user?.firstName + " " + user?.lastName)}</h1>
                        <div className="flex flex-row justify-start items-center gap-x-2">
                            <Badge className="capitalize bg-[#3b82f6]/20! text-[#3b82f6]! border-[#3b82f6]/30!">
                                {captializeFirstLetter(user?.role)}
                            </Badge>
                            <Badge className="capitalize bg-[#6b728033]! text-[#9ca3af]! border-[#6b72804d]!">
                                {captializeFirstLetter(allUnderscoreToSpace(user?.category?.toLowerCase() || ''))}
                            </Badge>
                        </div>
                    </div>
                </div>
            </section>

            {/* Metrics Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2! lg:grid-cols-4! gap-2 md:gap-3!">
                <MetricCard
                    icon={<File className="w-5 h-5 text-white" />}
                    title="Total Files"
                    value={metrics?.fileMetrics?.total || 0}
                    statLabels={['Uploaded Today']}
                    statValues={[metrics?.fileMetrics?.todayTotal || 0]}
                    loading={metricsLoading}
                    navigateTo="/admin/folders"
                />

                <MetricCard
                    icon={<Folder className="w-5 h-5 text-white" />}
                    title="Total Folders"
                    value={metrics?.folderMetrics?.total || 0}
                    statLabels={['Created Today']}
                    statValues={[metrics?.folderMetrics?.todayTotal || 0]}
                    loading={metricsLoading}
                    navigateTo="/admin/folders"
                />

                <MetricCard
                    icon={<Share2 className="w-5 h-5 text-white" />}
                    title="Active Shares"
                    value={metrics?.sharingMetrics?.total ?? 0}
                    statLabels={['Expiring soon']}
                    statValues={[metrics?.sharingMetrics?.expiringSoon ?? 0]}
                    loading={metricsLoading}
                    navigateTo="/admin/access?tab=file-sharing"
                />

                <MetricCard
                    icon={<LockKeyholeOpen className="w-5 h-5 text-white" />}
                    title="Resources Shared with Me"
                    value={metrics?.permissionMetrics?.total ?? 0}
                    statLabels={['Permanent']}
                    statValues={[metrics?.permissionMetrics?.permanent ?? 0]}
                    loading={metricsLoading}
                    navigateTo="/admin/access?tab=file-sharing"
                />
            </section>

            <section className="grid grid-cols-12 gap-2">
                {/* My Activity over Resource (Weekly) */}
                <TilesLayout
                    title="My Activity over Resource (This month)"
                    className="col-span-12 lg:col-span-7! min-h-[40vh] max-h-[65vh]"
                    rightContent={
                        availableWeeks.length > 0 && (
                            <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                                <SelectTrigger className="w-32 bg-white/5! border-white/10! text-white/70 h-8 rounded-lg! select-none">
                                    <SelectValue placeholder="Select week" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white!">
                                    {availableWeeks.map((week) => (
                                        <SelectItem key={week} value={week.toString()}>
                                            {`Week ${week + 1}`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )
                    }
                >
                    {metricsLoading ? (
                        <CustomLoadingSpinner
                            isTable={false}
                            loading={metricsLoading}
                            count={4}
                            gridStyle="grid grid-cols-1 gap-3"
                            skHeight='h-[10rem]'
                        />
                    ) : formattedResouceActivityData.length === 0 ? (
                        <div className="h-full flex flex-col justify-center items-center">
                            <span className="text-xl text-white/40">No Metrics Found</span>
                        </div>
                    ) : (
                        <ResponsiveContainer className="w-full h-full min-w-full min-h-[30vh]">
                            <BarChart data={formattedResouceActivityData} barGap={3}>
                                <CartesianGrid strokeDasharray="2 4" stroke={CHART_COLOR.border} vertical={false} />
                                <XAxis dataKey="day" {...AXIS_STYLE} axisLine={false} tickLine={false} />
                                <YAxis {...AXIS_STYLE} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, 'auto']} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--theme-secondary)" }} />
                                <Bar dataKey="uploads" fill={CHART_COLOR.greenDim} radius={[4, 4, 0, 0]} name="Uploads" />
                                <Bar dataKey="downloads" fill={CHART_COLOR.cyanDim} radius={[4, 4, 0, 0]} name="Downloads" />
                                <Bar dataKey="views" fill={CHART_COLOR.purpleDim} radius={[4, 4, 0, 0]} name="Views" />
                                <Bar dataKey="edits" fill={CHART_COLOR.orangeDim} radius={[4, 4, 0, 0]} name="Edits" />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </TilesLayout>

                {/* Recent activity */}
                <TilesLayout title="My Recent Activity" className="col-span-12 lg:col-span-5! min-h-[40vh] max-h-[65vh]">
                    {metricsLoading ? (
                        <CustomLoadingSpinner
                        isTable={false}
                            loading={metricsLoading}
                            count={4}
                            gridStyle="grid grid-cols-1 gap-3"
                            skHeight='h-[10rem]'
                            />
                    ) : metrics?.activityMetrics?.recentActivity?.length === 0 ? (
                        <div className="h-full flex flex-col justify-center items-center">
                            <span className="text-xl text-white/40">No Metrics Found</span>
                        </div>
                    ) : (
                        <div className="w-full h-full flex flex-col items-start gap-3 mt-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                            {metrics?.activityMetrics?.recentActivity?.map((activity, i) => (
                                <div
                                    key={i}
                                    className="w-full grid grid-cols-25 px-2 lg:px-1! xl:px-2! py-3 border-b border-white/5"
                                >
                                    <div className="col-span-1">
                                        <div className="w-1 h-18/20 rounded-sm" style={{ backgroundColor: ACTION_COLOR[activity.action]?.border }}></div>
                                    </div>
                                    <div className="h-full col-span-19 flex flex-col justify-center items-start gap-y-3">
                                        <Badge
                                            className="capitalize rounded-md!"
                                            style={{
                                                backgroundColor: ACTION_COLOR[activity.action]?.bg,
                                                color: ACTION_COLOR[activity.action]?.text,
                                                borderColor: ACTION_COLOR[activity.action]?.border,
                                            }}
                                        >
                                            {allUnderscoreToSpace(activity.action)}
                                        </Badge>
                                        <div className="flex flex-row justify-start items-center gap-x-2 text-white/40 text-xs sm:text-sm!">
                                            {/* <span>{activity.performer.name}</span> {"-->"} */}
                                            <span className="text-white/80">{activity.resourceName}</span>
                                        </div>
                                    </div>
                                    <div className="h-full col-span-5 text-right">
                                        <span className="text-white/40 text-xs sm:text-sm!">{formatTimestamp(activity.timestamp)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </TilesLayout>
            </section>

            <section className="grid grid-cols-12 gap-2">
                <TilesLayout title="Your File Category Spliting" className="col-span-12 lg:col-span-6! min-h-[40vh] max-h-[65vh]">
                    {metricsLoading ? (
                        <CustomLoadingSpinner
                            isTable={false}
                            loading={metricsLoading}
                            count={1}
                            gridStyle="grid grid-cols-1 gap-3"
                            skHeight='h-[15rem]'
                        />
                    ) : formattedCategoryData?.length === 0 ? (
                        <div className="h-full flex flex-col justify-center items-center">
                            <span className="text-xl text-white/40">No Metrics Found</span>
                        </div>
                    ) : (
                        <ResponsiveContainer className="w-full h-full min-w-full min-h-[30vh]">
                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={formattedCategoryData}>
                                <PolarGrid stroke={CHART_COLOR.border} />
                                <PolarAngleAxis dataKey="_id" tick={{ fill: 'rgba(255, 255, 255, 0.5)', fontSize: 12 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                                <Radar
                                    name="Files"
                                    dataKey="count"
                                    stroke={CHART_COLOR.purpleDim}
                                    fill={CHART_COLOR.purpleDim}
                                    fillOpacity={0.6}
                                />
                                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--theme-secondary)" }} />
                            </RadarChart>
                        </ResponsiveContainer>
                    )}
                </TilesLayout>

            </section>
        </main>
    );
}