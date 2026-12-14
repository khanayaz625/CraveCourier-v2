import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import api from '../services/api';
import { triggerOrderCelebration } from '../utils/confetti';
import LocationPickerModal from '../components/location/LocationPickerModal';
import {
  ChevronLeft,
  Pencil,
  Plus,
  Check,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Zap,
  Banknote,
  ShoppingBag,
  Truck,
  MapPin,
  Clock,
  Lock,
  Sparkles,
  Tag,
  ArrowRight,
  X,
} from 'lucide-react';

export default function CheckoutPage() {
  const { items, totals, coupon, clearCart, applyCoupon, removeCoupon } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Step state: 'address' (Step 2) | 'payment' (Step 3: Payment & Offers + Full Summary)
  const [checkoutStep, setCheckoutStep] = useState('address');

  // Address state
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [editingAddressData, setEditingAddressData] = useState(null);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);
  const [deliveryRadiusInfo, setDeliveryRadiusInfo] = useState(null);

  // Delivery slot & note state
  const [selectedSlot, setSelectedSlot] = useState('express');
  const [deliveryNote, setDeliveryNote] = useState('');

  // Offers & Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Payment method state ('cod' | 'razorpay') - COD is default while Online is coming soon
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [onlinePaymentAlert, setOnlinePaymentAlert] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);

  // Payment Error & Loading State
  const [isRazorpayLoading, setIsRazorpayLoading] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  const checkRadius = async (coords, currentItemTotal = totals.itemTotal) => {
    const validCoords =
      Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)
        ? coords
        : [78.8228, 25.5746];
    try {
      const res = await api.post('/users/check-delivery-radius', {
        coordinates: validCoords,
        itemTotal: currentItemTotal,
      });
      setDeliveryRadiusInfo(res.data);
    } catch {
      setDeliveryRadiusInfo({ deliverable: true, distanceKm: 1.5, deliveryFee: 20, estimatedMinutes: 20 });
    }
  };

  useEffect(() => {
    useCartStore.getState().fetchCart();
    const fetchAddresses = async () => {
      try {
        const res = await api.get('/users/addresses');
        const list = res.data || [];
        setAddresses(list);
        if (list.length > 0) {
          const defaultAddr = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(defaultAddr._id);
          const coords =
            defaultAddr.coordinates?.coordinates &&
            (defaultAddr.coordinates.coordinates[0] !== 0 || defaultAddr.coordinates.coordinates[1] !== 0)
              ? defaultAddr.coordinates.coordinates
              : [78.8228, 25.5746];
          checkRadius(coords);
        }
      } catch (err) {
        console.error('Failed to load saved addresses:', err);
      }
    };
    fetchAddresses();
  }, []);

  const handleSelectAddress = (addr) => {
    setSelectedAddressId(addr._id);
    const coords =
      addr.coordinates?.coordinates &&
      (addr.coordinates.coordinates[0] !== 0 || addr.coordinates.coordinates[1] !== 0)
        ? addr.coordinates.coordinates
        : [78.8228, 25.5746];
    checkRadius(coords);
  };

  const handleAddNewAddressSubmit = async (addressData, addressId = null) => {
    try {
      const res = addressId
        ? await api.put(`/users/addresses/${addressId}`, addressData)
        : await api.post('/users/addresses', addressData);
      const updatedList = res.data || [];
      setAddresses(updatedList);
      const target = addressId
        ? updatedList.find((a) => a._id === addressId) || updatedList[updatedList.length - 1]
        : updatedList[updatedList.length - 1];
      if (target) {
        setSelectedAddressId(target._id);
        const coords =
          target.coordinates?.coordinates &&
          (target.coordinates.coordinates[0] !== 0 || target.coordinates.coordinates[1] !== 0)
            ? target.coordinates.coordinates
            : addressData.coordinates;
        checkRadius(coords);
      }
      setShowAddAddressModal(false);
      setEditingAddressData(null);
    } catch (err) {
      setPaymentError(err.message || 'Failed to save address');
    }
  };

  const handleApplyCoupon = async (codeToApply) => {
    const code = (codeToApply || couponCode).trim().toUpperCase();
    if (!code) return;
    setCouponError('');
    setCouponSuccess('');
    setApplyingCoupon(true);
    try {
      const msg = await applyCoupon(code);
      setCouponSuccess(msg || `Offer ${code} applied!`);
      setCouponCode('');
    } catch (err) {
      setCouponError(err.message || 'Invalid or expired offer code');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceCodOrder = async () => {
    if (!selectedAddressId) {
      setCheckoutStep('address');
      return;
    }
    setIsSubmitting(true);
    setPaymentError(null);
    try {
      const res = await api.post('/payments/create-cod-order', {
        addressId: selectedAddressId,
        deliverySlot: selectedSlot,
        note: deliveryNote,
      });
      clearCart();
      triggerOrderCelebration();
      const created = res.data?.order || { _id: res.data?.orderId, total: effectiveGrandTotal };
      setOrderSuccess(created);
    } catch (err) {
      setPaymentError(err.message || 'Failed to place Cash on Delivery order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePayWithRazorpay = async () => {
    if (!selectedAddressId) {
      setCheckoutStep('address');
      return;
    }
    setIsRazorpayLoading(true);
    setPaymentError(null);

    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded || !window.Razorpay) {
        throw new Error('Unable to connect to Razorpay SDK. Please check your internet connection.');
      }

      const res = await api.post('/payments/razorpay/create-order', {
        addressId: selectedAddressId,
        deliverySlot: selectedSlot,
        note: deliveryNote,
      });

      const orderPayload = res?.data?.orderId ? res.data : res?.data?.data || res;
      const { orderId, amount, currency, keyId, user: prefillUser } = orderPayload || {};

      if (!orderId) {
        throw new Error('Could not initialize Razorpay order. Please try again.');
      }

      const options = {
        key: keyId || 'rzp_test_U0kEbnHVgIfK1G',
        amount,
        currency: currency || 'INR',
        name: 'CraveCourier',
        description: `Order Checkout - ${items.length} item(s)`,
        order_id: orderId,
        prefill: {
          name: prefillUser?.name || user?.name || '',
          email: prefillUser?.email || user?.email || '',
          contact: prefillUser?.phone || user?.phone || '',
        },
        theme: { color: '#FF6B35' },
        retry: { enabled: true, max_count: 2 },
        handler: async (response) => {
          try {
            setIsRazorpayLoading(true);
            const verifyRes = await api.post('/payments/razorpay/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              addressId: selectedAddressId,
              deliverySlot: selectedSlot,
              note: deliveryNote,
            });
            const verifyPayload =
              verifyRes?.data?.order ? verifyRes.data : verifyRes?.data?.data || verifyRes?.data || verifyRes;
            const createdOrder = verifyPayload?.order || verifyPayload;
            clearCart();
            triggerOrderCelebration();
            setOrderSuccess(createdOrder || { _id: verifyPayload?.orderId, total: effectiveGrandTotal });
          } catch (err) {
            setPaymentError(err.response?.data?.message || err.message || 'Payment verification failed');
            setIsRazorpayLoading(false);
          }
        },
        modal: { ondismiss: () => setIsRazorpayLoading(false) },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setPaymentError(resp.error?.description || 'Payment was unsuccessful or cancelled.');
        setIsRazorpayLoading(false);
      });
      rzp.open();
    } catch (err) {
      setPaymentError(err.response?.data?.message || err.message || 'Failed to initialize Razorpay checkout');
      setIsRazorpayLoading(false);
    }
  };

  const handlePlaceOrder = () => {
    setPaymentError(null);
    if (paymentMethod === 'razorpay') {
      setOnlinePaymentAlert(true);
      setPaymentMethod('cod');
      return;
    }
    handlePlaceCodOrder();
  };

  const netSubtotal = Math.max(0, Math.round((totals.itemTotal - (totals.couponDiscount || 0)) * 100) / 100);
  const distKm = Number(deliveryRadiusInfo?.distanceKm ?? 0);
  const standardDistanceFee = distKm <= 5 ? 20 : 20 + Math.ceil((distKm - 5) / 2) * 5;
  const effectiveDeliveryFee =
    totals.itemTotal <= 0
      ? 0
      : deliveryRadiusInfo
      ? netSubtotal >= 100 && deliveryRadiusInfo.isFirstOrder
        ? 0
        : standardDistanceFee
      : Number(totals.deliveryFee ?? 20);

  const handlingFee =
    totals.itemTotal > 0 && netSubtotal < 100
      ? Math.max(0, Math.round((100 - (netSubtotal + effectiveDeliveryFee)) * 100) / 100)
      : Number(totals.handlingFee ?? 0);

  const effectiveGrandTotal = Math.max(
    0,
    Math.round((netSubtotal + effectiveDeliveryFee + handlingFee) * 100) / 100
  );

  const formatMoney = (val) => {
    const num = Number(val || 0);
    return num % 1 === 0 ? num : num.toFixed(2);
  };

  const selectedAddress = addresses.find((a) => a._id === selectedAddressId);
  const totalQty = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
  const slotLabels = {
    express: 'Express (20-30 min)',
    evening: 'Evening (6:00 PM)',
    morning: 'Morning (8:00 AM)',
  };

  if (items.length === 0 && !orderSuccess) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <div className="h-16 w-16 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-500 flex items-center justify-center mx-auto">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-xl font-black text-neutral-900 dark:text-slate-100">Your Cart is Empty</h2>
          <p className="text-xs text-neutral-500 dark:text-slate-400 mt-1">
            Add delicious items from our menu to start checkout.
          </p>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center justify-center px-8 py-3 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white font-bold text-xs shadow-md"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  if (orderSuccess) {
    const orderId = orderSuccess._id || '';
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-xl p-6 sm:p-8 text-center space-y-6 relative">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="absolute top-5 right-5 p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-slate-200 hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="pt-4">
            <div className="h-16 w-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <Check className="h-8 w-8 stroke-[3]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-slate-100">
              Order Confirmed!
            </h1>
            <p className="text-xs text-neutral-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
              Your order #{orderId ? String(orderId).slice(-6).toUpperCase() : 'NEW'} is placed. Our kitchen is preparing your food fresh now.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            {orderId && (
              <Link
                to={`/orders/${orderId}`}
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <Truck className="h-4 w-4" />
                <span>Track Live Order</span>
              </Link>
            )}
            <Link
              to="/"
              className="w-full py-3 px-6 rounded-full bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-neutral-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center transition-colors"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-60px)] bg-neutral-50 dark:bg-slate-950 pb-32">
      {/* Sticky Header + 3-Step Stepper */}
      <div className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-neutral-200/70 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => (checkoutStep === 'payment' ? setCheckoutStep('address') : navigate('/cart'))}
              className="h-9 w-9 rounded-full bg-neutral-100 dark:bg-slate-800 border border-neutral-200/70 dark:border-slate-700 flex items-center justify-center text-neutral-700 dark:text-slate-200 hover:bg-neutral-200 dark:hover:bg-slate-700 transition-colors"
              aria-label="Go back"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="text-center">
              <h1 className="text-sm sm:text-base font-black text-neutral-900 dark:text-slate-100 tracking-tight">
                {checkoutStep === 'address' ? 'Confirm Delivery Address' : 'Payment & Offers'}
              </h1>
              <p className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400">
                {totalQty} {totalQty === 1 ? 'item' : 'items'} &bull; ₹{formatMoney(effectiveGrandTotal)}
              </p>
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
              <Lock className="h-3 w-3" />
              Secure
            </span>
          </div>

          {/* 3-Step Indicator: 1. Cart -> 2. Address -> 3. Payment & Offers */}
          <div className="flex items-center justify-between max-w-md mx-auto text-[11px]">
            <Link
              to="/cart"
              className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400"
            >
              <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
              <span>Cart</span>
            </Link>

            <div className="flex-1 h-0.5 bg-brand-500/40 mx-2" />

            <button
              type="button"
              onClick={() => setCheckoutStep('address')}
              className={`flex items-center gap-1.5 font-bold ${
                checkoutStep === 'address'
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-black text-white ${
                  checkoutStep === 'address'
                    ? 'bg-gradient-to-r from-[#FF541E] to-[#FF7A00]'
                    : 'bg-emerald-500'
                }`}
              >
                {checkoutStep === 'payment' ? <Check className="h-3 w-3 stroke-[3]" /> : '2'}
              </span>
              <span>Address</span>
            </button>

            <div
              className={`flex-1 h-0.5 mx-2 ${
                checkoutStep === 'payment' ? 'bg-brand-500/40' : 'bg-neutral-200 dark:bg-slate-800'
              }`}
            />

            <button
              type="button"
              disabled={!selectedAddressId}
              onClick={() => selectedAddressId && setCheckoutStep('payment')}
              className={`flex items-center gap-1.5 font-bold ${
                checkoutStep === 'payment'
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-neutral-400 dark:text-slate-500'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  checkoutStep === 'payment'
                    ? 'bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white'
                    : 'bg-neutral-100 dark:bg-slate-800 text-neutral-500'
                }`}
              >
                3
              </span>
              <span>Payment &amp; Offers</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* STEP 2: ADDRESS SELECTION / ADD / CONFIRMATION PAGE                   */}
      {/* ===================================================================== */}
      {checkoutStep === 'address' && (
        <div className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 space-y-4">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-500 flex items-center justify-center">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
                    Select or Add Delivery Address
                  </h2>
                  <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                    Confirm where your order should be delivered
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingAddressData(null);
                  setShowAddAddressModal(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 hover:bg-brand-100 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add New</span>
              </button>
            </div>

            {addresses.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setEditingAddressData(null);
                  setShowAddAddressModal(true);
                }}
                className="w-full py-6 rounded-2xl border-2 border-dashed border-brand-300 dark:border-brand-800 text-xs font-bold text-brand-600 dark:text-brand-400 flex flex-col items-center justify-center gap-1.5 hover:bg-brand-50/50 transition-colors"
              >
                <Plus className="h-5 w-5" />
                <span>Add Your First Delivery Address</span>
              </button>
            ) : (
              <div className="space-y-2.5">
                {addresses.map((addr) => {
                  const isSelected = addr._id === selectedAddressId;
                  return (
                    <div
                      key={addr._id}
                      className={`w-full p-3.5 rounded-2xl border-2 transition-all flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30 shadow-sm'
                          : 'border-neutral-200 dark:border-slate-800 hover:border-brand-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectAddress(addr)}
                        className="min-w-0 flex-1 text-left space-y-1"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 text-[10px] font-black uppercase">
                            {addr.label || 'Home'}
                          </span>
                          {addr.recipientName && (
                            <span className="text-xs font-bold text-neutral-900 dark:text-slate-100">
                              {addr.recipientName}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-neutral-800 dark:text-slate-200 leading-relaxed">
                          {[addr.houseFloor, addr.apartmentArea, addr.street].filter(Boolean).join(', ')}
                          {addr.city ? `, ${addr.city}` : ''}
                          {addr.pincode ? ` - ${addr.pincode}` : ''}
                        </p>
                        {addr.phone && (
                          <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                            Phone: {addr.phone}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddressData(addr);
                            setShowAddAddressModal(true);
                          }}
                          className="p-2 rounded-xl text-neutral-400 hover:text-brand-500 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                          title="Edit address"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {isSelected && <CheckCircle2 className="h-5 w-5 text-brand-500" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {deliveryRadiusInfo && selectedAddress && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                  deliveryRadiusInfo.deliverable
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                    : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'
                }`}
              >
                <Truck className="h-4 w-4 flex-shrink-0" />
                <span>
                  {deliveryRadiusInfo.deliverable
                    ? deliveryRadiusInfo.isFirstOrder
                      ? `First Order Offer: FREE Delivery (${deliveryRadiusInfo.distanceKm} km)`
                      : `${deliveryRadiusInfo.distanceKm} km from CraveCourier Hub (${
                          effectiveDeliveryFee === 0 ? 'Free Delivery' : `₹${effectiveDeliveryFee} Delivery`
                        })`
                    : `Outside 20km delivery zone (${deliveryRadiusInfo.distanceKm} km)`}
                </span>
              </div>
            )}
          </section>

          {/* Delivery Speed & Rider Note */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
                Delivery Speed &amp; Instructions
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'express', title: 'Express', sub: '20-30 min' },
                { id: 'evening', title: 'Evening', sub: '6:00 PM' },
                { id: 'morning', title: 'Morning', sub: '8:00 AM' },
              ].map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedSlot(slot.id)}
                  className={`p-2.5 rounded-2xl border text-center transition-all ${
                    selectedSlot === slot.id
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                      : 'border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-slate-400'
                  }`}
                >
                  <span className="block text-xs font-black">{slot.title}</span>
                  <span className="block text-[10px] opacity-80 mt-0.5">{slot.sub}</span>
                </button>
              ))}
            </div>

            <input
              type="text"
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
              placeholder="Delivery note for rider (e.g. Ring bell, Leave at door)"
              className="w-full text-xs px-3.5 py-2.5 rounded-2xl border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 3: PAYMENT & OFFERS + FULL ORDER, ADDRESS & PAYMENT DETAILS      */}
      {/* ===================================================================== */}
      {checkoutStep === 'payment' && (
        <div className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 space-y-4">
          {/* 1. HIGHLIGHTED PAYMENT METHOD */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-brand-500/20 dark:border-brand-500/30 shadow-lg shadow-orange-500/5 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-gradient-to-tr from-[#FF541E] to-[#FF7A00] text-white flex items-center justify-center shadow-sm">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-neutral-900 dark:text-slate-100">
                    Choose Payment Method
                  </h2>
                  <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                    Fast, encrypted &amp; instant order confirmation
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-300 text-[10px] font-black uppercase tracking-wide">
                <ShieldCheck className="h-3.5 w-3.5" />
                SSL Protected
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {/* Online Payment Option (Coming Soon Alert) */}
              <button
                type="button"
                onClick={() => {
                  setOnlinePaymentAlert(true);
                  setPaymentMethod('cod');
                  setPaymentError(null);
                }}
                className="w-full text-left rounded-2xl p-4 transition-all border-2 border-neutral-200 dark:border-slate-800 bg-neutral-50/80 dark:bg-slate-800/40 hover:border-orange-300 opacity-90"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 h-5 w-5 rounded-full border-2 border-neutral-300 dark:border-slate-600 flex items-center justify-center flex-shrink-0" />

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-neutral-900 dark:text-slate-100">
                          Pay Online (UPI / Cards)
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9px] font-black uppercase tracking-wider">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                        Online payment will be available soon — please pay via Cash on Delivery
                      </p>
                    </div>
                  </div>

                  <span className="h-10 w-10 rounded-2xl bg-neutral-200/70 dark:bg-slate-800 text-neutral-500 flex items-center justify-center flex-shrink-0">
                    <Zap className="h-5 w-5" />
                  </span>
                </div>
              </button>

              {onlinePaymentAlert && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 animate-pop">
                  <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black">Please pay via Cash on Delivery</p>
                    <p className="text-[11px] mt-0.5">
                      Online payment feature is coming soon. Cash on Delivery (COD) has been selected for your order.
                    </p>
                  </div>
                </div>
              )}

              {/* Cash on Delivery Option */}
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('cod');
                  setPaymentError(null);
                }}
                className={`w-full text-left rounded-2xl p-4 transition-all border-2 ${
                  paymentMethod === 'cod'
                    ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/25 shadow-md shadow-amber-500/10'
                    : 'border-neutral-200 dark:border-slate-800 bg-neutral-50/60 dark:bg-slate-800/40 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-5 w-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        paymentMethod === 'cod'
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : 'border-neutral-300 dark:border-slate-600'
                      }`}
                    >
                      {paymentMethod === 'cod' && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>

                    <div className="min-w-0">
                      <span className="text-sm font-black text-neutral-900 dark:text-slate-100 block">
                        Cash on Delivery (COD)
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">
                        Pay cash or scan UPI QR when your rider arrives
                      </span>
                    </div>
                  </div>

                  <span className="h-10 w-10 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
                    <Banknote className="h-5 w-5" />
                  </span>
                </div>
              </button>
            </div>

            {paymentError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}
          </section>

          {/* 2. OFFERS & PROMO CODES */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Tag className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
                  Offers &amp; Promo Codes
                </h2>
                <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                  Apply a coupon for instant savings
                </p>
              </div>
            </div>

            {coupon ? (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="font-black text-emerald-800 dark:text-emerald-300">
                    {coupon} applied (-₹{formatMoney(totals.couponDiscount)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-rose-600 font-bold hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Enter promo code (e.g. CRAVE50)"
                    className="flex-1 text-xs px-3.5 py-2.5 rounded-2xl border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 uppercase font-bold outline-none focus:ring-2 focus:ring-brand-500/30"
                  />
                  <button
                    type="button"
                    disabled={applyingCoupon || !couponCode.trim()}
                    onClick={() => handleApplyCoupon()}
                    className="px-5 py-2.5 rounded-2xl bg-neutral-900 dark:bg-brand-500 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {applyingCoupon ? '...' : 'Apply'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {['CRAVE50', 'WELCOME20'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleApplyCoupon(code)}
                      className="px-2.5 py-1 rounded-xl border border-dashed border-brand-300 dark:border-brand-700 bg-brand-50/60 dark:bg-brand-950/30 text-[11px] font-bold text-brand-700 dark:text-brand-300 hover:bg-brand-100 transition-colors"
                    >
                      Tap to apply {code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {couponError && <p className="text-[11px] text-rose-600 font-semibold">{couponError}</p>}
            {couponSuccess && <p className="text-[11px] text-emerald-600 font-semibold">{couponSuccess}</p>}
          </section>

          {/* 3. FULL DETAILS REVIEW: ADDRESS + ITEMS + PAYMENT SUMMARY */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
              Full Order Review
            </h2>

            {/* Address Summary */}
            {selectedAddress && (
              <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-slate-800/50 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-neutral-900 dark:text-slate-100 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-brand-500" />
                    Delivering to {selectedAddress.label || 'Home'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('address')}
                    className="text-[11px] font-bold text-brand-600 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <p className="text-neutral-600 dark:text-slate-300">
                  {[selectedAddress.houseFloor, selectedAddress.apartmentArea, selectedAddress.street, selectedAddress.city, selectedAddress.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <p className="text-[11px] text-neutral-400">
                  Slot: {slotLabels[selectedSlot]}
                  {deliveryNote ? ` • Note: ${deliveryNote}` : ''}
                </p>
              </div>
            )}

            {/* Order Items Summary */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-700 dark:text-slate-300">
                  Items ({totalQty})
                </span>
                <Link to="/cart" className="text-[11px] font-bold text-brand-600 hover:underline">
                  Edit Cart
                </Link>
              </div>

              {items.map((it) => {
                const unitPrice = it.product.discountPrice || it.product.price || 0;
                const lineTotal = unitPrice * (it.quantity || 1);
                return (
                  <div key={it.product._id} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={
                          it.product.images?.[0] ||
                          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'
                        }
                        alt={it.product.name}
                        className="h-10 w-10 rounded-xl object-cover flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-neutral-900 dark:text-slate-100 truncate">
                          {it.product.name}
                        </p>
                        <p className="text-[11px] text-neutral-400">Qty: {it.quantity}</p>
                      </div>
                    </div>
                    <span className="font-black text-neutral-900 dark:text-slate-100">
                      ₹{formatMoney(lineTotal)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Payment & Bill Breakdown */}
            <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Payment Mode</span>
                <span className="font-bold text-neutral-900 dark:text-slate-100">
                  {paymentMethod === 'razorpay' ? 'Razorpay (UPI / NetBanking)' : 'Cash on Delivery'}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Items Subtotal</span>
                <span className="font-semibold text-neutral-800 dark:text-slate-200">
                  ₹{formatMoney(totals.itemTotal)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Delivery Fee</span>
                <span className={`font-bold ${effectiveDeliveryFee === 0 ? 'text-emerald-600' : 'text-neutral-800 dark:text-slate-200'}`}>
                  {effectiveDeliveryFee === 0 ? 'FREE' : `₹${effectiveDeliveryFee}`}
                </span>
              </div>
              {handlingFee > 0 && (
                <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                  <span>Handling Fee (Min ₹100 Order)</span>
                  <span className="font-bold text-neutral-800 dark:text-slate-200">
                    ₹{formatMoney(handlingFee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Taxes &amp; Charges</span>
                <span className="font-semibold text-emerald-600">₹0</span>
              </div>
              {totals.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Offer Discount</span>
                  <span>-₹{formatMoney(totals.couponDiscount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-sm font-black text-neutral-900 dark:text-slate-100">Total Payable</span>
                <span className="text-lg font-black text-neutral-900 dark:text-slate-100">
                  ₹{formatMoney(effectiveGrandTotal)}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-neutral-200/80 dark:border-slate-800 px-4 py-3 safe-bottom">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              {checkoutStep === 'address'
                ? 'Step 2 of 3'
                : paymentMethod === 'razorpay'
                ? 'Razorpay Online'
                : 'Cash on Delivery'}
            </span>
            <span className="text-lg font-black text-neutral-900 dark:text-slate-100">
              ₹{formatMoney(effectiveGrandTotal)}
            </span>
          </div>

          {checkoutStep === 'address' ? (
            <button
              type="button"
              disabled={!selectedAddressId || (deliveryRadiusInfo && !deliveryRadiusInfo.deliverable)}
              onClick={() => setCheckoutStep('payment')}
              className="flex-1 max-w-xs py-3.5 px-6 rounded-full bg-gradient-to-r from-[#FF541E] via-[#FF6B35] to-[#FF7A00] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-orange-500/25 disabled:opacity-50 transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={isSubmitting || isRazorpayLoading || (deliveryRadiusInfo && !deliveryRadiusInfo.deliverable)}
              className="flex-1 max-w-xs py-3.5 px-6 rounded-full bg-gradient-to-r from-[#FF541E] via-[#FF6B35] to-[#FF7A00] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-orange-500/25 disabled:opacity-50 transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {isSubmitting || isRazorpayLoading ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>
                    {paymentMethod === 'cod'
                      ? 'Place COD Order'
                      : `Pay ₹${formatMoney(effectiveGrandTotal)}`}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <LocationPickerModal
        isOpen={showAddAddressModal}
        onClose={() => {
          setShowAddAddressModal(false);
          setEditingAddressData(null);
        }}
        onSaveAddress={handleAddNewAddressSubmit}
        userPhone={user?.phone || ''}
        userName={user?.name || ''}
        initialAddress={editingAddressData}
      />
    </div>
  );
}
