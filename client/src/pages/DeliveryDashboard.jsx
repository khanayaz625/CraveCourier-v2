import { useState, useEffect, useRef } from 'react';
import {
  Bike,
  DollarSign,
  Award,
  MapPin,
  Power,
  CheckCircle2,
  PackageCheck,
  Clock,
  Navigation,
  Phone,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
  Check,
  Sparkles,
  Car,
  FileText,
  Upload,
  ChevronRight,
  TrendingUp,
  Truck,
} from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { getSocket, emitRiderLocation } from '../services/socket';
import { playDeliveryAlertSound } from '../services/soundEffects';

export default function DeliveryDashboard() {
  const { user } = useAuthStore();

  const [activeTab, setActiveTab] = useState('dispatch'); // 'dispatch' | 'earnings' | 'kyc'
  const [profile, setProfile] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [availableOrders, setAvailableOrders] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [loading, setLoading] = useState(true);

  // Incoming Order Modal with 30-Second Countdown
  const [incomingRequest, setIncomingRequest] = useState(null);
  const [countdown, setCountdown] = useState(30);
  const countdownTimerRef = useRef(null);

  // OTP Verification Modal
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState(null);
  const [isSubmittingOtp, setIsSubmittingOtp] = useState(false);
  const [deliverySuccessCelebration, setDeliverySuccessCelebration] = useState(false);

  // Earnings data
  const [earningsData, setEarningsData] = useState(null);

  // Vehicle & KYC form
  const [kycForm, setKycForm] = useState({
    vehicleType: 'scooter',
    model: 'Vespa Elettrica 2024',
    plateNumber: 'CRV-8941',
    licenseNumber: 'IL-DL-9842104',
  });
  const [kycSavedSuccess, setKycSavedSuccess] = useState(false);

  // GPS Telemetry State (Chirgaon Hub default [lng, lat])
  const [currentGps, setCurrentGps] = useState([78.8228, 25.5746]); // [lng, lat]
  const [gpsSource, setGpsSource] = useState('hub'); // 'device' | 'hub'
  const [showEmbeddedMap, setShowEmbeddedMap] = useState(true);
  const currentGpsRef = useRef([78.8228, 25.5746]);

  const haversineKm = (c1, c2) => {
    const [lon1, lat1] = c1;
    const [lon2, lat2] = c2;
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
  };

  const getCustomerDest = (order) => {
    const coords = order?.deliveryAddress?.coordinates?.coordinates;
    const hasCoords =
      Array.isArray(coords) &&
      coords.length === 2 &&
      Number.isFinite(Number(coords[0])) &&
      Number.isFinite(Number(coords[1])) &&
      (Number(coords[0]) !== 0 || Number(coords[1]) !== 0);

    if (hasCoords) {
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      return {
        hasCoords: true,
        coords: [lng, lat],
        destParam: `${lat},${lng}`,
      };
    }
    const textAddr = [
      order?.deliveryAddress?.street,
      order?.deliveryAddress?.landmark,
      order?.deliveryAddress?.city,
      order?.deliveryAddress?.state,
      order?.deliveryAddress?.pincode,
    ]
      .filter(Boolean)
      .join(', ');
    return {
      hasCoords: false,
      coords: null,
      destParam: encodeURIComponent(textAddr || 'Chirgaon, Jhansi, Uttar Pradesh'),
    };
  };

  // 1. Fetch Profile & Active Order
  useEffect(() => {
    fetchPartnerData();
  }, []);

  const fetchPartnerData = async () => {
    setLoading(true);
    try {
      const [profRes, earnRes, queueRes] = await Promise.all([
        api.get('/delivery/profile'),
        api.get('/delivery/earnings'),
        api.get('/delivery/available-orders'),
      ]);

      const prof = profRes.data?.profile;
      setProfile(prof);
      setActiveOrder(profRes.data?.activeOrder || null);
      setIsOnline(Boolean(prof?.isOnline));

      if (prof?.vehicle) {
        setKycForm({
          vehicleType: prof.vehicle.type || 'scooter',
          model: prof.vehicle.model || 'Vespa Elettrica 2024',
          plateNumber: prof.vehicle.plateNumber || 'CRV-8941',
          licenseNumber: prof.documents?.licenseNumber || 'IL-DL-9842104',
        });
      }

      setEarningsData(earnRes.data);
      setAvailableOrders(queueRes.data || []);
    } catch (err) {
      console.error('Failed to load partner data:', err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Real-Time Socket Connection & Incoming Order Alert Listener
  useEffect(() => {
    const socket = getSocket();

    // Listen for incoming order dispatch with 30s timer or manual assignment
    const handleIncomingDispatch = (data) => {
      console.log('[SOCKET] Incoming order dispatch request received:', data);
      setIncomingRequest(data);
      setCountdown(data.countdownSeconds || 30);
      playDeliveryAlertSound();
    };

    // Listen for queue updates (new order ready for pickup)
    const handleReadyPickup = () => {
      console.log('[SOCKET] Order ready for pickup notification received');
      playDeliveryAlertSound();
      api.get('/delivery/available-orders').then((res) => {
        setAvailableOrders(res.data || []);
      });
    };

    socket.on('order:incoming_request', handleIncomingDispatch);
    socket.on('order:ready_for_pickup', handleReadyPickup);
    socket.on('order:assigned', handleIncomingDispatch);
    socket.on('delivery:assigned', handleIncomingDispatch);

    return () => {
      socket.off('order:incoming_request', handleIncomingDispatch);
      socket.off('order:ready_for_pickup', handleReadyPickup);
      socket.off('order:assigned', handleIncomingDispatch);
      socket.off('delivery:assigned', handleIncomingDispatch);
    };
  }, []);

  // 3. Countdown Timer for Incoming Request (30s)
  useEffect(() => {
    if (incomingRequest) {
      countdownTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            handleDeclineOrder(incomingRequest.orderId);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      };
    }
  }, [incomingRequest]);

  // 4. Live Device GPS Watcher & Periodic Telemetry Broadcast (Every 10 Seconds)
  useEffect(() => {
    if (!isOnline) return;

    let watchId = null;
    const broadcastCoords = (coords, speedKmh = 0, headingDeg = 0) => {
      currentGpsRef.current = coords;
      setCurrentGps(coords);

      if (activeOrder?._id) {
        emitRiderLocation({
          orderId: activeOrder._id,
          coordinates: coords,
          heading: headingDeg,
          speed: speedKmh,
        });
      }

      api
        .patch('/delivery/location', {
          coordinates: coords,
          heading: headingDeg,
          speed: speedKmh,
        })
        .catch(() => {});
    };

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const nextCoords = [
            Number(pos.coords.longitude.toFixed(6)),
            Number(pos.coords.latitude.toFixed(6)),
          ];
          const speedKmh = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 22;
          const headingDeg = Number.isFinite(pos.coords.heading) ? Math.round(pos.coords.heading) : 0;
          setGpsSource('device');
          broadcastCoords(nextCoords, speedKmh, headingDeg);
        },
        () => {
          setGpsSource('hub');
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    }

    const gpsInterval = setInterval(() => {
      broadcastCoords(currentGpsRef.current, 24, 0);
    }, 10000);

    return () => {
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      clearInterval(gpsInterval);
    };
  }, [isOnline, activeOrder?._id]);

  // Toggle Online/Offline Duty Status
  const handleToggleOnline = async () => {
    const nextStatus = !isOnline;
    setIsOnline(nextStatus);
    try {
      const res = await api.patch('/delivery/status', { isOnline: nextStatus });
      setProfile(res.data);
    } catch (err) {
      alert(err.message || 'Failed to update duty status');
      setIsOnline(!nextStatus);
    }
  };

  // Accept Order Action
  const handleAcceptOrder = async (orderId) => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    setIncomingRequest(null);

    try {
      const res = await api.post(`/delivery/orders/${orderId}/accept`);
      setActiveOrder(res.data.order);
      setProfile(res.data.profile);
      setAvailableOrders((prev) => prev.filter((o) => o._id !== orderId));
    } catch (err) {
      alert(err.message || 'Could not accept order');
    }
  };

  // Decline Order Action
  const handleDeclineOrder = async (orderId) => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    setIncomingRequest(null);
    try {
      await api.post(`/delivery/orders/${orderId}/reject`);
    } catch {}
  };

  // Mark Picked Up
  const handlePickupOrder = async () => {
    try {
      const res = await api.patch(`/delivery/orders/${activeOrder._id}/pickup`);
      setActiveOrder(res.data);
    } catch (err) {
      alert(err.message || 'Failed to update order to picked up');
    }
  };

  // Mark Out for Delivery
  const handleStartOutForDelivery = async () => {
    try {
      const res = await api.patch(`/delivery/orders/${activeOrder._id}/out-for-delivery`);
      setActiveOrder(res.data);
    } catch (err) {
      alert(err.message || 'Failed to update order to out for delivery');
    }
  };

  // Complete Delivery with OTP Verification
  const handleVerifyOtpAndComplete = async (e) => {
    e.preventDefault();
    setIsSubmittingOtp(true);
    setOtpError(null);

    try {
      const res = await api.post(`/delivery/orders/${activeOrder._id}/complete`, {
        otp: otpInput.trim(),
      });

      setProfile(res.data.profile);
      setActiveOrder(null);
      setShowOtpModal(false);
      setOtpInput('');
      setDeliverySuccessCelebration(true);

      // Refresh earnings
      const earnRes = await api.get('/delivery/earnings');
      setEarningsData(earnRes.data);

      setTimeout(() => {
        setDeliverySuccessCelebration(false);
      }, 4000);
    } catch (err) {
      setOtpError(err.message || 'Invalid delivery OTP code');
    } finally {
      setIsSubmittingOtp(false);
    }
  };

  // Save KYC Form
  const handleSaveKyc = async (e) => {
    e.preventDefault();
    try {
      const res = await api.patch('/delivery/kyc', kycForm);
      setProfile(res.data);
      setKycSavedSuccess(true);
      setTimeout(() => setKycSavedSuccess(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to save vehicle details');
    }
  };

  // Simulate Triggering an Incoming Auto-Dispatch Request (Testing helper)
  const handleSimulateIncomingOrder = () => {
    setIncomingRequest({
      orderId: activeOrder?._id || 'mock_order_9824',
      orderNumber: `CRV-${Date.now().toString().slice(-6)}`,
      itemCount: 3,
      estimatedPayout: 50,
      pickup: {
        name: 'Pizza 65 & Crave Hub - Chirgaon',
        address: 'Imli Ke Pass, Main Road, Chirgaon, Jhansi, UP',
      },
      drop: {
        address: 'Near Bus Stand, Chirgaon, UP',
      },
      countdownSeconds: 30,
    });
    setCountdown(30);
  };

  return (
    <div className="min-h-[calc(100vh-60px)] bg-neutral-50 dark:bg-slate-950 text-neutral-900 dark:text-slate-100 pb-24 md:pb-12">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 space-y-4">
        {/* Modern Hero Partner Header + Duty Switch */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 dark:from-slate-900 dark:to-slate-950 p-5 sm:p-6 text-white shadow-xl border border-slate-800">
          <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-brand-500/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-emerald-500/15 blur-2xl" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative">
                <img
                  src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                  alt={user?.name}
                  className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white/20 shadow-md"
                />
                <span
                  className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-slate-900 ${
                    isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                    {user?.name || 'Delivery Partner'}
                  </h1>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white shadow-xs">
                    <Bike className="h-3 w-3" />
                    <span>Courier</span>
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-400 fill-current" />
                  <span>4.9 Rating</span>
                  <span className="text-slate-500">&bull;</span>
                  <span className="text-slate-300">{profile?.vehicle?.model || 'Crave Rider'}</span>
                </p>
              </div>
            </div>

            <button
              onClick={handleToggleOnline}
              className={`w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-full font-bold text-xs sm:text-sm shadow-lg transition-all active:scale-[0.98] ${
                isOnline
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
              }`}
            >
              <Power className="h-4 w-4" />
              <span>{isOnline ? 'On Duty • Online' : 'Off Duty • Go Online'}</span>
            </button>
          </div>

          {/* Compact Live GPS Telemetry Pill Strip */}
          <div className="relative z-10 mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="font-bold text-slate-200">Live GPS</span>
              <span className="font-mono text-slate-400">
                [{currentGps[0]}, {currentGps[1]}]
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 font-medium">
              <span className={`h-1.5 w-1.5 rounded-full ${gpsSource === 'device' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {gpsSource === 'device' ? 'Device GPS • Syncing 10s' : 'Hub Fallback • Enable Location'}
            </span>
          </div>
        </div>

        {/* Delivery Success Celebration Banner */}
        {deliverySuccessCelebration && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-3xl p-4 sm:p-5 shadow-lg shadow-emerald-500/20 flex items-center justify-between gap-4 animate-slide-in">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-white text-emerald-600 flex items-center justify-center font-black shadow-xs">
                <Check className="h-5 w-5 stroke-[3]" />
              </div>
              <div>
                <h4 className="font-black text-sm">Delivery Completed &amp; Verified!</h4>
                <p className="text-xs text-emerald-50">
                  Customer PIN verified. <strong>+₹40 payout</strong> added to today's earnings.
                </p>
              </div>
            </div>
            <span className="font-mono font-black text-base bg-white/20 backdrop-blur-xs px-3 py-1.5 rounded-xl">
              +₹40
            </span>
          </div>
        )}

        {/* Modern Pill Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-neutral-200/80 dark:border-slate-800 shadow-soft">
          {[
            { id: 'dispatch', label: 'Dispatch', icon: Bike },
            { id: 'earnings', label: 'Earnings', icon: DollarSign },
            { id: 'kyc', label: 'Vehicle & KYC', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-2 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white shadow-md shadow-orange-500/20'
                    : 'text-neutral-600 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ======================================================== */}
        {/* TAB 1: ACTIVE DELIVERY & DISPATCH QUEUE                  */}
        {/* ======================================================== */}
        {activeTab === 'dispatch' && (
          <div className="space-y-4">
            {activeOrder ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border-2 border-brand-500/80 shadow-lg shadow-orange-500/5 space-y-5 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-neutral-100 dark:border-slate-800">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] uppercase font-black text-brand-600 dark:text-brand-400 tracking-wider bg-brand-50 dark:bg-brand-950/60 px-2.5 py-1 rounded-full">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-ping" />
                      Active Delivery
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-neutral-900 dark:text-slate-100 mt-1.5">
                      Order #{activeOrder.orderNumber}
                    </h3>
                  </div>

                  <div className="text-right bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 rounded-2xl border border-emerald-200/70 dark:border-emerald-900">
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block uppercase font-bold">
                      Trip Payout
                    </span>
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400">+₹40</span>
                  </div>
                </div>

                {/* Visual Trip Progress Stepper */}
                <div className="bg-neutral-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-neutral-200/70 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block mb-2.5">
                    Trip Progress
                  </span>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span
                      className={`flex items-center gap-1.5 ${
                        activeOrder.status === 'ready' ? 'text-brand-600 dark:text-brand-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Store Ready</span>
                    </span>
                    <div className="flex-1 h-0.5 bg-neutral-200 dark:bg-slate-700 mx-2" />
                    <span
                      className={`flex items-center gap-1.5 ${
                        activeOrder.status === 'picked_up'
                          ? 'text-brand-600 dark:text-brand-400'
                          : activeOrder.status === 'out_for_delivery' || activeOrder.status === 'delivered'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-neutral-400 dark:text-slate-500'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Picked Up</span>
                    </span>
                    <div className="flex-1 h-0.5 bg-neutral-200 dark:bg-slate-700 mx-2" />
                    <span
                      className={`flex items-center gap-1.5 ${
                        activeOrder.status === 'out_for_delivery'
                          ? 'text-brand-600 dark:text-brand-400 animate-pulse'
                          : activeOrder.status === 'delivered'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-neutral-400 dark:text-slate-500'
                      }`}
                    >
                      <Truck className="h-4 w-4" />
                      <span>En Route</span>
                    </span>
                  </div>
                </div>

                {/* 2-Step Addresses: Pickup & Customer Drop-off */}
                {(() => {
                  const customerDest = getCustomerDest(activeOrder);
                  const distanceToCustomer = customerDest.coords
                    ? haversineKm(currentGps, customerDest.coords)
                    : null;
                  const googleMapsCustomerUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentGps[1]},${currentGps[0]}&destination=${customerDest.destParam}&travelmode=driving`;
                  const googleMapsEmbedUrl = `https://maps.google.com/maps?saddr=${currentGps[1]},${currentGps[0]}&daddr=${customerDest.destParam}&z=15&output=embed`;
                  const customerPhone = activeOrder.deliveryAddress?.phone || activeOrder.customer?.phone;

                  return (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {/* Pickup Card */}
                        <div className="bg-neutral-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-neutral-200/80 dark:border-slate-700 space-y-2 text-xs">
                          <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-1.5 text-brand-600 dark:text-brand-400">
                              <MapPin className="h-4 w-4" />
                              <span>PICKUP HUB</span>
                            </span>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&origin=${currentGps[1]},${currentGps[0]}&destination=25.5746,78.8228&travelmode=driving`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-300 font-bold text-[11px]"
                            >
                              <Navigation className="h-3 w-3" />
                              <span>Maps</span>
                            </a>
                          </div>
                          <p className="font-bold text-neutral-900 dark:text-slate-100 text-sm">
                            Pizza 65 &amp; Crave Hub - Chirgaon
                          </p>
                          <p className="text-neutral-500 dark:text-slate-400">
                            Imli Ke Pass, Main Road, Chirgaon, Jhansi, UP (284301)
                          </p>
                        </div>

                        {/* Drop-off Card */}
                        <div className="bg-emerald-50/60 dark:bg-emerald-950/25 rounded-2xl p-4 border border-emerald-200 dark:border-emerald-900/60 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                              <MapPin className="h-4 w-4" />
                              <span>DROP-OFF</span>
                              {distanceToCustomer !== null && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px]">
                                  {distanceToCustomer} km
                                </span>
                              )}
                            </span>
                            {customerPhone && (
                              <a
                                href={`tel:${customerPhone}`}
                                className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold text-[11px] flex items-center gap-1"
                              >
                                <Phone className="h-3 w-3" />
                                <span>Call</span>
                              </a>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-neutral-900 dark:text-slate-100 text-sm">
                              {activeOrder.deliveryAddress?.street}
                            </p>
                            <p className="text-neutral-600 dark:text-slate-300">
                              {activeOrder.deliveryAddress?.city}, {activeOrder.deliveryAddress?.state} -{' '}
                              {activeOrder.deliveryAddress?.pincode}
                            </p>
                            {activeOrder.deliveryAddress?.landmark && (
                              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold mt-0.5">
                                Landmark: {activeOrder.deliveryAddress.landmark}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <a
                              href={googleMapsCustomerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                            >
                              <Navigation className="h-3.5 w-3.5" />
                              <span>Navigate</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setShowEmbeddedMap((v) => !v)}
                              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 text-emerald-800 dark:text-emerald-300 font-bold text-[11px]"
                            >
                              {showEmbeddedMap ? 'Hide Map' : 'Show Map'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {showEmbeddedMap && (
                        <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-slate-800 bg-neutral-100 dark:bg-slate-900 shadow-inner">
                          <div className="px-3.5 py-2 bg-slate-900 text-white text-[11px] font-bold flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Navigation className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Live Route to Customer</span>
                            </span>
                            <a
                              href={googleMapsCustomerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-300 hover:text-emerald-200 underline flex items-center gap-1"
                            >
                              <span>Open Maps</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                          <iframe
                            title="Google Maps Route to Customer"
                            src={googleMapsEmbedUrl}
                            className="w-full h-56 border-0"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Order Items Checklist */}
                <div className="bg-neutral-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-neutral-200/80 dark:border-slate-700 text-xs space-y-2">
                  <span className="font-bold text-neutral-600 dark:text-slate-300 block uppercase tracking-wider text-[10px]">
                    Package Items ({activeOrder.items?.length})
                  </span>
                  <div className="space-y-1.5 divide-y divide-neutral-200/60 dark:divide-slate-700">
                    {activeOrder.items?.map((it, idx) => (
                      <div key={idx} className="pt-1.5 flex items-center justify-between">
                        <span className="font-semibold text-neutral-800 dark:text-slate-200">
                          {it.quantity}x {it.name} ({it.unit})
                        </span>
                        <span className="text-[11px] text-neutral-500 dark:text-slate-400 font-mono">
                          ₹{it.subtotal % 1 === 0 ? it.subtotal : it.subtotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <div className="pt-1">
                  {activeOrder.status === 'ready' && (
                    <button
                      onClick={handlePickupOrder}
                      className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white font-bold text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                    >
                      <PackageCheck className="h-4 w-4" />
                      <span>Confirm Picked Up from Store</span>
                    </button>
                  )}

                  {activeOrder.status === 'picked_up' && (
                    <button
                      onClick={handleStartOutForDelivery}
                      className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                    >
                      <Truck className="h-4 w-4" />
                      <span>Start Delivery (Out for Delivery)</span>
                    </button>
                  )}

                  {activeOrder.status === 'out_for_delivery' && (
                    <button
                      onClick={() => setShowOtpModal(true)}
                      className="w-full py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Complete Delivery (Enter Customer PIN)</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Idle Dispatch Queue */
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-neutral-200/80 dark:border-slate-800 shadow-soft space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-black text-sm text-neutral-900 dark:text-slate-100">
                    <span className="h-8 w-8 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-500 flex items-center justify-center">
                      <Clock className="h-4 w-4" />
                    </span>
                    <span>Available Delivery Orders</span>
                  </div>
                  <button
                    onClick={handleSimulateIncomingOrder}
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100 flex items-center gap-1 transition-colors"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Test Dispatch Alert</span>
                  </button>
                </div>

                {availableOrders.length === 0 ? (
                  <div className="p-10 text-center bg-neutral-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-neutral-200 dark:border-slate-700 space-y-2.5">
                    <div className="h-12 w-12 rounded-2xl bg-white dark:bg-slate-800 shadow-xs flex items-center justify-center mx-auto text-brand-500">
                      <Bike className="h-6 w-6 animate-bounce" />
                    </div>
                    <p className="text-xs font-black text-neutral-800 dark:text-slate-200">
                      Looking for nearby deliveries...
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-slate-400 max-w-sm mx-auto">
                      You are online. When orders are marked ready for pickup, live dispatch alerts will appear here with a 30-second accept timer.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {availableOrders.map((ord) => (
                      <div
                        key={ord._id}
                        className="p-4 rounded-2xl border border-neutral-200 dark:border-slate-800 hover:border-brand-400 bg-neutral-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs transition-all"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-neutral-900 dark:text-slate-100">
                              #{ord.orderNumber}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                              +₹40 Payout
                            </span>
                          </div>
                          <p className="text-neutral-500 dark:text-slate-400">
                            {ord.items?.length} items &bull; Drop: {ord.deliveryAddress?.street},{' '}
                            {ord.deliveryAddress?.city}
                          </p>
                        </div>

                        <button
                          onClick={() => handleAcceptOrder(ord._id)}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white font-bold text-xs shadow-md shadow-orange-500/20"
                        >
                          Accept Delivery
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: EARNINGS & TRIP HISTORY                          */}
        {/* ======================================================== */}
        {activeTab === 'earnings' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Today's Payout
                </span>
                <span className="text-2xl font-black text-neutral-900 dark:text-slate-100">
                  ₹{profile?.earnings?.today % 1 === 0 ? profile?.earnings?.today : profile?.earnings?.today?.toFixed(2) || '0'}
                </span>
                <span className="block text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">
                  +{profile?.earnings?.deliveriesCompleted || 0} completed
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Weekly Earnings
                </span>
                <span className="text-2xl font-black text-neutral-900 dark:text-slate-100">
                  ₹{profile?.earnings?.thisWeek % 1 === 0 ? profile?.earnings?.thisWeek : profile?.earnings?.thisWeek?.toFixed(2) || '0'}
                </span>
                <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-semibold mt-1">
                  Mon &ndash; Sun
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Total Lifetime
                </span>
                <span className="text-2xl font-black text-neutral-900 dark:text-slate-100">
                  ₹{profile?.earnings?.total % 1 === 0 ? profile?.earnings?.total : profile?.earnings?.total?.toFixed(2) || '0'}
                </span>
                <span className="block text-[11px] text-brand-600 dark:text-brand-400 font-bold mt-1">
                  Verified partner
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-neutral-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Rating
                </span>
                <span className="text-2xl font-black text-neutral-900 dark:text-slate-100">4.9 ★</span>
                <span className="block text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-1">
                  Top tier courier
                </span>
              </div>
            </div>

            {/* Weekly Daily Bar Chart */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-neutral-200/80 dark:border-slate-800 shadow-soft space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-neutral-800 dark:text-slate-200 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-brand-500" />
                <span>Weekly Daily Breakdown</span>
              </h3>

              <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
                {earningsData?.weeklyBreakdown?.map((day, idx) => {
                  const maxVal = 80;
                  const heightPercent = Math.min(100, Math.round((day.earnings / maxVal) * 100));
                  return (
                    <div key={idx} className="flex flex-col items-center h-full justify-end space-y-2">
                      <span className="text-[10px] font-mono font-bold text-neutral-600 dark:text-slate-300">
                        ₹{day.earnings.toFixed(0)}
                      </span>
                      <div className="w-full max-w-[32px] bg-neutral-100 dark:bg-slate-800 rounded-xl overflow-hidden h-28 flex items-end">
                        <div
                          className="w-full bg-gradient-to-t from-[#FF541E] to-[#FF7A00] rounded-xl transition-all"
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-neutral-400">{day.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Trips History */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-neutral-200/80 dark:border-slate-800 shadow-soft space-y-4 text-xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-neutral-800 dark:text-slate-200">
                Completed Delivery Trips
              </h3>

              <div className="divide-y divide-neutral-100 dark:divide-slate-800">
                {earningsData?.recentTrips?.length === 0 ? (
                  <p className="text-neutral-400 py-4 text-center">No completed trips logged yet</p>
                ) : (
                  earningsData?.recentTrips?.map((trip, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-neutral-900 dark:text-slate-100 block">
                          #{trip.orderNumber}
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          {new Date(trip.deliveredAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          &bull; {trip.street}, {trip.city}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="font-black text-emerald-600 dark:text-emerald-400 block">
                          +₹{trip.payout % 1 === 0 ? trip.payout : trip.payout.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-neutral-400 font-semibold">
                          +₹{trip.tip % 1 === 0 ? trip.tip : trip.tip.toFixed(2)} tip
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: VEHICLE & KYC PROFILE                             */}
        {/* ======================================================== */}
        {activeTab === 'kyc' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-neutral-200/80 dark:border-slate-800 shadow-soft space-y-5 text-xs">
            <div>
              <h3 className="text-sm font-black text-neutral-900 dark:text-slate-100">
                Vehicle &amp; KYC Compliance
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
                Manage your delivery vehicle details, driving license, and verification status
              </p>
            </div>

            {kycSavedSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <Check className="h-4 w-4" />
                <span>Vehicle profile details successfully updated!</span>
              </div>
            )}

            <form onSubmit={handleSaveKyc} className="space-y-4">
              <div>
                <label className="block font-bold text-neutral-700 dark:text-slate-300 mb-1.5">
                  Vehicle Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'scooter', label: 'Scooter / Moped', icon: Bike },
                    { id: 'bike', label: 'Motorcycle', icon: Bike },
                    { id: 'bicycle', label: 'Bicycle', icon: Bike },
                    { id: 'car', label: 'Car / Van', icon: Car },
                  ].map((v) => {
                    const Icon = v.icon;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setKycForm({ ...kycForm, vehicleType: v.id })}
                        className={`p-3 rounded-2xl border-2 text-center space-y-1 transition-all ${
                          kycForm.vehicleType === v.id
                            ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 font-bold'
                            : 'border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-slate-400 hover:bg-neutral-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <Icon className="h-4 w-4 mx-auto" />
                        <span className="text-[11px] block">{v.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 dark:text-slate-300 mb-1">
                    Vehicle Model
                  </label>
                  <input
                    type="text"
                    value={kycForm.model}
                    onChange={(e) => setKycForm({ ...kycForm, model: e.target.value })}
                    placeholder="e.g. Vespa Elettrica / Honda CB125"
                    className="w-full p-3 rounded-2xl border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 focus:border-brand-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 dark:text-slate-300 mb-1">
                    License Plate Number
                  </label>
                  <input
                    type="text"
                    value={kycForm.plateNumber}
                    onChange={(e) => setKycForm({ ...kycForm, plateNumber: e.target.value })}
                    placeholder="e.g. CRV-8941"
                    className="w-full p-3 rounded-2xl border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 focus:border-brand-500 outline-none font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 dark:text-slate-300 mb-1">
                  Driving License Number
                </label>
                <input
                  type="text"
                  value={kycForm.licenseNumber}
                  onChange={(e) => setKycForm({ ...kycForm, licenseNumber: e.target.value })}
                  placeholder="e.g. IL-DL-9842104"
                  className="w-full p-3 rounded-2xl border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 focus:border-brand-500 outline-none font-mono uppercase"
                />
              </div>

              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-slate-800/50 border border-neutral-200/80 dark:border-slate-700 space-y-2.5">
                <span className="font-bold text-neutral-800 dark:text-slate-200 uppercase tracking-wider text-[10px] block">
                  Verification Badges
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Driver License Verified',
                    'Vehicle Insurance Active',
                    'Background Check Passed',
                  ].map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-[11px]"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>{badge}</span>
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="py-3 px-6 rounded-full bg-gradient-to-r from-[#FF541E] to-[#FF7A00] text-white font-bold text-xs shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
              >
                Save Profile Updates
              </button>
            </form>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* INCOMING ORDER REQUEST MODAL WITH 30-SECOND COUNTDOWN    */}
      {/* ======================================================== */}
      {incomingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-5 border-2 border-brand-500">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-0.5 rounded-full">
                  New Order Request
                </span>
                <h3 className="text-base font-black text-neutral-900 dark:text-slate-100 mt-1">
                  #{incomingRequest.orderNumber}
                </h3>
              </div>

              <div className="relative h-12 w-12 rounded-full border-4 border-brand-500 flex items-center justify-center font-mono font-black text-sm text-brand-600 dark:text-brand-400 shadow-sm animate-pulse">
                {countdown}s
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-900 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Estimated Earnings
              </span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                +₹{incomingRequest.estimatedPayout ? (incomingRequest.estimatedPayout % 1 === 0 ? incomingRequest.estimatedPayout : incomingRequest.estimatedPayout.toFixed(2)) : '40'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <div className="h-6 w-6 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5 font-bold text-[10px]">
                  1
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-400">
                    Pickup (1.2 km)
                  </span>
                  <p className="font-bold text-neutral-900 dark:text-slate-100">{incomingRequest.pickup?.name}</p>
                  <p className="text-neutral-500 dark:text-slate-400 text-[11px]">{incomingRequest.pickup?.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="h-6 w-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 font-bold text-[10px]">
                  2
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-400">
                    Drop-off (2.8 km)
                  </span>
                  <p className="font-bold text-neutral-900 dark:text-slate-100">{incomingRequest.drop?.address}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => handleDeclineOrder(incomingRequest.orderId)}
                className="py-3 px-4 rounded-full border border-neutral-300 dark:border-slate-700 hover:bg-neutral-100 dark:hover:bg-slate-800 text-neutral-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                Decline
              </button>

              <button
                onClick={() => handleAcceptOrder(incomingRequest.orderId)}
                className="py-3 px-4 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                <span>ACCEPT ({countdown}s)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* OTP CONFIRMATION MODAL TO MARK DELIVERED                 */}
      {/* ======================================================== */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 border border-neutral-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-slate-100">
                    Verify Customer PIN
                  </h3>
                  <p className="text-[11px] text-neutral-400">Order #{activeOrder?.orderNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setShowOtpModal(false)}
                className="p-1 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">
              Ask the customer for the <strong>4-digit security PIN</strong> displayed on their Crave live tracking screen.
            </p>

            {otpError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs">
                {otpError}
              </div>
            )}

            <form onSubmit={handleVerifyOtpAndComplete} className="space-y-4">
              <input
                type="text"
                maxLength={4}
                autoFocus
                placeholder="••••"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full text-center tracking-widest font-mono text-2xl font-black p-3 rounded-2xl border-2 border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 focus:border-brand-500 outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowOtpModal(false)}
                  className="py-2.5 rounded-full border border-neutral-200 dark:border-slate-700 text-neutral-600 dark:text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={otpInput.length < 4 || isSubmittingOtp}
                  className="py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-bold text-xs shadow-md shadow-emerald-500/20"
                >
                  {isSubmittingOtp ? 'Verifying...' : 'Confirm Delivery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
