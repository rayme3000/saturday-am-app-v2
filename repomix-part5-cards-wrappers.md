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
- Only files matching these patterns are included: src/AmCommandCenter/TradingCardMaker.tsx, src/Components/GraphicAssetLibraryPicker.tsx, src/VirtualProfile/CardSkinRolodexSection.tsx, supabase/functions/stripe-webhook/index.ts
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  AmCommandCenter/
    TradingCardMaker.tsx
  Components/
    GraphicAssetLibraryPicker.tsx
  VirtualProfile/
    CardSkinRolodexSection.tsx
supabase/
  functions/
    stripe-webhook/
      index.ts
```

# Files

## File: src/VirtualProfile/CardSkinRolodexSection.tsx
```typescript
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Check,
  ChevronUp,
  ChevronDown,
  Sparkles,
  RotateCcw,
  Eye,
  Lock,
  Loader2,
  CreditCard
} from 'lucide-react';

export interface CardSkinRolodexItem {
  id: string;
  name: string;
  image_url: string;
  series_name?: string;
  signature_stamps?: any[];
  is_default_skin?: boolean;
  created_at?: string;
}

interface CardSkinRolodexSectionProps {
  skins: CardSkinRolodexItem[];
  equippedSkinUrl: string;
  isReadOnlyViewer?: boolean;
  ownerUsername?: string;
  onConfirmEquip?: (newSkinUrl: string) => Promise<void> | void;
  onOpenFlexCard?: () => void;
}

// Reusable Hype Card Face with Foil Sheen & Creator Signature Stamps
export const HypeCardSkinVisual: React.FC<{
  skin?: CardSkinRolodexItem | null;
  fallbackUrl?: string;
  badgeText?: string;
  interactiveTilt?: boolean;
  compact?: boolean;
}> = ({ skin, fallbackUrl, badgeText, interactiveTilt = false, compact = false }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const stamps: any[] = Array.isArray(skin?.signature_stamps) ? skin!.signature_stamps : [];
  const imgUrl = skin?.image_url || fallbackUrl || '';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      ry: (px - 0.5) * 16,
      rx: -(py - 0.5) * 14,
      gx: px * 100,
      gy: py * 100
    });
  };

  const resetTilt = () => {
    if (!interactiveTilt) return;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      style={{
        perspective: interactiveTilt ? '1100px' : undefined
      }}
      className="w-full select-none"
    >
      <div
        style={{
          containerType: 'inline-size',
          transform: interactiveTilt
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
            : undefined,
          transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
        className={`relative w-full aspect-[1.58] rounded-2xl overflow-hidden bg-zinc-900 ${
          compact
            ? 'border border-white/20 shadow-[0_10px_24px_rgba(0,0,0,0.75)]'
            : 'border-2 border-[#fe9a00]/85 shadow-[0_16px_40px_rgba(0,0,0,0.9),0_0_28px_rgba(254,154,0,0.2)]'
        }`}
      >
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={skin?.name || 'Hype Card Skin'}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none select-none"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-black flex items-center justify-center">
            <CreditCard className="w-10 h-10 text-zinc-600" />
          </div>
        )}

        {/* Diagonal Specular Card Gloss */}
        <div
          className="absolute inset-0 pointer-events-none z-10 mix-blend-overlay"
          style={{
            background: interactiveTilt
              ? `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.42) 0%, rgba(254,154,0,0.14) 38%, transparent 72%)`
              : 'linear-gradient(110deg, transparent 20%, rgba(255,255,255,0.22) 26%, transparent 33%, transparent 48%, rgba(255,255,255,0.12) 53%, transparent 60%)'
          }}
        />

        {/* Stamped Creator Signatures */}
        {stamps.map((st: any) => {
          const bgClass =
            st.color_mode === 'white'
              ? 'bg-white'
              : st.color_mode === 'black'
              ? 'bg-black'
              : 'bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500';
          return (
            <div
              key={st.id}
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                width: `${st.scale}cqi`,
                aspectRatio: '2.2 / 1',
                transform: 'translate(-50%, -50%)'
              }}
              className="absolute z-20 pointer-events-none"
            >
              <div
                className={`w-full h-full ${bgClass} drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]`}
                style={{
                  WebkitMaskImage: `url('${st.signature_url}')`,
                  WebkitMaskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskImage: `url('${st.signature_url}')`,
                  maskSize: 'contain',
                  maskRepeat: 'no-repeat',
                  maskPosition: 'center'
                }}
              />
            </div>
          );
        })}

        {/* Top Header Strip */}
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 via-black/35 to-transparent px-3 pt-2 pb-4 flex items-center justify-between z-30 pointer-events-none">
          <span
            className={`${
              compact ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'
            } font-black uppercase tracking-wider text-white/95 drop-shadow truncate max-w-[72%]`}
          >
            {skin?.name || 'Saturday White'}
          </span>

          {badgeText && (
            <span className="px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[7.5px] font-black uppercase tracking-widest shadow shrink-0">
              {badgeText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const CardSkinRolodexSection: React.FC<CardSkinRolodexSectionProps> = ({
  skins,
  equippedSkinUrl,
  isReadOnlyViewer = false,
  ownerUsername = 'Reader',
  onConfirmEquip,
  onOpenFlexCard
}) => {
  const safeSkins: CardSkinRolodexItem[] =
    skins.length > 0
      ? skins
      : [
          {
            id: 'default_saturday_white',
            name: 'Saturday White',
            image_url: equippedSkinUrl || '',
            is_default_skin: true
          }
        ];

  const findEquippedIndex = useCallback(() => {
    const idx = safeSkins.findIndex(s => s.image_url === equippedSkinUrl);
    return idx >= 0 ? idx : 0;
  }, [safeSkins, equippedSkinUrl]);

  const [activeIndex, setActiveIndex] = useState<number>(findEquippedIndex);
  const [isFlippingLeftPreview, setIsFlippingLeftPreview] = useState<boolean>(false);
  const [isSavingEquip, setIsSavingEquip] = useState<boolean>(false);

  // Sync active Rolodex slot whenever equippedSkinUrl loads from DB
  useEffect(() => {
    setActiveIndex(findEquippedIndex());
  }, [findEquippedIndex]);

  const dragStartYRef = useRef<number | null>(null);
  const dragAccumRef = useRef<number>(0);
  const wheelCooldownRef = useRef<number>(0);

  const stepRolodex = useCallback(
    (delta: number) => {
      if (safeSkins.length <= 1) return;
      setActiveIndex(prev => {
        const len = safeSkins.length;
        return (((prev + delta) % len) + len) % len;
      });
      setIsFlippingLeftPreview(true);
      window.setTimeout(() => setIsFlippingLeftPreview(false), 260);
    },
    [safeSkins.length]
  );

  const jumpToIndex = (targetIdx: number) => {
    if (targetIdx === activeIndex) return;
    setActiveIndex(targetIdx);
    setIsFlippingLeftPreview(true);
    window.setTimeout(() => setIsFlippingLeftPreview(false), 260);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (safeSkins.length <= 1) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < 130) return;
    if (Math.abs(e.deltaY) < 10) return;
    e.preventDefault();
    wheelCooldownRef.current = now;
    stepRolodex(e.deltaY > 0 ? 1 : -1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (safeSkins.length <= 1) return;
    dragStartYRef.current = e.clientY;
    dragAccumRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || safeSkins.length <= 1) return;
    const dy = e.clientY - dragStartYRef.current;
    if (Math.abs(dy - dragAccumRef.current) >= 34) {
      const dir = dy > dragAccumRef.current ? -1 : 1;
      dragAccumRef.current = dy;
      stepRolodex(dir);
    }
  };

  const handlePointerUp = () => {
    dragStartYRef.current = null;
    dragAccumRef.current = 0;
  };

  const equippedSkinObj =
    safeSkins.find(s => s.image_url === equippedSkinUrl) || safeSkins[0];
  const selectedRolodexSkin = safeSkins[activeIndex] || equippedSkinObj;

  // Desktop preview vs Mobile Equipped view:
  // On mobile, since the Rolodex itself sits right on top showing the browsed selection,
  // keeping the lower showcase card anchored (or updating live with a clear label) works seamlessly!
  const leftDisplaySkin = isReadOnlyViewer ? equippedSkinObj : selectedRolodexSkin;
  const hasPendingSkinChange =
    !isReadOnlyViewer &&
    Boolean(selectedRolodexSkin?.image_url) &&
    selectedRolodexSkin.image_url !== equippedSkinUrl;

  const handleConfirmLockIn = async () => {
    if (!hasPendingSkinChange || !onConfirmEquip || !selectedRolodexSkin?.image_url) return;
    setIsSavingEquip(true);
    try {
      await onConfirmEquip(selectedRolodexSkin.image_url);
    } finally {
      setIsSavingEquip(false);
    }
  };

  // Shortest circular signed offset (-N/2 .. +N/2) for seamless cylindrical Drum looping
  const getSignedCircularOffset = (idx: number, centerIdx: number, total: number) => {
    let diff = idx - centerIdx;
    const half = Math.floor(total / 2);
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  };

  const renderConfirmButtons = (extraClass = '') => {
    if (!hasPendingSkinChange) return null;
    return (
      <div className={`flex items-center gap-1.5 animate-fade-in ${extraClass}`}>
        <button
          type="button"
          disabled={isSavingEquip}
          onClick={() => setActiveIndex(findEquippedIndex())}
          title="Revert to currently equipped skin"
          className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={isSavingEquip}
          onClick={handleConfirmLockIn}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 shadow-[0_0_18px_rgba(254,154,0,0.45)] cursor-pointer transition-all"
        >
          {isSavingEquip ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          )}
          <span>Confirm Skin</span>
        </button>
      </div>
    );
  };

  return (
    <div className="px-6 mb-8">
      <div className="bg-gradient-to-b from-zinc-900/90 via-zinc-950/95 to-black/95 border border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-2xl backdrop-blur-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* =================================================================
              EQUIPPED SKIN SHOWCASE
              - Mobile (< lg): order-2 (placed BELOW the Rolodex & Confirm button!)
              - Desktop (lg+): order-1 (placed on the LEFT!)
          ================================================================= */}
          <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col items-center lg:items-start space-y-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-zinc-800/80">
            <div className="w-full max-w-md mx-auto lg:mx-0 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                  <Sparkles className="w-3 h-3" />
                  {isReadOnlyViewer ? `${ownerUsername}'s Equipped Skin` : 'Current Equipped Skin'}
                </span>

                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-emerald-400">
                  <Check className="w-3 h-3" /> Active
                </span>
              </div>

              {onOpenFlexCard && !isReadOnlyViewer && (
                <button
                  type="button"
                  onClick={onOpenFlexCard}
                  className="text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-[#fe9a00] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Eye className="w-3 h-3" /> Live Flex View
                </button>
              )}
            </div>

            {/* Mobile always shows the locked-in Equipped Skin below; Desktop previews selection live with Confirm pill */}
            <div
              onClick={() => {
                if (onOpenFlexCard && !isReadOnlyViewer) onOpenFlexCard();
              }}
              style={{
                transform: isFlippingLeftPreview
                  ? 'perspective(1100px) rotateY(-12deg) scale(0.97)'
                  : 'perspective(1100px) rotateY(0deg) scale(1)',
                transition: 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)'
              }}
              className={`w-full max-w-md mx-auto lg:mx-0 ${
                onOpenFlexCard && !isReadOnlyViewer ? 'cursor-pointer' : ''
              }`}
            >
              {/* On Mobile (< lg), strictly display the currently equipped skin so it contrasts clearly below the Rolodex */}
              <div className="block lg:hidden">
                <HypeCardSkinVisual
                  skin={equippedSkinObj}
                  fallbackUrl={equippedSkinUrl}
                  badgeText="EQUIPPED"
                  interactiveTilt={true}
                />
              </div>

              {/* On Desktop (lg+), display live Rolodex preview on the left */}
              <div className="hidden lg:block">
                <HypeCardSkinVisual
                  skin={leftDisplaySkin}
                  fallbackUrl={equippedSkinUrl}
                  badgeText={
                    leftDisplaySkin?.image_url === equippedSkinUrl ? 'EQUIPPED' : 'PREVIEW'
                  }
                  interactiveTilt={true}
                />
              </div>
            </div>

            {/* Bottom Caption + Desktop Confirm Lock-In Bar */}
            <div className="w-full max-w-md mx-auto lg:mx-0 min-h-[38px] flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div>
                <h4 className="text-sm font-black italic uppercase tracking-wider text-white leading-tight">
                  <span className="lg:hidden">{equippedSkinObj?.name || 'Saturday White'}</span>
                  <span className="hidden lg:inline">
                    {leftDisplaySkin?.name || 'Saturday White'}
                  </span>
                </h4>
                <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                  {isReadOnlyViewer
                    ? 'Read-Only Showcase • Spin Rolodex to browse skins'
                    : hasPendingSkinChange
                    ? 'Tap Confirm Skin to lock in your new Hype Card skin'
                    : 'Hover or tap card for 3D sheen • Spin Rolodex to switch skins'}
                </p>
              </div>

              {/* Desktop Confirm Pill (hidden on mobile because mobile renders it directly below the Rolodex!) */}
              {renderConfirmButtons('hidden lg:flex')}
            </div>
          </div>

          {/* =================================================================
              3D DRUM CARD SKIN ROLODEX
              - Mobile (< lg): order-1 (placed ON TOP, with Confirm button right below it!)
              - Desktop (lg+): order-2 (placed on the RIGHT!)
          ================================================================= */}
          <div className="order-1 lg:order-2 lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-sm flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-white">
                  {isReadOnlyViewer ? 'Unlocked Skin Rolodex' : 'Equippable Skin Rolodex'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[#fe9a00] text-[9px] font-mono font-black">
                  {activeIndex + 1} / {safeSkins.length}
                </span>
              </div>

              {isReadOnlyViewer && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[8px] font-black uppercase tracking-widest text-zinc-400">
                  <Lock className="w-2.5 h-2.5 text-[#fe9a00]" /> View Only
                </span>
              )}
            </div>

            {/* 3D DRUM STAGE (Only View) */}
            <div className="relative w-full max-w-sm flex items-center justify-center">
              <div
                onWheel={handleWheel}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ perspective: '1200px', touchAction: 'none' }}
                className="relative w-full h-[295px] sm:h-[325px] flex items-center justify-center select-none overflow-visible cursor-ns-resize"
              >
                {safeSkins.map((skin, idx) => {
                  const offset = getSignedCircularOffset(idx, activeIndex, safeSkins.length);
                  const absOff = Math.abs(offset);

                  if (absOff > 4) return null;

                  const isCenter = offset === 0;
                  const isEquipped = skin.image_url === equippedSkinUrl;

                  let translateY = 0;
                  let translateZ = 0;
                  let rotateX = 0;
                  let scale = 1;

                  if (isCenter) {
                    translateY = 0;
                    translateZ = 24;
                    rotateX = 0;
                    scale = 1;
                  } else if (offset < 0) {
                    translateY = -44 + (offset + 1) * 20;
                    translateZ = -absOff * 22;
                    rotateX = 14 + absOff * 3;
                    scale = 1 - absOff * 0.068;
                  } else {
                    translateY = 44 + (offset - 1) * 20;
                    translateZ = -absOff * 22;
                    rotateX = -14 - absOff * 3;
                    scale = 1 - absOff * 0.068;
                  }

                  const zIndex = 50 - absOff * 10 + (offset > 0 ? 1 : 0);
                  const opacity = absOff >= 4 ? 0.35 : 1 - absOff * 0.12;

                  return (
                    <div
                      key={skin.id || skin.image_url}
                      onClick={() => jumpToIndex(idx)}
                      style={{
                        transformStyle: 'preserve-3d',
                        transform: `translate3d(0, ${translateY}px, ${translateZ}px) rotateX(${rotateX}deg) scale(${scale})`,
                        zIndex,
                        opacity,
                        transition:
                          'transform 0.46s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease'
                      }}
                      className={`absolute w-[84%] sm:w-[86%] cursor-pointer ${
                        isCenter
                          ? 'ring-2 ring-[#fe9a00] rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.9)]'
                          : 'hover:brightness-110'
                      }`}
                    >
                      <HypeCardSkinVisual
                        skin={skin}
                        compact={!isCenter}
                        badgeText={isEquipped ? 'EQUIPPED' : undefined}
                      />
                    </div>
                  );
                })}
              </div>

              {/* VERTICAL SPIN CONTROLS */}
              {safeSkins.length > 1 && (
                <div className="flex flex-col items-center gap-2 ml-1 shrink-0 z-50">
                  <button
                    type="button"
                    onClick={() => stepRolodex(-1)}
                    title="Previous Skin"
                    className="p-2 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-700 shadow-lg cursor-pointer transition-colors"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepRolodex(1)}
                    title="Next Skin"
                    className="p-2 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-700 shadow-lg cursor-pointer transition-colors"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500 text-center mt-1">
              {safeSkins.length > 1
                ? 'Swipe, scroll, or tap any peeking card to spin the Rolodex'
                : 'Unlock more Hype Card Skins in the Store to fill your Rolodex!'}
            </span>

            {/* MOBILE CONFIRM BAR — Sits directly beneath the Rolodex & ABOVE the Equipped Skin preview! */}
            {hasPendingSkinChange && (
              <div className="flex lg:hidden items-center justify-between gap-3 w-full max-w-sm mt-3 bg-black/80 border border-[#fe9a00]/50 rounded-2xl px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[8px] font-black uppercase tracking-widest text-[#fe9a00]">
                    Selected in Rolodex
                  </span>
                  <span className="block text-xs font-black italic uppercase text-white truncate">
                    {selectedRolodexSkin?.name}
                  </span>
                </div>
                {renderConfirmButtons('shrink-0')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
```

## File: src/Components/GraphicAssetLibraryPicker.tsx
```typescript
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FolderOpen,
  Search,
  Trash2,
  X,
  Check,
  Sparkles,
  RefreshCw,
  Upload,
  Loader2
} from 'lucide-react';
import { supabase } from '../supabase';

export type GraphicAssetCategory =
  | 'foil_wrapper'
  | 'home_banner_desktop'
  | 'home_banner_mobile'
  | 'contest_banner'
  | 'prize_image'
  | 'upsell_ad'
  | 'video_reward'
  | 'shopify_graphic'
  | 'social_media';

export interface SavedGraphicAsset {
  id: string;
  title: string;
  category: GraphicAssetCategory;
  image_url: string;
  width?: number;
  height?: number;
  preset_id?: string;
  is_discovered?: boolean;
  created_at: string;
}

export const GRAPHIC_ASSET_CATEGORIES: { id: GraphicAssetCategory; label: string }[] = [
  { id: 'foil_wrapper', label: 'Foil Pack & Single-Card Wrappers' },
  { id: 'home_banner_desktop', label: 'Home Page Banners (PC 3:1)' },
  { id: 'home_banner_mobile', label: 'Home Page Banners (Mobile 2:3)' },
  { id: 'contest_banner', label: 'Contest Banners (1.58:1)' },
  { id: 'prize_image', label: 'Contest Prize Images' },
  { id: 'upsell_ad', label: 'Upsell Popup Ads (16:9)' },
  { id: 'video_reward', label: 'Video Reward Ad Images' },
  { id: 'shopify_graphic', label: 'Shopify Product & Hero Shots' },
  { id: 'social_media', label: 'Social Media Graphics' }
];

const LOCAL_FALLBACK_KEY = 'am_graphic_assets_library_v1';

const stripWrapperHash = (rawUrl?: string | null): string =>
  String(rawUrl || '')
    .split('#')[0]
    .trim();

export const fetchSavedGraphicAssets = async (): Promise<SavedGraphicAsset[]> => {
  let localItems: SavedGraphicAsset[] = [];
  try {
    localItems = JSON.parse(localStorage.getItem(LOCAL_FALLBACK_KEY) || '[]');
  } catch {
    localItems = [];
  }

  const [{ data, error }, { data: packRows }, { data: boxRows }] = await Promise.all([
    supabase
      .from('graphic_assets')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300),
    supabase
      .from('trading_card_packs')
      .select('id, title, wrapper_image_url, created_at')
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('collectable_hype_boxes')
      .select('id, title, single_card_wrapper_url, created_at')
      .order('created_at', { ascending: false })
      .limit(60)
  ]);

  const merged = new Map<string, SavedGraphicAsset>();

  if (!error && Array.isArray(data)) {
    data.forEach((item: any) => {
      const clean = stripWrapperHash(item?.image_url);
      if (item && clean) {
        merged.set(clean, {
          id: String(item.id || clean),
          title: item.title || 'Saved Graphic',
          category: (item.category || 'shopify_graphic') as GraphicAssetCategory,
          image_url: clean,
          width: item.width,
          height: item.height,
          preset_id: item.preset_id,
          created_at: item.created_at || new Date().toISOString()
        });
      }
    });
  }

  localItems.forEach((item: any) => {
    const clean = stripWrapperHash(item?.image_url);
    if (item && clean && !merged.has(clean)) {
      merged.set(clean, {
        id: String(item.id || clean),
        title: item.title || 'Saved Graphic',
        category: (item.category || 'shopify_graphic') as GraphicAssetCategory,
        image_url: clean,
        width: item.width,
        height: item.height,
        preset_id: item.preset_id,
        created_at: item.created_at || new Date().toISOString()
      });
    }
  });

  // Auto-discover existing Booster Pack foil wrappers so previously uploaded wrappers appear automatically
  (packRows || []).forEach((pk: any) => {
    const clean = stripWrapperHash(pk?.wrapper_image_url);
    if (clean && !merged.has(clean)) {
      merged.set(clean, {
        id: `pack_wrap_${pk.id}`,
        title: `${pk.title || 'Booster Pack'} Wrapper`,
        category: 'foil_wrapper',
        image_url: clean,
        is_discovered: true,
        created_at: pk.created_at || new Date().toISOString()
      });
    }
  });

  // Auto-discover existing Hype Box single-card foil wrappers
  (boxRows || []).forEach((hb: any) => {
    const clean = stripWrapperHash(hb?.single_card_wrapper_url);
    if (clean && !merged.has(clean)) {
      merged.set(clean, {
        id: `box_wrap_${hb.id}`,
        title: `${hb.title || 'Hype Box'} 1-Card Wrapper`,
        category: 'foil_wrapper',
        image_url: clean,
        is_discovered: true,
        created_at: hb.created_at || new Date().toISOString()
      });
    }
  });

  return Array.from(merged.values());
};

export const saveGraphicAssetRecord = async (
  entry: Omit<SavedGraphicAsset, 'id' | 'created_at'>
): Promise<SavedGraphicAsset> => {
  const cleanUrl = stripWrapperHash(entry.image_url);
  const newLocal: SavedGraphicAsset = {
    ...entry,
    image_url: cleanUrl,
    id: `ga_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString()
  };

  try {
    const prev: SavedGraphicAsset[] = JSON.parse(localStorage.getItem(LOCAL_FALLBACK_KEY) || '[]');
    const filtered = prev.filter(x => stripWrapperHash(x.image_url) !== cleanUrl);
    localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify([newLocal, ...filtered].slice(0, 180)));
  } catch {
    // ignore local quota
  }

  const { data } = await supabase
    .from('graphic_assets')
    .insert([
      {
        title: entry.title,
        category: entry.category,
        image_url: cleanUrl,
        width: entry.width || null,
        height: entry.height || null,
        preset_id: entry.preset_id || null
      }
    ])
    .select('*')
    .maybeSingle();

  window.dispatchEvent(new Event('graphicAssetsUpdated'));
  return (data as SavedGraphicAsset) || newLocal;
};

interface PickerProps {
  defaultCategory?: 'all' | GraphicAssetCategory;
  buttonLabel?: string;
  compact?: boolean;
  currentUrl?: string;
  allowDirectUpload?: boolean;
  onSelect: (url: string, asset: SavedGraphicAsset) => void;
}

export const GraphicAssetLibraryPicker: React.FC<PickerProps> = ({
  defaultCategory = 'all',
  buttonLabel = 'Choose from Graphic Library',
  compact = false,
  currentUrl,
  allowDirectUpload = true,
  onSelect
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [assets, setAssets] = useState<SavedGraphicAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | GraphicAssetCategory>(
    defaultCategory
  );
  const [search, setSearch] = useState('');

  const cleanCurrentUrl = stripWrapperHash(currentUrl);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    const rows = await fetchSavedGraphicAssets();
    setAssets(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveCategory(defaultCategory);
      loadAssets();
    }
  }, [isOpen, defaultCategory, loadAssets]);

  useEffect(() => {
    const onRefresh = () => {
      if (isOpen) loadAssets();
    };
    window.addEventListener('graphicAssetsUpdated', onRefresh);
    return () => window.removeEventListener('graphicAssetsUpdated', onRefresh);
  }, [isOpen, loadAssets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter(a => {
      if (activeCategory !== 'all' && a.category !== activeCategory) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [assets, activeCategory, search]);

  const handleDirectUploadToLibrary = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNew(true);
    try {
      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const targetCat: GraphicAssetCategory =
        activeCategory === 'all'
          ? defaultCategory !== 'all'
            ? defaultCategory
            : 'foil_wrapper'
          : activeCategory;
      const folder = targetCat === 'foil_wrapper' ? 'foil-wrappers' : 'graphic-library';
      const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('assets')
        .upload(filePath, file, { upsert: true, contentType: file.type || 'image/png' });

      if (upErr) throw upErr;

      const pubUrl = supabase.storage.from('assets').getPublicUrl(filePath).data?.publicUrl;
      if (!pubUrl) throw new Error('Could not resolve public URL for uploaded asset.');

      const saved = await saveGraphicAssetRecord({
        title: baseTitle || 'Foil Wrapper Art',
        category: targetCat,
        image_url: pubUrl
      });

      await loadAssets();
      onSelect(saved.image_url, saved);
      setIsOpen(false);
    } catch (err: any) {
      alert('Library upload failed: ' + (err?.message || 'Please try again.'));
    } finally {
      setUploadingNew(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (asset: SavedGraphicAsset, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Remove "${asset.title}" from the Graphic Assets Library?`)) return;
    setAssets(prev => prev.filter(x => x.image_url !== asset.image_url));
    try {
      const prevLocal: SavedGraphicAsset[] = JSON.parse(
        localStorage.getItem(LOCAL_FALLBACK_KEY) || '[]'
      );
      localStorage.setItem(
        LOCAL_FALLBACK_KEY,
        JSON.stringify(prevLocal.filter(x => x.image_url !== asset.image_url))
      );
    } catch {
      // ignore
    }
    await supabase.from('graphic_assets').delete().eq('image_url', asset.image_url);
  };

  const isWrapperContext =
    activeCategory === 'foil_wrapper' || defaultCategory === 'foil_wrapper';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          compact
            ? 'w-full py-1.5 px-2.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer'
            : 'w-full py-2.5 px-3.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer mb-2'
        }
      >
        <FolderOpen className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        <span className="truncate">{buttonLabel}</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[9800] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-6 max-w-4xl w-full max-h-[88vh] flex flex-col gap-4 shadow-[0_0_60px_rgba(254,154,0,0.3)] text-white"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Shared Graphic &amp; Wrapper Library
                </span>
                <h3 className="text-lg font-black italic uppercase tracking-wider text-white">
                  {isWrapperContext
                    ? 'Select or Upload Foil Pack Wrapper Art'
                    : 'Select Saved Banner, Ad, Wrapper, or Prize Graphic'}
                </h3>
                <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
                  {isWrapperContext
                    ? 'Includes all saved wrappers plus wrappers automatically discovered from your Booster Packs & Hype Boxes.'
                    : 'Upload once to reuse across Booster Packs, Hype Boxes, Banners, Ads & Contests.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {allowDirectUpload && (
                  <label className="px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md">
                    {uploadingNew ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploadingNew
                        ? 'Uploading...'
                        : isWrapperContext
                        ? '+ Upload Wrapper to Library'
                        : '+ Upload to Library'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingNew}
                      onChange={handleDirectUploadToLibrary}
                      className="hidden"
                    />
                  </label>
                )}

                <button
                  type="button"
                  onClick={loadAssets}
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 cursor-pointer"
                  title="Refresh Library"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loading ? 'animate-spin text-[#fe9a00]' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5">
                <select
                  value={activeCategory}
                  onChange={e => setActiveCategory(e.target.value as any)}
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer focus:border-[#fe9a00] outline-none"
                >
                  <option value="all">All Saved Categories ({assets.length})</option>
                  {GRAPHIC_ASSET_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} ({assets.filter(a => a.category === cat.id).length})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-7 relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search wrapper or graphic title..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-[260px]">
              {filtered.length === 0 ? (
                <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-zinc-800 rounded-2xl p-6">
                  <FolderOpen className="w-8 h-8 text-zinc-600 mb-2" />
                  <p className="text-xs font-black uppercase tracking-widest text-zinc-300">
                    {activeCategory === 'foil_wrapper'
                      ? 'No Saved Foil Wrappers Found Yet'
                      : activeCategory === 'all'
                      ? 'No Graphics Saved in Library Yet'
                      : 'No Graphics in This Category Yet'}
                  </p>
                  <p className="text-[11px] text-zinc-500 font-bold mt-1 max-w-md">
                    Click &ldquo;+ Upload Wrapper to Library&rdquo; in the top-right corner once, and it will stay here permanently for future packs &amp; Hype Boxes!
                  </p>
                  {activeCategory !== 'all' && assets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="mt-3 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/40 text-[10px] font-black uppercase tracking-widest cursor-pointer"
                    >
                      Show All ({assets.length}) Saved Assets
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={`grid gap-3 ${
                    activeCategory === 'foil_wrapper'
                      ? 'grid-cols-2 sm:grid-cols-4'
                      : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {filtered.map(asset => {
                    const isSelected =
                      Boolean(cleanCurrentUrl) &&
                      cleanCurrentUrl === stripWrapperHash(asset.image_url);
                    const catLabel =
                      GRAPHIC_ASSET_CATEGORIES.find(c => c.id === asset.category)?.label ||
                      asset.category;
                    const isWrapper = asset.category === 'foil_wrapper';

                    return (
                      <div
                        key={asset.id}
                        onClick={() => {
                          onSelect(asset.image_url, asset);
                          setIsOpen(false);
                        }}
                        className={`group relative bg-black rounded-2xl overflow-hidden border-2 cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-emerald-400 ring-2 ring-emerald-400/30'
                            : 'border-zinc-800 hover:border-[#fe9a00]'
                        }`}
                      >
                        <div
                          className={`${
                            isWrapper ? 'aspect-[2.4/3.4]' : 'aspect-video'
                          } bg-zinc-900 relative flex items-center justify-center overflow-hidden p-2`}
                        >
                          <img
                            src={asset.image_url}
                            alt={asset.title}
                            loading="lazy"
                            className="max-w-full max-h-full object-contain rounded group-hover:scale-105 transition-transform"
                          />
                          {asset.width && asset.height && (
                            <span className="absolute bottom-1.5 right-1.5 bg-black/85 border border-zinc-700 text-[#fe9a00] text-[8px] font-mono font-bold px-1.5 py-0.5 rounded">
                              {asset.width}×{asset.height}
                            </span>
                          )}
                          {isSelected && (
                            <span className="absolute top-1.5 left-1.5 bg-emerald-400 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" /> Selected
                            </span>
                          )}
                          {!asset.is_discovered && (
                            <button
                              type="button"
                              onClick={e => handleDelete(asset, e)}
                              className="absolute top-1.5 right-1.5 p-1 rounded bg-black/80 text-zinc-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title="Delete from library"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="p-2.5 border-t border-zinc-900 bg-zinc-950">
                          <p className="text-[11px] font-black text-white truncate">
                            {asset.title}
                          </p>
                          <p className="text-[9px] font-bold text-[#fe9a00] uppercase tracking-wider truncate mt-0.5">
                            {asset.is_discovered ? 'Vault Wrapper' : catLabel}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
```

## File: src/AmCommandCenter/TradingCardMaker.tsx
```typescript
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Trash2,
  Edit3,
  Package,
  Play,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  Move,
  Sparkles,
  Eye,
  EyeOff,
  RotateCcw,
  Layers,
  Copy,
  Crop,
  Upload,
  FolderOpen,
  Rocket,
  Loader2,
  CheckCircle2,
  Maximize2,
  Plus,
  Bookmark,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Flame,
  Gift,
  Search,
  X,
  AlertTriangle,
  Wand2,
  ListOrdered,
  Info,
  Zap
} from 'lucide-react';
import { supabase } from '../supabase';
import {
  uploadOptimizedAsset,
  extractDroppedFilesRecursive,
  wrapFileListWithPaths,
  type ExtractedUploadFile
} from '../Components/UploadTools';
import { useSeriesData } from '../userSeriesData';
import {
  CollectablesDeployModal,
  type VaultDeployTarget
} from './CollectablesDeployModal';
import {
  GraphicAssetLibraryPicker,
  saveGraphicAssetRecord
} from '../Components/GraphicAssetLibraryPicker';
import {
  MarvelSnap3DCard,
  TradingCardPackOpener,
  FoilPackWrapperVisual,
  SLEEK_BG_PRESETS,
  RARITY_GLOW_PRESETS,
  ULTRA_AURA_COLOR_PRESETS,
  FOIL_STAMP_STYLES,
  CARD_BRAND_LOGO_PRESETS,
  CARD_NAME_FONTS,
  parseWrapperUrlCrop,
  buildWrapperUrlWithCrop,
  normalizeRarity,
  computeUnifiedStackOrder,
  type CardRarity,
  type RarityGlowId,
  type UltraAuraColorId,
  type FoilStampStyle,
  type TradingCardItem,
  type CardLayerItem,
  type CardTitleConfig,
  type WrapperCropConfig
} from '../Components/TradingCardPackOpener';

const DEFAULT_WRAPPER_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const DEFAULT_TARGET_SET_SIZE = 50;
const BOOSTER_WRAPPER_DRAFT_KEY = 'am_booster_wrapper_draft';
const CARD_TEMPLATES_STORAGE_KEY = 'am_trading_card_templates_v1';
const UNASSIGNED_VAULT_SET_LABEL = 'Unassigned Vault';

const ALL_RARITIES: CardRarity[] = ['common', 'rare', 'ultra_rare'];
const RARITY_SORT_RANK: Record<CardRarity, number> = {
  common: 0,
  rare: 1,
  ultra_rare: 2
};

const normalizeSetKey = (s?: string | null): string =>
  String(s || UNASSIGNED_VAULT_SET_LABEL)
    .trim()
    .toLowerCase();

const padCardNumber = (n: number): string => String(Math.max(1, n)).padStart(3, '0');

const isoToLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const buildFutureLocalInput = (daysFromNow: number): string => {
  const d = new Date(Date.now() + daysFromNow * 86400 * 1000);
  d.setHours(23, 59, 0, 0);
  return isoToLocalInput(d.toISOString());
};

const resolvePackTargetSize = (packLike: any, activeCardCount = 0): number => {
  const rawTarget = Number(
    packLike?.target_set_size ??
      packLike?.set_total ??
      packLike?.book_config?.target_set_size ??
      DEFAULT_TARGET_SET_SIZE
  );
  const cleanTarget =
    Number.isFinite(rawTarget) && rawTarget > 0 ? Math.round(rawTarget) : DEFAULT_TARGET_SET_SIZE;
  return Math.max(activeCardCount, cleanTarget);
};

const broadcastCollectablesSync = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('tradingCardsUpdated'));
  window.dispatchEvent(new Event('tradingCardPacksUpdated'));
  window.dispatchEvent(new Event('vaultUpdated'));
  window.dispatchEvent(new Event('storeCatalogUpdated'));
  window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
};

export const buildDynamicPackSlotBreakdown = (opts: {
  cardsPerPack: number;
  slot3RareOdds: number;
  slot4UltraOdds: number;
  pinnedClimaxTitle?: string | null;
}): { slotLabel: string; oddsLabel: string; toneClass: string }[] => {
  const count = Math.max(1, Math.round(Number(opts.cardsPerPack) || 4));
  const s3Rare = Math.max(0, Math.min(100, Number(opts.slot3RareOdds ?? 20)));
  const s4Ultra = Math.max(0, Math.min(100, Number(opts.slot4UltraOdds ?? 15)));
  const pinned = opts.pinnedClimaxTitle?.trim() || '';

  if (count === 1) {
    return [
      {
        slotLabel: 'Slot 1 (Climax Hit)',
        oddsLabel: pinned
          ? `Guaranteed ${pinned}`
          : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`,
        toneClass: 'text-yellow-300'
      }
    ];
  }

  if (count === 2) {
    return [
      {
        slotLabel: 'Slot 1 (Base)',
        oddsLabel: '100% Common',
        toneClass: 'text-sky-300'
      },
      {
        slotLabel: 'Slot 2 (Climax Hit)',
        oddsLabel: pinned
          ? `Guaranteed ${pinned}`
          : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`,
        toneClass: 'text-yellow-300'
      }
    ];
  }

  const baseEndSlot = count - 2;
  const flexSlot = count - 1;
  const climaxSlot = count;

  return [
    {
      slotLabel:
        baseEndSlot === 1
          ? 'Slot 1 (Base)'
          : `Slots 1–${baseEndSlot} (Base)`,
      oddsLabel: '100% Common',
      toneClass: 'text-sky-300'
    },
    {
      slotLabel: `Slot ${flexSlot} (Flex Bonus)`,
      oddsLabel: `${100 - s3Rare}% Common / ${s3Rare}% Rare`,
      toneClass: 'text-purple-300'
    },
    {
      slotLabel: `Slot ${climaxSlot} (Climax Hit)`,
      oddsLabel: pinned
        ? `Guaranteed ${pinned}`
        : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`,
      toneClass: 'text-yellow-300'
    }
  ];
};

type BulkRarityMode =
  | 'common_and_rare'
  | 'ultra_only'
  | 'all_three'
  | 'common_only'
  | 'rare_only';

interface BulkLayerItem {
  id: string;
  name: string;
  file: File;
  preview: string;
}

interface BulkCardDraftGroup {
  key: string;
  displayName: string;
  seriesSlug: string;
  rarityMode: BulkRarityMode;
  layers: BulkLayerItem[];
  status: 'pending' | 'uploading' | 'done' | 'error';
  errorMsg?: string;
}

interface CardLayoutTemplate {
  id: string;
  name: string;
  createdAt: string;
  enabledTiers: Record<CardRarity, boolean>;
  layerSlots: {
    x: number;
    y: number;
    scale: number;
    depth: number;
    break_frame?: 'auto' | 'always' | 'inside';
    shadow_enabled?: boolean;
    shadow_strength?: number;
    aura_enabled?: boolean;
    aura_color?: string;
    aura_strength?: number;
  }[];
  stackPattern: string[];
  titleConfig: Omit<CardTitleConfig, 'text' | 'series_logo_url' | 'stack_order'>;
}

interface DeleteChallengeTarget {
  kind: 'card' | 'pack';
  id: string;
  title: string;
  subtitle: string;
  rawRow: any;
}

interface VaultCharacterFamilyGroup {
  familyKey: string;
  characterName: string;
  seriesTitle: string;
  seriesSlug: string;
  previewImg: string;
  variantsByRarity: Partial<Record<CardRarity, any>>;
  allVariants: any[];
  pairIds: string[];
  allIds: string[];
}

const readSavedTemplates = (): CardLayoutTemplate[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CARD_TEMPLATES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeSavedTemplates = (list: CardLayoutTemplate[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CARD_TEMPLATES_STORAGE_KEY, JSON.stringify(list));
  } catch {}
};

const applyTemplateToCardData = (
  tpl: CardLayoutTemplate,
  existingLayers: CardLayerItem[],
  existingTitleCfg: CardTitleConfig,
  targetRarity?: CardRarity
): { layers: CardLayerItem[]; titleConfig: CardTitleConfig } => {
  const updatedLayers: CardLayerItem[] = existingLayers.map((l, idx) => {
    const slot = tpl.layerSlots[idx];
    if (!slot) return { ...l };
    return {
      ...l,
      x: slot.x,
      y: slot.y,
      scale: slot.scale,
      depth: slot.depth,
      break_frame: slot.break_frame || 'inside',
      shadow_enabled: slot.shadow_enabled,
      shadow_strength: slot.shadow_strength,
      aura_enabled: slot.aura_enabled ?? l.aura_enabled,
      aura_color: slot.aura_color ?? l.aura_color,
      aura_strength: slot.aura_strength ?? l.aura_strength
    };
  });

  const mappedOrder: string[] = [];
  tpl.stackPattern.forEach(token => {
    if (token.startsWith('slot_')) {
      const sIdx = Number(token.replace('slot_', ''));
      if (!isNaN(sIdx) && updatedLayers[sIdx]) {
        mappedOrder.push(updatedLayers[sIdx].id);
      }
    } else if (token === 'title' || token === 'series_logo' || token === 'foil_stamp') {
      mappedOrder.push(token);
    }
  });

  const finalOrder = computeUnifiedStackOrder(updatedLayers, mappedOrder);
  const isUltra = targetRarity ? targetRarity === 'ultra_rare' : undefined;

  const updatedTitleCfg: CardTitleConfig = {
    ...existingTitleCfg,
    ...tpl.titleConfig,
    ...(isUltra === false
      ? {
          ultra_aura_enabled: false,
          foil_mode: 'off'
        }
      : isUltra === true
      ? {
          ultra_aura_enabled: tpl.titleConfig.ultra_aura_enabled ?? true,
          foil_mode: tpl.titleConfig.foil_mode === 'off' ? 'off' : 'on'
        }
      : {}),
    text: existingTitleCfg.text,
    series_logo_url: existingTitleCfg.series_logo_url,
    stack_order: finalOrder
  };

  return { layers: updatedLayers, titleConfig: updatedTitleCfg };
};

const getBulkLayerSlotMeta = (index: number) => {
  const palette = [
    { borderClass: 'border-amber-500/60', textClass: 'text-amber-300' },
    { borderClass: 'border-cyan-500/60', textClass: 'text-cyan-300' },
    { borderClass: 'border-emerald-500/60', textClass: 'text-emerald-300' },
    { borderClass: 'border-purple-500/60', textClass: 'text-purple-300' }
  ];
  const style = palette[index % palette.length];
  return {
    label: String(index + 1),
    borderClass: style.borderClass,
    textClass: style.textClass,
    fitClass: index === 0 ? 'object-cover' : 'object-contain'
  };
};

const prettifyCardName = (rawKey: string): string =>
  rawKey
    .replace(/__ULTRA$/i, '')
    .replace(/\b(ultra|chase)\b/gi, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());

const inspectFileTransparencyRatio = (file: File): Promise<number> =>
  new Promise(resolve => {
    if (/\.jpe?g$/i.test(file.name)) {
      resolve(0);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = 48;
        const h = 64;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(0);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        let transparentPixels = 0;
        const total = w * h;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 220) transparentPixels++;
        }
        URL.revokeObjectURL(url);
        resolve(transparentPixels / total);
      } catch {
        URL.revokeObjectURL(url);
        resolve(0);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    img.src = url;
  });

