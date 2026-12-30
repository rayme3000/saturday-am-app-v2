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

export const doCreatorNamesMatch = (a: string, b: string): boolean => {
  const norm = (s: string) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const extractParts = (raw: string) => {
    const m = String(raw || '').toLowerCase().match(/^(.+?)\s*\((.+?)\)$/);
    return m ? [norm(raw), norm(m[1]), norm(m[2])] : [norm(raw)];
  };
  const partsA = extractParts(a);
  const partsB = extractParts(b);
  return partsA.some(pa => pa.length >= 3 && partsB.includes(pa));
};

const DEFAULT_WRAPPER_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';
const FULL_HYPE_ICON_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';
const DEFAULT_PACK_TARGET_SET_SIZE = 50;

const goldHypeMaskStyle: React.CSSProperties = {
  WebkitMaskImage: `url('${FULL_HYPE_ICON_URL}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${FULL_HYPE_ICON_URL}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

interface BinderCardEntry extends TradingCardItem {
  isUnassignedPlaceholder?: boolean;
}

// ============================================================================
// CUSTOM VECTOR ICONS (CARDS • TANKŌBON • AUTOGRAPH • AVATAR • CARD SKINS)
// ============================================================================
const IconTradingCards: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  const maskId = React.useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <g transform="rotate(7 15 13.5)">
            <rect x="8.8" y="4.8" width="12.2" height="16.8" rx="2.2" fill="black" />
          </g>
        </mask>
      </defs>
      <rect x="3.2" y="2.4" width="11.8" height="16.4" rx="2" mask={`url(#${maskId})`} />
      <g transform="rotate(7 15 13.5)">
        <rect x="9.2" y="5.2" width="11.4" height="16" rx="2" />
      </g>
    </svg>
  );
};

const IconTankobonBook: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <line x1="8" y1="2" x2="8" y2="17" />
    <line x1="11.5" y1="8.5" x2="16.5" y2="8.5" />
    <line x1="12" y1="12" x2="16" y2="12" />
  </svg>
);

const IconAutographNib: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 19l7-7 3 3-7 7-3-3z" />
    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
    <path d="M2 2l7.586 7.586" />
    <circle cx="11" cy="11" r="2" />
  </svg>
);

const IconAvatarPortrait: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="12" cy="9.5" r="3.2" />
    <path d="M6.4 19.2c1.3-2.5 3.3-3.8 5.6-3.8s4.3 1.3 5.6 3.8" />
  </svg>
);

const IconCardSkinRolodex: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <CreditCard className={className} />
);

// Crisp Non-Foil Pack Thumbnail (Docked Bottom-Left in Binder View)
const CleanPackThumbnailVisual: React.FC<{
  wrapperUrl: string;
  title: string;
  hasCollectedCards: boolean;
  isSelected: boolean;
  compact?: boolean;
}> = ({ wrapperUrl, title, hasCollectedCards, isSelected, compact = false }) => {
  const { cleanUrl, crop } = parseWrapperUrlCrop(wrapperUrl || DEFAULT_WRAPPER_URL);
  const zoomScale = Math.max(1, (crop.zoom || 100) / 100);

  const crimpRibsStyle: React.CSSProperties = {
    backgroundImage:
      'repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px 1.5px, rgba(255,255,255,0.18) 1.5px 3px)'
  };

  return (
    <div
      className={`relative ${
        compact ? 'w-11 sm:w-13' : 'w-14 sm:w-16'
      } aspect-[2.4/3.6] rounded-[5px] overflow-hidden flex flex-col transition-all duration-300 select-none ${
        isSelected
          ? hasCollectedCards
            ? 'ring-2 ring-[#fe9a00] shadow-[0_6px_22px_rgba(254,154,0,0.45)] -translate-y-1 scale-[1.05]'
            : 'ring-2 ring-white/80 shadow-[0_6px_20px_rgba(255,255,255,0.2)] -translate-y-1 scale-[1.05]'
          : hasCollectedCards
          ? 'ring-1 ring-[#fe9a00]/55 shadow-lg hover:-translate-y-0.5 hover:scale-[1.03]'
          : 'ring-1 ring-white/15 opacity-70 hover:opacity-100 hover:-translate-y-0.5'
      }`}
    >
      <div
        className={`relative h-[7%] w-full shrink-0 border-b ${
          hasCollectedCards
            ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 border-black/40'
            : 'bg-gradient-to-r from-zinc-500 via-zinc-300 to-zinc-500 border-black/50'
        }`}
      >
        <div className="absolute inset-0 opacity-60" style={crimpRibsStyle} />
      </div>

      <div className="relative flex-1 w-full overflow-hidden bg-zinc-950">
        <img
          src={cleanUrl || DEFAULT_WRAPPER_URL}
          alt={title}
          loading="lazy"
          draggable={false}
          style={{
            objectPosition: `${crop.x}% ${crop.y}%`,
            transformOrigin: `${crop.x}% ${crop.y}%`,
            transform: `scale(${zoomScale})`
          }}
          className={`w-full h-full object-cover pointer-events-none select-none transition-all duration-300 ${
            hasCollectedCards ? 'saturate-110 contrast-105' : 'grayscale contrast-115 brightness-90'
          }`}
        />
      </div>

      <div
        className={`relative h-[6%] w-full shrink-0 border-t ${
          hasCollectedCards
            ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 border-black/40'
            : 'bg-gradient-to-r from-zinc-500 via-zinc-300 to-zinc-500 border-black/50'
        }`}
      >
        <div className="absolute inset-0 opacity-60" style={crimpRibsStyle} />
      </div>
    </div>
  );
};

const PlateCornerReticles: React.FC = () => (
  <>
    <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#fe9a00]/70 rounded-tl-sm z-30" />
    <div className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#fe9a00]/70 rounded-tr-sm z-30" />
    <div className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#fe9a00]/70 rounded-bl-sm z-30" />
    <div className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#fe9a00]/70 rounded-br-sm z-30" />
  </>
);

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
}) => {
  if (isReleasingSoon) {
    return (
      <div
        onClick={onClick}
        className="group relative w-full aspect-[2.5/3.5] rounded-xl bg-gradient-to-b from-zinc-950/90 via-black/90 to-zinc-950/95 border-2 border-dashed border-zinc-800/90 hover:border-[#fe9a00]/50 shadow-[inset_0_4px_22px_rgba(0,0,0,0.98)] flex flex-col items-center justify-between p-3 select-none transition-all overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(254,154,0,0.22) 0%, transparent 68%)'
          }}
        />

        <div className="relative z-10 w-full flex items-center justify-between border-b border-white/[0.06] pb-1">
          <span className="text-[8px] font-mono font-black tracking-widest text-zinc-500">
            NO.{slotNumber}
          </span>
          <Sparkles className="w-2.5 h-2.5 text-amber-500/50 group-hover:text-[#fe9a00] transition-colors" />
        </div>

        <div className="relative z-10 my-auto flex flex-col items-center justify-center">
          <span
            style={{
              textShadow: '0 0 18px rgba(254,154,0,0.28)'
            }}
            className="text-3xl sm:text-4xl font-black italic tracking-widest bg-gradient-to-b from-amber-200/45 via-[#fe9a00]/35 to-zinc-700/40 bg-clip-text text-transparent group-hover:from-amber-200/80 group-hover:via-[#fe9a00]/70 group-hover:to-amber-500/40 transition-all select-none"
          >
            ???
          </span>
        </div>

        <div className="relative z-10 w-full pt-1 border-t border-white/[0.05] flex items-center justify-center">
          <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-[#fe9a00]/30 text-[7px] font-mono font-black uppercase tracking-[0.18em] text-[#fe9a00]/85 group-hover:text-amber-200 truncate">
            RELEASING SOON
          </span>
        </div>
      </div>
    );
  }

  const borderAccent =
    rarity === 'ultra_rare'
      ? 'border-amber-400/35 hover:border-[#fe9a00]'
      : rarity === 'rare'
      ? 'border-purple-400/30 hover:border-purple-400'
      : 'border-zinc-800 hover:border-zinc-600';

  const effectiveLogo = seriesLogoUrl || SATURDAY_AM_LOGO_URL;

  return (
    <div
      onClick={onClick}
      className={`group relative w-full aspect-[2.5/3.5] rounded-xl bg-black/75 border-2 border-dashed ${borderAccent} shadow-[inset_0_4px_18px_rgba(0,0,0,0.95)] flex flex-col items-center justify-between p-3 select-none cursor-pointer transition-all`}
    >
      <div className="w-full flex items-center justify-between border-b border-white/[0.06] pb-1">
        <span className="text-[8px] font-mono font-black tracking-widest text-zinc-500">
          NO.{slotNumber}
        </span>
        <Lock className="w-2.5 h-2.5 text-zinc-600 group-hover:text-[#fe9a00] transition-colors" />
      </div>

      <div className="my-auto flex flex-col items-center justify-center">
        <span className="text-2xl sm:text-3xl font-mono font-black tracking-tighter text-white/[0.08] group-hover:text-[#fe9a00]/25 transition-colors">
          {slotNumber}
        </span>
      </div>

      <div className="w-full h-7 flex items-center justify-center pt-1 border-t border-white/[0.05]">
        {effectiveLogo ? (
          <img
            src={effectiveLogo}
            alt={seriesTitle || 'Mystery Series'}
            loading="lazy"
            draggable={false}
            className="max-h-5 max-w-[82%] object-contain opacity-45 grayscale contrast-125 group-hover:opacity-85 group-hover:grayscale-0 transition-all duration-300 pointer-events-none select-none"
          />
        ) : (
          <span className="text-[7px] font-mono font-black uppercase tracking-widest text-zinc-600 truncate">
            {seriesTitle || 'MYSTERY CARD'}
          </span>
        )}
      </div>
    </div>
  );
};

export interface HavenAvatarItem {
  id: string;
  name?: string;
  image_url: string;
  is_free_starter?: boolean;
  created_at?: string;
}

export interface HypeHavenOwnerStats {
  total_hypes?: number;
  total_likes?: number;
  quick_reacts?: number;
  chapters_read?: number;
}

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

