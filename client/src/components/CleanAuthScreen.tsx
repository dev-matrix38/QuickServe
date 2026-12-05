import React, { useState, useEffect, useRef } from 'react';
import { CustomerUser } from '../types';
import { sendOtp, sendWhatsAppOtp, verifyOtp } from '../api';
import {
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  Users,
  MessageSquare,
  MessageCircle,
  Sparkles
} from 'lucide-react';
import { useBackHandler } from '../utils/backStack';

interface CleanAuthScreenProps {
  onSuccess: (user: CustomerUser) => void;
  initialPhone?: string;
  onCancel?: () => void;
}

export const CleanAuthScreen: React.FC<CleanAuthScreenProps> = ({
  onSuccess,
  initialPhone = '',
  onCancel
}) => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState(initialPhone.replace(/\D/g, '').slice(-10));
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [resendSeconds, setResendSeconds] = useState(30);
  const [hintOtp, setHintOtp] = useState<string | null>(null);

  const otpHiddenInputRef = useRef<HTMLInputElement>(null);

  // Back on OTP step returns cleanly to phone step
  useBackHandler(
    step === 'otp',
    () => {
      setStep('phone');
      setOtpCode('');
      setErrorMessage('');
      setStatusNote('');
    },
    'auth-otp-step'
  );

  // Countdown timer for resend OTP
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (step === 'otp' && resendSeconds > 0) {
      timer = setInterval(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step, resendSeconds]);

  const savedCustomerName = (() => {
    try {
      const saved = localStorage.getItem('quickserve_user_name');
      if (saved && saved.trim() && saved !== 'QuickServe Customer') {
        return saved.trim();
      }
    } catch {}
    return '';
  })();

  const handleSkipLogin = () => {
    if (onCancel) {
      onCancel();
      return;
    }
    const guestUser: CustomerUser = {
      id: `guest-${Date.now()}`,
      name: savedCustomerName || 'Guest',
      phone: phone.trim() ? `+91 ${phone.replace(/\D/g, '').slice(-10)}` : ''
    };
    onSuccess(guestUser);
  };

  // Step 1: Continue with phone number (sends OTP via SMS)
  const handlePhoneSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setStatusNote('');

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendOtp(cleanPhone);
      if (res && res.demo_otp) {
        setHintOtp(String(res.demo_otp));
      }
      setStep('otp');
      setOtpCode('');
      setResendSeconds(30);
      setTimeout(() => {
        otpHiddenInputRef.current?.focus();
      }, 150);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify 4-digit OTP
  const handleOtpVerify = async (codeOverride?: string) => {
    const code = (codeOverride ?? otpCode).replace(/\D/g, '').slice(0, 4);
    setErrorMessage('');

    if (code.length !== 4) {
      setErrorMessage('Please enter the 4-digit verification code');
      return;
    }

    setIsLoading(true);
    try {
      const displayName = savedCustomerName || `Member ${phone.slice(-4)}`;
      const res = await verifyOtp(phone, code, displayName);
      if (res.success && res.user) {
        onSuccess(res.user);
      } else {
        setErrorMessage(res.message || 'Invalid verification code');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Incorrect verification code. Try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpInputChange = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4);
    setOtpCode(clean);
    setErrorMessage('');
    if (clean.length === 4) {
      handleOtpVerify(clean);
    }
  };

  const handleResendSms = async () => {
    if (resendSeconds > 0 || isLoading || isSendingWhatsApp) return;
    setErrorMessage('');
    setStatusNote('');
    setIsLoading(true);
    try {
      const res = await sendOtp(phone);
      if (res && res.demo_otp) {
        setHintOtp(String(res.demo_otp));
      }
      setResendSeconds(30);
      setOtpCode('');
      setStatusNote('New SMS verification code sent.');
      otpHiddenInputRef.current?.focus();
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not resend SMS OTP right now.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetWhatsAppOtp = async () => {
    if (isLoading || isSendingWhatsApp) return;
    setIsSendingWhatsApp(true);
    setErrorMessage('');
    setStatusNote('');
    try {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      const res = await sendWhatsAppOtp(cleanPhone);
      if (res && res.otp) {
        setHintOtp(String(res.otp));
      }
      setResendSeconds(30);
      if (res && res.automated) {
        setStatusNote('OTP sent directly to your WhatsApp.');
      } else if (res && res.whatsapp_url) {
        setStatusNote('WhatsApp opened for verification code.');
        window.open(res.whatsapp_url, '_blank');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not send WhatsApp OTP. Please try SMS.');
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  const formatTimer = (secs: number) => `0:${secs < 10 ? `0${secs}` : secs}`;

  /* ======================================================================= */
  /* STEP 1: SWISH-STYLE HERO PHOTO + BOTTOM ROUNDED PHONE SHEET (PINK)      */
  /* ======================================================================= */
  if (step === 'phone') {
    const isPhoneReady = phone.length === 10;

    return (
      <div className="min-h-screen min-h-[100dvh] bg-white flex flex-col max-w-md mx-auto relative overflow-hidden select-none animate-in fade-in duration-200">
        {/* TOP HERO PHOTO SECTION (~55% Screen Height, Matches Swish Image 1) */}
        <div className="relative flex-1 min-h-[320px] flex flex-col justify-between bg-gradient-to-b from-[#9D174D] via-[#BE185D] to-[#E11D48] text-white overflow-hidden">
          {/* Background Home Service Lifestyle Photo */}
          <img
            src="/images/hourly_bookings_3d.jpg"
            alt="QuickServe Home Services"
            className="absolute inset-0 w-full h-full object-cover opacity-55 mix-blend-multiply"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          {/* Rich Warm Rose Gradient Scrim for Crisp Text Contrast */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-[#9D174D]/30 to-[#E11D48]/65 pointer-events-none" />

          {/* Top Bar: Centered Swish-Style Brand Split + Subtle Skip */}
          <div className="relative z-10 px-4 pt-4 flex items-center justify-between">
            <div className="w-12" />
            <div className="inline-flex items-center gap-2 text-[#FDE047]">
              <span className="inline-flex items-start font-black text-lg tracking-tight lowercase font-heading">
                <Sparkles className="w-3 h-3 mr-0.5 mt-0.5 text-[#FDE047]" />
                <span>quickserve</span>
              </span>
              <span className="h-4 w-[1.5px] bg-[#FDE047]/70" />
              <span className="text-[10px] font-bold leading-tight text-left">
                15-minute<br />home services
              </span>
            </div>
            <button
              type="button"
              onClick={handleSkipLogin}
              className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white/95 text-[11px] font-bold backdrop-blur-xs transition-colors cursor-pointer"
            >
              Skip
            </button>
          </div>

          {/* Center Bold Headline Overlay (Matches "MADE WITH FRESH ingredients") */}
          <div className="relative z-10 px-6 pb-12 pt-4 text-center flex flex-col items-center justify-center my-auto">
            <p className="text-3xl sm:text-4xl font-black uppercase tracking-tight leading-[0.95] text-[#FDE047] drop-shadow-md font-heading">
              TRUSTED BY<br />VERIFIED
            </p>
            <p className="text-3xl sm:text-4xl italic font-black tracking-tight leading-none text-[#FDE047] -mt-0.5 drop-shadow-md">
              experts
            </p>
          </div>
        </div>

        {/* BOTTOM ROUNDED WHITE LOGIN SHEET (Matches Swish Image 1) */}
        <div className="relative z-20 -mt-7 bg-white rounded-t-[28px] px-5 pt-6 pb-[max(env(safe-area-inset-bottom,0px),24px)] shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
          <form onSubmit={handlePhoneSubmit} className="space-y-3.5">
            <h1 className="text-[19px] font-extrabold text-slate-900 tracking-tight font-heading">
              Log in with your number
            </h1>

            {errorMessage && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700 font-medium">
                <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Soft Grey Rounded Phone Input (+91 -) */}
            <div className="bg-[#F3F4F6] focus-within:bg-white focus-within:ring-2 focus-within:ring-pink-500/20 border border-transparent focus-within:border-[#E11D48] rounded-2xl px-4 py-3.5 flex items-center gap-1.5 transition-all">
              <span className="text-[15px] font-semibold text-slate-700 shrink-0 select-none">
                +91 -
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setErrorMessage('');
                }}
                placeholder="Enter 10-digit number"
                className="w-full bg-transparent text-[15px] font-semibold text-slate-900 placeholder-slate-400 focus:outline-none tracking-wide"
              />
            </div>

            <p className="text-xs text-slate-500 font-medium pl-0.5">
              We&apos;ll send a verification code here
            </p>

            {/* Full-Width Continue Button (Grey when incomplete -> Hot Pink when 10 digits) */}
            <button
              type="submit"
              disabled={!isPhoneReady || isLoading}
              className={`w-full py-3.5 rounded-2xl font-bold text-[15px] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${
                isPhoneReady
                  ? 'bg-gradient-to-r from-[#E11D48] to-[#EC4899] hover:from-[#BE123C] hover:to-[#DB2777] text-white shadow-lg shadow-pink-500/25'
                  : 'bg-[#CBD5E1] text-white cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Sending code...</span>
                </>
              ) : (
                <span>Continue</span>
              )}
            </button>

            <p className="text-[11px] text-slate-500 text-center pt-1 leading-relaxed">
              By clicking &ldquo;Continue&rdquo;{' '}
              <span className="underline text-slate-700 font-medium">Privacy policy</span>
              {' '}&amp;{' '}
              <span className="underline text-slate-700 font-medium">Terms of Conditions</span> apply
            </p>
          </form>
        </div>
      </div>
    );
  }

  /* ======================================================================= */
  /* STEP 2: SWISH-STYLE CLEAN WHITE OTP SCREEN (PINK EDITION)               */
  /* ======================================================================= */
  const isOtpReady = otpCode.length === 4;

  return (
    <div className="min-h-screen min-h-[100dvh] bg-white flex flex-col max-w-md mx-auto px-5 pt-4 pb-[max(env(safe-area-inset-bottom,0px),24px)] animate-in fade-in duration-200">
      {/* Top Bar: Back Circle + Centered Pink "TRUSTED BY 5L+ PEOPLE" Pill */}
      <div className="flex items-center justify-between gap-2 pb-6">
        <button
          type="button"
          onClick={() => {
            setStep('phone');
            setOtpCode('');
            setErrorMessage('');
            setStatusNote('');
          }}
          className="w-9 h-9 rounded-full bg-[#F3F4F6] hover:bg-slate-200 active:scale-90 text-slate-800 flex items-center justify-center transition-all cursor-pointer shrink-0"
          title="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-pink-200 shadow-2xs">
          <Users className="w-3.5 h-3.5 text-[#E11D48]" />
          <span className="text-[11px] font-black tracking-wide text-[#E11D48] uppercase">
            TRUSTED BY 5L+ PEOPLE
          </span>
        </div>

        <div className="w-9 shrink-0" />
      </div>

      {/* Heading + Pink Highlighted Phone Number */}
      <div className="space-y-1 mb-5">
        <h2 className="text-[15px] font-semibold text-slate-900">
          A verification code has been sent to
        </h2>
        <p className="text-[15px] font-extrabold text-[#E11D48]">
          +91 - {phone}
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700 font-medium">
          <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusNote && !errorMessage && (
        <div className="mb-4 p-2.5 bg-pink-50 border border-pink-100 rounded-xl text-xs text-[#9D174D] font-semibold text-center">
          {statusNote}
        </div>
      )}

      {/* Single Rounded Grey Dot-Slot OTP Field (Matches Swish Image 2) */}
      <div
        onClick={() => otpHiddenInputRef.current?.focus()}
        className="relative w-full h-14 bg-[#F3F4F6] focus-within:bg-white border border-transparent focus-within:border-[#E11D48] focus-within:ring-2 focus-within:ring-pink-500/15 rounded-2xl flex items-center justify-around px-6 cursor-text transition-all"
      >
        <input
          ref={otpHiddenInputRef}
          type="tel"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          value={otpCode}
          onChange={(e) => handleOtpInputChange(e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-text"
          aria-label="Enter 4-digit verification code"
        />
        {[0, 1, 2, 3].map((idx) => {
          const char = otpCode[idx];
          const isCurrent = otpCode.length === idx;
          return (
            <div key={idx} className="w-10 flex items-center justify-center">
              {char ? (
                <span className="text-xl font-black text-slate-900">{char}</span>
              ) : (
                <span
                  className={`w-2 h-2 rounded-full transition-colors ${
                    isCurrent ? 'bg-[#E11D48] animate-pulse' : 'bg-slate-400/75'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Fallback Dev OTP Chip (Only shown when backend returns demo_otp) */}
      {hintOtp && (
        <div className="mt-3 px-3 py-2 bg-pink-50 border border-pink-100 rounded-xl flex items-center justify-between text-xs text-[#9D174D]">
          <span>
            Code: <strong className="font-mono font-bold">{hintOtp}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setOtpCode(hintOtp.slice(0, 4));
              handleOtpVerify(hintOtp.slice(0, 4));
            }}
            className="px-2.5 py-1 bg-[#E11D48] text-white rounded-lg text-[11px] font-bold cursor-pointer"
          >
            Auto-fill
          </button>
        </div>
      )}

      {/* Full-Width Continue Button */}
      <button
        type="button"
        onClick={() => handleOtpVerify()}
        disabled={!isOtpReady || isLoading}
        className={`w-full mt-5 py-3.5 rounded-2xl font-bold text-[15px] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${
          isOtpReady
            ? 'bg-gradient-to-r from-[#E11D48] to-[#EC4899] hover:from-[#BE123C] hover:to-[#DB2777] text-white shadow-lg shadow-pink-500/25'
            : 'bg-[#CBD5E1] text-white cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Verifying...</span>
          </>
        ) : (
          <span>Continue</span>
        )}
      </button>

      {/* Centered Countdown Timer + SMS / Whatsapp Chips (Matches Swish Image 2) */}
      <div className="mt-6 flex flex-col items-center space-y-3">
        <p className="text-xs font-medium text-slate-500">
          {resendSeconds > 0 ? (
            <>
              Resend OTP in{' '}
              <span className="font-bold text-[#E11D48]">{formatTimer(resendSeconds)}</span>
            </>
          ) : (
            <span className="font-semibold text-slate-700">Resend OTP via</span>
          )}
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleResendSms}
            disabled={resendSeconds > 0 || isLoading || isSendingWhatsApp}
            className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-pink-50/40 disabled:opacity-50 text-xs font-bold text-slate-600 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
          >
            <MessageSquare className="w-4 h-4 text-slate-400" />
            <span>SMS</span>
          </button>

          <button
            type="button"
            onClick={handleGetWhatsAppOtp}
            disabled={isLoading || isSendingWhatsApp}
            className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-pink-50/40 disabled:opacity-50 text-xs font-bold text-slate-600 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
          >
            <MessageCircle className="w-4 h-4 text-slate-400" />
            <span>{isSendingWhatsApp ? 'Sending...' : 'Whatsapp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
