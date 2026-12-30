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
import { GoldHypeFlameEmblem } from '../VirtualProfile/HypeBoxProfileBanner';

const getLocalCalendarDateKey = (dateObj = new Date()): string => {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
    dateObj.getDate()
  ).padStart(2, '0')}`;
};

const leaderboardTutorialSlides = [
  {
    id: 'leaderboard-1',
    title: 'Global Rankings',
    description:
      'Compete free in the Monthly Fandom Prize Pool by completing chapters, dropping weekly Hypes (equal 5-Hype/50-pt cap for all tiers), logging in daily, commenting, and sharing! Paid tips & store purchases boost All-Time Profile Fandom Score, not Monthly Contest standings.',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/Leaderboard.mp4'
  }
];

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

const EXCLUDED_TEST_STAFF_IDS = new Set([
  'abaf26d1-c0d6-4d70-bbbe-9e1784366257',
  '53bf553c-425a-4d1c-978f-e6bc93910099',
  'c1bc4936-b192-45bb-a5c7-57900d24a030',
  '35c470b1-df48-4aa1-bd1c-68a0eb26ee92',
  '203b25d6-7c80-4161-9a13-debd7299982c',
  '79cf838d-a214-4d87-a036-b62328547840',
  '829bc0be-6b8e-42cf-ab61-54624c785c69',
  '6aa6e204-59eb-4444-8fc5-f95d628c16ab'
]);

const EXCLUDED_TEST_STAFF_USERNAMES = new Set([
  'sano2000',
  'sano2026',
  'freemium3000',
  'freeaccount3000',
  'rayme3000',
  'fred@saturday.a',
  'fredtest1',
  'fred_test_2',
  'billsup2000',
  'amapptest1',
  'amapptest2',
  'amapptest3',
  'amapptest4',
  'amapptest5',
  'amapptest6',
  'amtest5',
  'erick pedrucci',
  'franksimmonds',
  'jeyodin',
  'odunzeoguguo',
  'oscar fong',
  'stefanoromano',
  'whyt manga'
]);

const GENERIC_PLACEHOLDER_USERNAMES = new Set([
  '',
  'saturday fan',
  'unnamed reader',
  'reader',
  'user',
  'anonymous',
  'null',
  'undefined'
]);

const EXCLUDED_LEADERBOARD_ROLES = new Set([
  'creator',
  'core_creator',
  'staff',
  'influencer',
  'admin',
  'moderator'
]);

const isExcludedStaffOrTestAccount = (p: any): boolean => {
  if (!p) return false;
  const uid = String(p.id || p.user_id || '').trim();
  const role = String(p.role || 'reader').trim().toLowerCase();
  const email = String(p.email || '').trim().toLowerCase();
  const username = String(p.username || '').trim().toLowerCase();
  const hasLinkedCreator = Boolean(String(p.linked_creator_name || '').trim());

  return (
    Boolean(p.is_admin) ||
    hasLinkedCreator ||
    EXCLUDED_TEST_STAFF_IDS.has(uid) ||
    EXCLUDED_LEADERBOARD_ROLES.has(role) ||
    EXCLUDED_STAFF_ADMIN_EMAILS.has(email) ||
    EXCLUDED_TEST_STAFF_USERNAMES.has(username) ||
    username.includes('test') ||
    email.includes('test')
  );
};

const hasValidUniqueFanUsername = (p: any): boolean => {
  const uname = String(p?.username || '').trim().toLowerCase();
  if (!uname || GENERIC_PLACEHOLDER_USERNAMES.has(uname)) return false;
  return true;
};

const getCurrentMonthWindow = () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
  const label = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return {
    startIso: startOfMonth.toISOString(),
    endMs: startOfNextMonth.getTime(),
    label,
    monthKey
  };
};

const formatMonthlyResetCountdown = (targetMs: number) => {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0')
  };
};

interface MilestoneNotificationData {
  milestoneTier: 10 | 15 | 25;
  currentRank: number;
  title: string;
  headline: string;
  isPlusUser: boolean;
}

export type BannerStackSide = 'left' | 'right';
export type CopyBlockPosition = 'top-left' | 'top-right' | BannerStackSide;

export type BannerGradientDirection =
  | 'none'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'left-bottom'
  | 'right-bottom';

export const buildBannerGradientStyle = (
  direction: BannerGradientDirection = 'left',
  opacityPct = 75
): React.CSSProperties => {
  const alpha = Math.max(0, Math.min(100, Number(opacityPct ?? 75))) / 100;
  if (direction === 'none' || alpha <= 0) {
    return { background: 'transparent' };
  }
  const strong = Math.min(0.96, alpha).toFixed(2);
  const mid = (alpha * 0.45).toFixed(2);

  switch (direction) {
    case 'left':
      return {
        background: `linear-gradient(to right, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 32%, rgba(0,0,0,0) 65%)`
      };
    case 'right':
      return {
        background: `linear-gradient(to left, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 32%, rgba(0,0,0,0) 65%)`
      };
    case 'top':
      return {
        background: `linear-gradient(to bottom, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 35%, rgba(0,0,0,0) 70%)`
      };
    case 'bottom':
      return {
        background: `linear-gradient(to top, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 35%, rgba(0,0,0,0) 70%)`
      };
    case 'right-bottom':
      return {
        background: `linear-gradient(to left, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 32%, rgba(0,0,0,0) 65%), linear-gradient(to top, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,0) 45%)`
      };
    case 'left-bottom':
    default:
      return {
        background: `linear-gradient(to right, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,${mid}) 32%, rgba(0,0,0,0) 65%), linear-gradient(to top, rgba(0,0,0,${strong}) 0%, rgba(0,0,0,0) 45%)`
      };
  }
};

export type ShopLogoCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type ContestBannerEdge = 'bottom' | 'top' | 'left' | 'right';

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

export interface PastWinnerRecord {
  rank: 1 | 2 | 3 | 4 | 5;
  user_id: string;
  username: string;
  avatar_url: string;
  frame_id?: string;
  score: number;
  prizeTitle: string;
}

export interface PastWinnersMonthEntry {
  monthKey: string;
  monthLabel: string;
  seasonTitle?: string;
  heroBannerUrl?: string;
  finalizedAt: string;
  winners: PastWinnerRecord[];
}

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

export interface ScheduledContestRelease {
  publishAt: string;
  targetMonthKey: string;
  slice: ContestMonthSliceConfig;
}

export interface SavedPrizePoolTemplate {
  id: string;
  name: string;
  createdAt: string;
  tiers: LeaderboardPrizeTierConfig[];
}

export interface SavedSinglePrizeTemplate {
  id: string;
  name: string;
  item: GrandPrizeStackItem;
}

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

export const SAT_AM_SHOP_LOGO_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Sat%20AM%20Shop%20LOGO.png';

export const GOLD_HYPE_ICON_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png';

const STOCK_BACKDROP_WIDE_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20wide.png';

const HYPE_ICON_FULL_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

export const STORE_DISCOUNT_PRESETS = [
  '20% OFF SHOP CODE',
  '10% OFF SHOP CODE',
  '$50 OFF SHOP CODE',
  '$25 OFF SHOP CODE',
  '$10 OFF SHOP CODE',
  '$5 OFF SHOP CODE',
  '50% OFF SHOP CODE',
  '15% OFF SHOP CODE'
];

export const DEFAULT_GRAND_PRIZE_ITEMS: GrandPrizeStackItem[] = [
  {
    id: 'gp-1',
    tag: 'PHYSICAL MERCH',
    title: 'Physical Item from Saturday AM Shop',
    description:
      'Official physical item from the Saturday AM Shop (Winner covers shipping).',
    imageUrl: SAT_AM_SHOP_LOGO_URL,
    linkedStoreProductId: '',
    itemType: 'physical',
    shippingNote: true,
    showShopLogo: true,
    shopLogoCorner: 'top-right'
  },
  {
    id: 'gp-2',
    tag: '100% ULTRA RARE BOX',
    title: 'Hype Box (Guaranteed Ultra Rare Card)',
    description: 'Golden Contest Hype Box containing a Guaranteed Ultra Rare 3D Card!',
    imageUrl: HYPE_ICON_FULL_URL,
    linkedStoreProductId: '',
    itemType: 'digital',
    shippingNote: false,
    showShopLogo: false,
    shopLogoCorner: 'top-right'
  }
];

export const DEFAULT_LEADERBOARD_PRIZES_CONFIG: LeaderboardPrizesConfig = {
  isEnabled: true,
  contestTheme: 'Monthly Fandom Prize Pool',
  seasonTitle: 'Top 5 Super Fan Drop',
  seasonSubtitle:
    'No purchase necessary! Complete chapters, login daily, comment, and drop Hypes (equal 50-pt monthly Hype cap for all tiers) to finish in the Top 5 Super Fans!',
  heroBannerUrl: '',
  heroPosX: 50,
  heroPosY: 50,
  heroZoom: 100,
  stackSide: 'left',
  copyPosition: 'top-left',
  gradientDirection: 'left-bottom',
  gradientOpacity: 75,
  runnerUpButtonText: 'See All Prizes',
  mobileButtonText: 'See All Prizes',
  grandPrizeHeader: '#1 Super Fan Grand Prize Package',
  grandPrizeItems: DEFAULT_GRAND_PRIZE_ITEMS,
  tiers: [
    {
      place: 1,
      rankLabel: '#1 SUPER FAN',
      title: 'Physical Merch + 1x Booster Pack + Ultra Rare Hype Box',
      storeDiscountLabel: '20% OFF SHOP CODE',
      goldHypesBonus: 0,
      description:
        'Physical Merch (Winner covers shipping), 1x Booster Pack, Guaranteed Ultra Rare Hype Box, and 20% Off Saturday AM Store Voucher!',
      perks: [
        'Physical Merch (Winner covers shipping)',
        '1x 3D Booster Pack',
        'Hype Box (Guaranteed Ultra Rare Card)',
        '20% Off Saturday AM Shop Code'
      ],
      imageUrl: SAT_AM_SHOP_LOGO_URL,
      linkedStoreProductId: '',
      avatarUrls: [],
      prizeItems: DEFAULT_GRAND_PRIZE_ITEMS
    },
    {
      place: 2,
      rankLabel: '#2 SUPER FAN',
      title: '1x Physical Merch + 1x Booster Pack + Ultra Rare Hype Box',
      storeDiscountLabel: '20% OFF SHOP CODE',
      goldHypesBonus: 0,
      description:
        'Includes Physical Merch, 1x Booster Pack, Guaranteed Ultra Rare Hype Box, and 20% Off Store Voucher!',
      perks: [
        'Physical Merch (Winner covers shipping)',
        '1x 3D Booster Pack',
        'Hype Box (Guaranteed Ultra Rare Card)',
        '20% Off Saturday AM Shop Code'
      ],
      imageUrl: HYPE_ICON_FULL_URL,
      linkedStoreProductId: '',
      secondaryStoreProductId: '',
      avatarUrls: [],
      prizeItems: [
        {
          id: 't2-1',
          tag: '100% ULTRA RARE BOX',
          title: 'Hype Box (Guaranteed Ultra Rare Card)',
          imageUrl: HYPE_ICON_FULL_URL,
          linkedStoreProductId: '',
          itemType: 'digital',
          showShopLogo: false,
          shopLogoCorner: 'top-right'
        }
      ]
    },
    {
      place: 3,
      rankLabel: '#3 SUPER FAN',
      title: 'Hype Box (Random Vault Item) + 10% Off Shop Code',
      storeDiscountLabel: '10% OFF SHOP CODE',
      goldHypesBonus: 0,
      description:
        'Includes 1x Contest Hype Box (Random Vault Item) and 10% Off Store Voucher!',
      perks: ['Hype Box (Random Vault Item)', '10% Off Saturday AM Shop Code'],
      imageUrl: HYPE_ICON_FULL_URL,
      linkedStoreProductId: '',
      avatarUrls: [],
      prizeItems: [
        {
          id: 't3-1',
          tag: 'CONTEST HYPE BOX',
          title: 'Hype Box (Random Vault Item)',
          imageUrl: HYPE_ICON_FULL_URL,
          linkedStoreProductId: '',
          itemType: 'digital',
          showShopLogo: false,
          shopLogoCorner: 'top-right'
        }
      ]
    },
    {
      place: 4,
      rankLabel: '#4 SUPER FAN',
      title: 'Hype Box (Random Vault Item)',
      storeDiscountLabel: '',
      goldHypesBonus: 0,
      description: 'Includes 1x Contest Hype Box (Random Vault Item)!',
      perks: ['Hype Box (Random Vault Item)'],
      imageUrl: HYPE_ICON_FULL_URL,
      linkedStoreProductId: '',
      avatarUrls: [],
      prizeItems: [
        {
          id: 't4-1',
          tag: 'CONTEST HYPE BOX',
          title: 'Hype Box (Random Vault Item)',
          imageUrl: HYPE_ICON_FULL_URL,
          linkedStoreProductId: '',
          itemType: 'digital',
          showShopLogo: false,
          shopLogoCorner: 'top-right'
        }
      ]
    },
    {
      place: 5,
      rankLabel: '#5 SUPER FAN',
      title: 'Hype Box (Random Vault Item)',
      storeDiscountLabel: '',
      goldHypesBonus: 0,
      description: 'Includes 1x Contest Hype Box (Random Vault Item)!',
      perks: ['Hype Box (Random Vault Item)'],
      imageUrl: HYPE_ICON_FULL_URL,
      linkedStoreProductId: '',
      avatarUrls: [],
      prizeItems: [
        {
          id: 't5-1',
          tag: 'CONTEST HYPE BOX',
          title: 'Hype Box (Random Vault Item)',
          imageUrl: HYPE_ICON_FULL_URL,
          linkedStoreProductId: '',
          itemType: 'digital',
          showShopLogo: false,
          shopLogoCorner: 'top-right'
        }
      ]
    }
  ],
  scheduledMonths: {},
  pastWinnersHistory: []
};

export const normalizeGrandPrizeItems = (
  incoming?: GrandPrizeStackItem[]
): GrandPrizeStackItem[] => {
  if (Array.isArray(incoming) && incoming.length > 0) {
    return incoming.map((item, idx) => {
      const isShopify = String(item.linkedStoreProductId || '').startsWith('shopify_');
      const resolvedType =
        item.itemType ||
        (isShopify || String(item.tag || '').toUpperCase().includes('PHYSICAL')
          ? 'physical'
          : 'digital');
      return {
        id: item.id || `gp-${idx + 1}`,
        tag: item.tag || (resolvedType === 'physical' ? 'PHYSICAL MERCH' : 'PRIZE'),
        title: item.title || `Prize Item #${idx + 1}`,
        description: item.description || '',
        imageUrl: item.imageUrl || HYPE_ICON_FULL_URL,
        avatarUrls: Array.isArray(item.avatarUrls) ? item.avatarUrls : undefined,
        linkedStoreProductId: item.linkedStoreProductId || '',
        itemType: resolvedType,
        shippingNote: item.shippingNote ?? resolvedType === 'physical',
        productUrl: item.productUrl || '',
        showShopLogo: item.showShopLogo ?? resolvedType === 'physical',
        shopLogoCorner: item.shopLogoCorner || 'top-right'
      };
    });
  }
  return DEFAULT_GRAND_PRIZE_ITEMS;
};

