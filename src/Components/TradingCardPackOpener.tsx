import React, { useState, useRef, useId, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Flame,
  CheckCircle2,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  FastForward,
  RefreshCw,
  Loader2,
  Info
} from 'lucide-react';
import { supabase } from '../supabase';
import {
  FeatureTutorialModal,
  TutorialHelpButton,
  TUTORIAL_IDS,
  DEFAULT_TRADING_CARD_RIP_SLIDES
} from './FeatureTutorialModal';

export type CardRarity = 'common' | 'rare' | 'ultra_rare';

export type RarityGlowId =
  | 'auto'
  | 'none'
  | 'cyan'
  | 'amethyst'
  | 'gold'
  | 'crimson'
  | 'magenta'
  | 'emerald'
  | 'white';

export type FoilStampStyle = 'none' | 'gold_foil' | 'silver_foil' | 'holo_foil';

export type UltraAuraColorId = 'gold' | 'crimson' | 'cyan' | 'violet' | 'emerald';

export interface CardLayerItem {
  id: string;
  name: string;
  image_url: string;
  x: number; // 0-100 center %
  y: number; // 0-100 center %
  scale: number; // % (100 = 1x)
  depth: number; // 0-65 parallax slide sensitivity
  hidden?: boolean;
  break_frame?: 'auto' | 'always' | 'inside';
  shadow_enabled?: boolean;
  shadow_strength?: number; // 0-100
  aura_enabled?: boolean;
  aura_color?: string;
  aura_strength?: number; // 0-100
}

export interface CardTitleConfig {
  text: string;
  show_text: boolean;
  x: number;
  y: number;
  scale: number;
  fill_color: string;
  stroke_color?: string;
  name_blend_mode?: 'overlay' | 'soft-light' | 'screen' | 'normal';
  name_direction?: 'up' | 'down';
  name_opacity?: number;
  name_font_id?: string;
  title_shadow_enabled?: boolean;
  title_shadow_strength?: number;
  title_depth?: number;

  rarity_glow_id?: RarityGlowId;
  rarity_glow_strength?: number;

  ultra_aura_enabled?: boolean;
  ultra_aura_intensity?: number;
  ultra_aura_color?: UltraAuraColorId;

  foil_mode?: 'auto' | 'on' | 'off';
  foil_intensity?: number;
  hide_base_bg?: boolean;
  foil_stamp_enabled?: boolean;
  foil_stamp_style?: FoilStampStyle;
  foil_stamp_logo_id?: string;
  foil_stamp_x?: number;
  foil_stamp_y?: number;
  foil_stamp_scale?: number;
  foil_stamp_depth?: number;
  stamp_glow_size?: number;
  stamp_shadow_size?: number;

  series_logo_url?: string;
  show_series_logo?: boolean;
  logo_x?: number;
  logo_y?: number;
  logo_scale?: number;
  logo_depth?: number;
  series_logo_glow_enabled?: boolean;
  series_logo_glow_size?: number;
  series_logo_glow_color?: string;
  series_logo_shadow_enabled?: boolean;
  series_logo_shadow_size?: number;

  stack_order?: string[];
  set_total?: string;
  art_vibrancy?: number;
  bg_preset_id?: string;

  // Legacy optional fields
  metallic_gold_text?: boolean;
  show_nameplate_bg?: boolean;
  plate_bg_color?: string;
  plate_border_color?: string;
  logo_outline_width?: number;
  logo_outline_color?: string;
  logo_shadow_enabled?: boolean;
  logo_shadow_strength?: number;
  show_rarity_badge?: boolean;
  rim_theme_id?: string;
  gold_trim_color?: string;
  frame_accent_color?: string;
  panel_ink_color?: string;
  halftone_opacity?: number;
}

export interface TradingCardItem {
  id: string;
  name: string;
  set_name?: string;
  series_slug?: string;
  series_title?: string;
  series_logo_url?: string;
  rarity: CardRarity | 'secret_foil';
  card_number?: string;
  front_image_url: string;
  bg_zoom?: number;
  popout_layer_url?: string;
  layers?: CardLayerItem[];
  title_config?: CardTitleConfig;
  isDuplicate?: boolean;
  dupeHypesAwarded?: number;
  slotNumber?: number;
  wasRerolled?: boolean;
  is_secret_preview?: boolean;
  teaser_label?: string | null;
  is_featured_rate_up?: boolean;
}

export interface WrapperCropConfig {
  x: number;
  y: number;
  zoom: number;
  sheen: boolean;
  ripY: number;
}

export interface TradingCardPackOpenerProps {
  isOpen: boolean;
  packTitle: string;
  wrapperImageUrl: string;
  pulledCards: TradingCardItem[];
  onClose: () => void;
  // Live pack context for server-side Active Duplicate Reroll, Pity Progress Bar & Dynamic Rules Sync
  packId?: string | null;
  userId?: string | null;
  pityCounter?: number;
  pityThreshold?: number;
  slot3RareOdds?: number;
  slot4UltraOdds?: number;
  pinnedSlot4Title?: string | null;
  countsTowardPity?: boolean;
  featuredRateUpEnabled?: boolean;
  dupeHypesCommon?: number;
  dupeHypesRare?: number;
  dupeHypesUltra?: number;
  setCardCount?: number;
  simulationPool?: TradingCardItem[];
}

const CARD_STUDIO_REF_WIDTH = 288;

// Adaptive GPU Tier: Disables CPU-bound SVG <feTurbulence><animate> filters on touch/mobile & low-core devices
const IS_LITE_VFX_DEVICE: boolean = (() => {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 8;
    const mem = (navigator as any).deviceMemory || 8;
    return Boolean(isCoarsePointer || cores <= 4 || mem <= 4);
  } catch {
    return false;
  }
})();

export const CUSTOM_SFX_URLS: {
  ripSlash?: string;
  confirmChime?: string;
  deepTorch?: string;
} = {
  ripSlash: '',
  confirmChime: '',
  deepTorch: ''
};

export const VFX_FLARE_COMMON_RARE_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/public/vfx/VFX%20Flare%20commons.jpeg';

export const VFX_FLARE_ULTRA_RARE_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/public/vfx/VFX%20Flare%20Ultra%20rare.jpeg';

export const FOIL_WRAPPER_3D_MAP_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/public/vfx/3D%20Card%20Wrapper.jpeg';

if (typeof window !== 'undefined') {
  [VFX_FLARE_COMMON_RARE_URL, VFX_FLARE_ULTRA_RARE_URL, FOIL_WRAPPER_3D_MAP_URL].forEach(src => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  });
}

const buildSerratedTopClipPath = (teethCount = 28, toothDepthPct = 4.5): string => {
  const pts: string[] = [];
  const step = 100 / teethCount;
  for (let i = 0; i < teethCount; i++) {
    const x0 = (i * step).toFixed(2);
    const xm = ((i + 0.5) * step).toFixed(2);
    pts.push(`${x0}% ${toothDepthPct}%`, `${xm}% 0%`);
  }
  pts.push(`100% ${toothDepthPct}%`, '100% 100%', '0% 100%');
  return `polygon(${pts.join(', ')})`;
};

const buildSerratedBottomClipPath = (teethCount = 28, toothDepthPct = 0.85): string => {
  const pts: string[] = ['0% 0%', '100% 0%', `100% ${(100 - toothDepthPct).toFixed(2)}%`];
  const step = 100 / teethCount;
  for (let i = teethCount - 1; i >= 0; i--) {
    const xm = ((i + 0.5) * step).toFixed(2);
    const x0 = (i * step).toFixed(2);
    pts.push(`${xm}% 100%`, `${x0}% ${(100 - toothDepthPct).toFixed(2)}%`);
  }
  return `polygon(${pts.join(', ')})`;
};

const TOP_FOIL_ZIGZAG_CLIP = buildSerratedTopClipPath(28, 4.5);
const BOTTOM_FOIL_ZIGZAG_CLIP = buildSerratedBottomClipPath(28, 0.85);

const RADIAL_VFX_FEATHER_MASK =
  'radial-gradient(circle at 50% 50%, black 0%, black 44%, rgba(0,0,0,0.65) 60%, transparent 74%)';

export const SATURDAY_AM_LOGO_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20Logo.png';

export const CARD_BRAND_LOGO_PRESETS: { id: string; label: string; url: string }[] = [
  { id: 'saturday_am', label: 'Saturday AM', url: SATURDAY_AM_LOGO_URL },
  {
    id: 'saturday_am_foot',
    label: 'Sat AM Foot',
    url: 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png'
  },
  {
    id: 'saturday_pm',
    label: 'Saturday PM',
    url: 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/small%20saturday%20pm%20logo.png'
  },
  {
    id: 'saturday_wars',
    label: 'Saturday Wars',
    url: 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/Saturday%20WARS%20logo%202024.png'
  },
  {
    id: 'battle_manga',
    label: 'Battle Manga',
    url: 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20BATTLE%20MANGA%20LOGO%202.png'
  }
];

export const ULTRA_AURA_COLOR_PRESETS: {
  id: UltraAuraColorId;
  label: string;
  core: string;
  mid: string;
  outer: string;
  rgb: string;
  swatch: string;
}[] = [
  {
    id: 'gold',
    label: 'Blazing Gold',
    core: '#fffef0',
    mid: '#fde047',
    outer: '#f59e0b',
    rgb: '250, 204, 21',
    swatch: 'linear-gradient(135deg, #fffbeb 0%, #fde047 50%, #d97706 100%)'
  },
  {
    id: 'crimson',
    label: 'Crimson Flame',
    core: '#fff1f2',
    mid: '#fb7185',
    outer: '#e11d48',
    rgb: '244, 63, 94',
    swatch: 'linear-gradient(135deg, #ffe4e6 0%, #fb7185 50%, #be123c 100%)'
  },
  {
    id: 'cyan',
    label: 'Cyber Arc',
    core: '#f0f9ff',
    mid: '#38bdf8',
    outer: '#0284c7',
    rgb: '56, 189, 248',
    swatch: 'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 50%, #0369a1 100%)'
  },
  {
    id: 'violet',
    label: 'Void Plasma',
    core: '#faf5ff',
    mid: '#e879f9',
    outer: '#9333ea',
    rgb: '217, 70, 239',
    swatch: 'linear-gradient(135deg, #fae8ff 0%, #e879f9 50%, #7e22ce 100%)'
  },
  {
    id: 'emerald',
    label: 'Jade Surge',
    core: '#ecfdf5',
    mid: '#34d399',
    outer: '#059669',
    rgb: '16, 185, 129',
    swatch: 'linear-gradient(135deg, #d1fae5 0%, #34d399 50%, #047857 100%)'
  }
];

export const RARITY_GLOW_PRESETS: {
  id: RarityGlowId;
  label: string;
  rgb: string;
  swatch: string;
}[] = [
  {
    id: 'auto',
    label: 'Auto (Rarity)',
    rgb: '250,204,21',
    swatch: 'linear-gradient(135deg, #38bdf8 0%, #c084fc 50%, #facc15 100%)'
  },
  { id: 'none', label: 'Off', rgb: '0,0,0', swatch: '#18181b' },
  { id: 'cyan', label: 'Cyan', rgb: '56,189,248', swatch: '#38bdf8' },
  { id: 'amethyst', label: 'Amethyst', rgb: '192,132,252', swatch: '#c084fc' },
  { id: 'gold', label: 'Gold', rgb: '250,204,21', swatch: '#facc15' },
  { id: 'crimson', label: 'Crimson', rgb: '239,68,68', swatch: '#ef4444' },
  { id: 'magenta', label: 'Magenta', rgb: '236,72,153', swatch: '#ec4899' },
  { id: 'emerald', label: 'Emerald', rgb: '16,185,129', swatch: '#10b981' },
  { id: 'white', label: 'White', rgb: '255,255,255', swatch: '#f4f4f5' }
];

export const CARD_NAME_FONTS: {
  id: string;
  label: string;
  family: string;
  italic?: boolean;
  tracking?: string;
}[] = [
  {
    id: 'anton',
    label: 'Shonen Heavy',
    family: '"Anton", Impact, sans-serif',
    italic: true,
    tracking: '0.04em'
  },
  {
    id: 'russo',
    label: 'Cyber Block',
    family: '"Russo One", "Arial Black", sans-serif',
    italic: true,
    tracking: '0.05em'
  },
  {
    id: 'bangers',
    label: 'Manga Shout',
    family: '"Bangers", Impact, sans-serif',
    italic: false,
    tracking: '0.08em'
  },
  {
    id: 'bebas',
    label: 'Razor Tall',
    family: '"Bebas Neue", Impact, sans-serif',
    italic: true,
    tracking: '0.06em'
  }
];

if (typeof document !== 'undefined' && !document.getElementById('sam-card-display-fonts')) {
  const link = document.createElement('link');
  link.id = 'sam-card-display-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Bebas+Neue&family=Russo+One&display=swap';
  document.head.appendChild(link);
}

if (typeof document !== 'undefined' && !document.getElementById('sam-ultra-plasma-keyframes')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'sam-ultra-plasma-keyframes';
  styleEl.textContent = `
    @keyframes samUltraAuraPulse {
      0%, 100% { opacity: 0.78; transform: scale(0.99); }
      50% { opacity: 1; transform: scale(1.025); }
    }
    @keyframes samUltraRaysSpin {
      0% { transform: rotate(0deg) scale(1.05); }
      50% { transform: rotate(180deg) scale(1.12); }
      100% { transform: rotate(360deg) scale(1.05); }
    }
    @keyframes samUltraPerimeterDash {
      0% { stroke-dashoffset: 0; }
      100% { stroke-dashoffset: -460; }
    }
    @keyframes samUltraPerimeterDashReverse {
      0% { stroke-dashoffset: 0; }
      100% { stroke-dashoffset: 460; }
    }
    @keyframes samUltraEmberFloat {
      0% {
        transform: translate3d(0, 0, 0) scale(0.35);
        opacity: 0;
      }
      20% {
        opacity: 1;
        transform: translate3d(calc(var(--dx) * 0.25), calc(var(--dy) * 0.25), 0) scale(1);
      }
      80% {
        opacity: 0.85;
      }
      100% {
        transform: translate3d(var(--dx), var(--dy), 0) scale(0.15);
        opacity: 0;
      }
    }
    @keyframes samFlamePipDance {
      0%, 100% { transform: scaleX(1) scaleY(1) skewX(0deg); }
      25% { transform: scaleX(0.94) scaleY(1.07) skewX(-3deg); }
      50% { transform: scaleX(1.05) scaleY(0.96) skewX(2.5deg); }
      75% { transform: scaleX(0.96) scaleY(1.05) skewX(-1.5deg); }
    }
    @keyframes samFlameWispRise1 {
      0% { transform: translate3d(0, 4px, 0) scale(0.5); opacity: 0; }
      25% { opacity: 1; }
      100% { transform: translate3d(-4px, -16px, 0) scale(0.15); opacity: 0; }
    }
    @keyframes samFlameWispRise2 {
      0% { transform: translate3d(0, 5px, 0) scale(0.45); opacity: 0; }
      30% { opacity: 0.95; }
      100% { transform: translate3d(5px, -18px, 0) scale(0.1); opacity: 0; }
    }
  `;
  document.head.appendChild(styleEl);
}

