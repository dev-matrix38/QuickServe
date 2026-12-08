// Curated Home Services Catalog - QuickServe Marketplace
// Tailored for Begusarai, Naokothi & Tier-2/3 India: Electrician, Plumber,
// Labour Chowk / Thekedar Supply, Carpenter, Painter, Motor/RO & Tank Cleaning first.

export interface HomeServiceCard {
  id: string;
  title: string;
  title_hi: string;
  categorySlug: string;
  categoryId: string;
  subServiceName: string;
  image: string;
  startingPrice: number;
  duration_mins: number;
  tagline: string;
  filterGroup: 'all' | 'kitchen' | 'cleaning' | 'repairs' | 'labour';
  isPopular?: boolean;
  allowQuantity?: boolean;
  unitLabel?: string;
  unitLabel_hi?: string;
  includedTasks: string[];
  excludedTasks: string[];
  includedTasks_hi: string[];
  excludedTasks_hi: string[];
  materialsNote?: string;
  materialsNote_hi?: string;
}

export const professionalHomeServices: HomeServiceCard[] = [
  // ==========================================
  // 1. ELECTRICIAN, INVERTER & CCTV
  // ==========================================
  {
    id: 's-fan',
    title: 'Ceiling Fan & Switch Repair',
    title_hi: 'पंखा और स्विच बोर्ड मरम्मत',
    categorySlug: 'electrician',
    categoryId: 'cat-electrician',
    subServiceName: 'Fan & switchboard service',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80',
    startingPrice: 249,
    duration_mins: 35,
    tagline: 'Fan regulator fix, capacitor replacement & switch repair',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Ceiling fan inspection, capacitor check & regulator replacement',
      'Replacing burnt modular switch, 3-pin socket or board wiring',
      'Eliminating noisy fan hum or wobble alignment'
    ],
    excludedTasks: [
      'Motor copper rewinding for burnt coils (workshop job)',
      'New electrical switches/regulators (billed at MRP if needed)'
    ],
    includedTasks_hi: [
      'सीलिंग पंखे का कैपेसिटर या रेगुलेटर बदलना',
      'खराब या जला हुआ स्विच/सॉकेट बदलना',
      'पंखे की आवाज़ व बैलेंस ठीक करना'
    ],
    excludedTasks_hi: [
      'पंखे की मोटर वाइंडिंग (वर्कशॉप का काम)'
    ]
  },
  {
    id: 's-light-fitting',
    title: 'Light Fitting & LED Setup',
    title_hi: 'लाइट, ट्यूबलाइट व एलईडी फिटिंग',
    categorySlug: 'electrician',
    categoryId: 'cat-electrician',
    subServiceName: 'Lighting installation',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80',
    startingPrice: 199,
    duration_mins: 30,
    tagline: 'Install wall lights, ceiling LED panels, tube lights & holders',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Drilling and mounting LED batten, bulb holder or wall light',
      'Safe insulated wiring connection to existing switchboard',
      'Testing earthing and switch polarity'
    ],
    excludedTasks: [
      'High ladder work exceeding 12 feet without scaffolding'
    ],
    includedTasks_hi: [
      'नई ट्यूबलाइट, एलईडी पैनल या वॉल लाइट लगाना',
      'वायरिंग और अर्थिंग की जांच'
    ],
    excludedTasks_hi: [
      '12 फीट से ऊंची छत पर काम'
    ]
  },
  {
    id: 's-inverter-repair',
    title: 'Inverter, Battery & Cooler Setup',
    title_hi: 'इन्वर्टर, बैटरी व कूलर रिपेयर',
    categorySlug: 'electrician',
    categoryId: 'cat-electrician',
    subServiceName: 'Inverter wiring & cooler pump repair',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80',
    startingPrice: 299,
    duration_mins: 40,
    tagline: 'Single/double battery inverter setup, fuse fix & cooler motor/pump check',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Inverter wiring connection to room MCB/distribution points',
      'Battery terminal cleaning, distilled water check & backup diagnosis',
      'Desert cooler water pump, regulator & fan blade check'
    ],
    excludedTasks: [
      'New battery/inverter hardware or dead cell replacement'
    ],
    includedTasks_hi: [
      'इन्वर्टर का कमरे के स्विचबोर्ड से कनेक्शन',
      'बैटरी टर्मिनल सफाई और बैकअप फॉल्ट जांच',
      'कूलर पंप, वायरिंग और पंखे की जांच'
    ],
    excludedTasks_hi: [
      'नई बैटरी या नया इन्वर्टर'
    ]
  },
  {
    id: 's-mcb-repair',
    title: 'MCB Tripping & Short Circuit Fix',
    title_hi: 'एमसीबी ट्रिपिंग व शॉर्ट सर्किट रिपेयर',
    categorySlug: 'electrician',
    categoryId: 'cat-electrician',
    subServiceName: 'Electrical fault diagnosis',
    image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=600&auto=format&fit=crop&q=80',
    startingPrice: 499,
    duration_mins: 45,
    tagline: 'Troubleshoot frequent power cut, MCB tripping & burnt wires',
    filterGroup: 'repairs',
    includedTasks: [
      'Multimeter diagnosis of short-circuit loop in house circuit',
      'Isolating faulty appliance line and testing load balance',
      'Replacing faulty single or double pole MCB breaker'
    ],
    excludedTasks: [
      'Complete house concealed rewiring'
    ],
    includedTasks_hi: [
      'बार-बार एमसीबी गिरने का कारण ढूंढकर ठीक करना',
      'शॉर्ट सर्किट की लाइन अलग करना व एमसीबी बदलना'
    ],
    excludedTasks_hi: [
      'पूरे घर की नई वायरिंग'
    ]
  },
  {
    id: 's-cctv-setup',
    title: 'CCTV Camera Install & Repair',
    title_hi: 'सीसीटीवी कैमरा इंस्टॉलेशन व रिपेयर',
    categorySlug: 'electrician',
    categoryId: 'cat-electrician',
    subServiceName: 'CCTV camera & DVR/mobile view setup',
    image: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    startingPrice: 499,
    duration_mins: 60,
    tagline: 'Shop/home CCTV mounting, BNC/power cable check & phone live-view setup',
    filterGroup: 'repairs',
    includedTasks: [
      'Drilling & mounting CCTV dome/bullet camera at gate or shop',
      'BNC connector, power supply adapter & DVR port check',
      'Linking live camera feed to customer mobile phone app'
    ],
    excludedTasks: [
      'Cost of camera, DVR, hard disk & coaxial cable roll'
    ],
    includedTasks_hi: [
      'दुकान या घर पर सीसीटीवी कैमरा माउंटिंग',
      'BNC कनेक्टर, पावर एडॉप्टर व केबल की जांच',
      'मोबाइल फोन में लाइव कैमरा सेटअप'
    ],
    excludedTasks_hi: [
      'कैमरा, हार्ड डिस्क और वायर का खर्च'
    ]
  },

  // ==========================================
  // 2. PLUMBER, WATER MOTOR & TANK CLEANING
  // ==========================================
  {
    id: 's-plumbing-tap',
    title: 'Tap Repair & Replacement',
    title_hi: 'नल रिपेयर व नया नल लगाना',
    categorySlug: 'plumber',
    categoryId: 'cat-plumber',
    subServiceName: 'Dripping tap & mixer repair',
    image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=600&auto=format&fit=crop&q=80',
    startingPrice: 299,
    duration_mins: 35,
    tagline: 'Fix continuous water dripping, spindle & washer replacement',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Fixing dripping taps, replacing worn washers & brass spindle',
      'Installing new kitchen sink mixer, bib cock or angle valve',
      'Teflon tape waterproof sealing of pipe joints'
    ],
    excludedTasks: [
      'Breaking concealed bathroom tiles',
      'Cost of new replacement taps/faucets'
    ],
    includedTasks_hi: [
      'टपकते नल का वाशर या स्पिंडल बदलना',
      'नया नल, मिक्सर या जेट स्प्रे लगाना',
      'टेफ्लॉन टेप से लीकेज सील करना'
    ],
    excludedTasks_hi: [
      'दीवार की टाइल्स तोड़ना'
    ]
  },
  {
    id: 's-water-motor',
    title: 'Submersible & Water Motor Repair',
    title_hi: 'पानी मोटर / टुल्लू पंप रिपेयर',
    categorySlug: 'plumber',
    categoryId: 'cat-plumber',
    subServiceName: 'Tulu pump, capacitor & suction pipe fix',
    image: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=600&auto=format&fit=crop&q=80',
    startingPrice: 349,
    duration_mins: 45,
    tagline: 'Tulu pump air-lock fix, condenser change, starter & foot-valve repair',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Checking water motor air-lock, foot-valve & suction pipe leakage',
      'Replacing faulty starting capacitor / starter switch',
      'Testing water pressure flow to overhead terrace tank'
    ],
    excludedTasks: [
      'Extracting deep borewell submersible pipes needing crane',
      'Coil rewinding for burnt pump motors'
    ],
    includedTasks_hi: [
      'टुल्लू पंप में हवा निकलना व फुट-वाल्व जांच',
      'मोटर का कंडेंसर या स्टार्टर स्विच बदलना',
      'छत की टंकी तक पानी चढ़ने की जांच'
    ],
    excludedTasks_hi: [
      'मोटर की कॉइल वाइंडिंग या गहरी बोरिंग निकालना'
    ]
  },
  {
    id: 's-plumbing-pipe',
    title: 'Pipe Leakage & Seepage Fix',
    title_hi: 'पाइप लीकेज व सीपेज मरम्मत',
    categorySlug: 'plumber',
    categoryId: 'cat-plumber',
    subServiceName: 'Leakage diagnosis & sealing',
    image: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=600&auto=format&fit=crop&q=80',
    startingPrice: 399,
    duration_mins: 45,
    tagline: 'Locate water leaks, seal joints & replace cracked PVC pipes',
    filterGroup: 'repairs',
    includedTasks: [
      'Diagnosing wall seepage and dripping pipe joints',
      'Replacing cracked PVC / CPVC elbow, union & pipe section',
      'Pressure testing of pipe after sealant application'
    ],
    excludedTasks: [
      'Major wall demolition or underground water mains excavation'
    ],
    includedTasks_hi: [
      'लीक हो रहे पाइप और जोड़ों को ढूंढकर सील करना',
      'टूटी हुई पीवीसी फिटिंग बदलना'
    ],
    excludedTasks_hi: [
      'बड़ी दीवार तोड़ना'
    ]
  },
  {
    id: 's-plumbing-drain',
    title: 'Sink & Drainage Unclog',
    title_hi: 'सिंक व नाली ब्लॉकेज हटाना',
    categorySlug: 'plumber',
    categoryId: 'cat-plumber',
    subServiceName: 'Drainage clearing',
    image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80',
    startingPrice: 349,
    duration_mins: 40,
    tagline: 'Clear kitchen sink, washbasin & bathroom drain blockages',
    filterGroup: 'repairs',
    includedTasks: [
      'Unclogging washbasin bottle traps & clearing debris',
      'Clearing kitchen sink food blockages using mechanical wire',
      'Flushing drain for smooth free water flow'
    ],
    excludedTasks: [
      'Main municipal sewer line jetting'
    ],
    includedTasks_hi: [
      'वॉशबेसिन और सिंक के नीचे जमी गंदगी निकालना',
      'ड्रेन पाइप खोलकर पानी का बहाव चालू करना'
    ],
    excludedTasks_hi: [
      'मुख्य सीवर लाइन की सफाई'
    ]
  },
  {
    id: 's-tank-clean',
    title: 'Water Tank Cleaning (500L–2000L)',
    title_hi: 'छत की पानी टंकी सफाई',
    categorySlug: 'plumber',
    categoryId: 'cat-plumber',
    subServiceName: 'Terrace overhead tank wash & disinfection',
    image: '/images/bathroom_clean_3d.jpg',
    startingPrice: 399,
    duration_mins: 50,
    tagline: 'Silt removal, inner wall scrubbing & anti-algae wash for Sintex/plastic tanks',
    filterGroup: 'repairs',
    isPopular: true,
    allowQuantity: true,
    unitLabel: 'Tank',
    unitLabel_hi: 'टंकी',
    includedTasks: [
      'Draining sludge, mud & algae settled at tank bottom',
      'Thorough scrubbing of inner tank walls, lid & outlet pipe',
      'Antibacterial/chlorine rinse & clear water flush'
    ],
    excludedTasks: [
      'Underground cemented sump tanks above 3000L'
    ],
    includedTasks_hi: [
      'टंकी की तली में जमी काई और मिट्टी निकालना',
      'ब्रश से अंदरूनी दीवारों की गहरी धुलाई',
      'साफ पानी से रिंस करके टंकी तैयार करना'
    ],
    excludedTasks_hi: [
      '3000 लीटर से बड़े भूमिगत टैंक'
    ]
  },

  // ==========================================
  // 3. LABOUR CHOWK & THEKEDAR WORKFORCE SUPPLY
  // ==========================================
  {
    id: 's-labour-helper',
    title: 'Daily Helper / Mazdoor (Full Day)',
    title_hi: 'दिहाड़ी मज़दूर / हेल्पर (पूरा दिन)',
    categorySlug: 'labour',
    categoryId: 'cat-labour',
    subServiceName: 'Verified daily-wage helper (8 hrs shift)',
    image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&auto=format&fit=crop&q=80',
    startingPrice: 549,
    duration_mins: 480,
    tagline: 'Verified daily labour for material shifting, digging, debris & construction assist',
    filterGroup: 'labour',
    isPopular: true,
    allowQuantity: true,
    unitLabel: 'Helper',
    unitLabel_hi: 'मज़दूर',
    includedTasks: [
      'Full 8-hour day shift (9 AM – 5 PM with lunch break)',
      'Brick, sand, cement shifting, debris clearing & site help',
      'Verified local worker backed by our Thekedar network'
    ],
    excludedTasks: [
      'Specialized electrical/plumbing tool repairs (book specific trade)'
    ],
    includedTasks_hi: [
      'पूरा 8 घंटे का काम (ईंट, बालू, गिट्टी, मलबा व घर का भारी काम)',
      'आधार सत्यापित भरोसेमंद लोकल मज़दूर',
      'जरूरत के हिसाब से 1 से 15 मज़दूर एक साथ बुक करें'
    ],
    excludedTasks_hi: [
      'बिजली या प्लंबिंग का तकनीकी काम'
    ]
  },
  {
    id: 's-labour-mason',
    title: 'Raj Mistri / Mason (Brick & Plaster)',
    title_hi: 'राज मिस्त्री — चुनाई व प्लास्टर',
    categorySlug: 'labour',
    categoryId: 'cat-labour',
    subServiceName: 'Skilled Raj Mistri (full day shift)',
    image: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=80',
    startingPrice: 799,
    duration_mins: 480,
    tagline: 'Skilled mason for wall repair, plaster patch, chaukhat fixing & flooring',
    filterGroup: 'labour',
    isPopular: true,
    allowQuantity: true,
    unitLabel: 'Mistri',
    unitLabel_hi: 'मिस्त्री',
    includedTasks: [
      'Brickwork, plaster repair, crack filling & chaukhat setting',
      'Bathroom/kitchen floor tile fixing & waterproofing mortar',
      'Full 8-hour shift by experienced Raj Mistri'
    ],
    excludedTasks: [
      'Cement, bricks, sand & helper labour (add helpers separately or book Crew)'
    ],
    includedTasks_hi: [
      'दीवार चुनाई, प्लास्टर मरम्मत व चौखट सेट करना',
      'फर्श, बाथरूम स्लोप व टाइल रिपेयर',
      'अनुभवी राज मिस्त्री की 8 घंटे की ड्यूटी'
    ],
    excludedTasks_hi: [
      'सीमेंट, बालू, ईंट और सामग्री ग्राहक को देनी होगी'
    ]
  },
  {
    id: 's-labour-team',
    title: 'Thekedar Crew (1 Mistri + 2 Helpers)',
    title_hi: 'ठेकेदार टीम (1 मिस्त्री + 2 मज़दूर)',
    categorySlug: 'labour',
    categoryId: 'cat-labour',
    subServiceName: 'Complete 3-person construction/renovation crew',
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=600&auto=format&fit=crop&q=80',
    startingPrice: 1799,
    duration_mins: 480,
    tagline: 'Ready 3-person team from Thekedar desk — no Labour Chowk bargaining',
    filterGroup: 'labour',
    allowQuantity: true,
    unitLabel: 'Team',
    unitLabel_hi: 'टीम',
    includedTasks: [
      '1 Experienced Raj Mistri + 2 Verified Helpers for full day',
      'Ideal for roof boundary, bathroom remodel, seepage & slab repair',
      'Single transparent daily rate supervised by Thekedar partner'
    ],
    excludedTasks: [
      'Construction raw materials (cement, sand, brick, aggregate)'
    ],
    includedTasks_hi: [
      '1 अनुभवी राज मिस्त्री + 2 मज़दूर पूरे दिन के लिए',
      'छत बाउंड्री, बाथरूम मरम्मत, प्लास्टर व तोड़फोड़ के लिए बेस्ट',
      'लेबर चौक पर मोलभाव का झंझट खत्म — तय रेट पर टीम'
    ],
    excludedTasks_hi: [
      'निर्माण सामग्री ग्राहक द्वारा उपलब्ध कराई जाएगी'
    ]
  },

  // ==========================================
  // 4. CARPENTER & HOUSE PAINTER
  // ==========================================
  {
    id: 's-carpenter-door',
    title: 'Door, Lock & Hinge Repair',
    title_hi: 'बढ़ई — दरवाज़ा, लॉक व कब्जा रिपेयर',
    categorySlug: 'carpenter',
    categoryId: 'cat-carpenter',
    subServiceName: 'Door alignment, latch, handle & hinge fix',
    image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=600&auto=format&fit=crop&q=80',
    startingPrice: 249,
    duration_mins: 40,
    tagline: 'Fix jammed wooden doors, main door lock, tower bolt & loose hinges',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Planing/adjusting swollen wooden door that rubs floor/frame',
      'Installing or repairing door lock, Aldrop, handle & hinges',
      'Tightening loose cupboard doors & drawer channels'
    ],
    excludedTasks: [
      'Cost of new locks/hinges or full wooden door frame replacement'
    ],
    includedTasks_hi: [
      'फंसे या जमीन से रगड़ खाने वाले लकड़ी के दरवाज़े ठीक करना',
      'नया ताला, कुंडी, हैंडल व कब्जा लगाना',
      'अलमारी व दराज के चैनल ठीक करना'
    ],
    excludedTasks_hi: [
      'नये लॉक व हार्डवेयर का खर्च'
    ]
  },
  {
    id: 's-carpenter-furniture',
    title: 'Bed, Almirah & Furniture Repair',
    title_hi: 'पलंग, अलमारी व फर्नीचर मरम्मत',
    categorySlug: 'carpenter',
    categoryId: 'cat-carpenter',
    subServiceName: 'Bed box, modular cabinet & table assembly',
    image: 'https://images.unsplash.com/photo-1540574163026-643ea20ade25?w=600&auto=format&fit=crop&q=80',
    startingPrice: 349,
    duration_mins: 60,
    tagline: 'Double bed dismantling/repair, plywood reinforcement & curtain rod install',
    filterGroup: 'repairs',
    includedTasks: [
      'Repairing squeaky double bed frame, hydraulic lift & legs',
      'Wall drilling for curtain rods, mirrors, shelves & TV brackets',
      'Repairing study table, chair joints & wardrobe locks'
    ],
    excludedTasks: [
      'Fresh timber/plywood sheets & sunmica material cost'
    ],
    includedTasks_hi: [
      'पलंग के टूटे हिस्से, प्लाई या पाए मजबूत करना',
      'पर्दे की रॉड, शीशा, शेल्फ व टीवी ब्रैकेट ड्रिल करके लगाना',
      'अलमारी व टेबल की मरम्मत'
    ],
    excludedTasks_hi: [
      'नई प्लाईवुड या माइका का खर्च'
    ]
  },
  {
    id: 's-painter-day',
    title: 'House Painter & Wall Putty (Full Day)',
    title_hi: 'पेंटर — पुट्टी, प्राइमर व दीवार पेंटिंग',
    categorySlug: 'painter',
    categoryId: 'cat-painter',
    subServiceName: 'Experienced wall painter (full day)',
    image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=600&auto=format&fit=crop&q=80',
    startingPrice: 649,
    duration_mins: 480,
    tagline: 'Wall scraping, putty touch-up, dampness treatment & interior/exterior paint',
    filterGroup: 'labour',
    allowQuantity: true,
    unitLabel: 'Painter',
    unitLabel_hi: 'पेंटर',
    includedTasks: [
      'Full 8-hour shift by skilled wall painter with rollers/brushes',
      'Papdi scraping, wall putty filling, primer & double coat paint',
      'Wooden door enamel paint & balcony grill repainting'
    ],
    excludedTasks: [
      'Paint bucket, putty bag, primer & sandpaper material cost'
    ],
    includedTasks_hi: [
      'कुशल पेंटर की पूरे 8 घंटे की ड्यूटी',
      'दीवार खुरचकर पुट्टी, प्राइमर व पेंट करना',
      'दरवाज़े, खिड़की व ग्रिल पर ऑयल पेंट'
    ],
    excludedTasks_hi: [
      'पेंट, पुट्टी व प्राइमर की सामग्री ग्राहक को देनी होगी'
    ]
  },

  // ==========================================
  // 5. AC, RO PURIFIER & APPLIANCES
  // ==========================================
  {
    id: 's-ac-service',
    title: 'AC Power Jet Servicing',
    title_hi: 'एसी पावर जेट सर्विसिंग',
    categorySlug: 'ac-repair',
    categoryId: 'cat-ac-repair',
    subServiceName: 'High-pressure AC foam jet wash',
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=600&auto=format&fit=crop&q=80',
    startingPrice: 499,
    duration_mins: 45,
    tagline: 'High-pressure water jet cleaning of indoor and outdoor coils',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Indoor unit coil, blower & filter high-pressure jet wash',
      'Outdoor unit condenser coil wash & debris removal',
      'Drain tray & pipe clearing to prevent indoor water dripping'
    ],
    excludedTasks: [
      'Refrigerant gas top-up or PCB circuit replacement (quoted upfront)'
    ],
    includedTasks_hi: [
      'अंदर और बाहर की यूनिट की हाई-प्रेशर जेट धुलाई',
      'फिल्टर सफाई और एंटीबैक्टीरियल स्प्रे',
      'ड्रेन पाइप की सफाई ताकि पानी न टपके'
    ],
    excludedTasks_hi: [
      'गैस रीफिल या पीसीबी बदलना'
    ]
  },
  {
    id: 's-ro-service',
    title: 'RO Water Purifier Service & Filter',
    title_hi: 'आरओ (RO) सर्विस और फिल्टर बदलाव',
    categorySlug: 'ac-repair',
    categoryId: 'cat-ro',
    subServiceName: 'RO TDS check, membrane & sediment filter service',
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600&auto=format&fit=crop&q=80',
    startingPrice: 399,
    duration_mins: 45,
    tagline: 'TDS test, sediment/carbon filter cleaning, membrane check & leak fix',
    filterGroup: 'repairs',
    isPopular: true,
    includedTasks: [
      'Digital TDS water purity check & pump pressure inspection',
      'Cleaning storage tank, sediment filter, carbon filter & UV tube',
      'Fixing slow water flow or waste-pipe continuous leakage'
    ],
    excludedTasks: [
      'New RO filter cartridges/membrane (standard MRP extra if replaced)'
    ],
    includedTasks_hi: [
      'डिजिटल मीटर से पानी का TDS और प्रेशर जांचना',
      'RO टैंक, सेडिमेंट व कार्बन फिल्टर की सफाई',
      'धीमा पानी आना या पाइप लीकेज ठीक करना'
    ],
    excludedTasks_hi: [
      'नये फिल्टर कार्ट्रिज या मेम्ब्रेन का खर्च'
    ]
  },
  {
    id: 's-appliance-repair',
    title: 'Washing Machine & Fridge Repair',
    title_hi: 'वाशिंग मशीन और फ्रिज रिपेयर',
    categorySlug: 'ac-repair',
    categoryId: 'cat-ac-repair',
    subServiceName: 'Doorstep appliance diagnostic & fix',
    image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=600&auto=format&fit=crop&q=80',
    startingPrice: 399,
    duration_mins: 45,
    tagline: 'Diagnosis & repair by certified appliance technician',
    filterGroup: 'repairs',
    includedTasks: [
      'Complete diagnostic of motor, drum, thermostat & PCB sensor',
      'Washing machine drum spinning or drainage issue fix',
      'Single/double door refrigerator cooling loss diagnosis'
    ],
    excludedTasks: [
      'Cost of new spare parts or compressor gas refill'
    ],
    includedTasks_hi: [
      'मोटर, ड्रम और थर्मोस्टेट की पूरी जांच',
      'पानी न निकलने या ड्रम न घूमने की समस्या ठीक करना',
      'फ्रिज में कूलिंग की जांच'
    ],
    excludedTasks_hi: [
      'नये स्पेयर पार्ट्स का खर्च'
    ]
  },

  // ==========================================
  // 6. MOVING HELP & TRANSPORT
  // ==========================================
  {
    id: 's-moving-truck',
    title: 'Mini Truck / Tempo on Demand',
    title_hi: 'मिनी ट्रक / टेम्पो ऑन डिमांड',
    categorySlug: 'packers',
    categoryId: 'cat-packers',
    subServiceName: 'Local goods transport',
    image: 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=600&auto=format&fit=crop&q=80',
    startingPrice: 799,
    duration_mins: 60,
    tagline: 'Tata Ace / Champion vehicle for local furniture & goods transport',
    filterGroup: 'repairs',
    includedTasks: [
      'Direct doorstep arrival of mini truck for point-to-point transit',
      'Transit within city zone for furniture, boxes, luggage',
      'Secure cargo tying with ropes & tarpaulin'
    ],
    excludedTasks: [
      'Toll and outside-district highway permit charges'
    ],
    includedTasks_hi: [
      'घर के सामान के लिए मिनी ट्रक ऑन डिमांड',
      'रस्सी और तिरपाल से सुरक्षित सामान'
    ],
    excludedTasks_hi: [
      'टोल टैक्स अलग से रहेगा'
    ]
  },
  {
    id: 's-moving-helpers',
    title: 'Shifting & Loading Helpers',
    title_hi: 'सामान शिफ्टिंग व लोडिंग हेल्पर',
    categorySlug: 'packers',
    categoryId: 'cat-packers',
    subServiceName: 'Heavy lifting & loading helpers',
    image: 'https://images.unsplash.com/photo-1600518464441-9154a4dea21b?w=600&auto=format&fit=crop&q=80',
    startingPrice: 499,
    duration_mins: 60,
    tagline: 'Strong helpers for loading, unloading & carrying heavy goods up stairs',
    filterGroup: 'labour',
    allowQuantity: true,
    unitLabel: 'Helper',
    unitLabel_hi: 'हेल्पर',
    includedTasks: [
      'Carrying heavy furniture, sofa, beds, fridge across stairs',
      'Loading and unloading into vehicle carefully',
      'Placing heavy items in designated rooms'
    ],
    excludedTasks: [
      'Packing boxes and bubble wrap'
    ],
    includedTasks_hi: [
      'भारी फर्नीचर, फ्रिज, सोफा सीढ़ियों से चढ़ाना/उतारना',
      'गाड़ी में सामान लोड और अनलोड करना'
    ],
    excludedTasks_hi: [
      'बॉक्स और पैकिंग सामग्री अतिरिक्त'
    ]
  },
  {
    id: 's-packing',
    title: 'Luggage & Box Packing Help',
    title_hi: 'पैकिंग व अनपैकिंग सहायता',
    categorySlug: 'packers',
    categoryId: 'cat-packers',
    subServiceName: 'Cardboard box & luggage packing',
    image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&auto=format&fit=crop&q=80',
    startingPrice: 349,
    duration_mins: 45,
    tagline: 'Neat packing of kitchen crockery, books, clothes & carton sealing',
    filterGroup: 'repairs',
    includedTasks: [
      'Wrapping delicate kitchenware with protective sheets',
      'Boxing and sealing cartons with strong adhesive tape'
    ],
    excludedTasks: [
      'Cartons and packing material cost'
    ],
    includedTasks_hi: [
      'कांच के बर्तन और कपड़े डिब्बों में पैक करना',
      'टेप लगाना और डिब्बों पर मार्कर से लिखना'
    ],
    excludedTasks_hi: [
      'कार्टन बॉक्स का खर्च'
    ]
  },

  // ==========================================
  // 7. SPECIALTY CLEANING & KITCHEN HELP
  // ==========================================
  {
    id: 's-bathroom',
    title: 'Bathroom Deep Cleaning',
    title_hi: 'बाथरूम की गहरी सफाई',
    categorySlug: 'maid-helper',
    categoryId: 'cat-maid',
    subServiceName: 'Deep bathroom sanitization',
    image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=600&auto=format&fit=crop&q=80',
    startingPrice: 399,
    duration_mins: 45,
    tagline: 'Spotless tiles, commode, mirror and sink descaling',
    filterGroup: 'cleaning',
    includedTasks: [
      'Toilet pot, commode rim & jet thorough scrubbing',
      'Wall tile soap scum, scaling & yellow stain removal',
      'Chrome tap, showerhead & fixtures descaling & shine'
    ],
    excludedTasks: [
      'Underground sewer line unclogging or tile replacement'
    ],
    includedTasks_hi: [
      'टॉयलेट पॉट, सीट रिम और जेट की ब्रश से गहरी सफाई',
      'दीवार की टाइल्स पर साबुन व पानी के जिद्दी दाग हटाना',
      'नल, शॉवर और क्रोम फिटिंग्स से खारे पानी के निशान हटाना'
    ],
    excludedTasks_hi: [
      'सीवर लाइन की खुदाई या टाइल्स बदलना'
    ]
  },
  {
    id: 's-kitchen-prep',
    title: 'Kitchen Platform & Chimney Clean',
    title_hi: 'किचन स्लैब व गैस चूल्हा सफाई',
    categorySlug: 'maid-helper',
    categoryId: 'cat-maid',
    subServiceName: 'Degreasing cooking counter',
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80',
    startingPrice: 249,
    duration_mins: 40,
    tagline: 'Countertop degreasing, stove burner scrub & tile shine',
    filterGroup: 'kitchen',
    includedTasks: [
      'Gas stove top, brass burners & drip tray degreasing',
      'Granite kitchen platform & backsplash tile scrub',
      'Kitchen sink scrubbing and drain strainer clearing'
    ],
    excludedTasks: [
      'Opening motor chimney duct motor assembly'
    ],
    includedTasks_hi: [
      'गैस चूल्हा, बर्नर और स्लैब से तेल-मसाले के दाग हटाना',
      'किचन सिंक और जाली की गहरी सफाई'
    ],
    excludedTasks_hi: [
      'चिमनी की मोटर खोलना'
    ]
  },
  {
    id: 's-fridge',
    title: 'Refrigerator Deep Sanitization',
    title_hi: 'फ्रिज की अंदरूनी सफाई',
    categorySlug: 'maid-helper',
    categoryId: 'cat-maid',
    subServiceName: 'Food-safe fridge detailing',
    image: 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=600&auto=format&fit=crop&q=80',
    startingPrice: 299,
    duration_mins: 40,
    tagline: 'Shelves removal, odor removal & antibacterial wipe',
    filterGroup: 'kitchen',
    includedTasks: [
      'Removing all shelves, crisper baskets & door racks',
      'Warm soap wash of all trays and antibacterial wipe'
    ],
    excludedTasks: [
      'Gas refill or electrical compressor repair'
    ],
    includedTasks_hi: [
      'फ्रिज की सभी ट्रे और बास्केट धोकर साफ करना',
      'रबर गास्केट से फंगस हटाना व बदबू दूर करना'
    ],
    excludedTasks_hi: [
      'गैस रिफिल या कंप्रेसर रिपेयर'
    ]
  },
  {
    id: 's-hourly',
    title: 'Hourly House Helper',
    title_hi: 'प्रति घंटा घरेलू सहायता',
    categorySlug: 'maid-helper',
    categoryId: 'cat-maid',
    subServiceName: 'Emergency household helper',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600&auto=format&fit=crop&q=80',
    startingPrice: 199,
    duration_mins: 60,
    tagline: 'On-demand helper for dusting, mopping & kitchen chores',
    filterGroup: 'cleaning',
    includedTasks: [
      'Room tidying, dusting & organizing items',
      'Floor sweeping and disinfectant mopping'
    ],
    excludedTasks: [
      'Heavy furniture lifting (>15 kg) or high ladder work'
    ],
    includedTasks_hi: [
      'कमरे की व्यवस्था, डस्टिंग और सामान व्यवस्थित करना',
      'झाड़ू लगाना और फर्श का फिनाइल पोछा'
    ],
    excludedTasks_hi: [
      'भारी फर्नीचर (15 किग्रा से अधिक) उठाना'
    ],
    materialsNote: 'Customer to provide broom, mop, cleaning liquids & bucket.'
  },
  {
    id: 's-sweeping',
    title: 'Floor Sweeping & Mopping',
    title_hi: 'झाड़ू और पोछा सेवा',
    categorySlug: 'maid-helper',
    categoryId: 'cat-maid',
    subServiceName: 'Disinfectant floor care',
    image: 'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600&auto=format&fit=crop&q=80',
    startingPrice: 149,
    duration_mins: 35,
    tagline: 'Corner-to-corner floor sweeping & fragrant phenyl mopping',
    filterGroup: 'cleaning',
    includedTasks: [
      'Dry sweeping of all rooms, living area & balconies',
      'Disinfectant germ-kill wet mopping of all hard floors'
    ],
    excludedTasks: [
      'Industrial floor grinding'
    ],
    includedTasks_hi: [
      'सभी कमरों में अच्छी तरह झाड़ू लगाना',
      'फिनाइल और कीटाणुनाशक से गीला पोछा लगाना'
    ],
    excludedTasks_hi: [
      'मशीन से मार्बल घिसाई'
    ]
  },
  {
    id: 's-utensils',
    title: 'Utensil Dishwashing & Sink Clean',
    title_hi: 'बर्तन धुलाई और सिंक सफाई',
    categorySlug: 'maid-helper',
    categoryId: 'cat-maid',
    subServiceName: 'Utensil washing & kitchen sink clearing',
    image: '/images/utensils_3d.jpg',
    startingPrice: 149,
    duration_mins: 30,
    tagline: 'Dish scrub, foam rinse, drying rack & sink hygiene',
    filterGroup: 'kitchen',
    includedTasks: [
      'Scrubbing and washing all dirty utensils, pans & plates',
      'Scrubbing kitchen sink basin, tap & drain trap'
    ],
    excludedTasks: [
      'Chemical chimney degreasing'
    ],
    includedTasks_hi: [
      'बर्तनों की साबुन व स्क्रबर से अच्छी धुलाई',
      'सिंक और जाली की पूरी सफाई'
    ],
    excludedTasks_hi: [
      'चिमनी की केमिकल सफाई'
    ],
    materialsNote: 'Customer to provide dishwash bar/liquid, scrubber and clean water.'
  },
  {
    id: 's-cook-meal',
    title: 'Daily Home Meal Cook',
    title_hi: 'दैनिक भोजन कुक',
    categorySlug: 'cook',
    categoryId: 'cat-cook',
    subServiceName: 'Fresh home cooked meal',
    image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=600&auto=format&fit=crop&q=80',
    startingPrice: 349,
    duration_mins: 60,
    tagline: 'Fresh breakfast, lunch, or dinner cooked right in your kitchen',
    filterGroup: 'kitchen',
    includedTasks: [
      'Preparing 1 sabzi, 1 dal, fresh rotis/phulkas, and rice',
      'Custom spice levels & kitchen platform wipe clean'
    ],
    excludedTasks: [
      'Groceries and vegetables'
    ],
    includedTasks_hi: [
      '1 सब्जी, दाल, ताज़ी रोटियां और चावल बनाना',
      'किचन स्लैब की सफाई'
    ],
    excludedTasks_hi: [
      'राशन व सब्जियां ग्राहक को देनी होंगी'
    ]
  },
  {
    id: 's-cook-party',
    title: 'Party & Gathering Cook',
    title_hi: 'पार्टी भोजन कुक (5-8 लोग)',
    categorySlug: 'cook',
    categoryId: 'cat-cook',
    subServiceName: 'Special dishes for 5-8 guests',
    image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&auto=format&fit=crop&q=80',
    startingPrice: 899,
    duration_mins: 120,
    tagline: 'Multi-course festive meal for family get-togethers & guests',
    filterGroup: 'kitchen',
    includedTasks: [
      '2 Special curries/gravies + Dal + Pulao + Breads'
    ],
    excludedTasks: [
      'Grocery raw materials & table serving staff'
    ],
    includedTasks_hi: [
      'पार्टी के लिए 2 विशेष सब्जियां, दाल, पुलाव व रोटी'
    ],
    excludedTasks_hi: [
      'सामग्री मेजबान द्वारा दी जाएगी'
    ]
  }
];
