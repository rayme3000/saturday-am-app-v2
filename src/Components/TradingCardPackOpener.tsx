import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, RotateCw, Flame, Layers, CheckCircle2 } from 'lucide-react';

export interface TradingCardItem {
  id: string;
  name: string;
  series_slug?: string;
  series_title?: string;
  rarity: 'common' | 'rare' | 'ultra_rare' | 'secret_foil';
  card_number?: string;
  front_image_url: string;
  popout_layer_url?: string;
  back_image_url?: string;
  pronoun?: string;
  height_label?: string;
  creator_name?: string;
  first_appearance?: string;
  country_code?: string;
  read_volume_label?: string;
  character_bio?: string;
  foil_style?: string;
  isDuplicate?: boolean;
  dupeHypesAwarded?: number;
}

export const RARITY_META: Record<string, { label: string; border: string; glow: string; badgeBg: string; text: string }> = {
  common: {
    label: 'COMMON',
    border: 'border-zinc-500',
    glow: 'shadow-[0_0_20px_rgba(161,161,170,0.3)]',
    badgeBg: 'bg-zinc-700 text-white',
    text: 'text-zinc-300'
  },
  rare: {
    label: 'RARE',
    border: 'border-sky-400',
    glow: 'shadow-[0_0_28px_rgba(56,189,248,0.55)]',
    badgeBg: 'bg-sky-400 text-black',
    text: 'text-sky-300'
  },
  ultra_rare: {
    label: 'ULTRA RARE',
    border: 'border-[#fe9a00]',
    glow: 'shadow-[0_0_35px_rgba(254,154,0,0.75)]',
    badgeBg: 'bg-[#fe9a00] text-black',
    text: 'text-[#fe9a00]'
  },
  secret_foil: {
    label: 'SECRET FOIL',
    border: 'border-fuchsia-400',
    glow: 'shadow-[0_0_45px_rgba(232,121,249,0.85)]',
    badgeBg: 'bg-gradient-to-r from-yellow-300 via-fuchsia-400 to-cyan-300 text-black',
    text: 'text-fuchsia-300'
  }
};

