import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useAuthStore } from '../store/useAuthStore';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { ProductDetailSkeleton } from '../components/SkeletonLoader';
import {
  Star,
  Plus,
  Minus,
  Check,
  ShoppingBag,
  ShieldCheck,
  Clock,
  Heart,
  Sparkles,
  Flame,
  Truck,
  Layers,
  ArrowLeft,
  MapPin,
} from 'lucide-react';

export default function ProductDetailPage() {
  const { identifier } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [frequentProducts, setFrequentProducts] = useState([]);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isInWishlist = useWishlistStore((state) => (product ? state.isInWishlist(product._id) : false));
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const { isAuthenticated, openAuthModal } = useAuthStore();

  useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        let res;
        try {
          res = await api.get(`/products/${identifier}`);
        } catch (fetchErr) {
          const baseSlug = identifier.replace(/-(large|small|regular|grilled)$/i, '');
          if (baseSlug !== identifier) {
            res = await api.get(`/products/${baseSlug}`);
          } else {
            throw fetchErr;
          }
        }

        const prod = res.data?.product || res?.product || (res?.data && !res?.data?.product ? res.data : null);
        setProduct(prod);
        setRelatedProducts(res.data?.relatedProducts || res?.relatedProducts || []);

        // Pick variant: check preselected from API or deduce from URL
        if (prod?.variants && prod.variants.length > 0) {
          const apiPreIdx = res.data?.preselectedVariantIndex;
          if (typeof apiPreIdx === 'number' && apiPreIdx >= 0) {
            setSelectedVariantIndex(apiPreIdx);
          } else if (/-(large|l)$/i.test(identifier)) {
            const lIdx = prod.variants.findIndex((v) => /large|10 inch/i.test(v.size || v.unit || ''));
            setSelectedVariantIndex(lIdx > -1 ? lIdx : 0);
          } else if (/-(small|s)$/i.test(identifier)) {
            const sIdx = prod.variants.findIndex((v) => /small|7 inch/i.test(v.size || v.unit || ''));
            setSelectedVariantIndex(sIdx > -1 ? sIdx : 0);
          } else if (/-(grilled)$/i.test(identifier)) {
            const gIdx = prod.variants.findIndex((v) => /grilled/i.test(v.size || v.unit || ''));
            setSelectedVariantIndex(gIdx > -1 ? gIdx : 0);
          } else {
            const defIdx = prod.variants.findIndex((v) => v.isDefault);
            setSelectedVariantIndex(defIdx > -1 ? defIdx : 0);
          }
        }

        // Fetch frequently bought together suggestions (from popular items)
        try {
          const freqRes = await api.get('/products?limit=4&sort=popular');
          const filtered = (freqRes.data?.products || []).filter(
            (p) => p._id !== prod?._id
          );
          setFrequentProducts(filtered.slice(0, 3));
        } catch {}
      } catch (err) {
        setError(err.message || 'Product not found');
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [identifier]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="py-12">
        <EmptyState
          type="generic"
          title="Product Not Found"
          description={error || "The grocery item you requested doesn't seem to be available in our current catalog."}
          actionText="Back to Catalog"
          actionLink="/products"
        />
      </div>
    );
  }

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
  const activeVariant = hasVariants ? product.variants[selectedVariantIndex] : null;

  // Clean English name (guarantees no Hindi words/scripts appear)
  const cleanName = (product?.name || '')
    .replace(/\s*\([\u0900-\u097F\s\-&,.]+\)/g, '')
    .replace(/[\u0900-\u097F]/g, '')
    .trim();

  // Active pricing calculations
  const mrp = activeVariant ? (activeVariant.mrp || 0) : (product?.mrp || product?.price || 0);
  const sellingPrice = activeVariant
    ? (activeVariant.sellingPrice || 0)
    : (product?.discountPrice && product.discountPrice > 0 ? product.discountPrice : (product?.price || 0));

  const hasDiscount = mrp > sellingPrice;
  const savings = hasDiscount ? mrp - sellingPrice : 0;
  const discountPercent = activeVariant
    ? (activeVariant.discountPercent || (mrp > 0 ? Math.round((savings / mrp) * 100) : 0))
    : (hasDiscount && mrp > 0 ? Math.round((savings / mrp) * 100) : 0);

  const handleAddToCart = async () => {
    try {
      await useCartStore.getState().addItem(product, quantity, activeVariant);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } catch (err) {
      console.error('Failed to add item to cart:', err);
    }
  };

  const handleWishlistClick = () => {
    toggleWishlist(product);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-4 py-4 sm:py-6 space-y-8 overflow-x-hidden">
      {/* Dribbble-style Top Bar (Back / Details / Wishlist) */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="h-10 w-10 rounded-full bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 flex items-center justify-center text-neutral-700 dark:text-slate-200 shadow-xs hover:bg-neutral-50 active:scale-90 transition-all"
          aria-label="Go back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <span className="text-sm sm:text-base font-black font-heading text-neutral-900 dark:text-slate-100">
          Details
        </span>

        <button
          type="button"
          onClick={handleWishlistClick}
          className={`h-10 w-10 rounded-full border flex items-center justify-center shadow-xs transition-all active:scale-90 ${
            isInWishlist
              ? 'bg-rose-50 dark:bg-rose-950/80 border-rose-200 dark:border-rose-800 text-rose-500'
              : 'bg-white dark:bg-slate-900 border-neutral-200/80 dark:border-slate-800 text-neutral-500 hover:text-rose-500'
          }`}
          title={isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label="Wishlist"
        >
          <Heart className={`h-4 w-4 ${isInWishlist ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      {/* Main Product Showcase Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-12 items-start">
        {/* Left: Dribbble-style Centered Hero Backdrop with Floating Badges */}
        <div className="relative aspect-[4/3] sm:aspect-square w-full rounded-3xl overflow-hidden bg-gradient-to-b from-orange-50/90 via-amber-50/50 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 shadow-soft border border-orange-100/70 dark:border-slate-800 p-6 flex items-center justify-center">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,122,0,0.12),transparent_65%)]" />
          <img
            src={product.images?.[0] || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800'}
            alt={cleanName}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800';
            }}
            className="relative z-10 w-full h-full object-contain drop-shadow-xl"
          />

          <span className="absolute top-4 left-4 z-20 -rotate-6 px-3 py-1 rounded-full text-[11px] font-black bg-white/95 dark:bg-slate-800 text-neutral-800 dark:text-slate-100 shadow-md border border-neutral-100 dark:border-slate-700">
            {product.isVeg ? '100% Pure Veg' : '100% Fresh'}
          </span>

          {hasDiscount && discountPercent > 0 && (
            <span className="absolute bottom-4 right-4 z-20 rotate-3 px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-md">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Right: Dribbble-style Clean Detail Sheet */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-neutral-100 dark:border-slate-800 p-5 sm:p-7 shadow-soft space-y-5">
          {/* Title on Left + Price on Right */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black font-heading text-neutral-900 dark:text-slate-100 leading-tight">
                {cleanName}
              </h1>
              <p className="inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-slate-400 mt-1 font-medium">
                <MapPin className="h-3.5 w-3.5 text-brand-500 flex-shrink-0" />
                <span>{product.brand || 'CraveCourier Kitchen'} &bull; Chirgaon</span>
              </p>
            </div>

            <div className="text-right flex-shrink-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Price
              </span>
              <span className="text-xl sm:text-2xl font-black font-heading text-neutral-900 dark:text-slate-100">
                ₹{sellingPrice % 1 === 0 ? sellingPrice : sellingPrice.toFixed(2)}
              </span>
              {hasDiscount && (
                <span className="block text-[11px] text-neutral-400 line-through">
                  ₹{mrp % 1 === 0 ? mrp : mrp.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          {/* 4-Column Pastel Quick-Info Cards (Dribbble-inspired) */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 p-2.5 text-center">
              <span className="block text-[10px] font-semibold text-neutral-500 dark:text-slate-400">Delivery</span>
              <span className="block text-xs sm:text-sm font-black text-neutral-900 dark:text-slate-100 mt-0.5">20 min</span>
            </div>
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-2.5 text-center">
              <span className="block text-[10px] font-semibold text-neutral-500 dark:text-slate-400">Portion</span>
              <span className="block text-xs sm:text-sm font-black text-neutral-900 dark:text-slate-100 mt-0.5 truncate">
                {activeVariant ? activeVariant.size : product.unit || '1 unit'}
              </span>
            </div>
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 p-2.5 text-center">
              <span className="block text-[10px] font-semibold text-neutral-500 dark:text-slate-400">Rating</span>
              <span className="block text-xs sm:text-sm font-black text-neutral-900 dark:text-slate-100 mt-0.5">
                {product.rating?.average || 4.8} ★
              </span>
            </div>
            <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/50 p-2.5 text-center">
              <span className="block text-[10px] font-semibold text-neutral-500 dark:text-slate-400">Stock</span>
              <span className="block text-xs sm:text-sm font-black text-neutral-900 dark:text-slate-100 mt-0.5">
                {product.stock > 0 ? 'Ready' : 'Out'}
              </span>
            </div>
          </div>

          {/* Interactive Pack Size / Variant Picker */}
          {hasVariants && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-slate-400 flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" /> Select Pack Size:
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {product.variants[selectedVariantIndex]?.size || 'Standard'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {product.variants.map((v, idx) => (
                  <button
                    key={v.size}
                    type="button"
                    onClick={() => setSelectedVariantIndex(idx)}
                    className={`p-2.5 rounded-2xl border text-left transition-all ${
                      selectedVariantIndex === idx
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 shadow-xs ring-1 ring-emerald-500'
                        : 'border-neutral-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-neutral-300'
                    }`}
                  >
                    <div className="text-xs font-bold text-neutral-900 dark:text-slate-100">{v.size}</div>
                    <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
                      ₹{v.sellingPrice}
                    </div>
                    {v.mrp > v.sellingPrice && (
                      <div className="text-[10px] text-neutral-400 line-through">MRP ₹{v.mrp}</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Price & Savings Display */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-black font-heading text-neutral-900 dark:text-slate-100">
                ₹{sellingPrice % 1 === 0 ? sellingPrice : sellingPrice.toFixed(2)}
              </span>
              {hasDiscount && (
                <span className="text-base text-neutral-400 line-through">
                  ₹{mrp % 1 === 0 ? mrp : mrp.toFixed(2)}
                </span>
              )}
            </div>

            {hasDiscount && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                You save ₹{savings % 1 === 0 ? savings : savings.toFixed(2)} ({discountPercent}% OFF) &bull; Inclusive of all taxes
              </p>
            )}
          </div>

          {/* Quantity Stepper & Add to Cart */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="flex items-center justify-between sm:justify-center border border-neutral-300 dark:border-slate-700 rounded-2xl p-1 bg-white dark:bg-slate-900 shadow-xs">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="h-10 w-10 rounded-xl flex items-center justify-center text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center font-bold text-sm text-neutral-900 dark:text-slate-100">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity(quantity + 1)}
                className="h-10 w-10 rounded-xl flex items-center justify-center text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-bold text-sm shadow-md transition-all active:scale-98 ${
                added
                  ? 'bg-brand-500 text-white shadow-brand-500/20'
                  : 'bg-brand-500 hover:bg-brand-600 text-white shadow-brand-500/20'
              }`}
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added {quantity} to Cart (₹{(sellingPrice * quantity) % 1 === 0 ? (sellingPrice * quantity) : (sellingPrice * quantity).toFixed(2)})</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>Add to Cart &bull; ₹{(sellingPrice * quantity) % 1 === 0 ? (sellingPrice * quantity) : (sellingPrice * quantity).toFixed(2)}</span>
                </>
              )}
            </button>
          </div>

          {/* Description & Details */}
          <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-slate-800">
            <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-400">
              Product Overview
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
              {product.description || 'Authentic quality kirana grocery item, hand-packed for maximum freshness and aroma.'}
            </p>
          </div>

          {/* Delivery & Assurance Perks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-neutral-600 dark:text-slate-400">
            <div className="flex items-center space-x-2.5 p-3 rounded-2xl bg-neutral-50 dark:bg-slate-900 border border-neutral-100 dark:border-slate-800">
              <Truck className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>Free Delivery within 1km &bull; Express Dispatch</span>
            </div>
            <div className="flex items-center space-x-2.5 p-3 rounded-2xl bg-neutral-50 dark:bg-slate-900 border border-neutral-100 dark:border-slate-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>100% Genuine Sealed Quality Guaranteed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Purchased Together */}
      {frequentProducts.length > 0 && (
        <section className="pt-8 border-t border-neutral-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-black font-heading text-neutral-900 dark:text-slate-100">
              Frequently Purchased Together
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 justify-items-center sm:justify-items-stretch">
            {frequentProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <section className="pt-8 border-t border-neutral-200 dark:border-slate-800 space-y-4">
          <h2 className="text-lg font-black font-heading text-neutral-900 dark:text-slate-100">
            More in {product.category?.name || product.category || 'This Collection'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 justify-items-center sm:justify-items-stretch">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel._id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
