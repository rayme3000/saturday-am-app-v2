import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  Clock,
  Package,
  Sparkles,
  ShoppingBag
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
import { GoldHypeFlameEmblem } from '../VirtualProfile/HypeBoxProfileBanner';

const DEFAULT_SHOPIFY_DOMAIN = 'shopsaturdayam.com';
const DEFAULT_MERCH_STORE_URL = 'https://shopsaturdayam.com';
const HYPE_BOX_ICON_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const AUTO_BOX_ULTRA = '__AUTO_ULTRA_RARE__';
const AUTO_BOX_RANDOM = '__AUTO_RANDOM_VAULT__';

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
  tier: LeaderboardPrizeTierConfig | undefined
): QuickPhysItemDraft[] => {
  const items = Array.isArray(tier?.prizeItems) ? tier!.prizeItems! : [];
  const phys = items.filter(
    it =>
      it.itemType === 'physical' ||
      Boolean(it.shippingNote) ||
      String(it.linkedStoreProductId || '').startsWith('shopify_')
  );
  if (phys.length === 0) return [];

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

const parsePackDraftFromTier = (
  tier: LeaderboardPrizeTierConfig | undefined,
  fallbackQty: number
): { packId: string; qty: number } => {
  const items = Array.isArray(tier?.prizeItems) ? tier!.prizeItems! : [];
  const packItem = items.find(it =>
    String(it.linkedStoreProductId || '').startsWith('booster_pack_')
  );
  if (!packItem) return { packId: '', qty: fallbackQty };

  const packId = String(packItem.linkedStoreProductId || '').replace('booster_pack_', '');
  const titleMatch = String(packItem.title || '').match(/^(\d+)x\s+/i);
  const tagMatch = String(packItem.tag || '').match(/^(\d+)X\s+/i);
  const qty = titleMatch
    ? Math.max(0, Number(titleMatch[1]) || fallbackQty)
    : tagMatch
    ? Math.max(0, Number(tagMatch[1]) || fallbackQty)
    : 1;
  return { packId, qty };
};

const parseBundleIdFromTier = (
  tier: LeaderboardPrizeTierConfig | undefined,
  knownBundleIds: Set<string>
): string => {
  const items = Array.isArray(tier?.prizeItems) ? tier!.prizeItems! : [];
  for (const it of items) {
    const rawLink = String(it.linkedStoreProductId || '').trim();
    if (!rawLink) continue;
    if (rawLink.startsWith('store_bundle_')) {
      return rawLink.replace('store_bundle_', '');
    }
    if (knownBundleIds.has(rawLink)) {
      return rawLink;
    }
  }
  return '';
};

const parseHypeBoxIdFromTier = (
  tier: LeaderboardPrizeTierConfig | undefined,
  knownBoxIds: Set<string>,
  fallbackToken: string
): string => {
  const items = Array.isArray(tier?.prizeItems) ? tier!.prizeItems! : [];
  const boxItem = items.find(it =>
    String(it.linkedStoreProductId || '').startsWith('hype_box_')
  );
  if (!boxItem) return fallbackToken;
  const rawId = String(boxItem.linkedStoreProductId || '').replace('hype_box_', '');
  if (knownBoxIds.has(rawId)) return rawId;
  return fallbackToken;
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
  const [storeBundles, setStoreBundles] = useState<any[]>([]);
  const [savedHypeBoxes, setSavedHypeBoxes] = useState<any[]>([]);
  const [cardSkins, setCardSkins] = useState<any[]>([]);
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

  // Digital Prize Controls (Ranks #1 – #5)
  const [schemePackId, setSchemePackId] = useState<string>('');
  const [rank1BundleId, setRank1BundleId] = useState<string>('');
  const [rank2BundleId, setRank2BundleId] = useState<string>('');

  const [rank1PackQty, setRank1PackQty] = useState<number>(3);
  const [rank2PackQty, setRank2PackQty] = useState<number>(2);
  const [rank3PackQty, setRank3PackQty] = useState<number>(1);
  const [rank45PackQty, setRank45PackQty] = useState<number>(0);

  const [rank1BoxSelection, setRank1BoxSelection] = useState<string>(AUTO_BOX_ULTRA);
  const [rank2BoxSelection, setRank2BoxSelection] = useState<string>(AUTO_BOX_ULTRA);
  const [rank3BoxSelection, setRank3BoxSelection] = useState<string>(AUTO_BOX_RANDOM);
  const [rank45BoxSelection, setRank45BoxSelection] = useState<string>(AUTO_BOX_RANDOM);

  const [rank1Code, setRank1Code] = useState<string>('NOV26manga20');
  const [rank1Label, setRank1Label] = useState<string>('20% OFF SHOP CODE');
  const [rank2Code, setRank2Code] = useState<string>('NOV26flame15');
  const [rank2Label, setRank2Label] = useState<string>('15% OFF SHOP CODE');
  const [rank3Code, setRank3Code] = useState<string>('NOV26hype10');
  const [rank3Label, setRank3Label] = useState<string>('10% OFF SHOP CODE');

  // Optional Physical Merch Controls (Empty = Digital-Only Month)
  const [rank1PhysDrafts, setRank1PhysDrafts] = useState<QuickPhysItemDraft[]>([]);
  const [rank2PhysDrafts, setRank2PhysDrafts] = useState<QuickPhysItemDraft[]>([]);

  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [previewAllPrizesModal, setPreviewAllPrizesModal] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchCatalogAndSettings = useCallback(async () => {
    const [
      { data: settingsData },
      { data: boosterPacksRes },
      { data: bundlesRes },
      { data: boxesRes },
      { data: skinsRes }
    ] = await Promise.all([
      supabase
        .from('app_settings')
        .select('leaderboard_prizes_config, shopify_domain')
        .eq('id', 1)
        .maybeSingle(),
      supabase.from('trading_card_packs').select('*').order('created_at', { ascending: false }),
      supabase
        .from('in_app_store_products')
        .select('*')
        .eq('product_type', 'bundle')
        .order('created_at', { ascending: false }),
      supabase
        .from('collectable_hype_boxes')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('card_skins').select('id, name, image_url')
    ]);

    const activePacks = (boosterPacksRes || []).filter((p: any) => p.is_active !== false);
    setBoosterPacks(activePacks);
    if (activePacks[0]?.id) {
      setSchemePackId(prev => prev || String(activePacks[0].id));
    }

    const loadedBundles = (bundlesRes || []).filter((b: any) => b.is_active !== false);
    setStoreBundles(loadedBundles);
    const defaultStarterOrFirst =
      loadedBundles.find((b: any) => Boolean(b.is_starter_bundle)) || loadedBundles[0];
    if (defaultStarterOrFirst?.id) {
      const defId = String(defaultStarterOrFirst.id);
      setRank1BundleId(prev => (prev === '' ? defId : prev));
      setRank2BundleId(prev => (prev === '' ? defId : prev));
    }

    setSavedHypeBoxes(Array.isArray(boxesRes) ? boxesRes : []);
    setCardSkins(Array.isArray(skinsRes) ? skinsRes : []);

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
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchCatalogAndSettings();
    const handleRefresh = () => fetchCatalogAndSettings();
    window.addEventListener('vaultUpdated', handleRefresh);
    window.addEventListener('storeCatalogUpdated', handleRefresh);
    return () => {
      window.removeEventListener('vaultUpdated', handleRefresh);
      window.removeEventListener('storeCatalogUpdated', handleRefresh);
    };
  }, [fetchCatalogAndSettings]);

  const bundleIdSet = useMemo(
    () => new Set(storeBundles.map(b => String(b.id))),
    [storeBundles]
  );
  const hypeBoxIdSet = useMemo(
    () => new Set(savedHypeBoxes.map(hb => String(hb.id))),
    [savedHypeBoxes]
  );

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
    const t4 = tiers.find(t => t.place === 4);

    if (t1?.storeDiscountCode !== undefined) setRank1Code(t1.storeDiscountCode || '');
    if (t1?.storeDiscountLabel !== undefined) setRank1Label(t1.storeDiscountLabel || '');
    if (t2?.storeDiscountCode !== undefined) setRank2Code(t2.storeDiscountCode || '');
    if (t2?.storeDiscountLabel !== undefined) setRank2Label(t2.storeDiscountLabel || '');
    if (t3?.storeDiscountCode !== undefined) setRank3Code(t3.storeDiscountCode || '');
    if (t3?.storeDiscountLabel !== undefined) setRank3Label(t3.storeDiscountLabel || '');

    const p1 = parsePackDraftFromTier(t1, 3);
    const p2 = parsePackDraftFromTier(t2, 2);
    const p3 = parsePackDraftFromTier(t3, 1);
    const p4 = parsePackDraftFromTier(t4, 0);

    if (p1.packId || p2.packId || p3.packId) {
      setSchemePackId(p1.packId || p2.packId || p3.packId);
    }

    const t1HasPack = (t1?.prizeItems || []).some(it =>
      String(it.linkedStoreProductId || '').startsWith('booster_pack_')
    );
    const t2HasPack = (t2?.prizeItems || []).some(it =>
      String(it.linkedStoreProductId || '').startsWith('booster_pack_')
    );
    const t3HasPack = (t3?.prizeItems || []).some(it =>
      String(it.linkedStoreProductId || '').startsWith('booster_pack_')
    );
    const t4HasPack = (t4?.prizeItems || []).some(it =>
      String(it.linkedStoreProductId || '').startsWith('booster_pack_')
    );

    if (Array.isArray(t1?.prizeItems) && t1!.prizeItems!.length > 0) {
      setRank1PackQty(t1HasPack ? p1.qty : 0);
      setRank1PhysDrafts(parsePhysDraftsFromTier(t1));
      if (bundleIdSet.size > 0) {
        setRank1BundleId(parseBundleIdFromTier(t1, bundleIdSet));
      }
      if (hypeBoxIdSet.size > 0) {
        setRank1BoxSelection(parseHypeBoxIdFromTier(t1, hypeBoxIdSet, AUTO_BOX_ULTRA));
      }
    }

    if (Array.isArray(t2?.prizeItems) && t2!.prizeItems!.length > 0) {
      setRank2PackQty(t2HasPack ? p2.qty : 0);
      setRank2PhysDrafts(parsePhysDraftsFromTier(t2));
      if (bundleIdSet.size > 0) {
        setRank2BundleId(parseBundleIdFromTier(t2, bundleIdSet));
      }
      if (hypeBoxIdSet.size > 0) {
        setRank2BoxSelection(parseHypeBoxIdFromTier(t2, hypeBoxIdSet, AUTO_BOX_ULTRA));
      }
    }

    if (Array.isArray(t3?.prizeItems) && t3!.prizeItems!.length > 0) {
      setRank3PackQty(t3HasPack ? p3.qty : 0);
      if (hypeBoxIdSet.size > 0) {
        setRank3BoxSelection(parseHypeBoxIdFromTier(t3, hypeBoxIdSet, AUTO_BOX_RANDOM));
      }
    }

    if (Array.isArray(t4?.prizeItems) && t4!.prizeItems!.length > 0) {
      setRank45PackQty(t4HasPack ? p4.qty : 0);
      if (hypeBoxIdSet.size > 0) {
        setRank45BoxSelection(parseHypeBoxIdFromTier(t4, hypeBoxIdSet, AUTO_BOX_RANDOM));
      }
    }
  }, [selectedScheduleKey, config, bundleIdSet, hypeBoxIdSet]);

  const applyDigitalOnlyMonthlyPreset = () => {
    const defaultBundle =
      storeBundles.find(b => Boolean(b.is_starter_bundle)) || storeBundles[0] || null;
    const defBundleId = defaultBundle?.id ? String(defaultBundle.id) : '';

    setRank1PhysDrafts([]);
    setRank2PhysDrafts([]);

    setRank1BundleId(defBundleId);
    setRank2BundleId(defBundleId);

    setRank1PackQty(3);
    setRank2PackQty(2);
    setRank3PackQty(1);
    setRank45PackQty(0);

    setRank1BoxSelection(AUTO_BOX_ULTRA);
    setRank2BoxSelection(AUTO_BOX_ULTRA);
    setRank3BoxSelection(AUTO_BOX_RANDOM);
    setRank45BoxSelection(AUTO_BOX_RANDOM);

    setRank1Code('NOV26manga20');
    setRank1Label('20% OFF SHOP CODE');
    setRank2Code('NOV26flame15');
    setRank2Label('15% OFF SHOP CODE');
    setRank3Code('NOV26hype10');
    setRank3Label('10% OFF SHOP CODE');

    setCookingHoldMode(false);
    if (setIsDirty) setIsDirty(true);
  };

  const resolveBundleThumbnail = useCallback(
    (bundle: any): string => {
      if (!bundle) return HYPE_BOX_ICON_URL;
      const skinIds: string[] = Array.isArray(bundle.card_skin_ids)
        ? bundle.card_skin_ids.map(String)
        : [];
      const matchedSkin = cardSkins.find(sk => skinIds.includes(String(sk.id)));
      if (matchedSkin?.image_url) return matchedSkin.image_url;
      if (Array.isArray(bundle.avatar_urls) && bundle.avatar_urls[0]) {
        return bundle.avatar_urls[0];
      }
      return HYPE_BOX_ICON_URL;
    },
    [cardSkins]
  );

  const resolveBoxMeta = useCallback(
    (selection: string, fallbackMode: 'ultra' | 'random') => {
      if (selection && selection !== AUTO_BOX_ULTRA && selection !== AUTO_BOX_RANDOM) {
        const found = savedHypeBoxes.find(hb => String(hb.id) === String(selection));
        if (found) {
          const isUltra =
            Number(found.odds_ultra_rare) === 100 &&
            Number(found.pool_weight_cards ?? 100) === 100;
          return {
            id: String(found.id),
            tag: isUltra ? '100% ULTRA RARE BOX' : 'CONTEST HYPE BOX',
            title: found.title || 'Contest Hype Box',
            imageUrl: found.custom_box_image_url || HYPE_BOX_ICON_URL,
            isExisting: true
          };
        }
      }
      const isUltra =
        selection === AUTO_BOX_ULTRA ||
        (selection !== AUTO_BOX_RANDOM && fallbackMode === 'ultra');
      return {
        id: isUltra ? 'preview_ultra' : 'preview_random',
        tag: isUltra ? '100% ULTRA RARE BOX' : 'CONTEST HYPE BOX',
        title: isUltra
          ? 'Hype Box (Guaranteed Ultra Rare Card)'
          : 'Hype Box (Random Vault Item)',
        imageUrl: HYPE_BOX_ICON_URL,
        isExisting: false
      };
    },
    [savedHypeBoxes]
  );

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

    const makeBundleItem = (bundleId: string, prefix: string): GrandPrizeStackItem[] => {
      if (!bundleId) return [];
      const found = storeBundles.find(b => String(b.id) === String(bundleId));
      if (!found) return [];
      return [
        {
          id: `${prefix}-bundle`,
          tag: found.is_starter_bundle ? 'OFFICIAL AM+ BUNDLE' : 'AM COLLECTOR BUNDLE',
          title: found.title || 'Official AM+ Starter Bundle',
          description:
            found.description ||
            'Full Digital AM Bundle unlocked directly on Winner Profile.',
          imageUrl: resolveBundleThumbnail(found),
          linkedStoreProductId: String(found.id),
          avatarUrls: Array.isArray(found.avatar_urls) ? found.avatar_urls : undefined,
          itemType: 'digital',
          shippingNote: false,
          showShopLogo: false
        }
      ];
    };

    const makePackItems = (qty: number, prefix: string): GrandPrizeStackItem[] => {
      if (!chosenPackId || qty <= 0) return [];
      return [
        {
          id: `${prefix}-pack`,
          tag: `${qty}X BOOSTER PACK${qty > 1 ? 'S' : ''}`,
          title: `${qty}x ${chosenPack?.title || '4-Card Booster Pack'}`,
          imageUrl: chosenPackWrapper,
          linkedStoreProductId: `booster_pack_${chosenPackId}`,
          itemType: 'digital',
          shippingNote: false,
          showShopLogo: false
        }
      ];
    };

    const makeBoxItem = (
      selection: string,
      fallbackMode: 'ultra' | 'random',
      prefix: string
    ): GrandPrizeStackItem => {
      const meta = resolveBoxMeta(selection, fallbackMode);
      return {
        id: `${prefix}-hypebox`,
        tag: meta.tag,
        title: meta.title,
        imageUrl: meta.imageUrl,
        linkedStoreProductId: `hype_box_${meta.id}`,
        itemType: 'digital',
        shippingNote: false,
        showShopLogo: false
      };
    };

    const buildPreviewTier = (
      place: 1 | 2 | 3 | 4 | 5,
      rankLabel: string,
      items: GrandPrizeStackItem[],
      discountLabel: string,
      discountCode: string,
      bundleId?: string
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
        linkedStoreProductId: bundleId || items[0]?.linkedStoreProductId || '',
        prizeItems: items
      };
    };

    const l1 = rank1Code.trim() ? rank1Label.trim() || '20% OFF SHOP CODE' : '';
    const l2 = rank2Code.trim() ? rank2Label.trim() || '15% OFF SHOP CODE' : '';
    const l3 = rank3Code.trim() ? rank3Label.trim() || '10% OFF SHOP CODE' : '';

    return [
      buildPreviewTier(
        1,
        '#1 SUPER FAN',
        [
          ...buildPhysItems(rank1PhysDrafts, 'p1'),
          ...makeBundleItem(rank1BundleId, 'p1'),
          ...makePackItems(rank1PackQty, 'p1'),
          makeBoxItem(rank1BoxSelection, 'ultra', 'p1')
        ],
        l1,
        rank1Code.trim(),
        rank1BundleId
      ),
      buildPreviewTier(
        2,
        '#2 SUPER FAN',
        [
          ...buildPhysItems(rank2PhysDrafts, 'p2'),
          ...makeBundleItem(rank2BundleId, 'p2'),
          ...makePackItems(rank2PackQty, 'p2'),
          makeBoxItem(rank2BoxSelection, 'ultra', 'p2')
        ],
        l2,
        rank2Code.trim(),
        rank2BundleId
      ),
      buildPreviewTier(
        3,
        '#3 SUPER FAN',
        [
          ...makePackItems(rank3PackQty, 'p3'),
          makeBoxItem(rank3BoxSelection, 'random', 'p3')
        ],
        l3,
        rank3Code.trim()
      ),
      buildPreviewTier(
        4,
        '#4 SUPER FAN',
        [
          ...makePackItems(rank45PackQty, 'p4'),
          makeBoxItem(rank45BoxSelection, 'random', 'p4')
        ],
        '',
        ''
      ),
      buildPreviewTier(
        5,
        '#5 SUPER FAN',
        [
          ...makePackItems(rank45PackQty, 'p5'),
          makeBoxItem(rank45BoxSelection, 'random', 'p5')
        ],
        '',
        ''
      )
    ];
  }, [
    boosterPacks,
    schemePackId,
    storeBundles,
    resolveBundleThumbnail,
    resolveBoxMeta,
    rank1PhysDrafts,
    rank2PhysDrafts,
    rank1BundleId,
    rank2BundleId,
    rank1PackQty,
    rank2PackQty,
    rank3PackQty,
    rank45PackQty,
    rank1BoxSelection,
    rank2BoxSelection,
    rank3BoxSelection,
    rank45BoxSelection,
    rank1Label,
    rank1Code,
    rank2Label,
    rank2Code,
    rank3Label,
    rank3Code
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
        exactTitle: string,
        payload: Record<string, any>
      ): Promise<any> => {
        const found = boxList.find(
          b => String(b.title || '').trim().toLowerCase() === exactTitle.trim().toLowerCase()
        );
        if (found?.id) {
          const { data: upd, error } = await supabase
            .from('collectable_hype_boxes')
            .update(payload)
            .eq('id', found.id)
            .select('*')
            .single();
          if (error) throw error;
          return upd || { ...found, ...payload };
        }
        const { data: ins, error } = await supabase
          .from('collectable_hype_boxes')
          .insert([payload])
          .select('*')
          .single();
        if (error) throw error;
        return ins;
      };

      const buildPackIdArray = (qty: number): string[] => {
        if (!chosenPackId || qty <= 0) return [];
        return Array.from({ length: qty }, () => chosenPackId);
      };

      const resolveOrSyncRankBox = async (opts: {
        rankTag: string;
        selection: string;
        fallbackMode: 'ultra' | 'random';
        packQty: number;
        discountCode: string;
        discountLabel: string;
      }): Promise<{ id: string; title: string; tag: string; imageUrl: string }> => {
        if (
          opts.selection &&
          opts.selection !== AUTO_BOX_ULTRA &&
          opts.selection !== AUTO_BOX_RANDOM
        ) {
          const picked = boxList.find(b => String(b.id) === String(opts.selection));
          if (picked) {
            const isUltra =
              Number(picked.odds_ultra_rare) === 100 &&
              Number(picked.pool_weight_cards ?? 100) === 100;
            return {
              id: String(picked.id),
              title: picked.title || 'Contest Hype Box',
              tag: isUltra ? '100% ULTRA RARE BOX' : 'CONTEST HYPE BOX',
              imageUrl: picked.custom_box_image_url || HYPE_BOX_ICON_URL
            };
          }
        }

        const isUltra =
          opts.selection === AUTO_BOX_ULTRA ||
          (opts.selection !== AUTO_BOX_RANDOM && opts.fallbackMode === 'ultra');

        const packIds = buildPackIdArray(opts.packQty);
        const boxTitle = isUltra
          ? `🏆 ${opts.rankTag} Ultra Rare Hype Box`
          : `🏆 ${opts.rankTag} Super Fan Hype Box`;

        const subtitleParts = [
          opts.packQty > 0 && chosenPack
            ? `${opts.packQty}x ${chosenPack.title}`
            : null,
          isUltra ? 'Guaranteed Ultra Rare 3D Card' : '1x Random Vault Item (Normal Odds)',
          opts.discountCode ? opts.discountLabel : null
        ].filter(Boolean);

        const payload = isUltra
          ? {
              title: boxTitle,
              subtitle: subtitleParts.join(' + '),
              sender_message: `Congrats ${opts.rankTag} Super Fan! Unseal your Golden Contest Hype Box to claim your rewards${
                opts.discountCode ? ', private Store Discount Voucher,' : ''
              } and rip your Guaranteed Ultra Rare 3D Card!`,
              box_skin: 'contest',
              fixed_booster_pack_id: packIds[0] || null,
              fixed_discount_code: opts.discountCode || null,
              fixed_discount_label: opts.discountLabel || 'VIP Store Promo Code',
              fixed_bundle_items: {
                booster_pack_ids: packIds,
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
            }
          : {
              title: boxTitle,
              subtitle: subtitleParts.join(' + '),
              sender_message: `Congrats on finishing Top 5 on the Monthly Leaderboard! Unseal your Golden Contest Hype Box to claim your Random Vault Item${
                opts.packQty > 0 ? ', Booster Pack,' : ''
              }${opts.discountCode ? ' and Store Discount Voucher' : ''}!`,
              box_skin: 'contest',
              fixed_booster_pack_id: packIds[0] || null,
              fixed_discount_code: opts.discountCode || null,
              fixed_discount_label: opts.discountLabel || 'VIP Store Promo Code',
              fixed_bundle_items: {
                booster_pack_ids: packIds,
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
            };

        const savedRow = await upsertContestBox(boxTitle, payload);
        return {
          id: String(savedRow.id),
          title: isUltra
            ? 'Hype Box (Guaranteed Ultra Rare Card)'
            : 'Hype Box (Random Vault Item)',
          tag: isUltra ? '100% ULTRA RARE BOX' : 'CONTEST HYPE BOX',
          imageUrl: savedRow.custom_box_image_url || HYPE_BOX_ICON_URL
        };
      };

      const c1 = rank1Code.trim();
      const l1 = c1 ? rank1Label.trim() || '20% OFF SHOP CODE' : '';
      const c2 = rank2Code.trim();
      const l2 = c2 ? rank2Label.trim() || '15% OFF SHOP CODE' : '';
      const c3 = rank3Code.trim();
      const l3 = c3 ? rank3Label.trim() || '10% OFF SHOP CODE' : '';

      const [box1, box2, box3, box45] = await Promise.all([
        resolveOrSyncRankBox({
          rankTag: '1st Place',
          selection: rank1BoxSelection,
          fallbackMode: 'ultra',
          packQty: rank1PackQty,
          discountCode: c1,
          discountLabel: l1
        }),
        resolveOrSyncRankBox({
          rankTag: '2nd Place',
          selection: rank2BoxSelection,
          fallbackMode: 'ultra',
          packQty: rank2PackQty,
          discountCode: c2,
          discountLabel: l2
        }),
        resolveOrSyncRankBox({
          rankTag: '3rd Place',
          selection: rank3BoxSelection,
          fallbackMode: 'random',
          packQty: rank3PackQty,
          discountCode: c3,
          discountLabel: l3
        }),
        resolveOrSyncRankBox({
          rankTag: '4th & 5th Place',
          selection: rank45BoxSelection,
          fallbackMode: 'random',
          packQty: rank45PackQty,
          discountCode: '',
          discountLabel: ''
        })
      ]);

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

      const makeBundleItem = (bundleId: string, prefix: string): GrandPrizeStackItem[] => {
        if (!bundleId) return [];
        const found = storeBundles.find(b => String(b.id) === String(bundleId));
        if (!found) return [];
        return [
          {
            id: `${prefix}-bundle`,
            tag: found.is_starter_bundle ? 'OFFICIAL AM+ BUNDLE' : 'AM COLLECTOR BUNDLE',
            title: found.title || 'Official AM+ Starter Bundle',
            description:
              found.description ||
              'Full Digital AM Bundle unlocked directly on Winner Profile.',
            imageUrl: resolveBundleThumbnail(found),
            linkedStoreProductId: String(found.id),
            avatarUrls: Array.isArray(found.avatar_urls) ? found.avatar_urls : undefined,
            itemType: 'digital',
            shippingNote: false,
            showShopLogo: false
          }
        ];
      };

      const makePackItems = (qty: number, prefix: string): GrandPrizeStackItem[] =>
        chosenPackId && qty > 0
          ? [
              {
                id: `${prefix}-pack`,
                tag: `${qty}X BOOSTER PACK${qty > 1 ? 'S' : ''}`,
                title: `${qty}x ${chosenPack?.title || '4-Card Booster Pack'}`,
                imageUrl: chosenPackWrapper,
                linkedStoreProductId: `booster_pack_${chosenPackId}`,
                itemType: 'digital',
                shippingNote: false,
                showShopLogo: false
              }
            ]
          : [];

      const makeBoxStackItem = (
        resolvedBox: { id: string; title: string; tag: string; imageUrl: string },
        prefix: string
      ): GrandPrizeStackItem => ({
        id: `${prefix}-hypebox`,
        tag: resolvedBox.tag,
        title: resolvedBox.title,
        imageUrl: resolvedBox.imageUrl,
        linkedStoreProductId: `hype_box_${resolvedBox.id}`,
        itemType: 'digital',
        shippingNote: false,
        showShopLogo: false
      });

      const buildTier = (
        place: 1 | 2 | 3 | 4 | 5,
        rankLabel: string,
        items: GrandPrizeStackItem[],
        discountLabel: string,
        discountCode: string,
        bundleId?: string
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
          linkedStoreProductId: bundleId || items[0]?.linkedStoreProductId || '',
          prizeItems: items
        };
      };

      const t1Items = [
        ...buildPhysItems(rank1PhysDrafts, 't1'),
        ...makeBundleItem(rank1BundleId, 't1'),
        ...makePackItems(rank1PackQty, 't1'),
        makeBoxStackItem(box1, 't1')
      ];
      const t2Items = [
        ...buildPhysItems(rank2PhysDrafts, 't2'),
        ...makeBundleItem(rank2BundleId, 't2'),
        ...makePackItems(rank2PackQty, 't2'),
        makeBoxStackItem(box2, 't2')
      ];
      const t3Items = [
        ...makePackItems(rank3PackQty, 't3'),
        makeBoxStackItem(box3, 't3')
      ];
      const t4Items = [
        ...makePackItems(rank45PackQty, 't4'),
        makeBoxStackItem(box45, 't4')
      ];
      const t5Items = [
        ...makePackItems(rank45PackQty, 't5'),
        makeBoxStackItem(box45, 't5')
      ];

      const builtTiers: LeaderboardPrizeTierConfig[] = [
        buildTier(1, '#1 SUPER FAN', t1Items, l1, c1, rank1BundleId),
        buildTier(2, '#2 SUPER FAN', t2Items, l2, c2, rank2BundleId),
        buildTier(3, '#3 SUPER FAN', t3Items, l3, c3),
        buildTier(4, '#4 SUPER FAN', t4Items, '', ''),
        buildTier(5, '#5 SUPER FAN', t5Items, '', '')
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

      await fetchCatalogAndSettings();
      window.dispatchEvent(new Event('vaultUpdated'));
      if (setIsDirty) setIsDirty(false);
      setSaveMessage(
        cookingHoldMode
          ? '🔥 Saved! Leaderboard is set to "Cooking This Month’s Prizes" hold mode.'
          : '🚀 Published Live! Contest Hype Boxes, Bundles & Promo Codes synced for Ranks #1–#5!'
      );
      setTimeout(() => setSaveMessage(null), 5000);
    } catch (err: any) {
      alert('Error saving contest: ' + (err?.message || 'Please try again.'));
    } finally {
      setIsPublishing(false);
    }
  };

  const renderHypeBoxDropdown = (
    value: string,
    onChange: (nextVal: string) => void,
    recommendedMode: 'ultra' | 'random'
  ) => (
    <select
      value={value}
      onChange={e => {
        onChange(e.target.value);
        if (setIsDirty) setIsDirty(true);
      }}
      className="w-full bg-black border border-yellow-400/60 rounded-lg px-2.5 py-2 text-xs font-bold text-white cursor-pointer"
    >
      <optgroup label="⚡ Auto-Synced Contest Box Templates">
        <option value={AUTO_BOX_ULTRA}>
          🏆 Auto-Sync: Hype Box w/ Guaranteed Ultra Rare Card
          {recommendedMode === 'ultra' ? ' (Recommended)' : ''}
        </option>
        <option value={AUTO_BOX_RANDOM}>
          🎲 Auto-Sync: Hype Box w/ Random Vault Item (Normal Odds)
          {recommendedMode === 'random' ? ' (Recommended)' : ''}
        </option>
      </optgroup>
      {savedHypeBoxes.length > 0 && (
        <optgroup label={`🎁 Preexisting Saved Hype Boxes (${savedHypeBoxes.length})`}>
          {savedHypeBoxes.map(hb => (
            <option key={hb.id} value={String(hb.id)}>
              🎁 {hb.title}
              {hb.fixed_discount_code ? ` [${hb.fixed_discount_code}]` : ''}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );

  const renderPhysDraftList = (
    label: string,
    drafts: QuickPhysItemDraft[],
    setDrafts: React.Dispatch<React.SetStateAction<QuickPhysItemDraft[]>>
  ) => (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
          {label}
        </span>
        <button
          type="button"
          onClick={() => {
            setDrafts(prev => [
              ...prev,
              {
                id: 'phys-' + Date.now() + '-' + Math.floor(Math.random() * 999),
                qty: 1,
                title: '',
                imageUrl: SAT_AM_SHOP_LOGO_URL,
                linkedKey: ''
              }
            ]);
            if (setIsDirty) setIsDirty(true);
          }}
          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-zinc-700 text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Physical Item
        </button>
      </div>

      {drafts.length === 0 ? (
        <p className="text-[10px] font-bold text-zinc-500 italic">
          No physical items added for this rank (100% Digital Prize Delivery — zero shipping claim needed).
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

                <button
                  type="button"
                  onClick={() => setDrafts(prev => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                  title="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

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
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-amber-200 cursor-pointer max-w-[240px]"
                  >
                    <option value="">🛍️ Auto-Fill from Shopify...</option>
                    {shopifyMerchOpts.map(sp => (
                      <option key={sp.optionKey} value={sp.optionKey}>
                        {sp.title} {sp.priceLabel ? `(${sp.priceLabel})` : ''}
                      </option>
                    ))}
                  </select>
                )}

                <label className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  {isUploadingThis ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3 h-3 text-[#fe9a00]" />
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

  const totalPhysicalCount =
    rank1PhysDrafts.filter(d => d.title.trim()).length +
    rank2PhysDrafts.filter(d => d.title.trim()).length;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-5xl animate-fade-in space-y-6">
      {/* FULL 1:1 "SEE ALL PRIZES (#1 - #5)" POPUP PREVIEW MODAL */}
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
                              const isBox =
                                String(item.linkedStoreProductId || '').startsWith('hype_box_') ||
                                item.imageUrl === HYPE_BOX_ICON_URL;
                              const hasCustomBoxArt =
                                isBox &&
                                Boolean(item.imageUrl) &&
                                item.imageUrl !== HYPE_BOX_ICON_URL;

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
                                      <div className="w-full h-full bg-gradient-to-br from-amber-950/50 via-[#080705] to-black flex items-center justify-center p-3">
                                        <div
                                          style={{
                                            backgroundImage:
                                              'linear-gradient(125deg, #ca8a04 0%, #facc15 25%, #fef9c3 50%, #eab308 75%, #a16207 100%)'
                                          }}
                                          className="relative w-16 h-16 rounded-2xl p-[2px] shadow-[0_0_24px_rgba(250,204,21,0.48)] shrink-0"
                                        >
                                          <div className="w-full h-full rounded-[14px] bg-[#080705] flex items-center justify-center relative overflow-hidden">
                                            {hasCustomBoxArt && (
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
              Pick Preexisting Hype Boxes, AM Bundles &amp; Booster Packs — plus optional Physical Merch whenever needed.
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

      {/* CARD 1: MONTHLY PRIZE SETUP + LIVE LEADERBOARD PREVIEW */}
      <div className="bg-black border-2 border-[#fe9a00]/70 rounded-2xl p-5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#fe9a00]" /> Step 1 — Monthly Prize Lineup (Ranks #1 – #5)
            </span>

            <button
              type="button"
              onClick={applyDigitalOnlyMonthlyPreset}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-400/50 text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3 h-3" /> 1-Click Load Digital-Only Lineup (3x/2x/1x Packs + NOV26 Codes)
            </button>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950 border border-amber-500/40 cursor-pointer shrink-0">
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

        {/* ===================================================================
            SECTION A: DIGITAL PRIZES, AM BUNDLES, BOOSTER PACKS & HYPE BOXES
        =================================================================== */}
        <div className="bg-zinc-950 border-2 border-yellow-400/45 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-yellow-300 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-yellow-300" /> A. Digital Prizes, Preexisting Hype Boxes &amp; Store Promo Codes
              </span>
              <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
                Delivered automatically to winners&apos; Profiles &amp; private Voucher Wallets — pick any preexisting Hype Box or auto-sync per rank.
              </p>
            </div>

            <div className="w-full sm:w-64 shrink-0">
              <label className="block text-[8.5px] font-black uppercase text-sky-300 mb-1">
                🃏 Active Booster Pack Set for Packs Below
              </label>
              <select
                value={schemePackId}
                onChange={e => {
                  setSchemePackId(e.target.value);
                  if (setIsDirty) setIsDirty(true);
                }}
                className="w-full bg-black border border-sky-400/50 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                {boosterPacks.length === 0 ? (
                  <option value="">No Booster Packs Found</option>
                ) : (
                  boosterPacks.map(bp => (
                    <option key={bp.id} value={String(bp.id)}>
                      {bp.title} ({bp.cards_per_pack || 4} Cards)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* 1ST PLACE DIGITAL CARD */}
            <div className="bg-black border border-yellow-400/60 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black uppercase text-yellow-300 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 fill-yellow-300" /> 🥇 1st Place Digital Package
                </span>
                <span className="text-[8.5px] font-black uppercase px-2 py-0.5 rounded bg-yellow-300 text-black">
                  Rank #1
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Included AM Bundle
                  </label>
                  <select
                    value={rank1BundleId}
                    onChange={e => {
                      setRank1BundleId(e.target.value);
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <option value="">-- No AM Bundle --</option>
                    {storeBundles.map(b => (
                      <option key={b.id} value={String(b.id)}>
                        {b.is_starter_bundle ? '👑 ' : '📦 '}
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[8.5px] font-black uppercase text-sky-300 mb-1">
                    Booster Packs
                  </label>
                  <select
                    value={rank1PackQty}
                    onChange={e => {
                      setRank1PackQty(Number(e.target.value));
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="w-full bg-zinc-950 border border-sky-400/50 rounded-lg px-2.5 py-2 text-xs font-black text-sky-200 cursor-pointer"
                  >
                    {[0, 1, 2, 3, 4, 5].map(n => (
                      <option key={n} value={n}>
                        {n === 0 ? '0x Packs' : `${n}x Booster Pack${n > 1 ? 's' : ''}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                  1st Place Hype Box (Pick Preexisting or Auto-Sync)
                </label>
                {renderHypeBoxDropdown(rank1BoxSelection, setRank1BoxSelection, 'ultra')}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-emerald-300 mb-1">
                    Store Promo Code (20% Off)
                  </label>
                  <input
                    type="text"
                    value={rank1Code}
                    onChange={e => setRank1Code(e.target.value.trim())}
                    placeholder="NOV26manga20"
                    className="w-full bg-zinc-950 border border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs font-mono font-black text-emerald-300"
                  />
                </div>
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Public Discount Badge
                  </label>
                  <input
                    type="text"
                    value={rank1Label}
                    onChange={e => setRank1Label(e.target.value)}
                    placeholder="20% OFF SHOP CODE"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-[#fe9a00]"
                  />
                </div>
              </div>
            </div>

            {/* 2ND PLACE DIGITAL CARD */}
            <div className="bg-black border border-zinc-700 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black uppercase text-zinc-100 flex items-center gap-1.5">
                  🥈 2nd Place Digital Package
                </span>
                <span className="text-[8.5px] font-black uppercase px-2 py-0.5 rounded bg-zinc-800 text-zinc-200">
                  Rank #2
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Included AM Bundle
                  </label>
                  <select
                    value={rank2BundleId}
                    onChange={e => {
                      setRank2BundleId(e.target.value);
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <option value="">-- No AM Bundle --</option>
                    {storeBundles.map(b => (
                      <option key={b.id} value={String(b.id)}>
                        {b.is_starter_bundle ? '👑 ' : '📦 '}
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[8.5px] font-black uppercase text-sky-300 mb-1">
                    Booster Packs
                  </label>
                  <select
                    value={rank2PackQty}
                    onChange={e => {
                      setRank2PackQty(Number(e.target.value));
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="w-full bg-zinc-950 border border-sky-400/50 rounded-lg px-2.5 py-2 text-xs font-black text-sky-200 cursor-pointer"
                  >
                    {[0, 1, 2, 3, 4, 5].map(n => (
                      <option key={n} value={n}>
                        {n === 0 ? '0x Packs' : `${n}x Booster Pack${n > 1 ? 's' : ''}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                  2nd Place Hype Box (Pick Preexisting or Auto-Sync)
                </label>
                {renderHypeBoxDropdown(rank2BoxSelection, setRank2BoxSelection, 'ultra')}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-emerald-300 mb-1">
                    Store Promo Code (15% Off)
                  </label>
                  <input
                    type="text"
                    value={rank2Code}
                    onChange={e => setRank2Code(e.target.value.trim())}
                    placeholder="NOV26flame15"
                    className="w-full bg-zinc-950 border border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs font-mono font-black text-emerald-300"
                  />
                </div>
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Public Discount Badge
                  </label>
                  <input
                    type="text"
                    value={rank2Label}
                    onChange={e => setRank2Label(e.target.value)}
                    placeholder="15% OFF SHOP CODE"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-[#fe9a00]"
                  />
                </div>
              </div>
            </div>

            {/* 3RD PLACE DIGITAL CARD */}
            <div className="bg-black border border-amber-500/40 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black uppercase text-amber-300 flex items-center gap-1.5">
                  🥉 3rd Place Digital Package
                </span>
                <span className="text-[8.5px] font-black uppercase px-2 py-0.5 rounded bg-amber-950 text-amber-200 border border-amber-500/40">
                  Rank #3
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                    3rd Place Hype Box (Preexisting or Auto-Sync)
                  </label>
                  {renderHypeBoxDropdown(rank3BoxSelection, setRank3BoxSelection, 'random')}
                </div>

                <div>
                  <label className="block text-[8.5px] font-black uppercase text-sky-300 mb-1">
                    Booster Packs
                  </label>
                  <select
                    value={rank3PackQty}
                    onChange={e => {
                      setRank3PackQty(Number(e.target.value));
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="w-full bg-zinc-950 border border-sky-400/50 rounded-lg px-2.5 py-2 text-xs font-black text-sky-200 cursor-pointer"
                  >
                    {[0, 1, 2, 3].map(n => (
                      <option key={n} value={n}>
                        {n === 0 ? '0x Packs' : `${n}x Booster Pack${n > 1 ? 's' : ''}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-emerald-300 mb-1">
                    Store Promo Code (10% Off)
                  </label>
                  <input
                    type="text"
                    value={rank3Code}
                    onChange={e => setRank3Code(e.target.value.trim())}
                    placeholder="NOV26hype10"
                    className="w-full bg-zinc-950 border border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs font-mono font-black text-emerald-300"
                  />
                </div>
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Public Discount Badge
                  </label>
                  <input
                    type="text"
                    value={rank3Label}
                    onChange={e => setRank3Label(e.target.value)}
                    placeholder="10% OFF SHOP CODE"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-[#fe9a00]"
                  />
                </div>
              </div>
            </div>

            {/* 4TH & 5TH PLACE DIGITAL CARD */}
            <div className="bg-black border border-zinc-800 rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black uppercase text-[#fe9a00] flex items-center gap-1.5">
                    🏅 4th &amp; 5th Place Digital Package
                  </span>
                  <span className="text-[8.5px] font-black uppercase px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-zinc-700">
                    Ranks #4 &amp; #5
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                      4th &amp; 5th Place Hype Box (Preexisting or Auto-Sync)
                    </label>
                    {renderHypeBoxDropdown(rank45BoxSelection, setRank45BoxSelection, 'random')}
                  </div>

                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-sky-300 mb-1">
                      Optional Packs
                    </label>
                    <select
                      value={rank45PackQty}
                      onChange={e => {
                        setRank45PackQty(Number(e.target.value));
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-black text-zinc-200 cursor-pointer"
                    >
                      {[0, 1, 2].map(n => (
                        <option key={n} value={n}>
                          {n === 0 ? '0x Packs' : `${n}x Booster Pack${n > 1 ? 's' : ''}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <p className="text-[9.5px] font-bold text-zinc-500 pt-1">
                Both #4 and #5 Super Fans automatically receive their own unsealable Hype Box drop at month-end.
              </p>
            </div>
          </div>
        </div>

        {/* ===================================================================
            SECTION B: OPTIONAL PHYSICAL MERCH (VISUALLY SEPARATED FOR NEXT MONTH!)
        =================================================================== */}
        <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#fe9a00]" /> B. Optional Physical Merch Add-Ons (Shopify Auto-Fill &amp; Custom Photos)
              </span>
              <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
                {totalPhysicalCount === 0
                  ? '✓ Currently set to Digital-Only Month (0 physical items). Click "+ Add Physical Item" anytime next month to include Shopify or custom merch!'
                  : `${totalPhysicalCount} physical merch item(s) active across #1 & #2 (Winners submit shipping claim; winner covers shipping).`}
              </p>
            </div>

            {totalPhysicalCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRank1PhysDrafts([]);
                  setRank2PhysDrafts([]);
                  if (setIsDirty) setIsDirty(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-red-950 text-zinc-300 hover:text-red-200 border border-zinc-700 hover:border-red-500/50 text-[9px] font-black uppercase tracking-wider cursor-pointer shrink-0"
              >
                Clear Physical Items (Digital-Only Month)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3">
            {renderPhysDraftList(
              '🥇 1st Place Physical Merch (Optional — Winner covers shipping)',
              rank1PhysDrafts,
              setRank1PhysDrafts
            )}
            {renderPhysDraftList(
              '🥈 2nd Place Physical Merch (Optional — Winner covers shipping)',
              rank2PhysDrafts,
              setRank2PhysDrafts
            )}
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
                      {(pRank1.prizeItems || []).slice(0, 3).map((it, idx) => {
                        const isMiniBox =
                          String(it.linkedStoreProductId || '').startsWith('hype_box_') ||
                          it.imageUrl === HYPE_BOX_ICON_URL;
                        return (
                          <div
                            key={idx}
                            className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                              isMiniBox
                                ? 'bg-[#080705] border border-yellow-400/80 shadow-[0_0_10px_rgba(250,204,21,0.35)]'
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
                      {(pRank2.prizeItems || []).slice(0, 3).map((it, idx) => {
                        const isMiniBox =
                          String(it.linkedStoreProductId || '').startsWith('hype_box_') ||
                          it.imageUrl === HYPE_BOX_ICON_URL;
                        return (
                          <div
                            key={idx}
                            className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                              isMiniBox
                                ? 'bg-[#080705] border border-yellow-400/80 shadow-[0_0_10px_rgba(250,204,21,0.35)]'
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
                    <p className="text-[10.5px] font-bold text-zinc-200 line-clamp-2 leading-snug">
                      {pRank2.title}
                    </p>
                  </div>
                )}

                {pRank3 && (
                  <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 hover:border-[#fe9a00]/60 p-3 transition-colors flex flex-col justify-between space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-amber-400">
                        <Gift className="w-3 h-3" /> #3 Super Fan
                      </span>
                      {pRank3.storeDiscountLabel && (
                        <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-[#fe9a00] border border-[#fe9a00]/40">
                          {pRank3.storeDiscountLabel.replace(' SHOP CODE', '')}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] font-bold text-zinc-300 leading-snug line-clamp-2">
                      {pRank3.title}
                    </p>
                  </div>
                )}

                {pRank4 && (
                  <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 hover:border-[#fe9a00]/60 p-3 transition-colors flex flex-col justify-between space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-[#fe9a00]">
                        <Gift className="w-3 h-3" /> #4 &amp; #5 Super Fans
                      </span>
                    </div>
                    <p className="text-[10.5px] font-bold text-zinc-300 leading-snug line-clamp-2">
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