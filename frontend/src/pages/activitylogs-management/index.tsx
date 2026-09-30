import { useState, useEffect } from 'react';
import { Download, Edit2, Trash2, Calendar, FileText, Shield, FolderPlus, Building2, UserPlus, UserX, AlertCircle, RefreshCw, ShieldBanIcon, CheckIcon, ChevronDownIcon } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { toast } from "../../components/ui/sonner";
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';
import { authUser } from '../../features/auth/authSlice';
import { getActivities, getAuditLogDashboardStats } from '../../features/super-admin/activity/activityApit';
import { ActivityDataType, AuditLogDashboardStats } from '../../features/super-admin/activity/activityTypes';
import { selectedActivity } from '../../features/super-admin/activity/activitySlice';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { cn } from '../../components/ui/utils';
import LogDetails from './components/LogDetails';
import Rca from './modals/Rca';
import { formatActionName } from '../../utils/index';
import ActivityList from './components/ActivityList';
import ActivityStats from './components/ActivityStats';
import { errorToastStyle } from '../../utils/toastBgColors';
import { useIsMobile } from '../../components/ui/use-mobile';
import Pagination from '../../components/ui/pagination';


export const getActionIcon = (action: string) => {
  const iconClass = "w-4 h-4";
  switch (action) {
    case 'LOGIN_SUCCESS': return <Shield className={iconClass} />;
    case 'PERMISSION_GRANT': return <Shield className={iconClass} />;
    case 'PERMISSION_DENIED': return <ShieldBanIcon className={iconClass} />;
    case 'PERMISSION_REVOKE': return <Shield className={iconClass} />;
    case 'FOLDER_CREATE': return <FolderPlus className={iconClass} />;
    case 'FOLDER_RENAME': return <Edit2 className={iconClass} />;
    case 'USER_CREATE': return <UserPlus className={iconClass} />;
    case 'USER_DELETE': return <UserX className={iconClass} />;
    case 'ORGANISATION_CREATE': return <Building2 className={iconClass} />;
    case 'ORGANISATION_UPDATE': return <Edit2 className={iconClass} />;
    case 'ORGANISATION_DELETE': return <Trash2 className={iconClass} />;
    default: return <FileText className={iconClass} />;
  }
};

// ─── Skeleton sub-components ───────────────────────────────────────────────

