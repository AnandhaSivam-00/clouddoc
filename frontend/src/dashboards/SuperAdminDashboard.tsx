import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Check, Database, File, Folder, Lock, Plus, Share2, Shield, Trash, Users } from "lucide-react";

import { toast } from "../components/ui/sonner";
import { Skeleton } from "../components/ui/skeleton";
import { useIsMobile } from "../components/ui/use-mobile";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Button } from "../components/ui/button";

import { useAppDispatch, useAppSelector } from "../hooks/redux-hooks";

import OrgFilter from "../components/OrgFilter";
import { MetricCard } from "./components/MetricCard";
import TilesLayout from "./components/TilesLayout";
import CustomLoadingSpinner from "../components/CustomLoadingSpinner";
import { StatRow } from "./components/StatRow";
import CustomPermissionErrorBlock from "../components/CustomPermissionErrorBlock";

import { authUser } from "../features/auth/authSlice";
import { selectedOrg } from "../features/auth/authSlice";
import { dashboardError, dashboardMetrics, dashboardQuickAccessUsers } from "../features/dashboard/dashboardSlice";

import { 
  addQuickAccessAdmins, 
  deleteAdminFromQA, 
  getSuperAdminDashboardMetrics 
} from "../features/dashboard/dashboardApi";
import { getAdmins } from "../features/super-admin/admin/adminApi";

import { Admin } from "../features/super-admin/admin/adminTypes";
import { errorToastStyle, successToastStyle } from "../utils/toastBgColors";
import { delayLoading, storageDetails } from "../features/health/healthcheckSlice";
import { SuperAdminDashboardMetricsType } from "../features/dashboard/dashboardTypes";

import { CHART_COLOR, TOOLTIP_STYLE, AXIS_STYLE } from '../utils/constant'
import SharedPolicyFiles from "../pages/share-policy-management";
import { captializeFirstLetter } from "../utils/textFormattor";


interface DashboardProps {
  onNavigate?: (page: string) => void;
}

