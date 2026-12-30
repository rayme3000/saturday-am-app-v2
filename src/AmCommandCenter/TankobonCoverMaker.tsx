import { ISSUE_PRESETS, getPresetCoverUrl } from '../data/issuePresets';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BookOpen,
  Sparkles,
  RotateCcw,
  Trash2,
  Edit3,
  Check,
  Lock,
  Layers,
  Plus,
  Minus,
  Move,
  Rocket,
  Zap,
  Upload,
  FolderOpen,
  X,
  CheckSquare,
  Square,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import {
  uploadOptimizedAsset,
  extractDroppedFilesRecursive
} from '../Components/UploadTools';
import {
  CollectablesDeployModal,
  type VaultDeployTarget
} from './CollectablesDeployModal';
import {
  Tankobon3DBook,
  StructuredMockupSpineFace,
  DEFAULT_BOOK_CONFIG,
  SATURDAY_AM_SPINE_LOGO_URL,
  SATURDAY_PM_SPINE_LOGO_URL,
  type BookFormatType,
  type SpineBrandType,
  type SheenStyleType,
  type CollectableBookConfig,
  type CollectableBookItem
} from '../Components/Tankobon3DBook';

const DEFAULT_DEMO_COVER =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const MAX_SPINE_THICKNESS = 60;

interface SetVolumeSlotDraft {
  existingId: string | null;
  title: string;
  issueNumberBig: string;
  footerTopLine: string;
  footerDateLine: string;
  frontCoverUrl: string;
}

interface BulkCoverQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  originalName: string;
  title: string;
  issueNumberBig: string;
  footerTopLine: 'ISSUE' | 'VOL';
  footerDateLine: string;
  spineBrand: SpineBrandType;
  bookFormat: BookFormatType;
  status: 'queued' | 'uploading' | 'done' | 'error';
  errorMsg?: string;
}

const MONTH_ABBRS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC'
];

const getDefaultDateLine = (): string => {
  const now = new Date();
  return `${MONTH_ABBRS[now.getMonth()]} ${String(now.getFullYear()).slice(-2)}`;
};

