export interface AQThemeConfig {
  preset: string;
  primary: string;
  accent: string;
  heroBg: string;
  topbarBg: string;
  topbarText: string;
  headerBg: string;
  headerText: string;
  pageBg: string;
  cardBg: string;
  headingText: string;
  bodyText: string;
  footerBg: string;
  footerText: string;
  headingFont: string;
  bodyFont: string;
  btnRadius: string;
}

export const AQ_DEFAULT_THEME: AQThemeConfig = {
  preset: 'royal-blue',
  primary: '#1d4ed8',
  accent: '#0d9488',
  heroBg: '#e8f1ff',
  topbarBg: '#0b1e4d',
  topbarText: '#ffffff',
  headerBg: '#0b1e4d',
  headerText: '#ffffff',
  pageBg: '#f3f7ff',
  cardBg: '#ffffff',
  headingText: '#0b1e4d',
  bodyText: '#334e7b',
  footerBg: '#0a1d52',
  footerText: '#ffffff',
  headingFont: 'Fraunces',
  bodyFont: 'Plus Jakarta Sans',
  btnRadius: '10px',
};

export const AQ_THEME_PRESETS: Record<string, { label: string; theme: AQThemeConfig }> = {
  'royal-blue': { label: 'AdmissionQuest Light Blue (Current)', theme: { ...AQ_DEFAULT_THEME } },
  'super-light-purple': {
    label: 'Super Light Purple',
    theme: {
      ...AQ_DEFAULT_THEME,
      preset: 'super-light-purple',
      primary: '#7c3aed',
      accent: '#ec4899',
      heroBg: '#3b0764',
      topbarBg: '#2e1065',
      headerBg: '#f5f3ff',
      headerText: '#3b0764',
      pageBg: '#faf5ff',
      cardBg: '#ffffff',
      headingText: '#2e1065',
      bodyText: '#4c1d95',
      footerBg: '#2e1065',
    },
  },
  'royal-navy': {
    label: 'Royal Navy',
    theme: {
      ...AQ_DEFAULT_THEME,
      preset: 'royal-navy',
      primary: '#1e3a8a',
      accent: '#f59e0b',
      heroBg: '#0a192f',
      topbarBg: '#061022',
      headerBg: '#0f172a',
      headerText: '#f8fafc',
      pageBg: '#f1f5f9',
      cardBg: '#ffffff',
      headingText: '#0f172a',
      bodyText: '#334155',
      footerBg: '#0a192f',
    },
  },
  'forest-green': {
    label: 'Forest Green',
    theme: {
      ...AQ_DEFAULT_THEME,
      preset: 'forest-green',
      primary: '#15803d',
      accent: '#eab308',
      heroBg: '#022c22',
      topbarBg: '#022c22',
      footerBg: '#064e3b',
    },
  },
  'royal-maroon': {
    label: 'Royal Maroon',
    theme: {
      ...AQ_DEFAULT_THEME,
      preset: 'royal-maroon',
      primary: '#9f1239',
      accent: '#fbbf24',
      heroBg: '#3b0712',
      topbarBg: '#2a050d',
      footerBg: '#4c0519',
    },
  },
  'slate-indigo': {
    label: 'Slate Indigo',
    theme: {
      ...AQ_DEFAULT_THEME,
      preset: 'slate-indigo',
      primary: '#4338ca',
      accent: '#38bdf8',
      heroBg: '#1e1b4b',
      topbarBg: '#0f172a',
      footerBg: '#1e1b4b',
    },
  },
  'ocean-teal': {
    label: 'Ocean Teal',
    theme: {
      ...AQ_DEFAULT_THEME,
      preset: 'ocean-teal',
      primary: '#0f766e',
      accent: '#f59e0b',
      heroBg: '#042f2e',
      topbarBg: '#042f2e',
      footerBg: '#134e4a',
    },
  },
};

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return 21;
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export const AQ_SECTION_META = [
  { id: 'paths', label: 'Choose Your Path (Categories)' },
  { id: 'browse', label: 'Browse Verified Institutions' },
  { id: 'journey', label: 'Admission Journey' },
  { id: 'featured', label: 'Featured Institutions' },
  { id: 'recommended', label: 'Recommended Institutions' },
  { id: 'rankings', label: 'Top Rankings & Placements' },
  { id: 'locations', label: 'Explore Colleges by Location' },
  { id: 'courses', label: 'Popular Courses' },
  { id: 'why_us', label: 'Why Parents & Students Trust Us' },
  { id: 'budget', label: 'Budget Search' },
  { id: 'exams', label: 'Entrance Exams' },
  { id: 'scholarships', label: 'Scholarships' },
  { id: 'blogs', label: 'Guides & Blogs' },
  { id: 'counselling', label: 'Free Counselling' },
  { id: 'about', label: 'About Simplifying Admissions' },
  { id: 'faq', label: 'Frequently Asked Questions' },
];
