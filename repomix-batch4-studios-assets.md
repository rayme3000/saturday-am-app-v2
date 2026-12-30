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
- Only files matching these patterns are included: src/**/*CommandCenter*, src/**/*MangaMaker*, src/**/*Banner*, src/**/*Avatar*, src/**/*Card*, src/**/*Tutorial*, src/**/*Console*, src/**/*HypeHaven*
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Content has been compressed - code blocks are separated by ⋮---- delimiter
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    AvatarMaker.tsx
    CardSkinMaker.tsx
    TradingCardMaker.tsx
  Components/
    DecoratedAvatar.tsx
    FeatureTutorialModal.tsx
    GlobalFlexCard.tsx
    ReferralTrialBanner.tsx
    TradingCardPackOpener.tsx
  VirtualProfile/
    CardSkinRolodexSection.tsx
    HypeBoxProfileBanner.tsx
    HypeHavenBinder.tsx
    WinnerPrizeClaimBanner.tsx
```

# Files

## File: src/Components/DecoratedAvatar.tsx
```typescript
import React from 'react';
import { User } from 'lucide-react';
import { useSeriesData } from '../userSeriesData';
⋮----
const RenderFrameAnimations = ({ anim, color }: { anim: string, color: string }) =>
⋮----
export const DecoratedAvatar = ({ avatarUrl, frameId, size = "w-12 h-12", iconSize = "w-5 h-5" }: any) =>
⋮----
// OPTIMIZATION: Pull frames instantly from memory, no database needed!
⋮----
// Safely find the frame. If frameId is a legacy text string like "thunderbreath", it will safely return undefined instead of crashing.
```

## File: src/Components/FeatureTutorialModal.tsx
```typescript
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, HelpCircle, FileText, X } from 'lucide-react';
⋮----
export interface TutorialSlide {
  id: string;
  title: string;
  description: string;
  mediaUrl?: string; 
  iconsList?: {
    icon: React.ReactNode;
    title: string;
    desc: string;
  }[];
}
⋮----
interface FeatureTutorialModalProps {
  tutorialId: string; 
  slides: TutorialSlide[];
  forceOpen?: boolean; 
  onClose?: () => void;
  version?: string;
}
⋮----
// Bumping this version key clears out all old beta dismissals across every browser
⋮----
export const FeatureTutorialModal = ({ 
  tutorialId, 
  slides, 
  forceOpen = false, 
  onClose,
  version = DEFAULT_TUTORIAL_VERSION 
}: FeatureTutorialModalProps) =>
⋮----
// 1. Clean up legacy beta keys from localStorage
⋮----
// 2. Check current post-beta tutorial status
⋮----
// Global listener to allow replaying tutorials on demand
⋮----
const handleReset = (e: any) =>
⋮----
const handleClose = (e?: React.MouseEvent) =>
⋮----
const nextSlide = (e: React.MouseEvent) =>
⋮----
const prevSlide = (e: React.MouseEvent) =>
⋮----
export const TutorialHelpButton = ({ onClick }: { onClick: (e: React.MouseEvent) => void }) =>
```

## File: src/VirtualProfile/CardSkinRolodexSection.tsx
```typescript
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Check,
  ChevronUp,
  ChevronDown,
  Sparkles,
  RotateCcw,
  Eye,
  Lock,
  Loader2,
  CreditCard
} from 'lucide-react';
⋮----
export interface CardSkinRolodexItem {
  id: string;
  name: string;
  image_url: string;
  series_name?: string;
  signature_stamps?: any[];
  is_default_skin?: boolean;
  created_at?: string;
}
⋮----
interface CardSkinRolodexSectionProps {
  skins: CardSkinRolodexItem[];
  equippedSkinUrl: string;
  isReadOnlyViewer?: boolean;
  ownerUsername?: string;
  onConfirmEquip?: (newSkinUrl: string) => Promise<void> | void;
  onOpenFlexCard?: () => void;
}
⋮----
// Reusable Hype Card Face with Foil Sheen & Creator Signature Stamps
export const HypeCardSkinVisual: React.FC<{
  skin?: CardSkinRolodexItem | null;
  fallbackUrl?: string;
  badgeText?: string;
  interactiveTilt?: boolean;
  compact?: boolean;
}> = ({ skin, fallbackUrl, badgeText, interactiveTilt = false, compact = false }) =>
⋮----
const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const resetTilt = () =>
⋮----
{/* Diagonal Specular Card Gloss */}
⋮----
{/* Stamped Creator Signatures */}
⋮----
{/* Top Header Strip */}
⋮----
export const CardSkinRolodexSection: React.FC<CardSkinRolodexSectionProps> = ({
  skins,
  equippedSkinUrl,
  isReadOnlyViewer = false,
  ownerUsername = 'Reader',
  onConfirmEquip,
  onOpenFlexCard
}) =>
⋮----
// Sync active Rolodex slot whenever equippedSkinUrl loads from DB
⋮----
const jumpToIndex = (targetIdx: number) =>
⋮----
const handleWheel = (e: React.WheelEvent<HTMLDivElement>) =>
⋮----
const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerUp = () =>
⋮----
// Desktop preview vs Mobile Equipped view:
// On mobile, since the Rolodex itself sits right on top showing the browsed selection,
// keeping the lower showcase card anchored (or updating live with a clear label) works seamlessly!
⋮----
const handleConfirmLockIn = async () =>
⋮----
// Shortest circular signed offset (-N/2 .. +N/2) for seamless cylindrical Drum looping
const getSignedCircularOffset = (idx: number, centerIdx: number, total: number) =>
⋮----
const renderConfirmButtons = (extraClass = '') =>
⋮----
{/* =================================================================
              EQUIPPED SKIN SHOWCASE
              - Mobile (< lg): order-2 (placed BELOW the Rolodex & Confirm button!)
              - Desktop (lg+): order-1 (placed on the LEFT!)
          ================================================================= */}
