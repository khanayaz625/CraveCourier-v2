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
  Minus,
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
  X,
} from 'lucide-react';

export default function CheckoutPage() {
  const { items, totals, clearCart, updateQuantity } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Address state
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [editingAddress, setEditingAddress] = useState(false);
  const [editingAddressData, setEditingAddressData] = useState(null);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);
  const [deliveryRadiusInfo, setDeliveryRadiusInfo] = useState(null);

  // Delivery slot state
  const [selectedSlot, setSelectedSlot] = useState('express');
  const [deliveryNote, setDeliveryNote] = useState('');

  // Payment method state ('razorpay' | 'cod')
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);

  // Payment Error & Loading State
  const [isRazorpayLoading, setIsRazorpayLoading] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  const checkRadius = async (coords) => {
    const validCoords =
      Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)
        ? coords
        : [78.8228, 25.5746];
    try {
      const res = await api.post('/users/check-delivery-radius', { coordinates: validCoords });
      setDeliveryRadiusInfo(res.data);
    } catch {
      setDeliveryRadiusInfo({ deliverable: true, distanceKm: 0.8, deliveryFee: 0, estimatedMinutes: 20 });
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
    setEditingAddress(false);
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
      setEditingAddress(false);
    } catch (err) {
      setPaymentError(err.message || 'Failed to save address');
    }
  };

  const handlePlaceCodOrder = async () => {
    if (!selectedAddressId) {
      setEditingAddress(true);
      setPaymentError('Please select or add a delivery address first.');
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
      setEditingAddress(true);
      setPaymentError('Please select or add a delivery address first.');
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
      handlePayWithRazorpay();
    } else if (paymentMethod === 'cod') {
      handlePlaceCodOrder();
    }
  };

  const effectiveDeliveryFee = deliveryRadiusInfo
    ? deliveryRadiusInfo.distanceKm <= 1.0
      ? 0
      : 20
    : totals.deliveryFee;

  const effectiveGrandTotal = Math.max(
    0,
    Math.round((totals.itemTotal + effectiveDeliveryFee - (totals.couponDiscount || 0)) * 100) / 100
  );

  const formatMoney = (val) => {
    const num = Number(val || 0);
    return num % 1 === 0 ? num : num.toFixed(2);
  };

  const selectedAddress = addresses.find((a) => a._id === selectedAddressId);
  const totalQty = items.reduce((sum, it) => sum + (it.quantity || 1), 0);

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
      {/* Sticky Modern Header */}
      <div className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-neutral-200/70 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="h-9 w-9 rounded-full bg-neutral-100 dark:bg-slate-800 border border-neutral-200/70 dark:border-slate-700 flex items-center justify-center text-neutral-700 dark:text-slate-200 hover:bg-neutral-200 dark:hover:bg-slate-700 transition-colors"
            aria-label="Back to cart"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="text-center">
            <h1 className="text-sm sm:text-base font-black text-neutral-900 dark:text-slate-100 tracking-tight">
              Checkout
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
      </div>

      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 space-y-4">
        {/* 1. HIGHLIGHTED PAYMENT METHOD CARD (PRIMARY FOCUS) */}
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
            {/* Razorpay Featured Option */}
            <button
              type="button"
              onClick={() => {
                setPaymentMethod('razorpay');
                setPaymentError(null);
              }}
              className={`w-full text-left rounded-2xl p-4 transition-all border-2 relative overflow-hidden ${
                paymentMethod === 'razorpay'
                  ? 'border-brand-500 bg-gradient-to-br from-orange-50/90 via-white to-amber-50/60 dark:from-brand-950/40 dark:via-slate-900 dark:to-slate-900 shadow-md shadow-brand-500/15'
                  : 'border-neutral-200 dark:border-slate-800 bg-neutral-50/60 dark:bg-slate-800/40 hover:border-brand-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                      paymentMethod === 'razorpay'
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-neutral-300 dark:border-slate-600'
                    }`}
                  >
                    {paymentMethod === 'razorpay' && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-neutral-900 dark:text-slate-100">
                        Pay Online via Razorpay
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white text-[9px] font-black uppercase tracking-wider">
                        <Sparkles className="h-2.5 w-2.5" />
                        Recommended
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                      Instant confirmation with zero extra fees
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {['UPI', 'GPay', 'PhonePe', 'Paytm', 'NetBanking'].map((badge) => (
                        <span
                          key={badge}
                          className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-neutral-200/80 dark:border-slate-700 text-[10px] font-bold text-neutral-700 dark:text-slate-300"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <span className="h-10 w-10 rounded-2xl bg-brand-100/80 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
                  <Zap className="h-5 w-5" />
                </span>
              </div>
            </button>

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

        {/* 2. DELIVERY ADDRESS CARD */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-500 flex items-center justify-center">
                <MapPin className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
                Delivery Address
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setEditingAddress(!editingAddress)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300 hover:text-brand-600 transition-colors"
            >
              <Pencil className="h-3 w-3" />
              <span>{editingAddress ? 'Close' : 'Change'}</span>
            </button>
          </div>

          {selectedAddress ? (
            <div className="rounded-2xl bg-neutral-50 dark:bg-slate-800/50 p-3.5 text-xs text-neutral-600 dark:text-slate-300 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 text-[10px] font-black uppercase">
                  {selectedAddress.label || 'Home'}
                </span>
                {selectedAddress.recipientName && (
                  <span className="font-bold text-neutral-900 dark:text-slate-100">
                    {selectedAddress.recipientName}
                  </span>
                )}
              </div>
              <p className="font-semibold text-neutral-800 dark:text-slate-200 leading-relaxed">
                {[selectedAddress.houseFloor, selectedAddress.apartmentArea, selectedAddress.street]
                  .filter(Boolean)
                  .join(', ')}
                {selectedAddress.city ? `, ${selectedAddress.city}` : ''}
                {selectedAddress.pincode ? ` - ${selectedAddress.pincode}` : ''}
              </p>
              {selectedAddress.phone && (
                <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                  Phone: {selectedAddress.phone}
                </p>
              )}
              {deliveryRadiusInfo && (
                <p
                  className={`pt-0.5 text-[11px] font-bold ${
                    deliveryRadiusInfo.deliverable
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {deliveryRadiusInfo.deliverable
                    ? `• ${deliveryRadiusInfo.distanceKm} km away (${
                        deliveryRadiusInfo.distanceKm <= 1 ? 'Free Delivery' : '₹20 Delivery'
                      })`
                    : `• Outside 20km delivery zone (${deliveryRadiusInfo.distanceKm} km)`}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingAddressData(null);
                setShowAddAddressModal(true);
              }}
              className="w-full py-3 rounded-2xl border border-dashed border-brand-300 dark:border-brand-800 text-xs font-bold text-brand-600 dark:text-brand-400 flex items-center justify-center gap-1.5 hover:bg-brand-50/50 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Delivery Address</span>
            </button>
          )}

          {editingAddress && (
            <div className="pt-1 space-y-2">
              {addresses.map((addr) => {
                const isSelected = addr._id === selectedAddressId;
                return (
                  <div
                    key={addr._id}
                    className={`w-full p-3 rounded-2xl border text-xs transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                        : 'border-neutral-200 dark:border-slate-700 hover:bg-neutral-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectAddress(addr)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="font-bold text-neutral-900 dark:text-slate-100 block">
                        {addr.label} &bull; {[addr.houseFloor, addr.apartmentArea, addr.street].filter(Boolean).join(', ')}
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-slate-400 truncate block">
                        {addr.city}, {addr.pincode}
                      </span>
                    </button>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddressData(addr);
                          setShowAddAddressModal(true);
                        }}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-brand-500"
                        title="Update this address"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {isSelected && <CheckCircle2 className="h-4 w-4 text-brand-500" />}
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setEditingAddressData(null);
                  setShowAddAddressModal(true);
                }}
                className="w-full py-2.5 rounded-2xl bg-neutral-100 dark:bg-slate-800 text-xs font-bold text-brand-600 dark:text-brand-400 flex items-center justify-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add New Address</span>
              </button>
            </div>
          )}
        </section>

        {/* 3. DELIVERY SPEED & RIDER NOTE */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
              Delivery Speed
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

        {/* 4. ITEMS & BILL SUMMARY CARD */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-soft p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-black text-neutral-900 dark:text-slate-100">
            Order Items ({totalQty})
          </h2>

          <div className="space-y-3">
            {items.map((it) => {
              const unitPrice = it.product.discountPrice || it.product.price || 0;
              const lineTotal = unitPrice * (it.quantity || 1);
              return (
                <div key={it.product._id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={
                        it.product.images?.[0] ||
                        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'
                      }
                      alt={it.product.name}
                      className="h-12 w-12 rounded-2xl object-cover bg-neutral-100 dark:bg-slate-800 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-slate-100 truncate">
                        {it.product.name}
                      </h3>
                      <div className="inline-flex items-center border border-neutral-200 dark:border-slate-700 rounded-lg bg-neutral-50 dark:bg-slate-800/60 mt-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(it.product._id, Math.max(0, it.quantity - 1))}
                          className="px-1.5 py-0.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2 text-[11px] font-bold text-neutral-900 dark:text-slate-100">
                          {it.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(it.product._id, it.quantity + 1)}
                          className="px-1.5 py-0.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <span className="text-sm font-black text-neutral-900 dark:text-slate-100 whitespace-nowrap">
                    ₹{formatMoney(lineTotal)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-neutral-500 dark:text-slate-400">
              <span>Items Subtotal</span>
              <span className="font-semibold text-neutral-800 dark:text-slate-200">
                ₹{formatMoney(totals.itemTotal)}
              </span>
            </div>
            <div className="flex justify-between text-neutral-500 dark:text-slate-400">
              <span>Delivery Fee</span>
              <span
                className={`font-bold ${
                  effectiveDeliveryFee === 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-neutral-800 dark:text-slate-200'
                }`}
              >
                {effectiveDeliveryFee === 0 ? 'FREE' : `₹${effectiveDeliveryFee}`}
              </span>
            </div>
            {totals.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                <span>Coupon Discount</span>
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

      {/* Fixed Modern Bottom Pay Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-neutral-200/80 dark:border-slate-800 px-4 py-3 safe-bottom">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              {paymentMethod === 'razorpay' ? 'Razorpay Online' : 'Cash on Delivery'}
            </span>
            <span className="text-lg font-black text-neutral-900 dark:text-slate-100">
              ₹{formatMoney(effectiveGrandTotal)}
            </span>
          </div>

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
                    ? `Place COD Order`
                    : `Pay ₹${formatMoney(effectiveGrandTotal)}`}
                </span>
              </>
            )}
          </button>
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
