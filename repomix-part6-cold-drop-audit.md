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
- Only files matching these patterns are included: src/MainViews/HomePage.tsx, src/AmCommandCenter/ChapterUploader.tsx, src/AmCommandCenter/SeriesEditor.tsx, src/userSeriesData.ts, src/**/*seriesHeroSync*
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    ChapterUploader.tsx
    SeriesEditor.tsx
  MainViews/
    HomePage.tsx
  seriesHeroSync.ts
```

# Files

## File: src/AmCommandCenter/SeriesEditor.tsx
```typescript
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
```

## File: src/AmCommandCenter/ChapterUploader.tsx
```typescript
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  X,
  ChevronLeft,
  ChevronRight,
  Crop,
  Image as ImageIcon,
  MapPin,
  Share2,
  ArrowRight,
  ArrowLeft,
  Trash2,
  CheckSquare,
  Square,
  AlertTriangle,
  RefreshCw,
  Calendar,
  Zap,
  EyeOff,
  Eye,
  Bell,
  Clock,
  Sparkles,
  Check
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { MangaReader, normalizeMangaPageUrl } from '../MainViews/MangaReader';
import {
  STORAGE_TRACKS_KEY,
  CANONICAL_SERIES_TRACK_DEFAULTS,
  getMatchingDropDatesForTrack,
  toNineAmEstIso,
  formatDateInput
} from './ReleaseScheduler';
import type { TrackAssignment } from './ReleaseScheduler';

const DEFAULT_RTL_SERIES_SLUGS = new Set(['redskin']);

const isDefaultRtlSeries = (slug: string): boolean => {
  const clean = String(slug || '').trim().toLowerCase();
  return DEFAULT_RTL_SERIES_SLUGS.has(clean) || clean.includes('redskin');
};

