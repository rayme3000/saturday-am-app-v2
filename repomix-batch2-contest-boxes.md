This file is a merged representation of a subset of the codebase, containing specifically included files, combined into a single document by Repomix.
The content has been processed where content has been compressed (code blocks are separated by ⋮---- delimiter).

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
- Only files matching these patterns are included: src/**/*Leaderboard*, src/**/*Prize*, src/**/*Contest*, src/**/*HypeBox*, src/**/*Inbox*, src/**/*Booster*
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Content has been compressed - code blocks are separated by ⋮---- delimiter
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    HypeBoxStudioTab.tsx
    LeaderboardPrizeManager.tsx
  Components/
    BoosterPackStoreShelf.tsx
    PrizeNotificationDot.tsx
  MainViews/
    Leaderboard.tsx
  VirtualProfile/
    HypeBoxProfileBanner.tsx
    WinnerPrizeClaimBanner.tsx
```

# Files

## File: src/AmCommandCenter/HypeBoxStudioTab.tsx
```typescript
import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  Users,
  Rocket,
  Edit3,
  Trash2,
  Send,
  Loader2,
  X,
  Play,
  Package,
  CheckCircle2,
  RotateCw,
  Copy,
  Check,
  TestTube2,
  CalendarClock,
  Plus,
  Minus,
  Volume2,
  VolumeX,
  Scissors,
  Percent,
  Dice5,
  Tag,
  Ticket,
  ExternalLink,
  BookmarkPlus
} from 'lucide-react';
import { supabase } from '../supabase';
import {
  TradingCardPackOpener,
  FoilPackWrapperVisual,
  parseWrapperUrlCrop,
  buildWrapperUrlWithCrop,
  normalizeRarity,
  type CardRarity,
  type TradingCardItem
} from '../Components/TradingCardPackOpener';
import {
  GoldHypeFlameEmblem,
  MangaCrateSlashStage,
  hypeBoxSfx
} from '../VirtualProfile/HypeBoxProfileBanner';
import { HypeCardSkinVisual } from '../VirtualProfile/CardSkinRolodexSection';
import {
  GraphicAssetLibraryPicker,
  saveGraphicAssetRecord
} from '../Components/GraphicAssetLibraryPicker';
import {
  CollectablesDeployModal,
  type VaultDeployTarget
} from './CollectablesDeployModal';
⋮----
// Keep 3D Tankōbons hidden & unpullable until official public unveil
⋮----
// Per-user RNG Guaranteed Slot Tokens (resolved fresh on unseal in claim_hype_box_inbox_item!)
⋮----
type PoolCatKey = 'cards' | 'avatars' | 'skins' | 'hypes';
type RarityOddKey = 'odds_common' | 'odds_rare' | 'odds_ultra_rare';
type AddItemType = 'hypes' | 'pack' | 'skin' | 'avatar' | 'card' | 'promo';
⋮----
function isPlayableNonMysteryCard(c: any): boolean
⋮----
function isoToLocalDatetimeInput(iso?: string | null): string
⋮----
const pad = (n: number) =>
⋮----
function localDatetimeInputToIso(localVal: string): string | null
⋮----
function buildFutureLocalInput(daysFromNow: number): string
⋮----
function autoBalancePercentages<K extends string>(
  current: Record<K, number>,
  activeKeys: K[],
  changedKey: K,
  rawNextVal: number
): Record<K, number>
⋮----
function rebalanceActivePoolCategories(
  flags: Record<PoolCatKey, boolean>,
  curWeights: Record<PoolCatKey, number>
): Record<PoolCatKey, number>
⋮----
const CompactCrateBadge: React.FC<{
  customArtUrl?: string | null;
}> = ({ customArtUrl }) =>
⋮----
interface BoxFormState {
  title: string;
  subtitle: string;
  sender_message: string;
  box_skin: 'holiday' | 'contest' | 'maintenance' | 'creator';
  custom_box_image_url: string;
  single_card_wrapper_url: string;

