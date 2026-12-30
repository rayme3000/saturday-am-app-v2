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