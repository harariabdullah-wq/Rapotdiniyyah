import { toArabicDigits } from './rapot';

export type ArabicContext = 'general' | 'name' | 'kelas' | 'mapel' | 'date';

const MAPEL_DICTIONARY: Record<string, string> = {
  tauhid: 'التوحيد',
  aqidah: 'العقيدة',
  'aqidatul awam': 'عقيدة العوام',
  'aqidatul awwam': 'عقيدة العوام',
  tijan: 'تيجان الدراري',
  fiqih: 'الفقه',
  fiqh: 'الفقه',
  'ushul fiqih': 'أصول الفقه',
  'ushul fiqh': 'أصول الفقه',
  akhlaq: 'الأخلاق',
  akhlak: 'الأخلاق',
  adab: 'الأدب',
  tajwid: 'التجويد',
  hadits: 'الحديث',
  hadis: 'الحديث',
  'arbain nawawi': 'الأربعين النووية',
  'bulughul maram': 'بلوغ المرام',
  tarikh: 'التاريخ',
  siroh: 'السيرة النبوية',
  sirah: 'السيرة النبوية',
  'sirah nabawiyah': 'السيرة النبوية',
  'tarikh islam': 'التاريخ الإسلامي',
  nahwu: 'النحو',
  shorof: 'الصرف',
  sharf: 'الصرف',
  saraf: 'الصرف',
  safinah: 'السفينة',
  'safinatun najah': 'سفينة النجاة',
  "safinah / al-qira'ah": 'السفينة / القراءة',
  "al-qira'ah": 'القراءة',
  qiroah: 'القراءة',
  qiraah: 'القراءة',
  'qiroatul kutub': 'قراءة الكتب',
  jurumiyah: 'الأجرومية',
  jurumiyyah: 'الأجرومية',
  imrithi: 'العمريطي',
  alfiyah: 'الألفية',
  'fathul qorib': 'فتح القريب',
  'fathul qarib': 'فتح القريب',
  'ta\'lim muta\'allim': 'تعليم المتعلم',
  'talim mutaalim': 'تعليم المتعلم',
  tafsir: 'التفسير',
  'tafsir jalalain': 'تفسير الجلالين',
  imla: 'الإملاء',
  "imla'": 'الإملاء',
  khot: 'الخط',
  khat: 'الخط',
  kaligrafi: 'الخط العربي',
  'bahasa arab': 'اللغة العربية',
  lughoh: 'اللغة العربية',
  mahfudzot: 'المحفوظات',
  mahfuzhat: 'المحفوظات',
  muhafadzoh: 'المحافظة',
  'hafalan surat & doa': 'حفظ السور والأدعية',
  'hafalan surat dan doa': 'حفظ السور والأدعية',
  'hafalan surat': 'حفظ السور',
  'hafalan doa': 'حفظ الأدعية',
  hafalan: 'الحفظ',
  tahfidz: 'التحفيظ',
  tahfizh: 'التحفيظ',
  'tahfidzul quran': 'تحفيظ القرآن',
  'halaqoh quran': 'حلقة القرآن',
  'halaqah quran': 'حلقة القرآن',
  'al-quran': 'القرآن',
  quran: 'القرآن',
  muhadoroh: 'المحاضرة',
  muhadharah: 'المحاضرة',
  balaghoh: 'البلاغة',
  balaghah: 'البلاغة',
  mantiq: 'المنطق',
  faroid: 'الفرائض',
  faraid: 'الفرائض',
  'praktek ibadah': 'تطبيق العبادة',
  'praktik ibadah': 'تطبيق العبادة',
  ibadah: 'العبادة',
  sholat: 'الصلاة',
  shalat: 'الصلاة',
  doa: 'الأدعية',
  surat: 'السور',
};

