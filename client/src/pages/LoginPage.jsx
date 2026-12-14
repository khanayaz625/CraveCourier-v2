import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { User, Bike, Lock, Mail, Eye, EyeOff, AlertCircle, ArrowRight, Shield } from 'lucide-react';
import { useHoldToAdmin } from '../hooks/useHoldToAdmin';

export default function LoginPage() {
  const [role, setRole] = useState('customer'); // 'customer' | 'delivery'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [unverifiedState, setUnverifiedState] = useState(null); // { email, role, message }

  const { isHolding, progress, holdProps } = useHoldToAdmin({ durationMs: 1400 });

  const {
    login,
    isLoading,
    error: storeError,
    clearError,
    isAuthenticated,
    user,
    isAuthInitialized,
  } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || (role === 'delivery' ? '/partner' : '/');

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'delivery') {
        navigate('/partner', { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, from]);

  if (!isAuthInitialized) {
    return (
      <div className="min-h-[calc(100vh-60px)] flex items-center justify-center bg-gradient-to-br from-orange-50/60 via-white to-rose-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="flex flex-col items-center space-y-3">
          <div className="h-10 w-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-bold text-neutral-400 dark:text-slate-400 font-heading tracking-wider uppercase">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  const handleLoginSuccess = (loggedUser) => {
    if (loggedUser.role === 'delivery') {
      navigate('/partner', { replace: true });
    } else if (loggedUser.role === 'admin') {
      navigate('/admin', { replace: true });
    } else {
      navigate(from, { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setUnverifiedState(null);
    clearError();

    try {
      const res = await login(email, password, role);
      handleLoginSuccess(res);
    } catch (err) {
      if (
        err.isEmailVerified === false ||
        (err.statusCode === 403 &&
          (err.message?.toLowerCase().includes('verif') || err.message?.toLowerCase().includes('otp')))
      ) {
        setUnverifiedState({
          email: err.unverifiedEmail || email,
          role,
          message:
            err.message ||
            'Email verification is required before signing in. A fresh 6-digit code has been dispatched to your email.',
        });
      } else {
        setLocalError(err.message || 'Login failed. Please check your credentials.');
      }
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F8F9FB] dark:bg-slate-950 flex flex-col justify-center py-8 px-6 sm:px-8 safe-top">
      {/* Subtle Background Food-Delivery Line-Art Doodles */}
      <svg
        className="pointer-events-none fixed top-16 right-6 w-12 h-12 text-neutral-400/20 dark:text-slate-600/20 rotate-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
      <svg
        className="pointer-events-none fixed top-44 left-4 w-12 h-12 text-neutral-400/20 dark:text-slate-600/20 -rotate-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="M4 12h16a8 8 0 0 1-16 0Z" />
        <path d="M8 6c0-1 .5-2 1.5-2.5" />
        <path d="M12 5c0-1 .5-2 1.5-2.5" />
        <path d="M16 6c0-1 .5-2 1.5-2.5" />
      </svg>
      <svg
        className="pointer-events-none fixed bottom-44 right-3 w-12 h-12 text-neutral-400/20 dark:text-slate-600/20 rotate-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="M15 11h.01M11 15h.01M16 16h.01M2 16l20 6-6-20A20 20 0 0 0 2 16Z" />
      </svg>
      <svg
        className="pointer-events-none fixed bottom-28 left-2 w-14 h-14 text-neutral-400/20 dark:text-slate-600/20 -rotate-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <circle cx="5.5" cy="17.5" r="3.5" />
        <circle cx="18.5" cy="17.5" r="3.5" />
        <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm-3 11.5V14l-3-3 4-3 2 3h2" />
      </svg>

      <div className="relative mx-auto w-full max-w-sm z-10">
        {/* Centered Orange Cloche-on-Wheels Brand Emblem */}
        <div className="text-center">
          <div className="flex justify-center mb-2">
            <svg
              className="h-14 w-14 text-[#F25C2A]"
              viewBox="0 0 64 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M38 11c0 3 2 4 2 7" />
              <path d="M44 9c0 3 2 4 2 7" />
              <circle cx="32" cy="17" r="2.2" fill="currentColor" stroke="none" />
              <path d="M16 40a16 16 0 0 1 32 0" />
              <path d="M13 40h38" />
              <path d="M7 29h14" />
              <path d="M21 26l4 3-4 3" />
              <path d="M11 35h7" />
              <circle cx="22" cy="46" r="4" />
              <circle cx="42" cy="46" r="4" />
            </svg>
          </div>

          <div className="text-2xl font-black tracking-tight text-[#F25C2A] font-heading">
            CraveCourier
          </div>
          <p className="text-xs font-medium text-neutral-500 dark:text-slate-400 mt-0.5">
            Fresh food, delivered fast.
          </p>

          <h1 className="mt-7 text-2xl sm:text-[26px] font-black text-neutral-900 dark:text-white tracking-tight font-heading">
            Welcome Back!
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-slate-400">
            Sign in to satisfy your cravings
          </p>
        </div>

        {/* Clean Role Switcher (Customer / Delivery Partner + Hold-to-Admin) */}
        <div className="mt-5 p-1 bg-white dark:bg-slate-900 rounded-xl flex items-center border border-neutral-200/80 dark:border-slate-800 shadow-2xs relative">
          {isHolding && (
            <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black tracking-wider uppercase shadow-lg flex items-center gap-1 animate-bounce z-50 pointer-events-none">
              <Shield className="h-3 w-3" />
              <span>Switching to Admin {progress}%</span>
            </div>
          )}

          <button
            type="button"
            {...holdProps}
            onClick={(e) => {
              holdProps.onClick(e);
              setRole('customer');
              setLocalError('');
              setUnverifiedState(null);
              clearError();
            }}
            title="Customer mode (Hold to switch to Admin)"
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all touch-manipulation select-none ${
              isHolding
                ? 'bg-purple-600 text-white shadow-sm'
                : role === 'customer'
                ? 'bg-[#F25C2A] text-white shadow-xs'
                : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            {isHolding ? <Shield className="h-3.5 w-3.5 animate-pulse" /> : <User className="h-3.5 w-3.5" />}
            <span>{isHolding ? 'Admin' : 'Customer'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('delivery');
              setLocalError('');
              setUnverifiedState(null);
              clearError();
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              role === 'delivery'
                ? 'bg-[#F25C2A] text-white shadow-xs'
                : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Bike className="h-3.5 w-3.5" />
            <span>Delivery Partner</span>
          </button>
        </div>

        {/* Clean Borderless Form */}
        <div className="mt-5">
          {unverifiedState && (
            <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-3.5 shadow-2xs animate-pop">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-[#F25C2A] flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-black text-neutral-900 dark:text-orange-200">
                    Email Verification Required
                  </h4>
                  <p className="text-[11px] text-neutral-700 dark:text-orange-300 mt-0.5 leading-relaxed">
                    {unverifiedState.message}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/verify-email', {
                          state: { email: unverifiedState.email, role: unverifiedState.role },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg text-white bg-[#F25C2A] shadow-2xs hover:opacity-95"
                    >
                      <span>Enter 6-Digit Code</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/verify-email', {
                          state: { email: unverifiedState.email, role: unverifiedState.role, autoResend: true },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg text-neutral-700 dark:text-orange-200 bg-white dark:bg-slate-800 border border-neutral-200 dark:border-slate-700"
                    >
                      Resend OTP
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(localError || storeError) && !unverifiedState && (
            <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 p-3 flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-relaxed">
                {localError || storeError}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-slate-300 mb-1.5">
                Email or Phone Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400 dark:text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hello@example.com or 9876543210"
                  className="block w-full pl-10 pr-3.5 py-3 text-sm border border-neutral-200/90 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F25C2A] focus:border-transparent shadow-2xs transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400 dark:text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-11 py-3 text-sm border border-neutral-200/90 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F25C2A] focus:border-transparent shadow-2xs transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-400 hover:text-neutral-600 dark:hover:text-slate-200 transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-2 text-right">
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#F25C2A] hover:underline transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-[#F25C2A] hover:bg-[#e04b1a] shadow-md shadow-orange-500/25 transition-all duration-200 disabled:opacity-60 active:scale-[0.99]"
            >
              {isLoading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          <div className="mt-7 text-center text-xs sm:text-sm text-neutral-600 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              state={{ defaultRole: role }}
              className="font-bold text-[#F25C2A] hover:underline transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-[11px] text-neutral-400 hover:text-neutral-600 dark:hover:text-slate-300 transition-colors"
          >
            <Shield className="h-3 w-3 text-[#F25C2A]" />
            <span>Administrator Access Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
