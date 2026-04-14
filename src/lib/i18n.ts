export type UILanguagePack = Record<string, string>;

type HeaderCopy = {
  brandEyebrow: string;
  brandTitle: string;
  brandSubtitle: string;
  languageLabel: string;
  languageAria: string;
  themeLabel: string;
  autoLabel: string;
  lightLabel: string;
  darkLabel: string;
  navDocsLabel: string;
  navMainLabel: string;
};

type HeaderCopyBase = Omit<HeaderCopy, 'navDocsLabel' | 'navMainLabel'>;

const CACHE_KEY = 'uiTranslationsCacheV4';
export const LANGUAGE_STORAGE_KEY = 'languagePreference';
export type LanguagePreference = 'auto' | string;

type CacheLanguageEntry = {
  labels: UILanguagePack;
  textCache: Record<string, string>;
  sourceSignature: string;
  updatedAt: number;
};

type CacheShape = {
  version: 4;
  languages: Record<string, CacheLanguageEntry>;
};

const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 120;
const TEXT_CACHE_LIMIT = 500;
const inflightTranslationRequests = new Map<string, Promise<string>>();

const HEADER_COPY: Record<string, HeaderCopyBase> = {
  es: {
    brandEyebrow: 'Panel de red',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Medicion local, historico y control visual en tiempo real',
    languageLabel: 'Idioma',
    languageAria: 'Seleccion de idioma',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Claro',
    darkLabel: 'Oscuro',
  },
  en: {
    brandEyebrow: 'Network dashboard',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Local measurement, history, and live visual feedback',
    languageLabel: 'Language',
    languageAria: 'Language selection',
    themeLabel: 'Theme',
    autoLabel: 'Auto',
    lightLabel: 'Light',
    darkLabel: 'Dark',
  },
  fr: {
    brandEyebrow: 'Tableau reseau',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Mesure locale, historique et retour visuel en direct',
    languageLabel: 'Langue',
    languageAria: 'Selection de langue',
    themeLabel: 'Theme',
    autoLabel: 'Auto',
    lightLabel: 'Clair',
    darkLabel: 'Sombre',
  },
  de: {
    brandEyebrow: 'Netzwerkpanel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokale Messung, Verlauf und visuelles Live-Feedback',
    languageLabel: 'Sprache',
    languageAria: 'Sprachauswahl',
    themeLabel: 'Design',
    autoLabel: 'Auto',
    lightLabel: 'Hell',
    darkLabel: 'Dunkel',
  },
  it: {
    brandEyebrow: 'Pannello rete',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Misurazione locale, storico e feedback visivo in tempo reale',
    languageLabel: 'Lingua',
    languageAria: 'Selezione lingua',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Chiaro',
    darkLabel: 'Scuro',
  },
  pt: {
    brandEyebrow: 'Painel de rede',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Medicao local, historico e feedback visual em tempo real',
    languageLabel: 'Idioma',
    languageAria: 'Selecao de idioma',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Claro',
    darkLabel: 'Escuro',
  },
  ca: {
    brandEyebrow: 'Panell de xarxa',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Mesura local, historic i feedback visual en temps real',
    languageLabel: 'Idioma',
    languageAria: 'Seleccio d idioma',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Clar',
    darkLabel: 'Fosc',
  },
  nl: {
    brandEyebrow: 'Netwerkpaneel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokale meting, geschiedenis en live visuele feedback',
    languageLabel: 'Taal',
    languageAria: 'Taalselectie',
    themeLabel: 'Thema',
    autoLabel: 'Auto',
    lightLabel: 'Licht',
    darkLabel: 'Donker',
  },
  pl: {
    brandEyebrow: 'Panel sieci',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokalny pomiar, historia i wizualna informacja na zywo',
    languageLabel: 'Jezyk',
    languageAria: 'Wybór jezyka',
    themeLabel: 'Motyw',
    autoLabel: 'Auto',
    lightLabel: 'Jasny',
    darkLabel: 'Ciemny',
  },
  tr: {
    brandEyebrow: 'Ag paneli',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Yerel olcum, gecmis ve canli gorsel geri bildirim',
    languageLabel: 'Dil',
    languageAria: 'Dil secimi',
    themeLabel: 'Tema',
    autoLabel: 'Otomatik',
    lightLabel: 'Acik',
    darkLabel: 'Koyu',
  },
  ru: {
    brandEyebrow: 'Setevaya panel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokalnoe izmerenie, istoriya i vizualnaya obratnaya svyaz v realnom vremeni',
    languageLabel: 'Yazyk',
    languageAria: 'Vybor yazyka',
    themeLabel: 'Tema',
    autoLabel: 'Avto',
    lightLabel: 'Svetlaya',
    darkLabel: 'Temnaya',
  },
  ja: {
    brandEyebrow: 'ネットワークパネル',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'ローカル計測、履歴、ライブの視覚フィードバック',
    languageLabel: '言語',
    languageAria: '言語の選択',
    themeLabel: 'テーマ',
    autoLabel: '自動',
    lightLabel: 'ライト',
    darkLabel: 'ダーク',
  },
  ko: {
    brandEyebrow: '네트워크 패널',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: '로컬 측정, 기록, 실시간 시각 피드백',
    languageLabel: '언어',
    languageAria: '언어 선택',
    themeLabel: '테마',
    autoLabel: '자동',
    lightLabel: '라이트',
    darkLabel: '다크',
  },
  zh: {
    brandEyebrow: '网络面板',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: '本地测速、历史记录与实时视觉反馈',
    languageLabel: '语言',
    languageAria: '语言选择',
    themeLabel: '主题',
    autoLabel: '自动',
    lightLabel: '浅色',
    darkLabel: '深色',
  },
  ar: {
    brandEyebrow: 'لوحة الشبكة',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'قياس محلي وسجل ومؤشرات مرئية مباشرة',
    languageLabel: 'اللغة',
    languageAria: 'اختيار اللغة',
    themeLabel: 'السمة',
    autoLabel: 'تلقائي',
    lightLabel: 'فاتح',
    darkLabel: 'داكن',
  },
  hi: {
    brandEyebrow: 'नेटवर्क पैनल',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'लोकल माप, इतिहास और लाइव विजुअल फीडबैक',
    languageLabel: 'भाषा',
    languageAria: 'भाषा चयन',
    themeLabel: 'थीम',
    autoLabel: 'ऑटो',
    lightLabel: 'लाइट',
    darkLabel: 'डार्क',
  },
  uk: {
    brandEyebrow: 'Merezheva panel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokalne vymiryuvannya, istoriya ta vizualnyi zhyvyi vidguk',
    languageLabel: 'Mova',
    languageAria: 'Vybir movy',
    themeLabel: 'Tema',
    autoLabel: 'Avto',
    lightLabel: 'Svitla',
    darkLabel: 'Temna',
  },
  sv: {
    brandEyebrow: 'Natverkspanel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokal matning, historik och visuell livefeedback',
    languageLabel: 'Sprak',
    languageAria: 'Sprakval',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Ljus',
    darkLabel: 'Mork',
  },
  da: {
    brandEyebrow: 'Netvaerkspanel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokal maling, historik og visuel livefeedback',
    languageLabel: 'Sprog',
    languageAria: 'Valg af sprog',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Lys',
    darkLabel: 'Mork',
  },
  no: {
    brandEyebrow: 'Nettverkspanel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokal maling, historikk og visuell live-tilbakemelding',
    languageLabel: 'Sprak',
    languageAria: 'Sprakvalg',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Lys',
    darkLabel: 'Mork',
  },
  fi: {
    brandEyebrow: 'Verkkopaneeli',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Paikallinen mittaus, historia ja reaaliaikainen visuaalinen palaute',
    languageLabel: 'Kieli',
    languageAria: 'Kielen valinta',
    themeLabel: 'Teema',
    autoLabel: 'Auto',
    lightLabel: 'Vaalea',
    darkLabel: 'Tumma',
  },
  cs: {
    brandEyebrow: 'Sitovy panel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Lokalni mereni, historie a vizualni zpetna vazba nazivo',
    languageLabel: 'Jazyk',
    languageAria: 'Vyber jazyka',
    themeLabel: 'Motiv',
    autoLabel: 'Auto',
    lightLabel: 'Svetly',
    darkLabel: 'Tmavy',
  },
  el: {
    brandEyebrow: 'Πάνελ δικτύου',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Τοπική μέτρηση, ιστορικό και ζωντανή οπτική ανατροφοδότηση',
    languageLabel: 'Γλώσσα',
    languageAria: 'Επιλογή γλώσσας',
    themeLabel: 'Θέμα',
    autoLabel: 'Αυτόματο',
    lightLabel: 'Ανοιχτό',
    darkLabel: 'Σκούρο',
  },
  ro: {
    brandEyebrow: 'Panou retea',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Masurare locala, istoric si feedback vizual live',
    languageLabel: 'Limba',
    languageAria: 'Selectie limba',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Deschis',
    darkLabel: 'Inchis',
  },
  hu: {
    brandEyebrow: 'Halozati panel',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Helyi meres, elozmenyek es elo vizualis visszajelzes',
    languageLabel: 'Nyelv',
    languageAria: 'Nyelvvalasztas',
    themeLabel: 'Tema',
    autoLabel: 'Auto',
    lightLabel: 'Vilagos',
    darkLabel: 'Sotet',
  },
  vi: {
    brandEyebrow: 'Bang dieu khien mang',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Do toc do cuc bo, lich su va phan hoi truc quan thoi gian thuc',
    languageLabel: 'Ngon ngu',
    languageAria: 'Chon ngon ngu',
    themeLabel: 'Chu de',
    autoLabel: 'Tu dong',
    lightLabel: 'Sang',
    darkLabel: 'Toi',
  },
  id: {
    brandEyebrow: 'Panel jaringan',
    brandTitle: 'Modern Speed Test',
    brandSubtitle: 'Pengukuran lokal, riwayat, dan umpan balik visual langsung',
    languageLabel: 'Bahasa',
    languageAria: 'Pilihan bahasa',
    themeLabel: 'Tema',
    autoLabel: 'Otomatis',
    lightLabel: 'Terang',
    darkLabel: 'Gelap',
  },
};