// ============================================================================
// CRISP BLADE-WHIP SLASH + SHIMMERING BELL CONFIRM CHIME + DEEP TORCH SFX ENGINE
// ============================================================================
class PackSfxEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;
  private lastSliceTickPct: number = -15;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playCustomUrlIfConfigured(url?: string, volume = 0.85): boolean {
    if (this.muted || !url || typeof window === 'undefined') return false;
    try {
      const audio = new Audio(url);
      audio.volume = volume;
      audio.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  public resetSliceTracker() {
    this.lastSliceTickPct = -15;
  }

  private createWhiteNoiseBuffer(
    ctx: AudioContext,
    durationSec: number,
    attackFrac = 0.08,
    decayPower = 1.6
  ): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * durationSec));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env =
        t < attackFrac
          ? t / Math.max(0.001, attackFrac)
          : Math.pow(1 - (t - attackFrac) / Math.max(0.001, 1 - attackFrac), decayPower);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buf;
  }

  private createDeepTorchBuffer(
    ctx: AudioContext,
    durationSec: number,
    flutterHz = 18,
    peakAt = 0.26,
    decayPower = 1.55
  ): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * durationSec));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    let brown = 0;
    let maxAbs = 0.001;
    for (let i = 0; i < len; i++) {
      const tNorm = i / len;
      const tSec = i / sr;
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.036 * white) / 1.036;

      const flutter =
        0.74 +
        0.18 * Math.sin(2 * Math.PI * flutterHz * tSec) +
        0.11 * Math.sin(2 * Math.PI * (flutterHz * 1.58) * tSec + 0.9);

      const env =
        tNorm < peakAt
          ? Math.pow(tNorm / peakAt, 1.15)
          : Math.pow(1 - (tNorm - peakAt) / Math.max(0.01, 1 - peakAt), decayPower);

      const sample = brown * flutter * env;
      data[i] = sample;
      const a = Math.abs(sample);
      if (a > maxAbs) maxAbs = a;
    }

    const norm = 0.92 / maxAbs;
    for (let i = 0; i < len; i++) {
      data[i] *= norm;
    }
    return buf;
  }

  public playSliceTick(pct: number) {
    if (Math.abs(pct - this.lastSliceTickPct) < 12) return;
    this.lastSliceTickPct = pct;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const norm = Math.max(0, Math.min(1, pct / 100));

    const dur = 0.05;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createWhiteNoiseBuffer(ctx, dur, 0.12, 2.2);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + norm * 2400, now);
    bp.Q.setValueAtTime(1.8, now);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11, now);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
  }

  public playPackRipComplete() {
    if (this.playCustomUrlIfConfigured(CUSTOM_SFX_URLS.ripSlash, 0.95)) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const whipDur = 0.155;
    const whipNoise = ctx.createBufferSource();
    whipNoise.buffer = this.createWhiteNoiseBuffer(ctx, whipDur, 0.16, 2.35);

    const whipBp = ctx.createBiquadFilter();
    whipBp.type = 'bandpass';
    whipBp.frequency.setValueAtTime(780, now);
    whipBp.frequency.exponentialRampToValueAtTime(5400, now + 0.048);
    whipBp.frequency.exponentialRampToValueAtTime(1150, now + whipDur);
    whipBp.Q.setValueAtTime(1.35, now);

    const edgeHp = ctx.createBiquadFilter();
    edgeHp.type = 'highpass';
    edgeHp.frequency.setValueAtTime(3200, now);

    const whipGain = ctx.createGain();
    whipGain.gain.setValueAtTime(0.01, now);
    whipGain.gain.linearRampToValueAtTime(0.52, now + 0.024);
    whipGain.gain.exponentialRampToValueAtTime(0.001, now + whipDur);

    const edgeGain = ctx.createGain();
    edgeGain.gain.setValueAtTime(0.01, now);
    edgeGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    edgeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    whipNoise.connect(whipBp);
    whipBp.connect(whipGain);
    whipGain.connect(ctx.destination);

    whipNoise.connect(edgeHp);
    edgeHp.connect(edgeGain);
    edgeGain.connect(ctx.destination);
    whipNoise.start(now);

    const snapOsc = ctx.createOscillator();
    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(2200, now + 0.012);
    snapOsc.frequency.exponentialRampToValueAtTime(240, now + 0.07);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, now + 0.012);
    snapGain.gain.linearRampToValueAtTime(0.32, now + 0.018);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    snapOsc.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapOsc.start(now + 0.012);
    snapOsc.stop(now + 0.08);

    const popOsc = ctx.createOscillator();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(340, now + 0.025);
    popOsc.frequency.exponentialRampToValueAtTime(78, now + 0.115);

    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.28, now + 0.025);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now + 0.025);
    popOsc.stop(now + 0.125);
  }

  public playHeavyConfirmChime(variant: 'common' | 'rare' | 'ultra_rare' | 'collect' = 'collect') {
    if (this.playCustomUrlIfConfigured(CUSTOM_SFX_URLS.confirmChime, 0.9)) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const isCollect = variant === 'collect';
    const isUltra = variant === 'ultra_rare';
    const isRare = variant === 'rare';

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isUltra || isCollect ? 155 : 138, now);
    sub.frequency.exponentialRampToValueAtTime(isUltra || isCollect ? 46 : 52, now + 0.24);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(isUltra || isCollect ? 0.32 : 0.22, now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);

    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.32);

    const clickNoise = ctx.createBufferSource();
    clickNoise.buffer = this.createWhiteNoiseBuffer(ctx, 0.032, 0.04, 2.5);
    const clickBp = ctx.createBiquadFilter();
    clickBp.type = 'bandpass';
    clickBp.frequency.setValueAtTime(2600, now);
    clickBp.Q.setValueAtTime(2.8, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.14, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    clickNoise.connect(clickBp);
    clickBp.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickNoise.start(now);

    const bellNotes: { freq: number; delay: number; dur: number; amp: number }[] = isCollect
      ? [
          { freq: 329.63, delay: 0.0, dur: 1.05, amp: 0.14 },
          { freq: 493.88, delay: 0.025, dur: 1.1, amp: 0.12 },
          { freq: 659.25, delay: 0.05, dur: 1.25, amp: 0.15 },
          { freq: 987.77, delay: 0.08, dur: 1.15, amp: 0.095 },
          { freq: 1318.51, delay: 0.11, dur: 1.05, amp: 0.07 }
        ]
      : isUltra
      ? [
          { freq: 329.63, delay: 0.0, dur: 1.15, amp: 0.15 },
          { freq: 493.88, delay: 0.025, dur: 1.2, amp: 0.13 },
          { freq: 659.25, delay: 0.05, dur: 1.35, amp: 0.16 },
          { freq: 739.99, delay: 0.075, dur: 1.25, amp: 0.1 },
          { freq: 987.77, delay: 0.1, dur: 1.25, amp: 0.11 },
          { freq: 1318.51, delay: 0.13, dur: 1.18, amp: 0.085 }
        ]
      : isRare
      ? [
          { freq: 329.63, delay: 0.0, dur: 0.9, amp: 0.12 },
          { freq: 493.88, delay: 0.03, dur: 0.95, amp: 0.11 },
          { freq: 659.25, delay: 0.06, dur: 1.05, amp: 0.14 },
          { freq: 987.77, delay: 0.09, dur: 0.95, amp: 0.08 }
        ]
      : [
          { freq: 329.63, delay: 0.0, dur: 0.72, amp: 0.11 },
          { freq: 659.25, delay: 0.035, dur: 0.82, amp: 0.13 }
        ];

    bellNotes.forEach(n => {
      const t0 = now + n.delay;
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(n.freq, t0);

      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(n.freq * 2.756, t0);
      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(n.freq * 0.42, t0);
      modGain.gain.exponentialRampToValueAtTime(0.01, t0 + 0.16);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, t0);
      g.gain.linearRampToValueAtTime(n.amp, t0 + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + n.dur);

      carrier.connect(g);
      g.connect(ctx.destination);

      mod.start(t0);
      carrier.start(t0);
      mod.stop(t0 + 0.18);
      carrier.stop(t0 + n.dur + 0.03);
    });

    const sparkleFreqs =
      isUltra || isCollect
        ? [1975.53, 2489.02, 2637.02, 3322.44, 3951.07, 4978.03, 5274.04]
        : isRare
        ? [1975.53, 2637.02, 3322.44, 3951.07, 5274.04]
        : [1975.53, 2637.02, 3951.07];

    sparkleFreqs.forEach((sf, idx) => {
      const st = now + 0.025 + idx * 0.032;
      const sOsc = ctx.createOscillator();
      sOsc.type = 'sine';
      sOsc.frequency.setValueAtTime(sf, st);

      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0005, st);
      sg.gain.linearRampToValueAtTime(isUltra || isCollect ? 0.036 : 0.026, st + 0.006);
      sg.gain.exponentialRampToValueAtTime(0.0004, st + 0.36 + (idx % 2) * 0.14);

      sOsc.connect(sg);
      sg.connect(ctx.destination);
      sOsc.start(st);
      sOsc.stop(st + 0.55);
    });

    const dustDur = isUltra || isCollect ? 0.42 : 0.28;
    const dustSrc = ctx.createBufferSource();
    dustSrc.buffer = this.createWhiteNoiseBuffer(ctx, dustDur, 0.15, 2.0);
    const dustHp = ctx.createBiquadFilter();
    dustHp.type = 'bandpass';
    dustHp.frequency.setValueAtTime(6200, now + 0.02);
    dustHp.Q.setValueAtTime(3.2, now + 0.02);
    const dustGain = ctx.createGain();
    dustGain.gain.setValueAtTime(isUltra || isCollect ? 0.055 : 0.035, now + 0.02);
    dustGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.02 + dustDur);
    dustSrc.connect(dustHp);
    dustHp.connect(dustGain);
    dustGain.connect(ctx.destination);
    dustSrc.start(now + 0.02);
  }

  private triggerDeepTorchWhoosh(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    volume: number,
    peakFreqHz: number
  ) {
    if (this.playCustomUrlIfConfigured(CUSTOM_SFX_URLS.deepTorch, Math.min(1, volume * 1.4))) {
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.createDeepTorchBuffer(ctx, durationSec, 17, 0.25, 1.5);

    const chestBp = ctx.createBiquadFilter();
    chestBp.type = 'bandpass';
    chestBp.frequency.setValueAtTime(92, startTime);
    chestBp.frequency.exponentialRampToValueAtTime(peakFreqHz, startTime + durationSec * 0.28);
    chestBp.frequency.exponentialRampToValueAtTime(78, startTime + durationSec);
    chestBp.Q.setValueAtTime(0.85, startTime);

    const warmCeilingLp = ctx.createBiquadFilter();
    warmCeilingLp.type = 'lowpass';
    warmCeilingLp.frequency.setValueAtTime(980, startTime);
    warmCeilingLp.frequency.exponentialRampToValueAtTime(360, startTime + durationSec);

    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    src.connect(chestBp);
    chestBp.connect(warmCeilingLp);
    warmCeilingLp.connect(g);
    g.connect(ctx.destination);
    src.start(startTime);

    const airSub = ctx.createOscillator();
    airSub.type = 'sine';
    airSub.frequency.setValueAtTime(52, startTime);
    airSub.frequency.linearRampToValueAtTime(86, startTime + durationSec * 0.26);
    airSub.frequency.exponentialRampToValueAtTime(36, startTime + durationSec * 0.92);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, startTime);
    subGain.gain.linearRampToValueAtTime(volume * 0.72, startTime + durationSec * 0.22);
    subGain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec * 0.94);

    airSub.connect(subGain);
    subGain.connect(ctx.destination);
    airSub.start(startTime);
    airSub.stop(startTime + durationSec);
  }

  private scheduleDeepFlamePipPuff(
    ctx: AudioContext,
    startTime: number,
    stepIdx: number,
    isUltra: boolean
  ) {
    this.triggerDeepTorchWhoosh(
      ctx,
      startTime,
      0.24,
      isUltra ? 0.22 : 0.17,
      240 + stepIdx * 45
    );
  }

  public playFlameTransitionReveal(rarity: CardRarity) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pipCount = RARITY_META[rarity].pipCount;

    if (rarity === 'common' || rarity === 'rare') {
      const isRare = rarity === 'rare';
      this.triggerDeepTorchWhoosh(
        ctx,
        now,
        isRare ? 0.72 : 0.6,
        isRare ? 0.52 : 0.44,
        isRare ? 430 : 360
      );

      for (let p = 0; p < pipCount; p++) {
        this.scheduleDeepFlamePipPuff(ctx, now + 0.16 + p * 0.115, p, false);
      }

      setTimeout(() => {
        this.playHeavyConfirmChime(rarity);
      }, 175);
      return;
    }

    this.triggerDeepTorchWhoosh(ctx, now, 0.45, 0.42, 310);
    this.triggerDeepTorchWhoosh(ctx, now + 0.19, 0.92, 0.62, 480);

    for (let p = 0; p < pipCount; p++) {
      this.scheduleDeepFlamePipPuff(ctx, now + 0.32 + p * 0.115, p, true);
    }

    setTimeout(() => {
      this.playHeavyConfirmChime('ultra_rare');
    }, 240);
  }
}

const packSfx = new PackSfxEngine();

export const FOIL_STAMP_STYLES: { id: FoilStampStyle; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'gold_foil', label: 'Gold Foil' },
  { id: 'silver_foil', label: 'Silver Foil' },
  { id: 'holo_foil', label: 'Holo Foil' }
];

export const LUMINOUS_RIM_THEMES: {
  id: string;
  name: string;
  defaultForRarity: CardRarity;
  gradient: string;
  trimColor: string;
  swatch: string;
}[] = [
  {
    id: 'none_common',
    name: 'Common',
    defaultForRarity: 'common',
    gradient: 'none',
    trimColor: '#38bdf8',
    swatch: '#38bdf8'
  },
  {
    id: 'none_rare',
    name: 'Rare',
    defaultForRarity: 'rare',
    gradient: 'none',
    trimColor: '#c084fc',
    swatch: '#c084fc'
  },
  {
    id: 'none_ultra',
    name: 'Ultra Rare',
    defaultForRarity: 'ultra_rare',
    gradient: 'none',
    trimColor: '#facc15',
    swatch: '#facc15'
  }
];

export const getDefaultRimForRarity = (rarity: CardRarity) =>
  LUMINOUS_RIM_THEMES.find(t => t.defaultForRarity === rarity) || LUMINOUS_RIM_THEMES[0];

export const parseWrapperUrlCrop = (
  rawUrl?: string
): { cleanUrl: string; crop: WrapperCropConfig } => {
  const fallback: WrapperCropConfig = { x: 50, y: 50, zoom: 100, sheen: true, ripY: 15 };
  if (!rawUrl) return { cleanUrl: '', crop: fallback };
  const [cleanUrl, hashPart] = rawUrl.split('#');
  if (!hashPart || !hashPart.includes('samcrop=')) {
    return { cleanUrl: rawUrl, crop: fallback };
  }
  try {
    const params = new URLSearchParams(hashPart);
    const parts = (params.get('samcrop') || '').split(',');
    if (parts.length >= 3) {
      return {
        cleanUrl,
        crop: {
          x: Math.max(0, Math.min(100, Number(parts[0]) || 50)),
          y: Math.max(0, Math.min(100, Number(parts[1]) || 50)),
          zoom: Math.max(100, Math.min(250, Number(parts[2]) || 100)),
          sheen: parts[3] !== '0',
          ripY: Math.max(8, Math.min(35, Number(parts[4]) || 15))
        }
      };
    }
  } catch {}
  return { cleanUrl, crop: fallback };
};

export const buildWrapperUrlWithCrop = (
  cleanUrl: string,
  crop: WrapperCropConfig
): string => {
  if (!cleanUrl) return '';
  const base = cleanUrl.split('#')[0];
  const rx = Math.round(crop.x * 10) / 10;
  const ry = Math.round(crop.y * 10) / 10;
  const rz = Math.round(crop.zoom);
  const rs = crop.sheen ? '1' : '0';
  const rr = Math.round((crop.ripY ?? 15) * 10) / 10;
  if (rx === 50 && ry === 50 && rz === 100 && rs === '1' && rr === 15) return base;
  return `${base}#samcrop=${rx},${ry},${rz},${rs},${rr}`;
};

const makeSvgPreset = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

