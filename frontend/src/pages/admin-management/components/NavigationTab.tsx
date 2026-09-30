import React from 'react'
import { Button } from '../../../components/ui/button'
import { LayoutDashboard, Shield } from 'lucide-react'
import { AdminView } from '..'
import OrgFilter from '../../../components/OrgFilter'
import { authUser } from '../../../features/auth/authSlice'
import { useAppSelector } from '../../../hooks/redux-hooks'

type NavigationTabProps = {
  activeView: AdminView,
  setActiveView: React.Dispatch<React.SetStateAction<AdminView>>
}

const NavigationTab = (props: NavigationTabProps) => {
  const { activeView, setActiveView } = props
  const user = useAppSelector(authUser)

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-2xl blur-xl"></div>
      <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl p-4 border border-white/10 flex flex-col sm:flex-row justify-between items-center">
        <div className="flex gap-2 flex-row sm:w-50 pb-3 sm:pb-0">
          <Button
            onClick={() => setActiveView('admins')}
            variant="ghost"
            className={`h-10 px-5 rounded-xl font-medium transition-all cursor-pointer ${activeView === 'admins'
              ? 'bg-gradient-to-r from-[#FF7619] to-[#9A18FB] text-white shadow-lg'
              : 'text-gray-400 hover:text-white hover:bg-white/10'
              } w-full flex-1`}
          >
            <Shield className="w-4 h-4 mr-1" />
            List of Admins
          </Button>
          <Button
            onClick={() => setActiveView('dashboard')}
            variant="ghost"
            className={`h-10 px-5 rounded-xl font-medium transition-all cursor-pointer ${activeView === 'dashboard'
              ? 'bg-gradient-to-r from-[#FF7619] to-[#9A18FB] text-white shadow-lg'
              : 'text-gray-400 hover:text-white hover:bg-white/10'
              } w-full flex-1`}
          >
            <LayoutDashboard className="w-4 h-4 mr-1" />
            Metrics
          </Button>

        </div>

        {user?.role === 'super-admin' && (
          <OrgFilter className='pb-0! mb-0!' />
        )}
      </div>
    </div>
  )
}

export default NavigationTab