const HEADER_NAV_LABELS: Record<string, { docs: string; main: string }> = {
  en: { docs: 'Docs', main: 'Main' },
  es: { docs: 'Docs', main: 'Principal' },
  fr: { docs: 'Docs', main: 'Accueil' },
  de: { docs: 'Doku', main: 'Start' },
  it: { docs: 'Docs', main: 'Principale' },
  pt: { docs: 'Docs', main: 'Principal' },
  ca: { docs: 'Docs', main: 'Principal' },
  nl: { docs: 'Docs', main: 'Hoofd' },
  pl: { docs: 'Docs', main: 'Glowna' },
  tr: { docs: 'Dokuman', main: 'Ana' },
  ru: { docs: 'Документация', main: 'Главная' },
  ja: { docs: 'ドキュメント', main: 'メイン' },
  ko: { docs: '문서', main: '메인' },
  zh: { docs: '文档', main: '主页' },
  ar: { docs: 'الوثائق', main: 'الرئيسية' },
  hi: { docs: 'डॉक्स', main: 'मुख्य' },
  uk: { docs: 'Документація', main: 'Головна' },
  sv: { docs: 'Dokument', main: 'Hem' },
  da: { docs: 'Dokumentation', main: 'Hjem' },
  no: { docs: 'Dokumentasjon', main: 'Hjem' },
  fi: { docs: 'Dokumentaatio', main: 'Paasivu' },
  cs: { docs: 'Dokumentace', main: 'Hlavni' },
  el: { docs: 'Τεκμηρίωση', main: 'Αρχική' },
  ro: { docs: 'Documentatie', main: 'Principal' },
  hu: { docs: 'Dokumentacio', main: 'Fooldal' },
  vi: { docs: 'Tai lieu', main: 'Chinh' },
  id: { docs: 'Dokumen', main: 'Utama' },
};