// First 3 rows on desktop (5 columns × 3 rows = 15 cards) revealed initially!
const GREED_ISLAND_3_ROWS_LIMIT = 15;
const AUTOGRAPHS_3_ROWS_LIMIT = 12;
const BOOK_COVERS_3_ROWS_LIMIT = 9;
const AVATARS_3_ROWS_LIMIT = 18;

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
}) => {
  const { seriesList = [], cardSkins = [], vaultAvatars = [] } = useSeriesData();

  const [havenTab, setHavenTab] = useState<
    'cards' | 'bookshelf' | 'autographs' | 'avatars' | 'skins'
  >('cards');

  // Auto-vanishing 3D interaction prompt on the Trading Cards tab
  const [showInteractHint, setShowInteractHint] = useState<boolean>(true);
  const [fadingInteractHint, setFadingInteractHint] = useState<boolean>(false);

  useEffect(() => {
    if (!isReadOnlyViewer && havenTab === 'skins') {
      setHavenTab('cards');
    }
  }, [isReadOnlyViewer, havenTab]);

  // Collapsible 3-Row States (Binder defaults to first 3 rows = false!)
  const [isCardsGridExpanded, setIsCardsGridExpanded] = useState<boolean>(false);
  const [isAutographsExpanded, setIsAutographsExpanded] = useState<boolean>(false);
  const [isBooksExpanded, setIsBooksExpanded] = useState<boolean>(false);
  const [isAvatarsExpanded, setIsAvatarsExpanded] = useState<boolean>(false);

  // --- COLLAPSIBLE RIGHT-HAND HAVEN COMMENTS DRAWER STATE ---
  const [isCommentsOpen, setIsCommentsOpen] = useState<boolean>(false);
  const [wallComments, setWallComments] = useState<HavenWallComment[]>([]);
  const [commentText, setCommentText] = useState<string>('');
  const [postingComment, setPostingComment] = useState<boolean>(false);
  const [commentWarning, setCommentWarning] = useState<string | null>(null);

  const seriesLogoBySlugOrTitle = useMemo(() => {
    const map = new Map<string, string>();
    (seriesList || []).forEach((s: any) => {
      if (s?.logo_url) {
        if (s.slug) map.set(String(s.slug).trim().toLowerCase(), s.logo_url);
        if (s.title) map.set(String(s.title).trim().toLowerCase(), s.logo_url);
      }
    });
    return map;
  }, [seriesList]);

  const resolveCardSeriesLogo = useCallback(
    (card: TradingCardItem): string => {
      if (card.title_config?.series_logo_url) return card.title_config.series_logo_url;
      if (card.series_logo_url) return card.series_logo_url;
      if (card.series_slug) {
        const bySlug = seriesLogoBySlugOrTitle.get(String(card.series_slug).trim().toLowerCase());
        if (bySlug) return bySlug;
      }
      if (card.series_title) {
        const byTitle = seriesLogoBySlugOrTitle.get(
          String(card.series_title).trim().toLowerCase()
        );
        if (byTitle) return byTitle;
      }
      return SATURDAY_AM_LOGO_URL;
    },
    [seriesLogoBySlugOrTitle]
  );

  // --- EMBEDDED VISITOR HYPE CARD SKIN ROLODEX STATE (KEPT INTACT!) ---
  const safeVisitorSkins: CardSkinRolodexItem[] = useMemo(() => {
    if (rolodexSkins.length > 0) return rolodexSkins;
    const filtered = cardSkins.filter((sk: any) => {
      const isDef = isDefaultBuiltInSkin(sk);
      const isOwned =
        unlockedSkins.includes(String(sk.id)) ||
        unlockedSkins.includes(String(sk.image_url)) ||
        (equippedSkinUrl && sk.image_url === equippedSkinUrl);
      return isDef || isOwned;
    });
    return filtered.length > 0
      ? filtered
      : [
          {
            id: 'default_saturday_white',
            name: 'Saturday White',
            image_url: equippedSkinUrl || '',
            is_default_skin: true
          }
        ];
  }, [rolodexSkins, cardSkins, unlockedSkins, equippedSkinUrl]);

  const [skinDrumIndex, setSkinDrumIndex] = useState<number>(0);
  const skinDragStartYRef = useRef<number | null>(null);
  const skinDragAccumYRef = useRef<number>(0);
  const skinWheelCooldownRef = useRef<number>(0);

  useEffect(() => {
    const eqIdx = safeVisitorSkins.findIndex(s => s.image_url === equippedSkinUrl);
    setSkinDrumIndex(eqIdx >= 0 ? eqIdx : 0);
  }, [safeVisitorSkins, equippedSkinUrl]);

  const stepSkinRolodex = useCallback(
    (delta: number) => {
      if (safeVisitorSkins.length <= 1) return;
      setSkinDrumIndex(prev => {
        const len = safeVisitorSkins.length;
        return (((prev + delta) % len) + len) % len;
      });
    },
    [safeVisitorSkins.length]
  );

  const getSignedCircularOffset = (idx: number, centerIdx: number, total: number) => {
    let diff = idx - centerIdx;
    const half = Math.floor(total / 2);
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  };

  // --- AVATAR VAULT EQUIP / INSPECT STATE ---
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string>(equippedAvatarUrl || '');
  const [isSavingAvatar, setIsSavingAvatar] = useState<boolean>(false);
  const [inspectedAvatar, setInspectedAvatar] = useState<HavenAvatarItem | null>(null);

  useEffect(() => {
    setSelectedAvatarUrl(equippedAvatarUrl || '');
  }, [equippedAvatarUrl]);

  const [vaultCards, setVaultCards] = useState<TradingCardItem[]>([]);
  const [vaultPacks, setVaultPacks] = useState<any[]>([]);
  const [hasSessionUser, setHasSessionUser] = useState<boolean>(isLoggedIn);
  const [sessionAuthUid, setSessionAuthUid] = useState<string | null>(viewerUserId);
  const [activeUserId, setActiveUserId] = useState<string | null>(targetUserId);
  const [ownedMap, setOwnedMap] = useState<
    Record<string, { pull_count: number; first_pulled_at: string }>
  >({});
  const [unseenCardIds, setUnseenCardIds] = useState<Set<string>>(new Set());

  const [selectedSet, setSelectedSet] = useState<string>('');
  const [rarityFilter, setRarityFilter] = useState<CardRarity | null>(null);
  const [inspectedCard, setInspectedCard] = useState<TradingCardItem | null>(null);

  // --- CUSTOM PLUS HYPE HAVEN BACKGROUND STATE ---
  const [customHavenBg, setCustomHavenBg] = useState<string>(initialHavenBgUrl || '');
  const [showBgPickerModal, setShowBgPickerModal] = useState<boolean>(false);
  const [savingBg, setSavingBg] = useState<boolean>(false);

  useEffect(() => {
    setCustomHavenBg(initialHavenBgUrl || '');
  }, [initialHavenBgUrl]);

  // --- 3D TANKŌBON & MAGAZINE BOOKSHELF STATE (PRESERVED FOR FUTURE ROLLOUT) ---
  const [vaultBooks, setVaultBooks] = useState<CollectableBookItem[]>([]);
  const [ownedBookIds, setOwnedBookIds] = useState<Set<string>>(new Set());
  const [shelfDisplayMode, setShelfDisplayMode] = useState<'spines' | 'covers'>('spines');
  const [inspectedBook, setInspectedBook] = useState<CollectableBookItem | null>(null);
  const [fullscreenPreviewPage, setFullscreenPreviewPage] = useState<string | null>(null);

  // --- CONSOLIDATED CREATOR AUTOGRAPHS STATE ---
  const [dbCreatorRows, setDbCreatorRows] = useState<any[]>([]);
  const [masterSignatures, setMasterSignatures] = useState<Record<string, string>>({});
  const [unlockedAutographNames, setUnlockedAutographNames] = useState<string[]>([]);
  const [inspectedAutograph, setInspectedAutograph] = useState<{
    name: string;
    avatar: string;
    sigUrl: string;
    seriesObjs: any[];
    isUnlocked: boolean;
  } | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinBusy, setPinBusy] = useState<boolean>(false);
  const [pinFeedback, setPinFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const effectiveLikeActorId = viewerUserId || sessionAuthUid || null;
  const isViewingOwnHaven =
    !isReadOnlyViewer &&
    Boolean(sessionAuthUid) &&
    Boolean(activeUserId) &&
    String(sessionAuthUid) === String(activeUserId);

  const handleInspectCardAndClearNew = useCallback(
    (card: TradingCardItem) => {
      setInspectedCard(card);
      const cid = String(card.id);
      if (!isViewingOwnHaven || !cid) return;

      setUnseenCardIds(prev => {
        if (!prev.has(cid)) return prev;
        const next = new Set(prev);
        next.delete(cid);
        return next;
      });

      if (activeUserId && typeof window !== 'undefined') {
        try {
          const key = `am_unseen_cards_${activeUserId}`;
          const cur: string[] = JSON.parse(localStorage.getItem(key) || '[]');
          localStorage.setItem(
            key,
            JSON.stringify(cur.filter(x => String(x) !== cid))
          );
        } catch {}
      }

      supabase.rpc('mark_user_trading_card_seen', { p_card_id: cid }).then(() => {});
    },
    [isViewingOwnHaven, activeUserId]
  );

  const navigateToBoosterPacksStore = useCallback(() => {
    try {
      sessionStorage.setItem('am_open_store_category', 'boosters');
    } catch {}
    if (onNavigate) {
      onNavigate({ action: 'shop' });
    }
  }, [onNavigate]);

  const fetchWallComments = useCallback(async (ownerUid: string | null) => {
    if (!ownerUid) {
      setWallComments([]);
      return;
    }
    try {
      const { data: rows, error } = await supabase
        .from('profile_comments')
        .select('*')
        .eq('target_user_id', ownerUid)
        .order('created_at', { ascending: false })
        .limit(80);

      if (error || !Array.isArray(rows)) return;

      const authorIds = Array.from(new Set(rows.map((r: any) => r.user_id).filter(Boolean)));
      const profMap = new Map<string, any>();
      if (authorIds.length > 0) {
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, username, avatar_url, role, linked_creator_name')
          .in('id', authorIds);
        (profs || []).forEach((p: any) => profMap.set(String(p.id), p));
      }

      setWallComments(
        rows.map((r: any) => {
          const p = profMap.get(String(r.user_id));
          return {
            id: String(r.id),
            target_user_id: String(r.target_user_id),
            user_id: String(r.user_id),
            content: String(r.content || ''),
            created_at: r.created_at,
            author_username: p?.linked_creator_name || p?.username || 'Manga Fan',
            author_avatar: p?.avatar_url || '',
            author_role: p?.role || 'reader'
          };
        })
      );
    } catch {
      // ignore
    }
  }, []);

  const fetchHavenInventory = useCallback(async () => {
    const [
      { data: cardsData },
      { data: packsData },
      { data: booksData },
      { data: creatorData },
      { data: sigData },
      { data: sessionData }
    ] = await Promise.all([
      supabase
        .from('trading_cards')
        .select('*')
        .eq('is_active', true)
        .order('card_number', { ascending: true }),
      supabase
        .from('trading_card_packs')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('collectable_books')
        .select('*')
        .eq('is_active', true)
        .order('volume_label', { ascending: true }),
      supabase.from('series_creators').select('*').order('id', { ascending: true }),
      supabase.from('creator_signatures').select('creator_name, signature_url'),
      supabase.auth.getSession()
    ]);

    if (cardsData) setVaultCards(cardsData);
    if (packsData) setVaultPacks(packsData);
    if (creatorData) setDbCreatorRows(creatorData);

    const sigMap: Record<string, string> = {};
    (sigData || []).forEach((row: any) => {
      if (row.creator_name && row.signature_url) {
        sigMap[row.creator_name.trim()] = row.signature_url;
      }
    });
    setMasterSignatures(sigMap);

    const allBooks: CollectableBookItem[] = [...(booksData || [])].sort((a, b) => {
      const gA = a.book_config?.set_group_id || '';
      const gB = b.book_config?.set_group_id || '';
      if (gA && gA === gB) {
        return Number(a.book_config?.set_index || 0) - Number(b.book_config?.set_index || 0);
      }
      return 0;
    });
    setVaultBooks(allBooks);

    let authUser = sessionData?.session?.user || null;
    if (!authUser) {
      const { data: uData } = await supabase.auth.getUser();
      authUser = uData?.user || null;
    }

    setHasSessionUser(Boolean(authUser));
    setSessionAuthUid(authUser?.id || null);
    const effectiveUid = targetUserId || authUser?.id || null;
    setActiveUserId(effectiveUid);

    fetchWallComments(effectiveUid);

    const unlockedBooksSet = new Set<string>();
    allBooks.forEach(b => {
      if (b.is_free_starter) unlockedBooksSet.add(String(b.id));
    });

    if (effectiveUid) {
      const isOwnAccount = Boolean(authUser && String(authUser.id) === String(effectiveUid));
      const localOwned = isOwnAccount ? readLocalOwnedCards(effectiveUid) : {};
      const mergedMap: Record<string, { pull_count: number; first_pulled_at: string }> = {
        ...localOwned
      };

      const [
        { data: ownedRows, error },
        { data: userBookRows },
        { data: bingoLogs },
        { data: profRow }
      ] = await Promise.all([
        supabase.from('user_trading_cards').select('*').eq('user_id', effectiveUid),
        supabase.from('user_collectable_books').select('book_id').eq('user_id', effectiveUid),
        supabase.from('bingo_signatures_log').select('creator_name').eq('user_id', effectiveUid),
        supabase
          .from('profiles')
          .select('unlocked_autographs, hype_haven_bg_url')
          .eq('id', effectiveUid)
          .maybeSingle()
      ]);

      const savedLocalBg =
        typeof window !== 'undefined' && isOwnAccount
          ? localStorage.getItem(`am_haven_bg_${effectiveUid}`) || ''
          : '';
      if (profRow?.hype_haven_bg_url || savedLocalBg) {
        setCustomHavenBg(profRow?.hype_haven_bg_url || savedLocalBg);
      }

      const nextUnseen = new Set<string>();
      if (isOwnAccount && !isReadOnlyViewer && typeof window !== 'undefined') {
        try {
          const localUnseen: string[] = JSON.parse(
            localStorage.getItem(`am_unseen_cards_${effectiveUid}`) || '[]'
          );
          localUnseen.forEach(id => nextUnseen.add(String(id)));
        } catch {}
      }

      if (!error && Array.isArray(ownedRows)) {
        const dbCardIdSet = new Set<string>();
        ownedRows.forEach((r: any) => {
          const cid = String(r.card_id);
          dbCardIdSet.add(cid);
          if (isOwnAccount && !isReadOnlyViewer && r.is_seen === false) {
            nextUnseen.add(cid);
          }
          const existingLocal = mergedMap[cid];
          mergedMap[cid] = {
            pull_count: Math.max(
              Number(r.pull_count || 1),
              Number(existingLocal?.pull_count || 0)
            ),
            first_pulled_at:
              r.first_pulled_at ||
              r.created_at ||
              r.last_pulled_at ||
              existingLocal?.first_pulled_at ||
              ''
          };
        });

        if (isOwnAccount) {
          const unsyncedLocalIds = Object.keys(localOwned).filter(cid => !dbCardIdSet.has(cid));
          if (unsyncedLocalIds.length > 0) {
            await supabase.from('user_trading_cards').upsert(
              unsyncedLocalIds.map(cid => ({
                user_id: effectiveUid,
                card_id: cid,
                pull_count: localOwned[cid].pull_count || 1
              })),
              { onConflict: 'user_id,card_id' }
            );
          }
        }
      }

      if (isOwnAccount) writeLocalOwnedCards(effectiveUid, mergedMap);
      setOwnedMap(mergedMap);
      setUnseenCardIds(isOwnAccount && !isReadOnlyViewer ? nextUnseen : new Set());

      if (isOwnAccount) {
        try {
          const localBooks: string[] = JSON.parse(
            localStorage.getItem(`am_unlocked_books_${effectiveUid}`) || '[]'
          );
          localBooks.forEach(id => unlockedBooksSet.add(String(id)));
        } catch {}
      }
      (userBookRows || []).forEach((r: any) => {
        if (r.book_id) unlockedBooksSet.add(String(r.book_id));
      });

      let localHunts: string[] = [];
      if (isOwnAccount) {
        try {
          localHunts = JSON.parse(localStorage.getItem('am_bingo_hunts') || '[]');
        } catch {}
      }
      const dbHunts = (bingoLogs || [])
        .map((r: any) => String(r.creator_name || '').trim())
        .filter(Boolean);
      const profAutographs = Array.isArray(profRow?.unlocked_autographs)
        ? profRow.unlocked_autographs.map((a: any) => String(a || '').trim()).filter(Boolean)
        : [];
      const mergedAutographs = Array.from(
        new Set([...localHunts, ...dbHunts, ...profAutographs].filter(Boolean))
      );
      setUnlockedAutographNames(mergedAutographs);
    } else {
      setOwnedMap({});
      setUnseenCardIds(new Set());
      setUnlockedAutographNames([]);
    }

    setOwnedBookIds(unlockedBooksSet);
  }, [targetUserId, isReadOnlyViewer, fetchWallComments]);

  useEffect(() => {
    fetchHavenInventory();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      fetchHavenInventory();
    });
    window.addEventListener('tradingCardsUpdated', fetchHavenInventory);
    window.addEventListener('tradingCardPacksUpdated', fetchHavenInventory);
    window.addEventListener('collectableBooksUpdated', fetchHavenInventory);
    window.addEventListener('profileUpdated', fetchHavenInventory);
    window.addEventListener('bingoUpdated', fetchHavenInventory);
    return () => {
      authListener.subscription.unsubscribe();
      window.removeEventListener('tradingCardsUpdated', fetchHavenInventory);
      window.removeEventListener('tradingCardPacksUpdated', fetchHavenInventory);
      window.removeEventListener('collectableBooksUpdated', fetchHavenInventory);
      window.removeEventListener('profileUpdated', fetchHavenInventory);
      window.removeEventListener('bingoUpdated', fetchHavenInventory);
    };
  }, [fetchHavenInventory]);

  useEffect(() => {
    const requestedTab = sessionStorage.getItem('am_open_haven_tab');
    if (
      requestedTab === 'cards' ||
      requestedTab === 'autographs' ||
      requestedTab === 'avatars' ||
      requestedTab === 'skins'
    ) {
      sessionStorage.removeItem('am_open_haven_tab');
      setHavenTab(requestedTab);
    } else if (requestedTab === 'bookshelf') {
      sessionStorage.removeItem('am_open_haven_tab');
      setHavenTab('cards');
    }
    if (sessionStorage.getItem('am_scroll_to_hype_haven') === '1') {
      sessionStorage.removeItem('am_scroll_to_hype_haven');
      setTimeout(() => {
        document.getElementById('hype-haven-binder-root')?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
    }
  }, []);

  const handlePostWallComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveLikeActorId) {
      if (onLoginClick) onLoginClick();
      return;
    }
    if (!activeUserId || !commentText.trim() || postingComment) return;

    const check = analyzeCommentText(commentText.trim());
    if (check.isBlocked) {
      setCommentWarning(check.matches[0]?.reason || 'Please keep Hype Haven comments respectful!');
      return;
    }
    setCommentWarning(null);
    setPostingComment(true);

    try {
      const initialStatus = check.shouldHoldForReview ? 'pending_review' : 'approved';
      const { error } = await supabase.from('profile_comments').insert([
        {
          target_user_id: activeUserId,
          user_id: effectiveLikeActorId,
          content: commentText.trim(),
          status: initialStatus
        }
      ]);
      if (error) throw error;
      setCommentText('');
      await fetchWallComments(activeUserId);
    } catch (err: any) {
      setCommentWarning(err.message || 'Could not post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteWallComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    setWallComments(prev => prev.filter(c => c.id !== commentId));
    await supabase.from('profile_comments').delete().eq('id', commentId);
  };

  const sortedUserAvatars = useMemo(() => {
    const unlockedSet = new Set(
      (unlockedAvatarIdsOrUrls || []).map(v => String(v || '').trim()).filter(Boolean)
    );
    if (unlockedSet.size === 0) return [];

    const seenUrls = new Set<string>();
    const exclusiveOwned: HavenAvatarItem[] = [];

    (vaultAvatars || []).forEach((av: any) => {
      const url = String(av?.image_url || '').trim();
      const id = String(av?.id || '').trim();
      if (!url || seenUrls.has(url)) return;
      if (av?.is_free_starter === true) return;
      if (unlockedSet.has(url) || (id && unlockedSet.has(id))) {
        seenUrls.add(url);
        exclusiveOwned.push(av);
      }
    });

    unlockedSet.forEach(token => {
      if ((token.startsWith('http://') || token.startsWith('https://')) && !seenUrls.has(token)) {
        const matchedMeta = (vaultAvatars || []).find(
          (v: any) => String(v?.image_url || '').trim() === token
        );
        if (matchedMeta?.is_free_starter === true) return;
        seenUrls.add(token);
        exclusiveOwned.push(
          matchedMeta || {
            id: `unlocked_${token.slice(-12)}`,
            name: 'Exclusive Avatar',
            image_url: token
          }
        );
      }
    });

    return exclusiveOwned.sort((a, b) => {
      const aEquipped = a.image_url === equippedAvatarUrl ? 1 : 0;
      const bEquipped = b.image_url === equippedAvatarUrl ? 1 : 0;
      if (aEquipped !== bEquipped) return bEquipped - aEquipped;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [vaultAvatars, unlockedAvatarIdsOrUrls, equippedAvatarUrl]);

  const totalExclusiveVaultAvatarsCount = useMemo(() => {
    const nonStarterCount = (vaultAvatars || []).filter(
      (av: any) => av?.image_url && av?.is_free_starter !== true
    ).length;
    return Math.max(nonStarterCount, sortedUserAvatars.length);
  }, [vaultAvatars, sortedUserAvatars.length]);

  const isSelectedExclusiveAvatar = useMemo(
    () => sortedUserAvatars.some(a => a.image_url === selectedAvatarUrl),
    [sortedUserAvatars, selectedAvatarUrl]
  );

  const hasPendingAvatarChange =
    !isReadOnlyViewer &&
    Boolean(selectedAvatarUrl) &&
    isSelectedExclusiveAvatar &&
    selectedAvatarUrl !== (equippedAvatarUrl || '');

  const handleConfirmAvatarLockIn = async () => {
    if (!hasPendingAvatarChange || !onConfirmEquipAvatar) return;
    setIsSavingAvatar(true);
    try {
      await onConfirmEquipAvatar(selectedAvatarUrl);
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const isCreatorAutographOwned = useCallback(
    (creatorName: string) =>
      unlockedAutographNames.some(owned => doCreatorNamesMatch(creatorName, owned)),
    [unlockedAutographNames]
  );

  const autographRoster = useMemo(() => {
    const uniqueCreatorsMap = new Map<
      string,
      { id: string; name: string; avatar: string; sigUrl: string; seriesObjs: any[] }
    >();

    const hiddenCreatorNames: string[] = [];
    const explicitlyVisibleCreatorNames: string[] = [];

    dbCreatorRows.forEach((row: any) => {
      const rawName = String(row.name || row.creator_name || '').trim();
      if (!rawName) return;
      const isHidden =
        row.is_visible === false ||
        row.is_hidden === true ||
        String(row.status || '').toLowerCase() === 'hidden';
      if (isHidden) hiddenCreatorNames.push(rawName);
      else explicitlyVisibleCreatorNames.push(rawName);
    });

    const isCreatorHidden = (candidateName: string): boolean => {
      if (!candidateName) return true;
      const matchesHidden = hiddenCreatorNames.some(h => doCreatorNamesMatch(candidateName, h));
      if (!matchesHidden) return false;
      const matchesVisible = explicitlyVisibleCreatorNames.some(v =>
        doCreatorNamesMatch(candidateName, v)
      );
      return !matchesVisible;
    };

    const findSigUrl = (cName: string) => {
      for (const [sigCreator, url] of Object.entries(masterSignatures)) {
        if (url && doCreatorNamesMatch(cName, sigCreator)) return url;
      }
      return '';
    };

    const seriesBySlug = new Map<string, any>();
    seriesList.forEach((s: any) => {
      if (s.slug && !s.is_hidden) seriesBySlug.set(s.slug, s);
    });

    const addOrMerge = (rawName: string, avatarUrl: string | null, matchedSeries: any | null) => {
      if (!rawName) return;
      const cleanName = rawName
        .replace(/^(written by|art by|created by|story by|illustrated by)[:\s]+/i, '')
        .trim()
        .replace(/\s+/g, ' ');
      if (cleanName.length < 2 || isCreatorHidden(cleanName)) return;

      let matchedKey: string | null = null;
      for (const [k, existing] of uniqueCreatorsMap.entries()) {
        if (doCreatorNamesMatch(cleanName, existing.name)) {
          matchedKey = k;
          break;
        }
      }

      const key = matchedKey || cleanName.toLowerCase();
      if (!uniqueCreatorsMap.has(key)) {
        uniqueCreatorsMap.set(key, {
          id: cleanName,
          name: cleanName,
          avatar:
            avatarUrl ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              cleanName
            )}&background=18181b&color=fe9a00&bold=true`,
          sigUrl: findSigUrl(cleanName),
          seriesObjs: matchedSeries ? [matchedSeries] : []
        });
      } else {
        const existing = uniqueCreatorsMap.get(key)!;
        if (avatarUrl && existing.avatar.includes('ui-avatars')) existing.avatar = avatarUrl;
        if (!existing.sigUrl) existing.sigUrl = findSigUrl(cleanName);
        if (matchedSeries && !existing.seriesObjs.some(so => so.slug === matchedSeries.slug)) {
          existing.seriesObjs.push(matchedSeries);
        }
      }
    };

    dbCreatorRows.forEach((row: any) => {
      const rName = String(row.name || row.creator_name || '').trim();
      if (row.is_visible === false || row.is_hidden === true || !rName) return;
      addOrMerge(rName, row.avatar_url || null, seriesBySlug.get(row.series_slug) || null);
    });

    seriesList.forEach((series: any) => {
      if (series.is_hidden) return;
      const rawCreator = series.creator_name || series.creator || '';
      if (!rawCreator) return;
      String(rawCreator)
        .split(/,|\s+&\s+|\s+and\s+|\s*\/\s*/i)
        .forEach(part => {
          if (!isCreatorHidden(part)) addOrMerge(part, series.creator_avatar || null, series);
        });
    });

    return Array.from(uniqueCreatorsMap.values()).sort((a, b) => {
      const aOwned = isCreatorAutographOwned(a.name) ? 1 : 0;
      const bOwned = isCreatorAutographOwned(b.name) ? 1 : 0;
      if (aOwned !== bOwned) return bOwned - aOwned;
      return a.name.localeCompare(b.name);
    });
  }, [dbCreatorRows, seriesList, masterSignatures, isCreatorAutographOwned]);

  const unlockedAutographsCount = useMemo(
    () => autographRoster.filter(cr => isCreatorAutographOwned(cr.name)).length,
    [autographRoster, isCreatorAutographOwned]
  );

  const handleRedeemAutographPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = pinInput.trim();
    if (!code || pinBusy) return;
    setPinFeedback(null);

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    if (!isSubscriber && unlockedAutographsCount >= 1) {
      setPinModalOpen(false);
      if (onUpsell) {
        onUpsell({
          title: 'PLUS Autograph Vault',
          message:
            'Free members can collect 1 digital autograph! Upgrade to Saturday AM+ PLUS to collect unlimited glowing gold autographs across every series page.'
        });
      }
      return;
    }

    setPinBusy(true);
    try {
      const { data: codeRow, error } = await supabase
        .from('bingo_codes')
        .select('*')
        .eq('code', code)
        .maybeSingle();

      if (error || !codeRow) {
        setPinFeedback({ ok: false, msg: 'Invalid 5-digit PIN.' });
        return;
      }
      if (codeRow.expires_at && new Date() > new Date(codeRow.expires_at)) {
        setPinFeedback({ ok: false, msg: 'This PIN has expired.' });
        return;
      }
      const timesUsed = Number(codeRow.times_used || 0);
      const maxUses = Number(codeRow.max_uses || 999999);
      if (maxUses > 0 && timesUsed >= maxUses) {
        setPinFeedback({ ok: false, msg: 'This PIN has reached its redemption limit.' });
        return;
      }

      const creatorName = String(codeRow.creator_name || '').trim();
      const alreadyOwned = isCreatorAutographOwned(creatorName);

      if (!alreadyOwned) {
        await supabase.from('bingo_signatures_log').insert([
          {
            user_id: user.id,
            creator_name: creatorName,
            event_name: 'Hype Haven PIN Unlock',
            signature_type: 'Standard'
          }
        ]);

        const { data: prof } = await supabase
          .from('profiles')
          .select('fandom_score, unlocked_autographs')
          .eq('id', user.id)
          .maybeSingle();

        if (prof) {
          const prevAutos = Array.isArray(prof.unlocked_autographs)
            ? prof.unlocked_autographs.map(String)
            : [];
          await supabase
            .from('profiles')
            .update({
              fandom_score: (Number(prof.fandom_score) || 0) + 25,
              unlocked_autographs: Array.from(new Set([...prevAutos, creatorName]))
            })
            .eq('id', user.id);
        }
      }

      await supabase
        .from('bingo_codes')
        .update({ times_used: timesUsed + 1 })
        .eq('id', codeRow.id);

      const nextHunts = Array.from(new Set([...unlockedAutographNames, creatorName]));
      setUnlockedAutographNames(nextHunts);
      try {
        localStorage.setItem('am_bingo_hunts', JSON.stringify(nextHunts));
      } catch {}

      setPinInput('');
      setPinFeedback({
        ok: true,
        msg: `Unlocked ${creatorName}'s Gold Autograph (+25 PTS)!`
      });
      window.dispatchEvent(new Event('bingoUpdated'));
      window.dispatchEvent(new Event('profileUpdated'));
    } catch {
      setPinFeedback({ ok: false, msg: 'Network error — please try again.' });
    } finally {
      setPinBusy(false);
    }
  };

  const availableBgSkins = useMemo(() => {
    return cardSkins.filter((skin: any) => {
      const isBuiltIn = isDefaultBuiltInSkin(skin);
      const isFree = isFreeStoreSkin(skin);
      const isOwned =
        unlockedSkins.includes(String(skin.id)) ||
        unlockedSkins.includes(String(skin.image_url)) ||
        (equippedSkinUrl && skin.image_url === equippedSkinUrl);
      return isBuiltIn || isFree || isOwned;
    });
  }, [cardSkins, unlockedSkins, equippedSkinUrl]);

  const handleSelectHavenBackground = async (nextBgUrl: string) => {
    if (isReadOnlyViewer) return;
    setCustomHavenBg(nextBgUrl);
    setSavingBg(true);
    try {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (user) {
        localStorage.setItem(`am_haven_bg_${user.id}`, nextBgUrl);
        await supabase
          .from('profiles')
          .update({ hype_haven_bg_url: nextBgUrl || null })
          .eq('id', user.id);
      }
      setShowBgPickerModal(false);
    } finally {
      setSavingBg(false);
    }
  };

  const handleStagingUnlockBook = async (book: CollectableBookItem) => {
    if (!activeUserId || isReadOnlyViewer) {
      if (!activeUserId && onLoginClick) onLoginClick();
      return;
    }
    const bid = String(book.id);
    const next = new Set(ownedBookIds);
    next.add(bid);
    setOwnedBookIds(next);
    try {
      localStorage.setItem(`am_unlocked_books_${activeUserId}`, JSON.stringify(Array.from(next)));
    } catch {}
    await supabase
      .from('user_collectable_books')
      .upsert([{ user_id: activeUserId, book_id: bid }], { onConflict: 'user_id,book_id' });
  };

  // BUILD BOOSTER PACK DOCK — INCLUDES FULL TARGET SET SLOTS (DEFAULT 50)
  const setDeckCases = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        setName: string;
        wrapperUrl: string;
        packTitle: string;
        cardPoolIds: string[];
        assignedCardsCount: number;
        totalSlots: number;
        ownedCards: number;
      }
    >();

    vaultPacks.forEach(pk => {
      const sName = (pk.set_name || pk.title || 'Saturday AM Manga Set').trim();
      const explicitPool: string[] = Array.isArray(pk.card_pool_ids)
        ? pk.card_pool_ids.filter(Boolean).map(String)
        : [];
      const key = map.has(sName) ? `${sName}__${pk.id}` : sName;

      const matchingCards =
        explicitPool.length > 0
          ? vaultCards.filter(c => explicitPool.includes(String(c.id)))
          : vaultCards.filter(
              c => (c.set_name || 'Saturday AM Manga Set').trim() === sName
            );

      const rawTarget = Number(
        pk.target_set_size ??
          pk.set_total ??
          pk.book_config?.target_set_size ??
          DEFAULT_PACK_TARGET_SET_SIZE
      );
      const cleanTarget =
        Number.isFinite(rawTarget) && rawTarget > 0
          ? Math.round(rawTarget)
          : DEFAULT_PACK_TARGET_SET_SIZE;
      const totalSlots = Math.max(matchingCards.length, cleanTarget);
      const ownedCount = matchingCards.filter(c => Boolean(ownedMap[String(c.id)])).length;

      map.set(key, {
        key,
        setName: sName,
        wrapperUrl: pk.wrapper_image_url || DEFAULT_WRAPPER_URL,
        packTitle: pk.title || sName,
        cardPoolIds: explicitPool,
        assignedCardsCount: matchingCards.length,
        totalSlots,
        ownedCards: ownedCount
      });
    });

    vaultCards.forEach(c => {
      const sName = (c.set_name || 'Saturday AM Manga Set').trim();
      if (sName.toLowerCase() === 'unassigned vault') return;
      const alreadyCovered = Array.from(map.values()).some(
        entry =>
          entry.cardPoolIds.includes(String(c.id)) ||
          (entry.cardPoolIds.length === 0 && entry.setName === sName)
      );
      if (!alreadyCovered) {
        if (!map.has(sName)) {
          map.set(sName, {
            key: sName,
            setName: sName,
            wrapperUrl: vaultPacks[0]?.wrapper_image_url || DEFAULT_WRAPPER_URL,
            packTitle: sName,
            cardPoolIds: [],
            assignedCardsCount: 0,
            totalSlots: DEFAULT_PACK_TARGET_SET_SIZE,
            ownedCards: 0
          });
        }
        const entry = map.get(sName)!;
        entry.assignedCardsCount += 1;
        entry.totalSlots = Math.max(entry.totalSlots, entry.assignedCardsCount);
        if (ownedMap[String(c.id)]) {
          entry.ownedCards += 1;
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const aHasOwned = a.ownedCards > 0 ? 1 : 0;
      const bHasOwned = b.ownedCards > 0 ? 1 : 0;
      if (aHasOwned !== bHasOwned) return bHasOwned - aHasOwned;
      if (b.ownedCards !== a.ownedCards) return b.ownedCards - a.ownedCards;
      const aPct = a.totalSlots > 0 ? a.ownedCards / a.totalSlots : 0;
      const bPct = b.totalSlots > 0 ? b.ownedCards / b.totalSlots : 0;
      if (bPct !== aPct) return bPct - aPct;
      return a.packTitle.localeCompare(b.packTitle);
    });
  }, [vaultCards, vaultPacks, ownedMap]);

  useEffect(() => {
    if (setDeckCases.length === 0) return;
    if (!selectedSet || !setDeckCases.some(s => s.key === selectedSet)) {
      setSelectedSet(setDeckCases[0].key);
    }
  }, [setDeckCases, selectedSet]);

  const activeSetMeta = useMemo(
    () => setDeckCases.find(s => s.key === selectedSet) || setDeckCases[0] || null,
    [setDeckCases, selectedSet]
  );

  const activeSetCleanWrapperArt = useMemo(() => {
    if (!activeSetMeta?.wrapperUrl) return DEFAULT_WRAPPER_URL;
    return parseWrapperUrlCrop(activeSetMeta.wrapperUrl).cleanUrl || DEFAULT_WRAPPER_URL;
  }, [activeSetMeta]);

  const setScopedCards = useMemo<BinderCardEntry[]>(() => {
    if (!activeSetMeta) return vaultCards;
    if (activeSetMeta.cardPoolIds.length > 0) {
      const cardLookup = new Map(vaultCards.map(c => [String(c.id), c]));
      return activeSetMeta.cardPoolIds
        .map((id, idx) => {
          const found = cardLookup.get(String(id));
          if (!found) return null;
          return {
            ...found,
            card_number: String(idx + 1).padStart(3, '0')
          };
        })
        .filter(Boolean) as BinderCardEntry[];
    }
    return vaultCards.filter(
      c => (c.set_name || 'Saturday AM Manga Set').trim() === activeSetMeta.setName
    );
  }, [vaultCards, activeSetMeta]);

  const activeSetTotalSlots = useMemo(() => {
    if (!activeSetMeta) {
      return Math.max(setScopedCards.length, DEFAULT_PACK_TARGET_SET_SIZE);
    }
    return Math.max(setScopedCards.length, activeSetMeta.totalSlots || DEFAULT_PACK_TARGET_SET_SIZE);
  }, [activeSetMeta, setScopedCards.length]);

  const fullSetBinderSlots = useMemo<BinderCardEntry[]>(() => {
    const slots: BinderCardEntry[] = [...setScopedCards];
    for (let slotNum = slots.length + 1; slotNum <= activeSetTotalSlots; slotNum++) {
      const padded = String(slotNum).padStart(3, '0');
      slots.push({
        id: `unassigned_slot_${activeSetMeta?.key || 'set'}_${padded}`,
        name: '???',
        set_name: activeSetMeta?.setName || 'Saturday AM Manga Set',
        rarity: 'common',
        card_number: padded,
        front_image_url: '',
        isUnassignedPlaceholder: true
      });
    }
    return slots;
  }, [setScopedCards, activeSetTotalSlots, activeSetMeta]);

  const ownedInCurrentScope = useMemo(
    () => setScopedCards.filter(c => Boolean(ownedMap[String(c.id)])).length,
    [setScopedCards, ownedMap]
  );

  useEffect(() => {
    if (havenTab !== 'cards' || ownedInCurrentScope === 0) return;
    setShowInteractHint(true);
    setFadingInteractHint(false);
    const fadeTimer = window.setTimeout(() => setFadingInteractHint(true), 3900);
    const hideTimer = window.setTimeout(() => setShowInteractHint(false), 4600);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [havenTab, selectedSet, ownedInCurrentScope]);

  const greedIslandFullList = useMemo<BinderCardEntry[]>(() => {
    if (!rarityFilter) return fullSetBinderSlots;
    return setScopedCards.filter(c => normalizeRarity(c.rarity) === rarityFilter);
  }, [fullSetBinderSlots, setScopedCards, rarityFilter]);

  // Reset Binder back to the clean 3-row preview whenever switching pack set or rarity filter
  useEffect(() => {
    setIsCardsGridExpanded(false);
  }, [selectedSet, rarityFilter]);

  const effectivelyLoggedIn = isLoggedIn || hasSessionUser || isReadOnlyViewer;
  const assignedPlayableCards = vaultCards.filter(
    c => String(c.set_name || '').trim().toLowerCase() !== 'unassigned vault'
  );
  const sumPackTargetSlots = setDeckCases.reduce((sum, s) => sum + s.totalSlots, 0);
  const totalPlayableCardCount = Math.max(
    sumPackTargetSlots,
    assignedPlayableCards.length > 0 ? assignedPlayableCards.length : vaultCards.length,
    DEFAULT_PACK_TARGET_SET_SIZE
  );
  const totalOwnedCardsAllSets = Object.keys(ownedMap).length;

  const totalMasteryItems =
    totalOwnedCardsAllSets + unlockedAutographsCount + sortedUserAvatars.length;
  const totalVaultItems =
    totalPlayableCardCount + autographRoster.length + totalExclusiveVaultAvatarsCount;
  const globalMasteryPct =
    totalVaultItems > 0 ? Math.round((totalMasteryItems / totalVaultItems) * 100) : 0;

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number | string) => String(n).padStart(3, '0');

  // BINDER VIEW ONLY: First 3 rows (15 cards) shown initially, expandable via See All button!
  const visibleGreedIslandCards = isCardsGridExpanded
    ? greedIslandFullList
    : greedIslandFullList.slice(0, GREED_ISLAND_3_ROWS_LIMIT);

  const visibleAutographs = isAutographsExpanded
    ? autographRoster
    : autographRoster.slice(0, AUTOGRAPHS_3_ROWS_LIMIT);

  const visibleCoverBooks = isBooksExpanded
    ? vaultBooks
    : vaultBooks.slice(0, BOOK_COVERS_3_ROWS_LIMIT);

  const visibleAvatarsList = isAvatarsExpanded
    ? sortedUserAvatars
    : sortedUserAvatars.slice(0, AVATARS_3_ROWS_LIMIT);

  const sigilNodes = [
    {
      id: 'cards' as const,
      title: 'Trading Cards Binder',
      count: `${pad2(totalOwnedCardsAllSets)}/${pad2(totalPlayableCardCount)}`,
      RenderIcon: IconTradingCards
    },
    ...(isReadOnlyViewer
      ? [
          {
            id: 'skins' as const,
            title: 'Hype Card Skin Rolodex',
            count: pad2(safeVisitorSkins.length),
            RenderIcon: IconCardSkinRolodex
          }
        ]
      : []),
    {
      id: 'autographs' as const,
      title: 'Creator Autographs',
      count: `${pad2(unlockedAutographsCount)}/${pad2(autographRoster.length)}`,
      RenderIcon: IconAutographNib
    },
    {
      id: 'avatars' as const,
      title: 'Exclusive Avatars',
      count: `${pad2(sortedUserAvatars.length)}/${pad2(totalExclusiveVaultAvatarsCount)}`,
      RenderIcon: IconAvatarPortrait
    }
  ];

  const makeItemLikeKey = (type: string, rawId: string) =>
    `${activeUserId || 'anon'}:${type}:${rawId}`;

  return (
    <div
      id="hype-haven-binder-root"
      className={isReadOnlyViewer ? 'mt-3 px-3 sm:px-6' : 'mt-8 px-4 sm:px-6'}
    >
      <style>{`
        @keyframes samGoldFoilGlow {
          0%, 100% { filter: drop-shadow(0 0 8px rgba(254,154,0,0.75)); }
          50% { filter: drop-shadow(0 0 16px rgba(254,154,0,1)) drop-shadow(0 0 28px rgba(250,204,21,0.55)); }
        }
      `}</style>

      {/* =====================================================================
          ADVENTURER PLATE / SIGIL SHELL
      ===================================================================== */}
      <div className="relative rounded-[28px] p-[1.5px] bg-gradient-to-b from-[#fe9a00]/80 via-amber-500/20 to-[#fe9a00]/50 shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_45px_rgba(254,154,0,0.14)] overflow-hidden">
        <div className="relative rounded-[26.5px] bg-[#070709] overflow-hidden">
          {customHavenBg || (isReadOnlyViewer && equippedSkinUrl) ? (
            <>
              <img
                src={customHavenBg || equippedSkinUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-[0.34] scale-[1.03] transition-all duration-700"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(7,7,9,0.82) 0%, rgba(7,7,9,0.44) 38%, rgba(7,7,9,0.52) 68%, rgba(7,7,9,0.9) 100%)'
                }}
              />
            </>
          ) : (
            <>
              <img
                src={
                  havenTab === 'bookshelf' && vaultBooks[0]?.front_cover_url
                    ? vaultBooks[0].front_cover_url
                    : havenTab === 'avatars' && sortedUserAvatars[0]?.image_url
                    ? (isSelectedExclusiveAvatar ? selectedAvatarUrl : '') ||
                      sortedUserAvatars[0]?.image_url
                    : activeSetCleanWrapperArt
                }
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-20 transition-all duration-1000"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 38%, rgba(12,12,16,0.25) 0%, rgba(7,7,9,0.94) 76%)'
                }}
              />
            </>
          )}

          <div
            className="pointer-events-none absolute inset-0 opacity-[0.1]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(254, 154, 0, 0.55) 1px, transparent 1px)',
              backgroundSize: '22px 22px'
            }}
          />

          <PlateCornerReticles />

          {/* =================================================================
              TOP CREST BAR
          ================================================================= */}
          <div className="relative z-30 px-4 sm:px-6 pt-4 pb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-black/55 backdrop-blur-xl">
            <div className="flex items-center gap-3 min-w-0">
              {ownerAvatarNode ? (
                <div className="shrink-0">{ownerAvatarNode}</div>
              ) : ownerAvatarUrl ? (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-[#fe9a00] bg-zinc-900 shadow-[0_0_18px_rgba(254,154,0,0.35)] shrink-0">
                  <img src={ownerAvatarUrl} alt={ownerUsername} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                  <div className="absolute inset-1 rotate-45 rounded-[6px] bg-gradient-to-br from-yellow-300 via-[#fe9a00] to-amber-600 shadow-[0_0_20px_rgba(254,154,0,0.6)]" />
                  <div className="absolute inset-[5px] rotate-45 rounded-[4px] bg-zinc-950 flex items-center justify-center">
                    <div
                      style={goldHypeMaskStyle}
                      className="w-4 h-4 -rotate-45 bg-gradient-to-t from-amber-500 via-[#fe9a00] to-yellow-200"
                    />
                  </div>
                </div>
              )}

              <div className="min-w-0">
                <span className="block text-sm sm:text-base font-black italic uppercase tracking-wider text-white truncate leading-none">
                  {ownerUsername}
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <h2 className="text-xs sm:text-sm font-black italic uppercase tracking-[0.12em] text-[#fe9a00] leading-none">
                    HYPE HAVEN
                  </h2>
                  <span className="h-3 w-[1px] bg-zinc-700" />
                  <span className="text-[9.5px] font-mono font-black text-amber-300/90 tracking-widest">
                    {pad2(totalMasteryItems)}/{pad2(totalVaultItems)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-[2px] w-10 bg-gradient-to-r from-[#fe9a00] to-transparent rounded-full" />
                  <span className="text-[7.5px] font-mono uppercase tracking-[0.26em] text-zinc-400">
                    ARCHIVE • {globalMasteryPct}%
                  </span>
                </div>
              </div>
            </div>

            {ownerStats && (
              <div className="hidden xl:flex items-center gap-4 bg-black/55 border border-white/[0.08] rounded-2xl px-4 py-2">
                <div className="flex flex-col items-center min-w-[38px]">
                  <div className="w-3.5 h-3.5 bg-[#fe9a00] mb-0.5" style={goldHypeMaskStyle} />
                  <span className="text-xs font-black text-white leading-none">
                    {(ownerStats.total_hypes || 0).toLocaleString()}
                  </span>
                  <span className="text-[6.5px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
                    Hypes
                  </span>
                </div>
                <div className="w-px h-6 bg-white/[0.07]" />
                <div className="flex flex-col items-center min-w-[38px]">
                  <Heart className="w-3.5 h-3.5 text-[#fe9a00] mb-0.5" />
                  <span className="text-xs font-black text-white leading-none">
                    {(ownerStats.total_likes || 0).toLocaleString()}
                  </span>
                  <span className="text-[6.5px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
                    Likes
                  </span>
                </div>
                <div className="w-px h-6 bg-white/[0.07]" />
                <div className="flex flex-col items-center min-w-[44px]">
                  <img
                    src={APP_ICONS.QUICK_REACT}
                    alt="Comments"
                    className="w-3.5 h-3.5 object-contain mb-0.5"
                  />
                  <span className="text-xs font-black text-white leading-none">
                    {(ownerStats.quick_reacts || 0).toLocaleString()}
                  </span>
                  <span className="text-[6.5px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
                    Comments
                  </span>
                </div>
                <div className="w-px h-6 bg-white/[0.07]" />
                <div className="flex flex-col items-center min-w-[44px]">
                  <BookOpen className="w-3.5 h-3.5 text-[#fe9a00] mb-0.5" />
                  <span className="text-xs font-black text-white leading-none">
                    {(ownerStats.chapters_read || 0).toLocaleString()}
                  </span>
                  <span className="text-[6.5px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
                    Chapters
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 sm:gap-2.5 ml-auto flex-wrap">
              <div className="flex items-center gap-2 sm:gap-3 bg-black/70 backdrop-blur-xl px-3 py-1.5 rounded-2xl border border-white/10">
                {sigilNodes.map(node => {
                  const active = havenTab === node.id;
                  const CustomSvg = node.RenderIcon;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      title={node.title}
                      onClick={() => setHavenTab(node.id)}
                      className="group relative flex flex-col items-center gap-0.5 cursor-pointer px-0.5"
                    >
                      <div
                        className={`w-8 h-8 rotate-45 rounded-[8px] flex items-center justify-center transition-all duration-300 ${
                          active
                            ? 'bg-gradient-to-br from-[#fe9a00] to-amber-300 text-black scale-110 shadow-[0_0_20px_rgba(254,154,0,0.65)]'
                            : 'bg-zinc-900/90 border border-zinc-700/80 text-zinc-300 group-hover:border-[#fe9a00]/70 group-hover:text-white'
                        }`}
                      >
                        <CustomSvg className="w-3.5 h-3.5 -rotate-45" />
                      </div>
                      <span
                        className={`text-[7px] font-mono font-black tracking-tighter mt-0.5 ${
                          active ? 'text-[#fe9a00]' : 'text-zinc-400 group-hover:text-zinc-200'
                        }`}
                      >
                        {node.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeUserId && (
                <LikeButton
                  targetType="profile"
                  targetId={activeUserId}
                  userId={effectiveLikeActorId}
                  variant="pill"
                  onRequireAuth={onLoginClick}
                />
              )}

              <button
                type="button"
                title="Toggle Hype Haven Comments"
                onClick={() => setIsCommentsOpen(prev => !prev)}
                className={`relative h-9 px-3 rounded-2xl border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                  isCommentsOpen
                    ? 'bg-[#fe9a00] border-[#fe9a00] text-black shadow-[0_0_16px_rgba(254,154,0,0.45)]'
                    : 'bg-black/75 border-white/15 text-zinc-300 hover:border-[#fe9a00] hover:text-[#fe9a00]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="text-[9px] font-mono font-black">{wallComments.length}</span>
              </button>

              {!isReadOnlyViewer && (
                <button
                  type="button"
                  title="Customize Hype Haven Card Skin Backdrop (PLUS)"
                  onClick={() => {
                    if (!isLoggedIn && !hasSessionUser) {
                      if (onLoginClick) onLoginClick();
                      return;
                    }
                    if (!isSubscriber) {
                      if (onUpsell) {
                        onUpsell({
                          title: 'PLUS Custom Haven Backdrop',
                          message:
                            'Saturday AM+ PLUS members can customize their Hype Haven showcase background using any unlocked or starter Hype Card Skin artwork!'
                        });
                      }
                      return;
                    }
                    setShowBgPickerModal(true);
                  }}
                  className={`relative w-9 h-9 rounded-2xl border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                    customHavenBg
                      ? 'bg-zinc-900/90 border-[#fe9a00] text-[#fe9a00]'
                      : 'bg-black/75 border-white/15 text-zinc-300 hover:border-[#fe9a00] hover:text-[#fe9a00]'
                  }`}
                >
                  <Wallpaper className="w-4 h-4" />
                  <Crown className="w-2.5 h-2.5 text-[#fe9a00] fill-[#fe9a00] absolute -top-1 -right-1 drop-shadow" />
                </button>
              )}

              {!isReadOnlyViewer && (
                <button
                  type="button"
                  title="Acquire Booster Packs in Store"
                  onClick={navigateToBoosterPacksStore}
                  className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#fe9a00] via-amber-400 to-yellow-500 hover:from-white hover:to-white text-black flex items-center justify-center shadow-[0_0_20px_rgba(254,154,0,0.45)] transition-transform hover:scale-105 cursor-pointer shrink-0"
                >
                  <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>

          {ownerStats && isReadOnlyViewer && (
            <div className="flex xl:hidden items-center justify-around px-4 py-2 border-b border-white/[0.06] bg-black/40 text-center">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-[#fe9a00]" style={goldHypeMaskStyle} />
                <span className="text-[11px] font-black text-white">
                  {(ownerStats.total_hypes || 0).toLocaleString()}
                </span>
                <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">
                  Hypes
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Heart className="w-3 h-3 text-[#fe9a00]" />
                <span className="text-[11px] font-black text-white">
                  {(ownerStats.total_likes || 0).toLocaleString()}
                </span>
                <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">
                  Likes
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <img src={APP_ICONS.QUICK_REACT} alt="" className="w-3 h-3 object-contain" />
                <span className="text-[11px] font-black text-white">
                  {(ownerStats.quick_reacts || 0).toLocaleString()}
                </span>
                <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">
                  Comments
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3 h-3 text-[#fe9a00]" />
                <span className="text-[11px] font-black text-white">
                  {(ownerStats.chapters_read || 0).toLocaleString()}
                </span>
                <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">
                  Chapters
                </span>
              </div>
            </div>
          )}

          {/* =================================================================
              MAIN EXHIBITION BODY + COLLAPSIBLE RIGHT COMMENT SECTION
          ================================================================= */}
          <div className="relative z-20 flex flex-col lg:flex-row items-stretch">
            <div className="flex-1 min-w-0 p-4 sm:p-6 flex flex-col justify-between">
              {havenTab === 'cards' ? (
                /* =============================================================
                   TAB 1: TRADING CARDS (BINDER VIEW ONLY — 3 ROWS COLLAPSIBLE!)
                ============================================================= */
                <div className="relative flex flex-col justify-between gap-4">
                  {/* Auto-Vanishing 3D Card Interaction Prompt */}
                  {effectivelyLoggedIn && ownedInCurrentScope > 0 && showInteractHint && (
                    <div
                      onClick={() => setShowInteractHint(false)}
                      className={`pointer-events-auto mx-auto z-40 px-4 py-1.5 rounded-full bg-black/90 backdrop-blur-md border border-[#fe9a00]/70 shadow-[0_0_22px_rgba(254,154,0,0.3)] flex items-center gap-2 cursor-pointer transition-opacity duration-700 ${
                        fadingInteractHint ? 'opacity-0' : 'opacity-100'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#fe9a00] animate-pulse shrink-0" />
                      <span className="text-[9.5px] sm:text-[10px] font-mono font-black uppercase tracking-widest text-amber-200">
                        Hover any collected card for 3D parallax • Tap to enlarge
                      </span>
                    </div>
                  )}

                  {/* Uncollected Pack Banner (Top Callout Only When 0 Owned in Active Set) */}
                  {effectivelyLoggedIn && activeSetMeta && ownedInCurrentScope === 0 && (
                    <div className="rounded-2xl bg-black/80 backdrop-blur-md border border-[#fe9a00]/45 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-[8px] font-mono font-black uppercase tracking-widest text-zinc-400">
                          00 / {pad2(activeSetTotalSlots)} COLLECTED
                        </span>
                        <span className="text-xs font-black italic uppercase tracking-wider text-white">
                          {activeSetMeta.packTitle}
                        </span>
                      </div>
                      {!isReadOnlyViewer && (
                        <button
                          type="button"
                          onClick={navigateToBoosterPacksStore}
                          className="px-4 py-1.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[9.5px] flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <ShoppingBag className="w-3 h-3 stroke-[2.5]" />
                          <span>Start Collecting</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* BINDER STAGE */}
                  {!effectivelyLoggedIn ? (
                    <div className="my-auto py-16 flex flex-col items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={onLoginClick}
                        className="group relative w-16 h-16 rotate-45 rounded-2xl bg-zinc-900 border-2 border-[#fe9a00] flex items-center justify-center shadow-[0_0_30px_rgba(254,154,0,0.3)] hover:bg-[#fe9a00] transition-all cursor-pointer"
                      >
                        <Lock className="w-6 h-6 -rotate-45 text-[#fe9a00] group-hover:text-black" />
                      </button>
                      <span className="text-[10px] font-mono font-black uppercase tracking-[0.3em] text-amber-200/80">
                        SYNC ACCOUNT
                      </span>
                    </div>
                  ) : greedIslandFullList.length === 0 ? (
                    <div className="my-auto py-16 flex flex-col items-center justify-center gap-3">
                      <div className="w-14 h-14 rotate-45 rounded-2xl border border-dashed border-zinc-700 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 -rotate-45 text-zinc-600" />
                      </div>
                      <span className="text-[9px] font-mono font-black uppercase tracking-[0.28em] text-zinc-400">
                        {rarityFilter
                          ? `NO ${RARITY_META[rarityFilter].label} CARDS IN THIS PACK`
                          : '00 / SLOTS'}
                      </span>
                      {rarityFilter && (
                        <button
                          type="button"
                          onClick={() => setRarityFilter(null)}
                          className="px-3.5 py-1.5 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/10 text-[9px] font-black uppercase tracking-widest cursor-pointer transition-colors"
                        >
                          Show All Rarities
                        </button>
                      )}
                    </div>
                  ) : (
                    /* BINDER GRID VIEW (FIRST 3 ROWS REVEALED BY DEFAULT + COLLAPSIBLE SEE MORE/ALL) */
                    <div className="relative rounded-2xl bg-black/75 backdrop-blur-md border border-[#fe9a00]/35 p-3.5 sm:p-5 shadow-[inset_0_0_40px_rgba(0,0,0,0.9)] space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {visibleGreedIslandCards.map((card, idx) => {
                          const isPlaceholder = Boolean(card.isUnassignedPlaceholder);
                          const ownedInfo = isPlaceholder ? undefined : ownedMap[String(card.id)];
                          const isOwned = Boolean(ownedInfo);
                          const isNewForOwner =
                            isViewingOwnHaven && isOwned && unseenCardIds.has(String(card.id));
                          const slotNum = pad3(card.card_number || idx + 1);
                          const normR = normalizeRarity(card.rarity);

                          return (
                            <div
                              key={card.id}
                              className="relative rounded-xl p-1.5 bg-zinc-950/85 border border-white/[0.07] shadow-inner flex flex-col gap-1.5"
                            >
                              {isOwned && ownedInfo ? (
                                <>
                                  <div
                                    onClick={() => {
                                      setShowInteractHint(false);
                                      handleInspectCardAndClearNew(card);
                                    }}
                                    className="relative cursor-pointer group transition-transform duration-300 hover:scale-[1.03] hover:z-20"
                                  >
                                    <MarvelSnap3DCard card={card} compact />
                                    {ownedInfo.pull_count > 1 && (
                                      <span className="absolute top-1.5 left-1.5 z-30 px-1.5 py-0.5 rounded-full bg-black/90 border border-[#fe9a00] text-[#fe9a00] text-[7.5px] font-mono font-black pointer-events-none">
                                        ×{ownedInfo.pull_count}
                                      </span>
                                    )}
                                    {isNewForOwner && (
                                      <span className="absolute top-1.5 right-1.5 z-30 px-2 py-0.5 rounded-full bg-gradient-to-r from-red-500 via-[#fe9a00] to-yellow-300 text-black text-[7.5px] font-black uppercase tracking-widest shadow-[0_0_12px_rgba(254,154,0,0.9)] animate-pulse pointer-events-none">
                                        NEW
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between px-1 pb-0.5">
                                    <span className="text-[7.5px] font-mono font-black text-zinc-400 truncate">
                                      NO.{slotNum}
                                    </span>
                                    <LikeButton
                                      targetType="haven_item"
                                      targetId={makeItemLikeKey('card', String(card.id))}
                                      ownerId={activeUserId}
                                      itemType="card"
                                      userId={effectiveLikeActorId}
                                      variant="mini"
                                      onRequireAuth={onLoginClick}
                                    />
                                  </div>
                                </>
                              ) : (
                                <GreedIslandLockedSlot
                                  slotNumber={slotNum}
                                  seriesLogoUrl={
                                    isPlaceholder ? undefined : resolveCardSeriesLogo(card)
                                  }
                                  seriesTitle={card.series_title}
                                  rarity={normR}
                                  isReleasingSoon={isPlaceholder}
                                  onClick={() => {
                                    if (!isPlaceholder && !isReadOnlyViewer) {
                                      navigateToBoosterPacksStore();
                                    }
                                  }}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {greedIslandFullList.length > GREED_ISLAND_3_ROWS_LIMIT && (
                        <div className="pt-2 flex justify-center">
                          <button
                            type="button"
                            onClick={() => setIsCardsGridExpanded(prev => !prev)}
                            className="px-6 py-2.5 rounded-full bg-black/90 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-[#fe9a00]/60 text-[10px] font-mono font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_20px_rgba(254,154,0,0.2)]"
                          >
                            {isCardsGridExpanded ? (
                              <>
                                <ChevronUp className="w-4 h-4" /> Show Less (First 3 Rows)
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-4 h-4" /> See All {greedIslandFullList.length}{' '}
                                Binder Slots (+
                                {greedIslandFullList.length - GREED_ISLAND_3_ROWS_LIMIT} More)
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* =========================================================
                      BOTTOM HUD DOCK (PACK SELECTOR + RARITY FILTERS)
                  ========================================================= */}
                  <div className="pt-2 border-t border-white/[0.07] flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      {/* Bottom-Left: Compact Non-Foil Pack Selector */}
                      <div className="flex items-end gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                        {setDeckCases.map(sc => {
                          const isSelected = sc.key === selectedSet;
                          const hasCollected = sc.ownedCards > 0;
                          return (
                            <button
                              key={sc.key}
                              type="button"
                              title={`${sc.packTitle} (${sc.ownedCards}/${sc.totalSlots})`}
                              onClick={() => setSelectedSet(sc.key)}
                              className="group relative shrink-0 flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                            >
                              <CleanPackThumbnailVisual
                                wrapperUrl={sc.wrapperUrl}
                                title={sc.packTitle}
                                hasCollectedCards={hasCollected}
                                isSelected={isSelected}
                                compact
                              />
                              <span
                                className={`px-2 py-0.5 rounded-full text-[7.5px] font-mono font-black tracking-tight ${
                                  isSelected
                                    ? hasCollected
                                      ? 'bg-[#fe9a00] text-black'
                                      : 'bg-white text-black'
                                    : hasCollected
                                    ? 'bg-black/80 border border-[#fe9a00]/45 text-amber-300'
                                    : 'bg-black/70 border border-white/10 text-zinc-500'
                                }`}
                              >
                                {pad2(sc.ownedCards)}/{pad2(sc.totalSlots)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Bottom-Right: Common / Rare / Ultra Rare Filter Pills */}
                      <div className="flex flex-wrap items-center gap-2 ml-auto">
                        <div className="flex items-center gap-1.5 bg-black/80 backdrop-blur-xl p-1 rounded-2xl border border-white/10">
                          {(
                            [
                              {
                                id: 'common' as CardRarity,
                                label: 'Common',
                                activeClass:
                                  'bg-sky-400 text-black border-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.45)]',
                                idleClass:
                                  'bg-zinc-900/90 text-zinc-300 border-white/10 hover:border-sky-400/50 hover:text-white'
                              },
                              {
                                id: 'rare' as CardRarity,
                                label: 'Rare',
                                activeClass:
                                  'bg-purple-500 text-white border-amber-300 shadow-[0_0_12px_rgba(168,85,247,0.5)]',
                                idleClass:
                                  'bg-zinc-900/90 text-zinc-300 border-white/10 hover:border-purple-400/50 hover:text-white'
                              },
                              {
                                id: 'ultra_rare' as CardRarity,
                                label: 'Ultra Rare',
                                activeClass:
                                  'bg-gradient-to-r from-[#fe9a00] via-amber-400 to-yellow-300 text-black border-yellow-200 shadow-[0_0_14px_rgba(254,154,0,0.55)]',
                                idleClass:
                                  'bg-zinc-900/90 text-zinc-300 border-white/10 hover:border-[#fe9a00]/60 hover:text-amber-200'
                              }
                            ]
                          ).map(pill => {
                            const isActive = rarityFilter === pill.id;
                            return (
                              <button
                                key={pill.id}
                                type="button"
                                onClick={() =>
                                  setRarityFilter(prev => (prev === pill.id ? null : pill.id))
                                }
                                className={`px-2.5 py-1.5 rounded-xl border text-[8.5px] font-black uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap ${
                                  isActive ? pill.activeClass : pill.idleClass
                                }`}
                              >
                                {pill.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Footer Micro-Metadata Strip */}
                    <div className="flex items-center justify-between px-1 text-[9px] font-mono font-black uppercase tracking-widest">
                      <div className="inline-flex items-center gap-2 text-zinc-300 truncate">
                        <span className="w-1.5 h-1.5 rotate-45 bg-[#fe9a00] shrink-0" />
                        <span className="italic truncate">
                          {activeSetMeta?.packTitle || 'SATURDAY AM SET'}
                        </span>
                      </div>

                      <span className="px-2.5 py-0.5 rounded-full bg-black/75 border border-white/10 text-[#fe9a00] shrink-0">
                        {pad2(ownedInCurrentScope)}/{pad2(activeSetTotalSlots)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : havenTab === 'skins' ? (
                /* =============================================================
                   TAB 2 (VISITOR VIEW ONLY): EMBEDDED HYPE CARD SKIN ROLODEX
                ============================================================= */
                <div className="flex flex-col justify-between min-h-[520px] sm:min-h-[580px] gap-4">
                  <div className="relative flex-1 flex items-center justify-center my-auto py-4">
                    <div
                      onWheel={e => {
                        if (safeVisitorSkins.length <= 1) return;
                        const now = Date.now();
                        if (now - skinWheelCooldownRef.current < 130) return;
                        if (Math.abs(e.deltaY) < 10) return;
                        e.preventDefault();
                        skinWheelCooldownRef.current = now;
                        stepSkinRolodex(e.deltaY > 0 ? 1 : -1);
                      }}
                      onPointerDown={e => {
                        if (safeVisitorSkins.length <= 1) return;
                        skinDragStartYRef.current = e.clientY;
                        skinDragAccumYRef.current = 0;
                      }}
                      onPointerMove={e => {
                        if (skinDragStartYRef.current === null || safeVisitorSkins.length <= 1)
                          return;
                        const dy = e.clientY - skinDragStartYRef.current;
                        if (Math.abs(dy - skinDragAccumYRef.current) >= 34) {
                          const dir = dy > skinDragAccumYRef.current ? -1 : 1;
                          skinDragAccumYRef.current = dy;
                          stepSkinRolodex(dir);
                        }
                      }}
                      onPointerUp={() => {
                        skinDragStartYRef.current = null;
                        skinDragAccumYRef.current = 0;
                      }}
                      onPointerCancel={() => {
                        skinDragStartYRef.current = null;
                        skinDragAccumYRef.current = 0;
                      }}
                      style={{ perspective: '1300px', touchAction: 'none' }}
                      className="relative w-full max-w-xl h-[340px] sm:h-[410px] flex items-center justify-center select-none overflow-visible cursor-ns-resize"
                    >
                      {safeVisitorSkins.map((skin, idx) => {
                        const offset = getSignedCircularOffset(
                          idx,
                          skinDrumIndex,
                          safeVisitorSkins.length
                        );
                        const absOff = Math.abs(offset);
                        if (absOff > 4) return null;

                        const isCenter = offset === 0;
                        const isEquipped = skin.image_url === equippedSkinUrl;

                        let translateY = 0;
                        let translateZ = 0;
                        let rotateX = 0;
                        let scale = 1;

                        if (isCenter) {
                          translateY = 0;
                          translateZ = 32;
                          rotateX = 0;
                          scale = 1;
                        } else if (offset < 0) {
                          translateY = -58 + (offset + 1) * 26;
                          translateZ = -absOff * 24;
                          rotateX = 14 + absOff * 3;
                          scale = 1 - absOff * 0.07;
                        } else {
                          translateY = 58 + (offset - 1) * 26;
                          translateZ = -absOff * 24;
                          rotateX = -14 - absOff * 3;
                          scale = 1 - absOff * 0.07;
                        }

                        const zIndex = 50 - absOff * 10 + (offset > 0 ? 1 : 0);
                        const opacity = absOff >= 4 ? 0.32 : 1 - absOff * 0.12;

                        return (
                          <div
                            key={skin.id || skin.image_url}
                            onClick={() => setSkinDrumIndex(idx)}
                            style={{
                              transformStyle: 'preserve-3d',
                              transform: `translate3d(0, ${translateY}px, ${translateZ}px) rotateX(${rotateX}deg) scale(${scale})`,
                              zIndex,
                              opacity,
                              transition:
                                'transform 0.46s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease'
                            }}
                            className={`absolute w-[90%] sm:w-[88%] cursor-pointer ${
                              isCenter
                                ? 'ring-2 ring-[#fe9a00] rounded-2xl shadow-[0_24px_55px_rgba(0,0,0,0.92)]'
                                : 'hover:brightness-110'
                            }`}
                          >
                            <HypeCardSkinVisual
                              skin={skin}
                              compact={!isCenter}
                              interactiveTilt={isCenter}
                              badgeText={isEquipped ? 'EQUIPPED' : undefined}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {safeVisitorSkins.length > 1 && (
                      <div className="flex flex-col items-center gap-2 ml-2 shrink-0 z-50">
                        <button
                          type="button"
                          onClick={() => stepSkinRolodex(-1)}
                          className="p-2.5 rounded-full bg-black/80 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/15 shadow-lg cursor-pointer transition-colors"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepSkinRolodex(1)}
                          className="p-2.5 rounded-full bg-black/80 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/15 shadow-lg cursor-pointer transition-colors"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {(() => {
                    const activeSkin =
                      safeVisitorSkins[skinDrumIndex % safeVisitorSkins.length] ||
                      safeVisitorSkins[0];
                    const skinKey = String(activeSkin?.id || activeSkin?.image_url || 'default');
                    return (
                      <div className="pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-2 text-[9px] font-mono font-black uppercase tracking-widest text-zinc-400">
                          <span className="w-1.5 h-1.5 rotate-45 bg-[#fe9a00]" />
                          <span>HYPE CARD SKIN ROLODEX</span>
                        </div>

                        <div className="inline-flex items-center gap-2.5 bg-black/85 backdrop-blur-xl border border-white/15 rounded-full pl-4 pr-2.5 py-1.5 shadow-2xl mx-auto">
                          <span className="w-2 h-2 rotate-45 bg-[#fe9a00]" />
                          <span className="text-xs font-black italic uppercase tracking-wider text-white">
                            {activeSkin?.name || 'Saturday White'}
                          </span>
                          <LikeButton
                            targetType="haven_item"
                            targetId={makeItemLikeKey('skin', skinKey)}
                            ownerId={activeUserId}
                            itemType="skin"
                            userId={effectiveLikeActorId}
                            variant="pill"
                            onRequireAuth={onLoginClick}
                          />
                        </div>

                        <span className="px-2.5 py-0.5 rounded-full bg-black/75 border border-white/10 text-[9px] font-mono font-black text-[#fe9a00]">
                          {pad2(skinDrumIndex + 1)}/{pad2(safeVisitorSkins.length)}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              ) : havenTab === 'bookshelf' ? (
                /* =============================================================
                   DORMANT 3D TANKŌBON EXHIBITION ALCOVE
                ============================================================= */
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rotate-45 bg-[#fe9a00]" />
                      <span className="text-[9px] font-mono font-black uppercase tracking-[0.25em] text-zinc-300">
                        TANKŌBON ARCHIVE • {pad2(ownedBookIds.size)}/{pad2(vaultBooks.length)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 bg-black/80 backdrop-blur-xl p-1 rounded-2xl border border-white/10">
                      <button
                        type="button"
                        title="Connected Spine Mural"
                        onClick={() => setShelfDisplayMode('spines')}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                          shelfDisplayMode === 'spines'
                            ? 'bg-[#fe9a00] text-black shadow-[0_0_14px_rgba(254,154,0,0.5)]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Library className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="3D Cover Showcase"
                        onClick={() => setShelfDisplayMode('covers')}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                          shelfDisplayMode === 'covers'
                            ? 'bg-[#fe9a00] text-black shadow-[0_0_14px_rgba(254,154,0,0.5)]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <GalleryHorizontalEnd className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {vaultBooks.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                      <div className="w-14 h-14 rotate-45 rounded-2xl border border-dashed border-zinc-700 flex items-center justify-center">
                        <IconTankobonBook className="w-5 h-5 -rotate-45 text-zinc-600" />
                      </div>
                      <span className="text-[9px] font-mono font-black uppercase tracking-[0.28em] text-zinc-500">
                        00 / VOLUMES
                      </span>
                    </div>
                  ) : shelfDisplayMode === 'spines' ? (
                    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-black/75 via-[#0e0b08]/90 to-black border border-white/[0.08] pt-8 px-6 pb-7 shadow-inner">
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-45"
                        style={{
                          background:
                            'radial-gradient(ellipse at 50% 0%, rgba(254,154,0,0.28) 0%, transparent 72%)'
                        }}
                      />

                      <div className="relative z-10 flex items-end justify-center sm:justify-start overflow-x-auto pb-0 pt-5 px-2 no-scrollbar min-h-[290px]">
                        {vaultBooks.map((book, idx) => {
                          const isOwned = ownedBookIds.has(String(book.id));
                          const curGroup = book.book_config?.set_group_id || '';
                          const nextGroup = vaultBooks[idx + 1]?.book_config?.set_group_id || '';
                          const isConnectedToNext = Boolean(curGroup && curGroup === nextGroup);

                          return (
                            <div
                              key={book.id}
                              className={isConnectedToNext ? 'mr-0' : 'mr-1.5'}
                            >
                              <ShelfSpineBookSlot
                                book={book}
                                isOwned={isOwned}
                                isFlushSetNeighbor={Boolean(curGroup)}
                                onClick={() => setInspectedBook(book)}
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div className="relative z-20 h-4 w-full rounded-b-xl bg-gradient-to-b from-zinc-800 via-zinc-950 to-black border-t border-[#fe9a00]/65 shadow-[0_14px_32px_rgba(0,0,0,0.95),0_-1px_12px_rgba(254,154,0,0.25)]">
                        <div className="absolute inset-x-8 top-[1px] h-[1px] bg-gradient-to-r from-transparent via-amber-200/70 to-transparent" />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 pt-2">
                        {visibleCoverBooks.map(book => {
                          const isOwned = ownedBookIds.has(String(book.id));
                          return (
                            <div
                              key={book.id}
                              onClick={() => setInspectedBook(book)}
                              className="group relative rounded-2xl bg-black/60 hover:bg-black/80 border border-white/[0.08] hover:border-[#fe9a00]/60 p-4 flex flex-col items-center transition-all duration-300 cursor-pointer"
                            >
                              {isOwned && (
                                <div
                                  className="absolute top-2.5 right-2.5 z-20"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <LikeButton
                                    targetType="haven_item"
                                    targetId={makeItemLikeKey('book', String(book.id))}
                                    ownerId={activeUserId}
                                    itemType="book"
                                    userId={effectiveLikeActorId}
                                    variant="mini"
                                    onRequireAuth={onLoginClick}
                                  />
                                </div>
                              )}
                              <Tankobon3DBook
                                book={book}
                                widthPx={148}
                                initialRotateY={30}
                                initialRotateX={6}
                                interactiveDrag={false}
                                isLocked={!isOwned}
                              />
                              <span className="mt-1.5 text-[9px] font-mono font-black uppercase tracking-widest text-zinc-300 group-hover:text-[#fe9a00] transition-colors">
                                {book.volume_label || 'VOL.01'}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {vaultBooks.length > BOOK_COVERS_3_ROWS_LIMIT && (
                        <div className="pt-1 flex justify-center">
                          <button
                            type="button"
                            onClick={() => setIsBooksExpanded(prev => !prev)}
                            className="px-5 py-2 rounded-full bg-black/85 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-[#fe9a00]/50 text-[9px] font-mono font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer shadow-lg"
                          >
                            {isBooksExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" /> Collapse Shelf
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" /> Expand Shelf (+
                                {vaultBooks.length - BOOK_COVERS_3_ROWS_LIMIT})
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : havenTab === 'autographs' ? (
                /* =============================================================
                   TAB 4: CREATOR AUTOGRAPHS
                ============================================================= */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rotate-45 bg-[#fe9a00]" />
                      <span className="text-[9px] font-mono font-black uppercase tracking-[0.25em] text-zinc-300">
                        GOLD FOIL AUTOGRAPHS • {pad2(unlockedAutographsCount)}/
                        {pad2(autographRoster.length)}
                      </span>
                    </div>

                    {!isReadOnlyViewer && (
                      <button
                        type="button"
                        onClick={() => {
                          setPinFeedback(null);
                          setPinModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-black/80 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/60 text-[9px] font-mono font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer shadow-lg"
                      >
                        <KeyRound className="w-3 h-3" /> + Redeem PIN
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {visibleAutographs.map(cr => {
                      const isOwned = isCreatorAutographOwned(cr.name);
                      return (
                        <div
                          key={cr.id}
                          onClick={() => {
                            if (isOwned) {
                              setInspectedAutograph({ ...cr, isUnlocked: true });
                            } else if (!isReadOnlyViewer) {
                              setPinFeedback(null);
                              setPinModalOpen(true);
                            }
                          }}
                          className={`group relative aspect-[1.55/1] rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer flex flex-col justify-between p-3 ${
                            isOwned
                              ? 'bg-gradient-to-br from-zinc-900/95 via-zinc-950/90 to-amber-950/40 border border-[#fe9a00]/85 shadow-[0_8px_25px_rgba(254,154,0,0.2)] hover:scale-[1.03]'
                              : 'bg-zinc-950/90 border border-white/[0.09] hover:border-white/25'
                          }`}
                        >
                          {isOwned && (
                            <div
                              className="absolute top-2 left-2 z-20"
                              onClick={e => e.stopPropagation()}
                            >
                              <LikeButton
                                targetType="haven_item"
                                targetId={makeItemLikeKey('autograph', cr.name.toLowerCase())}
                                ownerId={activeUserId}
                                itemType="autograph"
                                userId={effectiveLikeActorId}
                                variant="mini"
                                onRequireAuth={onLoginClick}
                              />
                            </div>
                          )}

                          <img
                            src={cr.avatar}
                            alt=""
                            aria-hidden="true"
                            className={`pointer-events-none select-none absolute right-0 inset-y-0 w-[60%] h-full object-cover object-top transition-all duration-500 ${
                              isOwned
                                ? 'opacity-75 saturate-110 contrast-105 group-hover:scale-105'
                                : 'grayscale contrast-110 opacity-45 group-hover:opacity-60'
                            }`}
                            style={{
                              WebkitMaskImage:
                                'linear-gradient(270deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 48%, rgba(0,0,0,0.22) 78%, transparent 100%)',
                              maskImage:
                                'linear-gradient(270deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 48%, rgba(0,0,0,0.22) 78%, transparent 100%)'
                            }}
                          />

                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background:
                                'linear-gradient(90deg, rgba(7,7,9,0.88) 0%, rgba(7,7,9,0.42) 52%, rgba(7,7,9,0.12) 100%)'
                            }}
                          />

                          <div className="relative z-10 flex-1 flex items-center justify-center px-1.5">
                            {isOwned ? (
                              cr.sigUrl ? (
                                <div
                                  style={{
                                    animation: 'samGoldFoilGlow 2.8s ease-in-out infinite',
                                    WebkitMaskImage: `url('${cr.sigUrl}')`,
                                    WebkitMaskSize: 'contain',
                                    WebkitMaskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                    maskImage: `url('${cr.sigUrl}')`,
                                    maskSize: 'contain',
                                    maskRepeat: 'no-repeat',
                                    maskPosition: 'center'
                                  }}
                                  className="w-full h-14 bg-gradient-to-tr from-yellow-200 via-[#fe9a00] to-amber-300"
                                />
                              ) : (
                                <IconAutographNib className="w-6 h-6 text-[#fe9a00]" />
                              )
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-black/75 border border-white/15 flex items-center justify-center shadow-lg group-hover:border-[#fe9a00]/70 transition-colors">
                                <Lock className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#fe9a00] transition-colors" />
                              </div>
                            )}
                          </div>

                          <div className="relative z-10 flex items-center justify-between gap-1.5 border-t border-white/[0.1] pt-1.5">
                            <span
                              className={`text-[9px] font-black italic uppercase tracking-wider truncate drop-shadow ${
                                isOwned ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-200'
                              }`}
                            >
                              {cr.name}
                            </span>
                            {isOwned && (
                              <span className="w-1.5 h-1.5 rotate-45 bg-[#fe9a00] shrink-0 shadow-[0_0_6px_#fe9a00]" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {autographRoster.length > AUTOGRAPHS_3_ROWS_LIMIT && (
                    <div className="pt-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setIsAutographsExpanded(prev => !prev)}
                        className="px-5 py-2 rounded-full bg-black/85 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-[#fe9a00]/50 text-[9px] font-mono font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer shadow-lg"
                      >
                        {isAutographsExpanded ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" /> Collapse Autographs
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" /> Show All Autographs (+
                            {autographRoster.length - AUTOGRAPHS_3_ROWS_LIMIT})
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* =============================================================
                   TAB 5: EXCLUSIVE AVATAR VAULT
                ============================================================= */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rotate-45 bg-[#fe9a00]" />
                      <span className="text-[9px] font-mono font-black uppercase tracking-[0.25em] text-zinc-300">
                        EXCLUSIVE AVATAR VAULT • {pad2(sortedUserAvatars.length)}/
                        {pad2(totalExclusiveVaultAvatarsCount)}
                      </span>
                    </div>

                    {!isReadOnlyViewer && (
                      <div className="flex items-center gap-2 ml-auto">
                        {hasPendingAvatarChange ? (
                          <div className="flex items-center gap-1.5 animate-fade-in">
                            <button
                              type="button"
                              disabled={isSavingAvatar}
                              onClick={() => setSelectedAvatarUrl(equippedAvatarUrl || '')}
                              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isSavingAvatar}
                              onClick={handleConfirmAvatarLockIn}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 shadow-[0_0_18px_rgba(254,154,0,0.45)] cursor-pointer"
                            >
                              {isSavingAvatar ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              )}
                              <span>Confirm Avatar</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                sessionStorage.setItem('am_open_store_category', 'avatars');
                              } catch {}
                              if (onNavigate) onNavigate({ action: 'shop' });
                            }}
                            className="px-3.5 py-1.5 rounded-full bg-black/80 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/60 text-[9px] font-mono font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer shadow-lg"
                          >
                            <ShoppingBag className="w-3 h-3" /> + Avatar Packs
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {!effectivelyLoggedIn ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={onLoginClick}
                        className="group relative w-16 h-16 rotate-45 rounded-2xl bg-zinc-900 border-2 border-[#fe9a00] flex items-center justify-center shadow-[0_0_30px_rgba(254,154,0,0.3)] hover:bg-[#fe9a00] transition-all cursor-pointer"
                      >
                        <Lock className="w-6 h-6 -rotate-45 text-[#fe9a00] group-hover:text-black" />
                      </button>
                      <span className="text-[10px] font-mono font-black uppercase tracking-[0.3em] text-amber-200/80">
                        SYNC ACCOUNT
                      </span>
                    </div>
                  ) : sortedUserAvatars.length === 0 ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-3.5 text-center">
                      <div className="w-14 h-14 rotate-45 rounded-2xl border border-dashed border-zinc-700 flex items-center justify-center">
                        <IconAvatarPortrait className="w-5 h-5 -rotate-45 text-zinc-600" />
                      </div>
                      <span className="text-[9px] font-mono font-black uppercase tracking-[0.28em] text-zinc-400">
                        NO EXCLUSIVE AVATARS UNLOCKED YET
                      </span>
                      {!isReadOnlyViewer && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              sessionStorage.setItem('am_open_store_category', 'avatars');
                            } catch {}
                            if (onNavigate) onNavigate({ action: 'shop' });
                          }}
                          className="px-4 py-2 rounded-full bg-[#fe9a00] hover:bg-white text-black text-[9.5px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-[0_0_18px_rgba(254,154,0,0.35)] transition-all cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" /> Browse Avatar Packs &amp; Bundles
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3.5 pt-1">
                        {visibleAvatarsList.map(avatar => {
                          const url = String(avatar.image_url || '');
                          const isCurrentlyEquipped = Boolean(url && url === equippedAvatarUrl);
                          const isPreviewSelected =
                            !isReadOnlyViewer && Boolean(url && url === selectedAvatarUrl);
                          const cleanName = String(avatar.name || 'Character')
                            .replace(/mmwog/i, '')
                            .trim();

                          return (
                            <div
                              key={avatar.id || url}
                              onClick={() => {
                                if (isReadOnlyViewer) {
                                  setInspectedAvatar(avatar);
                                  return;
                                }
                                setSelectedAvatarUrl(url);
                              }}
                              className={`group relative rounded-2xl p-2.5 flex flex-col items-center gap-2 transition-all duration-300 cursor-pointer ${
                                isPreviewSelected
                                  ? 'bg-gradient-to-b from-[#fe9a00]/20 via-zinc-900/95 to-black border-2 border-[#fe9a00] shadow-[0_0_24px_rgba(254,154,0,0.35)] scale-[1.03]'
                                  : isCurrentlyEquipped
                                  ? 'bg-zinc-900/90 border border-emerald-400/70 shadow-[0_0_18px_rgba(52,211,153,0.18)]'
                                  : 'bg-black/65 hover:bg-zinc-900/85 border border-white/[0.08] hover:border-[#fe9a00]/60'
                              }`}
                            >
                              <div
                                className="absolute top-1.5 left-1.5 z-20"
                                onClick={e => e.stopPropagation()}
                              >
                                <LikeButton
                                  targetType="haven_item"
                                  targetId={makeItemLikeKey('avatar', String(avatar.id || url))}
                                  ownerId={activeUserId}
                                  itemType="avatar"
                                  userId={effectiveLikeActorId}
                                  variant="mini"
                                  onRequireAuth={onLoginClick}
                                />
                              </div>

                              <button
                                type="button"
                                title="Inspect Full Portrait"
                                onClick={e => {
                                  e.stopPropagation();
                                  setInspectedAvatar(avatar);
                                }}
                                className="absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-full bg-black/75 text-zinc-400 hover:text-[#fe9a00] border border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                <Maximize2 className="w-2.5 h-2.5" />
                              </button>

                              <div
                                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-zinc-950 transition-transform duration-300 group-hover:scale-105 mt-2 ${
                                  isPreviewSelected
                                    ? 'ring-2 ring-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                                    : isCurrentlyEquipped
                                    ? 'ring-2 ring-emerald-400'
                                    : 'ring-1 ring-[#fe9a00]/40'
                                }`}
                              >
                                <img
                                  src={url}
                                  alt={cleanName}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              </div>

                              {isCurrentlyEquipped ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-black text-[7px] font-mono font-black uppercase tracking-widest leading-none">
                                  EQUIPPED
                                </span>
                              ) : isPreviewSelected ? (
                                <span className="px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[7px] font-mono font-black uppercase tracking-widest leading-none">
                                  SELECTED
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/50 text-[#fe9a00] text-[7px] font-mono font-black uppercase tracking-widest leading-none">
                                  OWNED
                                </span>
                              )}

                              <span className="w-full text-center text-[8.5px] font-black italic uppercase tracking-wider text-zinc-200 truncate">
                                {cleanName}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {hasPendingAvatarChange && (
                        <div className="flex sm:hidden items-center justify-between gap-3 bg-black/90 border border-[#fe9a00]/60 rounded-2xl px-3.5 py-2.5 mt-2">
                          <span className="text-[9px] font-mono font-black uppercase tracking-wider text-amber-200">
                            Tap Confirm to Equip Avatar
                          </span>
                          <button
                            type="button"
                            disabled={isSavingAvatar}
                            onClick={handleConfirmAvatarLockIn}
                            className="px-3.5 py-2 rounded-xl bg-[#fe9a00] text-black font-black uppercase tracking-widest text-[9.5px] flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            {isSavingAvatar ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Check className="w-3 h-3 stroke-[3]" />
                            )}
                            <span>Confirm</span>
                          </button>
                        </div>
                      )}

                      {sortedUserAvatars.length > AVATARS_3_ROWS_LIMIT && (
                        <div className="pt-1 flex justify-center">
                          <button
                            type="button"
                            onClick={() => setIsAvatarsExpanded(prev => !prev)}
                            className="px-5 py-2 rounded-full bg-black/85 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-[#fe9a00]/50 text-[9px] font-mono font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer shadow-lg"
                          >
                            {isAvatarsExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" /> Collapse Avatars
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" /> Show All Avatars (+
                                {sortedUserAvatars.length - AVATARS_3_ROWS_LIMIT})
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* ===============================================================
                COLLAPSIBLE RIGHT-HAND HYPE HAVEN COMMENTS DRAWER
            =============================================================== */}
            {isCommentsOpen && (
              <aside className="w-full lg:w-80 xl:w-[330px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/[0.1] bg-black/80 backdrop-blur-2xl flex flex-col justify-between max-h-[640px] animate-fade-in">
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#fe9a00]" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">
                      Haven Wall ({wallComments.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCommentsOpen(false)}
                    className="p-1 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
                  {wallComments.length === 0 ? (
                    <div className="py-12 px-3 text-center space-y-1.5">
                      <MessageSquare className="w-7 h-7 text-zinc-700 mx-auto" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                        No comments yet
                      </p>
                      <p className="text-[9.5px] font-bold text-zinc-600">
                        Drop the first note on {ownerUsername}&apos;s Hype Haven!
                      </p>
                    </div>
                  ) : (
                    wallComments.map(c => {
                      const canDelete =
                        Boolean(effectiveLikeActorId) &&
                        (String(effectiveLikeActorId) === String(c.user_id) ||
                          String(effectiveLikeActorId) === String(activeUserId));
                      const isCreatorOrStaff = [
                        'admin',
                        'staff',
                        'moderator',
                        'creator',
                        'core_creator'
                      ].includes(String(c.author_role || '').toLowerCase());

                      return (
                        <div
                          key={c.id}
                          className={`rounded-xl p-2.5 border transition-colors ${
                            isCreatorOrStaff
                              ? 'bg-gradient-to-r from-[#fe9a00]/15 via-zinc-950 to-black border-[#fe9a00]/70'
                              : 'bg-zinc-950/90 border-white/[0.08] hover:border-[#fe9a00]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div
                              onClick={() => {
                                if (onNavigate && c.user_id) {
                                  onNavigate({
                                    action: 'public-profile',
                                    userId: c.user_id,
                                    username: c.author_username
                                  });
                                }
                              }}
                              className="flex items-center gap-2 min-w-0 cursor-pointer group/cauthor"
                            >
                              {c.author_avatar ? (
                                <img
                                  src={c.author_avatar}
                                  alt={c.author_username}
                                  className="w-6 h-6 rounded-full object-cover border border-[#fe9a00]/60 shrink-0"
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-zinc-800 border border-[#fe9a00]/40 flex items-center justify-center shrink-0">
                                  <User className="w-3 h-3 text-[#fe9a00]" />
                                </div>
                              )}
                              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 group-hover/cauthor:underline truncate">
                                {c.author_username}
                              </span>
                            </div>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteWallComment(c.id)}
                                className="text-zinc-600 hover:text-red-400 cursor-pointer p-0.5"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-200 font-medium leading-snug break-words text-left">
                            {c.content}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handlePostWallComment}
                  className="p-3 border-t border-white/[0.08] bg-black/90 space-y-2"
                >
                  {commentWarning && (
                    <p className="text-[9.5px] font-bold text-red-400 text-left">
                      {commentWarning}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={240}
                      value={commentText}
                      onFocus={() => {
                        if (!effectiveLikeActorId && onLoginClick) onLoginClick();
                      }}
                      onChange={e => {
                        setCommentText(e.target.value);
                        if (commentWarning) setCommentWarning(null);
                      }}
                      placeholder={
                        effectiveLikeActorId
                          ? 'Hype up this collection...'
                          : 'Log in to comment...'
                      }
                      className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2 text-[11px] text-white placeholder-zinc-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!commentText.trim() || postingComment}
                      className="p-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </aside>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          MODAL 1: PLUS CUSTOM HYPE HAVEN CARD SKIN BACKDROP PICKER
      ===================================================================== */}
      {showBgPickerModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShowBgPickerModal(false)}
            className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-[#fe9a00]/80 rounded-3xl p-5 sm:p-6 max-w-2xl w-full max-h-[85vh] flex flex-col gap-4 shadow-[0_0_50px_rgba(254,154,0,0.28)] text-white"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <Crown className="w-5 h-5 text-[#fe9a00]" />
                  <h3 className="text-base sm:text-lg font-black italic uppercase tracking-wider">
                    Hype Haven <span className="text-[#fe9a00]">Plate Backdrop</span>
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBgPickerModal(false)}
                  className="p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto pr-1 custom-scrollbar">
                <button
                  type="button"
                  disabled={savingBg}
                  onClick={() => handleSelectHavenBackground('')}
                  className={`relative aspect-[1.58] rounded-xl overflow-hidden border-2 flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-zinc-900 to-black cursor-pointer transition-all ${
                    !customHavenBg
                      ? 'border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.45)]'
                      : 'border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <Sparkles className="w-5 h-5 text-[#fe9a00]" />
                  <span className="text-[9px] font-mono font-black uppercase tracking-widest text-zinc-300">
                    Obsidian Default
                  </span>
                </button>

                {availableBgSkins.map((sk: any) => {
                  const selected = customHavenBg === sk.image_url;
                  return (
                    <button
                      key={sk.id || sk.image_url}
                      type="button"
                      disabled={savingBg}
                      onClick={() => handleSelectHavenBackground(sk.image_url)}
                      className={`group relative aspect-[1.58] rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                        selected
                          ? 'border-[#fe9a00] scale-[1.02] shadow-[0_0_18px_rgba(254,154,0,0.5)]'
                          : 'border-zinc-800 hover:border-[#fe9a00]/60'
                      }`}
                    >
                      <img
                        src={sk.image_url}
                        alt={sk.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-2.5 py-1.5 flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase text-white truncate">
                          {sk.name}
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#fe9a00] shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 2: INLINE 5-DIGIT AUTOGRAPH PIN REDEMPTION
      ===================================================================== */}
      {pinModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setPinModalOpen(false)}
            className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-sm w-full space-y-4 text-center text-white shadow-[0_0_50px_rgba(254,154,0,0.3)] relative"
            >
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rotate-45 rounded-xl bg-[#fe9a00]/15 border border-[#fe9a00] flex items-center justify-center mx-auto">
                <KeyRound className="w-5 h-5 -rotate-45 text-[#fe9a00]" />
              </div>

              <h3 className="text-lg font-black italic uppercase tracking-wider">
                Redeem <span className="text-[#fe9a00]">Autograph PIN</span>
              </h3>

              <form onSubmit={handleRedeemAutographPin} className="space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  placeholder="•••••"
                  value={pinInput}
                  onChange={e => setPinInput(e.target.value)}
                  className="w-full bg-black border border-zinc-700 focus:border-[#fe9a00] rounded-xl py-3 text-center font-mono font-black tracking-[0.5em] text-xl text-[#fe9a00] outline-none"
                />
                {pinFeedback && (
                  <p
                    className={`text-xs font-bold ${
                      pinFeedback.ok ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {pinFeedback.msg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={pinBusy || !pinInput.trim()}
                  className="w-full py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs cursor-pointer disabled:opacity-40"
                >
                  {pinBusy ? 'Verifying...' : 'Unlock Gold Signature (+25 PTS)'}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 3: FULLSCREEN GOLD-FOIL AUTOGRAPH INSPECTOR
      ===================================================================== */}
      {inspectedAutograph &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setInspectedAutograph(null)}
            className="fixed inset-0 z-[9999] bg-black/94 backdrop-blur-2xl flex flex-col items-center justify-center p-4 animate-fade-in"
          >
            <button
              type="button"
              onClick={() => setInspectedAutograph(null)}
              className="fixed top-5 right-5 w-10 h-10 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/15 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              onClick={e => e.stopPropagation()}
              className="max-w-lg w-full flex flex-col items-center space-y-5 text-center"
            >
              <div className="flex items-center gap-3">
                <h3 className="text-2xl sm:text-3xl font-black italic uppercase text-white">
                  {inspectedAutograph.name}
                </h3>
                <LikeButton
                  targetType="haven_item"
                  targetId={makeItemLikeKey('autograph', inspectedAutograph.name.toLowerCase())}
                  ownerId={activeUserId}
                  itemType="autograph"
                  userId={effectiveLikeActorId}
                  variant="pill"
                  onRequireAuth={onLoginClick}
                />
              </div>

              <div className="w-full aspect-[2/1] bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 flex items-center justify-center shadow-[0_0_55px_rgba(254,154,0,0.3)]">
                {inspectedAutograph.sigUrl && (
                  <div
                    style={{
                      animation: 'samGoldFoilGlow 2.6s ease-in-out infinite',
                      WebkitMaskImage: `url('${inspectedAutograph.sigUrl}')`,
                      WebkitMaskSize: 'contain',
                      WebkitMaskRepeat: 'no-repeat',
                      WebkitMaskPosition: 'center',
                      maskImage: `url('${inspectedAutograph.sigUrl}')`,
                      maskSize: 'contain',
                      maskRepeat: 'no-repeat',
                      maskPosition: 'center'
                    }}
                    className="w-full h-full bg-gradient-to-tr from-yellow-200 via-[#fe9a00] to-amber-400"
                  />
                )}
              </div>

              {inspectedAutograph.seriesObjs.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {inspectedAutograph.seriesObjs.map((sObj: any) => (
                    <button
                      key={sObj.slug}
                      type="button"
                      onClick={() => {
                        setInspectedAutograph(null);
                        if (onNavigate) onNavigate(sObj);
                      }}
                      className="px-4 py-2.5 rounded-full bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer shadow-lg"
                    >
                      <ExternalSeriesIcon className="w-3.5 h-3.5" /> {sObj.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 4: FULL-SCREEN 3D TILT CARD INSPECTOR
      ===================================================================== */}
      {inspectedCard &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setInspectedCard(null)}
            className="fixed inset-0 z-[9999] bg-black/94 backdrop-blur-2xl flex flex-col items-center justify-center p-4 animate-fade-in"
          >
            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              className="fixed top-5 right-5 w-10 h-10 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              onClick={e => e.stopPropagation()}
              className="w-72 sm:w-84 space-y-4 flex flex-col items-center"
            >
              <MarvelSnap3DCard card={inspectedCard} />

              <div className="inline-flex items-center gap-2.5 bg-zinc-950/90 border border-white/10 rounded-full px-4 py-1.5">
                <span
                  className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                    RARITY_META[normalizeRarity(inspectedCard.rarity)].badgeBg
                  }`}
                >
                  {RARITY_META[normalizeRarity(inspectedCard.rarity)].label}
                </span>
                <span className="text-xs font-black italic uppercase text-white">
                  {inspectedCard.name}
                </span>
                <span className="text-[10px] font-mono font-black text-[#fe9a00]">
                  ×{ownedMap[String(inspectedCard.id)]?.pull_count || 1}
                </span>
                <LikeButton
                  targetType="haven_item"
                  targetId={makeItemLikeKey('card', String(inspectedCard.id))}
                  ownerId={activeUserId}
                  itemType="card"
                  userId={effectiveLikeActorId}
                  variant="pill"
                  onRequireAuth={onLoginClick}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 5: FULL-SCREEN 3D TANKŌBON / MAGAZINE COLLECTOR SHOWCASE
      ===================================================================== */}
      {inspectedBook &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const isOwned = ownedBookIds.has(String(inspectedBook.id));
            const rawNum =
              inspectedBook.book_config?.issue_number_big ||
              (inspectedBook.volume_label || '01').replace(/[^0-9A-Z]/gi, '') ||
              '01';
            const topWord = (inspectedBook.book_config?.footer_top_line || 'ISSUE').toUpperCase();
            const verticalLabel = `${topWord} #${rawNum}`;
            const showcasePages = Array.isArray(inspectedBook.preview_pages)
              ? inspectedBook.preview_pages.filter(Boolean).slice(0, 4)
              : [];

            return (
              <div
                onClick={() => {
                  setFullscreenPreviewPage(null);
                  setInspectedBook(null);
                }}
                className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-5 animate-fade-in overflow-y-auto"
              >
                <div
                  onClick={e => e.stopPropagation()}
                  className="relative w-full max-w-2xl rounded-2xl overflow-hidden border border-white/15 bg-[#050507] shadow-[0_28px_90px_rgba(0,0,0,0.95)] my-auto"
                >
                  <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/10 bg-black/80">
                    <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.18em] text-zinc-200">
                      COLLECTOR SHOWCASE • {verticalLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFullscreenPreviewPage(null);
                        setInspectedBook(null);
                      }}
                      className="w-7 h-7 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div
                    className="relative w-full py-6 sm:py-8 px-4 flex items-center justify-center overflow-hidden bg-[#050507]"
                    style={{
                      backgroundImage:
                        'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
                      backgroundSize: '28px 28px'
                    }}
                  >
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 48%, rgba(254,154,0,0.22) 0%, transparent 62%)'
                      }}
                    />

                    <span className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-md bg-black/80 border border-[#fe9a00]/50 text-[#fe9a00] text-[8.5px] font-black uppercase tracking-wider">
                      3D Interactive View
                    </span>
                    <span className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-black/80 border border-white/15 text-zinc-300 text-[8.5px] font-bold">
                      Drag to Rotate
                    </span>

                    <div className="relative z-10">
                      <Tankobon3DBook
                        book={inspectedBook}
                        widthPx={265}
                        initialRotateY={28}
                        initialRotateX={6}
                        interactiveDrag={true}
                        isLocked={!isOwned}
                      />
                    </div>
                  </div>

                  <div
                    className="relative bg-[#fe9a00] text-black px-4 sm:px-6 py-5 sm:py-6 flex gap-3 sm:gap-5 items-stretch"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(0,0,0,0.09) 1px, transparent 1px)',
                      backgroundSize: '6px 6px'
                    }}
                  >
                    <div className="shrink-0 flex items-center justify-center w-10 sm:w-12 select-none overflow-hidden">
                      <span
                        className="font-black uppercase tracking-wider text-3xl sm:text-4xl whitespace-nowrap"
                        style={{
                          writingMode: 'vertical-rl',
                          transform: 'rotate(180deg)',
                          color: 'transparent',
                          WebkitTextStroke: '1.5px rgba(255,255,255,0.92)'
                        }}
                      >
                        {verticalLabel}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3.5 text-left">
                      <div className="space-y-1">
                        <span className="block text-[9.5px] sm:text-[10px] font-black uppercase tracking-widest text-black/80">
                          About This {topWord === 'VOL' ? 'Volume' : 'Issue'}:
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black uppercase leading-tight tracking-tight text-black">
                          {inspectedBook.issue_headline || inspectedBook.title}
                        </h3>
                        {inspectedBook.issue_subhead && (
                          <p className="text-[10.5px] sm:text-xs font-black uppercase tracking-wide text-black/90">
                            {inspectedBook.issue_subhead}
                          </p>
                        )}
                        <p className="text-[11px] sm:text-xs font-bold leading-snug text-black/85 pt-0.5">
                          {inspectedBook.issue_lore ||
                            'Official Saturday AM collector edition. Add lore and preview pages from the 3D Tankōbon Studio.'}
                        </p>
                      </div>

                      {showcasePages.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="block text-[9px] font-black uppercase tracking-widest text-black/80">
                            Preview Pages (Tap to Enlarge)
                          </span>
                          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                            {showcasePages.map((pageUrl, idx) => (
                              <button
                                key={`${pageUrl}_${idx}`}
                                type="button"
                                onClick={() => setFullscreenPreviewPage(pageUrl)}
                                className="group relative aspect-[3/4] rounded-lg overflow-hidden bg-white border-2 border-white/85 shadow-md hover:scale-[1.04] hover:border-black transition-all cursor-pointer"
                                title={`View page ${idx + 1} full screen`}
                              >
                                <img
                                  src={pageUrl}
                                  alt={`Preview page ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center transition-colors">
                                  <Maximize2 className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 drop-shadow transition-opacity" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {isOwned ? (
                          <div className="inline-flex items-center gap-2">
                            <LikeButton
                              targetType="haven_item"
                              targetId={makeItemLikeKey('book', String(inspectedBook.id))}
                              ownerId={activeUserId}
                              itemType="book"
                              userId={effectiveLikeActorId}
                              variant="pill"
                              onRequireAuth={onLoginClick}
                            />
                          </div>
                        ) : (
                          <div />
                        )}

                        {isOwned ? (
                          <span className="px-3 py-1 rounded-md border border-black/45 bg-black/10 text-[9.5px] font-black uppercase tracking-wider text-black flex items-center gap-1">
                            Owned • In Collection <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        ) : !isReadOnlyViewer ? (
                          <button
                            type="button"
                            onClick={() => handleStagingUnlockBook(inspectedBook)}
                            className="px-4 py-1.5 rounded-md bg-black hover:bg-zinc-900 text-[#fe9a00] font-black uppercase tracking-widest text-[9.5px] cursor-pointer shadow-md"
                          >
                            ✦ Unlock Volume
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}

      {/* Fullscreen Preview Page Lightbox */}
      {fullscreenPreviewPage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setFullscreenPreviewPage(null)}
            className="fixed inset-0 z-[10000] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setFullscreenPreviewPage(null)}
              className="fixed top-5 right-5 w-10 h-10 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={fullscreenPreviewPage}
              alt="Full screen manga page preview"
              onClick={e => e.stopPropagation()}
              className="max-w-full max-h-[92vh] object-contain rounded-lg shadow-2xl border border-white/15 cursor-default"
            />
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 6: FULLSCREEN CHARACTER AVATAR PORTRAIT INSPECTOR
      ===================================================================== */}
      {inspectedAvatar &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setInspectedAvatar(null)}
            className="fixed inset-0 z-[9999] bg-black/94 backdrop-blur-2xl flex flex-col items-center justify-center p-4 animate-fade-in"
          >
            <button
              type="button"
              onClick={() => setInspectedAvatar(null)}
              className="fixed top-5 right-5 w-10 h-10 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              onClick={e => e.stopPropagation()}
              className="max-w-sm w-full flex flex-col items-center space-y-5 text-center"
            >
              <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full overflow-hidden border-4 border-[#fe9a00] bg-zinc-950 shadow-[0_0_55px_rgba(254,154,0,0.35)]">
                <img
                  src={inspectedAvatar.image_url}
                  alt={inspectedAvatar.name || 'Character Avatar'}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="inline-flex items-center gap-2.5 bg-zinc-950/90 border border-white/10 rounded-full px-4 py-1.5">
                <span className="text-sm font-black italic uppercase text-white">
                  {String(inspectedAvatar.name || 'Character Avatar')
                    .replace(/mmwog/i, '')
                    .trim()}
                </span>
                <LikeButton
                  targetType="haven_item"
                  targetId={makeItemLikeKey(
                    'avatar',
                    String(inspectedAvatar.id || inspectedAvatar.image_url)
                  )}
                  ownerId={activeUserId}
                  itemType="avatar"
                  userId={effectiveLikeActorId}
                  variant="pill"
                  onRequireAuth={onLoginClick}
                />
              </div>

              {!isReadOnlyViewer &&
                inspectedAvatar.image_url !== equippedAvatarUrl &&
                onConfirmEquipAvatar && (
                  <button
                    type="button"
                    disabled={isSavingAvatar}
                    onClick={async () => {
                      setIsSavingAvatar(true);
                      try {
                        await onConfirmEquipAvatar(inspectedAvatar.image_url);
                        setInspectedAvatar(null);
                      } finally {
                        setIsSavingAvatar(false);
                      }
                    }}
                    className="px-6 py-3 rounded-full bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.45)] cursor-pointer"
                  >
                    {isSavingAvatar ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 stroke-[3]" />
                    )}
                    <span>Equip This Avatar</span>
                  </button>
                )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};