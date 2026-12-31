import { memo, useState, useEffect, useCallback } from 'react';
import {
  Home,
  Library,
  Search,
  ShoppingCart,
  User,
  Plus,
  Trophy,
  Users,
  Newspaper,
  PenTool,
  Settings,
  Crown,
  ArrowRight
} from 'lucide-react';
import { useSeriesData } from '../userSeriesData';
import { supabase, getSyncAuthUserFromStorage } from '../supabase';
import { isStagingEnvironment } from '../stagingFlag';

const SEEN_STORE_PRODUCTS_KEY = 'am_seen_store_product_ids_v1';
const UNOPENED_COUNT_CACHE_KEY = (uid: string) => `am_unopened_box_count_${uid}`;

function useLightweightUnopenedBoxCount(userId: string | null): number {
  const effectiveUid = userId || getSyncAuthUserFromStorage()?.id || null;
  const [count, setCount] = useState<number>(() => {
    if (!effectiveUid || typeof window === 'undefined') return 0;
    try {
      return Number(sessionStorage.getItem(UNOPENED_COUNT_CACHE_KEY(effectiveUid)) || 0);
    } catch {
      return 0;
    }
  });

  const refresh = useCallback(async () => {
    if (!effectiveUid) {
      setCount(0);
      return;
    }
    try {
      const nowIso = new Date().toISOString();
      const { count: c, error } = await supabase
        .from('user_hype_box_inbox')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', effectiveUid)
        .eq('status', 'unopened')
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`);
      if (error) throw error;
      const next = Number(c || 0);
      setCount(next);
      try {
        sessionStorage.setItem(UNOPENED_COUNT_CACHE_KEY(effectiveUid), String(next));
      } catch {}
    } catch {
      setCount(0);
    }
  }, [effectiveUid]);

  useEffect(() => {
    refresh();
    window.addEventListener('hypeBoxInboxUpdated', refresh);
    return () => window.removeEventListener('hypeBoxInboxUpdated', refresh);
  }, [refresh]);

  return count;
}

const LightweightNavFrameOverlay = ({
  anim,
  color,
  imageUrl,
  frameScale = 115
}: {
  anim?: string;
  color?: string;
  imageUrl?: string | null;
  frameScale?: number;
}) => {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        style={{ transform: `scale(${(frameScale || 115) / 100})` }}
        className={`pointer-events-none absolute inset-0 w-full h-full object-contain z-20 ${
          anim === 'spin'
            ? 'animate-spin'
            : anim === 'pulse'
            ? 'animate-pulse'
            : ''
        }`}
      />
    );
  }
  if (!anim || anim === 'none') return null;
  return (
    <div
      aria-hidden="true"
      style={{ borderColor: color || '#fe9a00' }}
      className={`pointer-events-none absolute -inset-1 rounded-full border-2 z-20 ${
        anim === 'spin'
          ? 'border-dashed animate-spin'
          : 'animate-pulse'
      }`}
    />
  );
};

const HypeCardIcon = ({ className = 'w-5 h-5 sm:w-6 sm:h-6' }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x="2"
      y="4.5"
      width="20"
      height="15"
      rx="2.5"
      stroke="currentColor"
      strokeWidth="2"
    />
    <path
      d="M5.5 8H9"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M12 7.5C12 7.5 9 10.3 9 13C9 14.7 10.34 16.1 12 16.1C13.66 16.1 15 14.7 15 13C15 11.85 14.3 10.8 13.7 10.15C13.5 11.1 12.9 11.55 12.5 11.55C12.05 11.55 11.8 10.95 12.15 9.6C12.3 9.1 12 7.5 12 7.5Z"
      fill="currentColor"
    />
  </svg>
);

const GlobalMangaBookIcon = ({ className = 'w-5 h-5 sm:w-6 sm:h-6' }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="8.5" r="5.6" />
    <path d="M9.8 3.4c.5 1.1-.7 1.9-.6 3 .1 1.1 1.5 1.3 1.6 2.5.1 1.1-.8 1.9-.5 3.1" />
    <path d="M14.7 4.2c-.6 1-.2 2 .5 2.7.6.6.4 1.8-.3 2.5-.5.5-.5 1.5-.2 2.4" />
    <path d="M5.2 11.5L3.6 19.6c2.7-.8 5.6-.5 8.4.9 2.8-1.4 5.7-1.7 8.4-.9l-1.6-8.1" />
    <path d="M6.7 12.7l-1 5.1c2.1-.5 4.2-.3 6.3.8" />
    <path d="M17.3 12.7l1 5.1c-2.1-.5-4.2-.3-6.3.8" />
    <line x1="12" y1="16.2" x2="12" y2="20.5" />
  </svg>
);

const isStoreItemLiveNow = (item: any): boolean => {
  if (!item || !item.is_active) return false;
  if (item.product_type === 'avatar_pack' || item.product_type === 'single_avatar') return false;
  const now = Date.now();
  if (item.available_from) {
    const startMs = new Date(item.available_from).getTime();
    if (!isNaN(startMs) && now < startMs) return false;
  }
  if (item.available_until) {
    const endMs = new Date(item.available_until).getTime();
    if (!isNaN(endMs) && now > endMs) return false;
  }
  return true;
};

export const FloatingPillNav = memo(
  ({ currentView, onNavigate, currentUser, onOpenFlexCard, userTier, onUpsell }: any) => {
    const { vaultFrames = [] } = useSeriesData();
    const unopenedGiftCount = useLightweightUnopenedBoxCount(currentUser?.id || null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [activeStoreIds, setActiveStoreIds] = useState<string[]>([]);
    const [unseenShopCount, setUnseenShopCount] = useState<number>(0);
    const [isReaderOpen, setIsReaderOpen] = useState(false);
    const [overlayCount, setOverlayCount] = useState(0);

    const isPlusSubscriber = userTier === 'premium' || Boolean(currentUser?.is_premium);
    const showGlobalMangaList = isStagingEnvironment();

    useEffect(() => {
      const handleReaderToggle = (e: any) => {
        setIsReaderOpen(Boolean(e.detail?.isOpen));
        if (e.detail?.isOpen) setIsExpanded(false);
      };
      const handleOverlayToggle = (e: any) => {
        setOverlayCount(prev => Math.max(0, prev + (e.detail ? 1 : -1)));
        if (e.detail) setIsExpanded(false);
      };

      window.addEventListener('readerToggled', handleReaderToggle);
      window.addEventListener('appOverlayActive', handleOverlayToggle);
      return () => {
        window.removeEventListener('readerToggled', handleReaderToggle);
        window.removeEventListener('appOverlayActive', handleOverlayToggle);
      };
    }, []);

    const navAvatar = currentUser?.avatar_url || '';
    const navFrame = currentUser?.avatar_frame_id || currentUser?.frame_id || '';

    const dynamicFrame = vaultFrames.find((f: any) => f.id === navFrame);
    const hasCustomFrameArt = Boolean(dynamicFrame?.image_url);
    const dynBorder =
      dynamicFrame && !hasCustomFrameArt ? `2px solid ${dynamicFrame.border_color}` : 'none';
    const dynShadow =
      dynamicFrame?.glow_color && dynamicFrame.glow_color !== 'transparent'
        ? `0 0 10px ${dynamicFrame.glow_color}`
        : 'none';
    const dynAnim = dynamicFrame ? dynamicFrame.animation_style : 'none';

    const markAllStoreDropsSeen = useCallback((idsToMark: string[]) => {
      try {
        const raw = localStorage.getItem(SEEN_STORE_PRODUCTS_KEY);
        const existing: string[] = raw ? JSON.parse(raw) : [];
        const merged = Array.from(new Set([...existing, ...idsToMark]));
        localStorage.setItem(SEEN_STORE_PRODUCTS_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage errors
      }
      setUnseenShopCount(0);
    }, []);

    const checkUnseenStoreDrops = useCallback(async () => {
      try {
        const { data: prodRows } = await supabase
          .from('in_app_store_products')
          .select('id, product_type, is_active, available_from, available_until')
          .eq('is_active', true);

        const liveIds = (prodRows || [])
          .filter(isStoreItemLiveNow)
          .map((p: any) => String(p.id));

        setActiveStoreIds(liveIds);

        if (currentView === 'shop') {
          markAllStoreDropsSeen(liveIds);
          return;
        }

        let seenIds: string[] = [];
        try {
          const raw = localStorage.getItem(SEEN_STORE_PRODUCTS_KEY);
          seenIds = raw ? JSON.parse(raw) : [];
        } catch {
          seenIds = [];
        }

        const unseen = liveIds.filter(id => !seenIds.includes(id));
        setUnseenShopCount(unseen.length);
      } catch {
        // ignore network errors
      }
    }, [currentView, markAllStoreDropsSeen]);

    useEffect(() => {
      checkUnseenStoreDrops();
      const handleStoreUpdated = () => checkUnseenStoreDrops();
      window.addEventListener('storeCatalogUpdated', handleStoreUpdated);
      return () => {
        window.removeEventListener('storeCatalogUpdated', handleStoreUpdated);
      };
    }, [checkUnseenStoreDrops]);

    useEffect(() => {
      if (currentView === 'shop' && activeStoreIds.length > 0) {
        markAllStoreDropsSeen(activeStoreIds);
      }
    }, [currentView, activeStoreIds, markAllStoreDropsSeen]);

    const handleNav = (action: string) => {
      if (action === 'shop' && activeStoreIds.length > 0) {
        markAllStoreDropsSeen(activeStoreIds);
      }
      onNavigate({ action });
      setIsExpanded(false);
    };

    const handleOpenHypeCard = () => {
      setIsExpanded(false);
      const isVisitor = !currentUser || userTier === 'visitor';
      if (isVisitor) {
        if (onUpsell) {
          onUpsell({
            title: 'Create Free Account',
            message:
              'Create a free Saturday AM account to unlock your Virtual Hype Card, customize your card skin, and flex your stats!',
            target: 'signup',
            buttonText: 'Create Free Account'
          });
        } else {
          onNavigate({ action: 'signup' });
        }
      } else if (onOpenFlexCard) {
        onOpenFlexCard();
      } else {
        onNavigate({ action: 'profile' });
      }
    };

    if (isReaderOpen || overlayCount > 0) return null;

    return (
      <div className="fixed bottom-4 sm:bottom-8 left-0 w-full z-[150] pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col items-center pointer-events-none">
        {/* EXPANDABLE AM CONSOLE GRID */}
        <div
          className={`mb-4 bg-zinc-900/95 backdrop-blur-xl border border-zinc-700 rounded-3xl p-4 shadow-2xl transition-all duration-300 origin-bottom pointer-events-auto max-w-[94vw] ${
            isExpanded
              ? 'scale-100 opacity-100 translate-y-0'
              : 'scale-95 opacity-0 translate-y-8 pointer-events-none'
          }`}
        >
          {!isPlusSubscriber && currentView !== 'sub' && (
            <button
              type="button"
              onClick={() => handleNav('sub')}
              className="w-full mb-3.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(254,154,0,0.35)] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2 text-left min-w-0">
                <Crown className="w-4 h-4 fill-black shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-black uppercase tracking-widest leading-none">
                    Upgrade to Saturday AM+
                  </span>
                  <span className="block text-[8.5px] font-bold text-black/80 truncate mt-0.5">
                    12h Early Drops • $1.99 Foil Packs • Ad-Free Vault
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          <div
            className={`grid ${
              showGlobalMangaList
                ? 'grid-cols-4 sm:grid-cols-7'
                : 'grid-cols-3 sm:grid-cols-6'
            } gap-3.5 sm:gap-5 justify-center`}
          >
            <button
              onClick={() => handleNav('faves')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                  currentView === 'faves'
                    ? 'bg-[#fe9a00] text-black'
                    : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                }`}
              >
                <Library className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white whitespace-nowrap">
                Bookshelf
              </span>
            </button>

            <button
              onClick={() => handleNav('browse')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                  currentView === 'browse'
                    ? 'bg-[#fe9a00] text-black'
                    : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                }`}
              >
                <Search className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white whitespace-nowrap">
                Browse
              </span>
            </button>

            {showGlobalMangaList && (
              <button
                onClick={() => handleNav('discover')}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div
                  className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                    currentView === 'discover'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.4)]'
                      : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                  }`}
                >
                  <GlobalMangaBookIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white whitespace-nowrap">
                  Diverse List
                </span>
              </button>
            )}

            <button
              onClick={() => handleNav('creators')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                  currentView === 'creators'
                    ? 'bg-[#fe9a00] text-black'
                    : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                }`}
              >
                <PenTool className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white">
                Creators
              </span>
            </button>

            <button
              onClick={() => handleNav('characters')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                  currentView === 'characters'
                    ? 'bg-[#fe9a00] text-black'
                    : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                }`}
              >
                <Users className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white">
                Characters
              </span>
            </button>

            <button
              onClick={() => handleNav('news')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                  currentView === 'news'
                    ? 'bg-[#fe9a00] text-black'
                    : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                }`}
              >
                <Newspaper className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white whitespace-nowrap">
                AM News
              </span>
            </button>

            <button
              onClick={() => handleNav('settings')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className={`p-3 sm:p-4 rounded-2xl transition-colors ${
                  currentView === 'settings'
                    ? 'bg-[#fe9a00] text-black'
                    : 'bg-zinc-800 text-white group-hover:bg-[#fe9a00] group-hover:text-black'
                }`}
              >
                <Settings className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300 group-hover:rotate-90" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 group-hover:text-white whitespace-nowrap">
                Settings
              </span>
            </button>
          </div>
        </div>

        {/* NAV CONTAINER */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 w-[94%] sm:w-auto max-w-[500px]">
          {/* MAIN PILL */}
          <nav className="relative flex-1 sm:min-w-[400px] h-14 sm:h-16 bg-black/85 backdrop-blur-md border border-[#fe9a00] rounded-full flex items-center shadow-[0_10px_40px_rgba(0,0,0,0.8)] pointer-events-auto">
            {/* LEFT ICONS */}
            <div className="flex-1 flex justify-evenly items-center h-full pr-8 sm:pr-10">
              <button
                onClick={() => handleNav('home')}
                className="p-2 transition-transform hover:scale-110 cursor-pointer"
                title="Home"
              >
                <Home
                  className={`w-5 h-5 sm:w-6 sm:h-6 ${
                    currentView === 'home' ? 'text-[#fe9a00]' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                />
              </button>

              <button
                onClick={() => handleNav('leaderboard')}
                className="p-2 transition-transform hover:scale-110 cursor-pointer"
                title="Rankings"
              >
                <Trophy
                  className={`w-5 h-5 sm:w-6 sm:h-6 ${
                    currentView === 'leaderboard'
                      ? 'text-[#fe9a00]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                />
              </button>
            </div>

            {/* PROMINENT BREAKOUT AVATAR */}
            <button
              onClick={() => handleNav('profile')}
              onMouseEnter={() => import('../VirtualProfile/UserProfile').catch(() => {})}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 transition-transform hover:scale-105 z-20 cursor-pointer"
              title="Profile"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
                <div
                  className={`w-full h-full rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 transition-all shadow-2xl ${
                    !dynamicFrame ? 'border-[3px] border-[#fe9a00]' : ''
                  }`}
                  style={dynamicFrame ? { border: dynBorder, boxShadow: dynShadow } : {}}
                >
                  {navAvatar && navAvatar.trim() !== '' ? (
                    <img src={navAvatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User
                      className={`w-6 h-6 sm:w-8 sm:h-8 ${
                        currentView === 'profile' ? 'text-[#fe9a00]' : 'text-zinc-400'
                      }`}
                    />
                  )}
                </div>

                {dynamicFrame && (
                  <LightweightNavFrameOverlay
                    anim={dynAnim}
                    color={dynamicFrame.border_color}
                    imageUrl={dynamicFrame.image_url}
                    frameScale={dynamicFrame.frame_scale}
                  />
                )}
              </div>

              {unopenedGiftCount > 0 && (
                <span
                  title={`${unopenedGiftCount} Unopened Hype Box Gift${
                    unopenedGiftCount > 1 ? 's' : ''
                  }!`}
                  className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-30 flex h-4 min-w-[16px] items-center justify-center pointer-events-none"
                >
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-85" />
                  <span className="relative inline-flex items-center justify-center rounded-full h-4 min-w-[16px] px-1 bg-gradient-to-br from-yellow-200 via-yellow-400 to-[#fe9a00] border border-black text-black text-[9px] font-black leading-none shadow-[0_0_12px_rgba(250,204,21,0.95)]">
                    {unopenedGiftCount > 9 ? '9+' : unopenedGiftCount}
                  </span>
                </span>
              )}
            </button>

            {/* RIGHT ICONS */}
            <div className="flex-1 flex justify-evenly items-center h-full pl-8 sm:pl-10">
              <button
                onClick={handleOpenHypeCard}
                className="p-2 transition-transform hover:scale-110 cursor-pointer text-zinc-500 hover:text-[#fe9a00]"
                title="Hype Card"
              >
                <HypeCardIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <button
                onClick={() => handleNav('shop')}
                className="relative p-2 transition-transform hover:scale-110 cursor-pointer"
                title={
                  unseenShopCount > 0
                    ? `AM Shop (${unseenShopCount} New Drop${unseenShopCount > 1 ? 's' : ''}!)`
                    : 'AM Shop'
                }
              >
                <ShoppingCart
                  className={`w-5 h-5 sm:w-6 sm:h-6 ${
                    currentView === 'shop'
                      ? 'text-[#fe9a00]'
                      : unseenShopCount > 0
                      ? 'text-white'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                />

                {unseenShopCount > 0 && currentView !== 'shop' && (
                  <span className="absolute top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#fe9a00] opacity-75" />
                    <span className="relative inline-flex items-center justify-center rounded-full h-4 min-w-[16px] px-1 bg-[#fe9a00] border border-black text-black text-[9px] font-black leading-none shadow-[0_0_10px_rgba(254,154,0,0.8)]">
                      {unseenShopCount > 9 ? '9+' : unseenShopCount}
                    </span>
                  </span>
                )}
              </button>
            </div>
          </nav>

          {/* OUTSIDE PLUS BUTTON */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={`shrink-0 flex items-center justify-center w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] rounded-full backdrop-blur-md border shadow-[0_10px_40px_rgba(0,0,0,0.8)] pointer-events-auto transition-all duration-300 cursor-pointer ${
              isExpanded
                ? 'rotate-45 bg-zinc-800 border-zinc-700'
                : 'rotate-0 bg-black/85 border-[#fe9a00] hover:scale-105'
            }`}
            title="Expand Console"
          >
            <Plus className={`w-6 h-6 sm:w-7 sm:h-7 ${isExpanded ? 'text-red-500' : 'text-white'}`} />
          </button>
        </div>
      </div>
    );
  }
);