const KELAS_WORD_DICTIONARY: Record<string, string> = {
  kelas: 'الفصل',
  fashl: 'الفصل',
  fasl: 'الفصل',
  marhalah: 'المرحلة',
  tingkat: 'المستوى',
  tamhidi: 'التمهيدي',
  'al-awwal': 'الاول',
  awwal: 'الاول',
  awal: 'الاول',
  '1': 'الاول',
  i: 'الاول',
  'al-tsani': 'الثاني',
  'ats-tsani': 'الثاني',
  tsani: 'الثاني',
  sani: 'الثاني',
  '2': 'الثاني',
  ii: 'الثاني',
  'al-tsalits': 'الثالث',
  'ats-tsalits': 'الثالث',
  tsalits: 'الثالث',
  salits: 'الثالث',
  '3': 'الثالث',
  iii: 'الثالث',
  'al-rabi': 'الرابع',
  'ar-rabi': 'الرابع',
  rabi: 'الرابع',
  robi: 'الرابع',
  '4': 'الرابع',
  iv: 'الرابع',
  'al-khamis': 'الخامس',
  khamis: 'الخامس',
  khomis: 'الخامس',
  '5': 'الخامس',
  v: 'الخامس',
  'al-sadis': 'السادس',
  'as-sadis': 'السادس',
  sadis: 'السادس',
  '6': 'السادس',
  vi: 'السادس',
  'al-ula': 'الاولى',
  ula: 'الاولى',
  wustho: 'الوسطى',
  wustha: 'الوسطى',
  'al-wustho': 'الوسطى',
  ulya: 'العليا',
  'al-ulya': 'العليا',
  ibtidaiyah: 'الابتدائية',
  tsanawiyah: 'الثانوية',
  aliyah: 'العالية',
  putra: 'بنين',
  putri: 'بنات',
  banin: 'بنين',
  banat: 'بنات',
  a: 'أ',
  b: 'ب',
  c: 'ج',
  d: 'د',
  e: 'هـ',
  f: 'و',
};

const DATE_WORD_DICTIONARY: Record<string, string> = {
  januari: 'يناير',
  january: 'يناير',
  februari: 'فبراير',
  february: 'فبراير',
  maret: 'مارس',
  march: 'مارس',
  april: 'أبريل',
  mei: 'مايو',
  may: 'مايو',
  juni: 'يونيو',
  june: 'يونيو',
  juli: 'يوليو',
  july: 'يوليو',
  agustus: 'أغسطس',
  august: 'أغسطس',
  september: 'سبتمبر',
  oktober: 'أكتوبر',
  october: 'أكتوبر',
  november: 'نوفمبر',
  desember: 'ديسمبر',
  december: 'ديسمبر',
  muharram: 'محرم',
  safar: 'صفر',
  shafar: 'صفر',
  'rabiul awal': 'ربيع الأول',
  'rabiul akhir': 'ربيع الآخر',
  'jumadil awal': 'جمادى الأولى',
  'jumadil akhir': 'جمادى الآخرة',
  rajab: 'رجب',
  syaban: 'شعبان',
  ramadhan: 'رمضان',
  ramadan: 'رمضان',
  syawal: 'شوال',
  dzulqadah: 'ذو القعدة',
  dzulhijjah: 'ذو الحجة',
  tangerang: 'تانجيرانج',
  jakarta: 'جاكرتا',
  senin: 'الاثنين',
  selasa: 'الثلاثاء',
  rabu: 'الأربعاء',
  kamis: 'الخميس',
  jumat: 'الجمعة',
  sabtu: 'السبت',
  minggu: 'الأحد',
  ahad: 'الأحد',
};