export const SLEEK_BG_PRESETS: { id: string; name: string; swatch: string; url: string }[] = [
  {
    id: 'crimson_focus',
    name: 'Ruby Crimson Energy',
    swatch: 'linear-gradient(135deg,#dc2626,#450a0a,#09090b)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="g" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stop-color="#ef4444"/>
            <stop offset="55%" stop-color="#7f1d1d"/>
            <stop offset="100%" stop-color="#140305"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#g)"/>
      </svg>`)
  },
  {
    id: 'magenta_pop',
    name: 'Cast Cyber Magenta',
    swatch: 'linear-gradient(135deg,#ec4899,#9d174d,#2e1065)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="g" cx="50%" cy="42%" r="68%">
            <stop offset="0%" stop-color="#f43f5e"/>
            <stop offset="48%" stop-color="#db2777"/>
            <stop offset="100%" stop-color="#2e1065"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#g)"/>
      </svg>`)
  },
  {
    id: 'cyan_gold_aura',
    name: 'Elemental Cyan & Gold',
    swatch: 'linear-gradient(135deg,#0284c7,#0f172a,#f59e0b)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="bg" cx="50%" cy="44%" r="70%">
            <stop offset="0%" stop-color="#0ea5e9"/>
            <stop offset="45%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#bg)"/>
      </svg>`)
  },
  {
    id: 'hyper_violet_plasma',
    name: 'Hyper Violet Plasma',
    swatch: 'linear-gradient(135deg,#a855f7,#ec4899,#0f0720)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="g" cx="50%" cy="42%" r="68%">
            <stop offset="0%" stop-color="#d946ef"/>
            <stop offset="45%" stop-color="#6b21a8"/>
            <stop offset="100%" stop-color="#090514"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#g)"/>
      </svg>`)
  },
  {
    id: 'emerald_lightning',
    name: 'Jade Tempest',
    swatch: 'linear-gradient(135deg,#10b981,#064e3b,#021712)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="g" cx="50%" cy="45%" r="66%">
            <stop offset="0%" stop-color="#10b981"/>
            <stop offset="50%" stop-color="#065f46"/>
            <stop offset="100%" stop-color="#021712"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#g)"/>
      </svg>`)
  },
  {
    id: 'amber_shonen',
    name: 'Solar Gold Burst',
    swatch: 'linear-gradient(135deg,#f59e0b,#78350f,#09090b)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="g" cx="50%" cy="44%" r="64%">
            <stop offset="0%" stop-color="#f59e0b"/>
            <stop offset="55%" stop-color="#78350f"/>
            <stop offset="100%" stop-color="#09090b"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#g)"/>
      </svg>`)
  },
  {
    id: 'obsidian_halftone',
    name: 'Obsidian Dark',
    swatch: 'linear-gradient(135deg,#27272a,#09090b)',
    url: makeSvgPreset(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700">
        <defs>
          <radialGradient id="g" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stop-color="#27272a"/>
            <stop offset="100%" stop-color="#09090b"/>
          </radialGradient>
        </defs>
        <rect width="500" height="700" fill="url(#g)"/>
      </svg>`)
  }
];

export const normalizeRarity = (r?: string): CardRarity => {
  if (r === 'ultra_rare' || r === 'secret_foil') return 'ultra_rare';
  if (r === 'rare') return 'rare';
  return 'common';
};

export const RARITY_META: Record<
  CardRarity,
  {
    label: string;
    shortLabel: string;
    outerShell: string;
    panelGlow: string;
    badgeBg: string;
    text: string;
    glowRgb: string;
    pipCount: number;
  }
> = {
  common: {
    label: 'COMMON',
    shortLabel: 'CMN',
    outerShell: 'ring-1 ring-white/15',
    panelGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.75)]',
    badgeBg: 'bg-gradient-to-r from-slate-200 to-sky-300 text-black border border-black',
    text: 'text-sky-200',
    glowRgb: '56,189,248',
    pipCount: 1
  },
  rare: {
    label: 'RARE',
    shortLabel: 'RARE',
    outerShell: 'ring-1 ring-purple-400/35',
    panelGlow: 'shadow-[0_0_30px_rgba(168,85,247,0.75),0_12px_28px_rgba(0,0,0,0.8)]',
    badgeBg: 'bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white border border-purple-300',
    text: 'text-purple-300',
    glowRgb: '192,132,252',
    pipCount: 2
  },
  ultra_rare: {
    label: 'ULTRA RARE',
    shortLabel: 'ULTRA',
    outerShell: 'ring-1 ring-amber-300/45',
    panelGlow: 'shadow-[0_0_40px_rgba(250,204,21,0.85),0_0_18px_rgba(245,158,11,0.65)]',
    badgeBg:
      'bg-gradient-to-r from-yellow-200 via-amber-400 to-yellow-300 text-black border border-black',
    text: 'text-yellow-300',
    glowRgb: '250,204,21',
    pipCount: 4
  }
};

const ULTRA_EMBER_PARTICLES: {
  left: string;
  top: string;
  dx: string;
  dy: string;
  size: number;
  dur: string;
  delay: string;
}[] = [
  { left: '0%', top: '18%', dx: '-22px', dy: '-22px', size: 3.5, dur: '2.4s', delay: '0s' },
  { left: '-1%', top: '42%', dx: '-28px', dy: '-14px', size: 2.5, dur: '2.9s', delay: '0.7s' },
  { left: '0%', top: '68%', dx: '-24px', dy: '-28px', size: 4, dur: '2.6s', delay: '1.3s' },
  { left: '0%', top: '88%', dx: '-18px', dy: '-18px', size: 3, dur: '2.2s', delay: '0.4s' },
  { left: '99%', top: '14%', dx: '22px', dy: '-20px', size: 3.5, dur: '2.5s', delay: '0.3s' },
  { left: '100%', top: '38%', dx: '28px', dy: '-16px', size: 3, dur: '2.8s', delay: '1.1s' },
  { left: '99%', top: '62%', dx: '24px', dy: '-24px', size: 4, dur: '2.3s', delay: '0.6s' },
  { left: '99%', top: '85%', dx: '20px', dy: '-15px', size: 2.5, dur: '2.7s', delay: '1.6s' },
  { left: '22%', top: '0%', dx: '-12px', dy: '-26px', size: 3.5, dur: '2.4s', delay: '0.2s' },
  { left: '52%', top: '-1%', dx: '6px', dy: '-30px', size: 4, dur: '2.7s', delay: '0.9s' },
  { left: '78%', top: '0%', dx: '14px', dy: '-24px', size: 3, dur: '2.3s', delay: '1.4s' },
  { left: '20%', top: '99%', dx: '-14px', dy: '18px', size: 3, dur: '2.6s', delay: '0.5s' },
  { left: '50%', top: '100%', dx: '4px', dy: '22px', size: 3.5, dur: '2.9s', delay: '1.2s' },
  { left: '80%', top: '99%', dx: '16px', dy: '18px', size: 2.5, dur: '2.4s', delay: '1.8s' }
];

const UltraChasePlasmaAura: React.FC<{
  intensity: number;
  colorId?: UltraAuraColorId;
  compact?: boolean;
  layerMode: 'back' | 'rim';
}> = ({ intensity, colorId = 'gold', compact = false, layerMode }) => {
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const filterId = `sam-plasma-turb-${safeUid}`;
  const gradId = `sam-plasma-grad-${safeUid}`;

  const norm = Math.max(0, Math.min(1, intensity / 100));
  if (norm <= 0.01) return null;

  const palette =
    ULTRA_AURA_COLOR_PRESETS.find(c => c.id === colorId) || ULTRA_AURA_COLOR_PRESETS[0];

  if (layerMode === 'back') {
    const outerSpread = Math.round((compact ? 16 : 34) * (0.55 + norm * 0.65));
    const innerSpread = Math.round((compact ? 8 : 16) * (0.55 + norm * 0.65));
    const rayAlpha = (0.34 * norm).toFixed(2);

    return (
      <div
        aria-hidden="true"
        style={{ zIndex: 2 }}
        className="absolute inset-0 pointer-events-none overflow-visible"
      >
        {!compact && (
          <div
            style={{
              opacity: Number((0.85 * norm).toFixed(2)),
              maskImage: 'radial-gradient(circle at 50% 50%, black 42%, transparent 74%)',
              WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 42%, transparent 74%)'
            }}
            className="absolute -inset-[20%] overflow-hidden pointer-events-none"
          >
            <div
              style={{
                animation: 'samUltraRaysSpin 22s linear infinite',
                background: `repeating-conic-gradient(from 0deg at 50% 50%, rgba(${palette.rgb}, ${rayAlpha}) 0deg 7deg, transparent 7deg 18deg, rgba(255,255,255, ${(0.18 * norm).toFixed(2)}) 18deg 21deg, transparent 21deg 30deg)`
              }}
              className="w-full h-full blur-md"
            />
          </div>
        )}

        <div
          style={{
            animation: 'samUltraAuraPulse 2.4s ease-in-out infinite',
            boxShadow: `0 0 ${innerSpread}px 2px rgba(255, 255, 255, ${(0.75 * norm).toFixed(
              2
            )}), 0 0 ${outerSpread}px ${Math.round(outerSpread * 0.22)}px rgba(${palette.rgb}, ${(
              0.92 * norm
            ).toFixed(2)}), 0 0 ${Math.round(outerSpread * 1.7)}px rgba(${palette.rgb}, ${(
              0.55 * norm
            ).toFixed(2)})`
          }}
          className="absolute inset-0 rounded-[14px]"
        />
      </div>
    );
  }

  const emberList =
    compact || IS_LITE_VFX_DEVICE
      ? ULTRA_EMBER_PARTICLES.filter((_, idx) => idx % 3 === 0)
      : ULTRA_EMBER_PARTICLES;
  const dispScale = compact ? 4 + norm * 3.5 : 6 + norm * 6.5;
  const useSvgTurbulence = !IS_LITE_VFX_DEVICE && !compact;

  return (
    <div
      aria-hidden="true"
      style={{
        zIndex: 86,
        opacity: Math.min(1, 0.4 + norm * 0.7)
      }}
      className="absolute inset-0 pointer-events-none overflow-visible"
    >
      <svg
        viewBox="0 0 200 280"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.core} />
            <stop offset="35%" stopColor={palette.mid} />
            <stop offset="70%" stopColor={palette.outer} />
            <stop offset="100%" stopColor={palette.core} />
          </linearGradient>

          {useSvgTurbulence && (
            <filter
              id={filterId}
              x="-35%"
              y="-35%"
              width="170%"
              height="170%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.035 0.055"
                numOctaves={1}
                seed="7"
                result="noise"
              >
                <animate
                  attributeName="baseFrequency"
                  dur="2.8s"
                  values="0.035 0.055;0.052 0.038;0.035 0.055"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={dispScale}
                xChannelSelector="R"
                yChannelSelector="G"
                result="displaced"
              />
              <feGaussianBlur in="displaced" stdDeviation="2.1" result="blurred" />
              <feMerge>
                <feMergeNode in="blurred" />
                <feMergeNode in="displaced" />
              </feMerge>
            </filter>
          )}
        </defs>

        <rect
          x="0.5"
          y="0.5"
          width="199"
          height="279"
          rx="11"
          ry="11"
          fill="none"
          stroke={palette.mid}
          strokeWidth={2.4 + norm * 3.4}
          strokeOpacity={0.92}
          filter={useSvgTurbulence ? `url(#${filterId})` : undefined}
        />

        <rect
          x="0.5"
          y="0.5"
          width="199"
          height="279"
          rx="11"
          ry="11"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={1.9 + norm * 2.2}
          strokeDasharray="68 47"
          strokeLinecap="round"
          filter={useSvgTurbulence ? `url(#${filterId})` : undefined}
          style={{ animation: 'samUltraPerimeterDash 3.1s linear infinite' }}
        />

        <rect
          x="0.75"
          y="0.75"
          width="198.5"
          height="278.5"
          rx="11"
          ry="11"
          fill="none"
          stroke={palette.core}
          strokeWidth={1.1 + norm * 1.2}
          strokeDasharray="34 81"
          strokeLinecap="round"
          filter={useSvgTurbulence ? `url(#${filterId})` : undefined}
          style={{ animation: 'samUltraPerimeterDashReverse 2.3s linear infinite' }}
        />

        <rect
          x="0.5"
          y="0.5"
          width="199"
          height="279"
          rx="11"
          ry="11"
          fill="none"
          stroke={palette.core}
          strokeWidth={1.2 + norm * 0.6}
          strokeOpacity={0.95}
        />
      </svg>

      {emberList.map((p, idx) => (
        <span
          key={idx}
          style={
            {
              left: p.left,
              top: p.top,
              width: `${compact ? Math.max(2, p.size * 0.7) : p.size}px`,
              height: `${compact ? Math.max(2, p.size * 0.7) : p.size}px`,
              backgroundColor: palette.core,
              boxShadow: `0 0 6px 2px ${palette.mid}, 0 0 12px 3px rgba(${palette.rgb}, 0.9)`,
              '--dx': p.dx,
              '--dy': p.dy,
              animation: `samUltraEmberFloat ${p.dur} ease-out ${p.delay} infinite`
            } as React.CSSProperties
          }
          className="absolute rounded-full pointer-events-none"
        />
      ))}
    </div>
  );
};

const normalizeCardLayers = (card: TradingCardItem): CardLayerItem[] => {
  if (Array.isArray(card.layers) && card.layers.length > 0) {
    return card.layers.filter(l => !l.hidden && Boolean(l.image_url));
  }
  if (card.popout_layer_url) {
    return [
      {
        id: 'legacy_popout',
        name: 'Layer 1',
        image_url: card.popout_layer_url,
        x: 50,
        y: 50,
        scale: 104,
        depth: 28,
        break_frame: 'inside',
        shadow_enabled: true,
        shadow_strength: 70,
        aura_enabled: false,
        aura_color: '#ffffff',
        aura_strength: 45
      }
    ];
  }
  return [];
};

const buildPngFilter = (
  shadowEnabled: boolean,
  shadowStrength: number,
  auraEnabled: boolean = false,
  auraColor: string = '#ffffff',
  auraStrength: number = 55,
  unitScale: number = 1
): string => {
  const parts: string[] = [];
  if (auraEnabled && auraStrength > 0) {
    const norm = Math.max(0, Math.min(1, auraStrength / 100));
    const tightBlur = Math.max(1, Math.round((2 + norm * 5) * unitScale));
    const wideBlur = Math.max(3, Math.round((6 + norm * 16) * unitScale));
    parts.push(
      `drop-shadow(0 0 ${tightBlur}px ${auraColor})`,
      `drop-shadow(0 0 ${wideBlur}px ${auraColor})`
    );
  }
  if (shadowEnabled && shadowStrength > 0) {
    const norm = Math.max(0, Math.min(1, shadowStrength / 100));
    const yOff = Math.max(1, Math.round((4 + norm * 12) * unitScale));
    const blur = Math.max(2, Math.round((6 + norm * 18) * unitScale));
    const alpha = (0.25 + norm * 0.7).toFixed(2);
    parts.push(`drop-shadow(0 ${yOff}px ${blur}px rgba(0,0,0,${alpha}))`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
};

export const computeUnifiedStackOrder = (
  layers: CardLayerItem[],
  savedOrder?: string[]
): string[] => {
  const validIds = new Set<string>([
    ...layers.map(l => l.id),
    'title',
    'foil_stamp',
    'series_logo'
  ]);
  const result: string[] = [];
  if (Array.isArray(savedOrder)) {
    for (const id of savedOrder) {
      if (validIds.has(id) && !result.includes(id)) {
        result.push(id);
      }
    }
  }
  if (!result.includes('title')) result.push('title');
  for (const l of layers) {
    if (!result.includes(l.id)) result.push(l.id);
  }
  if (!result.includes('series_logo')) result.push('series_logo');
  if (!result.includes('foil_stamp')) result.push('foil_stamp');
  return result;
};

// ============================================================================
// 3D METALLIC FOIL BOOSTER PACK WRAPPER (FRONT-ONLY + CRISP CYAN-WHITE BLADE TRAIL)
// ============================================================================
export const FoilPackWrapperVisual: React.FC<{
  wrapperUrl: string;
  title?: string;
  ripping?: boolean;
  cutProgress?: number;
  showSwipeHint?: boolean;
  showTearGuide?: boolean;
  interactivePan?: boolean;
  onPanMove?: (deltaXPercent: number, deltaYPercent: number) => void;
  onRipYChange?: (nextRipY: number) => void;
}> = ({
  wrapperUrl,
  title = 'Booster Pack',
  ripping = false,
  cutProgress = 0,
  showSwipeHint = false,
  showTearGuide = false,
  interactivePan = false,
  onPanMove,
  onRipYChange
}) => {
  const { cleanUrl, crop } = parseWrapperUrlCrop(wrapperUrl);
  const [glare, setGlare] = useState({ gx: 36, gy: 30, rx: 0, ry: 0 });
  const [draggingRip, setDraggingRip] = useState(false);
  const draggingArtRef = useRef<{ startX: number; startY: number } | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const ripPct = Math.max(8, Math.min(35, crop.ripY ?? 15));
  const bodyPct = 100 - ripPct;
  const topInnerHeightPct = (100 / ripPct) * 100;
  const bottomInnerHeightPct = (100 / bodyPct) * 100;
  const bottomOffsetTopPct = -((ripPct / bodyPct) * 100);

  const handleArtPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactivePan || !onPanMove || draggingRip) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    draggingArtRef.current = { startX: e.clientX, startY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();

    if (draggingRip && onRipYChange) {
      const relY = ((e.clientY - rect.top) / rect.height) * 100;
      const clampedRip = Math.max(8, Math.min(35, Math.round(relY * 10) / 10));
      onRipYChange(clampedRip);
      return;
    }

    if (interactivePan && draggingArtRef.current && onPanMove) {
      const dxPx = e.clientX - draggingArtRef.current.startX;
      const dyPx = e.clientY - draggingArtRef.current.startY;
      draggingArtRef.current = { startX: e.clientX, startY: e.clientY };
      const scaleSensitivity = 120 / Math.max(100, crop.zoom);
      onPanMove(
        (-dxPx / rect.width) * 100 * scaleSensitivity,
        (-dyPx / rect.height) * 100 * scaleSensitivity
      );
      return;
    }

    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setGlare({
      gx: Math.round(nx * 100),
      gy: Math.round(ny * 100),
      rx: -(ny - 0.5) * 10,
      ry: (nx - 0.5) * 12
    });
  };

  const handlePointerUpOrLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingArtRef.current) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      draggingArtRef.current = null;
    }
    if (draggingRip) {
      setDraggingRip(false);
    }
    setGlare({ gx: 36, gy: 30, rx: 0, ry: 0 });
  };

  const zoomScale = Math.max(1, crop.zoom / 100);
  const imgStyle: React.CSSProperties = {
    objectPosition: `${crop.x}% ${crop.y}%`,
    transformOrigin: `${crop.x}% ${crop.y}%`,
    transform: `scale(${zoomScale})`
  };

  const foilMapCropStyle: React.CSSProperties = {
    objectPosition: '50% 50%',
    transformOrigin: '50% 50%',
    transform: 'scale(1.33, 1.16)'
  };

  const render3DFoilTextureOverlay = () => (
    <>
      <img
        src={FOIL_WRAPPER_3D_MAP_URL}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{
          ...foilMapCropStyle,
          filter: 'grayscale(1) contrast(1.45) brightness(1.08)'
        }}
        className="absolute inset-0 w-full h-full object-fill mix-blend-soft-light opacity-70 pointer-events-none select-none"
      />
      <img
        src={FOIL_WRAPPER_3D_MAP_URL}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{
          ...foilMapCropStyle,
          filter: 'grayscale(1) contrast(2.1) brightness(0.65)'
        }}
        className="absolute inset-0 w-full h-full object-fill mix-blend-screen opacity-28 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.24) 3.5%, transparent 11%, transparent 89%, rgba(255,255,255,0.2) 96.5%, rgba(0,0,0,0.36) 100%)'
        }}
        className="absolute inset-0 pointer-events-none"
      />
    </>
  );

  return (
    <div
      ref={boxRef}
      onPointerDown={handleArtPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrLeave}
      onPointerLeave={handlePointerUpOrLeave}
      style={{ perspective: '1050px' }}
      className={`relative w-full aspect-[2.4/3.6] select-none ${
        draggingRip
          ? 'cursor-ns-resize'
          : interactivePan
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-pointer'
      }`}
    >
      <style>{`
        @keyframes samFoilSweep {
          0% { transform: translateX(-160%) skewX(-24deg); }
          52%, 100% { transform: translateX(240%) skewX(-24deg); }
        }
        @keyframes samRazorNeedleSlashWhip {
          0% {
            transform: translateY(-50%) scaleX(0.04);
            transform-origin: left center;
            opacity: 0.95;
          }
          42% {
            transform: translateY(-50%) scaleX(1);
            transform-origin: left center;
            opacity: 1;
          }
          43% {
            transform: translateY(-50%) scaleX(1);
            transform-origin: right center;
            opacity: 1;
          }
          100% {
            transform: translateY(-50%) scaleX(0.02);
            transform-origin: right center;
            opacity: 0;
          }
        }
        @keyframes samTopCrimpFlyOff {
          0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 1; }
          18% { transform: translate3d(12px, -12px, 24px) rotate(5deg); opacity: 1; }
          100% { transform: translate3d(165px, -135px, 44px) rotate(30deg); opacity: 0; }
        }
        @keyframes samBottomPouchSlideDown {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
          18% { transform: translate3d(0, 10px, 0) scale(1.015); opacity: 1; }
          100% { transform: translate3d(0, 122%, 0) scale(0.96); opacity: 0; }
        }
        @keyframes samSwipeGuidePulse {
          0%, 100% { transform: translateX(-38%); opacity: 0.3; }
          50% { transform: translateX(38%); opacity: 0.9; }
        }
      `}</style>

      <div
        style={{
          transform: interactivePan
            ? 'none'
            : `rotateX(${glare.rx}deg) rotateY(${glare.ry}deg)`,
          transition: 'transform 0.16s ease-out',
          filter: 'drop-shadow(0 22px 36px rgba(0,0,0,0.72))'
        }}
        className="relative w-full h-full overflow-visible"
      >
        {!ripping && cutProgress > 1 && (
          <div
            style={{ top: `${ripPct}%` }}
            className="absolute -inset-x-3 h-4 -translate-y-1/2 z-50 pointer-events-none flex items-center"
          >
            <svg
              viewBox="0 0 400 16"
              preserveAspectRatio="none"
              style={{ width: `${Math.min(100, cutProgress)}%` }}
              className="h-3.5 overflow-visible"
            >
              <path
                d="M 0,8 Q 200,4.8 400,8 Q 200,11.2 0,8 Z"
                fill="#38bdf8"
                style={{ filter: 'blur(2.2px)' }}
              />
              <path
                d="M 2,8 Q 200,6.2 400,8 Q 200,9.8 2,8 Z"
                fill="#bae6fd"
                style={{ filter: 'blur(0.7px)' }}
              />
              <path d="M 4,8 Q 200,7.1 400,8 Q 200,8.9 4,8 Z" fill="#ffffff" />
              <ellipse
                cx="398"
                cy="8"
                rx="6"
                ry="1.6"
                fill="#ffffff"
                style={{ filter: 'drop-shadow(0 0 5px #38bdf8)' }}
              />
            </svg>
          </div>
        )}

        {ripping && (
          <div
            style={{
              top: `${ripPct}%`,
              animation: 'samRazorNeedleSlashWhip 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
            className="absolute -inset-x-10 h-4 z-50 pointer-events-none flex items-center overflow-visible"
          >
            <svg
              viewBox="0 0 500 16"
              preserveAspectRatio="none"
              className="w-full h-3.5 overflow-visible"
            >
              <path
                d="M 0,8 Q 250,4.6 500,8 Q 250,11.4 0,8 Z"
                fill="#38bdf8"
                style={{ filter: 'blur(2.4px)' }}
              />
              <path
                d="M 8,8 Q 250,6.1 492,8 Q 250,9.9 8,8 Z"
                fill="#bae6fd"
                style={{ filter: 'blur(0.8px)' }}
              />
              <path d="M 14,8 Q 250,7.1 486,8 Q 250,8.9 14,8 Z" fill="#ffffff" />
            </svg>
          </div>
        )}

        <div
          style={{
            height: `${ripPct}%`,
            clipPath: TOP_FOIL_ZIGZAG_CLIP,
            animation: ripping
              ? 'samTopCrimpFlyOff 0.56s cubic-bezier(0.22, 1, 0.36, 1) 0.06s forwards'
              : undefined
          }}
          className="absolute inset-x-0 top-0 overflow-hidden rounded-t-[4px] z-20 bg-zinc-900"
        >
          <div
            style={{ top: '0%', height: `${topInnerHeightPct}%` }}
            className="absolute inset-x-0 overflow-hidden bg-zinc-950"
          >
            <img
              src={cleanUrl}
              alt=""
              draggable={false}
              style={imgStyle}
              className="w-full h-full object-cover pointer-events-none select-none"
            />
            {render3DFoilTextureOverlay()}
          </div>

          {crop.sheen && (
            <div
              className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-55"
              style={{
                background: `radial-gradient(circle at ${glare.gx}% ${glare.gy}%, rgba(255,255,255,0.9) 0%, rgba(250,204,21,0.28) 34%, rgba(56,189,248,0.22) 60%, transparent 82%)`
              }}
            />
          )}

          <div
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.45) 100%)'
            }}
            className="absolute bottom-0 inset-x-0 h-[1px] opacity-75 pointer-events-none"
          />
          <div className="absolute -left-1 bottom-0 translate-y-1/2 w-2 h-1.5 bg-black/95 rotate-45 pointer-events-none" />
          <div className="absolute -right-1 bottom-0 translate-y-1/2 w-2 h-1.5 bg-black/95 rotate-45 pointer-events-none" />
        </div>

        <div
          style={{
            top: `${ripPct}%`,
            clipPath: BOTTOM_FOIL_ZIGZAG_CLIP,
            animation: ripping
              ? 'samBottomPouchSlideDown 0.6s cubic-bezier(0.32, 0, 0.2, 1) 0.09s forwards'
              : undefined
          }}
          className="absolute inset-x-0 bottom-0 overflow-hidden rounded-b-[4px] bg-zinc-950 z-10"
        >
          <div
            style={{
              top: `${bottomOffsetTopPct}%`,
              height: `${bottomInnerHeightPct}%`
            }}
            className="absolute inset-x-0 overflow-hidden"
          >
            <img
              src={cleanUrl}
              alt={title}
              draggable={false}
              style={imgStyle}
              className="w-full h-full object-cover pointer-events-none select-none"
            />
            {render3DFoilTextureOverlay()}
          </div>

          {crop.sheen && (
            <>
              <div
                className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-55"
                style={{
                  background: `radial-gradient(circle at ${glare.gx}% ${glare.gy}%, rgba(255,255,255,0.85) 0%, rgba(253,224,71,0.26) 26%, rgba(236,72,153,0.18) 48%, rgba(56,189,248,0.22) 68%, transparent 86%)`
                }}
              />
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div
                  style={{
                    animation: 'samFoilSweep 4.6s ease-in-out infinite',
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 32%, rgba(255,255,255,0.48) 50%, rgba(254,240,138,0.16) 66%, transparent 100%)'
                  }}
                  className="w-1/2 h-full mix-blend-overlay"
                />
              </div>
            </>
          )}
        </div>

        {showSwipeHint && !ripping && cutProgress <= 1 && (
          <div
            style={{ top: `${ripPct}%` }}
            className="absolute inset-x-2 h-3 -translate-y-1/2 z-30 pointer-events-none overflow-hidden flex items-center"
          >
            <div className="w-full h-[1px] bg-white/25 relative">
              <div
                style={{ animation: 'samSwipeGuidePulse 2.1s ease-in-out infinite' }}
                className="absolute inset-y-0 left-1/4 right-1/4 h-[1.5px] -top-[0.25px] rounded-full bg-gradient-to-r from-transparent via-sky-200 to-transparent shadow-[0_0_8px_1px_#38bdf8]"
              />
            </div>
          </div>
        )}

        {showTearGuide && (
          <div
            style={{ top: `${ripPct}%` }}
            onPointerDown={e => {
              if (!onRipYChange) return;
              e.stopPropagation();
              e.preventDefault();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              setDraggingRip(true);
            }}
            onPointerUp={e => {
              e.stopPropagation();
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {}
              setDraggingRip(false);
            }}
            className="absolute inset-x-0 -translate-y-1/2 h-7 z-40 flex items-center justify-end pr-1.5 cursor-ns-resize group"
          >
            <div
              className={`absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] transition-colors ${
                draggingRip
                  ? 'bg-white shadow-[0_0_8px_#38bdf8]'
                  : 'bg-[#fe9a00]/80 group-hover:bg-white'
              }`}
            />
            <span
              className={`relative px-2 py-0.5 rounded-md border text-[8px] font-black uppercase tracking-wider shadow-lg transition-transform ${
                draggingRip
                  ? 'bg-[#fe9a00] text-black border-white scale-105'
                  : 'bg-black/90 text-[#fe9a00] border-[#fe9a00] group-hover:bg-[#fe9a00] group-hover:text-black'
              }`}
            >
              ↕ ✂ Rip Line ({Math.round(ripPct)}%)
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 1. COMMON & RARE TRANSITION: 2D ANIME DIAGONAL FLAME SLASH
// ============================================================================
const CommonRareFlameSlashTransition: React.FC<{ isRare: boolean }> = ({ isRare }) => {
  const emberShards = [
    { left: '14%', top: '76%', dx: '65px', dy: '-58px', rot: '-28deg', delay: '180ms', scale: 1.1 },
    { left: '32%', top: '62%', dx: '88px', dy: '-74px', rot: '-38deg', delay: '200ms', scale: 0.9 },
    { left: '48%', top: '48%', dx: '95px', dy: '-82px', rot: '-32deg', delay: '215ms', scale: 1.25 },
    { left: '64%', top: '34%', dx: '82px', dy: '-68px', rot: '-42deg', delay: '235ms', scale: 1.0 },
    { left: '24%', top: '42%', dx: '72px', dy: '-62px', rot: '-25deg', delay: '210ms', scale: 0.85 },
    { left: '72%', top: '58%', dx: '92px', dy: '-78px', rot: '-35deg', delay: '225ms', scale: 1.15 },
    { left: '54%', top: '72%', dx: '76px', dy: '-64px', rot: '-30deg', delay: '250ms', scale: 0.95 },
    { left: '80%', top: '24%', dx: '70px', dy: '-55px', rot: '-36deg', delay: '260ms', scale: 0.8 }
  ];

  return (
    <div
      aria-hidden="true"
      className="absolute -inset-16 z-50 pointer-events-none overflow-visible flex items-center justify-center"
    >
      <div
        style={{ transform: 'rotate(-36deg)' }}
        className="relative w-[220%] h-[190%] flex items-center justify-center overflow-visible"
      >
        <svg
          viewBox="0 0 600 360"
          className="w-full h-full overflow-visible"
          style={{
            animation: `samAnimeDiagonalFlameSlash ${
              isRare ? '0.68s' : '0.56s'
            } cubic-bezier(0.16, 1, 0.3, 1) forwards`,
            filter: IS_LITE_VFX_DEVICE
              ? undefined
              : isRare
              ? 'drop-shadow(0 0 24px rgba(249,115,22,0.95)) drop-shadow(0 0 42px rgba(239,68,68,0.8))'
              : 'drop-shadow(0 0 18px rgba(249,115,22,0.9))'
          }}
        >
          <path
            d="M -60,195 Q 110,75 310,110 L 580,55 L 475,145 L 635,135 L 485,205 L 610,235 L 340,265 Q 130,305 -60,195 Z"
            fill="#ea580c"
          />
          <path
            d="M -40,192 Q 130,108 320,132 L 560,88 L 445,160 L 595,162 L 440,208 L 545,232 L 300,242 Q 120,265 -40,192 Z"
            fill="#fb923c"
          />
          <polygon
            points="-20,188 535,105 405,168 585,172 395,205 505,226 190,218"
            fill="#fef08a"
          />
          <polygon
            points="30,186 490,128 375,174 535,178 360,198"
            fill="#ffffff"
          />
          <polygon points="80,96 365,48 250,92" fill="#fde047" />
          <polygon points="145,282 435,252 305,288" fill="#fde047" />
        </svg>
      </div>

      {emberShards.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 36 24"
          style={
            {
              left: s.left,
              top: s.top,
              '--dx': s.dx,
              '--dy': s.dy,
              '--rot': s.rot,
              transform: `scale(${s.scale})`,
              animation: `samAnimeEmberCrescentFade 0.54s cubic-bezier(0.16, 1, 0.3, 1) ${s.delay} both`
            } as React.CSSProperties
          }
          className="absolute w-9 h-6 overflow-visible"
        >
          <path d="M 2,16 Q 14,2 34,8 Q 21,15 16,22 Q 9,16 2,16 Z" fill="#ef4444" />
          <path d="M 8,14 Q 16,7 27,10 Q 19,14 15,18 Z" fill="#fde047" />
        </svg>
      ))}
    </div>
  );
};

