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
import { HypeBoxDeliveryReportCard } from './HypeBoxDeliveryReportCard';
import {
  useDesignatedSingleCardWrappers,
  pickSingleCardWrapperForRarity
} from '../Components/BundleVisualShowcase';

// Keep 3D Tankōbons hidden & unpullable until official public unveil
const SHOW_TANKOBON_OPTIONS = false;

const DEFAULT_WRAPPER_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const HYPE_ICON_FULL_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const DEFAULT_MERCH_STORE_URL = 'https://shopsaturdayam.com';

// Per-user RNG Guaranteed Slot Tokens (resolved fresh on unseal in claim_hype_box_inbox_item!)
const RNG_CARD_COMMON_RARE = '__RNG_COMMON_RARE__';
const RNG_CARD_ULTRA_RARE = '__RNG_ULTRA_RARE__';
const RNG_AVATAR_EXCLUSIVE = '__RNG_AVATAR__';

const parsePackSelectionToken = (rawToken: string): { packId: string; forceUltraSlot4: boolean } => {
  const str = String(rawToken || '').trim();
  if (str.toLowerCase().endsWith('::ultra')) {
    return { packId: str.slice(0, -'::ultra'.length), forceUltraSlot4: true };
  }
  return { packId: str, forceUltraSlot4: false };
};

const CREATOR_ROLES = new Set([
  'creator',
  'core_creator',
  'influencer',
  'staff',
  'admin',
  'moderator'
]);

const SKIN_OPTIONS = [
  {
    id: 'holiday' as const,
    label: '✦ Special Gift',
    badge: '✦ SPECIAL GIFT HYPE BOX'
  },
  {
    id: 'contest' as const,
    label: '🏆 Contest Prize',
    badge: '🏆 CHAMPION PRIZE HYPE BOX'
  },
  {
    id: 'maintenance' as const,
    label: '⚡ Update Thank-You',
    badge: '⚡ THANK-YOU HYPE BOX'
  },
  {
    id: 'creator' as const,
    label: '👑 VIP Vault Drop',
    badge: '✦ VIP VAULT HYPE BOX'
  }
];

type PoolCatKey = 'cards' | 'avatars' | 'skins' | 'hypes';
type RarityOddKey = 'odds_common' | 'odds_rare' | 'odds_ultra_rare';
type AddItemType = 'hypes' | 'pack' | 'skin' | 'avatar' | 'card' | 'promo';

function isPlayableNonMysteryCard(c: any): boolean {
  if (!c || c.is_active === false || c.is_secret_preview === true) return false;
  if (c.teaser_label && String(c.teaser_label).trim() !== '') return false;
  const nm = String(c.name || '').trim().toLowerCase();
  if (
    !nm ||
    nm === '???' ||
    nm.includes('mystery') ||
    nm.includes('placeholder') ||
    nm.includes('coming soon')
  ) {
    return false;
  }
  if (String(c.set_name || '').trim().toLowerCase() === 'unassigned vault') return false;
  const hasArt =
    Boolean(String(c.front_image_url || '').trim()) ||
    Boolean(String(c.popout_layer_url || '').trim()) ||
    (Array.isArray(c.layers) && c.layers.length > 0);
  return hasArt;
}

function isoToLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function localDatetimeInputToIso(localVal: string): string | null {
  if (!localVal || !localVal.trim()) return null;
  const d = new Date(localVal);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function buildFutureLocalInput(daysFromNow: number): string {
  const d = new Date(Date.now() + daysFromNow * 86400 * 1000);
  d.setHours(23, 59, 0, 0);
  return isoToLocalDatetimeInput(d.toISOString());
}

function autoBalancePercentages<K extends string>(
  current: Record<K, number>,
  activeKeys: K[],
  changedKey: K,
  rawNextVal: number
): Record<K, number> {
  const out = { ...current };
  for (const k of Object.keys(out) as K[]) {
    if (!activeKeys.includes(k)) {
      out[k] = 0;
    }
  }

  if (activeKeys.length === 0) return out;
  if (activeKeys.length === 1) {
    out[activeKeys[0]] = 100;
    return out;
  }

  const clamped = Math.max(0, Math.min(100, Math.round(Number(rawNextVal) || 0)));
  out[changedKey] = clamped;

  const otherKeys = activeKeys.filter(k => k !== changedKey);
  const remainder = 100 - clamped;

  const prevOtherSum = otherKeys.reduce(
    (sum, k) => sum + Math.max(0, Number(current[k] || 0)),
    0
  );

  let allocated = 0;
  otherKeys.forEach((k, idx) => {
    if (idx === otherKeys.length - 1) {
      out[k] = Math.max(0, remainder - allocated);
    } else {
      const share =
        prevOtherSum > 0
          ? Math.round((Math.max(0, Number(current[k] || 0)) / prevOtherSum) * remainder)
          : Math.round(remainder / otherKeys.length);
      const safeShare = Math.max(0, Math.min(remainder - allocated, share));
      out[k] = safeShare;
      allocated += safeShare;
    }
  });

  return out;
}

function rebalanceActivePoolCategories(
  flags: Record<PoolCatKey, boolean>,
  curWeights: Record<PoolCatKey, number>
): Record<PoolCatKey, number> {
  const activeKeys = (['cards', 'avatars', 'skins', 'hypes'] as PoolCatKey[]).filter(
    k => flags[k]
  );
  const zeroed: Record<PoolCatKey, number> = { cards: 0, avatars: 0, skins: 0, hypes: 0 };

  if (activeKeys.length === 0) return zeroed;
  if (activeKeys.length === 1) {
    zeroed[activeKeys[0]] = 100;
    return zeroed;
  }

  const raw: Record<PoolCatKey, number> = { ...zeroed };
  activeKeys.forEach(k => {
    const existing = Math.max(0, Number(curWeights[k] || 0));
    raw[k] =
      existing > 0
        ? existing
        : k === 'skins'
        ? 10
        : k === 'hypes'
        ? 25
        : k === 'avatars'
        ? 25
        : 50;
  });

  const sum = activeKeys.reduce((acc, k) => acc + raw[k], 0);
  if (sum <= 0) {
    const even = Math.floor(100 / activeKeys.length);
    activeKeys.forEach((k, i) => {
      zeroed[k] = i === 0 ? 100 - even * (activeKeys.length - 1) : even;
    });
    return zeroed;
  }

  let running = 0;
  activeKeys.forEach((k, idx) => {
    if (idx === activeKeys.length - 1) {
      zeroed[k] = Math.max(0, 100 - running);
    } else {
      const scaled = Math.round((raw[k] / sum) * 100);
      zeroed[k] = scaled;
      running += scaled;
    }
  });
  return zeroed;
}

const CompactCrateBadge: React.FC<{
  customArtUrl?: string | null;
}> = ({ customArtUrl }) => {
  return (
    <div
      style={{
        backgroundImage:
          'linear-gradient(125deg, #ca8a04 0%, #facc15 25%, #fef9c3 50%, #eab308 75%, #a16207 100%)'
      }}
      className="relative w-12 h-12 rounded-2xl p-[2px] shadow-[0_0_18px_rgba(250,204,21,0.42)] shrink-0"
    >
      <div className="w-full h-full rounded-[14px] bg-[#080705] flex items-center justify-center relative overflow-hidden">
        {customArtUrl && (
          <img
            src={customArtUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2.5 h-[2px] rounded-r-full bg-gradient-to-r from-amber-400 to-yellow-200 shadow-[0_0_6px_#facc15]" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-[2px] rounded-l-full bg-gradient-to-l from-amber-400 to-yellow-200 shadow-[0_0_6px_#facc15]" />
        <div className="relative z-10 -translate-y-0.5">
          <GoldHypeFlameEmblem sizeClass="w-7 h-7" />
        </div>
      </div>
    </div>
  );
};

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

export const HypeBoxStudioTab: React.FC<{
  Dropzone?: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) => {
  const designatedWrappers = useDesignatedSingleCardWrappers();
  const [cards, setCards] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [hypeBoxes, setHypeBoxes] = useState<any[]>([]);
  const [vaultAvatars, setVaultAvatars] = useState<any[]>([]);
  const [vaultSkins, setVaultSkins] = useState<any[]>([]);
  const [deployTarget, setDeployTarget] = useState<VaultDeployTarget | null>(null);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [creatorIds, setCreatorIds] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [savingWrapperToLib, setSavingWrapperToLib] = useState(false);
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);

  // Unified Guaranteed Item Adder bar state
  const [activeAddType, setActiveAddType] = useState<AddItemType>('hypes');
  const [draftHypesToAdd, setDraftHypesToAdd] = useState<number>(10);
  const [pickPackId, setPickPackId] = useState('');
  const [pickCardId, setPickCardId] = useState('');
  const [pickSkinUrl, setPickSkinUrl] = useState('');
  const [pickAvatarUrl, setPickAvatarUrl] = useState('');
  const [draftPromoCode, setDraftPromoCode] = useState('');
  const [draftPromoLabel, setDraftPromoLabel] = useState('20% Off Saturday AM Store');
  const [draftPromoUrl, setDraftPromoUrl] = useState(DEFAULT_MERCH_STORE_URL);

  const [boxForm, setBoxForm] = useState<BoxFormState>({
    title: '🎆 Happy New Year 2027 from Saturday AM!',
    subtitle: 'New Year Gift Drop',
    sender_message:
      'Happy New Year! Thank you for reading Saturday AM — unseal your golden Hype Box below to claim your rewards!',
    box_skin: 'holiday',
    custom_box_image_url: '',
    single_card_wrapper_url: '',
    expiration_mode: 'exact_date',
    claim_expires_local: buildFutureLocalInput(14),
    selected_pack_ids: [],
    selected_card_ids: [],
    selected_skin_urls: [],
    selected_avatar_urls: [],
    selected_book_ids: [],
    fixed_vaulted_hypes: 0,
    fixed_discount_code: '',
    fixed_discount_label: 'VIP Store Promo Code',
    discount_shop_url: DEFAULT_MERCH_STORE_URL,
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
    pool_hypes_min: 5,
    pool_hypes_max: 15,
    pool_card_set_name: '',
    odds_common: 80,
    odds_rare: 20,
    odds_ultra_rare: 0
  });

  // Send Drop Modal State
  const [dispatchBoxTarget, setDispatchBoxTarget] = useState<any | null>(null);
  const [dispatchAudience, setDispatchAudience] = useState<
    | 'specific_user'
    | 'all_free'
    | 'all_plus'
    | 'all_plus_and_creators'
    | 'all_creators'
    | 'all_users'
  >('specific_user');
  const [giveawayPreview, setGiveawayPreview] = useState<any | null>(null);
  const [giveawayBusy, setGiveawayBusy] = useState<boolean>(false);
  const [dispatchFilter, setDispatchFilter] = useState<'all' | 'creators' | 'users'>('all');
  const [dispatchUserQuery, setDispatchUserQuery] = useState('');
  const [dispatchUserResults, setDispatchUserResults] = useState<any[]>([]);
  const [dispatchPickedUsers, setDispatchPickedUsers] = useState<any[]>([]);
  const [dispatchExpiryMode, setDispatchExpiryMode] = useState<
    'use_box_default' | 'custom_date' | 'relative_days' | 'never'
  >('use_box_default');
  const [dispatchCustomLocalDate, setDispatchCustomLocalDate] = useState<string>('');
  const [dispatchExpiresDays, setDispatchExpiresDays] = useState<number>(30);
  const [dispatchBusy, setDispatchBusy] = useState(false);
  const [dispatchTestBusy, setDispatchTestBusy] = useState(false);

  // Admin Test Open Simulation State
  const [testOpenBox, setTestOpenBox] = useState<any | null>(null);
  const [testStage, setTestStage] = useState<'sealed' | 'charging' | 'bursting' | 'revealed'>(
    'sealed'
  );
  const [testSfxMuted, setTestSfxMuted] = useState<boolean>(hypeBoxSfx.muted);
  const [testRewards, setTestRewards] = useState<any[]>([]);
  const [testRippedIndices, setTestRippedIndices] = useState<Set<number>>(new Set());
  const [testCopiedCode, setTestCopiedCode] = useState<string | null>(null);
  const [testNestedPack, setTestNestedPack] = useState<{
    rewardIndex: number;
    title: string;
    wrapper: string;
    pulls: TradingCardItem[];
    pool: TradingCardItem[];
    dupeHypesCommon: number;
    dupeHypesRare: number;
    dupeHypesUltra: number;
  } | null>(null);

  const fetchVaultData = useCallback(async () => {
    const [
      { data: authData },
      { data: cData },
      { data: pData },
      { data: avData },
      { data: skData },
      { data: profCreators },
      { data: seriesCreators }
    ] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('trading_cards').select('*').order('created_at', { ascending: false }),
      supabase.from('trading_card_packs').select('*').order('created_at', { ascending: false }),
      supabase.from('avatars').select('*').order('created_at', { ascending: false }),
      supabase.from('card_skins').select('*').order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('id, username, email, role, is_admin, linked_creator_name'),
      supabase.from('series_creators').select('name, email')
    ]);

    setCurrentUserId(authData?.user?.id ?? null);

    const creatorEmails = new Set(
      (seriesCreators || [])
        .map((c: any) => String(c.email || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const creatorNames = new Set(
      (seriesCreators || [])
        .map((c: any) => String(c.name || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const ids = new Set<string>();
    (profCreators || []).forEach((p: any) => {
      const role = String(p.role || '').trim().toLowerCase();
      const email = String(p.email || '').trim().toLowerCase();
      const uname = String(p.username || '').trim().toLowerCase();
      const linked = String(p.linked_creator_name || '').trim().toLowerCase();
      if (
        Boolean(p.is_admin) ||
        CREATOR_ROLES.has(role) ||
        Boolean(linked) ||
        creatorEmails.has(email) ||
        creatorNames.has(uname)
      ) {
        ids.add(String(p.id));
      }
    });
    setCreatorIds(Array.from(ids));

    if (cData) setCards(cData.filter(isPlayableNonMysteryCard));
    if (pData) setPacks(pData.filter((p: any) => p.is_active !== false));
    if (avData) setVaultAvatars(avData.filter((a: any) => !a.is_free_starter));
    if (skData) {
      setVaultSkins(
        skData.filter((s: any) => s.is_active !== false && !s.is_default_skin && s.image_url)
      );
    }

    try {
      const { data: hbData } = await supabase
        .from('collectable_hype_boxes')
        .select('*')
        .order('created_at', { ascending: false });
      if (hbData) setHypeBoxes(hbData);
    } catch {}
  }, []);

  useEffect(() => {
    fetchVaultData();
  }, [fetchVaultData]);

  const distinctCardSets = Array.from(
    new Set(cards.map(c => String(c.set_name || '').trim()).filter(Boolean))
  );

  const handleSaveSingleWrapperToLibrary = async (rawWrapperUrl: string, customName?: string) => {
    const { cleanUrl } = parseWrapperUrlCrop(rawWrapperUrl);
    if (!cleanUrl) return;
    const title =
      customName ||
      window
        .prompt('Name this Foil Wrapper in your Library:', `${boxForm.title || 'Single Card'} Wrapper`)
        ?.trim();
    if (!title) return;
    setSavingWrapperToLib(true);
    try {
      await saveGraphicAssetRecord({
        title,
        category: 'foil_wrapper',
        image_url: cleanUrl
      });
      alert(`Saved "${title}" to your Foil Wrapper Library!`);
    } finally {
      setSavingWrapperToLib(false);
    }
  };

  const handleTogglePoolCategory = (cat: PoolCatKey, checked: boolean) => {
    setBoxForm(prev => {
      const nextFlags: Record<PoolCatKey, boolean> = {
        cards: cat === 'cards' ? checked : prev.pool_include_cards,
        avatars: cat === 'avatars' ? checked : prev.pool_include_avatars,
        skins: cat === 'skins' ? checked : prev.pool_include_skins,
        hypes: cat === 'hypes' ? checked : prev.pool_include_hypes
      };

      const rebalanced = rebalanceActivePoolCategories(nextFlags, {
        cards: prev.pool_weight_cards,
        avatars: prev.pool_weight_avatars,
        skins: prev.pool_weight_skins,
        hypes: prev.pool_weight_hypes
      });

      return {
        ...prev,
        pool_include_cards: nextFlags.cards,
        pool_include_avatars: nextFlags.avatars,
        pool_include_skins: nextFlags.skins,
        pool_include_hypes: nextFlags.hypes,
        pool_weight_cards: rebalanced.cards,
        pool_weight_avatars: rebalanced.avatars,
        pool_weight_skins: rebalanced.skins,
        pool_weight_hypes: rebalanced.hypes
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleChangeCategoryWeight = (changedCat: PoolCatKey, rawNextVal: number) => {
    setBoxForm(prev => {
      const flags: Record<PoolCatKey, boolean> = {
        cards: prev.pool_include_cards,
        avatars: prev.pool_include_avatars,
        skins: prev.pool_include_skins,
        hypes: prev.pool_include_hypes
      };
      const activeKeys = (['cards', 'avatars', 'skins', 'hypes'] as PoolCatKey[]).filter(
        k => flags[k]
      );
      const balanced = autoBalancePercentages<PoolCatKey>(
        {
          cards: prev.pool_weight_cards,
          avatars: prev.pool_weight_avatars,
          skins: prev.pool_weight_skins,
          hypes: prev.pool_weight_hypes
        },
        activeKeys,
        changedCat,
        rawNextVal
      );

      return {
        ...prev,
        pool_weight_cards: balanced.cards,
        pool_weight_avatars: balanced.avatars,
        pool_weight_skins: balanced.skins,
        pool_weight_hypes: balanced.hypes
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleSplitCategoryWeightsEvenly = () => {
    setBoxForm(prev => {
      const rebalanced = rebalanceActivePoolCategories(
        {
          cards: prev.pool_include_cards,
          avatars: prev.pool_include_avatars,
          skins: prev.pool_include_skins,
          hypes: prev.pool_include_hypes
        },
        { cards: 0, avatars: 0, skins: 0, hypes: 0 }
      );
      return {
        ...prev,
        pool_weight_cards: rebalanced.cards,
        pool_weight_avatars: rebalanced.avatars,
        pool_weight_skins: rebalanced.skins,
        pool_weight_hypes: rebalanced.hypes
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleChangeRarityOdd = (changedKey: RarityOddKey, rawNextVal: number) => {
    setBoxForm(prev => {
      const balanced = autoBalancePercentages<RarityOddKey>(
        {
          odds_common: prev.odds_common,
          odds_rare: prev.odds_rare,
          odds_ultra_rare: prev.odds_ultra_rare
        },
        ['odds_common', 'odds_rare', 'odds_ultra_rare'],
        changedKey,
        rawNextVal
      );
      return {
        ...prev,
        odds_common: balanced.odds_common,
        odds_rare: balanced.odds_rare,
        odds_ultra_rare: balanced.odds_ultra_rare
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleAddGuaranteedItemToBox = () => {
    if (activeAddType === 'hypes') {
      const amt = Math.max(1, Math.round(Number(draftHypesToAdd) || 0));
      setBoxForm(prev => ({
        ...prev,
        fixed_vaulted_hypes: Math.min(5000, Number(prev.fixed_vaulted_hypes || 0) + amt)
      }));
    } else if (activeAddType === 'pack' && pickPackId) {
      setBoxForm(prev => ({
        ...prev,
        selected_pack_ids: [...prev.selected_pack_ids, pickPackId]
      }));
      setPickPackId('');
    } else if (activeAddType === 'skin' && pickSkinUrl) {
      if (!boxForm.selected_skin_urls.includes(pickSkinUrl)) {
        setBoxForm(prev => ({
          ...prev,
          selected_skin_urls: [...prev.selected_skin_urls, pickSkinUrl]
        }));
      }
      setPickSkinUrl('');
    } else if (activeAddType === 'avatar' && pickAvatarUrl) {
      if (
        pickAvatarUrl === RNG_AVATAR_EXCLUSIVE ||
        !boxForm.selected_avatar_urls.includes(pickAvatarUrl)
      ) {
        setBoxForm(prev => ({
          ...prev,
          selected_avatar_urls: [...prev.selected_avatar_urls, pickAvatarUrl]
        }));
      }
      if (pickAvatarUrl !== RNG_AVATAR_EXCLUSIVE) {
        setPickAvatarUrl('');
      }
    } else if (activeAddType === 'card' && pickCardId) {
      setBoxForm(prev => ({
        ...prev,
        selected_card_ids: [...prev.selected_card_ids, pickCardId]
      }));
      if (pickCardId !== RNG_CARD_COMMON_RARE && pickCardId !== RNG_CARD_ULTRA_RARE) {
        setPickCardId('');
      }
    } else if (activeAddType === 'promo' && draftPromoCode.trim()) {
      setBoxForm(prev => ({
        ...prev,
        fixed_discount_code: draftPromoCode.trim(),
        fixed_discount_label: draftPromoLabel.trim() || 'VIP Store Promo Code',
        discount_shop_url: draftPromoUrl.trim() || DEFAULT_MERCH_STORE_URL
      }));
      setDraftPromoCode('');
    }
    if (setIsDirty) setIsDirty(true);
  };
  const applyPreset = (
    preset:
      | 'new_year_free'
      | 'new_year_plus'
      | 'contest_1_2_ultra'
      | 'contest_3_random_10'
      | 'contest_4_5'
      | 'downtime'
  ) => {
    if (preset === 'contest_1_2_ultra') {
      setBoxForm(prev => ({
        ...prev,
        title: '🏆 Champion Ultra Rare Hype Box (1st & 2nd Place)',
        subtitle: 'Guaranteed Ultra Rare 3D Card + 20% Off Store Voucher',
        sender_message:
          'Congrats Champion! Unseal your Golden Contest Hype Box to claim your 20% Off Saturday AM Store Voucher and rip your Guaranteed Ultra Rare 3D Card!',
        box_skin: 'contest',
        expiration_mode: 'exact_date',
        claim_expires_local: buildFutureLocalInput(60),
        selected_pack_ids: [],
        selected_card_ids: [],
        selected_skin_urls: [],
        selected_avatar_urls: [],
        selected_book_ids: [],
        fixed_vaulted_hypes: 0,
        fixed_discount_code: 'NOV26manga20',
        fixed_discount_label: '20% Off Saturday AM Store',
        discount_shop_url: DEFAULT_MERCH_STORE_URL,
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
        odds_ultra_rare: 100
      }));
    } else if (preset === 'contest_3_random_10') {
      setBoxForm(prev => ({
        ...prev,
        title: '🏆 3rd Place Super Fan Hype Box',
        subtitle: '1x Random Vault Item (Normal Odds) + 10% Off Store Voucher',
        sender_message:
          'Congrats on placing #3 on the Monthly Leaderboard! Unseal your Hype Box for a Random Vault Item and your 10% Off Saturday AM Store Voucher!',
        box_skin: 'contest',
        expiration_mode: 'exact_date',
        claim_expires_local: buildFutureLocalInput(60),
        selected_pack_ids: [],
        selected_card_ids: [],
        selected_skin_urls: [],
        selected_avatar_urls: [],
        selected_book_ids: [],
        fixed_vaulted_hypes: 0,
        fixed_discount_code: 'NOV26hype10',
        fixed_discount_label: '10% Off Saturday AM Store',
        discount_shop_url: DEFAULT_MERCH_STORE_URL,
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
        odds_ultra_rare: 5
      }));
    } else if (preset === 'new_year_free') {
      setBoxForm(prev => ({
        ...prev,
        title: '🎆 Happy New Year from Saturday AM!',
        subtitle: 'Free New Year Trading Card Drop',
        sender_message:
          'Happy New Year! Unseal your golden 2027 Hype Box to reveal a free 3D Trading Card!',
        box_skin: 'holiday',
        expiration_mode: 'exact_date',
        claim_expires_local: isoToLocalDatetimeInput('2027-01-15T04:59:59Z'),
        selected_pack_ids: [],
        selected_card_ids: [],
        selected_skin_urls: [],
        selected_avatar_urls: [],
        selected_book_ids: [],
        fixed_vaulted_hypes: 0,
        fixed_discount_code: '',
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
        odds_common: 80,
        odds_rare: 20,
        odds_ultra_rare: 0
      }));
    } else if (preset === 'new_year_plus') {
      setBoxForm(prev => ({
        ...prev,
        title: '🎆 Saturday AM+ PLUS New Year VIP Drop!',
        subtitle: 'Full 4-Card Booster Pack + Bonus Hypes',
        sender_message:
          'Happy New Year, PLUS Member! Enjoy a full 4-Card Booster Pack and bonus Vaulted Hypes to kick off 2027!',
        box_skin: 'holiday',
        expiration_mode: 'exact_date',
        claim_expires_local: isoToLocalDatetimeInput('2027-01-15T04:59:59Z'),
        selected_pack_ids: packs[0]?.id ? [String(packs[0].id)] : [],
        selected_card_ids: [],
        selected_skin_urls: [],
        selected_avatar_urls: [],
        selected_book_ids: [],
        fixed_vaulted_hypes: 5,
        fixed_discount_code: '',
        random_rolls_count: 0,
        pool_include_cards: false,
        pool_include_avatars: false,
        pool_include_skins: false,
        pool_include_hypes: false,
        pool_include_books: false,
        pool_weight_cards: 0,
        pool_weight_avatars: 0,
        pool_weight_skins: 0,
        pool_weight_hypes: 0,
        odds_common: 80,
        odds_rare: 20,
        odds_ultra_rare: 0
      }));
    } else if (preset === 'contest_4_5') {
      setBoxForm(prev => ({
        ...prev,
        title: '🏆 4th & 5th Place Super Fan Hype Box',
        subtitle: '1x Random Vault Item (Normal Odds)',
        sender_message:
          'Congrats on placing Top 5 on the Monthly Leaderboard! Unseal your Golden Contest Hype Box to reveal your Random Vault Item!',
        box_skin: 'contest',
        expiration_mode: 'exact_date',
        claim_expires_local: buildFutureLocalInput(60),
        selected_pack_ids: [],
        selected_card_ids: [],
        selected_skin_urls: [],
        selected_avatar_urls: [],
        selected_book_ids: [],
        fixed_vaulted_hypes: 0,
        fixed_discount_code: '',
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
        odds_ultra_rare: 5
      }));
    } else {
      setBoxForm(prev => ({
        ...prev,
        title: '⚡ Saturday AM Update Thank-You Gift',
        subtitle: 'System Update Care Package',
        sender_message:
          'Thanks for hanging tight during our app update! Claim your bonus Vaulted Hypes inside.',
        box_skin: 'maintenance',
        expiration_mode: 'exact_date',
        claim_expires_local: buildFutureLocalInput(14),
        selected_pack_ids: [],
        selected_card_ids: [],
        selected_skin_urls: [],
        selected_avatar_urls: [],
        selected_book_ids: [],
        fixed_vaulted_hypes: 15,
        fixed_discount_code: '',
        random_rolls_count: 0,
        pool_include_cards: false,
        pool_include_avatars: false,
        pool_include_skins: false,
        pool_include_hypes: false,
        pool_include_books: false,
        pool_weight_cards: 0,
        pool_weight_avatars: 0,
        pool_weight_skins: 0,
        pool_weight_hypes: 0,
        odds_common: 80,
        odds_rare: 20,
        odds_ultra_rare: 0
      }));
    }
    if (setIsDirty) setIsDirty(true);
  };

  const extractUnifiedBoxItems = useCallback((boxOrDraft: any) => {
    const bundle =
      boxOrDraft?.fixed_bundle_items && typeof boxOrDraft.fixed_bundle_items === 'object'
        ? boxOrDraft.fixed_bundle_items
        : {};

    const rawPacks: string[] = Array.isArray(boxOrDraft.selected_pack_ids)
      ? boxOrDraft.selected_pack_ids.filter(Boolean).map(String)
      : Array.isArray(bundle.booster_pack_ids) && bundle.booster_pack_ids.length > 0
      ? bundle.booster_pack_ids.filter(Boolean).map(String)
      : boxOrDraft.fixed_booster_pack_id
      ? [String(boxOrDraft.fixed_booster_pack_id)]
      : [];

    const rawCards: string[] = Array.isArray(boxOrDraft.selected_card_ids)
      ? boxOrDraft.selected_card_ids.filter(Boolean).map(String)
      : Array.isArray(bundle.trading_card_ids) && bundle.trading_card_ids.length > 0
      ? bundle.trading_card_ids.filter(Boolean).map(String)
      : boxOrDraft.fixed_trading_card_id
      ? [String(boxOrDraft.fixed_trading_card_id)]
      : [];

    const skinUrls = Array.from(
      new Set(
        [
          ...(Array.isArray(boxOrDraft.selected_skin_urls) ? boxOrDraft.selected_skin_urls : []),
          ...(Array.isArray(bundle.skin_urls) ? bundle.skin_urls : []),
          boxOrDraft.fixed_skin_url
        ]
          .filter(Boolean)
          .map(String)
      )
    );

    const rawAvatarList: string[] =
      Array.isArray(boxOrDraft.selected_avatar_urls) && boxOrDraft.selected_avatar_urls.length > 0
        ? boxOrDraft.selected_avatar_urls.filter(Boolean).map(String)
        : Array.isArray(bundle.avatar_urls) && bundle.avatar_urls.length > 0
        ? bundle.avatar_urls.filter(Boolean).map(String)
        : boxOrDraft.fixed_avatar_url
        ? [String(boxOrDraft.fixed_avatar_url)]
        : [];
    const seenFixedAvatars = new Set<string>();
    const avatarUrls = rawAvatarList.filter(a => {
      if (a === RNG_AVATAR_EXCLUSIVE) return true;
      if (seenFixedAvatars.has(a)) return false;
      seenFixedAvatars.add(a);
      return true;
    });

    const discountShopUrl = String(
      boxOrDraft.discount_shop_url || bundle.discount_shop_url || DEFAULT_MERCH_STORE_URL
    ).trim();

    return { packIds: rawPacks, cardIds: rawCards, skinUrls, avatarUrls, discountShopUrl };
  }, []);

  const buildSimulatedBoxRewards = useCallback(
    (boxCfg: any) => {
      const list: any[] = [];
      const { packIds, cardIds, skinUrls, avatarUrls, discountShopUrl } =
        extractUnifiedBoxItems(boxCfg);
      const customSingleWrapper = String(boxCfg.single_card_wrapper_url || '').trim();
      const resolveSimSingleWrapper = (cardRarity: string) =>
        customSingleWrapper ||
        pickSingleCardWrapperForRarity(cardRarity, designatedWrappers);

      if (Number(boxCfg.fixed_vaulted_hypes || 0) > 0) {
        list.push({
          reward_type: 'vaulted_hypes',
          title: `+${boxCfg.fixed_vaulted_hypes} Vaulted Hypes`,
          rarity: 'rare'
        });
      }

      if (boxCfg.fixed_discount_code) {
        list.push({
          reward_type: 'discount_code',
          title: boxCfg.fixed_discount_label || 'VIP Store Promo Code',
          code: boxCfg.fixed_discount_code,
          shop_url: discountShopUrl,
          rarity: 'ultra_rare'
        });
      }

      const usedCardIds = new Set<string>(
        cardIds.filter(id => id !== RNG_CARD_COMMON_RARE && id !== RNG_CARD_ULTRA_RARE)
      );
      const usedAvUrls = new Set<string>(
        avatarUrls.filter(u => u !== RNG_AVATAR_EXCLUSIVE)
      );
      const usedSkinUrls = new Set<string>(skinUrls);

      avatarUrls.forEach(url => {
        if (url === RNG_AVATAR_EXCLUSIVE) {
          const avail = vaultAvatars.filter(a => !usedAvUrls.has(a.image_url));
          const pool = avail.length > 0 ? avail : vaultAvatars;
          const chosen = pool[Math.floor(Math.random() * pool.length)];
          if (chosen) {
            usedAvUrls.add(chosen.image_url);
            list.push({
              reward_type: 'avatar',
              title: chosen.name || 'Exclusive Avatar',
              image_url: chosen.image_url,
              rarity: 'rare'
            });
          }
          return;
        }
        const av = vaultAvatars.find(a => a.image_url === url);
        list.push({
          reward_type: 'avatar',
          title: av?.name || 'Exclusive Avatar',
          image_url: url,
          rarity: 'rare'
        });
      });

      skinUrls.forEach(token => {
        const sk = vaultSkins.find(
          s => String(s.image_url) === token || String(s.id) === token
        );
        list.push({
          reward_type: 'card_skin',
          title: sk?.name || 'Hype Card Skin',
          image_url: sk?.image_url || token,
          skinObj: sk || { id: token, name: 'Hype Card Skin', image_url: token },
          rarity: 'ultra_rare'
        });
      });

      cardIds.forEach(cid => {
        let cd: any = null;
        if (cid === RNG_CARD_ULTRA_RARE && cards.length > 0) {
          let pool = cards.filter(
            c => normalizeRarity(c.rarity) === 'ultra_rare' && !usedCardIds.has(String(c.id))
          );
          if (pool.length === 0) {
            pool = cards.filter(c => normalizeRarity(c.rarity) === 'ultra_rare');
          }
          if (pool.length === 0) pool = cards;
          cd = pool[Math.floor(Math.random() * pool.length)];
        } else if (cid === RNG_CARD_COMMON_RARE && cards.length > 0) {
          const targetR: CardRarity = Math.random() < 0.2 ? 'rare' : 'common';
          let pool = cards.filter(
            c => normalizeRarity(c.rarity) === targetR && !usedCardIds.has(String(c.id))
          );
          if (pool.length === 0) {
            pool = cards.filter(
              c =>
                (normalizeRarity(c.rarity) === 'common' ||
                  normalizeRarity(c.rarity) === 'rare') &&
                !usedCardIds.has(String(c.id))
            );
          }
          if (pool.length === 0) pool = cards;
          cd = pool[Math.floor(Math.random() * pool.length)];
        } else {
          cd = cards.find(c => String(c.id) === cid);
        }

        if (cd) {
          usedCardIds.add(String(cd.id));
          const normR = normalizeRarity(cd.rarity);
          list.push({
            reward_type: 'trading_card',
            title: cd.name,
            rarity: normR,
            wrapper_image_url: resolveSimSingleWrapper(normR),
            card: {
              ...cd,
              rarity: normR,
              isDuplicate: false,
              dupeHypesAwarded: normR === 'ultra_rare' ? 2 : normR === 'rare' ? 1 : 0
            }
          });
        }
      });

      const rolls = Math.max(0, Number(boxCfg.random_rolls_count || 0));

      const rawWCards = Math.max(
        0,
        Number(boxCfg.pool_weight_cards ?? (boxCfg.pool_include_cards ? 60 : 0))
      );
      const rawWAvatars = Math.max(
        0,
        Number(boxCfg.pool_weight_avatars ?? (boxCfg.pool_include_avatars ? 30 : 0))
      );
      const rawWSkins = Math.max(
        0,
        Number(boxCfg.pool_weight_skins ?? (boxCfg.pool_include_skins ? 10 : 0))
      );
      const rawWHypes = Math.max(
        0,
        Number(boxCfg.pool_weight_hypes ?? (boxCfg.pool_include_hypes ? 25 : 0))
      );
      const hMin = Math.max(1, Number(boxCfg.pool_hypes_min ?? 5));
      const hMax = Math.max(hMin, Number(boxCfg.pool_hypes_max ?? 15));

      for (let i = 0; i < rolls; i++) {
        const canRollCards = Boolean(boxCfg.pool_include_cards) && cards.length > 0;
        const canRollAvatars =
          Boolean(boxCfg.pool_include_avatars) &&
          vaultAvatars.some(a => !usedAvUrls.has(a.image_url));
        const canRollSkins =
          Boolean(boxCfg.pool_include_skins) &&
          vaultSkins.some(s => !usedSkinUrls.has(s.image_url));
        const canRollHypes = Boolean(boxCfg.pool_include_hypes);

        let effWCards = canRollCards ? rawWCards : 0;
        let effWAvatars = canRollAvatars ? rawWAvatars : 0;
        let effWSkins = canRollSkins ? rawWSkins : 0;
        let effWHypes = canRollHypes ? rawWHypes : 0;
        let totalW = effWCards + effWAvatars + effWSkins + effWHypes;

        if (totalW <= 0) {
          if (canRollAvatars) effWAvatars = 1;
          if (canRollSkins) effWSkins = 1;
          if (canRollHypes) effWHypes = 1;
          if (
            canRollCards ||
            (!canRollAvatars && !canRollSkins && !canRollHypes && cards.length > 0)
          ) {
            effWCards = 1;
          }
          totalW = effWCards + effWAvatars + effWSkins + effWHypes;
        }

        const catRoll = Math.random() * Math.max(1, totalW);
        let pickedCat: 'card_skin' | 'avatar' | 'vaulted_hypes' | 'trading_card' = 'trading_card';
        if (catRoll < effWSkins) {
          pickedCat = 'card_skin';
        } else if (catRoll < effWSkins + effWAvatars) {
          pickedCat = 'avatar';
        } else if (catRoll < effWSkins + effWAvatars + effWHypes) {
          pickedCat = 'vaulted_hypes';
        } else {
          pickedCat = 'trading_card';
        }

        if (pickedCat === 'vaulted_hypes') {
          const rolledAmt = hMin + Math.floor(Math.random() * (hMax - hMin + 1));
          list.push({
            reward_type: 'vaulted_hypes',
            title: `+${rolledAmt} Vaulted Hypes`,
            rarity: 'rare'
          });
        } else if (pickedCat === 'avatar') {
          const avail = vaultAvatars.filter(a => !usedAvUrls.has(a.image_url));
          const chosen = (avail.length > 0 ? avail : vaultAvatars)[
            Math.floor(Math.random() * (avail.length > 0 ? avail.length : vaultAvatars.length))
          ];
          if (chosen) {
            usedAvUrls.add(chosen.image_url);
            list.push({
              reward_type: 'avatar',
              title: chosen.name,
              image_url: chosen.image_url,
              rarity: 'rare'
            });
          }
        } else if (pickedCat === 'card_skin') {
          const avail = vaultSkins.filter(s => !usedSkinUrls.has(s.image_url));
          const chosen = (avail.length > 0 ? avail : vaultSkins)[
            Math.floor(Math.random() * (avail.length > 0 ? avail.length : vaultSkins.length))
          ];
          if (chosen) {
            usedSkinUrls.add(chosen.image_url);
            list.push({
              reward_type: 'card_skin',
              title: chosen.name || 'Hype Card Skin',
              image_url: chosen.image_url,
              skinObj: chosen,
              rarity: 'ultra_rare'
            });
          }
        } else if (cards.length > 0) {
          const rRoll = Math.random() * 100;
          const oddU = Number(boxCfg.odds_ultra_rare || 0);
          const oddR = Number(boxCfg.odds_rare || 20);
          const targetR: CardRarity =
            rRoll < oddU ? 'ultra_rare' : rRoll < oddU + oddR ? 'rare' : 'common';

          const setFilter = String(boxCfg.pool_card_set_name || '').trim();
          const baseCards = setFilter
            ? cards.filter(c => String(c.set_name || '').trim() === setFilter)
            : cards;
          const activePool = baseCards.length > 0 ? baseCards : cards;

          let pool = activePool.filter(
            c => normalizeRarity(c.rarity) === targetR && !usedCardIds.has(String(c.id))
          );
          if (pool.length === 0) pool = activePool.filter(c => !usedCardIds.has(String(c.id)));
          if (pool.length === 0) pool = activePool;

          const chosen = pool[Math.floor(Math.random() * pool.length)];
          usedCardIds.add(String(chosen.id));
          const normR = normalizeRarity(chosen.rarity);
          list.push({
            reward_type: 'trading_card',
            title: chosen.name,
            rarity: normR,
            wrapper_image_url: resolveSimSingleWrapper(normR),
            card: {
              ...chosen,
              rarity: normR,
              isDuplicate: false,
              dupeHypesAwarded: normR === 'ultra_rare' ? 2 : normR === 'rare' ? 1 : 0
            }
          });
        }
      }

      packIds.forEach(rawToken => {
        const { packId, forceUltraSlot4 } = parsePackSelectionToken(rawToken);
        const pk = packs.find(p => String(p.id) === packId);
        if (pk) {
          list.push({
            reward_type: 'booster_pack',
            pack_id: pk.id,
            forceUltraSlot4,
            title: forceUltraSlot4 ? `${pk.title} (w/ Ultra Rare Included)` : pk.title,
            wrapper_image_url: forceUltraSlot4
              ? designatedWrappers.ultraRareWrapperUrl || pk.wrapper_image_url || DEFAULT_WRAPPER_URL
              : pk.wrapper_image_url || DEFAULT_WRAPPER_URL,
            cards_per_pack: pk.cards_per_pack || 4,
            rarity: 'ultra_rare',
            packObj: pk
          });
        }
      });

      if (list.length === 0) {
        list.push({
          reward_type: 'vaulted_hypes',
          title: '+10 Vaulted Hypes (Sample Preview)',
          rarity: 'rare'
        });
      }

      return list;
    },
    [cards, packs, vaultAvatars, vaultSkins, extractUnifiedBoxItems, designatedWrappers]
  );

  const handleLaunchTestOpen = (boxOrDraft: any) => {
    setTestOpenBox(boxOrDraft);
    setTestStage('sealed');
    setTestRewards([]);
    setTestRippedIndices(new Set());
    setTestCopiedCode(null);
  };

  const handleSlashSimulatedBox = async () => {
    if (!testOpenBox || testStage === 'charging' || testStage === 'bursting') return;
    hypeBoxSfx.playCrateUnsealSequence();
    setTestStage('charging');
    const simulated = buildSimulatedBoxRewards(testOpenBox);

    await new Promise(r => setTimeout(r, 350));
    setTestStage('bursting');
    await new Promise(r => setTimeout(r, 500));

    setTestRewards(simulated);
    setTestRippedIndices(new Set());
    setTestStage('revealed');
  };

  const handleLaunchSimulatedSingleCardRip = (cardReward: any, rewardIdx: number) => {
    if (!cardReward?.card) return;
    const cardRarity = normalizeRarity(cardReward.card.rarity);
    const rarityLockedPool = cards.filter(c => normalizeRarity(c.rarity) === cardRarity);
    setTestNestedPack({
      rewardIndex: rewardIdx,
      title: 'Bonus Hype Card',
      wrapper: cardReward.wrapper_image_url || DEFAULT_WRAPPER_URL,
      pulls: [{ ...cardReward.card, slotNumber: 1 }],
      pool: rarityLockedPool.length > 0 ? rarityLockedPool : cards,
      dupeHypesCommon: 0,
      dupeHypesRare: 1,
      dupeHypesUltra: 2
    });
  };

  const handleLaunchSimulatedNestedPack = (packReward: any, rewardIdx: number) => {
    if (cards.length === 0) {
      return alert('Add at least 1 non-mystery Trading Card in the Card Studio first!');
    }
    const pk = packReward.packObj || packs[0];
    const explicitPoolIds: string[] = Array.isArray(pk?.card_pool_ids)
      ? pk.card_pool_ids.map(String)
      : [];
    const scopedPool =
      explicitPoolIds.length > 0
        ? cards.filter(c => explicitPoolIds.includes(String(c.id)))
        : pk?.set_name
        ? cards.filter(c => c.set_name === pk.set_name)
        : cards;
    const effectivePool = scopedPool.length > 0 ? scopedPool : cards;

    const count = Math.max(1, Number(pk?.cards_per_pack || 4));
    const s3Odds = Number(pk?.slot3_rare_odds ?? 20);
    const s4Odds = packReward.forceUltraSlot4 ? 100 : Number(pk?.slot4_ultra_odds ?? 15);
    const used = new Set<string>();

    const pulls: TradingCardItem[] = Array.from({ length: count }).map((_, idx) => {
      const slotNum = idx + 1;
      let targetR: CardRarity = 'common';
      if (slotNum === count) {
        targetR = Math.random() * 100 < s4Odds ? 'ultra_rare' : 'rare';
      } else if (count >= 3 && slotNum === count - 1) {
        targetR = Math.random() * 100 < s3Odds ? 'rare' : 'common';
      }
      let bucket = effectivePool.filter(
        c => normalizeRarity(c.rarity) === targetR && !used.has(String(c.id))
      );
      if (bucket.length === 0) bucket = effectivePool.filter(c => !used.has(String(c.id)));
      if (bucket.length === 0) bucket = effectivePool;

      const pick = bucket[Math.floor(Math.random() * bucket.length)];
      used.add(String(pick.id));
      const normR = normalizeRarity(pick.rarity);
      return {
        ...pick,
        rarity: normR,
        isDuplicate: false,
        dupeHypesAwarded:
          normR === 'ultra_rare'
            ? Number(pk?.dupe_hypes_ultra ?? 2)
            : normR === 'rare'
            ? Number(pk?.dupe_hypes_rare ?? 1)
            : Number(pk?.dupe_hypes_common ?? 0),
        slotNumber: slotNum
      };
    });

    setTestNestedPack({
      rewardIndex: rewardIdx,
      title: packReward.title || 'Saturday AM Booster Pack',
      wrapper: packReward.wrapper_image_url || DEFAULT_WRAPPER_URL,
      pulls,
      pool: effectivePool,
      dupeHypesCommon: Number(pk?.dupe_hypes_common ?? 0),
      dupeHypesRare: Number(pk?.dupe_hypes_rare ?? 1),
      dupeHypesUltra: Number(pk?.dupe_hypes_ultra ?? 2)
    });
  };

  const checkedPoolCategoriesCount =
    (boxForm.pool_include_cards ? 1 : 0) +
    (boxForm.pool_include_avatars ? 1 : 0) +
    (boxForm.pool_include_skins ? 1 : 0) +
    (boxForm.pool_include_hypes ? 1 : 0);

  const categoryWeightsTotal =
    (boxForm.pool_include_cards ? Number(boxForm.pool_weight_cards || 0) : 0) +
    (boxForm.pool_include_avatars ? Number(boxForm.pool_weight_avatars || 0) : 0) +
    (boxForm.pool_include_skins ? Number(boxForm.pool_weight_skins || 0) : 0) +
    (boxForm.pool_include_hypes ? Number(boxForm.pool_weight_hypes || 0) : 0);

  const cardOddsTotal =
    Number(boxForm.odds_common || 0) +
    Number(boxForm.odds_rare || 0) +
    Number(boxForm.odds_ultra_rare || 0);

  const guaranteedItemsCount =
    (boxForm.fixed_vaulted_hypes > 0 ? 1 : 0) +
    (boxForm.fixed_discount_code.trim() ? 1 : 0) +
    boxForm.selected_pack_ids.length +
    boxForm.selected_skin_urls.length +
    boxForm.selected_avatar_urls.length +
    boxForm.selected_card_ids.length;

  const handleSaveHypeBox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boxForm.title.trim()) return alert('Enter a Hype Box title.');

    if (guaranteedItemsCount === 0 && boxForm.random_rolls_count <= 0) {
      return alert(
        'Add at least 1 Guaranteed Item or 1 Mystery Roll Slot to this Hype Box before saving.'
      );
    }

    if (boxForm.random_rolls_count > 0) {
      if (checkedPoolCategoriesCount === 0) {
        return alert(
          'Enable at least 1 item type in the Mystery Roll Pool, or set Mystery Rolls to 0.'
        );
      }
      if (checkedPoolCategoriesCount >= 2 && Math.round(categoryWeightsTotal) !== 100) {
        return alert(
          `Mystery Pool Category Odds must add up to 100% (currently ${categoryWeightsTotal}%).`
        );
      }
      if (boxForm.pool_include_cards && Math.round(cardOddsTotal) !== 100) {
        return alert(`Card rarity odds must add up to 100% (currently ${cardOddsTotal}%).`);
      }
    }

    const claimExpiresIso =
      boxForm.expiration_mode === 'exact_date'
        ? localDatetimeInputToIso(boxForm.claim_expires_local)
        : null;

    if (boxForm.expiration_mode === 'exact_date' && !claimExpiresIso) {
      return alert(
        'Please choose a valid Claim Expiration date & time, or switch to Never Expires.'
      );
    }

    const normWCards = !boxForm.pool_include_cards
      ? 0
      : checkedPoolCategoriesCount === 1
      ? 100
      : Number(boxForm.pool_weight_cards || 0);
    const normWAvatars = !boxForm.pool_include_avatars
      ? 0
      : checkedPoolCategoriesCount === 1
      ? 100
      : Number(boxForm.pool_weight_avatars || 0);
    const normWSkins = !boxForm.pool_include_skins
      ? 0
      : checkedPoolCategoriesCount === 1
      ? 100
      : Number(boxForm.pool_weight_skins || 0);
    const normWHypes = !boxForm.pool_include_hypes
      ? 0
      : checkedPoolCategoriesCount === 1
      ? 100
      : Number(boxForm.pool_weight_hypes || 0);

    const safeMinHypes = Math.max(1, Number(boxForm.pool_hypes_min) || 5);
    const safeMaxHypes = Math.max(safeMinHypes, Number(boxForm.pool_hypes_max) || 15);

    setSaving(true);
    try {
      const bundleJson = {
        booster_pack_ids: boxForm.selected_pack_ids,
        trading_card_ids: boxForm.selected_card_ids,
        skin_urls: boxForm.selected_skin_urls,
        avatar_urls: boxForm.selected_avatar_urls,
        book_ids: SHOW_TANKOBON_OPTIONS ? boxForm.selected_book_ids : [],
        discount_shop_url: boxForm.discount_shop_url.trim() || DEFAULT_MERCH_STORE_URL
      };

      const payload = {
        title: boxForm.title.trim(),
        subtitle: boxForm.subtitle.trim(),
        sender_message: boxForm.sender_message.trim(),
        box_skin: boxForm.box_skin,
        custom_box_image_url: boxForm.custom_box_image_url.trim() || null,
        single_card_wrapper_url: boxForm.single_card_wrapper_url.trim() || null,
        claim_expires_at: claimExpiresIso,
        fixed_vaulted_hypes: Math.max(0, Number(boxForm.fixed_vaulted_hypes) || 0),
        fixed_booster_pack_id: boxForm.selected_pack_ids[0] || null,
        fixed_trading_card_id:
          boxForm.selected_card_ids.find(
            id => id !== RNG_CARD_COMMON_RARE && id !== RNG_CARD_ULTRA_RARE
          ) || null,
        fixed_skin_url: boxForm.selected_skin_urls[0] || null,
        fixed_avatar_url:
          boxForm.selected_avatar_urls.find(u => u !== RNG_AVATAR_EXCLUSIVE) || null,
        fixed_book_id: SHOW_TANKOBON_OPTIONS ? boxForm.selected_book_ids[0] || null : null,
        fixed_discount_code: boxForm.fixed_discount_code.trim() || null,
        fixed_discount_label: boxForm.fixed_discount_label.trim() || 'VIP Store Promo Code',
        fixed_bundle_items: bundleJson,
        random_rolls_count: Math.max(0, Number(boxForm.random_rolls_count) || 0),
        pool_include_cards: Boolean(boxForm.pool_include_cards),
        pool_include_avatars: Boolean(boxForm.pool_include_avatars),
        pool_include_skins: Boolean(boxForm.pool_include_skins),
        pool_include_hypes: Boolean(boxForm.pool_include_hypes),
        pool_include_books: false,
        pool_weight_cards: normWCards,
        pool_weight_avatars: normWAvatars,
        pool_weight_skins: normWSkins,
        pool_weight_hypes: normWHypes,
        pool_hypes_min: safeMinHypes,
        pool_hypes_max: safeMaxHypes,
        pool_card_set_name: boxForm.pool_card_set_name.trim() || null,
        odds_common: Number(boxForm.odds_common) || 0,
        odds_rare: Number(boxForm.odds_rare) || 0,
        odds_ultra_rare: Number(boxForm.odds_ultra_rare) || 0,
        in_store: false,
        price_dollars: 0,
        is_active: true
      };

      if (editingBoxId) {
        const { error } = await supabase
          .from('collectable_hype_boxes')
          .update(payload)
          .eq('id', editingBoxId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('collectable_hype_boxes').insert([payload]);
        if (error) throw error;
      }

      setEditingBoxId(null);
      if (setIsDirty) setIsDirty(false);
      await fetchVaultData();
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('graphicAssetsUpdated'));
      alert('Hype Box saved! Use "Test Open" or "Send Drop" on the saved row below.');
    } catch (err: any) {
      alert('Error saving Hype Box: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const openDispatchModalForBox = (hb: any) => {
    setDispatchBoxTarget(hb);
    setDispatchPickedUsers([]);
    setDispatchUserQuery('');
    setDispatchUserResults([]);
    if (hb.claim_expires_at) {
      setDispatchExpiryMode('use_box_default');
      setDispatchCustomLocalDate(isoToLocalDatetimeInput(hb.claim_expires_at));
    } else {
      setDispatchExpiryMode('never');
      setDispatchCustomLocalDate(buildFutureLocalInput(30));
    }
  };

  const resolveDispatchExpirationArgs = () => {
    if (!dispatchBoxTarget) {
      return { p_expires_in_days: null, p_exact_expires_at: null };
    }
    if (dispatchExpiryMode === 'use_box_default') {
      return {
        p_expires_in_days: null,
        p_exact_expires_at: dispatchBoxTarget.claim_expires_at || null
      };
    }
    if (dispatchExpiryMode === 'custom_date') {
      return {
        p_expires_in_days: null,
        p_exact_expires_at: localDatetimeInputToIso(dispatchCustomLocalDate)
      };
    }
    if (dispatchExpiryMode === 'relative_days') {
      return {
        p_expires_in_days: Math.max(1, Number(dispatchExpiresDays) || 30),
        p_exact_expires_at: null
      };
    }
    return {
      p_expires_in_days: 0,
      p_exact_expires_at: null
    };
  };

  const handleSearchDispatchUsers = async (
    q: string,
    filterOverride: 'all' | 'creators' | 'users' = dispatchFilter
  ) => {
    setDispatchUserQuery(q);
    const cleanQ = q.trim();
    if (cleanQ.length < 2 && filterOverride !== 'creators') {
      setDispatchUserResults([]);
      return;
    }

    const [profRes, adminDirRes] = await Promise.all([
      cleanQ.length >= 2
        ? supabase
            .from('profiles')
            .select('id, username, email, role, is_admin, is_premium, linked_creator_name')
            .or(
              `username.ilike.%${cleanQ}%,email.ilike.%${cleanQ}%,linked_creator_name.ilike.%${cleanQ}%`
            )
            .order('username', { ascending: true })
            .limit(60)
        : supabase
            .from('profiles')
            .select('id, username, email, role, is_admin, is_premium, linked_creator_name')
            .limit(100),
      cleanQ.length >= 2
        ? supabase.rpc('get_admin_user_directory', {
            p_search: cleanQ,
            p_limit: 40,
            p_offset: 0
          })
        : Promise.resolve({ data: null })
    ]);

    const mergedMap = new Map<string, any>();
    (Array.isArray(profRes.data) ? profRes.data : []).forEach((p: any) => {
      if (p?.id) mergedMap.set(String(p.id), { ...p });
    });
    if (Array.isArray(adminDirRes.data)) {
      adminDirRes.data.forEach((u: any) => {
        if (!u?.id) return;
        const uid = String(u.id);
        const prev = mergedMap.get(uid) || {};
        mergedMap.set(uid, {
          ...prev,
          id: uid,
          username: prev.username || u.username || '',
          email: prev.email || u.email || '',
          role: prev.role || u.role || 'reader',
          linked_creator_name: prev.linked_creator_name || u.linked_creator_name || null,
          is_premium: Boolean(prev.is_premium || u.is_premium)
        });
      });
    }

    const creatorSet = new Set(creatorIds);
    const lowerQ = cleanQ.toLowerCase();

    const filtered = Array.from(mergedMap.values())
      .filter((u: any) => {
        const isCreator =
          creatorSet.has(String(u.id)) ||
          Boolean(u.is_admin) ||
          CREATOR_ROLES.has(String(u.role || '').trim().toLowerCase()) ||
          Boolean(String(u.linked_creator_name || '').trim());
        if (filterOverride === 'creators') return isCreator;
        if (filterOverride === 'users') return !isCreator;
        return true;
      })
      .sort((a: any, b: any) => {
        const aExact =
          String(a.email || '').trim().toLowerCase() === lowerQ ||
          String(a.username || '').trim().toLowerCase() === lowerQ ||
          String(a.linked_creator_name || '').trim().toLowerCase() === lowerQ
            ? 1
            : 0;
        const bExact =
          String(b.email || '').trim().toLowerCase() === lowerQ ||
          String(b.username || '').trim().toLowerCase() === lowerQ ||
          String(b.linked_creator_name || '').trim().toLowerCase() === lowerQ
            ? 1
            : 0;
        if (aExact !== bExact) return bExact - aExact;

        const aPrefix =
          String(a.username || '').toLowerCase().startsWith(lowerQ) ||
          String(a.linked_creator_name || '').toLowerCase().startsWith(lowerQ)
            ? 1
            : 0;
        const bPrefix =
          String(b.username || '').toLowerCase().startsWith(lowerQ) ||
          String(b.linked_creator_name || '').toLowerCase().startsWith(lowerQ)
            ? 1
            : 0;
        if (aPrefix !== bPrefix) return bPrefix - aPrefix;

        return String(a.linked_creator_name || a.username || a.email || '').localeCompare(
          String(b.linked_creator_name || b.username || b.email || '')
        );
      });

    setDispatchUserResults(filtered.slice(0, 15));
  };

  const handleSendTestToMyInbox = async () => {
    if (!dispatchBoxTarget) return;
    if (!currentUserId) {
      return alert('Sign in with your admin account first to send a test box to your inbox.');
    }
    const expArgs = resolveDispatchExpirationArgs();
    setDispatchTestBusy(true);
    try {
      const { data, error } = await supabase.rpc('dispatch_hype_box_drop', {
        p_hype_box_id: dispatchBoxTarget.id,
        p_audience: 'specific_user',
        p_target_user_ids: [currentUserId],
        p_override_title: `[TEST] ${dispatchBoxTarget.title}`,
        p_override_message: dispatchBoxTarget.sender_message || null,
        ...expArgs
      });
      if (error) throw error;
      window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
      alert(`Test box sent to your Profile inbox (${data?.dispatched_count ?? 1} row).`);
    } catch (err: any) {
      alert('Test send error: ' + err.message);
    } finally {
      setDispatchTestBusy(false);
    }
  };

  const handleExecuteHypeBoxDispatch = async () => {
    if (!dispatchBoxTarget) return;
    let resolvedRecipients = [...dispatchPickedUsers];

    if (
      dispatchAudience === 'specific_user' &&
      resolvedRecipients.length === 0 &&
      dispatchUserQuery.trim().length >= 2
    ) {
      const qLower = dispatchUserQuery.trim().toLowerCase();
      let autoMatch =
        dispatchUserResults.find(
          u =>
            String(u.email || '').trim().toLowerCase() === qLower ||
            String(u.username || '').trim().toLowerCase() === qLower ||
            String(u.linked_creator_name || '').trim().toLowerCase() === qLower
        ) || (dispatchUserResults.length === 1 ? dispatchUserResults[0] : null);

      if (!autoMatch) {
        const { data: dirRows } = await supabase.rpc('get_admin_user_directory', {
          p_search: dispatchUserQuery.trim(),
          p_limit: 5,
          p_offset: 0
        });
        if (Array.isArray(dirRows)) {
          autoMatch =
            dirRows.find(
              (u: any) =>
                String(u.email || '').trim().toLowerCase() === qLower ||
                String(u.username || '').trim().toLowerCase() === qLower
            ) || (dirRows.length === 1 ? dirRows[0] : null);
        }
      }

      if (autoMatch) {
        resolvedRecipients = [autoMatch];
        setDispatchPickedUsers([autoMatch]);
      }
    }

    if (dispatchAudience === 'specific_user' && resolvedRecipients.length === 0) {
      return alert('Pick or enter a valid recipient username/email first.');
    }
    if (
      dispatchExpiryMode === 'custom_date' &&
      !localDatetimeInputToIso(dispatchCustomLocalDate)
    ) {
      return alert('Please enter a valid custom expiration date/time.');
    }

    const rpcAudience = dispatchAudience;
    const targetIds = resolvedRecipients.map(u => u.id);

    if (dispatchAudience !== 'specific_user') {
      const labelMap: Record<string, string> = {
        all_free: 'ALL PURE FREE READERS (EXCLUDES CREATORS & PLUS)',
        all_plus: 'ALL CURRENT SATURDAY AM+ PLUS MEMBERS',
        all_plus_and_creators: 'ALL PLUS SUBSCRIBERS + CREATORS + ADMIN/STAFF (NO DUPES)',
        all_creators: 'ALL CREATORS & ADMIN/STAFF',
        all_users: 'ALL REGISTERED USERS'
      };
      if (
        !window.confirm(
          `Send "${dispatchBoxTarget.title}" right now to ${labelMap[dispatchAudience]}?`
        )
      ) {
        return;
      }
    }

    const expArgs = resolveDispatchExpirationArgs();
    setDispatchBusy(true);
    try {
      const { data, error } = await supabase.rpc('dispatch_hype_box_drop', {
        p_hype_box_id: dispatchBoxTarget.id,
        p_audience: rpcAudience,
        p_target_user_ids: targetIds,
        p_override_title: null,
        p_override_message: null,
        ...expArgs
      });
      if (error) throw error;

      window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
      alert(
        `Delivered "${dispatchBoxTarget.title}" to ${
          data?.dispatched_count ?? targetIds.length
        } profile(s)!`
      );
      setDispatchBoxTarget(null);
      setDispatchPickedUsers([]);
      setDispatchUserQuery('');
      setDispatchUserResults([]);
    } catch (err: any) {
      alert('Dispatch error: ' + err.message);
    } finally {
      setDispatchBusy(false);
    }
  };

  const handleRunNewYearGiveaway = async (dryRun: boolean) => {
    if (!dryRun) {
      const totalTxt = giveawayPreview?.total_recipients
        ? `${giveawayPreview.total_recipients} accounts (${giveawayPreview.vip_plus_creators_staff_count} VIP/Creators/Staff + ${giveawayPreview.free_readers_count} Free Readers)`
        : 'all eligible Free Readers and PLUS/Creator/Staff accounts';
      if (
        !window.confirm(
          `Launch the New Year 2027 App-Wide Giveaway LIVE right now to ${totalTxt}?\n\n(Reminder: Make sure your latest frontend build is already deployed live before sending!)`
        )
      ) {
        return;
      }
    }
    setGiveawayBusy(true);
    try {
      const { data, error } = await supabase.rpc('dispatch_new_year_2027_giveaway', {
        p_dry_run: dryRun
      });
      if (error) throw error;
      if (dryRun) {
        setGiveawayPreview(data);
      } else {
        setGiveawayPreview(null);
        window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
        alert(
          `🎆 New Year 2027 Giveaway Dispatched!\n\n• VIP / Creators / Staff: ${data?.vip_dispatched_count ?? 0} sent\n• Free Readers: ${data?.free_dispatched_count ?? 0} sent\n• Total Delivered: ${data?.total_dispatched ?? 0}`
        );
      }
    } catch (err: any) {
      alert('New Year Giveaway RPC error: ' + (err?.message || 'Please check SQL function.'));
    } finally {
      setGiveawayBusy(false);
    }
  };

  const activeSkinMeta =
    SKIN_OPTIONS.find(s => s.id === (testOpenBox?.box_skin || boxForm.box_skin)) ||
    SKIN_OPTIONS[0];
    return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-5xl space-y-6 text-white animate-fade-in">
      <CollectablesDeployModal
        item={deployTarget}
        onClose={() => setDeployTarget(null)}
        onDeployed={fetchVaultData}
      />

      {testNestedPack && (
        <TradingCardPackOpener
          isOpen={true}
          packTitle={testNestedPack.title}
          wrapperImageUrl={testNestedPack.wrapper}
          pulledCards={testNestedPack.pulls}
          simulationPool={testNestedPack.pool}
          dupeHypesCommon={testNestedPack.dupeHypesCommon}
          dupeHypesRare={testNestedPack.dupeHypesRare}
          dupeHypesUltra={testNestedPack.dupeHypesUltra}
          onClose={() => {
            const doneIdx = testNestedPack.rewardIndex;
            setTestRippedIndices(prev => {
              const next = new Set(prev);
              next.add(doneIdx);
              return next;
            });
            setTestNestedPack(null);
          }}
        />
      )}

      {/* ADMIN TEST OPEN ANIMATION MODAL (STAYS OPEN ACROSS MULTIPLE PACK RIPS!) */}
      {testOpenBox &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9998] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-4 overflow-y-auto select-none animate-fade-in">
            <div className="fixed top-5 left-5 z-50 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
              🧪 Admin Sandbox Preview (Matches Live Unseal 1:1)
            </div>

            <div className="fixed top-5 right-5 z-50 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTestSfxMuted(prev => {
                    const next = !prev;
                    hypeBoxSfx.muted = next;
                    return next;
                  });
                }}
                className="p-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-pointer"
              >
                {testSfxMuted ? (
                  <VolumeX className="w-4 h-4 text-zinc-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-yellow-300" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTestNestedPack(null);
                  setTestOpenBox(null);
                }}
                className="p-2.5 rounded-full bg-zinc-900 hover:bg-yellow-300 text-zinc-300 hover:text-black border border-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {testStage !== 'revealed' ? (
              <div className="max-w-lg w-full flex flex-col items-center text-center space-y-5 my-auto">
                <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-gradient-to-r from-yellow-300 via-yellow-200 to-amber-400 text-black text-[10px] font-black uppercase tracking-widest shadow-[0_0_22px_rgba(250,204,21,0.5)]">
                  <GoldHypeFlameEmblem sizeClass="w-3.5 h-3.5" onLightPill />
                  <span>{activeSkinMeta.badge}</span>
                </span>

                <div className="space-y-1.5">
                  <h2 className="text-2xl sm:text-4xl font-black italic uppercase tracking-tight text-white drop-shadow-[0_4px_20px_rgba(250,204,21,0.25)]">
                    {testOpenBox.title}
                  </h2>
                  {testOpenBox.sender_message && (
                    <p className="text-xs sm:text-sm font-bold text-zinc-300 leading-relaxed max-w-md mx-auto px-2">
                      {testOpenBox.sender_message}
                    </p>
                  )}
                </div>

                <MangaCrateSlashStage
                  skinId={testOpenBox.box_skin || 'holiday'}
                  stage={testStage}
                  customArtUrl={testOpenBox.custom_box_image_url}
                  onSlash={handleSlashSimulatedBox}
                />

                <button
                  type="button"
                  disabled={testStage === 'charging' || testStage === 'bursting'}
                  onClick={handleSlashSimulatedBox}
                  className="px-9 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-300 via-yellow-200 to-amber-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_32px_rgba(250,204,21,0.6)] flex items-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-50"
                >
                  <GoldHypeFlameEmblem sizeClass="w-4 h-4" onLightPill />
                  <span>
                    {testStage === 'charging' || testStage === 'bursting'
                      ? 'Unsealing Vault...'
                      : 'Open your box'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="max-w-5xl w-full space-y-6 py-8 my-auto animate-fade-in">
                <div className="text-center space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-yellow-300">
                    <GoldHypeFlameEmblem sizeClass="w-4 h-4" />
                    <span>Golden Seal Broken • {testRewards.length} Gift(s) Unsealed!</span>
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black italic uppercase text-white">
                    {testOpenBox.title}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-end justify-center max-w-4xl mx-auto">
                  {testRewards.map((rw, idx) => {
                    const alreadyRipped = testRippedIndices.has(idx);

                    if (rw.reward_type === 'trading_card' && rw.card) {
                      return (
                        <div key={idx} className="flex flex-col items-center space-y-3">
                          <div
                            onClick={() => handleLaunchSimulatedSingleCardRip(rw, idx)}
                            className="w-44 cursor-pointer transition-transform hover:scale-105 relative"
                          >
                            <FoilPackWrapperVisual
                              wrapperUrl={rw.wrapper_image_url || DEFAULT_WRAPPER_URL}
                              title="Bonus Hype Card"
                            />
                            {alreadyRipped && (
                              <span className="absolute top-2 right-2 z-30 px-2 py-0.5 rounded-full bg-emerald-400 text-black text-[8.5px] font-black uppercase shadow">
                                ✓ Ripped
                              </span>
                            )}
                          </div>
                          <span className="px-3 py-0.5 rounded-md bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
                            SEALED 1-CARD FOIL PACK
                          </span>
                          <button
                            type="button"
                            onClick={() => handleLaunchSimulatedSingleCardRip(rw, idx)}
                            className={`w-full max-w-[215px] py-2.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg ${
                              alreadyRipped
                                ? 'bg-emerald-500/20 hover:bg-emerald-400 text-emerald-200 hover:text-black border border-emerald-400/60'
                                : 'bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black'
                            }`}
                          >
                            <Scissors className="w-3.5 h-3.5" />
                            <span>
                              {alreadyRipped
                                ? '✓ Ripped (Rip 1-Card Again)'
                                : 'Rip 1-Card Pack to Reveal!'}
                            </span>
                          </button>
                        </div>
                      );
                    }

                    if (rw.reward_type === 'card_skin') {
                      return (
                        <div
                          key={idx}
                          className="bg-zinc-950 border-2 border-yellow-400/70 rounded-3xl p-4 flex flex-col items-center space-y-3"
                        >
                          <HypeCardSkinVisual
                            skin={rw.skinObj}
                            badgeText="SKIN"
                            interactiveTilt
                          />
                          <h4 className="text-xs font-black italic uppercase text-white">
                            {rw.title}
                          </h4>
                        </div>
                      );
                    }

                    if (rw.reward_type === 'booster_pack') {
                      return (
                        <div key={idx} className="flex flex-col items-center space-y-3">
                          <div
                            onClick={() => handleLaunchSimulatedNestedPack(rw, idx)}
                            className="w-44 cursor-pointer transition-transform hover:scale-105 relative"
                          >
                            <FoilPackWrapperVisual
                              wrapperUrl={rw.wrapper_image_url}
                              title={rw.title}
                            />
                            {alreadyRipped && (
                              <span className="absolute top-2 right-2 z-30 px-2 py-0.5 rounded-full bg-emerald-400 text-black text-[8.5px] font-black uppercase shadow">
                                ✓ Ripped
                              </span>
                            )}
                          </div>
                          <span className="px-3 py-0.5 rounded-md bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
                            FINAL REVEAL • {rw.cards_per_pack}-CARD PACK
                          </span>
                          <button
                            type="button"
                            onClick={() => handleLaunchSimulatedNestedPack(rw, idx)}
                            className={`w-full max-w-[215px] py-2.5 px-4 rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 cursor-pointer ${
                              alreadyRipped
                                ? 'bg-emerald-500/20 hover:bg-emerald-400 text-emerald-200 hover:text-black border border-emerald-400/60'
                                : 'bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black'
                            }`}
                          >
                            <Package className="w-3.5 h-3.5" />
                            <span>
                              {alreadyRipped ? '✓ Ripped (Rip Pack Again)' : '✂ Test Store Pack Rip!'}
                            </span>
                          </button>
                        </div>
                      );
                    }

                    if (rw.reward_type === 'avatar') {
                      return (
                        <div
                          key={idx}
                          className="bg-zinc-950 border-2 border-yellow-400 rounded-3xl p-5 flex flex-col items-center space-y-3"
                        >
                          <img
                            src={rw.image_url}
                            alt={rw.title}
                            className="w-28 h-28 rounded-full object-cover border-4 border-yellow-300"
                          />
                          <span className="px-3 py-0.5 rounded-md bg-yellow-300 text-black text-[8.5px] font-black uppercase tracking-widest">
                            EXCLUSIVE AVATAR
                          </span>
                          <h4 className="text-xs font-black italic uppercase text-white text-center">
                            {rw.title}
                          </h4>
                        </div>
                      );
                    }

                    if (rw.reward_type === 'discount_code') {
                      return (
                        <div
                          key={idx}
                          className="relative overflow-hidden bg-gradient-to-br from-amber-950/70 via-zinc-950 to-black border-2 border-yellow-400 rounded-3xl p-5 flex flex-col items-center space-y-3 text-center shadow-[0_0_28px_rgba(250,204,21,0.22)]"
                        >
                          <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-yellow-300 text-black text-[8.5px] font-black uppercase tracking-widest">
                            <Ticket className="w-3 h-3" /> {rw.title}
                          </span>
                          <p className="text-[9.5px] font-bold text-zinc-400">
                            Saves privately to owner&apos;s Profile Vouchers
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(rw.code);
                              setTestCopiedCode(rw.code);
                            }}
                            className="w-full px-4 py-2.5 rounded-xl bg-black border-2 border-dashed border-yellow-400/70 text-yellow-300 font-mono font-black text-sm flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate">{rw.code}</span>
                            {testCopiedCode === rw.code ? (
                              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Copy className="w-4 h-4 shrink-0" />
                            )}
                          </button>
                          <a
                            href={rw.shop_url || DEFAULT_MERCH_STORE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase text-yellow-300 hover:text-white"
                          >
                            <span>Redeem at Store</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={idx}
                        className="bg-zinc-950 border-2 border-yellow-300 rounded-3xl p-5 flex flex-col items-center space-y-3 text-center"
                      >
                        <GoldHypeFlameEmblem sizeClass="w-16 h-16" animateBreath />
                        <span className="px-3 py-0.5 rounded-md bg-yellow-300 text-black text-[8.5px] font-black uppercase tracking-widest">
                          VAULTED HYPES
                        </span>
                        <h4 className="text-base font-black italic uppercase text-white">
                          {rw.title}
                        </h4>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTestRippedIndices(new Set());
                      setTestStage('sealed');
                    }}
                    className="px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 font-black uppercase tracking-widest text-xs flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4 text-yellow-300" /> Re-Roll &amp; Replay Animation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestNestedPack(null);
                      setTestOpenBox(null);
                    }}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Close Preview
                  </button>
                </div>
              </div>
            )}
          </div>,
          document.body
        )}

      {/* SEND DROP MODAL (ISOLATED FROM ADMIN DIRTY-CHECK BUBBLING & BROWSER AUTOFILL) */}
      {dispatchBoxTarget && (
        <div
          onClick={() => setDispatchBoxTarget(null)}
          className="fixed inset-0 z-[9300] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in overflow-y-auto"
        >
          <div
            onClick={e => e.stopPropagation()}
            onInput={e => e.stopPropagation()}
            onChange={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-yellow-400 rounded-3xl p-6 max-w-lg w-full space-y-4 text-white shadow-2xl relative my-auto"
          >
            <button
              type="button"
              onClick={() => setDispatchBoxTarget(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pr-8">
              <span className="text-[9px] font-black uppercase tracking-widest text-yellow-300">
                Send Golden Hype Box Drop
              </span>
              <h3 className="text-xl font-black italic uppercase text-white mt-0.5">
                {dispatchBoxTarget.title}
              </h3>
              <p className="text-[10.5px] font-bold text-zinc-400 mt-0.5">
                Appears on recipients&apos; User Profiles with a pulsing Gold Notification Dot.
              </p>
            </div>

            <button
              type="button"
              disabled={dispatchTestBusy || !currentUserId}
              onClick={handleSendTestToMyInbox}
              className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-400 text-emerald-200 hover:text-black border border-emerald-400/60 font-black uppercase tracking-wider text-[10px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
            >
              {dispatchTestBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <TestTube2 className="w-3.5 h-3.5" />
              )}
              <span>Send Live Test Drop to My Profile Inbox</span>
            </button>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'specific_user', label: '🎯 Individual User / Creator' },
                  { id: 'all_free', label: '🎆 All Free Readers' },
                  { id: 'all_plus_and_creators', label: '👑🎨 PLUS + Creators + Staff' },
                  { id: 'all_plus', label: '👑 All PLUS Only' },
                  { id: 'all_creators', label: '🎨 Creators & Staff Only' },
                  { id: 'all_users', label: '🌍 Everyone' }
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDispatchAudience(opt.id)}
                  className={`py-2.5 px-3 rounded-xl border text-[10px] font-black uppercase text-left cursor-pointer ${
                    dispatchAudience === opt.id
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-black text-zinc-300 border-zinc-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dispatchAudience === 'specific_user' && (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'creators', label: 'Creators Only' },
                      { id: 'users', label: 'Users Only' }
                    ] as const
                  ).map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setDispatchFilter(f.id);
                        handleSearchDispatchUsers(dispatchUserQuery, f.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[9px] font-black uppercase cursor-pointer ${
                        dispatchFilter === f.id
                          ? 'bg-zinc-800 border-yellow-300 text-yellow-300'
                          : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  name="hype_box_recipient_lookup_no_autofill"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  value={dispatchUserQuery}
                  onChange={e => handleSearchDispatchUsers(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && dispatchUserResults.length > 0) {
                      e.preventDefault();
                      const top = dispatchUserResults[0];
                      if (!dispatchPickedUsers.some(p => p.id === top.id)) {
                        setDispatchPickedUsers(prev => [...prev, top]);
                      }
                      setDispatchUserQuery('');
                      setDispatchUserResults([]);
                    }
                  }}
                  placeholder="Search username, email, or creator name (press Enter to add)..."
                  className="w-full bg-black border border-zinc-700 focus:border-yellow-300 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                />
                {dispatchUserResults.length > 0 && (
                  <div className="bg-black border border-zinc-800 rounded-xl max-h-36 overflow-y-auto divide-y divide-zinc-800/80">
                    {dispatchUserResults.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          if (!dispatchPickedUsers.some(p => p.id === u.id)) {
                            setDispatchPickedUsers(prev => [...prev, u]);
                          }
                          setDispatchUserQuery('');
                          setDispatchUserResults([]);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-zinc-900 flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="font-black text-white truncate">
                          {u.linked_creator_name
                            ? `${u.linked_creator_name} (${u.username || 'Creator'})`
                            : u.username || 'Reader'}
                        </span>
                        <span className="text-[10px] text-zinc-400 truncate shrink-0">
                          {u.email}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {dispatchPickedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dispatchPickedUsers.map(u => (
                      <span
                        key={u.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950 border border-yellow-400 text-amber-200 text-[10px] font-black"
                      >
                        {u.linked_creator_name || u.username || u.email}
                        <button
                          type="button"
                          onClick={() =>
                            setDispatchPickedUsers(prev => prev.filter(x => x.id !== u.id))
                          }
                          className="text-red-300 hover:text-white cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="bg-black border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-yellow-300 flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" /> Claim Expiration for This Drop
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {dispatchBoxTarget.claim_expires_at && (
                  <button
                    type="button"
                    onClick={() => setDispatchExpiryMode('use_box_default')}
                    className={`py-2 px-2.5 rounded-xl border text-[9.5px] font-black uppercase text-left cursor-pointer ${
                      dispatchExpiryMode === 'use_box_default'
                        ? 'bg-yellow-300 text-black border-white'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                    }`}
                  >
                    Box Cutoff ({new Date(dispatchBoxTarget.claim_expires_at).toLocaleDateString()})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDispatchExpiryMode('custom_date')}
                  className={`py-2 px-2.5 rounded-xl border text-[9.5px] font-black uppercase text-left cursor-pointer ${
                    dispatchExpiryMode === 'custom_date'
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                  }`}
                >
                  Exact Date &amp; Time
                </button>
                <button
                  type="button"
                  onClick={() => setDispatchExpiryMode('relative_days')}
                  className={`py-2 px-2.5 rounded-xl border text-[9.5px] font-black uppercase text-left cursor-pointer ${
                    dispatchExpiryMode === 'relative_days'
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                  }`}
                >
                  After X Days
                </button>
                <button
                  type="button"
                  onClick={() => setDispatchExpiryMode('never')}
                  className={`py-2 px-2.5 rounded-xl border text-[9.5px] font-black uppercase text-left cursor-pointer ${
                    dispatchExpiryMode === 'never'
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                  }`}
                >
                  Never Expires
                </button>
              </div>

              {dispatchExpiryMode === 'custom_date' && (
                <input
                  type="datetime-local"
                  value={dispatchCustomLocalDate}
                  onChange={e => setDispatchCustomLocalDate(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                />
              )}

              {dispatchExpiryMode === 'relative_days' && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold text-zinc-400">Days from dispatch:</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={dispatchExpiresDays}
                    onChange={e => setDispatchExpiresDays(Number(e.target.value) || 30)}
                    className="w-24 bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-center text-xs font-black text-yellow-300"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={dispatchBusy}
              onClick={handleExecuteHypeBoxDispatch}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {dispatchBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Send Hype Box Now</span>
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER + TEST OPEN BUTTON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <CompactCrateBadge customArtUrl={boxForm.custom_box_image_url} />
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-wider text-yellow-300 flex items-center gap-2">
              Hype Box Studio &amp; Gift Drops
            </h2>
            <p className="text-[10.5px] font-bold text-zinc-400 mt-0.5">
              Mix Guaranteed Loot, Collectible Promo Vouchers &amp; Auto-Balanced Mystery Roll Slots.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleLaunchTestOpen(boxForm)}
          className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Play className="w-3.5 h-3.5" /> Test Open Current Draft
        </button>
      </div>

      {/* PRE-WIRED NEW YEAR 2027 DUAL-SEGMENT APP-WIDE GIVEAWAY LAUNCHER */}
      <div className="bg-gradient-to-r from-amber-950/60 via-black to-zinc-950 border-2 border-yellow-400/80 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_0_28px_rgba(250,204,21,0.18)]">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
            🎆 Pre-Wired App-Wide Giveaway (Zero Overlap • Duplicate-Safe)
          </span>
          <h3 className="text-sm sm:text-base font-black italic uppercase text-white">
            New Year 2027 Dual Drop: VIP Ultra Pack Box (PLUS + Creators + Staff) &amp; Free Reader Card Box
          </h3>
          <p className="text-[10.5px] font-bold text-zinc-300">
            1) <strong className="text-yellow-300">Happy New Year 2027 from Saturday AM! Subscriber Only!</strong> → PLUS + Creators + Staff •{' '}
            2) <strong className="text-sky-300">Happy New Year 2027 from Saturday AM!</strong> → Free Readers
          </p>
          {giveawayPreview && (
            <p className="text-[10.5px] font-mono font-black text-emerald-300 pt-1">
              ✓ Dry-Run Ready: {giveawayPreview.vip_plus_creators_staff_count} VIP/Creators/Staff +{' '}
              {giveawayPreview.free_readers_count} Free Readers = {giveawayPreview.total_recipients}{' '}
              Total Unopened Drops Queued
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={giveawayBusy}
            onClick={() => handleRunNewYearGiveaway(true)}
            className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-amber-200 border border-yellow-400/50 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {giveawayBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <TestTube2 className="w-3.5 h-3.5 text-yellow-300" />
            )}
            <span>1. Check Counts (Dry Run)</span>
          </button>

          <button
            type="button"
            disabled={giveawayBusy}
            onClick={() => handleRunNewYearGiveaway(false)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(254,154,0,0.4)] cursor-pointer disabled:opacity-40"
          >
            {giveawayBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>2. Launch Giveaway Live</span>
          </button>
        </div>
      </div>

      {/* LIVE DELIVERY & OPEN CONFIRMATION REPORT */}
      <HypeBoxDeliveryReportCard />

      {/* QUICK START PRESETS (STARTER BUNDLE MOVED TO STORE MANAGER) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[9.5px] font-black uppercase tracking-widest text-zinc-400 mr-1 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-yellow-300" /> Quick Fill:
        </span>
        <button
          type="button"
          onClick={() => applyPreset('contest_1_2_ultra')}
          className="px-3 py-1.5 rounded-lg bg-black hover:bg-yellow-300 hover:text-black border border-yellow-400/70 text-[9.5px] font-black uppercase text-yellow-300 cursor-pointer"
        >
          🏆 1st/2nd Contest (100% Ultra Rare + NOV26manga20)
        </button>
        <button
          type="button"
          onClick={() => applyPreset('contest_3_random_10')}
          className="px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 border border-[#fe9a00]/60 text-[9.5px] font-black uppercase text-[#fe9a00] cursor-pointer"
        >
          🥉 3rd Contest (Random Vault + NOV26hype10)
        </button>
        <button
          type="button"
          onClick={() => applyPreset('contest_4_5')}
          className="px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black uppercase text-amber-200 cursor-pointer"
        >
          🏅 4th/5th Contest (Random Vault Item)
        </button>
        <button
          type="button"
          onClick={() => applyPreset('new_year_free')}
          className="px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black uppercase text-emerald-300 cursor-pointer"
        >
          🎆 New Year (Free Card)
        </button>
        <button
          type="button"
          onClick={() => applyPreset('new_year_plus')}
          className="px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black uppercase text-purple-300 cursor-pointer"
        >
          👑 New Year (PLUS Pack + 5 Hypes)
        </button>
      </div>

      {/* BOX BUILDER FORM */}
      <form onSubmit={handleSaveHypeBox} className="space-y-5">
        {/* STEP 1 — BOX LABEL, WRAPPER LIBRARY & CLAIM EXPIRATION */}
        <div className="bg-black border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-black uppercase tracking-widest text-yellow-300">
              Step 1 — Box Label, Single-Card Wrapper Library &amp; Claim Expiration
            </span>
            {editingBoxId && (
              <button
                type="button"
                onClick={() => {
                  setEditingBoxId(null);
                  applyPreset('new_year_free');
                }}
                className="text-[9px] font-black uppercase text-red-400 hover:text-white cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SKIN_OPTIONS.map(sk => (
              <button
                key={sk.id}
                type="button"
                onClick={() => setBoxForm({ ...boxForm, box_skin: sk.id })}
                className={`py-2.5 px-3 rounded-xl border text-[10px] font-black uppercase cursor-pointer transition-all ${
                  boxForm.box_skin === sk.id
                    ? 'bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 text-black border-white shadow'
                    : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-yellow-400/50'
                }`}
              >
                {sk.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Box Title *
              </label>
              <input
                type="text"
                required
                value={boxForm.title}
                onChange={e => setBoxForm({ ...boxForm, title: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
              />
            </div>
            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Short Subtitle / Bundle Summary
              </label>
              <input
                type="text"
                value={boxForm.subtitle}
                onChange={e => setBoxForm({ ...boxForm, subtitle: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Message to Reader (Shown Before Unsealing)
              </label>
              <input
                type="text"
                value={boxForm.sender_message}
                onChange={e => setBoxForm({ ...boxForm, sender_message: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
              />
            </div>
            <div>
              {Dropzone ? (
                <Dropzone
                  label={
                    boxForm.custom_box_image_url
                      ? '✓ Optional Inner Art Set'
                      : '+ Optional Inner Box Art'
                  }
                  height="p-2"
                  folderPath="hype-boxes"
                  onUploadComplete={(url: string) =>
                    setBoxForm(prev => ({ ...prev, custom_box_image_url: url }))
                  }
                />
              ) : (
                <input
                  type="text"
                  value={boxForm.custom_box_image_url}
                  onChange={e =>
                    setBoxForm({ ...boxForm, custom_box_image_url: e.target.value })
                  }
                  placeholder="Optional inner box art URL"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                />
              )}
            </div>
          </div>

          {/* SINGLE-CARD FOIL WRAPPER ARTWORK + REUSABLE WRAPPER LIBRARY */}
          <div className="bg-zinc-950 border border-yellow-400/35 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-yellow-300">
                  Single-Card Foil Wrapper Art (Keeps Bonus Cards Sealed Until Ripped!)
                </span>
                <div className="flex items-center gap-2">
                  {boxForm.single_card_wrapper_url && (
                    <>
                      <button
                        type="button"
                        disabled={savingWrapperToLib}
                        onClick={() =>
                          handleSaveSingleWrapperToLibrary(boxForm.single_card_wrapper_url)
                        }
                        className="text-[8.5px] font-black uppercase text-emerald-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <BookmarkPlus className="w-3 h-3" />
                        <span>{savingWrapperToLib ? 'Saving...' : 'Save to Wrapper Library'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setBoxForm(prev => ({ ...prev, single_card_wrapper_url: '' }))
                        }
                        className="text-[8.5px] font-black uppercase text-red-400 hover:text-white cursor-pointer"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="text-[10px] font-bold text-zinc-400">
                Pick any saved foil wrapper from your Wrapper Library below, or upload once from your device to reuse across any Hype Box or Booster Pack.
              </p>

              <GraphicAssetLibraryPicker
                defaultCategory="foil_wrapper"
                buttonLabel="Choose from Foil Wrapper Library"
                currentUrl={boxForm.single_card_wrapper_url}
                onSelect={url => {
                  setBoxForm(prev => ({ ...prev, single_card_wrapper_url: url }));
                  if (setIsDirty) setIsDirty(true);
                }}
              />

              {Dropzone ? (
                <Dropzone
                  label={
                    boxForm.single_card_wrapper_url
                      ? '✓ Wrapper Art Selected (Upload New File & Auto-Save to Library)'
                      : '+ Or Upload New Wrapper File from Device'
                  }
                  height="p-2.5"
                  folderPath="foil-wrappers"
                  onUploadComplete={(url: string) => {
                    setBoxForm(prev => ({ ...prev, single_card_wrapper_url: url }));
                    saveGraphicAssetRecord({
                      title: `${boxForm.title || 'Hype Box'} 1-Card Wrapper`,
                      category: 'foil_wrapper',
                      image_url: url
                    }).catch(() => {});
                    if (setIsDirty) setIsDirty(true);
                  }}
                />
              ) : (
                <input
                  type="text"
                  value={boxForm.single_card_wrapper_url}
                  onChange={e =>
                    setBoxForm(prev => ({
                      ...prev,
                      single_card_wrapper_url: e.target.value
                    }))
                  }
                  placeholder="Paste single-card foil wrapper image URL..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                />
              )}

              {boxForm.single_card_wrapper_url && (() => {
                const { cleanUrl, crop } = parseWrapperUrlCrop(
                  boxForm.single_card_wrapper_url
                );
                return (
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-[8.5px] font-black uppercase text-zinc-400 shrink-0">
                      Zoom ({Math.round(crop.zoom)}%)
                    </span>
                    <input
                      type="range"
                      min={100}
                      max={220}
                      value={crop.zoom}
                      onChange={e => {
                        const nextUrl = buildWrapperUrlWithCrop(cleanUrl, {
                          ...crop,
                          zoom: Number(e.target.value)
                        });
                        setBoxForm(prev => ({
                          ...prev,
                          single_card_wrapper_url: nextUrl
                        }));
                      }}
                      className="flex-1 accent-yellow-300"
                    />
                  </div>
                );
              })()}
            </div>

            <div className="sm:col-span-4 flex flex-col items-center">
              <div className="w-28">
                <FoilPackWrapperVisual
                  wrapperUrl={boxForm.single_card_wrapper_url || DEFAULT_WRAPPER_URL}
                  title="Bonus Hype Card"
                  interactivePan={Boolean(boxForm.single_card_wrapper_url)}
                  showTearGuide={Boolean(boxForm.single_card_wrapper_url)}
                  onPanMove={(dx, dy) => {
                    const { cleanUrl, crop } = parseWrapperUrlCrop(
                      boxForm.single_card_wrapper_url || DEFAULT_WRAPPER_URL
                    );
                    const nextUrl = buildWrapperUrlWithCrop(cleanUrl, {
                      ...crop,
                      x: Math.max(0, Math.min(100, crop.x + dx)),
                      y: Math.max(0, Math.min(100, crop.y + dy))
                    });
                    setBoxForm(prev => ({ ...prev, single_card_wrapper_url: nextUrl }));
                  }}
                  onRipYChange={nextRipY => {
                    const { cleanUrl, crop } = parseWrapperUrlCrop(
                      boxForm.single_card_wrapper_url || DEFAULT_WRAPPER_URL
                    );
                    const nextUrl = buildWrapperUrlWithCrop(cleanUrl, {
                      ...crop,
                      ripY: nextRipY
                    });
                    setBoxForm(prev => ({ ...prev, single_card_wrapper_url: nextUrl }));
                  }}
                />
              </div>
            </div>
          </div>

          {/* CLAIM EXPIRATION PICKER */}
          <div className="bg-zinc-950 border border-yellow-400/40 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-yellow-300 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-yellow-300" /> Claim Expiration Cutoff
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setBoxForm(prev => ({
                      ...prev,
                      expiration_mode: 'exact_date',
                      claim_expires_local: prev.claim_expires_local || buildFutureLocalInput(14)
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer ${
                    boxForm.expiration_mode === 'exact_date'
                      ? 'bg-yellow-300 text-black'
                      : 'bg-black text-zinc-400 border border-zinc-800'
                  }`}
                >
                  Exact Cutoff Date/Time
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBoxForm(prev => ({ ...prev, expiration_mode: 'never' }))
                  }
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer ${
                    boxForm.expiration_mode === 'never'
                      ? 'bg-emerald-400 text-black'
                      : 'bg-black text-zinc-400 border border-zinc-800'
                  }`}
                >
                  Never Expires (Permanent Bundle)
                </button>
              </div>
            </div>

            {boxForm.expiration_mode === 'exact_date' ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input
                  type="datetime-local"
                  value={boxForm.claim_expires_local}
                  onChange={e =>
                    setBoxForm({ ...boxForm, claim_expires_local: e.target.value })
                  }
                  className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setBoxForm({
                        ...boxForm,
                        claim_expires_local: isoToLocalDatetimeInput('2027-01-06T04:59:59Z')
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-800 hover:border-yellow-300 text-[9px] font-black uppercase text-zinc-300 cursor-pointer"
                  >
                    Jan 5, 11:59 PM EST
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBoxForm({
                        ...boxForm,
                        claim_expires_local: isoToLocalDatetimeInput('2027-01-16T04:59:59Z')
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-800 hover:border-yellow-300 text-[9px] font-black uppercase text-zinc-300 cursor-pointer"
                  >
                    Jan 15, 11:59 PM EST
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBoxForm({
                        ...boxForm,
                        claim_expires_local: buildFutureLocalInput(7)
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-800 hover:border-yellow-300 text-[9px] font-black uppercase text-zinc-300 cursor-pointer"
                  >
                    +7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBoxForm({
                        ...boxForm,
                        claim_expires_local: buildFutureLocalInput(30)
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-800 hover:border-yellow-300 text-[9px] font-black uppercase text-zinc-300 cursor-pointer"
                  >
                    +30 Days
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[10px] font-bold text-emerald-300">
                ✓ Unopened drops from this template stay claimable indefinitely.
              </p>
            )}
          </div>
        </div>

        {/* STEP 2 — UNIFIED BOX CONTENTS & DROP SLOTS */}
        <div className="bg-black border border-zinc-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-widest text-yellow-300 block">
                Step 2 — Box Contents &amp; Drop Slots (Mix Guaranteed Items + Mystery Rolls)
              </span>
              <span className="text-[10px] font-bold text-zinc-400">
                Add specific or RNG guaranteed items (including multiple Booster Packs, Random Cards, or Random Avatars) AND/OR 1–5 weighted Mystery Roll Slots!
              </span>
            </div>

            <div className="flex items-center gap-2 bg-zinc-950 border border-yellow-400/50 rounded-xl px-3 py-1.5 shrink-0">
              <Dice5 className="w-4 h-4 text-yellow-300" />
              <span className="text-[9.5px] font-black uppercase text-zinc-200">
                Mystery Roll Slots:
              </span>
              <button
                type="button"
                onClick={() =>
                  setBoxForm(prev => ({
                    ...prev,
                    random_rolls_count: Math.max(0, Number(prev.random_rolls_count || 0) - 1)
                  }))
                }
                className="w-6 h-6 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-zinc-300 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-5 text-center font-mono text-xs font-black text-yellow-300">
                {boxForm.random_rolls_count}
              </span>
              <button
                type="button"
                onClick={() =>
                  setBoxForm(prev => {
                    const nextCount = Math.min(5, Number(prev.random_rolls_count || 0) + 1);
                    const anyOn =
                      prev.pool_include_cards ||
                      prev.pool_include_avatars ||
                      prev.pool_include_skins ||
                      prev.pool_include_hypes;
                    return {
                      ...prev,
                      random_rolls_count: nextCount,
                      ...(anyOn
                        ? {}
                        : { pool_include_cards: true, pool_weight_cards: 100 })
                    };
                  })
                }
                className="w-6 h-6 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-zinc-300 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* 2.1 LIVE UNIFIED BOX CONTENTS TRAY */}
          <div className="bg-zinc-950 border border-yellow-400/35 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-zinc-300">
                📦 Live Box Contents ({guaranteedItemsCount} Guaranteed{' '}
                {boxForm.random_rolls_count > 0
                  ? `+ ${boxForm.random_rolls_count} Mystery Roll${
                      boxForm.random_rolls_count > 1 ? 's' : ''
                    }`
                  : ''}
                )
              </span>
              {(guaranteedItemsCount > 0 || boxForm.random_rolls_count > 0) && (
                <button
                  type="button"
                  onClick={() =>
                    setBoxForm(prev => ({
                      ...prev,
                      fixed_vaulted_hypes: 0,
                      fixed_discount_code: '',
                      selected_pack_ids: [],
                      selected_skin_urls: [],
                      selected_avatar_urls: [],
                      selected_card_ids: [],
                      random_rolls_count: 0
                    }))
                  }
                  className="text-[8.5px] font-black uppercase text-zinc-500 hover:text-red-400 cursor-pointer"
                >
                  Empty Box
                </button>
              )}
            </div>

            {guaranteedItemsCount === 0 && boxForm.random_rolls_count === 0 ? (
              <div className="py-5 text-center text-xs font-bold text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                This box is currently empty — add a Guaranteed Item below or add a Mystery Roll Slot above!
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {boxForm.fixed_vaulted_hypes > 0 && (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-950/75 border border-yellow-400 text-yellow-200 text-[10.5px] font-black">
                    <GoldHypeFlameEmblem sizeClass="w-4 h-4" />
                    <span>Guaranteed: +{boxForm.fixed_vaulted_hypes} Vaulted Hypes</span>
                    <button
                      type="button"
                      onClick={() => setBoxForm(prev => ({ ...prev, fixed_vaulted_hypes: 0 }))}
                      className="text-red-300 hover:text-white cursor-pointer ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                )}

                {boxForm.fixed_discount_code.trim() && (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-950/70 border border-emerald-400/80 text-emerald-200 text-[10.5px] font-black">
                    <Ticket className="w-3.5 h-3.5 text-emerald-300" />
                    <span>
                      Voucher: {boxForm.fixed_discount_code} ({boxForm.fixed_discount_label})
                    </span>
                    <button
                      type="button"
                      onClick={() => setBoxForm(prev => ({ ...prev, fixed_discount_code: '' }))}
                      className="text-red-300 hover:text-white cursor-pointer ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                )}

                {boxForm.selected_skin_urls.map(sUrl => {
                  const sk = vaultSkins.find(s => s.image_url === sUrl);
                  return (
                    <span
                      key={`skin-${sUrl}`}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-fuchsia-950/60 border border-fuchsia-400/80 text-fuchsia-200 text-[10.5px] font-black"
                    >
                      <img
                        src={sUrl}
                        alt=""
                        className="w-5 h-3.5 rounded object-cover border border-white/25"
                      />
                      <span>Skin: {sk?.name || 'Hype Skin'}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBoxForm(prev => ({
                            ...prev,
                            selected_skin_urls: prev.selected_skin_urls.filter(x => x !== sUrl)
                          }))
                        }
                        className="text-red-300 hover:text-white cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}

                {boxForm.selected_avatar_urls.map((aUrl, aIdx) => {
                  const isRngAv = aUrl === RNG_AVATAR_EXCLUSIVE;
                  const av = isRngAv ? null : vaultAvatars.find(a => a.image_url === aUrl);
                  return (
                    <span
                      key={`av-${aUrl}-${aIdx}`}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-purple-950/60 border border-purple-400/80 text-purple-200 text-[10.5px] font-black"
                    >
                      {isRngAv ? (
                        <span>🎲 Random Avatar (Unowned First)</span>
                      ) : (
                        <>
                          <img src={aUrl} alt="" className="w-4 h-4 rounded-full object-cover" />
                          <span>Avatar: {av?.name || 'Avatar'}</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setBoxForm(prev => ({
                            ...prev,
                            selected_avatar_urls: prev.selected_avatar_urls.filter(
                              (_, i) => i !== aIdx
                            )
                          }))
                        }
                        className="text-red-300 hover:text-white cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}

                {boxForm.selected_card_ids.map((cid, cIdx) => {
                  const cd =
                    cid === RNG_CARD_ULTRA_RARE || cid === RNG_CARD_COMMON_RARE
                      ? null
                      : cards.find(c => String(c.id) === cid);
                  const chipLabel =
                    cid === RNG_CARD_ULTRA_RARE
                      ? '🎲 Random Ultra Rare Card (Sealed)'
                      : cid === RNG_CARD_COMMON_RARE
                      ? '🎲 Random Common/Rare Card (Sealed)'
                      : `🃏 Sealed 1-Card Pack: ${cd?.name || 'Trading Card'}`;

                  return (
                    <span
                      key={`card-${cid}-${cIdx}`}
                      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[10.5px] font-black ${
                        cid === RNG_CARD_ULTRA_RARE
                          ? 'bg-amber-950/75 border border-yellow-300 text-yellow-200'
                          : 'bg-sky-950/60 border border-sky-400/80 text-sky-200'
                      }`}
                    >
                      <span>{chipLabel}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBoxForm(prev => ({
                            ...prev,
                            selected_card_ids: prev.selected_card_ids.filter((_, i) => i !== cIdx)
                          }))
                        }
                        className="text-red-300 hover:text-white cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}

                {boxForm.selected_pack_ids.map((rawPid, pIdx) => {
                  const { packId, forceUltraSlot4 } = parsePackSelectionToken(rawPid);
                  const pk = packs.find(p => String(p.id) === packId);
                  return (
                    <span
                      key={`pack-${rawPid}-${pIdx}`}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10.5px] font-black ${
                        forceUltraSlot4
                          ? 'bg-gradient-to-r from-amber-950 via-yellow-900/60 to-amber-950 border-2 border-yellow-300 text-yellow-200 shadow-[0_0_14px_rgba(250,204,21,0.3)]'
                          : 'bg-amber-950/80 border border-yellow-300 text-yellow-100'
                      }`}
                    >
                      <span>
                        {forceUltraSlot4 ? '⚡' : '📦'} Pack #{pIdx + 1}:{' '}
                        {pk?.title || 'Booster Pack'}
                        {forceUltraSlot4 ? ' (w/ Ultra Rare Included)' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBoxForm(prev => ({
                            ...prev,
                            selected_pack_ids: prev.selected_pack_ids.filter((_, i) => i !== pIdx)
                          }))
                        }
                        className="text-red-300 hover:text-white cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}

                {Array.from({ length: boxForm.random_rolls_count }).map((_, rIdx) => (
                  <span
                    key={`mystery-slot-${rIdx}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-dashed border-yellow-300 text-yellow-300 text-[10.5px] font-black"
                  >
                    <Dice5 className="w-3.5 h-3.5" />
                    <span>Mystery Roll #{rIdx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setBoxForm(prev => ({
                          ...prev,
                          random_rolls_count: Math.max(0, prev.random_rolls_count - 1)
                        }))
                      }
                      className="text-zinc-400 hover:text-red-300 cursor-pointer ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 2.2 UNIFIED "+ ADD GUARANTEED ITEM" BAR */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <span className="text-[9.5px] font-black uppercase tracking-wider text-yellow-300 block">
              + Add Guaranteed Item to Box
            </span>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'hypes', label: '🔥 Vaulted Hypes' },
                  { id: 'pack', label: '📦 Booster Pack' },
                  { id: 'skin', label: '💳 Hype Card Skin' },
                  { id: 'avatar', label: '👤 Avatar (Random or Specific)' },
                  { id: 'card', label: '🃏 Sealed Card (Random or Specific)' },
                  { id: 'promo', label: '🎟️ Store Promo Voucher' }
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveAddType(tab.id)}
                  className={`px-3 py-1.5 rounded-xl border text-[9.5px] font-black uppercase cursor-pointer transition-colors ${
                    activeAddType === tab.id
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-black text-zinc-300 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              {activeAddType === 'hypes' && (
                <>
                  <div className="flex items-center gap-2 flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2">
                    <GoldHypeFlameEmblem sizeClass="w-4 h-4" />
                    <span className="text-xs font-black text-zinc-300">Vaulted Hypes Amount:</span>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={draftHypesToAdd}
                      onChange={e => setDraftHypesToAdd(Math.max(1, Number(e.target.value) || 1))}
                      className="w-24 bg-zinc-900 border border-yellow-400/50 rounded-lg px-2.5 py-1 text-center text-xs font-black text-yellow-300 ml-auto"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[5, 10, 25, 50].map(presetAmt => (
                      <button
                        key={presetAmt}
                        type="button"
                        onClick={() => {
                          setBoxForm(prev => ({
                            ...prev,
                            fixed_vaulted_hypes: presetAmt
                          }));
                          if (setIsDirty) setIsDirty(true);
                        }}
                        className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black text-yellow-200 cursor-pointer"
                      >
                        Set +{presetAmt}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeAddType === 'pack' && (
                <select
                  value={pickPackId}
                  onChange={e => setPickPackId(e.target.value)}
                  className="flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white"
                >
                  <option value="">-- Choose Booster Pack (Standard or w/ Ultra Rare Included!) --</option>
                  <optgroup label="📦 Standard Booster Packs (Normal Store Odds)">
                    {packs.map(pk => (
                      <option key={pk.id} value={pk.id}>
                        📦 {pk.title} ({pk.cards_per_pack || 4} Cards — Standard Odds)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="⚡ VIP Booster Packs (4th Card = Random Ultra Rare + PREM Gold Wrapper)">
                    {packs.map(pk => (
                      <option key={`${pk.id}::ultra`} value={`${pk.id}::ultra`}>
                        ⚡ {pk.title} w/ Ultra Rare Included ({pk.cards_per_pack || 4} Cards)
                      </option>
                    ))}
                  </optgroup>
                </select>
              )}

              {activeAddType === 'skin' && (
                <select
                  value={pickSkinUrl}
                  onChange={e => setPickSkinUrl(e.target.value)}
                  className="flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white"
                >
                  <option value="">-- Choose Hype Card Skin --</option>
                  {vaultSkins.map(sk => (
                    <option key={sk.id} value={sk.image_url}>
                      {sk.name}
                    </option>
                  ))}
                </select>
              )}

              {activeAddType === 'avatar' && (
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBoxForm(prev => ({
                        ...prev,
                        selected_avatar_urls: [...prev.selected_avatar_urls, RNG_AVATAR_EXCLUSIVE]
                      }));
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-400 text-purple-200 hover:text-black border border-purple-400/60 text-[10px] font-black uppercase tracking-wider cursor-pointer shrink-0"
                  >
                    🎲 + Random Avatar
                  </button>
                  <select
                    value={pickAvatarUrl}
                    onChange={e => setPickAvatarUrl(e.target.value)}
                    className="flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white"
                  >
                    <option value="">-- Or Choose Specific Exclusive Avatar --</option>
                    <option value={RNG_AVATAR_EXCLUSIVE}>
                      🎲 Random Exclusive Avatar (Rolls Unowned First!)
                    </option>
                    {vaultAvatars.map(av => (
                      <option key={av.id} value={av.image_url}>
                        {av.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeAddType === 'card' && (
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setBoxForm(prev => ({
                          ...prev,
                          selected_card_ids: [...prev.selected_card_ids, RNG_CARD_COMMON_RARE]
                        }));
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className="px-3 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-300 text-sky-200 hover:text-black border border-sky-400/60 text-[9.5px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      🎲 + Random Common/Rare
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBoxForm(prev => ({
                          ...prev,
                          selected_card_ids: [...prev.selected_card_ids, RNG_CARD_ULTRA_RARE]
                        }));
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className="px-3 py-2.5 rounded-xl bg-yellow-400/20 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/60 text-[9.5px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      🎲 + Random Ultra Rare
                    </button>
                  </div>

                  <select
                    value={pickCardId}
                    onChange={e => setPickCardId(e.target.value)}
                    className="flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white"
                  >
                    <option value="">-- Or Choose Specific Card (Delivered Sealed) --</option>
                    <option value={RNG_CARD_COMMON_RARE}>
                      🎲 Random Common / Rare Card (80% Common / 20% Rare • Sealed)
                    </option>
                    <option value={RNG_CARD_ULTRA_RARE}>
                      🎲 Random Ultra Rare Card (100% Ultra Chase • Sealed)
                    </option>
                    {cards.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({normalizeRarity(c.rarity).toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeAddType === 'promo' && (
                <div className="flex-1 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={draftPromoCode}
                      onChange={e => setDraftPromoCode(e.target.value)}
                      placeholder="Code (e.g. NOV26manga20)"
                      className="bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono font-black text-emerald-300"
                    />
                    <input
                      type="text"
                      value={draftPromoLabel}
                      onChange={e => setDraftPromoLabel(e.target.value)}
                      placeholder="Label (e.g. 20% Off Store)"
                      className="bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                    />
                    <input
                      type="text"
                      value={draftPromoUrl}
                      onChange={e => setDraftPromoUrl(e.target.value)}
                      placeholder="https://shopsaturdayam.com"
                      className="bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-300"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-black uppercase text-zinc-400">
                    <Tag className="w-3 h-3 text-emerald-400" />
                    <span>Quick Codes:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPromoCode('NOV26manga20');
                        setDraftPromoLabel('20% Off Saturday AM Store');
                      }}
                      className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-zinc-700 cursor-pointer"
                    >
                      NOV26manga20 (20% Off)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPromoCode('NOV26hype10');
                        setDraftPromoLabel('10% Off Saturday AM Store');
                      }}
                      className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-zinc-700 cursor-pointer"
                    >
                      NOV26hype10 (10% Off)
                    </button>
                    <span className="text-zinc-500 ml-auto">
                      🔒 Saved privately to recipient&apos;s Profile Vouchers
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleAddGuaranteedItemToBox}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add to Box
              </button>
            </div>
          </div>

          {/* 2.3 MYSTERY ROLL POOL & AUTO-CALCULATING ODDS */}
          {boxForm.random_rolls_count > 0 && (
            <div className="bg-zinc-950 border border-yellow-400/50 rounded-2xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-yellow-300 flex items-center gap-1.5">
                    <Dice5 className="w-3.5 h-3.5" /> Mystery Roll Pool Configuration (
                    {boxForm.random_rolls_count} Roll{boxForm.random_rolls_count > 1 ? 's' : ''})
                  </span>
                  <span className="text-[9.5px] font-bold text-zinc-400">
                    Check which item types can drop from Mystery Rolls. Editing any % automatically recalculates the others to 100%!
                  </span>
                </div>

                {checkedPoolCategoriesCount >= 2 && (
                  <button
                    type="button"
                    onClick={handleSplitCategoryWeightsEvenly}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-zinc-200 hover:text-black border border-zinc-700 text-[8.5px] font-black uppercase cursor-pointer"
                  >
                    Split Odds Evenly
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(
                  [
                    {
                      cat: 'cards' as PoolCatKey,
                      checked: boxForm.pool_include_cards,
                      weight: boxForm.pool_weight_cards,
                      label: '🃏 Trading Cards',
                      accent: 'border-sky-400/60 text-sky-200'
                    },
                    {
                      cat: 'avatars' as PoolCatKey,
                      checked: boxForm.pool_include_avatars,
                      weight: boxForm.pool_weight_avatars,
                      label: '👤 Avatars (Unowned)',
                      accent: 'border-purple-400/60 text-purple-200'
                    },
                    {
                      cat: 'skins' as PoolCatKey,
                      checked: boxForm.pool_include_skins,
                      weight: boxForm.pool_weight_skins,
                      label: '💳 Card Skins',
                      accent: 'border-fuchsia-400/60 text-fuchsia-200'
                    },
                    {
                      cat: 'hypes' as PoolCatKey,
                      checked: boxForm.pool_include_hypes,
                      weight: boxForm.pool_weight_hypes,
                      label: '🔥 Vaulted Hypes',
                      accent: 'border-yellow-400/70 text-yellow-200'
                    }
                  ]
                ).map(item => (
                  <div
                    key={item.cat}
                    className={`rounded-xl p-3 border transition-all space-y-2.5 ${
                      item.checked
                        ? `bg-black ${item.accent}`
                        : 'bg-black/40 border-zinc-800 text-zinc-500'
                    }`}
                  >
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="text-[10px] font-black uppercase">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={e => handleTogglePoolCategory(item.cat, e.target.checked)}
                        className="accent-yellow-300 w-4 h-4 cursor-pointer"
                      />
                    </label>

                    {item.checked && (
                      <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[8.5px] font-black uppercase text-zinc-400 flex items-center gap-0.5">
                            <Percent className="w-2.5 h-2.5" /> Pull Odds
                          </span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              disabled={checkedPoolCategoriesCount <= 1}
                              value={checkedPoolCategoriesCount <= 1 ? 100 : item.weight}
                              onChange={e =>
                                handleChangeCategoryWeight(item.cat, Number(e.target.value))
                              }
                              className="w-14 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-right text-xs font-mono font-black text-white disabled:opacity-60"
                            />
                            <span className="text-[10px] font-black text-zinc-400">%</span>
                          </div>
                        </div>

                        {checkedPoolCategoriesCount >= 2 && (
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={item.weight}
                            onChange={e =>
                              handleChangeCategoryWeight(item.cat, Number(e.target.value))
                            }
                            className="w-full accent-yellow-300 cursor-pointer"
                          />
                        )}

                        {item.cat === 'hypes' && (
                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <div>
                              <span className="block text-[7.5px] font-black uppercase text-zinc-400">
                                Min Hypes
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={500}
                                value={boxForm.pool_hypes_min}
                                onChange={e =>
                                  setBoxForm(prev => ({
                                    ...prev,
                                    pool_hypes_min: Math.max(1, Number(e.target.value) || 1)
                                  }))
                                }
                                className="w-full bg-zinc-900 border border-zinc-700 rounded px-1.5 py-1 text-[11px] font-black text-yellow-300"
                              />
                            </div>
                            <div>
                              <span className="block text-[7.5px] font-black uppercase text-zinc-400">
                                Max Hypes
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={1000}
                                value={boxForm.pool_hypes_max}
                                onChange={e =>
                                  setBoxForm(prev => ({
                                    ...prev,
                                    pool_hypes_max: Math.max(
                                      prev.pool_hypes_min,
                                      Number(e.target.value) || prev.pool_hypes_min
                                    )
                                  }))
                                }
                                className="w-full bg-zinc-900 border border-zinc-700 rounded px-1.5 py-1 text-[11px] font-black text-yellow-300"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {boxForm.pool_include_cards && (
                <div className="bg-black border border-zinc-800 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[9px] font-black uppercase text-sky-300">
                      Card Rarity Sub-Odds (Auto-Balances to 100% — Set Ultra Rare to 100% for Guaranteed Ultra!)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setBoxForm(prev => ({
                            ...prev,
                            odds_common: 0,
                            odds_rare: 0,
                            odds_ultra_rare: 100
                          }))
                        }
                        className="px-2 py-0.5 rounded bg-yellow-400/20 hover:bg-yellow-300 text-yellow-300 hover:text-black border border-yellow-400/50 text-[8px] font-black uppercase cursor-pointer"
                      >
                        100% Guaranteed Ultra Rare
                      </button>
                      <span className="text-[9px] font-mono font-black uppercase text-emerald-400">
                        Total: {cardOddsTotal}%
                      </span>
                    </div>
                  </div>

                  {distinctCardSets.length > 1 && (
                    <div>
                      <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                        Restrict Card Rolls to Set (Optional)
                      </label>
                      <select
                        value={boxForm.pool_card_set_name}
                        onChange={e =>
                          setBoxForm({ ...boxForm, pool_card_set_name: e.target.value })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                      >
                        <option value="">All Active Pullable Sets</option>
                        {distinctCardSets.map(sName => (
                          <option key={sName} value={sName}>
                            {sName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          key: 'odds_common' as RarityOddKey,
                          label: 'Common %',
                          val: boxForm.odds_common,
                          tone: 'text-sky-300'
                        },
                        {
                          key: 'odds_rare' as RarityOddKey,
                          label: 'Rare %',
                          val: boxForm.odds_rare,
                          tone: 'text-purple-300'
                        },
                        {
                          key: 'odds_ultra_rare' as RarityOddKey,
                          label: 'Ultra Rare %',
                          val: boxForm.odds_ultra_rare,
                          tone: 'text-yellow-300'
                        }
                      ]
                    ).map(r => (
                      <div
                        key={r.key}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <label className={`text-[8.5px] font-black uppercase ${r.tone}`}>
                            {r.label}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={r.val}
                            onChange={e => handleChangeRarityOdd(r.key, Number(e.target.value))}
                            className={`w-16 bg-black border border-zinc-700 rounded-lg px-2 py-1 text-right text-xs font-mono font-black ${r.tone}`}
                          />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={r.val}
                          onChange={e => handleChangeRarityOdd(r.key, Number(e.target.value))}
                          className="w-full accent-yellow-300 cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-[0_0_24px_rgba(250,204,21,0.35)]"
        >
          {saving
            ? 'Saving Hype Box...'
            : editingBoxId
            ? 'Update Saved Hype Box'
            : '+ Save Hype Box to Vault'}
        </button>
      </form>

      {/* SAVED HYPE BOXES LIST */}
      <div className="space-y-3 pt-2 border-t border-zinc-800">
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block">
          Saved Hype Boxes ({hypeBoxes.length})
        </span>

        {hypeBoxes.length === 0 ? (
          <div className="bg-black border border-dashed border-zinc-800 rounded-2xl p-6 text-center text-xs font-bold text-zinc-500">
            No Hype Boxes saved yet — pick a Quick Fill template above and click Save!
          </div>
        ) : (
          hypeBoxes.map(hb => {
            const items = extractUnifiedBoxItems(hb);
            const activePoolSummary: string[] = [];
            if (hb.random_rolls_count > 0) {
              if (hb.pool_include_cards) {
                activePoolSummary.push(
                  Number(hb.odds_ultra_rare) === 100 && Number(hb.pool_weight_cards ?? 100) === 100
                    ? '100% Guaranteed Ultra Rare Card'
                    : `Cards ${hb.pool_weight_cards ?? 100}%`
                );
              }
              if (hb.pool_include_avatars) {
                activePoolSummary.push(`Avatars ${hb.pool_weight_avatars ?? 0}%`);
              }
              if (hb.pool_include_skins) {
                activePoolSummary.push(`Skins ${hb.pool_weight_skins ?? 0}%`);
              }
              if (hb.pool_include_hypes) {
                activePoolSummary.push(
                  `Hypes(${hb.pool_hypes_min ?? 5}-${hb.pool_hypes_max ?? 15}) ${
                    hb.pool_weight_hypes ?? 0
                  }%`
                );
              }
            }

            return (
              <div
                key={hb.id}
                className="bg-black border border-zinc-800 hover:border-yellow-400/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <CompactCrateBadge customArtUrl={hb.custom_box_image_url} />
                  <div>
                    <h4 className="text-sm font-black uppercase text-white">{hb.title}</h4>
                    <p className="text-[10px] font-bold text-zinc-400">
                      {hb.fixed_vaulted_hypes > 0 ? `+${hb.fixed_vaulted_hypes} Hypes • ` : ''}
                      {hb.fixed_discount_code ? `Voucher: ${hb.fixed_discount_code} • ` : ''}
                      {items.packIds.length > 0 ? `${items.packIds.length}x Pack • ` : ''}
                      {items.skinUrls.length > 0 ? `${items.skinUrls.length}x Skin • ` : ''}
                      {items.avatarUrls.length > 0 ? `${items.avatarUrls.length}x Avatar • ` : ''}
                      {items.cardIds.length > 0 ? `${items.cardIds.length}x Card • ` : ''}
                      {hb.random_rolls_count > 0
                        ? `${hb.random_rolls_count}x Roll (${activePoolSummary.join(' / ')}) • `
                        : ''}
                      {hb.claim_expires_at
                        ? `Cutoff: ${new Date(hb.claim_expires_at).toLocaleDateString()}`
                        : 'Never Expires'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchTestOpen(hb)}
                    className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 font-black uppercase text-[9.5px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Test Open
                  </button>

                  <button
                    type="button"
                    onClick={() => openDispatchModalForBox(hb)}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black font-black uppercase text-[9.5px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" /> Send Drop
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDeployTarget({
                        id: hb.id,
                        type: 'hype_box',
                        title: hb.title,
                        subtitle: hb.subtitle || 'Hype Box Drop',
                        imageUrl: hb.custom_box_image_url || HYPE_ICON_FULL_URL,
                        inStore: false,
                        priceDollars: 0
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-yellow-300 border border-zinc-700 font-black uppercase text-[9.5px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" /> Contest Rank
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const incC = Boolean(hb.pool_include_cards ?? true);
                      const incA = Boolean(hb.pool_include_avatars ?? false);
                      const incS = Boolean(hb.pool_include_skins ?? false);
                      const incH = Boolean(hb.pool_include_hypes ?? false);
                      const loadedWeights = rebalanceActivePoolCategories(
                        { cards: incC, avatars: incA, skins: incS, hypes: incH },
                        {
                          cards: Number(hb.pool_weight_cards ?? 0),
                          avatars: Number(hb.pool_weight_avatars ?? 0),
                          skins: Number(hb.pool_weight_skins ?? 0),
                          hypes: Number(hb.pool_weight_hypes ?? 0)
                        }
                      );

                      setEditingBoxId(hb.id);
                      setBoxForm({
                        title: hb.title || '',
                        subtitle: hb.subtitle || '',
                        sender_message: hb.sender_message || '',
                        box_skin: hb.box_skin || 'holiday',
                        custom_box_image_url: hb.custom_box_image_url || '',
                        single_card_wrapper_url: hb.single_card_wrapper_url || '',
                        expiration_mode: hb.claim_expires_at ? 'exact_date' : 'never',
                        claim_expires_local: hb.claim_expires_at
                          ? isoToLocalDatetimeInput(hb.claim_expires_at)
                          : buildFutureLocalInput(14),
                        selected_pack_ids: items.packIds,
                        selected_card_ids: items.cardIds,
                        selected_skin_urls: items.skinUrls,
                        selected_avatar_urls: items.avatarUrls,
                        selected_book_ids: [],
                        fixed_vaulted_hypes: Number(hb.fixed_vaulted_hypes || 0),
                        fixed_discount_code: hb.fixed_discount_code || '',
                        fixed_discount_label:
                          hb.fixed_discount_label || 'VIP Store Promo Code',
                        discount_shop_url: items.discountShopUrl || DEFAULT_MERCH_STORE_URL,
                        random_rolls_count: Number(hb.random_rolls_count || 0),
                        pool_include_cards: incC,
                        pool_include_avatars: incA,
                        pool_include_skins: incS,
                        pool_include_hypes: incH,
                        pool_include_books: false,
                        pool_weight_cards: loadedWeights.cards,
                        pool_weight_avatars: loadedWeights.avatars,
                        pool_weight_skins: loadedWeights.skins,
                        pool_weight_hypes: loadedWeights.hypes,
                        pool_hypes_min: Number(hb.pool_hypes_min ?? 5),
                        pool_hypes_max: Number(hb.pool_hypes_max ?? 15),
                        pool_card_set_name: hb.pool_card_set_name || '',
                        odds_common: Number(hb.odds_common ?? 80),
                        odds_rare: Number(hb.odds_rare ?? 20),
                        odds_ultra_rare: Number(hb.odds_ultra_rare ?? 0)
                      });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="p-2 text-zinc-400 hover:text-yellow-300 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('Delete Hype Box?')) {
                        await supabase.from('collectable_hype_boxes').delete().eq('id', hb.id);
                        await fetchVaultData();
                      }
                    }}
                    className="p-2 text-zinc-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};