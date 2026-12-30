import React, { useState, useRef } from 'react';
import { Lock } from 'lucide-react';

export type BookFormatType = 'tankobon' | 'magazine' | 'deluxe';
export type SpineBrandType = 'am' | 'pm';
export type SheenStyleType = 'none' | 'soft_gloss' | 'silk_laminate' | 'premium_foil_sheen';

// Exact 747 x 1024 px cover ratio (height / width = 1024 / 747 = 1.3708166)
export const EXACT_COVER_HEIGHT_TO_WIDTH = 1024 / 747;

export const SATURDAY_AM_SPINE_LOGO_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20Logo.png';

export const SATURDAY_PM_SPINE_LOGO_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/Monthly%20SatPM%20LOGO.png';

export interface CollectableBookConfig {
  // Mockup 4-Zone Spine Layout Settings
  spine_layout_mode?: 'mockup_structured' | 'full_custom_image';
  spine_brand?: SpineBrandType; // 'am' | 'pm'
  spine_art_url?: string; // Individual spine middle window artwork
  spine_art_x?: number; // 0 - 100% pan X
  spine_art_y?: number; // 0 - 100% pan Y
  spine_art_zoom?: number; // 100 - 300%

  // Shared Collection Set Panoramic Mural Settings
  set_group_id?: string;
  set_name?: string;
  set_index?: number; // 0-based index in multi-volume set
  set_total?: number; // total spines in set (e.g. 5)
  shared_spine_art_url?: string; // Single panoramic image sliced across all N spines!
  shared_art_x?: number; // 0 - 100% global pan X across combined mural
  shared_art_y?: number; // 0 - 100% global pan Y across combined mural
  shared_art_zoom?: number; // 100 - 300% global zoom across combined mural

  // Bottom Issue / Date Block Labels (matching mockup!)
  issue_number_big?: string; // e.g. "03", "05", "18", "150"
  footer_top_line?: string; // e.g. "ISSUE" or "VOLUME"
  footer_date_line?: string; // e.g. "FEB 26"

  // Optional color overrides (auto-filled by AM / PM brand toggle)
  header_bg_color?: string;
  divider_bar_color?: string;
  art_placeholder_color?: string;
  number_box_bg_color?: string;
  number_box_text_color?: string;
  footer_bg_color?: string;
  footer_text_color?: string;

  // Physical 3D Book Properties
  spine_bg_color?: string;
  spine_text_color?: string;
  spine_accent_color?: string;
  page_edge_style?: 'manga_cream' | 'pure_white' | 'gold_gilded' | 'aged_newsprint';
  finish_mode?: 'glossy' | 'matte' | 'holo_foil';
  sheen_style?: SheenStyleType;
  sheen_intensity?: number; // 0 - 100
  thickness_px?: number; // Default 60px for Tankobon Vol!
  obi_enabled?: boolean;
  obi_text?: string;
  obi_subtext?: string;
  obi_bg_color?: string;
  obi_text_color?: string;
}

export interface CollectableBookItem {
  id: string;
  title: string;
  volume_label?: string;
  book_format?: BookFormatType;
  series_slug?: string;
  series_title?: string;
  creator_name?: string;
  front_cover_url: string;
  spine_image_url?: string | null;
  book_config?: CollectableBookConfig;
  price_dollars?: number;
  is_free_starter?: boolean;
  is_active?: boolean;
  in_store?: boolean;
  // Dedicated Collector Showcase / Lore columns
  issue_headline?: string | null;
  issue_subhead?: string | null;
  issue_lore?: string | null;
  preview_pages?: string[] | null;
}

