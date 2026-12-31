import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Gift,
  Layers,
  Loader2,
  Lock,
  PackageOpen,
  Scissors,
  Sparkles,
  Tag,
  Ticket,
  UserCircle2,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { supabase } from '../supabase';
import {
  FoilPackWrapperVisual,
  MarvelSnap3DCard,
  TradingCardPackOpener,
  normalizeRarity,
  RARITY_META,
  type CardRarity,
  type TradingCardItem
} from '../Components/TradingCardPackOpener';
import {
  Tankobon3DBook,
  type CollectableBookItem
} from '../Components/Tankobon3DBook';
import {
  HypeCardSkinVisual,
  type CardSkinRolodexItem
} from './CardSkinRolodexSection';
import {
  FeatureTutorialModal,
  TutorialHelpButton,
  TUTORIAL_IDS,
  DEFAULT_HYPE_BOX_OPEN_SLIDES
} from '../Components/FeatureTutorialModal';
import {
  useDesignatedSingleCardWrappers,
  pickSingleCardWrapperForRarity
} from '../Components/BundleVisualShowcase';

export interface InboxBoxRow {
  id: string;
  user_id?: string;
  hype_box_id?: string | null;
  title: string;
  sender_message?: string | null;
  box_skin?: string | null;
  custom_box_image_url?: string | null;
  expires_at?: string | null;
  status: string;
  created_at?: string;
  box_snapshot?: Record<string, any> | null;
}

export interface GrantedReward {
  type: string;
  item_id?: string;
  card_id?: string;
  pack_id?: string;
  pack_instance_id?: string;
  pack_name?: string;
  pack_image_url?: string;
  wrapper_image_url?: string;
  cards_per_pack?: number;
  slot3_rare_odds?: number;
  slot4_ultra_odds?: number;
  dupe_hypes_common?: number;
  dupe_hypes_rare?: number;
  dupe_hypes_ultra?: number;
  is_duplicate?: boolean;
  title: string;
  image_url?: string;
  rarity?: string;
  amount?: number;
  code?: string;
  shop_url?: string;
  hypes_converted?: number;
  card_data?: Record<string, any>;
  item_data?: Record<string, any>;
}

interface ClaimedPromoVoucher {
  id: string;
  code: string;
  label: string;
  sourceTitle: string;
  claimedAt: string;
  shopUrl: string;
}

interface ReceiptState {
  inboxId: string;
  title: string;
  alreadyClaimed: boolean;
  totalHypesGranted: number;
  rewards: GrantedReward[];
}

interface SinglePackRipEntry {
  inboxId: string;
  boxTitle: string;
  packId: string | null;
  packTitle: string;
  wrapperImageUrl: string;
  pulledCards: TradingCardItem[];
  slot3RareOdds: number;
  slot4UltraOdds: number;
  dupeHypesCommon: number;
  dupeHypesRare: number;
  dupeHypesUltra: number;
  allRewardsForReceipt: GrantedReward[];
  totalHypesGranted: number;
}

interface ActiveStorePackRipState extends SinglePackRipEntry {
  queuedPackRips: SinglePackRipEntry[];
}

type NonPackRevealStep = {
  kind: 'item';
  reward: GrantedReward;
};

interface HypeBoxProfileBannerProps {
  userId: string | null;
  onViewBinder?: () => void;
  className?: string;
}

export const HYPE_BOX_CUSTOM_SFX_URLS: {
  crateChargeAndBurst?: string;
  itemSpotlight?: string;
} = {
  crateChargeAndBurst: '',
  itemSpotlight: ''
};

const HYPE_ICON_FULL_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const DEFAULT_SINGLE_CARD_WRAPPER_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const DEFAULT_MERCH_STORE_URL = 'https://shopsaturdayam.com';

const LOCAL_VOUCHER_CACHE_KEY = (uid: string) => `am_claimed_promo_vouchers_${uid}`;
const UNOPENED_BOXES_CACHE_KEY = (uid: string) => `am_unopened_boxes_cache_${uid}`;

/**
 * Pure Masked 24K Gold Hype Flame Emblem — ZERO circular backing div!
 */
export const GoldHypeFlameEmblem: React.FC<{
  sizeClass?: string;
  backingClass?: string;
  animateBreath?: boolean;
  onLightPill?: boolean;
}> = ({
  sizeClass = 'w-7 h-7',
  animateBreath = false,
  onLightPill = false
}) => {
  const maskStyle: React.CSSProperties = {
    WebkitMaskImage: `url('${HYPE_ICON_FULL_URL}')`,
    WebkitMaskSize: 'contain',
    WebkitMaskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center',
    maskImage: `url('${HYPE_ICON_FULL_URL}')`,
    maskSize: 'contain',
    maskRepeat: 'no-repeat',
    maskPosition: 'center'
  };

  if (onLightPill) {
    return (
      <span
        aria-hidden="true"
        style={maskStyle}
        className={`inline-block shrink-0 bg-zinc-950 ${sizeClass}`}
      />
    );
  }

  return (
    <span
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={
        animateBreath
          ? { animation: 'samGoldFlameBreath 2.6s ease-in-out infinite' }
          : {
              filter:
                'drop-shadow(0 0 10px rgba(250, 204, 21, 0.85)) drop-shadow(0 0 20px rgba(245, 158, 11, 0.42))'
            }
      }
    >
      <span
        aria-hidden="true"
        style={{
          ...maskStyle,
          backgroundImage:
            'linear-gradient(180deg, #fef9c3 0%, #fde047 32%, #facc15 62%, #fe9a00 100%)'
        }}
        className={`inline-block ${sizeClass}`}
      />
    </span>
  );
};

function saveVoucherToOwnerLocalCache(uid: string | null, voucher: ClaimedPromoVoucher) {
  if (!uid || typeof window === 'undefined' || !voucher.code) return;
  try {
    const raw = localStorage.getItem(LOCAL_VOUCHER_CACHE_KEY(uid));
    const existing: ClaimedPromoVoucher[] = raw ? JSON.parse(raw) : [];
    const deduped = [
      voucher,
      ...existing.filter(
        v =>
          !(
            v.code.toUpperCase() === voucher.code.toUpperCase() &&
            v.sourceTitle === voucher.sourceTitle
          )
      )
    ].slice(0, 30);
    localStorage.setItem(LOCAL_VOUCHER_CACHE_KEY(uid), JSON.stringify(deduped));
  } catch {}
}

function readVouchersFromOwnerLocalCache(uid: string | null): ClaimedPromoVoucher[] {
  if (!uid || typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_VOUCHER_CACHE_KEY(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordUnseenCardsForOwner(uid: string | null, rewards: GrantedReward[]) {
  if (!uid || typeof window === 'undefined') return;
  try {
    const newCardIds = rewards
      .filter(
        r =>
          (r.type === 'trading_card' || r.type === 'pack_card') &&
          !r.is_duplicate &&
          (r.card_id || r.card_data?.id)
      )
      .map(r => String(r.card_id || r.card_data?.id));
    if (newCardIds.length === 0) return;
    const key = `am_unseen_cards_${uid}`;
    const existing: string[] = JSON.parse(localStorage.getItem(key) || '[]');
    const merged = Array.from(new Set([...existing, ...newCardIds]));
    localStorage.setItem(key, JSON.stringify(merged));
  } catch {}
}

const GOLD_BANNER_STYLE =
  'border-yellow-400/90 from-amber-950/45 via-zinc-950 to-black';

export const CRATE_SKIN_META: Record<
  string,
  {
    badge: string;
    ribbonTag: string;
    grad: string;
    auraPrimary: string;
    auraSecondary: string;
    beamHex: string;
  }
> = {
  holiday: {
    badge: '✦ SPECIAL GIFT HYPE BOX',
    ribbonTag: 'GOLD EDITION',
    grad: 'from-amber-400 via-yellow-200 to-yellow-500',
    auraPrimary: 'rgba(250, 204, 21, 0.52)',
    auraSecondary: 'rgba(245, 158, 11, 0.28)',
    beamHex: '#fde047'
  },
  contest: {
    badge: '🏆 CHAMPION PRIZE HYPE BOX',
    ribbonTag: 'TOP 5 SUPER FAN',
    grad: 'from-yellow-300 via-yellow-100 to-amber-400',
    auraPrimary: 'rgba(250, 204, 21, 0.62)',
    auraSecondary: 'rgba(254, 154, 0, 0.34)',
    beamHex: '#fef047'
  },
  maintenance: {
    badge: '⚡ THANK-YOU HYPE BOX',
    ribbonTag: 'SYSTEM BOOST',
    grad: 'from-amber-400 via-yellow-200 to-yellow-500',
    auraPrimary: 'rgba(250, 204, 21, 0.52)',
    auraSecondary: 'rgba(245, 158, 11, 0.28)',
    beamHex: '#fde047'
  },
  creator: {
    badge: '✦ VIP VAULT HYPE BOX',
    ribbonTag: 'VIP EXCLUSIVE',
    grad: 'from-yellow-300 via-amber-200 to-[#fe9a00]',
    auraPrimary: 'rgba(250, 204, 21, 0.58)',
    auraSecondary: 'rgba(254, 154, 0, 0.34)',
    beamHex: '#fde047'
  }
};

// ============================================================================
// CRISP KATANA SEAM SLASH + MECHANICAL VAULT UNSEAL + SHIMMER CHORD SFX ENGINE
// ============================================================================
class HypeBoxSfxEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;
  private lastSeamTickPct: number = -15;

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

  private playCustomUrl(url?: string, vol = 0.9): boolean {
    if (this.muted || !url || typeof window === 'undefined') return false;
    try {
      const a = new Audio(url);
      a.volume = vol;
      a.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  public resetSeamTracker() {
    this.lastSeamTickPct = -15;
  }

  private makeNoiseBuffer(ctx: AudioContext, durationSec: number, decayPow = 1.8): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * durationSec));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = t < 0.05 ? t / 0.05 : Math.pow(1 - (t - 0.05) / 0.95, decayPow);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buf;
  }

  public playSeamChargeTick(pct: number) {
    if (Math.abs(pct - this.lastSeamTickPct) < 10) return;
    this.lastSeamTickPct = pct;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const norm = Math.max(0, Math.min(1, pct / 100));

    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, 0.048, 2.2);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500 + norm * 2500, now);
    bp.Q.setValueAtTime(2.0, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

    noise.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    noise.start(now);
  }

  public playCrateUnsealSequence() {
    if (this.playCustomUrl(HYPE_BOX_CUSTOM_SFX_URLS.crateChargeAndBurst, 0.92)) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp Katana Blade Whip Across the Golden Seam (t = 0.0s)
    const whipNoise = ctx.createBufferSource();
    whipNoise.buffer = this.makeNoiseBuffer(ctx, 0.16, 2.3);
    const whipBp = ctx.createBiquadFilter();
    whipBp.type = 'bandpass';
    whipBp.frequency.setValueAtTime(900, now);
    whipBp.frequency.exponentialRampToValueAtTime(5600, now + 0.05);
    whipBp.frequency.exponentialRampToValueAtTime(1300, now + 0.16);
    whipBp.Q.setValueAtTime(1.4, now);

    const whipG = ctx.createGain();
    whipG.gain.setValueAtTime(0.01, now);
    whipG.gain.linearRampToValueAtTime(0.45, now + 0.025);
    whipG.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    whipNoise.connect(whipBp);
    whipBp.connect(whipG);
    whipG.connect(ctx.destination);
    whipNoise.start(now);

    // 2. Smooth Harmonic Energy Charge Swell (t = 0.04s -> 0.36s)
    const riser = ctx.createOscillator();
    riser.type = 'triangle';
    riser.frequency.setValueAtTime(180, now + 0.03);
    riser.frequency.exponentialRampToValueAtTime(1046.5, now + 0.35);

    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.005, now + 0.03);
    rg.gain.linearRampToValueAtTime(0.22, now + 0.32);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    riser.connect(rg);
    rg.connect(ctx.destination);
    riser.start(now + 0.03);
    riser.stop(now + 0.39);

    // 3. Vault Seal Pop + Warm Sub Bass Impact + Shimmering Bell Chord (t = 0.34s)
    const burstT = now + 0.34;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, burstT);
    sub.frequency.exponentialRampToValueAtTime(38, burstT + 0.48);

    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.001, burstT);
    subG.gain.linearRampToValueAtTime(0.48, burstT + 0.012);
    subG.gain.exponentialRampToValueAtTime(0.001, burstT + 0.5);

    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(burstT);
    sub.stop(burstT + 0.52);

    const hiss = ctx.createBufferSource();
    hiss.buffer = this.makeNoiseBuffer(ctx, 0.42, 2.0);
    const hissBp = ctx.createBiquadFilter();
    hissBp.type = 'bandpass';
    hissBp.frequency.setValueAtTime(4200, burstT);
    hissBp.frequency.exponentialRampToValueAtTime(1100, burstT + 0.4);
    hissBp.Q.setValueAtTime(1.2, burstT);

    const hissG = ctx.createGain();
    hissG.gain.setValueAtTime(0.3, burstT);
    hissG.gain.exponentialRampToValueAtTime(0.001, burstT + 0.42);

    hiss.connect(hissBp);
    hissBp.connect(hissG);
    hissG.connect(ctx.destination);
    hiss.start(burstT);

    const chord = [
      { freq: 523.25, delay: 0.0, dur: 1.15, amp: 0.14 },
      { freq: 659.25, delay: 0.035, dur: 1.2, amp: 0.13 },
      { freq: 783.99, delay: 0.07, dur: 1.25, amp: 0.14 },
      { freq: 1046.5, delay: 0.105, dur: 1.3, amp: 0.11 },
      { freq: 1567.98, delay: 0.14, dur: 1.35, amp: 0.09 }
    ];

    chord.forEach(n => {
      const t0 = burstT + n.delay;
      const car = ctx.createOscillator();
      car.type = 'sine';
      car.frequency.setValueAtTime(n.freq, t0);

      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(n.freq * 2.0, t0);
      const modG = ctx.createGain();
      modG.gain.setValueAtTime(n.freq * 0.32, t0);
      modG.gain.exponentialRampToValueAtTime(0.01, t0 + 0.2);
      mod.connect(modG);
      modG.connect(car.frequency);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(n.amp, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0007, t0 + n.dur);

      car.connect(g);
      g.connect(ctx.destination);
      mod.start(t0);
      car.start(t0);
      mod.stop(t0 + 0.22);
      car.stop(t0 + n.dur + 0.04);
    });
  }

  public playItemRevealChime(highEnergy = false) {
    if (this.playCustomUrl(HYPE_BOX_CUSTOM_SFX_URLS.itemSpotlight, 0.85)) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = highEnergy
      ? [587.33, 880.0, 1174.66, 1760.0]
      : [523.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.038;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.65);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }
}

