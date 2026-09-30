import { Check, Edit3, Eye, EyeOff, Lock, Settings, Shield, X } from 'lucide-react'
import React, { useState } from 'react'
import { Button } from '../../../components/ui/button'
import { Label } from 'recharts'
import { Input } from '../../../components/ui/input'
import { useAppDispatch } from '../../../hooks/redux-hooks'
import { changeStatusOf2FA, updatePassword } from '../../../features/super-admin/profile/profileApi'
import { toast } from '../../../components/ui/sonner'
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors'
import { Badge } from '../../../components/ui/badge'

export type SecuritySettingProps = {
    isEditingPassword:boolean,
    setIsEditingPassword:React.Dispatch<React.SetStateAction<boolean>>,
    error:string,
    setPasswordError:React.Dispatch<React.SetStateAction<string>>,
    isEnable2FA:boolean,
    setIsEnable2FA:React.Dispatch<React.SetStateAction<boolean>>,
    setShowManage2FA:React.Dispatch<React.SetStateAction<boolean>>,
}


const SecuritySetting = (props:SecuritySettingProps) => {
    const {isEditingPassword,setIsEditingPassword,error,setPasswordError,isEnable2FA,setShowManage2FA,setIsEnable2FA} = props
    const [currentPassword,setCurrentPassword]= useState("")
    const [showCurrentPassword,setShowCurrentPassword]=useState(false)
    const [newPassword,setNewPassword]=useState("")
    const [showNewPassword,setShowNewPassword]=useState(false)
    const [confirmPassword,setConfirmPassword]=useState("")

    const dispatch = useAppDispatch()
    

    const getPasswordStrength = () => {
        let score = 0;
        if (newPassword.length >= 8) score++;
        if (/[A-Z]/.test(newPassword)) score++;
        if (/[a-z]/.test(newPassword)) score++;
        if (/\d/.test(newPassword)) score++;
        if (/[@$!%*?&]/.test(newPassword)) score++;

        return score;
    };

      const handleSavePassword = async () => {
        const res = await dispatch(updatePassword({ currentPassword, newPassword }))
    
        if (updatePassword.fulfilled.match(res)) {
          toast.success("updated successfully", successToastStyle)
          setCurrentPassword("")
          setConfirmPassword("")
          setNewPassword("")
          setPasswordError("")
          setIsEditingPassword(false)
        }
        if (updatePassword.rejected.match(res)) {
          toast.error("Failed to update password", errorToastStyle)
        }
      };

       const update2FA = async () => {
          setIsEnable2FA(!isEnable2FA)
          const res = await dispatch(changeStatusOf2FA({ isEnabled: !isEnable2FA }))
          if (changeStatusOf2FA.fulfilled.match(res)) {
            toast.success("Updated 2FA",successToastStyle)
          }
          if (changeStatusOf2FA.rejected.match(res)) {
            toast.error("Failed to change 2FA",errorToastStyle)
            setIsEnable2FA(prev => !prev)
          }
        }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">

            {/* Change Password */}
            <div className="relative  backdrop-blur-xl rounded-2xl  p-6 h-full flex flex-col">

                <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50 h-full"></div>
                <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl border border-white/10 p-6 h-full">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">Password</h3>
                                <p className="text-sm text-gray-400">Update password</p>
                            </div>
                        </div>
                        <Button
                            onClick={() => setIsEditingPassword(!isEditingPassword)}
                            variant="outline"
                            size="sm"
                            className="border-white/10 text-gray-300 hover:bg-white/10 hover:text-white h-9 px-4 rounded-lg"
                        >
                            {isEditingPassword ? (
                                <>
                                    <X className="w-4 h-4 mr-2" />
                                    Cancel
                                </>
                            ) : (
                                <>
                                    <Edit3 className="w-4 h-4 mr-2" />
                                    Change
                                </>
                            )}
                        </Button>
                    </div>

                    {isEditingPassword ? (
                        <div className="space-y-4">
                            <div>
                                <Label className="text-gray-300 mb-2 block text-sm">Current Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <Input
                                        type={showCurrentPassword ? "text" : "password"}
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        style={{ paddingLeft: "35px" }}
                                        placeholder="Enter current password"
                                        className="bg-white/5 border-white/10 text-white h-11 rounded-lg pl-10 pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                    >
                                        {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <Label className="text-gray-300 mb-2 block text-sm">New Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <Input
                                        type={showNewPassword ? "text" : "password"}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        style={{ paddingLeft: "35px" }}
                                        placeholder="Enter new password"
                                        className="bg-white/5 border-white/10 text-white h-11 rounded-lg pl-10 pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                    >
                                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <Label className="text-gray-300 mb-2 block text-sm">Confirm Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <Input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        style={{ paddingLeft: "35px" }}
                                        placeholder="Confirm new password"
                                        className="bg-white/5 border-white/10 text-white h-11 rounded-lg pl-10"
                                    />
                                </div>
                            </div>
                            {error && (
                                <p className="text-sm text-red-400 mt-1">
                                    {error}
                                </p>
                            )}

                            <div className="mt-3">
                                {/* Strength bar */}
                                <div className="relative h-2 w-full rounded-full bg-white/10 overflow-hidden">
                                    <div
                                        className={`
        absolute left-0 top-0 h-full rounded-full transition-all duration-500
        ${getPasswordStrength() === 1 && "w-1/5 bg-red-500"}
        ${getPasswordStrength() === 2 && "w-2/5 bg-orange-500"}
        ${getPasswordStrength() === 3 && "w-3/5 bg-yellow-400"}
        ${getPasswordStrength() === 4 && "w-4/5 bg-lime-400"}
        ${getPasswordStrength() === 5 && "w-full bg-emerald-500"}
      `}
                                    />
                                </div>

                                {/* Strength text */}
                                <div className="flex items-center justify-between mt-1">
                                    <span
                                        className={`text-xs font-medium ${getPasswordStrength() <= 2
                                            ? "text-red-400"
                                            : getPasswordStrength() === 3
                                                ? "text-yellow-400"
                                                : "text-green-400"
                                            }`}
                                    >
                                        {
                                            ["Very Weak", "Weak", "Okay", "Good", "Strong"][
                                            getPasswordStrength() - 1
                                            ] || "—"
                                        }
                                    </span>

                                    <span className="text-xs text-gray-500">
                                        Use 8+ chars, A–Z, a–z, 0–9, symbol
                                    </span>
                                </div>
                            </div>



                            <Button
                                onClick={handleSavePassword}
                                disabled={!error}
                                className="w-full h-10 rounded-lg text-white font-medium disabled:opacity-50"
                                style={{ backgroundColor: '#FF7619', boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)' }}
                            >
                                <Check className="w-4 h-4 mr-2" />
                                Update Password
                            </Button>

                        </div>
                    ) : (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-center">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mx-auto mb-3">
                                    <Lock className="w-8 h-8 text-blue-400" />
                                </div>
                                <p className="text-gray-400 text-sm">Password is secure</p>
                                {/* <p className="text-xs text-gray-500 mt-1">Last updated 30 days ago</p> */}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Two-Factor Authentication */}
            <div className="relative p-6 h-full flex flex-col">

                <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/10 rounded-2xl blur-xl opacity-50 "></div>
                <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">Two-Factor Auth</h3>
                            <p className="text-sm text-gray-400">Extra security layer</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-500/10 border border-blue-500/20">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                                    <Shield className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <p className="text-white font-medium text-sm">2FA</p>
                                    <p className="text-xs text-green-400">Account protected</p>
                                </div>
                            </div>
                            <button type='button' onClick={() => update2FA()}>
                                <Badge className={`${isEnable2FA ? "bg-red-500/20 text-red-400 border-red-500/30" : "bg-emerald-500/20 text-green-400 border-blue-500/30"} px-2 py-1 text-xs cursor-pointer`}>
                                    {isEnable2FA ? "Disable" : "Enable"}
                                </Badge>
                                
                            </button>

                        </div>

                        <div className="text-center py-4">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mx-auto mb-3">
                                <Shield className="w-8 h-8 text-green-400" />
                            </div>
                            <p className="text-gray-400 text-sm">
                                {isEnable2FA
                                    ? "Your account is protected with two-factor authentication"
                                    : "Enable two-factor authentication to better protect your account"}
                            </p>

                            {/* <p className="text-xs text-gray-500 mt-1">2FA configured via authenticator app</p> */}
                        </div>

                        <button className='w-full' onClick={() => setShowManage2FA(true)}>
                            <Button
                                variant="outline"
                                className="w-full h-10 rounded-lg border-white/10 text-gray-300 hover:bg-white/10"

                            >
                                <Settings className="w-4 h-4 mr-2" />
                                Manage 2FA Settings
                            </Button>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default SecuritySetting