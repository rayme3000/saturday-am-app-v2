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