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
import { resolveDesignatedSingleCardWrappers } from '../Components/BundleVisualShowcase';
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

const DEFAULT_WRAPPER_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const DEFAULT_TARGET_SET_SIZE = 50;
const BOOSTER_WRAPPER_DRAFT_KEY = 'am_booster_wrapper_draft';
const CARD_TEMPLATES_STORAGE_KEY = 'am_trading_card_templates_v1';
const UNASSIGNED_VAULT_SET_LABEL = 'Unassigned Vault';

const ALL_RARITIES: CardRarity[] = ['common', 'rare', 'ultra_rare'];
const RARITY_SORT_RANK: Record<CardRarity, number> = {
  common: 0,
  rare: 1,
  ultra_rare: 2
};

const normalizeSetKey = (s?: string | null): string =>
  String(s || UNASSIGNED_VAULT_SET_LABEL)
    .trim()
    .toLowerCase();

const padCardNumber = (n: number): string => String(Math.max(1, n)).padStart(3, '0');

const isoToLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const buildFutureLocalInput = (daysFromNow: number): string => {
  const d = new Date(Date.now() + daysFromNow * 86400 * 1000);
  d.setHours(23, 59, 0, 0);
  return isoToLocalInput(d.toISOString());
};

const resolvePackTargetSize = (packLike: any, activeCardCount = 0): number => {
  const rawTarget = Number(
    packLike?.target_set_size ??
      packLike?.set_total ??
      packLike?.book_config?.target_set_size ??
      DEFAULT_TARGET_SET_SIZE
  );
  const cleanTarget =
    Number.isFinite(rawTarget) && rawTarget > 0 ? Math.round(rawTarget) : DEFAULT_TARGET_SET_SIZE;
  return Math.max(activeCardCount, cleanTarget);
};

const broadcastCollectablesSync = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('tradingCardsUpdated'));
  window.dispatchEvent(new Event('tradingCardPacksUpdated'));
  window.dispatchEvent(new Event('vaultUpdated'));
  window.dispatchEvent(new Event('storeCatalogUpdated'));
  window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
};

