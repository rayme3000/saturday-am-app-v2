This file is a merged representation of a subset of the codebase, containing specifically included files, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Only files matching these patterns are included: src/VirtualProfile/UserProfile.tsx, src/VirtualProfile/HypeBoxProfileBanner.tsx, src/Components/TradingCardPackOpener.tsx, src/AmCommandCenter/LeaderboardPrizeManager.tsx, src/AmCommandCenter/StoreManager.tsx
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    LeaderboardPrizeManager.tsx
    StoreManager.tsx
  Components/
    TradingCardPackOpener.tsx
  VirtualProfile/
    HypeBoxProfileBanner.tsx
    UserProfile.tsx
```

# Files

## File: src/VirtualProfile/HypeBoxProfileBanner.tsx
```typescript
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
  const gestureRef = useRef<{ active: boolean; startX: number } | null>(null);
  const [cutPct, setCutPct] = useState(0);
  const [glare, setGlare] = useState({ rx: 0, ry: 0, gx: 42, gy: 32 });

  const isCharging = stage === 'charging';
  const isBursting = stage === 'bursting' || stage === 'slashing';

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
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));

    if (stage === 'sealed') {
      setGlare({
        gx: Math.round(nx * 100),
        gy: Math.round(ny * 100),
        rx: -(ny - 0.5) * 13,
        ry: (nx - 0.5) * 15
      });
    }

    if (gestureRef.current?.active && stage === 'sealed') {
      const dx = Math.abs(e.clientX - gestureRef.current.startX);
      const pct = Math.max(0, Math.min(100, (dx / (rect.width * 0.62)) * 100));
      setCutPct(pct);
      hypeBoxSfx.playSeamChargeTick(pct);
      if (pct >= 88) {
        gestureRef.current.active = false;
        setCutPct(100);
        setGlare(prev => ({ ...prev, rx: 0, ry: 0 }));
        onSlash();
      }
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
  const [authViewerId, setAuthViewerId] = useState<string | null>(null);
  const [boxes, setBoxes] = useState<InboxBoxRow[]>([]);
  const [claimedVouchers, setClaimedVouchers] = useState<ClaimedPromoVoucher[]>([]);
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
      const { data: sessionRes } = await supabase.auth.getSession();
      let viewerUid = sessionRes?.session?.user?.id || null;
      if (!viewerUid) {
        const { data: uRes } = await supabase.auth.getUser();
        viewerUid = uRes?.user?.id || null;
      }
      setAuthViewerId(viewerUid);

      const isOwner = Boolean(viewerUid && String(viewerUid) === String(userId));
      const nowIso = new Date().toISOString();

      const [{ data: unopenedRows, error }, { data: openedRows }, { data: claimRows }] =
        await Promise.all([
          supabase
            .from('user_hype_box_inbox')
            .select(
              'id, user_id, hype_box_id, title, sender_message, box_skin, custom_box_image_url, expires_at, status, created_at, box_snapshot'
            )
            .eq('user_id', userId)
            .eq('status', 'unopened')
            .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
            .order('created_at', { ascending: false }),
          isOwner
            ? supabase
                .from('user_hype_box_inbox')
                .select('id, hype_box_id, title, status, created_at, box_snapshot')
                .eq('user_id', userId)
                .eq('status', 'opened')
                .order('created_at', { ascending: false })
                .limit(35)
            : Promise.resolve({ data: [] as any[] }),
          isOwner
            ? supabase
                .from('winner_prize_claims')
                .select('id, contest_month_label, rank, shop_discount_code, created_at')
                .eq('user_id', userId)
                .not('shop_discount_code', 'is', null)
                .order('created_at', { ascending: false })
                .limit(15)
            : Promise.resolve({ data: [] as any[] })
        ]);

      if (error) throw error;
      setBoxes((unopenedRows || []) as InboxBoxRow[]);

      if (isOwner) {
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

        setClaimedVouchers(Array.from(voucherMap.values()));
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
        const wrapperUrl = grp.isSingleBonusCard
          ? singleWrapperOverride ||
            first?.wrapper_image_url ||
            first?.pack_image_url ||
            box.box_snapshot?.single_card_wrapper_url ||
            box.custom_box_image_url ||
            DEFAULT_SINGLE_CARD_WRAPPER_URL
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
    [userId]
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
            setBoxes(prev => prev.filter(item => item.id !== box.id));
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

        setBoxes(prev => prev.filter(item => item.id !== box.id));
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
      const sealedWrapper =
        singleWrapperUrlState ||
        reward.wrapper_image_url ||
        reward.pack_image_url ||
        activeGiftBox?.custom_box_image_url ||
        DEFAULT_SINGLE_CARD_WRAPPER_URL;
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
      {!receipt && !loading && topBox && (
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

      {!receipt && !topBox && errorMsg && (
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
            className="fixed inset-0 z-[9400] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-yellow-400/90 rounded-3xl p-6 max-w-xl w-full space-y-5 text-white shadow-[0_0_50px_rgba(250,204,21,0.22)] relative my-auto overflow-hidden"
            >
              <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5">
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
```

## File: src/Components/TradingCardPackOpener.tsx
```typescript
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

  const emberList = compact
    ? ULTRA_EMBER_PARTICLES.filter((_, idx) => idx % 3 === 0)
    : ULTRA_EMBER_PARTICLES;
  const dispScale = compact ? 4 + norm * 3.5 : 6 + norm * 6.5;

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
              numOctaves={compact ? 1 : 2}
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
          filter={`url(#${filterId})`}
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
          filter={`url(#${filterId})`}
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
          filter={`url(#${filterId})`}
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
            filter: isRare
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
          className="absolute w-9 h-6 overflow-visible drop-shadow-[0_0_10px_#ef4444]"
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
      <svg width="0" height="0" className="absolute">
        <defs>
          <filter id={turbFilterId} x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.022 0.032"
              numOctaves="2"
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

      <svg
        viewBox="0 0 320 420"
        style={{
          filter: `url(#${turbFilterId}) drop-shadow(0 0 24px rgba(234,88,12,0.95))`,
          animation: 'samUltraLeftFireSurge 0.96s cubic-bezier(0.22, 1, 0.36, 1) forwards'
        }}
        className="absolute -left-10 -bottom-10 w-[95%] h-[115%] overflow-visible"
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
          filter: `url(#${turbFilterId}) drop-shadow(0 0 24px rgba(234,88,12,0.95))`,
          animation: 'samUltraRightFireSurge 0.96s cubic-bezier(0.22, 1, 0.36, 1) forwards'
        }}
        className="absolute -right-10 -bottom-10 w-[95%] h-[115%] overflow-visible"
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
          className="absolute overflow-visible drop-shadow-[0_0_12px_#ea580c]"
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
          className="w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(239,68,68,0.85)]"
        >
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

          <g filter={`url(#${flameFilterId})`}>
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
  const count = isUltra ? 18 : isRare ? 12 : 7;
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
  const dragStartOffset = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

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

    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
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
  };

  const handlePointerLeave = () => {
    setDraggingId(null);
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
        className="relative w-full h-full overflow-visible"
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
      pulledCards.forEach((c, idx) => {
        if (c.isDuplicate) {
          initialDecisions[idx] = 'pending';
        }
      });
      setDupeDecisionBySlot(initialDecisions);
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
    <div className="fixed inset-0 z-[9999] bg-zinc-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-4 overflow-y-auto select-none">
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

      {/* TOP-RIGHT CONTROLS: ODDS DISCLOSURE + SFX MUTE + CLOSE */}
      <div className="fixed top-5 right-5 z-50 flex items-center gap-2">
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
                  className="relative w-full cursor-pointer"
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
```

## File: src/AmCommandCenter/StoreManager.tsx
```typescript
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ShoppingBag,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Link2,
  Check,
  X,
  PenTool,
  Save,
  Loader2,
  Sparkles,
  DollarSign,
  Calendar,
  Move,
  PackageOpen,
  Package,
  Layers,
  Crown,
  Flame,
  BookmarkPlus,
  FileText,
  Upload,
  Search,
  User,
  ShieldCheck,
  Percent
} from 'lucide-react';
import { supabase } from '../supabase';
import { FoilPackWrapperVisual } from '../Components/TradingCardPackOpener';
import { useSeriesData } from '../userSeriesData';
import {
  DEV_CUT_PERCENT,
  SAT_AM_MIN_PERCENT,
  MAX_CREATOR_POOL_PERCENT
} from '../referralAttribution';

export interface CardSignatureStamp {
  id: string;
  creator_name: string;
  signature_url: string;
  x: number;
  y: number;
  scale: number;
  color_mode: 'gold' | 'white' | 'black';
}

export interface CreatorSplitRow {
  id: string;
  creator_name: string;
  percent: number;
  dollars: number;
}

export interface SavedStoreTemplate {
  id: string;
  template_name: string;
  template_payload: typeof EMPTY_PRODUCT_FORM;
}

const LOCAL_TEMPLATES_STORAGE_KEY = 'am_store_custom_templates_v1';

const toDateTimeLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const makeSlug = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') +
  '-' +
  Math.random().toString(36).slice(2, 6);

const makeSplitRowId = () => `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

const isRetiredAvatarProduct = (p: any): boolean =>
  p?.product_type === 'avatar_pack' || p?.product_type === 'single_avatar';

const rebalanceEvenSplits = (
  rows: CreatorSplitRow[],
  mode: 'flat' | 'percent',
  poolTotal: number,
  listedPrice: number
): CreatorSplitRow[] => {
  if (rows.length === 0) return [];
  const safePrice = Math.max(0.01, listedPrice);
  const maxDollars = Number(((safePrice * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));

  if (mode === 'percent') {
    const clampedPct = Math.max(0, Math.min(MAX_CREATOR_POOL_PERCENT, poolTotal));
    const eachPct = Number((clampedPct / rows.length).toFixed(2));
    return rows.map((r, idx) => {
      const pct =
        idx === 0
          ? Number((clampedPct - eachPct * (rows.length - 1)).toFixed(2))
          : eachPct;
      return {
        ...r,
        percent: Math.max(0, pct),
        dollars: Number(((safePrice * Math.max(0, pct)) / 100).toFixed(2))
      };
    });
  }

  const clampedDollars = Math.max(0, Math.min(maxDollars, poolTotal));
  const eachDollars = Number((clampedDollars / rows.length).toFixed(2));
  return rows.map((r, idx) => {
    const dlrs =
      idx === 0
        ? Number((clampedDollars - eachDollars * (rows.length - 1)).toFixed(2))
        : eachDollars;
    return {
      ...r,
      dollars: Math.max(0, dlrs),
      percent: Number(((Math.max(0, dlrs) / safePrice) * 100).toFixed(2))
    };
  });
};

const EMPTY_PRODUCT_FORM = {
  id: '' as string,
  slug: '' as string,
  source_table: 'in_app_store_products' as 'in_app_store_products' | 'trading_card_packs',
  product_type: 'bundle' as 'single_skin' | 'avatar_pack' | 'bundle' | 'booster_pack',
  is_flagship_bundle: false,
  is_starter_bundle: false,
  starter_edition_key: 'starter_v1',
  title: '',
  description: '',
  promo_badge: '',
  listed_price_dollars: '24.99',
  monthly_plus_price_dollars: '15.99',
  plus_price_dollars: '9.99',
  normal_price_dollars: '35.00',
  promo_code: '',
  include_1yr_sub: true,
  booster_pack_id: '',
  card_skin_1: '',
  card_skin_2: '',
  avatar_1: '',
  avatar_2: '',
  avatar_3: '',
  avatar_4: '',
  avatar_5: '',
  background_avatar_url: '',
  autograph_1: '',
  autograph_2: '',
  bonus_vaulted_hypes: 10,
  commission_mode: 'flat' as 'flat' | 'percent',
  split_evenly: true,
  pool_value: 5.0,
  creator_splits: [] as CreatorSplitRow[],
  available_from: '',
  available_until: '',
  expiry_action: 'send_to_draft' as 'send_to_draft' | 'revert_price',
  change_bounty_on_expiry: false,
  post_expiry_pool_mode: 'flat' as 'flat' | 'percent',
  post_expiry_pool_value: '' as string | number,
  is_active: true,
  wrapper_image_url: '',
  cards_per_pack: 4,
  pack_pool_count: 0
};

const BUILT_IN_SUBSCRIPTION_BUNDLE_TEMPLATE: typeof EMPTY_PRODUCT_FORM = {
  ...EMPTY_PRODUCT_FORM,
  product_type: 'bundle',
  is_flagship_bundle: false,
  is_starter_bundle: false,
  starter_edition_key: 'starter_v1',
  title: 'Series Collector Annual Bundle',
  description:
    'Includes 1-Year Saturday AM+ PLUS Pass, Exclusive Stamped Hype Card Skins, 5 Character Avatars, Creator Gold Autograph, and +10 Vaulted Hypes!',
  promo_badge: 'COLLECTOR EDITION',
  listed_price_dollars: '24.99',
  monthly_plus_price_dollars: '15.99',
  plus_price_dollars: '9.99',
  normal_price_dollars: '35.00',
  promo_code: '',
  include_1yr_sub: true,
  bonus_vaulted_hypes: 10,
  commission_mode: 'percent',
  split_evenly: true,
  pool_value: 20.0,
  creator_splits: [],
  is_active: true
};

const BUILT_IN_AM_STARTER_BUNDLE_TEMPLATE: typeof EMPTY_PRODUCT_FORM = {
  ...EMPTY_PRODUCT_FORM,
  product_type: 'bundle',
  is_flagship_bundle: false,
  is_starter_bundle: true,
  starter_edition_key: 'starter_v1',
  title: 'Official AM+ Starter Bundle',
  description:
    'Official Saturday AM+ Starter Set! Includes 2 Exclusive AM Hype Card Skins, 1x 4-Card 3D Foil Booster Pack, 5 Exclusive Character Avatars, and +10 Uncapped Vaulted Hypes (plus 1-Yr PLUS Pass for non-subscribers)!',
  promo_badge: 'OFFICIAL AM+ STARTER',
  listed_price_dollars: '24.99',
  monthly_plus_price_dollars: '15.99',
  plus_price_dollars: '9.99',
  normal_price_dollars: '35.00',
  promo_code: '',
  include_1yr_sub: true,
  bonus_vaulted_hypes: 10,
  commission_mode: 'flat',
  split_evenly: true,
  pool_value: 0,
  creator_splits: [],
  is_active: true
};

export const StoreManager: React.FC<{ setIsDirty?: (v: boolean) => void }> = ({ setIsDirty }) => {
  const { seriesList = [], vaultAvatars = [] } = useSeriesData();
  const [products, setProducts] = useState<any[]>([]);
  const [boosterPacks, setBoosterPacks] = useState<any[]>([]);
  const [skins, setSkins] = useState<any[]>([]);
  const [dbAvatars, setDbAvatars] = useState<any[]>([]);
  const [dbCreators, setDbCreators] = useState<string[]>([]);
  const [signatureMap, setSignatureMap] = useState<Record<string, string>>({});
  const [customTemplates, setCustomTemplates] = useState<SavedStoreTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [catalogFilter, setCatalogFilter] = useState<
    'all' | 'bundle' | 'booster_pack' | 'single_skin' | 'archived_avatars'
  >('all');

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_PRODUCT_FORM });

  const [activeAvatarSlotKey, setActiveAvatarSlotKey] = useState<string | null>(null);
  const [avatarSearchQuery, setAvatarSearchQuery] = useState('');

  const [editingStampSkin, setEditingStampSkin] = useState<any | null>(null);
  const [activeStamps, setActiveStamps] = useState<CardSignatureStamp[]>([]);
  const [selectedStampId, setSelectedStampId] = useState<string | null>(null);
  const [selectedSigToAdd, setSelectedSigToAdd] = useState<string>('');
  const [draggingStampId, setDraggingStampId] = useState<string | null>(null);
  const cardPreviewRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const fetchCatalogAndVault = useCallback(async () => {
    setLoading(true);
    try {
      const [
        { data: prodData },
        { data: skinsData },
        { data: avatarsData },
        { data: creatorsData },
        { data: sigsData },
        templatesRes,
        packsRes
      ] = await Promise.all([
        supabase
          .from('in_app_store_products')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('card_skins').select('*').order('created_at', { ascending: false }),
        supabase.from('avatars').select('*').order('created_at', { ascending: false }),
        supabase.from('series_creators').select('name'),
        supabase.from('creator_signatures').select('creator_name, signature_url'),
        supabase
          .from('in_app_store_templates')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('trading_card_packs')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
      ]);

      if (prodData) setProducts(prodData);
      if (packsRes?.data) setBoosterPacks(packsRes.data);
      if (skinsData) setSkins(skinsData);
      if (avatarsData) setDbAvatars(avatarsData);

      const sigLookup: Record<string, string> = {};
      (sigsData || []).forEach((r: any) => {
        if (r.creator_name && r.signature_url) {
          sigLookup[r.creator_name.trim()] = r.signature_url;
        }
      });
      setSignatureMap(sigLookup);

      const names = [
        ...(creatorsData || []).map((r: any) => r.name),
        ...(sigsData || []).map((r: any) => r.creator_name)
      ].filter(Boolean);
      setDbCreators(names);

      let localList: SavedStoreTemplate[] = [];
      try {
        localList = JSON.parse(localStorage.getItem(LOCAL_TEMPLATES_STORAGE_KEY) || '[]');
      } catch {
        localList = [];
      }

      if (templatesRes?.data && Array.isArray(templatesRes.data)) {
        const dbList: SavedStoreTemplate[] = templatesRes.data.map((row: any) => ({
          id: String(row.id),
          template_name: row.template_name,
          template_payload: row.template_payload || { ...EMPTY_PRODUCT_FORM }
        }));
        const mergedMap = new Map<string, SavedStoreTemplate>();
        [...dbList, ...localList].forEach(t => {
          mergedMap.set(t.template_name.toLowerCase(), t);
        });
        setCustomTemplates(Array.from(mergedMap.values()));
      } else {
        setCustomTemplates(localList);
      }
    } catch (err) {
      console.error('Error loading In-App Store Catalog:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalogAndVault();
    window.addEventListener('vaultUpdated', fetchCatalogAndVault);
    window.addEventListener('tradingCardPacksUpdated', fetchCatalogAndVault);
    return () => {
      window.removeEventListener('vaultUpdated', fetchCatalogAndVault);
      window.removeEventListener('tradingCardPacksUpdated', fetchCatalogAndVault);
    };
  }, [fetchCatalogAndVault]);

  const activeCatalogProductsCount = useMemo(
    () => products.filter(p => !isRetiredAvatarProduct(p)).length,
    [products]
  );

  const archivedAvatarDraftsCount = useMemo(
    () => products.filter(isRetiredAvatarProduct).length,
    [products]
  );

  const unifiedCatalog = useMemo(() => {
    const normalizedStoreProds = products.map(p => ({
      ...p,
      _sourceTable: 'in_app_store_products' as const,
      _isLive: Boolean(p.is_active) && !isRetiredAvatarProduct(p)
    }));

    const normalizedPacks = boosterPacks.map(pk => ({
      ...pk,
      _sourceTable: 'trading_card_packs' as const,
      _isLive: Boolean(pk.in_store),
      is_active: Boolean(pk.in_store),
      product_type: 'booster_pack',
      listed_price_dollars: Number(pk.price_dollars ?? 2.99),
      monthly_plus_price_dollars: Number(pk.plus_price_dollars ?? 1.99),
      plus_price_dollars: Number(pk.plus_price_dollars ?? 1.99),
      normal_price_dollars: pk.normal_price_dollars ?? null,
      promo_badge: pk.promo_badge || null,
      bonus_vaulted_hypes: Number(pk.bonus_vaulted_hypes || 0),
      creator_splits: Array.isArray(pk.creator_splits) ? pk.creator_splits : [],
      commission_creators: Array.isArray(pk.commission_creators) ? pk.commission_creators : [],
      commission_bounty_dollars: Number(pk.commission_bounty_dollars ?? 0),
      commission_mode: pk.commission_mode || 'flat',
      split_evenly: pk.split_evenly !== false
    }));

    const combined = [...normalizedPacks, ...normalizedStoreProds].sort((a, b) => {
      const aStarter = Boolean(a.is_starter_bundle) ? 1 : 0;
      const bStarter = Boolean(b.is_starter_bundle) ? 1 : 0;
      if (aStarter !== bStarter) return bStarter - aStarter;
      const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tB - tA;
    });

    if (catalogFilter === 'archived_avatars') {
      return combined.filter(isRetiredAvatarProduct);
    }
    if (catalogFilter === 'all') {
      return combined.filter(item => !isRetiredAvatarProduct(item));
    }
    return combined.filter(item => {
      if (isRetiredAvatarProduct(item)) return false;
      return (item.product_type || 'bundle') === catalogFilter;
    });
  }, [products, boosterPacks, catalogFilter]);

  const allVaultAvatars = useMemo(() => {
    return dbAvatars.length > 0 ? dbAvatars : vaultAvatars || [];
  }, [dbAvatars, vaultAvatars]);

  const filteredModalAvatars = useMemo(() => {
    const q = avatarSearchQuery.trim().toLowerCase();
    const list = !q
      ? allVaultAvatars
      : allVaultAvatars.filter(
          (av: any) =>
            String(av.name || '').toLowerCase().includes(q) ||
            String(av.series_title || '').toLowerCase().includes(q)
        );
    return [...list].sort((a: any, b: any) => {
      const aFree = Boolean(a?.is_free_starter) ? 1 : 0;
      const bFree = Boolean(b?.is_free_starter) ? 1 : 0;
      return aFree - bFree;
    });
  }, [allVaultAvatars, avatarSearchQuery]);

  const creatorOptions = useMemo(() => {
    const uniqueMap = new Map<string, string>();
    dbCreators.forEach(name => {
      if (name && name.trim().length >= 2) uniqueMap.set(name.trim().toLowerCase(), name.trim());
    });
    seriesList.forEach((s: any) => {
      if (s.creator_name) uniqueMap.set(s.creator_name.trim().toLowerCase(), s.creator_name.trim());
    });
    return Array.from(uniqueMap.values()).sort((a, b) => a.localeCompare(b));
  }, [seriesList, dbCreators]);

  const discountPercentPreview = useMemo(() => {
    const normal = Number(form.normal_price_dollars || 0);
    const listed = Number(form.listed_price_dollars || 0);
    if (normal > listed && normal > 0) {
      return Math.round(((normal - listed) / normal) * 100);
    }
    return 0;
  }, [form.normal_price_dollars, form.listed_price_dollars]);

  const netBreakdownPreview = useMemo(() => {
    const gross = Math.max(0, Number(form.listed_price_dollars || 0));
    if (gross <= 0) {
      return {
        stripeFee: 0,
        maxCreatorPoolDollars: 0,
        creatorBounty: 0,
        creatorPctOfGross: 0,
        devAlloc: 0,
        satAmGrossSharePct: 100,
        netRetainedAfterStripe: 0
      };
    }

    const stripeFee = Number((gross * 0.029 + 0.3).toFixed(2));
    const maxCreatorPoolDollars = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
    const devAlloc = Number(((gross * DEV_CUT_PERCENT) / 100).toFixed(2));

    const validSplits = (form.creator_splits || []).filter(r => r.creator_name.trim());
    const rawCreatorDollars = validSplits.reduce(
      (sum, r) => sum + Math.max(0, Number(r.dollars || 0)),
      0
    );
    const creatorBounty = Math.min(maxCreatorPoolDollars, Number(rawCreatorDollars.toFixed(2)));
    const creatorPctOfGross = Number(((creatorBounty / gross) * 100).toFixed(2));
    const satAmGrossSharePct = Number(
      Math.max(SAT_AM_MIN_PERCENT, 100 - DEV_CUT_PERCENT - creatorPctOfGross).toFixed(2)
    );
    const netRetainedAfterStripe = Math.max(
      0,
      Number((gross - devAlloc - creatorBounty - stripeFee).toFixed(2))
    );

    return {
      stripeFee,
      maxCreatorPoolDollars,
      creatorBounty,
      creatorPctOfGross,
      devAlloc,
      satAmGrossSharePct,
      netRetainedAfterStripe
    };
  }, [form.listed_price_dollars, form.creator_splits]);

  const handleAddCreatorSlot = () => {
    setForm(prev => {
      const gross = Math.max(0.01, Number(prev.listed_price_dollars || 24.99));
      const nextRows = [
        ...prev.creator_splits,
        { id: makeSplitRowId(), creator_name: '', percent: 0, dollars: 0 }
      ];
      if (prev.split_evenly) {
        return {
          ...prev,
          creator_splits: rebalanceEvenSplits(
            nextRows,
            prev.commission_mode,
            prev.pool_value,
            gross
          )
        };
      }
      return { ...prev, creator_splits: nextRows };
    });
  };

  const handleRemoveCreatorSlot = (id: string) => {
    setForm(prev => {
      const gross = Math.max(0.01, Number(prev.listed_price_dollars || 24.99));
      const nextRows = prev.creator_splits.filter(r => r.id !== id);
      if (prev.split_evenly) {
        return {
          ...prev,
          creator_splits: rebalanceEvenSplits(
            nextRows,
            prev.commission_mode,
            prev.pool_value,
            gross
          )
        };
      }
      return { ...prev, creator_splits: nextRows };
    });
  };

  const handleCreatorSlotNameChange = (id: string, name: string) => {
    setForm(prev => ({
      ...prev,
      creator_splits: prev.creator_splits.map(r =>
        r.id === id ? { ...r, creator_name: name } : r
      )
    }));
  };

  const handleCustomSlotValueChange = (
    id: string,
    field: 'percent' | 'dollars',
    rawVal: number
  ) => {
    setForm(prev => {
      const gross = Math.max(0.01, Number(prev.listed_price_dollars || 24.99));
      const maxPoolDollars = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
      const cleanVal = Math.max(0, isNaN(rawVal) ? 0 : rawVal);

      const otherRows = prev.creator_splits.filter(r => r.id !== id);
      let updatedRows = [...prev.creator_splits];

      if (field === 'percent') {
        const clampedTargetPct = Math.min(MAX_CREATOR_POOL_PERCENT, cleanVal);
        const remainingAllowedPct = Math.max(0, MAX_CREATOR_POOL_PERCENT - clampedTargetPct);
        const othersSumPct = otherRows.reduce((s, r) => s + Number(r.percent || 0), 0);
        const scaleOthers =
          othersSumPct > remainingAllowedPct && othersSumPct > 0
            ? remainingAllowedPct / othersSumPct
            : 1;

        updatedRows = prev.creator_splits.map(r => {
          if (r.id === id) {
            return {
              ...r,
              percent: Number(clampedTargetPct.toFixed(2)),
              dollars: Number(((gross * clampedTargetPct) / 100).toFixed(2))
            };
          }
          const newPct = Number((Number(r.percent || 0) * scaleOthers).toFixed(2));
          return {
            ...r,
            percent: newPct,
            dollars: Number(((gross * newPct) / 100).toFixed(2))
          };
        });
      } else {
        const clampedTargetDollars = Math.min(maxPoolDollars, cleanVal);
        const remainingAllowedDollars = Math.max(0, maxPoolDollars - clampedTargetDollars);
        const othersSumDollars = otherRows.reduce((s, r) => s + Number(r.dollars || 0), 0);
        const scaleOthers =
          othersSumDollars > remainingAllowedDollars && othersSumDollars > 0
            ? remainingAllowedDollars / othersSumDollars
            : 1;

        updatedRows = prev.creator_splits.map(r => {
          if (r.id === id) {
            return {
              ...r,
              dollars: Number(clampedTargetDollars.toFixed(2)),
              percent: Number(((clampedTargetDollars / gross) * 100).toFixed(2))
            };
          }
          const newDlrs = Number((Number(r.dollars || 0) * scaleOthers).toFixed(2));
          return {
            ...r,
            dollars: newDlrs,
            percent: Number(((newDlrs / gross) * 100).toFixed(2))
          };
        });
      }

      const newTotal =
        prev.commission_mode === 'percent'
          ? updatedRows.reduce((s, r) => s + r.percent, 0)
          : updatedRows.reduce((s, r) => s + r.dollars, 0);

      return {
        ...prev,
        pool_value: Number(newTotal.toFixed(2)),
        creator_splits: updatedRows
      };
    });
  };

  const handleMakePrimaryEarner = (id: string) => {
    setForm(prev => {
      const gross = Math.max(0.01, Number(prev.listed_price_dollars || 24.99));
      const maxPoolDollars = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
      const poolDlrs =
        prev.commission_mode === 'percent'
          ? Math.min(
              maxPoolDollars,
              (gross * Math.min(MAX_CREATOR_POOL_PERCENT, prev.pool_value || 20)) / 100
            )
          : Math.min(maxPoolDollars, prev.pool_value || 5.0);
      const poolPct = Number(((poolDlrs / gross) * 100).toFixed(2));

      return {
        ...prev,
        split_evenly: false,
        creator_splits: prev.creator_splits.map(r =>
          r.id === id
            ? { ...r, dollars: Number(poolDlrs.toFixed(2)), percent: poolPct }
            : { ...r, dollars: 0, percent: 0 }
        )
      };
    });
  };

  const handleListedPriceChange = (newPriceStr: string) => {
    setForm(prev => {
      const gross = Math.max(0.01, Number(newPriceStr || 0));
      const maxPoolDollars = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
      let nextSplits = [...prev.creator_splits];

      if (prev.split_evenly && nextSplits.length > 0) {
        const clampedPool =
          prev.commission_mode === 'flat'
            ? Math.min(maxPoolDollars, prev.pool_value)
            : Math.min(MAX_CREATOR_POOL_PERCENT, prev.pool_value);
        nextSplits = rebalanceEvenSplits(nextSplits, prev.commission_mode, clampedPool, gross);
      } else if (nextSplits.length > 0) {
        if (prev.commission_mode === 'percent') {
          nextSplits = nextSplits.map(r => ({
            ...r,
            dollars: Number(((gross * r.percent) / 100).toFixed(2))
          }));
        } else {
          const sumDlrs = nextSplits.reduce((s, r) => s + r.dollars, 0);
          const scale = sumDlrs > maxPoolDollars && sumDlrs > 0 ? maxPoolDollars / sumDlrs : 1;
          nextSplits = nextSplits.map(r => {
            const d = Number((r.dollars * scale).toFixed(2));
            return { ...r, dollars: d, percent: Number(((d / gross) * 100).toFixed(2)) };
          });
        }
      }

      return {
        ...prev,
        listed_price_dollars: newPriceStr,
        creator_splits: nextSplits
      };
    });
  };

  // 1-Click 3-Tier Switcher: Standard ($24.99 / $15.99 Mo / $9.99 Yr), Flagship ($34.99 / $22.99 Mo / $14.99 Yr), or Official AM+ Starter Bundle
  const applyBundleTierPreset = (tierMode: 'standard' | 'flagship' | 'starter') => {
    const isFlagship = tierMode === 'flagship';
    const isStarter = tierMode === 'starter';
    const nextReg = isFlagship ? '34.99' : '24.99';
    const nextMonthlyPlus = isFlagship ? '22.99' : '15.99';
    const nextAnnualPlus = isFlagship ? '14.99' : '9.99';
    const nextStrike = isFlagship ? '49.99' : '35.00';

    handleListedPriceChange(nextReg);
    setForm(prev => {
      const nonDefaultSkins = skins.filter(s => !s.is_default_skin);
      const nonFreeAvatars = allVaultAvatars.filter((a: any) => !a.is_free_starter);
      return {
        ...prev,
        is_flagship_bundle: isFlagship,
        is_starter_bundle: isStarter,
        starter_edition_key: isStarter
          ? prev.starter_edition_key || 'starter_v1'
          : prev.starter_edition_key,
        monthly_plus_price_dollars: nextMonthlyPlus,
        plus_price_dollars: nextAnnualPlus,
        normal_price_dollars: prev.available_until ? prev.normal_price_dollars : nextStrike,
        bonus_vaulted_hypes: isFlagship
          ? Math.max(25, Number(prev.bonus_vaulted_hypes || 0))
          : prev.bonus_vaulted_hypes || 10,
        title:
          isStarter && (!prev.title || prev.title === 'Series Collector Annual Bundle')
            ? 'Official AM+ Starter Bundle'
            : prev.title,
        description:
          isStarter && !prev.description
            ? BUILT_IN_AM_STARTER_BUNDLE_TEMPLATE.description
            : prev.description,
        promo_badge: isStarter
          ? 'OFFICIAL AM+ STARTER'
          : isFlagship && (!prev.promo_badge || prev.promo_badge === 'COLLECTOR EDITION' || prev.promo_badge === 'OFFICIAL AM+ STARTER')
          ? 'FLAGSHIP COLLECTOR SET'
          : prev.promo_badge === 'OFFICIAL AM+ STARTER'
          ? 'COLLECTOR EDITION'
          : prev.promo_badge,
        booster_pack_id:
          isStarter && !prev.booster_pack_id && boosterPacks[0]?.id
            ? String(boosterPacks[0].id)
            : prev.booster_pack_id,
        card_skin_1:
          isStarter && !prev.card_skin_1 && nonDefaultSkins[0]?.id
            ? String(nonDefaultSkins[0].id)
            : prev.card_skin_1,
        card_skin_2:
          isStarter && !prev.card_skin_2 && nonDefaultSkins[1]?.id
            ? String(nonDefaultSkins[1].id)
            : prev.card_skin_2,
        avatar_1:
          isStarter && !prev.avatar_1 && nonFreeAvatars[0]?.image_url
            ? String(nonFreeAvatars[0].image_url)
            : prev.avatar_1,
        avatar_2:
          isStarter && !prev.avatar_2 && nonFreeAvatars[1]?.image_url
            ? String(nonFreeAvatars[1].image_url)
            : prev.avatar_2,
        avatar_3:
          isStarter && !prev.avatar_3 && nonFreeAvatars[2]?.image_url
            ? String(nonFreeAvatars[2].image_url)
            : prev.avatar_3,
        avatar_4:
          isStarter && !prev.avatar_4 && nonFreeAvatars[3]?.image_url
            ? String(nonFreeAvatars[3].image_url)
            : prev.avatar_4,
        avatar_5:
          isStarter && !prev.avatar_5 && nonFreeAvatars[4]?.image_url
            ? String(nonFreeAvatars[4].image_url)
            : prev.avatar_5
      };
    });
  };

  const handleSelectProductType = (nextType: 'bundle' | 'single_skin') => {
    setForm(prev => {
      if (prev.source_table === 'trading_card_packs') return prev;
      const currentListed = Number(prev.listed_price_dollars || 0);
      let nextListed = prev.listed_price_dollars;
      let nextMonthlyPlus = prev.monthly_plus_price_dollars;
      let nextPlus = prev.plus_price_dollars;
      let nextNormal = prev.normal_price_dollars;
      let nextSplits = prev.creator_splits;

      if (nextType === 'single_skin') {
        if (!prev.id || prev.product_type === 'bundle') {
          nextListed = '4.99';
          nextMonthlyPlus = '3.99';
          nextPlus = '3.99';
          nextNormal = '';
          nextSplits = [];
        }
      } else if (nextType === 'bundle') {
        if (prev.product_type !== 'bundle' || currentListed < 10) {
          nextListed = '24.99';
          nextMonthlyPlus = '15.99';
          nextPlus = '9.99';
          nextNormal = '35.00';
        }
      }

      return {
        ...prev,
        product_type: nextType,
        is_starter_bundle: nextType === 'bundle' ? prev.is_starter_bundle : false,
        listed_price_dollars: nextListed,
        monthly_plus_price_dollars: nextMonthlyPlus,
        plus_price_dollars: nextPlus,
        normal_price_dollars: nextNormal,
        creator_splits: nextSplits,
        include_1yr_sub: nextType === 'bundle' ? true : false
      };
    });
  };

  const openNewProductModal = (
    preset?: 'subscription_bundle' | 'starter_bundle' | 'single_skin'
  ) => {
    if (preset === 'starter_bundle') {
      const existingStarter = products.find(p => Boolean(p.is_starter_bundle));
      if (existingStarter) {
        openEditProductModal(existingStarter);
        return;
      }
      const nonDefaultSkins = skins.filter(s => !s.is_default_skin);
      const nonFreeAvatars = allVaultAvatars.filter((a: any) => !a.is_free_starter);
      setForm({
        ...BUILT_IN_AM_STARTER_BUNDLE_TEMPLATE,
        id: '',
        slug: 'official-am-plus-starter-bundle',
        source_table: 'in_app_store_products',
        booster_pack_id: boosterPacks[0]?.id ? String(boosterPacks[0].id) : '',
        card_skin_1: nonDefaultSkins[0]?.id ? String(nonDefaultSkins[0].id) : '',
        card_skin_2: nonDefaultSkins[1]?.id ? String(nonDefaultSkins[1].id) : '',
        avatar_1: nonFreeAvatars[0]?.image_url ? String(nonFreeAvatars[0].image_url) : '',
        avatar_2: nonFreeAvatars[1]?.image_url ? String(nonFreeAvatars[1].image_url) : '',
        avatar_3: nonFreeAvatars[2]?.image_url ? String(nonFreeAvatars[2].image_url) : '',
        avatar_4: nonFreeAvatars[3]?.image_url ? String(nonFreeAvatars[3].image_url) : '',
        avatar_5: nonFreeAvatars[4]?.image_url ? String(nonFreeAvatars[4].image_url) : ''
      });
    } else if (preset === 'subscription_bundle') {
      setForm({
        ...BUILT_IN_SUBSCRIPTION_BUNDLE_TEMPLATE,
        id: '',
        slug: '',
        source_table: 'in_app_store_products'
      });
    } else if (preset === 'single_skin') {
      setForm({
        ...EMPTY_PRODUCT_FORM,
        source_table: 'in_app_store_products',
        product_type: 'single_skin',
        is_starter_bundle: false,
        title: '',
        description:
          'Unlock this exclusive Stamped Hype Card skin for your 3D Rolodex & Profile Loadout.',
        listed_price_dollars: '4.99',
        monthly_plus_price_dollars: '3.99',
        plus_price_dollars: '3.99',
        normal_price_dollars: '',
        include_1yr_sub: false,
        bonus_vaulted_hypes: 3,
        pool_value: 0,
        creator_splits: [],
        is_active: true
      });
    } else {
      setForm({ ...EMPTY_PRODUCT_FORM, source_table: 'in_app_store_products' });
    }
    setIsComposerOpen(true);
  };

  const applySavedTemplate = (tplPayload: any) => {
    if (form.source_table === 'trading_card_packs') return;
    const safeType =
      tplPayload.product_type === 'single_skin' ? 'single_skin' : 'bundle';
    setForm({
      ...EMPTY_PRODUCT_FORM,
      ...tplPayload,
      product_type: safeType,
      source_table: 'in_app_store_products',
      id: form.id,
      slug: form.id ? form.slug : '',
      creator_splits: Array.isArray(tplPayload.creator_splits)
        ? tplPayload.creator_splits
        : []
    });
    if (setIsDirty) setIsDirty(true);
    showToast('Loaded template into product builder!');
  };

  const handleSaveCurrentAsTemplate = async () => {
    const defaultName = form.title.trim()
      ? `${form.title.trim()} Template`
      : 'Custom Collector Bundle';
    const tplName = window.prompt(
      'Enter a name for this reusable Store Template:',
      defaultName
    );
    if (!tplName || !tplName.trim()) return;

    setSavingTemplate(true);
    try {
      const cleanName = tplName.trim();
      const payloadToSave = { ...form, id: '', slug: '' };
      const newEntry: SavedStoreTemplate = {
        id: `tpl_${Date.now()}`,
        template_name: cleanName,
        template_payload: payloadToSave
      };

      const nextLocal = [
        newEntry,
        ...customTemplates.filter(
          t => t.template_name.toLowerCase() !== cleanName.toLowerCase()
        )
      ];
      try {
        localStorage.setItem(LOCAL_TEMPLATES_STORAGE_KEY, JSON.stringify(nextLocal));
      } catch {
        // ignore
      }
      setCustomTemplates(nextLocal);

      await supabase.from('in_app_store_templates').insert([
        { template_name: cleanName, template_payload: payloadToSave }
      ]);

      showToast(`Saved "${cleanName}" to your Store Templates!`);
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteCustomTemplate = async (tpl: SavedStoreTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete saved template "${tpl.template_name}"?`)) return;
    const next = customTemplates.filter(t => t.id !== tpl.id);
    setCustomTemplates(next);
    try {
      localStorage.setItem(LOCAL_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    await supabase
      .from('in_app_store_templates')
      .delete()
      .eq('template_name', tpl.template_name);
  };
  const openEditProductModal = (prod: any) => {
    const isPack =
      prod._sourceTable === 'trading_card_packs' || prod.product_type === 'booster_pack';
    const skinIds: string[] = Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : [];
    const avUrls: string[] = Array.isArray(prod.avatar_urls) ? prod.avatar_urls : [];
    const autoList: string[] = Array.isArray(prod.autograph_creators)
      ? prod.autograph_creators
      : [];
    const commList: string[] = Array.isArray(prod.commission_creators)
      ? prod.commission_creators.filter(Boolean)
      : [];

    const rawPrice = isPack
      ? Number(prod.price_dollars ?? prod.listed_price_dollars ?? 2.99)
      : Number(prod.listed_price_dollars ?? 24.99);
    const listedPriceNum = Math.max(0.01, rawPrice);
    const savedMode: 'flat' | 'percent' =
      prod.commission_mode === 'percent' ? 'percent' : 'flat';
    const savedEven = prod.split_evenly !== false;

    let loadedSplits: CreatorSplitRow[] = [];
    if (Array.isArray(prod.creator_splits) && prod.creator_splits.length > 0) {
      loadedSplits = prod.creator_splits.map((s: any) => ({
        id: makeSplitRowId(),
        creator_name: String(s.creator_name || s.name || ''),
        dollars: Number(s.dollars ?? s.amount_dollars ?? 0),
        percent: Number(s.percent ?? 0)
      }));
    } else if (commList.length > 0) {
      const legacyBounty = Number(prod.commission_bounty_dollars ?? 0);
      loadedSplits = rebalanceEvenSplits(
        commList.map(cName => ({
          id: makeSplitRowId(),
          creator_name: cName,
          dollars: 0,
          percent: 0
        })),
        'flat',
        legacyBounty,
        listedPriceNum
      );
    }

    const totalPoolVal =
      savedMode === 'percent'
        ? Number(loadedSplits.reduce((s, r) => s + r.percent, 0).toFixed(2)) ||
          Number(prod.commission_percent || 0)
        : Number(loadedSplits.reduce((s, r) => s + r.dollars, 0).toFixed(2)) ||
          Number(prod.commission_bounty_dollars ?? 0);

    const normalizedType = isPack
      ? 'booster_pack'
      : prod.product_type === 'single_skin'
      ? 'single_skin'
      : isRetiredAvatarProduct(prod)
      ? 'avatar_pack'
      : 'bundle';

    const defaultAnnualPlusPrice = isPack
      ? '1.99'
      : normalizedType === 'single_skin'
      ? rawPrice > 0
        ? Math.max(0.99, Number((rawPrice - 1).toFixed(2))).toFixed(2)
        : '0.00'
      : prod.is_flagship_bundle || rawPrice >= 30
      ? '14.99'
      : '9.99';

    const defaultMonthlyPlusPrice = isPack
      ? '1.99'
      : normalizedType === 'single_skin'
      ? defaultAnnualPlusPrice
      : prod.is_flagship_bundle || rawPrice >= 30
      ? '22.99'
      : '15.99';

    const resolvedPlusPrice =
      prod.plus_price_dollars !== null && prod.plus_price_dollars !== undefined
        ? String(prod.plus_price_dollars)
        : defaultAnnualPlusPrice;

    const resolvedMonthlyPlusPrice =
      prod.monthly_plus_price_dollars !== null && prod.monthly_plus_price_dollars !== undefined
        ? String(prod.monthly_plus_price_dollars)
        : isPack
        ? resolvedPlusPrice
        : defaultMonthlyPlusPrice;

    const poolLen = Array.isArray(prod.card_pool_ids) ? prod.card_pool_ids.length : 0;

    setForm({
      id: prod.id,
      slug: prod.slug || '',
      source_table: isPack ? 'trading_card_packs' : 'in_app_store_products',
      product_type: normalizedType,
      is_flagship_bundle: Boolean(prod.is_flagship_bundle),
      is_starter_bundle: Boolean(prod.is_starter_bundle),
      starter_edition_key: prod.starter_edition_key || 'starter_v1',
      title: prod.title || '',
      description: prod.description || '',
      promo_badge: prod.promo_badge || '',
      listed_price_dollars: String(rawPrice),
      monthly_plus_price_dollars: resolvedMonthlyPlusPrice,
      plus_price_dollars: resolvedPlusPrice,
      normal_price_dollars:
        prod.normal_price_dollars !== null && prod.normal_price_dollars !== undefined
          ? String(prod.normal_price_dollars)
          : '',
      promo_code: prod.promo_code || '',
      include_1yr_sub: isPack ? false : Boolean(prod.include_1yr_sub),
      booster_pack_id: prod.booster_pack_id ? String(prod.booster_pack_id) : '',
      card_skin_1: skinIds[0] || '',
      card_skin_2: skinIds[1] || '',
      avatar_1: avUrls[0] || '',
      avatar_2: avUrls[1] || '',
      avatar_3: avUrls[2] || '',
      avatar_4: avUrls[3] || '',
      avatar_5: avUrls[4] || '',
      background_avatar_url: prod.background_avatar_url || avUrls[0] || '',
      autograph_1: autoList[0] || '',
      autograph_2: autoList[1] || '',
      bonus_vaulted_hypes: Number(prod.bonus_vaulted_hypes || 0),
      commission_mode: savedMode,
      split_evenly: savedEven,
      pool_value: totalPoolVal,
      creator_splits: loadedSplits,
      available_from: toDateTimeLocalInput(prod.available_from),
      available_until: toDateTimeLocalInput(prod.available_until),
      expiry_action: prod.expiry_action === 'revert_price' ? 'revert_price' : 'send_to_draft',
      change_bounty_on_expiry:
        prod.post_expiry_pool_mode === 'flat' || prod.post_expiry_pool_mode === 'percent',
      post_expiry_pool_mode: prod.post_expiry_pool_mode === 'percent' ? 'percent' : savedMode,
      post_expiry_pool_value:
        prod.post_expiry_pool_value !== null && prod.post_expiry_pool_value !== undefined
          ? String(prod.post_expiry_pool_value)
          : '',
      is_active: isPack ? Boolean(prod.in_store) : prod.is_active !== false,
      wrapper_image_url: prod.wrapper_image_url || '',
      cards_per_pack: Number(prod.cards_per_pack || 4),
      pack_pool_count: poolLen
    });
    setIsComposerOpen(true);
  };

  const saveProductWithStatus = async (publishActiveStatus: boolean) => {
    if (!form.title.trim()) return alert('Please enter a Product Title.');

    if (form.product_type === 'avatar_pack' && publishActiveStatus) {
      return alert(
        'Standalone paid Avatar Packs are retired from the storefront! Switch Product Type above to "Collector Subscription Bundle" (or save as Draft / deploy avatars via Hype Boxes).'
      );
    }

    const isPack =
      form.source_table === 'trading_card_packs' || form.product_type === 'booster_pack';
    const listedPrice = Math.max(0, Number(form.listed_price_dollars || 0));
    const plusPrice =
      form.plus_price_dollars !== '' && Number(form.plus_price_dollars) > 0
        ? Number(form.plus_price_dollars)
        : null;
    const monthlyPlusPrice = isPack
      ? plusPrice
      : form.monthly_plus_price_dollars !== '' && Number(form.monthly_plus_price_dollars) > 0
      ? Number(form.monthly_plus_price_dollars)
      : plusPrice;

    if (isPack && listedPrice < 0.99) {
      return alert('Booster Packs must be priced at $0.99 or higher.');
    }

    if (form.product_type === 'single_skin' && listedPrice > 0 && listedPrice < 1.99) {
      return alert(
        'Individual Hype Card Skins must be priced at $1.99 or higher (or $0.00 for a Free Starter Skin).'
      );
    }

    const avatarUrls =
      isPack || form.product_type === 'single_skin'
        ? []
        : [form.avatar_1, form.avatar_2, form.avatar_3, form.avatar_4, form.avatar_5].filter(
            Boolean
          );

    const normalPrice =
      form.normal_price_dollars !== '' && Number(form.normal_price_dollars) > 0
        ? Number(form.normal_price_dollars)
        : null;

    if (
      form.available_until &&
      form.expiry_action === 'revert_price' &&
      (!normalPrice || normalPrice <= listedPrice)
    ) {
      alert(
        'To use "Return to Regular Price" when the sale ends, please enter a Normal / Post-Sale Price ($) higher than the Launch Sale Price!'
      );
      return;
    }

    setSaving(true);
    try {
      const maxPoolDollars = Number(((listedPrice * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
      const validRawSplits = (form.creator_splits || []).filter(r => r.creator_name.trim());
      const rawSumDollars = validRawSplits.reduce(
        (s, r) => s + Math.max(0, Number(r.dollars || 0)),
        0
      );
      const scale =
        rawSumDollars > maxPoolDollars && rawSumDollars > 0 ? maxPoolDollars / rawSumDollars : 1;

      const cleanedCreatorSplits = validRawSplits.map(r => {
        const dlrs = Number((Math.max(0, Number(r.dollars || 0)) * scale).toFixed(2));
        const pct = listedPrice > 0 ? Number(((dlrs / listedPrice) * 100).toFixed(2)) : 0;
        return {
          creator_name: r.creator_name.trim(),
          dollars: dlrs,
          percent: pct
        };
      });

      const totalCreatorDollars = Number(
        cleanedCreatorSplits.reduce((s, r) => s + r.dollars, 0).toFixed(2)
      );
      const totalCreatorPct = Number(
        cleanedCreatorSplits.reduce((s, r) => s + r.percent, 0).toFixed(2)
      );

      const cleanSlug = form.slug.trim() || makeSlug(form.title.trim());
      const cleanPromoCode = form.promo_code.trim().toUpperCase().replace(/\s+/g, '-');

      const resolvedPostExpiryMode =
        form.available_until &&
        form.expiry_action === 'revert_price' &&
        form.change_bounty_on_expiry &&
        form.post_expiry_pool_value !== ''
          ? form.post_expiry_pool_mode
          : 'keep';
      const resolvedPostExpiryVal =
        resolvedPostExpiryMode !== 'keep'
          ? Math.max(0, Number(form.post_expiry_pool_value || 0))
          : null;

      // SAVE BRANCH A: BOOSTER PACK (`trading_card_packs`)
      if (isPack && form.id) {
        const fullPackPayload: Record<string, any> = {
          title: form.title.trim(),
          description: form.description.trim() || null,
          price_dollars: listedPrice,
          plus_price_dollars: plusPrice ?? 1.99,
          in_store: publishActiveStatus,
          slug: cleanSlug,
          promo_badge: form.promo_badge.trim().toUpperCase() || null,
          normal_price_dollars: normalPrice,
          promo_code: cleanPromoCode || null,
          bonus_vaulted_hypes: Math.max(0, Number(form.bonus_vaulted_hypes || 0)),
          commission_creators: cleanedCreatorSplits.map(s => s.creator_name),
          commission_bounty_dollars: totalCreatorDollars,
          commission_mode: form.commission_mode,
          commission_percent: totalCreatorPct,
          split_evenly: form.split_evenly,
          creator_splits: cleanedCreatorSplits,
          available_from: form.available_from ? new Date(form.available_from).toISOString() : null,
          available_until: form.available_until
            ? new Date(form.available_until).toISOString()
            : null,
          expiry_action: form.expiry_action || 'send_to_draft',
          post_expiry_pool_mode: resolvedPostExpiryMode,
          post_expiry_pool_value: resolvedPostExpiryVal
        };

        let { error: packErr } = await supabase
          .from('trading_card_packs')
          .update(fullPackPayload)
          .eq('id', form.id);

        if (packErr) {
          const corePackPayload = {
            title: form.title.trim(),
            description: form.description.trim() || null,
            price_dollars: listedPrice,
            in_store: publishActiveStatus
          };
          const retry = await supabase
            .from('trading_card_packs')
            .update(corePackPayload)
            .eq('id', form.id);
          packErr = retry.error;
        }
        if (packErr) throw packErr;

        window.dispatchEvent(new Event('vaultUpdated'));
        window.dispatchEvent(new Event('storeCatalogUpdated'));
        window.dispatchEvent(new Event('tradingCardsUpdated'));
        window.dispatchEvent(new Event('tradingCardPacksUpdated'));

        if (setIsDirty) setIsDirty(false);
        setIsComposerOpen(false);
        await fetchCatalogAndVault();
        showToast(
          publishActiveStatus
            ? `Published Booster Pack "${form.title.trim()}" ($${listedPrice.toFixed(
                2
              )} / $${(plusPrice ?? 1.99).toFixed(2)} PLUS)!`
            : `Saved Booster Pack "${form.title.trim()}" as a Hidden Vault Draft!`
        );
        return;
      }

      // SAVE BRANCH B: STANDARD STORE PRODUCT (`in_app_store_products`)
      const cardSkinIds =
        form.product_type === 'avatar_pack'
          ? []
          : form.product_type === 'single_skin'
          ? [form.card_skin_1].filter(Boolean)
          : [form.card_skin_1, form.card_skin_2].filter(Boolean);

      const autographCreators =
        form.product_type === 'bundle'
          ? [form.autograph_1, form.autograph_2].filter(Boolean)
          : [];

      const chosenBgAvatar =
        form.background_avatar_url && avatarUrls.includes(form.background_avatar_url)
          ? form.background_avatar_url
          : avatarUrls[0] || null;

      const safeActiveStatus =
        form.product_type === 'avatar_pack' ? false : publishActiveStatus;

      const isStarterFlag =
        form.product_type === 'bundle' ? Boolean(form.is_starter_bundle) : false;
      const cleanEditionKey = isStarterFlag
        ? (form.starter_edition_key || 'starter_v1')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '_') || 'starter_v1'
        : null;

      // Ensure only ONE active product is flagged as the current primary Starter Bundle for new signups
      if (isStarterFlag && safeActiveStatus) {
        let clearQuery = supabase
          .from('in_app_store_products')
          .update({ is_starter_bundle: false })
          .eq('is_starter_bundle', true);
        if (form.id) {
          clearQuery = clearQuery.neq('id', form.id);
        }
        await clearQuery;
      }

      const payload: Record<string, any> = {
        slug: cleanSlug,
        product_type: form.product_type,
        is_flagship_bundle:
          form.product_type === 'bundle' ? Boolean(form.is_flagship_bundle) : false,
        is_starter_bundle: isStarterFlag,
        starter_edition_key: cleanEditionKey,
        title: form.title.trim(),
        description: form.description.trim() || null,
        promo_badge: form.promo_badge.trim().toUpperCase() || null,
        listed_price_dollars: listedPrice,
        monthly_plus_price_dollars: monthlyPlusPrice,
        plus_price_dollars: plusPrice,
        normal_price_dollars: normalPrice,
        promo_code: cleanPromoCode || null,
        include_1yr_sub: form.product_type === 'bundle' ? Boolean(form.include_1yr_sub) : false,
        booster_pack_id:
          form.product_type === 'bundle' && form.booster_pack_id ? form.booster_pack_id : null,
        card_skin_ids: cardSkinIds,
        avatar_urls: avatarUrls,
        background_avatar_url: chosenBgAvatar,
        autograph_creators: autographCreators,
        bonus_vaulted_hypes: Math.max(0, Number(form.bonus_vaulted_hypes || 0)),
        commission_creators: cleanedCreatorSplits.map(s => s.creator_name),
        commission_bounty_dollars: totalCreatorDollars,
        commission_percentage: totalCreatorPct,
        commission_mode: form.commission_mode,
        commission_percent: totalCreatorPct,
        split_evenly: form.split_evenly,
        creator_splits: cleanedCreatorSplits,
        available_from: form.available_from ? new Date(form.available_from).toISOString() : null,
        available_until: form.available_until ? new Date(form.available_until).toISOString() : null,
        expiry_action: form.expiry_action || 'send_to_draft',
        post_expiry_pool_mode: resolvedPostExpiryMode,
        post_expiry_pool_value: resolvedPostExpiryVal,
        is_active: safeActiveStatus
      };

      const executeUpsert = async (dataPayload: Record<string, any>) => {
        if (form.id) {
          return supabase.from('in_app_store_products').update(dataPayload).eq('id', form.id);
        } else {
          return supabase.from('in_app_store_products').insert([dataPayload]);
        }
      };

      let { error } = await executeUpsert(payload);
      if (error) {
        const {
          monthly_plus_price_dollars: _mpp,
          is_starter_bundle: _isb,
          starter_edition_key: _sek,
          plus_price_dollars: _pp,
          is_flagship_bundle: _fb,
          booster_pack_id: _bp,
          background_avatar_url: _bg,
          commission_mode: _cm,
          commission_percent: _cp,
          split_evenly: _se,
          creator_splits: _cs,
          expiry_action: _ea,
          post_expiry_pool_mode: _pm,
          post_expiry_pool_value: _pv,
          ...fallbackPayload
        } = payload;
        const retryRes = await executeUpsert(fallbackPayload);
        error = retryRes.error;
      }
      if (error) throw error;

      if (form.product_type === 'bundle') {
        const sk1 = skins.find(s => String(s.id) === String(cardSkinIds[0]));
        const sk2 = skins.find(s => String(s.id) === String(cardSkinIds[1]));

        await supabase.from('themed_annual_bundles').upsert(
          [
            {
              title: payload.title,
              subtitle: payload.description,
              theme_badge: payload.promo_badge || 'SPECIAL EDITION BUNDLE',
              price_dollars: listedPrice,
              monthly_plus_price_dollars: monthlyPlusPrice,
              plus_price_dollars: plusPrice,
              is_flagship_bundle: Boolean(form.is_flagship_bundle),
              is_starter_bundle: isStarterFlag,
              starter_edition_key: cleanEditionKey,
              original_price_dollars: normalPrice || listedPrice,
              card_skin_id: cardSkinIds[0] || null,
              card_skin_name: sk1?.name || null,
              card_skin_url: sk1?.image_url || null,
              card_skin_2_id: cardSkinIds[1] || null,
              card_skin_2_name: sk2?.name || null,
              card_skin_2_url: sk2?.image_url || null,
              avatar_urls: avatarUrls,
              creator_autograph: autographCreators[0] || null,
              creator_autograph_2: autographCreators[1] || null,
              bonus_hypes: payload.bonus_vaulted_hypes,
              promo_code: cleanPromoCode || null,
              available_from: payload.available_from,
              available_until: payload.available_until,
              is_active: safeActiveStatus
            }
          ],
          { onConflict: 'title' }
        );
      }

      window.dispatchEvent(new Event('storeCatalogUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      if (setIsDirty) setIsDirty(false);
      setIsComposerOpen(false);
      await fetchCatalogAndVault();
      showToast(
        safeActiveStatus
          ? `Published "${payload.title}" to the live In-App Store!`
          : `Saved "${payload.title}" as a Hidden Draft!`
      );
    } catch (err: any) {
      alert('Error saving product: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (prod: any) => {
    if (isRetiredAvatarProduct(prod)) {
      return alert(
        'Standalone Avatar Packs are retired from direct sale! Click Edit to convert it into a Collector Bundle, or distribute its avatars via Hype Boxes.'
      );
    }

    const isPack =
      prod._sourceTable === 'trading_card_packs' || prod.product_type === 'booster_pack';
    if (isPack) {
      const nextInStore = !prod.in_store;
      await supabase
        .from('trading_card_packs')
        .update({ in_store: nextInStore })
        .eq('id', prod.id);
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('storeCatalogUpdated'));
      window.dispatchEvent(new Event('tradingCardPacksUpdated'));
      fetchCatalogAndVault();
      showToast(
        nextInStore
          ? `Published "${prod.title}" to the live Store Shelf!`
          : `Moved "${prod.title}" to Hidden Vault Draft.`
      );
      return;
    }

    const nextStatus = !prod.is_active;
    await supabase
      .from('in_app_store_products')
      .update({ is_active: nextStatus })
      .eq('id', prod.id);
    if (prod.product_type === 'bundle') {
      await supabase
        .from('themed_annual_bundles')
        .update({ is_active: nextStatus })
        .eq('title', prod.title);
    }
    window.dispatchEvent(new Event('storeCatalogUpdated'));
    window.dispatchEvent(new Event('vaultUpdated'));
    fetchCatalogAndVault();
  };

  const handleDeleteProduct = async (prod: any) => {
    const isPack =
      prod._sourceTable === 'trading_card_packs' || prod.product_type === 'booster_pack';

    if (isPack) {
      if (
        !window.confirm(
          `Remove Booster Pack "${prod.title}" from the Store Shelf and return it to Vault-Only Draft? (Cards & Pack configuration stay safe in Booster Pack Builder)`
        )
      )
        return;
      await supabase
        .from('trading_card_packs')
        .update({ in_store: false })
        .eq('id', prod.id);
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('storeCatalogUpdated'));
      fetchCatalogAndVault();
      showToast(`Returned "${prod.title}" safely to Vault-Only Draft.`);
      return;
    }

    if (
      !window.confirm(
        `Remove "${prod.title}" from the In-App Store catalog? (All avatars, skins & user-owned items stay 100% safe in the Vault!)`
      )
    )
      return;
    await supabase.from('in_app_store_products').delete().eq('id', prod.id);
    window.dispatchEvent(new Event('storeCatalogUpdated'));
    window.dispatchEvent(new Event('vaultUpdated'));
    fetchCatalogAndVault();
  };

  const copyProductLink = (prod: any) => {
    const isPack =
      prod._sourceTable === 'trading_card_packs' || prod.product_type === 'booster_pack';
    const targetToken = isPack ? `pack_${prod.id}` : prod.slug || prod.id;
    const url = `${window.location.origin}/?view=shop&item=${encodeURIComponent(targetToken)}`;
    navigator.clipboard.writeText(url);
    setCopiedId(prod.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openSignatureStudioById = (skinId: string) => {
    const found = skins.find(s => String(s.id) === String(skinId));
    if (!found) return alert('Select a Card Skin from the dropdown first.');
    const existing = Array.isArray(found.signature_stamps) ? found.signature_stamps : [];
    setEditingStampSkin(found);
    setActiveStamps([...existing]);
    setSelectedStampId(existing[0]?.id || null);
    setSelectedSigToAdd(Object.keys(signatureMap)[0] || '');
  };

  const handleAddSignatureStamp = () => {
    if (!selectedSigToAdd || !signatureMap[selectedSigToAdd]) {
      return alert('Select a creator signature from the dropdown.');
    }
    const newStamp: CardSignatureStamp = {
      id: `stamp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      creator_name: selectedSigToAdd,
      signature_url: signatureMap[selectedSigToAdd],
      x: 75,
      y: 80,
      scale: 22,
      color_mode: 'gold'
    };
    setActiveStamps(prev => [...prev, newStamp]);
    setSelectedStampId(newStamp.id);
  };

  const handlePointerMoveOnCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingStampId || !cardPreviewRef.current) return;
    const rect = cardPreviewRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 100;
    const relY = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(5, Math.min(95, Math.round(relX * 10) / 10));
    const clampedY = Math.max(5, Math.min(95, Math.round(relY * 10) / 10));

    setActiveStamps(prev =>
      prev.map(st => (st.id === draggingStampId ? { ...st, x: clampedX, y: clampedY } : st))
    );
  };

  const handleSaveStampsToSkin = async () => {
    if (!editingStampSkin) return;
    const { error } = await supabase
      .from('card_skins')
      .update({ signature_stamps: activeStamps })
      .eq('id', editingStampSkin.id);
    if (error) {
      alert('Error saving signature stamps: ' + error.message);
      return;
    }
    setEditingStampSkin(null);
    await fetchCatalogAndVault();
  };

  const selectedStampObj = activeStamps.find(s => s.id === selectedStampId) || null;
  const selectedSkin1Obj = skins.find(s => String(s.id) === String(form.card_skin_1));
  const selectedSkin2Obj = skins.find(s => String(s.id) === String(form.card_skin_2));

  const isEditingBoosterPack =
    form.source_table === 'trading_card_packs' || form.product_type === 'booster_pack';

  const existingOfficialStarter = useMemo(
    () => products.find(p => Boolean(p.is_starter_bundle)),
    [products]
  );

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-6xl animate-fade-in space-y-6">
      {statusToast && (
        <div className="bg-emerald-950/90 border border-emerald-500 text-emerald-200 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-between">
          <span>{statusToast}</span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="text-[10px] font-black uppercase text-emerald-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#fe9a00]/15 border border-[#fe9a00]/40 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6 text-[#fe9a00]" />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-widest text-white">
              In-App Store <span className="text-[#fe9a00]">Products</span>
            </h2>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
              3-Tier Bundles ($24.99 Visitor / $15.99 Monthly PLUS / $9.99 Annual VIP) • AM+ Starter Set • $2.99/$1.99 Packs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openNewProductModal('starter_bundle')}
            className="px-3.5 py-2.5 rounded-xl bg-amber-950/70 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-300/70 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5" />
            {existingOfficialStarter ? 'Manage AM+ Starter Bundle' : '+ AM+ Starter Bundle'}
          </button>
          <button
            type="button"
            onClick={() => openNewProductModal('subscription_bundle')}
            className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[#fe9a00] border border-[#fe9a00]/40 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> + Collector Bundle
          </button>
          <button
            type="button"
            onClick={() => openNewProductModal()}
            className="px-5 py-2.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(254,154,0,0.35)] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" /> Add New Item
          </button>
        </div>
      </div>

      {/* UNIFIED CATEGORY FILTER BAR */}
      {(products.length > 0 || boosterPacks.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 bg-black p-1.5 rounded-xl border border-zinc-800">
          {(
            [
              {
                id: 'all',
                label: `All Active Catalog (${activeCatalogProductsCount + boosterPacks.length})`
              },
              { id: 'booster_pack', label: `3D Booster Packs (${boosterPacks.length})` },
              {
                id: 'bundle',
                label: `Collector & Starter Bundles (${
                  products.filter(p => p.product_type === 'bundle').length
                })`
              },
              {
                id: 'single_skin',
                label: `Card Skins (${
                  products.filter(p => p.product_type === 'single_skin').length
                })`
              },
              ...(archivedAvatarDraftsCount > 0
                ? [
                    {
                      id: 'archived_avatars' as const,
                      label: `Archived Avatar Drafts (${archivedAvatarDraftsCount})`
                    }
                  ]
                : [])
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCatalogFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                catalogFilter === tab.id
                  ? 'bg-[#fe9a00] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* UNIFIED CATALOG LIST */}
      {loading ? (
        <div className="py-20 flex items-center justify-center text-zinc-400 font-black uppercase tracking-widest text-xs gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#fe9a00]" /> Loading Store Products...
        </div>
      ) : unifiedCatalog.length === 0 ? (
        <div className="bg-black border-2 border-dashed border-zinc-800 rounded-3xl py-20 px-6 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
            <PackageOpen className="w-8 h-8 text-[#fe9a00]" />
          </div>
          <h3 className="text-xl font-black italic uppercase tracking-wider text-white mb-1">
            No Store Items in This View
          </h3>
          <p className="text-xs text-zinc-400 font-bold max-w-md mb-6 leading-relaxed">
            Publish your Official AM+ Starter Bundle, a Multi-Creator Collector Bundle, a 3D Booster Pack, or a Spotlight Hype Card Skin!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openNewProductModal('starter_bundle')}
              className="px-5 py-3.5 rounded-xl bg-amber-950/70 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-300 font-black uppercase tracking-widest text-xs flex items-center gap-2 cursor-pointer"
            >
              <Crown className="w-4 h-4" /> + Official AM+ Starter Bundle
            </button>
            <button
              type="button"
              onClick={() => openNewProductModal('subscription_bundle')}
              className="px-5 py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> + Series Collector Bundle
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {unifiedCatalog.map(prod => {
            const isPack =
              prod._sourceTable === 'trading_card_packs' || prod.product_type === 'booster_pack';
            const isRetiredAvatar = isRetiredAvatarProduct(prod);
            const isStarterBundle = Boolean(prod.is_starter_bundle);
            const isLive = isRetiredAvatar
              ? false
              : isPack
              ? Boolean(prod.in_store)
              : Boolean(prod.is_active);

            const listed = Number(prod.listed_price_dollars ?? prod.price_dollars ?? 0);
            const annualVip =
              prod.plus_price_dollars !== null && prod.plus_price_dollars !== undefined
                ? Number(prod.plus_price_dollars)
                : isPack
                ? 1.99
                : prod.product_type === 'bundle'
                ? prod.is_flagship_bundle
                  ? 14.99
                  : 9.99
                : null;
            const monthlyVip =
              isPack
                ? annualVip
                : prod.monthly_plus_price_dollars !== null &&
                  prod.monthly_plus_price_dollars !== undefined
                ? Number(prod.monthly_plus_price_dollars)
                : prod.product_type === 'bundle'
                ? prod.is_flagship_bundle
                  ? 22.99
                  : 15.99
                : annualVip;
            const normal = Number(prod.normal_price_dollars || 0);
            const pctOff =
              normal > listed && normal > 0 ? Math.round(((normal - listed) / normal) * 100) : 0;

            const skinIds: string[] = Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : [];
            const firstSkin = skins.find(s => String(s.id) === String(skinIds[0]));
            const avUrls: string[] = Array.isArray(prod.avatar_urls) ? prod.avatar_urls : [];
            const thumbUrl = firstSkin?.image_url || avUrls[0] || '';

            const prodSplits: any[] = Array.isArray(prod.creator_splits)
              ? prod.creator_splits
              : [];
            const commCreators: string[] =
              prodSplits.length > 0
                ? prodSplits.map(
                    s =>
                      `${s.creator_name || s.name} ($${Number(
                        s.dollars ?? s.amount_dollars ?? 0
                      ).toFixed(2)})`
                  )
                : Array.isArray(prod.commission_creators)
                ? prod.commission_creators.filter(Boolean)
                : [];
            const bountyAmt = Number(prod.commission_bounty_dollars ?? 0);
            const packPoolCount = Array.isArray(prod.card_pool_ids)
              ? prod.card_pool_ids.length
              : 0;
            const packTargetSlots = Math.max(
              packPoolCount,
              Number(prod.target_set_size || 50)
            );

            return (
              <div
                key={`${prod._sourceTable}_${prod.id}`}
                className={`bg-black border rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all ${
                  isStarterBundle && isLive
                    ? 'border-2 border-yellow-300 shadow-[0_0_24px_rgba(250,204,21,0.18)]'
                    : isLive
                    ? 'border-zinc-800 hover:border-[#fe9a00]/50'
                    : 'border-dashed border-zinc-800 opacity-75'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  {isPack ? (
                    <div className="w-20 h-16 rounded-xl bg-zinc-950 border border-[#fe9a00]/60 flex items-center justify-center shrink-0 overflow-hidden py-1">
                      <div className="w-9">
                        <FoilPackWrapperVisual
                          wrapperUrl={prod.wrapper_image_url}
                          title={prod.title}
                        />
                      </div>
                    </div>
                  ) : isRetiredAvatar && avUrls.length > 0 ? (
                    <div className="relative w-24 h-14 rounded-xl overflow-hidden border border-zinc-700 bg-zinc-950 flex items-center justify-center shrink-0">
                      <div className="relative z-10 flex -space-x-2">
                        {avUrls.slice(0, 3).map((u, idx) => (
                          <img
                            key={idx}
                            src={u}
                            alt="Archived Avatar"
                            className="w-8 h-8 rounded-full object-cover border border-zinc-600 bg-zinc-900"
                          />
                        ))}
                      </div>
                    </div>
                  ) : thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={prod.title}
                      className="w-20 h-14 object-cover rounded-xl border border-zinc-700 shrink-0 bg-zinc-900"
                    />
                  ) : (
                    <div className="w-20 h-14 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5 text-zinc-600" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isRetiredAvatar ? (
                        <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                          Retired Avatar Pack (Use Hype Boxes / Bundles)
                        </span>
                      ) : (() => {
                        const nowMs = Date.now();
                        const startMs = prod.available_from
                          ? new Date(prod.available_from).getTime()
                          : null;
                        const endMs = prod.available_until
                          ? new Date(prod.available_until).getTime()
                          : null;
                        const isExpired = Boolean(
                          isLive && endMs && !isNaN(endMs) && nowMs > endMs
                        );
                        const isScheduled = Boolean(
                          isLive && startMs && !isNaN(startMs) && nowMs < startMs
                        );

                        if (!isLive) {
                          return (
                            <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              Draft (Hidden)
                            </span>
                          );
                        }
                        if (isExpired) {
                          if (prod.expiry_action === 'revert_price') {
                            return (
                              <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                Live at Reg Price ($
                                {Number(
                                  prod.normal_price_dollars || prod.listed_price_dollars
                                ).toFixed(2)}
                                )
                              </span>
                            );
                          }
                          return (
                            <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              In Vault / Draft (Ended{' '}
                              {new Date(prod.available_until).toLocaleDateString()})
                            </span>
                          );
                        }
                        if (isScheduled) {
                          return (
                            <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">
                              Scheduled ({new Date(prod.available_from).toLocaleDateString()})
                            </span>
                          );
                        }
                        return (
                          <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                            Published (Live)
                          </span>
                        );
                      })()}

                      <span
                        className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${
                          isStarterBundle
                            ? 'bg-yellow-300 text-black border-white'
                            : isPack
                            ? 'bg-[#fe9a00]/15 border-[#fe9a00]/50 text-[#fe9a00]'
                            : prod.is_flagship_bundle
                            ? 'bg-yellow-300/20 border-yellow-300 text-yellow-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        {isStarterBundle
                          ? `👑 Official AM+ Starter (${prod.starter_edition_key || 'starter_v1'})`
                          : isPack
                          ? `3D Booster Pack (${prod.cards_per_pack || 4} Cards • ${packPoolCount}/${packTargetSlots} Set)`
                          : prod.product_type === 'bundle'
                          ? prod.is_flagship_bundle
                            ? '★ Flagship Bundle'
                            : 'Standard Bundle'
                          : isRetiredAvatar
                          ? `Archived Avatars (${avUrls.length})`
                          : 'Hype Card Skin'}
                      </span>

                      {prod.booster_pack_id && (
                        <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-yellow-400/15 text-yellow-200 border border-yellow-400/50 flex items-center gap-1">
                          <Package className="w-2.5 h-2.5 text-yellow-300" /> +1 Foil Pack
                        </span>
                      )}

                      {prod.promo_badge && (
                        <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-[#fe9a00] text-black">
                          {prod.promo_badge}
                        </span>
                      )}
                      {pctOff > 0 && (
                        <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-400 text-black">
                          SAVE {pctOff}% OFF
                        </span>
                      )}
                      {Number(prod.bonus_vaulted_hypes || 0) > 0 && (
                        <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-amber-950 text-yellow-200 border border-yellow-300/80 flex items-center gap-1">
                          <Flame className="w-2.5 h-2.5 fill-yellow-300 text-yellow-300" /> +
                          {Number(prod.bonus_vaulted_hypes)} Vaulted Hypes
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-black italic uppercase text-white truncate mt-1">
                      {prod.title}
                    </h4>

                    <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-zinc-400 mt-0.5">
                      <span>
                        Visitor:{' '}
                        <strong className="text-[#fe9a00]">
                          {listed === 0 ? 'FREE' : `$${listed.toFixed(2)}`}
                        </strong>
                        {normal > listed && (
                          <span className="line-through text-zinc-600 ml-1">
                            ${normal.toFixed(2)}
                          </span>
                        )}
                      </span>
                      {prod.product_type === 'bundle' &&
                        monthlyVip !== null &&
                        monthlyVip > 0 &&
                        monthlyVip < listed && (
                          <span>
                            • Monthly PLUS:{' '}
                            <strong className="text-sky-300">${monthlyVip.toFixed(2)}</strong>
                          </span>
                        )}
                      {annualVip !== null && annualVip > 0 && annualVip < listed && (
                        <span>
                          • {prod.product_type === 'bundle' ? 'Annual VIP:' : 'PLUS VIP:'}{' '}
                          <strong className="text-purple-300">${annualVip.toFixed(2)}</strong>
                        </span>
                      )}
                      <span>
                        • Dev (7.5%):{' '}
                        <strong className="text-[#fe9a00]">
                          ${((listed * DEV_CUT_PERCENT) / 100).toFixed(2)}
                        </strong>
                      </span>
                      {bountyAmt > 0 && commCreators.length > 0 ? (
                        <span>
                          • Creator Pool:{' '}
                          <strong className="text-emerald-400">
                            ${bountyAmt.toFixed(2)} ({commCreators.join(', ')})
                          </strong>
                        </span>
                      ) : (
                        <span>
                          • <strong className="text-zinc-300">92.5% Platform + 7.5% Dev</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isRetiredAvatar && (
                    <button
                      type="button"
                      onClick={() => copyProductLink(prod)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === prod.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" /> Link Copied
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3.5 h-3.5 text-[#fe9a00]" /> Product Link
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditProductModal(prod)}
                    className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />{' '}
                    {isRetiredAvatar ? 'Convert to Bundle' : 'Edit'}
                  </button>

                  {!isRetiredAvatar && (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(prod)}
                      className={`px-3 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer ${
                        isLive
                          ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                          : 'bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border-emerald-500/40'
                      }`}
                    >
                      {isLive ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Move to Draft
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Publish Now
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(prod)}
                    className="p-2 text-zinc-500 hover:text-red-500 cursor-pointer"
                    title={isPack ? 'Return Pack to Vault Draft' : 'Delete Product Row (Keeps Vault Avatars Safe)'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          UNIFIED ADD / EDIT PRODUCT & BOOSTER PACK ECONOMICS MODAL
      ===================================================================== */}
      {isComposerOpen && (
        <div
          className="fixed inset-0 z-[7500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsComposerOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 sm:p-8 max-w-4xl w-full max-h-[92vh] overflow-y-auto space-y-6 shadow-[0_0_60px_rgba(254,154,0,0.25)]"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-xl font-black italic uppercase tracking-wider text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#fe9a00]" />
                  {isEditingBoosterPack
                    ? `Booster Pack Store Settings: ${form.title}`
                    : form.id
                    ? `Edit Store Product: ${form.title}`
                    : 'Add New Collector / Starter Bundle or Card Skin'}
                </h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
                  Sat AM Locked ≥50% • Dev Cut Locked 7.5% • Creator Pool Up to 42.5% (Auto-Scales on Monthly &amp; Annual PLUS Upgrades)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="p-2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {isEditingBoosterPack ? (
              <div className="bg-black border border-[#fe9a00]/50 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-16 shrink-0">
                  <FoilPackWrapperVisual
                    wrapperUrl={form.wrapper_image_url}
                    title={form.title}
                  />
                </div>
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 rounded bg-[#fe9a00]/20 border border-[#fe9a00]/50 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                    3D Trading Card Booster Pack • {form.cards_per_pack} Cards/Rip •{' '}
                    {form.pack_pool_count} Cards Assigned
                  </span>
                  <p className="text-[11px] font-bold text-zinc-300 leading-relaxed">
                    Standard Visitor Price defaults to <strong className="text-white">$2.99</strong> and PLUS Member VIP Price defaults to <strong className="text-purple-300">$1.99</strong> (for all Monthly &amp; Annual PLUS members). Card pools, set numbering, and RNG odds remain managed in <strong className="text-[#fe9a00]">Booster Pack Builder</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {form.product_type === 'avatar_pack' && (
                  <div className="bg-amber-950/60 border border-yellow-400/60 rounded-2xl p-4 text-xs font-bold text-amber-200">
                    Standalone paid Avatar Packs are retired from the storefront. Click <strong className="text-white">Collector Subscription Bundle</strong> below to upgrade this item into a full Series Collector Bundle, or distribute its avatars inside <strong className="text-white">Hype Boxes</strong>!
                  </div>
                )}

                {/* TEMPLATE BAR */}
                <div className="bg-black border border-zinc-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1 mr-1">
                      <FileText className="w-3.5 h-3.5 text-[#fe9a00]" /> Templates:
                    </span>

                    <button
                      type="button"
                      onClick={() => applySavedTemplate(BUILT_IN_SUBSCRIPTION_BUNDLE_TEMPLATE)}
                      className="px-3 py-1.5 rounded-xl bg-[#fe9a00]/15 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                    >
                      Series Collector Bundle
                    </button>

                    <button
                      type="button"
                      onClick={() => applyBundleTierPreset('starter')}
                      className="px-3 py-1.5 rounded-xl bg-yellow-300/15 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-300/60 text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                    >
                      👑 Official AM+ Starter Bundle
                    </button>

                    {customTemplates.map(tpl => (
                      <div
                        key={tpl.id}
                        onClick={() => applySavedTemplate(tpl.template_payload)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-[9px] font-black uppercase tracking-widest cursor-pointer"
                      >
                        <span>{tpl.template_name}</span>
                        <button
                          type="button"
                          onClick={e => handleDeleteCustomTemplate(tpl, e)}
                          className="text-zinc-500 hover:text-red-400 ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={savingTemplate}
                    onClick={handleSaveCurrentAsTemplate}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-white text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-[#fe9a00]" />
                    {savingTemplate ? 'Saving...' : 'Save Current as Template'}
                  </button>
                </div>

                {/* 1. PRODUCT TYPE SELECTOR */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'bundle' as const,
                      label: 'Collector / AM+ Starter Bundle',
                      desc: '1-Yr PLUS Pass for Visitors ($24.99 / $34.99) • Monthly PLUS ($15.99 / $22.99) • Annual VIP ($9.99 / $14.99)'
                    },
                    {
                      id: 'single_skin' as const,
                      label: 'Individual Spotlight Card Skin',
                      desc: '1 Stamped Hype Card Skin ($4.99 Visitor / $3.99 PLUS VIP • Optional Creator Split)'
                    }
                  ].map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectProductType(t.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        form.product_type === t.id
                          ? 'bg-[#fe9a00]/15 border-[#fe9a00] text-white shadow-[0_0_20px_rgba(254,154,0,0.2)]'
                          : 'bg-black border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-black uppercase tracking-wider text-[#fe9a00]">
                        {t.label}
                      </div>
                      <div className="text-[10px] font-bold text-zinc-400 mt-1 leading-snug">
                        {t.desc}
                      </div>
                    </button>
                  ))}
                </div>

                {/* 3-OPTION BUNDLE TIER & OFFICIAL STARTER SELECTOR */}
                {form.product_type === 'bundle' && (
                  <div className="bg-black border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => applyBundleTierPreset('standard')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          !form.is_flagship_bundle && !form.is_starter_bundle
                            ? 'bg-zinc-900 border-[#fe9a00] text-white'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="text-[10.5px] font-black uppercase text-[#fe9a00]">
                          ⚡ Standard Series ($24.99 / $15.99 / $9.99)
                        </div>
                        <div className="text-[9px] font-bold text-zinc-400 mt-0.5">
                          Zarqa, Gun + Bone, MMWOG (+10 Hypes)
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => applyBundleTierPreset('flagship')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          form.is_flagship_bundle && !form.is_starter_bundle
                            ? 'bg-amber-950/40 border-yellow-300 text-white shadow-[0_0_18px_rgba(250,204,21,0.2)]'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="text-[10.5px] font-black uppercase text-yellow-300">
                          ★ Flagship Series ($34.99 / $22.99 / $14.99)
                        </div>
                        <div className="text-[9px] font-bold text-zinc-400 mt-0.5">
                          Apple Black &amp; Clock Striker (+25 Hypes)
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => applyBundleTierPreset('starter')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          form.is_starter_bundle
                            ? 'bg-gradient-to-br from-amber-950/80 via-zinc-900 to-black border-2 border-yellow-300 text-white shadow-[0_0_22px_rgba(250,204,21,0.28)]'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <div className="text-[10.5px] font-black uppercase text-yellow-200 flex items-center gap-1">
                          <Crown className="w-3 h-3 text-yellow-300" /> Official AM+ Starter Set
                        </div>
                        <div className="text-[9px] font-bold text-zinc-300 mt-0.5">
                          Auto-grants on $24.99 Sub &amp; 3-Mo Loyalty • $15.99 Mo / $9.99 Yr in Store
                        </div>
                      </button>
                    </div>

                    {form.is_starter_bundle && (
                      <div className="bg-amber-950/40 border border-yellow-300/50 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-[10px] font-bold text-amber-100 leading-relaxed">
                          <strong className="text-yellow-300 uppercase">
                            👑 Active Official Starter Bundle:
                          </strong>{' '}
                          Automatically delivered via Golden VIP Hype Box to $24.99 Starter Pass subscribers (marked{' '}
                          <strong className="text-emerald-300">✓ OWNED</strong> in Store) and dropped as the unadvertised 3-Month Loyalty Surprise for $1.99 Monthly subscribers who haven&apos;t bought it yet!
                        </div>
                        <div className="shrink-0">
                          <label className="block text-[8.5px] font-black uppercase tracking-widest text-yellow-300 mb-1">
                            Starter Edition Key (Version)
                          </label>
                          <input
                            type="text"
                            value={form.starter_edition_key}
                            onChange={e =>
                              setForm(prev => ({
                                ...prev,
                                starter_edition_key: e.target.value
                                  .toLowerCase()
                                  .replace(/[^a-z0-9_-]/g, '_')
                              }))
                            }
                            placeholder="starter_v1"
                            className="w-36 bg-black border border-yellow-300/70 rounded-lg px-2.5 py-1.5 text-xs font-mono font-black text-yellow-200"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* 2. TITLE, DESCRIPTION & PROMO BADGE */}
            <div className="bg-black border border-zinc-800 rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                    {isEditingBoosterPack ? 'Booster Pack Store Title *' : 'Product Title *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      isEditingBoosterPack
                        ? 'e.g. Saturday AM Classic Set'
                        : form.product_type === 'single_skin'
                        ? 'e.g. New Year Spotlight Hype Card Skin'
                        : form.is_starter_bundle
                        ? 'Official AM+ Starter Bundle'
                        : 'e.g. Zarqa Collector Annual Bundle'
                    }
                    value={form.title}
                    onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                    Promo / Event Badge (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. COLLECTOR EDITION"
                    value={form.promo_badge}
                    onChange={e =>
                      setForm(prev => ({ ...prev, promo_badge: e.target.value.toUpperCase() }))
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-black text-[#fe9a00]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                  Storefront Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe what the fan gets with this item, pack, or bundle..."
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white"
                />
              </div>
            </div>

            {/* 3. VAULT ITEMS SELECTION */}
            {!isEditingBoosterPack && (
              <div className="bg-black border border-zinc-800 rounded-2xl p-5 space-y-5">
                <h4 className="text-xs font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-2">
                  <Layers className="w-4 h-4" /> Attach Vault Items to This Product
                </h4>

                {form.product_type !== 'avatar_pack' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[9px] font-black uppercase tracking-widest text-white">
                          Hype Card Skin #1 (From Vault)
                        </label>
                        {form.card_skin_1 && (
                          <button
                            type="button"
                            onClick={() => openSignatureStudioById(form.card_skin_1)}
                            className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <PenTool className="w-3 h-3" /> Stamp Signatures on Card
                          </button>
                        )}
                      </div>
                      <select
                        value={form.card_skin_1}
                        onChange={e => setForm(prev => ({ ...prev, card_skin_1: e.target.value }))}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        <option value="">-- Select Card Skin #1 --</option>
                        {skins.map(sk => (
                          <option key={sk.id} value={sk.id}>
                            {sk.name}
                          </option>
                        ))}
                      </select>
                      {selectedSkin1Obj?.image_url && (
                        <div className="flex items-center gap-3 pt-1">
                          <img
                            src={selectedSkin1Obj.image_url}
                            alt={selectedSkin1Obj.name}
                            className="w-24 aspect-[1.58] object-cover rounded-lg border border-[#fe9a00] shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="block text-[10px] font-black uppercase text-white truncate">
                              {selectedSkin1Obj.name}
                            </span>
                            <span className="text-[9px] font-bold text-emerald-400">
                              {Array.isArray(selectedSkin1Obj.signature_stamps) &&
                              selectedSkin1Obj.signature_stamps.length > 0
                                ? `✓ ${selectedSkin1Obj.signature_stamps.length} Signature(s) Stamped`
                                : '✓ Card Art Attached'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {form.product_type === 'bundle' && (
                      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[9px] font-black uppercase tracking-widest text-white">
                            Hype Card Skin #2 (Optional 2nd Card)
                          </label>
                          {form.card_skin_2 && (
                            <button
                              type="button"
                              onClick={() => openSignatureStudioById(form.card_skin_2)}
                              className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] hover:text-white flex items-center gap-1 cursor-pointer"
                            >
                              <PenTool className="w-3 h-3" /> Stamp Signatures on Card
                            </button>
                          )}
                        </div>
                        <select
                          value={form.card_skin_2}
                          onChange={e =>
                            setForm(prev => ({ ...prev, card_skin_2: e.target.value }))
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                        >
                          <option value="">-- None --</option>
                          {skins.map(sk => (
                            <option key={sk.id} value={sk.id}>
                              {sk.name}
                            </option>
                          ))}
                        </select>
                        {selectedSkin2Obj?.image_url && (
                          <div className="flex items-center gap-3 pt-1">
                            <img
                              src={selectedSkin2Obj.image_url}
                              alt={selectedSkin2Obj.name}
                              className="w-24 aspect-[1.58] object-cover rounded-lg border border-[#fe9a00] shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="block text-[10px] font-black uppercase text-white truncate">
                                {selectedSkin2Obj.name}
                              </span>
                              <span className="text-[9px] font-bold text-emerald-400">
                                ✓ Card Art Attached
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {form.product_type !== 'single_skin' && (
                  <div className="space-y-3">
                    <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400">
                      Up to 5 Exclusive Character Avatars Included in Bundle — Click Any Slot to Select Art
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {[
                        { label: 'Avatar #1', key: 'avatar_1' },
                        { label: 'Avatar #2', key: 'avatar_2' },
                        { label: 'Avatar #3', key: 'avatar_3' },
                        { label: 'Avatar #4', key: 'avatar_4' },
                        { label: 'Avatar #5', key: 'avatar_5' }
                      ].map((slot, idx) => {
                        const currentUrl = (form as any)[slot.key] as string;
                        const matchedAvatar = allVaultAvatars.find(
                          (av: any) => av.image_url === currentUrl
                        );

                        return (
                          <div
                            key={idx}
                            onClick={() => {
                              setAvatarSearchQuery('');
                              setActiveAvatarSlotKey(slot.key);
                            }}
                            className={`relative rounded-2xl p-3 flex flex-col items-center justify-between text-center cursor-pointer border transition-all group ${
                              currentUrl
                                ? 'bg-zinc-950 border-[#fe9a00]/70'
                                : 'bg-zinc-950/60 border-dashed border-zinc-700 hover:border-[#fe9a00]'
                            }`}
                          >
                            {currentUrl && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setForm(prev => ({
                                    ...prev,
                                    [slot.key]: '',
                                    background_avatar_url:
                                      prev.background_avatar_url === currentUrl
                                        ? ''
                                        : prev.background_avatar_url
                                  }));
                                }}
                                className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/80 text-zinc-400 hover:text-red-400 border border-zinc-700 z-10 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}

                            {currentUrl ? (
                              <div className="flex flex-col items-center">
                                <img
                                  src={currentUrl}
                                  alt={matchedAvatar?.name || slot.label}
                                  className="w-16 h-16 rounded-full object-cover border-2 border-[#fe9a00] mb-2 shadow-md"
                                />
                                <span className="text-[10px] font-black text-white leading-tight line-clamp-1">
                                  {matchedAvatar?.name || slot.label}
                                </span>
                              </div>
                            ) : (
                              <div className="py-2 flex flex-col items-center">
                                <div className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center mb-2">
                                  <Plus className="w-5 h-5 text-zinc-500" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                                  {slot.label}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {form.product_type === 'bundle' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-zinc-800/80 items-end">
                    <div>
                      <label className="block text-[9px] font-black uppercase tracking-widest text-yellow-300 mb-1">
                        {form.is_starter_bundle ? 'Starter 3D Booster Pack *' : 'Optional 3D Booster Pack'}
                      </label>
                      <select
                        value={form.booster_pack_id}
                        onChange={e =>
                          setForm(prev => ({ ...prev, booster_pack_id: e.target.value }))
                        }
                        className="w-full bg-zinc-900 border border-yellow-400/50 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        <option value="">-- No Booster Pack --</option>
                        {boosterPacks.map(pk => (
                          <option key={pk.id} value={pk.id}>
                            🃏 {pk.title} ({pk.cards_per_pack || 4} Cards)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                        Bingo Autograph #1
                      </label>
                      <select
                        value={form.autograph_1}
                        onChange={e => setForm(prev => ({ ...prev, autograph_1: e.target.value }))}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        <option value="">-- None --</option>
                        {creatorOptions.map(c => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                        Bingo Autograph #2
                      </label>
                      <select
                        value={form.autograph_2}
                        onChange={e => setForm(prev => ({ ...prev, autograph_2: e.target.value }))}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        <option value="">-- None --</option>
                        {creatorOptions.map(c => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 cursor-pointer text-[10px] font-black uppercase tracking-wider text-emerald-400">
                      <input
                        type="checkbox"
                        checked={form.include_1yr_sub}
                        onChange={e =>
                          setForm(prev => ({ ...prev, include_1yr_sub: e.target.checked }))
                        }
                        className="accent-emerald-400 w-4 h-4"
                      />
                      <Crown className="w-3.5 h-3.5" /> Includes 1-Yr Pass
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* 4. 3-TIER PRICING (VISITOR + MONTHLY PLUS + ANNUAL VIP), BONUS HYPES + COMMISSION POOL */}
            <div className="bg-black border-2 border-[#fe9a00]/50 rounded-2xl p-5 space-y-5">
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  !isEditingBoosterPack && form.product_type === 'bundle'
                    ? 'md:grid-cols-6'
                    : 'md:grid-cols-5'
                } gap-3.5 border-b border-zinc-800 pb-4`}
              >
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-emerald-400 mb-1">
                    {isEditingBoosterPack
                      ? 'Visitor Price ($) *'
                      : form.product_type === 'single_skin'
                      ? 'Visitor Skin ($) *'
                      : 'Visitor Price ($) *'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={isEditingBoosterPack ? 0.99 : 0}
                    value={form.listed_price_dollars}
                    onChange={e => handleListedPriceChange(e.target.value)}
                    className="w-full bg-zinc-900 border border-emerald-500 rounded-xl px-3 py-2 text-sm font-black text-emerald-400"
                  />
                </div>

                {!isEditingBoosterPack && form.product_type === 'bundle' && (
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-sky-300 mb-1">
                      ⚡ Monthly PLUS ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      placeholder={form.is_flagship_bundle ? '22.99' : '15.99'}
                      value={form.monthly_plus_price_dollars}
                      onChange={e =>
                        setForm(prev => ({
                          ...prev,
                          monthly_plus_price_dollars: e.target.value
                        }))
                      }
                      className="w-full bg-zinc-900 border border-sky-400/70 rounded-xl px-3 py-2 text-sm font-black text-sky-200"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-purple-300 mb-1">
                    {!isEditingBoosterPack && form.product_type === 'bundle'
                      ? '👑 Annual VIP ($)'
                      : '👑 PLUS VIP ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    placeholder={
                      isEditingBoosterPack
                        ? '1.99'
                        : form.product_type === 'single_skin'
                        ? '3.99'
                        : form.is_flagship_bundle
                        ? '14.99'
                        : '9.99'
                    }
                    value={form.plus_price_dollars}
                    onChange={e =>
                      setForm(prev => ({ ...prev, plus_price_dollars: e.target.value }))
                    }
                    className="w-full bg-zinc-900 border border-purple-400/70 rounded-xl px-3 py-2 text-sm font-black text-purple-200"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                    {form.available_until && form.expiry_action === 'revert_price'
                      ? 'Post-Sale Reg ($)'
                      : 'Strikethrough ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    placeholder={isEditingBoosterPack ? 'e.g. 3.99' : 'e.g. 35.00'}
                    value={form.normal_price_dollars}
                    onChange={e =>
                      setForm(prev => ({ ...prev, normal_price_dollars: e.target.value }))
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm font-bold text-zinc-300"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-yellow-300 mb-1">
                    <Flame className="w-3 h-3 inline mr-1 fill-yellow-300 text-yellow-300" /> +Hypes
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={form.bonus_vaulted_hypes}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        bonus_vaulted_hypes: Math.max(0, Number(e.target.value))
                      }))
                    }
                    className="w-full bg-zinc-900 border border-yellow-400/70 rounded-xl px-3 py-2 text-sm font-black text-yellow-300"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                    Promo Code
                  </label>
                  <input
                    type="text"
                    placeholder="SAMVIP"
                    value={form.promo_code}
                    onChange={e =>
                      setForm(prev => ({ ...prev, promo_code: e.target.value.toUpperCase() }))
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono font-black text-[#fe9a00]"
                  />
                  {discountPercentPreview > 0 && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-400 text-black text-[8px] font-black uppercase">
                      SAVE {discountPercentPreview}% OFF
                    </span>
                  )}
                </div>
              </div>

              {/* MULTI-CREATOR POOL HEADER & CONTROLS */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4" /> Multi-Creator Revenue Split Pool
                    </span>
                    <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-black uppercase text-zinc-300">
                      Sat AM Floor: ≥50% • Dev Cut: 7.5% • Max Creator Pool: 42.5% ($
                      {netBreakdownPreview.maxCreatorPoolDollars.toFixed(2)})
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 font-bold mt-1">
                    When a Monthly (${form.monthly_plus_price_dollars || '15.99'}) or Annual (${form.plus_price_dollars || '9.99'}) PLUS member buys at their VIP price, Percentage (%) splits scale automatically and Flat ($) splits scale proportionally so Saturday AM&apos;s ≥50% floor stays protected!
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-700">
                    <button
                      type="button"
                      onClick={() => {
                        const gross = Math.max(0.01, Number(form.listed_price_dollars || 2.99));
                        const nextPool =
                          Number(
                            form.creator_splits.reduce((s, r) => s + r.dollars, 0).toFixed(2)
                          ) || 0.5;
                        setForm(prev => ({
                          ...prev,
                          commission_mode: 'flat',
                          pool_value: nextPool,
                          creator_splits: prev.split_evenly
                            ? rebalanceEvenSplits(prev.creator_splits, 'flat', nextPool, gross)
                            : prev.creator_splits
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                        form.commission_mode === 'flat'
                          ? 'bg-[#fe9a00] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <DollarSign className="w-3 h-3" /> Flat ($)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const gross = Math.max(0.01, Number(form.listed_price_dollars || 2.99));
                        const nextPct = Math.min(
                          MAX_CREATOR_POOL_PERCENT,
                          Number(
                            form.creator_splits.reduce((s, r) => s + r.percent, 0).toFixed(2)
                          ) || 20.0
                        );
                        setForm(prev => ({
                          ...prev,
                          commission_mode: 'percent',
                          pool_value: nextPct,
                          creator_splits: prev.split_evenly
                            ? rebalanceEvenSplits(prev.creator_splits, 'percent', nextPct, gross)
                            : prev.creator_splits
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                        form.commission_mode === 'percent'
                          ? 'bg-[#fe9a00] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Percent className="w-3 h-3" /> Percent (%)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddCreatorSlot}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-white text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add Creator Slot
                  </button>
                </div>
              </div>

              {form.creator_splits.length > 0 && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.split_evenly}
                        onChange={e => {
                          const checked = e.target.checked;
                          const gross = Math.max(0.01, Number(form.listed_price_dollars || 2.99));
                          setForm(prev => ({
                            ...prev,
                            split_evenly: checked,
                            creator_splits: checked
                              ? rebalanceEvenSplits(
                                  prev.creator_splits,
                                  prev.commission_mode,
                                  prev.pool_value,
                                  gross
                                )
                              : prev.creator_splits
                          }));
                        }}
                        className="w-4 h-4 accent-[#fe9a00] rounded cursor-pointer"
                      />
                      <span className="text-xs font-black uppercase tracking-wider text-white">
                        Split Commission Evenly Across All {form.creator_splits.length} Creator Slot
                        {form.creator_splits.length === 1 ? '' : 's'}
                      </span>
                    </label>

                    {form.split_evenly && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                          {form.commission_mode === 'percent'
                            ? 'Total Creator Pool % (Max 42.5%):'
                            : `Total Creator Pool $ (Max $${netBreakdownPreview.maxCreatorPoolDollars.toFixed(2)}):`}
                        </span>
                        <input
                          type="number"
                          step="0.25"
                          min={0}
                          max={
                            form.commission_mode === 'percent'
                              ? MAX_CREATOR_POOL_PERCENT
                              : netBreakdownPreview.maxCreatorPoolDollars
                          }
                          value={form.pool_value}
                          onChange={e => {
                            const raw = Number(e.target.value);
                            const gross = Math.max(0.01, Number(form.listed_price_dollars || 2.99));
                            const maxAllowed =
                              form.commission_mode === 'percent'
                                ? MAX_CREATOR_POOL_PERCENT
                                : Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
                            const clamped = Math.max(0, Math.min(maxAllowed, isNaN(raw) ? 0 : raw));
                            setForm(prev => ({
                              ...prev,
                              pool_value: clamped,
                              creator_splits: rebalanceEvenSplits(
                                prev.creator_splits,
                                prev.commission_mode,
                                clamped,
                                gross
                              )
                            }));
                          }}
                          className="w-24 bg-black border border-[#fe9a00] rounded-lg px-2.5 py-1.5 text-xs font-black text-[#fe9a00] text-right"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {form.creator_splits.map((slot, idx) => (
                      <div
                        key={slot.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-black border border-zinc-800 rounded-xl p-2.5"
                      >
                        <div className="sm:col-span-5">
                          <label className="block text-[8px] font-black uppercase tracking-widest text-zinc-500 mb-0.5">
                            Creator #{idx + 1}
                          </label>
                          <select
                            value={slot.creator_name}
                            onChange={e => handleCreatorSlotNameChange(slot.id, e.target.value)}
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white cursor-pointer"
                          >
                            <option value="">-- Select Creator --</option>
                            {creatorOptions.map(c => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[8px] font-black uppercase tracking-widest text-zinc-500 mb-0.5">
                            Share % (Auto-Synced)
                          </label>
                          <input
                            type="number"
                            step="0.25"
                            min={0}
                            max={MAX_CREATOR_POOL_PERCENT}
                            disabled={form.split_evenly}
                            value={slot.percent}
                            onChange={e =>
                              handleCustomSlotValueChange(
                                slot.id,
                                'percent',
                                Number(e.target.value)
                              )
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 disabled:opacity-70 rounded-lg px-2.5 py-2 text-xs font-black text-[#fe9a00]"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[8px] font-black uppercase tracking-widest text-zinc-500 mb-0.5">
                            Payout $ (On Visitor Price)
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            min={0}
                            max={netBreakdownPreview.maxCreatorPoolDollars}
                            disabled={form.split_evenly}
                            value={slot.dollars}
                            onChange={e =>
                              handleCustomSlotValueChange(
                                slot.id,
                                'dollars',
                                Number(e.target.value)
                              )
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 disabled:opacity-70 rounded-lg px-2.5 py-2 text-xs font-black text-emerald-400"
                          />
                        </div>

                        <div className="sm:col-span-1 flex items-center justify-end gap-1 pt-3 sm:pt-4">
                          {!form.split_evenly && form.creator_splits.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleMakePrimaryEarner(slot.id)}
                              title="Give 100% of Creator Pool to this Creator"
                              className="px-2 py-1.5 rounded bg-zinc-900 hover:bg-[#fe9a00] text-[8px] font-black uppercase text-zinc-300 hover:text-black border border-zinc-700 cursor-pointer"
                            >
                              100%
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveCreatorSlot(slot.id)}
                            className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                            title="Remove Creator Slot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* LIVE SPLIT RECONCILIATION BAR */}
              <div className="bg-zinc-950 border border-emerald-500/30 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-[10px] font-bold">
                <div className="flex flex-wrap items-center gap-3 text-zinc-300">
                  <span>
                    Sat AM Gross Share:{' '}
                    <strong className="text-white">
                      {netBreakdownPreview.satAmGrossSharePct.toFixed(1)}%
                    </strong>{' '}
                    (Floor: 50%)
                  </span>
                  <span>•</span>
                  <span>
                    Dev Cut (Locked 7.5%):{' '}
                    <strong className="text-[#fe9a00]">
                      ${netBreakdownPreview.devAlloc.toFixed(2)}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Creators ({netBreakdownPreview.creatorPctOfGross.toFixed(1)}%):{' '}
                    <strong className="text-emerald-400">
                      ${netBreakdownPreview.creatorBounty.toFixed(2)}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Est. Stripe Fee (Company Covers):{' '}
                    <strong className="text-zinc-400">
                      -${netBreakdownPreview.stripeFee.toFixed(2)}
                    </strong>
                  </span>
                </div>

                <div className="text-emerald-400 font-black uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Sat AM Net Cash: $
                  {netBreakdownPreview.netRetainedAfterStripe.toFixed(2)}
                </div>
              </div>
            </div>

            {/* 5. LIMITED-TIME BANNER / FLASH SALE SCHEDULE */}
            <div className="bg-black border-2 border-amber-500/40 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" /> Limited-Time Banner / Flash Sale Schedule
                  </span>
                  <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
                    Set an End Time to display a live ticking countdown and trigger automatic post-timer actions (Monthly &amp; Annual PLUS prices remain active automatically)!
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm(prev => ({
                        ...prev,
                        available_until: toDateTimeLocalInput('2027-01-06T04:59:59Z'),
                        expiry_action: 'revert_price',
                        normal_price_dollars: prev.is_flagship_bundle ? '34.99' : '24.99'
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/40 text-[9px] font-black uppercase cursor-pointer"
                  >
                    ⚡ Ends Jan 5, 11:59p EST
                  </button>
                  {form.available_until && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm(prev => ({
                          ...prev,
                          available_from: '',
                          available_until: '',
                          change_bounty_on_expiry: false
                        }))
                      }
                      className="text-[9px] font-black uppercase text-zinc-400 hover:text-red-400 cursor-pointer"
                    >
                      Clear Timer
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-emerald-400 mb-1">
                    Go Live At (Optional Auto-Start)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.available_from}
                    onChange={e => setForm(prev => ({ ...prev, available_from: e.target.value }))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-[#fe9a00] mb-1">
                    Offer / Banner Ends At (Triggers Live Countdown)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.available_until}
                    onChange={e => setForm(prev => ({ ...prev, available_until: e.target.value }))}
                    className="w-full bg-zinc-900 border border-[#fe9a00]/60 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                  />
                </div>
              </div>

              {form.available_until && (
                <div className="pt-3 border-t border-zinc-800 space-y-4 animate-fade-in">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-white mb-2">
                      When the Countdown Hits 00:00:00, Automatically:
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setForm(prev => ({ ...prev, expiry_action: 'send_to_draft' }))
                        }
                        className={
                          'p-3.5 rounded-xl border text-left transition-all cursor-pointer ' +
                          (form.expiry_action === 'send_to_draft'
                            ? 'bg-red-950/40 border-2 border-[#fe9a00] text-white shadow-[0_0_20px_rgba(254,154,0,0.2)]'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white')
                        }
                      >
                        <div className="text-[11px] font-black uppercase tracking-wider text-[#fe9a00]">
                          ⏳ Enter the Vault (Send Back to Draft)
                        </div>
                        <div className="text-[10px] font-bold text-zinc-300 mt-1 leading-snug">
                          Hides item in Drafts when timer ends until you run a future rerun!
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setForm(prev => ({ ...prev, expiry_action: 'revert_price' }))
                        }
                        className={
                          'p-3.5 rounded-xl border text-left transition-all cursor-pointer ' +
                          (form.expiry_action === 'revert_price'
                            ? 'bg-emerald-950/40 border-2 border-[#fe9a00] text-white shadow-[0_0_20px_rgba(254,154,0,0.2)]'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white')
                        }
                      >
                        <div className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                          ⚡ Flash Sale Ends (Return to Regular Price)
                        </div>
                        <div className="text-[10px] font-bold text-zinc-300 mt-1 leading-snug">
                          Visitor price returns to Regular Price ($
                          {form.normal_price_dollars || '24.99'}) while Monthly &amp; Annual VIP prices stay active!
                        </div>
                      </button>
                    </div>
                  </div>

                  {form.expiry_action === 'revert_price' && (
                    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Boolean(form.change_bounty_on_expiry)}
                          onChange={e =>
                            setForm(prev => ({
                              ...prev,
                              change_bounty_on_expiry: e.target.checked,
                              post_expiry_pool_mode: prev.commission_mode,
                              post_expiry_pool_value:
                                prev.post_expiry_pool_value !== ''
                                  ? prev.post_expiry_pool_value
                                  : prev.pool_value
                            }))
                          }
                          className="accent-[#fe9a00] w-4 h-4 cursor-pointer"
                        />
                        <span className="text-[11px] font-black uppercase tracking-wider text-white">
                          Also Change Creator Bounty / Pool Automatically After Sale Ends
                        </span>
                      </label>

                      {form.change_bounty_on_expiry && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                              Post-Sale Bounty Mode
                            </label>
                            <select
                              value={form.post_expiry_pool_mode}
                              onChange={e =>
                                setForm(prev => ({
                                  ...prev,
                                  post_expiry_pool_mode: e.target.value as 'flat' | 'percent'
                                }))
                              }
                              className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white cursor-pointer"
                            >
                              <option value="flat">Flat Dollar Pool ($)</option>
                              <option value="percent">
                                Percentage of Regular Price (% — Max 42.5%)
                              </option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                              {form.post_expiry_pool_mode === 'percent'
                                ? 'New Post-Sale Creator Pool % (Max 42.5%)'
                                : 'New Post-Sale Creator Pool ($)'}
                            </label>
                            <input
                              type="number"
                              step="0.25"
                              min={0}
                              max={
                                form.post_expiry_pool_mode === 'percent'
                                  ? MAX_CREATOR_POOL_PERCENT
                                  : Number(
                                      (
                                        (Math.max(
                                          0,
                                          Number(
                                            form.normal_price_dollars ||
                                              form.listed_price_dollars ||
                                              0
                                          )
                                        ) *
                                          MAX_CREATOR_POOL_PERCENT) /
                                        100
                                      ).toFixed(2)
                                    )
                              }
                              value={form.post_expiry_pool_value}
                              onChange={e =>
                                setForm(prev => ({
                                  ...prev,
                                  post_expiry_pool_value: e.target.value
                                }))
                              }
                              placeholder="e.g. 20"
                              className="w-full bg-black border border-[#fe9a00] rounded-lg px-3 py-2 text-xs font-black text-[#fe9a00]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* BOTTOM ACTION BAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800">
              {!isEditingBoosterPack ? (
                <button
                  type="button"
                  disabled={savingTemplate}
                  onClick={handleSaveCurrentAsTemplate}
                  className="px-4 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-[#fe9a00] border border-[#fe9a00]/40 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  {savingTemplate ? 'Saving Template...' : 'Save as Template'}
                </button>
              ) : (
                <div />
              )}

              <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="px-5 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-black uppercase tracking-widest text-xs cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProductWithStatus(false)}
                  className="px-6 py-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-black uppercase tracking-widest text-xs flex items-center gap-2 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save as Draft
                </button>

                {form.product_type !== 'avatar_pack' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveProductWithStatus(true)}
                    className="px-7 py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {form.id ? 'Update & Publish' : 'Publish to Store'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AVATAR VAULT PICKER MODAL */}
      {activeAvatarSlotKey && (
        <div
          className="fixed inset-0 z-[8600] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setActiveAvatarSlotKey(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-3xl w-full max-h-[85vh] flex flex-col gap-4 shadow-[0_0_50px_rgba(254,154,0,0.3)]"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-lg font-black italic uppercase tracking-wider text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-[#fe9a00]" /> Select Avatar for{' '}
                  <span className="text-[#fe9a00]">
                    {activeAvatarSlotKey.replace('_', ' #').toUpperCase()}
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveAvatarSlotKey(null)}
                className="p-2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search avatar name..."
                  value={avatarSearchQuery}
                  onChange={e => setAvatarSearchQuery(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setForm(prev => ({ ...prev, [activeAvatarSlotKey]: '' }));
                  setActiveAvatarSlotKey(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-red-950 text-red-400 border border-zinc-800 text-[10px] font-black uppercase tracking-widest cursor-pointer shrink-0"
              >
                Clear Slot
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3.5 overflow-y-auto pr-1 py-1 custom-scrollbar">
              {filteredModalAvatars.map((av: any) => {
                const isSelectedInThisSlot =
                  (form as any)[activeAvatarSlotKey] === av.image_url;
                const isSelectedInAnySlot = [
                  form.avatar_1,
                  form.avatar_2,
                  form.avatar_3,
                  form.avatar_4,
                  form.avatar_5
                ].includes(av.image_url);
                const isFreeStarter = Boolean(av.is_free_starter);
                const isPlus = String(av.tier || '').toLowerCase() === 'premium';

                return (
                  <div
                    key={av.id || av.image_url}
                    onClick={() => {
                      setForm(prev => ({
                        ...prev,
                        [activeAvatarSlotKey]: av.image_url,
                        background_avatar_url: prev.background_avatar_url || av.image_url
                      }));
                      setActiveAvatarSlotKey(null);
                    }}
                    className={`relative rounded-2xl p-3 flex flex-col items-center text-center cursor-pointer border transition-all group ${
                      isSelectedInThisSlot
                        ? 'bg-[#fe9a00]/20 border-[#fe9a00] scale-105'
                        : isSelectedInAnySlot
                        ? 'bg-zinc-900/90 border-emerald-500/60'
                        : 'bg-black border-zinc-800 hover:border-[#fe9a00]'
                    }`}
                  >
                    <img
                      src={av.image_url}
                      alt={av.name}
                      loading="lazy"
                      className="w-16 h-16 rounded-full object-cover border-2 border-zinc-700 group-hover:border-[#fe9a00] mb-1.5"
                    />
                    <span
                      className={`px-1.5 py-0.5 rounded text-[7px] font-black uppercase mb-1 ${
                        isFreeStarter
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : isPlus
                          ? 'bg-purple-500/20 text-purple-300'
                          : 'bg-yellow-400/20 text-yellow-300'
                      }`}
                    >
                      {isFreeStarter ? 'Free Starter' : isPlus ? 'PLUS Perk' : 'Exclusive'}
                    </span>
                    <span className="text-[10px] font-bold text-white leading-tight line-clamp-2">
                      {av.name || 'Avatar'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SIGNATURE STAMP STUDIO MODAL */}
      {editingStampSkin && (
        <div
          className="fixed inset-0 z-[8500] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onPointerUp={() => setDraggingStampId(null)}
        >
          <div
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-4xl w-full space-y-5 shadow-[0_0_50px_rgba(254,154,0,0.3)] max-h-[92vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-lg font-black italic uppercase tracking-wider text-white flex items-center gap-2">
                  <PenTool className="w-5 h-5 text-[#fe9a00]" /> Stamp &amp; Resize Signatures —{' '}
                  <span className="text-[#fe9a00]">{editingStampSkin.name}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingStampSkin(null)}
                className="p-2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 space-y-2">
                <div
                  ref={cardPreviewRef}
                  onPointerMove={handlePointerMoveOnCard}
                  onPointerUp={() => setDraggingStampId(null)}
                  className="relative w-full aspect-[1.58] rounded-2xl overflow-hidden border-2 border-zinc-700 bg-zinc-900 select-none shadow-2xl"
                  style={{ containerType: 'inline-size', touchAction: 'none' }}
                >
                  <img
                    src={editingStampSkin.image_url}
                    alt={editingStampSkin.name}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />

                  {activeStamps.map(stamp => {
                    const isSelected = stamp.id === selectedStampId;
                    const bgClass =
                      stamp.color_mode === 'white'
                        ? 'bg-white'
                        : stamp.color_mode === 'black'
                        ? 'bg-black'
                        : 'bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500';

                    return (
                      <div
                        key={stamp.id}
                        onPointerDown={e => {
                          e.stopPropagation();
                          setSelectedStampId(stamp.id);
                          setDraggingStampId(stamp.id);
                        }}
                        style={{
                          left: `${stamp.x}%`,
                          top: `${stamp.y}%`,
                          width: `${stamp.scale}cqi`,
                          aspectRatio: '2.2 / 1',
                          transform: 'translate(-50%, -50%)'
                        }}
                        className={`absolute z-30 cursor-grab active:cursor-grabbing flex items-center justify-center rounded-lg ${
                          isSelected
                            ? 'ring-2 ring-[#fe9a00] bg-black/35'
                            : 'hover:ring-1 hover:ring-white/60'
                        }`}
                      >
                        <div
                          className={`w-full h-full ${bgClass} drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]`}
                          style={{
                            WebkitMaskImage: `url('${stamp.signature_url}')`,
                            WebkitMaskSize: 'contain',
                            WebkitMaskRepeat: 'no-repeat',
                            WebkitMaskPosition: 'center',
                            maskImage: `url('${stamp.signature_url}')`,
                            maskSize: 'contain',
                            maskRepeat: 'no-repeat',
                            maskPosition: 'center'
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-[#fe9a00]" /> Drag any signature directly on the card preview above!
                </p>
              </div>

              <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-4">
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-[#fe9a00] mb-1.5">
                    Add Creator Signature
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedSigToAdd}
                      onChange={e => setSelectedSigToAdd(e.target.value)}
                      className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      <option value="">-- Choose Signature --</option>
                      {Object.keys(signatureMap)
                        .sort((a, b) => a.localeCompare(b))
                        .map(cName => (
                          <option key={cName} value={cName}>
                            {cName}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddSignatureStamp}
                      className="px-3 py-2 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-xl cursor-pointer shrink-0"
                    >
                      + Drop
                    </button>
                  </div>
                </div>

                {selectedStampObj && (
                  <div className="space-y-3 pt-3 border-t border-zinc-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase text-white">
                        {selectedStampObj.creator_name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStamps(prev => prev.filter(s => s.id !== selectedStampObj.id));
                          setSelectedStampId(null);
                        }}
                        className="text-[9px] font-black uppercase text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-[9px] font-black uppercase text-zinc-400 mb-1">
                        <span>Size</span>
                        <span className="text-[#fe9a00]">{selectedStampObj.scale}%</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={55}
                        value={selectedStampObj.scale}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setActiveStamps(prev =>
                            prev.map(st =>
                              st.id === selectedStampObj.id ? { ...st, scale: val } : st
                            )
                          );
                        }}
                        className="w-full accent-[#fe9a00]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'gold', label: 'Gold Foil' },
                        { id: 'white', label: 'White Ink' },
                        { id: 'black', label: 'Black Ink' }
                      ].map(mode => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setActiveStamps(prev =>
                              prev.map(st =>
                                st.id === selectedStampObj.id
                                  ? { ...st, color_mode: mode.id as any }
                                  : st
                              )
                            );
                          }}
                          className={`py-1.5 rounded-lg text-[9px] font-black uppercase border cursor-pointer ${
                            selectedStampObj.color_mode === mode.id
                              ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                              : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSaveStampsToSkin}
                  className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Signatures on Card
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

## File: src/AmCommandCenter/LeaderboardPrizeManager.tsx
```typescript
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Crown,
  XCircle,
  Eye,
  Check,
  Loader2,
  Trash2,
  Zap,
  Gift,
  Trophy,
  Plus,
  Upload,
  Flame,
  Clock
} from 'lucide-react';
import { supabase } from '../supabase';
import { invalidateHomeHeroCache } from '../MainViews/HomePage';
import {
  GraphicAssetLibraryPicker,
  saveGraphicAssetRecord
} from '../Components/GraphicAssetLibraryPicker';
import {
  DEFAULT_LEADERBOARD_PRIZES_CONFIG,
  SAT_AM_SHOP_LOGO_URL,
  GOLD_HYPE_ICON_URL,
  normalizeFivePrizeTiers,
  normalizeGrandPrizeItems,
  type GrandPrizeStackItem,
  type LeaderboardPrizesConfig,
  type LeaderboardPrizeTierConfig
} from '../MainViews/Leaderboard';
import {
  WinnerFulfillmentStudio,
  UPCOMING_SCHEDULE_MONTHS,
  getMonthWindowFromKey
} from './WinnerFulfillmentStudio';

const DEFAULT_SHOPIFY_DOMAIN = 'shopsaturdayam.com';
const DEFAULT_MERCH_STORE_URL = 'https://shopsaturdayam.com';
const HYPE_BOX_ICON_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const getActiveCalendarMonthKey = (): string => {
  const now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
};

interface ShopifyMerchOption {
  optionKey: string;
  title: string;
  priceLabel: string;
  imageUrl: string;
  productUrl: string;
}

interface QuickPhysItemDraft {
  id: string;
  qty: number;
  title: string;
  imageUrl: string;
  linkedKey: string;
  productUrl?: string;
}

const parsePhysDraftsFromTier = (
  tier: LeaderboardPrizeTierConfig | undefined,
  fallback: QuickPhysItemDraft[]
): QuickPhysItemDraft[] => {
  const items = Array.isArray(tier?.prizeItems) ? tier!.prizeItems! : [];
  const phys = items.filter(
    it =>
      it.itemType === 'physical' ||
      Boolean(it.shippingNote) ||
      String(it.linkedStoreProductId || '').startsWith('shopify_')
  );
  if (phys.length === 0) return fallback;

  return phys.map((it, idx) => {
    const raw = String(it.title || '').trim();
    const m = raw.match(/^(\d+)x\s+(.+)$/i);
    const qty = m ? Math.max(1, Number(m[1]) || 1) : 1;
    const cleanTitle = m ? m[2].trim() : raw;
    return {
      id: it.id || `phys-${idx}-${Date.now()}`,
      qty,
      title: cleanTitle,
      imageUrl: it.imageUrl || SAT_AM_SHOP_LOGO_URL,
      linkedKey: it.linkedStoreProductId || '',
      productUrl: it.productUrl || ''
    };
  });
};

export const LeaderboardPrizeManager = ({ setIsDirty }: any) => {
  const [config, setConfig] = useState<LeaderboardPrizesConfig>(() => {
    try {
      const cached = localStorage.getItem('am_leaderboard_prizes_config');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.tiers)) {
          const normGrand = normalizeGrandPrizeItems(parsed.grandPrizeItems);
          return {
            ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
            ...parsed,
            grandPrizeItems: normGrand,
            tiers: normalizeFivePrizeTiers(parsed.tiers, normGrand),
            scheduledMonths: parsed.scheduledMonths || {},
            pastWinnersHistory: Array.isArray(parsed.pastWinnersHistory)
              ? parsed.pastWinnersHistory
              : []
          };
        }
      }
    } catch {}
    return DEFAULT_LEADERBOARD_PRIZES_CONFIG;
  });

  const [shopifyMerchOpts, setShopifyMerchOpts] = useState<ShopifyMerchOption[]>([]);
  const [boosterPacks, setBoosterPacks] = useState<any[]>([]);
  const [uploadingRowId, setUploadingRowId] = useState<string | null>(null);

  const [selectedScheduleKey, setSelectedScheduleKey] = useState<string>(() => {
    const curKey = getActiveCalendarMonthKey();
    const past = Array.isArray(config?.pastWinnersHistory) ? config.pastWinnersHistory : [];
    if (past.some(h => h.monthKey === curKey)) {
      const now = new Date();
      const nxt = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      return nxt.getFullYear() + '-' + String(nxt.getMonth() + 1).padStart(2, '0');
    }
    return curKey;
  });

  const [cookingHoldMode, setCookingHoldMode] = useState<boolean>(false);
  const [schemePackId, setSchemePackId] = useState<string>('');
  const [scheme12Code, setScheme12Code] = useState<string>('NOV26manga20');
  const [scheme12Label, setScheme12Label] = useState<string>('20% OFF SHOP CODE');
  const [scheme3Code, setScheme3Code] = useState<string>('NOV26hype10');
  const [scheme3Label, setScheme3Label] = useState<string>('10% OFF SHOP CODE');

  const [rank1PhysDrafts, setRank1PhysDrafts] = useState<QuickPhysItemDraft[]>([
    {
      id: 'r1-p1',
      qty: 3,
      title: 'Blown Up Punches Toys',
      imageUrl: SAT_AM_SHOP_LOGO_URL,
      linkedKey: ''
    },
    {
      id: 'r1-p2',
      qty: 1,
      title: 'Saturday AM Coloring Book',
      imageUrl: SAT_AM_SHOP_LOGO_URL,
      linkedKey: ''
    }
  ]);

  const [rank2PhysDrafts, setRank2PhysDrafts] = useState<QuickPhysItemDraft[]>([
    {
      id: 'r2-p1',
      qty: 1,
      title: 'Saturday AM Coloring Book',
      imageUrl: SAT_AM_SHOP_LOGO_URL,
      linkedKey: ''
    }
  ]);

  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [previewAllPrizesModal, setPreviewAllPrizesModal] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchCatalogAndSettings = useCallback(async () => {
    const [{ data: settingsData }, { data: boosterPacksRes }] = await Promise.all([
      supabase
        .from('app_settings')
        .select('leaderboard_prizes_config, shopify_domain')
        .eq('id', 1)
        .maybeSingle(),
      supabase.from('trading_card_packs').select('*').order('created_at', { ascending: false })
    ]);

    const activePacks = (boosterPacksRes || []).filter((p: any) => p.is_active !== false);
    setBoosterPacks(activePacks);
    if (activePacks[0]?.id) {
      setSchemePackId(prev => prev || String(activePacks[0].id));
    }

    if (settingsData?.leaderboard_prizes_config) {
      const raw = settingsData.leaderboard_prizes_config;
      const normGrand = normalizeGrandPrizeItems(raw.grandPrizeItems);
      const loadedCfg: LeaderboardPrizesConfig = {
        ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
        ...raw,
        grandPrizeItems: normGrand,
        tiers: normalizeFivePrizeTiers(raw.tiers, normGrand),
        scheduledMonths: raw.scheduledMonths || {},
        pastWinnersHistory: Array.isArray(raw.pastWinnersHistory) ? raw.pastWinnersHistory : []
      };
      setConfig(loadedCfg);
    }

    const rawDomain = settingsData?.shopify_domain || DEFAULT_SHOPIFY_DOMAIN;
    const cleanDomain = String(rawDomain)
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '');

    try {
      const shopRes = await fetch(`https://${cleanDomain}/products.json?limit=250`);
      if (shopRes.ok) {
        const shopJson = await shopRes.json();
        const prods = Array.isArray(shopJson?.products) ? shopJson.products : [];
        const mapped: ShopifyMerchOption[] = prods.map((sp: any) => ({
          optionKey: `shopify_${sp.id}`,
          title: sp.title || 'Saturday AM Merch',
          priceLabel: sp.variants?.[0]?.price ? `$${sp.variants[0].price}` : '',
          imageUrl: sp.images?.[0]?.src || SAT_AM_SHOP_LOGO_URL,
          productUrl: `https://${cleanDomain}/products/${sp.handle}`
        }));
        setShopifyMerchOpts(mapped);

        const findMerch = (kw: string) =>
          mapped.find(m => m.title.toLowerCase().includes(kw));
        const punches = findMerch('punch') || findMerch('blown');
        const coloring = findMerch('coloring');

        if (punches || coloring) {
          setRank1PhysDrafts(prev =>
            prev.map(d => {
              if (
                d.imageUrl === SAT_AM_SHOP_LOGO_URL &&
                d.title.toLowerCase().includes('punch') &&
                punches
              ) {
                return {
                  ...d,
                  title: punches.title,
                  imageUrl: punches.imageUrl,
                  linkedKey: punches.optionKey,
                  productUrl: punches.productUrl
                };
              }
              if (
                d.imageUrl === SAT_AM_SHOP_LOGO_URL &&
                d.title.toLowerCase().includes('coloring') &&
                coloring
              ) {
                return {
                  ...d,
                  title: coloring.title,
                  imageUrl: coloring.imageUrl,
                  linkedKey: coloring.optionKey,
                  productUrl: coloring.productUrl
                };
              }
              return d;
            })
          );
          if (coloring) {
            setRank2PhysDrafts(prev =>
              prev.map(d =>
                d.imageUrl === SAT_AM_SHOP_LOGO_URL && d.title.toLowerCase().includes('coloring')
                  ? {
                      ...d,
                      title: coloring.title,
                      imageUrl: coloring.imageUrl,
                      linkedKey: coloring.optionKey,
                      productUrl: coloring.productUrl
                    }
                  : d
              )
            );
          }
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchCatalogAndSettings();
  }, [fetchCatalogAndSettings]);

  // Sync form inputs whenever the admin switches the target Contest Month dropdown
  useEffect(() => {
    const slice: any =
      selectedScheduleKey !== 'default'
        ? config.scheduledMonths?.[selectedScheduleKey]
        : config;
    if (!slice) return;

    setCookingHoldMode(Boolean(slice.cookingPrizesMode));
    const tiers = normalizeFivePrizeTiers(slice.tiers, slice.grandPrizeItems);
    const t1 = tiers.find(t => t.place === 1);
    const t2 = tiers.find(t => t.place === 2);
    const t3 = tiers.find(t => t.place === 3);

    if (t1?.storeDiscountCode) setScheme12Code(t1.storeDiscountCode);
    if (t1?.storeDiscountLabel) setScheme12Label(t1.storeDiscountLabel);
    if (t3?.storeDiscountCode) setScheme3Code(t3.storeDiscountCode);
    if (t3?.storeDiscountLabel) setScheme3Label(t3.storeDiscountLabel);

    const existingPackRow = (t1?.prizeItems || []).find(it =>
      String(it.linkedStoreProductId || '').startsWith('booster_pack_')
    );
    if (existingPackRow?.linkedStoreProductId) {
      setSchemePackId(existingPackRow.linkedStoreProductId.replace('booster_pack_', ''));
    }

    if (Array.isArray(t1?.prizeItems) && t1!.prizeItems!.length > 0) {
      setRank1PhysDrafts(prev => parsePhysDraftsFromTier(t1, prev));
    }
    if (Array.isArray(t2?.prizeItems) && t2!.prizeItems!.length > 0) {
      setRank2PhysDrafts(prev => parsePhysDraftsFromTier(t2, prev));
    }
  }, [selectedScheduleKey, config]);

  // Upload custom physical prize photo directly to Supabase `assets` bucket & save to Graphic Asset Library
  const handleUploadCustomPhysImage = async (
    file: File,
    row: QuickPhysItemDraft,
    setDrafts: React.Dispatch<React.SetStateAction<QuickPhysItemDraft[]>>
  ) => {
    if (!file) return;
    setUploadingRowId(row.id);
    try {
      const cleanExt = (file.name.split('.').pop() || 'png')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      const safeSlug = (row.title || 'physical_prize')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .slice(0, 32);
      const storagePath = `leaderboard-prizes/${safeSlug}_${Date.now()}.${cleanExt || 'png'}`;

      const { error: upErr } = await supabase.storage.from('assets').upload(storagePath, file, {
        upsert: true,
        contentType: file.type || 'image/png',
        cacheControl: '3600'
      });
      if (upErr) throw upErr;

      const publicUrl =
        supabase.storage.from('assets').getPublicUrl(storagePath).data?.publicUrl || '';
      if (!publicUrl) throw new Error('Could not resolve public URL for uploaded photo.');

      setDrafts(prev =>
        prev.map(r =>
          r.id === row.id ? { ...r, imageUrl: publicUrl, linkedKey: '' } : r
        )
      );

      saveGraphicAssetRecord({
        title: row.title?.trim() || file.name.replace(/\.[^.]+$/, ''),
        category: 'prize_image',
        image_url: publicUrl
      }).catch(() => {});

      if (setIsDirty) setIsDirty(true);
    } catch (err: any) {
      alert('Photo upload failed: ' + (err?.message || 'Please try again.'));
    } finally {
      setUploadingRowId(null);
    }
  };

  // LIVE DRAFT TIERS (Powers BOTH the Real-Time Leaderboard Header Preview & the Popup Preview Modal!)
  const livePreviewTiers = useMemo<LeaderboardPrizeTierConfig[]>(() => {
    const chosenPack =
      boosterPacks.find(p => String(p.id) === String(schemePackId)) || boosterPacks[0] || null;
    const chosenPackId = chosenPack?.id ? String(chosenPack.id) : null;
    const chosenPackWrapper = chosenPack?.wrapper_image_url
      ? String(chosenPack.wrapper_image_url).split('#')[0]
      : HYPE_BOX_ICON_URL;

    const buildPhysItems = (
      drafts: QuickPhysItemDraft[],
      prefix: string
    ): GrandPrizeStackItem[] =>
      drafts
        .filter(d => d.title.trim() !== '')
        .map((d, idx) => {
          const clean = d.title.trim().replace(/^\d+x\s+/i, '');
          const displayTitle = `${d.qty}x ${clean}`;
          return {
            id: `${prefix}-phys-${idx + 1}`,
            tag: d.qty > 1 ? `${d.qty}X PHYSICAL` : 'PHYSICAL MERCH',
            title: displayTitle,
            description: `${displayTitle} (Winner covers shipping).`,
            imageUrl: d.imageUrl || SAT_AM_SHOP_LOGO_URL,
            linkedStoreProductId: d.linkedKey || '',
            itemType: 'physical',
            shippingNote: true,
            productUrl: d.productUrl || '',
            showShopLogo: true,
            shopLogoCorner: 'top-right'
          };
        });

    const makePackItem = (prefix: string): GrandPrizeStackItem[] =>
      chosenPackId
        ? [
            {
              id: `${prefix}-pack`,
              tag: '1X BOOSTER PACK',
              title: `1x ${chosenPack?.title || '4-Card Booster Pack'}`,
              imageUrl: chosenPackWrapper,
              linkedStoreProductId: `booster_pack_${chosenPackId}`,
              itemType: 'digital',
              shippingNote: false,
              showShopLogo: false
            }
          ]
        : [];

    const makeUltraBoxItem = (prefix: string): GrandPrizeStackItem => ({
      id: `${prefix}-hypebox`,
      tag: '100% ULTRA RARE BOX',
      title: 'Hype Box (Guaranteed Ultra Rare Card)',
      imageUrl: HYPE_BOX_ICON_URL,
      linkedStoreProductId: 'hype_box_preview_12',
      itemType: 'digital',
      shippingNote: false,
      showShopLogo: false
    });

    const makeRandomBoxItem = (prefix: string): GrandPrizeStackItem => ({
      id: `${prefix}-hypebox`,
      tag: 'CONTEST HYPE BOX',
      title: 'Hype Box (Random Vault Item)',
      imageUrl: HYPE_BOX_ICON_URL,
      linkedStoreProductId: 'hype_box_preview_random',
      itemType: 'digital',
      shippingNote: false,
      showShopLogo: false
    });

    const buildPreviewTier = (
      place: 1 | 2 | 3 | 4 | 5,
      rankLabel: string,
      items: GrandPrizeStackItem[],
      discountLabel: string,
      discountCode: string
    ): LeaderboardPrizeTierConfig => {
      const perks = [
        ...items.map(it =>
          it.shippingNote ? `${it.title} (Winner covers shipping)` : it.title
        ),
        ...(discountLabel ? [discountLabel] : [])
      ];
      return {
        place,
        rankLabel,
        title: items.map(it => it.title).join(' + '),
        storeDiscountLabel: discountLabel,
        storeDiscountCode: discountCode,
        goldHypesBonus: 0,
        description: perks.join(' • '),
        perks,
        imageUrl: items[0]?.imageUrl || HYPE_BOX_ICON_URL,
        linkedStoreProductId: items[0]?.linkedStoreProductId || '',
        prizeItems: items
      };
    };

    const label12 = scheme12Label.trim() || '20% OFF SHOP CODE';
    const label3 = scheme3Label.trim() || '10% OFF SHOP CODE';

    return [
      buildPreviewTier(
        1,
        '#1 SUPER FAN',
        [...buildPhysItems(rank1PhysDrafts, 'p1'), ...makePackItem('p1'), makeUltraBoxItem('p1')],
        label12,
        scheme12Code.trim()
      ),
      buildPreviewTier(
        2,
        '#2 SUPER FAN',
        [...buildPhysItems(rank2PhysDrafts, 'p2'), ...makePackItem('p2'), makeUltraBoxItem('p2')],
        label12,
        scheme12Code.trim()
      ),
      buildPreviewTier(
        3,
        '#3 SUPER FAN',
        [makeRandomBoxItem('p3')],
        label3,
        scheme3Code.trim()
      ),
      buildPreviewTier(4, '#4 SUPER FAN', [makeRandomBoxItem('p4')], '', ''),
      buildPreviewTier(5, '#5 SUPER FAN', [makeRandomBoxItem('p5')], '', '')
    ];
  }, [
    boosterPacks,
    schemePackId,
    rank1PhysDrafts,
    rank2PhysDrafts,
    scheme12Label,
    scheme12Code,
    scheme3Label,
    scheme3Code
  ]);

  const activeSlice = useMemo(() => {
    const existingMonth =
      selectedScheduleKey !== 'default' ? config.scheduledMonths?.[selectedScheduleKey] : null;
    const src: any = existingMonth || config;
    const normGrand = normalizeGrandPrizeItems(src.grandPrizeItems || config.grandPrizeItems);
    const normTiers = normalizeFivePrizeTiers(src.tiers || config.tiers, normGrand);
    return {
      cookingPrizesMode: Boolean(src.cookingPrizesMode),
      contestTheme: 'Monthly Fandom Prize Pool',
      seasonTitle:
        selectedScheduleKey === 'default'
          ? 'Top 5 Super Fan Drop'
          : `${getMonthWindowFromKey(selectedScheduleKey).monthLabel} Super Fan Contest`,
      seasonSubtitle: config.seasonSubtitle,
      heroBannerUrl: '',
      grandPrizeItems: normTiers[0]?.prizeItems || normGrand,
      tiers: normTiers
    };
  }, [config, selectedScheduleKey]);

  const previewMonthLabel = useMemo(() => {
    if (selectedScheduleKey === 'default') {
      return getMonthWindowFromKey(getActiveCalendarMonthKey()).monthLabel;
    }
    return getMonthWindowFromKey(selectedScheduleKey).monthLabel;
  }, [selectedScheduleKey]);

  const handlePublishMonthlyContest = async () => {
    setIsPublishing(true);
    setSaveMessage(null);
    try {
      const chosenPack =
        boosterPacks.find(p => String(p.id) === String(schemePackId)) || boosterPacks[0] || null;
      const chosenPackId = chosenPack?.id ? String(chosenPack.id) : null;
      const chosenPackWrapper = chosenPack?.wrapper_image_url
        ? String(chosenPack.wrapper_image_url).split('#')[0]
        : HYPE_BOX_ICON_URL;

      const { data: existingBoxes } = await supabase
        .from('collectable_hype_boxes')
        .select('*')
        .order('created_at', { ascending: false });
      const boxList = Array.isArray(existingBoxes) ? existingBoxes : [];

      const upsertContestBox = async (
        matchPrefix: string,
        payload: Record<string, any>
      ): Promise<string> => {
        const found = boxList.find(b =>
          String(b.title || '').toLowerCase().startsWith(matchPrefix.toLowerCase())
        );
        if (found?.id) {
          const { error } = await supabase
            .from('collectable_hype_boxes')
            .update(payload)
            .eq('id', found.id);
          if (error) throw error;
          return String(found.id);
        }
        const { data: ins, error } = await supabase
          .from('collectable_hype_boxes')
          .insert([payload])
          .select('id')
          .single();
        if (error) throw error;
        return String(ins.id);
      };

      const code12 = scheme12Code.trim();
      const label12 = scheme12Label.trim() || '20% OFF SHOP CODE';
      const code3 = scheme3Code.trim();
      const label3 = scheme3Label.trim() || '10% OFF SHOP CODE';

      const box12Id = await upsertContestBox('🏆 Champion Ultra Rare Hype Box', {
        title: '🏆 Champion Ultra Rare Hype Box (1st & 2nd Place)',
        subtitle: chosenPackId
          ? `1x ${chosenPack.title} + Guaranteed Ultra Rare 3D Card + ${label12}`
          : `Guaranteed Ultra Rare 3D Card + ${label12}`,
        sender_message:
          'Congrats Champion! Unseal your Golden Contest Hype Box to claim your Store Discount Voucher, rip your Guaranteed Ultra Rare 3D Card, and rip your 4-Card Booster Pack!',
        box_skin: 'contest',
        fixed_booster_pack_id: chosenPackId,
        fixed_discount_code: code12 || null,
        fixed_discount_label: label12,
        fixed_bundle_items: {
          booster_pack_ids: chosenPackId ? [chosenPackId] : [],
          trading_card_ids: [],
          skin_urls: [],
          avatar_urls: [],
          book_ids: [],
          discount_shop_url: DEFAULT_MERCH_STORE_URL
        },
        random_rolls_count: 1,
        pool_include_cards: true,
        pool_include_avatars: false,
        pool_include_skins: false,
        pool_include_hypes: false,
        pool_include_books: false,
        pool_weight_cards: 100,
        pool_weight_avatars: 0,
        pool_weight_skins: 0,
        pool_weight_hypes: 0,
        odds_common: 0,
        odds_rare: 0,
        odds_ultra_rare: 100,
        is_active: true,
        in_store: false,
        price_dollars: 0
      });

      const box3Id = await upsertContestBox('🏆 3rd Place Super Fan Hype Box', {
        title: '🏆 3rd Place Super Fan Hype Box',
        subtitle: `1x Random Vault Item (Normal Odds) + ${label3}`,
        sender_message:
          'Congrats on placing #3 on the Monthly Leaderboard! Unseal your Golden Contest Hype Box for a Random Vault Item and your Store Discount Voucher!',
        box_skin: 'contest',
        fixed_booster_pack_id: null,
        fixed_discount_code: code3 || null,
        fixed_discount_label: label3,
        fixed_bundle_items: {
          booster_pack_ids: [],
          trading_card_ids: [],
          skin_urls: [],
          avatar_urls: [],
          book_ids: [],
          discount_shop_url: DEFAULT_MERCH_STORE_URL
        },
        random_rolls_count: 1,
        pool_include_cards: true,
        pool_include_avatars: true,
        pool_include_skins: true,
        pool_include_hypes: true,
        pool_include_books: false,
        pool_weight_cards: 50,
        pool_weight_avatars: 25,
        pool_weight_skins: 10,
        pool_weight_hypes: 15,
        pool_hypes_min: 5,
        pool_hypes_max: 15,
        odds_common: 70,
        odds_rare: 25,
        odds_ultra_rare: 5,
        is_active: true,
        in_store: false,
        price_dollars: 0
      });

      const box45Id = await upsertContestBox('🏆 4th & 5th Place Super Fan Hype Box', {
        title: '🏆 4th & 5th Place Super Fan Hype Box',
        subtitle: '1x Random Vault Item (Normal Odds)',
        sender_message:
          'Congrats on finishing in the Top 5 on the Monthly Leaderboard! Unseal your Golden Contest Hype Box to reveal your Random Vault Item!',
        box_skin: 'contest',
        fixed_booster_pack_id: null,
        fixed_discount_code: null,
        fixed_bundle_items: {
          booster_pack_ids: [],
          trading_card_ids: [],
          skin_urls: [],
          avatar_urls: [],
          book_ids: [],
          discount_shop_url: DEFAULT_MERCH_STORE_URL
        },
        random_rolls_count: 1,
        pool_include_cards: true,
        pool_include_avatars: true,
        pool_include_skins: true,
        pool_include_hypes: true,
        pool_include_books: false,
        pool_weight_cards: 50,
        pool_weight_avatars: 25,
        pool_weight_skins: 10,
        pool_weight_hypes: 15,
        pool_hypes_min: 5,
        pool_hypes_max: 15,
        odds_common: 70,
        odds_rare: 25,
        odds_ultra_rare: 5,
        is_active: true,
        in_store: false,
        price_dollars: 0
      });

      const buildPhysItems = (
        drafts: QuickPhysItemDraft[],
        prefix: string
      ): GrandPrizeStackItem[] =>
        drafts
          .filter(d => d.title.trim() !== '')
          .map((d, idx) => {
            const clean = d.title.trim().replace(/^\d+x\s+/i, '');
            const displayTitle = `${d.qty}x ${clean}`;
            return {
              id: `${prefix}-phys-${idx + 1}`,
              tag: d.qty > 1 ? `${d.qty}X PHYSICAL` : 'PHYSICAL MERCH',
              title: displayTitle,
              description: `${displayTitle} (Winner covers shipping).`,
              imageUrl: d.imageUrl || SAT_AM_SHOP_LOGO_URL,
              linkedStoreProductId: d.linkedKey || '',
              itemType: 'physical',
              shippingNote: true,
              productUrl: d.productUrl || '',
              showShopLogo: true,
              shopLogoCorner: 'top-right'
            };
          });

      const makePackItem = (prefix: string): GrandPrizeStackItem[] =>
        chosenPackId
          ? [
              {
                id: `${prefix}-pack`,
                tag: '1X BOOSTER PACK',
                title: `1x ${chosenPack?.title || '4-Card Booster Pack'}`,
                imageUrl: chosenPackWrapper,
                linkedStoreProductId: `booster_pack_${chosenPackId}`,
                itemType: 'digital',
                shippingNote: false,
                showShopLogo: false
              }
            ]
          : [];

      const makeUltraBoxItem = (prefix: string): GrandPrizeStackItem => ({
        id: `${prefix}-hypebox`,
        tag: '100% ULTRA RARE BOX',
        title: 'Hype Box (Guaranteed Ultra Rare Card)',
        imageUrl: HYPE_BOX_ICON_URL,
        linkedStoreProductId: `hype_box_${box12Id}`,
        itemType: 'digital',
        shippingNote: false,
        showShopLogo: false
      });

      const buildTier = (
        place: 1 | 2 | 3 | 4 | 5,
        rankLabel: string,
        items: GrandPrizeStackItem[],
        discountLabel: string,
        discountCode: string
      ): LeaderboardPrizeTierConfig => {
        const perks = [
          ...items.map(it =>
            it.shippingNote ? `${it.title} (Winner covers shipping)` : it.title
          ),
          ...(discountLabel ? [discountLabel] : [])
        ];
        return {
          place,
          rankLabel,
          title: items.map(it => it.title).join(' + '),
          storeDiscountLabel: discountLabel,
          storeDiscountCode: discountCode,
          goldHypesBonus: 0,
          description: perks.join(' • '),
          perks,
          imageUrl: items[0]?.imageUrl || HYPE_BOX_ICON_URL,
          linkedStoreProductId: items[0]?.linkedStoreProductId || '',
          prizeItems: items
        };
      };

      const t1Items = [
        ...buildPhysItems(rank1PhysDrafts, 't1'),
        ...makePackItem('t1'),
        makeUltraBoxItem('t1')
      ];
      const t2Items = [
        ...buildPhysItems(rank2PhysDrafts, 't2'),
        ...makePackItem('t2'),
        makeUltraBoxItem('t2')
      ];
      const t3Items: GrandPrizeStackItem[] = [
        {
          id: 't3-hypebox',
          tag: 'CONTEST HYPE BOX',
          title: 'Hype Box (Random Vault Item)',
          imageUrl: HYPE_BOX_ICON_URL,
          linkedStoreProductId: `hype_box_${box3Id}`,
          itemType: 'digital'
        }
      ];
      const t45Item = (p: 4 | 5): GrandPrizeStackItem[] => [
        {
          id: `t${p}-hypebox`,
          tag: 'CONTEST HYPE BOX',
          title: 'Hype Box (Random Vault Item)',
          imageUrl: HYPE_BOX_ICON_URL,
          linkedStoreProductId: `hype_box_${box45Id}`,
          itemType: 'digital'
        }
      ];

      const builtTiers: LeaderboardPrizeTierConfig[] = [
        buildTier(1, '#1 SUPER FAN', t1Items, label12, code12),
        buildTier(2, '#2 SUPER FAN', t2Items, label12, code12),
        buildTier(3, '#3 SUPER FAN', t3Items, label3, code3),
        buildTier(4, '#4 SUPER FAN', t45Item(4), '', ''),
        buildTier(5, '#5 SUPER FAN', t45Item(5), '', '')
      ];

      const nowIso = new Date().toISOString();
      const liveMonthKey = getActiveCalendarMonthKey();
      const slicePayload = {
        cookingPrizesMode: cookingHoldMode,
        contestTheme: 'Monthly Fandom Prize Pool',
        seasonTitle:
          selectedScheduleKey === 'default'
            ? 'Top 5 Super Fan Contest'
            : `${getMonthWindowFromKey(selectedScheduleKey).monthLabel} Super Fan Contest`,
        seasonSubtitle:
          'No purchase necessary! Complete chapters, login daily, comment, and drop Hypes to finish in the Top 5 Super Fans!',
        heroBannerUrl: '',
        grandPrizeItems: t1Items,
        tiers: builtTiers,
        status: 'published' as const,
        publishAt: null,
        publishedAt: nowIso,
        draftSlice: null
      };

      let nextCfg: LeaderboardPrizesConfig;
      if (selectedScheduleKey === 'default' || selectedScheduleKey === liveMonthKey) {
        const cleanedMonths = { ...(config.scheduledMonths || {}) };
        cleanedMonths[liveMonthKey] = slicePayload;
        nextCfg = {
          ...config,
          ...slicePayload,
          scheduledMonths: cleanedMonths,
          draftSlice: null,
          scheduledRelease: null
        };
        await supabase.from('hero_slides').delete().like('link_type', 'leaderboard::%');
        invalidateHomeHeroCache();
      } else {
        nextCfg = {
          ...config,
          scheduledMonths: {
            ...(config.scheduledMonths || {}),
            [selectedScheduleKey]: slicePayload
          }
        };
      }

      setConfig(nextCfg);
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextCfg));
      await supabase.from('app_settings').upsert({
        id: 1,
        leaderboard_prizes_config: nextCfg
      });

      window.dispatchEvent(new Event('vaultUpdated'));
      if (setIsDirty) setIsDirty(false);
      setSaveMessage(
        cookingHoldMode
          ? '🔥 Saved! Leaderboard is set to "Cooking This Month’s Prizes" hold mode.'
          : '🚀 Published Live! All 3 Contest Hype Boxes synced & Ranks #1–#5 are live on the Leaderboard!'
      );
      setTimeout(() => setSaveMessage(null), 5000);
    } catch (err: any) {
      alert('Error saving contest: ' + (err?.message || 'Please try again.'));
    } finally {
      setIsPublishing(false);
    }
  };

  const renderPhysDraftList = (
    label: string,
    drafts: QuickPhysItemDraft[],
    setDrafts: React.Dispatch<React.SetStateAction<QuickPhysItemDraft[]>>
  ) => (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-yellow-300">
          {label}
        </span>
        <button
          type="button"
          onClick={() =>
            setDrafts(prev => [
              ...prev,
              {
                id: 'phys-' + Date.now() + '-' + Math.floor(Math.random() * 999),
                qty: 1,
                title: '',
                imageUrl: SAT_AM_SHOP_LOGO_URL,
                linkedKey: ''
              }
            ])
          }
          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-zinc-700 text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Physical Item
        </button>
      </div>

      {drafts.length === 0 ? (
        <p className="text-[10px] font-bold text-zinc-500 italic">
          No physical items added for this rank (Digital Hype Box only).
        </p>
      ) : (
        drafts.map((row, idx) => {
          const isUploadingThis = uploadingRowId === row.id;
          const isCustomPhoto = row.imageUrl && row.imageUrl !== SAT_AM_SHOP_LOGO_URL;

          return (
            <div
              key={row.id}
              className="bg-black/70 border border-zinc-800/90 rounded-xl p-2.5 flex flex-col gap-2"
            >
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                {/* Thumbnail Preview */}
                <div
                  className={`w-12 h-12 rounded-lg border overflow-hidden flex items-center justify-center shrink-0 ${
                    isCustomPhoto
                      ? 'bg-white border-[#fe9a00]'
                      : 'bg-zinc-900 border-zinc-700'
                  }`}
                >
                  <img
                    src={row.imageUrl || SAT_AM_SHOP_LOGO_URL}
                    alt={row.title || 'Prize'}
                    className="w-full h-full object-contain p-1"
                  />
                </div>

                {/* Quantity */}
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={row.qty}
                  onChange={e =>
                    setDrafts(prev =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, qty: Math.max(1, Number(e.target.value) || 1) } : r
                      )
                    )
                  }
                  className="w-14 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-2 text-xs font-black text-yellow-300 text-center shrink-0"
                  title="Quantity"
                />

                {/* Title */}
                <input
                  type="text"
                  value={row.title}
                  onChange={e =>
                    setDrafts(prev =>
                      prev.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r))
                    )
                  }
                  placeholder="Physical item name (e.g. Blown Up Punches Toys)"
                  className="flex-1 min-w-[150px] bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                />

                {/* Remove Row */}
                <button
                  type="button"
                  onClick={() => setDrafts(prev => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                  title="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Photo Source Bar: Match Shopify OR Upload Custom Image OR Pick from Library */}
              <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-14">
                {shopifyMerchOpts.length > 0 && (
                  <select
                    value={row.linkedKey}
                    onChange={e => {
                      const found = shopifyMerchOpts.find(o => o.optionKey === e.target.value);
                      if (found) {
                        setDrafts(prev =>
                          prev.map((r, i) =>
                            i === idx
                              ? {
                                  ...r,
                                  title: found.title,
                                  imageUrl: found.imageUrl,
                                  linkedKey: found.optionKey,
                                  productUrl: found.productUrl
                                }
                              : r
                          )
                        );
                      } else {
                        setDrafts(prev =>
                          prev.map((r, i) => (i === idx ? { ...r, linkedKey: '' } : r))
                        );
                      }
                    }}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-amber-200 cursor-pointer max-w-[220px]"
                  >
                    <option value="">🛍️ Auto-Fill from Shopify...</option>
                    {shopifyMerchOpts.map(sp => (
                      <option key={sp.optionKey} value={sp.optionKey}>
                        {sp.title} {sp.priceLabel ? `(${sp.priceLabel})` : ''}
                      </option>
                    ))}
                  </select>
                )}

                {/* Direct Custom Image Upload (for Non-Shopify Physical Prizes!) */}
                <label className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  {isUploadingThis ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3 h-3 text-[#fe9a00] group-hover:text-black" />
                      <span>{isCustomPhoto ? 'Replace Custom Photo' : '+ Upload Custom Photo'}</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingThis}
                    className="hidden"
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadCustomPhysImage(f, row, setDrafts);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>

                <GraphicAssetLibraryPicker
                  defaultCategory="prize_image"
                  buttonLabel="From Library"
                  compact
                  currentUrl={row.imageUrl}
                  onSelect={url =>
                    setDrafts(prev =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, imageUrl: url, linkedKey: '' } : r
                      )
                    )
                  }
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const pRank1 = livePreviewTiers[0];
  const pRank2 = livePreviewTiers[1];
  const pRank3 = livePreviewTiers[2];
  const pRank4 = livePreviewTiers[3];

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-5xl animate-fade-in space-y-6">
      {/* FULL 1:1 "SEE ALL PRIZES (#1 - #5)" POPUP PREVIEW MODAL (WITH UPLOADED PHOTOS!) */}
      {previewAllPrizesModal && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewAllPrizesModal(false)}
        >
          <div
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-2xl w-full max-h-[88vh] overflow-y-auto custom-scrollbar relative"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewAllPrizesModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-black italic uppercase text-[#fe9a00] mb-4">
              Public &ldquo;See All Prizes (#1 – #5)&rdquo; Popup Preview
            </h3>

            {cookingHoldMode ? (
              <div className="py-10 px-6 rounded-2xl bg-black border border-[#fe9a00]/60 text-center space-y-2">
                <img src={GOLD_HYPE_ICON_URL} alt="" className="w-12 h-12 mx-auto animate-pulse" />
                <p className="text-lg font-black italic uppercase text-[#fe9a00]">
                  We&apos;re cooking this month&apos;s prizes. Stay tuned and keep hyping!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {livePreviewTiers
                  .filter(t => t.place <= 4)
                  .map(tier => {
                    const items = tier.prizeItems || [];
                    return (
                      <div
                        key={tier.place}
                        className={`rounded-2xl p-4 border space-y-3 ${
                          tier.place === 1
                            ? 'bg-gradient-to-b from-amber-950/35 via-black to-black border-2 border-[#fe9a00]'
                            : 'bg-black border-zinc-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-[#fe9a00] text-black text-[10px] font-black uppercase inline-flex items-center gap-1.5">
                            {tier.place === 1 && <Crown className="w-3.5 h-3.5 fill-black" />}
                            {tier.place === 4 ? '#4 & #5 SUPER FANS (BOTH WIN)' : tier.rankLabel}
                          </span>
                          {tier.storeDiscountLabel && (
                            <span className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-zinc-900 border border-[#fe9a00] text-[#fe9a00] text-[9px] font-black uppercase">
                              <img
                                src={SAT_AM_SHOP_LOGO_URL}
                                alt=""
                                className="h-3.5 w-auto object-contain"
                              />
                              <span>{tier.storeDiscountLabel}</span>
                            </span>
                          )}
                        </div>

                        {items.length > 0 && (
                          <div
                            className={`grid grid-cols-1 ${
                              items.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                            } gap-3`}
                          >
                            {items.map((item, iIdx) => {
                              const isPhys = item.itemType === 'physical';
                              const isPureLogo = item.imageUrl === SAT_AM_SHOP_LOGO_URL;
                              const isBox = item.imageUrl === HYPE_BOX_ICON_URL;

                              return (
                                <div
                                  key={item.id || iIdx}
                                  className={`bg-zinc-950 border rounded-xl overflow-hidden flex flex-col ${
                                    isBox ? 'border-yellow-400/70' : 'border-zinc-800'
                                  }`}
                                >
                                  <div
                                    className={`relative w-full aspect-[7/5] flex items-center justify-center overflow-hidden ${
                                      isPhys && !isPureLogo ? 'bg-white' : 'bg-black'
                                    }`}
                                  >
                                    {isBox ? (
                                      <div className="w-14 h-14 rounded-2xl border-2 border-yellow-300 bg-[#080705] flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.45)]">
                                        <img
                                          src={HYPE_BOX_ICON_URL}
                                          alt=""
                                          className="w-8 h-8 object-contain"
                                        />
                                      </div>
                                    ) : (
                                      <img
                                        src={item.imageUrl}
                                        alt={item.title}
                                        className="w-full h-full object-contain p-2"
                                      />
                                    )}
                                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8px] font-black uppercase shadow">
                                      {item.tag}
                                    </span>
                                  </div>
                                  <div className="p-2.5">
                                    <h4 className="text-xs font-black uppercase text-white leading-snug">
                                      {item.title}
                                    </h4>
                                    {item.shippingNote && (
                                      <span className="text-[9px] font-bold text-amber-400 block mt-0.5">
                                        * Winner covers shipping
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLEAN HEADER + MONTH PICKER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#fe9a00]/15 border border-[#fe9a00]/60 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6 text-[#fe9a00]" />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-wider text-[#fe9a00]">
              Contest Prizes &amp; Winners
            </h2>
            <p className="text-[10.5px] text-zinc-400 font-bold">
              No monthly banner art required • Upload custom physical photos or pick from Shopify &amp; publish in 1 click.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedScheduleKey}
            onChange={e => setSelectedScheduleKey(e.target.value)}
            className="bg-black border border-[#fe9a00] rounded-xl px-3 py-2 text-xs font-black text-white cursor-pointer"
          >
            {UPCOMING_SCHEDULE_MONTHS.map(m => (
              <option key={m.key} value={m.key}>
                {m.label}
                {config.scheduledMonths?.[m.key] ? ' ✓' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setPreviewAllPrizesModal(true)}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[10px] font-black uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-[#fe9a00]" /> Preview Full Prizes Popup
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="bg-emerald-950/90 border border-emerald-400 rounded-xl p-3.5 text-emerald-200 text-xs font-black uppercase tracking-wider flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* CARD 1: SINGLE 60-SECOND MONTHLY PRIZE SETUP + LIVE LEADERBOARD PREVIEW */}
      <div className="bg-black border-2 border-[#fe9a00]/70 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <span className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#fe9a00]" /> Step 1 — Monthly Prize Lineup (Ranks #1 – #5)
          </span>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950 border border-amber-500/40 cursor-pointer">
            <input
              type="checkbox"
              checked={cookingHoldMode}
              onChange={e => setCookingHoldMode(e.target.checked)}
              className="accent-[#fe9a00] w-4 h-4 cursor-pointer"
            />
            <span className="text-[10px] font-black uppercase text-amber-300">
              Pause &amp; Show &ldquo;Cooking Prizes&rdquo; Message
            </span>
          </label>
        </div>

        {/* Physical Merch Inputs for #1 and #2 (Now with Custom Photo Upload + Library + Shopify!) */}
        <div className="grid grid-cols-1 gap-3">
          {renderPhysDraftList(
            '🥇 1st Place Physical Merch (Winner covers shipping)',
            rank1PhysDrafts,
            setRank1PhysDrafts
          )}
          {renderPhysDraftList(
            '🥈 2nd Place Physical Merch (Winner covers shipping)',
            rank2PhysDrafts,
            setRank2PhysDrafts
          )}
        </div>

        {/* Digital Hype Boxes + Store Promo Codes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-zinc-950 border border-zinc-800 rounded-xl p-4">
          <div>
            <label className="block text-[9.5px] font-black uppercase text-yellow-300 mb-1">
              🃏 #1 &amp; #2 Bonus Booster Pack
            </label>
            <select
              value={schemePackId}
              onChange={e => setSchemePackId(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {boosterPacks.length === 0 ? (
                <option value="">No Booster Packs Found</option>
              ) : (
                boosterPacks.map(bp => (
                  <option key={bp.id} value={bp.id}>
                    {bp.title} ({bp.cards_per_pack || 4} Cards)
                  </option>
                ))
              )}
            </select>
            <p className="text-[9px] font-bold text-zinc-500 mt-1">
              Bundled inside #1 &amp; #2&apos;s Guaranteed Ultra Rare Hype Box.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[9.5px] font-black uppercase text-emerald-300">
              🎟️ #1 &amp; #2 Store Promo Code (20% Off)
            </label>
            <input
              type="text"
              value={scheme12Code}
              onChange={e => setScheme12Code(e.target.value.trim())}
              placeholder="e.g. NOV26manga20"
              className="w-full bg-black border border-emerald-500/50 rounded-lg px-3 py-2 text-xs font-mono font-black text-emerald-300"
            />
            <input
              type="text"
              value={scheme12Label}
              onChange={e => setScheme12Label(e.target.value)}
              placeholder="Public Badge (e.g. 20% OFF SHOP CODE)"
              className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-[#fe9a00]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[9.5px] font-black uppercase text-emerald-300">
              🎟️ #3 Store Promo Code (10% Off)
            </label>
            <input
              type="text"
              value={scheme3Code}
              onChange={e => setScheme3Code(e.target.value.trim())}
              placeholder="e.g. NOV26hype10"
              className="w-full bg-black border border-emerald-500/50 rounded-lg px-3 py-2 text-xs font-mono font-black text-emerald-300"
            />
            <input
              type="text"
              value={scheme3Label}
              onChange={e => setScheme3Label(e.target.value)}
              placeholder="Public Badge (e.g. 10% OFF SHOP CODE)"
              className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-[#fe9a00]"
            />
          </div>
        </div>

        {/* ===================================================================
            LIVE 1:1 LEADERBOARD HEADER PREVIEW (UPDATES AS YOU TYPE!)
        =================================================================== */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" /> Live 1:1 Public Leaderboard Preview (Exact View on /leaderboard)
            </span>
            <button
              type="button"
              onClick={() => setPreviewAllPrizesModal(true)}
              className="text-[9.5px] font-black uppercase text-[#fe9a00] hover:text-white underline cursor-pointer"
            >
              Click Here or Any Rank Below to Test &ldquo;See All Prizes&rdquo; Popup →
            </button>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-950 via-black to-amber-950/30 border-2 border-[#fe9a00]/80 p-5 shadow-[0_14px_40px_rgba(0,0,0,0.85)] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/50 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                  <Flame className="w-3 h-3 fill-[#fe9a00]" />
                  <span>{previewMonthLabel} Super Fan Prize Pool</span>
                </div>
                <h3 className="text-base sm:text-xl font-black italic uppercase tracking-tight text-white">
                  {cookingHoldMode
                    ? "We're Cooking This Month's Prizes — Keep Hyping!"
                    : `${previewMonthLabel} Super Fan Contest`}
                </h3>
              </div>

              <div className="inline-flex items-center gap-2 bg-black border border-[#fe9a00]/60 rounded-full px-4 py-1.5 self-start md:self-auto shrink-0">
                <Clock className="w-3.5 h-3.5 text-[#fe9a00]" />
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                  Live Timer
                </span>
                <span className="text-sm font-black italic text-[#fe9a00] tabular-nums">
                  ACTIVE
                </span>
              </div>
            </div>

            {cookingHoldMode ? (
              <p className="text-xs font-bold text-zinc-300">
                100% Free-Play Contest: Every chapter completed (+10 pts), free Hype dropped (up to 5/mo), comment, and daily login counts toward the Top 5!
              </p>
            ) : (
              <div
                onClick={() => setPreviewAllPrizesModal(true)}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 cursor-pointer"
              >
                {pRank1 && (
                  <div className="rounded-2xl bg-gradient-to-br from-amber-950/55 via-zinc-950 to-black border border-[#fe9a00] p-3 hover:border-yellow-300 transition-colors space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-yellow-300">
                        <Crown className="w-3 h-3 fill-yellow-300" /> #1 Champion
                      </span>
                      {pRank1.storeDiscountLabel && (
                        <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-[#fe9a00] text-black">
                          {pRank1.storeDiscountLabel.replace(' SHOP CODE', '')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(pRank1.prizeItems || []).slice(0, 3).map((it, idx) => (
                        <div
                          key={idx}
                          className="w-8 h-8 rounded-lg bg-white/95 border border-zinc-700 overflow-hidden flex items-center justify-center shrink-0"
                        >
                          <img src={it.imageUrl} alt="" className="w-full h-full object-contain p-0.5" />
                        </div>
                      ))}
                    </div>
                    <p className="text-[10.5px] font-bold text-white line-clamp-2 leading-snug">
                      {pRank1.title}
                    </p>
                  </div>
                )}

                {pRank2 && (
                  <div className="rounded-2xl bg-zinc-900/75 border border-zinc-700 hover:border-[#fe9a00]/60 p-3 transition-colors space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9.5px] font-black uppercase text-zinc-200">
                        🥈 #2 Super Fan
                      </span>
                      {pRank2.storeDiscountLabel && (
                        <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#fe9a00] border border-[#fe9a00]/40">
                          {pRank2.storeDiscountLabel.replace(' SHOP CODE', '')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(pRank2.prizeItems || []).slice(0, 3).map((it, idx) => (
                        <div
                          key={idx}
                          className="w-8 h-8 rounded-lg bg-white/95 border border-zinc-700 overflow-hidden flex items-center justify-center shrink-0"
                        >
                          <img src={it.imageUrl} alt="" className="w-full h-full object-contain p-0.5" />
                        </div>
                      ))}
                    </div>
                    <p className="text-[10.5px] font-bold text-zinc-200 line-clamp-2 leading-snug">
                      {pRank2.title}
                    </p>
                  </div>
                )}

                {pRank3 && (
                  <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 hover:border-[#fe9a00]/60 p-3 transition-colors flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-amber-400">
                        <Gift className="w-3 h-3" /> #3 Super Fan
                      </span>
                      {pRank3.storeDiscountLabel && (
                        <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#fe9a00] border border-[#fe9a00]/40">
                          {pRank3.storeDiscountLabel.replace(' SHOP CODE', '')}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] font-bold text-zinc-300 leading-snug">
                      {pRank3.title}
                    </p>
                  </div>
                )}

                {pRank4 && (
                  <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 hover:border-[#fe9a00]/60 p-3 transition-colors flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-[#fe9a00]">
                        <Gift className="w-3 h-3" /> #4 &amp; #5 Super Fans
                      </span>
                    </div>
                    <p className="text-[10.5px] font-bold text-zinc-300 leading-snug">
                      {pRank4.title}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={isPublishing}
          onClick={handlePublishMonthlyContest}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] cursor-pointer disabled:opacity-50"
        >
          {isPublishing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Syncing Hype Boxes &amp; Publishing...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 fill-black" /> Save &amp; Publish Monthly Contest Live
            </>
          )}
        </button>
      </div>

      {/* CARD 2: END-OF-MONTH WINNER AUTO-DROP & SHIPPING CLAIMS */}
      <WinnerFulfillmentStudio
        config={config}
        setConfig={setConfig}
        activeSlice={activeSlice}
        onAdvanceStudioMonth={(nextMonthKey: string) => setSelectedScheduleKey(nextMonthKey)}
        onClearLeaderboardSlides={async () => {
          await supabase.from('hero_slides').delete().like('link_type', 'leaderboard::%');
          invalidateHomeHeroCache();
        }}
      />
    </div>
  );
};
```

## File: src/VirtualProfile/UserProfile.tsx
```typescript
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Award,
  Check,
  Star,
  Settings,
  CreditCard,
  X,
  User,
  Plus,
  Lock,
  Trophy,
  RefreshCw,
  Key,
  Heart,
  ShoppingBag,
  Share2,
  Gift
} from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { APP_ICONS } from '../appIcons';
import { GlobalFlexCard } from '../Components/GlobalFlexCard';
import { ShareModal } from '../Components/ShareModal';
import { LikeButton } from '../Components/LikeButton';
import { WinnerPrizeClaimBanner } from './WinnerPrizeClaimBanner';
import { HypeBoxProfileBanner } from './HypeBoxProfileBanner';
import { HypeHavenBinder } from './HypeHavenBinder';
import { CardSkinRolodexSection } from './CardSkinRolodexSection';
import { isDefaultBuiltInSkin, isFreeStoreSkin } from '../MainViews/InAppStoreSection';
import { RenderFrameAnimations } from '../AmCommandCenter/FrameMaker';

const fullIconUrl =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';
const iconMaskStyle = {
  WebkitMaskImage: `url('${fullIconUrl}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${fullIconUrl}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

const EXCLUDED_STAFF_ADMIN_EMAILS = new Set([
  'odunze.oguguo@yahoo.com',
  'saturday.editorial@gmail.com',
  'demetrene.billups@gmail.com',
  'publisher@saturday-am.com',
  'rayme3000@gmail.com',
  'saturdayam.writer@gmail.com',
  'dropkickanimation@gmail.com',
  'fsimmonds4@gmail.com'
]);

const EXCLUDED_LEADERBOARD_ROLES = new Set([
  'creator',
  'core_creator',
  'staff',
  'influencer',
  'admin',
  'moderator'
]);

const PROMO_JAN5_2027_CUTOFF_MS = Date.parse('2027-01-06T04:59:59Z'); // Jan 5, 2027 11:59 PM EST

const isNewItem = (createdAt: string | undefined) => {
  if (!createdAt) return false;
  return Date.now() - new Date(createdAt).getTime() < 7 * 24 * 60 * 60 * 1000;
};

let memProfileStats: any = null;
let memUserProfile: any = null;

interface FandomTierInfo {
  name: string;
  min?: number;
  max?: number;
  color: string;
  hex: string;
  bar?: string;
  glow?: string;
  isLocked?: boolean;
}

const getFandomTier = (
  lifetimeScore: number,
  isPremium: boolean = false
): { currentTier: FandomTierInfo; nextTier: FandomTierInfo | null; progressPercent: number } => {
  const score = lifetimeScore || 0;
  const tiers: FandomTierInfo[] = [
    {
      name: 'Ember',
      min: 0,
      max: 99,
      color: 'text-rose-900',
      hex: '#881337',
      bar: 'bg-rose-900',
      glow: 'drop-shadow-[0_0_8px_rgba(136,19,55,0.8)]'
    },
    {
      name: 'Glint',
      min: 100,
      max: 999,
      color: 'text-red-700',
      hex: '#b91c1c',
      bar: 'bg-red-700',
      glow: 'drop-shadow-[0_0_8px_rgba(185,28,28,0.8)]'
    },
    {
      name: 'Flare',
      min: 1000,
      max: 4999,
      color: 'text-red-500',
      hex: '#ef4444',
      bar: 'bg-red-500',
      glow: 'drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]'
    },
    {
      name: 'Hearth',
      min: 5000,
      max: 19999,
      color: 'text-orange-500',
      hex: '#f97316',
      bar: 'bg-orange-500',
      glow: 'drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]'
    },
    {
      name: 'Lux',
      min: 20000,
      max: 49999,
      color: 'text-amber-400',
      hex: '#fbbf24',
      bar: 'bg-amber-400',
      glow: 'drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]'
    },
    {
      name: 'Fervor',
      min: 50000,
      max: 99999,
      color: 'text-[#fe9a00]',
      hex: '#fe9a00',
      bar: 'bg-[#fe9a00]',
      glow: 'drop-shadow-[0_0_8px_rgba(254,154,0,0.8)]'
    },
    {
      name: 'Vulcan',
      min: 100000,
      max: Infinity,
      color: 'text-yellow-100',
      hex: '#fef3c7',
      bar: 'bg-yellow-100',
      glow: 'drop-shadow-[0_0_12px_rgba(254,243,199,1)]'
    }
  ];

  if (!isPremium && score >= 1000) {
    return {
      currentTier: tiers[1],
      nextTier: { name: 'Flare', color: 'text-zinc-500', hex: '#71717a', glow: '', isLocked: true },
      progressPercent: 100
    };
  }

  const currentIndex = tiers.findIndex(t => score >= (t.min ?? 0) && score <= (t.max ?? Infinity));
  const currentTier = tiers[currentIndex !== -1 ? currentIndex : 0];
  const nextTier = currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;

  let progressPercent = 100;
  if (
    nextTier &&
    !nextTier.isLocked &&
    nextTier.min !== undefined &&
    currentTier.min !== undefined
  ) {
    progressPercent = Math.min(
      100,
      Math.max(0, ((score - currentTier.min) / (nextTier.min - currentTier.min)) * 100)
    );
  }

  return { currentTier, nextTier, progressPercent };
};

export const UserProfile = ({
  onBack,
  onNavigate,
  onLoginClick,
  onUpsell,
  viewedUsername,
  viewedUserId
}: any) => {
  const { seriesList = [], vaultAvatars = [], cardSkins = [], vaultFrames = [] } = useSeriesData();

  const [showFlexCard, setShowFlexCard] = useState(false);
  const [showProfileShareModal, setShowProfileShareModal] = useState(false);
  const [authViewerId, setAuthViewerId] = useState<string | null>(null);
  const [ownerReferralCode, setOwnerReferralCode] = useState<string>('');

  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('faves');
  const [selectingSlot, setSelectingSlot] = useState<number | null>(null);
  const [isSubscriber, setIsSubscriber] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isReadOnlyViewer, setIsReadOnlyViewer] = useState(false);
  const [resolvedTargetUserId, setResolvedTargetUserId] = useState<string | null>(null);
  const [havenBgUrl, setHavenBgUrl] = useState<string>('');
  const [upsellConfig, setUpsellConfig] = useState<{ title: string; message: string } | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('Loadout Saved!');
  const [errorToast, setErrorToast] = useState('');
  const [timeLeft, setTimeLeft] = useState('');

  const isStarterPromoActive = Date.now() <= PROMO_JAN5_2027_CUTOFF_MS;

  const saturdayWhiteDefaultUrl = useMemo(() => {
    const whiteSkin = cardSkins.find(
      (sk: any) =>
        isDefaultBuiltInSkin(sk) && String(sk.name || '').toLowerCase().includes('white')
    );
    const anyDefault = cardSkins.find((sk: any) => isDefaultBuiltInSkin(sk));
    return whiteSkin?.image_url || anyDefault?.image_url || '';
  }, [cardSkins]);

  const [userProfile, setUserProfile] = useState(
    memUserProfile || {
      username: 'Reader',
      avatarUrl: '',
      cardSkin: '',
      frameId: '',
      topFive: [null, null, null, null, null] as (string | null)[],
      unlockedSkins: [] as string[],
      unlockedAvatars: [] as string[],
      unlockedFrames: [] as string[]
    }
  );
  const [tempProfile, setTempProfile] = useState({ ...userProfile });
  const [profileStats, setProfileStats] = useState(
    memProfileStats || {
      total_hypes: 0,
      total_likes: 0,
      quick_reacts: 0,
      chapters_read: 0,
      rank: '---',
      score: 0,
      hypes_remaining: 0,
      vaulted_hypes: 0
    }
  );

  const [starterAvatarUrls, setStarterAvatarUrls] = useState<Set<string> | null>(null);
  const [plusPerkAvatarUrls, setPlusPerkAvatarUrls] = useState<Set<string>>(new Set());
  const [exclusiveLockedAvatarUrls, setExclusiveLockedAvatarUrls] = useState<Set<string>>(
    new Set()
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [viewedUsername, viewedUserId]);

  useEffect(() => {
    const calculateTimeUntilSaturday = () => {
      const now = new Date();
      const nextSaturday = new Date();

      nextSaturday.setUTCHours(0, 0, 0, 0);
      const daysUntilSaturday = (6 - now.getUTCDay() + 7) % 7;
      const daysToAdd = daysUntilSaturday === 0 ? 7 : daysUntilSaturday;
      nextSaturday.setUTCDate(now.getUTCDate() + daysToAdd);

      const diff = nextSaturday.getTime() - now.getTime();
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);

      return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
    };

    setTimeLeft(calculateTimeUntilSaturday());
    const timer = setInterval(() => setTimeLeft(calculateTimeUntilSaturday()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleInstantLogout = () => {
      memProfileStats = null;
      memUserProfile = null;
      setIsLoggedIn(false);
      setAuthViewerId(null);
      setOwnerReferralCode('');
      setResolvedTargetUserId(null);
      setHavenBgUrl('');
      setUserProfile({
        username: 'Reader',
        avatarUrl: '',
        cardSkin: saturdayWhiteDefaultUrl,
        frameId: '',
        topFive: [null, null, null, null, null],
        unlockedSkins: [],
        unlockedAvatars: [],
        unlockedFrames: []
      });
      setProfileStats({
        total_hypes: 0,
        total_likes: 0,
        quick_reacts: 0,
        chapters_read: 0,
        rank: '---',
        score: 0,
        hypes_remaining: 0,
        vaulted_hypes: 0
      });
    };

    window.addEventListener('instantLogout', handleInstantLogout);
    return () => window.removeEventListener('instantLogout', handleInstantLogout);
  }, [saturdayWhiteDefaultUrl]);

  const fetchUserStats = useCallback(async () => {
    // Only check ACTIVE Collector Bundles (ignores hidden drafts so drafts don't lock Free Starters!)
    const [storeProdsRes, themedBundlesRes, prizeSettingsRes, dbAvatarsMetaRes] =
      await Promise.all([
        supabase
          .from('in_app_store_products')
          .select('avatar_urls')
          .eq('is_active', true)
          .eq('product_type', 'bundle'),
        supabase
          .from('themed_annual_bundles')
          .select('avatar_urls')
          .eq('is_active', true),
        supabase
          .from('app_settings')
          .select('leaderboard_prizes_config')
          .eq('id', 1)
          .maybeSingle(),
        supabase.from('avatars').select('id, name, image_url, tier, is_free_starter, created_at')
      ]);

    const activeBundleAvatarUrls = new Set<string>();
    (storeProdsRes.data || []).forEach((row: any) => {
      if (Array.isArray(row.avatar_urls)) {
        row.avatar_urls.filter(Boolean).forEach((u: string) => activeBundleAvatarUrls.add(String(u)));
      }
    });
    (themedBundlesRes.data || []).forEach((row: any) => {
      if (Array.isArray(row.avatar_urls)) {
        row.avatar_urls.filter(Boolean).forEach((u: string) => activeBundleAvatarUrls.add(String(u)));
      }
    });

    const rawPrizeCfg = prizeSettingsRes.data?.leaderboard_prizes_config || {};
    const activeTierPrizeStr = JSON.stringify({
      tiers: rawPrizeCfg.tiers || [],
      grandPrizeItems: rawPrizeCfg.grandPrizeItems || [],
      scheduledMonths: rawPrizeCfg.scheduledMonths || {}
    });

    let computedStarterSet: Set<string> | null = null;
    const computedPlusSet = new Set<string>();
    const computedExclusiveSet = new Set<string>(Array.from(activeBundleAvatarUrls));

    if (Array.isArray(dbAvatarsMetaRes.data) && dbAvatarsMetaRes.data.length > 0) {
      const hasStarterCol = dbAvatarsMetaRes.data.some(
        (r: any) => typeof r.is_free_starter === 'boolean'
      );
      computedStarterSet = new Set<string>();

      dbAvatarsMetaRes.data.forEach((r: any) => {
        const url = String(r.image_url || '').trim();
        if (!url) return;

        const rawTier = String(r.tier || '').trim().toLowerCase();
        if (r.is_free_starter === true || rawTier === 'free') {
          if (!activeBundleAvatarUrls.has(url)) {
            computedStarterSet!.add(url);
            computedExclusiveSet.delete(url);
          }
          return;
        }
        if (rawTier === 'premium' || rawTier === 'plus') {
          computedPlusSet.add(url);
          return;
        }
        if (hasStarterCol) {
          computedExclusiveSet.add(url);
          return;
        }
        if (activeTierPrizeStr.includes(url) || isNewItem(r.created_at)) {
          computedExclusiveSet.add(url);
        } else {
          computedStarterSet!.add(url);
        }
      });
    }

    setExclusiveLockedAvatarUrls(computedExclusiveSet);
    setPlusPerkAvatarUrls(computedPlusSet);
    setStarterAvatarUrls(computedStarterSet);

    const {
      data: { user }
    } = await supabase.auth.getUser();

    setIsLoggedIn(Boolean(user));
    setAuthViewerId(user?.id || null);

    let targetProfileData: any = null;
    let viewingSomeoneElse = false;

    if (viewedUserId || viewedUsername) {
      const query = supabase.from('profiles').select('*');
      const { data: pubProf } = viewedUserId
        ? await query.eq('id', viewedUserId).maybeSingle()
        : await query.ilike('username', String(viewedUsername).trim()).maybeSingle();

      if (pubProf) {
        targetProfileData = pubProf;
        viewingSomeoneElse = !user || String(user.id) !== String(pubProf.id);
      }
    }

    if (!targetProfileData && user) {
      const { data: ownProf } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      targetProfileData = ownProf;
      viewingSomeoneElse = false;
    }

    setIsReadOnlyViewer(viewingSomeoneElse);

    if (targetProfileData) {
      const targetUid = String(targetProfileData.id);
      setResolvedTargetUserId(targetUid);
      setHavenBgUrl(targetProfileData.hype_haven_bg_url || '');
      setOwnerReferralCode(
        targetProfileData.referral_code || targetProfileData.vip_code || ''
      );

      const fallbackName =
        targetProfileData.username || user?.user_metadata?.username || 'Reader';
      const cleanEmail = String(
        (!viewingSomeoneElse ? user?.email : targetProfileData.email) || ''
      )
        .trim()
        .toLowerCase();

      const [
        allProfilesMetaRes,
        hypesCountRes,
        reactsCountRes,
        commentsCountRes,
        completedReadsCountRes,
        historyReadsCountRes,
        seriesLikesCountRes,
        chapterLikesCountRes,
        characterLikesCountRes,
        creatorLikesCountRes
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, username, role, is_admin, email, linked_creator_name, fandom_score'),
        supabase
          .from('hypes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid)
          .neq('target_type', 'comment'),
        supabase
          .from('page_reacts')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('series_comments')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('completed_reads')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('reading_history')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('series_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('chapter_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('character_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('creator_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid)
      ]);

      const data = targetProfileData;
      const myScore = Number(data.fandom_score || 0);
      const allProfiles = allProfilesMetaRes.data || [];
      const myRole = String(data.role || 'reader').trim().toLowerCase();
      const myUname = String(data.username || '').trim().toLowerCase();
      const isCurrentUserStaffOrCreator =
        Boolean(data.is_admin) ||
        EXCLUDED_LEADERBOARD_ROLES.has(myRole) ||
        EXCLUDED_STAFF_ADMIN_EMAILS.has(cleanEmail) ||
        myUname.includes('test') ||
        cleanEmail.includes('test') ||
        [
          'sano2026',
          'freemium3000',
          'freeaccount3000',
          'rayme3000',
          'fred@saturday.a',
          'fredtest1',
          'fred_test_2',
          'billsup2000'
        ].includes(myUname) ||
        Boolean(String(data.linked_creator_name || '').trim());

      let myRank: string | number = '---';
      if (isCurrentUserStaffOrCreator) {
        myRank = 'CREW';
      } else {
        const higherUniqueNames = new Set<string>();
        allProfiles.forEach((p: any) => {
          if (String(p.id) === targetUid) return;
          const r = String(p.role || 'reader').trim().toLowerCase();
          const em = String(p.email || '').trim().toLowerCase();
          const uname = String(p.username || '').trim().toLowerCase();
          const isExcluded =
            Boolean(p.is_admin) ||
            EXCLUDED_LEADERBOARD_ROLES.has(r) ||
            EXCLUDED_STAFF_ADMIN_EMAILS.has(em) ||
            uname.includes('test') ||
            em.includes('test') ||
            !uname ||
            [
              'saturday fan',
              'unnamed reader',
              'reader',
              'sano2026',
              'freemium3000',
              'freeaccount3000',
              'rayme3000',
              'fred@saturday.a',
              'fredtest1',
              'fred_test_2',
              'billsup2000'
            ].includes(uname) ||
            Boolean(String(p.linked_creator_name || '').trim());
          if (isExcluded) return;
          if (Number(p.fandom_score || 0) > myScore) {
            higherUniqueNames.add(uname);
          }
        });
        myRank = higherUniqueNames.size + 1;
      }

      const isUserPremium = Boolean(data.is_premium);
      const userHypesLeft =
        data.super_hypes_left ?? data.hypes_remaining ?? (isUserPremium ? 3 : 1);
      const userVaultedHypes = Number(data.vaulted_hypes || 0);

      const verifiedTotalHypes = Math.max(
        Number(data.total_hypes || 0),
        Number(hypesCountRes.count || 0)
      );
      const verifiedTotalLikes =
        Number(seriesLikesCountRes.count || 0) +
        Number(chapterLikesCountRes.count || 0) +
        Number(characterLikesCountRes.count || 0) +
        Number(creatorLikesCountRes.count || 0);
      const verifiedSmartComments = Math.max(
        Number(data.quick_reacts || 0),
        Number(reactsCountRes.count || 0) + Number(commentsCountRes.count || 0)
      );
      const verifiedChaptersRead = Math.max(
        Number(data.chapters_read || 0),
        Number(completedReadsCountRes.count || 0),
        Number(historyReadsCountRes.count || 0)
      );

      const newStats = {
        total_hypes: verifiedTotalHypes,
        total_likes: verifiedTotalLikes,
        quick_reacts: verifiedSmartComments,
        chapters_read: verifiedChaptersRead,
        rank: String(myRank),
        score: myScore,
        hypes_remaining: userHypesLeft,
        vaulted_hypes: userVaultedHypes
      };
      setProfileStats(newStats);
      if (!viewingSomeoneElse) memProfileStats = newStats;

      setIsSubscriber(isUserPremium);

      let rawTopFive = (data.top_five || []).map((item: any) =>
        item === 'null' || !item ? null : item
      );
      while (rawTopFive.length < 5) {
        rawTopFive.push(null);
      }
      rawTopFive = rawTopFive.slice(0, 5);

      const dbUnlockedSkins: string[] = Array.isArray(data.unlocked_skins)
        ? data.unlocked_skins.map(String)
        : [];
      let userScopedLocalSkins: string[] = [];
      if (!viewingSomeoneElse) {
        try {
          userScopedLocalSkins = JSON.parse(
            localStorage.getItem(`am_unlocked_skins_${targetUid}`) || '[]'
          ).map(String);
        } catch {}
      }
      const mergedUnlockedSkins = Array.from(
        new Set([...dbUnlockedSkins, ...userScopedLocalSkins].filter(Boolean))
      );

      let verifiedCardSkin = data.card_skin || saturdayWhiteDefaultUrl;
      if (!viewingSomeoneElse && !data.card_skin && saturdayWhiteDefaultUrl) {
        verifiedCardSkin = saturdayWhiteDefaultUrl;
        supabase
          .from('profiles')
          .update({ card_skin: saturdayWhiteDefaultUrl })
          .eq('id', targetUid)
          .then(() => {});
      }

      // NON-DESTRUCTIVE AVATAR & FRAME PRESERVATION:
      // Never auto-wipe an equipped avatar_url or avatar_frame_id from a live user's profile!
      const dbUnlockedAvatars: string[] = Array.isArray(data.unlocked_avatars)
        ? data.unlocked_avatars.map(String).filter(Boolean)
        : [];
      const dbUnlockedFrames: string[] = Array.isArray(data.unlocked_frames)
        ? data.unlocked_frames.map(String).filter(Boolean)
        : [];
      const verifiedAvatarUrl = data.avatar_url || '';

      const loadedProfile = {
        username: data.username || fallbackName,
        topFive: rawTopFive,
        cardSkin: verifiedCardSkin,
        avatarUrl: verifiedAvatarUrl,
        frameId: data.avatar_frame_id || '',
        unlockedSkins: mergedUnlockedSkins,
        unlockedAvatars: dbUnlockedAvatars,
        unlockedFrames: dbUnlockedFrames
      };
      setUserProfile(loadedProfile);
      setTempProfile(loadedProfile);
      if (!viewingSomeoneElse) memUserProfile = loadedProfile;
    } else {
      setResolvedTargetUserId(null);
      setHavenBgUrl('');
      setOwnerReferralCode('');
      setUserProfile({
        username: 'Reader',
        avatarUrl: '',
        cardSkin: saturdayWhiteDefaultUrl,
        frameId: '',
        topFive: [null, null, null, null, null],
        unlockedSkins: [],
        unlockedAvatars: [],
        unlockedFrames: []
      });
    }
  }, [saturdayWhiteDefaultUrl, viewedUserId, viewedUsername]);

  useEffect(() => {
    fetchUserStats();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => fetchUserStats(), 0);
    });

    window.addEventListener('profileUpdated', fetchUserStats);
    return () => {
      authListener.subscription.unsubscribe();
      window.removeEventListener('profileUpdated', fetchUserStats);
    };
  }, [fetchUserStats]);

  useEffect(() => {
    if (isReadOnlyViewer) return;
    const requestedTab = sessionStorage.getItem('am_open_loadout_tab');
    if (!requestedTab || !isLoggedIn) return;

    sessionStorage.removeItem('am_open_loadout_tab');
    setTempProfile({ ...userProfile });
    setActiveTab(requestedTab);
    setSelectingSlot(null);
    setIsEditing(true);
  }, [isLoggedIn, userProfile, isReadOnlyViewer]);

  const openEditor = (targetTab = 'faves', slotIndex: number | null = null) => {
    if (isReadOnlyViewer) return;
    if (!isLoggedIn) {
      const config = {
        title: 'Create a Free Account',
        message:
          'Create a free account to customize your profile loadout, equip your favorite series, and track your stats!'
      };
      if (onUpsell) onUpsell(config);
      else setUpsellConfig(config);
      return;
    }
    setTempProfile({
      ...userProfile,
      cardSkin: userProfile.cardSkin || saturdayWhiteDefaultUrl
    });
    setActiveTab(targetTab);
    setSelectingSlot(slotIndex);
    setIsEditing(true);
  };

  const handleSelectSeriesForSlot = (seriesSlug: string) => {
    if (selectingSlot === null) return;
    const newLoadout = [...tempProfile.topFive];
    const existingIndex = newLoadout.indexOf(seriesSlug);
    if (existingIndex !== -1) {
      newLoadout[existingIndex] = null;
    }
    newLoadout[selectingSlot] = seriesSlug;
    setTempProfile((prev: any) => ({ ...prev, topFive: newLoadout }));
    setSelectingSlot(null);
  };

  const handleConfirmEquipRolodexSkin = async (newSkinUrl: string) => {
    if (isReadOnlyViewer) return;
    if (!isLoggedIn) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ card_skin: newSkinUrl })
      .eq('id', user.id);

    if (error) {
      setErrorToast('Could not equip skin — check your connection.');
      setTimeout(() => setErrorToast(''), 3000);
      return;
    }

    trackTelemetry('profile_rolodex_skin_equipped', { card_skin: newSkinUrl });

    const updatedProf = { ...userProfile, cardSkin: newSkinUrl };
    setUserProfile(updatedProf);
    setTempProfile(updatedProf);
    memUserProfile = updatedProf;

    setToastMessage('Card Skin Equipped!');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 2600);
    window.dispatchEvent(new CustomEvent('profileUpdated'));
  };

  const handleConfirmEquipHavenAvatar = async (newAvatarUrl: string) => {
    if (isReadOnlyViewer) return;
    if (!isLoggedIn) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: newAvatarUrl || null })
      .eq('id', user.id);

    if (error) {
      setErrorToast('Could not equip avatar — check your connection.');
      setTimeout(() => setErrorToast(''), 3000);
      return;
    }

    trackTelemetry('profile_haven_avatar_equipped', { has_avatar: Boolean(newAvatarUrl) });

    const updatedProf = { ...userProfile, avatarUrl: newAvatarUrl };
    setUserProfile(updatedProf);
    setTempProfile(updatedProf);
    memUserProfile = updatedProf;

    setToastMessage('Avatar Equipped!');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 2600);
    window.dispatchEvent(
      new CustomEvent('profileUpdated', {
        detail: {
          avatar_url: newAvatarUrl,
          avatar_frame_id: userProfile.frameId === '' ? null : userProfile.frameId
        }
      })
    );
  };

  const saveProfile = async () => {
    if (isReadOnlyViewer) return;
    const finalSkinToSave = tempProfile.cardSkin || saturdayWhiteDefaultUrl;
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (user) {
      const realName = user.user_metadata?.username || tempProfile.username;
      const { error } = await supabase
        .from('profiles')
        .update({
          username: realName,
          top_five: tempProfile.topFive,
          card_skin: finalSkinToSave,
          avatar_url: tempProfile.avatarUrl,
          avatar_frame_id: tempProfile.frameId === '' ? null : tempProfile.frameId
        })
        .eq('id', user.id);
      if (error) {
        setErrorToast('Failed to save! Please check your connection.');
        setTimeout(() => setErrorToast(''), 3000);
        return;
      }
    }

    trackTelemetry('profile_loadout_saved', {
      has_avatar: Boolean(tempProfile.avatarUrl),
      has_frame: Boolean(tempProfile.frameId),
      has_skin: Boolean(finalSkinToSave),
      top_five_count: (tempProfile.topFive || []).filter(Boolean).length
    });

    const updatedProf = { ...tempProfile, cardSkin: finalSkinToSave };
    setUserProfile(updatedProf);
    memUserProfile = updatedProf;

    setIsEditing(false);
    setToastMessage('Loadout Saved!');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3000);
    window.dispatchEvent(
      new CustomEvent('profileUpdated', {
        detail: {
          avatar_url: tempProfile.avatarUrl,
          avatar_frame_id: tempProfile.frameId === '' ? null : tempProfile.frameId
        }
      })
    );
  };

  const handleLogout = async () => {
    window.dispatchEvent(new Event('instantLogout'));
    await supabase.auth.signOut();
  };

  const fallbackSeriesList = [
    {
      slug: 'apple-black',
      title: 'Apple Black',
      creator_name: 'Whyt Manga',
      cover_url: 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/apple-black-cover.jpg'
    },
    {
      slug: 'clock-striker',
      title: 'Clock Striker',
      creator_name: 'Frederick Ward',
      cover_url:
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/clock-striker-cover.jpg'
    }
  ];
  const displaySeriesList =
    seriesList && seriesList.length > 0 ? seriesList : fallbackSeriesList;

  const visibleLoadoutSkins = useMemo(() => {
    return cardSkins.filter((skin: any) => {
      const isBuiltInDefault = isDefaultBuiltInSkin(skin);
      const isFreeStore = isFreeStoreSkin(skin);
      const isUnlockedByUser =
        (userProfile.unlockedSkins || []).includes(String(skin.id)) ||
        (userProfile.unlockedSkins || []).includes(String(skin.image_url)) ||
        (userProfile.cardSkin && skin.image_url === userProfile.cardSkin);
      return isBuiltInDefault || isFreeStore || isUnlockedByUser;
    });
  }, [cardSkins, userProfile.unlockedSkins, userProfile.cardSkin]);

  const rolodexOwnedSkins = useMemo(() => {
    return cardSkins.filter((skin: any) => {
      const isBuiltInDefault = isDefaultBuiltInSkin(skin);
      const isUnlockedByUser =
        (userProfile.unlockedSkins || []).includes(String(skin.id)) ||
        (userProfile.unlockedSkins || []).includes(String(skin.image_url)) ||
        (userProfile.cardSkin && skin.image_url === userProfile.cardSkin);
      return isBuiltInDefault || isUnlockedByUser;
    });
  }, [cardSkins, userProfile.unlockedSkins, userProfile.cardSkin]);

  // Includes: Currently Equipped Avatar + Bundle/Hype-Box/Contest Owned Avatars + PLUS Perks (if Subscriber) + Free Starters!
  const visibleLoadoutAvatars = useMemo(() => {
    const ownedList: string[] = userProfile.unlockedAvatars || [];
    const currentEquipped = String(userProfile.avatarUrl || '').trim();

    return vaultAvatars.filter((avatar: any) => {
      const url = String(avatar.image_url || '').trim();
      if (!url) return false;

      // Always keep the user's currently equipped avatar & permanently unlocked avatars accessible!
      if (currentEquipped && url === currentEquipped) return true;
      if (ownedList.includes(url) || ownedList.includes(String(avatar.id))) return true;

      const rawTier = String(avatar.tier || '').trim().toLowerCase();
      if (rawTier === 'premium' || rawTier === 'plus' || plusPerkAvatarUrls.has(url)) {
        return isSubscriber;
      }

      if (exclusiveLockedAvatarUrls.has(url)) return false;
      if (avatar.is_free_starter === true || rawTier === 'free') return true;
      if (avatar.is_free_starter === false) return false;
      if (starterAvatarUrls) return starterAvatarUrls.has(url);
      return !isNewItem(avatar.created_at);
    });
  }, [
    vaultAvatars,
    userProfile.unlockedAvatars,
    userProfile.avatarUrl,
    isSubscriber,
    plusPerkAvatarUrls,
    exclusiveLockedAvatarUrls,
    starterAvatarUrls
  ]);

  const unlockedExclusiveFrames = useMemo(() => {
    const ownedFrames: string[] = userProfile.unlockedFrames || [];
    return vaultFrames.filter(
      (f: any) =>
        f.tier === 'Exclusive' &&
        (ownedFrames.includes(String(f.id)) ||
          (f.image_url && ownedFrames.includes(String(f.image_url))) ||
          String(userProfile.frameId) === String(f.id))
    );
  }, [vaultFrames, userProfile.unlockedFrames, userProfile.frameId]);

  const renderAvatarWithFrame = (
    avatarUrl: string,
    frameId: string,
    sizeClass = 'w-28 h-28 sm:w-36 sm:h-36',
    iconSize = 'w-11 h-11'
  ) => {
    const frame = vaultFrames.find((f: any) => f.id === frameId);
    const hasCustomArt = Boolean(frame?.image_url);
    const borderColor = frame ? frame.border_color : 'transparent';
    const glowColor =
      frame?.glow_color && frame.glow_color !== 'transparent' ? frame.glow_color : 'transparent';
    const animStyle = frame ? frame.animation_style : 'none';

    return (
      <div className={`relative flex items-center justify-center flex-shrink-0 ${sizeClass}`}>
        <div
          className="rounded-full overflow-hidden bg-zinc-900 flex items-center justify-center z-10 w-full h-full transition-all shadow-xl"
          style={{
            border:
              frame && !hasCustomArt ? `2px solid ${borderColor}` : '2px solid transparent',
            boxShadow: glowColor !== 'transparent' ? `0 0 15px ${glowColor}` : 'none'
          }}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <User className={`${iconSize} text-zinc-500`} />
          )}
        </div>
        {frame && (
          <RenderFrameAnimations
            anim={animStyle}
            color={borderColor}
            imageUrl={frame.image_url}
            frameScale={frame.frame_scale}
          />
        )}
      </div>
    );
  };

  const renderMiniCard = (
    seriesSlug: string,
    isEditingMode: boolean,
    onClick: () => void,
    fluidGridSlot = false
  ) => {
    const series = displaySeriesList.find((s: any) => s.slug === seriesSlug);
    if (!series) return null;
    return (
      <div
        onClick={onClick}
        className={`${
          fluidGridSlot ? 'w-full' : 'w-24 sm:w-28 flex-shrink-0 mb-3'
        } aspect-[2/3] relative rounded-lg overflow-hidden cursor-pointer group/card transition-all duration-300 ${
          isEditingMode
            ? 'border-[1px] border-[#fe9a00] shadow-[4px_4px_0px_0px_#fe9a00] -translate-y-0.5 -translate-x-0.5'
            : 'border-[1px] border-white/85 shadow-[3px_3px_0px_0px_#fe9a00] hover:shadow-[5px_5px_0px_0px_#fe9a00] hover:-translate-y-0.5 hover:-translate-x-0.5'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-black z-0" />
        <img
          src={series.character_url || series.cover_url}
          loading="lazy"
          alt="Character"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[140%] max-w-none h-[120%] object-contain object-bottom transform transition-transform duration-500 ease-out group-hover/card:scale-[1.15] z-10 translate-y-3"
        />
        <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-black via-black/90 to-transparent z-20" />
        <div className="absolute bottom-2 left-0 right-0 flex justify-center z-30 px-1.5 h-6 sm:h-7">
          {series.logo_url ? (
            <img
              src={series.logo_url}
              loading="lazy"
              alt={series.title}
              className="w-full max-h-full object-contain transform transition-transform duration-300 group-hover/card:-translate-y-0.5"
            />
          ) : (
            <span className="text-[6.5px] sm:text-[7.5px] font-black uppercase text-white text-center drop-shadow-md leading-tight line-clamp-2">
              {series.title}
            </span>
          )}
        </div>
        {isEditingMode && (
          <div className="absolute inset-0 bg-black/60 z-40 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity backdrop-blur-[2px]">
            <span className="text-[#fe9a00] font-black text-[8px] uppercase tracking-widest shadow-xl">
              Change
            </span>
          </div>
        )}
        {isNewItem(series.created_at) && (
          <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
            NEW!
          </div>
        )}
      </div>
    );
  };

  const renderEmptySlot = (onClick: () => void, fluidGridSlot = false) => (
    <div
      onClick={isReadOnlyViewer ? undefined : onClick}
      className={`${
        fluidGridSlot ? 'w-full' : 'w-24 sm:w-28 flex-shrink-0 mb-3'
      } aspect-[2/3] border-[1px] border-dashed border-zinc-700 rounded-lg flex flex-col items-center justify-center ${
        isReadOnlyViewer
          ? 'opacity-45 cursor-default bg-black/40'
          : 'cursor-pointer hover:border-white hover:shadow-[3px_3px_0px_0px_#fe9a00] hover:-translate-y-0.5 hover:-translate-x-0.5 bg-black/50 hover:bg-zinc-900/50'
      } transition-all duration-300 group p-1 text-center`}
    >
      {!isReadOnlyViewer && (
        <div className="p-2 bg-zinc-900 border border-zinc-700 rounded-full group-hover:bg-[#fe9a00] group-hover:border-black transition-colors mb-1.5">
          <Plus className="w-3.5 h-3.5 text-zinc-500 group-hover:text-black transition-colors" />
        </div>
      )}
      <span className="text-[7.5px] font-black uppercase tracking-wider text-zinc-600 group-hover:text-white transition-colors leading-tight">
        {isReadOnlyViewer ? 'Empty' : 'Add'}
      </span>
    </div>
  );

  const { currentTier, nextTier, progressPercent } = getFandomTier(
    profileStats.score,
    isSubscriber
  );

  return (
    <div className="min-h-screen bg-transparent text-white relative pb-32 sm:pb-40">
      <GlobalFlexCard
        isOpen={showFlexCard}
        onClose={() => setShowFlexCard(false)}
        onNavigate={onNavigate}
      />

      <ShareModal
        isOpen={showProfileShareModal}
        onClose={() => setShowProfileShareModal(false)}
        currentUser={authViewerId ? { id: authViewerId } : null}
        profileTarget={{
          userId: resolvedTargetUserId,
          username: userProfile.username,
          avatarUrl: userProfile.avatarUrl,
          cardSkinUrl: userProfile.cardSkin || saturdayWhiteDefaultUrl,
          referralCode: !isReadOnlyViewer ? ownerReferralCode : null
        }}
      />

      <div className="fixed inset-0 z-[-1] bg-black">
        <img
          src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20narrow.png"
          alt="Manga Collage"
          className="w-full h-full object-cover md:hidden"
        />
        <img
          src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20wide.png"
          alt="Manga Collage"
          className="hidden md:block w-full h-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 h-48 sm:h-64 bg-gradient-to-b from-black via-black/50 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-48 sm:h-64 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none" />
      </div>

      {showSuccessToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[5000] bg-[#fe9a00] text-black px-6 py-3 rounded-full font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(254,154,0,0.4)] animate-fade-in">
          <Check className="w-5 h-5" /> {toastMessage}
        </div>
      )}
      {errorToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[5000] bg-red-600 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(239,68,68,0.4)] animate-fade-in">
          <X className="w-5 h-5" /> {errorToast}
        </div>
      )}

      {/* STICKY TOP BAR */}
      <div className="sticky top-0 z-50 bg-black/90 backdrop-blur-xl pl-6 pr-20 sm:pr-24 pt-5 pb-3.5 border-b border-zinc-800 flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-0">
        <div>
          <button
            onClick={onBack}
            className="mb-2 flex items-center gap-2 text-zinc-400 hover:text-white transition-colors w-max cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">Back</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter text-white">
            {isReadOnlyViewer ? `${userProfile.username}'s Hype Haven` : 'Profile'}
          </h1>
        </div>

        {isReadOnlyViewer ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {resolvedTargetUserId && (
              <LikeButton
                targetType="profile"
                targetId={resolvedTargetUserId}
                userId={authViewerId}
                variant="pill"
                label="Like Profile"
                onRequireAuth={onLoginClick}
              />
            )}
            {resolvedTargetUserId && (
              <button
                type="button"
                onClick={() => setShowProfileShareModal(true)}
                className="flex items-center gap-1.5 bg-zinc-900/90 border border-[#fe9a00]/60 text-[#fe9a00] hover:bg-[#fe9a00] hover:text-black px-3.5 py-1.5 rounded-full font-black uppercase tracking-widest text-[9px] transition-all cursor-pointer"
              >
                <Share2 className="w-3 h-3" /> Share Haven
              </button>
            )}
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => onNavigate({ action: 'profile' })}
                className="flex items-center gap-1.5 bg-black/80 border border-zinc-700 text-zinc-300 hover:border-white hover:text-white px-3.5 py-1.5 rounded-full font-black uppercase tracking-widest text-[9px] transition-all cursor-pointer"
              >
                <User className="w-3 h-3 text-[#fe9a00]" /> My Profile
              </button>
            )}
          </div>
        ) : (
          isLoggedIn && (
            <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 sm:gap-1.5 pt-0 sm:pt-1">
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center gap-2 bg-zinc-950 border border-[#fe9a00]/50 px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(254,154,0,0.2)] cursor-default"
                  title={`Active Weekly Hypes (Rollover Cap: ${isSubscriber ? 10 : 5})`}
                >
                  <div
                    className="w-4 h-4 bg-[#fe9a00] animate-pulse drop-shadow-[0_0_5px_rgba(254,154,0,0.8)]"
                    style={iconMaskStyle}
                  />
                  <span className="text-white font-black text-sm leading-none pt-0.5">
                    {profileStats.hypes_remaining}
                  </span>
                  <span className="text-zinc-400 font-bold text-[9px] uppercase tracking-widest leading-none pt-0.5">
                    Active
                  </span>
                </div>

                {Number(profileStats.vaulted_hypes || 0) > 0 && (
                  <div
                    className="flex items-center gap-2 bg-gradient-to-r from-amber-950/90 via-yellow-900/50 to-amber-950/90 border border-yellow-300/80 px-3 py-1.5 rounded-full shadow-[0_0_18px_rgba(253,224,71,0.35)] cursor-default"
                    title="Vaulted Hypes (Uncapped & Never Expire!)"
                  >
                    <div
                      className="w-4 h-4 bg-gradient-to-t from-amber-400 via-yellow-200 to-white drop-shadow-[0_0_6px_rgba(253,224,71,0.9)]"
                      style={iconMaskStyle}
                    />
                    <span className="text-yellow-200 font-black text-sm leading-none pt-0.5">
                      +{profileStats.vaulted_hypes}
                    </span>
                    <span className="text-yellow-300/90 font-black text-[8px] uppercase tracking-widest leading-none pt-0.5">
                      Vaulted
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[9px] font-bold text-zinc-400 uppercase tracking-widest bg-black/60 px-2.5 py-1 rounded-full backdrop-blur-sm border border-zinc-800">
                <RefreshCw className="w-3 h-3 text-[#fe9a00]" />
                <span>Refills in {timeLeft}</span>
              </div>
            </div>
          )
        )}
      </div>

      <div className="max-w-6xl mx-auto relative pt-4 sm:pt-6">
        {!isReadOnlyViewer && (
          <>
            {isLoggedIn && <WinnerPrizeClaimBanner />}
            {isLoggedIn && (
              <HypeBoxProfileBanner
                userId={resolvedTargetUserId || authViewerId}
                onViewBinder={() => {
                  document
                    .getElementById('hype-haven-binder-root')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="mx-6 mb-5"
              />
            )}

            {/* 1. COMPACT USER HEADER */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 mb-6 px-6">
              <div
                className="relative group cursor-pointer"
                onClick={() => openEditor('frame')}
              >
                {renderAvatarWithFrame(userProfile.avatarUrl, userProfile.frameId)}
              </div>

              <div className="text-center sm:text-left pb-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2.5">
                  <button
                    onClick={() => openEditor('faves')}
                    className="flex items-center gap-2 bg-[#fe9a00] text-black px-5 py-1.5 rounded-full font-black uppercase tracking-widest text-[9.5px] hover:bg-white hover:scale-105 transition-all shadow-[0_0_15px_rgba(254,154,0,0.3)] cursor-pointer"
                  >
                    <Settings className="w-3 h-3" /> Edit Profile
                  </button>

                  {isLoggedIn && resolvedTargetUserId && (
                    <button
                      type="button"
                      onClick={() => setShowProfileShareModal(true)}
                      className="flex items-center gap-1.5 bg-zinc-900/90 border border-[#fe9a00]/60 text-[#fe9a00] hover:bg-[#fe9a00] hover:text-black px-4 py-1.5 rounded-full font-black uppercase tracking-widest text-[9.5px] transition-all shadow-lg cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Share Profile</span>
                    </button>
                  )}

                  {resolvedTargetUserId && (
                    <LikeButton
                      targetType="profile"
                      targetId={resolvedTargetUserId}
                      userId={authViewerId}
                      variant="pill"
                      label="Profile Likes"
                      onRequireAuth={onLoginClick}
                    />
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter drop-shadow-lg leading-none">
                  {userProfile.username}
                </h1>
                <p
                  className={`text-[11px] font-black uppercase tracking-widest mt-1.5 italic drop-shadow-md ${
                    isSubscriber ? 'text-purple-400' : 'text-zinc-400'
                  }`}
                >
                  {isSubscriber ? 'Premium Saturday AM+ Member' : 'Standard Member'}
                </p>
              </div>

              <div className="sm:ml-auto flex items-center justify-center gap-2.5 mt-2 sm:mt-0">
                {isLoggedIn ? (
                  <button
                    onClick={handleLogout}
                    className="bg-zinc-900 border border-zinc-700 text-white px-4 sm:px-5 py-2 rounded-full font-black uppercase tracking-widest text-[10px] hover:bg-red-600 hover:border-red-600 transition-all shadow-md cursor-pointer"
                  >
                    Logout
                  </button>
                ) : (
                  <button
                    onClick={onLoginClick}
                    className="bg-[#fe9a00] text-black px-6 py-2 rounded-full font-black uppercase tracking-widest text-[10px] hover:bg-white transition-all shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
                  >
                    Log In
                  </button>
                )}
                <button
                  onClick={() => onNavigate({ action: 'settings' })}
                  className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-700 p-2.5 rounded-full hover:border-white transition-colors group cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-zinc-400 group-hover:text-white" />
                </button>
              </div>
            </div>

            {/* 2. LEADERBOARD RANK & LIFETIME FANDOM TIER BANNER */}
            <div className="px-6 mb-5">
              <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 bg-gradient-to-r from-zinc-900/90 via-black/80 to-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 right-0 w-28 h-28 bg-[#fe9a00]/10 rounded-bl-full blur-2xl pointer-events-none" />

                <div className="flex items-center gap-3.5">
                  <div className="bg-[#fe9a00]/20 p-3.5 rounded-full border border-[#fe9a00]/50 shadow-[0_0_15px_rgba(254,154,0,0.3)]">
                    <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-[#fe9a00]" />
                  </div>
                  <div className="flex flex-col text-center sm:text-left">
                    <h3 className="text-zinc-400 font-bold uppercase tracking-widest text-[9px] mb-0.5">
                      Monthly Leaderboard Rank
                    </h3>
                    <div className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-[#fe9a00] drop-shadow-md leading-none">
                      <span>
                        {profileStats.rank === 'CREW' ? 'CREW' : `#${profileStats.rank}`}
                      </span>
                    </div>
                    <button
                      onClick={() => onNavigate({ action: 'leaderboard' })}
                      className="mt-1.5 w-max bg-zinc-800 hover:bg-[#fe9a00] hover:text-black text-white border border-zinc-700 hover:border-[#fe9a00] px-3.5 py-1 rounded-full text-[8.5px] font-black uppercase tracking-widest transition-all shadow mx-auto sm:mx-0 cursor-pointer"
                    >
                      View Leaderboard
                    </button>
                  </div>
                </div>

                <div className="w-full sm:w-1/2 flex flex-col border-t sm:border-t-0 sm:border-l border-zinc-800 pt-3.5 sm:pt-0 sm:pl-6 relative z-10">
                  <span className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest block mb-0.5">
                    Lifetime Fandom Tier
                  </span>
                  <h3 className="text-base sm:text-lg font-black uppercase tracking-widest italic text-[#fe9a00] drop-shadow-md leading-tight">
                    AM Super Fan <span className={currentTier.color}>| {currentTier.name}</span>
                  </h3>

                  <div className="relative h-2.5 w-full bg-zinc-900 rounded-full border border-zinc-800 overflow-hidden shadow-inner mt-2">
                    <div
                      className={`absolute top-0 left-0 h-full transition-all duration-1000 ease-out ${currentTier.bar} shadow-[0_0_10px_rgba(255,255,255,0.3)]`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  {nextTier ? (
                    <div className="flex justify-between items-center mt-1.5">
                      {nextTier.isLocked ? (
                        <span
                          className="text-[8.5px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors"
                          onClick={() => {
                            const cfg = {
                              title: 'Rank Capped',
                              message:
                                'Free users are capped at the Glint rank. Subscribe to Saturday AM+ to unlock Flare and beyond!'
                            };
                            if (onUpsell) onUpsell(cfg);
                            else setUpsellConfig(cfg);
                          }}
                        >
                          <Lock className="w-3 h-3 text-[#fe9a00]" /> Max Free Rank
                          <span className="text-[#fe9a00] border-l border-zinc-700 pl-1.5 ml-0.5">
                            Subscribe to Level Up
                          </span>
                        </span>
                      ) : (
                        <span className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest">
                          {Math.round(progressPercent)}% to{' '}
                          <span className={`${nextTier.color} ${nextTier.glow || ''} font-black`}>
                            {nextTier.name}
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-center mt-1.5">
                      <span className="text-[8.5px] font-black text-[#fe9a00] uppercase tracking-widest">
                        Max Rank Achieved
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. CONSOLIDATED 2-COLUMN DASHBOARD */}
            <div className="px-6 mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between">
                  <div className="grid grid-cols-5 gap-2 h-full">
                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <div
                          className="w-5 h-5 sm:w-6 sm:h-6 bg-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]"
                          style={iconMaskStyle}
                        />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {profileStats.total_hypes.toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Hypes
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]" />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {(profileStats.total_likes || 0).toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Likes
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <img
                          src={APP_ICONS.QUICK_REACT}
                          alt="Reacts"
                          className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]"
                        />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {profileStats.quick_reacts.toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Comments
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]" />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {profileStats.chapters_read.toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Chapters
                        </span>
                      </div>
                    </div>

                    <div
                      className={`flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border relative overflow-hidden shadow-lg ${
                        isSubscriber ? 'border-[#fe9a00]/40' : 'border-zinc-800 opacity-60'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 relative z-10 ${
                          isSubscriber
                            ? 'bg-[#fe9a00]/15 border border-[#fe9a00]/35'
                            : 'bg-zinc-800/80 border border-zinc-700'
                        }`}
                      >
                        <Award
                          className={`w-5 h-5 sm:w-6 sm:h-6 ${
                            isSubscriber
                              ? 'text-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]'
                              : 'text-zinc-500'
                          }`}
                        />
                      </div>
                      <div className="relative z-10">
                        <span className="block text-sm sm:text-base font-black text-white leading-tight">
                          {isSubscriber ? 'Active' : 'Free'}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          PLUS
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-zinc-900/65 backdrop-blur-md border border-zinc-800/90 rounded-2xl p-3.5 flex flex-col justify-between shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 text-white">
                      <Star className="w-3.5 h-3.5 text-[#fe9a00]" /> Top 5 Fave Series
                    </h3>
                    <button
                      type="button"
                      onClick={() => openEditor('faves')}
                      className="text-[8.5px] font-black uppercase tracking-widest text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                    >
                      Edit Slots
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {[0, 1, 2, 3, 4].map(index => {
                      const slug = userProfile.topFive[index];
                      const matchedSeries = slug
                        ? displaySeriesList.find((s: any) => s.slug === slug)
                        : null;

                      return (
                        <React.Fragment key={index}>
                          {matchedSeries
                            ? renderMiniCard(
                                slug!,
                                false,
                                () => openEditor('faves', index),
                                true
                              )
                            : renderEmptySlot(() => openEditor('faves', index), true)}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. EQUIPPED CARD SKIN SHOWCASE + 3D DRUM ROLODEX */}
            <CardSkinRolodexSection
              skins={rolodexOwnedSkins}
              equippedSkinUrl={userProfile.cardSkin || saturdayWhiteDefaultUrl}
              isReadOnlyViewer={false}
              ownerUsername={userProfile.username}
              onConfirmEquip={handleConfirmEquipRolodexSkin}
              onOpenFlexCard={() => {
                if (!isLoggedIn) {
                  if (onLoginClick) onLoginClick();
                  return;
                }
                setShowFlexCard(true);
              }}
            />

            {/* 5. PRIMARY HYPE CARD & STORE CTAs */}
            <div className="flex flex-col items-center justify-center w-full mt-4 mb-6 px-6 gap-3">
              <div className="relative group w-full sm:w-auto flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => {
                    if (!isLoggedIn) {
                      if (onLoginClick) onLoginClick();
                      return;
                    }
                    setShowFlexCard(true);
                  }}
                  className="flex items-center justify-center gap-3.5 bg-white text-black px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#fe9a00] hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.35)] w-full sm:w-max cursor-pointer"
                >
                  <CreditCard className="w-5 h-5" />
                  <span>Flex Your Hype Card</span>
                </button>

                <button
                  onClick={() => onNavigate({ action: 'shop' })}
                  className="flex items-center justify-center gap-3 bg-zinc-900 border border-[#fe9a00]/60 text-[#fe9a00] px-7 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#fe9a00] hover:text-black transition-all shadow-[0_0_20px_rgba(254,154,0,0.2)] w-full sm:w-max cursor-pointer"
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>Booster Packs &amp; Bundles</span>
                </button>
              </div>

              {isLoggedIn && (
                <button
                  onClick={() => onNavigate({ action: 'sub' })}
                  className="flex items-center gap-3 bg-zinc-900 border border-zinc-700 text-zinc-300 px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:border-[#fe9a00] hover:text-[#fe9a00] transition-all shadow w-max mx-auto cursor-pointer"
                >
                  <Key className="w-4 h-4" /> Redeem Upgrade / Bundle Code
                </button>
              )}
            </div>
          </>
        )}

        {/* 6. HYPE HAVEN ADVENTURER PLATE */}
        <HypeHavenBinder
          isLoggedIn={isLoggedIn}
          isSubscriber={isSubscriber}
          isReadOnlyViewer={isReadOnlyViewer}
          targetUserId={resolvedTargetUserId}
          viewerUserId={authViewerId}
          ownerUsername={userProfile.username}
          ownerAvatarNode={renderAvatarWithFrame(
            userProfile.avatarUrl,
            userProfile.frameId,
            'w-12 h-12 sm:w-14 sm:h-14',
            'w-6 h-6'
          )}
          ownerAvatarUrl={userProfile.avatarUrl}
          ownerStats={profileStats}
          rolodexSkins={rolodexOwnedSkins}
          unlockedSkins={userProfile.unlockedSkins}
          equippedSkinUrl={userProfile.cardSkin || saturdayWhiteDefaultUrl}
          collectedAvatars={visibleLoadoutAvatars}
          unlockedAvatarIdsOrUrls={userProfile.unlockedAvatars}
          equippedAvatarUrl={userProfile.avatarUrl}
          onConfirmEquipAvatar={handleConfirmEquipHavenAvatar}
          initialHavenBgUrl={havenBgUrl}
          onUpsell={cfg => {
            if (onUpsell) onUpsell(cfg);
            else setUpsellConfig(cfg);
          }}
          onNavigate={onNavigate}
          onLoginClick={onLoginClick}
        />
      </div>

      {upsellConfig && (
        <div
          className="fixed inset-0 z-[500] bg-black/90 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in"
          onClick={() => setUpsellConfig(null)}
        >
          <div
            className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl w-full max-w-sm flex flex-col items-center text-center shadow-2xl relative"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setUpsellConfig(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(254,154,0,0.2)]">
              <Lock className="w-8 h-8 text-[#fe9a00]" />
            </div>
            <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
              {upsellConfig.title}
            </h2>
            <p className="text-zinc-400 text-xs font-bold leading-relaxed mb-8">
              {upsellConfig.message}
            </p>
            <button
              onClick={() => {
                setUpsellConfig(null);
                onNavigate({ action: 'sub' });
              }}
              className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3.5 rounded-xl hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
            >
              {isStarterPromoActive
                ? 'Get Hype Starter Bundle ($9.99 Yr 1)'
                : 'Upgrade to PLUS ($1.99/mo)'}
            </button>
          </div>
        </div>
      )}

      {isEditing && !isReadOnlyViewer && (
        <div className="fixed inset-0 z-[300] bg-black/95 flex flex-col items-center justify-center p-4 sm:p-6 pb-[120px] sm:pb-[140px] backdrop-blur-md">
          <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col max-h-[calc(100dvh-120px)] sm:max-h-[calc(100dvh-140px)] overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-zinc-800 bg-black">
              <h2 className="text-xl font-black italic uppercase tracking-wider text-[#fe9a00]">
                Customize Loadout
              </h2>
              <button
                onClick={() => setIsEditing(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex border-b border-zinc-800 overflow-x-auto no-scrollbar flex-shrink-0 bg-black">
              <button
                onClick={() => {
                  setActiveTab('faves');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'faves'
                    ? 'bg-zinc-800 text-[#fe9a00]'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Top 5
              </button>
              <button
                onClick={() => {
                  setActiveTab('art');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'art'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Avatar Art
              </button>
              <button
                onClick={() => {
                  setActiveTab('frame');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'frame'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Border Frame
              </button>
              <button
                onClick={() => {
                  setActiveTab('card');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'card'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-white'
                } flex items-center justify-center gap-1`}
              >
                Hype Card
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-black/40 no-scrollbar">
              {activeTab === 'faves' && (
                <div className="space-y-6">
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-2">
                    Equip your favorite series to your profile slots
                  </p>
                  <div className="flex gap-4 overflow-x-auto pb-4 pt-2 no-scrollbar">
                    {[0, 1, 2, 3, 4].map(index => {
                      const slug = tempProfile.topFive[index];
                      const isSelected = selectingSlot === index;
                      const isValidSeries =
                        slug && displaySeriesList.some((s: any) => s.slug === slug);

                      return (
                        <div
                          key={index}
                          className={`relative transition-transform flex-shrink-0 ${
                            isSelected ? 'scale-110 z-10' : ''
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#fe9a00] animate-bounce shadow-[0_0_10px_#fe9a00]" />
                          )}
                          {isValidSeries
                            ? renderMiniCard(slug, true, () => setSelectingSlot(index))
                            : renderEmptySlot(() => setSelectingSlot(index))}
                        </div>
                      );
                    })}
                  </div>

                  {selectingSlot !== null && (
                    <div className="bg-zinc-900 border border-zinc-700 p-4 rounded-xl mt-4 animate-fade-in-up shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
                      <div className="flex justify-between items-center mb-4 border-b border-zinc-800 pb-3">
                        <h4 className="text-[#fe9a00] text-[10px] font-black uppercase tracking-widest">
                          Select Series for Slot {selectingSlot + 1}
                        </h4>
                        <button
                          onClick={() => {
                            const newLoadout = [...tempProfile.topFive];
                            newLoadout[selectingSlot] = null;
                            setTempProfile({ ...tempProfile, topFive: newLoadout });
                            setSelectingSlot(null);
                          }}
                          className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:text-red-400 border border-red-900/30 px-3 py-1.5 rounded transition-colors bg-red-900/10 hover:bg-red-900/30 cursor-pointer"
                        >
                          Clear Slot
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[30vh] sm:max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                        {displaySeriesList.map((s: any) => {
                          const isCurrentlyInThisSlot = tempProfile.topFive[selectingSlot] === s.slug;
                          const isAlreadyEquipped = tempProfile.topFive.includes(s.slug);

                          return (
                            <div
                              key={s.slug}
                              onClick={() => handleSelectSeriesForSlot(s.slug)}
                              className={`relative rounded overflow-hidden cursor-pointer group border flex items-center gap-2 p-1.5 transition-all ${
                                isCurrentlyInThisSlot
                                  ? 'border-[#fe9a00] bg-zinc-800'
                                  : 'border-zinc-800 hover:border-[#fe9a00] bg-black hover:bg-zinc-900'
                              }`}
                            >
                              <img
                                src={s.cover_url}
                                loading="lazy"
                                className="w-8 h-12 object-cover rounded-sm border border-zinc-800"
                                alt="cover"
                              />
                              <span className="text-[9px] font-bold text-white uppercase leading-tight tracking-wider pr-1">
                                {s.title}
                              </span>
                              {isAlreadyEquipped && !isCurrentlyInThisSlot && (
                                <span className="absolute top-1 right-1 bg-[#fe9a00] text-black text-[7px] font-black uppercase px-1 rounded">
                                  Equipped
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'card' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">
                      Default Skins + Your Unlocked Hype Box &amp; Bundle Skins
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        onNavigate({ action: 'shop' });
                      }}
                      className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <ShoppingBag className="w-3 h-3" /> Visit Store for More Skins
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {visibleLoadoutSkins.map((skin: any) => {
                      const isBuiltInDefault = isDefaultBuiltInSkin(skin);
                      const isFreeStore = isFreeStoreSkin(skin);
                      const isUnlockedInVault =
                        isBuiltInDefault ||
                        (userProfile.unlockedSkins || []).includes(String(skin.id)) ||
                        (userProfile.unlockedSkins || []).includes(String(skin.image_url)) ||
                        userProfile.cardSkin === skin.image_url;

                      const effectiveSelectedSkin =
                        tempProfile.cardSkin || saturdayWhiteDefaultUrl;
                      const isSelected = effectiveSelectedSkin === skin.image_url;

                      return (
                        <div
                          key={skin.id}
                          onClick={() => {
                            if (!isUnlockedInVault) {
                              setIsEditing(false);
                              onNavigate({ action: 'shop' });
                              return;
                            }
                            setTempProfile({ ...tempProfile, cardSkin: skin.image_url });
                          }}
                          className={`relative cursor-pointer rounded-xl overflow-hidden aspect-[1.58] border-2 transition-all ${
                            isSelected
                              ? 'border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)] scale-105'
                              : 'border-zinc-800 hover:border-[#fe9a00]/50'
                          }`}
                        >
                          <img
                            src={skin.image_url}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover opacity-85"
                            alt={skin.name}
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 hover:opacity-100 transition-opacity">
                            <span className="text-[10px] font-black uppercase tracking-widest text-white text-center px-2">
                              {skin.name}
                            </span>
                          </div>

                          {isBuiltInDefault && (
                            <span className="absolute top-1.5 left-1.5 z-20 bg-zinc-900/90 text-zinc-200 text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                              Default
                            </span>
                          )}

                          {!isUnlockedInVault && (
                            <div className="absolute inset-0 bg-black/65 backdrop-blur-[1px] flex flex-col items-center justify-center z-10 gap-1 p-2 text-center">
                              <ShoppingBag className="w-5 h-5 text-[#fe9a00]" />
                              <span className="text-[8px] font-black uppercase tracking-widest text-black bg-[#fe9a00] px-2 py-0.5 rounded">
                                {isFreeStore ? 'Claim Free in Store' : 'Unlock in Store'}
                              </span>
                            </div>
                          )}

                          {isNewItem(skin.created_at) && (
                            <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                              NEW!
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'art' && (
                <>
                  <div className="flex items-center justify-center mb-6">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-zinc-900 flex items-center justify-center border-2 border-[#fe9a00]/40 shadow-xl">
                      {tempProfile.avatarUrl ? (
                        <img
                          src={tempProfile.avatarUrl}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-12 h-12 text-zinc-500" />
                      )}
                    </div>
                  </div>
                  <p className="text-[10px] text-center text-zinc-400 uppercase tracking-widest font-bold mb-5">
                    Free Starters + Your Unlocked Hype Box, Bundle &amp; Contest Avatars
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    <div
                      onClick={() => setTempProfile({ ...tempProfile, avatarUrl: '' })}
                      className={`relative cursor-pointer rounded-full p-1 transition-all ${
                        !tempProfile.avatarUrl
                          ? 'bg-[#fe9a00] scale-110 shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                          : 'hover:bg-zinc-700'
                      }`}
                    >
                      <div className="w-full aspect-square bg-zinc-800 rounded-full border-2 border-black flex items-center justify-center">
                        <User className="w-8 h-8 text-zinc-500" />
                      </div>
                    </div>
                    {visibleLoadoutAvatars.map((avatar: any) => {
                      const url = String(avatar.image_url || '');
                      const isUnlockedExclusive =
                        (userProfile.unlockedAvatars || []).includes(url) ||
                        (userProfile.unlockedAvatars || []).includes(String(avatar.id));
                      const isPlusPerk =
                        String(avatar.tier || '').toLowerCase() === 'premium' ||
                        plusPerkAvatarUrls.has(url);

                      return (
                        <div
                          key={avatar.id || url}
                          onClick={() =>
                            setTempProfile({ ...tempProfile, avatarUrl: avatar.image_url })
                          }
                          className={`relative cursor-pointer rounded-full p-1 transition-all ${
                            tempProfile.avatarUrl === avatar.image_url
                              ? 'bg-[#fe9a00] scale-110 shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                              : 'hover:bg-zinc-700'
                          }`}
                        >
                          <img
                            src={avatar.image_url}
                            loading="lazy"
                            alt={avatar.name}
                            className="w-full aspect-square object-cover rounded-full border-2 border-black"
                          />
                          {isUnlockedExclusive ? (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 bg-[#fe9a00] text-black text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-black whitespace-nowrap pointer-events-none">
                              EXCLUSIVE
                            </div>
                          ) : isPlusPerk ? (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 bg-purple-500 text-white text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-black whitespace-nowrap pointer-events-none">
                              PLUS
                            </div>
                          ) : null}
                          {isNewItem(avatar.created_at) && (
                            <div className="absolute top-0 right-0 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1 py-0.5 rounded-full shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                              NEW!
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {activeTab === 'frame' && (
                <>
                  <div className="flex items-center justify-center mb-8">
                    {renderAvatarWithFrame(
                      tempProfile.avatarUrl,
                      tempProfile.frameId,
                      'w-24 h-24 sm:w-32 sm:h-32'
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    <div
                      onClick={() => setTempProfile({ ...tempProfile, frameId: '' })}
                      className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                        !tempProfile.frameId
                          ? 'bg-zinc-800 border-2 border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                          : 'bg-black border border-zinc-800 hover:border-zinc-500'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-zinc-700 mb-2 flex items-center justify-center">
                        <X className="w-6 h-6 text-zinc-500" />
                      </div>
                      <span className="text-[9px] font-black uppercase text-zinc-400">None</span>
                    </div>
                  </div>

                  {/* UNLOCKED EXCLUSIVE / HYPE BOX FRAMES */}
                  {unlockedExclusiveFrames.length > 0 && (
                    <>
                      <div className="mt-8 mb-4 border-b border-zinc-800 pb-2">
                        <h3 className="text-sm font-black uppercase tracking-widest text-yellow-300 flex items-center gap-2">
                          <Gift className="w-4 h-4" /> Unlocked Exclusive Frames
                        </h3>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                        {unlockedExclusiveFrames.map((f: any) => (
                          <div
                            key={f.id}
                            onClick={() => setTempProfile({ ...tempProfile, frameId: f.id })}
                            className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                              tempProfile.frameId === f.id
                                ? 'bg-zinc-800 border-2 border-yellow-300 shadow-[0_0_15px_rgba(250,204,21,0.45)]'
                                : 'bg-black border border-yellow-400/40 hover:border-yellow-300'
                            }`}
                          >
                            <div className="relative flex items-center justify-center w-12 h-12 mb-2 flex-shrink-0">
                              <div
                                className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                                style={{
                                  border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                                  boxShadow:
                                    f.glow_color !== 'transparent'
                                      ? `0 0 10px ${f.glow_color}`
                                      : 'none'
                                }}
                              />
                              <RenderFrameAnimations
                                anim={f.animation_style}
                                color={f.border_color}
                                imageUrl={f.image_url}
                                frameScale={f.frame_scale}
                              />
                            </div>
                            <span className="text-[9px] font-black text-white uppercase text-center leading-tight line-clamp-1">
                              {f.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* PLUS MEMBER FRAMES */}
                  <div className="mt-8 mb-4 border-b border-zinc-800 pb-2">
                    <h3 className="text-sm font-black uppercase tracking-widest text-purple-400 flex items-center gap-2">
                      <Award className="w-4 h-4" /> PLUS Member Frames
                    </h3>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    {vaultFrames
                      .filter((f: any) => f.tier === 'Premium')
                      .map((f: any) => {
                        const ownsDirectly =
                          isSubscriber ||
                          String(userProfile.frameId) === String(f.id) ||
                          (userProfile.unlockedFrames || []).includes(String(f.id));
                        return (
                          <div
                            key={f.id}
                            onClick={() => {
                              if (!ownsDirectly) {
                                setUpsellConfig({
                                  title: 'PLUS Member Frame',
                                  message:
                                    'Animated PLUS Border Frames are unlocked for Saturday AM+ subscribers! Upgrade to equip this frame.'
                                });
                                return;
                              }
                              setTempProfile({ ...tempProfile, frameId: f.id });
                            }}
                            className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                              tempProfile.frameId === f.id
                                ? 'bg-zinc-800 border-2 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                                : 'bg-black border border-purple-900/30 hover:border-purple-500'
                            }`}
                          >
                            <div className="relative flex items-center justify-center w-12 h-12 mb-2 flex-shrink-0">
                              <div
                                className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                                style={{
                                  border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                                  boxShadow:
                                    f.glow_color !== 'transparent'
                                      ? `0 0 10px ${f.glow_color}`
                                      : 'none'
                                }}
                              />
                              <RenderFrameAnimations
                                anim={f.animation_style}
                                color={f.border_color}
                                imageUrl={f.image_url}
                                frameScale={f.frame_scale}
                              />
                            </div>

                            <span className="text-[9px] font-black text-white uppercase text-center leading-tight line-clamp-1">
                              {f.name}
                            </span>

                            {!ownsDirectly && (
                              <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center z-20 rounded-xl">
                                <Lock className="w-5 h-5 text-zinc-400" />
                              </div>
                            )}
                            {isNewItem(f.created_at) && (
                              <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                                NEW!
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  {/* BASIC FREE FRAMES */}
                  <div className="mt-8 mb-4 border-b border-zinc-800 pb-2">
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                      <User className="w-4 h-4" /> Basic Frames
                    </h3>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    {vaultFrames
                      .filter((f: any) => f.tier !== 'Premium' && f.tier !== 'Exclusive')
                      .map((f: any) => (
                        <div
                          key={f.id}
                          onClick={() => setTempProfile({ ...tempProfile, frameId: f.id })}
                          className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                            tempProfile.frameId === f.id
                              ? 'bg-zinc-800 border-2 border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                              : 'bg-black border border-zinc-800 hover:border-zinc-500'
                          }`}
                        >
                          <div className="relative flex items-center justify-center w-12 h-12 mb-2 flex-shrink-0">
                            <div
                              className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                              style={{
                                border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                                boxShadow:
                                  f.glow_color !== 'transparent'
                                    ? `0 0 10px ${f.glow_color}`
                                    : 'none'
                              }}
                            />
                            <RenderFrameAnimations
                              anim={f.animation_style}
                              color={f.border_color}
                              imageUrl={f.image_url}
                              frameScale={f.frame_scale}
                            />
                          </div>

                          <span className="text-[9px] font-black text-white uppercase text-center leading-tight line-clamp-1">
                            {f.name}
                          </span>
                          {isNewItem(f.created_at) && (
                            <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                              NEW!
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-6 border-t border-zinc-800 bg-black">
              <button
                onClick={saveProfile}
                className="w-full py-4 bg-[#fe9a00] text-black font-black uppercase tracking-widest rounded hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
              >
                Save &amp; Equip Loadout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```
