import { useState, KeyboardEvent, useEffect, use } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Shield, Mail, Smartphone, ArrowLeft, Loader2 } from 'lucide-react';

// Redux Imports
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';
import { verifyOtp, checkMe, sendOtp } from '../../features/auth/authSlice';

export function TwoFactorAuth() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // 1. Retrieve Email and UserID from Router State or Redux Store
  const navState = location.state as { email?: string; userId?: string; role?: string } | null;
  const from = location.state?.from;
  const tempUserId = useAppSelector((state) => state.auth.user?.userId);

  const userId = navState?.userId || tempUserId;
  const emailDisplay = navState?.email || "your account";

  // UI State
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [method, setMethod] = useState<'email' | 'sms'>('email');
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
  if (resendTimer <= 0) return;

  const interval = setInterval(() => {
    setResendTimer((prev) => prev - 1);
  }, 1000);

  return () => clearInterval(interval);
}, [resendTimer]);

  // Security Redirect: If no UserID is found, force back to login
  useEffect(() => {
    if (!userId) {
      navigate('/login');
    }
  }, [userId, navigate]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError(''); // Clear error on typing

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleVerify = async () => {
    const otpValue = otp.join('');

    if (otpValue.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    if (!userId) return;

    setIsLoading(true);
    setError('');

    try {
      const result = await dispatch(verifyOtp({ userId, otp: otpValue }));

      if (verifyOtp.fulfilled.match(result)) {
        // Refresh authenticated user (this sets role correctly)
        const meResult = await dispatch(checkMe());

        if (checkMe.fulfilled.match(meResult)) {
          const loggedInUser = meResult.payload;

          // Redirect to welcome page after successful 2FA
          navigate(from ? `${from.pathname}${from.search}` : '/welcome');
          return;
        }
      } else {
        setError((result.payload as string) || 'Invalid verification code');
      }
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };


  const handleBack = () => {
    navigate('/');
  };

  const handleResend = async () => {
    if (!userId) return;
    setResendTimer(60);
    setOtp(['', '', '', '', '', '']);
    setError('');

    // CALL BACKEND TO RESEND EMAIL
    try {
      await dispatch(sendOtp({ userId }));
    } catch (e) {
      setError('Failed to resend code');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0f] via-[#0f0f1a] to-[#0a0a0f] flex items-center justify-center">
      <div className="w-full max-w-md bg-[#0f0f1a]/80 backdrop-blur rounded-2xl px-6 py-3 shadow-2xl">
        {/* Back Button */}
        <button
          onClick={handleBack}
          disabled={isLoading}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to login</span>
        </button>

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg" style={{ backgroundColor: '#FF7619', boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)' }}>
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-white tracking-tight">Two-Factor Authentication</h1>
          </div>
        </div>

        {/* Welcome Text */}
        <div className="mb-8">
          <h2 className="text-3xl text-white mb-2">Verify Your Identity</h2>
          <p className="text-gray-400">
            We've sent a 6-digit code to <span className="text-white">{emailDisplay}</span>
          </p>
        </div>

        {/* Method Selection */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setMethod('email')}
            className={`flex-1 p-4 rounded-xl border transition-all ${method === 'email'
              ? 'bg-[#FF7619]/20 border-[#FF7619] text-white'
              : 'bg-[#1a1a2e]/50 border-white/10 text-gray-400 hover:border-white/20'
              }`}
          >
            <Mail className="w-5 h-5 mx-auto mb-2" />
            <p className="text-sm">Email</p>
          </button>
          <button
            onClick={() => setMethod('sms')}
            className={`flex-1 p-4 rounded-xl border transition-all ${method === 'sms'
              ? 'bg-[#FF7619]/20 border-[#FF7619] text-white'
              : 'bg-[#1a1a2e]/50 border-white/10 text-gray-400 hover:border-white/20'
              }`}
          >
            <Smartphone className="w-5 h-5 mx-auto mb-2" />
            <p className="text-sm">SMS</p>
          </button>
        </div>

        {/* OTP Input */}
        <div className="mb-6">
          <Label className="text-gray-300 mb-3 block">Enter 6-Digit Code</Label>
          <div className="flex gap-2 justify-between">
            {otp.map((digit, index) => (
              <Input
                key={index}
                id={`otp-${index}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                disabled={isLoading}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-14 h-14 text-center text-2xl bg-[#1a1a2e]/50 border-white/10 text-white rounded-xl"
                style={{
                  borderColor: digit ? '#FF7619' : undefined,
                }}
              />
            ))}
          </div>
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mt-4 flex items-start gap-3">
              <div className="text-red-400 text-sm">{error}</div>
            </div>
          )}
        </div>

        {/* Verify Button */}
        <Button
          onClick={handleVerify}
          disabled={isLoading}
          className="w-full h-12 text-white rounded-xl shadow-lg transition-all mb-4 flex items-center justify-center gap-2"
          style={{
            backgroundColor: isLoading ? 'rgba(255, 118, 25, 0.7)' : '#FF7619',
            boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
          }}
          onMouseEnter={(e: any) => { if (!isLoading) e.currentTarget.style.backgroundColor = 'rgba(255, 118, 25, 0.9)' }}
          onMouseLeave={(e: any) => { if (!isLoading) e.currentTarget.style.backgroundColor = '#FF7619' }}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            'Verify & Continue'
          )}
        </Button>

        {/* Resend Code */}
        <div className="text-center">
          {resendTimer > 0 ? (
            <p className="text-gray-400 text-sm">
              Resend code in <span className="text-white">{resendTimer}s</span>
            </p>
          ) : (
            <button
              onClick={handleResend}
              disabled={isLoading}
              className="text-sm transition-colors disabled:opacity-50"
              style={{ color: '#FF7619' }}
              onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(255, 118, 25, 0.8)'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#FF7619'}
            >
              Resend Code
            </button>
          )}
        </div>

        {/* Security Note */}
        <div className="mt-8 p-4 rounded-xl bg-emerald-500/10 border border-blue-500/20">
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-white text-sm mb-1">Security Notice</p>
              <p className="text-gray-400 text-xs">
                Never share your verification code with anyone. Our team will never ask for this code.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}