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
- Only files matching these patterns are included: src/**/*Subscription*, src/**/*Checkout*, src/**/*Store*, src/**/*Shop*, src/**/*Promo*, src/**/*Voucher*, src/**/*Loyalty*, src/**/*Profile*
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Content has been compressed - code blocks are separated by ⋮---- delimiter
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    ShopifyAssetGen.tsx
    StoreManager.tsx
  Components/
    BoosterPackStoreShelf.tsx
    PromoModal.tsx
  MainViews/
    InAppStoreSection.tsx
    Shop.tsx
    Subscription.tsx
  VirtualProfile/
    HypeBoxProfileBanner.tsx
    UserProfile.tsx
```

# Files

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

## File: src/MainViews/Shop.tsx
```typescript
import { useState, useEffect } from 'react';
import { ArrowLeft, ShoppingBag, ExternalLink, PackageX, Sparkles } from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { InAppStoreSection } from './InAppStoreSection';
⋮----
export const Shop = ({ onBack, onLoginClick, onNavigate }: any) =>
⋮----
const initShop = async () =>
⋮----
{/* HEADER */}
⋮----
{/* ===================================================================
            STANDALONE IN-APP DIGITAL STORE (BOOSTERS, CARD SKINS & BUNDLES)
        =================================================================== */}
⋮----
{/* ===================================================================
            PHYSICAL MERCHANDISE FEED (SATURDAY AM SHOPIFY)
        =================================================================== */}
⋮----
export default Shop;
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
⋮----
export interface CardSignatureStamp {
  id: string;
  creator_name: string;
  signature_url: string;
  x: number;
  y: number;
  scale: number;
  color_mode: 'gold' | 'white' | 'black';
}
⋮----
export interface CreatorSplitRow {
  id: string;
  creator_name: string;
  percent: number;
  dollars: number;
}
⋮----
export interface SavedStoreTemplate {
  id: string;
  template_name: string;
  template_payload: typeof EMPTY_PRODUCT_FORM;
}
⋮----
const toDateTimeLocalInput = (iso?: string | null): string =>
⋮----
const pad = (n: number) =>
⋮----
const makeSlug = (title: string): string =>
⋮----
const makeSplitRowId = () =>
⋮----
const isRetiredAvatarProduct = (p: any): boolean =>
⋮----
const rebalanceEvenSplits = (
  rows: CreatorSplitRow[],
  mode: 'flat' | 'percent',
  poolTotal: number,
  listedPrice: number
): CreatorSplitRow[] =>
⋮----
export const StoreManager: React.FC<{ setIsDirty?: (v: boolean) => void }> = ({ setIsDirty }) =>
⋮----
const showToast = (msg: string) =>
⋮----
const handleAddCreatorSlot = () =>
⋮----
const handleRemoveCreatorSlot = (id: string) =>
⋮----
const handleCreatorSlotNameChange = (id: string, name: string) =>
⋮----
const handleCustomSlotValueChange = (
    id: string,
    field: 'percent' | 'dollars',
    rawVal: number
  ) =>
⋮----
const handleMakePrimaryEarner = (id: string) =>
⋮----
const handleListedPriceChange = (newPriceStr: string) =>
⋮----
// 1-Click 3-Tier Switcher: Standard ($24.99 / $15.99 Mo / $9.99 Yr), Flagship ($34.99 / $22.99 Mo / $14.99 Yr), or Official AM+ Starter Bundle
const applyBundleTierPreset = (tierMode: 'standard' | 'flagship' | 'starter') =>
⋮----
const handleSelectProductType = (nextType: 'bundle' | 'single_skin') =>
⋮----
const openNewProductModal = (
    preset?: 'subscription_bundle' | 'starter_bundle' | 'single_skin'
  ) =>
