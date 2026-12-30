import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  SkipForward,
  SkipBack,
  RotateCcw,
  MoveHorizontal,
  MoveVertical,
  Share2,
  X,
  Heart,
  Home,
  PlayCircle,
  Lock,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { Virtuoso } from 'react-virtuoso';
import { HypeButton } from '../Components/HypeButton';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ShareModal } from '../Components/ShareModal';
import { PromoModal } from '../Components/PromoModal';
import {
  useQuickReacts,
  QuickReactDrawer,
  QuickReactTimeline,
  QuickReactToggleButton,
  QuickReactViewAllButton,
  QuickReactInputOverlay,
  QuickReactToast
} from '../Components/QuickReacts';
import { FeatureTutorialModal, TutorialHelpButton } from '../Components/FeatureTutorialModal';

const readerTutorialSlides = [
  {
    id: 'reader-mode',
    title: 'Reading Options',
    description:
      'Read manga your way. Switch seamlessly between traditional horizontal page-turning or continuous vertical scrolling to match your preference.',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/ReadingOptions.mp4'
  },
  {
    id: 'smart-comments',
    title: 'Smart Comments',
    description:
      'Drop a reaction on the fly! Smart Comments allow you to leave quick emojis on specific manga pages as you read and view reactions from other fans. Pro Members can even leave custom text comments (up to 30 characters)!',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/SmartComments.mp4'
  }
];

// Normalizes stored R2 / Supabase page URLs so unencoded spaces, #, or double slashes never break loading
export const normalizeMangaPageUrl = (rawUrl: string, attempt = 0): string => {
  if (!rawUrl) return '';
  let clean = String(rawUrl).trim();

  // Fix accidental double slashes in path (excluding https://)
  clean = clean.replace(/^(https?:\/\/[^/]+)\/+/i, '$1/');

  if (attempt === 1) {
    // Attempt 1: Safely encode spaces and special characters if unencoded
    try {
      const decoded = decodeURIComponent(clean);
      clean = encodeURI(decoded).replace(/#/g, '%23');
    } catch {
      clean = encodeURI(clean);
    }
  } else if (attempt === 2) {
    // Attempt 2: Cache-busting query param to bypass browser cached failed-fetch state
    const sep = clean.includes('?') ? '&' : '?';
    clean = `${clean}${sep}am_retry=1&t=${Date.now()}`;
  } else if (attempt >= 3) {
    // Attempt 3: Normalized URI + fresh cache-buster
    try {
      const base = clean.split('?')[0];
      const decoded = decodeURIComponent(base);
      const encoded = encodeURI(decoded).replace(/#/g, '%23');
      clean = `${encoded}?am_retry=${attempt}&t=${Date.now()}`;
    } catch {
      const sep = clean.includes('?') ? '&' : '?';
      clean = `${clean}${sep}am_retry=${attempt}&t=${Date.now()}`;
    }
  }

  return clean;
};

// Self-Healing Manga Page Image Component (Auto-retries on network drop or URL encoding mismatch)
const SmartMangaImage = React.memo(({ src, alt, className, loading = 'eager' }: any) => {
  const [attempt, setAttempt] = useState(0);
  const [failedPermanently, setFailedPermanently] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setFailedPermanently(false);
    setIsRetrying(false);
  }, [src]);

  const resolvedSrc = normalizeMangaPageUrl(src, attempt);

  const handleError = () => {
    if (attempt < 3) {
      setIsRetrying(true);
      setTimeout(() => {
        setAttempt(prev => prev + 1);
        setIsRetrying(false);
      }, 350 * (attempt + 1));
    } else {
      setFailedPermanently(true);
    }
  };

  if (failedPermanently) {
    return (
      <div
        onClick={e => {
          e.stopPropagation();
          setFailedPermanently(false);
          setAttempt(3);
        }}
        onPointerDown={e => e.stopPropagation()}
        className="w-full min-h-[55vh] max-w-md mx-auto my-8 bg-zinc-950/90 border border-zinc-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center gap-3 pointer-events-auto cursor-pointer hover:border-[#fe9a00] transition-colors"
      >
        <div className="w-12 h-12 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 flex items-center justify-center text-[#fe9a00]">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <p className="text-white font-black uppercase tracking-widest text-xs">
          {alt || 'Page'} Could Not Load
        </p>
        <p className="text-zinc-400 text-[10px] font-bold max-w-xs leading-relaxed">
          The image connection was interrupted or the page file is temporarily unavailable.
        </p>
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            setFailedPermanently(false);
            setAttempt(prev => prev + 1);
          }}
          className="mt-2 px-5 py-2.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Tap to Reload Page
        </button>
      </div>
    );
  }

  return (
    <div className="relative inline-flex items-center justify-center w-full h-full">
      {isRetrying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-10 pointer-events-none">
          <div className="w-8 h-8 border-2 border-zinc-700 border-t-[#fe9a00] rounded-full animate-spin" />
        </div>
      )}
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={handleError}
        className={className}
      />
    </div>
  );
});

const renderContentWithLinks = (text: string) => {
  if (!text) return null;
  const splitRegex = /((?:https?:\/\/|www\.)[^\s]+)/g;
  const matchRegex = /^(?:https?:\/\/|www\.)[^\s]+$/;
  const parts = text.split(splitRegex);
  return parts.map((part, i) => {
    if (matchRegex.test(part)) {
      const href = part.startsWith('www.') ? `https://${part}` : part;
      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#fe9a00] hover:text-white underline font-black transition-colors cursor-pointer"
          onClick={e => e.stopPropagation()}
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
};

const MemoizedVerticalPage = React.memo(
  ({ src, alt, pageHotspots, onHotspotClick, onShareZoneClick }: any) => (
    <div className="w-full flex justify-center bg-[#0a0a0a] m-0 p-0 overscroll-none">
      <div className="relative w-full max-w-3xl">
        <SmartMangaImage
          src={src}
          className="w-full h-auto block pointer-events-none m-0 p-0"
          alt={alt}
          loading="lazy"
        />
        {pageHotspots?.map((h: any) => {
          if (h.icon_type === 'share') {
            return (
              <button
                key={h.id}
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  onShareZoneClick(h.content);
                }}
                onPointerDown={e => e.stopPropagation()}
                className="hotspot-button absolute w-5 h-5 sm:w-6 sm:h-6 -ml-2.5 -mt-2.5 sm:-ml-3 sm:-mt-3 bg-black border-[1.5px] border-red-500 rounded-full flex items-center justify-center animate-[pulse_2.5s_ease-in-out_infinite] shadow-[0_0_15px_rgba(239,68,68,0.6)] z-[200] hover:scale-110 transition-transform p-1 cursor-pointer pointer-events-auto"
                style={{ top: `${h.y_percent}%`, left: `${h.x_percent}%` }}
              >
                <Share2 className="w-3 h-3 text-red-500 pointer-events-none" />
              </button>
            );
          }
          return (
            <button
              key={h.id}
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                onHotspotClick(h);
              }}
              onPointerDown={e => e.stopPropagation()}
              className="hotspot-button absolute w-5 h-5 sm:w-6 sm:h-6 -ml-2.5 -mt-2.5 sm:-ml-3 sm:-mt-3 bg-black/80 backdrop-blur-md rounded-full flex items-center justify-center animate-[pulse_2.5s_ease-in-out_infinite] border border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.6)] z-[200] hover:scale-110 transition-transform p-1 cursor-pointer pointer-events-auto"
              style={{ top: `${h.y_percent}%`, left: `${h.x_percent}%` }}
            >
              <img
                src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png"
                alt="Author Comments"
                className="w-full h-full object-contain drop-shadow-md pointer-events-none"
              />
            </button>
          );
        })}
      </div>
    </div>
  )
);