const navigateToReleaseSchedulerTab = () => {
  const byId = document.getElementById('release-scheduler-tab-trigger');
  if (byId) {
    byId.click();
    return;
  }
  const targetBtn = Array.from(document.querySelectorAll('button, a')).find(
    el => el.textContent?.trim().toUpperCase() === 'RELEASE SCHEDULER'
  ) as HTMLElement | undefined;
  if (targetBtn) {
    targetBtn.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

const formatEstTimeFromIso = (iso?: string | null): string => {
  if (!iso) return '09:00';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(new Date(iso));
    const h = parts.find(p => p.type === 'hour')?.value || '09';
    const m = parts.find(p => p.type === 'minute')?.value || '00';
    return `${h === '24' ? '00' : h}:${m}`;
  } catch {
    return '09:00';
  }
};

const formatReadableEst = (iso?: string | null): string => {
  if (!iso) return 'Unscheduled';
  try {
    return new Date(iso).toLocaleString('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }) + ' EST';
  } catch {
    return new Date(iso).toLocaleDateString();
  }
};

type ReleaseMode = 'auto_track' | 'custom_date' | 'live_now' | 'hidden_draft';

export const ChapterUploader = ({
  Dropzone,
  ThumbnailCropperModal,
  setIsDirty,
  onDirty,
  onClean
}: any) => {
  const { seriesList = [] } = useSeriesData();
  const [targetSeries, setTargetSeries] = useState('');
  const [targetChapter, setTargetChapter] = useState('new');
  const [existingChapters, setExistingChapters] = useState<any[]>([]);
  const [cloudTracks, setCloudTracks] = useState<TrackAssignment[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [quickActionId, setQuickActionId] = useState<string | null>(null);
  const [inlineDateEditId, setInlineDateEditId] = useState<string | null>(null);
  const [inlineDateVal, setInlineDateVal] = useState<string>('2027-01-01');
  const [inlineTimeVal, setInlineTimeVal] = useState<string>('09:00');

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const loadedChapterIdRef = useRef<string>('new');
  const autoSelectedSeriesRef = useRef<string>('');

  const [cropSourceImage, setCropSourceImage] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<'thumbnail' | 'shareZone'>('thumbnail');
  const [showPageSelector, setShowPageSelector] = useState(false);

  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [brokenPageIndices, setBrokenPageIndices] = useState<number[]>([]);
  const [pageRetryCounters, setPageRetryCounters] = useState<Record<number, number>>({});
  const [replacingPageIndex, setReplacingPageIndex] = useState<number | null>(null);

  const lastClickedPageRef = useRef<number | null>(null);
  const [, setDraggedItem] = useState<number | null>(null);
  const [dragOverItem, setDragOverItem] = useState<number | null>(null);

  const [hotspots, setHotspots] = useState<any[]>([]);
  const [activeHotspotPage, setActiveHotspotPage] = useState<number | null>(null);
  const [hotspotMode, setHotspotMode] = useState<'info' | 'share'>('info');
  const [hotspotDraft, setHotspotDraft] = useState<{ x: number; y: number; id?: any } | null>(null);
  const [hotspotForm, setHotspotForm] = useState({ content: '' });

  // Unified Release & Scheduling State right inside Chapter Uploader!
  const [releaseMode, setReleaseMode] = useState<ReleaseMode>('auto_track');
  const [customReleaseDate, setCustomReleaseDate] = useState<string>('2027-01-01');
  const [customReleaseTime, setCustomReleaseTime] = useState<string>('09:00');
  const [queuePushAlert, setQueuePushAlert] = useState<boolean>(true);
  const [customAlertHeadline, setCustomAlertHeadline] = useState<string>('');

  const [formData, setFormData] = useState({
    chapterNumber: '',
    title: '',
    readingDirection: 'ltr' as 'ltr' | 'rtl',
    thumbnailUrl: '',
    thumbnailScale: 100,
    thumbnailPosition: '50% 50%',
    pages: [] as string[]
  });

  // Load synced cloud tracks so Uploader always knows the exact Mon/Wed/Sat track even across browsers
  useEffect(() => {
    supabase
      .from('app_settings')
      .select('leaderboard_prizes_config')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const saved = data?.leaderboard_prizes_config?.releaseTracksV1;
        if (Array.isArray(saved) && saved.length > 0) {
          setCloudTracks(saved);
        }
      });
  }, []);

  const getAssignedTrackForSeries = (slug: string): TrackAssignment | null => {
    if (!slug) return null;
    const fromCloud = cloudTracks.find(t => t.seriesSlug === slug && !t.paused);
    if (fromCloud) return fromCloud;

    try {
      const raw = localStorage.getItem(STORAGE_TRACKS_KEY);
      if (raw) {
        const tracks: TrackAssignment[] = JSON.parse(raw);
        const found = tracks.find(t => t.seriesSlug === slug && !t.paused);
        if (found) return found;
      }
    } catch {
      /* ignore */
    }

    const canonical = CANONICAL_SERIES_TRACK_DEFAULTS[slug.trim().toLowerCase()];
    if (canonical) {
      return {
        id: `${canonical.dayType}_${slug}`,
        seriesSlug: slug,
        dayType: canonical.dayType,
        cadence: canonical.cadence,
        chaptersPerDrop: canonical.chaptersPerDrop || 1,
        startWeekOffset: 1,
        paused: false
      };
    }
    return null;
  };

  const isChapterCurrentlyLive = (ch: any): boolean => {
    if (!ch.is_published) return false;
    if (!ch.publish_at) return true;
    return new Date(ch.publish_at).getTime() <= Date.now();
  };

  const computeNextScheduledIsoForNewChapter = (): string => {
    const assignedTrack = getAssignedTrackForSeries(targetSeries);
    const now = Date.now();
    const targetDow =
      assignedTrack?.dayType === 'MONDAY'
        ? 1
        : assignedTrack?.dayType === 'WEDNESDAY'
        ? 3
        : assignedTrack?.dayType === 'SATURDAY'
        ? 6
        : null;

    // Only chain off future chapters that actually sit on the rotation day (ignoring one-off holiday drops!)
    const futureRotationChaps = existingChapters
      .filter((c: any) => {
        if (!c.is_published || !c.publish_at) return false;
        const ms = new Date(c.publish_at).getTime();
        if (ms <= now) return false;
        if (targetDow === null) return true;
        const dStr = formatDateInput(new Date(c.publish_at));
        const [yy, mm, dd] = dStr.split('-').map(Number);
        const dow = new Date(yy, mm - 1, dd, 12, 0, 0).getDay();
        return dow === targetDow;
      })
      .sort((a: any, b: any) => new Date(a.publish_at).getTime() - new Date(b.publish_at).getTime());

    if (futureRotationChaps.length > 0) {
      const latestDate = new Date(futureRotationChaps[futureRotationChaps.length - 1].publish_at);
      const stepDays =
        assignedTrack?.cadence === 'odd_weeks' ||
        assignedTrack?.cadence === 'even_weeks' ||
        assignedTrack?.cadence === 'launch_then_even'
          ? 14
          : assignedTrack?.cadence?.startsWith('monthly')
          ? 28
          : 7;
      latestDate.setDate(latestDate.getDate() + stepDays);
      return latestDate.toISOString();
    }

    if (assignedTrack) {
      const validDates = getMatchingDropDatesForTrack(
        assignedTrack.dayType,
        assignedTrack.cadence,
        assignedTrack.startWeekOffset || 1,
        2
      );
      if (validDates[0]) return toNineAmEstIso(validDates[0].dateStr, '09:00');
    }

    const nextSat = getMatchingDropDatesForTrack('SATURDAY', 'weekly', 1, 1)[0];
    return toNineAmEstIso(nextSat.dateStr, '09:00');
  };

  const nextAutoRotationIso = useMemo(
    () => (targetSeries ? computeNextScheduledIsoForNewChapter() : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [targetSeries, existingChapters, cloudTracks]
  );

  const activeSeriesTrack = useMemo(
    () => getAssignedTrackForSeries(targetSeries),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [targetSeries, cloudTracks]
  );

  useEffect(() => {
    const fetchChapters = async () => {
      if (!targetSeries) {
        setExistingChapters([]);
        return;
      }
      const { data } = await supabase
        .from('chapters')
        .select('*')
        .eq('series_slug', targetSeries)
        .order('chapter_number', { ascending: false });
      if (data) {
        setExistingChapters(data);
        if (data.length === 1 && autoSelectedSeriesRef.current !== targetSeries) {
          autoSelectedSeriesRef.current = targetSeries;
          loadedChapterIdRef.current = '';
          setTargetChapter(String(data[0].id));
        }
      }
    };
    fetchChapters();
  }, [targetSeries, refreshKey]);

  useEffect(() => {
    setSelectedPages([]);
    setBrokenPageIndices([]);
    setPageRetryCounters({});
    setReplacingPageIndex(null);
    lastClickedPageRef.current = null;
    if (targetChapter === 'new') {
      loadedChapterIdRef.current = 'new';
      const nextNum =
        existingChapters.length > 0 ? Math.floor(Number(existingChapters[0].chapter_number) + 1) : 1;
      const defaultDir: 'ltr' | 'rtl' = isDefaultRtlSeries(targetSeries) ? 'rtl' : 'ltr';
      setFormData({
        chapterNumber: nextNum.toString(),
        title: '',
        readingDirection: defaultDir,
        thumbnailUrl: '',
        thumbnailScale: 100,
        thumbnailPosition: '50% 50%',
        pages: []
      });
      setHotspots([]);
      setReleaseMode('auto_track');
      setCustomAlertHeadline('');
    } else {
      const selected = existingChapters.find(c => String(c.id) === String(targetChapter));
      if (selected && loadedChapterIdRef.current !== String(targetChapter)) {
        loadedChapterIdRef.current = String(targetChapter);

        // Reflect the chapter's actual current DB publish status in the Release Timing bar!
        if (!selected.is_published) {
          setReleaseMode('hidden_draft');
        } else if (selected.publish_at && new Date(selected.publish_at).getTime() > Date.now()) {
          setReleaseMode('custom_date');
          setCustomReleaseDate(formatDateInput(new Date(selected.publish_at)));
          setCustomReleaseTime(formatEstTimeFromIso(selected.publish_at));
        } else {
          setReleaseMode('live_now');
          if (selected.publish_at) {
            setCustomReleaseDate(formatDateInput(new Date(selected.publish_at)));
            setCustomReleaseTime(formatEstTimeFromIso(selected.publish_at));
          }
        }

        const fetchPagesAndHotspots = async () => {
          const { data: pagesData } = await supabase
            .from('pages')
            .select('image_url')
            .eq('chapter_id', selected.id)
            .order('page_order', { ascending: true });
          const { data: hotspotData } = await supabase
            .from('page_hotspots')
            .select('*')
            .eq('chapter_id', selected.id);
          const resolvedDir: 'ltr' | 'rtl' =
            selected.reading_direction === 'rtl' ||
            (!selected.reading_direction && isDefaultRtlSeries(targetSeries))
              ? 'rtl'
              : 'ltr';

          setFormData({
            chapterNumber: selected.chapter_number.toString(),
            title: selected.title || '',
            readingDirection: resolvedDir,
            thumbnailUrl: selected.thumbnail_url || '',
            thumbnailScale: selected.thumbnail_scale || 100,
            thumbnailPosition: selected.thumbnail_position || '50% 50%',
            pages: pagesData ? pagesData.map((p: any) => p.image_url) : []
          });
          if (hotspotData) setHotspots(hotspotData);
        };
        fetchPagesAndHotspots();
      }
    }
  }, [targetChapter, existingChapters, targetSeries]);

  useEffect(() => {
    autoSelectedSeriesRef.current = '';
    loadedChapterIdRef.current = 'new';
    setTargetChapter('new');
    setInlineDateEditId(null);
  }, [targetSeries]);

  const syncChapterNotification = async (
    chapterId: any,
    chapterNum: any,
    thumbUrl: string | null,
    isPublished: boolean,
    publishIso: string | null,
    sendAlert: boolean,
    headlineOverride?: string
  ) => {
    const matchedSeries = seriesList.find((s: any) => s.slug === targetSeries);
    if (!isPublished) {
      await supabase.from('app_notifications').delete().eq('source_key', `chapter_${chapterId}`);
      return;
    }
    if (!sendAlert || !matchedSeries || matchedSeries.is_hidden) return;

    const effectiveIso = publishIso || new Date().toISOString();
    await supabase.from('app_notifications').upsert(
      [
        {
          title: headlineOverride?.trim() || 'New Chapter Drop!',
          message: `${matchedSeries.title} Chapter ${chapterNum} is now live!`,
          thumbnail_url: thumbUrl || matchedSeries.cover_url || null,
          link_target: matchedSeries.slug,
          publish_at: effectiveIso,
          created_at: effectiveIso,
          source_key: `chapter_${chapterId}`
        }
      ],
      { onConflict: 'source_key' }
    );
  };

  // 1-Click Quick Actions right on the Sidebar Chapter Cards (Cold Drop, Hide/Show, or Change Date!)
  const handleQuickColdDropChapter = async (ch: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const matchedSeries = seriesList.find((s: any) => s.slug === targetSeries);
    if (
      !window.confirm(
        `Cold Drop "${matchedSeries?.title || targetSeries}" Chapter ${ch.chapter_number} LIVE right now?`
      )
    ) {
      return;
    }
    setQuickActionId(String(ch.id));
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('chapters')
        .update({ is_published: true, publish_at: nowIso })
        .eq('id', ch.id);
      if (error) throw error;

      await syncChapterNotification(
        ch.id,
        ch.chapter_number,
        ch.thumbnail_url,
        true,
        nowIso,
        queuePushAlert,
        'Surprise Chapter Drop!'
      );

      setRefreshKey(prev => prev + 1);
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('seriesUpdated'));
    } catch (err: any) {
      alert('Failed to push chapter live: ' + err.message);
    } finally {
      setQuickActionId(null);
    }
  };

  const handleQuickToggleHideChapter = async (ch: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickActionId(String(ch.id));
    try {
      const nextPub = !ch.is_published;
      const { error } = await supabase
        .from('chapters')
        .update({ is_published: nextPub })
        .eq('id', ch.id);
      if (error) throw error;

      if (!nextPub) {
        await supabase.from('app_notifications').delete().eq('source_key', `chapter_${ch.id}`);
      }
      setRefreshKey(prev => prev + 1);
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('seriesUpdated'));
    } catch (err: any) {
      alert('Failed to toggle visibility: ' + err.message);
    } finally {
      setQuickActionId(null);
    }
  };

  const handleQuickSaveInlineDate = async (ch: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!inlineDateVal) return;
    setQuickActionId(String(ch.id));
    try {
      const nextIso = toNineAmEstIso(inlineDateVal, inlineTimeVal || '09:00');
      const { error } = await supabase
        .from('chapters')
        .update({ is_published: true, publish_at: nextIso })
        .eq('id', ch.id);
      if (error) throw error;

      await syncChapterNotification(
        ch.id,
        ch.chapter_number,
        ch.thumbnail_url,
        true,
        nextIso,
        queuePushAlert
      );

      setInlineDateEditId(null);
      if (String(targetChapter) === String(ch.id)) {
        setReleaseMode(new Date(nextIso).getTime() > Date.now() ? 'custom_date' : 'live_now');
        setCustomReleaseDate(inlineDateVal);
        setCustomReleaseTime(inlineTimeVal || '09:00');
      }
      setRefreshKey(prev => prev + 1);
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('seriesUpdated'));
    } catch (err: any) {
      alert('Failed to reschedule chapter: ' + err.message);
    } finally {
      setQuickActionId(null);
    }
  };

  const openHotspotEditor = (index: number, mode: 'info' | 'share') => {
    if (targetChapter === 'new') return alert('Please save the chapter first before adding hotspots.');
    setActiveHotspotPage(index);
    setHotspotMode(mode);
    setHotspotDraft(null);
    setHotspotForm({ content: '' });
  };

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    if (hotspotDraft?.id) setHotspotDraft({ ...hotspotDraft, x, y });
    else {
      setHotspotDraft({ x, y });
      setHotspotForm({ content: '' });
    }
  };

  const saveHotspot = async () => {
    if (!hotspotDraft || activeHotspotPage === null) return;
    if (hotspotMode === 'info' && !hotspotForm.content)
      return alert('Please add content for the Author Comments.');
    if (hotspotMode === 'share' && (!hotspotForm.content || !hotspotForm.content.startsWith('http')))
      return alert('Please crop a panel.');
    setIsSaving(true);
    const payload = {
      chapter_id: targetChapter,
      page_index: activeHotspotPage,
      x_percent: hotspotDraft.x,
      y_percent: hotspotDraft.y,
      title: hotspotMode === 'share' ? 'Hype Share' : 'Author Comments',
      content: hotspotForm.content,
      icon_type: hotspotMode
    };
    if (hotspotDraft.id) {
      const { data, error } = await supabase
        .from('page_hotspots')
        .update(payload)
        .eq('id', hotspotDraft.id)
        .select()
        .single();
      setIsSaving(false);
      if (error) alert('Error: ' + error.message);
      else {
        setHotspots(prev => prev.map(h => (String(h.id) === String(hotspotDraft.id) ? data : h)));
        setHotspotDraft(null);
      }
    } else {
      const { data, error } = await supabase
        .from('page_hotspots')
        .insert([payload])
        .select()
        .single();
      setIsSaving(false);
      if (error) alert('Error: ' + error.message);
      else {
        setHotspots(prev => [...prev, data]);
        setHotspotDraft(null);
      }
    }
  };

  const deleteHotspot = async (id: any) => {
    if (!window.confirm('Delete this hotspot?')) return;
    setIsSaving(true);
    const { error } = await supabase.from('page_hotspots').delete().eq('id', id);
    setIsSaving(false);
    if (error) return alert('Failed: ' + error.message);
    setHotspots(prev => prev.filter(h => String(h.id) !== String(id)));
    if (hotspotDraft && String(hotspotDraft.id) === String(id)) setHotspotDraft(null);
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const handleTogglePageSelection = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.shiftKey && lastClickedPageRef.current !== null) {
      const start = Math.min(lastClickedPageRef.current, index);
      const end = Math.max(lastClickedPageRef.current, index);
      const range = Array.from({ length: end - start + 1 }, (_, i) => start + i);
      setSelectedPages(prev => Array.from(new Set([...prev, ...range])).sort((a, b) => a - b));
    } else {
      setSelectedPages(prev =>
        prev.includes(index)
          ? prev.filter(i => i !== index)
          : [...prev, index].sort((a, b) => a - b)
      );
      lastClickedPageRef.current = index;
    }
  };

  const handleSelectAllPages = () => {
    if (selectedPages.length === formData.pages.length) {
      setSelectedPages([]);
      lastClickedPageRef.current = null;
    } else {
      setSelectedPages(formData.pages.map((_, idx) => idx));
    }
  };

  const handleBulkDeleteSelectedPages = () => {
    if (selectedPages.length === 0) return;
    const count = selectedPages.length;
    const pageNumsLabel = selectedPages.map(i => i + 1).join(', ');
    if (
      !window.confirm(
        `Delete ${count} selected page${count === 1 ? '' : 's'} (Pg. ${pageNumsLabel})?\n\nRemaining pages will automatically renumber sequentially.`
      )
    ) {
      return;
    }

    const selectedSet = new Set(selectedPages);
    const remainingPages = formData.pages.filter((_, i) => !selectedSet.has(i));

    if (hotspots.length > 0) {
      const updatedHotspots = hotspots
        .filter(h => !selectedSet.has(Number(h.page_index)))
        .map(h => {
          const oldIdx = Number(h.page_index);
          const removedBeforeCount = selectedPages.filter(remIdx => remIdx < oldIdx).length;
          return { ...h, page_index: Math.max(0, oldIdx - removedBeforeCount) };
        });
      setHotspots(updatedHotspots);
    }

    setFormData(prev => ({ ...prev, pages: remainingPages }));
    setSelectedPages([]);
    setBrokenPageIndices([]);
    setPageRetryCounters({});
    lastClickedPageRef.current = null;
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const handleReplaceSinglePageUrl = (pageIndex: number, uploadedResult: any) => {
    const newUrl = Array.isArray(uploadedResult) ? uploadedResult[0] : uploadedResult;
    if (!newUrl || typeof newUrl !== 'string') return;
    setFormData(prev => {
      const nextPages = [...prev.pages];
      nextPages[pageIndex] = newUrl;
      return { ...prev, pages: nextPages };
    });
    setBrokenPageIndices(prev => prev.filter(idx => idx !== pageIndex));
    setPageRetryCounters(prev => ({ ...prev, [pageIndex]: 0 }));
    setReplacingPageIndex(null);
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const handlePageImageError = (index: number) => {
    const currentTries = pageRetryCounters[index] || 0;
    if (currentTries < 2) {
      setTimeout(() => {
        setPageRetryCounters(prev => ({ ...prev, [index]: currentTries + 1 }));
      }, 400 * (currentTries + 1));
    } else {
      setBrokenPageIndices(prev =>
        prev.includes(index) ? prev : [...prev, index].sort((a, b) => a - b)
      );
    }
  };

  const handlePageImageLoad = (index: number) => {
    if (brokenPageIndices.includes(index)) {
      setBrokenPageIndices(prev => prev.filter(i => i !== index));
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    if (!selectedPages.includes(index)) {
      setSelectedPages([index]);
      lastClickedPageRef.current = index;
    }
    setDraggedItem(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (selectedPages.length === 0) return;
    if (hotspots.length > 0 && !window.confirm('Moving pages will desync existing Hotspots. Continue?'))
      return;
    const currentPages = [...formData.pages];
    const pagesToMove = selectedPages.map(i => currentPages[i]);
    const remainingPages = currentPages.filter((_, i) => !selectedPages.includes(i));
    const insertIndex = Math.max(0, dropIndex - selectedPages.filter(i => i < dropIndex).length);
    remainingPages.splice(insertIndex, 0, ...pagesToMove);
    setFormData({ ...formData, pages: remainingPages });
    setSelectedPages([]);
    setBrokenPageIndices([]);
    setDraggedItem(null);
    setDragOverItem(null);
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const removePage = (index: number) => {
    if (!window.confirm(`Remove page ${index + 1}? Remaining pages will renumber automatically.`))
      return;
    const remainingPages = formData.pages.filter((_, i) => i !== index);
    if (hotspots.length > 0) {
      setHotspots(prev =>
        prev
          .filter(h => Number(h.page_index) !== index)
          .map(h => ({
            ...h,
            page_index: Number(h.page_index) > index ? Number(h.page_index) - 1 : Number(h.page_index)
          }))
      );
    }
    setFormData({ ...formData, pages: remainingPages });
    setSelectedPages(prev => prev.filter(i => i !== index).map(i => (i > index ? i - 1 : i)));
    setBrokenPageIndices(prev => prev.filter(i => i !== index).map(i => (i > index ? i - 1 : i)));
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const movePage = (index: number, direction: 'left' | 'right') => {
    const newPages = [...formData.pages];
    if (direction === 'left' && index > 0)
      [newPages[index - 1], newPages[index]] = [newPages[index], newPages[index - 1]];
    else if (direction === 'right' && index < newPages.length - 1)
      [newPages[index + 1], newPages[index]] = [newPages[index], newPages[index + 1]];
    setFormData({ ...formData, pages: newPages });
    setBrokenPageIndices([]);
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const resolveChosenPublishState = (existingChapterObj?: any): {
    isPublished: boolean;
    publishAt: string | null;
    summaryText: string;
  } => {
    if (releaseMode === 'hidden_draft') {
      return {
        isPublished: false,
        publishAt: existingChapterObj?.publish_at ?? null,
        summaryText: 'saved as a Hidden Draft (invisible to readers until published)'
      };
    }
    if (releaseMode === 'live_now') {
      // If editing an already-live chapter, keep its original past timestamp so we don't accidentally bump sort history unless it wasn't live yet
      const wasAlreadyLive = existingChapterObj && isChapterCurrentlyLive(existingChapterObj);
      const liveIso = wasAlreadyLive
        ? existingChapterObj.publish_at || new Date().toISOString()
        : new Date().toISOString();
      return {
        isPublished: true,
        publishAt: liveIso,
        summaryText: 'LIVE right now!'
      };
    }
    if (releaseMode === 'custom_date') {
      const customIso = toNineAmEstIso(customReleaseDate, customReleaseTime || '09:00');
      return {
        isPublished: true,
        publishAt: customIso,
        summaryText: `scheduled for ${formatReadableEst(customIso)} (normal rotation untouched)`
      };
    }
    // 'auto_track'
    const autoIso = nextAutoRotationIso || computeNextScheduledIsoForNewChapter();
    return {
      isPublished: true,
      publishAt: autoIso,
      summaryText: `queued on ${
        activeSeriesTrack?.dayType || 'weekly'
      } rotation (${formatReadableEst(autoIso)})`
    };
  };

  const handleSaveToVault = async () => {
    if (!targetSeries) return alert('Please select a series first.');
    if (!formData.chapterNumber) return alert('Please enter a chapter number.');
    if (formData.pages.length === 0) return alert('Please upload at least one page.');
    if (releaseMode === 'custom_date' && !customReleaseDate) {
      return alert('Please choose a release date for your Specific Date drop.');
    }

    if (brokenPageIndices.length > 0) {
      const brokenLabel = brokenPageIndices.map(i => `PG ${i + 1}`).join(', ');
      if (
        !window.confirm(
          `Warning: ${brokenPageIndices.length} page(s) (${brokenLabel}) timed out or failed to load their image preview.\n\nDo you still want to save, or Cancel to replace/remove those broken pages first?`
        )
      ) {
        return;
      }
    }

    setIsSaving(true);
    let currentChapterId: any = targetChapter;
    try {
      const existingChapterObj = existingChapters.find(c => String(c.id) === String(targetChapter));
      const actualId = existingChapterObj ? existingChapterObj.id : targetChapter;

      const cleanPages = formData.pages.map(u => String(u || '').trim()).filter(Boolean);
      const effectiveThumb = formData.thumbnailUrl || cleanPages[0];
      const pubDecision = resolveChosenPublishState(existingChapterObj);

      const baseChapterPayload: any = {
        series_slug: targetSeries,
        chapter_number: Number(formData.chapterNumber),
        title: formData.title ? formData.title.trim() : `Chapter ${formData.chapterNumber}`,
        thumbnail_url: effectiveThumb,
        thumbnail_scale: Number(formData.thumbnailScale) || 100,
        thumbnail_position: formData.thumbnailPosition || '50% 50%',
        page_count: cleanPages.length,
        is_published: pubDecision.isPublished,
        publish_at: pubDecision.publishAt
      };

      const chapterPayload: any = {
        ...baseChapterPayload,
        reading_direction: formData.readingDirection || 'ltr'
      };

      if (targetChapter === 'new') {
        let { data: newChapter, error: chapterError } = await supabase
          .from('chapters')
          .insert([chapterPayload])
          .select()
          .single();

        if (chapterError && String(chapterError.message || '').includes('reading_direction')) {
          const retry = await supabase
            .from('chapters')
            .insert([baseChapterPayload])
            .select()
            .single();
          newChapter = retry.data;
          chapterError = retry.error;
        }

        if (chapterError) throw chapterError;
        currentChapterId = newChapter.id;
        const pagePayload = cleanPages.map((url, index) => ({
          chapter_id: currentChapterId,
          page_order: index + 1,
          image_url: url
        }));
        const { error: pagesError } = await supabase.from('pages').insert(pagePayload);
        if (pagesError) throw pagesError;
      } else {
        currentChapterId = actualId;
        let { data: updatedRows, error: chapterError } = await supabase
          .from('chapters')
          .update(chapterPayload)
          .eq('id', actualId)
          .select();

        if (chapterError && String(chapterError.message || '').includes('reading_direction')) {
          const retry = await supabase
            .from('chapters')
            .update(baseChapterPayload)
            .eq('id', actualId)
            .select();
          updatedRows = retry.data;
          chapterError = retry.error;
        }

        if (chapterError) throw chapterError;
        if (!updatedRows || updatedRows.length === 0) {
          const { error: upErr } = await supabase
            .from('chapters')
            .upsert({ id: actualId, ...chapterPayload }, { onConflict: 'id' });
          if (upErr) throw upErr;
        }

        await supabase.from('pages').delete().eq('chapter_id', actualId);
        const { data: remaining } = await supabase
          .from('pages')
          .select('id')
          .eq('chapter_id', actualId)
          .order('page_order', { ascending: true });
        if (remaining && remaining.length > 0) {
          for (let i = 0; i < cleanPages.length; i++) {
            if (remaining[i])
              await supabase
                .from('pages')
                .update({ page_order: i + 1, image_url: cleanPages[i] })
                .eq('id', remaining[i].id);
            else
              await supabase
                .from('pages')
                .insert([{ chapter_id: actualId, page_order: i + 1, image_url: cleanPages[i] }]);
          }
        } else {
          const pagePayload = cleanPages.map((url, index) => ({
            chapter_id: actualId,
            page_order: index + 1,
            image_url: url
          }));
          const { error: pagesError } = await supabase.from('pages').insert(pagePayload);
          if (pagesError) throw pagesError;
        }
      }

      // Queue or clear push notification automatically based on chosen timing!
      const wasAlreadyLiveBeforeEdit =
        targetChapter !== 'new' && existingChapterObj && isChapterCurrentlyLive(existingChapterObj);
      if (!wasAlreadyLiveBeforeEdit || !pubDecision.isPublished) {
        await syncChapterNotification(
          currentChapterId,
          formData.chapterNumber,
          effectiveThumb,
          pubDecision.isPublished,
          pubDecision.publishAt,
          queuePushAlert,
          customAlertHeadline
        );
      }

      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('seriesUpdated'));
      alert(`SUCCESS! Chapter ${formData.chapterNumber} ${pubDecision.summaryText}`);
      loadedChapterIdRef.current = String(currentChapterId);
      setTargetChapter(currentChapterId);
      setRefreshKey(prev => prev + 1);
      if (setIsDirty) setIsDirty(false);
      if (onClean) onClean();
    } catch (error: any) {
      alert('Failed: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteChapter = async (chapterId: any, chapterNum: any) => {
    const challenge = window.prompt(`Type "DELETE" to permanently delete Chapter ${chapterNum}:`);
    if (challenge?.trim().toUpperCase() !== 'DELETE') return;
    try {
      await supabase.from('app_notifications').delete().eq('source_key', `chapter_${chapterId}`);
      await supabase.from('chapters').delete().eq('id', chapterId);
      if (String(targetChapter) === String(chapterId)) {
        loadedChapterIdRef.current = 'new';
        setTargetChapter('new');
      }
      setRefreshKey(prev => prev + 1);
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('seriesUpdated'));
    } catch (error: any) {
      alert('Failed: ' + error.message);
    }
  };

  const posParts = formData.thumbnailPosition.split(' ');
  const xVal = parseInt(posParts[0]) || 50;
  const yVal = parseInt(posParts[1]) || 50;

  return (
    <div className="space-y-6 animate-fade-in-up relative">
      {replacingPageIndex !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[99980] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setReplacingPageIndex(null)}
          >
            <div
              className="bg-zinc-900 border border-[#fe9a00] rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#fe9a00]">
                  Replace Page {replacingPageIndex + 1} Image
                </h3>
                <button
                  type="button"
                  onClick={() => setReplacingPageIndex(null)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-zinc-300 font-bold leading-relaxed">
                Upload a replacement file for <strong className="text-white">Page {replacingPageIndex + 1}</strong>. It will swap right into slot #{replacingPageIndex + 1} without changing your other pages.
              </p>
              <Dropzone
                label={`+ Upload Replacement for Page ${replacingPageIndex + 1}`}
                height="p-8"
                folderPath="manga-pages"
                onUploadComplete={(urlOrUrls: any) =>
                  handleReplaceSinglePageUrl(replacingPageIndex, urlOrUrls)
                }
              />
            </div>
          </div>,
          document.body
        )}

      {activeHotspotPage !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[99970] bg-black/95 p-4 sm:p-6 animate-fade-in backdrop-blur-md ${
              cropSourceImage ? 'hidden' : 'flex'
            }`}
          >
            <div className="flex-1 flex justify-center items-center relative overflow-hidden bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 shadow-inner">
              <div className="relative inline-block max-h-full max-w-full">
                <img
                  src={normalizeMangaPageUrl(formData.pages[activeHotspotPage])}
                  className="max-h-[85vh] object-contain cursor-crosshair border border-white/10"
                  onClick={handleImageClick}
                  draggable={false}
                  alt="Hotspot Target"
                />
                {hotspots
                  .filter(h => h.page_index === activeHotspotPage && h.id !== hotspotDraft?.id)
                  .map(h => {
                    const isShare = h.icon_type === 'share';
                    return (
                      <div
                        key={h.id}
                        onClick={e => {
                          e.stopPropagation();
                          setHotspotMode(h.icon_type || 'info');
                          setHotspotDraft({ x: h.x_percent, y: h.y_percent, id: h.id });
                          setHotspotForm({ content: h.content });
                        }}
                        style={{ top: `${h.y_percent}%`, left: `${h.x_percent}%` }}
                        className={`absolute -ml-3 -mt-3 w-6 h-6 rounded-full flex items-center justify-center p-1 shadow-[0_0_15px_rgba(254,154,0,0.8)] group transition-transform hover:scale-110 cursor-pointer ${
                          isShare
                            ? 'bg-black border-2 border-red-500'
                            : 'bg-black/80 backdrop-blur-md border border-[#fe9a00]'
                        }`}
                      >
                        {isShare ? (
                          <Share2 className="w-3 h-3 text-red-500" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-[#fe9a00]" />
                        )}
                        <button
                          type="button"
                          onClick={e => {
                            e.preventDefault();
                            e.stopPropagation();
                            deleteHotspot(h.id);
                          }}
                          className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
            <div className="w-80 ml-4 sm:ml-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col shadow-2xl overflow-hidden shrink-0">
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-black/50">
                <h3 className="font-black uppercase tracking-widest text-[#fe9a00] text-xs">
                  {hotspotMode === 'share' ? 'Hype Share Zone' : 'Author Comments'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setActiveHotspotPage(null);
                    setHotspotDraft(null);
                  }}
                  className="text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 flex-1 flex flex-col overflow-y-auto">
                {hotspotDraft ? (
                  <div className="flex flex-col gap-4">
                    {hotspotMode === 'info' ? (
                      <textarea
                        rows={8}
                        value={hotspotForm.content}
                        onChange={e => setHotspotForm({ content: e.target.value })}
                        className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-xs"
                        placeholder="Enter author notes..."
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setCropTarget('shareZone');
                          setCropSourceImage(normalizeMangaPageUrl(formData.pages[activeHotspotPage!]));
                        }}
                        className="w-full aspect-square flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 bg-black/50 rounded-xl text-zinc-500 hover:text-[#fe9a00] cursor-pointer"
                      >
                        <Crop className="w-8 h-8 mb-2" />
                        <span className="text-[10px] font-black uppercase">Crop Panel</span>
                      </button>
                    )}
                    <div className="flex gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => setHotspotDraft(null)}
                        className="flex-1 bg-zinc-800 text-white font-black uppercase py-3 rounded text-[10px] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={saveHotspot}
                        disabled={isSaving}
                        className="flex-1 bg-[#fe9a00] text-black font-black uppercase py-3 rounded text-[10px] cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center border-2 border-dashed border-zinc-800 rounded-xl p-6 text-center text-[10px] font-black text-zinc-600 uppercase">
                    Click page to place marker
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {isPreviewOpen && (
        <MangaReader
          pages={formData.pages}
          readingDirection={formData.readingDirection}
          onClose={() => setIsPreviewOpen(false)}
        />
      )}

      {cropSourceImage && (
        <ThumbnailCropperModal
          imageUrl={normalizeMangaPageUrl(cropSourceImage)}
          uploadFolder={cropTarget === 'thumbnail' ? 'chapter-thumbnails' : 'share-panels'}
          onCropComplete={(newUrl: any) => {
            if (cropTarget === 'thumbnail') {
              setFormData(prev => ({
                ...prev,
                thumbnailUrl: newUrl,
                thumbnailScale: 100,
                thumbnailPosition: '50% 50%'
              }));
              if (setIsDirty) setIsDirty(true);
              if (onDirty) onDirty();
            } else {
              setHotspotForm({ content: newUrl });
            }
            setCropSourceImage(null);
          }}
          onCancel={() => setCropSourceImage(null)}
        />
      )}

      {showPageSelector &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[99990] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6"
            onClick={() => setShowPageSelector(false)}
          >
            <div
              className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl w-full max-w-5xl flex flex-col shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6 border-b border-zinc-800 pb-4">
                <div className="flex items-center gap-3">
                  <ImageIcon className="w-6 h-6 text-[#fe9a00]" />
                  <h3 className="text-lg font-black uppercase text-white tracking-widest">
                    Select Thumbnail Source
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPageSelector(false)}
                  className="text-zinc-500 hover:text-white p-2 cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {formData.pages.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
                    No Pages Loaded Yet
                  </p>
                  <p className="text-xs font-bold text-zinc-400">
                    Click an uploaded chapter in the right-hand list first (or upload pages to this new chapter) to crop a thumbnail from pages.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-4 overflow-y-auto max-h-[60vh] p-2 custom-scrollbar">
                  {formData.pages.map((url, i) => {
                    const normalizedUrl = normalizeMangaPageUrl(url);
                    return (
                      <div
                        key={i}
                        onClick={() => {
                          setCropTarget('thumbnail');
                          setCropSourceImage(normalizedUrl);
                          setShowPageSelector(false);
                        }}
                        className="relative aspect-[2/3] rounded-lg overflow-hidden cursor-pointer border-2 border-zinc-800 hover:border-[#fe9a00] group"
                      >
                        <img
                          src={normalizedUrl}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          alt={`Pg ${i + 1}`}
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-black/85 border border-zinc-700 text-white text-[9px] font-black">
                          PG {i + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl shadow-md flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1">
          <label className="block text-[10px] font-bold text-[#fe9a00] uppercase mb-2 tracking-widest">
            Select Series to Upload, Cold-Drop, or Schedule Chapters
          </label>
          <select
            value={targetSeries}
            onChange={e => setTargetSeries(e.target.value)}
            className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-sm focus:border-[#fe9a00]"
          >
            <option value="">-- Choose a Series --</option>
            {seriesList.map((s: any) => (
              <option key={s.slug} value={s.slug}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={navigateToReleaseSchedulerTab}
          className="px-4 py-3 bg-black border border-zinc-700 hover:border-[#fe9a00] text-zinc-300 hover:text-[#fe9a00] rounded font-bold uppercase text-[10px] tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Calendar className="w-3.5 h-3.5" /> Weekly Rotation Board{' '}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {targetSeries && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-xl shadow-md flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-800 pb-4">
                <div>
                  <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
                    {targetChapter === 'new'
                      ? 'New Chapter Upload & Release Setup'
                      : `Editing Chapter ${formData.chapterNumber}`}
                  </h3>
                  {activeSeriesTrack && (
                    <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
                      Normal Series Rotation:{' '}
                      <strong className="text-white">{activeSeriesTrack.dayType}S</strong> (9:00 AM EST)
                    </p>
                  )}
                </div>

                {targetChapter !== 'new' && (
                  <button
                    type="button"
                    onClick={() => {
                      loadedChapterIdRef.current = 'new';
                      setTargetChapter('new');
                    }}
                    className="text-[10px] font-bold bg-zinc-800 px-4 py-2 rounded hover:bg-[#fe9a00] hover:text-black transition-colors cursor-pointer"
                  >
                    + Add New Chapter
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                    Chapter Number
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.chapterNumber}
                    onChange={e => {
                      setFormData(prev => ({ ...prev, chapterNumber: e.target.value }));
                      if (setIsDirty) setIsDirty(true);
                      if (onDirty) onDirty();
                    }}
                    className="w-full bg-black border border-zinc-700 rounded p-3 text-white font-bold focus:border-[#fe9a00]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                    Chapter Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., The Beginning..."
                    value={formData.title}
                    onChange={e => {
                      setFormData(prev => ({ ...prev, title: e.target.value }));
                      if (setIsDirty) setIsDirty(true);
                      if (onDirty) onDirty();
                    }}
                    className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-sm focus:border-[#fe9a00]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#fe9a00] uppercase tracking-widest mb-2">
                    Reading Orientation
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-black border border-zinc-700 p-1 rounded">
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, readingDirection: 'ltr' }));
                        if (setIsDirty) setIsDirty(true);
                        if (onDirty) onDirty();
                      }}
                      className={`py-2 px-2 rounded text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        formData.readingDirection === 'ltr'
                          ? 'bg-[#fe9a00] text-black shadow'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span>L → R</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, readingDirection: 'rtl' }));
                        if (setIsDirty) setIsDirty(true);
                        if (onDirty) onDirty();
                      }}
                      className={`py-2 px-2 rounded text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        formData.readingDirection === 'rtl'
                          ? 'bg-[#fe9a00] text-black shadow'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>R ← L (JP)</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-zinc-800">
                <div>
                  <h3 className="font-bold text-[#fe9a00] mb-2 uppercase tracking-widest text-xs">
                    Thumbnail
                  </h3>
                  {formData.thumbnailUrl && (
                    <div className="relative group/thumb mb-4 rounded-lg overflow-hidden border border-zinc-700 aspect-square bg-black">
                      <img
                        src={normalizeMangaPageUrl(formData.thumbnailUrl)}
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: formData.thumbnailPosition,
                          transform: `scale(${formData.thumbnailScale / 100})`
                        }}
                        alt="Thumb"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity">
                        <button
                          type="button"
                          onClick={() => {
                            setCropTarget('thumbnail');
                            setCropSourceImage(normalizeMangaPageUrl(formData.thumbnailUrl));
                          }}
                          className="p-3 bg-black border border-zinc-700 text-[#fe9a00] rounded-full cursor-pointer"
                        >
                          <Crop className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Dropzone
                        label={formData.thumbnailUrl ? 'Replace Thumb' : '+ Upload Thumb'}
                        height="p-4"
                        folderPath="chapter-thumbnails"
                        onUploadComplete={(url: any) => {
                          setFormData(prev => ({
                            ...prev,
                            thumbnailUrl: url,
                            thumbnailScale: 100,
                            thumbnailPosition: '50% 50%'
                          }));
                          if (setIsDirty) setIsDirty(true);
                          if (onDirty) onDirty();
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPageSelector(true)}
                      className="flex-shrink-0 flex flex-col items-center justify-center px-3 bg-black border border-zinc-700 text-zinc-400 rounded-lg hover:text-[#fe9a00] hover:border-[#fe9a00] cursor-pointer transition-colors"
                    >
                      <BookOpen className="w-4 h-4 mb-1" />
                      <span className="text-[8px] font-black uppercase text-center leading-tight">
                        From
                        <br />
                        Pages
                      </span>
                    </button>
                  </div>
                  {formData.thumbnailUrl && (
                    <div className="bg-black border border-zinc-800 p-3 rounded-xl mt-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-zinc-400 w-10">Zoom</span>
                        <input
                          type="range"
                          min="50"
                          max="300"
                          value={formData.thumbnailScale}
                          onChange={e =>
                            setFormData(prev => ({
                              ...prev,
                              thumbnailScale: Number(e.target.value)
                            }))
                          }
                          className="flex-1 accent-[#fe9a00]"
                        />
                        <span className="text-[9px] font-black text-white w-8">
                          {formData.thumbnailScale}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-zinc-400 w-10">X-Axis</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={xVal}
                          onChange={e =>
                            setFormData(prev => ({
                              ...prev,
                              thumbnailPosition: `${e.target.value}% ${yVal}%`
                            }))
                          }
                          className="flex-1 accent-[#fe9a00]"
                        />
                        <span className="text-[9px] font-black text-white w-8">{xVal}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-zinc-400 w-10">Y-Axis</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={yVal}
                          onChange={e =>
                            setFormData(prev => ({
                              ...prev,
                              thumbnailPosition: `${xVal}% ${e.target.value}%`
                            }))
                          }
                          className="flex-1 accent-[#fe9a00]"
                        />
                        <span className="text-[9px] font-black text-white w-8">{yVal}%</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
                        Chapter Pages
                      </h3>
                      {formData.readingDirection === 'rtl' && (
                        <span className="text-[9px] font-black uppercase tracking-widest bg-amber-950/80 text-[#fe9a00] border border-[#fe9a00]/50 px-2 py-0.5 rounded flex items-center gap-1">
                          <ArrowLeft className="w-3 h-3" /> Reads Right-to-Left (JP)
                        </span>
                      )}
                    </div>
                    {formData.pages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setIsPreviewOpen(true)}
                        className="text-[10px] font-bold uppercase bg-zinc-800 px-3 py-1.5 rounded hover:bg-[#fe9a00] hover:text-black cursor-pointer"
                      >
                        Preview Reader
                      </button>
                    )}
                  </div>

                  {formData.pages.length > 0 && (
                    <div className="bg-black border border-zinc-800 p-3 rounded-xl mb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-800">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-[#fe9a00] font-black uppercase tracking-widest">
                            {formData.pages.length} Pages
                          </span>
                          {selectedPages.length > 0 && (
                            <span className="text-[10px] bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/40 px-2 py-0.5 rounded font-black uppercase tracking-widest">
                              {selectedPages.length} Selected
                            </span>
                          )}
                          {brokenPageIndices.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedPages([...brokenPageIndices])}
                              className="text-[9px] bg-red-950/90 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/60 px-2 py-0.5 rounded font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer animate-pulse"
                            >
                              <AlertTriangle className="w-3 h-3" /> Select All Broken ({brokenPageIndices.length})
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleSelectAllPages}
                            className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                          >
                            {selectedPages.length === formData.pages.length ? (
                              <>
                                <CheckSquare className="w-3 h-3 text-[#fe9a00]" /> Deselect All
                              </>
                            ) : (
                              <>
                                <Square className="w-3 h-3" /> Select All
                              </>
                            )}
                          </button>

                          {selectedPages.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPages([]);
                                  lastClickedPageRef.current = null;
                                }}
                                className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white text-[9px] font-black uppercase tracking-widest cursor-pointer"
                              >
                                Clear
                              </button>
                              <button
                                type="button"
                                onClick={handleBulkDeleteSelectedPages}
                                className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-[0_0_12px_rgba(220,38,38,0.4)] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" /> Delete Selected ({selectedPages.length})
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
                        {formData.pages.map((url, i) => {
                          const isSelected = selectedPages.includes(i);
                          const isBroken = brokenPageIndices.includes(i);
                          const retryCount = pageRetryCounters[i] || 0;
                          const displaySrc = normalizeMangaPageUrl(url, retryCount);

                          return (
                            <div
                              key={i}
                              draggable
                              onClick={e => handleTogglePageSelection(i, e)}
                              onDragStart={e => handleDragStart(e, i)}
                              onDragEnter={() => setDragOverItem(i)}
                              onDragEnd={() => {
                                setDraggedItem(null);
                                setDragOverItem(null);
                              }}
                              onDragOver={e => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              onDrop={e => handleDrop(e, i)}
                              className={`relative aspect-[2/3] rounded-lg overflow-hidden cursor-grab border-2 select-none group/page transition-all ${
                                isBroken
                                  ? 'border-red-500 bg-red-950/20'
                                  : isSelected
                                  ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50 scale-[0.97]'
                                  : dragOverItem === i
                                  ? 'border-white border-dashed'
                                  : 'border-zinc-800 hover:border-zinc-600'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={e => handleTogglePageSelection(i, e)}
                                className={`absolute top-1 left-1 z-30 flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-black cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                    : 'bg-black/90 text-white border-zinc-700 hover:border-[#fe9a00]'
                                }`}
                              >
                                {isSelected ? (
                                  <CheckSquare className="w-3 h-3 stroke-[2.5]" />
                                ) : (
                                  <Square className="w-3 h-3 text-zinc-400" />
                                )}
                                <span>PG {i + 1}</span>
                              </button>

                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  openHotspotEditor(i, 'info');
                                }}
                                className="absolute bottom-1 right-10 z-20 bg-black/80 p-1.5 rounded-full border border-zinc-700 text-[#fe9a00] hover:bg-[#fe9a00] hover:text-black cursor-pointer"
                                title="Author Comments Hotspot"
                              >
                                <MapPin className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  openHotspotEditor(i, 'share');
                                }}
                                className="absolute bottom-1 right-1 z-20 bg-black/80 p-1.5 rounded-full border border-zinc-700 text-red-500 hover:bg-red-500 hover:text-white cursor-pointer"
                                title="Hype Share Zone Hotspot"
                              >
                                <Share2 className="w-4 h-4" />
                              </button>

                              <img
                                src={displaySrc}
                                alt={`Pg ${i + 1}`}
                                draggable={false}
                                onError={() => handlePageImageError(i)}
                                onLoad={() => handlePageImageLoad(i)}
                                className={`w-full h-full object-cover pointer-events-none ${
                                  isBroken ? 'opacity-20' : ''
                                }`}
                              />

                              {isBroken && (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-2 text-center bg-black/80 gap-1.5">
                                  <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
                                  <span className="text-[8px] font-black uppercase tracking-widest text-red-400 leading-tight">
                                    Upload Timed Out
                                  </span>
                                  <div className="flex flex-col gap-1 w-full px-1 pointer-events-auto">
                                    <button
                                      type="button"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setReplacingPageIndex(i);
                                      }}
                                      className="w-full py-1 px-1.5 rounded bg-[#fe9a00] hover:bg-white text-black text-[8px] font-black uppercase tracking-wider cursor-pointer"
                                    >
                                      Replace PG {i + 1}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setBrokenPageIndices(prev => prev.filter(idx => idx !== i));
                                        setPageRetryCounters(prev => ({
                                          ...prev,
                                          [i]: (prev[i] || 0) + 1
                                        }));
                                      }}
                                      className="w-full py-1 px-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[8px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <RefreshCw className="w-2.5 h-2.5" /> Retry Load
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="absolute inset-0 bg-black/75 opacity-0 group-hover/page:opacity-100 flex flex-col justify-between p-1 z-10 pointer-events-none transition-opacity">
                                <div className="flex justify-end w-full gap-1 pointer-events-auto">
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setReplacingPageIndex(i);
                                    }}
                                    className="p-1 bg-black/80 rounded text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                                    title="Replace This Page Image"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setCropTarget('thumbnail');
                                      setCropSourceImage(normalizeMangaPageUrl(url));
                                    }}
                                    className="p-1 bg-black/80 rounded text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                                    title="Crop as Chapter Thumbnail"
                                  >
                                    <Crop className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      removePage(i);
                                    }}
                                    className="p-1 bg-black/80 rounded text-zinc-300 hover:text-red-500 cursor-pointer"
                                    title="Delete Page"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                                <div className="flex justify-between w-full pointer-events-auto pb-7">
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      movePage(i, 'left');
                                    }}
                                    className="p-1 bg-black/80 rounded text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                                  >
                                    <ChevronLeft className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      movePage(i, 'right');
                                    }}
                                    className="p-1 bg-black/80 rounded text-zinc-300 hover:text-[#fe9a00] cursor-pointer"
                                  >
                                    <ChevronRight className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <Dropzone
                    label="+ Add Pages (Tip: Upload 5–8 pages at a time to avoid DB timeouts)"
                    multiple
                    height="p-6"
                    folderPath="manga-pages"
                    onUploadComplete={(urls: any) => {
                      const validUrls = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
                      setFormData(prev => ({ ...prev, pages: [...prev.pages, ...validUrls] }));
                      if (setIsDirty) setIsDirty(true);
                      if (onDirty) onDirty();
                    }}
                  />
                </div>
              </div>

              {/* ===============================================================
                  UNIFIED RELEASE TIMING BAR (RIGHT INSIDE CHAPTER UPLOADER!)
                  Handles Rotation Queue, Off-Day Drops (New Year's!), Cold Drops, & Hidden Drafts
              =============================================================== */}
              <div className="bg-black border-2 border-[#fe9a00]/45 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> When Should This Chapter Drop?
                    </span>
                    <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
                      Pick a normal rotation slot, any special off-day date (like New Year&apos;s Day), an instant Cold Drop, or a Hidden Draft.
                    </p>
                  </div>

                  {releaseMode !== 'hidden_draft' && (
                    <label className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 px-3 py-1.5 rounded-xl text-[9.5px] font-black uppercase text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={queuePushAlert}
                        onChange={e => setQueuePushAlert(e.target.checked)}
                        className="accent-[#fe9a00]"
                      />
                      <Bell className="w-3 h-3 text-[#fe9a00]" />
                      <span>Auto-Send Push Alert</span>
                    </label>
                  )}
                </div>

                {/* 4 Clear Release Mode Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReleaseMode('auto_track')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      releaseMode === 'auto_track'
                        ? 'bg-[#fe9a00] text-black border-white shadow-lg'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" /> 1. Normal Rotation
                    </div>
                    <div
                      className={`text-[9px] font-bold mt-1 leading-snug ${
                        releaseMode === 'auto_track' ? 'text-black/85' : 'text-zinc-400'
                      }`}
                    >
                      {formatReadableEst(nextAutoRotationIso)}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReleaseMode('custom_date')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      releaseMode === 'custom_date'
                        ? 'bg-[#fe9a00] text-black border-white shadow-lg'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" /> 2. Specific Date / Event
                    </div>
                    <div
                      className={`text-[9px] font-bold mt-1 leading-snug ${
                        releaseMode === 'custom_date' ? 'text-black/85' : 'text-zinc-400'
                      }`}
                    >
                      Any day (e.g. New Year&apos;s) • Keeps rotation intact
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReleaseMode('live_now')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      releaseMode === 'live_now'
                        ? 'bg-emerald-400 text-black border-white shadow-lg'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 shrink-0 fill-current" /> 3. Cold Drop Live Now
                    </div>
                    <div
                      className={`text-[9px] font-bold mt-1 leading-snug ${
                        releaseMode === 'live_now' ? 'text-black/85' : 'text-zinc-400'
                      }`}
                    >
                      Publishes immediately upon clicking Save
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReleaseMode('hidden_draft')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      releaseMode === 'hidden_draft'
                        ? 'bg-zinc-200 text-black border-white shadow-lg'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 shrink-0" /> 4. Hidden Draft
                    </div>
                    <div
                      className={`text-[9px] font-bold mt-1 leading-snug ${
                        releaseMode === 'hidden_draft' ? 'text-black/85' : 'text-zinc-400'
                      }`}
                    >
                      Save pages safely without scheduling yet
                    </div>
                  </button>
                </div>

                {/* Specific Date / Event Controls (With 1-Click New Year's Day Preset!) */}
                {releaseMode === 'custom_date' && (
                  <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-3.5 space-y-3 animate-fade-in">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[9.5px] font-black uppercase text-amber-300">
                        Pick Exact Drop Date &amp; Time (Eastern Time • Does NOT alter weekly rotation)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCustomReleaseDate('2027-01-01');
                            setCustomReleaseTime('09:00');
                            setCustomAlertHeadline("🎆 New Year's Day Special Drop!");
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#fe9a00]/20 hover:bg-[#fe9a00] text-amber-200 hover:text-black border border-[#fe9a00]/60 text-[9px] font-black uppercase cursor-pointer"
                        >
                          🎆 Jan 1 (New Year&apos;s Day • 9 AM EST)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomReleaseDate('2027-01-01');
                            setCustomReleaseTime('00:01');
                            setCustomAlertHeadline('🎆 Midnight New Year Drop!');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-white text-zinc-300 hover:text-black border border-zinc-700 text-[9px] font-black uppercase cursor-pointer"
                        >
                          🕛 Jan 1 Midnight EST
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const tmrw = new Date(Date.now() + 86400000);
                            setCustomReleaseDate(formatDateInput(tmrw));
                            setCustomReleaseTime('09:00');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-white text-zinc-300 hover:text-black border border-zinc-700 text-[9px] font-black uppercase cursor-pointer"
                        >
                          Tomorrow 9 AM
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                          Release Date *
                        </label>
                        <input
                          type="date"
                          value={customReleaseDate}
                          onChange={e => setCustomReleaseDate(e.target.value)}
                          className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                          Time (EST) *
                        </label>
                        <input
                          type="time"
                          value={customReleaseTime}
                          onChange={e => setCustomReleaseTime(e.target.value)}
                          className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                          Optional Push Headline
                        </label>
                        <input
                          type="text"
                          value={customAlertHeadline}
                          onChange={e => setCustomAlertHeadline(e.target.value)}
                          placeholder="New Chapter Drop!"
                          className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={handleSaveToVault}
                disabled={isSaving || !formData.chapterNumber || formData.pages.length === 0}
                className={`w-full font-black uppercase tracking-widest py-4 rounded-xl cursor-pointer transition-all disabled:opacity-50 text-xs sm:text-sm ${
                  releaseMode === 'live_now'
                    ? 'bg-emerald-400 hover:bg-white text-black shadow-[0_0_24px_rgba(52,211,153,0.4)]'
                    : 'bg-[#fe9a00] hover:bg-white text-black shadow-[0_0_24px_rgba(254,154,0,0.3)]'
                }`}
              >
                {isSaving
                  ? 'Saving Chapter...'
                  : releaseMode === 'live_now'
                  ? `⚡ ${targetChapter === 'new' ? 'Upload & Cold-Drop' : 'Save & Push'} Chapter ${formData.chapterNumber} LIVE NOW`
                  : releaseMode === 'custom_date'
                  ? `🎯 ${targetChapter === 'new' ? 'Upload & Schedule' : 'Save & Schedule'} Ch. ${formData.chapterNumber} for ${customReleaseDate}`
                  : releaseMode === 'hidden_draft'
                  ? `🔒 Save Chapter ${formData.chapterNumber} as Hidden Draft`
                  : `📅 ${targetChapter === 'new' ? 'Upload & Queue' : 'Save & Queue'} Ch. ${formData.chapterNumber} (${formatReadableEst(nextAutoRotationIso)})`}
              </button>
            </div>
          </div>

          {/* RIGHT SIDEBAR: UPLOADED CHAPTERS WITH 1-CLICK COLD DROP, DATE PICKER & HIDE */}
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl shadow-md flex flex-col max-h-[920px]">
            <div className="flex flex-col justify-center items-center mb-5 pb-4 border-b border-zinc-800 text-center gap-1.5">
              <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
                Uploaded Chapters ({existingChapters.length})
              </h3>
              <p className="text-[10px] font-bold text-zinc-400 leading-relaxed px-2">
                Click any chapter to edit pages, or use the quick buttons on any row to <strong className="text-emerald-300">Cold Drop Live</strong>, <strong className="text-amber-300">Change Date</strong>, or <strong className="text-zinc-200">Hide</strong> right here.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto pr-1.5 space-y-2.5 custom-scrollbar">
              {existingChapters.map(ch => {
                const isPulled = !ch.is_published;
                const isLive = isChapterCurrentlyLive(ch);
                const isBusy = quickActionId === String(ch.id);
                const isEditingDate = inlineDateEditId === String(ch.id);
                const isRtl =
                  ch.reading_direction === 'rtl' ||
                  (!ch.reading_direction && isDefaultRtlSeries(targetSeries));
                const scheduledDateLabel = ch.publish_at
                  ? new Date(ch.publish_at).toLocaleDateString('en-US', {
                      timeZone: 'America/New_York',
                      month: 'short',
                      day: 'numeric'
                    })
                  : 'Queued';

                return (
                  <div
                    key={ch.id}
                    onClick={() => {
                      loadedChapterIdRef.current = '';
                      setTargetChapter(ch.id);
                      if (setIsDirty) setIsDirty(false);
                      if (onClean) onClean();
                    }}
                    className={`rounded-xl p-3 space-y-2.5 group cursor-pointer transition-colors border ${
                      String(targetChapter) === String(ch.id)
                        ? 'bg-zinc-800 border-[#fe9a00]'
                        : 'bg-black border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-zinc-800 overflow-hidden shrink-0">
                        <img
                          src={
                            ch.thumbnail_url
                              ? normalizeMangaPageUrl(ch.thumbnail_url)
                              : 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/placeholder-thumb.jpg'
                          }
                          className={`w-full h-full object-cover ${isPulled ? 'grayscale opacity-40' : ''}`}
                          alt="Thumb"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white uppercase tracking-wider">
                              CH. {ch.chapter_number}
                            </span>
                            {isRtl && (
                              <span className="text-[8px] font-black uppercase bg-amber-950 text-[#fe9a00] border border-[#fe9a00]/40 px-1.5 py-0.5 rounded">
                                R ← L
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[8px] px-2 py-0.5 rounded font-black tracking-wider uppercase ${
                              isPulled
                                ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                                : isLive
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/40'
                            }`}
                          >
                            {isPulled ? 'Hidden Draft' : isLive ? 'Live' : `Drops ${scheduledDateLabel}`}
                          </span>
                        </div>
                        <h4 className="text-[11px] text-zinc-400 font-bold truncate">
                          {ch.title || `Chapter ${ch.chapter_number}`}
                        </h4>
                      </div>

                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          handleDeleteChapter(ch.id, ch.chapter_number);
                        }}
                        className="text-zinc-500 hover:text-red-500 p-1.5 cursor-pointer shrink-0"
                        title="Permanently Delete Chapter"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick Inline Action Strip: Cold Drop / Set Date / Hide */}
                    <div
                      onClick={e => e.stopPropagation()}
                      className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-zinc-800/80"
                    >
                      {!isLive && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={e => handleQuickColdDropChapter(ch, e)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 text-[8.5px] font-black uppercase flex items-center gap-1 cursor-pointer"
                        >
                          <Zap className="w-2.5 h-2.5 fill-current" /> Drop Live Now
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={e => {
                          e.stopPropagation();
                          if (isEditingDate) {
                            setInlineDateEditId(null);
                          } else {
                            setInlineDateEditId(String(ch.id));
                            setInlineDateVal(
                              ch.publish_at
                                ? formatDateInput(new Date(ch.publish_at))
                                : '2027-01-01'
                            );
                            setInlineTimeVal(formatEstTimeFromIso(ch.publish_at));
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-zinc-700 text-[8.5px] font-black uppercase flex items-center gap-1 cursor-pointer"
                      >
                        <Clock className="w-2.5 h-2.5" />
                        {isEditingDate ? 'Cancel' : 'Set Date'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={e => handleQuickToggleHideChapter(ch, e)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-[8.5px] font-black uppercase flex items-center gap-1 cursor-pointer ml-auto"
                      >
                        {isPulled ? (
                          <>
                            <Eye className="w-2.5 h-2.5 text-emerald-400" /> Unhide
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-2.5 h-2.5 text-red-400" /> Hide
                          </>
                        )}
                      </button>
                    </div>

                    {/* Expandable 1-Click Date Override (Includes New Year's Day Button!) */}
                    {isEditingDate && (
                      <div
                        onClick={e => e.stopPropagation()}
                        className="bg-zinc-950 border border-[#fe9a00]/60 rounded-xl p-2.5 space-y-2 animate-fade-in"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[8px] font-black uppercase text-amber-300">
                            Reschedule Ch. {ch.chapter_number} (EST)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setInlineDateVal('2027-01-01');
                              setInlineTimeVal('09:00');
                            }}
                            className="px-2 py-0.5 rounded bg-[#fe9a00]/20 hover:bg-[#fe9a00] text-amber-200 hover:text-black text-[8px] font-black uppercase cursor-pointer"
                          >
                            🎆 Jan 1 (New Year&apos;s)
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="date"
                            value={inlineDateVal}
                            onChange={e => setInlineDateVal(e.target.value)}
                            className="flex-1 bg-black border border-zinc-700 rounded px-2 py-1 text-[10px] font-bold text-white"
                          />
                          <input
                            type="time"
                            value={inlineTimeVal}
                            onChange={e => setInlineTimeVal(e.target.value)}
                            className="w-20 bg-black border border-zinc-700 rounded px-1.5 py-1 text-[10px] font-bold text-white"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={e => handleQuickSaveInlineDate(ch, e)}
                            className="px-2.5 py-1 rounded bg-[#fe9a00] hover:bg-white text-black text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" /> Save
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

## File: src/seriesHeroSync.ts
```typescript
import { supabase } from './supabase';
import { saveGraphicAssetRecord } from './Components/GraphicAssetLibraryPicker';
import {
  isCompletedRunSeries,
  isActiveOneShotWednesday,
  getOneShotRemainingMs,
  isChapterReleasedForUser
} from './oneshotWednesday';

// Series Release Hero Banner stays live for 24 hours (auto-clears the day after a new chapter drops!)
export const RELEASE_HERO_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface ReleaseHeroArtFraming {
  pcPanX?: number; // 0..100 (default 50)
  pcPanY?: number; // 0..100 (default 24)
  pcZoom?: number; // 100..240 % (default 100)
  mobilePanX?: number; // 0..100 (default 50)
  mobilePanY?: number; // 0..100 (default 22)
  mobileZoom?: number; // 100..240 % (default 100)
  forceCoverOnlyOnMobile?: boolean; // when true, uses pan/zoom on cover art instead of auto-compositing character cutout
}

export const DEFAULT_RELEASE_HERO_FRAMING: Required<ReleaseHeroArtFraming> = {
  pcPanX: 50,
  pcPanY: 24,
  pcZoom: 100,
  mobilePanX: 50,
  mobilePanY: 22,
  mobileZoom: 100,
  forceCoverOnlyOnMobile: false
};

export const isSeriesReleaseSlideActive = (
  seriesSlug: string,
  allSeries: any[],
  latestChapters: any[],
  isPlusSubscriber: boolean
): { active: boolean; latestPublishMs: number } => {
  const cleanSlug = String(seriesSlug || '').trim().toLowerCase();
  if (!cleanSlug) return { active: false, latestPublishMs: 0 };

  const seriesObj = (allSeries || []).find(
    (s: any) => String(s?.slug || '').trim().toLowerCase() === cleanSlug
  );
  if (!seriesObj || seriesObj.is_hidden) return { active: false, latestPublishMs: 0 };

  const now = Date.now();
  let newestDropMs = 0;

  for (const ch of latestChapters || []) {
    if (!ch?.is_published) continue;
    if (String(ch.series_slug || '').trim().toLowerCase() !== cleanSlug) continue;
    const rawIso = ch.publish_at || ch.created_at;
    if (!rawIso) continue;
    if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) continue;

    const releaseMs = new Date(rawIso).getTime();
    if (isNaN(releaseMs)) continue;

    // For PLUS users, their 24h window starts at Early Access unlock (and also stays active through 24h after official public drop)
    const effectiveUnlockMs =
      isPlusSubscriber && ch.publish_at
        ? releaseMs - 12 * 60 * 60 * 1000
        : releaseMs;

    const ageFromUnlock = now - effectiveUnlockMs;
    const ageFromOfficial = now - releaseMs;
    const withinWindow =
      (ageFromUnlock >= 0 && ageFromUnlock < RELEASE_HERO_WINDOW_MS) ||
      (ageFromOfficial >= 0 && ageFromOfficial < RELEASE_HERO_WINDOW_MS);

    if (withinWindow && releaseMs > newestDropMs) {
      newestDropMs = releaseMs;
    }
  }

  return { active: newestDropMs > 0, latestPublishMs: newestDropMs };
};

export const isOneShotSlideActive = (
  seriesSlug: string,
  allSeries: any[],
  isPlusSubscriber: boolean = false
): { active: boolean; sortMs: number } => {
  if (isPlusSubscriber) return { active: false, sortMs: 0 };
  const cleanSlug = String(seriesSlug || '').trim().toLowerCase();
  if (!cleanSlug) return { active: false, sortMs: 0 };

  const seriesObj = (allSeries || []).find(
    (s: any) => String(s?.slug || '').trim().toLowerCase() === cleanSlug
  );
  if (!seriesObj || seriesObj.is_hidden) return { active: false, sortMs: 0 };

  const remainingMs = getOneShotRemainingMs(seriesObj, allSeries);
  const unlocked = isActiveOneShotWednesday(seriesObj, allSeries) && remainingMs > 0;

  return {
    active: unlocked,
    sortMs: unlocked ? remainingMs : 0
  };
};

const drawPill = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

const loadCorsImage = (url: string): Promise<HTMLImageElement | null> =>
  new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

const drawMangaStageHalftone = (
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number
) => {
  ctx.save();
  ctx.fillStyle = 'rgba(254, 154, 0, 0.055)';
  const step = 20;
  for (let x = x0 + 10; x < x0 + w; x += step) {
    for (let y = y0 + 10; y < y0 + h; y += step) {
      const fade = 1 - Math.min(1, (x - x0) / Math.max(1, w * 0.95));
      const r = Math.max(0.8, 2.4 * fade);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
};

const clampPct = (val: number | undefined, fallback: number) =>
  typeof val === 'number' && Number.isFinite(val)
    ? Math.max(0, Math.min(100, val))
    : fallback;

const clampZoom = (val: number | undefined, fallback = 100) =>
  typeof val === 'number' && Number.isFinite(val)
    ? Math.max(70, Math.min(260, val))
    : fallback;

const drawArtworkInViewport = (
  ctx: CanvasRenderingContext2D,
  primaryImg: HTMLImageElement | null,
  secondaryImg: HTMLImageElement | null,
  vx: number,
  vy: number,
  vw: number,
  vh: number,
  isMobileViewport: boolean,
  framing?: ReleaseHeroArtFraming
) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(vx, vy, vw, vh);
  ctx.clip();

  ctx.fillStyle = '#121215';
  ctx.fillRect(vx, vy, vw, vh);

  const panX = isMobileViewport
    ? clampPct(framing?.mobilePanX, DEFAULT_RELEASE_HERO_FRAMING.mobilePanX)
    : clampPct(framing?.pcPanX, DEFAULT_RELEASE_HERO_FRAMING.pcPanX);
  const panY = isMobileViewport
    ? clampPct(framing?.mobilePanY, DEFAULT_RELEASE_HERO_FRAMING.mobilePanY)
    : clampPct(framing?.pcPanY, DEFAULT_RELEASE_HERO_FRAMING.pcPanY);
  const zoomFactor =
    (isMobileViewport
      ? clampZoom(framing?.mobileZoom, DEFAULT_RELEASE_HERO_FRAMING.mobileZoom)
      : clampZoom(framing?.pcZoom, DEFAULT_RELEASE_HERO_FRAMING.pcZoom)) / 100;

  const hasCustomMobileAdjustment =
    isMobileViewport &&
    (Math.abs(panX - DEFAULT_RELEASE_HERO_FRAMING.mobilePanX) > 0.5 ||
      Math.abs(panY - DEFAULT_RELEASE_HERO_FRAMING.mobilePanY) > 0.5 ||
      Math.abs(zoomFactor - 1) > 0.01 ||
      Boolean(framing?.forceCoverOnlyOnMobile));

  const bgSource = primaryImg || secondaryImg;
  if (bgSource) {
    const bw = Math.max(1, bgSource.naturalWidth || vw);
    const bh = Math.max(1, bgSource.naturalHeight || vh);

    // 1. Atmospheric dark blurred fill behind everything (guarantees zero empty bars even when zoomed out < 100%)
    const blurScale = Math.max(vw / bw, vh / bh) * 1.14;
    ctx.save();
    ctx.filter = 'blur(24px) brightness(0.45) saturate(1.15)';
    ctx.drawImage(
      bgSource,
      vx + (vw - bw * blurScale) / 2,
      vy + (vh - bh * blurScale) / 2,
      bw * blurScale,
      bh * blurScale
    );
    ctx.restore();

    const imgAspect = bw / bh;
    const viewAspect = vw / vh;

    if (!isMobileViewport) {
      // PC Right Viewport (~1.86:1): panX / panY / zoomFactor control exact framing!
      const coverScale = Math.max(vw / bw, vh / bh) * zoomFactor;
      const dw = bw * coverScale;
      const dh = bh * coverScale;
      const dx = vx + (vw - dw) * (panX / 100);
      const dy = vy + (vh - dh) * (panY / 100);
      ctx.drawImage(bgSource, dx, dy, dw, dh);
    } else {
      // Mobile Top Viewport (900 x 870):
      // If user dragged/zoomed mobile framing OR toggled cover-only, apply panX/panY/zoom directly so what they drag matches 1:1!
      if (
        !hasCustomMobileAdjustment &&
        imgAspect > 2.15 &&
        secondaryImg &&
        secondaryImg !== bgSource
      ) {
        const bgSc = Math.max(vw / bw, vh / bh);
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.drawImage(
          bgSource,
          vx + (vw - bw * bgSc) * (panX / 100),
          vy + (vh - bh * bgSc) * 0.3,
          bw * bgSc,
          bh * bgSc
        );
        ctx.restore();

        const cw = Math.max(1, secondaryImg.naturalWidth || 600);
        const ch = Math.max(1, secondaryImg.naturalHeight || 900);
        const charSc = Math.min((vw * 0.94) / cw, (vh * 0.96) / ch) * zoomFactor;
        const cdw = cw * charSc;
        const cdh = ch * charSc;
        const charDx = vx + (vw - cdw) * (panX / 100);
        const charDy = vy + (vh - cdh) * Math.min(1, Math.max(0, panY / 100 + 0.55));
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 28;
        ctx.drawImage(secondaryImg, charDx, charDy, cdw, cdh);
        ctx.restore();
      } else {
        const baseCoverScale =
          !hasCustomMobileAdjustment && imgAspect / viewAspect > 2.2
            ? Math.max((vw * 1.0) / bw, (vh * 0.82) / bh)
            : Math.max(vw / bw, vh / bh);
        const sc = baseCoverScale * zoomFactor;
        const dw = bw * sc;
        const dh = bh * sc;
        const dx = vx + (vw - dw) * (panX / 100);
        const dy = vy + (vh - dh) * (panY / 100);
        ctx.drawImage(bgSource, dx, dy, dw, dh);
      }
    }
  }

  // Subtle inner edge vignette
  const vig = ctx.createLinearGradient(vx, vy, vx, vy + vh);
  vig.addColorStop(0, 'rgba(0,0,0,0.18)');
  vig.addColorStop(0.2, 'rgba(0,0,0,0)');
  vig.addColorStop(0.82, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(vx, vy, vw, vh);

  ctx.restore();
};

export const renderSeriesHeroBannerBlob = async (
  series: any,
  variant: 'desktop' | 'mobile',
  opts?: { isOneshot?: boolean; framing?: ReleaseHeroArtFraming }
): Promise<Blob | null> => {
  const isDesktop = variant === 'desktop';
  const W = isDesktop ? 1800 : 900;
  const H = isDesktop ? 600 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const [coverImg, charImg, logoImg] = await Promise.all([
    loadCorsImage(series?.cover_url || ''),
    loadCorsImage(series?.character_url || ''),
    loadCorsImage(series?.logo_url || '')
  ]);

  const isOneshot = Boolean(opts?.isOneshot);
  const badgeLabel = isOneshot ? '⚡ ONE-SHOT WEDNESDAY' : '🔥 NEW CHAPTER OUT NOW';
  const subLabel = isOneshot
    ? 'FREE 24-HOUR VAULT UNLOCK'
    : `BY ${String(series?.creator_name || 'SATURDAY AM').toUpperCase()}`;
  const ctaText = isOneshot ? 'READ FREE NOW  →' : 'READ CHAPTER  →';

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, W, H);

  if (isDesktop) {
    const cutTopX = 716;
    const cutBotX = 652;
    const stageCenterX = 338;

    drawArtworkInViewport(
      ctx,
      coverImg,
      charImg,
      cutBotX - 12,
      0,
      W - (cutBotX - 12),
      H,
      false,
      opts?.framing
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cutTopX + 18, 0);
    ctx.lineTo(cutBotX + 18, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.filter = 'blur(14px)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cutTopX, 0);
    ctx.lineTo(cutBotX, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const panelGrad = ctx.createLinearGradient(0, 0, cutTopX, H);
    panelGrad.addColorStop(0, '#09090b');
    panelGrad.addColorStop(0.7, '#0e0e12');
    panelGrad.addColorStop(1, '#16161d');
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.clip();
    drawMangaStageHalftone(ctx, 0, 0, cutTopX, H);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.75)';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#fe9a00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cutTopX, -4);
    ctx.lineTo(cutBotX, H + 4);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cutTopX - 8, 0);
    ctx.lineTo(cutBotX - 8, H);
    ctx.stroke();
    ctx.restore();

    ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
    const pillW = Math.min(560, ctx.measureText(badgeLabel).width + 44);
    const pillH = 42;
    const pillX = stageCenterX - pillW / 2;
    const pillY = 44;

    ctx.save();
    ctx.fillStyle = 'rgba(254, 154, 0, 0.14)';
    drawPill(ctx, pillX, pillY, pillW, pillH, 21);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fe9a00';
    ctx.stroke();
    ctx.fillStyle = '#fe9a00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, stageCenterX, pillY + pillH / 2 + 1);
    ctx.restore();

    const logoZoneTop = 112;
    const logoZoneH = 286;
    const maxLogoW = 552;
    const maxLogoH = 264;

    if (logoImg) {
      const lwNat = Math.max(1, logoImg.naturalWidth || 600);
      const lhNat = Math.max(1, logoImg.naturalHeight || 300);
      const lScale = Math.min(maxLogoW / lwNat, maxLogoH / lhNat);
      const lw = lwNat * lScale;
      const lh = lhNat * lScale;
      const lx = stageCenterX - lw / 2;
      const ly = logoZoneTop + (logoZoneH - lh) / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.22)';
      ctx.shadowBlur = 22;
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let titleFont = 56;
      const upTitle = String(series?.title || '').toUpperCase();
      ctx.font = `italic 900 ${titleFont}px "Unbounded", Impact, sans-serif`;
      while (ctx.measureText(upTitle).width > maxLogoW && titleFont > 26) {
        titleFont -= 2;
        ctx.font = `italic 900 ${titleFont}px "Unbounded", Impact, sans-serif`;
      }
      ctx.fillText(upTitle, stageCenterX, logoZoneTop + logoZoneH / 2);
      ctx.restore();
    }

    ctx.save();
    ctx.font = '800 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#d4d4d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subLabel, stageCenterX, 434);
    ctx.restore();

    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    const ctaW = Math.min(540, Math.max(330, ctx.measureText(ctaText).width + 82));
    const ctaH = 66;
    const ctaX = stageCenterX - ctaW / 2;
    const ctaY = 476;

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.45)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, ctaX, ctaY, ctaW, ctaH, 18);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, stageCenterX, ctaY + ctaH / 2 + 1);
    ctx.restore();
  } else {
    const cutLeftY = 858;
    const cutRightY = 824;

    drawArtworkInViewport(
      ctx,
      coverImg,
      charImg,
      0,
      0,
      W,
      cutLeftY + 12,
      true,
      opts?.framing
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, cutLeftY - 16);
    ctx.lineTo(W, cutRightY - 16);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.filter = 'blur(16px)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, cutLeftY);
    ctx.lineTo(W, cutRightY);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const mobGrad = ctx.createLinearGradient(0, cutRightY, 0, H);
    mobGrad.addColorStop(0, '#0c0c10');
    mobGrad.addColorStop(0.35, '#09090b');
    mobGrad.addColorStop(1, '#050507');
    ctx.fillStyle = mobGrad;
    ctx.fill();
    ctx.clip();
    drawMangaStageHalftone(ctx, 0, cutRightY, W, H - cutRightY);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.8)';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#fe9a00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-4, cutLeftY);
    ctx.lineTo(W + 4, cutRightY);
    ctx.stroke();
    ctx.restore();

    ctx.font = '900 20px "Plus Jakarta Sans", sans-serif';
    const mPillW = Math.min(W - 96, ctx.measureText(badgeLabel).width + 56);
    const mPillH = 48;
    const mPillX = (W - mPillW) / 2;
    const midSlashY = (cutLeftY + cutRightY) / 2;
    const mPillY = midSlashY - mPillH / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#09090b';
    drawPill(ctx, mPillX, mPillY, mPillW, mPillH, 24);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fe9a00';
    ctx.stroke();
    ctx.fillStyle = '#fe9a00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, W / 2, mPillY + mPillH / 2 + 1);
    ctx.restore();

    const mLogoTop = 884;
    const mLogoZoneH = 248;
    const maxMLogoW = W * 0.8;
    const maxMLogoH = 228;

    if (logoImg) {
      const lwNat = Math.max(1, logoImg.naturalWidth || 600);
      const lhNat = Math.max(1, logoImg.naturalHeight || 300);
      const lScale = Math.min(maxMLogoW / lwNat, maxMLogoH / lhNat);
      const lw = lwNat * lScale;
      const lh = lhNat * lScale;
      const lx = (W - lw) / 2;
      const ly = mLogoTop + (mLogoZoneH - lh) / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.22)';
      ctx.shadowBlur = 22;
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let tSize = 62;
      const upT = String(series?.title || '').toUpperCase();
      ctx.font = `italic 900 ${tSize}px "Unbounded", Impact, sans-serif`;
      while (ctx.measureText(upT).width > maxMLogoW && tSize > 28) {
        tSize -= 2;
        ctx.font = `italic 900 ${tSize}px "Unbounded", Impact, sans-serif`;
      }
      ctx.fillText(upT, W / 2, mLogoTop + mLogoZoneH / 2);
      ctx.restore();
    }

    ctx.save();
    ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#d4d4d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subLabel, W / 2, 1166);
    ctx.restore();

    const mCtaText = isOneshot ? 'READ FREE NOW  →' : 'READ NEW CHAPTER  →';
    const mCtaW = W - 128;
    const mCtaH = 80;
    const mCtaX = 64;
    const mCtaY = 1212;

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.48)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, mCtaX, mCtaY, mCtaW, mCtaH, 22);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = '900 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mCtaText, W / 2, mCtaY + mCtaH / 2 + 1);
    ctx.restore();
  }

  return new Promise(resolve => {
    canvas.toBlob(b => resolve(b), 'image/webp', 0.92);
  });
};

export const generateAndSaveSeriesHeroPair = async (
  series: any,
  allSeries: any[] = [],
  opts?: { isOneshotOverride?: boolean; framing?: ReleaseHeroArtFraming }
): Promise<{ desktopUrl: string; mobileUrl: string; isOneshot: boolean } | null> => {
  if (!series?.slug || !(series?.cover_url || series?.character_url)) return null;
  const isOneshot =
    opts?.isOneshotOverride !== undefined
      ? opts.isOneshotOverride
      : isCompletedRunSeries(series, allSeries);

  const [pcBlob, mobBlob] = await Promise.all([
    renderSeriesHeroBannerBlob(series, 'desktop', {
      isOneshot,
      framing: opts?.framing
    }),
    renderSeriesHeroBannerBlob(series, 'mobile', {
      isOneshot,
      framing: opts?.framing
    })
  ]);
  if (!pcBlob || !mobBlob) return null;

  const slugClean = String(series.slug).replace(/[^a-z0-9-_]/gi, '').toLowerCase();
  const pcPath = `hero-banners/series_sync_${slugClean}_pc.webp`;
  const mobPath = `hero-banners/series_sync_${slugClean}_mobile.webp`;

  const [upPc, upMob] = await Promise.all([
    supabase.storage.from('assets').upload(pcPath, pcBlob, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600'
    }),
    supabase.storage.from('assets').upload(mobPath, mobBlob, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600'
    })
  ]);

  const bust = `?v=${Date.now()}`;
  const desktopUrl = !upPc.error
    ? (supabase.storage.from('assets').getPublicUrl(pcPath).data?.publicUrl || '') + bust
    : '';
  const mobileUrl = !upMob.error
    ? (supabase.storage.from('assets').getPublicUrl(mobPath).data?.publicUrl || '') + bust
    : '';

  if (!desktopUrl || !mobileUrl) return null;

  const tagLabel = isOneshot ? 'One-Shot Wed Hero' : 'New Chapter Hero';
  await Promise.all([
    saveGraphicAssetRecord({
      title: `${series.title} — ${tagLabel} (PC 3:1)`,
      category: 'home_banner_desktop',
      image_url: desktopUrl,
      width: 1800,
      height: 600,
      preset_id: 'app_hero_desktop_3_1'
    }),
    saveGraphicAssetRecord({
      title: `${series.title} — ${tagLabel} (Mobile 2:3)`,
      category: 'home_banner_mobile',
      image_url: mobileUrl,
      width: 900,
      height: 1350,
      preset_id: 'app_hero_mobile_2_3'
    })
  ]);

  return { desktopUrl, mobileUrl, isOneshot };
};

export const buildEditableDesignerTemplatesForSeries = (series: any, allSeries: any[] = []) => {
  const isOneshot = isCompletedRunSeries(series, allSeries);
  const headlineLabel = isOneshot ? '⚡ ONE-SHOT WEDNESDAY' : '🔥 NEW CHAPTER OUT NOW';
  const badgeText = isOneshot ? 'FREE TODAY' : 'OUT NOW';
  const ctaLabel = isOneshot ? 'READ FREE NOW  →' : 'READ CHAPTER  →';
  const subLine = isOneshot
    ? 'FREE 24-HOUR VAULT UNLOCK'
    : `BY ${String(series?.creator_name || 'SATURDAY AM').toUpperCase()}`;

  const makeTpl = (isDesktop: boolean) => ({
    id: `tpl_series_${series.slug}_${isDesktop ? 'pc' : 'mob'}`,
    name: `${series.title} (${isDesktop ? 'PC Hero 3:1' : 'Mobile Hero 2:3'})`,
    seriesSlug: series.slug,
    seriesCoverUrl: series.cover_url || series.character_url || '',
    seriesCharUrl: series.character_url || '',
    createdAt: new Date().toISOString(),
    presetId: isDesktop ? 'app_hero_desktop_3_1' : 'app_hero_mobile_2_3',
    layoutMode: 'complete_merch',
    themeId: 'midnight_gold',
    usePhotoOwnBg: true,
    merchFitMode: 'cover',
    artBlurBackdrop: true,
    splitStagePanel: true,
    hideArtGroup: false,
    hideMainHeadline: false,
    hideMainSubtext: false,
    showFlameWatermark: false,
    flameOpacity: 0.12,
    headlineWrapMode: 'single_line',
    promoText: headlineLabel,
    subText: subLine,
    customHeadlineColor: '#fe9a00',
    customSubtextColor: '#d4d4d8',
    textStrokeEnabled: false,
    textStrokeColor: '#000000',
    textStrokeWidth: 5,
    textShadowEnabled: true,
    textShadowColor: '#000000',
    textShadowBlur: 12,
    showCtaButton: true,
    ctaButtonText: isDesktop ? ctaLabel : isOneshot ? 'READ FREE NOW  →' : 'READ NEW CHAPTER  →',
    ctaBgColor: '#fe9a00',
    ctaTextColor: '#000000',
    showPriceBadge: false,
    badgeValue: badgeText,
    badgeSubLabel: '',
    transforms: isDesktop
      ? {
          art: { x: 0.685, y: 0.5, scale: 1.0 },
          headline: { x: 0.188, y: 0.115, scale: 0.36 },
          subtext: { x: 0.188, y: 0.725, scale: 0.9 },
          badge: { x: 0.188, y: 0.12, scale: 0.65 },
          flame: { x: 0.18, y: 0.5, scale: 0.9 },
          cta: { x: 0.188, y: 0.85, scale: 0.96 }
        }
      : {
          art: { x: 0.5, y: 0.315, scale: 1.0 },
          headline: { x: 0.5, y: 0.625, scale: 0.44 },
          subtext: { x: 0.5, y: 0.864, scale: 0.92 },
          badge: { x: 0.5, y: 0.62, scale: 0.75 },
          flame: { x: 0.5, y: 0.8, scale: 0.9 },
          cta: { x: 0.5, y: 0.928, scale: 1.08 }
        },
    characterLayers: [],
    signatureLayers: [],
    logoLayers: series.logo_url
      ? [
          {
            id: `logo_${series.slug}`,
            label: `${series.title} Logo`,
            imageUrl: series.logo_url,
            x: isDesktop ? 0.188 : 0.5,
            y: isDesktop ? 0.425 : 0.748,
            scale: isDesktop ? 1.48 : 1.72,
            shadowEnabled: true,
            glowEnabled: true,
            glowColor: '#ffffff',
            glowBlur: 14,
            hidden: false
          }
        ]
      : [],
    extraCopyBlocks: []
  });

  return [makeTpl(true), makeTpl(false)];
};

export interface SeriesReleaseHeroEntry {
  seriesSlug: string;
  title: string;
  desktopUrl: string;
  mobileUrl: string;
  mode: 'series_release_48h' | 'oneshot_release';
  enabled: boolean;
  isCustomEdited?: boolean;
  framing?: ReleaseHeroArtFraming | null;
  desktopLayout?: any;
  mobileLayout?: any;
  updatedAt: string;
}

export type SeriesReleaseHeroRegistry = Record<string, SeriesReleaseHeroEntry>;

export const fetchSeriesHeroRegistry = async (): Promise<SeriesReleaseHeroRegistry> => {
  try {
    const { data } = await supabase
      .from('app_settings')
      .select('leaderboard_prizes_config')
      .eq('id', 1)
      .maybeSingle();
    const map = data?.leaderboard_prizes_config?.seriesReleaseHeroesV1;
    if (map && typeof map === 'object') return map as SeriesReleaseHeroRegistry;
  } catch {}
  return {};
};

export const upsertSeriesHeroRegistryEntries = async (
  entries: SeriesReleaseHeroEntry[],
  opts?: { forceOverwriteAll?: boolean }
): Promise<SeriesReleaseHeroRegistry> => {
  const { data: row } = await supabase
    .from('app_settings')
    .select('leaderboard_prizes_config')
    .eq('id', 1)
    .maybeSingle();

  const rawCfg =
    row?.leaderboard_prizes_config && typeof row.leaderboard_prizes_config === 'object'
      ? row.leaderboard_prizes_config
      : {};
  const existingMap: SeriesReleaseHeroRegistry =
    rawCfg.seriesReleaseHeroesV1 && typeof rawCfg.seriesReleaseHeroesV1 === 'object'
      ? { ...rawCfg.seriesReleaseHeroesV1 }
      : {};

  for (const entry of entries) {
    if (!entry?.seriesSlug) continue;
    const key = String(entry.seriesSlug).trim().toLowerCase();
    const prev = opts?.forceOverwriteAll ? undefined : existingMap[key];
    existingMap[key] = {
      seriesSlug: entry.seriesSlug,
      title: entry.title || prev?.title || entry.seriesSlug,
      desktopUrl: entry.desktopUrl || prev?.desktopUrl || '',
      mobileUrl: entry.mobileUrl || prev?.mobileUrl || '',
      mode: entry.mode || prev?.mode || 'series_release_48h',
      enabled: entry.enabled !== undefined ? entry.enabled : prev?.enabled ?? true,
      isCustomEdited: opts?.forceOverwriteAll
        ? false
        : entry.isCustomEdited !== undefined
        ? entry.isCustomEdited
        : Boolean(
            prev?.isCustomEdited ||
              String(prev?.desktopUrl || '').includes('series_custom_') ||
              String(prev?.mobileUrl || '').includes('series_custom_')
          ),
      framing: opts?.forceOverwriteAll
        ? null
        : entry.framing !== undefined
        ? entry.framing
        : prev?.framing ?? null,
      desktopLayout: opts?.forceOverwriteAll
        ? null
        : entry.desktopLayout !== undefined
        ? entry.desktopLayout
        : prev?.desktopLayout,
      mobileLayout: opts?.forceOverwriteAll
        ? null
        : entry.mobileLayout !== undefined
        ? entry.mobileLayout
        : prev?.mobileLayout,
      updatedAt: new Date().toISOString()
    };
  }

  const { error } = await supabase
    .from('app_settings')
    .update({
      leaderboard_prizes_config: {
        ...rawCfg,
        seriesReleaseHeroesV1: existingMap
      }
    })
    .eq('id', 1);

  if (error) throw error;
  return existingMap;
};
```

## File: src/MainViews/HomePage.tsx
```typescript
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { SeriesSection } from './SeriesSection';
import { DecoratedAvatar } from '../Components/DecoratedAvatar';
import {
  Menu,
  X,
  Bell,
  CheckCircle,
  RefreshCw,
  Clock,
  ChevronLeft,
  ChevronRight,
  Zap,
  KeyRound,
  Sparkles,
  CheckCircle2,
  Lock,
  Loader2,
  UserPlus,
  Crown,
  ArrowRight
} from 'lucide-react';
import { useTelemetry } from '../Components/useTelemetry';
import {
  FeatureTutorialModal,
  TutorialHelpButton,
  DEFAULT_HOME_CONSOLE_SLIDES
} from '../Components/FeatureTutorialModal';
import {
  isChapterReleasedForUser,
  isActiveOneShotWednesday,
  isInOneShotDebutWindow,
  getOneShotFreeCountdown,
  getOneShotRemainingMs
} from '../oneshotWednesday';
import { redeemUniversalCode } from './Subscription';
import { isStagingEnvironment } from '../stagingFlag';
import {
  isSeriesReleaseSlideActive,
  isOneShotSlideActive
} from '../seriesHeroSync';

const CLOUDFLARE_BASE_URL = 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev';

// Strict 3-Day Window for Latest Chapters Reel
const LATEST_CHAPTERS_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const EARLY_ACCESS_LEAD_MS = 12 * 60 * 60 * 1000;

const getLocalCalendarDateKey = (dateObj = new Date()): string => {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
    dateObj.getDate()
  ).padStart(2, '0')}`;
};

const isNewRelease = (publishAt?: string | null, createdAt?: string | null) => {
  const now = Date.now();
  const candidates = [publishAt, createdAt].filter(Boolean);
  for (const dateStr of candidates) {
    const t = new Date(dateStr as string).getTime();
    if (!isNaN(t) && t <= now + EARLY_ACCESS_LEAD_MS && now - t <= LATEST_CHAPTERS_WINDOW_MS) {
      return true;
    }
  }
  return false;
};

const isWithin24HourDebutSpotlight = (
  seriesData: any,
  latestActivityMs: number,
  allSeries: any[]
) => {
  if (!seriesData) return false;
  const now = Date.now();
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;

  const seriesReleaseMs = new Date(seriesData.publish_at || seriesData.created_at || 0).getTime();
  const effectiveDebutMs =
    !isNaN(seriesReleaseMs) && seriesReleaseMs > 0 ? seriesReleaseMs : latestActivityMs;

  if (effectiveDebutMs <= 0) return false;
  const ageMs = now - effectiveDebutMs;
  if (ageMs < -EARLY_ACCESS_LEAD_MS || ageMs > twentyFourHoursMs) return false;

  return isInOneShotDebutWindow(seriesData, allSeries) || ageMs <= twentyFourHoursMs;
};

const isRecentAddition = (createdAt?: string | null, days = 14) => {
  if (!createdAt) return false;
  const createdTime = new Date(createdAt).getTime();
  if (isNaN(createdTime)) return false;
  const now = Date.now();
  return createdTime <= now && now - createdTime < days * 24 * 60 * 60 * 1000;
};

const isReleasedYet = (publishAt?: string | null) => {
  if (!publishAt) return true;
  return new Date(publishAt).getTime() <= Date.now();
};

let memHeroSlides: any = null;
let memSeriesHeroRegistry: Record<string, any> | null = null;
let memHomeSections: any = null;
let memLatestChapters: any = null;
let memRecentReads: any = null;
let memCompletedChapterIds: Set<string> | null = null;
let memNotifications: any = null;
let memRecentCreators: any = null;
let memRecentCharacters: any = null;
let lastHomeFetchTime = 0;

export const invalidateHomeHeroCache = () => {
  try {
    localStorage.removeItem('am_notifications_cache');
  } catch {}
  memHeroSlides = null;
  memSeriesHeroRegistry = null;
  memHomeSections = null;
  memLatestChapters = null;
  lastHomeFetchTime = 0;
};

if (typeof window !== 'undefined') {
  window.addEventListener('seriesUpdated', () => {
    memLatestChapters = null;
    memSeriesHeroRegistry = null;
    lastHomeFetchTime = 0;
  });
  window.addEventListener('vaultUpdated', () => {
    memLatestChapters = null;
    memSeriesHeroRegistry = null;
    lastHomeFetchTime = 0;
  });
}

const homeTutorialSlides = DEFAULT_HOME_CONSOLE_SLIDES;

export const HomePage = ({
  onNavigate,
  onLoginClick,
  onMenuToggle,
  currentUser,
  userTier
}: any) => {
  const [notifRefreshTick, setNotifRefreshTick] = useState(0);
  useEffect(() => {
    const onNotifRefresh = () => {
      memNotifications = null;
      setNotifRefreshTick(t => t + 1);
    };
    window.addEventListener('notificationsUpdated', onNotifRefresh);
    window.addEventListener('focus', onNotifRefresh);
    return () => {
      window.removeEventListener('notificationsUpdated', onNotifRefresh);
      window.removeEventListener('focus', onNotifRefresh);
    };
  }, []);

  const {
    seriesList = [],
    vaultAvatars = [],
    cardSkins = [],
    vaultFrames = [],
    isLoading
  } = useSeriesData();
  const { trackEvent } = useTelemetry(currentUser?.id);

  const latestChaptersScrollRef = useRef<HTMLDivElement | null>(null);
  const recentReadsScrollRef = useRef<HTMLDivElement | null>(null);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [heroSlides, setHeroSlides] = useState<any[]>(memHeroSlides || []);
  const [seriesHeroRegistry, setSeriesHeroRegistry] = useState<Record<string, any>>(
    memSeriesHeroRegistry || {}
  );
  const [homeSections, setHomeSections] = useState<any[]>(memHomeSections || []);
  const [latestChapters, setLatestChapters] = useState<any[]>(memLatestChapters || []);
  const [recentCreators, setRecentCreators] = useState<any[]>(memRecentCreators || []);
  const [recentCharacters, setRecentCharacters] = useState<any[]>(memRecentCharacters || []);
  const [isLoadingSlides, setIsLoadingSlides] = useState(!memHeroSlides);

  const [recentReads, setRecentReads] = useState<any[]>(memRecentReads || []);
  const [completedChapterIds, setCompletedChapterIds] = useState<Set<string>>(
    () => memCompletedChapterIds || new Set()
  );
  const [notifications, setNotifications] = useState<any[]>(memNotifications || []);
  const [showNotifications, setShowNotifications] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const [personalWinnerNotifs, setPersonalWinnerNotifs] = useState<any[]>([]);

  const [forceTutorial, setForceTutorial] = useState(false);
  const [isRefreshingApp, setIsRefreshingApp] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [secondTick, setSecondTick] = useState<number>(0);

  // --- QUICK-REDEEM MODAL STATE ---
  const [showQuickRedeemModal, setShowQuickRedeemModal] = useState(false);
  const [quickCodeInput, setQuickCodeInput] = useState('');
  const [isRedeemingQuickCode, setIsRedeemingQuickCode] = useState(false);
  const [quickRedeemFeedback, setQuickRedeemFeedback] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    unlockedCreator?: string;
  } | null>(null);

  const isVisitor = !currentUser || userTier === 'visitor';
  const isPlusSubscriber = userTier === 'premium' || Boolean(currentUser?.is_premium);
  const isFreeMember = !isVisitor && !isPlusSubscriber;

  // Award +5 Fandom Points once per local calendar day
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
  }, [currentUser?.id, nowTick]);

  // Check if currentUser won a Top 5 Monthly Contest spot to trigger the Gold Notification Dot
  useEffect(() => {
    if (!currentUser?.id) {
      setPersonalWinnerNotifs([]);
      return;
    }

    supabase
      .from('app_settings')
      .select('leaderboard_prizes_config')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const history = data?.leaderboard_prizes_config?.pastWinnersHistory;
        if (!Array.isArray(history)) return;

        const myWins: any[] = [];
        history.slice(0, 6).forEach((monthEntry: any) => {
          const winners = Array.isArray(monthEntry?.winners) ? monthEntry.winners : [];
          const foundMe = winners.find(
            (w: any) => String(w.user_id || w.id) === String(currentUser.id)
          );
          if (foundMe) {
            const winKey = `contest_win_${monthEntry.monthKey}_${currentUser.id}`;
            myWins.push({
              id: winKey,
              dedupeKey: winKey,
              isContestWinnerNotif: true,
              title: `🏆 Congrats! Rank #${foundMe.rank} in ${monthEntry.monthLabel}!`,
              message: `You finished #${foundMe.rank} in the ${monthEntry.monthLabel} Monthly Fandom Prize Pool (${
                foundMe.prizeTitle || 'Top 5 Winner'
              })! Your digital rewards have been unlocked in your Profile & Bingo Book!`,
              thumbnail_url:
                foundMe.avatar_url ||
                'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png',
              navPayload: { action: 'profile', openLoadoutTab: 'card' },
              publish_at: monthEntry.finalizedAt || new Date().toISOString(),
              created_at: monthEntry.finalizedAt || new Date().toISOString()
            });
          }
        });
        setPersonalWinnerNotifs(myWins);
      });
  }, [currentUser?.id]);

  // --- UNIFIED CODE & PIN REDEEMER (MATCHED TO SUBSCRIPTION.TSX SIGNATURE) ---
  const handleUniversalCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = quickCodeInput.trim().toUpperCase();
    if (!cleanCode) return;

    setQuickRedeemFeedback(null);

    if (cleanCode.startsWith('SAM-CR-')) {
      localStorage.setItem('am_pending_creator_invite', cleanCode);
      window.location.href = `/?creator_invite=${encodeURIComponent(cleanCode)}`;
      return;
    }

    if (cleanCode.startsWith('VIP-')) {
      localStorage.setItem('am_referral_code', cleanCode);
      setQuickCodeInput('');
      setShowQuickRedeemModal(false);
      onNavigate({ action: 'sub' });
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    const activeUserId = String(currentUser?.id || user?.id || '');

    if (!activeUserId) {
      localStorage.setItem('auto_fill_premium_code', cleanCode);
      setShowQuickRedeemModal(false);
      if (onLoginClick) onLoginClick();
      return;
    }

    setIsRedeemingQuickCode(true);

    try {
      // Handle 5-digit Creator Autograph PINs directly on Home Quick-Redeem too
      if (/^\d{5}$/.test(cleanCode)) {
        const { data: pinRow, error: pinErr } = await supabase
          .from('bingo_codes')
          .select('*')
          .eq('code', cleanCode)
          .maybeSingle();

        if (!pinErr && pinRow) {
          if (pinRow.expires_at && new Date() > new Date(pinRow.expires_at)) {
            throw new Error('This 5-digit Autograph PIN has expired.');
          }
          const used = Number(pinRow.times_used || 0);
          const max = Number(pinRow.max_uses || 999999);
          if (max > 0 && used >= max) {
            throw new Error('This 5-digit Autograph PIN has reached its redemption limit.');
          }

          const creatorName = String(pinRow.creator_name || '').trim();
          await supabase.from('bingo_signatures_log').insert([
            {
              user_id: activeUserId,
              creator_name: creatorName,
              event_name: 'Home Quick-Redeem PIN',
              signature_type: 'Standard'
            }
          ]);

          const { data: prof } = await supabase
            .from('profiles')
            .select('fandom_score, unlocked_autographs')
            .eq('id', activeUserId)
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
              .eq('id', activeUserId);
          }

          await supabase
            .from('bingo_codes')
            .update({ times_used: used + 1 })
            .eq('id', pinRow.id);

          try {
            const localHunts: string[] = JSON.parse(
              localStorage.getItem('am_bingo_hunts') || '[]'
            );
            localStorage.setItem(
              'am_bingo_hunts',
              JSON.stringify(Array.from(new Set([...localHunts, creatorName])))
            );
          } catch {}

          window.dispatchEvent(new Event('bingoUpdated'));
          window.dispatchEvent(new Event('profileUpdated'));

          setQuickCodeInput('');
          setQuickRedeemFeedback({
            type: 'success',
            title: 'Autograph Unlocked!',
            message: `Unlocked ${creatorName}'s Gold Autograph (+25 Fandom PTS)!`,
            unlockedCreator: creatorName
          });
          return;
        }
      }

      const result = await redeemUniversalCode(cleanCode, activeUserId);

      if (!result.success) {
        setQuickRedeemFeedback({
          type: 'error',
          title: 'Redemption Notice',
          message: result.message || 'Unable to redeem code. Please check and try again.'
        });
        return;
      }

      if (result.codeType === 'referral' || result.codeType === 'promo_discount') {
        setQuickCodeInput('');
        setShowQuickRedeemModal(false);
        onNavigate({ action: 'sub' });
        return;
      }

      setQuickCodeInput('');
      setQuickRedeemFeedback({
        type: 'success',
        title: 'Code Redeemed!',
        message: result.message
      });
    } catch (err: any) {
      setQuickRedeemFeedback({
        type: 'error',
        title: 'Redemption Notice',
        message: err.message || 'Unable to redeem code. Please check and try again.'
      });
    } finally {
      setIsRedeemingQuickCode(false);
    }
  };

  const scrollContainerByRef = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right'
  ) => {
    if (!ref.current) return;
    const container = ref.current;
    const step = Math.max(240, Math.floor(container.clientWidth * 0.75));
    container.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const hasActiveFreeOneshot = seriesList.some((s: any) =>
      isActiveOneShotWednesday(s, seriesList)
    );
    if (!hasActiveFreeOneshot) return;
    const secTimer = setInterval(() => {
      setSecondTick(prev => (prev + 1) % 60);
    }, 1000);
    return () => clearInterval(secTimer);
  }, [seriesList, nowTick]);

  const handleHardRefresh = async () => {
    if (isRefreshingApp) return;
    setIsRefreshingApp(true);
    try {
      memHeroSlides = null;
      memSeriesHeroRegistry = null;
      memHomeSections = null;
      memLatestChapters = null;
      memRecentReads = null;
      memCompletedChapterIds = null;
      memNotifications = null;
      memRecentCreators = null;
      memRecentCharacters = null;
      lastHomeFetchTime = 0;
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(reg => reg.unregister()));
      }
      if ('caches' in window) {
        const cacheNames = await window.caches.keys();
        await Promise.all(cacheNames.map(name => window.caches.delete(name)));
      }
    } catch (err) {
      console.error('Cache clear error:', err);
    }
    const url = new URL(window.location.href);
    url.searchParams.set('v', Date.now().toString());
    window.location.replace(url.toString());
  };

  const readChapterIdSet = useMemo(() => {
    const set = new Set<string>(completedChapterIds);
    recentReads.forEach((r: any) => {
      if (r?.chapter_id) set.add(String(r.chapter_id));
    });
    return set;
  }, [completedChapterIds, recentReads]);

  // =========================================================================
  // STRICT 3-DAY LATEST CHAPTERS REEL (NO 21-DAY OR ALL-SERIES FALLBACK!)
  // =========================================================================
  const visibleLatestChapters = useMemo(() => {
    const now = Date.now();

    const releasedPool = latestChapters.filter(chapter => {
      if (!chapter.is_published) return false;
      const seriesData = seriesList.find((s: any) => s.slug === chapter.series_slug);
      if (!seriesData || seriesData.is_hidden) return false;

      const isFreeOswOrDebut =
        isActiveOneShotWednesday(seriesData, seriesList) &&
        getOneShotRemainingMs(seriesData, seriesList) > 0;
      if (isFreeOswOrDebut) return true;

      if (!isReleasedYet(seriesData.publish_at)) return false;
      if (!isChapterReleasedForUser(chapter.publish_at, isPlusSubscriber)) return false;
      return true;
    });

    const highestChapterBySeries = new Map<
      string,
      { chapter: any; latestSeriesActivityMs: number; isActiveOsw: boolean }
    >();

    releasedPool.forEach(ch => {
      const slug = String(ch.series_slug || '');
      if (!slug) return;
      const seriesData = seriesList.find((s: any) => s.slug === slug);
      const isActiveOsw = Boolean(
        seriesData &&
          isActiveOneShotWednesday(seriesData, seriesList) &&
          getOneShotRemainingMs(seriesData, seriesList) > 0
      );

      const chTime = new Date(ch.publish_at || ch.created_at || 0).getTime();
      const validTime = isNaN(chTime) ? 0 : chTime;
      const existing = highestChapterBySeries.get(slug);

      if (!existing) {
        highestChapterBySeries.set(slug, {
          chapter: ch,
          latestSeriesActivityMs: validTime,
          isActiveOsw
        });
      } else {
        const shouldReplaceChapter = isActiveOsw
          ? Number(ch.chapter_number) < Number(existing.chapter.chapter_number)
          : Number(ch.chapter_number) > Number(existing.chapter.chapter_number);
        const chosenChap = shouldReplaceChapter ? ch : existing.chapter;
        const chosenTime = new Date(
          chosenChap.publish_at || chosenChap.created_at || 0
        ).getTime();

        highestChapterBySeries.set(slug, {
          chapter: chosenChap,
          latestSeriesActivityMs:
            !isNaN(chosenTime) && chosenTime > 0
              ? chosenTime
              : Math.max(existing.latestSeriesActivityMs, validTime),
          isActiveOsw: existing.isActiveOsw || isActiveOsw
        });
      }
    });

    seriesList.forEach((s: any) => {
      if (!s?.slug || s.is_hidden) return;
      const slug = String(s.slug);
      if (highestChapterBySeries.has(slug)) return;
      const isActiveOsw =
        isActiveOneShotWednesday(s, seriesList) &&
        getOneShotRemainingMs(s, seriesList) > 0;
      if (isActiveOsw) {
        const sTime = new Date(s.publish_at || s.created_at || 0).getTime();
        highestChapterBySeries.set(slug, {
          chapter: {
            id: `osw_${slug}`,
            series_slug: slug,
            chapter_number: 1,
            title: s.title || 'One-Shot Wednesday',
            thumbnail_url: s.cover_url || s.character_url || '',
            is_published: true,
            publish_at: s.publish_at || s.created_at
          },
          latestSeriesActivityMs: isNaN(sTime) ? 0 : sTime,
          isActiveOsw: true
        });
      }
    });

    const allSeriesEntries = Array.from(highestChapterBySeries.values());

    const freshEntries = allSeriesEntries.filter(entry => {
      if (entry.isActiveOsw) return true;
      if (entry.latestSeriesActivityMs <= 0) return false;
      const ageMs = now - entry.latestSeriesActivityMs;
      return ageMs >= -EARLY_ACCESS_LEAD_MS && ageMs <= LATEST_CHAPTERS_WINDOW_MS;
    });

    return freshEntries
      .sort((a, b) => {
        if (a.isActiveOsw && !b.isActiveOsw) return -1;
        if (!a.isActiveOsw && b.isActiveOsw) return 1;

        const aRead = readChapterIdSet.has(String(a.chapter.id));
        const bRead = readChapterIdSet.has(String(b.chapter.id));

        if (aRead !== bRead) return aRead ? 1 : -1;

        const seriesA = seriesList.find((s: any) => s.slug === a.chapter.series_slug);
        const seriesB = seriesList.find((s: any) => s.slug === b.chapter.series_slug);
        const aIsFreshDebut = isWithin24HourDebutSpotlight(
          seriesA,
          a.latestSeriesActivityMs,
          seriesList
        );
        const bIsFreshDebut = isWithin24HourDebutSpotlight(
          seriesB,
          b.latestSeriesActivityMs,
          seriesList
        );
        if (aIsFreshDebut && !bIsFreshDebut) return -1;
        if (!aIsFreshDebut && bIsFreshDebut) return 1;

        return b.latestSeriesActivityMs - a.latestSeriesActivityMs;
      })
      .map(entry => ({
        ...entry.chapter,
        isActiveOsw: entry.isActiveOsw,
        isAlreadyRead: readChapterIdSet.has(String(entry.chapter.id)),
        publish_at:
          entry.latestSeriesActivityMs > 0
            ? new Date(entry.latestSeriesActivityMs).toISOString()
            : entry.chapter.publish_at
      }))
      .slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestChapters, seriesList, nowTick, secondTick, isPlusSubscriber, readChapterIdSet]);

  const visibleNotifications = useMemo(() => {
    const chaptersById = new Map<string, any>();
    latestChapters.forEach((ch: any) => chaptersById.set(String(ch.id), ch));

    const unifiedMap = new Map<string, any>();
    const isDismissed = (key: string) => dismissedNotifs.includes(key);

    personalWinnerNotifs.forEach((wn: any) => {
      if (!isDismissed(String(wn.id)) && !isDismissed(String(wn.dedupeKey))) {
        unifiedMap.set(wn.dedupeKey, wn);
      }
    });

    notifications.forEach((n: any) => {
      if (!n || !n.id || !n.title) return;
      const sourceKey = String(n.source_key || '');
      if (sourceKey.startsWith('winner_')) {
        const parts = sourceKey.split('_');
        const targetUid = parts.slice(2).join('_');
        if (!currentUser?.id || String(currentUser.id) !== targetUid) return;
        const dedupeKey = `custom_${n.id}`;
        if (isDismissed(String(n.id)) || isDismissed(dedupeKey)) return;
        unifiedMap.set(dedupeKey, {
          ...n,
          id: String(n.id),
          dedupeKey,
          isContestWinnerNotif: true,
          navPayload: { action: 'profile', openLoadoutTab: 'card' }
        });
      } else if (sourceKey.startsWith('chapter_')) {
        const chapId = sourceKey.replace('chapter_', '');
        const matchedChap = chaptersById.get(chapId);
        if (!matchedChap || !matchedChap.is_published) return;
        const parentSeries = seriesList.find((s: any) => s.slug === matchedChap.series_slug);
        if (!parentSeries || parentSeries.is_hidden) return;
        const effectivePublishAt = matchedChap.publish_at || n.publish_at;
        const isFreeOswOrDebut = isActiveOneShotWednesday(parentSeries, seriesList);
        if (!isFreeOswOrDebut && !isChapterReleasedForUser(effectivePublishAt, isPlusSubscriber))
          return;
        const dedupeKey = `chapter_${chapId}`;
        if (isDismissed(String(n.id)) || isDismissed(dedupeKey)) return;
        unifiedMap.set(dedupeKey, {
          ...n,
          id: String(n.id),
          dedupeKey,
          chapter_id: matchedChap.id,
          link_target: parentSeries.slug,
          thumbnail_url: matchedChap.thumbnail_url || parentSeries.cover_url || n.thumbnail_url,
          publish_at: effectivePublishAt,
          created_at: matchedChap.created_at || n.created_at
        });
      } else if (sourceKey.startsWith('series_')) {
        const sSlug = sourceKey.replace('series_', '');
        const matchedSeries = seriesList.find((s: any) => s.slug === sSlug);
        if (!matchedSeries || matchedSeries.is_hidden) return;
        const effectivePublishAt = matchedSeries.publish_at || n.publish_at;
        const isFreeOswOrDebut = isActiveOneShotWednesday(matchedSeries, seriesList);
        if (!isFreeOswOrDebut && !isReleasedYet(effectivePublishAt)) return;
        const dedupeKey = `series_${sSlug}`;
        if (isDismissed(String(n.id)) || isDismissed(dedupeKey)) return;
        unifiedMap.set(dedupeKey, {
          ...n,
          id: String(n.id),
          dedupeKey,
          link_target: matchedSeries.slug,
          thumbnail_url: matchedSeries.cover_url || matchedSeries.character_url || n.thumbnail_url,
          publish_at: effectivePublishAt,
          created_at: matchedSeries.created_at || n.created_at
        });
      } else {
        if (isDismissed(String(n.id))) return;
        if (!isChapterReleasedForUser(n.publish_at, isPlusSubscriber)) return;
        if (n.link_target && !n.link_target.startsWith('http') && n.link_target !== 'news') {
          const matchedSeries = seriesList.find((s: any) => s.slug === n.link_target);
          if (
            matchedSeries &&
            (matchedSeries.is_hidden || !isReleasedYet(matchedSeries.publish_at))
          )
            return;
        }
        unifiedMap.set(`custom_${n.id}`, { ...n, id: String(n.id), dedupeKey: `custom_${n.id}` });
      }
    });

    visibleLatestChapters.forEach((ch: any) => {
      const dedupeKey = `chapter_${ch.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey) || isDismissed(String(ch.id))) return;
      const parentSeries = seriesList.find((s: any) => s.slug === ch.series_slug);
      if (!parentSeries) return;
      const alreadyHasManualMatch = Array.from(unifiedMap.values()).some(
        existing =>
          existing.link_target === parentSeries.slug &&
          String(existing.message || '').includes(`Chapter ${ch.chapter_number}`)
      );
      if (alreadyHasManualMatch) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        chapter_id: ch.id,
        title: 'New Chapter Drop!',
        message: `${parentSeries.title} • Chapter ${ch.chapter_number}${
          ch.title ? `: "${ch.title}"` : ''
        } is now live!`,
        thumbnail_url: ch.thumbnail_url || parentSeries.cover_url || null,
        link_target: parentSeries.slug,
        publish_at: ch.publish_at || ch.created_at,
        created_at: ch.created_at
      });
    });

    seriesList.forEach((s: any) => {
      if (!s?.slug || s.is_hidden) return;
      const effectiveSeriesDate = s.publish_at || s.created_at;
      if (!isRecentAddition(effectiveSeriesDate, 14)) return;
      const dedupeKey = `series_${s.slug}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      const hasCustomSeriesNotif = Array.from(unifiedMap.values()).some(
        existing =>
          existing.link_target === s.slug &&
          String(existing.title || '').toLowerCase().includes('series')
      );
      if (hasCustomSeriesNotif) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Series Drop!',
        message: `${s.title}${
          s.creator_name ? ` by ${s.creator_name}` : ''
        } is now on Saturday AM! Tap to start reading.`,
        thumbnail_url: s.cover_url || s.character_url || null,
        link_target: s.slug,
        publish_at: effectiveSeriesDate,
        created_at: s.created_at || effectiveSeriesDate
      });
    });

    const seenCreatorNames = new Set<string>();
    recentCreators.forEach((cr: any) => {
      if (!cr?.name || cr.is_visible === false) return;
      const cleanName = String(cr.name).trim();
      const normName = cleanName.toLowerCase();
      if (seenCreatorNames.has(normName)) return;
      seenCreatorNames.add(normName);
      if (!isRecentAddition(cr.created_at, 14)) return;
      const dedupeKey = `creator_${normName.replace(/\s+/g, '_')}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      const parentSeries = seriesList.find((s: any) => s.slug === cr.series_slug);
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'Meet the Creator!',
        message: `${cleanName}${
          parentSeries?.title ? ` (${parentSeries.title})` : ''
        } has been added to the Creators Roster. Tap to view their bio & works!`,
        thumbnail_url:
          cr.avatar_url ||
          parentSeries?.creator_avatar ||
          parentSeries?.cover_url ||
          `${CLOUDFLARE_BASE_URL}/assets/creator-avatar.jpg`,
        navPayload: { action: 'creators', targetCreatorName: cleanName },
        publish_at: cr.created_at,
        created_at: cr.created_at
      });
    });

    recentCharacters.forEach((ch: any) => {
      if (!ch?.id || !ch?.name || ch.is_hidden) return;
      if (!isRecentAddition(ch.created_at, 14)) return;
      const dedupeKey = `character_${ch.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      const parentSeries = seriesList.find((s: any) => s.slug === ch.series_slug);
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Character Unlocked!',
        message: `${ch.name}${
          parentSeries?.title ? ` from ${parentSeries.title}` : ''
        } joined the Character Roster! Tap to inspect their combat file.`,
        thumbnail_url: ch.headshot_url || parentSeries?.cover_url || null,
        navPayload: {
          action: 'characters',
          targetCharacterId: ch.id,
          targetCharacterName: ch.name
        },
        publish_at: ch.created_at,
        created_at: ch.created_at
      });
    });

    (cardSkins || []).forEach((skin: any) => {
      if (!skin?.id || skin.is_active === false || !isRecentAddition(skin.created_at, 14)) return;
      const dedupeKey = `skin_${skin.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Hype Card Skin!',
        message: `The "${skin.name}" Hype Card skin is now available in the Vault! Tap to equip it to your pass.`,
        thumbnail_url: skin.image_url || null,
        navPayload: { action: 'profile', openLoadoutTab: 'card' },
        publish_at: skin.created_at,
        created_at: skin.created_at
      });
    });

    (vaultAvatars || []).forEach((av: any) => {
      if (!av?.id || !isRecentAddition(av.created_at, 14)) return;
      const dedupeKey = `avatar_${av.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Avatar Art Added!',
        message: `New "${
          av.name || 'Character'
        }" avatar art is live! Tap to customize your profile avatar.`,
        thumbnail_url: av.image_url || null,
        navPayload: { action: 'profile', openLoadoutTab: 'art' },
        publish_at: av.created_at,
        created_at: av.created_at
      });
    });

    (vaultFrames || []).forEach((fr: any) => {
      if (!fr?.id || fr.is_active === false || !isRecentAddition(fr.created_at, 14)) return;
      const dedupeKey = `frame_${fr.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Border Frame Added!',
        message: `The "${fr.name}" (${
          fr.tier || 'Basic'
        }) border frame has been added! Tap to preview & equip it.`,
        thumbnail_url: `${CLOUDFLARE_BASE_URL}/other%20icons/Hype%20flame.png`,
        navPayload: { action: 'profile', openLoadoutTab: 'frame' },
        publish_at: fr.created_at,
        created_at: fr.created_at
      });
    });

    return Array.from(unifiedMap.values())
      .sort((a, b) => {
        if (a.isContestWinnerNotif && !b.isContestWinnerNotif) return -1;
        if (!a.isContestWinnerNotif && b.isContestWinnerNotif) return 1;
        return (
          new Date(b.publish_at || b.created_at || 0).getTime() -
          new Date(a.publish_at || a.created_at || 0).getTime()
        );
      })
      .slice(0, 20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    notifications,
    personalWinnerNotifs,
    visibleLatestChapters,
    latestChapters,
    recentCreators,
    recentCharacters,
    cardSkins,
    vaultAvatars,
    vaultFrames,
    seriesList,
    dismissedNotifs,
    nowTick,
    isPlusSubscriber,
    currentUser?.id,
    notifRefreshTick
  ]);

  const hasUnreadWinnerGoldNotif = useMemo(
    () => visibleNotifications.some((n: any) => Boolean(n.isContestWinnerNotif)),
    [visibleNotifications]
  );

  const fetchGlobalNotifications = async () => {
    try {
      const { data: notifData } = await supabase
        .from('app_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);
      if (notifData) {
        const validData = notifData.filter(n => n && n.id && n.title);
        setNotifications(validData);
        memNotifications = validData;
      }
    } catch (e) {
      console.error('Error fetching notifs:', e);
    }
  };

  useEffect(() => {
    const savedDismissed = JSON.parse(localStorage.getItem('am_dismissed_notifs') || '[]');
    setDismissedNotifs(savedDismissed);

    const fetchHomeData = async (force = false) => {
      if (
        !force &&
        memHeroSlides &&
        memHomeSections &&
        memLatestChapters &&
        Date.now() - lastHomeFetchTime < 3 * 60 * 1000
      ) {
        setHeroSlides(memHeroSlides);
        setHomeSections(memHomeSections);
        setLatestChapters(memLatestChapters);
        if (memSeriesHeroRegistry) setSeriesHeroRegistry(memSeriesHeroRegistry);
        if (memRecentCreators) setRecentCreators(memRecentCreators);
        if (memRecentCharacters) setRecentCharacters(memRecentCharacters);
        setIsLoadingSlides(false);
        return;
      }

      try {
        const [
          { data: slideData },
          { data: sectionData },
          { data: chapData },
          { data: creatorsData },
          { data: charsData },
          { data: appSettingsRow }
        ] = await Promise.all([
          supabase.from('hero_slides').select('*').order('id', { ascending: true }),
          supabase
            .from('home_sections')
            .select('title, display_order')
            .order('display_order', { ascending: true }),
          supabase
            .from('chapters')
            .select(
              'id, series_slug, chapter_number, title, thumbnail_url, is_published, publish_at, created_at'
            )
            .eq('is_published', true)
            .order('chapter_number', { ascending: true })
            .limit(2000),
          supabase
            .from('series_creators')
            .select('id, name, series_slug, avatar_url, is_visible, created_at')
            .order('id', { ascending: false })
            .limit(30),
          supabase
            .from('series_characters')
            .select('id, name, series_slug, headshot_url, is_hidden, created_at')
            .order('id', { ascending: false })
            .limit(30),
          supabase
            .from('app_settings')
            .select('leaderboard_prizes_config')
            .eq('id', 1)
            .maybeSingle(),
          fetchGlobalNotifications()
        ]);

        if (slideData) {
          const homeOnlySlides = slideData.filter((s: any) => {
            const lt = String(s.link_type || 'series');
            return (
              !lt.includes('::') ||
              lt.startsWith('home::') ||
              (isStagingEnvironment() && lt.startsWith('staging::'))
            );
          });
          setHeroSlides(homeOnlySlides);
          memHeroSlides = homeOnlySlides;
        }
        if (sectionData) {
          setHomeSections(sectionData);
          memHomeSections = sectionData;
        }
        if (chapData) {
          setLatestChapters(chapData);
          memLatestChapters = chapData;
        }
        if (creatorsData) {
          setRecentCreators(creatorsData);
          memRecentCreators = creatorsData;
        }
        if (charsData) {
          setRecentCharacters(charsData);
          memRecentCharacters = charsData;
        }
        const regMap = appSettingsRow?.leaderboard_prizes_config?.seriesReleaseHeroesV1 || {};
        setSeriesHeroRegistry(regMap);
        memSeriesHeroRegistry = regMap;
        lastHomeFetchTime = Date.now();
      } catch (err: any) {
        console.error('Error fetching home data:', err.message);
      } finally {
        setIsLoadingSlides(false);
      }
    };

    fetchHomeData();

    const handleSeriesOrChaptersUpdated = () => fetchHomeData(true);
    const handleVisibilityRefresh = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastHomeFetchTime > 5 * 60 * 1000
      )
        fetchHomeData(true);
    };

    window.addEventListener('seriesUpdated', handleSeriesOrChaptersUpdated);
    window.addEventListener('vaultUpdated', handleSeriesOrChaptersUpdated);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);
    return () => {
      window.removeEventListener('seriesUpdated', handleSeriesOrChaptersUpdated);
      window.removeEventListener('vaultUpdated', handleSeriesOrChaptersUpdated);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
    };
  }, []);

  useEffect(() => {
    if (showNotifications) fetchGlobalNotifications();
  }, [showNotifications]);

  const handleDismissNotif = (e: React.MouseEvent, notif: any) => {
    e.stopPropagation();
    const keysToDismiss = [String(notif.id), String(notif.dedupeKey || '')].filter(Boolean);
    const updated = Array.from(new Set([...dismissedNotifs, ...keysToDismiss]));
    setDismissedNotifs(updated);
    localStorage.setItem('am_dismissed_notifs', JSON.stringify(updated));
  };

  const handleClearAllNotifs = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allLoadedIds = visibleNotifications.flatMap(n =>
      [String(n.id), String(n.dedupeKey || '')].filter(Boolean)
    );
    const updated = Array.from(new Set([...dismissedNotifs, ...allLoadedIds]));
    setDismissedNotifs(updated);
    localStorage.setItem('am_dismissed_notifs', JSON.stringify(updated));
  };

  const handleNotificationClick = (n: any) => {
    setShowNotifications(false);
    if (n.navPayload) {
      if (n.navPayload.targetCreatorName)
        sessionStorage.setItem('am_target_creator', n.navPayload.targetCreatorName);
      if (n.navPayload.targetCharacterId)
        sessionStorage.setItem(
          'am_target_character_id',
          String(n.navPayload.targetCharacterId)
        );
      if (n.navPayload.targetCharacterName)
        sessionStorage.setItem(
          'am_target_character_name',
          String(n.navPayload.targetCharacterName)
        );
      if (n.navPayload.openLoadoutTab)
        sessionStorage.setItem('am_open_loadout_tab', String(n.navPayload.openLoadoutTab));
      onNavigate(n.navPayload);
      return;
    }
    if (n.link_target) {
      const target = String(n.link_target).trim();
      if (target.startsWith('http')) {
        window.open(target, '_blank');
        return;
      }
      const matchedSeries = seriesList.find((s: any) => s.slug === target);
      if (matchedSeries && !matchedSeries.is_hidden) {
        onNavigate(
          n.chapter_id ? { ...matchedSeries, autoOpenChapterId: n.chapter_id } : matchedSeries
        );
      } else onNavigate({ action: target });
    }
  };

  useEffect(() => {
    const fetchRecentReads = async (forceRefresh = false) => {
      if (isLoading || !currentUser) {
        setRecentReads([]);
        setCompletedChapterIds(new Set());
        return;
      }
      if (!forceRefresh && memRecentReads && memCompletedChapterIds) {
        setRecentReads(memRecentReads);
        setCompletedChapterIds(memCompletedChapterIds);
        return;
      }
      try {
        const [{ data: history }, { data: completedRows }] = await Promise.all([
          supabase
            .from('reading_history')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('updated_at', { ascending: false })
            .limit(25),
          supabase
            .from('completed_reads')
            .select('chapter_id')
            .eq('user_id', currentUser.id)
            .limit(500)
        ]);

        const compSet = new Set<string>(
          (completedRows || []).map((r: any) => String(r.chapter_id))
        );
        setCompletedChapterIds(compSet);
        memCompletedChapterIds = compSet;

        if (!history || history.length === 0) {
          setRecentReads([]);
          memRecentReads = [];
          return;
        }
        const allIds = history.map((h: any) => h.chapter_id);
        let chapters: any[] = [];
        if (allIds.length > 0) {
          const { data: chapterData } = await supabase
            .from('chapters')
            .select('*')
            .in('id', allIds);
          if (chapterData) chapters = chapterData;
        }

        const seenSeriesSlugs = new Set<string>();
        const combined: any[] = [];

        for (const h of history) {
          const chapIdStr = String(h.chapter_id);
          const chap = chapters.find((c: any) => String(c.id) === chapIdStr);
          if (!chap || !chap.is_published) continue;

          const slug = String(chap.series_slug || '').trim().toLowerCase();
          if (!slug || seenSeriesSlugs.has(slug)) continue;

          const series = seriesList.find(
            (s: any) => String(s.slug || '').toLowerCase() === slug
          );
          if (!series || series.is_hidden) continue;

          const isFreeOswOrDebut = isActiveOneShotWednesday(series, seriesList);
          if (
            !isFreeOswOrDebut &&
            !isChapterReleasedForUser(chap.publish_at, isPlusSubscriber)
          ) {
            continue;
          }

          seenSeriesSlugs.add(slug);

          if (compSet.has(chapIdStr)) continue;
          const totalPages = Number(chap.page_count || 0);
          if (totalPages > 1 && Number(h.page_index || 0) >= totalPages - 1) {
            continue;
          }

          combined.push({
            ...h,
            type: 'series',
            target: { ...series, action: 'series' },
            title: series.title,
            subtitle: `Chapter ${chap.chapter_number}`,
            image: chap.thumbnail_url || series.cover_url
          });
        }

        setRecentReads(combined);
        memRecentReads = combined;
      } catch (err: any) {
        console.error('Critical Error fetching recent reads:', err);
      }
    };

    fetchRecentReads();

    const handleProgressOrProfileRefresh = () => {
      memRecentReads = null;
      memCompletedChapterIds = null;
      fetchRecentReads(true);
    };

    window.addEventListener('progressUpdated', handleProgressOrProfileRefresh);
    window.addEventListener('profileUpdated', handleProgressOrProfileRefresh);
    return () => {
      window.removeEventListener('progressUpdated', handleProgressOrProfileRefresh);
      window.removeEventListener('profileUpdated', handleProgressOrProfileRefresh);
    };
  }, [seriesList, isLoading, currentUser, isPlusSubscriber]);

  // Filter Home Hero Slides by schedule + 24h Series Release Auto-Sync + One-Shot Wednesday Auto-Sync
  const activeHeroSlides = useMemo(() => {
    const now = Date.now();
    const seenReleaseSeries = new Set<string>();
    const promotedReleaseSlides: { slide: any; sortMs: number }[] = [];
    const standardSlides: any[] = [];

    for (const s of heroSlides) {
      if (s.starts_at) {
        const startMs = new Date(s.starts_at).getTime();
        if (!isNaN(startMs) && now < startMs) continue;
      }
      if (s.ends_at) {
        const endMs = new Date(s.ends_at).getTime();
        if (!isNaN(endMs) && now >= endMs) continue;
      }

      const rawType = String(s.link_type || 'series');
      const cleanType = rawType.includes('::') ? rawType.split('::')[1] : rawType;
      const targetSlug = String(s.link_target || '').trim().toLowerCase();

      if (cleanType === 'series_release_48h') {
        if (!targetSlug || seenReleaseSeries.has(targetSlug)) continue;
        const check = isSeriesReleaseSlideActive(
          targetSlug,
          seriesList,
          latestChapters,
          isPlusSubscriber
        );
        if (!check.active) continue;
        seenReleaseSeries.add(targetSlug);
        promotedReleaseSlides.push({ slide: s, sortMs: check.latestPublishMs });
        continue;
      }

      if (cleanType === 'oneshot_release') {
        if (!targetSlug || seenReleaseSeries.has(targetSlug)) continue;
        const oswCheck = isOneShotSlideActive(targetSlug, seriesList, isPlusSubscriber);
        if (!oswCheck.active) continue;
        seenReleaseSeries.add(targetSlug);
        promotedReleaseSlides.push({ slide: s, sortMs: oswCheck.sortMs });
        continue;
      }

      standardSlides.push(s);
    }

    if (seriesHeroRegistry && typeof seriesHeroRegistry === 'object') {
      for (const entry of Object.values(seriesHeroRegistry) as any[]) {
        if (!entry || entry.enabled === false) continue;
        if (!entry.desktopUrl && !entry.mobileUrl) continue;
        const slugKey = String(entry.seriesSlug || '').trim().toLowerCase();
        if (!slugKey || seenReleaseSeries.has(slugKey)) continue;

        const matchedSeries = seriesList.find(
          (sr: any) => String(sr?.slug || '').trim().toLowerCase() === slugKey
        );
        if (!matchedSeries || matchedSeries.is_hidden) continue;

        const isOneshotEntry =
          entry.mode === 'oneshot_release' || matchedSeries.home_section === 'Completed Runs';

        if (isOneshotEntry) {
          const oswCheck = isOneShotSlideActive(slugKey, seriesList, isPlusSubscriber);
          if (!oswCheck.active) continue;
          seenReleaseSeries.add(slugKey);
          promotedReleaseSlides.push({
            slide: {
              id: `auto_osw_${slugKey}`,
              desktop_url: entry.desktopUrl || entry.mobileUrl,
              mobile_url: entry.mobileUrl || entry.desktopUrl,
              link_type: 'oneshot_release',
              link_target: matchedSeries.slug
            },
            sortMs: oswCheck.sortMs
          });
        } else {
          const relCheck = isSeriesReleaseSlideActive(
            slugKey,
            seriesList,
            latestChapters,
            isPlusSubscriber
          );
          if (!relCheck.active) continue;
          seenReleaseSeries.add(slugKey);
          promotedReleaseSlides.push({
            slide: {
              id: `auto_rel_${slugKey}`,
              desktop_url: entry.desktopUrl || entry.mobileUrl,
              mobile_url: entry.mobileUrl || entry.desktopUrl,
              link_type: 'series_release_48h',
              link_target: matchedSeries.slug
            },
            sortMs: relCheck.latestPublishMs
          });
        }
      }
    }

    promotedReleaseSlides.sort((a, b) => b.sortMs - a.sortMs);
    return [...promotedReleaseSlides.map(p => p.slide), ...standardSlides];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    heroSlides,
    seriesHeroRegistry,
    seriesList,
    latestChapters,
    isPlusSubscriber,
    nowTick,
    secondTick
  ]);

  useEffect(() => {
    if (currentSlide >= activeHeroSlides.length && activeHeroSlides.length > 0) {
      setCurrentSlide(0);
    }
  }, [activeHeroSlides.length, currentSlide]);

  useEffect(() => {
    const timer = setInterval(
      () =>
        setCurrentSlide(prev =>
          activeHeroSlides.length > 0 ? (prev + 1) % activeHeroSlides.length : 0
        ),
      9000
    );
    return () => clearInterval(timer);
  }, [activeHeroSlides.length]);

  useEffect(() => {
    const handleInstantLogout = () => {
      memRecentReads = null;
      memCompletedChapterIds = null;
      setRecentReads([]);
      setCompletedChapterIds(new Set());
    };
    window.addEventListener('instantLogout', handleInstantLogout);
    return () => window.removeEventListener('instantLogout', handleInstantLogout);
  }, []);

  const handleSlideClick = (slide: any) => {
    const rawType = String(slide.link_type || 'series');
    const actualType = rawType.includes('::') ? rawType.split('::')[1] : rawType;
    const rawTarget = String(slide.link_target || '').trim();
    trackEvent('banner_click', { target: rawTarget || actualType, link_type: actualType });

    if (actualType === 'news') {
      if (rawTarget && rawTarget !== 'all' && rawTarget !== 'news') {
        try {
          sessionStorage.setItem('am_target_news_post_id', rawTarget);
        } catch {}
      }
      onNavigate({ action: 'news' });
      return;
    }
    if (actualType === 'app_view') {
      if (rawTarget === 'feedback-support') {
        window.dispatchEvent(new CustomEvent('openFeedbackSupport'));
        return;
      }
      onNavigate({ action: rawTarget || 'news' });
      return;
    }
    if (!rawTarget) return;

    if (actualType === 'external') {
      if (rawTarget.startsWith('/') || rawTarget.startsWith('?')) {
        const cleanQuery = rawTarget.replace(/^\/\?/, '?');
        const params = new URLSearchParams(cleanQuery.startsWith('?') ? cleanQuery : '');
        const itemSlug = params.get('item');
        const viewTarget = params.get('view') || rawTarget.replace(/^\//, '').split('?')[0];
        if (itemSlug) sessionStorage.setItem('am_target_store_item', itemSlug);
        if (viewTarget) {
          onNavigate({ action: viewTarget });
          return;
        }
      }

      const normalizedExternalUrl = /^https?:\/\//i.test(rawTarget)
        ? rawTarget
        : `https://${rawTarget.replace(/^\/+/, '')}`;

      const anchor = document.createElement('a');
      anchor.href = normalizedExternalUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } else if (
      actualType === 'series' ||
      actualType === 'series_release_48h' ||
      actualType === 'oneshot_release'
    ) {
      const matchedSeries = seriesList.find((s: any) => s.slug === rawTarget);
      if (matchedSeries && !matchedSeries.is_hidden) onNavigate(matchedSeries);
    }
  };

  const nextScheduledBySeries = useMemo(() => {
    const map: Record<string, string> = {};
    latestChapters.forEach((ch: any) => {
      if (!ch.is_published || !ch.publish_at) return;
      if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) {
        const existing = map[ch.series_slug];
        if (!existing || new Date(ch.publish_at).getTime() < new Date(existing).getTime()) {
          map[ch.series_slug] = ch.publish_at;
        }
      }
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestChapters, isPlusSubscriber, nowTick]);

  if (isLoading || isLoadingSlides) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center gap-4 pb-20">
        <div className="relative flex items-center justify-center animate-hype-glow">
          <img
            src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png"
            alt="Saturday AM Loading"
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
            style={{ filter: 'url(#hype-flame-color)' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-transparent text-white pb-24">
      <FeatureTutorialModal
        tutorialId="home_page_basics"
        slides={homeTutorialSlides}
        forceOpen={forceTutorial}
        onClose={() => setForceTutorial(false)}
      />

      {/* =====================================================================
          INSTANT QUICK-REDEEM & UPGRADE MODAL
      ===================================================================== */}
      {showQuickRedeemModal && (
        <div
          className="fixed inset-0 z-[7500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowQuickRedeemModal(false)}
        >
          <div
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-[0_0_50px_rgba(254,154,0,0.28)] relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setShowQuickRedeemModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-[#fe9a00]/15 border border-[#fe9a00]/50 flex items-center justify-center text-[#fe9a00] shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  Instant Home Unlock
                </span>
                <h3 className="text-xl font-black italic uppercase text-white leading-tight">
                  Redeem Code or Autograph PIN
                </h3>
              </div>
            </div>

            <p className="text-xs text-zinc-400 font-bold leading-relaxed mb-5">
              Enter a <span className="text-white">Flash Contest Code</span>,{' '}
              <span className="text-white">5-Digit Creator Autograph PIN</span>,{' '}
              <span className="text-white">1-Year Store Key</span>, or{' '}
              <span className="text-[#fe9a00]">VIP Referral Code</span> below:
            </p>

            <form onSubmit={handleUniversalCodeSubmit} className="space-y-3">
              <input
                type="text"
                placeholder="e.g. GUNBONE-FLASH or 5-Digit PIN"
                value={quickCodeInput}
                onChange={e => setQuickCodeInput(e.target.value.toUpperCase())}
                className="w-full bg-black border border-zinc-700 rounded-xl px-4 py-3.5 text-center font-black uppercase tracking-widest text-sm text-[#fe9a00] focus:outline-none focus:border-[#fe9a00]"
                autoFocus
              />
              <button
                type="submit"
                disabled={isRedeemingQuickCode || !quickCodeInput.trim()}
                className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl transition-all shadow-[0_0_20px_rgba(254,154,0,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                {isRedeemingQuickCode ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Unlocking...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Unlock Now
                  </>
                )}
              </button>
            </form>

            {quickRedeemFeedback && (
              <div
                className={`mt-4 p-4 rounded-xl border text-xs font-bold leading-relaxed ${
                  quickRedeemFeedback.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200'
                    : 'bg-red-950/70 border-red-500 text-red-200'
                }`}
              >
                <div className="flex items-center gap-2 font-black uppercase tracking-wider text-white mb-1">
                  {quickRedeemFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span>{quickRedeemFeedback.title}</span>
                </div>
                <p>{quickRedeemFeedback.message}</p>
                {quickRedeemFeedback.unlockedCreator && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickRedeemModal(false);
                      try {
                        sessionStorage.setItem('am_open_haven_tab', 'autographs');
                        sessionStorage.setItem('am_scroll_to_hype_haven', '1');
                      } catch {}
                      onNavigate({ action: 'profile' });
                    }}
                    className="mt-3 w-full py-2 bg-[#fe9a00] text-black font-black uppercase tracking-widest text-[10px] rounded-lg hover:bg-white transition-colors cursor-pointer"
                  >
                    Open Hype Haven to View Autograph
                  </button>
                )}
              </div>
            )}

            {!isPlusSubscriber && (
              <div className="mt-6 pt-5 border-t border-zinc-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white block">
                    {isVisitor ? 'New to Saturday AM?' : 'Want Unlimited Manga?'}
                  </span>
                  <span className="text-[10px] font-bold text-zinc-400">
                    {isVisitor ? (
                      'Create a Free Account to read Ch. 1-3 & earn Fandom pts!'
                    ) : (
                      <>
                        <span className="line-through text-zinc-600 mr-1">$2.99</span>$1.99/mo or{' '}
                        <span className="line-through text-zinc-600 mr-1">$35.99</span>$20/yr
                      </>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowQuickRedeemModal(false);
                    if (isVisitor && onLoginClick) onLoginClick();
                    else onNavigate({ action: 'sub' });
                  }}
                  className="px-4 py-2.5 bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 font-black uppercase tracking-widest text-[10px] rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  {isVisitor ? 'Join Free →' : 'Get PLUS →'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          STICKY NAVBAR: VISITORS -> "JOIN FREE" + "PLUS" | FREE USERS -> "👑 GET PLUS"
      ===================================================================== */}
      <nav className="sticky top-0 w-full z-[100] px-4 py-3 sm:px-6 sm:py-4 flex justify-between items-center bg-black/85 backdrop-blur-xl border-b border-white/5 shadow-2xl mb-6">
        <div
          className="flex items-center cursor-pointer flex-shrink-0"
          onClick={() => onNavigate({ action: 'home' })}
        >
          <img
            src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20Logo.png"
            alt="Saturday AM"
            className="h-9 sm:h-11 md:h-12 object-contain drop-shadow-md hover:scale-105 transition-transform"
          />
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
          {isVisitor ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate({ action: 'sub' })}
                className="hidden sm:flex whitespace-nowrap items-center gap-1 bg-zinc-900 hover:bg-yellow-300 text-yellow-300 hover:text-black border border-yellow-400/60 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all cursor-pointer"
                title="Explore Saturday AM+ PLUS Perks & Starter Bundle"
              >
                <Crown className="w-3 h-3 shrink-0" />
                <span>PLUS</span>
              </button>
              <button
                type="button"
                onClick={onLoginClick}
                className="whitespace-nowrap flex items-center gap-1.5 bg-gradient-to-r from-[#fe9a00] to-amber-400 hover:from-white hover:to-white text-black px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all shadow-[0_0_15px_rgba(254,154,0,0.45)] hover:scale-105 cursor-pointer"
                title="Create a Free Saturday AM Account"
              >
                <UserPlus className="w-3 h-3 shrink-0" />
                <span>Join Free</span>
              </button>
            </>
          ) : isFreeMember ? (
            <button
              type="button"
              onClick={() => onNavigate({ action: 'sub' })}
              className="whitespace-nowrap flex items-center gap-1.5 bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-400 hover:from-white hover:to-white text-black px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all shadow-[0_0_18px_rgba(254,154,0,0.5)] hover:scale-105 cursor-pointer"
              title="Upgrade to Saturday AM+ PLUS ($1.99/mo or Hype Starter Bundle)"
            >
              <Crown className="w-3 h-3 fill-black shrink-0" />
              <span>Get PLUS</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setQuickRedeemFeedback(null);
              setShowQuickRedeemModal(true);
            }}
            className="whitespace-nowrap flex items-center gap-1 bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all cursor-pointer"
            title="Redeem Flash Contest Code, Store Key, or 5-Digit Autograph PIN"
          >
            <KeyRound className="w-3 h-3 shrink-0" />
            <span className="hidden xs:inline sm:inline">Redeem</span>
          </button>

          {!currentUser ? null : (
            <div
              className="hidden sm:flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity mr-0.5"
              onClick={() => onNavigate({ action: 'profile' })}
            >
              <DecoratedAvatar
                avatarUrl={currentUser.avatar_url}
                frameId={currentUser.frame_id}
                size="w-8 h-8"
                iconSize="w-4 h-4"
              />
              {isPlusSubscriber && (
                <span className="bg-purple-900/40 border border-purple-500 text-purple-400 px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-black tracking-widest uppercase">
                  PLUS
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleHardRefresh}
            disabled={isRefreshingApp}
            className="p-2 bg-zinc-900 border border-zinc-700 rounded-full hover:bg-[#fe9a00] hover:border-[#fe9a00] group transition-all cursor-pointer"
            title="Refresh App & Clear Cache"
          >
            <RefreshCw
              className={`w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 group-hover:text-black transition-colors ${
                isRefreshingApp ? 'animate-spin text-[#fe9a00]' : ''
              }`}
            />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 bg-zinc-900 border border-zinc-700 rounded-full hover:bg-[#fe9a00] hover:border-[#fe9a00] group transition-all relative cursor-pointer"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 group-hover:text-black transition-colors" />
              {visibleNotifications.length > 0 &&
                (hasUnreadWinnerGoldNotif ? (
                  <span
                    title="You won a Monthly Leaderboard Prize!"
                    className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-amber-500 rounded-full border-2 border-black shadow-[0_0_12px_rgba(254,154,0,1)] animate-bounce"
                  />
                ) : (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-zinc-900 animate-pulse" />
                ))}
            </button>
            {showNotifications && (
              <>
                <div className="fixed inset-0 z-[190]" onClick={() => setShowNotifications(false)} />
                <div className="absolute top-full mt-2 right-0 w-72 sm:w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-[200] animate-fade-in-up">
                  <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-black/50">
                    <h3 className="font-black italic uppercase text-white tracking-widest text-sm">
                      Updates
                    </h3>
                    <div className="flex items-center gap-3">
                      {visibleNotifications.length > 0 && (
                        <button
                          onClick={handleClearAllNotifs}
                          className="text-[9px] text-zinc-500 hover:text-white uppercase tracking-widest font-black cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                      <button
                        onClick={() => setShowNotifications(false)}
                        className="text-zinc-500 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="max-h-96 min-h-[120px] overflow-y-auto no-scrollbar relative bg-black/20">
                    {visibleNotifications.length === 0 ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                        <CheckCircle className="w-8 h-8 text-zinc-700 mb-3" />
                        <span className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest">
                          You&apos;re all caught up
                        </span>
                      </div>
                    ) : (
                      visibleNotifications.map(n => (
                        <div
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={`relative group p-4 border-b cursor-pointer flex gap-3.5 transition-colors pr-10 ${
                            n.isContestWinnerNotif
                              ? 'bg-gradient-to-r from-amber-950/80 via-zinc-900 to-black border-[#fe9a00] hover:from-amber-900/80 shadow-[inset_0_0_20px_rgba(254,154,0,0.25)]'
                              : 'border-zinc-800/50 hover:bg-zinc-800'
                          }`}
                        >
                          <button
                            onClick={e => handleDismissNotif(e, n)}
                            className="absolute top-2 right-2 p-1.5 text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 rounded-full z-10 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          {n.thumbnail_url && (
                            <img
                              src={n.thumbnail_url}
                              className={`w-12 h-12 rounded object-cover flex-shrink-0 border bg-black ${
                                n.isContestWinnerNotif
                                  ? 'border-2 border-[#fe9a00] shadow-[0_0_10px_rgba(254,154,0,0.7)]'
                                  : 'border-zinc-700'
                              }`}
                              alt="Notification"
                            />
                          )}
                          <div className="flex flex-col justify-center w-full min-w-0">
                            <span
                              className={`font-black text-xs uppercase tracking-wider truncate ${
                                n.isContestWinnerNotif ? 'text-[#fe9a00]' : 'text-white'
                              }`}
                            >
                              {n.title}
                            </span>
                            <span className="text-zinc-200 text-[10px] font-bold mt-1 line-clamp-3">
                              {n.message}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={onMenuToggle}
            className="p-2 bg-zinc-900 border border-zinc-700 hover:bg-[#fe9a00] hover:border-[#fe9a00] group rounded-full transition-colors cursor-pointer"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 group-hover:text-black transition-colors" />
          </button>
        </div>
      </nav>

      <div className="px-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl md:text-3xl font-black italic uppercase text-white drop-shadow-md">
            Discover
          </h1>
          <TutorialHelpButton onClick={() => setForceTutorial(true)} />
        </div>

        {/* Hero Banner Carousel with Left/Right Arrows & Scheduled Auto-Swaps */}
        {activeHeroSlides.length > 0 && (
          <div className="mb-8 w-full flex flex-col items-center">
            <div className="w-full relative overflow-hidden rounded-lg mb-4 aspect-[2/3] md:aspect-[3/1] bg-zinc-900/80 border border-zinc-800/50 shadow-xl group">
              {activeHeroSlides.map((slide, index) => (
                <div
                  key={slide.id}
                  onClick={() => handleSlideClick(slide)}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out cursor-pointer ${
                    index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                >
                  <img
                    src={slide.mobile_url}
                    alt={`Slide ${index}`}
                    className="md:hidden w-full h-full object-cover"
                  />
                  <img
                    src={slide.desktop_url}
                    alt={`Slide ${index}`}
                    className="hidden md:block w-full h-full object-cover"
                  />
                </div>
              ))}

              {activeHeroSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setCurrentSlide(
                        prev => (prev - 1 + activeHeroSlides.length) % activeHeroSlides.length
                      );
                    }}
                    aria-label="Previous slide"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setCurrentSlide(prev => (prev + 1) % activeHeroSlides.length);
                    }}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center gap-2">
                    {activeHeroSlides.map((_, index) => (
                      <button
                        key={index}
                        onClick={e => {
                          e.stopPropagation();
                          setCurrentSlide(index);
                        }}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          index === currentSlide
                            ? 'bg-[#fe9a00] w-6'
                            : 'bg-white/50 w-1.5 hover:bg-white'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Latest Chapters Slider (Strict 3-Day Freshness Window + Inline PLUS Early Access CTA) */}
        {visibleLatestChapters.length > 0 ? (
          <div className="mb-10 relative group px-2">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-3">
                <svg
                  className="w-5 h-5 text-[#fe9a00] ml-1 drop-shadow-[0_0_8px_rgba(254,154,0,0.8)] shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <polygon points="0,0 8,0 8,24 0,24" />
                  <polygon points="10,0 24,0 24,14 10,8" />
                  <polygon points="10,10 24,16 24,24 10,24" />
                </svg>
                <h2 className="text-xl font-black text-white tracking-wider uppercase drop-shadow-md">
                  Latest Chapters
                </h2>

                {!isPlusSubscriber && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ action: 'sub' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/75 hover:bg-[#fe9a00] text-amber-200 hover:text-black border border-[#fe9a00]/60 text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-[#fe9a00] fill-current" />
                    <span>PLUS Reads 12h Early + $1.99 Packs →</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(latestChaptersScrollRef, 'left')}
                  aria-label="Scroll Latest Chapters left"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(latestChaptersScrollRef, 'right')}
                  aria-label="Scroll Latest Chapters right"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            <div
              ref={latestChaptersScrollRef}
              className="flex overflow-x-auto gap-4 pb-4 scroll-smooth snap-x no-scrollbar items-start"
            >
              {visibleLatestChapters.map(chapter => {
                const seriesData =
                  seriesList.find((s: any) => s.slug === chapter.series_slug) || {};
                const isOswUnlockedNow =
                  Boolean(chapter.isActiveOsw) ||
                  (isActiveOneShotWednesday(seriesData, seriesList) &&
                    getOneShotRemainingMs(seriesData, seriesList) > 0);
                const freeOneshotCountdown = isOswUnlockedNow
                  ? getOneShotFreeCountdown(seriesData, seriesList)
                  : null;
                const isDebutOneshot =
                  isOswUnlockedNow && isInOneShotDebutWindow(seriesData, seriesList);
                const showNewBadge = isNewRelease(chapter.publish_at, chapter.created_at);

                return (
                  <div
                    key={chapter.id}
                    onClick={() =>
                      onNavigate(
                        String(chapter.id).startsWith('osw_')
                          ? seriesData
                          : { ...seriesData, autoOpenChapterId: chapter.id }
                      )
                    }
                    className={`w-[45%] sm:w-[35%] md:w-[25%] flex-shrink-0 cursor-pointer group/card snap-start flex flex-col transition-opacity ${
                      chapter.isAlreadyRead && !isOswUnlockedNow
                        ? 'opacity-75 hover:opacity-100'
                        : ''
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-lg aspect-square border-[1px] ${
                        isOswUnlockedNow
                          ? 'border-[#fe9a00] shadow-[0_0_25px_rgba(254,154,0,0.65)]'
                          : 'border-[#fe9a00]/50 shadow-[0_0_20px_rgba(254,154,0,0.4)]'
                      } group-hover/card:-translate-y-1 group-hover/card:border-[#fe9a00] group-hover/card:shadow-[0_0_30px_rgba(254,154,0,0.8)] transition-all duration-300`}
                    >
                      <img
                        src={
                          chapter.thumbnail_url ||
                          seriesData.cover_url ||
                          `${CLOUDFLARE_BASE_URL}/assets/placeholder-thumb.jpg`
                        }
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: chapter.thumbnail_position || '50% 50%',
                          transform: `scale(${(chapter.thumbnail_scale || 100) / 100})`
                        }}
                        alt="Chapter Thumbnail"
                      />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-12 flex items-center justify-between">
                        <p className="text-[#fe9a00] font-black text-[10px] uppercase tracking-widest drop-shadow-[0_0_5px_rgba(254,154,0,0.8)]">
                          {isOswUnlockedNow ? 'ONE-SHOT WED' : `CH. ${chapter.chapter_number}`}
                        </p>
                        {chapter.isAlreadyRead && !isOswUnlockedNow && (
                          <span className="text-[8px] font-black uppercase tracking-widest bg-zinc-900/90 text-zinc-400 border border-zinc-700 px-1.5 py-0.5 rounded">
                            Read
                          </span>
                        )}
                      </div>
                      {freeOneshotCountdown ? (
                        <div className="absolute top-1.5 right-1.5 z-30 bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-tight px-2 py-0.5 rounded shadow-[0_0_12px_rgba(254,154,0,0.95)] flex items-center gap-1 pointer-events-none animate-pulse">
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>
                            {isDebutOneshot
                              ? `48H FREE: ${freeOneshotCountdown}`
                              : `FREE OSW: ${freeOneshotCountdown}`}
                          </span>
                        </div>
                      ) : (
                        showNewBadge &&
                        !chapter.isAlreadyRead && (
                          <div className="absolute top-1.5 right-1.5 z-30 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                            NEW!
                          </div>
                        )
                      )}
                    </div>
                    <div className="mt-3 px-1 flex flex-col flex-1">
                      <h3 className="text-white font-bold text-xs truncate group-hover/card:text-[#fe9a00] transition-colors">
                        {seriesData.title}
                      </h3>
                      <p className="text-zinc-400 text-[10px] font-bold truncate mt-0.5">
                        {isOswUnlockedNow
                          ? `⚡ Unlocked Today • Ch. ${chapter.chapter_number}`
                          : chapter.title || `Chapter ${chapter.chapter_number}`}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* End-of-Reel Saturday AM+ VIP Upgrade Card (Hidden for Active PLUS Members) */}
              {!isPlusSubscriber && (
                <div
                  onClick={() => onNavigate({ action: 'sub' })}
                  className="w-[45%] sm:w-[35%] md:w-[25%] flex-shrink-0 cursor-pointer group/plus snap-start flex flex-col"
                >
                  <div className="relative overflow-hidden rounded-lg aspect-square border-2 border-[#fe9a00]/80 bg-gradient-to-br from-amber-950/75 via-zinc-950 to-black p-4 flex flex-col justify-between shadow-[0_0_24px_rgba(254,154,0,0.3)] group-hover/plus:-translate-y-1 group-hover/plus:border-yellow-300 transition-all duration-300">
                    <span className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-widest">
                      <Crown className="w-2.5 h-2.5 fill-black" /> VIP PASS
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-black italic uppercase tracking-tight text-white leading-tight">
                        Read Drops <span className="text-yellow-300">12h Early</span> + Unlock The Vault
                      </h4>
                      <p className="text-[9.5px] font-bold text-zinc-300 line-clamp-2">
                        100% Ad-Free • $1.99 Foil Packs • 3x Weekly Super Hypes
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-[#fe9a00] group-hover/plus:text-white">
                      <span>Get Saturday AM+</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          !isPlusSubscriber && (
            <div
              onClick={() => onNavigate({ action: 'sub' })}
              className="mb-10 rounded-2xl border border-[#fe9a00]/60 bg-gradient-to-r from-amber-950/45 via-zinc-950 to-black px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:border-[#fe9a00] transition-all shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-[#fe9a00] shrink-0" />
                <p className="text-xs font-bold text-zinc-200">
                  <strong className="text-[#fe9a00] uppercase">Saturday AM+ VIP:</strong> Read upcoming chapter drops <strong className="text-white">12 hours early</strong>, binge Completed Runs ad-free, and rip <strong className="text-yellow-300">$1.99 Booster Packs</strong>!
                </p>
              </div>
              <span className="px-4 py-2 rounded-full bg-[#fe9a00] text-black text-[10px] font-black uppercase tracking-widest shrink-0 text-center">
                Explore PLUS →
              </span>
            </div>
          )
        )}

        {/* Jump Back In Slider */}
        {recentReads.length > 0 && (
          <div className="mb-12 animate-fade-in bg-black/40 p-4 rounded-xl border border-zinc-800/50">
            <div className="flex items-center justify-between gap-3 mb-4 px-2">
              <h2 className="text-xl md:text-2xl font-black italic uppercase tracking-wider text-white drop-shadow-md">
                Jump Back In
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(recentReadsScrollRef, 'left')}
                  aria-label="Scroll Jump Back In left"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(recentReadsScrollRef, 'right')}
                  aria-label="Scroll Jump Back In right"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>
            <div
              ref={recentReadsScrollRef}
              className="flex gap-4 overflow-x-auto pb-4 px-2 scroll-smooth no-scrollbar"
            >
              {recentReads.map(read => (
                <div
                  key={read.id}
                  onClick={() =>
                    onNavigate({
                      ...read.target,
                      autoOpenChapterId: read.chapter_id,
                      autoOpenPage: read.page_index
                    })
                  }
                  className="relative min-w-[140px] w-[140px] md:min-w-[180px] md:w-[180px] aspect-[2/3] rounded-xl overflow-hidden cursor-pointer group border-[1px] border-white shadow-[5px_5px_0px_0px_#fe9a00] hover:-translate-y-1 transition-all duration-300 flex-shrink-0 mb-3"
                >
                  <img
                    src={read.image}
                    alt={read.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-3 z-10">
                    <h3 className="text-white font-black uppercase text-xs md:text-sm leading-tight line-clamp-1">
                      {read.title}
                    </h3>
                    <div className="flex justify-between items-center mt-1">
                      <p className="text-[#fe9a00] font-bold text-[9px] md:text-[10px] uppercase tracking-widest">
                        {read.subtitle}
                      </p>
                      <p className="text-zinc-300 font-bold text-[8px] md:text-[9px] uppercase tracking-widest bg-black/60 px-1.5 py-0.5 rounded border border-zinc-700">
                        Pg. {read.page_index + 1}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(() => {
          const getEstCalendarInfo = (d: Date) => {
            try {
              const parts = new Intl.DateTimeFormat('en-US', {
                timeZone: 'America/New_York',
                weekday: 'short',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
              }).formatToParts(d);
              const wk = parts.find(p => p.type === 'weekday')?.value || '';
              const yr = parts.find(p => p.type === 'year')?.value || '';
              const mo = parts.find(p => p.type === 'month')?.value || '';
              const da = parts.find(p => p.type === 'day')?.value || '';
              const dowMap: Record<string, number> = {
                Sun: 0,
                Mon: 1,
                Tue: 2,
                Wed: 3,
                Thu: 4,
                Fri: 5,
                Sat: 6
              };
              return { dow: dowMap[wk] ?? d.getDay(), dateKey: `${yr}-${mo}-${da}` };
            } catch {
              return { dow: d.getDay(), dateKey: getLocalCalendarDateKey(d) };
            }
          };

          const todayEst = getEstCalendarInfo(new Date());
          const isOfficialReleaseDay =
            todayEst.dow === 1 || todayEst.dow === 3 || todayEst.dow === 6;

          const droppingTodayCounts = new Map<string, number>();
          if (isOfficialReleaseDay) {
            latestChapters.forEach((ch: any) => {
              if (!ch?.is_published || !ch?.series_slug || !ch?.publish_at) return;
              if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) return;
              const chapEst = getEstCalendarInfo(new Date(ch.publish_at));
              if (chapEst.dateKey === todayEst.dateKey) {
                const slugKey = String(ch.series_slug).toLowerCase();
                droppingTodayCounts.set(slugKey, (droppingTodayCounts.get(slugKey) || 0) + 1);
              }
            });

            seriesList.forEach((s: any) => {
              if (!s?.slug || s.is_hidden) return;
              const slugKey = String(s.slug).toLowerCase();
              if (todayEst.dow === 3 && isActiveOneShotWednesday(s, seriesList)) {
                if (!droppingTodayCounts.has(slugKey)) droppingTodayCounts.set(slugKey, 1);
              } else if (isInOneShotDebutWindow(s, seriesList) && s.publish_at) {
                const sEst = getEstCalendarInfo(new Date(s.publish_at));
                if (sEst.dateKey === todayEst.dateKey && !droppingTodayCounts.has(slugKey)) {
                  droppingTodayCounts.set(slugKey, 1);
                }
              }
            });
          }

          return homeSections.map(section => {
            const seriesInSection = seriesList
              .filter(
                (s: any) =>
                  s.home_section === section.title &&
                  !s.is_hidden &&
                  isReleasedYet(s.publish_at)
              )
              .map((s: any) => {
                const dropCount = droppingTodayCounts.get(String(s.slug || '').toLowerCase()) || 0;
                return {
                  ...s,
                  isReleaseDayDrop: dropCount > 0,
                  releaseDayDropCount: dropCount
                };
              })
              .sort((a: any, b: any) => {
                if (a.isReleaseDayDrop && !b.isReleaseDayDrop) return -1;
                if (!a.isReleaseDayDrop && b.isReleaseDayDrop) return 1;
                return (a.display_order || 99) - (b.display_order || 99);
              });

            if (seriesInSection.length === 0) return null;
            return (
              <SeriesSection
                key={section.id}
                title={section.title}
                series={seriesInSection}
                onSeriesClick={onNavigate}
                currentUser={currentUser}
                userTier={userTier}
                nextScheduledBySeries={nextScheduledBySeries}
                onRequireAuth={onLoginClick}
              />
            );
          });
        })()}
      </div>
    </div>
  );
};
```
