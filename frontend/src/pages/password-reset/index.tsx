import { useEffect, useState } from "react"
import { Button } from "../../components/ui/button"
import { Input } from "../../components/ui/input"
import { Eye, EyeOff, Loader, Send, ArrowLeft } from "lucide-react"
import { useAppDispatch, useAppSelector } from "../../hooks/redux-hooks"
import { resetPassword, sendPasswordResetToken, verifyPasswordResetToken } from "../../features/password-reset/passwordResetApi"
import { toast } from "../../components/ui/sonner"
import { errorToastStyle, successToastStyle } from "../../utils/toastBgColors"
import { useNavigate } from "react-router-dom"
import { useIsMobile } from "../../components/ui/use-mobile"

import BrandLogo from '../../assets/image.png'

export const PasswordResetPage = () => {
    const isMobile = useIsMobile();
    const [email, setEmail] = useState("")
    const [token, setToken] = useState("")
    const [seconds, setSeconds] = useState<number | null>(null);
    const [newPassword, setNewPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [showNewPassword, setShowNewPassword] = useState(false);
    const { loading, showTokenInput, showPasswordInut } = useAppSelector(state => state.passwordReset)
    const dispatch = useAppDispatch()
    const navigate = useNavigate()

    useEffect(() => {
        if (seconds === null || seconds === 0) return;

        const timer = setInterval(() => {
            setSeconds((prev) => (prev !== null ? prev - 1 : null));
        }, 1000);

        return () => clearInterval(timer);
    }, [seconds]);

    const sendPRT = async () => {
        const res = await dispatch(sendPasswordResetToken({ email }))
        if (sendPasswordResetToken.fulfilled.match(res)) {
            toast.success(res.payload.message, successToastStyle)
            setSeconds(30)
        }
        if (sendPasswordResetToken.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }
    }

    const verifyPRT = async () => {
        const res = await dispatch(verifyPasswordResetToken({ email, token }))

        if (verifyPasswordResetToken.fulfilled.match(res)) {
            toast.success(res.payload.message, successToastStyle)
        }
        if (verifyPasswordResetToken.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }
    }

    const resetPasswordInDB = async () => {
        const res = await dispatch(resetPassword({ email, newPassword, confirmPassword }))
        if (resetPassword.fulfilled.match(res)) {
            toast.success(res.payload.message, successToastStyle)
            navigate("/")
        }
        if (resetPassword.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }

    }

    return (
        <div
            className={`w-full min-h-screen flex justify-center items-center text-white ${isMobile ? 'px-4 py-6' : 'p-0'}`}
            style={{
                background: 'var(--theme-bg-page)',
                color: 'var(--theme-text-primary)',
            }}
        >
            <div className={`w-full ${isMobile ? 'max-w-sm' : 'max-w-md'}`}>
                {/* Mobile back button */}
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className={`mb-6 inline-flex items-center gap-2 text-sm text-[var(--theme-text-secondary)] ${isMobile ? 'block' : 'hidden'}`}
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                </button>

                {/* Header */}
                <div className={`mb-8 ${isMobile ? 'text-center' : ''}`}>
                    <div className={`flex items-center gap-3 mb-3 ${isMobile ? 'justify-center' : ''}`}>
                        <img src={BrandLogo} alt="Logo" className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'}`}/>
                        <h1 className={`font-bold text-[var(--theme-text-primary)] ${isMobile ? 'text-xl' : 'text-2xl'}`}>
                            Password Reset
                        </h1>
                    </div>
                    <p className={`text-[var(--theme-text-secondary)] ${isMobile ? 'text-xs' : 'text-sm'}`}>
                        Securely reset your account password
                    </p>
                </div>

                {/* Email Step */}
                <div className={`space-y-4 ${isMobile ? 'mb-6' : 'mb-8'}`}>
                    <div>
                        <label htmlFor="email" className={`block font-semibold text-[var(--theme-text-primary)] mb-2 ${isMobile ? 'text-sm' : 'text-base'}`}>
                            Email Address
                        </label>
                        <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={showTokenInput || showPasswordInut}
                            placeholder="Enter your email"
                            className={`w-full px-4 bg-[#1a1a2e]/50 text-white placeholder:text-gray-500 rounded-xl transition-all border border-white/20 hover:border-white/30 focus:border-[var(--theme-accent)] ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                        />
                    </div>

                    {(!showTokenInput && !showPasswordInut) && (
                        <Button
                            onClick={() => sendPRT()}
                            disabled={loading || !email}
                            className={`w-full font-semibold text-white transition-all ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                            style={{
                                backgroundColor: 'var(--theme-accent)',
                                opacity: loading || !email ? 0.6 : 1
                            }}
                        >
                            {loading ? (
                                <>
                                    <Loader className="mr-2 h-4 w-4 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                'Send Reset Token'
                            )}
                        </Button>
                    )}
                </div>

                {/* Token Verification Step */}
                {showTokenInput && (
                    <div className={`space-y-4 ${isMobile ? 'mb-6' : 'mb-8'}`}>
                        <div>
                            <label htmlFor="token" className={`block font-semibold text-[var(--theme-text-primary)] mb-2 ${isMobile ? 'text-sm' : 'text-base'}`}>
                                Verification Token
                            </label>
                            <Input
                                id="token"
                                type="text"
                                value={token}
                                onChange={(e) => setToken(e.target.value)}
                                placeholder="Enter the token from your email"
                                className={`w-full px-4 bg-[#1a1a2e]/50 text-white placeholder:text-gray-500 rounded-xl transition-all border border-white/20 hover:border-white/30 focus:border-[var(--theme-accent)] ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                            />
                        </div>

                        <Button
                            onClick={() => verifyPRT()}
                            disabled={loading || !token}
                            className={`w-full font-semibold text-white transition-all ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                            style={{
                                backgroundColor: 'var(--theme-accent)',
                                opacity: loading || !token ? 0.6 : 1
                            }}
                        >
                            {loading ? (
                                <>
                                    <Loader className="mr-2 h-4 w-4 animate-spin" />
                                    Verifying...
                                </>
                            ) : (
                                'Verify Token'
                            )}
                        </Button>

                        <button
                            className={`w-full flex items-center justify-center gap-2 text-[var(--theme-accent)] font-medium transition-all ${
                                seconds === null || seconds > 0
                                    ? "opacity-50 cursor-not-allowed"
                                    : "hover:opacity-80 cursor-pointer"
                            } ${isMobile ? 'text-sm py-2' : 'py-3'}`}
                            disabled={seconds === null || seconds > 0}
                            onClick={() => {
                                sendPRT();
                                setSeconds(30);
                            }}
                        >
                            <Send className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                            {seconds === null
                                ? "Resend Token"
                                : seconds > 0
                                    ? `Resend in ${seconds}s`
                                    : "Resend Token"}
                        </button>
                    </div>
                )}

                {/* Password Reset Step */}
                {showPasswordInut && (
                    <div className={`space-y-4 ${isMobile ? 'mb-6' : 'mb-8'}`}>
                        <div>
                            <label htmlFor="newPassword" className={`block font-semibold text-[var(--theme-text-primary)] mb-2 ${isMobile ? 'text-sm' : 'text-base'}`}>
                                New Password
                            </label>
                            <div className="relative">
                                <Input
                                    id="newPassword"
                                    type={showNewPassword ? "text" : "password"}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Enter new password"
                                    className={`w-full px-4 pr-10 bg-[#1a1a2e]/50 text-white placeholder:text-gray-500 rounded-xl transition-all border border-white/20 hover:border-white/30 focus:border-[var(--theme-accent)] ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                                >
                                    {showNewPassword ? (
                                        <EyeOff className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} />
                                    ) : (
                                        <Eye className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="confirmPassword" className={`block font-semibold text-[var(--theme-text-primary)] mb-2 ${isMobile ? 'text-sm' : 'text-base'}`}>
                                Confirm Password
                            </label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm your password"
                                className={`w-full px-4 bg-[#1a1a2e]/50 text-white placeholder:text-gray-500 rounded-xl transition-all border border-white/20 hover:border-white/30 focus:border-[var(--theme-accent)] ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                            />
                        </div>

                        <Button
                            onClick={() => resetPasswordInDB()}
                            disabled={loading || !newPassword || !confirmPassword}
                            className={`w-full font-semibold text-white transition-all ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                            style={{
                                backgroundColor: 'var(--theme-accent)',
                                opacity: loading || !newPassword || !confirmPassword ? 0.6 : 1
                            }}
                        >
                            {loading ? (
                                <>
                                    <Loader className="mr-2 h-4 w-4 animate-spin" />
                                    Resetting...
                                </>
                            ) : (
                                'Reset Password'
                            )}
                        </Button>
                    </div>
                )}

                {/* Info Box */}
                <div className={`bg-white/5 border border-white/10 rounded-lg p-4 text-[var(--theme-text-secondary)] ${isMobile ? 'text-xs' : 'text-sm'}`}>
                    <p className="font-semibold text-[var(--theme-text-primary)] mb-2">Security Tips:</p>
                    <ul className="space-y-1 list-disc list-inside">
                        <li>Use a strong password with uppercase, lowercase, numbers, and symbols</li>
                        <li>Don't share your password with anyone</li>
                        <li>Check your email for the reset token</li>
                    </ul>
                </div>
            </div>
        </div>
    )
}