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