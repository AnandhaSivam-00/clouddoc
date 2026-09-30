import { useState, FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Eye, EyeOff, AlertCircle, Loader2, Shield } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';
import { login, checkMe, sendOtp, authCredentials } from '../../features/auth/authSlice';
import { toast } from '../../components/ui/sonner';
import { errorToastStyle, successToastStyle } from '../../utils/toastBgColors';

import BrandLogo from '../../assets/image.png';
import LoginVideo from '../../assets/login-animated-wave.mp4';

interface LoginProps {
  onLoginSuccess?: (email: string, role: 'super-admin' | 'admin' | 'user' | "") => void;
}

export function Login({ onLoginSuccess }: LoginProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation()
  const fromLocation = location.state?.from;

  // Select email from Redux if available
  const { email: storedEmail } = useAppSelector(authCredentials);
  const [email, setEmail] = useState(storedEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  // Enhanced email validation
  const validateEmail = (email: string): string | undefined => {
    if (!email) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return undefined;
  };

  // Enhanced password validation
  const validatePassword = (password: string): string | undefined => {
    if (!password) return 'Password is required';
    if (password.length < 6) return 'Password must be at least 6 characters';
    return undefined;
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});

    // 1. Run Validation
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (emailError || passwordError) {
      setErrors({
        email: emailError,
        password: passwordError,
      });
      return;
    }

    setIsLoading(true);

    try {
      // 2. Dispatch Login Action
      const result = await dispatch(login({ email, password }));

      if (login.fulfilled.match(result)) {
        const payload = result.payload;

        // --- CASE A: 2FA is Required ---
        if (payload.requires2FA) {
          const userId = payload.userId;

          // FIX 1: Handle sendOtp errors
          const sendOtpResult = await dispatch(sendOtp({ userId }));

          if (sendOtp.rejected.match(sendOtpResult)) {
            toast.error(String(sendOtpResult.payload || 'Failed to send OTP'), errorToastStyle)
            setIsLoading(false);
            return;
          }

          // Navigate to 2FA page
          navigate('/two-factor', {
            state: {
              email: email,
              userId: userId,
              from: fromLocation
            }
          });
          
          return;
        }
       

        // --- CASE B: No 2FA (Direct Login) ---
        if (payload.user) {
          onLoginSuccess?.(email, payload.user.role);
          toast.success("Login Successful", successToastStyle);
          navigate(fromLocation ? `${fromLocation.pathname}${fromLocation.search}` : '/welcome');
          return;
        }

        // If user data is missing, fetch it
        const meResult = await dispatch(checkMe());

        if (checkMe.fulfilled.match(meResult)) {
          onLoginSuccess?.(email, meResult.payload.role);
          toast.success("Login Successful", successToastStyle);
          navigate(fromLocation ? `${fromLocation.pathname}${fromLocation.search}` : '/welcome');
        } 
        if(checkMe.rejected.match(meResult)) {
          toast.error(String(result.payload || 'Authentication failed'), errorToastStyle);
        }
      } 
      if(login.rejected.match(result)) {
        // Handle rejected login
        toast.error(String(result.payload || 'Login failed'), errorToastStyle)
      }
    } catch (error) {
      setErrors({ general: 'Login failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden" style={{ background: `var(--theme-bg-page)` }}>
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0 opacity-40 pointer-events-none"
      >
        <source src={LoginVideo} type="video/mp4" />
      </video>

      {/* Left Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md backdrop-blur-xl bg-black/40 p-6 rounded-2xl border border-white/10 shadow-2xl">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg">
              <img src={BrandLogo} alt="logo" className="w-10 h-10 object-contain" />
            </div>
            <div>
              <h1 className="tracking-tight text-3xl! font-semibold" style={{ color: 'var(--theme-text-primary)' }}>{import.meta.env.VITE_WEB_APPLICATION_NAME}</h1>
            </div>
          </div>

          {/* Welcome Text */}
          <div className="mb-8">
            <h2 className="text-3xl font-semibold mb-2" style={{ color: 'var(--theme-text-primary)' }}>Welcome</h2>
            <p style={{ color: 'var(--theme-text-secondary)' }}>Enter your credentials to access the services</p>
          </div>

          {/* Security Notice */}
          <div className="mb-6 rounded-xl p-4 flex items-start gap-3" style={{ 
            backgroundColor: 'rgba(var(--theme-primary-rgb), 0.1)',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'rgba(var(--theme-primary-rgb), 0.3)'
          }}>
            <Shield className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--theme-primary)' }} />
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--theme-primary)' }}>Security Portal</p>
              <p className="text-xs mt-1" style={{ color: 'var(--theme-text-secondary)' }}>If you are not an authorized user, please exit this tab immediately. Unauthorized access is prohibited.</p>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            {/* General Error Message */}
            {errors.general && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3" role="alert">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm">{errors.general}</p>
              </div>
            )}

            <div>
              <Label htmlFor="email" className="text-gray-300 mb-2 block font-medium">
                Email Address <span className="text-red-400">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors({ ...errors, email: undefined });
                  }}
                  onBlur={() => {
                    const error = validateEmail(email);
                    if (error) setErrors({ ...errors, email: error });
                  }}
                  disabled={isLoading}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={`px-4 h-12 rounded-xl transition-all text-white placeholder:text-gray-500 ${errors.email
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 bg-black/40'
                    : 'border-white/10 focus:border-[#FF7619]/50 focus:ring-2 focus:ring-[#FF7619]/20 bg-black/40'
                    }`}
                />
                {errors.email && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <AlertCircle className="w-5 h-5 text-red-400" />
                  </div>
                )}
              </div>
              {errors.email && (
                <p id="email-error" className="text-red-400 text-sm mt-1.5 flex items-center gap-1">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="password" className="text-gray-300 mb-2 block font-medium">
                Password <span className="text-red-400">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors({ ...errors, password: undefined });
                  }}
                  onBlur={() => {
                    const error = validatePassword(password);
                    if (error) setErrors({ ...errors, password: error });
                  }}
                  onPaste={(e) => {
                    if(import.meta.env.VITE_NODE_ENV === "production") {
                      e.preventDefault();
                      toast.info("Paste is disabled for security reasons. Try to type the password manually")
                    }
                  }}
                  disabled={isLoading}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  className={`pl-4 pr-14 h-12 rounded-xl transition-all text-white placeholder:text-gray-500 ${errors.password
                    ? 'border-red-500/50 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 bg-black/40'
                    : 'border-white/10 focus:border-[#FF7619]/50 focus:ring-2 focus:ring-[#FF7619]/20 bg-black/40'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  tabIndex={0}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 transition-colors z-10 focus:outline-none focus:ring-2 focus:ring-[#FF7619]/50 rounded"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-red-400 text-sm mt-1.5 flex items-center gap-1">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end">
              <button 
                type='button' 
                className="text-sm transition-colors cursor-pointer hover:opacity-80 font-medium text-white" 
                onClick={()=> navigate("/reset/password")}
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 !text-white font-semibold cursor-pointer"
              style={{
                backgroundColor: isLoading ? 'rgba(255, 118, 25, 0.7)' : '#FF7619',
                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                color: '#ffffff'
              }}
              aria-busy={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#ffffff' }} />
                  <span style={{ color: '#ffffff' }}>Signing in...</span>
                </>
              ) : (
                <span style={{ color: '#ffffff' }}>Sign In</span>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}