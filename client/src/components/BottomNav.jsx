import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Compass, ShoppingBag, Package, User } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';

export default function BottomNav() {
  const location = useLocation();
  const { items } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const { unreadCount } = useNotificationStore();

  const cartCount = Array.isArray(items)
    ? items
        .filter((it) => it && it.product && typeof it.product === 'object')
        .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0)
    : 0;

  if (!isAuthenticated) {
    return null;
  }

  const hideBottomNavPaths = [
    '/admin',
    '/partner',
    '/checkout',
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
  ];

  if (hideBottomNavPaths.some((p) => location.pathname.startsWith(p))) {
    return null;
  }

  const navLinks = [
    { to: '/', label: 'Home', icon: Home, exact: true },
    { to: '/products', label: 'Menu', icon: Compass },
    { to: '/account', label: 'Account', icon: User, badge: unreadCount, isCenter: true },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/cart', label: 'Cart', icon: ShoppingBag, badge: cartCount },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2.5 pb-2 safe-bottom pointer-events-none"
    >
      <div className="pointer-events-auto max-w-md mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-neutral-200/90 dark:border-slate-800/90 rounded-3xl shadow-2xl shadow-black/15 dark:shadow-black/50 px-1.5 py-1.5">
        <div className="grid grid-cols-5 items-center">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);

            return (
              <Link
                key={item.label}
                to={item.to}
                className="relative flex flex-col items-center justify-center py-1 touch-manipulation select-none"
              >
                {isActive && (
                  <motion.span
                    layoutId="instaBottomNavPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 24, mass: 0.75 }}
                    className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl bg-gradient-to-b from-brand-500/15 to-amber-500/10 dark:from-brand-500/20 dark:to-amber-500/15 border border-brand-500/20"
                  />
                )}

                <motion.div
                  whileTap={{ scale: 0.78 }}
                  animate={
                    isActive
                      ? { scale: [1, 1.26, 0.94, 1.06, 1], y: -2 }
                      : { scale: 1, y: 0 }
                  }
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  className={`relative z-10 flex items-center justify-center ${
                    item.isCenter
                      ? `h-8 w-8 rounded-full transition-colors ${
                          isActive
                            ? 'bg-gradient-to-tr from-[#FF541E] to-[#FF7A00] text-white shadow-md shadow-orange-500/30'
                            : 'bg-neutral-100 dark:bg-slate-800 text-neutral-600 dark:text-slate-300'
                        }`
                      : isActive
                      ? 'text-brand-600 dark:text-brand-400'
                      : 'text-neutral-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className={item.isCenter ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={isActive ? 2.5 : 2} />

                  {item.badge > 0 && (
                    <motion.span
                      key={item.badge}
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 550, damping: 15 }}
                      className="absolute -top-1.5 -right-2 h-4 min-w-[16px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-brand-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-slate-900"
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </motion.span>
                  )}
                </motion.div>

                <span
                  className={`relative z-10 text-[9px] mt-0.5 tracking-tight transition-colors ${
                    isActive
                      ? 'font-black text-brand-600 dark:text-brand-400'
                      : 'font-semibold text-neutral-500 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </span>

                {isActive && (
                  <motion.span
                    layoutId="instaBottomNavDot"
                    transition={{ type: 'spring', stiffness: 480, damping: 26 }}
                    className="relative z-10 mt-0.5 h-1 w-4 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00]"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
