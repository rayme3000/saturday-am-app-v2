import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Download,
  Upload,
  Layout,
  RefreshCw,
  Layers,
  Trash2,
  Sparkles,
  BookOpen,
  Palette,
  Image as ImageIcon,
  Move,
  RotateCcw,
  BookmarkPlus,
  FolderOpen,
  ArrowLeft,
  Sliders,
  Eye,
  EyeOff,
  Plus,
  Users,
  PenTool,
  Type,
  Check,
  FlipHorizontal,
  CloudUpload,
  Loader2
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import {
  generateAndSaveSeriesHeroPair,
  buildEditableDesignerTemplatesForSeries,
  fetchSeriesHeroRegistry,
  upsertSeriesHeroRegistryEntries,
  type SeriesReleaseHeroRegistry
} from '../seriesHeroSync';
import { invalidateHomeHeroCache } from '../MainViews/HomePage';
import {
  GRAPHIC_ASSET_CATEGORIES,
  saveGraphicAssetRecord,
  type GraphicAssetCategory
} from '../Components/GraphicAssetLibraryPicker';

type PresetGroup = 'in_app' | 'shopify' | 'social';

interface AssetPreset {
  id: string;
  group: PresetGroup;
  defaultLibraryCategory: GraphicAssetCategory;
  name: string;
  width: number;
  height: number;
  desc: string;
}

const PRESETS: AssetPreset[] = [
  {
    id: 'app_hero_desktop_3_1',
    group: 'in_app',
    defaultLibraryCategory: 'home_banner_desktop',
    name: 'App Homepage Hero — Desktop (3:1)',
    width: 1800,
    height: 600,
    desc: 'Zero-crop fit for Saturday AM App PC Hero Carousel'
  },
  {
    id: 'app_hero_mobile_2_3',
    group: 'in_app',
    defaultLibraryCategory: 'home_banner_mobile',
    name: 'App Homepage Hero — Mobile (2:3)',
    width: 900,
    height: 1350,
    desc: 'Zero-crop fit for Saturday AM App Mobile Hero Carousel'
  },
  {
    id: 'app_contest_banner',
    group: 'in_app',
    defaultLibraryCategory: 'contest_banner',
    name: 'Leaderboard Contest Banner (1.58:1)',
    width: 1580,
    height: 1000,
    desc: 'Exact Hype Card ratio for Leaderboard Contest Hero'
  },
  {
    id: 'app_prize_card',
    group: 'in_app',
    defaultLibraryCategory: 'prize_image',
    name: 'Contest Prize Card Image (7:5)',
    width: 1400,
    height: 1000,
    desc: 'Fits Ranks #1–#5 Prize Showcase Cards'
  },
  {
    id: 'promo_16_9',
    group: 'in_app',
    defaultLibraryCategory: 'upsell_ad',
    name: 'Upsell Popup & Video Reward Ad (16:9)',
    width: 1200,
    height: 675,
    desc: 'Fits Rotating Upsell Popups & 15s Rewarded Ad Spotlights'
  },
  {
    id: 'listing_4_3',
    group: 'shopify',
    defaultLibraryCategory: 'shopify_graphic',
    name: 'Shopify Product Shot (4:3)',
    width: 1200,
    height: 900,
    desc: 'Standard AM Shop catalog listing card'
  },
  {
    id: 'listing_square',
    group: 'shopify',
    defaultLibraryCategory: 'shopify_graphic',
    name: 'Shopify Square Product Shot (1:1)',
    width: 1200,
    height: 1200,
    desc: 'Square catalog card for print books, apparel & art prints'
  },
  {
    id: 'banner_desktop',
    group: 'shopify',
    defaultLibraryCategory: 'shopify_graphic',
    name: 'Shopify Wide Collection Hero Banner',
    width: 1920,
    height: 720,
    desc: 'Split left/right Shopify storefront & collection banner'
  },
  {
    id: 'social_square_1_1',
    group: 'social',
    defaultLibraryCategory: 'social_media',
    name: 'Instagram / Discord Square Post (1:1)',
    width: 1200,
    height: 1200,
    desc: 'Square feed graphic for IG, Threads & Discord'
  },
  {
    id: 'social_portrait_4_5',
    group: 'social',
    defaultLibraryCategory: 'social_media',
    name: 'Instagram Portrait Feed Post (4:5)',
    width: 1080,
    height: 1350,
    desc: 'High-engagement vertical feed post'
  },
  {
    id: 'promo_story',
    group: 'social',
    defaultLibraryCategory: 'social_media',
    name: 'IG Reels / TikTok Vertical Story (9:16)',
    width: 1080,
    height: 1920,
    desc: 'Full-screen vertical story graphic'
  },
  {
    id: 'social_x_landscape',
    group: 'social',
    defaultLibraryCategory: 'social_media',
    name: 'X (Twitter) / YouTube Community (16:9)',
    width: 1600,
    height: 900,
    desc: 'Crisp widescreen announcement post'
  }
];

interface ThemePalette {
  id: string;
  name: string;
  inner: string;
  outer: string;
  accent: string;
  headlineColor: string;
  subColor: string;
  isLightTheme?: boolean;
}

const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'am_orange',
    name: 'AM Signature Orange',
    inner: '#fe9a00',
    outer: '#c24e00',
    accent: '#ffdf00',
    headlineColor: '#ffffff',
    subColor: '#000000'
  },
  {
    id: 'midnight_gold',
    name: 'Vault Midnight & Gold',
    inner: '#27272a',
    outer: '#09090b',
    accent: '#fe9a00',
    headlineColor: '#ffffff',
    subColor: '#fe9a00'
  },
  {
    id: 'gallery_alabaster',
    name: 'Gallery Alabaster (Soft Off-White)',
    inner: '#fafaf7',
    outer: '#e4e2da',
    accent: '#fe9a00',
    headlineColor: '#09090b',
    subColor: '#3f3f46',
    isLightTheme: true
  },
  {
    id: 'manga_ivory',
    name: 'Warm Manga Ivory (Paper Cream)',
    inner: '#fdf8ee',
    outer: '#e8dcc6',
    accent: '#fe9a00',
    headlineColor: '#18181b',
    subColor: '#78350f',
    isLightTheme: true
  },
  {
    id: 'cool_platinum',
    name: 'Platinum Studio Mist',
    inner: '#f4f6f9',
    outer: '#cbd5e1',
    accent: '#fe9a00',
    headlineColor: '#0f172a',
    subColor: '#334155',
    isLightTheme: true
  },
  {
    id: 'crimson_hype',
    name: 'Shonen Crimson Burst',
    inner: '#ef4444',
    outer: '#7f1d1d',
    accent: '#ffdf00',
    headlineColor: '#ffffff',
    subColor: '#ffffff'
  },
  {
    id: 'cyber_indigo',
    name: 'Electric Indigo',
    inner: '#4f46e5',
    outer: '#1e1b4b',
    accent: '#38bdf8',
    headlineColor: '#ffffff',
    subColor: '#ffffff'
  },
  {
    id: 'emerald_surge',
    name: 'Cyber Emerald Surge',
    inner: '#10b981',
    outer: '#064e3b',
    accent: '#fde047',
    headlineColor: '#ffffff',
    subColor: '#ecfdf5'
  },
  {
    id: 'royal_violet',
    name: 'Amethyst Overdrive',
    inner: '#9333ea',
    outer: '#3b0764',
    accent: '#fe9a00',
    headlineColor: '#ffffff',
    subColor: '#f3e8ff'
  }
];

export type MockupItemFormat = 'book_3d' | 'print_85x11' | 'print_12x18';

type LayoutMode =
  | 'book_1'
  | 'book_2'
  | 'book_3'
  | 'book_4'
  | 'book_5'
  | 'print_85x11_1'
  | 'print_85x11_2'
  | 'print_85x11_3'
  | 'print_85x11_4'
  | 'print_85x11_5'
  | 'print_12x18_1'
  | 'print_12x18_2'
  | 'print_12x18_3'
  | 'print_12x18_4'
  | 'print_12x18_5'
  | 'mix_prints'
  | 'mix_books_prints'
  | 'complete_merch'
  | 'gift_cards';

interface UploadedArtwork {
  id: string;
  name: string;
  dataUrl: string;
  itemFormat: MockupItemFormat;
  hidden?: boolean;
}

interface CharacterLayer {
  id: string;
  name: string;
  imageUrl: string;
  x: number;
  y: number;
  scale: number;
  flipX?: boolean;
  hidden?: boolean;
}

interface SignatureLayer {
  id: string;
  creatorName: string;
  signatureUrl: string;
  x: number;
  y: number;
  scale: number;
  colorMode: 'gold' | 'white' | 'black';
  hidden?: boolean;
}

interface ExtraCopyBlock {
  id: string;
  headline: string;
  subtext: string;
  x: number;
  y: number;
  scale: number;
  hidden?: boolean;
}

type BaseLayerKey = 'art' | 'headline' | 'subtext' | 'badge' | 'flame' | 'cta';

interface LayerTransform {
  x: number;
  y: number;
  scale: number;
}

type LayerTransformMap = Record<BaseLayerKey, LayerTransform>;

interface LayerBoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

interface CharacterLibraryItem {
  id: string;
  name: string;
  seriesTitle: string;
  imageUrl: string;
  isCustom?: boolean;
}

const TEMPLATES_STORAGE_KEY = 'am_banner_ad_designer_templates_v2';
const SERIES_WORKSPACES_STORAGE_KEY = 'am_series_hero_workspaces_v1';
const LOCAL_CHAR_PNG_STORAGE_KEY = 'am_custom_character_pngs_v1';
const HYPE_FLAME_R2_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png';
const SAT_AM_SHOP_LOGO_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Sat%20AM%20Shop%20LOGO.png';
const SAT_AM_MAIN_LOGO_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20Logo.png';

interface BrandLogoLayer {
  id: string;
  label: string;
  imageUrl: string;
  x: number;
  y: number;
  scale: number;
  shadowEnabled?: boolean;
  glowEnabled?: boolean;
  glowColor?: string;
  glowBlur?: number;
  hidden?: boolean;
}

const BASE_LAYER_LABELS: Record<BaseLayerKey, string> = {
  art: 'Product Mockups',
  headline: 'Main Headline',
  subtext: 'Main Subtext',
  badge: 'Price / Promo Sticker',
  flame: 'Hype Flame',
  cta: 'CTA Button'
};

const isMultiSlotMode = (mode: LayoutMode): boolean =>
  !['book_1', 'print_85x11_1', 'print_12x18_1', 'complete_merch'].includes(mode);

const getTargetSlotCountForMode = (mode: LayoutMode, selectedCount: number): number => {
  if (mode === 'book_1' || mode === 'print_85x11_1' || mode === 'print_12x18_1') return 1;
  if (mode === 'book_2' || mode === 'print_85x11_2' || mode === 'print_12x18_2') return 2;
  if (mode === 'book_3' || mode === 'print_85x11_3' || mode === 'print_12x18_3') return 3;
  if (mode === 'book_4' || mode === 'print_85x11_4' || mode === 'print_12x18_4') return 4;
  if (mode === 'book_5' || mode === 'print_85x11_5' || mode === 'print_12x18_5') return 5;
  if (mode === 'mix_prints' || mode === 'mix_books_prints') {
    return Math.min(5, Math.max(2, selectedCount || 2));
  }
  return Math.max(1, selectedCount);
};

const buildDefaultTransforms = (preset: AssetPreset, mode: LayoutMode): LayerTransformMap => {
  const ratio = preset.width / preset.height;
  const isMulti = isMultiSlotMode(mode);

  if (preset.id === 'app_hero_desktop_3_1' || ratio >= 2.8) {
    return {
      art: { x: isMulti ? 0.28 : 0.22, y: 0.52, scale: 0.96 },
      headline: { x: isMulti ? 0.65 : 0.57, y: 0.42, scale: 1.0 },
      subtext: { x: isMulti ? 0.65 : 0.57, y: 0.73, scale: 1.0 },
      badge: { x: 0.89, y: 0.36, scale: 0.95 },
      flame: { x: 0.5, y: 0.5, scale: 1.0 },
      cta: { x: 0.5, y: 0.9, scale: 1.0 }
    };
  }

  if (preset.id === 'promo_16_9') {
    return {
      art: { x: isMulti ? 0.29 : 0.23, y: 0.52, scale: 0.9 },
      headline: { x: isMulti ? 0.66 : 0.58, y: 0.44, scale: 0.92 },
      subtext: { x: isMulti ? 0.66 : 0.58, y: 0.7, scale: 0.92 },
      badge: { x: 0.86, y: 0.38, scale: 0.88 },
      flame: { x: 0.5, y: 0.48, scale: 0.95 },
      cta: { x: 0.5, y: 0.9, scale: 1.0 }
    };
  }

  if (ratio >= 1.5) {
    return {
      art: { x: isMulti ? 0.29 : 0.22, y: 0.52, scale: 0.96 },
      headline: { x: isMulti ? 0.66 : 0.58, y: 0.43, scale: 0.96 },
      subtext: { x: isMulti ? 0.66 : 0.58, y: 0.72, scale: 0.96 },
      badge: { x: 0.88, y: 0.34, scale: 0.95 },
      flame: { x: 0.48, y: 0.5, scale: 1.0 },
      cta: { x: 0.5, y: 0.9, scale: 1.0 }
    };
  }

  if (preset.id === 'app_hero_mobile_2_3') {
    return {
      art: { x: 0.5, y: 0.49, scale: 0.95 },
      headline: { x: 0.5, y: 0.16, scale: 1.0 },
      subtext: { x: 0.5, y: 0.82, scale: 1.0 },
      badge: { x: isMulti ? 0.82 : 0.79, y: isMulti ? 0.69 : 0.62, scale: 0.95 },
      flame: { x: 0.25, y: 0.46, scale: 1.0 },
      cta: { x: 0.5, y: 0.9, scale: 1.0 }
    };
  }

  return {
    art: { x: 0.5, y: 0.52, scale: 1.0 },
    headline: { x: 0.5, y: 0.095, scale: 1.0 },
    subtext: { x: 0.5, y: 0.92, scale: 1.0 },
    badge: { x: isMulti ? 0.84 : 0.8, y: isMulti ? 0.73 : 0.63, scale: 1.0 },
    flame: { x: 0.22, y: 0.44, scale: 1.0 },
    cta: { x: 0.5, y: 0.9, scale: 1.0 }
  };
};

const imageCache = new Map<string, HTMLImageElement>();

const loadImageCached = (src: string): Promise<HTMLImageElement | null> =>
  new Promise(resolve => {
    if (!src) return resolve(null);
    if (imageCache.has(src)) return resolve(imageCache.get(src)!);

    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

let cachedFlameSilhouetteCanvas: HTMLCanvasElement | null = null;
let flameLoadPromise: Promise<HTMLCanvasElement | null> | null = null;

const loadOfficialHypeFlameWatermark = (): Promise<HTMLCanvasElement | null> => {
  if (cachedFlameSilhouetteCanvas) return Promise.resolve(cachedFlameSilhouetteCanvas);
  if (flameLoadPromise) return flameLoadPromise;

  flameLoadPromise = (async () => {
    const urlsToTry = ['/api/hype-flame', HYPE_FLAME_R2_URL];
    for (const url of urlsToTry) {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) continue;
        const blob = await res.blob();
        if (!blob.type.startsWith('image/')) continue;

        const dataUrl: string = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        const img = await loadImageCached(dataUrl);
        if (!img || !img.naturalWidth) continue;

        const off = document.createElement('canvas');
        off.width = img.naturalWidth;
        off.height = img.naturalHeight;
        const octx = off.getContext('2d');
        if (!octx) continue;

        octx.drawImage(img, 0, 0);
        octx.globalCompositeOperation = 'source-in';
        octx.fillStyle = '#000000';
        octx.fillRect(0, 0, off.width, off.height);

        cachedFlameSilhouetteCanvas = off;
        return off;
      } catch {
        // try next
      }
    }
    return null;
  })();

  return flameLoadPromise;
};

const drawRoundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const drawImageCoverClipped = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  verticalFocus = 0.28
) => {
  const iw = Math.max(1, img.naturalWidth || dw);
  const ih = Math.max(1, img.naturalHeight || dh);
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * verticalFocus;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
};

const draw3DPaperbackVolume = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  tiltRadians = 0
): { w: number; h: number } => {
  const natW = Math.max(1, img.naturalWidth || 680);
  const natH = Math.max(1, img.naturalHeight || 1000);
  const scale = Math.min(maxWidth / natW, maxHeight / natH);
  const bw = natW * scale;
  const bh = natH * scale;

  ctx.save();
  ctx.translate(cx, cy);
  if (tiltRadians !== 0) ctx.rotate(tiltRadians);

  const pageEdgeWidth = Math.max(4, Math.round(bw * 0.022));
  ctx.fillStyle = '#f4f4f5';
  ctx.fillRect(bw / 2 - 1, -bh / 2 + 3, pageEdgeWidth, bh - 6);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(bw / 2 + pageEdgeWidth - 2, -bh / 2 + 3, 2, bh - 6);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = Math.round(bh * 0.08);
  ctx.shadowOffsetX = Math.round(bh * 0.026);
  ctx.shadowOffsetY = Math.round(bh * 0.042);
  ctx.fillStyle = '#111111';
  ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  ctx.restore();

  ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh);

  const spineWidth = Math.max(8, Math.round(bw * 0.046));
  const spineGrad = ctx.createLinearGradient(-bw / 2, 0, -bw / 2 + spineWidth, 0);
  spineGrad.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  spineGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.28)');
  spineGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.2)');
  spineGrad.addColorStop(0.8, 'rgba(255, 255, 255, 0.12)');
  spineGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(-bw / 2, -bh / 2, spineWidth, bh);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);

  ctx.restore();
  return { w: bw, h: bh };
};