// ============================================================================
// 2. ULTRA RARE TRANSITION: TWIN-CORNER 2D ANIME FIRE ENGULFMENT & BURN-AWAY
// ============================================================================
const UltraRareFireEngulfTransition: React.FC = () => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const turbFilterId = `sam-ultra-engulf-turb-${rawUid}`;

  const lingeringFireWisps = [
    { left: '12%', top: '78%', dx: '-36px', dy: '-95px', size: 44, delay: '300ms' },
    { left: '82%', top: '74%', dx: '42px', dy: '-105px', size: 48, delay: '320ms' },
    { left: '26%', top: '52%', dx: '-28px', dy: '-115px', size: 52, delay: '340ms' },
    { left: '70%', top: '48%', dx: '34px', dy: '-110px', size: 50, delay: '355ms' },
    { left: '48%', top: '64%', dx: '8px', dy: '-125px', size: 58, delay: '330ms' },
    { left: '36%', top: '28%', dx: '-24px', dy: '-85px', size: 42, delay: '380ms' },
    { left: '64%', top: '24%', dx: '28px', dy: '-90px', size: 40, delay: '395ms' },
    { left: '18%', top: '36%', dx: '-40px', dy: '-80px', size: 36, delay: '410ms' },
    { left: '85%', top: '38%', dx: '38px', dy: '-82px', size: 38, delay: '420ms' }
  ];

  return (
    <div
      aria-hidden="true"
      className="absolute -inset-16 z-50 pointer-events-none overflow-visible flex items-center justify-center"
    >
      {!IS_LITE_VFX_DEVICE && (
        <svg width="0" height="0" className="absolute">
          <defs>
            <filter id={turbFilterId} x="-25%" y="-25%" width="150%" height="150%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.022 0.032"
                numOctaves="1"
                seed="11"
                result="noise"
              >
                <animate
                  attributeName="baseFrequency"
                  dur="0.7s"
                  values="0.022 0.032;0.038 0.02;0.022 0.032"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="18"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <svg
        viewBox="0 0 320 420"
        style={{
          filter: IS_LITE_VFX_DEVICE
            ? undefined
            : `url(#${turbFilterId}) drop-shadow(0 0 24px rgba(234,88,12,0.95))`,
          animation: 'samUltraLeftFireSurge 0.96s cubic-bezier(0.22, 1, 0.36, 1) forwards'
        }}
        className="absolute -left-10 -bottom-10 w-[95%] h-[115%] overflow-visible will-change-transform"
      >
        <path
          d="M -30,430 L -30,150 C 25,110 55,165 95,115 C 135,65 185,95 225,45 C 265,95 295,140 310,210 C 325,285 280,365 255,430 Z"
          fill="#450a0a"
        />
        <path
          d="M -20,430 L -20,175 C 30,135 65,175 105,130 C 145,85 180,108 215,68 C 252,115 282,160 292,225 C 302,292 262,368 240,430 Z"
          fill="#ea580c"
        />
        <path
          d="M -10,430 L -10,215 C 35,180 75,205 115,162 C 155,118 182,145 205,112 C 235,155 258,198 264,255 C 270,315 232,378 210,430 Z"
          fill="#fde047"
        />
      </svg>

      <svg
        viewBox="0 0 320 420"
        style={{
          filter: IS_LITE_VFX_DEVICE
            ? undefined
            : `url(#${turbFilterId}) drop-shadow(0 0 24px rgba(234,88,12,0.95))`,
          animation: 'samUltraRightFireSurge 0.96s cubic-bezier(0.22, 1, 0.36, 1) forwards'
        }}
        className="absolute -right-10 -bottom-10 w-[95%] h-[115%] overflow-visible will-change-transform"
      >
        <g transform="translate(320, 0) scale(-1, 1)">
          <path
            d="M -30,430 L -30,140 C 25,100 60,155 105,105 C 145,55 190,88 230,38 C 270,88 298,138 312,208 C 325,285 280,365 255,430 Z"
            fill="#450a0a"
          />
          <path
            d="M -20,430 L -20,168 C 30,128 70,168 110,122 C 150,78 185,102 220,62 C 256,110 284,158 294,222 C 302,292 262,368 240,430 Z"
            fill="#f97316"
          />
          <path
            d="M -10,430 L -10,210 C 35,175 78,200 118,158 C 158,114 186,140 210,106 C 238,150 260,195 266,252 C 270,315 232,378 210,430 Z"
            fill="#fef08a"
          />
        </g>
      </svg>

      <div
        style={{
          background:
            'radial-gradient(circle at 50% 52%, #ffffff 0%, #fef08a 28%, #f97316 58%, #dc2626 78%, transparent 95%)',
          animation: 'samUltraCollisionInfernoFlash 0.76s cubic-bezier(0.16, 1, 0.3, 1) 0.14s both'
        }}
        className="absolute inset-4 rounded-3xl mix-blend-screen"
      />

      <img
        src={VFX_FLARE_ULTRA_RARE_URL}
        alt=""
        draggable={false}
        style={{
          mixBlendMode: 'screen',
          maskImage: RADIAL_VFX_FEATHER_MASK,
          WebkitMaskImage: RADIAL_VFX_FEATHER_MASK,
          animation: 'samUltraFireShockRing 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.18s both'
        }}
        className="absolute w-[235%] h-[235%] max-w-none object-contain select-none"
      />

      {lingeringFireWisps.map((w, idx) => (
        <svg
          key={idx}
          viewBox="0 0 60 60"
          style={
            {
              left: w.left,
              top: w.top,
              width: `${w.size}px`,
              height: `${w.size}px`,
              '--dx': w.dx,
              '--dy': w.dy,
              animation: `samUltraBurnAwayPocket 0.66s cubic-bezier(0.16, 1, 0.3, 1) ${w.delay} both`
            } as React.CSSProperties
          }
          className="absolute overflow-visible"
        >
          <path d="M 30,4 C 46,16 54,30 46,46 C 38,56 18,56 12,44 C 6,30 16,14 30,4 Z" fill="#1c0606" />
          <path d="M 30,8 C 42,18 48,30 41,43 C 35,51 21,50 16,41 C 11,30 19,17 30,8 Z" fill="#f97316" />
          <path d="M 30,16 C 37,24 41,32 36,40 C 32,45 24,45 21,39 C 18,32 23,23 30,16 Z" fill="#fef08a" />
        </svg>
      ))}
    </div>
  );
};

// ============================================================================
// ANIMATED 2D ANIME RARITY FLAMES (1 = Common, 2 = Rare, 4 = Ultra Rare)
// ============================================================================
const SingleAnimatedAnimeFlamePip: React.FC<{
  index: number;
  isUltra: boolean;
}> = ({ index, isUltra }) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const flameFilterId = `sam-rarity-flame-${rawUid}`;

  return (
    <div
      style={{
        animation: `samFlamePipIgniteIn 0.46s cubic-bezier(0.34, 1.56, 0.64, 1) ${
          140 + index * 115
        }ms both`
      }}
      className="relative flex items-center justify-center select-none"
    >
      <span
        className={`absolute -inset-1.5 rounded-full blur-md pointer-events-none ${
          isUltra ? 'bg-amber-400/55' : 'bg-orange-500/45'
        }`}
      />

      <div
        style={{
          transformOrigin: '50% 88%',
          animation: `samFlamePipDance ${0.68 + (index % 3) * 0.11}s ease-in-out ${
            index * 0.13
          }s infinite`
        }}
        className="relative w-7 h-9 sm:w-8 sm:h-10 flex items-center justify-center overflow-visible"
      >
        <span
          style={{
            animation: `samFlameWispRise1 0.85s ease-out ${index * 0.19}s infinite`
          }}
          className="absolute top-0.5 left-1/2 -translate-x-1/2 w-2 h-2.5 rounded-full bg-gradient-to-t from-orange-500 to-red-600 pointer-events-none"
        />
        <span
          style={{
            animation: `samFlameWispRise2 0.95s ease-out ${0.35 + index * 0.17}s infinite`
          }}
          className="absolute top-1 left-1/2 w-1.5 h-2 rounded-full bg-red-500 pointer-events-none"
        />

        <svg
          viewBox="0 0 44 58"
          className="w-full h-full overflow-visible"
        >
          {!IS_LITE_VFX_DEVICE && (
            <defs>
              <filter id={flameFilterId} x="-25%" y="-25%" width="150%" height="150%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.04 0.08"
                  numOctaves="1"
                  seed={5 + index}
                  result="noise"
                >
                  <animate
                    attributeName="baseFrequency"
                    dur="0.55s"
                    values="0.04 0.08;0.06 0.11;0.04 0.08"
                    repeatCount="indefinite"
                  />
                </feTurbulence>
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="3.2"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>
          )}

          <g filter={!IS_LITE_VFX_DEVICE ? `url(#${flameFilterId})` : undefined}>
            <path
              d="M 22,55 C 10,55 4,45 6,33 C 7,25 12,21 11,15 C 15,17 17,20 18,14 C 19,8 24,3 27,1 C 25,8 28,12 31,15 C 34,12 35,9 35,9 C 38,16 39,25 38,34 C 37,46 32,55 22,55 Z"
              fill="#dc2626"
            />
            <path
              d="M 22,54 C 13,54 8,46 9,36 C 10,29 14,25 14,20 C 17,22 19,24 20,18 C 21,13 24,9 26,7 C 25,13 27,17 30,20 C 33,24 35,30 34,37 C 33,47 29,54 22,54 Z"
              fill="#f97316"
            />
            <path
              d="M 22,53 C 15,53 12,47 13,39 C 14,34 17,31 17,27 C 19,29 21,30 22,24 C 23,20 25,18 26,16 C 26,21 28,25 30,29 C 31,33 32,38 31,42 C 30,49 27,53 22,53 Z"
              fill={isUltra ? '#fef08a' : '#facc15'}
            />
            <ellipse
              cx="22"
              cy="46"
              rx="5.5"
              ry="6.5"
              fill="#fef9c3"
              opacity={isUltra ? 0.95 : 0.75}
            />
          </g>
        </svg>
      </div>
    </div>
  );
};

export const RarityFlamePips: React.FC<{ rarity: CardRarity }> = ({ rarity }) => {
  const count = RARITY_META[rarity].pipCount;
  const isUltra = rarity === 'ultra_rare';

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5 pt-1 select-none">
      {Array.from({ length: count }).map((_, idx) => (
        <SingleAnimatedAnimeFlamePip key={idx} index={idx} isUltra={isUltra} />
      ))}
    </div>
  );
};

