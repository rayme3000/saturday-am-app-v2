import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Monitor,
  Smartphone,
  Trash2,
  Eye,
  EyeOff,
  Plus,
  ChevronDown,
  ChevronUp,
  User,
  X,
  ArrowUp,
  ArrowDown,
  Crop,
  ArrowRight,
  Calendar,
  Sparkles,
  Loader2,
  CheckCircle2,
  RefreshCw,
  Power,
  Move,
  RotateCcw
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import {
  GraphicAssetLibraryPicker,
  saveGraphicAssetRecord
} from '../Components/GraphicAssetLibraryPicker';
import { invalidateHomeHeroCache } from '../MainViews/HomePage';
import {
  generateAndSaveSeriesHeroPair,
  renderSeriesHeroBannerBlob,
  fetchSeriesHeroRegistry,
  upsertSeriesHeroRegistryEntries,
  DEFAULT_RELEASE_HERO_FRAMING,
  type ReleaseHeroArtFraming,
  type SeriesReleaseHeroRegistry
} from '../seriesHeroSync';

const COUNTRY_CODES = [
  { code: 'US', name: 'United States' }, { code: 'GB', name: 'United Kingdom' }, { code: 'JP', name: 'Japan' },
  { code: 'BR', name: 'Brazil' }, { code: 'CA', name: 'Canada' }, { code: 'MX', name: 'Mexico' }, { code: 'FR', name: 'France' },
  { code: 'DE', name: 'Germany' }, { code: 'IT', name: 'Italy' }, { code: 'ES', name: 'Spain' }, { code: 'KR', name: 'South Korea' },
  { code: 'CN', name: 'China' }, { code: 'TW', name: 'Taiwan' }, { code: 'IN', name: 'India' }, { code: 'ID', name: 'Indonesia' },
  { code: 'PH', name: 'Philippines' }, { code: 'MY', name: 'Malaysia' }, { code: 'SG', name: 'Singapore' }, { code: 'TH', name: 'Thailand' },
  { code: 'VN', name: 'Vietnam' }, { code: 'AU', name: 'Australia' }, { code: 'NZ', name: 'New Zealand' }, { code: 'ZA', name: 'South Africa' },
  { code: 'NG', name: 'Nigeria' }, { code: 'EG', name: 'Egypt' }, { code: 'KE', name: 'Kenya' }, { code: 'GH', name: 'Ghana' },
  { code: 'RU', name: 'Russia' }, { code: 'UA', name: 'Ukraine' }, { code: 'PL', name: 'Poland' }, { code: 'SE', name: 'Sweden' },
  { code: 'NL', name: 'Netherlands' }, { code: 'BE', name: 'Belgium' }, { code: 'CH', name: 'Switzerland' }, { code: 'AT', name: 'Austria' },
  { code: 'NO', name: 'Norway' }, { code: 'FI', name: 'Finland' }, { code: 'DK', name: 'Denmark' },
  { code: 'IE', name: 'Ireland' }, { code: 'PT', name: 'Portugal' }, { code: 'GR', name: 'Greece' }, { code: 'TR', name: 'Turkey' },
  { code: 'SA', name: 'Saudi Arabia' }, { code: 'AE', name: 'United Arab Emirates' }, { code: 'IL', name: 'Israel' }, { code: 'AR', name: 'Argentina' },
  { code: 'CL', name: 'Chile' }, { code: 'CO', name: 'Colombia' }, { code: 'PE', name: 'Peru' }, { code: 'VE', name: 'Venezuela' },
  { code: 'JM', name: 'Jamaica' }, { code: 'PR', name: 'Puerto Rico' }, { code: 'Bahamas', name: 'Bahamas' }, { code: 'HT', name: 'Haiti' },
  { code: 'HN', name: 'Honduras' }, { code: 'HU', name: 'Hungary' }, { code: 'KW', name: 'Kuwait' }, { code: 'QA', name: 'Qatar' }, { code: 'BH', name: 'Bahrain' },
  { code: 'OM', name: 'Oman' }, { code: 'DO', name: 'Dominican Republic' }, { code: 'CR', name: 'Costa Rica' }, { code: 'CU', name: 'Cuba' },
  { code: 'SV', name: 'El Salvador' }, { code: 'PA', name: 'Panama' }, { code: 'MG', name: 'Madagascar' }
].sort((a, b) => a.name.localeCompare(b.name));

const getPatternStyle = (color: string, pattern: string) => {
  const baseColor = color || '#18181b';
  const darkLine = 'rgba(0,0,0,0.15)';
  const lightGlow = 'rgba(0,0,0,0.15)';

  if (pattern === 'dots') return { backgroundColor: baseColor, backgroundImage: `radial-gradient(${darkLine} 1px, transparent 1px)`, backgroundSize: '10px 10px' };
  if (pattern === 'pinstripes') return { backgroundColor: baseColor, backgroundImage: `repeating-linear-gradient(45deg, ${darkLine} 0, ${darkLine} 1px, transparent 1px, transparent 8px)` };
  if (pattern === 'mesh') return { backgroundColor: baseColor, backgroundImage: `linear-gradient(${darkLine} 1px, transparent 1px), linear-gradient(90deg, ${darkLine} 1px, transparent 1px)`, backgroundSize: '14px 14px' };
  if (pattern === 'glow') return { backgroundColor: baseColor, backgroundImage: `radial-gradient(circle at 50% 0%, ${lightGlow} 0%, transparent 70%)` };
  if (pattern === 'cut') return { backgroundColor: baseColor, backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.04) 50%, transparent 50%)` };

  return { backgroundColor: baseColor };
};

const HEIGHT_PRESETS: string[] = [];
for (let ft = 2; ft <= 10; ft++) {
  for (let in_ = 0; in_ <= 11; in_++) {
    HEIGHT_PRESETS.push(`${ft}'${in_}"`);
  }
}

