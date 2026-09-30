import { useState } from 'react'
import SecuritySetting from '../components/SecuritySetting';
import NotificationSetting from '../components/NotificationSetting';
import TwoFA from '../modals/TwoFA';
import { Check } from 'lucide-react';
import { authUser, selectIsTwoFactorEnabled } from '../../../features/auth/authSlice';
import { useAppSelector } from '../../../hooks/redux-hooks';
import { useTheme } from '../../../contexts/ThemeContext';

const Settings = () => {
    const user = useAppSelector(authUser);
    let is2FA = useAppSelector(selectIsTwoFactorEnabled);
    let notifyVia = user?.notifyVia;

    const { themeColor, setThemeColor } = useTheme();

    const [isEditingPassword, setIsEditingPassword] = useState(false);
    const [_passwordError, setPasswordError] = useState("");
    const [isEnable2FA, setIsEnable2FA] = useState(is2FA)
    const [showManage2FA, setShowManage2FA] = useState(false)

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [twoFAMethod, setTwoFAMethod] = useState<"email" | "sms">("email");

    const STRONG_PASSWORD_REGEX =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    const validatePassword = () => {
        if (!currentPassword) {
            return "Enter Current Password"
        }
        if (newPassword === currentPassword) {
            return "New password must be different from current password";
        }

        if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
            return "Password must be at least 8 characters, include uppercase, lowercase, number, and special character";
        }

        if (newPassword !== confirmPassword) {
            return "Passwords do not match";
        }

        return "";
    };

    const error = validatePassword();

    return (
        <div className="space-y-6">
            {/* Theme Settings */}
            <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-3xl blur-xl" />

                <div className="relative bg-[#1a1a2e]/80 backdrop-blur-xl rounded-3xl border border-white/10 p-6 space-y-6">
                    <div>
                        <h3 className="text-xl font-bold text-white mb-1">Color Theme</h3>
                        <p className="text-sm text-gray-400">
                            Choose a color theme that will be applied across the entire application
                        </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        {/* Blue Theme */}
                        <button
                            onClick={() => setThemeColor('blue')}
                            className={`relative p-6 rounded-xl border-2 transition-all overflow-hidden ${themeColor === 'blue'
                                ? 'border-[#3b82f6] bg-[#3b82f6]/10'
                                : 'border-white/10 hover:border-white/20'
                                }`}
                        >
                            {themeColor === 'blue' && (
                                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#3b82f6] flex items-center justify-center">
                                    <Check className="w-4 h-4 text-white" />
                                </div>
                            )}
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#3b82f6] to-[#06b6d4] shadow-lg shadow-blue-500/50"></div>
                                <div className="text-center">
                                    <p className="text-white text-sm font-medium mb-1">Blue</p>
                                    <p className="text-xs text-gray-400">Default theme</p>
                                </div>
                            </div>
                        </button>

                        {/* Green Theme */}
                        <button
                            onClick={() => setThemeColor('green')}
                            className={`relative p-6 rounded-xl border-2 transition-all overflow-hidden ${themeColor === 'green'
                                ? 'border-[#10b981] bg-[#10b981]/10'
                                : 'border-white/10 hover:border-white/20'
                                }`}
                        >
                            {themeColor === 'green' && (
                                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#10b981] flex items-center justify-center">
                                    <Check className="w-4 h-4 text-white" />
                                </div>
                            )}
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#10b981] to-[#14b8a6] shadow-lg shadow-emerald-500/50"></div>
                                <div className="text-center">
                                    <p className="text-white text-sm font-medium mb-1">Green</p>
                                    <p className="text-xs text-gray-400">Nature theme</p>
                                </div>
                            </div>
                        </button>

                        {/* White Theme */}
                        <button
                            onClick={() => setThemeColor('white')}
                            className={`relative p-6 rounded-xl border-2 transition-all overflow-hidden ${themeColor === 'white'
                                ? 'border-gray-400 bg-gray-100/10'
                                : 'border-white/10 hover:border-white/20'
                                }`}
                        >
                            {themeColor === 'white' && (
                                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center">
                                    <Check className="w-4 h-4 text-white" />
                                </div>
                            )}
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-white to-gray-200 shadow-lg border border-gray-300"></div>
                                <div className="text-center">
                                    <p className="text-white text-sm font-medium mb-1">White</p>
                                    <p className="text-xs text-gray-400">Clean theme</p>
                                </div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>

            {/* Security Settings */}
            <SecuritySetting 
                error={error} 
                isEditingPassword={isEditingPassword} 
                isEnable2FA={isEnable2FA} 
                setIsEditingPassword={setIsEditingPassword} 
                setIsEnable2FA={setIsEnable2FA} 
                setPasswordError={setPasswordError} 
                setShowManage2FA={setShowManage2FA} 
            />

            {/* Notification Settings  */}
            <NotificationSetting notifyVia={notifyVia!} />

            {/* Two Factor Authentication Modal */}
            <TwoFA 
                setShowManage2FA={setShowManage2FA} 
                setTwoFAMethod={setTwoFAMethod} 
                showManage2FA={showManage2FA} 
                twoFAMethod={twoFAMethod} 
            />

        </div >
    )
}

export default Settings