export const MarvelSnap3DCard: React.FC<{
  card: TradingCardItem;
  isFlipped?: boolean;
  onToggleFlip?: () => void;
  compact?: boolean;
}> = ({ card, isFlipped = false, onToggleFlip, compact = false }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const meta = RARITY_META[card.rarity] || RARITY_META.common;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 22,
      ry: (px - 0.5) * 24,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100)
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onToggleFlip}
      style={{ perspective: '1100px' }}
      className="w-full aspect-[2.5/3.5] select-none cursor-pointer group"
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry + (isFlipped ? 180 : 0)}deg)`,
          transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.55s cubic-bezier(0.22,1,0.36,1)' : 'transform 0.08s ease-out'
        }}
        className="relative w-full h-full"
      >
        {/* FRONT FACE */}
        <div
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          className={`absolute inset-0 rounded-2xl overflow-hidden border-[3px] ${meta.border} ${meta.glow} bg-zinc-950`}
        >
          <img
            src={card.front_image_url}
            alt={card.name}
            className="w-full h-full object-cover"
          />

          {card.popout_layer_url && (
            <img
              src={card.popout_layer_url}
              alt=""
              style={{ transform: 'translateZ(26px) scale(1.04)' }}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]"
            />
          )}

          {/* HOLOGRAPHIC FOIL SHEEN */}
          <div
            className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-55 transition-opacity"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.75) 0%, rgba(254,154,0,0.35) 28%, rgba(56,189,248,0.25) 55%, transparent 78%)`
            }}
          />

          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
            <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest shadow ${meta.badgeBg}`}>
              {meta.label}
            </span>
            {card.card_number && (
              <span className="px-2 py-0.5 rounded-full bg-black/80 border border-white/20 text-white text-[8px] font-mono font-black">
                #{card.card_number}
              </span>
            )}
          </div>

          {!compact && (
            <div className="absolute bottom-2.5 right-2.5 px-2 py-1 rounded-full bg-black/80 border border-white/20 text-[8px] font-black uppercase tracking-widest text-zinc-200 flex items-center gap-1">
              <RotateCw className="w-2.5 h-2.5 text-[#fe9a00]" /> Tap to Flip
            </div>
          )}
        </div>

        {/* BACK FACE (QUARTO-STYLE DOSSIER OR CUSTOM BACK IMAGE) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)'
          }}
          className={`absolute inset-0 rounded-2xl overflow-hidden border-[3px] ${meta.border} ${meta.glow} bg-zinc-900 text-white`}
        >
          {card.back_image_url ? (
            <img src={card.back_image_url} alt={`${card.name} Back`} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-left">
              <div className="space-y-1.5 border-b border-zinc-800 pb-2.5">
                <div className="text-[9px] font-black uppercase tracking-wider">
                  <span className="text-[#fe9a00]">NAME:</span> {card.name}
                </div>
                {card.pronoun && (
                  <div className="text-[9px] font-black uppercase tracking-wider">
                    <span className="text-[#fe9a00]">PRONOUN:</span> {card.pronoun}
                  </div>
                )}
                {card.height_label && (
                  <div className="text-[9px] font-black uppercase tracking-wider">
                    <span className="text-[#fe9a00]">HEIGHT:</span> {card.height_label}
                  </div>
                )}
                {card.creator_name && (
                  <div className="text-[9px] font-black uppercase tracking-wider">
                    <span className="text-[#fe9a00]">CREATOR:</span> {card.creator_name}
                  </div>
                )}
                {card.first_appearance && (
                  <div className="text-[9px] font-black uppercase tracking-wider">
                    <span className="text-[#fe9a00]">1ST APPEARANCE:</span> {card.first_appearance}
                  </div>
                )}
                {card.read_volume_label && (
                  <div className="text-[9px] font-black uppercase tracking-wider text-yellow-300">
                    {card.read_volume_label}
                  </div>
                )}
              </div>

              <div className="my-auto py-2">
                <div className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] mb-1">
                  CHARACTER BIO:
                </div>
                <p className="text-[10px] sm:text-[11px] font-bold text-zinc-200 leading-snug line-clamp-6">
                  {card.character_bio || 'Official Saturday AM Collector Trading Card.'}
                </p>
              </div>

              <div className="border-t border-zinc-800 pt-2 flex items-center justify-between">
                <span className="text-[10px] font-black italic uppercase tracking-wider text-zinc-400 truncate">
                  {card.series_title || 'SATURDAY AM'}
                </span>
                <span className="text-[8px] font-black uppercase tracking-widest text-[#fe9a00]">
                  MANGAHYPE.COM
                </span>
              </div>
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
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});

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

  const totalDupeHypes = pulledCards.reduce((sum, c) => sum + (c.isDuplicate ? Number(c.dupeHypesAwarded || 0) : 0), 0);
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
            {/* TOP FOIL TEAR STRIP */}
            <div
              className={`absolute inset-x-0 top-0 h-[15%] overflow-hidden rounded-t-2xl border-x-2 border-t-2 border-yellow-300 z-20 transition-all duration-500 ${
                stage === 'ripping' ? '-translate-y-12 rotate-12 opacity-0' : ''
              }`}
            >
              <img src={wrapperImageUrl} alt="" className="w-full h-[666%] object-cover object-top" />
              <div className="absolute bottom-0 inset-x-0 border-b-2 border-dashed border-yellow-300/90" />
            </div>

            {/* MAIN FOIL POUCH */}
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
              Tap Each Card to Reveal • Drag Pointer for 3D Holo Tilt
            </span>
            <h3 className="text-2xl sm:text-3xl font-black italic uppercase text-white">
              {packTitle} Pulls
            </h3>
            {totalDupeHypes > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-950 border border-yellow-300 text-yellow-200 text-xs font-black uppercase">
                <Flame className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" /> Duplicate Protection: +{totalDupeHypes} Vaulted Hypes Added!
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 px-2">
            {pulledCards.map((card, idx) => {
              const isCardRevealed = Boolean(revealedMap[idx]);
              const isCardFlipped = Boolean(flippedMap[idx]);
              const meta = RARITY_META[card.rarity] || RARITY_META.common;

              if (!isCardRevealed) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRevealedMap(prev => ({ ...prev, [idx]: true }))}
                    className={`w-full aspect-[2.5/3.5] rounded-2xl border-[3px] ${meta.border} ${meta.glow} bg-gradient-to-br from-zinc-900 via-black to-zinc-900 flex flex-col items-center justify-center p-4 gap-3 hover:scale-105 transition-transform cursor-pointer`}
                  >
                    <Sparkles className={`w-8 h-8 animate-pulse ${meta.text}`} />
                    <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${meta.badgeBg}`}>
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
                  <MarvelSnap3DCard
                    card={card}
                    isFlipped={isCardFlipped}
                    onToggleFlip={() => setFlippedMap(prev => ({ ...prev, [idx]: !prev[idx] }))}
                  />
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