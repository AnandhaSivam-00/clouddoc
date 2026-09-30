import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Building2, ChevronDown, File, Folder, Send, Share2, ShieldUser, Users } from "lucide-react";

import { useIsMobile } from "../components/ui/use-mobile";
import { Badge } from "../components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../components/ui/collapsible";
import { Tooltip as Tip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";

import { MetricCard } from "./components/MetricCard";
import TilesLayout from "./components/TilesLayout";
import CustomLoadingSpinner from "../components/CustomLoadingSpinner";
import { CustomChartLegend } from "./components/CustomChartLegend";
import { DynamicPieSlice } from "./components/DynamicPieSlice";
import { CustomXAxisTick } from "./components/CustomXAxisTick";
import CustomPermissionErrorBlock from "../components/CustomPermissionErrorBlock";

import { useAppDispatch, useAppSelector } from "../hooks/redux-hooks";

import { authUser } from "../features/auth/authSlice";
import { dashboardError, dashboardMetrics } from "../features/dashboard/dashboardSlice";

import { getAdminDashboardMetrics } from "../features/dashboard/dashboardApi";
import { AdminDashboardMetricsType } from "../features/dashboard/dashboardTypes";

import { allUnderscoreToSpace, captializeFirstLetter } from "../utils/textFormattor";
import { formatDateTime, formatTimestamp } from "../utils/datetimeFormattor";
import { ACTION_COLOR, AXIS_STYLE, CHART_COLOR, TOOLTIP_STYLE } from "../utils/constant";
import { GlassFileIcon, GlassFolderIcon } from "../assets/Icons/Icons";

interface DashboardProps {
  onNavigate?: (page: string) => void;
}

export function AdminDashboard({ }: DashboardProps = {}) {
  const user = useAppSelector(authUser);
  const dispatch = useAppDispatch();

  const { data: metricsData, loading: metricsLoading } = useAppSelector(dashboardMetrics);
  const metrics = metricsData as AdminDashboardMetricsType;
  const error = useAppSelector(dashboardError);

  const isMobile = useIsMobile();

  const [openCollapsibleIndex, setOpenCollapsibleIndex] = useState<number | null>(0);

  useEffect(() => {
    if(user?.orgId && metrics === null) {
      dispatch(getAdminDashboardMetrics({ orgId: user?.orgId }));
    }
  }, [dispatch, user?.orgId])

  // Formatting user distribution data
  const { innerData, outerData } = useMemo(() => {
    const internalData = metrics?.usersMetrics?.internal[0] ?? { total: 0, breakdown: [] };
    const externalData = metrics?.usersMetrics?.external[0] ?? { total: 0, breakdown: [] };

    const inner = [
      { name: 'Internal', value: internalData?.total || 0, fill: CHART_COLOR.orange },
      { name: 'External', value: externalData?.total || 0, fill: CHART_COLOR.yellow },
    ];

    const outer = [
      ...(internalData?.breakdown ?? []).map((item, index) => ({
        name: captializeFirstLetter(allUnderscoreToSpace(item.category.toLowerCase())),
        value: item.count,
        fill: CHART_COLOR.orangeDim,
      })),
      ...(externalData?.breakdown ?? []).map((item, index) => ({
        name: captializeFirstLetter(allUnderscoreToSpace(item.category.toLowerCase())),
        value: item.count,
        fill: CHART_COLOR.yellowDim,
      })),
    ];

    return { innerData: inner, outerData: outer };
  }, [metrics?.usersMetrics]);

  // Formatting resource creation distribution data
  const formattedUserResourceData = useMemo(() => {
    const fileData = metrics?.fileMetrics?.byUsers || [];
    const folderData = metrics?.folderMetrics?.byUsers || [];

    console.log('File Data:', fileData);
    console.log('Folder Data:', folderData);

    const formattedData = [
      ...fileData?.map((item) => ({
        name: item.name + ` (${item.role})`,
        fileCount: item.count,
        folderCount: folderData?.find((folder) => folder.name === item.name)?.count || 0,
      })),
    ]

    return formattedData;
  }, [metrics?.fileMetrics?.byUsers, metrics?.folderMetrics?.byUsers])

  const { formattedCategoryData, formattedSeverityData } = useMemo(() => {
    const formattedCategoryData = metrics?.fileMetrics?.byCategory?.map((item) => ({
      _id: captializeFirstLetter(item._id),
      count: item.count,
    }));

    const formattedSeverityData = metrics?.fileMetrics?.bySeverity?.map((item) => ({
      _id: captializeFirstLetter(item._id),
      count: item.count,
    }));

    return { formattedCategoryData, formattedSeverityData }
  }, [metrics?.fileMetrics?.byCategory, metrics?.fileMetrics?.bySeverity])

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
        <p className="text-white/50">{`ORG: ${user?.orgName || 'AREA 51'}`}</p>
        <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold text-white`}>Admin Dashboard</h1>
        <p className="text-white/50">{new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </section>

      {/* Metrics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2! lg:grid-cols-4! gap-2 md:gap-3!">
        <MetricCard
          icon={<Users className="w-5 h-5 text-white" />}
          title="Total Users"
          value={metrics?.usersMetrics.totalUsers || 0}
          statLabels={['Admins', 'Users']}
          statValues={[metrics?.usersMetrics?.admins || 0, metrics?.usersMetrics?.users || 0]}
          loading={metricsLoading}
          navigateTo="/admin/users"
        />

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
          value={metrics?.fileMetrics.sharedFiles ?? 0}
          statLabels={['Expiring soon']}
          statValues={[metrics?.fileMetrics?.expiredSoon ?? 0]}
          loading={metricsLoading}
          navigateTo="/admin/access?tab=file-sharing"
        />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="grid grid-cols-1 lg:grid-cols-2! gap-3">
          <TilesLayout title="Files by Category">
            {metricsLoading ? (
              <CustomLoadingSpinner
                isTable={false}
                loading={metricsLoading}
                count={4}
                gridStyle="grid grid-cols-2 gap-3"
                skHeight='h-25'
              />
            ) : formattedCategoryData?.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center">
                <span className="text-xl text-white/40">No Metrics Found</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-1! xl:grid-cols-2!  gap-2">
                {formattedCategoryData?.map((category: { _id: string; count: number }, index: number) => (
                  <div key={index} className={`relative overflow-hidden bg-[#0f0f1a37] rounded-xl p-4 border border-white/5 backdrop-blur-sm group hover:scale-[1.02] transition-all duration-300`}>
                    <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative z-10 flex flex-row justify-between h-full gap-3">
                      <div className="flex flex-col items-start justify-between">
                        <p className="text-md text-white/60 mb-1">{category._id}</p>
                        <p className="text-3xl font-bold text-white leading-none">{category.count}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TilesLayout>
          <TilesLayout title="Files by Severity">
            {metricsLoading ? (
              <CustomLoadingSpinner
                isTable={false}
                loading={metricsLoading}
                count={4}
                gridStyle="grid grid-cols-2 gap-3"
                skHeight='h-25'
              />
            ) : formattedSeverityData?.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center">
                <span className="text-xl text-white/40">No Metrics Found</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-1! xl:grid-cols-2! gap-2">
                {formattedSeverityData?.map((severity: { _id: string; count: number }, index: number) => (
                  <div key={index} className={`relative overflow-hidden bg-[#0f0f1a37] rounded-xl p-4 border border-white/5 backdrop-blur-sm group hover:scale-[1.02] transition-all duration-300`}>
                    <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative z-10 flex flex-row justify-between h-full gap-3">
                      <div className="flex flex-col items-start justify-between">
                        <p className="text-md text-white/60 mb-1">{severity._id}</p>
                        <p className="text-3xl font-bold text-white leading-none">{severity.count}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TilesLayout>
        </div>

        <div className="h-full">
          <TilesLayout title="User Distribution" className="h-full">
            {metricsLoading ? (
              <CustomLoadingSpinner
                isTable={false}
                loading={metricsLoading}
                count={1}
                gridStyle="grid grid-cols-1 gap-3"
                skHeight='h-[10rem]'
              />
            ) : (innerData.length === 0 && outerData.length === 0) ? (
              <div className="h-full flex flex-col justify-center items-center">
                <span className="text-xl text-white/40">No Metrics Found</span>
              </div>
            ) : (
              <ResponsiveContainer className="w-full h-full min-w-full min-h-[35vh]">
                <PieChart responsive>
                  <Pie
                    data={innerData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    outerRadius="50%"
                    isAnimationActive={true}
                    shape={DynamicPieSlice}
                  />
                  <Pie
                    data={outerData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="80%"
                    isAnimationActive={true}
                    shape={DynamicPieSlice}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#313734" }} />
                  <Legend 
                    layout="vertical" 
                    verticalAlign="middle" 
                    align="right" 
                    iconType="rect"
                    iconSize={11} 
                    content={(props) => <CustomChartLegend payload={props.payload} />}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </TilesLayout>
        </div>
      </section>

      <section className="grid grid-cols-12 gap-5">
        {/* Recently Added Users */}
        <TilesLayout title="Recently Added Users" className="col-span-12 lg:col-span-5! xl:col-span-4!">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={4}
              gridStyle="grid grid-cols-1 gap-3"
              skHeight='h-[5rem]'
            />
          ) : metrics?.usersMetrics?.recentUserDetails.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xl text-white/40">No users are created past 3 months</span>
            </div>
          ) : (
            <div className="">
              {metrics?.usersMetrics?.recentUserDetails.map((u, i) => (
                <div 
                  key={i} 
                  className="flex items-center gap-6 lg:gap-2! xl:gap-6! px-2 lg:px-1! xl:px-2! py-4 relative overflow-hidden border-b border-white/5 backdrop-blur-sm"
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-! shadow-gray-100! shrink-0 text-sm"
                    style={{
                      background: 'linear-gradient(to bottom right, #FF7619, rgba(154, 24, 251, 1))',
                      boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                    }}
                  >
                    {u.name.split(' ')[0].charAt(0) + u.name.split(' ')[1]?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-md! font-medium text-white/80">{u.name}</p>
                    <div className="flex gap-2 mt-1">
                      <Badge className="capitalize bg-[#3b82f6]/20! text-[#3b82f6]! border-[#3b82f6]/30!">
                        {captializeFirstLetter(u.role)}
                      </Badge>
                      <Badge className="capitalize bg-[#6b728033]! text-[#9ca3af]! border-[#6b72804d]!">
                        {captializeFirstLetter(allUnderscoreToSpace(u?.category?.toLowerCase()))}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-white/30">{formatTimestamp(u.createdAt)}</p>
                    <div className="flex justify-end items-center gap-2 mt-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: u.is2FEnabled ? CHART_COLOR.green : CHART_COLOR.orange }} />
                      <p className="text-sm text-white/50">2FA</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TilesLayout>

        {/* User-Resource Contribution */}
        <TilesLayout title="User-Resource Contribution" className="col-span-12 lg:col-span-7! xl:col-span-8!">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={1}
              gridStyle="grid grid-cols-1 gap-3"
              skHeight='h-[10rem]'
            />
          ) : formattedUserResourceData?.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xl text-white/40">No Metrics Found</span>
            </div>
          ) : (
            <ResponsiveContainer className="w-full h-full min-w-full min-h-[30vh]">
              <BarChart data={formattedUserResourceData}>
                <CartesianGrid strokeDasharray="2 4" stroke={CHART_COLOR.border} vertical={false} />
                <XAxis dataKey="name" {...AXIS_STYLE} axisLine={false} tickLine={false} tick={(props) => <CustomXAxisTick {...props} />} />
                <YAxis {...AXIS_STYLE} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--theme-secondary)" }} />
                <Bar dataKey="fileCount" stackId="a" fill={CHART_COLOR.cyan} radius={[0, 0, 0, 0]} name="file" />
                <Bar dataKey="folderCount" stackId="a" fill={CHART_COLOR.purple} radius={[4, 4, 0, 0]} name="folder" />
                    <Legend
                      verticalAlign="bottom"
                      align="left"
                      iconType="rect"
                      iconSize={11}
                      content={(props) => <CustomChartLegend payload={props.payload} layout="horizontal" />}
                    />
              </BarChart>
            </ResponsiveContainer>
          )}
        </TilesLayout>
      </section>
      
      {/* Don't try to copy paste this code into the other .css file, it won't work, 
      because some class override this animation, i didn't know where the overriding is happening  */}
      <style>{`
        @keyframes flySend {
          0% { transform: translate(0px, 0px); opacity: 1; }
          40% { transform: translate(8px, -8px); opacity: 0; }
          41% { transform: translate(-8px, 8px); opacity: 0; }
          100% { transform: translate(0px, 0px); opacity: 1; }
        }
        
        .group:hover .animate-fly-icon {
          animation: flySend 1.5s infinite ease-in-out;
        }
      `}</style>

      <section className="grid grid-cols-12 gap-5">
        {/* Recent permissions with other orgs */}
        <TilesLayout title="Inter-Organisational Resource Sharing" className="col-span-12 lg:col-span-6! min-h-[40vh] max-h-[80vh]">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={4}
              gridStyle="grid grid-cols-1 gap-3"
              skHeight='h-[5rem]'
            />
          ) : metrics?.permissionMetrics?.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xl text-white/40">No Metrics Found</span>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-start gap-3 mt-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
              {metrics?.permissionMetrics?.map((item, index) => (
                <Collapsible 
                  key={index} 
                  open={openCollapsibleIndex === index}
                  onOpenChange={(isOpen) => setOpenCollapsibleIndex(isOpen ? index : null)}
                  className="w-full bg-[#12121236] rounded-xl p-2 xl:p-4! border border-white/5 cursor-pointer transition-all duration-500 ease-in-out select-none hover:border-white/10 group/collapsible"
                >
                  <CollapsibleTrigger className="w-full group/trigger">
                    <div className="flex flex-row justify-between items-center text-white! w-full">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center p-2 ${item.resourceType === 'folder'
                          ? 'bg-gradient-to-br from-orange-500/25 to-orange-600/25'
                          : 'bg-gradient-to-br from-blue-500/20 to-blue-600/20'
                          }`}>
                          {item.resourceType === 'folder' ? (
                            <GlassFolderIcon height={"100%"} width={"100%"} uid={`folder-${index}`} />
                          ) : (
                            <GlassFileIcon height={"100%"} width={"100%"} uid={`file-${index}`} />
                          )}
                        </div>
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-medium! text-sm text-white/90 truncate max-w-[200px] md:max-w-[300px]">
                            {item.name}
                          </span>
                          <div className="flex flex-row justify-start items-center gap-1">
                            <span className="text-[0.6rem] text-white/60">{item.createdBy}</span>
                            <Tip>
                              <TooltipTrigger asChild>
                                <span className="text-[0.6rem] text-white/40">created {formatTimestamp(item.createdAt)}</span>
                              </TooltipTrigger>
                              <TooltipContent className="bg-[#1a1a2e] border-white/10 text-white" side="bottom">
                                {formatDateTime(new Date(item.createdAt))}
                              </TooltipContent>
                            </Tip>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="hidden sm:flex flex-col items-end mr-2">
                          <span className="text-[10px] text-white/30 uppercase font-bold tracking-widest">Active Grants</span>
                          <span className="text-xs font-bold text-white/60">{item.grants.length}</span>
                        </div>
                        <ChevronDown className="w-5 h-5 text-white/20 hover:text-white/60 hover:bg-white/20 rounded-sm p-1 transition-transform duration-300 group-data-[state=open]/collapsible:rotate-180" />
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent className="text-white! border-t border-white/5 mt-4 pt-4 space-y-4">
                    {item.grants.map((grant, idx) => (
                      <div key={idx} className="group bg-white/[0.02] rounded-xl p-2 border border-white/5 hover:border-white/10 transition-colors">
                        <div className="grid grid-cols-15 gap-1 mb-2">
                          <div className="col-span-7 flex items-center gap-3 lg:gap-1.5! xl:gap-3! flex-1">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-8! lg:h-8! xl:w-10! xl:h-10! rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center shrink-0">
                              <ShieldUser className="w-7 h-7 lg:w-6! lg:h-6! xl:h-7! xl:w-7!  text-blue-400" strokeWidth={1.5} />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-[0.5rem] xl:text-[0.6rem]! text-white/30 uppercase mb-0.5">Granter</span>
                              <span className="text-xs xl:text-md! font-semibold text-white truncate">{grant.grantedBy.name}</span>
                              <span className="text-[0.6rem] xl:text-[0.7rem]! text-[#3b82f6] truncate font-medium">{grant.grantedBy.email}</span>
                            </div>
                          </div>
                          <div className="col-span-1 w-auto h-full flex flex-col justify-center items-center gap-1 opacity-50 text-center transition-opacity group-hover:opacity-100">
                            <Send className="w-2 h-2 sm:h-4! sm:w-4! text-white rotate-45 transition-colors group-hover:text-blue-400 animate-fly-icon" />
                          </div>
                          <div className="col-span-7 flex items-center gap-3 lg:gap-1.5! xl:gap-3! justify-end text-right">
                            <div className="flex flex-col min-w-0">
                              <span className="text-[0.5rem] xl:text-[0.6rem]! text-white/30 uppercase mb-0.5">Recipient</span>
                              <span className="text-xs xl:text-md! font-semibold text-white truncate">{grant.grantedTo.name}</span>
                              <span className="text-[0.6rem] xl:text-[0.7rem]! text-[#3b82f6] truncate font-medium">{grant.grantedTo.email}</span>
                            </div>
                            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-8! lg:h-8! xl:w-10! xl:h-10! rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center shrink-0">
                              <ShieldUser className="w-7 h-7 lg:w-6! lg:h-6! xl:h-7! xl:w-7! text-blue-400" strokeWidth={1.5} />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 pt-2 border-t border-white/5">
                          <div className="flex items-center gap-2 bg-white/5 px-2 py-0.5 rounded-sm border border-white/5 order-last">
                            <Building2 className="w-3.5 h-3.5 text-white/40" />
                            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-tight">{grant.grantedTo.orgName}</span>
                          </div>
                          <Tip>
                            <TooltipTrigger asChild>
                              <span className="mr-auto text-[0.6rem] text-white/20 font-medium order-first!">Shared on {formatTimestamp(grant.grantedAt)}</span>
                            </TooltipTrigger>
                            <TooltipContent className="bg-[#1a1a2e] border-white/10 text-white" side="bottom">
                              {formatDateTime(new Date(grant.grantedAt))}
                            </TooltipContent>
                          </Tip>
                        </div>
                      </div>
                    ))}
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          )}
        </TilesLayout>

        {/* Limited Audit Logs */}
        <TilesLayout title="Audit Logs" className="col-span-12 lg:col-span-6! min-h-[40vh] max-h-[80vh]">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={4}
              gridStyle="grid grid-cols-1 gap-3"
              skHeight='h-[10rem]'
            />
          ) : metrics?.activityMetrics?.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xl text-white/40">No Metrics Found</span>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-start gap-3 mt-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
              {metrics?.activityMetrics?.map((activity, i) => (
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
                      <span>{activity.performer.name}</span> {"-->"}
                      <span className="text-white/80">{activity.resourceName}</span>
                    </div>
                  </div>
                  <div className="h-full col-span-5 text-right">
                    <span className="text-white/40 text-xs sm:text-sm!">{formatTimestamp(activity.timestamp)}</span>
                  </div>
                </div>
              ))}
              <span className="text-white/40 text-sm! text-center w-full">Only Super Admin can see the full history</span>
            </div>
          )}
        </TilesLayout>
      </section>
    </main>
  );
}
