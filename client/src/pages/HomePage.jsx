import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import SearchBar from '../components/SearchBar';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton, CategoryChipSkeleton } from '../components/SkeletonLoader';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import {
  ArrowRight,
  Flame,
  Award,
  Carrot,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Tag,
  Leaf,
  Clock,
  Pill,
  UtensilsCrossed,
  Bike,
  Heart,
  SlidersHorizontal,
} from 'lucide-react';

export default function HomePage() {
  const { isAuthenticated } = useAuthStore();
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [sections, setSections] = useState({ deals: [], popular: [], groceries: [], medicines: [] });
  const [loading, setLoading] = useState(true);
  const [hasPriorOrders, setHasPriorOrders] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const cartItems = useCartStore((state) => state.items);
  const cartCount = Array.isArray(cartItems)
    ? cartItems.filter((it) => it && it.product && typeof it.product === 'object').reduce((s, it) => s + (Number(it.quantity) || 1), 0)
    : 0;

  useEffect(() => {
    if (isAuthenticated) {
      api
        .get('/orders/my-orders?limit=1')
        .then((res) => {
          const orders = res.data?.orders || [];
          const count = res.data?.pagination?.total ?? orders.length;
          if (count > 0) setHasPriorOrders(true);
          const inProgress = orders.find((o) =>
            ['placed', 'confirmed', 'preparing', 'ready', 'picked_up', 'out_for_delivery'].includes(
              String(o?.status || '').toLowerCase()
            )
          );
          if (inProgress) setActiveOrder(inProgress);
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [catRes, featRes, bannerRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products/sections/featured'),
          api.get('/banners').catch(() => ({ data: [] })),
        ]);
        setCategories(catRes.data || []);
        setSections(featRes.data || { deals: [], popular: [], groceries: [], medicines: [] });
        setBanners(bannerRes.data || []);
      } catch (err) {
        console.error('Failed to load home catalog:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  const quickActionRings = [
    {
      label: 'Menu',
      to: '/products',
      icon: UtensilsCrossed,
      ringClass: 'border-[#F25C2A] bg-[#F25C2A] text-white shadow-md shadow-orange-500/25',
    },
    {
      label: 'Track Order',
      to: '/orders',
      icon: Bike,
      dot: true,
      ringClass: 'border-orange-300 bg-orange-50 dark:bg-orange-950/40 text-[#F25C2A]',
    },
    {
      label: 'Offers',
      to: '/products?hasDiscount=true',
      icon: Tag,
      ringClass: 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-600',
    },
    {
      label: 'Cart',
      to: '/cart',
      icon: ShoppingBag,
      badge: cartCount,
      ringClass: 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
    },
    {
      label: 'Bestsellers',
      to: '/products?isBestseller=true',
      icon: Flame,
      ringClass: 'border-yellow-300 bg-yellow-50 dark:bg-yellow-950/40 text-amber-600',
    },
    {
      label: 'Favorites',
      to: '/wishlist',
      icon: Heart,
      ringClass: 'border-pink-300 bg-pink-50 dark:bg-pink-950/40 text-rose-500',
    },
    {
      label: 'Pure Veg',
      to: '/products?isVeg=true',
      icon: Leaf,
      ringClass: 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-4 py-3 sm:py-5 space-y-5 sm:space-y-8 pb-28 md:pb-12 overflow-x-hidden">
      {/* 1. Clean Search Bar + Filter Shortcut */}
      <div className="flex items-center gap-2 relative z-30">
        <div className="flex-1 min-w-0">
          <SearchBar placeholder="Find food, drinks, grocery..." />
        </div>
        <Link
          to="/products"
          aria-label="Open menu filters"
          className="h-11 w-11 rounded-2xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 text-[#F25C2A] flex items-center justify-center shadow-2xs hover:border-[#F25C2A] transition-colors flex-shrink-0"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Link>
      </div>

      {/* 2. Circular Quick-Action Story Rings */}
      <section aria-label="Quick Actions">
        <div className="flex items-start justify-between sm:justify-start gap-3.5 sm:gap-6 overflow-x-auto pb-1 scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-0.5">
          {quickActionRings.map((ring) => {
            const Icon = ring.icon;
            return (
              <Link
                key={ring.label}
                to={ring.to}
                className="flex-shrink-0 flex flex-col items-center gap-1.5 group w-14 sm:w-16"
              >
                <div className="relative p-0.5 rounded-full border-2 border-transparent group-hover:scale-105 transition-transform">
                  <div
                    className={`h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 flex items-center justify-center shadow-2xs ${ring.ringClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {ring.dot && (
                    <span className="absolute top-0 right-0 h-3 w-3 rounded-full bg-[#F25C2A] ring-2 ring-white dark:ring-slate-950" />
                  )}
                  {ring.badge > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#F25C2A] text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white dark:ring-slate-950">
                      {ring.badge > 99 ? '99+' : ring.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] sm:text-[11px] font-semibold text-neutral-700 dark:text-slate-300 truncate w-full text-center">
                  {ring.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Rich Dark Promo Hero Card */}
      <section aria-label="Special Offer" className="relative rounded-3xl overflow-hidden bg-neutral-900 text-white shadow-xl min-h-[170px] sm:min-h-[210px] flex items-center">
        <img
          src="/images/products/veg-aloo-tikki-cheese-burger.jpg"
          alt="Craving Something Special"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-neutral-950 via-neutral-950/85 to-transparent" />

        <div className="relative z-10 p-5 sm:p-8 max-w-sm space-y-2.5">
          <h1 className="text-lg sm:text-2xl font-black font-heading leading-snug">
            Craving Something Special? 🍔
          </h1>
          <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
            Get <strong className="text-white">instant deals</strong> on fresh pizzas, burgers &amp; combos today!
          </p>
          <div className="pt-1">
            <Link
              to="/products?hasDiscount=true"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-neutral-900 text-xs font-black shadow-md hover:bg-neutral-100 active:scale-95 transition-all"
            >
              <span>Order Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Live Order Tracking Strip (ONLY when customer has an active order in progress) */}
      {activeOrder && (() => {
        const st = String(activeOrder.status || '').toLowerCase();
        const statusLabel =
          st === 'out_for_delivery' || st === 'picked_up'
            ? 'Order on the way! Arriving soon'
            : st === 'preparing' || st === 'ready'
            ? 'Kitchen is preparing your order'
            : 'Order placed! Confirming with kitchen';
        const progressPct =
          st === 'out_for_delivery' || st === 'picked_up'
            ? 'w-4/5'
            : st === 'preparing' || st === 'ready'
            ? 'w-3/5'
            : 'w-1/4';
        return (
          <section aria-label="Live Order Status">
            <div className="rounded-2xl bg-orange-50/90 dark:bg-slate-900 border border-orange-200/70 dark:border-slate-800 px-3.5 py-3 flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="h-9 w-9 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-[#F25C2A] shadow-2xs flex-shrink-0">
                  <Bike className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-neutral-900 dark:text-slate-100 truncate">
                    {statusLabel}
                  </p>
                  <div className="mt-1.5 h-1.5 w-full bg-neutral-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full ${progressPct} bg-gradient-to-r from-[#F25C2A] to-amber-500 rounded-full transition-all duration-500`} />
                  </div>
                </div>
              </div>
              <Link
                to={`/orders/${activeOrder._id}`}
                className="whitespace-nowrap px-3.5 py-2 rounded-xl bg-neutral-900 dark:bg-[#F25C2A] text-white text-xs font-bold shadow-xs hover:opacity-95 flex-shrink-0"
              >
                Live Map
              </Link>
            </div>
          </section>
        );
      })()}

      {/* 2. Interactive Storefront Banners (if any active) */}
      {banners.length > 0 && (
        <section aria-label="Promotional Specials" className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {banners.map((b) => (
              <Link
                key={b._id}
                to={b.linkUrl || '/products'}
                className="group relative rounded-3xl overflow-hidden shadow-soft hover:shadow-card transition-all duration-300 h-40 border border-neutral-200/80 dark:border-slate-800"
              >
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 flex flex-col justify-end text-white">
                  <span className="self-start px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-brand-500 mb-1">
                    {b.badge || 'PROMO'}
                  </span>
                  <h3 className="font-heading font-black text-sm line-clamp-1 group-hover:text-amber-300 transition-colors">
                    {b.title}
                  </h3>
                  <p className="text-[11px] text-neutral-200 line-clamp-1">{b.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 5. Popular Food Categories (Pill Chips) */}
      <section aria-labelledby="categories-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="categories-heading" className="text-base sm:text-xl font-black text-neutral-900 dark:text-slate-100 font-heading truncate">
            Popular Food Categories
          </h2>
          <Link
            to="/products"
            className="whitespace-nowrap flex-shrink-0 text-xs font-bold text-[#F25C2A] hover:opacity-80 flex items-center gap-1 group py-1"
          >
            <span>View All</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="flex items-center space-x-2.5 overflow-x-auto pb-1.5 scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-0.5">
          <Link
            to="/products"
            className="flex-shrink-0 flex items-center gap-2 bg-[#F25C2A] text-white rounded-full px-4 py-2 font-bold text-xs shadow-sm hover:opacity-95 transition-all"
          >
            <span>🔥 All Menu</span>
          </Link>

          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <CategoryChipSkeleton key={i} />)
          ) : (
            (categories.length > 0
              ? categories
              : [
                  { slug: 'burgers', name: 'Burgers', image: '/images/products/veg-aloo-tikki-cheese-burger.jpg' },
                  { slug: 'pizzas', name: 'Pizzas', image: '/images/products/margherita-pizza.jpg' },
                  { slug: 'sandwiches', name: 'Sandwiches', image: '/images/products/cheese-corn-grilled-paneer-sandwich.jpg' },
                  { slug: 'fries-sides', name: 'Fries', image: '/images/products/peri-peri-fries.jpg' },
                ]
            ).map((cat) => (
              <Link
                key={cat.slug || cat._id}
                to={`/products?category=${cat.slug}`}
                className="flex-shrink-0 flex items-center gap-2 bg-white dark:bg-slate-900 hover:bg-orange-50 dark:hover:bg-slate-800 border border-neutral-200/80 dark:border-slate-800 rounded-full pl-1.5 pr-3.5 py-1.5 font-bold text-xs text-neutral-800 dark:text-slate-200 shadow-2xs hover:border-[#F25C2A]/50 transition-all"
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/images/products/margherita-pizza.jpg';
                  }}
                  className="h-6 w-6 rounded-full object-cover ring-1 ring-neutral-200 dark:ring-slate-700"
                />
                <span className="whitespace-nowrap">{cat.name}</span>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* 4. "Today's Best Deals" Section */}
      <section aria-labelledby="deals-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <span className="p-2 sm:p-2.5 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shadow-soft flex-shrink-0">
              <Flame className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0">
              <h2 id="deals-heading" className="text-base sm:text-xl font-black text-neutral-900 dark:text-slate-100 font-heading truncate">
                Today's Best Deals
              </h2>
              <p className="text-xs text-neutral-500 dark:text-slate-400 hidden xs:block">Save big with instant limited-time discounts</p>
            </div>
          </div>
          <Link
            to="/products?hasDiscount=true"
            className="whitespace-nowrap flex-shrink-0 text-xs font-bold text-brand-500 hover:text-brand-600 dark:text-brand-400 flex items-center gap-1 group py-1"
          >
            <span>See Deals</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : sections.deals.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>

      {/* 5. "Popular & Top Rated" Section */}
      <section aria-labelledby="popular-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <span className="p-2 sm:p-2.5 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shadow-soft flex-shrink-0">
              <Award className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0">
              <h2 id="popular-heading" className="text-base sm:text-xl font-black text-neutral-900 dark:text-slate-100 font-heading truncate">
                Popular &amp; Top Rated
              </h2>
              <p className="text-xs text-neutral-500 dark:text-slate-400 hidden xs:block">Customer favorites with 4.5+ star reviews</p>
            </div>
          </div>
          <Link
            to="/products?sort=rating"
            className="whitespace-nowrap flex-shrink-0 text-xs font-bold text-brand-500 hover:text-brand-600 dark:text-brand-400 flex items-center gap-1 group py-1"
          >
            <span>Top Rated</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : sections.popular.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>

      {/* 6. "Fresh Farm Groceries" Section */}
      <section aria-labelledby="groceries-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <span className="p-2 sm:p-2.5 rounded-2xl bg-grocery-100 dark:bg-grocery-950/60 text-grocery-600 dark:text-grocery-400 shadow-soft flex-shrink-0">
              <Carrot className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0">
              <h2 id="groceries-heading" className="text-base sm:text-xl font-black text-neutral-900 dark:text-slate-100 font-heading truncate">
                Fresh Farm Groceries
              </h2>
              <p className="text-xs text-neutral-500 dark:text-slate-400 hidden xs:block">Organic produce, farm dairy &amp; pantry staples</p>
            </div>
          </div>
          <Link
            to="/products?type=grocery"
            className="whitespace-nowrap flex-shrink-0 text-xs font-bold text-grocery-600 hover:text-grocery-700 dark:text-grocery-400 flex items-center gap-1 group py-1"
          >
            <span>Explore Mart</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : sections.groceries && sections.groceries.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
            {sections.groceries.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 text-center sm:text-left flex-col sm:flex-row">
              <div className="h-12 w-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <Carrot className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-neutral-900 dark:text-slate-100">
                  Groceries Section Ready
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                  Fresh fruits, vegetables, dairy &amp; daily essentials will appear here once added from the Admin Panel.
                </p>
              </div>
            </div>
            <Link
              to="/products?type=grocery"
              className="whitespace-nowrap px-4 py-2 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
            >
              Browse Mart
            </Link>
          </div>
        )}
      </section>

      {/* 7. "Medicines & Wellness" Section */}
      <section aria-labelledby="medicines-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <span className="p-2 sm:p-2.5 rounded-2xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 shadow-soft flex-shrink-0">
              <Pill className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0">
              <h2 id="medicines-heading" className="text-base sm:text-xl font-black text-neutral-900 dark:text-slate-100 font-heading truncate">
                Medicines &amp; Wellness
              </h2>
              <p className="text-xs text-neutral-500 dark:text-slate-400 hidden xs:block">OTC relief, health supplements &amp; personal care</p>
            </div>
          </div>
          <Link
            to="/products?type=medicine"
            className="whitespace-nowrap flex-shrink-0 text-xs font-bold text-sky-600 hover:text-sky-700 dark:text-sky-400 flex items-center gap-1 group py-1"
          >
            <span>Explore Pharmacy</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : sections.medicines && sections.medicines.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
            {sections.medicines.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-sky-200 dark:border-sky-800/70 bg-sky-50/50 dark:bg-sky-950/20 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 text-center sm:text-left flex-col sm:flex-row">
              <div className="h-12 w-12 rounded-2xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 flex items-center justify-center flex-shrink-0">
                <Pill className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-neutral-900 dark:text-slate-100">
                  Medicines Section Ready
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                  Healthcare essentials, OTC medicines &amp; wellness products will appear here once added from the Admin Panel.
                </p>
              </div>
            </div>
            <Link
              to="/products?type=medicine"
              className="whitespace-nowrap px-4 py-2 rounded-2xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm transition-colors"
            >
              Browse Pharmacy
            </Link>
          </div>
        )}
      </section>

      {/* 6.5. New: CraveCourier Promise Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            icon: Clock,
            title: '20-Min Express',
            desc: 'Live GPS rider tracking from kitchen to door',
            color: 'text-brand-500 bg-brand-50 dark:bg-brand-950/50',
          },
          {
            icon: ShieldCheck,
            title: '100% Fresh & Sealed',
            desc: 'Prepared hot on order with tamper-proof packaging',
            color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
          },
          {
            icon: Truck,
            title: 'Transparent Pricing',
            desc: 'Free delivery on 1st order • Zero hidden taxes',
            color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-neutral-200/80 dark:border-slate-800 flex items-center gap-3 shadow-2xs"
            >
              <span className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ${item.color}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-black text-neutral-900 dark:text-slate-100">{item.title}</h3>
                <p className="text-[11px] text-neutral-500 dark:text-slate-400 leading-snug">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* 7. Bottom Coupon CTA Card (First Order Only) */}
      {!hasPriorOrders && (
        <section className="bg-neutral-900 dark:bg-slate-900 rounded-4xl p-6 sm:p-10 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-card border border-neutral-800 dark:border-slate-800">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
              Welcome Promo
            </span>
            <h3 className="text-xl sm:text-3xl font-black font-heading">
              Use code <code className="text-brand-400 font-mono">WELCOME50</code> at checkout
            </h3>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-lg">
              Enjoy 50% discount on your first order up to ₹50 — plus FREE delivery on your first order regardless of distance!
            </p>
          </div>
          <Link
            to="/products"
            className="touch-target whitespace-nowrap px-8 py-3.5 bg-gradient-to-r from-[#FF541E] to-[#FF7A00] hover:opacity-95 text-white text-xs sm:text-sm font-bold rounded-full shadow-glow transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Start Ordering Now</span>
          </Link>
        </section>
      )}
    </div>
  );
}
