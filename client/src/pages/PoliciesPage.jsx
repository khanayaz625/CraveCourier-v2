import { Link } from 'react-router-dom';
import { Truck, Tag, ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function PoliciesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10 space-y-6 pb-24 md:pb-12">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="h-9 w-9 rounded-full bg-white dark:bg-slate-900 border border-neutral-200 dark:border-slate-800 flex items-center justify-center text-neutral-700 dark:text-slate-200 hover:bg-neutral-100"
          aria-label="Back to home"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-slate-100 font-heading">
            Delivery &amp; Pricing Policy
          </h1>
          <p className="text-xs text-neutral-500 dark:text-slate-400">
            Simple, transparent charges with zero hidden fees
          </p>
        </div>
      </div>

      {/* 1. Delivery Policy */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-500 flex items-center justify-center">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-black text-neutral-900 dark:text-slate-100">
              Delivery Policy
            </h2>
            <p className="text-xs text-neutral-500 dark:text-slate-400">
              Calculated fairly based on distance from our store to your delivery address
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          <span>First Order Offer: Enjoy FREE delivery on your very first order, regardless of distance!</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-slate-800/70 text-neutral-600 dark:text-slate-300 font-black">
              <tr>
                <th className="px-4 py-3">Order / Distance</th>
                <th className="px-4 py-3">Delivery Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-slate-800 text-neutral-700 dark:text-slate-300">
              <tr>
                <td className="px-4 py-3 font-semibold">First Order (Any Distance)</td>
                <td className="px-4 py-3 font-black text-emerald-600">FREE (₹0)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">Subsequent Orders (Up to 1 km)</td>
                <td className="px-4 py-3 font-black text-emerald-600">FREE (₹0)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">Subsequent Orders (1 km – 5 km)</td>
                <td className="px-4 py-3 font-black">₹20</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">Every Additional 3 km Beyond 5 km</td>
                <td className="px-4 py-3 font-black">+₹10 per 3 km</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs text-neutral-500 dark:text-slate-400 leading-relaxed">
          For orders beyond 5 km, ₹10 is added for every additional 3 km (for example: 5.1–8 km is ₹30, 8.1–11 km is ₹40).
        </p>
      </section>

      {/* 2. Pricing Policy */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-soft p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
            <Tag className="h-5 w-5" />
          </span>
          <h2 className="text-base font-black text-neutral-900 dark:text-slate-100">
            Pricing Policy
          </h2>
        </div>

        <ul className="space-y-2 text-xs text-neutral-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
          <li>All menu item prices shown on our Menu, Cart, Checkout, and Order Summary are final and consistent across the platform.</li>
          <li>Item prices are updated by ₹10 across all food items and products to maintain fresh ingredient quality and packaging standards.</li>
          <li>Delivery charges are calculated separately by distance and are not affected by item price updates.</li>
          <li>Zero hidden taxes or extra platform fees — you pay only your item total (minus any promo code) plus applicable delivery charge.</li>
        </ul>

        <div className="pt-2 flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          <span>100% Transparent Billing &bull; CraveCourier</span>
        </div>
      </section>
    </div>
  );
}