const NAME_WORD_DICTIONARY: Record<string, string> = {
  muhammad: 'محمد',
  mohammad: 'محمد',
  mohamad: 'محمد',
  muhamad: 'محمد',
  ahmad: 'أحمد',
  achmad: 'أحمد',
  abdul: 'عبد',
  abdullah: 'عبد الله',
  abdurrahman: 'عبد الرحمن',
  abdurrahim: 'عبد الرحيم',
  rozak: 'الرزاق',
  rozaq: 'الرزاق',
  razak: 'الرزاق',
  razaq: 'الرزاق',
  karim: 'الكريم',
  aziz: 'العزيز',
  malik: 'الملك',
  hakim: 'الحكيم',
  latif: 'اللطيف',
  wahab: 'الوهاب',
  ghofur: 'الغفور',
  ghafur: 'الغفور',
  syakur: 'الشكور',
  farhan: 'فرحان',
  fauzi: 'فوزي',
  fauzan: 'فوزان',
  fauziah: 'فوزية',
  fauziyah: 'فوزية',
  syauqi: 'شوقي',
  irza: 'إرزا',
  bayan: 'بيان',
  fazzani: 'فزاني',
  'al-majani': 'المجاني',
  majani: 'مجاني',
  siti: 'ستي',
  fatimah: 'فاطمة',
  fatima: 'فاطمة',
  aisyah: 'عائشة',
  khadijah: 'خديجة',
  khodijah: 'خديجة',
  zainab: 'زينب',
  maryam: 'مريم',
  aminah: 'آمنة',
  halimah: 'حليمة',
  salma: 'سلمى',
  zahra: 'زهراء',
  azzahra: 'الزهراء',
  nabila: 'نبيلة',
  nadia: 'نادية',
  nur: 'نور',
  nurul: 'نور',
  hasan: 'حسن',
  hasanah: 'حسنة',
  husain: 'حسين',
  husein: 'حسين',
  ali: 'علي',
  umar: 'عمر',
  utsman: 'عثمان',
  usman: 'عثمان',
  abu: 'أبو',
  bakar: 'بكر',
  yusuf: 'يوسف',
  ibrahim: 'إبراهيم',
  ismail: 'إسماعيل',
  musa: 'موسى',
  isa: 'عيسى',
  daud: 'داود',
  sulaiman: 'سليمان',
  yahya: 'يحيى',
  zakaria: 'زكريا',
  bilal: 'بلال',
  zaid: 'زيد',
  salman: 'سلمان',
  khalid: 'خالد',
  kholid: 'خالد',
  tariq: 'طارق',
  thoriq: 'طارق',
  hamzah: 'حمزة',
  luqman: 'لقمان',
  lukman: 'لقمان',
  ridwan: 'رضوان',
  rizki: 'رزقي',
  rizky: 'رزقي',
  rizqi: 'رزقي',
  hidayat: 'هداية',
  hidayah: 'هداية',
  rahmat: 'رحمة',
  rohmat: 'رحمة',
  rahman: 'رحمن',
  rahim: 'رحيم',
  sholeh: 'صالح',
  saleh: 'صالح',
  sholih: 'صالح',
  amin: 'أمين',
  maulana: 'مولانا',
  akbar: 'أكبر',
  iqbal: 'إقبال',
  ilham: 'إلهام',
  fajar: 'فجر',
  ramadhan: 'رمضان',
  syaban: 'شعبان',
  syaiful: 'سيف',
  saiful: 'سيف',
  khoirul: 'خير',
  khairul: 'خير',
  miftah: 'مفتاح',
  luthfi: 'لطفي',
  lutfi: 'لطفي',
  dzaki: 'ذكي',
  zaki: 'زكي',
  naufal: 'نوفل',
  rafi: 'رفيع',
  raihan: 'ريحان',
  rayhan: 'ريحان',
  fikri: 'فكري',
  fahmi: 'فهمي',
  hilmi: 'حلمي',
  haikal: 'هيكل',
  hafidz: 'حافظ',
  hafiz: 'حافظ',
  alif: 'ألف',
  putra: 'بوترا',
  putri: 'بوتري',
  ust: 'الأستاذ',
  ustad: 'الأستاذ',
  ustadz: 'الأستاذ',
  usth: 'الأستاذة',
  ustadzah: 'الأستاذة',
  kh: 'الشيخ',
  haji: 'الحاج',
  h: 'الحاج',
  hj: 'الحاجة',
  bin: 'بن',
  binti: 'بنت',
  dan: 'و',
  al: 'ال',
};