export const hypeBoxSfx = new HypeBoxSfxEngine();

if (typeof document !== 'undefined' && !document.getElementById('sam-hype-crate-vfx-styles-v2')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'sam-hype-crate-vfx-styles-v2';
  styleEl.textContent = `
    @keyframes samCrateIdleFloatV2 {
      0%, 100% { transform: translate3d(0, 0px, 0); }
      50% { transform: translate3d(0, -7px, 0); }
    }
    @keyframes samCrateChargeTremorV2 {
      0%   { transform: translate3d(0, 0, 0) scale(1.01); }
      16%  { transform: translate3d(-2.5px, 1.5px, 0) rotate(-0.7deg) scale(1.025); }
      33%  { transform: translate3d(3px, -1.5px, 0) rotate(0.8deg) scale(1.038); }
      50%  { transform: translate3d(-3.5px, -1px, 0) rotate(-0.9deg) scale(1.05); }
      66%  { transform: translate3d(3.5px, 2px, 0) rotate(0.9deg) scale(1.062); }
      83%  { transform: translate3d(-2px, 1px, 0) rotate(-0.5deg) scale(1.072); }
      100% { transform: translate3d(0, 0, 0) scale(1.08); }
    }
    @keyframes samCrateKatanaSlashWhip {
      0% {
        transform: translateY(-50%) scaleX(0.03);
        transform-origin: left center;
        opacity: 0.95;
      }
      44% {
        transform: translateY(-50%) scaleX(1);
        transform-origin: left center;
        opacity: 1;
      }
      45% {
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
    @keyframes samCrateLid3DFlipOff {
      0% {
        transform: translate3d(0, -4px, 0) rotateX(0deg) rotateZ(0deg) scale(1.04);
        opacity: 1;
      }
      24% {
        transform: translate3d(-6px, -36px, 44px) rotateX(22deg) rotateZ(-5deg) scale(1.06);
        opacity: 1;
      }
      100% {
        transform: translate3d(-26px, -165px, 95px) rotateX(46deg) rotateZ(-15deg) scale(0.88);
        opacity: 0;
      }
    }
    @keyframes samCrateBase3DDropOff {
      0% {
        transform: translate3d(0, 4px, 0) rotateX(0deg) rotateZ(0deg) scale(1.04);
        opacity: 1;
      }
      24% {
        transform: translate3d(5px, 32px, 28px) rotateX(-16deg) rotateZ(3.5deg) scale(1.05);
        opacity: 1;
      }
      100% {
        transform: translate3d(20px, 155px, 60px) rotateX(-34deg) rotateZ(10deg) scale(0.9);
        opacity: 0;
      }
    }
    @keyframes samCrateEmblemSupernova {
      0% {
        transform: translate(-50%, -56%) scale(1.18);
        opacity: 1;
        filter: brightness(1.5) drop-shadow(0 0 24px #fef08a);
      }
      35% {
        transform: translate(-50%, -56%) scale(1.65);
        opacity: 0.95;
        filter: brightness(2.4) drop-shadow(0 0 38px #ffffff);
      }
      100% {
        transform: translate(-50%, -56%) scale(2.35);
        opacity: 0;
        filter: brightness(3) drop-shadow(0 0 48px #facc15);
      }
    }
    @keyframes samCrateSunburstRays {
      0% { transform: translate(-50%, -50%) rotate(0deg) scale(0.25); opacity: 0; }
      22% { transform: translate(-50%, -50%) rotate(18deg) scale(1.08); opacity: 1; }
      100% { transform: translate(-50%, -50%) rotate(68deg) scale(1.85); opacity: 0; }
    }
    @keyframes samCrateShockwaveExpand {
      0% { transform: translate(-50%, -50%) scale(0.18); opacity: 1; }
      65% { opacity: 0.75; }
      100% { transform: translate(-50%, -50%) scale(2.45); opacity: 0; }
    }
    @keyframes samCrateCoreFlash {
      0% { transform: scale(0.2); opacity: 0; }
      20% { transform: scale(1.15); opacity: 1; }
      100% { transform: scale(1.75); opacity: 0; }
    }
    @keyframes samCrateSparkFlyV2 {
      0% { transform: translate3d(0, 0, 0) scale(0.35); opacity: 0; }
      20% { opacity: 1; transform: translate3d(calc(var(--tx) * 0.28), calc(var(--ty) * 0.28), 0) scale(1.2); }
      100% { transform: translate3d(var(--tx), var(--ty), 0) scale(0.08); opacity: 0; }
    }
    @keyframes samSeamSwipeGuide {
      0%, 100% { transform: translateX(-42%); opacity: 0.25; }
      50% { transform: translateX(42%); opacity: 0.95; }
    }
    @keyframes samGoldSheenSweep {
      0% { transform: translateX(-170%) skewX(-24deg); opacity: 0; }
      22% { opacity: 0.75; }
      55% { transform: translateX(230%) skewX(-24deg); opacity: 0; }
      100% { transform: translateX(230%) skewX(-24deg); opacity: 0; }
    }
    @keyframes samItemSpotlightPop {
      0% { transform: translate3d(0, 22px, 0) scale(0.84); opacity: 0; filter: brightness(2.0); }
      62% { transform: translate3d(0, -4px, 0) scale(1.03); opacity: 1; filter: brightness(1.12); }
      100% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; filter: brightness(1); }
    }
    @keyframes samGoldFlameBreath {
      0%, 100% {
        filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.92)) drop-shadow(0 0 26px rgba(245, 158, 11, 0.52));
        transform: scale(1);
      }
      50% {
        filter: drop-shadow(0 0 20px rgba(254, 240, 138, 1)) drop-shadow(0 0 38px rgba(250, 204, 21, 0.85));
        transform: scale(1.05);
      }
    }
  `;
  document.head.appendChild(styleEl);
}

const BURST_PARTICLES = [
  { tx: '-145px', ty: '-105px', delay: '0ms', size: 6 },
  { tx: '150px', ty: '-95px', delay: '15ms', size: 5.5 },
  { tx: '-168px', ty: '14px', delay: '10ms', size: 5 },
  { tx: '172px', ty: '22px', delay: '25ms', size: 6 },
  { tx: '-122px', ty: '118px', delay: '20ms', size: 5 },
  { tx: '128px', ty: '112px', delay: '12ms', size: 6 },
  { tx: '-52px', ty: '-158px', delay: '30ms', size: 4.5 },
  { tx: '58px', ty: '-152px', delay: '8ms', size: 5 },
  { tx: '-66px', ty: '152px', delay: '35ms', size: 4.5 },
  { tx: '72px', ty: '156px', delay: '18ms', size: 5 },
  { tx: '-98px', ty: '-138px', delay: '22ms', size: 4 },
  { tx: '104px', ty: '-132px', delay: '28ms', size: 4.5 },
  { tx: '-158px', ty: '-48px', delay: '14ms', size: 5 },
  { tx: '162px', ty: '-44px', delay: '19ms', size: 5 },
  { tx: '0px', ty: '-172px', delay: '6ms', size: 5.5 },
  { tx: '4px', ty: '168px', delay: '24ms', size: 5 }
];