⋮----
{/* Mobile always shows the locked-in Equipped Skin below; Desktop previews selection live with Confirm pill */}
⋮----
{/* On Mobile (< lg), strictly display the currently equipped skin so it contrasts clearly below the Rolodex */}
⋮----
{/* On Desktop (lg+), display live Rolodex preview on the left */}
⋮----
{/* Bottom Caption + Desktop Confirm Lock-In Bar */}
⋮----
{/* Desktop Confirm Pill (hidden on mobile because mobile renders it directly below the Rolodex!) */}
⋮----
{/* =================================================================
              3D DRUM CARD SKIN ROLODEX
              - Mobile (< lg): order-1 (placed ON TOP, with Confirm button right below it!)
              - Desktop (lg+): order-2 (placed on the RIGHT!)
          ================================================================= */}
⋮----
{/* 3D DRUM STAGE (Only View) */}
⋮----
{/* VERTICAL SPIN CONTROLS */}
⋮----
{/* MOBILE CONFIRM BAR — Sits directly beneath the Rolodex & ABOVE the Equipped Skin preview! */}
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

## File: src/VirtualProfile/HypeHavenBinder.tsx
```typescript
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  Lock,
  ShoppingBag,
  X,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Library,
  GalleryHorizontalEnd,
  Wallpaper,
  KeyRound,
  Check,
  Crown,
  BookOpen as ExternalSeriesIcon,
  RotateCcw,
  Loader2,
  Heart,
  BookOpen,
  MessageSquare,
  Send,
  Trash2,
  CreditCard,
  User
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { APP_ICONS } from '../appIcons';
import { LikeButton } from '../Components/LikeButton';
import { analyzeCommentText } from '../Components/commentSafeguard';
import { isDefaultBuiltInSkin, isFreeStoreSkin } from '../MainViews/InAppStoreSection';
import { readLocalOwnedCards, writeLocalOwnedCards } from '../Components/BoosterPackStoreShelf';
import {
  HypeCardSkinVisual,
  type CardSkinRolodexItem
} from './CardSkinRolodexSection';
import {
  MarvelSnap3DCard,
  SATURDAY_AM_LOGO_URL,
  parseWrapperUrlCrop,
  RARITY_META,
  normalizeRarity,
  type CardRarity,
  type TradingCardItem
} from '../Components/TradingCardPackOpener';
import {
  Tankobon3DBook,
  ShelfSpineBookSlot,
  type CollectableBookItem
} from '../Components/Tankobon3DBook';
⋮----
export const doCreatorNamesMatch = (a: string, b: string): boolean =>
⋮----
const norm = (s: string) =>
⋮----
const extractParts = (raw: string) =>
⋮----
interface BinderCardEntry extends TradingCardItem {
  isUnassignedPlaceholder?: boolean;
}
⋮----
// ============================================================================
// CUSTOM VECTOR ICONS (CARDS • TANKŌBON • AUTOGRAPH • AVATAR • CARD SKINS)
// ============================================================================
const IconTradingCards: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) =>
⋮----
const IconTankobonBook: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) =>
⋮----
const IconAutographNib: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) =>
⋮----
const IconAvatarPortrait: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) =>
⋮----
const IconCardSkinRolodex: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) =>
⋮----
// Crisp Non-Foil Pack Thumbnail (Docked Bottom-Left in Binder View)
const CleanPackThumbnailVisual: React.FC<{
  wrapperUrl: string;
  title: string;
  hasCollectedCards: boolean;
  isSelected: boolean;
  compact?: boolean;
}> = ({ wrapperUrl, title, hasCollectedCards, isSelected, compact = false }) =>
⋮----
const PlateCornerReticles: React.FC = () =>
⋮----
// Assigned Uncollected Slot (Series Logo Only — Hides Card Name) + Unassigned Open Slot (Stylized ??? & RELEASING SOON)
const GreedIslandLockedSlot: React.FC<{
  slotNumber: string;
  seriesLogoUrl?: string;
  seriesTitle?: string;
  rarity?: CardRarity;
  isReleasingSoon?: boolean;
  onClick?: () => void;
}> = ({
  slotNumber,
  seriesLogoUrl,
  seriesTitle,
  rarity = 'common',
  isReleasingSoon = false,
  onClick
}) =>
⋮----
export interface HavenAvatarItem {
  id: string;
  name?: string;
  image_url: string;
  is_free_starter?: boolean;
  created_at?: string;
}
⋮----
export interface HypeHavenOwnerStats {
  total_hypes?: number;
  total_likes?: number;
  quick_reacts?: number;
  chapters_read?: number;
}
⋮----
export interface HypeHavenBinderProps {
  isLoggedIn: boolean;
  isSubscriber?: boolean;
  isReadOnlyViewer?: boolean;
  targetUserId?: string | null;
  viewerUserId?: string | null;
  ownerUsername?: string;
  ownerAvatarNode?: React.ReactNode;
  ownerAvatarUrl?: string;
  ownerStats?: HypeHavenOwnerStats;
  rolodexSkins?: CardSkinRolodexItem[];
  unlockedSkins?: string[];
  equippedSkinUrl?: string;
  collectedAvatars?: HavenAvatarItem[];
  unlockedAvatarIdsOrUrls?: string[];
  equippedAvatarUrl?: string;
  onConfirmEquipAvatar?: (newAvatarUrl: string) => Promise<void> | void;
  initialHavenBgUrl?: string;
  onUpsell?: (cfg: { title: string; message: string }) => void;
  onNavigate?: (dest: any) => void;
  onLoginClick?: () => void;
}
⋮----
interface HavenWallComment {
  id: string;
  target_user_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author_username: string;
  author_avatar: string;
  author_role?: string;
}
⋮----
// First 3 rows on desktop (5 columns × 3 rows = 15 cards) revealed initially!
⋮----
export const HypeHavenBinder: React.FC<HypeHavenBinderProps> = ({
  isLoggedIn,
  isSubscriber = false,
  isReadOnlyViewer = false,
  targetUserId = null,
  viewerUserId = null,
  ownerUsername = 'Reader',
  ownerAvatarNode,
  ownerAvatarUrl = '',
  ownerStats,
  rolodexSkins = [],
  unlockedSkins = [],
  equippedSkinUrl = '',
  unlockedAvatarIdsOrUrls = [],
  equippedAvatarUrl = '',
  onConfirmEquipAvatar,
  initialHavenBgUrl = '',
  onUpsell,
  onNavigate,
  onLoginClick
}) =>
⋮----
// Auto-vanishing 3D interaction prompt on the Trading Cards tab
⋮----
// Collapsible 3-Row States (Binder defaults to first 3 rows = false!)
⋮----
// --- COLLAPSIBLE RIGHT-HAND HAVEN COMMENTS DRAWER STATE ---
⋮----
// --- EMBEDDED VISITOR HYPE CARD SKIN ROLODEX STATE (KEPT INTACT!) ---
⋮----
const getSignedCircularOffset = (idx: number, centerIdx: number, total: number) =>
⋮----
// --- AVATAR VAULT EQUIP / INSPECT STATE ---
⋮----
// --- CUSTOM PLUS HYPE HAVEN BACKGROUND STATE ---
⋮----
// --- 3D TANKŌBON & MAGAZINE BOOKSHELF STATE (PRESERVED FOR FUTURE ROLLOUT) ---
⋮----
// --- CONSOLIDATED CREATOR AUTOGRAPHS STATE ---
⋮----
// ignore
⋮----
const handlePostWallComment = async (e: React.FormEvent) =>
⋮----
const handleDeleteWallComment = async (commentId: string) =>
⋮----
const handleConfirmAvatarLockIn = async () =>
⋮----
const isCreatorHidden = (candidateName: string): boolean =>
⋮----
const findSigUrl = (cName: string) =>
⋮----
const addOrMerge = (rawName: string, avatarUrl: string | null, matchedSeries: any | null) =>
⋮----
const handleRedeemAutographPin = async (e: React.FormEvent) =>
⋮----
const handleSelectHavenBackground = async (nextBgUrl: string) =>
⋮----
const handleStagingUnlockBook = async (book: CollectableBookItem) =>
⋮----
// BUILD BOOSTER PACK DOCK — INCLUDES FULL TARGET SET SLOTS (DEFAULT 50)
⋮----
// Reset Binder back to the clean 3-row preview whenever switching pack set or rarity filter
⋮----
const pad2 = (n: number) =>
const pad3 = (n: number | string) =>
⋮----
// BINDER VIEW ONLY: First 3 rows (15 cards) shown initially, expandable via See All button!
⋮----
const makeItemLikeKey = (type: string, rawId: string) =>
⋮----
{/* =====================================================================
          ADVENTURER PLATE / SIGIL SHELL
      ===================================================================== */}
⋮----
{/* =================================================================
              TOP CREST BAR
          ================================================================= */}
⋮----
{/* =================================================================
              MAIN EXHIBITION BODY + COLLAPSIBLE RIGHT COMMENT SECTION
          ================================================================= */}
⋮----
/* =============================================================
                   TAB 1: TRADING CARDS (BINDER VIEW ONLY — 3 ROWS COLLAPSIBLE!)
                ============================================================= */
⋮----
{/* Auto-Vanishing 3D Card Interaction Prompt */}
⋮----
{/* Uncollected Pack Banner (Top Callout Only When 0 Owned in Active Set) */}
⋮----
{/* BINDER STAGE */}
⋮----
/* BINDER GRID VIEW (FIRST 3 ROWS REVEALED BY DEFAULT + COLLAPSIBLE SEE MORE/ALL) */
⋮----
{/* =========================================================
                      BOTTOM HUD DOCK (PACK SELECTOR + RARITY FILTERS)
                  ========================================================= */}
⋮----
{/* Bottom-Left: Compact Non-Foil Pack Selector */}
⋮----
{/* Bottom-Right: Common / Rare / Ultra Rare Filter Pills */}
⋮----
{/* Footer Micro-Metadata Strip */}
⋮----
/* =============================================================
                   TAB 2 (VISITOR VIEW ONLY): EMBEDDED HYPE CARD SKIN ROLODEX
                ============================================================= */
⋮----
/* =============================================================
                   DORMANT 3D TANKŌBON EXHIBITION ALCOVE
                ============================================================= */
⋮----
/* =============================================================
                   TAB 4: CREATOR AUTOGRAPHS
                ============================================================= */
⋮----
/* =============================================================
                   TAB 5: EXCLUSIVE AVATAR VAULT
                ============================================================= */
⋮----
{/* ===============================================================
                COLLAPSIBLE RIGHT-HAND HYPE HAVEN COMMENTS DRAWER
            =============================================================== */}
⋮----
{/* =====================================================================
          MODAL 1: PLUS CUSTOM HYPE HAVEN CARD SKIN BACKDROP PICKER
      ===================================================================== */}
⋮----
{/* =====================================================================
          MODAL 2: INLINE 5-DIGIT AUTOGRAPH PIN REDEMPTION
      ===================================================================== */}
⋮----
{/* =====================================================================
          MODAL 3: FULLSCREEN GOLD-FOIL AUTOGRAPH INSPECTOR
      ===================================================================== */}
⋮----
{/* =====================================================================
          MODAL 4: FULL-SCREEN 3D TILT CARD INSPECTOR
      ===================================================================== */}
⋮----
{/* =====================================================================
          MODAL 5: FULL-SCREEN 3D TANKŌBON / MAGAZINE COLLECTOR SHOWCASE
      ===================================================================== */}
⋮----
{/* Fullscreen Preview Page Lightbox */}
⋮----
{/* =====================================================================
          MODAL 6: FULLSCREEN CHARACTER AVATAR PORTRAIT INSPECTOR
      ===================================================================== */}
```