  expiration_mode: 'exact_date' | 'never';
  claim_expires_local: string;

  selected_pack_ids: string[];
  selected_card_ids: string[];
  selected_skin_urls: string[];
  selected_avatar_urls: string[];
  selected_book_ids: string[];

  fixed_vaulted_hypes: number;
  fixed_discount_code: string;
  fixed_discount_label: string;
  discount_shop_url: string;

  random_rolls_count: number;
  pool_include_cards: boolean;
  pool_include_avatars: boolean;
  pool_include_skins: boolean;
  pool_include_hypes: boolean;
  pool_include_books: boolean;

  pool_weight_cards: number;
  pool_weight_avatars: number;
  pool_weight_skins: number;
  pool_weight_hypes: number;

  pool_hypes_min: number;
  pool_hypes_max: number;

  pool_card_set_name: string;
  odds_common: number;
  odds_rare: number;
  odds_ultra_rare: number;
}
⋮----
export const HypeBoxStudioTab: React.FC<{
  Dropzone?: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) =>
⋮----
// Unified Guaranteed Item Adder bar state
⋮----
// Send Drop Modal State
⋮----
// Admin Test Open Simulation State
⋮----
const handleSaveSingleWrapperToLibrary = async (rawWrapperUrl: string, customName?: string) =>
⋮----
const handleTogglePoolCategory = (cat: PoolCatKey, checked: boolean) =>
⋮----
const handleChangeCategoryWeight = (changedCat: PoolCatKey, rawNextVal: number) =>
⋮----
const handleSplitCategoryWeightsEvenly = () =>
⋮----
const handleChangeRarityOdd = (changedKey: RarityOddKey, rawNextVal: number) =>
⋮----
const handleAddGuaranteedItemToBox = () =>
const applyPreset = (
    preset:
      | 'new_year_free'
      | 'new_year_plus'
      | 'contest_1_2_ultra'
      | 'contest_3_random_10'
      | 'contest_4_5'
      | 'downtime'
  ) =>
⋮----
const handleLaunchTestOpen = (boxOrDraft: any) =>
⋮----
const handleSlashSimulatedBox = async () =>
⋮----
const handleLaunchSimulatedSingleCardRip = (cardReward: any, rewardIdx: number) =>
⋮----
const handleLaunchSimulatedNestedPack = (packReward: any, rewardIdx: number) =>
⋮----
const handleSaveHypeBox = async (e: React.FormEvent) =>
⋮----
const openDispatchModalForBox = (hb: any) =>
⋮----
const resolveDispatchExpirationArgs = () =>
⋮----
const handleSearchDispatchUsers = async (
    q: string,
    filterOverride: 'all' | 'creators' | 'users' = dispatchFilter
  ) =>
