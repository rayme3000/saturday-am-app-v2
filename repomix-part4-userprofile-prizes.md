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
- Only files matching these patterns are included: src/VirtualProfile/UserProfile.tsx, src/AmCommandCenter/LeaderboardPrizeManager.tsx
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    LeaderboardPrizeManager.tsx
  VirtualProfile/
    UserProfile.tsx
```

# Files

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
