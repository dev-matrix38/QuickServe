import React, { useState, useMemo, useEffect } from 'react';
import { CustomerUser, Booking, ServiceCategory } from '../types';
import { professionalHomeServices, HomeServiceCard } from '../data/homeServices';
import { CleanOrdersView } from './CleanOrdersView';
import { CleanProfileView } from './CleanProfileView';
import { CleanBookingModal } from './CleanBookingModal';
import { CleanLocationModal } from './CleanLocationModal';
import {
  Search,
  Sparkles,
  Wrench,
  Zap,
  Wind,
  Utensils,
  Truck,
  Home,
  User,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  X,
  Briefcase,
  Package,
  LayoutGrid,
  Star,
  Gift,
  Navigation,
  Heart,
  ShieldCheck,
  Hammer,
  Paintbrush,
  HardHat,
  Users
} from 'lucide-react';
import { playDoorbellChime } from '../utils/sound';
import { LiveTrackingModal } from './LiveTrackingModal';
import { useBackHandler } from '../utils/backStack';
import skyCloudsHeader from '../assets/sky_clouds_header.jpg';

interface CleanCustomerAppProps {
  currentUser: CustomerUser;
  categories: ServiceCategory[];
  bookings: Booking[];
  onRefreshBookings: () => void;
  onLogout: () => void;
  activeCityZone: string;
  onSelectZone: (zone: string, fullAddress?: string) => void;
  onSwitchToPartnerPortal: (directAdminDesk?: boolean) => void;
}

interface CoreCategoryConfig {
  id: string;
  name: string;
  name_hi: string;
  shortName: string;
  shortName_hi: string;
  matchCatIds: string[];
  icon: React.ComponentType<{ className?: string }>;
  thumb: string;
}

const CORE_CATEGORIES: CoreCategoryConfig[] = [
  {
    id: 'electrician',
    name: 'Electrician & Inverter',
    name_hi: 'इलेक्ट्रीशियन व इन्वर्टर',
    shortName: 'Electrician',
    shortName_hi: 'बिजली मिस्त्री',
    matchCatIds: ['cat-electrician', 'electrician'],
    icon: Zap,
    thumb: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'plumber',
    name: 'Plumber, Motor & Tanki',
    name_hi: 'प्लंबर, मोटर व टंकी',
    shortName: 'Plumber',
    shortName_hi: 'प्लंबर/मोटर',
    matchCatIds: ['cat-plumber', 'plumber'],
    icon: Wrench,
    thumb: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'labour',
    name: 'Labour Chowk & Thekedar',
    name_hi: 'लेबर चौक व ठेकेदार',
    shortName: 'Labour Chowk',
    shortName_hi: 'मज़दूर/मिस्त्री',
    matchCatIds: ['cat-labour', 'labour'],
    icon: HardHat,
    thumb: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'carpenter',
    name: 'Carpenter (Badhai)',
    name_hi: 'बढ़ई / फर्नीचर',
    shortName: 'Carpenter',
    shortName_hi: 'बढ़ई',
    matchCatIds: ['cat-carpenter', 'carpenter'],
    icon: Hammer,
    thumb: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'painter',
    name: 'House Painter & Putty',
    name_hi: 'पेंटर व पुट्टी',
    shortName: 'Painter',
    shortName_hi: 'पेंटर',
    matchCatIds: ['cat-painter', 'painter'],
    icon: Paintbrush,
    thumb: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'ac_appliances',
    name: 'AC, Fridge & RO',
    name_hi: 'AC, फ्रिज व RO',
    shortName: 'AC & RO',
    shortName_hi: 'AC व RO',
    matchCatIds: ['cat-ac-repair', 'cat-ro', 'cat-appliance', 'ac-repair'],
    icon: Wind,
    thumb: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'cleaning',
    name: 'Cleaning & Helper',
    name_hi: 'सफाई सेवा',
    shortName: 'Cleaning',
    shortName_hi: 'सफाई',
    matchCatIds: ['cat-maid', 'cat-deep-clean', 'cleaning'],
    icon: Sparkles,
    thumb: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'moving',
    name: 'Moving & Tempo',
    name_hi: 'शिफ्टिंग व टेम्पो',
    shortName: 'Moving',
    shortName_hi: 'शिफ्टिंग',
    matchCatIds: ['cat-packers', 'cat-tempo', 'packers'],
    icon: Truck,
    thumb: 'https://images.unsplash.com/photo-1600518464441-9154a4dea21b?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'cook',
    name: 'Home Cook',
    name_hi: 'घरेलू रसोइया',
    shortName: 'Cook',
    shortName_hi: 'रसोइया',
    matchCatIds: ['cat-cook', 'cook'],
    icon: Utensils,
    thumb: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=300&auto=format&fit=crop&q=80'
  }
];

