import { isStagingEnvironment } from '../stagingFlag';
import { BoosterPackStoreShelf } from '../Components/BoosterPackStoreShelf';
import { BundleVisualShowcase } from '../Components/BundleVisualShowcase';
import { HypeCardSkinVisual } from '../VirtualProfile/CardSkinRolodexSection';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  CreditCard,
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
  Heart,
  Package
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { DEV_CUT_PERCENT, MAX_CREATOR_POOL_PERCENT } from '../referralAttribution';

const doCreatorNamesMatch = (a?: string, b?: string): boolean => {
  const norm = (s?: string) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const extractParts = (raw?: string) => {
    const m = String(raw || '').toLowerCase().match(/^(.+?)\s*\((.+?)\)$/);
    return m ? [norm(raw), norm(m[1]), norm(m[2])] : [norm(raw)];
  };
  const partsA = extractParts(a);
  const partsB = extractParts(b);
  return partsA.some(pa => pa.length >= 3 && partsB.includes(pa));
};

// Capture URL params immediately at module load BEFORE App.tsx router strips window.location.search
const captureInitialUrlParams = () => {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const successId = params.get('store_product_success');
  const plusCosmeticFlag = params.get('plus_cosmetic_upgrade');
  const sessionIdParam = params.get('session_id');
  const itemTarget = params.get('item');

  if (successId) {
    sessionStorage.setItem('am_pending_store_product_success', successId);
    if (plusCosmeticFlag === '1') {
      sessionStorage.setItem('am_pending_plus_cosmetic_upgrade', '1');
    }
    if (sessionIdParam) {
      sessionStorage.setItem('am_pending_store_session_id', sessionIdParam);
    }
  }
  if (itemTarget) {
    if (/^pack_/i.test(itemTarget)) {
      sessionStorage.setItem('am_pending_pack_inspect', itemTarget);
    } else {
      sessionStorage.setItem('am_pending_store_item_inspect', itemTarget);
    }
  }
};
captureInitialUrlParams();

