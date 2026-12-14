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
    { to: '/cart', label: 'Cart', icon: ShoppingBag, badge: cartCount },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/account', label: 'Account', icon: User, badge: unreadCount },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
    >
      <div className="pointer-events-auto w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-neutral-200/90 dark:border-slate-800/90 rounded-t-3xl shadow-[0_-8px_24px_rgba(0,0,0,0.06)] dark:shadow-black/50 px-2 pt-2 pb-2 safe-bottom">
        <div className="grid grid-cols-5 items-center max-w-lg mx-auto">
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
                    className="absolute inset-x-2 inset-y-0.5 rounded-2xl bg-[#F25C2A]/10 dark:bg-[#F25C2A]/15"
                  />
                )}

                <motion.div
                  whileTap={{ scale: 0.78 }}
                  animate={
                    isActive
                      ? { scale: [1, 1.24, 0.94, 1.06, 1], y: -1 }
                      : { scale: 1, y: 0 }
                  }
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  className={`relative z-10 flex items-center justify-center ${
                    isActive
                      ? 'text-[#F25C2A] dark:text-orange-400'
                      : 'text-neutral-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />

                  {item.badge > 0 && (
                    <motion.span
                      key={item.badge}
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 550, damping: 15 }}
                      className="absolute -top-1.5 -right-2 h-4 min-w-[16px] px-1 rounded-full bg-[#F25C2A] text-white text-[9px] font-black flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-slate-900"
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </motion.span>
                  )}
                </motion.div>

                <span
                  className={`relative z-10 text-[10px] mt-0.5 tracking-tight transition-colors ${
                    isActive
                      ? 'font-bold text-[#F25C2A] dark:text-orange-400'
                      : 'font-medium text-neutral-500 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
