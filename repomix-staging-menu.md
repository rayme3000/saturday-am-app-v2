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
- Only files matching these patterns are included: src/stagingFlag.ts, src/MainViews/HomePage.tsx, src/**/*Menu*, src/**/*Nav*
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  Components/
    FloatingPillNav.tsx
    HamburgerMenu.tsx
  MainViews/
    HomePage.tsx
  stagingFlag.ts
```

# Files

## File: src/stagingFlag.ts
```typescript
export const isStagingEnvironment = (): boolean => {
  if (import.meta.env.VITE_ENABLE_STAGING_FEATURES === 'true') return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  if (host === 'www.mangahype.com' || host === 'mangahype.com' || host === 'saturday-am-v2.pages.dev') {
    return false;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('staging') === '1') {
    try { sessionStorage.setItem('am_staging_preview', '1'); } catch {}
    return true;
  }
  try {
    if (sessionStorage.getItem('am_staging_preview') === '1') return true;
  } catch {}
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('staging') ||
    /^[a-z0-9-]+\.saturday-am-v2\.pages\.dev$/i.test(host)
  );
};
```

## File: src/Components/FloatingPillNav.tsx
```typescript
import { useUnopenedHypeBoxCount } from '../VirtualProfile/HypeBoxProfileBanner';
import { RenderFrameAnimations } from '../AmCommandCenter/FrameMaker';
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
import { supabase } from '../supabase';

const SEEN_STORE_PRODUCTS_KEY = 'am_seen_store_product_ids_v1';

