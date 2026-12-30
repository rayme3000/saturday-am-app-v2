import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Globe,
  Search,
  ArrowBigUp,
  Award,
  ExternalLink,
  BookOpen,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  MapPin,
  Layers,
  MessageSquare,
  Handshake,
  Share2,
  Copy,
  X,
  Send
} from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { SeriesCommentsSection } from '../Components/SeriesCommentsSection';
import { PromoModal } from '../Components/PromoModal';

const InstagramSvgIcon: React.FC<{ className?: string }> = ({ className = 'w-3 h-3' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export interface GlobalMangaEntry {
  id: string;
  slug: string;
  title: string;
  alt_title?: string | null;
  country_name: string;
  country_code: string;
  creator_name: string;
  creator_instagram?: string | null;
  status: string;
  volumes_label?: string | null;
  genres: string[];
  publisher_platform?: string | null;
  legal_availability?: string | null;
  official_url?: string | null;
  linked_series_slug?: string | null;
  awards?: string | null;
  synopsis?: string | null;
  background_notes?: string | null;
  cover_url?: string | null;
  banner_url?: string | null;
  recommended_slugs?: string[];
  is_featured?: boolean;
  is_active?: boolean;
  created_at?: string;
}

const COUNTRY_PRESET_FILTERS = [
  { key: 'all', slug: '', label: 'All Countries', code: '' },
  { key: 'United States', slug: 'usa', label: 'USA', code: 'us' },
  { key: 'Germany', slug: 'germany', label: 'Germany', code: 'de' },
  { key: 'Italy', slug: 'italy', label: 'Italy', code: 'it' },
  { key: 'France', slug: 'france', label: 'France', code: 'fr' },
  { key: 'Brazil', slug: 'brazil', label: 'Brazil', code: 'br' },
  { key: 'Nigeria', slug: 'nigeria', label: 'Nigeria', code: 'ng' }
];

const normalizeCountryKey = (countryName?: string | null, countryCode?: string | null): string => {
  const rawName = String(countryName || '').trim();
  const lower = rawName.toLowerCase();
  const code = String(countryCode || '').trim().toLowerCase();
  if (lower === 'usa' || lower === 'u.s.a.' || lower === 'us' || lower === 'united states' || code === 'us') {
    return 'United States';
  }
  return rawName;
};

const formatDisplayCountryName = (countryName?: string | null, countryCode?: string | null): string => {
  if (normalizeCountryKey(countryName, countryCode) === 'United States') return 'USA';
  return String(countryName || '');
};

const formatInstagramUrl = (raw?: string | null): string | null => {
  if (!raw) return null;
  const clean = raw.trim();
  if (!clean) return null;
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  const handle = clean.replace(/^@/, '').replace(/\/+$/, '');
  return handle ? `https://www.instagram.com/${handle}/` : null;
};

const formatInstagramHandle = (raw?: string | null): string => {
  if (!raw) return '';
  const clean = raw.trim();
  if (clean.startsWith('http')) {
    const parts = clean.split('instagram.com/')[1]?.split(/[/?#]/)[0] || '';
    return parts ? `@${parts}` : 'Instagram';
  }
  return clean.startsWith('@') ? clean : `@${clean}`;
};

const parseInitialDiscoverRoute = (): { slug: string | null; countryKey: string } => {
  if (typeof window === 'undefined') return { slug: null, countryKey: 'all' };
  const p = window.location.pathname;
  const countryMatch = p.match(/^\/discover\/country\/([^/?#]+)/i);
  if (countryMatch) {
    const rawSlug = decodeURIComponent(countryMatch[1]).trim().toLowerCase();
    if (rawSlug === 'usa' || rawSlug === 'united-states' || rawSlug === 'us') {
      return { slug: null, countryKey: 'United States' };
    }
    const matchedPreset = COUNTRY_PRESET_FILTERS.find(c => c.slug === rawSlug);
    const fallbackName = rawSlug
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return { slug: null, countryKey: matchedPreset ? matchedPreset.key : fallbackName };
  }
  const slugMatch = p.match(/^\/discover\/([^/?#]+)/i);
  if (slugMatch) {
    const s = decodeURIComponent(slugMatch[1]).trim().toLowerCase();
    if (s && s !== 'country') return { slug: s, countryKey: 'all' };
  }
  return { slug: null, countryKey: 'all' };
};

export const GlobalMangaListView: React.FC<{
  userTier?: string;
  onNavigate?: (dest: any) => void;
  standaloneRoute?: boolean;
}> = ({ userTier = 'visitor', onNavigate, standaloneRoute = false }) => {
  const { seriesList = [] } = useSeriesData();

  const initialRoute = useMemo(() => parseInitialDiscoverRoute(), []);
  const [activeSlug, setActiveSlug] = useState<string | null>(initialRoute.slug);
  const [selectedCountry, setSelectedCountry] = useState<string>(initialRoute.countryKey);

  const [entries, setEntries] = useState<GlobalMangaEntry[]>([]);
  const [upvoteCounts, setUpvoteCounts] = useState<Record<string, number>>({});
  const [myUpvotedIds, setMyUpvotedIds] = useState<Set<string>>(new Set());
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyUpvoteId, setBusyUpvoteId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'upvotes' | 'featured' | 'title-asc' | 'country'>('upvotes');
  const [showVisitorSignupModal, setShowVisitorSignupModal] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  const [claimModalOpen, setClaimModalOpen] = useState<boolean>(false);
  const [claimSubmitting, setClaimSubmitting] = useState<boolean>(false);
  const [claimSubmittedOk, setClaimSubmittedOk] = useState<boolean>(false);
  const [claimForm, setClaimForm] = useState({
    contact_name: '',
    role_relationship: 'Creator / Mangaka',
    email: '',
    social_or_portfolio: '',
    inquiry_type: 'English & Global Mobile Licensing on Saturday AM',
    message: ''
  });

  useEffect(() => {
    const onPop = () => {
      const parsed = parseInitialDiscoverRoute();
      setActiveSlug(parsed.slug);
      setSelectedCountry(parsed.countryKey);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const syncDiscoverUrl = useCallback((nextSlug: string | null, nextCountry: string) => {
    if (typeof window === 'undefined') return;
    let targetPath = '/discover';
    if (nextSlug) {
      targetPath = `/discover/${encodeURIComponent(nextSlug)}`;
    } else if (nextCountry && nextCountry !== 'all') {
      const preset = COUNTRY_PRESET_FILTERS.find(c => c.key === nextCountry);
      const cSlug =
        preset?.slug ||
        nextCountry
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      targetPath = `/discover/country/${encodeURIComponent(cSlug)}`;
    }
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view: 'discover', discoverPath: targetPath }, '', targetPath);
    }
  }, []);

  const fetchDirectoryData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: listRows }, { data: upvoteRows }, { data: authData }] = await Promise.all([
        supabase
          .from('global_manga_list')
          .select('*')
          .eq('is_active', true)
          .order('is_featured', { ascending: false })
          .order('title', { ascending: true }),
        supabase.from('global_manga_upvotes').select('manga_id, user_id'),
        supabase.auth.getUser()
      ]);

      const uid = authData?.user?.id || null;
      setCurrentUserId(uid);

      const safeList: GlobalMangaEntry[] = Array.isArray(listRows) ? listRows : [];
      setEntries(safeList);

      const counts: Record<string, number> = {};
      const mine = new Set<string>();
      (upvoteRows || []).forEach((r: any) => {
        const mid = String(r.manga_id);
        counts[mid] = (counts[mid] || 0) + 1;
        if (uid && String(r.user_id) === String(uid)) {
          mine.add(mid);
        }
      });
      setUpvoteCounts(counts);
      setMyUpvotedIds(mine);

      if (safeList.length > 0) {
        const globalSlugs = safeList.map(e => `global:${e.slug}`);
        const { data: cRows } = await supabase
          .from('comments')
          .select('series_slug')
          .in('series_slug', globalSlugs)
          .eq('status', 'approved');

        const cMap: Record<string, number> = {};
        (cRows || []).forEach((c: any) => {
          const s = String(c.series_slug || '');
          cMap[s] = (cMap[s] || 0) + 1;
        });
        setCommentCounts(cMap);
      }
    } catch (err) {
      console.error('Error loading Global Diverse Manga List:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDirectoryData();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      fetchDirectoryData();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [fetchDirectoryData]);

  const selectedEntry = useMemo(() => {
    if (!activeSlug) return null;
    return entries.find(e => e.slug.toLowerCase() === activeSlug.toLowerCase()) || null;
  }, [entries, activeSlug]);

  useEffect(() => {
    const setMeta = (sel: string, val: string) => {
      const el = document.querySelector(sel);
      if (el) el.setAttribute('content', val);
    };
    const setCanonical = (href: string) => {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = href;
    };
    const setJsonLd = (obj: Record<string, any> | null) => {
      let el = document.getElementById('discover-seo-jsonld') as HTMLScriptElement | null;
      if (!obj) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement('script');
        el.id = 'discover-seo-jsonld';
        el.type = 'application/ld+json';
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify(obj);
    };

    if (selectedEntry) {
      const canonical = `https://www.mangahype.com/discover/${encodeURIComponent(
        selectedEntry.slug
      )}`;
      const displayCountry = formatDisplayCountryName(
        selectedEntry.country_name,
        selectedEntry.country_code
      );
      const fullTitle = `${selectedEntry.title} Manga by ${selectedEntry.creator_name} (${displayCountry}) | Saturday AM Global Manga List`;
      const desc =
        selectedEntry.synopsis ||
        `Discover ${selectedEntry.title} by ${selectedEntry.creator_name} (${displayCountry}) on the Saturday AM Global Diverse Manga List.`;
      const igUrl = formatInstagramUrl(selectedEntry.creator_instagram);

      document.title = fullTitle;
      setMeta('meta[name="description"]', desc.slice(0, 175));
      setMeta('meta[property="og:title"]', fullTitle);
      setMeta('meta[property="og:description"]', desc.slice(0, 200));
      setMeta('meta[property="og:url"]', canonical);
      if (selectedEntry.cover_url) {
        setMeta('meta[property="og:image"]', selectedEntry.cover_url);
      }
      setCanonical(canonical);

      setJsonLd({
        '@context': 'https://schema.org',
        '@type': 'ComicSeries',
        name: selectedEntry.title,
        ...(selectedEntry.alt_title ? { alternateName: selectedEntry.alt_title } : {}),
        url: canonical,
        ...(selectedEntry.cover_url ? { image: selectedEntry.cover_url } : {}),
        countryOfOrigin: { '@type': 'Country', name: selectedEntry.country_name },
        genre: selectedEntry.genres || ['Manga'],
        description: desc,
        ...(selectedEntry.awards ? { award: selectedEntry.awards } : {}),
        author: {
          '@type': 'Person',
          name: selectedEntry.creator_name,
          ...(igUrl ? { sameAs: [igUrl] } : {})
        }
      });
    } else if (standaloneRoute) {
      const isCountry = selectedCountry && selectedCountry !== 'all';
      const preset = COUNTRY_PRESET_FILTERS.find(c => c.key === selectedCountry);
      const cSlug = isCountry
        ? preset?.slug || selectedCountry.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : '';
      const displaySelectedCountry =
        selectedCountry === 'United States' ? 'USA' : selectedCountry;
      const canonical = isCountry
        ? `https://www.mangahype.com/discover/country/${encodeURIComponent(cSlug)}`
        : 'https://www.mangahype.com/discover';
      const hubTitle = isCountry
        ? `Best Manga Made in ${displaySelectedCountry} — Creators & Series | Saturday AM`
        : 'Global Diverse Manga List — Best International & Indie Manga | Saturday AM';
      const hubDesc = isCountry
        ? `Explore and upvote acclaimed manga creators and series from ${displaySelectedCountry} on the Saturday AM Global Diverse Manga List.`
        : 'Discover and upvote award-winning manga from USA, Germany, Italy, France, Brazil, Nigeria, and around the world on the Saturday AM Global Diverse Manga List.';

      document.title = hubTitle;
      setMeta('meta[name="description"]', hubDesc);
      setMeta('meta[property="og:title"]', hubTitle);
      setMeta('meta[property="og:description"]', hubDesc);
      setMeta('meta[property="og:url"]', canonical);
      setCanonical(canonical);
      setJsonLd(null);
    }

    return () => {
      const el = document.getElementById('discover-seo-jsonld');
      if (el) el.remove();
    };
  }, [selectedEntry, selectedCountry, standaloneRoute]);

  const handleToggleUpvote = async (e: React.MouseEvent, entry: GlobalMangaEntry) => {
    e.preventDefault();
    e.stopPropagation();

    if (!currentUserId) {
      setShowVisitorSignupModal(true);
      return;
    }
    if (busyUpvoteId === entry.id) return;

    setBusyUpvoteId(entry.id);
    const alreadyUpvoted = myUpvotedIds.has(entry.id);

    setMyUpvotedIds(prev => {
      const next = new Set(prev);
      if (alreadyUpvoted) next.delete(entry.id);
      else next.add(entry.id);
      return next;
    });
    setUpvoteCounts(prev => ({
      ...prev,
      [entry.id]: Math.max(0, (prev[entry.id] || 0) + (alreadyUpvoted ? -1 : 1))
    }));

    try {
      if (!alreadyUpvoted) {
        const { error } = await supabase
          .from('global_manga_upvotes')
          .insert([{ user_id: currentUserId, manga_id: entry.id }]);

        if (!error) {
          trackTelemetry('global_manga_upvote', {
            slug: entry.slug,
            country: entry.country_name
          });
          const { data: prof } = await supabase
            .from('profiles')
            .select('fandom_score')
            .eq('id', currentUserId)
            .maybeSingle();
          if (prof) {
            await supabase
              .from('profiles')
              .update({ fandom_score: (Number(prof.fandom_score) || 0) + 1 })
              .eq('id', currentUserId);
            window.dispatchEvent(new Event('profileUpdated'));
          }
        }
      } else {
        const { error } = await supabase
          .from('global_manga_upvotes')
          .delete()
          .match({ user_id: currentUserId, manga_id: entry.id });

        if (!error) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('fandom_score')
            .eq('id', currentUserId)
            .maybeSingle();
          if (prof) {
            await supabase
              .from('profiles')
              .update({ fandom_score: Math.max(0, (Number(prof.fandom_score) || 0) - 1) })
              .eq('id', currentUserId);
            window.dispatchEvent(new Event('profileUpdated'));
          }
        }
      }
    } catch (err) {
      console.error('Upvote error:', err);
    } finally {
      setBusyUpvoteId(null);
    }
  };

  const handleSubmitCreatorClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !claimForm.contact_name.trim() || !claimForm.email.trim()) return;
    setClaimSubmitting(true);
    try {
      const { error } = await supabase.from('global_manga_creator_inquiries').insert([
        {
          manga_id: selectedEntry.id,
          manga_slug: selectedEntry.slug,
          manga_title: selectedEntry.title,
          contact_name: claimForm.contact_name.trim(),
          role_relationship: claimForm.role_relationship,
          email: claimForm.email.trim(),
          social_or_portfolio: claimForm.social_or_portfolio.trim() || null,
          inquiry_type: claimForm.inquiry_type,
          message: claimForm.message.trim() || null
        }
      ]);
      if (error) throw error;
      trackTelemetry('global_manga_creator_inquiry', {
        slug: selectedEntry.slug,
        country: selectedEntry.country_name
      });
      setClaimSubmittedOk(true);
    } catch (err: any) {
      alert('Could not send inquiry: ' + err.message);
    } finally {
      setClaimSubmitting(false);
    }
  };

  const countryCounts = useMemo(() => {
    const map: Record<string, number> = { all: entries.length };
    entries.forEach(item => {
      const key = normalizeCountryKey(item.country_name, item.country_code);
      if (key) {
        map[key] = (map[key] || 0) + 1;
      }
    });
    return map;
  }, [entries]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = entries.filter(item => {
      if (selectedCountry !== 'all') {
        const itemCountryKey = normalizeCountryKey(item.country_name, item.country_code);
        if (itemCountryKey.toLowerCase() !== selectedCountry.toLowerCase()) {
          return false;
        }
      }

      if (!q) return true;
      const displayCountry = formatDisplayCountryName(item.country_name, item.country_code);
      return (
        item.title.toLowerCase().includes(q) ||
        (item.alt_title || '').toLowerCase().includes(q) ||
        item.creator_name.toLowerCase().includes(q) ||
        item.country_name.toLowerCase().includes(q) ||
        displayCountry.toLowerCase().includes(q) ||
        (item.publisher_platform || '').toLowerCase().includes(q) ||
        (item.genres || []).some(g => g.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      const upA = upvoteCounts[a.id] || 0;
      const upB = upvoteCounts[b.id] || 0;
      if (sortBy === 'upvotes') {
        if (upB !== upA) return upB - upA;
        if (Boolean(b.is_featured) !== Boolean(a.is_featured)) {
          return b.is_featured ? 1 : -1;
        }
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'featured') {
        if (Boolean(b.is_featured) !== Boolean(a.is_featured)) {
          return b.is_featured ? 1 : -1;
        }
        if (upB !== upA) return upB - upA;
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'country') {
        const cCmp = a.country_name.localeCompare(b.country_name);
        return cCmp !== 0 ? cCmp : a.title.localeCompare(b.title);
      }
      return a.title.localeCompare(b.title);
    });
  }, [entries, selectedCountry, searchQuery, sortBy, upvoteCounts]);

  const renderCoverVisual = (item: GlobalMangaEntry, large = false) => {
    const linkedInApp = item.linked_series_slug
      ? seriesList.find((s: any) => s.slug === item.linked_series_slug)
      : null;
    const resolvedCover = item.cover_url || linkedInApp?.cover_url || '';

    if (resolvedCover) {
      const isUncroppedHeroBanner = Boolean(item.linked_series_slug);
      return (
        <img
          src={resolvedCover}
          alt={`${item.title} Manga by ${item.creator_name} (${formatDisplayCountryName(
            item.country_name,
            item.country_code
          )})`}
          loading="lazy"
          className={`w-full h-full ${
            isUncroppedHeroBanner ? 'object-contain bg-black' : 'object-cover'
          } group-hover:scale-105 transition-transform duration-500`}
        />
      );
    }

    return (
      <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-4 flex flex-col justify-between relative overflow-hidden select-none">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#fe9a00 1.2px, transparent 1.2px)',
            backgroundSize: '12px 12px'
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-1">
          <span className="px-2 py-0.5 rounded bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[8px] font-black uppercase tracking-widest truncate">
            {item.publisher_platform || formatDisplayCountryName(item.country_name, item.country_code)}
          </span>
          {item.country_code && (
            <img
              src={`https://flagcdn.com/${item.country_code.toLowerCase()}.svg`}
              alt={formatDisplayCountryName(item.country_name, item.country_code)}
              className="w-4 h-3 rounded-[2px] object-cover shadow"
            />
          )}
        </div>

        <div className="relative z-10 my-auto py-2">
          <h4
            className={`${
              large ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
            } font-black italic uppercase tracking-tight text-white leading-tight drop-shadow`}
          >
            {item.title}
          </h4>
          {item.alt_title && (
            <p className="text-[9px] font-bold text-zinc-400 italic mt-1 line-clamp-1">
              {item.alt_title}
            </p>
          )}
        </div>

        <div className="relative z-10 border-t border-white/10 pt-2">
          <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 block truncate">
            {item.creator_name}
          </span>
        </div>
      </div>
    );
  };

  if (selectedEntry) {
    const upCount = upvoteCounts[selectedEntry.id] || 0;
    const isUpvoted = myUpvotedIds.has(selectedEntry.id);
    const igUrl = formatInstagramUrl(selectedEntry.creator_instagram);
    const igHandle = formatInstagramHandle(selectedEntry.creator_instagram);
    const linkedInAppSeries = selectedEntry.linked_series_slug
      ? seriesList.find((s: any) => s.slug === selectedEntry.linked_series_slug)
      : null;

    const entryCountryKey = normalizeCountryKey(
      selectedEntry.country_name,
      selectedEntry.country_code
    );
    const entryDisplayCountry = formatDisplayCountryName(
      selectedEntry.country_name,
      selectedEntry.country_code
    );
    const entryCountryPreset = COUNTRY_PRESET_FILTERS.find(c => c.key === entryCountryKey);
    const entryCountrySlug =
      entryCountryPreset?.slug || entryCountryKey.toLowerCase().replace(/\s+/g, '-');

    const canonicalShareUrl = `https://www.mangahype.com/discover/${encodeURIComponent(
      selectedEntry.slug
    )}`;
    const socialCaption = `Just upvoted "${selectedEntry.title}" by ${selectedEntry.creator_name}${
      igHandle ? ` (${igHandle})` : ''
    } on the Saturday AM Global Diverse Manga List! Hope to see it on the app soon 🔥`;
    const bskyShareHref = `https://bsky.app/intent/compose?text=${encodeURIComponent(
      `${socialCaption.slice(0, 210)}\n\n${canonicalShareUrl}`
    )}`;
    const threadsShareHref = `https://www.threads.net/intent/post?text=${encodeURIComponent(
      `${socialCaption}\n\n${canonicalShareUrl}`
    )}`;

    const recommendedSeriesObjs = (selectedEntry.recommended_slugs || [])
      .map(slug => seriesList.find((s: any) => s.slug === slug && !s.is_hidden))
      .filter(Boolean);

    const fallbackRecs =
      recommendedSeriesObjs.length > 0
        ? recommendedSeriesObjs
        : seriesList.filter((s: any) => !s.is_hidden).slice(0, 4);

    const rankPosition =
      [...entries]
        .sort((a, b) => (upvoteCounts[b.id] || 0) - (upvoteCounts[a.id] || 0))
        .findIndex(x => x.id === selectedEntry.id) + 1;

    return (
      <div
        className={`max-w-5xl mx-auto pb-24 animate-fade-in ${
          standaloneRoute ? 'px-4 pt-6' : 'pt-2'
        }`}
      >
        {showVisitorSignupModal && (
          <PromoModal
            userTier="visitor"
            forceMode="visitor"
            customTitle="Upvote Global Diverse Manga!"
            customMessage="Create a free Saturday AM account to upvote international manga titles you want us to bring to the app and join the community discussion!"
            onClose={() => setShowVisitorSignupModal(false)}
            onAction={() => {
              setShowVisitorSignupModal(false);
              onNavigate?.({ action: 'signup' });
            }}
          />
        )}

        {claimModalOpen && (
          <div
            onClick={() => setClaimModalOpen(false)}
            className="fixed inset-0 z-[9000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-[0_0_55px_rgba(254,154,0,0.3)] relative text-left space-y-4"
            >
              <button
                type="button"
                onClick={() => setClaimModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {claimSubmittedOk ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h3 className="text-xl font-black italic uppercase text-white">
                    Message Sent to Saturday AM Editorial!
                  </h3>
                  <p className="text-xs text-zinc-300 font-bold leading-relaxed max-w-sm mx-auto">
                    Thank you for reaching out regarding{' '}
                    <span className="text-[#fe9a00]">{selectedEntry.title}</span>! Our publishing
                    &amp; licensing team reviews creator inquiries directly and will be in touch
                    shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setClaimModalOpen(false);
                      setClaimSubmittedOk(false);
                    }}
                    className="mt-2 px-6 py-3 rounded-xl bg-[#fe9a00] text-black font-black uppercase tracking-widest text-xs cursor-pointer"
                  >
                    Back to Spotlight Page
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                      <Handshake className="w-3 h-3" /> Saturday AM Creator &amp; Licensing Desk
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black italic uppercase text-white mt-1.5 leading-tight">
                      Connect About {selectedEntry.title}
                    </h3>
                    <p className="text-xs text-zinc-400 font-bold mt-1 leading-relaxed">
                      Are you <span className="text-white">{selectedEntry.creator_name}</span> or
                      represent this series? Claim your verified Creator Spotlight badge, update
                      your series info, or talk to us about English &amp; global mobile distribution
                      on Saturday AM!
                    </p>
                  </div>

                  <form onSubmit={handleSubmitCreatorClaim} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                          Your Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={claimForm.contact_name}
                          onChange={e =>
                            setClaimForm({ ...claimForm, contact_name: e.target.value })
                          }
                          placeholder={selectedEntry.creator_name}
                          className="w-full bg-black border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                          Role *
                        </label>
                        <select
                          value={claimForm.role_relationship}
                          onChange={e =>
                            setClaimForm({ ...claimForm, role_relationship: e.target.value })
                          }
                          className="w-full bg-black border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none"
                        >
                          <option value="Creator / Mangaka">Creator / Mangaka</option>
                          <option value="Co-Creator / Writer / Artist">
                            Co-Creator / Writer / Artist
                          </option>
                          <option value="Publisher / Rights Agent">Publisher / Rights Agent</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                          Direct Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={claimForm.email}
                          onChange={e => setClaimForm({ ...claimForm, email: e.target.value })}
                          placeholder="creator@studio.com"
                          className="w-full bg-black border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                          Instagram / Portfolio Link
                        </label>
                        <input
                          type="text"
                          value={claimForm.social_or_portfolio}
                          onChange={e =>
                            setClaimForm({ ...claimForm, social_or_portfolio: e.target.value })
                          }
                          placeholder={selectedEntry.creator_instagram || '@yourhandle'}
                          className="w-full bg-black border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                        What Would You Like to Discuss?
                      </label>
                      <select
                        value={claimForm.inquiry_type}
                        onChange={e =>
                          setClaimForm({ ...claimForm, inquiry_type: e.target.value })
                        }
                        className="w-full bg-black border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none"
                      >
                        <option value="English & Global Mobile Licensing on Saturday AM">
                          Bring My Manga to Saturday AM (English / Global Mobile Licensing)
                        </option>
                        <option value="Claim Verified Creator Badge & Update Listing">
                          Claim Verified Creator Badge &amp; Update Official Art / Info
                        </option>
                        <option value="Pitch a New Original One-Shot or Series">
                          Pitch a New Original Series / One-Shot to Saturday AM
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                        Note to Editorial Team (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={claimForm.message}
                        onChange={e => setClaimForm({ ...claimForm, message: e.target.value })}
                        placeholder="Tell us about your available rights, translation status, or official links..."
                        className="w-full bg-black border border-zinc-800 focus:border-[#fe9a00] rounded-xl px-3 py-2.5 text-xs font-medium text-white resize-none outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={claimSubmitting}
                      className="w-full py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(254,154,0,0.4)]"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {claimSubmitting ? 'Sending...' : 'Connect With Saturday AM Editorial'}
                      </span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pr-14 sm:pr-0">
          <a
            href="/discover"
            onClick={e => {
              e.preventDefault();
              setActiveSlug(null);
              syncDiscoverUrl(null, selectedCountry);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-800 text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer no-underline"
          >
            <ArrowLeft className="w-4 h-4" /> All Global Diverse Manga
          </a>

          <a
            href={`/discover/country/${encodeURIComponent(entryCountrySlug)}`}
            onClick={e => {
              e.preventDefault();
              setActiveSlug(null);
              setSelectedCountry(entryCountryKey);
              syncDiscoverUrl(null, entryCountryKey);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/80 border border-zinc-800 hover:border-[#fe9a00] text-[10px] font-black uppercase tracking-widest text-amber-300 no-underline"
          >
            {selectedEntry.country_code && (
              <img
                src={`https://flagcdn.com/${selectedEntry.country_code.toLowerCase()}.svg`}
                alt=""
                className="w-4 h-3 rounded-[2px]"
              />
            )}
            <span>More Manga Made in {entryDisplayCountry}</span>
          </a>
        </div>

        <article className="relative rounded-3xl overflow-hidden bg-zinc-950/95 border border-zinc-800 shadow-[0_24px_70px_rgba(0,0,0,0.9)] mb-8">
          {(selectedEntry.banner_url || selectedEntry.cover_url || linkedInAppSeries?.cover_url) && (
            <div className="absolute inset-x-0 top-0 h-56 overflow-hidden pointer-events-none opacity-25">
              <img
                src={
                  selectedEntry.banner_url ||
                  selectedEntry.cover_url ||
                  linkedInAppSeries?.cover_url
                }
                alt=""
                className="w-full h-full object-cover blur-xl scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-zinc-950/75 to-zinc-950" />
            </div>
          )}

          <div className="relative z-10 p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
            <div className="md:col-span-4 flex flex-col items-center md:items-stretch gap-4">
              <div className="w-52 sm:w-60 md:w-full aspect-[2/3] rounded-2xl overflow-hidden border-2 border-white/85 shadow-[6px_6px_0px_0px_#fe9a00] bg-zinc-900">
                {renderCoverVisual(selectedEntry, true)}
              </div>

              <button
                type="button"
                onClick={e => handleToggleUpvote(e, selectedEntry)}
                className={`w-full py-3.5 px-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2.5 border-2 transition-all cursor-pointer ${
                  isUpvoted
                    ? 'bg-[#fe9a00] border-white text-black shadow-[0_0_24px_rgba(254,154,0,0.55)]'
                    : 'bg-zinc-900 hover:bg-zinc-800 border-[#fe9a00]/70 text-[#fe9a00] hover:text-white'
                }`}
              >
                <ArrowBigUp className={`w-5 h-5 ${isUpvoted ? 'fill-black' : 'fill-[#fe9a00]/20'}`} />
                <span>{isUpvoted ? 'Upvoted!' : 'Upvote This Manga'}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    isUpvoted ? 'bg-black/20 text-black' : 'bg-black text-white'
                  }`}
                >
                  {upCount.toLocaleString()}
                </span>
              </button>

              <div className="w-full bg-black/80 border border-zinc-800 rounded-2xl p-3 space-y-2 text-left">
                <span className="text-[8.5px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Share2 className="w-3 h-3 text-[#fe9a00]" /> Spread the Word &amp; Tag the Creator
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  <a
                    href={bskyShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-2 rounded-xl bg-[#0560FF] hover:opacity-85 text-white text-[9px] font-black uppercase tracking-wider text-center no-underline"
                  >
                    Bluesky
                  </a>
                  <a
                    href={threadsShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-2 rounded-xl bg-zinc-900 hover:bg-white text-white hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-wider text-center no-underline transition-colors"
                  >
                    Threads
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(canonicalShareUrl);
                      setCopiedShareLink(true);
                      setTimeout(() => setCopiedShareLink(false), 2000);
                    }}
                    className="py-2 px-2 rounded-xl bg-black hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/60 text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Copy className="w-2.5 h-2.5" />
                    <span>{copiedShareLink ? 'Copied' : 'Link'}</span>
                  </button>
                </div>
              </div>

              {linkedInAppSeries ? (
                <a
                  href={`/series/${encodeURIComponent(linkedInAppSeries.slug)}`}
                  onClick={e => {
                    e.preventDefault();
                    onNavigate?.(linkedInAppSeries);
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-[11px] flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors no-underline"
                >
                  <BookOpen className="w-4 h-4" /> Read Now on Saturday AM
                </a>
              ) : selectedEntry.official_url ? (
                <a
                  href={selectedEntry.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-black hover:bg-zinc-900 border border-zinc-700 hover:border-white text-zinc-200 font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 no-underline transition-colors text-center"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#fe9a00] shrink-0" />
                  <span>Read / Buy Officially ({selectedEntry.publisher_platform || 'Legal'})</span>
                </a>
              ) : null}

              <div className="w-full bg-black/75 border border-zinc-800/90 rounded-2xl p-4 space-y-2.5 text-left">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block border-b border-zinc-800 pb-1.5">
                  Series Information
                </span>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500 font-bold">Country:</span>
                  <span className="font-black text-white inline-flex items-center gap-1.5">
                    {selectedEntry.country_code && (
                      <img
                        src={`https://flagcdn.com/${selectedEntry.country_code.toLowerCase()}.svg`}
                        alt=""
                        className="w-4 h-3 rounded-[2px] object-cover"
                      />
                    )}
                    {entryDisplayCountry}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500 font-bold">Status:</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                      selectedEntry.status.toLowerCase().includes('ongoing')
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    }`}
                  >
                    {selectedEntry.status}
                  </span>
                </div>

                {selectedEntry.volumes_label && (
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-zinc-500 font-bold shrink-0">Volumes:</span>
                    <span className="font-bold text-zinc-200 text-right">
                      {selectedEntry.volumes_label}
                    </span>
                  </div>
                )}

                {selectedEntry.publisher_platform && (
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-zinc-500 font-bold shrink-0">Platform:</span>
                    <span className="font-black text-amber-300 text-right">
                      {selectedEntry.publisher_platform}
                    </span>
                  </div>
                )}

                {selectedEntry.legal_availability && (
                  <div className="pt-1.5 border-t border-zinc-800/80">
                    <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500 block mb-0.5">
                      Legal Availability
                    </span>
                    <span className="text-[11px] font-bold text-emerald-300 flex items-start gap-1.5 leading-snug">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{selectedEntry.legal_availability}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-8 flex flex-col gap-5 text-left">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/50 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                    <Globe className="w-3 h-3" /> Saturday AM Global Manga Spotlight
                  </span>
                  <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-white text-[9px] font-mono font-black uppercase">
                    Demand Rank #{rankPosition}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black italic uppercase tracking-tight text-white leading-tight">
                  {selectedEntry.title}
                </h1>
                {selectedEntry.alt_title && (
                  <p className="text-xs sm:text-sm font-bold text-zinc-400 italic mt-1">
                    Original / Alt Title: {selectedEntry.alt_title}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="text-xs sm:text-sm font-bold text-zinc-300">
                    Creator:{' '}
                    <strong className="text-[#fe9a00] font-black uppercase">
                      {selectedEntry.creator_name}
                    </strong>
                  </span>

                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-pink-600/20 via-purple-600/20 to-amber-500/20 hover:from-[#fe9a00] hover:to-[#fe9a00] border border-pink-500/40 hover:border-white text-pink-200 hover:text-black text-[10px] font-black tracking-wider no-underline transition-all"
                    >
                      <InstagramSvgIcon className="w-3 h-3" />
                      <span>{igHandle}</span>
                    </a>
                  )}
                </div>

                {Array.isArray(selectedEntry.genres) && selectedEntry.genres.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {selectedEntry.genres.map(g => (
                      <span
                        key={g}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 text-[9px] font-black uppercase tracking-widest"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {selectedEntry.awards && (
                <div className="rounded-2xl bg-gradient-to-r from-amber-950/40 via-zinc-900/90 to-black border border-[#fe9a00]/60 p-4 flex items-start gap-3 shadow-lg">
                  <div className="w-9 h-9 rounded-xl bg-[#fe9a00]/20 border border-[#fe9a00]/50 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5 text-[#fe9a00]" />
                  </div>
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                      Awards &amp; Accolades
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-amber-100 leading-snug mt-0.5">
                      {selectedEntry.awards}
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-black/60 border border-zinc-800/90 rounded-2xl p-4 sm:p-5 space-y-2">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                  Synopsis
                </h2>
                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed font-medium whitespace-pre-line">
                  {selectedEntry.synopsis ||
                    'Curated international manga spotlight selected by the Saturday AM editorial team.'}
                </p>
              </div>

              {selectedEntry.background_notes && (
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-1.5">
                  <h2 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    Background &amp; Cultural Impact
                  </h2>
                  <p className="text-xs text-zinc-300 leading-relaxed font-medium">
                    {selectedEntry.background_notes}
                  </p>
                </div>
              )}

              {!linkedInAppSeries && (
                <div className="rounded-2xl bg-gradient-to-r from-[#fe9a00]/15 via-zinc-900 to-black border-2 border-[#fe9a00]/65 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_0_30px_rgba(254,154,0,0.12)]">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                      <Handshake className="w-3.5 h-3.5" /> Creator &amp; Publisher Spotlight
                    </span>
                    <h3 className="text-sm sm:text-base font-black italic uppercase text-white">
                      Are you {selectedEntry.creator_name} (or represent this series)?
                    </h3>
                    <p className="text-[11px] text-zinc-300 font-bold leading-snug">
                      Saturday AM is spotlighting acclaimed diverse manga worldwide. Claim your
                      verified creator badge or talk to our editorial team about bringing{' '}
                      <span className="text-[#fe9a00]">{selectedEntry.title}</span> to English &amp;
                      global mobile readers!
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setClaimSubmittedOk(false);
                      setClaimModalOpen(true);
                    }}
                    className="px-4 py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors"
                  >
                    Claim &amp; Talk Licensing
                  </button>
                </div>
              )}

              {fallbackRecs.length > 0 && (
                <div className="pt-2 space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> If You Like {selectedEntry.title}, Read on
                    Saturday AM
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {fallbackRecs.slice(0, 4).map((rec: any) => (
                      <a
                        key={rec.slug}
                        href={`/series/${encodeURIComponent(rec.slug)}`}
                        onClick={e => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
                          e.preventDefault();
                          onNavigate?.(rec);
                        }}
                        className="group cursor-pointer bg-black/80 border border-zinc-800 hover:border-[#fe9a00] rounded-xl p-2 transition-all hover:-translate-y-0.5 block no-underline"
                      >
                        <div className="aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 mb-2">
                          <img
                            src={rec.cover_url || rec.character_url}
                            alt={rec.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <span className="block text-[10px] font-black uppercase text-white group-hover:text-[#fe9a00] truncate">
                          {rec.title}
                        </span>
                        <span className="block text-[8.5px] font-bold text-zinc-500 truncate">
                          {rec.creator_name || 'Saturday AM'}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </article>

        <SeriesCommentsSection
          seriesSlug={`global:${selectedEntry.slug}`}
          currentUser={currentUserId ? { id: currentUserId, tier: userTier } : null}
          onNavigate={onNavigate}
          onRequireAuth={() => setShowVisitorSignupModal(true)}
        />
      </div>
    );
  }

  const displaySelectedCountryHeader =
    selectedCountry === 'United States' ? 'USA' : selectedCountry;

  return (
    <div
      className={`space-y-5 animate-fade-in ${
        standaloneRoute ? 'max-w-7xl mx-auto px-4 pt-6 pb-24' : ''
      }`}
    >
      {showVisitorSignupModal && (
        <PromoModal
          userTier="visitor"
          forceMode="visitor"
          customTitle="Upvote Global Diverse Manga!"
          customMessage="Create a free Saturday AM account to upvote international manga titles you want us to bring to the app and join the community discussion!"
          onClose={() => setShowVisitorSignupModal(false)}
          onAction={() => {
            setShowVisitorSignupModal(false);
            onNavigate?.({ action: 'signup' });
          }}
        />
      )}

      <div className="rounded-3xl bg-gradient-to-r from-zinc-950 via-amber-950/25 to-zinc-950 border border-[#fe9a00]/50 p-5 sm:p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 pr-14 sm:pr-6">
        <div className="space-y-1.5 max-w-2xl text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
            <Globe className="w-3.5 h-3.5" /> Saturday AM Global Diverse Manga List
          </div>
          <h1 className="text-xl sm:text-3xl font-black italic uppercase tracking-tight text-white">
            {selectedCountry !== 'all'
              ? `Best Manga Made in ${displaySelectedCountryHeader}`
              : 'Discover & Upvote Acclaimed Manga Worldwide'}
          </h1>
          <p className="text-xs text-zinc-300 font-bold leading-relaxed">
            Explore our curated encyclopedia of award-winning international manga—starting with{' '}
            <span className="text-[#fe9a00]">Manga Made in Germany</span> and flagship Saturday AM
            originals. Drop a free <span className="text-[#fe9a00]">Upvote</span> (never spends your
            Hypes!) to tell our editorial team which titles to bring to Saturday AM next!
          </p>
        </div>

        <div className="flex items-center gap-3 bg-black/75 border border-zinc-800 rounded-2xl px-4 py-3 shrink-0 self-start md:self-center">
          <Layers className="w-5 h-5 text-[#fe9a00]" />
          <div className="text-left">
            <span className="block text-lg font-black italic text-white leading-none">
              {entries.length}
            </span>
            <span className="block text-[8.5px] font-black uppercase tracking-widest text-zinc-400 mt-0.5">
              Curated Titles
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {COUNTRY_PRESET_FILTERS.map(cf => {
          const isSelected = selectedCountry === cf.key;
          const count = countryCounts[cf.key] || 0;
          const href = cf.slug ? `/discover/country/${cf.slug}` : '/discover';
          return (
            <a
              key={cf.key}
              href={href}
              onClick={e => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
                e.preventDefault();
                setSelectedCountry(cf.key);
                syncDiscoverUrl(null, cf.key);
              }}
              className={`shrink-0 px-3.5 py-2 rounded-full border text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer no-underline ${
                isSelected
                  ? 'bg-[#fe9a00] border-[#fe9a00] text-black shadow-[0_0_16px_rgba(254,154,0,0.4)]'
                  : count > 0
                  ? 'bg-zinc-900/90 border-zinc-700 text-white hover:border-[#fe9a00]/60'
                  : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {cf.code ? (
                <img
                  src={`https://flagcdn.com/${cf.code}.svg`}
                  alt=""
                  className="w-4 h-3 rounded-[2px] object-cover"
                />
              ) : (
                <MapPin className="w-3.5 h-3.5" />
              )}
              <span>{cf.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[8px] ${
                  count === 0 && cf.key !== 'all'
                    ? 'font-black uppercase tracking-wider italic'
                    : 'font-mono font-black'
                } ${
                  isSelected
                    ? 'bg-black/20 text-black'
                    : count === 0 && cf.key !== 'all'
                    ? 'bg-amber-500/10 border border-amber-500/30 text-amber-300/80'
                    : 'bg-black/70 text-zinc-400'
                }`}
              >
                {count === 0 && cf.key !== 'all' ? 'Coming Soon' : count}
              </span>
            </a>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search global manga by title, creator, country, genre, or publisher..."
            className="w-full bg-zinc-900/90 border border-zinc-800 focus:border-[#fe9a00] text-white pl-10 pr-4 py-3 rounded-xl text-xs sm:text-sm font-medium outline-none"
          />
        </div>

        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value as any)}
          className="bg-zinc-900/90 border border-zinc-800 text-white px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider outline-none cursor-pointer"
        >
          <option value="upvotes">Sort: Most Upvoted</option>
          <option value="featured">Sort: Editorial Spotlight</option>
          <option value="title-asc">Sort: Title A–Z</option>
          <option value="country">Sort: Country</option>
        </select>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs font-black uppercase tracking-widest text-zinc-500">
          Loading Global Diverse Manga Archive...
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="py-16 px-6 text-center bg-black/50 border-2 border-dashed border-zinc-800 rounded-2xl space-y-2">
          <Globe className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-xs font-black uppercase tracking-widest text-zinc-300">
            {selectedCountry !== 'all'
              ? `Curating ${displaySelectedCountryHeader} Manga Lineup Soon!`
              : 'No Global Manga Titles Matched Your Search'}
          </p>
          <p className="text-[11px] font-bold text-zinc-500 max-w-md mx-auto">
            {selectedCountry !== 'all'
              ? `Our editorial team is actively vetting standout creators from ${displaySelectedCountryHeader}. Explore Germany or All Countries in the meantime!`
              : 'Try clearing your search filter or switching country tabs.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pb-10">
          {filteredAndSorted.map((item, idx) => {
            const upCount = upvoteCounts[item.id] || 0;
            const isUpvoted = myUpvotedIds.has(item.id);
            const cCount = commentCounts[`global:${item.slug}`] || 0;
            const igHandle = formatInstagramHandle(item.creator_instagram);
            const isInApp = Boolean(item.linked_series_slug);
            const entryHref = `/discover/${encodeURIComponent(item.slug)}`;
            const cardDisplayCountry = formatDisplayCountryName(
              item.country_name,
              item.country_code
            );

            return (
              <a
                key={item.id}
                href={entryHref}
                onClick={e => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
                  e.preventDefault();
                  setActiveSlug(item.slug);
                  syncDiscoverUrl(item.slug, selectedCountry);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group bg-zinc-950/90 hover:bg-zinc-900/95 border border-zinc-800 hover:border-[#fe9a00] rounded-2xl p-4 flex gap-4 transition-all duration-300 cursor-pointer shadow-xl hover:-translate-y-0.5 text-left no-underline text-inherit"
              >
                <div className="relative w-28 sm:w-32 aspect-[2/3] rounded-xl overflow-hidden border border-white/70 shadow-[3px_3px_0px_0px_#fe9a00] shrink-0 bg-zinc-900">
                  {renderCoverVisual(item, false)}
                  {sortBy === 'upvotes' && upCount > 0 && idx < 3 && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8px] font-black uppercase shadow">
                      #{idx + 1}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[8.5px] font-black uppercase tracking-wider text-zinc-200">
                        {item.country_code && (
                          <img
                            src={`https://flagcdn.com/${item.country_code.toLowerCase()}.svg`}
                            alt=""
                            className="w-3.5 h-2.5 rounded-[1px] object-cover"
                          />
                        )}
                        {cardDisplayCountry}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                          item.status.toLowerCase().includes('ongoing')
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <h2 className="text-sm sm:text-base font-black italic uppercase text-white group-hover:text-[#fe9a00] transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h2>

                    <p className="text-[10px] font-bold text-amber-300/90 truncate">
                      {item.creator_name}
                      {igHandle ? ` • ${igHandle}` : ''}
                    </p>

                    {item.publisher_platform && (
                      <p className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        {item.publisher_platform}
                        {item.volumes_label ? ` • ${item.volumes_label}` : ''}
                      </p>
                    )}

                    {item.awards && (
                      <p className="text-[9.5px] font-bold text-[#fe9a00] line-clamp-2 leading-snug pt-0.5">
                        🏆 {item.awards}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 mt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={e => handleToggleUpvote(e, item)}
                      title="Upvote this series (Free • Does not use Hypes!)"
                      className={`px-3 py-1.5 rounded-xl border text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                        isUpvoted
                          ? 'bg-[#fe9a00] border-white text-black shadow-[0_0_12px_rgba(254,154,0,0.45)]'
                          : 'bg-black hover:bg-zinc-800 border-[#fe9a00]/50 text-[#fe9a00]'
                      }`}
                    >
                      <ArrowBigUp className={`w-3.5 h-3.5 ${isUpvoted ? 'fill-black' : ''}`} />
                      <span>Upvote</span>
                      <span className="font-mono">{upCount}</span>
                    </button>

                    <div className="flex items-center gap-2 text-[9px] font-black uppercase text-zinc-400">
                      {isInApp && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[8px]">
                          IN APP
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-zinc-500" />
                        {cCount}
                      </span>
                    </div>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GlobalMangaListView;