const buildDefaultTitleConfigForRarity = (rarity: CardRarity): CardTitleConfig => ({
  text: '',
  show_text: true,
  x: 82,
  y: 50,
  scale: 100,
  fill_color: '#ffffff',
  name_blend_mode: 'overlay',
  name_direction: 'up',
  name_opacity: 85,
  name_font_id: 'anton',
  title_shadow_enabled: true,
  title_shadow_strength: 75,
  title_depth: 14,
  rarity_glow_id: 'auto',
  rarity_glow_strength: rarity === 'ultra_rare' ? 90 : rarity === 'rare' ? 75 : 30,
  ultra_aura_enabled: rarity === 'ultra_rare',
  ultra_aura_intensity: 85,
  ultra_aura_color: 'gold',
  foil_mode: rarity === 'ultra_rare' ? 'on' : 'off',
  foil_intensity: 65,
  hide_base_bg: true,
  foil_stamp_enabled: true,
  foil_stamp_style: 'none',
  foil_stamp_logo_id: 'saturday_am',
  foil_stamp_x: 84,
  foil_stamp_y: 92,
  foil_stamp_scale: 100,
  foil_stamp_depth: 16,
  stamp_glow_size: 0,
  stamp_shadow_size: 6,
  series_logo_url: '',
  show_series_logo: false,
  logo_x: 22,
  logo_y: 12,
  logo_scale: 100,
  logo_depth: 16,
  series_logo_glow_enabled: false,
  series_logo_glow_size: 8,
  series_logo_glow_color: '#ffffff',
  series_logo_shadow_enabled: true,
  series_logo_shadow_size: 6,
  stack_order: ['title', 'series_logo', 'foil_stamp'],
  set_total: padCardNumber(DEFAULT_TARGET_SET_SIZE),
  art_vibrancy: 112,
  bg_preset_id: SLEEK_BG_PRESETS[0].id
});

interface RarityTierDraft {
  existingId: string | null;
  preservedSetName: string | null;
  preservedCardNumber: string | null;
  bgImageUrl: string;
  bgZoom: number;
  layers: CardLayerItem[];
  titleConfig: CardTitleConfig;
}

const cloneLayers = (list: CardLayerItem[]): CardLayerItem[] => list.map(l => ({ ...l }));

const cloneTitleConfig = (cfg: CardTitleConfig): CardTitleConfig => ({
  ...cfg,
  stack_order: Array.isArray(cfg.stack_order)
    ? [...cfg.stack_order]
    : ['title', 'series_logo', 'foil_stamp']
});

const createFreshDraft = (rarity: CardRarity): RarityTierDraft => ({
  existingId: null,
  preservedSetName: null,
  preservedCardNumber: null,
  bgImageUrl: SLEEK_BG_PRESETS[0].url,
  bgZoom: 104,
  layers: [],
  titleConfig: buildDefaultTitleConfigForRarity(rarity)
});