## File: src/AmCommandCenter/AvatarMaker.tsx
```typescript
import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Edit3,
  Check,
  Crown,
  Gift,
  Package,
  Sparkles,
  Search,
  Inbox
} from 'lucide-react';
import { supabase } from '../supabase';
⋮----
type AvatarAccessTier = 'Free' | 'Premium' | 'Exclusive';
type VaultFilterTab = 'all' | 'free' | 'plus' | 'assigned' | 'unused';
⋮----
interface AvatarUsageInfo {
  bundles: string[];
  hypeBoxes: string[];
  inContestPrizes: boolean;
}
⋮----
function resolveAvatarTier(avatar: any): AvatarAccessTier
⋮----
export const AvatarMaker = ({ Dropzone, ThumbnailCropperModal }: any) =>
⋮----
const fetchAvatarsAndLiveUsage = async () =>
⋮----
// Count how many live users currently have each avatar equipped so Admin never deletes an active avatar blindly!
⋮----
// Build accurate, real-time usage map across LIVE Bundles, Saved Hype Boxes & Contest Prizes
⋮----
const ensureEntry = (url: string): AvatarUsageInfo =>
⋮----
const handleSaveAvatar = async () =>
⋮----
// Cycles cleanly: Exclusive (Hype Box / Bundle) -> Free Starter -> PLUS Subscriber -> Exclusive
const handleCycleAvatarTier = async (avatar: any) =>
⋮----
const handleEditClick = (avatar: any) =>
⋮----
const cancelEdit = () =>
⋮----
const deleteAvatar = async (avatar: any) =>
⋮----
{/* UPLOAD & ADD TO VAULT SECTION */}
⋮----
{/* VAULT GALLERY WITH 5 CLEAR AUDIT TABS & LIVE ASSIGNMENT PILLS */}
⋮----
{/* 5 AUDIT FILTER TABS */}
⋮----
{/* REAL-TIME WHERE-IS-IT-USED TAG */}
⋮----
{/* 1-CLICK ACCESS TIER CYCLE BUTTON */}
```