⋮----
const handleSendTestToMyInbox = async () =>
⋮----
const handleExecuteHypeBoxDispatch = async () =>
⋮----
{/* ADMIN TEST OPEN ANIMATION MODAL (STAYS OPEN ACROSS MULTIPLE PACK RIPS!) */}
⋮----
{/* SEND DROP MODAL (ISOLATED FROM ADMIN DIRTY-CHECK BUBBLING & BROWSER AUTOFILL) */}
⋮----
{/* TOP HEADER + TEST OPEN BUTTON */}
⋮----
{/* QUICK START PRESETS (STARTER BUNDLE MOVED TO STORE MANAGER) */}
⋮----
{/* BOX BUILDER FORM */}
⋮----
{/* STEP 1 — BOX LABEL, WRAPPER LIBRARY & CLAIM EXPIRATION */}
⋮----
{/* SINGLE-CARD FOIL WRAPPER ARTWORK + REUSABLE WRAPPER LIBRARY */}
⋮----
{/* CLAIM EXPIRATION PICKER */}
⋮----
{/* STEP 2 — UNIFIED BOX CONTENTS & DROP SLOTS */}
⋮----
{/* 2.1 LIVE UNIFIED BOX CONTENTS TRAY */}
⋮----
{/* 2.2 UNIFIED "+ ADD GUARANTEED ITEM" BAR */}
⋮----
{/* 2.3 MYSTERY ROLL POOL & AUTO-CALCULATING ODDS */}
⋮----
{/* SAVED HYPE BOXES LIST */}
```

## File: src/Components/BoosterPackStoreShelf.tsx
```typescript
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sparkles, Info, X, ShieldCheck, Loader2, Flame, Layers, Crown, Zap } from 'lucide-react';
import { supabase } from '../supabase';
import { isStagingEnvironment } from '../stagingFlag';
import { DEV_CUT_PERCENT } from '../referralAttribution';
import {
  FoilPackWrapperVisual,
  TradingCardPackOpener,
  normalizeRarity,
  type CardRarity,
  type TradingCardItem
} from './TradingCardPackOpener';
⋮----
export const getLocalOwnedCardsKey = (userId: string) =>
⋮----
export const readLocalOwnedCards = (
  userId?: string | null
): Record<string, { pull_count: number; first_pulled_at: string }> =>
⋮----
export const writeLocalOwnedCards = (
  userId: string,
  map: Record<string, { pull_count: number; first_pulled_at: string }>
) =>
⋮----
const isPackLaunchBoostLive = (pk: any): boolean =>
⋮----
const resolveEffectivePackOdds = (
  pk: any
): { slot3RareOdds: number; slot4UltraOdds: number; launchBoostActive: boolean } =>
⋮----
const resolveEffectivePackPrice = (
  pk: any,
  isPlusSubscriber = false
): {
  price: number;
  normalPrice: number | null;
  plusPrice: number;
  hasPlusDiscountActive: boolean;
  isHiddenBySchedule: boolean;
} =>
⋮----
interface BoosterPackStoreShelfProps {
  activeCategory?: string;
  searchQuery?: string;
  onLoginClick?: () => void;
  onNavigate?: (dest: any) => void;
}
⋮----
export const BoosterPackStoreShelf: React.FC<BoosterPackStoreShelfProps> = ({
  activeCategory = 'all',
  searchQuery = '',
  onLoginClick,
  onNavigate
}) =>
⋮----
const resolveActiveAuthUser = async () =>
⋮----
const handleBuyBoosterPack = async (pack: any) =>
⋮----
const handleStagingTestPull = async (pack: any) =>
⋮----
{/* SET PROGRESS + AUTO-SYNCED ULTRA PITY BAR */}
⋮----
{/* AUTO-SYNCED PUBLIC ODDS, SET SIZE, PITY & DUPLICATE RULES MODAL */}
```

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
⋮----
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
⋮----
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
⋮----
interface ClaimedPromoVoucher {
  id: string;
  code: string;
  label: string;
  sourceTitle: string;
  claimedAt: string;
  shopUrl: string;
}
⋮----
interface ReceiptState {
  inboxId: string;
  title: string;
  alreadyClaimed: boolean;
  totalHypesGranted: number;
  rewards: GrantedReward[];
}
⋮----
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
⋮----
interface ActiveStorePackRipState extends SinglePackRipEntry {
  queuedPackRips: SinglePackRipEntry[];
}
⋮----
type NonPackRevealStep = {
  kind: 'item';
  reward: GrantedReward;
};
⋮----
interface HypeBoxProfileBannerProps {
  userId: string | null;
  onViewBinder?: () => void;
  className?: string;
}
⋮----
export const HYPE_BOX_CUSTOM_SFX_URLS: {
  crateChargeAndBurst?: string;
  itemSpotlight?: string;
} = {
⋮----
const LOCAL_VOUCHER_CACHE_KEY = (uid: string) =>
⋮----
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
}) =>
⋮----
function saveVoucherToOwnerLocalCache(uid: string | null, voucher: ClaimedPromoVoucher)
⋮----
function readVouchersFromOwnerLocalCache(uid: string | null): ClaimedPromoVoucher[]
⋮----
function recordUnseenCardsForOwner(uid: string | null, rewards: GrantedReward[])
⋮----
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
⋮----
// ============================================================================
// CRISP KATANA SEAM SLASH + MECHANICAL VAULT UNSEAL + SHIMMER CHORD SFX ENGINE
// ============================================================================
class HypeBoxSfxEngine
⋮----
private ctx: AudioContext | null = null
public muted: boolean = false
private lastSeamTickPct: number = -15
⋮----
private ensureCtx(): AudioContext | null
⋮----
private playCustomUrl(url?: string, vol = 0.9): boolean
⋮----
public resetSeamTracker()
⋮----
private makeNoiseBuffer(ctx: AudioContext, durationSec: number, decayPow = 1.8): AudioBuffer
⋮----
public playSeamChargeTick(pct: number)
⋮----
public playCrateUnsealSequence()
⋮----
// 1. Crisp Katana Blade Whip Across the Golden Seam (t = 0.0s)
⋮----
// 2. Smooth Harmonic Energy Charge Swell (t = 0.04s -> 0.36s)
⋮----
// 3. Vault Seal Pop + Warm Sub Bass Impact + Shimmering Bell Chord (t = 0.34s)
⋮----
public playItemRevealChime(highEnergy = false)
⋮----
export const hypeBoxSfx = new HypeBoxSfxEngine();
⋮----
// ============================================================================
// 60FPS GPU-ACCELERATED 3D GOLD & OBSIDIAN HYPE BOX STAGE (SILKY FOIL-GRADE RIP!)
// ============================================================================
export const MangaCrateSlashStage: React.FC<{
  skinId: string;
  stage: 'sealed' | 'charging' | 'bursting' | 'slashing' | 'revealed';
  customArtUrl?: string | null;
  onSlash: () => void;
}> = ({ skinId, stage, customArtUrl, onSlash }) =>
⋮----
const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
// Static GPU-friendly metallic 24K gold border (no per-frame background-position CPU repaints!)
⋮----
{/* Soft Warm Golden Ambient Halo */}
⋮----
{/* UNSEAL SUNBURST RAYS + DUAL CONCENTRIC SHOCKWAVES + 16 GOLDEN EMBERS */}
⋮----
{/* OUTER IDLE FLOAT / CHARGE TREMOR LAYER (Separated from 3D pointer tilt so transforms never collide!) */}
⋮----
{/* INNER 3D INTERACTIVE POINTER TILT STAGE */}
⋮----
{/* ==================== TOP VAULT LID HALF ==================== */}
⋮----
{/* Interactive Cursor-Tracking Gold Foil Specular Glare */}
⋮----
{/* Attached Top-Lip Gold Seam Segments (Fly upward WITH the lid on burst!) */}
⋮----
{/* ==================== BOTTOM VAULT BASE HALF ==================== */}
⋮----
{/* Attached Bottom-Lip Gold Seam Segments (Drop downward WITH the base on burst!) */}
⋮----
{/* ==================== SEAM LIGHT LEAK, SWIPE RAZOR TRAIL & CENTRAL 24K FLAME ==================== */}
{/* Pressurized Golden Light Leaking From Inside the Cracking Seam During Charge */}
⋮----
{/* Subtle Pulsing Seam Swipe Hint While Sealed (Matches Foil Wrapper Guide!) */}
⋮----
{/* Tapered Razor Katana Blade Trail While Swiping Seam */}
⋮----
{/* Full-Width Katana Blade Whip Flash Across Seam on Unseal Trigger */}
⋮----
{/* Pure Frameless 24K Gold Hype Flame Crest (Supernovas Outward on Burst!) */}
⋮----
export function useUnopenedHypeBoxCount(userId: string | null): number
⋮----
const handleUpdate = () =>
⋮----
function toTradingCardItem(reward: GrantedReward, idx: number): TradingCardItem
⋮----
function splitNonCardItemsAndIndividualRipPacks(rewards: GrantedReward[]): {
  itemSteps: NonPackRevealStep[];
  ripPackGroups: { isSingleBonusCard: boolean; cards: GrantedReward[] }[];
}
⋮----
export const HypeBoxProfileBanner: React.FC<HypeBoxProfileBannerProps> = ({
  userId,
  onViewBinder,
  className = ''
}) =>
⋮----
const toggleMute = () =>
⋮----
const handleUpdate = () =>
⋮----
const handleSlashOpen = async (box: InboxBoxRow) =>
⋮----
const handleClaimAndCloseSkip = async (box: InboxBoxRow) =>
⋮----
const finishCeremonyToReceipt = () =>
⋮----
const handleAdvanceItemReveal = () =>
⋮----
const handleCopyCode = (code: string) =>
⋮----
const renderActualItemReveal = (reward: GrantedReward, idx: number) =>
⋮----
const renderReceiptItem = (reward: GrantedReward, idx: number) =>
⋮----
{/* SHIMMERING GOLD UNOPENED HYPE BOX PROFILE BANNER */}
⋮----
{/* STRICTLY PRIVATE OWNER-ONLY PROMO VOUCHER WALLET */}
⋮----
{/* SEQUENTIAL MULTI-PACK OPENER */}
⋮----
export default HypeBoxProfileBanner;
```

