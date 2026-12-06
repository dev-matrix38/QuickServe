import React, { useEffect, useState } from 'react';

interface AppSplashScreenProps {
  onFinish?: () => void;
  minDurationMs?: number;
  mode?: 'customer' | 'partner';
}

export const AppSplashScreen: React.FC<AppSplashScreenProps> = ({
  onFinish,
  minDurationMs = 1400,
  mode = 'customer'
}) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(() => {
        if (onFinish) onFinish();
      }, 300);
    }, minDurationMs);

    return () => clearTimeout(timer);
  }, [minDurationMs, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[99999] flex flex-col justify-center items-center bg-gradient-to-b from-[#EC4899] via-[#E11D48] to-[#DB2777] text-white px-6 select-none transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Swish-Style Centered Wordmark Splash in Vibrant QuickServe Hot Pink */}
      <div className="flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="relative inline-flex items-start justify-center">
          {/* 4-point sparkle accent top-left like Swish */}
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 text-white -mr-1 -mt-1 shrink-0 drop-shadow-xs"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
          </svg>
          <span className="text-[44px] sm:text-[52px] font-black tracking-[-0.04em] leading-none text-white font-heading lowercase">
            quickserve
          </span>
        </div>

        <p className="mt-3 text-[11px] sm:text-xs font-bold tracking-[0.26em] uppercase text-white/95">
          {mode === 'partner' ? 'PARTNER • ON-DEMAND PROS' : '15-MINUTE HOME SERVICES'}
        </p>
      </div>
    </div>
  );
};