const MemoizedHorizontalImage = React.memo(
  ({ src, alt, pageHotspots, onHotspotClick, onShareZoneClick }: any) => (
    <div className="w-full h-full flex items-center justify-center overscroll-none touch-none">
      <div className="relative inline-flex max-w-[100vw] max-h-[100dvh]">
        <SmartMangaImage
          src={src}
          className="w-auto h-auto max-w-[100vw] max-h-[100dvh] object-contain pointer-events-none block"
          alt={alt}
          loading="eager"
        />
        {pageHotspots?.map((h: any) => {
          if (h.icon_type === 'share') {
            return (
              <button
                key={h.id}
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  onShareZoneClick(h.content);
                }}
                onPointerDown={e => e.stopPropagation()}
                className="hotspot-button absolute w-5 h-5 sm:w-6 sm:h-6 -ml-2.5 -mt-2.5 sm:-ml-3 sm:-mt-3 bg-black border-[1.5px] border-red-500 rounded-full flex items-center justify-center animate-[pulse_2.5s_ease-in-out_infinite] shadow-[0_0_15px_rgba(239,68,68,0.6)] z-[200] hover:scale-110 transition-transform p-1 cursor-pointer pointer-events-auto"
                style={{ top: `${h.y_percent}%`, left: `${h.x_percent}%` }}
              >
                <Share2 className="w-3 h-3 text-red-500 pointer-events-none" />
              </button>
            );
          }
          return (
            <button
              key={h.id}
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                onHotspotClick(h);
              }}
              onPointerDown={e => e.stopPropagation()}
              className="hotspot-button absolute w-5 h-5 sm:w-6 sm:h-6 -ml-2.5 -mt-2.5 sm:-ml-3 sm:-mt-3 bg-black/80 backdrop-blur-md rounded-full flex items-center justify-center animate-[pulse_2.5s_ease-in-out_infinite] border border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.6)] z-[200] hover:scale-110 transition-transform p-1 cursor-pointer pointer-events-auto"
              style={{ top: `${h.y_percent}%`, left: `${h.x_percent}%` }}
            >
              <img
                src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png"
                alt="Author Comments"
                className="w-full h-full object-contain drop-shadow-md pointer-events-none"
              />
            </button>
          );
        })}
      </div>
    </div>
  )
);

interface EndOfChapterPromptProps {
  internalIsPremium: boolean;
  adMobId: string | null;
  applixrId: string | null;
  chapterId: any;
  seriesSlug: string;
  currentUserId?: string;
  storeHref: string;
  hasNext?: boolean;
  hasPrev?: boolean;
  onRequireAuth: () => void;
  onRequirePremium: () => void;
  onHypeUpdate?: (chapterId: any, isHyped: boolean) => void;
  onNextChapter: (e: React.MouseEvent) => void;
  onPrevChapter: (e: React.MouseEvent) => void;
  onSupportCreator: (e: React.MouseEvent) => void;
  onCloseReader: (e: React.MouseEvent) => void;
  onMountRecordCompletion: () => void;
}

