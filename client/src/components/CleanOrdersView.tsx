import React, { useState } from 'react';
import { Booking } from '../types';
import { updateBookingStatus } from '../api';
import { playDoorbellChime, playSuccessPing } from '../utils/sound';
import { 
  Calendar, Clock, MapPin, Phone, User, 
  CheckCircle2, XCircle, AlertCircle, Ban, 
  ChevronRight, RefreshCw, FileText, Image as ImageIcon, 
  ShieldCheck, Star, MessageCircle, Download, Printer, 
  X, Sparkles, Volume2, Check, Navigation, QrCode,
  Search, Filter, Banknote, ArrowLeft
} from 'lucide-react';
import { LiveTrackingModal } from './LiveTrackingModal';
import { RazorpayModal } from './RazorpayModal';
import { BrandLogo } from './BrandLogo';
import { professionalHomeServices } from '../data/homeServices';
import { useBackHandler } from '../utils/backStack';

interface CleanOrdersViewProps {
  bookings: Booking[];
  customerPhone?: string;
  onRefresh: () => void;
  onNavigateHome: () => void;
}

// 6 Core Statuses mapping
type CleanStatusKey = 'Booking Requested' | 'Confirmed' | 'Partner Assigned' | 'Service In Progress' | 'Completed' | 'Cancelled';

const mapToCleanStatus = (status: string): CleanStatusKey => {
  switch (status) {
    case 'requested':
    case 'searching':
      return 'Booking Requested';
    case 'confirmed':
      return 'Confirmed';
    case 'partner_assigned':
    case 'professional_assigned':
    case 'on_the_way':
    case 'arrived':
      return 'Partner Assigned';
    case 'in_progress':
    case 'started':
      return 'Service In Progress';
    case 'completed':
      return 'Completed';
    case 'cancelled':
    default:
      return status === 'cancelled' ? 'Cancelled' : 'Booking Requested';
  }
};

const getStatusBadgeStyle = (status: CleanStatusKey) => {
  switch (status) {
    case 'Booking Requested':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Confirmed':
      return 'bg-pink-50 text-pink-700 border-pink-200';
    case 'Partner Assigned':
      return 'bg-pink-100 text-pink-800 border-pink-300';
    case 'Service In Progress':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-800 border-rose-200';
  }
};

