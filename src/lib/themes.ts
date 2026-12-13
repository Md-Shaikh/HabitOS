import { ThemeId } from '../types/habit';

export const THEME_STORAGE_KEY = 'habitify_ui_theme_v1';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  isLight: boolean;
  isGlass: boolean;
  preview: {
    canvas: string;
    gradient?: string;
    card: string;
    border: string;
    ink: string;
    accent: string;
    orb?: string;
    orb2?: string;
  };
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'obsidian-glass',
    name: 'Apple Liquid Glass (Dark)',
    tagline: 'Midnight spatial vibrancy, 3D specular Fresnel rims, and luminous aqua',
    isLight: false,
    isGlass: true,
    preview: {
      canvas: '#07090F',
      gradient:
        'radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.28), transparent 55%), radial-gradient(circle at 80% 80%, rgba(99, 102, 241, 0.24), transparent 55%)',
      card: 'linear-gradient(145deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 100%)',
      border: 'rgba(255, 255, 255, 0.24)',
      ink: '#FAFAFA',
      accent: '#38BDF8',
      orb: 'rgba(56, 189, 248, 0.4)',
      orb2: 'rgba(99, 102, 241, 0.35)',
    },
  },
  {
    id: 'white-glass',
    name: 'Apple Liquid Glass (Light)',
    tagline: 'Daylight macOS / iOS frosted translucent glass with crisp white specular bevels',
    isLight: true,
    isGlass: true,
    preview: {
      canvas: '#DCE7F5',
      gradient:
        'radial-gradient(circle at 18% 18%, rgba(56, 189, 248, 0.36), transparent 58%), radial-gradient(circle at 82% 78%, rgba(129, 140, 248, 0.28), transparent 58%)',
      card: 'linear-gradient(145deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.45) 100%)',
      border: 'rgba(255, 255, 255, 0.92)',
      ink: '#0F172A',
      accent: '#007AFF',
      orb: 'rgba(14, 165, 233, 0.42)',
      orb2: 'rgba(139, 92, 246, 0.26)',
    },
  },
  {
    id: 'spatial-glass',
    name: 'visionOS Spatial Glass',
    tagline: 'Frosted titanium spatial windows floating over an atmospheric aurora mesh',
    isLight: false,
    isGlass: true,
    preview: {
      canvas: '#121622',
      gradient:
        'radial-gradient(circle at 22% 25%, rgba(45, 212, 191, 0.34), transparent 58%), radial-gradient(circle at 78% 72%, rgba(56, 189, 248, 0.32), transparent 58%)',
      card: 'linear-gradient(145deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%)',
      border: 'rgba(255, 255, 255, 0.3)',
      ink: '#FFFFFF',
      accent: '#2DD4BF',
      orb: 'rgba(45, 212, 191, 0.45)',
      orb2: 'rgba(56, 189, 248, 0.38)',
    },
  },
  {
    id: 'minimal-dark',
    name: 'Carbon Minimal',
    tagline: 'Zero-blur matte dark planes, razor hairlines, and calm emerald',
    isLight: false,
    isGlass: false,
    preview: {
      canvas: '#0C0C0E',
      card: '#151519',
      border: '#27272F',
      ink: '#F4F4F5',
      accent: '#10B981',
    },
  },
  {
    id: 'minimal-light',
    name: 'Studio Minimal',
    tagline: 'Gallery-paper daylight surfaces, crisp borders, and forest emerald',
    isLight: true,
    isGlass: false,
    preview: {
      canvas: '#F7F7F5',
      card: '#FFFFFF',
      border: '#E4E4E7',
      ink: '#18181B',
      accent: '#059669',
    },
  },
];

export function getStoredTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (
      raw === 'obsidian-glass' ||
      raw === 'white-glass' ||
      raw === 'spatial-glass' ||
      raw === 'minimal-dark' ||
      raw === 'minimal-light'
    ) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'obsidian-glass';
}

export function applyThemeToDom(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = themeId;
  const meta = THEMES.find((t) => t.id === themeId);
  if (meta?.isLight) {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // ignore storage errors
  }
}
