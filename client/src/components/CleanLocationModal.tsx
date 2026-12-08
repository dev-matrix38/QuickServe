import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Navigation,
  Search,
  Check,
  X,
  Home,
  Building2,
  Landmark,
  RefreshCw,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  Plus
} from 'lucide-react';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';
import { reverseGeocodeGoogle, searchPlacesGoogle, getPlaceDetailsGoogle } from '../utils/googleMapsService';
import { useBackHandler } from '../utils/backStack';

interface CleanLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentZone: string;
  onSelectZone: (zoneName: string, fullAddress?: string) => void;
}

interface LocalityItem {
  name: string;
  sub: string;
  tag: string;
  pincode?: string;
  placeId?: string;
}

const CURATED_LOCALITIES: LocalityItem[] = [
  // --- BEGUSARAI & BIHAR LOCALITIES ---
  { name: 'Naokothi, Begusarai', sub: 'Naokothi Block & Bazaar, Begusarai, Bihar', tag: 'Bihar', pincode: '851130' },
  { name: 'Bakhri, Begusarai', sub: 'Bakhri Bazaar, Begusarai, Bihar', tag: 'Bihar', pincode: '848201' },
  { name: 'Manjhaul, Begusarai', sub: 'Manjhaul, Begusarai, Bihar', tag: 'Bihar', pincode: '851127' },
  { name: 'Teghra, Begusarai', sub: 'Teghra Bazaar, Begusarai, Bihar', tag: 'Bihar', pincode: '851133' },
  { name: 'Harrakh, Begusarai', sub: 'Harrakh Chowk, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Barauni, Begusarai', sub: 'Barauni Junction & Industrial Hub, Bihar', tag: 'Bihar', pincode: '851112' },
  { name: 'IOCL Township, Barauni', sub: 'Refinery Township, Begusarai, Bihar', tag: 'Bihar', pincode: '851114' },
  { name: 'GD College Road, Begusarai', sub: 'Near G.D. College Campus, Begusarai', tag: 'Bihar', pincode: '851101' },
  { name: 'Patel Nagar, Begusarai', sub: 'Patel Chowk, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Traffic Chowk, Begusarai', sub: 'Main Market & Chowk, Begusarai', tag: 'Bihar', pincode: '851101' },
  { name: 'Zero Mile, Begusarai', sub: 'NH-31 Junction, Begusarai, Bihar', tag: 'Bihar', pincode: '851112' },
  { name: 'Bishanpur, Begusarai', sub: 'Bishanpur locality, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Mirganj, Begusarai', sub: 'Mirganj, Begusarai City, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Kali Sthan, Begusarai', sub: 'Near Kali Temple, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Mohanpur, Begusarai', sub: 'Mohanpur, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Ratanpur, Begusarai', sub: 'Ratanpur Road, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Begusarai Railway Station', sub: 'Station Road, Begusarai, Bihar', tag: 'Bihar', pincode: '851101' },
  { name: 'Munger Ganga Bridge', sub: 'Munger Ganga Bridge Road, Basudevpur, Munger, Bihar', tag: 'Bihar', pincode: '811201' },
  { name: 'Munger Bus Stand', sub: 'Quila Road, Shah Family, Dilawer Pur, Munger, Bihar', tag: 'Bihar', pincode: '811201' },
  { name: 'Munger Railway Station', sub: 'Munger Station Road, Refugee Colony, Munger, Bihar', tag: 'Bihar', pincode: '811201' },
  { name: 'Boring Road, Patna', sub: 'Boring Canal Road, Patna, Bihar', tag: 'Bihar', pincode: '800001' },
  { name: 'Kankarbagh, Patna', sub: 'Main Colony, Patna, Bihar', tag: 'Bihar', pincode: '800020' },
  { name: 'Bailey Road, Patna', sub: 'Jawaharlal Nehru Marg, Patna, Bihar', tag: 'Bihar', pincode: '800014' },
  { name: 'Raja Bazar, Patna', sub: 'Near Paras HMRI, Patna, Bihar', tag: 'Bihar', pincode: '800014' },
  { name: 'Gandhi Maidan, Patna', sub: 'Central Patna, Bihar', tag: 'Bihar', pincode: '800001' },
  { name: 'Danapur Cantt, Patna', sub: 'Danapur, Patna, Bihar', tag: 'Bihar', pincode: '801503' },
  { name: 'Patliputra Colony, Patna', sub: 'Patna, Bihar', tag: 'Bihar', pincode: '800013' },
  { name: 'Ashiana Nagar, Patna', sub: 'Ashiana Digha Road, Patna, Bihar', tag: 'Bihar', pincode: '800025' },
  { name: 'Fraser Road, Patna', sub: 'Dak Bunglow Chowk, Patna, Bihar', tag: 'Bihar', pincode: '800001' },
  { name: 'Muzaffarpur, Bihar', sub: 'Motijheel & Station Road, Muzaffarpur', tag: 'Bihar', pincode: '842001' },
  { name: 'Gaya Junction, Gaya', sub: 'Civil Lines, Gaya, Bihar', tag: 'Bihar', pincode: '823001' },
  { name: 'Bhagalpur, Bihar', sub: 'Tilkamanjhi, Bhagalpur, Bihar', tag: 'Bihar', pincode: '812001' },

  // --- GREATER NOIDA & NOIDA & NCR ---
  { name: 'Pari Chowk, Greater Noida', sub: 'Central Hub, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Alpha 1, Greater Noida', sub: 'Residential Sector, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Alpha 2, Greater Noida', sub: 'Residential Sector, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Beta 1, Greater Noida', sub: 'Beta Commercial & Residential, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Beta 2, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Gamma 1, Greater Noida', sub: 'Near City Park, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Gamma 2, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Delta 1, Greater Noida', sub: 'Delta Sector, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Delta 2, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Knowledge Park 1, Greater Noida', sub: 'Institutional Area, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Knowledge Park 2, Greater Noida', sub: 'Colleges & Hub, Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Knowledge Park 3, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'KCC Institute of Technology, Greater Noida', sub: 'Knowledge Park 3, Greater Noida, UP', tag: 'Greater Noida', pincode: '201306' },
  { name: 'Sector Omega 1, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Chi 1, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Sector Pi 1, Greater Noida', sub: 'Greater Noida, UP', tag: 'Greater Noida', pincode: '201310' },
  { name: 'Surajpur, Greater Noida', sub: 'Surajpur Industrial & Court Area, UP', tag: 'Greater Noida', pincode: '201306' },
  { name: 'Gaur City 1, Greater Noida West', sub: 'Char Murti, Noida Extension, UP', tag: 'Noida Ext', pincode: '201318' },
  { name: 'Gaur City 2, Greater Noida West', sub: 'Noida Extension, UP', tag: 'Noida Ext', pincode: '201318' },
  { name: 'Sector 62, Noida', sub: 'Electronic City & IT Parks, Noida, UP', tag: 'Noida', pincode: '201309' },
  { name: 'Sector 18, Noida', sub: 'Atta Market, Mall of India, Noida, UP', tag: 'Noida', pincode: '201301' },
  { name: 'Sector 15, Noida', sub: 'Near Metro Station, Noida, UP', tag: 'Noida', pincode: '201301' },
  { name: 'Sector 50, Noida', sub: 'Central Noida Residential, UP', tag: 'Noida', pincode: '201301' },
  { name: 'Sector 76, Noida', sub: '7x Sectors, Noida, UP', tag: 'Noida', pincode: '201301' },
  { name: 'Sector 137, Noida', sub: 'Noida-Greater Noida Expressway, UP', tag: 'Noida', pincode: '201305' },
  { name: 'Connaught Place, New Delhi', sub: 'Inner & Outer Circle, Central Delhi', tag: 'Delhi', pincode: '110001' },
  { name: 'Vasant Kunj, New Delhi', sub: 'Sectors A, B, C & Malls, South Delhi', tag: 'Delhi', pincode: '110070' },
  { name: 'South Extension, New Delhi', sub: 'Part 1 & 2, South Delhi', tag: 'Delhi', pincode: '110049' },
  { name: 'Lajpat Nagar, New Delhi', sub: 'Central Market, South Delhi', tag: 'Delhi', pincode: '110024' },
  { name: 'Saket, New Delhi', sub: 'Select Citywalk, South Delhi', tag: 'Delhi', pincode: '110017' },
  { name: 'Dwarka Sector 12, New Delhi', sub: 'Dwarka, South West Delhi', tag: 'Delhi', pincode: '110075' },
  { name: 'Cyber City, Gurugram', sub: 'DLF Phase 2, Gurugram, Haryana', tag: 'Gurugram', pincode: '122002' },
  { name: 'Indirapuram, Ghaziabad', sub: 'Shipra Sun City / Nyay Khand, Ghaziabad', tag: 'Ghaziabad', pincode: '201014' },
  { name: 'Hazratganj, Lucknow', sub: 'Central Lucknow, Uttar Pradesh', tag: 'Lucknow', pincode: '226001' },
  { name: 'Gomti Nagar, Lucknow', sub: 'Vibhuti Khand, Lucknow, UP', tag: 'Lucknow', pincode: '226010' },
  { name: 'Koramangala, Bengaluru', sub: '5th Block & 7th Block, Bengaluru', tag: 'Bengaluru', pincode: '560034' },
  { name: 'Bandra West, Mumbai', sub: 'Hill Road / Linking Road, Mumbai', tag: 'Mumbai', pincode: '400050' }
];

export const CleanLocationModal: React.FC<CleanLocationModalProps> = ({
  isOpen,
  onClose,
  currentZone,
  onSelectZone
}) => {
  const [manualQuery, setManualQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);
  const [selectedArea, setSelectedArea] = useState(() => {
    if (currentZone && !currentZone.includes('Pari Chowk') && !currentZone.includes('Ansal Golf')) {
      return currentZone;
    }
    return '';
  });
  const [houseNo, setHouseNo] = useState('');
  const [streetBuilding, setStreetBuilding] = useState('');
  const [landmark, setLandmark] = useState('');
  const [addressTag, setAddressTag] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [savedCompleteAddress, setSavedCompleteAddress] = useState('');
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [step, setStep] = useState<'select' | 'doorstep'>('select');
  const [editingAreaManually, setEditingAreaManually] = useState(false);

  const [liveSuggestions, setLiveSuggestions] = useState<LocalityItem[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  // Strict 2-step LIFO back stack: doorstep -> select -> close
  useBackHandler(isOpen, onClose, 'location-modal');
  useBackHandler(isOpen && step === 'doorstep', () => setStep('select'), 'location-modal-doorstep');

  // Debounced live geocoding API lookup: Parallel Google Places Autocomplete + OSM Nominatim
  useEffect(() => {
    const q = manualQuery.trim();
    if (q.length < 2) {
      setLiveSuggestions([]);
      setIsSearchingLive(false);
      return;
    }

    setIsSearchingLive(true);
    const timeout = setTimeout(async () => {
      try {
        const [googleRes, osmRes] = await Promise.allSettled([
          searchPlacesGoogle(q),
          fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=in&addressdetails=1&limit=8`,
            { headers: { 'Accept-Language': 'en' } }
          ).then(r => (r.ok ? r.json() : []))
        ]);

        const items: LocalityItem[] = [];

        if (googleRes.status === 'fulfilled' && Array.isArray(googleRes.value)) {
          googleRes.value.forEach((s) => {
            items.push({
              name: s.mainText,
              sub: s.secondaryText || s.fullText,
              tag: 'Google Verified',
              placeId: s.placeId
            });
          });
        }

        if (osmRes.status === 'fulfilled' && Array.isArray(osmRes.value)) {
          osmRes.value.forEach((item: any) => {
            const addr = item.address || {};
            const villageName = addr.village || addr.hamlet || '';
            const mohallaName = addr.neighbourhood || addr.suburb || addr.residential || addr.quarter || '';
            const roadName = addr.road || '';
            const mainName =
              villageName ||
              mohallaName ||
              roadName ||
              addr.city_district ||
              addr.town ||
              addr.city ||
              item.display_name.split(',')[0];
            const city = addr.city || addr.town || addr.district || addr.state_district || '';
            const state = addr.state || '';
            const postcode = addr.postcode || '';
            const sub = [city, state, postcode].filter(Boolean).join(', ') || item.display_name;
            const tag = villageName
              ? 'Village'
              : mohallaName
              ? 'Area'
              : state
              ? state.slice(0, 12)
              : 'India';

            const formattedTitle = mainName
              ? `${mainName}${city ? `, ${city}` : state ? `, ${state}` : ''}`
              : item.display_name.split(',').slice(0, 2).join(', ');

            if (
              !items.some(
                (i) =>
                  i.name.toLowerCase() === formattedTitle.toLowerCase() ||
                  i.sub.toLowerCase() === sub.toLowerCase()
              )
            ) {
              items.push({
                name: formattedTitle,
                sub,
                tag,
                pincode: postcode
              });
            }
          });
        }

        setLiveSuggestions(items);
      } catch {
        // Fallback to curated matches
      } finally {
        setIsSearchingLive(false);
      }
    }, 260);

    return () => clearTimeout(timeout);
  }, [manualQuery]);

  // Sync saved doorstep details ONLY on closed -> open transition so typing is never wiped mid-input
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      setManualQuery('');
      if (searchInputRef.current) {
        searchInputRef.current.value = '';
      }
      setStep('select');
      setEditingAreaManually(false);
      setGpsError('');
      if (currentZone && !currentZone.includes('Pari Chowk') && !currentZone.includes('Ansal Golf')) {
        setSelectedArea(currentZone);
      } else {
        setSelectedArea('');
      }
      try {
        const saved = localStorage.getItem('quickserve_doorstep_details');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.fullCompleteAddress?.includes('Ansal Golf') || parsed.fullCompleteAddress?.includes('Pari Chowk')) {
            localStorage.removeItem('quickserve_doorstep_details');
          } else {
            if (parsed.houseNo) setHouseNo(parsed.houseNo);
            if (parsed.streetGali) setStreetBuilding(parsed.streetGali);
            if (parsed.landmark) setLandmark(parsed.landmark);
            if (parsed.addressTag) setAddressTag(parsed.addressTag);
            if (parsed.fullCompleteAddress) setSavedCompleteAddress(parsed.fullCompleteAddress);
          }
        }
      } catch {}
    } else if (!isOpen) {
      wasOpenRef.current = false;
    }
  }, [isOpen, currentZone]);

  if (!isOpen) return null;

  const handleUseCurrentLocation = async () => {
    setGpsError('');
    setIsDetectingGps(true);

    try {
      let lat: number | null = null;
      let lon: number | null = null;

      if (Capacitor.isNativePlatform()) {
        try {
          const perm = await Geolocation.checkPermissions();
          if (perm.location !== 'granted') {
            await Geolocation.requestPermissions();
          }

          const pos = await Promise.race([
            Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }),
            new Promise<any>((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
          ]).catch(() =>
            Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 5000, maximumAge: 0 })
          );

          if (pos?.coords) {
            lat = pos.coords.latitude;
            lon = pos.coords.longitude;
          }
        } catch (capErr) {
          console.warn('Capacitor native GPS attempt warning:', capErr);
        }
      }

      if (lat === null || lon === null) {
        if (!navigator.geolocation) {
          setGpsError('Geolocation is not supported on this device. Please search your area.');
          setIsDetectingGps(false);
          return;
        }

        const browserCoords = await new Promise<{ lat: number; lon: number } | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
            () => {
              navigator.geolocation.getCurrentPosition(
                (pos2) => resolve({ lat: pos2.coords.latitude, lon: pos2.coords.longitude }),
                () => resolve(null),
                { enableHighAccuracy: false, timeout: 6000, maximumAge: 0 }
              );
            },
            { timeout: 5000, maximumAge: 0, enableHighAccuracy: true }
          );
        });

        if (browserCoords) {
          lat = browserCoords.lat;
          lon = browserCoords.lon;
        }
      }

      if (lat === null || lon === null) {
        setGpsError('GPS signal weak or location permission denied. Type your area above.');
        setIsDetectingGps(false);
        return;
      }

      const result = await reverseGeocodeGoogle(lat, lon);
      const detectedZone = result.areaCity || `${result.city}, ${result.state}`;
      setSelectedArea(detectedZone);
      if (result.houseNo) setHouseNo(result.houseNo);
      if (result.streetGali) setStreetBuilding(result.streetGali);
      if (result.landmark) setLandmark(result.landmark);

      const fullPreview = [
        result.houseNo ? `House ${result.houseNo}` : '',
        result.streetGali,
        result.landmark ? `Near ${result.landmark}` : '',
        detectedZone
      ]
        .filter(Boolean)
        .join(', ');
      setSavedCompleteAddress(fullPreview);

      try {
        localStorage.setItem('quickserve_active_zone', detectedZone);
        onSelectZone(detectedZone, fullPreview);
      } catch {}
    } catch {
      setGpsError('Could not detect GPS location. Search your area above.');
    } finally {
      setIsDetectingGps(false);
    }
  };

  const handleSelectArea = async (area: string, item?: LocalityItem) => {
    if (item?.placeId) {
      try {
        const details = await getPlaceDetailsGoogle(item.placeId);
        if (details) {
          setSelectedArea(details.areaCity);
          if (details.houseNo) setHouseNo(details.houseNo);
          if (details.streetGali) setStreetBuilding(details.streetGali);
          if (details.landmark) setLandmark(details.landmark);
          setStep('doorstep');
          return;
        }
      } catch (err) {
        console.warn('Place details error, using plain area:', err);
      }
    }

    setSelectedArea(area);
    setStep('doorstep');
  };

  const handleConfirmAndSave = () => {
    const cleanArea = selectedArea.trim() || manualQuery.trim() || 'Greater Noida';
    const fullComplete = [
      houseNo ? `Flat/House ${houseNo}` : '',
      streetBuilding,
      landmark ? `Near ${landmark}` : '',
      cleanArea
    ]
      .filter(Boolean)
      .join(', ');

    localStorage.setItem('quickserve_active_zone', cleanArea);
    localStorage.setItem(
      'quickserve_doorstep_details',
      JSON.stringify({
        houseNo,
        streetGali: streetBuilding,
        landmark,
        areaCity: cleanArea,
        addressTag,
        fullCompleteAddress: fullComplete
      })
    );
    localStorage.setItem('quickserve_user_address', fullComplete);

    onSelectZone(cleanArea, fullComplete);
    onClose();
  };

  const qClean = manualQuery.trim().toLowerCase();
  const localMatches = qClean
    ? CURATED_LOCALITIES.filter(
        (a) =>
          a.name.toLowerCase().includes(qClean) ||
          a.sub.toLowerCase().includes(qClean) ||
          a.tag.toLowerCase().includes(qClean) ||
          (a.pincode && a.pincode.includes(qClean))
      )
    : [];

  const combinedSuggestions: LocalityItem[] = [...localMatches];
  liveSuggestions.forEach((live) => {
    const exists = combinedSuggestions.some(
      (c) => c.name.toLowerCase() === live.name.toLowerCase() || c.sub.toLowerCase() === live.sub.toLowerCase()
    );
    if (!exists) {
      combinedSuggestions.push(live);
    }
  });

  const displayAddress = savedCompleteAddress || selectedArea || currentZone || 'Tap "Use current location" or search your area';

  return (
    <div className="fixed inset-0 z-[100] bg-white sm:bg-slate-900/55 sm:backdrop-blur-xs flex items-stretch sm:items-center justify-center sm:p-4 overscroll-contain">
      <div className="w-full h-full sm:h-[85vh] sm:max-h-[720px] sm:max-w-md bg-white sm:rounded-3xl sm:shadow-2xl sm:border sm:border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
        
        {/* Swish-Style Clean Minimal White Top Bar */}
        <div className="px-4 pt-3 pb-3 flex items-center gap-3 bg-white shrink-0">
          <button
            type="button"
            onClick={() => {
              if (step === 'doorstep') {
                setStep('select');
              } else {
                onClose();
              }
            }}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-90 text-slate-800 flex items-center justify-center transition-all cursor-pointer shrink-0"
            title="Back"
          >
            {step === 'doorstep' ? <ArrowLeft className="w-4 h-4" /> : <ChevronLeft className="w-5 h-5" />}
          </button>

          <h2 className="text-[17px] font-bold text-slate-900 tracking-tight truncate font-heading">
            {step === 'doorstep' ? 'Enter doorstep details' : 'Select a location'}
          </h2>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 overscroll-contain">
          {step === 'select' ? (
            <div className="space-y-5">
              {/* Swish-Style Rounded Search Location Bar (Uncontrolled ref avoids Android IME word wipes) */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E11D48]">
                  <Search className="w-4 h-4 stroke-[2.5]" />
                </div>
                <input
                  ref={searchInputRef}
                  type="text"
                  defaultValue={manualQuery}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  enterKeyHint="search"
                  onChange={(e) => setManualQuery(e.target.value)}
                  onKeyDown={(e) => {
                    const val = searchInputRef.current?.value ?? manualQuery;
                    if (e.key === 'Enter' && val.trim()) {
                      e.preventDefault();
                      handleSelectArea(val.trim());
                    }
                  }}
                  placeholder="Search location"
                  className="w-full pl-10 pr-9 py-3 text-sm bg-white border border-slate-200 rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.03)] focus:outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-pink-500/15 text-slate-900 placeholder-slate-400 transition-all"
                />
                {manualQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      if (searchInputRef.current) {
                        searchInputRef.current.value = '';
                        searchInputRef.current.focus();
                      }
                      setManualQuery('');
                    }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* VIEW A: Clean Selected Address + Use Current Location (Matches Swish Screenshot 5) */}
              {!qClean ? (
                <div className="space-y-4">
                  {/* Selected Address */}
                  <div className="pt-0.5">
                    <h3 className="text-[15px] font-bold text-slate-900 font-heading">
                      Selected Address
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {displayAddress}
                    </p>
                  </div>

                  {/* Use Current Location Button (Clean Outlined Pill with Pink Icon & Text) */}
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isDetectingGps}
                    className="w-full py-3.5 px-4 bg-white hover:bg-pink-50/40 active:scale-[0.99] border border-slate-200 rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center justify-center gap-2 text-sm font-bold text-[#E11D48] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isDetectingGps ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-[#E11D48]" />
                        <span>Detecting current location...</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="w-4 h-4 text-[#E11D48]" />
                        <span>Use current location</span>
                      </>
                    )}
                  </button>

                  {gpsError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                      {gpsError}
                    </div>
                  )}
                </div>
              ) : (
                /* VIEW B: Clean Swish-Style Search Results List (Matches Swish Screenshot 2) */
                <div className="pt-1 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-slate-900 font-heading">
                      Search Results
                    </h3>
                    {isSearchingLive && (
                      <span className="text-[11px] font-semibold text-[#E11D48] flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Searching...</span>
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100">
                    {combinedSuggestions.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectArea(item.name, item)}
                        className="w-full py-3.5 px-1 text-left flex items-center justify-between gap-3 hover:bg-slate-50/70 active:bg-pink-50/40 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <div className="pt-0.5 text-[#E11D48] shrink-0">
                            <Navigation className="w-4 h-4 fill-[#E11D48]/15" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-bold text-slate-900 group-hover:text-[#E11D48] transition-colors leading-snug">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                              {item.sub}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#E11D48]/70 shrink-0" />
                      </button>
                    ))}

                    {/* Custom typed fallback row */}
                    <button
                      type="button"
                      onClick={() => handleSelectArea(manualQuery.trim())}
                      className="w-full py-3.5 px-1 text-left flex items-center justify-between gap-3 hover:bg-pink-50/40 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="pt-0.5 text-[#E11D48] shrink-0">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#E11D48] leading-snug">
                            Use &ldquo;{manualQuery.trim()}&rdquo;
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Proceed with this typed location
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#E11D48] shrink-0" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STEP 2: DOORSTEP ADDRESS FORM */
            <div className="space-y-4 pt-1 animate-in fade-in duration-200">
              <div className="p-3.5 bg-pink-50/70 border border-pink-100 rounded-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Navigation className="w-4 h-4 text-[#E11D48] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#E11D48] uppercase tracking-wide">
                      Selected Area
                    </p>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {selectedArea || 'Enter area below'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAreaManually(true)}
                  className="text-xs font-bold text-[#E11D48] hover:underline shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {(editingAreaManually || !selectedArea) && (
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    City / Area / Locality <span className="text-[#E11D48]">*</span>
                  </label>
                  <input
                    type="text"
                    value={selectedArea}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    onFocus={() => setEditingAreaManually(true)}
                    onChange={(e) => {
                      setEditingAreaManually(true);
                      setSelectedArea(e.target.value);
                    }}
                    placeholder="e.g. Naokothi, Begusarai or Harrakh"
                    className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-pink-500/15 text-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  House / Flat / Floor No. <span className="text-[#E11D48]">*</span>
                </label>
                <input
                  type="text"
                  value={houseNo}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => setHouseNo(e.target.value)}
                  placeholder="e.g. Ward 5, House 12"
                  className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-pink-500/15 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Apartment / Road / Mohalla
                </label>
                <input
                  type="text"
                  value={streetBuilding}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => setStreetBuilding(e.target.value)}
                  placeholder="e.g. Station Road / Main Chowk"
                  className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-pink-500/15 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Nearby Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={landmark}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Near Kali Mandir / High School"
                  className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-[#E11D48] focus:ring-2 focus:ring-pink-500/15 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Save Address As
                </label>
                <div className="flex gap-2">
                  {(['Home', 'Work', 'Other'] as const).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setAddressTag(tag)}
                      className={`flex-1 py-2.5 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        addressTag === tag
                          ? 'bg-[#E11D48] text-white border-[#E11D48] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tag === 'Home' && <Home className="w-3.5 h-3.5" />}
                      {tag === 'Work' && <Building2 className="w-3.5 h-3.5" />}
                      {tag === 'Other' && <Landmark className="w-3.5 h-3.5" />}
                      <span>{tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Full-Width Hot Pink CTA Button (Matches Swish Screenshot 5) */}
        <div className="px-4 pt-2 pb-[max(env(safe-area-inset-bottom,0px),16px)] bg-white border-t border-slate-100 shrink-0">
          {step === 'select' ? (
            <button
              type="button"
              onClick={() => {
                if (!selectedArea && manualQuery.trim()) {
                  setSelectedArea(manualQuery.trim());
                }
                setStep('doorstep');
              }}
              className="w-full py-3.5 bg-gradient-to-r from-[#E11D48] to-[#EC4899] hover:from-[#BE123C] hover:to-[#DB2777] active:scale-[0.99] text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add new address</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmAndSave}
              className="w-full py-3.5 bg-gradient-to-r from-[#E11D48] to-[#EC4899] hover:from-[#BE123C] hover:to-[#DB2777] active:scale-[0.99] text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Confirm & Save Address</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