## File: src/Components/PrizeNotificationDot.tsx
```typescript
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';
⋮----
interface PrizeDotProps {
  currentUser?: any;
  currentView?: string;
  onNavigate?: (target: any) => void;
}
⋮----
const findNavAvatarElement = (): HTMLElement | null =>
⋮----
export const PrizeNotificationDot: React.FC<PrizeDotProps> = ({
  currentUser,
  currentView,
  onNavigate
}) =>
⋮----
const refresh = () =>
const onOverlay = (e: any) =>
⋮----
const updatePos = () =>
⋮----
const handleDocClickCapture = (ev: MouseEvent) =>
```

## File: src/VirtualProfile/WinnerPrizeClaimBanner.tsx
```typescript
import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Package, CheckCircle2, AlertTriangle, Loader2, X, ShieldCheck, Trophy, Copy, Check, ExternalLink, ShoppingBag } from 'lucide-react';
import { supabase } from '../supabase';
⋮----
export const WinnerPrizeClaimBanner: React.FC = () =>
⋮----
const resetFormBlank = () =>
⋮----
const handleOpenClaimModal = (claim: any) =>
⋮----
const handleCloseForLater = () =>
⋮----
const isEmailOnlyShopClaim = (claim: any) =>
⋮----
const getDiscountTierText = (claim: any) =>
⋮----
const handleSubmitClaim = async (e: React.FormEvent) =>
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
⋮----
const getActiveCalendarMonthKey = (): string =>
⋮----
interface ShopifyMerchOption {
  optionKey: string;
  title: string;
  priceLabel: string;
  imageUrl: string;
  productUrl: string;
}
⋮----
interface QuickPhysItemDraft {
  id: string;
  qty: number;
  title: string;
  imageUrl: string;
  linkedKey: string;
  productUrl?: string;
}
⋮----
const parsePhysDraftsFromTier = (
  tier: LeaderboardPrizeTierConfig | undefined,
  fallback: QuickPhysItemDraft[]
): QuickPhysItemDraft[] =>
⋮----
export const LeaderboardPrizeManager = ({ setIsDirty }: any) =>
⋮----
const findMerch = (kw: string) =>
⋮----
// Sync form inputs whenever the admin switches the target Contest Month dropdown
⋮----
// Upload custom physical prize photo directly to Supabase `assets` bucket & save to Graphic Asset Library
const handleUploadCustomPhysImage = async (
    file: File,
    row: QuickPhysItemDraft,
    setDrafts: React.Dispatch<React.SetStateAction<QuickPhysItemDraft[]>>
  ) =>
⋮----
// LIVE DRAFT TIERS (Powers BOTH the Real-Time Leaderboard Header Preview & the Popup Preview Modal!)
⋮----
const buildPhysItems = (
      drafts: QuickPhysItemDraft[],
      prefix: string
    ): GrandPrizeStackItem[] =>
⋮----
const makePackItem = (prefix: string): GrandPrizeStackItem[] =>
⋮----
const makeUltraBoxItem = (prefix: string): GrandPrizeStackItem =>
⋮----
const makeRandomBoxItem = (prefix: string): GrandPrizeStackItem =>
⋮----
const buildPreviewTier = (
      place: 1 | 2 | 3 | 4 | 5,
      rankLabel: string,
      items: GrandPrizeStackItem[],
      discountLabel: string,
      discountCode: string
    ): LeaderboardPrizeTierConfig =>
⋮----
const handlePublishMonthlyContest = async () =>
⋮----
const upsertContestBox = async (
        matchPrefix: string,
        payload: Record<string, any>
      ): Promise<string> =>
⋮----
const buildPhysItems = (
        drafts: QuickPhysItemDraft[],
        prefix: string
      ): GrandPrizeStackItem[] =>
⋮----
const makePackItem = (prefix: string): GrandPrizeStackItem[] =>
⋮----
const makeUltraBoxItem = (prefix: string): GrandPrizeStackItem =>
⋮----
const buildTier = (
        place: 1 | 2 | 3 | 4 | 5,
        rankLabel: string,
        items: GrandPrizeStackItem[],
        discountLabel: string,
        discountCode: string
      ): LeaderboardPrizeTierConfig =>
⋮----
const t45Item = (p: 4 | 5): GrandPrizeStackItem[] =>
⋮----
const renderPhysDraftList = (
    label: string,
    drafts: QuickPhysItemDraft[],
    setDrafts: React.Dispatch<React.SetStateAction<QuickPhysItemDraft[]>>
  ) =>
⋮----
{/* Thumbnail Preview */}
⋮----
{/* Quantity */}
⋮----
{/* Title */}
⋮----
{/* Remove Row */}
⋮----
{/* Photo Source Bar: Match Shopify OR Upload Custom Image OR Pick from Library */}
⋮----
{/* Direct Custom Image Upload (for Non-Shopify Physical Prizes!) */}
⋮----
{/* FULL 1:1 "SEE ALL PRIZES (#1 - #5)" POPUP PREVIEW MODAL (WITH UPLOADED PHOTOS!) */}
⋮----
{/* CLEAN HEADER + MONTH PICKER */}
⋮----
{/* CARD 1: SINGLE 60-SECOND MONTHLY PRIZE SETUP + LIVE LEADERBOARD PREVIEW */}
⋮----
{/* Physical Merch Inputs for #1 and #2 (Now with Custom Photo Upload + Library + Shopify!) */}
⋮----
{/* Digital Hype Boxes + Store Promo Codes */}
⋮----
{/* ===================================================================
            LIVE 1:1 LEADERBOARD HEADER PREVIEW (UPDATES AS YOU TYPE!)
        =================================================================== */}
⋮----
{/* CARD 2: END-OF-MONTH WINNER AUTO-DROP & SHIPPING CLAIMS */}
```

