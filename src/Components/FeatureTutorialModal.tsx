import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  FileText,
  X,
  Sparkles,
  Flame,
  RefreshCw,
  ShieldCheck,
  Share2,
  Crown,
  Layers,
  Gift,
  Scissors,
  Ticket,
  Package
} from 'lucide-react';
import { supabase } from '../supabase';

export interface TutorialSlide {
  id: string;
  title: string;
  description: string;
  mediaUrl?: string;
  iconsList?: {
    icon: React.ReactNode;
    title: string;
    desc: string;
  }[];
}

export interface TutorialSlideOverride {
  id: string;
  title?: string;
  description?: string;
  mediaUrl?: string | null;
  hideIcons?: boolean;
}

export type TutorialsConfigMap = Record<string, TutorialSlideOverride[]>;

interface FeatureTutorialModalProps {
  tutorialId: string;
  slides: TutorialSlide[];
  forceOpen?: boolean;
  onClose?: () => void;
  version?: string;
}

export const TUTORIAL_IDS = {
  HOME_CONSOLE: 'home_page_basics',
  HYPE_HAVEN_PROFILE: 'hype_haven_profile',
  TRADING_CARD_RIP: 'trading_card_rip',
  ANNUAL_STARTER_BUNDLE: 'am_annual_bundle',
  HYPE_BOX_OPEN: 'hype_box_open'
} as const;

export const DEFAULT_HOME_CONSOLE_SLIDES: TutorialSlide[] = [
  {
    id: 'am-console',
    title: 'The AM Console & Gift Drops',
    description:
      'Your personal navigation bar at the bottom of the screen. Track your weekly Hype balance, jump to the Store, and watch your center avatar for a pulsing 24K Gold Notification Dot whenever a Golden Hype Box or Monthly Contest Prize drops into your inbox!',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/AMConsole.mp4'
  }
];

export const DEFAULT_HYPE_HAVEN_SLIDES: TutorialSlide[] = [
  {
    id: 'haven-overview',
    title: 'Welcome to Hype Haven',
    description:
      'Your personal collector showcase! Browse your 3D Trading Card Binder sets, spin your 3D Drum Card Skin Rolodex, equip exclusive character avatars, and display gold creator autographs.',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/UserProfileloadout.mp4'
  },
  {
    id: 'haven-share',
    title: 'Customize, Flex & Share',
    description:
      'Lock in your Top 5 favorite series, customize your Hype Haven backdrop, and tap Share Profile so friends and creators can inspect your 3D cards and leave comments on your Haven wall.',
    iconsList: [
      {
        icon: <Layers className="w-5 h-5" />,
        title: '3D Card Binder',
        desc: 'Inspect full-bleed parallax layers & track set completion.'
      },
      {
        icon: <Sparkles className="w-5 h-5" />,
        title: '3D Skin Rolodex',
        desc: 'Spin and equip stamped Hype Card skins.'
      },
      {
        icon: <Gift className="w-5 h-5" />,
        title: 'Golden Inbox & Wallet',
        desc: 'Unseal Hype Boxes & access private store promo codes.'
      },
      {
        icon: <Share2 className="w-5 h-5" />,
        title: 'Public Haven Link',
        desc: 'Share your loadout & binder progress anywhere.'
      }
    ]
  }
];

