import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Globe,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  Check,
  RefreshCw,
  ExternalLink,
  Handshake,
  Mail,
  CheckCircle2,
  Wand2
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';

// Full Country List (Synced with SeriesEditor COUNTRY_CODES, with Priority Countries pinned at top)
const PRIORITY_COUNTRIES = [
  { name: 'Germany', code: 'de' },
  { name: 'Italy', code: 'it' },
  { name: 'France', code: 'fr' },
  { name: 'Brazil', code: 'br' },
  { name: 'Nigeria', code: 'ng' },
  { name: 'United States', code: 'us' },
  { name: 'United Kingdom', code: 'gb' },
  { name: 'Canada', code: 'ca' },
  { name: 'Japan', code: 'jp' }
];

const EXTRA_COUNTRIES = [
  { name: 'Argentina', code: 'ar' },
  { name: 'Australia', code: 'au' },
  { name: 'Austria', code: 'at' },
  { name: 'Bahamas', code: 'bs' },
  { name: 'Bahrain', code: 'bh' },
  { name: 'Belgium', code: 'be' },
  { name: 'Chile', code: 'cl' },
  { name: 'China', code: 'cn' },
  { name: 'Colombia', code: 'co' },
  { name: 'Costa Rica', code: 'cr' },
  { name: 'Cuba', code: 'cu' },
  { name: 'Denmark', code: 'dk' },
  { name: 'Dominican Republic', code: 'do' },
  { name: 'Egypt', code: 'eg' },
  { name: 'El Salvador', code: 'sv' },
  { name: 'Finland', code: 'fi' },
  { name: 'Ghana', code: 'gh' },
  { name: 'Greece', code: 'gr' },
  { name: 'Haiti', code: 'ht' },
  { name: 'Honduras', code: 'hn' },
  { name: 'Hungary', code: 'hu' },
  { name: 'India', code: 'in' },
  { name: 'Indonesia', code: 'id' },
  { name: 'Ireland', code: 'ie' },
  { name: 'Israel', code: 'il' },
  { name: 'Jamaica', code: 'jm' },
  { name: 'Kenya', code: 'ke' },
  { name: 'Kuwait', code: 'kw' },
  { name: 'Madagascar', code: 'mg' },
  { name: 'Malaysia', code: 'my' },
  { name: 'Mexico', code: 'mx' },
  { name: 'Netherlands', code: 'nl' },
  { name: 'New Zealand', code: 'nz' },
  { name: 'Norway', code: 'no' },
  { name: 'Oman', code: 'om' },
  { name: 'Panama', code: 'pa' },
  { name: 'Peru', code: 'pe' },
  { name: 'Philippines', code: 'ph' },
  { name: 'Poland', code: 'pl' },
  { name: 'Portugal', code: 'pt' },
  { name: 'Puerto Rico', code: 'pr' },
  { name: 'Qatar', code: 'qa' },
  { name: 'Russia', code: 'ru' },
  { name: 'Saudi Arabia', code: 'sa' },
  { name: 'Singapore', code: 'sg' },
  { name: 'South Africa', code: 'za' },
  { name: 'South Korea', code: 'kr' },
  { name: 'Spain', code: 'es' },
  { name: 'Sweden', code: 'se' },
  { name: 'Switzerland', code: 'ch' },
  { name: 'Taiwan', code: 'tw' },
  { name: 'Thailand', code: 'th' },
  { name: 'Turkey', code: 'tr' },
  { name: 'Ukraine', code: 'ua' },
  { name: 'United Arab Emirates', code: 'ae' },
  { name: 'Venezuela', code: 've' },
  { name: 'Vietnam', code: 'vn' }
];

const COUNTRY_OPTIONS = [...PRIORITY_COUNTRIES, ...EXTRA_COUNTRIES];

const resolveCountryFromFlagCode = (
  rawFlag?: string | null
): { name: string; code: string } | null => {
  if (!rawFlag) return null;
  const firstToken = String(rawFlag)
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (!firstToken) return null;
  const byCode = COUNTRY_OPTIONS.find(c => c.code.toLowerCase() === firstToken);
  if (byCode) return byCode;
  const byName = COUNTRY_OPTIONS.find(c => c.name.toLowerCase() === firstToken);
  return byName || null;
};

