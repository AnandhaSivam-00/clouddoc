import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Database, RefreshCw, AlertTriangle, CheckCircle, XCircle, Eye, Download, WifiOff, Activity, ShieldCog } from 'lucide-react';

import { toast } from '../../components/ui/sonner';
import { Skeleton } from '../../components/ui/skeleton';

import { RootState } from '../../store';
import { useAppSelector } from '../../hooks/redux-hooks';

import { checkSystemHealth, exportHealthLogs } from '../../features/health/healthcheckApi';
import { authUser } from '../../features/auth/authSlice';

import { formatDateTime } from '../../utils/datetimeFormattor';
import { captializeFirstLetter } from '../../utils/textFormattor';
import { 
  errorToastStyle, 
  infoToastStyle, 
} from '../../utils/toastBgColors';
import { useIsMobile } from '../../components/ui/use-mobile';


const HealthCheckPage: React.FC = () => {
  const dispatch = useDispatch();
  const user = useAppSelector(authUser);
  const { status: healthStatus, loading } = useSelector((state: RootState) => state.health);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [internetSpeed, setInternetSpeed] = useState<number | null>(null);
  const [isSpeedSupported, setIsSpeedSupported] = useState<boolean>(true);
  const isMobile = useIsMobile();

  // Transform API data to component format
  const transformSystemInfo = () => {
    if (!healthStatus) return null;

    // Format uptime from seconds to human-readable format
    const formatUptime = (seconds: number) => {
      const days = Math.floor(seconds / (24 * 60 * 60));
      const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));

      let result = '';
      if (days > 0) result += `${days} day${days > 1 ? 's' : ''}`;
      if (hours > 0) {
        if (result) result += ', ';
        result += `${hours} hour${hours > 1 ? 's' : ''}`;
      }
      return result || '0 minutes';
    };

    // Format memory from MB/GB to consistent format
    const formatMemory = (value: string) => {
      if (value.includes('GB')) {
        return parseFloat(value);
      } else if (value.includes('MB')) {
        return parseFloat(value) / 1024;
      }
      return parseFloat(value);
    };

    // Calculate database memory usage
    const calculateDatabaseMemory = () => {
      const dataSizeMB = parseFloat(healthStatus.services.database.details.dataSize.split(' ')[0]);
      const indexSizeMB = parseFloat(healthStatus.services.database.details.indexSize.split(' ')[0]);
      const totalUsedMB = dataSizeMB + indexSizeMB;
      const totalMB = 567;

      return {
        used: totalUsedMB,
        total: totalMB,
        percentage: Math.round((totalUsedMB / totalMB) * 100)
      };
    };

    return {
      status: healthStatus.status,
      lastUpdated: formatDateTime(new Date(healthStatus.timestamp)),
      uptime: formatUptime(healthStatus.uptime),
      environment: healthStatus.environment,
      version: healthStatus.version,
      responseTime: `${healthStatus.responseTime} ms`,
      platform: healthStatus.system.platform,
      nodeVersion: healthStatus.system.nodeVersion,
      databaseMemoryUsage: calculateDatabaseMemory(),
      memoryUsage: {
        used: formatMemory(healthStatus.system.memory.used),
        total: formatMemory(healthStatus.system.memory.total),
        percentage: healthStatus.system.memory.usagePercentage
      },
      cpuCores: healthStatus.system.cpu.cores,
      cpuModel: healthStatus.system.cpu.model,
      loadAverage: healthStatus.system.cpu.loadAverage.join(', ')
    };
  };

  // Transform services data
  const transformServices = () => {
    if(!healthStatus) return [];

    return Object.entries(healthStatus.services).map(([name, service]) => ({
      name: captializeFirstLetter(name),
      status: service.status === 'up' ? 'operational' :
              service.status === 'down' ? 'offline' : 'degraded',
      responseTime: service.responseTime ? `${service.responseTime} ms` : 'N/A',
      details: service.message || 'No details available'
    }));
  };

  const systemInfo = transformSystemInfo();
  const services = transformServices();

  const handleExport = async () => {
    if(isExporting) return;
    setIsExporting(true);
    try {
      const blob = await exportHealthLogs();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${import.meta.env.VITE_WEB_APPLICATION_NAME}-system-logs-${new Date().toISOString()}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } 
    catch(error) {
      console.error('Failed to export logs:', error);
      toast.error(`Oops... Failed to export logs. ${error}`, errorToastStyle);
    } 
    finally {
      setIsExporting(false);
    }
  };

  // Quick actions
  const quickActions = [
    { name: 'View Logs', icon: Eye, action: () => console.log('Opening logs...') },
    { name: 'Export Report', icon: Download, action: handleExport, disabled: isExporting }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'operational':
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'degraded':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'offline':
      case 'unhealthy':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'operational':
      case 'healthy':
        return <span className="text-green-400 capitalize">{status}</span>;
      case 'degraded':
        return <span className="text-yellow-400 capitalize">{status}</span>;
      case 'offline':
      case 'unhealthy':
        return <span className="text-red-400 capitalize">{status}</span>;
      default:
        return <span className="text-gray-400 capitalize">{status}</span>;
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);

    try {
      await dispatch(checkSystemHealth({}) as any);
    }
    catch(error) {
      console.error('Failed to refresh health check:', error);
      toast.error(`Oops... Failed to refresh health check. ${error}`, errorToastStyle);
    }
    finally {
      setIsRefreshing(false);
      toast.info('Health refreshed...', infoToastStyle)
    }
  };

  // Fetch health data on component mount
  useEffect(() => {
    if(!healthStatus) {
      dispatch(checkSystemHealth({}) as any);
    }

    console.log('Health status updated:', healthStatus);
  }, [healthStatus]);

  // Handle Internet Speed polling
  useEffect(() => {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    
    if (connection && connection.downlink !== undefined) {
      setIsSpeedSupported(true);
      
      const updateSpeed = () => {
        setInternetSpeed(connection.downlink);
      };
      
      // Initial set
      updateSpeed();
      
      // Poll every 5 seconds
      const intervalId = setInterval(updateSpeed, 5000);
      
      return () => clearInterval(intervalId);
    } else {
      setIsSpeedSupported(false);
    }
  }, []);

  if(loading && !healthStatus) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
        <div className={`${isMobile ? 'px-4' : 'px-6'} h-full py-8 flex flex-col`}>
          {/* Header Skeleton */}
          <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'} mb-6 shrink-0`}>
            <div>
              <Skeleton className="h-8 w-64 mb-2" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className={`h-10 rounded-xl ${isMobile ? 'w-full' : 'w-32'}`} />
          </div>

          {/* Main Content Skeleton */}
          <div className={`grid gap-6 flex-1 min-h-0 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'}`}>
            {/* General Status Skeleton */}
            <div className="relative group h-[500px]">
              <div className={`relative rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <Skeleton className="h-6 w-40 mb-6" />
                <div className="flex flex-col items-center mb-6">
                  <Skeleton className={`${isMobile ? 'w-12 h-12' : 'w-16 h-16'} rounded-full mb-3`} />
                  <Skeleton className="h-6 w-48 mb-2" />
                </div>
                <div className="space-y-4 flex-1">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex justify-between">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                  <div className="mt-6">
                    <Skeleton className="h-5 w-40 mb-3" />
                    <div className="space-y-3">
                      <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-32" /></div>
                      <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-32" /></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Services Status Skeleton */}
            <div className="relative group h-[500px]">
              <div className={`relative rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <Skeleton className="h-6 w-40 mb-6" />
                <div className="grid grid-cols-1 gap-4 flex-1">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className={`border border-white/10 rounded-xl ${isMobile ? 'p-3' : 'p-4'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <Skeleton className="w-5 h-5 rounded-full" />
                          <Skeleton className="h-5 w-32" />
                        </div>
                        <Skeleton className="w-4 h-4 rounded-full" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between"><Skeleton className="h-4 w-16" /><Skeleton className="h-4 w-20" /></div>
                        <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-16" /></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column Skeleton */}
            <div className={`space-y-6 h-full flex flex-col min-h-0 ${isMobile ? '' : 'lg:col-span-1'}`}>
              <div className="relative group shrink-0">
                <div className={`relative rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                  <Skeleton className="h-6 w-32 mb-6" />
                  <div className="space-y-3">
                    {[...Array(2)].map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full rounded-xl" />
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="relative group flex-1 min-h-0 min-h-[200px]">
                <div className={`relative rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                  <Skeleton className="h-6 w-32 mb-6" />
                  <div className="text-center py-8 flex-1 flex flex-col justify-center items-center">
                    <Skeleton className="w-12 h-12 rounded-full mb-3" />
                    <Skeleton className="h-4 w-40" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show empty state if no data
  if(!systemInfo) {
    return (
      <div className="h-full flex items-center justify-center" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
        <div className="text-center">
          <Database className="w-12 h-12 text-gray-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">No Health Data Available</h2>
          <p className="text-gray-400">System health information could not be loaded</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
      <div className={`${isMobile ? 'px-4' : 'px-6'} h-full py-8 flex flex-col`}>
        {/* Header */}
        <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'} mb-6 shrink-0`}>
          <div>
            <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-semibold text-white`}>Website Health Check</h1>
            <p className="text-gray-400 text-sm">Monitoring system status and services</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`h-10 px-4 rounded-xl transition-all shadow-lg text-white font-semibold flex items-center gap-2 text-sm ${isMobile ? 'w-full justify-center' : ''}`}
            style={{
              backgroundColor: 'var(--theme-accent)',
              boxShadow: '0 10px 15px -3px rgba(var(--theme-primary-rgb), 0.3)'
            }}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* Main Content - Responsive Layout */}
        <div className={`grid gap-6 flex-1 min-h-0 ${
          isMobile 
            ? 'grid-cols-1' 
            : 'grid-cols-1 lg:grid-cols-3'
        }`}>
          {/* General Status */}
          <div className="relative group h-full">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-2xl blur-xl"></div>
            <div className={`relative backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col overflow-y-auto custom-scrollbar`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
              <h2 className="text-lg font-semibold text-white mb-6">General Status</h2>
              
              {/* Status Icon */}
              <div className="flex flex-col items-center mb-6">
                <div className={`${isMobile ? 'w-12 h-12' : 'w-16 h-16'} rounded-full bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-3`}>
                  <ShieldCog strokeWidth={1.5} className={`${isMobile ? 'w-6 h-6' : 'w-10 h-10'} ${systemInfo.status === 'healthy' ? 'text-green-400' : (
                    systemInfo.status === 'degraded' ? 'text-yellow-400' : 'text-red-400')}`} />
                </div>
                <h3 className={`${isMobile ? 'text-lg' : 'text-2xl'} font-semibold text-white mb-2`}>System is {systemInfo.status}</h3>
              </div>

              {/* System Details */}
              <div className="space-y-3 text-sm flex-1">
                <div className="flex justify-between">
                  <span className="text-gray-400">Last Updated:</span>
                  <span className={`text-white ${isMobile ? 'text-xs' : 'text-xs'}`}>{systemInfo.lastUpdated}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Uptime:</span>
                  <span className="text-white">{systemInfo.uptime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Environment:</span>
                  <span className="text-white">{systemInfo.environment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Version:</span>
                  <span className="text-white">{systemInfo.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Overall Response Time:</span>
                  <span className="text-white">{systemInfo.responseTime}</span>
                </div>

                {/* System Information */}
                <div className="mt-6">
                  <h4 className="text-white font-semibold mb-3 text-sm">System Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Platform:</span>
                      <span className={`text-white ${isMobile ? 'text-xs' : 'text-xs'}`}>{systemInfo.platform}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Node.js Version:</span>
                      <span className="text-white">{systemInfo.nodeVersion}</span>
                    </div>
                  </div>
                </div>

                {/* Database Memory Usage */}
                <div className="mt-6">
                  <h4 className="text-white font-semibold mb-3 text-sm">Database Memory Usage (Total: 567 MB)</h4>
                  <div className="w-full bg-gray-700/50 rounded-full h-2 mb-2">
                    <div 
                      className="bg-gradient-to-r from-purple-500 to-cyan-500 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${systemInfo.databaseMemoryUsage.percentage}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">{systemInfo.databaseMemoryUsage.percentage}%</span>
                    <span className="text-white">{systemInfo.databaseMemoryUsage.used.toFixed(1)} MB used of {systemInfo.databaseMemoryUsage.total} MB total</span>
                  </div>
                </div>

                {/* CPU Details */}
                <div className="mt-6">
                  <h4 className="text-white font-semibold mb-3 text-sm">CPU Details</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Cores:</span>
                      <span className="text-white">{systemInfo.cpuCores} Cores</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Model:</span>
                      <span className={`text-white ${isMobile ? 'text-xs' : 'text-xs'}`}>{systemInfo.cpuModel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Load Average:</span>
                      <span className="text-white">{systemInfo.loadAverage}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Services Status */}
          <div className="relative group h-full">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-2xl blur-xl"></div>
            <div className={`relative backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col overflow-y-auto custom-scrollbar`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
              <h2 className="text-lg font-semibold text-white mb-6">Services Status</h2>
              
              <div className="grid grid-cols-1 gap-4 flex-1">
                {services.map((service, index) => (
                  <div key={index} className={`bg-gradient-to-r from-gray-800/40 to-gray-700/30 border border-white/10 rounded-xl ${isMobile ? 'p-3' : 'p-4'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Database className="w-5 h-5 text-blue-400" />
                        <span className="text-white font-semibold">{service.name}</span>
                      </div>
                      {getStatusIcon(service.status)}
                    </div>
                    <div className="text-sm space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Status:</span>
                        {getStatusText(service.status)}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Response Time:</span>
                        <span className="text-white">{service.responseTime}</span>
                      </div>
                      <div className="text-gray-400 text-xs mt-2">{service.details}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions & Recent Alerts */}
          <div className={`space-y-6 h-full flex flex-col min-h-0 ${isMobile ? '' : 'lg:col-span-1'}`}>
            {/* Quick Actions */}
            {user?.role === 'super-admin' && (
              <div className="relative group shrink-0">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-red-500/10 rounded-2xl blur-xl"></div>
                <div className={`relative backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                  <h2 className="text-lg font-semibold text-white mb-6">Quick Actions</h2>
                  
                  <div className="space-y-3">
                    {quickActions.map((action, index) => (
                        <button
                          key={index}
                          onClick={action.action}
                          disabled={action.disabled}
                          className={`w-full flex items-center gap-3 ${isMobile ? 'p-3' : 'p-3'} bg-gradient-to-r from-gray-800/40 to-gray-700/30 border border-white/10 rounded-xl hover:border-white/20 transition-all duration-200 text-white group disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer`}
                        >
                          <action.icon className="w-4 h-4 text-gray-400 group-hover:text-white" />
                          <span className="font-medium text-sm">
                            {action.name === 'Export Report' && isExporting ? 'Exporting...' : action.name}
                          </span>
                        </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

             {/* Internet Speed */}
            <div className="relative group flex-1 min-h-0">
              <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-2xl blur-xl"></div>
              <div className={`relative backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 h-full flex flex-col`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <h2 className="text-lg font-semibold text-white mb-6">Internet Speed</h2>
                <div className="text-center py-8 flex-1 flex flex-col justify-center items-center">
                  {isSpeedSupported ? (
                    <>
                      <div className="relative mb-6">
                        <div className="absolute inset-0 bg-[var(--theme-accent)]/20 blur-xl rounded-full"></div>
                        <Activity className={`${isMobile ? 'w-12 h-12' : 'w-16 h-16'} text-[var(--theme-accent)] relative z-10`} />
                      </div>
                      <div className="flex items-end justify-center gap-2 mb-2">
                        <span className="text-4xl font-bold text-white tracking-tight">
                          {internetSpeed !== null ? internetSpeed.toFixed(1) : '--'}
                        </span>
                        <span className="text-[var(--theme-accent)] font-medium pb-1">Mbps</span>
                      </div>
                      <p className="text-gray-400 text-sm">Real-time downlink estimation</p>
                    </>
                  ) : (
                    <>
                      <WifiOff className={`${isMobile ? 'w-10 h-10' : 'w-12 h-12'} text-gray-500 mx-auto mb-4`} />
                      <p className="text-gray-400 text-sm text-center">Your browser didn't support this feature</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthCheckPage;