export const DEFAULT_TRADING_CARD_RIP_SLIDES: TutorialSlide[] = [
  {
    id: 'tc-rarities',
    title: '3D Foil Cards & Rarities',
    description:
      'Swipe across the foil seam to slash open your pack! Every card features multi-layer 3D parallax art across Common (1 Flame), Rare (2 Flames), and Ultra Rare Chase (4 Flames + animated plasma aura) tiers.',
    iconsList: [
      {
        icon: <Flame className="w-5 h-5" />,
        title: '1 / 2 / 4 Flame Pips',
        desc: 'Animated anime flames ignite underneath each pull to signal rarity.'
      },
      {
        icon: <Sparkles className="w-5 h-5" />,
        title: 'Climax Final Slot',
        desc: 'The final card in every multi-card pack guarantees a Rare or Ultra Rare hit.'
      }
    ]
  },
  {
    id: 'tc-reroll-hypes',
    title: '1x Wildcard Dupe Game',
    description:
      'Pulled a duplicate? On the Pack Summary screen you get 1 Wildcard Dupe Action per pack: reroll any single duplicate 1x within the same rarity tier, OR cash in a Rare (+1) or Ultra Rare (+2) duplicate for uncapped Vaulted Hypes!',
    iconsList: [
      {
        icon: <RefreshCw className="w-5 h-5" />,
        title: 'Reroll 1x In-Tier',
        desc: 'Take a fresh shot at an unowned card of the exact same rarity.'
      },
      {
        icon: <Flame className="w-5 h-5" />,
        title: 'Or Bank Vaulted Hypes',
        desc: 'Convert Rare/Ultra dupes into permanent Hypes, or keep extra binder copies.'
      }
    ]
  },
  {
    id: 'tc-pity',
    title: '10-Pack Ultra Rare Pity',
    description:
      'Bad luck streaks never last. Eligible store packs automatically build your Ultra Rare Pity meter—ramping up soft-pity odds on packs #8 and #9 before guaranteeing an Ultra Rare on pack #10!',
    iconsList: [
      {
        icon: <ShieldCheck className="w-5 h-5" />,
        title: 'Auto-Synced Pity Bar',
        desc: 'Track your exact packs remaining right above every sealed wrapper.'
      },
      {
        icon: <Sparkles className="w-5 h-5" />,
        title: 'No Intra-Pack Dupes',
        desc: 'Every slot inside a single booster pack rolls a distinct card ID.'
      }
    ]
  },
  {
    id: 'tc-hype-haven',
    title: 'Collect & Share in Hype Haven',
    description:
      'Every card you pull lands straight in your Hype Haven 3D Binder on your Profile. Tilt cards in full-screen 3D, track set checklists, and share your Hype Haven link to flex your collection!',
    iconsList: [
      {
        icon: <Layers className="w-5 h-5" />,
        title: 'Hype Haven Binder',
        desc: 'Filter by set and rarity or expand your full 50-slot checklist.'
      },
      {
        icon: <Share2 className="w-5 h-5" />,
        title: 'Flex Your Pulls',
        desc: 'Visitors can inspect your 3D cards and leave Haven wall comments.'
      }
    ]
  }
];

export const DEFAULT_ANNUAL_BUNDLE_SLIDES: TutorialSlide[] = [
  {
    id: 'sub-starter-overview',
    title: 'Saturday AM+ & The Starter Kit',
    description:
      'Unlock the entire diverse manga vault 100% ad-free, read new chapter drops 12 hours early, and save up to 60% on Collector Bundles plus $1.99 VIP Booster Packs in the Digital Store.',
    iconsList: [
      {
        icon: <Crown className="w-5 h-5" />,
        title: 'Official AM+ Starter Bundle',
        desc: '1-Yr PLUS Pass + 2 Card Skins + 1 Foil Pack + 5 Avatars + 10 Vaulted Hypes.'
      },
      {
        icon: <Package className="w-5 h-5" />,
        title: 'VIP Store Discounts',
        desc: '$1.99 Booster Packs & up to 60% off Collector Sets for Annual VIPs.'
      }
    ]
  }
];

export const DEFAULT_HYPE_BOX_OPEN_SLIDES: TutorialSlide[] = [
  {
    id: 'hb-unseal',
    title: 'Unsealing Your Golden Hype Box',
    description:
      'Swipe across the glowing golden seam (or tap Open) to slash the seal! Any Booster Packs or Bonus Cards inside stay sealed in foil so you can rip them next, and any Store Promo Vouchers save privately to your owner-only Profile Wallet.',
    iconsList: [
      {
        icon: <Scissors className="w-5 h-5" />,
        title: 'Katana Seam Slash',
        desc: 'Unseal guaranteed loot, mystery vault rolls, and nested foil packs.'
      },
      {
        icon: <Ticket className="w-5 h-5" />,
        title: 'Private Voucher Wallet',
        desc: 'Store discount codes stay hidden from visitors and ready to copy anytime.'
      }
    ]
  }
];

