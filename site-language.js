(function () {
  var languageKey = 'siteLanguage';
  var languages = {
    en: { name: 'English', flag: '🇬🇧' },
    ur: { name: 'Urdu', flag: '🇵🇰' },
    hi: { name: 'Hindi', flag: '🇮🇳' },
    ar: { name: 'Arabic', flag: '🇸🇦' },
    tr: { name: 'Turkish', flag: '🇹🇷' },
    ru: { name: 'Russian', flag: '🇷🇺' },
    es: { name: 'Spanish', flag: '🇪🇸' },
    fr: { name: 'French', flag: '🇫🇷' }
  };
  var translations = {
    ur: {
      'Calculation': 'حساب',
      'HOME': 'ہوم', 'ABOUT US': 'ہمارے بارے میں', 'CONTACT US': 'رابطہ کریں', 'AVIATOR': 'ایوی ایٹر', 'LUCKY JET': 'لکی جیٹ',
      'WELCOME': 'خوش آمدید', 'WELCOME BACK': 'واپس خوش آمدید', 'I AM': 'میں ہوں', 'Powered by': 'پیشکش', 'LOG OUT': 'لاگ آؤٹ',
      'Search...': 'تلاش کریں...', 'Search site': 'سائٹ تلاش کریں', 'Toggle search bar': 'تلاش بار کھولیں', 'Toggle mobile navigation': 'موبائل نیویگیشن کھولیں',
      'Loading...': 'لوڈ ہو رہا ہے...', 'Loading live round data...': 'لائیو راؤنڈ ڈیٹا لوڈ ہو رہا ہے...', 'Loading live round data': 'لائیو راؤنڈ ڈیٹا لوڈ ہو رہا ہے',
      'Round data status': 'راؤنڈ ڈیٹا کی حالت', 'All available rounds unlocked': 'تمام دستیاب راؤنڈز کھلے ہیں', 'LIVE ROUNDS': 'لائیو راؤنڈز',
      'No live round data': 'کوئی لائیو راؤنڈ ڈیٹا نہیں', 'Unable to load live round data': 'لائیو راؤنڈ ڈیٹا لوڈ نہیں ہو سکا',
      'Showing cached data; updating...': 'محفوظ ڈیٹا دکھایا جا رہا ہے؛ تازہ کیا جا رہا ہے...',
      'Sign in to unlock this round': 'اس راؤنڈ کو کھولنے کے لیے سائن ان کریں', 'Sign In': 'سائن ان', 'Sign Up': 'سائن اپ',
      'Password': 'پاس ورڈ', 'Your name': 'آپ کا نام', 'Search multiplier (e.g. 2x)': 'ملٹی پلائر تلاش کریں (مثلاً 2x)',
      'STAKE': 'اسٹیک', 'TODAY 10X': 'آج 10X', '100X+': '100X+', 'SEARCH TIME': 'وقت تلاش کریں', 'DATE WISE SEARCH': 'تاریخ کے مطابق تلاش',
      'Select date': 'تاریخ منتخب کریں', 'Show rounds': 'راؤنڈز دکھائیں', 'All Data': 'تمام ڈیٹا', '10x Only': 'صرف 10x',
      'SHOW RESULTS': 'نتائج دکھائیں', 'DOWNLOAD PDF': 'PDF ڈاؤن لوڈ کریں', 'SEARCH': 'تلاش کریں', 'Close stake search': 'اسٹیک تلاش بند کریں',
      'Highest': 'سب سے زیادہ', 'Average': 'اوسط', 'Rounds': 'راؤنڈز', 'All Rounds': 'تمام راؤنڈز', 'Today': 'آج',
      'All Loaded': 'سب لوڈ ہو گیا', 'LOAD MORE': 'مزید لوڈ کریں', 'NO DATA': 'ڈیٹا نہیں', 'LOADING...': 'لوڈ ہو رہا ہے',
      'Select any minute box (1 to 60)': 'کوئی بھی منٹ منتخب کریں (1 سے 60)', 'Select Language': 'زبان منتخب کریں',
      'SIGN IN': 'سائن ان', 'Create Account': 'اکاؤنٹ بنائیں', 'No account?': 'اکاؤنٹ نہیں ہے؟',
      'Already have an account?': 'کیا پہلے سے اکاؤنٹ ہے؟', 'SIGN UP FOR ACCESS': 'رسائی کے لیے سائن اپ کریں',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'وقت تلاش کریں (مثلاً 11:15) تاکہ اس گھنٹے کے آغاز سے ڈیٹا دیکھیں (11:00–11:15)۔',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'آج اس منٹ میں ہونے والے 100x راؤنڈز دیکھنے کے لیے کوئی بھی منٹ منتخب کریں۔',
      'Select a minute box': 'ایک منٹ منتخب کریں', 'Min': 'منٹ', 'No 10x rounds on this date': 'اس تاریخ پر کوئی 10x راؤنڈ نہیں',
      'No data for this date': 'اس تاریخ کے لیے کوئی ڈیٹا نہیں', 'No rounds found in this bracket': 'اس حد میں کوئی راؤنڈ نہیں ملا',
      'Unable to refresh live round data; showing last data': 'لائیو راؤنڈ ڈیٹا تازہ نہیں ہو سکا؛ پچھلا ڈیٹا دکھایا جا رہا ہے',
      'BACK': 'واپس', 'Close 100x panel': '100x پینل بند کریں', 'Close time search': 'وقت کی تلاش بند کریں',
      'Close filtered results': 'فلٹر شدہ نتائج بند کریں', 'TODAY 10x': 'آج 10x', '100x & Above': '100x اور اس سے زیادہ',
      '100X+ Minute Breakdown (1 to 60 Mins)': '100X+ منٹ کی تفصیل (1 سے 60 منٹ)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x → متعلقہ حد (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x یا زیادہ',
      'All rounds': 'تمام راؤنڈز', 'All': 'تمام', '10x and above': '10x اور زیادہ',
      '100x Min': '100x منٹ', '100x & Above - Minute': '100x یا زیادہ - منٹ', TIME: 'وقت',
      'Data loaded for': 'ڈیٹا لوڈ ہو گیا:', 'No data for': 'ڈیٹا نہیں ملا:',
      'Live round data loaded': 'لائیو راؤنڈ ڈیٹا لوڈ ہو گیا', 'Minute': 'منٹ',
      'round(s) found (100x+)': 'راؤنڈ ملے (100x+)',
      'Loading data for': 'ڈیٹا لوڈ ہو رہا ہے:', 'Unable to load data for': 'اس تاریخ کا ڈیٹا لوڈ نہیں ہو سکا:',
      'Showing rounds': 'دکھایا جا رہا ہے۔ راؤنڈز:', 'Account created! Welcome to MR PINK.': 'اکاؤنٹ بن گیا! MR PINK میں خوش آمدید۔',
      'Signed in! Welcome back.': 'سائن ان ہو گیا! دوبارہ خوش آمدید۔',
      'WELCOME — Lucky': 'خوش آمدید — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'ایوی ایٹر — مکمل ڈیٹا | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'لکی جیٹ — مکمل ڈیٹا | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'راؤنڈز — MR,PINK X NAAZ10x',
      'Global Time': 'عالمی وقت', 'Unable to load data': 'ڈیٹا لوڈ نہیں ہو سکا', 'No data': 'کوئی ڈیٹا نہیں',
      'DATA UNAVAILABLE': 'ڈیٹا دستیاب نہیں'
    },
    hi: {
      'Calculation': 'गणना',
      'HOME': 'होम', 'ABOUT US': 'हमारे बारे में', 'CONTACT US': 'संपर्क करें', 'AVIATOR': 'एविएटर', 'LUCKY JET': 'लकी जेट',
      'WELCOME': 'स्वागत है', 'WELCOME BACK': 'वापस स्वागत है', 'I AM': 'मैं हूँ', 'Powered by': 'द्वारा संचालित', 'LOG OUT': 'लॉग आउट',
      'Search...': 'खोजें...', 'Search site': 'साइट खोजें', 'Toggle search bar': 'खोज बार खोलें', 'Toggle mobile navigation': 'मोबाइल नेविगेशन खोलें',
      'Loading...': 'लोड हो रहा है...', 'Loading live round data...': 'लाइव राउंड डेटा लोड हो रहा है...', 'Loading live round data': 'लाइव राउंड डेटा लोड हो रहा है',
      'Round data status': 'राउंड डेटा स्थिति', 'All available rounds unlocked': 'सभी उपलब्ध राउंड अनलॉक हैं', 'LIVE ROUNDS': 'लाइव राउंड',
      'No live round data': 'कोई लाइव राउंड डेटा नहीं', 'Unable to load live round data': 'लाइव राउंड डेटा लोड नहीं हो सका',
      'Showing cached data; updating...': 'सहेजा गया डेटा दिख रहा है; अपडेट हो रहा है...',
      'Sign in to unlock this round': 'इस राउंड को अनलॉक करने के लिए साइन इन करें', 'Sign In': 'साइन इन', 'Sign Up': 'साइन अप',
      'Password': 'पासवर्ड', 'Your name': 'आपका नाम', 'Search multiplier (e.g. 2x)': 'मल्टीप्लायर खोजें (जैसे 2x)',
      'STAKE': 'दांव', 'TODAY 10X': 'आज 10X', '100X+': '100X+', 'SEARCH TIME': 'समय खोजें', 'DATE WISE SEARCH': 'तारीख के अनुसार खोजें',
      'Select date': 'तारीख चुनें', 'Show rounds': 'राउंड दिखाएँ', 'All Data': 'सभी डेटा', '10x Only': 'केवल 10x',
      'SHOW RESULTS': 'परिणाम दिखाएँ', 'DOWNLOAD PDF': 'PDF डाउनलोड करें', 'SEARCH': 'खोजें', 'Close stake search': 'दांव खोज बंद करें',
      'Highest': 'अधिकतम', 'Average': 'औसत', 'Rounds': 'राउंड', 'All Rounds': 'सभी राउंड', 'Today': 'आज',
      'All Loaded': 'सब लोड हो गया', 'LOAD MORE': 'और लोड करें', 'NO DATA': 'कोई डेटा नहीं', 'LOADING...': 'लोड हो रहा है',
      'Select any minute box (1 to 60)': 'कोई भी मिनट बॉक्स चुनें (1 से 60)', 'Select Language': 'भाषा चुनें',
      'SIGN IN': 'साइन इन', 'Create Account': 'खाता बनाएँ', 'No account?': 'खाता नहीं है?',
      'Already have an account?': 'पहले से खाता है?', 'SIGN UP FOR ACCESS': 'एक्सेस के लिए साइन अप करें',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'उस घंटे की शुरुआत से डेटा देखने के लिए समय खोजें (जैसे 11:15; 11:00–11:15)।',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'आज उस मिनट में हुए 100x राउंड देखने के लिए कोई भी मिनट चुनें।',
      'Select a minute box': 'एक मिनट चुनें', 'Min': 'मिनट', 'No 10x rounds on this date': 'इस तारीख को कोई 10x राउंड नहीं',
      'No data for this date': 'इस तारीख के लिए कोई डेटा नहीं', 'No rounds found in this bracket': 'इस सीमा में कोई राउंड नहीं मिला',
      'Unable to refresh live round data; showing last data': 'लाइव राउंड डेटा अपडेट नहीं हो सका; पिछला डेटा दिखाया जा रहा है',
      'BACK': 'वापस', 'Close 100x panel': '100x पैनल बंद करें', 'Close time search': 'समय खोज बंद करें',
      'Close filtered results': 'फ़िल्टर किए परिणाम बंद करें', 'TODAY 10x': 'आज 10x', '100x & Above': '100x और अधिक',
      '100X+ Minute Breakdown (1 to 60 Mins)': '100X+ मिनट विवरण (1 से 60 मिनट)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x → वह सीमा (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x और अधिक',
      'All rounds': 'सभी राउंड', 'All': 'सभी', '10x and above': '10x और अधिक',
      '100x Min': '100x मिनट', '100x & Above - Minute': '100x और अधिक - मिनट', TIME: 'समय',
      'Data loaded for': 'डेटा लोड हुआ:', 'No data for': 'डेटा नहीं मिला:',
      'Live round data loaded': 'लाइव राउंड डेटा लोड हुआ', 'Minute': 'मिनट',
      'round(s) found (100x+)': 'राउंड मिले (100x+)',
      'Loading data for': 'डेटा लोड हो रहा है:', 'Unable to load data for': 'इस तारीख का डेटा लोड नहीं हो सका:',
      'Showing rounds': 'राउंड दिखाए जा रहे हैं:', 'Account created! Welcome to MR PINK.': 'खाता बन गया! MR PINK में आपका स्वागत है।',
      'Signed in! Welcome back.': 'साइन इन हो गया! वापस स्वागत है।',
      'WELCOME — Lucky': 'स्वागत — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'एविएटर — पूरा डेटा | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'लकी जेट — पूरा डेटा | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'राउंड — MR,PINK X NAAZ10x',
      'Global Time': 'वैश्विक समय', 'Unable to load data': 'डेटा लोड नहीं हो सका', 'No data': 'कोई डेटा नहीं',
      'DATA UNAVAILABLE': 'डेटा उपलब्ध नहीं'
    },
    ar: {
      'Calculation': 'الحساب',
      'HOME': 'الرئيسية', 'ABOUT US': 'معلومات عنا', 'CONTACT US': 'اتصل بنا', 'AVIATOR': 'أفياتور', 'LUCKY JET': 'لاكي جيت',
      'WELCOME': 'مرحبًا', 'WELCOME BACK': 'مرحبًا بعودتك', 'I AM': 'أنا', 'Powered by': 'بدعم من', 'LOG OUT': 'تسجيل الخروج',
      'Search...': 'بحث...', 'Search site': 'البحث في الموقع', 'Toggle search bar': 'فتح شريط البحث', 'Toggle mobile navigation': 'فتح قائمة الهاتف',
      'Loading...': 'جارٍ التحميل...', 'Loading live round data...': 'جارٍ تحميل بيانات الجولات المباشرة...', 'Loading live round data': 'جارٍ تحميل بيانات الجولات المباشرة',
      'Round data status': 'حالة بيانات الجولة', 'All available rounds unlocked': 'جميع الجولات المتاحة مفتوحة', 'LIVE ROUNDS': 'جولات مباشرة',
      'No live round data': 'لا توجد بيانات جولات مباشرة', 'Unable to load live round data': 'تعذر تحميل بيانات الجولات المباشرة',
      'Showing cached data; updating...': 'عرض البيانات المحفوظة؛ جارٍ التحديث...',
      'Sign in to unlock this round': 'سجّل الدخول لفتح هذه الجولة', 'Sign In': 'تسجيل الدخول', 'Sign Up': 'إنشاء حساب',
      'Password': 'كلمة المرور', 'Your name': 'اسمك', 'Search multiplier (e.g. 2x)': 'ابحث عن المضاعف (مثل 2x)',
      'STAKE': 'رهان', 'TODAY 10X': '10X اليوم', '100X+': '100X+', 'SEARCH TIME': 'بحث بالوقت', 'DATE WISE SEARCH': 'بحث حسب التاريخ',
      'Select date': 'اختر التاريخ', 'Show rounds': 'عرض الجولات', 'All Data': 'كل البيانات', '10x Only': '10x فقط',
      'SHOW RESULTS': 'عرض النتائج', 'DOWNLOAD PDF': 'تنزيل PDF', 'SEARCH': 'بحث', 'Close stake search': 'إغلاق بحث الرهان',
      'Highest': 'الأعلى', 'Average': 'المتوسط', 'Rounds': 'الجولات', 'All Rounds': 'كل الجولات', 'Today': 'اليوم',
      'All Loaded': 'اكتمل التحميل', 'LOAD MORE': 'تحميل المزيد', 'NO DATA': 'لا توجد بيانات', 'LOADING...': 'جارٍ التحميل',
      'Select any minute box (1 to 60)': 'اختر أي دقيقة (1 إلى 60)', 'Select Language': 'اختر اللغة',
      'SIGN IN': 'تسجيل الدخول', 'Create Account': 'إنشاء حساب', 'No account?': 'ليس لديك حساب؟',
      'Already have an account?': 'لديك حساب بالفعل؟', 'SIGN UP FOR ACCESS': 'سجّل للحصول على الوصول',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'ابحث عن وقت (مثل 11:15) لعرض البيانات منذ بداية تلك الساعة (11:00–11:15).',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'اختر أي دقيقة لعرض جولات 100x التي حدثت خلالها اليوم.',
      'Select a minute box': 'اختر دقيقة', 'Min': 'د', 'No 10x rounds on this date': 'لا توجد جولات 10x في هذا التاريخ',
      'No data for this date': 'لا توجد بيانات لهذا التاريخ', 'No rounds found in this bracket': 'لم يتم العثور على جولات ضمن هذا النطاق',
      'Unable to refresh live round data; showing last data': 'تعذر تحديث بيانات الجولات؛ يتم عرض البيانات السابقة',
      'BACK': 'رجوع', 'Close 100x panel': 'إغلاق لوحة 100x', 'Close time search': 'إغلاق البحث بالوقت',
      'Close filtered results': 'إغلاق النتائج المفلترة', 'TODAY 10x': '10x اليوم', '100x & Above': '100x فأكثر',
      '100X+ Minute Breakdown (1 to 60 Mins)': 'تفاصيل 100X+ حسب الدقيقة (1 إلى 60)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x ← النطاق (2.00–2.99x) · 10x ← 10–99.99x · 100x ← 100x فأكثر',
      'All rounds': 'كل الجولات', 'All': 'الكل', '10x and above': '10x فأكثر',
      '100x Min': 'دقيقة 100x', '100x & Above - Minute': '100x فأكثر - الدقيقة', TIME: 'الوقت',
      'Data loaded for': 'تم تحميل البيانات لـ', 'No data for': 'لا توجد بيانات لـ',
      'Live round data loaded': 'تم تحميل بيانات الجولات المباشرة', 'Minute': 'الدقيقة',
      'round(s) found (100x+)': 'جولة (100x+)',
      'Loading data for': 'جارٍ تحميل البيانات لـ', 'Unable to load data for': 'تعذر تحميل بيانات',
      'Showing rounds': 'الجولات المعروضة:', 'Account created! Welcome to MR PINK.': 'تم إنشاء الحساب! مرحبًا بك في MR PINK.',
      'Signed in! Welcome back.': 'تم تسجيل الدخول! مرحبًا بعودتك.',
      'WELCOME — Lucky': 'مرحبًا — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'أفياتور — بيانات كاملة | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'لاكي جيت — بيانات كاملة | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'الجولات — MR,PINK X NAAZ10x',
      'Global Time': 'التوقيت العالمي', 'Unable to load data': 'تعذر تحميل البيانات', 'No data': 'لا توجد بيانات',
      'DATA UNAVAILABLE': 'البيانات غير متاحة'
    },
    tr: {
      'Calculation': 'Hesaplama',
      'HOME': 'ANA SAYFA', 'ABOUT US': 'HAKKIMIZDA', 'CONTACT US': 'İLETİŞİM', 'AVIATOR': 'AVIATOR', 'LUCKY JET': 'LUCKY JET',
      'WELCOME': 'HOŞ GELDİNİZ', 'WELCOME BACK': 'TEKRAR HOŞ GELDİNİZ', 'I AM': 'BEN', 'Powered by': 'Destekleyen', 'LOG OUT': 'ÇIKIŞ YAP',
      'Search...': 'Ara...', 'Search site': 'Sitede ara', 'Toggle search bar': 'Arama çubuğunu aç', 'Toggle mobile navigation': 'Mobil menüyü aç',
      'Loading...': 'Yükleniyor...', 'Loading live round data...': 'Canlı tur verileri yükleniyor...', 'Loading live round data': 'Canlı tur verileri yükleniyor',
      'Round data status': 'Tur verisi durumu', 'All available rounds unlocked': 'Tüm kullanılabilir turlar açık', 'LIVE ROUNDS': 'CANLI TURLAR',
      'No live round data': 'Canlı tur verisi yok', 'Unable to load live round data': 'Canlı tur verileri yüklenemedi',
      'Showing cached data; updating...': 'Kaydedilmiş veriler gösteriliyor; güncelleniyor...',
      'Sign in to unlock this round': 'Bu turun kilidini açmak için giriş yapın', 'Sign In': 'Giriş Yap', 'Sign Up': 'Kaydol',
      'Password': 'Şifre', 'Your name': 'Adınız', 'Search multiplier (e.g. 2x)': 'Çarpan ara (ör. 2x)',
      'STAKE': 'BAHİS', 'TODAY 10X': 'BUGÜN 10X', '100X+': '100X+', 'SEARCH TIME': 'SAATİ ARA', 'DATE WISE SEARCH': 'TARİHE GÖRE ARA',
      'Select date': 'Tarih seçin', 'Show rounds': 'Turları göster', 'All Data': 'Tüm veriler', '10x Only': 'Yalnızca 10x',
      'SHOW RESULTS': 'SONUÇLARI GÖSTER', 'DOWNLOAD PDF': 'PDF İNDİR', 'SEARCH': 'ARA', 'Close stake search': 'Bahis aramasını kapat',
      'Highest': 'En yüksek', 'Average': 'Ortalama', 'Rounds': 'Turlar', 'All Rounds': 'Tüm turlar', 'Today': 'Bugün',
      'All Loaded': 'Tümü yüklendi', 'LOAD MORE': 'DAHA FAZLA YÜKLE', 'NO DATA': 'VERİ YOK', 'LOADING...': 'YÜKLENİYOR',
      'Select any minute box (1 to 60)': 'Bir dakika seçin (1-60)', 'Select Language': 'Dil Seçin',
      'SIGN IN': 'GİRİŞ YAP', 'Create Account': 'Hesap Oluştur', 'No account?': 'Hesabınız yok mu?',
      'Already have an account?': 'Zaten hesabınız var mı?', 'SIGN UP FOR ACCESS': 'Erişim için kaydolun',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'Saatin başından itibaren verileri görmek için saat arayın (ör. 11:15; 11:00–11:15).',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'Bugün o dakikada gerçekleşen 100x turlarını görmek için bir dakika seçin.',
      'Select a minute box': 'Bir dakika seçin', 'Min': 'Dk', 'No 10x rounds on this date': 'Bu tarihte 10x turu yok',
      'No data for this date': 'Bu tarih için veri yok', 'No rounds found in this bracket': 'Bu aralıkta tur bulunamadı',
      'Unable to refresh live round data; showing last data': 'Canlı tur verileri yenilenemedi; önceki veriler gösteriliyor',
      'BACK': 'GERİ', 'Close 100x panel': '100x panelini kapat', 'Close time search': 'Saat aramasını kapat',
      'Close filtered results': 'Filtrelenmiş sonuçları kapat', 'TODAY 10x': 'BUGÜN 10x', '100x & Above': '100x ve üzeri',
      '100X+ Minute Breakdown (1 to 60 Mins)': '100X+ Dakika Dağılımı (1-60 dakika)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x → bu aralık (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x ve üzeri',
      'All rounds': 'Tüm turlar', 'All': 'Tümü', '10x and above': '10x ve üzeri',
      '100x Min': '100x Dakika', '100x & Above - Minute': '100x ve üzeri - Dakika', TIME: 'SAAT',
      'Data loaded for': 'Veriler yüklendi:', 'No data for': 'Veri yok:',
      'Live round data loaded': 'Canlı tur verileri yüklendi', 'Minute': 'Dakika',
      'round(s) found (100x+)': 'tur bulundu (100x+)',
      'Loading data for': 'Veriler yükleniyor:', 'Unable to load data for': 'Şu tarih için veriler yüklenemedi:',
      'Showing rounds': 'Gösterilen turlar:', 'Account created! Welcome to MR PINK.': 'Hesap oluşturuldu! MR PINK’e hoş geldiniz.',
      'Signed in! Welcome back.': 'Giriş yapıldı! Tekrar hoş geldiniz.',
      'WELCOME — Lucky': 'HOŞ GELDİNİZ — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'AVIATOR — Tam Veri | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'LUCKY JET — Tam Veri | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'TURLAR — MR,PINK X NAAZ10x',
      'Global Time': 'Evrensel Saat', 'Unable to load data': 'Veriler yüklenemedi', 'No data': 'Veri yok',
      'DATA UNAVAILABLE': 'VERİ YOK'
    },
    ru: {
      'Calculation': 'Расчёт',
      'HOME': 'ГЛАВНАЯ', 'ABOUT US': 'О НАС', 'CONTACT US': 'КОНТАКТЫ', 'AVIATOR': 'AVIATOR', 'LUCKY JET': 'LUCKY JET',
      'WELCOME': 'ДОБРО ПОЖАЛОВАТЬ', 'WELCOME BACK': 'С ВОЗВРАЩЕНИЕМ', 'I AM': 'Я', 'Powered by': 'При поддержке', 'LOG OUT': 'ВЫЙТИ',
      'Search...': 'Поиск...', 'Search site': 'Поиск по сайту', 'Toggle search bar': 'Открыть поиск', 'Toggle mobile navigation': 'Открыть меню',
      'Loading...': 'Загрузка...', 'Loading live round data...': 'Загрузка данных раундов...', 'Loading live round data': 'Загрузка данных раундов',
      'Round data status': 'Статус данных раундов', 'All available rounds unlocked': 'Все доступные раунды открыты', 'LIVE ROUNDS': 'РАУНДЫ В ЭФИРЕ',
      'No live round data': 'Нет данных раундов', 'Unable to load live round data': 'Не удалось загрузить данные раундов',
      'Showing cached data; updating...': 'Показаны сохранённые данные; обновление...',
      'Sign in to unlock this round': 'Войдите, чтобы открыть раунд', 'Sign In': 'Войти', 'Sign Up': 'Регистрация',
      'Password': 'Пароль', 'Your name': 'Ваше имя', 'Search multiplier (e.g. 2x)': 'Поиск множителя (например, 2x)',
      'STAKE': 'СТАВКА', 'TODAY 10X': 'СЕГОДНЯ 10X', '100X+': '100X+', 'SEARCH TIME': 'ПОИСК ПО ВРЕМЕНИ', 'DATE WISE SEARCH': 'ПОИСК ПО ДАТЕ',
      'Select date': 'Выберите дату', 'Show rounds': 'Показать раунды', 'All Data': 'Все данные', '10x Only': 'Только 10x',
      'SHOW RESULTS': 'ПОКАЗАТЬ РЕЗУЛЬТАТЫ', 'DOWNLOAD PDF': 'СКАЧАТЬ PDF', 'SEARCH': 'ПОИСК', 'Close stake search': 'Закрыть поиск ставки',
      'Highest': 'Максимум', 'Average': 'Среднее', 'Rounds': 'Раунды', 'All Rounds': 'Все раунды', 'Today': 'Сегодня',
      'All Loaded': 'Всё загружено', 'LOAD MORE': 'ЗАГРУЗИТЬ ЕЩЁ', 'NO DATA': 'НЕТ ДАННЫХ', 'LOADING...': 'ЗАГРУЗКА',
      'Select any minute box (1 to 60)': 'Выберите минуту (от 1 до 60)', 'Select Language': 'Выберите язык',
      'SIGN IN': 'ВОЙТИ', 'Create Account': 'Создать аккаунт', 'No account?': 'Нет аккаунта?',
      'Already have an account?': 'Уже есть аккаунт?', 'SIGN UP FOR ACCESS': 'ЗАРЕГИСТРИРОВАТЬСЯ',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'Выберите время (например, 11:15), чтобы увидеть данные с начала часа (11:00–11:15).',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'Выберите минуту, чтобы увидеть раунды 100x за эту минуту сегодня.',
      'Select a minute box': 'Выберите минуту', 'Min': 'Мин', 'No 10x rounds on this date': 'В эту дату нет раундов 10x',
      'No data for this date': 'Нет данных за эту дату', 'No rounds found in this bracket': 'В этом диапазоне раунды не найдены',
      'Unable to refresh live round data; showing last data': 'Не удалось обновить данные; показаны предыдущие данные',
      'BACK': 'НАЗАД', 'Close 100x panel': 'Закрыть панель 100x', 'Close time search': 'Закрыть поиск времени',
      'Close filtered results': 'Закрыть отфильтрованные результаты', 'TODAY 10x': 'СЕГОДНЯ 10x', '100x & Above': '100x и выше',
      '100X+ Minute Breakdown (1 to 60 Mins)': 'Распределение 100X+ по минутам (1–60)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x → этот диапазон (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x и выше',
      'All rounds': 'Все раунды', 'All': 'Все', '10x and above': '10x и выше',
      '100x Min': 'Минута 100x', '100x & Above - Minute': '100x и выше — минута', TIME: 'ВРЕМЯ',
      'Data loaded for': 'Данные загружены за', 'No data for': 'Нет данных за',
      'Live round data loaded': 'Данные раундов загружены', 'Minute': 'Минута',
      'round(s) found (100x+)': 'раундов найдено (100x+)',
      'Loading data for': 'Загрузка данных за', 'Unable to load data for': 'Не удалось загрузить данные за',
      'Showing rounds': 'Показаны раунды:', 'Account created! Welcome to MR PINK.': 'Аккаунт создан! Добро пожаловать в MR PINK.',
      'Signed in! Welcome back.': 'Вход выполнен! С возвращением.',
      'WELCOME — Lucky': 'ДОБРО ПОЖАЛОВАТЬ — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'AVIATOR — Полные данные | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'LUCKY JET — Полные данные | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'РАУНДЫ — MR,PINK X NAAZ10x',
      'Global Time': 'Всемирное время', 'Unable to load data': 'Не удалось загрузить данные', 'No data': 'Нет данных',
      'DATA UNAVAILABLE': 'НЕТ ДАННЫХ'
    },
    es: {
      'Calculation': 'Cálculo',
      'HOME': 'INICIO', 'ABOUT US': 'SOBRE NOSOTROS', 'CONTACT US': 'CONTACTO', 'AVIATOR': 'AVIATOR', 'LUCKY JET': 'LUCKY JET',
      'WELCOME': 'BIENVENIDO', 'WELCOME BACK': 'BIENVENIDO DE NUEVO', 'I AM': 'SOY', 'Powered by': 'Con tecnología de', 'LOG OUT': 'CERRAR SESIÓN',
      'Search...': 'Buscar...', 'Search site': 'Buscar en el sitio', 'Toggle search bar': 'Abrir búsqueda', 'Toggle mobile navigation': 'Abrir navegación móvil',
      'Loading...': 'Cargando...', 'Loading live round data...': 'Cargando datos de rondas...', 'Loading live round data': 'Cargando datos de rondas',
      'Round data status': 'Estado de datos de rondas', 'All available rounds unlocked': 'Todas las rondas disponibles están desbloqueadas', 'LIVE ROUNDS': 'RONDA EN VIVO',
      'No live round data': 'No hay datos de rondas', 'Unable to load live round data': 'No se pudieron cargar los datos de rondas',
      'Showing cached data; updating...': 'Mostrando datos guardados; actualizando...',
      'Sign in to unlock this round': 'Inicia sesión para desbloquear esta ronda', 'Sign In': 'Iniciar sesión', 'Sign Up': 'Registrarse',
      'Password': 'Contraseña', 'Your name': 'Tu nombre', 'Search multiplier (e.g. 2x)': 'Buscar multiplicador (p. ej., 2x)',
      'STAKE': 'APUESTA', 'TODAY 10X': 'HOY 10X', '100X+': '100X+', 'SEARCH TIME': 'BUSCAR HORA', 'DATE WISE SEARCH': 'BUSCAR POR FECHA',
      'Select date': 'Seleccionar fecha', 'Show rounds': 'Mostrar rondas', 'All Data': 'Todos los datos', '10x Only': 'Solo 10x',
      'SHOW RESULTS': 'MOSTRAR RESULTADOS', 'DOWNLOAD PDF': 'DESCARGAR PDF', 'SEARCH': 'BUSCAR', 'Close stake search': 'Cerrar búsqueda de apuesta',
      'Highest': 'Máximo', 'Average': 'Promedio', 'Rounds': 'Rondas', 'All Rounds': 'Todas las rondas', 'Today': 'Hoy',
      'All Loaded': 'Todo cargado', 'LOAD MORE': 'CARGAR MÁS', 'NO DATA': 'SIN DATOS', 'LOADING...': 'CARGANDO',
      'Select any minute box (1 to 60)': 'Selecciona un minuto (del 1 al 60)', 'Select Language': 'Seleccionar idioma',
      'SIGN IN': 'INICIAR SESIÓN', 'Create Account': 'Crear cuenta', 'No account?': '¿No tienes cuenta?',
      'Already have an account?': '¿Ya tienes una cuenta?', 'SIGN UP FOR ACCESS': 'REGÍSTRATE PARA ACCEDER',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'Busca una hora (p. ej., 11:15) para ver los datos desde el inicio de esa hora (11:00–11:15).',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'Selecciona un minuto para ver las rondas 100x ocurridas en ese minuto hoy.',
      'Select a minute box': 'Selecciona un minuto', 'Min': 'Min', 'No 10x rounds on this date': 'No hay rondas 10x en esta fecha',
      'No data for this date': 'No hay datos para esta fecha', 'No rounds found in this bracket': 'No se encontraron rondas en este rango',
      'Unable to refresh live round data; showing last data': 'No se pudieron actualizar los datos; se muestran los anteriores',
      'BACK': 'VOLVER', 'Close 100x panel': 'Cerrar panel 100x', 'Close time search': 'Cerrar búsqueda de hora',
      'Close filtered results': 'Cerrar resultados filtrados', 'TODAY 10x': 'HOY 10x', '100x & Above': '100x o más',
      '100X+ Minute Breakdown (1 to 60 Mins)': 'Desglose de 100X+ por minuto (1 a 60)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x → ese rango (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x o más',
      'All rounds': 'Todas las rondas', 'All': 'Todo', '10x and above': '10x o más',
      '100x Min': 'Minuto 100x', '100x & Above - Minute': '100x o más - minuto', TIME: 'HORA',
      'Data loaded for': 'Datos cargados para', 'No data for': 'No hay datos para',
      'Live round data loaded': 'Datos de rondas cargados', 'Minute': 'Minuto',
      'round(s) found (100x+)': 'ronda(s) encontrada(s) (100x+)',
      'Loading data for': 'Cargando datos para', 'Unable to load data for': 'No se pudieron cargar los datos de',
      'Showing rounds': 'Rondas mostradas:', 'Account created! Welcome to MR PINK.': '¡Cuenta creada! Te damos la bienvenida a MR PINK.',
      'Signed in! Welcome back.': 'Sesión iniciada. ¡Te damos la bienvenida!',
      'WELCOME — Lucky': 'BIENVENIDO — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'AVIATOR — Datos completos | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'LUCKY JET — Datos completos | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'RONDAS — MR,PINK X NAAZ10x',
      'Global Time': 'Hora global', 'Unable to load data': 'No se pudieron cargar los datos', 'No data': 'Sin datos',
      'DATA UNAVAILABLE': 'DATOS NO DISPONIBLES'
    },
    fr: {
      'Calculation': 'Calcul',
      'HOME': 'ACCUEIL', 'ABOUT US': 'À PROPOS', 'CONTACT US': 'CONTACT', 'AVIATOR': 'AVIATOR', 'LUCKY JET': 'LUCKY JET',
      'WELCOME': 'BIENVENUE', 'WELCOME BACK': 'BON RETOUR', 'I AM': 'JE SUIS', 'Powered by': 'Propulsé par', 'LOG OUT': 'DÉCONNEXION',
      'Search...': 'Rechercher...', 'Search site': 'Rechercher sur le site', 'Toggle search bar': 'Ouvrir la recherche', 'Toggle mobile navigation': 'Ouvrir la navigation mobile',
      'Loading...': 'Chargement...', 'Loading live round data...': 'Chargement des données des manches...', 'Loading live round data': 'Chargement des données des manches',
      'Round data status': 'État des données des manches', 'All available rounds unlocked': 'Toutes les manches disponibles sont déverrouillées', 'LIVE ROUNDS': 'MANCHES EN DIRECT',
      'No live round data': 'Aucune donnée de manche en direct', 'Unable to load live round data': 'Impossible de charger les données des manches',
      'Showing cached data; updating...': 'Données enregistrées affichées ; actualisation...',
      'Sign in to unlock this round': 'Connectez-vous pour débloquer cette manche', 'Sign In': 'Se connecter', 'Sign Up': 'Créer un compte',
      'Password': 'Mot de passe', 'Your name': 'Votre nom', 'Search multiplier (e.g. 2x)': 'Rechercher un multiplicateur (ex. 2x)',
      'STAKE': 'MISE', 'TODAY 10X': 'AUJOURD’HUI 10X', '100X+': '100X+', 'SEARCH TIME': 'RECHERCHER UNE HEURE', 'DATE WISE SEARCH': 'RECHERCHER PAR DATE',
      'Select date': 'Choisir une date', 'Show rounds': 'Afficher les manches', 'All Data': 'Toutes les données', '10x Only': '10x uniquement',
      'SHOW RESULTS': 'AFFICHER LES RÉSULTATS', 'DOWNLOAD PDF': 'TÉLÉCHARGER LE PDF', 'SEARCH': 'RECHERCHER', 'Close stake search': 'Fermer la recherche de mise',
      'Highest': 'Maximum', 'Average': 'Moyenne', 'Rounds': 'Manches', 'All Rounds': 'Toutes les manches', 'Today': 'Aujourd’hui',
      'All Loaded': 'Tout est chargé', 'LOAD MORE': 'CHARGER PLUS', 'NO DATA': 'AUCUNE DONNÉE', 'LOADING...': 'CHARGEMENT',
      'Select any minute box (1 to 60)': 'Choisissez une minute (de 1 à 60)', 'Select Language': 'Choisir la langue',
      'SIGN IN': 'SE CONNECTER', 'Create Account': 'Créer un compte', 'No account?': 'Pas encore de compte ?',
      'Already have an account?': 'Vous avez déjà un compte ?', 'SIGN UP FOR ACCESS': 'INSCRIVEZ-VOUS POUR ACCÉDER',
      'Search a time (e.g. 11:15) to view data from the start of that hour (11:00–11:15).': 'Recherchez une heure (ex. 11:15) pour afficher les données depuis le début de l’heure (11:00–11:15).',
      'Click any minute box to view 100x rounds that occurred in that minute today.': 'Choisissez une minute pour afficher les manches 100x survenues pendant cette minute aujourd’hui.',
      'Select a minute box': 'Choisir une minute', 'Min': 'Min', 'No 10x rounds on this date': 'Aucune manche 10x à cette date',
      'No data for this date': 'Aucune donnée pour cette date', 'No rounds found in this bracket': 'Aucune manche trouvée dans cette plage',
      'Unable to refresh live round data; showing last data': 'Impossible d’actualiser les données ; affichage des dernières données',
      'BACK': 'RETOUR', 'Close 100x panel': 'Fermer le panneau 100x', 'Close time search': 'Fermer la recherche horaire',
      'Close filtered results': 'Fermer les résultats filtrés', 'TODAY 10x': 'AUJOURD’HUI 10x', '100x & Above': '100x et plus',
      '100X+ Minute Breakdown (1 to 60 Mins)': 'Répartition 100X+ par minute (1 à 60)',
      '2x–9x → that bracket (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x & above': '2x–9x → cette plage (2.00–2.99x) · 10x → 10–99.99x · 100x → 100x et plus',
      'All rounds': 'Toutes les manches', 'All': 'Tout', '10x and above': '10x et plus',
      '100x Min': 'Minute 100x', '100x & Above - Minute': '100x et plus - minute', TIME: 'HEURE',
      'Data loaded for': 'Données chargées pour', 'No data for': 'Aucune donnée pour',
      'Live round data loaded': 'Données des manches chargées', 'Minute': 'Minute',
      'round(s) found (100x+)': 'manche(s) trouvée(s) (100x+)',
      'Loading data for': 'Chargement des données pour', 'Unable to load data for': 'Impossible de charger les données pour',
      'Showing rounds': 'Manches affichées :', 'Account created! Welcome to MR PINK.': 'Compte créé ! Bienvenue chez MR PINK.',
      'Signed in! Welcome back.': 'Connexion réussie ! Bon retour.',
      'WELCOME — Lucky': 'BIENVENUE — Lucky', 'AVIATOR — Full Data | MR,PINK X NAAZ10x': 'AVIATOR — Données complètes | MR,PINK X NAAZ10x',
      'LUCKY JET — Full Data | MR,PINK X NAAZ10x': 'LUCKY JET — Données complètes | MR,PINK X NAAZ10x', 'ROUNDS — MR,PINK X NAAZ10x': 'MANCHES — MR,PINK X NAAZ10x',
      'Global Time': 'Heure universelle', 'Unable to load data': 'Impossible de charger les données', 'No data': 'Aucune donnée',
      'DATA UNAVAILABLE': 'DONNÉES INDISPONIBLES'
    }
  };
  var additionalTranslations = {
    ur: { 'Search country...': 'ملک تلاش کریں...', 'Search country': 'ملک تلاش کریں', Countries: 'ممالک', LUCKY: 'لکی', JET: 'جیٹ' },
    hi: { 'Search country...': 'देश खोजें...', 'Search country': 'देश खोजें', Countries: 'देश', LUCKY: 'लकी', JET: 'जेट' },
    ar: { 'Search country...': 'ابحث عن دولة...', 'Search country': 'ابحث عن دولة', Countries: 'الدول', LUCKY: 'لاكي', JET: 'جيت' },
    tr: { 'Search country...': 'Ülke ara...', 'Search country': 'Ülke ara', Countries: 'Ülkeler' },
    ru: { 'Search country...': 'Поиск страны...', 'Search country': 'Поиск страны', Countries: 'Страны' },
    es: { 'Search country...': 'Buscar país...', 'Search country': 'Buscar país', Countries: 'Países' },
    fr: { 'Search country...': 'Rechercher un pays...', 'Search country': 'Rechercher un pays', Countries: 'Pays' }
  };
  var countryRows = [
    'AD|ca|Europe/Andorra', 'AE|ar|Asia/Dubai', 'AF|fa|Asia/Kabul', 'AG|en|America/Antigua',
    'AL|sq|Europe/Tirane', 'AM|hy|Asia/Yerevan', 'AO|pt|Africa/Luanda', 'AR|es|America/Argentina/Buenos_Aires',
    'AT|de|Europe/Vienna', 'AU|en|Australia/Sydney', 'AZ|az|Asia/Baku', 'BA|bs|Europe/Sarajevo',
    'BB|en|America/Barbados', 'BD|bn|Asia/Dhaka', 'BE|nl|Europe/Brussels', 'BF|fr|Africa/Ouagadougou',
    'BG|bg|Europe/Sofia', 'BH|ar|Asia/Bahrain', 'BI|rn|Africa/Bujumbura', 'BJ|fr|Africa/Porto-Novo',
    'BN|ms|Asia/Brunei', 'BO|es|America/La_Paz', 'BR|pt|America/Sao_Paulo', 'BS|en|America/Nassau',
    'BT|dz|Asia/Thimphu', 'BW|en|Africa/Gaborone', 'BY|be|Europe/Minsk', 'BZ|en|America/Belize',
    'CA|en|America/Toronto', 'CD|fr|Africa/Kinshasa', 'CF|fr|Africa/Bangui', 'CG|fr|Africa/Brazzaville',
    'CH|de|Europe/Zurich', 'CI|fr|Africa/Abidjan', 'CL|es|America/Santiago', 'CM|fr|Africa/Douala',
    'CN|zh|Asia/Shanghai', 'CO|es|America/Bogota', 'CR|es|America/Costa_Rica', 'CU|es|America/Havana',
    'CV|pt|Atlantic/Cape_Verde', 'CY|el|Asia/Nicosia', 'CZ|cs|Europe/Prague', 'DE|de|Europe/Berlin',
    'DJ|ar|Africa/Djibouti', 'DK|da|Europe/Copenhagen', 'DM|en|America/Dominica', 'DO|es|America/Santo_Domingo',
    'DZ|ar|Africa/Algiers', 'EC|es|America/Guayaquil', 'EE|et|Europe/Tallinn', 'EG|ar|Africa/Cairo',
    'ER|ti|Africa/Asmara', 'ES|es|Europe/Madrid', 'ET|am|Africa/Addis_Ababa', 'FI|fi|Europe/Helsinki',
    'FJ|fj|Pacific/Fiji', 'FM|en|Pacific/Pohnpei', 'FR|fr|Europe/Paris', 'GA|fr|Africa/Libreville',
    'GB|en|Europe/London', 'GD|en|America/Grenada', 'GE|ka|Asia/Tbilisi', 'GH|en|Africa/Accra',
    'GM|en|Africa/Banjul', 'GN|fr|Africa/Conakry', 'GQ|es|Africa/Malabo', 'GR|el|Europe/Athens',
    'GT|es|America/Guatemala', 'GW|pt|Africa/Bissau', 'GY|en|America/Guyana', 'HN|es|America/Tegucigalpa',
    'HR|hr|Europe/Zagreb', 'HT|ht|America/Port-au-Prince', 'HU|hu|Europe/Budapest', 'ID|id|Asia/Jakarta',
    'IE|en|Europe/Dublin', 'IL|he|Asia/Jerusalem', 'IN|hi|Asia/Kolkata', 'IQ|ar|Asia/Baghdad',
    'IR|fa|Asia/Tehran', 'IS|is|Atlantic/Reykjavik', 'IT|it|Europe/Rome', 'JM|en|America/Jamaica',
    'JO|ar|Asia/Amman', 'JP|ja|Asia/Tokyo', 'KE|sw|Africa/Nairobi', 'KG|ky|Asia/Bishkek',
    'KH|km|Asia/Phnom_Penh', 'KI|gil|Pacific/Tarawa', 'KM|ar|Indian/Comoro', 'KN|en|America/St_Kitts',
    'KP|ko|Asia/Pyongyang', 'KR|ko|Asia/Seoul', 'KW|ar|Asia/Kuwait', 'KZ|kk|Asia/Almaty',
    'LA|lo|Asia/Vientiane', 'LB|ar|Asia/Beirut', 'LC|en|America/St_Lucia', 'LI|de|Europe/Vaduz',
    'LK|si|Asia/Colombo', 'LR|en|Africa/Monrovia', 'LS|st|Africa/Maseru', 'LT|lt|Europe/Vilnius',
    'LU|lb|Europe/Luxembourg', 'LV|lv|Europe/Riga', 'LY|ar|Africa/Tripoli', 'MA|ar|Africa/Casablanca',
    'MC|fr|Europe/Monaco', 'MD|ro|Europe/Chisinau', 'ME|sr|Europe/Podgorica', 'MG|mg|Indian/Antananarivo',
    'MH|mh|Pacific/Majuro', 'MK|mk|Europe/Skopje', 'ML|fr|Africa/Bamako', 'MM|my|Asia/Yangon',
    'MN|mn|Asia/Ulaanbaatar', 'MR|ar|Africa/Nouakchott', 'MT|mt|Europe/Malta', 'MU|mfe|Indian/Mauritius',
    'MV|dv|Indian/Maldives', 'MW|ny|Africa/Blantyre', 'MX|es|America/Mexico_City', 'MY|ms|Asia/Kuala_Lumpur',
    'MZ|pt|Africa/Maputo', 'NA|en|Africa/Windhoek', 'NE|fr|Africa/Niamey', 'NG|en|Africa/Lagos',
    'NI|es|America/Managua', 'NL|nl|Europe/Amsterdam', 'NO|no|Europe/Oslo', 'NP|ne|Asia/Kathmandu',
    'NR|na|Pacific/Nauru', 'NZ|en|Pacific/Auckland', 'OM|ar|Asia/Muscat', 'PA|es|America/Panama',
    'PE|es|America/Lima', 'PG|tpi|Pacific/Port_Moresby', 'PH|tl|Asia/Manila', 'PK|ur|Asia/Karachi',
    'PL|pl|Europe/Warsaw', 'PS|ar|Asia/Hebron', 'PT|pt|Europe/Lisbon', 'PW|pau|Pacific/Palau',
    'PY|es|America/Asuncion', 'QA|ar|Asia/Qatar', 'RO|ro|Europe/Bucharest', 'RS|sr|Europe/Belgrade',
    'RU|ru|Europe/Moscow', 'RW|rw|Africa/Kigali', 'SA|ar|Asia/Riyadh', 'SB|en|Pacific/Guadalcanal',
    'SC|fr|Indian/Mahe', 'SD|ar|Africa/Khartoum', 'SE|sv|Europe/Stockholm', 'SG|en|Asia/Singapore',
    'SI|sl|Europe/Ljubljana', 'SK|sk|Europe/Bratislava', 'SL|en|Africa/Freetown', 'SM|it|Europe/San_Marino',
    'SN|fr|Africa/Dakar', 'SO|so|Africa/Mogadishu', 'SR|nl|America/Paramaribo', 'SS|en|Africa/Juba',
    'ST|pt|Africa/Sao_Tome', 'SV|es|America/El_Salvador', 'SY|ar|Asia/Damascus', 'SZ|ss|Africa/Mbabane',
    'TD|fr|Africa/Ndjamena', 'TG|fr|Africa/Lome', 'TH|th|Asia/Bangkok', 'TJ|tg|Asia/Dushanbe',
    'TL|tet|Asia/Dili', 'TM|tk|Asia/Ashgabat', 'TN|ar|Africa/Tunis', 'TO|to|Pacific/Tongatapu',
    'TR|tr|Europe/Istanbul', 'TT|en|America/Port_of_Spain', 'TV|tvl|Pacific/Funafuti', 'TZ|sw|Africa/Dar_es_Salaam',
    'UA|uk|Europe/Kyiv', 'UG|en|Africa/Kampala', 'US|en|America/New_York', 'UY|es|America/Montevideo',
    'UZ|uz|Asia/Tashkent', 'VA|it|Europe/Vatican', 'VC|en|America/St_Vincent', 'VE|es|America/Caracas',
    'VN|vi|Asia/Ho_Chi_Minh', 'VU|bi|Pacific/Efate', 'WS|sm|Pacific/Apia', 'YE|ar|Asia/Aden',
    'ZA|en|Africa/Johannesburg', 'ZM|en|Africa/Lusaka', 'ZW|en|Africa/Harare',
    'TW|zh|Asia/Taipei', 'XK|sq|Europe/Belgrade'
  ];
  var regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
  var languageNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'language' }) : null;
  var languageLabels = {
    bi: 'Bislama', dz: 'Dzongkha', fj: 'Fijian', gil: 'Gilbertese', mfe: 'Mauritian Creole',
    mh: 'Marshallese', na: 'Nauruan', pau: 'Palauan', rn: 'Kirundi', ss: 'Swati',
    tet: 'Tetum', tpi: 'Tok Pisin', tvl: 'Tuvaluan'
  };
  var countries = countryRows.map(function (row) {
    var values = row.split('|');
    return {
      code: values[0],
      language: values[1],
      timeZone: values[2],
      name: (regionNames && regionNames.of(values[0])) || values[0],
      languageName: languageLabels[values[1]] || (languageNames && languageNames.of(values[1])) || values[1]
    };
  });
  var countriesByCode = {};
  countries.forEach(function (country) { countriesByCode[country.code] = country; });
  var languageCountry = { en: 'US', ur: 'PK', hi: 'IN', ar: 'AE', tr: 'TR', ru: 'RU', es: 'ES', fr: 'FR' };
  var originalText = new WeakMap();
  var renderedText = new WeakMap();
  var storedLanguage = localStorage.getItem('selectedLanguage') || localStorage.getItem(languageKey);
  var storedCountry = localStorage.getItem('selectedCountry');
  var currentCountry = countriesByCode[storedCountry]
    ? storedCountry
    : (languageCountry[storedLanguage] || 'US');
  var currentLanguage = countriesByCode[currentCountry].language;
  var apiTimeEpoch = null;

  function translate(value, language) {
    var dictionary = translations[language];
    if (!dictionary) return value;
    if (dictionary[value]) return dictionary[value];
    if (additionalTranslations[language] && additionalTranslations[language][value]) {
      return additionalTranslations[language][value];
    }
    var liveCount = /^(\d+) LIVE ROUNDS$/.exec(value);
    if (liveCount && dictionary['LIVE ROUNDS']) return liveCount[1] + ' ' + dictionary['LIVE ROUNDS'];
    var progress = /^Showing (\d+) of (\d+) rounds$/.exec(value);
    if (progress && dictionary['Showing rounds']) return dictionary['Showing rounds'] + ' ' + progress[1] + ' / ' + progress[2];
    var messageDate = /^(Loading data for|Unable to load data for) (.+?)(\.\.\.)?$/.exec(value);
    if (messageDate && dictionary[messageDate[1]]) {
      return dictionary[messageDate[1]] + ' ' + messageDate[2] + (messageDate[3] || '');
    }
    var minuteTitle = /^100x Min (\d+)$/.exec(value);
    if (minuteTitle && dictionary['100x Min']) return dictionary['100x Min'] + ' ' + minuteTitle[1];
    var minuteSubtitle = /^100x & Above - Minute (\d+)$/.exec(value);
    if (minuteSubtitle && dictionary['100x & Above - Minute']) return dictionary['100x & Above - Minute'] + ' ' + minuteSubtitle[1];
    var timeTitle = /^TIME (\d{2}:\d{2})$/.exec(value);
    if (timeTitle && dictionary.TIME) return dictionary.TIME + ' ' + timeTitle[1];
    var timeSubtitle = /^(.*?) - Today$/.exec(value);
    if (timeSubtitle && dictionary.Today) {
      return timeSubtitle[1] + ' - ' + dictionary.Today;
    }
    var dataDate = /^(Data loaded for|No data for) (.+)$/.exec(value);
    if (dataDate && dictionary[dataDate[1]]) return dictionary[dataDate[1]] + ' ' + dataDate[2];
    var minuteResults = /^Minute (\d+): (\d+) round\(s\) found \(100x\+\)$/.exec(value);
    if (minuteResults && dictionary.Minute && dictionary['round(s) found (100x+)']) {
      return dictionary.Minute + ' ' + minuteResults[1] + ': ' + minuteResults[2] + ' ' + dictionary['round(s) found (100x+)'];
    }
    return value;
  }

  function localizeTextNode(node) {
    if (node.parentElement && node.parentElement.closest('[translate="no"]')) return;
    var source = originalText.get(node);
    if (source === undefined || node.data !== renderedText.get(node)) {
      source = node.data;
      originalText.set(node, source);
    }
    var leading = /^\s*/.exec(source)[0];
    var trailing = /\s*$/.exec(source)[0];
    var core = source.slice(leading.length, source.length - trailing.length);
    var output = leading + translate(core, currentLanguage) + trailing;
    if (node.data !== output) {
      renderedText.set(node, output);
      node.data = output;
    } else {
      renderedText.set(node, output);
    }
  }

  function localizeElement(element) {
    if (!element || element.nodeType !== 1) return;
    var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    var textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(localizeTextNode);
    var elements = [element].concat(Array.prototype.slice.call(element.querySelectorAll('*')));
    elements.forEach(function (current) {
      ['placeholder', 'aria-label', 'title'].forEach(function (attribute) {
        if (!current.hasAttribute(attribute)) return;
        var sourceAttribute = 'data-original-' + attribute;
        if (!current.hasAttribute(sourceAttribute)) current.setAttribute(sourceAttribute, current.getAttribute(attribute));
        current.setAttribute(attribute, translate(current.getAttribute(sourceAttribute), currentLanguage));
      });
    });
  }

  function updateLanguageButton() {
    var button = document.getElementById('language-selector-btn');
    if (!button) return;
    button.textContent = getCountryFlag(currentCountry) + ' ' + translate('Select Language', currentLanguage) + ' ▾';
    button.setAttribute('aria-label', translate('Select Language', currentLanguage));
    button.title = countriesByCode[currentCountry].name + ' — ' + countriesByCode[currentCountry].languageName;
  }

  function getCountryFlag(code) {
    return String.fromCodePoint.apply(null, code.split('').map(function (letter) {
      return 127397 + letter.charCodeAt(0);
    }));
  }

  function renderCountries(filter) {
    var list = document.getElementById('country-list');
    if (!list) return;
    var menu = document.getElementById('language-selector-menu');
    if (menu && menu.classList.contains('hidden')) return;
    var query = (filter || '').trim().toLowerCase();
    list.innerHTML = '';
    countries.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
      .filter(function (country) {
        return !query || (country.name + ' ' + country.languageName).toLowerCase().indexOf(query) !== -1;
      })
      .forEach(function (country) {
        var option = document.createElement('button');
        option.type = 'button';
        option.className = 'country-option flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-white/90 hover:bg-pink-500/15';
        option.dataset.country = country.code;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(country.code === currentCountry));
        option.textContent = getCountryFlag(country.code) + ' ' + country.name + ' — ' + country.languageName;
        list.appendChild(option);
      });
  }

  function getApiTime(includeSeconds) {
    if (apiTimeEpoch === null) return '--';
    var options = {
      timeZone: countriesByCode[currentCountry].timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    };
    if (includeSeconds) options.second = '2-digit';
    return new Intl.DateTimeFormat(currentLanguage, options).format(new Date(apiTimeEpoch));
  }

  function setApiTime(value) {
    var timestamp = null;
    if (typeof value === 'number' && Number.isFinite(value)) {
      timestamp = value < 1000000000000 ? value * 1000 : value;
    } else if (typeof value === 'string') {
      var raw = value.trim();
      if (/^\d{10}(?:\d{3})?$/.test(raw)) {
        timestamp = Number(raw);
        if (raw.length === 10) timestamp *= 1000;
      } else if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(raw)) {
        var parsed = Date.parse(raw);
        if (Number.isFinite(parsed)) timestamp = parsed;
      }
    }
    if (timestamp === null || !Number.isFinite(timestamp)) return;
    if (apiTimeEpoch === null || timestamp > apiTimeEpoch) {
      apiTimeEpoch = timestamp;
      updateGlobalTimes();
    }
  }

  function updateGlobalTimes() {
    var clock = getApiTime();
    var clockWithSeconds;
    document.querySelectorAll('[data-global-time]').forEach(function (node) {
      var time = clock;
      if (node.hasAttribute('data-time-seconds')) {
        if (clockWithSeconds === undefined) clockWithSeconds = getApiTime(true);
        time = clockWithSeconds;
      }
      node.textContent = node.hasAttribute('data-time-only')
        ? time
        : translate('Global Time', currentLanguage) + ': ' + time;
    });
  }

  function applyCountry(countryCode) {
    var selected = countriesByCode[countryCode];
    if (!selected) return;
    currentCountry = selected.code;
    currentLanguage = selected.language;
    localStorage.setItem('selectedCountry', selected.code);
    localStorage.setItem('selectedLanguage', selected.language);
    localStorage.setItem(languageKey, selected.language);
    document.documentElement.lang = selected.language;
    localizeElement(document.head);
    localizeElement(document.body);
    updateLanguageButton();
    updateGlobalTimes();
    renderCountries(document.getElementById('country-search-input')
      ? document.getElementById('country-search-input').value
      : '');
    document.querySelectorAll('[data-language]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-language') === currentLanguage));
    });
  }

  function applyLanguage(language) {
    if (!languages[language]) return;
    applyCountry(languageCountry[language]);
  }

  renderCountries('');
  var countrySearch = document.getElementById('country-search-input');
  if (countrySearch) {
    countrySearch.addEventListener('input', function () { renderCountries(countrySearch.value); });
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('#language-selector-btn');
    var menu = document.getElementById('language-selector-menu');
    if (button && menu) {
      event.stopPropagation();
      var opening = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !opening);
      button.setAttribute('aria-expanded', String(opening));
      if (opening) renderCountries(countrySearch ? countrySearch.value : '');
      return;
    }
    var countryOption = event.target.closest('button[data-country]');
    if (countryOption) {
      applyCountry(countryOption.getAttribute('data-country'));
      if (menu) menu.classList.add('hidden');
      var countryButton = document.getElementById('language-selector-btn');
      if (countryButton) countryButton.setAttribute('aria-expanded', 'false');
      return;
    }
    var option = event.target.closest('button[data-language]');
    if (option) {
      applyLanguage(option.getAttribute('data-language'));
      var selectorMenu = document.getElementById('language-selector-menu');
      if (selectorMenu) selectorMenu.classList.add('hidden');
      var selectorButton = document.getElementById('language-selector-btn');
      if (selectorButton) selectorButton.setAttribute('aria-expanded', 'false');
      return;
    }
    if (menu && menu.contains(event.target)) return;
    var openMenu = document.getElementById('language-selector-menu');
    if (openMenu) openMenu.classList.add('hidden');
    var openButton = document.getElementById('language-selector-btn');
    if (openButton) openButton.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var menu = document.getElementById('language-selector-menu');
    if (menu) menu.classList.add('hidden');
    var button = document.getElementById('language-selector-btn');
    if (button) button.setAttribute('aria-expanded', 'false');
  });

  var observer = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      if (mutation.type === 'characterData') localizeTextNode(mutation.target);
      else mutation.addedNodes.forEach(function (node) { if (node.nodeType === 1) localizeElement(node); });
    });
  });
  observer.observe(document.documentElement, { childList: true, characterData: true, subtree: true });

  window.siteLanguage = {
    translate: function (value) { return translate(value, currentLanguage); },
    updateGlobalTimes: updateGlobalTimes,
    setApiTime: setApiTime,
    getApiTime: getApiTime
  };
  window.getApiTime = getApiTime;
  applyCountry(currentCountry);
  updateGlobalTimes();
})();
