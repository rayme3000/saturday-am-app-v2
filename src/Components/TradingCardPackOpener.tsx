import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, Flame, Layers, CheckCircle2 } from 'lucide-react';

export interface CardLayerItem {
  id: string;
  name: string;
  image_url: string;
  x: number; // 0-100 center %
  y: number; // 0-100 center %
  scale: number; // % (100 = 1x)
  depth: number; // 5-65 parallax Z depth
  hidden?: boolean;
  break_frame?: 'auto' | 'always' | 'inside';
}

export interface CardTitleConfig {
  text: string;
  show_text: boolean;
  x: number;
  y: number;
  scale: number;
  fill_color: string;
  stroke_color: string;
}

export interface TradingCardItem {
  id: string;
  name: string;
  set_name?: string;
  series_slug?: string;
  series_title?: string;
  rarity: 'common' | 'rare' | 'ultra_rare' | 'secret_foil';
  card_number?: string;
  front_image_url: string;
  bg_zoom?: number;
  popout_layer_url?: string;
  layers?: CardLayerItem[];
  title_config?: CardTitleConfig;
  isDuplicate?: boolean;
  dupeHypesAwarded?: number;
}

export const RARITY_META: Record<string, {
  label: string;
  panelBorder: string;
  panelGlow: string;
  badgeBg: string;
  text: string;
}> = {
  common: {
    label: 'COMMON',
    panelBorder: 'border-[3px] border-black ring-2 ring-white/95',
    panelGlow: 'shadow-[4px_4px_0px_#000000,0_10px_24px_rgba(0,0,0,0.75)]',
    badgeBg: 'bg-white text-black border border-black',
    text: 'text-zinc-200'
  },
  rare: {
    label: 'RARE',
    panelBorder: 'border-[3px] border-black ring-[3px] ring-sky-400',
    panelGlow: 'shadow-[0_0_26px_rgba(56,189,248,0.65)]',
    badgeBg: 'bg-sky-400 text-black border border-black',
    text: 'text-sky-300'
  },
  ultra_rare: {
    label: 'ULTRA RARE',
    panelBorder: 'border-[3px] border-black ring-[3px] ring-fuchsia-500',
    panelGlow: 'shadow-[0_0_36px_rgba(236,72,153,0.8),0_0_16px_rgba(254,154,0,0.6)]',
    badgeBg: 'bg-gradient-to-r from-[#fe9a00] to-fuchsia-500 text-black border border-black',
    text: 'text-fuchsia-300'
  },
  secret_foil: {
    label: 'CHASE FOIL',
    panelBorder: 'border-[3px] border-black ring-[3px] ring-yellow-300',
    panelGlow: 'shadow-[0_0_45px_rgba(250,204,21,0.9),0_0_24px_rgba(56,189,248,0.75)]',
    badgeBg: 'bg-gradient-to-r from-yellow-300 via-fuchsia-400 to-cyan-300 text-black border border-black',
    text: 'text-yellow-300'
  }
};

const normalizeCardLayers = (card: TradingCardItem): CardLayerItem[] => {
  if (Array.isArray(card.layers) && card.layers.length > 0) {
    return card.layers.filter(l => !l.hidden && Boolean(l.image_url));
  }
  if (card.popout_layer_url) {
    return [{
      id: 'legacy_popout',
      name: 'Character Layer',
      image_url: card.popout_layer_url,
      x: 50,
      y: 50,
      scale: 104,
      depth: 28,
      break_frame: 'auto'
    }];
  }
  return [];
};