const fullHypeIconUrl =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const hypeIconMaskStyle: React.CSSProperties = {
  WebkitMaskImage: `url('${fullHypeIconUrl}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${fullHypeIconUrl}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

export const DEFAULT_LOADOUT_SKIN_NAMES = new Set([
  'carbon black',
  'karbon black',
  'saturday white',
  'saturday karbon black',
  'saturday carbon black'
]);

export const isDefaultBuiltInSkin = (skin: any): boolean => {
  if (!skin) return false;
  if (skin.is_default_skin === true) return true;
  const cleanName = String(skin.name || '').trim().toLowerCase();
  return DEFAULT_LOADOUT_SKIN_NAMES.has(cleanName);
};

export const isFreeStoreSkin = (skin: any): boolean => {
  if (!skin) return false;
  return Number(skin.price_cents ?? 99) === 0;
};

export const formatOfferCountdown = (endIso?: string | null, nowMs = Date.now()): string | null => {
  if (!endIso) return null;
  const endMs = new Date(endIso).getTime();
  if (isNaN(endMs)) return null;
  const diff = endMs - nowMs;
  if (diff <= 0) return null;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return days + 'd ' + pad(hours) + 'h ' + pad(mins) + 'm ' + pad(secs) + 's';
  return pad(hours) + 'h : ' + pad(mins) + 'm : ' + pad(secs) + 's';
};

export const isItemWithinSchedule = (item: any, nowMs = Date.now()): boolean => {
  if (!item || !item.is_active) return false;
  if (item.product_type === 'avatar_pack' || item.product_type === 'single_avatar') return false;
  if (item.available_from) {
    const startMs = new Date(item.available_from).getTime();
    if (!isNaN(startMs) && nowMs < startMs) return false;
  }
  if (item.available_until) {
    const endMs = new Date(item.available_until).getTime();
    if (!isNaN(endMs) && nowMs >= endMs) {
      if (item.expiry_action === 'revert_price') return true;
      return false;
    }
  }
  return true;
};

export const isPackWithinSchedule = (pk: any, nowMs = Date.now()): boolean => {
  if (!pk || pk.is_active === false || !pk.in_store) return false;
  if (pk.available_from) {
    const startMs = new Date(pk.available_from).getTime();
    if (!isNaN(startMs) && nowMs < startMs) return false;
  }
  if (pk.available_until) {
    const endMs = new Date(pk.available_until).getTime();
    if (!isNaN(endMs) && nowMs >= endMs && pk.expiry_action === 'send_to_draft') {
      return false;
    }
  }
  return true;
};

export const resolveEffectiveStoreProduct = (rawProd: any, nowMs = Date.now()): any => {
  if (!rawProd) return rawProd;
  const endMs = rawProd.available_until ? new Date(rawProd.available_until).getTime() : null;
  const hasEnded = Boolean(endMs && !isNaN(endMs) && nowMs >= endMs);
  if (!hasEnded || rawProd.expiry_action !== 'revert_price') {
    return { ...rawProd, hasActiveCountdown: Boolean(endMs && !isNaN(endMs) && nowMs < endMs) };
  }
  const regPrice = Number(rawProd.normal_price_dollars || rawProd.listed_price_dollars || 0);
  const safePrice = Math.max(0.01, regPrice);
  const maxPoolDollars = Number(((safePrice * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
  const existingSplits: any[] = Array.isArray(rawProd.creator_splits) ? rawProd.creator_splits : [];
  const postMode = rawProd.post_expiry_pool_mode;
  const hasCustomPostPool =
    (postMode === 'flat' || postMode === 'percent') &&
    rawProd.post_expiry_pool_value !== null &&
    rawProd.post_expiry_pool_value !== undefined;
  let nextSplits = existingSplits.map(s => ({ ...s }));
  let nextBountyDollars = Number(rawProd.commission_bounty_dollars || 0);
  let nextCommPct = Number(rawProd.commission_percent || rawProd.commission_percentage || 0);
  if (hasCustomPostPool) {
    const rawPoolVal = Math.max(0, Number(rawProd.post_expiry_pool_value || 0));
    const targetPoolDollars =
      postMode === 'percent'
        ? Math.min(
            maxPoolDollars,
            Number(((safePrice * Math.min(MAX_CREATOR_POOL_PERCENT, rawPoolVal)) / 100).toFixed(2))
          )
        : Math.min(maxPoolDollars, rawPoolVal);
    nextBountyDollars = targetPoolDollars;
    nextCommPct = Number(((targetPoolDollars / safePrice) * 100).toFixed(2));
    if (nextSplits.length > 0) {
      const oldSum = nextSplits.reduce((s, r) => s + Math.max(0, Number(r.dollars || 0)), 0);
      nextSplits = nextSplits.map((r, idx) => {
        const shareRatio =
          oldSum > 0 ? Math.max(0, Number(r.dollars || 0)) / oldSum : 1 / nextSplits.length;
        const d =
          idx === 0 && nextSplits.length === 1
            ? targetPoolDollars
            : Number((targetPoolDollars * shareRatio).toFixed(2));
        return { ...r, dollars: d, percent: Number(((d / safePrice) * 100).toFixed(2)) };
      });
    }
  } else if (rawProd.commission_mode === 'percent' && nextSplits.length > 0) {
    nextSplits = nextSplits.map(r => {
      const pct = Math.max(0, Number(r.percent || 0));
      return { ...r, percent: pct, dollars: Number(((safePrice * pct) / 100).toFixed(2)) };
    });
    nextBountyDollars = Math.min(
      maxPoolDollars,
      Number(nextSplits.reduce((s, r) => s + r.dollars, 0).toFixed(2))
    );
    nextCommPct = Number(((nextBountyDollars / safePrice) * 100).toFixed(2));
  }
  return {
    ...rawProd,
    listed_price_dollars: regPrice,
    monthly_plus_price_dollars: rawProd.monthly_plus_price_dollars,
    plus_price_dollars: rawProd.plus_price_dollars,
    normal_price_dollars: null,
    available_until: null,
    hasActiveCountdown: false,
    wasRevertedFromSale: true,
    commission_mode: hasCustomPostPool ? postMode : rawProd.commission_mode,
    commission_bounty_dollars: nextBountyDollars,
    commission_percent: nextCommPct,
    commission_percentage: nextCommPct,
    creator_splits: nextSplits
  };
};

export type ViewerBillingTier = 'free' | 'month' | 'year';

export const resolveViewerBillingTier = (prof?: any): ViewerBillingTier => {
  if (!prof || !prof.is_premium) return 'free';
  const rawInterval = String(prof.billing_interval || '').trim().toLowerCase();
  if (rawInterval === 'year' || rawInterval === 'annual' || rawInterval === 'yearly') {
    return 'year';
  }
  if (rawInterval === 'month' || rawInterval === 'monthly') {
    return 'month';
  }
  const rawPlan = String(prof.subscription_plan || prof.referred_plan || '')
    .trim()
    .toLowerCase();
  if (
    rawPlan === 'annual' ||
    rawPlan === 'yearly' ||
    rawPlan === 'starter_bundle' ||
    rawPlan === 'starter'
  ) {
    return 'year';
  }
  if (prof.premium_until) {
    const endMs = new Date(prof.premium_until).getTime();
    if (!isNaN(endMs) && endMs - Date.now() > 45 * 24 * 60 * 60 * 1000) {
      return 'year';
    }
  }
  return 'month';
};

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
} => {
  const visitorPrice = Math.max(0, Number(prod?.listed_price_dollars || 0));
  const normalPrice = Number(prod?.normal_price_dollars || 0);
  const isBundle = prod?.product_type === 'bundle';
  const isBundleWithSub = isBundle && prod?.include_1yr_sub !== false;

  const normInt = String(billingInterval || '').trim().toLowerCase();
  const viewerTier: ViewerBillingTier = !isPlusSubscriber
    ? 'free'
    : normInt === 'month' || normInt === 'monthly'
    ? 'month'
    : 'year';

  let configuredAnnual: number | null = null;
  if (
    prod?.plus_price_dollars !== null &&
    prod?.plus_price_dollars !== undefined &&
    Number(prod.plus_price_dollars) > 0
  ) {
    configuredAnnual = Number(prod.plus_price_dollars);
  } else if (isBundleWithSub && visitorPrice > 0) {
    configuredAnnual = prod?.is_flagship_bundle || visitorPrice >= 30 ? 14.99 : 9.99;
  } else if (prod?.product_type === 'single_skin' && visitorPrice >= 2.99) {
    configuredAnnual = Math.max(0.99, Number((visitorPrice - 1).toFixed(2)));
  }

  let configuredMonthly: number | null = configuredAnnual;
  if (isBundle) {
    if (
      prod?.monthly_plus_price_dollars !== null &&
      prod?.monthly_plus_price_dollars !== undefined &&
      Number(prod.monthly_plus_price_dollars) > 0
    ) {
      configuredMonthly = Number(prod.monthly_plus_price_dollars);
    } else if (visitorPrice > 0) {
      configuredMonthly = prod?.is_flagship_bundle || visitorPrice >= 30 ? 22.99 : 15.99;
    }
  }

  const activeMemberPrice =
    viewerTier === 'year'
      ? configuredAnnual
      : viewerTier === 'month'
      ? configuredMonthly
      : null;

  const annualSavingsOverMonthly =
    configuredAnnual !== null &&
    configuredMonthly !== null &&
    configuredMonthly > configuredAnnual
      ? Number((configuredMonthly - configuredAnnual).toFixed(2))
      : 0;

  if (
    isPlusSubscriber &&
    activeMemberPrice !== null &&
    activeMemberPrice > 0 &&
    activeMemberPrice < visitorPrice
  ) {
    const strike = Math.max(visitorPrice, normalPrice);
    const pct = strike > 0 ? Math.round(((strike - activeMemberPrice) / strike) * 100) : 0;
    return {
      effectivePrice: activeMemberPrice,
      strikethroughPrice: strike,
      configuredPlusPrice: configuredAnnual,
      configuredMonthlyPlusPrice: configuredMonthly,
      configuredAnnualPlusPrice: configuredAnnual,
      viewerTier,
      isPlusVipDiscountActive: true,
      isPlusCosmeticUpgradeOnly: isBundleWithSub,
      discountPct: pct,
      annualSavingsOverMonthly
    };
  }

  const hasRegDiscount = normalPrice > visitorPrice && normalPrice > 0;
  const regPct = hasRegDiscount
    ? Math.round(((normalPrice - visitorPrice) / normalPrice) * 100)
    : 0;

  return {
    effectivePrice: visitorPrice,
    strikethroughPrice: hasRegDiscount ? normalPrice : null,
    configuredPlusPrice:
      configuredAnnual !== null && configuredAnnual < visitorPrice ? configuredAnnual : null,
    configuredMonthlyPlusPrice:
      configuredMonthly !== null && configuredMonthly < visitorPrice ? configuredMonthly : null,
    configuredAnnualPlusPrice:
      configuredAnnual !== null && configuredAnnual < visitorPrice ? configuredAnnual : null,
    viewerTier: 'free',
    isPlusVipDiscountActive: false,
    isPlusCosmeticUpgradeOnly: false,
    discountPct: regPct,
    annualSavingsOverMonthly
  };
};

type StoreFilterCategory = 'all' | 'bundles' | 'boosters' | 'skins' | 'free';

const normalizeStoreCategory = (raw?: string | null): StoreFilterCategory => {
  if (raw === 'avatars') return 'bundles';
  if (
    raw === 'all' ||
    raw === 'bundles' ||
    raw === 'boosters' ||
    raw === 'skins' ||
    raw === 'free'
  ) {
    return raw;
  }
  return 'all';
};

interface InAppStoreSectionProps {
  onLoginClick?: () => void;
  onNavigate?: (dest: any) => void;
}

const INITIAL_GRID_LIMIT = 6;

export const InAppStoreSection: React.FC<InAppStoreSectionProps> = ({
  onLoginClick,
  onNavigate
}) => {
  const { seriesList = [], cardSkins = [], vaultAvatars = [] } = useSeriesData();
  const [storeProducts, setStoreProducts] = useState<any[]>([]);
  const [liveBoosterPacks, setLiveBoosterPacks] = useState<any[]>([]);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>([]);
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>([]);
  const [claimedStarterEditions, setClaimedStarterEditions] = useState<string[]>([]);
  const [purchasedProductIds, setPurchasedProductIds] = useState<string[]>([]);
  const [equippedSkinUrl, setEquippedSkinUrl] = useState<string>('');
  const [masterSignatures, setMasterSignatures] = useState<Record<string, string>>({});
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const [storeToast, setStoreToast] = useState<string | null>(null);

  const [alreadyOwnedProduct, setAlreadyOwnedProduct] = useState<any | null>(null);

  const isPlusSubscriber = Boolean(currentUser?.is_premium);
  const viewerBillingTier = useMemo(() => resolveViewerBillingTier(currentUser), [currentUser]);

  const [activeCategory, setActiveCategory] = useState<StoreFilterCategory>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const itemParam =
        params.get('item') || sessionStorage.getItem('am_pending_pack_inspect') || '';
      if (/^pack_/i.test(itemParam)) {
        return 'all';
      }
      const requestedCat = sessionStorage.getItem('am_open_store_category');
      if (requestedCat) {
        sessionStorage.removeItem('am_open_store_category');
        return normalizeStoreCategory(requestedCat);
      }
    }
    return 'all';
  });

  useEffect(() => {
    const requestedCat = sessionStorage.getItem('am_open_store_category');
    if (requestedCat) {
      sessionStorage.removeItem('am_open_store_category');
      setActiveCategory(normalizeStoreCategory(requestedCat));
      setShowAllGridItems(false);
    }
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [showAllGridItems, setShowAllGridItems] = useState(false);
  const [activeBundleIdx, setActiveBundleIdx] = useState(0);
  const [inspectedProduct, setInspectedProduct] = useState<any | null>(null);

  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());
  const syncedExpiredIdsRef = useRef<Set<string>>(new Set());
  const bundleCarouselRef = useRef<HTMLDivElement | null>(null);
  const processedSuccessRef = useRef<string | null>(null);
  const checkedLoyaltyRef = useRef<string | null>(null);

  useEffect(() => {
    const hasTimedItem =
      storeProducts.some(p => Boolean(p?.is_active && p?.available_until)) ||
      liveBoosterPacks.some(pk => Boolean(pk?.in_store && pk?.available_until));
    if (!hasTimedItem) return;
    const timer = window.setInterval(() => setLiveNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [storeProducts, liveBoosterPacks]);

  useEffect(() => {
    storeProducts.forEach(rawProd => {
      if (!rawProd?.is_active || !rawProd?.available_until) return;
      const endMs = new Date(rawProd.available_until).getTime();
      if (isNaN(endMs) || liveNowMs < endMs) return;
      const pid = String(rawProd.id);
      if (syncedExpiredIdsRef.current.has(pid)) return;
      syncedExpiredIdsRef.current.add(pid);
      if (rawProd.expiry_action === 'revert_price') {
        const reverted = resolveEffectiveStoreProduct(rawProd, liveNowMs);
        supabase
          .from('in_app_store_products')
          .update({
            listed_price_dollars: reverted.listed_price_dollars,
            normal_price_dollars: null,
            available_until: null,
            commission_mode: reverted.commission_mode,
            commission_bounty_dollars: reverted.commission_bounty_dollars,
            commission_percent: reverted.commission_percent,
            commission_percentage: reverted.commission_percentage,
            creator_splits: reverted.creator_splits
          })
          .eq('id', rawProd.id)
          .then(() => {});
        if (rawProd.product_type === 'bundle') {
          supabase
            .from('themed_annual_bundles')
            .update({
              price_dollars: reverted.listed_price_dollars,
              original_price_dollars: reverted.listed_price_dollars,
              available_until: null
            })
            .eq('title', rawProd.title)
            .then(() => {});
        }
      } else {
        supabase
          .from('in_app_store_products')
          .update({ is_active: false })
          .eq('id', rawProd.id)
          .then(() => {});
        if (rawProd.product_type === 'bundle') {
          supabase
            .from('themed_annual_bundles')
            .update({ is_active: false })
            .eq('title', rawProd.title)
            .then(() => {});
        }
      }
    });
  }, [storeProducts, liveNowMs]);

  useEffect(() => {
    captureInitialUrlParams();
  }, []);

  useEffect(() => {
    if (!inspectedProduct && !alreadyOwnedProduct) return;
    window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
    return () => {
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
    };
  }, [inspectedProduct, alreadyOwnedProduct]);

  const navigateToUserProfile = useCallback(() => {
    setAlreadyOwnedProduct(null);
    setInspectedProduct(null);
    if (onNavigate) {
      onNavigate({ action: 'profile' });
      return;
    }
    window.location.href = `${window.location.origin}/?view=profile`;
  }, [onNavigate]);

  const fetchStoreData = useCallback(async () => {
    const [
      { data: prodRows },
      { data: packRows },
      { data: sigRows },
      { data: creatorRows },
      {
        data: { user }
      }
    ] = await Promise.all([
      supabase
        .from('in_app_store_products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('trading_card_packs')
        .select('*')
        .eq('is_active', true)
        .eq('in_store', true)
        .order('created_at', { ascending: false }),
      supabase.from('creator_signatures').select('creator_name, signature_url'),
      supabase.from('series_creators').select('name, avatar_url'),
      supabase.auth.getUser()
    ]);

    if (creatorRows) {
      setCreatorProfiles(creatorRows);
    }

    if (packRows) {
      setLiveBoosterPacks(packRows);
    }

    if (prodRows) {
      setStoreProducts(prodRows);
      const params = new URLSearchParams(window.location.search);
      const targetItem =
        params.get('item') ||
        sessionStorage.getItem('am_target_store_item') ||
        sessionStorage.getItem('am_pending_store_item_inspect');

      if (targetItem) {
        if (/^pack_/i.test(targetItem)) {
          sessionStorage.setItem('am_pending_pack_inspect', targetItem);
          sessionStorage.removeItem('am_target_store_item');
          sessionStorage.removeItem('am_pending_store_item_inspect');
          setActiveCategory(prev =>
            prev === 'all' || prev === 'boosters' ? prev : 'boosters'
          );
        } else {
          const matchedPackBySlug = (packRows || []).find(
            (pk: any) =>
              (pk.slug && String(pk.slug).toLowerCase() === targetItem.toLowerCase()) ||
              String(pk.id).toLowerCase() === targetItem.toLowerCase()
          );
          sessionStorage.removeItem('am_target_store_item');
          sessionStorage.removeItem('am_pending_store_item_inspect');

          if (matchedPackBySlug) {
            sessionStorage.setItem('am_pending_pack_inspect', `pack_${matchedPackBySlug.id}`);
            setActiveCategory(prev =>
              prev === 'all' || prev === 'boosters' ? prev : 'boosters'
            );
          } else {
            const matched = prodRows.find(
              (p: any) => p.slug === targetItem || String(p.id) === targetItem
            );
            if (matched && isItemWithinSchedule(matched)) {
              setInspectedProduct(matched);
            } else if (matched) {
              setStoreToast(`⏰ "${matched.title}" is no longer available.`);
            }
          }
        }
      }
    }

    if (sigRows) {
      const map: Record<string, string> = {};
      sigRows.forEach((r: any) => {
        if (r.creator_name && r.signature_url) {
          map[r.creator_name.trim()] = r.signature_url;
        }
      });
      setMasterSignatures(map);
    }

    if (user) {
      const [{ data: prof }, { data: ledgerRows }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('store_payout_ledger')
          .select('product_id')
          .eq('user_id', user.id)
      ]);

      if (ledgerRows) {
        setPurchasedProductIds(
          Array.from(
            new Set(ledgerRows.map((r: any) => String(r.product_id || '')).filter(Boolean))
          )
        );
      }

      if (prof) {
        setCurrentUser(prof);
        const currentEquipped = prof.card_skin || '';
        setEquippedSkinUrl(currentEquipped);

        const dbSkins: string[] = Array.isArray(prof.unlocked_skins)
          ? prof.unlocked_skins.map(String)
          : [];
        let localSkins: string[] = [];
        try {
          localSkins = JSON.parse(
            localStorage.getItem(`am_unlocked_skins_${user.id}`) || '[]'
          ).map(String);
        } catch {
          // ignore
        }
        setUnlockedSkins(
          Array.from(new Set([...dbSkins, ...localSkins, currentEquipped].filter(Boolean)))
        );

        const dbAvs: string[] = Array.isArray(prof.unlocked_avatars)
          ? prof.unlocked_avatars.map(String)
          : [];
        setUnlockedAvatars(dbAvs);

        const dbEditions: string[] = Array.isArray(prof.claimed_starter_editions)
          ? prof.claimed_starter_editions.map((x: any) => String(x || '').trim().toLowerCase()).filter(Boolean)
          : [];
        setClaimedStarterEditions(dbEditions);

        // Background check for 3-Month / 6-Month / 7-Day Pre-Renewal Loyalty Hype Box Drops
        if (prof.is_premium && checkedLoyaltyRef.current !== user.id) {
          checkedLoyaltyRef.current = user.id;
          supabase
            .rpc('check_and_grant_subscription_loyalty_drops')
            .then(
              ({ data }) => {
                if (Array.isArray(data?.dropped) && data.dropped.length > 0) {
                  window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
                }
              },
              () => {}
            );
        }
      }
    }
  }, []);

  useEffect(() => {
    fetchStoreData();
    window.addEventListener('profileUpdated', fetchStoreData);
    window.addEventListener('vaultUpdated', fetchStoreData);
    window.addEventListener('storeCatalogUpdated', fetchStoreData);
    window.addEventListener('tradingCardPacksUpdated', fetchStoreData);
    return () => {
      window.removeEventListener('profileUpdated', fetchStoreData);
      window.removeEventListener('vaultUpdated', fetchStoreData);
      window.removeEventListener('storeCatalogUpdated', fetchStoreData);
      window.removeEventListener('tradingCardPacksUpdated', fetchStoreData);
    };
  }, [fetchStoreData]);

  const isProductOwnedByUser = useCallback(
    (prod: any): boolean => {
      if (!prod || !currentUser) return false;

      if (purchasedProductIds.includes(String(prod.id))) return true;

      if (prod.is_starter_bundle) {
        const edKey = String(prod.starter_edition_key || 'starter_v1').trim().toLowerCase();
        if (claimedStarterEditions.includes(edKey)) return true;
      }

      const skinIds: string[] = Array.isArray(prod.card_skin_ids)
        ? prod.card_skin_ids.filter(Boolean).map(String)
        : [];
      const prodSkins = skinIds
        .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
        .filter(Boolean);
      const avatars: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean).map(String)
        : [];

      const hasAllSkins =
        skinIds.length > 0 &&
        skinIds.every((id, idx) => {
          const skinObj = prodSkins[idx];
          return (
            unlockedSkins.includes(String(id)) ||
            (skinObj?.image_url && unlockedSkins.includes(String(skinObj.image_url))) ||
            (skinObj?.image_url && equippedSkinUrl === skinObj.image_url)
          );
        });

      const hasAllAvatars =
        avatars.length > 0 && avatars.every(url => unlockedAvatars.includes(String(url)));

      if (prod.product_type === 'bundle') {
        if (skinIds.length > 0 && avatars.length > 0) return hasAllSkins && hasAllAvatars;
        if (skinIds.length > 0) return hasAllSkins;
        if (avatars.length > 0) return hasAllAvatars;
      }

      if (skinIds.length > 0 && hasAllSkins) return true;
      if (avatars.length > 0 && hasAllAvatars) return true;

      return false;
    },
    [
      currentUser,
      purchasedProductIds,
      claimedStarterEditions,
      cardSkins,
      unlockedSkins,
      unlockedAvatars,
      equippedSkinUrl
    ]
  );
  // Grant unlocked items & ensure store_payout_ledger row exists (syncs cleanly with stripe-webhook!)
  const grantStoreProductToUser = useCallback(
    async (
      prod: any,
      userId: string,
      prof: any,
      recordLedger = true,
      isPlusCosmeticUpgrade = false,
      stripeSessionId?: string | null
    ) => {
      const { data: existingPurchase } = await supabase
        .from('store_payout_ledger')
        .select('id')
        .eq('user_id', userId)
        .eq('product_id', String(prod.id))
        .limit(1)
        .maybeSingle();

      const skinIds: string[] = Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : [];
      const resolvedSkins = skinIds
        .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
        .filter(Boolean);
      const skinUrls = resolvedSkins.map((s: any) => s.image_url).filter(Boolean);

      const existingSkins: string[] = Array.isArray(prof.unlocked_skins)
        ? prof.unlocked_skins.map(String)
        : [];
      const nextSkins = Array.from(
        new Set([...existingSkins, ...skinIds.map(String), ...skinUrls].filter(Boolean))
      );

      const existingAvatars: string[] = Array.isArray(prof.unlocked_avatars)
        ? prof.unlocked_avatars.map(String)
        : [];
      const prodAvatars: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      const nextAvatars = Array.from(new Set([...existingAvatars, ...prodAvatars]));

      const existingAutographs: string[] = Array.isArray(prof.unlocked_autographs)
        ? prof.unlocked_autographs.map(String)
        : [];
      const explicitAutographs: string[] = Array.isArray(prod.autograph_creators)
        ? prod.autograph_creators.filter(Boolean)
        : [];
      const stampedAutographs: string[] = resolvedSkins.flatMap((s: any) =>
        Array.isArray(s?.signature_stamps)
          ? s.signature_stamps
              .map((st: any) => String(st?.creator_name || '').trim())
              .filter(Boolean)
          : []
      );
      const fallbackBundleAutographs: string[] =
        explicitAutographs.length === 0 &&
        stampedAutographs.length === 0 &&
        prod.product_type === 'bundle'
          ? (Array.isArray(prod.commission_creators) ? prod.commission_creators : []).filter(
              (cName: string) =>
                Object.keys(masterSignatures).some(sigName => doCreatorNamesMatch(cName, sigName))
            )
          : [];
      const prodAutographs = Array.from(
        new Set(
          [...explicitAutographs, ...stampedAutographs, ...fallbackBundleAutographs].filter(Boolean)
        )
      );
      const canonicalAutographs = prodAutographs.flatMap(cName => {
        const matchedMaster = Object.keys(masterSignatures).find(k =>
          doCreatorNamesMatch(cName, k)
        );
        return matchedMaster ? [cName, matchedMaster] : [cName];
      });
      const nextAutographs = Array.from(new Set([...existingAutographs, ...canonicalAutographs]));

      if (canonicalAutographs.length > 0) {
        const { data: existingLogs } = await supabase
          .from('bingo_signatures_log')
          .select('creator_name')
          .eq('user_id', userId);

        for (const cName of Array.from(new Set(canonicalAutographs))) {
          const alreadyLogged = (existingLogs || []).some((row: any) =>
            doCreatorNamesMatch(row.creator_name, cName)
          );
          if (!alreadyLogged) {
            await supabase.from('bingo_signatures_log').insert([
              {
                user_id: userId,
                creator_name: cName,
                event_name: prod.title || 'Annual Collector Bundle',
                signature_type: 'Standard'
              }
            ]);
          }
        }
      }

      try {
        if (canonicalAutographs.length > 0) {
          const savedHunts = JSON.parse(localStorage.getItem('am_bingo_hunts') || '[]');
          localStorage.setItem(
            'am_bingo_hunts',
            JSON.stringify(Array.from(new Set([...savedHunts, ...canonicalAutographs])))
          );
        }
        localStorage.setItem(`am_unlocked_skins_${userId}`, JSON.stringify(nextSkins));
      } catch {
        // ignore
      }

      const bonusVaulted = Number(prod.bonus_vaulted_hypes || 0);
      const currentVaulted = Number(prof.vaulted_hypes || 0);
      const nextVaulted = existingPurchase ? currentVaulted : currentVaulted + bonusVaulted;

      const existingStarterEds: string[] = Array.isArray(prof.claimed_starter_editions)
        ? prof.claimed_starter_editions.map((x: any) => String(x || '').trim().toLowerCase()).filter(Boolean)
        : [];
      const editionKey = prod.is_starter_bundle
        ? String(prod.starter_edition_key || 'starter_v1').trim().toLowerCase()
        : '';
      const nextStarterEds = editionKey
        ? Array.from(new Set([...existingStarterEds, editionKey]))
        : existingStarterEds;

      const patch: Record<string, any> = {
        unlocked_skins: nextSkins,
        unlocked_avatars: nextAvatars,
        unlocked_autographs: nextAutographs,
        vaulted_hypes: nextVaulted,
        ...(editionKey ? { claimed_starter_editions: nextStarterEds } : {})
      };

      // Only extend 1-Year PLUS pass when NOT bought as a PLUS VIP Cosmetics-Only Upgrade!
      if (prod.include_1yr_sub && !isPlusCosmeticUpgrade) {
        patch.is_premium = true;
        patch.billing_interval = 'year';
        patch.subscription_plan = prod.is_starter_bundle ? 'starter_bundle' : 'annual';
        if (!prof.subscription_started_at) {
          patch.subscription_started_at = new Date().toISOString();
        }
        if (!existingPurchase) {
          const now = new Date();
          const baseDate =
            prof.premium_until && new Date(prof.premium_until) > now
              ? new Date(prof.premium_until)
              : now;
          patch.premium_until = new Date(
            baseDate.getTime() + 365 * 24 * 60 * 60 * 1000
          ).toISOString();
        }
        const currentActive = Number(prof.hypes_remaining ?? prof.super_hypes_left ?? 3);
        const toppedActive = Math.min(10, Math.max(3, currentActive));
        patch.hypes_remaining = toppedActive;
        patch.super_hypes_left = toppedActive;
      }

      if (skinUrls[0] && !prof.card_skin) {
        patch.card_skin = skinUrls[0];
        setEquippedSkinUrl(skinUrls[0]);
      }
      if (prodAvatars[0] && !prof.avatar_url) {
        patch.avatar_url = prodAvatars[0];
      }

      const { error: updateErr } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', userId);

      if (updateErr) {
        const fallbackPatch: Record<string, any> = {
          unlocked_skins: nextSkins,
          unlocked_avatars: nextAvatars,
          vaulted_hypes: nextVaulted
        };
        if (prod.include_1yr_sub && !isPlusCosmeticUpgrade) {
          fallbackPatch.is_premium = true;
          fallbackPatch.hypes_remaining = patch.hypes_remaining;
          fallbackPatch.super_hypes_left = patch.super_hypes_left;
        }
        if (skinUrls[0] && !prof.card_skin) fallbackPatch.card_skin = skinUrls[0];
        if (prodAvatars[0] && !prof.avatar_url) fallbackPatch.avatar_url = prodAvatars[0];
        await supabase.from('profiles').update(fallbackPatch).eq('id', userId);
      }

      if (!existingPurchase && prod.booster_pack_id) {
        const promoTag = `bundle_pack_${prod.id}_${userId}`;
        const { data: existingPackDrop } = await supabase
          .from('user_hype_box_inbox')
          .select('id')
          .eq('user_id', userId)
          .filter('box_snapshot->>promo_tag', 'eq', promoTag)
          .limit(1)
          .maybeSingle();

        if (!existingPackDrop) {
          await supabase.from('user_hype_box_inbox').insert([
            {
              user_id: userId,
              title: `🎁 ${prod.title} Booster Pack`,
              sender_message: `Included with your ${prod.title} bundle! Unseal to rip your Booster Pack.`,
              box_skin: 'creator',
              status: 'unopened',
              box_snapshot: {
                title: `🎁 ${prod.title} Booster Pack`,
                box_skin: 'creator',
                fixed_booster_pack_id: prod.booster_pack_id,
                random_rolls_count: 0,
                promo_tag: promoTag
              }
            }
          ]);
          window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
        }
      }

      if (
        typeof window !== 'undefined' &&
        window.location.search.includes('store_product_success')
      ) {
        window.history.replaceState({}, '', '/?view=shop');
      }

      if (editionKey) {
        setClaimedStarterEditions(nextStarterEds);
      }

      if (existingPurchase) {
        setPurchasedProductIds(prev => Array.from(new Set([...prev, String(prod.id)])));
        setUnlockedSkins(nextSkins);
        setUnlockedAvatars(nextAvatars);
        setStoreToast(
          `🎉 Unlocked "${prod.title}"! ${
            bonusVaulted > 0 ? `+${bonusVaulted} Vaulted Hypes & ` : ''
          }Your new items & autographs are ready in your Profile & Series Pages!`
        );
        window.dispatchEvent(new Event('profileUpdated'));
        window.dispatchEvent(new Event('bingoUpdated'));
        return;
      }

      const profTier = resolveViewerBillingTier(prof);
      const viewerPricing = resolveProductViewerPricing(
        prod,
        Boolean(prof?.is_premium) || isPlusCosmeticUpgrade,
        profTier === 'free' && isPlusCosmeticUpgrade ? 'month' : profTier
      );
      const gross = Math.max(0, viewerPricing.effectivePrice);

      if (recordLedger && gross > 0) {
        const stripeFee = Number((gross * 0.029 + 0.3).toFixed(2));
        const maxPoolDollars = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
        const regListed = Math.max(0.01, Number(prod.listed_price_dollars || gross));
        const flatScaleRatio =
          viewerPricing.isPlusVipDiscountActive && gross < regListed
            ? gross / regListed
            : 1;

        const savedSplits: any[] = Array.isArray(prod.creator_splits)
          ? prod.creator_splits
          : [];
        const commCreators: string[] =
          savedSplits.length > 0
            ? savedSplits.map(s => s.creator_name).filter(Boolean)
            : Array.isArray(prod.commission_creators)
            ? prod.commission_creators.filter(Boolean)
            : [];

        const rawBounty =
          prod.commission_mode === 'percent'
            ? (gross * Number(prod.commission_percent || prod.commission_percentage || 0)) / 100
            : Number(prod.commission_bounty_dollars ?? 0) * flatScaleRatio;

        const creatorBounty = Math.min(
          maxPoolDollars,
          commCreators.length > 0 ? Number(rawBounty.toFixed(2)) : 0
        );
        const devAllocation = Number(((gross * DEV_CUT_PERCENT) / 100).toFixed(2));
        const netSatAm = Math.max(
          0,
          Number((gross - stripeFee - creatorBounty - devAllocation).toFixed(2))
        );

        await supabase.from('store_payout_ledger').insert([
          {
            ...(stripeSessionId ? { stripe_session_id: stripeSessionId } : {}),
            user_id: userId,
            user_email: prof.email || null,
            product_id: String(prod.id),
            product_title: viewerPricing.isPlusCosmeticUpgradeOnly
              ? `${prod.title} (PLUS VIP Cosmetics Upgrade)`
              : prod.title,
            product_type: prod.product_type || 'bundle',
            commission_mode: prod.commission_mode || 'flat',
            gross_amount_dollars: gross,
            stripe_fee_dollars: stripeFee,
            creator_bounty_dollars: creatorBounty,
            creator_names: commCreators,
            creator_splits: savedSplits,
            dev_allocation_dollars: devAllocation,
            net_saturday_am_dollars: netSatAm,
            status: 'completed'
          }
        ]);
      }

      setPurchasedProductIds(prev => Array.from(new Set([...prev, String(prod.id)])));
      setUnlockedSkins(nextSkins);
      setUnlockedAvatars(nextAvatars);
      setStoreToast(
        `🎉 Unlocked "${prod.title}"! ${
          bonusVaulted > 0 ? `+${bonusVaulted} Vaulted Hypes & ` : ''
        }Your new items are ready in your Profile Loadout!`
      );
      window.dispatchEvent(new Event('profileUpdated'));
      window.dispatchEvent(new Event('bingoUpdated'));
    },
    [cardSkins, masterSignatures]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const successProdId =
      params.get('store_product_success') ||
      sessionStorage.getItem('am_pending_store_product_success');
    const isPlusCosmeticParam =
      params.get('plus_cosmetic_upgrade') === '1' ||
      sessionStorage.getItem('am_pending_plus_cosmetic_upgrade') === '1';
    const stripeSessId =
      params.get('session_id') || sessionStorage.getItem('am_pending_store_session_id');

    if (!successProdId || storeProducts.length === 0) return;
    if (processedSuccessRef.current === successProdId) return;

    const matchedProd =
      successProdId === 'latest'
        ? storeProducts.find((p: any) => p.product_type === 'bundle') || storeProducts[0]
        : storeProducts.find(
            (p: any) =>
              String(p.id) === successProdId ||
              String(p.slug) === successProdId ||
              String(p.id).startsWith(successProdId.slice(0, 8))
          );

    if (!matchedProd) return;
    processedSuccessRef.current = successProdId;
    sessionStorage.removeItem('am_pending_store_product_success');
    sessionStorage.removeItem('am_pending_plus_cosmetic_upgrade');
    sessionStorage.removeItem('am_pending_store_session_id');

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (prof) {
        await grantStoreProductToUser(
          matchedProd,
          user.id,
          prof,
          true,
          isPlusCosmeticParam,
          stripeSessId
        );
      }
    });
  }, [storeProducts, grantStoreProductToUser]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return storeProducts
      .filter(p => {
        if (p.product_type === 'avatar_pack' || p.product_type === 'single_avatar') return false;
        if (!p.is_active || !isItemWithinSchedule(p, liveNowMs)) return false;
        if (q) {
          const matchTitle = String(p.title || '').toLowerCase().includes(q);
          const matchDesc = String(p.description || '').toLowerCase().includes(q);
          const matchBadge = String(p.promo_badge || '').toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchBadge) return false;
        }
        return true;
      })
      .map(p => resolveEffectiveStoreProduct(p, liveNowMs));
  }, [storeProducts, searchQuery, liveNowMs]);

  const visibleLivePacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveBoosterPacks.filter(pk => {
      if (!isPackWithinSchedule(pk, liveNowMs)) return false;
      if (q) {
        const matchTitle = String(pk.title || '').toLowerCase().includes(q);
        const matchSet = String(pk.set_name || '').toLowerCase().includes(q);
        const matchDesc = String(pk.description || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSet && !matchDesc) return false;
      }
      return true;
    });
  }, [liveBoosterPacks, searchQuery, liveNowMs]);

  // Sort unowned bundles ahead of owned bundles (and prioritize unowned Starter Bundle first!)
  const bundlesList = useMemo(() => {
    if (activeCategory === 'boosters' || activeCategory === 'skins') return [];
    const list = visibleProducts.filter(p => {
      if (p.product_type !== 'bundle') return false;
      if (activeCategory === 'free' && Number(p.listed_price_dollars || 0) > 0) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const aOwned = isProductOwnedByUser(a) ? 1 : 0;
      const bOwned = isProductOwnedByUser(b) ? 1 : 0;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const aStarter = Boolean(a.is_starter_bundle) ? 1 : 0;
      const bStarter = Boolean(b.is_starter_bundle) ? 1 : 0;
      return bStarter - aStarter;
    });
  }, [visibleProducts, activeCategory, isProductOwnedByUser]);

  const singleItemsList = useMemo(() => {
    if (activeCategory === 'bundles' || activeCategory === 'boosters') return [];
    const list = visibleProducts.filter(p => {
      if (p.product_type === 'bundle') return false;
      if (activeCategory === 'skins' && p.product_type !== 'single_skin') return false;
      if (activeCategory === 'free' && Number(p.listed_price_dollars || 0) > 0) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const aOwned = isProductOwnedByUser(a) ? 1 : 0;
      const bOwned = isProductOwnedByUser(b) ? 1 : 0;
      return aOwned - bOwned;
    });
  }, [visibleProducts, activeCategory, isProductOwnedByUser]);

  const displayedGridItems = useMemo(() => {
    if (showAllGridItems) return singleItemsList;
    return singleItemsList.slice(0, INITIAL_GRID_LIMIT);
  }, [singleItemsList, showAllGridItems]);

  const scrollBundleCarouselTo = (index: number) => {
    if (!bundleCarouselRef.current || bundlesList.length === 0) return;
    const bounded = Math.max(0, Math.min(bundlesList.length - 1, index));
    setActiveBundleIdx(bounded);
    const container = bundleCarouselRef.current;
    const child = container.children[bounded] as HTMLElement | undefined;
    if (child) {
      container.scrollTo({
        left: child.offsetLeft - container.offsetLeft,
        behavior: 'smooth'
      });
    }
  };

  const handleCarouselScroll = () => {
    if (!bundleCarouselRef.current) return;
    const container = bundleCarouselRef.current;
    const idx = Math.round(container.scrollLeft / Math.max(1, container.clientWidth * 0.85));
    setActiveBundleIdx(Math.max(0, Math.min(bundlesList.length - 1, idx)));
  };

  const handleUnlockOrClaimProduct = async (rawClickedProd: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const clickNow = Date.now();
    if (!isItemWithinSchedule(rawClickedProd, clickNow)) {
      setInspectedProduct(null);
      setStoreToast(
        '⏳ "' +
          (rawClickedProd?.title || 'This drop') +
          '" just entered the Saturday AM Vault! Stay tuned for future reruns.'
      );
      fetchStoreData();
      return;
    }
    const prod = resolveEffectiveStoreProduct(rawClickedProd, clickNow);
    const {
      data: { user }
    } = await supabase.auth.getUser();
    const activeUserId = currentUser?.id || user?.id;
    if (!activeUserId) {
      if (onLoginClick) onLoginClick();
      return;
    }

    if (isProductOwnedByUser(prod)) {
      setInspectedProduct(null);
      setAlreadyOwnedProduct(prod);
      return;
    }

    setLoadingActionId(prod.id);
    try {
      const [{ data: existingLedger }, { data: freshProf }] = await Promise.all([
        supabase
          .from('store_payout_ledger')
          .select('id')
          .eq('user_id', activeUserId)
          .eq('product_id', String(prod.id))
          .limit(1)
          .maybeSingle(),
        supabase.from('profiles').select('*').eq('id', activeUserId).maybeSingle()
      ]);

      const dbUnlockedSkins: string[] = Array.isArray(freshProf?.unlocked_skins)
        ? freshProf.unlocked_skins.map(String)
        : [];
      const prodSkinIds: string[] = Array.isArray(prod.card_skin_ids)
        ? prod.card_skin_ids.filter(Boolean).map(String)
        : [];
      const alreadyHasSkinsInDb =
        prodSkinIds.length > 0 && prodSkinIds.every(id => dbUnlockedSkins.includes(id));

      const freshEditions: string[] = Array.isArray(freshProf?.claimed_starter_editions)
        ? freshProf.claimed_starter_editions.map((x: any) => String(x || '').trim().toLowerCase())
        : [];
      const alreadyClaimedStarterEd =
        Boolean(prod.is_starter_bundle) &&
        freshEditions.includes(String(prod.starter_edition_key || 'starter_v1').trim().toLowerCase());

      if (existingLedger || alreadyHasSkinsInDb || alreadyClaimedStarterEd) {
        setPurchasedProductIds(prev => Array.from(new Set([...prev, String(prod.id)])));
        setInspectedProduct(null);
        setAlreadyOwnedProduct(prod);
        return;
      }

      const freshTier = resolveViewerBillingTier(freshProf);
      const viewerPricing = resolveProductViewerPricing(
        prod,
        Boolean(freshProf?.is_premium),
        freshTier
      );
      const effectiveCheckoutPrice = viewerPricing.effectivePrice;

      if (effectiveCheckoutPrice <= 0) {
        if (freshProf) {
          await grantStoreProductToUser(prod, activeUserId, freshProf, false, false, null);
          setInspectedProduct(null);
        }
        return;
      }

      const returnUrl = `${window.location.origin}/?view=shop&store_product_success=${encodeURIComponent(
        prod.id
      )}`;

      const commCreators: string[] = Array.isArray(prod.commission_creators)
        ? prod.commission_creators.filter(Boolean)
        : [];
      const savedSplits: any[] = Array.isArray(prod.creator_splits)
        ? prod.creator_splits
        : [];
      const creatorBountyDollars =
        commCreators.length > 0 ? Number(prod.commission_bounty_dollars ?? 0) : 0;

      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          type: prod.product_type === 'bundle' ? 'themed_bundle' : 'store_item',
          productType: prod.product_type,
          plan:
            prod.include_1yr_sub && !viewerPricing.isPlusCosmeticUpgradeOnly
              ? 'annual'
              : undefined,
          billingCycle:
            prod.include_1yr_sub && !viewerPricing.isPlusCosmeticUpgradeOnly
              ? 'annual'
              : undefined,
          bundleId: prod.id,
          bundleTitle: prod.title,
          amountDollars: effectiveCheckoutPrice,
          amountCents: Math.round(effectiveCheckoutPrice * 100),
          creatorNames: commCreators,
          creatorSplits: savedSplits,
          commissionMode: prod.commission_mode || 'flat',
          commissionPercent: Number(prod.commission_percent || 0),
          splitEvenly: prod.split_evenly !== false,
          creatorBountyDollars,
          userId: activeUserId,
          userEmail: user?.email || currentUser?.email,
          returnUrl
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL returned from Stripe.');
      }
    } catch (err: any) {
      alert('Unable to start checkout: ' + (err.message || 'Please try again.'));
    } finally {
      setLoadingActionId(null);
    }
  };

  const getSignatureUrlForCreator = (creatorName?: string) => {
    if (!creatorName) return '';
    for (const [k, url] of Object.entries(masterSignatures)) {
      if (url && doCreatorNamesMatch(creatorName, k)) return url;
    }
    return '';
  };

  const getSupportedCreatorsForProduct = useCallback(
    (prod: any): { name: string; avatarUrl: string }[] => {
      if (!prod || Number(prod.listed_price_dollars || 0) <= 0) return [];

      let rawNames: string[] = [];
      if (Array.isArray(prod.creator_splits) && prod.creator_splits.length > 0) {
        rawNames = prod.creator_splits
          .filter(
            (s: any) =>
              Number(s?.dollars ?? s?.amount_dollars ?? 0) > 0 ||
              Number(s?.percent ?? 0) > 0
          )
          .map((s: any) => String(s?.creator_name || s?.name || '').trim())
          .filter(Boolean);
      } else if (
        (Number(prod.commission_bounty_dollars || 0) > 0 ||
          Number(prod.commission_percent || prod.commission_percentage || 0) > 0) &&
        Array.isArray(prod.commission_creators)
      ) {
        rawNames = prod.commission_creators
          .map((c: any) => String(c || '').trim())
          .filter(Boolean);
      }

      if (rawNames.length === 0) return [];

      const uniqueNames: string[] = [];
      rawNames.forEach(cName => {
        if (!uniqueNames.some(existing => doCreatorNamesMatch(existing, cName))) {
          uniqueNames.push(cName);
        }
      });

      return uniqueNames.map(cName => {
        const matchedCr = creatorProfiles.find(
          (cr: any) =>
            cr?.avatar_url &&
            cr.avatar_url !== 'null' &&
            doCreatorNamesMatch(cName, cr.name)
        );
        let avatarUrl = matchedCr?.avatar_url || '';

        if (!avatarUrl) {
          for (const s of seriesList) {
            const nestedCr = Array.isArray(s?.creators)
              ? s.creators.find(
                  (nc: any) =>
                    nc?.avatar_url &&
                    nc.avatar_url !== 'null' &&
                    doCreatorNamesMatch(cName, nc.name)
                )
              : null;
            if (nestedCr?.avatar_url) {
              avatarUrl = nestedCr.avatar_url;
              break;
            }
            if (
              s?.creator_avatar &&
              s.creator_avatar !== 'null' &&
              doCreatorNamesMatch(cName, s.creator_name)
            ) {
              avatarUrl = s.creator_avatar;
              break;
            }
          }
        }

        return { name: cName, avatarUrl };
      });
    },
    [creatorProfiles, seriesList]
  );

  const renderCreatorSupportStrip = (prod: any, mode: 'compact' | 'full' = 'compact') => {
    const creators = getSupportedCreatorsForProduct(prod);
    if (creators.length === 0) return null;

    const namesText =
      creators.length === 1
        ? creators[0].name
        : creators.length === 2
        ? `${creators[0].name} & ${creators[1].name}`
        : `${creators.slice(0, -1).map(c => c.name).join(', ')} & ${
            creators[creators.length - 1].name
          }`;

    if (mode === 'full') {
      return (
        <div className="mt-2.5 bg-gradient-to-r from-emerald-950/45 via-zinc-950 to-black border border-emerald-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              {creators.slice(0, 4).map((cr, idx) =>
                cr.avatarUrl ? (
                  <img
                    key={idx}
                    src={cr.avatarUrl}
                    alt={cr.name}
                    className="w-6 h-6 rounded-full object-cover border border-[#fe9a00] bg-zinc-900 shadow"
                  />
                ) : (
                  <div
                    key={idx}
                    className="w-6 h-6 rounded-full border border-[#fe9a00] bg-zinc-900 text-[#fe9a00] text-[9px] font-black flex items-center justify-center uppercase"
                  >
                    {cr.name.charAt(0)}
                  </div>
                )
              )}
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-300 truncate">
              This purchase directly supports{' '}
              <strong className="text-[#fe9a00] font-black">{namesText}</strong>
            </span>
          </div>
          <Heart className="w-3 h-3 text-emerald-400 fill-emerald-400 shrink-0" />
        </div>
      );
    }

    return (
      <div className="px-2.5 py-1.5 bg-gradient-to-r from-emerald-950/40 via-black to-zinc-950 border-t border-zinc-900 flex items-center gap-2">
        <div className="flex -space-x-1.5 shrink-0">
          {creators.slice(0, 3).map((cr, idx) =>
            cr.avatarUrl ? (
              <img
                key={idx}
                src={cr.avatarUrl}
                alt={cr.name}
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover border border-[#fe9a00] bg-zinc-900"
              />
            ) : (
              <div
                key={idx}
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-[#fe9a00] bg-zinc-900 text-[#fe9a00] text-[7px] font-black flex items-center justify-center uppercase"
              >
                {cr.name.charAt(0)}
              </div>
            )
          )}
        </div>
        <span className="text-[8px] sm:text-[9px] font-bold text-zinc-400 leading-tight line-clamp-1">
          Directly supports <strong className="text-[#fe9a00] font-black">{namesText}</strong>
        </span>
      </div>
    );
  };

  const renderOfferCountdownBanner = (
    item: any,
    variant: 'bundle' | 'grid' | 'modal' = 'grid'
  ) => {
    const timeStr = formatOfferCountdown(item?.available_until, liveNowMs);
    if (!timeStr) return null;
    const isFlashSale = item?.expiry_action === 'revert_price';
    if (variant === 'grid') {
      return (
        <div
          className={
            'w-full px-2.5 py-1.5 flex items-center justify-center gap-1.5 text-[8px] sm:text-[9px] font-black uppercase tracking-wider border-t ' +
            (isFlashSale
              ? 'bg-gradient-to-r from-amber-950 via-[#2b1700] to-amber-950 text-[#fe9a00] border-[#fe9a00]/50'
              : 'bg-gradient-to-r from-red-950 via-[#2a070b] to-amber-950 text-amber-200 border-red-500/50')
          }
        >
          <Clock
            className={
              'w-3 h-3 shrink-0 animate-pulse ' +
              (isFlashSale ? 'text-[#fe9a00]' : 'text-red-400')
            }
          />
          <span className="truncate tabular-nums">
            {isFlashSale ? '⚡ SALE ENDS: ' + timeStr : '⏳ LEAVING SHOP: ' + timeStr}
          </span>
        </div>
      );
    }
    if (variant === 'modal') {
      return (
        <div
          className={
            'rounded-2xl p-3.5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-lg ' +
            (isFlashSale
              ? 'bg-gradient-to-r from-amber-950/80 via-black to-amber-950/60 border-[#fe9a00]'
              : 'bg-gradient-to-r from-red-950/85 via-black to-amber-950/70 border-red-500/80')
          }
        >
          <div className="flex items-center gap-2.5">
            <Clock
              className={
                'w-5 h-5 shrink-0 animate-pulse ' +
                (isFlashSale ? 'text-[#fe9a00]' : 'text-red-400')
              }
            />
            <div>
              <div className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white">
                {isFlashSale
                  ? '⚡ Limited-Time Launch Price Active'
                  : '⏳ Limited Banner Drop • Entering the Vault Soon'}
              </div>
              <div className="text-[10px] font-bold text-zinc-300">
                {isFlashSale
                  ? isPlusSubscriber
                    ? 'Your PLUS Member VIP Discount stays active even after the visitor launch sale ends!'
                    : 'Returns to regular price automatically when the countdown hits zero!'
                  : 'Leaves the shop when the timer ends — future reruns are never guaranteed!'}
              </div>
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-black border border-[#fe9a00]/60 text-[#fe9a00] font-black italic text-sm sm:text-base tabular-nums shrink-0 text-center">
            {timeStr}
          </div>
        </div>
      );
    }
    return (
      <div
        className={
          'mb-4 rounded-2xl px-4 py-2.5 border flex flex-wrap items-center justify-between gap-2 shadow-md ' +
          (isFlashSale
            ? 'bg-gradient-to-r from-amber-950/85 via-black to-amber-950/85 border-[#fe9a00]/80'
            : 'bg-gradient-to-r from-red-950/85 via-black to-amber-950/80 border-red-500/70')
        }
      >
        <div className="flex items-center gap-2">
          <Clock
            className={
              'w-4 h-4 shrink-0 animate-pulse ' +
              (isFlashSale ? 'text-[#fe9a00]' : 'text-red-400')
            }
          />
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white">
            {isFlashSale
              ? '⚡ LAUNCH SALE ENDS IN:'
              : '⏳ LEAVING THE SHOP • ENTERING THE VAULT IN:'}
          </span>
        </div>
        <span className="text-xs sm:text-sm font-black italic text-[#fe9a00] tabular-nums">
          {timeStr}
        </span>
      </div>
    );
  };

  const renderStampedCardPreview = (skin: any, compact = false) => (
    <HypeCardSkinVisual
      key={skin.id}
      skin={skin}
      compact={compact}
      badgeText={compact ? undefined : 'HYPE CARD'}
      interactiveTilt={true}
    />
  );

  const totalAllDropsCount = visibleProducts.length + visibleLivePacks.length;
  const showBoosterCategoryTab = visibleLivePacks.length > 0 || isStagingEnvironment();

  if (
    storeProducts.length === 0 &&
    liveBoosterPacks.length === 0 &&
    !isStagingEnvironment()
  ) {
    return null;
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 mb-12 animate-fade-in">
      {storeToast && (
        <div className="bg-emerald-950/90 border-2 border-emerald-500 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
              {storeToast}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={navigateToUserProfile}
              className="px-3.5 py-1.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-widest cursor-pointer"
            >
              View My Loadout
            </button>
            <button
              type="button"
              onClick={() => setStoreToast(null)}
              className="text-[10px] font-black uppercase text-emerald-300 hover:text-white cursor-pointer px-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* PLUS VIP MEMBER ACTIVE BANNER */}
      {isPlusSubscriber && (
        <div className="bg-gradient-to-r from-purple-950/80 via-zinc-950 to-purple-950/60 border border-purple-400/50 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-purple-200">
            <Crown className="w-4 h-4 text-yellow-300 shrink-0" />
            <span>
              {viewerBillingTier === 'year'
                ? 'Annual VIP Member Pricing Active — Up to 60% Off Select Store Items & $1.99 Booster Packs!'
                : 'Monthly PLUS Member Pricing Active — Up to 35% Off Select Store Items & $1.99 Booster Packs!'}
            </span>
          </div>
          {viewerBillingTier === 'month' && (
            <button
              type="button"
              onClick={() => onNavigate && onNavigate({ action: 'sub' })}
              className="text-[9.5px] font-black uppercase tracking-widest text-yellow-300 hover:text-white cursor-pointer"
            >
              👑 Annual VIPs Save Up to 60% →
            </button>
          )}
        </div>
      )}

      {/* STICKY FILTER PILLS + SEARCH BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950/90 border border-zinc-800 p-3 rounded-2xl">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {[
            { id: 'all', label: `All Drops (${totalAllDropsCount})` },
            { id: 'bundles', label: 'Collector Bundles' },
            ...(showBoosterCategoryTab
              ? [
                  {
                    id: 'boosters',
                    label: `🃏 Booster Packs${
                      visibleLivePacks.length > 0 ? ` (${visibleLivePacks.length})` : ''
                    }`
                  }
                ]
              : []),
            { id: 'skins', label: 'Card Skins' },
            { id: 'free', label: 'Free Claims' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveCategory(tab.id as StoreFilterCategory);
                setShowAllGridItems(false);
              }}
              className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                activeCategory === tab.id
                  ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.35)]'
                  : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search drops, packs, series..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-black border border-zinc-800 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
            />
          </div>
          <button
            type="button"
            onClick={navigateToUserProfile}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest transition-colors shrink-0 cursor-pointer"
          >
            My Loadout
          </button>
        </div>
      </div>

      {/* 1. 3D MANGA BOOSTER PACK STAND */}
      <BoosterPackStoreShelf
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onLoginClick={onLoginClick}
        onNavigate={onNavigate}
      />

      {/* 2. HORIZONTAL SNAP-SCROLL BUNDLE CAROUSEL */}
      {bundlesList.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#fe9a00]" />
              <h2 className="text-base sm:text-lg font-black italic uppercase tracking-wider text-white">
                {isPlusSubscriber ? 'PLUS VIP Collector ' : 'Special Edition '}
                <span className="text-[#fe9a00]">Bundles ({bundlesList.length})</span>
              </h2>
            </div>

            {bundlesList.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                  Swipe ({activeBundleIdx + 1}/{bundlesList.length})
                </span>
                <button
                  type="button"
                  onClick={() => scrollBundleCarouselTo(activeBundleIdx - 1)}
                  className="p-1.5 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBundleCarouselTo(activeBundleIdx + 1)}
                  className="p-1.5 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={bundleCarouselRef}
            onScroll={handleCarouselScroll}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2"
          >
            {bundlesList.map(bundle => {
              const skinIds: string[] = Array.isArray(bundle.card_skin_ids)
                ? bundle.card_skin_ids
                : [];
              const bundleSkins = skinIds
                .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
                .filter(Boolean);
              const isBundleOwned = isProductOwnedByUser(bundle);

              const {
                effectivePrice,
                strikethroughPrice,
                configuredAnnualPlusPrice,
                isPlusVipDiscountActive,
                isPlusCosmeticUpgradeOnly,
                discountPct,
                annualSavingsOverMonthly
              } = resolveProductViewerPricing(bundle, isPlusSubscriber, viewerBillingTier);

              return (
                <BundleVisualShowcase
                  key={bundle.id}
                  bundle={bundle}
                  bundleSkins={bundleSkins}
                  boosterPacksCatalog={liveBoosterPacks}
                  isOwned={isBundleOwned}
                  isPlusSubscriber={isPlusSubscriber}
                  viewerBillingTier={viewerBillingTier}
                  effectivePrice={effectivePrice}
                  strikethroughPrice={strikethroughPrice}
                  configuredAnnualPlusPrice={configuredAnnualPlusPrice}
                  isPlusVipDiscountActive={isPlusVipDiscountActive}
                  isPlusCosmeticUpgradeOnly={isPlusCosmeticUpgradeOnly}
                  discountPct={discountPct}
                  annualSavingsOverMonthly={annualSavingsOverMonthly}
                  isBusy={loadingActionId === bundle.id}
                  countdownBannerNode={renderOfferCountdownBanner(bundle, 'bundle')}
                  creatorSupportNode={renderCreatorSupportStrip(bundle, 'full')}
                  getSignatureUrlForCreator={getSignatureUrlForCreator}
                  onInspect={() => setInspectedProduct(bundle)}
                  onPrimaryAction={e => handleUnlockOrClaimProduct(bundle, e)}
                  onNavigateToSub={onNavigate ? () => onNavigate({ action: 'sub' }) : undefined}
                  className={`snap-center shrink-0 ${
                    bundlesList.length > 1 ? 'w-[92%] sm:w-[88%] lg:w-[92%]' : 'w-full'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* 3. INDIVIDUAL HYPE CARD SKIN DROPS */}
      {singleItemsList.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#fe9a00]" />
              <h2 className="text-base sm:text-lg font-black italic uppercase tracking-wider text-white">
                Spotlight Hype Card{' '}
                <span className="text-[#fe9a00]">Skins ({singleItemsList.length})</span>
              </h2>
            </div>

            {singleItemsList.length > INITIAL_GRID_LIMIT && (
              <button
                type="button"
                onClick={() => setShowAllGridItems(!showAllGridItems)}
                className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] hover:text-white flex items-center gap-1 cursor-pointer"
              >
                {showAllGridItems ? 'Show Less' : `View All (${singleItemsList.length})`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {displayedGridItems.map(item => {
              const skinId = item.card_skin_ids?.[0];
              const linkedSkin = (cardSkins || []).find(
                (s: any) => String(s.id) === String(skinId)
              );
              const previewImg = linkedSkin?.image_url || '';
              const stamps: any[] = Array.isArray(linkedSkin?.signature_stamps)
                ? linkedSkin.signature_stamps
                : [];

              const {
                effectivePrice: price,
                strikethroughPrice,
                isPlusVipDiscountActive,
                discountPct: pctOff
              } = resolveProductViewerPricing(item, isPlusSubscriber, viewerBillingTier);

              const bonusHypes = Number(item.bonus_vaulted_hypes || 0);
              const isOwned = isProductOwnedByUser(item);
              const isEquipped = Boolean(linkedSkin && equippedSkinUrl === linkedSkin.image_url);

              return (
                <div
                  key={item.id}
                  onClick={() => setInspectedProduct(item)}
                  className="bg-black border border-zinc-800 hover:border-[#fe9a00] rounded-2xl overflow-hidden flex flex-col justify-between transition-all group cursor-pointer shadow-lg"
                >
                  <div
                    className="relative aspect-[1.58] bg-zinc-950 overflow-hidden flex items-center justify-center"
                    style={{ containerType: 'inline-size' }}
                  >
                    {previewImg && (
                      <img
                        src={previewImg}
                        alt={item.title}
                        loading="lazy"
                        className="relative z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/30 pointer-events-none z-10" />

                    {stamps.map((st: any) => {
                      const bgClass =
                        st.color_mode === 'white'
                          ? 'bg-white'
                          : st.color_mode === 'black'
                          ? 'bg-black'
                          : 'bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500';
                      return (
                        <div
                          key={st.id}
                          style={{
                            left: `${st.x}%`,
                            top: `${st.y}%`,
                            width: `${st.scale}cqi`,
                            aspectRatio: '2.2 / 1',
                            transform: 'translate(-50%, -50%)'
                          }}
                          className="absolute z-20 pointer-events-none"
                        >
                          <div
                            className={`w-full h-full ${bgClass}`}
                            style={{
                              WebkitMaskImage: `url('${st.signature_url}')`,
                              WebkitMaskSize: 'contain',
                              WebkitMaskRepeat: 'no-repeat',
                              WebkitMaskPosition: 'center',
                              maskImage: `url('${st.signature_url}')`,
                              maskSize: 'contain',
                              maskRepeat: 'no-repeat',
                              maskPosition: 'center'
                            }}
                          />
                        </div>
                      );
                    })}

                    <div className="absolute top-2 left-2 z-30 flex gap-1">
                      {isPlusVipDiscountActive ? (
                        <span className="bg-purple-500 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                          PLUS VIP
                        </span>
                      ) : (
                        pctOff > 0 && (
                          <span className="bg-emerald-400 text-black text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                            {pctOff}% OFF
                          </span>
                        )
                      )}
                    </div>

                    <span className="absolute top-2 right-2 z-30 bg-black/85 border border-[#fe9a00] text-[#fe9a00] text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shadow">
                      {isOwned ? (
                        '✓ OWNED'
                      ) : (
                        <>
                          {strikethroughPrice !== null && (
                            <span className="line-through text-zinc-500 mr-1">
                              ${strikethroughPrice.toFixed(2)}
                            </span>
                          )}
                          {price === 0 ? 'FREE' : `$${price.toFixed(2)}`}
                        </>
                      )}
                    </span>

                    {bonusHypes > 0 && (
                      <span className="absolute bottom-2 left-2.5 z-30 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/95 border border-yellow-300/90 text-yellow-200 text-[8px] sm:text-[9px] font-black uppercase tracking-wider shadow-[0_0_12px_rgba(253,224,71,0.35)]">
                        <span
                          className="w-2.5 h-2.5 bg-gradient-to-t from-amber-400 via-yellow-200 to-white shrink-0"
                          style={hypeIconMaskStyle}
                        />
                        +{bonusHypes} Vaulted Hypes
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col bg-zinc-950">
                    {renderOfferCountdownBanner(item, 'grid')}
                    <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2 border-t border-zinc-900 min-h-[52px]">
                      <h3 className="text-[10px] sm:text-xs font-black italic uppercase tracking-wider text-white leading-tight line-clamp-2 break-words flex-1">
                        {item.title}
                      </h3>

                      {isEquipped ? (
                        <button
                          type="button"
                          onClick={e => handleUnlockOrClaimProduct(item, e)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-900 text-[#fe9a00] text-[8px] font-black uppercase shrink-0 cursor-pointer"
                        >
                          Active
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={e => handleUnlockOrClaimProduct(item, e)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase shrink-0 cursor-pointer"
                        >
                          ✓ Owned
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={loadingActionId === item.id}
                          onClick={e => handleUnlockOrClaimProduct(item, e)}
                          className="px-3 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer shrink-0"
                        >
                          {price === 0 ? 'Claim' : 'Get'}
                        </button>
                      )}
                    </div>

                    {renderCreatorSupportStrip(item, 'compact')}
                  </div>
                </div>
              );
            })}
          </div>

          {singleItemsList.length > INITIAL_GRID_LIMIT && (
            <button
              type="button"
              onClick={() => setShowAllGridItems(!showAllGridItems)}
              className="w-full py-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {showAllGridItems ? (
                <>
                  <ChevronUp className="w-4 h-4 text-[#fe9a00]" /> Collapse Card Skin Drops
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 text-[#fe9a00]" /> Show All{' '}
                  {singleItemsList.length} Card Skin Drops
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* 4. TAP-TO-INSPECT MODAL */}
      {inspectedProduct && (
        <div
          className="fixed inset-0 z-[9000] bg-black/92 backdrop-blur-xl flex items-start justify-center p-4 pt-24 sm:pt-28 pb-36 sm:pb-40 overflow-y-auto animate-fade-in"
          onClick={() => setInspectedProduct(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-gradient-to-b from-zinc-950 via-zinc-900 to-black border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-7 max-w-3xl w-full space-y-5 shadow-[0_0_60px_rgba(254,154,0,0.3)] relative"
          >
            <button
              type="button"
              onClick={() => setInspectedProduct(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/80 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {(() => {
              const prod = resolveEffectiveStoreProduct(inspectedProduct, liveNowMs);
              const skinIds: string[] = Array.isArray(prod.card_skin_ids)
                ? prod.card_skin_ids
                : [];
              const prodSkins = skinIds
                .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
                .filter(Boolean);
              const avatars: string[] = Array.isArray(prod.avatar_urls)
                ? prod.avatar_urls.filter(Boolean)
                : [];
              const autographs: string[] = Array.isArray(prod.autograph_creators)
                ? prod.autograph_creators.filter(Boolean)
                : [];

              const {
                effectivePrice: price,
                strikethroughPrice,
                isPlusVipDiscountActive,
                isPlusCosmeticUpgradeOnly,
                discountPct,
                annualSavingsOverMonthly
              } = resolveProductViewerPricing(prod, isPlusSubscriber, viewerBillingTier);

              const bonusHypes = Number(prod.bonus_vaulted_hypes || 0);
              const isOwned = isProductOwnedByUser(prod);

              return (
                <>
                  <div className="pt-1 pr-10">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {prod.is_starter_bundle && (
                        <span className="px-3 py-0.5 rounded-full bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
                          👑 OFFICIAL AM+ STARTER
                        </span>
                      )}
                      {prod.is_flagship_bundle && !prod.is_starter_bundle && (
                        <span className="px-3 py-0.5 rounded-full bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
                          ★ FLAGSHIP SERIES
                        </span>
                      )}
                      {prod.promo_badge && !prod.is_starter_bundle && (
                        <span className="px-3 py-0.5 rounded-full bg-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest">
                          {prod.promo_badge}
                        </span>
                      )}
                      {isOwned ? (
                        <span className="px-3 py-0.5 rounded-full bg-emerald-400 text-black text-[9px] font-black uppercase tracking-widest">
                          ✓ OWNED
                        </span>
                      ) : isPlusVipDiscountActive ? (
                        <span className="px-3 py-0.5 rounded-full bg-purple-500 text-white text-[9px] font-black uppercase tracking-widest">
                          ✦ {viewerBillingTier === 'year' ? 'ANNUAL VIP' : 'MONTHLY PLUS'} ({discountPct}% OFF)
                        </span>
                      ) : (
                        discountPct > 0 && (
                          <span className="px-3 py-0.5 rounded-full bg-emerald-400 text-black text-[9px] font-black uppercase tracking-widest">
                            SAVE {discountPct}% OFF
                          </span>
                        )
                      )}
                      {isPlusCosmeticUpgradeOnly ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-950 border border-purple-400/60 text-purple-200 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                          <Crown className="w-3 h-3 text-yellow-300" /> PLUS VIP • Cosmetics Only
                        </span>
                      ) : (
                        prod.include_1yr_sub && (
                          <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-[#fe9a00]/50 text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                            <Crown className="w-3 h-3 text-[#fe9a00]" /> 1-Year VIP Pass
                          </span>
                        )
                      )}
                      {prod.booster_pack_id && (
                        <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-yellow-400/60 text-yellow-200 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                          <Package className="w-3 h-3 text-yellow-300" /> +1 Foil Booster Pack
                        </span>
                      )}
                      {bonusHypes > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-950 border border-yellow-300 text-yellow-200 text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-[0_0_12px_rgba(253,224,71,0.25)]">
                          <span
                            className="w-3 h-3 bg-gradient-to-t from-amber-400 via-yellow-200 to-white shrink-0"
                            style={hypeIconMaskStyle}
                          />
                          +{bonusHypes} Vaulted Hypes
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-white">
                      {prod.title}
                    </h3>
                    {prod.description && (
                      <p className="text-xs sm:text-sm text-zinc-300 font-bold mt-2 leading-relaxed">
                        {prod.description}
                      </p>
                    )}
                    {isPlusCosmeticUpgradeOnly && !isOwned && (
                      <p className="text-[11px] font-bold text-purple-200 bg-purple-950/60 border border-purple-400/40 rounded-xl px-3 py-2 mt-2.5">
                        ✦ Because you are an active Saturday AM+ {viewerBillingTier === 'year' ? 'Annual VIP' : 'Monthly PLUS'} member, you unlock all included Card Skins, Avatars, Autographs &amp; Vaulted Hypes for <strong className="text-white">${price.toFixed(2)}</strong> without paying for a duplicate subscription!
                      </p>
                    )}
                  </div>

                  {renderOfferCountdownBanner(inspectedProduct, 'modal')}

                  {prodSkins.length > 0 && (
                    <div
                      className={`grid gap-4 ${
                        prodSkins.length === 1
                          ? 'grid-cols-1 max-w-md mx-auto'
                          : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {prodSkins.map((sk: any) => renderStampedCardPreview(sk))}
                    </div>
                  )}

                  {avatars.length > 0 && (
                    <div className="relative overflow-hidden bg-black/80 border border-zinc-800 rounded-2xl p-5">
                      <span className="relative z-10 block text-[9px] font-black uppercase tracking-widest text-zinc-300 mb-3.5 text-center">
                        Includes {avatars.length} Exclusive Character Avatar{avatars.length > 1 ? 's' : ''}
                      </span>
                      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
                        {avatars.map((avUrl, idx) => {
                          const matchedAv = (vaultAvatars || []).find(
                            (a: any) => a.image_url === avUrl
                          );
                          return (
                            <div key={idx} className="flex flex-col items-center gap-1">
                              <img
                                src={avUrl}
                                alt={matchedAv?.name || 'Avatar'}
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-900 shadow-lg"
                              />
                              {matchedAv?.name && (
                                <span className="text-[9px] font-black uppercase text-zinc-200">
                                  {matchedAv.name.replace(/mmwog/i, '').trim()}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {autographs.length > 0 && (
                    <div className="bg-black/70 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-center gap-4">
                      {autographs.map((cName, idx) => {
                        const sigUrl = getSignatureUrlForCreator(cName);
                        return (
                          <div
                            key={idx}
                            className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl px-4 py-2 flex flex-col items-center"
                          >
                            {sigUrl ? (
                              <div className="w-24 h-10 flex items-center justify-center mb-1">
                                <div
                                  className="w-full h-full bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500"
                                  style={{
                                    WebkitMaskImage: `url('${sigUrl}')`,
                                    WebkitMaskSize: 'contain',
                                    WebkitMaskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                    maskImage: `url('${sigUrl}')`,
                                    maskSize: 'contain',
                                    maskRepeat: 'no-repeat',
                                    maskPosition: 'center'
                                  }}
                                />
                              </div>
                            ) : (
                              <PenTool className="w-5 h-5 text-[#fe9a00] my-1" />
                            )}
                            <span className="text-[8px] font-black uppercase tracking-widest text-[#fe9a00]">
                              {cName} Autograph
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {renderCreatorSupportStrip(prod, 'full')}

                  <div className="bg-black border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                      {isOwned ? (
                        <span className="text-2xl sm:text-3xl font-black italic uppercase text-emerald-400">
                          ✓ OWNED
                        </span>
                      ) : (
                        <div className="flex items-baseline gap-2">
                          {strikethroughPrice !== null && (
                            <span className="text-lg font-black italic text-zinc-500 line-through">
                              ${strikethroughPrice.toFixed(2)}
                            </span>
                          )}
                          <span className="text-3xl sm:text-4xl font-black italic text-[#fe9a00]">
                            {price === 0 ? 'FREE' : `$${price.toFixed(2)}`}
                          </span>
                        </div>
                      )}

                      {!isOwned && !isPlusSubscriber && (
                        <div
                          onClick={() => {
                            setInspectedProduct(null);
                            if (onNavigate) onNavigate({ action: 'sub' });
                          }}
                          className="text-[10px] font-black uppercase tracking-wider text-purple-300 hover:text-white mt-0.5 cursor-pointer flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3 text-yellow-300" /> PLUS Members save up to 60% on select sets →
                        </div>
                      )}

                      {!isOwned && viewerBillingTier === 'month' && annualSavingsOverMonthly > 0 && (
                        <div
                          onClick={() => {
                            setInspectedProduct(null);
                            if (onNavigate) onNavigate({ action: 'sub' });
                          }}
                          className="text-[10px] font-black uppercase tracking-wider text-yellow-300 hover:text-white mt-0.5 cursor-pointer flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3 text-yellow-300" /> Annual VIPs save up to 60% on Collector Sets →
                        </div>
                      )}

                      <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-widest text-zinc-500 mt-1">
                        <ShieldCheck className="w-3 h-3 text-[#fe9a00]" />{' '}
                        {isOwned
                          ? 'Duplicate Purchase Protection Active'
                          : 'Instant Digital Unlock • Proceeding consents to immediate delivery (EU/UK 14-day withdrawal waived upon unlock)'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      {isOwned ? (
                        <button
                          type="button"
                          onClick={navigateToUserProfile}
                          className="w-full sm:w-auto px-7 py-4 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(16,185,129,0.4)] cursor-pointer"
                        >
                          ✓ Owned • View in Profile
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={loadingActionId === prod.id}
                          onClick={e => handleUnlockOrClaimProduct(prod, e)}
                          className={`w-full sm:w-auto px-8 py-4 rounded-xl font-black uppercase tracking-widest text-xs cursor-pointer ${
                            isPlusCosmeticUpgradeOnly
                              ? 'bg-gradient-to-r from-purple-400 via-fuchsia-300 to-amber-300 hover:from-white hover:to-white text-black shadow-[0_0_25px_rgba(168,85,247,0.45)]'
                              : 'bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black shadow-[0_0_25px_rgba(254,154,0,0.45)]'
                          }`}
                        >
                          {loadingActionId === prod.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : price === 0 ? (
                            'Claim Free Now'
                          ) : isPlusCosmeticUpgradeOnly ? (
                            `VIP Unlock ($${price.toFixed(2)})`
                          ) : (
                            `Unlock Now ($${price.toFixed(2)})`
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 5. DUPLICATE PURCHASE SAFETY MODAL */}
      {alreadyOwnedProduct && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in"
          onClick={() => setAlreadyOwnedProduct(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-emerald-500 rounded-3xl p-7 sm:p-8 max-w-md w-full flex flex-col items-center text-center shadow-[0_0_50px_rgba(16,185,129,0.3)] relative"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(16,185,129,0.3)]">
              <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            </div>

            <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black uppercase tracking-widest mb-2">
              Duplicate Purchase Protection
            </span>

            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
              Already in Your Collection!
            </h3>

            <p className="text-xs sm:text-sm text-zinc-300 font-bold leading-relaxed mb-6">
              You already unlocked{' '}
              <span className="text-[#fe9a00] font-black">
                &ldquo;{alreadyOwnedProduct.title}&rdquo;
              </span>
              ! All included Card Skins, Avatars, and Autographs are ready to equip in your Profile.
            </p>

            <button
              type="button"
              onClick={navigateToUserProfile}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(254,154,0,0.4)] mb-2.5 cursor-pointer"
            >
              View in My Profile &amp; Loadout
            </button>

            <button
              type="button"
              onClick={() => setAlreadyOwnedProduct(null)}
              className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-black uppercase tracking-widest text-[11px] transition-colors cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
// === END OF InAppStoreSection.tsx ===