## File: src/AmCommandCenter/CardSkinMaker.tsx
```typescript
import { useState, useEffect, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { Image as ImageIcon, Scissors, X, Save, RefreshCw, Trash2, Edit, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../supabase';
⋮----
const getCroppedImg = async (imageSrc: string, pixelCrop: any): Promise<Blob | null> =>
⋮----
export const CardSkinMaker = () =>
⋮----
const fetchSkins = async () =>
⋮----
const handleFileSelect = (e: any) =>
⋮----
const handleApplyCrop = async () =>
⋮----
const clearSelection = () =>
⋮----
const cancelEdit = () =>
⋮----
const loadSkinForEdit = (skin: any) =>
⋮----
const handleSaveToVault = async () =>
⋮----
const deleteSkin = async (id: string) =>
```

## File: src/AmCommandCenter/TradingCardMaker.tsx
```typescript
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Trash2,
  Edit3,
  Package,
  Play,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  Move,
  Sparkles,
  Eye,
  EyeOff,
  RotateCcw,
  Layers,
  Copy,
  Crop,
  Upload,
  FolderOpen,
  Rocket,
  Loader2,
  CheckCircle2,
  Maximize2,
  Plus,
  Bookmark,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Flame,
  Gift,
  Search,
  X,
  AlertTriangle,
  Wand2,
  ListOrdered,
  Info,
  Zap
} from 'lucide-react';
import { supabase } from '../supabase';
import {
  uploadOptimizedAsset,
  extractDroppedFilesRecursive,
  wrapFileListWithPaths,
  type ExtractedUploadFile
} from '../Components/UploadTools';
import { useSeriesData } from '../userSeriesData';
import {
  CollectablesDeployModal,
  type VaultDeployTarget
} from './CollectablesDeployModal';
import {
  GraphicAssetLibraryPicker,
  saveGraphicAssetRecord
} from '../Components/GraphicAssetLibraryPicker';
import {
  MarvelSnap3DCard,
  TradingCardPackOpener,
  FoilPackWrapperVisual,
  SLEEK_BG_PRESETS,
  RARITY_GLOW_PRESETS,
  ULTRA_AURA_COLOR_PRESETS,
  FOIL_STAMP_STYLES,
  CARD_BRAND_LOGO_PRESETS,
  CARD_NAME_FONTS,
  parseWrapperUrlCrop,
  buildWrapperUrlWithCrop,
  normalizeRarity,
  computeUnifiedStackOrder,
  type CardRarity,
  type RarityGlowId,
  type UltraAuraColorId,
  type FoilStampStyle,
  type TradingCardItem,
  type CardLayerItem,
  type CardTitleConfig,
  type WrapperCropConfig
} from '../Components/TradingCardPackOpener';
⋮----
const normalizeSetKey = (s?: string | null): string =>
⋮----
const padCardNumber = (n: number): string =>
⋮----
const isoToLocalInput = (iso?: string | null): string =>
⋮----
const pad = (n: number) =>
⋮----
const buildFutureLocalInput = (daysFromNow: number): string =>
⋮----
const resolvePackTargetSize = (packLike: any, activeCardCount = 0): number =>
⋮----
const broadcastCollectablesSync = () =>
⋮----
export const buildDynamicPackSlotBreakdown = (opts: {
  cardsPerPack: number;
  slot3RareOdds: number;
  slot4UltraOdds: number;
  pinnedClimaxTitle?: string | null;
}): { slotLabel: string; oddsLabel: string; toneClass: string }[] =>
⋮----
type BulkRarityMode =
  | 'common_and_rare'
  | 'ultra_only'
  | 'all_three'
  | 'common_only'
  | 'rare_only';
⋮----
interface BulkLayerItem {
  id: string;
  name: string;
  file: File;
  preview: string;
}
⋮----
interface BulkCardDraftGroup {
  key: string;
  displayName: string;
  seriesSlug: string;
  rarityMode: BulkRarityMode;
  layers: BulkLayerItem[];
  status: 'pending' | 'uploading' | 'done' | 'error';
  errorMsg?: string;
}
⋮----
interface CardLayoutTemplate {
  id: string;
  name: string;
  createdAt: string;
  enabledTiers: Record<CardRarity, boolean>;
  layerSlots: {
    x: number;
    y: number;
    scale: number;
    depth: number;
    break_frame?: 'auto' | 'always' | 'inside';
    shadow_enabled?: boolean;
    shadow_strength?: number;
    aura_enabled?: boolean;
    aura_color?: string;
    aura_strength?: number;
  }[];
  stackPattern: string[];
  titleConfig: Omit<CardTitleConfig, 'text' | 'series_logo_url' | 'stack_order'>;
}
⋮----
interface DeleteChallengeTarget {
  kind: 'card' | 'pack';
  id: string;
  title: string;
  subtitle: string;
  rawRow: any;
}
⋮----
interface VaultCharacterFamilyGroup {
  familyKey: string;
  characterName: string;
  seriesTitle: string;
  seriesSlug: string;
  previewImg: string;
  variantsByRarity: Partial<Record<CardRarity, any>>;
  allVariants: any[];
  pairIds: string[];
  allIds: string[];
}
⋮----
const readSavedTemplates = (): CardLayoutTemplate[] =>
⋮----
const writeSavedTemplates = (list: CardLayoutTemplate[]) =>
⋮----
const applyTemplateToCardData = (
  tpl: CardLayoutTemplate,
  existingLayers: CardLayerItem[],
  existingTitleCfg: CardTitleConfig,
  targetRarity?: CardRarity
): { layers: CardLayerItem[]; titleConfig: CardTitleConfig } =>
⋮----
const getBulkLayerSlotMeta = (index: number) =>
⋮----
const prettifyCardName = (rawKey: string): string =>
⋮----
const inspectFileTransparencyRatio = (file: File): Promise<number> =>
⋮----
const buildDefaultTitleConfigForRarity = (rarity: CardRarity): CardTitleConfig =>
⋮----
interface RarityTierDraft {
  existingId: string | null;
  preservedSetName: string | null;
  preservedCardNumber: string | null;
  bgImageUrl: string;
  bgZoom: number;
  layers: CardLayerItem[];
  titleConfig: CardTitleConfig;
}
⋮----
const cloneLayers = (list: CardLayerItem[]): CardLayerItem[] =>
⋮----
const cloneTitleConfig = (cfg: CardTitleConfig): CardTitleConfig =>
⋮----
const createFreshDraft = (rarity: CardRarity): RarityTierDraft =>
⋮----
export const TradingCardMaker: React.FC<{
  Dropzone: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) =>
⋮----
const onExternalSync = () =>
⋮----
const requestDeleteCardChallenge = (cardRow: any) =>
⋮----
const requestDeletePackChallenge = (packRow: any) =>
⋮----
const handleConfirmDeleteChallenge = async () =>
const handleToggleLayerTab = (itemId: string) =>
⋮----
const handleSaveAsTemplate = () =>
⋮----
const handleDeleteTemplate = (tplId: string) =>
⋮----
const handleApplyTemplateToCurrent = (tplId: string) =>
⋮----
const handleApplyTemplateToSelectedVaultCards = async () =>
⋮----
const handleBulkFilesSelected = async (incomingItems: ExtractedUploadFile[]) =>
⋮----
const makeLayerItem = (file: File, seqIdx: number): BulkLayerItem =>
⋮----
const addLayerFilesToRow = (idx: number, files: FileList | null) =>
⋮----
const removeBulkLayer = (rowIdx: number, layerId: string) =>
⋮----
const moveBulkLayer = (
    fromRowIdx: number,
    fromLayerIdx: number,
    toRowIdx: number,
    toLayerIdx: number | null
  ) =>
⋮----
const handleRunBulkVaultImport = async () =>
⋮----
const handleSelectRarityTab = (nextRarity: CardRarity) =>
⋮----
const applyCardTypePreset = (type: 'standard' | 'chase') =>
⋮----
const handleToggleTierEnabled = (tierId: CardRarity) =>
⋮----
const handleCopyCurrentToAllTiers = () =>
⋮----
const handleAddLayer = (uploadedUrl: string) =>
⋮----
const moveStackItem = (itemId: string, direction: 'forward' | 'backward') =>
⋮----
const updateLayer = (id: string, patch: Partial<CardLayerItem>) =>
⋮----
const handleDragTargetMove = (targetId: string, nextX: number, nextY: number) =>
⋮----
const parseRecordToDraft = (c: any): RarityTierDraft =>
⋮----
const resetCardBuilder = () =>
⋮----
const loadSingleCardForEdit = (c: any) =>
⋮----
const loadRaritySetForEdit = (c: any) =>
⋮----
const makeTierFallback = (r: CardRarity): RarityTierDraft =>
⋮----
const buildDbPayloadForTier = (
    tierRarity: CardRarity,
    draft: RarityTierDraft,
    matchedSeries: any
  ) =>
⋮----
const handleSaveCard = async (e: React.FormEvent) =>
⋮----
const makeSharedTierDraft = (r: CardRarity): RarityTierDraft =>
⋮----
// ============================================================================
// BOOSTER PACK BUILDER HANDLERS (50-SLOT TARGET, WRAPPER LIBRARY, PAIRS & ODDS)
// ============================================================================
⋮----
const handleSaveWrapperOnly = async () =>
⋮----
const resetPackBuilder = () =>
⋮----
const handleToggleSingleCardInPack = (cardId: string) =>
⋮----
const handleToggleCharacterFamilyInPack = (
    fam: VaultCharacterFamilyGroup,
    mode: 'pair' | 'all' = 'pair'
  ) =>
⋮----
const handleAutoAssignCardNumberOrder = (
    strategy: 'pairs_then_ultras' | 'by_rarity' | 'alphabetical'
  ) =>
⋮----
const handleMoveChecklistSlot = (index: number, delta: -1 | 1) =>
⋮----
const handleJumpChecklistSlotToNumber = (fromIndex: number, desiredOneBasedNum: number) =>
⋮----
const handleSavePack = async (e: React.FormEvent) =>
⋮----
const writePackRow = async (rowPayload: Record<string, any>) =>
⋮----
const handleLoadPackForEdit = (pk: any) =>
⋮----
const handleSimulatePackRip = (pack: any) =>
⋮----
const pickDistinctForRarity = (desired: CardRarity): any =>
⋮----
const handleSearchGiftUsers = async (query: string) =>
⋮----
const handleSendDirectPackGift = async () =>
⋮----
{/* SAFEGUARD DELETE CONFIRMATION CHALLENGE MODAL (TYPE "DELETE") */}
⋮----
{/* DIRECT 1-CLICK CREATOR / FAN GIFT PACK MODAL */}
⋮----
{/* HEADER */}
⋮----
{/* BULK FOLDER DRAWER */}
⋮----
{/* CARD STUDIO FORM */}
⋮----
{/* LAYER OPTIONS */}
⋮----
{/* RARITY GLOW */}
⋮----
{/* LIVE CARD PREVIEW */}
⋮----
{/* VAULT SEARCH + BATCH APPLY BAR */}
⋮----
{/* SAVED VAULT CARDS GRID */}
⋮----
/* TAB 2: BOOSTER PACK & SET BUILDER */
⋮----
{/* STEP 1: PACK IDENTITY, CARDS PER PACK & TARGET SET SIZE */}
⋮----
{/* STEP 2: 1-CLICK CARD PAIR / FAMILY VAULT PICKER */}
⋮----
{/* STEP 3: INDIVIDUAL SEQUENTIAL CARD NUMBER ORDER (#001 -> #0NN) + AUTO-ORDER */}
⋮----
{/* STEP 4: ODDS, LAUNCH RATE-UP WINDOW, PITY, 0/+1/+2 DUPE HYPES & RULES PREVIEW */}
⋮----
{/* ⚡ NEW SET LAUNCH RATE-UP WINDOW (AUTO-REVERTS TO STANDARD ODDS AFTER CUTOFF!) */}
⋮----
{/* WRAPPER PREVIEW + REUSABLE FOIL WRAPPER LIBRARY */}
⋮----
{/* SAVED PACKS LIST */}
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
⋮----
export type CardRarity = 'common' | 'rare' | 'ultra_rare';
⋮----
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
⋮----
export type FoilStampStyle = 'none' | 'gold_foil' | 'silver_foil' | 'holo_foil';
⋮----
export type UltraAuraColorId = 'gold' | 'crimson' | 'cyan' | 'violet' | 'emerald';
⋮----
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
⋮----
x: number; // 0-100 center %
y: number; // 0-100 center %
scale: number; // % (100 = 1x)
depth: number; // 0-65 parallax slide sensitivity
⋮----
shadow_strength?: number; // 0-100
⋮----
aura_strength?: number; // 0-100
⋮----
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
⋮----
// Legacy optional fields
⋮----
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
⋮----
export interface WrapperCropConfig {
  x: number;
  y: number;
  zoom: number;
  sheen: boolean;
  ripY: number;
}
⋮----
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
⋮----
// Live pack context for server-side Active Duplicate Reroll, Pity Progress Bar & Dynamic Rules Sync
⋮----
export const CUSTOM_SFX_URLS: {
  ripSlash?: string;
  confirmChime?: string;
  deepTorch?: string;
} = {
⋮----
export const VFX_FLARE_COMMON_RARE_URL =
⋮----
export const VFX_FLARE_ULTRA_RARE_URL =
⋮----
export const FOIL_WRAPPER_3D_MAP_URL =
⋮----
const buildSerratedTopClipPath = (teethCount = 28, toothDepthPct = 4.5): string =>
⋮----
const buildSerratedBottomClipPath = (teethCount = 28, toothDepthPct = 0.85): string =>
⋮----
export const SATURDAY_AM_LOGO_URL =
⋮----
export const CARD_BRAND_LOGO_PRESETS: { id: string; label: string; url: string }[] = [
⋮----
export const ULTRA_AURA_COLOR_PRESETS: {
  id: UltraAuraColorId;
  label: string;
  core: string;
  mid: string;
  outer: string;
  rgb: string;
  swatch: string;
}[] = [
⋮----
export const RARITY_GLOW_PRESETS: {
  id: RarityGlowId;
  label: string;
  rgb: string;
  swatch: string;
}[] = [
⋮----
export const CARD_NAME_FONTS: {
  id: string;
  label: string;
  family: string;
  italic?: boolean;
  tracking?: string;
}[] = [
⋮----
// ============================================================================
// CRISP BLADE-WHIP SLASH + SHIMMERING BELL CONFIRM CHIME + DEEP TORCH SFX ENGINE
// ============================================================================
class PackSfxEngine
⋮----
private ctx: AudioContext | null = null
public muted: boolean = false
private lastSliceTickPct: number = -15
⋮----
private ensureCtx(): AudioContext | null
⋮----
private playCustomUrlIfConfigured(url?: string, volume = 0.85): boolean
⋮----
public resetSliceTracker()
⋮----
private createWhiteNoiseBuffer(
    ctx: AudioContext,
    durationSec: number,
    attackFrac = 0.08,
    decayPower = 1.6
  ): AudioBuffer
⋮----
private createDeepTorchBuffer(
    ctx: AudioContext,
    durationSec: number,
    flutterHz = 18,
    peakAt = 0.26,
    decayPower = 1.55
  ): AudioBuffer
⋮----
public playSliceTick(pct: number)
⋮----
public playPackRipComplete()
⋮----
public playHeavyConfirmChime(variant: 'common' | 'rare' | 'ultra_rare' | 'collect' = 'collect')
⋮----
private triggerDeepTorchWhoosh(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    volume: number,
    peakFreqHz: number
  )
⋮----
private scheduleDeepFlamePipPuff(
    ctx: AudioContext,
    startTime: number,
    stepIdx: number,
    isUltra: boolean
  )
⋮----
public playFlameTransitionReveal(rarity: CardRarity)
⋮----
export const FOIL_STAMP_STYLES: { id: FoilStampStyle; label: string }[] = [
⋮----
export const LUMINOUS_RIM_THEMES: {
  id: string;
  name: string;
  defaultForRarity: CardRarity;
  gradient: string;
  trimColor: string;
  swatch: string;
}[] = [
⋮----
export const getDefaultRimForRarity = (rarity: CardRarity) =>
⋮----
export const parseWrapperUrlCrop = (
  rawUrl?: string
): { cleanUrl: string; crop: WrapperCropConfig } =>
⋮----
export const buildWrapperUrlWithCrop = (
  cleanUrl: string,
  crop: WrapperCropConfig
): string =>
⋮----
const makeSvgPreset = (svg: string) =>
⋮----
export const SLEEK_BG_PRESETS: { id: string; name: string; swatch: string; url: string }[] = [
⋮----
export const normalizeRarity = (r?: string): CardRarity =>
⋮----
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
⋮----
const UltraChasePlasmaAura: React.FC<{
  intensity: number;
  colorId?: UltraAuraColorId;
  compact?: boolean;
  layerMode: 'back' | 'rim';
}> = ({ intensity, colorId = 'gold', compact = false, layerMode }) =>
⋮----
const normalizeCardLayers = (card: TradingCardItem): CardLayerItem[] =>
⋮----
const buildPngFilter = (
  shadowEnabled: boolean,
  shadowStrength: number,
  auraEnabled: boolean = false,
  auraColor: string = '#ffffff',
  auraStrength: number = 55,
  unitScale: number = 1
): string =>
⋮----
export const computeUnifiedStackOrder = (
  layers: CardLayerItem[],
  savedOrder?: string[]
): string[] =>
⋮----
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
}) =>
⋮----
const handleArtPointerDown = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerUpOrLeave = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const render3DFoilTextureOverlay = () =>
⋮----
// ============================================================================
// 1. COMMON & RARE TRANSITION: 2D ANIME DIAGONAL FLAME SLASH
// ============================================================================
const CommonRareFlameSlashTransition: React.FC<{ isRare: boolean }> = ({ isRare }) =>
⋮----
// ============================================================================
// 2. ULTRA RARE TRANSITION: TWIN-CORNER 2D ANIME FIRE ENGULFMENT & BURN-AWAY
// ============================================================================
const UltraRareFireEngulfTransition: React.FC = () =>
⋮----
// ============================================================================
// ANIMATED 2D ANIME RARITY FLAMES (1 = Common, 2 = Rare, 4 = Ultra Rare)
// ============================================================================
const SingleAnimatedAnimeFlamePip: React.FC<{
  index: number;
  isUltra: boolean;
}> = ({ index, isUltra }) =>
⋮----
export const RarityFlamePips: React.FC<{ rarity: CardRarity }> = ({ rarity }) =>
⋮----
const AmbientCardSparkleField: React.FC<{ rarity: CardRarity }> = ({ rarity }) =>
⋮----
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
}) =>
⋮----
const updateWidth = () =>
⋮----
const resolveRarityGlowShadow = (): string =>
⋮----
const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePointerLeave = () =>
⋮----
const startLayerDrag = (e: React.PointerEvent, targetId: string, curX: number, curY: number) =>
⋮----
const endLayerDrag = (e: React.PointerEvent) =>
⋮----
const renderArtLayer = (layer: CardLayerItem, stackIndex: number, zBase: number = 10) =>
⋮----
const renderVerticalName = (stackIndex: number) =>
⋮----
const renderLogoStamp = (
    targetId: 'foil_stamp' | 'series_logo',
    stackIndex: number
  ) =>
⋮----
type DupeSlotState =
  | 'pending'
  | 'rerolling'
  | 'resolved_reroll'
  | 'resolved_hypes'
  | 'kept_copy';
⋮----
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
}) =>
⋮----
const toggleMute = () =>
⋮----
const handleQuickSliceButton = () =>
⋮----
const handlePackPointerDown = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePackPointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
const handlePackPointerUp = (e: React.PointerEvent<HTMLDivElement>) =>
⋮----
// Locks remaining pending dupes as `kept_copy` once the 1 Pack Action has been spent!
const markRemainingPendingAsKeptCopies = (
    currentMap: Record<number, DupeSlotState>,
    actedSlotIdx: number,
    actedStatus: DupeSlotState
  ): Record<number, DupeSlotState> =>
⋮----
const handleKeepSingleDupeCopy = (slotIdx: number) =>
⋮----
const handleDuplicateChoice = async (
    slotIdx: number,
    decision: 'reroll' | 'bank_hypes'
  ) =>
⋮----
const withRpcTimeout = <T,>(promise: PromiseLike<T>, ms = 10000): Promise<T> =>
⋮----
// 1x Free Reroll (Locked to the same rarity tier so an Ultra Rare wrapper stays Ultra Rare!)
⋮----
// Once the 1 Pack Action is spent on a Reroll, this slot & all other dupes lock in cleanly!
⋮----
const handleStepPrevCard = () =>
⋮----
const handleCollectToDeck = () =>
⋮----
{/* TOP-RIGHT CONTROLS: ODDS DISCLOSURE + SFX MUTE + CLOSE */}
⋮----
{/* AUTO-SYNCED DYNAMIC RULES & ODDS POPOVER */}
⋮----
{/* SCREEN-SHAKE IMPACT STAGE WRAPPER */}
⋮----
{/* PHASE 1: SEALED FOIL BOOSTER PACK + PITY PROGRESS BAR */}
⋮----
{/* PHASE 2: ANIME FLAME WIPE REVEAL + ANIMATED RARITY FLAMES */}
⋮----
{/* PHASE 3: SUMMARY FAN + 1 WILDCARD DUPE ACTION PER PACK */}
```