const toSlug = (str: string) =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const GlobalMangaManager: React.FC<{
  Dropzone: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) => {
  const { seriesList = [] } = useSeriesData();
  const [subTab, setSubTab] = useState<'directory' | 'inquiries'>('directory');
  const [items, setItems] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [seriesCreatorsBySlug, setSeriesCreatorsBySlug] = useState<Record<string, any[]>>({});
  const [chapterCountsBySlug, setChapterCountsBySlug] = useState<Record<string, number>>({});
  const [upvoteTotals, setUpvoteTotals] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingInApp, setSyncingInApp] = useState(false);

  // Quick-Fill Existing Series + Country Assigner State
  const [quickSelectedSeriesSlug, setQuickSelectedSeriesSlug] = useState<string>('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    alt_title: '',
    country_name: 'Germany',
    country_code: 'de',
    creator_name: '',
    creator_instagram: '',
    status: 'Ongoing',
    volumes_label: '',
    genres_csv: 'Action, Fantasy',
    publisher_platform: '',
    legal_availability: '',
    official_url: '',
    linked_series_slug: '',
    awards: '',
    synopsis: '',
    background_notes: '',
    cover_url: '',
    banner_url: '',
    recommended_csv: '',
    is_featured: false
  });

  const sortedInAppSeries = useMemo(() => {
    return [...seriesList]
      .filter((s: any) => s?.slug && s?.title)
      .sort((a: any, b: any) => String(a.title).localeCompare(String(b.title)));
  }, [seriesList]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [
      { data: listData },
      { data: upData },
      { data: inqData },
      { data: scData },
      { data: chData }
    ] = await Promise.all([
      supabase.from('global_manga_list').select('*').order('country_name').order('title'),
      supabase.from('global_manga_upvotes').select('manga_id'),
      supabase
        .from('global_manga_creator_inquiries')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('series_creators').select('*').order('id', { ascending: true }),
      supabase.from('chapters').select('series_slug').eq('is_published', true)
    ]);

    if (listData) setItems(listData);
    if (inqData) setInquiries(inqData);

    const scMap: Record<string, any[]> = {};
    (scData || []).forEach((row: any) => {
      if (!row.series_slug) return;
      if (!scMap[row.series_slug]) scMap[row.series_slug] = [];
      scMap[row.series_slug].push(row);
    });
    setSeriesCreatorsBySlug(scMap);

    const chMap: Record<string, number> = {};
    (chData || []).forEach((row: any) => {
      if (!row.series_slug) return;
      chMap[row.series_slug] = (chMap[row.series_slug] || 0) + 1;
    });
    setChapterCountsBySlug(chMap);

    const counts: Record<string, number> = {};
    (upData || []).forEach((r: any) => {
      const k = String(r.manga_id);
      counts[k] = (counts[k] || 0) + 1;
    });
    setUpvoteTotals(counts);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const resetForm = () => {
    setEditingId(null);
    setQuickSelectedSeriesSlug('');
    setForm({
      title: '',
      alt_title: '',
      country_name: 'Germany',
      country_code: 'de',
      creator_name: '',
      creator_instagram: '',
      status: 'Ongoing',
      volumes_label: '',
      genres_csv: 'Action, Fantasy',
      publisher_platform: '',
      legal_availability: '',
      official_url: '',
      linked_series_slug: '',
      awards: '',
      synopsis: '',
      background_notes: '',
      cover_url: '',
      banner_url: '',
      recommended_csv: '',
      is_featured: false
    });
  };

  const loadForEdit = (row: any) => {
    setSubTab('directory');
    setEditingId(row.id);
    setQuickSelectedSeriesSlug(row.linked_series_slug || '');
    setForm({
      title: row.title || '',
      alt_title: row.alt_title || '',
      country_name: row.country_name || 'Germany',
      country_code: row.country_code || 'de',
      creator_name: row.creator_name || '',
      creator_instagram: row.creator_instagram || '',
      status: row.status || 'Ongoing',
      volumes_label: row.volumes_label || '',
      genres_csv: Array.isArray(row.genres) ? row.genres.join(', ') : '',
      publisher_platform: row.publisher_platform || '',
      legal_availability: row.legal_availability || '',
      official_url: row.official_url || '',
      linked_series_slug: row.linked_series_slug || '',
      awards: row.awards || '',
      synopsis: row.synopsis || '',
      background_notes: row.background_notes || '',
      cover_url: row.cover_url || '',
      banner_url: row.banner_url || '',
      recommended_csv: Array.isArray(row.recommended_slugs)
        ? row.recommended_slugs.join(', ')
        : '',
      is_featured: Boolean(row.is_featured)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Autofill everything from an existing Saturday AM series (using full uncropped Series Page Hero Banner!)
  const handleSelectExistingInAppSeries = (slug: string) => {
    setQuickSelectedSeriesSlug(slug);
    if (!slug) {
      resetForm();
      return;
    }

    // If this series is already in global_manga_list, load its existing row so saving updates it cleanly!
    const existingGlobalRow = items.find(
      it =>
        it.linked_series_slug === slug ||
        it.slug === slug ||
        it.slug === `satam-${slug}`
    );

    const s = seriesList.find((x: any) => x.slug === slug);
    if (!s) return;

    const creatorsForSeries = (seriesCreatorsBySlug[slug] || []).filter(
      (c: any) => c.is_visible !== false
    );
    const primaryCreator = creatorsForSeries[0];

    const combinedCreatorNames =
      creatorsForSeries.length > 0
        ? creatorsForSeries
            .map((c: any) => String(c.name || '').trim())
            .filter(Boolean)
            .join(' & ')
        : s.creator_name || 'Saturday AM';

    const resolvedInstagram =
      primaryCreator?.instagram_url ||
      creatorsForSeries.find((c: any) => c.instagram_url)?.instagram_url ||
      s.creator_instagram ||
      '';

    const resolvedBioNote =
      primaryCreator?.bio || s.creator_bio || '';

    const detectedCountry =
      (existingGlobalRow
        ? {
            name: existingGlobalRow.country_name,
            code: existingGlobalRow.country_code
          }
        : null) ||
      resolveCountryFromFlagCode(primaryCreator?.flag_code) ||
      resolveCountryFromFlagCode(s.flag_code) || {
        name: form.country_name || 'United States',
        code: form.country_code || 'us'
      };

    const isCompleted = String(s.home_section || '')
      .toLowerCase()
      .includes('completed');
    const chapCount = chapterCountsBySlug[slug] || 0;
    const uncroppedHeroBannerUrl = s.cover_url || '';

    const siblingRecs = seriesList
      .filter((other: any) => !other.is_hidden && other.slug && other.slug !== slug)
      .slice(0, 4)
      .map((other: any) => other.slug)
      .join(', ');

    setEditingId(existingGlobalRow ? existingGlobalRow.id : null);

    setForm({
      title: existingGlobalRow?.title || s.title || '',
      alt_title: existingGlobalRow?.alt_title || '',
      country_name: detectedCountry.name,
      country_code: detectedCountry.code.toLowerCase(),
      creator_name: existingGlobalRow?.creator_name || combinedCreatorNames,
      creator_instagram: existingGlobalRow?.creator_instagram || resolvedInstagram,
      status: existingGlobalRow?.status || (isCompleted ? 'Completed' : 'Ongoing'),
      volumes_label:
        existingGlobalRow?.volumes_label ||
        (chapCount > 0
          ? `${chapCount} Chapter${chapCount === 1 ? '' : 's'} (${
              isCompleted ? 'Completed' : 'Ongoing'
            })`
          : isCompleted
          ? 'Completed Run / One-Shot'
          : 'Ongoing Serialization'),
      genres_csv:
        existingGlobalRow?.genres && existingGlobalRow.genres.length > 0
          ? existingGlobalRow.genres.join(', ')
          : s.genre
          ? String(s.genre)
          : 'Shonen, Action, Diverse Manga',
      publisher_platform: existingGlobalRow?.publisher_platform || 'Saturday AM',
      legal_availability:
        existingGlobalRow?.legal_availability ||
        'Read Officially Right Here on Saturday AM Manga Hype',
      official_url:
        existingGlobalRow?.official_url || `https://www.mangahype.com/series/${s.slug}`,
      linked_series_slug: s.slug,
      awards:
        existingGlobalRow?.awards || (s.has_awards && s.awards ? String(s.awards) : s.awards || ''),
      synopsis: existingGlobalRow?.synopsis || s.synopsis || s.description || '',
      background_notes: existingGlobalRow?.background_notes || resolvedBioNote,
      // Use the full uncropped Series Page Hero Banner (stored in s.cover_url)!
      cover_url: uncroppedHeroBannerUrl || existingGlobalRow?.cover_url || '',
      banner_url: uncroppedHeroBannerUrl || existingGlobalRow?.banner_url || '',
      recommended_csv:
        Array.isArray(existingGlobalRow?.recommended_slugs) &&
        existingGlobalRow.recommended_slugs.length > 0
          ? existingGlobalRow.recommended_slugs.join(', ')
          : siblingRecs,
      is_featured: existingGlobalRow ? Boolean(existingGlobalRow.is_featured) : true
    });

    if (setIsDirty) setIsDirty(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.creator_name.trim()) {
      return alert('Title and Creator Name are required.');
    }
    setSaving(true);
    try {
      const baseSlug = form.linked_series_slug
        ? `satam-${toSlug(form.linked_series_slug)}`
        : toSlug(form.title);

      const genres = form.genres_csv
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const recommended_slugs = form.recommended_csv
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);

      const payload: Record<string, any> = {
        title: form.title.trim(),
        alt_title: form.alt_title.trim() || null,
        country_name: form.country_name,
        country_code: form.country_code.toLowerCase(),
        creator_name: form.creator_name.trim(),
        creator_instagram: form.creator_instagram.trim() || null,
        status: form.status,
        volumes_label: form.volumes_label.trim() || null,
        genres,
        publisher_platform: form.publisher_platform.trim() || null,
        legal_availability: form.legal_availability.trim() || null,
        official_url: form.official_url.trim() || null,
        linked_series_slug: form.linked_series_slug || null,
        awards: form.awards.trim() || null,
        synopsis: form.synopsis.trim() || null,
        background_notes: form.background_notes.trim() || null,
        cover_url: form.cover_url || null,
        banner_url: form.banner_url || form.cover_url || null,
        recommended_slugs,
        is_featured: Boolean(form.is_featured),
        is_active: true,
        updated_at: new Date().toISOString()
      };

      if (editingId) {
        const { error } = await supabase
          .from('global_manga_list')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        payload.slug = baseSlug;
        const { error } = await supabase
          .from('global_manga_list')
          .upsert([payload], { onConflict: 'slug' });
        if (error) throw error;
      }

      resetForm();
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
    } catch (err: any) {
      alert('Failed to save Global Manga entry: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncSaturdayAmCatalog = async () => {
    const visibleSeries = seriesList.filter((s: any) => !s.is_hidden && s.slug && s.title);
    if (visibleSeries.length === 0) return alert('No active Saturday AM series found to sync.');
    if (
      !window.confirm(
        `Sync ${visibleSeries.length} Saturday AM series into the Global Diverse Manga List using their uncropped Hero Banners & creator country flags? (Existing entries will not be duplicated)`
      )
    )
      return;

    setSyncingInApp(true);
    try {
      const existingSlugs = new Set(items.map(i => i.slug));
      const existingLinked = new Set(items.map(i => i.linked_series_slug).filter(Boolean));

      const rowsToInsert = visibleSeries
        .filter(
          (s: any) =>
            !existingLinked.has(s.slug) &&
            !existingSlugs.has(`satam-${s.slug}`) &&
            !existingSlugs.has(s.slug)
        )
        .map((s: any) => {
          const creatorsForSeries = (seriesCreatorsBySlug[s.slug] || []).filter(
            (c: any) => c.is_visible !== false
          );
          const primaryCreator = creatorsForSeries[0];
          const detectedCountry = resolveCountryFromFlagCode(primaryCreator?.flag_code) ||
            resolveCountryFromFlagCode(s.flag_code) || {
              name: 'United States',
              code: 'us'
            };
          const isCompleted = String(s.home_section || '')
            .toLowerCase()
            .includes('completed');
          const chapCount = chapterCountsBySlug[s.slug] || 0;

          return {
            slug: `satam-${s.slug}`,
            title: s.title,
            country_name: detectedCountry.name,
            country_code: detectedCountry.code.toLowerCase(),
            creator_name:
              creatorsForSeries.length > 0
                ? creatorsForSeries
                    .map((c: any) => c.name)
                    .filter(Boolean)
                    .join(' & ')
                : s.creator_name || 'Saturday AM',
            creator_instagram:
              primaryCreator?.instagram_url || s.creator_instagram || null,
            status: isCompleted ? 'Completed' : 'Ongoing',
            volumes_label:
              chapCount > 0
                ? `${chapCount} Chapters (${isCompleted ? 'Completed' : 'Ongoing'})`
                : null,
            genres: s.genre ? [String(s.genre)] : ['Shonen', 'Action'],
            publisher_platform: 'Saturday AM',
            legal_availability: 'Read Officially Right Here on Saturday AM Manga Hype',
            official_url: `https://www.mangahype.com/series/${s.slug}`,
            linked_series_slug: s.slug,
            awards: s.has_awards && s.awards ? s.awards : s.awards || null,
            synopsis: s.synopsis || s.description || null,
            background_notes: primaryCreator?.bio || s.creator_bio || null,
            cover_url: s.cover_url || null,
            banner_url: s.cover_url || null,
            is_featured: false,
            is_active: true
          };
        });

      if (rowsToInsert.length > 0) {
        const { error } = await supabase.from('global_manga_list').insert(rowsToInsert);
        if (error) throw error;
      }
      await fetchAll();
      alert(`Synced ${rowsToInsert.length} Saturday AM titles into the Global Directory!`);
    } catch (err: any) {
      alert('Sync failed: ' + err.message);
    } finally {
      setSyncingInApp(false);
    }
  };

  const handleQuickReassignRowCountry = async (row: any, newCountryName: string) => {
    const matched = COUNTRY_OPTIONS.find(c => c.name === newCountryName);
    if (!matched) return;
    const { error } = await supabase
      .from('global_manga_list')
      .update({
        country_name: matched.name,
        country_code: matched.code.toLowerCase(),
        updated_at: new Date().toISOString()
      })
      .eq('id', row.id);
    if (error) {
      alert('Could not update country: ' + error.message);
    } else {
      fetchAll();
    }
  };

  const handleUpdateInquiryStatus = async (id: string, nextStatus: string) => {
    await supabase
      .from('global_manga_creator_inquiries')
      .update({ status: nextStatus })
      .eq('id', id);
    fetchAll();
  };

  const newInquiriesCount = inquiries.filter(i => i.status === 'new').length;
  const isUsingInAppHeroArt = Boolean(form.linked_series_slug);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-6 text-white animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/40 text-[9px] font-black uppercase tracking-widest">
            🌍 SEO DISCOVERY &amp; CREATOR ACQUISITION ENGINE
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-white mt-1">
            Saturday AM Global Diverse Manga List ({items.length})
          </h2>
          <p className="text-[10px] font-bold text-zinc-400">
            Crawlable /discover/&lt;slug&gt; pages • Free fan Upvotes • Direct Creator Licensing Funnel
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-black p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setSubTab('directory')}
              className={`px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${
                subTab === 'directory' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              1. Curated Titles ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('inquiries')}
              className={`px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer ${
                subTab === 'inquiries' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Handshake className="w-3.5 h-3.5" />
              <span>2. Creator Leads ({inquiries.length})</span>
              {newInquiriesCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[8px]">
                  {newInquiriesCount} NEW
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            disabled={syncingInApp}
            onClick={handleSyncSaturdayAmCatalog}
            className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-amber-400/40 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingInApp ? 'animate-spin' : ''}`} />
            <span>Sync All In-App Series</span>
          </button>
        </div>
      </div>

      {subTab === 'inquiries' ? (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="bg-black border border-zinc-800 rounded-2xl py-14 px-6 text-center space-y-2">
              <Handshake className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs font-black uppercase tracking-widest text-zinc-300">
                No Creator Licensing Inquiries Yet
              </p>
              <p className="text-[11px] font-bold text-zinc-500 max-w-md mx-auto">
                When profiled international creators click &ldquo;Claim &amp; Talk Licensing&rdquo;
                on their /discover/&lt;slug&gt; page, their submissions appear right here!
              </p>
            </div>
          ) : (
            inquiries.map(inq => (
              <div
                key={inq.id}
                className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  inq.status === 'new'
                    ? 'bg-black border-[#fe9a00]'
                    : 'bg-zinc-950/70 border-zinc-800 opacity-80'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8px] font-black uppercase">
                      {inq.manga_title}
                    </span>
                    <span className="text-xs font-black uppercase text-white">
                      {inq.contact_name} ({inq.role_relationship})
                    </span>
                    <span className="text-[9px] font-mono text-zinc-400">
                      {new Date(inq.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-[11px] font-bold text-amber-300">
                    Topic: {inq.inquiry_type}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-300 font-bold">
                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent(
                        `Saturday AM Licensing & Spotlight — ${inq.manga_title}`
                      )}`}
                      className="inline-flex items-center gap-1 text-[#fe9a00] hover:underline"
                    >
                      <Mail className="w-3.5 h-3.5" /> {inq.email}
                    </a>
                    {inq.social_or_portfolio && (
                      <span className="text-zinc-400">Social: {inq.social_or_portfolio}</span>
                    )}
                  </div>

                  {inq.message && (
                    <p className="text-xs text-zinc-200 bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 mt-1 whitespace-pre-line">
                      {inq.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {inq.status === 'new' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateInquiryStatus(inq.id, 'contacted')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-white text-black text-[9.5px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Contacted
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-zinc-800 text-emerald-400 text-[9px] font-black uppercase">
                      ✓ Contacted
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('Delete this inquiry?')) {
                        await supabase
                          .from('global_manga_creator_inquiries')
                          .delete()
                          .eq('id', inq.id);
                        fetchAll();
                      }
                    }}
                    className="p-2 text-zinc-500 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          {/* =================================================================
              QUICK-FILL EXISTING SATURDAY AM SERIES + ASSIGN COUNTRY BAR
              Autofills full uncropped Series Page Hero Banner + Creator Info!
          ================================================================= */}
          <div className="bg-gradient-to-r from-[#fe9a00]/15 via-zinc-950 to-black border-2 border-[#fe9a00]/60 rounded-2xl p-4 sm:p-5 space-y-3 shadow-lg">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Wand2 className="w-4 h-4" /> Quick-Add / Assign Existing Saturday AM Series to a
                Country (Autofills Full Uncropped Hero Banner &amp; Info)
              </span>
              {quickSelectedSeriesSlug && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-6">
                <label className="block text-[9px] font-black uppercase tracking-wider text-zinc-300 mb-1">
                  1. Choose Existing Saturday AM Series
                </label>
                <select
                  value={quickSelectedSeriesSlug}
                  onChange={e => handleSelectExistingInAppSeries(e.target.value)}
                  className="w-full bg-black border border-[#fe9a00]/60 focus:border-[#fe9a00] rounded-xl px-3.5 py-2.5 text-xs font-bold text-white cursor-pointer outline-none"
                >
                  <option value="">-- Select an Existing Saturday AM Series to Autofill --</option>
                  {sortedInAppSeries.map((s: any) => {
                    const alreadyAssigned = items.find(it => it.linked_series_slug === s.slug);
                    return (
                      <option key={s.slug} value={s.slug}>
                        {s.title} — {s.creator_name || 'Saturday AM'}
                        {alreadyAssigned ? ` ✓ [Assigned: ${alreadyAssigned.country_name}]` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block text-[9px] font-black uppercase tracking-wider text-[#fe9a00] mb-1">
                  2. Assign to Country Hub
                </label>
                <select
                  value={form.country_name}
                  onChange={e => {
                    const matched = COUNTRY_OPTIONS.find(c => c.name === e.target.value);
                    setForm(prev => ({
                      ...prev,
                      country_name: e.target.value,
                      country_code: matched?.code || prev.country_code
                    }));
                    if (setIsDirty) setIsDirty(true);
                  }}
                  className="w-full bg-black border border-[#fe9a00]/60 focus:border-[#fe9a00] rounded-xl px-3.5 py-2.5 text-xs font-bold text-amber-300 cursor-pointer outline-none"
                >
                  {COUNTRY_OPTIONS.map(c => (
                    <option key={c.code} value={c.name} className="text-white bg-zinc-950">
                      {c.name} ({c.code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <button
                  type="button"
                  disabled={!form.title.trim() || saving}
                  onClick={e => handleSave(e as any)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#fe9a00] hover:bg-white disabled:opacity-40 text-black font-black uppercase tracking-widest text-[10px] cursor-pointer transition-colors shadow"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Now' : 'Assign & Save'}
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="bg-black border border-zinc-800 rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-8 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
                  {editingId
                    ? `Editing: ${form.title}`
                    : quickSelectedSeriesSlug
                    ? `Autofilled From Vault: ${form.title} (Review or Save)`
                    : '+ Add Custom International Manga Title'}
                </span>
                {(editingId || quickSelectedSeriesSlug) && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-[10px] font-black uppercase text-red-400 hover:text-white cursor-pointer"
                  >
                    Reset Form
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Manga Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Kiela and the Last Escort"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Original / Alt Title
                  </label>
                  <input
                    type="text"
                    value={form.alt_title}
                    onChange={e => setForm({ ...form, alt_title: e.target.value })}
                    placeholder="e.g. Kiela und das letzte Geleit"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Country of Origin *
                  </label>
                  <select
                    value={form.country_name}
                    onChange={e => {
                      const matched = COUNTRY_OPTIONS.find(c => c.name === e.target.value);
                      setForm({
                        ...form,
                        country_name: e.target.value,
                        country_code: matched?.code || form.country_code
                      });
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  >
                    {COUNTRY_OPTIONS.map(c => (
                      <option key={c.code} value={c.name}>
                        {c.name} ({c.code.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Creator Name(s) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.creator_name}
                    onChange={e => setForm({ ...form, creator_name: e.target.value })}
                    placeholder="e.g. Sozan Coskun"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-pink-300 mb-1">
                    Creator Instagram (@handle or URL)
                  </label>
                  <input
                    type="text"
                    value={form.creator_instagram}
                    onChange={e => setForm({ ...form, creator_instagram: e.target.value })}
                    placeholder="@sozan_coskun"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Hiatus">Hiatus</option>
                    <option value="One-Shot">One-Shot</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Volumes / Format
                  </label>
                  <input
                    type="text"
                    value={form.volumes_label}
                    onChange={e => setForm({ ...form, volumes_label: e.target.value })}
                    placeholder="e.g. 3 Volumes (Ongoing)"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Magazine / Publisher / Platform
                  </label>
                  <input
                    type="text"
                    value={form.publisher_platform}
                    onChange={e => setForm({ ...form, publisher_platform: e.target.value })}
                    placeholder="e.g. altraverse / Saturday AM"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-emerald-400 mb-1">
                    Legal Availability Note
                  </label>
                  <input
                    type="text"
                    value={form.legal_availability}
                    onChange={e => setForm({ ...form, legal_availability: e.target.value })}
                    placeholder="e.g. Official Print & Digital via altraverse"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-emerald-400 mb-1">
                    Official Legal Read / Buy URL
                  </label>
                  <input
                    type="url"
                    value={form.official_url}
                    onChange={e => setForm({ ...form, official_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Genres (Comma Separated)
                  </label>
                  <input
                    type="text"
                    value={form.genres_csv}
                    onChange={e => setForm({ ...form, genres_csv: e.target.value })}
                    placeholder="Supernatural, Action, Fantasy"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Linked In-App Saturday AM Series (Optional)
                  </label>
                  <select
                    value={form.linked_series_slug}
                    onChange={e => {
                      const nextSlug = e.target.value;
                      if (nextSlug) {
                        handleSelectExistingInAppSeries(nextSlug);
                      } else {
                        setQuickSelectedSeriesSlug('');
                        setForm({ ...form, linked_series_slug: '' });
                      }
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value="">-- External Title (Shows Creator Licensing CTA) --</option>
                    {sortedInAppSeries.map((s: any) => (
                      <option key={s.slug} value={s.slug}>
                        {s.title} ({s.slug})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                  Awards &amp; Accolades
                </label>
                <input
                  type="text"
                  value={form.awards}
                  onChange={e => setForm({ ...form, awards: e.target.value })}
                  placeholder="e.g. Winner of the 2026 Tancho Award (Category: Publisher)"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                  Synopsis
                </label>
                <textarea
                  rows={3}
                  value={form.synopsis}
                  onChange={e => setForm({ ...form, synopsis: e.target.value })}
                  placeholder="Full MAL-style plot synopsis..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-medium text-white resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Cultural Impact / Creator Bio Notes
                  </label>
                  <input
                    type="text"
                    value={form.background_notes}
                    onChange={e => setForm({ ...form, background_notes: e.target.value })}
                    placeholder="Editorial context, creator background..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Recommended Saturday AM Slugs (Comma Separated)
                  </label>
                  <input
                    type="text"
                    value={form.recommended_csv}
                    onChange={e => setForm({ ...form, recommended_csv: e.target.value })}
                    placeholder="apple-black, clock-striker"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                    {isUsingInAppHeroArt
                      ? 'Full Uncropped Hero Banner Art'
                      : 'Volume Cover / Spotlight Art'}
                  </span>
                  {isUsingInAppHeroArt && form.cover_url && (
                    <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Uncropped
                    </span>
                  )}
                </div>

                {/* Uncropped full-bleed preview container (object-contain shows 100% of hero art!) */}
                <div className="w-full min-h-[190px] max-h-[260px] mx-auto rounded-xl overflow-hidden border border-zinc-700 bg-black flex items-center justify-center p-1.5">
                  {form.cover_url ? (
                    <img
                      src={form.cover_url}
                      alt="Series Artwork"
                      className="max-w-full max-h-[245px] w-auto h-auto object-contain rounded-lg"
                    />
                  ) : (
                    <Globe className="w-8 h-8 text-zinc-700" />
                  )}
                </div>

                <Dropzone
                  label={
                    form.cover_url
                      ? '✓ Replace Artwork (Optional)'
                      : '+ Upload Cover / Hero Art'
                  }
                  height="p-3"
                  folderPath="global-manga-covers"
                  onUploadComplete={(url: string) => {
                    setForm(prev => ({ ...prev, cover_url: url, banner_url: url }));
                    if (setIsDirty) setIsDirty(true);
                  }}
                />

                <label className="flex items-center gap-2 pt-2 text-[10px] font-black uppercase text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={e => setForm({ ...form, is_featured: e.target.checked })}
                    className="accent-[#fe9a00]"
                  />
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Editorial Spotlight Pick</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>
                  {saving
                    ? 'Saving...'
                    : editingId
                    ? 'Update Global Manga Entry'
                    : 'Save to Global Manga List'}
                </span>
              </button>
            </div>
          </form>

          {/* EXISTING CURATED ENTRIES LIST WITH INLINE 1-CLICK COUNTRY REASSIGN DROPDOWN */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">
              Curated Global Manga Entries ({items.length}) — Change Any Entry&apos;s Country
              Inline Below
            </h3>
            {loading ? (
              <p className="text-xs text-zinc-500 py-8 text-center">Loading directory...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {items.map(item => (
                  <div
                    key={item.id}
                    className="bg-black border border-zinc-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-14 h-16 rounded-lg overflow-hidden bg-zinc-950 border border-zinc-700 shrink-0 flex items-center justify-center">
                        {item.cover_url ? (
                          <img
                            src={item.cover_url}
                            alt=""
                            className={`w-full h-full ${
                              item.linked_series_slug ? 'object-contain' : 'object-cover'
                            }`}
                          />
                        ) : (
                          <span className="text-[8px] font-black text-zinc-500 uppercase px-1 text-center">
                            No Art
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          {item.country_code && (
                            <img
                              src={`https://flagcdn.com/${item.country_code.toLowerCase()}.svg`}
                              alt=""
                              className="w-3.5 h-2.5 rounded-[1px]"
                            />
                          )}
                          <h4 className="text-xs font-black uppercase text-white truncate">
                            {item.title}
                          </h4>
                          {item.linked_series_slug && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[7.5px] font-black uppercase shrink-0">
                              IN-APP
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-bold text-[#fe9a00] truncate">
                          {item.creator_name} • Upvotes: {upvoteTotals[item.id] || 0}
                        </p>
                        {/* Inline 1-Click Country Reassign Dropdown */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8.5px] font-black uppercase text-zinc-500">
                            Country:
                          </span>
                          <select
                            value={item.country_name}
                            onChange={e => handleQuickReassignRowCountry(item, e.target.value)}
                            className="bg-zinc-900 border border-zinc-700 hover:border-[#fe9a00] rounded px-2 py-0.5 text-[9.5px] font-bold text-zinc-200 cursor-pointer outline-none"
                          >
                            {COUNTRY_OPTIONS.map(c => (
                              <option key={c.code} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={`/discover/${encodeURIComponent(item.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open Public SEO Page"
                        className="p-2 text-zinc-500 hover:text-white"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => loadForEdit(item)}
                        className="p-2 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                        title="Edit Entry"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (window.confirm(`Delete "${item.title}" from the Global Manga List?`)) {
                            await supabase.from('global_manga_list').delete().eq('id', item.id);
                            fetchAll();
                          }
                        }}
                        className="p-2 text-zinc-500 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};