const AmbientCardSparkleField: React.FC<{ rarity: CardRarity }> = ({ rarity }) => {
  const isUltra = rarity === 'ultra_rare';
  const isRare = rarity === 'rare';
  const baseCount = isUltra ? 18 : isRare ? 12 : 7;
  const count = IS_LITE_VFX_DEVICE ? Math.max(4, Math.ceil(baseCount * 0.5)) : baseCount;
  const col = isUltra ? '#fde047' : isRare ? '#fb923c' : '#f97316';

  return (
    <div aria-hidden="true" className="absolute -inset-10 z-10 pointer-events-none overflow-visible">
      {Array.from({ length: count }).map((_, idx) => {
        const leftPct = 6 + ((idx * 89) % 88);
        const topPct = 10 + ((idx * 53) % 82);
        const delaySec = ((idx * 0.31) % 2.2).toFixed(2);
        const durSec = (2.0 + (idx % 4) * 0.42).toFixed(2);

        return (
          <span
            key={idx}
            style={
              {
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: idx % 2 === 0 ? '4.5px' : '3px',
                height: idx % 2 === 0 ? '4.5px' : '3px',
                backgroundColor: '#fef08a',
                boxShadow: `0 0 8px 2px ${col}, 0 0 14px 3px #dc2626`,
                '--dx': `${(idx % 2 === 0 ? 1 : -1) * (10 + (idx % 3) * 8)}px`,
                '--dy': `-${28 + (idx % 4) * 12}px`,
                animation: `samUltraEmberFloat ${durSec}s ease-out ${delaySec}s infinite`
              } as React.CSSProperties
            }
            className="absolute rounded-full"
          />
        );
      })}
    </div>
  );
};

