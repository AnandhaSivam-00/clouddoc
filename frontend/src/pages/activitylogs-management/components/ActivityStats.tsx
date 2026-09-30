import { Activity, AlertOctagon, AlertTriangle } from 'lucide-react'
import { AuditLogDashboardStats } from '../../../features/super-admin/activity/activityTypes'
import React from 'react'
import { useIsMobile } from '../../../components/ui/use-mobile'

interface ActivityStatsProps {
  dateRange: string,
  stats: AuditLogDashboardStats,
  setshowRCA: React.Dispatch<React.SetStateAction<boolean>>
}
const ActivityStats: React.FC<ActivityStatsProps> = (props) => {
  const { dateRange, stats, setshowRCA } = props
  const isMobile = useIsMobile()
  
  return (
    <div className={`grid gap-3 sm:gap-4 ${isMobile ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50"></div>
        <div className={`relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-5'} border border-white/10 hover:border-white/20 transition-all`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`${isMobile ? 'w-10 h-10' : 'w-11 h-11'} rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg`}>
              <Activity className={`${isMobile ? 'w-6 h-6' : 'w-7 h-7'} p-1 text-white`} />
            </div>
            <span className="text-xs text-gray-400">{dateRange} days</span>
          </div>
          <p className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-white mb-1`}>{stats?.totalActions}</p>
          <p className="text-sm text-gray-400">Total Actions</p>
        </div>
      </div>

      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50"></div>
        <div className={`relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-5'} border border-white/10 hover:border-white/20 transition-all`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`${isMobile ? 'w-10 h-10' : 'w-11 h-11'} rounded-xl bg-gradient-to-br from-red-500 to-cyan-500 flex items-center justify-center shadow-lg`}>
              <AlertTriangle className={`${isMobile ? 'w-6 h-6' : 'w-7 h-7'} p-1 text-white`} />
            </div>
            <span className="text-xs text-gray-400">Errors</span>
          </div>
          <p className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-white mb-1`}>{stats?.failedActions}</p>
          <p className="text-sm text-gray-400">Failed Actions</p>
        </div>
      </div>

      <div className={`relative group ${isMobile ? 'col-span-2' : 'md:col-span-2 lg:col-span-1'}`}>
        {/* Soft glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50" />

        <div className={`relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl ${isMobile ? 'p-4' : 'p-5'} border border-white/10 hover:border-red-500/40 transition-all`}>

          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <div
              className={`${isMobile ? 'w-10 h-10' : 'w-11 h-11'} rounded-xl flex items-center justify-center shadow-lg`}
              style={{ backgroundColor: 'orangered' }}
            >
              <AlertOctagon className={`${isMobile ? 'w-5 h-5' : 'w-6 h-6'} p-1 text-white`} />
            </div>

            <span className="text-xs font-medium text-red-400">
              Recent
            </span>
          </div>

          {/* Count */}
          <p className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-white`}>
            {stats?.recentCriticalActions.length}
          </p>

          {/* Footer */}
          <div className={`flex items-center justify-between`}>
            <p className="text-sm text-gray-400 whitespace-nowrap">
              Critical Actions
            </p>
            {stats?.recentCriticalActions.length > 0 && (
              <div className={`flex items-center gap-2 ${isMobile ? 'w-full justify-end' : ''}`}>
                <span className="text-xs text-gray-500">
                  Requires attention
                </span>
                <button
                  className={`group/view flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer
                   border border-red-500/30 text-white text-xs font-medium animate-pulse bg-red-500
                   hover:bg-red-500/10 hover:border-red-500 transition-all ${isMobile ? 'w-10 justify-center' : ''}`}
                  onClick={() => { setshowRCA(true) }}
                >
                  View
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  )
}

export default ActivityStats