export const SeriesEditor = ({ Dropzone, ThumbnailCropperModal, setIsDirty }: any) => {
  const [targetSeries, setTargetSeries] = useState('new');
  const { seriesList = [] } = useSeriesData();
  const [isSaving, setIsSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  const [bannerCropper, setBannerCropper] = useState<{ isOpen: boolean; device: 'desktop' | 'mobile' } | null>(null);
  const [charCropperOpen, setCharCropperOpen] = useState(false);

  const [existingCreators, setExistingCreators] = useState<any[]>([]);
  const [expandedCharIndex, setExpandedCharIndex] = useState<number | null>(null);
  const [seriesChapters, setSeriesChapters] = useState<any[]>([]);

  const [, setCropFile] = useState<File | null>(null);
  const [cropImageUrl, setCropImageUrl] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<{ charIndex: number; field: string; altIndex?: number } | null>(null);

  // --- SERIES RELEASE HERO BANNER STUDIO + INTERACTIVE DRAG/ZOOM FRAMING STATE ---
  const [seriesHeroRegistry, setSeriesHeroRegistry] = useState<SeriesReleaseHeroRegistry>({});
  const [isBuildingReleaseHero, setIsBuildingReleaseHero] = useState(false);
  const [batchReleaseProgress, setBatchReleaseProgress] = useState<string | null>(null);
  const [releaseHeroMode, setReleaseHeroMode] = useState<'series_release_48h' | 'oneshot_release'>(
    'series_release_48h'
  );

  const [heroFraming, setHeroFraming] = useState<Required<ReleaseHeroArtFraming>>({
    ...DEFAULT_RELEASE_HERO_FRAMING
  });
  const [hasUnsavedFramingTweak, setHasUnsavedFramingTweak] = useState(false);
  const [liveDesktopPreviewUrl, setLiveDesktopPreviewUrl] = useState<string | null>(null);
  const [liveMobilePreviewUrl, setLiveMobilePreviewUrl] = useState<string | null>(null);
  const dragHeroRef = useRef<{
    device: 'desktop' | 'mobile';
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const [formData, setFormData] = useState({
    seriesTitle: '',
    bannerUrl: '',
    logoUrl: '',
    characterUrl: '',
    bannerPositionDesktop: '50% 50%',
    bannerPositionMobile: '50% 50%',
    bannerScaleDesktop: 100,
    bannerScaleMobile: 100,
    characterAlign: 'center',
    characterScale: 140,
    logoScale: 100,
    logoOffset: 16,
    cardColor: '#18181b',
    cardPattern: 'none',
    synopsis: '',
    awards: '',
    hasAwards: false,
    contentRating: 'T',
    creators: [
      {
        id: undefined as any,
        created_at: undefined as any,
        role: 'Creator',
        name: '',
        bio: '',
        flagCode1: '',
        flagCode2: '',
        avatar: '',
        instagram: '',
        twitter: '',
        supportLink: '',
        is_visible: true
      }
    ],
    characters: [] as any[]
  });

  const refreshHeroRegistry = useCallback(async () => {
    try {
      const reg = await fetchSeriesHeroRegistry();
      setSeriesHeroRegistry(reg || {});
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshHeroRegistry();
  }, [refreshHeroRegistry]);

  useEffect(() => {
    const fetchAllCreators = async () => {
      const { data } = await supabase.from('series_creators').select('*');
      if (data) {
        const uniqueCreators: any[] = [];
        const map = new Map();

        for (const c of data) {
          if (c.name) {
            const normalizedName = c.name.trim().toLowerCase();
            if (!map.has(normalizedName)) {
              map.set(normalizedName, true);
              const flags = (c.flag_code || '').split(',');
              uniqueCreators.push({
                name: c.name.trim(),
                role: c.role,
                flagCode1: flags[0]?.trim() || '',
                flagCode2: flags[1]?.trim() || '',
                avatar: c.avatar_url,
                bio: c.bio,
                twitter: c.twitter_url,
                instagram: c.instagram_url,
                supportLink: c.support_url,
                created_at: c.created_at
              });
            }
          }
        }

        uniqueCreators.sort((a, b) => a.name.localeCompare(b.name));
        setExistingCreators(uniqueCreators);
      }
    };
    fetchAllCreators();
  }, []);

  useEffect(() => {
    const fetchSeriesData = async () => {
      setHasUnsavedFramingTweak(false);
      setLiveDesktopPreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setLiveMobilePreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });

      if (targetSeries === 'new') {
        setSeriesChapters([]);
        setReleaseHeroMode('series_release_48h');
        setHeroFraming({ ...DEFAULT_RELEASE_HERO_FRAMING });
        setFormData({
          seriesTitle: '',
          bannerUrl: '',
          logoUrl: '',
          characterUrl: '',
          bannerPositionDesktop: '50% 50%',
          bannerPositionMobile: '50% 50%',
          bannerScaleDesktop: 100,
          bannerScaleMobile: 100,
          characterAlign: 'center',
          characterScale: 140,
          logoScale: 100,
          logoOffset: 16,
          cardColor: '#18181b',
          cardPattern: 'none',
          synopsis: '',
          awards: '',
          hasAwards: false,
          contentRating: 'T',
          creators: [
            {
              id: undefined,
              created_at: undefined,
              role: 'Creator',
              name: '',
              flagCode1: '',
              flagCode2: '',
              avatar: '',
              bio: '',
              instagram: '',
              twitter: '',
              supportLink: '',
              is_visible: true
            }
          ],
          characters: []
        });
      } else {
        const selectedSeries = seriesList.find((s: any) => s.slug === targetSeries);
        if (selectedSeries) {
          const regEntry = seriesHeroRegistry[String(targetSeries).toLowerCase()];
          if (regEntry?.mode) {
            setReleaseHeroMode(regEntry.mode);
          } else {
            setReleaseHeroMode(
              selectedSeries.home_section === 'Completed Runs'
                ? 'oneshot_release'
                : 'series_release_48h'
            );
          }

          setHeroFraming({
            ...DEFAULT_RELEASE_HERO_FRAMING,
            ...(regEntry?.framing || {})
          });

          const { data: creatorData } = await supabase
            .from('series_creators')
            .select('*')
            .eq('series_slug', targetSeries)
            .order('id', { ascending: true });
          const { data: charData } = await supabase
            .from('series_characters')
            .select('*')
            .eq('series_slug', targetSeries)
            .order('id', { ascending: true });
          const { data: chapData } = await supabase
            .from('chapters')
            .select('id, chapter_number, title')
            .eq('series_slug', targetSeries)
            .order('chapter_number', { ascending: true });
          setSeriesChapters(chapData || []);

          let loadedCreators = [];
          if (creatorData && creatorData.length > 0) {
            loadedCreators = creatorData.map(c => {
              const flags = (c.flag_code || '').split(',');
              return {
                id: c.id,
                created_at: c.created_at,
                role: c.role || 'Creator',
                name: c.name || '',
                flagCode1: flags[0]?.trim() || '',
                flagCode2: flags[1]?.trim() || '',
                avatar: c.avatar_url || '',
                bio: c.bio || '',
                twitter: c.twitter_url || '',
                instagram: c.instagram_url || '',
                supportLink: c.support_url || '',
                is_visible: c.is_visible !== false
              };
            });
          } else {
            const flags = (selectedSeries.flag_code || '').split(',');
            loadedCreators = [
              {
                id: undefined,
                created_at: selectedSeries.created_at,
                role: 'Creator',
                name: selectedSeries.creator_name || '',
                flagCode1: flags[0]?.trim() || '',
                flagCode2: flags[1]?.trim() || '',
                avatar: selectedSeries.creator_avatar || '',
                bio: selectedSeries.creator_bio || '',
                twitter: selectedSeries.creator_twitter || '',
                instagram: selectedSeries.creator_instagram || '',
                supportLink: selectedSeries.creator_support_link || '',
                is_visible: true
              }
            ];
          }

          setFormData({
            seriesTitle: selectedSeries.title || '',
            bannerUrl: selectedSeries.cover_url || '',
            bannerPositionDesktop: selectedSeries.banner_position_desktop || '50% 50%',
            bannerPositionMobile: selectedSeries.banner_position_mobile || '50% 50%',
            bannerScaleDesktop: selectedSeries.banner_scale_desktop || 100,
            bannerScaleMobile: selectedSeries.banner_scale_mobile || 100,
            logoUrl: selectedSeries.logo_url || '',
            characterUrl: selectedSeries.character_url || '',
            characterAlign: selectedSeries.character_align || 'center',
            characterScale: selectedSeries.character_scale || 140,
            logoScale: selectedSeries.logo_scale ?? 100,
            logoOffset: selectedSeries.logo_offset ?? 16,
            cardColor: selectedSeries.card_color || '#18181b',
            cardPattern: selectedSeries.card_pattern || 'none',
            synopsis: selectedSeries.synopsis || '',
            awards: selectedSeries.awards || '',
            hasAwards: selectedSeries.has_awards || false,
            contentRating: selectedSeries.content_rating || 'T',
            creators: loadedCreators,
            characters: charData || []
          });
        }
      }
    };
    fetchSeriesData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetSeries, seriesList]);

  // Keep framing synced when seriesHeroRegistry finishes initial load
  useEffect(() => {
    if (targetSeries === 'new' || hasUnsavedFramingTweak) return;
    const regEntry = seriesHeroRegistry[String(targetSeries).toLowerCase()];
    if (regEntry?.framing) {
      setHeroFraming({
        ...DEFAULT_RELEASE_HERO_FRAMING,
        ...regEntry.framing
      });
    }
  }, [seriesHeroRegistry, targetSeries, hasUnsavedFramingTweak]);

  const resolvedCurrentSlug =
    targetSeries !== 'new'
      ? targetSeries
      : formData.seriesTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');

  const currentHeroEntry = resolvedCurrentSlug
    ? seriesHeroRegistry[resolvedCurrentSlug.toLowerCase()]
    : undefined;

  const buildLiveDraftSeriesObject = useCallback(() => {
    const titleClean = formData.seriesTitle.trim();
    const slugToUse =
      targetSeries !== 'new'
        ? targetSeries
        : titleClean
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    const existingObj = seriesList.find((s: any) => s.slug === slugToUse) || {};
    return {
      ...existingObj,
      slug: slugToUse,
      title: titleClean,
      cover_url: formData.bannerUrl || existingObj.cover_url || '',
      logo_url: formData.logoUrl || existingObj.logo_url || '',
      character_url: formData.characterUrl || existingObj.character_url || '',
      creator_name: formData.creators?.[0]?.name || existingObj.creator_name || '',
      home_section:
        releaseHeroMode === 'oneshot_release'
          ? 'Completed Runs'
          : existingObj.home_section || 'Ongoing'
    };
  }, [formData, targetSeries, seriesList, releaseHeroMode]);

  // Live debounced local canvas preview whenever user drags or adjusts zoom/pan sliders!
  useEffect(() => {
    if (!hasUnsavedFramingTweak) return;
    if (!formData.bannerUrl && !formData.characterUrl) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const draftSeries = buildLiveDraftSeriesObject();
      const isOneshot = releaseHeroMode === 'oneshot_release';
      const [pcBlob, mobBlob] = await Promise.all([
        renderSeriesHeroBannerBlob(draftSeries, 'desktop', {
          isOneshot,
          framing: heroFraming
        }),
        renderSeriesHeroBannerBlob(draftSeries, 'mobile', {
          isOneshot,
          framing: heroFraming
        })
      ]);
      if (cancelled) return;
      if (pcBlob) {
        const nextUrl = URL.createObjectURL(pcBlob);
        setLiveDesktopPreviewUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      }
      if (mobBlob) {
        const nextUrl = URL.createObjectURL(mobBlob);
        setLiveMobilePreviewUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      }
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    heroFraming,
    hasUnsavedFramingTweak,
    formData.bannerUrl,
    formData.characterUrl,
    formData.logoUrl,
    releaseHeroMode,
    buildLiveDraftSeriesObject
  ]);

  const updateHeroFramingField = (patch: Partial<ReleaseHeroArtFraming>) => {
    setHeroFraming(prev => ({ ...prev, ...patch }));
    setHasUnsavedFramingTweak(true);
  };

  const handleHeroPreviewPointerDown = (
    device: 'desktop' | 'mobile',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!formData.bannerUrl && !formData.characterUrl) return;
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    dragHeroRef.current = {
      device,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: device === 'desktop' ? heroFraming.pcPanX : heroFraming.mobilePanX,
      origPanY: device === 'desktop' ? heroFraming.pcPanY : heroFraming.mobilePanY
    };
  };

  const handleHeroPreviewPointerMove = (
    device: 'desktop' | 'mobile',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const active = dragHeroRef.current;
    if (!active || active.device !== device) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dxPct = ((e.clientX - active.startX) / rect.width) * 140;
    const dyPct = ((e.clientY - active.startY) / rect.height) * 140;

    // Dragging image right moves focus left (decreases pan%) so the art follows the cursor naturally
    const nextX = Math.max(0, Math.min(100, Math.round(active.origPanX - dxPct)));
    const nextY = Math.max(0, Math.min(100, Math.round(active.origPanY - dyPct)));

    if (device === 'desktop') {
      updateHeroFramingField({ pcPanX: nextX, pcPanY: nextY });
    } else {
      updateHeroFramingField({ mobilePanX: nextX, mobilePanY: nextY });
    }
  };

  const handleHeroPreviewPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragHeroRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    dragHeroRef.current = null;
  };

  const handleAutoBuildCurrentSeriesReleaseHero = async () => {
    const titleClean = formData.seriesTitle.trim();
    if (!titleClean) {
      return alert('Enter a Series Title above before generating its Release Hero Banner.');
    }
    if (!formData.bannerUrl && !formData.characterUrl) {
      return alert('Upload a Series Hero Banner or Character Render above first.');
    }

    const liveDraftSeriesObj = buildLiveDraftSeriesObject();
    const slugToUse = liveDraftSeriesObj.slug;

    setIsBuildingReleaseHero(true);
    try {
      const pair = await generateAndSaveSeriesHeroPair(liveDraftSeriesObj, seriesList, {
        isOneshotOverride: releaseHeroMode === 'oneshot_release',
        framing: heroFraming
      });
      if (!pair) throw new Error('Could not generate PC & Mobile Release Hero pair.');

      const updatedReg = await upsertSeriesHeroRegistryEntries([
        {
          seriesSlug: slugToUse,
          title: titleClean,
          desktopUrl: pair.desktopUrl,
          mobileUrl: pair.mobileUrl,
          mode: releaseHeroMode,
          enabled: true,
          isCustomEdited: true,
          framing: heroFraming,
          updatedAt: new Date().toISOString()
        }
      ]);

      setSeriesHeroRegistry(updatedReg);
      setHasUnsavedFramingTweak(false);
      setLiveDesktopPreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setLiveMobilePreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      invalidateHomeHeroCache();
      window.dispatchEvent(new Event('seriesUpdated'));
      alert(
        `Synced PC (3:1) & Mobile (2:3) Release Hero Banners for "${titleClean}"! They will automatically display on the Homepage Hero Carousel for 24 hours whenever a new chapter drops (${
          releaseHeroMode === 'oneshot_release'
            ? 'One-Shot Wednesday / Debut'
            : '24h New Chapter Auto-Sync'
        }).`
      );
    } catch (err: any) {
      alert('Error generating Release Hero Banner: ' + (err?.message || 'Please try again.'));
    } finally {
      setIsBuildingReleaseHero(false);
    }
  };

  const handleSetCustomReleaseHeroUrl = async (device: 'desktop' | 'mobile', newUrl: string) => {
    const titleClean = formData.seriesTitle.trim();
    if (!titleClean || !resolvedCurrentSlug) {
      return alert('Select a series or enter a Series Title first.');
    }
    const existing = seriesHeroRegistry[resolvedCurrentSlug.toLowerCase()];
    const desktopUrl = device === 'desktop' ? newUrl : existing?.desktopUrl || newUrl;
    const mobileUrl = device === 'mobile' ? newUrl : existing?.mobileUrl || newUrl;

    const updatedReg = await upsertSeriesHeroRegistryEntries([
      {
        seriesSlug: resolvedCurrentSlug,
        title: titleClean,
        desktopUrl,
        mobileUrl,
        mode: releaseHeroMode,
        enabled: existing?.enabled !== false,
        isCustomEdited: true,
        framing: heroFraming,
        updatedAt: new Date().toISOString()
      }
    ]);
    setSeriesHeroRegistry(updatedReg);
    invalidateHomeHeroCache();
    window.dispatchEvent(new Event('seriesUpdated'));

    saveGraphicAssetRecord({
      title: `${titleClean} — ${
        device === 'desktop' ? 'Release PC Hero (3:1)' : 'Release Mobile Hero (2:3)'
      }`,
      category: device === 'desktop' ? 'home_banner_desktop' : 'home_banner_mobile',
      image_url: newUrl
    }).catch(() => {});
  };

  const handleToggleReleaseHeroEnabled = async () => {
    if (!resolvedCurrentSlug || !currentHeroEntry) return;
    const nextEnabled = currentHeroEntry.enabled === false;
    const updatedReg = await upsertSeriesHeroRegistryEntries([
      {
        ...currentHeroEntry,
        seriesSlug: resolvedCurrentSlug,
        mode: releaseHeroMode,
        enabled: nextEnabled,
        updatedAt: new Date().toISOString()
      }
    ]);
    setSeriesHeroRegistry(updatedReg);
    invalidateHomeHeroCache();
    window.dispatchEvent(new Event('seriesUpdated'));
  };

  const handleChangeReleaseHeroMode = async (
    nextMode: 'series_release_48h' | 'oneshot_release'
  ) => {
    setReleaseHeroMode(nextMode);
    if (!resolvedCurrentSlug || !currentHeroEntry) return;
    const updatedReg = await upsertSeriesHeroRegistryEntries([
      {
        ...currentHeroEntry,
        seriesSlug: resolvedCurrentSlug,
        mode: nextMode,
        updatedAt: new Date().toISOString()
      }
    ]);
    setSeriesHeroRegistry(updatedReg);
    invalidateHomeHeroCache();
    window.dispatchEvent(new Event('seriesUpdated'));
  };

  const handleBatchBuildMissingSeriesReleaseHeroes = async () => {
    const latestReg = await fetchSeriesHeroRegistry();
    setSeriesHeroRegistry(latestReg);
    const allVisible = (seriesList || []).filter(
      (s: any) => !s.is_hidden && Boolean(s.cover_url || s.character_url)
    );
    const missing = allVisible.filter((s: any) => {
      const ex = latestReg[String(s.slug || '').toLowerCase()];
      return !ex || !ex.desktopUrl || !ex.mobileUrl;
    });

    if (missing.length === 0) {
      return alert(
        `All ${allVisible.length} visible series already have synced PC & Mobile Release Hero Banners! Select any series above to drag-reposition or customize it.`
      );
    }

    if (
      !window.confirm(
        `Auto-build PC & Mobile Release Hero Banners for ${missing.length} missing series (existing custom banners remain untouched)?`
      )
    ) {
      return;
    }

    setBatchReleaseProgress(`0 / ${missing.length}`);
    try {
      const entriesToSave: any[] = [];
      for (let i = 0; i < missing.length; i++) {
        const s = missing[i];
        setBatchReleaseProgress(`${i + 1} / ${missing.length}: ${s.title}`);
        const uploaded = await generateAndSaveSeriesHeroPair(s, allVisible);
        if (uploaded) {
          entriesToSave.push({
            seriesSlug: s.slug,
            title: s.title || s.slug,
            desktopUrl: uploaded.desktopUrl,
            mobileUrl: uploaded.mobileUrl,
            mode: uploaded.isOneshot ? 'oneshot_release' : 'series_release_48h',
            enabled: true,
            updatedAt: new Date().toISOString()
          });
        }
      }
      if (entriesToSave.length > 0) {
        const updatedReg = await upsertSeriesHeroRegistryEntries(entriesToSave);
        setSeriesHeroRegistry(updatedReg);
        invalidateHomeHeroCache();
        window.dispatchEvent(new Event('seriesUpdated'));
      }
      alert(`Built & synced ${entriesToSave.length} Series Release Hero Banner pairs!`);
    } finally {
      setBatchReleaseProgress(null);
    }
  };

  const handleInputChange = (field: any, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (setIsDirty) setIsDirty(true);
  };

  const handleCharacterChange = (index: number, field: string, value: any) => {
    const newChars = [...formData.characters];
    newChars[index] = { ...newChars[index], [field]: value };
    handleInputChange('characters', newChars);
  };

  const handleAddAltForm = (charIndex: number) => {
    const newChars = [...formData.characters];
    const forms = newChars[charIndex].alt_forms || [];
    newChars[charIndex] = { ...newChars[charIndex], alt_forms: [...forms, { name: '', url: '' }] };
    handleInputChange('characters', newChars);
  };

  const handleAltFormChange = (charIndex: number, altIndex: number, field: string, value: string) => {
    const newChars = [...formData.characters];
    newChars[charIndex].alt_forms[altIndex] = {
      ...newChars[charIndex].alt_forms[altIndex],
      [field]: value
    };
    handleInputChange('characters', newChars);
  };

  const handleRemoveAltForm = (charIndex: number, altIndex: number) => {
    const newChars = [...formData.characters];
    newChars[charIndex].alt_forms.splice(altIndex, 1);
    handleInputChange('characters', newChars);
  };

  const handleAddCharacter = () => {
    handleInputChange('characters', [
      ...formData.characters,
      {
        name: '',
        role_type: 'Hero',
        is_mc: false,
        element: 'AM',
        weapon: '',
        headshot_url: '',
        alt_form_name: '',
        alt_headshot_url: '',
        alt_forms: [],
        age: '',
        height: '',
        location: '',
        ethnicity: '',
        first_appearance: '',
        origin: '',
        powers: '',
        weakness: '',
        is_hidden: false
      }
    ]);
    setExpandedCharIndex(formData.characters.length);
  };

  const moveCharacter = (index: number, direction: 'up' | 'down', e: any) => {
    e.stopPropagation();
    if (direction === 'up' && index > 0) {
      const newChars = [...formData.characters];
      [newChars[index - 1], newChars[index]] = [newChars[index], newChars[index - 1]];
      handleInputChange('characters', newChars);
    } else if (direction === 'down' && index < formData.characters.length - 1) {
      const newChars = [...formData.characters];
      [newChars[index], newChars[index + 1]] = [newChars[index + 1], newChars[index]];
      handleInputChange('characters', newChars);
    }
  };

  const handleBannerCropComplete = (croppedArea: any, _croppedAreaPixels: any, zoom: number) => {
    if (!bannerCropper) return;
    const isDesktop = bannerCropper.device === 'desktop';

    const relativeX =
      croppedArea.width < 100 ? Math.round((croppedArea.x / (100 - croppedArea.width)) * 100) : 50;
    const relativeY =
      croppedArea.height < 100
        ? Math.round((croppedArea.y / (100 - croppedArea.height)) * 100)
        : 50;

    const safeX = Math.min(100, Math.max(0, relativeX));
    const safeY = Math.min(100, Math.max(0, relativeY));
    const newPos = `${safeX}% ${safeY}%`;
    const newScale = Math.round(zoom * 100);

    if (isDesktop) {
      handleInputChange('bannerPositionDesktop', newPos);
      handleInputChange('bannerScaleDesktop', newScale);
    } else {
      handleInputChange('bannerPositionMobile', newPos);
      handleInputChange('bannerScaleMobile', newScale);
    }

    setBannerCropper(null);
  };

  const handleCharCropComplete = (croppedArea: any, _croppedAreaPixels: any, zoom: number) => {
    const relativeY =
      croppedArea.height < 100
        ? Math.round((croppedArea.y / (100 - croppedArea.height)) * 100)
        : 50;

    const align = relativeY < 35 ? 'top' : relativeY > 65 ? 'bottom' : 'center';
    const scale = Math.round(zoom * 140);

    handleInputChange('characterAlign', align);
    handleInputChange('characterScale', scale);
    setCharCropperOpen(false);
  };

  const handleSaveSeries = async () => {
    if (!formData.seriesTitle.trim()) {
      return alert('Please enter a Series Title.');
    }

    setIsSaving(true);
    try {
      const slug = formData.seriesTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const activeSlug = targetSeries === 'new' ? slug : targetSeries;
      const primaryCreator = formData.creators[0];

      const existingSeriesObj = seriesList.find((s: any) => s.slug === activeSlug);
      const preservedHomeSection = existingSeriesObj ? existingSeriesObj.home_section ?? null : null;
      const preservedIsHidden = existingSeriesObj ? Boolean(existingSeriesObj.is_hidden) : true;
      const preservedPublishAt = existingSeriesObj?.publish_at || new Date().toISOString();

      const { error: seriesError } = await supabase.from('series').upsert(
        {
          slug: activeSlug,
          title: formData.seriesTitle,
          synopsis: formData.synopsis,
          cover_url: formData.bannerUrl,
          banner_position_desktop: formData.bannerPositionDesktop,
          banner_position_mobile: formData.bannerPositionMobile,
          banner_scale_desktop: formData.bannerScaleDesktop,
          banner_scale_mobile: formData.bannerScaleMobile,
          logo_url: formData.logoUrl,
          character_url: formData.characterUrl,
          character_align: formData.characterAlign,
          character_scale: formData.characterScale,
          logo_scale: formData.logoScale,
          logo_offset: formData.logoOffset,
          card_color: formData.cardColor,
          card_pattern: formData.cardPattern,
          awards: formData.hasAwards ? formData.awards : null,
          has_awards: formData.hasAwards,
          content_rating: formData.contentRating,
          home_section: preservedHomeSection,
          is_hidden: preservedIsHidden,
          publish_at: preservedPublishAt,
          creator_name: primaryCreator.name,
          flag_code: [primaryCreator.flagCode1, primaryCreator.flagCode2].filter(Boolean).join(','),
          creator_avatar: primaryCreator.avatar,
          creator_bio: primaryCreator.bio,
          creator_twitter: primaryCreator.twitter,
          creator_instagram: primaryCreator.instagram,
          creator_support_link: primaryCreator.supportLink,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'slug' }
      );

      if (seriesError) throw seriesError;

      const { data: prevCreatorRows } = await supabase
        .from('series_creators')
        .select('name, created_at')
        .eq('series_slug', activeSlug);
      const prevCreatorTimeMap = new Map<string, string>();
      (prevCreatorRows || []).forEach((r: any) => {
        if (r.name && r.created_at) {
          prevCreatorTimeMap.set(r.name.trim().toLowerCase(), r.created_at);
        }
      });

      const { error: deleteError } = await supabase
        .from('series_creators')
        .delete()
        .eq('series_slug', activeSlug);
      if (deleteError) throw deleteError;

      const nowIso = new Date().toISOString();
      const { error: insertError } = await supabase.from('series_creators').insert(
        formData.creators.map(c => {
          const cleanLower = (c.name || '').trim().toLowerCase();
          const preservedCreatedAt = c.created_at || prevCreatorTimeMap.get(cleanLower) || nowIso;
          return {
            series_slug: activeSlug,
            role: c.role || 'Creator',
            name: c.name,
            flag_code: [c.flagCode1, c.flagCode2].filter(Boolean).join(','),
            bio: c.bio,
            avatar_url: c.avatar,
            twitter_url: c.twitter,
            instagram_url: c.instagram,
            support_url: c.supportLink,
            is_visible: c.is_visible !== false,
            created_at: preservedCreatedAt
          };
        })
      );
      if (insertError) throw insertError;

      const { data: existingCharRows } = await supabase
        .from('series_characters')
        .select('id, created_at')
        .eq('series_slug', activeSlug);

      const keptCharIds = new Set(
        formData.characters.map((c: any) => c.id).filter(Boolean).map((id: any) => String(id))
      );
      const charIdsToDelete = (existingCharRows || [])
        .map((r: any) => String(r.id))
        .filter((id: string) => !keptCharIds.has(id));

      if (charIdsToDelete.length > 0) {
        const { error: deleteCharError } = await supabase
          .from('series_characters')
          .delete()
          .in('id', charIdsToDelete);
        if (deleteCharError) throw deleteCharError;
      }

      if (formData.characters.length > 0) {
        const existingCharsPayload = formData.characters
          .filter((c: any) => Boolean(c.id))
          .map((c: any) => {
            const { fullbody_url, ...rest } = c;
            return {
              ...rest,
              alt_forms: c.alt_forms || [],
              series_slug: activeSlug,
              created_at: c.created_at || nowIso
            };
          });

        const newCharsPayload = formData.characters
          .filter((c: any) => !c.id)
          .map((c: any) => {
            const { id, fullbody_url, ...rest } = c;
            return {
              ...rest,
              alt_forms: c.alt_forms || [],
              series_slug: activeSlug,
              created_at: nowIso
            };
          });

        if (existingCharsPayload.length > 0) {
          const { error: upsertCharError } = await supabase
            .from('series_characters')
            .upsert(existingCharsPayload, { onConflict: 'id' });
          if (upsertCharError) throw upsertCharError;
        }

        if (newCharsPayload.length > 0) {
          const { error: insertCharError } = await supabase
            .from('series_characters')
            .insert(newCharsPayload);
          if (insertCharError) throw insertCharError;
        }
      }

      window.dispatchEvent(new Event('seriesUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      if (targetSeries === 'new') {
        setTargetSeries(activeSlug);
        alert(
          `SUCCESS! "${formData.seriesTitle}" created as an unpublished draft. You can also auto-build its Homepage Release Hero Banner below before scheduling launch in Release Scheduler!`
        );
      } else {
        alert('SUCCESS! Series details, creators, and characters saved.');
      }
      if (setIsDirty) setIsDirty(false);
    } catch (error: any) {
      console.error('Database Save Error:', error);
      alert(`FAILED TO SAVE! Supabase returned: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSeries = async () => {
    const challenge = window.prompt(
      'Are you sure you want to permanently delete this series? This cannot be undone.\n\nType "DELETE" to confirm:'
    );
    if (challenge?.trim().toUpperCase() !== 'DELETE') {
      return;
    }

    setIsSaving(true);
    try {
      await supabase.from('app_notifications').delete().eq('source_key', `series_${targetSeries}`);
      const { error: creatorErr } = await supabase
        .from('series_creators')
        .delete()
        .eq('series_slug', targetSeries);
      if (creatorErr) throw creatorErr;

      const { error: charErr } = await supabase
        .from('series_characters')
        .delete()
        .eq('series_slug', targetSeries);
      if (charErr) throw charErr;

      const { data: deletedData, error: seriesErr } = await supabase
        .from('series')
        .delete()
        .eq('slug', targetSeries)
        .select();

      if (seriesErr) throw seriesErr;

      if (!deletedData || deletedData.length === 0) {
        throw new Error('Supabase RLS Policy blocked the deletion!');
      }

      window.dispatchEvent(new Event('seriesUpdated'));
      alert('Series permanently deleted!');
      if (setIsDirty) setIsDirty(false);
      window.location.reload();
    } catch (error: any) {
      alert(
        'Failed to delete series:\n\n' +
          error.message +
          '\n\nNote: If this series has Chapters uploaded, you must delete its Chapters in the Chapter Uploader first!'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const activePosition =
    previewDevice === 'desktop' ? formData.bannerPositionDesktop : formData.bannerPositionMobile;
  const activeScale =
    previewDevice === 'desktop' ? formData.bannerScaleDesktop : formData.bannerScaleMobile;

  const handleAutofillCreator = (index: number, selectedName: string) => {
    if (!selectedName) return;
    const found = existingCreators.find(c => c.name === selectedName);
    if (found) {
      const nc = [...formData.creators];
      nc[index] = { ...nc[index], ...found, role: nc[index].role || found.role || 'Creator' };
      handleInputChange('creators', nc);
    }
  };

  const shownDesktopHeroUrl = liveDesktopPreviewUrl || currentHeroEntry?.desktopUrl || '';
  const shownMobileHeroUrl = liveMobilePreviewUrl || currentHeroEntry?.mobileUrl || '';

  return (
    <div className="space-y-6 animate-fade-in-up pb-32 relative">
      {/* 1. Character Headshot Crop Modal */}
      <input
        type="file"
        id="headshot-upload"
        accept="image/*"
        className="hidden"
        onChange={e => {
          if (e.target.files && e.target.files[0] && cropTarget !== null) {
            const file = e.target.files[0];
            setCropFile(file);
            setCropImageUrl(URL.createObjectURL(file));
            e.target.value = '';
          }
        }}
      />

      {cropImageUrl && ThumbnailCropperModal && (
        <ThumbnailCropperModal
          imageUrl={cropImageUrl}
          aspect={1}
          title="Crop Character Headshot (1:1)"
          uploadFolder="characters/headshots"
          onCropComplete={(newUrl: any) => {
            if (cropTarget) {
              if (cropTarget.field === 'alt_forms' && cropTarget.altIndex !== undefined) {
                const newChars = [...formData.characters];
                newChars[cropTarget.charIndex].alt_forms[cropTarget.altIndex].url = newUrl;
                handleInputChange('characters', newChars);
              } else {
                handleCharacterChange(cropTarget.charIndex, cropTarget.field, newUrl);
              }
            }
            setCropImageUrl(null);
            setCropTarget(null);
          }}
          onCancel={() => {
            setCropImageUrl(null);
            setCropTarget(null);
          }}
        />
      )}

      {/* 2. Visual Drag/Zoom Crop Window for Detail Page Hero Banner */}
      {bannerCropper && bannerCropper.isOpen && formData.bannerUrl && ThumbnailCropperModal && (
        <ThumbnailCropperModal
          imageUrl={formData.bannerUrl}
          aspect={bannerCropper.device === 'desktop' ? 21 / 9 : 4 / 5}
          title={`Crop & Position ${
            bannerCropper.device === 'desktop' ? 'Desktop Banner (21:9)' : 'Mobile Banner (4:5)'
          }`}
          onCropAreaComplete={handleBannerCropComplete}
          onCancel={() => setBannerCropper(null)}
        />
      )}

      {/* 3. Visual Drag/Zoom Crop Window for Character Render (2:3 Cutout) */}
      {charCropperOpen && formData.characterUrl && ThumbnailCropperModal && (
        <ThumbnailCropperModal
          imageUrl={formData.characterUrl}
          aspect={2 / 3}
          title="Crop Character Render (2:3 Cutout)"
          onCropAreaComplete={handleCharCropComplete}
          onCancel={() => setCharCropperOpen(false)}
        />
      )}

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1">
          <label className="block text-[10px] font-bold text-[#fe9a00] uppercase mb-2">
            Select Series to Edit (Content, Release Hero Banner, Creators &amp; Characters)
          </label>
          <select
            value={targetSeries}
            onChange={e => setTargetSeries(e.target.value)}
            className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-sm"
          >
            <option value="new">+ CREATE NEW SERIES</option>
            {seriesList.map((s: any) => (
              <option key={s.id} value={s.slug}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => document.getElementById('release-scheduler-tab-trigger')?.click()}
            className="px-4 py-3 bg-black border border-zinc-700 hover:border-[#fe9a00] text-zinc-300 hover:text-[#fe9a00] rounded font-bold uppercase text-[10px] tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Manage publishing, visibility, Completed Runs & release dates in Release Scheduler"
          >
            <Calendar className="w-3.5 h-3.5" /> Publishing &amp; Schedule{' '}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {targetSeries !== 'new' && (
            <button
              onClick={handleDeleteSeries}
              disabled={isSaving}
              className={`px-5 py-3 border rounded font-bold uppercase text-[10px] tracking-widest transition-colors cursor-pointer ${
                isSaving
                  ? 'bg-zinc-800 text-zinc-500 border-zinc-700 cursor-not-allowed'
                  : 'bg-red-900/20 text-red-500 border-red-900 hover:bg-red-500 hover:text-white'
              }`}
            >
              {isSaving ? 'Deleting...' : 'Delete'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-zinc-800 pb-6">
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-[#fe9a00] uppercase mb-2">
              Series Title
            </label>
            <input
              type="text"
              value={formData.seriesTitle}
              onChange={e => handleInputChange('seriesTitle', e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-lg font-bold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
              Content Rating
            </label>
            <select
              value={formData.contentRating}
              onChange={e => handleInputChange('contentRating', e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-sm focus:border-[#fe9a00] transition-colors"
            >
              <option value="E">E / All Ages</option>
              <option value="Y">Y / Youth (10+)</option>
              <option value="T">T / Teen (13+)</option>
              <option value="OT">OT / Older Teen (16+)</option>
              <option value="M">M / Mature (18+)</option>
            </select>
          </div>
        </div>

        {/* SERIES DETAIL PAGE HERO BANNER SECTION */}
        <div className="border-b border-zinc-800 pb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-[#fe9a00] uppercase text-xs">
              Series Detail Page Banner Art
            </h3>
            {formData.bannerUrl && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Remove this Banner?')) handleInputChange('bannerUrl', '');
                }}
                className="text-[10px] font-bold text-red-500 hover:text-red-400 uppercase tracking-widest flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Remove Banner
              </button>
            )}
          </div>

          <Dropzone
            label={formData.bannerUrl ? 'Replace Banner' : '+ Add Banner'}
            height="p-6"
            folderPath="series-banners"
            onUploadComplete={(url: any) => handleInputChange('bannerUrl', url)}
          />

          {formData.bannerUrl && (
            <div className="mt-6 bg-black p-4 sm:p-6 rounded-xl border border-zinc-800 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <div className="flex items-center gap-2">
                  <Crop className="w-4 h-4 text-[#fe9a00]" />
                  <span className="text-[11px] font-black text-white uppercase tracking-wider">
                    Crop &amp; Position Framing (Series Page Header)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded border border-zinc-700">
                    <button
                      onClick={() => setPreviewDevice('desktop')}
                      type="button"
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer ${
                        previewDevice === 'desktop'
                          ? 'bg-[#fe9a00] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Monitor className="w-3 h-3" /> Desktop
                    </button>
                    <button
                      onClick={() => setPreviewDevice('mobile')}
                      type="button"
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer ${
                        previewDevice === 'mobile'
                          ? 'bg-[#fe9a00] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-3 h-3" /> Mobile
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center bg-zinc-900/60 rounded-xl p-4 sm:p-8 border border-zinc-800">
                <div
                  onClick={() => setBannerCropper({ isOpen: true, device: previewDevice })}
                  title="Click to open crop window"
                  className={`relative overflow-hidden bg-black border-2 border-zinc-700 shadow-2xl transition-all duration-300 cursor-pointer group ${
                    previewDevice === 'desktop'
                      ? 'w-full aspect-[21/9] sm:aspect-[3/1] rounded-xl'
                      : 'w-[200px] sm:w-[240px] aspect-[4/5] rounded-3xl'
                  }`}
                >
                  <img
                    src={formData.bannerUrl}
                    alt="Banner Preview"
                    className="w-full h-full object-cover transition-all duration-300 pointer-events-none"
                    style={{
                      objectPosition: activePosition,
                      transform: `scale(${activeScale / 100})`,
                      transformOrigin: activePosition
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity backdrop-blur-[2px]">
                    <div className="w-12 h-12 rounded-full bg-[#fe9a00] text-black flex items-center justify-center shadow-xl">
                      <Crop className="w-6 h-6" />
                    </div>
                    <span className="bg-black/90 border border-zinc-700 text-white px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-widest">
                      Click to Adjust {previewDevice === 'desktop' ? 'Desktop (21:9)' : 'Mobile (4:5)'} Framing
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setBannerCropper({ isOpen: true, device: previewDevice })}
                  className="mt-6 flex items-center gap-2 bg-[#fe9a00] hover:bg-white text-black px-6 py-3 rounded-full font-black text-xs uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
                >
                  <Crop className="w-4 h-4" /> Open {previewDevice === 'desktop' ? 'Desktop' : 'Mobile'} Crop Window
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 border-b border-zinc-800 pb-6">
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
              Card Background Color
            </label>
            <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-700 rounded p-2">
              <input
                type="color"
                value={formData.cardColor}
                onChange={e => handleInputChange('cardColor', e.target.value)}
                className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
              />
              <span className="text-xs text-white font-mono uppercase">{formData.cardColor}</span>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {['#18181b', '#fe9a00', '#dc2626', '#3b82f6', '#16a34a', '#a855f7', '#4f46e5', '#db2777'].map(
                color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleInputChange('cardColor', color)}
                    className="w-5 h-5 rounded-full border border-white/20 hover:scale-110 transition-transform shadow-sm cursor-pointer"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                )
              )}
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
              Card Pattern
            </label>
            <select
              value={formData.cardPattern}
              onChange={e => handleInputChange('cardPattern', e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs focus:border-[#fe9a00]"
            >
              <option value="none">Solid Color (None)</option>
              <option value="dots">Micro Dots</option>
              <option value="pinstripes">Subtle Pinstripes</option>
              <option value="mesh">Fine Mesh</option>
              <option value="glow">Top Glow Aura</option>
              <option value="cut">Diagonal Cut</option>
            </select>
          </div>
        </div>

        {/* LOGO & CHARACTER RENDER SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-zinc-800 pb-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-[#fe9a00] uppercase text-xs">Logo</h3>
              {formData.logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Remove this Logo?')) handleInputChange('logoUrl', '');
                  }}
                  className="text-[10px] font-bold text-red-500 hover:text-red-400 uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Remove Logo
                </button>
              )}
            </div>

            {formData.logoUrl && (
              <img
                src={formData.logoUrl}
                className="h-16 mb-3 bg-black p-2 rounded object-contain border border-zinc-800"
                alt="Logo"
              />
            )}

            <Dropzone
              label={formData.logoUrl ? 'Replace Logo' : '+ Add Logo'}
              folderPath="series-logos"
              onUploadComplete={(url: any) => handleInputChange('logoUrl', url)}
            />

            <div className="flex gap-4 w-full mt-2">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
                  Zoom ({formData.logoScale ?? 100}%)
                </label>
                <input
                  type="range"
                  min="30"
                  max="200"
                  value={formData.logoScale ?? 100}
                  onChange={e => handleInputChange('logoScale', parseInt(e.target.value))}
                  className="w-full accent-[#fe9a00] cursor-pointer"
                />
              </div>
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">
                  Placement ({formData.logoOffset ?? 16}px)
                </label>
                <input
                  type="range"
                  min="0"
                  max="150"
                  value={formData.logoOffset ?? 16}
                  onChange={e => handleInputChange('logoOffset', parseInt(e.target.value))}
                  className="w-full accent-[#fe9a00] cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-[#fe9a00] uppercase text-xs">Character Render</h3>
              <div className="flex items-center gap-2">
                {formData.characterUrl && (
                  <button
                    type="button"
                    onClick={() => setCharCropperOpen(true)}
                    className="text-[9px] font-black uppercase tracking-widest bg-[#fe9a00] text-black px-2.5 py-1 rounded flex items-center gap-1 hover:bg-white transition-colors cursor-pointer"
                  >
                    <Crop className="w-3 h-3" /> Crop Window
                  </button>
                )}
                {formData.characterUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Remove this Render?')) handleInputChange('characterUrl', '');
                    }}
                    className="text-[10px] font-bold text-red-500 hover:text-red-400 uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="flex-1 flex flex-col gap-3">
                <Dropzone
                  label={formData.characterUrl ? 'Replace Character' : '+ Add Character'}
                  folderPath="series-characters"
                  onUploadComplete={(url: any) => handleInputChange('characterUrl', url)}
                />
                {formData.characterUrl && (
                  <button
                    type="button"
                    onClick={() => setCharCropperOpen(true)}
                    className="w-full py-3.5 bg-zinc-800 hover:bg-[#fe9a00] hover:text-black text-white font-black uppercase tracking-widest text-[10px] rounded-lg transition-all flex items-center justify-center gap-2 border border-zinc-700 hover:border-[#fe9a00] cursor-pointer"
                  >
                    <Crop className="w-4 h-4" /> Open Character Crop Window (2:3)
                  </button>
                )}
              </div>

              {formData.characterUrl && (
                <div className="w-28 sm:w-36 flex-shrink-0 flex flex-col items-center">
                  <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 self-start">
                    Live Card Preview
                  </span>
                  <div
                    onClick={() => setCharCropperOpen(true)}
                    className="w-full relative overflow-hidden rounded-lg aspect-[2/3] border border-zinc-800 shadow-xl group/charpreview cursor-pointer"
                    style={getPatternStyle(formData.cardColor, formData.cardPattern)}
                    title="Click to adjust character crop"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-transparent to-black/60 z-0" />

                    <img
                      src={formData.characterUrl}
                      alt="Preview"
                      className={`absolute left-1/2 -translate-x-1/2 max-w-none object-contain z-10 transition-all duration-300 pointer-events-none ${
                        formData.characterAlign === 'top'
                          ? 'top-0'
                          : formData.characterAlign === 'center'
                          ? 'top-1/2 -translate-y-1/2'
                          : 'bottom-0'
                      }`}
                      style={{ width: `${formData.characterScale || 140}%`, height: '120%' }}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-t from-black via-black/80 to-transparent z-20 pointer-events-none" />

                    {formData.logoUrl && (
                      <div
                        className="absolute left-0 right-0 flex justify-center z-30 px-2 transition-all duration-300 pointer-events-none"
                        style={{ bottom: `${formData.logoOffset ?? 16}px` }}
                      >
                        <img
                          src={formData.logoUrl}
                          alt="Logo"
                          className="max-h-24 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
                          style={{ width: `${formData.logoScale ?? 100}%` }}
                        />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/70 z-40 opacity-0 group-hover/charpreview:opacity-100 flex flex-col items-center justify-center gap-1.5 transition-opacity backdrop-blur-sm">
                      <Crop className="w-5 h-5 text-[#fe9a00]" />
                      <span className="text-[9px] font-black text-white uppercase tracking-widest text-center px-1">
                        Adjust Crop
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===================================================================
            SERIES RELEASE HERO BANNER STUDIO (WITH INTERACTIVE DRAG & ZOOM!)
            Auto-displays for 24h on New Chapter Drops or One-Shot Wednesdays
        =================================================================== */}
        <div className="bg-gradient-to-r from-zinc-950 via-black to-amber-950/25 border-2 border-[#fe9a00]/75 rounded-2xl p-5 space-y-4 shadow-[0_0_25px_rgba(254,154,0,0.14)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 fill-[#fe9a00]" /> Homepage Series Release Hero Banner (Auto-Syncs w/ Release Scheduler)
                </span>
                {hasUnsavedFramingTweak ? (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-[#fe9a00] text-[#fe9a00] text-[8.5px] font-black uppercase animate-pulse">
                    Unsaved Framing Tweak — Click Save &amp; Sync Hero Pair →
                  </span>
                ) : currentHeroEntry?.desktopUrl ? (
                  <span
                    className={`px-2 py-0.5 rounded text-[8.5px] font-black uppercase ${
                      currentHeroEntry.enabled !== false
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                    }`}
                  >
                    {currentHeroEntry.enabled !== false ? '✓ Synced in Cloud Registry' : 'Paused'}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300 text-[8.5px] font-black uppercase">
                    Not Built Yet
                  </span>
                )}
              </div>
              <p className="text-[11px] font-bold text-zinc-400 mt-1">
                <strong className="text-amber-300">Drag directly on either preview</strong> (or use the Pan/Zoom sliders below) to reposition the art inside the Desktop (`3:1`) or Mobile (`2:3`) frame, then click <strong className="text-white">Save &amp; Rebuild Release Hero Pair</strong>!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {currentHeroEntry && (
                <button
                  type="button"
                  onClick={handleToggleReleaseHeroEnabled}
                  className={`px-3 py-2 rounded-xl text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 border cursor-pointer ${
                    currentHeroEntry.enabled !== false
                      ? 'bg-zinc-900 hover:bg-red-950 text-zinc-300 hover:text-red-300 border-zinc-700'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-400'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {currentHeroEntry.enabled !== false ? 'Pause Auto-Hero' : 'Enable Auto-Hero'}
                </button>
              )}

              <button
                type="button"
                disabled={isBuildingReleaseHero || Boolean(batchReleaseProgress)}
                onClick={handleAutoBuildCurrentSeriesReleaseHero}
                className={`px-4 py-2.5 rounded-xl font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(254,154,0,0.35)] disabled:opacity-45 ${
                  hasUnsavedFramingTweak
                    ? 'bg-emerald-400 hover:bg-white text-black ring-2 ring-white'
                    : 'bg-[#fe9a00] hover:bg-white text-black'
                }`}
              >
                {isBuildingReleaseHero ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving &amp; Building...
                  </>
                ) : hasUnsavedFramingTweak ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Save &amp; Rebuild Release Hero Pair
                  </>
                ) : currentHeroEntry?.desktopUrl ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" /> Rebuild Release Hero Pair
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 fill-black" /> + Auto-Build Release Hero Pair
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Release Trigger Mode Selector + Batch Missing Sync */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">
                Homepage Auto-Display Trigger:
              </span>
              <button
                type="button"
                onClick={() => handleChangeReleaseHeroMode('series_release_48h')}
                className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase border cursor-pointer ${
                  releaseHeroMode === 'series_release_48h'
                    ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                }`}
              >
                ⚡ 24h New Chapter Drop (Auto-Clears Next Day)
              </button>
              <button
                type="button"
                onClick={() => handleChangeReleaseHeroMode('oneshot_release')}
                className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase border cursor-pointer ${
                  releaseHeroMode === 'oneshot_release'
                    ? 'bg-purple-400 text-black border-purple-300'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                }`}
              >
                🌟 One-Shot Wednesday / Debut Feature
              </button>
            </div>

            <button
              type="button"
              disabled={Boolean(batchReleaseProgress)}
              onClick={handleBatchBuildMissingSeriesReleaseHeroes}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[9px] font-black uppercase text-amber-300 cursor-pointer shrink-0"
            >
              {batchReleaseProgress
                ? `Syncing ${batchReleaseProgress}...`
                : `🛡️ Batch-Build Missing Series (${Object.keys(seriesHeroRegistry).length} Synced)`}
            </button>
          </div>

          {/* Interactive Drag-to-Position Previews + Pan/Zoom Sliders for PC (3:1) & Mobile (2:3) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1 items-start">
            {/* DESKTOP (3:1) PREVIEW + FRAMING CONTROLS */}
            <div className="lg:col-span-7 bg-black border border-zinc-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-[#fe9a00]" /> Desktop Release Hero (3:1 • 1800×600)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[8.5px] font-black uppercase text-[#fe9a00] flex items-center gap-1">
                    <Move className="w-3 h-3" /> Drag Art to Position
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateHeroFramingField({
                        pcPanX: DEFAULT_RELEASE_HERO_FRAMING.pcPanX,
                        pcPanY: DEFAULT_RELEASE_HERO_FRAMING.pcPanY,
                        pcZoom: DEFAULT_RELEASE_HERO_FRAMING.pcZoom
                      })
                    }
                    className="text-[8.5px] font-black uppercase text-zinc-400 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" /> Reset
                  </button>
                </div>
              </div>

              {shownDesktopHeroUrl ? (
                <div
                  onPointerDown={e => handleHeroPreviewPointerDown('desktop', e)}
                  onPointerMove={e => handleHeroPreviewPointerMove('desktop', e)}
                  onPointerUp={handleHeroPreviewPointerUp}
                  onPointerCancel={handleHeroPreviewPointerUp}
                  style={{ touchAction: 'none' }}
                  title="Drag left/right/up/down to reposition Desktop artwork"
                  className="relative w-full aspect-[3/1] rounded-lg border border-zinc-700 hover:border-[#fe9a00] overflow-hidden cursor-grab active:cursor-grabbing select-none group"
                >
                  <img
                    src={shownDesktopHeroUrl}
                    alt="Desktop Release Hero"
                    draggable={false}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/80 border border-zinc-700 text-[8px] font-black uppercase text-amber-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    ✋ Drag to Pan • X:{heroFraming.pcPanX}% Y:{heroFraming.pcPanY}%
                  </span>
                </div>
              ) : (
                <div className="w-full aspect-[3/1] rounded-lg border border-dashed border-zinc-800 bg-zinc-950 flex items-center justify-center text-[10px] font-bold text-zinc-500 px-4 text-center">
                  Click &ldquo;+ Auto-Build Release Hero Pair&rdquo; above (or tweak a slider below) to preview Desktop 3:1
                </div>
              )}

              {/* Desktop Fine-Tune Sliders */}
              <div className="grid grid-cols-3 gap-2.5 bg-zinc-950 border border-zinc-800/90 rounded-lg p-2.5">
                <div>
                  <div className="flex justify-between text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    <span>Pan X</span>
                    <span className="text-[#fe9a00]">{heroFraming.pcPanX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={heroFraming.pcPanX}
                    onChange={e => updateHeroFramingField({ pcPanX: Number(e.target.value) })}
                    className="w-full accent-[#fe9a00] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    <span>Pan Y</span>
                    <span className="text-[#fe9a00]">{heroFraming.pcPanY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={heroFraming.pcPanY}
                    onChange={e => updateHeroFramingField({ pcPanY: Number(e.target.value) })}
                    className="w-full accent-[#fe9a00] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                    <span>Zoom</span>
                    <span className="text-[#fe9a00]">{heroFraming.pcZoom}%</span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={220}
                    value={heroFraming.pcZoom}
                    onChange={e => updateHeroFramingField({ pcZoom: Number(e.target.value) })}
                    className="w-full accent-[#fe9a00] cursor-pointer"
                  />
                </div>
              </div>

              <GraphicAssetLibraryPicker
                defaultCategory="home_banner_desktop"
                buttonLabel="Choose Custom PC Hero from Graphic Library"
                compact
                currentUrl={currentHeroEntry?.desktopUrl}
                onSelect={url => handleSetCustomReleaseHeroUrl('desktop', url)}
              />
              <Dropzone
                label={
                  currentHeroEntry?.desktopUrl
                    ? 'Upload Custom PC Release Hero (3:1)'
                    : '+ Upload Custom PC Release Hero (3:1)'
                }
                height="p-2.5"
                folderPath="hero-banners"
                onUploadComplete={(url: string) => handleSetCustomReleaseHeroUrl('desktop', url)}
              />
            </div>

            {/* MOBILE (2:3) PREVIEW + INTERACTIVE DRAG & ZOOM CONTROLS */}
            <div className="lg:col-span-5 bg-black border border-zinc-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#fe9a00]" /> Mobile Release Hero (2:3 • 900×1350)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[8.5px] font-black uppercase text-[#fe9a00] flex items-center gap-1">
                    <Move className="w-3 h-3" /> Drag Art
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateHeroFramingField({
                        mobilePanX: DEFAULT_RELEASE_HERO_FRAMING.mobilePanX,
                        mobilePanY: DEFAULT_RELEASE_HERO_FRAMING.mobilePanY,
                        mobileZoom: DEFAULT_RELEASE_HERO_FRAMING.mobileZoom,
                        forceCoverOnlyOnMobile: false
                      })
                    }
                    className="text-[8.5px] font-black uppercase text-zinc-400 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" /> Reset
                  </button>
                </div>
              </div>

              {shownMobileHeroUrl ? (
                <div
                  onPointerDown={e => handleHeroPreviewPointerDown('mobile', e)}
                  onPointerMove={e => handleHeroPreviewPointerMove('mobile', e)}
                  onPointerUp={handleHeroPreviewPointerUp}
                  onPointerCancel={handleHeroPreviewPointerUp}
                  style={{ touchAction: 'none' }}
                  title="Drag left/right/up/down to bring characters cleanly into the Mobile frame"
                  className="relative w-44 sm:w-48 aspect-[2/3] rounded-xl border border-zinc-700 hover:border-[#fe9a00] overflow-hidden mx-auto cursor-grab active:cursor-grabbing select-none group shadow-xl"
                >
                  <img
                    src={shownMobileHeroUrl}
                    alt="Mobile Release Hero"
                    draggable={false}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                  <span className="absolute top-2 inset-x-2 py-0.5 rounded bg-black/85 border border-zinc-700 text-[7.5px] font-black uppercase text-amber-300 text-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    ✋ Drag Art • X:{heroFraming.mobilePanX}% Y:{heroFraming.mobilePanY}%
                  </span>
                </div>
              ) : (
                <div className="w-40 aspect-[2/3] rounded-xl border border-dashed border-zinc-800 bg-zinc-950 flex items-center justify-center text-[9px] font-bold text-zinc-500 px-3 text-center mx-auto">
                  2:3 Mobile Release Hero
                </div>
              )}

              {/* Mobile Fine-Tune Pan/Zoom Sliders + Cover-Only Toggle */}
              <div className="bg-zinc-950 border border-zinc-800/90 rounded-lg p-2.5 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                      <span>Pan X</span>
                      <span className="text-[#fe9a00]">{heroFraming.mobilePanX}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={heroFraming.mobilePanX}
                      onChange={e =>
                        updateHeroFramingField({ mobilePanX: Number(e.target.value) })
                      }
                      className="w-full accent-[#fe9a00] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                      <span>Pan Y</span>
                      <span className="text-[#fe9a00]">{heroFraming.mobilePanY}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={heroFraming.mobilePanY}
                      onChange={e =>
                        updateHeroFramingField({ mobilePanY: Number(e.target.value) })
                      }
                      className="w-full accent-[#fe9a00] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                      <span>Zoom</span>
                      <span className="text-[#fe9a00]">{heroFraming.mobileZoom}%</span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={220}
                      value={heroFraming.mobileZoom}
                      onChange={e =>
                        updateHeroFramingField({ mobileZoom: Number(e.target.value) })
                      }
                      className="w-full accent-[#fe9a00] cursor-pointer"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/80 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer">
                  <span>Use Banner Art Only (Skip Character Cutout Overlay)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(heroFraming.forceCoverOnlyOnMobile)}
                    onChange={e =>
                      updateHeroFramingField({ forceCoverOnlyOnMobile: e.target.checked })
                    }
                    className="accent-[#fe9a00] w-3.5 h-3.5 cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <GraphicAssetLibraryPicker
                  defaultCategory="home_banner_mobile"
                  buttonLabel="Choose Mobile Hero from Library"
                  compact
                  currentUrl={currentHeroEntry?.mobileUrl}
                  onSelect={url => handleSetCustomReleaseHeroUrl('mobile', url)}
                />
                <Dropzone
                  label={
                    currentHeroEntry?.mobileUrl
                      ? 'Upload Custom Mobile (2:3)'
                      : '+ Upload Mobile (2:3)'
                  }
                  height="p-2.5"
                  folderPath="hero-banners"
                  onUploadComplete={(url: string) => handleSetCustomReleaseHeroUrl('mobile', url)}
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-2">Synopsis</label>
          <textarea
            rows={3}
            value={formData.synopsis}
            onChange={e => handleInputChange('synopsis', e.target.value)}
            className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-sm"
          />
        </div>

        <div className="bg-black p-4 rounded border border-zinc-800 space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.hasAwards}
              onChange={e => handleInputChange('hasAwards', e.target.checked)}
              className="accent-[#fe9a00] w-4 h-4 cursor-pointer"
            />
            <label className="text-[10px] font-bold text-white uppercase tracking-widest">
              Enable Awards
            </label>
          </div>
          {formData.hasAwards && (
            <input
              type="text"
              placeholder="e.g., 2025 Bronze Award Winner"
              value={formData.awards || ''}
              onChange={e => handleInputChange('awards', e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
            />
          )}
        </div>

        <div className="border-t border-zinc-800 pt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-[#fe9a00] uppercase text-xs tracking-widest">Creators</h3>
            <div className="flex items-center gap-2">
              {formData.creators.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const nc = [...formData.creators];
                    const temp = nc[0];
                    nc[0] = nc[1];
                    nc[1] = temp;
                    handleInputChange('creators', nc);
                  }}
                  className="text-[10px] font-bold tracking-widest uppercase bg-zinc-800 px-3 py-2 rounded hover:bg-[#fe9a00] hover:text-black transition-colors cursor-pointer"
                >
                  Swap Order
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (
                    formData.creators.length > 1 &&
                    !window.confirm('Are you sure you want to remove this co-creator?')
                  )
                    return;
                  const nc =
                    formData.creators.length > 1
                      ? [formData.creators[0]]
                      : [
                          ...formData.creators,
                          {
                            id: undefined,
                            created_at: undefined,
                            role: 'Co-creator',
                            name: '',
                            bio: '',
                            flagCode1: '',
                            flagCode2: '',
                            avatar: '',
                            instagram: '',
                            twitter: '',
                            supportLink: '',
                            is_visible: true
                          }
                        ];
                  handleInputChange('creators', nc);
                }}
                className="text-[10px] font-bold tracking-widest uppercase bg-zinc-800 px-3 py-2 rounded hover:bg-[#fe9a00] hover:text-black transition-colors cursor-pointer"
              >
                {formData.creators.length > 1 ? '- Remove Co-creator' : '+ Add Co-creator'}
              </button>
            </div>
          </div>

          <div className={`grid ${formData.creators.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-6`}>
            {formData.creators.map((c, i) => {
              const isCustomFlag1 =
                c.flagCode1 && !COUNTRY_CODES.some(cc => cc.code === c.flagCode1);
              const selectValue1 = isCustomFlag1 ? 'OTHER' : c.flagCode1;

              const isCustomFlag2 =
                c.flagCode2 && !COUNTRY_CODES.some(cc => cc.code === c.flagCode2);
              const selectValue2 = isCustomFlag2 ? 'OTHER' : c.flagCode2;

              return (
                <div key={i} className="bg-black p-4 rounded border border-zinc-800 space-y-4 relative">
                  <div className="flex items-center justify-between bg-zinc-900 p-2.5 rounded border border-zinc-700 mb-2">
                    <div>
                      <span className="text-[10px] font-black text-white uppercase tracking-wider block">
                        Creator Visibility
                      </span>
                      <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                        Show in Creators Roster &amp; Bingo
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nc = [...formData.creators];
                        nc[i].is_visible = nc[i].is_visible === false ? true : false;
                        handleInputChange('creators', nc);
                      }}
                      className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                        c.is_visible !== false
                          ? 'bg-green-900/30 text-green-400 border border-green-800/60 hover:bg-green-900/50'
                          : 'bg-red-900/30 text-red-400 border border-red-800/60 hover:bg-red-900/50'
                      }`}
                    >
                      {c.is_visible !== false ? (
                        <>
                          <Eye className="w-3 h-3" /> Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" /> Hidden
                        </>
                      )}
                    </button>
                  </div>

                  <select
                    className="w-full bg-black border border-[#fe9a00]/30 text-[#fe9a00] rounded p-2 text-[10px] font-bold uppercase tracking-widest cursor-pointer"
                    onChange={e => handleAutofillCreator(i, e.target.value)}
                    value=""
                  >
                    <option value="" disabled>
                      -- Quick Fill: Select Existing Creator --
                    </option>
                    {existingCreators.map(ec => (
                      <option key={ec.name} value={ec.name} className="text-white bg-zinc-900">
                        {ec.name}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder="Role (e.g., Creator)"
                      value={c.role}
                      onChange={e => {
                        const nc = [...formData.creators];
                        nc[i].role = e.target.value;
                        handleInputChange('creators', nc);
                      }}
                      className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={c.name}
                      onChange={e => {
                        const nc = [...formData.creators];
                        nc[i].name = e.target.value;
                        handleInputChange('creators', nc);
                      }}
                      className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                    />

                    <div className="flex gap-2">
                      <select
                        value={selectValue1}
                        onChange={e => {
                          const nc = [...formData.creators];
                          nc[i].flagCode1 =
                            e.target.value === 'OTHER'
                              ? isCustomFlag1
                                ? c.flagCode1
                                : ''
                              : e.target.value;
                          handleInputChange('creators', nc);
                        }}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs focus:border-[#fe9a00] cursor-pointer"
                      >
                        <option value="">-- Flag 1 --</option>
                        {COUNTRY_CODES.map(country => (
                          <option key={country.code} value={country.code}>
                            {country.name}
                          </option>
                        ))}
                        <option value="OTHER">Other (Enter Code)</option>
                      </select>

                      {(isCustomFlag1 || selectValue1 === 'OTHER') && (
                        <input
                          type="text"
                          placeholder="Code"
                          maxLength={2}
                          value={c.flagCode1}
                          onChange={e => {
                            const nc = [...formData.creators];
                            nc[i].flagCode1 = e.target.value.toUpperCase();
                            handleInputChange('creators', nc);
                          }}
                          className="w-12 text-center bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs font-black focus:border-[#fe9a00]"
                        />
                      )}
                    </div>

                    <div className="flex gap-2">
                      <select
                        value={selectValue2}
                        onChange={e => {
                          const nc = [...formData.creators];
                          nc[i].flagCode2 =
                            e.target.value === 'OTHER'
                              ? isCustomFlag2
                                ? c.flagCode2
                                : ''
                              : e.target.value;
                          handleInputChange('creators', nc);
                        }}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs focus:border-[#fe9a00] cursor-pointer"
                      >
                        <option value="">-- Flag 2 (Opt) --</option>
                        {COUNTRY_CODES.map(country => (
                          <option key={country.code} value={country.code}>
                            {country.name}
                          </option>
                        ))}
                        <option value="OTHER">Other (Enter Code)</option>
                      </select>

                      {(isCustomFlag2 || selectValue2 === 'OTHER') && (
                        <input
                          type="text"
                          placeholder="Code"
                          maxLength={2}
                          value={c.flagCode2}
                          onChange={e => {
                            const nc = [...formData.creators];
                            nc[i].flagCode2 = e.target.value.toUpperCase();
                            handleInputChange('creators', nc);
                          }}
                          className="w-12 text-center bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs font-black focus:border-[#fe9a00]"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex gap-4 items-center">
                    {c.avatar ? (
                      <div className="relative group/avatar w-16 h-16 flex-shrink-0 cursor-pointer">
                        <img
                          src={c.avatar}
                          className="w-16 h-16 rounded-full object-cover border border-zinc-700"
                          alt="Avatar"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Remove this Avatar?')) {
                              const nc = [...formData.creators];
                              nc[i].avatar = '';
                              handleInputChange('creators', nc);
                            }
                          }}
                          className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-full opacity-0 group-hover/avatar:opacity-100 transition-opacity"
                        >
                          <X className="w-6 h-6 text-red-500" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-24 flex-shrink-0">
                        <Dropzone
                          label="+ Avatar"
                          folderPath="avatars"
                          onUploadComplete={(url: any) => {
                            const nc = [...formData.creators];
                            nc[i].avatar = url;
                            handleInputChange('creators', nc);
                          }}
                        />
                      </div>
                    )}
                    <textarea
                      placeholder="Creator Bio..."
                      value={c.bio}
                      onChange={e => {
                        const nc = [...formData.creators];
                        nc[i].bio = e.target.value;
                        handleInputChange('creators', nc);
                      }}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs h-20"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Twitter URL"
                      value={c.twitter}
                      onChange={e => {
                        const nc = [...formData.creators];
                        nc[i].twitter = e.target.value;
                        handleInputChange('creators', nc);
                      }}
                      className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Instagram URL"
                      value={c.instagram}
                      onChange={e => {
                        const nc = [...formData.creators];
                        nc[i].instagram = e.target.value;
                        handleInputChange('creators', nc);
                      }}
                      className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Support URL"
                      value={c.supportLink}
                      onChange={e => {
                        const nc = [...formData.creators];
                        nc[i].supportLink = e.target.value;
                        handleInputChange('creators', nc);
                      }}
                      className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-8 mt-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-black text-xl italic text-[#fe9a00] uppercase tracking-tighter">
                Character Roster
              </h3>
              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">
                Build the Wiki Database
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddCharacter}
              className="bg-zinc-800 hover:bg-[#fe9a00] hover:text-black text-white px-4 py-2 rounded text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Character
            </button>
          </div>

          <div className="space-y-4">
            {formData.characters.map((char, i) => {
              const isCustomHeight = char.height && !HEIGHT_PRESETS.includes(char.height);

              return (
                <div
                  key={char.id || i}
                  className="bg-black border border-zinc-800 rounded-xl overflow-hidden"
                >
                  <div
                    onClick={() => setExpandedCharIndex(expandedCharIndex === i ? null : i)}
                    className="flex items-center justify-between p-4 bg-zinc-900/50 cursor-pointer hover:bg-zinc-900 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 mr-2">
                        <button
                          type="button"
                          onClick={e => moveCharacter(i, 'up', e)}
                          className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-white transition-colors cursor-pointer"
                          disabled={i === 0}
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={e => moveCharacter(i, 'down', e)}
                          className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-white transition-colors cursor-pointer"
                          disabled={i === formData.characters.length - 1}
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 overflow-hidden shrink-0 flex items-center justify-center relative">
                        <User className="w-5 h-5 text-zinc-600 absolute" />
                        {char.headshot_url && (
                          <img
                            key={char.headshot_url}
                            src={char.headshot_url}
                            className="w-full h-full object-cover relative z-10"
                            alt={char.name || 'Character'}
                            onError={e => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                      </div>
                      <div>
                        <h4 className="font-black uppercase text-white tracking-widest text-sm">
                          {char.name || 'Unnamed Character'}
                        </h4>
                        <span className="text-[9px] font-bold text-[#fe9a00] uppercase tracking-widest">
                          {char.role_type} {char.is_mc && '• MAIN CHARACTER'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          handleCharacterChange(i, 'is_hidden', !char.is_hidden);
                        }}
                        className={`px-3 py-1 rounded text-[9px] font-black uppercase tracking-widest border transition-colors cursor-pointer ${
                          char.is_hidden
                            ? 'bg-red-950 border-red-900 text-red-500 hover:bg-red-900'
                            : 'bg-green-950 border-green-900 text-green-500 hover:bg-green-900'
                        }`}
                      >
                        {char.is_hidden ? 'Hidden' : 'Visible'}
                      </button>
                      {expandedCharIndex === i ? (
                        <ChevronUp className="w-5 h-5 text-zinc-500" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-zinc-500" />
                      )}
                    </div>
                  </div>

                  {expandedCharIndex === i && (
                    <div className="p-6 border-t border-zinc-800 space-y-6 animate-fade-in">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Character Name"
                          value={char.name}
                          onChange={e => handleCharacterChange(i, 'name', e.target.value)}
                          className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                        />
                        <div className="flex gap-4">
                          <select
                            value={char.role_type}
                            onChange={e => handleCharacterChange(i, 'role_type', e.target.value)}
                            className="w-1/2 bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs cursor-pointer"
                          >
                            <option value="Hero">Hero</option>
                            <option value="Villain">Villain</option>
                            <option value="Neutral">Neutral</option>
                          </select>
                          <div className="flex-1 flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded p-3">
                            <input
                              type="checkbox"
                              checked={char.is_mc}
                              onChange={e => handleCharacterChange(i, 'is_mc', e.target.checked)}
                              className="w-4 h-4 accent-[#fe9a00] cursor-pointer"
                            />
                            <label className="text-[10px] font-black uppercase text-white tracking-widest">
                              Is Main Character?
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-zinc-800 pt-6">
                        <div>
                          <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                            Affiliation
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={
                                ['AM', 'PM', 'Pilot Manga'].includes(char.element)
                                  ? char.element
                                  : char.element
                                  ? 'Custom'
                                  : 'AM'
                              }
                              onChange={e => {
                                if (e.target.value === 'Custom')
                                  handleCharacterChange(i, 'element', 'Custom Entry');
                                else handleCharacterChange(i, 'element', e.target.value);
                              }}
                              className={`${
                                ['AM', 'PM', 'Pilot Manga'].includes(char.element) || !char.element
                                  ? 'w-full'
                                  : 'w-1/2'
                              } bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs cursor-pointer`}
                            >
                              <option value="AM">AM</option>
                              <option value="PM">PM</option>
                              <option value="Pilot Manga">Pilot Manga</option>
                              <option value="Custom">Custom...</option>
                            </select>
                            {!['AM', 'PM', 'Pilot Manga'].includes(char.element) && char.element && (
                              <input
                                type="text"
                                placeholder="Custom Affiliation..."
                                value={char.element === 'Custom Entry' ? '' : char.element}
                                onChange={e => handleCharacterChange(i, 'element', e.target.value)}
                                className="w-1/2 bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                              />
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                            Power Type / Class
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Fire, Magic, Tech"
                            value={char.weapon}
                            onChange={e => handleCharacterChange(i, 'weapon', e.target.value)}
                            className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 border-t border-zinc-800 pt-6">
                        <input
                          type="text"
                          placeholder="Age"
                          value={char.age}
                          onChange={e => handleCharacterChange(i, 'age', e.target.value)}
                          className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                        />

                        <div className="flex gap-2">
                          <select
                            value={isCustomHeight ? 'Custom' : char.height || ''}
                            onChange={e => {
                              if (e.target.value === 'Custom')
                                handleCharacterChange(i, 'height', 'Custom Entry');
                              else handleCharacterChange(i, 'height', e.target.value);
                            }}
                            className={`${
                              isCustomHeight ? 'w-[45%] px-1' : 'w-full'
                            } bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs focus:border-[#fe9a00] cursor-pointer`}
                          >
                            <option value="">Height</option>
                            {HEIGHT_PRESETS.map(h => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                            <option value="Custom">Custom</option>
                          </select>
                          {isCustomHeight && (
                            <input
                              type="text"
                              placeholder="e.g. 5'10&quot;"
                              value={char.height === 'Custom Entry' ? '' : char.height}
                              onChange={e => handleCharacterChange(i, 'height', e.target.value)}
                              className="w-[55%] bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs px-2 focus:border-[#fe9a00]"
                            />
                          )}
                        </div>

                        <input
                          type="text"
                          placeholder="Ethnicity"
                          value={char.ethnicity}
                          onChange={e => handleCharacterChange(i, 'ethnicity', e.target.value)}
                          className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                        />
                        <input
                          type="text"
                          placeholder="In-World Location"
                          value={char.location}
                          onChange={e => handleCharacterChange(i, 'location', e.target.value)}
                          className="bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                        />

                        <div className="col-span-2 flex gap-2">
                          <select
                            value={
                              char.first_appearance &&
                              !seriesChapters.some(
                                ch => `Chapter ${ch.chapter_number}` === char.first_appearance
                              )
                                ? 'Custom'
                                : char.first_appearance || ''
                            }
                            onChange={e => {
                              if (e.target.value === 'Custom')
                                handleCharacterChange(i, 'first_appearance', 'Custom Entry');
                              else handleCharacterChange(i, 'first_appearance', e.target.value);
                            }}
                            className={`${
                              char.first_appearance &&
                              !seriesChapters.some(
                                ch => `Chapter ${ch.chapter_number}` === char.first_appearance
                              )
                                ? 'w-1/2'
                                : 'w-full'
                            } bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs cursor-pointer`}
                          >
                            <option value="">-- 1st Appearance --</option>
                            {seriesChapters.map(ch => (
                              <option key={ch.id} value={`Chapter ${ch.chapter_number}`}>
                                Ch. {ch.chapter_number}
                              </option>
                            ))}
                            <option value="Custom">Custom...</option>
                          </select>
                          {char.first_appearance &&
                            !seriesChapters.some(
                              ch => `Chapter ${ch.chapter_number}` === char.first_appearance
                            ) && (
                              <input
                                type="text"
                                placeholder="Type appearance..."
                                value={
                                  char.first_appearance === 'Custom Entry'
                                    ? ''
                                    : char.first_appearance
                                }
                                onChange={e =>
                                  handleCharacterChange(i, 'first_appearance', e.target.value)
                                }
                                className="w-1/2 bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs"
                              />
                            )}
                        </div>
                      </div>

                      <div className="space-y-4 border-t border-zinc-800 pt-6">
                        <textarea
                          placeholder="Origin Story..."
                          value={char.origin}
                          onChange={e => handleCharacterChange(i, 'origin', e.target.value)}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs h-20 resize-none"
                        />
                        <textarea
                          placeholder="Powers & Abilities..."
                          value={char.powers}
                          onChange={e => handleCharacterChange(i, 'powers', e.target.value)}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs h-16 resize-none"
                        />
                        <textarea
                          placeholder="Weaknesses..."
                          value={char.weakness}
                          onChange={e => handleCharacterChange(i, 'weakness', e.target.value)}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded p-3 text-white text-xs h-16 resize-none"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row gap-6 border-t border-zinc-800 pt-6">
                        <div className="w-full sm:w-1/2 flex flex-col items-center">
                          <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2 text-center">
                            Character Thumbnail (1:1)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setCropTarget({ charIndex: i, field: 'headshot_url' });
                              document.getElementById('headshot-upload')?.click();
                            }}
                            className="w-full max-w-[200px] mx-auto mb-3 py-4 border-2 border-dashed border-zinc-700 rounded-xl text-zinc-500 font-black uppercase tracking-widest text-[10px] hover:border-[#fe9a00] hover:text-[#fe9a00] transition-colors bg-black flex flex-col items-center justify-center gap-2 cursor-pointer"
                          >
                            {char.headshot_url ? 'Replace Headshot' : '+ Add Headshot'}
                          </button>
                          <div className="relative w-24 h-24 mx-auto rounded-full bg-zinc-800 border-2 border-zinc-700 overflow-hidden flex items-center justify-center">
                            <User className="w-10 h-10 text-zinc-600 absolute" />
                            {char.headshot_url && (
                              <img
                                src={char.headshot_url}
                                className="w-full h-full object-cover relative z-10 bg-zinc-900"
                                alt="Headshot"
                                onError={e => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                          </div>
                        </div>

                        <div className="w-full sm:w-1/2 border-t sm:border-t-0 sm:border-l border-zinc-800 pt-4 sm:pt-0 sm:pl-6 flex flex-col items-center">
                          <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2 text-center">
                            Alternate Form 1 (Optional)
                          </label>

                          <input
                            type="text"
                            placeholder="Alt Form Name"
                            value={char.alt_form_name || ''}
                            onChange={e => handleCharacterChange(i, 'alt_form_name', e.target.value)}
                            className="w-full max-w-[200px] bg-zinc-900 border border-zinc-700 rounded p-2 text-white text-[10px] mb-3 text-center"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              setCropTarget({ charIndex: i, field: 'alt_headshot_url' });
                              document.getElementById('headshot-upload')?.click();
                            }}
                            className="w-full max-w-[200px] mx-auto mb-3 py-4 border-2 border-dashed border-zinc-700 rounded-xl text-zinc-500 font-black uppercase tracking-widest text-[10px] hover:border-[#fe9a00] hover:text-[#fe9a00] transition-colors bg-black flex flex-col items-center justify-center gap-2 cursor-pointer"
                          >
                            {char.alt_headshot_url ? 'Replace Alt Form 1' : '+ Add Alt Form 1'}
                          </button>
                          <div className="relative w-24 h-24 mx-auto rounded-full bg-zinc-800 border-2 border-zinc-700 overflow-hidden flex items-center justify-center">
                            <User className="w-10 h-10 text-zinc-600 absolute" />
                            {char.alt_headshot_url && (
                              <img
                                src={char.alt_headshot_url}
                                className="w-full h-full object-cover relative z-10 bg-zinc-900"
                                alt="Alt Form"
                                onError={e => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="w-full border-t border-zinc-800 pt-6 mt-6">
                        <div className="flex justify-between items-center mb-4">
                          <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                            Additional Alternate Forms
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAddAltForm(i)}
                            className="text-[10px] font-black text-[#fe9a00] hover:text-white uppercase tracking-widest bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 cursor-pointer"
                          >
                            + Add Form
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {(char.alt_forms || []).map((alt: any, altIdx: number) => (
                            <div
                              key={altIdx}
                              className="flex flex-col items-center bg-black p-4 rounded-xl border border-zinc-800 relative"
                            >
                              <button
                                type="button"
                                onClick={() => handleRemoveAltForm(i, altIdx)}
                                className="absolute top-2 right-2 text-zinc-500 hover:text-red-500 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                              <input
                                type="text"
                                placeholder="Form Name"
                                value={alt.name}
                                onChange={e => handleAltFormChange(i, altIdx, 'name', e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 rounded p-2 text-white text-[10px] mb-3 text-center"
                              />

                              <button
                                type="button"
                                onClick={() => {
                                  setCropTarget({ charIndex: i, field: 'alt_forms', altIndex: altIdx });
                                  document.getElementById('headshot-upload')?.click();
                                }}
                                className="w-full mx-auto mb-3 py-3 border-2 border-dashed border-zinc-700 rounded-xl text-zinc-500 font-black uppercase tracking-widest text-[10px] hover:border-[#fe9a00] hover:text-[#fe9a00] transition-colors bg-black flex justify-center cursor-pointer"
                              >
                                {alt.url ? 'Replace Image' : '+ Image (1:1)'}
                              </button>

                              <div className="relative w-16 h-16 rounded-full bg-zinc-800 border-2 border-zinc-700 overflow-hidden flex items-center justify-center">
                                {alt.url ? (
                                  <img
                                    src={alt.url}
                                    className="w-full h-full object-cover relative z-10 bg-zinc-900"
                                    alt={alt.name || 'Alt Form'}
                                    onError={e => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <User className="w-6 h-6 text-zinc-600 absolute" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Remove character?')) {
                            const nc = [...formData.characters];
                            nc.splice(i, 1);
                            handleInputChange('characters', nc);
                          }
                        }}
                        className="w-full mt-4 py-3 bg-red-900/20 text-red-500 border border-red-900 rounded font-black uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      >
                        Remove Character
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleSaveSeries}
          disabled={isSaving}
          className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-4 rounded mt-4 hover:bg-white transition-colors cursor-pointer"
        >
          {isSaving ? 'SAVING...' : 'Save Series, Creators & Roster'}
        </button>
      </div>
    </div>
  );
};