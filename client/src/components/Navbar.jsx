import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useThemeStore } from '../store/useThemeStore';
import {
  LogOut,
  Shield,
  Bike,
  ShoppingBag,
  Package,
  Sun,
  Moon,
  Heart,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import NotificationBell from './notifications/NotificationBell';
import BrandLogo from './BrandLogo';
import UserAvatar from './UserAvatar';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { items } = useCartStore();
  const wishlistItems = useWishlistStore((state) => state.items);
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthRoute =
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/verify-email') ||
    location.pathname.startsWith('/forgot-password');

  // Keep Craved Admin portal and unauthenticated/auth screens completely clean
  if (location.pathname.startsWith('/admin') || isAuthRoute || !isAuthenticated) {
    return null;
  }

  const cartItemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlistItems.length;
  const firstName = user?.name ? user.name.split(' ')[0] : 'Foodie';
  const primaryAddress = Array.isArray(user?.addresses) && user.addresses.length > 0
    ? user.addresses.find((a) => a.isDefault) || user.addresses[0]
    : null;
  const locationLabel = primaryAddress
    ? `${primaryAddress.street || primaryAddress.city || 'Chirgaon'}${primaryAddress.city && primaryAddress.street ? `, ${primaryAddress.city}` : ''}`
    : 'Chirgaon, Jhansi';
  const addressTag = primaryAddress?.label || 'Home';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-neutral-200/80 dark:border-slate-800 px-3.5 sm:px-4 pb-3 sm:py-3 safe-top shadow-soft transition-colors duration-200">
      <div className="max-w-6xl mx-auto">
        {/* ============================================================== */}
        {/* MOBILE HEADER LAYOUT (Avatar + Greeting/Location + Bell + Cart) */}
        {/* ============================================================== */}
        <div className="flex items-center justify-between w-full min-h-[44px] sm:hidden gap-2">
          {/* Mobile Left: Avatar with online dot + Greeting & Location */}
          <Link to="/account" className="flex items-center gap-2.5 min-w-0 flex-1 group">
            <div className="relative flex-shrink-0">
              <UserAvatar user={user} size="sm" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block text-xs font-black text-neutral-900 dark:text-slate-100 truncate">
                Hi {firstName}, hungry? 👋
              </span>
              <span className="flex items-center gap-1 text-[10px] font-medium text-neutral-500 dark:text-slate-400 mt-0.5">
                <MapPin className="h-3 w-3 text-[#F25C2A] flex-shrink-0" />
                <span className="truncate max-w-[110px]">{locationLabel}</span>
                <ChevronDown className="h-2.5 w-2.5 text-neutral-400 flex-shrink-0" />
                <span className="px-1.5 py-0.2 rounded-md bg-neutral-100 dark:bg-slate-800 text-[9px] font-bold text-neutral-600 dark:text-slate-300 flex-shrink-0">
                  {addressTag}
                </span>
              </span>
            </div>
          </Link>

          {/* Mobile Right: Bell, Cart Badge & Theme Toggle */}
          <div className="flex items-center space-x-1.5 flex-shrink-0">
            {isAuthenticated ? (
              <>
                <NotificationBell />

                <Link
                  to="/cart"
                  className="relative h-9 w-9 rounded-full bg-white dark:bg-slate-800 border border-neutral-200/80 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:border-[#F25C2A] transition-colors flex items-center justify-center shadow-2xs"
                  title="View Cart"
                  aria-label="View Cart"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#F25C2A] text-white text-[9px] font-black flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-slate-900">
                      {cartItemCount > 99 ? '99+' : cartItemCount}
                    </span>
                  )}
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                className="text-xs font-bold text-white bg-[#F25C2A] hover:bg-[#e04b1a] px-3 py-1.5 rounded-xl shadow-xs transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="h-9 w-9 rounded-full bg-neutral-100/80 dark:bg-slate-800 text-neutral-600 dark:text-slate-300 hover:bg-neutral-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Dark Mode"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400 animate-pop" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600 animate-pop" />
              )}
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* DESKTOP / TABLET HEADER LAYOUT (Flex row with full spacing)    */}
        {/* ============================================================== */}
        <div className="hidden sm:flex items-center justify-between">
          {/* Desktop Left: Brand Logo & Navigation */}
          <div className="flex items-center space-x-6 flex-shrink-0">
            <Link to="/" className="flex items-center group flex-shrink-0">
              <BrandLogo size="md" />
            </Link>

            <nav className="flex items-center space-x-1 text-xs font-bold">
              <Link
                to="/products"
                className={`px-3 py-2 rounded-xl transition-colors ${
                  location.pathname === '/products' && !location.search
                    ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400'
                    : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-slate-800'
                }`}
              >
                Menu
              </Link>
              <Link
                to="/products?category=pizzas"
                className="px-3 py-2 rounded-xl text-neutral-600 dark:text-slate-300 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
              >
                Pizzas 🍕
              </Link>
              <Link
                to="/products?category=burgers"
                className="px-3 py-2 rounded-xl text-neutral-600 dark:text-slate-300 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
              >
                Burgers 🍔
              </Link>
              <Link
                to="/products?category=sandwiches"
                className="px-3 py-2 rounded-xl text-neutral-600 dark:text-slate-300 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
              >
                Sandwiches 🥪
              </Link>
              <Link
                to="/products?category=fries"
                className="px-3 py-2 rounded-xl text-neutral-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                Fries 🍟
              </Link>
            </nav>
          </div>

          {/* Desktop Right: Actions, Badges & User Profile */}
          <div className="flex items-center space-x-2">
            {/* Desktop Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-100 hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Dark Mode"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-amber-400 animate-pop" />
              ) : (
                <Moon className="h-5 w-5 text-slate-600 animate-pop" />
              )}
            </button>

            {/* In-App Notifications Drawer Trigger (when authenticated) */}
            {isAuthenticated && <NotificationBell />}

            {/* Wishlist Shortcut */}
            <Link
              to="/wishlist"
              className="relative p-2 rounded-xl text-neutral-700 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center"
              title="My Wishlist"
              aria-label="View Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs animate-pop">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Shopping Cart Icon */}
            {isAuthenticated && (
              <Link
                to="/cart"
                className="relative p-2 rounded-xl text-neutral-700 dark:text-slate-300 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors flex items-center justify-center"
                title="Shopping Cart"
                aria-label="View Shopping Cart"
              >
                <ShoppingBag className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-brand-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs animate-pop">
                    {cartItemCount > 99 ? '99+' : cartItemCount}
                  </span>
                )}
              </Link>
            )}

            {/* Authenticated User Status */}
            {isAuthenticated && user ? (
              <div className="flex items-center space-x-2">
                {/* Role Badges */}
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 transition-colors"
                  >
                    <Shield className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                    Admin
                  </Link>
                )}
                {user.role === 'delivery' && (
                  <Link
                    to="/partner"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors"
                  >
                    <Bike className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    Partner
                  </Link>
                )}
                {user.role === 'customer' && (
                  <Link
                    to="/orders"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-grocery-50 dark:bg-grocery-950/50 text-grocery-700 dark:text-grocery-300 border border-grocery-200 dark:border-grocery-800 hover:bg-grocery-100 transition-colors"
                  >
                    <Package className="h-3.5 w-3.5 text-grocery-600 dark:text-grocery-400" />
                    Orders
                  </Link>
                )}

                {/* User Avatar & Logout */}
                <div className="flex items-center space-x-2 pl-2 border-l border-neutral-200 dark:border-slate-800">
                  <Link to="/account" title="Account" className="flex items-center space-x-2">
                    <UserAvatar user={user} size="md" />
                    <span className="text-xs font-bold text-neutral-800 dark:text-slate-200 hidden md:inline truncate max-w-[120px]">
                      {user.name}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Logout"
                    className="p-1.5 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    aria-label="Logout"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="text-xs font-bold text-neutral-700 dark:text-slate-300 hover:text-brand-600 px-3 py-1.5 rounded-xl transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="text-xs font-bold text-white bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 px-4 py-1.5 rounded-xl shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