export const CleanOrdersView: React.FC<CleanOrdersViewProps> = ({
  bookings,
  customerPhone,
  onRefresh,
  onNavigateHome
}) => {
  // Filter bookings for this customer
  const cleanPhone = (customerPhone || '').replace(/\D/g, '').slice(-10);
  const myBookings = bookings.filter(b => {
    if (!cleanPhone) return true;
    const bPhone = (b.customer_phone || '').replace(/\D/g, '').slice(-10);
    return bPhone === cleanPhone || bPhone.includes(cleanPhone);
  });

  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');

  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('Changed my mind');
  const [isCancelling, setIsCancelling] = useState(false);
  const [viewPhotoUrl, setViewPhotoUrl] = useState<string | null>(null);

  // Feature 1: Rating & Review Modal State
  const [selectedBookingForReview, setSelectedBookingForReview] = useState<Booking | null>(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [selectedReviewTags, setSelectedReviewTags] = useState<string[]>(['On Time', 'Clean Work']);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Feature 3: Official Invoice / Bill Modal State
  const [selectedBookingForInvoice, setSelectedBookingForInvoice] = useState<Booking | null>(null);

  // Feature 4: Live Map Tracking Modal State
  const [selectedBookingForTracking, setSelectedBookingForTracking] = useState<Booking | null>(null);

  // Feature 5: Direct UPI Payment Modal State
  const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

  // Step-by-step LIFO back stack for Orders filters and every nested order modal
  useBackHandler(
    orderFilter !== 'all' || orderSearchQuery.trim() !== '',
    () => {
      if (orderSearchQuery.trim()) {
        setOrderSearchQuery('');
      } else {
        setOrderFilter('all');
      }
    },
    'orders-filter-search'
  );
  useBackHandler(Boolean(selectedBookingForCancel), () => setSelectedBookingForCancel(null), 'orders-cancel-modal');
  useBackHandler(Boolean(selectedBookingForReview), () => setSelectedBookingForReview(null), 'orders-review-modal');
  useBackHandler(Boolean(selectedBookingForInvoice), () => setSelectedBookingForInvoice(null), 'orders-invoice-modal');
  useBackHandler(Boolean(selectedBookingForTracking), () => setSelectedBookingForTracking(null), 'orders-tracking-modal');
  useBackHandler(Boolean(selectedBookingForPayment), () => setSelectedBookingForPayment(null), 'orders-payment-modal');
  useBackHandler(Boolean(viewPhotoUrl), () => setViewPhotoUrl(null), 'orders-photo-modal');

  // Service thumbnail helper matching Photo 2
  const getServiceThumbnail = (title?: string, photo?: string | null) => {
    if (photo) return photo;
    if (!title) return 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&auto=format&fit=crop&q=80';
    const match = professionalHomeServices.find(s => 
      s.title.toLowerCase().includes(title.toLowerCase()) || 
      title.toLowerCase().includes(s.title.toLowerCase()) ||
      s.categorySlug.toLowerCase().includes(title.toLowerCase())
    );
    return match?.image || 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&auto=format&fit=crop&q=80';
  };

  const handleOrderUpiPaid = async (paymentId: string, utr?: string) => {
    if (!selectedBookingForPayment) return;
    try {
      await fetch(`/api/bookings/${selectedBookingForPayment.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_status: 'verification_pending',
          payment_method: 'upi',
          payment_id: paymentId,
          upi_utr: utr
        })
      });
      playSuccessPing();
      setSelectedBookingForPayment(null);
      onRefresh();
    } catch (err) {
      console.warn('Payment update notice:', err);
    }
  };

  const handleCancelBooking = async () => {
    if (!selectedBookingForCancel) return;
    setIsCancelling(true);
    try {
      await updateBookingStatus(selectedBookingForCancel.id, 'cancelled', cancelReason);
      setSelectedBookingForCancel(null);
      onRefresh();
    } catch (e) {
      console.error('Cancellation failed:', e);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!selectedBookingForReview) return;
    setIsSubmittingReview(true);
    try {
      const fullComment = [
        reviewComment.trim(),
        selectedReviewTags.length > 0 ? `(${selectedReviewTags.join(', ')})` : ''
      ].filter(Boolean).join(' ');

      const res = await fetch(`/api/bookings/${selectedBookingForReview.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: ratingStars,
          comment: fullComment
        })
      });

      if (res.ok) {
        playSuccessPing();
        setSelectedBookingForReview(null);
        setReviewComment('');
        onRefresh();
      }
    } catch (e) {
      console.error('Review submission failed:', e);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const stepsList: CleanStatusKey[] = [
    'Booking Requested',
    'Confirmed',
    'Partner Assigned',
    'Service In Progress',
    'Completed'
  ];

  const quickReviewTags = ['On Time', 'Polite', 'Clean Work', 'Reasonable Price', 'Expert Fix', 'Will Book Again'];

  // Counts for tabs
  const activeCount = myBookings.filter(b => {
    const s = mapToCleanStatus(b.status);
    return s !== 'Completed' && s !== 'Cancelled';
  }).length;
  const completedCount = myBookings.filter(b => mapToCleanStatus(b.status) === 'Completed').length;
  const cancelledCount = myBookings.filter(b => mapToCleanStatus(b.status) === 'Cancelled').length;

  // Filtered list
  const filteredBookings = myBookings.filter(b => {
    const cleanStatus = mapToCleanStatus(b.status);
    if (orderFilter === 'active' && (cleanStatus === 'Completed' || cleanStatus === 'Cancelled')) return false;
    if (orderFilter === 'completed' && cleanStatus !== 'Completed') return false;
    if (orderFilter === 'cancelled' && cleanStatus !== 'Cancelled') return false;

    if (orderSearchQuery.trim()) {
      const q = orderSearchQuery.toLowerCase();
      const matchTitle = (b.service_title || '').toLowerCase().includes(q);
      const matchRef = (b.booking_reference || '').toLowerCase().includes(q);
      const matchPartner = (b.professional_name || '').toLowerCase().includes(q);
      const matchSub = (b.sub_service_selected || '').toLowerCase().includes(q);
      const matchAddr = (b.customer_address || b.locality || '').toLowerCase().includes(q);
      return matchTitle || matchRef || matchPartner || matchSub || matchAddr;
    }
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-0 sm:px-4 py-2 sm:py-6 font-sans">
      
      {/* Header - Matching Photo 2 Clean Meesho Layout */}
      <div className="mb-5 pb-4 border-b border-pink-100">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              {onNavigateHome && (
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="p-1.5 -ml-1 text-slate-700 hover:text-pink-600 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 shadow-2xs active:scale-95 transition-all cursor-pointer mr-0.5"
                  title="Back to Home"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="text-xl sm:text-2xl font-black text-[#1F121C] tracking-tight uppercase font-heading">
                My Orders
              </h1>
              <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-pink-100 text-pink-700 border border-pink-200">
                {myBookings.length}
              </span>
            </div>
            <p className="text-xs text-[#705869] mt-0.5">Track your ongoing and past doorstep services</p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Sound Test Button */}
            <button
              type="button"
              onClick={() => playDoorbellChime()}
              className="p-2 sm:px-3 sm:py-1.5 text-[#705869] hover:text-pink-600 bg-white border border-pink-200 rounded-xl hover:bg-pink-50 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              title="Test Doorstep Chime Sound"
            >
              <Volume2 className="w-3.5 h-3.5 text-pink-600" />
              <span className="hidden sm:inline">Chime</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              className="p-2 sm:px-3 sm:py-1.5 text-[#1F121C] hover:text-pink-600 bg-white border border-pink-200 rounded-xl hover:bg-pink-50 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Search Bar - Photo 2 */}
        <div className="mt-4 relative">
          <Search className="w-4 h-4 text-[#705869] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={orderSearchQuery}
            onChange={(e) => setOrderSearchQuery(e.target.value)}
            placeholder="Search orders by service, ref ID, pro name..."
            className="w-full pl-9 pr-8 py-2.5 bg-white border border-pink-200 rounded-xl text-xs text-[#1F121C] placeholder-[#705869] focus:outline-none focus:ring-2 focus:ring-pink-500 shadow-2xs transition-all"
          />
          {orderSearchQuery && (
            <button
              type="button"
              onClick={() => setOrderSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills - All / Active / Completed / Cancelled */}
        <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
          <button
            type="button"
            onClick={() => setOrderFilter('all')}
            className={`px-3 py-1.5 rounded-full transition-all cursor-pointer shrink-0 ${
              orderFilter === 'all'
                ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                : 'bg-white text-[#705869] border border-pink-200 hover:border-pink-300'
            }`}
          >
            All ({myBookings.length})
          </button>
          <button
            type="button"
            onClick={() => setOrderFilter('active')}
            className={`px-3 py-1.5 rounded-full transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
              orderFilter === 'active'
                ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                : 'bg-white text-[#705869] border border-pink-200 hover:border-pink-300'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Active ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setOrderFilter('completed')}
            className={`px-3 py-1.5 rounded-full transition-all cursor-pointer shrink-0 ${
              orderFilter === 'completed'
                ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                : 'bg-white text-[#705869] border border-pink-200 hover:border-pink-300'
            }`}
          >
            Completed ({completedCount})
          </button>
          {cancelledCount > 0 && (
            <button
              type="button"
              onClick={() => setOrderFilter('cancelled')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer shrink-0 ${
                orderFilter === 'cancelled'
                  ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                  : 'bg-white text-[#705869] border border-pink-200 hover:border-pink-300'
              }`}
            >
              Cancelled ({cancelledCount})
            </button>
          )}
        </div>
      </div>

      {/* Orders List */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-pink-100 p-10 sm:p-12 text-center shadow-[0_4px_20px_-2px_rgba(219,39,119,0.06)]">
          <div className="w-14 h-14 bg-pink-50 rounded-2xl flex items-center justify-center mx-auto text-pink-400 mb-3 border border-pink-100">
            <FileText className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#1F121C]">
            {myBookings.length === 0 ? 'No bookings found' : 'No matching orders'}
          </h3>
          <p className="text-xs text-[#705869] mt-1 max-w-sm mx-auto">
            {myBookings.length === 0
              ? "You haven't placed any home service orders yet. Select a service to get started."
              : 'Try adjusting your search query or filter tab to find your order.'}
          </p>
          {myBookings.length === 0 ? (
            <button
              type="button"
              onClick={onNavigateHome}
              className="mt-5 px-5 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-pink-500/20 hover:shadow-lg transition-all cursor-pointer"
            >
              Explore Services
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setOrderSearchQuery(''); setOrderFilter('all'); }}
              className="mt-4 px-4 py-2 bg-pink-50 text-pink-600 font-bold rounded-xl text-xs hover:bg-pink-100 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((b) => {
            const cleanStatus = mapToCleanStatus(b.status);
            const isCompleted = cleanStatus === 'Completed';
            const isCancelled = cleanStatus === 'Cancelled';
            const canCancel = !isCompleted && !isCancelled;
            const currentStepIdx = stepsList.indexOf(cleanStatus);

            // Clean phone numbers for WhatsApp
            const partnerPhoneRaw = (b.professional_phone || '').replace(/\D/g, '').slice(-10);
            const serviceThumb = getServiceThumbnail(b.service_title, b.customer_photo);

            return (
              <div
                key={b.id || b.booking_reference}
                className="bg-white rounded-2xl border border-pink-100/90 shadow-[0_4px_20px_-2px_rgba(219,39,119,0.05)] hover:shadow-[0_8px_25px_-4px_rgba(219,39,119,0.1)] hover:border-pink-300 transition-all overflow-hidden"
              >
                {/* Order Top Bar - Ref ID, Date, Status */}
                <div className="px-4 py-2.5 bg-slate-50/70 border-b border-pink-50 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                      #{b.booking_reference}
                    </span>
                    <span className="text-[11px] text-[#705869]">
                      {new Date(b.created_at || Date.now()).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  
                  {/* Status Badge */}
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${getStatusBadgeStyle(cleanStatus)}`}>
                    {cleanStatus}
                  </span>
                </div>

                {/* Main Order Content - Horizontal Card Matching Photo 2 */}
                <div className="p-4 space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    {/* Left: Thumbnail Image */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 border border-pink-100 bg-pink-50 shadow-2xs">
                      <img
                        src={serviceThumb}
                        alt={b.service_title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] font-bold px-1.5 py-0.5 rounded backdrop-blur-xs">
                        Verified
                      </span>
                    </div>

                    {/* Right: Service Details & Status Indicator */}
                    <div className="flex-1 min-w-0">
                      {/* Bold Status with Arrow (Photo 2 reference) */}
                      <div className="flex items-center gap-1 text-xs font-black tracking-wide mb-1">
                        {isCompleted ? (
                          <span className="text-emerald-700 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>Delivered Early & Verified</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        ) : isCancelled ? (
                          <span className="text-rose-600 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                            <span>Order Cancelled</span>
                          </span>
                        ) : (
                          <span className="text-emerald-600 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                            <span>On the way (15m arrival)</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-[#1F121C] truncate leading-tight">
                        {b.service_title}
                      </h3>
                      <p className="text-xs text-[#705869] truncate mt-0.5">
                        {b.sub_service_selected || 'Doorstep Quick Service'}
                      </p>

                      {/* Scheduled slot & Address */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#705869]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-pink-600" />
                          <span>{b.scheduled_date || 'Today'} • {b.scheduled_time_slot || 'ASAP'}</span>
                        </span>
                        <span className="flex items-center gap-1 truncate max-w-[200px]">
                          <MapPin className="w-3 h-3 text-pink-600 shrink-0" />
                          <span className="truncate">{b.customer_address || b.locality || 'NCR'}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Status Info Box */}
                  {b.payment_status === 'paid' ? (
                    <div className="bg-emerald-50/90 border border-emerald-200/80 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Paid ₹{b.total_amount} via UPI</span>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200 shadow-2xs">
                        Bank Verified ✓
                      </span>
                    </div>
                  ) : b.payment_status === 'verification_pending' ? (
                    <div className="bg-amber-50/95 border border-amber-200/90 rounded-xl p-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-amber-900 font-bold">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>UPI Verification Pending</span>
                        </div>
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                          Review Pending ⏳
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-800 leading-snug">
                        UTR: <span className="font-mono font-bold">{b.upi_utr || b.payment_id || 'Submitted'}</span> • Bank credit verify hone par confirm hoga. Agar bank account me amount nahi mila to professional visit ke time cash/UPI collect karega.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className="font-bold text-slate-800">Pay on Visit: ₹{b.total_amount}</span>
                        <span className="text-[10px] text-slate-500">(Cash or UPI to Partner)</span>
                      </div>
                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => setSelectedBookingForPayment(b)}
                          className="px-2.5 py-1 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition-all"
                        >
                          <QrCode className="w-3 h-3" />
                          <span>Pay Advance</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Celebratory Banner for Completed Orders (Photo 2 reference) */}
                  {isCompleted && (
                    <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                          ⚡
                        </div>
                        <div>
                          <p className="font-bold text-emerald-950 text-xs sm:text-sm">
                            Yay! Helper arrived in 14 mins with 5-star quality.
                          </p>
                          <p className="text-[11px] text-emerald-700">
                            QuickServe 100% Satisfaction & Happiness Guarantee fulfilled
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => setSelectedBookingForInvoice(b)}
                          className="px-2.5 py-1.5 bg-white border border-emerald-300 text-emerald-900 font-bold rounded-lg text-xs flex items-center gap-1 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Bill</span>
                        </button>
                        {!b.review_rating && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBookingForReview(b);
                              setRatingStars(5);
                              setReviewComment('');
                            }}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 shadow-2xs cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>Rate Service</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Customer Problem & Notes */}
                  {b.customer_problem && (
                    <div className="p-2.5 bg-slate-50 rounded-xl text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Requirement: </span>
                      {b.customer_problem}
                    </div>
                  )}

                  {/* Attached Photo Preview */}
                  {b.customer_photo && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewPhotoUrl(b.customer_photo || null)}
                        className="flex items-center gap-1.5 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>View customer attached issue photo</span>
                      </button>
                    </div>
                  )}

                  {/* Matching Nearest Partner State (30-60 Seconds Live Dispatch) */}
                  {!b.professional_name && !isCancelled && !isCompleted && (
                    <div className="p-3 bg-amber-50/90 border border-amber-200/90 rounded-xl flex items-center justify-between gap-3 text-xs shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4 animate-spin" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-amber-950 text-xs">Matching Nearest Verified Partner...</p>
                            <span className="px-1.5 py-0.2 bg-amber-200 text-amber-900 text-[9px] font-bold rounded">
                              ETA 30–60s
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-800 truncate mt-0.5">
                            Alert broadcast to {b.locality || 'Greater Noida Micro-Hub'}. Partner details will appear here.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Partner Details Card if assigned + Direct Calling + WhatsApp */}
                  {b.professional_name && !isCancelled && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-600 to-rose-700 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                          {b.professional_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-[#1F121C]">{b.professional_name}</p>
                            <span className="px-2 py-0.2 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-md border border-emerald-200">
                              Aadhaar Verified ✓
                            </span>
                          </div>
                          <p className="text-[11px] text-[#705869]">Assigned Service Professional • {b.professional_rating || 4.9} ★</p>
                          {b.professional_phone && (
                            <p className="text-[11px] font-mono font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-pink-600" />
                              <span>{b.professional_phone}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {/* WhatsApp Connect */}
                        {partnerPhoneRaw && (
                          <a
                            href={`https://wa.me/91${partnerPhoneRaw}?text=${encodeURIComponent(`Hi ${b.professional_name}, I am reaching out regarding my QuickServe order #${b.booking_reference} for ${b.service_title}.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                            title="Chat with partner on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        {/* Direct Call Button */}
                        {b.professional_phone && (
                          <a
                            href={`tel:${b.professional_phone}`}
                            className="px-3.5 py-1.5 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                            title="Call Partner Directly"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Doorstep Service Security OTP */}
                  {!isCancelled && !isCompleted && (
                    <div className="p-3 bg-pink-50/70 border border-pink-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-pink-600 shrink-0" />
                        <div>
                          <span className="font-bold text-[#1F121C]">Doorstep Start OTP: </span>
                          <span className="text-[#705869]">
                            {b.professional_name ? `Share with ${b.professional_name} upon arrival` : 'Share with helper upon arrival'}
                          </span>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-white border border-pink-200 rounded-lg font-mono font-extrabold text-pink-600 text-sm tracking-wider shadow-2xs">
                        {b.service_start_otp || (b.booking_reference ? b.booking_reference.slice(-4) : '4821')}
                      </span>
                    </div>
                  )}

                  {/* Live Map Tracking Action Button */}
                  {!isCancelled && !isCompleted && (
                    <button
                      type="button"
                      onClick={() => setSelectedBookingForTracking(b)}
                      className="w-full py-2.5 px-3 bg-gradient-to-r from-pink-600 via-rose-600 to-pink-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm shadow-pink-500/20 hover:shadow-md transition-all cursor-pointer active:scale-[0.99]"
                    >
                      <Navigation className="w-3.5 h-3.5 animate-pulse" />
                      <span>Live Map Tracking</span>
                      <span className="px-1.5 py-0.2 bg-white/20 rounded text-[9px] uppercase tracking-wider font-extrabold">GPS</span>
                    </button>
                  )}

                  {/* Stepper Status Progress if not cancelled */}
                  {!isCancelled && (
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Order Progress</p>
                      <div className="grid grid-cols-5 gap-1 text-center">
                        {stepsList.map((stepName, sIdx) => {
                          const isPastOrCurrent = currentStepIdx >= sIdx;
                          return (
                            <div key={stepName} className="flex flex-col items-center">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                                  isPastOrCurrent
                                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-400'
                                }`}
                              >
                                {isPastOrCurrent ? '✓' : sIdx + 1}
                              </div>
                              <span className={`text-[9px] mt-1 line-clamp-1 ${isPastOrCurrent ? 'font-bold text-pink-700' : 'text-slate-400'}`}>
                                {stepName.split(' ')[0]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Review Banner if already rated */}
                  {isCompleted && b.review_rating && (
                    <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center text-amber-500">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${star <= (b.review_rating || 5) ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                            />
                          ))}
                        </div>
                        <span className="font-bold text-slate-900">{b.review_rating}.0 ★</span>
                        {b.review_comment && (
                          <span className="text-slate-600 italic line-clamp-1">"{b.review_comment}"</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForInvoice(b)}
                        className="px-2.5 py-1 bg-white hover:bg-pink-50 text-slate-700 border border-pink-200 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-2xs"
                      >
                        <FileText className="w-3.5 h-3.5 text-pink-600" />
                        <span>Bill</span>
                      </button>
                    </div>
                  )}

                  {/* Cancellation Reason if cancelled */}
                  {isCancelled && b.cancellation_reason && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                      <span className="font-semibold">Cancellation reason: </span>
                      {b.cancellation_reason}
                    </div>
                  )}

                </div>

                {/* Card Footer: Cancel Button / Policy */}
                {canCancel && (
                  <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-[#705869]">Free cancellation before partner arrival</span>
                    <button
                      type="button"
                      onClick={() => setSelectedBookingForCancel(b)}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Cancel Order</span>
                    </button>
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

      {/* Feature 1: Rating & Review Modal */}
      {selectedBookingForReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Rate Service Quality</h3>
                <p className="text-xs text-slate-500">{selectedBookingForReview.service_title} • Partner: {selectedBookingForReview.professional_name || 'Professional'}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingForReview(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive Stars */}
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingStars(star)}
                  className="p-1 transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= ratingStars ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-center text-xs font-bold text-amber-700">
              {ratingStars === 5 ? 'Excellent 🌟🌟🌟🌟🌟' : ratingStars === 4 ? 'Very Good 👍' : ratingStars === 3 ? 'Good 🙂' : 'Needs Improvement'}
            </p>

            {/* Quick Review Feedback Tags */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">What went well?</label>
              <div className="flex flex-wrap gap-1.5">
                {quickReviewTags.map((tag) => {
                  const isSelected = selectedReviewTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedReviewTags(selectedReviewTags.filter(t => t !== tag));
                        } else {
                          setSelectedReviewTags([...selectedReviewTags, tag]);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-xs'
                          : 'bg-pink-50 text-pink-900 border border-pink-100 hover:bg-pink-100'
                      }`}
                    >
                      {tag} {isSelected ? '✓' : '+'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Comment Textarea */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Feedback Comment (Optional)</label>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with the service professional..."
                className="w-full p-3 text-xs bg-white border border-pink-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:outline-none"
                rows={3}
              />
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedBookingForReview(null)}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReview}
                disabled={isSubmittingReview}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md shadow-pink-500/20 transition-all flex items-center justify-center gap-1.5"
              >
                {isSubmittingReview ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span>Submit Rating</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feature 3: Official Printable Service Invoice / Bill Modal */}
      {selectedBookingForInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs print:p-0 print:bg-white">
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-pink-100 overflow-hidden flex flex-col max-h-[90vh] print:max-h-none print:shadow-none print:border-none">
            
            {/* Invoice Header Bar */}
            <div className="p-4 border-b border-pink-100 flex items-center justify-between bg-pink-50/50 print:hidden">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-pink-600" />
                <span className="text-sm font-bold text-[#1F121C]">Official Service Bill / Receipt</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBookingForInvoice(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Paper Content */}
            <div className="p-6 sm:p-8 space-y-6 overflow-y-auto print:overflow-visible">
              
              {/* Brand Letterhead */}
              <div className="flex items-start justify-between border-b pb-4 border-slate-200">
                <div>
                  <BrandLogo size="md" className="mb-1" />
                  <p className="text-[11px] text-slate-500 mt-0.5">QuickServe Technologies Private Limited</p>
                  <p className="text-[11px] text-slate-500">Greater Noida & NCR Service Cluster Hub</p>
                  <p className="text-[11px] text-slate-500 font-mono">GSTIN / Reg: 09AAACQ1234F1Z8</p>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold text-xs rounded-full border border-emerald-200">
                    PAID RECEIPT ✓
                  </span>
                  <p className="text-xs font-mono font-bold text-slate-800 mt-2">
                    INV-{selectedBookingForInvoice.booking_reference}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Date: {new Date(selectedBookingForInvoice.created_at || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>

              {/* Customer & Professional Details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-pink-50/40 rounded-xl border border-pink-100">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-pink-700">Billed To (Customer):</p>
                  <p className="font-bold text-slate-900 mt-1">{selectedBookingForInvoice.customer_name}</p>
                  <p className="text-slate-600">{selectedBookingForInvoice.customer_phone}</p>
                  <p className="text-slate-500 mt-0.5">{selectedBookingForInvoice.customer_address || selectedBookingForInvoice.locality}</p>
                </div>

                <div className="p-3 bg-pink-50/40 rounded-xl border border-pink-100">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-pink-700">Fulfilled By (Partner):</p>
                  <p className="font-bold text-slate-900 mt-1">{selectedBookingForInvoice.professional_name || 'QuickServe Certified Pro'}</p>
                  <p className="text-slate-600">Phone: {selectedBookingForInvoice.professional_phone || 'Verified'}</p>
                  <p className="text-emerald-700 font-medium text-[11px]">✓ 100% Aadhaar & Police Verified</p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold text-[11px]">
                    <tr>
                      <th className="p-3">Service Description</th>
                      <th className="p-3 text-center">Type</th>
                      <th className="p-3 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-3">
                        <span className="font-bold text-slate-900">{selectedBookingForInvoice.service_title}</span>
                        <p className="text-[11px] text-slate-500">{selectedBookingForInvoice.sub_service_selected}</p>
                      </td>
                      <td className="p-3 text-center text-slate-600">Doorstep Work</td>
                      <td className="p-3 text-right font-semibold text-slate-900">
                        ₹{selectedBookingForInvoice.base_charge || (selectedBookingForInvoice.total_amount - 29)}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3">
                        <span className="font-medium text-slate-800">QuickServe Safety & Platform Fee</span>
                        <p className="text-[11px] text-slate-500">Doorstep protection & background insurance</p>
                      </td>
                      <td className="p-3 text-center text-slate-600">Platform</td>
                      <td className="p-3 text-right font-semibold text-slate-900">
                        ₹{selectedBookingForInvoice.platform_fee || 29}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-pink-50/50 font-bold border-t border-slate-200">
                    <tr>
                      <td colSpan={2} className="p-3 text-right text-slate-700">Total Billed Amount:</td>
                      <td className="p-3 text-right text-base text-pink-600 font-extrabold">₹{selectedBookingForInvoice.total_amount}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Payment Summary */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-emerald-950">Payment Method: </span>
                  <span className="capitalize text-emerald-800 font-semibold">{selectedBookingForInvoice.payment_method.replace('_', ' ')}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-900">Status: FULLY SETTLED ✓</span>
                </div>
              </div>

              {/* Footer Terms */}
              <div className="text-[10px] text-slate-400 text-center space-y-1 pt-2 border-t border-slate-100">
                <p>Thank you for choosing QuickServe. This is an electronically generated service receipt requiring no physical signature.</p>
                <p>Support Helpline: +91 95701 51834 • Email: support@quickserve.in • Greater Noida & NCR</p>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {selectedBookingForCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Cancel Booking?</h3>
                <p className="text-xs text-slate-500">Ref: {selectedBookingForCancel.booking_reference}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Please let us know the reason for cancellation so we can improve our service:
            </p>

            <div className="space-y-2">
              {[
                'Changed my mind',
                'Booked by mistake',
                'Found another local solution',
                'Need to reschedule for another day',
                'Emergency / Plan change'
              ].map(reason => (
                <label
                  key={reason}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    cancelReason === reason
                      ? 'bg-rose-50 border-rose-300 text-rose-900 font-medium'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancel_reason"
                    checked={cancelReason === reason}
                    onChange={() => setCancelReason(reason)}
                    className="text-rose-600 focus:ring-rose-500"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedBookingForCancel(null)}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleCancelBooking}
                disabled={isCancelling}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                {isCancelling ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span>Confirm Cancel</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Preview Modal */}
      {viewPhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setViewPhotoUrl(null)}>
          <div className="relative max-w-lg max-h-[85vh] bg-white rounded-2xl overflow-hidden p-2">
            <img src={viewPhotoUrl} alt="Attached issue" className="w-full h-auto max-h-[75vh] object-contain rounded-xl" />
            <button
              type="button"
              onClick={() => setViewPhotoUrl(null)}
              className="mt-2 w-full py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Feature 4: Live Map Tracking Modal */}
      {selectedBookingForTracking && (
        <LiveTrackingModal
          booking={selectedBookingForTracking}
          onClose={() => setSelectedBookingForTracking(null)}
        />
      )}

      {/* Feature 5: Direct UPI Payment Gateway Modal */}
      {selectedBookingForPayment && (
        <RazorpayModal
          amount={selectedBookingForPayment.total_amount}
          serviceTitle={selectedBookingForPayment.service_title}
          customerName={selectedBookingForPayment.customer_name}
          customerPhone={selectedBookingForPayment.customer_phone}
          bookingId={selectedBookingForPayment.id}
          onSuccess={handleOrderUpiPaid}
          onClose={() => setSelectedBookingForPayment(null)}
        />
      )}

    </div>
  );
};