// ============================================================================
// 60FPS GPU-ACCELERATED 3D GOLD & OBSIDIAN HYPE BOX STAGE (SILKY FOIL-GRADE RIP!)
// ============================================================================
export const MangaCrateSlashStage: React.FC<{
  skinId: string;
  stage: 'sealed' | 'charging' | 'bursting' | 'slashing' | 'revealed';
  customArtUrl?: string | null;
  onSlash: () => void;
}> = ({ skinId, stage, customArtUrl, onSlash }) => {
  const skin = CRATE_SKIN_META[skinId] || CRATE_SKIN_META.holiday;
  const boxRef = useRef<HTMLDivElement | null>(null);
  const glareRafRef = useRef<number | null>(null);
  const gestureRef = useRef<{ active: boolean; startX: number } | null>(null);
  const [cutPct, setCutPct] = useState(0);
  const [glare, setGlare] = useState({ rx: 0, ry: 0, gx: 42, gy: 32 });

  const isCharging = stage === 'charging';
  const isBursting = stage === 'bursting' || stage === 'slashing';

  useEffect(() => {
    return () => {
      if (glareRafRef.current !== null) cancelAnimationFrame(glareRafRef.current);
    };
  }, []);

  useEffect(() => {
    if (stage === 'sealed') {
      setCutPct(0);
      hypeBoxSfx.resetSeamTracker();
    }
  }, [stage]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'sealed') return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    hypeBoxSfx.resetSeamTracker();
    gestureRef.current = { active: true, startX: e.clientX };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (gestureRef.current?.active && stage === 'sealed') {
      const dx = Math.abs(clientX - gestureRef.current.startX);
      const pct = Math.max(0, Math.min(100, (dx / (rect.width * 0.62)) * 100));
      setCutPct(pct);
      hypeBoxSfx.playSeamChargeTick(pct);
      if (pct >= 88) {
        gestureRef.current.active = false;
        setCutPct(100);
        setGlare(prev => ({ ...prev, rx: 0, ry: 0 }));
        onSlash();
        return;
      }
    }

    if (stage === 'sealed' && glareRafRef.current === null) {
      glareRafRef.current = requestAnimationFrame(() => {
        glareRafRef.current = null;
        const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
        setGlare({
          gx: Math.round(nx * 100),
          gy: Math.round(ny * 100),
          rx: -(ny - 0.5) * 13,
          ry: (nx - 0.5) * 15
        });
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setGlare({ rx: 0, ry: 0, gx: 42, gy: 32 });
    if (!gestureRef.current) return;
    const moved = Math.abs(e.clientX - gestureRef.current.startX);
    gestureRef.current = null;
    if (stage !== 'sealed') return;

    if (moved < 12) {
      setCutPct(100);
      onSlash();
    } else if (cutPct < 88) {
      setCutPct(0);
    }
  };

  // Static GPU-friendly metallic 24K gold border (no per-frame background-position CPU repaints!)
  const staticGoldRimStyle: React.CSSProperties = {
    backgroundImage:
      'linear-gradient(130deg, #a16207 0%, #facc15 24%, #fef9c3 50%, #eab308 76%, #854d0e 100%)'
  };

  return (
    <div className="flex flex-col items-center space-y-2.5 my-1">
      <div
        ref={boxRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          if (!gestureRef.current?.active) {
            setGlare({ rx: 0, ry: 0, gx: 42, gy: 32 });
          }
        }}
        style={{ perspective: '1200px', touchAction: 'none' }}
        className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto flex items-center justify-center cursor-pointer select-none group"
      >
        {/* Soft Warm Golden Ambient Halo */}
        <div
          className={`absolute -inset-8 rounded-full blur-3xl transition-all duration-300 pointer-events-none will-change-transform ${
            isBursting
              ? 'scale-150 opacity-100'
              : isCharging
              ? 'scale-125 opacity-100'
              : 'opacity-70 group-hover:opacity-100'
          }`}
          style={{
            background: `radial-gradient(circle, ${skin.auraPrimary} 0%, ${skin.auraSecondary} 48%, transparent 74%)`
          }}
        />

        {/* UNSEAL SUNBURST RAYS + DUAL CONCENTRIC SHOCKWAVES + 16 GOLDEN EMBERS */}
        {isBursting && (
          <>
            <div
              style={{
                animation: 'samCrateSunburstRays 0.64s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                background:
                  'repeating-conic-gradient(from 0deg at 50% 50%, rgba(254, 249, 195, 0.65) 0deg 10deg, transparent 10deg 24deg, rgba(250, 204, 21, 0.45) 24deg 32deg, transparent 32deg 45deg)',
                maskImage: 'radial-gradient(circle at 50% 50%, black 22%, transparent 70%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 22%, transparent 70%)'
              }}
              className="absolute left-1/2 top-1/2 w-[380px] h-[380px] z-30 pointer-events-none will-change-transform"
            />
            <div
              style={{
                animation: 'samCrateCoreFlash 0.56s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                background:
                  'radial-gradient(circle at center, #ffffff 0%, #fef08a 34%, #f59e0b 62%, transparent 78%)'
              }}
              className="absolute inset-0 rounded-full blur-md z-30 pointer-events-none will-change-transform"
            />
            <div
              style={{
                boxShadow: '0 0 36px 8px #facc15, inset 0 0 22px #fef9c3',
                animation: 'samCrateShockwaveExpand 0.58s cubic-bezier(0.16, 1, 0.3, 1) forwards'
              }}
              className="absolute left-1/2 top-1/2 w-44 h-44 rounded-full border-4 border-yellow-100 z-40 pointer-events-none will-change-transform"
            />
            <div
              style={{
                animation: 'samCrateShockwaveExpand 0.66s cubic-bezier(0.16, 1, 0.3, 1) 0.06s both'
              }}
              className="absolute left-1/2 top-1/2 w-36 h-36 rounded-full border-2 border-amber-300/90 z-40 pointer-events-none will-change-transform"
            />
            {BURST_PARTICLES.map((p, idx) => (
              <span
                key={idx}
                style={
                  {
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: '#fef9c3',
                    boxShadow: '0 0 10px 2px #fde047, 0 0 18px 4px #f59e0b',
                    '--tx': p.tx,
                    '--ty': p.ty,
                    animation: `samCrateSparkFlyV2 0.62s cubic-bezier(0.16, 1, 0.3, 1) ${p.delay} forwards`
                  } as React.CSSProperties
                }
                className="absolute left-1/2 top-1/2 rounded-full z-50 pointer-events-none will-change-transform"
              />
            ))}
          </>
        )}

        {/* OUTER IDLE FLOAT / CHARGE TREMOR LAYER (Separated from 3D pointer tilt so transforms never collide!) */}
        <div
          style={{
            transformStyle: 'preserve-3d',
            animation: isCharging
              ? 'samCrateChargeTremorV2 0.34s cubic-bezier(0.36, 0.07, 0.19, 0.97) forwards'
              : stage === 'sealed'
              ? 'samCrateIdleFloatV2 3.4s ease-in-out infinite'
              : undefined
          }}
          className="relative w-56 h-56 sm:w-64 sm:h-64 will-change-transform"
        >
          {/* INNER 3D INTERACTIVE POINTER TILT STAGE */}
          <div
            style={{
              transformStyle: 'preserve-3d',
              transform:
                stage === 'sealed'
                  ? `rotateX(${glare.rx}deg) rotateY(${glare.ry}deg)`
                  : 'rotateX(0deg) rotateY(0deg)',
              transition:
                glare.rx === 0 && glare.ry === 0
                  ? 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'transform 0.08s ease-out',
              filter: 'drop-shadow(0 22px 36px rgba(0, 0, 0, 0.85))'
            }}
            className="relative w-full h-full flex flex-col justify-between"
          >
            {/* ==================== TOP VAULT LID HALF ==================== */}
            <div
              style={{
                transformOrigin: '50% 0%',
                animation: isBursting
                  ? 'samCrateLid3DFlipOff 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                  : undefined
              }}
              className="relative h-[50%] w-full will-change-transform z-20"
            >
              <div
                style={{
                  ...staticGoldRimStyle,
                  transform: isCharging ? 'translate3d(0, -4px, 0)' : 'translate3d(0, 0, 0)',
                  transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
                  boxShadow:
                    '0 -6px 26px rgba(250, 204, 21, 0.24), 0 0 16px rgba(234, 179, 8, 0.32)'
                }}
                className="w-full h-full rounded-t-[36px] p-[4px] pb-0 relative"
              >
                <div className="w-full h-full rounded-t-[32px] bg-[#080705] relative overflow-hidden">
                  {customArtUrl && (
                    <img
                      src={customArtUrl}
                      alt=""
                      className="absolute inset-0 w-full h-[200%] object-cover object-top opacity-32 pointer-events-none"
                    />
                  )}
                  {/* Interactive Cursor-Tracking Gold Foil Specular Glare */}
                  <div
                    className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-55"
                    style={{
                      background: `radial-gradient(circle at ${glare.gx}% ${glare.gy * 2}%, rgba(255,255,255,0.85) 0%, rgba(253,224,71,0.28) 32%, rgba(245,158,11,0.14) 58%, transparent 82%)`
                    }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 100%, rgba(250, 204, 21, 0.2) 0%, transparent 68%)'
                    }}
                  />
                  <div
                    style={{ animation: 'samGoldSheenSweep 4.4s ease-in-out infinite' }}
                    className="absolute -inset-y-4 w-24 bg-gradient-to-r from-transparent via-yellow-100/25 to-transparent pointer-events-none will-change-transform"
                  />
                </div>

                {/* Attached Top-Lip Gold Seam Segments (Fly upward WITH the lid on burst!) */}
                <div
                  style={staticGoldRimStyle}
                  className={`absolute left-[3px] bottom-0 w-[calc(50%-54px)] sm:w-[calc(50%-60px)] rounded-r-full transition-all duration-200 ${
                    isCharging || isBursting
                      ? 'h-[3.5px] shadow-[0_0_20px_5px_#fef08a]'
                      : 'h-[2.5px] shadow-[0_0_10px_rgba(250,204,21,0.8)]'
                  }`}
                />
                <div
                  style={staticGoldRimStyle}
                  className={`absolute right-[3px] bottom-0 w-[calc(50%-54px)] sm:w-[calc(50%-60px)] rounded-l-full transition-all duration-200 ${
                    isCharging || isBursting
                      ? 'h-[3.5px] shadow-[0_0_20px_5px_#fef08a]'
                      : 'h-[2.5px] shadow-[0_0_10px_rgba(250,204,21,0.8)]'
                  }`}
                />
              </div>
            </div>

            {/* ==================== BOTTOM VAULT BASE HALF ==================== */}
            <div
              style={{
                transformOrigin: '50% 100%',
                animation: isBursting
                  ? 'samCrateBase3DDropOff 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                  : undefined
              }}
              className="relative h-[50%] w-full will-change-transform z-10"
            >
              <div
                style={{
                  ...staticGoldRimStyle,
                  transform: isCharging ? 'translate3d(0, 4px, 0)' : 'translate3d(0, 0, 0)',
                  transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
                  boxShadow:
                    '0 14px 34px rgba(0, 0, 0, 0.9), 0 4px 22px rgba(250, 204, 21, 0.24)'
                }}
                className="w-full h-full rounded-b-[36px] p-[4px] pt-0 relative"
              >
                <div className="w-full h-full rounded-b-[32px] bg-[#080705] relative overflow-hidden">
                  {customArtUrl && (
                    <img
                      src={customArtUrl}
                      alt=""
                      className="absolute inset-0 w-full h-[200%] -top-full object-cover object-bottom opacity-32 pointer-events-none"
                    />
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-50"
                    style={{
                      background: `radial-gradient(circle at ${glare.gx}% ${(glare.gy - 50) * 2}%, rgba(255,255,255,0.8) 0%, rgba(253,224,71,0.24) 32%, rgba(245,158,11,0.12) 58%, transparent 84%)`
                    }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 0%, rgba(250, 204, 21, 0.2) 0%, transparent 68%)'
                    }}
                  />
                  <div
                    style={{ animation: 'samGoldSheenSweep 4.4s ease-in-out 0.14s infinite' }}
                    className="absolute -inset-y-4 w-24 bg-gradient-to-r from-transparent via-yellow-100/20 to-transparent pointer-events-none will-change-transform"
                  />
                </div>

                {/* Attached Bottom-Lip Gold Seam Segments (Drop downward WITH the base on burst!) */}
                <div
                  style={staticGoldRimStyle}
                  className={`absolute left-[3px] top-0 w-[calc(50%-54px)] sm:w-[calc(50%-60px)] rounded-r-full transition-all duration-200 ${
                    isCharging || isBursting
                      ? 'h-[3.5px] shadow-[0_0_20px_5px_#fef08a]'
                      : 'h-[2.5px] shadow-[0_0_10px_rgba(250,204,21,0.8)]'
                  }`}
                />
                <div
                  style={staticGoldRimStyle}
                  className={`absolute right-[3px] top-0 w-[calc(50%-54px)] sm:w-[calc(50%-60px)] rounded-l-full transition-all duration-200 ${
                    isCharging || isBursting
                      ? 'h-[3.5px] shadow-[0_0_20px_5px_#fef08a]'
                      : 'h-[2.5px] shadow-[0_0_10px_rgba(250,204,21,0.8)]'
                  }`}
                />
              </div>
            </div>

            {/* ==================== SEAM LIGHT LEAK, SWIPE RAZOR TRAIL & CENTRAL 24K FLAME ==================== */}
            {/* Pressurized Golden Light Leaking From Inside the Cracking Seam During Charge */}
            {isCharging && (
              <div
                style={{
                  background:
                    'radial-gradient(ellipse at center, #ffffff 0%, #fef08a 45%, rgba(250,204,21,0) 75%)'
                }}
                className="absolute -inset-x-6 top-1/2 -translate-y-1/2 h-7 blur-sm z-30 pointer-events-none animate-pulse"
              />
            )}

            {/* Subtle Pulsing Seam Swipe Hint While Sealed (Matches Foil Wrapper Guide!) */}
            {stage === 'sealed' && cutPct <= 1 && (
              <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-3 z-30 pointer-events-none overflow-hidden flex items-center">
                <div
                  style={{ animation: 'samSeamSwipeGuide 2.3s ease-in-out infinite' }}
                  className="w-1/2 mx-auto h-[2px] rounded-full bg-gradient-to-r from-transparent via-yellow-100 to-transparent shadow-[0_0_10px_2px_#facc15]"
                />
              </div>
            )}

            {/* Tapered Razor Katana Blade Trail While Swiping Seam */}
            {stage === 'sealed' && cutPct > 1 && (
              <div className="absolute -inset-x-4 top-1/2 -translate-y-1/2 h-4 z-40 pointer-events-none flex items-center">
                <svg
                  viewBox="0 0 400 16"
                  preserveAspectRatio="none"
                  style={{ width: `${Math.min(100, cutPct)}%` }}
                  className="h-4 overflow-visible"
                >
                  <path
                    d="M 0,8 Q 200,4.2 400,8 Q 200,11.8 0,8 Z"
                    fill="#facc15"
                    style={{ filter: 'blur(2.4px)' }}
                  />
                  <path
                    d="M 2,8 Q 200,5.8 400,8 Q 200,10.2 2,8 Z"
                    fill="#fef08a"
                    style={{ filter: 'blur(0.8px)' }}
                  />
                  <path d="M 4,8 Q 200,7 400,8 Q 200,9 4,8 Z" fill="#ffffff" />
                  <ellipse
                    cx="398"
                    cy="8"
                    rx="7"
                    ry="2"
                    fill="#ffffff"
                    style={{ filter: 'drop-shadow(0 0 6px #facc15)' }}
                  />
                </svg>
              </div>
            )}

            {/* Full-Width Katana Blade Whip Flash Across Seam on Unseal Trigger */}
            {isCharging && (
              <div
                style={{
                  animation: 'samCrateKatanaSlashWhip 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                }}
                className="absolute -inset-x-12 top-1/2 h-5 z-50 pointer-events-none flex items-center overflow-visible will-change-transform"
              >
                <svg
                  viewBox="0 0 520 18"
                  preserveAspectRatio="none"
                  className="w-full h-4 overflow-visible"
                >
                  <path
                    d="M 0,9 Q 260,3.8 520,9 Q 260,14.2 0,9 Z"
                    fill="#f59e0b"
                    style={{ filter: 'blur(2.6px)' }}
                  />
                  <path
                    d="M 10,9 Q 260,5.8 510,9 Q 260,12.2 10,9 Z"
                    fill="#fef08a"
                    style={{ filter: 'blur(0.8px)' }}
                  />
                  <path d="M 18,9 Q 260,7.4 502,9 Q 260,10.6 18,9 Z" fill="#ffffff" />
                </svg>
              </div>
            )}

            {/* Pure Frameless 24K Gold Hype Flame Crest (Supernovas Outward on Burst!) */}
            <div
              style={
                isBursting
                  ? {
                      animation:
                        'samCrateEmblemSupernova 0.48s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                    }
                  : {
                      transform: isCharging
                        ? 'translate(-50%, -56%) scale(1.18)'
                        : 'translate(-50%, -56%) scale(1)',
                      transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)'
                    }
              }
              className="absolute left-1/2 top-1/2 z-30 flex items-center justify-center pointer-events-none will-change-transform"
            >
              <GoldHypeFlameEmblem
                sizeClass="w-24 h-24 sm:w-28 sm:h-28"
                animateBreath={stage === 'sealed'}
              />
            </div>
          </div>
        </div>
      </div>

      <span className="text-[9.5px] font-black uppercase tracking-[0.2em] text-yellow-300/85">
        {isCharging
          ? 'Katana Slash — Breaking Golden Seal...'
          : isBursting
          ? 'Vault Unsealed!'
          : cutPct > 4
          ? `Golden Seal ${Math.round(cutPct)}%`
          : '✂ Swipe Across Seam or Tap Box to Slash Open'}
      </span>
    </div>
  );
};

export function useUnopenedHypeBoxCount(userId: string | null): number {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!userId) {
      setCount(0);
      return;
    }
    try {
      const nowIso = new Date().toISOString();
      const { count: c, error } = await supabase
        .from('user_hype_box_inbox')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'unopened')
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`);
      if (error) throw error;
      setCount(Number(c || 0));
    } catch {
      setCount(0);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
    const handleUpdate = () => refresh();
    window.addEventListener('hypeBoxInboxUpdated', handleUpdate);
    return () => window.removeEventListener('hypeBoxInboxUpdated', handleUpdate);
  }, [refresh]);

  return count;
}

function toTradingCardItem(reward: GrantedReward, idx: number): TradingCardItem {
  const raw = (reward.card_data || {}) as Record<string, any>;
  const normR: CardRarity = normalizeRarity(raw.rarity || reward.rarity);
  return {
    id: String(raw.id || reward.card_id || `gift-card-${idx}`),
    name: String(raw.name || reward.title || 'Trading Card'),
    set_name: raw.set_name ?? undefined,
    series_slug: raw.series_slug ?? undefined,
    series_title: raw.series_title ?? undefined,
    series_logo_url: raw.series_logo_url ?? undefined,
    rarity: normR,
    card_number: raw.card_number != null ? String(raw.card_number) : undefined,
    front_image_url: String(raw.front_image_url || reward.image_url || ''),
    bg_zoom: typeof raw.bg_zoom === 'number' ? raw.bg_zoom : undefined,
    popout_layer_url: raw.popout_layer_url ?? undefined,
    layers: Array.isArray(raw.layers) ? raw.layers : undefined,
    title_config:
      raw.title_config && typeof raw.title_config === 'object'
        ? raw.title_config
        : undefined,
    isDuplicate: Boolean(reward.is_duplicate),
    dupeHypesAwarded:
      typeof reward.hypes_converted === 'number' && reward.hypes_converted >= 0
        ? reward.hypes_converted
        : normR === 'ultra_rare'
        ? 2
        : normR === 'rare'
        ? 1
        : 0,
    slotNumber: idx + 1,
    is_secret_preview: false,
    teaser_label: null,
    is_featured_rate_up: Boolean(raw.is_featured_rate_up)
  };
}

function splitNonCardItemsAndIndividualRipPacks(rewards: GrantedReward[]): {
  itemSteps: NonPackRevealStep[];
  ripPackGroups: { isSingleBonusCard: boolean; cards: GrantedReward[] }[];
} {
  const itemSteps: NonPackRevealStep[] = [];
  const singleBonusCards: GrantedReward[] = [];
  const rawPackCards: GrantedReward[] = [];

  for (const rw of rewards) {
    if (rw.type === 'pack_card') {
      rawPackCards.push(rw);
    } else if (rw.type === 'trading_card' || rw.type === 'duplicate_converted') {
      singleBonusCards.push(rw);
    } else {
      itemSteps.push({ kind: 'item', reward: rw });
    }
  }

  const ripPackGroups: { isSingleBonusCard: boolean; cards: GrantedReward[] }[] = [];

  singleBonusCards.forEach(sc => {
    ripPackGroups.push({ isSingleBonusCard: true, cards: [sc] });
  });

  if (rawPackCards.length > 0) {
    const byPackKey = new Map<string, GrantedReward[]>();
    rawPackCards.forEach((pc, idx) => {
      const key = String(pc.pack_instance_id || pc.pack_id || `default_pack`);
      const arr = byPackKey.get(key) || [];
      arr.push({ ...pc, amount: idx });
      byPackKey.set(key, arr);
    });

    for (const groupCards of byPackKey.values()) {
      const chunkSize = Math.max(1, Number(groupCards[0]?.cards_per_pack || 4));
      for (let i = 0; i < groupCards.length; i += chunkSize) {
        ripPackGroups.push({
          isSingleBonusCard: false,
          cards: groupCards.slice(i, i + chunkSize)
        });
      }
    }
  }

  return { itemSteps, ripPackGroups };
}

export const HypeBoxProfileBanner: React.FC<HypeBoxProfileBannerProps> = ({
  userId,
  onViewBinder,
  className = ''
}) => {
  const designatedWrappers = useDesignatedSingleCardWrappers();
  const [authViewerId, setAuthViewerId] = useState<string | null>(() => userId);
  const [boxes, setBoxes] = useState<InboxBoxRow[]>(() => {
    if (!userId || typeof window === 'undefined') return [];
    try {
      const cached = sessionStorage.getItem(UNOPENED_BOXES_CACHE_KEY(userId));
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [claimedVouchers, setClaimedVouchers] = useState<ClaimedPromoVoucher[]>(() =>
    readVouchersFromOwnerLocalCache(userId)
  );
  const [vouchersExpanded, setVouchersExpanded] = useState(false);

  const [loading, setLoading] = useState(false);
  const [activeGiftBox, setActiveGiftBox] = useState<InboxBoxRow | null>(null);
  const [stage, setStage] = useState<'sealed' | 'charging' | 'bursting' | 'revealed'>('sealed');
  const [sfxMuted, setSfxMuted] = useState<boolean>(hypeBoxSfx.muted);

  const [revealedRewards, setRevealedRewards] = useState<GrantedReward[]>([]);
  const [revealedHypes, setRevealedHypes] = useState(0);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [singleWrapperUrlState, setSingleWrapperUrlState] = useState<string | null>(null);

  const [storePackRip, setStorePackRip] = useState<ActiveStorePackRipState | null>(null);

  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptState | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forceHypeBoxTutorial, setForceHypeBoxTutorial] = useState<boolean>(false);

  const isStrictAccountOwner = Boolean(
    userId && authViewerId && String(userId) === String(authViewerId)
  );

  const { itemSteps, ripPackGroups } = useMemo(
    () => splitNonCardItemsAndIndividualRipPacks(revealedRewards),
    [revealedRewards]
  );

  const hasAnyCardRip = ripPackGroups.length > 0;
  const totalCeremonySteps = itemSteps.length + ripPackGroups.length;

  const toggleMute = () => {
    setSfxMuted(prev => {
      const next = !prev;
      hypeBoxSfx.muted = next;
      return next;
    });
  };

  useEffect(() => {
    if (!userId || typeof window === 'undefined') return;
    try {
      const cachedBoxes = sessionStorage.getItem(UNOPENED_BOXES_CACHE_KEY(userId));
      if (cachedBoxes) {
        const parsedBoxes = JSON.parse(cachedBoxes);
        if (Array.isArray(parsedBoxes)) setBoxes(parsedBoxes);
      }
    } catch {}
    try {
      const saved = sessionStorage.getItem(`am_pending_hype_rip_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved) as ActiveStorePackRipState;
        if (parsed && Array.isArray(parsed.pulledCards) && parsed.pulledCards.length > 0) {
          setStorePackRip({
            ...parsed,
            queuedPackRips: Array.isArray(parsed.queuedPackRips) ? parsed.queuedPackRips : []
          });
        }
      }
    } catch {}
  }, [userId]);

  const fetchInboxAndPrivateVouchers = useCallback(async () => {
    if (!userId) {
      setBoxes([]);
      setClaimedVouchers([]);
      return;
    }
    setLoading(true);
    try {
      const nowIso = new Date().toISOString();

      // 1. Fire unopened gift boxes query & cached auth session in parallel so the banner paints immediately!
      const [unopenedRes, sessionRes] = await Promise.all([
        supabase
          .from('user_hype_box_inbox')
          .select(
            'id, user_id, hype_box_id, title, sender_message, box_skin, custom_box_image_url, expires_at, status, created_at, box_snapshot'
          )
          .eq('user_id', userId)
          .eq('status', 'unopened')
          .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
          .order('created_at', { ascending: false }),
        supabase.auth.getSession()
      ]);

      if (unopenedRes.error) throw unopenedRes.error;
      const freshBoxes = (unopenedRes.data || []) as InboxBoxRow[];
      setBoxes(freshBoxes);
      setLoading(false);
      try {
        sessionStorage.setItem(UNOPENED_BOXES_CACHE_KEY(userId), JSON.stringify(freshBoxes));
      } catch {}

      let viewerUid = sessionRes?.data?.session?.user?.id || null;
      if (!viewerUid) {
        const { data: uRes } = await supabase.auth.getUser();
        viewerUid = uRes?.user?.id || null;
      }
      setAuthViewerId(viewerUid);

      const isOwner = Boolean(viewerUid && String(viewerUid) === String(userId));

      // 2. Load private voucher history in the background without blocking the Gift Banner
      if (isOwner) {
        const [{ data: openedRows }, { data: claimRows }] = await Promise.all([
          supabase
            .from('user_hype_box_inbox')
            .select('id, hype_box_id, title, status, created_at, box_snapshot')
            .eq('user_id', userId)
            .eq('status', 'opened')
            .order('created_at', { ascending: false })
            .limit(35),
          supabase
            .from('winner_prize_claims')
            .select('id, contest_month_label, rank, shop_discount_code, created_at')
            .eq('user_id', userId)
            .not('shop_discount_code', 'is', null)
            .order('created_at', { ascending: false })
            .limit(15)
        ]);

        const voucherMap = new Map<string, ClaimedPromoVoucher>();

        readVouchersFromOwnerLocalCache(userId).forEach(v => {
          if (v?.code) {
            voucherMap.set(`${v.code.toUpperCase()}::${v.sourceTitle}`, v);
          }
        });

        const openedBoxList = Array.isArray(openedRows) ? openedRows : [];
        const missingTemplateIds = Array.from(
          new Set(
            openedBoxList
              .filter(r => !r?.box_snapshot?.fixed_discount_code && r?.hype_box_id)
              .map(r => String(r.hype_box_id))
          )
        );

        const templateCodeMap = new Map<
          string,
          { code: string; label: string; shopUrl: string }
        >();
        if (missingTemplateIds.length > 0) {
          const { data: tplRows } = await supabase
            .from('collectable_hype_boxes')
            .select('id, fixed_discount_code, fixed_discount_label, fixed_bundle_items')
            .in('id', missingTemplateIds);
          (tplRows || []).forEach((t: any) => {
            if (t?.fixed_discount_code) {
              templateCodeMap.set(String(t.id), {
                code: String(t.fixed_discount_code).trim(),
                label: String(t.fixed_discount_label || 'VIP Store Promo Code').trim(),
                shopUrl:
                  String(t?.fixed_bundle_items?.discount_shop_url || '').trim() ||
                  DEFAULT_MERCH_STORE_URL
              });
            }
          });
        }

        openedBoxList.forEach((row: any) => {
          const snap = row?.box_snapshot || {};
          const tplFallback = row?.hype_box_id
            ? templateCodeMap.get(String(row.hype_box_id))
            : undefined;
          const code = String(
            snap.fixed_discount_code || tplFallback?.code || ''
          ).trim();
          if (!code) return;

          const label = String(
            snap.fixed_discount_label || tplFallback?.label || 'VIP Store Promo Code'
          ).trim();
          const shopUrl = String(
            snap?.fixed_bundle_items?.discount_shop_url ||
              snap?.discount_shop_url ||
              tplFallback?.shopUrl ||
              DEFAULT_MERCH_STORE_URL
          ).trim();
          const key = `${code.toUpperCase()}::${row.title || row.id}`;
          if (!voucherMap.has(key)) {
            voucherMap.set(key, {
              id: String(row.id),
              code,
              label,
              sourceTitle: String(row.title || 'Saturday AM Hype Box'),
              claimedAt: row.created_at || new Date().toISOString(),
              shopUrl
            });
          }
        });

        (claimRows || []).forEach((cl: any) => {
          const code = String(cl?.shop_discount_code || '').trim();
          if (!code) return;
          const srcTitle = `Rank #${cl.rank || 1} Winner (${cl.contest_month_label || 'Contest'})`;
          const key = `${code.toUpperCase()}::${srcTitle}`;
          if (!voucherMap.has(key)) {
            voucherMap.set(key, {
              id: `claim_${cl.id}`,
              code,
              label: 'Contest Winner Store Discount',
              sourceTitle: srcTitle,
              claimedAt: cl.created_at || new Date().toISOString(),
              shopUrl: DEFAULT_MERCH_STORE_URL
            });
          }
        });

        const mergedVoucherList = Array.from(voucherMap.values());
        setClaimedVouchers(mergedVoucherList);
        if (userId && typeof window !== 'undefined') {
          try {
            localStorage.setItem(LOCAL_VOUCHER_CACHE_KEY(userId), JSON.stringify(mergedVoucherList.slice(0, 30)));
          } catch {}
        }
      } else {
        setClaimedVouchers([]);
      }
    } catch {
      setBoxes([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchInboxAndPrivateVouchers();
    const handleUpdate = () => fetchInboxAndPrivateVouchers();
    window.addEventListener('hypeBoxInboxUpdated', handleUpdate);
    window.addEventListener('winnerClaimsUpdated', handleUpdate);
    return () => {
      window.removeEventListener('hypeBoxInboxUpdated', handleUpdate);
      window.removeEventListener('winnerClaimsUpdated', handleUpdate);
    };
  }, [fetchInboxAndPrivateVouchers]);

  const launchMultiPackRipQueue = useCallback(
    (
      box: InboxBoxRow,
      groups: { isSingleBonusCard: boolean; cards: GrantedReward[] }[],
      allRewards: GrantedReward[],
      totalHypes: number,
      singleWrapperOverride?: string | null
    ) => {
      if (groups.length === 0) return;

      const totalPacksCount = groups.length;
      const entries: SinglePackRipEntry[] = groups.map((grp, grpIdx) => {
        const first = grp.cards[0];
        const singleCardRarityStr =
          first?.card_data?.rarity || first?.rarity || 'common';
        const customBoxSingleWrapper =
          singleWrapperOverride ||
          first?.wrapper_image_url ||
          box.box_snapshot?.single_card_wrapper_url ||
          null;

        const wrapperUrl = grp.isSingleBonusCard
          ? customBoxSingleWrapper ||
            pickSingleCardWrapperForRarity(
              singleCardRarityStr,
              designatedWrappers,
              first?.pack_image_url || box.custom_box_image_url
            )
          : first?.pack_image_url ||
            singleWrapperOverride ||
            box.custom_box_image_url ||
            DEFAULT_SINGLE_CARD_WRAPPER_URL;

        const baseTitle = grp.isSingleBonusCard
          ? 'Bonus Hype Card'
          : first?.pack_name || 'Saturday AM Booster Pack';

        const packLabel =
          totalPacksCount > 1
            ? `${baseTitle} (Pack ${grpIdx + 1} of ${totalPacksCount})`
            : baseTitle;

        const singleCardRarity = grp.isSingleBonusCard
          ? normalizeRarity(first?.card_data?.rarity || first?.rarity)
          : null;

        return {
          inboxId: box.id,
          boxTitle: box.title,
          packId: grp.isSingleBonusCard ? null : first?.pack_id || null,
          packTitle: packLabel,
          wrapperImageUrl: wrapperUrl,
          pulledCards: grp.cards.map((rw, i) => toTradingCardItem(rw, i)),
          slot3RareOdds: Number(first?.slot3_rare_odds ?? 20),
          slot4UltraOdds:
            singleCardRarity === 'ultra_rare'
              ? 100
              : Number(first?.slot4_ultra_odds ?? 15),
          dupeHypesCommon: Number(first?.dupe_hypes_common ?? 0),
          dupeHypesRare: Number(first?.dupe_hypes_rare ?? 1),
          dupeHypesUltra: Number(first?.dupe_hypes_ultra ?? 2),
          allRewardsForReceipt: allRewards,
          totalHypesGranted: totalHypes
        };
      });

      const [firstEntry, ...remainingQueue] = entries;
      const initialRipState: ActiveStorePackRipState = {
        ...firstEntry,
        queuedPackRips: remainingQueue
      };

      if (userId && typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(
            `am_pending_hype_rip_${userId}`,
            JSON.stringify(initialRipState)
          );
        } catch {}
      }

      setActiveGiftBox(null);
      setStage('sealed');
      setStorePackRip(initialRipState);
    },
    [userId, designatedWrappers]
  );

  const executeClaim = useCallback(
    async (
      box: InboxBoxRow,
      fastClaim: boolean
    ): Promise<(ReceiptState & { singleCardWrapperUrl?: string | null }) | null> => {
      if (!userId || claimingId) return null;
      setClaimingId(box.id);
      setErrorMsg(null);
      setCopiedCode(null);

      try {
        const { data, error } = await supabase.rpc('claim_hype_box_inbox_item', {
          p_inbox_id: box.id,
          p_fast_claim: fastClaim
        });
        if (error) throw error;

        if (!data?.ok) {
          if (data?.reason === 'expired') {
            setBoxes(prev => {
              const next = prev.filter(item => item.id !== box.id);
              try {
                sessionStorage.setItem(UNOPENED_BOXES_CACHE_KEY(userId), JSON.stringify(next));
              } catch {}
              return next;
            });
            setActiveGiftBox(null);
            window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
            setErrorMsg('This Hype Box has expired.');
            return null;
          }
          throw new Error(data?.reason || 'Could not claim this Hype Box.');
        }

        const rewards = Array.isArray(data.rewards)
          ? (data.rewards as GrantedReward[])
          : [];
        const totalHypes =
          typeof data.total_hypes_granted === 'number'
            ? data.total_hypes_granted
            : rewards.reduce(
                (sum, r) =>
                  sum +
                  Number(r.amount || 0) +
                  (fastClaim && r.is_duplicate ? Number(r.hypes_converted || 0) : 0),
                0
              );

        rewards.forEach(rw => {
          if ((rw.type === 'discount_code' || rw.code) && rw.code) {
            saveVoucherToOwnerLocalCache(userId, {
              id: box.id,
              code: String(rw.code).trim(),
              label: String(rw.title || 'VIP Store Promo Code').trim(),
              sourceTitle: String(data.title || box.title || 'Saturday AM Hype Box'),
              claimedAt: new Date().toISOString(),
              shopUrl:
                String(
                  rw.shop_url ||
                    box.box_snapshot?.fixed_bundle_items?.discount_shop_url ||
                    DEFAULT_MERCH_STORE_URL
                ).trim() || DEFAULT_MERCH_STORE_URL
            });
          }
        });

        recordUnseenCardsForOwner(userId, rewards);

        setBoxes(prev => {
          const next = prev.filter(item => item.id !== box.id);
          try {
            sessionStorage.setItem(UNOPENED_BOXES_CACHE_KEY(userId), JSON.stringify(next));
          } catch {}
          return next;
        });
        window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
        window.dispatchEvent(new Event('profileUpdated'));
        window.dispatchEvent(new Event('tradingCardsUpdated'));
        window.dispatchEvent(new Event('collectableBooksUpdated'));

        let resolvedSingleWrapper: string | null =
          data.single_card_wrapper_url ||
          box.box_snapshot?.single_card_wrapper_url ||
          null;

        if (!resolvedSingleWrapper && box.hype_box_id) {
          try {
            const { data: tplRow } = await supabase
              .from('collectable_hype_boxes')
              .select('single_card_wrapper_url')
              .eq('id', box.hype_box_id)
              .maybeSingle();
            if (tplRow?.single_card_wrapper_url) {
              resolvedSingleWrapper = tplRow.single_card_wrapper_url;
            }
          } catch {}
        }

        return {
          inboxId: box.id,
          title: data.title || box.title || 'Hype Box',
          alreadyClaimed: Boolean(data.already_claimed),
          totalHypesGranted: totalHypes,
          rewards,
          singleCardWrapperUrl: resolvedSingleWrapper
        };
      } catch (err: any) {
        setErrorMsg(err?.message || 'Claim failed. Please try again.');
        return null;
      } finally {
        setClaimingId(null);
      }
    },
    [userId, claimingId]
  );

  const handleSlashOpen = async (box: InboxBoxRow) => {
    if (claimingId || stage !== 'sealed') return;

    hypeBoxSfx.playCrateUnsealSequence();
    setStage('charging');

    const claimPromise = executeClaim(box, false);
    await new Promise(resolve => setTimeout(resolve, 340));

    setStage('bursting');
    const [res] = await Promise.all([
      claimPromise,
      new Promise(resolve => setTimeout(resolve, 560))
    ]);

    if (!res) {
      setStage('sealed');
      return;
    }

    setSingleWrapperUrlState(res.singleCardWrapperUrl || null);
    const split = splitNonCardItemsAndIndividualRipPacks(res.rewards);

    if (split.itemSteps.length === 0 && split.ripPackGroups.length > 0) {
      launchMultiPackRipQueue(
        box,
        split.ripPackGroups,
        res.rewards,
        res.totalHypesGranted,
        res.singleCardWrapperUrl
      );
      return;
    }

    setRevealedRewards(res.rewards);
    setRevealedHypes(res.totalHypesGranted);
    setCurrentStepIdx(0);
    setStage('revealed');
  };

  const handleClaimAndCloseSkip = async (box: InboxBoxRow) => {
    const res = await executeClaim(box, true);
    if (res) {
      hypeBoxSfx.playItemRevealChime(true);
      setActiveGiftBox(null);
      setStage('sealed');
      setReceipt(res);
    }
  };

  const finishCeremonyToReceipt = () => {
    if (!activeGiftBox) return;
    hypeBoxSfx.playItemRevealChime(true);
    const doneBox = activeGiftBox;
    setActiveGiftBox(null);
    setStage('sealed');
    setReceipt({
      inboxId: doneBox.id,
      title: doneBox.title,
      alreadyClaimed: false,
      totalHypesGranted: revealedHypes,
      rewards: revealedRewards
    });
  };

  const handleAdvanceItemReveal = () => {
    if (!activeGiftBox) return;
    if (currentStepIdx < itemSteps.length - 1) {
      hypeBoxSfx.playItemRevealChime(false);
      setCurrentStepIdx(prev => prev + 1);
      return;
    }
    if (hasAnyCardRip) {
      launchMultiPackRipQueue(
        activeGiftBox,
        ripPackGroups,
        revealedRewards,
        revealedHypes,
        singleWrapperUrlState
      );
      return;
    }
    finishCeremonyToReceipt();
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const renderActualItemReveal = (reward: GrantedReward, idx: number) => {
    if (reward.type === 'trading_card' || reward.type === 'duplicate_converted') {
      const cardR = reward.card_data?.rarity || reward.rarity || 'common';
      const sealedWrapper =
        singleWrapperUrlState ||
        reward.wrapper_image_url ||
        pickSingleCardWrapperForRarity(
          cardR,
          designatedWrappers,
          reward.pack_image_url || activeGiftBox?.custom_box_image_url
        );
      return (
        <div
          key={`spotlight-sealed-card-${idx}`}
          style={{ animation: 'samItemSpotlightPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both' }}
          className="flex flex-col items-center space-y-3 py-3"
        >
          <div className="w-44 sm:w-48">
            <FoilPackWrapperVisual wrapperUrl={sealedWrapper} title="Bonus Hype Card" />
          </div>
          <span className="px-3.5 py-1 rounded-md bg-yellow-300 text-black text-[10px] font-black uppercase tracking-widest">
            SEALED 1-CARD FOIL PACK • READY TO RIP
          </span>
        </div>
      );
    }

    if (reward.type === 'collectable_book') {
      const rawBook = (reward.item_data || {}) as Partial<CollectableBookItem>;
      const bookObj: CollectableBookItem = {
        id: String(rawBook.id || reward.item_id || `gift-book-${idx}`),
        title: String(rawBook.title || reward.title || '3D Tankōbon Book'),
        volume_label: rawBook.volume_label || 'VOL 01',
        book_format: rawBook.book_format || 'tankobon',
        front_cover_url: String(rawBook.front_cover_url || reward.image_url || ''),
        spine_image_url: rawBook.spine_image_url || null,
        book_config: rawBook.book_config || undefined
      };

      return (
        <div
          key={`spotlight-book-${idx}`}
          style={{ animation: 'samItemSpotlightPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both' }}
          className="flex flex-col items-center text-center space-y-4 py-5 px-4 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-black border border-amber-400/50 max-w-md mx-auto"
        >
          {bookObj.front_cover_url ? (
            <div className="py-1">
              <Tankobon3DBook
                book={bookObj}
                widthPx={168}
                initialRotateY={32}
                initialRotateX={6}
                interactiveDrag={true}
              />
            </div>
          ) : (
            <div className="w-28 h-40 rounded-xl bg-amber-950/60 border-2 border-amber-300 flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-amber-300" />
            </div>
          )}
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              3D Tankōbon Volume Unlocked • Drag to Spin
            </span>
            <h4 className="text-2xl font-black italic uppercase text-white">
              {reward.title}
            </h4>
          </div>
        </div>
      );
    }

    if (reward.type === 'card_skin') {
      const rawSkin = (reward.item_data || {}) as Partial<CardSkinRolodexItem>;
      const skinObj: CardSkinRolodexItem = {
        id: String(rawSkin.id || reward.item_id || `gift-skin-${idx}`),
        name: String(rawSkin.name || reward.title || 'Hype Card Skin'),
        image_url: String(rawSkin.image_url || reward.image_url || ''),
        signature_stamps: Array.isArray(rawSkin.signature_stamps)
          ? rawSkin.signature_stamps
          : []
      };

      return (
        <div
          key={`spotlight-skin-${idx}`}
          style={{ animation: 'samItemSpotlightPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both' }}
          className="flex flex-col items-center text-center space-y-4 py-6 px-5 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-black border border-yellow-400/50 max-w-md mx-auto"
        >
          {skinObj.image_url ? (
            <div className="w-full max-w-[330px]">
              <HypeCardSkinVisual
                skin={skinObj}
                badgeText="NEW SKIN"
                interactiveTilt={true}
              />
            </div>
          ) : (
            <div className="w-40 h-28 rounded-2xl bg-amber-950/50 border-2 border-yellow-400 flex items-center justify-center">
              <Layers className="w-12 h-12 text-yellow-300" />
            </div>
          )}
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300">
              Hype Card Skin Added to Your Rolodex
            </span>
            <h4 className="text-2xl font-black italic uppercase text-white">
              {reward.title}
            </h4>
          </div>
        </div>
      );
    }

    if (reward.type === 'avatar') {
      return (
        <div
          key={`spotlight-avatar-${idx}`}
          style={{ animation: 'samItemSpotlightPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both' }}
          className="flex flex-col items-center text-center space-y-4 py-6 px-4 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-black border border-yellow-400/50 max-w-md mx-auto"
        >
          {reward.image_url ? (
            <div className="relative p-1.5 rounded-full bg-gradient-to-tr from-yellow-500 via-yellow-200 to-amber-400 shadow-[0_0_35px_rgba(250,204,21,0.55)]">
              <img
                src={reward.image_url}
                alt={reward.title}
                className="w-32 h-32 sm:w-36 sm:h-36 rounded-full object-cover bg-zinc-950 border-2 border-black"
              />
            </div>
          ) : (
            <UserCircle2 className="w-24 h-24 text-yellow-300" />
          )}
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300">
              Unlocked Exclusive Avatar
            </span>
            <h4 className="text-2xl font-black italic uppercase text-white">
              {reward.title}
            </h4>
          </div>
        </div>
      );
    }

    if ((reward.type === 'discount_code' || reward.code) && reward.code) {
      const targetShopUrl =
        reward.shop_url ||
        activeGiftBox?.box_snapshot?.fixed_bundle_items?.discount_shop_url ||
        DEFAULT_MERCH_STORE_URL;

      return (
        <div
          key={`spotlight-code-${idx}`}
          style={{ animation: 'samItemSpotlightPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both' }}
          className="relative overflow-hidden flex flex-col items-center text-center space-y-4 py-6 px-5 rounded-3xl bg-gradient-to-br from-amber-950/70 via-zinc-950 to-black border-2 border-yellow-400 max-w-md mx-auto shadow-[0_0_38px_rgba(250,204,21,0.28)]"
        >
          <div
            aria-hidden="true"
            className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-zinc-950 border-r-2 border-yellow-400"
          />
          <div
            aria-hidden="true"
            className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-zinc-950 border-l-2 border-yellow-400"
          />

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/15 border border-yellow-300/60 text-yellow-200 text-[9.5px] font-black uppercase tracking-widest">
            <Ticket className="w-3.5 h-3.5 text-yellow-300" /> VIP Store Reward Voucher
          </div>

          <div className="space-y-1">
            <h4 className="text-xl sm:text-2xl font-black italic uppercase text-white">
              {reward.title}
            </h4>
            <p className="text-[10.5px] font-bold text-zinc-400">
              Saved privately to your Profile Vouchers so you can revisit &amp; copy it anytime!
            </p>
          </div>

          <div className="w-full flex items-center justify-between gap-2.5 bg-black border-2 border-dashed border-yellow-400/80 rounded-2xl px-4 py-3">
            <span className="font-mono text-base sm:text-lg font-black tracking-widest text-yellow-300 select-all truncate">
              {reward.code}
            </span>
            <button
              type="button"
              onClick={() => handleCopyCode(reward.code!)}
              className="px-3.5 py-2 rounded-xl bg-yellow-300 hover:bg-white text-black text-[10px] font-black uppercase flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              {copiedCode === reward.code ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Code
                </>
              )}
            </button>
          </div>

          <a
            href={targetShopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-yellow-300 hover:text-white transition-colors"
          >
            <span>Redeem at Saturday AM Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      );
    }

    return (
      <div
        key={`spotlight-hypes-${idx}`}
        style={{ animation: 'samItemSpotlightPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) both' }}
        className="flex flex-col items-center text-center space-y-4 py-6 px-4 rounded-2xl bg-gradient-to-b from-amber-950/45 via-zinc-950 to-black border border-yellow-400/60 max-w-md mx-auto shadow-[0_0_32px_rgba(250,204,21,0.28)]"
      >
        <div className="w-28 h-28 rounded-full bg-[#080705] border-2 border-yellow-400 flex items-center justify-center shadow-[0_0_30px_rgba(250,204,21,0.6)]">
          <GoldHypeFlameEmblem sizeClass="w-16 h-16" animateBreath />
        </div>
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300">
            Vaulted Hypes Credited
          </span>
          <h4 className="text-3xl font-black italic uppercase text-white">
            {reward.title}
          </h4>
        </div>
      </div>
    );
  };

  const renderReceiptItem = (reward: GrantedReward, idx: number) => {
    const isCardReward =
      reward.type === 'trading_card' ||
      reward.type === 'pack_card' ||
      reward.type === 'duplicate_converted';

    if (isCardReward && (reward.card_data || reward.image_url)) {
      const cardObj = toTradingCardItem(reward, idx);
      const normR: CardRarity = normalizeRarity(cardObj.rarity);
      const meta = RARITY_META[normR];
      const isDupe =
        reward.type === 'duplicate_converted' || Boolean(reward.is_duplicate);

      return (
        <div
          key={`${reward.type}-${reward.title}-${idx}`}
          className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-black/75 border border-zinc-800"
        >
          <div className="w-full max-w-[190px]">
            <MarvelSnap3DCard card={cardObj} compact />
          </div>
          <span
            className={`px-3 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-widest ${meta.badgeBg}`}
          >
            {cardObj.name} • {meta.label}
          </span>
          {isDupe && (
            <span className="text-[10px] font-black uppercase text-amber-300">
              {reward.type === 'duplicate_converted'
                ? reward.hypes_converted && reward.hypes_converted > 0
                  ? `Duplicate → +${reward.hypes_converted} Vaulted Hype${reward.hypes_converted > 1 ? 's' : ''}`
                  : 'Duplicate → Extra Binder Copy'
                : 'Resolved in Pack Summary'}
            </span>
          )}
        </div>
      );
    }

    if (reward.type === 'card_skin' && reward.image_url) {
      const rawSkin = (reward.item_data || {}) as Partial<CardSkinRolodexItem>;
      return (
        <div
          key={`skin-${reward.title}-${idx}`}
          className="flex flex-col items-center justify-between gap-2 p-3 rounded-2xl bg-black/75 border border-zinc-800"
        >
          <div className="w-full">
            <HypeCardSkinVisual
              skin={{
                id: String(rawSkin.id || idx),
                name: reward.title,
                image_url: reward.image_url,
                signature_stamps: rawSkin.signature_stamps
              }}
              compact
            />
          </div>
          <span className="text-[10px] font-black uppercase text-yellow-300 truncate max-w-full">
            Hype Card Skin • {reward.title}
          </span>
        </div>
      );
    }

    return (
      <div
        key={`${reward.type}-${reward.title}-${idx}`}
        className="flex items-center justify-between gap-3 rounded-xl bg-black border border-zinc-800 p-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          {reward.image_url ? (
            <img
              src={reward.image_url}
              alt={reward.title}
              className={`w-12 h-12 object-cover border border-yellow-400/60 shrink-0 ${
                reward.type === 'avatar' ? 'rounded-full' : 'rounded-lg'
              }`}
            />
          ) : reward.type === 'vaulted_hypes' ? (
            <div className="w-12 h-12 rounded-lg bg-[#080705] border border-yellow-400/60 flex items-center justify-center shrink-0">
              <GoldHypeFlameEmblem sizeClass="w-7 h-7" />
            </div>
          ) : reward.code ? (
            <div className="w-12 h-12 rounded-lg bg-amber-950/50 border border-yellow-400/70 flex items-center justify-center shrink-0">
              <Ticket className="w-6 h-6 text-yellow-300" />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-yellow-300" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate">{reward.title}</div>
            <div className="text-[10px] font-bold uppercase text-zinc-400">
              {reward.code ? `Promo Code: ${reward.code}` : reward.type.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        {reward.code && (
          <button
            type="button"
            onClick={() => handleCopyCode(reward.code!)}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-yellow-400/50 text-yellow-300 text-[10px] font-black uppercase flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copiedCode === reward.code ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy
              </>
            )}
          </button>
        )}
      </div>
    );
  };

  const topBox = boxes[0] || null;
  const isClaiming = topBox ? claimingId === topBox.id : false;

  const activeItemStep = itemSteps[currentStepIdx];
  const isAnimatingUnseal = stage === 'charging' || stage === 'bursting';

  const ripCtaLabel =
    ripPackGroups.length > 1
      ? `Next: Rip ${ripPackGroups.length} Sealed Packs!`
      : ripPackGroups[0]?.isSingleBonusCard
      ? 'Final Reveal: Rip Sealed Bonus Card!'
      : 'Final Reveal: Rip Booster Pack!';

  return (
    <>
      {receipt && !storePackRip && (
        <div
          className={`rounded-2xl border-2 border-yellow-400 bg-zinc-950 p-5 text-white space-y-4 shadow-[0_0_30px_rgba(250,204,21,0.22)] ${className}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-yellow-300 shrink-0" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300">
                  {receipt.alreadyClaimed ? 'Already Claimed' : 'Gifts Received'}
                </span>
                <h3 className="text-lg font-black italic uppercase text-white">
                  {receipt.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                fetchInboxAndPrivateVouchers();
              }}
              aria-label="Close receipt"
              className="p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {receipt.totalHypesGranted > 0 && (
            <div className="rounded-xl bg-amber-950/40 border border-yellow-400/50 px-3.5 py-2 text-xs font-black text-amber-200 flex items-center gap-2">
              <GoldHypeFlameEmblem sizeClass="w-4 h-4" />
              <span>+{receipt.totalHypesGranted} Total Vaulted Hypes added to your profile</span>
            </div>
          )}

          {receipt.rewards.length === 0 ? (
            <p className="text-xs font-bold text-zinc-300">
              Your Hype Box has been claimed and added to your account.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {receipt.rewards.map((reward, idx) => renderReceiptItem(reward, idx))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {onViewBinder && (
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  fetchInboxAndPrivateVouchers();
                  onViewBinder();
                }}
                className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-black uppercase tracking-wider text-yellow-300 hover:text-white cursor-pointer"
              >
                View Hype Haven
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                fetchInboxAndPrivateVouchers();
              }}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black text-xs font-black uppercase tracking-widest cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* SHIMMERING GOLD UNOPENED HYPE BOX PROFILE BANNER */}
      {!receipt && topBox && (
        <div
          className={`rounded-2xl border-2 bg-gradient-to-r p-4 sm:p-5 text-white shadow-[0_0_28px_rgba(250,204,21,0.22)] space-y-2 ${GOLD_BANNER_STYLE} ${className}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="relative w-12 h-12 rounded-2xl border-2 border-yellow-300 bg-[#080705] flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(250,204,21,0.4)] overflow-hidden">
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2.5 h-[2px] bg-yellow-300" />
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-[2px] bg-yellow-300" />
                <div className="relative z-10 -translate-y-0.5">
                  <GoldHypeFlameEmblem sizeClass="w-7 h-7" />
                </div>
              </div>

              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-yellow-300">
                  Unopened Hype Box {boxes.length > 1 ? `(${boxes.length} waiting)` : ''}
                </div>
                <h3 className="text-base font-black italic uppercase text-white">
                  {topBox.title}
                </h3>
                {topBox.sender_message && (
                  <p className="text-xs font-bold text-zinc-300 mt-0.5">
                    {topBox.sender_message}
                  </p>
                )}
                {topBox.expires_at && (
                  <p className="text-[10px] font-bold text-zinc-400 mt-1">
                    Claim before {new Date(topBox.expires_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={isClaiming}
              onClick={() => {
                setErrorMsg(null);
                setStage('sealed');
                setRevealedRewards([]);
                setRevealedHypes(0);
                setCurrentStepIdx(0);
                setSingleWrapperUrlState(null);
                setActiveGiftBox(topBox);
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black text-xs font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-[0_0_22px_rgba(250,204,21,0.45)] shrink-0"
            >
              <Gift className="w-3.5 h-3.5" /> Open your Gift
            </button>
          </div>

          {errorMsg && <p className="text-xs font-bold text-red-400">{errorMsg}</p>}
        </div>
      )}

      {/* STRICTLY PRIVATE OWNER-ONLY PROMO VOUCHER WALLET */}
      {isStrictAccountOwner && claimedVouchers.length > 0 && (
        <div
          className={`rounded-2xl border border-yellow-400/50 bg-gradient-to-r from-zinc-950 via-black to-amber-950/30 text-white overflow-hidden shadow-[0_0_22px_rgba(250,204,21,0.12)] ${
            topBox || receipt ? 'mt-3' : ''
          } ${className}`}
        >
          <button
            type="button"
            onClick={() => setVouchersExpanded(prev => !prev)}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors cursor-pointer text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-yellow-400/15 border border-yellow-400/60 flex items-center justify-center shrink-0">
                <Ticket className="w-4 h-4 text-yellow-300" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black italic uppercase tracking-wider text-yellow-300">
                    My Claimed Promo Codes &amp; Store Vouchers ({claimedVouchers.length})
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[8.5px] font-black uppercase tracking-widest text-zinc-400">
                    <Lock className="w-2.5 h-2.5 text-yellow-300" /> Private • Visible Only to You
                  </span>
                </div>
                <p className="text-[10px] font-bold text-zinc-400 truncate">
                  Tap to view, copy, or redeem your Saturday AM Store discount codes anytime
                </p>
              </div>
            </div>

            {vouchersExpanded ? (
              <ChevronUp className="w-4 h-4 text-yellow-300 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-yellow-300 shrink-0" />
            )}
          </button>

          {vouchersExpanded && (
            <div className="px-4 pb-4 pt-1 border-t border-zinc-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 animate-fade-in">
              {claimedVouchers.map(v => (
                <div
                  key={`${v.id}-${v.code}`}
                  className="relative overflow-hidden rounded-2xl bg-black border border-yellow-400/50 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-yellow-300">
                        <Tag className="w-3 h-3" /> {v.label}
                      </span>
                      <div className="text-[10.5px] font-bold text-zinc-400 truncate mt-0.5">
                        From: {v.sourceTitle}
                      </div>
                    </div>

                    <a
                      href={v.shopUrl || DEFAULT_MERCH_STORE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <span>Visit Store</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-zinc-950 border border-dashed border-yellow-400/60 rounded-xl px-3 py-2">
                    <span className="font-mono text-sm font-black tracking-widest text-yellow-300 select-all truncate">
                      {v.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(v.code)}
                      className="px-3 py-1 rounded-lg bg-yellow-300 hover:bg-white text-black text-[9.5px] font-black uppercase flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                    >
                      {copiedCode === v.code ? (
                        <>
                          <Check className="w-3 h-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!receipt && !topBox && !loading && errorMsg && (
        <div
          className={`rounded-xl border border-amber-500/50 bg-amber-950/40 px-4 py-2.5 text-xs font-bold text-amber-200 ${className}`}
        >
          {errorMsg}
        </div>
      )}

      {activeGiftBox &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => {
              if (!claimingId && stage === 'sealed') {
                setActiveGiftBox(null);
              }
            }}
            className="fixed inset-0 z-[9400] bg-black/[0.97] md:backdrop-blur-lg flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-yellow-400/90 rounded-3xl p-6 max-w-xl w-full space-y-5 text-white shadow-[0_0_50px_rgba(250,204,21,0.22)] relative my-auto overflow-hidden"
            >
              <FeatureTutorialModal
                tutorialId={TUTORIAL_IDS.HYPE_BOX_OPEN}
                slides={DEFAULT_HYPE_BOX_OPEN_SLIDES}
                forceOpen={forceHypeBoxTutorial}
                onClose={() => setForceHypeBoxTutorial(false)}
              />

              <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5">
                <TutorialHelpButton onClick={() => setForceHypeBoxTutorial(true)} />

                <button
                  type="button"
                  onClick={toggleMute}
                  title={sfxMuted ? 'Unmute Crate SFX' : 'Mute Crate SFX'}
                  className="p-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {sfxMuted ? (
                    <VolumeX className="w-4 h-4 text-zinc-500" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-yellow-300" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={Boolean(claimingId) || isAnimatingUnseal}
                  onClick={() => {
                    if (stage === 'revealed') {
                      if (hasAnyCardRip) {
                        launchMultiPackRipQueue(
                          activeGiftBox,
                          ripPackGroups,
                          revealedRewards,
                          revealedHypes,
                          singleWrapperUrlState
                        );
                      } else {
                        finishCeremonyToReceipt();
                      }
                    } else {
                      setActiveGiftBox(null);
                      setStage('sealed');
                    }
                  }}
                  aria-label="Close gift modal"
                  className="p-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-center space-y-1.5 pr-12 pl-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300">
                  {stage === 'revealed'
                    ? `Gift Reveal • Item ${Math.min(
                        currentStepIdx + 1,
                        Math.max(totalCeremonySteps, 1)
                      )} of ${Math.max(totalCeremonySteps, 1)}`
                    : stage === 'charging'
                    ? 'Releasing Golden Seal...'
                    : stage === 'bursting'
                    ? 'Hype Box Unsealed!'
                    : (
                        CRATE_SKIN_META[String(activeGiftBox.box_skin || 'holiday')] ||
                        CRATE_SKIN_META.holiday
                      ).badge}
                </span>
                <h3 className="text-2xl font-black italic uppercase text-white">
                  {activeGiftBox.title}
                </h3>
                {stage !== 'revealed' && activeGiftBox.sender_message && (
                  <p className="text-xs font-bold text-zinc-300 max-w-md mx-auto">
                    {activeGiftBox.sender_message}
                  </p>
                )}
              </div>

              {stage !== 'revealed' ? (
                <div className="space-y-4">
                  <MangaCrateSlashStage
                    skinId={activeGiftBox.box_skin || 'holiday'}
                    stage={stage}
                    customArtUrl={activeGiftBox.custom_box_image_url}
                    onSlash={() => handleSlashOpen(activeGiftBox)}
                  />

                  <div className="max-w-sm mx-auto space-y-2.5">
                    <button
                      type="button"
                      disabled={Boolean(claimingId) || isAnimatingUnseal}
                      onClick={() => handleSlashOpen(activeGiftBox)}
                      className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-yellow-300 via-yellow-200 to-amber-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-[0_0_28px_rgba(250,204,21,0.55)]"
                    >
                      {isAnimatingUnseal ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Unsealing Vault...
                        </>
                      ) : (
                        <>
                          <Scissors className="w-4 h-4" /> Open your box
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={claimingId === activeGiftBox.id || isAnimatingUnseal}
                      onClick={() => handleClaimAndCloseSkip(activeGiftBox)}
                      className="w-full py-1.5 px-3 rounded-lg bg-zinc-900/60 hover:bg-zinc-900 text-zinc-500 hover:text-zinc-300 border border-zinc-800/80 font-medium text-[10px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      {claimingId === activeGiftBox.id ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" /> Claiming...
                        </>
                      ) : (
                        'Claim & close (Skip the animation)'
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {itemSteps.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <PackageOpen className="w-10 h-10 text-yellow-300 mx-auto" />
                      <p className="text-sm font-bold text-zinc-300">
                        Your Hype Box has been unsealed!
                      </p>
                    </div>
                  ) : (
                    activeItemStep &&
                    renderActualItemReveal(activeItemStep.reward, currentStepIdx)
                  )}

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (hasAnyCardRip) {
                          launchMultiPackRipQueue(
                            activeGiftBox,
                            ripPackGroups,
                            revealedRewards,
                            revealedHypes,
                            singleWrapperUrlState
                          );
                        } else {
                          finishCeremonyToReceipt();
                        }
                      }}
                      className="text-[11px] font-bold text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    >
                      {hasAnyCardRip ? 'Jump to Sealed Pack Rip' : 'Skip to Summary'}
                    </button>

                    <button
                      type="button"
                      onClick={handleAdvanceItemReveal}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(250,204,21,0.45)]"
                    >
                      {currentStepIdx < itemSteps.length - 1 ? (
                        <>
                          Next Gift <ArrowRight className="w-4 h-4" />
                        </>
                      ) : hasAnyCardRip ? (
                        <>
                          <Scissors className="w-4 h-4" />
                          <span>{ripCtaLabel}</span>
                        </>
                      ) : (
                        'Finish & View Summary'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* SEQUENTIAL MULTI-PACK OPENER */}
      {storePackRip && (
        <TradingCardPackOpener
          key={`${storePackRip.inboxId}_${storePackRip.packTitle}_${storePackRip.queuedPackRips.length}`}
          isOpen={true}
          packTitle={storePackRip.packTitle}
          wrapperImageUrl={storePackRip.wrapperImageUrl}
          pulledCards={storePackRip.pulledCards}
          packId={storePackRip.packId}
          userId={userId}
          countsTowardPity={false}
          slot3RareOdds={storePackRip.slot3RareOdds}
          slot4UltraOdds={storePackRip.slot4UltraOdds}
          dupeHypesCommon={storePackRip.dupeHypesCommon}
          dupeHypesRare={storePackRip.dupeHypesRare}
          dupeHypesUltra={storePackRip.dupeHypesUltra}
          onClose={() => {
            const completedRip = storePackRip;
            const remaining = Array.isArray(completedRip.queuedPackRips)
              ? completedRip.queuedPackRips
              : [];

            if (remaining.length > 0) {
              const [nextEntry, ...restQueue] = remaining;
              const nextRip: ActiveStorePackRipState = {
                ...nextEntry,
                queuedPackRips: restQueue
              };
              if (userId && typeof window !== 'undefined') {
                try {
                  sessionStorage.setItem(
                    `am_pending_hype_rip_${userId}`,
                    JSON.stringify(nextRip)
                  );
                } catch {}
              }
              setStorePackRip(nextRip);
              return;
            }

            if (userId && typeof window !== 'undefined') {
              try {
                sessionStorage.removeItem(`am_pending_hype_rip_${userId}`);
              } catch {}
            }
            setStorePackRip(null);
            window.dispatchEvent(new Event('profileUpdated'));
            window.dispatchEvent(new Event('tradingCardsUpdated'));
            fetchInboxAndPrivateVouchers();
            setReceipt({
              inboxId: completedRip.inboxId,
              title: completedRip.boxTitle,
              alreadyClaimed: false,
              totalHypesGranted: completedRip.totalHypesGranted,
              rewards: completedRip.allRewardsForReceipt
            });
          }}
        />
      )}
    </>
  );
};

export default HypeBoxProfileBanner;