export const TUTORIAL_REGISTRY_META: {
  id: string;
  label: string;
  locationHint: string;
  defaultSlides: TutorialSlide[];
}[] = [
  {
    id: TUTORIAL_IDS.HOME_CONSOLE,
    label: '1. AM Console & Gift Drops',
    locationHint: 'Home Page (First Visit & ? Button)',
    defaultSlides: DEFAULT_HOME_CONSOLE_SLIDES
  },
  {
    id: TUTORIAL_IDS.HYPE_HAVEN_PROFILE,
    label: '2. Hype Haven & Profile Loadout',
    locationHint: 'User Profile Page (First Visit & ? Button)',
    defaultSlides: DEFAULT_HYPE_HAVEN_SLIDES
  },
  {
    id: TUTORIAL_IDS.TRADING_CARD_RIP,
    label: '3. 3D Trading Cards, Reroll & Pity',
    locationHint: 'Pack Opener (First Pack Rip & ? Button)',
    defaultSlides: DEFAULT_TRADING_CARD_RIP_SLIDES
  },
  {
    id: TUTORIAL_IDS.ANNUAL_STARTER_BUNDLE,
    label: '4. AM+ Annual & Starter Bundle',
    locationHint: 'Subscribe Page (First Non-PLUS Visit & ? Button)',
    defaultSlides: DEFAULT_ANNUAL_BUNDLE_SLIDES
  },
  {
    id: TUTORIAL_IDS.HYPE_BOX_OPEN,
    label: '5. Golden Hype Box Unsealing',
    locationHint: 'Hype Box Modal (First Gift Box Open & ? Button)',
    defaultSlides: DEFAULT_HYPE_BOX_OPEN_SLIDES
  }
];

const LOCAL_TUTORIALS_CACHE_KEY = 'am_tutorials_config_cache_v1';
let memTutorialsConfig: TutorialsConfigMap | null = null;
let inflightTutorialsFetch: Promise<TutorialsConfigMap> | null = null;

export const readCachedTutorialsConfig = (): TutorialsConfigMap => {
  if (memTutorialsConfig) return memTutorialsConfig;
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_TUTORIALS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        memTutorialsConfig = parsed;
        return parsed;
      }
    }
  } catch {}
  return {};
};

export const writeCachedTutorialsConfig = (cfg: TutorialsConfigMap) => {
  memTutorialsConfig = cfg;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_TUTORIALS_CACHE_KEY, JSON.stringify(cfg));
    } catch {}
    window.dispatchEvent(new CustomEvent('tutorialsConfigUpdated', { detail: cfg }));
  }
};

export const fetchLiveTutorialsConfig = async (force = false): Promise<TutorialsConfigMap> => {
  if (!force && memTutorialsConfig) return memTutorialsConfig;
  if (!force && inflightTutorialsFetch) return inflightTutorialsFetch;

  inflightTutorialsFetch = (async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('tutorials_config')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data?.tutorials_config && typeof data.tutorials_config === 'object') {
        const clean = data.tutorials_config as TutorialsConfigMap;
        memTutorialsConfig = clean;
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LOCAL_TUTORIALS_CACHE_KEY, JSON.stringify(clean));
          } catch {}
        }
        return clean;
      }
    } catch {}
    return readCachedTutorialsConfig();
  })();

  try {
    return await inflightTutorialsFetch;
  } finally {
    inflightTutorialsFetch = null;
  }
};