// Feature flag: keep Global / Diverse Manga List hidden until official unveil
const SHOW_GLOBAL_MANGA_LIST = false;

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
    const unopenedGiftCount = useUnopenedHypeBoxCount(currentUser?.id || null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [activeStoreIds, setActiveStoreIds] = useState<string[]>([]);
    const [unseenShopCount, setUnseenShopCount] = useState<number>(0);
    const [isReaderOpen, setIsReaderOpen] = useState(false);
    const [overlayCount, setOverlayCount] = useState(0);

    const isPlusSubscriber = userTier === 'premium' || Boolean(currentUser?.is_premium);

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
      window.addEventListener('focus', handleStoreUpdated);
      return () => {
        window.removeEventListener('storeCatalogUpdated', handleStoreUpdated);
        window.removeEventListener('focus', handleStoreUpdated);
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
          {/* NON-SUBSCRIBER PLUS UPGRADE STRIP INSIDE CONSOLE (AUTO-HIDDEN FOR PLUS MEMBERS!) */}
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
              SHOW_GLOBAL_MANGA_LIST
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

            {SHOW_GLOBAL_MANGA_LIST && (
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
                  Global List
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
          <nav className="relative flex-1 sm:min-w-[400px] h-14 sm:h-16 bg-black/80 backdrop-blur-md border border-[#fe9a00] rounded-full flex items-center shadow-[0_10px_40px_rgba(0,0,0,0.8)] pointer-events-auto">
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
                  <RenderFrameAnimations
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
                : 'rotate-0 bg-black/80 border-[#fe9a00] hover:scale-105'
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
```

## File: src/Components/HamburgerMenu.tsx
```typescript
import { memo, useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  ShieldAlert,
  ExternalLink,
  Download,
  User,
  LogOut,
  Crown,
  HelpCircle,
  Share2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Layout
} from 'lucide-react';
import { supabase } from '../supabase';
import { FeedbackSupportView } from '../MainViews/FeedbackSupportView';

// Feature flag: keep Global / Diverse Manga List hidden until official unveil!
const SHOW_GLOBAL_MANGA_LIST = false;

const AD_STUDIO_ALLOWED_EMAILS = new Set([
  'rayme3000@gmail.com',
  'publisher@saturday-am.com',
  'dbillups1632@gmail.com'
]);

const KNOWN_CREATOR_EMAILS = new Set([
  'rayme3000@gmail.com',
  'publisher@saturday-am.com',
  'fsimmonds4@gmail.com',
  'dropkickanimation@gmail.com',
  'saturday.editorial@gmail.com',
  'odunze.oguguo@yahoo.com',
  'oscar.edfong@gmail.com',
  'erickpedrucciandre@yahoo.com',
  'jeyodin@gmail.com',
  'demetrene.billups@gmail.com',
  'saturdayam.writer@gmail.com'
]);

const KNOWN_CREATOR_USERNAMES = new Set([
  'rayme3000',
  'effessart',
  'jeyodin',
  'whytmanga',
  'whyt manga',
  'dropkickanimation'
]);

export const HamburgerMenu = memo(
  ({
    isOpen,
    onClose,
    onNavigate,
    onOpenFlexCard,
    userTier,
    currentUser,
    canInstall,
    onInstall,
    onLoginClick,
    onShareClick
  }: any) => {
    const [showHelpModal, setShowHelpModal] = useState(false);
    const [showSupportModal, setShowSupportModal] = useState(false);
    const [showMore, setShowMore] = useState(false);

    useEffect(() => {
      const handleOpenSupport = () => setShowSupportModal(true);
      window.addEventListener('openFeedbackSupport', handleOpenSupport);
      return () => window.removeEventListener('openFeedbackSupport', handleOpenSupport);
    }, []);

    useEffect(() => {
      if (!isOpen) return;
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
      return () => {
        window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
      };
    }, [isOpen]);

    if (!isOpen && !showSupportModal) return null;

    if (showSupportModal) {
      return (
        <FeedbackSupportView
          currentUser={currentUser}
          userTier={userTier}
          onBack={() => setShowSupportModal(false)}
        />
      );
    }

    const handleLogout = async () => {
      await supabase.auth.signOut();
      onClose();
    };

    const cleanEmail = String(currentUser?.email || '').trim().toLowerCase();
    const cleanUsername = String(currentUser?.username || '').trim().toLowerCase();
    const cleanRole = String(currentUser?.role || '').trim().toLowerCase();
    const isRevokedCreator = cleanRole === 'revoked_creator';

    const hasCreatorStudioAccess = Boolean(
      currentUser?.is_admin ||
        (!isRevokedCreator &&
          (Boolean(currentUser?.linked_creator_name) ||
            ['creator', 'core_creator', 'staff', 'influencer'].includes(cleanRole) ||
            KNOWN_CREATOR_EMAILS.has(cleanEmail) ||
            KNOWN_CREATOR_USERNAMES.has(cleanUsername)))
    );

    const isRegisteredUser = Boolean(currentUser && userTier !== 'visitor');

    const menuItems = [
      { name: 'AM Shop', action: 'shop', prefetch: () => import('../MainViews/Shop').then(mod => mod.Shop) },
      { name: 'Browse Library', action: 'browse', prefetch: () => import('../MainViews/Browse.tsx') },
      ...(SHOW_GLOBAL_MANGA_LIST
        ? [
            {
              name: 'Global Manga List',
              action: 'discover',
              prefetch: () => import('../MainViews/GlobalMangaListView')
            }
          ]
        : []),
      {
        name: 'Creators Roster',
        action: 'creators',
        prefetch: () => import('../MainViews/CreatorsPage').then(mod => ({ default: mod.CreatorsPage }))
      },
      {
        name: 'Profile',
        action: 'profile',
        prefetch: () => import('../VirtualProfile/UserProfile').then(mod => mod.UserProfile)
      },
      { name: 'My Bookshelf', action: 'faves', prefetch: () => import('../MainViews/MyFaves.tsx') },
      { name: 'Subscription', action: 'sub', prefetch: null },
      { name: 'AM News', action: 'news', prefetch: () => import('../MainViews/AMNewsPage').then(mod => mod.AMNewsPage) },
      { name: 'Leaderboards', action: 'leaderboard', prefetch: () => import('../MainViews/Leaderboard.tsx') },
      { name: 'Characters', action: 'characters', prefetch: null },
      { name: 'Settings', action: 'settings', prefetch: () => import('../MainViews/Settings.tsx') },
      { name: 'Feedback & Support', action: 'feedback-support', prefetch: null },
      {
        name: 'Legal & Privacy',
        action: 'legal',
        prefetch: () => import('../MainViews/LegalPages').then(mod => mod.LegalPages)
      }
    ];

    const visibleItems = showMore ? menuItems : menuItems.slice(0, 7);

    return (
      <div className="fixed inset-0 z-[200] bg-black animate-fade-in flex flex-col">
        <div className="p-6 flex justify-between items-center border-b border-zinc-900 shrink-0">
          <span className="text-[#fe9a00] font-black uppercase tracking-widest text-xs">Menu</span>
          <button onClick={onClose} className="p-2 text-white hover:text-[#fe9a00] cursor-pointer">
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-start px-8 sm:px-12 pt-8 pb-8 overflow-y-auto no-scrollbar">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-8">
            {!currentUser ? (
              <button
                onClick={() => {
                  onClose();
                  if (onLoginClick) onLoginClick();
                }}
                className="flex items-center gap-4 bg-[#fe9a00] text-black px-6 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-white hover:scale-105 transition-all shadow-[0_0_20px_rgba(254,154,0,0.4)] cursor-pointer"
              >
                <User className="w-6 h-6" /> Log In / Sign Up
              </button>
            ) : (
              <>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-4 bg-zinc-900 text-white border border-zinc-700 px-6 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-red-600 hover:border-red-600 hover:scale-105 transition-all shadow-lg cursor-pointer"
                >
                  <LogOut className="w-6 h-6" /> Log Out
                </button>
                {userTier === 'free' && (
                  <button
                    onClick={() => {
                      onClose();
                      onNavigate({ action: 'sub' });
                    }}
                    className="flex items-center gap-4 bg-gradient-to-r from-[#fe9a00] to-yellow-500 text-black px-6 py-4 rounded-2xl font-black uppercase tracking-widest hover:from-white hover:to-white hover:scale-105 transition-all shadow-[0_0_20px_rgba(254,154,0,0.4)] cursor-pointer"
                  >
                    <Crown className="w-6 h-6" /> Upgrade to Pro
                  </button>
                )}
              </>
            )}

            <button
              onClick={() => {
                onClose();
                if (onShareClick) onShareClick();
              }}
              className="flex items-center justify-center p-4 bg-zinc-900 border border-zinc-700 rounded-2xl hover:bg-[#fe9a00] hover:border-[#fe9a00] transition-all shadow-lg group cursor-pointer"
              title="Share App"
            >
              <Share2 className="w-6 h-6 text-zinc-400 group-hover:text-black transition-colors" />
            </button>

            <button
              onClick={() => setShowHelpModal(true)}
              className="flex items-center justify-center p-4 bg-zinc-900 border border-zinc-700 rounded-2xl hover:bg-[#fe9a00] hover:border-[#fe9a00] transition-all shadow-lg group cursor-pointer"
              title="Feature Guide"
            >
              <HelpCircle className="w-6 h-6 text-zinc-400 group-hover:text-black transition-colors" />
            </button>
          </div>

          {canInstall && (
            <button
              onClick={() => {
                onClose();
                onInstall();
              }}
              className="flex items-center gap-4 bg-white text-black px-6 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-[#fe9a00] hover:scale-105 transition-all mb-8 shadow-[0_0_20px_rgba(255,255,255,0.2)] w-max cursor-pointer"
            >
              <Download className="w-6 h-6" /> Install App
            </button>
          )}

          <div className="flex flex-wrap items-center gap-4 mb-8">
            {isRegisteredUser && (
              <button
                onClick={() => {
                  onClose();
                  if (onOpenFlexCard) onOpenFlexCard();
                }}
                className="flex items-center gap-4 bg-[#fe9a00] text-black px-6 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-white hover:scale-105 transition-all shadow-[0_0_20px_rgba(254,154,0,0.4)] w-max cursor-pointer"
              >
                <CreditCard className="w-6 h-6" /> Flex Hype Card
              </button>
            )}

            {hasCreatorStudioAccess && (
              <button
                onClick={() => {
                  onClose();
                  onNavigate({ action: 'creator-studio' });
                }}
                onMouseEnter={() => import('../MainViews/CreatorStudio').then(mod => mod.CreatorStudio)}
                className="flex items-center gap-3 bg-zinc-900 border-2 border-[#fe9a00] text-[#fe9a00] px-6 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-[#fe9a00] hover:text-black hover:scale-105 transition-all shadow-[0_0_25px_rgba(254,154,0,0.25)] w-max cursor-pointer"
              >
                <Sparkles className="w-6 h-6" /> Creator Studio
              </button>
            )}
          </div>

          <div className="flex flex-col gap-5 flex-1">
            {visibleItems.map(item => (
              <button
                key={item.action}
                onClick={() => {
                  if (item.action === 'feedback-support') {
                    onClose();
                    setShowSupportModal(true);
                    return;
                  }
                  onNavigate({ action: item.action });
                  onClose();
                }}
                onMouseEnter={item.prefetch ? () => item.prefetch!() : undefined}
                className="text-3xl sm:text-4xl font-black uppercase italic tracking-tighter text-white hover:text-[#fe9a00] text-left transition-colors py-1 cursor-pointer"
              >
                {item.name}
              </button>
            ))}

            <button
              onClick={() => setShowMore(!showMore)}
              className="flex items-center gap-2 text-xl sm:text-2xl font-black uppercase italic tracking-tighter text-zinc-500 hover:text-white text-left transition-colors py-1 mt-2 cursor-pointer"
            >
              {showMore ? (
                <>
                  <ChevronUp className="w-6 h-6" /> Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="w-6 h-6" /> See More
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-6 sm:px-12 border-t border-zinc-900 shrink-0 bg-black">
          <a
            href="https://www.saturday-am.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 text-2xl sm:text-3xl font-black uppercase italic tracking-tighter text-zinc-500 hover:text-white text-left transition-colors cursor-pointer"
          >
            Official Website <ExternalLink className="w-5 h-5 sm:w-6 sm:h-6" />
          </a>
          {currentUser?.is_admin && (
            <button
              onMouseEnter={() => import('../AmCommandCenter/AdminDashboard').catch(() => {})}
              onClick={() => {
                onNavigate({ action: 'admin' });
                onClose();
              }}
              className="flex items-center gap-4 text-2xl sm:text-3xl font-black uppercase italic tracking-tighter text-red-600 hover:text-red-400 text-left transition-colors mt-6 cursor-pointer"
            >
              Command Center <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          )}
          {AD_STUDIO_ALLOWED_EMAILS.has(cleanEmail) && (
            <button
              onClick={() => {
                onNavigate({ action: 'ad-studio' });
                onClose();
              }}
              className="flex items-center gap-4 text-2xl sm:text-3xl font-black uppercase italic tracking-tighter text-[#fe9a00] hover:text-white text-left transition-colors mt-4 cursor-pointer"
            >
              Banner & Ad Designer <Layout className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          )}
        </div>

        {showHelpModal && (
          <div
            className="fixed inset-0 z-[6000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in"
            onClick={() => setShowHelpModal(false)}
          >
            <div
              className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl relative flex flex-col max-h-[90vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center p-6 border-b border-zinc-800 bg-zinc-900 rounded-t-2xl">
                <h2 className="text-xl font-black italic uppercase tracking-wider text-[#fe9a00]">
                  Feature Guide
                </h2>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto no-scrollbar space-y-4 bg-black rounded-b-2xl text-xs text-zinc-400">
                <p>
                  Explore diverse shonen manga in the Vault, unseal Hype Boxes, showcase 3D trading
                  cards, Hype Card skins, and creator autographs in your Hype Haven, and support
                  creators directly with Hypes.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);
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
          const nowMs = Date.now();
          const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
          const droppingTodayCounts = new Map<string, number>();

          latestChapters.forEach((ch: any) => {
            if (!ch?.is_published || !ch?.series_slug) return;
            const rawIso = ch.publish_at || ch.created_at;
            if (!rawIso) return;
            if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) return;
            const chMs = new Date(rawIso).getTime();
            if (!isNaN(chMs) && nowMs - chMs >= -EARLY_ACCESS_LEAD_MS && nowMs - chMs <= threeDaysMs) {
              const slugKey = String(ch.series_slug).toLowerCase();
              droppingTodayCounts.set(slugKey, (droppingTodayCounts.get(slugKey) || 0) + 1);
            }
          });

          seriesList.forEach((s: any) => {
            if (!s?.slug || s.is_hidden) return;
            const slugKey = String(s.slug).toLowerCase();
            const isFreeOsw =
              isActiveOneShotWednesday(s, seriesList) && getOneShotRemainingMs(s, seriesList) > 0;
            const sMs = new Date(s.publish_at || s.created_at || 0).getTime();
            const isRecentDrop = !isNaN(sMs) && nowMs - sMs >= -EARLY_ACCESS_LEAD_MS && nowMs - sMs <= threeDaysMs;
            if ((isFreeOsw || isInOneShotDebutWindow(s, seriesList) || isRecentDrop) && !droppingTodayCounts.has(slugKey)) {
              droppingTodayCounts.set(slugKey, 1);
            }
          });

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