const parseCoverFilename = (
  filename: string,
  index: number
): Omit<BulkCoverQueueItem, 'id' | 'file' | 'previewUrl' | 'status' | 'errorMsg'> => {
  const rawBase = filename.replace(/\.[^/.]+$/, '');
  const normalized = rawBase.replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim();
  const lower = normalized.toLowerCase();

  // Brand detection: Sat PM vs Sat AM
  const isPm = /\b(sat\s*pm|saturday\s*pm|satpm|pm)\b/i.test(lower);
  const spineBrand: SpineBrandType = isPm ? 'pm' : 'am';

  // Footer label detection: VOL vs ISSUE
  const hasVolToken =
    /\b(vol|volume|tankobon|tanko|deluxe)\b/i.test(lower) || /\bv\d{1,4}\b/i.test(lower);
  const hasIssueToken =
    /\b(issue|iss|mag|magazine|sat\s*am|saturday\s*am|sat\s*pm|saturday\s*pm|satam|satpm)\b/i.test(
      lower
    );
  const footerTopLine: 'ISSUE' | 'VOL' = hasIssueToken && !hasVolToken ? 'ISSUE' : 'VOL';

  // Book Format detection
  let bookFormat: BookFormatType = 'tankobon';
  if (/\bdeluxe\b/i.test(lower)) {
    bookFormat = 'deluxe';
  } else if (/\b(mag|magazine|issue|iss)\b/i.test(lower) || (hasIssueToken && !hasVolToken)) {
    bookFormat = 'magazine';
  }

  // Date Line detection (e.g. "FEB 26", "Jan 2026", "Mar2026", "Feb26")
  let footerDateLine = getDefaultDateLine();
  const dateRegex =
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*(20\d{2}|\d{2})\b/i;
  const dateMatch = normalized.match(dateRegex);
  if (dateMatch) {
    const mon = dateMatch[1].slice(0, 3).toUpperCase();
    const yrRaw = dateMatch[2];
    const yr2 = yrRaw.length === 4 ? yrRaw.slice(-2) : yrRaw;
    footerDateLine = `${mon} ${yr2}`;
  }

  // Remove matched date text before extracting issue/vol number
  const withoutDate = dateMatch
    ? normalized.replace(dateMatch[0], ' ').replace(/\s+/g, ' ').trim()
    : normalized;

  // Issue / Volume number detection
  let issueNumberBig = '';
  const explicitNumMatch =
    withoutDate.match(/\b(?:vol(?:ume)?|issue|iss|no|ch|v|#)\s*(\d{1,4})\b/i) ||
    withoutDate.match(/#\s*(\d{1,4})\b/) ||
    withoutDate.match(/\bv(\d{1,4})\b/i);
  if (explicitNumMatch) {
    issueNumberBig = explicitNumMatch[1];
  } else {
    const allNums = withoutDate.match(/\b\d{1,4}\b/g);
    if (allNums && allNums.length > 0) {
      const nonYear = allNums.find(n => !/^20\d{2}$/.test(n));
      issueNumberBig = nonYear || allNums[allNums.length - 1];
    }
  }
  if (!issueNumberBig) {
    issueNumberBig = String(index + 1).padStart(2, '0');
  } else if (issueNumberBig.length === 1) {
    issueNumberBig = `0${issueNumberBig}`;
  }
  issueNumberBig = issueNumberBig.slice(0, 4).toUpperCase();

  // Clean title
  const cleanedTitle = withoutDate
    .replace(/\b(747x1024|1424x2000|cover|front|final|print|copy|hires|hi\s*res)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const title = cleanedTitle
    ? cleanedTitle
        .split(' ')
        .map(word => {
          if (/^(am|pm|ii|iii|iv|vi|vii|viii|ix|x|vol|vs)$/i.test(word)) {
            return word.toUpperCase();
          }
          if (/^\d+$/.test(word) || word.startsWith('#')) return word;
          return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(' ')
    : `Volume ${issueNumberBig}`;

  return {
    originalName: filename,
    title,
    issueNumberBig,
    footerTopLine,
    footerDateLine,
    spineBrand,
    bookFormat
  };
};

const makeBlankSetSlot = (index: number, baseTitle = ''): SetVolumeSlotDraft => {
  const numStr = String(index + 1).padStart(2, '0');
  return {
    existingId: null,
    title: baseTitle ? `${baseTitle} #${numStr}` : `Volume ${numStr}`,
    issueNumberBig: numStr,
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 26',
    frontCoverUrl: ''
  };
};

export const TankobonCoverMaker: React.FC<{
  Dropzone: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) => {
  const { seriesList = [] } = useSeriesData();
  const [books, setBooks] = useState<CollectableBookItem[]>([]);
  const [saving, setSaving] = useState(false);

  // Workflow Mode: Single Individual Spine vs. Multi-Volume Shared Mural Set!
  const [builderMode, setBuilderMode] = useState<'single' | 'mural_set'>('single');

  const [cameraAngle, setCameraAngle] = useState<
    'interactive' | 'hero' | 'front' | 'spine' | 'pages'
  >('hero');

  // Shared Core Metadata
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [bookFormat, setBookFormat] = useState<BookFormatType>('tankobon');
  const [spineBrand, setSpineBrand] = useState<SpineBrandType>('am');
  const [seriesSlug, setSeriesSlug] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [isFreeStarter, setIsFreeStarter] = useState(false);
  const [priceDollars, setPriceDollars] = useState('4.99');

  // Dedicated Collector Showcase Lore & Preview Pages State
  const [issueHeadline, setIssueHeadline] = useState('');
  const [issueSubhead, setIssueSubhead] = useState('');
  const [issueLore, setIssueLore] = useState('');
  const [previewPages, setPreviewPages] = useState<string[]>([]);

  // Single Volume State (Tankōbon defaults to max width 60px)
  const [frontCoverUrl, setFrontCoverUrl] = useState('');
  const [fullCustomSpineUrl, setFullCustomSpineUrl] = useState('');
  const [bookConfig, setBookConfig] = useState<CollectableBookConfig>({
    ...DEFAULT_BOOK_CONFIG,
    thickness_px: MAX_SPINE_THICKNESS,
    sheen_style: 'soft_gloss',
    sheen_intensity: 35
  });

  // Multi-Volume Shared Mural Set State
  const [activeSetGroupId, setActiveSetGroupId] = useState<string>('');
  const [setName, setSetName] = useState<string>('Saturday AM Collector Set');
  const [sharedMuralUrl, setSharedMuralUrl] = useState<string>('');
  const [sharedArtPos, setSharedArtPos] = useState({ x: 50, y: 38, zoom: 100 });
  const [setSlots, setSetSlots] = useState<SetVolumeSlotDraft[]>(() => [
    makeBlankSetSlot(0),
    makeBlankSetSlot(1),
    makeBlankSetSlot(2),
    makeBlankSetSlot(3),
    makeBlankSetSlot(4)
  ]);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);

  // Drag-to-Position Handlers for Individual Spine Art & Multi-Spine Mural Canvas
  const muralBoxRef = useRef<HTMLDivElement | null>(null);
  const muralDragRef = useRef<{ startX: number; startY: number } | null>(null);
  const singleSpineBoxRef = useRef<HTMLDivElement | null>(null);
  const singleDragRef = useRef<{ startX: number; startY: number } | null>(null);

  // Deploy Modal State
  const [deployTarget, setDeployTarget] = useState<VaultDeployTarget | null>(null);

  // Multi-Select Vault Grouping State
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);

  // Bulk 747x1024 Front Cover Importer State
  const [showBulkImporter, setShowBulkImporter] = useState(false);
  const [bulkQueue, setBulkQueue] = useState<BulkCoverQueueItem[]>([]);
  const [bulkDragging, setBulkDragging] = useState(false);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkProgressText, setBulkProgressText] = useState('');
  const [bulkSummaryBanner, setBulkSummaryBanner] = useState<{
    type: 'success' | 'warn';
    text: string;
  } | null>(null);
  const bulkInputRef = useRef<HTMLInputElement | null>(null);
  const bulkFolderInputRef = useRef<HTMLInputElement | null>(null);
  const bulkQueueRef = useRef<BulkCoverQueueItem[]>([]);
  useEffect(() => {
    bulkQueueRef.current = bulkQueue;
  }, [bulkQueue]);
  useEffect(() => {
    return () => {
      bulkQueueRef.current.forEach(item => {
        try {
          URL.revokeObjectURL(item.previewUrl);
        } catch {}
      });
    };
  }, []);

  const fetchBooks = useCallback(async () => {
    const { data } = await supabase
      .from('collectable_books')
      .select('*')
      .order('created_at', { ascending: true });
    if (data) {
      setBooks(data);
      const validIds = new Set(data.map((d: any) => String(d.id)));
      setSelectedBookIds(prev => prev.filter(id => validIds.has(String(id))));
    }
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleSelectSeries = (slug: string) => {
    setSeriesSlug(slug);
    const matched = seriesList.find((s: any) => s.slug === slug);
    if (matched) {
      if (!title.trim()) setTitle(matched.title || '');
      if (!creatorName.trim()) setCreatorName(matched.creator_name || '');
      if (!frontCoverUrl && matched.cover_url) setFrontCoverUrl(matched.cover_url);
      if (builderMode === 'mural_set' && setName === 'Saturday AM Collector Set') {
        setSetName(`${matched.title} Spine Mural Set`);
      }
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleApplyIssuePreset = (presetId: string) => {
    const preset = ISSUE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    setTitle(preset.title);
    setSpineBrand(preset.spineBrand);
    setBookFormat(preset.bookFormat);
    setIssueHeadline(preset.issueHeadline);
    setIssueSubhead(preset.issueSubhead);
    setIssueLore(preset.issueLore);
    setBookConfig(prev => ({
      ...prev,
      spine_brand: preset.spineBrand,
      thickness_px:
        preset.bookFormat === 'tankobon'
          ? MAX_SPINE_THICKNESS
          : preset.bookFormat === 'deluxe'
          ? 54
          : 28,
      issue_number_big: preset.issueNumberBig,
      footer_top_line: preset.footerTopLine,
      footer_date_line: preset.footerDateLine
    }));
    const coverUrl = getPresetCoverUrl(preset);
    if (coverUrl) setFrontCoverUrl(coverUrl);
    if (setIsDirty) setIsDirty(true);
  };

  const handleApplyIssuePresetToActiveSpine = (presetId: string) => {
    const preset = ISSUE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    const coverUrl = getPresetCoverUrl(preset);

    updateSetSlot(activeSlotIdx, {
      title: preset.title,
      issueNumberBig: preset.issueNumberBig,
      footerTopLine: preset.footerTopLine,
      footerDateLine: preset.footerDateLine,
      ...(coverUrl ? { frontCoverUrl: coverUrl } : {})
    });
    if (coverUrl) setFrontCoverUrl(coverUrl);
    if (setIsDirty) setIsDirty(true);
  };

  const handleFormatChange = (nextFmt: BookFormatType) => {
    setBookFormat(nextFmt);
    setBookConfig(prev => ({
      ...prev,
      thickness_px:
        nextFmt === 'tankobon' ? MAX_SPINE_THICKNESS : nextFmt === 'deluxe' ? 54 : 28,
      footer_top_line: nextFmt === 'magazine' ? 'ISSUE' : prev.footer_top_line || 'VOL',
      obi_enabled: nextFmt === 'magazine' ? false : prev.obi_enabled
    }));
    if (setIsDirty) setIsDirty(true);
  };

  const handleBrandChange = (nextBrand: SpineBrandType) => {
    setSpineBrand(nextBrand);
    setBookConfig(prev => ({
      ...prev,
      spine_brand: nextBrand
    }));
    if (setIsDirty) setIsDirty(true);
  };

  const handleChangeSetCount = (delta: number) => {
    setSetSlots(prev => {
      const nextLen = Math.max(2, Math.min(12, prev.length + delta));
      if (nextLen === prev.length) return prev;
      if (nextLen < prev.length) {
        if (activeSlotIdx >= nextLen) setActiveSlotIdx(nextLen - 1);
        return prev.slice(0, nextLen);
      }
      const added = [...prev];
      while (added.length < nextLen) {
        added.push(makeBlankSetSlot(added.length, title || setName));
      }
      return added;
    });
    if (setIsDirty) setIsDirty(true);
  };

  const updateSetSlot = (idx: number, patch: Partial<SetVolumeSlotDraft>) => {
    setSetSlots(prev => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
    if (setIsDirty) setIsDirty(true);
  };

  const resetBuilder = () => {
    setEditingId(null);
    setActiveSetGroupId('');
    setTitle('');
    setBookFormat('tankobon');
    setSpineBrand('am');
    setSeriesSlug('');
    setCreatorName('');
    setFrontCoverUrl('');
    setFullCustomSpineUrl('');
    setIsFreeStarter(false);
    setPriceDollars('4.99');
    setIssueHeadline('');
    setIssueSubhead('');
    setIssueLore('');
    setPreviewPages([]);
    setBookConfig({
      ...DEFAULT_BOOK_CONFIG,
      thickness_px: MAX_SPINE_THICKNESS,
      sheen_style: 'soft_gloss',
      sheen_intensity: 35
    });
    setSharedMuralUrl('');
    setSharedArtPos({ x: 50, y: 38, zoom: 100 });
    setSetSlots([
      makeBlankSetSlot(0),
      makeBlankSetSlot(1),
      makeBlankSetSlot(2),
      makeBlankSetSlot(3),
      makeBlankSetSlot(4)
    ]);
    setActiveSlotIdx(0);
    setCameraAngle('hero');
  };

  const loadBookOrSetForEdit = (b: CollectableBookItem) => {
    const cfg = { ...DEFAULT_BOOK_CONFIG, ...(b.book_config || {}) };
    const groupId = cfg.set_group_id;

    if (groupId && (cfg.set_total || 1) > 1) {
      const siblings = books
        .filter(x => x.book_config?.set_group_id === groupId)
        .sort(
          (a, z) =>
            Number(a.book_config?.set_index || 0) - Number(z.book_config?.set_index || 0)
        );

      if (siblings.length >= 2) {
        setBuilderMode('mural_set');
        setActiveSetGroupId(groupId);
        setEditingId(null);
        setSetName(cfg.set_name || `${b.title} Set`);
        setBookFormat((b.book_format as BookFormatType) || 'tankobon');
        setSpineBrand(cfg.spine_brand === 'pm' ? 'pm' : 'am');
        setSeriesSlug(b.series_slug || '');
        setCreatorName(b.creator_name || '');
        setIsFreeStarter(Boolean(b.is_free_starter));
        setPriceDollars(String(b.price_dollars ?? '4.99'));
        setIssueHeadline(b.issue_headline || '');
        setIssueSubhead(b.issue_subhead || '');
        setIssueLore(b.issue_lore || '');
        setPreviewPages(Array.isArray(b.preview_pages) ? b.preview_pages.slice(0, 4) : []);
        setSharedMuralUrl(cfg.shared_spine_art_url || '');
        setSharedArtPos({
          x: cfg.shared_art_x ?? 50,
          y: cfg.shared_art_y ?? 38,
          zoom: cfg.shared_art_zoom ?? 100
        });
        setBookConfig(cfg);
        setSetSlots(
          siblings.map((sib, idx) => ({
            existingId: sib.id,
            title: sib.title || `Volume ${idx + 1}`,
            issueNumberBig:
              sib.book_config?.issue_number_big ||
              (sib.volume_label || '').replace(/[^0-9A-Z]/gi, '') ||
              String(idx + 1).padStart(2, '0'),
            footerTopLine: sib.book_config?.footer_top_line ?? 'ISSUE',
            footerDateLine: sib.book_config?.footer_date_line ?? 'FEB 26',
            frontCoverUrl: sib.front_cover_url || ''
          }))
        );
        const clickedIdx = siblings.findIndex(s => s.id === b.id);
        setActiveSlotIdx(clickedIdx >= 0 ? clickedIdx : 0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    // Single Book Edit
    setBuilderMode('single');
    setEditingId(b.id);
    setActiveSetGroupId('');
    setTitle(b.title || '');
    setBookFormat((b.book_format as BookFormatType) || 'tankobon');
    setSpineBrand(cfg.spine_brand === 'pm' ? 'pm' : 'am');
    setSeriesSlug(b.series_slug || '');
    setCreatorName(b.creator_name || '');
    setFrontCoverUrl(b.front_cover_url || '');
    setFullCustomSpineUrl(b.spine_image_url || '');
    setIsFreeStarter(Boolean(b.is_free_starter));
    setPriceDollars(String(b.price_dollars ?? '4.99'));
    setIssueHeadline(b.issue_headline || '');
    setIssueSubhead(b.issue_subhead || '');
    setIssueLore(b.issue_lore || '');
    setPreviewPages(Array.isArray(b.preview_pages) ? b.preview_pages.slice(0, 4) : []);
    setBookConfig(cfg);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedSeries = seriesList.find((s: any) => s.slug === seriesSlug);

    if (builderMode === 'single') {
      if (!title.trim() || !frontCoverUrl) {
        return alert('Please enter a Book/Issue Title and upload a Front Cover (747×1024 px).');
      }

      setSaving(true);
      try {
        const bigNum = (bookConfig.issue_number_big || '01').trim();
        const topWord = (bookConfig.footer_top_line || 'ISSUE').trim();
        const payload = {
          title: title.trim(),
          volume_label: `${topWord} ${bigNum}`.trim(),
          book_format: bookFormat,
          series_slug: seriesSlug || null,
          series_title: matchedSeries?.title || title.trim(),
          creator_name: creatorName.trim() || matchedSeries?.creator_name || 'Saturday AM',
          front_cover_url: frontCoverUrl,
          spine_image_url:
            bookConfig.spine_layout_mode === 'full_custom_image'
              ? fullCustomSpineUrl || null
              : bookConfig.spine_art_url || null,
          back_cover_url: null,
          issue_headline: issueHeadline.trim() || null,
          issue_subhead: issueSubhead.trim() || null,
          issue_lore: issueLore.trim() || null,
          preview_pages: previewPages.filter(Boolean).slice(0, 4),
          book_config: {
            ...bookConfig,
            spine_brand: spineBrand,
            set_group_id: '',
            set_total: 1,
            set_index: 0
          },
          is_free_starter: Boolean(isFreeStarter),
          price_dollars: isFreeStarter ? 0 : Math.max(0, Number(priceDollars || 0)),
          is_active: true
        };

        if (editingId) {
          const { error } = await supabase
            .from('collectable_books')
            .update(payload)
            .eq('id', editingId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('collectable_books')
            .insert([{ ...payload, in_store: false }]);
          if (error) throw error;
        }

        resetBuilder();
        if (setIsDirty) setIsDirty(false);
        await fetchBooks();
        window.dispatchEvent(new Event('collectableBooksUpdated'));
        window.dispatchEvent(new Event('vaultUpdated'));
        alert('3D Collectable Volume saved to Vault!');
      } catch (err: any) {
        alert('Error saving 3D Volume: ' + err.message);
      } finally {
        setSaving(false);
      }
      return;
    }

    // MULTI-VOLUME SHARED MURAL SET SAVE
    if (!setName.trim()) {
      return alert('Please enter a Multi-Volume Set Name.');
    }
    const fallbackCover =
      setSlots.find(s => Boolean(s.frontCoverUrl))?.frontCoverUrl ||
      frontCoverUrl ||
      matchedSeries?.cover_url ||
      DEFAULT_DEMO_COVER;

    setSaving(true);
    try {
      const groupId =
        activeSetGroupId || `mural_set_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const totalCount = setSlots.length;

      const ops = setSlots.map(async (slot, idx) => {
        const cleanNum = (slot.issueNumberBig || String(idx + 1).padStart(2, '0')).trim();
        const cleanTop = (slot.footerTopLine || 'ISSUE').trim();
        const cleanTitle = slot.title.trim() || `${setName.trim()} #${cleanNum}`;

        const rowPayload = {
          title: cleanTitle,
          volume_label: `${cleanTop} ${cleanNum}`.trim(),
          book_format: bookFormat,
          series_slug: seriesSlug || null,
          series_title: matchedSeries?.title || setName.trim(),
          creator_name: creatorName.trim() || matchedSeries?.creator_name || 'Saturday AM',
          front_cover_url: slot.frontCoverUrl || fallbackCover,
          spine_image_url: sharedMuralUrl || null,
          back_cover_url: null,
          issue_headline: issueHeadline.trim() || null,
          issue_subhead: issueSubhead.trim() || null,
          issue_lore: issueLore.trim() || null,
          preview_pages: previewPages.filter(Boolean).slice(0, 4),
          book_config: {
            ...bookConfig,
            spine_layout_mode: 'mockup_structured',
            spine_brand: spineBrand,
            set_group_id: groupId,
            set_name: setName.trim(),
            set_index: idx,
            set_total: totalCount,
            shared_spine_art_url: sharedMuralUrl,
            shared_art_x: sharedArtPos.x,
            shared_art_y: sharedArtPos.y,
            shared_art_zoom: sharedArtPos.zoom,
            issue_number_big: cleanNum,
            footer_top_line: cleanTop,
            footer_date_line: (slot.footerDateLine || 'FEB 26').trim()
          },
          is_free_starter: Boolean(isFreeStarter),
          price_dollars: isFreeStarter ? 0 : Math.max(0, Number(priceDollars || 0)),
          is_active: true
        };

        if (slot.existingId) {
          const { error } = await supabase
            .from('collectable_books')
            .update(rowPayload)
            .eq('id', slot.existingId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('collectable_books')
            .insert([{ ...rowPayload, in_store: false }]);
          if (error) throw error;
        }
      });

      await Promise.all(ops);

      resetBuilder();
      if (setIsDirty) setIsDirty(false);
      await fetchBooks();
      window.dispatchEvent(new Event('collectableBooksUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      alert(
        `Saved all ${totalCount} volumes of "${setName.trim()}" with connected Shared Collection Spines!`
      );
    } catch (err: any) {
      alert('Error saving Multi-Volume Set: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkFilesAdded = (fileList: FileList | File[]) => {
    const imageFiles = Array.from(fileList).filter(
      f => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name)
    );
    if (imageFiles.length === 0) return;

    setBulkSummaryBanner(null);
    setShowBulkImporter(true);

    setBulkQueue(prev => {
      const startIndex = prev.length;
      const newItems: BulkCoverQueueItem[] = imageFiles.map((file, i) => {
        const parsed = parseCoverFilename(file.name, startIndex + i);
        return {
          id: `bulk_cover_${Date.now()}_${startIndex + i}_${Math.random().toString(36).slice(2, 6)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          ...parsed,
          status: 'queued'
        };
      });
      return [...prev, ...newItems];
    });
  };

  const updateBulkItem = (id: string, patch: Partial<BulkCoverQueueItem>) => {
    setBulkQueue(prev => prev.map(item => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeBulkItem = (id: string) => {
    setBulkQueue(prev => {
      const target = prev.find(i => i.id === id);
      if (target) {
        try {
          URL.revokeObjectURL(target.previewUrl);
        } catch {}
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const clearBulkQueue = (onlyDone = false) => {
    setBulkQueue(prev => {
      const toRemove = onlyDone ? prev.filter(i => i.status === 'done') : prev;
      toRemove.forEach(item => {
        try {
          URL.revokeObjectURL(item.previewUrl);
        } catch {}
      });
      return onlyDone ? prev.filter(i => i.status !== 'done') : [];
    });
    if (!onlyDone) setBulkSummaryBanner(null);
  };

  const applyBulkFieldToPending = (
    patch: Partial<
      Pick<BulkCoverQueueItem, 'spineBrand' | 'bookFormat' | 'footerTopLine' | 'footerDateLine'>
    >
  ) => {
    setBulkQueue(prev =>
      prev.map(item => (item.status === 'done' ? item : { ...item, ...patch }))
    );
  };

  const handleBulkImportAll = async () => {
    const pendingItems = bulkQueue.filter(item => item.status !== 'done');
    if (pendingItems.length === 0) {
      return alert('Queue at least one 747×1024 cover image to import.');
    }

    setBulkImporting(true);
    setBulkSummaryBanner(null);
    setBulkProgressText(`Uploading ${pendingItems.length} front covers in parallel...`);

    const pendingIds = new Set(pendingItems.map(i => i.id));
    setBulkQueue(prev =>
      prev.map(i => (pendingIds.has(i.id) ? { ...i, status: 'uploading', errorMsg: undefined } : i))
    );

    let successCount = 0;
    let failCount = 0;

    try {
      const results = await Promise.allSettled(
        pendingItems.map(async item => {
          const uploadedUrl = await uploadOptimizedAsset(item.file, 'collectable-books', 1024);
          if (!uploadedUrl) {
            throw new Error('Image upload returned an empty URL.');
          }
          const cleanNum = (item.issueNumberBig || '01').trim().toUpperCase();
          const cleanTop = item.footerTopLine === 'VOL' ? 'VOL' : 'ISSUE';
          const cleanDate = (item.footerDateLine || getDefaultDateLine()).trim().toUpperCase();
          const cleanTitle = (item.title || `Volume ${cleanNum}`).trim();

          const payload = {
            title: cleanTitle,
            volume_label: `${cleanTop} ${cleanNum}`.trim(),
            book_format: item.bookFormat,
            series_slug: null,
            series_title: cleanTitle,
            creator_name: 'Saturday AM',
            front_cover_url: uploadedUrl,
            spine_image_url: null,
            back_cover_url: null,
            book_config: {
              ...DEFAULT_BOOK_CONFIG,
              spine_layout_mode: 'mockup_structured',
              spine_brand: item.spineBrand,
              thickness_px:
                item.bookFormat === 'tankobon'
                  ? MAX_SPINE_THICKNESS
                  : item.bookFormat === 'deluxe'
                  ? 54
                  : 28,
              obi_enabled: false,
              set_group_id: '',
              set_total: 1,
              set_index: 0,
              issue_number_big: cleanNum,
              footer_top_line: cleanTop,
              footer_date_line: cleanDate
            },
            is_free_starter: false,
            price_dollars: 4.99,
            is_active: true,
            in_store: false
          };

          const { error } = await supabase.from('collectable_books').insert([payload]);
          if (error) throw error;
          return item.id;
        })
      );

      const succeededIds = new Set<string>();
      const errorById = new Map<string, string>();
      results.forEach((res, idx) => {
        const item = pendingItems[idx];
        if (res.status === 'fulfilled') {
          succeededIds.add(item.id);
          successCount++;
        } else {
          failCount++;
          errorById.set(item.id, res.reason?.message || 'Upload or insert failed.');
        }
      });

      setBulkQueue(prev =>
        prev.map(i => {
          if (succeededIds.has(i.id)) return { ...i, status: 'done', errorMsg: undefined };
          if (errorById.has(i.id)) return { ...i, status: 'error', errorMsg: errorById.get(i.id) };
          return i;
        })
      );

      await fetchBooks();
      window.dispatchEvent(new Event('collectableBooksUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));

      setBulkSummaryBanner({
        type: failCount > 0 ? 'warn' : 'success',
        text:
          failCount > 0
            ? `Imported ${successCount} cover(s) to Vault (in_store: false). ${failCount} failed — inspect red rows and retry.`
            : `Successfully imported all ${successCount} standalone 3D cover(s) to the Vault (Vault-Only)!`
      });
    } catch (err: any) {
      setBulkSummaryBanner({
        type: 'warn',
        text: `Bulk import error: ${err?.message || 'Unknown error'}`
      });
    } finally {
      setBulkImporting(false);
      setBulkProgressText('');
    }
  };

  const toggleBookSelection = (bookId: string) => {
    setSelectedBookIds(prev =>
      prev.includes(bookId) ? prev.filter(id => id !== bookId) : [...prev, bookId]
    );
  };

  const handleGroupSelectedIntoMuralSet = () => {
    if (selectedBookIds.length < 2 || selectedBookIds.length > 12) {
      return alert(
        'Please select between 2 and 12 Vault covers to group into a Shared Spine Mural Set.'
      );
    }
    const chosen = selectedBookIds
      .map(id => books.find(b => b.id === id))
      .filter((b): b is CollectableBookItem => Boolean(b));

    if (chosen.length < 2) return;

    const first = chosen[0];
    const firstCfg = { ...DEFAULT_BOOK_CONFIG, ...(first.book_config || {}) };
    const sharedGroupIds = new Set(
      chosen.map(b => b.book_config?.set_group_id || '').filter(Boolean)
    );
    const keepExistingGroup = sharedGroupIds.size === 1;
    const preservedGroupId = keepExistingGroup ? Array.from(sharedGroupIds)[0] : '';

    setBuilderMode('mural_set');
    setEditingId(null);
    setActiveSetGroupId(preservedGroupId);
    setSetName(
      keepExistingGroup && firstCfg.set_name
        ? firstCfg.set_name
        : `${first.series_title || first.title || 'Saturday AM'} Spine Mural Set`
    );
    setBookFormat((first.book_format as BookFormatType) || 'tankobon');
    setSpineBrand(firstCfg.spine_brand === 'pm' ? 'pm' : 'am');
    setSeriesSlug(first.series_slug || '');
    setCreatorName(first.creator_name || '');
    setIsFreeStarter(Boolean(first.is_free_starter));
    setPriceDollars(String(first.price_dollars ?? '4.99'));
    setIssueHeadline(first.issue_headline || '');
    setIssueSubhead(first.issue_subhead || '');
    setIssueLore(first.issue_lore || '');
    setPreviewPages(Array.isArray(first.preview_pages) ? first.preview_pages.slice(0, 4) : []);
    setSharedMuralUrl(keepExistingGroup ? firstCfg.shared_spine_art_url || '' : '');
    setSharedArtPos({
      x: keepExistingGroup ? firstCfg.shared_art_x ?? 50 : 50,
      y: keepExistingGroup ? firstCfg.shared_art_y ?? 38 : 38,
      zoom: keepExistingGroup ? firstCfg.shared_art_zoom ?? 100 : 100
    });
    setBookConfig({
      ...DEFAULT_BOOK_CONFIG,
      ...firstCfg,
      spine_layout_mode: 'mockup_structured',
      thickness_px: firstCfg.thickness_px ?? MAX_SPINE_THICKNESS
    });
    setSetSlots(
      chosen.map((b, idx) => {
        const cfg = { ...DEFAULT_BOOK_CONFIG, ...(b.book_config || {}) };
        return {
          existingId: b.id,
          title: b.title || `Volume ${idx + 1}`,
          issueNumberBig:
            cfg.issue_number_big ||
            (b.volume_label || '').replace(/[^0-9A-Z]/gi, '').slice(0, 4) ||
            String(idx + 1).padStart(2, '0'),
          footerTopLine: cfg.footer_top_line ?? 'ISSUE',
          footerDateLine: cfg.footer_date_line ?? 'FEB 26',
          frontCoverUrl: b.front_cover_url || ''
        };
      })
    );
    setActiveSlotIdx(0);
    setSelectedBookIds([]);
    if (setIsDirty) setIsDirty(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const forcedAngles: { ry: number | null; rx: number | null } =
    cameraAngle === 'front'
      ? { ry: 0, rx: 0 }
      : cameraAngle === 'hero'
      ? { ry: 34, rx: 6 }
      : cameraAngle === 'spine'
      ? { ry: 88, rx: 0 }
      : cameraAngle === 'pages'
      ? { ry: -78, rx: 4 }
      : { ry: null, rx: null };

  const activeSlot = setSlots[activeSlotIdx] || setSlots[0];
  const livePreviewBook: CollectableBookItem =
    builderMode === 'mural_set'
      ? {
          id: activeSlot?.existingId || `preview_slot_${activeSlotIdx}`,
          title: activeSlot?.title || `${setName} #${activeSlotIdx + 1}`,
          volume_label: `${activeSlot?.footerTopLine || 'ISSUE'} ${
            activeSlot?.issueNumberBig || '01'
          }`,
          book_format: bookFormat,
          series_slug: seriesSlug,
          front_cover_url:
            activeSlot?.frontCoverUrl ||
            setSlots.find(s => Boolean(s.frontCoverUrl))?.frontCoverUrl ||
            frontCoverUrl ||
            DEFAULT_DEMO_COVER,
          spine_image_url: sharedMuralUrl || null,
          issue_headline: issueHeadline.trim() || null,
          issue_subhead: issueSubhead.trim() || null,
          issue_lore: issueLore.trim() || null,
          preview_pages: previewPages.filter(Boolean).slice(0, 4),
          book_config: {
            ...bookConfig,
            spine_layout_mode: 'mockup_structured',
            spine_brand: spineBrand,
            set_index: activeSlotIdx,
            set_total: setSlots.length,
            shared_spine_art_url: sharedMuralUrl,
            shared_art_x: sharedArtPos.x,
            shared_art_y: sharedArtPos.y,
            shared_art_zoom: sharedArtPos.zoom,
            issue_number_big: activeSlot?.issueNumberBig || '01',
            footer_top_line: activeSlot?.footerTopLine || 'ISSUE',
            footer_date_line: activeSlot?.footerDateLine || 'FEB 26'
          }
        }
      : {
          id: editingId || 'preview_single',
          title: title || 'CLOCK STRIKER',
          volume_label: `${bookConfig.footer_top_line || 'ISSUE'} ${
            bookConfig.issue_number_big || '03'
          }`,
          book_format: bookFormat,
          series_slug: seriesSlug,
          front_cover_url: frontCoverUrl || DEFAULT_DEMO_COVER,
          spine_image_url: fullCustomSpineUrl || null,
          issue_headline: issueHeadline.trim() || null,
          issue_subhead: issueSubhead.trim() || null,
          issue_lore: issueLore.trim() || null,
          preview_pages: previewPages.filter(Boolean).slice(0, 4),
          book_config: {
            ...bookConfig,
            spine_brand: spineBrand,
            set_total: 1,
            set_index: 0
          }
        };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-6xl space-y-8 text-white animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[9px] font-black uppercase tracking-widest">
            ✨ STAGING SANDBOX • 747×1024px COVERS &amp; SHARED MURAL SPINE STUDIO
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-[#fe9a00] mt-1 flex items-center gap-2">
            <BookOpen className="w-5 h-5" /> 3D Tankōbon (60px) &amp; Multi-Volume Spine Mural Studio
          </h2>
          <p className="text-[10px] font-bold text-zinc-400">
            Exact 747×1024 Cover Container • Official Saturday AM &amp; PM Spine Headers • Connected Multi-Spine Mural Tool
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowBulkImporter(prev => !prev)}
            className={`px-3.5 py-2 rounded-xl border text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-all ${
              showBulkImporter
                ? 'bg-[#fe9a00] text-black border-[#fe9a00] shadow-[0_0_20px_rgba(254,154,0,0.35)]'
                : 'bg-amber-500/15 border-amber-400/50 text-amber-300 hover:bg-amber-500/25 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Bulk 747×1024 Front Cover Importer
          </button>

          {(editingId || activeSetGroupId) && (
            <button
              type="button"
              onClick={resetBuilder}
              className="px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-[10px] font-black uppercase tracking-widest text-red-300 hover:text-white cursor-pointer"
            >
              Cancel Edit / Start Fresh
            </button>
          )}
        </div>
      </div>

      {/* BULK 747x1024 FRONT COVER IMPORTER PANEL */}
      {showBulkImporter && (
        <div className="bg-black border-2 border-[#fe9a00]/70 rounded-2xl p-5 space-y-4 shadow-[0_0_32px_rgba(254,154,0,0.16)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <div>
              <span className="px-2 py-0.5 rounded bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/40 text-[8.5px] font-black uppercase tracking-widest">
                Vault-First Batch Pipeline • Standalone 3D Books (in_store: false)
              </span>
              <h3 className="text-base font-black uppercase italic tracking-wider text-white mt-1 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#fe9a00]" /> Bulk 747×1024 Front Cover Importer
              </h3>
              <p className="text-[10px] font-bold text-zinc-400">
                Drop 10–50 cover JPEGs/PNGs at once. Filenames auto-parse into editable rows, upload in parallel via{' '}
                <code className="text-amber-300">uploadOptimizedAsset(…, 1024)</code>, and save safely to the Vault.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowBulkImporter(false)}
              className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white cursor-pointer self-start sm:self-center"
              title="Close Bulk Importer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            onClick={() => !bulkImporting && bulkInputRef.current?.click()}
            onDragOver={e => {
              e.preventDefault();
              setBulkDragging(true);
            }}
            onDragLeave={() => setBulkDragging(false)}
            onDrop={async e => {
              e.preventDefault();
              setBulkDragging(false);
              if (!bulkImporting) {
                const extracted = await extractDroppedFilesRecursive(e.dataTransfer);
                handleBulkFilesAdded(extracted.map(item => item.file));
              }
            }}
            className={`w-full rounded-2xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center gap-2 transition-all ${
              bulkDragging
                ? 'border-[#fe9a00] bg-[#fe9a00]/15'
                : 'border-zinc-700 bg-zinc-950 hover:border-[#fe9a00]/70'
            } ${bulkImporting ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <input
              ref={bulkInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={e => {
                if (e.target.files?.length) {
                  handleBulkFilesAdded(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <input
              ref={bulkFolderInputRef}
              type="file"
              multiple
              {...({ webkitdirectory: '', directory: '' } as any)}
              className="hidden"
              onChange={e => {
                if (e.target.files?.length) {
                  handleBulkFilesAdded(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <Upload className="w-6 h-6 text-[#fe9a00]" />
            <span className="text-xs font-black uppercase tracking-wider text-white">
              Drag &amp; Drop a Whole Folder or 10–50 Front Cover JPEGs / PNGs (747×1024px)
            </span>
            <span className="text-[10px] font-bold text-zinc-400">
              or browse below • e.g. <span className="text-zinc-300 font-mono">SatAM_Issue_150_Feb26.jpg</span>,{' '}
              <span className="text-zinc-300 font-mono">Clock_Striker_Vol_01.png</span>,{' '}
              <span className="text-zinc-300 font-mono">SatPM_05_Mar26.jpg</span>
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={bulkImporting}
                onClick={e => {
                  e.stopPropagation();
                  bulkFolderInputRef.current?.click();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-wider text-[9.5px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Select Folder
              </button>
              <button
                type="button"
                disabled={bulkImporting}
                onClick={e => {
                  e.stopPropagation();
                  bulkInputRef.current?.click();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-black uppercase tracking-wider text-[9.5px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Upload className="w-3.5 h-3.5" /> Select Image Files
              </button>
            </div>
          </div>

          {bulkSummaryBanner && (
            <div
              className={`rounded-xl p-3 border text-xs font-bold flex items-center gap-2 ${
                bulkSummaryBanner.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                  : 'bg-amber-950/70 border-amber-500/60 text-amber-200'
              }`}
            >
              {bulkSummaryBanner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>{bulkSummaryBanner.text}</span>
            </div>
          )}

          {bulkQueue.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-black uppercase tracking-wider text-zinc-400 mr-1">
                    Batch Apply:
                  </span>
                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() => applyBulkFieldToPending({ spineBrand: 'am' })}
                    className="px-2 py-1 rounded bg-white text-black text-[8.5px] font-black uppercase cursor-pointer hover:bg-amber-200 disabled:opacity-40"
                  >
                    All Sat AM
                  </button>
                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() => applyBulkFieldToPending({ spineBrand: 'pm' })}
                    className="px-2 py-1 rounded bg-zinc-900 text-red-400 border border-red-500/50 text-[8.5px] font-black uppercase cursor-pointer hover:bg-red-950 disabled:opacity-40"
                  >
                    All Sat PM
                  </button>
                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() =>
                      applyBulkFieldToPending({ bookFormat: 'tankobon', footerTopLine: 'VOL' })
                    }
                    className="px-2 py-1 rounded bg-zinc-900 text-amber-300 border border-zinc-700 text-[8.5px] font-black uppercase cursor-pointer hover:border-[#fe9a00] disabled:opacity-40"
                  >
                    All Tankōbon / VOL
                  </button>
                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() =>
                      applyBulkFieldToPending({ bookFormat: 'magazine', footerTopLine: 'ISSUE' })
                    }
                    className="px-2 py-1 rounded bg-zinc-900 text-teal-300 border border-zinc-700 text-[8.5px] font-black uppercase cursor-pointer hover:border-teal-400 disabled:opacity-40"
                  >
                    All Magazine / ISSUE
                  </button>
                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() => {
                      const sampleDate = bulkQueue[0]?.footerDateLine || getDefaultDateLine();
                      applyBulkFieldToPending({ footerDateLine: sampleDate });
                    }}
                    className="px-2 py-1 rounded bg-zinc-900 text-zinc-300 border border-zinc-700 text-[8.5px] font-black uppercase cursor-pointer hover:text-white disabled:opacity-40"
                  >
                    Copy Row #1 Date ({bulkQueue[0]?.footerDateLine || getDefaultDateLine()})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {bulkQueue.some(i => i.status === 'done') && (
                    <button
                      type="button"
                      disabled={bulkImporting}
                      onClick={() => clearBulkQueue(true)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-[8.5px] font-black uppercase text-emerald-300 hover:text-white cursor-pointer"
                    >
                      Clear Done
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() => clearBulkQueue(false)}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[8.5px] font-black uppercase text-zinc-400 hover:text-red-300 cursor-pointer disabled:opacity-40"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="max-h-[420px] overflow-y-auto overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead className="sticky top-0 z-10 bg-black border-b border-zinc-800 text-[8.5px] font-black uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="py-2 px-2.5 w-12">Cover</th>
                      <th className="py-2 px-2">Title</th>
                      <th className="py-2 px-2 w-20">Big #</th>
                      <th className="py-2 px-2 w-24">Footer</th>
                      <th className="py-2 px-2 w-24">Date Line</th>
                      <th className="py-2 px-2 w-28">Spine Brand</th>
                      <th className="py-2 px-2 w-32">Format</th>
                      <th className="py-2 px-2 w-24 text-center">Status</th>
                      <th className="py-2 px-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {bulkQueue.map((item, idx) => {
                      const disabledRow = bulkImporting || item.status === 'done';
                      return (
                        <tr
                          key={item.id}
                          className={`${
                            item.status === 'done'
                              ? 'bg-emerald-950/20'
                              : item.status === 'error'
                              ? 'bg-red-950/25'
                              : 'hover:bg-zinc-900/50'
                          }`}
                        >
                          <td className="py-2 px-2.5">
                            <img
                              src={item.previewUrl}
                              alt={item.title}
                              className="w-9 h-[50px] object-cover rounded border border-zinc-700 bg-black"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              disabled={disabledRow}
                              value={item.title}
                              onChange={e => updateBulkItem(item.id, { title: e.target.value })}
                              className="w-full bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                            />
                            <span className="block text-[8px] font-mono text-zinc-500 truncate max-w-[220px] mt-0.5">
                              #{idx + 1} • {item.originalName}
                            </span>
                            {item.errorMsg && (
                              <span className="block text-[8.5px] font-bold text-red-400 mt-0.5">
                                {item.errorMsg}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              maxLength={4}
                              disabled={disabledRow}
                              value={item.issueNumberBig}
                              onChange={e =>
                                updateBulkItem(item.id, {
                                  issueNumberBig: e.target.value.toUpperCase()
                                })
                              }
                              className="w-full bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[11px] font-mono font-black text-[#fe9a00] disabled:opacity-60"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              disabled={disabledRow}
                              value={item.footerTopLine}
                              onChange={e =>
                                updateBulkItem(item.id, {
                                  footerTopLine: e.target.value === 'VOL' ? 'VOL' : 'ISSUE'
                                })
                              }
                              className="w-full bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-black text-white disabled:opacity-60 cursor-pointer"
                            >
                              <option value="ISSUE">ISSUE</option>
                              <option value="VOL">VOL</option>
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              disabled={disabledRow}
                              value={item.footerDateLine}
                              onChange={e =>
                                updateBulkItem(item.id, {
                                  footerDateLine: e.target.value.toUpperCase()
                                })
                              }
                              className="w-full bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-black text-white disabled:opacity-60"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              disabled={disabledRow}
                              value={item.spineBrand}
                              onChange={e =>
                                updateBulkItem(item.id, {
                                  spineBrand: e.target.value === 'pm' ? 'pm' : 'am'
                                })
                              }
                              className="w-full bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-black text-white disabled:opacity-60 cursor-pointer"
                            >
                              <option value="am">Sat AM</option>
                              <option value="pm">Sat PM</option>
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <select
                              disabled={disabledRow}
                              value={item.bookFormat}
                              onChange={e =>
                                updateBulkItem(item.id, {
                                  bookFormat: e.target.value as BookFormatType
                                })
                              }
                              className="w-full bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-black text-white disabled:opacity-60 cursor-pointer"
                            >
                              <option value="tankobon">Tankōbon (60px)</option>
                              <option value="magazine">Magazine (28px)</option>
                              <option value="deluxe">Deluxe (54px)</option>
                            </select>
                          </td>
                          <td className="py-2 px-2 text-center">
                            {item.status === 'done' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[8px] font-black uppercase">
                                <Check className="w-2.5 h-2.5" /> Vaulted
                              </span>
                            ) : item.status === 'uploading' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[8px] font-black uppercase">
                                <Loader2 className="w-2.5 h-2.5 animate-spin" /> Saving
                              </span>
                            ) : item.status === 'error' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 text-[8px] font-black uppercase">
                                Error
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-700 text-[8px] font-black uppercase">
                                Ready
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              disabled={bulkImporting}
                              onClick={() => removeBulkItem(item.id)}
                              className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer disabled:opacity-30"
                              title="Remove row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                disabled={bulkImporting || bulkQueue.every(i => i.status === 'done')}
                onClick={handleBulkImportAll}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_24px_rgba(254,154,0,0.4)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {bulkImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{bulkProgressText || 'Uploading & Importing to Vault...'}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>
                      Upload &amp; Import {bulkQueue.filter(i => i.status !== 'done').length} Standalone Cover(s) to Vault (Vault-Only)
                    </span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5 items-start"
      >
        {/* LEFT 7 COLS: STUDIO CONTROLS */}
        <div className="lg:col-span-7 space-y-4">
          {/* WORKFLOW MODE SWITCHER */}
          <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                Spine Collection Mode
              </span>
              <span className="text-[9px] font-bold text-zinc-400">
                {builderMode === 'mural_set'
                  ? 'Slices 1 panoramic artwork seamlessly across 2–12 connected spines!'
                  : 'Builds 1 standalone Tankōbon or Magazine issue.'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-black p-1 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => setBuilderMode('single')}
                className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                  builderMode === 'single'
                    ? 'bg-[#fe9a00] text-black shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                1. Individual Spine Volume
              </button>
              <button
                type="button"
                onClick={() => setBuilderMode('mural_set')}
                className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                  builderMode === 'mural_set'
                    ? 'bg-[#fe9a00] text-black shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> ✦ Shared Collection Set Spines
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="grid grid-cols-2 gap-1.5 bg-black p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => handleBrandChange('am')}
                  className={`py-1.5 px-2 rounded-lg text-[9px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                    spineBrand === 'am'
                      ? 'bg-white text-black shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <img
                    src={SATURDAY_AM_SPINE_LOGO_URL}
                    alt="AM"
                    className="h-3.5 w-auto object-contain"
                  />
                  <span>Sat AM Spine</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleBrandChange('pm')}
                  className={`py-1.5 px-2 rounded-lg text-[9px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                    spineBrand === 'pm'
                      ? 'bg-zinc-900 text-red-400 border border-red-500/60 shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <img
                    src={SATURDAY_PM_SPINE_LOGO_URL}
                    alt="PM"
                    className="h-3.5 w-auto object-contain"
                  />
                  <span>Sat PM Spine</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-black p-1 rounded-xl border border-zinc-800">
                {(
                  [
                    { id: 'tankobon', label: 'Tankōbon (60px)' },
                    { id: 'magazine', label: 'Magazine' },
                    { id: 'deluxe', label: 'Deluxe' }
                  ] as const
                ).map(fmt => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => handleFormatChange(fmt.id)}
                    className={`py-1.5 px-1.5 rounded-lg text-[8.5px] font-black uppercase cursor-pointer ${
                      bookFormat === fmt.id
                        ? 'bg-[#fe9a00] text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {builderMode === 'single' ? (
            <>
              <div className="bg-zinc-950 border border-[#fe9a00]/45 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] shrink-0">
                  Prefill From Archive:
                </span>
                <select
                  defaultValue=""
                  onChange={e => {
                    if (e.target.value) handleApplyIssuePreset(e.target.value);
                  }}
                  className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <option value="">-- Choose an Issue to Auto-Fill Cover &amp; Lore --</option>
                  {ISSUE_PRESETS.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.label} — {p.issueHeadline}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Link Series (Auto-Fills)
                  </label>
                  <select
                    value={seriesSlug}
                    onChange={e => handleSelectSeries(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <option value="">-- Optional Series --</option>
                    {seriesList.map((s: any) => (
                      <option key={s.slug} value={s.slug}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Book / Issue Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Clock Striker Vol. 1"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-[#fe9a00] mb-1">
                    Big Block Number *
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="03"
                    value={bookConfig.issue_number_big ?? '03'}
                    onChange={e =>
                      setBookConfig(prev => ({
                        ...prev,
                        issue_number_big: e.target.value.toUpperCase()
                      }))
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm font-mono font-black text-[#fe9a00]"
                  />
                </div>
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Footer Label
                  </label>
                  <input
                    type="text"
                    placeholder="ISSUE or VOL"
                    value={bookConfig.footer_top_line ?? 'ISSUE'}
                    onChange={e =>
                      setBookConfig(prev => ({
                        ...prev,
                        footer_top_line: e.target.value.toUpperCase()
                      }))
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-black text-white"
                  />
                </div>
                <div>
                  <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    Month &amp; Year
                  </label>
                  <input
                    type="text"
                    placeholder="FEB 26"
                    value={bookConfig.footer_date_line ?? 'FEB 26'}
                    onChange={e =>
                      setBookConfig(prev => ({
                        ...prev,
                        footer_date_line: e.target.value.toUpperCase()
                      }))
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-black text-white"
                  />
                </div>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-[#fe9a00] block">
                      1. Front Cover Artwork *
                    </span>
                    <Dropzone
                      label={
                        frontCoverUrl
                          ? '✓ Front Cover Loaded (Replace)'
                          : '+ Upload Front Cover *'
                      }
                      height="p-3"
                      folderPath="collectable-books"
                      onUploadComplete={(url: string) => {
                        setFrontCoverUrl(url);
                        if (setIsDirty) setIsDirty(true);
                      }}
                    />
                    <span className="block text-[8.5px] font-bold text-zinc-400">
                      Exact Fit: <strong className="text-white font-mono">747 × 1024 px</strong>
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-teal-300 block">
                      2. Spine Character Window Art (Teal Zone)
                    </span>
                    <Dropzone
                      label={
                        bookConfig.spine_art_url
                          ? '✓ Spine Window Art Loaded'
                          : '+ Upload Spine Window Art'
                      }
                      height="p-3"
                      folderPath="collectable-books"
                      onUploadComplete={(url: string) => {
                        setBookConfig(prev => ({
                          ...prev,
                          spine_layout_mode: 'mockup_structured',
                          spine_art_url: url,
                          spine_art_x: 50,
                          spine_art_y: 35,
                          spine_art_zoom: 100
                        }));
                        if (setIsDirty) setIsDirty(true);
                      }}
                    />
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        disabled={!frontCoverUrl}
                        onClick={() =>
                          setBookConfig(prev => ({
                            ...prev,
                            spine_art_url: frontCoverUrl
                          }))
                        }
                        className="text-[8.5px] font-black uppercase text-amber-300 hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        Use Front Cover Art
                      </button>
                      {bookConfig.spine_art_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setBookConfig(prev => ({ ...prev, spine_art_url: '' }))
                          }
                          className="text-[8.5px] font-black uppercase text-red-400 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {bookConfig.spine_art_url && (
                  <div className="bg-black border border-zinc-800 rounded-xl p-3 flex items-center gap-4">
                    <div
                      ref={singleSpineBoxRef}
                      onPointerDown={e => {
                        e.preventDefault();
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        singleDragRef.current = { startX: e.clientX, startY: e.clientY };
                      }}
                      onPointerMove={e => {
                        if (!singleDragRef.current || !singleSpineBoxRef.current) return;
                        const rect = singleSpineBoxRef.current.getBoundingClientRect();
                        const dx = e.clientX - singleDragRef.current.startX;
                        const dy = e.clientY - singleDragRef.current.startY;
                        singleDragRef.current = { startX: e.clientX, startY: e.clientY };
                        const sens = 125 / Math.max(100, bookConfig.spine_art_zoom ?? 100);
                        setBookConfig(prev => ({
                          ...prev,
                          spine_art_x: Math.max(
                            0,
                            Math.min(100, (prev.spine_art_x ?? 50) - (dx / rect.width) * 100 * sens)
                          ),
                          spine_art_y: Math.max(
                            0,
                            Math.min(100, (prev.spine_art_y ?? 35) - (dy / rect.height) * 100 * sens)
                          )
                        }));
                      }}
                      onPointerUp={e => {
                        try {
                          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
                        } catch {}
                        singleDragRef.current = null;
                      }}
                      style={{ width: '54px', height: '240px' }}
                      className="relative shrink-0 rounded overflow-hidden border border-[#fe9a00] cursor-grab active:cursor-grabbing"
                      title="Drag directly on the spine to frame character art"
                    >
                      <StructuredMockupSpineFace
                        book={livePreviewBook}
                        spineWidthPx={54}
                        spineHeightPx={240}
                      />
                    </div>

                    <div className="flex-1 space-y-2">
                      <span className="text-[9px] font-black uppercase text-[#fe9a00] flex items-center gap-1">
                        <Move className="w-3 h-3" /> Drag Spine Left to Pan • Or Fine-Tune Sliders
                      </span>
                      <div>
                        <span className="text-[8px] font-black uppercase text-zinc-400 block">
                          Spine Art Zoom ({Math.round(bookConfig.spine_art_zoom ?? 100)}%)
                        </span>
                        <input
                          type="range"
                          min={100}
                          max={280}
                          value={bookConfig.spine_art_zoom ?? 100}
                          onChange={e =>
                            setBookConfig(prev => ({
                              ...prev,
                              spine_art_zoom: Number(e.target.value)
                            }))
                          }
                          className="w-full accent-[#fe9a00]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[8px] font-black uppercase text-zinc-400 block">
                            Pan X ({Math.round(bookConfig.spine_art_x ?? 50)}%)
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={bookConfig.spine_art_x ?? 50}
                            onChange={e =>
                              setBookConfig(prev => ({
                                ...prev,
                                spine_art_x: Number(e.target.value)
                              }))
                            }
                            className="w-full accent-[#fe9a00]"
                          />
                        </div>
                        <div>
                          <span className="text-[8px] font-black uppercase text-zinc-400 block">
                            Pan Y ({Math.round(bookConfig.spine_art_y ?? 35)}%)
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={bookConfig.spine_art_y ?? 35}
                            onChange={e =>
                              setBookConfig(prev => ({
                                ...prev,
                                spine_art_y: Number(e.target.value)
                              }))
                            }
                            className="w-full accent-[#fe9a00]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                    Collection Set Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={setName}
                    onChange={e => setSetName(e.target.value)}
                    placeholder="e.g. Saturday AM 2026 Connecting Spine Set"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Spines in Set ({setSlots.length})
                  </label>
                  <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => handleChangeSetCount(-1)}
                      className="p-1 rounded bg-black hover:bg-[#fe9a00] text-white hover:text-black cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="flex-1 text-center text-xs font-mono font-black text-[#fe9a00]">
                      {setSlots.length} Spines
                    </span>
                    <button
                      type="button"
                      onClick={() => handleChangeSetCount(1)}
                      className="p-1 rounded bg-black hover:bg-[#fe9a00] text-white hover:text-black cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-950 border-2 border-[#fe9a00]/60 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                      Shared Collection Set Spines — Interactive Mural Canvas
                    </span>
                    <span className="text-[9px] font-bold text-zinc-400">
                      Upload 1 panoramic artwork, then drag directly across the {setSlots.length}{' '}
                      spines below to align characters! Click any spine to edit its Front Cover &amp; Issue #.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSharedArtPos({ x: 50, y: 38, zoom: 100 })}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[8.5px] font-black uppercase text-amber-300 hover:text-white cursor-pointer"
                  >
                    Reset Mural Pan
                  </button>
                </div>

                <div className="bg-black/90 border border-zinc-800 rounded-xl p-4 flex flex-col items-center overflow-x-auto">
                  <div
                    ref={muralBoxRef}
                    onPointerDown={e => {
                      if (!sharedMuralUrl) return;
                      e.preventDefault();
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      muralDragRef.current = { startX: e.clientX, startY: e.clientY };
                    }}
                    onPointerMove={e => {
                      if (!muralDragRef.current || !muralBoxRef.current) return;
                      const rect = muralBoxRef.current.getBoundingClientRect();
                      const dx = e.clientX - muralDragRef.current.startX;
                      const dy = e.clientY - muralDragRef.current.startY;
                      muralDragRef.current = { startX: e.clientX, startY: e.clientY };
                      const sens = 125 / Math.max(100, sharedArtPos.zoom);
                      setSharedArtPos(prev => ({
                        ...prev,
                        x: Math.max(0, Math.min(100, prev.x - (dx / rect.width) * 100 * sens)),
                        y: Math.max(0, Math.min(100, prev.y - (dy / rect.height) * 100 * sens))
                      }));
                      if (setIsDirty) setIsDirty(true);
                    }}
                    onPointerUp={e => {
                      try {
                        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
                      } catch {}
                      muralDragRef.current = null;
                    }}
                    className={`inline-flex items-end gap-[2px] p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 select-none ${
                      sharedMuralUrl ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    {setSlots.map((slot, sIdx) => {
                      const isSelectedSlot = sIdx === activeSlotIdx;
                      const slotPreviewBook: CollectableBookItem = {
                        id: `mural_slot_${sIdx}`,
                        title: slot.title,
                        front_cover_url: slot.frontCoverUrl || DEFAULT_DEMO_COVER,
                        book_format: bookFormat,
                        book_config: {
                          ...bookConfig,
                          spine_layout_mode: 'mockup_structured',
                          spine_brand: spineBrand,
                          set_index: sIdx,
                          set_total: setSlots.length,
                          shared_spine_art_url: sharedMuralUrl,
                          shared_art_x: sharedArtPos.x,
                          shared_art_y: sharedArtPos.y,
                          shared_art_zoom: sharedArtPos.zoom,
                          issue_number_big: slot.issueNumberBig,
                          footer_top_line: slot.footerTopLine,
                          footer_date_line: slot.footerDateLine
                        }
                      };

                      return (
                        <div key={sIdx} className="flex flex-col items-center gap-1.5">
                          <div
                            onClick={() => setActiveSlotIdx(sIdx)}
                            style={{ width: '50px', height: '248px' }}
                            className={`relative overflow-hidden transition-all ${
                              isSelectedSlot
                                ? 'ring-2 ring-[#fe9a00] z-10'
                                : 'opacity-90 hover:opacity-100'
                            }`}
                          >
                            <StructuredMockupSpineFace
                              book={slotPreviewBook}
                              spineWidthPx={50}
                              spineHeightPx={248}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSlotIdx(sIdx)}
                            className={`px-2 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer ${
                              isSelectedSlot
                                ? 'bg-[#fe9a00] text-black'
                                : 'bg-zinc-900 text-zinc-400 hover:text-white'
                            }`}
                          >
                            #{slot.issueNumberBig || sIdx + 1}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <Dropzone
                    label={
                      sharedMuralUrl
                        ? '✓ Panoramic Mural Loaded (Click to Replace)'
                        : '+ Upload Single Shared Mural Artwork'
                    }
                    height="p-2.5"
                    folderPath="collectable-books"
                    onUploadComplete={(url: string) => {
                      setSharedMuralUrl(url);
                      setSharedArtPos({ x: 50, y: 38, zoom: 100 });
                      if (setIsDirty) setIsDirty(true);
                    }}
                  />

                  <div className="space-y-1.5">
                    <div>
                      <div className="flex justify-between text-[8px] font-black uppercase text-amber-300">
                        <span>Mural Zoom</span>
                        <span>{Math.round(sharedArtPos.zoom)}%</span>
                      </div>
                      <input
                        type="range"
                        min={100}
                        max={280}
                        value={sharedArtPos.zoom}
                        onChange={e =>
                          setSharedArtPos(prev => ({ ...prev, zoom: Number(e.target.value) }))
                        }
                        className="w-full accent-[#fe9a00]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={sharedArtPos.x}
                        onChange={e =>
                          setSharedArtPos(prev => ({ ...prev, x: Number(e.target.value) }))
                        }
                        className="w-full accent-[#fe9a00]"
                        title="Horizontal Pan"
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={sharedArtPos.y}
                        onChange={e =>
                          setSharedArtPos(prev => ({ ...prev, y: Number(e.target.value) }))
                        }
                        className="w-full accent-[#fe9a00]"
                        title="Vertical Pan"
                      />
                    </div>
                  </div>
                </div>

                {/* PER-SPINE SLOT EDITOR (TITLE, ISSUE #, DATE & 747x1024 FRONT COVER) */}
                {activeSlot && (
                  <div className="bg-black border border-zinc-800 rounded-xl p-3.5 space-y-3">
                    <div className="bg-zinc-950 border border-[#fe9a00]/45 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] shrink-0">
                        Prefill Spine {activeSlotIdx + 1} From Archive:
                      </span>
                      <select
                        defaultValue=""
                        onChange={e => {
                          if (e.target.value) {
                            handleApplyIssuePresetToActiveSpine(e.target.value);
                            e.target.value = '';
                          }
                        }}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <option value="">
                          -- Choose an Issue to Auto-Fill Spine {activeSlotIdx + 1} --
                        </option>
                        {ISSUE_PRESETS.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.label} — {p.issueHeadline}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[9.5px] font-black uppercase text-[#fe9a00]">
                        Editing Spine {activeSlotIdx + 1} of {setSlots.length} (Click any spine pill above to switch)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const top = activeSlot.footerTopLine;
                          const dt = activeSlot.footerDateLine;
                          setSetSlots(prev =>
                            prev.map(s => ({ ...s, footerTopLine: top, footerDateLine: dt }))
                          );
                        }}
                        className="text-[8px] font-black uppercase text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                      >
                        Apply Date "{activeSlot.footerDateLine}" to All {setSlots.length}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[8px] font-black uppercase text-zinc-400 mb-0.5">
                          Volume / Issue Title
                        </label>
                        <input
                          type="text"
                          value={activeSlot.title}
                          onChange={e => updateSetSlot(activeSlotIdx, { title: e.target.value })}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black uppercase text-[#fe9a00] mb-0.5">
                          Big Block #
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={activeSlot.issueNumberBig}
                          onChange={e =>
                            updateSetSlot(activeSlotIdx, {
                              issueNumberBig: e.target.value.toUpperCase()
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-black text-[#fe9a00]"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black uppercase text-zinc-400 mb-0.5">
                          Month / Year
                        </label>
                        <input
                          type="text"
                          value={activeSlot.footerDateLine}
                          onChange={e =>
                            updateSetSlot(activeSlotIdx, {
                              footerDateLine: e.target.value.toUpperCase()
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                      <Dropzone
                        label={
                          activeSlot.frontCoverUrl
                            ? `✓ Spine #${activeSlot.issueNumberBig} Front Cover Ready`
                            : `+ Upload Spine #${activeSlot.issueNumberBig} Front Cover (747×1024)`
                        }
                        height="p-2"
                        folderPath="collectable-books"
                        onUploadComplete={(url: string) =>
                          updateSetSlot(activeSlotIdx, { frontCoverUrl: url })
                        }
                      />
                      <div>
                        <label className="block text-[8px] font-black uppercase text-zinc-400 mb-0.5">
                          Footer Word (ISSUE / VOL)
                        </label>
                        <input
                          type="text"
                          value={activeSlot.footerTopLine}
                          onChange={e =>
                            updateSetSlot(activeSlotIdx, {
                              footerTopLine: e.target.value.toUpperCase()
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PHYSICAL 3D BOOK SETTINGS (60px MAX DEFAULT THICKNESS + SHEEN SYSTEM) */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> 3D Thickness, Paper Edges &amp; Sheen
              </span>
              <span className="text-[9px] font-bold text-[#fe9a00]">
                Spine Width: {bookConfig.thickness_px ?? MAX_SPINE_THICKNESS}px
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <span className="text-[8px] font-black uppercase text-zinc-400 block mb-1">
                  Spine Width ({bookConfig.thickness_px ?? MAX_SPINE_THICKNESS}px)
                </span>
                <input
                  type="range"
                  min={20}
                  max={MAX_SPINE_THICKNESS}
                  value={bookConfig.thickness_px ?? MAX_SPINE_THICKNESS}
                  onChange={e =>
                    setBookConfig(prev => ({ ...prev, thickness_px: Number(e.target.value) }))
                  }
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              <div>
                <span className="text-[8px] font-black uppercase text-zinc-400 block mb-1">
                  Side Pages Paper
                </span>
                <select
                  value={bookConfig.page_edge_style || 'manga_cream'}
                  onChange={e =>
                    setBookConfig(prev => ({
                      ...prev,
                      page_edge_style: e.target.value as any
                    }))
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-black text-white cursor-pointer"
                >
                  <option value="manga_cream">Manga Cream Paper</option>
                  <option value="aged_newsprint">Aged Shonen Newsprint</option>
                  <option value="pure_white">Crisp Magazine White</option>
                  <option value="gold_gilded">Gold-Gilded Collector</option>
                </select>
              </div>
            </div>

            {/* SHEEN STYLE & INTENSITY SLIDER (Applies to Front Cover & Spine) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-2 border-t border-zinc-800/80">
              <div>
                <span className="text-[8px] font-black uppercase text-[#fe9a00] block mb-1">
                  Cover &amp; Spine Sheen Style
                </span>
                <select
                  value={bookConfig.sheen_style || 'soft_gloss'}
                  onChange={e => {
                    const nextSheen = e.target.value as SheenStyleType;
                    setBookConfig(prev => ({
                      ...prev,
                      sheen_style: nextSheen,
                      finish_mode:
                        nextSheen === 'premium_foil_sheen'
                          ? 'holo_foil'
                          : nextSheen === 'none'
                          ? 'matte'
                          : 'glossy'
                    }));
                    if (setIsDirty) setIsDirty(true);
                  }}
                  className="w-full bg-zinc-900 border border-[#fe9a00]/50 rounded-lg px-2 py-1.5 text-[10px] font-black text-white cursor-pointer"
                >
                  <option value="none">None (Raw Matte Paper)</option>
                  <option value="soft_gloss">Soft Gloss</option>
                  <option value="silk_laminate">Silk Dust-Jacket (Laminate)</option>
                  <option value="premium_foil_sheen">★ Premium Foil &amp; Pearl Sheen</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[8px] font-black uppercase text-amber-300">
                    Sheen Intensity
                  </span>
                  <span className="text-[9px] font-mono font-black text-[#fe9a00]">
                    {Math.round(bookConfig.sheen_intensity ?? 35)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={bookConfig.sheen_intensity ?? 35}
                  disabled={bookConfig.sheen_style === 'none'}
                  onChange={e => {
                    setBookConfig(prev => ({
                      ...prev,
                      sheen_intensity: Number(e.target.value)
                    }));
                    if (setIsDirty) setIsDirty(true);
                  }}
                  className="w-full accent-[#fe9a00] disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          {/* COLLECTOR SHOWCASE: ISSUE LORE & PREVIEW PAGES */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                Collector Showcase — Issue Lore &amp; Preview Pages
              </span>
              <span className="text-[9px] font-bold text-zinc-400">
                Displayed in Hype Haven Showcase Modal
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                  Showcase Headline
                </label>
                <input
                  type="text"
                  placeholder="e.g. THE CENTENNIAL MILESTONE"
                  value={issueHeadline}
                  onChange={e => {
                    setIssueHeadline(e.target.value);
                    if (setIsDirty) setIsDirty(true);
                  }}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                  Subheadline
                </label>
                <input
                  type="text"
                  placeholder="e.g. CELEBRATING 100 ISSUES OF DIVERSE MANGA!"
                  value={issueSubhead}
                  onChange={e => {
                    setIssueSubhead(e.target.value);
                    if (setIsDirty) setIsDirty(true);
                  }}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                About This Issue (Lore / Synopsis)
              </label>
              <textarea
                rows={3}
                placeholder="Write the lore, story highlights, and creator notes for this issue..."
                value={issueLore}
                onChange={e => {
                  setIssueLore(e.target.value);
                  if (setIsDirty) setIsDirty(true);
                }}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-medium text-white resize-y"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[8.5px] font-black uppercase text-zinc-400">
                  Preview Page Thumbnails ({previewPages.length}/4)
                </label>
                {previewPages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewPages([]);
                      if (setIsDirty) setIsDirty(true);
                    }}
                    className="text-[8px] font-black uppercase text-red-400 hover:text-white cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {previewPages.map((url, idx) => (
                  <div
                    key={`${url}_${idx}`}
                    className="relative aspect-[3/4] rounded-lg overflow-hidden border border-zinc-700 bg-black group"
                  >
                    <img
                      src={url}
                      alt={`Preview page ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewPages(prev => prev.filter((_, i) => i !== idx));
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/85 text-red-400 hover:bg-red-500 hover:text-white cursor-pointer"
                      title="Remove preview page"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {previewPages.length < 4 && (
                  <div className="aspect-[3/4] flex items-stretch">
                    <Dropzone
                      label={`+ Page ${previewPages.length + 1}`}
                      height="p-2 w-full h-full flex items-center justify-center text-center"
                      folderPath="collectable-books"
                      onUploadComplete={(url: string) => {
                        setPreviewPages(prev => [...prev, url].slice(0, 4));
                        if (setIsDirty) setIsDirty(true);
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AVAILABILITY */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 items-center">
            <label className="sm:col-span-2 flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isFreeStarter}
                onChange={e => setIsFreeStarter(e.target.checked)}
                className="w-4 h-4 accent-[#fe9a00] cursor-pointer"
              />
              <div>
                <span className="block text-[10px] font-black uppercase text-white">
                  Free Starter Shelf Volume (Unlocked for All Readers)
                </span>
                <span className="block text-[9px] font-bold text-zinc-400">
                  {isFreeStarter
                    ? '✓ Automatically placed on every reader’s Hype Haven 3D Shelf!'
                    : '🔒 Vault / Store Collectable'}
                </span>
              </div>
            </label>

            {!isFreeStarter && (
              <div>
                <label className="block text-[8px] font-black uppercase text-emerald-400 mb-1">
                  Price Per Vol ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={priceDollars}
                  onChange={e => setPriceDollars(e.target.value)}
                  className="w-full bg-zinc-900 border border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs font-black text-emerald-400"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_24px_rgba(254,154,0,0.4)] cursor-pointer"
          >
            {saving
              ? 'Saving to Collectables Vault...'
              : builderMode === 'mural_set'
              ? activeSetGroupId
                ? `✦ Update All ${setSlots.length} Connected Set Volumes`
                : `✦ Save All ${setSlots.length} Connected Mural Volumes to Vault`
              : editingId
              ? '✦ Update 3D Volume in Vault'
              : '+ Save 3D Volume to Collectables Vault'}
          </button>
        </div>

        {/* RIGHT 5 COLS: LIVE 3D TANKŌBON PREVIEW */}
        <div className="lg:col-span-5 flex flex-col items-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
          <div className="w-full flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1 bg-black p-1 rounded-xl border border-zinc-800">
              {(
                [
                  { id: 'hero', label: 'Spine + Cover' },
                  { id: 'interactive', label: 'Free Tilt' },
                  { id: 'front', label: 'Front (747×1024)' },
                  { id: 'spine', label: 'Spine Only' },
                  { id: 'pages', label: 'Side Pages' }
                ] as const
              ).map(cam => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraAngle(cam.id)}
                  className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase cursor-pointer ${
                    cameraAngle === cam.id
                      ? 'bg-[#fe9a00] text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              title="Switch to Free Interactive Drag"
              onClick={() => setCameraAngle('interactive')}
              className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[#fe9a00] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="py-3">
            <Tankobon3DBook
              book={livePreviewBook}
              widthPx={205}
              forcedRotateY={forcedAngles.ry}
              forcedRotateX={forcedAngles.rx}
              interactiveDrag={cameraAngle === 'interactive'}
            />
          </div>

          <p className="text-[10px] font-bold text-zinc-400 text-center">
            {builderMode === 'mural_set'
              ? `📚 Previewing Spine ${activeSlotIdx + 1} of ${setSlots.length} ("${
                  activeSlot?.title || ''
                }") at exact 747×1024 cover proportions!`
              : cameraAngle === 'interactive'
              ? '🖐️ Drag left & right to inspect the 60px Spine, 747×1024 Front Cover, and Side Pages!'
              : '📷 Click "Free Tilt" above to spin freely with your mouse.'}
          </p>
        </div>
      </form>

      {/* SAVED 3D VOLUMES & MURAL SETS VAULT */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
            Collectable 3D Volumes &amp; Connected Mural Sets ({books.length})
          </h3>
          {books.length >= 2 && (
            <span className="text-[9.5px] font-bold text-zinc-400">
              Tip: Check 2–12 covers in spine order to link them into a Shared Spine Mural Set.
            </span>
          )}
        </div>

        {selectedBookIds.length > 0 && (
          <div className="sticky top-3 z-30 bg-zinc-950/95 backdrop-blur-md border-2 border-[#fe9a00] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_8px_35px_rgba(0,0,0,0.85)]">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-[#fe9a00] text-black text-[10px] font-black uppercase">
                {selectedBookIds.length} Selected
              </span>
              <span className="text-[10px] font-bold text-zinc-300">
                {selectedBookIds.length < 2
                  ? 'Select at least 1 more cover (2–12 total) to create a Shared Spine Mural Set.'
                  : selectedBookIds.length > 12
                  ? 'Select up to 12 covers maximum for one Shared Spine Mural Set.'
                  : `Spine order #1–#${selectedBookIds.length} ready to load with existing IDs & front covers intact!`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedBookIds([])}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-[9.5px] font-black uppercase text-zinc-300 hover:text-white cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={selectedBookIds.length < 2 || selectedBookIds.length > 12}
                onClick={handleGroupSelectedIntoMuralSet}
                className="px-4 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(254,154,0,0.35)]"
              >
                <Layers className="w-3.5 h-3.5" /> ✦ Group Selected ({selectedBookIds.length}) Covers Into Shared Spine Mural Set
              </button>
            </div>
          </div>
        )}

        {books.length === 0 ? (
          <div className="bg-black border border-dashed border-zinc-800 rounded-2xl py-10 text-center text-xs font-bold text-zinc-500">
            No 3D Tankōbon volumes or magazine sets in the Vault yet — build one above!
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {books.map(b => {
              const isSetPart = (b.book_config?.set_total || 1) > 1;
              const selectedOrderIdx = selectedBookIds.indexOf(b.id);
              const isSelected = selectedOrderIdx >= 0;
              return (
                <div
                  key={b.id}
                  className={`bg-black border rounded-2xl p-3 flex flex-col items-center justify-between space-y-2 transition-colors relative ${
                    isSelected
                      ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/40 bg-amber-950/10'
                      : 'border-zinc-800 hover:border-[#fe9a00]/60'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => toggleBookSelection(b.id)}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[8.5px] font-black uppercase cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#fe9a00] text-black'
                          : 'bg-zinc-900 text-zinc-400 border border-zinc-700 hover:text-white hover:border-[#fe9a00]/60'
                      }`}
                      title="Select cover for Shared Spine Mural Set"
                    >
                      {isSelected ? (
                        <>
                          <CheckSquare className="w-3 h-3" /> #{selectedOrderIdx + 1}
                        </>
                      ) : (
                        <>
                          <Square className="w-3 h-3" /> Select
                        </>
                      )}
                    </button>

                    <span
                      className={`px-1.5 py-0.5 rounded text-[7.5px] font-black uppercase shrink-0 ${
                        b.in_store
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-zinc-900 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {b.in_store
                        ? `🛒 Live ($${Number(b.price_dollars || 4.99).toFixed(2)})`
                        : '🔒 Vault-Only'}
                    </span>
                  </div>

                  <div className="py-1">
                    <Tankobon3DBook book={b} widthPx={122} initialRotateY={32} initialRotateX={6} />
                  </div>

                  <div className="w-full space-y-1.5 pt-2 border-t border-zinc-800/80">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black uppercase text-white truncate">
                        {b.title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30 text-[7.5px] font-black uppercase shrink-0">
                        #{b.book_config?.issue_number_big || b.volume_label || '01'}
                      </span>
                    </div>

                    {isSetPart && (
                      <span className="block text-[8px] font-black uppercase text-teal-300 truncate">
                        ✦ Mural Spine {(b.book_config?.set_index || 0) + 1} of{' '}
                        {b.book_config?.set_total}
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[8px] font-black uppercase text-zinc-400 flex items-center gap-1">
                        {b.is_free_starter ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-400" /> Free Starter
                          </>
                        ) : (
                          <>
                            <Lock className="w-2.5 h-2.5 text-[#fe9a00]" /> $
                            {Number(b.price_dollars || 0).toFixed(2)}
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => loadBookOrSetForEdit(b)}
                          className="px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-300 hover:text-[#fe9a00] text-[8px] font-black uppercase cursor-pointer flex items-center gap-1"
                          title={isSetPart ? 'Load Entire Mural Set' : 'Edit 3D Book'}
                        >
                          <Edit3 className="w-3 h-3" /> {isSetPart ? 'Edit Set' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Delete "${b.title}"?`)) {
                              await supabase.from('collectable_books').delete().eq('id', b.id);
                              fetchBooks();
                              window.dispatchEvent(new Event('collectableBooksUpdated'));
                            }
                          }}
                          className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Delete Volume"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDeployTarget({
                          id: b.id,
                          type: 'collectable_book',
                          title: b.title,
                          subtitle:
                            b.volume_label ||
                            `${b.book_config?.footer_top_line || 'ISSUE'} ${
                              b.book_config?.issue_number_big || '01'
                            }`,
                          imageUrl: b.front_cover_url || DEFAULT_DEMO_COVER,
                          inStore: Boolean(b.in_store),
                          priceDollars: Number(b.price_dollars ?? 4.99)
                        })
                      }
                      className="w-full py-1.5 px-2 rounded-lg bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-wider text-[8.5px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Rocket className="w-3 h-3" /> Deploy
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <CollectablesDeployModal
        item={deployTarget}
        onClose={() => setDeployTarget(null)}
        onDeployed={() => fetchBooks()}
      />
    </div>
  );
};