export const mergeSlidesWithOverrides = (
  baseSlides: TutorialSlide[],
  overrides?: TutorialSlideOverride[]
): TutorialSlide[] => {
  if (!Array.isArray(overrides) || overrides.length === 0) return baseSlides;

  const baseById = new Map(baseSlides.map(s => [s.id, s]));
  const merged: TutorialSlide[] = [];

  overrides.forEach(ov => {
    if (!ov || !ov.id) return;
    const base = baseById.get(ov.id);
    const hasCustomMedia =
      ov.mediaUrl !== undefined
        ? Boolean(ov.mediaUrl && String(ov.mediaUrl).trim())
        : Boolean(base?.mediaUrl);

    const resolvedMediaUrl =
      ov.mediaUrl !== undefined
        ? String(ov.mediaUrl || '').trim() || undefined
        : base?.mediaUrl;

    // When an admin uploads a custom MP4 or image (or checks hideIcons), let the media take the stage!
    const shouldHideIcons =
      Boolean(ov.hideIcons) ||
      (ov.mediaUrl !== undefined && hasCustomMedia && Boolean(base?.iconsList));

    merged.push({
      id: ov.id,
      title: ov.title !== undefined && ov.title.trim() ? ov.title : base?.title || 'Tutorial',
      description:
        ov.description !== undefined && ov.description.trim()
          ? ov.description
          : base?.description || '',
      mediaUrl: resolvedMediaUrl,
      iconsList: shouldHideIcons ? undefined : base?.iconsList
    });
  });

  // Preserve any new default slides not yet present in saved overrides
  baseSlides.forEach(bs => {
    if (!overrides.some(ov => ov?.id === bs.id)) {
      merged.push(bs);
    }
  });

  return merged.length > 0 ? merged : baseSlides;
};

export const isVideoTutorialUrl = (rawUrl?: string): boolean => {
  if (!rawUrl) return false;
  const clean = rawUrl.split('?')[0].split('#')[0].toLowerCase();
  return clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.mov');
};

// Bumping this version key clears out all old beta dismissals across every browser
const DEFAULT_TUTORIAL_VERSION = 'v2_live';