## File: src/MainViews/Leaderboard.tsx
```typescript
import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Trophy,
  Crown,
  Star,
  Zap,
  Activity,
  TrendingUp,
  Calendar,
  Users,
  PenTool,
  BookOpen,
  Library,
  User,
  Flame,
  Clock,
  Sparkles,
  Gift,
  X
} from 'lucide-react';
import { useSeriesData } from '../userSeriesData';
import { supabase, trackTelemetry } from '../supabase';
import { DecoratedAvatar } from '../Components/DecoratedAvatar';
import { FeatureTutorialModal, TutorialHelpButton } from '../Components/FeatureTutorialModal';
⋮----
const getLocalCalendarDateKey = (dateObj = new Date()): string =>
⋮----
const isExcludedStaffOrTestAccount = (p: any): boolean =>
⋮----
const hasValidUniqueFanUsername = (p: any): boolean =>
⋮----
const getCurrentMonthWindow = () =>
⋮----
const formatMonthlyResetCountdown = (targetMs: number) =>
⋮----
interface MilestoneNotificationData {
  milestoneTier: 10 | 15 | 25;
  currentRank: number;
  title: string;
  headline: string;
  isPlusUser: boolean;
}
⋮----
export type BannerStackSide = 'left' | 'right';
export type CopyBlockPosition = 'top-left' | 'top-right' | BannerStackSide;
⋮----
export type BannerGradientDirection =
  | 'none'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'left-bottom'
  | 'right-bottom';
⋮----
export const buildBannerGradientStyle = (
  direction: BannerGradientDirection = 'left',
  opacityPct = 75
): React.CSSProperties =>
⋮----
export type ShopLogoCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type ContestBannerEdge = 'bottom' | 'top' | 'left' | 'right';
⋮----
export interface GrandPrizeStackItem {
  id: string;
  tag: string;
  title: string;
  description?: string;
  imageUrl: string;
  avatarUrls?: string[];
  linkedStoreProductId?: string;
  itemType?: 'physical' | 'digital' | 'custom';
  shippingNote?: boolean;
  productUrl?: string;
  showShopLogo?: boolean;
  shopLogoCorner?: ShopLogoCorner;
}
⋮----
export interface LeaderboardPrizeTierConfig {
  place: 1 | 2 | 3 | 4 | 5;
  rankLabel: string;
  title: string;
  storeDiscountLabel: string;
  storeDiscountCode?: string;
  goldHypesBonus?: number;
  description: string;
  perks: string[];
  imageUrl: string;
  linkedStoreProductId?: string;
  secondaryStoreProductId?: string;
  avatarUrls?: string[];
  prizeItems?: GrandPrizeStackItem[];
}
⋮----
export interface PastWinnerRecord {
  rank: 1 | 2 | 3 | 4 | 5;
  user_id: string;
  username: string;
  avatar_url: string;
  frame_id?: string;
  score: number;
  prizeTitle: string;
}
⋮----
export interface PastWinnersMonthEntry {
  monthKey: string;
  monthLabel: string;
  seasonTitle?: string;
  heroBannerUrl?: string;
  finalizedAt: string;
  winners: PastWinnerRecord[];
}
⋮----
export interface ContestMonthSliceConfig {
  contestTheme?: string;
  seasonTitle: string;
  seasonSubtitle: string;
  heroBannerUrl?: string;
  heroPosX?: number;
  heroPosY?: number;
  heroZoom?: number;
  stackSide?: BannerStackSide;
  copyPosition?: CopyBlockPosition;
  gradientDirection?: BannerGradientDirection;
  gradientOpacity?: number;
  runnerUpButtonText?: string;
  mobileButtonText?: string;
  grandPrizeHeader?: string;
  grandPrizeItems?: GrandPrizeStackItem[];
  tiers: LeaderboardPrizeTierConfig[];
  cookingPrizesMode?: boolean;
  status?: 'published' | 'draft' | 'scheduled';
  publishAt?: string | null;
  publishedAt?: string | null;
  draftSlice?: ContestMonthSliceConfig | null;
}
⋮----
export interface ScheduledContestRelease {
  publishAt: string;
  targetMonthKey: string;
  slice: ContestMonthSliceConfig;
}
⋮----
export interface SavedPrizePoolTemplate {
  id: string;
  name: string;
  createdAt: string;
  tiers: LeaderboardPrizeTierConfig[];
}
⋮----
export interface SavedSinglePrizeTemplate {
  id: string;
  name: string;
  item: GrandPrizeStackItem;
}
⋮----
export interface LeaderboardPrizesConfig extends ContestMonthSliceConfig {
  isEnabled: boolean;
  scheduledMonths?: Record<string, ContestMonthSliceConfig>;
  pastWinnersHistory?: PastWinnersMonthEntry[];
  draftSlice?: ContestMonthSliceConfig | null;
  scheduledRelease?: ScheduledContestRelease | null;
  savedPrizeTemplates?: SavedPrizePoolTemplate[];
  savedItemTemplates?: SavedSinglePrizeTemplate[];
  resendApiKey?: string;
  fulfillmentEmails?: string;
}
⋮----
export const SAT_AM_SHOP_LOGO_URL =
⋮----
export const GOLD_HYPE_ICON_URL =
⋮----
export const STORE_DISCOUNT_PRESETS = [
⋮----
export const DEFAULT_GRAND_PRIZE_ITEMS: GrandPrizeStackItem[] = [
⋮----
export const DEFAULT_LEADERBOARD_PRIZES_CONFIG: LeaderboardPrizesConfig = {
⋮----
export const normalizeGrandPrizeItems = (
  incoming?: GrandPrizeStackItem[]
): GrandPrizeStackItem[] =>
⋮----
export const normalizeFivePrizeTiers = (
  incoming?: LeaderboardPrizeTierConfig[],
  legacyGrandItems?: GrandPrizeStackItem[]
): LeaderboardPrizeTierConfig[] =>
⋮----
export default function Leaderboard({ onBack, currentUser, onNavigate, userTier }: any)
⋮----
// ignore
⋮----
const checkAndAwardDailyLogin = () =>
⋮----
const handleFocusOrVisibility = () =>
⋮----
const fetchLeaderboard = async () =>
⋮----
const isFanActivity = (row: any) =>
⋮----
const addMonthlyPoints = (uidRaw: any, pts: number) =>
⋮----
const registerUserLoginDay = (uidRaw: any, rawDate: any) =>
⋮----
// Auto-Gated Top 3 Vault Card Collectors (Hidden until fans reach >= 50% Binder Mastery)
⋮----
const handleRouteToSeries = (e: React.MouseEvent, seriesObj: any) =>
⋮----
const LeaderboardCategory = ({
    title,
    subtitle,
    items,
    type = 'series'
  }: {
    title: string;
    subtitle: string;
    items: any[];
    type?: 'series' | 'creator' | 'character' | 'chapter';
  }) =>
⋮----
{/* UNIFIED ALL PRIZES MODAL */}
⋮----
const getCornerPositionClass = (corner?: ShopLogoCorner) =>
⋮----
const renderShopDiscountPill = (label?: string) =>
⋮----
const renderGoldHypesPill = (count?: number) =>
⋮----
const renderPrizeItemCard = (item: GrandPrizeStackItem, idx: number) =>
⋮----
{/* PAST WINNERS HALL OF FAME MODAL */}
⋮----
{/* UNIFIED BANNERLESS CHAMPIONSHIP HEADER BAR */}
⋮----
{/* Row 1: Season Badge & Title on Left • Live Countdown Timer on Right */}
⋮----
{/* Row 2: Auto-Generated Loot Summary Strip (Zero Monthly Banner Art Needed!) */}
⋮----
{/* Row 3: Action Buttons + Earn Points Pills */}
⋮----
{/* AUTO-GATED TOP 3 CARD COLLECTORS (HIDDEN UNTIL FANS REACH >= 50% BINDER MASTERY!) */}
```