export const TradingCardMaker: React.FC<{
  Dropzone: any;
  setIsDirty?: (v: boolean) => void;
}> = ({ Dropzone, setIsDirty }) => {
  const { seriesList = [] } = useSeriesData();
  const [subView, setSubView] = useState<'cards' | 'packs'>('cards');
  const [cards, setCards] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [savingWrapper, setSavingWrapper] = useState(false);
  const [deployTarget, setDeployTarget] = useState<VaultDeployTarget | null>(null);

  const [deleteChallenge, setDeleteChallenge] = useState<DeleteChallengeTarget | null>(null);
  const [deleteChallengeInput, setDeleteChallengeInput] = useState<string>('');
  const [deletingBusy, setDeletingBusy] = useState<boolean>(false);

  const simOwnedIdsRef = useRef<Set<string>>(new Set());

  const [showBulkDrawer, setShowBulkDrawer] = useState(false);
  const [bulkQueue, setBulkQueue] = useState<BulkCardDraftGroup[]>([]);
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkProgressText, setBulkProgressText] = useState('');
  const [bulkDragging, setBulkDragging] = useState(false);
  const [bulkGroupMode, setBulkGroupMode] = useState<'auto' | 'folder' | 'filename'>('auto');
  const [bulkImportSummary, setBulkImportSummary] = useState('');
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkFolderInputRef = useRef<HTMLInputElement | null>(null);
  const [draggingLayer, setDraggingLayer] = useState<{
    rowIdx: number;
    layerIdx: number;
  } | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<{
    rowIdx: number;
    layerIdx: number | null;
  } | null>(null);

  const [templates, setTemplates] = useState<CardLayoutTemplate[]>(() => readSavedTemplates());
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [newTemplateName, setNewTemplateName] = useState<string>('');
  const [selectedVaultCardIds, setSelectedVaultCardIds] = useState<string[]>([]);
  const [applyingBatchTemplate, setApplyingBatchTemplate] = useState(false);
  const [vaultSearchQuery, setVaultSearchQuery] = useState<string>('');

  const [previewMode, setPreviewMode] = useState<'drag' | 'tilt'>('drag');
  const [activeTargetId, setActiveTargetId] = useState<string>('title');
  const [expandedLayerId, setExpandedLayerId] = useState<string | null>('title');

  const [saveMode, setSaveMode] = useState<'set' | 'single'>('set');
  const [independentTiers, setIndependentTiers] = useState<boolean>(true);
  const [enabledTiers, setEnabledTiers] = useState<Record<CardRarity, boolean>>({
    common: true,
    rare: true,
    ultra_rare: false
  });
  const [tierDrafts, setTierDrafts] = useState<Record<CardRarity, RarityTierDraft>>(() => ({
    common: createFreshDraft('common'),
    rare: createFreshDraft('rare'),
    ultra_rare: createFreshDraft('ultra_rare')
  }));

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardName, setCardName] = useState('');
  const [seriesSlug, setSeriesSlug] = useState('');
  const [rarity, setRarity] = useState<CardRarity>('rare');
  const [bgImageUrl, setBgImageUrl] = useState(SLEEK_BG_PRESETS[0].url);
  const [bgZoom, setBgZoom] = useState<number>(104);
  const [layers, setLayers] = useState<CardLayerItem[]>([]);
  const [titleConfig, setTitleConfig] = useState<CardTitleConfig>(() =>
    buildDefaultTitleConfigForRarity('rare')
  );

  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [poolSearchQuery, setPoolSearchQuery] = useState<string>('');
  const [poolFilterMode, setPoolFilterMode] = useState<'all' | 'unassigned' | 'selected'>('all');
  const [wrapperCleanUrl, setWrapperCleanUrl] = useState<string>(DEFAULT_WRAPPER_URL);
  const [wrapperCrop, setWrapperCrop] = useState<WrapperCropConfig>({
    x: 50,
    y: 50,
    zoom: 100,
    sheen: true,
    ripY: 15
  });

  const [packForm, setPackForm] = useState({
    title: 'Saturday AM Manga Set',
    description:
      'Collect full-bleed 3D manga cards! Includes Rare+ Climax Slot, Ultra Rare Pity, and 1x Wildcard Dupe Action.',
    cards_per_pack: 4,
    target_set_size: DEFAULT_TARGET_SET_SIZE,
    slot3_rare_odds: 20,
    slot4_ultra_odds: 15,
    pinned_slot4_card_id: '' as string,
    counts_toward_pity: true,
    featured_rate_up_enabled: false,
    pity_threshold: 10,
    dupe_hypes_common: 0,
    dupe_hypes_rare: 1,
    dupe_hypes_ultra: 2,
    launch_boost_enabled: false,
    launch_boost_until_local: '' as string,
    launch_slot3_rare_odds: 35,
    launch_slot4_ultra_odds: 25,
    card_pool_ids: [] as string[]
  });

  const [giftPackTarget, setGiftPackTarget] = useState<any | null>(null);
  const [giftUserSearch, setGiftUserSearch] = useState('');
  const [giftFoundUsers, setGiftFoundUsers] = useState<any[]>([]);
  const [giftSelectedUser, setGiftSelectedUser] = useState<any | null>(null);
  const [giftNote, setGiftNote] = useState(
    'Special Gift Pack from Saturday AM! Head to your Profile to slash it open.'
  );
  const [giftSending, setGiftSending] = useState(false);

  const [testRipPack, setTestRipPack] = useState<{
    title: string;
    wrapper: string;
    pulls: TradingCardItem[];
    pool: TradingCardItem[];
    slot3RareOdds: number;
    slot4UltraOdds: number;
    pinnedSlot4Title: string | null;
    pityThreshold: number;
    dupeHypesCommon: number;
    dupeHypesRare: number;
    dupeHypesUltra: number;
  } | null>(null);

  const fetchAll = useCallback(async () => {
    const [{ data: cData }, { data: pData }] = await Promise.all([
      supabase.from('trading_cards').select('*').order('created_at', { ascending: false }),
      supabase.from('trading_card_packs').select('*').order('created_at', { ascending: false })
    ]);
    if (cData) setCards(cData);
    if (pData) {
      setPacks(pData);
      if (pData.length > 0 && pData[0].wrapper_image_url) {
        setWrapperCleanUrl(prev => {
          if (prev === DEFAULT_WRAPPER_URL) {
            const draftUrl =
              typeof window !== 'undefined'
                ? localStorage.getItem(BOOSTER_WRAPPER_DRAFT_KEY) || ''
                : '';
            const sourceUrl = draftUrl || pData[0].wrapper_image_url;
            const parsed = parseWrapperUrlCrop(sourceUrl);
            setWrapperCrop(parsed.crop);
            return parsed.cleanUrl || DEFAULT_WRAPPER_URL;
          }
          return prev;
        });
      }
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const onExternalSync = () => {
      fetchAll();
    };
    window.addEventListener('vaultUpdated', onExternalSync);
    window.addEventListener('storeCatalogUpdated', onExternalSync);
    return () => {
      window.removeEventListener('vaultUpdated', onExternalSync);
      window.removeEventListener('storeCatalogUpdated', onExternalSync);
    };
  }, [fetchAll]);

  const cardByIdMap = useMemo(() => {
    const m = new Map<string, any>();
    cards.forEach(c => m.set(String(c.id), c));
    return m;
  }, [cards]);

  const packMembershipByCardId = useMemo(() => {
    const membership = new Map<string, string[]>();
    packs.forEach(pk => {
      const explicitIds = Array.isArray(pk.card_pool_ids)
        ? pk.card_pool_ids.map((id: any) => String(id))
        : [];
      if (explicitIds.length > 0) {
        explicitIds.forEach((cid: string) => {
          const list = membership.get(cid) || [];
          list.push(pk.title || pk.set_name || 'Booster Pack');
          membership.set(cid, list);
        });
      } else if (pk.set_name) {
        const targetNorm = normalizeSetKey(pk.set_name);
        cards.forEach(c => {
          if (normalizeSetKey(c.set_name) === targetNorm) {
            const cid = String(c.id);
            const list = membership.get(cid) || [];
            list.push(pk.title || pk.set_name);
            membership.set(cid, list);
          }
        });
      }
    });
    return membership;
  }, [packs, cards]);

  const vaultCharacterFamilies = useMemo<VaultCharacterFamilyGroup[]>(() => {
    const groups = new Map<string, VaultCharacterFamilyGroup>();
    const liveCards = cards.filter(c => c.is_active !== false && !c.is_secret_preview);

    liveCards.forEach(c => {
      const charName = String(c.name || 'Character').trim();
      const sSlug = String(c.series_slug || '').trim().toLowerCase();
      const sTitle = String(c.series_title || 'SATURDAY AM').trim();
      const famKey = `${charName.toLowerCase()}::${sSlug || sTitle.toLowerCase()}`;
      const normR = normalizeRarity(c.rarity);

      if (!groups.has(famKey)) {
        groups.set(famKey, {
          familyKey: famKey,
          characterName: charName,
          seriesTitle: sTitle,
          seriesSlug: c.series_slug || '',
          previewImg: c.popout_layer_url || c.front_image_url || '',
          variantsByRarity: {},
          allVariants: [],
          pairIds: [],
          allIds: []
        });
      }

      const g = groups.get(famKey)!;
      g.allVariants.push(c);
      if (!g.variantsByRarity[normR]) {
        g.variantsByRarity[normR] = c;
      }
      if (!g.previewImg && (c.popout_layer_url || c.front_image_url)) {
        g.previewImg = c.popout_layer_url || c.front_image_url;
      }
    });

    return Array.from(groups.values())
      .map(g => {
        const sortedVariants = [...g.allVariants].sort(
          (a, b) =>
            RARITY_SORT_RANK[normalizeRarity(a.rarity)] -
            RARITY_SORT_RANK[normalizeRarity(b.rarity)]
        );
        const allIds = sortedVariants.map(v => String(v.id));
        const commonRareIds = sortedVariants
          .filter(v => {
            const r = normalizeRarity(v.rarity);
            return r === 'common' || r === 'rare';
          })
          .map(v => String(v.id));

        return {
          ...g,
          allVariants: sortedVariants,
          allIds,
          pairIds: commonRareIds.length > 0 ? commonRareIds : allIds
        };
      })
      .sort((a, b) => a.characterName.localeCompare(b.characterName));
  }, [cards]);

  const resolvePackPool = useCallback(
    (packLike: { set_name?: string; title?: string; card_pool_ids?: any[] }) => {
      const liveCards = cards.filter(c => c.is_active !== false && !c.is_secret_preview);
      const validCardMap = new Map<string, any>(liveCards.map(c => [String(c.id), c]));
      const rawIds = Array.isArray(packLike.card_pool_ids)
        ? packLike.card_pool_ids.map(id => String(id))
        : [];
      const validExplicitCards = rawIds.map(id => validCardMap.get(id)).filter(Boolean);

      const targetSetNorm = normalizeSetKey(packLike.set_name || packLike.title);
      const setMatchedCards = [...liveCards]
        .filter(c => normalizeSetKey(c.set_name) === targetSetNorm)
        .sort((a, b) =>
          String(a.card_number || '999').localeCompare(String(b.card_number || '999'), undefined, {
            numeric: true
          })
        );

      const effectiveCards =
        validExplicitCards.length > 0 ? validExplicitCards : setMatchedCards;

      const counts = {
        common: effectiveCards.filter(c => normalizeRarity(c.rarity) === 'common').length,
        rare: effectiveCards.filter(c => normalizeRarity(c.rarity) === 'rare').length,
        ultra_rare: effectiveCards.filter(c => normalizeRarity(c.rarity) === 'ultra_rare').length
      };

      return {
        effectiveCards,
        validExplicitIds: validExplicitCards.map(c => String(c.id)),
        counts
      };
    },
    [cards]
  );

  const requestDeleteCardChallenge = (cardRow: any) => {
    const normR = normalizeRarity(cardRow.rarity).replace('_', ' ').toUpperCase();
    const inPacks = packMembershipByCardId.get(String(cardRow.id)) || [];
    setDeleteChallengeInput('');
    setDeleteChallenge({
      kind: 'card',
      id: String(cardRow.id),
      title: `${cardRow.name} (${normR})`,
      subtitle:
        inPacks.length > 0
          ? `Currently assigned to: ${inPacks.join(', ')}. Deleting removes it from the Vault and those Booster Packs.`
          : 'Vault Card — permanently removes this 3D card variant from the database.',
      rawRow: cardRow
    });
  };

  const requestDeletePackChallenge = (packRow: any) => {
    setDeleteChallengeInput('');
    setDeleteChallenge({
      kind: 'pack',
      id: String(packRow.id),
      title: packRow.title || 'Booster Pack',
      subtitle:
        'Deletes this Booster Pack configuration (the 3D cards inside remain safely in your Card Studio Vault).',
      rawRow: packRow
    });
  };

  const handleConfirmDeleteChallenge = async () => {
    if (!deleteChallenge) return;
    if (deleteChallengeInput.trim().toUpperCase() !== 'DELETE') return;

    setDeletingBusy(true);
    try {
      if (deleteChallenge.kind === 'card') {
        const targetId = deleteChallenge.id;
        const { error } = await supabase.from('trading_cards').delete().eq('id', targetId);
        if (error) throw error;

        const packsReferencingCard = packs.filter(
          pk =>
            Array.isArray(pk.card_pool_ids) &&
            pk.card_pool_ids.map((x: any) => String(x)).includes(targetId)
        );

        if (packsReferencingCard.length > 0) {
          await Promise.all(
            packsReferencingCard.map(pk => {
              const cleaned = pk.card_pool_ids
                .map((x: any) => String(x))
                .filter((id: string) => id !== targetId);
              return supabase
                .from('trading_card_packs')
                .update({ card_pool_ids: cleaned })
                .eq('id', pk.id);
            })
          );
        }

        setSelectedVaultCardIds(prev => prev.filter(id => id !== targetId));
        setPackForm(prev => ({
          ...prev,
          card_pool_ids: prev.card_pool_ids.filter(id => id !== targetId),
          pinned_slot4_card_id:
            prev.pinned_slot4_card_id === targetId ? '' : prev.pinned_slot4_card_id
        }));
      } else {
        const { error } = await supabase
          .from('trading_card_packs')
          .delete()
          .eq('id', deleteChallenge.id);
        if (error) throw error;
        if (editingPackId === deleteChallenge.id) {
          setEditingPackId(null);
        }
      }

      setDeleteChallenge(null);
      setDeleteChallengeInput('');
      await fetchAll();
      broadcastCollectablesSync();
    } catch (err: any) {
      alert('Delete failed: ' + err.message);
    } finally {
      setDeletingBusy(false);
    }
  };
  const handleToggleLayerTab = (itemId: string) => {
    setActiveTargetId(itemId);
    setPreviewMode('drag');
    setExpandedLayerId(prev => (prev === itemId ? null : itemId));
  };

  const handleSaveAsTemplate = () => {
    const cleanName =
      newTemplateName.trim() ||
      window
        .prompt('Name this Card Layout Template:', `${cardName || 'Standard'} Layout`)
        ?.trim() ||
      '';
    if (!cleanName) return;

    const curStack = computeUnifiedStackOrder(layers, titleConfig.stack_order);
    const stackPattern = curStack.map(id => {
      const idx = layers.findIndex(l => l.id === id);
      return idx >= 0 ? `slot_${idx}` : id;
    });

    const { text: _t, series_logo_url: _s, stack_order: _o, ...restTitleCfg } = titleConfig;

    const tpl: CardLayoutTemplate = {
      id: `tpl_${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toISOString(),
      enabledTiers: { ...enabledTiers },
      layerSlots: layers.map(l => ({
        x: l.x,
        y: l.y,
        scale: l.scale,
        depth: l.depth,
        break_frame: l.break_frame || 'inside',
        shadow_enabled: l.shadow_enabled,
        shadow_strength: l.shadow_strength,
        aura_enabled: l.aura_enabled,
        aura_color: l.aura_color,
        aura_strength: l.aura_strength
      })),
      stackPattern,
      titleConfig: restTitleCfg
    };

    const nextList = [
      tpl,
      ...templates.filter(t => t.name.toLowerCase() !== cleanName.toLowerCase())
    ];
    setTemplates(nextList);
    writeSavedTemplates(nextList);
    setSelectedTemplateId(tpl.id);
    setNewTemplateName('');
    alert(`Saved layout template "${cleanName}"!`);
  };

  const handleDeleteTemplate = (tplId: string) => {
    const nextList = templates.filter(t => t.id !== tplId);
    setTemplates(nextList);
    writeSavedTemplates(nextList);
    if (selectedTemplateId === tplId) setSelectedTemplateId('');
  };

  const handleApplyTemplateToCurrent = (tplId: string) => {
    const tpl = templates.find(t => t.id === tplId);
    if (!tpl) return alert('Select a saved template first.');
    const applied = applyTemplateToCardData(tpl, layers, titleConfig, rarity);
    setLayers(applied.layers);
    setTitleConfig(applied.titleConfig);
    if (tpl.enabledTiers) {
      setEnabledTiers({ ...tpl.enabledTiers });
      if (!tpl.enabledTiers[rarity]) {
        const firstOn = ALL_RARITIES.find(r => tpl.enabledTiers[r]);
        if (firstOn) setRarity(firstOn);
      }
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleApplyTemplateToSelectedVaultCards = async () => {
    const tpl = templates.find(t => t.id === selectedTemplateId);
    if (!tpl) return alert('Select a saved template first.');
    if (selectedVaultCardIds.length === 0) return alert('Select at least one Vault card first.');

    setApplyingBatchTemplate(true);
    try {
      const targets = cards.filter(c => selectedVaultCardIds.includes(String(c.id)));
      await Promise.all(
        targets.map(async cardRow => {
          const cardR = normalizeRarity(cardRow.rarity);
          const existingLayers: CardLayerItem[] = Array.isArray(cardRow.layers)
            ? cardRow.layers
            : [];
          const existingCfg: CardTitleConfig = {
            ...buildDefaultTitleConfigForRarity(cardR),
            ...(cardRow.title_config || {})
          };
          const applied = applyTemplateToCardData(tpl, existingLayers, existingCfg, cardR);
          const { error } = await supabase
            .from('trading_cards')
            .update({
              layers: applied.layers,
              title_config: applied.titleConfig
            })
            .eq('id', cardRow.id);
          if (error) throw error;
        })
      );
      await fetchAll();
      broadcastCollectablesSync();
      setSelectedVaultCardIds([]);
      alert(`Applied template "${tpl.name}" to ${targets.length} Vault card(s)!`);
    } catch (err: any) {
      alert('Failed applying template: ' + err.message);
    } finally {
      setApplyingBatchTemplate(false);
    }
  };

  const handleBulkFilesSelected = async (incomingItems: ExtractedUploadFile[]) => {
    if (!incomingItems || incomingItems.length === 0) return;

    const incomingFiles = incomingItems.filter(
      item =>
        item.file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|gif|avif|jfif|bmp)$/i.test(item.file.name)
    );
    if (incomingFiles.length === 0) {
      setBulkImportSummary('No image files found in that selection.');
      return;
    }

    setShowBulkDrawer(true);

    const folderPathSet = new Set<string>();
    let maxPathDepth = 1;
    incomingFiles.forEach(({ file, relativePath }) => {
      const parts = String(relativePath || file.name)
        .replace(/\\/g, '/')
        .split('/')
        .filter(Boolean);
      if (parts.length > maxPathDepth) maxPathDepth = parts.length;
      if (parts.length >= 2) {
        folderPathSet.add(parts.slice(0, -1).join('/'));
      }
    });

    const useFolderGrouping =
      bulkGroupMode === 'folder' ||
      (bulkGroupMode === 'auto' && (folderPathSet.size >= 2 || maxPathDepth >= 3));

    const GENERIC_FILE_STEM_RE =
      /^(?:bg|background|back|char|character|cutout|main|mid|fg|foreground|front|fx|effects?|sparks?|layer|img|image|art|render|pose|card|panel|\d+)(?:[\s_-]*(?:bg|background|back|char|character|cutout|main|mid|fg|foreground|front|fx|effects?|sparks?|\d+))*$/i;

    const groupedIncoming = new Map<
      string,
      { rawBase: string; folderHint: string; files: File[] }
    >();

    incomingFiles.forEach(({ file, relativePath }) => {
      const noExt = file.name.replace(/\.[^/.]+$/, '').trim();
      const pathParts = String(relativePath || file.name)
        .replace(/\\/g, '/')
        .split('/')
        .filter(Boolean);
      const parentFolderPath = pathParts.length >= 2 ? pathParts.slice(0, -1).join('/') : '';
      const parentFolder = pathParts.length >= 2 ? pathParts[pathParts.length - 2].trim() : '';
      const ancestorHint = pathParts.length >= 2 ? pathParts.slice(0, -1).join(' ') : '';

      let baseKey = noExt;
      let normKey = '';

      if (useFolderGrouping && parentFolder) {
        baseKey = parentFolder;
        normKey = parentFolderPath.toLowerCase();
      } else {
        const suffixMatch = noExt.match(
          /^(.*?)(?:__|_|-|\s+|\()?(bg|background|back|char|character|cutout|main|mid|fg|foreground|front|fx|effects?|sparks?|layer[\s_-]*\d+|\d+)\)?$/i
        );
        if (suffixMatch && suffixMatch[1].trim().length >= 1) {
          baseKey = suffixMatch[1].replace(/[_\-\s]+$/, '').trim();
        }
        if (parentFolder && GENERIC_FILE_STEM_RE.test(baseKey)) {
          baseKey = parentFolder;
        }
        normKey = baseKey.toLowerCase();
      }

      if (!groupedIncoming.has(normKey)) {
        groupedIncoming.set(normKey, { rawBase: baseKey, folderHint: ancestorHint, files: [] });
      }
      const bucket = groupedIncoming.get(normKey)!;
      if (!bucket.folderHint && ancestorHint) bucket.folderHint = ancestorHint;
      bucket.files.push(file);
    });

    setBulkImportSummary(
      `Loaded ${incomingFiles.length} image(s) → ${groupedIncoming.size} character group(s) (${
        useFolderGrouping ? 'By Subfolder' : 'By Filename'
      }).`
    );

    const resolvedBuckets: { rawBase: string; folderHint: string; orderedFiles: File[] }[] = [];

    for (const bucket of groupedIncoming.values()) {
      const scored = await Promise.all(
        bucket.files.map(async f => ({
          file: f,
          alphaRatio: await inspectFileTransparencyRatio(f)
        }))
      );
      scored.sort((a, b) => {
        const aOpaque = a.alphaRatio < 0.05;
        const bOpaque = b.alphaRatio < 0.05;
        if (aOpaque !== bOpaque) return aOpaque ? -1 : 1;
        return a.file.name.localeCompare(b.file.name, undefined, { numeric: true });
      });

      resolvedBuckets.push({
        rawBase: bucket.rawBase,
        folderHint: bucket.folderHint,
        orderedFiles: scored.map(s => s.file)
      });
    }

    setBulkQueue(prev => {
      const map = new Map<string, BulkCardDraftGroup>();
      prev.forEach(item =>
        map.set(item.key.toLowerCase(), {
          ...item,
          layers: Array.isArray(item.layers) ? [...item.layers] : []
        })
      );

      const makeLayerItem = (file: File, seqIdx: number): BulkLayerItem => ({
        id: `layer_${Date.now()}_${seqIdx}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Layer ${seqIdx + 1}`,
        file,
        preview: URL.createObjectURL(file)
      });

      resolvedBuckets.forEach(b => {
        const normKey = b.rawBase.toLowerCase();
        const isUltraTagged = /__ultra|\bchase\b|\bultra\b/i.test(b.rawBase);

        if (!map.has(normKey)) {
          const pretty = prettifyCardName(b.rawBase) || b.rawBase;
          const matchText = `${pretty} ${b.folderHint}`.toLowerCase();
          const autoSeries = seriesList.find((s: any) => {
            const st = String(s.title || '').trim().toLowerCase();
            return Boolean(st) && matchText.includes(st);
          });

          map.set(normKey, {
            key: b.rawBase,
            displayName: pretty,
            seriesSlug: autoSeries?.slug || '',
            rarityMode: isUltraTagged ? 'ultra_only' : 'common_and_rare',
            layers: [],
            status: 'pending'
          });
        }

        const entry = map.get(normKey)!;
        b.orderedFiles.forEach(file => {
          entry.layers.push(makeLayerItem(file, entry.layers.length));
        });
      });

      return Array.from(map.values());
    });
  };

  const addLayerFilesToRow = (idx: number, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter(
      f => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|jfif|bmp)$/i.test(f.name)
    );
    if (valid.length === 0) return;
    setBulkQueue(prev =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const added: BulkLayerItem[] = valid.map((f, j) => ({
          id: `layer_${Date.now()}_${j}_${Math.random().toString(36).slice(2, 6)}`,
          name: `Layer ${row.layers.length + j + 1}`,
          file: f,
          preview: URL.createObjectURL(f)
        }));
        return { ...row, layers: [...row.layers, ...added] };
      })
    );
  };

  const removeBulkLayer = (rowIdx: number, layerId: string) => {
    setBulkQueue(prev =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const target = row.layers.find(l => l.id === layerId);
        if (target?.preview) {
          try {
            URL.revokeObjectURL(target.preview);
          } catch {}
        }
        return { ...row, layers: row.layers.filter(l => l.id !== layerId) };
      })
    );
  };

  const moveBulkLayer = (
    fromRowIdx: number,
    fromLayerIdx: number,
    toRowIdx: number,
    toLayerIdx: number | null
  ) => {
    setBulkQueue(prev => {
      const next = prev.map(row => ({ ...row, layers: [...row.layers] }));
      const sourceRow = next[fromRowIdx];
      const destRow = next[toRowIdx];
      if (!sourceRow || !destRow) return prev;
      if (fromLayerIdx < 0 || fromLayerIdx >= sourceRow.layers.length) return prev;

      const [moved] = sourceRow.layers.splice(fromLayerIdx, 1);
      if (!moved) return prev;

      if (toLayerIdx === null) {
        destRow.layers.push(moved);
      } else {
        const boundedTarget = Math.max(0, Math.min(toLayerIdx, destRow.layers.length));
        destRow.layers.splice(boundedTarget, 0, moved);
      }
      return next;
    });
  };

  const handleRunBulkVaultImport = async () => {
    const pendingItems = bulkQueue.filter(q => q.status !== 'done');
    if (pendingItems.length === 0) return alert('All queued cards have already been imported!');

    const activeTpl = templates.find(t => t.id === selectedTemplateId) || null;
    setBulkImporting(true);
    let createdTotal = 0;

    try {
      for (let i = 0; i < bulkQueue.length; i++) {
        const item = bulkQueue[i];
        if (item.status === 'done') continue;

        setBulkProgressText(
          `Uploading card ${i + 1} of ${bulkQueue.length}: ${item.displayName}...`
        );
        setBulkQueue(prev =>
          prev.map((x, idx) =>
            idx === i ? { ...x, status: 'uploading', errorMsg: undefined } : x
          )
        );

        try {
          const orderedLayers = Array.isArray(item.layers) ? item.layers : [];
          const uploadedUrls = await Promise.all(
            orderedLayers.map(layer => uploadOptimizedAsset(layer.file, 'trading-cards', 1400))
          );

          const resolvedBgUrl = uploadedUrls[0] || SLEEK_BG_PRESETS[0].url;
          const overlayItems = orderedLayers
            .map((meta, idx) => ({ meta, url: uploadedUrls[idx], originalIdx: idx }))
            .filter(entry => Boolean(entry.url));

          const baseBuiltLayers: CardLayerItem[] = overlayItems.map((entry, ovIdx) => ({
            id: `layer_${Date.now()}_${i}_${ovIdx + 1}`,
            name: `Layer ${ovIdx + 1}`,
            image_url: entry.url,
            x: 50,
            y: 50,
            scale: 104,
            depth: Math.min(60, ovIdx === 0 ? 0 : 18 + ovIdx * 10),
            hidden: false,
            break_frame: 'inside',
            shadow_enabled: ovIdx > 0,
            shadow_strength: ovIdx > 0 ? 65 : 0,
            aura_enabled: false,
            aura_color: '#ffffff',
            aura_strength: 45
          }));

          const firstOverlayUrl = overlayItems[0]?.url || null;
          const matchedSeries = seriesList.find((s: any) => s.slug === item.seriesSlug);

          const raritiesToCreate: CardRarity[] =
            item.rarityMode === 'common_and_rare'
              ? ['common', 'rare']
              : item.rarityMode === 'ultra_only'
              ? ['ultra_rare']
              : item.rarityMode === 'all_three'
              ? ['common', 'rare', 'ultra_rare']
              : item.rarityMode === 'rare_only'
              ? ['rare']
              : ['common'];

          const rowsToInsert = raritiesToCreate.map(tierRarity => {
            const baseTitleCfg: CardTitleConfig = {
              ...buildDefaultTitleConfigForRarity(tierRarity),
              text: item.displayName.trim(),
              series_logo_url: matchedSeries?.logo_url || '',
              stack_order: [
                baseBuiltLayers[0]?.id,
                'title',
                ...baseBuiltLayers.slice(1).map(l => l.id),
                'series_logo',
                'foil_stamp'
              ].filter(Boolean) as string[]
            };

            const applied = activeTpl
              ? applyTemplateToCardData(activeTpl, baseBuiltLayers, baseTitleCfg, tierRarity)
              : { layers: baseBuiltLayers, titleConfig: baseTitleCfg };

            return {
              name: item.displayName.trim() || 'Character',
              set_name: UNASSIGNED_VAULT_SET_LABEL,
              series_slug: item.seriesSlug || null,
              series_title: matchedSeries?.title || 'SATURDAY AM',
              rarity: tierRarity,
              card_number: '000',
              front_image_url: resolvedBgUrl,
              bg_zoom: 104,
              popout_layer_url: firstOverlayUrl,
              layers: applied.layers,
              title_config: applied.titleConfig,
              in_store: false,
              is_active: true
            };
          });

          const { error } = await supabase.from('trading_cards').insert(rowsToInsert);
          if (error) throw error;

          createdTotal += rowsToInsert.length;
          setBulkQueue(prev =>
            prev.map((x, idx) => (idx === i ? { ...x, status: 'done' } : x))
          );
        } catch (cardErr: any) {
          setBulkQueue(prev =>
            prev.map((x, idx) =>
              idx === i
                ? { ...x, status: 'error', errorMsg: cardErr.message || 'Upload failed' }
                : x
            )
          );
        }
      }

      await fetchAll();
      broadcastCollectablesSync();
      alert(
        `Batch Import Complete! Added ${createdTotal} 3D Trading Cards to your Vault. Head to "2. Booster Pack Builder" to add pairs to a pack and assign card numbers!`
      );
    } finally {
      setBulkImporting(false);
      setBulkProgressText('');
    }
  };

  const buildCurrentSnapshot = useCallback(
    (overrideExistingId?: string | null): RarityTierDraft => ({
      existingId:
        overrideExistingId !== undefined
          ? overrideExistingId
          : tierDrafts[rarity]?.existingId ?? editingCardId,
      preservedSetName: tierDrafts[rarity]?.preservedSetName ?? null,
      preservedCardNumber: tierDrafts[rarity]?.preservedCardNumber ?? null,
      bgImageUrl,
      bgZoom,
      layers: cloneLayers(layers),
      titleConfig: cloneTitleConfig(titleConfig)
    }),
    [tierDrafts, rarity, editingCardId, bgImageUrl, bgZoom, layers, titleConfig]
  );

  const handleSelectRarityTab = (nextRarity: CardRarity) => {
    if (nextRarity === rarity) return;

    const currentSnap = buildCurrentSnapshot();

    if (saveMode === 'set' && independentTiers) {
      const updatedDrafts: Record<CardRarity, RarityTierDraft> = {
        ...tierDrafts,
        [rarity]: currentSnap
      };
      setTierDrafts(updatedDrafts);

      const targetDraft = updatedDrafts[nextRarity];
      setBgImageUrl(targetDraft.bgImageUrl || SLEEK_BG_PRESETS[0].url);
      setBgZoom(targetDraft.bgZoom || 104);
      setLayers(cloneLayers(targetDraft.layers));
      setTitleConfig(cloneTitleConfig(targetDraft.titleConfig));
      setEditingCardId(targetDraft.existingId);
    } else {
      setTitleConfig(prev => ({
        ...prev,
        rarity_glow_strength:
          nextRarity === 'ultra_rare' ? 90 : nextRarity === 'rare' ? 75 : 30,
        ultra_aura_enabled:
          nextRarity === 'ultra_rare' ? prev.ultra_aura_enabled ?? true : false,
        foil_mode:
          nextRarity === 'ultra_rare'
            ? prev.foil_mode === 'off'
              ? 'off'
              : 'on'
            : 'off'
      }));
    }

    setRarity(nextRarity);
  };

  const applyCardTypePreset = (type: 'standard' | 'chase') => {
    setSaveMode('set');
    if (type === 'standard') {
      setEnabledTiers({ common: true, rare: true, ultra_rare: false });
      if (rarity === 'ultra_rare') handleSelectRarityTab('rare');
    } else {
      setEnabledTiers({ common: false, rare: false, ultra_rare: true });
      handleSelectRarityTab('ultra_rare');
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleToggleTierEnabled = (tierId: CardRarity) => {
    const isCurrentlyEnabled = enabledTiers[tierId];
    if (isCurrentlyEnabled) {
      const remaining = ALL_RARITIES.filter(r => r !== tierId && enabledTiers[r]);
      if (remaining.length === 0) {
        alert('At least one rarity must remain enabled.');
        return;
      }
      setEnabledTiers(prev => ({ ...prev, [tierId]: false }));
      if (rarity === tierId) {
        handleSelectRarityTab(remaining[0]);
      }
    } else {
      setEnabledTiers(prev => ({ ...prev, [tierId]: true }));
      handleSelectRarityTab(tierId);
    }
    if (setIsDirty) setIsDirty(true);
  };

  const handleCopyCurrentToAllTiers = () => {
    const snap = buildCurrentSnapshot();

    setTierDrafts(prev => ({
      common: {
        ...snap,
        existingId: prev.common.existingId,
        preservedSetName: prev.common.preservedSetName,
        preservedCardNumber: prev.common.preservedCardNumber,
        layers: cloneLayers(snap.layers),
        titleConfig: {
          ...cloneTitleConfig(snap.titleConfig),
          rarity_glow_strength: 30,
          ultra_aura_enabled: false,
          foil_mode: 'off'
        }
      },
      rare: {
        ...snap,
        existingId: prev.rare.existingId,
        preservedSetName: prev.rare.preservedSetName,
        preservedCardNumber: prev.rare.preservedCardNumber,
        layers: cloneLayers(snap.layers),
        titleConfig: {
          ...cloneTitleConfig(snap.titleConfig),
          rarity_glow_strength: 75,
          ultra_aura_enabled: false,
          foil_mode: 'off'
        }
      },
      ultra_rare: {
        ...snap,
        existingId: prev.ultra_rare.existingId,
        preservedSetName: prev.ultra_rare.preservedSetName,
        preservedCardNumber: prev.ultra_rare.preservedCardNumber,
        layers: cloneLayers(snap.layers),
        titleConfig: {
          ...cloneTitleConfig(snap.titleConfig),
          rarity_glow_strength: 90,
          ultra_aura_enabled: true,
          foil_mode: 'on'
        }
      }
    }));

    if (setIsDirty) setIsDirty(true);
  };

  const unifiedStack = computeUnifiedStackOrder(layers, titleConfig.stack_order);

  const handleAddLayer = (uploadedUrl: string) => {
    if (!uploadedUrl) return;
    const nextIdx = layers.length + 1;
    const newId = 'layer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
    const newLayer: CardLayerItem = {
      id: newId,
      name: `Layer ${nextIdx}`,
      image_url: uploadedUrl,
      x: 50,
      y: 50,
      scale: 104,
      depth: Math.min(60, 18 + nextIdx * 10),
      hidden: false,
      break_frame: 'inside',
      shadow_enabled: nextIdx === 1,
      shadow_strength: 65,
      aura_enabled: false,
      aura_color: '#ffffff',
      aura_strength: 50
    };
    setLayers(prev => [...prev, newLayer]);
    setTitleConfig(prev => {
      const baseOrder = computeUnifiedStackOrder(layers, prev.stack_order);
      const stampPos = baseOrder.indexOf('foil_stamp');
      const nextOrder = [...baseOrder];
      if (stampPos >= 0) nextOrder.splice(stampPos, 0, newId);
      else nextOrder.push(newId);
      return { ...prev, stack_order: nextOrder };
    });
    setActiveTargetId(newId);
    setExpandedLayerId(newId);
    setPreviewMode('drag');
    if (setIsDirty) setIsDirty(true);
  };

  const moveStackItem = (itemId: string, direction: 'forward' | 'backward') => {
    const workingOrder = [...computeUnifiedStackOrder(layers, titleConfig.stack_order)];
    const idx = workingOrder.indexOf(itemId);
    if (idx < 0) return;
    const targetIdx = direction === 'forward' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= workingOrder.length) return;

    const temp = workingOrder[idx];
    workingOrder[idx] = workingOrder[targetIdx];
    workingOrder[targetIdx] = temp;

    setTitleConfig(prev => ({ ...prev, stack_order: workingOrder }));
    if (setIsDirty) setIsDirty(true);
  };

  const updateLayer = (id: string, patch: Partial<CardLayerItem>) => {
    setLayers(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
    if (setIsDirty) setIsDirty(true);
  };

  const handleDragTargetMove = (targetId: string, nextX: number, nextY: number) => {
    if (targetId === 'title') {
      setTitleConfig(prev => ({ ...prev, x: nextX, y: nextY }));
    } else if (targetId === 'foil_stamp') {
      setTitleConfig(prev => ({ ...prev, foil_stamp_x: nextX, foil_stamp_y: nextY }));
    } else if (targetId === 'series_logo') {
      setTitleConfig(prev => ({ ...prev, logo_x: nextX, logo_y: nextY }));
    } else {
      setLayers(prev => prev.map(l => (l.id === targetId ? { ...l, x: nextX, y: nextY } : l)));
    }
    if (setIsDirty) setIsDirty(true);
  };

  const parseRecordToDraft = (c: any): RarityTierDraft => {
    const normR = normalizeRarity(c.rarity);
    let loadedLayers: CardLayerItem[] = [];
    if (Array.isArray(c.layers) && c.layers.length > 0) {
      loadedLayers = cloneLayers(c.layers);
    } else if (c.popout_layer_url) {
      loadedLayers = [
        {
          id: 'layer_1',
          name: 'Layer 1',
          image_url: c.popout_layer_url,
          x: 50,
          y: 50,
          scale: 105,
          depth: 28,
          break_frame: 'inside',
          shadow_enabled: true,
          shadow_strength: 65,
          aura_enabled: false,
          aura_color: '#ffffff',
          aura_strength: 50
        }
      ];
    }
    const baseCfg = buildDefaultTitleConfigForRarity(normR);
    const savedCfg = c.title_config || {};
    const mergedCfg: CardTitleConfig = {
      ...baseCfg,
      ...savedCfg
    };
    mergedCfg.stack_order = computeUnifiedStackOrder(loadedLayers, mergedCfg.stack_order);

    return {
      existingId: c.id || null,
      preservedSetName: c.set_name || null,
      preservedCardNumber: c.card_number || null,
      bgImageUrl: c.front_image_url || SLEEK_BG_PRESETS[0].url,
      bgZoom: Number(c.bg_zoom || 104),
      layers: loadedLayers,
      titleConfig: mergedCfg
    };
  };

  const resetCardBuilder = () => {
    setEditingCardId(null);
    setCardName('');
    setSeriesSlug('');
    setRarity('rare');
    setBgImageUrl(SLEEK_BG_PRESETS[0].url);
    setBgZoom(104);
    setLayers([]);
    setTitleConfig(buildDefaultTitleConfigForRarity('rare'));
    setEnabledTiers({ common: true, rare: true, ultra_rare: false });
    setTierDrafts({
      common: createFreshDraft('common'),
      rare: createFreshDraft('rare'),
      ultra_rare: createFreshDraft('ultra_rare')
    });
    setActiveTargetId('title');
    setExpandedLayerId('title');
  };

  const loadSingleCardForEdit = (c: any) => {
    const normR = normalizeRarity(c.rarity);
    const draft = parseRecordToDraft(c);
    setSubView('cards');
    setSaveMode('single');
    setEditingCardId(c.id);
    setCardName(c.name || '');
    setSeriesSlug(c.series_slug || '');
    setRarity(normR);
    setBgImageUrl(draft.bgImageUrl);
    setBgZoom(draft.bgZoom);
    setLayers(cloneLayers(draft.layers));
    setTitleConfig(cloneTitleConfig(draft.titleConfig));
    setTierDrafts(prev => ({ ...prev, [normR]: draft }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadRaritySetForEdit = (c: any) => {
    const targetName = (c.name || '').trim().toLowerCase();
    const targetSeries = String(c.series_slug || '').trim().toLowerCase();

    const siblings = cards.filter(
      item =>
        (item.name || '').trim().toLowerCase() === targetName &&
        String(item.series_slug || '').trim().toLowerCase() === targetSeries
    );

    const fallbackDraft = parseRecordToDraft(c);
    const makeTierFallback = (r: CardRarity): RarityTierDraft => ({
      ...fallbackDraft,
      existingId: null,
      preservedSetName: null,
      preservedCardNumber: null,
      layers: cloneLayers(fallbackDraft.layers),
      titleConfig: {
        ...cloneTitleConfig(fallbackDraft.titleConfig),
        rarity_glow_strength: r === 'ultra_rare' ? 90 : r === 'rare' ? 75 : 30,
        ultra_aura_enabled: r === 'ultra_rare',
        foil_mode: r === 'ultra_rare' ? 'on' : 'off'
      }
    });

    const nextDrafts: Record<CardRarity, RarityTierDraft> = {
      common: makeTierFallback('common'),
      rare: makeTierFallback('rare'),
      ultra_rare: makeTierFallback('ultra_rare')
    };

    siblings.forEach(sib => {
      const r = normalizeRarity(sib.rarity);
      if (!nextDrafts[r].existingId) {
        nextDrafts[r] = parseRecordToDraft(sib);
      }
    });

    const clickedRarity = normalizeRarity(c.rarity);
    const activeDraft = nextDrafts[clickedRarity];

    setSubView('cards');
    setSaveMode('set');
    setIndependentTiers(true);
    setEnabledTiers({
      common: Boolean(nextDrafts.common.existingId),
      rare: Boolean(nextDrafts.rare.existingId),
      ultra_rare: Boolean(nextDrafts.ultra_rare.existingId)
    });
    setTierDrafts(nextDrafts);
    setEditingCardId(activeDraft.existingId);
    setCardName(c.name || '');
    setSeriesSlug(c.series_slug || '');
    setRarity(clickedRarity);
    setBgImageUrl(activeDraft.bgImageUrl);
    setBgZoom(activeDraft.bgZoom);
    setLayers(cloneLayers(activeDraft.layers));
    setTitleConfig(cloneTitleConfig(activeDraft.titleConfig));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildDbPayloadForTier = (
    tierRarity: CardRarity,
    draft: RarityTierDraft,
    matchedSeries: any
  ) => {
    const finalOrder = computeUnifiedStackOrder(draft.layers, draft.titleConfig.stack_order);
    const isUltra = tierRarity === 'ultra_rare';

    return {
      name: cardName.trim(),
      set_name: draft.preservedSetName || UNASSIGNED_VAULT_SET_LABEL,
      card_number: draft.preservedCardNumber || '000',
      series_slug: seriesSlug || null,
      series_title: matchedSeries?.title || 'SATURDAY AM',
      rarity: tierRarity,
      front_image_url: draft.bgImageUrl || SLEEK_BG_PRESETS[0].url,
      bg_zoom: draft.bgZoom || 104,
      popout_layer_url: draft.layers[0]?.image_url || null,
      layers: draft.layers,
      title_config: {
        ...draft.titleConfig,
        ultra_aura_enabled: isUltra ? draft.titleConfig.ultra_aura_enabled ?? true : false,
        foil_mode: isUltra ? draft.titleConfig.foil_mode || 'on' : 'off',
        stack_order: finalOrder,
        series_logo_url: draft.titleConfig.series_logo_url || matchedSeries?.logo_url || '',
        text: draft.titleConfig.text.trim() || cardName.trim()
      },
      is_secret_preview: false,
      is_active: true
    };
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim() || (layers.length === 0 && !bgImageUrl)) {
      setExpandedLayerId('title');
      return alert(
        'Please enter a Character/Card Name (in the Vertical Name tab) and add at least one PNG layer.'
      );
    }
    setSaving(true);
    try {
      const matchedSeries = seriesList.find((s: any) => s.slug === seriesSlug);
      const currentSnap = buildCurrentSnapshot();

      if (saveMode === 'single') {
        const payload = buildDbPayloadForTier(rarity, currentSnap, matchedSeries);
        if (editingCardId) {
          const { error } = await supabase
            .from('trading_cards')
            .update(payload)
            .eq('id', editingCardId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('trading_cards')
            .insert([{ ...payload, in_store: false }]);
          if (error) throw error;
        }
        resetCardBuilder();
        if (setIsDirty) setIsDirty(false);
        await fetchAll();
        broadcastCollectablesSync();
        alert(`Saved ${rarity.replace('_', ' ').toUpperCase()} card to the Vault!`);
        return;
      }

      const makeSharedTierDraft = (r: CardRarity): RarityTierDraft => ({
        ...currentSnap,
        existingId: tierDrafts[r].existingId,
        preservedSetName: tierDrafts[r].preservedSetName,
        preservedCardNumber: tierDrafts[r].preservedCardNumber,
        titleConfig: {
          ...cloneTitleConfig(currentSnap.titleConfig),
          rarity_glow_strength: r === 'ultra_rare' ? 90 : r === 'rare' ? 75 : 30,
          ultra_aura_enabled:
            r === 'ultra_rare' ? currentSnap.titleConfig.ultra_aura_enabled ?? true : false,
          foil_mode: r === 'ultra_rare' ? currentSnap.titleConfig.foil_mode || 'on' : 'off'
        }
      });

      const effectiveDrafts: Record<CardRarity, RarityTierDraft> = independentTiers
        ? {
            ...tierDrafts,
            [rarity]: currentSnap
          }
        : {
            common: makeSharedTierDraft('common'),
            rare: makeSharedTierDraft('rare'),
            ultra_rare: makeSharedTierDraft('ultra_rare')
          };

      const ops = ALL_RARITIES.map(async tierKey => {
        const tierDraft = effectiveDrafts[tierKey];
        if (!enabledTiers[tierKey]) return;
        const payload = buildDbPayloadForTier(tierKey, tierDraft, matchedSeries);
        if (tierDraft.existingId) {
          const { error } = await supabase
            .from('trading_cards')
            .update(payload)
            .eq('id', tierDraft.existingId);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('trading_cards')
            .insert([{ ...payload, in_store: false }]);
          if (error) throw error;
        }
      });

      await Promise.all(ops);

      const savedCount = ALL_RARITIES.filter(r => enabledTiers[r]).length;
      resetCardBuilder();
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      broadcastCollectablesSync();
      alert(
        `Saved ${savedCount} Rarity Version${savedCount === 1 ? '' : 's'} for "${cardName.trim()}" to the Vault!`
      );
    } catch (err: any) {
      alert('Error saving trading card(s): ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================================
  // BOOSTER PACK BUILDER HANDLERS (50-SLOT TARGET, WRAPPER LIBRARY, PAIRS & ODDS)
  // ============================================================================
  const composedWrapperUrl = buildWrapperUrlWithCrop(
    wrapperCleanUrl || DEFAULT_WRAPPER_URL,
    wrapperCrop
  );

  const handleSaveWrapperOnly = async () => {
    setSavingWrapper(true);
    try {
      if (wrapperCleanUrl && wrapperCleanUrl !== DEFAULT_WRAPPER_URL) {
        saveGraphicAssetRecord({
          title: `${packForm.title || 'Booster Pack'} Wrapper`,
          category: 'foil_wrapper',
          image_url: wrapperCleanUrl
        }).catch(() => {});
      }

      if (editingPackId) {
        const { error } = await supabase
          .from('trading_card_packs')
          .update({ wrapper_image_url: composedWrapperUrl })
          .eq('id', editingPackId);
        if (error) throw error;
        try {
          localStorage.removeItem(BOOSTER_WRAPPER_DRAFT_KEY);
        } catch {}
        await fetchAll();
        broadcastCollectablesSync();
        alert('Wrapper framing saved to Booster Pack & Foil Wrapper Library!');
      } else {
        try {
          localStorage.setItem(BOOSTER_WRAPPER_DRAFT_KEY, composedWrapperUrl);
        } catch {}
        alert(
          'Wrapper framing saved as your draft & added to the Foil Wrapper Library! Select a pack below to edit & overwrite it, or save a new pack with cards.'
        );
      }
    } catch (err: any) {
      alert('Could not save wrapper: ' + err.message);
    } finally {
      setSavingWrapper(false);
    }
  };

  const resetPackBuilder = () => {
    setEditingPackId(null);
    const draftUrl =
      typeof window !== 'undefined'
        ? localStorage.getItem(BOOSTER_WRAPPER_DRAFT_KEY) || ''
        : '';
    const latestSavedWrapper = draftUrl
      ? parseWrapperUrlCrop(draftUrl)
      : packs[0]?.wrapper_image_url
      ? parseWrapperUrlCrop(packs[0].wrapper_image_url)
      : {
          cleanUrl: DEFAULT_WRAPPER_URL,
          crop: { x: 50, y: 50, zoom: 100, sheen: true, ripY: 15 }
        };
    setWrapperCleanUrl(latestSavedWrapper.cleanUrl || DEFAULT_WRAPPER_URL);
    setWrapperCrop(latestSavedWrapper.crop);
    setPackForm({
      title: 'Saturday AM Manga Set',
      description:
        'Collect full-bleed 3D manga cards! Includes Rare+ Climax Slot, Ultra Rare Pity, and 1x Wildcard Dupe Action.',
      cards_per_pack: 4,
      target_set_size: DEFAULT_TARGET_SET_SIZE,
      slot3_rare_odds: 20,
      slot4_ultra_odds: 15,
      pinned_slot4_card_id: '',
      counts_toward_pity: true,
      featured_rate_up_enabled: false,
      pity_threshold: 10,
      dupe_hypes_common: 0,
      dupe_hypes_rare: 1,
      dupe_hypes_ultra: 2,
      launch_boost_enabled: false,
      launch_boost_until_local: '',
      launch_slot3_rare_odds: 35,
      launch_slot4_ultra_odds: 25,
      card_pool_ids: []
    });
  };

  const handleToggleSingleCardInPack = (cardId: string) => {
    const cid = String(cardId);
    setPackForm(prev => {
      const exists = prev.card_pool_ids.includes(cid);
      const nextIds = exists
        ? prev.card_pool_ids.filter(id => id !== cid)
        : [...prev.card_pool_ids, cid];
      return { ...prev, card_pool_ids: nextIds };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleToggleCharacterFamilyInPack = (
    fam: VaultCharacterFamilyGroup,
    mode: 'pair' | 'all' = 'pair'
  ) => {
    const targetIds = mode === 'all' ? fam.allIds : fam.pairIds;
    if (targetIds.length === 0) return;

    setPackForm(prev => {
      const allAlreadyIn = targetIds.every(id => prev.card_pool_ids.includes(id));
      if (allAlreadyIn) {
        return {
          ...prev,
          card_pool_ids: prev.card_pool_ids.filter(id => !targetIds.includes(id))
        };
      }
      const missing = targetIds.filter(id => !prev.card_pool_ids.includes(id));
      return {
        ...prev,
        card_pool_ids: [...prev.card_pool_ids, ...missing]
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleAutoAssignCardNumberOrder = (
    strategy: 'pairs_then_ultras' | 'by_rarity' | 'alphabetical'
  ) => {
    setPackForm(prev => {
      const resolvedCards = prev.card_pool_ids
        .map(id => cardByIdMap.get(String(id)))
        .filter(Boolean);

      if (resolvedCards.length <= 1) return prev;

      const sorted = [...resolvedCards].sort((a, b) => {
        const rA = normalizeRarity(a.rarity);
        const rB = normalizeRarity(b.rarity);
        const nameA = String(a.name || '').trim();
        const nameB = String(b.name || '').trim();
        const seriesA = String(a.series_title || '').trim();
        const seriesB = String(b.series_title || '').trim();

        if (strategy === 'pairs_then_ultras') {
          const aIsChase = rA === 'ultra_rare' ? 1 : 0;
          const bIsChase = rB === 'ultra_rare' ? 1 : 0;
          if (aIsChase !== bIsChase) return aIsChase - bIsChase;
          const nameCmp = nameA.localeCompare(nameB, undefined, { numeric: true });
          if (nameCmp !== 0) return nameCmp;
          const seriesCmp = seriesA.localeCompare(seriesB);
          if (seriesCmp !== 0) return seriesCmp;
          return RARITY_SORT_RANK[rA] - RARITY_SORT_RANK[rB];
        }

        if (strategy === 'by_rarity') {
          if (RARITY_SORT_RANK[rA] !== RARITY_SORT_RANK[rB]) {
            return RARITY_SORT_RANK[rA] - RARITY_SORT_RANK[rB];
          }
          return nameA.localeCompare(nameB, undefined, { numeric: true });
        }

        const alphaCmp = nameA.localeCompare(nameB, undefined, { numeric: true });
        if (alphaCmp !== 0) return alphaCmp;
        return RARITY_SORT_RANK[rA] - RARITY_SORT_RANK[rB];
      });

      return {
        ...prev,
        card_pool_ids: sorted.map(c => String(c.id))
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleMoveChecklistSlot = (index: number, delta: -1 | 1) => {
    setPackForm(prev => {
      const targetIdx = index + delta;
      if (targetIdx < 0 || targetIdx >= prev.card_pool_ids.length) return prev;
      const next = [...prev.card_pool_ids];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, card_pool_ids: next };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleJumpChecklistSlotToNumber = (fromIndex: number, desiredOneBasedNum: number) => {
    setPackForm(prev => {
      if (prev.card_pool_ids.length <= 1) return prev;
      const clampedIdx = Math.max(
        0,
        Math.min(prev.card_pool_ids.length - 1, Math.round(desiredOneBasedNum) - 1)
      );
      if (clampedIdx === fromIndex) return prev;
      const next = [...prev.card_pool_ids];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(clampedIdx, 0, moved);
      return { ...prev, card_pool_ids: next };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleSavePack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPackTitle = packForm.title.trim();
    if (!cleanPackTitle) {
      return alert('Please enter a Booster Pack Name.');
    }

    const validVaultIdSet = new Set(cards.map(c => String(c.id)));
    const orderedPoolIds = Array.from(
      new Set(
        packForm.card_pool_ids
          .map(id => String(id))
          .filter(id => validVaultIdSet.has(id))
      )
    );

    if (orderedPoolIds.length === 0) {
      return alert(
        'Please select at least 1 card (or character pair) from the Vault for this Booster Pack!'
      );
    }

    setSaving(true);
    try {
      const cardsPerPack = Math.max(1, Math.min(12, Number(packForm.cards_per_pack) || 4));
      const targetSetSize = resolvePackTargetSize(
        { target_set_size: packForm.target_set_size },
        orderedPoolIds.length
      );
      const s3Rare = Math.max(0, Math.min(100, Number(packForm.slot3_rare_odds ?? 20)));
      const s4Ultra = Math.max(0, Math.min(100, Number(packForm.slot4_ultra_odds ?? 15)));

      const baseSlotsCount = Math.max(0, cardsPerPack - 2);
      const hasFlexSlot = cardsPerPack >= 3;
      const totalPctPoints = cardsPerPack * 100;
      const avgCommonPct = Math.round(
        ((baseSlotsCount * 100 + (hasFlexSlot ? 100 - s3Rare : 0)) / totalPctPoints) * 100
      );
      const avgUltraPct = Math.max(1, Math.round((s4Ultra / totalPctPoints) * 100));
      const avgRarePct = Math.max(1, 100 - avgCommonPct - avgUltraPct);

      const resolvedLaunchUntilIso =
        packForm.launch_boost_enabled && packForm.launch_boost_until_local.trim()
          ? (() => {
              const dt = new Date(packForm.launch_boost_until_local);
              return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
            })()
          : null;

      const payload: Record<string, any> = {
        title: cleanPackTitle,
        set_name: cleanPackTitle,
        description: packForm.description.trim(),
        wrapper_image_url: composedWrapperUrl,
        cards_per_pack: cardsPerPack,
        target_set_size: targetSetSize,
        use_slot_rng: true,
        slot3_rare_odds: s3Rare,
        slot4_ultra_odds: s4Ultra,
        pinned_slot4_card_id: packForm.pinned_slot4_card_id || null,
        counts_toward_pity: Boolean(packForm.counts_toward_pity),
        featured_rate_up_enabled: Boolean(packForm.featured_rate_up_enabled),
        odds_common: avgCommonPct,
        odds_rare: avgRarePct,
        odds_ultra_rare: avgUltraPct,
        odds_secret_foil: 0,
        guarantee_rare_plus: true,
        pity_threshold: Math.max(2, Number(packForm.pity_threshold) || 10),
        dupe_hypes_common: Math.max(0, Number(packForm.dupe_hypes_common ?? 0)),
        dupe_hypes_rare: Math.max(0, Number(packForm.dupe_hypes_rare ?? 1)),
        dupe_hypes_ultra: Math.max(0, Number(packForm.dupe_hypes_ultra ?? 2)),
        dupe_hypes_secret: Math.max(0, Number(packForm.dupe_hypes_ultra ?? 2)),
        launch_boost_enabled: Boolean(packForm.launch_boost_enabled),
        launch_boost_until: resolvedLaunchUntilIso,
        launch_slot3_rare_odds: Math.max(
          0,
          Math.min(100, Number(packForm.launch_slot3_rare_odds ?? 35))
        ),
        launch_slot4_ultra_odds: Math.max(
          0,
          Math.min(100, Number(packForm.launch_slot4_ultra_odds ?? 25))
        ),
        card_pool_ids: orderedPoolIds,
        is_active: true
      };

      const writePackRow = async (rowPayload: Record<string, any>) => {
        if (editingPackId) {
          return supabase.from('trading_card_packs').update(rowPayload).eq('id', editingPackId);
        }
        return supabase
          .from('trading_card_packs')
          .insert([
            {
              ...rowPayload,
              in_store: false,
              price_dollars: 2.99,
              plus_price_dollars: 1.99
            }
          ]);
      };

      let { error } = await writePackRow(payload);
      if (
        error &&
        /target_set_size|plus_price_dollars|launch_boost|launch_slot/i.test(
          String(error.message || '')
        )
      ) {
        const {
          target_set_size: _omitTarget,
          launch_boost_enabled: _omitLb1,
          launch_boost_until: _omitLb2,
          launch_slot3_rare_odds: _omitLb3,
          launch_slot4_ultra_odds: _omitLb4,
          ...fallbackPayload
        } = payload;
        const retry = editingPackId
          ? await supabase.from('trading_card_packs').update(fallbackPayload).eq('id', editingPackId)
          : await supabase
              .from('trading_card_packs')
              .insert([{ ...fallbackPayload, in_store: false, price_dollars: 2.99 }]);
        error = retry.error;
      }
      if (error) throw error;

      const formattedSetTotal = padCardNumber(targetSetSize);
      await Promise.all(
        orderedPoolIds.map((cid, index) => {
          const seqNum = padCardNumber(index + 1);
          const existingCard = cardByIdMap.get(cid);
          const nextTitleCfg = existingCard?.title_config
            ? { ...existingCard.title_config, set_total: formattedSetTotal }
            : undefined;
          return supabase
            .from('trading_cards')
            .update({
              card_number: seqNum,
              set_name: cleanPackTitle,
              ...(nextTitleCfg ? { title_config: nextTitleCfg } : {})
            })
            .eq('id', cid);
        })
      );

      try {
        localStorage.removeItem(BOOSTER_WRAPPER_DRAFT_KEY);
      } catch {}

      resetPackBuilder();
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      broadcastCollectablesSync();
      window.dispatchEvent(new Event('graphicAssetsUpdated'));
      alert(
        editingPackId
          ? `Updated "${cleanPackTitle}" (${orderedPoolIds.length}/${targetSetSize} slots filled) & stamped #001–#${padCardNumber(
              orderedPoolIds.length
            )}!`
          : `Saved "${cleanPackTitle}" (${orderedPoolIds.length}/${targetSetSize} slots filled)! Set its storefront price & visibility anytime in In-App Store Manager.`
      );
    } catch (err: any) {
      alert('Error saving Booster Pack: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLoadPackForEdit = (pk: any) => {
    const parsed = parseWrapperUrlCrop(pk.wrapper_image_url || DEFAULT_WRAPPER_URL);
    const resolved = resolvePackPool(pk);
    const orderedIds = resolved.effectiveCards.map(c => String(c.id));
    const savedTargetSize = resolvePackTargetSize(pk, orderedIds.length);

    setEditingPackId(pk.id);
    setWrapperCleanUrl(parsed.cleanUrl || DEFAULT_WRAPPER_URL);
    setWrapperCrop(parsed.crop);
    setPackForm({
      title: pk.title || pk.set_name || 'Saturday AM Manga Set',
      description: pk.description || '',
      cards_per_pack: Number(pk.cards_per_pack || 4),
      target_set_size: savedTargetSize,
      slot3_rare_odds: Number(pk.slot3_rare_odds ?? 20),
      slot4_ultra_odds: Number(pk.slot4_ultra_odds ?? 15),
      pinned_slot4_card_id: pk.pinned_slot4_card_id ? String(pk.pinned_slot4_card_id) : '',
      counts_toward_pity: Boolean(pk.counts_toward_pity ?? true),
      featured_rate_up_enabled: Boolean(pk.featured_rate_up_enabled ?? false),
      pity_threshold: Number(pk.pity_threshold || 10),
      dupe_hypes_common: Number(pk.dupe_hypes_common ?? 0),
      dupe_hypes_rare: Number(pk.dupe_hypes_rare ?? 1),
      dupe_hypes_ultra: Number(pk.dupe_hypes_ultra ?? 2),
      launch_boost_enabled: Boolean(pk.launch_boost_enabled ?? false),
      launch_boost_until_local: isoToLocalInput(pk.launch_boost_until),
      launch_slot3_rare_odds: Number(pk.launch_slot3_rare_odds ?? 35),
      launch_slot4_ultra_odds: Number(pk.launch_slot4_ultra_odds ?? 25),
      card_pool_ids: orderedIds
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimulatePackRip = (pack: any) => {
    const resolved = resolvePackPool(pack);
    const effectivePool = resolved.effectiveCards;
    if (effectivePool.length === 0) {
      return alert('Assign at least 1 active Trading Card to this pack first to test ripping!');
    }

    const pinnedCard = pack.pinned_slot4_card_id
      ? cards.find(c => String(c.id) === String(pack.pinned_slot4_card_id))
      : null;

    const usedIds = new Set<string>(pinnedCard ? [String(pinnedCard.id)] : []);

    const pickDistinctForRarity = (desired: CardRarity): any => {
      let candidates = effectivePool.filter(
        c => normalizeRarity(c.rarity) === desired && !usedIds.has(String(c.id))
      );
      if (candidates.length === 0) {
        candidates = effectivePool.filter(c => !usedIds.has(String(c.id)));
      }
      if (candidates.length === 0) candidates = effectivePool;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      usedIds.add(String(chosen.id));
      return chosen;
    };

    const count = Math.max(1, Number(pack.cards_per_pack || 4));
    const boostActive =
      Boolean(pack.launch_boost_enabled) &&
      (!pack.launch_boost_until || new Date(pack.launch_boost_until).getTime() > Date.now());
    const s3Rare = boostActive
      ? Number(pack.launch_slot3_rare_odds ?? 35)
      : Number(pack.slot3_rare_odds ?? 20);
    const s4Ultra = boostActive
      ? Number(pack.launch_slot4_ultra_odds ?? 25)
      : Number(pack.slot4_ultra_odds ?? 15);

    const dupeCommon = Number(pack.dupe_hypes_common ?? 0);
    const dupeRare = Number(pack.dupe_hypes_rare ?? 1);
    const dupeUltra = Number(pack.dupe_hypes_ultra ?? 2);

    const rawPulledCards: any[] = [];
    for (let i = 0; i < count; i++) {
      const slotNum = i + 1;
      if (slotNum === count && pinnedCard) {
        rawPulledCards.push(pinnedCard);
      } else {
        const roll = Math.random() * 100;
        let desiredTier: CardRarity = 'common';
        if (slotNum === count) {
          desiredTier = roll < s4Ultra ? 'ultra_rare' : 'rare';
        } else if (slotNum === count - 1 && count >= 3) {
          desiredTier = roll < s3Rare ? 'rare' : 'common';
        } else {
          desiredTier = 'common';
        }
        rawPulledCards.push(pickDistinctForRarity(desiredTier));
      }
    }

    const pulls: TradingCardItem[] = rawPulledCards.map((picked, idx) => {
      const authenticRarity = normalizeRarity(picked.rarity);
      const cid = String(picked.id);
      const isDupe = simOwnedIdsRef.current.has(cid);
      simOwnedIdsRef.current.add(cid);

      const dupeReward =
        authenticRarity === 'ultra_rare'
          ? dupeUltra
          : authenticRarity === 'rare'
          ? dupeRare
          : dupeCommon;

      return {
        ...picked,
        rarity: authenticRarity,
        isDuplicate: isDupe,
        dupeHypesAwarded: dupeReward,
        slotNumber: idx + 1
      };
    });

    setTestRipPack({
      title: pack.title,
      wrapper: pack.wrapper_image_url || DEFAULT_WRAPPER_URL,
      pulls,
      pool: effectivePool,
      slot3RareOdds: s3Rare,
      slot4UltraOdds: s4Ultra,
      pinnedSlot4Title: pinnedCard
        ? `${pinnedCard.name} (${normalizeRarity(pinnedCard.rarity).toUpperCase()})`
        : null,
      pityThreshold: Number(pack.pity_threshold || 10),
      dupeHypesCommon: dupeCommon,
      dupeHypesRare: dupeRare,
      dupeHypesUltra: dupeUltra
    });
  };

  const handleSearchGiftUsers = async (query: string) => {
    setGiftUserSearch(query);
    if (query.trim().length < 2) {
      setGiftFoundUsers([]);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('id, username, email, is_premium, role')
      .or(`username.ilike.%${query.trim()}%,email.ilike.%${query.trim()}%`)
      .limit(8);
    setGiftFoundUsers(Array.isArray(data) ? data : []);
  };

  const handleSendDirectPackGift = async () => {
    if (!giftPackTarget || !giftSelectedUser) return;
    setGiftSending(true);
    try {
      const boxSnap = {
        title: `🎁 Gift Pack: ${giftPackTarget.title}`,
        sender_message: giftNote.trim(),
        box_skin: 'creator',
        fixed_booster_pack_id: giftPackTarget.id,
        random_rolls_count: 0
      };

      const { error } = await supabase.from('user_hype_box_inbox').insert([
        {
          user_id: giftSelectedUser.id,
          title: `🎁 Gift Pack: ${giftPackTarget.title}`,
          sender_message: giftNote.trim(),
          box_skin: 'creator',
          box_snapshot: boxSnap,
          status: 'unopened'
        }
      ]);
      if (error) throw error;

      broadcastCollectablesSync();
      alert(
        `Sent "${giftPackTarget.title}" to ${
          giftSelectedUser.username || giftSelectedUser.email
        }! A Gold Notification Dot is now live on their Profile.`
      );
      setGiftPackTarget(null);
      setGiftSelectedUser(null);
      setGiftUserSearch('');
      setGiftFoundUsers([]);
    } catch (err: any) {
      alert('Failed sending gift pack: ' + err.message);
    } finally {
      setGiftSending(false);
    }
  };

  const activeSelectedLayer = layers.find(l => l.id === activeTargetId) || null;
  const selectedSeriesObj = seriesList.find((s: any) => s.slug === seriesSlug);
  const resolvedSeriesLogoUrl = titleConfig.series_logo_url || selectedSeriesObj?.logo_url || '';

  const livePreviewCard: TradingCardItem = {
    id: 'preview',
    name: cardName || 'RUBY',
    set_name: UNASSIGNED_VAULT_SET_LABEL,
    series_slug: seriesSlug,
    series_title: selectedSeriesObj?.title || 'SATURDAY AM',
    series_logo_url: resolvedSeriesLogoUrl,
    rarity,
    card_number: '001',
    front_image_url: bgImageUrl || SLEEK_BG_PRESETS[0].url,
    bg_zoom: bgZoom,
    layers,
    title_config: {
      ...titleConfig,
      stack_order: unifiedStack,
      series_logo_url: resolvedSeriesLogoUrl,
      text: titleConfig.text || cardName || 'RUBY'
    }
  };

  const topDownStack = [...unifiedStack].reverse();
  const isEditingAnySetRow =
    saveMode === 'set' &&
    Boolean(
      tierDrafts.common.existingId ||
        tierDrafts.rare.existingId ||
        tierDrafts.ultra_rare.existingId ||
        editingCardId
    );

  const enabledTierCount = ALL_RARITIES.filter(r => enabledTiers[r]).length;
  const isStandardPreset = enabledTiers.common && enabledTiers.rare && !enabledTiers.ultra_rare;
  const isChasePreset = !enabledTiers.common && !enabledTiers.rare && enabledTiers.ultra_rare;

  const estimatedCardsToCreate = bulkQueue
    .filter(q => q.status !== 'done')
    .reduce(
      (sum, q) =>
        sum +
        (q.rarityMode === 'common_and_rare'
          ? 2
          : q.rarityMode === 'all_three'
          ? 3
          : 1),
      0
    );

  const filteredVaultCards = useMemo(() => {
    const q = vaultSearchQuery.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      c =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.series_title || '').toLowerCase().includes(q) ||
        String(c.rarity || '').toLowerCase().includes(q) ||
        String(c.set_name || '').toLowerCase().includes(q)
    );
  }, [cards, vaultSearchQuery]);

  const filteredCharacterFamilies = useMemo(() => {
    const q = poolSearchQuery.trim().toLowerCase();
    return vaultCharacterFamilies.filter(fam => {
      const anySelected = fam.allIds.some(id => packForm.card_pool_ids.includes(id));
      const isCompletelyUnassigned = fam.allIds.every(
        id => (packMembershipByCardId.get(id) || []).length === 0
      );

      if (poolFilterMode === 'selected' && !anySelected) return false;
      if (poolFilterMode === 'unassigned' && !isCompletelyUnassigned && !anySelected) return false;

      if (!q) return true;
      return (
        fam.characterName.toLowerCase().includes(q) ||
        fam.seriesTitle.toLowerCase().includes(q)
      );
    });
  }, [
    vaultCharacterFamilies,
    poolSearchQuery,
    poolFilterMode,
    packForm.card_pool_ids,
    packMembershipByCardId
  ]);

  const orderedSelectedPackCards = useMemo(
    () =>
      packForm.card_pool_ids
        .map(id => cardByIdMap.get(String(id)))
        .filter(Boolean),
    [packForm.card_pool_ids, cardByIdMap]
  );

  const activeTargetSlots = useMemo(
    () =>
      resolvePackTargetSize(
        { target_set_size: packForm.target_set_size },
        orderedSelectedPackCards.length
      ),
    [packForm.target_set_size, orderedSelectedPackCards.length]
  );

  const openTargetSlots = Math.max(0, activeTargetSlots - orderedSelectedPackCards.length);

  const selectedCountsByRarity = useMemo(() => {
    return {
      common: orderedSelectedPackCards.filter(c => normalizeRarity(c.rarity) === 'common').length,
      rare: orderedSelectedPackCards.filter(c => normalizeRarity(c.rarity) === 'rare').length,
      ultra_rare: orderedSelectedPackCards.filter(c => normalizeRarity(c.rarity) === 'ultra_rare')
        .length
    };
  }, [orderedSelectedPackCards]);

  const pinnedCardForPreview = useMemo(
    () =>
      packForm.pinned_slot4_card_id
        ? cardByIdMap.get(String(packForm.pinned_slot4_card_id)) || null
        : null,
    [packForm.pinned_slot4_card_id, cardByIdMap]
  );

  const isDraftLaunchBoostActive = useMemo(() => {
    if (!packForm.launch_boost_enabled) return false;
    if (!packForm.launch_boost_until_local.trim()) return true;
    const endMs = new Date(packForm.launch_boost_until_local).getTime();
    return !Number.isNaN(endMs) && endMs > Date.now();
  }, [packForm.launch_boost_enabled, packForm.launch_boost_until_local]);

  const liveRulesDisclaimerSlots = useMemo(
    () =>
      buildDynamicPackSlotBreakdown({
        cardsPerPack: packForm.cards_per_pack,
        slot3RareOdds: isDraftLaunchBoostActive
          ? packForm.launch_slot3_rare_odds
          : packForm.slot3_rare_odds,
        slot4UltraOdds: isDraftLaunchBoostActive
          ? packForm.launch_slot4_ultra_odds
          : packForm.slot4_ultra_odds,
        pinnedClimaxTitle: pinnedCardForPreview
          ? `${pinnedCardForPreview.name} (${normalizeRarity(
              pinnedCardForPreview.rarity
            ).toUpperCase()})`
          : null
      }),
    [
      packForm.cards_per_pack,
      packForm.slot3_rare_odds,
      packForm.slot4_ultra_odds,
      packForm.launch_slot3_rare_odds,
      packForm.launch_slot4_ultra_odds,
      isDraftLaunchBoostActive,
      pinnedCardForPreview
    ]
  );

  const isUltraAuraOn =
    titleConfig.ultra_aura_enabled !== false && (titleConfig.ultra_aura_intensity ?? 85) > 0;
  const isUltraFoilOn =
    titleConfig.foil_mode !== 'off' && (titleConfig.foil_intensity ?? 65) > 0;
    return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-6xl space-y-6 text-white animate-fade-in">
      <CollectablesDeployModal
        item={deployTarget}
        onClose={() => setDeployTarget(null)}
        onDeployed={() => {
          fetchAll();
          broadcastCollectablesSync();
        }}
      />

      {testRipPack && (
        <TradingCardPackOpener
          isOpen={true}
          packTitle={testRipPack.title}
          wrapperImageUrl={testRipPack.wrapper}
          pulledCards={testRipPack.pulls}
          simulationPool={testRipPack.pool}
          slot3RareOdds={testRipPack.slot3RareOdds}
          slot4UltraOdds={testRipPack.slot4UltraOdds}
          pinnedSlot4Title={testRipPack.pinnedSlot4Title}
          pityThreshold={testRipPack.pityThreshold}
          dupeHypesCommon={testRipPack.dupeHypesCommon}
          dupeHypesRare={testRipPack.dupeHypesRare}
          dupeHypesUltra={testRipPack.dupeHypesUltra}
          onClose={() => setTestRipPack(null)}
        />
      )}

      {/* SAFEGUARD DELETE CONFIRMATION CHALLENGE MODAL (TYPE "DELETE") */}
      {deleteChallenge && (
        <div
          onClick={() => !deletingBusy && setDeleteChallenge(null)}
          className="fixed inset-0 z-[9600] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-red-500 rounded-3xl p-6 max-w-md w-full space-y-4 text-white shadow-[0_0_50px_rgba(239,68,68,0.35)] relative"
          >
            <button
              type="button"
              disabled={deletingBusy}
              onClick={() => setDeleteChallenge(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-500/20 border border-red-500/50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-red-400">
                  Protected Vault Safeguard
                </span>
                <h3 className="text-lg font-black italic uppercase text-white leading-tight">
                  Delete {deleteChallenge.title}?
                </h3>
              </div>
            </div>

            <p className="text-xs font-bold text-zinc-300 leading-relaxed bg-red-950/30 border border-red-500/30 rounded-xl p-3">
              {deleteChallenge.subtitle}
            </p>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Type <span className="text-red-400 font-mono">DELETE</span> below to unlock permanent removal:
              </label>
              <input
                type="text"
                autoFocus
                value={deleteChallengeInput}
                onChange={e => setDeleteChallengeInput(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="w-full bg-black border border-red-500/50 focus:border-red-400 rounded-xl px-3.5 py-2.5 text-sm font-mono font-black text-white uppercase tracking-widest outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setDeleteChallenge(null)}
                className="flex-1 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-black uppercase tracking-widest text-xs cursor-pointer"
              >
                Keep Safe
              </button>
              <button
                type="button"
                disabled={deletingBusy || deleteChallengeInput.trim().toUpperCase() !== 'DELETE'}
                onClick={handleConfirmDeleteChallenge}
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {deletingBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIRECT 1-CLICK CREATOR / FAN GIFT PACK MODAL */}
      {giftPackTarget && (
        <div
          onClick={() => setGiftPackTarget(null)}
          className="fixed inset-0 z-[9300] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            onInput={e => e.stopPropagation()}
            onChange={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-md w-full space-y-4 text-white shadow-2xl relative"
          >
            <button
              type="button"
              onClick={() => setGiftPackTarget(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                Direct Creator &amp; Reader Pack Gifter
              </span>
              <h3 className="text-lg font-black italic uppercase text-white mt-0.5">
                {giftPackTarget.title}
              </h3>
              <p className="text-[10.5px] font-bold text-zinc-400 mt-1">
                Drops an unopened Foil Pack straight to the top of the recipient&apos;s Profile with a Gold Notification Dot!
              </p>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Search Creator or Fan (Username or Email)
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  name="pack_gift_recipient_no_autofill"
                  autoComplete="off"
                  value={giftUserSearch}
                  onChange={e => handleSearchGiftUsers(e.target.value)}
                  placeholder="Type username or email..."
                  className="w-full bg-black border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-white"
                />
              </div>
              {giftFoundUsers.length > 0 && (
                <div className="mt-1.5 bg-black border border-zinc-800 rounded-xl max-h-36 overflow-y-auto divide-y divide-zinc-800/80">
                  {giftFoundUsers.map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setGiftSelectedUser(u);
                        setGiftFoundUsers([]);
                        setGiftUserSearch(u.username || u.email);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-zinc-900 flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-black text-white">{u.username || 'Reader'}</span>
                      <span className="text-[10px] text-zinc-400 truncate ml-2">{u.email}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {giftSelectedUser && (
              <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-center justify-between">
                <div>
                  <span className="block text-xs font-black text-emerald-200">
                    Recipient: {giftSelectedUser.username}
                  </span>
                  <span className="block text-[10px] text-zinc-400">{giftSelectedUser.email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setGiftSelectedUser(null)}
                  className="text-[9px] font-black uppercase text-red-300 cursor-pointer"
                >
                  Change
                </button>
              </div>
            )}

            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Personal Gift Message
              </label>
              <textarea
                rows={2}
                value={giftNote}
                onChange={e => setGiftNote(e.target.value)}
                className="w-full bg-black border border-zinc-700 rounded-xl p-2.5 text-xs font-bold text-white"
              />
            </div>

            <button
              type="button"
              disabled={!giftSelectedUser || giftSending}
              onClick={handleSendDirectPackGift}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
            >
              {giftSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Gift className="w-4 h-4" />
              )}
              <span>Send Unopened Pack to Profile</span>
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[9px] font-black uppercase tracking-widest">
            STREAMLINED VAULT &amp; SET ARCHITECT • STORE PRICING HANDLED IN STORE MANAGER
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-[#fe9a00] mt-1">
            3D Trading Cards &amp; Booster Pack Studio
          </h2>
          <p className="text-[10px] font-bold text-zinc-400">
            1. Design 3D Cards for the Vault • 2. Assemble Booster Packs, Pick Pairs, Auto-Order Set Numbers &amp; Sync Odds
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-black p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setSubView('cards')}
            className={`px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${
              subView === 'cards' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            1. Card Studio — Vault ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('packs')}
            className={`px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${
              subView === 'packs' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            2. Booster Pack Builder ({packs.length})
          </button>
        </div>
      </div>

      {subView === 'cards' ? (
        <div className="space-y-6">
          {/* BULK FOLDER DRAWER */}
          <div className="bg-black border border-[#fe9a00]/50 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowBulkDrawer(prev => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 bg-zinc-950 hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-[#fe9a00]" />
                <span className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
                  Bulk Folder / Batch Vault Import
                </span>
                {bulkQueue.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[9px] font-black">
                    {bulkQueue.length} Queued
                  </span>
                )}
              </div>
              {showBulkDrawer ? (
                <ChevronUp className="w-4 h-4 text-zinc-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              )}
            </button>

            {showBulkDrawer && (
              <div className="p-4 space-y-4 border-t border-zinc-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mr-1">
                      Grouping:
                    </span>
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'folder', label: '1 Subfolder = 1 Character' },
                        { id: 'filename', label: 'By Filename' }
                      ] as const
                    ).map(mode => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setBulkGroupMode(mode.id)}
                        className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer ${
                          bulkGroupMode === mode.id
                            ? 'bg-[#fe9a00] text-black'
                            : 'bg-zinc-900 text-zinc-400 border border-zinc-700 hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                  {bulkImportSummary && (
                    <span className="text-[9.5px] font-bold text-emerald-300">
                      {bulkImportSummary}
                    </span>
                  )}
                </div>

                <div
                  onClick={() => bulkFileInputRef.current?.click()}
                  onDragOver={e => {
                    e.preventDefault();
                    setBulkDragging(true);
                  }}
                  onDragLeave={() => setBulkDragging(false)}
                  onDrop={async e => {
                    e.preventDefault();
                    setBulkDragging(false);
                    const extracted = await extractDroppedFilesRecursive(e.dataTransfer);
                    handleBulkFilesSelected(extracted);
                  }}
                  className={`block border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                    bulkDragging
                      ? 'border-white bg-[#fe9a00]/15'
                      : 'border-[#fe9a00]/60 hover:border-white bg-zinc-950'
                  }`}
                >
                  <input
                    ref={bulkFileInputRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={e => {
                      handleBulkFilesSelected(wrapFileListWithPaths(e.target.files));
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={bulkFolderInputRef}
                    type="file"
                    multiple
                    {...({ webkitdirectory: '', directory: '' } as any)}
                    className="hidden"
                    onChange={e => {
                      handleBulkFilesSelected(wrapFileListWithPaths(e.target.files));
                      e.target.value = '';
                    }}
                  />
                  <p className="text-xs font-black uppercase text-white">
                    Drag Character Art Folders Here — Imports Straight Into Vault (Assign Packs &amp; Card #s in Tab 2)
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        bulkFolderInputRef.current?.click();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black font-black uppercase text-[9.5px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" /> Select Folder
                    </button>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        bulkFileInputRef.current?.click();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-black uppercase text-[9.5px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> Select Files
                    </button>
                  </div>
                </div>

                {bulkQueue.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                        Queued: {bulkQueue.length} Characters → {estimatedCardsToCreate} Vault Cards
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={bulkImporting}
                          onClick={() => {
                            bulkQueue.forEach(r =>
                              (r.layers || []).forEach(l => {
                                try {
                                  URL.revokeObjectURL(l.preview);
                                } catch {}
                              })
                            );
                            setBulkQueue([]);
                            setBulkImportSummary('');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 text-zinc-400 hover:text-red-400 text-[9px] font-black uppercase cursor-pointer"
                        >
                          Clear Queue
                        </button>
                        <button
                          type="button"
                          disabled={bulkImporting || estimatedCardsToCreate === 0}
                          onClick={handleRunBulkVaultImport}
                          className="px-4 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                          {bulkImporting ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{bulkProgressText || 'Importing...'}</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Import All {estimatedCardsToCreate} Cards to Vault</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
                      {bulkQueue.map((row, idx) => {
                        const rowLayers = Array.isArray(row.layers) ? row.layers : [];
                        const isRowDropHighlighted =
                          dragOverTarget?.rowIdx === idx && dragOverTarget?.layerIdx === null;
                        return (
                          <div
                            key={row.key}
                            onDragOver={e => {
                              if (!draggingLayer) return;
                              e.preventDefault();
                              if (
                                dragOverTarget?.rowIdx !== idx ||
                                dragOverTarget?.layerIdx !== null
                              ) {
                                setDragOverTarget({ rowIdx: idx, layerIdx: null });
                              }
                            }}
                            onDrop={e => {
                              if (!draggingLayer) return;
                              e.preventDefault();
                              e.stopPropagation();
                              moveBulkLayer(draggingLayer.rowIdx, draggingLayer.layerIdx, idx, null);
                              setDraggingLayer(null);
                              setDragOverTarget(null);
                            }}
                            className={`rounded-xl p-2.5 border grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center ${
                              isRowDropHighlighted
                                ? 'bg-amber-950/25 border-[#fe9a00]'
                                : row.status === 'done'
                                ? 'bg-emerald-950/30 border-emerald-500/50'
                                : row.status === 'error'
                                ? 'bg-red-950/30 border-red-500'
                                : 'bg-zinc-950 border-zinc-800'
                            }`}
                          >
                            <div className="md:col-span-5 flex flex-wrap items-center gap-1.5">
                              {rowLayers.map((layer, lIdx) => {
                                const slotMeta = getBulkLayerSlotMeta(lIdx);
                                return (
                                  <div
                                    key={layer.id}
                                    draggable={!bulkImporting && row.status !== 'done'}
                                    onDragStart={e => {
                                      e.stopPropagation();
                                      setDraggingLayer({ rowIdx: idx, layerIdx: lIdx });
                                    }}
                                    onDragOver={e => {
                                      if (!draggingLayer) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setDragOverTarget({ rowIdx: idx, layerIdx: lIdx });
                                    }}
                                    onDrop={e => {
                                      if (!draggingLayer) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      moveBulkLayer(
                                        draggingLayer.rowIdx,
                                        draggingLayer.layerIdx,
                                        idx,
                                        lIdx
                                      );
                                      setDraggingLayer(null);
                                      setDragOverTarget(null);
                                    }}
                                    className={`w-10 h-14 rounded border bg-zinc-900 overflow-hidden relative shrink-0 cursor-grab ${slotMeta.borderClass}`}
                                  >
                                    <img
                                      src={layer.preview}
                                      alt={layer.name}
                                      draggable={false}
                                      className={`w-full h-full pointer-events-none ${slotMeta.fitClass}`}
                                    />
                                    {!bulkImporting && row.status !== 'done' && (
                                      <button
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          removeBulkLayer(idx, layer.id);
                                        }}
                                        className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-black/90 text-white hover:bg-red-500 text-[9px] flex items-center justify-center cursor-pointer"
                                      >
                                        ×
                                      </button>
                                    )}
                                    <span
                                      className={`absolute bottom-0 inset-x-0 bg-black/85 text-[7px] font-black text-center ${slotMeta.textClass}`}
                                    >
                                      {slotMeta.label}
                                    </span>
                                  </div>
                                );
                              })}
                              <label className="w-9 h-14 rounded border border-dashed border-zinc-700 hover:border-emerald-400 bg-black/60 flex items-center justify-center shrink-0 cursor-pointer text-[7px] font-black text-zinc-400">
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={e => {
                                    addLayerFilesToRow(idx, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                                +
                              </label>
                            </div>

                            <div className="md:col-span-3">
                              <input
                                type="text"
                                value={row.displayName}
                                onChange={e =>
                                  setBulkQueue(prev =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, displayName: e.target.value } : x
                                    )
                                  )
                                }
                                placeholder="Character Name"
                                className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <select
                                value={row.rarityMode}
                                onChange={e =>
                                  setBulkQueue(prev =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? { ...x, rarityMode: e.target.value as BulkRarityMode }
                                        : x
                                    )
                                  )
                                }
                                className="w-full bg-black border border-purple-400/60 text-purple-200 rounded-lg px-2 py-1.5 text-[9.5px] font-black uppercase cursor-pointer"
                              >
                                <option value="common_and_rare">Pair: Common + Rare</option>
                                <option value="ultra_only">Chase: Ultra Rare Only</option>
                                <option value="all_three">All 3 Rarities</option>
                                <option value="common_only">Common Only</option>
                                <option value="rare_only">Rare Only</option>
                              </select>
                            </div>

                            <div className="md:col-span-1 flex justify-end">
                              {row.status === 'done' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <button
                                  type="button"
                                  disabled={bulkImporting}
                                  onClick={() =>
                                    setBulkQueue(prev => prev.filter((_, i) => i !== idx))
                                  }
                                  className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CARD STUDIO FORM */}
          <form
            onSubmit={handleSaveCard}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5 items-start"
          >
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[200px]">
                  <Bookmark className="w-3.5 h-3.5 text-[#fe9a00] shrink-0" />
                  <select
                    value={selectedTemplateId}
                    onChange={e => setSelectedTemplateId(e.target.value)}
                    className="flex-1 min-w-[140px] bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                  >
                    <option value="">-- Saved Layout Templates ({templates.length}) --</option>
                    {templates.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.layerSlots.length} layers)
                      </option>
                    ))}
                  </select>
                  {selectedTemplateId && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplyTemplateToCurrent(selectedTemplateId)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 text-[9px] font-black uppercase cursor-pointer"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(selectedTemplateId)}
                        className="p-1.5 rounded-lg bg-zinc-900 text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTemplateName}
                    onChange={e => setNewTemplateName(e.target.value)}
                    placeholder="Template name..."
                    className="w-32 bg-black border border-zinc-700 rounded-lg px-2 py-1.5 text-[10px] font-bold text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAsTemplate}
                    className="px-3 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[9px] font-black uppercase tracking-wider cursor-pointer shrink-0"
                  >
                    Save Template
                  </button>
                </div>
              </div>

              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                    Vault Card Type &amp; Rarity Variants
                  </span>
                  {(editingCardId || isEditingAnySetRow) && (
                    <button
                      type="button"
                      onClick={resetCardBuilder}
                      className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/40 text-[9px] font-black uppercase text-red-300 hover:text-white cursor-pointer"
                    >
                      Cancel Edit / New Card
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 bg-black p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => applyCardTypePreset('standard')}
                    className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer ${
                      saveMode === 'set' && isStandardPreset
                        ? 'bg-[#fe9a00] text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Standard Pair (Common + Rare)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyCardTypePreset('chase')}
                    className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer ${
                      saveMode === 'set' && isChasePreset
                        ? 'bg-yellow-300 text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Chase (Ultra Rare Only)
                  </button>
                </div>

                {saveMode === 'set' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
                    <label className="flex items-center gap-2 text-[10px] font-black uppercase text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={independentTiers}
                        onChange={e => {
                          const nextVal = e.target.checked;
                          if (nextVal) handleCopyCurrentToAllTiers();
                          setIndependentTiers(nextVal);
                        }}
                        className="accent-[#fe9a00]"
                      />
                      <span>Customize Each Rarity Independently</span>
                    </label>

                    {independentTiers && (
                      <button
                        type="button"
                        onClick={handleCopyCurrentToAllTiers}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-amber-400/50 text-[9px] font-black uppercase text-amber-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy Layout to Enabled Tiers
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {(
                    [
                      { id: 'common', label: '1. Common', sub: 'Standard', badge: 'text-sky-300' },
                      {
                        id: 'rare',
                        label: '2. Rare Variant',
                        sub: '3D + Glow',
                        badge: 'text-purple-300'
                      },
                      {
                        id: 'ultra_rare',
                        label: '3. Ultra Chase',
                        sub: 'Plasma + Foil',
                        badge: 'text-yellow-300'
                      }
                    ] as const
                  ).map(tab => {
                    const isAct = rarity === tab.id;
                    const isEnabled = saveMode === 'single' || enabledTiers[tab.id];
                    const tierLayerCount = isAct
                      ? layers.length
                      : saveMode === 'set' && independentTiers
                      ? tierDrafts[tab.id].layers.length
                      : layers.length;

                    return (
                      <div
                        key={tab.id}
                        onClick={() => {
                          if (!isEnabled) return;
                          handleSelectRarityTab(tab.id);
                        }}
                        className={`p-2 rounded-xl border text-left transition-all relative ${
                          !isEnabled
                            ? 'bg-zinc-950/60 border-zinc-800/60 opacity-50'
                            : isAct
                            ? 'bg-zinc-900 border-[#fe9a00] ring-1 ring-[#fe9a00]/60 cursor-pointer'
                            : 'bg-black border-zinc-800 hover:border-zinc-700 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span
                            className={`block text-[9px] font-black uppercase ${
                              isEnabled ? tab.badge : 'text-zinc-500 line-through'
                            }`}
                          >
                            {tab.label}
                          </span>
                          {saveMode === 'set' && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleToggleTierEnabled(tab.id);
                              }}
                              className={`p-0.5 rounded cursor-pointer ${
                                isEnabled
                                  ? 'text-zinc-500 hover:text-red-400'
                                  : 'text-emerald-400 hover:text-white'
                              }`}
                            >
                              {isEnabled ? (
                                <Trash2 className="w-3 h-3" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                        <span className="block text-[8px] font-bold text-zinc-400 mt-0.5">
                          {isEnabled ? `${tierLayerCount} Layers • ${tab.sub}` : 'Skipped'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* LAYER OPTIONS */}
              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> 1. Layer Stack &amp; Typography
                  </span>
                  <div className="w-48">
                    <Dropzone
                      label="+ Add PNG Layer"
                      height="p-2"
                      folderPath="trading-cards"
                      onUploadComplete={handleAddLayer}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {topDownStack.map((itemId, uiIdx) => {
                    const stackNumber = topDownStack.length - uiIdx;
                    const isTopMost = uiIdx === 0;
                    const isBottomMost = uiIdx === topDownStack.length - 1;
                    const isSelected = activeTargetId === itemId;
                    const isExpanded = expandedLayerId === itemId;

                    if (itemId === 'foil_stamp') {
                      return (
                        <div
                          key="foil_stamp"
                          className={`rounded-xl border overflow-hidden ${
                            isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                          }`}
                        >
                          <div
                            onClick={() => handleToggleLayerTab('foil_stamp')}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-amber-500/20 text-[#fe9a00] text-[10px] font-mono font-black flex items-center justify-center">
                                {stackNumber}
                              </span>
                              <span className="text-xs font-black text-amber-200">
                                Saturday AM Logo &amp; Foil Stamp
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isTopMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('foil_stamp', 'forward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBottomMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('foil_stamp', 'backward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setTitleConfig(prev => ({
                                    ...prev,
                                    foil_stamp_enabled: !(prev.foil_stamp_enabled ?? true)
                                  }));
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                              >
                                {titleConfig.foil_stamp_enabled !== false ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                              <div className="grid grid-cols-5 gap-1.5">
                                {CARD_BRAND_LOGO_PRESETS.map(logo => {
                                  const active =
                                    (titleConfig.foil_stamp_logo_id || 'saturday_am') === logo.id;
                                  return (
                                    <button
                                      key={logo.id}
                                      type="button"
                                      onClick={() =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          foil_stamp_logo_id: logo.id,
                                          foil_stamp_enabled: true
                                        }))
                                      }
                                      className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer ${
                                        active
                                          ? 'bg-zinc-900 border-[#fe9a00]'
                                          : 'bg-black border-zinc-800'
                                      }`}
                                    >
                                      <img
                                        src={logo.url}
                                        alt={logo.label}
                                        className="h-6 w-full object-contain"
                                      />
                                      <span className="text-[7px] font-black uppercase truncate w-full text-center text-zinc-300">
                                        {logo.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Logo Size ({titleConfig.foil_stamp_scale ?? 100}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={40}
                                    max={220}
                                    value={titleConfig.foil_stamp_scale ?? 100}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        foil_stamp_scale: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                    3D Parallax ({titleConfig.foil_stamp_depth ?? 16})
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={50}
                                    value={titleConfig.foil_stamp_depth ?? 16}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        foil_stamp_depth: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-cyan-400"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-zinc-800/80">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-amber-300 block mb-1">
                                    Outer Glow ({titleConfig.stamp_glow_size ?? 0}px)
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    value={titleConfig.stamp_glow_size ?? 0}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        stamp_glow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-amber-400"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-300 block mb-1">
                                    Drop Shadow ({titleConfig.stamp_shadow_size ?? 6}px)
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    value={titleConfig.stamp_shadow_size ?? 6}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        stamp_shadow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                              </div>

                              <div>
                                <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                  Foil Finish
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {FOIL_STAMP_STYLES.map(st => (
                                    <button
                                      key={st.id}
                                      type="button"
                                      onClick={() =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          foil_stamp_style: st.id as FoilStampStyle
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded text-[8px] font-black uppercase cursor-pointer border ${
                                        (titleConfig.foil_stamp_style || 'none') === st.id
                                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                          : 'bg-black text-zinc-400 border-zinc-800'
                                      }`}
                                    >
                                      {st.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (itemId === 'series_logo') {
                      return (
                        <div
                          key="series_logo"
                          className={`rounded-xl border overflow-hidden ${
                            isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                          }`}
                        >
                          <div
                            onClick={() => handleToggleLayerTab('series_logo')}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-black flex items-center justify-center">
                                {stackNumber}
                              </span>
                              <span className="text-xs font-black text-emerald-200">
                                Manga Series &amp; Logo
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isTopMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('series_logo', 'forward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBottomMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('series_logo', 'backward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setTitleConfig(prev => ({
                                    ...prev,
                                    show_series_logo: !prev.show_series_logo
                                  }));
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                              >
                                {titleConfig.show_series_logo ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                                <select
                                  value={seriesSlug}
                                  onChange={e => {
                                    const slug = e.target.value;
                                    setSeriesSlug(slug);
                                    const matched = seriesList.find((s: any) => s.slug === slug);
                                    if (matched?.logo_url) {
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        series_logo_url: matched.logo_url,
                                        show_series_logo: true
                                      }));
                                    }
                                  }}
                                  className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                                >
                                  <option value="">-- Select Manga Series --</option>
                                  {seriesList.map((s: any) => (
                                    <option key={s.slug} value={s.slug}>
                                      {s.title}
                                    </option>
                                  ))}
                                </select>

                                <Dropzone
                                  label="+ Custom Series Logo PNG"
                                  height="p-1.5"
                                  folderPath="trading-cards"
                                  onUploadComplete={(url: string) =>
                                    setTitleConfig(prev => ({
                                      ...prev,
                                      series_logo_url: url,
                                      show_series_logo: true
                                    }))
                                  }
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Logo Scale ({titleConfig.logo_scale ?? 100}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={40}
                                    max={220}
                                    value={titleConfig.logo_scale ?? 100}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        logo_scale: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-emerald-400"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                    3D Parallax ({titleConfig.logo_depth ?? 16})
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={50}
                                    value={titleConfig.logo_depth ?? 16}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        logo_depth: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-cyan-400"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-emerald-300 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(titleConfig.series_logo_glow_enabled)}
                                        onChange={e =>
                                          setTitleConfig(prev => ({
                                            ...prev,
                                            series_logo_glow_enabled: e.target.checked
                                          }))
                                        }
                                        className="accent-emerald-400"
                                      />
                                      <span>
                                        Outer Glow ({titleConfig.series_logo_glow_size ?? 8}px)
                                      </span>
                                    </label>
                                    <input
                                      type="color"
                                      value={titleConfig.series_logo_glow_color || '#ffffff'}
                                      onChange={e =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          series_logo_glow_color: e.target.value,
                                          series_logo_glow_enabled: true
                                        }))
                                      }
                                      title="Outer Glow Color"
                                      className="w-5 h-5 rounded bg-black border border-zinc-700 cursor-pointer p-0"
                                    />
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    disabled={!titleConfig.series_logo_glow_enabled}
                                    value={titleConfig.series_logo_glow_size ?? 8}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        series_logo_glow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-emerald-400 disabled:opacity-35"
                                  />
                                </div>

                                <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={titleConfig.series_logo_shadow_enabled !== false}
                                      onChange={e =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          series_logo_shadow_enabled: e.target.checked
                                        }))
                                      }
                                      className="accent-[#fe9a00]"
                                    />
                                    <span>
                                      Drop Shadow ({titleConfig.series_logo_shadow_size ?? 6}px)
                                    </span>
                                  </label>
                                  <input
                                    type="range"
                                    min={0}
                                    max={28}
                                    disabled={titleConfig.series_logo_shadow_enabled === false}
                                    value={titleConfig.series_logo_shadow_size ?? 6}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        series_logo_shadow_size: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00] disabled:opacity-35"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (itemId === 'title') {
                      return (
                        <div
                          key="title"
                          className={`rounded-xl border overflow-hidden ${
                            isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                          }`}
                        >
                          <div
                            onClick={() => handleToggleLayerTab('title')}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-pink-500/20 text-pink-300 text-[10px] font-mono font-black flex items-center justify-center">
                                {stackNumber}
                              </span>
                              <span className="text-xs font-black text-white">
                                Vertical Name (
                                {(titleConfig.text || cardName || 'NAME').toUpperCase()})
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isTopMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('title', 'forward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBottomMost}
                                onClick={e => {
                                  e.stopPropagation();
                                  moveStackItem('title', 'backward');
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setTitleConfig(prev => ({
                                    ...prev,
                                    show_text: !prev.show_text
                                  }));
                                }}
                                className="p-1 rounded bg-zinc-800 text-zinc-300 cursor-pointer"
                              >
                                {titleConfig.show_text ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  required
                                  value={cardName}
                                  onChange={e => {
                                    const nextName = e.target.value;
                                    setCardName(nextName);
                                    setTitleConfig(prev => ({ ...prev, text: nextName }));
                                    setTierDrafts(prev => ({
                                      common: {
                                        ...prev.common,
                                        titleConfig: { ...prev.common.titleConfig, text: nextName }
                                      },
                                      rare: {
                                        ...prev.rare,
                                        titleConfig: { ...prev.rare.titleConfig, text: nextName }
                                      },
                                      ultra_rare: {
                                        ...prev.ultra_rare,
                                        titleConfig: {
                                          ...prev.ultra_rare.titleConfig,
                                          text: nextName
                                        }
                                      }
                                    }));
                                  }}
                                  placeholder="Character / Card Name *"
                                  className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    setTitleConfig(prev => ({
                                      ...prev,
                                      name_direction:
                                        (prev.name_direction || 'up') === 'up' ? 'down' : 'up'
                                    }))
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-black border border-zinc-700 text-[9px] font-black uppercase text-amber-300 hover:border-[#fe9a00] cursor-pointer shrink-0"
                                >
                                  {(titleConfig.name_direction || 'up') === 'up'
                                    ? '↑ Bottom-Up'
                                    : '↓ Top-Down'}
                                </button>
                              </div>

                              <div className="grid grid-cols-4 gap-1.5">
                                {CARD_NAME_FONTS.map(font => (
                                  <button
                                    key={font.id}
                                    type="button"
                                    onClick={() =>
                                      setTitleConfig(prev => ({ ...prev, name_font_id: font.id }))
                                    }
                                    style={{ fontFamily: font.family }}
                                    className={`py-1.5 px-1 rounded-lg border text-[11px] uppercase cursor-pointer truncate ${
                                      (titleConfig.name_font_id || 'anton') === font.id
                                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                        : 'bg-black text-zinc-300 border-zinc-800'
                                    }`}
                                  >
                                    {font.label}
                                  </button>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
                                <span className="text-[8.5px] font-black uppercase text-pink-300">
                                  Photoshop Blend:
                                </span>
                                <div className="flex items-center gap-1">
                                  {(
                                    [
                                      { id: 'overlay', label: 'Overlay (PS)' },
                                      { id: 'soft-light', label: 'Soft Light' },
                                      { id: 'screen', label: 'Screen' },
                                      { id: 'normal', label: 'Solid' }
                                    ] as const
                                  ).map(bm => (
                                    <button
                                      key={bm.id}
                                      type="button"
                                      onClick={() =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          name_blend_mode: bm.id
                                        }))
                                      }
                                      className={`px-2 py-1 rounded text-[8px] font-black uppercase border cursor-pointer ${
                                        (titleConfig.name_blend_mode || 'overlay') === bm.id
                                          ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                          : 'bg-black text-zinc-400 border-zinc-800 hover:text-white'
                                      }`}
                                    >
                                      {bm.label}
                                    </button>
                                  ))}
                                  <input
                                    type="color"
                                    value={titleConfig.fill_color || '#ffffff'}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        fill_color: e.target.value
                                      }))
                                    }
                                    title="Text Tint Color"
                                    className="w-6 h-6 rounded bg-black border border-zinc-700 cursor-pointer p-0 ml-1"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Name Scale ({titleConfig.scale || 100}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={40}
                                    max={220}
                                    value={titleConfig.scale || 100}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        scale: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                    Blend Opacity ({titleConfig.name_opacity ?? 85}%)
                                  </span>
                                  <input
                                    type="range"
                                    min={15}
                                    max={100}
                                    value={titleConfig.name_opacity ?? 85}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        name_opacity: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00]"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-zinc-800/80">
                                <div>
                                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-zinc-300 mb-1 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={titleConfig.title_shadow_enabled !== false}
                                      onChange={e =>
                                        setTitleConfig(prev => ({
                                          ...prev,
                                          title_shadow_enabled: e.target.checked
                                        }))
                                      }
                                      className="accent-[#fe9a00]"
                                    />
                                    <span>
                                      Drop Shadow ({titleConfig.title_shadow_strength ?? 75}%)
                                    </span>
                                  </label>
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    disabled={titleConfig.title_shadow_enabled === false}
                                    value={titleConfig.title_shadow_strength ?? 75}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        title_shadow_strength: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-[#fe9a00] disabled:opacity-35"
                                  />
                                </div>

                                <div>
                                  <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                    3D Parallax ({titleConfig.title_depth ?? 14})
                                  </span>
                                  <input
                                    type="range"
                                    min={0}
                                    max={50}
                                    value={titleConfig.title_depth ?? 14}
                                    onChange={e =>
                                      setTitleConfig(prev => ({
                                        ...prev,
                                        title_depth: Number(e.target.value)
                                      }))
                                    }
                                    className="w-full accent-cyan-400"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    const layer = layers.find(l => l.id === itemId);
                    if (!layer) return null;
                    const isBreakOut = layer.break_frame === 'always';
                    const shadowOn = layer.shadow_enabled !== false;
                    const auraOn = Boolean(layer.aura_enabled);

                    return (
                      <div
                        key={layer.id}
                        className={`rounded-xl border overflow-hidden ${
                          isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800'
                        }`}
                      >
                        <div
                          onClick={() => handleToggleLayerTab(layer.id)}
                          className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="w-5 h-5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-black flex items-center justify-center shrink-0">
                              {stackNumber}
                            </span>
                            <img
                              src={layer.image_url}
                              alt=""
                              className="w-7 h-7 rounded object-contain bg-zinc-950 border border-zinc-700 shrink-0"
                            />
                            <input
                              type="text"
                              value={layer.name}
                              onClick={e => e.stopPropagation()}
                              onChange={e => updateLayer(layer.id, { name: e.target.value })}
                              className="bg-transparent text-xs font-black text-white focus:outline-none w-full"
                            />
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title={
                                isBreakOut
                                  ? 'Popout Enabled (Breaks Card Frame)'
                                  : 'Enable Character Popout (Break Frame)'
                              }
                              onClick={e => {
                                e.stopPropagation();
                                updateLayer(layer.id, {
                                  break_frame: isBreakOut ? 'inside' : 'always'
                                });
                              }}
                              className={`px-1.5 py-1 rounded text-[8px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                                isBreakOut
                                  ? 'bg-[#fe9a00] text-black'
                                  : 'bg-zinc-800 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Maximize2 className="w-3 h-3" />
                              <span>{isBreakOut ? 'Popout' : 'Frame'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isTopMost}
                              onClick={e => {
                                e.stopPropagation();
                                moveStackItem(layer.id, 'forward');
                              }}
                              className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={isBottomMost}
                              onClick={e => {
                                e.stopPropagation();
                                moveStackItem(layer.id, 'backward');
                              }}
                              className="p-1 rounded bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setLayers(prev => prev.filter(x => x.id !== layer.id));
                              }}
                              className="p-1 rounded bg-zinc-800 text-zinc-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-3 pb-3 pt-2.5 border-t border-zinc-800 bg-zinc-950 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <span className="text-[8.5px] font-black uppercase text-zinc-400 block mb-1">
                                  Scale ({layer.scale}%)
                                </span>
                                <input
                                  type="range"
                                  min={25}
                                  max={220}
                                  value={layer.scale}
                                  onChange={e =>
                                    updateLayer(layer.id, { scale: Number(e.target.value) })
                                  }
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>
                              <div>
                                <span className="text-[8.5px] font-black uppercase text-cyan-400 block mb-1">
                                  3D Parallax ({layer.depth})
                                </span>
                                <input
                                  type="range"
                                  min={0}
                                  max={65}
                                  value={layer.depth}
                                  onChange={e =>
                                    updateLayer(layer.id, { depth: Number(e.target.value) })
                                  }
                                  className="w-full accent-cyan-400"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
                              <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={shadowOn}
                                    onChange={e =>
                                      updateLayer(layer.id, { shadow_enabled: e.target.checked })
                                    }
                                    className="accent-[#fe9a00]"
                                  />
                                  <span>Drop Shadow ({layer.shadow_strength ?? 65}%)</span>
                                </label>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  disabled={!shadowOn}
                                  value={layer.shadow_strength ?? 65}
                                  onChange={e =>
                                    updateLayer(layer.id, {
                                      shadow_strength: Number(e.target.value)
                                    })
                                  }
                                  className="w-full accent-[#fe9a00] disabled:opacity-35"
                                />
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-amber-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={auraOn}
                                      onChange={e =>
                                        updateLayer(layer.id, { aura_enabled: e.target.checked })
                                      }
                                      className="accent-amber-400"
                                    />
                                    <span>Outer Glow / Aura ({layer.aura_strength ?? 50}%)</span>
                                  </label>
                                  <input
                                    type="color"
                                    value={layer.aura_color || '#ffffff'}
                                    onChange={e =>
                                      updateLayer(layer.id, {
                                        aura_color: e.target.value,
                                        aura_enabled: true
                                      })
                                    }
                                    title="Layer Glow Color"
                                    className="w-5 h-5 rounded bg-black border border-zinc-700 cursor-pointer p-0"
                                  />
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  disabled={!auraOn}
                                  value={layer.aura_strength ?? 50}
                                  onChange={e =>
                                    updateLayer(layer.id, {
                                      aura_strength: Number(e.target.value)
                                    })
                                  }
                                  className="w-full accent-amber-400 disabled:opacity-35"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RARITY GLOW */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  2. Base Rarity Glow
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RARITY_GLOW_PRESETS.map(glow => (
                    <button
                      key={glow.id}
                      type="button"
                      onClick={() =>
                        setTitleConfig(prev => ({
                          ...prev,
                          rarity_glow_id: glow.id as RarityGlowId
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-black uppercase flex items-center gap-1.5 cursor-pointer ${
                        (titleConfig.rarity_glow_id || 'auto') === glow.id
                          ? 'bg-zinc-900 border-[#fe9a00] text-white'
                          : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      <span
                        style={{ background: glow.swatch }}
                        className="w-3 h-3 rounded-full border border-white/25"
                      />
                      <span>{glow.label}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={titleConfig.rarity_glow_strength ?? 75}
                  onChange={e =>
                    setTitleConfig(prev => ({
                      ...prev,
                      rarity_glow_strength: Number(e.target.value)
                    }))
                  }
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              {rarity === 'ultra_rare' && (
                <div className="bg-zinc-950 border border-yellow-400/60 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 fill-yellow-300" /> 3. Ultra Plasma &amp; Foil FX
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setTitleConfig(prev => ({
                            ...prev,
                            ultra_aura_enabled: !isUltraAuraOn
                          }))
                        }
                        className={`px-2.5 py-1 rounded text-[8.5px] font-black uppercase cursor-pointer ${
                          isUltraAuraOn ? 'bg-yellow-300 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        Plasma: {isUltraAuraOn ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTitleConfig(prev => ({
                            ...prev,
                            foil_mode: isUltraFoilOn ? 'off' : 'on'
                          }))
                        }
                        className={`px-2.5 py-1 rounded text-[8.5px] font-black uppercase cursor-pointer ${
                          isUltraFoilOn ? 'bg-[#fe9a00] text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        Foil: {isUltraFoilOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  {isUltraAuraOn && (
                    <div className="flex flex-wrap gap-1.5">
                      {ULTRA_AURA_COLOR_PRESETS.map(preset => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setTitleConfig(prev => ({
                              ...prev,
                              ultra_aura_color: preset.id as UltraAuraColorId
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[8.5px] font-black uppercase flex items-center gap-1.5 cursor-pointer ${
                            (titleConfig.ultra_aura_color || 'gold') === preset.id
                              ? 'bg-zinc-900 border-yellow-300 text-yellow-200'
                              : 'bg-black border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <span
                            style={{ background: preset.swatch }}
                            className="w-2.5 h-2.5 rounded-full"
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-lg"
              >
                {saving
                  ? 'Saving to Card Vault...'
                  : saveMode === 'set'
                  ? `Add ${enabledTierCount} Rarity Version${enabledTierCount === 1 ? '' : 's'} to Vault`
                  : `+ Save ${rarity.replace('_', ' ').toUpperCase()} Card to Vault`}
              </button>
            </div>

            {/* LIVE CARD PREVIEW */}
            <div className="lg:col-span-5 flex flex-col items-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
              <div className="w-full flex items-center justify-between gap-2">
                <div className="flex bg-black p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('drag')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                      previewMode === 'drag' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400'
                    }`}
                  >
                    <Move className="w-3 h-3" /> Drag Selected
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('tilt')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                      previewMode === 'tilt' ? 'bg-emerald-400 text-black' : 'text-zinc-400'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" /> 3D Tilt Test
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (activeTargetId === 'title') {
                      setTitleConfig(prev => ({ ...prev, x: 82, y: 50, scale: 100 }));
                    } else if (activeTargetId === 'foil_stamp') {
                      setTitleConfig(prev => ({
                        ...prev,
                        foil_stamp_x: 84,
                        foil_stamp_y: 92,
                        foil_stamp_scale: 100
                      }));
                    } else if (activeTargetId === 'series_logo') {
                      setTitleConfig(prev => ({
                        ...prev,
                        logo_x: 22,
                        logo_y: 12,
                        logo_scale: 100
                      }));
                    } else if (activeSelectedLayer) {
                      updateLayer(activeSelectedLayer.id, { x: 50, y: 50, scale: 104 });
                    }
                  }}
                  className="p-2 rounded-lg bg-zinc-900 text-zinc-300 border border-zinc-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#fe9a00]" />
                </button>
              </div>

              <div className="w-64 sm:w-72 py-4">
                <MarvelSnap3DCard
                  card={livePreviewCard}
                  interactiveDrag={previewMode === 'drag'}
                  activeDragTargetId={activeTargetId}
                  onSelectDragTarget={id => {
                    setActiveTargetId(id);
                    setExpandedLayerId(id);
                  }}
                  onDragTargetMove={handleDragTargetMove}
                />
              </div>
            </div>
          </form>

          {/* VAULT SEARCH + BATCH APPLY BAR */}
          {cards.length > 0 && (
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedVaultCardIds(
                      selectedVaultCardIds.length === filteredVaultCards.length
                        ? []
                        : filteredVaultCards.map(c => String(c.id))
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-black border border-zinc-700 text-[9.5px] font-black uppercase text-zinc-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {selectedVaultCardIds.length === filteredVaultCards.length &&
                  filteredVaultCards.length > 0 ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#fe9a00]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-zinc-400" />
                  )}
                  <span>
                    Select All ({selectedVaultCardIds.length}/{cards.length})
                  </span>
                </button>

                <div className="relative flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={vaultSearchQuery}
                    onChange={e => setVaultSearchQuery(e.target.value)}
                    placeholder="Search Vault cards..."
                    className="w-full bg-black border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-[10.5px] font-bold text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedTemplateId}
                  onChange={e => setSelectedTemplateId(e.target.value)}
                  className="bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-white"
                >
                  <option value="">-- Choose Template --</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={
                    applyingBatchTemplate ||
                    !selectedTemplateId ||
                    selectedVaultCardIds.length === 0
                  }
                  onClick={handleApplyTemplateToSelectedVaultCards}
                  className="px-3.5 py-1.5 rounded-lg bg-[#fe9a00] text-black font-black uppercase text-[9.5px] cursor-pointer disabled:opacity-40"
                >
                  Apply to Selected ({selectedVaultCardIds.length})
                </button>
              </div>
            </div>
          )}

          {/* SAVED VAULT CARDS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {filteredVaultCards.map(c => {
              const normR = normalizeRarity(c.rarity);
              const isChecked = selectedVaultCardIds.includes(String(c.id));
              const siblingCount = cards.filter(
                x =>
                  (x.name || '').trim().toLowerCase() === (c.name || '').trim().toLowerCase() &&
                  String(x.series_slug || '').trim().toLowerCase() ===
                    String(c.series_slug || '').trim().toLowerCase()
              ).length;
              const inPacks = packMembershipByCardId.get(String(c.id)) || [];

              return (
                <div
                  key={c.id}
                  className={`bg-black border rounded-2xl p-2.5 space-y-2 ${
                    isChecked ? 'border-[#fe9a00]' : 'border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedVaultCardIds(prev =>
                          prev.includes(String(c.id))
                            ? prev.filter(id => id !== String(c.id))
                            : [...prev, String(c.id)]
                        )
                      }
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer ${
                        isChecked ? 'bg-[#fe9a00] text-black' : 'bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-2.5 h-2.5" />
                      ) : (
                        <Square className="w-2.5 h-2.5" />
                      )}
                      <span>Select</span>
                    </button>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[7px] font-black uppercase bg-zinc-900 ${
                        normR === 'ultra_rare'
                          ? 'text-yellow-300'
                          : normR === 'rare'
                          ? 'text-purple-300'
                          : 'text-sky-300'
                      }`}
                    >
                      {normR.replace('_', ' ')}
                    </span>
                  </div>

                  <MarvelSnap3DCard card={c} compact />

                  <div className="px-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black text-white truncate">{c.name}</span>
                      <span className="text-[7.5px] font-mono font-black text-zinc-400 shrink-0">
                        {inPacks.length > 0 && c.card_number && c.card_number !== '000'
                          ? `#${c.card_number}`
                          : 'VAULT'}
                      </span>
                    </div>

                    <span
                      className={`block text-[7.5px] font-bold truncate ${
                        inPacks.length > 0 ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {inPacks.length > 0 ? `Pack: ${inPacks[0]}` : 'Unassigned — Add in Tab 2'}
                    </span>

                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => loadRaritySetForEdit(c)}
                        className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 text-amber-300 text-[8px] font-black uppercase cursor-pointer"
                      >
                        Edit Family ({siblingCount})
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          title="Edit Single Rarity Variant"
                          onClick={() => loadSingleCardForEdit(c)}
                          className="p-1 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Protected Delete (Requires Confirmation Challenge)"
                          onClick={() => requestDeleteCardChallenge(c)}
                          className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB 2: BOOSTER PACK & SET BUILDER */
        <div className="space-y-6">
          <form
            onSubmit={handleSavePack}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5 items-start"
          >
            <div className="lg:col-span-7 space-y-5">
              {/* STEP 1: PACK IDENTITY, CARDS PER PACK & TARGET SET SIZE */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Package className="w-4 h-4" /> Step 1 — Pack Identity, Pack Size &amp; Set Size
                  </span>
                  {editingPackId && (
                    <button
                      type="button"
                      onClick={resetPackBuilder}
                      className="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/40 text-[9px] font-black uppercase text-red-300 cursor-pointer"
                    >
                      Cancel Edit / New Pack
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                      Booster Pack &amp; Set Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={packForm.title}
                      onChange={e => setPackForm({ ...packForm, title: e.target.value })}
                      placeholder="e.g. Saturday AM Manga Set"
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                      Cards / Pack (Rip)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={packForm.cards_per_pack}
                      onChange={e =>
                        setPackForm({ ...packForm, cards_per_pack: Number(e.target.value) })
                      }
                      className="w-full bg-zinc-900 border border-[#fe9a00]/50 rounded-xl px-3 py-2 text-xs font-black text-[#fe9a00]"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase text-emerald-400 mb-1">
                      Total Set Slots
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={packForm.target_set_size}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          target_set_size: Math.max(1, Number(e.target.value) || DEFAULT_TARGET_SET_SIZE)
                        })
                      }
                      className="w-full bg-zinc-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-black text-emerald-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                    Booster Pack Description (Shown in Store &amp; Hype Haven)
                  </label>
                  <input
                    type="text"
                    value={packForm.description}
                    onChange={e => setPackForm({ ...packForm, description: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              </div>

              {/* STEP 2: 1-CLICK CARD PAIR / FAMILY VAULT PICKER */}
              <div className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] block">
                      Step 2 — Select Card Pairs &amp; Chases from Vault
                    </span>
                    <span className="text-[9.5px] font-bold text-zinc-400">
                      Click any character tile to toggle their{' '}
                      <strong className="text-white">Common + Rare pair</strong> together, or click{' '}
                      <strong className="text-sky-300">[C]</strong>{' '}
                      <strong className="text-purple-300">[R]</strong>{' '}
                      <strong className="text-yellow-300">[U]</strong> individually.
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-black border ${
                      orderedSelectedPackCards.length === activeTargetSlots
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-black text-[#fe9a00] border-[#fe9a00]/50'
                    }`}
                  >
                    Filled: {orderedSelectedPackCards.length} / {activeTargetSlots} Slots ({openTargetSlots}{' '}
                    Open • {selectedCountsByRarity.common}C • {selectedCountsByRarity.rare}R •{' '}
                    {selectedCountsByRarity.ultra_rare}U)
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-black p-1 rounded-lg border border-zinc-800">
                    {(
                      [
                        { id: 'all', label: `All Characters (${vaultCharacterFamilies.length})` },
                        { id: 'unassigned', label: 'Unassigned' },
                        { id: 'selected', label: 'In Pack' }
                      ] as const
                    ).map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPoolFilterMode(f.id)}
                        className={`px-2.5 py-1 rounded text-[8.5px] font-black uppercase cursor-pointer ${
                          poolFilterMode === f.id
                            ? 'bg-[#fe9a00] text-black'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const allLiveIds = vaultCharacterFamilies.flatMap(f => f.allIds);
                        setPackForm(prev => ({ ...prev, card_pool_ids: allLiveIds }));
                        if (setIsDirty) setIsDirty(true);
                      }}
                      className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer"
                    >
                      + Add All Vault
                    </button>
                    {orderedSelectedPackCards.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPackForm(prev => ({ ...prev, card_pool_ids: [] }));
                          if (setIsDirty) setIsDirty(true);
                        }}
                        className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-red-950 border border-zinc-800 text-[8.5px] font-black uppercase text-zinc-400 hover:text-red-300 cursor-pointer"
                      >
                        Clear Selection
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={poolSearchQuery}
                    onChange={e => setPoolSearchQuery(e.target.value)}
                    placeholder="Filter characters or series..."
                    className="w-full bg-black border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-[11px] font-bold text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {filteredCharacterFamilies.map(fam => {
                    const pairFullyPicked =
                      fam.pairIds.length > 0 &&
                      fam.pairIds.every(id => packForm.card_pool_ids.includes(id));
                    const anyPicked = fam.allIds.some(id => packForm.card_pool_ids.includes(id));
                    const hasCommonAndRarePair =
                      Boolean(fam.variantsByRarity.common) && Boolean(fam.variantsByRarity.rare);

                    return (
                      <div
                        key={fam.familyKey}
                        onClick={() => handleToggleCharacterFamilyInPack(fam, 'pair')}
                        className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          pairFullyPicked
                            ? 'bg-[#fe9a00]/15 border-[#fe9a00]'
                            : anyPicked
                            ? 'bg-amber-950/25 border-amber-500/60'
                            : 'bg-black border-zinc-800 hover:border-zinc-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <img
                            src={fam.previewImg}
                            alt=""
                            className="w-8 h-11 rounded object-cover bg-zinc-900 border border-zinc-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="block text-[10.5px] font-black text-white truncate">
                              {fam.characterName}
                            </span>
                            <span className="block text-[8px] font-bold uppercase text-zinc-400 truncate">
                              {hasCommonAndRarePair
                                ? 'Common + Rare Pair'
                                : fam.variantsByRarity.ultra_rare && fam.allVariants.length === 1
                                ? 'Ultra Rare Chase'
                                : `${fam.allVariants.length} Variant(s)`}
                            </span>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          {fam.allVariants.map(v => {
                            const vid = String(v.id);
                            const vr = normalizeRarity(v.rarity);
                            const isPicked = packForm.card_pool_ids.includes(vid);
                            const shortTag = vr === 'ultra_rare' ? 'U' : vr === 'rare' ? 'R' : 'C';
                            const activePillClass =
                              vr === 'ultra_rare'
                                ? 'bg-yellow-300 text-black border-yellow-200'
                                : vr === 'rare'
                                ? 'bg-purple-500 text-white border-purple-300'
                                : 'bg-sky-400 text-black border-sky-200';

                            return (
                              <button
                                key={vid}
                                type="button"
                                title={`Toggle ${fam.characterName} (${vr
                                  .replace('_', ' ')
                                  .toUpperCase()})`}
                                onClick={() => handleToggleSingleCardInPack(vid)}
                                className={`w-6 h-6 rounded-md border text-[9px] font-mono font-black flex items-center justify-center cursor-pointer transition-all ${
                                  isPicked
                                    ? activePillClass
                                    : 'bg-zinc-900 text-zinc-500 border-zinc-700 hover:text-white'
                                }`}
                              >
                                {shortTag}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 3: INDIVIDUAL SEQUENTIAL CARD NUMBER ORDER (#001 -> #0NN) + AUTO-ORDER */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                      <ListOrdered className="w-4 h-4" /> Step 3 — Card Number Checklist Order (#001 → #
                      {padCardNumber(activeTargetSlots)})
                    </span>
                    <span className="text-[9.5px] font-bold text-zinc-400">
                      Individual Sequential Numbers — automatically stamped onto cards &amp; Hype Haven Binder on save.
                    </span>
                  </div>

                  {orderedSelectedPackCards.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAutoAssignCardNumberOrder('pairs_then_ultras')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[8.5px] font-black uppercase flex items-center gap-1 cursor-pointer"
                      >
                        <Wand2 className="w-3 h-3" /> Auto-Order: Pairs A–Z → Ultras Last
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutoAssignCardNumberOrder('by_rarity')}
                        className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[8.5px] font-black uppercase cursor-pointer"
                      >
                        C → R → U
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutoAssignCardNumberOrder('alphabetical')}
                        className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[8.5px] font-black uppercase cursor-pointer"
                      >
                        A–Z
                      </button>
                    </div>
                  )}
                </div>

                {orderedSelectedPackCards.length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-zinc-800 rounded-xl text-[11px] font-bold text-zinc-500">
                    No cards assigned yet ({activeTargetSlots} open slots reserved) — click character pairs in Step 2 above to build your numbered checklist.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                    {orderedSelectedPackCards.map((c, idx) => {
                      const normR = normalizeRarity(c.rarity);
                      const seqStr = padCardNumber(idx + 1);
                      return (
                        <div
                          key={c.id}
                          className="bg-black border border-zinc-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[9px] font-mono font-black text-zinc-500">#</span>
                              <input
                                type="number"
                                min={1}
                                max={orderedSelectedPackCards.length}
                                value={idx + 1}
                                onChange={e =>
                                  handleJumpChecklistSlotToNumber(idx, Number(e.target.value))
                                }
                                title="Type slot number to jump directly"
                                className="w-11 bg-zinc-900 border border-zinc-700 rounded px-1 py-0.5 text-center text-[10px] font-mono font-black text-[#fe9a00]"
                              />
                            </div>

                            <img
                              src={c.popout_layer_url || c.front_image_url}
                              alt=""
                              className="w-6 h-8 rounded object-cover bg-zinc-900 shrink-0"
                            />

                            <span className="text-xs font-black text-white truncate">
                              NO.{seqStr} — {c.name}
                            </span>

                            <span
                              className={`px-1.5 py-0.5 rounded text-[7.5px] font-black uppercase shrink-0 ${
                                normR === 'ultra_rare'
                                  ? 'bg-yellow-300/20 text-yellow-300 border border-yellow-300/40'
                                  : normR === 'rare'
                                  ? 'bg-purple-500/20 text-purple-300 border border-purple-400/40'
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                              }`}
                            >
                              {normR.replace('_', ' ')}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveChecklistSlot(idx, -1)}
                              className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderedSelectedPackCards.length - 1}
                              onClick={() => handleMoveChecklistSlot(idx, 1)}
                              className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSingleCardInPack(String(c.id))}
                              className="p-1 rounded bg-zinc-900 hover:bg-red-950 text-zinc-500 hover:text-red-400 cursor-pointer"
                              title="Remove from Pack (stays in Vault)"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {openTargetSlots > 0 && (
                      <div className="bg-black/50 border border-dashed border-zinc-800 rounded-xl px-3 py-2 text-[10px] font-mono font-bold text-zinc-500">
                        NO.{padCardNumber(orderedSelectedPackCards.length + 1)} – NO.
                        {padCardNumber(activeTargetSlots)} • {openTargetSlots} open slots reserved for future additions
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* STEP 4: ODDS, LAUNCH RATE-UP WINDOW, PITY, 0/+1/+2 DUPE HYPES & RULES PREVIEW */}
              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> Step 4 — Drop Odds, Launch Rate-Up &amp; 1-Action Dupe Economy
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-purple-300 mb-1">
                      {packForm.cards_per_pack >= 3
                        ? `Slot ${packForm.cards_per_pack - 1} Rare % (${
                            100 - packForm.slot3_rare_odds
                          }% Common)`
                        : 'Flex Slot Rare % (Requires 3+ Cards)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={packForm.cards_per_pack < 3}
                      value={packForm.slot3_rare_odds}
                      onChange={e =>
                        setPackForm({ ...packForm, slot3_rare_odds: Number(e.target.value) })
                      }
                      className="w-full bg-black border border-purple-500/40 rounded-lg px-3 py-1.5 text-xs font-black text-purple-200 disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                      Slot {Math.max(1, packForm.cards_per_pack)} Ultra % (
                      {100 - packForm.slot4_ultra_odds}% Rare)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={Boolean(packForm.pinned_slot4_card_id)}
                      value={packForm.slot4_ultra_odds}
                      onChange={e =>
                        setPackForm({ ...packForm, slot4_ultra_odds: Number(e.target.value) })
                      }
                      className="w-full bg-black border border-yellow-400/50 rounded-lg px-3 py-1.5 text-xs font-black text-yellow-300 disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-amber-300 mb-1">
                      Ultra Hard Pity (Packs)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={50}
                      disabled={!packForm.counts_toward_pity}
                      value={packForm.pity_threshold}
                      onChange={e =>
                        setPackForm({ ...packForm, pity_threshold: Number(e.target.value) })
                      }
                      className="w-full bg-black border border-amber-400/50 rounded-lg px-3 py-1.5 text-xs font-black text-amber-300 disabled:opacity-40"
                    />
                  </div>
                </div>

                {/* ⚡ NEW SET LAUNCH RATE-UP WINDOW (AUTO-REVERTS TO STANDARD ODDS AFTER CUTOFF!) */}
                <div className="bg-emerald-950/25 border border-emerald-500/40 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[9.5px] font-black uppercase tracking-wider text-emerald-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packForm.launch_boost_enabled}
                        onChange={e =>
                          setPackForm(prev => ({
                            ...prev,
                            launch_boost_enabled: e.target.checked,
                            launch_boost_until_local:
                              e.target.checked && !prev.launch_boost_until_local
                                ? buildFutureLocalInput(7)
                                : prev.launch_boost_until_local
                          }))
                        }
                        className="accent-emerald-400 w-4 h-4 cursor-pointer"
                      />
                      <Zap className="w-3.5 h-3.5 text-emerald-300" />
                      <span>New Set Launch Rate-Up Window (Auto-Reverts After Cutoff)</span>
                    </label>

                    {packForm.launch_boost_enabled && (
                      <div className="flex items-center gap-1">
                        {[
                          { label: '+48h', days: 2 },
                          { label: '+7 Days', days: 7 },
                          { label: '+14 Days', days: 14 }
                        ].map(p => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() =>
                              setPackForm(prev => ({
                                ...prev,
                                launch_boost_until_local: buildFutureLocalInput(p.days)
                              }))
                            }
                            className="px-2 py-0.5 rounded bg-black hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 text-[8px] font-black uppercase cursor-pointer"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {packForm.launch_boost_enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      <div>
                        <label className="block text-[8px] font-black uppercase text-purple-200 mb-1">
                          Boosted Flex Rare %
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={packForm.launch_slot3_rare_odds}
                          onChange={e =>
                            setPackForm(prev => ({
                              ...prev,
                              launch_slot3_rare_odds: Number(e.target.value)
                            }))
                          }
                          className="w-full bg-black border border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-xs font-black text-emerald-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black uppercase text-yellow-200 mb-1">
                          Boosted Climax Ultra %
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={packForm.launch_slot4_ultra_odds}
                          onChange={e =>
                            setPackForm(prev => ({
                              ...prev,
                              launch_slot4_ultra_odds: Number(e.target.value)
                            }))
                          }
                          className="w-full bg-black border border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black uppercase text-emerald-300 mb-1">
                          Rate-Up Ends At
                        </label>
                        <input
                          type="datetime-local"
                          value={packForm.launch_boost_until_local}
                          onChange={e =>
                            setPackForm(prev => ({
                              ...prev,
                              launch_boost_until_local: e.target.value
                            }))
                          }
                          className="w-full bg-black border border-emerald-500/40 rounded-lg px-2 py-1.5 text-[10.5px] font-bold text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-black border border-amber-500/40 rounded-xl p-3 space-y-2">
                  <label className="block text-[9px] font-black uppercase text-yellow-300">
                    Optional Final Slot Pinned Card Override (For Special Bundle / Promo Packs)
                  </label>
                  <select
                    value={packForm.pinned_slot4_card_id}
                    onChange={e => {
                      const val = e.target.value;
                      setPackForm(prev => ({
                        ...prev,
                        pinned_slot4_card_id: val,
                        counts_toward_pity: val ? false : true
                      }));
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <option value="">
                      -- Standard Climax Roll ({100 - packForm.slot4_ultra_odds}% Rare /{' '}
                      {packForm.slot4_ultra_odds}% Ultra Rare) --
                    </option>
                    {cards
                      .filter(c => !c.is_secret_preview)
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          Lock Final Slot → {c.name} ({normalizeRarity(c.rarity).toUpperCase()})
                        </option>
                      ))}
                  </select>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-[9px] font-black uppercase text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packForm.counts_toward_pity}
                        onChange={e =>
                          setPackForm({ ...packForm, counts_toward_pity: e.target.checked })
                        }
                        className="accent-[#fe9a00]"
                      />
                      <span>Enable {packForm.pity_threshold}-Pack Ultra Pity Counter</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[9px] font-black uppercase text-amber-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packForm.featured_rate_up_enabled}
                        onChange={e =>
                          setPackForm({
                            ...packForm,
                            featured_rate_up_enabled: e.target.checked
                          })
                        }
                        className="accent-[#fe9a00]"
                      />
                      <span>Enable 50% Featured Rate-Up on Ultra Hits</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-zinc-400 mb-1">
                      Common Dupe Hypes (0 = Reroll)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={packForm.dupe_hypes_common}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          dupe_hypes_common: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-purple-300 mb-1">
                      Rare Dupe Hypes (+1)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={packForm.dupe_hypes_rare}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          dupe_hypes_rare: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-purple-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[8.5px] font-black uppercase text-yellow-300 mb-1">
                      Ultra Dupe Hypes (+2)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={packForm.dupe_hypes_ultra}
                      onChange={e =>
                        setPackForm({
                          ...packForm,
                          dupe_hypes_ultra: Math.max(0, Number(e.target.value) || 0)
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300"
                    />
                  </div>
                </div>

                <div className="bg-black/90 border border-zinc-800 rounded-xl p-3 space-y-2">
                  <span className="text-[8.5px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1">
                    <Info className="w-3 h-3" /> Live Public Rules &amp; Odds Disclaimer Preview (Auto-Synced to Store &amp; Opener)
                  </span>
                  <div className="space-y-1 text-[10px] font-bold">
                    {liveRulesDisclaimerSlots.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="flex items-center justify-between border-b border-zinc-900 pb-0.5"
                      >
                        <span className={row.toneClass}>{row.slotLabel}</span>
                        <span className="text-white font-mono">{row.oddsLabel}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[9.5px] font-bold text-zinc-400 leading-snug">
                    • {activeTargetSlots} Total Set Slots ({orderedSelectedPackCards.length} Filled,{' '}
                    {openTargetSlots} Open) • {packForm.cards_per_pack} Distinct Cards/Pack •{' '}
                    {packForm.counts_toward_pity && !pinnedCardForPreview
                      ? `${packForm.pity_threshold}-Pack Ultra Pity Active`
                      : 'Promo/Pinned Pack (No Pity Increment)'}{' '}
                    {isDraftLaunchBoostActive ? '• ⚡ Launch Rate-Up Active ' : ''}
                    {packForm.featured_rate_up_enabled ? '• 50% Featured Ultra Rate-Up ' : ''}• 1
                    Wildcard Dupe Action/Pack: Common 1x Reroll ({packForm.dupe_hypes_common} Hypes) /
                    Rare +{packForm.dupe_hypes_rare} / Ultra +{packForm.dupe_hypes_ultra} Hypes.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-lg"
              >
                {saving
                  ? 'Saving Pack & Stamping Card Numbers...'
                  : editingPackId
                  ? `Update Booster Pack (${orderedSelectedPackCards.length}/${activeTargetSlots} Slots Filled)`
                  : `+ Save Booster Pack (${orderedSelectedPackCards.length}/${activeTargetSlots} Slots Filled)`}
              </button>
            </div>

            {/* WRAPPER PREVIEW + REUSABLE FOIL WRAPPER LIBRARY */}
            <div className="lg:col-span-5 flex flex-col items-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
              <div className="w-full flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Crop className="w-3.5 h-3.5" /> Foil Wrapper Artwork &amp; Library
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setWrapperCrop({ x: 50, y: 50, zoom: 100, sheen: true, ripY: 15 })
                  }
                  className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[8.5px] font-black uppercase text-zinc-300 cursor-pointer"
                >
                  Reset Framing
                </button>
              </div>

              <div className="w-48 py-1">
                <FoilPackWrapperVisual
                  wrapperUrl={composedWrapperUrl}
                  title={packForm.title}
                  showTearGuide={true}
                  interactivePan={true}
                  onRipYChange={nextRipY => setWrapperCrop(prev => ({ ...prev, ripY: nextRipY }))}
                  onPanMove={(dx, dy) =>
                    setWrapperCrop(prev => ({
                      ...prev,
                      x: Math.max(0, Math.min(100, prev.x + dx)),
                      y: Math.max(0, Math.min(100, prev.y + dy))
                    }))
                  }
                />
              </div>

              <div className="w-full bg-black border border-zinc-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[8.5px] font-black uppercase text-zinc-400">
                    Wrapper Zoom ({Math.round(wrapperCrop.zoom)}%)
                  </span>
                  <label className="flex items-center gap-1.5 text-[8.5px] font-black uppercase text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wrapperCrop.sheen}
                      onChange={e =>
                        setWrapperCrop(prev => ({ ...prev, sheen: e.target.checked }))
                      }
                      className="accent-[#fe9a00]"
                    />
                    <span>Foil Sheen</span>
                  </label>
                </div>
                <input
                  type="range"
                  min={100}
                  max={240}
                  value={wrapperCrop.zoom}
                  onChange={e =>
                    setWrapperCrop(prev => ({ ...prev, zoom: Number(e.target.value) }))
                  }
                  className="w-full accent-[#fe9a00]"
                />
              </div>

              <div className="w-full space-y-2">
                <GraphicAssetLibraryPicker
                  defaultCategory="foil_wrapper"
                  buttonLabel="Choose from Foil Wrapper Library"
                  currentUrl={wrapperCleanUrl}
                  onSelect={url => {
                    setWrapperCleanUrl(url);
                    setWrapperCrop(prev => ({ ...prev, x: 50, y: 50, zoom: 100 }));
                    if (setIsDirty) setIsDirty(true);
                  }}
                />
                <Dropzone
                  label="+ Upload New Foil Wrapper (Auto-Saves to Library)"
                  height="p-2.5"
                  folderPath="foil-wrappers"
                  onUploadComplete={(url: string) => {
                    setWrapperCleanUrl(url);
                    setWrapperCrop(prev => ({ ...prev, x: 50, y: 50, zoom: 100 }));
                    saveGraphicAssetRecord({
                      title: `${packForm.title || 'Booster Pack'} Wrapper`,
                      category: 'foil_wrapper',
                      image_url: url
                    }).catch(() => {});
                    if (setIsDirty) setIsDirty(true);
                  }}
                />
                <button
                  type="button"
                  disabled={savingWrapper}
                  onClick={handleSaveWrapperOnly}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/60 font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40"
                >
                  {savingWrapper ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{editingPackId ? 'Save Wrapper Changes' : 'Save Wrapper Draft'}</span>
                </button>
              </div>

              <p className="text-[9.5px] font-bold text-zinc-500 text-center leading-relaxed">
                Storefront pricing &amp; live shelf visibility for saved packs are managed in{' '}
                <strong className="text-amber-300">
                  Marketing &amp; Economy → In-App Store Manager
                </strong>
                .
              </p>
            </div>
          </form>

          {/* SAVED PACKS LIST */}
          <div className="space-y-3">
            {packs.map(pk => {
              const poolInfo = resolvePackPool(pk);
              const totalSlots = resolvePackTargetSize(pk, poolInfo.effectiveCards.length);
              const openSlots = Math.max(0, totalSlots - poolInfo.effectiveCards.length);
              const pinnedCard = pk.pinned_slot4_card_id
                ? cards.find(c => String(c.id) === String(pk.pinned_slot4_card_id))
                : null;
              const pkBoostLive =
                Boolean(pk.launch_boost_enabled) &&
                (!pk.launch_boost_until || new Date(pk.launch_boost_until).getTime() > Date.now());

              return (
                <div
                  key={pk.id}
                  className="bg-black border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 shrink-0">
                      <FoilPackWrapperVisual
                        wrapperUrl={pk.wrapper_image_url || DEFAULT_WRAPPER_URL}
                        title={pk.title}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-black uppercase text-white">{pk.title}</h4>
                        <span className="px-2 py-0.5 rounded text-[8.5px] font-black uppercase bg-zinc-900 text-amber-300 border border-amber-500/30">
                          {pk.in_store
                            ? `Live in Store ($${Number(pk.price_dollars ?? 2.99).toFixed(2)})`
                            : 'Vault Draft (Price in Store Manager)'}
                        </span>
                        {pkBoostLive && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[8px] font-black uppercase inline-flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5" /> Launch Rate-Up Live
                          </span>
                        )}
                        {pinnedCard && (
                          <span className="px-2 py-0.5 rounded bg-yellow-400/20 border border-yellow-300/50 text-yellow-200 text-[8px] font-black uppercase">
                            Final Slot Pin: {pinnedCard.name}
                          </span>
                        )}
                      </div>

                      <p className="text-[10px] font-bold text-zinc-400">
                        {pk.cards_per_pack || 4} Cards/Pack • Set Slots:{' '}
                        <strong className="text-white">
                          {poolInfo.effectiveCards.length}/{totalSlots}
                        </strong>{' '}
                        ({openSlots} open •{' '}
                        <span className="text-sky-300">{poolInfo.counts.common}C</span> /{' '}
                        <span className="text-purple-300">{poolInfo.counts.rare}R</span> /{' '}
                        <span className="text-yellow-300">{poolInfo.counts.ultra_rare}U</span>) •{' '}
                        {pk.counts_toward_pity === false
                          ? 'No Pity Increment'
                          : `${pk.pity_threshold || 10}-Pack Pity`}{' '}
                        • Dupes: {pk.dupe_hypes_common ?? 0}/+{pk.dupe_hypes_rare ?? 1}/+
                        {pk.dupe_hypes_ultra ?? 2}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGiftPackTarget(pk)}
                      className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/50 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" /> Gift Pack
                    </button>

                    <button
                      type="button"
                      title="Attach to Bundle or Assign to Contest Rank"
                      onClick={() =>
                        setDeployTarget({
                          id: pk.id,
                          type: 'booster_pack',
                          title: pk.title,
                          subtitle: `${pk.cards_per_pack || 4} Cards/Pack • ${poolInfo.effectiveCards.length}/${totalSlots} Set Slots`,
                          imageUrl:
                            parseWrapperUrlCrop(pk.wrapper_image_url).cleanUrl ||
                            DEFAULT_WRAPPER_URL,
                          inStore: Boolean(pk.in_store),
                          priceDollars: Number(pk.price_dollars ?? 2.99)
                        })
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-amber-300 hover:text-black border border-amber-500/40 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Rocket className="w-3.5 h-3.5" /> Bundles &amp; Contests
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSimulatePackRip(pk)}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Test Rip
                    </button>

                    <button
                      type="button"
                      onClick={() => handleLoadPackForEdit(pk)}
                      className="p-2 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                      title="Edit Pack, Card Pairs & Checklist Order"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => requestDeletePackChallenge(pk)}
                      className="p-2 text-zinc-500 hover:text-red-400 cursor-pointer"
                      title="Protected Delete (Requires Confirmation Challenge)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
```

## File: supabase/functions/stripe-webhook/index.ts
```typescript
// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const DEV_STRIPE_CONNECT_ACCOUNT_ID = "acct_1US3pv2d62PnIfST";
const DEV_CUT_PERCENT = 7.5;
const MAX_CREATOR_POOL_PERCENT = 42.5; // 100% - 50% Sat AM Min - 7.5% Dev

const CREATOR_STRIPE_CONNECT_MAP: Record<string, string> = {
  "raymond brown": DEV_STRIPE_CONNECT_ACCOUNT_ID,
  "rayme3000": DEV_STRIPE_CONNECT_ACCOUNT_ID,
  "rayme3000@gmail.com": DEV_STRIPE_CONNECT_ACCOUNT_ID,
  "oscar fong": "acct_1USWwtGzA2Qad5v8",
  "odunze oguguo": "acct_1USiRECvtW3bYdhU",
  "whyt manga": "acct_1USiRECvtW3bYdhU",
  "odunze oguguo (whyt manga)": "acct_1USiRECvtW3bYdhU",
  "erick pedrucci": "acct_1USUE8GnNL3tCg0x",
  "eric pedrucci": "acct_1USUE8GnNL3tCg0x",
  "erick perducci": "acct_1USUE8GnNL3tCg0x",
  "eric perducci": "acct_1USUE8GnNL3tCg0x",
  "stefano romano": "acct_1USU8mKGryTzf1Ck",
  "jeyodin": "acct_1USMJFGv39K92CFY",
  "frank simmonds": "acct_1USDbD1EcQ1S1MjY",
  "effessart": "acct_1USDbD1EcQ1S1MjY",
  "austin harvey-younis": "acct_1UT6TNK9op8GbFK7",
  "austin harvey younis": "acct_1UT6TNK9op8GbFK7",
  "saturday.editorial@gmail.com": "acct_1UT6TNK9op8GbFK7",
  "frederick l. jones": "",
  "vee": "",
};

const buildCreatorReferralCode = (rawCreatorName?: string): string => {
  const withoutParens = String(rawCreatorName || "AM")
    .replace(/\([^)]*\)/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  const clean = withoutParens.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  return `VIP-${clean || "AM"}`;
};

const getCreatorReferralCodeVariants = (rawCreatorName?: string): string[] => {
  const variants = new Set<string>();
  if (!rawCreatorName) return [];
  const primary = buildCreatorReferralCode(rawCreatorName);
  variants.add(primary);
  variants.add(primary.replace(/^VIP-/, ""));

  const parenMatch = String(rawCreatorName).match(/\(([^)]+)\)/);
  if (parenMatch && parenMatch[1]) {
    const aliasCode = buildCreatorReferralCode(parenMatch[1]);
    variants.add(aliasCode);
    variants.add(aliasCode.replace(/^VIP-/, ""));
  }

  const rawFull = String(rawCreatorName)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);
  if (rawFull) {
    variants.add(`VIP-${rawFull}`);
    variants.add(rawFull);
  }
  return Array.from(variants);
};

const computeStripeFeeCents = (grossCents: number): number => {
  if (grossCents <= 0) return 0;
  return Math.round(grossCents * 0.029) + 30;
};

async function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string,
  secret: string
): Promise<boolean> {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(",").map((p) => p.trim());
  const tPart = parts.find((p) => p.startsWith("t="));
  const v1Parts = parts.filter((p) => p.startsWith("v1="));
  if (!tPart || v1Parts.length === 0) return false;
  const timestamp = tPart.slice(2);
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (isNaN(ageSec) || ageSec > 300) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${rawBody}`)
  );
  const expectedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return v1Parts.some((v) => v.slice(3) === expectedHex);
}

async function fetchOfficialStarterBundleProduct() {
  const { data: starterProd } = await supabase
    .from("in_app_store_products")
    .select("*")
    .eq("is_starter_bundle", true)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return starterProd || null;
}

async function deliverStarterHypeBoxOncePaid(opts: {
  userId: string;
  subscriptionId: string;
  starterHypeBoxId?: string;
  subPromoCfg?: any;
  markEditionOwned?: boolean;
}) {
  const { userId, subscriptionId, starterHypeBoxId, subPromoCfg, markEditionOwned = true } = opts;
  if (!userId || userId === "guest_checkout") return;

  const grantTag = `starter_bundle_paid_${subscriptionId || userId}`;
  const { data: existingGrant } = await supabase
    .from("user_hype_box_inbox")
    .select("id")
    .eq("user_id", userId)
    .filter("box_snapshot->>promo_tag", "eq", grantTag)
    .limit(1)
    .maybeSingle();

  if (existingGrant) return;

  const officialStarterProd = await fetchOfficialStarterBundleProduct();
  const editionKey = String(
    officialStarterProd?.starter_edition_key || "starter_v1"
  )
    .trim()
    .toLowerCase();

  if (markEditionOwned && editionKey) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("claimed_starter_editions")
      .eq("id", userId)
      .maybeSingle();
    const curEds: string[] = Array.isArray(prof?.claimed_starter_editions)
      ? prof.claimed_starter_editions
          .map((x: any) => String(x || "").trim().toLowerCase())
          .filter(Boolean)
      : [];
    if (!curEds.includes(editionKey)) {
      await supabase
        .from("profiles")
        .update({ claimed_starter_editions: [...curEds, editionKey] })
        .eq("id", userId);
    }
  }

  if (officialStarterProd) {
    const skinIds: string[] = Array.isArray(officialStarterProd.card_skin_ids)
      ? officialStarterProd.card_skin_ids.map(String)
      : [];
    let skinUrls: string[] = [];
    if (skinIds.length > 0) {
      const { data: skinRows } = await supabase
        .from("card_skins")
        .select("image_url")
        .in("id", skinIds);
      skinUrls = (skinRows || []).map((s: any) => s.image_url).filter(Boolean);
    }
    const avatarUrls: string[] = Array.isArray(officialStarterProd.avatar_urls)
      ? officialStarterProd.avatar_urls.filter(Boolean)
      : [];
    const packId = officialStarterProd.booster_pack_id
      ? String(officialStarterProd.booster_pack_id)
      : null;

    await supabase.from("user_hype_box_inbox").insert([
      {
        user_id: userId,
        title: `👑 ${officialStarterProd.title || "Official AM+ Starter Bundle"}`,
        sender_message:
          officialStarterProd.description ||
          "Welcome to Saturday AM+! Unseal your Golden Starter Box to claim your Exclusive Card Skins, Booster Pack, Avatars & Vaulted Hypes!",
        box_skin: "creator",
        status: "unopened",
        expires_at: null,
        box_snapshot: {
          title: `👑 ${officialStarterProd.title || "Official AM+ Starter Bundle"}`,
          box_skin: "creator",
          fixed_vaulted_hypes: Number(officialStarterProd.bonus_vaulted_hypes || 10),
          fixed_booster_pack_id: packId,
          fixed_skin_url: skinUrls[0] || null,
          fixed_avatar_url: avatarUrls[0] || null,
          fixed_bundle_items: {
            booster_pack_ids: packId ? [packId] : [],
            skin_urls: skinUrls,
            avatar_urls: avatarUrls,
            trading_card_ids: [],
            book_ids: [],
          },
          random_rolls_count: 0,
          starter_edition_key: editionKey,
          promo_tag: grantTag,
        },
      },
    ]);
    return;
  }

  const targetBoxId = String(
    starterHypeBoxId || subPromoCfg?.starter_hype_box_id || ""
  ).trim();

  let boxTemplate: any = null;
  if (targetBoxId) {
    const { data: foundBox } = await supabase
      .from("collectable_hype_boxes")
      .select("*")
      .eq("id", targetBoxId)
      .maybeSingle();
    boxTemplate = foundBox;
  }

  if (boxTemplate) {
    await supabase.from("user_hype_box_inbox").insert([
      {
        user_id: userId,
        hype_box_id: boxTemplate.id,
        title: boxTemplate.title || "👑 Official AM+ Starter Bundle",
        sender_message:
          boxTemplate.sender_message ||
          "Welcome to Saturday AM+! Unseal your Golden Hype Starter Box to claim your rewards!",
        box_skin: boxTemplate.box_skin || "creator",
        custom_box_image_url: boxTemplate.custom_box_image_url || null,
        status: "unopened",
        expires_at: null,
        box_snapshot: { ...boxTemplate, promo_tag: grantTag },
      },
    ]);
    return;
  }

  const [{ data: skins }, { data: packs }, { data: avatars }] = await Promise.all([
    supabase
      .from("card_skins")
      .select("image_url")
      .eq("is_active", true)
      .eq("is_default_skin", false)
      .order("created_at", { ascending: false })
      .limit(2),
    supabase
      .from("trading_card_packs")
      .select("id")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("avatars")
      .select("image_url")
      .eq("is_free_starter", false)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const skinUrls = (skins || []).map((s: any) => s.image_url).filter(Boolean);
  const avatarUrls = (avatars || []).map((a: any) => a.image_url).filter(Boolean);
  const packId = packs?.[0]?.id || null;

  await supabase.from("user_hype_box_inbox").insert([
    {
      user_id: userId,
      title: "👑 Official AM+ Starter Bundle",
      sender_message:
        "Welcome to Saturday AM+! Unseal your Golden Hype Starter Box to claim your 2 Hype Card Skins, 5 Exclusive Avatars, +10 Vaulted Hypes, and 4-Card Booster Pack!",
      box_skin: "creator",
      status: "unopened",
      expires_at: null,
      box_snapshot: {
        title: "👑 Official AM+ Starter Bundle",
        box_skin: "creator",
        fixed_vaulted_hypes: 10,
        fixed_booster_pack_id: packId,
        fixed_skin_url: skinUrls[0] || null,
        fixed_avatar_url: avatarUrls[0] || null,
        fixed_bundle_items: {
          booster_pack_ids: packId ? [String(packId)] : [],
          skin_urls: skinUrls,
          avatar_urls: avatarUrls,
          trading_card_ids: [],
          book_ids: [],
        },
        random_rolls_count: 0,
        starter_edition_key: editionKey || "starter_v1",
        promo_tag: grantTag,
      },
    },
  ]);
}

async function deliverSingleRandomLoyaltyBox(opts: {
  userId: string;
  promoTag: string;
  title: string;
  senderMessage: string;
  boxSkin?: string;
  ultraOdds?: number;
}) {
  const { userId, promoTag, title, senderMessage, boxSkin = "creator", ultraOdds = 8 } = opts;
  if (!userId || userId === "guest_checkout") return;

  const { data: existing } = await supabase
    .from("user_hype_box_inbox")
    .select("id")
    .eq("user_id", userId)
    .filter("box_snapshot->>promo_tag", "eq", promoTag)
    .limit(1)
    .maybeSingle();

  if (existing) return;

  await supabase.from("user_hype_box_inbox").insert([
    {
      user_id: userId,
      title,
      sender_message: senderMessage,
      box_skin: boxSkin,
      status: "unopened",
      expires_at: null,
      box_snapshot: {
        title,
        box_skin: boxSkin,
        random_rolls_count: 1,
        pool_include_cards: true,
        pool_include_avatars: true,
        pool_include_skins: true,
        pool_include_hypes: true,
        pool_weight_cards: 50,
        pool_weight_avatars: 25,
        pool_weight_skins: 10,
        pool_weight_hypes: 15,
        pool_hypes_min: 5,
        pool_hypes_max: 15,
        odds_common: Math.max(0, 100 - 28 - ultraOdds),
        odds_rare: 28,
        odds_ultra_rare: ultraOdds,
        promo_tag: promoTag,
      },
    },
  ]);
}

Deno.serve(async (req: Request) => {
  try {
    const rawBody = await req.text();
    const k1 = (Deno.env.get("NEW LIVE KEY") ?? "").trim();
    const k2 = (Deno.env.get("STRIPE_SECRET_KEY") ?? "").trim();
    const stripeSecretKey =
      [k1, k2].find((k) => k.startsWith("sk_") || k.startsWith("rk_")) ?? k1 ?? k2;

    const webhookSecret = (Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "").trim();
    const stripeSig = req.headers.get("stripe-signature") ?? "";
    let event: any = null;

    if (webhookSecret) {
      const validSig = await verifyStripeWebhookSignature(rawBody, stripeSig, webhookSecret);
      if (!validSig) {
        console.error("Rejected invalid Stripe webhook signature");
        return new Response("Invalid Stripe signature", { status: 401 });
      }
      event = JSON.parse(rawBody);
    } else {
      const parsed = JSON.parse(rawBody);
      const evtId = String(parsed?.id ?? "").trim();
      if (!evtId.startsWith("evt_") || !stripeSecretKey) {
        return new Response("Unauthorized webhook payload", { status: 401 });
      }
      const verifyRes = await fetch(
        `https://api.stripe.com/v1/events/${encodeURIComponent(evtId)}`,
        {
          headers: { "Authorization": `Bearer ${stripeSecretKey}` },
        }
      );
      if (!verifyRes.ok) {
        console.error("Rejected unverified Stripe event ID:", evtId);
        return new Response("Unverified Stripe event", { status: 401 });
      }
      event = await verifyRes.json();
    }

    const { data: settings } = await supabase
      .from("app_settings")
      .select(
        "resend_api_key, moderator_emails, premium_hype_allowance, referral_bounty_config, subscription_promo_config"
      )
      .eq("id", 1)
      .maybeSingle();

    const proAllowance = Number(settings?.premium_hype_allowance ?? 3);
    const referralConfig = settings?.referral_bounty_config || {};
    const subPromoCfg = settings?.subscription_promo_config || {};

    const resolvePartnerByNameOrCode = async (
      nameOrEmail?: string,
      referralCode?: string
    ): Promise<{ connectId: string; partnerName: string; role: string }> => {
      const cleanTarget = String(nameOrEmail ?? "").trim().replace(/\s+/g, " ").toLowerCase();
      const cleanCode = String(referralCode ?? "").trim().toUpperCase();

      const { data: scRows } = await supabase
        .from("series_creators")
        .select("name, email, role, stripe_account_id");

      const { data: profRows } = await supabase
        .from("profiles")
        .select(
          "username, first_name, last_name, email, role, linked_creator_name, referral_code, stripe_account_id"
        );

      if (cleanTarget) {
        if (cleanTarget in CREATOR_STRIPE_CONNECT_MAP) {
          return {
            connectId: CREATOR_STRIPE_CONNECT_MAP[cleanTarget],
            partnerName: nameOrEmail || cleanTarget,
            role: "creator",
          };
        }
        const matchedSc = (scRows ?? []).find((r: any) => {
          const rName = String(r.name ?? "").trim().toLowerCase();
          const rEmail = String(r.email ?? "").trim().toLowerCase();
          return (
            rName === cleanTarget ||
            rEmail === cleanTarget ||
            (cleanTarget.length >= 6 &&
              (rName.includes(cleanTarget) || cleanTarget.includes(rName)))
          );
        });
        if (matchedSc) {
          const dbStripe = String(matchedSc.stripe_account_id ?? "").trim();
          const rLower = String(matchedSc.name ?? "").trim().toLowerCase();
          const resolvedId =
            dbStripe.toUpperCase() === "SATURDAY_AM"
              ? ""
              : dbStripe.startsWith("acct_")
              ? dbStripe
              : CREATOR_STRIPE_CONNECT_MAP[rLower] ?? "";
          return {
            connectId: resolvedId,
            partnerName: matchedSc.name,
            role: "creator",
          };
        }
      }

      if (cleanCode) {
        for (const sc of scRows ?? []) {
          const variants = getCreatorReferralCodeVariants(sc.name);
          if (variants.includes(cleanCode)) {
            const dbStripe = String(sc.stripe_account_id ?? "").trim();
            const rLower = String(sc.name ?? "").trim().toLowerCase();
            let resolvedId =
              dbStripe.toUpperCase() === "SATURDAY_AM"
                ? ""
                : dbStripe.startsWith("acct_")
                ? dbStripe
                : CREATOR_STRIPE_CONNECT_MAP[rLower] ?? "";

            if (!resolvedId) {
              for (const [k, v] of Object.entries(CREATOR_STRIPE_CONNECT_MAP)) {
                if (v && k.length >= 6 && (rLower.includes(k) || k.includes(rLower))) {
                  resolvedId = v;
                  break;
                }
              }
            }

            const linkedProf = (profRows ?? []).find(
              (p: any) =>
                String(p.linked_creator_name ?? "").trim().toLowerCase() === rLower
            );
            return {
              connectId: resolvedId,
              partnerName: sc.name,
              role: String(linkedProf?.role || "creator").toLowerCase(),
            };
          }
        }

        for (const p of profRows ?? []) {
          const pCode = String(p.referral_code ?? "").trim().toUpperCase();
          const pLinked = String(p.linked_creator_name ?? "").trim();
          const pFull = `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim();
          const pUser = String(p.username ?? "").trim();
          const allVariants = new Set([
            pCode,
            ...getCreatorReferralCodeVariants(pLinked),
            ...getCreatorReferralCodeVariants(pFull),
            ...getCreatorReferralCodeVariants(pUser),
          ]);

          if (allVariants.has(cleanCode)) {
            const lookupName = (pLinked || pFull || pUser).toLowerCase();
            const pEmail = String(p.email ?? "").trim().toLowerCase();
            const pStripe = String(p.stripe_account_id ?? "").trim();
            const resolvedId = pStripe.startsWith("acct_")
              ? pStripe
              : CREATOR_STRIPE_CONNECT_MAP[pEmail] ||
                CREATOR_STRIPE_CONNECT_MAP[lookupName] ||
                "";
            return {
              connectId: resolvedId,
              partnerName: pLinked || pFull || pUser || cleanCode,
              role: String(p.role || "creator").toLowerCase(),
            };
          }
        }
      }

      if (cleanTarget) {
        for (const [key, acctId] of Object.entries(CREATOR_STRIPE_CONNECT_MAP)) {
          if (acctId && key.length >= 6 && (cleanTarget.includes(key) || key.includes(cleanTarget))) {
            return { connectId: acctId, partnerName: nameOrEmail || key, role: "creator" };
          }
        }
      }

      return { connectId: "", partnerName: nameOrEmail || cleanCode || "", role: "creator" };
    };

    const executeStripeTransfer = async (opts: {
      destinationAcct: string;
      amountCents: number;
      description: string;
      sourceChargeId?: string;
      idempotencyKey: string;
      metadata?: Record<string, string>;
    }) => {
      if (!stripeSecretKey || !opts.destinationAcct.startsWith("acct_") || opts.amountCents <= 0) {
        return null;
      }

      const buildTransferBody = (includeSourceTx: boolean) => {
        const params = new URLSearchParams();
        params.append("amount", String(Math.round(opts.amountCents)));
        params.append("currency", "usd");
        params.append("destination", opts.destinationAcct);
        params.append("description", opts.description);
        if (includeSourceTx && opts.sourceChargeId && opts.sourceChargeId.startsWith("ch_")) {
          params.append("source_transaction", opts.sourceChargeId);
        }
        if (opts.metadata) {
          for (const [k, v] of Object.entries(opts.metadata)) {
            params.append(`metadata[${k}]`, String(v));
          }
        }
        return params.toString();
      };

      try {
        let res = await fetch("https://api.stripe.com/v1/transfers", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${stripeSecretKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
            "Idempotency-Key": opts.idempotencyKey,
          },
          body: buildTransferBody(true),
        });

        let data = await res.json();

        if (!res.ok && opts.sourceChargeId) {
          res = await fetch("https://api.stripe.com/v1/transfers", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${stripeSecretKey}`,
              "Content-Type": "application/x-www-form-urlencoded",
              "Idempotency-Key": `${opts.idempotencyKey}_nosrc`,
            },
            body: buildTransferBody(false),
          });
          data = await res.json();
        }

        if (!res.ok) {
          console.error(`Stripe Transfer to ${opts.destinationAcct} failed:`, data?.error?.message);
          return null;
        }
        return data;
      } catch (err: any) {
        console.error("Stripe Transfer Exception:", err.message);
        return null;
      }
    };

    const checkChargeAlreadyHasDevAutoSplit = async (
      chargeId?: string,
      subscriptionId?: string
    ): Promise<{ hasAutoDevSplit: boolean; resolvedChargeId: string }> => {
      if (!stripeSecretKey) return { hasAutoDevSplit: false, resolvedChargeId: chargeId || "" };
      try {
        if (chargeId && chargeId.startsWith("ch_")) {
          const chRes = await fetch(
            `https://api.stripe.com/v1/charges/${encodeURIComponent(chargeId)}`,
            {
              headers: { "Authorization": `Bearer ${stripeSecretKey}` },
            }
          );
          if (chRes.ok) {
            const chData = await chRes.json();
            if (chData?.transfer_data?.destination === DEV_STRIPE_CONNECT_ACCOUNT_ID) {
              return { hasAutoDevSplit: true, resolvedChargeId: chargeId };
            }
          }
        }
        if (subscriptionId && subscriptionId.startsWith("sub_")) {
          const subRes = await fetch(
            `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
            { headers: { "Authorization": `Bearer ${stripeSecretKey}` } }
          );
          if (subRes.ok) {
            const subData = await subRes.json();
            if (subData?.transfer_data?.destination === DEV_STRIPE_CONNECT_ACCOUNT_ID) {
              return { hasAutoDevSplit: true, resolvedChargeId: chargeId || "" };
            }
          }
        }
      } catch {}
      return { hasAutoDevSplit: false, resolvedChargeId: chargeId || "" };
    };

    const processSubscriptionPayoutSplits = async (opts: {
      uniqueEventId: string;
      amountPaidCents: number;
      sourceChargeId?: string;
      subscriptionId?: string;
      billingReason?: string;
      subMetadata: Record<string, any>;
    }) => {
      if (opts.amountPaidCents <= 0) return { devTransfer: null, referralTransfer: null };

      const meta = opts.subMetadata ?? {};
      const subUserId = String(meta.userId ?? meta.user_id ?? "").trim();
      const referralCode = String(meta.referralCode ?? "").trim().toUpperCase();
      const referralPartnerName = String(meta.referralPartnerName ?? "").trim();

      const { hasAutoDevSplit } = await checkChargeAlreadyHasDevAutoSplit(
        opts.sourceChargeId,
        opts.subscriptionId
      );

      let devTransfer = null;
      if (!hasAutoDevSplit) {
        const devCutCents = Math.round(opts.amountPaidCents * (DEV_CUT_PERCENT / 100));
        if (DEV_STRIPE_CONNECT_ACCOUNT_ID.startsWith("acct_") && devCutCents > 0) {
          devTransfer = await executeStripeTransfer({
            destinationAcct: DEV_STRIPE_CONNECT_ACCOUNT_ID,
            amountCents: devCutCents,
            description: `7.5% Developer Cut ($${(devCutCents / 100).toFixed(2)}) on Saturday AM+ Subscription`,
            sourceChargeId: opts.sourceChargeId,
            idempotencyKey: `dev_cut_${opts.uniqueEventId}`,
            metadata: {
              type: "developer_cut",
              recipient: "Raymond Brown (rayme3000@gmail.com)",
              stripeAccountId: DEV_STRIPE_CONNECT_ACCOUNT_ID,
              percent: "7.5",
            },
          });
        }
      }

      let referralTransfer = null;
      if (referralCode && opts.amountPaidCents >= 900) {
        let subscriberProf: any = null;
        if (subUserId && subUserId !== "guest_checkout") {
          const { data: pRow } = await supabase
            .from("profiles")
            .select("id, referral_commission_paid_at, referred_at, linked_creator_name, username")
            .eq("id", subUserId)
            .maybeSingle();
          subscriberProf = pRow;
        }

        const alreadyPaidReferralOnce = Boolean(subscriberProf?.referral_commission_paid_at);

        let isExpiredWindow = false;
        if (subscriberProf?.referred_at) {
          const ageMs = Date.now() - new Date(subscriberProf.referred_at).getTime();
          if (ageMs > 366 * 24 * 60 * 60 * 1000) {
            isExpiredWindow = true;
          }
        }

        if (!alreadyPaidReferralOnce && !isExpiredWindow) {
          const resolvedPartner = await resolvePartnerByNameOrCode(
            referralPartnerName,
            referralCode
          );

          const subLinkedLower = String(subscriberProf?.linked_creator_name ?? "")
            .trim()
            .toLowerCase();
          const isSelfReferral =
            subLinkedLower &&
            resolvedPartner.partnerName &&
            subLinkedLower === resolvedPartner.partnerName.trim().toLowerCase();

          if (!isSelfReferral) {
            const effectiveRole =
              String(meta.referralRole || resolvedPartner.role || "creator").toLowerCase();
            const maxPoolCents = Math.floor(
              opts.amountPaidCents * (MAX_CREATOR_POOL_PERCENT / 100)
            );

            let grossBountyCents = 0;
            const metaGross = Number(meta.partnerCommissionDollars ?? -1);
            const override = referralConfig?.partner_overrides?.[referralCode];

            if (metaGross > 0) {
              grossBountyCents = Math.round(metaGross * 100);
            } else if (override) {
              grossBountyCents =
                override.mode === "percent"
                  ? Math.round(opts.amountPaidCents * (Number(override.value || 0) / 100))
                  : Math.round(Number(override.value || 5) * 100);
            } else if (referralConfig?.mode === "percent") {
              const pct =
                effectiveRole === "influencer"
                  ? Number(referralConfig.influencer_percent ?? 10)
                  : Number(referralConfig.creator_percent ?? 25);
              grossBountyCents = Math.round(opts.amountPaidCents * (pct / 100));
            } else {
              grossBountyCents =
                effectiveRole === "influencer"
                  ? Math.round(Number(referralConfig?.influencer_flat_dollars ?? 2.0) * 100)
                  : Math.round(Number(referralConfig?.creator_flat_dollars ?? 5.0) * 100);
            }

            grossBountyCents = Math.min(maxPoolCents, Math.max(0, grossBountyCents));

            const stripeFeeCents = computeStripeFeeCents(opts.amountPaidCents);
            const netCreatorReferralCents = Math.max(0, grossBountyCents - stripeFeeCents);

            if (resolvedPartner.connectId.startsWith("acct_") && netCreatorReferralCents > 0) {
              referralTransfer = await executeStripeTransfer({
                destinationAcct: resolvedPartner.connectId,
                amountCents: netCreatorReferralCents,
                description: `1-Time Annual Referral Bounty (${referralCode}) — $${(
                  grossBountyCents / 100
                ).toFixed(2)} less $${(stripeFeeCents / 100).toFixed(2)} Stripe fee`,
                sourceChargeId: opts.sourceChargeId,
                idempotencyKey: `ref_comm_yr1_${subUserId || opts.uniqueEventId}`,
                metadata: {
                  type: "referral_commission_year1",
                  referralCode,
                  partnerName: resolvedPartner.partnerName,
                  grossBountyDollars: (grossBountyCents / 100).toFixed(2),
                  stripeFeeDeductedDollars: (stripeFeeCents / 100).toFixed(2),
                  netTransferredDollars: (netCreatorReferralCents / 100).toFixed(2),
                },
              });
            }

            if (subUserId && subUserId !== "guest_checkout") {
              await supabase
                .from("profiles")
                .update({
                  referred_by_code: referralCode,
                  referral_commission_paid_at: new Date().toISOString(),
                })
                .eq("id", subUserId);
            }
          }
        }
      }

      return { devTransfer, referralTransfer };
    };
    const fetchCustomerEmailFromStripe = async (customerId: string): Promise<string> => {
      if (!customerId || !stripeSecretKey) return "";
      try {
        const res = await fetch(
          `https://api.stripe.com/v1/customers/${encodeURIComponent(customerId)}`,
          { headers: { "Authorization": `Bearer ${stripeSecretKey}` } }
        );
        if (res.ok) {
          const data = await res.json();
          return String(data.email ?? "").trim().toLowerCase();
        }
      } catch {}
      return "";
    };

    const downgradeUserPreserveStats = async (
      userId: string,
      customerEmail: string,
      reasonStatus: string
    ) => {
      let downgraded = false;
      if (userId) {
        const { error } = await supabase
          .from("profiles")
          .update({
            is_premium: false,
            subscription_status: reasonStatus,
            trial_ends_at: null,
            super_hypes_left: 1,
            hypes_remaining: 1,
          })
          .eq("id", userId);
        if (!error) downgraded = true;
      }
      if (!downgraded && customerEmail) {
        await supabase
          .from("profiles")
          .update({
            is_premium: false,
            subscription_status: reasonStatus,
            trial_ends_at: null,
            super_hypes_left: 1,
            hypes_remaining: 1,
          })
          .ilike("email", customerEmail);
      }
    };

    // 0. 7-DAY PRE-RENEWAL HYPE BOX (`invoice.upcoming`)
    if (event.type === "invoice.upcoming") {
      const invoice = event.data?.object ?? {};
      const subscriptionId = String(invoice.subscription ?? "").trim();
      const customerId = String(invoice.customer ?? "").trim();
      let subMeta =
        invoice.subscription_details?.metadata ??
        invoice.lines?.data?.[0]?.metadata ??
        invoice.metadata ??
        {};

      if ((!subMeta || !subMeta.userId) && subscriptionId && stripeSecretKey) {
        try {
          const sRes = await fetch(
            `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
            { headers: { Authorization: `Bearer ${stripeSecretKey}` } }
          );
          if (sRes.ok) {
            const sJson = await sRes.json();
            if (sJson?.metadata) subMeta = { ...sJson.metadata, ...subMeta };
          }
        } catch {}
      }

      let targetUserId = String(subMeta.userId ?? subMeta.user_id ?? "").trim();
      if (!targetUserId && customerId) {
        const { data: pByCust } = await supabase
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .maybeSingle();
        if (pByCust?.id) targetUserId = String(pByCust.id);
      }

      if (targetUserId) {
        const periodTag = String(
          invoice.period_end || invoice.next_payment_attempt || invoice.id || event.id
        );
        await deliverSingleRandomLoyaltyBox({
          userId: targetUserId,
          promoTag: `pre_renewal_inv_${periodTag}`,
          title: "⚡ VIP Renewal Week Thank-You Drop!",
          senderMessage:
            "Your Saturday AM+ membership renews next week — thank you for supporting indie manga creators! Enjoy this VIP Pre-Renewal Mystery Drop!",
          boxSkin: "holiday",
          ultraOdds: 10,
        });
      }

      return new Response(
        JSON.stringify({ received: true, action: "upcoming_renewal_box_checked" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // A. PAID SUBSCRIPTION INVOICES (IMMEDIATE, TRIAL CONVERSIONS, RENEWALS & LOYALTY DROPS)
    if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded") {
      const invoice = event.data?.object ?? {};
      const amountPaidCents = Number(invoice.amount_paid ?? 0);
      const chargeId = String(invoice.charge ?? "").trim();
      const subscriptionId = String(invoice.subscription ?? "").trim();
      const billingReason = String(invoice.billing_reason ?? "").trim();
      const customerId = String(invoice.customer ?? "").trim();
      let subMeta =
        invoice.subscription_details?.metadata ??
        invoice.lines?.data?.[0]?.metadata ??
        invoice.metadata ??
        {};

      if (
        (!subMeta || (!subMeta.userId && !subMeta.includesStarterBundle)) &&
        subscriptionId &&
        stripeSecretKey
      ) {
        try {
          const sRes = await fetch(
            `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
            { headers: { Authorization: `Bearer ${stripeSecretKey}` } }
          );
          if (sRes.ok) {
            const sJson = await sRes.json();
            if (sJson?.metadata) {
              subMeta = { ...sJson.metadata, ...subMeta };
            }
          }
        } catch {}
      }

      if (amountPaidCents > 0) {
        let paidUserId = String(subMeta.userId ?? subMeta.user_id ?? "").trim();
        if ((!paidUserId || paidUserId === "guest_checkout") && customerId) {
          const { data: pByCust } = await supabase
            .from("profiles")
            .select("id")
            .eq("stripe_customer_id", customerId)
            .maybeSingle();
          if (pByCust?.id) paidUserId = String(pByCust.id);
        }

        if (paidUserId && paidUserId !== "guest_checkout") {
          const isAnnualSub =
            subMeta.billingInterval === "year" ||
            subMeta.plan === "annual" ||
            subMeta.plan === "starter_bundle" ||
            subMeta.includesStarterBundle === "true" ||
            amountPaidCents >= 1500;

          const { data: curProf } = await supabase
            .from("profiles")
            .select("monthly_paid_cycles, claimed_starter_editions, subscription_started_at")
            .eq("id", paidUserId)
            .maybeSingle();

          const nextMonthlyCycles = !isAnnualSub
            ? Number(curProf?.monthly_paid_cycles || 0) + 1
            : Number(curProf?.monthly_paid_cycles || 0);

          await supabase
            .from("profiles")
            .update({
              is_premium: true,
              subscription_status: "active",
              trial_ends_at: null,
              billing_interval: isAnnualSub ? "year" : "month",
              subscription_plan:
                subMeta.plan || (isAnnualSub ? "annual" : "monthly"),
              subscription_started_at:
                curProf?.subscription_started_at || new Date().toISOString(),
              ...(!isAnnualSub ? { monthly_paid_cycles: nextMonthlyCycles } : {}),
            })
            .eq("id", paidUserId);

          const isStarterSub =
            subMeta.includesStarterBundle === "true" ||
            subMeta.plan === "starter_bundle" ||
            subMeta.xmas2026BonusPack === "true";

          if (isStarterSub) {
            await deliverStarterHypeBoxOncePaid({
              userId: paidUserId,
              subscriptionId,
              starterHypeBoxId: subMeta.starterHypeBoxId,
              subPromoCfg,
              markEditionOwned: true,
            });
          }

          // Unadvertised Loyalty Drops for Monthly PLUS subscribers:
          // • Month 3 (3rd paid invoice): Official AM+ Starter Bundle (or 1-Item Random Box if already owned)
          // • Month 6 (6th paid invoice): 1-Item Random Loyalty Box
          if (!isAnnualSub && nextMonthlyCycles === 3) {
            const officialStarter = await fetchOfficialStarterBundleProduct();
            const edKey = String(
              officialStarter?.starter_edition_key || "starter_v1"
            )
              .trim()
              .toLowerCase();
            const alreadyOwnedStarter = Array.isArray(curProf?.claimed_starter_editions) &&
              curProf.claimed_starter_editions
                .map((x: any) => String(x || "").trim().toLowerCase())
                .includes(edKey);

            if (!alreadyOwnedStarter) {
              await deliverStarterHypeBoxOncePaid({
                userId: paidUserId,
                subscriptionId: `${subscriptionId}_m3_loyalty`,
                starterHypeBoxId: subPromoCfg?.starter_hype_box_id,
                subPromoCfg,
                markEditionOwned: true,
              });
            } else {
              await deliverSingleRandomLoyaltyBox({
                userId: paidUserId,
                promoTag: `monthly_m3_loyalty_${subscriptionId}`,
                title: "👑 3-Month Saturday AM+ Loyalty Drop!",
                senderMessage:
                  "Thank you for 3 awesome months as a Saturday AM+ member! Unseal your surprise Golden Loyalty Box to reveal a free Mystery Vault Item!",
                boxSkin: "creator",
                ultraOdds: 8,
              });
            }
          } else if (!isAnnualSub && nextMonthlyCycles === 6) {
            await deliverSingleRandomLoyaltyBox({
              userId: paidUserId,
              promoTag: `monthly_m6_loyalty_${subscriptionId}`,
              title: "🔥 6-Month Half-Year VIP Hype Drop!",
              senderMessage:
                "Half a year rocking with Saturday AM+! Unseal your 6-Month Loyalty Box for a free Mystery Vault Item on us!",
              boxSkin: "creator",
              ultraOdds: 10,
            });
          }
        }

        const splits = await processSubscriptionPayoutSplits({
          uniqueEventId: String(invoice.id ?? event.id),
          amountPaidCents,
          sourceChargeId: chargeId,
          subscriptionId,
          billingReason,
          subMetadata: subMeta,
        });

        return new Response(
          JSON.stringify({
            received: true,
            action: "invoice_paid_splits_processed",
            amount_paid_cents: amountPaidCents,
            dev_transfer_id: splits.devTransfer?.id ?? null,
            referral_transfer_id: splits.referralTransfer?.id ?? null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    // B. CANCELLATIONS, MISSED PAYMENTS & SUBSCRIPTION STATUS UPDATES
    if (
      event.type === "customer.subscription.deleted" ||
      event.type === "customer.subscription.updated" ||
      event.type === "invoice.payment_failed"
    ) {
      const obj = event.data?.object ?? {};
      const subMeta = obj.metadata ?? obj.subscription_details?.metadata ?? {};
      const targetUserId = String(subMeta.userId ?? subMeta.user_id ?? "").trim();
      const customerId = String(obj.customer ?? "").trim();
      let customerEmail = String(obj.customer_email ?? "").trim().toLowerCase();

      if (!customerEmail && customerId) {
        customerEmail = await fetchCustomerEmailFromStripe(customerId);
      }

      if (event.type === "customer.subscription.deleted") {
        await downgradeUserPreserveStats(targetUserId, customerEmail, "canceled");
        return new Response(
          JSON.stringify({ received: true, action: "downgraded_on_cancel" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      if (event.type === "invoice.payment_failed") {
        await downgradeUserPreserveStats(targetUserId, customerEmail, "past_due");
        return new Response(
          JSON.stringify({ received: true, action: "downgraded_on_payment_failed" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      if (event.type === "customer.subscription.updated") {
        const subStatus = String(obj.status ?? "").toLowerCase();
        if (["canceled", "unpaid", "incomplete_expired", "past_due"].includes(subStatus)) {
          await downgradeUserPreserveStats(targetUserId, customerEmail, subStatus);
          return new Response(
            JSON.stringify({ received: true, action: `downgraded_${subStatus}` }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        } else if (["active", "trialing"].includes(subStatus)) {
          if (targetUserId) {
            await supabase
              .from("profiles")
              .update({
                is_premium: true,
                subscription_status: subStatus,
                ...(subStatus === "active" ? { trial_ends_at: null } : {}),
                super_hypes_left: proAllowance,
                hypes_remaining: proAllowance,
              })
              .eq("id", targetUserId);
          }
          return new Response(
            JSON.stringify({ received: true, action: `kept_active_${subStatus}` }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
      }
    }

    if (event.type !== "checkout.session.completed") {
      return new Response(JSON.stringify({ received: true, ignored: event.type }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const session = event.data?.object ?? {};
    const metadata = session.metadata ?? {};
    const metaType = String(metadata.type ?? "").trim().toLowerCase();
    const resendKey = (Deno.env.get("RESEND_API_KEY") ?? settings?.resend_api_key ?? "").trim();

    const adminEmailsSet = new Set<string>([
      "rayme3000@gmail.com",
      "publisher@saturday-am.com",
    ]);
    if (Array.isArray(settings?.moderator_emails)) {
      settings.moderator_emails.forEach((em: string) => {
        const cleanEm = String(em ?? "").trim().toLowerCase();
        if (cleanEm.includes("@")) adminEmailsSet.add(cleanEm);
      });
    }
    const adminEmails = Array.from(adminEmailsSet);

    const resolveChargeIdFromPaymentIntent = async (paymentIntentId?: string): Promise<string> => {
      const cleanPi = String(paymentIntentId || "").trim();
      if (!cleanPi || !stripeSecretKey) return "";
      try {
        const piRes = await fetch(
          `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(cleanPi)}`,
          { headers: { "Authorization": `Bearer ${stripeSecretKey}` } }
        );
        if (piRes.ok) {
          const piData = await piRes.json();
          if (piData?.latest_charge) return String(piData.latest_charge);
        }
      } catch {}
      return "";
    };

    // CASE 1: MULTI-CREATOR STORE BUNDLES, STARTER BUNDLES, DIGITAL ITEMS & BOOSTERS
    if (metaType === "themed_bundle" || metaType === "store_item") {
      const buyerUserId = String(
        metadata.userId ?? session.client_reference_id ?? ""
      ).trim();
      const productId = String(metadata.bundleId ?? "").replace(/^pack_/i, "").trim();
      const productTitle = String(metadata.bundleTitle ?? "Store Item").trim();
      const productType = String(metadata.productType ?? metaType).trim();
      const isBoosterPack = productType === "booster_pack";
      const isPlusCosmeticUpgrade = metadata.isPlusCosmeticUpgrade === "true";
      const grossCents = Number(session.amount_total ?? 0);
      const grossDollars = Number((grossCents / 100).toFixed(2));
      const stripeFeeDollars = Number((computeStripeFeeCents(grossCents) / 100).toFixed(2));
      const sessionId = String(session.id ?? `store_${Date.now()}`);

      const chargeId = await resolveChargeIdFromPaymentIntent(session.payment_intent);

      const devCents = Math.round(grossCents * (DEV_CUT_PERCENT / 100));
      const devDollars = Number((devCents / 100).toFixed(2));
      let devTransfer = null;
      if (devCents > 0 && DEV_STRIPE_CONNECT_ACCOUNT_ID.startsWith("acct_")) {
        devTransfer = await executeStripeTransfer({
          destinationAcct: DEV_STRIPE_CONNECT_ACCOUNT_ID,
          amountCents: devCents,
          description: `7.5% Dev Allocation on ${productTitle}`,
          sourceChargeId: chargeId,
          idempotencyKey: `store_dev_${sessionId}`,
          metadata: {
            type: "store_dev_cut",
            productId,
            productTitle,
            productType,
            percent: "7.5",
          },
        });
      }

      let parsedSplits: { name: string; cents: number; percent: number }[] = [];
      try {
        if (metadata.creatorSplitsJson) {
          parsedSplits = JSON.parse(metadata.creatorSplitsJson);
        }
      } catch {
        parsedSplits = [];
      }

      const maxPoolCents = Math.floor(grossCents * (MAX_CREATOR_POOL_PERCENT / 100));
      const rawSplitSum = parsedSplits.reduce((s, r) => s + Math.max(0, Number(r.cents || 0)), 0);
      const scale = rawSplitSum > maxPoolCents && rawSplitSum > 0 ? maxPoolCents / rawSplitSum : 1;

      let totalCreatorBountyCents = 0;
      let anyUnconnectedCreator = false;
      const ledgerCreatorSplits: any[] = [];

      for (let i = 0; i < parsedSplits.length; i++) {
        const sp = parsedSplits[i];
        const cName = String(sp.name || "").trim();
        const cCents = Math.round(Math.max(0, Number(sp.cents || 0)) * scale);
        if (!cName || cCents <= 0) continue;

        totalCreatorBountyCents += cCents;
        const resolved = await resolvePartnerByNameOrCode(cName);
        let transferred = false;
        let transferId: string | null = null;

        if (resolved.connectId.startsWith("acct_")) {
          const tRes = await executeStripeTransfer({
            destinationAcct: resolved.connectId,
            amountCents: cCents,
            description: `Store Commission: ${productTitle} (${cName})`,
            sourceChargeId: chargeId,
            idempotencyKey: `store_cr_${i}_${sessionId}`,
            metadata: {
              type: "store_creator_commission",
              productId,
              productTitle,
              productType,
              creatorName: cName,
            },
          });
          if (tRes?.id) {
            transferred = true;
            transferId = tRes.id;
          } else {
            anyUnconnectedCreator = true;
          }
        } else {
          anyUnconnectedCreator = true;
        }

        ledgerCreatorSplits.push({
          creator_name: cName,
          amount_dollars: Number((cCents / 100).toFixed(2)),
          percent: Number(((cCents / Math.max(1, grossCents)) * 100).toFixed(2)),
          stripe_account_id: resolved.connectId || null,
          payout_status: transferred ? "paid" : "pending",
          transfer_id: transferId,
        });
      }

      const totalCreatorBountyDollars = Number((totalCreatorBountyCents / 100).toFixed(2));
      const netSatAmDollars = Math.max(
        0,
        Number((grossDollars - stripeFeeDollars - totalCreatorBountyDollars - devDollars).toFixed(2))
      );

      if (buyerUserId && buyerUserId !== "guest_checkout" && productId) {
        const [{ data: buyerProf }, { data: existingSessionLedger }] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", buyerUserId).maybeSingle(),
          supabase
            .from("store_payout_ledger")
            .select("id")
            .eq("stripe_session_id", sessionId)
            .limit(1)
            .maybeSingle(),
        ]);

        if (isBoosterPack) {
          const { data: packRow } = await supabase
            .from("trading_card_packs")
            .select("*")
            .eq("id", productId)
            .maybeSingle();

          const packBonusHypes = !existingSessionLedger
            ? Number(packRow?.bonus_vaulted_hypes || 0)
            : 0;

          if (buyerProf && packBonusHypes > 0) {
            await supabase
              .from("profiles")
              .update({
                vaulted_hypes: Number(buyerProf.vaulted_hypes || 0) + packBonusHypes,
              })
              .eq("id", buyerUserId);
          }

          try {
            const { data: existingInbox } = await supabase
              .from("user_hype_box_inbox")
              .select("id, status, box_snapshot")
              .eq("user_id", buyerUserId)
              .order("created_at", { ascending: false })
              .limit(15);

            const alreadyHasSessionPack = (existingInbox || []).some(
              (row: any) => row?.box_snapshot?.stripe_session_id === sessionId
            );

            if (!alreadyHasSessionPack && packRow) {
              const boxSnap = {
                title: `⚡ Purchased Pack: ${packRow.title}`,
                sender_message:
                  "Thank you for your purchase! Slash open your 3D Foil Booster Pack below.",
                box_skin: "store_purchase",
                fixed_booster_pack_id: packRow.id,
                random_rolls_count: 0,
                stripe_session_id: sessionId,
              };

              await supabase.from("user_hype_box_inbox").insert([
                {
                  user_id: buyerUserId,
                  title: `⚡ Purchased Pack: ${packRow.title}`,
                  sender_message:
                    "Thank you for your purchase! Slash open your 3D Foil Booster Pack below.",
                  box_skin: "creator",
                  box_snapshot: boxSnap,
                  status: "unopened",
                },
              ]);
            }
          } catch (inboxErr: any) {
            console.warn("Optional inbox backup skipped:", inboxErr?.message);
          }
        } else {
          const [{ data: prodRow }, { data: existingProdLedger }] = await Promise.all([
            supabase
              .from("in_app_store_products")
              .select("*")
              .eq("id", productId)
              .maybeSingle(),
            supabase
              .from("store_payout_ledger")
              .select("id")
              .eq("user_id", buyerUserId)
              .eq("product_id", productId)
              .limit(1)
              .maybeSingle(),
          ]);

          if (prodRow && buyerProf) {
            const skinIds: string[] = Array.isArray(prodRow.card_skin_ids)
              ? prodRow.card_skin_ids.map(String)
              : [];
            let skinUrls: string[] = [];
            let stampedAutos: string[] = [];
            if (skinIds.length > 0) {
              const { data: skinRows } = await supabase
                .from("card_skins")
                .select("id, image_url, signature_stamps")
                .in("id", skinIds);
              skinUrls = (skinRows || []).map((s: any) => s.image_url).filter(Boolean);
              stampedAutos = (skinRows || []).flatMap((s: any) =>
                Array.isArray(s?.signature_stamps)
                  ? s.signature_stamps
                      .map((st: any) => String(st?.creator_name || "").trim())
                      .filter(Boolean)
                  : []
              );
            }

            const existingSkins: string[] = Array.isArray(buyerProf.unlocked_skins)
              ? buyerProf.unlocked_skins.map(String)
              : [];
            const nextSkins = Array.from(
              new Set([...existingSkins, ...skinIds, ...skinUrls].filter(Boolean))
            );

            const existingAvatars: string[] = Array.isArray(buyerProf.unlocked_avatars)
              ? buyerProf.unlocked_avatars.map(String)
              : [];
            const prodAvatars: string[] = Array.isArray(prodRow.avatar_urls)
              ? prodRow.avatar_urls.filter(Boolean)
              : [];
            const nextAvatars = Array.from(new Set([...existingAvatars, ...prodAvatars]));

            const existingAutos: string[] = Array.isArray(buyerProf.unlocked_autographs)
              ? buyerProf.unlocked_autographs.map(String)
              : [];
            const explicitAutos: string[] = Array.isArray(prodRow.autograph_creators)
              ? prodRow.autograph_creators.filter(Boolean)
              : [];
            const fallbackCommAutos: string[] =
              explicitAutos.length === 0 &&
              stampedAutos.length === 0 &&
              prodRow.product_type === "bundle"
                ? Array.isArray(prodRow.commission_creators)
                  ? prodRow.commission_creators.filter(Boolean)
                  : []
                : [];
            const mergedBundleAutos = Array.from(
              new Set([...explicitAutos, ...stampedAutos, ...fallbackCommAutos].filter(Boolean))
            );
            const nextAutos = Array.from(new Set([...existingAutos, ...mergedBundleAutos]));

            const existingEds: string[] = Array.isArray(buyerProf.claimed_starter_editions)
              ? buyerProf.claimed_starter_editions
                  .map((x: any) => String(x || "").trim().toLowerCase())
                  .filter(Boolean)
              : [];
            const edKey = prodRow.is_starter_bundle
              ? String(prodRow.starter_edition_key || "starter_v1").trim().toLowerCase()
              : "";
            const nextEds = edKey ? Array.from(new Set([...existingEds, edKey])) : existingEds;

            const bonusVaulted = !existingProdLedger
              ? Number(prodRow.bonus_vaulted_hypes || 0)
              : 0;
            const patch: Record<string, any> = {
              unlocked_skins: nextSkins,
              unlocked_avatars: nextAvatars,
              unlocked_autographs: nextAutos,
              vaulted_hypes: Number(buyerProf.vaulted_hypes || 0) + bonusVaulted,
              ...(edKey ? { claimed_starter_editions: nextEds } : {}),
            };

            // Only grant/extend 1-Year PLUS subscription when bought at full non-sub price!
            if (prodRow.include_1yr_sub && !isPlusCosmeticUpgrade) {
              patch.is_premium = true;
              patch.billing_interval = "year";
              patch.subscription_plan = prodRow.is_starter_bundle ? "starter_bundle" : "annual";
              patch.subscription_started_at =
                buyerProf.subscription_started_at || new Date().toISOString();
              const now = new Date();
              const baseDate =
                buyerProf.premium_until && new Date(buyerProf.premium_until) > now
                  ? new Date(buyerProf.premium_until)
                  : now;
              patch.premium_until = new Date(
                baseDate.getTime() + 365 * 24 * 60 * 60 * 1000
              ).toISOString();
              const curActive = Number(
                buyerProf.hypes_remaining ?? buyerProf.super_hypes_left ?? 3
              );
              patch.hypes_remaining = Math.min(10, Math.max(3, curActive));
              patch.super_hypes_left = patch.hypes_remaining;
            }
            if (skinUrls[0] && !buyerProf.card_skin) patch.card_skin = skinUrls[0];
            if (prodAvatars[0] && !buyerProf.avatar_url) patch.avatar_url = prodAvatars[0];

            const { error: profErr } = await supabase
              .from("profiles")
              .update(patch)
              .eq("id", buyerUserId);

            if (profErr) {
              const { unlocked_autographs: _ua, ...safePatch } = patch;
              await supabase.from("profiles").update(safePatch).eq("id", buyerUserId);
            }

            if (prodRow.booster_pack_id && !existingSessionLedger) {
              await supabase.from("user_hype_box_inbox").insert([
                {
                  user_id: buyerUserId,
                  title: `🎁 ${productTitle} Booster Pack`,
                  sender_message: `Included with your ${productTitle} bundle! Unseal to rip your Booster Pack.`,
                  box_skin: "creator",
                  status: "unopened",
                  box_snapshot: {
                    title: `🎁 ${productTitle} Booster Pack`,
                    box_skin: "creator",
                    fixed_booster_pack_id: prodRow.booster_pack_id,
                    random_rolls_count: 0,
                    stripe_session_id: sessionId,
                  },
                },
              ]);
            }

            if (mergedBundleAutos.length > 0) {
              const { data: existingSigLogs } = await supabase
                .from("bingo_signatures_log")
                .select("creator_name")
                .eq("user_id", buyerUserId);
              const loggedLower = new Set(
                (existingSigLogs || []).map((r: any) =>
                  String(r.creator_name || "").trim().toLowerCase()
                )
              );
              for (const cName of mergedBundleAutos) {
                const cleanC = String(cName).trim();
                if (cleanC && !loggedLower.has(cleanC.toLowerCase())) {
                  loggedLower.add(cleanC.toLowerCase());
                  await supabase.from("bingo_signatures_log").insert([
                    {
                      user_id: buyerUserId,
                      creator_name: cleanC,
                      event_name: productTitle || "Annual Collector Bundle",
                      signature_type: "Standard",
                    },
                  ]);
                }
              }
            }
          }
        }

        if (!existingSessionLedger && grossDollars > 0) {
          await supabase.from("store_payout_ledger").insert([
            {
              stripe_session_id: sessionId,
              user_id: buyerUserId,
              user_email:
                session.customer_details?.email ||
                session.customer_email ||
                buyerProf?.email ||
                null,
              product_id: productId,
              product_title: productTitle,
              product_type: productType,
              commission_mode: String(metadata.commissionMode || "flat"),
              gross_amount_dollars: grossDollars,
              stripe_fee_dollars: stripeFeeDollars,
              creator_bounty_dollars: totalCreatorBountyDollars,
              creator_names: ledgerCreatorSplits.map((s) => s.creator_name),
              creator_splits: ledgerCreatorSplits,
              dev_allocation_dollars: devDollars,
              net_saturday_am_dollars: netSatAmDollars,
              status: anyUnconnectedCreator ? "pending" : "completed",
            },
          ]);
        }
      }

      return new Response(
        JSON.stringify({
          received: true,
          type: metaType,
          productType,
          product: productTitle,
          isPlusCosmeticUpgrade,
          dev_transfer_id: devTransfer?.id ?? null,
          creator_splits: ledgerCreatorSplits,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // CASE 2: CREATOR DONATION / TIP & FAN MAIL NOTIFICATION
    const creatorName = String(metadata.creatorName ?? metadata.creator_name ?? "").trim();

    if (metaType === "donation" || metaType === "creator_tip") {
      const targetCreator = creatorName || "Saturday AM Creator";
      const fanMessage = String(
        metadata.fanmail ?? metadata.fan_message ?? metadata.fanMessage ?? ""
      ).trim();

      const donorUserId = String(
        metadata.userId ?? session.client_reference_id ?? ""
      ).trim();

      let profileUsername = "";
      let profileFullName = "";
      let profileEmail = "";
      if (donorUserId && donorUserId !== "guest_checkout") {
        const { data: donorProfile } = await supabase
          .from("profiles")
          .select("username, first_name, last_name, email")
          .eq("id", donorUserId)
          .maybeSingle();

        if (donorProfile) {
          profileUsername = String(donorProfile.username ?? "").trim();
          profileFullName = `${donorProfile.first_name ?? ""} ${donorProfile.last_name ?? ""}`.trim();
          profileEmail = String(donorProfile.email ?? "").trim().toLowerCase();
        }
      }

      const donorName = String(
        profileUsername ||
          profileFullName ||
          session.customer_details?.name ||
          "A Saturday AM Fan"
      ).trim();

      const donorEmail = String(
        session.customer_details?.email ?? session.customer_email ?? profileEmail ?? ""
      )
        .trim()
        .toLowerCase();

      const grossChargedCents = Number(session.amount_total ?? 500);
      const netCreatorDollars = metadata.creatorNetDollars
        ? Number(metadata.creatorNetDollars)
        : Number(((grossChargedCents - computeStripeFeeCents(grossChargedCents)) / 100).toFixed(2));
      const baseTipLabel = metadata.baseTipDollars || netCreatorDollars.toFixed(2);

      const { data: creatorRows } = await supabase
        .from("series_creators")
        .select("name, email, stripe_account_id")
        .ilike("name", targetCreator)
        .limit(5);

      let creatorEmail =
        (creatorRows ?? [])
          .map((r: any) => String(r.email ?? "").trim().toLowerCase())
          .find((em: string) => em.includes("@")) ?? "";

      const resolvedCreatorPartner = await resolvePartnerByNameOrCode(targetCreator);
      const stripeAccountId =
        String(metadata.stripeAccountId ?? "").trim() || resolvedCreatorPartner.connectId;

      const wasTransferredViaConnect =
        metadata.payoutRouting === "creator_connect" && stripeAccountId.startsWith("acct_");

      if (!creatorEmail && stripeAccountId.startsWith("acct_") && stripeSecretKey) {
        try {
          const acctRes = await fetch(
            "https://api.stripe.com/v1/accounts/" + encodeURIComponent(stripeAccountId),
            { headers: { "Authorization": "Bearer " + stripeSecretKey } }
          );
          if (acctRes.ok) {
            const acctData = await acctRes.json();
            const fetchedEmail = String(
              acctData.email ??
                acctData.support_email ??
                acctData.business_profile?.support_email ??
                ""
            )
              .trim()
              .toLowerCase();
            if (fetchedEmail.includes("@")) {
              creatorEmail = fetchedEmail;
              await supabase
                .from("series_creators")
                .update({ email: creatorEmail })
                .ilike("name", targetCreator);
            }
          }
        } catch {}
      }

      const sessionId = String(session.id ?? "tip_" + Date.now());

      await supabase.from("creator_tips").upsert(
        [
          {
            creator_name: targetCreator,
            creator_email: creatorEmail || null,
            donor_user_id: donorUserId && donorUserId !== "guest_checkout" ? donorUserId : null,
            donor_name: donorName,
            donor_email: donorEmail || null,
            amount_dollars: netCreatorDollars,
            fan_message: fanMessage || null,
            payout_status: wasTransferredViaConnect ? "paid" : "pending",
            stripe_session_id: sessionId,
          },
        ],
        { onConflict: "stripe_session_id" }
      );

      const recipientsSet = new Set<string>(adminEmails);
      if (creatorEmail) recipientsSet.add(creatorEmail);
      const allRecipients = Array.from(recipientsSet);

      if (resendKey && allRecipients.length > 0) {
        const messageBlockHtml = fanMessage
          ? `<div style="background-color:#18181b;border-left:4px solid #fe9a00;border-radius:8px;padding:18px;margin:20px 0;text-align:left;"><div style="color:#fe9a00;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px;">Fan Mail Message from ${donorName}</div><div style="color:#ffffff;font-size:15px;font-style:italic;line-height:1.6;">"${fanMessage}"</div></div>`
          : '<p style="color:#71717a;font-size:12px;font-style:italic;">(No fan mail message was attached to this tip.)</p>';

        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + resendKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Saturday AM Manga Hype <support@mangahype.com>",
            to: allRecipients,
            reply_to: donorEmail || undefined,
            subject: `New $${netCreatorDollars.toFixed(2)} Net Fan Tip for ${targetCreator}!`,
            html: `
              <div style="background-color:#09090b;color:#ffffff;padding:36px 24px;font-family:sans-serif;max-width:560px;margin:0 auto;border-radius:16px;border:1px solid #27272a;text-align:center;">
                <div style="display:inline-block;background-color:#fe9a00;color:#000000;font-weight:900;font-size:11px;text-transform:uppercase;letter-spacing:2px;padding:6px 14px;border-radius:999px;margin-bottom:16px;">
                  Creator Support Alert
                </div>
                <h1 style="color:#ffffff;font-size:24px;font-style:italic;text-transform:uppercase;margin:0 0 8px 0;">
                  ${targetCreator} Earned $${netCreatorDollars.toFixed(2)} Net!
                </h1>
                <p style="color:#a1a1aa;font-size:14px;line-height:1.6;margin-bottom:24px;">
                  <strong>${donorName}</strong> sent a $${baseTipLabel} tip (${
              wasTransferredViaConnect
                ? "Auto-routed via Stripe Connect"
                : "Held in Saturday AM account — Pending Creator Payout"
            }).
                </p>
                ${messageBlockHtml}
              </div>
            `,
          }),
        });
      }

      return new Response(
        JSON.stringify({
          received: true,
          type: "donation",
          creator: targetCreator,
          net_amount: netCreatorDollars,
          payout_status: wasTransferredViaConnect ? "paid" : "pending",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // CASE 3: SATURDAY AM+ SUBSCRIPTION CHECKOUT (INCLUDING 3-DAY FREE TRIAL & UPGRADES)
    const userId = metadata.userId ?? metadata.user_id ?? session.client_reference_id ?? "";
    const referralCode = String(metadata.referralCode ?? "").trim().toUpperCase();
    const subPlan = String(metadata.plan ?? "annual").trim();
    const billingInterval = String(
      metadata.billingInterval ?? (subPlan === "monthly" ? "month" : "year")
    ).trim();
    const replaceSubId = String(metadata.replaceSubscriptionId ?? "").trim();
    const sessionAmountPaid = Number(session.amount_total ?? 0);
    const subscriptionId = String(session.subscription ?? "").trim();

    if (replaceSubId && replaceSubId.startsWith("sub_") && replaceSubId !== subscriptionId && stripeSecretKey) {
      try {
        await fetch(
          `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(replaceSubId)}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${stripeSecretKey}` },
          }
        );
      } catch {}
    }

    if (userId && userId !== "guest_checkout") {
      const isStartingTrial = sessionAmountPaid === 0;
      let trialEndsIso: string | null = null;
      let partnerDisplayName = String(metadata.referralPartnerName ?? "").trim();

      if (isStartingTrial) {
        trialEndsIso = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
        if (subscriptionId && stripeSecretKey) {
          try {
            const subRes = await fetch(
              `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
              { headers: { Authorization: `Bearer ${stripeSecretKey}` } }
            );
            if (subRes.ok) {
              const subJson = await subRes.json();
              if (subJson?.trial_end) {
                trialEndsIso = new Date(Number(subJson.trial_end) * 1000).toISOString();
              }
            }
          } catch {}
        }

        if (!partnerDisplayName && referralCode) {
          const resolved = await resolvePartnerByNameOrCode("", referralCode);
          partnerDisplayName = resolved.partnerName || referralCode;
        }
      }

      const updatePayload: Record<string, any> = {
        is_premium: true,
        subscription_status: isStartingTrial ? "trialing" : "active",
        billing_interval: billingInterval === "month" ? "month" : "year",
        subscription_plan: subPlan,
        trial_ends_at: isStartingTrial ? trialEndsIso : null,
        super_hypes_left: proAllowance,
        hypes_remaining: proAllowance,
        stripe_customer_id: session.customer ? String(session.customer) : undefined,
        stripe_subscription_id: subscriptionId || undefined,
      };

      if (!isStartingTrial) {
        const { data: existingSubProf } = await supabase
          .from("profiles")
          .select("subscription_started_at")
          .eq("id", userId)
          .maybeSingle();
        if (!existingSubProf?.subscription_started_at) {
          updatePayload.subscription_started_at = new Date().toISOString();
        }
      }

      if (isStartingTrial && referralCode) {
        updatePayload.has_used_referral_trial = true;
        updatePayload.trial_referred_by_name = partnerDisplayName || referralCode;
      }

      if (referralCode) {
        updatePayload.referred_by_code = referralCode;
        updatePayload.referred_plan = subPlan;
      }

      await supabase.from("profiles").update(updatePayload).eq("id", userId);

      if (
        sessionAmountPaid > 0 &&
        (metadata.includesStarterBundle === "true" || subPlan === "starter_bundle")
      ) {
        await deliverStarterHypeBoxOncePaid({
          userId,
          subscriptionId: subscriptionId || String(session.id || ""),
          starterHypeBoxId: metadata.starterHypeBoxId,
          subPromoCfg,
          markEditionOwned: true,
        });
      }
    }

    return new Response(
      JSON.stringify({
        received: true,
        type: "subscription",
        upgraded_user: userId || null,
        status: sessionAmountPaid === 0 ? "trialing" : "active",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Stripe Webhook Error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
// === END OF stripe-webhook ===
```
