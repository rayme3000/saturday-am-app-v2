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
- Only files matching these patterns are included: src/App.tsx, src/Components/FeatureTutorialModal.tsx, src/AmCommandCenter/AdminDashboard.tsx, src/AmCommandCenter/HomeEditor.tsx, src/AmCommandCenter/HouseAdBuilder.tsx
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    AdminDashboard.tsx
    HomeEditor.tsx
    HouseAdBuilder.tsx
  Components/
    FeatureTutorialModal.tsx
  App.tsx
```

# Files

## File: src/Components/FeatureTutorialModal.tsx
```typescript
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, HelpCircle, FileText, X } from 'lucide-react';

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

interface FeatureTutorialModalProps {
  tutorialId: string; 
  slides: TutorialSlide[];
  forceOpen?: boolean; 
  onClose?: () => void;
  version?: string;
}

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

  const storageKey = `am_tutorial_${version}_${tutorialId}`;

  useEffect(() => {
    // 1. Clean up legacy beta keys from localStorage
    try {
      localStorage.removeItem(`am_tutorial_${tutorialId}`);
    } catch (_) {}

    // 2. Check current post-beta tutorial status
    const hasSeenTutorial = localStorage.getItem(storageKey);
    if (!hasSeenTutorial || forceOpen) {
      setIsOpen(true);
      setCurrentSlide(0);
    }
  }, [storageKey, tutorialId, forceOpen]);

  // Global listener to allow replaying tutorials on demand
  useEffect(() => {
    const handleReset = (e: any) => {
      if (!e.detail?.tutorialId || e.detail.tutorialId === tutorialId) {
        localStorage.removeItem(storageKey);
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
    if (currentSlide === slides.length - 1) {
      handleClose();
    } else {
      setCurrentSlide((prev) => prev + 1);
    }
  };

  const prevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlide((prev) => Math.max(0, prev - 1));
  };

  if (!isOpen || slides.length === 0) return null;

  const slide = slides[currentSlide];
  const isVideo = slide?.mediaUrl ? (slide.mediaUrl.endsWith('.mp4') || slide.mediaUrl.endsWith('.webm')) : false;

  return (
    <div 
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4 pb-20 md:p-6 md:pb-6 animate-fade-in overflow-y-auto"
      onClick={(e) => e.stopPropagation()} 
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="relative w-full max-w-5xl md:aspect-[21/9] bg-zinc-950 flex flex-col md:flex-row overflow-hidden border border-zinc-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] rounded-xl md:rounded-2xl shrink-0 my-auto h-auto">
        
        <button 
          onClick={handleClose}
          className="absolute top-3 right-3 md:top-4 md:right-4 z-50 p-2 bg-black/60 backdrop-blur-md border border-zinc-700 rounded-full text-zinc-400 hover:text-white hover:bg-black hover:border-[#fe9a00] transition-colors shadow-lg cursor-pointer"
          aria-label="Close tutorial"
        >
          <X className="w-5 h-5 md:w-6 md:h-6" />
        </button>

        <div className="w-full md:w-[45%] bg-gradient-to-r from-zinc-900 to-zinc-900/95 p-4 md:p-12 flex flex-col justify-center z-10 shrink-0">
          <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-6 pr-10">
            <FileText className="w-5 h-5 md:w-8 md:h-8 text-white shrink-0" />
            <h2 className="text-lg md:text-3xl font-black italic uppercase text-white tracking-wide leading-tight">{slide.title}</h2>
          </div>
          <div className="w-8 h-1 bg-[#fe9a00] mb-3 md:mb-6 shrink-0" />
          <p className="text-[11px] md:text-base text-zinc-300 leading-snug md:leading-relaxed font-medium">
            {slide.description}
          </p>
        </div>

        <div className="w-full md:w-[55%] relative bg-black shrink-0 flex items-center justify-center p-3 md:p-8">
          {slide.iconsList ? (
            <div className="grid grid-cols-2 gap-2 md:gap-6 w-full max-w-xl content-start md:content-center">
              {slide.iconsList.map((item, index) => (
                <div key={index} className="flex flex-col sm:flex-row items-start gap-2 md:gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-[#fe9a00]/50 transition-colors shadow-lg">
                  <div className="p-2 md:p-3 bg-zinc-900 border border-[#fe9a00]/30 rounded-lg md:rounded-xl shadow-[0_0_15px_rgba(254,154,0,0.15)] text-[#fe9a00] shrink-0">
                    <div className="scale-75 md:scale-100 origin-center">{item.icon}</div>
                  </div>
                  <div className="flex flex-col pt-1">
                    <h4 className="text-white font-black uppercase tracking-widest text-[10px] md:text-sm mb-1 leading-tight">{item.title}</h4>
                    <p className="text-zinc-400 text-[9px] md:text-[10px] font-bold leading-tight md:leading-relaxed line-clamp-3">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : isVideo && slide.mediaUrl ? (
            <div className="w-full aspect-video md:absolute md:inset-0 md:h-full md:w-full relative">
              <video 
                src={slide.mediaUrl} 
                autoPlay 
                loop 
                muted 
                playsInline
                className="absolute inset-0 w-full h-full object-contain object-center"
              />
            </div>
          ) : slide.mediaUrl ? (
            <div className="w-full aspect-video md:absolute md:inset-0 md:h-full md:w-full relative">
              <img 
                src={slide.mediaUrl} 
                alt={slide.title} 
                className="absolute inset-0 w-full h-full object-contain object-center"
                onError={(e) => { e.currentTarget.src = 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/placeholder-thumb.jpg'; }}
              />
            </div>
          ) : null}

          {!slide.iconsList && <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-zinc-900/95 to-transparent hidden md:block pointer-events-none z-10" />}
        </div>
      </div>

      <div className="flex flex-col items-center mt-6 md:mt-6 gap-3 md:gap-4 w-full max-w-5xl shrink-0 pb-4">
        <div className="flex items-center justify-between w-full px-4 md:px-32">
          <button 
            onClick={prevSlide}
            disabled={currentSlide === 0}
            className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-800/80 border border-zinc-600 text-white disabled:opacity-30 hover:bg-zinc-700 transition-colors backdrop-blur-md cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <div className="flex items-center gap-3">
            {slides.map((_, index) => (
              <div 
                key={index} 
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${index === currentSlide ? 'bg-[#fe9a00] scale-125 shadow-[0_0_10px_rgba(254,154,0,0.8)]' : 'bg-zinc-600'}`}
              />
            ))}
          </div>

          <button 
            onClick={nextSlide}
            className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-800/80 border border-zinc-600 text-white hover:bg-[#fe9a00] hover:text-black hover:border-[#fe9a00] transition-colors backdrop-blur-md cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
          </button>
        </div>

        <span className="text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-widest mt-1 md:mt-2 text-center">
          {currentSlide === slides.length - 1 ? 'Click next to close' : 'Turn the page to continue'}
        </span>
      </div>

    </div>
  );
};

export const TutorialHelpButton = ({ onClick }: { onClick: (e: React.MouseEvent) => void }) => (
  <button 
    onClick={(e) => { e.stopPropagation(); onClick(e); }}
    className="p-1.5 md:p-2 bg-zinc-900/60 backdrop-blur-md border border-zinc-700 rounded-full text-zinc-400 hover:text-white hover:border-[#fe9a00] transition-colors shadow-lg cursor-pointer"
    title="View Tutorial"
  >
    <HelpCircle className="w-4 h-4 md:w-5 md:h-5" />
  </button>
);
```

## File: src/AmCommandCenter/HouseAdBuilder.tsx
```typescript
import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Film,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Eye,
  Upload,
  CheckCircle2,
  ExternalLink,
  Zap,
  Power,
  Crop,
  Crown,
  Flame,
  Package,
  Clock,
  PlayCircle,
  BellRing,
  X,
  CreditCard,
  Layers,
  Volume2,
  VolumeX,
  AlertCircle
} from 'lucide-react';
import { supabase } from '../supabase';
import { GraphicAssetLibraryPicker } from '../Components/GraphicAssetLibraryPicker';
import { useSeriesData } from '../userSeriesData';
import {
  isRewardedAdsFeatureEnabled,
  setRewardedAdsFeatureEnabledLocal,
  syncRewardedAdsGlobalConfig
} from '../Components/RewardedAdModal';

export type AdPlacementMode = 'rewarded_unlock' | 'timed_popup' | 'both';

export interface HouseAdAssetOption {
  id: string;
  label: string;
  type: 'card_skin' | 'avatar' | 'custom';
  image_url: string;
  signature_stamps?: any[];
}

export interface HouseAdSignaturePreview {
  creator_name: string;
  signature_url: string;
}

export interface HouseAdCampaign {
  id: string;
  enabled?: boolean;
  placementMode?: AdPlacementMode;
  rewardDurationSeconds?: number;
  popupDelaySeconds?: number;
  popupFrequency?: 'once_per_session' | 'once_per_day' | 'always';
  linkedProductId?: string;
  badge: string;
  headline: string;
  subheadline: string;
  bullets: string[];
  ctaLabel: string;
  videoUrl?: string;
  backgroundImageUrl?: string;
  logoImageUrl?: string;
  featureImageUrl?: string;
  bgOverlayOpacity?: number;
  accentColor?: string;
  clickUrl?: string;
  actionType: 'external_url' | 'in_app_plus_upgrade';
  cropZoom?: number;
  cropPanX?: number;
  cropPanY?: number;
  bundleAssets?: HouseAdAssetOption[];
  avatarUrls?: string[];
  signaturePreviews?: HouseAdSignaturePreview[];
  priceLabel?: string;
  originalPriceLabel?: string;
  bonusHypes?: number;
  includeOneYrPass?: boolean;
  cardCount?: number;
}

const CLOUDFLARE_BASE_URL = 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev';
const GLOBAL_CONFIG_PATH = 'house-ads/global_config.json';

/**
 * Normalizes video URLs (converts single Imgur post links or .gifv links into direct .mp4 URLs)
 */
export const normalizeHouseAdVideoUrl = (rawUrl?: string): string => {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Convert .gifv to .mp4
  if (/\.gifv(\?.*)?$/i.test(trimmed)) {
    return trimmed.replace(/\.gifv(\?.*)?$/i, '.mp4');
  }

  // Convert direct i.imgur.com/<id>.gif to .mp4
  const directImgurMatch = trimmed.match(/^https?:\/\/i\.imgur\.com\/([a-zA-Z0-9]+)\.(gif|mp4|webm)$/i);
  if (directImgurMatch) {
    return `https://i.imgur.com/${directImgurMatch[1]}.mp4`;
  }

  // Convert non-album imgur.com/<id> to i.imgur.com/<id>.mp4
  const singleImgurPostMatch = trimmed.match(/^https?:\/\/(?:www\.|m\.)?imgur\.com\/(?!a\/|gallery\/|t\/)([a-zA-Z0-9]+)\/?$/i);
  if (singleImgurPostMatch) {
    return `https://i.imgur.com/${singleImgurPostMatch[1]}.mp4`;
  }

  return trimmed;
};

export const isImgurAlbumWebpageUrl = (rawUrl?: string): boolean => {
  if (!rawUrl) return false;
  return /^https?:\/\/(?:www\.|m\.)?imgur\.com\/(?:a|gallery)\/[a-zA-Z0-9]+/i.test(rawUrl.trim());
};

const CREATOR_ALIAS_GROUPS: string[][] = [
  ['odunze oguguo', 'whyt manga', 'whyt', 'odunze oguguo (whyt manga)'],
  ['jeyodin', 'jey odin'],
  ['raymond brown', 'rayme3000'],
  ['frank simmonds', 'effessart'],
  ['stefano romano', 'dropkickanimation'],
  ['erick pedrucci', 'eric pedrucci', 'erick perducci', 'eric perducci'],
  ['huzayfa umar', 'zayf', 'huzayfa umar (zayf)'],
  ['yvan soudy', 'staark', 'yvan soudy (staark)'],
  ['frederick l. jones', 'frederick jones', 'fred jones'],
  ['oscar fong', 'oscar ed fong'],
  ['jr de bard', 'j.r. de bard', 'jr debard']
];

const doCreatorNamesMatch = (nameA?: string, nameB?: string): boolean => {
  if (!nameA || !nameB) return false;
  const cleanA = String(nameA).trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanB = String(nameB).trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleanA || !cleanB) return false;
  if (cleanA === cleanB || cleanA.includes(cleanB) || cleanB.includes(cleanA)) return true;

  for (const group of CREATOR_ALIAS_GROUPS) {
    const aInGroup = group.some(
      alias => cleanA === alias || cleanA.includes(alias) || alias.includes(cleanA)
    );
    const bInGroup = group.some(
      alias => cleanB === alias || cleanB.includes(alias) || alias.includes(cleanB)
    );
    if (aInGroup && bInGroup) return true;
  }
  return false;
};

export const DEFAULT_HOUSE_AD_CAMPAIGNS: HouseAdCampaign[] = [
  {
    id: 'saturday_shop',
    enabled: true,
    placementMode: 'both',
    rewardDurationSeconds: 15,
    popupDelaySeconds: 5,
    popupFrequency: 'once_per_session',
    badge: 'Official Merch & Print',
    headline: 'THE SATURDAY SHOP',
    subheadline: 'Wear the Hype • Collect the Graphic Novels',
    bullets: [
      'Official Print Graphic Novels (Apple Black, Clock Striker, Hammer)',
      'Exclusive Streetwear, Hoodies, Tees & Collectibles',
      'Direct Support for Saturday AM Creators'
    ],
    ctaLabel: 'Shop Now',
    videoUrl: '',
    backgroundImageUrl: '',
    logoImageUrl: '',
    featureImageUrl: '',
    bgOverlayOpacity: 35,
    cropZoom: 110,
    cropPanX: 50,
    cropPanY: 35,
    accentColor: '#fe9a00',
    clickUrl: 'https://www.saturday-am.com/shop',
    actionType: 'external_url'
  },
  {
    id: 'battle_manga_game',
    enabled: true,
    placementMode: 'rewarded_unlock',
    rewardDurationSeconds: 15,
    popupDelaySeconds: 8,
    popupFrequency: 'once_per_session',
    badge: 'Upcoming Video Game',
    headline: 'SATURDAY AM: BATTLE MANGA',
    subheadline: '2D Tag-Team Anime Fighter • Wishlist Today',
    bullets: [
      '2D Tag-Team Anime Fighter Featuring Saturday AM All-Stars',
      'Unleash Ultimate Hype Attacks & Custom Assists',
      'Add to Your Wishlist Today to Support Launch!'
    ],
    ctaLabel: 'Wishlist Now',
    videoUrl: '',
    backgroundImageUrl: '',
    logoImageUrl: '',
    featureImageUrl: '',
    bgOverlayOpacity: 35,
    cropZoom: 110,
    cropPanX: 50,
    cropPanY: 35,
    accentColor: '#fe9a00',
    clickUrl: 'https://www.saturday-am.com',
    actionType: 'external_url'
  },
  {
    id: 'manga_hype_plus',
    enabled: true,
    placementMode: 'both',
    rewardDurationSeconds: 15,
    popupDelaySeconds: 6,
    popupFrequency: 'once_per_session',
    badge: 'Saturday AM+ PLUS',
    headline: 'MANGA HYPE PLUS ($1.99/MO)',
    subheadline: 'Read Without Limits • 12-Hr Early Access • 100% Ad-Free',
    bullets: [
      'Unlock Every Chapter Across All Series Immediately',
      '⚡ 12-Hour Early Access to All Mon / Wed / Sat Drops',
      '24/7 Access to the Completed Runs Vault + Exclusive Hypes'
    ],
    ctaLabel: 'Upgrade ($1.99/mo)',
    videoUrl: '',
    backgroundImageUrl: '',
    logoImageUrl: `${CLOUDFLARE_BASE_URL}/other%20icons/AM%20Hype%20icon%20full.png`,
    featureImageUrl: '',
    bgOverlayOpacity: 40,
    cropZoom: 110,
    cropPanX: 50,
    cropPanY: 35,
    accentColor: '#fe9a00',
    actionType: 'in_app_plus_upgrade'
  }
];

export const loadSavedHouseAdCampaigns = (): HouseAdCampaign[] => {
  try {
    const raw = localStorage.getItem('am_house_ad_campaigns_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to parse saved house ad campaigns:', e);
  }
  return DEFAULT_HOUSE_AD_CAMPAIGNS;
};

export const getActiveTimedPopupCampaigns = (): HouseAdCampaign[] => {
  return loadSavedHouseAdCampaigns().filter(
    c =>
      c.enabled !== false &&
      (c.placementMode === 'timed_popup' || c.placementMode === 'both')
  );
};

export const HouseAdVisualSlide: React.FC<{
  ad: HouseAdCampaign;
  allowAudio?: boolean;
}> = ({ ad, allowAudio = false }) => {
  const [isMuted, setIsMuted] = useState<boolean>(!allowAudio);
  const [videoLoadFailed, setVideoLoadFailed] = useState<boolean>(false);

  const resolvedVideoUrl = useMemo(
    () => normalizeHouseAdVideoUrl(ad.videoUrl),
    [ad.videoUrl]
  );

  useEffect(() => {
    setVideoLoadFailed(false);
  }, [resolvedVideoUrl]);

  useEffect(() => {
    setIsMuted(!allowAudio);
  }, [allowAudio]);

  const overlayOpacity = (ad.bgOverlayOpacity ?? 35) / 100;
  const accent = ad.accentColor || '#fe9a00';

  const avatars = ad.avatarUrls || [];
  const sigs = ad.signaturePreviews || [];
  const bundleAssets = ad.bundleAssets || [];
  const primaryHeroArt =
    ad.backgroundImageUrl ||
    bundleAssets[0]?.image_url ||
    ad.featureImageUrl ||
    avatars[0] ||
    '';

  const zoom = (ad.cropZoom ?? 115) / 100;
  const panX = ad.cropPanX ?? 50;
  const panY = ad.cropPanY ?? 35;

  const showVideoPlayer =
    Boolean(resolvedVideoUrl) &&
    !isImgurAlbumWebpageUrl(resolvedVideoUrl) &&
    !videoLoadFailed;

  return (
    <div
      className="w-full h-full relative overflow-hidden bg-zinc-950 select-none flex flex-col justify-between"
      style={{ containerType: 'inline-size' }}
    >
      {showVideoPlayer ? (
        <div className="absolute inset-0 overflow-hidden bg-black">
          <video
            key={resolvedVideoUrl}
            src={resolvedVideoUrl}
            poster={primaryHeroArt || undefined}
            autoPlay
            loop
            muted={isMuted}
            playsInline
            // @ts-expect-error referrerPolicy is supported in modern browsers for Imgur/CDN MP4s
            referrerPolicy="no-referrer"
            onError={() => setVideoLoadFailed(true)}
            className={`w-full h-full ${
              (ad.cropZoom ?? 100) > 100 ? 'object-cover' : 'object-contain'
            } transition-transform duration-200 pointer-events-none`}
            style={{
              objectPosition: `${panX}% ${panY}%`,
              transform: `scale(${(ad.cropZoom ?? 100) / 100})`,
              transformOrigin: `${panX}% ${panY}%`
            }}
          />
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setIsMuted(prev => !prev);
            }}
            className="absolute bottom-3 right-3 z-30 p-2 rounded-full bg-black/80 hover:bg-[#fe9a00] text-white hover:text-black border border-white/20 transition-colors cursor-pointer shadow-lg"
            title={isMuted ? 'Unmute Video' : 'Mute Video'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      ) : primaryHeroArt ? (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img
            src={primaryHeroArt}
            alt={ad.headline}
            className="w-full h-full object-cover transition-transform duration-200"
            style={{
              objectPosition: `${panX}% ${panY}%`,
              transform: `scale(${zoom})`,
              transformOrigin: `${panX}% ${panY}%`
            }}
          />
        </div>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-amber-950/35 to-black pointer-events-none" />
      )}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `linear-gradient(180deg, rgba(0,0,0,${Math.min(
            0.65,
            overlayOpacity * 0.55
          )}) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 64%, rgba(0,0,0,${Math.min(
            0.95,
            0.55 + overlayOpacity * 0.45
          )}) 100%)`
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-2 p-3 sm:p-4 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5">
          {ad.logoImageUrl && (
            <img
              src={ad.logoImageUrl}
              alt="Logo"
              className="h-6 sm:h-7 w-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] mr-1"
            />
          )}
          {ad.includeOneYrPass && (
            <span className="px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md border border-[#fe9a00]/80 text-white text-[8px] sm:text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg">
              <Crown className="w-2.5 h-2.5 text-[#fe9a00]" /> 1-Yr Pass
            </span>
          )}
          {Number(ad.bonusHypes) > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-950/90 backdrop-blur-md border border-yellow-300 text-yellow-200 text-[8px] sm:text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg">
              <Flame className="w-2.5 h-2.5 text-yellow-300 fill-yellow-300" /> +{ad.bonusHypes} Vaulted Hypes
            </span>
          )}
          {Number(ad.cardCount) > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md border border-white/20 text-zinc-100 text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
              {ad.cardCount} Card Skin{Number(ad.cardCount) > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {ad.priceLabel && (
          <div className="px-2.5 py-1 rounded-xl bg-black/90 backdrop-blur-md border-2 border-[#fe9a00] flex items-baseline gap-1.5 shadow-[0_0_20px_rgba(254,154,0,0.4)] shrink-0">
            {ad.originalPriceLabel && (
              <span className="text-[9px] font-black italic text-zinc-400 line-through">
                {ad.originalPriceLabel}
              </span>
            )}
            <span className="text-sm sm:text-base font-black italic text-[#fe9a00] leading-none">
              {ad.priceLabel}
            </span>
          </div>
        )}
      </div>

      <div
        className={`relative z-10 w-full px-3.5 sm:px-4 pb-3 pt-6 flex items-end justify-between gap-2.5 pointer-events-none ${
          showVideoPlayer ? 'pr-12' : ''
        }`}
      >
        <div className="min-w-0 flex-1">
          <h3
            className="font-black italic uppercase tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_10px_rgba(0,0,0,0.98)] break-words line-clamp-2"
            style={{
              fontSize: 'clamp(0.8rem, 3.2cqi, 1.2rem)'
            }}
          >
            {ad.headline}
          </h3>
          {ad.subheadline && (
            <p
              className="text-[8px] sm:text-[10px] font-black uppercase tracking-wider mt-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] line-clamp-1"
              style={{ color: accent }}
            >
              {ad.subheadline}
            </p>
          )}
        </div>

        {(avatars.length > 0 || sigs.length > 0) && (
          <div className="flex items-center gap-1.5 shrink-0">
            {avatars.length > 0 && (
              <div className="flex -space-x-2">
                {avatars.slice(0, 5).map((avUrl, idx) => (
                  <img
                    key={idx}
                    src={avUrl}
                    alt="Avatar"
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-950 shadow-md"
                  />
                ))}
              </div>
            )}

            {sigs.map((sig, idx) =>
              sig?.signature_url ? (
                <div
                  key={idx}
                  className="bg-black/85 border border-[#fe9a00]/50 rounded-lg px-1.5 py-0.5 flex flex-col items-center"
                >
                  <div className="w-10 sm:w-12 h-4 flex items-center justify-center">
                    <div
                      className="w-full h-full bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500"
                      style={{
                        WebkitMaskImage: `url('${sig.signature_url}')`,
                        WebkitMaskSize: 'contain',
                        WebkitMaskRepeat: 'no-repeat',
                        WebkitMaskPosition: 'center',
                        maskImage: `url('${sig.signature_url}')`,
                        maskSize: 'contain',
                        maskRepeat: 'no-repeat',
                        maskPosition: 'center'
                      }}
                    />
                  </div>
                  <span className="text-[5px] font-black uppercase tracking-widest text-[#fe9a00] truncate max-w-[58px]">
                    {sig.creator_name}
                  </span>
                </div>
              ) : null
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const HouseAdBuilder: React.FC<{
  setIsDirty?: (dirty: boolean) => void;
  Dropzone?: any;
}> = ({ setIsDirty, Dropzone }) => {
  const { cardSkins: seriesDataSkins = [], vaultAvatars: seriesDataAvatars = [] } = useSeriesData();

  const [campaigns, setCampaigns] = useState<HouseAdCampaign[]>(() => loadSavedHouseAdCampaigns());
  const [rewardedAdsEnabled, setRewardedAdsEnabled] = useState<boolean>(() =>
    isRewardedAdsFeatureEnabled()
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [videoUploadError, setVideoUploadError] = useState<string>('');
  const [showAllSkinsLibrary, setShowAllSkinsLibrary] = useState<boolean>(false);

  const [storeProducts, setStoreProducts] = useState<any[]>([]);
  const [dbSkins, setDbSkins] = useState<any[]>([]);
  const [dbAvatars, setDbAvatars] = useState<any[]>([]);
  const [creatorSignatures, setCreatorSignatures] = useState<any[]>([]);
  const [selectedImportProductId, setSelectedImportProductId] = useState<string>('');

  const [testModalMode, setTestModalMode] = useState<'rewarded' | 'timed_popup' | null>(null);
  const [testCountdown, setTestCountdown] = useState<number>(15);

  useEffect(() => {
    syncRewardedAdsGlobalConfig().then(
      (res: { enabled: boolean; campaigns?: HouseAdCampaign[] }) => {
        setRewardedAdsEnabled(res.enabled);
        if (res.campaigns && res.campaigns.length > 0) {
          setCampaigns(res.campaigns);
        }
      }
    );

    Promise.all([
      supabase
        .from('in_app_store_products')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('card_skins').select('*'),
      supabase.from('vault_card_skins').select('*'),
      supabase.from('vault_avatars').select('*'),
      supabase.from('creator_signatures').select('creator_name, signature_url')
    ]).then(([prodsRes, cardSkinsRes, vaultSkinsRes, avatarsRes, sigsRes]) => {
      const prods = prodsRes.data || [];
      if (prods.length > 0) {
        setStoreProducts(prods);
        setSelectedImportProductId(String(prods[0].id));
      }
      const combinedDbSkins = [
        ...(cardSkinsRes.data || []),
        ...(vaultSkinsRes.data || [])
      ];
      setDbSkins(combinedDbSkins);
      if (avatarsRes.data) setDbAvatars(avatarsRes.data);
      if (sigsRes.data) setCreatorSignatures(sigsRes.data);
    });
  }, []);

  const allMasterSkins = useMemo(() => {
    const map = new Map<string, any>();
    [...(seriesDataSkins || []), ...(dbSkins || [])].forEach((sk: any) => {
      if (sk && sk.id && sk.image_url) {
        map.set(String(sk.id), sk);
      }
    });
    return Array.from(map.values());
  }, [seriesDataSkins, dbSkins]);

  const allMasterAvatars = useMemo(() => {
    const map = new Map<string, any>();
    [...(seriesDataAvatars || []), ...(dbAvatars || [])].forEach((av: any) => {
      if (av && av.image_url) {
        map.set(String(av.image_url), av);
      }
    });
    return Array.from(map.values());
  }, [seriesDataAvatars, dbAvatars]);

  useEffect(() => {
    if (!testModalMode) return;
    if (testCountdown <= 0) return;
    const t = setInterval(() => {
      setTestCountdown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [testModalMode, testCountdown]);

  const persistGlobalConfigToStorage = async (
    nextEnabled: boolean,
    nextCampaigns: HouseAdCampaign[]
  ) => {
    const configObj = {
      rewardedAdsEnabled: nextEnabled,
      campaigns: nextCampaigns,
      updatedAt: new Date().toISOString()
    };

    try {
      await supabase.rpc('save_house_ad_config', { p_config: configObj });
    } catch (e) {
      console.warn('RPC house ad config sync note:', e);
    }

    try {
      const blob = new Blob([JSON.stringify(configObj, null, 2)], { type: 'application/json' });
      await supabase.storage
        .from('assets')
        .upload(GLOBAL_CONFIG_PATH, blob, { upsert: true, contentType: 'application/json' });
    } catch (e) {
      console.warn('Global config storage sync fallback to localStorage:', e);
    }
  };

  const handleToggleMasterFeature = async () => {
    const nextState = !rewardedAdsEnabled;
    setRewardedAdsEnabled(nextState);
    setRewardedAdsFeatureEnabledLocal(nextState);
    await persistGlobalConfigToStorage(nextState, campaigns);
    window.dispatchEvent(new Event('houseAdsUpdated'));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3500);
  };

  const activeCampaign = campaigns[selectedIdx] || campaigns[0];

  const updateActiveCampaign = (patch: Partial<HouseAdCampaign>) => {
    if (setIsDirty) setIsDirty(true);
    setCampaigns(prev =>
      prev.map((item, idx) => (idx === selectedIdx ? { ...item, ...patch } : item))
    );
  };

  const buildBundleAssetOptions = useMemo(() => {
    return (prod: any): HouseAdAssetOption[] => {
      if (!prod) return [];
      const options: HouseAdAssetOption[] = [];
      const seenUrls = new Set<string>();

      const rawSkinIds: string[] = [
        ...(Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : []),
        prod.card_skin_id,
        prod.card_skin_2_id
      ]
        .filter(Boolean)
        .map(String);

      rawSkinIds.forEach((id, idx) => {
        const sk = allMasterSkins.find(s => String(s.id) === String(id));
        if (sk?.image_url && !seenUrls.has(sk.image_url)) {
          seenUrls.add(sk.image_url);
          options.push({
            id: `skin_${sk.id}`,
            label: sk.name || `Hype Card #${idx + 1}`,
            type: 'card_skin',
            image_url: sk.image_url,
            signature_stamps: Array.isArray(sk.signature_stamps) ? sk.signature_stamps : []
          });
        }
      });

      [
        { url: prod.card_skin_url, name: prod.card_skin_name || 'Hype Card #1' },
        { url: prod.card_skin_2_url, name: prod.card_skin_2_name || 'Hype Card #2' }
      ].forEach((directCard, idx) => {
        if (directCard.url && !seenUrls.has(directCard.url)) {
          seenUrls.add(directCard.url);
          options.push({
            id: `direct_skin_${idx}`,
            label: directCard.name,
            type: 'card_skin',
            image_url: directCard.url
          });
        }
      });

      const avUrls: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      avUrls.forEach((url, idx) => {
        if (seenUrls.has(url)) return;
        seenUrls.add(url);
        const matchedAv = allMasterAvatars.find(a => a.image_url === url);
        const cleanAvName = matchedAv?.name
          ? matchedAv.name.replace(/mmwog/i, '').trim()
          : `Avatar #${idx + 1}`;
        options.push({
          id: `avatar_${idx}_${url.slice(-10)}`,
          label: cleanAvName,
          type: 'avatar',
          image_url: url
        });
      });

      return options;
    };
  }, [allMasterSkins, allMasterAvatars]);

  const handleImportFromStoreProduct = (productId: string) => {
    const prod = storeProducts.find(p => String(p.id) === String(productId));
    if (!prod) return;

    const allBundleAssets = buildBundleAssetOptions(prod);
    const skinAssets = allBundleAssets.filter(a => a.type === 'card_skin');
    const avatars: string[] = Array.isArray(prod.avatar_urls)
      ? prod.avatar_urls.filter(Boolean)
      : [];

    const autographs: string[] = Array.isArray(prod.autograph_creators)
      ? prod.autograph_creators.filter(Boolean)
      : [];

    const matchedSigs: HouseAdSignaturePreview[] = autographs
      .map(cName => {
        const found = creatorSignatures.find(
          s => s.signature_url && doCreatorNamesMatch(cName, s.creator_name)
        );
        return found ? { creator_name: cName, signature_url: found.signature_url } : null;
      })
      .filter(Boolean) as HouseAdSignaturePreview[];

    const price = Number(prod.listed_price_dollars || 0);
    const normalPrice = Number(prod.normal_price_dollars || 0);
    const priceLabel = price === 0 ? 'FREE' : `$${price}`;
    const originalPriceLabel =
      normalPrice > price && normalPrice > 0 ? `$${normalPrice}` : '';

    const primaryArt =
      skinAssets[0]?.image_url || allBundleAssets[0]?.image_url || avatars[0] || '';
    const bonusHypes = Number(prod.bonus_vaulted_hypes || 0);
    const includePass = Boolean(prod.include_1yr_sub);

    const subtitleParts: string[] = [];
    if (includePass) subtitleParts.push('1-Yr VIP Pass');
    if (bonusHypes > 0) subtitleParts.push(`+${bonusHypes} Vaulted Hypes`);
    if (skinAssets.length > 0) subtitleParts.push(`${skinAssets.length} Card Skins`);
    if (avatars.length > 0) subtitleParts.push(`${avatars.length} Avatars`);

    updateActiveCampaign({
      linkedProductId: String(prod.id),
      placementMode: activeCampaign.placementMode || 'both',
      badge: prod.promo_badge || 'SPECIAL EDITION DROP',
      headline: String(prod.title || 'SPECIAL BUNDLE').toUpperCase(),
      subheadline:
        subtitleParts.join(' • ') || prod.description || 'Limited-Time Collector Drop',
      ctaLabel: price === 0 ? 'Claim Free' : `Unlock (${priceLabel})`,
      backgroundImageUrl: primaryArt,
      bgOverlayOpacity: 35,
      cropZoom: 112,
      cropPanX: 50,
      cropPanY: 30,
      bundleAssets: allBundleAssets,
      avatarUrls: avatars,
      signaturePreviews: matchedSigs,
      priceLabel,
      originalPriceLabel,
      bonusHypes,
      includeOneYrPass: includePass,
      cardCount:
        skinAssets.length ||
        (Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids.length : 0),
      actionType: 'external_url',
      clickUrl: `/?view=shop&item=${encodeURIComponent(prod.slug || prod.id)}`
    });
  };

  const activeProductObj = useMemo(() => {
    const targetId = selectedImportProductId || activeCampaign.linkedProductId;
    return (
      storeProducts.find(p => String(p.id) === String(targetId)) || storeProducts[0] || null
    );
  }, [storeProducts, selectedImportProductId, activeCampaign.linkedProductId]);

  const liveBundleAssets = useMemo(() => {
    const fromProd = activeProductObj ? buildBundleAssetOptions(activeProductObj) : [];
    const savedAssets = activeCampaign.bundleAssets || [];
    const mergedMap = new Map<string, HouseAdAssetOption>();
    [...fromProd, ...savedAssets].forEach(item => {
      if (item && item.image_url) {
        mergedMap.set(item.image_url, item);
      }
    });
    return Array.from(mergedMap.values());
  }, [activeProductObj, buildBundleAssetOptions, activeCampaign.bundleAssets]);

  const includedHypeCardAssets = useMemo(
    () => liveBundleAssets.filter(a => a.type === 'card_skin'),
    [liveBundleAssets]
  );

  const includedAvatarAssets = useMemo(
    () => liveBundleAssets.filter(a => a.type === 'avatar'),
    [liveBundleAssets]
  );

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetField: 'backgroundImageUrl' | 'logoImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(targetField);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const filePath = `house-ads/${activeCampaign.id}_${targetField}_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('assets')
        .upload(filePath, file, { upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage.from('assets').getPublicUrl(filePath);
        if (data?.publicUrl) {
          updateActiveCampaign({ [targetField]: data.publicUrl });
          setUploadingField(null);
          return;
        }
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          updateActiveCampaign({ [targetField]: reader.result });
        }
        setUploadingField(null);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingField(null);
    }
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoUploadError('');
    setUploadingField('videoUrl');
    try {
      const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
      const contentType =
        file.type || (ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : 'video/mp4');
      const filePath = `house-ads/${activeCampaign.id}_video_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('assets')
        .upload(filePath, file, { upsert: true, contentType });

      if (!uploadError) {
        const { data } = supabase.storage.from('assets').getPublicUrl(filePath);
        if (data?.publicUrl) {
          updateActiveCampaign({ videoUrl: data.publicUrl });
          setUploadingField(null);
          e.target.value = '';
          return;
        }
      }

      // Local object URL fallback for immediate preview if bucket has size/policy restrictions
      const localPreviewUrl = URL.createObjectURL(file);
      updateActiveCampaign({ videoUrl: localPreviewUrl });
      if (uploadError) {
        setVideoUploadError(
          `Previewing locally (${uploadError.message}). For permanent hosting, upload to Cloudflare R2 and paste the .mp4 link.`
        );
      }
    } catch (err: any) {
      setVideoUploadError(err?.message || 'Failed to upload video file.');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const handleAddCampaign = () => {
    const newCamp: HouseAdCampaign = {
      id: `custom_ad_${Date.now()}`,
      enabled: true,
      placementMode: 'both',
      rewardDurationSeconds: 15,
      popupDelaySeconds: 5,
      popupFrequency: 'once_per_session',
      badge: 'Featured Spotlight',
      headline: 'NEW SATURDAY AM SPOTLIGHT',
      subheadline: 'Official Announcement & Special Offer',
      bullets: [],
      ctaLabel: 'Learn More',
      videoUrl: '',
      backgroundImageUrl: '',
      logoImageUrl: '',
      bgOverlayOpacity: 35,
      cropZoom: 112,
      cropPanX: 50,
      cropPanY: 35,
      accentColor: '#fe9a00',
      clickUrl: 'https://www.saturday-am.com',
      actionType: 'external_url'
    };
    setCampaigns(prev => [...prev, newCamp]);
    setSelectedIdx(campaigns.length);
    if (setIsDirty) setIsDirty(true);
  };

  const handleDeleteCampaign = async (idxToRemove: number) => {
    if (campaigns.length <= 1) return alert('Keep at least 1 active spotlight campaign.');
    if (!window.confirm('Delete this ad campaign?')) return;
    const next = campaigns.filter((_, i) => i !== idxToRemove);
    setCampaigns(next);
    setSelectedIdx(0);
    localStorage.setItem('am_house_ad_campaigns_v2', JSON.stringify(next));
    await persistGlobalConfigToStorage(rewardedAdsEnabled, next);
    window.dispatchEvent(new Event('houseAdsUpdated'));
  };

  const handleSaveAll = async () => {
    localStorage.setItem('am_house_ad_campaigns_v2', JSON.stringify(campaigns));
    setRewardedAdsFeatureEnabledLocal(rewardedAdsEnabled);
    await persistGlobalConfigToStorage(rewardedAdsEnabled, campaigns);
    sessionStorage.removeItem('am_timed_popup_shown_session');
    window.dispatchEvent(new Event('houseAdsUpdated'));
    if (setIsDirty) setIsDirty(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3500);
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset all campaigns back to default text and settings?')) return;
    setCampaigns(DEFAULT_HOUSE_AD_CAMPAIGNS);
    setSelectedIdx(0);
    localStorage.setItem('am_house_ad_campaigns_v2', JSON.stringify(DEFAULT_HOUSE_AD_CAMPAIGNS));
    await persistGlobalConfigToStorage(rewardedAdsEnabled, DEFAULT_HOUSE_AD_CAMPAIGNS);
    window.dispatchEvent(new Event('houseAdsUpdated'));
  };

  const currentPlacement: AdPlacementMode = activeCampaign.placementMode || 'both';
  const hasImgurAlbumUrl = isImgurAlbumWebpageUrl(activeCampaign.videoUrl);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-6xl space-y-6 text-white animate-fade-in">
      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
          rewardedAdsEnabled
            ? 'bg-emerald-950/40 border-emerald-500/50'
            : 'bg-zinc-950/90 border-amber-500/40'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              rewardedAdsEnabled
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                : 'bg-zinc-800 border-zinc-700 text-zinc-400'
            }`}
          >
            <Power className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-white">
                In-House Ads &amp; Popups Master Switch:
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
                  rewardedAdsEnabled
                    ? 'bg-emerald-500 text-black'
                    : 'bg-zinc-800 text-amber-400 border border-amber-500/40'
                }`}
              >
                {rewardedAdsEnabled ? 'LIVE / ENABLED' : 'DISABLED (PLUS PAYWALL ONLY)'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
              {rewardedAdsEnabled
                ? 'Active campaigns below will run as 15s Chapter-Unlock Reward Ads, Timed Promo Popups, or Both based on each campaign’s Delivery Mode.'
                : 'Currently turned OFF for live users. Click "Enable Ads & Popups" on the right to make your ads and popups show up on the live app!'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMasterFeature}
          className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
            rewardedAdsEnabled
              ? 'bg-zinc-900 hover:bg-red-950 text-red-400 border border-red-500/40'
              : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]'
          }`}
        >
          <Power className="w-4 h-4" />
          {rewardedAdsEnabled ? 'Disable Ads & Popups' : 'Enable Ads & Popups'}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-[#fe9a00] text-[10px] font-black uppercase tracking-widest mb-1">
            <Sparkles className="w-3.5 h-3.5" /> Saturday AM • In-House Ad &amp; Promo Popup Studio
          </div>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-white">
            Cinematic Spotlight &amp; Timed Popup Builder
          </h2>
          <p className="text-xs text-zinc-400 font-medium mt-0.5">
            Import any Store Bundle, visually pick any included Hype Card or Avatar (or upload an .MP4 video) as your BG art, and choose whether it runs as a Video Reward Ad or Timed Popup!
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3 py-2.5 rounded-xl bg-black border border-zinc-800 text-zinc-400 hover:text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="px-5 py-2.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Campaigns
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Saved! Global Video Reward Ad &amp; Timed Popup campaigns have been synced to Postgres.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {campaigns.map((camp, idx) => {
          const pMode = camp.placementMode || 'both';
          const modeTag =
            pMode === 'rewarded_unlock'
              ? '🎬 Reward Ad'
              : pMode === 'timed_popup'
              ? '⏱️ Timed Popup'
              : '⚡ Reward + Popup';
          return (
            <button
              key={camp.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 cursor-pointer border ${
                selectedIdx === idx
                  ? 'bg-[#fe9a00] text-black border-[#fe9a00] shadow-md'
                  : 'bg-black text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              <span>
                #{idx + 1} • {camp.headline.slice(0, 22)}
              </span>
              <span
                className={`text-[8px] px-1.5 py-0.5 rounded ${
                  selectedIdx === idx
                    ? 'bg-black/20 text-black'
                    : 'bg-zinc-900 text-[#fe9a00]'
                }`}
              >
                {modeTag}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleAddCampaign}
          className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Campaign
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-black/60 border border-zinc-800 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <span className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
              Editing Campaign #{selectedIdx + 1}
            </span>
            {campaigns.length > 1 && (
              <button
                type="button"
                onClick={() => handleDeleteCampaign(selectedIdx)}
                className="text-[10px] font-black uppercase tracking-widest text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Campaign
              </button>
            )}
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-widest text-white flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#fe9a00]" /> 1. Campaign Delivery Mode (Reward Ad vs. Timed Popup)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                {
                  id: 'rewarded_unlock',
                  title: 'Video Reward Ad',
                  desc: '15s countdown to unlock locked chapters',
                  icon: PlayCircle
                },
                {
                  id: 'timed_popup',
                  title: 'Timed Promo Popup',
                  desc: 'End-of-chapter & page-visit popup modal',
                  icon: BellRing
                },
                {
                  id: 'both',
                  title: 'Use for Both',
                  desc: 'Runs in Reward Ads & Upsell Popups',
                  icon: Zap
                }
              ].map(opt => {
                const Icon = opt.icon;
                const active = currentPlacement === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      updateActiveCampaign({ placementMode: opt.id as AdPlacementMode })
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-[#fe9a00]/15 border-[#fe9a00] text-white shadow-[0_0_15px_rgba(254,154,0,0.2)]'
                        : 'bg-black border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#fe9a00]">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.title}</span>
                    </div>
                    <span className="text-[9px] font-bold text-zinc-400 mt-1 block">
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
              {(currentPlacement === 'rewarded_unlock' || currentPlacement === 'both') && (
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                    Reward Ad Countdown (Sec)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={30}
                    value={activeCampaign.rewardDurationSeconds ?? 15}
                    onChange={e =>
                      updateActiveCampaign({
                        rewardDurationSeconds: Math.max(5, Number(e.target.value) || 15)
                      })
                    }
                    className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-black text-[#fe9a00]"
                  />
                </div>
              )}

              {(currentPlacement === 'timed_popup' || currentPlacement === 'both') && (
                <>
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                      Popup Delay After Load (Sec)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={activeCampaign.popupDelaySeconds ?? 5}
                      onChange={e =>
                        updateActiveCampaign({
                          popupDelaySeconds: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-black text-[#fe9a00]"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                      Popup Frequency
                    </label>
                    <select
                      value={activeCampaign.popupFrequency || 'once_per_session'}
                      onChange={e =>
                        updateActiveCampaign({
                          popupFrequency: e.target.value as any
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                    >
                      <option value="once_per_session">Once Per Session</option>
                      <option value="once_per_day">Once Per Day</option>
                      <option value="always">Every Page Visit</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-r from-zinc-950 via-amber-950/25 to-zinc-950 border-2 border-[#fe9a00]/60 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" /> 2. Import Store Product &amp; Pick Background Art
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                {storeProducts.length} Products
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedImportProductId}
                onChange={e => setSelectedImportProductId(e.target.value)}
                className="flex-1 bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
              >
                {storeProducts.length === 0 ? (
                  <option value="">No store products found</option>
                ) : (
                  storeProducts.map(prod => (
                    <option key={prod.id} value={prod.id}>
                      {prod.title} (${prod.listed_price_dollars ?? 0} •{' '}
                      {prod.product_type === 'bundle' ? 'Bundle' : prod.product_type})
                    </option>
                  ))
                )}
              </select>

              <button
                type="button"
                disabled={!selectedImportProductId}
                onClick={() => handleImportFromStoreProduct(selectedImportProductId)}
                className="px-4 py-2.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-[0_0_15px_rgba(254,154,0,0.3)]"
              >
                <Sparkles className="w-3.5 h-3.5 fill-black" /> Auto-Fill from Product
              </button>
            </div>

            <div className="pt-3 border-t border-zinc-800/90 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" /> Included Hype Card Art ({includedHypeCardAssets.length}) — Click to Use as Hero BG:
                </span>
                {allMasterSkins.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSkinsLibrary(prev => !prev)}
                    className="text-[9px] font-black uppercase tracking-widest text-zinc-300 hover:text-[#fe9a00] underline cursor-pointer"
                  >
                    {showAllSkinsLibrary
                      ? 'Hide Full Card Skin Vault'
                      : `Browse All ${allMasterSkins.length} Card Skins`}
                  </button>
                )}
              </div>

              {includedHypeCardAssets.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {includedHypeCardAssets.map(cardAsset => {
                    const isSelectedBg =
                      activeCampaign.backgroundImageUrl === cardAsset.image_url;
                    return (
                      <button
                        key={cardAsset.id}
                        type="button"
                        onClick={() =>
                          updateActiveCampaign({
                            backgroundImageUrl: cardAsset.image_url,
                            bundleAssets: liveBundleAssets
                          })
                        }
                        className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-black ${
                          isSelectedBg
                            ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50 shadow-[0_0_20px_rgba(254,154,0,0.45)]'
                            : 'border-zinc-700 hover:border-[#fe9a00]'
                        }`}
                      >
                        <div className="w-full aspect-[1.58] bg-zinc-900 overflow-hidden relative">
                          <img
                            src={cardAsset.image_url}
                            alt={cardAsset.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[7px] font-black uppercase tracking-widest shadow">
                            Hype Card Art
                          </span>
                          {isSelectedBg && (
                            <span className="absolute top-1.5 right-1.5 bg-emerald-400 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded shadow">
                              ✓ Active BG
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] font-black italic uppercase tracking-wider text-white truncate w-full px-2.5 py-1.5 text-left bg-zinc-950">
                          {cardAsset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[10px] text-zinc-400 font-bold bg-black/50 border border-zinc-800 rounded-xl p-3">
                  Click <strong>&ldquo;Browse All {allMasterSkins.length} Card Skins&rdquo;</strong> on the right to pick any Hype Card artwork from your Vault!
                </div>
              )}

              {showAllSkinsLibrary && allMasterSkins.length > 0 && (
                <div className="bg-black/80 border border-zinc-800 rounded-xl p-3 space-y-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block">
                    All Vault Hype Card Skins ({allMasterSkins.length}) — Click Any Card to Use Its Art:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                    {allMasterSkins.map((sk: any) => {
                      const isSelectedBg = activeCampaign.backgroundImageUrl === sk.image_url;
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() =>
                            updateActiveCampaign({
                              backgroundImageUrl: sk.image_url
                            })
                          }
                          className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-zinc-950 ${
                            isSelectedBg
                              ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/40'
                              : 'border-zinc-800 hover:border-zinc-500'
                          }`}
                        >
                          <div className="w-full aspect-[1.58] bg-zinc-900 overflow-hidden relative">
                            <img
                              src={sk.image_url}
                              alt={sk.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            {isSelectedBg && (
                              <span className="absolute top-1 right-1 bg-emerald-400 text-black text-[7px] font-black uppercase px-1.5 py-0.5 rounded">
                                ✓ Active
                              </span>
                            )}
                          </div>
                          <span className="text-[8px] font-black uppercase text-zinc-200 truncate w-full px-2 py-1 text-center">
                            {sk.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {includedAvatarAssets.length > 0 && (
              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-purple-400" /> Included Character Avatars ({includedAvatarAssets.length}) — Click to Use as Hero BG:
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {includedAvatarAssets.map(avAsset => {
                    const isSelectedBg = activeCampaign.backgroundImageUrl === avAsset.image_url;
                    return (
                      <button
                        key={avAsset.id}
                        type="button"
                        onClick={() =>
                          updateActiveCampaign({
                            backgroundImageUrl: avAsset.image_url,
                            bundleAssets: liveBundleAssets
                          })
                        }
                        className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-black ${
                          isSelectedBg
                            ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50'
                            : 'border-zinc-800 hover:border-zinc-600 opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div className="w-full aspect-square bg-zinc-900 overflow-hidden relative">
                          <img
                            src={avAsset.image_url}
                            alt={avAsset.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          {isSelectedBg && (
                            <span className="absolute top-1 right-1 bg-emerald-400 text-black text-[6px] font-black uppercase px-1 rounded">
                              ✓
                            </span>
                          )}
                        </div>
                        <span className="text-[7px] font-black uppercase text-zinc-300 truncate w-full px-1 py-1 text-center bg-zinc-950">
                          {avAsset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-widest text-white flex items-center gap-1.5">
                <Crop className="w-4 h-4 text-[#fe9a00]" /> 3. Crop, Zoom &amp; Pan Selected Background Art / Video
              </span>
              <button
                type="button"
                onClick={() =>
                  updateActiveCampaign({
                    cropZoom: 105,
                    cropPanX: 50,
                    cropPanY: 35,
                    bgOverlayOpacity: 30
                  })
                }
                className="text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
              >
                Reset Crop
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                  <span>Art / Video Zoom</span>
                  <span className="text-[#fe9a00]">{activeCampaign.cropZoom ?? 115}%</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={250}
                  value={activeCampaign.cropZoom ?? 115}
                  onChange={e => updateActiveCampaign({ cropZoom: Number(e.target.value) })}
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                  <span>Horizontal Pan (X)</span>
                  <span className="text-[#fe9a00]">{activeCampaign.cropPanX ?? 50}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeCampaign.cropPanX ?? 50}
                  onChange={e => updateActiveCampaign({ cropPanX: Number(e.target.value) })}
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                  <span>Vertical Pan (Y)</span>
                  <span className="text-[#fe9a00]">{activeCampaign.cropPanY ?? 35}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeCampaign.cropPanY ?? 35}
                  onChange={e => updateActiveCampaign({ cropPanY: Number(e.target.value) })}
                  className="w-full accent-[#fe9a00]"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                <span>Bottom Vignette Shade (For Headline Contrast)</span>
                <span className="text-[#fe9a00]">{activeCampaign.bgOverlayOpacity ?? 35}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={90}
                value={activeCampaign.bgOverlayOpacity ?? 35}
                onChange={e => updateActiveCampaign({ bgOverlayOpacity: Number(e.target.value) })}
                className="w-full accent-[#fe9a00]"
              />
            </div>
          </div>

          <div className="space-y-4 bg-zinc-900/70 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-white">
              <ImageIcon className="w-4 h-4 text-[#fe9a00]" /> Custom Upload or Video Override (Optional)
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  Custom Background Image URL (Or click a Hype Card / Avatar above)
                </label>
                {activeCampaign.backgroundImageUrl && (
                  <button
                    type="button"
                    onClick={() => updateActiveCampaign({ backgroundImageUrl: '' })}
                    className="text-[9px] font-black uppercase text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Clear Image
                  </button>
                )}
              </div>
              <GraphicAssetLibraryPicker
                defaultCategory="video_reward"
                buttonLabel="Choose Reward / Ad Image from Graphic Library"
                currentUrl={activeCampaign.backgroundImageUrl || ''}
                onSelect={url => updateActiveCampaign({ backgroundImageUrl: url })}
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Paste image URL or upload..."
                  value={activeCampaign.backgroundImageUrl || ''}
                  onChange={e => updateActiveCampaign({ backgroundImageUrl: e.target.value })}
                  className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-[#fe9a00]"
                />
                {!Dropzone && (
                  <label className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-[#fe9a00] text-zinc-200 hover:text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === 'backgroundImageUrl' ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleFileUpload(e, 'backgroundImageUrl')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5" /> Optional .MP4 Video Ad (Plays video instead of still art)
                </label>
                {activeCampaign.videoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      updateActiveCampaign({ videoUrl: '' });
                      setVideoUploadError('');
                    }}
                    className="text-[9px] font-black uppercase text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Clear Video
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Paste direct .mp4 URL or click Upload .MP4..."
                  value={activeCampaign.videoUrl || ''}
                  onChange={e => {
                    setVideoUploadError('');
                    updateActiveCampaign({
                      videoUrl: normalizeHouseAdVideoUrl(e.target.value)
                    });
                  }}
                  className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-emerald-400"
                />

                <label className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.25)]">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === 'videoUrl' ? 'Uploading...' : 'Upload .MP4'}
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleVideoFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {hasImgurAlbumUrl && (
                <div className="bg-amber-950/70 border border-amber-500/60 text-amber-200 rounded-xl p-2.5 text-[10px] font-bold flex items-start gap-2 leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Imgur Album Link Detected (`imgur.com/a/...`):</strong> Imgur album webpages hide the actual `.mp4` filename. Either click <strong className="text-emerald-400">&ldquo;Upload .MP4&rdquo;</strong> on the right to upload your video file directly from your PC, or right-click the playing video on Imgur and select <strong className="text-white">&ldquo;Copy video address&rdquo;</strong> (`https://i.imgur.com/...mp4`).
                  </span>
                </div>
              )}

              {videoUploadError && (
                <p className="text-[10px] text-amber-300 font-bold">{videoUploadError}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                Top Badge Label
              </label>
              <input
                type="text"
                value={activeCampaign.badge}
                onChange={e => updateActiveCampaign({ badge: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                Main Headline (Auto-scales so full title is always visible)
              </label>
              <input
                type="text"
                value={activeCampaign.headline}
                onChange={e => updateActiveCampaign({ headline: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                Subheadline / Perks Strip
              </label>
              <input
                type="text"
                value={activeCampaign.subheadline}
                onChange={e => updateActiveCampaign({ subheadline: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                Price Tag Badge
              </label>
              <input
                type="text"
                placeholder="e.g. $24.99"
                value={activeCampaign.priceLabel || ''}
                onChange={e => updateActiveCampaign({ priceLabel: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-[#fe9a00] font-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-800">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                CTA Button Text
              </label>
              <input
                type="text"
                value={activeCampaign.ctaLabel}
                onChange={e => updateActiveCampaign({ ctaLabel: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                Button Action
              </label>
              <select
                value={activeCampaign.actionType}
                onChange={e =>
                  updateActiveCampaign({
                    actionType: e.target.value as 'external_url' | 'in_app_plus_upgrade'
                  })
                }
                className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold"
              >
                <option value="external_url">Open URL / Store Item Link</option>
                <option value="in_app_plus_upgrade">Open In-App PLUS Upgrade</option>
              </select>
            </div>

            {activeCampaign.actionType === 'external_url' && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
                  Destination URL
                </label>
                <input
                  type="text"
                  value={activeCampaign.clickUrl || ''}
                  onChange={e => updateActiveCampaign({ clickUrl: e.target.value })}
                  className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold"
                />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="bg-black/80 border border-zinc-800 rounded-2xl p-4 space-y-3.5 sticky top-6">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Live Modal Preview (Cinematic Hero Crop)
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                {currentPlacement === 'rewarded_unlock'
                  ? 'Reward Ad Mode'
                  : currentPlacement === 'timed_popup'
                  ? 'Timed Popup Mode'
                  : 'Reward + Popup'}
              </span>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="px-3.5 py-2.5 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-widest">
                    {activeCampaign.badge}
                  </span>
                  {currentPlacement === 'timed_popup' ? (
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-300">
                      Featured Store Drop
                    </span>
                  ) : (
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-300">
                      Unlocking in {activeCampaign.rewardDurationSeconds ?? 15}s...
                    </span>
                  )}
                </div>

                {currentPlacement === 'timed_popup' && (
                  <span className="p-1 rounded-full bg-zinc-900 text-zinc-400 border border-zinc-800">
                    <X className="w-3 h-3" />
                  </span>
                )}
              </div>

              <div className="relative w-full aspect-video bg-black overflow-hidden">
                <HouseAdVisualSlide ad={activeCampaign} />
                {currentPlacement !== 'timed_popup' && (
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-zinc-800 z-20">
                    <div className="h-full bg-[#fe9a00] w-1/3" />
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                    {activeCampaign.badge}
                  </p>
                  <p className="text-xs font-black text-white leading-snug break-words">
                    {activeCampaign.headline}
                  </p>
                </div>
                <span className="px-3.5 py-2 rounded-xl bg-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shrink-0 shadow-[0_0_15px_rgba(254,154,0,0.3)]">
                  {activeCampaign.ctaLabel} <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTestCountdown(activeCampaign.rewardDurationSeconds ?? 15);
                  setTestModalMode('rewarded');
                }}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5" /> Test as Reward Ad
              </button>

              <button
                type="button"
                onClick={() => {
                  setTestCountdown(0);
                  setTestModalMode('timed_popup');
                }}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" /> Test Timed Popup
              </button>
            </div>
          </div>
        </div>
      </div>

      {testModalMode && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setTestModalMode(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl overflow-hidden max-w-2xl w-full shadow-[0_0_60px_rgba(254,154,0,0.35)]"
          >
            <div className="px-5 py-3.5 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-full bg-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest">
                  {activeCampaign.badge}
                </span>
                {testModalMode === 'rewarded' ? (
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {testCountdown > 0
                      ? `Chapter Unlocking in ${testCountdown}s...`
                      : '✓ Chapter Unlocked!'}
                  </span>
                ) : (
                  <span className="text-xs font-black uppercase tracking-wider text-zinc-300">
                    Special Event Spotlight
                  </span>
                )}
              </div>

              {(testModalMode === 'timed_popup' || testCountdown === 0) && (
                <button
                  type="button"
                  onClick={() => setTestModalMode(null)}
                  className="p-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="relative w-full aspect-video bg-black overflow-hidden">
              <HouseAdVisualSlide ad={activeCampaign} allowAudio={true} />
            </div>

            <div className="p-5 bg-zinc-950 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  {activeCampaign.badge}
                </span>
                <h4 className="text-base sm:text-lg font-black italic uppercase text-white leading-snug break-words">
                  {activeCampaign.headline}
                </h4>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (activeCampaign.clickUrl) {
                      window.open(activeCampaign.clickUrl, '_blank');
                    }
                  }}
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(254,154,0,0.4)] cursor-pointer"
                >
                  {activeCampaign.ctaLabel} <ExternalLink className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setTestModalMode(null)}
                  className="px-4 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-black uppercase tracking-widest border border-zinc-800 cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

## File: src/AmCommandCenter/AdminDashboard.tsx
```typescript
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { HomeEditor } from './HomeEditor';
import { SeriesEditor } from './SeriesEditor';
import { ChapterUploader } from './ChapterUploader';
import { GlobalMangaManager } from './GlobalMangaManager';
import { ReleaseScheduler } from './ReleaseScheduler';
import { HouseAdBuilder } from './HouseAdBuilder';
import { AvatarMaker } from './AvatarMaker';
import { StickerMaker } from './StickerMaker';
import { CardSkinMaker } from './CardSkinMaker';
import { TradingCardMaker } from './TradingCardMaker';
import { TankobonCoverMaker } from './TankobonCoverMaker';
import { HypeBoxStudioTab } from './HypeBoxStudioTab';
import { isStagingEnvironment } from '../stagingFlag';
import { FrameMaker } from './FrameMaker';
import { ModerationDashboard } from './ModerationDashboard';
import { UserManager } from './UserManager';
import { StoreManager } from './StoreManager';
import { ShopifyAssetGen } from './ShopifyAssetGen';
import { GraphicAssetLibraryPicker } from '../Components/GraphicAssetLibraryPicker';
import { LeaderboardPrizeManager } from './LeaderboardPrizeManager';
import { CreatorPayoutTracker } from './CreatorPayoutTracker';
import { resolveCreatorStripeAccountId } from '../MainViews/CreatorsPage';
import { supabase } from '../supabase';
import {
  Bell,
  Send,
  BookOpen,
  Star,
  Sparkles,
  Newspaper,
  Key,
  Trash2,
  Mic,
  PenTool,
  XCircle,
  CreditCard,
  Flame,
  Gift,
  Settings2,
  Users,
  ShieldAlert,
  Download,
  Loader2,
  Eye,
  EyeOff,
  Search,
  Link2,
  Copy,
  Check,
  DollarSign,
  UserX,
  UserCheck,
  Lock,
  Layers,
  Upload,
  Globe
} from 'lucide-react';
import { useSeriesData } from '../userSeriesData';

const CREATOR_SERIES_FALLBACK_MAP: Record<string, string[]> = {
  'raymond brown': ['bully-eater', 'bully-eater-annual-one-shot'],
  'odunze oguguo': ['apple-black', 'apple-black-annual-one-shot', 'apple-black-origins'],
  'odunze oguguo (whyt manga)': ['apple-black', 'apple-black-annual-one-shot', 'apple-black-origins'],
  'whyt manga': ['apple-black', 'apple-black-annual-one-shot', 'apple-black-origins'],
  'kiba fabio augusto': ['apple-black-annual-one-shot'],
  'stephanie williams': ['apple-black-origins'],
  'frederick l. jones': [
    'clock-striker',
    'clock-striker-annual-one-shot',
    'fan-x-boy',
    'saturday-wars',
    'mmwog',
    'yellow-stringer'
  ],
  'issaka galadima': ['clock-striker'],
  'mike saharat srimuang': ['clock-striker-annual-one-shot'],
  'frank simmonds': ['fan-x-boy'],
  'kristina andabak': ['grimmheim'],
  'erick pedrucci': ['gun-bone', 'hammer-annual-one-shot'],
  'fred tornager': ['gunhild'],
  'jeyodin': ['hammer', 'hammer-annual-one-shot'],
  'bon idle': ['henshin'],
  'stefano romano': ['maximo', 'maximo-world-warrior'],
  'pap souleye fall': ['oblivion-rouge'],
  'huzayfa umar': ['orisha'],
  'huzayfa umar (zayf)': ['orisha'],
  'yvan soudy': ['redskin'],
  'yvan soudy (staark)': ['redskin'],
  'eddy frye': ['saturday-wars'],
  'morganne walker': ['soul-beat'],
  'oscar fong': ['mmwog'],
  'tony dawkins': ['titan-king'],
  'jr de bard': ['underground'],
  'goeffrey jean-louis': ['yellow-stringer'],
  'angélica rosales': ['yellow-stringer-annual-one-shot'],
  'angelica rosales': ['yellow-stringer-annual-one-shot'],
  'austin harvey-younis': ['zarqa'],
  'staniel russell': ['zephyr']
};

const normalizeNameForMatch = (val: string): string =>
  String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const useUnsavedWarning = (hasUnsavedChanges: boolean) => {
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);
};

export const isCreatorInviteRow = (row: any): boolean => {
  if (!row) return false;
  const code = String(row.code || '').toUpperCase();
  const orderNum = String(row.order_number || '');
  const tier = String(row.tier || '');
  return (
    code.startsWith('SAM-CR-') ||
    orderNum.startsWith('CREATOR_INVITE:') ||
    tier.startsWith('creator_invite:')
  );
};

export const parseCreatorInviteMeta = (row: any): { creatorName: string; role: string } => {
  const orderNum = String(row?.order_number || '');
  if (orderNum.startsWith('CREATOR_INVITE:')) {
    const parts = orderNum.split(':');
    return {
      creatorName: parts[1] || row?.buyer_name || 'Creator',
      role: parts[2] || 'creator'
    };
  }
  const tier = String(row?.tier || '');
  if (tier.startsWith('creator_invite:')) {
    const parts = tier.split(':');
    return {
      creatorName: parts[1] || row?.buyer_name || 'Creator',
      role: parts[2] || 'creator'
    };
  }
  return {
    creatorName: row?.buyer_name || 'Creator',
    role: 'creator'
  };
};

const CreatorManagerHub = () => {
  const [subTab, setSubTab] = useState<'directory' | 'onboarding' | 'payouts'>('directory');
  const [creators, setCreators] = useState<any[]>([]);
  const [allProfiles, setAllProfiles] = useState<any[]>([]);
  const [creatorUsers, setCreatorUsers] = useState<any[]>([]);
  const [inviteLinks, setInviteLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [updatingName, setUpdatingName] = useState<string | null>(null);

  const [editingStripeCreator, setEditingStripeCreator] = useState<string | null>(null);
  const [stripeInputVal, setStripeInputVal] = useState('');
  const [showRawStripeInput, setShowRawStripeInput] = useState(false);
  const [savingStripe, setSavingStripe] = useState(false);

  const [inviteCreatorName, setInviteCreatorName] = useState('');
  const [inviteRole, setInviteRole] = useState<'creator' | 'core_creator' | 'staff'>('creator');
  const [inviteExpireDays] = useState(14);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const fetchCreatorManagerData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        { data: creatorRows },
        { data: seriesRows },
        { data: profileRows },
        { data: adminDirRows },
        { data: promoRows }
      ] = await Promise.all([
        supabase.from('series_creators').select('*').order('name', { ascending: true }),
        supabase.from('series').select('*'),
        supabase
          .from('profiles')
          .select('id, username, first_name, last_name, email, avatar_url, role, linked_creator_name, is_premium, creator_terms_accepted_at')
          .limit(10000),
        supabase.rpc('get_admin_user_directory', { p_search: '', p_limit: 5000, p_offset: 0 }),
        supabase.from('promo_codes').select('*').order('created_at', { ascending: false })
      ]);

      const profileMap = new Map<string, any>();
      (profileRows || []).forEach((p: any) => {
        if (p.id) {
          profileMap.set(String(p.id), {
            ...p,
            email: String(p.email || '').trim()
          });
        }
      });

      if (Array.isArray(adminDirRows)) {
        adminDirRows.forEach((u: any) => {
          if (!u.id) return;
          const uid = String(u.id);
          const existing = profileMap.get(uid);
          if (existing) {
            profileMap.set(uid, {
              ...existing,
              email: existing.email || String(u.email || '').trim(),
              username: existing.username || u.username || ''
            });
          } else {
            profileMap.set(uid, {
              id: uid,
              username: u.username || String(u.email || '').split('@')[0] || 'User',
              email: String(u.email || '').trim(),
              role: u.role || 'reader',
              linked_creator_name: u.linked_creator_name || null,
              is_premium: Boolean(u.is_premium)
            });
          }
        });
      }

      const mergedProfiles = Array.from(profileMap.values());
      setAllProfiles(mergedProfiles);

      const invites = (promoRows || []).filter(isCreatorInviteRow);
      setInviteLinks(invites);

      const seriesBySlug = new Map<string, any>();
      const seriesStripeBySlug = new Map<string, string>();
      (seriesRows || []).forEach((s: any) => {
        if (s.slug) {
          seriesBySlug.set(String(s.slug).toLowerCase(), s);
          if (s.creator_stripe_account_id) {
            seriesStripeBySlug.set(s.slug, s.creator_stripe_account_id);
          }
        }
      });

      const getSeriesListForCreatorName = (cName: string, explicitSlugs: string[]) => {
        const normC = normalizeNameForMatch(cName);
        const parenMatch = cName.toLowerCase().match(/^(.+?)\s*\((.+?)\)$/);
        const nameParts = parenMatch
          ? [normC, normalizeNameForMatch(parenMatch[1]), normalizeNameForMatch(parenMatch[2])]
          : [normC];

        const slugSet = new Set<string>(explicitSlugs.map(s => String(s).toLowerCase()));
        (CREATOR_SERIES_FALLBACK_MAP[cName.toLowerCase()] || []).forEach(s =>
          slugSet.add(s.toLowerCase())
        );

        (seriesRows || []).forEach((s: any) => {
          const authorRaw = String(s.creator_name || '').toLowerCase();
          const authorSegments = authorRaw
            .split(/[,&/•|]+|\band\b/i)
            .map(seg => normalizeNameForMatch(seg))
            .filter(Boolean);
          if (nameParts.some(p => p && authorSegments.includes(p)) && s.slug) {
            slugSet.add(String(s.slug).toLowerCase());
          }
        });

        const resolvedSeriesObjs: any[] = [];
        slugSet.forEach(sl => {
          const found = seriesBySlug.get(sl);
          if (found) resolvedSeriesObjs.push(found);
          else resolvedSeriesObjs.push({ slug: sl, title: sl.replace(/-/g, ' ') });
        });
        return resolvedSeriesObjs;
      };

      const unique = new Map<string, any>();
      (creatorRows || []).forEach((row: any) => {
        if (!row.name) return;
        const key = row.name.trim();
        const normKey = key.toLowerCase();
        const dbStripe =
          row.stripe_account_id || seriesStripeBySlug.get(row.series_slug) || '';
        const effectiveStripeId = resolveCreatorStripeAccountId(key, dbStripe);

        const rowStudioEnabled =
          row.studio_enabled !== undefined
            ? Boolean(row.studio_enabled)
            : String(row.role || '').toLowerCase() !== 'revoked_creator';

        if (!unique.has(normKey)) {
          unique.set(normKey, {
            name: key,
            role: row.role || 'Creator',
            avatar_url: row.avatar_url,
            email: row.email || '',
            is_visible: row.is_visible !== false,
            studio_enabled: rowStudioEnabled,
            series_slugs: row.series_slug ? [row.series_slug] : [],
            has_direct_payout: Boolean(effectiveStripeId && effectiveStripeId.startsWith('acct_')),
            db_stripe_id: dbStripe || ''
          });
        } else {
          const existing = unique.get(normKey)!;
          if (row.is_visible === false) existing.is_visible = false;
          if (row.studio_enabled === false || String(row.role || '').toLowerCase() === 'revoked_creator') {
            existing.studio_enabled = false;
          }
          if (row.series_slug && !existing.series_slugs.includes(row.series_slug)) {
            existing.series_slugs.push(row.series_slug);
          }
          if (effectiveStripeId && effectiveStripeId.startsWith('acct_')) {
            existing.has_direct_payout = true;
          }
          if (dbStripe && !existing.db_stripe_id) {
            existing.db_stripe_id = dbStripe;
          }
          if (!existing.avatar_url && row.avatar_url) {
            existing.avatar_url = row.avatar_url;
          }
        }
      });

      const finalCreatorList = Array.from(unique.values())
        .map(c => {
          const matchedSeries = getSeriesListForCreatorName(c.name, c.series_slugs);
          return {
            ...c,
            series_list: matchedSeries,
            series_titles: matchedSeries.map((s: any) => s.title || s.slug).join(', ')
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));

      setCreators(finalCreatorList);
      setCreatorUsers(
        mergedProfiles.filter(
          (p: any) =>
            (p.role && p.role !== 'reader' && p.role !== 'revoked_creator') ||
            Boolean(String(p.linked_creator_name || '').trim())
        )
      );
    } catch (err) {
      console.error('Error loading Creator Manager:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCreatorManagerData();
  }, [fetchCreatorManagerData]);

  const findLinkedProfilesForCreator = useCallback(
    (creator: any) => {
      const cNameLower = String(creator.name || '').trim().toLowerCase();
      const cNorm = normalizeNameForMatch(creator.name);
      const parenMatch = cNameLower.match(/^(.+?)\s*\((.+?)\)$/);
      const nameVariants = parenMatch
        ? [cNorm, normalizeNameForMatch(parenMatch[1]), normalizeNameForMatch(parenMatch[2])]
        : [cNorm];

      return allProfiles.filter(p => {
        const pLinked = normalizeNameForMatch(p.linked_creator_name || '');
        const pUser = normalizeNameForMatch(p.username || '');
        return (
          (pLinked && nameVariants.includes(pLinked)) ||
          (pUser && nameVariants.includes(pUser))
        );
      });
    },
    [allProfiles]
  );

  const handleToggleVisibility = async (creator: any) => {
    const nextState = !creator.is_visible;
    setUpdatingName(creator.name);
    try {
      const { error } = await supabase
        .from('series_creators')
        .update({ is_visible: nextState })
        .ilike('name', creator.name.trim());
      if (error) throw error;
      setCreators(prev =>
        prev.map(c => (c.name === creator.name ? { ...c, is_visible: nextState } : c))
      );
    } catch (err: any) {
      alert('Failed to update visibility: ' + err.message);
    } finally {
      setUpdatingName(null);
    }
  };

  const handleToggleSeriesStudioAccess = async (
    creator: any,
    grantAccess: boolean,
    alsoTogglePlus: boolean
  ) => {
    const cleanCreator = creator.name.trim();
    const seriesLabel = creator.series_titles || 'Linked Series';

    if (!grantAccess) {
      const msg = alsoTogglePlus
        ? `Revoke Creator Studio access AND remove PLUS for ${cleanCreator} (${seriesLabel})?`
        : `Revoke Creator Studio access for ${cleanCreator} (${seriesLabel})?`;
      if (!window.confirm(msg)) return;
    }

    setUpdatingName(cleanCreator);
    try {
      const scPatch: Record<string, any> = {
        studio_enabled: grantAccess,
        role: grantAccess ? 'Creator' : 'revoked_creator'
      };

      const { error: scErr } = await supabase
        .from('series_creators')
        .update(scPatch)
        .ilike('name', cleanCreator);

      if (scErr) {
        await supabase
          .from('series_creators')
          .update({ role: grantAccess ? 'Creator' : 'revoked_creator' })
          .ilike('name', cleanCreator);
      }

      const linkedProfiles = findLinkedProfilesForCreator(creator);
      for (const acc of linkedProfiles) {
        const profilePatch: Record<string, any> = {
          role: grantAccess ? 'creator' : 'revoked_creator',
          linked_creator_name: cleanCreator
        };
        if (grantAccess && alsoTogglePlus) {
          profilePatch.is_premium = true;
          profilePatch.hypes_remaining = 3;
          profilePatch.super_hypes_left = 3;
        } else if (!grantAccess && alsoTogglePlus) {
          profilePatch.is_premium = false;
          profilePatch.hypes_remaining = 1;
          profilePatch.super_hypes_left = 1;
        }
        await supabase.from('profiles').update(profilePatch).eq('id', acc.id);
      }

      await fetchCreatorManagerData();
    } catch (err: any) {
      alert('Failed to update Studio access: ' + err.message);
    } finally {
      setUpdatingName(null);
    }
  };

  const handleSaveStripeAccount = async (creator: any, customIdToSave: string) => {
    const cleanId = customIdToSave.trim();
    if (cleanId && !cleanId.startsWith('acct_')) {
      return alert('Stripe Connect Account IDs must start with "acct_" (e.g. acct_1US3pv2d62PnIfST).');
    }

    const dbValue = cleanId ? cleanId : 'SATURDAY_AM';

    setSavingStripe(true);
    try {
      const { error: scErr } = await supabase
        .from('series_creators')
        .update({ stripe_account_id: dbValue })
        .ilike('name', creator.name.trim());

      if (scErr) throw scErr;

      if (Array.isArray(creator.series_slugs) && creator.series_slugs.length > 0) {
        await supabase
          .from('series')
          .update({ creator_stripe_account_id: dbValue })
          .in('slug', creator.series_slugs);
      }

      setEditingStripeCreator(null);
      setStripeInputVal('');
      setShowRawStripeInput(false);
      await fetchCreatorManagerData();
      alert(
        cleanId
          ? `Updated! ${creator.name} is now set to Payments: Direct.`
          : `Reverted! ${creator.name} is now set to Payments: Saturday AM.`
      );
    } catch (err: any) {
      alert(
        'Failed to save Stripe Connect ID: ' + err.message
      );
    } finally {
      setSavingStripe(false);
    }
  };

  const handleRevokeStudioAccess = async (profileUser: any, alsoRemovePlus: boolean) => {
    const displayLabel =
      profileUser.linked_creator_name || profileUser.username || profileUser.email;
    const msg = alsoRemovePlus
      ? `Revoke Creator Studio access AND remove complimentary PLUS status for "${displayLabel}"?`
      : `Revoke Creator Studio access for "${displayLabel}"?`;

    if (!window.confirm(msg)) return;

    setUpdatingName(profileUser.id);
    try {
      const patch: Record<string, any> = {
        role: 'revoked_creator'
      };
      if (alsoRemovePlus) {
        patch.is_premium = false;
        patch.super_hypes_left = 1;
        patch.hypes_remaining = 1;
      }

      await supabase.from('profiles').update(patch).eq('id', profileUser.id);
      if (profileUser.linked_creator_name) {
        await supabase
          .from('series_creators')
          .update({ role: 'revoked_creator' })
          .ilike('name', profileUser.linked_creator_name.trim());
      }

      await fetchCreatorManagerData();
    } catch (err: any) {
      alert('Failed to revoke access: ' + err.message);
    } finally {
      setUpdatingName(null);
    }
  };

  const handleCreateOnboardingInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCreator = inviteCreatorName.trim();
    if (!cleanCreator) return alert('Please select or type the creator name.');

    setCreatingInvite(true);
    try {
      const randA = Math.random().toString(36).substring(2, 6).toUpperCase();
      const randB = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `SAM-CR-${randA}-${randB}`;

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + Number(inviteExpireDays || 14));

      const fullPayload = {
        code,
        tier: 'premium',
        max_uses: 1,
        times_used: 0,
        expires_at: expiresAt.toISOString(),
        order_number: `CREATOR_INVITE:${cleanCreator}:${inviteRole}`,
        buyer_name: cleanCreator
      };

      const { error } = await supabase.from('promo_codes').insert([fullPayload]);

      if (error) {
        const { error: fallbackErr } = await supabase.from('promo_codes').insert([
          {
            code,
            tier: 'premium',
            max_uses: 1,
            times_used: 0,
            expires_at: expiresAt.toISOString()
          }
        ]);
        if (fallbackErr) throw fallbackErr;
      }

      setInviteCreatorName('');
      await fetchCreatorManagerData();
    } catch (err: any) {
      alert('Error generating creator invite: ' + err.message);
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleDeleteInvite = async (id: string) => {
    if (!window.confirm('Revoke and delete this Creator Onboarding invite link?')) return;
    await supabase.from('promo_codes').delete().eq('id', id);
    fetchCreatorManagerData();
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(key);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const filteredCreators = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return creators;
    return creators.filter(c => {
      if (c.name.toLowerCase().includes(q) || c.role.toLowerCase().includes(q)) return true;
      if (c.series_titles && String(c.series_titles).toLowerCase().includes(q)) return true;
      return false;
    });
  }, [creators, search]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'directory'
                ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Directory, Routing & Access ({creators.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab('onboarding')}
            className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'onboarding'
                ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" /> Creator Onboarding Invites ({inviteLinks.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab('payouts')}
            className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'payouts'
                ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" /> Payouts, Referrals & Dev Ledger
          </button>
        </div>
      </div>

      {subTab === 'directory' && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <Users className="w-6 h-6 text-[#fe9a00]" />
                <div>
                  <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
                    Creator Directory & Donation Routing
                  </h2>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                    Tied directly to each creator's Series • 1-Click Grant or Revoke Creator Studio Access (No Email Needed)
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  name="creator_directory_search_filter"
                  autoComplete="off"
                  data-lpignore="true"
                  placeholder="Search creator or series..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full bg-black border border-zinc-700 text-white pl-9 pr-3 py-2 rounded-lg text-xs font-bold focus:outline-none focus:border-[#fe9a00]"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-12 flex justify-center items-center text-zinc-500 text-xs font-bold uppercase tracking-widest">
                <Loader2 className="w-6 h-6 animate-spin text-[#fe9a00] mr-2" /> Loading Creators...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[650px] overflow-y-auto custom-scrollbar pr-1">
                {filteredCreators.map(c => {
                  const isUpdating = updatingName === c.name;
                  const isEditingThisStripe = editingStripeCreator === c.name;
                  const linkedAccounts = findLinkedProfilesForCreator(c);
                  const hasActiveLinkedUser = linkedAccounts.some(
                    acc => acc.role && acc.role !== 'reader' && acc.role !== 'revoked_creator'
                  );
                  const isStudioActive = Boolean(c.studio_enabled || hasActiveLinkedUser);

                  return (
                    <div
                      key={c.name}
                      className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                        c.is_visible ? 'bg-black border-zinc-800' : 'bg-red-950/20 border-red-900/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className="w-12 h-12 rounded-full bg-zinc-800 border-2 border-[#fe9a00]/60 overflow-hidden shrink-0 flex items-center justify-center"
                            style={{ width: 48, height: 48, minWidth: 48, minHeight: 48 }}
                          >
                            <img
                              src={
                                c.avatar_url ||
                                'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/creator-avatar.jpg'
                              }
                              alt={c.name}
                              className="w-full h-full object-cover block"
                              style={{ width: 48, height: 48, maxWidth: 48, maxHeight: 48 }}
                              onError={e => {
                                e.currentTarget.src =
                                  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/creator-avatar.jpg';
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-black text-xs uppercase tracking-wider text-white truncate">
                              Creator: {c.name}
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span
                                className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${
                                  c.has_direct_payout
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                                    : 'bg-[#fe9a00]/15 border-[#fe9a00]/40 text-[#fe9a00]'
                                }`}
                              >
                                Payments: {c.has_direct_payout ? 'Direct' : 'Saturday AM'}
                              </span>
                              <span className="text-[9px] text-zinc-500 font-bold uppercase">
                                {c.role === 'revoked_creator' ? 'Creator (Revoked)' : c.role}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditingThisStripe) {
                                setEditingStripeCreator(null);
                                setStripeInputVal('');
                              } else {
                                setEditingStripeCreator(c.name);
                                setStripeInputVal('');
                                setShowRawStripeInput(false);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                            title="Assign or update Stripe Connect Account ID without exposing it"
                          >
                            <Lock className="w-3 h-3 inline mr-1" />
                            {c.has_direct_payout ? 'Routing' : '+ Direct ID'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(c)}
                            disabled={isUpdating}
                            className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 transition-all cursor-pointer ${
                              c.is_visible
                                ? 'bg-green-950/40 border border-green-800 text-green-400 hover:bg-green-900/60'
                                : 'bg-red-900/30 border border-red-800 text-red-400 hover:bg-red-900/50'
                            }`}
                          >
                            {isUpdating ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : c.is_visible ? (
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
                      </div>

                      {isEditingThisStripe && (
                        <div className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl p-3 space-y-2.5 animate-fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                              Set Stripe Connect ID (Masked for Security)
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowRawStripeInput(!showRawStripeInput)}
                              className="text-[9px] font-bold text-zinc-400 hover:text-white uppercase cursor-pointer"
                            >
                              {showRawStripeInput ? 'Hide Input' : 'Show Input'}
                            </button>
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              name={`stripe_connect_acct_${c.name.replace(/\s+/g, '_')}`}
                              autoComplete="off"
                              data-lpignore="true"
                              data-1p-ignore="true"
                              placeholder="Paste acct_... Stripe Connect ID"
                              value={stripeInputVal}
                              onChange={e => setStripeInputVal(e.target.value)}
                              style={
                                showRawStripeInput
                                  ? undefined
                                  : ({ WebkitTextSecurity: 'disc' } as React.CSSProperties)
                              }
                              className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-[#fe9a00]"
                            />
                            <button
                              type="button"
                              disabled={savingStripe || !stripeInputVal.trim()}
                              onClick={() => handleSaveStripeAccount(c, stripeInputVal)}
                              className="px-3 py-1.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[9px] rounded-lg cursor-pointer disabled:opacity-40"
                            >
                              {savingStripe ? '...' : 'Set Direct'}
                            </button>
                          </div>

                          {c.has_direct_payout && (
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                disabled={savingStripe}
                                onClick={() => handleSaveStripeAccount(c, '')}
                                className="text-[9px] font-black uppercase tracking-widest text-amber-400 hover:text-amber-300 cursor-pointer"
                              >
                                Revert Routing to Saturday AM
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="pt-2 border-t border-zinc-800/80 flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900/70 px-2.5 py-1.5 rounded-lg text-[10px]">
                          <div className="min-w-0 flex-1 truncate">
                            <span className="text-zinc-300 font-bold">
                              Series:{' '}
                              <strong className="text-[#fe9a00]">
                                {c.series_titles || 'Saturday AM Series'}
                              </strong>
                            </span>
                            {linkedAccounts[0] && (
                              <span className="text-zinc-400 font-bold ml-1.5">
                                • User: <strong className="text-white">{linkedAccounts[0].username}</strong>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isStudioActive ? (
                              <>
                                <span className="text-[8px] bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 px-1.5 py-0.5 rounded uppercase font-black">
                                  Studio Active
                                </span>
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() => handleToggleSeriesStudioAccess(c, false, false)}
                                  className="px-2 py-1 rounded bg-red-950/60 hover:bg-red-600 text-red-400 hover:text-white border border-red-800/60 text-[8px] font-black uppercase tracking-widest cursor-pointer"
                                  title="Revoke Creator Studio access for this series creator"
                                >
                                  Revoke Studio
                                </button>
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() => handleToggleSeriesStudioAccess(c, false, true)}
                                  className="px-2 py-1 rounded bg-red-900/40 hover:bg-red-500 text-red-300 hover:text-white text-[8px] font-black uppercase tracking-widest cursor-pointer"
                                  title="Revoke both Creator Studio AND PLUS access"
                                >
                                  Revoke Studio + PLUS
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="text-[8px] bg-zinc-800 text-zinc-400 border border-zinc-700 px-1.5 py-0.5 rounded uppercase font-black">
                                  Studio Off
                                </span>
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() => handleToggleSeriesStudioAccess(c, true, false)}
                                  className="px-2 py-1 rounded bg-emerald-950/80 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/50 text-[8px] font-black uppercase tracking-widest cursor-pointer flex items-center gap-1"
                                  title="1-Click Grant Creator Studio Access tied to this series"
                                >
                                  <UserCheck className="w-3 h-3" /> Grant Studio
                                </button>
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() => handleToggleSeriesStudioAccess(c, true, true)}
                                  className="px-2 py-1 rounded bg-[#fe9a00] hover:bg-white text-black text-[8px] font-black uppercase tracking-widest cursor-pointer"
                                  title="1-Click Grant Creator Studio + PLUS Access tied to this series"
                                >
                                  Grant Studio + PLUS
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
                  <UserX className="w-4 h-4 text-[#fe9a00]" /> Linked Creator Studio User Profiles ({creatorUsers.length})
                </h3>
                <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
                  User accounts currently linked to a Creator Studio profile
                </p>
              </div>
            </div>

            {creatorUsers.length === 0 ? (
              <p className="text-xs text-zinc-500 font-bold italic py-6 text-center">
                No user profiles currently hold Creator Studio access.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {creatorUsers.map(u => (
                  <div
                    key={u.id}
                    className="bg-black border border-zinc-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-white truncate">
                          {u.linked_creator_name || u.username}
                        </span>
                        <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          {u.role || 'creator'}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400 font-bold truncate mt-0.5">
                        {u.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRevokeStudioAccess(u, false)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-950/50 hover:bg-red-600 text-red-400 hover:text-white border border-red-900/50 text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                      >
                        Revoke Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRevokeStudioAccess(u, true)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-red-700 text-zinc-400 hover:text-white border border-zinc-700 text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                        title="Also downgrade from PLUS to Standard Free"
                      >
                        + Remove PLUS
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'onboarding' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg space-y-6">
          <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
            <Link2 className="w-6 h-6 text-[#fe9a00]" />
            <div>
              <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
                One-Time Creator Onboarding Links & Codes
              </h2>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                Send a single-use magic link to new creators — grants PLUS + Creator Studio access after they sign the mandatory Terms & Conditions
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCreateOnboardingInvite}
            className="bg-black border border-[#fe9a00]/40 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Creator Full Name (Links to their Series & Studio) *
              </label>
              <input
                type="text"
                list="onboarding-creators-datalist"
                required
                placeholder="Select or type creator name (e.g. Raymond Brown)..."
                value={inviteCreatorName}
                onChange={e => setInviteCreatorName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
              />
              <datalist id="onboarding-creators-datalist">
                {creators.map(c => (
                  <option key={c.name} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Studio Role Tier
              </label>
              <select
                value={inviteRole}
                onChange={e => setInviteRole(e.target.value as any)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00] cursor-pointer"
              >
                <option value="creator">Creator ($5 Annual Ref)</option>
                <option value="core_creator">Core Creator ($5 Ref)</option>
                <option value="staff">Staff ($5 Ref)</option>
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={creatingInvite || !inviteCreatorName.trim()}
                className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl transition-all shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer disabled:opacity-40"
              >
                {creatingInvite ? 'Generating...' : '+ Create 1-Use Invite'}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">
              Generated Creator Onboarding Invites ({inviteLinks.length})
            </h3>
            {inviteLinks.length === 0 ? (
              <p className="text-xs text-zinc-500 font-bold italic py-8 text-center bg-black rounded-xl border border-zinc-800">
                No creator invite links generated yet.
              </p>
            ) : (
              inviteLinks.map(inv => {
                const { creatorName: cName, role: cRole } = parseCreatorInviteMeta(inv);
                const isUsed = Number(inv.times_used || 0) >= Number(inv.max_uses || 1);
                const magicUrl = `${window.location.origin}/?creator_invite=${encodeURIComponent(
                  inv.code
                )}`;

                return (
                  <div
                    key={inv.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isUsed ? 'bg-zinc-950 border-zinc-800 opacity-75' : 'bg-black border-[#fe9a00]/40'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black uppercase text-white">
                          Creator: {cName}
                        </span>
                        <span className="text-[9px] font-mono font-black text-[#fe9a00] bg-zinc-900 border border-zinc-700 px-2 py-0.5 rounded">
                          {inv.code}
                        </span>
                        <span
                          className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${
                            isUsed
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                              : 'bg-[#fe9a00]/15 border-[#fe9a00]/40 text-[#fe9a00]'
                          }`}
                        >
                          {isUsed ? 'REDEEMED & TERMS SIGNED' : 'UNUSED (1-TIME LINK)'}
                        </span>
                        <span className="text-[9px] text-zinc-500 font-bold uppercase">
                          Role: {cRole}
                        </span>
                      </div>

                      {!isUsed ? (
                        <p className="text-[11px] font-mono text-zinc-400 truncate">{magicUrl}</p>
                      ) : (
                        <p className="text-[10px] text-emerald-400 font-bold">
                          Signed by: {inv.buyer_name || cName}{' '}
                          {inv.buyer_email ? `(${inv.buyer_email})` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isUsed && (
                        <>
                          <button
                            type="button"
                            onClick={() => copyText(magicUrl, `link_${inv.id}`)}
                            className="px-3 py-2 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[9px] rounded-lg flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedToken === `link_${inv.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Copied Link
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy Magic Link
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(inv.code, `code_${inv.id}`)}
                            className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-black uppercase tracking-widest text-[9px] rounded-lg flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedToken === `code_${inv.id}` ? 'Copied!' : 'Copy Code'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteInvite(inv.id)}
                        className="p-2 text-zinc-500 hover:text-red-500 rounded-lg cursor-pointer"
                        title="Delete Invite"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {subTab === 'payouts' && <CreatorPayoutTracker />}
    </div>
  );
};

// --- HYPE ECONOMY MANAGER ---
const HypeManager = ({ setIsDirty }: any) => {
  const [settings, setSettings] = useState({
    free_allowance: 1,
    premium_allowance: 3,
    refill_period: 'weekly',
    shop_multiplier: 10
  });

  const [airdrop, setAirdrop] = useState({ amount: 0, target: 'specific', username: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [isBlasting, setIsBlasting] = useState(false);

  const [leaderboardResetConfirm, setLeaderboardResetConfirm] = useState('');
  const [isResettingLeaderboards, setIsResettingLeaderboards] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from('app_settings').select('*').eq('id', 1).maybeSingle();
      if (data) {
        setSettings({
          free_allowance: data.free_hype_allowance ?? data.free_tier_hypes ?? 1,
          premium_allowance: data.premium_hype_allowance ?? data.premium_tier_hypes ?? 3,
          refill_period: data.hype_refill_period || 'weekly',
          shop_multiplier: data.shop_hype_multiplier ?? 10
        });
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (field: string, value: any) => {
    setSettings(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSaveSettings = async (forceSyncNow: boolean) => {
    if (
      forceSyncNow &&
      !window.confirm(
        `This will instantly overwrite everyone's current hype balance to ${settings.free_allowance} (Standard) and ${settings.premium_allowance} (Pro). Proceed?`
      )
    )
      return;

    setIsSaving(true);

    const { error: settingsError } = await supabase.from('app_settings').upsert({
      id: 1,
      free_hype_allowance: settings.free_allowance,
      premium_hype_allowance: settings.premium_allowance,
      free_tier_hypes: settings.free_allowance,
      premium_tier_hypes: settings.premium_allowance,
      hype_refill_period: settings.refill_period,
      shop_hype_multiplier: settings.shop_multiplier
    });

    if (settingsError) {
      alert('Error saving Hype settings: ' + settingsError.message);
      setIsSaving(false);
      return;
    }

    if (forceSyncNow) {
      try {
        const { error: rpcErr } = await supabase.rpc('refill_weekly_active_hypes', {
          p_free_allowance: settings.free_allowance,
          p_premium_allowance: settings.premium_allowance,
          p_free_saturation_cap: 5,
          p_premium_saturation_cap: 10
        });
        if (rpcErr) throw rpcErr;
        alert(
          `SUCCESS! Weekly rollover refill applied (+${settings.free_allowance} Free up to 5 cap / +${settings.premium_allowance} PLUS up to 10 cap).`
        );
      } catch (err: any) {
        alert('Error syncing user balances: ' + err.message);
      }
    } else {
      alert('Hype Rules Updated! They will apply automatically on the next scheduled refill.');
    }

    setIsDirty(false);
    setIsSaving(false);
  };

  const handleAirdrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (airdrop.amount <= 0) return alert('Amount must be greater than zero.');
    if (
      !window.confirm(
        `Are you sure you want to blast ${airdrop.amount} Hypes to ${
          airdrop.target === 'all' ? 'EVERYONE' : airdrop.username
        }?`
      )
    )
      return;

    setIsBlasting(true);
    try {
      if (airdrop.target === 'all') {
        const { error } = await supabase.rpc('airdrop_hypes_global', {
          hype_amount: airdrop.amount
        });
        if (error) throw error;
      } else {
        const { data: user, error: fetchErr } = await supabase
          .from('profiles')
          .select('id, hypes_remaining, vaulted_hypes')
          .ilike('username', airdrop.username.trim())
          .maybeSingle();
        if (fetchErr || !user) throw new Error('User not found!');

        const { error: updateErr } = await supabase
          .from('profiles')
          .update({ vaulted_hypes: (user.vaulted_hypes || 0) + airdrop.amount })
          .eq('id', user.id);
        if (updateErr) throw updateErr;
      }
      alert('Hypes Airdropped Successfully!');
      setAirdrop({ amount: 0, target: 'specific', username: '' });
    } catch (err: any) {
      alert('Error dropping hypes: ' + err.message);
    }
    setIsBlasting(false);
  };

  const handleLeaderboardReset = async () => {
    if (leaderboardResetConfirm !== 'RESET LEADERBOARDS') return;
    if (
      !window.confirm(
        'WARNING: You are about to wipe all current weekly leaderboard progress. This cannot be undone. Are you absolutely sure?'
      )
    )
      return;

    setIsResettingLeaderboards(true);
    try {
      const { error } = await supabase.rpc('reset_leaderboards');
      if (error) throw error;
      alert('SUCCESS: All leaderboards have been wiped clean.');
      setLeaderboardResetConfirm('');
    } catch (err: any) {
      alert('Leaderboard Reset Failed: ' + err.message);
    }
    setIsResettingLeaderboards(false);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-lg animate-fade-in-up max-w-4xl">
      <div className="flex items-center gap-3 mb-6 border-b border-zinc-800 pb-4">
        <Flame className="w-6 h-6 text-[#fe9a00]" />
        <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
          Hype Economy
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-black p-6 rounded-xl border border-zinc-800 space-y-6">
          <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2 border-b border-zinc-800 pb-3">
            <Settings2 className="w-4 h-4 text-[#fe9a00]" /> Allowance Rules
          </h3>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
              Standard Refill Amount (Weekly)
            </label>
            <input
              type="number"
              min="0"
              value={settings.free_allowance}
              onChange={e => handleChange('free_allowance', Number(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-white text-sm font-bold focus:border-[#fe9a00] outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
              Pro Refill Amount (Weekly)
            </label>
            <input
              type="number"
              min="0"
              value={settings.premium_allowance}
              onChange={e => handleChange('premium_allowance', Number(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-white text-sm font-bold focus:border-[#fe9a00] outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
              Refill Schedule
            </label>
            <select
              value={settings.refill_period}
              onChange={e => handleChange('refill_period', e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-white text-sm font-bold focus:border-[#fe9a00] outline-none cursor-pointer"
            >
              <option value="weekly">Every Saturday (Weekly)</option>
              <option value="monthly">1st of the Month (Monthly)</option>
              <option value="never">Manual Only (Events)</option>
            </select>
          </div>
        </div>

        <div className="bg-black p-6 rounded-xl border border-zinc-800 space-y-6">
          <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2 border-b border-zinc-800 pb-3">
            <CreditCard className="w-4 h-4 text-[#fe9a00]" /> Commerce Multipliers
          </h3>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-relaxed">
            Set the reward ratio for Shopify merch purchases.
          </p>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
              Bonus Hypes per $1 Spent
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="0"
                value={settings.shop_multiplier}
                onChange={e => handleChange('shop_multiplier', Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-[#fe9a00] text-xl font-black focus:border-[#fe9a00] outline-none"
              />
              <span className="text-zinc-500 font-black uppercase tracking-widest text-xs">
                Hypes
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <button
          onClick={() => handleSaveSettings(false)}
          disabled={isSaving}
          className="flex-1 bg-zinc-800 text-white hover:text-black border border-zinc-700 font-black uppercase tracking-widest py-4 rounded-xl hover:bg-[#fe9a00] transition-colors cursor-pointer"
        >
          {isSaving ? 'UPDATING...' : 'Save Rules (Future)'}
        </button>
        <button
          onClick={() => handleSaveSettings(true)}
          disabled={isSaving}
          className="flex-1 bg-[#fe9a00] text-black border border-[#fe9a00] font-black uppercase tracking-widest py-4 rounded-xl hover:bg-white transition-colors cursor-pointer"
        >
          {isSaving ? 'UPDATING...' : 'Save & Sync All Instantly'}
        </button>
      </div>

      <form
        onSubmit={handleAirdrop}
        className="bg-black p-6 rounded-xl border border-[#fe9a00]/30 mb-8"
      >
        <h3 className="text-sm font-black text-[#fe9a00] uppercase tracking-widest flex items-center gap-2 border-b border-zinc-800 pb-3 mb-6">
          <Gift className="w-4 h-4" /> Live Event & Prize Airdrop
        </h3>
        <div className="flex flex-col md:flex-row gap-6 mb-6">
          <div className="flex-1">
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
              Hype Amount
            </label>
            <input
              type="number"
              min="1"
              required
              value={airdrop.amount}
              onChange={e => setAirdrop(prev => ({ ...prev, amount: Number(e.target.value) }))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-[#fe9a00] text-xl font-black focus:border-[#fe9a00] outline-none"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
              Target Audience
            </label>
            <select
              value={airdrop.target}
              onChange={e => setAirdrop(prev => ({ ...prev, target: e.target.value }))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-4 text-white text-sm font-bold focus:border-[#fe9a00] outline-none cursor-pointer"
            >
              <option value="specific">Specific User (Prize Winner)</option>
              <option value="all">Global (All Registered Users)</option>
            </select>
          </div>
          {airdrop.target === 'specific' && (
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Winner Username
              </label>
              <input
                type="text"
                required
                value={airdrop.username}
                onChange={e => setAirdrop(prev => ({ ...prev, username: e.target.value }))}
                placeholder="Enter exact username..."
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-4 text-white text-sm font-bold focus:border-[#fe9a00] outline-none"
              />
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={isBlasting}
          className="w-full flex items-center justify-center gap-3 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-sm py-4 rounded-xl transition-all cursor-pointer"
        >
          <Send className="w-5 h-5" />
          {isBlasting ? 'Blasting...' : 'Blast Hypes Now'}
        </button>
      </form>

      <div className="bg-red-950/20 border border-red-900/50 p-6 rounded-xl flex flex-col md:flex-row items-center gap-6">
        <div className="flex-1">
          <h3 className="text-sm font-black text-red-500 uppercase tracking-widest flex items-center gap-2 border-b border-red-900/50 pb-3 mb-3">
            <XCircle className="w-4 h-4" /> Reset Leaderboards
          </h3>
          <p className="text-[10px] font-bold text-red-400/80 uppercase tracking-widest leading-relaxed">
            Wipes all aggregated hype tracking across Series, Creators, Chapters, and Characters for the current cycle.
          </p>
        </div>
        <div className="flex flex-col gap-3 w-full md:w-auto min-w-[250px]">
          <input
            type="text"
            placeholder="Type 'RESET LEADERBOARDS'"
            value={leaderboardResetConfirm}
            onChange={e => setLeaderboardResetConfirm(e.target.value)}
            className="w-full bg-black border border-red-900/50 rounded-lg p-4 text-red-500 text-[10px] font-black tracking-widest text-center"
          />
          <button
            onClick={handleLeaderboardReset}
            disabled={leaderboardResetConfirm !== 'RESET LEADERBOARDS' || isResettingLeaderboards}
            className="w-full py-3 bg-red-600 text-white font-black uppercase tracking-widest rounded-lg hover:bg-red-500 transition-colors disabled:opacity-50 text-xs cursor-pointer"
          >
            {isResettingLeaderboards ? 'WIPING...' : 'WIPE LEADERBOARDS'}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- EVERGREEN SUBSCRIPTION PROMO, HYPE STARTER BUNDLE & ACCESS CODE MANAGER ---
const isoToLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const localInputToIso = (val: string): string | null => {
  if (!val || !val.trim()) return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

const futureDaysLocalInput = (days: number): string => {
  const d = new Date(Date.now() + days * 86400 * 1000);
  d.setHours(23, 59, 0, 0);
  return isoToLocalInput(d.toISOString());
};

const PromoCodeManager = () => {
  const { seriesList = [], cardSkins = [], vaultAvatars = [] } = useSeriesData();
  const [batchCodes, setBatchCodes] = useState<any[]>([]);
  const [brandedCodes, setBrandedCodes] = useState<any[]>([]);
  const [legacyThemedBundles, setLegacyThemedBundles] = useState<any[]>([]);
  const [hypeBoxes, setHypeBoxes] = useState<any[]>([]);
  const [dbCreators, setDbCreators] = useState<string[]>([]);

  // 1. Dynamic Subscription Promo & Hype Starter Bundle Config State
  const [promoForm, setPromoForm] = useState({
    starter_title: 'Hype Starter Bundle',
    starter_subtitle:
      '1-Year PLUS Pass + 2x AM Hype Card Skins + 1x Booster Pack + 5x Avatars + 10 Vaulted Hypes',
    starter_regular_price_dollars: 24.99,
    annual_base_price_dollars: 20.0,
    monthly_base_price_dollars: 1.99,
    starter_hype_box_id: '',
    promo_enabled: false,
    promo_target: 'starter_bundle' as 'starter_bundle' | 'annual' | 'both',
    promo_code: 'SAMVIP',
    promo_badge: 'SPECIAL LAUNCH OFFER',
    promo_price_dollars: 9.99,
    promo_expires_local: futureDaysLocalInput(14),
    auto_apply_at_checkout: true
  });
  const [savingPromoCfg, setSavingPromoCfg] = useState(false);
  const [promoSavedBanner, setPromoSavedBanner] = useState<string | null>(null);

  // 2. Batch CSV Generator State
  const [batchSize, setBatchSize] = useState<number | ''>('');
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchMessage, setBatchMessage] = useState('');

  // 3. Custom Free Access / Gift Code Builder State (Evergreen)
  const [bundleTitle, setBundleTitle] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [maxUses, setMaxUses] = useState(1);
  const [expireDays, setExpireDays] = useState(30);
  const [include1YrSub, setInclude1YrSub] = useState<boolean>(true);
  const [selectedCardSkinId, setSelectedCardSkinId] = useState('');
  const [selectedAvatar1, setSelectedAvatar1] = useState('');
  const [selectedAvatar2, setSelectedAvatar2] = useState('');
  const [selectedAvatar3, setSelectedAvatar3] = useState('');
  const [bundleCreatorName, setBundleCreatorName] = useState('');
  const [bonusHypes, setBonusHypes] = useState<number>(0);
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);

  // 4. Ledger State
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'batch' | 'branded'>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [pendingSold, setPendingSold] = useState<Record<string, boolean>>({});
  const [isSavingLedger, setIsSavingLedger] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchAllAnnualCodes = useCallback(async () => {
    const [
      { data: appSet },
      { data: hbRows },
      { data: pData },
      { data: cData },
      { data: creatorsData },
      { data: sigsData },
      { data: tBundles }
    ] = await Promise.all([
      supabase
        .from('app_settings')
        .select('subscription_promo_config')
        .eq('id', 1)
        .maybeSingle(),
      supabase
        .from('collectable_hype_boxes')
        .select('id, title, subtitle, fixed_vaulted_hypes, fixed_bundle_items, is_active')
        .order('created_at', { ascending: false }),
      supabase.rpc('fetch_premium_ledger'),
      supabase.from('promo_codes').select('*').order('created_at', { ascending: false }),
      supabase.from('series_creators').select('name'),
      supabase.from('creator_signatures').select('creator_name'),
      supabase.from('themed_annual_bundles').select('*').order('created_at', { ascending: false })
    ]);

    if (hbRows) setHypeBoxes(hbRows);

    const cfg = appSet?.subscription_promo_config;
    if (cfg && typeof cfg === 'object') {
      setPromoForm(prev => ({
        ...prev,
        starter_title: cfg.starter_title || 'Hype Starter Bundle',
        starter_subtitle:
          cfg.starter_subtitle ||
          '1-Year PLUS Pass + 2x AM Hype Card Skins + 1x Booster Pack + 5x Avatars + 10 Vaulted Hypes',
        starter_regular_price_dollars: Number(cfg.starter_regular_price_dollars ?? 24.99),
        annual_base_price_dollars: 20.0,
        monthly_base_price_dollars: 1.99,
        starter_hype_box_id: cfg.starter_hype_box_id || '',
        promo_enabled: Boolean(cfg.promo_enabled),
        promo_target: cfg.promo_target || 'starter_bundle',
        promo_code: cfg.promo_code || 'SAMVIP',
        promo_badge: cfg.promo_badge || 'SPECIAL LAUNCH OFFER',
        promo_price_dollars: Number(cfg.promo_price_dollars ?? 9.99),
        promo_expires_local: cfg.promo_expires_at
          ? isoToLocalInput(cfg.promo_expires_at)
          : futureDaysLocalInput(14),
        auto_apply_at_checkout: cfg.auto_apply_at_checkout !== false
      }));
    }

    if (pData) setBatchCodes(pData);
    if (cData) {
      setBrandedCodes(cData.filter((r: any) => !isCreatorInviteRow(r)));
    }
    if (tBundles) {
      setLegacyThemedBundles(tBundles);
    }
    const names = [
      ...(creatorsData || []).map((r: any) => r.name),
      ...(sigsData || []).map((r: any) => r.creator_name)
    ].filter(Boolean);
    setDbCreators(names);
  }, []);

  useEffect(() => {
    fetchAllAnnualCodes();
  }, [fetchAllAnnualCodes]);

  const creatorOptions = useMemo(() => {
    const uniqueMap = new Map<string, string>();
    dbCreators.forEach(name => {
      if (name && name.trim().length >= 2) uniqueMap.set(name.trim().toLowerCase(), name.trim());
    });
    seriesList.forEach((s: any) => {
      if (s.creator_name) uniqueMap.set(s.creator_name.trim().toLowerCase(), s.creator_name.trim());
    });
    return Array.from(uniqueMap.values()).sort((a, b) => a.localeCompare(b));
  }, [seriesList, dbCreators]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateEvergreenPromoCode = () => {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    setPromoForm(prev => ({ ...prev, promo_code: `SAMVIP-${suffix}` }));
  };

  const handleSaveSubscriptionPromoConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const expiresIso = localInputToIso(promoForm.promo_expires_local);
    if (promoForm.promo_enabled && !expiresIso) {
      return alert('Please choose a valid Promo Expiration Date & Time.');
    }

    setSavingPromoCfg(true);
    setPromoSavedBanner(null);
    try {
      const cleanCode =
        promoForm.promo_code.trim().toUpperCase().replace(/\s+/g, '') || 'SAMVIP';
      const nextConfig = {
        starter_title: promoForm.starter_title.trim() || 'Hype Starter Bundle',
        starter_subtitle: promoForm.starter_subtitle.trim(),
        starter_regular_price_dollars: Math.max(
          20,
          Number(promoForm.starter_regular_price_dollars || 24.99)
        ),
        annual_base_price_dollars: 20.0,
        monthly_base_price_dollars: 1.99,
        starter_hype_box_id: promoForm.starter_hype_box_id || '',
        promo_enabled: Boolean(promoForm.promo_enabled),
        promo_target: promoForm.promo_target,
        promo_code: cleanCode,
        promo_badge: promoForm.promo_badge.trim().toUpperCase() || 'SPECIAL OFFER',
        promo_price_dollars: Math.max(
          1,
          Math.min(19.99, Number(promoForm.promo_price_dollars || 9.99))
        ),
        promo_expires_at: expiresIso,
        auto_apply_at_checkout: Boolean(promoForm.auto_apply_at_checkout)
      };

      const { error } = await supabase
        .from('app_settings')
        .update({ subscription_promo_config: nextConfig })
        .eq('id', 1);

      if (error) throw error;

      setPromoSavedBanner(
        nextConfig.promo_enabled
          ? `Live! ${
              nextConfig.promo_target === 'starter_bundle'
                ? 'Hype Starter Bundle'
                : nextConfig.promo_target === 'annual'
                ? 'Annual Pass'
                : 'Annual & Starter Bundle'
            } set to $${nextConfig.promo_price_dollars.toFixed(2)} Yr 1 (${
              nextConfig.auto_apply_at_checkout
                ? 'Auto-Applied at Checkout'
                : `Code: ${cleanCode}`
            }) until ${new Date(expiresIso!).toLocaleString()} — auto-reverts to $${nextConfig.starter_regular_price_dollars.toFixed(
              2
            )} / $20.00 afterwards.`
          : `Saved! Promo is OFF — Standard Annual is $20.00/yr and Hype Starter Bundle is $${nextConfig.starter_regular_price_dollars.toFixed(
              2
            )} Yr 1 (renews at $20.00/yr).`
      );
    } catch (err: any) {
      alert('Failed to save Subscription Promo settings: ' + err.message);
    } finally {
      setSavingPromoCfg(false);
    }
  };

  const downloadCSV = (codes: { generated_code: string }[]) => {
    const csvContent =
      'data:text/csv;charset=utf-8,Premium Code\n' +
      codes.map(c => c.generated_code).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Premium_Codes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBatchGenerate = async () => {
    if (!batchSize || batchSize <= 0) return;
    setBatchLoading(true);
    setBatchMessage('');
    const { data, error } = await supabase.rpc('generate_premium_codes', {
      batch_size: Number(batchSize)
    });
    if (error) {
      setBatchMessage(`Error: ${error.message}`);
      setBatchLoading(false);
      return;
    }
    if (data && data.length > 0) {
      downloadCSV(data);
      setBatchMessage(`Generated ${data.length} single-use 1-Yr PLUS codes! CSV downloaded.`);
      setBatchSize('');
      fetchAllAnnualCodes();
    }
    setBatchLoading(false);
  };

  const generateBrandedSuggestion = () => {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const prefix = bundleTitle
      ? bundleTitle.split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '')
      : bundleCreatorName
      ? bundleCreatorName.split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '')
      : 'SAMVIP';
    setCustomCode(`${prefix}-GIFT-${suffix}`);
  };

  const selectedSkinObj = useMemo(
    () => (cardSkins || []).find((sk: any) => String(sk.id) === String(selectedCardSkinId)),
    [cardSkins, selectedCardSkinId]
  );

  const handleCreateCustomAnnual = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customCode.trim().toUpperCase().replace(/\s+/g, '-');
    if (!clean) return alert('Please enter or auto-fill an access code name.');

    setIsCreatingCustom(true);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + Number(expireDays || 365));

    const avatarUrls = [selectedAvatar1, selectedAvatar2, selectedAvatar3].filter(Boolean);
    const avatarNames = avatarUrls.map(url => {
      const found = (vaultAvatars || []).find((a: any) => a.image_url === url);
      return found?.name || 'Avatar';
    });

    const bundleConfigPayload = {
      include_1yr_sub: include1YrSub,
      bundle_title: bundleTitle.trim() || undefined,
      card_skin_id: selectedCardSkinId || undefined,
      card_skin_name: selectedSkinObj?.name || undefined,
      card_skin_url: selectedSkinObj?.image_url || undefined,
      avatar_urls: avatarUrls,
      avatar_names: avatarNames,
      creator_autograph: bundleCreatorName.trim() || undefined,
      bonus_hypes: Number(bonusHypes || 0)
    };

    const payload: Record<string, any> = {
      code: clean,
      tier: 'premium',
      max_uses: Number(maxUses) || 1,
      times_used: 0,
      expires_at: expiresAt.toISOString(),
      creator_name: bundleCreatorName.trim() || null,
      bundle_config: bundleConfigPayload
    };

    let { error } = await supabase.from('promo_codes').insert([payload]);

    if (error && String(error.message || '').includes('bundle_config')) {
      delete payload.bundle_config;
      const retry = await supabase.from('promo_codes').insert([payload]);
      error = retry.error;
    }

    setIsCreatingCustom(false);
    if (error) {
      alert('Error creating custom access code: ' + error.message);
    } else {
      alert(
        `SUCCESS! Access Code "${clean}" created (${maxUses} use${
          maxUses === 1 ? '' : 's'
        }, valid ${expireDays} days)!`
      );
      setCustomCode('');
      setBundleTitle('');
      fetchAllAnnualCodes();
    }
  };

  const handleToggleThemedBundleActive = async (bundle: any) => {
    await supabase
      .from('themed_annual_bundles')
      .update({ is_active: !bundle.is_active })
      .eq('id', bundle.id);
    fetchAllAnnualCodes();
  };

  const handleDeleteThemedBundle = async (id: string, title: string) => {
    if (!window.confirm(`Remove legacy storefront bundle "${title}"?`)) return;
    await supabase.from('themed_annual_bundles').delete().eq('id', id);
    fetchAllAnnualCodes();
  };

  const handleDeleteBranded = async (id: string, codeName: string) => {
    if (!window.confirm(`Permanently delete custom code "${codeName}"?`)) return;
    const { error } = await supabase.from('promo_codes').delete().eq('id', id);
    if (!error) fetchAllAnnualCodes();
  };

  const handleSaveLedger = async () => {
    const changes = Object.entries(pendingSold);
    if (changes.length === 0) return;
    setIsSavingLedger(true);
    for (const [code, is_sold] of changes) {
      await supabase.rpc('update_premium_code_sold', { p_code: code, p_is_sold: is_sold });
    }
    setPendingSold({});
    await fetchAllAnnualCodes();
    setIsSavingLedger(false);
  };

  const filteredBrandedCodes = useMemo(() => {
    const q = ledgerSearch.trim().toUpperCase();
    const base = !q
      ? brandedCodes
      : brandedCodes.filter(
          c =>
            String(c.code || '').toUpperCase().includes(q) ||
            String(c.creator_name || '').toUpperCase().includes(q) ||
            String(c.bundle_config?.bundle_title || '').toUpperCase().includes(q) ||
            String(c.buyer_name || '').toUpperCase().includes(q)
        );
    return [...base];
  }, [brandedCodes, ledgerSearch]);

  const promoExpiredNow = useMemo(() => {
    const iso = localInputToIso(promoForm.promo_expires_local);
    if (!iso) return false;
    return Date.now() > new Date(iso).getTime();
  }, [promoForm.promo_expires_local]);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-5xl animate-fade-in space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <Key className="w-6 h-6 text-[#fe9a00]" />
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
              Subscription Promos, Starter Bundle &amp; Access Codes
            </h2>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
              Base Annual stays locked at $20/yr • Configure Hype Starter Bundle ($24.99), Temporary Year-1 Stripe Promos, &amp; Free Gift Codes
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================================
          SECTION 1: HYPE STARTER BUNDLE & DYNAMIC YEAR-1 STRIPE PROMO CAMPAIGN
      ===================================================================== */}
      <form
        onSubmit={handleSaveSubscriptionPromoConfig}
        className="bg-black border-2 border-yellow-400/70 p-6 rounded-2xl space-y-5 shadow-[0_0_30px_rgba(250,204,21,0.12)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> 1. Hype Starter Bundle &amp; Temporary Year-1 Promo Campaign
            </span>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
              Automatically creates a 1-time Year-1 Stripe discount coupon when active and reverts to $24.99 Yr 1 (renewing at $20/yr) when expired.
            </p>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer bg-zinc-900 border border-yellow-400/60 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shrink-0">
            <input
              type="checkbox"
              checked={promoForm.promo_enabled}
              onChange={e => setPromoForm(prev => ({ ...prev, promo_enabled: e.target.checked }))}
              className="accent-yellow-300 w-4 h-4 cursor-pointer"
            />
            <span>
              {promoForm.promo_enabled
                ? promoExpiredNow
                  ? 'Promo Enabled (Expired — Reverted)'
                  : '🟢 Year-1 Promo Sale ACTIVE'
                : '⚪ Promo Off (Regular $24.99 / $20)'}
            </span>
          </label>
        </div>

        {promoSavedBanner && (
          <div className="bg-emerald-950/85 border border-emerald-400 rounded-xl p-3.5 text-xs font-bold text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{promoSavedBanner}</span>
          </div>
        )}

        {/* Hype Starter Bundle Core Linker */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-zinc-950 border border-zinc-800 rounded-xl p-4">
          <div className="md:col-span-5">
            <label className="block text-[9.5px] font-black uppercase tracking-wider text-yellow-300 mb-1.5">
              Linked Hype Starter Box (Delivered Once Paid)
            </label>
            <select
              value={promoForm.starter_hype_box_id}
              onChange={e =>
                setPromoForm(prev => ({ ...prev, starter_hype_box_id: e.target.value }))
              }
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white cursor-pointer focus:border-yellow-300"
            >
              <option value="">
                -- Auto-Fallback (2 Skins + 1 Pack + 5 Avatars + 10 Hypes) --
              </option>
              {hypeBoxes.map(hb => (
                <option key={hb.id} value={hb.id}>
                  🎁 {hb.title}
                </option>
              ))}
            </select>
            <p className="text-[9px] text-zinc-500 font-bold mt-1">
              Build or edit this box anytime in Profile &amp; Collectables → Hype Boxes. 3-day trial users receive it automatically once payment clears!
            </p>
          </div>

          <div className="md:col-span-4">
            <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">
              Card #3 Display Title
            </label>
            <input
              type="text"
              value={promoForm.starter_title}
              onChange={e => setPromoForm(prev => ({ ...prev, starter_title: e.target.value }))}
              placeholder="Hype Starter Bundle"
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[9.5px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">
              Regular Starter Yr-1 Price ($)
            </label>
            <input
              type="number"
              step="0.01"
              min={20}
              value={promoForm.starter_regular_price_dollars}
              onChange={e =>
                setPromoForm(prev => ({
                  ...prev,
                  starter_regular_price_dollars: Number(e.target.value) || 24.99
                }))
              }
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm font-black text-yellow-300"
            />
            <span className="text-[8.5px] text-zinc-500 font-bold block mt-1">
              Renews at $20.00/yr in Year 2
            </span>
          </div>
        </div>

        {/* Dynamic Year-1 Promo Controls */}
        <div
          className={`rounded-xl p-4 border space-y-4 transition-opacity ${
            promoForm.promo_enabled
              ? 'bg-zinc-950 border-yellow-400/50 opacity-100'
              : 'bg-zinc-950/50 border-zinc-800 opacity-60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[9.5px] font-black uppercase tracking-widest text-amber-300">
              Temporary Year-1 Discount Settings
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[8.5px] font-black uppercase text-zinc-500 mr-1">
                Quick Templates:
              </span>
              <button
                type="button"
                onClick={() =>
                  setPromoForm(prev => ({
                    ...prev,
                    promo_enabled: true,
                    promo_target: 'starter_bundle',
                    promo_badge: 'SPECIAL LAUNCH OFFER',
                    promo_code: `SAMVIP-${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
                    promo_price_dollars: 14.99,
                    promo_expires_local: futureDaysLocalInput(14),
                    auto_apply_at_checkout: true
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-zinc-300 hover:text-black border border-zinc-700 text-[8.5px] font-black uppercase cursor-pointer"
              >
                ⚡ Evergreen $14.99 (14d)
              </button>
              <button
                type="button"
                onClick={() =>
                  setPromoForm(prev => ({
                    ...prev,
                    promo_enabled: true,
                    promo_target: 'starter_bundle',
                    promo_badge: 'FLASH STARTER SALE',
                    promo_code: 'AMSTARTER999',
                    promo_price_dollars: 9.99,
                    promo_expires_local: isoToLocalInput('2027-01-06T04:59:59Z'),
                    auto_apply_at_checkout: true
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/40 text-[8.5px] font-black uppercase cursor-pointer"
              >
                🎆 $9.99 Starter (Ends Jan 5, 11:59p EST)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Apply Promo To
              </label>
              <select
                value={promoForm.promo_target}
                onChange={e =>
                  setPromoForm(prev => ({ ...prev, promo_target: e.target.value as any }))
                }
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                <option value="starter_bundle">Hype Starter Bundle Only ($20 Annual stays $20)</option>
                <option value="annual">Standard Annual Only ($20 -&gt; Promo)</option>
                <option value="both">Both Annual &amp; Hype Starter</option>
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Year-1 Promo Price ($ USD)
              </label>
              <input
                type="number"
                step="0.01"
                min={1}
                max={19.99}
                value={promoForm.promo_price_dollars}
                onChange={e =>
                  setPromoForm(prev => ({
                    ...prev,
                    promo_price_dollars: Number(e.target.value) || 9.99
                  }))
                }
                className="w-full bg-zinc-900 border border-yellow-400/60 rounded-xl px-3 py-2.5 text-sm font-black text-emerald-300"
              />
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Promo Code
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={promoForm.promo_code}
                  onChange={e =>
                    setPromoForm(prev => ({
                      ...prev,
                      promo_code: e.target.value.toUpperCase()
                    }))
                  }
                  placeholder="SAMVIP"
                  className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono font-black text-yellow-300"
                />
                <button
                  type="button"
                  onClick={generateEvergreenPromoCode}
                  className="px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[9px] font-black uppercase text-zinc-200 cursor-pointer shrink-0"
                >
                  Gen
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Top Banner Badge Text
              </label>
              <input
                type="text"
                value={promoForm.promo_badge}
                onChange={e =>
                  setPromoForm(prev => ({
                    ...prev,
                    promo_badge: e.target.value.toUpperCase()
                  }))
                }
                placeholder="SPECIAL LAUNCH OFFER"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-black text-white"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[9px] font-black uppercase text-zinc-400">
                Promo Cutoff:
              </label>
              <input
                type="datetime-local"
                value={promoForm.promo_expires_local}
                onChange={e =>
                  setPromoForm(prev => ({ ...prev, promo_expires_local: e.target.value }))
                }
                className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
              />
              {[
                { label: '+7d', days: 7 },
                { label: '+14d', days: 14 },
                { label: '+30d', days: 30 }
              ].map(btn => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() =>
                    setPromoForm(prev => ({
                      ...prev,
                      promo_expires_local: futureDaysLocalInput(btn.days)
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-800 hover:border-yellow-300 text-[9px] font-black uppercase text-zinc-300 cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-black uppercase text-emerald-300">
              <input
                type="checkbox"
                checked={promoForm.auto_apply_at_checkout}
                onChange={e =>
                  setPromoForm(prev => ({
                    ...prev,
                    auto_apply_at_checkout: e.target.checked
                  }))
                }
                className="accent-emerald-400 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Auto-Fill &amp; Apply Discount at Checkout</span>
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPromoCfg}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-300 to-yellow-400 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-[0_0_22px_rgba(250,204,21,0.3)]"
        >
          {savingPromoCfg
            ? 'Saving Starter Bundle & Promo Settings...'
            : 'Save Hype Starter Bundle & Promo Campaign Settings'}
        </button>
      </form>

      {/* =====================================================================
          SECTION 2: FREE 1-YEAR VIP / GIFT ACCESS CODE GENERATOR (EVERGREEN)
          (Note: Paid Series Collector Bundles like Zarqa live in In-App Store Manager!)
      ===================================================================== */}
      <form
        onSubmit={handleCreateCustomAnnual}
        className="bg-black border border-zinc-800 p-6 rounded-2xl space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-[#fe9a00] uppercase tracking-widest flex items-center gap-2">
              <Gift className="w-4 h-4" /> 2. Complimentary 1-Year PLUS &amp; Gift Bundle Code Generator
            </h3>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
              Create free 1-click redemption codes for contest winners, press/VIPs, or partner giveaways. (Build paid storefront collector bundles like Zarqa in <strong className="text-white">In-App Store Manager</strong>.)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-zinc-400 font-bold uppercase tracking-widest text-[10px] mb-1.5">
              Campaign / Gift Label (Optional)
            </label>
            <input
              type="text"
              value={bundleTitle}
              onChange={e => setBundleTitle(e.target.value)}
              placeholder="e.g. Contest VIP Pass"
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl text-white px-3.5 py-3 font-bold text-xs focus:outline-none focus:border-[#fe9a00]"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-zinc-400 font-bold uppercase tracking-widest text-[10px] mb-1.5">
              Access Code *
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={customCode}
                onChange={e => setCustomCode(e.target.value.toUpperCase())}
                required
                placeholder="SAMVIP-GIFT"
                className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-xl text-[#fe9a00] px-3 py-3 font-black tracking-wider text-xs focus:outline-none focus:border-[#fe9a00]"
              />
              <button
                type="button"
                onClick={generateBrandedSuggestion}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 rounded-xl font-black text-[9px] uppercase cursor-pointer shrink-0"
              >
                Auto
              </button>
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase tracking-widest text-[10px] mb-1.5">
              Max Claims *
            </label>
            <input
              type="number"
              min="1"
              max="10000"
              value={maxUses}
              onChange={e => setMaxUses(Number(e.target.value))}
              required
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl text-white px-3.5 py-3 font-bold text-xs focus:outline-none focus:border-[#fe9a00]"
            />
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase tracking-widest text-[10px] mb-1.5">
              Valid For (Days) *
            </label>
            <input
              type="number"
              min="1"
              max="3650"
              value={expireDays}
              onChange={e => setExpireDays(Number(e.target.value))}
              required
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl text-white px-3.5 py-3 font-bold text-xs focus:outline-none focus:border-[#fe9a00]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 mr-1">
              Evergreen Presets:
            </span>
            {[
              { label: '1-Time VIP Gift (1 Use • 30d)', uses: 1, days: 30 },
              { label: '48h Social Flash Drop (10 Uses)', uses: 10, days: 2 },
              { label: '7-Day Launch Promo (50 Uses)', uses: 50, days: 7 },
              { label: 'Partner Giveaway (100 Uses • 90d)', uses: 100, days: 90 }
            ].map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setMaxUses(preset.uses);
                  setExpireDays(preset.days);
                }}
                className="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-800 transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-[10px] font-black uppercase tracking-widest text-emerald-400">
            <input
              type="checkbox"
              checked={include1YrSub}
              onChange={e => setInclude1YrSub(e.target.checked)}
              className="accent-emerald-500 w-3.5 h-3.5"
            />
            <span>Includes 1-Year Full App PLUS Pass</span>
          </label>
        </div>

        {/* Optional Bonus Cosmetics Attached to Free Code */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
          <div>
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              Optional Bonus Card Skin
            </label>
            <select
              value={selectedCardSkinId}
              onChange={e => setSelectedCardSkinId(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-3 py-2 font-bold text-xs cursor-pointer"
            >
              <option value="">-- No Card Skin --</option>
              {(cardSkins || []).map((sk: any) => (
                <option key={sk.id} value={sk.id}>
                  {sk.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              Optional Gold Autograph
            </label>
            <select
              value={bundleCreatorName}
              onChange={e => setBundleCreatorName(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-3 py-2 font-bold text-xs cursor-pointer"
            >
              <option value="">-- No Autograph --</option>
              {creatorOptions.map(cName => (
                <option key={cName} value={cName}>
                  {cName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              Optional Bonus Vaulted Hypes
            </label>
            <select
              value={bonusHypes}
              onChange={e => setBonusHypes(Number(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-[#fe9a00] px-3 py-2 font-black text-xs cursor-pointer"
            >
              <option value={0}>0 Extra Hypes</option>
              <option value={3}>+3 Vaulted Hypes</option>
              <option value={5}>+5 Vaulted Hypes</option>
              <option value={10}>+10 Vaulted Hypes</option>
              <option value={25}>+25 Vaulted Hypes</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { label: 'Optional Avatar #1', val: selectedAvatar1, setVal: setSelectedAvatar1 },
            { label: 'Optional Avatar #2', val: selectedAvatar2, setVal: setSelectedAvatar2 },
            { label: 'Optional Avatar #3', val: selectedAvatar3, setVal: setSelectedAvatar3 }
          ].map((slot, idx) => (
            <select
              key={idx}
              value={slot.val}
              onChange={e => slot.setVal(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white font-bold cursor-pointer"
            >
              <option value="">-- {slot.label}: None --</option>
              {(vaultAvatars || []).map((av: any) => (
                <option key={av.id || av.image_url} value={av.image_url}>
                  {av.name || 'Character Avatar'}
                </option>
              ))}
            </select>
          ))}
        </div>

        <button
          type="submit"
          disabled={isCreatingCustom || !customCode.trim()}
          className="w-full flex items-center justify-center gap-2 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs py-3.5 rounded-xl cursor-pointer disabled:opacity-40"
        >
          {isCreatingCustom
            ? 'Creating Access Code...'
            : `+ Create Free Access Code "${customCode || '...'}" (${maxUses} Claim${
                maxUses === 1 ? '' : 's'
              })`}
        </button>
      </form>

      {/* Legacy themed_annual_bundles Cleanup / Visibility Card (Only shown if old rows exist in DB) */}
      {legacyThemedBundles.length > 0 && (
        <div className="bg-black border border-zinc-800 p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">
              Legacy Storefront Bundles ({legacyThemedBundles.length}) — Manage New Bundles in In-App Store Manager
            </h3>
          </div>
          <div className="space-y-2">
            {legacyThemedBundles.map(tb => (
              <div
                key={tb.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 p-3 rounded-xl"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase text-white">{tb.title}</span>
                  <span className="text-xs font-black text-[#fe9a00]">${tb.price_dollars}</span>
                  <span
                    className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${
                      tb.is_active
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {tb.is_active ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleThemedBundleActive(tb)}
                    className="px-3 py-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-[9px] font-black uppercase rounded-lg border border-zinc-700 cursor-pointer"
                  >
                    {tb.is_active ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteThemedBundle(tb.id, tb.title)}
                    className="p-1.5 text-zinc-500 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: CSV BATCH GENERATOR */}
      <div className="bg-black border border-zinc-800 p-6 rounded-xl flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1">
          <h3 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2 mb-2">
            <Download className="w-4 h-4 text-[#fe9a00]" /> 3. Batch Generate Single-Use Physical / Merch Store Codes (CSV)
          </h3>
          <input
            type="number"
            min="1"
            max="1000"
            placeholder="Quantity of random 1-use 1-Yr PLUS codes (e.g. 50)"
            value={batchSize}
            onChange={e => setBatchSize(e.target.value ? Number(e.target.value) : '')}
            className="w-full bg-zinc-900 border border-zinc-700 p-3 rounded-xl text-white text-xs font-bold"
          />
          {batchMessage && <p className="mt-2 text-xs font-bold text-emerald-400">{batchMessage}</p>}
        </div>
        <button
          type="button"
          onClick={handleBatchGenerate}
          disabled={batchLoading || !batchSize}
          className="px-6 py-3.5 bg-zinc-800 hover:bg-[#fe9a00] text-white hover:text-black rounded-xl font-black uppercase tracking-widest text-xs cursor-pointer shrink-0 disabled:opacity-40"
        >
          {batchLoading ? 'Generating...' : 'Generate & Export CSV'}
        </button>
      </div>

      {/* SECTION 4: ACTIVE ACCESS CODES LEDGER */}
      <div className="bg-black p-6 rounded-xl border border-zinc-800">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-zinc-800">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search code, campaign label, creator..."
              value={ledgerSearch}
              onChange={e => setLedgerSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 text-white pl-8 pr-3 py-2 rounded-lg text-xs font-bold"
            />
          </div>
          <div className="flex bg-zinc-900 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => setLedgerFilter('all')}
              className={`px-3 py-1.5 rounded text-[9px] font-black uppercase cursor-pointer ${
                ledgerFilter === 'all' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400'
              }`}
            >
              All ({batchCodes.length + brandedCodes.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerFilter('branded')}
              className={`px-3 py-1.5 rounded text-[9px] font-black uppercase cursor-pointer ${
                ledgerFilter === 'branded' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400'
              }`}
            >
              Custom Codes ({brandedCodes.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerFilter('batch')}
              className={`px-3 py-1.5 rounded text-[9px] font-black uppercase cursor-pointer ${
                ledgerFilter === 'batch' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400'
              }`}
            >
              CSV Batch ({batchCodes.length})
            </button>
          </div>
          {Object.keys(pendingSold).length > 0 && (
            <button
              onClick={handleSaveLedger}
              disabled={isSavingLedger}
              className="bg-[#fe9a00] text-black text-[9px] font-black uppercase px-3 py-2 rounded-lg cursor-pointer"
            >
              Save Distributed Marks
            </button>
          )}
        </div>

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
          {(ledgerFilter === 'all' || ledgerFilter === 'branded') &&
            filteredBrandedCodes.map(c => {
              const used = Number(c.times_used || 0);
              const max = Number(c.max_uses || 1);
              const isDepleted = used >= max;
              const isExpired = c.expires_at && new Date() > new Date(c.expires_at);
              const magicUrl = `${window.location.origin}/?promo=${encodeURIComponent(c.code)}`;
              const bCfg = c.bundle_config || {};
              const rewardTags = [
                bCfg.include_1yr_sub !== false ? '1-Yr PLUS' : null,
                bCfg.card_skin_name ? `Skin: ${bCfg.card_skin_name}` : null,
                Array.isArray(bCfg.avatar_urls) && bCfg.avatar_urls.length > 0
                  ? `${bCfg.avatar_urls.length} Avatars`
                  : null,
                bCfg.creator_autograph || c.creator_name
                  ? `Sig: ${bCfg.creator_autograph || c.creator_name}`
                  : null,
                Number(bCfg.bonus_hypes) > 0 ? `+${bCfg.bonus_hypes} Hypes` : null
              ].filter(Boolean);

              return (
                <div
                  key={`branded-${c.id}`}
                  className={`flex flex-col sm:flex-row justify-between items-start sm:items-center border p-4 rounded-xl gap-4 ${
                    isDepleted || isExpired
                      ? 'bg-zinc-950/60 border-zinc-800 opacity-65'
                      : 'bg-zinc-950 border-[#fe9a00]/40'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-[#fe9a00]/20 text-[#fe9a00] text-[8px] font-black uppercase px-2 py-0.5 rounded">
                        {bCfg.bundle_title || 'VIP Access Code'}
                      </span>
                      <h4 className="font-mono font-black tracking-widest text-sm text-white">
                        {c.code}
                      </h4>
                      <span
                        className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${
                          isDepleted
                            ? 'bg-zinc-800 text-zinc-400 border-zinc-700'
                            : isExpired
                            ? 'bg-red-950 text-red-400 border-red-800'
                            : 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40'
                        }`}
                      >
                        {isDepleted
                          ? `All Claimed (${used}/${max})`
                          : isExpired
                          ? 'Expired'
                          : `Active (${used}/${max} Used)`}
                      </span>
                    </div>

                    {rewardTags.length > 0 && (
                      <div className="text-[10px] text-[#fe9a00] font-bold">
                        Rewards: {rewardTags.join(' • ')}
                      </div>
                    )}

                    <div className="text-[9px] text-zinc-400 font-bold uppercase flex flex-wrap items-center gap-3">
                      <span>
                        Redemptions: <strong className="text-white">{used} / {max}</strong>
                      </span>
                      {c.expires_at && (
                        <span>
                          Expires:{' '}
                          <strong className="text-zinc-300">
                            {new Date(c.expires_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isDepleted && !isExpired && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(magicUrl, `magic_${c.id}`)}
                          className="px-3 py-2 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[9px] rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === `magic_${c.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Copied Link
                            </>
                          ) : (
                            <>
                              <Link2 className="w-3.5 h-3.5" /> Copy Magic Link
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(c.code, `code_${c.id}`)}
                          className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-black uppercase tracking-widest text-[9px] rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === `code_${c.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy Code
                            </>
                          )}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteBranded(c.id, c.code)}
                      className="p-2 text-zinc-500 hover:text-red-500 cursor-pointer"
                      title="Delete Code"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

const MasterSignatureManager = ({ Dropzone }: any) => {
  const { seriesList = [] } = useSeriesData();
  const [signatures, setSignatures] = useState<any[]>([]);
  const [activePins, setActivePins] = useState<Record<string, string>>({});
  const [creatorName, setCreatorName] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dbCreators, setDbCreators] = useState<string[]>([]);

  const fetchSignaturesAndPins = async () => {
    const { data: sigs } = await supabase
      .from('creator_signatures')
      .select('*')
      .order('creator_name', { ascending: true });
    if (sigs) setSignatures(sigs);

    const { data: codes } = await supabase
      .from('bingo_codes')
      .select('code, creator_name, expires_at');
    if (codes) {
      const pinMap: Record<string, string> = {};
      const now = new Date();
      codes.forEach(c => {
        if (new Date(c.expires_at) > now) pinMap[c.creator_name] = c.code;
      });
      setActivePins(pinMap);
    }
  };

  useEffect(() => {
    supabase
      .from('series_creators')
      .select('name')
      .then(({ data }) => {
        if (data) setDbCreators(data.map((c: any) => c.name));
      });
    fetchSignaturesAndPins();
  }, []);

  const creatorOptions = useMemo(() => {
    const uniqueMap = new Map<string, string>();
    dbCreators.forEach(name => {
      if (name && name.trim().length >= 2) uniqueMap.set(name.trim().toLowerCase(), name.trim());
    });
    seriesList.forEach((s: any) => {
      if (s.creator_name) uniqueMap.set(s.creator_name.trim().toLowerCase(), s.creator_name.trim());
    });
    return Array.from(uniqueMap.values()).sort((a, b) => a.localeCompare(b));
  }, [seriesList, dbCreators]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatorName || !signatureUrl)
      return alert('Please select a creator and upload a signature image.');
    setIsSubmitting(true);
    const { error } = await supabase
      .from('creator_signatures')
      .upsert(
        { creator_name: creatorName.trim(), signature_url: signatureUrl },
        { onConflict: 'creator_name' }
      );
    setIsSubmitting(false);
    if (error) alert('Error saving signature: ' + error.message);
    else {
      alert('Signature Vault Updated!');
      setCreatorName('');
      setSignatureUrl('');
      fetchSignaturesAndPins();
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this signature?')) return;
    const { error } = await supabase.from('creator_signatures').delete().eq('id', id);
    if (!error) fetchSignaturesAndPins();
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-4xl animate-fade-in">
      <div className="flex items-center gap-3 mb-6 border-b border-zinc-800 pb-4">
        <PenTool className="w-6 h-6 text-[#fe9a00]" />
        <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
          Signature Vault
        </h2>
      </div>
      <form
        onSubmit={handleSave}
        className="bg-black p-6 rounded-xl border border-zinc-800 mb-8 space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <label className="block text-zinc-500 font-bold uppercase tracking-widest text-[10px] mb-2">
              Select Creator
            </label>
            <select
              value={creatorName}
              onChange={e => {
                const val = e.target.value;
                setCreatorName(val);
                const found = signatures.find(s => s.creator_name === val);
                setSignatureUrl(found ? found.signature_url : '');
              }}
              required
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-4 py-3 font-bold text-sm mb-4 cursor-pointer"
            >
              <option value="">-- Choose a Creator --</option>
              {creatorOptions.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            {signatureUrl && (
              <div className="bg-zinc-900 border border-zinc-700 p-4 rounded-xl flex justify-center items-center">
                <img src={signatureUrl} alt="Preview" className="max-h-32 object-contain" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <label className="block text-zinc-500 font-bold uppercase tracking-widest text-[10px] mb-2">
              Upload Transparent PNG
            </label>
            <Dropzone
              label={signatureUrl ? 'Replace Signature' : '+ Upload PNG'}
              height="p-6"
              folderPath="creator-signatures"
              onUploadComplete={(url: string) => setSignatureUrl(url)}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isSubmitting || !signatureUrl || !creatorName}
          className="mt-4 w-full flex items-center justify-center gap-3 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs py-4 rounded-xl disabled:opacity-50 cursor-pointer"
        >
          <PenTool className="w-4 h-4" />
          {isSubmitting ? 'Saving...' : 'Save to Vault'}
        </button>
      </form>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[600px] overflow-y-auto custom-scrollbar pr-2">
        {signatures.map(sig => (
          <div
            key={sig.id}
            className="bg-black border border-zinc-800 rounded-xl overflow-hidden flex flex-col group relative"
          >
            <div className="bg-zinc-900 relative aspect-[3/1] p-4 flex items-center justify-center border-b border-zinc-800">
              <img src={sig.signature_url} className="w-full h-full object-contain" alt="Signature" />
              {activePins[sig.creator_name] && (
                <div className="absolute top-2 left-2 bg-[#fe9a00] text-black text-[10px] font-black px-2 py-0.5 rounded z-10 uppercase">
                  PIN: {activePins[sig.creator_name]}
                </div>
              )}
              <button
                onClick={() => handleDelete(sig.id)}
                className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="p-3 text-center">
              <h4 className="font-black text-xs text-white uppercase tracking-widest truncate">
                {sig.creator_name}
              </h4>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const BingoCodeManager = () => {
  const { seriesList = [] } = useSeriesData();
  const [codes, setCodes] = useState<any[]>([]);
  const [creatorName, setCreatorName] = useState('');
  const [duration, setDuration] = useState('24h');
  const [pinMaxUses, setPinMaxUses] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dbCreators, setDbCreators] = useState<string[]>([]);

  const fetchCodes = async () => {
    const { data } = await supabase
      .from('bingo_codes')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setCodes(data);
  };

  useEffect(() => {
    supabase
      .from('series_creators')
      .select('name')
      .then(({ data }) => {
        if (data) setDbCreators(data.map((c: any) => c.name));
      });
    fetchCodes();
  }, []);

  const creatorOptions = useMemo(() => {
    const uniqueMap = new Map<string, string>();
    dbCreators.forEach(name => {
      if (name && name.trim().length >= 2) uniqueMap.set(name.trim().toLowerCase(), name.trim());
    });
    seriesList.forEach((s: any) => {
      if (s.creator_name) uniqueMap.set(s.creator_name.trim().toLowerCase(), s.creator_name.trim());
    });
    return Array.from(uniqueMap.values()).sort((a, b) => a.localeCompare(b));
  }, [seriesList, dbCreators]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatorName) return alert('Please select a Creator.');
    setIsSubmitting(true);
    const pin = Math.floor(10000 + Math.random() * 90000).toString();
    const expiresAt = new Date();
    if (duration === '30m') expiresAt.setMinutes(expiresAt.getMinutes() + 30);
    else if (duration === '1h') expiresAt.setHours(expiresAt.getHours() + 1);
    else if (duration === '12h') expiresAt.setHours(expiresAt.getHours() + 12);
    else if (duration === '24h') expiresAt.setHours(expiresAt.getHours() + 24);
    else if (duration === '72h') expiresAt.setHours(expiresAt.getHours() + 72);
    else if (duration === '7d') expiresAt.setDate(expiresAt.getDate() + 7);
    else if (duration === 'permanent') expiresAt.setFullYear(expiresAt.getFullYear() + 100);

    const { error } = await supabase.from('bingo_codes').insert([
      {
        code: pin,
        creator_name: creatorName.trim(),
        event_name: pinMaxUses === 1 ? '1-Time Fan Gift PIN' : 'Standard Event Unlock',
        max_uses: Number(pinMaxUses) || 999999,
        times_used: 0,
        expires_at: expiresAt.toISOString()
      }
    ]);
    setIsSubmitting(false);
    if (error) alert('Error creating PIN: ' + error.message);
    else {
      alert(`PIN Generated: ${pin} (${pinMaxUses === 999999 ? 'Unlimited Uses' : `${pinMaxUses} Use(s)`})`);
      setCreatorName('');
      fetchCodes();
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Revoke this PIN?')) return;
    const { error } = await supabase.from('bingo_codes').delete().eq('id', id);
    if (!error) fetchCodes();
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-4xl animate-fade-in">
      <div className="flex items-center gap-3 mb-6 border-b border-zinc-800 pb-4">
        <Mic className="w-6 h-6 text-[#fe9a00]" />
        <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
          Bingo Autograph PINs (1-Time Gift & Live Event)
        </h2>
      </div>
      <form
        onSubmit={handleCreate}
        className="bg-black p-6 rounded-xl border border-zinc-800 mb-8 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-zinc-500 font-bold uppercase tracking-widest text-[10px] mb-2">
              Select Creator
            </label>
            <select
              value={creatorName}
              onChange={e => setCreatorName(e.target.value)}
              required
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-4 py-3 font-bold text-sm cursor-pointer"
            >
              <option value="">-- Choose a Creator --</option>
              {creatorOptions.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-zinc-500 font-bold uppercase tracking-widest text-[10px] mb-2">
              PIN Usage Limit
            </label>
            <select
              value={pinMaxUses}
              onChange={e => setPinMaxUses(Number(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-4 py-3 font-bold text-sm cursor-pointer"
            >
              <option value={1}>1-Time Fan Gift PIN (1 Use Only)</option>
              <option value={5}>Flash Giveaway (5 Uses)</option>
              <option value={10}>Flash Giveaway (10 Uses)</option>
              <option value={999999}>Live Event PIN (Unlimited Uses)</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-500 font-bold uppercase tracking-widest text-[10px] mb-2">
              Duration
            </label>
            <select
              value={duration}
              onChange={e => setDuration(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-4 py-3 font-bold text-sm cursor-pointer"
            >
              <option value="30m">30 Minutes</option>
              <option value="1h">1 Hour</option>
              <option value="12h">12 Hours</option>
              <option value="24h">24 Hours</option>
              <option value="72h">72 Hours (3 Days)</option>
              <option value="7d">7 Days</option>
              <option value="permanent">Permanent</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-4 w-full flex items-center justify-center gap-3 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs py-4 rounded-xl cursor-pointer"
        >
          <Key className="w-4 h-4" />
          {isSubmitting ? 'Generating...' : 'Generate 5-Digit PIN'}
        </button>
      </form>

      <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
        {codes.map(c => {
          const isExpired = c.expires_at && new Date() > new Date(c.expires_at);
          const used = Number(c.times_used || 0);
          const max = Number(c.max_uses || 999999);
          const isDepleted = max < 999999 && used >= max;

          return (
            <div
              key={c.id}
              className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-black border border-zinc-800 p-4 rounded-xl gap-4"
            >
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h4 className="font-black tracking-[0.5em] text-white text-2xl">{c.code}</h4>
                  <span
                    className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                      isDepleted
                        ? 'text-zinc-400 border-zinc-700 bg-zinc-900'
                        : isExpired
                        ? 'text-red-500 border-red-900 bg-red-900/10'
                        : 'text-[#fe9a00] border-[#fe9a00]/50 bg-[#fe9a00]/10'
                    }`}
                  >
                    {isDepleted
                      ? `CLAIMED (${used}/${max})`
                      : isExpired
                      ? 'EXPIRED'
                      : max === 1
                      ? `1-TIME PIN (${used}/1)`
                      : max < 999999
                      ? `LIVE (${used}/${max} USED)`
                      : `LIVE EVENT (${used} USED)`}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase">
                  Creator: <span className="text-[#fe9a00]">{c.creator_name}</span>
                </span>
              </div>
              <button
                onClick={() => handleDelete(c.id)}
                className="flex items-center gap-2 px-4 py-2.5 bg-red-950/30 text-red-500 hover:bg-red-600 hover:text-white border border-red-900/50 rounded-lg text-[10px] font-black uppercase cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Revoke PIN
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const NotificationCenter = () => {
  const { seriesList = [] } = useSeriesData();
  const [notifType, setNotifType] = useState<'chapter' | 'feature' | 'news' | 'custom'>('chapter');
  const [selectedSeriesSlug, setSelectedSeriesSlug] = useState('');
  const [title, setTitle] = useState('New Chapter Drop!');
  const [message, setMessage] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [linkTarget, setLinkTarget] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTypeChange = (type: 'chapter' | 'feature' | 'news' | 'custom') => {
    setNotifType(type);
    setSelectedSeriesSlug('');
    if (type === 'feature') {
      setTitle('App Feature Update');
      setMessage('');
      setThumbnailUrl(
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png'
      );
      setLinkTarget('');
    } else if (type === 'news') {
      setTitle('Saturday AM News');
      setMessage('News from Saturday AM');
      setThumbnailUrl(
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png'
      );
      setLinkTarget('news');
    } else if (type === 'chapter') {
      setTitle('New Chapter Drop!');
      setMessage('');
      setThumbnailUrl('');
      setLinkTarget('');
    } else {
      setTitle('');
      setMessage('');
      setThumbnailUrl('');
      setLinkTarget('');
    }
  };

  const handleSeriesSelect = (slug: string) => {
    setSelectedSeriesSlug(slug);
    const series = seriesList.find((s: any) => s.slug === slug);
    if (series) {
      setMessage(`Chapter Drop: NEW ${series.title}!`);
      setThumbnailUrl(series.cover_url || '');
      setLinkTarget(series.slug);
    } else {
      setMessage('');
      setThumbnailUrl('');
      setLinkTarget('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) return alert('Title and Message are required!');
    setIsSubmitting(true);
    const { error } = await supabase
      .from('app_notifications')
      .insert([
        { title, message, thumbnail_url: thumbnailUrl || null, link_target: linkTarget || null }
      ]);
    setIsSubmitting(false);
    if (error) alert('Error: ' + error.message);
    else {
      alert('Notification Blasted Successfully!');
      handleTypeChange(notifType);
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-2xl">
      <div className="flex items-center gap-3 mb-6 border-b border-zinc-800 pb-4">
        <Bell className="w-6 h-6 text-[#fe9a00]" />
        <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
          Push Notification Blaster
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <button
          onClick={() => handleTypeChange('chapter')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer ${
            notifType === 'chapter'
              ? 'border-[#fe9a00] bg-[#fe9a00]/10 text-[#fe9a00]'
              : 'border-zinc-800 bg-black text-zinc-500'
          }`}
        >
          <BookOpen className="w-5 h-5 mb-2" />
          <span className="text-[9px] font-black uppercase">Chapter</span>
        </button>
        <button
          onClick={() => handleTypeChange('feature')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer ${
            notifType === 'feature'
              ? 'border-[#fe9a00] bg-[#fe9a00]/10 text-[#fe9a00]'
              : 'border-zinc-800 bg-black text-zinc-500'
          }`}
        >
          <Sparkles className="w-5 h-5 mb-2" />
          <span className="text-[9px] font-black uppercase">Update</span>
        </button>
        <button
          onClick={() => handleTypeChange('news')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer ${
            notifType === 'news'
              ? 'border-[#fe9a00] bg-[#fe9a00]/10 text-[#fe9a00]'
              : 'border-zinc-800 bg-black text-zinc-500'
          }`}
        >
          <Newspaper className="w-5 h-5 mb-2" />
          <span className="text-[9px] font-black uppercase">AM News</span>
        </button>
        <button
          onClick={() => handleTypeChange('custom')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer ${
            notifType === 'custom'
              ? 'border-[#fe9a00] bg-[#fe9a00]/10 text-[#fe9a00]'
              : 'border-zinc-800 bg-black text-zinc-500'
          }`}
        >
          <Star className="w-5 h-5 mb-2" />
          <span className="text-[9px] font-black uppercase">Custom</span>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5">
        {notifType === 'chapter' && (
          <div className="p-4 bg-black border border-zinc-800 rounded-xl mb-4">
            <label className="block text-[#fe9a00] font-bold uppercase text-[10px] mb-2">
              Select Series to Auto-Fill
            </label>
            <select
              value={selectedSeriesSlug}
              onChange={e => handleSeriesSelect(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg text-white px-4 py-3 font-bold text-sm"
            >
              <option value="">-- Choose a Series --</option>
              {seriesList.map((series: any) => (
                <option key={series.id} value={series.slug}>
                  {series.title}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="block text-zinc-500 font-bold uppercase text-[10px] mb-2">
            Notification Title
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            maxLength={50}
            className="w-full bg-black border border-zinc-700 rounded-xl text-white px-4 py-3 font-bold text-sm"
          />
        </div>
        <div>
          <label className="block text-zinc-500 font-bold uppercase text-[10px] mb-2">
            Message Body
          </label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            required
            rows={3}
            maxLength={150}
            className="w-full bg-black border border-zinc-700 rounded-xl text-white px-4 py-3 font-bold text-sm"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-zinc-500 font-bold uppercase text-[10px] mb-2">
              Thumbnail URL
            </label>
            <input
              type="url"
              value={thumbnailUrl}
              onChange={e => setThumbnailUrl(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-xl text-white px-4 py-3 font-bold text-sm"
            />
          </div>
          <div>
            <label className="block text-zinc-500 font-bold uppercase text-[10px] mb-2">
              Link Target
            </label>
            <input
              type="text"
              value={linkTarget}
              onChange={e => setLinkTarget(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-xl text-white px-4 py-3 font-bold text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-6 w-full flex items-center justify-center gap-3 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs py-4 rounded-xl cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {isSubmitting ? 'Broadcasting...' : 'Blast Notification'}
        </button>
      </form>
    </div>
  );
};

// --- ROTATING VISUAL UPSELL POPUP MANAGER ---
const UPSELL_COPY_PRESETS = [
  {
    label: '#1 Cliffhanger / Vault',
    audience: 'plus_upsell' as const,
    badge: 'UNLOCK THE FULL VAULT',
    title: "DON'T STOP AT THE CLIFFHANGER!",
    message:
      'Unlock every single chapter, Completed Run, and exclusive One-Shot in the Saturday AM Vault for less than a soda — just $1.99/mo!',
    cta: 'Unlock Every Chapter ($1.99)'
  },
  {
    label: '#2 12h Early Access',
    audience: 'plus_upsell' as const,
    badge: '12-HOUR VIP EARLY ACCESS',
    title: 'READ NEW DROPS FIRST!',
    message:
      'Why wait? PLUS members unlock weekly chapter drops 12 hours before everyone else — with 100% ad-free reading across all your devices.',
    cta: 'Get VIP Early Access ($1.99)'
  },
  {
    label: '#3 Loadout & Hype Card',
    audience: 'plus_upsell' as const,
    badge: 'ULTIMATE FAN LOADOUT',
    title: 'SUPERCHARGE YOUR PROFILE!',
    message:
      'Stand out in the comments and leaderboards with animated border frames, exclusive Hype Card skins, and 3x Weekly Super Hypes!',
    cta: 'Upgrade My Loadout ($1.99)'
  },
  {
    label: '#4 Support Creators',
    audience: 'plus_upsell' as const,
    badge: 'BACK DIVERSE CREATORS',
    title: 'FUEL THE MANGA REVOLUTION!',
    message:
      'Your $1.99/mo membership directly supports independent global manga creators while unlocking unlimited, ad-free binging across the entire app.',
    cta: 'Join Saturday AM+ ($1.99)'
  },
  {
    label: '#5 Zero Ads / Speed',
    audience: 'plus_upsell' as const,
    badge: '100% AD-FREE BINGING',
    title: 'ZERO ADS. ZERO LIMITS.',
    message:
      'Skip the daily unlock timers forever! Binge Apple Black, Clock Striker, Bully Eater, and 30+ hit series back-to-back without interruptions.',
    cta: 'Go Ad-Free for $1.99/mo'
  },
  {
    label: '#6 Visitor Free Chapters',
    audience: 'visitor_signup' as const,
    badge: 'FREE READER PASS',
    title: 'UNLOCK FREE CHAPTERS NOW!',
    message:
      'Create your free Saturday AM account in 10 seconds to unlock Chapters 1–3, save series to your bookshelf, and claim your Virtual Hype Card!',
    cta: 'Create Free Account'
  },
  {
    label: '#7 Visitor Hype Card',
    audience: 'visitor_signup' as const,
    badge: 'JOIN THE SQUAD',
    title: 'CLAIM YOUR HYPE CARD!',
    message:
      'Sign up free to equip character avatars, drop weekly Hypes on your favorite series, and join the community discussion!',
    cta: 'Sign Up Free'
  }
];

const UpsellPopupManager = ({ Dropzone, setIsDirty }: any) => {
  const [popups, setPopups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [badgeText, setBadgeText] = useState('UNLOCK THE FULL VAULT');
  const [title, setTitle] = useState("DON'T STOP AT THE CLIFFHANGER!");
  const [message, setMessage] = useState(
    'Unlock every single chapter, Completed Run, and exclusive One-Shot in the Saturday AM Vault for less than a soda — just $1.99/mo!'
  );
  const [ctaText, setCtaText] = useState('Unlock Every Chapter ($1.99)');
  const [imageUrl, setImageUrl] = useState('');
  const [targetAudience, setTargetAudience] = useState<'plus_upsell' | 'visitor_signup' | 'both'>('plus_upsell');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [showFullModalPreview, setShowFullModalPreview] = useState(false);

  const fetchPopups = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('upsell_popups')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setPopups(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPopups();
  }, [fetchPopups]);

  const applyPreset = (preset: (typeof UPSELL_COPY_PRESETS)[number]) => {
    setTargetAudience(preset.audience);
    setBadgeText(preset.badge);
    setTitle(preset.title);
    setMessage(preset.message);
    setCtaText(preset.cta);
  };

  const handleEditPopup = (item: any) => {
    setEditingId(item.id);
    setTargetAudience(item.target_audience || 'plus_upsell');
    setBadgeText(item.badge_text || 'SATURDAY AM+ PLUS');
    setTitle(item.title || '');
    setMessage(item.message || '');
    setCtaText(item.cta_text || 'Upgrade to PLUS ($1.99/mo)');
    setImageUrl(item.image_url || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setImageUrl('');
  };

  const handleSavePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return alert('Please upload a 16:9 banner image (1200x675 recommended)!');
    if (!title.trim() || !message.trim()) return alert('Please enter a Headline and Message!');

    setIsSaving(true);
    setSaveSuccessMsg(null);

    const payload = {
      badge_text: badgeText.trim() || 'SATURDAY AM+ PLUS',
      title: title.trim(),
      message: message.trim(),
      cta_text: ctaText.trim() || 'Upgrade to PLUS ($1.99/mo)',
      image_url: imageUrl,
      target_audience: targetAudience,
      is_active: true
    };

    const { error } = editingId
      ? await supabase.from('upsell_popups').update(payload).eq('id', editingId)
      : await supabase.from('upsell_popups').insert([payload]);

    setIsSaving(false);

    if (error) {
      alert('Error saving upsell popup: ' + error.message);
    } else {
      if (setIsDirty) setIsDirty(false);
      setSaveSuccessMsg(
        editingId
          ? `Saved changes to "${title}"!`
          : `Saved "${title}" & added to live popup rotation!`
      );
      setTimeout(() => setSaveSuccessMsg(null), 5000);
      setEditingId(null);
      setImageUrl('');
      fetchPopups();
    }
  };

  const handleToggleActive = async (item: any) => {
    await supabase
      .from('upsell_popups')
      .update({ is_active: !item.is_active })
      .eq('id', item.id);
    if (setIsDirty) setIsDirty(false);
    fetchPopups();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this upsell popup card from rotation?')) return;
    await supabase.from('upsell_popups').delete().eq('id', id);
    if (setIsDirty) setIsDirty(false);
    fetchPopups();
  };

  const renderExactUserPopupPreview = (isModalOverlay = false) => (
    <div
      className="bg-zinc-950 border-2 border-[#fe9a00]/80 rounded-3xl w-full max-w-md mx-auto flex flex-col items-center text-center shadow-[0_0_50px_rgba(254,154,0,0.25)] relative overflow-hidden"
      onClick={e => e.stopPropagation()}
    >
      <div className="relative w-full aspect-[16/9] bg-zinc-900 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title || 'Popup Preview'}
            className="w-full h-full object-cover object-top scale-105 transition-transform duration-700"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#fe9a00]/25 via-zinc-900 to-black flex flex-col items-center justify-center p-4">
            <Sparkles className="w-10 h-10 text-[#fe9a00] mb-2 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Upload 1200x675 Art on Left to Preview
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/35 to-black/20 pointer-events-none" />

        <div className="absolute top-3.5 left-4 z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 backdrop-blur-md border border-[#fe9a00]/60 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest shadow-lg">
            <Sparkles className="w-3 h-3 fill-[#fe9a00]" />
            {badgeText || 'SATURDAY AM+ PLUS'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isModalOverlay) setShowFullModalPreview(false);
          }}
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-black/75 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-700 transition-colors cursor-pointer"
          title="Close button preview"
        >
          <XCircle className="w-4 h-4" />
        </button>
      </div>

      <div className="px-6 sm:px-8 pb-7 pt-2 w-full flex flex-col items-center -mt-4 relative z-10">
        <h2 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter text-white leading-none mb-3 drop-shadow-md">
          {title || 'YOUR HEADLINE HERE'}
        </h2>

        <p className="text-zinc-300 text-xs sm:text-sm font-bold leading-relaxed mb-5 max-w-sm">
          {message || 'Your upsell message will appear right here in real time as you type.'}
        </p>

        <div className="w-full mb-4 flex flex-col items-center justify-center">
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
            + Have a Promo or Gift Code?
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isModalOverlay) setShowFullModalPreview(false);
          }}
          className="w-full font-black uppercase tracking-widest text-xs sm:text-sm py-4 rounded-xl transition-all shadow-[0_0_25px_rgba(254,154,0,0.4)] bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black cursor-pointer flex items-center justify-center gap-2"
        >
          <Flame className="w-4 h-4 fill-black" />
          <span>{ctaText || 'Upgrade to PLUS ($1.99/mo)'}</span>
        </button>

        <span className="mt-3.5 text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
          Maybe Later
        </span>
      </div>
    </div>
  );

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-5xl animate-fade-in space-y-8">
      {showFullModalPreview && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in"
          onClick={() => setShowFullModalPreview(false)}
        >
          {renderExactUserPopupPreview(true)}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-[#fe9a00]" />
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
              Rotating Visual Upsell Popups
            </h2>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
              Upload 1200x675 (16:9) Artwork &amp; Custom PLUS Upsell Messages — Randomized Automatically for Visitors &amp; Free Readers
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFullModalPreview(true)}
          className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Eye className="w-3.5 h-3.5" /> Pop Out Full-Screen Test
        </button>
      </div>

      {saveSuccessMsg && (
        <div className="bg-emerald-950/90 border-2 border-emerald-500 rounded-2xl p-4 flex items-center justify-between gap-3 text-emerald-200 text-xs font-black uppercase tracking-wider animate-fade-in">
          <div className="flex items-center gap-2.5">
            <Check className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        </div>
      )}

      {/* 1-CLICK HIGH-CONVERTING COPY PRESET BAR */}
      <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-2.5">
        <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
          ⚡ 1-Click High-Converting Copy Presets (Click any of the 7 to Auto-Fill):
        </span>
        <div className="flex flex-wrap gap-2">
          {UPSELL_COPY_PRESETS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSavePopup} className="bg-black border border-zinc-800 rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: FORM INPUTS */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Target Audience
              </label>
              <select
                value={targetAudience}
                onChange={e => setTargetAudience(e.target.value as any)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#fe9a00]"
              >
                <option value="plus_upsell">Free Accounts -&gt; Upgrade to PLUS ($1.99)</option>
                <option value="visitor_signup">Visitors -&gt; Create Free Account</option>
                <option value="both">Both Visitors &amp; Free Accounts</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Top Pill Badge
              </label>
              <input
                type="text"
                value={badgeText}
                onChange={e => setBadgeText(e.target.value.toUpperCase())}
                placeholder="e.g. UNLOCK THE FULL VAULT"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-xs font-black text-[#fe9a00] focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Popup Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. DON'T STOP AT THE CLIFFHANGER!"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Upsell Body Copy *
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="e.g. Unlock every chapter in the vault, read new drops 12 hours early, and claim 3 weekly Super Hypes!"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-xs font-bold text-white resize-none focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Button Text
              </label>
              <input
                type="text"
                value={ctaText}
                onChange={e => setCtaText(e.target.value)}
                placeholder="e.g. Unlock Every Chapter ($1.99)"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-[#fe9a00] mb-1.5">
                Upload 16:9 Popup Artwork (Recommended: 1200 x 675 px) *
              </label>
              <GraphicAssetLibraryPicker
                defaultCategory="upsell_ad"
                buttonLabel="Choose 16:9 Upsell Graphic from Library"
                currentUrl={imageUrl}
                onSelect={url => setImageUrl(url)}
              />
              <Dropzone
                label={imageUrl ? '✓ Art Uploaded (Click to Replace)' : '+ Upload 1200x675 Popup Art'}
                height="p-5"
                folderPath="upsell-popups"
                onUploadComplete={(url: string) => setImageUrl(url)}
              />
            </div>
          </div>

          {/* RIGHT COLUMN: REALTIME 1:1 USER MODAL PREVIEW */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-2 px-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Real-Time 1:1 User Popup Preview
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">
                Exact Live Render
              </span>
            </div>

            {renderExactUserPopupPreview(false)}
          </div>
        </div>

        {/* PROMINENT SAVE BUTTON ROW */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="w-full sm:w-auto px-6 py-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-black uppercase tracking-widest text-xs cursor-pointer"
            >
              Cancel Edit
            </button>
          )}

          <button
            type="submit"
            disabled={isSaving || !imageUrl || !title.trim()}
            className="flex-1 w-full py-4 bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs sm:text-sm rounded-xl transition-all cursor-pointer shadow-[0_0_25px_rgba(254,154,0,0.4)] disabled:opacity-40 flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>
              {isSaving
                ? 'Saving Popup...'
                : editingId
                ? `Save Changes to "${title}"`
                : 'Save & Add Popup to Live Rotation'}
            </span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">
          Saved Popups in Active Rotation Pool ({popups.length} Custom Cards + Built-In Copy Pool)
        </h3>

        {loading ? (
          <p className="text-xs text-zinc-500 font-bold py-6 text-center">Loading popups...</p>
        ) : popups.length === 0 ? (
          <p className="text-xs text-zinc-500 font-bold py-8 text-center bg-black rounded-xl border border-zinc-800">
            No custom popup art saved yet — upload a 1200x675 image above and click &ldquo;Save &amp; Add Popup to Live Rotation&rdquo;!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {popups.map(p => (
              <div
                key={p.id}
                className={`bg-black border rounded-2xl overflow-hidden flex flex-col justify-between ${
                  p.is_active ? 'border-zinc-800' : 'border-zinc-900 opacity-50'
                }`}
              >
                <div>
                  <div className="aspect-[16/9] w-full bg-zinc-900 relative">
                    <img src={p.image_url} alt={p.title} className="w-full h-full object-cover object-top" />
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/80 border border-[#fe9a00]/50 text-[#fe9a00] text-[8px] font-black uppercase tracking-widest">
                      {p.badge_text}
                    </span>
                  </div>
                  <div className="p-4 space-y-1">
                    <h4 className="text-sm font-black italic uppercase text-white">{p.title}</h4>
                    <p className="text-xs text-zinc-400 font-bold line-clamp-2">{p.message}</p>
                    <p className="text-[10px] text-[#fe9a00] font-black uppercase pt-1">
                      CTA: {p.cta_text}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-zinc-900 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(p)}
                      className={`px-3 py-1 rounded text-[9px] font-black uppercase cursor-pointer ${
                        p.is_active ? 'bg-emerald-950 text-emerald-400' : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {p.is_active ? 'Active in Rotation' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditPopup(p)}
                      className="px-3 py-1 rounded bg-zinc-800 hover:bg-[#fe9a00] text-zinc-300 hover:text-black text-[9px] font-black uppercase cursor-pointer transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="text-zinc-500 hover:text-red-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================// ============================================================================
// MAIN ADMIN DASHBOARD SHELL (8 CONSOLIDATED HUBS)
// ============================================================================
export const AdminDashboard = ({ onBack, Dropzone, ThumbnailCropperModal }: any) => {
  const [activeTab, setActiveTab] = useState('analytics');
  const [mangaSubTab, setMangaSubTab] = useState<'series' | 'chapters' | 'global'>('series');
  const [loadoutSubTab, setLoadoutSubTab] = useState<
    | 'avatars'
    | 'frames'
    | 'stickers'
    | 'cardskins'
    | 'tradingcards'
    | 'covers'
    | 'emotes'
    | 'hypeboxes'
    | 'signatures'
    | 'bingocodes'
  >('avatars');
  const [usersSubTab, setUsersSubTab] = useState<'users' | 'moderation' | 'accesskeys'>('users');
  const [marketingSubTab, setMarketingSubTab] = useState<
    'store' | 'prizes' | 'shopify_assets' | 'accesskeys' | 'adstudio' | 'upsells' | 'hype' | 'notifications'
  >('store');
  const [isDirty, setIsDirty] = useState(false);
  useUnsavedWarning(isDirty);

  const handleMarkDirty = useCallback(() => {
    if (!isDirty) {
      setTimeout(() => setIsDirty(true), 10);
    }
  }, [isDirty]);

  const handleTabChange = (tabId: string) => {
    if (
      isDirty &&
      !window.confirm(
        'You have unsaved changes! Are you sure you want to leave this tab? Your progress will be lost.'
      )
    )
      return;
    setIsDirty(false);
    setActiveTab(tabId);
  };

  const handleExit = () => {
    if (
      isDirty &&
      !window.confirm(
        'You have unsaved changes! Are you sure you want to exit? Your progress will be lost.'
      )
    )
      return;
    setIsDirty(false);
    onBack();
  };

  const tabs = [
    { id: 'analytics', label: 'Analytics' },
    { id: 'home', label: 'Home Editor' },
    { id: 'manga', label: 'Manga Manager' },
    { id: 'scheduler', label: 'Release Scheduler', domId: 'release-scheduler-tab-trigger' },
    { id: 'creators', label: 'Creator Manager' },
    { id: 'loadout', label: 'Profile & Collectables Manager' },
    { id: 'users_mod', label: 'Users & Moderation' },
    { id: 'marketing', label: 'Marketing & Economy' }
  ];

  const isStaging = isStagingEnvironment();

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-8">
      <div className="max-w-6xl mx-auto mt-4 sm:mt-8">
        <div className="flex justify-between items-center mb-6 bg-zinc-900 p-6 rounded-xl border border-zinc-800">
          <div>
            <h2 className="text-2xl font-black text-white tracking-wider">AM Command Center</h2>
            <p className="text-xs text-zinc-500 mt-1 uppercase tracking-widest font-bold">
              Streamlined 8-Hub Administrator Suite
            </p>
          </div>
          <button
            onClick={handleExit}
            className="bg-black border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 px-6 py-3 rounded text-[10px] font-bold tracking-widest uppercase transition-colors cursor-pointer"
          >
            Exit Vault
          </button>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-5 mb-6 border-b border-zinc-800 pb-px px-2 sm:px-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              id={tab.domId}
              onClick={() => handleTabChange(tab.id)}
              className={`pb-3 uppercase tracking-widest text-[10px] sm:text-xs font-black transition-colors border-b-2 px-2 sm:px-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'text-[#fe9a00] border-[#fe9a00]'
                  : 'text-zinc-500 border-transparent hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6" onInput={handleMarkDirty} onChange={handleMarkDirty}>
          {activeTab === 'analytics' && <AnalyticsDashboard />}

          {activeTab === 'home' && <HomeEditor Dropzone={Dropzone} setIsDirty={setIsDirty} />}

          {activeTab === 'manga' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setMangaSubTab('series')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    mangaSubTab === 'series'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Series Page Editor & Characters
                </button>
                <button
                  type="button"
                  onClick={() => setMangaSubTab('chapters')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    mangaSubTab === 'chapters'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" /> Chapter Uploader & Queue
                </button>
                <button
                  type="button"
                  onClick={() => setMangaSubTab('global')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    mangaSubTab === 'global'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-amber-300 hover:text-white border border-amber-500/40'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" /> Global Diverse Manga List
                </button>
              </div>

              {mangaSubTab === 'series' ? (
                <SeriesEditor
                  Dropzone={Dropzone}
                  ThumbnailCropperModal={ThumbnailCropperModal}
                  setIsDirty={setIsDirty}
                />
              ) : mangaSubTab === 'chapters' ? (
                <ChapterUploader
                  Dropzone={Dropzone}
                  ThumbnailCropperModal={ThumbnailCropperModal}
                  setIsDirty={setIsDirty}
                />
              ) : (
                <GlobalMangaManager Dropzone={Dropzone} setIsDirty={setIsDirty} />
              )}
            </div>
          )}

          {activeTab === 'scheduler' && <ReleaseScheduler setIsDirty={setIsDirty} />}

          {activeTab === 'creators' && <CreatorManagerHub />}

          {activeTab === 'loadout' && (
            <div className="space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl space-y-3">
                {/* ROW 1: EQUIPPABLE PROFILE LOADOUT */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-36 shrink-0 text-[9px] font-black uppercase tracking-widest text-zinc-400 px-1">
                    Profile Loadout:
                  </span>
                  {[
                    { id: 'avatars', label: 'Avatars' },
                    { id: 'frames', label: 'Border Frames' },
                    { id: 'stickers', label: 'Club Stickers' },
                    { id: 'cardskins', label: 'Card Skins' }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLoadoutSubTab(item.id as any)}
                      className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                        loadoutSubTab === item.id
                          ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                          : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* ROW 2: NON-LOADOUT COLLECTABLES MANAGER (STAGING GATED) */}
                {isStaging && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-800/80">
                    <span className="w-36 shrink-0 text-[9px] font-black uppercase tracking-widest text-[#fe9a00] px-1">
                      Collectables Vault:
                    </span>
                    {[
                      { id: 'tradingcards', label: '🃏 Trading Cards & Packs' },
                      { id: 'covers', label: '📚 Covers & Spines' },
                      { id: 'emotes', label: '😎 Emotes' },
                      { id: 'hypeboxes', label: '🎁 Hype Boxes' }
                    ].map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLoadoutSubTab(item.id as any)}
                        className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                          loadoutSubTab === item.id
                            ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                            : 'bg-black text-amber-200/80 hover:text-white border border-amber-500/30'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* ROW 3: BINGO BOOK */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-800/80">
                  <span className="w-36 shrink-0 text-[9px] font-black uppercase tracking-widest text-zinc-400 px-1">
                    Bingo Book:
                  </span>
                  {[
                    { id: 'signatures', label: 'Signature Vault' },
                    { id: 'bingocodes', label: 'Bingo Event & 1-Time PINs' }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLoadoutSubTab(item.id as any)}
                      className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                        loadoutSubTab === item.id
                          ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                          : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadoutSubTab === 'avatars' && (
                <AvatarMaker
                  Dropzone={Dropzone}
                  ThumbnailCropperModal={ThumbnailCropperModal}
                  setIsDirty={setIsDirty}
                />
              )}
              {loadoutSubTab === 'frames' && <FrameMaker />}
              {loadoutSubTab === 'stickers' && (
                <StickerMaker
                  Dropzone={Dropzone}
                  ThumbnailCropperModal={ThumbnailCropperModal}
                  setIsDirty={setIsDirty}
                />
              )}
              {loadoutSubTab === 'cardskins' && <CardSkinMaker />}

              {isStaging && loadoutSubTab === 'tradingcards' && (
                <TradingCardMaker Dropzone={Dropzone} setIsDirty={setIsDirty} />
              )}

              {isStaging && loadoutSubTab === 'covers' && (
                <TankobonCoverMaker Dropzone={Dropzone} setIsDirty={setIsDirty} />
              )}

              {isStaging && loadoutSubTab === 'hypeboxes' && (
                <HypeBoxStudioTab Dropzone={Dropzone} setIsDirty={setIsDirty} />
              )}

              {isStaging && loadoutSubTab === 'emotes' && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 text-center space-y-3 animate-fade-in">
                  <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[9px] font-black uppercase tracking-widest">
                    ✨ Staging Collectables Manager
                  </span>
                  <h3 className="text-xl font-black italic uppercase tracking-wider text-white">
                    Community &amp; Reader Emotes Vault
                  </h3>
                  <p className="text-xs font-bold text-zinc-400 max-w-md mx-auto leading-relaxed">
                    Dedicated non-loadout collectable builder slot ready for construction.
                  </p>
                </div>
              )}

              {loadoutSubTab === 'signatures' && <MasterSignatureManager Dropzone={Dropzone} />}
              {loadoutSubTab === 'bingocodes' && <BingoCodeManager />}
            </div>
          )}

          {activeTab === 'users_mod' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setUsersSubTab('users')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    usersSubTab === 'users'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> User Directory
                </button>
                <button
                  type="button"
                  onClick={() => setUsersSubTab('moderation')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    usersSubTab === 'moderation'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Community Moderation
                </button>
                <button
                  type="button"
                  onClick={() => setUsersSubTab('accesskeys')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    usersSubTab === 'accesskeys'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Key className="w-3.5 h-3.5" /> Sub Promos & Access Codes
                </button>
              </div>

              {usersSubTab === 'users' && <UserManager />}
              {usersSubTab === 'moderation' && <ModerationDashboard />}
              {usersSubTab === 'accesskeys' && <PromoCodeManager />}
            </div>
          )}

          {activeTab === 'marketing' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('store')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'store'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> In-App Store Manager
                </button>
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('prizes')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'prizes'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-emerald-400 hover:text-white border border-emerald-500/40'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5" /> Banner &amp; Contest Studio
                </button>
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('shopify_assets')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'shopify_assets'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-emerald-400 hover:text-white border border-emerald-500/40'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Banner &amp; Ad Designer
                </button>
                
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('adstudio')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'adstudio'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Rewarded Ad Studio
                </button>
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('upsells')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'upsells'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Upsell Popups
                </button>
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('hype')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'hype'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" /> Hype Economy
                </button>
                <button
                  type="button"
                  onClick={() => setMarketingSubTab('notifications')}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all cursor-pointer ${
                    marketingSubTab === 'notifications'
                      ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.3)]'
                      : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" /> Push Alerts
                </button>
              </div>

              {marketingSubTab === 'store' && <StoreManager setIsDirty={setIsDirty} />}
              {marketingSubTab === 'prizes' && (
                <LeaderboardPrizeManager Dropzone={Dropzone} setIsDirty={setIsDirty} />
              )}
              {marketingSubTab === 'shopify_assets' && <ShopifyAssetGen />}
              {marketingSubTab === 'accesskeys' && <PromoCodeManager />}
              {marketingSubTab === 'adstudio' && (
                <HouseAdBuilder Dropzone={Dropzone} setIsDirty={setIsDirty} />
              )}
              {marketingSubTab === 'upsells' && <UpsellPopupManager Dropzone={Dropzone} />}
              {marketingSubTab === 'hype' && <HypeManager setIsDirty={setIsDirty} />}
              {marketingSubTab === 'notifications' && <NotificationCenter />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
```

## File: src/AmCommandCenter/HomeEditor.tsx
```typescript
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  ChevronUp,
  ChevronDown,
  Edit2,
  Plus,
  LayoutGrid,
  Image as ImageIcon,
  RefreshCw,
  CheckCircle2,
  EyeOff,
  FolderOpen,
  Sparkles,
  Package,
  Crop,
  Monitor,
  Smartphone,
  Loader2,
  Crown,
  Flame,
  CreditCard,
  Layers,
  Calendar
} from 'lucide-react';
import { supabase } from '../supabase';
import { GraphicAssetLibraryPicker } from '../Components/GraphicAssetLibraryPicker';
import { useSeriesData } from '../userSeriesData';
import { invalidateHomeHeroCache } from '../MainViews/HomePage';

const normalizeSlideLinkTarget = (linkType: string, rawTarget: string): string => {
  const trimmed = String(rawTarget || '').trim();
  const cleanType = linkType.includes('::') ? linkType.split('::')[1] : linkType;
  if (cleanType === 'news') return trimmed || 'all';
  if (cleanType === 'app_view') return trimmed || 'news';
  if (!trimmed) return '';
  if (cleanType !== 'external') return trimmed;
  if (trimmed.startsWith('/') || trimmed.startsWith('?') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
};

const CREATOR_ALIAS_GROUPS: string[][] = [
  ['odunze oguguo', 'whyt manga', 'whyt', 'odunze oguguo (whyt manga)'],
  ['jeyodin', 'jey odin'],
  ['raymond brown', 'rayme3000'],
  ['frank simmonds', 'effessart'],
  ['stefano romano', 'dropkickanimation'],
  ['erick pedrucci', 'eric pedrucci', 'erick perducci', 'eric perducci'],
  ['huzayfa umar', 'zayf', 'huzayfa umar (zayf)'],
  ['yvan soudy', 'staark', 'yvan soudy (staark)'],
  ['frederick l. jones', 'frederick jones', 'fred jones'],
  ['oscar fong', 'oscar ed fong'],
  ['jr de bard', 'j.r. de bard', 'jr debard']
];

const matchCreatorNames = (nameA?: string, nameB?: string): boolean => {
  if (!nameA || !nameB) return false;
  const cleanA = String(nameA).trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanB = String(nameB).trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleanA || !cleanB) return false;
  if (cleanA === cleanB || cleanA.includes(cleanB) || cleanB.includes(cleanA)) return true;
  for (const group of CREATOR_ALIAS_GROUPS) {
    const aIn = group.some(a => cleanA === a || cleanA.includes(a) || a.includes(cleanA));
    const bIn = group.some(b => cleanB === b || cleanB.includes(b) || b.includes(cleanB));
    if (aIn && bIn) return true;
  }
  return false;
};

interface StudioAssetOption {
  id: string;
  label: string;
  type: 'card_skin' | 'avatar';
  image_url: string;
}

interface StudioSignature {
  creator_name: string;
  signature_url: string;
}

const loadCorsImage = (url: string): Promise<HTMLImageElement | null> => {
  return new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const toSlideLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const HomeEditor = ({ Dropzone, setIsDirty, onDirty, onClean }: any) => {
  const {
    seriesList: contextSeriesList = [],
    cardSkins: seriesDataSkins = [],
    vaultAvatars: seriesDataAvatars = []
  } = useSeriesData();

  const [allSeries, setAllSeries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [slides, setSlides] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [sectionSeries, setSectionSeries] = useState<Record<string, any[]>>({});

  const [storeProducts, setStoreProducts] = useState<any[]>([]);
  const [dbSkins, setDbSkins] = useState<any[]>([]);
  const [dbAvatars, setDbAvatars] = useState<any[]>([]);
  const [creatorSignatures, setCreatorSignatures] = useState<any[]>([]);
  const [newsPosts, setNewsPosts] = useState<any[]>([]);

  // Active Hero Banner Studio State
  const [activeStudioSlideId, setActiveStudioSlideId] = useState<any | null>(null);
  const [studioProductId, setStudioProductId] = useState<string>('');
  const [studioBgUrl, setStudioBgUrl] = useState<string>('');
  const [activeCropDevice, setActiveCropDevice] = useState<'pc' | 'mobile'>('pc');

  // Separate PC (3:1) Crop Sliders
  const [pcZoom, setPcZoom] = useState<number>(112);
  const [pcPanX, setPcPanX] = useState<number>(50);
  const [pcPanY, setPcPanY] = useState<number>(30);
  const [pcVignette, setPcVignette] = useState<number>(40);

  // Separate Mobile (2:3) Crop Sliders
  const [mobileZoom, setMobileZoom] = useState<number>(118);
  const [mobilePanX, setMobilePanX] = useState<number>(50);
  const [mobilePanY, setMobilePanY] = useState<number>(25);
  const [mobileVignette, setMobileVignette] = useState<number>(45);

  const [studioBadge, setStudioBadge] = useState<string>('SPECIAL EDITION DROP');
  const [studioHeadline, setStudioHeadline] = useState<string>('');
  const [studioSubheadline, setStudioSubheadline] = useState<string>('');
  const [studioPriceLabel, setStudioPriceLabel] = useState<string>('');
  const [studioOrigPriceLabel, setStudioOrigPriceLabel] = useState<string>('');
  const [studioCtaLabel, setStudioCtaLabel] = useState<string>('UNLOCK NOW');
  const [studioAvatars, setStudioAvatars] = useState<string[]>([]);
  const [studioSigs, setStudioSigs] = useState<StudioSignature[]>([]);
  const [studioBonusHypes, setStudioBonusHypes] = useState<number>(0);
  const [studioIncludePass, setStudioIncludePass] = useState<boolean>(false);
  const [studioCardCount, setStudioCardCount] = useState<number>(0);
  const [isGeneratingBanners, setIsGeneratingBanners] = useState<boolean>(false);

  const [draggedSeriesInfo, setDraggedSeriesInfo] = useState<{
    sectionTitle: string;
    index: number;
  } | null>(null);

  const markDirty = () => {
    if (setIsDirty) setIsDirty(true);
    if (onDirty) onDirty();
  };

  const markClean = () => {
    if (setIsDirty) setIsDirty(false);
    if (onClean) onClean();
  };

  const fetchLayoutData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [
        { data: slideData },
        { data: sectionData },
        { data: freshSeriesData },
        { data: prodData },
        { data: skinsData },
        { data: vaultSkinsData },
        { data: avatarsData },
        { data: sigsData }
      ] = await Promise.all([
        supabase.from('hero_slides').select('*').order('id', { ascending: true }),
        supabase.from('home_sections').select('*').order('display_order', { ascending: true }),
        supabase.from('series').select('*').order('title', { ascending: true }),
        supabase
          .from('in_app_store_products')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('card_skins').select('*'),
        supabase.from('vault_card_skins').select('*'),
        supabase.from('vault_avatars').select('*'),
        supabase.from('creator_signatures').select('creator_name, signature_url')
      ]);

      const effectiveSeries =
        freshSeriesData && freshSeriesData.length > 0 ? freshSeriesData : contextSeriesList;
      setAllSeries(effectiveSeries);

      if (prodData && prodData.length > 0) {
        setStoreProducts(prodData);
        setStudioProductId(String(prodData[0].id));
      }
      setDbSkins([...(skinsData || []), ...(vaultSkinsData || [])]);
      if (avatarsData) setDbAvatars(avatarsData);
      if (sigsData) setCreatorSignatures(sigsData);

      if (slideData && slideData.length > 0) {
        setSlides(
          slideData.map((s: any) => ({
            id: s.id,
            desktop_url: s.desktop_url || '',
            mobile_url: s.mobile_url || '',
            linkType: s.link_type || 'series',
            linkTarget: s.link_target || '',
            startsAt: toSlideLocalInput(s.starts_at),
            endsAt: toSlideLocalInput(s.ends_at)
          }))
        );
      } else {
        setSlides([
          {
            id: Date.now(),
            linkType: 'series',
            linkTarget: '',
            desktop_url: '',
            mobile_url: '',
            startsAt: '',
            endsAt: ''
          }
        ]);
      }

      if (sectionData) {
        setSections(sectionData);
        const mapping: Record<string, any[]> = {};
        sectionData.forEach((sec: any) => {
          mapping[sec.title] = effectiveSeries
            .filter((s: any) => s.home_section === sec.title)
            .sort((a: any, b: any) => (a.display_order ?? 99) - (b.display_order ?? 99));
        });
        setSectionSeries(mapping);
      }
    } catch (err: any) {
      console.error('Error loading HomeEditor:', err.message);
    } finally {
      setIsLoading(false);
    }
  }, [contextSeriesList]);

  useEffect(() => {
    fetchLayoutData();
    fetch('https://www.saturday-am.com/wp-json/wp/v2/posts?per_page=12')
      .then(r => (r.ok ? r.json() : []))
      .then(d => {
        if (Array.isArray(d)) setNewsPosts(d);
      })
      .catch(() => {});
  }, [fetchLayoutData]);

  const allMasterSkins = useMemo(() => {
    const map = new Map<string, any>();
    [...(seriesDataSkins || []), ...(dbSkins || [])].forEach((sk: any) => {
      if (sk && sk.id && sk.image_url) {
        map.set(String(sk.id), sk);
      }
    });
    return Array.from(map.values());
  }, [seriesDataSkins, dbSkins]);

  const allMasterAvatars = useMemo(() => {
    const map = new Map<string, any>();
    [...(seriesDataAvatars || []), ...(dbAvatars || [])].forEach((av: any) => {
      if (av && av.image_url) {
        map.set(String(av.image_url), av);
      }
    });
    return Array.from(map.values());
  }, [seriesDataAvatars, dbAvatars]);

  const buildProductAssets = useCallback(
    (prod: any): StudioAssetOption[] => {
      if (!prod) return [];
      const list: StudioAssetOption[] = [];
      const seen = new Set<string>();

      const rawSkinIds: string[] = [
        ...(Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : []),
        prod.card_skin_id,
        prod.card_skin_2_id
      ]
        .filter(Boolean)
        .map(String);

      rawSkinIds.forEach((id, idx) => {
        const sk = allMasterSkins.find(s => String(s.id) === String(id));
        if (sk?.image_url && !seen.has(sk.image_url)) {
          seen.add(sk.image_url);
          list.push({
            id: `skin_${sk.id}`,
            label: sk.name || `Hype Card #${idx + 1}`,
            type: 'card_skin',
            image_url: sk.image_url
          });
        }
      });

      const avUrls: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      avUrls.forEach((url, idx) => {
        if (seen.has(url)) return;
        seen.add(url);
        const matchedAv = allMasterAvatars.find(a => a.image_url === url);
        const cleanName = matchedAv?.name
          ? matchedAv.name.replace(/mmwog/i, '').trim()
          : `Avatar #${idx + 1}`;
        list.push({
          id: `av_${idx}_${url.slice(-8)}`,
          label: cleanName,
          type: 'avatar',
          image_url: url
        });
      });

      return list;
    },
    [allMasterSkins, allMasterAvatars]
  );

  const selectedStudioProduct = useMemo(() => {
    return (
      storeProducts.find(p => String(p.id) === String(studioProductId)) ||
      storeProducts[0] ||
      null
    );
  }, [storeProducts, studioProductId]);

  const studioProductAssets = useMemo(() => {
    return buildProductAssets(selectedStudioProduct);
  }, [selectedStudioProduct, buildProductAssets]);

  const studioCardAssets = useMemo(
    () => studioProductAssets.filter(a => a.type === 'card_skin'),
    [studioProductAssets]
  );

  const studioAvatarAssets = useMemo(
    () => studioProductAssets.filter(a => a.type === 'avatar'),
    [studioProductAssets]
  );

  const loadProductIntoBannerStudio = useCallback(
    (prod: any) => {
      if (!prod) return;
      const assets = buildProductAssets(prod);
      const cards = assets.filter(a => a.type === 'card_skin');
      const avatars: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      const autographs: string[] = Array.isArray(prod.autograph_creators)
        ? prod.autograph_creators.filter(Boolean)
        : [];

      const matchedSigs: StudioSignature[] = autographs
        .map(cName => {
          const found = creatorSignatures.find(
            s => s.signature_url && matchCreatorNames(cName, s.creator_name)
          );
          return found ? { creator_name: cName, signature_url: found.signature_url } : null;
        })
        .filter(Boolean) as StudioSignature[];

      const price = Number(prod.listed_price_dollars || 0);
      const normalPrice = Number(prod.normal_price_dollars || 0);
      const priceLabel = price === 0 ? 'FREE' : `$${price}`;
      const origLabel = normalPrice > price && normalPrice > 0 ? `$${normalPrice}` : '';

      const bonusHypes = Number(prod.bonus_vaulted_hypes || 0);
      const includePass = Boolean(prod.include_1yr_sub);

      const subParts: string[] = [];
      if (includePass) subParts.push('1-Yr VIP Pass');
      if (bonusHypes > 0) subParts.push(`+${bonusHypes} Vaulted Hypes`);
      if (cards.length > 0) subParts.push(`${cards.length} Hype Card Skins`);
      if (avatars.length > 0) subParts.push(`${avatars.length} Exclusive Avatars`);

      setStudioBgUrl(cards[0]?.image_url || assets[0]?.image_url || avatars[0] || '');
      setPcZoom(112);
      setPcPanX(50);
      setPcPanY(30);
      setPcVignette(40);

      setMobileZoom(118);
      setMobilePanX(50);
      setMobilePanY(25);
      setMobileVignette(45);

      setStudioBadge(prod.promo_badge || 'SPECIAL STORE DROP');
      setStudioHeadline(String(prod.title || 'SPECIAL EDITION DROP').toUpperCase());
      setStudioSubheadline(
        subParts.join(' • ') || prod.description || 'Limited-Time Digital Loadout Drop'
      );
      setStudioPriceLabel(priceLabel);
      setStudioOrigPriceLabel(origLabel);
      setStudioCtaLabel(price === 0 ? 'CLAIM FREE' : `UNLOCK (${priceLabel})`);
      setStudioAvatars(avatars);
      setStudioSigs(matchedSigs);
      setStudioBonusHypes(bonusHypes);
      setStudioIncludePass(includePass);
      setStudioCardCount(cards.length);
    },
    [buildProductAssets, creatorSignatures]
  );

  const openStudioForSlide = (slideId: any) => {
    if (activeStudioSlideId === slideId) {
      setActiveStudioSlideId(null);
      return;
    }
    setActiveStudioSlideId(slideId);
    const defaultProd =
      storeProducts.find(p => String(p.id) === String(studioProductId)) || storeProducts[0];
    if (defaultProd) {
      setStudioProductId(String(defaultProd.id));
      loadProductIntoBannerStudio(defaultProd);
    }
  };

  const renderBannerCanvasToBlob = async (mode: 'desktop' | 'mobile'): Promise<Blob | null> => {
    const W = mode === 'desktop' ? 1800 : 900;
    const H = mode === 'desktop' ? 600 : 1350;

    const activeZoom = mode === 'desktop' ? pcZoom : mobileZoom;
    const activePanX = mode === 'desktop' ? pcPanX : mobilePanX;
    const activePanY = mode === 'desktop' ? pcPanY : mobilePanY;
    const activeVig = mode === 'desktop' ? pcVignette : mobileVignette;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    const bgImg = await loadCorsImage(studioBgUrl);
    if (bgImg) {
      const imgRatio = bgImg.width / Math.max(1, bgImg.height);
      const canvasRatio = W / H;
      let baseW = W;
      let baseH = H;
      if (imgRatio > canvasRatio) {
        baseH = H;
        baseW = H * imgRatio;
      } else {
        baseW = W;
        baseH = W / imgRatio;
      }
      const zoomFactor = Math.max(1, activeZoom / 100);
      const drawW = baseW * zoomFactor;
      const drawH = baseH * zoomFactor;

      const offsetX = (W - drawW) * (activePanX / 100);
      const offsetY = (H - drawH) * (activePanY / 100);
      ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
    }

    const vigAlpha = Math.min(0.95, Math.max(0.15, activeVig / 100));
    const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.28);
    topGrad.addColorStop(0, `rgba(0,0,0,${Math.min(0.75, vigAlpha * 0.85)})`);
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, H * 0.28);

    const botGrad = ctx.createLinearGradient(0, H * 0.48, 0, H);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(0.55, `rgba(0,0,0,${Math.min(0.85, vigAlpha * 1.15)})`);
    botGrad.addColorStop(1, 'rgba(0,0,0,0.96)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.48, W, H * 0.52);

    const padX = mode === 'desktop' ? 56 : 44;
    const padY = mode === 'desktop' ? 38 : 48;

    let pillX = padX;
    const pillH = mode === 'desktop' ? 38 : 42;
    ctx.font = `900 ${mode === 'desktop' ? 16 : 18}px sans-serif`;

    if (studioBadge) {
      const badgeText = studioBadge.toUpperCase();
      const bW = ctx.measureText(badgeText).width + 32;
      ctx.fillStyle = '#fe9a00';
      drawRoundedRect(ctx, pillX, padY, bW, pillH, pillH / 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, pillX + 16, padY + pillH / 2 + 1);
      pillX += bW + 12;
    }

    if (studioIncludePass) {
      const passText = '👑 1-YR VIP PASS';
      const pW = ctx.measureText(passText).width + 30;
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      drawRoundedRect(ctx, pillX, padY, pW, pillH, pillH / 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fe9a00';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(passText, pillX + 15, padY + pillH / 2 + 1);
      pillX += pW + 12;
    }

    if (studioBonusHypes > 0 && (mode === 'desktop' || !studioIncludePass)) {
      const hypeText = `🔥 +${studioBonusHypes} VAULTED HYPES`;
      const hW = ctx.measureText(hypeText).width + 30;
      ctx.fillStyle = 'rgba(69,26,3,0.9)';
      drawRoundedRect(ctx, pillX, padY, hW, pillH, pillH / 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillText(hypeText, pillX + 15, padY + pillH / 2 + 1);
    }

    if (studioPriceLabel) {
      ctx.font = `900 italic ${mode === 'desktop' ? 30 : 34}px sans-serif`;
      const priceW = ctx.measureText(studioPriceLabel).width;
      const boxW = priceW + 44;
      const boxH = mode === 'desktop' ? 50 : 56;
      const boxX = W - padX - boxW;
      ctx.fillStyle = 'rgba(0,0,0,0.88)';
      drawRoundedRect(ctx, boxX, padY - 4, boxW, boxH, 16);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fe9a00';
      ctx.stroke();
      ctx.fillStyle = '#fe9a00';
      ctx.textBaseline = 'middle';
      ctx.fillText(studioPriceLabel, boxX + 22, padY - 4 + boxH / 2 + 2);
    }

    const loadedAvatars = (
      await Promise.all(studioAvatars.slice(0, 5).map(u => loadCorsImage(u)))
    ).filter(Boolean) as HTMLImageElement[];

    if (mode === 'desktop') {
      const bottomBaseY = H - padY;

      ctx.font = '900 18px sans-serif';
      const ctaText = (studioCtaLabel || 'UNLOCK NOW').toUpperCase();
      const ctaW = Math.max(210, ctx.measureText(ctaText).width + 56);
      const ctaH = 56;
      const ctaX = W - padX - ctaW;
      const ctaY = bottomBaseY - ctaH;

      ctx.fillStyle = '#fe9a00';
      drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 16);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaText, ctaX + ctaW / 2, ctaY + ctaH / 2 + 1);
      ctx.textAlign = 'left';

      const avSize = 58;
      const avStep = 44;
      const totalAvW =
        loadedAvatars.length > 0 ? avSize + (loadedAvatars.length - 1) * avStep : 0;
      const avStartX = ctaX - totalAvW - 24;
      const avCenterY = ctaY + ctaH / 2;

      loadedAvatars.forEach((avImg, idx) => {
        const cx = avStartX + idx * avStep + avSize / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(avImg, cx - avSize / 2, avCenterY - avSize / 2, avSize, avSize);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#fe9a00';
        ctx.stroke();
      });

      const maxTextW = Math.max(500, (loadedAvatars.length > 0 ? avStartX : ctaX) - padX - 32);
      ctx.font = '900 20px sans-serif';
      ctx.fillStyle = '#fe9a00';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(studioSubheadline.toUpperCase(), padX, bottomBaseY - 4);

      let fontSize = 52;
      ctx.font = `900 italic ${fontSize}px sans-serif`;
      while (ctx.measureText(studioHeadline).width > maxTextW && fontSize > 28) {
        fontSize -= 2;
        ctx.font = `900 italic ${fontSize}px sans-serif`;
      }
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 14;
      ctx.fillText(studioHeadline, padX, bottomBaseY - 34);
      ctx.shadowBlur = 0;
    } else {
      const bottomY = H - padY;

      const ctaH = 68;
      const ctaY = bottomY - ctaH;
      ctx.fillStyle = '#fe9a00';
      drawRoundedRect(ctx, padX, ctaY, W - padX * 2, ctaH, 20);
      ctx.fill();
      ctx.font = '900 24px sans-serif';
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((studioCtaLabel || 'UNLOCK NOW').toUpperCase(), W / 2, ctaY + ctaH / 2 + 2);

      const subY = ctaY - 26;
      ctx.font = '900 20px sans-serif';
      ctx.fillStyle = '#fe9a00';
      ctx.fillText(studioSubheadline.toUpperCase(), W / 2, subY);

      ctx.fillStyle = '#ffffff';
      const mFontSize = 52;
      ctx.font = `900 italic ${mFontSize}px sans-serif`;
      const maxMobileTextW = W - padX * 2;
      const words = studioHeadline.split(' ');
      let lines: string[] = [];
      let currentLine = '';
      words.forEach(w => {
        const test = currentLine ? `${currentLine} ${w}` : w;
        if (ctx.measureText(test).width > maxMobileTextW && currentLine) {
          lines.push(currentLine);
          currentLine = w;
        } else {
          currentLine = test;
        }
      });
      if (currentLine) lines.push(currentLine);
      lines = lines.slice(0, 2);

      let headlineTopY = subY - 38;
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 16;
      for (let i = lines.length - 1; i >= 0; i--) {
        ctx.fillText(lines[i], W / 2, headlineTopY);
        headlineTopY -= mFontSize + 6;
      }
      ctx.shadowBlur = 0;

      if (loadedAvatars.length > 0) {
        const avSize = 68;
        const avStep = 52;
        const totalW = avSize + (loadedAvatars.length - 1) * avStep;
        const startX = (W - totalW) / 2;
        const avCenterY = headlineTopY - 22;

        loadedAvatars.forEach((avImg, idx) => {
          const cx = startX + idx * avStep + avSize / 2;
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(avImg, cx - avSize / 2, avCenterY - avSize / 2, avSize, avSize);
          ctx.restore();

          ctx.beginPath();
          ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#fe9a00';
          ctx.stroke();
        });
      }
      ctx.textAlign = 'left';
    }

    return new Promise(resolve => {
      canvas.toBlob(
        blob => {
          canvas.width = 0;
          canvas.height = 0;
          resolve(blob);
        },
        'image/webp',
        0.85
      );
    });
  };

  const handleGenerateAndApplyBanners = async (slideId: any) => {
    if (!studioBgUrl) {
      alert('Please select a Hype Card or Avatar artwork first!');
      return;
    }

    setIsGeneratingBanners(true);
    try {
      const [desktopBlob, mobileBlob] = await Promise.all([
        renderBannerCanvasToBlob('desktop'),
        renderBannerCanvasToBlob('mobile')
      ]);

      if (!desktopBlob || !mobileBlob) {
        throw new Error('Could not generate banner images.');
      }

      const ts = Date.now();
      const desktopPath = `hero-banners/store_hero_pc_${ts}.webp`;
      const mobilePath = `hero-banners/store_hero_mobile_${ts}.webp`;

      const [upDesktop, upMobile] = await Promise.all([
        supabase.storage
          .from('assets')
          .upload(desktopPath, desktopBlob, {
            upsert: true,
            contentType: 'image/webp',
            cacheControl: '31536000'
          }),
        supabase.storage
          .from('assets')
          .upload(mobilePath, mobileBlob, {
            upsert: true,
            contentType: 'image/webp',
            cacheControl: '31536000'
          })
      ]);

      let desktopFinalUrl = '';
      let mobileFinalUrl = '';

      if (!upDesktop.error) {
        desktopFinalUrl =
          supabase.storage.from('assets').getPublicUrl(desktopPath).data?.publicUrl || '';
      }
      if (!upMobile.error) {
        mobileFinalUrl =
          supabase.storage.from('assets').getPublicUrl(mobilePath).data?.publicUrl || '';
      }

      if (!desktopFinalUrl) desktopFinalUrl = URL.createObjectURL(desktopBlob);
      if (!mobileFinalUrl) mobileFinalUrl = URL.createObjectURL(mobileBlob);

      const storeLink = selectedStudioProduct
        ? `/?view=shop&item=${encodeURIComponent(
            selectedStudioProduct.slug || selectedStudioProduct.id
          )}`
        : `/?view=shop`;

      const autoStartsAt = selectedStudioProduct?.available_from
        ? toSlideLocalInput(selectedStudioProduct.available_from)
        : undefined;
      const autoEndsAt = selectedStudioProduct?.available_until
        ? toSlideLocalInput(selectedStudioProduct.available_until)
        : undefined;

      setSlides(prev =>
        prev.map((s: any) =>
          s.id === slideId
            ? {
                ...s,
                desktop_url: desktopFinalUrl,
                mobile_url: mobileFinalUrl,
                linkType: 'external',
                linkTarget: storeLink,
                startsAt: autoStartsAt || s.startsAt || '',
                endsAt: autoEndsAt || s.endsAt || ''
              }
            : s
        )
      );

      markDirty();
      setActiveStudioSlideId(null);
    } catch (err: any) {
      alert('Failed to generate hero banners: ' + (err.message || 'Please try again.'));
    } finally {
      setIsGeneratingBanners(false);
    }
  };

  const addSlide = () => {
    setSlides(prev => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        linkType: 'series',
        linkTarget: '',
        desktop_url: '',
        mobile_url: '',
        startsAt: '',
        endsAt: ''
      }
    ]);
    markDirty();
  };

  const removeSlide = (idToRemove: any) => {
    if (!window.confirm('Delete this hero slide?')) return;
    setSlides(prev => prev.filter((slide: any) => slide.id !== idToRemove));
    markDirty();
  };

  const moveSlide = (index: number, direction: 'up' | 'down') => {
    setSlides(prev => {
      const next = [...prev];
      if (direction === 'up' && index > 0) {
        [next[index - 1], next[index]] = [next[index], next[index - 1]];
      } else if (direction === 'down' && index < next.length - 1) {
        [next[index + 1], next[index]] = [next[index], next[index + 1]];
      }
      return next;
    });
    markDirty();
  };

  const updateSlide = (id: any, field: string, value: any) => {
    setSlides(prev =>
      prev.map((slide: any) => (slide.id === id ? { ...slide, [field]: value } : slide))
    );
    markDirty();
  };

  const createSection = () => {
    const rawTitle = window.prompt('Enter new Home Page section title:');
    const title = rawTitle?.trim();
    if (!title) return;
    if (sections.some((s: any) => s.title.toLowerCase() === title.toLowerCase())) {
      alert('A section with that name already exists!');
      return;
    }
    setSections(prev => [...prev, { title }]);
    setSectionSeries(prev => ({ ...prev, [title]: [] }));
    markDirty();
  };

  const removeSection = (titleToRemove: string) => {
    if (
      !window.confirm(
        `Delete the "${titleToRemove}" section from the Home Page?\n\n(Series inside it will become Unassigned, not deleted.)`
      )
    )
      return;
    setSections(prev => prev.filter((s: any) => s.title !== titleToRemove));
    setSectionSeries(prev => {
      const next = { ...prev };
      delete next[titleToRemove];
      return next;
    });
    markDirty();
  };

  const renameSection = (oldTitle: string) => {
    const rawNew = window.prompt(`Rename "${oldTitle}" to:`, oldTitle);
    const newTitle = rawNew?.trim();
    if (!newTitle || newTitle === oldTitle) return;
    if (sections.some((s: any) => s.title.toLowerCase() === newTitle.toLowerCase())) {
      alert('A section with that name already exists!');
      return;
    }

    setSections(prev =>
      prev.map((s: any) => (s.title === oldTitle ? { ...s, title: newTitle } : s))
    );
    setSectionSeries(prev => {
      const next = { ...prev };
      next[newTitle] = next[oldTitle] || [];
      delete next[oldTitle];
      return next;
    });
    markDirty();
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    setSections(prev => {
      const next = [...prev];
      if (direction === 'up' && index > 0) {
        [next[index - 1], next[index]] = [next[index], next[index - 1]];
      } else if (direction === 'down' && index < next.length - 1) {
        [next[index + 1], next[index]] = [next[index], next[index + 1]];
      }
      return next;
    });
    markDirty();
  };

  const findCurrentSectionForSlug = (slug: string): string | null => {
    for (const [secTitle, list] of Object.entries(sectionSeries)) {
      if ((list || []).some((s: any) => s.slug === slug)) {
        return secTitle;
      }
    }
    return null;
  };

  const handleAddSeries = (targetSectionTitle: string, seriesSlug: string) => {
    if (!seriesSlug) return;
    const seriesToAdd = allSeries.find((s: any) => s.slug === seriesSlug);
    if (!seriesToAdd) return;

    setSectionSeries(prev => {
      const next: Record<string, any[]> = {};
      for (const [secTitle, list] of Object.entries(prev)) {
        next[secTitle] = (list || []).filter((s: any) => s.slug !== seriesSlug);
      }
      next[targetSectionTitle] = [
        ...(next[targetSectionTitle] || []),
        { ...seriesToAdd, home_section: targetSectionTitle }
      ];
      return next;
    });

    markDirty();
  };

  const removeSeriesFromSection = (sectionTitle: string, seriesSlug: string) => {
    setSectionSeries(prev => ({
      ...prev,
      [sectionTitle]: (prev[sectionTitle] || []).filter((s: any) => s.slug !== seriesSlug)
    }));
    markDirty();
  };

  const moveSeries = (sectionTitle: string, index: number, direction: 'up' | 'down') => {
    setSectionSeries(prev => {
      const arr = [...(prev[sectionTitle] || [])];
      if (direction === 'up' && index > 0) {
        [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
      } else if (direction === 'down' && index < arr.length - 1) {
        [arr[index + 1], arr[index]] = [arr[index], arr[index + 1]];
      }
      return { ...prev, [sectionTitle]: arr };
    });
    markDirty();
  };

  const handleSeriesDrop = (targetSectionTitle: string, dropIndex: number) => {
    if (!draggedSeriesInfo) return;
    const { sectionTitle: sourceSection, index: sourceIndex } = draggedSeriesInfo;
    setDraggedSeriesInfo(null);

    if (sourceSection === targetSectionTitle && sourceIndex === dropIndex) return;

    setSectionSeries(prev => {
      const next = { ...prev };
      const sourceArr = [...(next[sourceSection] || [])];
      const [movedItem] = sourceArr.splice(sourceIndex, 1);
      if (!movedItem) return prev;

      if (sourceSection === targetSectionTitle) {
        sourceArr.splice(dropIndex, 0, movedItem);
        next[sourceSection] = sourceArr;
      } else {
        const targetArr = [...(next[targetSectionTitle] || [])].filter(
          (s: any) => s.slug !== movedItem.slug
        );
        targetArr.splice(dropIndex, 0, { ...movedItem, home_section: targetSectionTitle });
        next[sourceSection] = sourceArr;
        next[targetSectionTitle] = targetArr;
      }
      return next;
    });
    markDirty();
  };

  const handleSaveHome = async () => {
    setIsSaving(true);
    try {
      const { error: slideDelErr } = await supabase
        .from('hero_slides')
        .delete()
        .not('id', 'is', null);
      if (slideDelErr) throw slideDelErr;

      const validSlides = slides
        .filter((s: any) => s.desktop_url || s.mobile_url)
        .map((slide: any) => {
          const lType = slide.linkType || 'series';
          return {
            desktop_url: slide.desktop_url,
            mobile_url: slide.mobile_url,
            link_type: lType,
            link_target: normalizeSlideLinkTarget(lType, slide.linkTarget || ''),
            starts_at: slide.startsAt ? new Date(slide.startsAt).toISOString() : null,
            ends_at: slide.endsAt ? new Date(slide.endsAt).toISOString() : null
          };
        });

      if (validSlides.length > 0) {
        let { error: slideInsErr } = await supabase.from('hero_slides').insert(validSlides);
        if (slideInsErr && String(slideInsErr.message || '').includes('starts_at')) {
          const fallbackSlides = validSlides.map(({ starts_at, ends_at, ...rest }: any) => rest);
          const retry = await supabase.from('hero_slides').insert(fallbackSlides);
          slideInsErr = retry.error;
        }
        if (slideInsErr) throw slideInsErr;
      }

      const { error: secDelErr } = await supabase
        .from('home_sections')
        .delete()
        .not('title', 'is', null);
      if (secDelErr) throw secDelErr;

      const newSections = sections.map((sec: any, i: number) => ({
        title: sec.title,
        display_order: i + 1
      }));

      if (newSections.length > 0) {
        const { error: secInsErr } = await supabase.from('home_sections').insert(newSections);
        if (secInsErr) throw secInsErr;
      }

      const updatesBySlug = new Map<
        string,
        { slug: string; home_section: string; display_order: number }
      >();

      sections.forEach((sec: any) => {
        const seriesInSec = sectionSeries[sec.title] || [];
        seriesInSec.forEach((s: any, idx: number) => {
          if (!s?.slug) return;
          updatesBySlug.set(s.slug, {
            slug: s.slug,
            home_section: sec.title,
            display_order: idx + 1
          });
        });
      });

      allSeries.forEach((s: any) => {
        if (!s?.slug) return;
        if (!updatesBySlug.has(s.slug) && s.home_section && s.home_section !== 'None') {
          updatesBySlug.set(s.slug, {
            slug: s.slug,
            home_section: 'None',
            display_order: 99
          });
        }
      });

      const allUpdates = Array.from(updatesBySlug.values());
      const batchSize = 6;
      for (let i = 0; i < allUpdates.length; i += batchSize) {
        const batch = allUpdates.slice(i, i + batchSize);
        const results = await Promise.all(
          batch.map(u =>
            supabase
              .from('series')
              .update({ home_section: u.home_section, display_order: u.display_order })
              .eq('slug', u.slug)
          )
        );
        const failed = results.find(r => r.error);
        if (failed?.error) throw failed.error;
      }

      invalidateHomeHeroCache();
      window.dispatchEvent(new Event('seriesUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      await fetchLayoutData();
      markClean();
      alert('SUCCESS! Home Page layout & series sections have been updated.');
    } catch (error: any) {
      alert('Failed to save layout: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const unassignedSeries = allSeries.filter((s: any) => !findCurrentSectionForSlug(s.slug));

  const renderLiveBannerPreview = (mode: 'desktop' | 'mobile') => {
    const zoom = (mode === 'desktop' ? pcZoom : mobileZoom) / 100;
    const panX = mode === 'desktop' ? pcPanX : mobilePanX;
    const panY = mode === 'desktop' ? pcPanY : mobilePanY;
    const vigAlpha = (mode === 'desktop' ? pcVignette : mobileVignette) / 100;

    return (
      <div
        onClick={() => setActiveCropDevice(mode === 'desktop' ? 'pc' : 'mobile')}
        className={`relative w-full overflow-hidden rounded-2xl border-2 transition-all bg-zinc-950 select-none shadow-2xl flex flex-col justify-between cursor-pointer ${
          mode === 'desktop'
            ? 'aspect-[3/1] p-3.5 sm:p-4'
            : 'aspect-[2/3] max-w-[240px] mx-auto p-3.5'
        } ${
          (mode === 'desktop' && activeCropDevice === 'pc') ||
          (mode === 'mobile' && activeCropDevice === 'mobile')
            ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/40'
            : 'border-zinc-800 hover:border-zinc-600'
        }`}
        style={{ containerType: 'inline-size' }}
      >
        {studioBgUrl && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              src={studioBgUrl}
              alt="Hero Preview"
              className="w-full h-full object-cover transition-transform duration-150"
              style={{
                objectPosition: `${panX}% ${panY}%`,
                transform: `scale(${zoom})`,
                transformOrigin: `${panX}% ${panY}%`
              }}
            />
          </div>
        )}

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(0,0,0,${Math.min(
              0.7,
              vigAlpha * 0.65
            )}) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 54%, rgba(0,0,0,${Math.min(
              0.96,
              0.55 + vigAlpha * 0.45
            )}) 100%)`
          }}
        />

        <div className="relative z-10 flex items-start justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {studioBadge && (
              <span className="px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[7px] sm:text-[8px] font-black uppercase tracking-widest shadow">
                {studioBadge}
              </span>
            )}
            {studioIncludePass && (
              <span className="px-2 py-0.5 rounded-full bg-black/80 border border-[#fe9a00] text-white text-[7px] sm:text-[8px] font-black uppercase tracking-widest flex items-center gap-0.5">
                <Crown className="w-2.5 h-2.5 text-[#fe9a00]" /> 1-Yr Pass
              </span>
            )}
            {studioBonusHypes > 0 && mode === 'desktop' && (
              <span className="px-2 py-0.5 rounded-full bg-amber-950/90 border border-yellow-300 text-yellow-200 text-[7px] sm:text-[8px] font-black uppercase tracking-widest flex items-center gap-0.5">
                <Flame className="w-2.5 h-2.5 text-yellow-300 fill-yellow-300" /> +{studioBonusHypes} Vaulted
              </span>
            )}
            {studioCardCount > 0 && mode === 'desktop' && (
              <span className="px-2 py-0.5 rounded-full bg-black/80 border border-white/20 text-zinc-200 text-[7px] sm:text-[8px] font-black uppercase tracking-widest">
                {studioCardCount} Card{studioCardCount > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {studioPriceLabel && (
            <div className="px-2 py-0.5 rounded-xl bg-black/90 border border-[#fe9a00] flex items-baseline gap-1 shrink-0">
              {studioOrigPriceLabel && (
                <span className="text-[7px] font-black italic text-zinc-400 line-through">
                  {studioOrigPriceLabel}
                </span>
              )}
              <span className="text-[11px] sm:text-xs font-black italic text-[#fe9a00]">
                {studioPriceLabel}
              </span>
            </div>
          )}
        </div>

        {mode === 'desktop' ? (
          <div className="relative z-10 flex items-end justify-between gap-3 pt-4">
            <div className="min-w-0 flex-1">
              <h4
                className="font-black italic uppercase tracking-tight text-white leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] line-clamp-1"
                style={{ fontSize: 'clamp(0.85rem, 3.2cqi, 1.35rem)' }}
              >
                {studioHeadline}
              </h4>
              <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-[#fe9a00] mt-0.5 truncate drop-shadow">
                {studioSubheadline}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {studioAvatars.length > 0 && (
                <div className="flex -space-x-2">
                  {studioAvatars.slice(0, 5).map((u, idx) => (
                    <img
                      key={idx}
                      src={u}
                      alt=""
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-950 shadow-md"
                    />
                  ))}
                </div>
              )}

              {studioSigs.map((sig, idx) =>
                sig.signature_url ? (
                  <div
                    key={idx}
                    className="bg-black/85 border border-[#fe9a00]/50 rounded-lg px-1.5 py-0.5 hidden sm:flex flex-col items-center"
                  >
                    <div className="w-9 h-3.5 flex items-center justify-center">
                      <div
                        className="w-full h-full bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500"
                        style={{
                          WebkitMaskImage: `url('${sig.signature_url}')`,
                          WebkitMaskSize: 'contain',
                          WebkitMaskRepeat: 'no-repeat',
                          WebkitMaskPosition: 'center',
                          maskImage: `url('${sig.signature_url}')`,
                          maskSize: 'contain',
                          maskRepeat: 'no-repeat',
                          maskPosition: 'center'
                        }}
                      />
                    </div>
                  </div>
                ) : null
              )}

              <span className="px-3 py-1.5 rounded-xl bg-[#fe9a00] text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest shadow-lg shrink-0">
                {studioCtaLabel}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center text-center gap-1.5 pt-4">
            {studioAvatars.length > 0 && (
              <div className="flex -space-x-2 mb-0.5">
                {studioAvatars.slice(0, 5).map((u, idx) => (
                  <img
                    key={idx}
                    src={u}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-950 shadow-md"
                  />
                ))}
              </div>
            )}
            <h4 className="text-xs font-black italic uppercase tracking-tight text-white leading-tight line-clamp-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              {studioHeadline}
            </h4>
            <p className="text-[7px] font-black uppercase tracking-wider text-[#fe9a00] line-clamp-1">
              {studioSubheadline}
            </p>
            <span className="w-full py-1.5 rounded-xl bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-widest shadow-lg mt-0.5">
              {studioCtaLabel}
            </span>
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-center">
        <RefreshCw className="w-6 h-6 text-[#fe9a00] animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
          Loading Live Home Layout...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up pb-12">
      <div className="sticky top-2 z-40 bg-zinc-950/95 backdrop-blur-md border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xl">
        <div>
          <h2 className="text-sm sm:text-base font-black italic uppercase tracking-wider text-white flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-[#fe9a00]" /> Home Page Layout &amp; Hero Editor
          </h2>
          <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mt-0.5">
            Upload custom banners, schedule automatic start/end swaps, or auto-generate PC &amp; Mobile WebP banners from any Store Drop!
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchLayoutData}
            disabled={isSaving}
            className="px-3.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reload
          </button>
          <button
            type="button"
            onClick={handleSaveHome}
            disabled={isSaving}
            className="px-6 py-2.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl shadow-[0_0_20px_rgba(254,154,0,0.3)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {isSaving ? 'Saving Layout...' : 'Save Complete Layout'}
          </button>
        </div>
      </div>

      {/* 1. HERO SLIDESHOW MANAGER */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-lg">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-4 h-4 text-[#fe9a00]" />
            <div>
              <h3 className="font-black uppercase tracking-widest text-[#fe9a00] text-xs">
                Hero Banner Slideshow ({slides.length} Slides)
              </h3>
              <p className="text-[10px] text-zinc-400 font-bold">
                Upload custom banners OR click &ldquo;Auto-Build from Store Drop&rdquo; on any slide — plus set optional Go Live / Auto-End swap times!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={addSlide}
            className="text-[10px] font-black uppercase tracking-widest bg-[#fe9a00] text-black px-4 py-2 rounded-xl hover:bg-white transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Slide
          </button>
        </div>

        <div className="space-y-5">
          {slides.map((slide: any, index: number) => {
            const isStudioOpen = activeStudioSlideId === slide.id;
            const nowMs = Date.now();
            const startMs = slide.startsAt ? new Date(slide.startsAt).getTime() : null;
            const endMs = slide.endsAt ? new Date(slide.endsAt).getTime() : null;
            const isScheduledFuture = Boolean(startMs && !isNaN(startMs) && startMs > nowMs);
            const isExpiredSlide = Boolean(endMs && !isNaN(endMs) && endMs <= nowMs);

            return (
              <div
                key={slide.id}
                className="bg-black border border-zinc-800 p-4 rounded-xl relative group space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black text-[#fe9a00] uppercase tracking-widest bg-[#fe9a00]/10 border border-[#fe9a00]/30 px-2.5 py-1 rounded">
                      Slide #{index + 1}
                    </span>
                    {slide.linkType === 'series_release_48h' && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-amber-950 text-[#fe9a00] border border-[#fe9a00]/50 px-2.5 py-1 rounded">
                        ⚡ Auto-Syncs w/ Scheduler (Shows 48h on New Ch.)
                      </span>
                    )}
                    {slide.linkType === 'oneshot_release' && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-purple-950 text-purple-200 border border-purple-500/50 px-2.5 py-1 rounded">
                        ⚡ Auto-Syncs w/ One-Shot Wednesday &amp; Debuts
                      </span>
                    )}

                    {isScheduledFuture && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-950 text-emerald-400 border border-emerald-500/40 px-2.5 py-1 rounded">
                        🗓️ Scheduled ({new Date(slide.startsAt).toLocaleString()})
                      </span>
                    )}
                    {isExpiredSlide && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-zinc-900 text-zinc-400 border border-zinc-700 px-2.5 py-1 rounded">
                        Ended ({new Date(slide.endsAt).toLocaleString()})
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => openStudioForSlide(slide.id)}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer border ${
                        isStudioOpen
                          ? 'bg-[#fe9a00] text-black border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.35)]'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-[#fe9a00] border-[#fe9a00]/50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isStudioOpen
                        ? 'Close Store Banner Studio'
                        : '✨ Auto-Build PC & Mobile Banner from Store Drop'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveSlide(index, 'up')}
                      disabled={index === 0}
                      className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Slide Up"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(index, 'down')}
                      disabled={index === slides.length - 1}
                      className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Slide Down"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    {slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSlide(slide.id)}
                        className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-red-500 ml-1 cursor-pointer"
                        title="Delete Slide"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isStudioOpen && (
                  <div className="bg-gradient-to-b from-zinc-950 via-zinc-900/90 to-black border-2 border-[#fe9a00] rounded-2xl p-5 space-y-5 shadow-[0_0_40px_rgba(254,154,0,0.2)] animate-fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5" /> Store Product Hero Studio (Independent PC &amp; Mobile Crop)
                        </span>
                        <h4 className="text-sm sm:text-base font-black italic uppercase text-white mt-0.5">
                          Pick a Store Product &amp; Choose Your Edge-to-Edge Hero Art
                        </h4>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={studioProductId}
                          onChange={e => {
                            const nextId = e.target.value;
                            setStudioProductId(nextId);
                            const found = storeProducts.find(
                              p => String(p.id) === String(nextId)
                            );
                            if (found) loadProductIntoBannerStudio(found);
                          }}
                          className="bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00]"
                        >
                          {storeProducts.map(prod => (
                            <option key={prod.id} value={prod.id}>
                              {prod.title} (${prod.listed_price_dollars ?? 0})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {studioCardAssets.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5" /> Included Hype Card Art ({studioCardAssets.length}) — Click to Use as Crisp Edge-to-Edge Hero BG:
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {studioCardAssets.map(card => {
                              const active = studioBgUrl === card.image_url;
                              return (
                                <button
                                  key={card.id}
                                  type="button"
                                  onClick={() => setStudioBgUrl(card.image_url)}
                                  className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-black ${
                                    active
                                      ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50 shadow-[0_0_20px_rgba(254,154,0,0.4)]'
                                      : 'border-zinc-800 hover:border-zinc-500'
                                  }`}
                                >
                                  <div className="w-full aspect-[1.58] bg-zinc-900 overflow-hidden relative">
                                    <img
                                      src={card.image_url}
                                      alt={card.label}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    {active && (
                                      <span className="absolute top-1.5 right-1.5 bg-emerald-400 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded">
                                        ✓ Active Hero Art
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[9px] font-black uppercase text-white truncate w-full px-2 py-1 text-left bg-zinc-950">
                                    {card.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {studioAvatarAssets.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-zinc-800/80">
                          <span className="text-[9px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                            <Layers className="w-3 h-3 text-purple-400" /> Included Character Avatars ({studioAvatarAssets.length}) — Click Any Avatar to Use as Crisp Hero BG:
                          </span>
                          <div className="grid grid-cols-5 gap-2">
                            {studioAvatarAssets.map(av => {
                              const active = studioBgUrl === av.image_url;
                              return (
                                <button
                                  key={av.id}
                                  type="button"
                                  onClick={() => setStudioBgUrl(av.image_url)}
                                  className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-black ${
                                    active
                                      ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50'
                                      : 'border-zinc-800 hover:border-zinc-600'
                                  }`}
                                >
                                  <div className="w-full aspect-square bg-zinc-900 overflow-hidden relative">
                                    <img
                                      src={av.image_url}
                                      alt={av.label}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    {active && (
                                      <span className="absolute top-1 right-1 bg-emerald-400 text-black text-[7px] font-black uppercase px-1 rounded">
                                        ✓
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[8px] font-black uppercase text-zinc-300 truncate w-full px-1 py-1 text-center bg-zinc-950">
                                    {av.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2 border-t border-zinc-800">
                      <div className="lg:col-span-5 bg-black/70 border border-zinc-800 rounded-xl p-4 space-y-4">
                        <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                          <button
                            type="button"
                            onClick={() => setActiveCropDevice('pc')}
                            className={`py-2 px-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              activeCropDevice === 'pc'
                                ? 'bg-[#fe9a00] text-black shadow-md'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            <Monitor className="w-3.5 h-3.5" /> PC Crop (3:1)
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveCropDevice('mobile')}
                            className={`py-2 px-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              activeCropDevice === 'mobile'
                                ? 'bg-[#fe9a00] text-black shadow-md'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            <Smartphone className="w-3.5 h-3.5" /> Mobile Crop (2:3)
                          </button>
                        </div>

                        {activeCropDevice === 'pc' ? (
                          <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-3.5 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                                <Crop className="w-3.5 h-3.5" /> PC / Desktop (3:1) Sliders
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setPcZoom(112);
                                  setPcPanX(50);
                                  setPcPanY(30);
                                  setPcVignette(40);
                                }}
                                className="text-[8px] font-black uppercase text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                              >
                                Reset PC Crop
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Zoom</span>
                                  <span className="text-[#fe9a00]">{pcZoom}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={100}
                                  max={250}
                                  value={pcZoom}
                                  onChange={e => setPcZoom(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Vignette</span>
                                  <span className="text-[#fe9a00]">{pcVignette}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={10}
                                  max={90}
                                  value={pcVignette}
                                  onChange={e => setPcVignette(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Pan X (Left/Right)</span>
                                  <span className="text-[#fe9a00]">{pcPanX}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={pcPanX}
                                  onChange={e => setPcPanX(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Pan Y (Up/Down)</span>
                                  <span className="text-[#fe9a00]">{pcPanY}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={pcPanY}
                                  onChange={e => setPcPanY(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-3.5 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                                <Crop className="w-3.5 h-3.5" /> Mobile (2:3) Sliders
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileZoom(118);
                                  setMobilePanX(50);
                                  setMobilePanY(25);
                                  setMobileVignette(45);
                                }}
                                className="text-[8px] font-black uppercase text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                              >
                                Reset Mobile Crop
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Zoom</span>
                                  <span className="text-[#fe9a00]">{mobileZoom}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={100}
                                  max={250}
                                  value={mobileZoom}
                                  onChange={e => setMobileZoom(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Vignette</span>
                                  <span className="text-[#fe9a00]">{mobileVignette}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={10}
                                  max={90}
                                  value={mobileVignette}
                                  onChange={e => setMobileVignette(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Pan X</span>
                                  <span className="text-[#fe9a00]">{mobilePanX}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={mobilePanX}
                                  onChange={e => setMobilePanX(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Pan Y</span>
                                  <span className="text-[#fe9a00]">{mobilePanY}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={mobilePanY}
                                  onChange={e => setMobilePanY(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="space-y-2 pt-2 border-t border-zinc-800">
                          <div>
                            <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                              Headline
                            </label>
                            <input
                              type="text"
                              value={studioHeadline}
                              onChange={e => setStudioHeadline(e.target.value)}
                              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                              Subheadline / Perks Line
                            </label>
                            <input
                              type="text"
                              value={studioSubheadline}
                              onChange={e => setStudioSubheadline(e.target.value)}
                              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                                Top Badge
                              </label>
                              <input
                                type="text"
                                value={studioBadge}
                                onChange={e => setStudioBadge(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                                CTA Button Text
                              </label>
                              <input
                                type="text"
                                value={studioCtaLabel}
                                onChange={e => setStudioCtaLabel(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#fe9a00]"
                              />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isGeneratingBanners}
                          onClick={() => handleGenerateAndApplyBanners(slide.id)}
                          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] cursor-pointer disabled:opacity-50"
                        >
                          {isGeneratingBanners ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Generating PC &amp; Mobile Banners...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 fill-black" /> Generate &amp; Apply PC + Mobile Banners
                            </>
                          )}
                        </button>
                      </div>

                      <div className="lg:col-span-7 space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                              <Monitor className="w-3.5 h-3.5" /> Live PC / Desktop Hero Preview (3:1 Widescreen)
                            </span>
                            <span className="text-[9px] font-bold uppercase text-zinc-400">
                              Zoom: {pcZoom}% • X: {pcPanX}% • Y: {pcPanY}%
                            </span>
                          </div>
                          {renderLiveBannerPreview('desktop')}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                              <Smartphone className="w-3.5 h-3.5" /> Live Mobile Hero Preview (2:3 Vertical)
                            </span>
                            <span className="text-[9px] font-bold uppercase text-zinc-400">
                              Zoom: {mobileZoom}% • X: {mobilePanX}% • Y: {mobilePanY}%
                            </span>
                          </div>
                          {renderLiveBannerPreview('mobile')}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                      Desktop Banner (Wide 3:1)
                    </span>
                    {slide.desktop_url && (
                      <img
                        src={slide.desktop_url}
                        loading="lazy"
                        alt="Desktop Preview"
                        className="w-full aspect-[3/1] object-cover rounded-lg mb-2 border border-zinc-700"
                      />
                    )}
                    <GraphicAssetLibraryPicker
                      defaultCategory="home_banner_desktop"
                      buttonLabel="Choose PC Banner from Graphic Library"
                      currentUrl={slide.desktop_url}
                      onSelect={url => updateSlide(slide.id, 'desktop_url', url)}
                    />
                    <Dropzone
                      label={slide.desktop_url ? 'Replace Desktop' : '+ Upload Desktop Banner'}
                      height="p-4"
                      folderPath="hero-banners"
                      onUploadComplete={(url: any) => updateSlide(slide.id, 'desktop_url', url)}
                    />
                  </div>
                  <div>
                    <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                      Mobile Banner (Vertical 2:3)
                    </span>
                    {slide.mobile_url && (
                      <img
                        src={slide.mobile_url}
                        loading="lazy"
                        alt="Mobile Preview"
                        className="w-32 aspect-[2/3] object-cover rounded-lg mb-2 border border-zinc-700 mx-auto"
                      />
                    )}
                    <GraphicAssetLibraryPicker
                      defaultCategory="home_banner_mobile"
                      buttonLabel="Choose Mobile Banner from Graphic Library"
                      currentUrl={slide.mobile_url}
                      onSelect={url => updateSlide(slide.id, 'mobile_url', url)}
                    />
                    <Dropzone
                      label={slide.mobile_url ? 'Replace Mobile' : '+ Upload Mobile Banner'}
                      height="p-4"
                      folderPath="hero-banners"
                      onUploadComplete={(url: any) => updateSlide(slide.id, 'mobile_url', url)}
                    />
                  </div>
                </div>

                <div className="border-t border-zinc-800 pt-3 mt-2">
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                    Click Destination Link
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={slide.linkType}
                      onChange={e => {
                        const nextType = e.target.value;
                        setSlides(prev =>
                          prev.map((sl: any) =>
                            sl.id === slide.id
                              ? {
                                  ...sl,
                                  linkType: nextType,
                                  linkTarget:
                                    nextType === 'news'
                                      ? 'all'
                                      : nextType === 'app_view'
                                      ? 'news'
                                      : ''
                                }
                              : sl
                          )
                        );
                        markDirty();
                      }}
                      className="bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs sm:w-1/3 focus:border-[#fe9a00] cursor-pointer"
                    >
                      <option value="series">Specific Series Page (Always Live)</option>
                      <option value="staging::series_release_48h">
                        ⚡ [STAGING] Series Auto-Sync (48h New Chapter Drop)
                      </option>
                      <option value="staging::oneshot_release">
                        ⚡ [STAGING] One-Shot Wednesday / Debut Auto-Sync
                      </option>
                      <option value="news">AM News Section / Article</option>
                      <option value="app_view">
                        Every App Section (Shop, Leaderboard, Profile...)
                      </option>
                      <option value="external">Store Item Deep Link / External URL</option>
                    </select>
                    {slide.linkType === 'external' ? (
                      <input
                        type="text"
                        placeholder="https://... or /?view=shop"
                        value={slide.linkTarget}
                        onChange={e => updateSlide(slide.id, 'linkTarget', e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:border-[#fe9a00]"
                      />
                    ) : slide.linkType === 'news' ? (
                      <select
                        value={slide.linkTarget || 'all'}
                        onChange={e => updateSlide(slide.id, 'linkTarget', e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:border-[#fe9a00] cursor-pointer"
                      >
                        <option value="all">AM News Feed (Main Section — /news)</option>
                        {newsPosts.map((np: any) => {
                          const plainTitle = String(np.title?.rendered || '')
                            .replace(/<[^>]+>/g, '')
                            .replace(/&#8217;/g, "'")
                            .replace(/&#8211;|&ndash;/g, '-')
                            .replace(/&amp;/g, '&');
                          return (
                            <option key={np.id} value={String(np.id)}>
                              Spotlight Article: {plainTitle}
                            </option>
                          );
                        })}
                      </select>
                    ) : slide.linkType === 'app_view' ? (
                      <select
                        value={slide.linkTarget || 'news'}
                        onChange={e => updateSlide(slide.id, 'linkTarget', e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:border-[#fe9a00] cursor-pointer"
                      >
                        <option value="news">AM News (/news)</option>
                        <option value="shop">AM Digital &amp; Merch Shop (/shop)</option>
                        <option value="browse">Browse Library (/browse)</option>
                        <option value="leaderboard">Global Leaderboards (/leaderboard)</option>
                        <option value="sub">Saturday AM+ Subscription (/sub)</option>
                        <option value="creators">Creators Roster (/creators)</option>
                        <option value="characters">Character Roster (/characters)</option>
                        <option value="hype-haven">Hype Haven &amp; Autographs (/profile)</option>
                        <option value="faves">My Bookshelf (/faves)</option>
                        <option value="profile">User Profile &amp; Loadout (/profile)</option>
                        <option value="creator-studio">Creator Studio (/creator-studio)</option>
                        <option value="feedback-support">Feedback &amp; Support Modal</option>
                        <option value="settings">Account Settings (/settings)</option>
                        <option value="legal">Legal &amp; Privacy (/legal)</option>
                      </select>
                    ) : (
                      <select
                        value={slide.linkTarget}
                        onChange={e => updateSlide(slide.id, 'linkTarget', e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:border-[#fe9a00] cursor-pointer"
                      >
                        <option value="">-- Select Series --</option>
                        {allSeries.map((s: any) => (
                          <option key={s.slug} value={s.slug}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="border-t border-zinc-800 pt-3 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-emerald-400 mb-1">
                      <Calendar className="w-3 h-3 inline mr-1" /> Go Live At (Optional Auto-Start)
                    </label>
                    <input
                      type="datetime-local"
                      value={slide.startsAt || ''}
                      onChange={e => updateSlide(slide.id, 'startsAt', e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white text-xs font-bold focus:border-[#fe9a00]"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-amber-400 mb-1">
                      <Calendar className="w-3 h-3 inline mr-1" /> Auto-End At (Optional Expiry)
                    </label>
                    <input
                      type="datetime-local"
                      value={slide.endsAt || ''}
                      onChange={e => updateSlide(slide.id, 'endsAt', e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white text-xs font-bold focus:border-[#fe9a00]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 bg-black/70 border border-zinc-800 rounded-xl px-4 py-3 text-[10px] font-bold text-zinc-400">
          ⚡ <strong className="text-[#fe9a00] uppercase">Series Release Hero Banners Moved to Manga Maker:</strong>{' '}
          Manage automatic 48h Chapter Drop &amp; One-Shot Wednesday Hero Banners directly inside{' '}
          <strong className="text-white">Manga Maker (Series Editor)</strong> when creating or editing any series.
        </div>
      </div>

      {/* 2. SERIES SECTIONS LAYOUT BUILDER */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-lg">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-black uppercase tracking-widest text-[#fe9a00] text-xs">
              Home Page Series Sections ({sections.length} Sections)
            </h3>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
              Drag series to reorder, or select any series from the dropdown to move it into that section.
            </p>
          </div>
          <button
            type="button"
            onClick={createSection}
            className="text-[10px] font-black uppercase tracking-widest bg-[#fe9a00] text-black px-4 py-2 rounded-xl hover:bg-white transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Create Section
          </button>
        </div>

        <div className="space-y-6">
          {sections.map((sec: any, secIndex: number) => {
            const listInSec = sectionSeries[sec.title] || [];
            return (
              <div
                key={sec.title}
                onDragOver={e => e.preventDefault()}
                onDrop={() => handleSeriesDrop(sec.title, listInSec.length)}
                className="bg-black border border-zinc-800 rounded-xl overflow-hidden shadow-md"
              >
                <div className="bg-zinc-800/90 px-4 py-3 flex justify-between items-center border-b border-zinc-700">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[10px] font-black text-[#fe9a00] bg-black/60 px-2 py-0.5 rounded border border-zinc-700">
                      #{secIndex + 1}
                    </span>
                    <h4 className="text-white font-black uppercase text-xs tracking-widest">
                      {sec.title}
                    </h4>
                    <span className="text-[10px] font-bold text-zinc-400">
                      ({listInSec.length} series)
                    </span>
                    <button
                      type="button"
                      onClick={() => renameSection(sec.title)}
                      className="p-1 text-zinc-400 hover:text-[#fe9a00] transition-colors cursor-pointer"
                      title="Rename Section"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveSection(secIndex, 'up')}
                      disabled={secIndex === 0}
                      className="p-1.5 rounded bg-zinc-900 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Section Up"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(secIndex, 'down')}
                      disabled={secIndex === sections.length - 1}
                      className="p-1.5 rounded bg-zinc-900 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Section Down"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.title)}
                      className="p-1.5 rounded bg-zinc-900 text-zinc-500 hover:text-red-500 ml-1 cursor-pointer"
                      title="Delete Section"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  {listInSec.length === 0 && (
                    <div className="text-center py-6 border border-dashed border-zinc-800 rounded-lg text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                      No series in {sec.title} yet. Use the dropdown below to assign series.
                    </div>
                  )}

                  {listInSec.map((s: any, sIndex: number) => (
                    <div
                      key={s.slug}
                      draggable
                      onDragStart={() =>
                        setDraggedSeriesInfo({ sectionTitle: sec.title, index: sIndex })
                      }
                      onDragOver={e => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onDrop={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSeriesDrop(sec.title, sIndex);
                      }}
                      className="flex items-center justify-between bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 p-2.5 rounded-lg cursor-grab transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[10px] font-black text-zinc-500 w-5 text-center">
                          {sIndex + 1}
                        </span>
                        <img
                          src={s.cover_url || s.character_url}
                          loading="lazy"
                          alt={s.title}
                          className="w-9 h-9 object-cover rounded bg-zinc-800 border border-zinc-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-white uppercase truncate">
                              {s.title}
                            </span>
                            {s.is_hidden && (
                              <span className="text-[8px] font-black uppercase bg-red-950 text-red-400 border border-red-500/40 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <EyeOff className="w-2.5 h-2.5" /> Hidden
                              </span>
                            )}
                          </div>
                          <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block truncate">
                            {s.creator_name || s.slug}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSeries(sec.title, sIndex, 'up')}
                          disabled={sIndex === 0}
                          className="p-1.5 rounded bg-black/60 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move Up"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSeries(sec.title, sIndex, 'down')}
                          disabled={sIndex === listInSec.length - 1}
                          className="p-1.5 rounded bg-black/60 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move Down"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSeriesFromSection(sec.title, s.slug)}
                          className="p-1.5 rounded bg-black/60 text-zinc-500 hover:text-red-500 ml-1 cursor-pointer"
                          title={`Remove ${s.title} from ${sec.title}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <select
                    value=""
                    onChange={e => {
                      handleAddSeries(sec.title, e.target.value);
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 border-dashed rounded-lg p-3 text-zinc-300 font-bold text-xs mt-2 cursor-pointer focus:border-[#fe9a00] transition-colors"
                  >
                    <option value="">+ Assign or Move a Series to {sec.title}...</option>
                    {allSeries
                      .filter(
                        (s: any) => !listInSec.some((existing: any) => existing.slug === s.slug)
                      )
                      .map((s: any) => {
                        const currentSec = findCurrentSectionForSlug(s.slug);
                        return (
                          <option key={s.slug} value={s.slug}>
                            {s.title}{' '}
                            {currentSec ? `(Move from: ${currentSec})` : '(Unassigned)'}
                            {s.is_hidden ? ' [HIDDEN]' : ''}
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        {unassignedSeries.length > 0 && (
          <div className="mt-6 bg-black/60 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <FolderOpen className="w-4 h-4 text-zinc-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                Unassigned Series ({unassignedSeries.length} not shown on Home Page rows)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {unassignedSeries.map((s: any) => (
                <span
                  key={s.slug}
                  className="text-[10px] font-bold bg-zinc-900 border border-zinc-800 text-zinc-300 px-2.5 py-1 rounded-lg"
                >
                  {s.title}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleSaveHome}
        disabled={isSaving}
        className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-4 rounded-xl hover:bg-white transition-colors shadow-[0_0_25px_rgba(254,154,0,0.3)] cursor-pointer disabled:opacity-50"
      >
        {isSaving ? 'SAVING HOME LAYOUT...' : 'Save Complete Layout'}
      </button>
    </div>
  );
};
```

## File: src/App.tsx
```typescript
import React, { useState, useEffect, useCallback, Suspense, lazy, useRef } from 'react';
import { ArrowUp, X, Share, Menu, Download, Info, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { supabase } from './supabase';
import { Dropzone, ThumbnailCropperModal } from './Components/UploadTools';
import { recordReferralClick, getActiveReferralAttribution } from './referralAttribution';

// --- IMPORT OUR COMPONENTS ---
import { FloatingPillNav } from './Components/FloatingPillNav';
import { PrizeNotificationDot } from './Components/PrizeNotificationDot';
import { HamburgerMenu } from './Components/HamburgerMenu';
import { ShareModal } from './Components/ShareModal';
import { PromoModal } from './Components/PromoModal';
import { SplashIntro } from './Components/SplashIntro';
import { GlobalHypeTracker } from './Components/GlobalHypeTracker';
import { HypeEconomyProvider } from './HypeEconomyContext';
import { useIntegrations } from './Components/useIntegrations';
import { GlobalPrivacyConsentBanner, hasAnalyticsAndMarketingConsent } from './complianceGuard';

// 1. Keep core UI and Modals loaded instantly
import LoginModal from './Auth/LoginModal.tsx';
import { GlobalFlexCard } from './Components/GlobalFlexCard';
import { ReferralTrialBanner } from './Components/ReferralTrialBanner';
import { CreatorOnboardingModal, hasAcceptedCreatorTerms } from './Components/CreatorOnboardingModal';

const resolveLazyModule = (mod: any, preferredName?: string) => {
  if (!mod) return { default: () => null };
  if (preferredName && typeof mod[preferredName] === 'function') return { default: mod[preferredName] };
  if (typeof mod.default === 'function') return { default: mod.default };
  if (typeof mod.Subscription === 'function') return { default: mod.Subscription };
  if (typeof mod.SubscriptionPage === 'function') return { default: mod.SubscriptionPage };
  const firstExport = Object.values(mod).find(v => typeof v === 'function');
  return { default: (firstExport as React.ComponentType<any>) || (() => null) };
};

// 2. Lazy Load the views safely
const HomePage = lazy<React.ComponentType<any>>(() => import('./MainViews/HomePage').then(mod => resolveLazyModule(mod, 'HomePage')));
const SeriesDetailPage = lazy<React.ComponentType<any>>(() => import('./MainViews/SeriesDetailPage').then(mod => resolveLazyModule(mod, 'SeriesDetailPage')));
const AdminDashboard = lazy<React.ComponentType<any>>(() => import('./AmCommandCenter/AdminDashboard').then(mod => resolveLazyModule(mod, 'AdminDashboard')));
const ShopifyAssetGen = lazy<React.ComponentType<any>>(() => import('./AmCommandCenter/ShopifyAssetGen').then(mod => resolveLazyModule(mod, 'ShopifyAssetGen')));
const UserProfile = lazy<React.ComponentType<any>>(() => import('./VirtualProfile/UserProfile').then(mod => resolveLazyModule(mod, 'UserProfile')));
const SubscriptionPage = lazy<React.ComponentType<any>>(() => import('./MainViews/Subscription.tsx').then(mod => resolveLazyModule(mod)));
const AMNewsPage = lazy<React.ComponentType<any>>(() => import('./MainViews/AMNewsPage').then(mod => resolveLazyModule(mod, 'AMNewsPage')));
const Shop = lazy<React.ComponentType<any>>(() => import('./MainViews/Shop').then(mod => resolveLazyModule(mod, 'Shop')));
const LegalPages = lazy<React.ComponentType<any>>(() => import('./MainViews/LegalPages').then(mod => resolveLazyModule(mod, 'LegalPages')));
const CharacterRoster = lazy<React.ComponentType<any>>(() => import('./MainViews/CharacterRoster').then(mod => resolveLazyModule(mod, 'CharacterRoster')));
const CreatorsPage = lazy<React.ComponentType<any>>(() => import('./MainViews/CreatorsPage').then(mod => resolveLazyModule(mod, 'CreatorsPage')));
const CreatorStudio = lazy<React.ComponentType<any>>(() => import('./MainViews/CreatorStudio').then(mod => resolveLazyModule(mod, 'CreatorStudio')));
const GlobalMangaListView = lazy<React.ComponentType<any>>(() =>
  import('./MainViews/GlobalMangaListView').then(mod => resolveLazyModule(mod, 'GlobalMangaListView'))
);

// 3. Lazy Load the views that use Default Exports
const SettingsPage = lazy<React.ComponentType<any>>(() => import('./MainViews/Settings.tsx').then(mod => resolveLazyModule(mod)));
const Favorites = lazy<React.ComponentType<any>>(() => import('./MainViews/MyFaves.tsx').then(mod => resolveLazyModule(mod)));
const Browse = lazy<React.ComponentType<any>>(() => import('./MainViews/Browse.tsx').then(mod => resolveLazyModule(mod)));
const Leaderboard = lazy<React.ComponentType<any>>(() => import('./MainViews/Leaderboard.tsx').then(mod => resolveLazyModule(mod)));

// Authorized Saturday AM Admin Emails
export const ADMIN_EMAILS = [
  'odunze.oguguo@yahoo.com',
  'saturday.editorial@gmail.com',
  'demetrene.billups@gmail.com',
  'publisher@saturday-am.com',
  'rayme3000@gmail.com'
];

export const checkIsAdminUser = (userOrProfile: any, sessionEmail?: string): boolean => {
  if (!userOrProfile && !sessionEmail) return false;
  if (userOrProfile?.is_admin === true) return true;
  const email = String(userOrProfile?.email || sessionEmail || '').trim().toLowerCase();
  return ADMIN_EMAILS.includes(email);
};

export const getOrCreateVisitorId = (): string => {
  try {
    let vid = localStorage.getItem('am_visitor_id');
    if (!vid) {
      vid =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `vis_${crypto.randomUUID()}`
          : `vis_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem('am_visitor_id', vid);
    }
    return vid;
  } catch {
    return `vis_anon_${Date.now()}`;
  }
};

const TZ_TO_COUNTRY_FALLBACK: Record<string, { country: string; continent: string }> = {
  'America/New_York': { country: 'US', continent: 'NA' },
  'America/Chicago': { country: 'US', continent: 'NA' },
  'America/Denver': { country: 'US', continent: 'NA' },
  'America/Los_Angeles': { country: 'US', continent: 'NA' },
  'America/Phoenix': { country: 'US', continent: 'NA' },
  'America/Anchorage': { country: 'US', continent: 'NA' },
  'Pacific/Honolulu': { country: 'US', continent: 'NA' },
  'America/Toronto': { country: 'CA', continent: 'NA' },
  'America/Vancouver': { country: 'CA', continent: 'NA' },
  'America/Mexico_City': { country: 'MX', continent: 'NA' },
  'America/Sao_Paulo': { country: 'BR', continent: 'SA' },
  'Europe/London': { country: 'GB', continent: 'EU' },
  'Europe/Paris': { country: 'FR', continent: 'EU' },
  'Europe/Berlin': { country: 'DE', continent: 'EU' },
  'Europe/Madrid': { country: 'ES', continent: 'EU' },
  'Europe/Rome': { country: 'IT', continent: 'EU' },
  'Europe/Amsterdam': { country: 'NL', continent: 'EU' },
  'Africa/Lagos': { country: 'NG', continent: 'AF' },
  'Africa/Accra': { country: 'GH', continent: 'AF' },
  'Africa/Johannesburg': { country: 'ZA', continent: 'AF' },
  'Africa/Nairobi': { country: 'KE', continent: 'AF' },
  'Africa/Cairo': { country: 'EG', continent: 'AF' },
  'Asia/Tokyo': { country: 'JP', continent: 'AS' },
  'Asia/Seoul': { country: 'KR', continent: 'AS' },
  'Asia/Manila': { country: 'PH', continent: 'AS' },
  'Asia/Singapore': { country: 'SG', continent: 'AS' },
  'Asia/Kolkata': { country: 'IN', continent: 'AS' },
  'Australia/Sydney': { country: 'AU', continent: 'OC' },
  'Pacific/Auckland': { country: 'NZ', continent: 'OC' }
};

export interface VisitorGeoInfo {
  country: string;
  continent: string;
  region: string;
  timezone: string;
}

let cachedGeoPromise: Promise<VisitorGeoInfo> | null = null;

export const resolveVisitorGeo = (): Promise<VisitorGeoInfo> => {
  if (cachedGeoPromise) return cachedGeoPromise;

  cachedGeoPromise = (async () => {
    const browserTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch {
        return '';
      }
    })();

    try {
      const saved = sessionStorage.getItem('am_visitor_geo_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.country) return parsed;
      }
    } catch {
      // ignore storage read errors
    }

    try {
      if (
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        const res = await fetch('/api/geo', { method: 'GET', credentials: 'same-origin' });
        if (res.ok) {
          const data = await res.json();
          if (data?.country) {
            const resolved: VisitorGeoInfo = {
              country: String(data.country).toUpperCase(),
              continent: String(data.continent || '').toUpperCase(),
              region: String(data.region || ''),
              timezone: String(data.timezone || browserTz)
            };
            try {
              sessionStorage.setItem('am_visitor_geo_v1', JSON.stringify(resolved));
            } catch {
              // ignore
            }
            return resolved;
          }
        }
      }
    } catch {
      // fall through to timezone inference
    }

    const tzGuess = TZ_TO_COUNTRY_FALLBACK[browserTz] || {
      country: browserTz.startsWith('Europe/')
        ? 'EU'
        : browserTz.startsWith('Africa/')
        ? 'NG'
        : browserTz.startsWith('Asia/')
        ? 'AS'
        : browserTz.startsWith('Australia/')
        ? 'AU'
        : browserTz.startsWith('America/')
        ? 'US'
        : '',
      continent: browserTz.startsWith('Europe/')
        ? 'EU'
        : browserTz.startsWith('Africa/')
        ? 'AF'
        : browserTz.startsWith('Asia/')
        ? 'AS'
        : browserTz.startsWith('Australia/') || browserTz.startsWith('Pacific/')
        ? 'OC'
        : browserTz.startsWith('America/')
        ? 'NA'
        : ''
    };

    const fallback: VisitorGeoInfo = {
      country: tzGuess.country,
      continent: tzGuess.continent,
      region: '',
      timezone: browserTz
    };
    try {
      if (fallback.country) {
        sessionStorage.setItem('am_visitor_geo_v1', JSON.stringify(fallback));
      }
    } catch {
      // ignore
    }
    return fallback;
  })();

  return cachedGeoPromise;
};

const CLEAN_VIEW_ROUTES = [
  'discover',
  'browse',
  'creators',
  'characters',
  'leaderboard',
  'news',
  'shop',
  'sub',
  'legal',
  'ad-studio',
  'admin',
  'creator-studio'
];

// Preserves active referral, public profile, discover subpaths, item, search, chapter, or Stripe return params during history sync
const buildCrawlableUrl = (
  view: string,
  seriesObj: any,
  publicProfileTarget?: { username?: string | null; userId?: string | null } | null
): string => {
  let basePath = '/';
  if (view === 'series' && seriesObj?.slug) {
    basePath = `/series/${encodeURIComponent(seriesObj.slug)}`;
  } else if (view === 'discover' && window.location.pathname.startsWith('/discover')) {
    basePath = window.location.pathname;
  } else if (view === 'profile' && publicProfileTarget?.username) {
    basePath = `/u/${encodeURIComponent(publicProfileTarget.username)}`;
  } else if (CLEAN_VIEW_ROUTES.includes(view)) {
    basePath = `/${encodeURIComponent(view)}`;
  }

  try {
    const currentParams = new URLSearchParams(window.location.search);
    const preserved = new URLSearchParams();
    const preservedKeys = [
      'ref',
      'referral',
      'vip',
      'invited_by',
      'donation_status',
      'amount',
      'stripe_connected',
      'acct',
      'stripe_connect_error',
      'store_product_success',
      'bundle_status',
      'bundle_id',
      'status',
      'sub_status'
    ];

    preservedKeys.forEach(k => {
      const val = currentParams.get(k);
      if (val) preserved.set(k, val);
    });

    if (
      view === 'profile' &&
      !publicProfileTarget?.username &&
      publicProfileTarget?.userId
    ) {
      preserved.set('uid', String(publicProfileTarget.userId));
    }
    if (view === 'creators' && currentParams.get('creator')) {
      preserved.set('creator', currentParams.get('creator')!);
    }
    if (view === 'shop' && currentParams.get('item')) {
      preserved.set('item', currentParams.get('item')!);
    }
    if (view === 'browse' && currentParams.get('q')) {
      preserved.set('q', currentParams.get('q')!);
    }
    if (view === 'series' && currentParams.get('chapter')) {
      preserved.set('chapter', currentParams.get('chapter')!);
    }

    const qs = preserved.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  } catch {
    return basePath;
  }
};

class AppErrorBoundary extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) {
    try {
      sessionStorage.setItem('currentView', 'home');
      sessionStorage.removeItem('selectedSeries');
      sessionStorage.removeItem('viewedPublicProfile');
    } catch {
      // Ignore storage errors
    }
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 text-center z-[9999] relative">
          <h2 className="text-[#fe9a00] font-black text-3xl italic uppercase tracking-tighter mb-4">
            System Glitch
          </h2>
          <p className="text-zinc-400 font-bold mb-8 max-w-md">
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            onClick={() => {
              try {
                sessionStorage.clear();
              } catch {
                // Ignore
              }
              window.location.replace('/');
            }}
            className="bg-[#fe9a00] text-black px-8 py-3 rounded-full font-black uppercase tracking-widest hover:bg-white transition-colors cursor-pointer"
          >
            Return to Home Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ScrollToTopButton = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!isVisible) return null;

  return (
    <button
      onClick={scrollToTop}
      className="fixed right-6 z-50 p-3 bg-[#fe9a00] text-black rounded-full shadow-[0_0_15px_rgba(254,154,0,0.4)] hover:bg-white hover:scale-110 transition-all duration-300 group pb-[max(0.75rem,env(safe-area-inset-bottom))] bottom-[calc(6rem+env(safe-area-inset-bottom))] cursor-pointer"
      aria-label="Back to top"
    >
      <ArrowUp className="w-6 h-6 group-hover:-translate-y-1 transition-transform" />
    </button>
  );
};

export default function App() {
  useIntegrations();

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const checkForUpdates = async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          await reg.update();
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      } catch {
        // Ignore SW update check errors
      }
    };

    checkForUpdates();

    let refreshing = false;
    const handleControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    const handleFocus = () => {
      if (document.visibilityState === 'visible') checkForUpdates();
    };
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, []);

  const [currentView, setCurrentView] = useState(() => {
    const pathname = window.location.pathname;
    if (/^\/u\/[^/?#]+/i.test(pathname)) return 'profile';
    if (/^\/discover(?:\/|$)/i.test(pathname)) return 'discover';
    if (/^\/series\/[^/?#]+/i.test(pathname)) return 'series';
    const cleanViewMatch = pathname.match(/^\/([a-z0-9-]+)\/?$/i);
    if (cleanViewMatch) {
      const matchedClean = cleanViewMatch[1].toLowerCase();
      if (matchedClean === 'bingobook' || matchedClean === 'hype-haven') {
        try {
          sessionStorage.setItem('am_scroll_to_hype_haven', '1');
          if (matchedClean === 'bingobook') sessionStorage.setItem('am_open_haven_tab', 'autographs');
        } catch {}
        return 'profile';
      }
      if (CLEAN_VIEW_ROUTES.includes(matchedClean)) {
        return matchedClean;
      }
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('user') || params.get('uid')) return 'profile';
    if (params.get('series') || params.get('slug')) return 'series';
    if (params.get('creator') && !params.has('donation_status')) return 'creators';
    const urlView = params.get('view');
    if (urlView) {
      const lower = urlView.toLowerCase();
      if (lower === 'bingobook' || lower === 'hype-haven') {
        try {
          sessionStorage.setItem('am_scroll_to_hype_haven', '1');
          if (lower === 'bingobook') sessionStorage.setItem('am_open_haven_tab', 'autographs');
        } catch {}
        return 'profile';
      }
      return lower;
    }
    const saved = sessionStorage.getItem('currentView');
    if (saved === 'bingobook' || saved === 'hype-haven') return 'profile';
    if (saved === 'sub' && !urlView) return 'home';
    return saved || 'home';
  });

  const [selectedSeries, setSelectedSeries] = useState(() => {
    const saved = sessionStorage.getItem('selectedSeries');
    return saved ? JSON.parse(saved) : null;
  });

  const [viewedPublicProfile, setViewedPublicProfile] = useState<{
    username?: string | null;
    userId?: string | null;
  } | null>(() => {
    const pathMatch = window.location.pathname.match(/^\/u\/([^/?#]+)/i);
    if (pathMatch) {
      return { username: decodeURIComponent(pathMatch[1]).trim(), userId: null };
    }
    const params = new URLSearchParams(window.location.search);
    const uParam = params.get('user');
    const idParam = params.get('uid');
    if (uParam || idParam) {
      return { username: uParam ? uParam.trim() : null, userId: idParam ? idParam.trim() : null };
    }
    try {
      const saved = sessionStorage.getItem('viewedPublicProfile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [showIntro, setShowIntro] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    if (
      params.has('series') ||
      params.has('slug') ||
      params.has('creator') ||
      params.has('user') ||
      params.has('uid') ||
      params.has('view') ||
      (pathname !== '/' && pathname !== '/index.html') ||
      /bot|googlebot|bingbot|crawler|spider|robot|crawling|discordbot|twitterbot|facebookexternalhit|bluesky/i.test(
        navigator.userAgent
      )
    ) {
      return false;
    }
    return !localStorage.getItem('am_has_seen_intro');
  });

  const [showLogin, setShowLogin] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFlexCardOpen, setIsFlexCardOpen] = useState(false);
  const [upsellConfig, setUpsellConfig] = useState<{ title: string; message: string; target?: 'signup' | 'sub'; buttonText?: string } | null>(null);
  const [showGlobalShareModal, setShowGlobalShareModal] = useState(false);

  const [pendingCreatorInvite, setPendingCreatorInvite] = useState<string | null>(() => {
    return localStorage.getItem('am_pending_creator_invite') || null;
  });

  const [stripeConnectNotice, setStripeConnectNotice] = useState<{
    status: 'success' | 'error';
    accountId?: string;
    message?: string;
  } | null>(null);

  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userTier, setUserTier] = useState<'visitor' | 'free' | 'premium'>('visitor');
  const [authResolved, setAuthResolved] = useState(false);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(() => (window as any).deferredPrompt || null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    return (
      localStorage.getItem('am_pwa_installed') === 'true' ||
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && Boolean((navigator as any).standalone)) ||
      document.referrer.includes('android-app://')
    );
  });
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [isIOSDevice, setIsIOSDevice] = useState(false);
  const [desktopShowHelp, setDesktopShowHelp] = useState(false);

  const isPopState = useRef(false);
  const isFetchingProfile = useRef(false);
  const presenceChannelRef = useRef<any>(null);

  const isUserAdmin = checkIsAdminUser(currentUser);

  // --- DYNAMIC SEO ENGINE (SYNCED WITH CLEAN EDGE CANONICAL PATHS) ---
  useEffect(() => {
    // GlobalMangaListView manages its own /discover, /discover/country/<country>, and /discover/<slug> head tags & JSON-LD
    if (currentView === 'discover') {
      return;
    }

    const setMetaContent = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    const setCanonicalHref = (href: string) => {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = href;
    };

    const setDynamicJsonLd = (schemaObj: Record<string, any> | null) => {
      let scriptEl = document.getElementById('dynamic-seo-jsonld') as HTMLScriptElement | null;
      if (!schemaObj) {
        if (scriptEl) scriptEl.remove();
        return;
      }
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = 'dynamic-seo-jsonld';
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(schemaObj);
    };

    if (currentView === 'profile' && (viewedPublicProfile?.username || viewedPublicProfile?.userId)) {
      const handleLabel = viewedPublicProfile.username || 'Super Fan';
      const canonicalUrl = viewedPublicProfile.username
        ? `https://www.mangahype.com/u/${encodeURIComponent(viewedPublicProfile.username)}`
        : `https://www.mangahype.com/?uid=${encodeURIComponent(String(viewedPublicProfile.userId))}`;
      const profTitle = `${handleLabel}'s Hype Haven & Profile | Saturday AM Manga Hype`;
      const profDesc = `Check out ${handleLabel}'s Hype Haven binder, 3D Trading Cards, Creator Autographs, Card Skins, and Top 5 Manga Series on Saturday AM!`;
      document.title = profTitle;
      setMetaContent('meta[name="description"]', profDesc);
      setMetaContent('meta[property="og:title"]', profTitle);
      setMetaContent('meta[property="og:description"]', profDesc);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', profTitle);
      setMetaContent('meta[name="twitter:description"]', profDesc);
      setCanonicalHref(canonicalUrl);
      setDynamicJsonLd(null);
      return;
    }

    if (currentView === 'series' && selectedSeries?.slug) {
      const sTitle = selectedSeries.title || selectedSeries.slug;
      const sCreator = selectedSeries.creator_name || 'Saturday AM';
      const sGenre = selectedSeries.genre || 'Shonen Manga';
      const sSynopsis =
        selectedSeries.synopsis ||
        selectedSeries.description ||
        `Read ${sTitle} by ${sCreator} online on Saturday AM Manga Hype. Discover original diverse ${sGenre} manga chapters, characters, and creator updates.`;
      const sImage =
        selectedSeries.cover_url ||
        selectedSeries.character_url ||
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';
      const canonicalUrl = `https://www.mangahype.com/series/${encodeURIComponent(selectedSeries.slug)}`;

      const fullTitle = `${sTitle} Manga by ${sCreator} | Read Online on Saturday AM`;
      document.title = fullTitle;
      setMetaContent('meta[name="description"]', sSynopsis.slice(0, 160));
      setMetaContent('meta[property="og:title"]', fullTitle);
      setMetaContent('meta[property="og:description"]', sSynopsis.slice(0, 200));
      setMetaContent('meta[property="og:image"]', sImage);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', fullTitle);
      setMetaContent('meta[name="twitter:description"]', sSynopsis.slice(0, 200));
      setMetaContent('meta[name="twitter:image"]', sImage);
      setCanonicalHref(canonicalUrl);

      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@type': 'ComicSeries',
        name: sTitle,
        url: canonicalUrl,
        image: sImage,
        genre: sGenre,
        description: sSynopsis,
        publisher: {
          '@type': 'Organization',
          name: 'Saturday AM'
        },
        author: {
          '@type': 'Person',
          name: sCreator
        }
      });
      return;
    }

    const viewMetaMap: Record<string, { title: string; desc: string; path: string }> = {
      creators: {
        title: 'Manga Creators Roster | Saturday AM Manga Hype',
        desc: 'Meet the global manga creators behind Apple Black, Clock Striker, Bully Eater, Hammer, Orisha, Oblivion Rouge, and more on Saturday AM.',
        path: '/creators'
      },
      browse: {
        title: 'Browse Diverse Manga Series & One-Shots | Saturday AM',
        desc: 'Browse the complete Saturday AM manga vault. Read shonen action, fantasy, sci-fi, and exclusive One-Shot Wednesdays online.',
        path: '/browse'
      },
      characters: {
        title: 'Manga Character Roster & Combat Files | Saturday AM',
        desc: 'Explore official character bios, stats, and combat files from Saturday AM flagship manga series.',
        path: '/characters'
      },
      leaderboard: {
        title: 'Global Manga Hype Leaderboards | Saturday AM',
        desc: 'See the top-ranked manga series, chapters, characters, creators, and Super Fans on the Saturday AM Hype Leaderboards.',
        path: '/leaderboard'
      },
      news: {
        title: 'Saturday AM News & Manga Announcements | Manga Hype',
        desc: 'Stay updated with the latest Saturday AM manga releases, creator interviews, convention appearances, and anime/game news.',
        path: '/news'
      },
      shop: {
        title: 'AM Shop - Official Manga Volumes & Merch | Saturday AM',
        desc: 'Shop official Saturday AM graphic novels, manga volumes, apparel, and collectibles while earning bonus Hypes.',
        path: '/shop'
      },
      sub: {
        title: 'Saturday AM+ PLUS Membership - Read Manga Without Limits',
        desc: 'Upgrade to Saturday AM+ PLUS for $1.99/mo or $20/yr to unlock the entire manga vault, 12-hour early access, and Super Hypes.',
        path: '/sub'
      }
    };

    const matchedView = viewMetaMap[currentView];
    if (matchedView) {
      const canonicalUrl = `https://www.mangahype.com${matchedView.path}`;
      document.title = matchedView.title;
      setMetaContent('meta[name="description"]', matchedView.desc);
      setMetaContent('meta[property="og:title"]', matchedView.title);
      setMetaContent('meta[property="og:description"]', matchedView.desc);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', matchedView.title);
      setMetaContent('meta[name="twitter:description"]', matchedView.desc);
      setCanonicalHref(canonicalUrl);
      setDynamicJsonLd(null);
    } else {
      const defaultTitle = 'Saturday AM App - Read Diverse Manga Online';
      const defaultDesc =
        'Read original diverse manga online with Saturday AM. Explore Apple Black, Clock Striker, Bully Eater, Hammer, Underground, Gun+Bone, Orisha, Oblivion Rouge, and more by global creators.';
      document.title = defaultTitle;
      setMetaContent('meta[name="description"]', defaultDesc);
      setMetaContent('meta[property="og:title"]', 'Saturday AM - Manga Hype');
      setMetaContent('meta[property="og:description"]', defaultDesc);
      setMetaContent('meta[property="og:url"]', 'https://www.mangahype.com/');
      setMetaContent('meta[name="twitter:title"]', 'Saturday AM - Manga Hype');
      setMetaContent('meta[name="twitter:description"]', defaultDesc);
      setCanonicalHref('https://www.mangahype.com/');
      setDynamicJsonLd(null);
    }
  }, [currentView, selectedSeries, viewedPublicProfile]);

  // --- 1. SINGLE UNIFIED REALTIME ONLINE PRESENCE CHANNEL (WITH LIVE COUNTRY GEO) ---
  useEffect(() => {
    const visitorId = getOrCreateVisitorId();
    const channel = supabase.channel('am_live_presence_v2', {
      config: { presence: { key: visitorId } }
    });

    presenceChannelRef.current = channel;

    const broadcastPresenceToWindow = () => {
      try {
        const state = channel.presenceState();
        const list: any[] = [];
        Object.values(state).forEach((entries: any) => {
          if (Array.isArray(entries) && entries.length > 0) {
            list.push(entries[0]);
          }
        });
        (window as any).__amLiveOnlineUsers = list;
        window.dispatchEvent(new CustomEvent('amPresenceUpdated', { detail: list }));
      } catch {
        // Ignore presence sync errors
      }
    };

    channel
      .on('presence', { event: 'sync' }, broadcastPresenceToWindow)
      .on('presence', { event: 'join' }, broadcastPresenceToWindow)
      .on('presence', { event: 'leave' }, broadcastPresenceToWindow)
      .subscribe(async (status: string) => {
        if (status === 'SUBSCRIBED') {
          const geo = await resolveVisitorGeo();
          await channel.track({
            visitor_id: visitorId,
            user_id: currentUser?.id || null,
            username: currentUser?.username || 'Visitor',
            tier: currentUser?.is_premium ? 'premium' : currentUser?.id ? 'free' : 'visitor',
            is_admin: Boolean(currentUser?.is_admin),
            role: currentUser?.role || 'visitor',
            view: currentView,
            country: geo.country || '',
            continent: geo.continent || '',
            online_at: new Date().toISOString()
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
      presenceChannelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!presenceChannelRef.current) return;
    const visitorId = getOrCreateVisitorId();
    resolveVisitorGeo().then(geo => {
      presenceChannelRef.current
        ?.track({
          visitor_id: visitorId,
          user_id: currentUser?.id || null,
          username: currentUser?.username || 'Visitor',
          tier: currentUser?.is_premium ? 'premium' : currentUser?.id ? 'free' : 'visitor',
          is_admin: Boolean(currentUser?.is_admin),
          role: currentUser?.role || 'visitor',
          view: currentView,
          country: geo.country || '',
          continent: geo.continent || '',
          online_at: new Date().toISOString()
        })
        .catch(() => {});
    });
  }, [currentView, currentUser]);

  // --- 2. LIGHTWEIGHT DAILY UNIQUE VISITOR PING (HUMAN-ONLY + CLOUDFLARE GEO) ---
  useEffect(() => {
    if (!authResolved) return;
    try {
      const ua = navigator.userAgent || '';
      const isAutomatedCrawler =
        Boolean(navigator.webdriver) ||
        /bot|googlebot|bingbot|yandex|duckduckbot|baiduspider|slurp|crawler|spider|robot|crawling|headlesschrome|lighthouse|pagespeed|gtmetrix|discordbot|twitterbot|facebookexternalhit|bluesky|whatsapp|telegrambot|applebot|semrush|ahrefs|mj12bot|bytespider|gptbot|claudebot|perplexitybot/i.test(
          ua
        );

      const host = window.location.hostname;
      if (isAutomatedCrawler || host === 'localhost' || host === '127.0.0.1') {
        return;
      }
      if (!hasAnalyticsAndMarketingConsent(Boolean(currentUser?.id))) {
        return;
      }

      const todayKey = new Date().toISOString().split('T')[0];
      const lastPingDate = localStorage.getItem('am_last_visit_ping_date');
      const visitorId = getOrCreateVisitorId();

      if (lastPingDate !== todayKey) {
        localStorage.setItem('am_last_visit_ping_date', todayKey);
        resolveVisitorGeo().then(geo => {
          supabase
            .from('telemetry_events')
            .insert([
              {
                user_id: currentUser?.id || null,
                session_id: visitorId,
                event_type: 'app_visit',
                metadata: {
                  visitor_id: visitorId,
                  tier: userTier,
                  landing_view: currentView,
                  landing_path: window.location.pathname,
                  country: geo.country || null,
                  continent: geo.continent || null,
                  region: geo.region || null,
                  timezone: geo.timezone || null
                }
              }
            ])
            .then(() => {});
        });
      }
    } catch {
      // Non-blocking visitor ping
    }
  }, [authResolved, currentUser?.id, userTier, currentView]);

  const handleTriggerUpsell = useCallback((config: any) => {
    if (userTier === 'premium' || currentUser?.is_premium) {
      setUpsellConfig(null);
      return;
    }
    setUpsellConfig(config);
  }, [userTier, currentUser?.is_premium]);

  useEffect(() => {
    if (userTier === 'premium' || currentUser?.is_premium) {
      setUpsellConfig(null);
    }
  }, [userTier, currentUser?.is_premium]);

  // --- AUTO-CAPTURE DEEP LINKS (CLEAN PATHS + PUBLIC PROFILES + DISCOVER + LEGACY QUERY PARAMS + 365-DAY REFERRALS) ---
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    const creatorInviteParam = params.get('creator_invite');
    const magicPromo = params.get('promo') || params.get('code');
    const stripeConnected = params.get('stripe_connected');
    const stripeConnectError = params.get('stripe_connect_error');

    const refParam = params.get('ref') || params.get('referral') || params.get('vip');
    if (refParam && refParam.trim().toUpperCase().startsWith('VIP-')) {
      const freshRefCode = recordReferralClick(refParam);
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user && freshRefCode) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('is_premium, referral_commission_paid_at')
            .eq('id', session.user.id)
            .maybeSingle();
          if (prof && !prof.is_premium && !prof.referral_commission_paid_at) {
            await supabase
              .from('profiles')
              .update({
                referred_by_code: freshRefCode,
                referred_at: new Date().toISOString()
              })
              .eq('id', session.user.id);
          }
        }
      });
    }

    const pathDiscoverMatch = /^\/discover(?:\/|$)/i.test(pathname);
    if (pathDiscoverMatch) {
      setViewedPublicProfile(null);
      setCurrentView('discover');
    }

    const pathPublicUserMatch = pathname.match(/^\/u\/([^/?#]+)/i);
    if (pathPublicUserMatch) {
      const handle = decodeURIComponent(pathPublicUserMatch[1]).trim();
      if (handle) {
        setViewedPublicProfile({ username: handle, userId: null });
        setCurrentView('profile');
      }
    } else if (params.get('user') || params.get('uid')) {
      setViewedPublicProfile({
        username: params.get('user')?.trim() || null,
        userId: params.get('uid')?.trim() || null
      });
      setCurrentView('profile');
    }

    const pathSeriesMatch = pathname.match(/^\/series\/([^/?#]+)/i);
    const pathViewMatch = pathname.match(/^\/([a-z0-9-]+)\/?$/i);

    const seriesSlugParam =
      params.get('series') ||
      params.get('slug') ||
      (pathSeriesMatch ? decodeURIComponent(pathSeriesMatch[1]) : null);
    const chapterParam = params.get('chapter');

    if (seriesSlugParam && seriesSlugParam !== 'app') {
      const cleanSlug = seriesSlugParam.trim().toLowerCase();
      supabase
        .from('series')
        .select('*')
        .ilike('slug', cleanSlug)
        .maybeSingle()
        .then(({ data: foundSeries }) => {
          if (foundSeries) {
            const payload = chapterParam
              ? { ...foundSeries, autoOpenChapterId: chapterParam }
              : foundSeries;
            setViewedPublicProfile(null);
            setSelectedSeries(payload);
            setCurrentView('series');
          }
        });
    }

    const creatorParam = params.get('creator');
    if (creatorParam && !params.has('donation_status')) {
      sessionStorage.setItem('am_target_creator', creatorParam.trim());
      setViewedPublicProfile(null);
      setCurrentView('creators');
    }

    const rawViewParam =
      params.get('view') ||
      (pathViewMatch ? pathViewMatch[1] : null);

    if (
      rawViewParam &&
      !seriesSlugParam &&
      !pathDiscoverMatch &&
      !pathPublicUserMatch &&
      !params.get('user') &&
      !params.get('uid')
    ) {
      const lowerV = rawViewParam.toLowerCase();
      if (lowerV === 'bingobook' || lowerV === 'hype-haven') {
        sessionStorage.setItem('am_scroll_to_hype_haven', '1');
        if (lowerV === 'bingobook') sessionStorage.setItem('am_open_haven_tab', 'autographs');
        setViewedPublicProfile(null);
        setCurrentView('profile');
      } else if (['home', 'profile', ...CLEAN_VIEW_ROUTES].includes(lowerV)) {
        if (lowerV === 'profile') setViewedPublicProfile(null);
        setCurrentView(lowerV);
      }
    }

    if (creatorInviteParam) {
      const cleanInvite = creatorInviteParam.trim().toUpperCase();
      localStorage.setItem('am_pending_creator_invite', cleanInvite);
      setPendingCreatorInvite(cleanInvite);
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (stripeConnected === 'success') {
      const acctId = params.get('acct') || '';
      setStripeConnectNotice({
        status: 'success',
        accountId: acctId
      });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (stripeConnectError) {
      setStripeConnectNotice({
        status: 'error',
        message: stripeConnectError
      });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (magicPromo) {
      const cleanCode = magicPromo.trim().toUpperCase();
      if (cleanCode.startsWith('SAM-CR-')) {
        localStorage.setItem('am_pending_creator_invite', cleanCode);
        setPendingCreatorInvite(cleanCode);
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
      localStorage.setItem('auto_fill_premium_code', cleanCode);
      window.history.replaceState({}, '', window.location.pathname);

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setCurrentView('sub');
        } else {
          setShowLogin(true);
        }
      });
    } else if (params.has('v')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    window.history.replaceState(
      { view: currentView, series: selectedSeries, publicProfile: viewedPublicProfile },
      '',
      buildCrawlableUrl(currentView, selectedSeries, viewedPublicProfile)
    );

    const handlePopState = (e: PopStateEvent) => {
      isPopState.current = true;

      if (e.state && e.state.view) {
        setSelectedSeries(e.state.series || null);
        setViewedPublicProfile(e.state.publicProfile || null);
        setCurrentView(e.state.view);
        return;
      }

      const pName = window.location.pathname;
      if (/^\/discover(?:\/|$)/i.test(pName)) {
        setViewedPublicProfile(null);
        setCurrentView('discover');
        return;
      }

      const uMatch = pName.match(/^\/u\/([^/?#]+)/i);
      if (uMatch) {
        setViewedPublicProfile({ username: decodeURIComponent(uMatch[1]).trim(), userId: null });
        setCurrentView('profile');
        return;
      }

      const pMatch = pName.match(/^\/([a-z0-9-]+)\/?$/i);
      if (pMatch && CLEAN_VIEW_ROUTES.includes(pMatch[1].toLowerCase())) {
        setViewedPublicProfile(null);
        setCurrentView(pMatch[1].toLowerCase());
      } else {
        const qParams = new URLSearchParams(window.location.search);
        if (qParams.get('user') || qParams.get('uid')) {
          setViewedPublicProfile({
            username: qParams.get('user'),
            userId: qParams.get('uid')
          });
          setCurrentView('profile');
          return;
        }
        setViewedPublicProfile(null);
        const qView = qParams.get('view');
        setCurrentView(qView ? qView.toLowerCase() : 'home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isPopState.current) {
      isPopState.current = false;
    } else {
      const nextUrl = buildCrawlableUrl(currentView, selectedSeries, viewedPublicProfile);
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.pushState(
          { view: currentView, series: selectedSeries, publicProfile: viewedPublicProfile },
          '',
          nextUrl
        );
      }
    }
  }, [currentView, selectedSeries, viewedPublicProfile]);

  useEffect(() => {
    sessionStorage.setItem('currentView', currentView);
    if (selectedSeries) {
      sessionStorage.setItem('selectedSeries', JSON.stringify(selectedSeries));
    } else {
      sessionStorage.removeItem('selectedSeries');
    }
    if (currentView === 'profile' && viewedPublicProfile) {
      sessionStorage.setItem('viewedPublicProfile', JSON.stringify(viewedPublicProfile));
    } else {
      sessionStorage.removeItem('viewedPublicProfile');
    }
  }, [currentView, selectedSeries, viewedPublicProfile]);

  // --- AUTOMATIC PAGE VISIT UPSELL TRACKER ---
  useEffect(() => {
    if (!authResolved) return;

    if (userTier === 'premium' || currentUser?.is_premium) {
      setUpsellConfig(null);
      return;
    }

    if (
      ['sub', 'admin', 'ad-studio', 'settings', 'legal', 'creator-studio'].includes(currentView) ||
      showLogin ||
      Boolean(pendingCreatorInvite)
    ) {
      return;
    }

    const rawVisits = sessionStorage.getItem('am_nav_counter') || '0';
    const nextVisits = parseInt(rawVisits, 10) + 1;
    sessionStorage.setItem('am_nav_counter', nextVisits.toString());

    if (userTier === 'visitor' && nextVisits % 3 === 0) {
      setUpsellConfig({
        title: '',
        message: '',
        target: 'signup'
      });
      return;
    }

    if (userTier === 'free' && nextVisits % 7 === 0) {
      setUpsellConfig({
        title: '',
        message: '',
        target: 'sub'
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, selectedSeries?.slug, authResolved]);

  const handleIntroComplete = () => {
    localStorage.setItem('am_has_seen_intro', 'true');
    setShowIntro(false);
  };

  useEffect(() => {
    const fetchUserProfile = async (sessionUser: any) => {
      if (!sessionUser?.id || isFetchingProfile.current) return;
      isFetchingProfile.current = true;

      try {
        const fallbackName = sessionUser.user_metadata?.username || 'Reader';
        const fallbackPremium = Boolean(sessionUser.user_metadata?.is_premium);
        const fallbackAdmin = checkIsAdminUser(null, sessionUser.email);

        setCurrentUser((prev: any) => prev || {
          id: sessionUser.id,
          email: sessionUser.email,
          username: fallbackName,
          avatar_url: '',
          frame_id: 'none',
          total_hypes: 0,
          super_hypes_left: fallbackPremium ? 3 : 1,
          is_premium: fallbackPremium,
          is_admin: fallbackAdmin
        });

        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .maybeSingle();

        let resolvedUserObj: any = null;

        if (data) {
          const verifiedAdmin = checkIsAdminUser(data, sessionUser.email);
          resolvedUserObj = {
            ...data,
            email: data.email || sessionUser.email,
            is_admin: verifiedAdmin
          };
          setCurrentUser(resolvedUserObj);

          if (!resolvedUserObj.is_premium && !resolvedUserObj.referral_commission_paid_at) {
            const activeRef = getActiveReferralAttribution(resolvedUserObj);
            if (activeRef && activeRef.code !== resolvedUserObj.referred_by_code) {
              supabase
                .from('profiles')
                .update({
                  referred_by_code: activeRef.code,
                  referred_at: activeRef.clickedAt || new Date().toISOString(),
                  ...(resolvedUserObj.signup_referred_by ? {} : { signup_referred_by: activeRef.code })
                })
                .eq('id', sessionUser.id)
                .then(() => {});
            }
          }

          const isPro = Boolean(data.is_premium);
          setUserTier(isPro ? 'premium' : 'free');
          if (isPro) setUpsellConfig(null);
        } else {
          setUserTier(fallbackPremium ? 'premium' : 'free');
          if (fallbackPremium) setUpsellConfig(null);
          const pendingRef = getActiveReferralAttribution();
          await supabase.from('profiles').upsert([
            {
              id: sessionUser.id,
              email: sessionUser.email,
              username: fallbackName,
              is_premium: fallbackPremium,
              is_admin: fallbackAdmin,
              super_hypes_left: fallbackPremium ? 3 : 1,
              ...(pendingRef
                ? {
                    signup_referred_by: pendingRef.code,
                    referred_by_code: pendingRef.code,
                    referred_at: pendingRef.clickedAt
                  }
                : {})
            }
          ], { onConflict: 'id' });
          resolvedUserObj = {
            id: sessionUser.id,
            email: sessionUser.email,
            username: fallbackName,
            avatar_url: '',
            frame_id: 'none',
            total_hypes: 0,
            super_hypes_left: fallbackPremium ? 3 : 1,
            is_premium: fallbackPremium,
            is_admin: fallbackAdmin
          };
          setCurrentUser(resolvedUserObj);
        }

        const metaInvite = String(sessionUser.user_metadata?.pending_creator_invite || '').trim().toUpperCase();
        const alreadyAccepted =
          Boolean(resolvedUserObj?.creator_terms_accepted_at) ||
          Boolean(sessionUser.user_metadata?.creator_terms_accepted_at) ||
          Boolean(localStorage.getItem(`am_creator_tos_accepted_${sessionUser.id}`));

        if (metaInvite && !alreadyAccepted) {
          localStorage.setItem('am_pending_creator_invite', metaInvite);
          setPendingCreatorInvite(metaInvite);
        }

        const visitorId = getOrCreateVisitorId();
        const convKey = `am_conv_logged_${sessionUser.id}`;
        if (!localStorage.getItem(convKey)) {
          localStorage.setItem(convKey, 'true');
          resolveVisitorGeo().then(geo => {
            supabase
              .from('telemetry_events')
              .insert([
                {
                  user_id: sessionUser.id,
                  session_id: visitorId,
                  event_type: 'visitor_converted_signup',
                  metadata: {
                    visitor_id: visitorId,
                    email: sessionUser.email,
                    country: geo.country || null,
                    continent: geo.continent || null,
                    timezone: geo.timezone || null
                  }
                }
              ])
              .then(() => {});
          });
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
      } finally {
        isFetchingProfile.current = false;
        setAuthResolved(true);
      }
    };

    const checkSessionAndFetch = () => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          fetchUserProfile(session.user);
        } else {
          setCurrentUser(null);
          setUserTier('visitor');
          setAuthResolved(true);
        }
      });
    };

    checkSessionAndFetch();

    const handleProfileUpdate = (e: any) => {
      if (e.detail) {
        setCurrentUser((prev: any) => ({
          ...prev,
          frame_id: e.detail.avatar_frame_id,
          avatar_frame_id: e.detail.avatar_frame_id,
          avatar_url: e.detail.avatar_url
        }));
      } else {
        setTimeout(() => {
          checkSessionAndFetch();
        }, 50);
      }
    };

    const handleInstantLogout = () => {
      setCurrentUser(null);
      setUserTier('visitor');
      setAuthResolved(true);
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);
    window.addEventListener('instantLogout', handleInstantLogout);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setShowPasswordReset(true);
      }
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setUserTier('visitor');
        setAuthResolved(true);
      } else if (session?.user) {
        const user = session.user;
        setShowLogin(false);
        setTimeout(() => {
          fetchUserProfile(user);
        }, 0);
      } else if (event === 'INITIAL_SESSION' && !session) {
        setCurrentUser(null);
        setUserTier('visitor');
        setAuthResolved(true);
      }
    });

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('profileUpdated', handleProfileUpdate);
      window.removeEventListener('instantLogout', handleInstantLogout);
    };
  }, []);

  // --- NATIVE 1-CLICK PWA INSTALL CONTROLLER ---
  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && Boolean((navigator as any).standalone)) ||
      document.referrer.includes('android-app://');

    if (isStandalone) {
      localStorage.setItem('am_pwa_installed', 'true');
      setIsAppInstalled(true);
      setShowInstallPrompt(false);
      setShowIosPrompt(false);
      return;
    }

    if ('getInstalledRelatedApps' in navigator) {
      (navigator as any).getInstalledRelatedApps().then((apps: any[]) => {
        if (Array.isArray(apps) && apps.length > 0) {
          localStorage.setItem('am_pwa_installed', 'true');
          setIsAppInstalled(true);
          setShowInstallPrompt(false);
        }
      }).catch(() => {});
    }

    const checkCooldown = (key: string) => {
      const val = localStorage.getItem(key);
      if (!val) return false;
      if (val === 'true') {
        localStorage.removeItem(key);
        return false;
      }
      const time = Number(val);
      if (isNaN(time)) return false;
      return Date.now() - time < 24 * 60 * 60 * 1000;
    };

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(userAgent);
    setIsIOSDevice(isIOS);

    if (isIOS) {
      if (!checkCooldown('am_ios_prompt_dismissed') && localStorage.getItem('am_pwa_installed') !== 'true') {
        const timer = setTimeout(() => setShowIosPrompt(true), 2000);
        return () => clearTimeout(timer);
      }
      return;
    }

    if ((window as any).deferredPrompt) {
      localStorage.removeItem('am_pwa_installed');
      setIsAppInstalled(false);
      setDeferredPrompt((window as any).deferredPrompt);
      if (!checkCooldown('am_install_prompt_dismissed')) {
        setShowInstallPrompt(true);
      }
    }

    const handleBeforeInstall = (e: any) => {
      e.preventDefault?.();
      localStorage.removeItem('am_pwa_installed');
      setIsAppInstalled(false);
      (window as any).deferredPrompt = e;
      setDeferredPrompt(e);
      if (!checkCooldown('am_install_prompt_dismissed')) {
        setShowInstallPrompt(true);
      }
    };

    const handlePwaReady = () => {
      if ((window as any).deferredPrompt) {
        localStorage.removeItem('am_pwa_installed');
        setIsAppInstalled(false);
        setDeferredPrompt((window as any).deferredPrompt);
        if (!checkCooldown('am_install_prompt_dismissed')) {
          setShowInstallPrompt(true);
        }
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('pwa-install-ready', handlePwaReady);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('pwa-install-ready', handlePwaReady);
    };
  }, []);

  useEffect(() => {
    const handleAppInstalled = () => {
      localStorage.setItem('am_pwa_installed', 'true');
      setIsAppInstalled(true);
      setShowInstallPrompt(false);
      setShowIosPrompt(false);
      setDesktopShowHelp(false);
      setDeferredPrompt(null);
      (window as any).deferredPrompt = null;
    };

    const displayModeQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        handleAppInstalled();
      }
    };

    window.addEventListener('appinstalled', handleAppInstalled);
    displayModeQuery.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
      displayModeQuery.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOSDevice) {
      setShowIosPrompt(true);
      setShowInstallPrompt(false);
      return;
    }

    const activePrompt = deferredPrompt || (window as any).deferredPrompt;

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const { outcome } = await activePrompt.userChoice;
        if (outcome === 'accepted') {
          localStorage.setItem('am_pwa_installed', 'true');
          setIsAppInstalled(true);
          setShowInstallPrompt(false);
          setDesktopShowHelp(false);
          setDeferredPrompt(null);
          (window as any).deferredPrompt = null;
        }
      } catch (err) {
        console.error('Install prompt error:', err);
      }
    } else {
      setDesktopShowHelp(prev => !prev);
    }
  };

  const dismissInstallPrompt = () => {
    setShowInstallPrompt(false);
    setDesktopShowHelp(false);
    localStorage.setItem('am_install_prompt_dismissed', Date.now().toString());
  };

  const dismissIosPrompt = () => {
    setShowIosPrompt(false);
    localStorage.setItem('am_ios_prompt_dismissed', Date.now().toString());
  };

  const handleNavigate = useCallback((data: any) => {
    if (data.action === 'login' || data.action === 'signup') {
      setShowLogin(true);
      return;
    }
    if (data.action === 'public-profile') {
      const target = {
        username: data.username ? String(data.username).trim() : null,
        userId: data.userId ? String(data.userId).trim() : null
      };
      try {
        sessionStorage.setItem('currentView', 'profile');
        sessionStorage.setItem('viewedPublicProfile', JSON.stringify(target));
        sessionStorage.removeItem('selectedSeries');
      } catch {}
      setViewedPublicProfile(target);
      setCurrentView('profile');
      return;
    }
    if (data.action === 'bingobook' || data.action === 'hype-haven') {
      try {
        sessionStorage.setItem('currentView', 'profile');
        sessionStorage.removeItem('viewedPublicProfile');
        sessionStorage.setItem('am_scroll_to_hype_haven', '1');
        if (data.action === 'bingobook') {
          sessionStorage.setItem('am_open_haven_tab', 'autographs');
        }
        sessionStorage.removeItem('selectedSeries');
      } catch {}
      setViewedPublicProfile(null);
      setCurrentView('profile');
      return;
    }
    if (data.action === 'discover') {
      try {
        sessionStorage.setItem('currentView', 'discover');
        sessionStorage.removeItem('selectedSeries');
        sessionStorage.removeItem('viewedPublicProfile');
      } catch {}
      if (window.location.pathname !== '/discover') {
        window.history.pushState({ view: 'discover' }, '', '/discover');
      }
      setViewedPublicProfile(null);
      setCurrentView('discover');
      return;
    }
    if (data.action && data.action !== 'series') {
      try {
        sessionStorage.setItem('currentView', data.action);
        sessionStorage.removeItem('selectedSeries');
        sessionStorage.removeItem('viewedPublicProfile');
      } catch {}
      setViewedPublicProfile(null);
      setCurrentView(data.action);
      return;
    }
    try {
      sessionStorage.setItem('currentView', 'series');
      sessionStorage.setItem('selectedSeries', JSON.stringify(data));
      sessionStorage.removeItem('viewedPublicProfile');
    } catch {}
    setViewedPublicProfile(null);
    setSelectedSeries(data);
    setCurrentView('series');
  }, []);

  return (
    <HypeEconomyProvider>
      {showIntro && <SplashIntro onComplete={handleIntroComplete} />}

      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;700;800&family=Unbounded:wght@700;800;900&display=swap');
          @keyframes fade-out { 0% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; } }
          .animate-fade-out { animation: fade-out 3s forwards; }
          
          @keyframes hype-pulse-glow {
            0%, 100% { filter: drop-shadow(0 0 15px rgba(254,154,0,0.6)); transform: scale(1); }
            50% { filter: drop-shadow(0 0 35px rgba(254,154,0,1)); transform: scale(1.06); }
          }
          .animate-hype-glow { animation: hype-pulse-glow 2s ease-in-out infinite; }

          html, body { font-family: 'Plus Jakarta Sans', sans-serif; overscroll-behavior-y: none; -webkit-overflow-scrolling: touch; background-color: #000000; }
          h1, h2, h3, h4, h5, h6, .font-black { font-family: 'Unbounded', sans-serif !important; font-style: italic !important; letter-spacing: -0.03em !important; }
          .tracking-widest { letter-spacing: 0.15em !important; font-style: normal !important; font-family: 'Plus Jakarta Sans', sans-serif !important; font-weight: 800; }
          .no-scrollbar::-webkit-scrollbar { display: none; }
          .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
          .card-perspective { perspective: 1000px; }
          .card-flipper { transition: transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275); transform-style: preserve-3d; }
          .card-flipper.is-flipped { transform: rotateY(180deg); }
          .card-face { -webkit-backface-visibility: hidden; backface-visibility: hidden; }
          .card-back { transform: rotateY(180deg); }
          #main-app-container > div { background-color: transparent !important; }
          .z-\\[-1\\].bg-black.fixed.inset-0 { display: none !important; }
        `}
      </style>

      {/* SVG Color Filter */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <filter id="hype-flame-color" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0.004  0      0      0.996  0
              0      0.396  0      0.604  0
              0      0      1      0      0
              0      0      0      1      0"
          />
        </filter>
      </svg>

      <div className="fixed inset-0 z-0 bg-black pointer-events-none">
        <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20narrow.png" alt="Manga Collage" className="w-full h-full object-cover md:hidden opacity-100" />
        <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20wide.png" alt="Manga Collage" className="hidden md:block w-full h-full object-cover opacity-100" />
        <div className="absolute inset-x-0 top-0 h-48 sm:h-64 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-48 sm:h-64 bg-gradient-to-t from-black/90 via-black/60 to-transparent pointer-events-none" />
      </div>

      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />}
      <ShareModal isOpen={showGlobalShareModal} onClose={() => setShowGlobalShareModal(false)} currentUser={currentUser} series={null} />

      <CreatorOnboardingModal
        isOpen={
          !showLogin &&
          (Boolean(pendingCreatorInvite) ||
            (currentView === 'creator-studio' &&
              Boolean(currentUser) &&
              !isUserAdmin &&
              !hasAcceptedCreatorTerms(currentUser)))
        }
        currentUser={currentUser}
        inviteCode={pendingCreatorInvite}
        onRequireLogin={() => setShowLogin(true)}
        onCancel={() => {
          setPendingCreatorInvite(null);
          localStorage.removeItem('am_pending_creator_invite');
          if (currentView === 'creator-studio') setCurrentView('home');
        }}
        onSuccess={(updatedProfile: any) => {
          setCurrentUser(updatedProfile);
          setUserTier('premium');
          setPendingCreatorInvite(null);
          localStorage.removeItem('am_pending_creator_invite');
          setCurrentView('creator-studio');
        }}
      />

      {stripeConnectNotice && (
        <div className="fixed inset-0 z-[7500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in" onClick={() => setStripeConnectNotice(null)}>
          <div className="bg-zinc-950 border-2 border-[#fe9a00] p-8 rounded-3xl w-full max-w-md flex flex-col items-center text-center shadow-[0_0_50px_rgba(254,154,0,0.25)] relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setStripeConnectNotice(null)} className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"><X className="w-5 h-5" /></button>
            {stripeConnectNotice.status === 'success' ? (
              <>
                <div className="w-20 h-20 bg-emerald-500/20 border-2 border-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                </div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                  Stripe Connected!
                </h2>
                <p className="text-zinc-300 text-xs sm:text-sm font-bold leading-relaxed mb-4">
                  Your creator payout account is now linked to Saturday AM Manga Hype! You are ready to receive <span className="text-[#fe9a00]">Creator Tips & Fan Mail</span> directly from fans.
                </p>
                {stripeConnectNotice.accountId && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 mb-6 text-[11px] font-mono text-[#fe9a00]">
                    Connected ID: {stripeConnectNotice.accountId}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="w-20 h-20 bg-red-500/20 border-2 border-red-500 rounded-full flex items-center justify-center mb-6">
                  <AlertTriangle className="w-10 h-10 text-red-500" />
                </div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                  Connection Incomplete
                </h2>
                <p className="text-zinc-400 text-xs font-bold leading-relaxed mb-6">
                  {stripeConnectNotice.message || 'We could not finish linking your Stripe account. Please try the onboarding link again or contact Saturday AM support.'}
                </p>
              </>
            )}
            <button
              onClick={() => setStripeConnectNotice(null)}
              className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3.5 rounded-xl hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
            >
              Continue to Saturday AM
            </button>
          </div>
        </div>
      )}

      {showPasswordReset && (
        <div className="fixed inset-0 z-[6000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl w-full max-w-sm flex flex-col shadow-2xl relative">
            <button onClick={() => setShowPasswordReset(false)} className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"><X className="w-5 h-5" /></button>
            <h2 className="text-2xl font-black italic uppercase text-[#fe9a00] mb-2">New Password</h2>
            <p className="text-xs text-zinc-400 font-bold mb-6">Enter your new password below.</p>
            <input type="password" placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full bg-black border border-zinc-700 text-white px-4 py-3 rounded-lg mb-4 focus:border-[#fe9a00] outline-none font-bold" />
            <button onClick={async () => { const { error } = await supabase.auth.updateUser({ password: newPassword }); if (!error) { alert('Password updated successfully!'); setShowPasswordReset(false); setNewPassword(''); } else { alert(error.message); } }} className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3 rounded-lg hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer">Save Password</button>
          </div>
        </div>
      )}

      {upsellConfig && !showLogin && userTier !== 'premium' && !currentUser?.is_premium && (
        <PromoModal
          userTier={userTier}
          forceMode={upsellConfig.target === 'signup' || userTier === 'visitor' ? 'visitor' : 'premium'}
          customTitle={upsellConfig.title || undefined}
          customMessage={upsellConfig.message || undefined}
          onClose={() => setUpsellConfig(null)}
          onAction={(code?: string) => {
            if (code) localStorage.setItem('auto_fill_premium_code', code);
            const isSignup = upsellConfig.target === 'signup' || userTier === 'visitor';
            setUpsellConfig(null);
            if (isSignup) {
              setShowLogin(true);
            } else {
              handleNavigate({ action: 'sub' });
            }
          }}
        />
      )}

      <HamburgerMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onNavigate={handleNavigate}
        onOpenFlexCard={() => setIsFlexCardOpen(true)}
        userTier={userTier}
        onUpsell={handleTriggerUpsell}
        currentUser={currentUser}
        canInstall={!isAppInstalled && (Boolean(deferredPrompt) || isIOSDevice)}
        onInstall={handleInstallClick}
        onLoginClick={() => setShowLogin(true)}
        onShareClick={() => setShowGlobalShareModal(true)}
      />

      {isFlexCardOpen && <GlobalFlexCard isOpen={isFlexCardOpen} onClose={() => setIsFlexCardOpen(false)} onNavigate={handleNavigate} />}

      <AppErrorBoundary>
        <ReferralTrialBanner
          currentUser={currentUser}
          currentView={currentView}
          onManageClick={() => setCurrentView('settings')}
        />
        <Suspense fallback={
          <div className="min-h-[100dvh] bg-transparent flex flex-col items-center justify-center gap-4 pb-20">
            <div className="relative flex items-center justify-center animate-hype-glow">
              <img
                src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png"
                alt="Saturday AM Loading"
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                style={{ filter: 'url(#hype-flame-color)' }}
              />
            </div>
          </div>
        }>
          <div id="main-app-container" className="relative z-10 min-h-screen w-full bg-transparent">
            {currentView === 'home' && (<HomePage userTier={userTier} currentUser={currentUser} onNavigate={handleNavigate} onAdminAccess={() => setCurrentView('admin')} onLoginClick={() => setShowLogin(true)} onMenuToggle={() => setIsMenuOpen(true)} />)}
            {currentView === 'series' && (<SeriesDetailPage userTier={userTier} series={selectedSeries} onBack={() => { setCurrentView('home'); setSelectedSeries(null); }} onLoginClick={() => setShowLogin(true)} onNavigate={handleNavigate} onUpsell={handleTriggerUpsell} />)}
            {currentView === 'admin' && (
              !authResolved ? (
                <div className="min-h-screen bg-black flex items-center justify-center text-[#fe9a00] font-black uppercase tracking-widest text-xs">Verifying Command Center Access...</div>
              ) : isUserAdmin ? (
                <AdminDashboard onBack={() => setCurrentView('home')} Dropzone={Dropzone} ThumbnailCropperModal={ThumbnailCropperModal} />
              ) : (
                <div className="min-h-screen bg-black/95 text-white flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center mb-5">
                    <ShieldAlert className="w-8 h-8 text-red-500" />
                  </div>
                  <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                    Admin Access Required
                  </h2>
                  <p className="text-xs text-zinc-400 font-bold max-w-sm mb-6 leading-relaxed">
                    Please sign in with an authorized Saturday AM administrator account to access the AM Command Center.
                  </p>
                  <div className="flex items-center gap-3">
                    {!currentUser && (
                      <button
                        onClick={() => setShowLogin(true)}
                        className="px-6 py-3 bg-[#fe9a00] text-black font-black uppercase tracking-widest text-xs rounded-xl hover:bg-white transition-colors cursor-pointer"
                      >
                        Sign In
                      </button>
                    )}
                    <button
                      onClick={() => setCurrentView('home')}
                      className="px-6 py-3 bg-zinc-900 border border-zinc-700 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:border-white transition-colors cursor-pointer"
                    >
                      Return Home
                    </button>
                  </div>
                </div>
              )
            )}
            {currentView === 'profile' && (
              <UserProfile
                userTier={userTier}
                viewedUsername={viewedPublicProfile?.username || null}
                viewedUserId={viewedPublicProfile?.userId || null}
                onBack={() => {
                  setViewedPublicProfile(null);
                  setCurrentView('home');
                }}
                onNavigate={handleNavigate}
                onLoginClick={() => setShowLogin(true)}
                onUpsell={handleTriggerUpsell}
              />
            )}
            {currentView === 'sub' && (<SubscriptionPage userTier={userTier} onBack={() => setCurrentView('home')} onLoginClick={() => setShowLogin(true)} onNavigate={handleNavigate} />)}
            {currentView === 'leaderboard' && (<Leaderboard userTier={userTier} currentUser={currentUser} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'settings' && (<SettingsPage userTier={userTier} onNavigate={handleNavigate} onLoginClick={() => setShowLogin(true)} onBack={() => setCurrentView('home')} onSignOut={() => { setCurrentView('home'); }} />)}
            {currentView === 'news' && (<AMNewsPage onBack={() => setCurrentView('home')} />)}
            {currentView === 'faves' && (<Favorites userTier={userTier} setActiveTab={setCurrentView} onNavigate={handleNavigate} />)}
            {currentView === 'browse' && (<Browse userTier={userTier} onNavigate={handleNavigate} />)}
            {currentView === 'discover' && (
              <GlobalMangaListView
                userTier={userTier}
                onNavigate={handleNavigate}
                standaloneRoute={true}
              />
            )}
            {currentView === 'creators' && (<CreatorsPage userTier={userTier} currentUser={currentUser} onNavigate={handleNavigate} onLoginClick={() => setShowLogin(true)} />)}
            {currentView === 'creator-studio' && (<CreatorStudio currentUser={currentUser} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'shop' && (<Shop userTier={userTier} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'legal' && (<LegalPages onBack={() => setCurrentView('home')} />)}
            {currentView === 'characters' && (<CharacterRoster currentUser={currentUser} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'ad-studio' && (
              ['rayme3000@gmail.com', 'publisher@saturday-am.com', 'dbillups1632@gmail.com'].includes(
                String(currentUser?.email || '').trim().toLowerCase()
              ) ? (
                <ShopifyAssetGen isStandalonePortal={true} onExitStandalone={() => setCurrentView('home')} />
              ) : (
                <div className="min-h-screen bg-black/95 text-white flex flex-col items-center justify-center p-6 text-center">
                  <ShieldAlert className="w-10 h-10 text-red-500 mb-4" />
                  <h2 className="text-2xl font-black italic uppercase text-white mb-4">Authorized Admin Access Required</h2>
                  <button onClick={() => setCurrentView('home')} className="px-6 py-3 bg-[#fe9a00] text-black font-black uppercase text-xs rounded-xl cursor-pointer">Return Home</button>
                </div>
              )
            )}
          </div>
        </Suspense>
      </AppErrorBoundary>

      {!['settings', 'admin', 'ad-studio', 'sub'].includes(currentView) && (
        <>
          <FloatingPillNav
            currentView={currentView}
            onNavigate={handleNavigate}
            currentUser={currentUser}
            userTier={userTier}
            onOpenFlexCard={() => setIsFlexCardOpen(true)}
            onUpsell={handleTriggerUpsell}
          />
          <PrizeNotificationDot currentUser={currentUser} currentView={currentView} onNavigate={handleNavigate} />
        </>
      )}

      {!['admin', 'ad-studio', 'sub', 'settings', 'legal'].includes(currentView) && currentUser && userTier !== 'visitor' && (
        <GlobalHypeTracker currentUser={currentUser} />
      )}

      {!['home', 'settings', 'admin', 'ad-studio', 'sub', 'shop', 'legal'].includes(currentView) && (
        <button
          onClick={() => setIsMenuOpen(true)}
          className="fixed top-4 sm:top-6 right-4 sm:right-6 z-[150] p-3 bg-black/60 backdrop-blur-md border border-zinc-800 rounded-full text-white hover:text-[#fe9a00] hover:border-[#fe9a00] shadow-lg transition-all group cursor-pointer"
          aria-label="Open Menu"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform" />
        </button>
      )}

      {showInstallPrompt && !isAppInstalled && !showIosPrompt && currentView !== 'admin' && currentView !== 'ad-studio' && (
        <div className="fixed top-3 sm:top-5 left-1/2 -translate-x-1/2 w-[90%] max-w-sm z-[6000] bg-zinc-950/95 border border-[#fe9a00]/70 p-2.5 sm:p-3 rounded-xl shadow-[0_10px_35px_rgba(0,0,0,0.9)] flex flex-col gap-2 animate-fade-in backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-black rounded-lg border border-zinc-700 p-0.5 flex items-center justify-center shrink-0">
                <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png" className="w-full h-full object-contain" alt="Logo" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-white font-black italic uppercase text-[11px] sm:text-xs tracking-wider leading-tight truncate">Saturday AM</span>
                <span className="text-[#fe9a00] text-[9px] font-bold tracking-tight mt-0.5 truncate">For the best experience, install the app</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleInstallClick}
                className="bg-[#fe9a00] hover:bg-white text-black px-3 py-1.5 rounded-lg font-black uppercase text-[9px] tracking-wider transition-all shadow-[0_0_10px_rgba(254,154,0,0.3)] cursor-pointer flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Install
              </button>
              <button
                onClick={dismissInstallPrompt}
                className="p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {desktopShowHelp && (
            <div className="bg-black/70 border border-zinc-800 p-2 rounded-lg text-[9px] text-zinc-400 font-bold leading-relaxed animate-fade-in flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#fe9a00] shrink-0 mt-0.5" />
              <span>
                Look for the <strong className="text-white">Install icon</strong> in your browser's address bar or click Chrome menu (<strong className="text-white">⋮</strong>) &gt; <strong className="text-white">Install Saturday AM</strong>.
              </span>
            </div>
          )}
        </div>
      )}

      {showIosPrompt && !isAppInstalled && currentView !== 'admin' && currentView !== 'ad-studio' && (
        <div className="fixed bottom-0 left-0 w-full z-[6000] bg-zinc-950 border-t border-zinc-800 p-4 sm:p-5 shadow-[0_-10px_40px_rgba(0,0,0,0.8)] flex flex-col gap-3 animate-fade-in-up pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-black rounded-lg border border-zinc-700 p-1 flex items-center justify-center shadow-inner shrink-0">
                <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png" className="w-full h-full object-contain" alt="Logo" />
              </div>
              <div className="flex flex-col">
                <span className="text-white font-black italic uppercase text-xs tracking-wider leading-tight">Install App</span>
                <span className="text-[#fe9a00] text-[9px] font-bold mt-0.5 leading-snug">For the best experience, install the app</span>
              </div>
            </div>
            <button onClick={dismissIosPrompt} className="p-1.5 text-zinc-500 hover:text-white bg-zinc-900 rounded-full transition-colors cursor-pointer shrink-0"><X className="w-3.5 h-3.5" /></button>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 flex flex-col gap-2">
            <p className="text-[11px] text-zinc-300 font-bold flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-[#fe9a00] text-black flex items-center justify-center text-[9px] font-black shrink-0">1</span>Tap the <Share className="w-3.5 h-3.5 text-[#fe9a00] mx-0.5 shrink-0" /> icon in your Safari menu bar</p>
            <p className="text-[11px] text-zinc-300 font-bold flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-[#fe9a00] text-black flex items-center justify-center text-[9px] font-black shrink-0">2</span>Scroll down and select <strong className="text-white">"Add to Home Screen"</strong></p>
          </div>
        </div>
      )}

      <GlobalPrivacyConsentBanner onOpenLegal={() => setCurrentView('legal')} />
      <ScrollToTopButton />
    </HypeEconomyProvider>
  );
}
```