// ============================================================================
// 1:1 PROPORTIONAL 3D CARD RENDERER (WITH TRUE PHOTOSHOP OVERLAY BLENDING!)
// ============================================================================
export const MarvelSnap3DCard: React.FC<{
  card: TradingCardItem;
  compact?: boolean;
  interactiveDrag?: boolean;
  activeDragTargetId?: string | null;
  onSelectDragTarget?: (id: string) => void;
  onDragTargetMove?: (id: string, nextX: number, nextY: number) => void;
}> = ({
  card,
  compact = false,
  interactiveDrag = false,
  activeDragTargetId = null,
  onSelectDragTarget,
  onDragTargetMove
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0, gx: 50, gy: 50 });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(compact ? 170 : CARD_STUDIO_REF_WIDTH);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const dragStartOffset = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  useEffect(() => {
    return () => {
      if (tiltRafRef.current !== null) cancelAnimationFrame(tiltRafRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.offsetWidth;
      if (w > 20) {
        setStageWidth(prev => (Math.abs(prev - w) > 0.5 ? w : prev));
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateWidth());
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, []);

  const unitScale = Math.max(0.25, stageWidth / CARD_STUDIO_REF_WIDTH);

  const rarity: CardRarity = normalizeRarity(card.rarity);
  const meta = RARITY_META[rarity];
  const visibleLayers = normalizeCardLayers(card);
  const rawCfg = card.title_config || ({} as Partial<CardTitleConfig>);

  const normalizedStampStyle: FoilStampStyle =
    rawCfg.foil_stamp_style === 'gold_foil' ||
    rawCfg.foil_stamp_style === 'silver_foil' ||
    rawCfg.foil_stamp_style === 'holo_foil'
      ? rawCfg.foil_stamp_style
      : 'none';

  const titleCfg: CardTitleConfig = {
    text: rawCfg.text ?? card.name,
    show_text: rawCfg.show_text ?? true,
    x: rawCfg.x ?? 82,
    y: rawCfg.y ?? 50,
    scale: rawCfg.scale ?? 100,
    fill_color: rawCfg.fill_color || '#ffffff',
    name_blend_mode: rawCfg.name_blend_mode || 'overlay',
    name_direction: rawCfg.name_direction || 'up',
    name_opacity: rawCfg.name_opacity ?? 85,
    name_font_id: rawCfg.name_font_id || 'anton',
    title_shadow_enabled: rawCfg.title_shadow_enabled ?? true,
    title_shadow_strength: rawCfg.title_shadow_strength ?? 75,
    title_depth: rawCfg.title_depth ?? 14,
    rarity_glow_id: rawCfg.rarity_glow_id || 'auto',
    rarity_glow_strength:
      rawCfg.rarity_glow_strength ??
      (rarity === 'ultra_rare' ? 90 : rarity === 'rare' ? 75 : 30),
    ultra_aura_enabled: rawCfg.ultra_aura_enabled ?? true,
    ultra_aura_intensity: rawCfg.ultra_aura_intensity ?? 85,
    ultra_aura_color: rawCfg.ultra_aura_color || 'gold',
    foil_mode: rawCfg.foil_mode || 'auto',
    foil_intensity: rawCfg.foil_intensity ?? 65,
    hide_base_bg: rawCfg.hide_base_bg ?? true,
    foil_stamp_enabled: rawCfg.foil_stamp_enabled ?? true,
    foil_stamp_style: normalizedStampStyle,
    foil_stamp_logo_id: rawCfg.foil_stamp_logo_id || 'saturday_am',
    foil_stamp_x: rawCfg.foil_stamp_x ?? 84,
    foil_stamp_y: rawCfg.foil_stamp_y ?? 92,
    foil_stamp_scale: rawCfg.foil_stamp_scale ?? 100,
    foil_stamp_depth: rawCfg.foil_stamp_depth ?? 16,
    stamp_glow_size: rawCfg.stamp_glow_size ?? 0,
    stamp_shadow_size: rawCfg.stamp_shadow_size ?? 6,
    series_logo_url: rawCfg.series_logo_url ?? card.series_logo_url ?? '',
    show_series_logo: rawCfg.show_series_logo ?? false,
    logo_x: rawCfg.logo_x ?? 22,
    logo_y: rawCfg.logo_y ?? 12,
    logo_scale: rawCfg.logo_scale ?? 100,
    logo_depth: rawCfg.logo_depth ?? 16,
    series_logo_glow_enabled: rawCfg.series_logo_glow_enabled ?? false,
    series_logo_glow_size: rawCfg.series_logo_glow_size ?? 8,
    series_logo_glow_color: rawCfg.series_logo_glow_color || '#ffffff',
    series_logo_shadow_enabled: rawCfg.series_logo_shadow_enabled ?? true,
    series_logo_shadow_size: rawCfg.series_logo_shadow_size ?? 6,
    stack_order: rawCfg.stack_order,
    art_vibrancy: rawCfg.art_vibrancy ?? 112
  };

  const isParallaxEnabled = true;
  const isUltraRare = rarity === 'ultra_rare';

  const isUltraPlasmaActive =
    isUltraRare &&
    titleCfg.ultra_aura_enabled !== false &&
    (titleCfg.ultra_aura_intensity ?? 85) > 0;

  const isFoilActive =
    isUltraRare &&
    titleCfg.foil_mode !== 'off' &&
    (titleCfg.foil_intensity ?? 65) > 0;

  const orderedIds = computeUnifiedStackOrder(visibleLayers, titleCfg.stack_order);
  const layerMap = new Map(visibleLayers.map(l => [l.id, l]));

  const resolveRarityGlowShadow = (): string => {
    if (isUltraPlasmaActive) {
      return '0 14px 32px rgba(0,0,0,0.85)';
    }
    const glowId = titleCfg.rarity_glow_id || 'auto';
    const strength = Math.max(0, Math.min(100, titleCfg.rarity_glow_strength ?? 75)) / 100;
    if (glowId === 'none' || strength <= 0.01) {
      return '0 14px 32px rgba(0,0,0,0.75)';
    }
    const rgb =
      glowId === 'auto'
        ? meta.glowRgb
        : RARITY_GLOW_PRESETS.find(g => g.id === glowId)?.rgb || meta.glowRgb;
    const innerBlur = Math.max(2, Math.round(18 * unitScale * strength));
    const outerBlur = Math.max(4, Math.round(42 * unitScale * strength));
    const innerAlpha = (0.45 * strength).toFixed(2);
    const outerAlpha = (0.78 * strength).toFixed(2);
    return `0 0 ${innerBlur}px rgba(${rgb},${innerAlpha}), 0 0 ${outerBlur}px rgba(${rgb},${outerAlpha}), 0 14px 32px rgba(0,0,0,0.8)`;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();

    if (interactiveDrag && draggingId && onDragTargetMove) {
      const rawX = ((e.clientX - rect.left - dragStartOffset.current.dx) / rect.width) * 100;
      const rawY = ((e.clientY - rect.top - dragStartOffset.current.dy) / rect.height) * 100;
      const clampedX = Math.max(-10, Math.min(110, Math.round(rawX * 10) / 10));
      const clampedY = Math.max(-10, Math.min(110, Math.round(rawY * 10) / 10));
      onDragTargetMove(draggingId, clampedX, clampedY);
      return;
    }

    if (interactiveDrag) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (tiltRafRef.current !== null) return;
    tiltRafRef.current = requestAnimationFrame(() => {
      tiltRafRef.current = null;
      const normX = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const normY = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      const centeredX = (normX - 0.5) * 2;
      const centeredY = (normY - 0.5) * 2;

      setTilt({
        rx: -centeredY * (rarity === 'common' ? 9 : 14),
        ry: centeredX * (rarity === 'common' ? 10 : 16),
        px: isParallaxEnabled ? centeredX : 0,
        py: isParallaxEnabled ? centeredY : 0,
        gx: Math.round(normX * 100),
        gy: Math.round(normY * 100)
      });
    });
  };

  const handlePointerLeave = () => {
    setDraggingId(null);
    if (tiltRafRef.current !== null) {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
    }
    setTilt({ rx: 0, ry: 0, px: 0, py: 0, gx: 50, gy: 50 });
  };

  const startLayerDrag = (e: React.PointerEvent, targetId: string, curX: number, curY: number) => {
    if (!interactiveDrag || !stageRef.current) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const rect = stageRef.current.getBoundingClientRect();
    const targetPxX = (curX / 100) * rect.width;
    const targetPxY = (curY / 100) * rect.height;
    dragStartOffset.current = {
      dx: e.clientX - rect.left - targetPxX,
      dy: e.clientY - rect.top - targetPxY
    };
    setDraggingId(targetId);
    if (onSelectDragTarget) onSelectDragTarget(targetId);
  };

  const endLayerDrag = (e: React.PointerEvent) => {
    if (!draggingId) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setDraggingId(null);
  };

  const vibrancyFactor = Math.max(100, Math.min(150, titleCfg.art_vibrancy ?? 112)) / 100;

  const renderArtLayer = (layer: CardLayerItem, stackIndex: number, zBase: number = 10) => {
    const shiftX = isParallaxEnabled ? tilt.px * (layer.depth * 0.42 * unitScale) : 0;
    const shiftY = isParallaxEnabled ? tilt.py * (layer.depth * 0.42 * unitScale) : 0;
    const isSelected = interactiveDrag && activeDragTargetId === layer.id;
    const canDragThis = interactiveDrag && isSelected;
    const shadowOn = layer.shadow_enabled !== false;
    const shadowStr = layer.shadow_strength ?? 65;
    const auraOn = Boolean(layer.aura_enabled);
    const auraCol = layer.aura_color || '#ffffff';
    const auraStr = layer.aura_strength ?? 50;
    const dropFilter = buildPngFilter(shadowOn, shadowStr, auraOn, auraCol, auraStr, unitScale);
    const combinedFilter = `${
      vibrancyFactor !== 1 ? `saturate(${vibrancyFactor}) contrast(1.03) ` : ''
    }${dropFilter !== 'none' ? dropFilter : ''}`.trim();

    return (
      <div
        key={layer.id}
        onPointerDown={e => startLayerDrag(e, layer.id, layer.x, layer.y)}
        onPointerUp={endLayerDrag}
        style={{
          left: `${layer.x}%`,
          top: `${layer.y}%`,
          width: `${layer.scale}%`,
          zIndex: zBase + stackIndex,
          transform: `translate(-50%, -50%) translate3d(${shiftX}px, ${shiftY}px, 0px)`
        }}
        className={`absolute select-none ${
          canDragThis ? 'cursor-move pointer-events-auto' : 'pointer-events-none'
        } ${isSelected ? 'ring-2 ring-[#fe9a00] ring-dashed rounded-lg' : ''}`}
      >
        <img
          src={layer.image_url}
          alt={layer.name}
          decoding="async"
          draggable={false}
          style={{ filter: combinedFilter || 'none' }}
          className="w-full h-auto object-contain select-none"
        />
      </div>
    );
  };

  const renderVerticalName = (stackIndex: number) => {
    if (!titleCfg.show_text || !(titleCfg.text || card.name)) return null;
    const displayTitle = (titleCfg.text || card.name).toUpperCase();
    const tDepth = titleCfg.title_depth ?? 14;
    const shiftX = isParallaxEnabled ? tilt.px * (tDepth * 0.32 * unitScale) : 0;
    const shiftY = isParallaxEnabled ? tilt.py * (tDepth * 0.32 * unitScale) : 0;
    const isSelected = interactiveDrag && activeDragTargetId === 'title';
    const canDragThis = interactiveDrag && isSelected;

    const scaleFactor = Math.max(0.3, (titleCfg.scale || 100) / 100);
    const isBottomToTop = (titleCfg.name_direction || 'up') === 'up';
    const textOpacity = Math.max(0.15, Math.min(1, (titleCfg.name_opacity ?? 85) / 100));
    const blendMode = titleCfg.name_blend_mode || 'overlay';
    const fillCol = titleCfg.fill_color || '#ffffff';
    const shadowOn = titleCfg.title_shadow_enabled !== false;
    const shadowNorm = Math.max(0, Math.min(1, (titleCfg.title_shadow_strength ?? 75) / 100));

    const proportionalFontPx = (74 * unitScale).toFixed(2);
    const strokeW = `${Math.max(0.5, 1.15 * unitScale).toFixed(2)}px`;
    const dropOff = (3 * unitScale).toFixed(2);
    const dropBlur = Math.max(1, Math.round(6 * unitScale * shadowNorm));
    const dropAlpha = (0.78 * shadowNorm).toFixed(2);

    const activeFont =
      CARD_NAME_FONTS.find(f => f.id === titleCfg.name_font_id) || CARD_NAME_FONTS[0];

    const fontStyle: React.CSSProperties = {
      fontFamily: activeFont.family,
      fontSize: `${proportionalFontPx}px`,
      fontWeight: 900,
      fontStyle: activeFont.italic ? 'italic' : 'normal',
      writingMode: 'vertical-rl',
      textOrientation: 'mixed',
      lineHeight: 0.84,
      letterSpacing: activeFont.tracking || '0.04em'
    };

    const baseTransform = `translate(-50%, -50%) translate3d(${shiftX}px, ${shiftY}px, 0px) scale(${scaleFactor})`;
    const sharedPosStyle: React.CSSProperties = {
      left: `${titleCfg.x}%`,
      top: `${titleCfg.y}%`,
      transform: baseTransform
    };

    const cardRadiusStyle = `${Math.max(8, Math.round(14 * unitScale))}px`;

    return (
      <React.Fragment key="title">
        {shadowOn && shadowNorm > 0.01 && (
          <div
            aria-hidden="true"
            style={{ zIndex: 10 + stackIndex, borderRadius: cardRadiusStyle }}
            className="absolute inset-0 overflow-hidden pointer-events-none"
          >
            <div style={sharedPosStyle} className="absolute select-none pointer-events-none">
              <div
                style={{ transform: isBottomToTop ? 'rotate(180deg)' : 'none' }}
                className="whitespace-nowrap"
              >
                <span
                  style={{
                    ...fontStyle,
                    color: 'transparent',
                    WebkitTextStroke: `${strokeW} rgba(0,0,0,${(0.32 * shadowNorm).toFixed(2)})`,
                    filter: `drop-shadow(${dropOff}px ${dropOff}px ${dropBlur}px rgba(0,0,0,${dropAlpha}))`
                  }}
                  className="block uppercase select-none"
                >
                  {displayTitle}
                </span>
              </div>
            </div>
          </div>
        )}

        <div
          aria-hidden="true"
          style={{
            zIndex: 10 + stackIndex,
            borderRadius: cardRadiusStyle,
            mixBlendMode: blendMode,
            opacity: textOpacity
          }}
          className="absolute inset-0 overflow-hidden pointer-events-none"
        >
          <div style={sharedPosStyle} className="absolute select-none pointer-events-none">
            <div
              style={{ transform: isBottomToTop ? 'rotate(180deg)' : 'none' }}
              className="whitespace-nowrap"
            >
              <span style={{ ...fontStyle, color: fillCol }} className="block uppercase select-none">
                {displayTitle}
              </span>
            </div>
          </div>
        </div>

        {blendMode !== 'normal' && (
          <div
            aria-hidden="true"
            style={{
              zIndex: 10 + stackIndex,
              borderRadius: cardRadiusStyle,
              mixBlendMode: blendMode === 'overlay' ? 'soft-light' : blendMode,
              opacity: Number((textOpacity * 0.72).toFixed(2))
            }}
            className="absolute inset-0 overflow-hidden pointer-events-none"
          >
            <div style={sharedPosStyle} className="absolute select-none pointer-events-none">
              <div
                style={{ transform: isBottomToTop ? 'rotate(180deg)' : 'none' }}
                className="whitespace-nowrap"
              >
                <span style={{ ...fontStyle, color: fillCol }} className="block uppercase select-none">
                  {displayTitle}
                </span>
              </div>
            </div>
          </div>
        )}

        <div
          style={{ zIndex: 10 + stackIndex, borderRadius: cardRadiusStyle }}
          className="absolute inset-0 overflow-hidden pointer-events-none"
        >
          <div
            onPointerDown={e => startLayerDrag(e, 'title', titleCfg.x, titleCfg.y)}
            onPointerUp={endLayerDrag}
            style={sharedPosStyle}
            className={`absolute select-none ${
              canDragThis ? 'cursor-move pointer-events-auto' : 'pointer-events-none'
            } ${isSelected ? 'ring-2 ring-[#fe9a00] ring-dashed rounded-lg p-1' : ''}`}
          >
            <div
              style={{ transform: isBottomToTop ? 'rotate(180deg)' : 'none' }}
              className="whitespace-nowrap"
            >
              <span
                style={{ ...fontStyle, color: 'transparent' }}
                className="block uppercase select-none"
              >
                {displayTitle}
              </span>
            </div>
          </div>
        </div>
      </React.Fragment>
    );
  };

  const renderLogoStamp = (
    targetId: 'foil_stamp' | 'series_logo',
    stackIndex: number
  ) => {
    const isSatAm = targetId === 'foil_stamp';
    if (isSatAm && titleCfg.foil_stamp_enabled === false) return null;
    if (!isSatAm && !titleCfg.show_series_logo) return null;

    const selectedBrandLogo =
      CARD_BRAND_LOGO_PRESETS.find(l => l.id === titleCfg.foil_stamp_logo_id) ||
      CARD_BRAND_LOGO_PRESETS[0];
    const stampUrl = isSatAm ? selectedBrandLogo.url : titleCfg.series_logo_url || '';
    const hasImage = Boolean(stampUrl);

    const sx = isSatAm ? (titleCfg.foil_stamp_x ?? 84) : (titleCfg.logo_x ?? 22);
    const sy = isSatAm ? (titleCfg.foil_stamp_y ?? 92) : (titleCfg.logo_y ?? 12);
    const sScale = Math.max(
      0.3,
      ((isSatAm ? titleCfg.foil_stamp_scale : titleCfg.logo_scale) || 100) / 100
    );
    const sDepth = isSatAm ? (titleCfg.foil_stamp_depth ?? 16) : (titleCfg.logo_depth ?? 16);
    const shiftX = isParallaxEnabled ? tilt.px * (sDepth * 0.35 * unitScale) : 0;
    const shiftY = isParallaxEnabled ? tilt.py * (sDepth * 0.35 * unitScale) : 0;
    const isSelected = interactiveDrag && activeDragTargetId === targetId;
    const canDragThis = interactiveDrag && isSelected;

    const styleMode: FoilStampStyle = titleCfg.foil_stamp_style || 'none';
    const isMaskedFoil = styleMode !== 'none';

    const glowPx = isSatAm
      ? Math.max(0, Number(titleCfg.stamp_glow_size ?? 0))
      : titleCfg.series_logo_glow_enabled
      ? Math.max(0, Number(titleCfg.series_logo_glow_size ?? 8))
      : 0;
    const shadowPx = isSatAm
      ? Math.max(0, Number(titleCfg.stamp_shadow_size ?? 6))
      : titleCfg.series_logo_shadow_enabled !== false
      ? Math.max(0, Number(titleCfg.series_logo_shadow_size ?? 6))
      : 0;
    const glowColor = isSatAm
      ? styleMode === 'gold_foil'
        ? 'rgba(250,204,21,0.9)'
        : styleMode === 'silver_foil'
        ? 'rgba(226,232,240,0.9)'
        : styleMode === 'holo_foil'
        ? 'rgba(56,189,248,0.9)'
        : 'rgba(255,255,255,0.85)'
      : titleCfg.series_logo_glow_color || '#ffffff';

    const filterParts: string[] = [];
    if (glowPx > 0) {
      const scaledGlow = Math.max(1, Math.round(glowPx * unitScale));
      filterParts.push(`drop-shadow(0 0 ${scaledGlow}px ${glowColor})`);
    }
    if (shadowPx > 0) {
      const scaledShadow = Math.max(1, Math.round(shadowPx * unitScale));
      filterParts.push(
        `drop-shadow(0 ${Math.max(1, Math.round(scaledShadow * 0.4))}px ${scaledShadow}px rgba(0,0,0,0.9))`
      );
    }
    const combinedLogoFilter = filterParts.length > 0 ? filterParts.join(' ') : 'none';

    const foilBg =
      styleMode === 'gold_foil'
        ? `linear-gradient(125deg, #b45309 0%, #fde047 ${Math.max(15, tilt.gx - 12)}%, #fffbeb ${tilt.gx}%, #f59e0b ${Math.min(90, tilt.gx + 18)}%, #92400e 100%)`
        : styleMode === 'silver_foil'
        ? `linear-gradient(125deg, #64748b 0%, #f1f5f9 ${Math.max(15, tilt.gx - 12)}%, #ffffff ${tilt.gx}%, #94a3b8 ${Math.min(90, tilt.gx + 18)}%, #475569 100%)`
        : `linear-gradient(125deg, #fde047 0%, #38bdf8 ${Math.max(15, tilt.gx - 10)}%, #f472b6 ${tilt.gx}%, #a855f7 ${Math.min(90, tilt.gx + 15)}%, #fef08a 100%)`;

    const logoHeightPx = ((isSatAm ? 28 : 48) * unitScale).toFixed(2);
    const logoMaxWidthPx = ((isSatAm ? 82 : 120) * unitScale).toFixed(2);
    const cardRadiusStyle = `${Math.max(8, Math.round(14 * unitScale))}px`;

    return (
      <div
        key={targetId}
        style={{ zIndex: 88 + stackIndex, borderRadius: cardRadiusStyle }}
        className="absolute inset-0 overflow-hidden pointer-events-none"
      >
        <div
          onPointerDown={e => startLayerDrag(e, targetId, sx, sy)}
          onPointerUp={endLayerDrag}
          style={{
            left: `${sx}%`,
            top: `${sy}%`,
            transform: `translate(-50%, -50%) translate3d(${shiftX}px, ${shiftY}px, 0px) scale(${sScale})`
          }}
          className={`absolute select-none ${
            canDragThis ? 'cursor-move pointer-events-auto' : 'pointer-events-none'
          } ${isSelected ? 'ring-2 ring-[#fe9a00] ring-dashed rounded-md p-1' : ''}`}
        >
          {!hasImage ? (
            <span
              style={{
                filter: combinedLogoFilter,
                fontSize: `${Math.max(7, 12 * unitScale).toFixed(1)}px`
              }}
              className="inline-block font-black italic uppercase tracking-wider text-white bg-black/70 border border-white/30 rounded px-2 py-0.5 whitespace-nowrap"
            >
              {card.series_title || 'SERIES LOGO'}
            </span>
          ) : (
            <div className="relative inline-block" style={{ filter: combinedLogoFilter }}>
              <img
                src={stampUrl}
                alt={isSatAm ? selectedBrandLogo.label : card.series_title || 'Series Logo'}
                decoding="async"
                draggable={false}
                style={{
                  height: `${logoHeightPx}px`,
                  maxWidth: `${logoMaxWidthPx}px`,
                  filter:
                    styleMode === 'silver_foil'
                      ? 'saturate(0.15) brightness(1.18) contrast(1.12)'
                      : styleMode === 'gold_foil'
                      ? 'sepia(0.55) saturate(1.7) brightness(1.08) contrast(1.08)'
                      : 'none'
                }}
                className="w-auto object-contain select-none block"
              />

              {isMaskedFoil && (
                <div
                  aria-hidden="true"
                  style={{
                    background: foilBg,
                    WebkitMaskImage: `url('${stampUrl}')`,
                    WebkitMaskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskImage: `url('${stampUrl}')`,
                    maskSize: 'contain',
                    maskRepeat: 'no-repeat',
                    maskPosition: 'center',
                    opacity: styleMode === 'holo_foil' ? 0.72 : 0.58
                  }}
                  className="absolute inset-0 pointer-events-none mix-blend-color-dodge"
                />
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const bgZoom = Math.max(1.02, Number(card.bg_zoom || 104) / 100);
  const cardRadiusStyle = `${Math.max(8, Math.round(14 * unitScale))}px`;

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: '1100px' }}
      className="relative w-full aspect-[2.5/3.5] p-[2.5%] select-none overflow-visible"
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition:
            tilt.rx === 0 && tilt.ry === 0
              ? 'transform 0.45s cubic-bezier(0.22,1,0.36,1)'
              : 'transform 0.07s ease-out'
        }}
        className="relative w-full h-full overflow-visible will-change-transform"
      >
        {isUltraPlasmaActive && (
          <UltraChasePlasmaAura
            intensity={titleCfg.ultra_aura_intensity ?? 85}
            colorId={titleCfg.ultra_aura_color || 'gold'}
            compact={compact}
            layerMode="back"
          />
        )}

        {(() => {
          const layerUrlsSet = new Set(visibleLayers.map(l => l.image_url));
          const hasDedicatedBaseBg =
            Boolean(card.front_image_url) &&
            (!layerUrlsSet.has(card.front_image_url) || visibleLayers.length === 0);
          const baseArtUrl = hasDedicatedBaseBg
            ? card.front_image_url
            : SLEEK_BG_PRESETS[0].url;

          return (
            <div
              style={{
                boxShadow: resolveRarityGlowShadow(),
                borderRadius: cardRadiusStyle,
                zIndex: 4
              }}
              className="absolute inset-0 overflow-hidden bg-zinc-950"
            >
              {baseArtUrl && (
                <img
                  src={baseArtUrl}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  style={{
                    filter:
                      vibrancyFactor !== 1
                        ? `saturate(${vibrancyFactor}) contrast(1.03)`
                        : undefined,
                    transform: `scale(${Math.max(1.08, bgZoom)})`
                  }}
                  className="w-full h-full object-cover pointer-events-none select-none"
                />
              )}
            </div>
          );
        })()}

        <div style={{ zIndex: 10 }} className="absolute inset-0 overflow-visible pointer-events-none">
          {orderedIds.map((itemId, stackIdx) => {
            if (itemId === 'title') return renderVerticalName(stackIdx);
            if (itemId === 'foil_stamp') return renderLogoStamp('foil_stamp', stackIdx);
            if (itemId === 'series_logo') return renderLogoStamp('series_logo', stackIdx);
            const layer = layerMap.get(itemId);
            if (!layer) return null;

            const isBreakOut = layer.break_frame === 'always';
            if (isBreakOut) {
              return renderArtLayer(layer, stackIdx, 90);
            }
            return (
              <div
                key={layer.id}
                style={{ zIndex: 10 + stackIdx, borderRadius: cardRadiusStyle }}
                className="absolute inset-0 overflow-hidden pointer-events-none"
              >
                {renderArtLayer(layer, stackIdx, 10)}
              </div>
            );
          })}

          {isFoilActive && (() => {
            const foilNorm = Math.max(0, Math.min(1, (titleCfg.foil_intensity ?? 65) / 100));
            return (
              <div
                style={{ zIndex: 84, borderRadius: cardRadiusStyle }}
                className="absolute inset-0 overflow-hidden pointer-events-none"
              >
                <div
                  style={{
                    opacity: Number((0.75 * foilNorm).toFixed(2)),
                    background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.85) 0%, rgba(250,204,21,0.42) 22%, rgba(34,211,238,0.36) 46%, rgba(236,72,153,0.32) 68%, transparent 86%)`
                  }}
                  className="absolute inset-0 mix-blend-color-dodge"
                />
                <div
                  style={{
                    opacity: Number((0.55 * foilNorm).toFixed(2)),
                    background: `linear-gradient(115deg, transparent ${Math.max(
                      0,
                      tilt.gx - 32
                    )}%, rgba(255,255,255,0.65) ${tilt.gx}%, rgba(250,204,21,0.35) ${Math.min(
                      100,
                      tilt.gx + 14
                    )}%, transparent ${Math.min(100, tilt.gx + 34)}%)`
                  }}
                  className="absolute inset-0 mix-blend-overlay"
                />
              </div>
            );
          })()}

          {isUltraPlasmaActive && (
            <UltraChasePlasmaAura
              intensity={titleCfg.ultra_aura_intensity ?? 85}
              colorId={titleCfg.ultra_aura_color || 'gold'}
              compact={compact}
              layerMode="rim"
            />
          )}
        </div>
      </div>
    </div>
  );
};

type DupeSlotState =
  | 'pending'
  | 'rerolling'
  | 'resolved_reroll'
  | 'resolved_hypes'
  | 'kept_copy';

// ============================================================================
// DYNAMIC MULTI-CARD PACK OPENER + 1 WILDCARD DUPE ACTION PER PACK (0/+1/+2)
// ============================================================================
export const TradingCardPackOpener: React.FC<TradingCardPackOpenerProps> = ({
  isOpen,
  packTitle,
  wrapperImageUrl,
  pulledCards,
  onClose,
  packId = null,
  userId = null,
  pityCounter,
  pityThreshold = 10,
  slot3RareOdds = 20,
  slot4UltraOdds = 15,
  pinnedSlot4Title = null,
  countsTowardPity = true,
  featuredRateUpEnabled = false,
  dupeHypesCommon = 0,
  dupeHypesRare = 1,
  dupeHypesUltra = 2,
  setCardCount,
  simulationPool = []
}) => {
  const [stage, setStage] = useState<'sealed' | 'ripping' | 'burst_reveal' | 'summary'>('sealed');
  const [cutProgress, setCutProgress] = useState<number>(0);
  const [cardsState, setCardsState] = useState<TradingCardItem[]>(pulledCards);
  const [activeCardIdx, setActiveCardIdx] = useState<number>(0);
  const [isTransitioningOut, setIsTransitioningOut] = useState<boolean>(false);
  const [vfxBurstKey, setVfxBurstKey] = useState<number>(0);
  const [screenShake, setScreenShake] = useState<'none' | 'light' | 'heavy'>('none');
  const [sfxMuted, setSfxMuted] = useState<boolean>(false);
  const [showSlotOddsPopover, setShowSlotOddsPopover] = useState<boolean>(false);
  const [forceCardTutorial, setForceCardTutorial] = useState<boolean>(false);

  const [dupeDecisionBySlot, setDupeDecisionBySlot] = useState<Record<number, DupeSlotState>>({});
  const [rerolledSlotIdx, setRerolledSlotIdx] = useState<number | null>(null);
  const [packActionUsed, setPackActionUsed] = useState<boolean>(false);
  const [bankedHypesThisPack, setBankedHypesThisPack] = useState<number>(0);

  const packStageRef = useRef<HTMLDivElement | null>(null);
  const sliceGestureRef = useRef<{ active: boolean; startX: number } | null>(null);
  const cardSwipeRef = useRef<{ startX: number; startY: number } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStage('sealed');
      setCutProgress(0);
      setCardsState(pulledCards);
      setActiveCardIdx(0);
      setIsTransitioningOut(false);
      setVfxBurstKey(0);
      setScreenShake('none');
      setShowSlotOddsPopover(false);
      setPackActionUsed(false);
      setRerolledSlotIdx(null);
      setBankedHypesThisPack(0);
      packSfx.resetSliceTracker();

      const initialDecisions: Record<number, DupeSlotState> = {};
      const urlsToPredecode = new Set<string>();
      pulledCards.forEach((c, idx) => {
        if (c.isDuplicate) {
          initialDecisions[idx] = 'pending';
        }
        if (c.front_image_url) urlsToPredecode.add(c.front_image_url);
        if (c.popout_layer_url) urlsToPredecode.add(c.popout_layer_url);
        if (c.series_logo_url) urlsToPredecode.add(c.series_logo_url);
        if (c.title_config?.series_logo_url) urlsToPredecode.add(c.title_config.series_logo_url);
        if (Array.isArray(c.layers)) {
          c.layers.forEach(l => {
            if (!l.hidden && l.image_url) urlsToPredecode.add(l.image_url);
          });
        }
      });
      setDupeDecisionBySlot(initialDecisions);

      // Pre-fetch & GPU-decode all card art layers while the user views the sealed foil pack!
      urlsToPredecode.forEach(url => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        img.decode?.().catch(() => {});
      });
    }
  }, [isOpen, pulledCards]);

  const resolveDupeHypeValue = useCallback(
    (card: TradingCardItem): number => {
      const normR = normalizeRarity(card.rarity);
      if (normR === 'common') {
        return Math.max(0, Number(dupeHypesCommon ?? 0));
      }
      if (normR === 'rare') {
        return Math.max(0, Number(dupeHypesRare ?? 1));
      }
      return Math.max(0, Number(dupeHypesUltra ?? 2));
    },
    [dupeHypesCommon, dupeHypesRare, dupeHypesUltra]
  );

  const toggleMute = () => {
    setSfxMuted(prev => {
      const next = !prev;
      packSfx.muted = next;
      return next;
    });
  };

  const triggerShake = useCallback((level: 'light' | 'heavy') => {
    setScreenShake(level);
    setTimeout(() => {
      setScreenShake('none');
    }, level === 'heavy' ? 460 : 240);
  }, []);

  const fireCardFlameReveal = useCallback(
    (cardIndex: number, listOverride?: TradingCardItem[]) => {
      const list = listOverride || cardsState;
      const target = list[cardIndex];
      const r: CardRarity = target ? normalizeRarity(target.rarity) : 'common';
      setActiveCardIdx(cardIndex);
      setIsTransitioningOut(false);
      setVfxBurstKey(prev => prev + 1);
      packSfx.playFlameTransitionReveal(r);

      if (r === 'ultra_rare') {
        setTimeout(() => triggerShake('heavy'), 210);
      } else {
        setTimeout(() => triggerShake('light'), 120);
      }
    },
    [cardsState, triggerShake]
  );

  const triggerCompleteRip = useCallback(() => {
    setStage(prev => {
      if (prev !== 'sealed') return prev;
      setCutProgress(100);
      packSfx.playPackRipComplete();
      triggerShake('light');
      setTimeout(() => {
        setStage('burst_reveal');
        fireCardFlameReveal(0, pulledCards);
      }, 580);
      return 'ripping';
    });
  }, [fireCardFlameReveal, pulledCards, triggerShake]);

  const handleQuickSliceButton = () => {
    if (stage !== 'sealed') return;
    triggerCompleteRip();
  };

  const handlePackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'sealed' || !packStageRef.current) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    packSfx.resetSliceTracker();
    sliceGestureRef.current = {
      active: true,
      startX: e.clientX
    };
  };

  const handlePackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliceGestureRef.current?.active || stage !== 'sealed' || !packStageRef.current) return;
    const rect = packStageRef.current.getBoundingClientRect();
    const dx = e.clientX - sliceGestureRef.current.startX;
    const pct = Math.max(0, Math.min(100, (Math.abs(dx) / (rect.width * 0.68)) * 100));
    setCutProgress(pct);
    packSfx.playSliceTick(pct);
    if (pct >= 92) {
      sliceGestureRef.current.active = false;
      triggerCompleteRip();
    }
  };

  const handlePackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliceGestureRef.current) return;
    const g = sliceGestureRef.current;
    sliceGestureRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}

    if (stage !== 'sealed') return;

    const movedPx = Math.abs(e.clientX - g.startX);
    if (movedPx < 10) {
      handleQuickSliceButton();
    } else if (cutProgress < 92) {
      setCutProgress(0);
    }
  };

  // Locks remaining pending dupes as `kept_copy` once the 1 Pack Action has been spent!
  const markRemainingPendingAsKeptCopies = (
    currentMap: Record<number, DupeSlotState>,
    actedSlotIdx: number,
    actedStatus: DupeSlotState
  ): Record<number, DupeSlotState> => {
    const next: Record<number, DupeSlotState> = { ...currentMap, [actedSlotIdx]: actedStatus };
    Object.keys(next).forEach(k => {
      const numIdx = Number(k);
      if (numIdx !== actedSlotIdx && next[numIdx] === 'pending') {
        next[numIdx] = 'kept_copy';
      }
    });
    return next;
  };

  const handleKeepSingleDupeCopy = (slotIdx: number) => {
    setDupeDecisionBySlot(prev => ({ ...prev, [slotIdx]: 'kept_copy' }));
  };

  const handleDuplicateChoice = async (
    slotIdx: number,
    decision: 'reroll' | 'bank_hypes'
  ) => {
    if (packActionUsed) return;
    const targetCard = cardsState[slotIdx];
    if (!targetCard) return;

    const targetRarity = normalizeRarity(targetCard.rarity);
    const hypeAmt = resolveDupeHypeValue(targetCard);

    const withRpcTimeout = <T,>(promise: PromiseLike<T>, ms = 10000): Promise<T> =>
      new Promise<T>((resolve, reject) => {
        const timer = window.setTimeout(
          () => reject(new Error('Request timed out — please try again.')),
          ms
        );
        Promise.resolve(promise).then(
          val => {
            window.clearTimeout(timer);
            resolve(val);
          },
          err => {
            window.clearTimeout(timer);
            reject(err);
          }
        );
      });

    if (decision === 'bank_hypes') {
      if (hypeAmt <= 0) {
        handleKeepSingleDupeCopy(slotIdx);
        return;
      }
      setDupeDecisionBySlot(prev => ({ ...prev, [slotIdx]: 'rerolling' }));
      try {
        if (userId && targetCard.id && !String(targetCard.id).startsWith('preview')) {
          const { error } = await withRpcTimeout(
            supabase.rpc('resolve_trading_card_duplicate_choice', {
              p_user_id: userId,
              p_original_card_id: String(targetCard.id),
              p_decision: 'bank_hypes',
              p_pack_id: packId || null,
              p_exclude_card_ids: [],
              p_hype_amount: hypeAmt
            })
          );
          if (error) throw error;
          window.dispatchEvent(new Event('profileUpdated'));
        }
        packSfx.playHeavyConfirmChime(targetRarity);
        setPackActionUsed(true);
        setBankedHypesThisPack(prev => prev + hypeAmt);
        setDupeDecisionBySlot(prev =>
          markRemainingPendingAsKeptCopies(prev, slotIdx, 'resolved_hypes')
        );
      } catch (err: any) {
        alert('Could not bank Vaulted Hypes: ' + (err?.message || 'Unknown error'));
        setDupeDecisionBySlot(prev => ({ ...prev, [slotIdx]: 'pending' }));
      }
      return;
    }

    // 1x Free Reroll (Locked to the same rarity tier so an Ultra Rare wrapper stays Ultra Rare!)
    setDupeDecisionBySlot(prev => ({ ...prev, [slotIdx]: 'rerolling' }));

    try {
      let replacementCard: TradingCardItem | null = null;
      const otherIdsInPack = cardsState
        .filter((_, idx) => idx !== slotIdx)
        .map(c => String(c.id))
        .filter(Boolean);

      if (userId && targetCard.id && !String(targetCard.id).startsWith('preview')) {
        const { data, error } = await withRpcTimeout(
          supabase.rpc('resolve_trading_card_duplicate_choice', {
            p_user_id: userId,
            p_original_card_id: String(targetCard.id),
            p_decision: 'reroll',
            p_pack_id: packId || null,
            p_exclude_card_ids: otherIdsInPack,
            p_hype_amount: hypeAmt
          })
        );
        if (error) throw error;

        const rawCard = data?.card || (data?.id ? data : null);
        if (rawCard && rawCard.id) {
          const returnedId = String(rawCard.id);
          const isSameOrDupe =
            Boolean(rawCard.isDuplicate) ||
            Boolean(data?.is_duplicate) ||
            returnedId === String(targetCard.id);
          replacementCard = {
            ...rawCard,
            id: returnedId,
            name: String(rawCard.name || targetCard.name || 'Trading Card'),
            front_image_url: String(rawCard.front_image_url || ''),
            rarity: normalizeRarity(rawCard.rarity || targetRarity),
            isDuplicate: isSameOrDupe,
            dupeHypesAwarded: hypeAmt,
            wasRerolled: true
          };
        } else {
          throw new Error('Reroll returned an empty card response.');
        }
      } else {
        const candidates = (simulationPool.length > 0 ? simulationPool : cardsState).filter(
          c =>
            normalizeRarity(c.rarity) === targetRarity &&
            !otherIdsInPack.includes(String(c.id))
        );
        const picked =
          candidates.length > 0
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : targetCard;
        const rolledSameDupe =
          String(picked.id) === String(targetCard.id) || Boolean(picked.isDuplicate);
        replacementCard = {
          ...picked,
          rarity: targetRarity,
          isDuplicate: rolledSameDupe,
          dupeHypesAwarded: hypeAmt,
          wasRerolled: true
        };
      }

      if (replacementCard) {
        const finalCard = replacementCard;
        setPackActionUsed(true);
        setRerolledSlotIdx(slotIdx);
        packSfx.playFlameTransitionReveal(targetRarity);
        triggerShake(targetRarity === 'ultra_rare' ? 'heavy' : 'light');

        setCardsState(prev =>
          prev.map((c, idx) => (idx === slotIdx ? finalCard : c))
        );

        // Once the 1 Pack Action is spent on a Reroll, this slot & all other dupes lock in cleanly!
        setDupeDecisionBySlot(prev =>
          markRemainingPendingAsKeptCopies(
            prev,
            slotIdx,
            finalCard.isDuplicate ? 'kept_copy' : 'resolved_reroll'
          )
        );

        if (!finalCard.isDuplicate && userId) {
          try {
            const key = `am_unseen_cards_${userId}`;
            const cur: string[] = JSON.parse(localStorage.getItem(key) || '[]');
            if (!cur.includes(String(finalCard.id))) {
              localStorage.setItem(key, JSON.stringify([...cur, String(finalCard.id)]));
            }
          } catch {}
        }

        window.dispatchEvent(new Event('tradingCardsUpdated'));
      }
    } catch (err: any) {
      alert('Reroll error: ' + (err?.message || 'Could not complete reroll.'));
      setDupeDecisionBySlot(prev => ({ ...prev, [slotIdx]: 'pending' }));
    }
  };

  const currentCard = cardsState[activeCardIdx] || cardsState[0];
  const currentRarity: CardRarity = currentCard ? normalizeRarity(currentCard.rarity) : 'common';

  const handleAdvanceNextCard = useCallback(() => {
    if (isTransitioningOut) return;
    if (activeCardIdx + 1 < cardsState.length) {
      setIsTransitioningOut(true);
      setTimeout(() => {
        fireCardFlameReveal(activeCardIdx + 1);
      }, 150);
    } else {
      packSfx.playHeavyConfirmChime('rare');
      setStage('summary');
    }
  }, [isTransitioningOut, activeCardIdx, cardsState.length, fireCardFlameReveal]);

  const handleStepPrevCard = () => {
    if (activeCardIdx <= 0 || isTransitioningOut) return;
    fireCardFlameReveal(activeCardIdx - 1);
  };

  const isAnySlotBusy = Object.values(dupeDecisionBySlot).some(st => st === 'rerolling');
  const pendingDupeSlotsCount = Object.values(dupeDecisionBySlot).filter(
    st => st === 'pending'
  ).length;
  const hasAvailablePackAction = !packActionUsed && pendingDupeSlotsCount > 0;

  const handleCollectToDeck = () => {
    if (isAnySlotBusy) return;
    packSfx.playHeavyConfirmChime('collect');
    onClose();
  };

  if (!isOpen) return null;

  const remainingAfterCurrent = Math.max(0, cardsState.length - activeCardIdx - 1);
  const isSingleCardFan = cardsState.length === 1;
  const isTwoCardFan = cardsState.length === 2;
  const isThreeCardFan = cardsState.length === 3;
  const isFourCardFan = cardsState.length === 4;

  const isRevealedRare = stage === 'burst_reveal' && currentRarity === 'rare';
  const isRevealedUltra = stage === 'burst_reveal' && currentRarity === 'ultra_rare';

  const stageBackdropGradient = isRevealedUltra
    ? 'radial-gradient(circle at 50% 42%, rgba(251, 146, 60, 0.42) 0%, rgba(220, 38, 38, 0.24) 36%, rgba(120, 53, 15, 0.16) 60%, rgba(9, 9, 11, 0.98) 85%)'
    : isRevealedRare
    ? 'radial-gradient(circle at 50% 42%, rgba(249, 115, 22, 0.32) 0%, rgba(147, 51, 234, 0.2) 38%, rgba(9, 9, 11, 0.98) 85%)'
    : 'radial-gradient(circle at 50% 38%, rgba(234, 88, 12, 0.2) 0%, rgba(39, 39, 42, 0.32) 40%, rgba(9, 9, 11, 0.98) 82%)';

  const safePityLimit = Math.max(2, Number(pityThreshold || 10));
  const showPityMeter =
    typeof pityCounter === 'number' && !pinnedSlot4Title && countsTowardPity !== false;
  const packsLeftToUltra = showPityMeter
    ? Math.max(1, safePityLimit - Number(pityCounter || 0))
    : safePityLimit;
  const pityFillPct = showPityMeter
    ? Math.min(100, Math.round((Number(pityCounter || 0) / safePityLimit) * 100))
    : 0;

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-zinc-950/[0.985] flex flex-col items-center justify-center p-4 overflow-y-auto select-none">
      <style>{`
        @keyframes samCardSlashRevealIn {
          0%, 22% {
            transform: scale(0.78) translate3d(-16px, 16px, 0);
            opacity: 0;
            filter: brightness(2.6) sepia(0.45) saturate(1.6);
          }
          58% {
            transform: scale(1.045) translate3d(0, -2px, 0);
            opacity: 1;
            filter: brightness(1.25);
          }
          100% {
            transform: scale(1) translate3d(0, 0, 0);
            opacity: 1;
            filter: brightness(1);
          }
        }
        @keyframes samCardUltraInfernoRevealIn {
          0%, 24% {
            transform: scale(0.72) translate3d(0, 22px, 0);
            opacity: 0;
            filter: brightness(3) saturate(1.8);
          }
          55% {
            transform: scale(1.06) translate3d(0, -3px, 0);
            opacity: 1;
            filter: brightness(1.45);
          }
          100% {
            transform: scale(1) translate3d(0, 0, 0);
            opacity: 1;
            filter: brightness(1);
          }
        }
        @keyframes samCardZoomExit {
          0% { transform: scale(1) translate3d(0, 0, 0); opacity: 1; }
          100% { transform: scale(1.12) translate3d(-40px, -10px, 0); opacity: 0; filter: brightness(1.5); }
        }
        @keyframes samAnimeDiagonalFlameSlash {
          0% { transform: translateX(-105%) scaleY(0.45) scaleX(0.75); opacity: 0.95; }
          28% { transform: translateX(-4%) scaleY(1.22) scaleX(1.08); opacity: 1; }
          58% { transform: translateX(48%) scaleY(0.85) scaleX(1.15); opacity: 0.92; }
          100% { transform: translateX(125%) scaleY(0.2) scaleX(1.25); opacity: 0; }
        }
        @keyframes samAnimeEmberCrescentFade {
          0% { transform: translate3d(0, 0, 0) rotate(var(--rot)) scale(0.35); opacity: 0; }
          25% {
            opacity: 1;
            transform: translate3d(calc(var(--dx) * 0.35), calc(var(--dy) * 0.35), 0) rotate(var(--rot)) scale(1.15);
          }
          100% { transform: translate3d(var(--dx), var(--dy), 0) rotate(var(--rot)) scale(0.1); opacity: 0; }
        }
        @keyframes samUltraLeftFireSurge {
          0% { transform: translate3d(-85%, 65%, 0) scale(0.65); opacity: 0.9; }
          24% { transform: translate3d(6%, -4%, 0) scale(1.14); opacity: 1; }
          42% { transform: translate3d(10%, -8%, 0) scale(1.2); opacity: 1; }
          100% { transform: translate3d(-35%, -55%, 0) scale(1.35); opacity: 0; }
        }
        @keyframes samUltraRightFireSurge {
          0% { transform: translate3d(85%, 65%, 0) scale(0.65); opacity: 0.9; }
          24% { transform: translate3d(-6%, -4%, 0) scale(1.14); opacity: 1; }
          42% { transform: translate3d(-10%, -8%, 0) scale(1.2); opacity: 1; }
          100% { transform: translate3d(35%, -55%, 0) scale(1.35); opacity: 0; }
        }
        @keyframes samUltraCollisionInfernoFlash {
          0% { transform: scale(0.35); opacity: 0; }
          22% { transform: scale(1.18); opacity: 1; }
          48% { transform: scale(1.28); opacity: 0.92; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        @keyframes samUltraFireShockRing {
          0% { transform: scale(0.2) rotate(0deg); opacity: 0; filter: brightness(2.8); }
          22% { transform: scale(1.1) rotate(12deg); opacity: 1; filter: brightness(1.8); }
          100% { transform: scale(1.9) rotate(32deg); opacity: 0; filter: brightness(1); }
        }
        @keyframes samUltraBurnAwayPocket {
          0% { transform: translate3d(0, 0, 0) scale(0.5) rotate(0deg); opacity: 0; }
          25% {
            opacity: 1;
            transform: translate3d(calc(var(--dx) * 0.3), calc(var(--dy) * 0.3), 0) scale(1.25) rotate(14deg);
          }
          100% { transform: translate3d(var(--dx), var(--dy), 0) scale(0.12) rotate(38deg); opacity: 0; }
        }
        @keyframes samFlamePipIgniteIn {
          0% { transform: translateY(10px) scale(0.15); opacity: 0; filter: brightness(2.5); }
          68% { transform: translateY(-2px) scale(1.22); opacity: 1; filter: brightness(1.4); }
          100% { transform: translateY(0) scale(1); opacity: 1; filter: brightness(1); }
        }
        @keyframes samShakeLight {
          0%, 100% { transform: translate3d(0, 0, 0); }
          25% { transform: translate3d(-4px, 3px, 0); }
          50% { transform: translate3d(4px, -3px, 0); }
          75% { transform: translate3d(-2px, 2px, 0); }
        }
        @keyframes samShakeHeavy {
          0%, 100% { transform: translate3d(0, 0, 0); }
          15% { transform: translate3d(-11px, 8px, 0); }
          30% { transform: translate3d(11px, -8px, 0); }
          45% { transform: translate3d(-7px, -5px, 0); }
          60% { transform: translate3d(7px, 6px, 0); }
          80% { transform: translate3d(-4px, 3px, 0); }
        }
        @keyframes samBadgePopIn {
          0% { transform: translateY(8px) scale(0.75); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes samCardSummaryIn {
          0% { transform: translateY(24px) scale(0.88); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
      `}</style>

      <div
        style={{
          background: stageBackdropGradient,
          transition: 'background 0.5s ease-out'
        }}
        className="fixed inset-0 pointer-events-none"
      />

      <FeatureTutorialModal
        tutorialId={TUTORIAL_IDS.TRADING_CARD_RIP}
        slides={DEFAULT_TRADING_CARD_RIP_SLIDES}
        forceOpen={forceCardTutorial}
        onClose={() => setForceCardTutorial(false)}
      />

      {/* TOP-RIGHT CONTROLS: TUTORIAL + ODDS DISCLOSURE + SFX MUTE + CLOSE */}
      <div className="fixed top-5 right-5 z-50 flex items-center gap-2">
        <TutorialHelpButton onClick={() => setForceCardTutorial(true)} />

        <button
          type="button"
          onClick={() => setShowSlotOddsPopover(prev => !prev)}
          title="View Official Drop Rates & Pity Rules"
          className="px-3 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
        >
          <Info className="w-3.5 h-3.5 text-[#fe9a00]" />
          <span className="hidden sm:inline">Rules &amp; Odds</span>
        </button>

        <button
          type="button"
          onClick={toggleMute}
          title={sfxMuted ? 'Unmute Pack SFX' : 'Mute Pack SFX'}
          className="p-2.5 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 cursor-pointer"
        >
          {sfxMuted ? (
            <VolumeX className="w-4 h-4 text-zinc-500" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#fe9a00]" />
          )}
        </button>

        {!isAnySlotBusy && (
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* AUTO-SYNCED DYNAMIC RULES & ODDS POPOVER */}
      {showSlotOddsPopover && (() => {
        const packCount = Math.max(1, cardsState.length || 4);
        const s3 = Math.max(0, Math.min(100, Number(slot3RareOdds ?? 20)));
        const s4 = Math.max(0, Math.min(100, Number(slot4UltraOdds ?? 15)));
        const pityActive = countsTowardPity !== false && !pinnedSlot4Title;

        const dynamicRows =
          packCount === 1
            ? [
                {
                  label: 'Slot 1 (Climax Hit)',
                  tone: 'text-yellow-300',
                  val: pinnedSlot4Title
                    ? `Fixed Bonus: ${pinnedSlot4Title}`
                    : `${100 - s4}% Rare / ${s4}% Ultra`
                }
              ]
            : packCount === 2
            ? [
                { label: 'Slot 1 (Base)', tone: 'text-sky-300', val: '100% Common' },
                {
                  label: 'Slot 2 (Climax Hit)',
                  tone: 'text-yellow-300',
                  val: pinnedSlot4Title
                    ? `Fixed Bonus: ${pinnedSlot4Title}`
                    : `${100 - s4}% Rare / ${s4}% Ultra`
                }
              ]
            : [
                {
                  label: packCount - 2 === 1 ? 'Slot 1 (Base)' : `Slots 1–${packCount - 2} (Base)`,
                  tone: 'text-sky-300',
                  val: '100% Common'
                },
                {
                  label: `Slot ${packCount - 1} (Flex)`,
                  tone: 'text-purple-300',
                  val: `${100 - s3}% Common / ${s3}% Rare`
                },
                {
                  label: `Slot ${packCount} (Climax Hit)`,
                  tone: 'text-yellow-300',
                  val: pinnedSlot4Title
                    ? `Fixed Bonus: ${pinnedSlot4Title}`
                    : `${100 - s4}% Rare / ${s4}% Ultra`
                }
              ];

        return (
          <div
            onClick={() => setShowSlotOddsPopover(false)}
            className="fixed inset-0 z-[10005] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-2xl p-5 max-w-sm w-full space-y-3 text-left shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] font-black uppercase tracking-widest text-[#fe9a00]">
                  Official {packCount}-Card Drop Rates &amp; Rules
                </span>
                <button
                  type="button"
                  onClick={() => setShowSlotOddsPopover(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 bg-black border border-zinc-800 rounded-xl p-3 text-[11px] font-bold">
                {dynamicRows.map((r, i) => (
                  <div
                    key={i}
                    className={`flex justify-between py-1 ${
                      i < dynamicRows.length - 1 ? 'border-b border-zinc-800/80' : ''
                    }`}
                  >
                    <span className={r.tone}>{r.label}</span>
                    <span className="text-white font-mono">{r.val}</span>
                  </div>
                ))}
              </div>

              {typeof setCardCount === 'number' && setCardCount > 0 && (
                <p className="text-[10.5px] font-bold text-zinc-300 leading-relaxed">
                  • <strong className="text-sky-300">Set Size:</strong> {setCardCount} numbered cards
                  in this collection. Every slot within a single pack pulls a distinct card ID.
                </p>
              )}

              {pityActive ? (
                <p className="text-[10.5px] font-bold text-zinc-300 leading-relaxed">
                  • <strong className="text-yellow-300">{safePityLimit}-Pack Ultra Pity:</strong>{' '}
                  Soft pity boosts Ultra Rare odds on packs #{safePityLimit - 2} &amp; #
                  {safePityLimit - 1}, reaching{' '}
                  <strong>hard pity on pack #{safePityLimit}</strong> (resets on any early Ultra
                  pull).
                </p>
              ) : (
                <p className="text-[10.5px] font-bold text-zinc-400 leading-relaxed">
                  • <strong className="text-zinc-200">Special / Pinned Pack:</strong> This pack uses
                  a fixed climax configuration and does not increment or reset your Ultra Pity meter.
                </p>
              )}

              {featuredRateUpEnabled && !pinnedSlot4Title && (
                <p className="text-[10.5px] font-bold text-zinc-300 leading-relaxed">
                  • <strong className="text-[#fe9a00]">Featured Rate-Up Active:</strong> Whenever
                  Slot {packCount} rolls Ultra Rare, featured rate-up cards receive prioritized
                  weighting.
                </p>
              )}

              <p className="text-[10.5px] font-bold text-zinc-300 leading-relaxed">
                • <strong className="text-amber-300">1 Wildcard Dupe Action Per Pack:</strong> Spend{' '}
                <strong>1 Pack Action</strong> on any single duplicate: <strong>Common</strong>{' '}
                dupes can be rerolled 1x (0 Hypes), <strong>Rare</strong> dupes can be rerolled 1x
                or banked for <strong>+{Math.max(0, dupeHypesRare)} Hype</strong>, and{' '}
                <strong>Ultra Rare</strong> dupes can be rerolled 1x or banked for{' '}
                <strong>+{Math.max(0, dupeHypesUltra)} Hypes</strong>. Other duplicates stack as
                extra Binder copies.
              </p>
            </div>
          </div>
        );
      })()}

      {/* SCREEN-SHAKE IMPACT STAGE WRAPPER */}
      <div
        style={{
          animation:
            screenShake === 'heavy'
              ? 'samShakeHeavy 0.46s ease-out'
              : screenShake === 'light'
              ? 'samShakeLight 0.24s ease-out'
              : undefined
        }}
        className="relative z-10 w-full flex flex-col items-center justify-center my-auto"
      >
        {/* PHASE 1: SEALED FOIL BOOSTER PACK + PITY PROGRESS BAR */}
        {(stage === 'sealed' || stage === 'ripping') && (
          <div className="flex flex-col items-center text-center max-w-sm w-full space-y-4">
            <div className="space-y-1">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#fe9a00] text-black text-[10px] font-black uppercase tracking-widest shadow-lg">
                {packTitle}
              </span>
              <p className="text-[10.5px] font-black uppercase tracking-widest text-sky-200/90">
                ✂ Swipe Across Seam or Tap Pack to Slash Open
              </p>
            </div>

            {pinnedSlot4Title ? (
              <div className="w-full max-w-[270px] bg-amber-950/75 border border-yellow-400/60 rounded-xl px-3 py-1.5 text-[9.5px] font-black uppercase tracking-wider text-yellow-200">
                ★ Slot {cardsState.length} Bonus: {pinnedSlot4Title}
              </div>
            ) : (
              showPityMeter && (
                <div className="w-full max-w-[270px] bg-zinc-900/90 border border-zinc-800 rounded-xl px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between text-[8.5px] font-black uppercase tracking-wider">
                    <span className="text-zinc-400">Ultra Rare Pity</span>
                    <span className="text-yellow-300">
                      {Number(pityCounter || 0)}/{safePityLimit} ({packsLeftToUltra} Left)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black overflow-hidden">
                    <div
                      style={{ width: `${pityFillPct}%` }}
                      className="h-full bg-gradient-to-r from-[#fe9a00] via-amber-300 to-yellow-200 transition-all duration-500"
                    />
                  </div>
                </div>
              )
            )}

            <div
              ref={packStageRef}
              onPointerDown={handlePackPointerDown}
              onPointerMove={handlePackPointerMove}
              onPointerUp={handlePackPointerUp}
              className="relative w-64 sm:w-72 py-2 touch-none"
            >
              <FoilPackWrapperVisual
                wrapperUrl={wrapperImageUrl}
                title={packTitle}
                ripping={stage === 'ripping'}
                cutProgress={cutProgress}
                showSwipeHint={stage === 'sealed'}
              />

              {stage === 'sealed' && (
                <div
                  aria-hidden="true"
                  style={{
                    background:
                      'radial-gradient(ellipse 65% 50% at 50% 50%, rgba(249,115,22,0.32) 0%, rgba(220,38,38,0.14) 48%, transparent 75%)'
                  }}
                  className="mx-auto mt-3 w-56 h-6 rounded-full blur-md pointer-events-none"
                />
              )}
            </div>

            <div className="flex items-center justify-center">
              <button
                type="button"
                disabled={stage !== 'sealed'}
                onClick={handleQuickSliceButton}
                className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-[11px] shadow-[0_0_28px_rgba(249,115,22,0.5)] cursor-pointer"
              >
                ✂ Slash Open ({cardsState.length} {cardsState.length === 1 ? 'Card' : 'Cards'})
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: ANIME FLAME WIPE REVEAL + ANIMATED RARITY FLAMES */}
        {stage === 'burst_reveal' && currentCard && (
          <div className="flex flex-col items-center w-full max-w-md space-y-4">
            <div className="w-full flex items-center justify-between px-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                Slot <span className="text-white">{activeCardIdx + 1}</span> of {cardsState.length}
                {activeCardIdx === cardsState.length - 1 && cardsState.length >= 2 && (
                  <span className="ml-1.5 text-[#fe9a00]">• Climax Hit!</span>
                )}
              </span>

              {cardsState.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    packSfx.playHeavyConfirmChime('rare');
                    setStage('summary');
                  }}
                  className="px-3 py-1 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black uppercase tracking-wider text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <span>Skip to Summary</span>
                  <FastForward className="w-3 h-3 text-[#fe9a00]" />
                </button>
              )}
            </div>

            <div className="h-7 flex items-center justify-center">
              <div
                key={`badge-${vfxBurstKey}`}
                style={{
                  animation: `samBadgePopIn 0.36s cubic-bezier(0.34, 1.56, 0.64, 1) ${
                    currentRarity === 'ultra_rare' ? '0.32s' : '0.16s'
                  } both`
                }}
              >
                {currentCard.isDuplicate ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-950/90 border border-yellow-400/70 text-yellow-200 text-[10px] font-black uppercase tracking-widest shadow-lg">
                    <Flame className="w-3 h-3 text-yellow-300 fill-yellow-300" /> Duplicate — 1
                    Wildcard Action on Summary!
                  </span>
                ) : (
                  <span className="inline-block px-4 py-1 rounded-full bg-gradient-to-r from-red-500 via-orange-400 to-amber-300 text-black text-[10px] font-black uppercase tracking-widest shadow-[0_0_18px_rgba(249,115,22,0.6)]">
                    NEW
                  </span>
                )}
              </div>
            </div>

            <div className="relative flex items-center justify-center w-full">
              {cardsState.length > 1 && (
                <button
                  type="button"
                  disabled={activeCardIdx === 0 || isTransitioningOut}
                  onClick={handleStepPrevCard}
                  className="hidden sm:flex p-2.5 mr-3 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 disabled:opacity-20 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div
                onPointerDown={e => {
                  cardSwipeRef.current = { startX: e.clientX, startY: e.clientY };
                }}
                onPointerUp={e => {
                  if (!cardSwipeRef.current) return;
                  const dx = e.clientX - cardSwipeRef.current.startX;
                  cardSwipeRef.current = null;
                  if (dx < -42) {
                    handleAdvanceNextCard();
                  } else if (dx > 42 && activeCardIdx > 0) {
                    handleStepPrevCard();
                  }
                }}
                className="relative w-64 sm:w-72 overflow-visible"
              >
                <AmbientCardSparkleField key={`amb-${vfxBurstKey}`} rarity={currentRarity} />

                {vfxBurstKey > 0 &&
                  !isTransitioningOut &&
                  (currentRarity === 'ultra_rare' ? (
                    <UltraRareFireEngulfTransition key={`ultra-fire-${vfxBurstKey}`} />
                  ) : (
                    <CommonRareFlameSlashTransition
                      key={`slash-fire-${vfxBurstKey}`}
                      isRare={currentRarity === 'rare'}
                    />
                  ))}

                <div
                  key={`card-flame-${vfxBurstKey}`}
                  onClick={handleAdvanceNextCard}
                  style={{
                    zIndex: 20,
                    animation: isTransitioningOut
                      ? 'samCardZoomExit 0.15s ease-in forwards'
                      : currentRarity === 'ultra_rare'
                      ? 'samCardUltraInfernoRevealIn 0.68s cubic-bezier(0.22, 1.2, 0.36, 1) both'
                      : 'samCardSlashRevealIn 0.52s cubic-bezier(0.22, 1.22, 0.36, 1) both'
                  }}
                  className="relative w-full cursor-pointer will-change-transform"
                >
                  <MarvelSnap3DCard card={currentCard} />
                </div>
              </div>

              {cardsState.length > 1 && (
                <button
                  type="button"
                  onClick={handleAdvanceNextCard}
                  className="hidden sm:flex p-2.5 ml-3 rounded-full bg-zinc-900/80 hover:bg-[#fe9a00] border border-zinc-700 text-zinc-200 hover:text-black cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="min-h-[82px] flex flex-col items-center justify-start space-y-2.5 pt-1">
              <RarityFlamePips key={`flames-${vfxBurstKey}`} rarity={currentRarity} />

              <button
                type="button"
                onClick={handleAdvanceNextCard}
                className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-[10.5px] flex items-center gap-1.5 shadow-[0_0_22px_rgba(249,115,22,0.45)] cursor-pointer transition-all"
              >
                <span>
                  {remainingAfterCurrent > 0
                    ? `🔥 Ignite Next Slot (${remainingAfterCurrent} Left)`
                    : '✨ View Pack Summary'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3: SUMMARY FAN + 1 WILDCARD DUPE ACTION PER PACK */}
        {stage === 'summary' && (
          <div className="w-full max-w-6xl space-y-5 py-8">
            <div className="text-center space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                🔥 Pack Complete • Hover &amp; Tilt Any Card to Inspect 3D Layers
              </span>
              <h3 className="text-2xl sm:text-3xl font-black italic uppercase text-white drop-shadow">
                {packTitle} Pulls
              </h3>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {hasAvailablePackAction && (
                  <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-950/90 border border-yellow-400 text-yellow-200 text-[10.5px] font-black uppercase tracking-wider animate-pulse">
                    <Flame className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />
                    <span>
                      1/1 Pack Dupe Action Available — Pick 1 Duplicate Below to Reroll or Cash In!
                    </span>
                  </div>
                )}

                {packActionUsed && (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 text-[10px] font-black uppercase">
                    ✓ 1/1 Pack Dupe Action Used
                  </div>
                )}

                {bankedHypesThisPack > 0 && (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-400 text-emerald-200 text-[10.5px] font-black uppercase">
                    <Flame className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" /> +
                    {bankedHypesThisPack} Vaulted Hype{bankedHypesThisPack > 1 ? 's' : ''} Banked!
                  </div>
                )}
              </div>
            </div>

            <div
              className={`relative px-3 pt-4 pb-2 ${
                isSingleCardFan
                  ? 'max-w-[295px] mx-auto'
                  : isTwoCardFan
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto items-end'
                  : isFourCardFan
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto items-end'
                  : isThreeCardFan
                  ? 'grid grid-cols-1 sm:grid-cols-3 gap-7 sm:gap-6 max-w-3xl mx-auto items-end'
                  : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5 items-end'
              }`}
            >
              {cardsState.map((card, idx) => {
                const normR = normalizeRarity(card.rarity);
                const meta = RARITY_META[normR];
                const slotDecision = dupeDecisionBySlot[idx];
                const isPendingChoice =
                  card.isDuplicate && slotDecision === 'pending' && !packActionUsed;
                const isRerollingThis = slotDecision === 'rerolling';
                const wasJustRerolled = rerolledSlotIdx === idx;
                const hypeReward = resolveDupeHypeValue(card);
                const canCashInForHypes = hypeReward > 0;

                return (
                  <div
                    key={`${idx}-${card.id}-${wasJustRerolled ? 'rerolled' : 'orig'}`}
                    style={{
                      animation: `samCardSummaryIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${
                        wasJustRerolled ? 0 : idx * 80
                      }ms both`
                    }}
                    className="flex flex-col items-center space-y-2.5"
                  >
                    <div
                      className={`relative w-full transition-all duration-300 ${
                        isPendingChoice
                          ? 'ring-2 ring-yellow-400 rounded-2xl p-0.5 shadow-[0_0_24px_rgba(250,204,21,0.35)]'
                          : ''
                      }`}
                    >
                      {wasJustRerolled &&
                        (normR === 'ultra_rare' ? (
                          <UltraRareFireEngulfTransition />
                        ) : (
                          <CommonRareFlameSlashTransition isRare={normR === 'rare'} />
                        ))}
                      <MarvelSnap3DCard card={card} />
                    </div>

                    <div className="w-full px-1 flex flex-col items-center gap-1.5">
                      <RarityFlamePips rarity={normR} />
                      <span
                        className={`px-3 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-widest shadow ${meta.badgeBg}`}
                      >
                        SLOT {idx + 1} • {meta.label}
                      </span>

                      {isRerollingThis ? (
                        <div className="w-full py-2 px-2 rounded-xl bg-amber-950/80 border border-yellow-400/50 text-yellow-200 text-[9px] font-black uppercase flex items-center justify-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Igniting Choice...
                        </div>
                      ) : isPendingChoice ? (
                        <div className="w-full bg-amber-950/85 border border-yellow-400/80 rounded-xl p-2 space-y-1.5 shadow-lg">
                          <span className="block text-center text-[8px] font-black uppercase tracking-wider text-yellow-200">
                            {canCashInForHypes
                              ? 'Duplicate — Spend 1 Pack Action:'
                              : 'Common Dupe — 1x Reroll Available:'}
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDuplicateChoice(idx, 'reroll')}
                              className="py-2 px-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 hover:from-white hover:to-white text-black font-black uppercase text-[8.5px] flex items-center justify-center gap-1 cursor-pointer shadow"
                            >
                              <RefreshCw className="w-3 h-3 shrink-0" />
                              <span>Reroll 1x</span>
                            </button>

                            {canCashInForHypes ? (
                              <button
                                type="button"
                                onClick={() => handleDuplicateChoice(idx, 'bank_hypes')}
                                className="py-2 px-1.5 rounded-lg bg-yellow-300 hover:bg-white text-black font-black uppercase text-[8.5px] flex items-center justify-center gap-1 cursor-pointer shadow"
                              >
                                <Flame className="w-3 h-3 fill-black shrink-0" />
                                <span>
                                  +{hypeReward} Hype{hypeReward > 1 ? 's' : ''}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleKeepSingleDupeCopy(idx)}
                                className="py-2 px-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-black uppercase text-[8.5px] flex items-center justify-center cursor-pointer"
                              >
                                Keep Copy
                              </button>
                            )}
                          </div>
                          {canCashInForHypes && (
                            <button
                              type="button"
                              onClick={() => handleKeepSingleDupeCopy(idx)}
                              className="w-full text-center text-[7.5px] font-black uppercase text-zinc-400 hover:text-white pt-0.5 cursor-pointer"
                            >
                              Or Keep Extra Binder Copy
                            </button>
                          )}
                        </div>
                      ) : slotDecision === 'resolved_hypes' ? (
                        <div className="w-full text-center text-[8.5px] font-black uppercase text-yellow-200 bg-amber-950/80 border border-yellow-400/50 rounded-lg py-1.5 px-2">
                          ⚡ Banked +{hypeReward} Vaulted Hype{hypeReward > 1 ? 's' : ''}
                        </div>
                      ) : slotDecision === 'kept_copy' || card.isDuplicate ? (
                        <div className="w-full text-center text-[8.5px] font-black uppercase text-zinc-200 bg-zinc-900/90 border border-zinc-700 rounded-lg py-1.5 px-2">
                          {card.wasRerolled
                            ? '✓ Rerolled — Extra Binder Copy'
                            : '✓ Extra Binder Copy'}
                        </div>
                      ) : (
                        <div className="w-full text-center text-[8.5px] font-black uppercase text-emerald-300 bg-emerald-950/75 border border-emerald-500/40 rounded-lg py-1.5 px-2">
                          ★ {card.wasRerolled ? 'Rerolled Into New Card!' : 'New Card!'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-center justify-center gap-3 pt-3">
              {hasAvailablePackAction && (
                <div className="max-w-xl mx-auto px-4 py-2.5 rounded-xl bg-amber-950/80 border border-yellow-400/70 text-center shadow-[0_0_20px_rgba(250,204,21,0.18)]">
                  <p className="text-[11px] font-black uppercase tracking-wider text-yellow-200">
                    ⚡ 1 Dupe Action Per Pack — Choose only ONE duplicate above to reroll (or cash in Rare/Ultra for Hypes).
                  </p>
                  {pendingDupeSlotsCount > 1 && (
                    <p className="text-[10px] font-bold text-zinc-300 mt-0.5">
                      Once you pick 1 card, your other {pendingDupeSlotsCount - 1} duplicate
                      {pendingDupeSlotsCount - 1 > 1 ? 's' : ''} automatically save to your Binder as extra copies (×2, ×3).
                    </p>
                  )}
                </div>
              )}

              {packActionUsed && Object.keys(dupeDecisionBySlot).length > 1 && (
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400 text-center">
                  ✓ 1/1 Pack Dupe Action used — remaining duplicates saved as extra Binder copies.
                </p>
              )}

              <button
                type="button"
                disabled={isAnySlotBusy}
                onClick={handleCollectToDeck}
                className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-[0_0_24px_rgba(249,115,22,0.45)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isAnySlotBusy
                    ? 'Resolving Pack Action...'
                    : hasAvailablePackAction
                    ? 'Skip Action & Collect All to Deck'
                    : 'Collect to Deck'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};