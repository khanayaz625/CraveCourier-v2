import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import SearchBar from '../components/SearchBar';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton, CategoryChipSkeleton } from '../components/SkeletonLoader';
import { useAuthStore } from '../store/useAuthStore';
import {
  Zap,
  ArrowRight,
  Flame,
  Award,
  Carrot,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Truck,
  Tag,
  Leaf,
  Clock,
  Pill,
} from 'lucide-react';

export default function HomePage() {
  const { isAuthenticated, user } = useAuthStore();
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [sections, setSections] = useState({ deals: [], popular: [], groceries: [], medicines: [] });
  const [loading, setLoading] = useState(true);
  const [hasPriorOrders, setHasPriorOrders] = useState(false);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Foodie';

  useEffect(() => {
    if (isAuthenticated) {
      api
        .get('/orders/my-orders?limit=1')
        .then((res) => {
          const count = res.data?.pagination?.total ?? (res.data?.orders?.length || 0);
          if (count > 0) setHasPriorOrders(true);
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

  const quickMoodShortcuts = [
    {
      title: 'Bestsellers',
      sub: 'Most loved picks',
      to: '/products?isBestseller=true',
      icon: Flame,
      bg: 'from-orange-500/15 to-rose-500/10 border-orange-200/80 dark:border-orange-900/50',
      iconBg: 'bg-gradient-to-tr from-[#FF541E] to-[#FF7A00] text-white',
    },
    {
      title: 'Under ₹149',
      sub: 'Pocket-friendly',
      to: '/products?maxPrice=149',
      icon: Zap,
      bg: 'from-amber-500/15 to-yellow-500/10 border-amber-200/80 dark:border-amber-900/50',
      iconBg: 'bg-amber-500 text-white',
    },
    {
      title: 'Pure Veg',
      sub: '100% vegetarian',
      to: '/products?isVeg=true',
      icon: Leaf,
      bg: 'from-emerald-500/15 to-teal-500/10 border-emerald-200/80 dark:border-emerald-900/50',
      iconBg: 'bg-emerald-500 text-white',
    },
    {
      title: 'Hot Deals',
      sub: 'Instant savings',
      to: '/products?hasDiscount=true',
      icon: Tag,
      bg: 'from-rose-500/15 to-pink-500/10 border-rose-200/80 dark:border-rose-900/50',
      iconBg: 'bg-rose-500 text-white',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-4 py-3 sm:py-5 space-y-6 sm:space-y-10 pb-28 md:pb-12 overflow-x-hidden">
      {/* 0. Top Greeting & Live Delivery Offer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-7 w-7 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center text-sm flex-shrink-0">
            👋
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black text-neutral-900 dark:text-slate-100 truncate">
              Hey {firstName}, hungry?
            </p>
            <p className="text-[10px] text-neutral-500 dark:text-slate-400 truncate">
              Fresh from Pizza 65 &amp; Crave Hub
            </p>
          </div>
        </div>

        <Link
          to="/policies"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 text-[10px] font-black text-emerald-700 dark:text-emerald-300"
        >
          <Sparkles className="h-3 w-3" />
          <span>{hasPriorOrders ? '20-Min Express' : '1st Order: FREE Delivery'}</span>
        </Link>
      </div>

      {/* 1. Dribbble-Inspired Soft Pastel Hero + Search */}
      <section className="relative rounded-3xl sm:rounded-4xl bg-gradient-to-br from-emerald-50 via-lime-50/80 to-orange-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-emerald-100/80 dark:border-slate-800 p-4 sm:p-8 text-neutral-900 dark:text-white shadow-soft">
        <div className="absolute inset-0 overflow-hidden rounded-3xl sm:rounded-4xl pointer-events-none">
          <div className="absolute right-[-30px] top-[-30px] w-56 h-56 rounded-full bg-emerald-300/20 dark:bg-emerald-500/10 blur-3xl" />
          <div className="absolute left-[-20px] bottom-[-30px] w-56 h-56 rounded-full bg-orange-300/20 dark:bg-brand-500/10 blur-3xl" />
        </div>

        <div className="relative z-20 max-w-xl space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-white/80 dark:bg-slate-800/80 border border-emerald-200/70 dark:border-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs">
            <Zap className="h-3.5 w-3.5 text-brand-500 animate-bounce" />
            <span>20-Minute Express Hyperlocal Delivery</span>
          </div>

          <h1 className="text-xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight font-heading text-neutral-900 dark:text-white">
            Delicious Food, Fresh &amp; Fast to Your Door
          </h1>

          <div className="pt-0.5 max-w-md relative z-30">
            <SearchBar placeholder="Search pizzas, burgers, sandwiches, fries..." />
          </div>

          {/* Quick Craving Tag Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
            <span className="text-neutral-500 dark:text-slate-400 font-semibold mr-0.5">Trending:</span>
            {['Margherita', 'Kulhad Pizza', 'Cheese Burger', 'Peri-Peri Fries'].map((tag) => (
              <Link
                key={tag}
                to={`/products?search=${encodeURIComponent(tag)}`}
                className="px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-800 hover:bg-brand-500 hover:text-white text-neutral-700 dark:text-slate-200 border border-neutral-200/70 dark:border-slate-700 font-bold transition-colors shadow-2xs"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>

        <div className="hidden lg:flex absolute right-10 bottom-3 items-center justify-center pointer-events-none drop-shadow-2xl z-10">
          <img
            src="/crave-courier-rider.png"
            alt="Cravecourier Express Delivery"
            className="h-44 w-auto object-contain"
          />
        </div>
      </section>

      {/* 1.5. New: 4-Tile Quick Craving Shortcuts */}
      <section aria-label="Quick Cravings" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
        {quickMoodShortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <motion.div key={item.title} whileTap={{ scale: 0.95 }}>
              <Link
                to={item.to}
                className={`flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-br ${item.bg} border shadow-2xs hover:shadow-md transition-all`}
              >
                <span className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${item.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <span className="block text-xs sm:text-sm font-black text-neutral-900 dark:text-slate-100 truncate">
                    {item.title}
                  </span>
                  <span className="block text-[10px] text-neutral-500 dark:text-slate-400 truncate">
                    {item.sub}
                  </span>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </section>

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

      {/* 3. Category Chips (Horizontal Scrollable) */}
      <section aria-labelledby="categories-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id="categories-heading" className="text-base sm:text-xl font-black text-neutral-900 dark:text-slate-100 font-heading truncate">
              Explore by Category
            </h2>
            <p className="text-xs text-neutral-400 hidden xs:block">Discover handpicked food and grocery selections</p>
          </div>
          <Link
            to="/products"
            className="whitespace-nowrap flex-shrink-0 text-xs font-bold text-brand-500 hover:text-brand-600 dark:text-brand-400 flex items-center gap-1 group py-1"
          >
            <span>View All</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="flex items-start space-x-3.5 sm:space-x-5 overflow-x-auto pb-2 scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-0.5">
          <Link
            to="/products"
            className="flex-shrink-0 flex flex-col items-center gap-1.5 group w-16 sm:w-20"
          >
            <span className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-gradient-to-tr from-[#FF541E] to-[#FF7A00] text-white flex items-center justify-center text-xl shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              🔥
            </span>
            <span className="text-[11px] font-bold text-neutral-800 dark:text-slate-200 truncate w-full text-center">
              All Menu
            </span>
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
                className="flex-shrink-0 flex flex-col items-center gap-1.5 group w-16 sm:w-20"
              >
                <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full p-1 bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft group-hover:border-brand-400 group-hover:scale-105 transition-all overflow-hidden">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/products/margherita-pizza.jpg';
                    }}
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
                <span className="text-[11px] font-bold text-neutral-700 dark:text-slate-300 truncate w-full text-center">
                  {cat.name}
                </span>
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