## File: src/Components/ReferralTrialBanner.tsx
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { Clock, Sparkles, Gift, ArrowRight, X } from 'lucide-react';
import { supabase } from '../supabase';
import { getCreatorReferralCodeVariants } from '../MainViews/CreatorStudio';
import {
  getActiveReferralAttribution,
  REFERRAL_INVITE_DISMISSED_KEY
} from '../referralAttribution';
⋮----
interface ReferralTrialBannerProps {
  currentUser: any;
  currentView: string;
  onManageClick: () => void;
}
⋮----
const formatTrialCountdown = (diffMs: number): string =>
⋮----
const pad = (n: number) =>
⋮----
export const ReferralTrialBanner: React.FC<ReferralTrialBannerProps> = ({
  currentUser,
  currentView,
  onManageClick
}) =>
⋮----
// Stage 2: Active Stripe Trial (Card is on file, 72h clock ticking)
⋮----
// Stage 1: Creator Link Clicked, No Card on File Yet (Eligible for 3-Day Free Trial)
⋮----
// Listen for live ?ref=VIP-... link clicks in the same tab
⋮----
const handleRefUpdate = () =>
⋮----
// Hide automatically when MangaReader opens for distraction-free reading
⋮----
const handleReaderToggle = (e: any) =>
⋮----
// Tick every second only while an active Stage 2 trial banner is visible
⋮----
// Resolve human-readable Creator Name for either Stage 1 or Stage 2
⋮----
// ============================================================================
// STAGE 2 BANNER: CARD ON FILE • ACTIVE 72-HOUR TRIAL COUNTDOWN
// ============================================================================
⋮----
// ============================================================================
// STAGE 1 BANNER: LINK CLICKED • NO CARD YET • INVITE TO CLAIM 3-DAY FREE TRIAL
// ============================================================================
⋮----
const handleClaimTrialClick = () =>
⋮----
const handleDismissInvite = () =>
⋮----
// Ignore storage errors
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

