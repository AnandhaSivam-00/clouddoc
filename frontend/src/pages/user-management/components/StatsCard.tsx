import { Activity, Users } from 'lucide-react'

type StatsCardProps = {
  activeUsers: number
  totalUsers: number
}
const StatsCard = (props: StatsCardProps) => {
  const { activeUsers, totalUsers } = props
  return (
    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
      {/* Total Users */}
      <div className="relative group h-full">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-2xl blur-xl"></div>
        <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/10 h-full flex flex-row justify-between items-center gap-3">
          <div className={`w-10 sm:w-12 h-10 sm:h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg`}>
            <Users className="w-5 sm:w-6 h-5 sm:h-6 text-white" />
          </div>
          <div className=''>
            <p className="text-[2.5rem]! sm:text-3xl font-bold text-white text-center">{totalUsers}</p>
            <p className="text-gray-400 text-xs sm:text-sm text-center">Total Users</p>
          </div>
        </div>
      </div>

      {/* Active Now */}
      <div className="relative group h-full">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-2xl blur-xl"></div>
        <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/10 h-full flex flex-row justify-between items-center gap-3">
          <div className={`w-10 sm:w-12 h-10 sm:h-12 rounded-xl bg-gradient-to-br from-orange-500! to-orange-600 flex items-center justify-center shadow-lg`}>
            <Users className="w-5 sm:w-6 h-5 sm:h-6 text-white" />
          </div>
          <div className=''>
            <p className="text-[2.5rem]! sm:text-3xl font-bold text-white text-center">{activeUsers}</p>
            <p className="text-gray-400 text-xs sm:text-sm text-center">Active Now</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StatsCard