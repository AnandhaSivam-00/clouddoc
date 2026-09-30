import { useNavigate } from 'react-router-dom';
import { Bell, FileText, ArrowRight, Shield } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';
import { Activity, useEffect, useState } from 'react';
import { getNotifications } from '../../features/notify/notifyApi';
import { toast } from 'sonner';

export default function WelcomePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  
  const user = useAppSelector((state) => state.auth?.user);
  const { newNotifications, loading, message } = useAppSelector((state) => state.notify);

  // Fetch pending notifications on mount (since last login)
  useEffect(() => {
    try {
      if(user?.lastLoginAt) {
        dispatch(getNotifications({ page: 0, limit: 20, since: user.lastLoginAt.toString(), direction: 'after' }));
      }
    }
    catch(error: any) {
      toast.error(message || 'An error occurred while fetching notifications');
    }
  }, [dispatch, user?.lastLoginAt]);

  const handleContinue = () => {
    // Navigate to appropriate dashboard based on role
    if (user?.role === 'super-admin') {
      navigate('/super-admin');
    } else if (user?.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/user');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#000000] via-[hsl(0,0%,14%)] to-[#a7a7a7] flex items-center justify-center p-4" style={{ background: `var(--theme-bg-page)` }}>
      <div className="w-full max-w-4xl">
        {/* Welcome Header */}
        <div className="text-center mb-6 md:mb-8">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-2 md:mb-3" style={{ color: 'var(--theme-text-primary)' }}>
            Welcome, {user?.title +' '+user?.firstName+' '+user?.lastName ? (() => {
              const title = user?.title;
              const firstName = user?.firstName;
              const surname = user?.lastName;
              return (
                <>
                  {title} {firstName} <span style={{ color: 'var(--theme-primary)' }}>{surname}</span>
                </>
              );
            })() : 'User'}!
          </h1>

        </div>

        {/* Security Notice */}
        <div className="mb-4 md:mb-6 rounded-lg md:rounded-xl p-3 md:p-4 flex items-start gap-2 md:gap-3" style={{
          backgroundColor: 'rgba(var(--theme-primary-rgb), 0.1)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'rgba(var(--theme-primary-rgb), 0.3)'
        }}>
          <Shield className="w-4 h-4 md:w-5 md:h-5 shrink-0 mt-0.5" style={{ color: 'var(--theme-primary)' }} />
          <div>
            <p className="text-xs md:text-sm font-medium" style={{ color: 'var(--theme-primary)' }}>Security Portal</p>
            <p className="text-[10px] md:text-xs mt-1" style={{ color: 'var(--theme-text-secondary)' }}>If you are not an authorized user, please exit this tab immediately. Unauthorized access is prohibited.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* Quick Stats Card - Compact for Mobile */}
          <div 
            className="bg-[#1a1a2e]/50 backdrop-blur-xl rounded-lg border border-white/10 p-3 md:p-4 cursor-pointer hover:bg-[#1a1a2e]/70 transition-colors relative"
          >
            <div className="flex items-center gap-1.5 md:gap-2 mb-2">
              <div className="relative w-6 h-6 md:w-8 md:h-8 rounded-md md:rounded-lg bg-[#FF7619] flex items-center justify-center shrink-0">
                <Bell className="w-3 h-3 md:w-4 md:h-4 text-white" />
                <Activity mode={loading ? 'hidden' : 'visible'}>
                  {newNotifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500/30"></span>
                    </span>
                  )}
                </Activity>
              </div>
              <h2 className="text-xs md:text-base font-semibold truncate" style={{ color: 'var(--theme-text-primary)' }}>Notifications</h2>
            </div>
            <div className="text-center py-2 md:py-4" style={{ color: 'var(--theme-text-secondary)' }}>
              <Activity mode={loading ? 'hidden' : 'visible'}>
                {newNotifications.length > 0 ? (
                  <>
                    <span className="text-2xl font-bold text-white block mb-1">{newNotifications.length}</span>
                    <p className="text-[10px] md:text-sm leading-tight">New notifications</p>
                  </>
                ) : (
                  <>
                    <Bell className="w-5 h-5 md:w-8 md:h-8 mx-auto mb-1 opacity-30" />
                    <p className="text-[10px] md:text-sm leading-tight">Check your notifications</p>
                  </>
                )}
              </Activity>
            </div>
          </div>

          {/* Activity Card - Compact for Mobile */}
          <div className="bg-[#1a1a2e]/50 backdrop-blur-xl rounded-lg border border-white/10 p-3 md:p-4">
            <div className="flex items-center gap-1.5 md:gap-2 mb-2">
              <div className="w-6 h-6 md:w-8 md:h-8 rounded-md md:rounded-lg bg-purple-500 flex items-center justify-center shrink-0">
                <FileText className="w-3 h-3 md:w-4 md:h-4 text-white" />
              </div>
              <h2 className="text-xs md:text-base font-semibold truncate" style={{ color: 'var(--theme-text-primary)' }}>Recent Activity</h2>
            </div>
            <div className="text-center py-2 md:py-4" style={{ color: 'var(--theme-text-secondary)' }}>
              <FileText className="w-5 h-5 md:w-8 md:h-8 mx-auto mb-1 opacity-30" />
              <p className="text-[10px] md:text-sm leading-tight">View recent activities</p>
            </div>
          </div>
        </div>

        {/* Terms and Conditions */}
        <div className="bg-[#1a1a2e]/50 backdrop-blur-xl rounded-lg md:rounded-xl border border-white/10 p-4 md:p-6 mb-4 md:mb-6">
          <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4" style={{ color: 'var(--theme-text-primary)' }}>Terms and Conditions</h2>
          <div className="max-h-48 md:max-h-64 overflow-y-auto pr-2 space-y-3 md:space-y-4 text-xs md:text-sm">
            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>1. Acceptance of Terms</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                By accessing and using this Secure File Portal, you acknowledge that you have read, understood, 
                and agree to be bound by these Terms and Conditions. If you do not agree to these terms, 
                please do not use this portal.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>2. Authorized Access Only</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                This portal is restricted to authorized users only. Unauthorized access, use, or attempts to 
                access this system are strictly prohibited and may result in legal action. All activities are 
                monitored and logged for security purposes.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>3. Data Security and Confidentiality</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                You are responsible for maintaining the confidentiality of your login credentials. All files 
                and data stored in this portal are confidential and must not be shared with unauthorized 
                individuals. You agree to handle all information in accordance with applicable data protection 
                laws and organizational policies.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>4. User Responsibilities</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                Users must not upload malicious files, engage in unauthorized data access, or attempt to 
                compromise the security of the portal. You are responsible for all activities conducted under 
                your account. Report any security incidents or suspicious activities immediately.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>5. Acceptable Use</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                This portal is provided for legitimate business purposes only. You agree not to use the portal 
                for any unlawful activities, to transmit harmful content, or to violate any applicable laws or 
                regulations. Misuse of the portal may result in account suspension or termination.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>6. Intellectual Property</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                All content, features, and functionality of this portal are owned by the organization and are 
                protected by intellectual property laws. You may not copy, modify, distribute, or reverse 
                engineer any part of the portal without explicit permission.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>7. Limitation of Liability</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                The portal is provided "as is" without warranties of any kind. The organization shall not be 
                liable for any damages arising from the use or inability to use the portal, including but not 
                limited to data loss, service interruptions, or security breaches.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>8. Modifications to Terms</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                The organization reserves the right to modify these Terms and Conditions at any time. 
                Continued use of the portal after changes constitutes acceptance of the modified terms. 
                Users will be notified of significant changes.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>9. Termination</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                The organization reserves the right to suspend or terminate your access to the portal at any 
                time, with or without notice, for violation of these terms or for any other reason deemed 
                necessary for security or operational purposes.
              </p>
            </div>

            <div>
              <h3 className="font-medium mb-1 md:mb-2 text-xs md:text-sm" style={{ color: 'var(--theme-text-primary)' }}>10. Governing Law</h3>
              <p className="text-[11px] md:text-sm leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                These Terms and Conditions shall be governed by and construed in accordance with applicable 
                laws. Any disputes arising from the use of this portal shall be subject to the exclusive 
                jurisdiction of the appropriate courts.
              </p>
            </div>
          </div>

          {/* Checkbox for Terms Acceptance */}
          <div className="mt-4 md:mt-6 pt-3 md:pt-4 border-t border-white/10">
            <label className="flex items-start gap-2 md:gap-3 cursor-pointer group">
              <div className="relative flex items-center justify-center mt-0.5">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-4 h-4 md:w-5 md:h-5 rounded border-2 border-gray-400 bg-transparent appearance-none cursor-pointer checked:bg-[#FF7619] checked:border-[#FF7619] transition-all"
                />
                {acceptedTerms && (
                  <svg
                    className="absolute w-2.5 h-2.5 md:w-3 md:h-3 text-white pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>
              <span className="text-[11px] md:text-sm group-hover:text-white transition-colors leading-relaxed" style={{ color: 'var(--theme-text-secondary)' }}>
                I have read and agree to the Terms and Conditions. I understand that I am responsible 
                for maintaining the security of my account and handling all data in accordance with 
                organizational policies.
              </span>
            </label>
          </div>
        </div>

        {/* Continue Button */}
        <div className="text-center">
          <Button
            onClick={handleContinue}
            disabled={!acceptedTerms}
            className="h-10 md:h-12 px-6 md:px-8 rounded-lg md:rounded-xl shadow-lg text-white font-semibold inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm md:text-base"
            style={{
              backgroundColor: acceptedTerms ? '#FF7619' : '#666',
              boxShadow: acceptedTerms ? '0 10px 15px -3px rgba(255, 118, 25, 0.3)' : 'none'
            }}
          >
            Continue to Dashboard
            <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
          </Button>
          {!acceptedTerms && (
            <p className="text-xs md:text-sm mt-2 md:mt-3" style={{ color: 'var(--theme-text-secondary)' }}>
              Please accept the Terms and Conditions to continue
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