function SuperAdminDashboard({ onNavigate }: DashboardProps = {}) {
  const user = useAppSelector(authUser);
  const isMobile = useIsMobile();
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  
  const orgId = user?.role === "super-admin" ? user?.currentOrgId : user?.orgId
  const selectedOrgId = useAppSelector(selectedOrg);
  const { data: metricsData, loading: metricsLoading } = useAppSelector(dashboardMetrics);
  const metrics = metricsData as SuperAdminDashboardMetricsType;
  const error = useAppSelector(dashboardError);
  
  const size = useAppSelector(storageDetails);
  const healthCheckLoading = useAppSelector(delayLoading);

  const { data: quickAccessUsers, loading: qaUsersLoading } = useAppSelector(dashboardQuickAccessUsers);
  
  const [admins, setAdmins] = useState<Admin[]>([])
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | undefined>();
  const [showQuickAccessModel, setShowQuickAccessModel] = useState(false)
  const [selectedAdmins, setSelectedAdmins] = useState<Admin[]>([])
  const [percentUsedStorage, setPercentUsedStorage] = useState<number>(0)

  useEffect(() => {
    if(size && size.dataSize && size.indexSize) {
      const { dataSize, indexSize } = size;
      const dataSizeMB = parseFloat(dataSize.split(' ')[0]);
      const indexSizeMB = parseFloat(indexSize.split(' ')[0]);
      const totalUsedMB = dataSizeMB + indexSizeMB;
  
      setPercentUsedStorage(Math.round((totalUsedMB / 567) * 100))
    }
  }, [size])

  useEffect(() => {
    const orgIdToFetch = selectedOrgId === null ? undefined : selectedOrgId;
    dispatch(getSuperAdminDashboardMetrics({ orgId: orgIdToFetch }))

    // Fetch admins for the quick access selection
    const fetchAdmins = async () => {
      const res = await dispatch(getAdmins(selectedOrgId === "all" || selectedOrgId === null ? {} : { orgId: selectedOrgId }));
      if(getAdmins.fulfilled.match(res)) {
        setAdmins(res.payload.data.users);
      }
    };
    fetchAdmins();
  }, [selectedOrgId])

  useEffect(() => {
    if(quickAccessUsers && quickAccessUsers.length > 0 && !selectedAdmin) {
      setSelectedAdmin(quickAccessUsers[0]);
    }
  }, [quickAccessUsers])

  const addAdmins = (admin: Admin) => {
    setSelectedAdmins(prev =>
      prev.some(a => a._id === admin._id)
        ? prev.filter(a => a._id !== admin._id) : [...prev, admin]

    )
  }

  const handleQuickAccessAdmin = async () => {
    const adminIds = selectedAdmins.map(admin => admin._id)
    const res = await dispatch(addQuickAccessAdmins({ orgId: orgId!, admins: adminIds }))

    if(addQuickAccessAdmins.fulfilled.match(res)) {
      toast.success("Added", successToastStyle)
      setSelectedAdmins([])
    }
    if(addQuickAccessAdmins.rejected.match(res)) {
      toast.error("failed to add QA", errorToastStyle)
    }
    setShowQuickAccessModel(false)
  }

  const handleDeleteFromQA = async (admin: Admin) => {
    const res = await dispatch(deleteAdminFromQA({ adminId: admin._id }))
    if(deleteAdminFromQA.fulfilled.match(res)) {
      toast.success("Deleted", successToastStyle)
      if(selectedAdmin?._id === admin._id) {
        setSelectedAdmin(undefined)
      }
    }
    if(deleteAdminFromQA.rejected.match(res)) {
      toast.error("failed to delete from QA", errorToastStyle)
    }
  }

  // Formatting the chart data
  const barChartData = useMemo(() => {
    const isPermissionEmpty = !metrics?.permissionMetrics || Object.keys(metrics.permissionMetrics).length === 0;
    const isActivityEmpty = !metrics?.activityMetrics || Object.keys(metrics.activityMetrics).length === 0;
    const showNoMetrics = isPermissionEmpty || isActivityEmpty;
  
    // Ensure Recharts gets an array, even if the API sends {}
    return {
      showNoMetrics, 
      chartData: Array.isArray(metrics?.activityMetrics) ? metrics.activityMetrics : [],
    };
  }, [metrics?.permissionMetrics, metrics?.activityMetrics])

  const lineChartData = useMemo(() => {
    const rawGrowthData = metrics?.usersMetrics?.userGrowth || [];

    // Map the data to combine Q4 + 2025 into a single "label" for the X-axis
    const formattedGrowthData = rawGrowthData.map((item) => ({
      ...item,
      label: `${item.quarter} ${item.year}`,
    }));
    const isGrowthEmpty = formattedGrowthData.length === 0;

    return {
      isGrowthEmpty,
      formattedGrowthData
    }
  }, [metrics?.usersMetrics?.userGrowth])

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
    <main className="w-full min-h-screen overflow-x-hidden flex flex-col gap-y-6">
      <section className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex flex-col gap-1 md:gap-3!">
          <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-semibold text-white`}>Super Admin Dashboard</h1>
          <p className="text-white">Complete organization overview and management</p>
          <p className="text-white/50">{new Date().toLocaleDateString('en-GB', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
        </div>
        <OrgFilter />
      </section>

      <section className="grid grid-cols-12 gap-4 sm:gap-6">
        {/* Metrics Cards */}
        <div className="col-span-12 lg:col-span-8! grid grid-cols-1 sm:grid-cols-2! gap-5">
          <MetricCard
            icon={<Users className="w-5 h-5 text-white" />}
            title="Total Users"
            value={metrics?.usersMetrics?.totalUsers || 0}
            statLabels={['Orgs', 'Admins']}
            statValues={[metrics?.orgMetrics?.orgs || 0, metrics?.usersMetrics?.admins || 0]}
            loading={metricsLoading}
            navigateTo="/super-admin/users"
          />

          <MetricCard
            icon={<File className="w-5 h-5 text-white" />}
            title="Total Files"
            value={metrics?.fileMetrics?.total || 0}
            statLabels={['Uploaded Today']}
            statValues={[metrics?.fileMetrics?.todayTotal || 0]}
            loading={metricsLoading}
            navigateTo="/super-admin/folders"
          />

          <MetricCard
            icon={<Folder className="w-5 h-5 text-white" />}
            title="Total Folders"
            value={metrics?.folderMetrics?.total || 0}
            statLabels={['Created Today']}
            statValues={[metrics?.folderMetrics?.todayTotal || 0]}
            loading={metricsLoading}
            navigateTo="/super-admin/folders"
          />

          <MetricCard
            icon={<Share2 className="w-5 h-5 text-white" />}
            title="Active Shares"
            value={metrics?.sharingMetrics?.total ?? 0}
            statLabels={['Expiring soon']}
            statValues={[metrics?.sharingMetrics?.expiredSoon ?? 0]}
            loading={metricsLoading}
            navigateTo="/super-admin/access?tab=file-sharing"
          />
        </div>

        <div className="col-span-12 lg:col-span-4! grid grid-cols-1 sm:grid-cols-2! md:grid-cols-1! gap-5 md:gap-3 w-full">
          {/* Quick Access */}
          <div className="relative group">
            <div className="relative bg-[#1a1a2e] rounded-3xl p-4 border border-white/10">
              <h3 className="text-white mb-4">Quick Access</h3>
              <div className="flex items-center gap-2 mb-4">
                {qaUsersLoading ? [...Array(4)].map((_, index) => (
                  <Skeleton key={index} className="w-12 h-12 rounded-full" />

                )) : quickAccessUsers?.map((admin) => (
                  <button
                    key={admin._id}
                    type="button"
                    onClick={() => setSelectedAdmin(admin)}
                    className={`w-12 h-12 rounded-full from-orange-200 to-orange-600 bg-gradient-to-br flex items-center justify-center text-white transition-transform focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-[#1a1a2e] ${selectedAdmin?._id === admin._id ? 'ring-2 ring-blue-500' : ''}`}
                    title={admin.title + ' ' + admin.firstName + ' ' + admin.lastName}
                    aria-pressed={selectedAdmin?._id === admin._id}
                  >
                    {admin.firstName.charAt(0).toLocaleUpperCase()}
                  </button>
                ))}
                <button className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all" onClick={() => setShowQuickAccessModel(true)}>
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs text-gray-400">
                <p className="mb-1 truncate">{quickAccessUsers?.map(a => a.firstName).join(', ')}</p>
                {selectedAdmin && (
                  <p className="text-[#FF7619] font-medium mt-2">Selected: {selectedAdmin.title + ' ' + selectedAdmin.firstName + ' ' + selectedAdmin.lastName}</p>
                )}
              </div>
            </div>
          </div>

          {/* Admin Access Card */}
          <div className="relative group">
            <div className="relative bg-gradient-to-br from-orange-500 to-orange-600 rounded-3xl p-4 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1">
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-sm font-semibold shadow-lg`}>
                      {selectedAdmin?.firstName?.charAt(0) || '?'}
                    </div>
                    <div>
                      <h4 className="text-white text-sm font-semibold leading-tight">
                        {qaUsersLoading ? <Skeleton className="h-5 w-12 rounded-md" />
                          : (selectedAdmin ? (selectedAdmin?.title + ' ' + selectedAdmin?.firstName + ' ' + selectedAdmin?.lastName) : 'No Admin Selected')}
                      </h4>

                      <div className="text-white/70 text-xs">
                        {qaUsersLoading ? <Skeleton className="h-5 w-12 rounded-md" />
                          : selectedAdmin?.role || '---'}
                      </div>

                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => onNavigate?.('users')}
                      className="w-12 h-12 rounded-lg bg-white/20 hover:bg-white/30 transition-all flex items-center justify-center group cursor-pointer"
                      title="User Management"
                    >
                      <Users className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                    </button>

                    <button
                      onClick={() => navigate("/super-admin/admin")}
                      className="w-12 h-12 rounded-lg bg-white/20 hover:bg-white/30 transition-all flex items-center justify-center group cursor-pointer"
                      title="Admin Module"
                    >
                      <Database className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                    </button>
                    <button
                      onClick={() => onNavigate?.('access')}
                      className="w-12 h-12 rounded-lg bg-white/20 hover:bg-white/30 transition-all flex items-center justify-center group cursor-pointer"
                      title="Access Management"
                    >
                      <Lock className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                    </button>

                    <button
                      onClick={() => selectedAdmin && handleDeleteFromQA(selectedAdmin)}
                      className="w-12 h-12 rounded-lg bg-white/20 hover:bg-white/30 transition-all flex items-center justify-center group cursor-pointer"
                      title="Remove from QA"
                    >
                      <Trash className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* File Category Distribution */}
      <section className="grid grid-cols-1 md:grid-cols-2! gap-5">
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
            <div className="grid grid-cols-2 gap-2">
              {formattedCategoryData?.map((category: { _id: string; count: number }, index: number) => (
                <div key={index} className={`relative overflow-hidden bg-[#0f0f1a37] rounded-xl p-4 border border-white/5 backdrop-blur-sm group hover:scale-[1.02] transition-all duration-300`}>
                  <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10 flex flex-row justify-between h-full gap-3">
                    <div className="flex flex-col items-start justify-between">
                      <p className="text-md font-medium text-white/60 mb-1">{category._id}</p>
                      <p className="text-3xl font-bold text-white leading-none">{category.count}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TilesLayout>

        <TilesLayout title="Files Severity Breakdown">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={4}
              // gridStyle="grid grid-cols-2 gap-3"
              skHeight='h-10 my-2'
            />
          ) : formattedSeverityData?.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xl text-white/40">No Metrics Found</span>
            </div>
          ) : (
            <div className='w-full'>
              {formattedSeverityData && formattedSeverityData.map((item: { _id: string; count: number }, index) => (
                <StatRow 
                  index={index}
                  key={item._id} 
                  label={item._id} 
                  value={item.count} 
                  bar={true} 
                  total={metrics.fileMetrics.total} 
                />
              ))}
            </div>
          )}
        </TilesLayout>
      </section>

      {/* User 2FA + Active metrics + Permissions metrics */}
      <section className="grid grid-cols-12 gap-5">
        {/* Storage Usage */}
        <div className="col-span-12 lg:col-span-6! relative group flex-1">
          <div className="relative bg-[#1a1a2e] rounded-3xl p-6 border border-white/5 h-full flex flex-col">
            <div className="mb-4">
              <h4 className="text-[0.95rem] font-semibold text-white/50 uppercase tracking-wider mb-5">Storage Usage</h4>
              <div className="relative h-10 sm:h-12 flex items-center mb-3">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-purple-600/20 rounded-lg overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-purple-600 relative overflow-hidden"
                    style={{ width: `${percentUsedStorage}%` }}
                  >
                    <div className="absolute inset-0 opacity-30" style={{
                      backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,.1) 10px, rgba(255,255,255,.1) 20px)'
                    }}></div>
                  </div>
                </div>
                <span className="relative z-10 ml-4 text-white">
                  {healthCheckLoading ? (
                    <Skeleton className="h-5 w-12 rounded-md" />
                  ) : (
                    `${percentUsedStorage}%`
                  )}
                </span>
              </div>
              <div className="text-sm text-gray-400">
                {healthCheckLoading ? <Skeleton className="h-5 w-12 rounded-md" />
                  : (
                    <>
                      {size?.dataSize} used <span className="text-white">of 567MB</span>
                    </>
                  )}
              </div>

            </div>
          </div>
        </div>

        <TilesLayout title="2FA Adoption" className="col-span-6 lg:col-span-3">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={1}
              // gridStyle="grid grid-cols-2 gap-3"
              skHeight='h-30 my-2'
            />
          ) : (
            <div className="h-full w-full flex flex-col justify-center items-start">
              <span className="text-4xl text-white font-semibold">{metrics?.usersMetrics?.twoMFA?.enabled}</span>
              <p className="text-sm text-white/50">users enrolled</p>
              <div className="w-full h-2 rounded-xl mt-4 overflow-hidden bg-white/15">
                <div
                  className="h-full rounded-xl transition-transform duration-500 ease-in-out"
                  style={{ 
                    width: `${metrics?.usersMetrics?.twoMFA?.enabled / (metrics?.usersMetrics?.admins + metrics?.usersMetrics?.users) * 100}%`,
                    backgroundColor: CHART_COLOR.green 
                  }}
                />
              </div>
              <div className="w-full flex justify-between mt-2 text-sm">
                <p className="text-white/50">{(metrics?.usersMetrics?.twoMFA?.enabled / (metrics?.usersMetrics?.admins + metrics?.usersMetrics?.users) * 100).toFixed(0)}%</p>
                <p className="text-rose-400">{(metrics?.usersMetrics?.twoMFA?.disabled ?? 0)} off</p>
              </div>
            </div>
          )}
        </TilesLayout>

        <TilesLayout title="User Active Status" className="h-full col-span-6 lg:col-span-3">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={1}
              // gridStyle="grid grid-cols-2 gap-3"
              skHeight='h-30 my-2'
            />
          ) : (
            <div className="h-full w-full flex flex-col justify-center items-center gap-y-4">
              <div className="w-full flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <span className="relative flex size-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" style={{ backgroundColor: CHART_COLOR.greenDim }}></span>
                    <span className="relative inline-flex size-2.5 rounded-full" style={{ backgroundColor: CHART_COLOR.green }}></span>
                  </span>
                  <p className="text-sm text-white/60">Active</p>
                </div>
                <p className="text-lg font-semibold! text-white">{metrics?.usersMetrics?.userStatus.active ?? 0}</p>
              </div>
              <div className="w-full flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <span className="relative flex size-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" style={{ backgroundColor: CHART_COLOR.orangeDim }}></span>
                    <span className="relative inline-flex size-2.5 rounded-full" style={{ backgroundColor: CHART_COLOR.orange }}></span>
                  </span>
                  <p className="text-sm text-white/60">Inactive</p>
                </div>
                <p className="text-lg font-semibold! text-white">{metrics?.usersMetrics?.userStatus.inactive ?? 0}</p>
              </div>
            </div>
          )}
        </TilesLayout>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2! gap-4">
        <TilesLayout title="Permission Activity">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={1}
              // gridStyle="grid grid-cols-2 gap-3"
              skHeight='h-30 my-2'
            />
          ) : (
            <div className="relative">
              <div className="absolute -top-10 right-0 flex gap-8 lg:gap-3! xl:gap-5!">
                <span className="flex items-center gap-3 lg:gap-1! xl:gap-3! text-sm text-white/60">
                  <div className="w-3 h-3 rounded-xs" style={{ backgroundColor: CHART_COLOR.blue }} /> granted
                </span>
                <span className="flex items-center gap-3 lg:gap-1! xl:gap-3! text-sm text-white/60">
                  <div className="w-3 h-3 rounded-xs" style={{ backgroundColor: CHART_COLOR.orange }} /> revoked
                </span>
                <span className="flex items-center gap-3 lg:gap-1! xl:gap-3! text-sm text-white/60">
                  <div className="w-3 h-3 rounded-xs" style={{ backgroundColor: CHART_COLOR.yellow }} /> updated
                </span>
              </div>
              <div className="flex flex-row justify-start items-center gap-10 mb-5">
                <div>
                  <span className="text-3xl font-bold text-white">{metrics?.permissionMetrics.tip ?? 0}</span>
                  <p className="text-sm text-white/60">inherited</p>
                </div>
                <div className="w-0.5 h-10 bg-white/10" />
                <div>
                  <span className="text-3xl font-bold text-white">{metrics?.permissionMetrics.top ?? 0}</span>
                  <p className="text-sm text-white/60">override</p>
                </div>
              </div>
              {barChartData.showNoMetrics ? (
                <div className="h-full flex flex-col justify-center items-center">
                  <span className="text-xl text-white/40">No Metrics Found</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={barChartData.chartData} barGap={3}>
                    <CartesianGrid strokeDasharray="2 4" stroke="#1e1e2e" vertical={false} />
                    <XAxis dataKey="week" {...AXIS_STYLE} axisLine={false} tickLine={false} />
                    <YAxis {...AXIS_STYLE} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, 'auto']} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--theme-secondary)" }} />
                    <Bar dataKey="granted" fill={CHART_COLOR.blue} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="revoked" fill={CHART_COLOR.orange} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="updated" fill={CHART_COLOR.yellow} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </TilesLayout>
        
        <TilesLayout title="User Growth (Internal vs External)">
          {metricsLoading ? (
            <CustomLoadingSpinner
              isTable={false}
              loading={metricsLoading}
              count={1}
              // gridStyle="grid grid-cols-2 gap-3"
              skHeight='h-30 my-2'
            />
          ) : (lineChartData.isGrowthEmpty ? (
            <div className="h-full flex flex-col justify-center items-center">
              <span className="text-xl text-white/40">No Metrics Found</span>
            </div>
          ) : (
                <div className="relative h-full">
                  <ResponsiveContainer width="100%" height={200} className='mb-5'>
                    <AreaChart data={lineChartData.formattedGrowthData}>
                      <defs>
                        <linearGradient id="intGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={CHART_COLOR.accent} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={CHART_COLOR.accent} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="extGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={CHART_COLOR.cyan} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={CHART_COLOR.cyan} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="2 4" stroke={CHART_COLOR.border} vertical={false} />
                      <XAxis dataKey="label" {...AXIS_STYLE} axisLine={false} tickLine={false} />
                      <YAxis {...AXIS_STYLE} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area type="monotone" dataKey="internal" stroke={CHART_COLOR.orangeDim} strokeWidth={2} fill="url(#intGrad)" dot={false} />
                      <Area type="monotone" dataKey="external" stroke={CHART_COLOR.blue} strokeWidth={2} fill="url(#extGrad)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="absolute bottom-0 flex gap-8">
                    <span className="flex items-center gap-3 text-sm text-white/60">
                      <div className="w-3 h-0.5" style={{ backgroundColor: CHART_COLOR.orangeDim }}/> Internal
                    </span>
                    <span className="flex items-center gap-3 text-sm text-white/60">
                      <div className="w-3 h-0.5" style={{ backgroundColor: CHART_COLOR.blue }} /> External
                    </span>
                  </div>
                </div>
          ))}
        </TilesLayout>
      </section>

      <section className="">
        <SharedPolicyFiles />
      </section>

      <Dialog open={showQuickAccessModel} onOpenChange={setShowQuickAccessModel}>
        <DialogContent className="bg-[#1a1a2e] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Add Admin to Quick Access </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="max-h-64! overflow-y-auto! space-y-2 w-full" style={{ maxHeight: "300px", overflow: "scroll", scrollbarWidth: "none" }}>
              {admins.map((admin) => (
                <button
                  type='button'
                  key={admin._id}
                  onClick={() => { addAdmins(admin) }}
                  className={`flex items-center w-full justify-between p-1 rounded-xl border cursor-pointer transition-all duration-200 ${selectedAdmins.some(a => a._id === admin._id)
                    ? 'bg-emerald-500/10 border-blue-500/30'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                    }`}

                >
                  <div className="flex items-center space-x-3" style={{ width: "100%" }}>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center shrink-0">
                      <span className="text-white font-medium text-sm">
                        {admin.firstName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0 flex gap-4 w-100 justify-between p-1 " style={{ width: "100%" }}>
                      <p className="text-white font-medium">{admin.title + ' ' + admin.firstName + ' ' + admin.lastName}</p>
                      <p className="text-sm text-gray-400 mr-2">{admin.email}</p>
                    </div>
                  </div>
                  {selectedAdmins.some(a => a._id === admin._id) && (
                    <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                </button>
              ))}

              {admins.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-400">No users found</p>
                </div>
              )}
            </div>

          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowQuickAccessModel(false);

              }}
              className="border-white/10 text-gray-400 hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button
              onClick={() => { handleQuickAccessAdmin() }}
              className="bg-gradient-to-r from-[var(--cyan)] to-[var(--cyan)] hover:from-[var(--cyan)] hover:to-[var(--cyan)]"
            >
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

export default SuperAdminDashboard