export const normalizeFivePrizeTiers = (
  incoming?: LeaderboardPrizeTierConfig[],
  legacyGrandItems?: GrandPrizeStackItem[]
): LeaderboardPrizeTierConfig[] => {
  return ([1, 2, 3, 4, 5] as const).map(place => {
    const found = Array.isArray(incoming)
      ? incoming.find(t => Number(t.place) === place)
      : undefined;
    const fallback = DEFAULT_LEADERBOARD_PRIZES_CONFIG.tiers.find(t => t.place === place)!;

    if (!found) {
      if (place === 1 && Array.isArray(legacyGrandItems) && legacyGrandItems.length > 0) {
        return {
          ...fallback,
          prizeItems: normalizeGrandPrizeItems(legacyGrandItems)
        };
      }
      return fallback;
    }

    let resolvedPrizeItems: GrandPrizeStackItem[] = [];
    if (Array.isArray(found.prizeItems)) {
      resolvedPrizeItems = found.prizeItems.map((it, idx) => {
        const isShopify = String(it.linkedStoreProductId || '').startsWith('shopify_');
        const resolvedType =
          it.itemType ||
          (isShopify || String(it.tag || '').toUpperCase().includes('PHYSICAL')
            ? 'physical'
            : 'digital');
        return {
          id: it.id || `t${place}-${idx + 1}`,
          tag: it.tag || (resolvedType === 'physical' ? 'PHYSICAL MERCH' : 'PRIZE'),
          title: it.title || `Prize #${idx + 1}`,
          description: it.description || '',
          imageUrl: it.imageUrl || HYPE_ICON_FULL_URL,
          avatarUrls: Array.isArray(it.avatarUrls) ? it.avatarUrls : undefined,
          linkedStoreProductId: it.linkedStoreProductId || '',
          itemType: resolvedType,
          shippingNote: it.shippingNote ?? resolvedType === 'physical',
          productUrl: it.productUrl || '',
          showShopLogo: it.showShopLogo ?? resolvedType === 'physical',
          shopLogoCorner: it.shopLogoCorner || 'top-right'
        };
      });
    } else if (place === 1 && Array.isArray(legacyGrandItems) && legacyGrandItems.length > 0) {
      resolvedPrizeItems = normalizeGrandPrizeItems(legacyGrandItems);
    } else if (found.linkedStoreProductId || found.imageUrl) {
      resolvedPrizeItems = [
        {
          id: `t${place}-1`,
          tag: place === 2 ? 'DIGITAL PRIZE' : 'CONTEST HYPE BOX',
          title: found.title || fallback.title,
          description: found.description || '',
          imageUrl: found.imageUrl || fallback.imageUrl,
          linkedStoreProductId: found.linkedStoreProductId || '',
          itemType: 'digital',
          shippingNote: false,
          showShopLogo: false,
          shopLogoCorner: 'top-right'
        }
      ];
    } else {
      resolvedPrizeItems = fallback.prizeItems || [];
    }

    return {
      ...fallback,
      ...found,
      storeDiscountCode: String(found.storeDiscountCode ?? ''),
      place,
      goldHypesBonus: Number(found.goldHypesBonus ?? fallback.goldHypesBonus ?? 0),
      perks: Array.isArray(found.perks) ? found.perks : fallback.perks,
      prizeItems: resolvedPrizeItems
    };
  });
};