export const CleanCustomerApp: React.FC<CleanCustomerAppProps> = ({
  currentUser,
  bookings,
  onRefreshBookings,
  onLogout,
  activeCityZone,
  onSelectZone,
  onSwitchToPartnerPortal
}) => {
  const [lang, setLang] = useState<'en' | 'hi'>(() => {
    try {
      return localStorage.getItem('quickserve_lang') === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });
  const isHi = lang === 'hi';
  const toggleLang = () => {
    const next = lang === 'en' ? 'hi' : 'en';
    setLang(next);
    try {
      localStorage.setItem('quickserve_lang', next);
    } catch {}
  };

  const [activeTab, setActiveTab] = useState<'home' | 'orders' | 'profile'>('home');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price_low' | 'price_high' | 'rating'>('popular');
  const [quickFilter, setQuickFilter] = useState<'all' | '15m' | 'top_rated' | 'under300'>('all');
  const [isMenuSheetOpen, setIsMenuSheetOpen] = useState(false);

  // Ordered Navigation Step History (N steps forward = N Back presses to unwind)
  type NavSnapshot = {
    activeTab: 'home' | 'orders' | 'profile';
    selectedCategoryKey: string;
    quickFilter: 'all' | '15m' | 'top_rated' | 'under300';
    sortBy: 'popular' | 'price_low' | 'price_high' | 'rating';
    searchQuery: string;
  };
  const [navHistory, setNavHistory] = useState<NavSnapshot[]>([]);

  const navigateCustomer = (next: Partial<NavSnapshot>) => {
    const nextTab = next.activeTab !== undefined ? next.activeTab : activeTab;
    const nextCat = next.selectedCategoryKey !== undefined ? next.selectedCategoryKey : selectedCategoryKey;
    const nextFilter = next.quickFilter !== undefined ? next.quickFilter : quickFilter;
    const nextSort = next.sortBy !== undefined ? next.sortBy : sortBy;
    const nextSearch = next.searchQuery !== undefined ? next.searchQuery : searchQuery;

    if (
      nextTab === activeTab &&
      nextCat === selectedCategoryKey &&
      nextFilter === quickFilter &&
      nextSort === sortBy &&
      nextSearch === searchQuery
    ) {
      return;
    }

    setNavHistory((prev) => [
      ...prev.slice(-19),
      { activeTab, selectedCategoryKey, quickFilter, sortBy, searchQuery }
    ]);

    if (next.activeTab !== undefined) setActiveTab(next.activeTab);
    if (next.selectedCategoryKey !== undefined) setSelectedCategoryKey(next.selectedCategoryKey);
    if (next.quickFilter !== undefined) setQuickFilter(next.quickFilter);
    if (next.sortBy !== undefined) setSortBy(next.sortBy);
    if (next.searchQuery !== undefined) setSearchQuery(next.searchQuery);
    if (nextTab !== activeTab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const resetToRootHome = () => {
    setNavHistory([]);
    setActiveTab('home');
    setSelectedCategoryKey('all');
    setQuickFilter('all');
    setSortBy('popular');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const popCustomerStep = () => {
    if (navHistory.length > 0) {
      const prevStep = navHistory[navHistory.length - 1];
      setNavHistory((h) => h.slice(0, -1));
      setActiveTab(prevStep.activeTab);
      setSelectedCategoryKey(prevStep.selectedCategoryKey);
      setQuickFilter(prevStep.quickFilter);
      setSortBy(prevStep.sortBy);
      setSearchQuery(prevStep.searchQuery);
      return;
    }
    if (searchQuery.trim()) {
      setSearchQuery('');
    } else if (quickFilter !== 'all' || sortBy !== 'popular') {
      setQuickFilter('all');
      setSortBy('popular');
    } else if (selectedCategoryKey !== 'all') {
      setSelectedCategoryKey('all');
    } else if (activeTab !== 'home') {
      setActiveTab('home');
    }
  };

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('quickserve_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggleWishlist = (serviceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    playDoorbellChime();
    setWishlist((prev) => {
      const updated = prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId];
      localStorage.setItem('quickserve_wishlist', JSON.stringify(updated));
      return updated;
    });
  };

  // Modals
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [bookingService, setBookingService] = useState<HomeServiceCard | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<Booking | null>(null);

  // Auto-prompt location picker if unset
  useEffect(() => {
    if (!activeCityZone) {
      const timer = setTimeout(() => {
        setIsLocationModalOpen(true);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [activeCityZone]);

  // Strict LIFO Back Handlers
  const hasActiveCustomerStep =
    navHistory.length > 0 ||
    searchQuery.trim() !== '' ||
    quickFilter !== 'all' ||
    sortBy !== 'popular' ||
    selectedCategoryKey !== 'all' ||
    activeTab !== 'home';

  useBackHandler(hasActiveCustomerStep, popCustomerStep, 'customer-nav-history');
  useBackHandler(isMenuSheetOpen, () => setIsMenuSheetOpen(false), 'customer-menu-sheet');

  // Double-tap to exit protection at root Home
  useEffect(() => {
    let lastBackPressTime = 0;

    const handleRootBack = (e: Event) => {
      const now = Date.now();
      if (now - lastBackPressTime > 2000) {
        lastBackPressTime = now;
        e.preventDefault();
        setSuccessToast('Press back again to exit QuickServe');
        setTimeout(() => setSuccessToast(null), 2000);
      }
    };

    window.addEventListener('quickserve:back', handleRootBack);
    return () => window.removeEventListener('quickserve:back', handleRootBack);
  }, []);

  // Orders Data
  const myCleanPhone = (currentUser.phone || '').replace(/\D/g, '').slice(-10);
  const activeOrdersCount = useMemo(() => {
    return bookings.filter((b) => {
      const bPhone = (b.customer_phone || '').replace(/\D/g, '').slice(-10);
      const isMine = !myCleanPhone || bPhone === myCleanPhone || bPhone.includes(myCleanPhone);
      return isMine && b.status !== 'completed' && b.status !== 'cancelled';
    }).length;
  }, [bookings, myCleanPhone]);

  const activeOrder = useMemo(() => {
    return bookings.find((b) => {
      const bPhone = (b.customer_phone || '').replace(/\D/g, '').slice(-10);
      const isMine = !myCleanPhone || bPhone === myCleanPhone || bPhone.includes(myCleanPhone);
      return isMine && b.status !== 'completed' && b.status !== 'cancelled';
    });
  }, [bookings, myCleanPhone]);

  // Filtered Services
  const filteredServices = useMemo(() => {
    let list = [...professionalHomeServices];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.title_hi.toLowerCase().includes(q) ||
          (s.subServiceName && s.subServiceName.toLowerCase().includes(q)) ||
          (s.tagline && s.tagline.toLowerCase().includes(q)) ||
          s.includedTasks.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (selectedCategoryKey !== 'all') {
      const catConfig = CORE_CATEGORIES.find((c) => c.id === selectedCategoryKey);
      if (catConfig) {
        list = list.filter(
          (s) => catConfig.matchCatIds.includes(s.categoryId) || catConfig.matchCatIds.includes(s.categorySlug)
        );
      }
    }

    if (quickFilter === '15m') {
      list = list.filter((s) => s.duration_mins <= 60);
    } else if (quickFilter === 'top_rated') {
      list = list.filter((s) => s.isPopular);
    } else if (quickFilter === 'under300') {
      list = list.filter((s) => s.startingPrice <= 299);
    }

    if (sortBy === 'price_low') {
      list.sort((a, b) => a.startingPrice - b.startingPrice);
    } else if (sortBy === 'price_high') {
      list.sort((a, b) => b.startingPrice - a.startingPrice);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }

    return list;
  }, [searchQuery, selectedCategoryKey, quickFilter, sortBy]);

  // Curated Horizontal Rows for Begusarai & Tier-2/3 Demand
  const topPicks = useMemo(() => {
    const base = quickFilter === '15m'
      ? professionalHomeServices.filter((s) => s.duration_mins <= 60)
      : professionalHomeServices;
    return base.filter((s) => s.isPopular).slice(0, 8);
  }, [quickFilter]);

  const labourRow = useMemo(() => {
    return professionalHomeServices.filter(
      (s) => s.categoryId === 'cat-labour' || s.categoryId === 'cat-painter' || s.id === 's-moving-helpers'
    );
  }, []);

  const repairsRow = useMemo(() => {
    return professionalHomeServices.filter(
      (s) => s.categoryId === 'cat-electrician' || s.categoryId === 'cat-plumber'
    );
  }, []);

  const woodAndApplianceRow = useMemo(() => {
    return professionalHomeServices.filter(
      (s) => s.categoryId === 'cat-carpenter' || s.categoryId === 'cat-ac-repair' || s.categoryId === 'cat-ro'
    );
  }, []);

  const cleaningCookRow = useMemo(() => {
    return professionalHomeServices.filter(
      (s) => s.categoryId === 'cat-maid' || s.categoryId === 'cat-deep-clean' || s.categoryId === 'cat-cook'
    );
  }, []);

  const isFilteredView =
    selectedCategoryKey !== 'all' || searchQuery.trim() !== '' || quickFilter === 'top_rated' || quickFilter === 'under300';

  const handleOpenBooking = (service: HomeServiceCard) => {
    playDoorbellChime();
    if (!activeCityZone) {
      setIsLocationModalOpen(true);
      return;
    }
    setBookingService(service);
  };

  const handleBookingPlaced = (newBooking: Booking) => {
    onRefreshBookings();
    playDoorbellChime();
    setSuccessToast(`Order #${newBooking.booking_reference} confirmed!`);
    navigateCustomer({ activeTab: 'orders' });
    setTimeout(() => setSuccessToast(null), 4000);
  };

  const handleShareInvite = async () => {
    const shareText = isHi
      ? 'QuickServe से भरोसेमंद इलेक्ट्रीशियन, प्लंबर और AC मिस्त्री बुक करें — 30 दिन की वारंटी और काम के बाद भुगतान: https://quickserve-3lhk.onrender.com'
      : 'Book verified Electricians, Plumbers & AC Tech on QuickServe with 30-Day Warranty & Pay After Work: https://quickserve-3lhk.onrender.com';
    try {
      if (navigator.share) {
        await navigator.share({ title: isHi ? 'दोस्त को रेफर करें और ₹50 पाएं' : 'Refer & Get ₹50 OFF on QuickServe', text: shareText });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(shareText);
      setSuccessToast(isHi ? 'रेफरल लिंक कॉपी हो गया! दोस्त के पहले ऑर्डर पर ₹50 छूट पाएं।' : 'Invite copied! Get ₹50 OFF on your friend’s 1st completed job.');
      setTimeout(() => setSuccessToast(null), 2600);
    } catch {}
  };

  const getFallbackThumb = (catId: string) => {
    if (catId === 'cat-electrician') return '/images/fan_electrician_3d.jpg';
    if (catId === 'cat-plumber' || catId === 'cat-ro') return '/images/plumbing_tap_3d.jpg';
    if (catId === 'cat-ac-repair') return '/images/washing_machine_3d.jpg';
    if (catId === 'cat-maid') return '/images/bathroom_clean_3d.jpg';
    return '/images/plumbing_tap_3d.jpg';
  };

  // Creamy Tactile Service Card (Zero generic template dots, smooth shadow depth & fallback image)
  const renderSwishCard = (service: HomeServiceCard, compactHorizontal = true) => {
    const isWishlisted = wishlist.includes(service.id);
    const displayTitle = isHi && service.title_hi ? service.title_hi : service.title;
    const durationText =
      service.duration_mins >= 480
        ? isHi
          ? 'पूरा दिन (8 घंटे)'
          : 'Full Day (8 hrs)'
        : `${service.duration_mins} ${isHi ? 'मिनट' : 'Mins'}`;
    const demandLabel = service.allowQuantity
      ? isHi
        ? '1–15 तक चुनें'
        : 'Pick 1–15 Qty'
      : service.isPopular
      ? isHi
        ? 'ज़्यादा मांग'
        : 'Most Booked'
      : isHi
      ? 'सेम-डे सेवा'
      : 'Same-Day';

    return (
      <div
        key={service.id}
        onClick={() => handleOpenBooking(service)}
        className={`${
          compactHorizontal ? 'w-[144px] sm:w-[184px] shrink-0 snap-start' : 'w-full'
        } creamy-card p-2 rounded-[22px] cursor-pointer group select-none flex flex-col justify-between`}
      >
        <div>
          {/* Square Rounded Service Photo Container */}
          <div className="relative aspect-square w-full rounded-[16px] overflow-hidden bg-[#F5EEF0]">
            <img
              src={service.image}
              alt={displayTitle}
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = getFallbackThumb(service.categoryId);
                }
              }}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />

            {/* Top-left Popular Badge */}
            {service.isPopular && (
              <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-white/95 backdrop-blur-xs shadow-xs flex items-center gap-0.5">
                <Star className="w-2.5 h-2.5 text-[#E11D48] fill-[#E11D48]" />
                <span className="text-[9px] font-extrabold text-[#E11D48] leading-none">
                  {isHi ? 'पसंदीदा' : 'Popular'}
                </span>
              </div>
            )}

            {/* Top-right Subtle Heart */}
            <button
              type="button"
              onClick={(e) => toggleWishlist(service.id, e)}
              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shadow-xs active:scale-90 transition-transform cursor-pointer"
              title="Save"
            >
              <Heart className={`w-3 h-3 ${isWishlisted ? 'fill-[#E11D48] text-[#E11D48]' : 'text-slate-500'}`} />
            </button>
          </div>

          {/* Clean Metadata Below Photo */}
          <div className="mt-2 px-0.5 space-y-0.5">
            <h4 className="text-[12.5px] font-extrabold text-slate-900 leading-snug line-clamp-2 min-h-[2.1rem] tracking-[-0.01em] group-hover:text-[#E11D48] transition-colors">
              {displayTitle}
            </h4>
            <p className="text-[10.5px] font-semibold text-slate-500 leading-tight">
              {durationText}
            </p>
            <p className="text-[10px] font-bold text-[#DB2777] leading-tight">
              {demandLabel}
            </p>
          </div>
        </div>

        {/* Creamy Bottom Price + Book Action Row */}
        <div className="mt-2 px-0.5 flex items-center justify-between gap-1.5">
          <div className="leading-none">
            <span className="text-[14px] font-black text-slate-900">₹{service.startingPrice}</span>
            {service.allowQuantity && (
              <span className="text-[9px] font-bold text-slate-400 block mt-0.5">
                /{isHi ? service.unitLabel_hi || 'व्यक्ति' : service.unitLabel || 'unit'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenBooking(service);
            }}
            className="px-2.5 py-1.5 bg-[#FFF1F4] hover:bg-[#FFE4EC] active:scale-90 text-[#E11D48] font-extrabold text-[11px] rounded-xl border border-pink-200/70 flex items-center gap-0.5 cursor-pointer transition-all shrink-0"
          >
            <span>{isHi ? 'बुक' : 'Book'}</span>
            <ChevronRight className="w-3 h-3 stroke-[2.5]" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF7F8] text-slate-900 flex flex-col selection:bg-pink-100 selection:text-pink-900">
      {/* Toast Notification Banner */}
      {successToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[120] w-[90%] max-w-sm bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center justify-center text-xs font-bold text-center animate-in slide-in-from-top-2 duration-200">
          {successToast}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: SWISH-STYLE HOT PINK HOME VIEW                            */}
      {/* ================================================================= */}
      {activeTab === 'home' && (
        <div className="flex-1 pb-24 sm:pb-10 animate-in fade-in duration-200">
          {/* CLEAN AIRY SKY & CLOUDS TOP HEADER (Fades smoothly into creamy feed) */}
          <header className="relative bg-[#FAF7F8] text-slate-900 overflow-hidden">
            {/* Realistic Bright Sky & Clouds Backdrop Fading Into Pure White */}
            <div className="absolute inset-x-0 top-0 h-44 sm:h-48 pointer-events-none select-none overflow-hidden">
              <img
                src={skyCloudsHeader}
                alt=""
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/45 to-[#FAF7F8]" />
            </div>

            <div className="max-w-5xl mx-auto px-4 pt-4 pb-2 space-y-3 relative z-10">
              {/* Row 1: Realistic Arrival SLA + Location (Left) | Lang + Refer Pill + Profile Circle (Right) */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="text-left min-w-0 flex-1 cursor-pointer group active:opacity-85 transition-opacity"
                >
                  <p className="text-[20px] sm:text-2xl font-black tracking-tight leading-none text-slate-900 font-heading drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                    {isHi ? '30–45 मिनट' : '30–45 Mins'}
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-slate-800 text-xs font-bold max-w-[210px] sm:max-w-sm">
                    <Navigation className="w-3 h-3 text-[#E11D48] fill-[#E11D48]/20 shrink-0" />
                    <span className="truncate">
                      {activeCityZone || (isHi ? 'अपना पता चुनें' : 'Select your location')}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-700" />
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Desktop Orders & Partner Pills */}
                  <button
                    type="button"
                    onClick={() => navigateCustomer({ activeTab: 'orders' })}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 hover:bg-white border border-slate-200/80 text-slate-800 text-xs font-bold backdrop-blur-xs cursor-pointer transition-colors shadow-2xs"
                  >
                    <Package className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>{isHi ? 'ऑर्डर' : 'Orders'}</span>
                    {activeOrdersCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#E11D48] text-white text-[10px] font-black">
                        {activeOrdersCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSwitchToPartnerPortal(false)}
                    className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/85 hover:bg-white border border-slate-200/80 text-slate-800 text-xs font-bold backdrop-blur-xs cursor-pointer transition-colors shadow-2xs"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>{isHi ? 'पार्टनर' : 'Partner'}</span>
                  </button>

                  {/* Compact Language Toggle (EN / हिं) */}
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="px-2.5 py-1.5 rounded-full bg-white/95 border border-slate-200 text-slate-900 text-[11px] font-black shadow-xs active:scale-95 transition-transform cursor-pointer"
                    title="Switch Language"
                  >
                    {isHi ? 'EN' : 'हिं'}
                  </button>

                  {/* Sustainable Refer ₹50 Pill Badge */}
                  <button
                    type="button"
                    onClick={handleShareInvite}
                    className="flex items-center gap-1 pl-2 pr-1 py-1 rounded-full bg-white/95 border border-pink-100 text-slate-900 shadow-xs active:scale-95 transition-transform cursor-pointer"
                  >
                    <div className="text-left leading-none">
                      <span className="text-[7.5px] font-black uppercase text-[#E11D48] block">
                        {isHi ? 'रेफर' : 'REFER'}
                      </span>
                      <span className="text-[10.5px] font-black text-slate-900">₹50</span>
                    </div>
                    <span className="w-5 h-5 rounded-full bg-[#E11D48] text-white flex items-center justify-center">
                      <ChevronRight className="w-3 h-3 stroke-[3]" />
                    </span>
                  </button>

                  {/* Circular Account Button Over Clouds */}
                  <button
                    type="button"
                    onClick={() => navigateCustomer({ activeTab: 'profile' })}
                    className="w-9 h-9 rounded-full bg-slate-400/40 hover:bg-slate-400/55 border border-white/60 text-white flex items-center justify-center shadow-2xs backdrop-blur-xs active:scale-90 transition-all cursor-pointer relative"
                    title="Account & Profile"
                  >
                    <User className="w-4 h-4 fill-white text-white" />
                    {activeOrdersCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#E11D48] text-white text-[9px] font-black flex items-center justify-center border border-white">
                        {activeOrdersCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Row 2: Crisp White Search Bar + Quick Same-Day Filter + Warranty Mini Tile */}
              <div className="flex items-stretch gap-2 pt-1">
                <div className="flex-1 bg-white border border-slate-200/80 rounded-2xl shadow-xs flex items-center px-3 py-2.5 gap-2">
                  <Search className="w-4 h-4 text-[#E11D48] shrink-0 stroke-[2.5]" />
                  <input
                    type="text"
                    value={searchQuery}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isHi ? 'खोजें "प्लंबर, पंखा, AC, नल"' : 'Search "Plumber, Electrician, AC"'}
                    className="flex-1 min-w-0 text-[13px] font-medium text-slate-900 placeholder-slate-400 bg-transparent focus:outline-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => navigateCustomer({ searchQuery: '' })}
                      className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        navigateCustomer({ quickFilter: quickFilter === '15m' ? 'all' : '15m' })
                      }
                      className="pl-2 border-l border-slate-200 flex items-center gap-1.5 shrink-0 cursor-pointer"
                      title="Toggle Same-Day Quick Jobs"
                    >
                      <span className="text-[10px] font-extrabold text-slate-700 leading-none">
                        {isHi ? 'तेज़' : 'FAST'}
                      </span>
                      <span
                        className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                          quickFilter === '15m' ? 'bg-[#E11D48] justify-end' : 'bg-slate-200 justify-start'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-white shadow-2xs" />
                      </span>
                    </button>
                  )}
                </div>

                {/* Compact "POPULAR REPAIRS" Mini Tile */}
                <button
                  type="button"
                  onClick={() => navigateCustomer({ selectedCategoryKey: 'electrician' })}
                  className="w-[86px] sm:w-[106px] rounded-2xl bg-gradient-to-br from-[#FFF1F5] to-[#FFE4EC] border border-pink-100 px-2 py-1.5 text-left flex flex-col justify-center shrink-0 shadow-xs active:scale-95 transition-transform cursor-pointer"
                >
                  <span className="text-[8px] font-black uppercase text-[#9D174D] leading-tight">
                    {isHi ? 'सीधी सेवा\n30-दिन वारंटी' : 'FIXED RATE\n30D WARRANTY'}
                  </span>
                  <span className="text-[10px] font-bold text-[#E11D48] mt-0.5 flex items-center gap-0.5 leading-none">
                    {isHi ? 'मिस्त्री' : 'Repairs'} <ChevronRight className="w-2.5 h-2.5" />
                  </span>
                </button>
              </div>

              {/* Row 3: Honest Anti-Bypass Warranty & Zero Visiting Fee Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-[#EC4899] via-[#E11D48] to-[#DB2777] text-white px-4 py-3 text-center flex flex-col items-center shadow-md shadow-pink-500/15 relative overflow-hidden">
                <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
                <div className="inline-flex items-baseline gap-1.5 bg-slate-900/85 px-3 py-0.5 rounded-xl border border-white/15">
                  <span className="text-sm sm:text-base font-black tracking-tight text-amber-300">
                    {isHi ? '30 दिन वारंटी' : '30-DAY WARRANTY'}
                  </span>
                  <span className="text-[11px] sm:text-xs font-black tracking-wide text-white uppercase">
                    {isHi ? '• तय दाम' : '• FIXED RATES'}
                  </span>
                </div>
                <p className="text-[9.5px] font-bold tracking-wider uppercase text-white/95 mt-1">
                  {isHi
                    ? 'काम के बाद भुगतान • कोई छुपा शुल्क नहीं'
                    : 'ZERO ADVANCE • PAY AFTER SERVICE COMPLETION'}
                </p>
                <button
                  type="button"
                  onClick={() => navigateCustomer({ selectedCategoryKey: 'electrician' })}
                  className="mt-1.5 px-4 py-1 bg-white text-slate-900 text-[11px] font-extrabold rounded-full shadow-xs hover:bg-pink-50 active:scale-95 transition-all cursor-pointer"
                >
                  {isHi ? 'वेरीफाइड मिस्त्री बुक करें' : 'Book Verified Mistri'}
                </button>
              </div>
            </div>
          </header>

          {/* MAIN CONTENT BODY (PURE CRISP WHITE) */}
          <main className="max-w-5xl mx-auto px-4 pt-4 space-y-6">
            {/* Live Order Status Strip (When Customer Has an Active Booking) */}
            {activeOrder && (
              <button
                type="button"
                onClick={() => setSelectedTrackingOrder(activeOrder)}
                className="w-full p-3 rounded-2xl bg-pink-50 border border-pink-200 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-all cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#E11D48] text-white flex items-center justify-center shrink-0 animate-pulse">
                    <Navigation className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-black uppercase text-[#E11D48] tracking-wide">
                      Live Service #{activeOrder.booking_reference}
                    </p>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {activeOrder.service_name} &bull; {activeOrder.status.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-[#E11D48] text-white text-[11px] font-bold rounded-xl shrink-0">
                  Track Live
                </span>
              </button>
            )}

            {/* FILTERED / CATEGORY / SEARCH RESULTS VIEW */}
            {isFilteredView ? (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => popCustomerStep()}
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 shrink-0 cursor-pointer"
                      title="Back"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-base font-extrabold text-slate-900 truncate font-heading">
                        {searchQuery
                          ? `${isHi ? 'खोज' : 'Search'}: "${searchQuery}"`
                          : selectedCategoryKey !== 'all'
                          ? isHi
                            ? CORE_CATEGORIES.find((c) => c.id === selectedCategoryKey)?.name_hi
                            : CORE_CATEGORIES.find((c) => c.id === selectedCategoryKey)?.name
                          : isHi
                          ? 'चुनिंदा सेवाएं'
                          : 'Top Services'}
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        {isHi
                          ? `${filteredServices.length} सत्यापित सेवाएं • 30–45 मिनट में आगमन`
                          : `${filteredServices.length} verified services • 30–45 min arrival`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => resetToRootHome()}
                    className="text-xs font-bold text-[#E11D48] hover:underline shrink-0 cursor-pointer"
                  >
                    {isHi ? 'हटाएं' : 'Clear all'}
                  </button>
                </div>

                {filteredServices.length === 0 ? (
                  <div className="py-12 px-4 text-center rounded-2xl bg-slate-50 border border-slate-100">
                    <Search className="w-7 h-7 text-pink-400 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-900">
                      {isHi ? 'कोई सेवा नहीं मिली' : 'No matching services found'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {isHi
                        ? 'प्लंबर, इलेक्ट्रीशियन, AC या सफाई खोजें।'
                        : 'Try searching plumber, electrician, AC repair or cleaning.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => resetToRootHome()}
                      className="mt-4 px-4 py-2 bg-[#E11D48] text-white text-xs font-bold rounded-xl cursor-pointer"
                    >
                      {isHi ? 'सभी सेवाएं देखें' : 'Back to All Services'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {filteredServices.map((service) => renderSwishCard(service, false))}
                  </div>
                )}
              </div>
            ) : (
              /* DEFAULT BEGUSARAI-READY HOME FEED (Creamy Cards + Labour Chowk + Repairs) */
              <>
                {/* SILKY HORIZONTAL QUICK-TRADE SQUIRCLE RAIL */}
                <section className="-mt-1">
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {CORE_CATEGORIES.slice(0, 7).map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => navigateCustomer({ selectedCategoryKey: cat.id })}
                          className="shrink-0 flex flex-col items-center gap-1.5 w-[70px] cursor-pointer active:scale-95 transition-transform"
                        >
                          <div className="w-14 h-14 rounded-[18px] bg-white shadow-[0_3px_12px_-3px_rgba(15,23,42,0.08)] border border-pink-100/80 flex items-center justify-center text-[#E11D48]">
                            <Icon className="w-5 h-5 stroke-[2.2]" />
                          </div>
                          <span className="text-[10.5px] font-bold text-slate-800 text-center leading-tight line-clamp-1">
                            {isHi ? cat.shortName_hi : cat.shortName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* SECTION 1: Most Booked Repairs (Electrician, Plumber, Motor & Carpenter) */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={CORE_CATEGORIES[0].thumb}
                        alt="Top Repairs"
                        className="w-9 h-9 rounded-xl object-cover border border-pink-100 shrink-0 shadow-2xs"
                      />
                      <div>
                        <h2 className="text-[15.5px] font-black tracking-[-0.015em] text-slate-900 leading-tight font-heading">
                          {isHi ? 'सबसे ज़्यादा बुक सेवाएं' : 'Fast Home Repairs'}
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500 leading-tight">
                          {isHi ? 'बिजली, नल, मोटर, बढ़ई और RO मिस्त्री' : 'Electrician, Plumber, Motor & Carpenter'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateCustomer({ quickFilter: 'top_rated' })}
                      className="text-xs font-bold text-[#E11D48] hover:text-[#BE123C] flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>{isHi ? 'सभी देखें' : 'View all'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1.5">
                    {topPicks.map((service) => renderSwishCard(service, true))}
                  </div>
                </section>

                {/* LABOUR CHOWK & THEKEDAR WORKFORCE SECTION (Book 1 to 15+ Workers/Crew) */}
                <section className="space-y-3 bg-gradient-to-br from-white via-[#FFF7F9] to-[#FFF1F5] p-3.5 rounded-[26px] border border-pink-100/90 shadow-[0_4px_20px_-6px_rgba(225,29,72,0.12)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-2xl bg-[#E11D48] text-white flex items-center justify-center shrink-0 shadow-sm">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-black tracking-[-0.015em] text-slate-900 leading-tight font-heading truncate">
                          {isHi ? 'लेबर चौक व ठेकेदार डेस्क' : 'Labour Chowk & Thekedar Desk'}
                        </h2>
                        <p className="text-[11px] font-semibold text-[#BE123C] leading-tight">
                          {isHi ? '1 से 15 मज़दूर, राज मिस्त्री व पेंटर एक साथ' : 'Hire 1–15 Verified Helpers, Mistri & Painters'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateCustomer({ selectedCategoryKey: 'labour' })}
                      className="text-xs font-bold text-[#E11D48] flex items-center gap-0.5 shrink-0 cursor-pointer"
                    >
                      <span>{isHi ? 'सभी' : 'All'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                    {labourRow.map((service) => renderSwishCard(service, true))}
                  </div>
                </section>

                {/* SECTION 2: Electrician, Water Motor, Tanki & Plumber */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={CORE_CATEGORIES[1].thumb}
                        alt="Repairs"
                        className="w-9 h-9 rounded-xl object-cover border border-pink-100 shrink-0 shadow-2xs"
                      />
                      <div>
                        <h2 className="text-[15.5px] font-black tracking-[-0.015em] text-slate-900 leading-tight font-heading">
                          {isHi ? 'बिजली, नल, मोटर व टंकी सफाई' : 'Electrician, Motor & Tanki'}
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500 leading-tight">
                          {isHi ? 'इन्वर्टर, सीसीटीवी, टुल्लू पंप व टंकी धुलाई' : 'Inverter, CCTV, Submersible & Water Tank'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateCustomer({ selectedCategoryKey: 'plumber' })}
                      className="text-xs font-bold text-[#E11D48] hover:text-[#BE123C] flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>{isHi ? 'सभी देखें' : 'View all'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1.5">
                    {repairsRow.map((service) => renderSwishCard(service, true))}
                  </div>
                </section>

                {/* SECTION 3: Carpenter, AC, Fridge & RO Care */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={CORE_CATEGORIES[3].thumb}
                        alt="Carpenter and Appliances"
                        className="w-9 h-9 rounded-xl object-cover border border-pink-100 shrink-0 shadow-2xs"
                      />
                      <div>
                        <h2 className="text-[15.5px] font-black tracking-[-0.015em] text-slate-900 leading-tight font-heading">
                          {isHi ? 'बढ़ई, AC, फ्रिज व RO सर्विस' : 'Carpenter, AC, Fridge & RO'}
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500 leading-tight">
                          {isHi ? 'दरवाज़ा, फर्नीचर, AC जेट व RO फिल्टर' : 'Doors, Furniture, AC Jet & RO TDS Check'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateCustomer({ selectedCategoryKey: 'carpenter' })}
                      className="text-xs font-bold text-[#E11D48] hover:text-[#BE123C] flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>{isHi ? 'सभी देखें' : 'View all'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1.5">
                    {woodAndApplianceRow.map((service) => renderSwishCard(service, true))}
                  </div>
                </section>

                {/* MID REFERRAL BANNER (Sustainable ₹50 Credit after friend's 1st job) */}
                <button
                  type="button"
                  onClick={handleShareInvite}
                  className="w-full rounded-[22px] bg-gradient-to-r from-[#FFF1F5] via-[#FFE4EC] to-[#FCE7F3] border border-pink-200/70 px-4 py-3.5 flex items-center justify-between gap-3 text-left relative overflow-hidden active:scale-[0.98] transition-all cursor-pointer shadow-[0_3px_14px_-4px_rgba(225,29,72,0.12)]"
                >
                  <div className="flex items-center gap-3 min-w-0 z-10">
                    <div className="w-10 h-10 rounded-xl bg-white border border-pink-100 flex items-center justify-center shrink-0 text-[#E11D48] shadow-2xs">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-black text-[#9D174D] leading-tight">
                        {isHi ? 'दोस्त को जोड़ें और ' : 'Refer & Get '}
                        <span className="text-[#E11D48]">
                          {isHi ? '₹50 छूट पाएं' : '₹50 Service Credit'}
                        </span>
                      </p>
                      <p className="text-[11px] font-medium text-slate-600 mt-0.5">
                        {isHi ? 'दोस्त के पहले पूरे ऑर्डर पर मिलता है' : "Credited on friend's 1st completed job"}
                      </p>
                    </div>
                  </div>
                  <span className="text-2xl font-black text-[#EC4899]/15 select-none pointer-events-none hidden xs:block">
                    ₹50
                  </span>
                  <span className="w-7 h-7 rounded-full bg-[#E11D48] text-white flex items-center justify-center shrink-0 z-10 shadow-xs">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>

                {/* SECTION 4: Cleaning & Kitchen Help */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={CORE_CATEGORIES[6].thumb}
                        alt="Cleaning and Cook"
                        className="w-9 h-9 rounded-xl object-cover border border-pink-100 shrink-0 shadow-2xs"
                      />
                      <div>
                        <h2 className="text-[15.5px] font-black tracking-[-0.015em] text-slate-900 leading-tight font-heading">
                          {isHi ? 'बाथरूम, फ्रिज व किचन सफाई' : 'Deep Cleaning & Kitchen Help'}
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500 leading-tight">
                          {isHi ? 'जरूरत पर गहरी सफाई और कुक' : 'Deep bathroom, fridge & home cook'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateCustomer({ selectedCategoryKey: 'cleaning' })}
                      className="text-xs font-bold text-[#E11D48] hover:text-[#BE123C] flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>{isHi ? 'सभी देखें' : 'View all'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1.5">
                    {cleaningCookRow.map((service) => renderSwishCard(service, true))}
                  </div>
                </section>

                {/* SECTION 5: Circular Explore Categories Strip */}
                <section className="space-y-2.5 pt-1">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    {isHi ? 'सभी श्रेणियां देखें' : 'Explore Categories'}
                  </h3>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
                    {CORE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => navigateCustomer({ selectedCategoryKey: cat.id })}
                        className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group active:scale-95 transition-transform"
                      >
                        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white shadow-[0_3px_12px_-3px_rgba(15,23,42,0.12)] group-hover:border-[#E11D48] transition-colors">
                          <img
                            src={cat.thumb}
                            alt={isHi ? cat.name_hi : cat.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-800 group-hover:text-[#E11D48]">
                          {isHi ? cat.shortName_hi : cat.shortName}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Safety & Anti-Bypass Warranty Assurance Line */}
                <div className="pt-2 pb-1 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500 text-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                  <span>
                    {isHi
                      ? '30 दिन वारंटी • आधार वेरीफाइड कारीगर • काम के बाद भुगतान'
                      : '30-Day Rework Warranty • Aadhaar Verified Pros • Pay After Service'}
                  </span>
                </div>
              </>
            )}
          </main>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: MY ORDERS VIEW                                            */}
      {/* ================================================================= */}
      {activeTab === 'orders' && (
        <div className="pb-20 sm:pb-6 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CleanOrdersView
            bookings={bookings}
            customerPhone={currentUser.phone}
            onRefresh={onRefreshBookings}
            onNavigateHome={() => resetToRootHome()}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: ACCOUNT VIEW (SWISH IMAGE 3 PINK EDITION)                 */}
      {/* ================================================================= */}
      {activeTab === 'profile' && (
        <div className="pb-20 sm:pb-6 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CleanProfileView
            currentUser={currentUser}
            activeCityZone={activeCityZone}
            activeOrdersCount={activeOrdersCount}
            onLogout={onLogout}
            onOpenLocationModal={() => setIsLocationModalOpen(true)}
            onSwitchToPartnerPortal={() => onSwitchToPartnerPortal(false)}
            onOpenAdminDesk={() => onSwitchToPartnerPortal(true)}
            onNavigateHome={() => resetToRootHome()}
            onNavigateOrders={() => navigateCustomer({ activeTab: 'orders' })}
          />
        </div>
      )}

      {/* RESTORED FIXED 5-TAB BOTTOM NAVIGATION BAR (Mobile Viewport Locked) */}
      <nav className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 z-40 px-2 h-[58px] flex items-center justify-around sm:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        {/* Tab 1: Home */}
        <button
          type="button"
          onClick={() => resetToRootHome()}
          className={`flex-1 flex flex-col items-center justify-center h-full py-1 rounded-xl transition-all active:scale-90 cursor-pointer ${
            activeTab === 'home' && selectedCategoryKey === 'all' && !isMenuSheetOpen
              ? 'text-[#E11D48] font-extrabold bg-pink-50/80'
              : 'text-slate-500 hover:text-[#E11D48] font-medium'
          }`}
        >
          <Home className={`w-5 h-5 ${activeTab === 'home' && selectedCategoryKey === 'all' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] mt-0.5 leading-none">{isHi ? 'होम' : 'Home'}</span>
        </button>

        {/* Tab 2: Categories */}
        <button
          type="button"
          onClick={() => setIsMenuSheetOpen(true)}
          className={`flex-1 flex flex-col items-center justify-center h-full py-1 rounded-xl transition-all active:scale-90 cursor-pointer ${
            (activeTab === 'home' && selectedCategoryKey !== 'all') || isMenuSheetOpen
              ? 'text-[#E11D48] font-extrabold bg-pink-50/80'
              : 'text-slate-500 hover:text-[#E11D48] font-medium'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] mt-0.5 leading-none">{isHi ? 'श्रेणियां' : 'Categories'}</span>
        </button>

        {/* Tab 3: Partner */}
        <button
          type="button"
          onClick={() => onSwitchToPartnerPortal(false)}
          className="flex-1 flex flex-col items-center justify-center h-full py-1 rounded-xl text-slate-500 hover:text-[#E11D48] font-medium transition-all active:scale-90 cursor-pointer"
        >
          <Briefcase className="w-5 h-5" />
          <span className="text-[10px] mt-0.5 leading-none">{isHi ? 'पार्टनर' : 'Partner'}</span>
        </button>

        {/* Tab 4: My Orders */}
        <button
          type="button"
          onClick={() => navigateCustomer({ activeTab: 'orders' })}
          className={`flex-1 flex flex-col items-center justify-center h-full py-1 rounded-xl relative transition-all active:scale-90 cursor-pointer ${
            activeTab === 'orders'
              ? 'text-[#E11D48] font-extrabold bg-pink-50/80'
              : 'text-slate-500 hover:text-[#E11D48] font-medium'
          }`}
        >
          <div className="relative">
            <Package className={`w-5 h-5 ${activeTab === 'orders' ? 'stroke-[2.5]' : ''}`} />
            {activeOrdersCount > 0 && (
              <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-[#E11D48] text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                {activeOrdersCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5 leading-none">{isHi ? 'मेरे ऑर्डर' : 'My Orders'}</span>
        </button>

        {/* Tab 5: Profile */}
        <button
          type="button"
          onClick={() => navigateCustomer({ activeTab: 'profile' })}
          className={`flex-1 flex flex-col items-center justify-center h-full py-1 rounded-xl transition-all active:scale-90 cursor-pointer ${
            activeTab === 'profile'
              ? 'text-[#E11D48] font-extrabold bg-pink-50/80'
              : 'text-slate-500 hover:text-[#E11D48] font-medium'
          }`}
        >
          <User className={`w-5 h-5 ${activeTab === 'profile' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] mt-0.5 leading-none">{isHi ? 'प्रोफाइल' : 'Profile'}</span>
        </button>
      </nav>

      {/* ================================================================= */}
      {/* SERVICES MENU BOTTOM SHEET (Opened by Categories Tab)             */}
      {/* ================================================================= */}
      {isMenuSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setIsMenuSheetOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-[max(env(safe-area-inset-bottom,0px),20px)] shadow-2xl space-y-4 animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 font-heading">
                  {isHi ? 'QuickServe श्रेणियां' : 'QuickServe Categories'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isHi
                    ? '30–45 मिनट में घर पर सेवा के लिए श्रेणी चुनें'
                    : 'Pick a service for 30–45 min doorstep arrival'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuSheetOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CORE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setIsMenuSheetOpen(false);
                      navigateCustomer({ activeTab: 'home', selectedCategoryKey: cat.id });
                    }}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-pink-300 hover:bg-pink-50/50 active:scale-95 flex items-center gap-2.5 text-left transition-all cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-pink-50 text-[#E11D48] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold text-slate-900 leading-tight">
                      {isHi ? cat.name_hi : cat.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsMenuSheetOpen(false);
                  navigateCustomer({ activeTab: 'orders' });
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Package className="w-4 h-4 text-[#E11D48]" />
                <span>{isHi ? 'मेरे ऑर्डर' : 'My Orders'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMenuSheetOpen(false);
                  onSwitchToPartnerPortal(false);
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Briefcase className="w-4 h-4 text-pink-300" />
                <span>{isHi ? 'पार्टनर हब' : 'Partner Hub'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Screen Modal */}
      <CleanLocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        currentZone={activeCityZone}
        onSelectZone={(zone, fullAddress) => {
          onSelectZone(zone, fullAddress);
        }}
      />

      {/* Booking Modal */}
      {bookingService && (
        <CleanBookingModal
          service={bookingService}
          currentUser={currentUser}
          activeCityZone={activeCityZone}
          lang={lang}
          onClose={() => setBookingService(null)}
          onSuccess={handleBookingPlaced}
          onOpenLocationModal={() => {
            setIsLocationModalOpen(true);
          }}
        />
      )}

      {/* Live Map Tracking Modal */}
      {selectedTrackingOrder && (
        <LiveTrackingModal
          booking={selectedTrackingOrder}
          onClose={() => setSelectedTrackingOrder(null)}
        />
      )}
    </div>
  );
};
