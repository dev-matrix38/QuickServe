import React, { useState } from 'react';
import { CustomerUser } from '../types';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  RefreshCw,
  Headphones,
  Gift,
  MapPin,
  Wallet,
  Bell,
  Lightbulb,
  Info,
  LogOut,
  LogIn,
  Briefcase,
  ShieldCheck,
  MessageSquare,
  Phone,
  Sparkles,
  DownloadCloud,
  Check,
  X,
  Copy
} from 'lucide-react';
import { useBackHandler } from '../utils/backStack';

interface CleanProfileViewProps {
  currentUser: CustomerUser;
  activeCityZone: string;
  activeOrdersCount?: number;
  onLogout: () => void;
  onOpenLocationModal: () => void;
  onSwitchToPartnerPortal: () => void;
  onOpenAdminDesk?: () => void;
  onNavigateHome?: () => void;
  onNavigateOrders?: () => void;
}

export const CleanProfileView: React.FC<CleanProfileViewProps> = ({
  currentUser,
  activeCityZone,
  activeOrdersCount = 0,
  onLogout,
  onOpenLocationModal,
  onSwitchToPartnerPortal,
  onOpenAdminDesk,
  onNavigateHome,
  onNavigateOrders
}) => {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [activeSheet, setActiveSheet] = useState<
    null | 'complete_profile' | 'support' | 'gifts' | 'payments' | 'about' | 'notifications'
  >(null);
  const [profileNameDraft, setProfileNameDraft] = useState(currentUser.name || '');
  const [profileEmailDraft, setProfileEmailDraft] = useState(() => {
    try {
      return localStorage.getItem('quickserve_user_email') || '';
    } catch {
      return '';
    }
  });
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useBackHandler(showLogoutConfirm, () => setShowLogoutConfirm(false), 'profile-logout-confirm');
  useBackHandler(Boolean(activeSheet), () => setActiveSheet(null), 'profile-info-sheet');

  const isGuest =
    !currentUser.phone ||
    currentUser.phone.trim() === '' ||
    currentUser.id?.startsWith('guest') ||
    currentUser.name?.toLowerCase().includes('quickserve customer');

  const displayName = !isGuest && profileNameDraft ? profileNameDraft : !isGuest && currentUser.name ? currentUser.name : 'Guest User';
  const cleanDigits = (currentUser.phone || '').replace(/\D/g, '').slice(-10);
  const formattedPhone = cleanDigits.length === 10 ? `(+91) ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}` : 'Sign in to sync bookings';

  const doorstepAddress = (() => {
    try {
      const saved = localStorage.getItem('quickserve_doorstep_details');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.fullCompleteAddress || activeCityZone;
      }
    } catch {}
    return activeCityZone || 'No address set';
  })();

  const completionPct = (() => {
    let score = 40;
    if (!isGuest && currentUser.name && !currentUser.name.toLowerCase().includes('guest')) score += 20;
    if (activeCityZone) score += 20;
    if (profileEmailDraft.trim()) score += 20;
    return Math.min(100, score);
  })();

  const handleShareInvite = async () => {
    const shareText = `Book trusted Plumbers, Electricians & Home Cleaning in 15 mins on QuickServe! Use code QUICK100 for 50% off (upto ₹100): https://quickserve-3lhk.onrender.com`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'QuickServe Invite', text: shareText });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedCode('INVITE');
      setTimeout(() => setCopiedCode(null), 2200);
    } catch {}
  };

  const handleSaveProfile = () => {
    if (profileEmailDraft.trim()) {
      localStorage.setItem('quickserve_user_email', profileEmailDraft.trim());
    }
    if (profileNameDraft.trim() && !isGuest) {
      try {
        const updatedUser = { ...currentUser, name: profileNameDraft.trim() };
        localStorage.setItem('quickserve_user', JSON.stringify(updatedUser));
      } catch {}
    }
    setActiveSheet(null);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-12 animate-in fade-in duration-200">
      <div className="max-w-2xl mx-auto px-4 pt-3 space-y-5">
        
        {/* Top Header (< Account) matching Swish Image 3 */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (onNavigateHome ? onNavigateHome() : window.history.back())}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-90 text-slate-800 flex items-center justify-center transition-all cursor-pointer shrink-0"
            title="Back to Home"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight font-heading">
            Account
          </h1>
        </div>

        {/* User Profile Row (Mascot Avatar + Name + Phone + Complete profile >) */}
        <div className="flex items-center gap-4 pt-1">
          {/* Friendly Pink Mascot Avatar (Matches Swish's Cute Character Vibe in QuickServe Pink) */}
          <div className="w-16 h-16 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
            <svg viewBox="0 0 80 80" className="w-14 h-14" aria-hidden="true">
              <circle cx="40" cy="40" r="36" fill="#FCE7F3" />
              <path
                d="M40 12 C52 24 62 42 56 64 C48 68 32 68 24 64 C18 42 28 24 40 12 Z"
                fill="#EC4899"
              />
              <circle cx="33" cy="37" r="2.8" fill="#1F121C" />
              <circle cx="47" cy="37" r="2.8" fill="#1F121C" />
              <path
                d="M34 45 Q40 50 46 45"
                fill="none"
                stroke="#1F121C"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M55 28 Q63 22 65 30 Q60 35 54 35"
                fill="#F472B6"
              />
              <circle cx="24" cy="21" r="3" fill="#DB2777" />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 truncate font-heading">
                {displayName}
              </h2>
              {isGuest && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3 py-1 bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold rounded-full active:scale-95 transition-all flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Log In</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {formattedPhone} &bull; QuickServing since &apos;26
            </p>
            <button
              type="button"
              onClick={() => setActiveSheet('complete_profile')}
              className="mt-1 inline-flex items-center gap-0.5 text-xs font-bold text-amber-600 hover:text-amber-700 cursor-pointer active:scale-95 transition-transform"
            >
              <span>{completionPct}% &bull; {completionPct < 100 ? 'Complete profile' : 'Profile completed'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3 Quick-Action Tiles (My Orders | My Refunds | Help & Support) - Swish Image 3 */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => (onNavigateOrders ? onNavigateOrders() : onNavigateHome?.())}
            className="bg-[#F7F8FA] hover:bg-pink-50/60 active:scale-95 rounded-2xl p-3.5 text-left flex flex-col justify-between min-h-[92px] border border-slate-100 transition-all cursor-pointer relative"
          >
            <div className="flex justify-end w-full">
              <ShoppingBag className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              {activeOrdersCount > 0 && (
                <span className="inline-block mb-1 px-1.5 py-0.2 bg-[#E11D48] text-white text-[9px] font-bold rounded-full">
                  {activeOrdersCount} Live
                </span>
              )}
              <p className="text-[13px] font-bold text-slate-900 leading-tight">
                My<br />Orders
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onNavigateOrders ? onNavigateOrders() : setActiveSheet('payments'))}
            className="bg-[#F7F8FA] hover:bg-pink-50/60 active:scale-95 rounded-2xl p-3.5 text-left flex flex-col justify-between min-h-[92px] border border-slate-100 transition-all cursor-pointer"
          >
            <div className="flex justify-end w-full">
              <RefreshCw className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-[13px] font-bold text-slate-900 leading-tight">
              My<br />Refunds
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('support')}
            className="bg-[#F7F8FA] hover:bg-pink-50/60 active:scale-95 rounded-2xl p-3.5 text-left flex flex-col justify-between min-h-[92px] border border-slate-100 transition-all cursor-pointer"
          >
            <div className="flex justify-end w-full">
              <Headphones className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-[13px] font-bold text-slate-900 leading-tight">
              Help &amp;<br />Support
            </p>
          </button>
        </div>

        {/* Soft Pink Referral Banner (Swish Image 3 Style in Pink) */}
        <button
          type="button"
          onClick={handleShareInvite}
          className="w-full rounded-2xl bg-gradient-to-r from-[#FFF1F5] via-[#FFE4EC] to-[#FCE7F3] border border-pink-100 px-4 py-3.5 flex items-center justify-between gap-3 text-left relative overflow-hidden active:scale-[0.99] transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 z-10">
            <div className="w-11 h-11 rounded-xl bg-white/90 border border-pink-100 flex items-center justify-center shrink-0 shadow-2xs text-[#E11D48]">
              <Gift className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-black text-[#9D174D] tracking-tight leading-tight">
                GET ₹250 + <span className="text-[#E11D48]">FREE Service Credit</span>
              </p>
              <p className="text-[11px] font-medium text-slate-600 mt-0.5">
                {copiedCode === 'INVITE' ? 'Invite link copied! Share with friends ✓' : 'Invite your friends to QuickServe'}
              </p>
            </div>
          </div>

          <span className="text-3xl font-black text-[#EC4899]/15 select-none pointer-events-none hidden xs:block">
            ₹250
          </span>

          <div className="w-7 h-7 rounded-full bg-[#E11D48] text-white flex items-center justify-center shrink-0 shadow-xs z-10">
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>

        {/* Minimal List Navigation Items (Swish Image 3 Exact Rows) */}
        <div className="pt-1 divide-y divide-slate-100/90">
          <button
            type="button"
            onClick={() => setActiveSheet('gifts')}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <Gift className="w-[18px] h-[18px] text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">QuickServe Gifts &amp; Offers</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={onOpenLocationModal}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer gap-3"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <MapPin className="w-[18px] h-[18px] text-slate-500 shrink-0" />
              <div className="text-left min-w-0">
                <span className="text-sm font-semibold text-slate-800 block">Saved address</span>
                <span className="text-[11px] text-slate-400 truncate block max-w-[230px]">
                  {doorstepAddress}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('payments')}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <Wallet className="w-[18px] h-[18px] text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">Payment methods</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('notifications')}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <Bell className="w-[18px] h-[18px] text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">Notifications</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onSwitchToPartnerPortal()}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <Briefcase className="w-[18px] h-[18px] text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">Partner Hub &amp; Work</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => (onOpenAdminDesk ? onOpenAdminDesk() : onSwitchToPartnerPortal())}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <ShieldCheck className="w-[18px] h-[18px] text-[#E11D48]" />
              <span className="text-sm font-semibold text-slate-800">Admin Console</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <a
            href="https://wa.me/919570151834?text=Hi%20QuickServe%2C%20I%20want%20to%20suggest%20a%20new%20home%20service"
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <Lightbulb className="w-[18px] h-[18px] text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">Suggest a service</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </a>

          <button
            type="button"
            onClick={() => setActiveSheet('about')}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-pink-50/40 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <Info className="w-[18px] h-[18px] text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">About &amp; App Update</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => (isGuest ? onLogout() : setShowLogoutConfirm(true))}
            className="w-full py-3.5 px-1 flex items-center justify-between hover:bg-slate-50/70 active:bg-rose-50/50 rounded-lg transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              {isGuest ? (
                <LogIn className="w-[18px] h-[18px] text-[#E11D48]" />
              ) : (
                <LogOut className="w-[18px] h-[18px] text-slate-500" />
              )}
              <span className={`text-sm font-semibold ${isGuest ? 'text-[#E11D48]' : 'text-slate-800'}`}>
                {isGuest ? 'Log in' : 'Log out'}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Bottom Subtle Faded Brand Mark like Swish Image 3 */}
        <div className="pt-4 pb-2 text-center select-none">
          <div className="inline-flex items-start justify-center text-slate-300 font-black text-xl tracking-tight lowercase font-heading">
            <Sparkles className="w-3.5 h-3.5 mr-0.5 mt-0.5 text-slate-300" />
            <span>quickserve</span>
          </div>
          <p className="text-[11px] font-semibold text-slate-300 mt-0.5">5.3.0</p>
        </div>
      </div>

      {/* Info Bottom Sheet Modal (Profile Edit / Support / Gifts / Payments / About / Notifications) */}
      {activeSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setActiveSheet(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-[max(env(safe-area-inset-bottom,0px),20px)] shadow-2xl space-y-4 animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 font-heading">
                {activeSheet === 'complete_profile' && 'Complete your profile'}
                {activeSheet === 'support' && 'Help & Support'}
                {activeSheet === 'gifts' && 'QuickServe Offers & Credits'}
                {activeSheet === 'payments' && 'Payment Methods'}
                {activeSheet === 'notifications' && 'Notification Settings'}
                {activeSheet === 'about' && 'About QuickServe'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeSheet === 'complete_profile' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profileNameDraft}
                    onChange={(e) => setProfileNameDraft(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email (for PDF Invoices)</label>
                  <input
                    type="email"
                    value={profileEmailDraft}
                    onChange={(e) => setProfileEmailDraft(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="w-full py-3 bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Details</span>
                </button>
              </div>
            )}

            {activeSheet === 'support' && (
              <div className="space-y-2.5">
                <a
                  href="https://wa.me/919570151834?text=Hi%20QuickServe%20Team%2C%20I%20need%20help%20with%20my%20booking"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full p-3.5 rounded-2xl border border-slate-200 hover:bg-pink-50/40 flex items-center justify-between text-sm font-semibold text-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                    Chat on WhatsApp Support
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </a>
                <a
                  href="tel:+919570151834"
                  className="w-full p-3.5 rounded-2xl border border-slate-200 hover:bg-pink-50/40 flex items-center justify-between text-sm font-semibold text-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#E11D48]" />
                    Call +91 95701 51834
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </a>
              </div>
            )}

            {activeSheet === 'gifts' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#E11D48] uppercase">Active Coupon</p>
                    <p className="text-base font-black text-slate-900 mt-0.5">QUICK100</p>
                    <p className="text-xs text-slate-600">50% OFF up to ₹100 above ₹149</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText('QUICK100');
                      setCopiedCode('QUICK100');
                      setTimeout(() => setCopiedCode(null), 2000);
                    }}
                    className="px-3 py-1.5 bg-[#E11D48] text-white text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedCode === 'QUICK100' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeSheet === 'payments' && (
              <div className="space-y-2 text-xs text-slate-600">
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <span className="font-bold text-slate-900">Pay After Service (Cash / UPI)</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 font-bold rounded-full">Default</span>
                </div>
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                  <span className="font-semibold text-slate-800">UPI Apps (GPay, PhonePe, Paytm)</span>
                  <span className="text-[#E11D48] font-bold">Instant</span>
                </div>
              </div>
            )}

            {activeSheet === 'notifications' && (
              <div className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">Booking &amp; Partner Alerts</p>
                  <p className="text-xs text-slate-500">Live ETA, arrival OTP &amp; payment updates</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifEnabled(!notifEnabled)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    notifEnabled ? 'bg-[#E11D48] text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {notifEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            )}

            {activeSheet === 'about' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  QuickServe delivers Aadhaar-verified plumbers, electricians, appliance technicians &amp; home cleaners in 15 minutes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = 'https://quickserve-3lhk.onrender.com/download-apk';
                  }}
                  className="w-full py-3 bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <DownloadCloud className="w-4 h-4" />
                  <span>Check &amp; Download Latest APK (v5.3)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-slate-200 p-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-[#E11D48] flex items-center justify-center mx-auto">
              <LogOut className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Confirm Logout?</h3>
              <p className="text-xs text-slate-500 mt-1">
                You will need to verify your phone number with OTP to log back in.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl active:scale-95 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="flex-1 py-2.5 px-3 bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
