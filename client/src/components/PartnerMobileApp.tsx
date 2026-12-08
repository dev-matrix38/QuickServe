import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Booking, Professional, ServiceCategory } from '../types';
import {
  API_BASE,
  sendOtp,
  sendWhatsAppOtp,
  partnerVerifyOtp,
  togglePartnerAvailability,
  getPartnerAuthHeaders,
  setPartnerToken,
  clearPartnerToken,
  fetchWithTimeout
} from '../api';
import {
  Briefcase,
  Wallet,
  User,
  MapPin,
  Phone,
  Navigation,
  RefreshCw,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ArrowRight,
  Lock,
  UploadCloud,
  Camera,
  Check,
  Star,
  LogOut,
  MessageCircle,
  Sparkles,
  X
} from 'lucide-react';
import { useBackHandler } from '../utils/backStack';
import { playDoorbellChime } from '../utils/sound';

interface PartnerMobileAppProps {
  categories: ServiceCategory[];
  onBackToCustomer?: () => void;
}

const apiUrl = (path: string) => {
  const base = API_BASE.replace(/\/api\/?$/, '');
  const cleanPath = path.replace(/^\/?(api\/)?/, '');
  return `${base}/api/${cleanPath}`;
};

const TRADE_OPTIONS = [
  { id: 'cat-electrician', name: 'Electrician / Inverter / CCTV' },
  { id: 'cat-plumber', name: 'Plumber / Water Motor / Tanki Clean' },
  { id: 'cat-labour', name: 'Labour Chowk (Mazdoor / Raj Mistri / Thekedar)' },
  { id: 'cat-carpenter', name: 'Carpenter (Badhai)' },
  { id: 'cat-painter', name: 'House Painter & Wall Putty' },
  { id: 'cat-ac-repair', name: 'AC, Fridge & Appliance Tech' },
  { id: 'cat-ro', name: 'RO Water Purifier Tech' },
  { id: 'cat-maid', name: 'Maid & Home Cleaning' },
  { id: 'cat-packers', name: 'Moving, Shifting & Tempo' },
  { id: 'cat-cook', name: 'Home Cook' }
];