function detectBrowserLanguage(): string {
  if (typeof window === 'undefined') {
    return 'en';
  }

  const browser = navigator.language || 'en';
  return browser.split('-')[0].toLowerCase();
}

export function getStoredLanguagePreference(): LanguagePreference {
  if (typeof window === 'undefined') {
    return 'auto';
  }

  const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (!stored) {
    return 'auto';
  }

  return stored.toLowerCase();
}

export function resolveTargetLanguage(preference?: LanguagePreference): string {
  const preferred = (preference ?? getStoredLanguagePreference()).toLowerCase();
  if (preferred === 'auto') {
    return detectBrowserLanguage();
  }

  return preferred;
}

export function getCurrentUiLanguage(): string {
  return resolveTargetLanguage();
}

function getSupportedDisplayLanguage(language: string): string {
  return HEADER_COPY[language] ? language : 'en';
}

export function getLocalizedHeaderCopy(language: string): HeaderCopy {
  const normalized = getSupportedDisplayLanguage(language);
  const base = HEADER_COPY[normalized] ?? HEADER_COPY.en;
  const nav = HEADER_NAV_LABELS[normalized] ?? HEADER_NAV_LABELS.en;

  return {
    ...base,
    navDocsLabel: nav.docs,
    navMainLabel: nav.main,
  };
}

