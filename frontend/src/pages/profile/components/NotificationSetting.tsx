import { BellRing, CheckCircle, MessageCircle, Phone } from 'lucide-react'
import React from 'react'
import { useAppDispatch } from '../../../hooks/redux-hooks'
import { updateNotifyVia } from '../../../features/super-admin/profile/profileApi'
import { toast } from '../../../components/ui/sonner'
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors'
import { Badge } from '../../../components/ui/badge'

interface NotificationSettingProps {
    notifyVia: "sms" | "whatsapp"
}
const NotificationSetting:React.FC<NotificationSettingProps> = (props) => {
    const {notifyVia}=props 
    const dispatch = useAppDispatch()
     const updateNotification = async(current:"sms" | "whatsapp") => {
    if(current === notifyVia){
      return;
    }
    const res =await dispatch(updateNotifyVia({via:current}))

    if(updateNotifyVia.fulfilled.match(res)){
      toast.success(res.payload.message,successToastStyle)
    }
    if(updateNotifyVia.rejected.match(res)){
      toast.success(res.payload,errorToastStyle)
    }

  }
  return (
     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="relative p-6 h-full flex flex-col">
          <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50 "></div>
          <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                <BellRing className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Notification </h3>
                <p className="text-sm text-gray-400">Control how you get notified</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                    <MessageCircle className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">SMS</p>
                    <p className="text-xs text-yellow-400">Default</p>
                  </div>
                </div>
                <button type='button' onClick={() => updateNotification("sms")}>
                  <Badge className={`bg-transparent text-yellow-400 "} px-2 py-1 text-xs cursor-pointer w-10 h-10`}>
                    {notifyVia === "sms" ? (<CheckCircle style={{ width: "25px", height: "30px" }} />) : "Enable"}
                  </Badge>

                </button>

              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                    <Phone className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">WhatsApp</p>
                  </div>
                </div>
                <button type='button' onClick={() => updateNotification("whatsapp")}>
                  <Badge className={`bg-transparent text-yellow-400 "} px-2 py-1 text-xs cursor-pointer w-10 h-10 `}>
                    {notifyVia === "whatsapp" ? (<CheckCircle style={{ width: "25px", height: "30px" }}  />) : "Enable"}
                    
                  </Badge>

                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
  )
}

export default NotificationSetting