function transliterateWordPhonetic(rawWord: string): string {
  if (!rawWord) return '';
  // Preserve already-Arabic tokens (converting only digits if any)
  if (/[\u0600-\u06FF]/.test(rawWord) && !/[a-zA-Z]/.test(rawWord)) {
    return toArabicDigits(rawWord);
  }

  let w = rawWord.toLowerCase();
  let prefix = '';

  // Handle "al-" prefix cleanly
  if (w.startsWith('al-') && w.length > 3) {
    prefix = 'ال';
    w = w.slice(3);
  } else if (w.startsWith('as-') || w.startsWith('ar-') || w.startsWith('an-') || w.startsWith('at-') || w.startsWith('az-')) {
    prefix = 'ال';
    w = w.slice(3);
  }

  let out = prefix;
  let i = 0;

  while (i < w.length) {
    const ch = w[i];
    const next2 = w.slice(i, i + 2);
    const next3 = w.slice(i, i + 3);

    // Digits -> Arabic-Indic digits
    if (/[0-9]/.test(ch)) {
      out += toArabicDigits(ch);
      i += 1;
      continue;
    }

    // Preserve Arabic letters or punctuation directly
    if (/[\u0600-\u06FF]/.test(ch) || !/[a-z']/.test(ch)) {
      if (ch === '-') {
        i += 1;
        continue;
      }
      out += ch;
      i += 1;
      continue;
    }

    // 3-char sequences
    if (next3 === 'syh') {
      out += 'ش';
      i += 3;
      continue;
    }

    // 2-char Indonesian-Arabic digraphs
    if (next2 === 'sy') {
      out += 'ش';
      i += 2;
      continue;
    }
    if (next2 === 'kh') {
      out += 'خ';
      i += 2;
      continue;
    }
    if (next2 === 'dz') {
      out += 'ذ';
      i += 2;
      continue;
    }
    if (next2 === 'ts') {
      out += 'ث';
      i += 2;
      continue;
    }
    if (next2 === 'gh') {
      out += 'غ';
      i += 2;
      continue;
    }
    if (next2 === 'sh') {
      out += 'ص';
      i += 2;
      continue;
    }
    if (next2 === 'dh') {
      out += 'ض';
      i += 2;
      continue;
    }
    if (next2 === 'th') {
      out += 'ط';
      i += 2;
      continue;
    }
    if (next2 === 'zh') {
      out += 'ظ';
      i += 2;
      continue;
    }
    if (next2 === 'ng') {
      out += 'نج';
      i += 2;
      continue;
    }
    if (next2 === 'ny') {
      out += 'ني';
      i += 2;
      continue;
    }
    if (next2 === 'aa') {
      out += 'ا';
      i += 2;
      continue;
    }
    if (next2 === 'ii' || next2 === 'iy') {
      out += 'ي';
      i += 2;
      continue;
    }
    if (next2 === 'uu' || next2 === 'oo') {
      out += 'و';
      i += 2;
      continue;
    }
    if (next2 === 'ai') {
      out += 'اي';
      i += 2;
      continue;
    }
    if (next2 === 'au') {
      out += 'او';
      i += 2;
      continue;
    }
    if (next2 === 'ah' && i + 2 === w.length && w.length > 2) {
      out += 'ة';
      i += 2;
      continue;
    }

    // Single letters
    switch (ch) {
      case 'a':
        out += i === 0 ? 'أ' : 'ا';
        break;
      case 'b':
        out += 'ب';
        break;
      case 'c':
        out += 'ج';
        break;
      case 'd':
        out += 'د';
        break;
      case 'e':
        out += i === 0 ? 'إ' : 'ي';
        break;
      case 'f':
        out += 'ف';
        break;
      case 'g':
        out += 'ج';
        break;
      case 'h':
        out += 'ه';
        break;
      case 'i':
        out += i === 0 ? 'إ' : 'ي';
        break;
      case 'j':
        out += 'ج';
        break;
      case 'k':
        out += 'ك';
        break;
      case 'l':
        out += 'ل';
        break;
      case 'm':
        out += 'م';
        break;
      case 'n':
        out += 'ن';
        break;
      case 'o':
        out += i === 0 ? 'أو' : 'و';
        break;
      case 'p':
        out += 'ب';
        break;
      case 'q':
        out += 'ق';
        break;
      case 'r':
        out += 'ر';
        break;
      case 's':
        out += 'س';
        break;
      case 't':
        out += 'ت';
        break;
      case 'u':
        out += i === 0 ? 'أو' : 'و';
        break;
      case 'v':
        out += 'ف';
        break;
      case 'w':
        out += 'و';
        break;
      case 'x':
        out += 'كس';
        break;
      case 'y':
        out += 'ي';
        break;
      case 'z':
        out += 'ز';
        break;
      case "'":
        out += 'ع';
        break;
      default:
        out += ch;
    }
    i += 1;
  }

  return out;
}

/**
 * Automatically converts Indonesian/Latin text (names, subjects, class levels, dates, headers)
 * into clean Arabic script using domain dictionaries + phonetic Indonesian-Arabic transliteration.
 */
export function autoToArabic(input: string, context: ArabicContext = 'general'): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Already pure Arabic + punctuation/spaces (still normalize Western digits -> Arabic digits)
  if (/[\u0600-\u06FF]/.test(trimmed) && !/[a-zA-Z]/.test(trimmed)) {
    return toArabicDigits(trimmed);
  }

  // For person names (e.g. Wali Kelas "Irza Syauqi, S.Pd"), strip trailing Latin academic degrees
  let source = trimmed;
  if (context === 'name') {
    source = source
      .replace(
        /,\s*(?:[a-z]{1,4}\.(?:\s*[a-z]{1,5}\.?)*|lc\.?|m\.?a\.?|ph\.?d\.?|s\.?pd\.?i?|m\.?pd\.?i?|s\.?ag|m\.?ag|s\.?h\.?i?|s\.?e|s\.?kom|s\.?sos|s\.?si|m\.?si|s\.?t|s\.?psi)(?:\s*,\s*(?:[a-z]{1,4}\.(?:\s*[a-z]{1,5}\.?)*|lc\.?|m\.?a\.?|ph\.?d\.?))*/gi,
        ''
      )
      .trim();
  }

  const normalizedFull = source.toLowerCase().replace(/\s+/g, ' ');

  // 1. Exact phrase matches for Mapel
  if (context === 'mapel' && MAPEL_DICTIONARY[normalizedFull]) {
    return MAPEL_DICTIONARY[normalizedFull];
  }

  // 2. Date multi-word phrase replacement (e.g. "13 Desember 2025" -> "١٣ ديسمبر ٢٠٢٥")
  if (context === 'date') {
    let working = normalizedFull;
    for (const [key, arab] of Object.entries(DATE_WORD_DICTIONARY)) {
      if (key.includes(' ')) {
        working = working.replace(new RegExp(`\\b${key}\\b`, 'gi'), arab);
      }
    }
    const tokens = working.split(/(\s+|[/,-])/).filter(Boolean);
    return tokens
      .map((tok) => {
        if (/^\s+$/.test(tok) || /^[/,-]$/.test(tok)) return tok;
        const lower = tok.toLowerCase();
        if (DATE_WORD_DICTIONARY[lower]) return DATE_WORD_DICTIONARY[lower];
        if (/^[0-9]+$/.test(tok)) return toArabicDigits(tok);
        return transliterateWordPhonetic(tok);
      })
      .join('');
  }

  // 3. Mapel multi-word phrases + slash handling (e.g. "Safinah / Al-Qira'ah")
  if (context === 'mapel') {
    const parts = trimmed.split(/(\s*[/&]\s*)/);
    return parts
      .map((part) => {
        if (/^\s*\/\s*$/.test(part)) return ' / ';
        if (/^\s*&\s*$/.test(part)) return ' و ';
        const lowerPart = part.trim().toLowerCase();
        if (MAPEL_DICTIONARY[lowerPart]) return MAPEL_DICTIONARY[lowerPart];
        return part
          .trim()
          .split(/\s+/)
          .map((w) => {
            const lw = w.toLowerCase();
            return MAPEL_DICTIONARY[lw] || NAME_WORD_DICTIONARY[lw] || transliterateWordPhonetic(w);
          })
          .join(' ');
      })
      .join('');
  }

  // 4. Token-by-token dictionary + phonetic fallback
  const tokens = source.split(/(\s+)/);
  return tokens
    .map((tok) => {
      if (/^\s+$/.test(tok)) return tok;
      const cleanKey = tok.toLowerCase().replace(/[.,]+$/, '');
      if (!cleanKey) return '';

      if (context === 'kelas') {
        if (KELAS_WORD_DICTIONARY[cleanKey]) return KELAS_WORD_DICTIONARY[cleanKey];
      }
      if (context === 'name') {
        if (NAME_WORD_DICTIONARY[cleanKey]) return NAME_WORD_DICTIONARY[cleanKey];
      }
      if (context === 'general') {
        if (MAPEL_DICTIONARY[cleanKey]) return MAPEL_DICTIONARY[cleanKey];
        if (KELAS_WORD_DICTIONARY[cleanKey]) return KELAS_WORD_DICTIONARY[cleanKey];
        if (DATE_WORD_DICTIONARY[cleanKey]) return DATE_WORD_DICTIONARY[cleanKey];
        if (NAME_WORD_DICTIONARY[cleanKey]) return NAME_WORD_DICTIONARY[cleanKey];
      }

      return transliterateWordPhonetic(tok.replace(/[.,]+$/, ''));
    })
    .join('')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Live keystroke converter for direct typing inside an Arabic input box using a standard Latin keyboard.
 * Converts Latin characters & numbers to Arabic while upgrading digraphs (sy->ش, kh->خ, sh->ص, etc.).
 */
export function convertDirectArabicTyping(value: string): string {
  // First upgrade any Arabic-letter + Latin-second-char digraph combinations from live typing
  let text = value
    .replace(/س[yY]/g, 'ش')
    .replace(/س[hH]/g, 'ص')
    .replace(/ك[hH]/g, 'خ')
    .replace(/د[zZ]/g, 'ذ')
    .replace(/د[hH]/g, 'ض')
    .replace(/ت[sS]/g, 'ث')
    .replace(/ت[hH]/g, 'ط')
    .replace(/ج[hH]/g, 'غ')
    .replace(/ز[hH]/g, 'ظ');

  // Convert any remaining Latin letters or digits into Arabic
  if (/[a-zA-Z0-9]/.test(text)) {
    const parts = text.split(/(\s+)/);
    text = parts
      .map((part) => {
        if (/^\s+$/.test(part) || !/[a-zA-Z0-9]/.test(part)) return part;
        // Convert only Latin/digit spans within mixed Arabic+Latin tokens
        return part.replace(/[a-zA-Z0-9']+/g, (span) => {
          const lower = span.toLowerCase();
          if (MAPEL_DICTIONARY[lower]) return MAPEL_DICTIONARY[lower];
          if (DATE_WORD_DICTIONARY[lower]) return DATE_WORD_DICTIONARY[lower];
          if (NAME_WORD_DICTIONARY[lower]) return NAME_WORD_DICTIONARY[lower];
          if (KELAS_WORD_DICTIONARY[lower] && span.length > 1) return KELAS_WORD_DICTIONARY[lower];
          return transliterateWordPhonetic(span);
        });
      })
      .join('');
  }

  return text;
}