const EndOfChapterPrompt = React.memo(
  ({
    internalIsPremium,
    adMobId,
    applixrId,
    chapterId,
    seriesSlug,
    currentUserId,
    storeHref,
    hasPrev,
    onRequireAuth,
    onRequirePremium,
    onHypeUpdate,
    onNextChapter,
    onPrevChapter,
    onSupportCreator,
    onCloseReader,
    onMountRecordCompletion
  }: EndOfChapterPromptProps) => {
    useEffect(() => {
      onMountRecordCompletion();
    }, [onMountRecordCompletion]);

    return (
      <div
        className="flex flex-col gap-3 w-full pointer-events-auto select-none"
        onClick={e => e.stopPropagation()}
        onPointerDown={e => e.stopPropagation()}
        onPointerUp={e => e.stopPropagation()}
      >
        {!internalIsPremium && (adMobId || applixrId) && (
          <div className="w-full bg-zinc-900 border border-zinc-700 p-4 rounded-xl flex flex-col items-center justify-center mb-2 text-center">
            <span className="text-[8px] text-zinc-500 uppercase tracking-widest font-black mb-2">
              Advertisement
            </span>
            {applixrId ? (
              <button
                type="button"
                className="bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest py-3 px-6 rounded-full text-[10px] transition-colors flex items-center justify-center gap-2 w-full cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" /> Watch Video to Support Creator
              </button>
            ) : (
              <div className="w-full h-16 bg-black flex items-center justify-center border border-zinc-800 text-zinc-600 text-[10px] font-black uppercase tracking-widest">
                AdMob Banner Active: {adMobId}
              </div>
            )}
          </div>
        )}

        <div className="w-full mb-1">
          <HypeButton
            targetType="chapter"
            targetId={chapterId}
            seriesSlug={seriesSlug}
            userId={currentUserId}
            isPremium={internalIsPremium}
            initialCount={0}
            variant="default"
            onRequireAuth={onRequireAuth}
            onRequirePremium={onRequirePremium}
            onToggle={(isHyped: boolean) => {
              if (onHypeUpdate) onHypeUpdate(chapterId, isHyped);
            }}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full">
          {hasPrev && (
            <button
              type="button"
              onClick={onPrevChapter}
              className="flex-1 bg-zinc-900 border-2 border-zinc-700 text-white font-black uppercase tracking-widest py-4 px-4 rounded-full hover:bg-white hover:text-black hover:border-white transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
            >
              <SkipBack className="w-4 h-4 shrink-0" /> Previous Ch.
            </button>
          )}
          <button
            type="button"
            onClick={onNextChapter}
            className="flex-1 bg-[#fe9a00] border-2 border-[#fe9a00] text-black font-black uppercase tracking-widest py-4 px-4 rounded-full hover:bg-white hover:border-white transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            Read Next <SkipForward className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSupportCreator}
          className="w-full bg-[#fe9a00]/10 border-2 border-[#fe9a00]/50 text-[#fe9a00] font-black uppercase tracking-widest py-4 rounded-full hover:bg-[#fe9a00] hover:text-black hover:border-[#fe9a00] transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
        >
          <Heart className="w-5 h-5" /> Support the Creator
        </button>

        <a
          href={storeHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          className="w-full bg-zinc-900 border-2 border-zinc-700 text-white font-black uppercase tracking-widest py-4 rounded-full hover:bg-[#fe9a00] hover:text-black hover:border-[#fe9a00] transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer no-underline"
        >
          <ShoppingBag className="w-5 h-5" /> Visit Store
        </a>

        <button
          type="button"
          onClick={onCloseReader}
          className="w-full bg-zinc-800 border-2 border-zinc-800 text-white font-black uppercase tracking-widest py-4 rounded-full hover:bg-zinc-700 hover:border-zinc-600 transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" /> Back to Series
        </button>
      </div>
    );
  }
);

export const MangaReader = ({
  pages = [],
  readingDirection,
  onClose,
  chapterId,
  onHypeUpdate,
  onNext,
  onPrev,
  hasNext,
  hasPrev,
  title,
  subtitle,
  userId,
  isPremium,
  initialPage = 0,
  onNavigate,
  series,
  chapter,
  onSupportCreator
}: any) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [mode, setMode] = useState<'horizontal' | 'vertical'>('horizontal');
  const [isUIVisible, setIsUIVisible] = useState(true);
  const [showHideHint, setShowHideHint] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareTargetImage, setShareTargetImage] = useState<string | null>(null);
  const [forceTutorial, setForceTutorial] = useState(false);

  const [isLoadingProgress, setIsLoadingProgress] = useState(true);
  const [isAuthLoaded, setIsAuthLoaded] = useState(Boolean(userId));
  const [internalIsPremium, setInternalIsPremium] = useState(isPremium);
  const [currentUser, setCurrentUser] = useState<any>(() =>
    userId ? { id: userId, name: 'Reader', avatar: '' } : null
  );

  const [adMobId, setAdMobId] = useState<string | null>(null);
  const [applixrId, setApplixrId] = useState<string | null>(null);

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnimatingPage, setIsAnimatingPage] = useState(false);

  const [showEndPrompt, setShowEndPrompt] = useState(false);
  const showEndPromptRef = useRef(showEndPrompt);
  const [showEndChapterUpsell, setShowEndChapterUpsell] = useState(false);
  const shownEndUpsellForChapRef = useRef<string | null>(null);

  const isRTL = Boolean(
    readingDirection === 'rtl' ||
      chapter?.reading_direction === 'rtl' ||
      (!readingDirection &&
        !chapter?.reading_direction &&
        (String(series?.slug || '').toLowerCase().includes('redskin') ||
          String(subtitle || '').toLowerCase().includes('redskin')))
  );

  const [showRtlNotice, setShowRtlNotice] = useState<boolean>(false);

  const [upsellModal, setUpsellModal] = useState<{
    title: string;
    message: string;
    target: 'signup' | 'sub' | 'close';
    buttonText: string;
  } | null>(null);

  const [hotspots, setHotspots] = useState<any[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<any | null>(null);
  const [hotspotRewardNote, setHotspotRewardNote] = useState<string | null>(null);

  const transformRef = useRef<any>(null);
  const currentPageRef = useRef(currentPage);
  const activeUserRef = useRef(userId || currentUser?.id);
  const isComponentMounted = useRef(true);
  const hasRecordedChapterCompletion = useRef(false);

  const handleOpenAuthorHotspot = useCallback(
    async (hotspot: any) => {
      setActiveHotspot(hotspot);
      setHotspotRewardNote(null);

      const activeUid = activeUserRef.current;
      if (!activeUid || !hotspot?.id) return;

      const hotspotIdStr = String(hotspot.id);
      const seenNotesKey = `am_opened_author_notes_${activeUid}`;
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(now.getDate()).padStart(2, '0')}`;
      const dailyCapKey = `am_author_note_daily_${activeUid}_${todayKey}`;

      let openedIds: string[] = [];
      try {
        openedIds = JSON.parse(localStorage.getItem(seenNotesKey) || '[]');
      } catch {
        openedIds = [];
      }

      if (openedIds.includes(hotspotIdStr)) return;

      const dailyCount = Number(localStorage.getItem(dailyCapKey) || '0');
      if (dailyCount >= 15) return;

      const nextOpened = [...openedIds.slice(-500), hotspotIdStr];
      localStorage.setItem(seenNotesKey, JSON.stringify(nextOpened));
      localStorage.setItem(dailyCapKey, String(dailyCount + 1));

      trackTelemetry('author_note_open', {
        hotspot_id: hotspotIdStr,
        chapter_id: chapterId ? String(chapterId) : null,
        series_slug: series?.slug || subtitle || ''
      });

      try {
        const { data: prof } = await supabase
          .from('profiles')
          .select('fandom_score')
          .eq('id', activeUid)
          .maybeSingle();

        if (prof) {
          await supabase
            .from('profiles')
            .update({ fandom_score: (Number(prof.fandom_score) || 0) + 1 })
            .eq('id', activeUid);
          setHotspotRewardNote('+1 Fandom Pt Earned!');
          window.dispatchEvent(new Event('profileUpdated'));
        }
      } catch (err) {
        console.error('Error awarding author note point:', err);
      }
    },
    [chapterId, series?.slug, subtitle]
  );

  const lastNavTime = useRef(0);

  const touchStartPos = useRef({ x: 0, y: 0 });
  const touchCurrentPos = useRef({ x: 0, y: 0 });
  const currentScaleRef = useRef(1);

  const getUrl = useCallback((p: any) => p?.image_url || p, []);

  useEffect(() => {
    if (!isLoadingProgress && isRTL) {
      setShowRtlNotice(true);
      const timer = setTimeout(() => {
        setShowRtlNotice(false);
      }, 5500);
      return () => clearTimeout(timer);
    } else {
      setShowRtlNotice(false);
    }
  }, [isLoadingProgress, isRTL, chapterId]);

  const triggerAuthUpsell = useCallback((message?: string) => {
    setUpsellModal({
      title: 'Join Saturday AM Free',
      message:
        message ||
        'Create a free account to drop Smart Comments, save your reading history across devices, and drop weekly hypes!',
      target: 'signup',
      buttonText: 'Create Free Account'
    });
  }, []);

  const qr = useQuickReacts(chapterId, currentPage, currentUser, () => {
    triggerAuthUpsell(
      'Create a free account to drop Smart Comments, reactions, and hype your favorite moments!'
    );
  });

  const fallbackSeries = series || {
    title: subtitle || 'Saturday AM Series',
    slug: subtitle?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || ''
  };
  const fallbackChapter = chapter || {
    chapter_number: title?.match(/\d+/)?.[0] || '1'
  };

  useEffect(() => {
    hasRecordedChapterCompletion.current = false;
  }, [chapterId]);

  const triggerEndOfChapterUpsell = useCallback(() => {
    if (internalIsPremium || isPremium) return;
    const chapKey = String(chapterId || 'current');
    if (shownEndUpsellForChapRef.current === chapKey) return;
    shownEndUpsellForChapRef.current = chapKey;
    setShowEndChapterUpsell(true);
  }, [internalIsPremium, isPremium, chapterId]);

  useEffect(() => {
    if (showEndPrompt) {
      triggerEndOfChapterUpsell();
    }
  }, [showEndPrompt, triggerEndOfChapterUpsell]);

  const recordCompletedChapterRead = useCallback(async () => {
    const activeUserId = activeUserRef.current;
    if (!activeUserId || !chapterId || hasRecordedChapterCompletion.current) return;
    hasRecordedChapterCompletion.current = true;

    try {
      const { data: existingRead } = await supabase
        .from('completed_reads')
        .select('id')
        .eq('user_id', activeUserId)
        .eq('chapter_id', chapterId)
        .maybeSingle();

      if (!existingRead) {
        await supabase
          .from('completed_reads')
          .insert([{ user_id: activeUserId, chapter_id: chapterId }]);

        const { data: profileData } = await supabase
          .from('profiles')
          .select('fandom_score, chapters_read')
          .eq('id', activeUserId)
          .maybeSingle();

        if (profileData) {
          await supabase
            .from('profiles')
            .update({
              fandom_score: (profileData.fandom_score || 0) + 10,
              chapters_read: (profileData.chapters_read || 0) + 1
            })
            .eq('id', activeUserId);
          window.dispatchEvent(new Event('profileUpdated'));
        }
      }
    } catch (err) {
      console.error('Failed to record completed chapter read:', err);
    }
  }, [chapterId]);

  useEffect(() => {
    if (!isLoadingProgress && pages.length > 0 && currentPage >= pages.length - 1) {
      recordCompletedChapterRead();
    }
  }, [currentPage, pages.length, isLoadingProgress, recordCompletedChapterRead]);

  useEffect(() => {
    const fetchAds = async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('admob_id, applixr_id')
        .eq('id', 1)
        .maybeSingle();
      if (data) {
        setAdMobId(data.admob_id || null);
        setApplixrId(data.applixr_id || null);
      }
    };
    fetchAds();
  }, []);

  useEffect(() => {
    if (!chapterId) return;
    const fetchHotspots = async () => {
      const { data, error } = await supabase
        .from('page_hotspots')
        .select('*')
        .eq('chapter_id', chapterId);
      if (data && !error) setHotspots(data);
    };
    fetchHotspots();
  }, [chapterId]);

  // Preload & async-decode neighboring pages (+1, +2, and -1) off the main thread
  useEffect(() => {
    if (!pages || pages.length === 0) return;
    const pagesToPreload = [currentPage + 1, currentPage + 2, currentPage - 1];
    pagesToPreload.forEach(index => {
      if (index >= 0 && index < pages.length) {
        const imgUrl = normalizeMangaPageUrl(getUrl(pages[index]), 0);
        if (imgUrl) {
          const img = new Image();
          img.decoding = 'async';
          img.src = imgUrl;
        }
      }
    });
  }, [currentPage, pages, getUrl]);

  useEffect(() => {
    activeUserRef.current = userId || currentUser?.id;
  }, [userId, currentUser]);
  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);
  useEffect(() => {
    showEndPromptRef.current = showEndPrompt;
  }, [showEndPrompt]);

  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
      const finalUserId = activeUserRef.current;
      const finalPage = currentPageRef.current;

      if (finalUserId && chapterId) {
        supabase
          .from('reading_history')
          .upsert(
            {
              user_id: finalUserId,
              chapter_id: chapterId,
              page_index: finalPage,
              updated_at: new Date().toISOString()
            },
            { onConflict: 'user_id, chapter_id' }
          )
          .then();
      }
    };
  }, [chapterId]);

  useEffect(() => {
    let viewportMeta = document.querySelector('meta[name="viewport"]');
    let originalContent = '';
    if (viewportMeta) {
      originalContent = viewportMeta.getAttribute('content') || '';
      viewportMeta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      );
    } else {
      viewportMeta = document.createElement('meta');
      viewportMeta.setAttribute('name', 'viewport');
      viewportMeta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      );
      document.head.appendChild(viewportMeta);
    }
    return () => {
      if (viewportMeta && originalContent) viewportMeta.setAttribute('content', originalContent);
    };
  }, []);

  useEffect(() => {
    if (transformRef.current) transformRef.current.resetTransform(0);
  }, [currentPage, mode]);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, avatar_url, is_premium')
          .eq('id', user.id)
          .maybeSingle();
        setCurrentUser({
          id: user.id,
          name: profile?.username || 'Reader',
          avatar: profile?.avatar_url || ''
        });
        if (profile?.is_premium) setInternalIsPremium(true);
      }
      setIsAuthLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!chapterId) {
      setIsLoadingProgress(false);
      return;
    }

    const activeUserId = userId || currentUser?.id;
    if (!activeUserId && !isAuthLoaded) return;

    setIsLoadingProgress(true);
    setCurrentPage(0);
    currentPageRef.current = 0;
    setShowEndPrompt(false);
    setShowEndChapterUpsell(false);
    qr.setIsReactInputOpen(false);
    setIsUIVisible(true);

    const fetchProgress = async () => {
      if (initialPage > 0) {
        const safePage = Math.min(initialPage, Math.max(0, pages.length - 1));
        setCurrentPage(safePage);
        currentPageRef.current = safePage;
        setIsLoadingProgress(false);
        return;
      }

      if (!activeUserId) {
        setCurrentPage(0);
        currentPageRef.current = 0;
        setIsLoadingProgress(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('reading_history')
          .select('page_index')
          .eq('user_id', activeUserId)
          .eq('chapter_id', chapterId)
          .maybeSingle();
        if (data && typeof data.page_index === 'number') {
          const isAtVeryEnd = pages.length > 1 && data.page_index >= pages.length - 1;
          const safePage = isAtVeryEnd
            ? 0
            : Math.min(data.page_index, Math.max(0, pages.length - 1));
          setCurrentPage(safePage);
          currentPageRef.current = safePage;
        } else {
          setCurrentPage(0);
          currentPageRef.current = 0;
        }
      } catch {
        setCurrentPage(0);
        currentPageRef.current = 0;
      } finally {
        setIsLoadingProgress(false);
      }
    };

    fetchProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId, userId, isAuthLoaded, initialPage, pages.length]);

  const saveProgressToDB = useCallback(
    async (pageToSave: number) => {
      const activeUserId = activeUserRef.current;
      if (!activeUserId || !chapterId) return;
      try {
        await supabase.from('reading_history').upsert(
          {
            user_id: activeUserId,
            chapter_id: chapterId,
            page_index: pageToSave,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id, chapter_id' }
        );
        window.dispatchEvent(new Event('progressUpdated'));
      } catch (error) {
        console.error('Failed to save progress:', error);
      }
    },
    [chapterId]
  );

  useEffect(() => {
    if (isLoadingProgress) return;
    const saveTimer = setTimeout(() => {
      saveProgressToDB(currentPage);
    }, 1000);
    return () => clearTimeout(saveTimer);
  }, [currentPage, isLoadingProgress, saveProgressToDB]);

  const handleQuickReactSubmit = async (...args: any[]) => {
    const activeUserId = activeUserRef.current;
    if (!activeUserId) {
      qr.setIsReactInputOpen(false);
      triggerAuthUpsell(
        'Create a free account to drop Smart Comments, reactions, and hype your favorite moments!'
      );
      return;
    }

    await qr.submitReact(...args);
  };

  const handleClose = useCallback(
    (e?: any) => {
      if (e) {
        e.preventDefault?.();
        e.stopPropagation?.();
      }
      const pageToSave = currentPageRef.current;
      onClose();
      saveProgressToDB(pageToSave);
    },
    [onClose, saveProgressToDB]
  );

  const handleHome = useCallback(
    (e?: any) => {
      if (e) {
        e.preventDefault?.();
        e.stopPropagation?.();
      }
      const pageToSave = currentPageRef.current;
      onClose();
      if (onNavigate) onNavigate({ action: 'home' });
      saveProgressToDB(pageToSave);
    },
    [onClose, onNavigate, saveProgressToDB]
  );

  const handlePrevChapter = useCallback(
    (e?: any) => {
      if (e) {
        e.preventDefault?.();
        e.stopPropagation?.();
      }
      if (hasPrev && onPrev) {
        const pageToSave = currentPageRef.current;
        setShowEndPrompt(false);
        setShowEndChapterUpsell(false);
        onPrev();
        saveProgressToDB(pageToSave);
      }
    },
    [hasPrev, onPrev, saveProgressToDB]
  );

  const handleNextChapter = useCallback(
    (e?: any) => {
      if (e) {
        e.preventDefault?.();
        e.stopPropagation?.();
      }

      const activeUserId = userId || currentUser?.id;
      const isUserPremium = Boolean(internalIsPremium || isPremium);

      if (hasNext && onNext) {
        const pageToSave = currentPageRef.current;
        setShowEndPrompt(false);
        setShowEndChapterUpsell(false);
        onNext();
        saveProgressToDB(pageToSave);
        return;
      }

      if (!activeUserId) {
        triggerAuthUpsell(
          'Create a free account to read manga, save your reading history across devices, and drop weekly hypes!'
        );
        return;
      }

      if (!isUserPremium && !hasNext) {
        setUpsellModal({
          title: 'Read Without Limits',
          message:
            "You've reached the end of the free chapters! Upgrade to Saturday AM+ for just $1.99/mo to unlock the next chapter and access the entire vault.",
          target: 'sub',
          buttonText: 'Upgrade to Pro ($1.99)'
        });
        return;
      }

      setUpsellModal({
        title: 'All Caught Up!',
        message:
          "You've reached the latest available chapter for this series. Check back soon for new releases!",
        target: 'close',
        buttonText: 'Back to Series'
      });
    },
    [
      hasNext,
      onNext,
      userId,
      currentUser,
      internalIsPremium,
      isPremium,
      triggerAuthUpsell,
      saveProgressToDB
    ]
  );

  const handleSupportCreatorClick = useCallback(
    (e?: any) => {
      if (e) {
        e.preventDefault?.();
        e.stopPropagation?.();
      }
      const pageToSave = currentPageRef.current;
      saveProgressToDB(pageToSave);
      if (onSupportCreator) {
        onSupportCreator(e);
      } else {
        onClose();
      }
    },
    [onSupportCreator, onClose, saveProgressToDB]
  );

  const goNext = useCallback(
    (e?: any) => {
      if (e) e.stopPropagation();

      const now = Date.now();
      if (now - lastNavTime.current < 180) return;
      lastNavTime.current = now;

      if (currentPageRef.current >= pages.length - 1) {
        setShowEndPrompt(true);
        return;
      }
      setCurrentPage(p => p + 1);
    },
    [pages.length]
  );

  const goPrev = useCallback((e?: any) => {
    if (e) e.stopPropagation();

    const now = Date.now();
    if (now - lastNavTime.current < 180) return;
    lastNavTime.current = now;

    if (showEndPromptRef.current) {
      setShowEndPrompt(false);
      return;
    }
    setCurrentPage(p => Math.max(0, p - 1));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      if (e.key === 'ArrowRight') {
        if (mode === 'horizontal') {
          e.preventDefault();
          if (isRTL) {
            goPrev();
          } else if (!showEndPromptRef.current) {
            goNext();
          }
        }
      } else if (e.key === 'ArrowLeft') {
        if (mode === 'horizontal') {
          e.preventDefault();
          if (isRTL) {
            if (!showEndPromptRef.current) goNext();
          } else {
            goPrev();
          }
        }
      } else if (e.key === 'Escape') {
        if (showEndPromptRef.current) {
          setShowEndPrompt(false);
        } else {
          handleClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, isRTL, goNext, goPrev, handleClose]);

  const toggleUI = useCallback(() => {
    setIsUIVisible(prev => {
      const nextState = !prev;
      if (!nextState) {
        setShowHideHint(true);
        setTimeout(() => setShowHideHint(false), 2000);
      }
      return nextState;
    });
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!e.isPrimary) {
        setIsDragging(false);
        setDragOffset(0);
        return;
      }
      if (showEndPromptRef.current || isAnimatingPage) return;
      if (
        document
          .elementsFromPoint(e.clientX, e.clientY)
          .some(
            el =>
              el.classList.contains('hotspot-button') || el.classList.contains('reader-nav-arrow')
          )
      )
        return;
      touchStartPos.current = { x: e.clientX, y: e.clientY };
      touchCurrentPos.current = { x: e.clientX, y: e.clientY };
      setIsDragging(true);
    },
    [isAnimatingPage]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!e.isPrimary) {
        setIsDragging(false);
        setDragOffset(0);
        return;
      }
      if (
        showEndPromptRef.current ||
        !isDragging ||
        currentScaleRef.current > 1.05 ||
        isAnimatingPage
      )
        return;
      touchCurrentPos.current = { x: e.clientX, y: e.clientY };
      const deltaX = e.clientX - touchStartPos.current.x;
      const deltaY = Math.abs(e.clientY - touchStartPos.current.y);
      if (Math.abs(deltaX) > deltaY) setDragOffset(deltaX);
    },
    [isDragging, isAnimatingPage]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!e.isPrimary) return;
      if (showEndPromptRef.current) {
        setIsDragging(false);
        return;
      }
      if (
        document
          .elementsFromPoint(e.clientX, e.clientY)
          .some(
            el =>
              el.classList.contains('hotspot-button') || el.classList.contains('reader-nav-arrow')
          )
      ) {
        setIsDragging(false);
        return;
      }

      if (!isDragging) return;
      setIsDragging(false);

      const deltaX = e.clientX - touchStartPos.current.x;
      const deltaY = Math.abs(e.clientY - touchStartPos.current.y);

      if (Math.abs(deltaX) <= 8 && deltaY <= 8) {
        setDragOffset(0);
        const x = touchStartPos.current.x;
        const width = window.innerWidth;
        if (x < width * 0.38) {
          if (isRTL) goNext();
          else goPrev();
        } else if (x > width * 0.62) {
          if (isRTL) goPrev();
          else goNext();
        } else {
          toggleUI();
        }
        return;
      }

      if (currentScaleRef.current > 1.05) return;

      if (Math.abs(deltaX) > 60 && deltaY < 120) {
        setIsAnimatingPage(true);
        const direction = deltaX < 0 ? -1 : 1;
        setDragOffset(direction * window.innerWidth);
        setTimeout(() => {
          if (isRTL) {
            if (direction === 1) goNext();
            else goPrev();
          } else {
            if (direction === -1) goNext();
            else goPrev();
          }
          setDragOffset(0);
          setIsAnimatingPage(false);
        }, 200);
      } else {
        setIsAnimatingPage(true);
        setDragOffset(0);
        setTimeout(() => setIsAnimatingPage(false), 200);
      }
    },
    [isDragging, isRTL, goNext, goPrev, toggleUI]
  );

  const maxPage = Math.max(1, pages.length - 1);
  const progressPercentage = (currentPage / maxPage) * 100;

  const handleHorizontalProgressClick = useCallback(
    (e: any) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const rawRatio = clickX / rect.width;
      const percentage = isRTL ? 1 - rawRatio : rawRatio;
      const newPage = Math.round(percentage * maxPage);
      setCurrentPage(Math.max(0, Math.min(newPage, maxPage)));
    },
    [maxPage, isRTL]
  );

  const handleShareZoneClick = useCallback((imageUrl: string) => {
    setShareTargetImage(imageUrl);
    setShowShareModal(true);
  }, []);

  const handleEndPromptRequireAuth = useCallback(() => {
    triggerAuthUpsell('Create a free account to drop hypes on your favorite series and chapters!');
  }, [triggerAuthUpsell]);

  const handleEndPromptRequirePremium = useCallback(() => {
    setUpsellModal({
      title: 'Out of Hypes',
      message:
        "You've used your free hype for the week! Upgrade to Saturday AM+ for 3 Super Hypes every week.",
      target: 'sub',
      buttonText: 'Upgrade to Pro ($1.99)'
    });
  }, []);

  const storeHref = series?.store_url || series?.shop_url || 'https://shopsaturdayam.com/';

  const virtuosoItemContent = useCallback(
    (index: number, pageData: any) => {
      const pageHotspots = hotspots.filter(h => h.page_index === index);
      return (
        <MemoizedVerticalPage
          src={getUrl(pageData)}
          alt={`Page ${index + 1}`}
          pageIndex={index}
          pageHotspots={pageHotspots}
          onHotspotClick={handleOpenAuthorHotspot}
          onShareZoneClick={handleShareZoneClick}
        />
      );
    },
    [getUrl, hotspots, handleShareZoneClick, handleOpenAuthorHotspot]
  );

  const handleVerticalEndMount = useCallback(() => {
    recordCompletedChapterRead();
    if (pages.length <= 2 || currentPageRef.current >= Math.max(0, pages.length - 3)) {
      triggerEndOfChapterUpsell();
    }
  }, [recordCompletedChapterRead, pages.length, triggerEndOfChapterUpsell]);

  const virtuosoFooter = useCallback(
    () => (
      <div
        className="py-24 flex flex-col items-center text-center w-full max-w-sm mx-auto mt-12 mb-12 px-6"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-3xl font-black italic uppercase tracking-tighter text-[#fe9a00] mb-6">
          End of Chapter
        </h2>
        <EndOfChapterPrompt
          internalIsPremium={Boolean(internalIsPremium || isPremium)}
          adMobId={adMobId}
          applixrId={applixrId}
          chapterId={chapterId}
          seriesSlug={fallbackSeries.slug}
          currentUserId={currentUser?.id || userId}
          storeHref={storeHref}
          hasNext={hasNext}
          hasPrev={hasPrev}
          onRequireAuth={handleEndPromptRequireAuth}
          onRequirePremium={handleEndPromptRequirePremium}
          onHypeUpdate={onHypeUpdate}
          onNextChapter={handleNextChapter}
          onPrevChapter={handlePrevChapter}
          onSupportCreator={handleSupportCreatorClick}
          onCloseReader={handleClose}
          onMountRecordCompletion={handleVerticalEndMount}
        />
      </div>
    ),
    [
      internalIsPremium,
      isPremium,
      adMobId,
      applixrId,
      chapterId,
      fallbackSeries.slug,
      currentUser?.id,
      userId,
      storeHref,
      hasNext,
      hasPrev,
      handleEndPromptRequireAuth,
      handleEndPromptRequirePremium,
      onHypeUpdate,
      handleNextChapter,
      handlePrevChapter,
      handleSupportCreatorClick,
      handleClose,
      handleVerticalEndMount
    ]
  );

  if (isLoadingProgress) {
    return createPortal(
      <div
        className="fixed inset-0 z-[9999] bg-[#0a0a0a] flex items-center justify-center"
        style={{ width: '100vw', height: '100dvh' }}
      >
        <div className="w-12 h-12 border-4 border-zinc-800 border-t-[#fe9a00] rounded-full animate-spin"></div>
      </div>,
      document.body
    );
  }

  const currentPageHotspots = hotspots.filter(h => h.page_index === currentPage);

  const readerContent = (
    <div
      className="fixed inset-0 z-[9999] bg-[#0a0a0a] overflow-hidden flex flex-col font-sans overscroll-none touch-none"
      style={{ width: '100vw', height: '100dvh', maxWidth: '100vw', maxHeight: '100dvh' }}
    >
      <style>{`
        button[aria-label="Open Menu"] { display: none !important; opacity: 0 !important; pointer-events: none !important; visibility: hidden !important; }
        @keyframes slide-right-fade { 0% { opacity: 0; transform: translateX(-10px); } 100% { opacity: 1; transform: translateX(0); } }
        .animate-slide-right-fade { animation: slide-right-fade 0.3s ease-out forwards; }
        @keyframes slide-up-fade { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
        .animate-slide-up-fade { animation: slide-up-fade 0.3s ease-out forwards; }
        @keyframes fade-in { 0% { opacity: 0; } 100% { opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
        
        body { overscroll-behavior-y: none; }
        .react-transform-wrapper { touch-action: none; }
      `}</style>

      <FeatureTutorialModal
        tutorialId="manga_reader_basics"
        slides={readerTutorialSlides}
        forceOpen={forceTutorial}
        onClose={() => setForceTutorial(false)}
      />

      {isRTL && showRtlNotice && (
        <div
          onClick={() => setShowRtlNotice(false)}
          className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-[350] w-[92%] max-w-md bg-zinc-950/95 backdrop-blur-xl border-2 border-[#fe9a00] rounded-2xl px-4 py-3 shadow-[0_0_35px_rgba(254,154,0,0.45)] flex items-center justify-between gap-3 animate-fade-in cursor-pointer pointer-events-auto"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#fe9a00] text-black flex items-center justify-center shrink-0 font-black">
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] sm:text-xs font-black italic uppercase tracking-wider text-[#fe9a00]">
                  Reads Right-to-Left (Japanese Style)
                </span>
              </div>
              <p className="text-[10px] text-zinc-200 font-bold leading-snug mt-0.5">
                Read panels from <strong className="text-white">Right ← Left</strong>.{' '}
                {mode === 'horizontal'
                  ? 'Tap the LEFT side or swipe right to turn to the next page!'
                  : 'Read each page from top-right to bottom-left!'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setShowRtlNotice(false);
            }}
            className="p-1 text-zinc-400 hover:text-white shrink-0 cursor-pointer"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {showEndChapterUpsell && !internalIsPremium && !isPremium && (
        <PromoModal
          userTier={currentUser?.id || userId ? 'free' : 'visitor'}
          forceMode={currentUser?.id || userId ? 'premium' : 'visitor'}
          triggerSource="end_of_chapter"
          onClose={() => setShowEndChapterUpsell(false)}
          onAction={(code?: string) => {
            if (code) localStorage.setItem('auto_fill_premium_code', code);
            const isVisitorReader = !(currentUser?.id || userId);
            setShowEndChapterUpsell(false);
            onClose();
            if (onNavigate) {
              onNavigate({ action: isVisitorReader ? 'signup' : 'sub' });
            }
          }}
        />
      )}

      {upsellModal && (
        <div
          className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in pointer-events-auto"
          onClick={() => setUpsellModal(null)}
        >
          <div
            className="bg-zinc-950 border border-zinc-800 p-8 rounded-3xl w-full max-w-sm flex flex-col items-center text-center shadow-2xl relative"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setUpsellModal(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(254,154,0,0.2)]">
              <Lock className="w-8 h-8 text-[#fe9a00]" />
            </div>
            <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
              {upsellModal.title}
            </h2>
            <p className="text-zinc-400 text-xs font-bold leading-relaxed mb-8">
              {upsellModal.message}
            </p>
            <button
              onClick={() => {
                const target = upsellModal.target;
                setUpsellModal(null);
                onClose();
                if (target === 'signup') {
                  if (onNavigate) onNavigate({ action: 'signup' });
                } else if (target === 'sub') {
                  if (onNavigate) onNavigate({ action: 'sub' });
                } else {
                  if (onNavigate && (series || fallbackSeries))
                    onNavigate(series || fallbackSeries);
                }
              }}
              className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3.5 rounded-xl hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
            >
              {upsellModal.buttonText}
            </button>
          </div>
        </div>
      )}

      {activeHotspot && (
        <div
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in pointer-events-auto"
          onClick={e => {
            e.stopPropagation();
            setActiveHotspot(null);
          }}
        >
          <div
            className="bg-zinc-900 border border-zinc-700 p-6 sm:p-8 rounded-2xl w-full max-w-md shadow-2xl relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveHotspot(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors hidden sm:block cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-4 border-b border-zinc-800 pb-4">
              <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center border border-[#fe9a00]/50 shadow-[0_0_15px_rgba(254,154,0,0.2)] p-1.5 shrink-0">
                <img
                  src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png"
                  className="w-full h-full object-contain"
                  alt="Author Comments"
                />
              </div>
              <div className="flex flex-col">
                <h3 className="text-xl sm:text-2xl font-black italic uppercase text-[#fe9a00] tracking-tighter pr-6 leading-tight">
                  Author Comments
                </h3>
                {hotspotRewardNote && (
                  <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 mt-0.5 animate-fade-in">
                    ⚡ {hotspotRewardNote}
                  </span>
                )}
              </div>
            </div>
            <p className="text-zinc-300 text-sm leading-relaxed font-medium whitespace-pre-wrap select-text flex-1 overflow-y-auto max-h-[40vh]">
              {renderContentWithLinks(activeHotspot.content)}
            </p>
            <button
              onClick={() => setActiveHotspot(null)}
              className="mt-6 w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-black uppercase tracking-widest text-[10px] transition-colors sm:hidden cursor-pointer"
            >
              Close Detail
            </button>
          </div>
        </div>
      )}

      {isUIVisible && <QuickReactToast toastConfig={qr.toastConfig} />}

      <ShareModal
        isOpen={showShareModal}
        onClose={() => {
          setShowShareModal(false);
          setShareTargetImage(null);
        }}
        series={fallbackSeries}
        chapter={fallbackChapter}
        currentUser={{ id: currentUser?.id }}
        targetImage={shareTargetImage}
      />

      <QuickReactDrawer
        showAllReacts={qr.showAllReacts}
        setShowAllReacts={qr.setShowAllReacts}
        localComments={qr.localComments}
        setCurrentPage={setCurrentPage}
        handleReportReact={qr.reportReact}
        reportedReacts={qr.reportedReacts}
        onUserClick={({ userId: targetUid, username: targetUname }: any) => {
          const pageToSave = currentPageRef.current;
          onClose();
          saveProgressToDB(pageToSave);
          if (onNavigate) {
            onNavigate({
              action: 'public-profile',
              userId: targetUid || null,
              username: targetUname && targetUname !== 'Reader' ? targetUname : null
            });
          }
        }}
      />

      {mode === 'horizontal' && (
        <div
          className="absolute inset-0 w-full h-full z-0 overflow-hidden bg-[#0a0a0a] flex items-center justify-center touch-none select-none overscroll-none will-change-transform"
          onPointerDownCapture={handlePointerDown}
          onPointerMoveCapture={handlePointerMove}
          onPointerUpCapture={handlePointerUp}
          onPointerCancelCapture={handlePointerUp}
          style={{
            transform: `translate3d(${dragOffset}px, 0, 0)`,
            transition: isAnimatingPage ? 'transform 0.2s cubic-bezier(0.25, 1, 0.5, 1)' : 'none'
          }}
        >
          {pages[currentPage] ? (
            <TransformWrapper
              ref={transformRef}
              initialScale={1}
              minScale={1}
              maxScale={4}
              centerOnInit={true}
              limitToBounds={true}
              doubleClick={{ step: 2 }}
              panning={{ disabled: currentScaleRef.current <= 1.05 }}
              onZoom={(ref: any) => {
                currentScaleRef.current = ref.state.scale;
              }}
            >
              {() => (
                <div className="w-full h-full relative touch-none overscroll-none">
                  <TransformComponent
                    wrapperStyle={{ width: '100vw', height: '100dvh', touchAction: 'none' }}
                    contentStyle={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <MemoizedHorizontalImage
                      src={getUrl(pages[currentPage])}
                      alt={`Page ${currentPage + 1}`}
                      pageHotspots={currentPageHotspots}
                      onHotspotClick={handleOpenAuthorHotspot}
                      onShareZoneClick={handleShareZoneClick}
                    />
                  </TransformComponent>
                </div>
              )}
            </TransformWrapper>
          ) : (
            <div className="w-12 h-12 border-4 border-zinc-800 border-t-[#fe9a00] rounded-full animate-spin"></div>
          )}

          {!showEndPrompt && (
            <>
              {(isRTL ? true : currentPage > 0 || hasPrev) && (
                <button
                  type="button"
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isRTL) {
                      goNext(e);
                    } else if (currentPage > 0) {
                      goPrev(e);
                    } else if (hasPrev) {
                      handlePrevChapter(e);
                    }
                  }}
                  onPointerDown={e => e.stopPropagation()}
                  onPointerUp={e => e.stopPropagation()}
                  aria-label={isRTL ? 'Next Page (Right-to-Left)' : 'Previous Page'}
                  title={
                    isRTL
                      ? currentPage < pages.length - 1
                        ? 'Next Page (Reads Right-to-Left)'
                        : 'Finish Chapter'
                      : currentPage > 0
                      ? 'Previous Page (Left Arrow)'
                      : 'Previous Chapter'
                  }
                  className={`reader-nav-arrow absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-[60] w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center shadow-[0_0_25px_rgba(0,0,0,0.8)] transition-all cursor-pointer pointer-events-auto ${
                    isUIVisible ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7" />
                </button>
              )}

              {(isRTL ? currentPage > 0 || hasPrev : true) && (
                <button
                  type="button"
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isRTL) {
                      if (currentPage > 0) goPrev(e);
                      else if (hasPrev) handlePrevChapter(e);
                    } else {
                      goNext(e);
                    }
                  }}
                  onPointerDown={e => e.stopPropagation()}
                  onPointerUp={e => e.stopPropagation()}
                  aria-label={isRTL ? 'Previous Page (Right-to-Left)' : 'Next Page'}
                  title={
                    isRTL
                      ? currentPage > 0
                        ? 'Previous Page (Reads Right-to-Left)'
                        : 'Previous Chapter'
                      : currentPage < pages.length - 1
                      ? 'Next Page (Right Arrow)'
                      : 'Finish Chapter'
                  }
                  className={`reader-nav-arrow absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-[60] w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center shadow-[0_0_25px_rgba(0,0,0,0.8)] transition-all cursor-pointer pointer-events-auto ${
                    isUIVisible ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7" />
                </button>
              )}
            </>
          )}
        </div>
      )}

      {mode === 'vertical' && (
        <div
          className="absolute inset-0 w-full h-full select-none overflow-x-hidden bg-[#0a0a0a] z-0 overscroll-y-none touch-pan-y"
          onClick={e => {
            if (
              document
                .elementsFromPoint(e.clientX, e.clientY)
                .some(el => el.classList.contains('hotspot-button'))
            )
              return;
            toggleUI();
          }}
          style={{ width: '100vw', height: '100dvh', maxWidth: '100vw', maxHeight: '100dvh' }}
        >
          <Virtuoso
            key={`virtuoso-${chapterId}`}
            style={{ height: '100%', width: '100%' }}
            data={pages}
            initialTopMostItemIndex={currentPage}
            increaseViewportBy={{ top: 600, bottom: 900 }}
            rangeChanged={range => {
              if (!isLoadingProgress) {
                setCurrentPage(Math.max(0, range.startIndex));
              }
            }}
            itemContent={virtuosoItemContent}
            components={{
              Footer: virtuosoFooter
            }}
          />
        </div>
      )}

      {showEndPrompt && mode === 'horizontal' && (
        <div
          className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-fade-in pointer-events-auto"
          onClick={e => e.stopPropagation()}
          onPointerDown={e => e.stopPropagation()}
          onPointerUp={e => e.stopPropagation()}
        >
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-[#fe9a00] mb-4">
            End of Chapter
          </h2>
          <div className="flex flex-col gap-4 w-full max-w-sm mt-2">
            <EndOfChapterPrompt
              internalIsPremium={Boolean(internalIsPremium || isPremium)}
              adMobId={adMobId}
              applixrId={applixrId}
              chapterId={chapterId}
              seriesSlug={fallbackSeries.slug}
              currentUserId={currentUser?.id || userId}
              storeHref={storeHref}
              hasNext={hasNext}
              hasPrev={hasPrev}
              onRequireAuth={handleEndPromptRequireAuth}
              onRequirePremium={handleEndPromptRequirePremium}
              onHypeUpdate={onHypeUpdate}
              onNextChapter={handleNextChapter}
              onPrevChapter={handlePrevChapter}
              onSupportCreator={handleSupportCreatorClick}
              onCloseReader={handleClose}
              onMountRecordCompletion={recordCompletedChapterRead}
            />
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setShowEndPrompt(false);
              }}
              className="mt-2 py-2 text-zinc-400 font-bold uppercase tracking-widest text-[10px] hover:text-white transition-colors cursor-pointer"
            >
              Cancel & Return to Page
            </button>
          </div>
        </div>
      )}

      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[200] pointer-events-none transition-opacity duration-500 ${
          showHideHint ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="bg-black/60 backdrop-blur-md border border-zinc-700/50 px-6 py-4 rounded-full shadow-2xl flex items-center gap-3">
          <RotateCcw className="w-5 h-5 text-white/50" />
          <span className="text-white font-black uppercase tracking-widest text-[10px]">
            Tap center for menu
          </span>
        </div>
      </div>

      {/* Top-Left Controls (iOS Safe-Area Top Inset Protected) */}
      <div
        className={`absolute left-2 sm:left-3 z-50 flex flex-row items-center gap-2 sm:gap-2.5 transition-all duration-300 ${
          isUIVisible ? 'translate-y-0 opacity-100' : '-translate-y-8 opacity-0 pointer-events-none'
        }`}
        style={{ top: 'max(0.5rem, env(safe-area-inset-top, 0px))' }}
      >
        <button
          type="button"
          onClick={handleClose}
          className="p-2 sm:p-2.5 bg-black/60 backdrop-blur-md border border-white/10 shadow-lg hover:bg-[#fe9a00] hover:text-black rounded-full transition-colors text-white cursor-pointer pointer-events-auto"
          title="Back to Series"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          onClick={handleHome}
          className="p-2 sm:p-2.5 bg-black/60 backdrop-blur-md border border-white/10 shadow-lg hover:bg-[#fe9a00] hover:text-black rounded-full transition-colors text-white cursor-pointer pointer-events-auto"
          title="Back Home"
        >
          <Home className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {hasPrev && (
          <button
            type="button"
            onClick={handlePrevChapter}
            className="px-3 py-2 bg-black/60 backdrop-blur-md border border-white/10 shadow-lg hover:bg-[#fe9a00] hover:text-black rounded-full transition-colors text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer pointer-events-auto"
            title="Previous Chapter"
          >
            <SkipBack className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev Ch.</span>
          </button>
        )}

        {hasNext && (
          <button
            type="button"
            onClick={handleNextChapter}
            className="px-3 py-2 bg-black/60 backdrop-blur-md border border-white/10 shadow-lg hover:bg-[#fe9a00] hover:text-black rounded-full transition-colors text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1 cursor-pointer pointer-events-auto"
            title="Next Chapter"
          >
            <span className="hidden sm:inline">Next Ch.</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        )}

        <div className="pointer-events-auto">
          <TutorialHelpButton onClick={() => setForceTutorial(true)} />
        </div>
      </div>

      {/* Top-Right Page Badge (iOS Safe-Area Top Inset Protected) */}
      <div
        onClick={() => {
          if (isRTL) setShowRtlNotice(prev => !prev);
        }}
        style={{ top: 'max(0.5rem, env(safe-area-inset-top, 0px))' }}
        className={`absolute right-2 sm:right-3 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl px-4 py-2 z-50 flex flex-col items-end transition-all duration-300 shadow-xl ${
          isRTL
            ? 'cursor-pointer pointer-events-auto hover:border-[#fe9a00]/60'
            : 'pointer-events-none'
        } ${isUIVisible ? 'translate-y-0 opacity-100' : '-translate-y-8 opacity-0'}`}
      >
        <span className="text-white/90 text-[10px] font-bold tracking-wider">
          {title || 'Reading'}
        </span>
        <div className="flex items-center gap-2 mt-0.5">
          {isRTL && (
            <span className="text-[8px] font-black uppercase tracking-wider bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/50 px-1.5 py-0.5 rounded flex items-center gap-1">
              <BookOpen className="w-2.5 h-2.5" /> R ← L (JP)
            </span>
          )}
          <span className="text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
            Page {currentPage + 1} / {pages.length}
          </span>
        </div>
      </div>

      <div
        className={`absolute left-2 right-2 sm:left-4 sm:right-4 h-12 sm:h-14 flex flex-row items-center z-50 transition-transform duration-300 ${
          isUIVisible ? 'translate-y-0' : 'translate-y-[200%]'
        }`}
        style={{ bottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))' }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="flex-1 h-full mr-3 sm:mr-6 relative flex items-center group cursor-pointer"
          onClick={handleHorizontalProgressClick}
        >
          <div className="absolute inset-x-0 -inset-y-4 z-10" />
          <div className="w-full h-1.5 bg-black/40 backdrop-blur-md rounded-full overflow-hidden relative pointer-events-none shadow-inner border border-white/5">
            <div
              className={`absolute top-0 ${
                isRTL ? 'right-0' : 'left-0'
              } h-full bg-[#fe9a00] transition-all duration-300`}
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <QuickReactTimeline
            mode="horizontal"
            localComments={qr.localComments}
            maxPage={maxPage}
            currentPage={currentPage}
            activeCommentIndex={qr.activeCommentIndex}
            onOpenDrawer={() => qr.setShowAllReacts(true)}
            onUserClick={({ userId: targetUid, username: targetUname }: any) => {
              const pageToSave = currentPageRef.current;
              onClose();
              saveProgressToDB(pageToSave);
              if (onNavigate) {
                onNavigate({
                  action: 'public-profile',
                  userId: targetUid || null,
                  username: targetUname && targetUname !== 'Reader' ? targetUname : null
                });
              }
            }}
          />
        </div>

        <div className="flex flex-row items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMode(mode === 'vertical' ? 'horizontal' : 'vertical')}
            className="p-2 sm:p-2.5 bg-black/40 backdrop-blur-md border border-white/5 shadow-lg rounded-full transition-colors text-white/70 hover:text-white hover:bg-black/60 cursor-pointer"
            title={mode === 'vertical' ? 'Switch to Horizontal' : 'Switch to Vertical Scroll'}
          >
            {mode === 'vertical' ? (
              <MoveHorizontal className="w-3 h-3 sm:w-4 sm:h-4" />
            ) : (
              <MoveVertical className="w-3 h-3 sm:w-4 sm:h-4" />
            )}
          </button>

          <QuickReactToggleButton
            isReactInputOpen={qr.isReactInputOpen}
            setIsReactInputOpen={qr.setIsReactInputOpen}
          />

          <QuickReactViewAllButton setShowAllReacts={qr.setShowAllReacts} />

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="p-2 sm:p-2.5 bg-black/40 backdrop-blur-md border border-white/5 shadow-lg rounded-full transition-colors text-white/70 hover:text-white hover:bg-black/60 cursor-pointer"
            title="Share Page"
          >
            <Share2 className="w-3 h-3 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      <div
        className="absolute z-[110] flex w-[calc(100%-16px)] sm:w-full max-w-sm pointer-events-none transition-all duration-300 bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 justify-center"
        onClick={e => e.stopPropagation()}
      >
        {qr.isReactInputOpen && isUIVisible && (
          <QuickReactInputOverlay
            isReactInputOpen={qr.isReactInputOpen}
            setIsReactInputOpen={qr.setIsReactInputOpen}
            reactText={qr.reactText}
            setReactText={qr.setReactText}
            submitReact={handleQuickReactSubmit}
            isPremium={internalIsPremium}
            onNavigate={onNavigate}
            currentUser={currentUser}
            onRequireAuth={() => {
              triggerAuthUpsell(
                'Create a free account to drop Smart Comments, reactions, and hype your favorite moments!'
              );
            }}
            onRequirePremium={() => {
              setUpsellModal({
                title: 'Pro Custom Reactions',
                message:
                  'Typing custom text reactions on manga pages is an exclusive perk for Saturday AM+ members ($1.99/mo)!',
                target: 'sub',
                buttonText: 'Upgrade to Pro ($1.99)'
              });
            }}
          />
        )}
      </div>
    </div>
  );

  return createPortal(readerContent, document.body);
};