export const getBrandThemeDefaults = (brand: SpineBrandType) =>
  brand === 'pm'
    ? {
        logoUrl: SATURDAY_PM_SPINE_LOGO_URL,
        headerBg: '#050505',
        dividerBar: '#e11d1d',
        artPlaceholder: '#1fb2a6',
        numberBoxBg: '#050505',
        numberBoxText: '#ef2323',
        footerBg: '#050505',
        footerText: '#ffffff'
      }
    : {
        logoUrl: SATURDAY_AM_SPINE_LOGO_URL,
        headerBg: '#ffffff',
        dividerBar: '#ffe600',
        artPlaceholder: '#1fb2a6',
        numberBoxBg: '#f37021',
        numberBoxText: '#ffffff',
        footerBg: '#050505',
        footerText: '#ffffff'
      };

const PAGE_EDGE_STYLES: Record<
  NonNullable<CollectableBookConfig['page_edge_style']>,
  { paperBg: string; topBg: string }
> = {
  manga_cream: {
    paperBg:
      'repeating-linear-gradient(90deg, #f5efe0 0px, #f5efe0 1.5px, #dfd5be 1.5px, #dfd5be 2.6px)',
    topBg:
      'repeating-linear-gradient(0deg, #efe7d4 0px, #efe7d4 1.5px, #d6cbb2 1.5px, #d6cbb2 2.6px)'
  },
  pure_white: {
    paperBg:
      'repeating-linear-gradient(90deg, #ffffff 0px, #ffffff 1.5px, #e4e4e7 1.5px, #e4e4e7 2.6px)',
    topBg:
      'repeating-linear-gradient(0deg, #fafafa 0px, #fafafa 1.5px, #d4d4d8 1.5px, #d4d4d8 2.6px)'
  },
  aged_newsprint: {
    paperBg:
      'repeating-linear-gradient(90deg, #e7d8b9 0px, #e7d8b9 1.5px, #cbb994 1.5px, #cbb994 2.8px)',
    topBg:
      'repeating-linear-gradient(0deg, #dfd0b0 0px, #dfd0b0 1.5px, #c2af89 1.5px, #c2af89 2.8px)'
  },
  gold_gilded: {
    paperBg:
      'linear-gradient(180deg, #fef08a 0%, #f59e0b 32%, #fde047 58%, #b45309 88%, #fef08a 100%)',
    topBg: 'linear-gradient(90deg, #fef08a 0%, #d97706 50%, #fde047 100%)'
  }
};

export const DEFAULT_BOOK_CONFIG: CollectableBookConfig = {
  spine_layout_mode: 'mockup_structured',
  spine_brand: 'am',
  spine_art_url: '',
  spine_art_x: 50,
  spine_art_y: 35,
  spine_art_zoom: 100,
  set_group_id: '',
  set_name: '',
  set_index: 0,
  set_total: 1,
  shared_spine_art_url: '',
  shared_art_x: 50,
  shared_art_y: 40,
  shared_art_zoom: 100,
  issue_number_big: '01',
  footer_top_line: 'ISSUE',
  footer_date_line: 'FEB 26',
  spine_bg_color: '#09090b',
  spine_text_color: '#ffffff',
  spine_accent_color: '#fe9a00',
  page_edge_style: 'manga_cream',
  finish_mode: 'glossy',
  sheen_style: 'soft_gloss',
  sheen_intensity: 35,
  thickness_px: 60, // Default Tankobon Vol thickness = 60px (slider max)
  obi_enabled: false,
  obi_text: 'OFFICIAL SATURDAY AM TANKŌBON EDITION',
  obi_subtext: 'FIRST PRINT COLLECTOR VOLUME',
  obi_bg_color: '#fe9a00',
  obi_text_color: '#09090b'
};

