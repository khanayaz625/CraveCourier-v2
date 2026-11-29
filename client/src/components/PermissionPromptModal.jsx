import { useState, useEffect } from 'react';
import { Bell, MapPin, ShieldCheck, X } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import {
  requestAllAppPermissions,
  getNotificationPermissionStatus,
} from '../services/pushNotification';
import { unlockAudio } from '../services/soundEffects';

const PROMPT_DISMISSED_KEY = 'crave_permissions_prompt_dismissed';

export default function PermissionPromptModal() {
  const { isAuthenticated } = useAuthStore();
  const { refreshPermission } = useNotificationStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (sessionStorage.getItem(PROMPT_DISMISSED_KEY) === '1') return;

    let cancelled = false;
    const check = async () => {
      const notifStatus = await getNotificationPermissionStatus();
      const gpsGranted = localStorage.getItem('crave_gps_enabled') === 'true';
      if (!cancelled && (notifStatus !== 'granted' || !gpsGranted)) {
        setIsOpen(true);
      }
    };
    check();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (!isOpen) return null;

  const handleAllow = async () => {
    setIsRequesting(true);
    unlockAudio();
    try {
      await requestAllAppPermissions();
      await refreshPermission();
    } finally {
      sessionStorage.setItem(PROMPT_DISMISSED_KEY, '1');
      setIsRequesting(false);
      setIsOpen(false);
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem(PROMPT_DISMISSED_KEY, '1');
    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-2xl p-5 space-y-4 animate-pop relative">
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-slate-200"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-[#FF541E] to-[#FF7A00] text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h3 className="text-sm font-black text-neutral-900 dark:text-slate-100">
              Enable Live Alerts &amp; GPS
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-slate-400">
              For real-time order updates &amp; live tracking
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-neutral-50 dark:bg-slate-800/60">
            <Bell className="h-4 w-4 text-brand-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-bold text-neutral-900 dark:text-slate-100">
                Background Activity &amp; Notifications
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                Receive instant order chimes and live order status updates even in the background.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-neutral-50 dark:bg-slate-800/60">
            <MapPin className="h-4 w-4 text-emerald-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-bold text-neutral-900 dark:text-slate-100">
                Live GPS Location Tracking
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                Automatically enables GPS tracking for accurate delivery and live order tracking.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleDismiss}
            className="px-4 py-2.5 rounded-full bg-neutral-100 dark:bg-slate-800 text-xs font-bold text-neutral-600 dark:text-slate-300"
          >
            Not Now
          </button>
          <button
            type="button"
            disabled={isRequesting}
            onClick={handleAllow}
            className="flex-1 py-2.5 px-5 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white text-xs font-bold shadow-md shadow-orange-500/20 disabled:opacity-60"
          >
            {isRequesting ? 'Enabling...' : 'Allow & Enable GPS'}
          </button>
        </div>
      </div>
    </div>
  );
}