## File: src/Components/GlobalFlexCard.tsx
```typescript
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  User,
  Star,
  BookOpen,
  RotateCcw,
  X,
  MessageSquare,
  Share2,
  Heart,
  Lock,
  Award
} from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { FeatureTutorialModal, TutorialHelpButton } from '../Components/FeatureTutorialModal';
import { isDefaultBuiltInSkin } from '../MainViews/InAppStoreSection';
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
const formatStat = (num: number) =>
⋮----
const RenderCardAnimations = ({ anim, color }: { anim: string; color: string }) =>
⋮----
export const GlobalFlexCard = ({ isOpen, onClose }: any) =>
⋮----
/* ignore */
⋮----
const fetchStatsAndRank = async () =>
⋮----
// Visitors (not logged in) cannot access the Hype Card
⋮----
// Verify ownership of the equipped skin; default to Saturday White if none chosen or unowned
⋮----
// ignore
⋮----
{/* FRONT OF CARD (ALWAYS RENDERS CURRENT SKIN OR SATURDAY WHITE DEFAULT) */}
⋮----
{/* STAMPED CREATOR SIGNATURES ON FRONT OF HYPE CARD */}
⋮----
{/* BACK OF CARD */}
⋮----
{/* HEADER */}
⋮----
{/* HYPE CARD STATS UI */}
⋮----
{/* STATS (UNIFIED HYPES + LIKES + COMMENTS + READS + SHARES + SUPPORT) */}
⋮----
{/* TOP 5 */}
```