export function getLocalizedLanguageOptions(displayLanguage: string): Array<{ value: LanguagePreference; label: string }> {
  const normalizedDisplayLanguage = getSupportedDisplayLanguage(displayLanguage);
  const copy = getLocalizedHeaderCopy(normalizedDisplayLanguage);

  return SUPPORTED_LANGUAGE_OPTIONS.map((option) => {
    if (option.value === 'auto') {
      return { value: option.value, label: copy.autoLabel };
    }

    return {
      value: option.value,
      label: option.label,
    };
  });
}

function createEmptyCache(): CacheShape {
  return {
    version: 4,
    languages: {},
  };
}

function toLegacyLanguageEntry(labels: UILanguagePack): CacheLanguageEntry {
  const uniqueValues = new Set(Object.values(labels));
  const textCache: Record<string, string> = {};

  for (const value of uniqueValues) {
    textCache[value] = value;
  }

  return {
    labels,
    textCache,
    sourceSignature: 'legacy',
    updatedAt: Date.now(),
  };
}

function readCache(): CacheShape {
  if (typeof window === 'undefined') {
    return createEmptyCache();
  }

  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) {
      return createEmptyCache();
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyCache();
    }

    if ('version' in parsed && 'languages' in parsed) {
      const maybeCache = parsed as Partial<CacheShape>;
      if (maybeCache.version === 4 && maybeCache.languages && typeof maybeCache.languages === 'object') {
        return {
          version: 4,
          languages: maybeCache.languages,
        };
      }
    }

    // Legacy V3 shape: { [language]: UILanguagePack }
    const legacy = parsed as Record<string, UILanguagePack>;
    const migrated: Record<string, CacheLanguageEntry> = {};

    for (const [language, labels] of Object.entries(legacy)) {
      if (!labels || typeof labels !== 'object') {
        continue;
      }

      migrated[language] = toLegacyLanguageEntry(labels);
    }

    return {
      version: 4,
      languages: migrated,
    };
  } catch {
    return createEmptyCache();
  }
}

function writeCache(cache: CacheShape): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota/storage errors. The app can still work without persisted translation cache.
  }
}

function createSourceSignature(baseLabels: UILanguagePack): string {
  const orderedEntries = Object.entries(baseLabels).sort(([left], [right]) => left.localeCompare(right));
  return orderedEntries.map(([key, value]) => `${key}:${value}`).join('|');
}

function hasAllLabelKeys(candidate: UILanguagePack, baseLabels: UILanguagePack): boolean {
  return Object.keys(baseLabels).every((key) => typeof candidate[key] === 'string');
}

function trimTextCache(textCache: Record<string, string>): Record<string, string> {
  const entries = Object.entries(textCache);
  if (entries.length <= TEXT_CACHE_LIMIT) {
    return textCache;
  }

  const sliced = entries.slice(entries.length - TEXT_CACHE_LIMIT);
  return Object.fromEntries(sliced);
}

function extractWords(text: string): string[] {
  return text.match(/\p{L}+/gu) ?? [];
}

function isAllUpperCase(text: string): boolean {
  const words = extractWords(text);
  return words.length > 0 && words.every((word) => word === word.toLocaleUpperCase());
}

