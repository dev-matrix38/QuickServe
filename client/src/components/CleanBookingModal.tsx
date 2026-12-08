import React, { useState } from 'react';
import { CustomerUser, Booking } from '../types';
import { HomeServiceCard } from '../data/homeServices';
import { createBooking } from '../api';
import { 
  X, Calendar, Clock, MapPin, Camera, Trash2, 
  CheckCircle2, ShieldCheck, AlertCircle, RefreshCw, 
  CreditCard, Banknote, Smartphone, QrCode, ArrowRight 
} from 'lucide-react';
import { RazorpayModal } from './RazorpayModal';
import { useBackHandler } from '../utils/backStack';

interface CleanBookingModalProps {
  service: HomeServiceCard;
  currentUser: CustomerUser;
  activeCityZone: string;
  lang?: 'en' | 'hi';
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
  onOpenLocationModal: () => void;
}

export const CleanBookingModal: React.FC<CleanBookingModalProps> = ({
  service,
  currentUser,
  activeCityZone,
  lang = 'en',
  onClose,
  onSuccess,
  onOpenLocationModal
}) => {
  const isHi = lang === 'hi';
  const displayTitle = isHi && service.title_hi ? service.title_hi : service.title;
  // Date options
  const today = new Date();
  const tomorrow = new Date(Date.now() + 86400000);
  const dayAfter = new Date(Date.now() + 172800000);

  const formatDateLabel = (d: Date) => {
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const [selectedDate, setSelectedDate] = useState<string>('Today');
  const [selectedSlot, setSelectedSlot] = useState<string>('09:00 AM - 12:00 PM');
  const [problemDescription, setProblemDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'pay_after_work' | 'upi'>('pay_after_work');
  const [showUpiModal, setShowUpiModal] = useState(false);
  
  // Doorstep address synced with local storage & active zone updates
  const [savedAddress, setSavedAddress] = useState(() => {
    try {
      const saved = localStorage.getItem('quickserve_doorstep_details');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.fullCompleteAddress || activeCityZone;
      }
    } catch (e) {}
    return activeCityZone;
  });

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('quickserve_doorstep_details');
      if (saved) {
        const parsed = JSON.parse(saved);
        setSavedAddress(parsed.fullCompleteAddress || activeCityZone);
        return;
      }
    } catch (e) {}
    setSavedAddress(activeCityZone);
  }, [activeCityZone]);

  // Register step in global LIFO back stack (RazorpayModal or LocationModal mount on top)
  useBackHandler(true, onClose, 'booking-modal');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [workerCount, setWorkerCount] = useState(1);

  // Pricing (supports multi-worker selection for Labour Chowk, Painter, Tanki, Shifting)
  const unitPrice = service.startingPrice;
  const basePrice = unitPrice * workerCount;
  const platformFee = 29;
  const totalPrice = basePrice + platformFee;

  // Handle photo upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('Please select a photo under 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInitiateBooking = () => {
    if (paymentMethod === 'upi') {
      setShowUpiModal(true);
    } else {
      handleCreateBookingFinal('pay_after_work', 'pending');
    }
  };

  const handleUpiPaymentSuccess = async (paymentId: string, utr?: string, paymentProofPhoto?: string) => {
    setShowUpiModal(false);
    await handleCreateBookingFinal('upi', 'verification_pending', paymentId, utr, paymentProofPhoto);
  };

  const handleCreateBookingFinal = async (
    method: 'upi' | 'pay_after_work',
    pStatus: 'paid' | 'pending' | 'verification_pending',
    paymentId?: string,
    utr?: string,
    paymentProofPhoto?: string
  ) => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const qtyNote = workerCount > 1 ? ` (${workerCount} ${service.unitLabel || 'Workers'})` : '';
      const defaultProblem = `${service.subServiceName || service.title || 'Standard doorstep service'}${qtyNote}`;
      const bookingData: Partial<Booking> & { worker_count?: number } = {
        customer_name: currentUser.name,
        customer_phone: currentUser.phone,
        customer_address: savedAddress,
        locality: activeCityZone,
        service_id: service.categoryId,
        sub_service_id: service.id,
        service_title: service.title,
        sub_service_selected: `${service.subServiceName || service.title}${qtyNote}`,
        worker_count: workerCount,
        base_charge: basePrice,
        platform_fee: platformFee,
        total_amount: totalPrice,
        payment_method: method,
        payment_status: pStatus,
        payment_id: paymentId,
        upi_utr: utr,
        payment_proof_photo: paymentProofPhoto,
        status: 'requested',
        booking_mode: 'instant',
        customer_notes: defaultProblem,
        customer_problem: defaultProblem,
        scheduled_date: selectedDate,
        scheduled_time_slot: selectedSlot
      };

      const res = await createBooking(bookingData);
      if (res.success && res.booking) {
        onSuccess(res.booking);
        onClose();
      } else {
        setErrorMsg('Failed to place booking. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error creating booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            {service.image && (
              <img
                src={service.image}
                alt={service.title}
                className="w-12 h-12 rounded-xl object-cover border border-[#E2E8F0] shrink-0 shadow-2xs"
                loading="lazy"
              />
            )}
            <div>
              <h2 className="text-base font-bold text-[#0F172A] leading-snug">
                {isHi ? `बुक करें: ${displayTitle}` : `Book ${displayTitle}`}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isHi
                  ? `अनुमानित समय: ~${service.duration_mins} मिनट • शुरुआती दर ₹${service.startingPrice}`
                  : `Estimated time: ~${service.duration_mins} mins • Starts at ₹${service.startingPrice}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-[#0F172A] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="p-5 overflow-y-auto space-y-5 bg-[#FAF7F8]">
          
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Multi-Worker / Team Quantity Selector (Labour Chowk, Painters, Shifting, Tanks) */}
          {service.allowQuantity && (
            <div className="p-4 bg-white rounded-2xl border border-pink-100/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    {isHi
                      ? `कितने ${service.unitLabel_hi || 'कारीगर'} चाहिए?`
                      : `How many ${service.unitLabel || 'Workers'} needed?`}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isHi
                      ? `₹${unitPrice} प्रति ${service.unitLabel_hi || 'व्यक्ति'} • 1 से 15 तक चुनें`
                      : `₹${unitPrice} per ${service.unitLabel || 'worker'} • Select 1 to 15`}
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-[#FAF7F8] p-1 rounded-xl border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setWorkerCount((c) => Math.max(1, c - 1))}
                    className="w-8 h-8 rounded-lg bg-white text-slate-800 font-black text-base shadow-2xs active:scale-90 transition-transform cursor-pointer flex items-center justify-center"
                  >
                    &minus;
                  </button>
                  <span className="w-7 text-center text-sm font-black text-[#E11D48]">{workerCount}</span>
                  <button
                    type="button"
                    onClick={() => setWorkerCount((c) => Math.min(15, c + 1))}
                    className="w-8 h-8 rounded-lg bg-[#E11D48] text-white font-black text-base shadow-xs active:scale-90 transition-transform cursor-pointer flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 5, 8].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setWorkerCount(qty)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                      workerCount === qty
                        ? 'bg-pink-50 border-[#E11D48] text-[#E11D48]'
                        : 'bg-white border-slate-200/80 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {qty}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 1. Date & Time Slot */}
          <div>
            <label className="block text-xs font-semibold text-[#1F121C] uppercase tracking-wider mb-2">
              {isHi ? '1. तारीख और समय चुनें' : '1. Select Date & Time Slot'}
            </label>
            
            {/* Date chips */}
            <div className="grid grid-cols-3 gap-2 mb-2.5">
              {[
                { key: 'Today', label: `${isHi ? 'आज' : 'Today'} (${formatDateLabel(today).split(' ')[1]} ${formatDateLabel(today).split(' ')[2]})` },
                { key: 'Tomorrow', label: `${isHi ? 'कल' : 'Tomorrow'} (${formatDateLabel(tomorrow).split(' ')[1]} ${formatDateLabel(tomorrow).split(' ')[2]})` },
                { key: 'DayAfter', label: formatDateLabel(dayAfter) }
              ].map(d => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDate(d.key)}
                  className={`py-2 px-2 text-xs font-medium rounded-xl border text-center transition-all cursor-pointer ${
                    selectedDate === d.key
                      ? 'bg-gradient-to-r from-pink-600 to-rose-600 border-pink-600 text-white font-bold shadow-xs'
                      : 'bg-white border-pink-100 text-[#1F121C] hover:bg-pink-50/50 hover:border-pink-300'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <Calendar className={`w-3 h-3 ${selectedDate === d.key ? 'text-pink-100' : 'text-pink-600'}`} />
                    <span className="truncate">{d.label}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Time Slot Radio Chips */}
            <div className="grid grid-cols-2 gap-2">
              {[
                '09:00 AM - 12:00 PM',
                '12:00 PM - 03:00 PM',
                '03:00 PM - 06:00 PM',
                '06:00 PM - 08:30 PM'
              ].map(slot => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`p-2.5 text-xs rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    selectedSlot === slot
                      ? 'bg-gradient-to-r from-pink-600 to-rose-600 border-pink-600 text-white font-bold shadow-xs'
                      : 'bg-white border-pink-100 text-[#1F121C] hover:bg-pink-50/50 hover:border-pink-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Clock className={`w-3 h-3 ${selectedSlot === slot ? 'text-pink-100' : 'text-slate-400'}`} />
                    <span>{slot}</span>
                  </span>
                  {selectedSlot === slot && <CheckCircle2 className="w-3.5 h-3.5 text-pink-100 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Doorstep Service Address */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#1F121C] uppercase tracking-wider">
                {isHi ? '2. सेवा का पता' : '2. Service Address'}
              </label>
              <button
                type="button"
                onClick={onOpenLocationModal}
                className="text-xs font-semibold text-pink-600 hover:text-pink-700 hover:underline cursor-pointer"
              >
                {isHi ? 'पता बदलें' : 'Change Address'}
              </button>
            </div>
            <div className="p-3 bg-pink-50/40 border border-pink-100 rounded-xl flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
              <div className="text-xs text-[#1F121C]">
                <p className="font-semibold">{currentUser.name} ({currentUser.phone})</p>
                <p className="text-[#705869] mt-0.5">{savedAddress}</p>
              </div>
            </div>
          </div>

          {/* 3. Payment Mode */}
          <div>
            <label className="block text-xs font-semibold text-[#1F121C] uppercase tracking-wider mb-2">
              {isHi ? '3. भुगतान का तरीका' : '3. Payment Mode'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('pay_after_work')}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  paymentMethod === 'pay_after_work'
                    ? 'bg-emerald-50/90 border-emerald-500 text-slate-900 shadow-sm ring-1 ring-emerald-500'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Banknote className={`w-4 h-4 ${paymentMethod === 'pay_after_work' ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span className="text-xs font-black text-slate-900">
                      {isHi ? 'काम के बाद दें' : 'Pay on Visit'}
                    </span>
                  </div>
                  <span className="px-1.5 py-0.2 bg-emerald-600 text-white text-[9px] font-black rounded-md">
                    {isHi ? 'बेस्ट' : 'Recommended'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1.5 font-medium leading-tight">
                  {isHi ? 'काम होने पर नकद या UPI • ₹0 एडवांस' : 'Cash or UPI after work • ₹0 Advance'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  paymentMethod === 'upi'
                    ? 'bg-pink-50/90 border-pink-500 text-[#1F121C] shadow-sm ring-1 ring-pink-500'
                    : 'bg-white border-slate-200 text-[#705869] hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Smartphone className={`w-4 h-4 ${paymentMethod === 'upi' ? 'text-pink-600' : 'text-slate-400'}`} />
                    <span className="text-xs font-black text-[#1F121C]">
                      {isHi ? 'UPI से दें' : 'Pay via UPI'}
                    </span>
                  </div>
                  <span className="px-1.5 py-0.2 bg-pink-100 text-pink-700 text-[9px] font-black rounded-md">
                    Verify UTR
                  </span>
                </div>
                <p className="text-[11px] text-[#705869] mt-1.5 font-medium leading-tight">GPay, PhonePe & 12-digit UTR</p>
              </button>
            </div>
          </div>

          {/* 4. Transparent Price Breakdown */}
          <div className="p-4 bg-white border border-pink-100/80 rounded-2xl shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#705869]">
              <span>
                {isHi
                  ? `सेवा शुल्क (${displayTitle}${workerCount > 1 ? ` × ${workerCount}` : ''})`
                  : `Service Estimate (${displayTitle}${workerCount > 1 ? ` × ${workerCount}` : ''})`}
              </span>
              <span className="font-semibold text-[#1F121C]">₹{basePrice}</span>
            </div>
            <div className="flex justify-between text-[#705869]">
              <span>{isHi ? 'सुरक्षा व 30-दिन वारंटी शुल्क' : 'Safety & 30-Day Warranty Fee'}</span>
              <span className="font-medium text-[#1F121C]">₹{platformFee}</span>
            </div>
            <div className="flex justify-between text-[#705869]">
              <span>{isHi ? 'आने-जाने का चार्ज' : 'Doorstep Visit & Inspection'}</span>
              <span className="text-pink-700 font-semibold">{isHi ? 'मुफ्त' : 'Free'}</span>
            </div>
            <div className="pt-2 border-t border-pink-100 flex justify-between font-bold text-[#1F121C] text-sm">
              <span>{isHi ? 'कुल राशि' : 'Total Amount'}</span>
              <span className="text-pink-600 font-extrabold">₹{totalPrice}</span>
            </div>
          </div>

          {/* Warranty & Cancellation Policy footnote */}
          <div className="flex items-center gap-2 text-xs text-[#705869]">
            <ShieldCheck className="w-4 h-4 text-pink-600 shrink-0" />
            <span>
              {isHi
                ? '30 दिन की मुफ्त री-वर्क वारंटी • कारीगर आने से पहले फ्री कैंसिलेशन।'
                : '30-Day Free Rework Warranty included • Free cancellation before arrival.'}
            </span>
          </div>

        </div>

        {/* Footer Action */}
        <div className="p-4 border-t border-pink-100 bg-white flex items-center justify-between">
          <div>
            <p className="text-xs text-pink-900/60 font-bold uppercase tracking-wider">
              {isHi ? 'कुल देय राशि' : 'Total Payable'}
            </p>
            <p className="text-lg font-extrabold text-[#1F121C]">₹{totalPrice}</p>
          </div>
          <button
            type="button"
            onClick={handleInitiateBooking}
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 disabled:bg-slate-300 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-md shadow-pink-500/20 hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98]"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{isHi ? 'ऑर्डर कन्फर्म हो रहा है...' : 'Confirming Order...'}</span>
              </>
            ) : paymentMethod === 'upi' ? (
              <>
                <QrCode className="w-4 h-4" />
                <span>{isHi ? `UPI से ₹${totalPrice} दें` : `Pay ₹${totalPrice} via UPI`}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{isHi ? 'ऑर्डर बुक करें' : 'Place Order'}</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Real Live UPI Gateway Modal */}
      {showUpiModal && (
        <RazorpayModal
          amount={totalPrice}
          serviceTitle={service.title}
          customerName={currentUser.name}
          customerPhone={currentUser.phone}
          onSuccess={handleUpiPaymentSuccess}
          onClose={() => setShowUpiModal(false)}
          onSwitchToPayAfterService={() => {
            setShowUpiModal(false);
            setPaymentMethod('pay_after_work');
            handleCreateBookingFinal('pay_after_work', 'pending');
          }}
        />
      )}

    </div>
  );
};