⋮----
const applySavedTemplate = (tplPayload: any) =>
⋮----
const handleSaveCurrentAsTemplate = async () =>
⋮----
// ignore
⋮----
const handleDeleteCustomTemplate = async (tpl: SavedStoreTemplate, e: React.MouseEvent) =>
⋮----
// ignore
⋮----
const openEditProductModal = (prod: any) =>
⋮----
const saveProductWithStatus = async (publishActiveStatus: boolean) =>
⋮----
// SAVE BRANCH A: BOOSTER PACK (`trading_card_packs`)
⋮----
// SAVE BRANCH B: STANDARD STORE PRODUCT (`in_app_store_products`)
⋮----
// Ensure only ONE active product is flagged as the current primary Starter Bundle for new signups
⋮----
const executeUpsert = async (dataPayload: Record<string, any>) =>
⋮----
const handleToggleActive = async (prod: any) =>
⋮----
const handleDeleteProduct = async (prod: any) =>
⋮----
const copyProductLink = (prod: any) =>
⋮----
const openSignatureStudioById = (skinId: string) =>
⋮----
const handleAddSignatureStamp = () =>
⋮----
const handlePointerMoveOnCard = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handleSaveStampsToSkin = async () =>
⋮----
{/* TOP BAR */}
⋮----
{/* UNIFIED CATEGORY FILTER BAR */}
⋮----
{/* UNIFIED CATALOG LIST */}
⋮----
{/* =====================================================================
          UNIFIED ADD / EDIT PRODUCT & BOOSTER PACK ECONOMICS MODAL
      ===================================================================== */}