const drawPhysicalArtPrint = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  printType: 'print_85x11' | 'print_12x18',
  tiltRadians = 0
): { w: number; h: number } => {
  const aspect = printType === 'print_85x11' ? 8.5 / 11 : 12 / 18;
  let bh = maxHeight;
  let bw = bh * aspect;
  if (bw > maxWidth) {
    bw = maxWidth;
    bh = bw / aspect;
  }

  const mattePad = Math.max(5, Math.round(Math.min(bw, bh) * 0.032));

  ctx.save();
  ctx.translate(cx, cy);
  if (tiltRadians !== 0) ctx.rotate(tiltRadians);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = Math.round(bh * 0.075);
  ctx.shadowOffsetX = Math.round(bh * 0.02);
  ctx.shadowOffsetY = Math.round(bh * 0.038);
  ctx.fillStyle = '#fcfcfa';
  ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  ctx.restore();

  const innerW = Math.max(10, bw - mattePad * 2);
  const innerH = Math.max(10, bh - mattePad * 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-innerW / 2, -innerH / 2, innerW, innerH);
  ctx.clip();
  drawImageCoverClipped(ctx, img, -innerW / 2, -innerH / 2, innerW, innerH, 0.35);

  const sheen = ctx.createLinearGradient(-innerW / 2, -innerH / 2, innerW / 2, innerH / 2);
  sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-innerW / 2, -innerH / 2, innerW, innerH);
  ctx.restore();

  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);

  ctx.restore();
  return { w: bw, h: bh };
};

const drawSingleMockupSlot = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  format: MockupItemFormat,
  cx: number,
  cy: number,
  slotMaxW: number,
  slotMaxH: number,
  tiltRadians: number,
  hasMixedSizes: boolean
): { w: number; h: number } => {
  const heightScale = hasMixedSizes
    ? format === 'print_12x18'
      ? 1.0
      : format === 'print_85x11'
      ? 0.78
      : 0.74
    : 1.0;

  const effH = slotMaxH * heightScale;
  const effW = slotMaxW * (format === 'print_85x11' ? 1.05 : 1.0);

  if (format === 'book_3d') {
    return draw3DPaperbackVolume(ctx, img, cx, cy, effW, effH, tiltRadians);
  }
  return drawPhysicalArtPrint(ctx, img, cx, cy, effW, effH, format, tiltRadians);
};

const drawMultiItemSpread = (
  ctx: CanvasRenderingContext2D,
  items: { img: HTMLImageElement; format: MockupItemFormat }[],
  artCx: number,
  artCy: number,
  stageW: number,
  stageH: number,
  isWidePreset: boolean,
  W: number,
  scale: number
): LayerBoundingBox => {
  const count = Math.min(5, Math.max(1, items.length));
  const uniqueFormats = new Set(items.slice(0, count).map(i => i.format));
  const hasMixedSizes = uniqueFormats.size > 1;

  if (count === 1) {
    const dim = drawSingleMockupSlot(
      ctx,
      items[0].img,
      items[0].format,
      artCx,
      artCy,
      stageW,
      stageH,
      0,
      false
    );
    return {
      x: artCx - dim.w / 2,
      y: artCy - dim.h / 2,
      w: dim.w,
      h: dim.h,
      cx: artCx,
      cy: artCy
    };
  }

  const groupSpanW = (isWidePreset ? W * 0.5 : W * 0.88) * scale;

  if (count === 2) {
    const eachW = groupSpanW * 0.48;
    const spread = groupSpanW * 0.23;
    drawSingleMockupSlot(
      ctx,
      items[0].img,
      items[0].format,
      artCx - spread,
      artCy + stageH * 0.015,
      eachW,
      stageH * 0.92,
      -0.055,
      hasMixedSizes
    );
    const d2 = drawSingleMockupSlot(
      ctx,
      items[1].img,
      items[1].format,
      artCx + spread,
      artCy - stageH * 0.01,
      eachW,
      stageH * 0.94,
      0.055,
      hasMixedSizes
    );
    return {
      x: artCx - spread - eachW * 0.5,
      y: artCy - Math.max(d2.h, stageH * 0.9) * 0.52,
      w: (spread + eachW * 0.5) * 2,
      h: stageH * 0.98,
      cx: artCx,
      cy: artCy
    };
  }

  if (count === 3) {
    const eachW = groupSpanW * 0.38;
    const spread = groupSpanW * 0.31;
    drawSingleMockupSlot(
      ctx,
      items[1].img,
      items[1].format,
      artCx - spread,
      artCy + stageH * 0.03,
      eachW * 0.92,
      stageH * 0.86,
      -0.07,
      hasMixedSizes
    );
    drawSingleMockupSlot(
      ctx,
      items[2].img,
      items[2].format,
      artCx + spread,
      artCy + stageH * 0.03,
      eachW * 0.92,
      stageH * 0.86,
      0.07,
      hasMixedSizes
    );
    drawSingleMockupSlot(
      ctx,
      items[0].img,
      items[0].format,
      artCx,
      artCy - stageH * 0.015,
      eachW,
      stageH * 0.96,
      0,
      hasMixedSizes
    );
    return {
      x: artCx - spread - eachW * 0.48,
      y: artCy - stageH * 0.5,
      w: (spread + eachW * 0.48) * 2,
      h: stageH,
      cx: artCx,
      cy: artCy
    };
  }

  if (count === 4) {
    const eachW = groupSpanW * 0.31;
    const step = groupSpanW * 0.21;
    const drawOrder = [
      { idx: 0, dx: -step * 1.48, dy: stageH * 0.04, sc: 0.88, tilt: -0.085 },
      { idx: 3, dx: step * 1.48, dy: stageH * 0.04, sc: 0.88, tilt: 0.085 },
      { idx: 1, dx: -step * 0.5, dy: stageH * 0.0, sc: 0.95, tilt: -0.03 },
      { idx: 2, dx: step * 0.5, dy: -stageH * 0.01, sc: 0.96, tilt: 0.03 }
    ];
    drawOrder.forEach(s => {
      const it = items[s.idx];
      drawSingleMockupSlot(
        ctx,
        it.img,
        it.format,
        artCx + s.dx,
        artCy + s.dy,
        eachW * s.sc,
        stageH * s.sc,
        s.tilt,
        hasMixedSizes
      );
    });
    return {
      x: artCx - step * 1.48 - eachW * 0.48,
      y: artCy - stageH * 0.5,
      w: (step * 1.48 + eachW * 0.48) * 2,
      h: stageH,
      cx: artCx,
      cy: artCy
    };
  }

  const eachW = groupSpanW * 0.26;
  const stepX = groupSpanW * 0.205;
  const order5 = [
    { idx: 3, dx: -stepX * 2, dy: stageH * 0.05, sc: 0.8, tilt: -0.095 },
    { idx: 4, dx: stepX * 2, dy: stageH * 0.05, sc: 0.8, tilt: 0.095 },
    { idx: 1, dx: -stepX, dy: stageH * 0.02, sc: 0.88, tilt: -0.048 },
    { idx: 2, dx: stepX, dy: stageH * 0.02, sc: 0.88, tilt: 0.048 },
    { idx: 0, dx: 0, dy: -stageH * 0.015, sc: 0.96, tilt: 0 }
  ];
  order5.forEach(s => {
    const it = items[s.idx];
    drawSingleMockupSlot(
      ctx,
      it.img,
      it.format,
      artCx + s.dx,
      artCy + s.dy,
      eachW * (s.sc + 0.08),
      stageH * s.sc,
      s.tilt,
      hasMixedSizes
    );
  });
  return {
    x: artCx - stepX * 2 - eachW * 0.46,
    y: artCy - stageH * 0.5,
    w: (stepX * 2 + eachW * 0.46) * 2,
    h: stageH,
    cx: artCx,
    cy: artCy
  };
};

const drawTiltedGiftCard = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  cardWidth: number,
  tiltRadians: number
) => {
  const cw = cardWidth;
  const ch = cw / 1.586;
  const radius = Math.max(14, Math.round(cw * 0.045));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRadians);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = Math.round(ch * 0.12);
  ctx.shadowOffsetX = Math.round(ch * 0.04);
  ctx.shadowOffsetY = Math.round(ch * 0.06);
  drawRoundedRectPath(ctx, -cw / 2, -ch / 2, cw, ch, radius);
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, -cw / 2, -ch / 2, cw, ch, radius);
  ctx.clip();
  drawImageCoverClipped(ctx, img, -cw / 2, -ch / 2, cw, ch, 0.25);
  ctx.restore();

  drawRoundedRectPath(ctx, -cw / 2, -ch / 2, cw, ch, radius);
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
};

const drawTintedSignatureCanvas = (
  ctx: CanvasRenderingContext2D,
  sigImg: HTMLImageElement,
  cx: number,
  cy: number,
  targetWidth: number,
  colorMode: 'gold' | 'white' | 'black'
): { w: number; h: number } => {
  const nw = Math.max(1, sigImg.naturalWidth || 400);
  const nh = Math.max(1, sigImg.naturalHeight || 180);
  const w = Math.max(24, Math.round(targetWidth));
  const h = Math.max(14, Math.round(w * (nh / nw)));

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return { w, h };

  octx.drawImage(sigImg, 0, 0, w, h);
  octx.globalCompositeOperation = 'source-in';

  if (colorMode === 'gold') {
    const grad = octx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.5, '#fe9a00');
    grad.addColorStop(1, '#facc15');
    octx.fillStyle = grad;
  } else if (colorMode === 'white') {
    octx.fillStyle = '#ffffff';
  } else {
    octx.fillStyle = '#09090b';
  }
  octx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.shadowColor = colorMode === 'black' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(off, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();

  return { w, h };
};

const sampleCornerColor = (img: HTMLImageElement): string => {
  try {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 4;
    const ctx = c.getContext('2d');
    if (!ctx) return '#ffffff';
    ctx.drawImage(
      img,
      0,
      0,
      Math.min(12, img.naturalWidth),
      Math.min(12, img.naturalHeight),
      0,
      0,
      4,
      4
    );
    const d = ctx.getImageData(1, 1, 1, 1).data;
    if (d[3] < 200) return '#ffffff';
    return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
  } catch {
    return '#ffffff';
  }
};