export const MarvelSnap3DCard: React.FC<{
  card: TradingCardItem;
  compact?: boolean;
  interactiveDrag?: boolean;
  activeDragTargetId?: string | null;
  onSelectDragTarget?: (id: string) => void;
  onDragTargetMove?: (id: string, nextX: number, nextY: number) => void;
}> = ({
  card,
  compact = false,
  interactiveDrag = false,
  activeDragTargetId = null,
  onSelectDragTarget,
  onDragTargetMove
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0, gx: 50, gy: 50 });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartOffset = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const rarity = card.rarity || 'common';
  const meta = RARITY_META[rarity] || RARITY_META.common;
  const allLayers = normalizeCardLayers(card);

  const titleCfg: CardTitleConfig = {
    text: card.title_config?.text ?? card.name,
    show_text: card.title_config?.show_text ?? true,
    x: card.title_config?.x ?? 50,
    y: card.title_config?.y ?? 86,
    scale: card.title_config?.scale ?? 100,
    fill_color: card.title_config?.fill_color || '#facc15',
    stroke_color: card.title_config?.stroke_color || '#000000'
  };

  const doesLayerBreakPanel = (layer: CardLayerItem): boolean => {
    if (layer.break_frame === 'always') return true;
    if (layer.break_frame === 'inside') return false;
    return rarity === 'ultra_rare' || rarity === 'secret_foil';
  };

  const insideLayers = allLayers.filter(l => !doesLayerBreakPanel(l));
  const breakoutLayers = allLayers.filter(l => doesLayerBreakPanel(l));
  const titleBreaksPanel = rarity !== 'common';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();

    if (interactiveDrag && draggingId && onDragTargetMove) {
      const rawX = ((e.clientX - rect.left - dragStartOffset.current.dx) / rect.width) * 100;
      const rawY = ((e.clientY - rect.top - dragStartOffset.current.dy) / rect.height) * 100;
      const clampedX = Math.max(-10, Math.min(110, Math.round(rawX * 10) / 10));
      const clampedY = Math.max(-10, Math.min(110, Math.round(rawY * 10) / 10));
      onDragTargetMove(draggingId, clampedX, clampedY);
      return;
    }

    if (interactiveDrag) return;

    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const centeredX = (normX - 0.5) * 2; // -1 to 1
    const centeredY = (normY - 0.5) * 2; // -1 to 1
    setTilt({
      rx: -centeredY * (rarity === 'common' ? 8 : 14),
      ry: centeredX * (rarity === 'common' ? 9 : 16),
      px: centeredX,
      py: centeredY,
      gx: Math.round(normX * 100),
      gy: Math.round(normY * 100)
    });
  };

  const handlePointerLeave = () => {
    setDraggingId(null);
    setTilt({ rx: 0, ry: 0, px: 0, py: 0, gx: 50, gy: 50 });
  };

  const startLayerDrag = (e: React.PointerEvent, targetId: string, curX: number, curY: number) => {
    if (!interactiveDrag || !stageRef.current) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const rect = stageRef.current.getBoundingClientRect();
    const targetPxX = (curX / 100) * rect.width;
    const targetPxY = (curY / 100) * rect.height;
    dragStartOffset.current = {
      dx: e.clientX - rect.left - targetPxX,
      dy: e.clientY - rect.top - targetPxY
    };
    setDraggingId(targetId);
    if (onSelectDragTarget) onSelectDragTarget(targetId);
  };

  const endLayerDrag = (e: React.PointerEvent) => {
    if (!draggingId) return;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
    setDraggingId(null);
  };

  const renderArtLayer = (layer: CardLayerItem, isBreakout: boolean) => {
    const depthFactor = rarity === 'common' ? layer.depth * 0.35 : layer.depth;
    const shiftX = tilt.px * (depthFactor * 0.42);
    const shiftY = tilt.py * (depthFactor * 0.42);
    const zPx = isBreakout ? depthFactor : Math.min(10, depthFactor * 0.25);
    const isSelected = interactiveDrag && activeDragTargetId === layer.id;

    return (
      <div
        key={layer.id}
        onPointerDown={e => startLayerDrag(e, layer.id, layer.x, layer.y)}
        onPointerUp={endLayerDrag}
        style={{
          left: `${layer.x}%`,
          top: `${layer.y}%`,
          width: `${layer.scale}%`,
          transform: `translate(-50%, -50%) translate3d(${shiftX}px, ${shiftY}px, ${zPx}px)`
        }}
        className={`absolute select-none ${interactiveDrag ? 'cursor-move pointer-events-auto' : 'pointer-events-none'} ${isSelected ? 'ring-2 ring-[#fe9a00] ring-dashed rounded-lg' : ''}`}
      >
        <img
          src={layer.image_url}
          alt={layer.name}
          draggable={false}
          className={`w-full h-auto object-contain select-none ${isBreakout ? 'drop-shadow-[0_14px_20px_rgba(0,0,0,0.88)]' : 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]'}`}
        />
      </div>
    );
  };

  const renderNameplate = (isBreakout: boolean) => {
    if (!titleCfg.show_text || !(titleCfg.text || card.name)) return null;
    const displayTitle = (titleCfg.text || card.name).toUpperCase();
    const shiftX = tilt.px * (isBreakout ? 14 : 4);
    const shiftY = tilt.py * (isBreakout ? 14 : 4);
    const zPx = isBreakout ? 38 : 6;
    const isSelected = interactiveDrag && activeDragTargetId === 'title';

    return (
      <div
        onPointerDown={e => startLayerDrag(e, 'title', titleCfg.x, titleCfg.y)}
        onPointerUp={endLayerDrag}
        style={{
          left: `${titleCfg.x}%`,
          top: `${titleCfg.y}%`,
          transform: `translate(-50%, -50%) translate3d(${shiftX}px, ${shiftY}px, ${zPx}px) scale(${(titleCfg.scale || 100) / 100})`
        }}
        className={`absolute z-30 w-[108%] text-center select-none ${interactiveDrag ? 'cursor-move pointer-events-auto' : 'pointer-events-none'} ${isSelected ? 'ring-2 ring-[#fe9a00] ring-dashed rounded-lg py-0.5' : ''}`}
      >
        <span
          style={{
            color: titleCfg.fill_color,
            WebkitTextStroke: `${compact ? '1.5px' : '2.5px'} ${titleCfg.stroke_color}`,
            paintOrder: 'stroke fill',
            textShadow: isBreakout
              ? '0 4px 0 #000, 0 10px 22px rgba(0,0,0,0.95)'
              : '0 2px 0 #000, 0 4px 10px rgba(0,0,0,0.85)'
          }}
          className={`block font-black italic uppercase tracking-tighter leading-[0.92] ${compact ? 'text-base sm:text-lg' : 'text-2xl sm:text-3xl'}`}
        >
          {displayTitle}
        </span>
      </div>
    );
  };

  const bgZoom = Math.max(100, Number(card.bg_zoom || 106)) / 100;

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: '1100px' }}
      className="relative w-full aspect-[2.5/3.5] p-[5.5%] select-none overflow-visible"
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.45s cubic-bezier(0.22,1,0.36,1)' : 'transform 0.07s ease-out'
        }}
        className="relative w-full h-full overflow-visible"
      >
        {/* 1. MANGA PANEL CLIPPED WINDOW (LOCKED BG + CONTAINED LAYERS) */}
        <div className={`absolute inset-0 rounded-[10px] overflow-hidden bg-zinc-950 ${meta.panelBorder} ${meta.panelGlow}`}>
          {/* LOCKED BG LAYER */}
          <img
            src={card.front_image_url}
            alt={card.name}
            draggable={false}
            style={{
              transform: `translate3d(${-tilt.px * 5}px, ${-tilt.py * 5}px, 0px) scale(${bgZoom})`
            }}
            className="w-full h-full object-cover pointer-events-none select-none"
          />

          {/* SUBTLE MANGA SCREENTONE HALFTONE CORNERS */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20 mix-blend-overlay"
            style={{
              backgroundImage: 'radial-gradient(#000 1px, transparent 1px)',
              backgroundSize: '6px 6px'
            }}
          />

          {/* CONTAINED PARALLAX LAYERS (CLIPPED TO MANGA PANEL) */}
          {insideLayers.map(layer => renderArtLayer(layer, false))}

          {/* COMMON RARITY KEEPS NAMEPLATE CLIPPED INSIDE MANGA PANEL */}
          {!titleBreaksPanel && renderNameplate(false)}

          {/* HOLOGRAPHIC FOIL SHEEN */}
          {rarity !== 'common' && (
            <div
              className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-55"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.8) 0%, rgba(254,154,0,0.35) 28%, rgba(56,189,248,0.3) 55%, transparent 78%)`
              }}
            />
          )}

          {/* MANGA CAPTION STAMP BADGES (TOP CORNERS) */}
          <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1 pointer-events-none z-20">
            <span className={`px-1.5 py-0.5 text-[7px] sm:text-[8px] font-black uppercase tracking-widest shadow ${meta.badgeBg}`}>
              {meta.label}
            </span>
            {card.card_number && (
              <span className="px-1.5 py-0.5 bg-white text-black border border-black text-[7px] sm:text-[8px] font-mono font-black shadow">
                #{card.card_number}
              </span>
            )}
          </div>
        </div>

        {/* 2. 3D FRAME-BREAK STAGE (UNCLIPPED OVER MANGA PANEL BORDER!) */}
        <div
          style={{ transformStyle: 'preserve-3d' }}
          className="absolute inset-0 overflow-visible pointer-events-none"
        >
          {breakoutLayers.map(layer => renderArtLayer(layer, true))}
          {titleBreaksPanel && renderNameplate(true)}

          {/* CHASE FOIL FLOATING SPARKLES */}
          {rarity === 'secret_foil' && (
            <div style={{ transform: 'translateZ(46px)' }} className="absolute -inset-2 pointer-events-none">
              <Sparkles className="w-4 h-4 text-yellow-300 absolute top-2 right-1 animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,1)]" />
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 absolute bottom-8 left-0 animate-ping" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const TradingCardPackOpener: React.FC<{
  isOpen: boolean;
  packTitle: string;
  wrapperImageUrl: string;
  pulledCards: TradingCardItem[];
  onClose: () => void;
}> = ({ isOpen, packTitle, wrapperImageUrl, pulledCards, onClose }) => {
  const [stage, setStage] = useState<'sealed' | 'ripping' | 'revealed'>('sealed');
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});

  if (!isOpen) return null;

  const handleRipOpen = () => {
    if (stage !== 'sealed') return;
    setStage('ripping');
    setTimeout(() => {
      setStage('revealed');
    }, 650);
  };

  const handleRevealAll = () => {
    const all: Record<number, boolean> = {};
    pulledCards.forEach((_, idx) => { all[idx] = true; });
    setRevealedMap(all);
  };

  const totalDupeHypes = pulledCards.reduce(
    (sum, c) => sum + (c.isDuplicate ? Number(c.dupeHypesAwarded || 0) : 0),
    0
  );
  const allRevealed = pulledCards.length > 0 && pulledCards.every((_, idx) => Boolean(revealedMap[idx]));

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <button
        type="button"
        onClick={onClose}
        className="fixed top-5 right-5 z-50 p-2.5 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-zinc-300 hover:text-black border border-zinc-700 cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {stage !== 'revealed' ? (
        <div className="flex flex-col items-center text-center max-w-sm w-full space-y-5">
          <span className="px-3.5 py-1 rounded-full bg-[#fe9a00] text-black text-[10px] font-black uppercase tracking-widest">
            {packTitle}
          </span>

          <div
            onClick={handleRipOpen}
            className={`relative w-64 sm:w-72 aspect-[2.4/3.6] cursor-pointer select-none transition-transform duration-500 ${
              stage === 'ripping' ? 'scale-110 brightness-150' : 'hover:scale-105'
            }`}
          >
            <div
              className={`absolute inset-x-0 top-0 h-[15%] overflow-hidden rounded-t-2xl border-x-2 border-t-2 border-yellow-300 z-20 transition-all duration-500 ${
                stage === 'ripping' ? '-translate-y-12 rotate-12 opacity-0' : ''
              }`}
            >
              <img src={wrapperImageUrl} alt="" className="w-full h-[666%] object-cover object-top" />
              <div className="absolute bottom-0 inset-x-0 border-b-2 border-dashed border-yellow-300/90" />
            </div>

            <div className="absolute inset-x-0 top-[15%] bottom-0 overflow-hidden rounded-b-2xl border-x-2 border-b-2 border-yellow-300 shadow-[0_0_50px_rgba(254,154,0,0.45)]">
              <img src={wrapperImageUrl} alt={packTitle} className="w-full h-[118%] -mt-[18%] object-cover" />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRipOpen}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_30px_rgba(254,154,0,0.5)] cursor-pointer"
          >
            ⚡ Tap Foil Wrapper to Rip Open ({pulledCards.length} Cards)
          </button>
        </div>
      ) : (
        <div className="w-full max-w-5xl space-y-6 my-auto py-8">
          <div className="text-center space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
              Tap Each Card to Reveal • Tilt Pointer to See Manga Panel Frame-Break
            </span>
            <h3 className="text-2xl sm:text-3xl font-black italic uppercase text-white">
              {packTitle} Pulls
            </h3>
            {totalDupeHypes > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-950 border border-yellow-300 text-yellow-200 text-xs font-black uppercase">
                <Flame className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" /> Duplicate Exchange: +{totalDupeHypes} Vaulted Hypes Earned!
              </div>
            )}
          </div>

          <div className={`grid gap-5 px-2 ${pulledCards.length <= 3 ? 'grid-cols-1 sm:grid-cols-3 max-w-3xl mx-auto' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'}`}>
            {pulledCards.map((card, idx) => {
              const isCardRevealed = Boolean(revealedMap[idx]);
              const meta = RARITY_META[card.rarity] || RARITY_META.common;

              if (!isCardRevealed) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRevealedMap(prev => ({ ...prev, [idx]: true }))}
                    className={`w-full aspect-[2.5/3.5] rounded-2xl ${meta.panelBorder} ${meta.panelGlow} bg-gradient-to-br from-zinc-900 via-black to-zinc-900 flex flex-col items-center justify-center p-4 gap-3 hover:scale-105 transition-transform cursor-pointer`}
                  >
                    <Sparkles className={`w-8 h-8 animate-pulse ${meta.text}`} />
                    <span className={`px-2.5 py-0.5 text-[8px] font-black uppercase tracking-widest ${meta.badgeBg}`}>
                      {meta.label}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">
                      Tap to Reveal
                    </span>
                  </button>
                );
              }

              return (
                <div key={idx} className="space-y-2">
                  <MarvelSnap3DCard card={card} />
                  {card.isDuplicate ? (
                    <div className="text-center text-[9px] font-black uppercase text-yellow-300 bg-amber-950/70 border border-yellow-400/50 rounded-lg py-1 px-2">
                      Dupe → +{card.dupeHypesAwarded || 1} Vaulted Hypes
                    </div>
                  ) : (
                    <div className="text-center text-[9px] font-black uppercase text-emerald-400 bg-emerald-950/60 border border-emerald-500/40 rounded-lg py-1 px-2">
                      ★ New Card Unlocked!
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            {!allRevealed && (
              <button
                type="button"
                onClick={handleRevealAll}
                className="px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-black uppercase tracking-widest text-xs flex items-center gap-2 cursor-pointer"
              >
                <Layers className="w-4 h-4 text-[#fe9a00]" /> Reveal All Cards
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-lg cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Collect to Deck
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};