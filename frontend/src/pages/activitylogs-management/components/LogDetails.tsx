import React, { memo } from "react"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "../../../components/ui/drawer"
import {
  ShieldAlert,
  User,
  Clock,
  UserCircle2,
  LogIn,
  Mail,
  X
} from "lucide-react"
import { formatActionName, getActionStyle } from "../../../utils/index"
import { ActivityDataType } from "../../../features/super-admin/activity/activityTypes"
import { useAppDispatch } from "../../../hooks/redux-hooks"
import { useIsMobile } from "../../../components/ui/use-mobile"
import { clearSelectedActivity } from "../../../features/super-admin/activity/activitySlice"
import { Badge } from "../../../components/ui/badge"
import { Button } from "../../../components/ui/button"

interface LogDetailsProps{
    showDrawer:boolean,
    setShowDrawer:React.Dispatch<React.SetStateAction<boolean>>,
    selectedAct:ActivityDataType
}
const LogDetails: React.FC<LogDetailsProps> = (props) => {
    const {setShowDrawer,showDrawer,selectedAct}= props
    const isMobile = useIsMobile()
    const dispatch = useAppDispatch()
  return (
    <Drawer open={showDrawer} onOpenChange={(open: boolean) => {
        setShowDrawer(open)
        if (!open) {
          dispatch(clearSelectedActivity())
        }
      }} direction="right">
        <DrawerContent className="bg-gradient-to-br from-[#0f0f1e] via-[#121226] to-[#1a1a35] border-white/10 text-white ">
          <div className={`h-full overflow-y-auto ${isMobile ? 'p-3' : 'p-6'}`}>

            {/* HEADER */}
            <DrawerHeader className="px-0 pb-4 sm:pb-6 border-b border-white/10 flex items-start justify-between">
              <div className="flex-1">
                <DrawerTitle className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent`}>
                  Activity Details
                </DrawerTitle>
                <DrawerDescription className="text-gray-400 mt-2 text-sm sm:text-base">
                  Detailed information about the selected action
                </DrawerDescription>
              </div>
              {isMobile && (
                <Button
                  onClick={() => {
                    setShowDrawer(false)
                    dispatch(clearSelectedActivity())
                  }}
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white shrink-0 ml-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              )}
            </DrawerHeader>

            <div className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
              {/* ERROR / SEVERITY */}
              {selectedAct?.errorMessage && (
                <section className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl bg-gradient-to-br from-red-500/20 to-red-600/10 border border-red-500/40 backdrop-blur-sm animate-pulse">
                  <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center ring-2 ring-red-500/30 shrink-0">
                    <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-red-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs uppercase tracking-wider text-red-400 mb-1 font-semibold">Error Message</p>
                    <p className="text-xs sm:text-sm text-red-300 leading-relaxed break-words">
                      {selectedAct.errorMessage}
                    </p>
                  </div>
                </section>
              )}

              {/* ACTION & STATUS */}
              <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 backdrop-blur-sm hover:border-white/20 transition-all duration-300">
                <div>
                  <p className="text-xs uppercase tracking-wider text-gray-400 mb-1 sm:mb-2 font-semibold">Action</p>
                  <p className="text-lg sm:text-xl font-semibold">
                    {selectedAct?.action && formatActionName(selectedAct?.action)}
                  </p>
                </div>

                <Badge
                  className="capitalize text-xs px-3 sm:px-4 py-1 sm:py-1.5 font-medium shadow-lg shrink-0"
                  style={{
                    backgroundColor: getActionStyle(selectedAct?.action!).bg,
                    color: getActionStyle(selectedAct?.action!).color,
                    borderColor: getActionStyle(selectedAct?.action!).border,
                  }}
                >
                  {selectedAct?.status}
                </Badge>
              </section>

              {/* USER INFO */}
              <section className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-5 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 backdrop-blur-sm hover:border-blue-500/30 transition-all duration-300">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center ring-2 ring-white/10 shrink-0">
                  <User className="w-6 h-6 sm:w-7 sm:h-7 text-blue-300" />
                </div>

                <div className="flex-1">
                  <p className="text-xs uppercase tracking-wider text-gray-400 mb-0.5 sm:mb-1 font-semibold">Performed By</p>
                  <p className="font-semibold text-base sm:text-lg">
                    {selectedAct?.user?.firstName}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                    {selectedAct?.user?.email}
                  </p>
                </div>
              </section>

              {/* RESOURCE INFO */}
              <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-transparent p-4 sm:p-6 backdrop-blur-sm hover:border-white/20 transition-all duration-300">
                <p className="text-xs uppercase tracking-wider text-gray-400 mb-3 sm:mb-4 font-semibold">Resource Information</p>

                <div className={`grid ${isMobile ? 'grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4' : 'grid-cols-2 gap-5'}`}>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Type</p>
                    <p className="font-medium text-base">{selectedAct?.resourceType}</p>
                  </div>
                  {
                    selectedAct?.resourceName && (
                      <div className="space-y-1">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Name</p>
                        <p className="font-medium text-base">{selectedAct?.resourceName}</p>
                      </div>
                    )
                  }

                  {
                    selectedAct?.resourceId && (
                      <div className="space-y-1">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Resource ID</p>
                        <p className="truncate font-mono text-sm text-gray-300">{selectedAct?.resourceId}</p>
                      </div>
                    )
                  }


                  <div className="space-y-1">
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Org ID</p>
                    <p className="truncate font-mono text-sm text-gray-300">{selectedAct?.orgId}</p>
                  </div>
                </div>
              </section>

              {/* PERMISSION DETAILS */}
              {selectedAct?.details?.metadata?.requiredPermissions && (
                <section className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-4 sm:p-6 backdrop-blur-sm hover:border-amber-500/30 transition-all duration-300">
                  <p className="text-xs uppercase tracking-wider text-amber-300 mb-3 sm:mb-4 font-semibold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" />
                    Permission Evaluation
                  </p>

                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex justify-between items-center p-3 rounded-xl bg-black/20">
                      <span className="text-sm text-gray-400 uppercase tracking-wide">Role</span>
                      <span className="font-semibold">{selectedAct.details.metadata.role}</span>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400 mb-2 uppercase tracking-wide">Required Permissions</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedAct.details.metadata.requiredPermissions?.map((p: any) => (
                          <Badge key={p} variant="outline" className="text-xs px-3 py-1 border-amber-500/30 bg-amber-500/10 text-amber-200">
                            {p}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400 mb-2 uppercase tracking-wide">User Permissions</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedAct.details.metadata.userPermissions?.map((p: any) => (
                          <Badge
                            key={p}
                            variant="outline"
                            className="text-xs px-3 py-1 border-white/20 bg-white/5"
                          >
                            {p}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between items-center p-3 rounded-xl bg-black/20">
                      <span className="text-sm text-gray-400 uppercase tracking-wide">Check Duration</span>
                      <span className="font-semibold font-mono">
                        {selectedAct.details.metadata.checkDuration} ms
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                      <p className="text-xs uppercase tracking-wide text-red-400 mb-1 font-semibold">Reason</p>
                      <p className="text-sm text-red-300">{selectedAct.details.metadata.reason}</p>
                    </div>
                  </div>
                </section>
              )}

              {/* OPTIONAL CONTEXT METADATA */}
              {(selectedAct?.details.metadata.email ||
                selectedAct?.details.metadata.loginTime) && (
                  <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-4 sm:p-6 backdrop-blur-sm hover:border-emerald-500/30 transition-all duration-300">
                    <p className="text-xs uppercase tracking-wider text-emerald-300 mb-3 sm:mb-4 font-semibold flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      Context Details
                    </p>

                    <div className="space-y-2 sm:space-y-3">
                      {selectedAct?.details.metadata.email && (
                        <div className="flex justify-between items-center p-4 rounded-xl bg-black/30 hover:bg-black/40 transition-colors duration-200 group">
                          <span className="text-sm text-gray-400 uppercase tracking-wide flex items-center gap-2">
                            <Mail className="w-4 h-4 text-emerald-400" />
                            Email
                          </span>
                          <span className="text-sm font-medium text-emerald-100 group-hover:text-emerald-50 transition-colors">
                            {selectedAct?.details.metadata.email}
                          </span>
                        </div>
                      )}

                      {selectedAct?.details.metadata.loginTime && (
                        <div className="flex justify-between items-center p-4 rounded-xl bg-black/30 hover:bg-black/40 transition-colors duration-200 group">
                          <span className="text-sm text-gray-400 uppercase tracking-wide flex items-center gap-2">
                            <Clock className="w-4 h-4 text-emerald-400" />
                            Login Time
                          </span>
                          <span className="text-sm font-mono font-medium text-emerald-100 group-hover:text-emerald-50 transition-colors">
                            {new Date(
                              selectedAct.details.metadata.loginTime
                            ).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {selectedAct?.details.newValues?.lastLoginAt && (
                <div className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 p-6 backdrop-blur-sm hover:border-blue-500/30 transition-all duration-300">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400 uppercase tracking-wide flex items-center gap-2">
                      <LogIn className="w-5 h-5 text-blue-400" />
                      Last Login At
                    </span>
                    <span className="font-semibold font-mono text-blue-100">
                      {new Date(
                        selectedAct.details.newValues.lastLoginAt
                      ).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {
                selectedAct?.action === "FILE_SHARE" && (
                  <div className='rounded-2xl border border-blue border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-black-500/5 p-4'>
                    <span>Shared With</span>
                    {
                      selectedAct?.details.newValues.map((user: any) => (
                        <div className="space-y-4 mt-2 mb-2" key={user._id}>
                          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 relative">
                            <UserCircle2 className="w-6 h-6 text-green-300" />

                            <div className='flex flex-col'>
                              <span className="font-medium">
                                {user?.name}
                              </span>
                              <span className='text-gray-400 text-xs'>{user.email}</span>
                            </div>
                            <span className='text-xs absolute right-3'>
                              Expire At: <span className='text-gray-400 text-xs'>
                                {new Date(user.deadline).toLocaleDateString()}
                              </span>
                            </span>
                          </div>

                        </div>
                      )
                      )
                    }
                  </div>)
              }


              {/* REQUEST CONTEXT */}
              <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-transparent p-4 sm:p-6 backdrop-blur-sm hover:border-white/20 transition-all duration-300">
                <p className="text-xs uppercase tracking-wider text-gray-400 mb-3 sm:mb-4 font-semibold">
                  Request Context
                </p>

                <div className="space-y-2 sm:space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                    <Clock className="w-5 h-5 text-blue-400" />
                    <span className="font-medium">{new Date(selectedAct?.timestamp!).toLocaleString()}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/5">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">IP Address</p>
                    <span className="font-mono text-sm">
                      {selectedAct?.ipAddress}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/5">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">User Agent</p>
                    <p className="text-xs font-mono text-gray-300 break-all leading-relaxed">
                      {selectedAct?.userAgent}
                    </p>
                  </div>
                </div>
              </section>


            </div>
          </div>
        </DrawerContent>
      </Drawer>
  )
}

export default memo(LogDetails)