function StatsSkeleton({ isMobile }: { isMobile: boolean }) {
  return (
    <div className={`grid ${isMobile ? 'grid-cols-2' : 'grid-cols-4'} gap-4`}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-white/10 bg-[#1a1a2e]/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
          <div className='flex flex-col gap-2'>
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivityListSkeleton({ rows = 8, isMobile = false }: { rows?: number; isMobile?: boolean }) {
  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50" />
      <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl border border-white/10">
        
        {/* Header — mirrors the p-6 header with title + filter bar */}
        <div className={`p-6 border-b border-white/10 flex ${isMobile ? 'flex-col gap-4' : 'justify-between'}`}>
          {/* Left: title + count */}
          <div className="space-y-2">
            <Skeleton className="h-5 w-36 rounded-md" />
            <Skeleton className="h-3 w-28 rounded-md" />
          </div>

          {/* Right: filter dropdowns */}
          <div className={`flex gap-3 ${isMobile ? 'flex-col' : 'flex-wrap justify-end'}`}>
            {/* By Org dropdown */}
            <Skeleton className={`${isMobile ? 'h-9 w-full' : 'h-11 w-32'} rounded-xl`} />
            {/* All Activities dropdown */}
            <Skeleton className={`${isMobile ? 'h-9 w-full' : 'h-12 w-[180px]'} rounded-xl`} />
            {/* Limit dropdown */}
            <Skeleton className={`${isMobile ? 'h-9 w-full' : 'h-12 w-20'} rounded-lg`} />
          </div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-white/5">
          {Array.from({ length: rows }).map((_, i) =>
            isMobile ? (
              // Mobile compact row
              <div key={i} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {/* Action icon box */}
                  <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                  <div className="space-y-2 min-w-0 flex-1">
                    {/* Action name + badge */}
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-3 w-28 rounded" />
                      <Skeleton className="h-4 w-14 rounded-full shrink-0" />
                    </div>
                    {/* Timestamp */}
                    <div className="flex items-center gap-1">
                      <Skeleton className="h-3 w-3 rounded" />
                      <Skeleton className="h-3 w-20 rounded" />
                    </div>
                  </div>
                </div>
                {/* Chevron */}
                <Skeleton className="h-4 w-4 rounded shrink-0 ml-2" />
              </div>
            ) : (
              // Desktop row — mirrors the p-5 button layout
              <div key={i} className="p-5 flex items-center gap-4">
                {/* Action icon box */}
                <Skeleton className="h-10 w-10 rounded-xl shrink-0" />

                {/* Middle: action name + badge + resource/IP line */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-3.5 w-32 rounded" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-64 rounded" />
                </div>

                {/* Right: user avatar + timestamp */}
                <div className="flex items-center gap-6 shrink-0">
                  <Skeleton className="h-5 w-5 rounded-full" />
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="h-3 w-3 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────────

export function ActivityPage() {
  const user = useAppSelector(authUser)
  const currentOrgName = user?.currentOrgName
  const orgId = user?.currentOrgId
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<string>("30");
  const [activities, setActivities] = useState<{
    logs: ActivityDataType[], pagination: {
      hasNext: boolean,
      hasPrev: boolean,
      limit: number,
      page: number,
      total: number,
      totalPages: number
    }
  }>()
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [stats, setStats] = useState<AuditLogDashboardStats>()
  const [showRCA, setshowRCA] = useState(false)
  const selectedAct = useAppSelector(selectedActivity)
  const [showDrawer, setShowDrawer] = useState(false)
  const dispatch = useAppDispatch()

  const isMobile = useIsMobile()

  useEffect(() => {
    getDashboardStats()
  }, [dateRange])

  const getDashboardStats = async () => {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(dateRange));
    startDate.setHours(0, 0, 0, 0);

    const [statsRes, logsRes] = await Promise.all([
      dispatch(getAuditLogDashboardStats({ days: dateRange })),
      dispatch(getActivities({ page: 1, limit, startDate, endDate }))
    ]);

    if (getAuditLogDashboardStats.fulfilled.match(statsRes)) {
      setStats(statsRes.payload);
    } else {
      toast.error("Failed to load stats", errorToastStyle);
    }

    if (getActivities.fulfilled.match(logsRes)) {
      console.log("Total logs:", logsRes.payload.pagination.total);
      setActivities(logsRes.payload);
      setPage(1);
    } else {
      toast.error("Failed to load activities", errorToastStyle);
    }

    setLoading(false);
  };

  const handleExportReport = async () => {
    try {
      if (!activities) return;

      setLoading(true);

      const csvHeaders = [
        'Timestamp', 'User Name', 'User Email', 'Action',
        'Resource Type', 'Resource ID', 'Status', 'IP Address',
        'User Agent', 'Details'
      ];

      const csvRows = filteredActions.map(activity => [
        new Date(activity.timestamp).toLocaleString(),
        activity.user.name,
        activity.user.email,
        formatActionName(activity.action),
        activity.resourceType,
        activity.resourceId,
        activity.status,
        activity.ipAddress,
        activity.userAgent,
        JSON.stringify(activity.details).replace(/"/g, '""')
      ]);

      const csvContent = [
        csvHeaders.join(','),
        ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `activity-report-${dateRange}days-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      console.log(`Exported ${filteredActions.length} activities to CSV`);
    } catch (err) {
      console.error('Error exporting report:', err);
      setError('Failed to export report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAct) {
      setShowDrawer(true)
    }
  }, [])

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Failed to Load Activity Data</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <Button
            className="bg-[#FF7619] hover:bg-[#FF7619]/90 text-white"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!activities && !loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-white">No data available</div>
      </div>
    );
  }

  const filteredActions = activities?.logs?.filter(action => {
    const matchesSearch =
      action.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      action.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      action.user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      action.resourceType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      action.ipAddress!.includes(searchQuery);
    const matchesFilter = filterType === 'all' || action.action === filterType;
    return matchesSearch && matchesFilter;
  }) ?? [];

  return (
    <div className="space-y-6 p-2">
      {/* Header */}
      <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'}`}>
        <div className="flex items-center gap-4">
          <div>
            <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold text-white mb-1`}>Activity Log</h1>
            <p className="text-gray-400 text-sm">
              Track all system operations and user activities
              {currentOrgName && <span className="text-[#FF7619] ml-2">• {currentOrgName}</span>}
            </p>
          </div>
        </div>

        <div className={`flex items-center gap-2 ${isMobile ? 'flex-wrap' : ''}`}>
          <Button
            onClick={() => { setLoading(true); getDashboardStats(); }}
            variant="outline"
            size="sm"
            className={`h-10 px-3 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white rounded-xl ${isMobile ? 'flex-1' : ''}`}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              className={`${isMobile ? 'flex-1' : 'w-[170px]'} h-10 px-3 bg-[#1a1a2e]/60 border border-white/10 text-white rounded-xl flex items-center gap-2 hover:bg-white/5 justify-center`}
            >
              <Calendar className="w-4 h-4" />
              <span className="text-sm">
                {dateRange === "7" && (isMobile ? "7d" : "Last 7 days")}
                {dateRange === "30" && (isMobile ? "30d" : "Last 30 days")}
                {dateRange === "90" && (isMobile ? "90d" : "Last 90 days")}
              </span>
              <ChevronDownIcon className="ml-auto w-4 h-4 text-white/60" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              className="bg-[#1a1a2e] border border-white/10 text-white min-w-[160px] light-scrollbar"
            >
              {[
                { label: "Last 7 days", value: "7" },
                { label: "Last 30 days", value: "30" },
                { label: "Last 90 days", value: "90" },
              ].map((item) => (
                <DropdownMenuItem
                  key={item.value}
                  onClick={() => setDateRange(item.value)}
                  className={cn(
                    "cursor-pointer flex items-center justify-between",
                    dateRange === item.value && "bg-white/10 text-orange-400"
                  )}
                >
                  {item.label}
                  {dateRange === item.value && <CheckIcon className="w-4 h-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            onClick={handleExportReport}
            disabled={loading || filteredActions.length === 0}
            className={`h-10 px-4 rounded-xl text-white font-medium disabled:opacity-50 ${isMobile ? 'flex-1' : ''}`}
            style={{ backgroundColor: '#FF7619', boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)' }}
          >
            <Download className="w-4 h-4 mr-2" />
            {`Export (${filteredActions.length})`}
          </Button>
        </div>
      </div>

      {/* Stats Overview — skeleton or real */}
      {loading
        ? <StatsSkeleton isMobile={isMobile} />
        : <ActivityStats dateRange={dateRange} setshowRCA={setshowRCA} stats={stats!} />
      }

      {/* Activity List — skeleton or real */}
      {loading
        ? <ActivityListSkeleton rows={limit} />
        : (
          <ActivityList
            dateRange={dateRange}
            filterType={filterType}
            filteredActions={filteredActions}
            limit={limit}
            orgId={orgId!}
            page={page}
            searchQuery={searchQuery}
            setActivities={setActivities}
            setFilterType={setFilterType}
            setLimit={setLimit}
            setPage={setPage}
            setSearchQuery={setSearchQuery}
            setShowDrawer={setShowDrawer}
          />
        )
      }

      {/* Pagination — hide while loading */}
      {!loading && (
        <Pagination
          currentPage={page}
          onPageChange={setPage}
          totalPages={activities?.pagination.totalPages!}
        />
      )}

      {/* Modals */}
      <Rca setShowDrawer={setShowDrawer} setshowRCA={setshowRCA} showRCA={showRCA} stats={stats} />
      <LogDetails selectedAct={selectedAct!} setShowDrawer={setShowDrawer} showDrawer={showDrawer} />
    </div>
  );
}