function isAllLowerCase(text: string): boolean {
  const words = extractWords(text);
  return words.length > 0 && words.every((word) => word === word.toLocaleLowerCase());
}

function isTitleCaseWord(word: string): boolean {
  const [firstChar = '', ...restChars] = Array.from(word);
  const rest = restChars.join('');

  if (!firstChar) {
    return false;
  }

  return firstChar === firstChar.toLocaleUpperCase() && rest === rest.toLocaleLowerCase();
}

function isTitleCase(text: string): boolean {
  const words = extractWords(text);
  return words.length > 0 && words.every((word) => isTitleCaseWord(word) || word === word.toLocaleUpperCase());
}

function capitalizeFirstLetter(text: string, locale: string): string {
  const match = text.match(/\p{L}/u);
  if (!match || match.index === undefined) {
    return text;
  }

  const index = match.index;
  const character = text.slice(index, index + match[0].length);

  return `${text.slice(0, index)}${character.toLocaleUpperCase(locale)}${text.slice(index + match[0].length)}`;
}

function toTitleCase(text: string, locale: string): string {
  return text.replace(/\p{L}+[\p{L}\p{M}'’-]*/gu, (word) => {
    const [firstChar = '', ...restChars] = Array.from(word);
    if (!firstChar) {
      return word;
    }

    return `${firstChar.toLocaleUpperCase(locale)}${restChars.join('').toLocaleLowerCase(locale)}`;
  });
}

function matchSourceCapitalization(source: string, translated: string, locale: string): string {
  const normalizedSource = source.trim();
  const normalizedTranslated = translated.trim();

  if (!normalizedSource || !normalizedTranslated) {
    return translated;
  }

  if (isAllUpperCase(normalizedSource)) {
    return translated.toLocaleUpperCase(locale);
  }

  if (isAllLowerCase(normalizedSource)) {
    return translated.toLocaleLowerCase(locale);
  }

  if (isTitleCase(normalizedSource)) {
    return toTitleCase(translated, locale);
  }

  const firstLetter = normalizedSource.match(/\p{L}/u)?.[0];
  if (firstLetter && firstLetter === firstLetter.toLocaleUpperCase(locale)) {
    return capitalizeFirstLetter(translated, locale);
  }

  return translated;
}

async function translateText(text: string, targetLanguage: string): Promise<string> {
  const normalizedText = text.trim();
  if (!normalizedText) {
    return text;
  }

  const requestKey = `${targetLanguage}::${normalizedText}`;
  const runningRequest = inflightTranslationRequests.get(requestKey);
  if (runningRequest) {
    return runningRequest;
  }

  const request = (async (): Promise<string> => {
    const providers: Array<() => Promise<string | null>> = [
      () => translateViaMyMemory(normalizedText, targetLanguage),
      () => translateViaGoogleGtx(normalizedText, targetLanguage),
      () => translateViaLibre(normalizedText, targetLanguage, 'https://libretranslate.de/translate'),
      () => translateViaLibre(normalizedText, targetLanguage, 'https://translate.argosopentech.com/translate'),
    ];

    for (const provider of providers) {
      try {
        const translated = await provider();
        if (!translated) {
          continue;
        }

        return matchSourceCapitalization(text, translated, targetLanguage);
      } catch {
        continue;
      }
    }

    return text;
  })();

  inflightTranslationRequests.set(requestKey, request);

  try {
    return await request;
  } finally {
    inflightTranslationRequests.delete(requestKey);
  }
}

function normalizeTranslatedText(source: string, translated: unknown): string | null {
  if (typeof translated !== 'string') {
    return null;
  }

  const normalized = translated.trim();
  if (!normalized) {
    return null;
  }

  const lower = normalized.toLowerCase();
  const blockedMarkers = [
    'please select two distinct languages',
    'quota exceeded',
    'invalid target language',
  ];

  if (blockedMarkers.some((marker) => lower.includes(marker))) {
    return null;
  }

  return normalized || source;
}

function getProviderTargetLanguage(targetLanguage: string): string {
  const normalized = targetLanguage.toLowerCase();

  if (normalized === 'zh') {
    return 'zh-CN';
  }

  return normalized;
}