// Reusable Sheen Overlay Renderer (applied to both Front Cover & Spine)
const SheenOverlay: React.FC<{
  styleType?: SheenStyleType;
  intensity?: number;
  sheenPos: number;
  isSpine?: boolean;
}> = ({ styleType = 'soft_gloss', intensity = 35, sheenPos, isSpine = false }) => {
  const clamped = Math.max(0, Math.min(100, Number(intensity ?? 35)));
  const alpha = clamped / 100;
  if (styleType === 'none' || alpha <= 0.01) return null;

  if (styleType === 'soft_gloss') {
    return (
      <div
        className="absolute inset-0 pointer-events-none z-30 mix-blend-screen"
        style={{
          opacity: alpha * (isSpine ? 0.65 : 0.72),
          background: isSpine
            ? 'linear-gradient(105deg, transparent 10%, rgba(255,255,255,0.45) 38%, rgba(255,255,255,0.08) 65%, transparent 92%)'
            : `linear-gradient(115deg, transparent ${Math.max(
                0,
                sheenPos - 28
              )}%, rgba(255,255,255,0.58) ${sheenPos}%, transparent ${Math.min(
                100,
                sheenPos + 28
              )}%)`
        }}
      />
    );
  }

  if (styleType === 'silk_laminate') {
    return (
      <div
        className="absolute inset-0 pointer-events-none z-30 mix-blend-screen"
        style={{
          opacity: alpha * (isSpine ? 0.55 : 0.62),
          background: isSpine
            ? 'linear-gradient(180deg, rgba(255,250,240,0.22) 0%, rgba(255,255,255,0.06) 45%, rgba(255,244,224,0.18) 100%)'
            : `linear-gradient(128deg, rgba(255,250,240,0.18) ${Math.max(
                0,
                sheenPos - 42
              )}%, rgba(255,252,245,0.42) ${sheenPos}%, rgba(255,250,240,0.08) ${Math.min(
                100,
                sheenPos + 38
              )}%, transparent 100%)`
        }}
      />
    );
  }

  // PREMIUM: Collector Foil & Pearl Sheen (dual-layer metallic + prismatic sweep)
  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none z-30 mix-blend-color-dodge"
        style={{
          opacity: alpha * (isSpine ? 0.72 : 0.85),
          background: isSpine
            ? 'linear-gradient(165deg, rgba(255,248,220,0.48) 0%, rgba(56,189,248,0.28) 38%, rgba(250,204,21,0.34) 68%, rgba(236,72,153,0.26) 100%)'
            : `radial-gradient(circle at ${sheenPos}% 38%, rgba(255,255,255,0.85) 0%, rgba(254,240,138,0.42) 22%, rgba(56,189,248,0.32) 46%, rgba(244,114,182,0.26) 68%, transparent 92%)`
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none z-30 mix-blend-screen"
        style={{
          opacity: alpha * (isSpine ? 0.5 : 0.6),
          background: isSpine
            ? 'linear-gradient(90deg, transparent 8%, rgba(255,255,255,0.5) 26%, transparent 52%, rgba(254,240,138,0.26) 80%, transparent 100%)'
            : `linear-gradient(112deg, transparent ${Math.max(
                0,
                sheenPos - 22
              )}%, rgba(255,255,255,0.72) ${sheenPos - 4}%, rgba(254,240,138,0.35) ${
                sheenPos + 6
              }%, transparent ${Math.min(100, sheenPos + 24)}%)`
        }}
      />
    </>
  );
};

// Reusable 4-Zone Mockup Spine Renderer (Shared by 3D Book Spine, Hype Haven Shelf, and Multi-Spine Mural Cropper!)
export const StructuredMockupSpineFace: React.FC<{
  book: CollectableBookItem;
  spineWidthPx: number;
  spineHeightPx: number;
}> = ({ book, spineWidthPx, spineHeightPx }) => {
  const cfg: CollectableBookConfig = {
    ...DEFAULT_BOOK_CONFIG,
    ...(book.book_config || {})
  };

  if (cfg.spine_layout_mode === 'full_custom_image' && book.spine_image_url) {
    return (
      <img
        src={book.spine_image_url}
        alt={`${book.title} Spine`}
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
      />
    );
  }

  const brand: SpineBrandType = cfg.spine_brand === 'pm' ? 'pm' : 'am';
  const theme = getBrandThemeDefaults(brand);

  const headerBg = cfg.header_bg_color || theme.headerBg;
  const dividerCol = cfg.divider_bar_color || theme.dividerBar;
  const placeholderCol = cfg.art_placeholder_color || theme.artPlaceholder;
  const numBoxBg = cfg.number_box_bg_color || theme.numberBoxBg;
  const numBoxText = cfg.number_box_text_color || theme.numberBoxText;
  const footerBg = cfg.footer_bg_color || theme.footerBg;
  const footerText = cfg.footer_text_color || theme.footerText;

  const rawBigNum =
    cfg.issue_number_big?.trim() ||
    (book.volume_label || '01').replace(/[^0-9A-Z]/gi, '').slice(0, 4) ||
    '01';
  const topFooterWord = (cfg.footer_top_line ?? 'ISSUE').trim();
  const bottomFooterDate = (cfg.footer_date_line ?? 'FEB 26').trim();

  const setTotal = Math.max(1, Number(cfg.set_total || 1));
  const setIndex = Math.max(0, Math.min(setTotal - 1, Number(cfg.set_index || 0)));
  const isSharedMural = setTotal > 1 && Boolean(cfg.shared_spine_art_url);

  const individualArtUrl = cfg.spine_art_url || book.spine_image_url || '';

  const dividerHeightPx = Math.max(2, Math.round(spineHeightPx * 0.013));
  const headerZoneH = spineHeightPx * 0.3;
  const opticalNudgeX =
    brand === 'am' ? Math.round(spineWidthPx * 0.03) : -Math.round(spineWidthPx * 0.02);

  const numLen = rawBigNum.length;
  const isMultiDigitWide = numLen >= 3;
  const bigSvgFontSize = numLen >= 4 ? 54 : numLen === 3 ? 62 : 70;
  const bigTargetTextLength = numLen >= 4 ? 86 : numLen === 3 ? 84 : numLen === 2 ? 78 : undefined;

  return (
    <div
      style={{ fontStyle: 'normal' }}
      className="absolute inset-0 w-full h-full flex flex-col overflow-hidden select-none pointer-events-none not-italic"
    >
      {/* ZONE 1 (30%): VERTICAL LOGO HEADER */}
      <div
        style={{ backgroundColor: headerBg, height: '30%' }}
        className="relative w-full overflow-hidden shrink-0"
      >
        <img
          src={theme.logoUrl}
          alt={brand === 'pm' ? 'Saturday PM' : 'Saturday AM'}
          draggable={false}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${Math.round(headerZoneH * 0.78)}px`,
            height: `${Math.round(spineWidthPx * 0.72)}px`,
            maxWidth: 'none',
            transform: `translate(calc(-50% + ${opticalNudgeX}px), -50%) rotate(90deg)`
          }}
          className="object-contain object-center select-none"
        />
      </div>

      {/* TOP ACCENT DIVIDER BAR */}
      <div
        style={{ backgroundColor: dividerCol, height: `${dividerHeightPx}px` }}
        className="w-full shrink-0"
      />

      {/* ZONE 2 (FLEX-1 ~45%): ARTWORK / SHARED COLLECTION MURAL WINDOW */}
      <div
        style={{ backgroundColor: placeholderCol }}
        className="relative w-full flex-1 overflow-hidden"
      >
        {isSharedMural ? (
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              width: `${setTotal * 100}%`,
              left: `${-setIndex * 100}%`
            }}
            className="overflow-hidden"
          >
            <img
              src={cfg.shared_spine_art_url}
              alt=""
              draggable={false}
              style={{
                objectPosition: `${cfg.shared_art_x ?? 50}% ${cfg.shared_art_y ?? 40}%`,
                transformOrigin: `${cfg.shared_art_x ?? 50}% ${cfg.shared_art_y ?? 40}%`,
                transform: `scale(${Math.max(1, (cfg.shared_art_zoom ?? 100) / 100)})`
              }}
              className="w-full h-full object-cover select-none"
            />
          </div>
        ) : individualArtUrl ? (
          <img
            src={individualArtUrl}
            alt=""
            draggable={false}
            style={{
              objectPosition: `${cfg.spine_art_x ?? 50}% ${cfg.spine_art_y ?? 35}%`,
              transformOrigin: `${cfg.spine_art_x ?? 50}% ${cfg.spine_art_y ?? 35}%`,
              transform: `scale(${Math.max(1, (cfg.spine_art_zoom ?? 100) / 100)})`
            }}
            className="w-full h-full object-cover select-none"
          />
        ) : null}
      </div>

      {/* BOTTOM ACCENT DIVIDER BAR */}
      <div
        style={{ backgroundColor: dividerCol, height: `${dividerHeightPx}px` }}
        className="w-full shrink-0"
      />

      {/* ZONE 3 (13.5%): BIG BOLD BLOCK NUMBER */}
      <div
        style={{ backgroundColor: numBoxBg, height: '13.5%' }}
        className="relative w-full flex items-center justify-center overflow-hidden shrink-0"
      >
        <svg
          viewBox="0 0 100 66"
          preserveAspectRatio="xMidYMid meet"
          className="w-[92%] h-[92%] block"
        >
          <text
            x={!isMultiDigitWide && rawBigNum.endsWith('1') ? '48' : '50'}
            y="52%"
            dominantBaseline="central"
            textAnchor="middle"
            fill={numBoxText}
            textLength={bigTargetTextLength}
            lengthAdjust={bigTargetTextLength ? 'spacingAndGlyphs' : undefined}
            style={{
              fontFamily: 'Impact, "Arial Black", system-ui, sans-serif',
              fontWeight: 900,
              fontStyle: 'normal',
              fontSynthesis: 'none',
              fontSize: `${bigSvgFontSize}px`,
              letterSpacing: isMultiDigitWide ? '-1px' : '-0.5px'
            }}
          >
            {rawBigNum}
          </text>
        </svg>
      </div>

      {/* ZONE 4 (10.5%): CENTERED FOOTER (ISSUE + MONTH/YEAR) */}
      <div
        style={{ backgroundColor: footerBg, height: '10.5%' }}
        className="relative w-full flex items-center justify-center overflow-hidden shrink-0"
      >
        <svg
          viewBox="0 0 100 48"
          preserveAspectRatio="xMidYMid meet"
          className="w-[86%] h-[84%] block"
        >
          {topFooterWord && (
            <text
              x="50"
              y={bottomFooterDate ? '15' : '24'}
              dominantBaseline="central"
              textAnchor="middle"
              fill={footerText}
              textLength={topFooterWord.length > 6 ? 86 : undefined}
              lengthAdjust={topFooterWord.length > 6 ? 'spacingAndGlyphs' : undefined}
              style={{
                fontFamily: 'Impact, "Arial Black", system-ui, sans-serif',
                fontWeight: 900,
                fontStyle: 'normal',
                fontSynthesis: 'none',
                fontSize: '18px',
                letterSpacing: '0.4px'
              }}
            >
              {topFooterWord}
            </text>
          )}
          {bottomFooterDate && (
            <text
              x="50"
              y={topFooterWord ? '35' : '24'}
              dominantBaseline="central"
              textAnchor="middle"
              fill={footerText}
              textLength={bottomFooterDate.length > 6 ? 86 : undefined}
              lengthAdjust={bottomFooterDate.length > 6 ? 'spacingAndGlyphs' : undefined}
              style={{
                fontFamily: 'Impact, "Arial Black", system-ui, sans-serif',
                fontWeight: 900,
                fontStyle: 'normal',
                fontSynthesis: 'none',
                fontSize: '18px',
                letterSpacing: '0.4px'
              }}
            >
              {bottomFooterDate}
            </text>
          )}
        </svg>
      </div>
    </div>
  );
};

// Clamp Y-rotation strictly to Front + Left Spine (+88deg) + Right Side Pages (-85deg)
const clampBookRotateY = (deg: number) => Math.max(-85, Math.min(88, deg));

export const Tankobon3DBook: React.FC<{
  book: CollectableBookItem;
  widthPx?: number;
  initialRotateY?: number;
  initialRotateX?: number;
  forcedRotateY?: number | null;
  forcedRotateX?: number | null;
  interactiveDrag?: boolean;
  isLocked?: boolean;
}> = ({
  book,
  widthPx = 210,
  initialRotateY = -28,
  initialRotateX = 7,
  forcedRotateY = null,
  forcedRotateX = null,
  interactiveDrag = true,
  isLocked = false
}) => {
  const format: BookFormatType = book.book_format || 'tankobon';
  const cfg: CollectableBookConfig = {
    ...DEFAULT_BOOK_CONFIG,
    ...(book.book_config || {})
  };

  // Exact 747 x 1024 px cover ratio across all cover containers
  const heightPx = Math.round(widthPx * EXACT_COVER_HEIGHT_TO_WIDTH);

  // Default Tankobon Vol thickness = 60px
  const defaultDepth = format === 'magazine' ? 26 : format === 'deluxe' ? 54 : 60;
  const rawDepth = Number(cfg.thickness_px ?? defaultDepth);
  const depthPx = Math.max(14, Math.round((rawDepth * widthPx) / 210));
  const halfDepth = depthPx / 2;

  const [rot, setRot] = useState({
    ry: clampBookRotateY(initialRotateY),
    rx: initialRotateX
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ry: number; rx: number } | null>(null);

  const activeRy =
    forcedRotateY !== null ? clampBookRotateY(forcedRotateY) : clampBookRotateY(rot.ry);
  const activeRx = forcedRotateX !== null ? forcedRotateX : rot.rx;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveDrag || forcedRotateY !== null) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ry: rot.ry,
      rx: rot.rx
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveDrag || forcedRotateY !== null || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const nextRy = clampBookRotateY(dragStartRef.current.ry + dx * 0.65);
    const nextRx = Math.max(-24, Math.min(24, dragStartRef.current.rx - dy * 0.32));
    setRot({ ry: nextRy, rx: nextRx });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      dragStartRef.current = null;
    }
    setIsDragging(false);
  };

  const edgeTheme = PAGE_EDGE_STYLES[cfg.page_edge_style || 'manga_cream'];
  const sheenPos = 50 + Math.sin((activeRy * Math.PI) / 180) * 42;
  const resolvedSheenStyle: SheenStyleType =
    cfg.sheen_style ??
    (cfg.finish_mode === 'holo_foil'
      ? 'premium_foil_sheen'
      : cfg.finish_mode === 'matte'
      ? 'none'
      : 'soft_gloss');
  const resolvedSheenIntensity = cfg.sheen_intensity ?? 35;

  const renderObiBand = (side: 'front' | 'spine') => {
    if (!cfg.obi_enabled) return null;
    const bg = cfg.obi_bg_color || '#fe9a00';
    const fg = cfg.obi_text_color || '#09090b';

    return (
      <div
        style={{ backgroundColor: bg, color: fg }}
        className="absolute inset-x-0 bottom-[23%] h-[17%] z-20 border-y-2 border-black/80 shadow-[0_-4px_12px_rgba(0,0,0,0.45)] flex flex-col items-center justify-center px-2 text-center overflow-hidden pointer-events-none"
      >
        {side === 'front' ? (
          <>
            <span className="text-[7px] font-black uppercase tracking-[0.18em] opacity-80 leading-none mb-0.5">
              {cfg.obi_subtext || 'COLLECTOR TANKŌBON'}
            </span>
            <span className="text-[10px] font-black italic uppercase tracking-tight leading-tight line-clamp-2">
              {cfg.obi_text || 'OFFICIAL SATURDAY AM EDITION'}
            </span>
          </>
        ) : (
          <span className="text-[7px] font-black uppercase tracking-tighter leading-none px-0.5">
            OBI
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        width: `${widthPx + 44}px`,
        height: `${heightPx + 36}px`,
        perspective: '1300px'
      }}
      className={`relative flex items-center justify-center select-none mx-auto ${
        interactiveDrag && forcedRotateY === null
          ? 'cursor-grab active:cursor-grabbing'
          : ''
      } ${isLocked ? 'grayscale opacity-65' : ''}`}
    >
      <div
        style={{
          width: `${widthPx * 0.92}px`,
          height: `${Math.max(20, depthPx * 0.85)}px`
        }}
        className="absolute bottom-1 rounded-full bg-black/80 blur-lg pointer-events-none"
      />

      <div
        style={{
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          transformStyle: 'preserve-3d',
          transform: `rotateX(${activeRx}deg) rotateY(${activeRy}deg)`,
          transition: isDragging
            ? 'none'
            : 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
        className="relative"
      >
        {/* 1. FRONT COVER (Exact 747 x 1024 px container ratio) */}
        <div
          style={{
            width: `${widthPx}px`,
            height: `${heightPx}px`,
            transform: `translateZ(${halfDepth}px)`,
            backfaceVisibility: 'hidden'
          }}
          className="absolute inset-0 rounded-r-[4px] rounded-l-[1.5px] overflow-hidden bg-zinc-950 border border-white/15 shadow-2xl"
        >
          <img
            src={book.front_cover_url}
            alt={book.title}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none"
          />

          {/* Subtle Japanese Tankōbon-style paper fold crease */}
          <div
            className="absolute inset-y-0 left-0 w-[6px] pointer-events-none z-20"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.06) 45%, rgba(0,0,0,0.03) 75%, transparent 100%)'
            }}
          />

          {renderObiBand('front')}

          <SheenOverlay
            styleType={resolvedSheenStyle}
            intensity={resolvedSheenIntensity}
            sheenPos={sheenPos}
          />

          {isLocked && (
            <div className="absolute inset-0 z-40 bg-black/55 flex items-center justify-center">
              <div className="px-3 py-1.5 rounded-full bg-black/90 border border-zinc-700 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-200">
                <Lock className="w-3.5 h-3.5 text-[#fe9a00]" /> Locked
              </div>
            </div>
          )}
        </div>

        {/* SOLID REAR STRUCTURAL BOARD */}
        <div
          style={{
            width: `${widthPx}px`,
            height: `${heightPx}px`,
            backgroundColor: '#09090b',
            transform: `rotateY(180deg) translateZ(${halfDepth}px)`
          }}
          className="absolute inset-0 rounded-l-[4px] rounded-r-[1.5px] border border-white/10 pointer-events-none"
        />

        {/* 2. LEFT SPINE */}
        <div
          style={{
            width: `${depthPx}px`,
            height: `${heightPx}px`,
            left: `${(widthPx - depthPx) / 2}px`,
            backgroundColor: '#09090b',
            transform: `rotateY(-90deg) translateZ(${widthPx / 2}px)`,
            backfaceVisibility: 'hidden'
          }}
          className="absolute top-0 overflow-hidden border-y border-white/15"
        >
          <StructuredMockupSpineFace
            book={book}
            spineWidthPx={depthPx}
            spineHeightPx={heightPx}
          />

          {renderObiBand('spine')}

          <SheenOverlay
            styleType={resolvedSheenStyle}
            intensity={resolvedSheenIntensity}
            sheenPos={sheenPos}
            isSpine
          />

          {/* Subtle Cylindrical Spine Edge Highlight */}
          <div
            className="absolute inset-0 pointer-events-none z-30"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.12) 24%, rgba(255,255,255,0.02) 72%, rgba(0,0,0,0.34) 100%)'
            }}
          />
        </div>

        {/* 3. RIGHT FORE-EDGE (RECESSED SIDE PAGES BLOCK) */}
        <div
          style={{
            width: `${Math.max(8, depthPx - 3)}px`,
            height: `${heightPx - 6}px`,
            top: '3px',
            left: `${(widthPx - Math.max(8, depthPx - 3)) / 2}px`,
            background: edgeTheme.paperBg,
            transform: `rotateY(90deg) translateZ(${widthPx / 2 - 2.5}px)`
          }}
          className="absolute shadow-inner"
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, transparent 20%, transparent 80%, rgba(0,0,0,0.28) 100%)'
            }}
          />
        </div>

        {/* 4. TOP & BOTTOM PAPER BLOCK EDGES */}
        <div
          style={{
            width: `${widthPx - 4}px`,
            height: `${Math.max(8, depthPx - 3)}px`,
            left: '2px',
            top: `${(heightPx - Math.max(8, depthPx - 3)) / 2}px`,
            background: edgeTheme.topBg,
            transform: `rotateX(90deg) translateZ(${heightPx / 2 - 2.5}px)`
          }}
          className="absolute"
        />

        <div
          style={{
            width: `${widthPx - 4}px`,
            height: `${Math.max(8, depthPx - 3)}px`,
            left: '2px',
            top: `${(heightPx - Math.max(8, depthPx - 3)) / 2}px`,
            background: edgeTheme.topBg,
            transform: `rotateX(-90deg) translateZ(${heightPx / 2 - 2.5}px)`
          }}
          className="absolute"
        />
      </div>
    </div>
  );
};

// Interactive Spine-Out Shelf Slot (Used on the Hype Haven 3D Bookshelf — seamless mural connection!)
export const ShelfSpineBookSlot: React.FC<{
  book: CollectableBookItem;
  isOwned: boolean;
  isFlushSetNeighbor?: boolean;
  onClick: () => void;
}> = ({ book, isOwned, isFlushSetNeighbor = false, onClick }) => {
  const format: BookFormatType = book.book_format || 'tankobon';
  const cfg: CollectableBookConfig = {
    ...DEFAULT_BOOK_CONFIG,
    ...(book.book_config || {})
  };

  const rawThick = Number(
    cfg.thickness_px ?? (format === 'magazine' ? 26 : format === 'deluxe' ? 54 : 60)
  );
  const spineWidth = Math.max(34, Math.min(60, Math.round(rawThick)));
  const spineHeight = 252;

  const resolvedSheenStyle: SheenStyleType =
    cfg.sheen_style ??
    (cfg.finish_mode === 'holo_foil'
      ? 'premium_foil_sheen'
      : cfg.finish_mode === 'matte'
      ? 'none'
      : 'soft_gloss');

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${book.title} (${book.volume_label || cfg.issue_number_big || '01'}) — Click to Pull Off Shelf`}
      style={{
        width: `${spineWidth}px`,
        height: `${spineHeight}px`
      }}
      className={`group relative shrink-0 ${
        isFlushSetNeighbor
          ? 'rounded-none border-r border-black/70'
          : 'rounded-t-[3px] rounded-b-[2px] border border-white/15'
      } overflow-hidden bg-zinc-950 shadow-[4px_0_12px_rgba(0,0,0,0.7)] transition-all duration-300 cursor-pointer ${
        isOwned
          ? 'hover:-translate-y-4 hover:scale-[1.03] hover:z-30 hover:shadow-[0_14px_28px_rgba(254,154,0,0.45)]'
          : 'opacity-40 grayscale hover:opacity-75'
      }`}
    >
      <StructuredMockupSpineFace
        book={book}
        spineWidthPx={spineWidth}
        spineHeightPx={spineHeight}
      />

      <SheenOverlay
        styleType={resolvedSheenStyle}
        intensity={cfg.sheen_intensity ?? 35}
        sheenPos={50}
        isSpine
      />

      {/* Subtle Spine Curvature Shading */}
      <div
        className="absolute inset-0 pointer-events-none z-30"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.26) 0%, rgba(255,255,255,0.12) 22%, transparent 74%, rgba(0,0,0,0.32) 100%)'
        }}
      />
    </button>
  );
};