export const PartnerMobileApp: React.FC<PartnerMobileAppProps> = ({
  categories,
  onBackToCustomer
}) => {
  // Active Partner Session
  const [partnerProfile, setPartnerProfile] = useState<Professional | null>(() => {
    try {
      const saved = localStorage.getItem('quickserve_active_partner');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  // Auth / Onboarding Flow (phone -> otp -> register)
  const [authStep, setAuthStep] = useState<'phone' | 'otp' | 'register'>('phone');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [hintOtp, setHintOtp] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [isSendingAuth, setIsSendingAuth] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const otpInputRef = useRef<HTMLInputElement>(null);

  // Onboarding KYC Form State (shown only for new unregistered partners)
  const [fullName, setFullName] = useState('');
  const [serviceId, setServiceId] = useState('cat-electrician');
  const [experienceYears, setExperienceYears] = useState('3');
  const [isThekedar, setIsThekedar] = useState(false);
  const [teamSize, setTeamSize] = useState('4');
  const [locality, setLocality] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarFrontDoc, setAadhaarFrontDoc] = useState('');
  const [aadhaarBackDoc, setAadhaarBackDoc] = useState('');
  const [selfieDoc, setSelfieDoc] = useState('');
  const [declarationAgreed, setDeclarationAgreed] = useState(true);
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);
  const [regError, setRegError] = useState('');

  // Dashboard Tabs + History
  const [activeTab, setActiveTab] = useState<'jobs' | 'earnings' | 'account'>('jobs');
  const [tabHistory, setTabHistory] = useState<Array<'jobs' | 'earnings' | 'account'>>([]);
  const [jobs, setJobs] = useState<Booking[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isTogglingDuty, setIsTogglingDuty] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  // Start / Complete OTP Modal State
  const [otpModal, setOtpModal] = useState<{
    job: Booking;
    mode: 'start' | 'complete';
  } | null>(null);
  const [jobOtpInput, setJobOtpInput] = useState('');
  const [jobOtpError, setJobOtpError] = useState('');
  const [isVerifyingJobOtp, setIsVerifyingJobOtp] = useState(false);

  // Wallet Dues Settlement State
  const [settleUtr, setSettleUtr] = useState('');
  const [isSettlingDues, setIsSettlingDues] = useState(false);

  // Logout Confirm
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const showToast = (text: string, isError = false) => {
    setToastMsg({ text, isError });
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Multi-Step LIFO Back-Stack Registration
  useBackHandler(
    !partnerProfile && authStep === 'otp',
    () => {
      setAuthStep('phone');
      setOtpCode('');
      setAuthError('');
    },
    'partner-auth-otp'
  );
  useBackHandler(
    !partnerProfile && authStep === 'register',
    () => {
      setAuthStep('phone');
      setRegError('');
    },
    'partner-auth-register'
  );
  useBackHandler(
    Boolean(partnerProfile) && (tabHistory.length > 0 || activeTab !== 'jobs'),
    () => {
      if (tabHistory.length > 0) {
        const prev = tabHistory[tabHistory.length - 1];
        setTabHistory((h) => h.slice(0, -1));
        setActiveTab(prev);
      } else {
        setActiveTab('jobs');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    'partner-mobile-tab'
  );
  useBackHandler(Boolean(otpModal), () => setOtpModal(null), 'partner-mobile-job-otp');
  useBackHandler(showLogoutConfirm, () => setShowLogoutConfirm(false), 'partner-mobile-logout');

  // Double-tap back exit protection at root Jobs screen
  useEffect(() => {
    let lastBack = 0;
    const onRootBack = (e: Event) => {
      if (onBackToCustomer) return;
      const now = Date.now();
      if (now - lastBack > 2000) {
        lastBack = now;
        e.preventDefault();
        showToast('Press back again to exit QuickServe Partner');
      }
    };
    window.addEventListener('quickserve:back', onRootBack);
    return () => window.removeEventListener('quickserve:back', onRootBack);
  }, [onBackToCustomer]);

  // Countdown timer on OTP step
  useEffect(() => {
    if (authStep !== 'otp' || resendSeconds <= 0) return;
    const t = setInterval(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [authStep, resendSeconds]);

  const navigateTab = (next: 'jobs' | 'earnings' | 'account') => {
    if (next === activeTab) return;
    if (next === 'jobs') {
      setTabHistory([]);
      setActiveTab('jobs');
    } else {
      setTabHistory((prev) => [...prev.slice(-10), activeTab]);
      setActiveTab(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fetch Partner Jobs & Sync Latest Profile
  const fetchPartnerJobs = async () => {
    if (!partnerProfile) return;
    setIsLoadingJobs(true);
    try {
      const headers = getPartnerAuthHeaders();
      const res = await fetch(
        apiUrl(`/bookings?pro_id=${encodeURIComponent(partnerProfile.id)}`),
        { headers }
      );
      if (res.ok) {
        const list: Booking[] = await res.json();
        const filtered = list.filter(
          (b) =>
            b.professional_id === partnerProfile.id ||
            b.service_id === partnerProfile.service_id ||
            b.status === 'requested' ||
            b.status === 'confirmed'
        );
        setJobs(filtered);
      }
    } catch (err) {
      console.warn('Could not load jobs:', err);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const refreshPartnerProfile = async (silent = false) => {
    if (!partnerProfile) return;
    if (!silent) setIsCheckingStatus(true);
    try {
      const res = await fetch(apiUrl(`/professionals/${encodeURIComponent(partnerProfile.id)}`), {
        headers: getPartnerAuthHeaders()
      });
      if (res.ok) {
        const updated: Professional = await res.json();
        setPartnerProfile(updated);
        localStorage.setItem('quickserve_active_partner', JSON.stringify(updated));
        if (!silent) {
          showToast(
            updated.verification_state === 'verified'
              ? 'Account verified & active!'
              : 'Status synced: Review in progress'
          );
        }
      }
    } catch {
      if (!silent) showToast('Could not reach server right now', true);
    } finally {
      if (!silent) setIsCheckingStatus(false);
    }
  };

  // Pre-warm backend server on launch so Render cold start completes before OTP tap
  useEffect(() => {
    fetch(apiUrl('/app-version')).catch(() => {});
  }, []);

  useEffect(() => {
    if (!partnerProfile) return;
    fetchPartnerJobs();
    refreshPartnerProfile(true);
    const poll = setInterval(() => {
      fetchPartnerJobs();
    }, 20000);
    return () => clearInterval(poll);
  }, [partnerProfile?.id]);

  // Auth Step 1: Send OTP
  const handleSendAuthOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setAuthError('Please enter a valid 10-digit mobile number');
      return;
    }

    setIsSendingAuth(true);
    try {
      const res = await sendOtp(cleanPhone);
      if (res?.demo_otp) setHintOtp(String(res.demo_otp));
      setAuthStep('otp');
      setOtpCode('');
      setResendSeconds(30);
      setTimeout(() => otpInputRef.current?.focus(), 150);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to send verification code');
    } finally {
      setIsSendingAuth(false);
    }
  };

  // Auth Step 2: Verify Partner OTP -> Existing Profile OR New KYC Onboarding
  const handleVerifyAuthOtp = async (overrideCode?: string) => {
    const code = (overrideCode ?? otpCode).replace(/\D/g, '').slice(0, 4);
    setAuthError('');
    if (code.length !== 4) {
      setAuthError('Please enter the 4-digit verification code');
      return;
    }

    setIsSendingAuth(true);
    try {
      const res = await partnerVerifyOtp(phone, code);
      if (res.registered && res.professional) {
        setPartnerProfile(res.professional);
        localStorage.setItem('quickserve_active_partner', JSON.stringify(res.professional));
        playDoorbellChime();
      } else {
        setAuthStep('register');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Incorrect verification code');
    } finally {
      setIsSendingAuth(false);
    }
  };

  const handleSendWhatsAppOtp = async () => {
    if (isSendingWhatsApp || isSendingAuth) return;
    setIsSendingWhatsApp(true);
    setAuthError('');
    setAuthNotice('');
    try {
      const clean = phone.replace(/\D/g, '').slice(-10);
      const res = await sendWhatsAppOtp(clean);
      if (res?.otp) setHintOtp(String(res.otp));
      setResendSeconds(30);
      if (res?.automated) {
        setAuthNotice('OTP sent directly on WhatsApp.');
      } else if (res?.whatsapp_url) {
        setAuthNotice('WhatsApp opened with verification OTP.');
        window.open(res.whatsapp_url, '_blank');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Could not send WhatsApp OTP');
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  // File Upload Helper (Compresses / Converts photo for clean fast KYC upload)
  const handleDocUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setRegError('Photo size must be under 6 MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
        setRegError('');
      }
    };
    reader.readAsDataURL(file);
  };

  // New Partner Registration Submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    if (!fullName.trim() || fullName.trim().length < 2) {
      setRegError('Please enter your full legal name');
      return;
    }
    if (cleanPhone.length !== 10) {
      setRegError('Valid 10-digit mobile number is required');
      return;
    }
    if (cleanAadhaar.length !== 12) {
      setRegError('Please enter a valid 12-digit Aadhaar number');
      return;
    }
    if (!aadhaarFrontDoc || !selfieDoc) {
      setRegError('Please upload Aadhaar Front photo & Live Selfie to verify identity');
      return;
    }

    setIsSubmittingReg(true);
    try {
      const res = await fetchWithTimeout(
        apiUrl('/professionals/register'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: fullName.trim(),
            phone: `+91 ${cleanPhone}`,
            service_id: serviceId,
            service_name: TRADE_OPTIONS.find((t) => t.id === serviceId)?.name || 'Local Service Pro',
            experience_years: Number(experienceYears) || 2,
            is_thekedar: isThekedar,
            team_size: isThekedar ? Math.max(2, Math.min(25, Number(teamSize) || 4)) : 1,
            locality: locality.trim() || 'Naokothi / Begusarai',
            aadhaar_number: cleanAadhaar,
            aadhaar_front_doc: aadhaarFrontDoc,
            aadhaar_back_doc: aadhaarBackDoc || aadhaarFrontDoc,
            aadhaar_doc: aadhaarFrontDoc,
            selfie_doc: selfieDoc,
            emergency_contact: '+91 95701 51834',
            non_medical_declaration: declarationAgreed
          })
        },
        45000
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.professional) {
        throw new Error(data.error || 'Could not submit application');
      }

      if (data.token) setPartnerToken(data.token);
      setPartnerProfile(data.professional);
      localStorage.setItem('quickserve_active_partner', JSON.stringify(data.professional));
      playDoorbellChime();
      showToast('KYC submitted! Verification in progress.');
    } catch (err: any) {
      setRegError(err.message || 'Submission failed. Please check internet connection.');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // Online / Offline Duty Toggle
  const handleToggleDuty = async () => {
    if (!partnerProfile || isTogglingDuty) return;
    if (partnerProfile.verification_state !== 'verified') {
      showToast('Account must be verified by Admin before going Online', true);
      return;
    }
    setIsTogglingDuty(true);
    try {
      const res = await togglePartnerAvailability(partnerProfile.id, !partnerProfile.is_available);
      const updatedPro = res.professional || { ...partnerProfile, is_available: res.is_available };
      setPartnerProfile(updatedPro);
      localStorage.setItem('quickserve_active_partner', JSON.stringify(updatedPro));
      playDoorbellChime();
      showToast(res.is_available ? 'You are now ON DUTY for bookings' : 'You are now OFF DUTY');
    } catch (err: any) {
      showToast(err.message || 'Failed to update duty status', true);
    } finally {
      setIsTogglingDuty(false);
    }
  };

  // Accept Incoming Job
  const handleAcceptJob = async (job: Booking) => {
    if (!partnerProfile) return;
    if (partnerProfile.verification_state !== 'verified') {
      showToast('Verification pending — cannot accept jobs yet', true);
      return;
    }
    if (!partnerProfile.is_available) {
      showToast('Switch ON DUTY first to accept jobs', true);
      return;
    }

    try {
      const res = await fetch(apiUrl(`/bookings/${job.id}/status`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPartnerAuthHeaders()
        },
        body: JSON.stringify({
          status: 'partner_assigned',
          professional_id: partnerProfile.id,
          professional_name: partnerProfile.name,
          professional_phone: partnerProfile.phone
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Could not accept job', true);
        return;
      }
      playDoorbellChime();
      showToast(`Job #${job.booking_reference} accepted!`);
      await fetchPartnerJobs();
    } catch {
      showToast('Network error accepting job', true);
    }
  };

  // Verify Start OTP or Complete Job OTP
  const handleSubmitJobOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpModal || !partnerProfile) return;
    const cleanOtp = jobOtpInput.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 4) {
      setJobOtpError('Please enter the customer 4-digit OTP');
      return;
    }

    setIsVerifyingJobOtp(true);
    setJobOtpError('');
    try {
      const endpoint =
        otpModal.mode === 'start'
          ? `/bookings/${otpModal.job.id}/verify-start-otp`
          : `/bookings/${otpModal.job.id}/verify-complete-otp`;

      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPartnerAuthHeaders()
        },
        body: JSON.stringify({ otp: cleanOtp })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Incorrect OTP. Check with customer.');
      }

      playDoorbellChime();
      showToast(
        otpModal.mode === 'start'
          ? 'Start OTP verified! Service in progress.'
          : 'Job completed & earnings updated!'
      );
      setOtpModal(null);
      setJobOtpInput('');
      await fetchPartnerJobs();
      await refreshPartnerProfile(true);
    } catch (err: any) {
      setJobOtpError(err.message || 'Verification failed');
    } finally {
      setIsVerifyingJobOtp(false);
    }
  };

  // Direct Complete Fallback when job has no completion OTP configured
  const handleCompleteWithoutOtp = async (job: Booking) => {
    if (!partnerProfile) return;
    try {
      const res = await fetch(apiUrl(`/bookings/${job.id}/status`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPartnerAuthHeaders()
        },
        body: JSON.stringify({
          status: 'completed',
          professional_id: partnerProfile.id
        })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to mark complete');
      }
      playDoorbellChime();
      showToast(`Job #${job.booking_reference} completed!`);
      await fetchPartnerJobs();
      await refreshPartnerProfile(true);
    } catch (err: any) {
      showToast(err.message || 'Error completing job', true);
    }
  };

  // Settle Negative Cash Commission Dues via UPI UTR
  const handleSettleDues = async (amount: number) => {
    if (!partnerProfile) return;
    const clean = settleUtr.replace(/\D/g, '').trim();
    if (clean.length !== 12) {
      showToast('Enter valid 12-digit UPI Ref / UTR number', true);
      return;
    }

    setIsSettlingDues(true);
    try {
      const res = await fetch(apiUrl(`/professionals/${partnerProfile.id}/settle-dues`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPartnerAuthHeaders()
        },
        body: JSON.stringify({ amount, upi_utr: clean })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Dues settlement failed');
      }
      setPartnerProfile(data.professional);
      localStorage.setItem('quickserve_active_partner', JSON.stringify(data.professional));
      setSettleUtr('');
      playDoorbellChime();
      showToast(`₹${amount} settled! Account active.`);
    } catch (err: any) {
      showToast(err.message || 'Settlement failed', true);
    } finally {
      setIsSettlingDues(false);
    }
  };

  const handleLogout = () => {
    clearPartnerToken();
    localStorage.removeItem('quickserve_active_partner');
    setPartnerProfile(null);
    setAuthStep('phone');
    setPhone('');
    setOtpCode('');
    setShowLogoutConfirm(false);
  };

  // Partition Jobs into Assigned Active vs Open Requests
  const activeAssignedJobs = useMemo(() => {
    if (!partnerProfile) return [];
    return jobs.filter(
      (b) =>
        b.professional_id === partnerProfile.id &&
        b.status !== 'completed' &&
        b.status !== 'cancelled' &&
        b.status !== 'refunded'
    );
  }, [jobs, partnerProfile]);

  const availableNewJobs = useMemo(() => {
    if (!partnerProfile) return [];
    return jobs.filter(
      (b) =>
        (b.status === 'requested' || b.status === 'confirmed') &&
        b.professional_id !== partnerProfile.id
    );
  }, [jobs, partnerProfile]);

  const tradeChoices = useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.slice(0, 8).map((c) => ({ id: c.id, name: c.name }));
    }
    return TRADE_OPTIONS;
  }, [categories]);

  const formatTimer = (secs: number) => `0:${secs < 10 ? `0${secs}` : secs}`;
  const formatAadhaar = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 12);
    return (raw.match(/[\s\S]{1,4}/g) || []).join(' ');
  };

  /* ===================================================================== */
  /* UNAUTHENTICATED PARTNER LOGIN / KYC ONBOARDING FLOW                   */
  /* ===================================================================== */
  if (!partnerProfile) {
    if (authStep === 'phone') {
      const ready = phone.length === 10;
      return (
        <div className="min-h-screen min-h-[100dvh] bg-white flex flex-col max-w-md mx-auto justify-between animate-in fade-in duration-200">
          {/* Top Clean Slate + Hot Pink Brand Hero */}
          <div className="bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white px-5 pt-5 pb-12 rounded-b-[32px] relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-[#E11D48]/20 blur-xl pointer-events-none" />
            <div className="flex items-center justify-between">
              {onBackToCustomer ? (
                <button
                  type="button"
                  onClick={onBackToCustomer}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                  title="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              ) : (
                <div className="w-9" />
              )}
              <span className="px-3 py-1 rounded-full bg-[#E11D48]/20 border border-[#E11D48]/40 text-pink-200 text-[10px] font-black tracking-wider uppercase">
                Partner App
              </span>
            </div>

            <div className="mt-7 text-center space-y-2">
              <div className="inline-flex items-start justify-center">
                <Sparkles className="w-4 h-4 text-[#EC4899] mr-0.5 mt-0.5" />
                <span className="text-3xl font-black tracking-tight lowercase font-heading text-white">
                  quickserve
                </span>
              </div>
              <h1 className="text-xl font-extrabold text-white pt-1 font-heading">
                Work on your schedule, earn daily
              </h1>
              <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                Verified jobs for Plumbers, Electricians, Cleaners &amp; Home Experts with instant UPI payouts.
              </p>
            </div>
          </div>

          {/* Bottom Login Form */}
          <div className="flex-1 px-5 pt-7 pb-[max(env(safe-area-inset-bottom,0px),24px)] flex flex-col justify-between">
            <form onSubmit={handleSendAuthOtp} className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 font-heading">
                  Partner Login / Register
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your 10-digit mobile number to continue
                </p>
              </div>

              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-2 text-xs text-rose-700 font-medium">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                  {phone.length === 10 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setAuthStep('register');
                      }}
                      className="text-[11px] font-extrabold text-[#E11D48] underline cursor-pointer"
                    >
                      Continue to Direct KYC Registration &rarr;
                    </button>
                  )}
                </div>
              )}

              <div className="bg-[#F3F4F6] focus-within:bg-white focus-within:ring-2 focus-within:ring-pink-500/20 border border-transparent focus-within:border-[#E11D48] rounded-2xl px-4 py-3.5 flex items-center gap-2 transition-all">
                <span className="text-[15px] font-bold text-slate-700 shrink-0">+91 -</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    setAuthError('');
                  }}
                  placeholder="Enter mobile number"
                  className="w-full bg-transparent text-[15px] font-semibold text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!ready || isSendingAuth}
                className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${
                  ready
                    ? 'bg-gradient-to-r from-[#E11D48] to-[#EC4899] text-white shadow-lg shadow-pink-500/25'
                    : 'bg-[#CBD5E1] text-white cursor-not-allowed'
                }`}
              >
                {isSendingAuth ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <span>Continue</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const clean = phone.replace(/\D/g, '').slice(-10);
                  if (clean.length !== 10) {
                    setAuthError('Enter your 10-digit mobile number first');
                    return;
                  }
                  setAuthError('');
                  setAuthStep('register');
                }}
                className="w-full py-2.5 text-xs font-bold text-[#E11D48] hover:underline text-center cursor-pointer"
              >
                New Partner? Fill Aadhaar KYC directly &rarr;
              </button>
            </form>

            <p className="text-[11px] text-slate-400 text-center pt-6">
              100% Aadhaar Verified Partner Network &bull; Zero Joining Fee
            </p>
          </div>
        </div>
      );
    }

    if (authStep === 'otp') {
      const ready = otpCode.length === 4;
      return (
        <div className="min-h-screen min-h-[100dvh] bg-white flex flex-col max-w-md mx-auto px-5 pt-4 pb-8 animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-6">
            <button
              type="button"
              onClick={() => {
                setAuthStep('phone');
                setOtpCode('');
                setAuthError('');
              }}
              className="w-9 h-9 rounded-full bg-[#F3F4F6] hover:bg-slate-200 text-slate-800 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="px-3.5 py-1 rounded-full border border-pink-200 text-[11px] font-black text-[#E11D48] uppercase tracking-wide">
              Partner Verification
            </div>
            <div className="w-9" />
          </div>

          <div className="space-y-1 mb-5">
            <h2 className="text-base font-semibold text-slate-900">
              A verification code has been sent to
            </h2>
            <p className="text-base font-extrabold text-[#E11D48]">+91 - {phone}</p>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authNotice && !authError && (
            <div className="mb-4 p-2.5 bg-pink-50 border border-pink-100 rounded-xl text-xs text-[#9D174D] font-semibold text-center">
              {authNotice}
            </div>
          )}

          <div
            onClick={() => otpInputRef.current?.focus()}
            className="relative w-full h-14 bg-[#F3F4F6] focus-within:bg-white border border-transparent focus-within:border-[#E11D48] rounded-2xl flex items-center justify-around px-6 cursor-text"
          >
            <input
              ref={otpInputRef}
              type="tel"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              value={otpCode}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 4);
                setOtpCode(v);
                setAuthError('');
                if (v.length === 4) handleVerifyAuthOtp(v);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-text"
            />
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="w-10 flex items-center justify-center">
                {otpCode[idx] ? (
                  <span className="text-xl font-black text-slate-900">{otpCode[idx]}</span>
                ) : (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      otpCode.length === idx ? 'bg-[#E11D48] animate-pulse' : 'bg-slate-400/75'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {hintOtp && (
            <div className="mt-3 px-3 py-2 bg-pink-50 border border-pink-100 rounded-xl flex items-center justify-between text-xs text-[#9D174D]">
              <span>
                Code: <strong className="font-mono font-bold">{hintOtp}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  const code = hintOtp.slice(0, 4);
                  setOtpCode(code);
                  handleVerifyAuthOtp(code);
                }}
                className="px-2.5 py-1 bg-[#E11D48] text-white rounded-lg text-[11px] font-bold cursor-pointer"
              >
                Auto-fill
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => handleVerifyAuthOtp()}
            disabled={!ready || isSendingAuth}
            className={`w-full mt-5 py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
              ready
                ? 'bg-gradient-to-r from-[#E11D48] to-[#EC4899] text-white shadow-lg shadow-pink-500/25'
                : 'bg-[#CBD5E1] text-white cursor-not-allowed'
            }`}
          >
            {isSendingAuth ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Continue</span>
            )}
          </button>

          <div className="mt-6 flex flex-col items-center space-y-3">
            <p className="text-xs text-slate-500 font-medium">
              {resendSeconds > 0 ? (
                <>
                  Resend OTP in <span className="font-bold text-[#E11D48]">{formatTimer(resendSeconds)}</span>
                </>
              ) : (
                'Resend OTP via'
              )}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => handleSendAuthOtp()}
                disabled={resendSeconds > 0 || isSendingAuth}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 disabled:opacity-50 cursor-pointer"
              >
                SMS
              </button>
              <button
                type="button"
                onClick={handleSendWhatsAppOtp}
                disabled={isSendingWhatsApp}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 disabled:opacity-50 cursor-pointer"
              >
                {isSendingWhatsApp ? 'Sending...' : 'Whatsapp'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Step 'register': Clean 1-Screen Partner KYC Registration
    return (
      <div className="min-h-screen bg-white flex flex-col max-w-md mx-auto animate-in fade-in duration-200">
        <div className="px-4 pt-4 pb-3 border-b border-slate-100 flex items-center gap-3 sticky top-0 bg-white z-20">
          <button
            type="button"
            onClick={() => setAuthStep('phone')}
            className="w-9 h-9 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-slate-900 font-heading">
              Partner KYC Onboarding
            </h1>
            <p className="text-[11px] text-slate-500">One-time verification for +91 {phone}</p>
          </div>
        </div>

        <form onSubmit={handleRegisterSubmit} className="p-4 space-y-4 pb-10">
          {regError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
              <span>{regError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name (As per Aadhaar) *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rajesh Kumar"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Primary Trade *</label>
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#E11D48]"
              >
                {TRADE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={40}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-pink-50/50 border border-pink-100 space-y-2.5">
            <label className="block text-xs font-bold text-slate-800">
              Work Type (Mistri or Thekedar Team)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsThekedar(false)}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  !isThekedar
                    ? 'bg-[#E11D48] text-white border-[#E11D48] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Single Mistri / Worker
              </button>
              <button
                type="button"
                onClick={() => setIsThekedar(true)}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isThekedar
                    ? 'bg-[#E11D48] text-white border-[#E11D48] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Thekedar (Team Supply)
              </button>
            </div>
            {isThekedar && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  How many workers/helpers can you send together?
                </label>
                <input
                  type="number"
                  min={2}
                  max={25}
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:border-[#E11D48]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Service Area / City *</label>
            <input
              type="text"
              required
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Naokothi, Begusarai or Bakhri"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">12-Digit Aadhaar Number *</label>
            <input
              type="tel"
              inputMode="numeric"
              required
              value={formatAadhaar(aadhaarNumber)}
              onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="XXXX XXXX XXXX"
              className="w-full px-3.5 py-2.5 text-sm font-mono tracking-wider bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>

          {/* 3 Clean KYC Photo Slots: Aadhaar Front, Back, Live Selfie */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-700">Verification Photos *</label>
            <div className="grid grid-cols-3 gap-2">
              <label className="p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-[#E11D48] text-center cursor-pointer flex flex-col items-center justify-center gap-1 min-h-[86px]">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleDocUpload(e, setAadhaarFrontDoc)}
                />
                {aadhaarFrontDoc ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <UploadCloud className="w-5 h-5 text-[#E11D48]" />
                )}
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  {aadhaarFrontDoc ? 'Front Saved' : 'Aadhaar Front'}
                </span>
              </label>

              <label className="p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-[#E11D48] text-center cursor-pointer flex flex-col items-center justify-center gap-1 min-h-[86px]">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleDocUpload(e, setAadhaarBackDoc)}
                />
                {aadhaarBackDoc ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <UploadCloud className="w-5 h-5 text-slate-500" />
                )}
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  {aadhaarBackDoc ? 'Back Saved' : 'Aadhaar Back'}
                </span>
              </label>

              <label className="p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-[#E11D48] text-center cursor-pointer flex flex-col items-center justify-center gap-1 min-h-[86px]">
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={(e) => handleDocUpload(e, setSelfieDoc)}
                />
                {selfieDoc ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Camera className="w-5 h-5 text-[#E11D48]" />
                )}
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  {selfieDoc ? 'Selfie Saved' : 'Live Selfie'}
                </span>
              </label>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={declarationAgreed}
              onChange={(e) => setDeclarationAgreed(e.target.checked)}
              className="mt-0.5 accent-[#E11D48]"
            />
            <span>
              I confirm my ID details are genuine and agree to provide honest doorstep service without medical procedures.
            </span>
          </label>

          <button
            type="submit"
            disabled={isSubmittingReg || !declarationAgreed}
            className="w-full py-3.5 bg-gradient-to-r from-[#E11D48] to-[#EC4899] text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmittingReg ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Submitting KYC...</span>
              </>
            ) : (
              <span>Submit &amp; Join QuickServe</span>
            )}
          </button>
        </form>
      </div>
    );
  }

  /* ===================================================================== */
  /* LOGGED-IN PARTNER DASHBOARD (JOBS | EARNINGS | ACCOUNT)               */
  /* ===================================================================== */
  const isVerified = partnerProfile.verification_state === 'verified';
  const walletBal = Number(partnerProfile.available_balance || 0);
  const hasDueBalance = walletBal < 0;
  const dueAmount = hasDueBalance ? Math.abs(walletBal) : 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col pb-24">
      {/* Toast Feedback */}
      {toastMsg && (
        <div
          className={`fixed top-14 left-1/2 -translate-x-1/2 z-[120] w-[90%] max-w-sm px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold text-center animate-in slide-in-from-top-2 duration-200 ${
            toastMsg.isError ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'
          }`}
        >
          {toastMsg.text}
        </div>
      )}

      {/* Clean Sticky Header */}
      <header className="bg-white border-b border-slate-200/80 px-4 py-3 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBackToCustomer && (
              <button
                type="button"
                onClick={onBackToCustomer}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                title="Back"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-black tracking-tight lowercase text-slate-900 font-heading">
                  quickserve
                </span>
                <span className="px-1.5 py-0.5 bg-[#E11D48] text-white text-[9px] font-black uppercase rounded-md">
                  Partner
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 truncate">
                {partnerProfile.name} &bull; {partnerProfile.service_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* ON DUTY / OFF DUTY Interactive Pill */}
            <button
              type="button"
              onClick={handleToggleDuty}
              disabled={isTogglingDuty}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer active:scale-95 ${
                partnerProfile.is_available && isVerified
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  partnerProfile.is_available && isVerified
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-slate-400'
                }`}
              />
              <span>{partnerProfile.is_available && isVerified ? 'ON DUTY' : 'OFF DUTY'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetchPartnerJobs();
                refreshPartnerProfile(true);
              }}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingJobs ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 space-y-4">
        {/* Verification Gate Banner when not yet approved */}
        {!isVerified && (
          <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  partnerProfile.verification_state === 'rejected'
                    ? 'bg-rose-50 text-[#E11D48]'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                {partnerProfile.verification_state === 'rejected' ? (
                  <AlertCircle className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-extrabold text-slate-900">
                  {partnerProfile.verification_state === 'rejected'
                    ? 'KYC Action Needed'
                    : 'Verification Under Review'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {partnerProfile.verification_state === 'rejected'
                    ? partnerProfile.admin_notes || 'Please re-submit clear Aadhaar & Selfie documents.'
                    : 'Your Aadhaar & Selfie documents are being verified by the QuickServe Trust team.'}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => refreshPartnerProfile(false)}
                disabled={isCheckingStatus}
                className="flex-1 py-2.5 bg-[#0F172A] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                <span>Check Approval Status</span>
              </button>
              {partnerProfile.verification_state === 'rejected' && (
                <button
                  type="button"
                  onClick={() => {
                    handleLogout();
                    setAuthStep('register');
                  }}
                  className="px-4 py-2.5 bg-[#E11D48] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Re-apply
                </button>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 1: JOBS                                                     */}
        {/* =============================================================== */}
        {activeTab === 'jobs' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Negative Balance Alert */}
            {hasDueBalance && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#E11D48] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-rose-900">
                      Commission Dues: ₹{dueAmount}
                    </p>
                    <p className="text-[11px] text-rose-700 truncate">
                      Settle dues in Earnings tab to avoid job lock
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTab('earnings')}
                  className="px-3 py-1.5 bg-[#E11D48] text-white text-[11px] font-bold rounded-xl shrink-0 cursor-pointer"
                >
                  Settle Now
                </button>
              </div>
            )}

            {/* ACTIVE ASSIGNED JOBS */}
            {activeAssignedJobs.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Active Job ({activeAssignedJobs.length})
                </h2>

                {activeAssignedJobs.map((job) => {
                  const isStarted = job.status === 'started' || job.status === 'in_progress';
                  const cleanCustPhone = (job.customer_phone || '').replace(/\D/g, '').slice(-10);
                  const mapsQuery = encodeURIComponent(job.customer_address || job.locality || 'India');

                  return (
                    <div
                      key={job.id}
                      className="bg-white rounded-2xl border-2 border-[#E11D48]/30 p-4 shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              isStarted
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-pink-100 text-[#E11D48]'
                            }`}
                          >
                            {isStarted ? 'Work In Progress' : 'Assigned to You'}
                          </span>
                          <h3 className="text-base font-extrabold text-slate-900 mt-1">
                            {job.service_title || job.service_name}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Ref #{job.booking_reference} &bull;{' '}
                            {job.scheduled_time_slot || '15-Min Dispatch'}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-base font-black text-slate-900">₹{job.total_amount}</p>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">
                            {job.payment_status === 'paid' ? 'Paid Online' : 'Collect Cash/UPI'}
                          </span>
                        </div>
                      </div>

                      {/* Customer Details */}
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-xs">
                        <p className="font-bold text-slate-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#E11D48]" />
                          <span>{job.customer_name}</span>
                        </p>
                        <p className="text-slate-600 flex items-start gap-1.5 leading-snug">
                          <MapPin className="w-3.5 h-3.5 text-[#E11D48] shrink-0 mt-0.5" />
                          <span>{job.customer_address || job.locality}</span>
                        </p>
                      </div>

                      {/* Chore Scope Checklist if available */}
                      {Array.isArray(job.stacked_chores) && job.stacked_chores.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold uppercase text-slate-400">Task List</p>
                          {job.stacked_chores.map((c, i) => (
                            <p key={i} className="text-xs text-slate-700 flex items-center gap-1.5">
                              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>{c.title || c.name}</span>
                            </p>
                          ))}
                        </div>
                      )}

                      {/* Call & Map Buttons */}
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={cleanCustPhone ? `tel:+91${cleanCustPhone}` : '#'}
                          className="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#E11D48]" />
                          <span>Call Customer</span>
                        </a>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#E11D48]" />
                          <span>Open Map</span>
                        </a>
                      </div>

                      {/* Single Smart Next Action CTA */}
                      {!isStarted ? (
                        <button
                          type="button"
                          onClick={() => {
                            setJobOtpInput('');
                            setJobOtpError('');
                            setOtpModal({ job, mode: 'start' });
                          }}
                          className="w-full py-3 bg-gradient-to-r from-[#E11D48] to-[#EC4899] text-white text-xs font-extrabold rounded-xl shadow-md shadow-pink-500/20 flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Arrived — Enter Start OTP</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (job.service_completion_otp) {
                              setJobOtpInput('');
                              setJobOtpError('');
                              setOtpModal({ job, mode: 'complete' });
                            } else {
                              handleCompleteWithoutOtp(job);
                            }
                          }}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Complete Job</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {/* NEARBY NEW REQUESTS FEED */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Available Requests ({availableNewJobs.length})
              </h2>

              {availableNewJobs.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
                  <Briefcase className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">No open requests right now</p>
                  <p className="text-xs text-slate-500">
                    Keep your duty switch <strong className="text-emerald-600">ON DUTY</strong> to receive instant doorstep jobs.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {availableNewJobs.map((job) => (
                    <div
                      key={job.id}
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 truncate">
                            {job.service_title || job.service_name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#E11D48] shrink-0" />
                            <span>{job.locality || job.customer_address}</span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-black text-emerald-600">
                            ₹{job.professional_earning || Math.round((job.base_charge || job.total_amount) * 0.85)}
                          </p>
                          <p className="text-[10px] text-slate-400 font-semibold">Est. Pay</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAcceptJob(job)}
                        className="w-full py-2.5 bg-gradient-to-r from-[#E11D48] to-[#EC4899] text-white text-xs font-extrabold rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                      >
                        <span>Accept Job</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: EARNINGS & WALLET                                        */}
        {/* =============================================================== */}
        {activeTab === 'earnings' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
                <p className="text-[11px] font-bold text-slate-500 uppercase">Today&apos;s Earnings</p>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  ₹{Number(partnerProfile.today_earnings || 0)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
                <p className="text-[11px] font-bold text-slate-500 uppercase">Wallet Balance</p>
                <p
                  className={`text-2xl font-black mt-1 ${
                    hasDueBalance ? 'text-[#E11D48]' : 'text-emerald-600'
                  }`}
                >
                  {hasDueBalance ? `-₹${dueAmount}` : `₹${walletBal}`}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">Total Jobs Completed</span>
              <span className="font-black text-slate-900 text-sm">
                {partnerProfile.completed_jobs_count || 0}
              </span>
            </div>

            {/* UPI Dues Settlement Box when negative balance exists */}
            {hasDueBalance && (
              <div className="bg-white rounded-2xl border-2 border-pink-200 p-4 space-y-3 shadow-xs">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Settle QuickServe Dues (₹{dueAmount})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pay ₹{dueAmount} via UPI and enter the 12-digit UTR to unlock new jobs.
                  </p>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={12}
                  value={settleUtr}
                  onChange={(e) => setSettleUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="Enter 12-digit UPI Ref / UTR"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#E11D48]"
                />
                <button
                  type="button"
                  onClick={() => handleSettleDues(dueAmount)}
                  disabled={isSettlingDues || settleUtr.length !== 12}
                  className="w-full py-2.5 bg-[#E11D48] text-white text-xs font-extrabold rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  {isSettlingDues ? 'Verifying UTR...' : `Settle ₹${dueAmount} Dues`}
                </button>
              </div>
            )}

            {/* Recent Wallet History */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Recent Transactions
              </h3>
              {!partnerProfile.wallet_history || partnerProfile.wallet_history.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No wallet transactions recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {partnerProfile.wallet_history.slice(0, 12).map((tx) => (
                    <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">
                          {tx.note || tx.type.replace(/_/g, ' ')}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(tx.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`font-black shrink-0 ${
                          tx.amount >= 0 ? 'text-emerald-600' : 'text-[#E11D48]'
                        }`}
                      >
                        {tx.amount >= 0 ? `+₹${tx.amount}` : `-₹${Math.abs(tx.amount)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: ACCOUNT & KYC                                            */}
        {/* =============================================================== */}
        {activeTab === 'account' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs">
              <img
                src={partnerProfile.selfie_doc || partnerProfile.avatar}
                alt={partnerProfile.name}
                className="w-14 h-14 rounded-2xl object-cover border border-pink-100 bg-pink-50 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-slate-900 truncate">
                  {partnerProfile.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {partnerProfile.service_name} &bull; +91 {String(partnerProfile.phone).replace(/\D/g, '').slice(-10)}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                    {partnerProfile.rating || '5.0'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isVerified
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {isVerified ? 'KYC Verified' : partnerProfile.verification_state}
                  </span>
                </div>
              </div>
            </div>

            {/* Verified Credentials Summary */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-2.5 text-xs">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Verification Profile
              </h3>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Service Locality</span>
                <span className="font-bold text-slate-900">{partnerProfile.locality || partnerProfile.zone_name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Aadhaar Status</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {partnerProfile.verifications?.aadhaar ? 'Submitted & Linked' : 'Pending'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Experience</span>
                <span className="font-bold text-slate-900">{partnerProfile.experience_years} Years</span>
              </div>
            </div>

            {/* Support Links */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-2">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1">
                Partner Support
              </h3>
              <a
                href="https://wa.me/919570151834?text=Hi%20QuickServe%20Partner%20Support"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800"
              >
                <span className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  WhatsApp Partner Helpdesk
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </a>
              <a
                href="tel:+919570151834"
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800"
              >
                <span className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#E11D48]" />
                  Call Operations (+91 95701 51834)
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>

            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E11D48] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out Partner Account</span>
            </button>
          </div>
        )}
      </main>

      {/* Clean 3-Tab Bottom Navigation Bar (Jobs | Earnings | Account) */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40 px-3 pt-1.5 pb-[max(env(safe-area-inset-bottom,0px),10px)] flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => navigateTab('jobs')}
          className={`flex-1 py-1 flex flex-col items-center justify-center rounded-xl cursor-pointer transition-colors ${
            activeTab === 'jobs' ? 'text-[#E11D48] font-extrabold' : 'text-slate-500 font-semibold'
          }`}
        >
          <Briefcase className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Jobs</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTab('earnings')}
          className={`flex-1 py-1 flex flex-col items-center justify-center rounded-xl cursor-pointer transition-colors ${
            activeTab === 'earnings' ? 'text-[#E11D48] font-extrabold' : 'text-slate-500 font-semibold'
          }`}
        >
          <Wallet className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Earnings</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTab('account')}
          className={`flex-1 py-1 flex flex-col items-center justify-center rounded-xl cursor-pointer transition-colors ${
            activeTab === 'account' ? 'text-[#E11D48] font-extrabold' : 'text-slate-500 font-semibold'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Account</span>
        </button>
      </nav>

      {/* Start / Complete OTP Verification Modal */}
      {otpModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setOtpModal(null)}
        >
          <form
            onSubmit={handleSubmitJobOtp}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-[max(env(safe-area-inset-bottom,0px),20px)] space-y-4 shadow-2xl animate-in slide-in-from-bottom-4 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 font-heading">
                {otpModal.mode === 'start' ? 'Enter Doorstep Start OTP' : 'Enter Completion OTP'}
              </h3>
              <button
                type="button"
                onClick={() => setOtpModal(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Ask <strong>{otpModal.job.customer_name}</strong> for the 4-digit OTP shown on their QuickServe app.
            </p>

            {jobOtpError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {jobOtpError}
              </div>
            )}

            <input
              type="tel"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={jobOtpInput}
              onChange={(e) => {
                setJobOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setJobOtpError('');
              }}
              placeholder="4-digit OTP"
              className="w-full py-3 px-4 text-center text-2xl font-black tracking-[0.5em] bg-slate-50 border-2 border-slate-200 focus:border-[#E11D48] rounded-2xl focus:outline-none"
            />

            <button
              type="submit"
              disabled={isVerifyingJobOtp || jobOtpInput.length !== 4}
              className="w-full py-3.5 bg-gradient-to-r from-[#E11D48] to-[#EC4899] text-white text-sm font-bold rounded-2xl disabled:opacity-50 cursor-pointer"
            >
              {isVerifyingJobOtp
                ? 'Verifying...'
                : otpModal.mode === 'start'
                ? 'Verify & Start Work'
                : 'Verify & Complete Job'}
            </button>
          </form>
        </div>
      )}

      {/* Logout Confirmation */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 text-center space-y-4 shadow-xl">
            <h3 className="text-base font-extrabold text-slate-900">Log out from Partner App?</h3>
            <p className="text-xs text-slate-500">
              You can sign back in anytime using your registered mobile number + OTP.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 bg-[#E11D48] text-white text-xs font-bold rounded-xl cursor-pointer"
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