async function translateViaMyMemory(text: string, targetLanguage: string): Promise<string | null> {
  const response = await fetch(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(getProviderTargetLanguage(targetLanguage))}`,
    { cache: 'no-store' },
  );

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    responseData?: { translatedText?: string };
  };

  return normalizeTranslatedText(text, data.responseData?.translatedText);
}

async function translateViaGoogleGtx(text: string, targetLanguage: string): Promise<string | null> {
  const response = await fetch(
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(getProviderTargetLanguage(targetLanguage))}&dt=t&q=${encodeURIComponent(text)}`,
    { cache: 'no-store' },
  );

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    return null;
  }

  const fragments = (data[0] as unknown[])
    .map((chunk) => (Array.isArray(chunk) ? chunk[0] : null))
    .filter((piece): piece is string => typeof piece === 'string' && Boolean(piece.trim()));

  return normalizeTranslatedText(text, fragments.join(' '));
}

async function translateViaLibre(text: string, targetLanguage: string, endpoint: string): Promise<string | null> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: text,
      source: 'en',
      target: getProviderTargetLanguage(targetLanguage),
      format: 'text',
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    translatedText?: string;
  };

  return normalizeTranslatedText(text, data.translatedText);
}

export async function getAutoTranslatedLabels(baseLabels: UILanguagePack): Promise<{
  language: string;
  labels: UILanguagePack;
}> {
  const targetLanguage = resolveTargetLanguage();
  if (targetLanguage === 'en') {
    return { language: targetLanguage, labels: baseLabels };
  }

  const sourceSignature = createSourceSignature(baseLabels);
  const cache = readCache();
  const cachedEntry = cache.languages[targetLanguage];
  const now = Date.now();
  const hasFreshCache =
    Boolean(cachedEntry) &&
    Boolean(cachedEntry?.updatedAt) &&
    now - (cachedEntry?.updatedAt ?? 0) <= CACHE_MAX_AGE_MS;

  if (
    cachedEntry &&
    hasFreshCache &&
    cachedEntry.sourceSignature === sourceSignature &&
    hasAllLabelKeys(cachedEntry.labels, baseLabels)
  ) {
    return { language: targetLanguage, labels: cachedEntry.labels };
  }

  const entries = Object.entries(baseLabels);
  const nextTextCache: Record<string, string> = {
    ...(cachedEntry?.textCache ?? {}),
  };

  const translatedEntries = await Promise.all(
    entries.map(async ([key, value]) => {
      const cachedText = nextTextCache[value];
      if (cachedText) {
        return [key, cachedText] as const;
      }

      try {
        const translated = await translateText(value, targetLanguage);
        nextTextCache[value] = translated;
        return [key, translated] as const;
      } catch {
        nextTextCache[value] = value;
        return [key, value] as const;
      }
    }),
  );

  const translatedLabels = Object.fromEntries(translatedEntries) as UILanguagePack;
  const nextCache: CacheShape = {
    version: 4,
    languages: {
      ...cache.languages,
      [targetLanguage]: {
        labels: translatedLabels,
        textCache: trimTextCache(nextTextCache),
        sourceSignature,
        updatedAt: now,
      },
    },
  };

  writeCache(nextCache);

  return {
    language: targetLanguage,
    labels: translatedLabels,
  };
}

export const SUPPORTED_LANGUAGE_OPTIONS: Array<{ value: LanguagePreference; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
  { value: 'ca', label: 'Català' },
  { value: 'nl', label: 'Nederlands' },
  { value: 'pl', label: 'Polski' },
  { value: 'tr', label: 'Türkçe' },
  { value: 'ru', label: 'Русский' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'zh', label: '中文' },
  { value: 'ar', label: 'العربية' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'uk', label: 'Українська' },
  { value: 'sv', label: 'Svenska' },
  { value: 'da', label: 'Dansk' },
  { value: 'no', label: 'Norsk' },
  { value: 'fi', label: 'Suomi' },
  { value: 'cs', label: 'Čeština' },
  { value: 'el', label: 'Ελληνικά' },
  { value: 'ro', label: 'Română' },
  { value: 'hu', label: 'Magyar' },
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'id', label: 'Bahasa Indonesia' },
];