⋮----
{/* TEMPLATE BAR */}
⋮----
{/* 1. PRODUCT TYPE SELECTOR */}
⋮----
{/* 3-OPTION BUNDLE TIER & OFFICIAL STARTER SELECTOR */}
⋮----
{/* 2. TITLE, DESCRIPTION & PROMO BADGE */}
⋮----
{/* 3. VAULT ITEMS SELECTION */}
⋮----
{/* 4. 3-TIER PRICING (VISITOR + MONTHLY PLUS + ANNUAL VIP), BONUS HYPES + COMMISSION POOL */}
⋮----
{/* MULTI-CREATOR POOL HEADER & CONTROLS */}
⋮----
{/* LIVE SPLIT RECONCILIATION BAR */}
⋮----
{/* 5. LIMITED-TIME BANNER / FLASH SALE SCHEDULE */}
⋮----
{/* BOTTOM ACTION BAR */}
⋮----
{/* AVATAR VAULT PICKER MODAL */}
⋮----
{/* SIGNATURE STAMP STUDIO MODAL */}
```

## File: src/Components/PromoModal.tsx
```typescript
import { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Zap,
  UserPlus,
  Sparkles,
  Crown,
  Layers,
  PenTool,
  Flame,
  Volume2,
  VolumeX
} from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import {
  loadSavedHouseAdCampaigns,
  normalizeHouseAdVideoUrl
} from '../AmCommandCenter/HouseAdBuilder';
import { syncRewardedAdsGlobalConfig } from './RewardedAdModal';
⋮----
export const DEFAULT_PLUS_UPSELL_MESSAGES = [
⋮----
export const DEFAULT_VISITOR_UPSELL_MESSAGES = [
⋮----
export const UPSELL_ATTRIBUTION_STORAGE_KEY = 'am_active_upsell_popup_attribution';
⋮----
export interface UpsellPopupAttribution {
  popup_id: string;
  popup_title: string;
  popup_badge: string;
  popup_cta: string;
  popup_type: 'command_center_card' | 'event_bundle_popup' | 'house_video_popup' | 'default_fallback';
  audience_mode: 'visitor' | 'plus';
  clicked_at: string;
}
⋮----
export const saveUpsellPopupAttribution = (attr: UpsellPopupAttribution) =>
⋮----
// ignore
⋮----
export const getPendingUpsellPopupAttribution = (): UpsellPopupAttribution | null =>
⋮----
export const clearUpsellPopupAttribution = () =>
⋮----
// ignore
⋮----
const isDirectVideoUrl = (url?: string): boolean =>
⋮----
function isGenericDefaultUpsellText(text?: string): boolean
⋮----
function pickNextCardFromPersistentDeck(cards: any[], deckStorageKey: string): any
⋮----
export const PromoModal = ({
  userTier,
  onClose,
  onAction,
  customMessage,
  customTitle,
  forceMode,
  triggerSource = 'navigation'
}: any) =>
⋮----
const loadPopupData = async () =>
⋮----
const handleGoToBundleInStore = () =>
⋮----
const handlePrimaryUpsellClick = () =>
⋮----
// @ts-expect-error referrerPolicy is supported in modern browsers
```

## File: src/MainViews/InAppStoreSection.tsx
```typescript
import { isStagingEnvironment } from '../stagingFlag';
import { BoosterPackStoreShelf } from '../Components/BoosterPackStoreShelf';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  CreditCard,
  Sparkles,
  Loader2,
  Gift,
  Crown,
  PenTool,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  X,
  Eye,
  Heart,
  Package
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { DEV_CUT_PERCENT, MAX_CREATOR_POOL_PERCENT } from '../referralAttribution';
⋮----
const doCreatorNamesMatch = (a?: string, b?: string): boolean =>
⋮----
const norm = (s?: string) =>
⋮----
const extractParts = (raw?: string) =>
⋮----
// Capture URL params immediately at module load BEFORE App.tsx router strips window.location.search
const captureInitialUrlParams = () =>
⋮----
export const DEFAULT_LOADOUT_SKIN_NAMES = new Set([
⋮----
export const isDefaultBuiltInSkin = (skin: any): boolean =>
⋮----
export const isFreeStoreSkin = (skin: any): boolean =>
⋮----
export const formatOfferCountdown = (endIso?: string | null, nowMs = Date.now()): string | null =>
⋮----
const pad = (n: number) =>
⋮----
export const isItemWithinSchedule = (item: any, nowMs = Date.now()): boolean =>
⋮----
export const isPackWithinSchedule = (pk: any, nowMs = Date.now()): boolean =>
⋮----
export const resolveEffectiveStoreProduct = (rawProd: any, nowMs = Date.now()): any =>
⋮----
export type ViewerBillingTier = 'free' | 'month' | 'year';
⋮----
export const resolveViewerBillingTier = (prof?: any): ViewerBillingTier =>
⋮----
// Resolves 3-Tier Pricing cleanly: Visitor ($24.99) -> Monthly PLUS ($15.99) -> Annual VIP ($9.99)
export const resolveProductViewerPricing = (
  prod: any,
  isPlusSubscriber: boolean,
  billingInterval?: string | null
): {
  effectivePrice: number;
  strikethroughPrice: number | null;
  configuredPlusPrice: number | null;
  configuredMonthlyPlusPrice: number | null;
  configuredAnnualPlusPrice: number | null;
  viewerTier: ViewerBillingTier;
  isPlusVipDiscountActive: boolean;
  isPlusCosmeticUpgradeOnly: boolean;
  discountPct: number;
  annualSavingsOverMonthly: number;
} =>
⋮----
type StoreFilterCategory = 'all' | 'bundles' | 'boosters' | 'skins' | 'free';
⋮----
const normalizeStoreCategory = (raw?: string | null): StoreFilterCategory =>
⋮----
interface InAppStoreSectionProps {
  onLoginClick?: () => void;
  onNavigate?: (dest: any) => void;
}
⋮----
export const InAppStoreSection: React.FC<InAppStoreSectionProps> = ({
  onLoginClick,
  onNavigate
}) =>
⋮----
// ignore
⋮----
// Background check for 3-Month / 6-Month / 7-Day Pre-Renewal Loyalty Hype Box Drops
⋮----
// Grant unlocked items & ensure store_payout_ledger row exists (syncs cleanly with stripe-webhook!)
⋮----
// ignore
⋮----
// Only extend 1-Year PLUS pass when NOT bought as a PLUS VIP Cosmetics-Only Upgrade!
⋮----
// Sort unowned bundles ahead of owned bundles (and prioritize unowned Starter Bundle first!)
⋮----
const scrollBundleCarouselTo = (index: number) =>
⋮----
const handleCarouselScroll = () =>
⋮----
const handleUnlockOrClaimProduct = async (rawClickedProd: any, e?: React.MouseEvent) =>
⋮----
const getSignatureUrlForCreator = (creatorName?: string) =>
⋮----
const renderCreatorSupportStrip = (prod: any, mode: 'compact' | 'full' = 'compact') =>
⋮----
const renderOfferCountdownBanner = (
    item: any,
    variant: 'bundle' | 'grid' | 'modal' = 'grid'
  ) =>
⋮----
const renderStampedCardPreview = (skin: any, compact = false) =>
⋮----
{/* PLUS VIP MEMBER ACTIVE BANNER */}
⋮----
{/* STICKY FILTER PILLS + SEARCH BAR */}
⋮----
{/* 1. 3D MANGA BOOSTER PACK STAND */}
⋮----
{/* 2. HORIZONTAL SNAP-SCROLL BUNDLE CAROUSEL */}
⋮----
{/* 3. INDIVIDUAL HYPE CARD SKIN DROPS */}
⋮----
{/* 4. TAP-TO-INSPECT MODAL */}
⋮----
{/* 5. DUPLICATE PURCHASE SAFETY MODAL */}
⋮----
// === END OF InAppStoreSection.tsx ===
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
⋮----
const PROMO_JAN5_2027_CUTOFF_MS = Date.parse('2027-01-06T04:59:59Z'); // Jan 5, 2027 11:59 PM EST
⋮----
const isNewItem = (createdAt: string | undefined) =>
⋮----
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
⋮----
const getFandomTier = (
  lifetimeScore: number,
  isPremium: boolean = false
): { currentTier: FandomTierInfo; nextTier: FandomTierInfo | null; progressPercent: number } =>
⋮----
export const UserProfile = ({
  onBack,
  onNavigate,
  onLoginClick,
  onUpsell,
  viewedUsername,
  viewedUserId
}: any) =>
⋮----
const calculateTimeUntilSaturday = () =>
⋮----
const handleInstantLogout = () =>
⋮----
// Only check ACTIVE Collector Bundles (ignores hidden drafts so drafts don't lock Free Starters!)
⋮----
// NON-DESTRUCTIVE AVATAR & FRAME PRESERVATION:
// Never auto-wipe an equipped avatar_url or avatar_frame_id from a live user's profile!
⋮----
const openEditor = (targetTab = 'faves', slotIndex: number | null = null) =>
⋮----
const handleSelectSeriesForSlot = (seriesSlug: string) =>
⋮----
const handleConfirmEquipRolodexSkin = async (newSkinUrl: string) =>
⋮----
const handleConfirmEquipHavenAvatar = async (newAvatarUrl: string) =>
⋮----
const saveProfile = async () =>
⋮----
const handleLogout = async () =>
⋮----
// Includes: Currently Equipped Avatar + Bundle/Hype-Box/Contest Owned Avatars + PLUS Perks (if Subscriber) + Free Starters!
⋮----
// Always keep the user's currently equipped avatar & permanently unlocked avatars accessible!
⋮----
const renderAvatarWithFrame = (
    avatarUrl: string,
    frameId: string,
    sizeClass = 'w-28 h-28 sm:w-36 sm:h-36',
    iconSize = 'w-11 h-11'
  ) =>
⋮----
const renderMiniCard = (
    seriesSlug: string,
    isEditingMode: boolean,
    onClick: () => void,
    fluidGridSlot = false
  ) =>
⋮----
const renderEmptySlot = (onClick: () => void, fluidGridSlot = false) =>
⋮----
{/* STICKY TOP BAR */}
⋮----
{/* 1. COMPACT USER HEADER */}
⋮----
{/* 2. LEADERBOARD RANK & LIFETIME FANDOM TIER BANNER */}
⋮----
{/* 3. CONSOLIDATED 2-COLUMN DASHBOARD */}
⋮----
{/* 4. EQUIPPED CARD SKIN SHOWCASE + 3D DRUM ROLODEX */}
⋮----
{/* 5. PRIMARY HYPE CARD & STORE CTAs */}
⋮----
{/* 6. HYPE HAVEN ADVENTURER PLATE */}
⋮----
{/* UNLOCKED EXCLUSIVE / HYPE BOX FRAMES */}
⋮----
{/* PLUS MEMBER FRAMES */}
⋮----
{/* BASIC FREE FRAMES */}
```

## File: src/MainViews/Subscription.tsx
```typescript
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Sparkles,
  Flame,
  ShieldCheck,
  Gift,
  Key,
  ChevronDown,
  ChevronUp,
  Loader2,
  Clock,
  CheckCircle2,
  PenTool,
  Package,
  ShoppingBag,
  Zap,
  Heart,
  Eye,
  X,
  AlertTriangle,
  CalendarClock,
  BookOpen
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { DEV_CUT_PERCENT, MAX_CREATOR_POOL_PERCENT } from '../referralAttribution';
import {
  formatOfferCountdown,
  isItemWithinSchedule,
  resolveEffectiveStoreProduct,
  resolveProductViewerPricing,
  resolveViewerBillingTier
} from './InAppStoreSection';
⋮----
const doCreatorNamesMatch = (a?: string, b?: string): boolean =>
⋮----
const norm = (s?: string) =>
⋮----
const extractParts = (raw?: string) =>
⋮----
interface SubscriptionPromoConfig {
  starter_title: string;
  starter_subtitle: string;
  starter_regular_price_dollars: number;
  annual_base_price_dollars: number;
  monthly_base_price_dollars: number;
  starter_hype_box_id: string;
  promo_enabled: boolean;
  promo_target: 'starter_bundle' | 'annual' | 'both';
  promo_code: string;
  promo_badge: string;
  promo_price_dollars: number;
  promo_expires_at: string | null;
  auto_apply_at_checkout: boolean;
}
⋮----
export const Subscription = ({ onBack, onNavigate, onLoginClick }: any) =>
⋮----
// Checkout & Promo / Referral State
⋮----
// 1-Click Legal Cancellation Modal & State
⋮----
// Collapsible Code Redemption Drawer
⋮----
// ignore
⋮----
// Handle Stripe Return URLs (`?status=sub_success` or `?store_product_success=...`)
⋮----
// FTC-Compliant Easy 1-Click Cancellation Handler
const handleConfirmCancelSubscription = async () =>
// Dynamic Year-1 Promo Status Calculation (for Non-PLUS Visitors)
⋮----
const handleStartSubscriptionCheckout = async (
    targetPlan: 'monthly' | 'annual' | 'starter_bundle'
  ) =>
⋮----
const handleBuySeriesBundle = async (rawBundle: any, e?: React.MouseEvent) =>
⋮----
const handleRedeemOrApplyCode = async (e: React.FormEvent) =>
⋮----
const getSignatureUrlForCreator = (creatorName?: string) =>
⋮----
const renderStampedSkinCard = (skin: any) =>
⋮----
{/* AMBIENT BACKDROP */}
⋮----
{/* TOP STICKY BAR */}
⋮----
{/* STATUS / REDEMPTION BANNER */}
⋮----
/* ===================================================================
             ACTIVE PLUS SUBSCRIBER DASHBOARD (NO PRICING TIERS + 1-CLICK CANCEL)
          =================================================================== */
⋮----
{/* MAIN MEMBERSHIP CARD: STATUS + PERKS + LEGAL 1-CLICK CANCELLATION */}
⋮----
{/* Top Status Row */}
⋮----
{/* Monthly -> Annual VIP Upgrade Card */}
⋮----
{/* Active Perks Grid */}
⋮----
{/* Legal Compliance: Clear, Frictionless 1-Click Cancellation Section */}
⋮----
/* ===================================================================
             NON-SUBSCRIBER / FREE READER VIEW (PATH 1: 3 PRICING TIERS)
          =================================================================== */
⋮----
{/* CARD 1: MONTHLY PLUS ($1.99/mo) */}
⋮----
{/* CARD 2: STANDARD ANNUAL PLUS ($19.99/yr) */}
⋮----
{/* CARD 3: ANNUAL PLUS + OFFICIAL AM+ STARTER BUNDLE ($24.99 YR 1 -> $19.99/YR) */}
⋮----
{/* COLLAPSIBLE PROMO / GIFT ACCESS CODE DRAWER */}
⋮----
{/* SERIES COLLECTOR & STARTER BUNDLES */}
⋮----
{/* TRUST FOOTER */}
⋮----
{/* 1-CLICK LEGAL CANCELLATION CONFIRMATION MODAL */}
⋮----
{/* TAP-TO-INSPECT SERIES BUNDLE MODAL */}
⋮----
export const redeemUniversalCode = async (
  rawCode: string,
  explicitUserId?: string | null
): Promise<{
  success: boolean;
  message: string;
  codeType?: 'promo_discount' | 'referral' | 'bundle_grant' | 'premium_code';
  code?: string;
}> =>
// === END OF Subscription.tsx ===
```

## File: src/AmCommandCenter/ShopifyAssetGen.tsx
```typescript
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
  GRAPHIC_ASSET_CATEGORIES,
  saveGraphicAssetRecord,
  type GraphicAssetCategory
} from '../Components/GraphicAssetLibraryPicker';
⋮----
type PresetGroup = 'in_app' | 'shopify' | 'social';
⋮----
interface AssetPreset {
  id: string;
  group: PresetGroup;
  defaultLibraryCategory: GraphicAssetCategory;
  name: string;
  width: number;
  height: number;
  desc: string;
}
⋮----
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
⋮----
export type MockupItemFormat = 'book_3d' | 'print_85x11' | 'print_12x18';
⋮----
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
⋮----
interface UploadedArtwork {
  id: string;
  name: string;
  dataUrl: string;
  itemFormat: MockupItemFormat;
  hidden?: boolean;
}
⋮----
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
⋮----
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
⋮----
interface ExtraCopyBlock {
  id: string;
  headline: string;
  subtext: string;
  x: number;
  y: number;
  scale: number;
  hidden?: boolean;
}
⋮----
type BaseLayerKey = 'art' | 'headline' | 'subtext' | 'badge' | 'flame' | 'cta';
⋮----
interface LayerTransform {
  x: number;
  y: number;
  scale: number;
}
⋮----
type LayerTransformMap = Record<BaseLayerKey, LayerTransform>;
⋮----
interface LayerBoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}
⋮----
interface CharacterLibraryItem {
  id: string;
  name: string;
  seriesTitle: string;
  imageUrl: string;
  isCustom?: boolean;
}
⋮----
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
⋮----
const isMultiSlotMode = (mode: LayoutMode): boolean =>
⋮----
const getTargetSlotCountForMode = (mode: LayoutMode, selectedCount: number): number =>
⋮----
const buildDefaultTransforms = (preset: AssetPreset, mode: LayoutMode): LayerTransformMap =>
⋮----
const loadImageCached = (src: string): Promise<HTMLImageElement | null> =>
⋮----
const loadOfficialHypeFlameWatermark = (): Promise<HTMLCanvasElement | null> =>
⋮----
// try next
⋮----
const drawRoundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) =>
⋮----
const drawImageCoverClipped = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  verticalFocus = 0.28
) =>
⋮----
const draw3DPaperbackVolume = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  tiltRadians = 0
): { w: number; h: number } =>
⋮----
const drawPhysicalArtPrint = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  printType: 'print_85x11' | 'print_12x18',
  tiltRadians = 0
): { w: number; h: number } =>
⋮----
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
): { w: number; h: number } =>
⋮----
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
): LayerBoundingBox =>
⋮----
const drawTiltedGiftCard = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  cardWidth: number,
  tiltRadians: number
) =>
⋮----
const drawTintedSignatureCanvas = (
  ctx: CanvasRenderingContext2D,
  sigImg: HTMLImageElement,
  cx: number,
  cy: number,
  targetWidth: number,
  colorMode: 'gold' | 'white' | 'black'
): { w: number; h: number } =>
⋮----
const sampleCornerColor = (img: HTMLImageElement): string =>
⋮----
const splitIntoBalancedLines = (text: string): string[] =>
⋮----
export interface ShopifyAssetGenProps {
  isStandalonePortal?: boolean;
  onExitStandalone?: () => void;
}
⋮----
export const ShopifyAssetGen: React.FC<ShopifyAssetGenProps> = ({
  isStandalonePortal = false,
  onExitStandalone
}) =>
⋮----
const flashNotice = (msg: string) =>
⋮----
const snapshotCurrentWorkspace = () =>
⋮----
const applyWorkspaceSnapshot = async (snap: any) =>
⋮----
const handlePresetSelect = (preset: AssetPreset) =>
⋮----
const handleModeSelect = (mode: LayoutMode) =>
⋮----
const defaultFormatForCurrentMode = (): MockupItemFormat =>
⋮----
const handleLocalFilesSelected = (files: FileList | null) =>
⋮----
const addCatalogSeriesCover = async (seriesItem: any) =>
⋮----
const toggleSelectArt = (id: string) =>
⋮----
const handleAddCharacterToCanvas = async (charItem: CharacterLibraryItem) =>
⋮----
const handleUploadNewCharacterPng = async (e: React.ChangeEvent<HTMLInputElement>) =>
⋮----
// ignore
⋮----
const handleAddSignatureLayer = async () =>
⋮----
const handleAddBrandLogo = async (label: string, imageUrl: string) =>
⋮----
const handleUploadCustomLogo = (e: React.ChangeEvent<HTMLInputElement>) =>
⋮----
const handleAddExtraCopyBlock = () =>
⋮----
const getLayerLabel = (key: string): string =>
⋮----
const getActiveLayerScale = (): number =>
⋮----
const updateLayerScaleByKey = (key: string, nextScale: number) =>
⋮----
const updateLayerPositionByKey = (key: string, nx: number, ny: number) =>
⋮----
const resetAllLayers = () =>
⋮----
const handleSaveTemplate = () =>
⋮----
// ignore
⋮----
const handleLoadTemplate = async (tpl: any) =>
⋮----
const handleDeleteTemplate = (id: string) =>
⋮----
// ignore
⋮----
const drawStyledCopyLine = (
        textStr: string,
        xPos: number,
        yPos: number,
        fillHex: string,
        strokeScale = 1
      ) =>
⋮----
const hitTestLayerAt = (ptX: number, ptY: number): string | null =>
⋮----
const clientToCanvasCoords = (clientX: number, clientY: number) =>
⋮----
const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) =>
⋮----
const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) =>
⋮----
const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) =>
⋮----
// ignore
⋮----
const exportCleanJpg = async (customName?: string, overrideArtList?: UploadedArtwork[]) =>
⋮----
const handleSaveToAppAssetLibrary = async () =>
⋮----
const handleBatchExportAllSingleShots = async () =>
⋮----
export default ShopifyAssetGen;
```