export default function Leaderboard({ onBack, currentUser, onNavigate, userTier }: any) {
  const { seriesList = [] } = useSeriesData();
  const [activeTab, setActiveTab] = useState<'fans' | 'monthly' | 'weekly'>('fans');
  const [isLoading, setIsLoading] = useState(true);
  const [forceTutorial, setForceTutorial] = useState(false);

  const isPlusSubscriber = userTier === 'premium' || Boolean(currentUser?.is_premium);

  const [superFans, setSuperFans] = useState<any[]>([]);
  const [big3, setBig3] = useState<any[]>([]);
  const [big3Creators, setBig3Creators] = useState<any[]>([]);
  const [big3Collectors, setBig3Collectors] = useState<any[]>([]);
  const [collectorTotalSlots, setCollectorTotalSlots] = useState<number>(50);
  const [userRank, setUserRank] = useState<any>(null);
  const [currentMonthLabel, setCurrentMonthLabel] = useState<string>('');
  const [resetTargetMs, setResetTargetMs] = useState<number>(() => getCurrentMonthWindow().endMs);
  const [countdown, setCountdown] = useState(() =>
    formatMonthlyResetCountdown(getCurrentMonthWindow().endMs)
  );
  const [milestoneModal, setMilestoneModal] = useState<MilestoneNotificationData | null>(null);
  const [dayTick, setDayTick] = useState(() => getLocalCalendarDateKey());

  const [topSeries, setTopSeries] = useState<any[]>([]);
  const [topCreators, setTopCreators] = useState<any[]>([]);
  const [topCharacters, setTopCharacters] = useState<any[]>([]);
  const [topWeeklyChapters, setTopWeeklyChapters] = useState<any[]>([]);

  const [prizesConfig, setPrizesConfig] = useState<LeaderboardPrizesConfig>(() => {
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
    } catch {
      // ignore
    }
    return DEFAULT_LEADERBOARD_PRIZES_CONFIG;
  });

  const [showAllPrizesModal, setShowAllPrizesModal] = useState<boolean>(false);
  const [showPastWinnersModal, setShowPastWinnersModal] = useState<boolean>(false);
  const [archivedWinnersHistory, setArchivedWinnersHistory] = useState<PastWinnersMonthEntry[]>([]);

  useEffect(() => {
    if (!showPastWinnersModal) return;
    supabase
      .from('contest_archives')
      .select('month_key, month_label, season_title, hero_banner_url, winners, finalized_at')
      .order('finalized_at', { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (Array.isArray(data) && data.length > 0) {
          setArchivedWinnersHistory(
            data.map((row: any) => ({
              monthKey: row.month_key,
              monthLabel: row.month_label,
              seasonTitle: row.season_title || 'Top 5 Super Fans',
              heroBannerUrl: row.hero_banner_url || '',
              finalizedAt: row.finalized_at,
              winners: Array.isArray(row.winners) ? row.winners : []
            }))
          );
        }
      });
  }, [showPastWinnersModal]);

  const [storeAvatarLookup, setStoreAvatarLookup] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const anyModalOpen = showAllPrizesModal || showPastWinnersModal || Boolean(milestoneModal);
    if (!anyModalOpen) return;
    window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
    return () => {
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
    };
  }, [showAllPrizesModal, showPastWinnersModal, milestoneModal]);

  useEffect(() => {
    Promise.all([
      supabase.from('in_app_store_products').select('id, title, product_type, avatar_urls'),
      supabase.from('themed_annual_bundles').select('id, title, avatar_urls')
    ]).then(([spRes, tbRes]) => {
      const map: Record<string, string[]> = {};
      (spRes.data || []).forEach((p: any) => {
        const avs = Array.isArray(p.avatar_urls) ? p.avatar_urls.filter(Boolean) : [];
        if (avs.length > 0) {
          map['store_' + p.id] = avs;
          if (p.title) map['title:' + String(p.title).trim().toLowerCase()] = avs;
        }
      });
      (tbRes.data || []).forEach((tb: any) => {
        const avs = Array.isArray(tb.avatar_urls) ? tb.avatar_urls.filter(Boolean) : [];
        if (avs.length > 0) {
          map['themed_' + tb.id] = avs;
          if (tb.title) map['title:' + String(tb.title).trim().toLowerCase()] = avs;
        }
      });
      setStoreAvatarLookup(map);
    });
  }, []);

  const refreshContestConfig = useCallback(() => {
    supabase
      .from('app_settings')
      .select('leaderboard_prizes_config')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.leaderboard_prizes_config) {
          const raw = data.leaderboard_prizes_config;
          const normGrand = normalizeGrandPrizeItems(raw.grandPrizeItems);
          const normalized: LeaderboardPrizesConfig = {
            ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
            ...raw,
            grandPrizeItems: normGrand,
            tiers: normalizeFivePrizeTiers(raw.tiers, normGrand),
            scheduledMonths: raw.scheduledMonths || {},
            pastWinnersHistory: Array.isArray(raw.pastWinnersHistory)
              ? raw.pastWinnersHistory
              : []
          };
          setPrizesConfig(normalized);
          try {
            localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(normalized));
          } catch {}
        }
      });
  }, []);

  useEffect(() => {
    refreshContestConfig();
    window.addEventListener('vaultUpdated', refreshContestConfig);
    return () => window.removeEventListener('vaultUpdated', refreshContestConfig);
  }, [refreshContestConfig]);

  const activeMonthKey = getCurrentMonthWindow().monthKey;
  const activeContestView: ContestMonthSliceConfig = (() => {
    const nowMs = Date.now();
    const pendingRel = prizesConfig?.scheduledRelease;
    const isPendingRelLive =
      Boolean(pendingRel?.publishAt) &&
      nowMs >= new Date(pendingRel!.publishAt).getTime() &&
      (pendingRel!.targetMonthKey === 'default' || pendingRel!.targetMonthKey === activeMonthKey);

    const scheduled = prizesConfig?.scheduledMonths?.[activeMonthKey];
    const rootPubMs = prizesConfig?.publishedAt ? new Date(prizesConfig.publishedAt).getTime() : 0;
    const schedPubMs = scheduled?.publishedAt ? new Date(scheduled.publishedAt).getTime() : 0;
    const rootIsNewer = rootPubMs > 0 && rootPubMs > schedPubMs;

    const isScheduledMonthLive =
      !rootIsNewer &&
      Boolean(scheduled && Array.isArray(scheduled.tiers) && scheduled.tiers.length > 0) &&
      scheduled!.status !== 'draft' &&
      !(
        scheduled!.status === 'scheduled' &&
        scheduled!.publishAt &&
        nowMs < new Date(scheduled!.publishAt).getTime()
      );

    const pastList: PastWinnersMonthEntry[] = Array.isArray(prizesConfig?.pastWinnersHistory)
      ? prizesConfig.pastWinnersHistory
      : [];
    const currentMonthAlreadyFinalized = pastList.some(h => h.monthKey === activeMonthKey);
    const latestFinalizedEntry = pastList.reduce((latest: PastWinnersMonthEntry | null, entry) => {
      if (!latest) return entry;
      return new Date(entry.finalizedAt || 0).getTime() >
        new Date(latest.finalizedAt || 0).getTime()
        ? entry
        : latest;
    }, null);

    const latestFinalizedMs = latestFinalizedEntry?.finalizedAt
      ? new Date(latestFinalizedEntry.finalizedAt).getTime()
      : 0;
    const rootPublishedMs = prizesConfig?.publishedAt
      ? new Date(prizesConfig.publishedAt).getTime()
      : 0;

    const closedOutByFinalization =
      currentMonthAlreadyFinalized ||
      (!isPendingRelLive &&
        !isScheduledMonthLive &&
        latestFinalizedMs > 0 &&
        latestFinalizedEntry?.monthKey !== activeMonthKey &&
        (rootPublishedMs === 0 || rootPublishedMs <= latestFinalizedMs));

    const src = isPendingRelLive
      ? pendingRel!.slice
      : isScheduledMonthLive
      ? scheduled!
      : prizesConfig;

    const resolvedSide: BannerStackSide =
      src.stackSide === 'right' ||
      (!src.stackSide && String(src.copyPosition || '').includes('right'))
        ? 'right'
        : 'left';

    const rawTheme =
      src.contestTheme ?? prizesConfig.contestTheme ?? 'Monthly Fandom Prize Pool';
    const resolvedTheme =
      rawTheme.trim().toLowerCase() === 'monthly fandom championship'
        ? 'Monthly Fandom Prize Pool'
        : rawTheme;

    const resolvedGrand = normalizeGrandPrizeItems(
      src.grandPrizeItems || prizesConfig.grandPrizeItems
    );
    const resolvedTiers = normalizeFivePrizeTiers(
      src.tiers || prizesConfig.tiers,
      resolvedGrand
    );

    const totalConfiguredPrizeItems = resolvedTiers
      .filter(t => t.place <= 4)
      .reduce((sum, t) => sum + (Array.isArray(t.prizeItems) ? t.prizeItems.length : 0), 0);
    const isCookingPrizes =
      closedOutByFinalization ||
      Boolean(src.cookingPrizesMode) ||
      totalConfiguredPrizeItems === 0;

    return {
      cookingPrizesMode: isCookingPrizes,
      contestTheme: resolvedTheme,
      seasonTitle: src.seasonTitle || prizesConfig.seasonTitle,
      seasonSubtitle: src.seasonSubtitle || prizesConfig.seasonSubtitle,
      heroBannerUrl: '',
      heroPosX: Number(src.heroPosX ?? prizesConfig.heroPosX ?? 50),
      heroPosY: Number(src.heroPosY ?? prizesConfig.heroPosY ?? 50),
      heroZoom: Number(src.heroZoom ?? prizesConfig.heroZoom ?? 100),
      stackSide: resolvedSide,
      gradientDirection: (src.gradientDirection ||
        prizesConfig.gradientDirection ||
        'left-bottom') as BannerGradientDirection,
      gradientOpacity: Number(src.gradientOpacity ?? prizesConfig.gradientOpacity ?? 75),
      runnerUpButtonText:
        src.runnerUpButtonText || prizesConfig.runnerUpButtonText || 'See All Prizes',
      mobileButtonText: src.mobileButtonText || prizesConfig.mobileButtonText || 'See All Prizes',
      grandPrizeHeader:
        src.grandPrizeHeader ||
        prizesConfig.grandPrizeHeader ||
        '#1 Super Fan Grand Prize Package',
      grandPrizeItems:
        Array.isArray(resolvedTiers[0]?.prizeItems) && resolvedTiers[0].prizeItems.length > 0
          ? resolvedTiers[0].prizeItems
          : resolvedGrand,
      tiers: resolvedTiers
    };
  })();

  useEffect(() => {
    if (activeTab === 'fans') {
      setCountdown(formatMonthlyResetCountdown(resetTargetMs));
    }
    const interval = setInterval(
      () => {
        if (activeTab === 'fans') {
          setCountdown(formatMonthlyResetCountdown(resetTargetMs));
        }
        const currentDayKey = getLocalCalendarDateKey();
        setDayTick(prev => (prev !== currentDayKey ? currentDayKey : prev));
      },
      activeTab === 'fans' ? 1000 : 30000
    );
    return () => clearInterval(interval);
  }, [resetTargetMs, activeTab]);

  useEffect(() => {
    trackTelemetry('leaderboard_visit', {
      tab: activeTab,
      user_id: currentUser?.id || null
    });
  }, [activeTab, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;

    const checkAndAwardDailyLogin = () => {
      const todayKey = getLocalCalendarDateKey();
      const storageKey = `am_daily_login_pts_${currentUser.id}_${todayKey}`;
      if (localStorage.getItem(storageKey)) return;

      localStorage.setItem(storageKey, '1');
      trackTelemetry('daily_login_bonus', { user_id: currentUser.id, date: todayKey });

      supabase
        .from('profiles')
        .select('fandom_score')
        .eq('id', currentUser.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            supabase
              .from('profiles')
              .update({ fandom_score: (Number(data.fandom_score) || 0) + 5 })
              .eq('id', currentUser.id)
              .then(() => window.dispatchEvent(new Event('profileUpdated')));
          }
        });
    };

    checkAndAwardDailyLogin();

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAndAwardDailyLogin();
      }
    };

    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);
    return () => {
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
    };
  }, [currentUser?.id, dayTick]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setIsLoading(true);

      try {
        const now = new Date();
        const lastSaturday = new Date(now);
        lastSaturday.setDate(now.getDate() - ((now.getDay() + 1) % 7));
        lastSaturday.setHours(0, 0, 0, 0);
        const lastSaturdayIso = lastSaturday.toISOString();

        const { startIso: monthStartIso, endMs, label: monthLabel, monthKey } =
          getCurrentMonthWindow();
        setCurrentMonthLabel(monthLabel);
        setResetTargetMs(endMs);
        setCountdown(formatMonthlyResetCountdown(endMs));

        const { data: allProfilesMeta } = await supabase
          .from('profiles')
          .select(
            'id, username, avatar_url, avatar_frame_id, is_premium, fandom_score, quick_reacts, chapters_read, total_hypes, role, is_admin, email, linked_creator_name'
          );

        const excludedUserIds = new Set<string>(EXCLUDED_TEST_STAFF_IDS);
        const profileById = new Map<string, any>();

        (allProfilesMeta || []).forEach((p: any) => {
          profileById.set(String(p.id), p);
          if (isExcludedStaffOrTestAccount(p)) {
            excludedUserIds.add(String(p.id));
          }
        });

        const isFanActivity = (row: any) => {
          const uid = row?.user_id || row?.id;
          if (!uid) return true;
          return !excludedUserIds.has(String(uid));
        };

        const [
          monthlyCompletedReadsRes,
          monthlyReadingHistoryRes,
          monthlyHypesRes,
          monthlyReactsRes,
          monthlyCommentsRes,
          monthlySeriesLikesRes,
          monthlyChapterLikesRes,
          monthlyCharLikesRes,
          monthlyCreatorLikesRes,
          monthlyTipsRes,
          monthlyTelemetryRes
        ] = await Promise.all([
          supabase
            .from('completed_reads')
            .select('user_id, chapter_id, created_at')
            .gte('created_at', monthStartIso),
          supabase
            .from('reading_history')
            .select('user_id, updated_at')
            .gte('updated_at', monthStartIso),
          supabase
            .from('hypes')
            .select('user_id, target_type, target_id, created_at')
            .neq('target_type', 'comment')
            .gte('created_at', monthStartIso),
          supabase
            .from('page_reacts')
            .select('user_id, chapter_id, created_at')
            .gte('created_at', monthStartIso),
          supabase
            .from('series_comments')
            .select('user_id, series_slug, created_at')
            .gte('created_at', monthStartIso),
          supabase
            .from('series_likes')
            .select('user_id, series_slug, created_at')
            .gte('created_at', monthStartIso),
          supabase
            .from('chapter_likes')
            .select('user_id, chapter_id, created_at')
            .gte('created_at', monthStartIso),
          supabase
            .from('character_likes')
            .select('user_id, character_id, created_at')
            .gte('created_at', monthStartIso),
          supabase
            .from('creator_likes')
            .select('user_id, creator_id, created_at')
            .gte('created_at', monthStartIso),
          supabase.from('creator_tips').select('*').gte('created_at', monthStartIso),
          supabase
            .from('telemetry_events')
            .select('user_id, session_id, event_type, metadata, created_at')
            .gte('created_at', monthStartIso < lastSaturdayIso ? monthStartIso : lastSaturdayIso)
            .limit(20000)
        ]);

        const monthlyFanScores = new Map<string, number>();
        const activeLoginDaysByUser = new Map<string, Set<string>>();

        const addMonthlyPoints = (uidRaw: any, pts: number) => {
          const uid = String(uidRaw || '').trim();
          if (!uid || excludedUserIds.has(uid)) return;
          monthlyFanScores.set(uid, (monthlyFanScores.get(uid) || 0) + pts);
        };

        const registerUserLoginDay = (uidRaw: any, rawDate: any) => {
          const uid = String(uidRaw || '').trim();
          if (!uid || !rawDate || excludedUserIds.has(uid)) return;
          const parsed = new Date(rawDate);
          const dayStr = !isNaN(parsed.getTime())
            ? getLocalCalendarDateKey(parsed)
            : String(rawDate).slice(0, 10);
          if (!dayStr) return;
          if (!activeLoginDaysByUser.has(uid)) {
            activeLoginDaysByUser.set(uid, new Set());
          }
          activeLoginDaysByUser.get(uid)!.add(dayStr);
        };

        (monthlyTipsRes.data || []).forEach((t: any) => {
          const tipUid = t.donor_user_id || t.user_id;
          registerUserLoginDay(tipUid, t.created_at);
        });

        const seenMonthlyReads = new Set<string>();
        (monthlyCompletedReadsRes.data || []).forEach((r: any) => {
          const key = `${r.user_id}_${r.chapter_id}`;
          if (!seenMonthlyReads.has(key)) {
            seenMonthlyReads.add(key);
            addMonthlyPoints(r.user_id, 10);
          }
          registerUserLoginDay(r.user_id, r.created_at);
        });

        const monthlyHypeCapMap = new Map<string, number>();
        (monthlyHypesRes.data || []).forEach((h: any) => {
          const u = String(h.user_id || '').trim();
          const n = monthlyHypeCapMap.get(u) || 0;
          if (n < 5) {
            monthlyHypeCapMap.set(u, n + 1);
            addMonthlyPoints(u, 10);
          }
          registerUserLoginDay(h.user_id, h.created_at);
        });

        (monthlyCommentsRes.data || []).forEach((c: any) => {
          addMonthlyPoints(c.user_id, 3);
          registerUserLoginDay(c.user_id, c.created_at);
        });

        (monthlyReactsRes.data || []).forEach((pr: any) => {
          addMonthlyPoints(pr.user_id, 2);
          registerUserLoginDay(pr.user_id, pr.created_at);
        });

        (monthlySeriesLikesRes.data || []).forEach((l: any) => {
          addMonthlyPoints(l.user_id, 1);
          registerUserLoginDay(l.user_id, l.created_at);
        });
        (monthlyChapterLikesRes.data || []).forEach((l: any) => {
          addMonthlyPoints(l.user_id, 1);
          registerUserLoginDay(l.user_id, l.created_at);
        });
        (monthlyCharLikesRes.data || []).forEach((l: any) => {
          addMonthlyPoints(l.user_id, 1);
          registerUserLoginDay(l.user_id, l.created_at);
        });
        (monthlyCreatorLikesRes.data || []).forEach((l: any) => {
          addMonthlyPoints(l.user_id, 1);
          registerUserLoginDay(l.user_id, l.created_at);
        });

        (monthlyReadingHistoryRes.data || []).forEach((rh: any) => {
          registerUserLoginDay(rh.user_id, rh.updated_at);
        });

        const seenFanShareRewardsByDay = new Map<string, Set<string>>();
        const seenFanAuthorNotes = new Set<string>();
        const fanAuthorNoteDailyCount = new Map<string, number>();

        const monthlyShareBoostBySeries: Record<string, number> = {};
        const weeklyShareBoostBySeries: Record<string, number> = {};
        const weeklyShareBoostByChapter: Record<string, number> = {};
        const seenAlgoShareDedupe = new Set<string>();

        (monthlyTelemetryRes.data || []).forEach((te: any) => {
          const createdIso = String(te.created_at || '');
          const isWithinCurrentMonth = createdIso >= monthStartIso;
          const isWithinCurrentWeek = createdIso >= lastSaturdayIso;
          const uid = te.user_id ? String(te.user_id).trim() : '';

          if (uid && isWithinCurrentMonth) {
            registerUserLoginDay(uid, te.created_at);
          }

          const evType = String(te.event_type || '').toLowerCase();
          const meta = te.metadata || {};
          const parsedDay = te.created_at
            ? getLocalCalendarDateKey(new Date(te.created_at))
            : '';

          if (evType === 'author_note_open' && uid && isWithinCurrentMonth) {
            const hId = String(meta.hotspot_id || '');
            const uniqueKey = hId ? `${uid}_${hId}` : `${uid}_${te.created_at}`;
            const dayCapKey = `${uid}_${parsedDay}`;
            const usedToday = fanAuthorNoteDailyCount.get(dayCapKey) || 0;
            if (!seenFanAuthorNotes.has(uniqueKey) && usedToday < 15) {
              seenFanAuthorNotes.add(uniqueKey);
              fanAuthorNoteDailyCount.set(dayCapKey, usedToday + 1);
              addMonthlyPoints(uid, 1);
            }
          }

          if (evType === 'share') {
            const sSlug = String(meta.series_slug || '').trim();
            const chId = meta.chapter_id ? String(meta.chapter_id).trim() : '';
            const shareType = String(meta.share_type || 'link');
            const targetKey = String(
              meta.target_key || `${sSlug}_${chId || 'main'}_${shareType}`
            );

            if (uid && isWithinCurrentMonth && parsedDay) {
              const userDayKey = `${uid}_${parsedDay}`;
              if (!seenFanShareRewardsByDay.has(userDayKey)) {
                seenFanShareRewardsByDay.set(userDayKey, new Set());
              }
              const daySet = seenFanShareRewardsByDay.get(userDayKey)!;
              if (!daySet.has(targetKey) && daySet.size < 3) {
                daySet.add(targetKey);
                addMonthlyPoints(uid, 5);
              }
            }

            const actorId = uid || String(te.session_id || 'anon');
            if (sSlug && sSlug !== 'app' && (!uid || !excludedUserIds.has(uid))) {
              const algoDedupeKey = `${actorId}_${parsedDay}_${targetKey}`;
              if (!seenAlgoShareDedupe.has(algoDedupeKey)) {
                seenAlgoShareDedupe.add(algoDedupeKey);
                const weight = shareType === 'panel' ? 5 : 3;
                if (isWithinCurrentMonth) {
                  monthlyShareBoostBySeries[sSlug] =
                    (monthlyShareBoostBySeries[sSlug] || 0) + weight;
                }
                if (isWithinCurrentWeek) {
                  weeklyShareBoostBySeries[sSlug] =
                    (weeklyShareBoostBySeries[sSlug] || 0) + weight;
                  if (chId) {
                    weeklyShareBoostByChapter[chId] =
                      (weeklyShareBoostByChapter[chId] || 0) + weight;
                  }
                }
              }
            }
          }
        });

        if (currentUser?.id && !excludedUserIds.has(String(currentUser.id))) {
          registerUserLoginDay(currentUser.id, now.toISOString());
        }

        activeLoginDaysByUser.forEach((daysSet, uid) => {
          if (daysSet.size > 0) {
            addMonthlyPoints(uid, daysSet.size * 5);
          }
        });

        const seenUsernames = new Set<string>();
        const seenIds = new Set<string>();
        const allPureFanCandidates: any[] = [];

        (allProfilesMeta || []).forEach((p: any) => {
          const cid = String(p.id || '').trim();
          if (!cid || excludedUserIds.has(cid) || isExcludedStaffOrTestAccount(p)) return;
          if (!hasValidUniqueFanUsername(p)) return;

          const monthlyPts = monthlyFanScores.get(cid) || 0;
          const lifetimePts = Number(p.fandom_score || 0);
          if (monthlyPts <= 0 && lifetimePts <= 0) return;

          allPureFanCandidates.push({
            id: cid,
            username: String(p.username).trim(),
            avatar_url: p.avatar_url || '',
            frame_id: p.frame_id || p.avatar_frame_id || 'none',
            is_premium: Boolean(p.is_premium),
            score: monthlyPts,
            lifetimeScore: lifetimePts
          });
        });

        allPureFanCandidates.sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return b.lifetimeScore - a.lifetimeScore;
        });

        const finalFans: any[] = [];
        for (const cand of allPureFanCandidates) {
          const lowerName = cand.username.toLowerCase();
          if (seenIds.has(cand.id) || seenUsernames.has(lowerName)) continue;
          seenIds.add(cand.id);
          seenUsernames.add(lowerName);
          finalFans.push(cand);
          if (finalFans.length >= 10) break;
        }

        const formattedTop10 = finalFans.slice(0, 10).map((fan: any, index: number) => {
          let rankClass = 'C-Class Rank';
          if (index < 3) rankClass = 'S-Class Rank';
          else if (index < 6) rankClass = 'A-Class Rank';
          else if (index < 9) rankClass = 'B-Class Rank';
          return {
            ...fan,
            rank: index + 1,
            class: rankClass,
            isMostHypeTop5: index < 5
          };
        });

        setSuperFans(formattedTop10);

        if (currentUser?.id) {
          const myProfile = profileById.get(String(currentUser.id));
          const isCurrentUserExcluded =
            isExcludedStaffOrTestAccount(currentUser) ||
            (myProfile && isExcludedStaffOrTestAccount(myProfile)) ||
            excludedUserIds.has(String(currentUser.id));

          const myMonthlyScore = monthlyFanScores.get(String(currentUser.id)) || 0;
          const myLifetimeScore = Number(
            myProfile?.fandom_score ?? currentUser.fandom_score ?? 0
          );
          const isPlusUser = Boolean(currentUser?.is_premium || myProfile?.is_premium);

          if (isCurrentUserExcluded) {
            setUserRank({
              rank: null,
              isExcludedStaffOrCreator: true,
              score: myMonthlyScore,
              lifetimeScore: myLifetimeScore,
              class: 'Official Creator / Staff'
            });
          } else {
            const higherUniqueNames = new Set<string>();
            allPureFanCandidates.forEach(c => {
              if (c.id === String(currentUser.id)) return;
              if (
                c.score > myMonthlyScore ||
                (c.score === myMonthlyScore && c.lifetimeScore > myLifetimeScore)
              ) {
                higherUniqueNames.add(c.username.toLowerCase());
              }
            });

            const myRank = higherUniqueNames.size + 1;
            let myClass = 'C-Class Rank';
            if (myRank <= 3) myClass = 'S-Class Rank';
            else if (myRank <= 6) myClass = 'A-Class Rank';
            else if (myRank <= 9) myClass = 'B-Class Rank';

            setUserRank({
              rank: myRank,
              score: myMonthlyScore,
              lifetimeScore: myLifetimeScore,
              class: myClass,
              isExcludedStaffOrCreator: false
            });

            if (myMonthlyScore > 0 && myRank <= 25) {
              let milestoneTier: 10 | 15 | 25 | null = null;
              let title = '';
              let headline = '';

              if (myRank <= 10) {
                milestoneTier = 10;
                title = `Congrats! You Reached Rank #${myRank}!`;
                headline =
                  "You're in the Top 10 and almost in the run to be one of the Top 5 Most Hype Fans of the Month!";
              } else if (myRank <= 15) {
                milestoneTier = 15;
                title = `Congrats! You Reached Rank #${myRank}!`;
                headline =
                  "You're almost in the Top 10! Keep the momentum going to break into the top tier!";
              } else if (myRank <= 25) {
                milestoneTier = 25;
                title = `Congrats! You Reached Rank #${myRank}!`;
                headline =
                  "You're almost in the Top 20! Keep hyping and reading to climb the monthly leaderboard!";
              }

              if (milestoneTier) {
                const seenMilestoneKey = `am_rank_milestone_${monthKey}_${currentUser.id}_tier_${milestoneTier}`;
                if (!localStorage.getItem(seenMilestoneKey)) {
                  localStorage.setItem(seenMilestoneKey, 'true');
                  setMilestoneModal({
                    milestoneTier,
                    currentRank: myRank,
                    title,
                    headline,
                    isPlusUser
                  });
                }
              }
            }
          }
        }

        const monthlyHypes = (monthlyHypesRes.data || []).filter(isFanActivity);

        if (seriesList.length > 0) {
          const hypeCounts: Record<string, number> = {};
          monthlyHypes.forEach((h: any) => {
            if (h.target_type === 'series' && h.target_id) {
              hypeCounts[h.target_id] = (hypeCounts[h.target_id] || 0) + 10;
            }
          });

          const rankedBig3 = seriesList
            .filter((s: any) => !s.is_hidden)
            .map((s: any) => ({
              ...s,
              hypeScore:
                (hypeCounts[s.slug] || 0) +
                (monthlyShareBoostBySeries[s.slug] || 0) +
                (s.total_hype || s.hype_count || 0)
            }))
            .sort((a: any, b: any) => b.hypeScore - a.hypeScore);

          setBig3(rankedBig3.slice(0, 3));
        }

        const [weeklySeriesHypesRes, weeklySeriesLikesRes] = await Promise.all([
          supabase
            .from('hypes')
            .select('target_id, created_at, user_id')
            .eq('target_type', 'series')
            .gte('created_at', lastSaturdayIso),
          supabase
            .from('series_likes')
            .select('series_slug, created_at, user_id')
            .gte('created_at', lastSaturdayIso)
        ]);

        if (seriesList.length > 0) {
          const seriesWeeklyMap: Record<string, number> = {};

          (weeklySeriesHypesRes.data || []).filter(isFanActivity).forEach((h: any) => {
            const key = h.target_id;
            if (key) seriesWeeklyMap[key] = (seriesWeeklyMap[key] || 0) + 10;
          });

          (weeklySeriesLikesRes.data || []).filter(isFanActivity).forEach((l: any) => {
            if (l.series_slug) {
              seriesWeeklyMap[l.series_slug] = (seriesWeeklyMap[l.series_slug] || 0) + 1;
            }
          });

          const weeklyRankedSeries = [...seriesList]
            .filter((s: any) => !s.is_hidden)
            .map((s: any) => ({
              ...s,
              hypeScore: Math.max(
                (seriesWeeklyMap[s.slug] || 0) + (weeklyShareBoostBySeries[s.slug] || 0),
                s.weekly_hype || 0
              )
            }))
            .sort((a: any, b: any) => b.hypeScore - a.hypeScore);

          setTopSeries(weeklyRankedSeries.slice(0, 5));
        }

        const [allCreatorHypesRes, allCreatorLikesRes, allCreatorsDataRes] = await Promise.all([
          supabase
            .from('hypes')
            .select('target_id, created_at, user_id')
            .eq('target_type', 'creator')
            .gte('created_at', lastSaturdayIso),
          supabase
            .from('creator_likes')
            .select('creator_id, created_at, user_id')
            .gte('created_at', lastSaturdayIso),
          supabase
            .from('series_creators')
            .select('name, avatar_url, role, series_slug')
            .eq('is_visible', true)
        ]);

        const allCreatorsData = allCreatorsDataRes.data;
        if (allCreatorsData) {
          const creatorHypeCounts: Record<string, number> = {};
          (allCreatorHypesRes.data || []).filter(isFanActivity).forEach((h: any) => {
            creatorHypeCounts[h.target_id] = (creatorHypeCounts[h.target_id] || 0) + 10;
          });
          (allCreatorLikesRes.data || []).filter(isFanActivity).forEach((l: any) => {
            creatorHypeCounts[l.creator_id] = (creatorHypeCounts[l.creator_id] || 0) + 1;
          });

          const uniqueCreatorsMap = new Map();
          allCreatorsData.forEach((c: any) => {
            if (!uniqueCreatorsMap.has(c.name)) uniqueCreatorsMap.set(c.name, c);
          });

          const rankedCreators = Array.from(uniqueCreatorsMap.values())
            .map((c: any) => ({ ...c, hypeScore: creatorHypeCounts[c.name] || 0 }))
            .sort((a, b) => b.hypeScore - a.hypeScore)
            .slice(0, 5);

          setTopCreators(rankedCreators);
        }

        const [allCharHypesRes, allCharLikesRes, allCharsDataRes] = await Promise.all([
          supabase
            .from('hypes')
            .select('target_id, created_at, user_id')
            .eq('target_type', 'character')
            .gte('created_at', lastSaturdayIso),
          supabase
            .from('character_likes')
            .select('character_id, created_at, user_id')
            .gte('created_at', lastSaturdayIso),
          supabase
            .from('series_characters')
            .select('id, name, headshot_url, series_slug')
            .eq('is_hidden', false)
        ]);

        const allCharsData = allCharsDataRes.data;
        if (allCharsData) {
          const charHypeCounts: Record<string, number> = {};
          (allCharHypesRes.data || []).filter(isFanActivity).forEach((h: any) => {
            charHypeCounts[String(h.target_id)] =
              (charHypeCounts[String(h.target_id)] || 0) + 10;
          });
          (allCharLikesRes.data || []).filter(isFanActivity).forEach((l: any) => {
            charHypeCounts[String(l.character_id)] =
              (charHypeCounts[String(l.character_id)] || 0) + 1;
          });

          const rankedChars = allCharsData
            .map((c: any) => {
              const sTitle =
                seriesList.find((s: any) => s.slug === c.series_slug)?.title || 'Unknown Series';
              return {
                ...c,
                series_title: sTitle,
                hypeScore: charHypeCounts[String(c.id)] || 0
              };
            })
            .sort((a, b) => b.hypeScore - a.hypeScore)
            .slice(0, 5);

          setTopCharacters(rankedChars);
        }

        const [chapterHypesRes, chapterLikesRes, chapterReactsRes, chapterReadsRes] =
          await Promise.all([
            supabase
              .from('hypes')
              .select('target_id, user_id')
              .eq('target_type', 'chapter')
              .gte('created_at', lastSaturdayIso),
            supabase
              .from('chapter_likes')
              .select('chapter_id, user_id')
              .gte('created_at', lastSaturdayIso),
            supabase
              .from('page_reacts')
              .select('chapter_id, user_id')
              .gte('created_at', lastSaturdayIso),
            supabase
              .from('reading_history')
              .select('chapter_id, user_id')
              .gte('updated_at', lastSaturdayIso)
          ]);

        const chapterInteractionCounts: Record<string, number> = {};
        (chapterHypesRes.data || []).filter(isFanActivity).forEach((h: any) => {
          if (h.target_id)
            chapterInteractionCounts[h.target_id] =
              (chapterInteractionCounts[h.target_id] || 0) + 10;
        });
        (chapterLikesRes.data || []).filter(isFanActivity).forEach((l: any) => {
          if (l.chapter_id)
            chapterInteractionCounts[l.chapter_id] =
              (chapterInteractionCounts[l.chapter_id] || 0) + 2;
        });
        (chapterReactsRes.data || []).filter(isFanActivity).forEach((r: any) => {
          if (r.chapter_id)
            chapterInteractionCounts[r.chapter_id] =
              (chapterInteractionCounts[r.chapter_id] || 0) + 2;
        });
        (chapterReadsRes.data || []).filter(isFanActivity).forEach((rd: any) => {
          if (rd.chapter_id)
            chapterInteractionCounts[rd.chapter_id] =
              (chapterInteractionCounts[rd.chapter_id] || 0) + 1;
        });

        Object.entries(weeklyShareBoostByChapter).forEach(([cid, boost]) => {
          chapterInteractionCounts[cid] = (chapterInteractionCounts[cid] || 0) + boost;
        });
        const trendingChapIds = Object.keys(chapterInteractionCounts);

        if (trendingChapIds.length > 0) {
          const { data: chapsData } = await supabase
            .from('chapters')
            .select('id, title, chapter_number, series_slug, thumbnail_url')
            .in('id', trendingChapIds);

          if (chapsData) {
            const rankedChaps = chapsData
              .map((c: any) => {
                const sData = seriesList.find((s: any) => s.slug === c.series_slug);
                return {
                  ...c,
                  series_title: sData?.title || 'Unknown Series',
                  cover_url: sData?.cover_url,
                  hypeScore: chapterInteractionCounts[c.id] || 0
                };
              })
              .sort((a, b) => b.hypeScore - a.hypeScore);

            setTopWeeklyChapters(rankedChaps.slice(0, 3));
          }
        } else {
          setTopWeeklyChapters([]);
        }

        if (allCreatorsData) {
          const combinedCreatorScores: Record<string, number> = {};

          const seriesToCreatorMap: Record<string, string> = {};
          seriesList.forEach((s: any) => {
            if (s.creator_name) seriesToCreatorMap[s.slug] = s.creator_name;
          });
          allCreatorsData.forEach((c: any) => {
            if (c.series_slug && c.name) seriesToCreatorMap[c.series_slug] = c.name;
          });

          monthlyHypes.forEach((h: any) => {
            if (h.target_type === 'creator' && h.target_id) {
              combinedCreatorScores[h.target_id] =
                (combinedCreatorScores[h.target_id] || 0) + 10;
            } else if (h.target_type === 'series' && h.target_id) {
              const creatorName = seriesToCreatorMap[h.target_id];
              if (creatorName) {
                combinedCreatorScores[creatorName] =
                  (combinedCreatorScores[creatorName] || 0) + 10;
              }
            }
          });

          const uniqueCreatorMap = new Map();
          allCreatorsData.forEach((c: any) => {
            if (!uniqueCreatorMap.has(c.name)) uniqueCreatorMap.set(c.name, c);
          });

          const rankedBig3Creators = Array.from(uniqueCreatorMap.values())
            .map((c: any) => ({ ...c, hypeScore: combinedCreatorScores[c.name] || 0 }))
            .sort((a, b) => b.hypeScore - a.hypeScore);

          setBig3Creators(rankedBig3Creators.slice(0, 3));
        }

        // Auto-Gated Top 3 Vault Card Collectors (Hidden until fans reach >= 50% Binder Mastery)
        try {
          const { data: collectorRpcData } = await supabase.rpc('get_top_card_collectors', {
            p_min_pct: 50
          });
          if (collectorRpcData && Array.isArray(collectorRpcData.collectors)) {
            setCollectorTotalSlots(Number(collectorRpcData.total_slots || 50));
            setBig3Collectors(collectorRpcData.collectors.slice(0, 3));
          } else {
            setBig3Collectors([]);
          }
        } catch {
          setBig3Collectors([]);
        }
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaderboard();
  }, [seriesList, currentUser, dayTick]);

  const handleRouteToSeries = (e: React.MouseEvent, seriesObj: any) => {
    e.preventDefault();
    e.stopPropagation();
    trackTelemetry('leaderboard_item_click', {
      tab: activeTab,
      series_slug: seriesObj?.slug || seriesObj?.title || ''
    });
    if (seriesObj && onNavigate) onNavigate({ ...seriesObj, action: 'series' });
  };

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
  }) => (
    <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-4 sm:p-5 mb-6 animate-fade-in">
      <div className="flex justify-between items-end mb-4 border-b border-zinc-800/50 pb-3 px-2">
        <h3 className="text-lg sm:text-xl font-black italic uppercase text-white flex items-center gap-2">
          {type === 'chapter' && <BookOpen className="w-5 h-5 text-[#fe9a00]" />}
          {type === 'series' && <Library className="w-5 h-5 text-[#fe9a00]" />}
          {type === 'character' && <User className="w-5 h-5 text-[#fe9a00]" />}
          {type === 'creator' && <PenTool className="w-5 h-5 text-[#fe9a00]" />}
          {title}
        </h3>
        <span className="text-[9px] font-bold text-[#fe9a00] uppercase tracking-widest">
          {subtitle}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {items.length > 0 ? (
          items.map((item: any, index: number) => (
            <div
              key={index}
              onClick={e => type === 'series' && handleRouteToSeries(e, item)}
              className={`flex items-center gap-4 bg-black/40 p-3 rounded-xl border transition-colors ${
                type === 'series'
                  ? 'cursor-pointer hover:border-zinc-600 border-zinc-800/50'
                  : 'border-zinc-800/30'
              }`}
            >
              <span
                className={`text-xl sm:text-2xl font-black italic w-6 sm:w-8 text-center shrink-0 ${
                  index === 0
                    ? 'text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]'
                    : index === 1
                    ? 'text-zinc-400'
                    : index === 2
                    ? 'text-amber-700'
                    : 'text-zinc-600'
                }`}
              >
                {index + 1}
              </span>
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 overflow-hidden bg-zinc-800 shrink-0 border border-zinc-700 shadow-md ${
                  type === 'character' ? 'rounded-full' : 'rounded-lg'
                }`}
              >
                <img
                  src={
                    type === 'creator'
                      ? item.avatar_url ||
                        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/creator-avatar.jpg'
                      : type === 'character'
                      ? item.headshot_url || 'https://via.placeholder.com/150'
                      : item.thumbnail_url ||
                        item.sticker_url ||
                        item.cover_url ||
                        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/placeholder-thumb.jpg'
                  }
                  className="w-full h-full object-cover"
                  alt=""
                />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-black text-white uppercase text-sm truncate">
                  {type === 'creator' || type === 'character'
                    ? item.name
                    : type === 'chapter'
                    ? `Ch. ${item.chapter_number} - ${item.title}`
                    : item.title}
                </span>
                {type === 'creator' && item.role && (
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-0.5 truncate">
                    {item.role}
                  </span>
                )}
                {type === 'character' && item.series_title && (
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-0.5 truncate">
                    {item.series_title}
                  </span>
                )}
                {type === 'series' && item.creator_name && (
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-0.5 truncate">
                    {item.creator_name}
                  </span>
                )}
                {type === 'chapter' && item.series_title && (
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mt-0.5 truncate">
                    {item.series_title}
                  </span>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest text-center py-8">
            No rankings data yet for this category.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent text-white relative pb-48 sm:pb-52 overflow-x-hidden">
      <FeatureTutorialModal
        tutorialId="leaderboards_guide"
        slides={leaderboardTutorialSlides}
        forceOpen={forceTutorial}
        onClose={() => setForceTutorial(false)}
      />

      {milestoneModal && (
        <div
          className="fixed inset-0 z-[8000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setMilestoneModal(null)}
        >
          <div
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-[0_0_50px_rgba(254,154,0,0.28)] relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setMilestoneModal(null)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#fe9a00] text-black flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(254,154,0,0.6)]">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  Monthly Leaderboard Milestone
                </span>
                <h3 className="text-xl sm:text-2xl font-black italic uppercase text-white leading-tight">
                  {milestoneModal.title}
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-zinc-200 font-bold leading-relaxed mb-5 bg-zinc-900/90 border border-zinc-800 rounded-xl p-3.5">
              {milestoneModal.headline}
            </p>

            <div className="space-y-2.5 mb-6">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Pro Tips to Boost Your Score:
              </span>

              <ul className="space-y-2 text-xs font-bold text-zinc-300">
                <li className="flex items-center gap-2.5 bg-black/60 border border-zinc-800/80 rounded-lg px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-[#fe9a00] shrink-0" />
                  <span>Complete chapters across new &amp; ongoing series (+10 pts each)</span>
                </li>
                <li className="flex items-center gap-2.5 bg-black/60 border border-zinc-800/80 rounded-lg px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-[#fe9a00] shrink-0" />
                  <span>Drop your free weekly Hypes (up to 50 contest pts/mo for all tiers)</span>
                </li>
                <li className="flex items-center gap-2.5 bg-black/60 border border-zinc-800/80 rounded-lg px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-[#fe9a00] shrink-0" />
                  <span>Log in daily (+5 pts/day) &amp; leave constructive comments (+3 pts)</span>
                </li>
                <li className="flex items-center gap-2.5 bg-black/60 border border-zinc-800/80 rounded-lg px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-[#fe9a00] shrink-0" />
                  <span>Share panels &amp; series on social media (+5 pts, up to 3x/day)</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setMilestoneModal(null)}
              className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl transition-colors cursor-pointer"
            >
              Keep Hyping!
            </button>
          </div>
        </div>
      )}

      <div className="fixed inset-0 z-[-1] bg-black pointer-events-none">
        <img
          src={STOCK_BACKDROP_WIDE_URL}
          alt="Manga Collage"
          className="w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-x-0 top-0 h-48 sm:h-64 bg-gradient-to-b from-black via-black/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-48 sm:h-64 bg-gradient-to-t from-black via-black/95 to-transparent" />
      </div>

      <div className="sticky top-0 z-50 w-full bg-black/95 backdrop-blur-xl border-b border-zinc-800/80 pt-6 pb-4 px-4 sm:pt-8 sm:px-8 shadow-2xl">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4 relative mb-5">
          <div className="flex items-center gap-2 sm:gap-4 shrink min-w-0 z-10">
            <button
              onClick={onBack}
              className="p-2 sm:p-3 bg-zinc-900/90 backdrop-blur-md rounded-none border border-zinc-700 hover:bg-white hover:text-black transition-colors transform -skew-x-12 shadow-xl shrink-0 cursor-pointer"
            >
              <div className="transform skew-x-12 flex items-center gap-1 sm:gap-2">
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[10px] font-black uppercase tracking-widest hidden sm:block">
                  Home
                </span>
              </div>
            </button>

            <div className="flex sm:hidden flex-col items-start drop-shadow-lg pointer-events-none shrink min-w-0">
              <h1 className="text-lg font-black italic uppercase tracking-tighter text-[#fe9a00] flex items-center gap-1.5 text-left truncate">
                <Trophy className="w-4 h-4 shrink-0" /> Leaderboard
              </h1>
              <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest text-left truncate">
                Live Global Rankings
              </span>
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg pointer-events-none z-0 w-max">
            <h1 className="text-3xl font-black italic uppercase tracking-tighter text-[#fe9a00] flex items-center gap-2 text-center">
              <Trophy className="w-8 h-8 shrink-0" /> Leaderboard
            </h1>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest text-center">
              Live Global Rankings
            </span>
          </div>

          <div className="pointer-events-auto shrink-0 flex items-center gap-2 z-10">
            {!isPlusSubscriber && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ action: 'sub' })}
                className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black text-[9px] sm:text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-[0_0_15px_rgba(254,154,0,0.45)] cursor-pointer transition-all"
              >
                <Crown className="w-3 h-3 fill-black shrink-0" />
                <span>Get PLUS</span>
              </button>
            )}
            <TutorialHelpButton
              onClick={(e: any) => {
                e.stopPropagation();
                setForceTutorial(true);
              }}
            />
          </div>
        </div>

        <div className="flex bg-black/50 p-1 rounded-full border border-zinc-800 shadow-inner max-w-lg mx-auto">
          <button
            onClick={() => setActiveTab('fans')}
            className={`flex-1 py-2.5 sm:py-3 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all flex justify-center items-center gap-1 sm:gap-2 cursor-pointer ${
              activeTab === 'fans'
                ? 'bg-[#fe9a00] text-black shadow-lg'
                : 'text-zinc-500 hover:text-white'
            }`}
          >
            <Users className="w-3 h-3 sm:w-4 sm:h-4 hidden sm:block" /> Top Fans
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            className={`flex-1 py-2.5 sm:py-3 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all flex justify-center items-center gap-1 sm:gap-2 cursor-pointer ${
              activeTab === 'monthly'
                ? 'bg-[#fe9a00] text-black shadow-lg'
                : 'text-zinc-500 hover:text-white'
            }`}
          >
            <Calendar className="w-3 h-3 sm:w-4 sm:h-4 hidden sm:block" /> The Big 3
          </button>
          <button
            onClick={() => setActiveTab('weekly')}
            className={`flex-1 py-2.5 sm:py-3 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all flex justify-center items-center gap-1 sm:gap-2 cursor-pointer ${
              activeTab === 'weekly'
                ? 'bg-[#fe9a00] text-black shadow-lg'
                : 'text-zinc-500 hover:text-white'
            }`}
          >
            <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 hidden sm:block" /> Weekly Hype
          </button>
        </div>
      </div>

      {/* UNIFIED ALL PRIZES MODAL */}
      {showAllPrizesModal && (() => {
        const modalTiers = activeContestView.tiers;

        const getCornerPositionClass = (corner?: ShopLogoCorner) => {
          switch (corner) {
            case 'top-left':
              return 'top-2 left-2';
            case 'bottom-left':
              return 'bottom-2 left-2';
            case 'bottom-right':
              return 'bottom-2 right-2';
            case 'top-right':
            default:
              return 'top-2 right-2';
          }
        };

        const renderShopDiscountPill = (label?: string) => {
          if (!label || !label.trim()) return null;
          return (
            <div className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-gradient-to-r from-zinc-900 via-black to-zinc-900 border border-[#fe9a00] shadow-[0_0_14px_rgba(254,154,0,0.3)] shrink-0">
              <img
                src={SAT_AM_SHOP_LOGO_URL}
                alt="Sat AM Shop"
                className="h-4 w-auto object-contain shrink-0 drop-shadow"
              />
              <span className="text-[9px] font-black uppercase tracking-wider text-[#fe9a00] whitespace-nowrap">
                {label}
              </span>
            </div>
          );
        };

        const renderGoldHypesPill = (count?: number) => {
          const num = Number(count || 0);
          if (num <= 0) return null;
          return (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-950/90 border border-yellow-400 text-yellow-200 shadow-[0_0_12px_rgba(250,204,21,0.35)] shrink-0">
              <img
                src={GOLD_HYPE_ICON_URL}
                alt="Vaulted Hypes"
                className="w-3.5 h-3.5 object-contain shrink-0"
              />
              <span className="text-[9px] font-black uppercase tracking-wider whitespace-nowrap">
                +{num} Vaulted Hype{num > 1 ? 's' : ''}
              </span>
            </div>
          );
        };

        const renderPrizeItemCard = (item: GrandPrizeStackItem, idx: number) => {
          const isPureLogo = item.imageUrl === SAT_AM_SHOP_LOGO_URL;
          const linkKey = String(item.linkedStoreProductId || '');
          const isPhysical = item.itemType === 'physical' || linkKey.startsWith('shopify_');
          const isHypeBox = linkKey.startsWith('hype_box_') || item.imageUrl === HYPE_ICON_FULL_URL;

          const upperTag = String(item.tag || '').toUpperCase();
          const lowerTitle = String(item.title || '').trim().toLowerCase();
          const hasSkinWord = upperTag.includes('SKIN') || lowerTitle.includes('skin');
          const looksLikeAvatar =
            !hasSkinWord &&
            (upperTag.includes('AVATAR') ||
              lowerTitle.includes('avatar') ||
              linkKey.startsWith('avatar_'));

          const resolvedAvatars: string[] =
            Array.isArray(item.avatarUrls) && item.avatarUrls.length > 0
              ? item.avatarUrls.filter(Boolean)
              : storeAvatarLookup[linkKey] ||
                storeAvatarLookup['title:' + lowerTitle] ||
                (linkKey.startsWith('avatar_') && item.imageUrl ? [item.imageUrl] : []);

          const showAvatarPackRow = looksLikeAvatar && resolvedAvatars.length > 0;

          return (
            <div
              key={item.id || idx}
              className={`bg-zinc-950 border rounded-xl overflow-hidden flex flex-col ${
                isHypeBox ? 'border-yellow-400/70' : 'border-zinc-800'
              }`}
            >
              <div
                className={`relative w-full aspect-[7/5] overflow-hidden flex items-center justify-center ${
                  isPhysical && !isPureLogo && !showAvatarPackRow ? 'bg-white' : 'bg-black'
                }`}
              >
                {showAvatarPackRow ? (
                  <div className="w-full h-full bg-gradient-to-b from-zinc-950 via-black to-zinc-950 flex items-center justify-center px-3 pt-4">
                    {resolvedAvatars.length === 1 ? (
                      <img
                        src={resolvedAvatars[0]}
                        alt={item.title}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#fe9a00] shadow-[0_0_20px_rgba(254,154,0,0.45)]"
                      />
                    ) : (
                      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 w-full items-center">
                        {resolvedAvatars.slice(0, 5).map((avUrl, aIdx) => (
                          <div
                            key={aIdx}
                            className="aspect-square rounded-full overflow-hidden border-2 border-[#fe9a00] bg-zinc-900 shadow-[0_4px_14px_rgba(0,0,0,0.9)]"
                          >
                            <img
                              src={avUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : isHypeBox ? (
                  <div className="w-full h-full bg-gradient-to-br from-amber-950/50 via-[#080705] to-black flex flex-col items-center justify-center p-3">
                    <div
                      style={{
                        backgroundImage:
                          'linear-gradient(125deg, #ca8a04 0%, #facc15 25%, #fef9c3 50%, #eab308 75%, #a16207 100%)'
                      }}
                      className="relative w-16 h-16 rounded-2xl p-[2px] shadow-[0_0_24px_rgba(250,204,21,0.48)] shrink-0"
                    >
                      <div className="w-full h-full rounded-[14px] bg-[#080705] flex items-center justify-center relative overflow-hidden">
                        {item.imageUrl && item.imageUrl !== HYPE_ICON_FULL_URL && (
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover opacity-35"
                          />
                        )}
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-[2px] rounded-r-full bg-gradient-to-r from-amber-400 to-yellow-200 shadow-[0_0_6px_#facc15]" />
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-[2px] rounded-l-full bg-gradient-to-l from-amber-400 to-yellow-200 shadow-[0_0_6px_#facc15]" />
                        <div className="relative z-10 -translate-y-0.5">
                          <GoldHypeFlameEmblem sizeClass="w-9 h-9" />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className={`w-full h-full ${
                      isPureLogo
                        ? 'object-contain p-4 bg-gradient-to-br from-zinc-900 via-black to-amber-950/40'
                        : isPhysical || linkKey.startsWith('booster_pack_')
                        ? 'object-contain p-2'
                        : 'object-cover'
                    }`}
                  />
                )}
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8px] font-black uppercase shadow z-10">
                  {item.tag}
                </span>
                {item.showShopLogo && !isPureLogo && (
                  <div
                    className={`absolute ${getCornerPositionClass(
                      item.shopLogoCorner
                    )} z-20 bg-black/85 backdrop-blur-md border border-[#fe9a00]/80 rounded-lg px-1.5 py-1 shadow-lg pointer-events-none`}
                  >
                    <img
                      src={SAT_AM_SHOP_LOGO_URL}
                      alt="Saturday AM Shop"
                      className="h-4 sm:h-5 w-auto object-contain"
                    />
                  </div>
                )}
              </div>
              <div className="p-2.5 flex flex-col gap-1">
                <h4 className="text-xs font-black uppercase text-white leading-snug">
                  {item.title}
                </h4>
                {item.shippingNote && (
                  <span className="text-[9px] font-bold text-amber-400">
                    * Winner covers shipping
                  </span>
                )}
              </div>
            </div>
          );
        };

        return (
          <div
            className="fixed inset-0 z-[8500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setShowAllPrizesModal(false)}
          >
            <div
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar shadow-[0_0_60px_rgba(254,154,0,0.3)] relative flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowAllPrizesModal(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-5 border-b border-zinc-800 pb-4">
                <div className="w-11 h-11 rounded-2xl bg-[#fe9a00] text-black flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(254,154,0,0.5)]">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                    {currentMonthLabel || 'Monthly'} Top 5 Super Fans
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black italic uppercase text-white leading-tight">
                    Super Fan Contest Prizes (#1 – #5)
                  </h3>
                </div>
              </div>

              {activeContestView.cookingPrizesMode ? (
                <div className="my-4 py-12 px-6 rounded-2xl bg-gradient-to-b from-amber-950/35 via-black to-black border-2 border-[#fe9a00]/70 text-center space-y-3 shadow-[0_0_40px_rgba(254,154,0,0.2)]">
                  <img
                    src={GOLD_HYPE_ICON_URL}
                    alt="Cooking Prizes"
                    className="w-14 h-14 mx-auto object-contain animate-pulse"
                  />
                  <h4 className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-[#fe9a00]">
                    We&apos;re cooking this month&apos;s prizes. Stay tuned and keep hyping!
                  </h4>
                  <p className="text-xs text-zinc-300 font-bold max-w-md mx-auto leading-relaxed">
                    No purchase necessary! Every chapter you complete, free Hype you drop (up to 5/mo), comment, and daily login counts toward this month&apos;s Top 5 Super Fan standings!
                  </p>
                </div>
              ) : (
                <div className="space-y-4 mb-6">
                  {modalTiers
                    .filter(t => t.place <= 4)
                    .map(tier => {
                      const isFirst = tier.place === 1;
                      const isSecond = tier.place === 2;
                      const displayRankLabel =
                        tier.place === 4 ? '#4 & #5 SUPER FANS (BOTH WIN)' : tier.rankLabel;
                      const tierItems =
                        isFirst &&
                        (!Array.isArray(tier.prizeItems) || tier.prizeItems.length === 0)
                          ? normalizeGrandPrizeItems(activeContestView.grandPrizeItems)
                          : tier.prizeItems || [];

                      return (
                        <div
                          key={tier.place}
                          className={`rounded-2xl p-4 border ${
                            isFirst
                              ? 'bg-gradient-to-b from-amber-950/35 via-black to-black border-2 border-[#fe9a00]'
                              : isSecond
                              ? 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border-zinc-300/60'
                              : tier.place === 3
                              ? 'bg-gradient-to-b from-amber-950/25 via-zinc-950 to-black border-amber-500/50'
                              : 'bg-zinc-900/80 border-zinc-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <span
                              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 ${
                                isFirst
                                  ? 'bg-[#fe9a00] text-black shadow'
                                  : isSecond
                                  ? 'bg-zinc-200 text-black'
                                  : tier.place === 3
                                  ? 'bg-[#fe9a00] text-black'
                                  : 'bg-zinc-800 text-[#fe9a00]'
                              }`}
                            >
                              {isFirst && <Crown className="w-3.5 h-3.5 fill-black" />}
                              {displayRankLabel}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {renderShopDiscountPill(tier.storeDiscountLabel)}
                              {renderGoldHypesPill(tier.goldHypesBonus)}
                            </div>
                          </div>

                          {tierItems.length > 0 && (
                            <div
                              className={`grid grid-cols-1 ${
                                tierItems.length === 1
                                  ? 'sm:grid-cols-2'
                                  : tierItems.length === 2
                                  ? 'sm:grid-cols-2'
                                  : 'sm:grid-cols-3'
                              } gap-3 mb-3`}
                            >
                              {tierItems.map((item, idx) => renderPrizeItemCard(item, idx))}
                            </div>
                          )}

                          {Array.isArray(tier.perks) && tier.perks.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-zinc-800/80">
                              {tier.perks.map((perk, pIdx) => (
                                <span
                                  key={pIdx}
                                  className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-zinc-700 text-[9px] font-black uppercase tracking-wider text-zinc-200"
                                >
                                  ✓ {perk}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowAllPrizesModal(false)}
                className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl transition-colors cursor-pointer"
              >
                Back to Top Fans Standings
              </button>
            </div>
          </div>
        );
      })()}

      {/* PAST WINNERS HALL OF FAME MODAL */}
      {showPastWinnersModal && (() => {
        const mergedMap = new Map<string, PastWinnersMonthEntry>();
        archivedWinnersHistory.forEach(item => {
          if (item?.monthKey) mergedMap.set(item.monthKey, item);
        });
        (Array.isArray(prizesConfig?.pastWinnersHistory)
          ? prizesConfig.pastWinnersHistory
          : []
        ).forEach(item => {
          if (item?.monthKey && !mergedMap.has(item.monthKey)) mergedMap.set(item.monthKey, item);
        });
        const pastHistory: PastWinnersMonthEntry[] = Array.from(mergedMap.values())
          .sort(
            (a, b) =>
              new Date(b.finalizedAt || 0).getTime() - new Date(a.finalizedAt || 0).getTime()
          )
          .slice(0, 12);

        return (
          <div
            className="fixed inset-0 z-[8500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setShowPastWinnersModal(false)}
          >
            <div
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-7 max-w-2xl w-full max-h-[88vh] overflow-y-auto custom-scrollbar shadow-[0_0_60px_rgba(254,154,0,0.3)] relative flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowPastWinnersModal(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-5 border-b border-zinc-800 pb-4">
                <div className="w-11 h-11 rounded-2xl bg-[#fe9a00] text-black flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(254,154,0,0.5)]">
                  <Crown className="w-6 h-6 fill-black" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                    Hall of Fame • Last 6 Months
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black italic uppercase text-white leading-tight">
                    Past Monthly Prize Pool Winners
                  </h3>
                </div>
              </div>

              {pastHistory.length === 0 ? (
                <div className="py-12 px-4 text-center bg-black/60 border border-zinc-800 rounded-2xl mb-5">
                  <Trophy className="w-10 h-10 text-[#fe9a00] mx-auto mb-2 opacity-80" />
                  <p className="text-xs font-black uppercase tracking-widest text-white mb-1">
                    Inaugural Championship Month In Progress!
                  </p>
                  <p className="text-[11px] font-bold text-zinc-400 max-w-md mx-auto">
                    Finish in the Top 5 Super Fans when the monthly timer hits zero to be immortalized right here in the Saturday AM Hall of Fame!
                  </p>
                </div>
              ) : (
                <div className="space-y-5 mb-6">
                  {pastHistory.map(monthEntry => (
                    <div
                      key={monthEntry.monthKey}
                      className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
                        <div>
                          <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                            {monthEntry.monthLabel} Champions
                          </span>
                          <h4 className="text-base font-black italic uppercase text-white">
                            {monthEntry.seasonTitle || 'Top 5 Super Fans'}
                          </h4>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[8px] font-black uppercase tracking-widest">
                          Verified Winners
                        </span>
                      </div>

                      <div className="space-y-2">
                        {(monthEntry.winners || []).map(w => (
                          <div
                            key={`${monthEntry.monthKey}_${w.rank}`}
                            onClick={() => {
                              setShowPastWinnersModal(false);
                              onNavigate?.({
                                action: 'public-profile',
                                userId: w.user_id,
                                username: w.username
                              });
                            }}
                            title={`View ${w.username}'s Hype Haven`}
                            className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-all cursor-pointer hover:scale-[1.01] ${
                              w.rank === 1
                                ? 'bg-gradient-to-r from-amber-950/45 via-zinc-900 to-black border-[#fe9a00] hover:border-white'
                                : 'bg-zinc-900/70 border-zinc-800 hover:border-[#fe9a00]/70'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-6 text-center font-black italic text-base ${
                                  w.rank === 1
                                    ? 'text-yellow-400'
                                    : w.rank === 2
                                    ? 'text-zinc-300'
                                    : w.rank === 3
                                    ? 'text-amber-500'
                                    : 'text-[#fe9a00]'
                                }`}
                              >
                                #{w.rank}
                              </span>
                              <DecoratedAvatar
                                avatarUrl={w.avatar_url}
                                frameId={w.frame_id || 'none'}
                                size="w-9 h-9"
                                iconSize="w-4 h-4"
                              />
                              <div className="min-w-0">
                                <span className="text-xs font-black uppercase text-white block truncate hover:underline">
                                  {w.username}
                                </span>
                                <span className="text-[9px] font-bold text-zinc-400 block truncate">
                                  Won: <strong className="text-[#fe9a00]">{w.prizeTitle}</strong>
                                </span>
                              </div>
                            </div>

                            <span className="text-[10px] font-black uppercase text-[#fe9a00] shrink-0">
                              {(w.score || 0).toLocaleString()} Pts
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowPastWinnersModal(false)}
                className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl transition-colors cursor-pointer"
              >
                Close Past Winners
              </button>
            </div>
          </div>
        );
      })()}

      {/* UNIFIED BANNERLESS CHAMPIONSHIP HEADER BAR */}
      {activeTab === 'fans' && (() => {
        const rank1Tier =
          activeContestView.tiers.find(t => t.place === 1) || activeContestView.tiers[0];
        const rank2Tier = activeContestView.tiers.find(t => t.place === 2);
        const rank3Tier = activeContestView.tiers.find(t => t.place === 3);
        const rank4Tier = activeContestView.tiers.find(t => t.place === 4);

        return (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 mt-6 mb-8 space-y-4 animate-fade-in">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-950 via-black to-amber-950/30 border-2 border-[#fe9a00]/80 p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_30px_rgba(254,154,0,0.14)] space-y-4">
              {/* Row 1: Season Badge & Title on Left • Live Countdown Timer on Right */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/50 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                    <Flame className="w-3 h-3 fill-[#fe9a00]" />
                    <span>{currentMonthLabel || 'Monthly'} Super Fan Prize Pool</span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-white">
                    {activeContestView.cookingPrizesMode
                      ? "We're Cooking This Month's Prizes — Keep Hyping!"
                      : activeContestView.seasonTitle || 'Top 5 Super Fan Contest'}
                  </h2>
                </div>

                <div className="inline-flex items-center justify-center gap-2 bg-black border border-[#fe9a00]/60 rounded-full px-5 py-2 shadow-[0_0_20px_rgba(254,154,0,0.15)] self-start md:self-auto shrink-0">
                  <Clock className="w-4 h-4 text-[#fe9a00] animate-pulse shrink-0" />
                  <span className="text-[9.5px] font-black uppercase tracking-widest text-zinc-400">
                    Ends In
                  </span>
                  <span className="text-base sm:text-xl font-black italic text-[#fe9a00] tracking-tight tabular-nums">
                    {countdown.days}d : {countdown.hours}h : {countdown.mins}m : {countdown.secs}s
                  </span>
                </div>
              </div>

              {/* Row 2: Auto-Generated Loot Summary Strip (Zero Monthly Banner Art Needed!) */}
              {activeContestView.cookingPrizesMode ? (
                <p className="text-xs font-bold text-zinc-300 leading-relaxed">
                  Free-Play Contest: Every chapter you complete (+10 pts), free Hype you drop (up to 5/mo), comment, and daily login counts toward the Top 5 right now!
                </p>
              ) : (
                <div
                  onClick={() => setShowAllPrizesModal(true)}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 cursor-pointer"
                >
                  {rank1Tier && (
                    <div className="rounded-2xl bg-gradient-to-br from-amber-950/55 via-zinc-950 to-black border border-[#fe9a00] p-3 hover:border-yellow-300 transition-colors space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-yellow-300">
                          <Crown className="w-3 h-3 fill-yellow-300" /> #1 Champion
                        </span>
                        {rank1Tier.storeDiscountLabel && (
                          <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-[#fe9a00] text-black">
                            {rank1Tier.storeDiscountLabel.replace(' SHOP CODE', '')}
                          </span>
                        )}
                      </div>
                      {Array.isArray(rank1Tier.prizeItems) && rank1Tier.prizeItems.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          {rank1Tier.prizeItems.slice(0, 3).map((it, idx) => {
                            const isMiniBox =
                              String(it.linkedStoreProductId || '').startsWith('hype_box_') ||
                              it.imageUrl === HYPE_ICON_FULL_URL;
                            const isPhysThumb = it.itemType === 'physical';
                            return (
                              <div
                                key={idx}
                                className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                                  isMiniBox
                                    ? 'bg-[#080705] border border-yellow-400/80 shadow-[0_0_10px_rgba(250,204,21,0.35)]'
                                    : isPhysThumb
                                    ? 'bg-white/95 border border-zinc-700'
                                    : 'bg-zinc-900 border border-zinc-700'
                                }`}
                              >
                                {isMiniBox ? (
                                  <GoldHypeFlameEmblem sizeClass="w-5 h-5" />
                                ) : (
                                  <img
                                    src={it.imageUrl}
                                    alt=""
                                    className="w-full h-full object-contain p-0.5"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <p className="text-[11px] font-bold text-white line-clamp-2 leading-snug">
                        {rank1Tier.title}
                      </p>
                    </div>
                  )}

                  {rank2Tier && (
                    <div className="rounded-2xl bg-zinc-900/75 border border-zinc-700 hover:border-[#fe9a00]/60 p-3 transition-colors space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9.5px] font-black uppercase text-zinc-200">
                          🥈 #2 Super Fan
                        </span>
                        {rank2Tier.storeDiscountLabel && (
                          <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#fe9a00] border border-[#fe9a00]/40">
                            {rank2Tier.storeDiscountLabel.replace(' SHOP CODE', '')}
                          </span>
                        )}
                      </div>
                      {Array.isArray(rank2Tier.prizeItems) && rank2Tier.prizeItems.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          {rank2Tier.prizeItems.slice(0, 3).map((it, idx) => {
                            const isMiniBox =
                              String(it.linkedStoreProductId || '').startsWith('hype_box_') ||
                              it.imageUrl === HYPE_ICON_FULL_URL;
                            const isPhysThumb = it.itemType === 'physical';
                            return (
                              <div
                                key={idx}
                                className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                                  isMiniBox
                                    ? 'bg-[#080705] border border-yellow-400/80 shadow-[0_0_10px_rgba(250,204,21,0.35)]'
                                    : isPhysThumb
                                    ? 'bg-white/95 border border-zinc-700'
                                    : 'bg-zinc-900 border border-zinc-700'
                                }`}
                              >
                                {isMiniBox ? (
                                  <GoldHypeFlameEmblem sizeClass="w-5 h-5" />
                                ) : (
                                  <img
                                    src={it.imageUrl}
                                    alt=""
                                    className="w-full h-full object-contain p-0.5"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <p className="text-[11px] font-bold text-zinc-200 line-clamp-2 leading-snug">
                        {rank2Tier.title}
                      </p>
                    </div>
                  )}

                  {rank3Tier && (
                    <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 hover:border-[#fe9a00]/60 p-3 transition-colors flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-amber-400">
                          <Gift className="w-3 h-3" /> #3 Super Fan
                        </span>
                        {rank3Tier.storeDiscountLabel && (
                          <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#fe9a00] border border-[#fe9a00]/40">
                            {rank3Tier.storeDiscountLabel.replace(' SHOP CODE', '')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-zinc-300 line-clamp-2 leading-snug">
                        {rank3Tier.title}
                      </p>
                    </div>
                  )}

                  {rank4Tier && (
                    <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 hover:border-[#fe9a00]/60 p-3 transition-colors flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-[#fe9a00]">
                          <Gift className="w-3 h-3" /> #4 &amp; #5 Super Fans
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-zinc-300 line-clamp-2 leading-snug">
                        {rank4Tier.title}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Row 3: Action Buttons + Earn Points Pills */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAllPrizesModal(true)}
                    className="px-5 py-2.5 rounded-full bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] sm:text-xs shadow-[0_0_20px_rgba(254,154,0,0.4)] transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Trophy className="w-3.5 h-3.5" /> See All Prizes (#1 – #5)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPastWinnersModal(true)}
                    className="px-4 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-[#fe9a00] border border-zinc-700 font-black uppercase tracking-widest text-[10px] sm:text-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#fe9a00]" /> Past Winners
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[8.5px] font-black uppercase tracking-wider text-zinc-300">
                  <span className="text-[#fe9a00] italic mr-0.5">Earn Pts:</span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 italic">
                    Reads (+10)
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 italic">
                    Hypes (+10)
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 italic">
                    Login (+5)
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 italic">
                    Comments (+3)
                  </span>
                </div>
              </div>

              <div className="text-[9px] text-zinc-500 font-medium tracking-wide">
                No purchase necessary. Void where prohibited.{' '}
                <button
                  type="button"
                  onClick={() => onNavigate?.({ action: 'legal' })}
                  className="text-zinc-400 hover:text-[#fe9a00] underline transition-colors cursor-pointer"
                >
                  Official Rules &amp; AMOE
                </button>
              </div>
            </div>

            {!isPlusSubscriber && onNavigate && (
              <div
                onClick={() => onNavigate({ action: 'sub' })}
                className="rounded-2xl border border-[#fe9a00]/70 bg-gradient-to-r from-amber-950/55 via-zinc-950 to-black p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_24px_rgba(254,154,0,0.16)] hover:border-yellow-300 transition-all cursor-pointer group"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#fe9a00]/20 border border-[#fe9a00]/60 flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4 text-[#fe9a00]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300 block">
                      Saturday AM+ Super Fan Perks
                    </span>
                    <p className="text-xs font-bold text-zinc-200">
                      Binge unlimited Vault chapters (<strong className="text-white">+10 pts/ch</strong>), drop <strong className="text-[#fe9a00]">3x Weekly Super Hypes</strong> on your favorite Series &amp; Creators, and rip <strong className="text-yellow-300">$1.99 Foil Packs</strong>!
                    </p>
                  </div>
                </div>
                <span className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 group-hover:from-white group-hover:to-white text-black text-[10px] font-black uppercase tracking-widest inline-flex items-center justify-center gap-1.5 shrink-0">
                  <span>Unlock PLUS</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </div>
        );
      })()}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 mt-6 relative z-10">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-12 h-12 border-4 border-zinc-800 border-t-[#fe9a00] rounded-full animate-spin" />
            <span className="text-[10px] text-[#fe9a00] font-black uppercase tracking-widest animate-pulse">
              Calculating Scores...
            </span>
          </div>
        ) : (
          <>
            {activeTab === 'fans' && (
              <div className="animate-fade-in max-w-2xl mx-auto">
                <div className="flex items-center justify-between mb-6 border-b border-zinc-800 pb-4">
                  <h2 className="text-xl font-black italic uppercase tracking-tighter text-white flex items-center gap-2 pointer-events-none">
                    <Zap className="w-5 h-5 text-[#fe9a00]" /> Top 10 Supporters
                  </h2>
                  <span className="text-[9px] text-zinc-500 font-bold tracking-widest uppercase pointer-events-none">
                    Tap Any Fan to View Hype Haven
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {superFans.length > 0 ? (
                    superFans.map((fan, idx) => (
                      <React.Fragment key={fan.id}>
                        {idx === 5 && (
                          <div className="flex items-center gap-3 py-2 px-2">
                            <div className="flex-1 h-px bg-zinc-800" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                              Ranks #6 – #10 • Chasing Top 5 Super Fans
                            </span>
                            <div className="flex-1 h-px bg-zinc-800" />
                          </div>
                        )}
                        <div
                          onClick={() =>
                            onNavigate?.({
                              action: 'public-profile',
                              userId: fan.id,
                              username: fan.username
                            })
                          }
                          title={`View ${fan.username}'s Hype Haven`}
                          className={`group flex items-center gap-4 backdrop-blur-md p-4 rounded-xl border shadow-lg transition-all cursor-pointer hover:scale-[1.01] ${
                            fan.isMostHypeTop5
                              ? 'bg-gradient-to-r from-zinc-900 via-zinc-900/95 to-amber-950/35 border-[#fe9a00] hover:border-white shadow-[0_0_20px_rgba(254,154,0,0.15)]'
                              : 'bg-zinc-900/80 border-zinc-800 hover:border-[#fe9a00]/70'
                          }`}
                        >
                          <div className="w-8 flex justify-center">
                            <span
                              className={`text-2xl font-black italic ${
                                fan.isMostHypeTop5
                                  ? 'text-[#fe9a00] drop-shadow-[0_0_10px_rgba(254,154,0,0.5)]'
                                  : 'text-zinc-600'
                              }`}
                            >
                              {fan.rank}
                            </span>
                          </div>
                          <DecoratedAvatar
                            avatarUrl={fan.avatar_url}
                            frameId={fan.frame_id}
                            size="w-12 h-12"
                            iconSize="w-5 h-5"
                          />
                          <div className="flex flex-col flex-1 truncate">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-black text-white group-hover:text-[#fe9a00] group-hover:underline uppercase tracking-wider truncate text-sm sm:text-base transition-colors">
                                {fan.username}
                              </span>
                              {fan.is_premium && (
                                <span className="text-[7px] bg-purple-900/30 text-purple-400 border border-purple-900 px-1.5 py-0.5 rounded uppercase font-black tracking-widest">
                                  Pro
                                </span>
                              )}
                              {fan.isMostHypeTop5 && (
                                <span className="text-[7px] bg-[#fe9a00] text-black px-2 py-0.5 rounded-full uppercase font-black tracking-widest flex items-center gap-1 shadow-[0_0_10px_rgba(254,154,0,0.5)]">
                                  <Flame className="w-2.5 h-2.5 fill-black" /> Super Fan
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <span className="text-[9px] font-bold uppercase tracking-widest text-[#fe9a00] flex items-center gap-1">
                                <Activity className="w-3 h-3 text-[#fe9a00]" />
                                {(fan.score || 0).toLocaleString()} Monthly Pts
                              </span>
                              <span className="text-zinc-600 text-[9px]">•</span>
                              <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                                All-Time: {(fan.lifetimeScore || 0).toLocaleString()} Pts
                              </span>
                            </div>
                          </div>
                          <div className="hidden sm:flex flex-col items-end pl-4 border-l border-zinc-800">
                            <span
                              className={`text-[10px] font-black uppercase tracking-widest ${
                                fan.isMostHypeTop5 ? 'text-[#fe9a00]' : 'text-zinc-500'
                              }`}
                            >
                              {fan.isMostHypeTop5 ? 'Top 5 Prize Zone' : fan.class}
                            </span>
                          </div>
                        </div>
                      </React.Fragment>
                    ))
                  ) : (
                    <div className="text-center py-12 border border-zinc-800 rounded-xl bg-black/40 pointer-events-none">
                      <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">
                        No supporters found yet this month. Start supporting to rank up!
                      </p>
                    </div>
                  )}
                </div>

                {currentUser && userRank && (
                  <div
                    onClick={() => onNavigate?.({ action: 'profile' })}
                    title="Open My Profile & Hype Haven"
                    className="mt-8 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#fe9a00]/10 border border-[#fe9a00]/30 hover:border-[#fe9a00] rounded-xl p-4 sm:p-6 backdrop-blur-md cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <DecoratedAvatar
                        avatarUrl={currentUser.avatar_url}
                        frameId={currentUser.frame_id}
                        size="w-14 h-14"
                        iconSize="w-6 h-6"
                      />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                          Your {currentMonthLabel || 'Monthly'} Rank
                        </span>
                        {userRank.isExcludedStaffOrCreator ? (
                          <span className="text-xs sm:text-sm font-black uppercase text-zinc-300 tracking-wider mt-0.5">
                            Creator / Staff Account (Unranked — Fan-Only Leaderboard)
                          </span>
                        ) : (
                          <span className="text-xl font-black italic uppercase text-white tracking-wider">
                            #{userRank.rank}{' '}
                            <span className="text-xs text-[#fe9a00] ml-2">
                              ({(userRank.score || 0).toLocaleString()} Monthly Pts)
                            </span>
                          </span>
                        )}
                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mt-1">
                          Profile All-Time Fandom Score:{' '}
                          {(userRank.lifetimeScore || 0).toLocaleString()} PTS
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'monthly' && (
              <div className="animate-fade-in space-y-12 pb-12">
                <div className="flex flex-col items-center mt-4">
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white flex items-center gap-2 mb-2 drop-shadow-lg">
                    <Crown className="w-6 h-6 text-yellow-500" /> The Big 3 Series
                  </h2>
                  <p className="text-[10px] text-[#fe9a00] font-black uppercase tracking-widest mb-12">
                    Resets Last Saturday of the Month
                  </p>

                  {big3.length === 3 ? (
                    <div className="flex items-end justify-center gap-4 sm:gap-8 w-full px-2 mt-8">
                      <button
                        type="button"
                        className="flex flex-col items-center w-[30%] opacity-90 hover:opacity-100 transition-all hover:-translate-y-2 group cursor-pointer bg-transparent border-none p-0 focus:outline-none"
                        onClick={e => handleRouteToSeries(e, big3[1])}
                      >
                        <div className="pointer-events-none flex flex-col items-center w-full">
                          <div className="text-[10px] sm:text-xs font-black text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-1">
                            <Star className="w-4 h-4 text-zinc-400" /> #2
                          </div>
                          <div className="relative rounded-full overflow-hidden bg-[#f4f4f5] w-24 h-24 sm:w-32 sm:h-32 border-[4px] border-zinc-400 shadow-[0_10px_30px_rgba(161,161,170,0.4)] transform -rotate-6 transition-transform group-hover:rotate-0">
                            <img
                              src={
                                big3[1].sticker_url ||
                                big3[1].character_url ||
                                big3[1].cover_url
                              }
                              className="w-full h-full object-cover object-top"
                              alt="Rank 2"
                            />
                          </div>
                          <span className="mt-4 text-[9px] sm:text-[11px] font-black text-white uppercase tracking-wider text-center line-clamp-2">
                            {big3[1].title}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        className="flex flex-col items-center w-[35%] z-30 hover:-translate-y-4 transition-all group pb-8 cursor-pointer relative bg-transparent border-none p-0 focus:outline-none"
                        onClick={e => handleRouteToSeries(e, big3[0])}
                      >
                        <div className="pointer-events-none flex flex-col items-center w-full">
                          <div className="text-xs sm:text-sm font-black text-yellow-500 uppercase tracking-widest mb-3 flex items-center gap-1 animate-pulse">
                            <Crown className="w-4 h-4 text-yellow-500" /> #1
                          </div>
                          <div className="relative rounded-full overflow-hidden bg-[#f4f4f5] w-32 h-32 sm:w-44 sm:h-44 border-[6px] border-yellow-500 shadow-[0_15px_40px_rgba(234,179,8,0.6)] transform transition-transform group-hover:scale-105">
                            <img
                              src={
                                big3[0].sticker_url ||
                                big3[0].character_url ||
                                big3[0].cover_url
                              }
                              className="w-full h-full object-cover object-top"
                              alt="Rank 1"
                            />
                          </div>
                          <span className="mt-5 text-[10px] sm:text-xs font-black text-[#fe9a00] uppercase tracking-wider text-center line-clamp-2 drop-shadow-md">
                            {big3[0].title}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        className="flex flex-col items-center w-[30%] opacity-90 hover:opacity-100 transition-all hover:-translate-y-2 group cursor-pointer bg-transparent border-none p-0 focus:outline-none"
                        onClick={e => handleRouteToSeries(e, big3[2])}
                      >
                        <div className="pointer-events-none flex flex-col items-center w-full">
                          <div className="text-[10px] sm:text-xs font-black text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-1">
                            <Star className="w-4 h-4 text-amber-600" /> #3
                          </div>
                          <div className="relative rounded-full overflow-hidden bg-[#f4f4f5] w-24 h-24 sm:w-32 sm:h-32 border-[4px] border-amber-700 shadow-[0_10px_30px_rgba(180,83,9,0.4)] transform rotate-6 transition-transform group-hover:rotate-0">
                            <img
                              src={
                                big3[2].sticker_url ||
                                big3[2].character_url ||
                                big3[2].cover_url
                              }
                              className="w-full h-full object-cover object-top"
                              alt="Rank 3"
                            />
                          </div>
                          <span className="mt-4 text-[9px] sm:text-[11px] font-black text-white uppercase tracking-wider text-center line-clamp-2">
                            {big3[2].title}
                          </span>
                        </div>
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-12 border border-zinc-800 rounded-xl bg-black/40 w-full max-w-lg pointer-events-none mt-8">
                      <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">
                        Not enough data to calculate The Big 3 yet.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center mt-16 pt-16 border-t border-zinc-800/50">
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white flex items-center gap-2 mb-2 drop-shadow-lg">
                    <PenTool className="w-6 h-6 text-yellow-500" /> The Big 3 Creators
                  </h2>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-12 text-center max-w-sm">
                    Combined Score of Creator Hypes + Monthly Series Hypes
                  </p>

                  {big3Creators.length === 3 ? (
                    <div className="flex items-end justify-center gap-4 sm:gap-8 w-full px-2 mt-8 pointer-events-none">
                      <div className="flex flex-col items-center w-[30%] opacity-90 transition-all group">
                        <div className="text-[10px] sm:text-xs font-black text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-1">
                          <Star className="w-4 h-4 text-zinc-400" /> #2
                        </div>
                        <div className="relative rounded-full overflow-hidden bg-zinc-800 w-24 h-24 sm:w-32 sm:h-32 border-[4px] border-zinc-400 shadow-[0_10px_30px_rgba(161,161,170,0.4)] transform -rotate-6 transition-transform">
                          <img
                            src={
                              big3Creators[1].avatar_url ||
                              'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/creator-avatar.jpg'
                            }
                            className="w-full h-full object-cover object-top"
                            alt="Rank 2"
                          />
                        </div>
                        <span className="mt-4 text-[9px] sm:text-[11px] font-black text-white uppercase tracking-wider text-center line-clamp-2">
                          {big3Creators[1].name}
                        </span>
                      </div>

                      <div className="flex flex-col items-center w-[35%] z-30 transition-all group pb-8 relative">
                        <div className="text-xs sm:text-sm font-black text-yellow-500 uppercase tracking-widest mb-3 flex items-center gap-1 animate-pulse">
                          <Crown className="w-4 h-4 text-yellow-500" /> #1
                        </div>
                        <div className="relative rounded-full overflow-hidden bg-zinc-800 w-32 h-32 sm:w-44 sm:h-44 border-[6px] border-yellow-500 shadow-[0_15px_40px_rgba(234,179,8,0.6)] transform transition-transform">
                          <img
                            src={
                              big3Creators[0].avatar_url ||
                              'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/creator-avatar.jpg'
                            }
                            className="w-full h-full object-cover object-top"
                            alt="Rank 1"
                          />
                        </div>
                        <span className="mt-5 text-[10px] sm:text-xs font-black text-[#fe9a00] uppercase tracking-wider text-center line-clamp-2 drop-shadow-md">
                          {big3Creators[0].name}
                        </span>
                      </div>

                      <div className="flex flex-col items-center w-[30%] opacity-90 transition-all group">
                        <div className="text-[10px] sm:text-xs font-black text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-1">
                          <Star className="w-4 h-4 text-amber-600" /> #3
                        </div>
                        <div className="relative rounded-full overflow-hidden bg-zinc-800 w-24 h-24 sm:w-32 sm:h-32 border-[4px] border-amber-700 shadow-[0_10px_30px_rgba(180,83,9,0.4)] transform rotate-6 transition-transform">
                          <img
                            src={
                              big3Creators[2].avatar_url ||
                              'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/creator-avatar.jpg'
                            }
                            className="w-full h-full object-cover object-top"
                            alt="Rank 3"
                          />
                        </div>
                        <span className="mt-4 text-[9px] sm:text-[11px] font-black text-white uppercase tracking-wider text-center line-clamp-2">
                          {big3Creators[2].name}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 border border-zinc-800 rounded-xl bg-black/40 w-full max-w-lg pointer-events-none mt-8">
                      <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">
                        Not enough data to calculate The Big 3 Creators yet.
                      </p>
                    </div>
                  )}
                </div>

                {/* AUTO-GATED TOP 3 CARD COLLECTORS (HIDDEN UNTIL FANS REACH >= 50% BINDER MASTERY!) */}
                {big3Collectors.length > 0 && (
                  <div className="flex flex-col items-center mt-16 pt-16 border-t border-zinc-800/50 animate-fade-in">
                    <span className="px-3 py-1 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/50 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest mb-2">
                      50%+ Vault Mastery Unlocked
                    </span>
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white flex items-center gap-2 mb-2 drop-shadow-lg text-center">
                      <Sparkles className="w-6 h-6 text-yellow-400" /> The Big 3 Collectors
                    </h2>
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-10 text-center max-w-md">
                      Top Hype Haven Binder Collectors ({collectorTotalSlots}-Slot Vault • Ranked by Unique Cards &amp; Ultra Rares)
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full max-w-3xl px-2">
                      {big3Collectors.map((col: any, idx: number) => {
                        const rankNum = idx + 1;
                        const isFirst = rankNum === 1;
                        const pct = Math.min(100, Math.round(Number(col.completion_pct || 0)));

                        return (
                          <div
                            key={col.user_id}
                            onClick={() => {
                              try {
                                sessionStorage.setItem('am_open_haven_tab', 'cards');
                                sessionStorage.setItem('am_scroll_to_hype_haven', '1');
                              } catch {}
                              onNavigate?.({
                                action: 'public-profile',
                                userId: col.user_id,
                                username: col.username
                              });
                            }}
                            className={`group relative rounded-3xl p-5 flex flex-col items-center text-center justify-between gap-4 border-2 transition-all duration-300 cursor-pointer hover:-translate-y-1.5 ${
                              isFirst
                                ? 'bg-gradient-to-b from-amber-950/60 via-zinc-950 to-black border-yellow-400 shadow-[0_16px_45px_rgba(234,179,8,0.28)]'
                                : rankNum === 2
                                ? 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border-zinc-400/80 hover:border-white shadow-xl'
                                : 'bg-gradient-to-b from-amber-950/25 via-zinc-950 to-black border-amber-700/80 hover:border-[#fe9a00] shadow-xl'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-widest ${
                                  isFirst
                                    ? 'bg-yellow-400 text-black'
                                    : rankNum === 2
                                    ? 'bg-zinc-300 text-black'
                                    : 'bg-amber-600 text-black'
                                }`}
                              >
                                {isFirst ? (
                                  <Crown className="w-3 h-3 fill-black" />
                                ) : (
                                  <Star className="w-3 h-3 fill-black" />
                                )}
                                #{rankNum} Collector
                              </span>

                              {Number(col.ultra_owned || 0) > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-black/80 border border-yellow-400/50 text-yellow-300 text-[8.5px] font-mono font-black uppercase">
                                  {col.ultra_owned} Ultra{Number(col.ultra_owned) === 1 ? '' : 's'}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-col items-center gap-2.5">
                              <DecoratedAvatar
                                avatarUrl={col.avatar_url}
                                frameId={col.frame_id || 'none'}
                                size={isFirst ? 'w-20 h-20' : 'w-16 h-16'}
                                iconSize="w-7 h-7"
                              />
                              <h3 className="text-base font-black italic uppercase tracking-wider text-white group-hover:text-[#fe9a00] transition-colors truncate max-w-[190px]">
                                {col.username}
                              </h3>
                            </div>

                            <div className="w-full bg-black/80 border border-zinc-800 rounded-2xl p-3 space-y-1.5">
                              <div className="flex items-center justify-between text-[9.5px] font-mono font-black uppercase">
                                <span className="text-zinc-400">Binder Mastery</span>
                                <span className="text-[#fe9a00]">
                                  {col.unique_owned}/{col.total_slots} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className="h-full bg-gradient-to-r from-[#fe9a00] via-amber-300 to-yellow-200 transition-all duration-500"
                                />
                              </div>
                            </div>

                            <span className="w-full py-2.5 px-4 rounded-xl bg-[#fe9a00] group-hover:bg-white text-black font-black uppercase tracking-widest text-[9.5px] inline-flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(254,154,0,0.35)] transition-colors">
                              <span>View Hype Haven</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'weekly' && (
              <div className="animate-fade-in max-w-2xl mx-auto">
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">
                    Weekly Polls
                  </h2>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1">
                    Resets Every Saturday at 12:00 AM • Fan Votes Only
                  </p>
                </div>

                <LeaderboardCategory
                  title="Most Hype Chapters"
                  items={topWeeklyChapters}
                  subtitle="Chapter Engagement"
                  type="chapter"
                />
                <LeaderboardCategory
                  title="Most Hype Series"
                  items={topSeries}
                  subtitle="Overall Hypes"
                  type="series"
                />
                <LeaderboardCategory
                  title="Most Hype Characters"
                  items={topCharacters}
                  subtitle="Fan Favorites"
                  type="character"
                />
                <LeaderboardCategory
                  title="Most Hype Creators"
                  items={topCreators}
                  subtitle="Creator Support"
                  type="creator"
                />
              </div>
            )}

            <div className="mt-12 mb-8 border-t border-zinc-800 pt-8">
              <button
                onClick={onBack}
                className="w-full max-w-sm mx-auto py-4 bg-zinc-900 border border-zinc-800 text-white font-black uppercase tracking-widest text-[10px] rounded-xl hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Return to App
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}