const splitIntoBalancedLines = (text: string): string[] => {
  const clean = text.trim().toUpperCase();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  if (words.length <= 2) return [clean];

  let bestIdx = Math.ceil(words.length / 2);
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const diff = Math.abs(l1.length - l2.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
};

export interface ShopifyAssetGenProps {
  isStandalonePortal?: boolean;
  onExitStandalone?: () => void;
}

export const ShopifyAssetGen: React.FC<ShopifyAssetGenProps> = ({
  isStandalonePortal = false,
  onExitStandalone
}) => {
  const { seriesList = [] } = useSeriesData();

  const [presetTab, setPresetTab] = useState<PresetGroup>('in_app');
  const [selectedPreset, setSelectedPreset] = useState<AssetPreset>(PRESETS[0]);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('book_1');
  const [selectedTheme, setSelectedTheme] = useState<ThemePalette>(THEME_PALETTES[0]);

  const [usePhotoOwnBg, setUsePhotoOwnBg] = useState<boolean>(true);
  const [merchFitMode, setMerchFitMode] = useState<'contain' | 'cover'>('contain');

  const [hideArtGroup, setHideArtGroup] = useState<boolean>(false);
  const [hideMainHeadline, setHideMainHeadline] = useState<boolean>(false);
  const [hideMainSubtext, setHideMainSubtext] = useState<boolean>(false);
  const [showCtaButton, setShowCtaButton] = useState<boolean>(false);
  const [ctaButtonText, setCtaButtonText] = useState<string>('READ CHAPTER  →');
  const [ctaBgColor, setCtaBgColor] = useState<string>('#fe9a00');
  const [ctaTextColor, setCtaTextColor] = useState<string>('#000000');
  const [artBlurBackdrop, setArtBlurBackdrop] = useState<boolean>(true);
  const [splitStagePanel, setSplitStagePanel] = useState<boolean>(false);
  const [showPriceBadge, setShowPriceBadge] = useState<boolean>(true);
  const [showFlameWatermark, setShowFlameWatermark] = useState<boolean>(true);

  const [flameOpacity, setFlameOpacity] = useState<number>(0.13);
  const [headlineWrapMode, setHeadlineWrapMode] = useState<'auto' | 'two_line' | 'single_line'>(
    'auto'
  );

  const [customHeadlineColor, setCustomHeadlineColor] = useState<string>('');
  const [customSubtextColor, setCustomSubtextColor] = useState<string>('');
  const [textStrokeEnabled, setTextStrokeEnabled] = useState<boolean>(false);
  const [textStrokeColor, setTextStrokeColor] = useState<string>('#000000');
  const [textStrokeWidth, setTextStrokeWidth] = useState<number>(6);
  const [textShadowEnabled, setTextShadowEnabled] = useState<boolean>(true);
  const [textShadowColor, setTextShadowColor] = useState<string>('#000000');
  const [textShadowBlur, setTextShadowBlur] = useState<number>(16);
  const perPresetWorkspaceRef = useRef<Record<string, any>>({});
  const loadedSeriesSlugRef = useRef<string>("");
  const [promoText, setPromoText] = useState('OUT NOW IN THE AM SHOP!');
  const [subText, setSubText] = useState('FREE SHIPPING ON ORDERS OVER $75 • +VAULTED HYPES!');
  const [badgeValue, setBadgeValue] = useState('$14.99');
  const [badgeSubLabel, setBadgeSubLabel] = useState('');

  const [uploadedArt, setUploadedArt] = useState<UploadedArtwork[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [characterLayers, setCharacterLayers] = useState<CharacterLayer[]>([]);
  const [customCharLibrary, setCustomCharLibrary] = useState<CharacterLibraryItem[]>([]);
  const [uploadingCharPng, setUploadingCharPng] = useState(false);

  const [masterSignatures, setMasterSignatures] = useState<
    { creator_name: string; signature_url: string }[]
  >([]);
  const [signatureLayers, setSignatureLayers] = useState<SignatureLayer[]>([]);
  const [selectedSigCreator, setSelectedSigCreator] = useState<string>('');
  const [logoLayers, setLogoLayers] = useState<BrandLogoLayer[]>([]);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [extraCopyBlocks, setExtraCopyBlocks] = useState<ExtraCopyBlock[]>([]);

  const [transforms, setTransforms] = useState<LayerTransformMap>(() =>
    buildDefaultTransforms(PRESETS[0], 'book_1')
  );

  const [activeLayerKey, setActiveLayerKey] = useState<string>('art');
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const [savedTemplates, setSavedTemplates] = useState<any[]>(() => {
    try {
      const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [templateNameInput, setTemplateNameInput] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [libraryAssetTitle, setLibraryAssetTitle] = useState('');
  const [libraryCategory, setLibraryCategory] = useState<GraphicAssetCategory>('home_banner_desktop');
  const [savingToLibrary, setSavingToLibrary] = useState(false);

  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const [heroBuilderSlug, setHeroBuilderSlug] = useState<string>("");
  const [activeEditingSeriesSlug, setActiveEditingSeriesSlug] = useState<string>("");
  const allSeriesWorkspacesRef = useRef<Record<string, { pc?: any; mob?: any }>>((() => {
    try {
      const raw = localStorage.getItem(SERIES_WORKSPACES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })());
  const [batchHeroProgress, setBatchHeroProgress] = useState<string | null>(null);
  const [templateViewFilter, setTemplateViewFilter] = useState<'custom' | 'series'>('custom');
  const [seriesHeroRegistry, setSeriesHeroRegistry] = useState<SeriesReleaseHeroRegistry>({});
  const [savingCanvasToSeriesSync, setSavingCanvasToSeriesSync] = useState(false);
  const [flameReadyTick, setFlameReadyTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const charPngInputRef = useRef<HTMLInputElement | null>(null);
  const layerBoxesRef = useRef<Record<string, LayerBoundingBox>>({});
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const isWidePreset = selectedPreset.width / selectedPreset.height >= 1.5;

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  useEffect(() => {
    fetchSeriesHeroRegistry().then(reg => {
      setSeriesHeroRegistry(reg);
      let changed = false;
      for (const [slugKey, entry] of Object.entries(reg)) {
        if (!allSeriesWorkspacesRef.current[slugKey]) {
          allSeriesWorkspacesRef.current[slugKey] = {};
        }
        if (entry?.desktopLayout && !allSeriesWorkspacesRef.current[slugKey].pc) {
          allSeriesWorkspacesRef.current[slugKey].pc = entry.desktopLayout;
          changed = true;
        }
        if (entry?.mobileLayout && !allSeriesWorkspacesRef.current[slugKey].mob) {
          allSeriesWorkspacesRef.current[slugKey].mob = entry.mobileLayout;
          changed = true;
        }
      }
      if (changed) {
        try {
          localStorage.setItem(SERIES_WORKSPACES_STORAGE_KEY, JSON.stringify(allSeriesWorkspacesRef.current));
        } catch {}
      }
    });
    loadOfficialHypeFlameWatermark().then(canvas => {
      if (canvas) setFlameReadyTick(t => t + 1);
    });

    Promise.all([
      supabase
        .from('creator_signatures')
        .select('creator_name, signature_url')
        .order('creator_name', { ascending: true }),
      supabase
        .from('character_png_library')
        .select('*')
        .order('created_at', { ascending: false })
    ]).then(([sigsRes, charsRes]) => {
      if (Array.isArray(sigsRes.data)) {
        const valid = sigsRes.data.filter((r: any) => r.creator_name && r.signature_url);
        setMasterSignatures(valid);
        if (valid[0]) setSelectedSigCreator(valid[0].creator_name);
      }

      let localChars: CharacterLibraryItem[] = [];
      try {
        localChars = JSON.parse(localStorage.getItem(LOCAL_CHAR_PNG_STORAGE_KEY) || '[]');
      } catch {
        localChars = [];
      }

      const dbChars: CharacterLibraryItem[] = Array.isArray(charsRes.data)
        ? charsRes.data.map((r: any) => ({
            id: String(r.id),
            name: r.name || 'Character PNG',
            seriesTitle: r.series_title || 'Custom Upload',
            imageUrl: r.image_url,
            isCustom: true
          }))
        : [];

      const merged = new Map<string, CharacterLibraryItem>();
      [...dbChars, ...localChars].forEach(c => {
        if (c?.imageUrl) merged.set(c.imageUrl, c);
      });
      setCustomCharLibrary(Array.from(merged.values()));
    });
  }, []);

  const allCharacterPngLibrary = useMemo<CharacterLibraryItem[]>(() => {
    const builtInFromSeries: CharacterLibraryItem[] = (seriesList || [])
      .filter((s: any) => Boolean(s?.character_url))
      .map((s: any) => ({
        id: `series_char_${s.slug}`,
        name: s.title || s.slug,
        seriesTitle: s.title || '',
        imageUrl: s.character_url,
        isCustom: false
      }));

    const seen = new Set<string>();
    const out: CharacterLibraryItem[] = [];
    [...customCharLibrary, ...builtInFromSeries].forEach(item => {
      if (!item.imageUrl || seen.has(item.imageUrl)) return;
      seen.add(item.imageUrl);
      out.push(item);
    });
    return out;
  }, [seriesList, customCharLibrary]);

  const snapshotCurrentWorkspace = () => ({
    presetId: selectedPreset.id,
    layoutMode,
    themeId: selectedTheme.id,
    usePhotoOwnBg,
    merchFitMode,
    artBlurBackdrop,
    splitStagePanel,
    hideArtGroup,
    uploadedArt: JSON.parse(JSON.stringify(uploadedArt.filter(a => !a.dataUrl.startsWith("data:") || a.dataUrl.length < 180000))),
    selectedIds: [...selectedIds],
    transforms: JSON.parse(JSON.stringify(transforms)),
    logoLayers: JSON.parse(JSON.stringify(logoLayers)),
    characterLayers: JSON.parse(JSON.stringify(characterLayers)),
    signatureLayers: JSON.parse(JSON.stringify(signatureLayers)),
    extraCopyBlocks: JSON.parse(JSON.stringify(extraCopyBlocks)),
    promoText,
    subText,
    headlineWrapMode,
    hideMainHeadline,
    hideMainSubtext,
    customHeadlineColor,
    customSubtextColor,
    textStrokeEnabled,
    textStrokeColor,
    textStrokeWidth,
    textShadowEnabled,
    textShadowColor,
    textShadowBlur,
    showCtaButton,
    ctaButtonText,
    ctaBgColor,
    ctaTextColor,
    showPriceBadge,
    badgeValue,
    badgeSubLabel
  });

  const applyWorkspaceSnapshot = async (snap: any) => {
    if (!snap) return;
    if (snap.layoutMode) setLayoutMode(snap.layoutMode);
    if (snap.usePhotoOwnBg !== undefined) setUsePhotoOwnBg(Boolean(snap.usePhotoOwnBg));
    if (snap.merchFitMode) setMerchFitMode(snap.merchFitMode);
    if (snap.artBlurBackdrop !== undefined) setArtBlurBackdrop(Boolean(snap.artBlurBackdrop));
    if (snap.splitStagePanel !== undefined) setSplitStagePanel(Boolean(snap.splitStagePanel));
    if (snap.hideArtGroup !== undefined) setHideArtGroup(Boolean(snap.hideArtGroup));
    if (Array.isArray(snap.uploadedArt) && snap.uploadedArt.length > 0) {
      for (const a of snap.uploadedArt) {
        if (a?.dataUrl) await loadImageCached(a.dataUrl);
      }
      setUploadedArt(snap.uploadedArt);
      if (Array.isArray(snap.selectedIds) && snap.selectedIds.length > 0) {
        setSelectedIds(snap.selectedIds);
      }
    }
    if (Array.isArray(snap.logoLayers)) {
      for (const lg of snap.logoLayers) {
        if (lg?.imageUrl) await loadImageCached(lg.imageUrl);
      }
    }
    if (snap.transforms) setTransforms(JSON.parse(JSON.stringify(snap.transforms)));
    if (snap.logoLayers) setLogoLayers(JSON.parse(JSON.stringify(snap.logoLayers)));
    if (snap.characterLayers) setCharacterLayers(JSON.parse(JSON.stringify(snap.characterLayers)));
    if (snap.signatureLayers) setSignatureLayers(JSON.parse(JSON.stringify(snap.signatureLayers)));
    if (snap.extraCopyBlocks) setExtraCopyBlocks(JSON.parse(JSON.stringify(snap.extraCopyBlocks)));
    if (snap.promoText !== undefined) setPromoText(snap.promoText);
    if (snap.subText !== undefined) setSubText(snap.subText);
    if (snap.headlineWrapMode) setHeadlineWrapMode(snap.headlineWrapMode);
    if (snap.hideMainHeadline !== undefined) setHideMainHeadline(snap.hideMainHeadline);
    if (snap.hideMainSubtext !== undefined) setHideMainSubtext(snap.hideMainSubtext);
    if (snap.customHeadlineColor !== undefined) setCustomHeadlineColor(snap.customHeadlineColor);
    if (snap.customSubtextColor !== undefined) setCustomSubtextColor(snap.customSubtextColor);
    if (snap.textStrokeEnabled !== undefined) setTextStrokeEnabled(snap.textStrokeEnabled);
    if (snap.textStrokeColor !== undefined) setTextStrokeColor(snap.textStrokeColor);
    if (snap.textStrokeWidth !== undefined) setTextStrokeWidth(snap.textStrokeWidth);
    if (snap.textShadowEnabled !== undefined) setTextShadowEnabled(snap.textShadowEnabled);
    if (snap.textShadowColor !== undefined) setTextShadowColor(snap.textShadowColor);
    if (snap.textShadowBlur !== undefined) setTextShadowBlur(snap.textShadowBlur);
    if (snap.showCtaButton !== undefined) setShowCtaButton(snap.showCtaButton);
    if (snap.ctaButtonText !== undefined) setCtaButtonText(snap.ctaButtonText);
    if (snap.ctaBgColor !== undefined) setCtaBgColor(snap.ctaBgColor);
    if (snap.ctaTextColor !== undefined) setCtaTextColor(snap.ctaTextColor);
    if (snap.showPriceBadge !== undefined) setShowPriceBadge(snap.showPriceBadge);
    if (snap.badgeValue !== undefined) setBadgeValue(snap.badgeValue);
    if (snap.badgeSubLabel !== undefined) setBadgeSubLabel(snap.badgeSubLabel);
  };

  const handlePresetSelect = (preset: AssetPreset) => {
    if (preset.id === selectedPreset.id) return;
    perPresetWorkspaceRef.current[selectedPreset.id] = snapshotCurrentWorkspace();
    setSelectedPreset(preset);
    setLibraryCategory(preset.defaultLibraryCategory);
    const savedForTarget = perPresetWorkspaceRef.current[preset.id];
    if (savedForTarget) {
      applyWorkspaceSnapshot(savedForTarget);
    } else if (layoutMode !== "complete_merch") {
      setTransforms(buildDefaultTransforms(preset, layoutMode));
    }
  };

  const handleModeSelect = (mode: LayoutMode) => {
    setLayoutMode(mode);
    setTransforms(buildDefaultTransforms(selectedPreset, mode));

    if (mode.startsWith('book_')) {
      setUploadedArt(prev => prev.map(a => ({ ...a, itemFormat: 'book_3d' })));
    } else if (mode.startsWith('print_85x11_')) {
      setUploadedArt(prev => prev.map(a => ({ ...a, itemFormat: 'print_85x11' })));
    } else if (mode.startsWith('print_12x18_')) {
      setUploadedArt(prev => prev.map(a => ({ ...a, itemFormat: 'print_12x18' })));
    } else if (mode === 'mix_prints') {
      setUploadedArt(prev =>
        prev.map((a, idx) => ({
          ...a,
          itemFormat:
            a.itemFormat === 'book_3d'
              ? idx % 2 === 0
                ? 'print_12x18'
                : 'print_85x11'
              : a.itemFormat
        }))
      );
    } else if (mode === 'mix_books_prints') {
      setUploadedArt(prev =>
        prev.map((a, idx) => ({
          ...a,
          itemFormat: idx === 0 ? 'book_3d' : idx % 2 === 1 ? 'print_12x18' : 'print_85x11'
        }))
      );
    }
  };

  const defaultFormatForCurrentMode = (): MockupItemFormat => {
    if (layoutMode.startsWith('print_85x11')) return 'print_85x11';
    if (layoutMode.startsWith('print_12x18')) return 'print_12x18';
    return 'book_3d';
  };

  const handleLocalFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const defaultFmt = defaultFormatForCurrentMode();
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = async ev => {
        const dataUrl = String(ev.target?.result || '');
        if (!dataUrl) return;
        await loadImageCached(dataUrl);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        const newItem: UploadedArtwork = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: cleanName,
          dataUrl,
          itemFormat: defaultFmt,
          hidden: false
        };
        setUploadedArt(prev => [...prev, newItem]);
        setSelectedIds(prev =>
          !isMultiSlotMode(layoutMode) ? [newItem.id] : [...prev, newItem.id].slice(-5)
        );
      };
      reader.readAsDataURL(file);
    });
  };

  const addCatalogSeriesCover = async (seriesItem: any) => {
    if (!seriesItem?.cover_url) return;
    const id = `series_${seriesItem.slug}_${Date.now().toString().slice(-4)}`;
    await loadImageCached(seriesItem.cover_url);
    const newItem: UploadedArtwork = {
      id,
      name: seriesItem.title || seriesItem.slug,
      dataUrl: seriesItem.cover_url,
      itemFormat: defaultFormatForCurrentMode(),
      hidden: false
    };
    setUploadedArt(prev => [...prev, newItem]);
    setSelectedIds(prev => (!isMultiSlotMode(layoutMode) ? [id] : [...prev, id].slice(-5)));
  };

  const toggleSelectArt = (id: string) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter(item => item !== id) : prev;
      }
      if (!isMultiSlotMode(layoutMode)) return [id];
      return [...prev, id].slice(-5);
    });
  };

  const handleAddCharacterToCanvas = async (charItem: CharacterLibraryItem) => {
    await loadImageCached(charItem.imageUrl);
    const offsetIdx = characterLayers.length;
    const newId = `char_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newLayer: CharacterLayer = {
      id: newId,
      name: charItem.name,
      imageUrl: charItem.imageUrl,
      x: Math.min(0.88, (isWidePreset ? 0.44 : 0.72) + offsetIdx * 0.06),
      y: 0.56,
      scale: 1.0,
      flipX: false,
      hidden: false
    };
    setCharacterLayers(prev => [...prev, newLayer]);
    setActiveLayerKey(newId);
  };

  const handleUploadNewCharacterPng = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingCharPng(true);
    try {
      const cleanLabel =
        window.prompt(
          'Name this Character PNG for the Library:',
          file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ')
        ) || 'Custom Character';

      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const path = `character-cutouts/char_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 6)}.${ext}`;

      let finalUrl = '';
      const { error: upErr } = await supabase.storage
        .from('assets')
        .upload(path, file, { upsert: true, contentType: file.type || 'image/png' });

      if (!upErr) {
        finalUrl = supabase.storage.from('assets').getPublicUrl(path).data?.publicUrl || '';
      }

      if (!finalUrl) {
        finalUrl = await new Promise<string>(resolve => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.readAsDataURL(file);
        });
      }

      const libItem: CharacterLibraryItem = {
        id: `custom_char_${Date.now()}`,
        name: cleanLabel.trim(),
        seriesTitle: 'Uploaded PNG',
        imageUrl: finalUrl,
        isCustom: true
      };

      setCustomCharLibrary(prev => {
        const next = [libItem, ...prev];
        try {
          localStorage.setItem(LOCAL_CHAR_PNG_STORAGE_KEY, JSON.stringify(next.slice(0, 80)));
        } catch {
          // ignore
        }
        return next;
      });

      if (finalUrl.startsWith('http')) {
        await supabase.from('character_png_library').insert([
          { name: libItem.name, series_title: 'Custom Upload', image_url: finalUrl }
        ]);
      }

      await handleAddCharacterToCanvas(libItem);
      flashNotice(`Added "${libItem.name}" to Character PNG Library!`);
    } finally {
      setUploadingCharPng(false);
    }
  };

  const handleAddSignatureLayer = async () => {
    const found = masterSignatures.find(s => s.creator_name === selectedSigCreator);
    if (!found) return;
    await loadImageCached(found.signature_url);
    const newId = `sig_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const newSig: SignatureLayer = {
      id: newId,
      creatorName: found.creator_name,
      signatureUrl: found.signature_url,
      x: isWidePreset ? 0.78 : 0.75,
      y: isWidePreset ? 0.84 : 0.8,
      scale: 1.0,
      colorMode: selectedTheme.isLightTheme ? 'black' : 'gold',
      hidden: false
    };
    setSignatureLayers(prev => [...prev, newSig]);
    setActiveLayerKey(newId);
  };

  const handleAddBrandLogo = async (label: string, imageUrl: string) => {
    await loadImageCached(imageUrl);
    const newId = 'logo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
    const nextLogo: BrandLogoLayer = {
      id: newId,
      label,
      imageUrl,
      x: isWidePreset ? 0.88 : 0.82,
      y: 0.14,
      scale: 1.0,
      shadowEnabled: true,
      glowEnabled: false,
      glowColor: '#ffffff',
      glowBlur: 18,
      hidden: false
    };
    setLogoLayers(prev => [...prev, nextLogo]);
    setActiveLayerKey(newId);
  };

  const handleUploadCustomLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async ev => {
      const dataUrl = String(ev.target?.result || '');
      if (!dataUrl) return;
      const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 22) || 'Custom Logo';
      await handleAddBrandLogo(cleanName, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleAddExtraCopyBlock = () => {
    const newId = `copy_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const nextBlock: ExtraCopyBlock = {
      id: newId,
      headline: 'LIMITED EDITION',
      subtext: 'WHILE SUPPLIES LAST',
      x: 0.5,
      y: Math.min(0.86, 0.26 + extraCopyBlocks.length * 0.12),
      scale: 0.85,
      hidden: false
    };
    setExtraCopyBlocks(prev => [...prev, nextBlock]);
    setActiveLayerKey(newId);
  };

  const getLayerLabel = (key: string): string => {
    if (key in BASE_LAYER_LABELS) return BASE_LAYER_LABELS[key as BaseLayerKey];
    const lg = logoLayers.find(l => l.id === key);
    if (lg) return 'Logo: ' + lg.label;
    const ch = characterLayers.find(c => c.id === key);
    if (ch) return `Character: ${ch.name}`;
    const sg = signatureLayers.find(s => s.id === key);
    if (sg) return `Signature: ${sg.creatorName}`;
    const cpIdx = extraCopyBlocks.findIndex(c => c.id === key);
    if (cpIdx !== -1) return `Copy Block #${cpIdx + 2}`;
    return 'Layer';
  };

  const getActiveLayerScale = (): number => {
    if (activeLayerKey in transforms) {
      return transforms[activeLayerKey as BaseLayerKey].scale;
    }
    const ch = characterLayers.find(c => c.id === activeLayerKey);
    if (ch) return ch.scale;
    const sg = signatureLayers.find(s => s.id === activeLayerKey);
    if (sg) return sg.scale;
    const lg = logoLayers.find(l => l.id === activeLayerKey);
    if (lg) return lg.scale;
    const cp = extraCopyBlocks.find(c => c.id === activeLayerKey);
    if (cp) return cp.scale;
    return 1;
  };

  const updateLayerScaleByKey = (key: string, nextScale: number) => {
    if (key in transforms) {
      setTransforms(prev => ({
        ...prev,
        [key]: { ...prev[key as BaseLayerKey], scale: nextScale }
      }));
      return;
    }
    setCharacterLayers(prev => prev.map(c => (c.id === key ? { ...c, scale: nextScale } : c)));
    setSignatureLayers(prev => prev.map(s => (s.id === key ? { ...s, scale: nextScale } : s)));
    setLogoLayers(prev => prev.map(l => (l.id === key ? { ...l, scale: nextScale } : l)));
    setExtraCopyBlocks(prev => prev.map(b => (b.id === key ? { ...b, scale: nextScale } : b)));
  };

  const updateLayerPositionByKey = (key: string, nx: number, ny: number) => {
    const cx = Math.min(0.97, Math.max(0.03, nx));
    const cy = Math.min(0.97, Math.max(0.03, ny));
    if (key in transforms) {
      setTransforms(prev => ({
        ...prev,
        [key]: { ...prev[key as BaseLayerKey], x: cx, y: cy }
      }));
      return;
    }
    setCharacterLayers(prev => prev.map(c => (c.id === key ? { ...c, x: cx, y: cy } : c)));
    setSignatureLayers(prev => prev.map(s => (s.id === key ? { ...s, x: cx, y: cy } : s)));
    setLogoLayers(prev => prev.map(l => (l.id === key ? { ...l, x: cx, y: cy } : l)));
    setExtraCopyBlocks(prev => prev.map(b => (b.id === key ? { ...b, x: cx, y: cy } : b)));
  };

  const resetAllLayers = () => {
    setTransforms(buildDefaultTransforms(selectedPreset, layoutMode));
    setHideArtGroup(false);
    setHideMainHeadline(false);
    setHideMainSubtext(false);
  };

  const handleSaveTemplate = () => {
    const cleanName =
      templateNameInput.trim() ||
      `${selectedPreset.name.split('(')[0].trim()} • ${layoutMode.replace(/_/g, ' ')}`;

    const newTpl = {
      id: `tpl_${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toISOString(),
      presetId: selectedPreset.id,
      layoutMode,
      themeId: selectedTheme.id,
      usePhotoOwnBg,
      merchFitMode,
      splitStagePanel,
      hideArtGroup,
      hideMainHeadline,
      hideMainSubtext,
      showFlameWatermark,
      flameOpacity,
      headlineWrapMode,
      promoText,
      subText,
      customHeadlineColor,
      customSubtextColor,
      textStrokeEnabled,
      textStrokeColor,
      textStrokeWidth,
      textShadowEnabled,
      textShadowColor,
      textShadowBlur,
      showCtaButton,
      ctaButtonText,
      ctaBgColor,
      ctaTextColor,
      artBlurBackdrop,
      splitStagePanel,
      showCtaButton,
      ctaButtonText,
      ctaBgColor,
      ctaTextColor,
      showPriceBadge,
      badgeValue,
      badgeSubLabel,
      transforms: JSON.parse(JSON.stringify(transforms)),
      characterLayers: JSON.parse(JSON.stringify(characterLayers)),
      signatureLayers: JSON.parse(JSON.stringify(signatureLayers)),
      logoLayers: JSON.parse(JSON.stringify(logoLayers)),
      extraCopyBlocks: JSON.parse(JSON.stringify(extraCopyBlocks))
    };

    const nextList = [newTpl, ...savedTemplates];
    setSavedTemplates(nextList);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    setTemplateNameInput('');
    flashNotice(`Saved template "${cleanName}"!`);
  };

  const handleLoadTemplate = async (tpl: any) => {
    if (tpl.seriesCoverUrl) {
      await loadImageCached(tpl.seriesCoverUrl);
      const items: UploadedArtwork[] = [
        {
          id: `series_hero_${tpl.seriesSlug || "main"}`,
          name: `${tpl.seriesSlug || "Series"} — Detail Hero Banner`,
          dataUrl: tpl.seriesCoverUrl,
          itemFormat: 'book_3d',
          hidden: false
        }
      ];
      if (tpl.seriesCharUrl && tpl.seriesCharUrl !== tpl.seriesCoverUrl) {
        await loadImageCached(tpl.seriesCharUrl);
        items.push({
          id: `series_char_full_${tpl.seriesSlug || "char"}`,
          name: `${tpl.seriesSlug || "Series"} — Full Uncropped Character Art`,
          dataUrl: tpl.seriesCharUrl,
          itemFormat: 'book_3d',
          hidden: false
        });
      }
      setUploadedArt(items);
      setSelectedIds([items[0].id]);
    }
    if (Array.isArray(tpl.logoLayers)) {
      for (const lg of tpl.logoLayers) {
        if (lg?.imageUrl) await loadImageCached(lg.imageUrl);
      }
    }
    const foundPreset = PRESETS.find(p => p.id === tpl.presetId) || PRESETS[0];
    const foundTheme = THEME_PALETTES.find(t => t.id === tpl.themeId) || THEME_PALETTES[0];
    setSelectedPreset(foundPreset);
    setPresetTab(foundPreset.group);
    setLibraryCategory(foundPreset.defaultLibraryCategory);
    setLayoutMode(tpl.layoutMode || 'book_1');
    setSelectedTheme(foundTheme);
    setUsePhotoOwnBg(Boolean(tpl.usePhotoOwnBg));
    setMerchFitMode(tpl.merchFitMode || 'contain');
    setSplitStagePanel(Boolean(tpl.splitStagePanel));
    setHideArtGroup(Boolean(tpl.hideArtGroup));
    setHideMainHeadline(Boolean(tpl.hideMainHeadline));
    setHideMainSubtext(Boolean(tpl.hideMainSubtext));
    setShowFlameWatermark(tpl.showFlameWatermark !== false);
    setFlameOpacity(tpl.flameOpacity ?? 0.13);
    setHeadlineWrapMode(tpl.headlineWrapMode || 'auto');
    setPromoText(tpl.promoText ?? '');
    setSubText(tpl.subText ?? '');
    setCustomHeadlineColor(tpl.customHeadlineColor ?? '');
    setCustomSubtextColor(tpl.customSubtextColor ?? '');
    setTextStrokeEnabled(Boolean(tpl.textStrokeEnabled));
    setTextStrokeColor(tpl.textStrokeColor || '#000000');
    setTextStrokeWidth(Number(tpl.textStrokeWidth ?? 6));
    setTextShadowEnabled(tpl.textShadowEnabled !== false);
    setTextShadowColor(tpl.textShadowColor || '#000000');
    setTextShadowBlur(Number(tpl.textShadowBlur ?? 16));
    setShowCtaButton(Boolean(tpl.showCtaButton));
    setCtaButtonText(tpl.ctaButtonText ?? 'READ CHAPTER  →');
    setCtaBgColor(tpl.ctaBgColor || '#fe9a00');
    setCtaTextColor(tpl.ctaTextColor || '#000000');
    setShowPriceBadge(Boolean(tpl.showPriceBadge));
    setBadgeValue(tpl.badgeValue ?? '');
    setBadgeSubLabel(tpl.badgeSubLabel ?? '');
    if (tpl.transforms) {
      const defT = buildDefaultTransforms(foundPreset, tpl.layoutMode || "book_1");
      setTransforms({ ...defT, ...JSON.parse(JSON.stringify(tpl.transforms)) });
    }
    setCharacterLayers(Array.isArray(tpl.characterLayers) ? tpl.characterLayers : []);
    setSignatureLayers(Array.isArray(tpl.signatureLayers) ? tpl.signatureLayers : []);
    setLogoLayers(Array.isArray(tpl.logoLayers) ? tpl.logoLayers : []);
    setExtraCopyBlocks(Array.isArray(tpl.extraCopyBlocks) ? tpl.extraCopyBlocks : []);
    flashNotice(`Loaded "${tpl.name}"!`);
  };

  const handleLoadSeriesHeroIntoCanvas = async (slug: string, device: "pc" | "mob", forceFactoryReset = false) => {
    const s = (seriesList || []).find((x: any) => x.slug === slug);
    if (!s || !(s.cover_url || s.character_url)) {
      return alert("Selected series does not have a hero/cover image uploaded yet.");
    }
    const slugKey = String(slug).toLowerCase();
    const targetPresetId = device === "pc" ? "app_hero_desktop_3_1" : "app_hero_mobile_2_3";
    const foundPreset = PRESETS.find(p => p.id === targetPresetId) || PRESETS[0];

    // Save current series slot before switching
    if (activeEditingSeriesSlug) {
      const prevKey = activeEditingSeriesSlug.toLowerCase();
      const prevSlot = selectedPreset.id === "app_hero_mobile_2_3" ? "mob" : "pc";
      if (!allSeriesWorkspacesRef.current[prevKey]) allSeriesWorkspacesRef.current[prevKey] = {};
      allSeriesWorkspacesRef.current[prevKey][prevSlot] = snapshotCurrentWorkspace();
    }

    const cloudEntry = seriesHeroRegistry[slugKey];
    const savedSlot =
      !forceFactoryReset &&
      (allSeriesWorkspacesRef.current[slugKey]?.[device] ||
        (device === "pc" ? cloudEntry?.desktopLayout : cloudEntry?.mobileLayout));

    loadedSeriesSlugRef.current = slug;
    setHeroBuilderSlug(slug);
    setActiveEditingSeriesSlug(slug);
    setSelectedPreset(foundPreset);
    setPresetTab(foundPreset.group);
    setLibraryCategory(foundPreset.defaultLibraryCategory);

    if (savedSlot) {
      // Ensure series cover/character art exists if savedSlot came from an older snapshot without uploadedArt
      if (!Array.isArray(savedSlot.uploadedArt) || savedSlot.uploadedArt.length === 0) {
        const [pcDef, mobDef] = buildEditableDesignerTemplatesForSeries(s, seriesList);
        await handleLoadTemplate(device === "pc" ? pcDef : mobDef);
      }
      await applyWorkspaceSnapshot(savedSlot);
      perPresetWorkspaceRef.current = {
        ...(allSeriesWorkspacesRef.current[slugKey]?.pc ? { app_hero_desktop_3_1: allSeriesWorkspacesRef.current[slugKey].pc } : {}),
        ...(allSeriesWorkspacesRef.current[slugKey]?.mob ? { app_hero_mobile_2_3: allSeriesWorkspacesRef.current[slugKey].mob } : {})
      };
      setLibraryAssetTitle(`${s.title} — ${device === "pc" ? "PC Hero (3:1)" : "Mobile Hero (2:3)"}`);
      flashNotice(`Loaded your saved ${device.toUpperCase()} design for "${s.title}"!`);
      return;
    }

    const [pcTpl, mobTpl] = buildEditableDesignerTemplatesForSeries(s, seriesList);
    if (!allSeriesWorkspacesRef.current[slugKey]) allSeriesWorkspacesRef.current[slugKey] = {};
    if (forceFactoryReset) {
      allSeriesWorkspacesRef.current[slugKey][device] = device === "pc" ? pcTpl : mobTpl;
    } else {
      if (!allSeriesWorkspacesRef.current[slugKey].pc) allSeriesWorkspacesRef.current[slugKey].pc = pcTpl;
      if (!allSeriesWorkspacesRef.current[slugKey].mob) allSeriesWorkspacesRef.current[slugKey].mob = mobTpl;
    }
    perPresetWorkspaceRef.current = {
      app_hero_desktop_3_1: allSeriesWorkspacesRef.current[slugKey].pc,
      app_hero_mobile_2_3: allSeriesWorkspacesRef.current[slugKey].mob
    };
    await handleLoadTemplate(device === "pc" ? pcTpl : mobTpl);
    setLibraryAssetTitle(`${s.title} — ${device === "pc" ? "PC Hero (3:1)" : "Mobile Hero (2:3)"}`);
  };

  const handleBatchGenerateAllSeriesHeroes = async (alsoSyncHomeSlides: boolean, forceRebuildAll = false) => {
    const latestReg = await fetchSeriesHeroRegistry();
    setSeriesHeroRegistry(latestReg);
    const allVisible = (seriesList || []).filter(
      (s: any) => !s.is_hidden && Boolean(s.cover_url || s.character_url)
    );
    const eligible = forceRebuildAll ? allVisible : allVisible.filter((s: any) => {
      const ex = latestReg[String(s.slug || "").toLowerCase()];
      if (!ex) return true;
      const isCustom = Boolean(
        ex.isCustomEdited ||
          String(ex.desktopUrl || "").includes("series_custom_") ||
          String(ex.mobileUrl || "").includes("series_custom_")
      );
      return !isCustom && (!ex.desktopUrl || !ex.mobileUrl);
    });
    const protectedCount = allVisible.length - eligible.length;
    if (eligible.length === 0) {
      return alert(
        `All ${allVisible.length} visible series already have synced/custom Hero Banners in the Cloud Registry! Use "💾 Save Edited PC/Mobile Canvas to Sync" to update individual series.`
      );
    }
    const confirmMsg = alsoSyncHomeSlides
      ? `${forceRebuildAll ? `Force-rebuild ALL ${eligible.length} visible series into the standardized Option A Angled Manga Split layout (overwriting older drafts)?` : `Build PC & Mobile Hero Banners for ${eligible.length} unbuilt/missing series (${protectedCount} existing/custom series safely protected from overwrite)?`}`
      : `Generate editable templates + save PC & Mobile Hero Banners to the Graphic Library for all ${eligible.length} visible series?`;
    if (!window.confirm(confirmMsg)) return;

    setBatchHeroProgress(`Preparing 0 / ${eligible.length} series...`);
    try {
      const generatedTemplates: any[] = [];
      const generatedPairs: { series: any; desktopUrl: string; mobileUrl: string; isOneshot: boolean }[] = [];

      for (let i = 0; i < eligible.length; i++) {
        const s = eligible[i];
        setBatchHeroProgress(`Designing ${i + 1} / ${eligible.length}: ${s.title}...`);
        const pairTpls = buildEditableDesignerTemplatesForSeries(s, eligible);
        generatedTemplates.push(...pairTpls);
        const uploaded = await generateAndSaveSeriesHeroPair(s, eligible);
        if (uploaded) {
          generatedPairs.push({ series: s, ...uploaded });
        }
      }

      // Merge editable templates (deduped by id) so Raymond can open & edit any series anytime!
      setSavedTemplates(prev => {
        const byId = new Map<string, any>();
        [...generatedTemplates, ...prev].forEach(t => byId.set(String(t.id), t));
        const merged = Array.from(byId.values());
        try {
          localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(merged.slice(0, 120)));
        } catch {}
        return merged;
      });

      if (alsoSyncHomeSlides && generatedPairs.length > 0) {
        const entriesToSave = generatedPairs.map(item => ({
          seriesSlug: item.series.slug,
          title: item.series.title || item.series.slug,
          desktopUrl: item.desktopUrl,
          mobileUrl: item.mobileUrl,
          mode: (item.isOneshot ? 'oneshot_release' : 'series_release_48h') as 'oneshot_release' | 'series_release_48h',
          enabled: true,
          isCustomEdited: forceRebuildAll ? false : undefined,
          desktopLayout: forceRebuildAll ? null : undefined,
          mobileLayout: forceRebuildAll ? null : undefined,
          updatedAt: new Date().toISOString()
        }));
        const updatedReg = await upsertSeriesHeroRegistryEntries(entriesToSave, { forceOverwriteAll: forceRebuildAll });
        setSeriesHeroRegistry(updatedReg);
        invalidateHomeHeroCache();
        window.dispatchEvent(new Event('seriesUpdated'));
      }

      // Also save custom canvas -> Series Auto-Sync handler helper

      flashNotice(
        `Generated ${generatedPairs.length} PC + Mobile Series Hero Sets & saved editable templates!`
      );
    } catch (err: any) {
      alert("Batch hero generation error: " + (err.message || "Try again."));
    } finally {
      setBatchHeroProgress(null);
    }
  };
  const handleSaveCurrentCanvasAsSeriesSync = async () => {
    const targetSlug = heroBuilderSlug || loadedSeriesSlugRef.current;
    if (!targetSlug) {
      return alert("Select a series in the Series Hero Studio dropdown at the bottom first.");
    }
    const targetSeries = (seriesList || []).find((s: any) => s.slug === targetSlug);
    if (!targetSeries) return;
    const isPcCanvas = selectedPreset.width >= selectedPreset.height;
    setSavingCanvasToSeriesSync(true);
    try {
      await renderCanvas({ cleanExport: true });
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Canvas not ready");
      const blob: Blob | null = await new Promise(resolve =>
        canvas.toBlob(b => resolve(b), 'image/webp', 0.92)
      );
      if (!blob) throw new Error("Could not encode WebP");
      const slugClean = String(targetSeries.slug).replace(/[^a-z0-9-_]/gi, "").toLowerCase();
      const slotTag = isPcCanvas ? "pc" : "mobile";
      const filePath = `hero-banners/series_custom_${slugClean}_${slotTag}_${Date.now()}.webp`;
      const { error: upErr } = await supabase.storage.from("assets").upload(filePath, blob, {
        upsert: true,
        contentType: 'image/webp',
        cacheControl: '31536000'
      });
      if (upErr) throw upErr;
      const publicUrl = supabase.storage.from("assets").getPublicUrl(filePath).data?.publicUrl || "";
      const existing = seriesHeroRegistry[String(targetSeries.slug).toLowerCase()];
      const isOneshot = targetSeries.home_section === "Completed Runs";
      const updatedReg = await upsertSeriesHeroRegistryEntries([
        {
          seriesSlug: targetSeries.slug,
          title: targetSeries.title,
          desktopUrl: isPcCanvas ? publicUrl : (existing?.desktopUrl || publicUrl),
          mobileUrl: !isPcCanvas ? publicUrl : (existing?.mobileUrl || publicUrl),
          mode: isOneshot ? 'oneshot_release' : 'series_release_48h',
          enabled: true,
          isCustomEdited: true,
          desktopLayout: isPcCanvas ? snapshotCurrentWorkspace() : (allSeriesWorkspacesRef.current[String(targetSeries.slug).toLowerCase()]?.pc || existing?.desktopLayout),
          mobileLayout: !isPcCanvas ? snapshotCurrentWorkspace() : (allSeriesWorkspacesRef.current[String(targetSeries.slug).toLowerCase()]?.mob || existing?.mobileLayout),
          updatedAt: new Date().toISOString()
        }
      ]);
      setSeriesHeroRegistry(updatedReg);
      invalidateHomeHeroCache();
      window.dispatchEvent(new Event('seriesUpdated'));
      flashNotice(
        `Saved custom ${isPcCanvas ? "PC (3:1)" : "Mobile (2:3)"} Hero Banner to "${targetSeries.title}" Auto-Sync!`
      );
    } catch (err: any) {
      alert("Failed to save custom series hero: " + (err.message || "Try again."));
    } finally {
      await renderCanvas();
      setSavingCanvasToSeriesSync(false);
    }
  };
  const handleDeleteTemplate = (id: string) => {
    const nextList = savedTemplates.filter(t => t.id !== id);
    setSavedTemplates(nextList);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
  };

  const renderCanvas = useCallback(
    async (opts?: { overrideArtList?: UploadedArtwork[]; cleanExport?: boolean }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = selectedPreset.width;
      const H = selectedPreset.height;

      const rawPool = opts?.overrideArtList
        ? opts.overrideArtList
        : selectedIds
            .map(id => uploadedArt.find(a => a.id === id))
            .filter((a): a is UploadedArtwork => Boolean(a && !a.hidden));

      const visibleFallback =
        rawPool.length > 0 ? rawPool : uploadedArt.filter(a => !a.hidden).slice(0, 5);

      const loadedSlotItems = (
        await Promise.all(
          visibleFallback.map(async item => {
            const img = await loadImageCached(item.dataUrl);
            return img ? { img, format: item.itemFormat || 'book_3d' } : null;
          })
        )
      ).filter((x): x is { img: HTMLImageElement; format: MockupItemFormat } => Boolean(x));

      const visibleChars = characterLayers.filter(c => !c.hidden);
      const loadedChars = await Promise.all(
        visibleChars.map(async c => ({
          layer: c,
          img: await loadImageCached(c.imageUrl)
        }))
      );

      const visibleSigs = signatureLayers.filter(s => !s.hidden);
      const loadedSigs = await Promise.all(
        visibleSigs.map(async s => ({
          layer: s,
          img: await loadImageCached(s.signatureUrl)
        }))
      );

      const visibleLogos = logoLayers.filter(l => !l.hidden);
      const loadedLogos = await Promise.all(
        visibleLogos.map(async l => ({
          layer: l,
          img: await loadImageCached(l.imageUrl)
        }))
      );

      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;
      ctx.clearRect(0, 0, W, H);

      const nextBoxes: Record<string, LayerBoundingBox> = {};
      const isCleanPhotoBg =
        layoutMode === 'complete_merch' && usePhotoOwnBg && loadedSlotItems.length > 0;

      if (isCleanPhotoBg) {
        if (merchFitMode === "cover" && artBlurBackdrop) {
          ctx.fillStyle = "#09090b";
          ctx.fillRect(0, 0, W, H);
          const bgImg = loadedSlotItems[0].img;
          const bwNat = Math.max(1, bgImg.naturalWidth || W);
          const bhNat = Math.max(1, bgImg.naturalHeight || H);
          const bScale = Math.max(W / bwNat, H / bhNat) * 1.12;
          ctx.save();
          ctx.filter = "blur(26px) brightness(0.42)";
          ctx.drawImage(bgImg, (W - bwNat * bScale) / 2, (H - bhNat * bScale) / 2, bwNat * bScale, bhNat * bScale);
          ctx.restore();
        } else {
          ctx.fillStyle = sampleCornerColor(loadedSlotItems[0].img);
          ctx.fillRect(0, 0, W, H);
        }
      } else {
        const grad = ctx.createRadialGradient(
          W * 0.5,
          H * 0.46,
          Math.min(W, H) * 0.08,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.78
        );
        grad.addColorStop(0, selectedTheme.inner);
        grad.addColorStop(1, selectedTheme.outer);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = selectedTheme.isLightTheme
          ? 'rgba(24, 24, 27, 0.045)'
          : 'rgba(0, 0, 0, 0.08)';
        const step = Math.max(16, Math.round(Math.min(W, H) * 0.02));
        for (let x = step / 2; x < W; x += step) {
          for (let y = step / 2; y < H; y += step) {
            const dx = Math.abs(x - W / 2) / (W / 2);
            const dy = Math.abs(y - H / 2) / (H / 2);
            const edgeFactor = Math.max(0, (dx * dx + dy * dy - 0.25) * 0.9);
            if (edgeFactor > 0.05) {
              ctx.beginPath();
              ctx.arc(x, y, Math.min(step * 0.26, edgeFactor * step * 0.34), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      if (showFlameWatermark && cachedFlameSilhouetteCanvas && !isCleanPhotoBg) {
        const fTrans = transforms.flame;
        const fw = cachedFlameSilhouetteCanvas.width;
        const fh = cachedFlameSilhouetteCanvas.height;
        const targetH = Math.min(H * 0.75, W * 0.52) * fTrans.scale;
        const targetW = targetH * (fw / Math.max(1, fh));
        const fcx = fTrans.x * W;
        const fcy = fTrans.y * H;

        ctx.save();
        ctx.globalAlpha = selectedTheme.isLightTheme ? flameOpacity * 0.65 : flameOpacity;
        ctx.drawImage(
          cachedFlameSilhouetteCanvas,
          fcx - targetW / 2,
          fcy - targetH / 2,
          targetW,
          targetH
        );
        ctx.restore();

        nextBoxes.flame = {
          x: fcx - targetW / 2,
          y: fcy - targetH / 2,
          w: targetW,
          h: targetH,
          cx: fcx,
          cy: fcy
        };
      }

      if (!hideArtGroup) {
        const artT = transforms.art;
        const artCx = artT.x * W;
        const artCy = artT.y * H;
        const stageH = (isWidePreset ? H * 0.82 : H * 0.68) * artT.scale;
        const stageW = (isWidePreset ? W * 0.44 : W * 0.82) * artT.scale;

        if (loadedSlotItems.length === 0) {
          if (!opts?.cleanExport && characterLayers.length === 0) {
            const ph = Math.min(H * 0.64, stageH * 0.85);
            const pw = ph * 0.68;
            ctx.save();
            ctx.strokeStyle =
              isCleanPhotoBg || selectedTheme.isLightTheme
                ? 'rgba(0,0,0,0.28)'
                : 'rgba(255,255,255,0.45)';
            ctx.setLineDash([12, 10]);
            ctx.lineWidth = 3;
            ctx.strokeRect(artCx - pw / 2, artCy - ph / 2, pw, ph);
            ctx.fillStyle =
              isCleanPhotoBg || selectedTheme.isLightTheme
                ? '#18181b'
                : 'rgba(255,255,255,0.88)';
            ctx.font = `800 ${Math.round(Math.min(W, H) * 0.023)}px "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('DROP COVERS / PRINTS', artCx, artCy);
            ctx.restore();

            nextBoxes.art = {
              x: artCx - pw / 2,
              y: artCy - ph / 2,
              w: pw,
              h: ph,
              cx: artCx,
              cy: artCy
            };
          }
        } else if (layoutMode === 'complete_merch') {
          const img = loadedSlotItems[0].img;
          if (isCleanPhotoBg && merchFitMode === 'cover') {
            const natW = Math.max(1, img.naturalWidth || W);
            const natH = Math.max(1, img.naturalHeight || H);
            const targetBoxW = splitStagePanel && isWidePreset ? W * 0.64 : W;
            const targetBoxH = splitStagePanel && !isWidePreset ? H * 0.635 : H;
            const baseCoverScale = Math.max(targetBoxW / natW, targetBoxH / natH);
            const dw = natW * baseCoverScale * artT.scale;
            const dh = natH * baseCoverScale * artT.scale;
            ctx.save();
            ctx.drawImage(img, artCx - dw / 2, artCy - dh / 2, dw, dh);
            ctx.restore();
            nextBoxes.art = { x: artCx - dw / 2, y: artCy - dh / 2, w: dw, h: dh, cx: artCx, cy: artCy };
          } else {
            const maxW = (isCleanPhotoBg ? W * 0.9 : stageW) * 1.05;
            const maxH = (isCleanPhotoBg ? H * 0.9 : stageH) * 1.05;
            const sc = Math.min(
              maxW / Math.max(1, img.naturalWidth),
              maxH / Math.max(1, img.naturalHeight)
            );
            const dw = img.naturalWidth * sc;
            const dh = img.naturalHeight * sc;
            ctx.save();
            if (!isCleanPhotoBg) {
              ctx.shadowColor = 'rgba(0,0,0,0.45)';
              ctx.shadowBlur = 28;
              ctx.shadowOffsetY = 14;
            }
            ctx.drawImage(img, artCx - dw / 2, artCy - dh / 2, dw, dh);
            ctx.restore();
            nextBoxes.art = { x: artCx - dw / 2, y: artCy - dh / 2, w: dw, h: dh, cx: artCx, cy: artCy };
          }
        } else if (layoutMode === 'gift_cards') {
          const cardW = Math.min(stageW * 0.85, stageH * 1.15);
          const cardH = cardW / 1.586;
          if (loadedSlotItems.length >= 2) {
            drawTiltedGiftCard(
              ctx,
              loadedSlotItems[1].img,
              artCx - cardW * 0.18,
              artCy + cardH * 0.14,
              cardW * 0.9,
              -0.13
            );
            drawTiltedGiftCard(
              ctx,
              loadedSlotItems[0].img,
              artCx + cardW * 0.18,
              artCy - cardH * 0.12,
              cardW * 0.96,
              0.14
            );
            nextBoxes.art = {
              x: artCx - cardW * 0.72,
              y: artCy - cardH * 0.72,
              w: cardW * 1.44,
              h: cardH * 1.44,
              cx: artCx,
              cy: artCy
            };
          } else {
            drawTiltedGiftCard(ctx, loadedSlotItems[0].img, artCx, artCy, cardW * 1.05, -0.07);
            nextBoxes.art = {
              x: artCx - cardW * 0.56,
              y: artCy - cardH * 0.6,
              w: cardW * 1.12,
              h: cardH * 1.2,
              cx: artCx,
              cy: artCy
            };
          }
        } else {
          const slotCount = getTargetSlotCountForMode(layoutMode, loadedSlotItems.length);
          const expandedSlots = Array.from({ length: slotCount }, (_, idx) => {
            const base = loadedSlotItems[idx % loadedSlotItems.length];
            let fmt: MockupItemFormat = base.format;
            if (layoutMode.startsWith('book_')) fmt = 'book_3d';
            else if (layoutMode.startsWith('print_85x11_')) fmt = 'print_85x11';
            else if (layoutMode.startsWith('print_12x18_')) fmt = 'print_12x18';
            else if (layoutMode === 'mix_prints' && fmt === 'book_3d') {
              fmt = idx % 2 === 0 ? 'print_12x18' : 'print_85x11';
            }
            return { img: base.img, format: fmt };
          });

          nextBoxes.art = drawMultiItemSpread(
            ctx,
            expandedSlots,
            artCx,
            artCy,
            stageW,
            stageH,
            isWidePreset,
            W,
            artT.scale
          );
        }
      }

      if (splitStagePanel) {
        if (isWidePreset) {
          const cutTopX = Math.round(W * 0.398);
          const cutBotX = Math.round(W * 0.362);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(cutTopX + 16, 0);
          ctx.lineTo(cutBotX + 16, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fillStyle = "rgba(0,0,0,0.52)";
          ctx.filter = "blur(12px)";
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(cutTopX, 0);
          ctx.lineTo(cutBotX, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          const pGrad = ctx.createLinearGradient(0, 0, cutTopX, H);
          pGrad.addColorStop(0, "#09090b");
          pGrad.addColorStop(0.7, "#0e0e12");
          pGrad.addColorStop(1, "#16161d");
          ctx.fillStyle = pGrad;
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.shadowColor = "rgba(254, 154, 0, 0.75)";
          ctx.shadowBlur = 18;
          ctx.strokeStyle = "#fe9a00";
          ctx.lineWidth = Math.max(4, Math.round(W * 0.0033));
          ctx.beginPath();
          ctx.moveTo(cutTopX, -4);
          ctx.lineTo(cutBotX, H + 4);
          ctx.stroke();
          ctx.restore();
        } else {
          const cutLeftY = Math.round(H * 0.635);
          const cutRightY = Math.round(H * 0.610);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, cutLeftY - 14);
          ctx.lineTo(W, cutRightY - 14);
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fillStyle = "rgba(0,0,0,0.62)";
          ctx.filter = "blur(14px)";
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, cutLeftY);
          ctx.lineTo(W, cutRightY);
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          const mGrad = ctx.createLinearGradient(0, cutRightY, 0, H);
          mGrad.addColorStop(0, "#0c0c10");
          mGrad.addColorStop(0.4, "#09090b");
          mGrad.addColorStop(1, "#050507");
          ctx.fillStyle = mGrad;
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.shadowColor = "rgba(254, 154, 0, 0.8)";
          ctx.shadowBlur = 18;
          ctx.strokeStyle = "#fe9a00";
          ctx.lineWidth = Math.max(4, Math.round(W * 0.0066));
          ctx.beginPath();
          ctx.moveTo(-4, cutLeftY);
          ctx.lineTo(W + 4, cutRightY);
          ctx.stroke();
          ctx.restore();
        }
      }
            loadedChars.forEach(({ layer, img }) => {
        if (!img) return;
        const baseH = H * 0.78 * layer.scale;
        const ratio = Math.max(0.2, (img.naturalWidth || 600) / Math.max(1, img.naturalHeight || 900));
        const cw = baseH * ratio;
        const ch = baseH;
        const cx = layer.x * W;
        const cy = layer.y * H;

        ctx.save();
        ctx.translate(cx, cy);
        if (layer.flipX) ctx.scale(-1, 1);
        ctx.shadowColor = 'rgba(0,0,0,0.52)';
        ctx.shadowBlur = Math.round(H * 0.032);
        ctx.shadowOffsetY = Math.round(H * 0.014);
        ctx.drawImage(img, -cw / 2, -ch / 2, cw, ch);
        ctx.restore();

        nextBoxes[layer.id] = {
          x: cx - cw / 2,
          y: cy - ch / 2,
          w: cw,
          h: ch,
          cx,
          cy
        };
      });

      const useDarkText = Boolean(selectedTheme.isLightTheme) && !isCleanPhotoBg;
      const resolvedHeadlineFill = customHeadlineColor || (isCleanPhotoBg ? "#ffffff" : useDarkText ? "#09090b" : selectedTheme.headlineColor);
      const resolvedSubtextFill = customSubtextColor || (isCleanPhotoBg ? "#fe9a00" : selectedTheme.subColor);

      const drawStyledCopyLine = (textStr: string, xPos: number, yPos: number, fillHex: string, strokeScale = 1) => {
        if (textStrokeEnabled && textStrokeWidth > 0) {
          ctx.save();
          ctx.lineJoin = "round";
          ctx.miterLimit = 2;
          ctx.strokeStyle = textStrokeColor || "#000000";
          ctx.lineWidth = Math.max(2, Math.round(textStrokeWidth * strokeScale * (Math.min(W, H) / 600)));
          if (textShadowEnabled) {
            ctx.shadowColor = textShadowColor || "rgba(0,0,0,0.85)";
            ctx.shadowBlur = textShadowBlur;
            ctx.shadowOffsetY = Math.round(Math.max(2, textShadowBlur * 0.22));
          }
          ctx.strokeText(textStr, xPos, yPos);
          ctx.restore();
        }
        ctx.save();
        if (textShadowEnabled && !textStrokeEnabled) {
          ctx.shadowColor = textShadowColor || "rgba(0,0,0,0.85)";
          ctx.shadowBlur = textShadowBlur;
          ctx.shadowOffsetY = Math.round(Math.max(2, textShadowBlur * 0.22));
        }
        ctx.fillStyle = fillHex;
        ctx.fillText(textStr, xPos, yPos);
        ctx.restore();
      };

      if (!hideMainHeadline && promoText.trim()) {
        const hT = transforms.headline;
        const hcx = hT.x * W;
        const hcy = hT.y * H;
        const shouldStack =
          headlineWrapMode === 'two_line' ||
          (headlineWrapMode === 'auto' && isWidePreset && promoText.trim().split(/\s+/).length >= 3);

        const lines = shouldStack
          ? splitIntoBalancedLines(promoText)
          : [promoText.trim().toUpperCase()];

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const baseHSize = isWidePreset
          ? Math.round(H * (lines.length > 1 ? 0.105 : 0.11))
          : Math.round(Math.min(W * 0.058, H * 0.065));
        const fontSize = Math.max(14, Math.round(baseHSize * hT.scale));
        ctx.font = `italic 900 ${fontSize}px "Unbounded", Impact, sans-serif`;

        const lineHeight = fontSize * 1.14;
        const blockH = lines.length * lineHeight;
        let maxLineW = 80;
        lines.forEach((line, idx) => {
          const m = ctx.measureText(line).width;
          if (m > maxLineW) maxLineW = m;
          const ly = hcy - blockH / 2 + lineHeight / 2 + idx * lineHeight;
          drawStyledCopyLine(line, hcx, ly, resolvedHeadlineFill, 1.0);
        });
        ctx.restore();

        nextBoxes.headline = {
          x: hcx - maxLineW / 2 - 14,
          y: hcy - blockH / 2 - 10,
          w: maxLineW + 28,
          h: blockH + 20,
          cx: hcx,
          cy: hcy
        };
      }

      if (!hideMainSubtext && subText.trim()) {
        const sT = transforms.subtext;
        const scx = sT.x * W;
        const scy = sT.y * H;
        const cleanSub = subText.trim().toUpperCase();

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const baseSubSize = isWidePreset
          ? Math.round(H * 0.036)
          : Math.round(Math.min(W * 0.026, H * 0.03));
        const subSize = Math.max(11, Math.round(baseSubSize * sT.scale));
        ctx.font = `900 ${subSize}px "Plus Jakarta Sans", sans-serif`;
        drawStyledCopyLine(cleanSub, scx, scy, resolvedSubtextFill, 0.65);
        const subW = Math.max(60, ctx.measureText(cleanSub).width);
        ctx.restore();

        nextBoxes.subtext = {
          x: scx - subW / 2 - 12,
          y: scy - subSize * 0.85,
          w: subW + 24,
          h: subSize * 1.7,
          cx: scx,
          cy: scy
        };
      }

      extraCopyBlocks.forEach(block => {
        if (block.hidden || (!block.headline.trim() && !block.subtext.trim())) return;
        const bcx = block.x * W;
        const bcy = block.y * H;
        const hSize = Math.max(
          13,
          Math.round((isWidePreset ? H * 0.075 : Math.min(W * 0.046, H * 0.05)) * block.scale)
        );
        const sSize = Math.max(
          10,
          Math.round((isWidePreset ? H * 0.028 : Math.min(W * 0.022, H * 0.024)) * block.scale)
        );

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let maxW = 80;
        let totalH = 0;

        if (block.headline.trim() && block.subtext.trim()) {
          ctx.font = `italic 900 ${hSize}px "Unbounded", Impact, sans-serif`;
          const upH = block.headline.trim().toUpperCase();
          maxW = Math.max(maxW, ctx.measureText(upH).width);
          drawStyledCopyLine(upH, bcx, bcy - sSize * 0.7, resolvedHeadlineFill, 0.9);

          ctx.font = `900 ${sSize}px "Plus Jakarta Sans", sans-serif`;
          const upS = block.subtext.trim().toUpperCase();
          maxW = Math.max(maxW, ctx.measureText(upS).width);
          drawStyledCopyLine(upS, bcx, bcy + hSize * 0.62, resolvedSubtextFill, 0.6);
          totalH = hSize + sSize * 1.8;
        } else if (block.headline.trim()) {
          ctx.font = `italic 900 ${hSize}px "Unbounded", Impact, sans-serif`;
          const upH = block.headline.trim().toUpperCase();
          maxW = Math.max(maxW, ctx.measureText(upH).width);
          drawStyledCopyLine(upH, bcx, bcy, resolvedHeadlineFill, 0.9);
          totalH = hSize * 1.4;
        } else {
          ctx.font = `900 ${sSize}px "Plus Jakarta Sans", sans-serif`;
          const upS = block.subtext.trim().toUpperCase();
          maxW = Math.max(maxW, ctx.measureText(upS).width);
          drawStyledCopyLine(upS, bcx, bcy, resolvedSubtextFill, 0.6);
          totalH = sSize * 1.6;
        }
        ctx.restore();

        nextBoxes[block.id] = {
          x: bcx - maxW / 2 - 12,
          y: bcy - totalH / 2 - 8,
          w: maxW + 24,
          h: totalH + 16,
          cx: bcx,
          cy: bcy
        };
      });

      loadedSigs.forEach(({ layer, img }) => {
        if (!img) return;
        const sigW = Math.min(W * 0.26, H * 0.34) * layer.scale;
        const scx = layer.x * W;
        const scy = layer.y * H;
        const dim = drawTintedSignatureCanvas(ctx, img, scx, scy, sigW, layer.colorMode);
        nextBoxes[layer.id] = {
          x: scx - dim.w / 2 - 6,
          y: scy - dim.h / 2 - 6,
          w: dim.w + 12,
          h: dim.h + 12,
          cx: scx,
          cy: scy
        };
      });

      loadedLogos.forEach(({ layer, img }) => {
        if (!img) return;
        const natW = Math.max(1, img.naturalWidth || 400);
        const natH = Math.max(1, img.naturalHeight || 200);
        const baseW = Math.min(W * 0.34, H * 0.56) * layer.scale;
        const lw = Math.max(24, baseW);
        const lh = Math.max(16, lw * (natH / natW));
        const lcx = layer.x * W;
        const lcy = layer.y * H;
        const blurAmt = Math.max(4, Number(layer.glowBlur ?? 18)) * (Math.min(W, H) / 600);

        if (layer.glowEnabled) {
          ctx.save();
          ctx.shadowColor = layer.glowColor || "#ffffff";
          ctx.shadowBlur = blurAmt;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
          ctx.drawImage(img, lcx - lw / 2, lcy - lh / 2, lw, lh);
          ctx.drawImage(img, lcx - lw / 2, lcy - lh / 2, lw, lh);
          ctx.restore();
        }

        ctx.save();
        if (layer.shadowEnabled !== false) {
          ctx.shadowColor = "rgba(0,0,0,0.88)";
          ctx.shadowBlur = blurAmt * 0.9;
          ctx.shadowOffsetY = Math.round(Math.max(3, blurAmt * 0.25));
        }
        ctx.drawImage(img, lcx - lw / 2, lcy - lh / 2, lw, lh);
        ctx.restore();

        nextBoxes[layer.id] = {
          x: lcx - lw / 2 - 6,
          y: lcy - lh / 2 - 6,
          w: lw + 12,
          h: lh + 12,
          cx: lcx,
          cy: lcy
        };
      });

      if (showCtaButton && ctaButtonText.trim()) {
        const cT = transforms.cta || { x: 0.5, y: 0.9, scale: 1.0 };
        const ccx = cT.x * W;
        const ccy = cT.y * H;
        const cleanCta = ctaButtonText.trim().toUpperCase();
        const fontPx = Math.max(
          14,
          Math.round((isWidePreset ? H * 0.039 : Math.min(W * 0.03, H * 0.022)) * cT.scale)
        );
        ctx.save();
        ctx.font = `900 ${fontPx}px "Plus Jakarta Sans", sans-serif`;
        const textW = ctx.measureText(cleanCta).width;
        const btnW = Math.max(fontPx * 6.5, textW + fontPx * 2.6);
        const btnH = Math.round(fontPx * 2.55);
        const btnX = ccx - btnW / 2;
        const btnY = ccy - btnH / 2;
        const rad = Math.round(btnH * 0.32);

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
        ctx.shadowBlur = Math.round(btnH * 0.42);
        ctx.shadowOffsetY = Math.round(btnH * 0.12);
        drawRoundedRectPath(ctx, btnX, btnY, btnW, btnH, rad);
        ctx.fillStyle = ctaBgColor || "#fe9a00";
        ctx.fill();
        ctx.restore();

        drawRoundedRectPath(ctx, btnX, btnY, btnW, btnH, rad);
        ctx.lineWidth = Math.max(2, Math.round(btnH * 0.055));
        ctx.strokeStyle = "#000000";
        ctx.stroke();

        ctx.fillStyle = ctaTextColor || "#000000";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cleanCta, ccx, ccy + 1);
        ctx.restore();

        nextBoxes.cta = {
          x: btnX,
          y: btnY,
          w: btnW,
          h: btnH,
          cx: ccx,
          cy: ccy
        };
      }
            if (showPriceBadge && badgeValue.trim()) {
        const bT = transforms.badge;
        const baseRadius = Math.round(
          Math.min(W, H) * (isWidePreset ? 0.148 : 0.112) * bT.scale
        );
        const bx = bT.x * W;
        const by = bT.y * H;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = selectedTheme.accent;
        ctx.beginPath();
        ctx.arc(bx, by, baseRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const borderWidth = Math.max(4, Math.round(baseRadius * 0.065));
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = borderWidth;
        ctx.beginPath();
        ctx.arc(bx, by, baseRadius - borderWidth / 2, 0, Math.PI * 2);
        ctx.stroke();

        const innerDiameter = (baseRadius - borderWidth) * 2;
        const maxSafeTextWidth = innerDiameter * 0.72;
        const hasSub = Boolean(badgeSubLabel.trim());

        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let valFontSize = Math.round(baseRadius * (hasSub ? 0.48 : 0.56));
        ctx.font = `italic 900 ${valFontSize}px "Unbounded", Impact, sans-serif`;
        while (ctx.measureText(badgeValue.trim()).width > maxSafeTextWidth && valFontSize > 10) {
          valFontSize -= 1;
          ctx.font = `italic 900 ${valFontSize}px "Unbounded", Impact, sans-serif`;
        }
        ctx.fillText(badgeValue.trim(), bx, hasSub ? by - baseRadius * 0.13 : by + 2);

        if (hasSub) {
          let subBadgeSize = Math.round(baseRadius * 0.19);
          ctx.font = `800 ${subBadgeSize}px "Plus Jakarta Sans", sans-serif`;
          while (
            ctx.measureText(badgeSubLabel.trim().toUpperCase()).width > maxSafeTextWidth &&
            subBadgeSize > 8
          ) {
            subBadgeSize -= 1;
            ctx.font = `800 ${subBadgeSize}px "Plus Jakarta Sans", sans-serif`;
          }
          ctx.fillText(badgeSubLabel.trim().toUpperCase(), bx, by + baseRadius * 0.32);
        }
        ctx.restore();

        nextBoxes.badge = {
          x: bx - baseRadius,
          y: by - baseRadius,
          w: baseRadius * 2,
          h: baseRadius * 2,
          cx: bx,
          cy: by
        };
      }

      layerBoxesRef.current = nextBoxes;

      if (!opts?.cleanExport) {
        const targetKey = draggingKey || hoverKey;
        const box = targetKey ? nextBoxes[targetKey] : undefined;

        if (box && targetKey) {
          ctx.save();
          ctx.strokeStyle = '#fe9a00';
          ctx.lineWidth = Math.max(2, Math.round(Math.min(W, H) * 0.003));
          ctx.setLineDash([10, 8]);
          ctx.strokeRect(box.x, box.y, box.w, box.h);

          const tagText = getLayerLabel(targetKey);
          ctx.font = `800 ${Math.max(12, Math.round(Math.min(W, H) * 0.016))}px "Plus Jakarta Sans", sans-serif`;
          const tw = ctx.measureText(tagText).width + 16;
          const th = Math.max(22, Math.round(Math.min(W, H) * 0.028));
          const tx = Math.max(6, Math.min(W - tw - 6, box.x));
          const ty = box.y > th + 8 ? box.y - th - 4 : box.y + 4;

          ctx.setLineDash([]);
          ctx.fillStyle = '#fe9a00';
          drawRoundedRectPath(ctx, tx, ty, tw, th, 6);
          ctx.fill();
          ctx.fillStyle = '#000000';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, tx + 8, ty + th / 2);
          ctx.restore();
        }
      }
    },
    [
      selectedPreset,
      isWidePreset,
      selectedTheme,
      layoutMode,
      usePhotoOwnBg,
      merchFitMode,
      hideArtGroup,
      hideMainHeadline,
      hideMainSubtext,
      showFlameWatermark,
      flameOpacity,
      headlineWrapMode,
      promoText,
      subText,
      customHeadlineColor,
      customSubtextColor,
      textStrokeEnabled,
      textStrokeColor,
      textStrokeWidth,
      textShadowEnabled,
      textShadowColor,
      textShadowBlur,
      showPriceBadge,
      badgeValue,
      badgeSubLabel,
      transforms,
      characterLayers,
      signatureLayers,
      logoLayers,
      extraCopyBlocks,
      draggingKey,
      hoverKey,
      uploadedArt,
      selectedIds,
      flameReadyTick
    ]
  );

  useEffect(() => {
    if (!activeEditingSeriesSlug) return;
    const isPcHero = selectedPreset.id === "app_hero_desktop_3_1";
    const isMobHero = selectedPreset.id === "app_hero_mobile_2_3";
    if (!isPcHero && !isMobHero) return;
    const slugKey = activeEditingSeriesSlug.toLowerCase();
    const slot = isPcHero ? "pc" : "mob";
    const snap = snapshotCurrentWorkspace();
    perPresetWorkspaceRef.current[selectedPreset.id] = snap;
    if (!allSeriesWorkspacesRef.current[slugKey]) {
      allSeriesWorkspacesRef.current[slugKey] = {};
    }
    allSeriesWorkspacesRef.current[slugKey][slot] = snap;
    try {
      localStorage.setItem(
        SERIES_WORKSPACES_STORAGE_KEY,
        JSON.stringify(allSeriesWorkspacesRef.current)
      );
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeEditingSeriesSlug,
    selectedPreset.id,
    layoutMode,
    usePhotoOwnBg,
    merchFitMode,
    artBlurBackdrop,
    splitStagePanel,
    hideArtGroup,
    uploadedArt,
    selectedIds,
    transforms,
    logoLayers,
    characterLayers,
    signatureLayers,
    extraCopyBlocks,
    promoText,
    subText,
    headlineWrapMode,
    hideMainHeadline,
    hideMainSubtext,
    customHeadlineColor,
    customSubtextColor,
    textStrokeEnabled,
    textStrokeColor,
    textStrokeWidth,
    textShadowEnabled,
    textShadowColor,
    textShadowBlur,
    showCtaButton,
    ctaButtonText,
    ctaBgColor,
    ctaTextColor,
    showPriceBadge,
    badgeValue,
    badgeSubLabel
  ]);
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const hitTestLayerAt = (ptX: number, ptY: number): string | null => {
    const zOrder: string[] = [
      'cta',
      'badge',
      ...[...logoLayers].reverse().map(l => l.id),
      ...[...signatureLayers].reverse().map(s => s.id),
      ...[...extraCopyBlocks].reverse().map(b => b.id),
      'headline',
      'subtext',
      ...[...characterLayers].reverse().map(c => c.id),
      'art',
      'flame'
    ];
    for (const key of zOrder) {
      const b = layerBoxesRef.current[key];
      if (!b) continue;
      if (key === 'badge') {
        if (Math.hypot(ptX - b.cx, ptY - b.cy) <= b.w * 0.55) return 'badge';
      } else if (ptX >= b.x && ptX <= b.x + b.w && ptY >= b.y && ptY <= b.y + b.h) {
        return key;
      }
    }
    return null;
  };

  const clientToCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
      y: (clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = clientToCanvasCoords(e.clientX, e.clientY);
    const hit = hitTestLayerAt(pt.x, pt.y);
    if (!hit) return;
    const box = layerBoxesRef.current[hit];
    if (!box) return;

    e.preventDefault();
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
    dragOffsetRef.current = { dx: pt.x - box.cx, dy: pt.y - box.cy };
    setActiveLayerKey(hit);
    setDraggingKey(hit);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = clientToCanvasCoords(e.clientX, e.clientY);

    if (draggingKey) {
      e.preventDefault();
      const nx = (pt.x - dragOffsetRef.current.dx) / canvas.width;
      const ny = (pt.y - dragOffsetRef.current.dy) / canvas.height;
      updateLayerPositionByKey(draggingKey, nx, ny);
      return;
    }

    const hovered = hitTestLayerAt(pt.x, pt.y);
    if (hovered !== hoverKey) setHoverKey(hovered);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingKey) {
      try {
        (e.currentTarget as HTMLCanvasElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setDraggingKey(null);
    }
  };

  const exportCleanJpg = async (customName?: string, overrideArtList?: UploadedArtwork[]) => {
    await renderCanvas({ overrideArtList, cleanExport: true });
    const canvas = canvasRef.current;
    if (canvas) {
      const url = canvas.toDataURL('image/jpeg', 0.94);
      const link = document.createElement('a');
      const safeSlug = (customName || selectedPreset.id)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.download = `saturday-am-${safeSlug}-${selectedPreset.width}x${selectedPreset.height}.jpg`;
      link.href = url;
      link.click();
    }
    await renderCanvas();
  };

  const handleSaveToAppAssetLibrary = async () => {
    setSavingToLibrary(true);
    try {
      await renderCanvas({ cleanExport: true });
      const canvas = canvasRef.current;
      if (!canvas) throw new Error('Canvas not ready');

      const cleanTitle =
        libraryAssetTitle.trim() ||
        promoText.trim() ||
        `${selectedPreset.name.split('(')[0].trim()} (${new Date().toLocaleDateString()})`;

      const blob: Blob | null = await new Promise(resolve =>
        canvas.toBlob(b => resolve(b), 'image/webp', 0.92)
      );
      if (!blob) throw new Error('Could not encode image');

      const filePath = `graphic-library/${libraryCategory}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 6)}.webp`;

      let finalUrl = '';
      const { error: upErr } = await supabase.storage
        .from('assets')
        .upload(filePath, blob, {
          upsert: true,
          contentType: 'image/webp',
          cacheControl: '31536000'
        });

      if (!upErr) {
        finalUrl = supabase.storage.from('assets').getPublicUrl(filePath).data?.publicUrl || '';
      }
      if (!finalUrl) {
        finalUrl = canvas.toDataURL('image/jpeg', 0.9);
      }

      await saveGraphicAssetRecord({
        title: cleanTitle,
        category: libraryCategory,
        image_url: finalUrl,
        width: selectedPreset.width,
        height: selectedPreset.height,
        preset_id: selectedPreset.id
      });

      setLibraryAssetTitle('');
      const catLabel =
        GRAPHIC_ASSET_CATEGORIES.find(c => c.id === libraryCategory)?.label || libraryCategory;
      flashNotice(`Saved "${cleanTitle}" to Graphic Assets Library (${catLabel})!`);
    } catch (err: any) {
      alert('Could not save graphic to library: ' + (err.message || 'Try again.'));
    } finally {
      await renderCanvas();
      setSavingToLibrary(false);
    }
  };

  const handleBatchExportAllSingleShots = async () => {
    const visible = uploadedArt.filter(a => !a.hidden);
    if (visible.length === 0) return;
    setIsExportingBatch(true);
    try {
      for (const art of visible) {
        await exportCleanJpg(art.name, [art]);
        await new Promise(r => setTimeout(r, 240));
      }
    } finally {
      setIsExportingBatch(false);
    }
  };

  const activeScalePct = Math.round(getActiveLayerScale() * 100);
  const filteredPresets = PRESETS.filter(p => p.group === presetTab);

  return (
    <div className={isStandalonePortal ? 'min-h-screen bg-black/95 p-4 sm:p-8' : ''}>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-white space-y-6 shadow-xl animate-fade-in max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-[#fe9a00] text-[10px] font-black uppercase tracking-widest mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Saturday AM • Universal Graphic Studio
            </div>
            <h2 className="text-xl sm:text-2xl font-black uppercase italic tracking-wider text-white flex items-center gap-2.5">
              <Layout className="w-6 h-6 text-[#fe9a00]" />
              Banner &amp; Ad Designer
            </h2>
            <p className="text-xs text-zinc-400 font-bold mt-1">
              Build Home Banners, Contest Graphics, Prize Cards, Upsell Popups, Video Reward Ads &amp; Shopify Mockups — drag any layer and save straight to the App Graphic Library!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isStandalonePortal && onExitStandalone && (
              <button
                type="button"
                onClick={onExitStandalone}
                className="bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest px-4 py-2.5 rounded-xl text-[10px] flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to App
              </button>
            )}
            <button
              type="button"
              onClick={resetAllLayers}
              className="bg-black hover:border-[#fe9a00] border border-zinc-700 text-zinc-300 font-black uppercase tracking-widest px-3.5 py-2.5 rounded-xl text-[10px] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#fe9a00]" /> Reset Positions
            </button>
            <button
              type="button"
              onClick={() => renderCanvas()}
              className="bg-black hover:border-[#fe9a00] border border-zinc-700 text-zinc-200 font-black uppercase tracking-widest px-3.5 py-2.5 rounded-xl text-[10px] flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#fe9a00]" /> Refresh
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="bg-emerald-950/90 border border-emerald-500 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#fe9a00]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-white mr-1">
                Saved Templates:
              </span>
              <button
                type="button"
                onClick={() => setTemplateViewFilter('custom')}
                className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer border ${
                  templateViewFilter === 'custom'
                    ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
                }`}
              >
                Custom Layouts ({savedTemplates.filter(t => !String(t.id || '').startsWith('tpl_series_')).length})
              </button>
              <button
                type="button"
                onClick={() => setTemplateViewFilter('series')}
                className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer border ${
                  templateViewFilter === 'series'
                    ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
                }`}
              >
                Series Hero Templates ({savedTemplates.filter(t => String(t.id || '').startsWith('tpl_series_')).length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={templateNameInput}
                onChange={e => setTemplateNameInput(e.target.value)}
                placeholder="Template name (e.g. Monthly Contest Drop)..."
                className="w-full sm:w-64 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
              />
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" /> Save Layout
              </button>
            </div>
          </div>

          {savedTemplates.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1 max-h-36 overflow-y-auto custom-scrollbar pr-1">
              {savedTemplates
                .filter(tpl =>
                  templateViewFilter === 'series'
                    ? String(tpl.id || '').startsWith('tpl_series_')
                    : !String(tpl.id || '').startsWith('tpl_series_')
                )
                .map(tpl => (
                <div
                  key={tpl.id}
                  className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-[#fe9a00] rounded-xl px-3 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
  if (tpl.seriesSlug && (tpl.presetId === "app_hero_desktop_3_1" || tpl.presetId === "app_hero_mobile_2_3")) {
    handleLoadSeriesHeroIntoCanvas(tpl.seriesSlug, tpl.presetId === "app_hero_desktop_3_1" ? "pc" : "mob");
  } else {
    setActiveEditingSeriesSlug("");
    handleLoadTemplate(tpl);
  }
}}
                    className="text-[10px] font-black uppercase tracking-wider text-white hover:text-[#fe9a00] cursor-pointer"
                  >
                    {tpl.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTemplate(tpl.id)}
                    className="text-zinc-500 hover:text-red-400 cursor-pointer ml-1"
                    title="Delete template"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-black border border-[#fe9a00]/50 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                  1. Books, Art Prints &amp; Merch Artwork
                </span>
                <button
                  type="button"
                  onClick={() => setHideArtGroup(prev => !prev)}
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 border cursor-pointer ${
                    hideArtGroup
                      ? 'bg-zinc-900 text-zinc-500 border-zinc-800'
                      : 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {hideArtGroup ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {hideArtGroup ? 'Mockups Hidden' : 'Mockups Visible'}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={e => handleLocalFilesSelected(e.target.files)}
              />

              <div
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault();
                  handleLocalFilesSelected(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-700 hover:border-[#fe9a00] bg-zinc-950/80 rounded-xl p-4 text-center cursor-pointer transition-colors"
              >
                <Upload className="w-5 h-5 text-[#fe9a00] mx-auto mb-1" />
                <p className="text-xs font-black uppercase tracking-wider text-white">
                  Click or Drag Covers / Art Prints / Merch Photos
                </p>
                <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
                  Multi-file supported • Toggle each slot between Book, 8.5×11&quot;, or 12×18&quot; below!
                </p>
              </div>

              {seriesList.length > 0 && (
                <select
                  defaultValue=""
                  onChange={e => {
                    const found = seriesList.find((s: any) => s.slug === e.target.value);
                    if (found) addCatalogSeriesCover(found);
                    e.target.value = '';
                  }}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-[11px] font-bold text-zinc-300 cursor-pointer focus:outline-none focus:border-[#fe9a00]"
                >
                  <option value="">+ Pull Series Cover Art from App Database...</option>
                  {seriesList.map((s: any) => (
                    <option key={s.id || s.slug} value={s.slug}>
                      {s.title}
                    </option>
                  ))}
                </select>
              )}

              {uploadedArt.length > 0 && (
                <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1 pt-1">
                  {uploadedArt.map((art, idx) => {
                    const selIdx = selectedIds.indexOf(art.id);
                    const isSelected = selIdx !== -1;
                    return (
                      <div
                        key={art.id}
                        className={`flex items-center justify-between gap-2 p-2 rounded-xl border ${
                          art.hidden
                            ? 'bg-zinc-950/40 border-zinc-900 opacity-50'
                            : isSelected
                            ? 'bg-zinc-950 border-[#fe9a00]/70'
                            : 'bg-zinc-950 border-zinc-800'
                        }`}
                      >
                        <div
                          onClick={() => toggleSelectArt(art.id)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="relative w-9 h-12 rounded overflow-hidden bg-zinc-900 border border-zinc-700 shrink-0">
                            <img src={art.dataUrl} alt={art.name} className="w-full h-full object-cover" />
                            {isSelected && !art.hidden && (
                              <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[#fe9a00] text-black text-[8px] font-black flex items-center justify-center">
                                {selIdx + 1}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-black text-white truncate">
                              {art.name || `Artwork #${idx + 1}`}
                            </p>
                            <span className="text-[8px] font-bold uppercase text-zinc-400">
                              {isSelected ? '✓ Active in Mockup' : 'Click to Activate'}
                            </span>
                          </div>
                        </div>

                        <select
                          value={art.itemFormat}
                          onChange={e => {
                            const nextFmt = e.target.value as MockupItemFormat;
                            setUploadedArt(prev =>
                              prev.map(x => (x.id === art.id ? { ...x, itemFormat: nextFmt } : x))
                            );
                          }}
                          className="bg-black border border-zinc-700 rounded-lg px-2 py-1 text-[9px] font-black uppercase text-[#fe9a00] cursor-pointer"
                          title="Mockup Item Type"
                        >
                          <option value="book_3d">3D Book</option>
                          <option value="print_85x11">8.5×11&quot; Print</option>
                          <option value="print_12x18">12×18&quot; Print</option>
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            setUploadedArt(prev =>
                              prev.map(x => (x.id === art.id ? { ...x, hidden: !x.hidden } : x))
                            )
                          }
                          className="p-1.5 rounded bg-zinc-900 text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                          title={art.hidden ? 'Unhide Item' : 'Hide Item'}
                        >
                          {art.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUploadedArt(prev => prev.filter(x => x.id !== art.id));
                            setSelectedIds(prev => prev.filter(i => i !== art.id));
                          }}
                          className="p-1.5 rounded bg-zinc-900 text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Character PNG Cutout Library ({allCharacterPngLibrary.length})
                </span>
                <input
                  ref={charPngInputRef}
                  type="file"
                  accept="image/png,image/webp"
                  className="hidden"
                  onChange={handleUploadNewCharacterPng}
                />
                <button
                  type="button"
                  disabled={uploadingCharPng}
                  onClick={() => charPngInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3 stroke-[3]" />
                  {uploadingCharPng ? 'Uploading...' : 'Add PNG to Library'}
                </button>
              </div>

              <p className="text-[10px] text-zinc-400 font-bold">
                Click any character below to drop them onto the banner (add multiple, drag &amp; resize on canvas):
              </p>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                {allCharacterPngLibrary.map(ch => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleAddCharacterToCanvas(ch)}
                    className="group relative bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-[#fe9a00] rounded-xl p-1.5 flex flex-col items-center cursor-pointer transition-all"
                    title={`Drop ${ch.name} onto Canvas`}
                  >
                    <div className="w-full aspect-square flex items-center justify-center overflow-hidden">
                      <img
                        src={ch.imageUrl}
                        alt={ch.name}
                        loading="lazy"
                        className="max-w-full max-h-full object-contain group-hover:scale-110 transition-transform"
                      />
                    </div>
                    <span className="text-[8px] font-black uppercase text-zinc-300 truncate w-full text-center mt-1">
                      {ch.name}
                    </span>
                  </button>
                ))}
              </div>

              {characterLayers.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block">
                    Active Characters on Canvas ({characterLayers.length}):
                  </span>
                  {characterLayers.map(cl => (
                    <div
                      key={cl.id}
                      onClick={() => setActiveLayerKey(cl.id)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                        activeLayerKey === cl.id
                          ? 'bg-zinc-900 border-[#fe9a00]'
                          : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      <span className="text-[10px] font-black text-white truncate flex-1">
                        {cl.name} ({Math.round(cl.scale * 100)}%)
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setCharacterLayers(prev =>
                              prev.map(x => (x.id === cl.id ? { ...x, flipX: !x.flipX } : x))
                            );
                          }}
                          className="p-1 rounded bg-black text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                          title="Flip Horizontal"
                        >
                          <FlipHorizontal className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setCharacterLayers(prev =>
                              prev.map(x => (x.id === cl.id ? { ...x, hidden: !x.hidden } : x))
                            );
                          }}
                          className="p-1 rounded bg-black text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                          title={cl.hidden ? 'Unhide Character' : 'Hide Character'}
                        >
                          {cl.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setCharacterLayers(prev => prev.filter(x => x.id !== cl.id));
                          }}
                          className="p-1 rounded bg-black text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Remove Character"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                2. Product &amp; Mockup Style
              </span>

              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <BookOpen className="w-3 h-3 text-[#fe9a00]" /> 3D Graphic Novel / Book Mockups:
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'book_1', label: '1x Book' },
                      { id: 'book_2', label: '2x Books' },
                      { id: 'book_3', label: '3x Books' },
                      { id: 'book_4', label: '4x Books' },
                      { id: 'book_5', label: '5x Books' }
                    ] as const
                  ).map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleModeSelect(m.id)}
                      className={`py-2 px-1.5 rounded-lg border text-[9px] font-black uppercase text-center cursor-pointer transition-all ${
                        layoutMode === m.id
                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 text-emerald-400" /> 8.5×11&quot; Physical Art Prints (1x–5x):
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'print_85x11_1', label: '1x 8.5×11' },
                      { id: 'print_85x11_2', label: '2x 8.5×11' },
                      { id: 'print_85x11_3', label: '3x 8.5×11' },
                      { id: 'print_85x11_4', label: '4x 8.5×11' },
                      { id: 'print_85x11_5', label: '5x 8.5×11' }
                    ] as const
                  ).map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleModeSelect(m.id)}
                      className={`py-2 px-1 rounded-lg border text-[8px] sm:text-[9px] font-black uppercase text-center cursor-pointer transition-all ${
                        layoutMode === m.id
                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 text-cyan-400" /> 12×18&quot; Physical Art Prints (1x–5x):
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'print_12x18_1', label: '1x 12×18' },
                      { id: 'print_12x18_2', label: '2x 12×18' },
                      { id: 'print_12x18_3', label: '3x 12×18' },
                      { id: 'print_12x18_4', label: '4x 12×18' },
                      { id: 'print_12x18_5', label: '5x 12×18' }
                    ] as const
                  ).map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleModeSelect(m.id)}
                      className={`py-2 px-1 rounded-lg border text-[8px] sm:text-[9px] font-black uppercase text-center cursor-pointer transition-all ${
                        layoutMode === m.id
                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-purple-400" /> Mix &amp; Match Bundles, Apparel &amp; Cards:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'mix_prints', label: 'Mix 8.5×11" + 12×18" Prints' },
                    { id: 'mix_books_prints', label: 'Mix Books + Art Prints' },
                    { id: 'complete_merch', label: 'Photo / T-Shirt / Merch' },
                    { id: 'gift_cards', label: 'Tilted Hype / Gift Cards' }
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleModeSelect(m.id as LayoutMode)}
                      className={`p-2.5 rounded-xl border text-[9px] font-black uppercase tracking-wider cursor-pointer transition-all text-center ${
                        layoutMode === m.id
                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {(layoutMode === 'mix_prints' || layoutMode === 'mix_books_prints') && (
                  <p className="text-[9px] text-emerald-300 font-bold pt-0.5">
                    ✓ Use the per-item dropdown in Step 1 above to assign each uploaded slot as a 3D Book, 8.5×11&quot; Print, or 12×18&quot; Poster!
                  </p>
                )}
              </div>

              {layoutMode === 'complete_merch' && (
                <div className="bg-zinc-950 border border-emerald-500/30 rounded-xl p-3 space-y-2">
                  <label className="flex items-center justify-between gap-2 cursor-pointer text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    <span>Keep Photo&apos;s Own Background</span>
                    <input
                      type="checkbox"
                      checked={usePhotoOwnBg}
                      onChange={e => setUsePhotoOwnBg(e.target.checked)}
                      className="accent-[#fe9a00] w-4 h-4"
                    />
                  </label>
                  {usePhotoOwnBg && (
                    <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMerchFitMode('contain')}
                        className={`py-1.5 rounded-lg text-[9px] font-black uppercase border cursor-pointer ${
                          merchFitMode === 'contain'
                            ? 'bg-white text-black border-white'
                            : 'bg-black text-zinc-400 border-zinc-800'
                        }`}
                      >
                        Fit Whole Product
                      </button>
                      <button
                        type="button"
                        onClick={() => setMerchFitMode('cover')}
                        className={`py-1.5 rounded-lg text-[9px] font-black uppercase border cursor-pointer ${
                          merchFitMode === 'cover'
                            ? 'bg-white text-black border-white'
                            : 'bg-black text-zinc-400 border-zinc-800'
                        }`}
                      >
                        Fill Edge-to-Edge
                      </button>
                    </div>
                    {merchFitMode === "cover" && (
                      <label className="flex items-center justify-between gap-2 pt-1.5 cursor-pointer text-[9px] font-black uppercase text-zinc-300">
                        <span>Dark Blur Fill Behind Uncropped Edges (No Cream Bars)</span>
                        <input
                          type="checkbox"
                          checked={artBlurBackdrop}
                          onChange={e => setArtBlurBackdrop(e.target.checked)}
                          className="accent-[#fe9a00] w-3.5 h-3.5"
                        />
                      </label>
                    )}
                    <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-zinc-800 cursor-pointer text-[9px] font-black uppercase text-[#fe9a00]">
                      <span>⚡ Angled Manga Split Stage (Left on PC / Bottom on Mobile)</span>
                      <input
                        type="checkbox"
                        checked={splitStagePanel}
                        onChange={e => setSplitStagePanel(e.target.checked)}
                        className="accent-[#fe9a00] w-3.5 h-3.5"
                      />
                    </label>
                    </>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-zinc-800 space-y-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" /> Official Brand Logos — Click to Drop onto Canvas ({logoLayers.length})
                </span>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleUploadCustomLogo}
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddBrandLogo('AM Shop Logo', SAT_AM_SHOP_LOGO_URL)}
                    className="py-2 px-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow"
                  >
                    <img src={SAT_AM_SHOP_LOGO_URL} alt="" className="h-3.5 w-auto object-contain bg-black rounded px-0.5" />
                    <span>+ AM Shop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBrandLogo('Saturday AM Logo', SAT_AM_MAIN_LOGO_URL)}
                    className="py-2 px-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                  >
                    + Sat AM Logo
                  </button>
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="py-2 px-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                  >
                    + Custom Logo
                  </button>
                </div>

                {logoLayers.map(lg => (
                  <div
                    key={lg.id}
                    onClick={() => setActiveLayerKey(lg.id)}
                    className={
                      'p-2.5 rounded-xl border space-y-2 cursor-pointer ' +
                      (activeLayerKey === lg.id
                        ? 'bg-zinc-900 border-[#fe9a00]'
                        : 'bg-zinc-950 border-zinc-800')
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <img src={lg.imageUrl} alt="" className="h-4 w-auto object-contain shrink-0" />
                        <span className="text-[10px] font-black text-white truncate">
                          {lg.label} ({Math.round(lg.scale * 100)}%)
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setLogoLayers(prev =>
                              prev.map(x => (x.id === lg.id ? { ...x, hidden: !x.hidden } : x))
                            );
                          }}
                          className="p-1 rounded bg-black text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                        >
                          {lg.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setLogoLayers(prev => prev.filter(x => x.id !== lg.id));
                          }}
                          className="p-1 rounded bg-black text-zinc-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-zinc-800/80" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() =>
                          setLogoLayers(prev =>
                            prev.map(x =>
                              x.id === lg.id ? { ...x, shadowEnabled: x.shadowEnabled === false } : x
                            )
                          )
                        }
                        className={`px-2 py-1 rounded text-[8px] font-black uppercase border cursor-pointer ${
                          lg.shadowEnabled !== false
                            ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                            : 'bg-black text-zinc-400 border-zinc-700'
                        }`}
                      >
                        Drop Shadow
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLogoLayers(prev =>
                            prev.map(x =>
                              x.id === lg.id ? { ...x, glowEnabled: !x.glowEnabled } : x
                            )
                          )
                        }
                        className={`px-2 py-1 rounded text-[8px] font-black uppercase border cursor-pointer ${
                          lg.glowEnabled
                            ? 'bg-emerald-400 text-black border-emerald-400'
                            : 'bg-black text-zinc-400 border-zinc-700'
                        }`}
                      >
                        Outer Glow
                      </button>
                      <input
                        type="color"
                        title="Outer Glow Color"
                        value={lg.glowColor || "#ffffff"}
                        onChange={e =>
                          setLogoLayers(prev =>
                            prev.map(x => (x.id === lg.id ? { ...x, glowColor: e.target.value, glowEnabled: true } : x))
                          )
                        }
                        className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                      />
                      <input
                        type="range"
                        min={4}
                        max={48}
                        value={lg.glowBlur ?? 18}
                        onChange={e =>
                          setLogoLayers(prev =>
                            prev.map(x => (x.id === lg.id ? { ...x, glowBlur: Number(e.target.value) } : x))
                          )
                        }
                        title="Glow / Shadow Spread"
                        className="flex-1 min-w-[70px] accent-[#fe9a00] cursor-pointer"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-800 space-y-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <PenTool className="w-3 h-3" /> Drop-In Creator Signatures ({signatureLayers.length})
                </span>
                <div className="flex gap-2">
                  <select
                    value={selectedSigCreator}
                    onChange={e => setSelectedSigCreator(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    {masterSignatures.length === 0 ? (
                      <option value="">No signatures in Vault</option>
                    ) : (
                      masterSignatures.map(s => (
                        <option key={s.creator_name} value={s.creator_name}>
                          {s.creator_name}
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedSigCreator}
                    onClick={handleAddSignatureLayer}
                    className="px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-widest cursor-pointer shrink-0 disabled:opacity-40"
                  >
                    + Drop Sig
                  </button>
                </div>

                {logoLayers.map(lg => (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => setActiveLayerKey(lg.id)}
                    className={
                      'px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border cursor-pointer ' +
                      (activeLayerKey === lg.id
                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                        : 'bg-zinc-950 text-emerald-300 border-emerald-500/40')
                    }
                  >
                    🏷️ {lg.label}
                  </button>
                ))}
                {signatureLayers.map(sl => (
                  <div
                    key={sl.id}
                    onClick={() => setActiveLayerKey(sl.id)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                      activeLayerKey === sl.id
                        ? 'bg-zinc-900 border-[#fe9a00]'
                        : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <span className="text-[10px] font-black text-white truncate flex-1">
                      ✒️ {sl.creatorName}
                    </span>
                    <div className="flex items-center gap-1">
                      {(['gold', 'white', 'black'] as const).map(cm => (
                        <button
                          key={cm}
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSignatureLayers(prev =>
                              prev.map(x => (x.id === sl.id ? { ...x, colorMode: cm } : x))
                            );
                          }}
                          className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border cursor-pointer ${
                            sl.colorMode === cm
                              ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                              : 'bg-black text-zinc-400 border-zinc-700'
                          }`}
                        >
                          {cm}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setSignatureLayers(prev =>
                            prev.map(x => (x.id === sl.id ? { ...x, hidden: !x.hidden } : x))
                          );
                        }}
                        className="p-1 rounded bg-black text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                      >
                        {sl.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setSignatureLayers(prev => prev.filter(x => x.id !== sl.id));
                        }}
                        className="p-1 rounded bg-black text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block mb-2">
                  3. Dimensions Presets (Organized by Destination)
                </span>

                <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800 mb-2.5">
                  {(
                    [
                      { id: 'in_app', label: '📱 In-App Presets' },
                      { id: 'shopify', label: '🛍️ Shopify Presets' },
                      { id: 'social', label: '📣 Social Media' }
                    ] as const
                  ).map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPresetTab(tab.id)}
                      className={`py-2 px-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        presetTab === tab.id
                          ? 'bg-[#fe9a00] text-black shadow'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {filteredPresets.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePresetSelect(p)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left cursor-pointer transition-all ${
                        selectedPreset.id === p.id
                          ? 'border-[#fe9a00] bg-[#fe9a00]/10 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-black block">{p.name}</span>
                        <span className="text-[10px] text-zinc-500 font-bold">{p.desc}</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#fe9a00] font-bold shrink-0 ml-2">
                        {p.width}×{p.height}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {!(layoutMode === 'complete_merch' && usePhotoOwnBg) && (
                <div className="space-y-3 pt-2 border-t border-zinc-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#fe9a00]" /> Backdrop Theme &amp; Hype Flame
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {THEME_PALETTES.map(tp => (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() => setSelectedTheme(tp)}
                        className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-[10px] font-black uppercase cursor-pointer ${
                          selectedTheme.id === tp.id
                            ? 'border-[#fe9a00] bg-zinc-900 text-white'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-zinc-500 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${tp.inner}, ${tp.outer})`
                          }}
                        />
                        <span className="truncate">{tp.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-300">
                        Official Hype Flame Watermark
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowFlameWatermark(prev => !prev)}
                        className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 border cursor-pointer ${
                          showFlameWatermark
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                            : 'bg-black text-zinc-500 border-zinc-800'
                        }`}
                      >
                        {showFlameWatermark ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {showFlameWatermark ? 'Visible' : 'Hidden'}
                      </button>
                    </div>
                    {showFlameWatermark && (
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] font-bold uppercase text-zinc-400 shrink-0">
                          Opacity ({Math.round(flameOpacity * 100)}%)
                        </span>
                        <input
                          type="range"
                          min="0.04"
                          max="0.35"
                          step="0.01"
                          value={flameOpacity}
                          onChange={e => setFlameOpacity(Number(e.target.value))}
                          className="flex-1 accent-[#fe9a00] cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                  4. Copy Blocks &amp; Price Sticker
                </span>
                <button
                  type="button"
                  onClick={handleAddExtraCopyBlock}
                  className="px-2.5 py-1 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3 stroke-[3]" /> Add Copy Block
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                    Main Headline
                  </label>
                  <div className="flex items-center gap-1">
                    {[
                      { id: 'auto', label: 'Auto' },
                      { id: 'two_line', label: '2-Line' },
                      { id: 'single_line', label: '1-Line' }
                    ].map(wm => (
                      <button
                        key={wm.id}
                        type="button"
                        onClick={() => setHeadlineWrapMode(wm.id as any)}
                        className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer ${
                          headlineWrapMode === wm.id
                            ? 'bg-[#fe9a00] text-black'
                            : 'bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        {wm.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setHideMainHeadline(p => !p)}
                      className="p-1 rounded bg-zinc-900 text-zinc-300 hover:text-[#fe9a00] cursor-pointer ml-1"
                      title={hideMainHeadline ? 'Unhide Headline' : 'Hide Headline'}
                    >
                      {hideMainHeadline ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={promoText}
                  onChange={e => setPromoText(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                    Main Subtext
                  </label>
                  <button
                    type="button"
                    onClick={() => setHideMainSubtext(p => !p)}
                    className="p-1 rounded bg-zinc-900 text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                    title={hideMainSubtext ? 'Unhide Subtext' : 'Hide Subtext'}
                  >
                    {hideMainSubtext ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </div>
                <input
                  type="text"
                  value={subText}
                  onChange={e => setSubText(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                />
              </div>

              {extraCopyBlocks.map((blk, bIdx) => (
                <div
                  key={blk.id}
                  onClick={() => setActiveLayerKey(blk.id)}
                  className={`bg-zinc-950 border rounded-xl p-3 space-y-2 ${
                    activeLayerKey === blk.id ? 'border-[#fe9a00]' : 'border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1">
                      <Type className="w-3 h-3" /> Copy Block #{bIdx + 2} (Drag on Canvas)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setExtraCopyBlocks(prev =>
                            prev.map(x => (x.id === blk.id ? { ...x, hidden: !x.hidden } : x))
                          );
                        }}
                        className="p-1 rounded bg-black text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                      >
                        {blk.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setExtraCopyBlocks(prev => prev.filter(x => x.id !== blk.id));
                        }}
                        className="p-1 rounded bg-black text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Additional Headline..."
                    value={blk.headline}
                    onChange={e =>
                      setExtraCopyBlocks(prev =>
                        prev.map(x => (x.id === blk.id ? { ...x, headline: e.target.value } : x))
                      )
                    }
                    className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <input
                    type="text"
                    placeholder="Additional Subtext (optional)..."
                    value={blk.subtext}
                    onChange={e =>
                      setExtraCopyBlocks(prev =>
                        prev.map(x => (x.id === blk.id ? { ...x, subtext: e.target.value } : x))
                      )
                    }
                    className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-zinc-300"
                  />
                </div>
              ))}

              <div className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl p-3.5 space-y-3">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  Copy Colors, Stroke Outline &amp; Drop Shadow
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5">
                    <span className="text-[9px] font-black uppercase text-zinc-300">Headline Color</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={customHeadlineColor || "#ffffff"}
                        onChange={e => setCustomHeadlineColor(e.target.value)}
                        className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                      />
                      {customHeadlineColor && (
                        <button type="button" onClick={() => setCustomHeadlineColor("")} className="text-[8px] font-bold text-zinc-500 hover:text-white cursor-pointer">Auto</button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5">
                    <span className="text-[9px] font-black uppercase text-zinc-300">Subtext Color</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={customSubtextColor || "#fe9a00"}
                        onChange={e => setCustomSubtextColor(e.target.value)}
                        className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                      />
                      {customSubtextColor && (
                        <button type="button" onClick={() => setCustomSubtextColor("")} className="text-[8px] font-bold text-zinc-500 hover:text-white cursor-pointer">Auto</button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-[9px] font-black uppercase text-white">
                      <input
                        type="checkbox"
                        checked={textStrokeEnabled}
                        onChange={e => setTextStrokeEnabled(e.target.checked)}
                        className="accent-[#fe9a00] w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>Text Stroke Outline ({textStrokeWidth}px)</span>
                    </label>
                    <input
                      type="color"
                      value={textStrokeColor}
                      onChange={e => { setTextStrokeColor(e.target.value); setTextStrokeEnabled(true); }}
                      className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer p-0"
                    />
                  </div>
                  {textStrokeEnabled && (
                    <input
                      type="range"
                      min={2}
                      max={16}
                      value={textStrokeWidth}
                      onChange={e => setTextStrokeWidth(Number(e.target.value))}
                      className="w-full accent-[#fe9a00] cursor-pointer"
                    />
                  )}
                </div>

                <div className="space-y-2 pt-1 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-[9px] font-black uppercase text-white">
                      <input
                        type="checkbox"
                        checked={textShadowEnabled}
                        onChange={e => setTextShadowEnabled(e.target.checked)}
                        className="accent-[#fe9a00] w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>Text Drop Shadow ({textShadowBlur}px)</span>
                    </label>
                    <input
                      type="color"
                      value={textShadowColor}
                      onChange={e => { setTextShadowColor(e.target.value); setTextShadowEnabled(true); }}
                      className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer p-0"
                    />
                  </div>
                  {textShadowEnabled && (
                    <input
                      type="range"
                      min={2}
                      max={40}
                      value={textShadowBlur}
                      onChange={e => setTextShadowBlur(Number(e.target.value))}
                      className="w-full accent-[#fe9a00] cursor-pointer"
                    />
                  )}
                </div>
              </div>
              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#fe9a00]">
                    CTA Action Button (PC &amp; Mobile)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCtaButton(p => !p);
                      setActiveLayerKey("cta");
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 border cursor-pointer ${
                      showCtaButton
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                        : 'bg-black text-zinc-500 border-zinc-800'
                    }`}
                  >
                    {showCtaButton ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {showCtaButton ? "Visible" : "Hidden"}
                  </button>
                </div>
                {showCtaButton && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={ctaButtonText}
                      onChange={e => setCtaButtonText(e.target.value)}
                      placeholder="READ CHAPTER  →"
                      className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-black text-[#fe9a00] text-center focus:border-[#fe9a00] outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center justify-between bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[9px] font-black uppercase text-zinc-300">Button Fill</span>
                        <input
                          type="color"
                          value={ctaBgColor}
                          onChange={e => setCtaBgColor(e.target.value)}
                          className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                        />
                      </div>
                      <div className="flex items-center justify-between bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[9px] font-black uppercase text-zinc-300">Button Text</span>
                        <input
                          type="color"
                          value={ctaTextColor}
                          onChange={e => setCtaTextColor(e.target.value)}
                          className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-200">
                    Price / Promo Badge Sticker
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPriceBadge(p => !p)}
                    className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 border cursor-pointer ${
                      showPriceBadge
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                        : 'bg-black text-zinc-500 border-zinc-800'
                    }`}
                  >
                    {showPriceBadge ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {showPriceBadge ? 'Visible' : 'Hidden'}
                  </button>
                </div>

                {showPriceBadge && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={badgeValue}
                      onChange={e => setBadgeValue(e.target.value)}
                      placeholder="$14.99 or $50 OFF"
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-[#fe9a00] text-center focus:border-[#fe9a00] outline-none"
                    />
                    <input
                      type="text"
                      value={badgeSubLabel}
                      onChange={e => setBadgeSubLabel(e.target.value)}
                      placeholder="Sublabel (opt)"
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-white text-center focus:border-[#fe9a00] outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="xl:col-span-7 space-y-4 xl:sticky xl:top-6">
            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" /> Click Any Layer Pill or Drag Directly on Canvas to Position &amp; Scale
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['art', 'headline', 'subtext', 'cta', 'badge', 'flame'] as BaseLayerKey[]).map(key => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveLayerKey(key)}
                    className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border cursor-pointer transition-all ${
                      activeLayerKey === key
                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    {BASE_LAYER_LABELS[key]}
                  </button>
                ))}
                {characterLayers.map(cl => (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => setActiveLayerKey(cl.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border cursor-pointer ${
                      activeLayerKey === cl.id
                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                        : 'bg-zinc-950 text-cyan-300 border-cyan-500/40'
                    }`}
                  >
                    🧍 {cl.name}
                  </button>
                ))}
                {signatureLayers.map(sl => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => setActiveLayerKey(sl.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border cursor-pointer ${
                      activeLayerKey === sl.id
                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                        : 'bg-zinc-950 text-yellow-300 border-yellow-500/40'
                    }`}
                  >
                    ✒️ {sl.creatorName}
                  </button>
                ))}
                {extraCopyBlocks.map((cp, idx) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => setActiveLayerKey(cp.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border cursor-pointer ${
                      activeLayerKey === cp.id
                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                        : 'bg-zinc-950 text-purple-300 border-purple-500/40'
                    }`}
                  >
                    📝 Copy #{idx + 2}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-white min-w-[165px] truncate">
                  {getLayerLabel(activeLayerKey)}: <strong className="text-[#fe9a00]">{activeScalePct}%</strong>
                </span>
                <input
                  type="range"
                  min="0.15"
                  max="6.0"
                  step="0.05"
                  value={getActiveLayerScale()}
                  onChange={e => updateLayerScaleByKey(activeLayerKey, Number(e.target.value))}
                  className="flex-1 accent-[#fe9a00] cursor-pointer"
                />
              </div>
            </div>

            <div className="bg-black border-2 border-zinc-800 rounded-2xl p-4 flex flex-col items-center">
              <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                  Live Canvas ({selectedPreset.width} × {selectedPreset.height} px)
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <Move className="w-3 h-3" /> Drag Any Book, Print, Character, Signature or Text
                </span>
              </div>

              <div className="w-full flex items-center justify-center bg-zinc-950/90 border border-zinc-800/80 rounded-xl p-3 min-h-[340px]">
                <canvas
                  ref={canvasRef}
                  width={selectedPreset.width}
                  height={selectedPreset.height}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  onPointerLeave={() => setHoverKey(null)}
                  style={{
                    aspectRatio: `${selectedPreset.width} / ${selectedPreset.height}`,
                    maxHeight: '540px',
                    maxWidth: '100%',
                    width: 'auto',
                    height: 'auto',
                    touchAction: draggingKey ? 'none' : 'auto'
                  }}
                  className={`block rounded-lg shadow-2xl border border-zinc-800 select-none ${
                    draggingKey ? 'cursor-grabbing' : hoverKey ? 'cursor-grab' : 'cursor-default'
                  }`}
                />
              </div>
            </div>

            <div className="bg-gradient-to-r from-zinc-950 via-amber-950/25 to-zinc-950 border-2 border-[#fe9a00] rounded-2xl p-4 space-y-3 shadow-[0_0_30px_rgba(254,154,0,0.15)]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <CloudUpload className="w-4 h-4" /> Save Directly to App Graphic Assets Library
                </span>
                <span className="text-[9px] font-bold text-zinc-400">
                  Instantly selectable in Home Editor, Contest Studio, Upsells &amp; Video Ads!
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={libraryAssetTitle}
                  onChange={e => setLibraryAssetTitle(e.target.value)}
                  placeholder="Asset title (e.g. December Contest Banner)..."
                  className="sm:col-span-5 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                />
                <select
                  value={libraryCategory}
                  onChange={e => setLibraryCategory(e.target.value as GraphicAssetCategory)}
                  className="sm:col-span-4 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white cursor-pointer focus:border-[#fe9a00] outline-none"
                >
                  {GRAPHIC_ASSET_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={savingToLibrary}
                  onClick={handleSaveToAppAssetLibrary}
                  className="sm:col-span-3 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {savingToLibrary ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5" />
                  )}
                  {savingToLibrary ? 'Saving...' : 'Save to Library'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const activeOne = uploadedArt.find(a => a.id === selectedIds[0]);
                  exportCleanJpg(libraryAssetTitle || activeOne?.name || layoutMode);
                }}
                className="w-full py-4 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_25px_rgba(254,154,0,0.35)] transition-colors"
              >
                <Download className="w-4 h-4" /> Download Clean JPG
              </button>

              <button
                type="button"
                disabled={uploadedArt.filter(a => !a.hidden).length === 0 || isExportingBatch}
                onClick={handleBatchExportAllSingleShots}
                className="w-full py-4 bg-zinc-950 hover:bg-emerald-500 text-emerald-400 hover:text-black border border-emerald-500/40 font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40"
              >
                <Layers className="w-4 h-4" />
                {isExportingBatch
                  ? 'Batch Exporting...'
                  : `Batch Export All (${uploadedArt.filter(a => !a.hidden).length}) Items`}
              </button>
            </div>
          </div>
        </div>

        {/* MOVED TO VERY BOTTOM FOR CLEAN WORKFLOW */}
        <div className="bg-gradient-to-r from-zinc-950 via-black to-amber-950/30 border-2 border-[#fe9a00]/70 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_0_25px_rgba(254,154,0,0.15)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 fill-[#fe9a00]" /> Series &amp; One-Shot Hero Banner Studio (Future-Proof Auto-Builder)
              </span>
              <p className="text-[11px] text-zinc-300 font-bold mt-0.5">
                Uses each series&apos; Detail Hero Image + Big Series Logo + &ldquo;NEW CHAPTER&rdquo; or &ldquo;ONE-SHOT WEDNESDAY&rdquo; badge. Load any series onto the canvas to customize, or batch-build all series &amp; auto-sync with the Release Scheduler!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={Boolean(batchHeroProgress)}
                onClick={() => handleBatchGenerateAllSeriesHeroes(true, false)}
                className="px-4 py-2.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-50"
              >
                {batchHeroProgress ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /> {batchHeroProgress}</>
                ) : (
                  <>🛡️ Build Missing Series Heroes ({Object.keys(seriesHeroRegistry).length} Protected in Cloud)</>
                )}
              </button>
              <button
                type="button"
                disabled={Boolean(batchHeroProgress)}
                onClick={() => handleBatchGenerateAllSeriesHeroes(true, true)}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#fe9a00] text-black border-2 border-[#fe9a00] text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-lg transition-colors disabled:opacity-50"
                title="Force-rebuilds all 25 visible series into the standardized Option A Angled Manga Split layout (Left Stage on PC / Bottom Stage on Mobile)"
              >
                🔄 Rebuild All 25 (Option A Split)
              </button>
            </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-zinc-800/80">
            <select
              value={heroBuilderSlug}
              onChange={e => setHeroBuilderSlug(e.target.value)}
              className="flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer focus:border-[#fe9a00]"
            >
              <option value="">-- Pick Any Current or Future Series to Edit or Build Single Pair --</option>
              {(seriesList || [])
                .filter((s: any) => Boolean(s?.cover_url || s?.character_url))
                .map((s: any) => (
                  <option key={s.slug} value={s.slug}>
                    {s.title} {s.home_section === "Completed Runs" ? "(One-Shot / Vault)" : "(Ongoing Series)"}{s.is_hidden ? " [Hidden]" : ""}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={!heroBuilderSlug}
              onClick={() => handleLoadSeriesHeroIntoCanvas(heroBuilderSlug, "pc")}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              Edit PC (3:1) on Canvas
            </button>
            <button
              type="button"
              disabled={!heroBuilderSlug}
              onClick={() => handleLoadSeriesHeroIntoCanvas(heroBuilderSlug, "mob")}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              Edit Mobile (2:3) on Canvas
            </button>
            {heroBuilderSlug && (
              <button
                type="button"
                onClick={() => {
                  const dev = selectedPreset.id === "app_hero_mobile_2_3" ? "mob" : "pc";
                  if (window.confirm(`Reset ${dev.toUpperCase()} layout for this series back to default?`)) {
                    handleLoadSeriesHeroIntoCanvas(heroBuilderSlug, dev, true);
                  }
                }}
                className="px-2.5 py-2 rounded-xl bg-zinc-950 hover:bg-red-950 text-zinc-400 hover:text-red-300 border border-zinc-800 text-[9px] font-black uppercase tracking-wider cursor-pointer"
                title="Reset current view back to default template"
              >
                ↺ Reset View
              </button>
            )}
            <button
              type="button"
              disabled={!heroBuilderSlug || Boolean(batchHeroProgress)}
              onClick={async () => {
                const found = (seriesList || []).find((x: any) => x.slug === heroBuilderSlug);
                if (!found) return;
                setBatchHeroProgress(`Building ${found.title}...`);
                const res = await generateAndSaveSeriesHeroPair(found, seriesList);
                setBatchHeroProgress(null);
                if (res) flashNotice(`Saved PC + Mobile Hero Pair for "${found.title}" to Graphic Library!`);
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-white text-black text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              + Auto-Build Pair
            </button>
            <button
              type="button"
              disabled={!heroBuilderSlug || savingCanvasToSeriesSync}
              onClick={handleSaveCurrentCanvasAsSeriesSync}
              className="px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40"
              title="Saves your exact edited Live Canvas above as this series' active PC or Mobile Auto-Sync Hero Banner!"
            >
              {savingCanvasToSeriesSync
                ? "Saving Canvas..."
                : `💾 Save Edited ${selectedPreset.width >= selectedPreset.height ? "PC" : "Mobile"} Canvas to Sync`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopifyAssetGen;