export const buildDynamicPackSlotBreakdown = (opts: {
  cardsPerPack: number;
  slot3RareOdds: number;
  slot4UltraOdds: number;
  pinnedClimaxTitle?: string | null;
}): { slotLabel: string; oddsLabel: string; toneClass: string }[] => {
  const count = Math.max(1, Math.round(Number(opts.cardsPerPack) || 4));
  const s3Rare = Math.max(0, Math.min(100, Number(opts.slot3RareOdds ?? 20)));
  const s4Ultra = Math.max(0, Math.min(100, Number(opts.slot4UltraOdds ?? 15)));
  const pinned = opts.pinnedClimaxTitle?.trim() || '';

  if (count === 1) {
    return [
      {
        slotLabel: 'Slot 1 (Climax Hit)',
        oddsLabel: pinned
          ? `Guaranteed ${pinned}`
          : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`,
        toneClass: 'text-yellow-300'
      }
    ];
  }

  if (count === 2) {
    return [
      {
        slotLabel: 'Slot 1 (Base)',
        oddsLabel: '100% Common',
        toneClass: 'text-sky-300'
      },
      {
        slotLabel: 'Slot 2 (Climax Hit)',
        oddsLabel: pinned
          ? `Guaranteed ${pinned}`
          : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`,
        toneClass: 'text-yellow-300'
      }
    ];
  }

  const baseEndSlot = count - 2;
  const flexSlot = count - 1;
  const climaxSlot = count;

  return [
    {
      slotLabel:
        baseEndSlot === 1
          ? 'Slot 1 (Base)'
          : `Slots 1–${baseEndSlot} (Base)`,
      oddsLabel: '100% Common',
      toneClass: 'text-sky-300'
    },
    {
      slotLabel: `Slot ${flexSlot} (Flex Bonus)`,
      oddsLabel: `${100 - s3Rare}% Common / ${s3Rare}% Rare`,
      toneClass: 'text-purple-300'
    },
    {
      slotLabel: `Slot ${climaxSlot} (Climax Hit)`,
      oddsLabel: pinned
        ? `Guaranteed ${pinned}`
        : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`,
      toneClass: 'text-yellow-300'
    }
  ];
};

type BulkRarityMode =
  | 'common_and_rare'
  | 'ultra_only'
  | 'all_three'
  | 'common_only'
  | 'rare_only';

interface BulkLayerItem {
  id: string;
  name: string;
  file: File;
  preview: string;
}

interface BulkCardDraftGroup {
  key: string;
  displayName: string;
  seriesSlug: string;
  rarityMode: BulkRarityMode;
  layers: BulkLayerItem[];
  status: 'pending' | 'uploading' | 'done' | 'error';
  errorMsg?: string;
}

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

interface DeleteChallengeTarget {
  kind: 'card' | 'pack';
  id: string;
  title: string;
  subtitle: string;
  rawRow: any;
}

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

const readSavedTemplates = (): CardLayoutTemplate[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CARD_TEMPLATES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeSavedTemplates = (list: CardLayoutTemplate[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CARD_TEMPLATES_STORAGE_KEY, JSON.stringify(list));
  } catch {}
};

const applyTemplateToCardData = (
  tpl: CardLayoutTemplate,
  existingLayers: CardLayerItem[],
  existingTitleCfg: CardTitleConfig,
  targetRarity?: CardRarity
): { layers: CardLayerItem[]; titleConfig: CardTitleConfig } => {
  const updatedLayers: CardLayerItem[] = existingLayers.map((l, idx) => {
    const slot = tpl.layerSlots[idx];
    if (!slot) return { ...l };
    return {
      ...l,
      x: slot.x,
      y: slot.y,
      scale: slot.scale,
      depth: slot.depth,
      break_frame: slot.break_frame || 'inside',
      shadow_enabled: slot.shadow_enabled,
      shadow_strength: slot.shadow_strength,
      aura_enabled: slot.aura_enabled ?? l.aura_enabled,
      aura_color: slot.aura_color ?? l.aura_color,
      aura_strength: slot.aura_strength ?? l.aura_strength
    };
  });

  const mappedOrder: string[] = [];
  tpl.stackPattern.forEach(token => {
    if (token.startsWith('slot_')) {
      const sIdx = Number(token.replace('slot_', ''));
      if (!isNaN(sIdx) && updatedLayers[sIdx]) {
        mappedOrder.push(updatedLayers[sIdx].id);
      }
    } else if (token === 'title' || token === 'series_logo' || token === 'foil_stamp') {
      mappedOrder.push(token);
    }
  });

  const finalOrder = computeUnifiedStackOrder(updatedLayers, mappedOrder);
  const isUltra = targetRarity ? targetRarity === 'ultra_rare' : undefined;

  const updatedTitleCfg: CardTitleConfig = {
    ...existingTitleCfg,
    ...tpl.titleConfig,
    ...(isUltra === false
      ? {
          ultra_aura_enabled: false,
          foil_mode: 'off'
        }
      : isUltra === true
      ? {
          ultra_aura_enabled: tpl.titleConfig.ultra_aura_enabled ?? true,
          foil_mode: tpl.titleConfig.foil_mode === 'off' ? 'off' : 'on'
        }
      : {}),
    text: existingTitleCfg.text,
    series_logo_url: existingTitleCfg.series_logo_url,
    stack_order: finalOrder
  };

  return { layers: updatedLayers, titleConfig: updatedTitleCfg };
};

const getBulkLayerSlotMeta = (index: number) => {
  const palette = [
    { borderClass: 'border-amber-500/60', textClass: 'text-amber-300' },
    { borderClass: 'border-cyan-500/60', textClass: 'text-cyan-300' },
    { borderClass: 'border-emerald-500/60', textClass: 'text-emerald-300' },
    { borderClass: 'border-purple-500/60', textClass: 'text-purple-300' }
  ];
  const style = palette[index % palette.length];
  return {
    label: String(index + 1),
    borderClass: style.borderClass,
    textClass: style.textClass,
    fitClass: index === 0 ? 'object-cover' : 'object-contain'
  };
};

const prettifyCardName = (rawKey: string): string =>
  rawKey
    .replace(/__ULTRA$/i, '')
    .replace(/\b(ultra|chase)\b/gi, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());

const inspectFileTransparencyRatio = (file: File): Promise<number> =>
  new Promise(resolve => {
    if (/\.jpe?g$/i.test(file.name)) {
      resolve(0);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = 48;
        const h = 64;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(0);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        let transparentPixels = 0;
        const total = w * h;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 220) transparentPixels++;
        }
        URL.revokeObjectURL(url);
        resolve(transparentPixels / total);
      } catch {
        URL.revokeObjectURL(url);
        resolve(0);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    img.src = url;
  });

const buildDefaultTitleConfigForRarity = (rarity: CardRarity): CardTitleConfig => ({
  text: '',
  show_text: true,
  x: 82,
  y: 50,
  scale: 100,
  fill_color: '#ffffff',
  name_blend_mode: 'overlay',
  name_direction: 'up',
  name_opacity: 85,
  name_font_id: 'anton',
  title_shadow_enabled: true,
  title_shadow_strength: 75,
  title_depth: 14,
  rarity_glow_id: 'auto',
  rarity_glow_strength: rarity === 'ultra_rare' ? 90 : rarity === 'rare' ? 75 : 30,
  ultra_aura_enabled: rarity === 'ultra_rare',
  ultra_aura_intensity: 85,
  ultra_aura_color: 'gold',
  foil_mode: rarity === 'ultra_rare' ? 'on' : 'off',
  foil_intensity: 65,
  hide_base_bg: true,
  foil_stamp_enabled: true,
  foil_stamp_style: 'none',
  foil_stamp_logo_id: 'saturday_am',
  foil_stamp_x: 84,
  foil_stamp_y: 92,
  foil_stamp_scale: 100,
  foil_stamp_depth: 16,
  stamp_glow_size: 0,
  stamp_shadow_size: 6,
  series_logo_url: '',
  show_series_logo: false,
  logo_x: 22,
  logo_y: 12,
  logo_scale: 100,
  logo_depth: 16,
  series_logo_glow_enabled: false,
  series_logo_glow_size: 8,
  series_logo_glow_color: '#ffffff',
  series_logo_shadow_enabled: true,
  series_logo_shadow_size: 6,
  stack_order: ['title', 'series_logo', 'foil_stamp'],
  set_total: padCardNumber(DEFAULT_TARGET_SET_SIZE),
  art_vibrancy: 112,
  bg_preset_id: SLEEK_BG_PRESETS[0].id
});

interface RarityTierDraft {
  existingId: string | null;
  preservedSetName: string | null;
  preservedCardNumber: string | null;
  bgImageUrl: string;
  bgZoom: number;
  layers: CardLayerItem[];
  titleConfig: CardTitleConfig;
}

const cloneLayers = (list: CardLayerItem[]): CardLayerItem[] => list.map(l => ({ ...l }));

const cloneTitleConfig = (cfg: CardTitleConfig): CardTitleConfig => ({
  ...cfg,
  stack_order: Array.isArray(cfg.stack_order)
    ? [...cfg.stack_order]
    : ['title', 'series_logo', 'foil_stamp']
});

const createFreshDraft = (rarity: CardRarity): RarityTierDraft => ({
  existingId: null,
  preservedSetName: null,
  preservedCardNumber: null,
  bgImageUrl: SLEEK_BG_PRESETS[0].url,
  bgZoom: 104,
  layers: [],
  titleConfig: buildDefaultTitleConfigForRarity(rarity)
});

export const TradingCardMaker: React.FC<{
  Dropzone: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) => {
  const { seriesList = [] } = useSeriesData();
  const [subView, setSubView] = useState<'cards' | 'packs'>('cards');
  const [cards, setCards] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [savingWrapper, setSavingWrapper] = useState(false);
  const [deployTarget, setDeployTarget] = useState<VaultDeployTarget | null>(null);

  const [deleteChallenge, setDeleteChallenge] = useState<DeleteChallengeTarget | null>(null);
  const [deleteChallengeInput, setDeleteChallengeInput] = useState<string>('');
  const [deletingBusy, setDeletingBusy] = useState<boolean>(false);

  const simOwnedIdsRef = useRef<Set<string>>(new Set());

  const [showBulkDrawer, setShowBulkDrawer] = useState(false);
  const [bulkQueue, setBulkQueue] = useState<BulkCardDraftGroup[]>([]);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkProgressText, setBulkProgressText] = useState('');
  const [bulkDragging, setBulkDragging] = useState(false);
  const [bulkGroupMode, setBulkGroupMode] = useState<'auto' | 'folder' | 'filename'>('auto');
  const [bulkImportSummary, setBulkImportSummary] = useState('');
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkFolderInputRef = useRef<HTMLInputElement | null>(null);
  const [draggingLayer, setDraggingLayer] = useState<{
    rowIdx: number;
    layerIdx: number;
  } | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<{
    rowIdx: number;
    layerIdx: number | null;
  } | null>(null);

  const [templates, setTemplates] = useState<CardLayoutTemplate[]>(() => readSavedTemplates());
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [newTemplateName, setNewTemplateName] = useState<string>('');
  const [selectedVaultCardIds, setSelectedVaultCardIds] = useState<string[]>([]);
  const [applyingBatchTemplate, setApplyingBatchTemplate] = useState(false);
  const [vaultSearchQuery, setVaultSearchQuery] = useState<string>('');

  const [previewMode, setPreviewMode] = useState<'drag' | 'tilt'>('drag');
  const [activeTargetId, setActiveTargetId] = useState<string>('title');
  const [expandedLayerId, setExpandedLayerId] = useState<string | null>('title');

  const [saveMode, setSaveMode] = useState<'set' | 'single'>('set');
  const [independentTiers, setIndependentTiers] = useState<boolean>(true);
  const [enabledTiers, setEnabledTiers] = useState<Record<CardRarity, boolean>>({
    common: true,
    rare: true,
    ultra_rare: false
  });
  const [tierDrafts, setTierDrafts] = useState<Record<CardRarity, RarityTierDraft>>(() => ({
    common: createFreshDraft('common'),
    rare: createFreshDraft('rare'),
    ultra_rare: createFreshDraft('ultra_rare')
  }));

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardName, setCardName] = useState('');
  const [seriesSlug, setSeriesSlug] = useState('');
  const [rarity, setRarity] = useState<CardRarity>('rare');
  const [bgImageUrl, setBgImageUrl] = useState(SLEEK_BG_PRESETS[0].url);
  const [bgZoom, setBgZoom] = useState<number>(104);
  const [layers, setLayers] = useState<CardLayerItem[]>([]);
  const [titleConfig, setTitleConfig] = useState<CardTitleConfig>(() =>
    buildDefaultTitleConfigForRarity('rare')
  );

  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [poolSearchQuery, setPoolSearchQuery] = useState<string>('');
  const [poolFilterMode, setPoolFilterMode] = useState<'all' | 'unassigned' | 'selected'>('all');
  const [wrapperCleanUrl, setWrapperCleanUrl] = useState<string>(DEFAULT_WRAPPER_URL);
  const [wrapperCrop, setWrapperCrop] = useState<WrapperCropConfig>({
    x: 50,
    y: 50,
    zoom: 100,
    sheen: true,
    ripY: 15
  });

  const [packForm, setPackForm] = useState({
    title: 'Saturday AM Manga Set',
    description:
      'Collect full-bleed 3D manga cards! Includes Rare+ Climax Slot, Ultra Rare Pity, and 1x Wildcard Dupe Action.',
    cards_per_pack: 4,
    target_set_size: DEFAULT_TARGET_SET_SIZE,
    slot3_rare_odds: 20,
    slot4_ultra_odds: 15,
    pinned_slot4_card_id: '' as string,
    counts_toward_pity: true,
    featured_rate_up_enabled: false,
    pity_threshold: 10,
    dupe_hypes_common: 0,
    dupe_hypes_rare: 1,
    dupe_hypes_ultra: 2,
    launch_boost_enabled: false,
    launch_boost_until_local: '' as string,
    launch_slot3_rare_odds: 35,
    launch_slot4_ultra_odds: 25,
    card_pool_ids: [] as string[]
  });

  const [giftPackTarget, setGiftPackTarget] = useState<any | null>(null);
  const [giftUserSearch, setGiftUserSearch] = useState('');
  const [giftFoundUsers, setGiftFoundUsers] = useState<any[]>([]);
  const [giftSelectedUser, setGiftSelectedUser] = useState<any | null>(null);
  const [giftNote, setGiftNote] = useState(
    'Special Gift Pack from Saturday AM! Head to your Profile to slash it open.'
  );
  const [giftSending, setGiftSending] = useState(false);

  const [testRipPack, setTestRipPack] = useState<{
    title: string;
    wrapper: string;
    pulls: TradingCardItem[];
    pool: TradingCardItem[];
    slot3RareOdds: number;
    slot4UltraOdds: number;
    pinnedSlot4Title: string | null;
    pityThreshold: number;
    dupeHypesCommon: number;
    dupeHypesRare: number;
    dupeHypesUltra: number;
  } | null>(null);

  const fetchAll = useCallback(async () => {
    const [{ data: cData }, { data: pData }] = await Promise.all([
      supabase.from('trading_cards').select('*').order('created_at', { ascending: false }),
      supabase.from('trading_card_packs').select('*').order('created_at', { ascending: false })
    ]);
    if (cData) setCards(cData);
    if (pData) {
      setPacks(pData);
      if (pData.length > 0 && pData[0].wrapper_image_url) {
        setWrapperCleanUrl(prev => {
          if (prev === DEFAULT_WRAPPER_URL) {
            const draftUrl =
              typeof window !== 'undefined'
                ? localStorage.getItem(BOOSTER_WRAPPER_DRAFT_KEY) || ''
                : '';
            const sourceUrl = draftUrl || pData[0].wrapper_image_url;
            const parsed = parseWrapperUrlCrop(sourceUrl);
            setWrapperCrop(parsed.crop);
            return parsed.cleanUrl || DEFAULT_WRAPPER_URL;
          }
          return prev;
        });
      }
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const onExternalSync = () => {
      fetchAll();
    };
    window.addEventListener('vaultUpdated', onExternalSync);
    window.addEventListener('storeCatalogUpdated', onExternalSync);
    return () => {
      window.removeEventListener('vaultUpdated', onExternalSync);
      window.removeEventListener('storeCatalogUpdated', onExternalSync);
    };
  }, [fetchAll]);

  const cardByIdMap = useMemo(() => {
    const m = new Map<string, any>();
    cards.forEach(c => m.set(String(c.id), c));
    return m;
  }, [cards]);

  const packMembershipByCardId = useMemo(() => {
    const membership = new Map<string, string[]>();
    packs.forEach(pk => {
      const explicitIds = Array.isArray(pk.card_pool_ids)
        ? pk.card_pool_ids.map((id: any) => String(id))
        : [];
      if (explicitIds.length > 0) {
        explicitIds.forEach((cid: string) => {
          const list = membership.get(cid) || [];
          list.push(pk.title || pk.set_name || 'Booster Pack');
          membership.set(cid, list);
        });
      } else if (pk.set_name) {
        const targetNorm = normalizeSetKey(pk.set_name);
        cards.forEach(c => {
          if (normalizeSetKey(c.set_name) === targetNorm) {
            const cid = String(c.id);
            const list = membership.get(cid) || [];
            list.push(pk.title || pk.set_name);
            membership.set(cid, list);
          }
        });
      }
    });
    return membership;
  }, [packs, cards]);

  const vaultCharacterFamilies = useMemo<VaultCharacterFamilyGroup[]>(() => {
    const groups = new Map<string, VaultCharacterFamilyGroup>();
    const liveCards = cards.filter(c => c.is_active !== false && !c.is_secret_preview);

    liveCards.forEach(c => {
      const charName = String(c.name || 'Character').trim();
      const sSlug = String(c.series_slug || '').trim().toLowerCase();
      const sTitle = String(c.series_title || 'SATURDAY AM').trim();
      const famKey = `${charName.toLowerCase()}::${sSlug || sTitle.toLowerCase()}`;
      const normR = normalizeRarity(c.rarity);

      if (!groups.has(famKey)) {
        groups.set(famKey, {
          familyKey: famKey,
          characterName: charName,
          seriesTitle: sTitle,
          seriesSlug: c.series_slug || '',
          previewImg: c.popout_layer_url || c.front_image_url || '',
          variantsByRarity: {},
          allVariants: [],
          pairIds: [],
          allIds: []
        });
      }

      const g = groups.get(famKey)!;
      g.allVariants.push(c);
      if (!g.variantsByRarity[normR]) {
        g.variantsByRarity[normR] = c;
      }
      if (!g.previewImg && (c.popout_layer_url || c.front_image_url)) {
        g.previewImg = c.popout_layer_url || c.front_image_url;
      }
    });

    return Array.from(groups.values())
      .map(g => {
        const sortedVariants = [...g.allVariants].sort(
          (a, b) =>
            RARITY_SORT_RANK[normalizeRarity(a.rarity)] -
            RARITY_SORT_RANK[normalizeRarity(b.rarity)]
        );
        const allIds = sortedVariants.map(v => String(v.id));
        const commonRareIds = sortedVariants
          .filter(v => {
            const r = normalizeRarity(v.rarity);
            return r === 'common' || r === 'rare';
          })
          .map(v => String(v.id));

        return {
          ...g,
          allVariants: sortedVariants,
          allIds,
          pairIds: commonRareIds.length > 0 ? commonRareIds : allIds
        };
      })
      .sort((a, b) => a.characterName.localeCompare(b.characterName));
  }, [cards]);

  const resolvePackPool = useCallback(
    (packLike: { set_name?: string; title?: string; card_pool_ids?: any[] }) => {
      const liveCards = cards.filter(c => c.is_active !== false && !c.is_secret_preview);
      const validCardMap = new Map<string, any>(liveCards.map(c => [String(c.id), c]));
      const rawIds = Array.isArray(packLike.card_pool_ids)
        ? packLike.card_pool_ids.map(id => String(id))
        : [];
      const validExplicitCards = rawIds.map(id => validCardMap.get(id)).filter(Boolean);

      const targetSetNorm = normalizeSetKey(packLike.set_name || packLike.title);
      const setMatchedCards = [...liveCards]
        .filter(c => normalizeSetKey(c.set_name) === targetSetNorm)
        .sort((a, b) =>
          String(a.card_number || '999').localeCompare(String(b.card_number || '999'), undefined, {
            numeric: true
          })
        );

      const effectiveCards =
        validExplicitCards.length > 0 ? validExplicitCards : setMatchedCards;

      const counts = {
        common: effectiveCards.filter(c => normalizeRarity(c.rarity) === 'common').length,
        rare: effectiveCards.filter(c => normalizeRarity(c.rarity) === 'rare').length,
        ultra_rare: effectiveCards.filter(c => normalizeRarity(c.rarity) === 'ultra_rare').length
      };

      return {
        effectiveCards,
        validExplicitIds: validExplicitCards.map(c => String(c.id)),
        counts
      };
    },
    [cards]
  );

  const requestDeleteCardChallenge = (cardRow: any) => {
    const normR = normalizeRarity(cardRow.rarity).replace('_', ' ').toUpperCase();
    const inPacks = packMembershipByCardId.get(String(cardRow.id)) || [];
    setDeleteChallengeInput('');
    setDeleteChallenge({
      kind: 'card',
      id: String(cardRow.id),
      title: `${cardRow.name} (${normR})`,
      subtitle:
        inPacks.length > 0
          ? `Currently assigned to: ${inPacks.join(', ')}. Deleting removes it from the Vault and those Booster Packs.`
          : 'Vault Card — permanently removes this 3D card variant from the database.',
      rawRow: cardRow
    });
  };

  const requestDeletePackChallenge = (packRow: any) => {
    setDeleteChallengeInput('');
    setDeleteChallenge({
      kind: 'pack',
      id: String(packRow.id),
      title: packRow.title || 'Booster Pack',
      subtitle:
        'Deletes this Booster Pack configuration (the 3D cards inside remain safely in your Card Studio Vault).',
      rawRow: packRow
    });
  };

  const handleConfirmDeleteChallenge = async () => {
    if (!deleteChallenge) return;
    if (deleteChallengeInput.trim().toUpperCase() !== 'DELETE') return;

    setDeletingBusy(true);
    try {
      if (deleteChallenge.kind === 'card') {
        const targetId = deleteChallenge.id;
        const { error } = await supabase.from('trading_cards').delete().eq('id', targetId);
        if (error) throw error;

        const packsReferencingCard = packs.filter(
          pk =>
            Array.isArray(pk.card_pool_ids) &&
            pk.card_pool_ids.map((x: any) => String(x)).includes(targetId)
        );

        if (packsReferencingCard.length > 0) {
          await Promise.all(
            packsReferencingCard.map(pk => {
              const cleaned = pk.card_pool_ids
                .map((x: any) => String(x))
                .filter((id: string) => id !== targetId);
              return supabase
                .from('trading_card_packs')
                .update({ card_pool_ids: cleaned })
                .eq('id', pk.id);
            })
          );
        }

        setSelectedVaultCardIds(prev => prev.filter(id => id !== targetId));
        setPackForm(prev => ({
          ...prev,
          card_pool_ids: prev.card_pool_ids.filter(id => id !== targetId),
          pinned_slot4_card_id:
            prev.pinned_slot4_card_id === targetId ? '' : prev.pinned_slot4_card_id
        }));
      } else {
        const { error } = await supabase
          .from('trading_card_packs')
          .delete()
          .eq('id', deleteChallenge.id);
        if (error) throw error;
        if (editingPackId === deleteChallenge.id) {
          setEditingPackId(null);
        }
      }

      setDeleteChallenge(null);
      setDeleteChallengeInput('');
      await fetchAll();
      broadcastCollectablesSync();
    } catch (err: any) {
      alert('Delete failed: ' + err.message);
    } finally {
      setDeletingBusy(false);
    }
  };
  const handleToggleLayerTab = (itemId: string) => {
    setActiveTargetId(itemId);
    setPreviewMode('drag');
    setExpandedLayerId(prev => (prev === itemId ? null : itemId));
  };

  const handleSaveAsTemplate = () => {
    const cleanName =
      newTemplateName.trim() ||
      window
        .prompt('Name this Card Layout Template:', `${cardName || 'Standard'} Layout`)
        ?.trim() ||
      '';
    if (!cleanName) return;

    const curStack = computeUnifiedStackOrder(layers, titleConfig.stack_order);
    const stackPattern = curStack.map(id => {
      const idx = layers.findIndex(l => l.id === id);
      return idx >= 0 ? `slot_${idx}` : id;
    });

    const { text: _t, series_logo_url: _s, stack_order: _o, ...restTitleCfg } = titleConfig;

    const tpl: CardLayoutTemplate = {
      id: `tpl_${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toISOString(),
      enabledTiers: { ...enabledTiers },
      layerSlots: layers.map(l => ({
        x: l.x,
        y: l.y,
        scale: l.scale,
        depth: l.depth,
        break_frame: l.break_frame || 'inside',
        shadow_enabled: l.shadow_enabled,
        shadow_strength: l.shadow_strength,
        aura_enabled: l.aura_enabled,
        aura_color: l.aura_color,
        aura_strength: l.aura_strength
      })),
      stackPattern,
      titleConfig: restTitleCfg
    };

    const nextList = [
      tpl,
      ...templates.filter(t => t.name.toLowerCase() !== cleanName.toLowerCase())
    ];
    setTemplates(nextList);
    writeSavedTemplates(nextList);
    setSelectedTemplateId(tpl.id);
    setNewTemplateName('');
    alert(`Saved layout template "${cleanName}"!`);
  };

  const handleDeleteTemplate = (tplId: string) => {
    const nextList = templates.filter(t => t.id !== tplId);
    setTemplates(nextList);
    writeSavedTemplates(nextList);
    if (selectedTemplateId === tplId) setSelectedTemplateId('');
  };

  const handleApplyTemplateToCurrent = (tplId: string) => {
    const tpl = templates.find(t => t.id === tplId);
    if (!tpl) return alert('Select a saved template first.');
    const applied = applyTemplateToCardData(tpl, layers, titleConfig, rarity);
    setLayers(applied.layers);
    setTitleConfig(applied.titleConfig);
    if (tpl.enabledTiers) {
      setEnabledTiers({ ...tpl.enabledTiers });
      if (!tpl.enabledTiers[rarity]) {
        const firstOn = ALL_RARITIES.find(r => tpl.enabledTiers[r]);
        if (firstOn) setRarity(firstOn);
      }
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleApplyTemplateToSelectedVaultCards = async () => {
    const tpl = templates.find(t => t.id === selectedTemplateId);
    if (!tpl) return alert('Select a saved template first.');
    if (selectedVaultCardIds.length === 0) return alert('Select at least one Vault card first.');

    setApplyingBatchTemplate(true);
    try {
      const targets = cards.filter(c => selectedVaultCardIds.includes(String(c.id)));
      await Promise.all(
        targets.map(async cardRow => {
          const cardR = normalizeRarity(cardRow.rarity);
          const existingLayers: CardLayerItem[] = Array.isArray(cardRow.layers)
            ? cardRow.layers
            : [];
          const existingCfg: CardTitleConfig = {
            ...buildDefaultTitleConfigForRarity(cardR),
            ...(cardRow.title_config || {})
          };
          const applied = applyTemplateToCardData(tpl, existingLayers, existingCfg, cardR);
          const { error } = await supabase
            .from('trading_cards')
            .update({
              layers: applied.layers,
              title_config: applied.titleConfig
            })
            .eq('id', cardRow.id);
          if (error) throw error;
        })
      );
      await fetchAll();
      broadcastCollectablesSync();
      setSelectedVaultCardIds([]);
      alert(`Applied template "${tpl.name}" to ${targets.length} Vault card(s)!`);
    } catch (err: any) {
      alert('Failed applying template: ' + err.message);
    } finally {
      setApplyingBatchTemplate(false);
    }
  };

  const handleBulkFilesSelected = async (incomingItems: ExtractedUploadFile[]) => {
    if (!incomingItems || incomingItems.length === 0) return;

    const incomingFiles = incomingItems.filter(
      item =>
        item.file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|gif|avif|jfif|bmp)$/i.test(item.file.name)
    );
    if (incomingFiles.length === 0) {
      setBulkImportSummary('No image files found in that selection.');
      return;
    }

    setShowBulkDrawer(true);

    const folderPathSet = new Set<string>();
    let maxPathDepth = 1;
    incomingFiles.forEach(({ file, relativePath }) => {
      const parts = String(relativePath || file.name)
        .replace(/\\/g, '/')
        .split('/')
        .filter(Boolean);
      if (parts.length > maxPathDepth) maxPathDepth = parts.length;
      if (parts.length >= 2) {
        folderPathSet.add(parts.slice(0, -1).join('/'));
      }
    });

    const useFolderGrouping =
      bulkGroupMode === 'folder' ||
      (bulkGroupMode === 'auto' && (folderPathSet.size >= 2 || maxPathDepth >= 3));

    const GENERIC_FILE_STEM_RE =
      /^(?:bg|background|back|char|character|cutout|main|mid|fg|foreground|front|fx|effects?|sparks?|layer|img|image|art|render|pose|card|panel|\d+)(?:[\s_-]*(?:bg|background|back|char|character|cutout|main|mid|fg|foreground|front|fx|effects?|sparks?|\d+))*$/i;

    const groupedIncoming = new Map<
      string,
      { rawBase: string; folderHint: string; files: File[] }
    >();

    incomingFiles.forEach(({ file, relativePath }) => {
      const noExt = file.name.replace(/\.[^/.]+$/, '').trim();
      const pathParts = String(relativePath || file.name)
        .replace(/\\/g, '/')
        .split('/')
        .filter(Boolean);
      const parentFolderPath = pathParts.length >= 2 ? pathParts.slice(0, -1).join('/') : '';
      const parentFolder = pathParts.length >= 2 ? pathParts[pathParts.length - 2].trim() : '';
      const ancestorHint = pathParts.length >= 2 ? pathParts.slice(0, -1).join(' ') : '';

      let baseKey = noExt;
      let normKey = '';

      if (useFolderGrouping && parentFolder) {
        baseKey = parentFolder;
        normKey = parentFolderPath.toLowerCase();
      } else {
        const suffixMatch = noExt.match(
          /^(.*?)(?:__|_|-|\s+|\()?(bg|background|back|char|character|cutout|main|mid|fg|foreground|front|fx|effects?|sparks?|layer[\s_-]*\d+|\d+)\)?$/i
        );
        if (suffixMatch && suffixMatch[1].trim().length >= 1) {
          baseKey = suffixMatch[1].replace(/[_\-\s]+$/, '').trim();
        }
        if (parentFolder && GENERIC_FILE_STEM_RE.test(baseKey)) {
          baseKey = parentFolder;
        }
        normKey = baseKey.toLowerCase();
      }

      if (!groupedIncoming.has(normKey)) {
        groupedIncoming.set(normKey, { rawBase: baseKey, folderHint: ancestorHint, files: [] });
      }
      const bucket = groupedIncoming.get(normKey)!;
      if (!bucket.folderHint && ancestorHint) bucket.folderHint = ancestorHint;
      bucket.files.push(file);
    });

    setBulkImportSummary(
      `Loaded ${incomingFiles.length} image(s) → ${groupedIncoming.size} character group(s) (${
        useFolderGrouping ? 'By Subfolder' : 'By Filename'
      }).`
    );

    const resolvedBuckets: { rawBase: string; folderHint: string; orderedFiles: File[] }[] = [];

    for (const bucket of groupedIncoming.values()) {
      const scored = await Promise.all(
        bucket.files.map(async f => ({
          file: f,
          alphaRatio: await inspectFileTransparencyRatio(f)
        }))
      );
      scored.sort((a, b) => {
        const aOpaque = a.alphaRatio < 0.05;
        const bOpaque = b.alphaRatio < 0.05;
        if (aOpaque !== bOpaque) return aOpaque ? -1 : 1;
        return a.file.name.localeCompare(b.file.name, undefined, { numeric: true });
      });

      resolvedBuckets.push({
        rawBase: bucket.rawBase,
        folderHint: bucket.folderHint,
        orderedFiles: scored.map(s => s.file)
      });
    }

    setBulkQueue(prev => {
      const map = new Map<string, BulkCardDraftGroup>();
      prev.forEach(item =>
        map.set(item.key.toLowerCase(), {
          ...item,
          layers: Array.isArray(item.layers) ? [...item.layers] : []
        })
      );

      const makeLayerItem = (file: File, seqIdx: number): BulkLayerItem => ({
        id: `layer_${Date.now()}_${seqIdx}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Layer ${seqIdx + 1}`,
        file,
        preview: URL.createObjectURL(file)
      });

      resolvedBuckets.forEach(b => {
        const normKey = b.rawBase.toLowerCase();
        const isUltraTagged = /__ultra|\bchase\b|\bultra\b/i.test(b.rawBase);

        if (!map.has(normKey)) {
          const pretty = prettifyCardName(b.rawBase) || b.rawBase;
          const matchText = `${pretty} ${b.folderHint}`.toLowerCase();
          const autoSeries = seriesList.find((s: any) => {
            const st = String(s.title || '').trim().toLowerCase();
            return Boolean(st) && matchText.includes(st);
          });

          map.set(normKey, {
            key: b.rawBase,
            displayName: pretty,
            seriesSlug: autoSeries?.slug || '',
            rarityMode: isUltraTagged ? 'ultra_only' : 'common_and_rare',
            layers: [],
            status: 'pending'
          });
        }

        const entry = map.get(normKey)!;
        b.orderedFiles.forEach(file => {
          entry.layers.push(makeLayerItem(file, entry.layers.length));
        });
      });

      return Array.from(map.values());
    });
  };

  const addLayerFilesToRow = (idx: number, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter(
      f => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|jfif|bmp)$/i.test(f.name)
    );
    if (valid.length === 0) return;
    setBulkQueue(prev =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const added: BulkLayerItem[] = valid.map((f, j) => ({
          id: `layer_${Date.now()}_${j}_${Math.random().toString(36).slice(2, 6)}`,
          name: `Layer ${row.layers.length + j + 1}`,
          file: f,
          preview: URL.createObjectURL(f)
        }));
        return { ...row, layers: [...row.layers, ...added] };
      })
    );
  };

  const removeBulkLayer = (rowIdx: number, layerId: string) => {
    setBulkQueue(prev =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const target = row.layers.find(l => l.id === layerId);
        if (target?.preview) {
          try {
            URL.revokeObjectURL(target.preview);
          } catch {}
        }
        return { ...row, layers: row.layers.filter(l => l.id !== layerId) };
      })
    );
  };

  const moveBulkLayer = (
    fromRowIdx: number,
    fromLayerIdx: number,
    toRowIdx: number,
    toLayerIdx: number | null
  ) => {
    setBulkQueue(prev => {
      const next = prev.map(row => ({ ...row, layers: [...row.layers] }));
      const sourceRow = next[fromRowIdx];
      const destRow = next[toRowIdx];
      if (!sourceRow || !destRow) return prev;
      if (fromLayerIdx < 0 || fromLayerIdx >= sourceRow.layers.length) return prev;

      const [moved] = sourceRow.layers.splice(fromLayerIdx, 1);
      if (!moved) return prev;

      if (toLayerIdx === null) {
        destRow.layers.push(moved);
      } else {
        const boundedTarget = Math.max(0, Math.min(toLayerIdx, destRow.layers.length));
        destRow.layers.splice(boundedTarget, 0, moved);
      }
      return next;
    });
  };

  const handleRunBulkVaultImport = async () => {
    const pendingItems = bulkQueue.filter(q => q.status !== 'done');
    if (pendingItems.length === 0) return alert('All queued cards have already been imported!');

    const activeTpl = templates.find(t => t.id === selectedTemplateId) || null;
    setBulkImporting(true);
    let createdTotal = 0;

    try {
      for (let i = 0; i < bulkQueue.length; i++) {
        const item = bulkQueue[i];
        if (item.status === 'done') continue;

        setBulkProgressText(
          `Uploading card ${i + 1} of ${bulkQueue.length}: ${item.displayName}...`
        );
        setBulkQueue(prev =>
          prev.map((x, idx) =>
            idx === i ? { ...x, status: 'uploading', errorMsg: undefined } : x
          )
        );

        try {
          const orderedLayers = Array.isArray(item.layers) ? item.layers : [];
          const uploadedUrls = await Promise.all(
            orderedLayers.map(layer => uploadOptimizedAsset(layer.file, 'trading-cards', 1400))
          );

          const resolvedBgUrl = uploadedUrls[0] || SLEEK_BG_PRESETS[0].url;
          const overlayItems = orderedLayers
            .map((meta, idx) => ({ meta, url: uploadedUrls[idx], originalIdx: idx }))
            .filter(entry => Boolean(entry.url));

          const baseBuiltLayers: CardLayerItem[] = overlayItems.map((entry, ovIdx) => ({
            id: `layer_${Date.now()}_${i}_${ovIdx + 1}`,
            name: `Layer ${ovIdx + 1}`,
            image_url: entry.url,
            x: 50,
            y: 50,
            scale: 104,
            depth: Math.min(60, ovIdx === 0 ? 0 : 18 + ovIdx * 10),
            hidden: false,
            break_frame: 'inside',
            shadow_enabled: ovIdx > 0,
            shadow_strength: ovIdx > 0 ? 65 : 0,
            aura_enabled: false,
            aura_color: '#ffffff',
            aura_strength: 45
          }));

          const firstOverlayUrl = overlayItems[0]?.url || null;
          const matchedSeries = seriesList.find((s: any) => s.slug === item.seriesSlug);

          const raritiesToCreate: CardRarity[] =
            item.rarityMode === 'common_and_rare'
              ? ['common', 'rare']
              : item.rarityMode === 'ultra_only'
              ? ['ultra_rare']
              : item.rarityMode === 'all_three'
              ? ['common', 'rare', 'ultra_rare']
              : item.rarityMode === 'rare_only'
              ? ['rare']
              : ['common'];

          const rowsToInsert = raritiesToCreate.map(tierRarity => {
            const baseTitleCfg: CardTitleConfig = {
              ...buildDefaultTitleConfigForRarity(tierRarity),
              text: item.displayName.trim(),
              series_logo_url: matchedSeries?.logo_url || '',
              stack_order: [
                baseBuiltLayers[0]?.id,
                'title',
                ...baseBuiltLayers.slice(1).map(l => l.id),
                'series_logo',
                'foil_stamp'
              ].filter(Boolean) as string[]
            };

            const applied = activeTpl
              ? applyTemplateToCardData(activeTpl, baseBuiltLayers, baseTitleCfg, tierRarity)
              : { layers: baseBuiltLayers, titleConfig: baseTitleCfg };

            return {
              name: item.displayName.trim() || 'Character',
              set_name: UNASSIGNED_VAULT_SET_LABEL,
              series_slug: item.seriesSlug || null,
              series_title: matchedSeries?.title || 'SATURDAY AM',
              rarity: tierRarity,
              card_number: '000',
              front_image_url: resolvedBgUrl,
              bg_zoom: 104,
              popout_layer_url: firstOverlayUrl,
              layers: applied.layers,
              title_config: applied.titleConfig,
              in_store: false,
              is_active: true
            };
          });

          const { error } = await supabase.from('trading_cards').insert(rowsToInsert);
          if (error) throw error;

          createdTotal += rowsToInsert.length;
          setBulkQueue(prev =>
            prev.map((x, idx) => (idx === i ? { ...x, status: 'done' } : x))
          );
        } catch (cardErr: any) {
          setBulkQueue(prev =>
            prev.map((x, idx) =>
              idx === i
                ? { ...x, status: 'error', errorMsg: cardErr.message || 'Upload failed' }
                : x
            )
          );
        }
      }

      await fetchAll();
      broadcastCollectablesSync();
      alert(
        `Batch Import Complete! Added ${createdTotal} 3D Trading Cards to your Vault. Head to "2. Booster Pack Builder" to add pairs to a pack and assign card numbers!`
      );
    } finally {
      setBulkImporting(false);
      setBulkProgressText('');
    }
  };

  const buildCurrentSnapshot = useCallback(
    (overrideExistingId?: string | null): RarityTierDraft => ({
      existingId:
        overrideExistingId !== undefined
          ? overrideExistingId
          : tierDrafts[rarity]?.existingId ?? editingCardId,
      preservedSetName: tierDrafts[rarity]?.preservedSetName ?? null,
      preservedCardNumber: tierDrafts[rarity]?.preservedCardNumber ?? null,
      bgImageUrl,
      bgZoom,
      layers: cloneLayers(layers),
      titleConfig: cloneTitleConfig(titleConfig)
    }),
    [tierDrafts, rarity, editingCardId, bgImageUrl, bgZoom, layers, titleConfig]
  );

  const handleSelectRarityTab = (nextRarity: CardRarity) => {
    if (nextRarity === rarity) return;

    const currentSnap = buildCurrentSnapshot();

    if (saveMode === 'set' && independentTiers) {
      const updatedDrafts: Record<CardRarity, RarityTierDraft> = {
        ...tierDrafts,
        [rarity]: currentSnap
      };
      setTierDrafts(updatedDrafts);

      const targetDraft = updatedDrafts[nextRarity];
      setBgImageUrl(targetDraft.bgImageUrl || SLEEK_BG_PRESETS[0].url);
      setBgZoom(targetDraft.bgZoom || 104);
      setLayers(cloneLayers(targetDraft.layers));
      setTitleConfig(cloneTitleConfig(targetDraft.titleConfig));
      setEditingCardId(targetDraft.existingId);
    } else {
      setTitleConfig(prev => ({
        ...prev,
        rarity_glow_strength:
          nextRarity === 'ultra_rare' ? 90 : nextRarity === 'rare' ? 75 : 30,
        ultra_aura_enabled:
          nextRarity === 'ultra_rare' ? prev.ultra_aura_enabled ?? true : false,
        foil_mode:
          nextRarity === 'ultra_rare'
            ? prev.foil_mode === 'off'
              ? 'off'
              : 'on'
            : 'off'
      }));
    }

    setRarity(nextRarity);
  };

  const applyCardTypePreset = (type: 'standard' | 'chase') => {
    setSaveMode('set');
    if (type === 'standard') {
      setEnabledTiers({ common: true, rare: true, ultra_rare: false });
      if (rarity === 'ultra_rare') handleSelectRarityTab('rare');
    } else {
      setEnabledTiers({ common: false, rare: false, ultra_rare: true });
      handleSelectRarityTab('ultra_rare');
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleToggleTierEnabled = (tierId: CardRarity) => {
    const isCurrentlyEnabled = enabledTiers[tierId];
    if (isCurrentlyEnabled) {
      const remaining = ALL_RARITIES.filter(r => r !== tierId && enabledTiers[r]);
      if (remaining.length === 0) {
        alert('At least one rarity must remain enabled.');
        return;
      }
      setEnabledTiers(prev => ({ ...prev, [tierId]: false }));
      if (rarity === tierId) {
        handleSelectRarityTab(remaining[0]);
      }
    } else {
      setEnabledTiers(prev => ({ ...prev, [tierId]: true }));
      handleSelectRarityTab(tierId);
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleCopyCurrentToAllTiers = () => {
    const snap = buildCurrentSnapshot();

    setTierDrafts(prev => ({
      common: {
        ...snap,
        existingId: prev.common.existingId,
        preservedSetName: prev.common.preservedSetName,
        preservedCardNumber: prev.common.preservedCardNumber,
        layers: cloneLayers(snap.layers),
        titleConfig: {
          ...cloneTitleConfig(snap.titleConfig),
          rarity_glow_strength: 30,
          ultra_aura_enabled: false,
          foil_mode: 'off'
        }
      },
      rare: {
        ...snap,
        existingId: prev.rare.existingId,
        preservedSetName: prev.rare.preservedSetName,
        preservedCardNumber: prev.rare.preservedCardNumber,
        layers: cloneLayers(snap.layers),
        titleConfig: {
          ...cloneTitleConfig(snap.titleConfig),
          rarity_glow_strength: 75,
          ultra_aura_enabled: false,
          foil_mode: 'off'
        }
      },
      ultra_rare: {
        ...snap,
        existingId: prev.ultra_rare.existingId,
        preservedSetName: prev.ultra_rare.preservedSetName,
        preservedCardNumber: prev.ultra_rare.preservedCardNumber,
        layers: cloneLayers(snap.layers),
        titleConfig: {
          ...cloneTitleConfig(snap.titleConfig),
          rarity_glow_strength: 90,
          ultra_aura_enabled: true,
          foil_mode: 'on'
        }
      }
    }));

    if (setIsDirty) setIsDirty(true);
  };

  const unifiedStack = computeUnifiedStackOrder(layers, titleConfig.stack_order);

  const handleAddLayer = (uploadedUrl: string) => {
    if (!uploadedUrl) return;
    const nextIdx = layers.length + 1;
    const newId = 'layer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
    const newLayer: CardLayerItem = {
      id: newId,
      name: `Layer ${nextIdx}`,
      image_url: uploadedUrl,
      x: 50,
      y: 50,
      scale: 104,
      depth: Math.min(60, 18 + nextIdx * 10),
      hidden: false,
      break_frame: 'inside',
      shadow_enabled: nextIdx === 1,
      shadow_strength: 65,
      aura_enabled: false,
      aura_color: '#ffffff',
      aura_strength: 50
    };
    setLayers(prev => [...prev, newLayer]);
    setTitleConfig(prev => {
      const baseOrder = computeUnifiedStackOrder(layers, prev.stack_order);
      const stampPos = baseOrder.indexOf('foil_stamp');
      const nextOrder = [...baseOrder];
      if (stampPos >= 0) nextOrder.splice(stampPos, 0, newId);
      else nextOrder.push(newId);
      return { ...prev, stack_order: nextOrder };
    });
    setActiveTargetId(newId);
    setExpandedLayerId(newId);
    setPreviewMode('drag');
    if (setIsDirty) setIsDirty(true);
  };

  const moveStackItem = (itemId: string, direction: 'forward' | 'backward') => {
    const workingOrder = [...computeUnifiedStackOrder(layers, titleConfig.stack_order)];
    const idx = workingOrder.indexOf(itemId);
    if (idx < 0) return;
    const targetIdx = direction === 'forward' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= workingOrder.length) return;

    const temp = workingOrder[idx];
    workingOrder[idx] = workingOrder[targetIdx];
    workingOrder[targetIdx] = temp;

    setTitleConfig(prev => ({ ...prev, stack_order: workingOrder }));
    if (setIsDirty) setIsDirty(true);
  };

  const updateLayer = (id: string, patch: Partial<CardLayerItem>) => {
    setLayers(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
    if (setIsDirty) setIsDirty(true);
  };

  const handleDragTargetMove = (targetId: string, nextX: number, nextY: number) => {
    if (targetId === 'title') {
      setTitleConfig(prev => ({ ...prev, x: nextX, y: nextY }));
    } else if (targetId === 'foil_stamp') {
      setTitleConfig(prev => ({ ...prev, foil_stamp_x: nextX, foil_stamp_y: nextY }));
    } else if (targetId === 'series_logo') {
      setTitleConfig(prev => ({ ...prev, logo_x: nextX, logo_y: nextY }));
    } else {
      setLayers(prev => prev.map(l => (l.id === targetId ? { ...l, x: nextX, y: nextY } : l)));
    }
    if (setIsDirty) setIsDirty(true);
  };

  const parseRecordToDraft = (c: any): RarityTierDraft => {
    const normR = normalizeRarity(c.rarity);
    let loadedLayers: CardLayerItem[] = [];
    if (Array.isArray(c.layers) && c.layers.length > 0) {
      loadedLayers = cloneLayers(c.layers);
    } else if (c.popout_layer_url) {
      loadedLayers = [
        {
          id: 'layer_1',
          name: 'Layer 1',
          image_url: c.popout_layer_url,
          x: 50,
          y: 50,
          scale: 105,
          depth: 28,
          break_frame: 'inside',
          shadow_enabled: true,
          shadow_strength: 65,
          aura_enabled: false,
          aura_color: '#ffffff',
          aura_strength: 50
        }
      ];
    }
    const baseCfg = buildDefaultTitleConfigForRarity(normR);
    const savedCfg = c.title_config || {};
    const mergedCfg: CardTitleConfig = {
      ...baseCfg,
      ...savedCfg
    };
    mergedCfg.stack_order = computeUnifiedStackOrder(loadedLayers, mergedCfg.stack_order);

    return {
      existingId: c.id || null,
      preservedSetName: c.set_name || null,
      preservedCardNumber: c.card_number || null,
      bgImageUrl: c.front_image_url || SLEEK_BG_PRESETS[0].url,
      bgZoom: Number(c.bg_zoom || 104),
      layers: loadedLayers,
      titleConfig: mergedCfg
    };
  };

  const resetCardBuilder = () => {
    setEditingCardId(null);
    setCardName('');
    setSeriesSlug('');
    setRarity('rare');
    setBgImageUrl(SLEEK_BG_PRESETS[0].url);
    setBgZoom(104);
    setLayers([]);
    setTitleConfig(buildDefaultTitleConfigForRarity('rare'));
    setEnabledTiers({ common: true, rare: true, ultra_rare: false });
    setTierDrafts({
      common: createFreshDraft('common'),
      rare: createFreshDraft('rare'),
      ultra_rare: createFreshDraft('ultra_rare')
    });
    setActiveTargetId('title');
    setExpandedLayerId('title');
  };

  const loadSingleCardForEdit = (c: any) => {
    const normR = normalizeRarity(c.rarity);
    const draft = parseRecordToDraft(c);
    setSubView('cards');
    setSaveMode('single');
    setEditingCardId(c.id);
    setCardName(c.name || '');
    setSeriesSlug(c.series_slug || '');
    setRarity(normR);
    setBgImageUrl(draft.bgImageUrl);
    setBgZoom(draft.bgZoom);
    setLayers(cloneLayers(draft.layers));
    setTitleConfig(cloneTitleConfig(draft.titleConfig));
    setTierDrafts(prev => ({ ...prev, [normR]: draft }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadRaritySetForEdit = (c: any) => {
    const targetName = (c.name || '').trim().toLowerCase();
    const targetSeries = String(c.series_slug || '').trim().toLowerCase();

    const siblings = cards.filter(
      item =>
        (item.name || '').trim().toLowerCase() === targetName &&
        String(item.series_slug || '').trim().toLowerCase() === targetSeries
    );

    const fallbackDraft = parseRecordToDraft(c);
    const makeTierFallback = (r: CardRarity): RarityTierDraft => ({
      ...fallbackDraft,
      existingId: null,
      preservedSetName: null,
      preservedCardNumber: null,
      layers: cloneLayers(fallbackDraft.layers),
      titleConfig: {
        ...cloneTitleConfig(fallbackDraft.titleConfig),
        rarity_glow_strength: r === 'ultra_rare' ? 90 : r === 'rare' ? 75 : 30,
        ultra_aura_enabled: r === 'ultra_rare',
        foil_mode: r === 'ultra_rare' ? 'on' : 'off'
      }
    });

    const nextDrafts: Record<CardRarity, RarityTierDraft> = {
      common: makeTierFallback('common'),
      rare: makeTierFallback('rare'),
      ultra_rare: makeTierFallback('ultra_rare')
    };

    siblings.forEach(sib => {
      const r = normalizeRarity(sib.rarity);
      if (!nextDrafts[r].existingId) {
        nextDrafts[r] = parseRecordToDraft(sib);
      }
    });

    const clickedRarity = normalizeRarity(c.rarity);
    const activeDraft = nextDrafts[clickedRarity];

    setSubView('cards');
    setSaveMode('set');
    setIndependentTiers(true);
    setEnabledTiers({
      common: Boolean(nextDrafts.common.existingId),
      rare: Boolean(nextDrafts.rare.existingId),
      ultra_rare: Boolean(nextDrafts.ultra_rare.existingId)
    });
    setTierDrafts(nextDrafts);
    setEditingCardId(activeDraft.existingId);
    setCardName(c.name || '');
    setSeriesSlug(c.series_slug || '');
    setRarity(clickedRarity);
    setBgImageUrl(activeDraft.bgImageUrl);
    setBgZoom(activeDraft.bgZoom);
    setLayers(cloneLayers(activeDraft.layers));
    setTitleConfig(cloneTitleConfig(activeDraft.titleConfig));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildDbPayloadForTier = (
    tierRarity: CardRarity,
    draft: RarityTierDraft,
    matchedSeries: any
  ) => {
    const finalOrder = computeUnifiedStackOrder(draft.layers, draft.titleConfig.stack_order);
    const isUltra = tierRarity === 'ultra_rare';

    return {
      name: cardName.trim(),
      set_name: draft.preservedSetName || UNASSIGNED_VAULT_SET_LABEL,
      card_number: draft.preservedCardNumber || '000',
      series_slug: seriesSlug || null,
      series_title: matchedSeries?.title || 'SATURDAY AM',
      rarity: tierRarity,
      front_image_url: draft.bgImageUrl || SLEEK_BG_PRESETS[0].url,
      bg_zoom: draft.bgZoom || 104,
      popout_layer_url: draft.layers[0]?.image_url || null,
      layers: draft.layers,
      title_config: {
        ...draft.titleConfig,
        ultra_aura_enabled: isUltra ? draft.titleConfig.ultra_aura_enabled ?? true : false,
        foil_mode: isUltra ? draft.titleConfig.foil_mode || 'on' : 'off',
        stack_order: finalOrder,
        series_logo_url: draft.titleConfig.series_logo_url || matchedSeries?.logo_url || '',
        text: draft.titleConfig.text.trim() || cardName.trim()
      },
      is_secret_preview: false,
      is_active: true
    };
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim() || (layers.length === 0 && !bgImageUrl)) {
      setExpandedLayerId('title');
      return alert(
        'Please enter a Character/Card Name (in the Vertical Name tab) and add at least one PNG layer.'
      );
    }
    setSaving(true);
    try {
      const matchedSeries = seriesList.find((s: any) => s.slug === seriesSlug);
      const currentSnap = buildCurrentSnapshot();

      if (saveMode === 'single') {
        const payload = buildDbPayloadForTier(rarity, currentSnap, matchedSeries);
        if (editingCardId) {
          const { error } = await supabase
            .from('trading_cards')
            .update(payload)
            .eq('id', editingCardId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('trading_cards')
            .insert([{ ...payload, in_store: false }]);
          if (error) throw error;
        }
        resetCardBuilder();
        if (setIsDirty) setIsDirty(false);
        await fetchAll();
        broadcastCollectablesSync();
        alert(`Saved ${rarity.replace('_', ' ').toUpperCase()} card to the Vault!`);
        return;
      }

      const makeSharedTierDraft = (r: CardRarity): RarityTierDraft => ({
        ...currentSnap,
        existingId: tierDrafts[r].existingId,
        preservedSetName: tierDrafts[r].preservedSetName,
        preservedCardNumber: tierDrafts[r].preservedCardNumber,
        titleConfig: {
          ...cloneTitleConfig(currentSnap.titleConfig),
          rarity_glow_strength: r === 'ultra_rare' ? 90 : r === 'rare' ? 75 : 30,
          ultra_aura_enabled:
            r === 'ultra_rare' ? currentSnap.titleConfig.ultra_aura_enabled ?? true : false,
          foil_mode: r === 'ultra_rare' ? currentSnap.titleConfig.foil_mode || 'on' : 'off'
        }
      });

      const effectiveDrafts: Record<CardRarity, RarityTierDraft> = independentTiers
        ? {
            ...tierDrafts,
            [rarity]: currentSnap
          }
        : {
            common: makeSharedTierDraft('common'),
            rare: makeSharedTierDraft('rare'),
            ultra_rare: makeSharedTierDraft('ultra_rare')
          };

      const ops = ALL_RARITIES.map(async tierKey => {
        const tierDraft = effectiveDrafts[tierKey];
        if (!enabledTiers[tierKey]) return;
        const payload = buildDbPayloadForTier(tierKey, tierDraft, matchedSeries);
        if (tierDraft.existingId) {
          const { error } = await supabase
            .from('trading_cards')
            .update(payload)
            .eq('id', tierDraft.existingId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('trading_cards')
            .insert([{ ...payload, in_store: false }]);
          if (error) throw error;
        }
      });

      await Promise.all(ops);

      const savedCount = ALL_RARITIES.filter(r => enabledTiers[r]).length;
      resetCardBuilder();
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      broadcastCollectablesSync();
      alert(
        `Saved ${savedCount} Rarity Version${savedCount === 1 ? '' : 's'} for "${cardName.trim()}" to the Vault!`
      );
    } catch (err: any) {
      alert('Error saving trading card(s): ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================================
  // BOOSTER PACK BUILDER HANDLERS (50-SLOT TARGET, WRAPPER LIBRARY, PAIRS & ODDS)
  // ============================================================================
  const composedWrapperUrl = buildWrapperUrlWithCrop(
    wrapperCleanUrl || DEFAULT_WRAPPER_URL,
    wrapperCrop
  );

  const handleSaveWrapperOnly = async () => {
    setSavingWrapper(true);
    try {
      if (wrapperCleanUrl && wrapperCleanUrl !== DEFAULT_WRAPPER_URL) {
        saveGraphicAssetRecord({
          title: `${packForm.title || 'Booster Pack'} Wrapper`,
          category: 'foil_wrapper',
          image_url: wrapperCleanUrl
        }).catch(() => {});
      }

      if (editingPackId) {
        const { error } = await supabase
          .from('trading_card_packs')
          .update({ wrapper_image_url: composedWrapperUrl })
          .eq('id', editingPackId);
        if (error) throw error;
        try {
          localStorage.removeItem(BOOSTER_WRAPPER_DRAFT_KEY);
        } catch {}
        await fetchAll();
        broadcastCollectablesSync();
        alert('Wrapper framing saved to Booster Pack & Foil Wrapper Library!');
      } else {
        try {
          localStorage.setItem(BOOSTER_WRAPPER_DRAFT_KEY, composedWrapperUrl);
        } catch {}
        alert(
          'Wrapper framing saved as your draft & added to the Foil Wrapper Library! Select a pack below to edit & overwrite it, or save a new pack with cards.'
        );
      }
    } catch (err: any) {
      alert('Could not save wrapper: ' + err.message);
    } finally {
      setSavingWrapper(false);
    }
  };

  const resetPackBuilder = () => {
    setEditingPackId(null);
    const draftUrl =
      typeof window !== 'undefined'
        ? localStorage.getItem(BOOSTER_WRAPPER_DRAFT_KEY) || ''
        : '';
    const latestSavedWrapper = draftUrl
      ? parseWrapperUrlCrop(draftUrl)
      : packs[0]?.wrapper_image_url
      ? parseWrapperUrlCrop(packs[0].wrapper_image_url)
      : {
          cleanUrl: DEFAULT_WRAPPER_URL,
          crop: { x: 50, y: 50, zoom: 100, sheen: true, ripY: 15 }
        };
    setWrapperCleanUrl(latestSavedWrapper.cleanUrl || DEFAULT_WRAPPER_URL);
    setWrapperCrop(latestSavedWrapper.crop);
    setPackForm({
      title: 'Saturday AM Manga Set',
      description:
        'Collect full-bleed 3D manga cards! Includes Rare+ Climax Slot, Ultra Rare Pity, and 1x Wildcard Dupe Action.',
      cards_per_pack: 4,
      target_set_size: DEFAULT_TARGET_SET_SIZE,
      slot3_rare_odds: 20,
      slot4_ultra_odds: 15,
      pinned_slot4_card_id: '',
      counts_toward_pity: true,
      featured_rate_up_enabled: false,
      pity_threshold: 10,
      dupe_hypes_common: 0,
      dupe_hypes_rare: 1,
      dupe_hypes_ultra: 2,
      launch_boost_enabled: false,
      launch_boost_until_local: '',
      launch_slot3_rare_odds: 35,
      launch_slot4_ultra_odds: 25,
      card_pool_ids: []
    });
  };

  const handleToggleSingleCardInPack = (cardId: string) => {
    const cid = String(cardId);
    setPackForm(prev => {
      const exists = prev.card_pool_ids.includes(cid);
      const nextIds = exists
        ? prev.card_pool_ids.filter(id => id !== cid)
        : [...prev.card_pool_ids, cid];
      return { ...prev, card_pool_ids: nextIds };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleToggleCharacterFamilyInPack = (
    fam: VaultCharacterFamilyGroup,
    mode: 'pair' | 'all' = 'pair'
  ) => {
    const targetIds = mode === 'all' ? fam.allIds : fam.pairIds;
    if (targetIds.length === 0) return;

    setPackForm(prev => {
      const allAlreadyIn = targetIds.every(id => prev.card_pool_ids.includes(id));
      if (allAlreadyIn) {
        return {
          ...prev,
          card_pool_ids: prev.card_pool_ids.filter(id => !targetIds.includes(id))
        };
      }
      const missing = targetIds.filter(id => !prev.card_pool_ids.includes(id));
      return {
        ...prev,
        card_pool_ids: [...prev.card_pool_ids, ...missing]
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleAutoAssignCardNumberOrder = (
    strategy: 'pairs_then_ultras' | 'by_rarity' | 'alphabetical'
  ) => {
    setPackForm(prev => {
      const resolvedCards = prev.card_pool_ids
        .map(id => cardByIdMap.get(String(id)))
        .filter(Boolean);

      if (resolvedCards.length <= 1) return prev;

      const sorted = [...resolvedCards].sort((a, b) => {
        const rA = normalizeRarity(a.rarity);
        const rB = normalizeRarity(b.rarity);
        const nameA = String(a.name || '').trim();
        const nameB = String(b.name || '').trim();
        const seriesA = String(a.series_title || '').trim();
        const seriesB = String(b.series_title || '').trim();

        if (strategy === 'pairs_then_ultras') {
          const aIsChase = rA === 'ultra_rare' ? 1 : 0;
          const bIsChase = rB === 'ultra_rare' ? 1 : 0;
          if (aIsChase !== bIsChase) return aIsChase - bIsChase;
          const nameCmp = nameA.localeCompare(nameB, undefined, { numeric: true });
          if (nameCmp !== 0) return nameCmp;
          const seriesCmp = seriesA.localeCompare(seriesB);
          if (seriesCmp !== 0) return seriesCmp;
          return RARITY_SORT_RANK[rA] - RARITY_SORT_RANK[rB];
        }

        if (strategy === 'by_rarity') {
          if (RARITY_SORT_RANK[rA] !== RARITY_SORT_RANK[rB]) {
            return RARITY_SORT_RANK[rA] - RARITY_SORT_RANK[rB];
          }
          return nameA.localeCompare(nameB, undefined, { numeric: true });
        }

        const alphaCmp = nameA.localeCompare(nameB, undefined, { numeric: true });
        if (alphaCmp !== 0) return alphaCmp;
        return RARITY_SORT_RANK[rA] - RARITY_SORT_RANK[rB];
      });

      return {
        ...prev,
        card_pool_ids: sorted.map(c => String(c.id))
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleMoveChecklistSlot = (index: number, delta: -1 | 1) => {
    setPackForm(prev => {
      const targetIdx = index + delta;
      if (targetIdx < 0 || targetIdx >= prev.card_pool_ids.length) return prev;
      const next = [...prev.card_pool_ids];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, card_pool_ids: next };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleJumpChecklistSlotToNumber = (fromIndex: number, desiredOneBasedNum: number) => {
    setPackForm(prev => {
      if (prev.card_pool_ids.length <= 1) return prev;
      const clampedIdx = Math.max(
        0,
        Math.min(prev.card_pool_ids.length - 1, Math.round(desiredOneBasedNum) - 1)
      );
      if (clampedIdx === fromIndex) return prev;
      const next = [...prev.card_pool_ids];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(clampedIdx, 0, moved);
      return { ...prev, card_pool_ids: next };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleSavePack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPackTitle = packForm.title.trim();
    if (!cleanPackTitle) {
      return alert('Please enter a Booster Pack Name.');
    }

    const validVaultIdSet = new Set(cards.map(c => String(c.id)));
    const orderedPoolIds = Array.from(
      new Set(
        packForm.card_pool_ids
          .map(id => String(id))
          .filter(id => validVaultIdSet.has(id))
      )
    );

    if (orderedPoolIds.length === 0) {
      return alert(
        'Please select at least 1 card (or character pair) from the Vault for this Booster Pack!'
      );
    }

    setSaving(true);
    try {
      const cardsPerPack = Math.max(1, Math.min(12, Number(packForm.cards_per_pack) || 4));
      const targetSetSize = resolvePackTargetSize(
        { target_set_size: packForm.target_set_size },
        orderedPoolIds.length
      );
      const s3Rare = Math.max(0, Math.min(100, Number(packForm.slot3_rare_odds ?? 20)));
      const s4Ultra = Math.max(0, Math.min(100, Number(packForm.slot4_ultra_odds ?? 15)));

      const baseSlotsCount = Math.max(0, cardsPerPack - 2);
      const hasFlexSlot = cardsPerPack >= 3;
      const totalPctPoints = cardsPerPack * 100;
      const avgCommonPct = Math.round(
        ((baseSlotsCount * 100 + (hasFlexSlot ? 100 - s3Rare : 0)) / totalPctPoints) * 100
      );
      const avgUltraPct = Math.max(1, Math.round((s4Ultra / totalPctPoints) * 100));
      const avgRarePct = Math.max(1, 100 - avgCommonPct - avgUltraPct);

      const resolvedLaunchUntilIso =
        packForm.launch_boost_enabled && packForm.launch_boost_until_local.trim()
          ? (() => {
              const dt = new Date(packForm.launch_boost_until_local);
              return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
            })()
          : null;

      const payload: Record<string, any> = {
        title: cleanPackTitle,
        set_name: cleanPackTitle,
        description: packForm.description.trim(),
        wrapper_image_url: composedWrapperUrl,
        cards_per_pack: cardsPerPack,
        target_set_size: targetSetSize,
        use_slot_rng: true,
        slot3_rare_odds: s3Rare,
        slot4_ultra_odds: s4Ultra,
        pinned_slot4_card_id: packForm.pinned_slot4_card_id || null,
        counts_toward_pity: Boolean(packForm.counts_toward_pity),
        featured_rate_up_enabled: Boolean(packForm.featured_rate_up_enabled),
        odds_common: avgCommonPct,
        odds_rare: avgRarePct,
        odds_ultra_rare: avgUltraPct,
        odds_secret_foil: 0,
        guarantee_rare_plus: true,
        pity_threshold: Math.max(2, Number(packForm.pity_threshold) || 10),
        dupe_hypes_common: Math.max(0, Number(packForm.dupe_hypes_common ?? 0)),
        dupe_hypes_rare: Math.max(0, Number(packForm.dupe_hypes_rare ?? 1)),
        dupe_hypes_ultra: Math.max(0, Number(packForm.dupe_hypes_ultra ?? 2)),
        dupe_hypes_secret: Math.max(0, Number(packForm.dupe_hypes_ultra ?? 2)),
        launch_boost_enabled: Boolean(packForm.launch_boost_enabled),
        launch_boost_until: resolvedLaunchUntilIso,
        launch_slot3_rare_odds: Math.max(
          0,
          Math.min(100, Number(packForm.launch_slot3_rare_odds ?? 35))
        ),
        launch_slot4_ultra_odds: Math.max(
          0,
          Math.min(100, Number(packForm.launch_slot4_ultra_odds ?? 25))
        ),
        card_pool_ids: orderedPoolIds,
        is_active: true
      };

      const writePackRow = async (rowPayload: Record<string, any>) => {
        if (editingPackId) {
          return supabase.from('trading_card_packs').update(rowPayload).eq('id', editingPackId);
        }
        return supabase
          .from('trading_card_packs')
          .insert([
            {
              ...rowPayload,
              in_store: false,
              price_dollars: 2.99,
              plus_price_dollars: 1.99
            }
          ]);
      };

      let { error } = await writePackRow(payload);
      if (
        error &&
        /target_set_size|plus_price_dollars|launch_boost|launch_slot/i.test(
          String(error.message || '')
        )
      ) {
        const {
          target_set_size: _omitTarget,
          launch_boost_enabled: _omitLb1,
          launch_boost_until: _omitLb2,
          launch_slot3_rare_odds: _omitLb3,
          launch_slot4_ultra_odds: _omitLb4,
          ...fallbackPayload
        } = payload;
        const retry = editingPackId
          ? await supabase.from('trading_card_packs').update(fallbackPayload).eq('id', editingPackId)
          : await supabase
              .from('trading_card_packs')
              .insert([{ ...fallbackPayload, in_store: false, price_dollars: 2.99 }]);
        error = retry.error;
      }
      if (error) throw error;

      const formattedSetTotal = padCardNumber(targetSetSize);
      await Promise.all(
        orderedPoolIds.map((cid, index) => {
          const seqNum = padCardNumber(index + 1);
          const existingCard = cardByIdMap.get(cid);
          const nextTitleCfg = existingCard?.title_config
            ? { ...existingCard.title_config, set_total: formattedSetTotal }
            : undefined;
          return supabase
            .from('trading_cards')
            .update({
              card_number: seqNum,
              set_name: cleanPackTitle,
              ...(nextTitleCfg ? { title_config: nextTitleCfg } : {})
            })
            .eq('id', cid);
        })
      );

      try {
        localStorage.removeItem(BOOSTER_WRAPPER_DRAFT_KEY);
      } catch {}

      resetPackBuilder();
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      broadcastCollectablesSync();
      window.dispatchEvent(new Event('graphicAssetsUpdated'));
      alert(
        editingPackId
          ? `Updated "${cleanPackTitle}" (${orderedPoolIds.length}/${targetSetSize} slots filled) & stamped #001–#${padCardNumber(
              orderedPoolIds.length
            )}!`
          : `Saved "${cleanPackTitle}" (${orderedPoolIds.length}/${targetSetSize} slots filled)! Set its storefront price & visibility anytime in In-App Store Manager.`
      );
    } catch (err: any) {
      alert('Error saving Booster Pack: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLoadPackForEdit = (pk: any) => {
    const parsed = parseWrapperUrlCrop(pk.wrapper_image_url || DEFAULT_WRAPPER_URL);
    const resolved = resolvePackPool(pk);
    const orderedIds = resolved.effectiveCards.map(c => String(c.id));
    const savedTargetSize = resolvePackTargetSize(pk, orderedIds.length);

    setEditingPackId(pk.id);
    setWrapperCleanUrl(parsed.cleanUrl || DEFAULT_WRAPPER_URL);
    setWrapperCrop(parsed.crop);
    setPackForm({
      title: pk.title || pk.set_name || 'Saturday AM Manga Set',
      description: pk.description || '',
      cards_per_pack: Number(pk.cards_per_pack || 4),
      target_set_size: savedTargetSize,
      slot3_rare_odds: Number(pk.slot3_rare_odds ?? 20),
      slot4_ultra_odds: Number(pk.slot4_ultra_odds ?? 15),
      pinned_slot4_card_id: pk.pinned_slot4_card_id ? String(pk.pinned_slot4_card_id) : '',
      counts_toward_pity: Boolean(pk.counts_toward_pity ?? true),
      featured_rate_up_enabled: Boolean(pk.featured_rate_up_enabled ?? false),
      pity_threshold: Number(pk.pity_threshold || 10),
      dupe_hypes_common: Number(pk.dupe_hypes_common ?? 0),
      dupe_hypes_rare: Number(pk.dupe_hypes_rare ?? 1),
      dupe_hypes_ultra: Number(pk.dupe_hypes_ultra ?? 2),
      launch_boost_enabled: Boolean(pk.launch_boost_enabled ?? false),
      launch_boost_until_local: isoToLocalInput(pk.launch_boost_until),
      launch_slot3_rare_odds: Number(pk.launch_slot3_rare_odds ?? 35),
      launch_slot4_ultra_odds: Number(pk.launch_slot4_ultra_odds ?? 25),
      card_pool_ids: orderedIds
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimulatePackRip = (pack: any) => {
    const resolved = resolvePackPool(pack);
    const effectivePool = resolved.effectiveCards;
    if (effectivePool.length === 0) {
      return alert('Assign at least 1 active Trading Card to this pack first to test ripping!');
    }

    const pinnedCard = pack.pinned_slot4_card_id
      ? cards.find(c => String(c.id) === String(pack.pinned_slot4_card_id))
      : null;

    const usedIds = new Set<string>(pinnedCard ? [String(pinnedCard.id)] : []);

    const pickDistinctForRarity = (desired: CardRarity): any => {
      let candidates = effectivePool.filter(
        c => normalizeRarity(c.rarity) === desired && !usedIds.has(String(c.id))
      );
      if (candidates.length === 0) {
        candidates = effectivePool.filter(c => !usedIds.has(String(c.id)));
      }
      if (candidates.length === 0) candidates = effectivePool;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      usedIds.add(String(chosen.id));
      return chosen;
    };

    const count = Math.max(1, Number(pack.cards_per_pack || 4));
    const boostActive =
      Boolean(pack.launch_boost_enabled) &&
      (!pack.launch_boost_until || new Date(pack.launch_boost_until).getTime() > Date.now());
    const s3Rare = boostActive
      ? Number(pack.launch_slot3_rare_odds ?? 35)
      : Number(pack.slot3_rare_odds ?? 20);
    const s4Ultra = boostActive
      ? Number(pack.launch_slot4_ultra_odds ?? 25)
      : Number(pack.slot4_ultra_odds ?? 15);

    const dupeCommon = Number(pack.dupe_hypes_common ?? 0);
    const dupeRare = Number(pack.dupe_hypes_rare ?? 1);
    const dupeUltra = Number(pack.dupe_hypes_ultra ?? 2);

    const rawPulledCards: any[] = [];
    for (let i = 0; i < count; i++) {
      const slotNum = i + 1;
      if (slotNum === count && pinnedCard) {
        rawPulledCards.push(pinnedCard);
      } else {
        const roll = Math.random() * 100;
        let desiredTier: CardRarity = 'common';
        if (slotNum === count) {
          desiredTier = roll < s4Ultra ? 'ultra_rare' : 'rare';
        } else if (slotNum === count - 1 && count >= 3) {
          desiredTier = roll < s3Rare ? 'rare' : 'common';
        } else {
          desiredTier = 'common';
        }
        rawPulledCards.push(pickDistinctForRarity(desiredTier));
      }
    }

    const pulls: TradingCardItem[] = rawPulledCards.map((picked, idx) => {
      const authenticRarity = normalizeRarity(picked.rarity);
      const cid = String(picked.id);
      const isDupe = simOwnedIdsRef.current.has(cid);
      simOwnedIdsRef.current.add(cid);

      const dupeReward =
        authenticRarity === 'ultra_rare'
          ? dupeUltra
          : authenticRarity === 'rare'
          ? dupeRare
          : dupeCommon;

      return {
        ...picked,
        rarity: authenticRarity,
        isDuplicate: isDupe,
        dupeHypesAwarded: dupeReward,
        slotNumber: idx + 1
      };
    });

    setTestRipPack({
      title: pack.title,
      wrapper: pack.wrapper_image_url || DEFAULT_WRAPPER_URL,
      pulls,
      pool: effectivePool,
      slot3RareOdds: s3Rare,
      slot4UltraOdds: s4Ultra,
      pinnedSlot4Title: pinnedCard
        ? `${pinnedCard.name} (${normalizeRarity(pinnedCard.rarity).toUpperCase()})`
        : null,
      pityThreshold: Number(pack.pity_threshold || 10),
      dupeHypesCommon: dupeCommon,
      dupeHypesRare: dupeRare,
      dupeHypesUltra: dupeUltra
    });
  };

  const handleSearchGiftUsers = async (query: string) => {
    setGiftUserSearch(query);
    if (query.trim().length < 2) {
      setGiftFoundUsers([]);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('id, username, email, is_premium, role')
      .or(`username.ilike.%${query.trim()}%,email.ilike.%${query.trim()}%`)
      .limit(8);
    setGiftFoundUsers(Array.isArray(data) ? data : []);
  };

  const handleSendDirectPackGift = async () => {
    if (!giftPackTarget || !giftSelectedUser) return;
    setGiftSending(true);
    try {
      const boxSnap = {
        title: `🎁 Gift Pack: ${giftPackTarget.title}`,
        sender_message: giftNote.trim(),
        box_skin: 'creator',
        fixed_booster_pack_id: giftPackTarget.id,
        random_rolls_count: 0
      };

      const { error } = await supabase.from('user_hype_box_inbox').insert([
        {
          user_id: giftSelectedUser.id,
          title: `🎁 Gift Pack: ${giftPackTarget.title}`,
          sender_message: giftNote.trim(),
          box_skin: 'creator',
          box_snapshot: boxSnap,
          status: 'unopened'
        }
      ]);
      if (error) throw error;

      broadcastCollectablesSync();
      alert(
        `Sent "${giftPackTarget.title}" to ${
          giftSelectedUser.username || giftSelectedUser.email
        }! A Gold Notification Dot is now live on their Profile.`
      );
      setGiftPackTarget(null);
      setGiftSelectedUser(null);
      setGiftUserSearch('');
      setGiftFoundUsers([]);
    } catch (err: any) {
      alert('Failed sending gift pack: ' + err.message);
    } finally {
      setGiftSending(false);
    }
  };

  const activeSelectedLayer = layers.find(l => l.id === activeTargetId) || null;
  const selectedSeriesObj = seriesList.find((s: any) => s.slug === seriesSlug);
  const resolvedSeriesLogoUrl = titleConfig.series_logo_url || selectedSeriesObj?.logo_url || '';

  const livePreviewCard: TradingCardItem = {
    id: 'preview',
    name: cardName || 'RUBY',
    set_name: UNASSIGNED_VAULT_SET_LABEL,
    series_slug: seriesSlug,
    series_title: selectedSeriesObj?.title || 'SATURDAY AM',
    series_logo_url: resolvedSeriesLogoUrl,
    rarity,
    card_number: '001',
    front_image_url: bgImageUrl || SLEEK_BG_PRESETS[0].url,
    bg_zoom: bgZoom,
    layers,
    title_config: {
      ...titleConfig,
      stack_order: unifiedStack,
      series_logo_url: resolvedSeriesLogoUrl,
      text: titleConfig.text || cardName || 'RUBY'
    }
  };

  const topDownStack = [...unifiedStack].reverse();
  const isEditingAnySetRow =
    saveMode === 'set' &&
    Boolean(
      tierDrafts.common.existingId ||
        tierDrafts.rare.existingId ||
        tierDrafts.ultra_rare.existingId ||
        editingCardId
    );

  const enabledTierCount = ALL_RARITIES.filter(r => enabledTiers[r]).length;
  const isStandardPreset = enabledTiers.common && enabledTiers.rare && !enabledTiers.ultra_rare;
  const isChasePreset = !enabledTiers.common && !enabledTiers.rare && enabledTiers.ultra_rare;

  const estimatedCardsToCreate = bulkQueue
    .filter(q => q.status !== 'done')
    .reduce(
      (sum, q) =>
        sum +
        (q.rarityMode === 'common_and_rare'
          ? 2
          : q.rarityMode === 'all_three'
          ? 3
          : 1),
      0
    );

  const filteredVaultCards = useMemo(() => {
    const q = vaultSearchQuery.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      c =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.series_title || '').toLowerCase().includes(q) ||
        String(c.rarity || '').toLowerCase().includes(q) ||
        String(c.set_name || '').toLowerCase().includes(q)
    );
  }, [cards, vaultSearchQuery]);

  const filteredCharacterFamilies = useMemo(() => {
    const q = poolSearchQuery.trim().toLowerCase();
    return vaultCharacterFamilies.filter(fam => {
      const anySelected = fam.allIds.some(id => packForm.card_pool_ids.includes(id));
      const isCompletelyUnassigned = fam.allIds.every(
        id => (packMembershipByCardId.get(id) || []).length === 0
      );

      if (poolFilterMode === 'selected' && !anySelected) return false;
      if (poolFilterMode === 'unassigned' && !isCompletelyUnassigned && !anySelected) return false;

      if (!q) return true;
      return (
        fam.characterName.toLowerCase().includes(q) ||
        fam.seriesTitle.toLowerCase().includes(q)
      );
    });
  }, [
    vaultCharacterFamilies,
    poolSearchQuery,
    poolFilterMode,
    packForm.card_pool_ids,
    packMembershipByCardId
  ]);

  const orderedSelectedPackCards = useMemo(
    () =>
      packForm.card_pool_ids
        .map(id => cardByIdMap.get(String(id)))
        .filter(Boolean),
    [packForm.card_pool_ids, cardByIdMap]
  );

  const activeTargetSlots = useMemo(
    () =>
      resolvePackTargetSize(
        { target_set_size: packForm.target_set_size },
        orderedSelectedPackCards.length
      ),
    [packForm.target_set_size, orderedSelectedPackCards.length]
  );

  const openTargetSlots = Math.max(0, activeTargetSlots - orderedSelectedPackCards.length);

  const selectedCountsByRarity = useMemo(() => {
    return {
      common: orderedSelectedPackCards.filter(c => normalizeRarity(c.rarity) === 'common').length,
      rare: orderedSelectedPackCards.filter(c => normalizeRarity(c.rarity) === 'rare').length,
      ultra_rare: orderedSelectedPackCards.filter(c => normalizeRarity(c.rarity) === 'ultra_rare')
        .length
    };
  }, [orderedSelectedPackCards]);

  const pinnedCardForPreview = useMemo(
    () =>
      packForm.pinned_slot4_card_id
        ? cardByIdMap.get(String(packForm.pinned_slot4_card_id)) || null
        : null,
    [packForm.pinned_slot4_card_id, cardByIdMap]
  );

  const isDraftLaunchBoostActive = useMemo(() => {
    if (!packForm.launch_boost_enabled) return false;
    if (!packForm.launch_boost_until_local.trim()) return true;
    const endMs = new Date(packForm.launch_boost_until_local).getTime();
    return !Number.isNaN(endMs) && endMs > Date.now();
  }, [packForm.launch_boost_enabled, packForm.launch_boost_until_local]);

  const liveRulesDisclaimerSlots = useMemo(
    () =>
      buildDynamicPackSlotBreakdown({
        cardsPerPack: packForm.cards_per_pack,
        slot3RareOdds: isDraftLaunchBoostActive
          ? packForm.launch_slot3_rare_odds
          : packForm.slot3_rare_odds,
        slot4UltraOdds: isDraftLaunchBoostActive
          ? packForm.launch_slot4_ultra_odds
          : packForm.slot4_ultra_odds,
        pinnedClimaxTitle: pinnedCardForPreview
          ? `${pinnedCardForPreview.name} (${normalizeRarity(
              pinnedCardForPreview.rarity
            ).toUpperCase()})`
          : null
      }),
    [
      packForm.cards_per_pack,
      packForm.slot3_rare_odds,
      packForm.slot4_ultra_odds,
      packForm.launch_slot3_rare_odds,
      packForm.launch_slot4_ultra_odds,
      isDraftLaunchBoostActive,
      pinnedCardForPreview
    ]
  );

  const isUltraAuraOn =
    titleConfig.ultra_aura_enabled !== false && (titleConfig.ultra_aura_intensity ?? 85) > 0;
  const isUltraFoilOn =
    titleConfig.foil_mode !== 'off' && (titleConfig.foil_intensity ?? 65) > 0;
    return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-6xl space-y-6 text-white animate-fade-in">
      <CollectablesDeployModal
        item={deployTarget}
        onClose={() => setDeployTarget(null)}
        onDeployed={() => {
          fetchAll();
          broadcastCollectablesSync();
        }}
      />

      {testRipPack && (
        <TradingCardPackOpener
          isOpen={true}
          packTitle={testRipPack.title}
          wrapperImageUrl={testRipPack.wrapper}
          pulledCards={testRipPack.pulls}
          simulationPool={testRipPack.pool}
          slot3RareOdds={testRipPack.slot3RareOdds}
          slot4UltraOdds={testRipPack.slot4UltraOdds}
          pinnedSlot4Title={testRipPack.pinnedSlot4Title}
          pityThreshold={testRipPack.pityThreshold}
          dupeHypesCommon={testRipPack.dupeHypesCommon}
          dupeHypesRare={testRipPack.dupeHypesRare}
          dupeHypesUltra={testRipPack.dupeHypesUltra}
          onClose={() => setTestRipPack(null)}
        />
      )}

      {/* SAFEGUARD DELETE CONFIRMATION CHALLENGE MODAL (TYPE "DELETE") */}
      {deleteChallenge && (
        <div
          onClick={() => !deletingBusy && setDeleteChallenge(null)}
          className="fixed inset-0 z-[9600] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-red-500 rounded-3xl p-6 max-w-md w-full space-y-4 text-white shadow-[0_0_50px_rgba(239,68,68,0.35)] relative"
          >
            <button
              type="button"
              disabled={deletingBusy}
              onClick={() => setDeleteChallenge(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-500/20 border border-red-500/50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-red-400">
                  Protected Vault Safeguard
                </span>
                <h3 className="text-lg font-black italic uppercase text-white leading-tight">
                  Delete {deleteChallenge.title}?
                </h3>
              </div>
            </div>

            <p className="text-xs font-bold text-zinc-300 leading-relaxed bg-red-950/30 border border-red-500/30 rounded-xl p-3">
              {deleteChallenge.subtitle}
            </p>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Type <span className="text-red-400 font-mono">DELETE</span> below to unlock permanent removal:
              </label>
              <input
                type="text"
                autoFocus
                value={deleteChallengeInput}
                onChange={e => setDeleteChallengeInput(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="w-full bg-black border border-red-500/50 focus:border-red-400 rounded-xl px-3.5 py-2.5 text-sm font-mono font-black text-white uppercase tracking-widest outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setDeleteChallenge(null)}
                className="flex-1 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-black uppercase tracking-widest text-xs cursor-pointer"
              >
                Keep Safe
              </button>
              <button
                type="button"
                disabled={deletingBusy || deleteChallengeInput.trim().toUpperCase() !== 'DELETE'}
                onClick={handleConfirmDeleteChallenge}
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {deletingBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIRECT 1-CLICK CREATOR / FAN GIFT PACK MODAL */}
      {giftPackTarget && (
        <div
          onClick={() => setGiftPackTarget(null)}
          className="fixed inset-0 z-[9300] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            onInput={e => e.stopPropagation()}
            onChange={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-md w-full space-y-4 text-white shadow-2xl relative"
          >
            <button
              type="button"
              onClick={() => setGiftPackTarget(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                Direct Creator &amp; Reader Pack Gifter
              </span>
              <h3 className="text-lg font-black italic uppercase text-white mt-0.5">
                {giftPackTarget.title}
              </h3>
              <p className="text-[10.5px] font-bold text-zinc-400 mt-1">
                Drops an unopened Foil Pack straight to the top of the recipient&apos;s Profile with a Gold Notification Dot!
              </p>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Search Creator or Fan (Username or Email)
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  name="pack_gift_recipient_no_autofill"
                  autoComplete="off"
                  value={giftUserSearch}
                  onChange={e => handleSearchGiftUsers(e.target.value)}
                  placeholder="Type username or email..."
                  className="w-full bg-black border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-white"
                />
              </div>
              {giftFoundUsers.length > 0 && (
                <div className="mt-1.5 bg-black border border-zinc-800 rounded-xl max-h-36 overflow-y-auto divide-y divide-zinc-800/80">
                  {giftFoundUsers.map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setGiftSelectedUser(u);
                        setGiftFoundUsers([]);
                        setGiftUserSearch(u.username || u.email);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-900 flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-black text-white">{u.username || 'Reader'}</span>
                      <span className="text-[10px] text-zinc-400 truncate ml-2">{u.email}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {giftSelectedUser && (
              <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-center justify-between">
                <div>
                  <span className="block text-xs font-black text-emerald-200">
                    Recipient: {giftSelectedUser.username}
                  </span>
                  <span className="block text-[10px] text-zinc-400">{giftSelectedUser.email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setGiftSelectedUser(null)}
                  className="text-[9px] font-black uppercase text-red-300 cursor-pointer"
                >
                  Change
                </button>
              </div>
            )}

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Personal Gift Message
              </label>
              <textarea
                rows={2}
                value={giftNote}
                onChange={e => setGiftNote(e.target.value)}
                className="w-full bg-black border border-zinc-700 rounded-xl p-2.5 text-xs font-bold text-white"
              />
            </div>

            <button
              type="button"
              disabled={!giftSelectedUser || giftSending}
              onClick={handleSendDirectPackGift}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
            >
              {giftSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Gift className="w-4 h-4" />
              )}
              <span>Send Unopened Pack to Profile</span>
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[9px] font-black uppercase tracking-widest">
            STREAMLINED VAULT &amp; SET ARCHITECT • STORE PRICING HANDLED IN STORE MANAGER
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-[#fe9a00] mt-1">
            3D Trading Cards &amp; Booster Pack Studio
          </h2>
          <p className="text-[10px] font-bold text-zinc-400">
            1. Design 3D Cards for the Vault • 2. Assemble Booster Packs, Pick Pairs, Auto-Order Set Numbers &amp; Sync Odds
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-black p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setSubView('cards')}
            className={`px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${
              subView === 'cards' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            1. Card Studio — Vault ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('packs')}
            className={`px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${
              subView === 'packs' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            2. Booster Pack Builder ({packs.length})
          </button>
        </div>
      </div>

      {subView === 'cards' ? (
        <div className="space-y-6">
          {/* BULK FOLDER DRAWER */}
          <div className="bg-black border border-[#fe9a00]/50 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowBulkDrawer(prev => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 bg-zinc-950 hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-[#fe9a00]" />
                <span className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
                  Bulk Folder / Batch Vault Import
                </span>
                {bulkQueue.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[9px] font-black">
                    {bulkQueue.length} Queued
                  </span>
                )}
              </div>
              {showBulkDrawer ? (
                <ChevronUp className="w-4 h-4 text-zinc-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              )}
            </button>

            {showBulkDrawer && (
              <div className="p-4 space-y-4 border-t border-zinc-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mr-1">
                      Grouping:
                    </span>
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'folder', label: '1 Subfolder = 1 Character' },
                        { id: 'filename', label: 'By Filename' }
                      ] as const
                    ).map(mode => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setBulkGroupMode(mode.id)}
                        className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer ${
                          bulkGroupMode === mode.id
                            ? 'bg-[#fe9a00] text-black'
                            : 'bg-zinc-900 text-zinc-400 border border-zinc-700 hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                  {bulkImportSummary && (
                    <span className="text-[9.5px] font-bold text-emerald-300">
                      {bulkImportSummary}
                    </span>
                  )}
                </div>

                <div
                  onClick={() => bulkFileInputRef.current?.click()}
                  onDragOver={e => {
                    e.preventDefault();
                    setBulkDragging(true);
                  }}
                  onDragLeave={() => setBulkDragging(false)}
                  onDrop={async e => {
                    e.preventDefault();
                    setBulkDragging(false);
                    const extracted = await extractDroppedFilesRecursive(e.dataTransfer);
                    handleBulkFilesSelected(extracted);
                  }}
                  className={`block border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                    bulkDragging
                      ? 'border-white bg-[#fe9a00]/15'
                      : 'border-[#fe9a00]/60 hover:border-white bg-zinc-950'
                  }`}
                >
                  <input
                    ref={bulkFileInputRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={e => {
                      handleBulkFilesSelected(wrapFileListWithPaths(e.target.files));
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={bulkFolderInputRef}
                    type="file"
                    multiple
                    {...({ webkitdirectory: '', directory: '' } as any)}
                    className="hidden"
                    onChange={e => {
                      handleBulkFilesSelected(wrapFileListWithPaths(e.target.files));
                      e.target.value = '';
                    }}
                  />
                  <p className="text-xs font-black uppercase text-white">
                    Drag Character Art Folders Here — Imports Straight Into Vault (Assign Packs &amp; Card #s in Tab 2)
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        bulkFolderInputRef.current?.click();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black font-black uppercase text-[9.5px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" /> Select Folder
                    </button>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        bulkFileInputRef.current?.click();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-black uppercase text-[9.5px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> Select Files
                    </button>
                  </div>
                </div>

                {bulkQueue.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                        Queued: {bulkQueue.length} Characters → {estimatedCardsToCreate} Vault Cards
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={bulkImporting}
                          onClick={() => {
                            bulkQueue.forEach(r =>
                              (r.layers || []).forEach(l => {
                                try {
                                  URL.revokeObjectURL(l.preview);
                                } catch {}
                              })
                            );
                            setBulkQueue([]);
                            setBulkImportSummary('');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 text-zinc-400 hover:text-red-400 text-[9px] font-black uppercase cursor-pointer"
                        >
                          Clear Queue
                        </button>
                        <button
                          type="button"
                          disabled={bulkImporting || estimatedCardsToCreate === 0}
                          onClick={handleRunBulkVaultImport}
                          className="px-4 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                          {bulkImporting ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{bulkProgressText || 'Importing...'}</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Import All {estimatedCardsToCreate} Cards to Vault</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
                      {bulkQueue.map((row, idx) => {
                        const rowLayers = Array.isArray(row.layers) ? row.layers : [];
                        const isRowDropHighlighted =
                          dragOverTarget?.rowIdx === idx && dragOverTarget?.layerIdx === null;
                        return (
                          <div
                            key={row.key}
                            onDragOver={e => {
                              if (!draggingLayer) return;
                              e.preventDefault();
                              if (
                                dragOverTarget?.rowIdx !== idx ||
                                dragOverTarget?.layerIdx !== null
                              ) {
                                setDragOverTarget({ rowIdx: idx, layerIdx: null });
                              }
                            }}
                            onDrop={e => {
                              if (!draggingLayer) return;
                              e.preventDefault();
                              e.stopPropagation();
                              moveBulkLayer(draggingLayer.rowIdx, draggingLayer.layerIdx, idx, null);
                              setDraggingLayer(null);
                              setDragOverTarget(null);
                            }}
                            className={`rounded-xl p-2.5 border grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center ${
                              isRowDropHighlighted
                                ? 'bg-amber-950/25 border-[#fe9a00]'
                                : row.status === 'done'
                                ? 'bg-emerald-950/30 border-emerald-500/50'
                                : row.status === 'error'
                                ? 'bg-red-950/30 border-red-500'
                                : 'bg-zinc-950 border-zinc-800'
                            }`}
                          >
                            <div className="md:col-span-5 flex flex-wrap items-center gap-1.5">
                              {rowLayers.map((layer, lIdx) => {
                                const slotMeta = getBulkLayerSlotMeta(lIdx);
                                return (
                                  <div
                                    key={layer.id}
                                    draggable={!bulkImporting && row.status !== 'done'}
                                    onDragStart={e => {
                                      e.stopPropagation();
                                      setDraggingLayer({ rowIdx: idx, layerIdx: lIdx });
                                    }}
                                    onDragOver={e => {
                                      if (!draggingLayer) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setDragOverTarget({ rowIdx: idx, layerIdx: lIdx });
                                    }}
                                    onDrop={e => {
                                      if (!draggingLayer) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      moveBulkLayer(
                                        draggingLayer.rowIdx,
                                        draggingLayer.layerIdx,
                                        idx,
                                        lIdx
                                      );
                                      setDraggingLayer(null);
                                      setDragOverTarget(null);
                                    }}
                                    className={`w-10 h-14 rounded border bg-zinc-900 overflow-hidden relative shrink-0 cursor-grab ${slotMeta.borderClass}`}
                                  >
                                    <img
                                      src={layer.preview}
                                      alt={layer.name}
                                      draggable={false}
                                      className={`w-full h-full pointer-events-none ${slotMeta.fitClass}`}
                                    />
                                    {!bulkImporting && row.status !== 'done' && (
                                      <button
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          removeBulkLayer(idx, layer.id);
                                        }}
                                        className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-black/90 text-white hover:bg-red-500 text-[9px] flex items-center justify-center cursor-pointer"
                                      >
                                        ×
                                      </button>
                                    )}
                                    <span
                                      className={`absolute bottom-0 inset-x-0 bg-black/85 text-[7px] font-black text-center ${slotMeta.textClass}`}
                                    >
                                      {slotMeta.label}
                                    </span>
                                  </div>
                                );
                              })}
                              <label className="w-9 h-14 rounded border border-dashed border-zinc-700 hover:border-emerald-400 bg-black/60 flex items-center justify-center shrink-0 cursor-pointer text-[7px] font-black text-zinc-400">
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={e => {
                                    addLayerFilesToRow(idx, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                                +
                              </label>
                            </div>

                            <div className="md:col-span-3">
                              <input
                                type="text"
                                value={row.displayName}
                                onChange={e =>
                                  setBulkQueue(prev =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, displayName: e.target.value } : x
                                    )
                                  )
                                }
                                placeholder="Character Name"
                                className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <select
                                value={row.rarityMode}
                                onChange={e =>
                                  setBulkQueue(prev =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? { ...x, rarityMode: e.target.value as BulkRarityMode }
                                        : x
                                    )
                                  )
                                }
                                className="w-full bg-black border border-purple-400/60 text-purple-200 rounded-lg px-2 py-1.5 text-[9.5px] font-black uppercase cursor-pointer"
                              >
                                <option value="common_and_rare">Pair: Common + Rare</option>
                                <option value="ultra_only">Chase: Ultra Rare Only</option>
                                <option value="all_three">All 3 Rarities</option>
                                <option value="common_only">Common Only</option>
                                <option value="rare_only">Rare Only</option>
                              </select>
                            </div>

                            <div className="md:col-span-1 flex justify-end">
                              {row.status === 'done' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <button
                                  type="button"
                                  disabled={bulkImporting}
                                  onClick={() =>
                                    setBulkQueue(prev => prev.filter((_, i) => i !== idx))
                                  }
                                  className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CARD STUDIO FORM */}
          <form
            onSubmit={handleSaveCard}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5 items-start"
          >
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[200px]">
                  <Bookmark className="w-3.5 h-3.5 text-[#fe9a00] shrink-0" />
                  <select
                    value={selectedTemplateId}
                    onChange={e => setSelectedTemplateId(e.target.value)}
                    className="flex-1 min-w-[140px] bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                  >
                    <option value="">-- Saved Layout Templates ({templates.length}) --</option>
                    {templates.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.layerSlots.length} layers)
                      </option>
                    ))}
                  </select>
                  {selectedTemplateId && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplyTemplateToCurrent(selectedTemplateId)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 text-[9px] font-black uppercase cursor-pointer"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(selectedTemplateId)}
                        className="p-1.5 rounded-lg bg-zinc-900 text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTemplateName}
                    onChange={e => setNewTemplateName(e.target.value)}
                    placeholder="Template name..."
                    className="w-32 bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-bold text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAsTemplate}
                    className="px-3 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[9px] font-black uppercase tracking-wider cursor-pointer shrink-0"
                  >
                    Save Template
                  </button>
                </div>
              </div>

              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                    Vault Card Type &amp; Rarity Variants
                  </span>
                  {(editingCardId || isEditingAnySetRow) && (
                    <button
                      type="button"
                      onClick={resetCardBuilder}
                      className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/40 text-[9px] font-black uppercase text-red-300 hover:text-white cursor-pointer"
                    >
                      Cancel Edit / New Card
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 bg-black p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => applyCardTypePreset('standard')}
                    className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer ${
                      saveMode === 'set' && isStandardPreset
                        ? 'bg-[#fe9a00] text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Standard Pair (Common + Rare)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyCardTypePreset('chase')}
                    className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer ${
                      saveMode === 'set' && isChasePreset
                        ? 'bg-yellow-300 text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Chase (Ultra Rare Only)
                  </button>
                </div>

                {saveMode === 'set' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
                    <label className="flex items-center gap-2 text-[10px] font-black uppercase text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={independentTiers}
                        onChange={e => {
                          const nextVal = e.target.checked;
                          if (nextVal) handleCopyCurrentToAllTiers();
                          setIndependentTiers(nextVal);
                        }}
                        className="accent-[#fe9a00]"
                      />
                      <span>Customize Each Rarity Independently</span>
                    </label>

                    {independentTiers && (
                      <button
                        type="button"
                        onClick={handleCopyCurrentToAllTiers}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-amber-400/50 text-[9px] font-black uppercase text-amber-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy Layout to Enabled Tiers
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {(
                    [
                      { id: 'common', label: '1. Common', sub: 'Standard', badge: 'text-sky-300' },
                      {
                        id: 'rare',
                        label: '2. Rare Variant',
                        sub: '3D + Glow',
                        badge: 'text-purple-300'
                      },
                      {
                        id: 'ultra_rare',
                        label: '3. Ultra Chase',
                        sub: 'Plasma + Foil',
                        badge: 'text-yellow-300'
                      }
                    ] as const
                  ).map(tab => {
                    const isAct = rarity === tab.id;
                    const isEnabled = saveMode === 'single' || enabledTiers[tab.id];
                    const tierLayerCount = isAct
                      ? layers.length
                      : saveMode === 'set' && independentTiers
                      ? tierDrafts[tab.id].layers.length
                      : layers.length;

                    return (
                      <div
                        key={tab.id}
                        onClick={() => {
                          if (!isEnabled) return;
                          handleSelectRarityTab(tab.id);
                        }}
                        className={`p-2 rounded-xl border text-left transition-all relative ${
                          !isEnabled
                            ? 'bg-zinc-950/60 border-zinc-800/60 opacity-50'
                            : isAct
                            ? 'bg-zinc-900 border-[#fe9a00] ring-1 ring-[#fe9a00]/60 cursor-pointer'
                            : 'bg-black border-zinc-800 hover:border-zinc-700 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span
                            className={`block text-[9px] font-black uppercase ${
                              isEnabled ? tab.badge : 'text-zinc-500 line-through'
                            }`}
                          >
                            {tab.label}
                          </span>
                          {saveMode === 'set' && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleToggleTierEnabled(tab.id);
                              }}
                              className={`p-0.5 rounded cursor-pointer ${
                                isEnabled
                                  ? 'text-zinc-500 hover:text-red-400'
                                  : 'text-emerald-400 hover:text-white'
                              }`}
                            >
                              {isEnabled ? (
                                <Trash2 className="w-3 h-3" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                        <span className="block text-[8px] font-bold text-zinc-400 mt-0.5">
                          {isEnabled ? `${tierLayerCount} Layers • ${tab.sub}` : 'Skipped'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* LAYER OPTIONS */}
              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> 1. Layer Stack &amp; Typography
                  </span>
                  <div className="w-48">
                    <Dropzone
                      label="+ Add PNG Layer"
                      height="p-2"
                      folderPath="trading-cards"
                      onUploadComplete={handleAddLayer}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {topDownStack.map((itemId, uiIdx) => {
                    const stackNumber = topDownStack.length - uiIdx;
                    const isTopMost = uiIdx === 0;
                    const isBottomMost = uiIdx === topDownStack.length - 1;
                    const isSelected = activeTargetId === itemId;
                    const isExpanded = expandedLayerId === itemId;

                    if (itemId === 'foil_stamp') {
                      return (
                        <div
                          key="foil_stamp"
                          className={`rounded-xl border overflow-hidden ${
                            isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                          }`}
                        >
                          <div
                            onClick={() => handleToggleLayerTab('foil_stamp')}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-amber-500/20 text-[#fe9a00] text-[10px] font-mono font-black flex items-center justify-center">
                                {stackNumber}
                              </span>
                              <span className="text-xs font-black text-amber-200">
                                Saturday AM Logo &amp; Foil Stamp
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isTopMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('foil_stamp', 'forward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBottomMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('foil_stamp', 'backward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setTitleConfig(prev => ({
                                    ...prev,
                                    foil_stamp_enabled: !(prev.foil_stamp_enabled ?? true)
                                  }));
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                              >
                                {titleConfig.foil_stamp_enabled !== false ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                              <div className="grid grid-cols-5 gap-1.5">
                                {CARD_BRAND_LOGO_PRESETS.map(logo => {
                                  const active =
                                    (titleConfig.foil_stamp_logo_id || 'saturday_am') === logo.id;
                                  return (
                                    <button
                                      key={logo.id}
                                      type="button"
                                      onClick={() =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          foil_stamp_logo_id: logo.id,
                                          foil_stamp_enabled: true
                                        }))
                                      }
                                      className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer ${
                                        active
                                          ? 'bg-zinc-900 border-[#fe9a00]'
                                          : 'bg-black border-zinc-800'
                                      }`}
                                    >
                                      <img
                                        src={logo.url}
                                        alt={logo.label}
                                        className="h-6 w-full object-contain"
                                      />
                                      <span className="text-[7px] font-black uppercase truncate w-full text-center text-zinc-300">
                                        {logo.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Logo Size ({titleConfig.foil_stamp_scale ?? 100}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={40}
                                    max={220}
                                    value={titleConfig.foil_stamp_scale ?? 100}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        foil_stamp_scale: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                    3D Parallax ({titleConfig.foil_stamp_depth ?? 16})
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={50}
                                    value={titleConfig.foil_stamp_depth ?? 16}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        foil_stamp_depth: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-cyan-400"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-zinc-800/80">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-amber-300 block mb-1">
                                    Outer Glow ({titleConfig.stamp_glow_size ?? 0}px)
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    value={titleConfig.stamp_glow_size ?? 0}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        stamp_glow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-amber-400"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-300 block mb-1">
                                    Drop Shadow ({titleConfig.stamp_shadow_size ?? 6}px)
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    value={titleConfig.stamp_shadow_size ?? 6}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        stamp_shadow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                              </div>

                              <div>
                                <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                  Foil Finish
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {FOIL_STAMP_STYLES.map(st => (
                                    <button
                                      key={st.id}
                                      type="button"
                                      onClick={() =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          foil_stamp_style: st.id as FoilStampStyle
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded text-[8px] font-black uppercase cursor-pointer border ${
                                        (titleConfig.foil_stamp_style || 'none') === st.id
                                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                          : 'bg-black text-zinc-400 border-zinc-800'
                                      }`}
                                    >
                                      {st.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (itemId === 'series_logo') {
                      return (
                        <div
                          key="series_logo"
                          className={`rounded-xl border overflow-hidden ${
                            isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                          }`}
                        >
                          <div
                            onClick={() => handleToggleLayerTab('series_logo')}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-black flex items-center justify-center">
                                {stackNumber}
                              </span>
                              <span className="text-xs font-black text-emerald-200">
                                Manga Series &amp; Logo
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isTopMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('series_logo', 'forward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBottomMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('series_logo', 'backward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setTitleConfig(prev => ({
                                    ...prev,
                                    show_series_logo: !prev.show_series_logo
                                  }));
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                              >
                                {titleConfig.show_series_logo ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                                <select
                                  value={seriesSlug}
                                  onChange={e => {
                                    const slug = e.target.value;
                                    setSeriesSlug(slug);
                                    const matched = seriesList.find((s: any) => s.slug === slug);
                                    if (matched?.logo_url) {
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        series_logo_url: matched.logo_url,
                                        show_series_logo: true
                                      }));
                                    }
                                  }}
                                  className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                                >
                                  <option value="">-- Select Manga Series --</option>
                                  {seriesList.map((s: any) => (
                                    <option key={s.slug} value={s.slug}>
                                      {s.title}
                                    </option>
                                  ))}
                                </select>

                                <Dropzone
                                  label="+ Custom Series Logo PNG"
                                  height="p-1.5"
                                  folderPath="trading-cards"
                                  onUploadComplete={(url: string) =>
                                    setTitleConfig(prev => ({
                                      ...prev,
                                      series_logo_url: url,
                                      show_series_logo: true
                                    }))
                                  }
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Logo Scale ({titleConfig.logo_scale ?? 100}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={40}
                                    max={220}
                                    value={titleConfig.logo_scale ?? 100}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        logo_scale: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-emerald-400"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                    3D Parallax ({titleConfig.logo_depth ?? 16})
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={50}
                                    value={titleConfig.logo_depth ?? 16}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        logo_depth: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-cyan-400"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-emerald-300 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(titleConfig.series_logo_glow_enabled)}
                                        onChange={e =>
                                          setTitleConfig(prev => ({
                                            ...prev,
                                            series_logo_glow_enabled: e.target.checked
                                          }))
                                        }
                                        className="accent-emerald-400"
                                      />
                                      <span>
                                        Outer Glow ({titleConfig.series_logo_glow_size ?? 8}px)
                                      </span>
                                    </label>
                                    <input
                                      type="color"
                                      value={titleConfig.series_logo_glow_color || '#ffffff'}
                                      onChange={e =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          series_logo_glow_color: e.target.value,
                                          series_logo_glow_enabled: true
                                        }))
                                      }
                                      title="Outer Glow Color"
                                      className="w-5 h-5 rounded bg-black border border-zinc-700 cursor-pointer p-0"
                                    />
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    disabled={!titleConfig.series_logo_glow_enabled}
                                    value={titleConfig.series_logo_glow_size ?? 8}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        series_logo_glow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-emerald-400 disabled:opacity-35"
                                  />
                                </div>

                                <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={titleConfig.series_logo_shadow_enabled !== false}
                                      onChange={e =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          series_logo_shadow_enabled: e.target.checked
                                        }))
                                      }
                                      className="accent-[#fe9a00]"
                                    />
                                    <span>
                                      Drop Shadow ({titleConfig.series_logo_shadow_size ?? 6}px)
                                    </span>
                                  </label>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    disabled={titleConfig.series_logo_shadow_enabled === false}
                                    value={titleConfig.series_logo_shadow_size ?? 6}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        series_logo_shadow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00] disabled:opacity-35"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (itemId === 'title') {
                      return (
                        <div
                          key="title"
                          className={`rounded-xl border overflow-hidden ${
                            isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                          }`}
                        >
                          <div
                            onClick={() => handleToggleLayerTab('title')}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-pink-500/20 text-pink-300 text-[10px] font-mono font-black flex items-center justify-center">
                                {stackNumber}
                              </span>
                              <span className="text-xs font-black text-white">
                                Vertical Name (
                                {(titleConfig.text || cardName || 'NAME').toUpperCase()})
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isTopMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('title', 'forward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBottomMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('title', 'backward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setTitleConfig(prev => ({
                                    ...prev,
                                    show_text: !prev.show_text
                                  }));
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                              >
                                {titleConfig.show_text ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  required
                                  value={cardName}
                                  onChange={e => {
                                    const nextName = e.target.value;
                                    setCardName(nextName);
                                    setTitleConfig(prev => ({ ...prev, text: nextName }));
                                    setTierDrafts(prev => ({
                                      common: {
                                        ...prev.common,
                                        titleConfig: { ...prev.common.titleConfig, text: nextName }
                                      },
                                      rare: {
                                        ...prev.rare,
                                        titleConfig: { ...prev.rare.titleConfig, text: nextName }
                                      },
                                      ultra_rare: {
                                        ...prev.ultra_rare,
                                        titleConfig: {
                                          ...prev.ultra_rare.titleConfig,
                                          text: nextName
                                        }
                                      }
                                    }));
                                  }}
                                  placeholder="Character / Card Name *"
                                  className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    setTitleConfig(prev => ({
                                      ...prev,
                                      name_direction:
                                        (prev.name_direction || 'up') === 'up' ? 'down' : 'up'
                                    }))
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-700 text-[9px] font-black uppercase text-amber-300 hover:border-[#fe9a00] cursor-pointer shrink-0"
                                >
                                  {(titleConfig.name_direction || 'up') === 'up'
                                    ? '↑ Bottom-Up'
                                    : '↓ Top-Down'}
                                </button>
                              </div>

                              <div className="grid grid-cols-4 gap-1.5">
                                {CARD_NAME_FONTS.map(font => (
                                  <button
                                    key={font.id}
                                    type="button"
                                    onClick={() =>
                                      setTitleConfig(prev => ({ ...prev, name_font_id: font.id }))
                                    }
                                    style={{ fontFamily: font.family }}
                                    className={`py-1.5 px-1 rounded-lg border text-[11px] uppercase cursor-pointer truncate ${
                                      (titleConfig.name_font_id || 'anton') === font.id
                                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                        : 'bg-black text-zinc-300 border-zinc-800'
                                    }`}
                                  >
                                    {font.label}
                                  </button>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
                                <span className="text-[8.5px] font-black uppercase text-pink-300">
                                  Photoshop Blend:
                                </span>
                                <div className="flex items-center gap-1">
                                  {(
                                    [
                                      { id: 'overlay', label: 'Overlay (PS)' },
                                      { id: 'soft-light', label: 'Soft Light' },
                                      { id: 'screen', label: 'Screen' },
                                      { id: 'normal', label: 'Solid' }
                                    ] as const
                                  ).map(bm => (
                                    <button
                                      key={bm.id}
                                      type="button"
                                      onClick={() =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          name_blend_mode: bm.id
                                        }))
                                      }
                                      className={`px-2 py-1 rounded text-[8px] font-black uppercase border cursor-pointer ${
                                        (titleConfig.name_blend_mode || 'overlay') === bm.id
                                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                          : 'bg-black text-zinc-400 border-zinc-800 hover:text-white'
                                      }`}
                                    >
                                      {bm.label}
                                    </button>
                                  ))}
                                  <input
                                    type="color"
                                    value={titleConfig.fill_color || '#ffffff'}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        fill_color: e.target.value
                                      }))
                                    }
                                    title="Text Tint Color"
                                    className="w-6 h-6 rounded bg-black border border-zinc-700 cursor-pointer p-0 ml-1"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Name Scale ({titleConfig.scale || 100}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={40}
                                    max={220}
                                    value={titleConfig.scale || 100}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        scale: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Blend Opacity ({titleConfig.name_opacity ?? 85}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={15}
                                    max={100}
                                    value={titleConfig.name_opacity ?? 85}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        name_opacity: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-zinc-800/80">
                                <div>
                                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-zinc-300 mb-1 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={titleConfig.title_shadow_enabled !== false}
                                      onChange={e =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          title_shadow_enabled: e.target.checked
                                        }))
                                      }
                                      className="accent-[#fe9a00]"
                                    />
                                    <span>
                                      Drop Shadow ({titleConfig.title_shadow_strength ?? 75}%)
                                    </span>
                                  </label>
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    disabled={titleConfig.title_shadow_enabled === false}
                                    value={titleConfig.title_shadow_strength ?? 75}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        title_shadow_strength: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00] disabled:opacity-35"
                                  />
                                </div>

                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                    3D Parallax ({titleConfig.title_depth ?? 14})
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={50}
                                    value={titleConfig.title_depth ?? 14}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        title_depth: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-cyan-400"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    const layer = layers.find(l => l.id === itemId);
                    if (!layer) return null;
                    const isBreakOut = layer.break_frame === 'always';
                    const shadowOn = layer.shadow_enabled !== false;
                    const auraOn = Boolean(layer.aura_enabled);

                    return (
                      <div
                        key={layer.id}
                        className={`rounded-xl border overflow-hidden ${
                          isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                        }`}
                      >
                        <div
                          onClick={() => handleToggleLayerTab(layer.id)}
                          className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="w-5 h-5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-black flex items-center justify-center shrink-0">
                              {stackNumber}
                            </span>
                            <img
                              src={layer.image_url}
                              alt=""
                              className="w-7 h-7 rounded object-contain bg-zinc-950 border border-zinc-700 shrink-0"
                            />
                            <input
                              type="text"
                              value={layer.name}
                              onClick={e => e.stopPropagation()}
                              onChange={e => updateLayer(layer.id, { name: e.target.value })}
                              className="bg-transparent text-xs font-black text-white focus:outline-none w-full"
                            />
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title={
                                isBreakOut
                                  ? 'Popout Enabled (Breaks Card Frame)'
                                  : 'Enable Character Popout (Break Frame)'
                              }
                              onClick={e => {
                                e.stopPropagation();
                                updateLayer(layer.id, {
                                  break_frame: isBreakOut ? 'inside' : 'always'
                                });
                              }}
                              className={`px-1.5 py-1 rounded text-[8px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                                isBreakOut
                                  ? 'bg-[#fe9a00] text-black'
                                  : 'bg-zinc-800 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Maximize2 className="w-3 h-3" />
                              <span>{isBreakOut ? 'Popout' : 'Frame'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isTopMost}
                              onClick={e => {
                                e.stopPropagation();
                                moveStackItem(layer.id, 'forward');
                              }}
                              className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={isBottomMost}
                              onClick={e => {
                                e.stopPropagation();
                                moveStackItem(layer.id, 'backward');
                              }}
                              className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setLayers(prev => prev.filter(x => x.id !== layer.id));
                              }}
                              className="p-1 rounded bg-zinc-800 text-zinc-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                  Scale ({layer.scale}%)
                                </span>
                                <input
                                  type="range"
                                  min={25}
                                  max={220}
                                  value={layer.scale}
                                  onChange={e =>
                                    updateLayer(layer.id, { scale: Number(e.target.value) })
                                  }
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>
                              <div>
                                <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                  3D Parallax ({layer.depth})
                                </span>
                                <input
                                  type="range"
                                  min={0}
                                  max={65}
                                  value={layer.depth}
                                  onChange={e =>
                                    updateLayer(layer.id, { depth: Number(e.target.value) })
                                  }
                                  className="w-full accent-cyan-400"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
                              <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={shadowOn}
                                    onChange={e =>
                                      updateLayer(layer.id, { shadow_enabled: e.target.checked })
                                    }
                                    className="accent-[#fe9a00]"
                                  />
                                  <span>Drop Shadow ({layer.shadow_strength ?? 65}%)</span>
                                </label>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  disabled={!shadowOn}
                                  value={layer.shadow_strength ?? 65}
                                  onChange={e =>
                                    updateLayer(layer.id, {
                                      shadow_strength: Number(e.target.value)
                                    })
                                  }
                                  className="w-full accent-[#fe9a00] disabled:opacity-35"
                                />
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-amber-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={auraOn}
                                      onChange={e =>
                                        updateLayer(layer.id, { aura_enabled: e.target.checked })
                                      }
                                      className="accent-amber-400"
                                    />
                                    <span>Outer Glow / Aura ({layer.aura_strength ?? 50}%)</span>
                                  </label>
                                  <input
                                    type="color"
                                    value={layer.aura_color || '#ffffff'}
                                    onChange={e =>
                                      updateLayer(layer.id, {
                                        aura_color: e.target.value,
                                        aura_enabled: true
                                      })
                                    }
                                    title="Layer Glow Color"
                                    className="w-5 h-5 rounded bg-black border border-zinc-700 cursor-pointer p-0"
                                  />
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  disabled={!auraOn}
                                  value={layer.aura_strength ?? 50}
                                  onChange={e =>
                                    updateLayer(layer.id, {
                                      aura_strength: Number(e.target.value)
                                    })
                                  }
                                  className="w-full accent-amber-400 disabled:opacity-35"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RARITY GLOW */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  2. Base Rarity Glow
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RARITY_GLOW_PRESETS.map(glow => (
                    <button
                      key={glow.id}
                      type="button"
                      onClick={() =>
                        setTitleConfig(prev => ({
                          ...prev,
                          rarity_glow_id: glow.id as RarityGlowId
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-black uppercase flex items-center gap-1.5 cursor-pointer ${
                        (titleConfig.rarity_glow_id || 'auto') === glow.id
                          ? 'bg-zinc-900 border-[#fe9a00] text-white'
                          : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      <span
                        style={{ background: glow.swatch }}
                        className="w-3 h-3 rounded-full border border-white/25"
                      />
                      <span>{glow.label}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={titleConfig.rarity_glow_strength ?? 75}
                  onChange={e =>
                    setTitleConfig(prev => ({
                      ...prev,
                      rarity_glow_strength: Number(e.target.value)
                    }))
                  }
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              {rarity === 'ultra_rare' && (
                <div className="bg-zinc-950 border border-yellow-400/60 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 fill-yellow-300" /> 3. Ultra Plasma &amp; Foil FX
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setTitleConfig(prev => ({
                            ...prev,
                            ultra_aura_enabled: !isUltraAuraOn
                          }))
                        }
                        className={`px-2.5 py-1 rounded text-[8.5px] font-black uppercase cursor-pointer ${
                          isUltraAuraOn ? 'bg-yellow-300 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        Plasma: {isUltraAuraOn ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTitleConfig(prev => ({
                            ...prev,
                            foil_mode: isUltraFoilOn ? 'off' : 'on'
                          }))
                        }
                        className={`px-2.5 py-1 rounded text-[8.5px] font-black uppercase cursor-pointer ${
                          isUltraFoilOn ? 'bg-[#fe9a00] text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        Foil: {isUltraFoilOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  {isUltraAuraOn && (
                    <div className="flex flex-wrap gap-1.5">
                      {ULTRA_AURA_COLOR_PRESETS.map(preset => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setTitleConfig(prev => ({
                              ...prev,
                              ultra_aura_color: preset.id as UltraAuraColorId
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[8.5px] font-black uppercase flex items-center gap-1.5 cursor-pointer ${
                            (titleConfig.ultra_aura_color || 'gold') === preset.id
                              ? 'bg-zinc-900 border-yellow-300 text-yellow-200'
                              : 'bg-black border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <span
                            style={{ background: preset.swatch }}
                            className="w-2.5 h-2.5 rounded-full"
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-lg"
              >
                {saving
                  ? 'Saving to Card Vault...'
                  : saveMode === 'set'
                  ? `Add ${enabledTierCount} Rarity Version${enabledTierCount === 1 ? '' : 's'} to Vault`
                  : `+ Save ${rarity.replace('_', ' ').toUpperCase()} Card to Vault`}
              </button>
            </div>

            {/* LIVE CARD PREVIEW */}
            <div className="lg:col-span-5 flex flex-col items-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
              <div className="w-full flex items-center justify-between gap-2">
                <div className="flex bg-black p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('drag')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                      previewMode === 'drag' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400'
                    }`}
                  >
                    <Move className="w-3 h-3" /> Drag Selected
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('tilt')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                      previewMode === 'tilt' ? 'bg-emerald-400 text-black' : 'text-zinc-400'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" /> 3D Tilt Test
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (activeTargetId === 'title') {
                      setTitleConfig(prev => ({ ...prev, x: 82, y: 50, scale: 100 }));
                    } else if (activeTargetId === 'foil_stamp') {
                      setTitleConfig(prev => ({
                        ...prev,
                        foil_stamp_x: 84,
                        foil_stamp_y: 92,
                        foil_stamp_scale: 100
                      }));
                    } else if (activeTargetId === 'series_logo') {
                      setTitleConfig(prev => ({
                        ...prev,
                        logo_x: 22,
                        logo_y: 12,
                        logo_scale: 100
                      }));
                    } else if (activeSelectedLayer) {
                      updateLayer(activeSelectedLayer.id, { x: 50, y: 50, scale: 104 });
                    }
                  }}
                  className="p-2 rounded-lg bg-zinc-900 text-zinc-300 border border-zinc-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#fe9a00]" />
                </button>
              </div>

              <div className="w-64 sm:w-72 py-4">
                <MarvelSnap3DCard
                  card={livePreviewCard}
                  interactiveDrag={previewMode === 'drag'}
                  activeDragTargetId={activeTargetId}
                  onSelectDragTarget={id => {
                    setActiveTargetId(id);
                    setExpandedLayerId(id);
                  }}
                  onDragTargetMove={handleDragTargetMove}
                />
              </div>
            </div>
          </form>

          {/* VAULT SEARCH + BATCH APPLY BAR */}
          {cards.length > 0 && (
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedVaultCardIds(
                      selectedVaultCardIds.length === filteredVaultCards.length
                        ? []
                        : filteredVaultCards.map(c => String(c.id))
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-black border border-zinc-700 text-[9.5px] font-black uppercase text-zinc-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {selectedVaultCardIds.length === filteredVaultCards.length &&
                  filteredVaultCards.length > 0 ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#fe9a00]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-zinc-400" />
                  )}
                  <span>
                    Select All ({selectedVaultCardIds.length}/{cards.length})
                  </span>
                </button>

                <div className="relative flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={vaultSearchQuery}
                    onChange={e => setVaultSearchQuery(e.target.value)}
                    placeholder="Search Vault cards..."
                    className="w-full bg-black border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-[10.5px] font-bold text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedTemplateId}
                  onChange={e => setSelectedTemplateId(e.target.value)}
                  className="bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-white"
                >
                  <option value="">-- Choose Template --</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={
                    applyingBatchTemplate ||
                    !selectedTemplateId ||
                    selectedVaultCardIds.length === 0
                  }
                  onClick={handleApplyTemplateToSelectedVaultCards}
                  className="px-3.5 py-1.5 rounded-lg bg-[#fe9a00] text-black font-black uppercase text-[9.5px] cursor-pointer disabled:opacity-40"
                >
                  Apply to Selected ({selectedVaultCardIds.length})
                </button>
              </div>
            </div>
          )}

          {/* SAVED VAULT CARDS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {filteredVaultCards.map(c => {
              const normR = normalizeRarity(c.rarity);
              const isChecked = selectedVaultCardIds.includes(String(c.id));
              const siblingCount = cards.filter(
                x =>
                  (x.name || '').trim().toLowerCase() === (c.name || '').trim().toLowerCase() &&
                  String(x.series_slug || '').trim().toLowerCase() ===
                    String(c.series_slug || '').trim().toLowerCase()
              ).length;
              const inPacks = packMembershipByCardId.get(String(c.id)) || [];

              return (
                <div
                  key={c.id}
                  className={`bg-black border rounded-2xl p-2.5 space-y-2 ${
                    isChecked ? 'border-[#fe9a00]' : 'border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedVaultCardIds(prev =>
                          prev.includes(String(c.id))
                            ? prev.filter(id => id !== String(c.id))
                            : [...prev, String(c.id)]
                        )
                      }
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer ${
                        isChecked ? 'bg-[#fe9a00] text-black' : 'bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-2.5 h-2.5" />
                      ) : (
                        <Square className="w-2.5 h-2.5" />
                      )}
                      <span>Select</span>
                    </button>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[7px] font-black uppercase bg-zinc-900 ${
                        normR === 'ultra_rare'
                          ? 'text-yellow-300'
                          : normR === 'rare'
                          ? 'text-purple-300'
                          : 'text-sky-300'
                      }`}
                    >
                      {normR.replace('_', ' ')}
                    </span>
                  </div>

                  <MarvelSnap3DCard card={c} compact />

                  <div className="px-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black text-white truncate">{c.name}</span>
                      <span className="text-[7.5px] font-mono font-black text-zinc-400 shrink-0">
                        {inPacks.length > 0 && c.card_number && c.card_number !== '000'
                          ? `#${c.card_number}`
                          : 'VAULT'}
                      </span>
                    </div>

                    <span
                      className={`block text-[7.5px] font-bold truncate ${
                        inPacks.length > 0 ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {inPacks.length > 0 ? `Pack: ${inPacks[0]}` : 'Unassigned — Add in Tab 2'}
                    </span>

                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => loadRaritySetForEdit(c)}
                        className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 text-amber-300 text-[8px] font-black uppercase cursor-pointer"
                      >
                        Edit Family ({siblingCount})
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          title="Edit Single Rarity Variant"
                          onClick={() => loadSingleCardForEdit(c)}
                          className="p-1 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Protected Delete (Requires Confirmation Challenge)"
                          onClick={() => requestDeleteCardChallenge(c)}
                          className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB 2: BOOSTER PACK & SET BUILDER */
        <div className="space-y-6">
          <form
            onSubmit={handleSavePack}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5 items-start"
          >
            <div className="lg:col-span-7 space-y-5">
              {/* STEP 1: PACK IDENTITY, CARDS PER PACK & TARGET SET SIZE */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Package className="w-4 h-4" /> Step 1 — Pack Identity, Pack Size &amp; Set Size
                  </span>
                  {editingPackId && (
                    <button
                      type="button"
                      onClick={resetPackBuilder}
                      className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/40 text-[9px] font-black uppercase text-red-300 cursor-pointer"
                    >
                      Cancel Edit / New Pack
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                      Booster Pack &amp; Set Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={packForm.title}
                      onChange={e => setPackForm({ ...packForm, title: e.target.value })}
                      placeholder="e.g. Saturday AM Manga Set"
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                      Cards / Pack (Rip)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={packForm.cards_per_pack}
                      onChange={e =>
                        setPackForm({ ...packForm, cards_per_pack: Number(e.target.value) })
                      }
                      className="w-full bg-zinc-900 border border-[#fe9a00]/50 rounded-xl px-3 py-2 text-xs font-black text-[#fe9a00]"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase text-emerald-400 mb-1">
                      Total Set Slots
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={packForm.target_set_size}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          target_set_size: Math.max(1, Number(e.target.value) || DEFAULT_TARGET_SET_SIZE)
                        })
                      }
                      className="w-full bg-zinc-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-black text-emerald-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Booster Pack Description (Shown in Store &amp; Hype Haven)
                  </label>
                  <input
                    type="text"
                    value={packForm.description}
                    onChange={e => setPackForm({ ...packForm, description: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              {/* STEP 2: 1-CLICK CARD PAIR / FAMILY VAULT PICKER */}
              <div className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] block">
                      Step 2 — Select Card Pairs &amp; Chases from Vault
                    </span>
                    <span className="text-[9.5px] font-bold text-zinc-400">
                      Click any character tile to toggle their{' '}
                      <strong className="text-white">Common + Rare pair</strong> together, or click{' '}
                      <strong className="text-sky-300">[C]</strong>{' '}
                      <strong className="text-purple-300">[R]</strong>{' '}
                      <strong className="text-yellow-300">[U]</strong> individually.
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-black border ${
                      orderedSelectedPackCards.length === activeTargetSlots
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-black text-[#fe9a00] border-[#fe9a00]/50'
                    }`}
                  >
                    Filled: {orderedSelectedPackCards.length} / {activeTargetSlots} Slots ({openTargetSlots}{' '}
                    Open • {selectedCountsByRarity.common}C • {selectedCountsByRarity.rare}R •{' '}
                    {selectedCountsByRarity.ultra_rare}U)
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-black p-1 rounded-lg border border-zinc-800">
                    {(
                      [
                        { id: 'all', label: `All Characters (${vaultCharacterFamilies.length})` },
                        { id: 'unassigned', label: 'Unassigned' },
                        { id: 'selected', label: 'In Pack' }
                      ] as const
                    ).map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPoolFilterMode(f.id)}
                        className={`px-2.5 py-1 rounded text-[8.5px] font-black uppercase cursor-pointer ${
                          poolFilterMode === f.id
                            ? 'bg-[#fe9a00] text-black'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const allLiveIds = vaultCharacterFamilies.flatMap(f => f.allIds);
                        setPackForm(prev => ({ ...prev, card_pool_ids: allLiveIds }));
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer"
                    >
                      + Add All Vault
                    </button>
                    {orderedSelectedPackCards.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPackForm(prev => ({ ...prev, card_pool_ids: [] }));
                          if (setIsDirty) setIsDirty(true);
                        }}
                        className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-red-950 border border-zinc-800 text-[8.5px] font-black uppercase text-zinc-400 hover:text-red-300 cursor-pointer"
                      >
                        Clear Selection
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={poolSearchQuery}
                    onChange={e => setPoolSearchQuery(e.target.value)}
                    placeholder="Filter characters or series..."
                    className="w-full bg-black border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-[11px] font-bold text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {filteredCharacterFamilies.map(fam => {
                    const pairFullyPicked =
                      fam.pairIds.length > 0 &&
                      fam.pairIds.every(id => packForm.card_pool_ids.includes(id));
                    const anyPicked = fam.allIds.some(id => packForm.card_pool_ids.includes(id));
                    const hasCommonAndRarePair =
                      Boolean(fam.variantsByRarity.common) && Boolean(fam.variantsByRarity.rare);

                    return (
                      <div
                        key={fam.familyKey}
                        onClick={() => handleToggleCharacterFamilyInPack(fam, 'pair')}
                        className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          pairFullyPicked
                            ? 'bg-[#fe9a00]/15 border-[#fe9a00]'
                            : anyPicked
                            ? 'bg-amber-950/25 border-amber-500/60'
                            : 'bg-black border-zinc-800 hover:border-zinc-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <img
                            src={fam.previewImg}
                            alt=""
                            className="w-8 h-11 rounded object-cover bg-zinc-900 border border-zinc-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="block text-[10.5px] font-black text-white truncate">
                              {fam.characterName}
                            </span>
                            <span className="block text-[8px] font-bold uppercase text-zinc-400 truncate">
                              {hasCommonAndRarePair
                                ? 'Common + Rare Pair'
                                : fam.variantsByRarity.ultra_rare && fam.allVariants.length === 1
                                ? 'Ultra Rare Chase'
                                : `${fam.allVariants.length} Variant(s)`}
                            </span>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          {fam.allVariants.map(v => {
                            const vid = String(v.id);
                            const vr = normalizeRarity(v.rarity);
                            const isPicked = packForm.card_pool_ids.includes(vid);
                            const shortTag = vr === 'ultra_rare' ? 'U' : vr === 'rare' ? 'R' : 'C';
                            const activePillClass =
                              vr === 'ultra_rare'
                                ? 'bg-yellow-300 text-black border-yellow-200'
                                : vr === 'rare'
                                ? 'bg-purple-500 text-white border-purple-300'
                                : 'bg-sky-400 text-black border-sky-200';

                            return (
                              <button
                                key={vid}
                                type="button"
                                title={`Toggle ${fam.characterName} (${vr
                                  .replace('_', ' ')
                                  .toUpperCase()})`}
                                onClick={() => handleToggleSingleCardInPack(vid)}
                                className={`w-6 h-6 rounded-md border text-[9px] font-mono font-black flex items-center justify-center cursor-pointer transition-all ${
                                  isPicked
                                    ? activePillClass
                                    : 'bg-zinc-900 text-zinc-500 border-zinc-700 hover:text-white'
                                }`}
                              >
                                {shortTag}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 3: INDIVIDUAL SEQUENTIAL CARD NUMBER ORDER (#001 -> #0NN) + AUTO-ORDER */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                      <ListOrdered className="w-4 h-4" /> Step 3 — Card Number Checklist Order (#001 → #
                      {padCardNumber(activeTargetSlots)})
                    </span>
                    <span className="text-[9.5px] font-bold text-zinc-400">
                      Individual Sequential Numbers — automatically stamped onto cards &amp; Hype Haven Binder on save.
                    </span>
                  </div>

                  {orderedSelectedPackCards.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAutoAssignCardNumberOrder('pairs_then_ultras')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[8.5px] font-black uppercase flex items-center gap-1 cursor-pointer"
                      >
                        <Wand2 className="w-3 h-3" /> Auto-Order: Pairs A–Z → Ultras Last
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutoAssignCardNumberOrder('by_rarity')}
                        className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[8.5px] font-black uppercase cursor-pointer"
                      >
                        C → R → U
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutoAssignCardNumberOrder('alphabetical')}
                        className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[8.5px] font-black uppercase cursor-pointer"
                      >
                        A–Z
                      </button>
                    </div>
                  )}
                </div>

                {orderedSelectedPackCards.length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-zinc-800 rounded-xl text-[11px] font-bold text-zinc-500">
                    No cards assigned yet ({activeTargetSlots} open slots reserved) — click character pairs in Step 2 above to build your numbered checklist.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                    {orderedSelectedPackCards.map((c, idx) => {
                      const normR = normalizeRarity(c.rarity);
                      const seqStr = padCardNumber(idx + 1);
                      return (
                        <div
                          key={c.id}
                          className="bg-black border border-zinc-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[9px] font-mono font-black text-zinc-500">#</span>
                              <input
                                type="number"
                                min={1}
                                max={orderedSelectedPackCards.length}
                                value={idx + 1}
                                onChange={e =>
                                  handleJumpChecklistSlotToNumber(idx, Number(e.target.value))
                                }
                                title="Type slot number to jump directly"
                                className="w-11 bg-zinc-900 border border-zinc-700 rounded px-1 py-0.5 text-center text-[10px] font-mono font-black text-[#fe9a00]"
                              />
                            </div>

                            <img
                              src={c.popout_layer_url || c.front_image_url}
                              alt=""
                              className="w-6 h-8 rounded object-cover bg-zinc-900 shrink-0"
                            />

                            <span className="text-xs font-black text-white truncate">
                              NO.{seqStr} — {c.name}
                            </span>

                            <span
                              className={`px-1.5 py-0.5 rounded text-[7.5px] font-black uppercase shrink-0 ${
                                normR === 'ultra_rare'
                                  ? 'bg-yellow-300/20 text-yellow-300 border border-yellow-300/40'
                                  : normR === 'rare'
                                  ? 'bg-purple-500/20 text-purple-300 border border-purple-400/40'
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                              }`}
                            >
                              {normR.replace('_', ' ')}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveChecklistSlot(idx, -1)}
                              className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderedSelectedPackCards.length - 1}
                              onClick={() => handleMoveChecklistSlot(idx, 1)}
                              className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSingleCardInPack(String(c.id))}
                              className="p-1 rounded bg-zinc-900 hover:bg-red-950 text-zinc-500 hover:text-red-400 cursor-pointer"
                              title="Remove from Pack (stays in Vault)"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {openTargetSlots > 0 && (
                      <div className="bg-black/50 border border-dashed border-zinc-800 rounded-xl px-3 py-2 text-[10px] font-mono font-bold text-zinc-500">
                        NO.{padCardNumber(orderedSelectedPackCards.length + 1)} – NO.
                        {padCardNumber(activeTargetSlots)} • {openTargetSlots} open slots reserved for future additions
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* STEP 4: ODDS, LAUNCH RATE-UP WINDOW, PITY, 0/+1/+2 DUPE HYPES & RULES PREVIEW */}
              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> Step 4 — Drop Odds, Launch Rate-Up &amp; 1-Action Dupe Economy
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const isCurrentlyUltraGuaranteed =
                          Number(packForm.slot4_ultra_odds) >= 100 &&
                          !packForm.pinned_slot4_card_id;
                        if (isCurrentlyUltraGuaranteed) {
                          setPackForm(prev => ({
                            ...prev,
                            slot4_ultra_odds: 15,
                            counts_toward_pity: true
                          }));
                        } else {
                          setPackForm(prev => ({
                            ...prev,
                            slot4_ultra_odds: 100,
                            pinned_slot4_card_id: '',
                            counts_toward_pity: false
                          }));
                          resolveDesignatedSingleCardWrappers().then(w => {
                            if (w.ultraRareWrapperUrl) {
                              setWrapperCleanUrl(w.ultraRareWrapperUrl);
                            }
                          });
                        }
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className={`px-3 py-1 rounded-lg border text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                        Number(packForm.slot4_ultra_odds) >= 100 && !packForm.pinned_slot4_card_id
                          ? 'bg-yellow-300 text-black border-white shadow-[0_0_14px_rgba(250,204,21,0.45)]'
                          : 'bg-black hover:bg-yellow-300 text-yellow-300 hover:text-black border-yellow-400/60'
                      }`}
                    >
                      <Flame className="w-3 h-3 fill-current" />
                      <span>
                        {Number(packForm.slot4_ultra_odds) >= 100 && !packForm.pinned_slot4_card_id
                          ? `✓ Final Card = Random Ultra Rare (Click to Revert)`
                          : `⚡ Set Final Card = Random Ultra Rare + PREM Wrapper`}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-purple-300 mb-1">
                      {packForm.cards_per_pack >= 3
                        ? `Slot ${packForm.cards_per_pack - 1} Rare % (${
                            100 - packForm.slot3_rare_odds
                          }% Common)`
                        : 'Flex Slot Rare % (Requires 3+ Cards)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={packForm.cards_per_pack < 3}
                      value={packForm.slot3_rare_odds}
                      onChange={e =>
                        setPackForm({ ...packForm, slot3_rare_odds: Number(e.target.value) })
                      }
                      className="w-full bg-black border border-purple-500/40 rounded-lg px-3 py-1.5 text-xs font-black text-purple-200 disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                      Slot {Math.max(1, packForm.cards_per_pack)} Ultra % (
                      {100 - packForm.slot4_ultra_odds}% Rare)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={Boolean(packForm.pinned_slot4_card_id)}
                      value={packForm.slot4_ultra_odds}
                      onChange={e =>
                        setPackForm({ ...packForm, slot4_ultra_odds: Number(e.target.value) })
                      }
                      className="w-full bg-black border border-yellow-400/50 rounded-lg px-3 py-1.5 text-xs font-black text-yellow-300 disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-amber-300 mb-1">
                      Ultra Hard Pity (Packs)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={50}
                      disabled={!packForm.counts_toward_pity}
                      value={packForm.pity_threshold}
                      onChange={e =>
                        setPackForm({ ...packForm, pity_threshold: Number(e.target.value) })
                      }
                      className="w-full bg-black border border-amber-400/50 rounded-lg px-3 py-1.5 text-xs font-black text-amber-300 disabled:opacity-40"
                    />
                  </div>
                </div>

                {/* ⚡ NEW SET LAUNCH RATE-UP WINDOW (AUTO-REVERTS TO STANDARD ODDS AFTER CUTOFF!) */}
                <div className="bg-emerald-950/25 border border-emerald-500/40 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[9.5px] font-black uppercase tracking-wider text-emerald-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packForm.launch_boost_enabled}
                        onChange={e =>
                          setPackForm(prev => ({
                            ...prev,
                            launch_boost_enabled: e.target.checked,
                            launch_boost_until_local:
                              e.target.checked && !prev.launch_boost_until_local
                                ? buildFutureLocalInput(7)
                                : prev.launch_boost_until_local
                          }))
                        }
                        className="accent-emerald-400 w-4 h-4 cursor-pointer"
                      />
                      <Zap className="w-3.5 h-3.5 text-emerald-300" />
                      <span>New Set Launch Rate-Up Window (Auto-Reverts After Cutoff)</span>
                    </label>

                    {packForm.launch_boost_enabled && (
                      <div className="flex items-center gap-1">
                        {[
                          { label: '+48h', days: 2 },
                          { label: '+7 Days', days: 7 },
                          { label: '+14 Days', days: 14 }
                        ].map(p => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() =>
                              setPackForm(prev => ({
                                ...prev,
                                launch_boost_until_local: buildFutureLocalInput(p.days)
                              }))
                            }
                            className="px-2 py-0.5 rounded bg-black hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 text-[8px] font-black uppercase cursor-pointer"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {packForm.launch_boost_enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      <div>
                        <label className="block text-[8px] font-black uppercase text-purple-200 mb-1">
                          Boosted Flex Rare %
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={packForm.launch_slot3_rare_odds}
                          onChange={e =>
                            setPackForm(prev => ({
                              ...prev,
                              launch_slot3_rare_odds: Number(e.target.value)
                            }))
                          }
                          className="w-full bg-black border border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-xs font-black text-emerald-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black uppercase text-yellow-200 mb-1">
                          Boosted Climax Ultra %
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={packForm.launch_slot4_ultra_odds}
                          onChange={e =>
                            setPackForm(prev => ({
                              ...prev,
                              launch_slot4_ultra_odds: Number(e.target.value)
                            }))
                          }
                          className="w-full bg-black border border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black uppercase text-emerald-300 mb-1">
                          Rate-Up Ends At
                        </label>
                        <input
                          type="datetime-local"
                          value={packForm.launch_boost_until_local}
                          onChange={e =>
                            setPackForm(prev => ({
                              ...prev,
                              launch_boost_until_local: e.target.value
                            }))
                          }
                          className="w-full bg-black border border-emerald-500/40 rounded-lg px-2 py-1.5 text-[10.5px] font-bold text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-black border border-amber-500/40 rounded-xl p-3 space-y-2">
                  <label className="block text-[9px] font-black uppercase text-yellow-300">
                    Optional Final Slot Pinned Card Override (For Special Bundle / Promo Packs)
                  </label>
                  <select
                    value={packForm.pinned_slot4_card_id}
                    onChange={e => {
                      const val = e.target.value;
                      setPackForm(prev => ({
                        ...prev,
                        pinned_slot4_card_id: val,
                        counts_toward_pity: val ? false : true
                      }));
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <option value="">
                      -- Standard Climax Roll ({100 - packForm.slot4_ultra_odds}% Rare /{' '}
                      {packForm.slot4_ultra_odds}% Ultra Rare) --
                    </option>
                    {cards
                      .filter(c => !c.is_secret_preview)
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          Lock Final Slot → {c.name} ({normalizeRarity(c.rarity).toUpperCase()})
                        </option>
                      ))}
                  </select>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-[9px] font-black uppercase text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packForm.counts_toward_pity}
                        onChange={e =>
                          setPackForm({ ...packForm, counts_toward_pity: e.target.checked })
                        }
                        className="accent-[#fe9a00]"
                      />
                      <span>Enable {packForm.pity_threshold}-Pack Ultra Pity Counter</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[9px] font-black uppercase text-amber-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packForm.featured_rate_up_enabled}
                        onChange={e =>
                          setPackForm({
                            ...packForm,
                            featured_rate_up_enabled: e.target.checked
                          })
                        }
                        className="accent-[#fe9a00]"
                      />
                      <span>Enable 50% Featured Rate-Up on Ultra Hits</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                      Common Dupe Hypes (0 = Reroll)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={packForm.dupe_hypes_common}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          dupe_hypes_common: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-purple-300 mb-1">
                      Rare Dupe Hypes (+1)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={packForm.dupe_hypes_rare}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          dupe_hypes_rare: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-purple-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                      Ultra Dupe Hypes (+2)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={packForm.dupe_hypes_ultra}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          dupe_hypes_ultra: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300"
                    />
                  </div>
                </div>

                <div className="bg-black/90 border border-zinc-800 rounded-xl p-3 space-y-2">
                  <span className="text-[8.5px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1">
                    <Info className="w-3 h-3" /> Live Public Rules &amp; Odds Disclaimer Preview (Auto-Synced to Store &amp; Opener)
                  </span>
                  <div className="space-y-1 text-[10px] font-bold">
                    {liveRulesDisclaimerSlots.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="flex items-center justify-between border-b border-zinc-900 pb-0.5"
                      >
                        <span className={row.toneClass}>{row.slotLabel}</span>
                        <span className="text-white font-mono">{row.oddsLabel}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[9.5px] font-bold text-zinc-400 leading-snug">
                    • {activeTargetSlots} Total Set Slots ({orderedSelectedPackCards.length} Filled,{' '}
                    {openTargetSlots} Open) • {packForm.cards_per_pack} Distinct Cards/Pack •{' '}
                    {packForm.counts_toward_pity && !pinnedCardForPreview
                      ? `${packForm.pity_threshold}-Pack Ultra Pity Active`
                      : 'Promo/Pinned Pack (No Pity Increment)'}{' '}
                    {isDraftLaunchBoostActive ? '• ⚡ Launch Rate-Up Active ' : ''}
                    {packForm.featured_rate_up_enabled ? '• 50% Featured Ultra Rate-Up ' : ''}• 1
                    Wildcard Dupe Action/Pack: Common 1x Reroll ({packForm.dupe_hypes_common} Hypes) /
                    Rare +{packForm.dupe_hypes_rare} / Ultra +{packForm.dupe_hypes_ultra} Hypes.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-lg"
              >
                {saving
                  ? 'Saving Pack & Stamping Card Numbers...'
                  : editingPackId
                  ? `Update Booster Pack (${orderedSelectedPackCards.length}/${activeTargetSlots} Slots Filled)`
                  : `+ Save Booster Pack (${orderedSelectedPackCards.length}/${activeTargetSlots} Slots Filled)`}
              </button>
            </div>

            {/* WRAPPER PREVIEW + REUSABLE FOIL WRAPPER LIBRARY */}
            <div className="lg:col-span-5 flex flex-col items-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
              <div className="w-full flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Crop className="w-3.5 h-3.5" /> Foil Wrapper Artwork &amp; Library
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setWrapperCrop({ x: 50, y: 50, zoom: 100, sheen: true, ripY: 15 })
                  }
                  className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer"
                >
                  Reset Framing
                </button>
              </div>

              <div className="w-48 py-1">
                <FoilPackWrapperVisual
                  wrapperUrl={composedWrapperUrl}
                  title={packForm.title}
                  showTearGuide={true}
                  interactivePan={true}
                  onRipYChange={nextRipY => setWrapperCrop(prev => ({ ...prev, ripY: nextRipY }))}
                  onPanMove={(dx, dy) =>
                    setWrapperCrop(prev => ({
                      ...prev,
                      x: Math.max(0, Math.min(100, prev.x + dx)),
                      y: Math.max(0, Math.min(100, prev.y + dy))
                    }))
                  }
                />
              </div>

              <div className="w-full bg-black border border-zinc-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[8.5px] font-black uppercase text-zinc-400">
                    Wrapper Zoom ({Math.round(wrapperCrop.zoom)}%)
                  </span>
                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wrapperCrop.sheen}
                      onChange={e =>
                        setWrapperCrop(prev => ({ ...prev, sheen: e.target.checked }))
                      }
                      className="accent-[#fe9a00]"
                    />
                    <span>Foil Sheen</span>
                  </label>
                </div>
                <input
                  type="range"
                  min={100}
                  max={240}
                  value={wrapperCrop.zoom}
                  onChange={e =>
                    setWrapperCrop(prev => ({ ...prev, zoom: Number(e.target.value) }))
                  }
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              <div className="w-full space-y-2">
                <GraphicAssetLibraryPicker
                  defaultCategory="foil_wrapper"
                  buttonLabel="Choose from Foil Wrapper Library"
                  currentUrl={wrapperCleanUrl}
                  onSelect={url => {
                    setWrapperCleanUrl(url);
                    setWrapperCrop(prev => ({ ...prev, x: 50, y: 50, zoom: 100 }));
                    if (setIsDirty) setIsDirty(true);
                  }}
                />
                <Dropzone
                  label="+ Upload New Foil Wrapper (Auto-Saves to Library)"
                  height="p-2.5"
                  folderPath="foil-wrappers"
                  onUploadComplete={(url: string) => {
                    setWrapperCleanUrl(url);
                    setWrapperCrop(prev => ({ ...prev, x: 50, y: 50, zoom: 100 }));
                    saveGraphicAssetRecord({
                      title: `${packForm.title || 'Booster Pack'} Wrapper`,
                      category: 'foil_wrapper',
                      image_url: url
                    }).catch(() => {});
                    if (setIsDirty) setIsDirty(true);
                  }}
                />
                <button
                  type="button"
                  disabled={savingWrapper}
                  onClick={handleSaveWrapperOnly}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/60 font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40"
                >
                  {savingWrapper ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{editingPackId ? 'Save Wrapper Changes' : 'Save Wrapper Draft'}</span>
                </button>
              </div>

              <p className="text-[9.5px] font-bold text-zinc-500 text-center leading-relaxed">
                Storefront pricing &amp; live shelf visibility for saved packs are managed in{' '}
                <strong className="text-amber-300">
                  Marketing &amp; Economy → In-App Store Manager
                </strong>
                .
              </p>
            </div>
          </form>

          {/* SAVED PACKS LIST */}
          <div className="space-y-3">
            {packs.map(pk => {
              const poolInfo = resolvePackPool(pk);
              const totalSlots = resolvePackTargetSize(pk, poolInfo.effectiveCards.length);
              const openSlots = Math.max(0, totalSlots - poolInfo.effectiveCards.length);
              const pinnedCard = pk.pinned_slot4_card_id
                ? cards.find(c => String(c.id) === String(pk.pinned_slot4_card_id))
                : null;
              const pkBoostLive =
                Boolean(pk.launch_boost_enabled) &&
                (!pk.launch_boost_until || new Date(pk.launch_boost_until).getTime() > Date.now());

              return (
                <div
                  key={pk.id}
                  className="bg-black border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 shrink-0">
                      <FoilPackWrapperVisual
                        wrapperUrl={pk.wrapper_image_url || DEFAULT_WRAPPER_URL}
                        title={pk.title}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-black uppercase text-white">{pk.title}</h4>
                        <span className="px-2 py-0.5 rounded text-[8.5px] font-black uppercase bg-zinc-900 text-amber-300 border border-amber-500/30">
                          {pk.in_store
                            ? `Live in Store ($${Number(pk.price_dollars ?? 2.99).toFixed(2)})`
                            : 'Vault Draft (Price in Store Manager)'}
                        </span>
                        {pkBoostLive && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[8px] font-black uppercase inline-flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5" /> Launch Rate-Up Live
                          </span>
                        )}
                        {pinnedCard && (
                          <span className="px-2 py-0.5 rounded bg-yellow-400/20 border border-yellow-300/50 text-yellow-200 text-[8px] font-black uppercase">
                            Final Slot Pin: {pinnedCard.name}
                          </span>
                        )}
                      </div>

                      <p className="text-[10px] font-bold text-zinc-400">
                        {pk.cards_per_pack || 4} Cards/Pack • Set Slots:{' '}
                        <strong className="text-white">
                          {poolInfo.effectiveCards.length}/{totalSlots}
                        </strong>{' '}
                        ({openSlots} open •{' '}
                        <span className="text-sky-300">{poolInfo.counts.common}C</span> /{' '}
                        <span className="text-purple-300">{poolInfo.counts.rare}R</span> /{' '}
                        <span className="text-yellow-300">{poolInfo.counts.ultra_rare}U</span>) •{' '}
                        {pk.counts_toward_pity === false
                          ? 'No Pity Increment'
                          : `${pk.pity_threshold || 10}-Pack Pity`}{' '}
                        • Dupes: {pk.dupe_hypes_common ?? 0}/+{pk.dupe_hypes_rare ?? 1}/+
                        {pk.dupe_hypes_ultra ?? 2}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGiftPackTarget(pk)}
                      className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/50 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" /> Gift Pack
                    </button>

                    <button
                      type="button"
                      title="Attach to Bundle or Assign to Contest Rank"
                      onClick={() =>
                        setDeployTarget({
                          id: pk.id,
                          type: 'booster_pack',
                          title: pk.title,
                          subtitle: `${pk.cards_per_pack || 4} Cards/Pack • ${poolInfo.effectiveCards.length}/${totalSlots} Set Slots`,
                          imageUrl:
                            parseWrapperUrlCrop(pk.wrapper_image_url).cleanUrl ||
                            DEFAULT_WRAPPER_URL,
                          inStore: Boolean(pk.in_store),
                          priceDollars: Number(pk.price_dollars ?? 2.99)
                        })
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-amber-500/40 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Rocket className="w-3.5 h-3.5" /> Bundles &amp; Contests
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSimulatePackRip(pk)}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Test Rip
                    </button>

                    <button
                      type="button"
                      onClick={() => handleLoadPackForEdit(pk)}
                      className="p-2 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                      title="Edit Pack, Card Pairs & Checklist Order"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => requestDeletePackChallenge(pk)}
                      className="p-2 text-zinc-500 hover:text-red-400 cursor-pointer"
                      title="Protected Delete (Requires Confirmation Challenge)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};