export const FeatureTutorialModal = ({
  tutorialId,
  slides,
  forceOpen = false,
  onClose,
  version = DEFAULT_TUTORIAL_VERSION
}: FeatureTutorialModalProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [overridesMap, setOverridesMap] = useState<TutorialsConfigMap>(() =>
    readCachedTutorialsConfig()
  );
  const [mediaLoadFailed, setMediaLoadFailed] = useState<Record<string, boolean>>({});

  const storageKey = `am_tutorial_${version}_${tutorialId}`;

  useEffect(() => {
    let mounted = true;
    fetchLiveTutorialsConfig().then(cfg => {
      if (mounted && cfg) setOverridesMap(cfg);
    });

    const handleConfigUpdate = (e: any) => {
      if (e?.detail && typeof e.detail === 'object') {
        setOverridesMap(e.detail);
      } else {
        fetchLiveTutorialsConfig(true).then(cfg => {
          if (mounted && cfg) setOverridesMap(cfg);
        });
      }
    };

    window.addEventListener('tutorialsConfigUpdated', handleConfigUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('tutorialsConfigUpdated', handleConfigUpdate);
    };
  }, []);

  const effectiveSlides = useMemo(
    () => mergeSlidesWithOverrides(slides, overridesMap?.[tutorialId]),
    [slides, overridesMap, tutorialId]
  );

  useEffect(() => {
    try {
      localStorage.removeItem(`am_tutorial_${tutorialId}`);
    } catch (_) {}

    const hasSeenTutorial = localStorage.getItem(storageKey);
    if (!hasSeenTutorial || forceOpen) {
      setIsOpen(true);
      setCurrentSlide(0);
    }
  }, [storageKey, tutorialId, forceOpen]);

  useEffect(() => {
    const handleReset = (e: any) => {
      if (!e.detail?.tutorialId || e.detail.tutorialId === tutorialId) {
        try {
          localStorage.removeItem(storageKey);
        } catch (_) {}
        setIsOpen(true);
        setCurrentSlide(0);
      }
    };

    window.addEventListener('replayTutorial', handleReset);
    return () => window.removeEventListener('replayTutorial', handleReset);
  }, [storageKey, tutorialId]);

  const handleClose = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      localStorage.setItem(storageKey, 'true');
    } catch (_) {}
    setIsOpen(false);
    if (onClose) onClose();
  };

  const nextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentSlide >= effectiveSlides.length - 1) {
      handleClose();
    } else {
      setCurrentSlide(prev => prev + 1);
    }
  };

  const prevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlide(prev => Math.max(0, prev - 1));
  };

  if (!isOpen || effectiveSlides.length === 0) return null;

  const safeIndex = Math.min(currentSlide, effectiveSlides.length - 1);
  const slide = effectiveSlides[safeIndex];
  const cleanMediaUrl = slide?.mediaUrl ? String(slide.mediaUrl).trim() : '';
  const hasWorkingMedia = Boolean(cleanMediaUrl) && !mediaLoadFailed[cleanMediaUrl];
  const isVideo = hasWorkingMedia && isVideoTutorialUrl(cleanMediaUrl);
  const hasIcons = Array.isArray(slide?.iconsList) && slide.iconsList.length > 0;
  const hasVisualPane = hasWorkingMedia || hasIcons;

  return (
    <div
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4 pb-20 md:p-6 md:pb-6 animate-fade-in overflow-y-auto"
      onClick={e => e.stopPropagation()}
      onPointerDown={e => e.stopPropagation()}
    >
      {hasVisualPane ? (
        /* =================================================================
           SPLIT MEDIA / ICON GRID LAYOUT (WHEN MP4, IMAGE, OR ICONS EXIST)
        ================================================================= */
        <div className="relative w-full max-w-5xl md:min-h-[380px] md:aspect-[21/9] bg-zinc-950 flex flex-col md:flex-row overflow-hidden border border-zinc-800 shadow-[0_0_50px_rgba(0,0,0,0.85)] rounded-xl md:rounded-2xl shrink-0 my-auto h-auto">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-3 right-3 md:top-4 md:right-4 z-50 p-2 bg-black/60 backdrop-blur-md border border-zinc-700 rounded-full text-zinc-400 hover:text-white hover:bg-black hover:border-[#fe9a00] transition-colors shadow-lg cursor-pointer"
            aria-label="Close tutorial"
          >
            <X className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <div className="w-full md:w-[45%] bg-gradient-to-r from-zinc-900 to-zinc-900/95 p-5 md:p-10 lg:p-12 flex flex-col justify-center z-10 shrink-0">
            <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-5 pr-10">
              <FileText className="w-5 h-5 md:w-7 md:h-7 text-[#fe9a00] shrink-0" />
              <h2 className="text-lg md:text-2xl lg:text-3xl font-black italic uppercase text-white tracking-wide leading-tight">
                {slide.title}
              </h2>
            </div>
            <div className="w-10 h-1 bg-[#fe9a00] mb-3 md:mb-5 shrink-0 rounded-full" />
            <p className="text-xs md:text-sm lg:text-base text-zinc-300 leading-relaxed font-medium">
              {slide.description}
            </p>
          </div>

          <div className="w-full md:w-[55%] relative bg-black shrink-0 flex items-center justify-center p-4 md:p-8">
            {hasWorkingMedia ? (
              isVideo ? (
                <div className="w-full aspect-video md:absolute md:inset-0 md:h-full md:w-full relative">
                  <video
                    key={cleanMediaUrl}
                    src={cleanMediaUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={() =>
                      setMediaLoadFailed(prev => ({ ...prev, [cleanMediaUrl]: true }))
                    }
                    className="absolute inset-0 w-full h-full object-contain object-center"
                  />
                </div>
              ) : (
                <div className="w-full aspect-video md:absolute md:inset-0 md:h-full md:w-full relative">
                  <img
                    key={cleanMediaUrl}
                    src={cleanMediaUrl}
                    alt={slide.title}
                    onError={() =>
                      setMediaLoadFailed(prev => ({ ...prev, [cleanMediaUrl]: true }))
                    }
                    className="absolute inset-0 w-full h-full object-contain object-center"
                  />
                </div>
              )
            ) : hasIcons ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:gap-4 w-full max-w-xl content-start md:content-center">
                {slide.iconsList!.map((item, index) => (
                  <div
                    key={index}
                    className="flex flex-row items-start gap-3 p-3 md:p-4 rounded-xl md:rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-[#fe9a00]/50 transition-colors shadow-lg"
                  >
                    <div className="p-2.5 bg-zinc-900 border border-[#fe9a00]/30 rounded-xl shadow-[0_0_15px_rgba(254,154,0,0.15)] text-[#fe9a00] shrink-0">
                      {item.icon}
                    </div>
                    <div className="flex flex-col pt-0.5 min-w-0">
                      <h4 className="text-white font-black uppercase tracking-wider text-[10.5px] md:text-xs mb-1 leading-tight">
                        {item.title}
                      </h4>
                      <p className="text-zinc-400 text-[9.5px] md:text-[10.5px] font-bold leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {hasWorkingMedia && (
              <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-zinc-900/95 to-transparent hidden md:block pointer-events-none z-10" />
            )}
          </div>
        </div>
      ) : (
        /* =================================================================
           INTENTIONAL TEXT-ONLY EDITORIAL CARD (ZERO EMPTY BLACK PANE!)
        ================================================================= */
        <div className="relative w-full max-w-2xl bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border-2 border-[#fe9a00]/60 shadow-[0_0_55px_rgba(254,154,0,0.18)] rounded-2xl md:rounded-3xl p-6 sm:p-10 md:p-12 shrink-0 my-auto overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-[#fe9a00]/10 blur-3xl pointer-events-none"
          />

          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 z-50 p-2 bg-black/70 backdrop-blur-md border border-zinc-700 rounded-full text-zinc-400 hover:text-white hover:bg-black hover:border-[#fe9a00] transition-colors shadow-lg cursor-pointer"
            aria-label="Close tutorial"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative z-10 flex flex-col items-start text-left space-y-4 pr-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[9.5px] font-black uppercase tracking-widest">
              <Sparkles className="w-3 h-3" />
              Saturday AM Guide • Step {safeIndex + 1} of {effectiveSlides.length}
            </span>

            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 md:w-8 md:h-8 text-[#fe9a00] shrink-0" />
              <h2 className="text-xl sm:text-2xl md:text-3xl font-black italic uppercase text-white tracking-wide leading-tight">
                {slide.title}
              </h2>
            </div>

            <div className="w-12 h-1 bg-[#fe9a00] rounded-full" />

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed font-medium pt-1">
              {slide.description}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col items-center mt-6 gap-3 md:gap-4 w-full max-w-5xl shrink-0 pb-4">
        <div className="flex items-center justify-between w-full max-w-xl px-4">
          <button
            type="button"
            onClick={prevSlide}
            disabled={safeIndex === 0}
            className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-800/80 border border-zinc-600 text-white disabled:opacity-30 hover:bg-zinc-700 transition-colors backdrop-blur-md cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <div className="flex items-center gap-3">
            {effectiveSlides.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setCurrentSlide(index);
                }}
                aria-label={`Go to slide ${index + 1}`}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  index === safeIndex
                    ? 'bg-[#fe9a00] scale-125 shadow-[0_0_10px_rgba(254,154,0,0.8)]'
                    : 'bg-zinc-600 hover:bg-zinc-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={nextSlide}
            className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-800/80 border border-zinc-600 text-white hover:bg-[#fe9a00] hover:text-black hover:border-[#fe9a00] transition-colors backdrop-blur-md cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
          </button>
        </div>

        <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-widest mt-1 text-center">
          {safeIndex === effectiveSlides.length - 1
            ? 'Click next to close'
            : 'Turn the page to continue'}
        </span>
      </div>
    </div>
  );
};

export const TutorialHelpButton = ({
  onClick
}: {
  onClick: (e: React.MouseEvent) => void;
}) => (
  <button
    type="button"
    onClick={e => {
      e.stopPropagation();
      onClick(e);
    }}
    className="p-1.5 md:p-2 bg-zinc-900/60 backdrop-blur-md border border-zinc-700 rounded-full text-zinc-400 hover:text-white hover:border-[#fe9a00] transition-colors shadow-lg cursor-pointer"
    title="View Tutorial"
  >
    <HelpCircle className="w-4 h-4 md:w-5 md:h-5" />
  </button>
);