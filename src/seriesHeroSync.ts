import { supabase } from './supabase';
import { saveGraphicAssetRecord } from './Components/GraphicAssetLibraryPicker';
import {
  isCompletedRunSeries,
  isActiveOneShotWednesday,
  isInOneShotDebutWindow,
  getOneShotRemainingMs,
  isChapterReleasedForUser
} from './oneshotWednesday';

export const RELEASE_HERO_WINDOW_MS = 48 * 60 * 60 * 1000; // 48 Hours

export const isSeriesReleaseSlideActive = (
  seriesSlug: string,
  allSeries: any[],
  latestChapters: any[],
  isPlusSubscriber: boolean
): { active: boolean; latestPublishMs: number } => {
  const cleanSlug = String(seriesSlug || '').trim().toLowerCase();
  if (!cleanSlug) return { active: false, latestPublishMs: 0 };

  const seriesObj = (allSeries || []).find(
    (s: any) => String(s?.slug || '').trim().toLowerCase() === cleanSlug
  );
  if (!seriesObj || seriesObj.is_hidden) return { active: false, latestPublishMs: 0 };

  const now = Date.now();
  let newestDropMs = 0;

  for (const ch of latestChapters || []) {
    if (!ch?.is_published) continue;
    if (String(ch.series_slug || '').trim().toLowerCase() !== cleanSlug) continue;
    const rawIso = ch.publish_at || ch.created_at;
    if (!rawIso) continue;
    if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) continue;

    const releaseMs = new Date(rawIso).getTime();
    if (isNaN(releaseMs)) continue;

    // For PLUS users, their 48h window starts when Early Access unlocks (or official publish_at if still within 48h)
    const effectiveUnlockMs =
      isPlusSubscriber && ch.publish_at
        ? releaseMs - 12 * 60 * 60 * 1000
        : releaseMs;

    const ageFromUnlock = now - effectiveUnlockMs;
    const ageFromOfficial = now - releaseMs;
    const within48h =
      (ageFromUnlock >= 0 && ageFromUnlock < RELEASE_HERO_WINDOW_MS) ||
      (ageFromOfficial >= 0 && ageFromOfficial < RELEASE_HERO_WINDOW_MS);

    if (within48h && releaseMs > newestDropMs) {
      newestDropMs = releaseMs;
    }
  }

  return { active: newestDropMs > 0, latestPublishMs: newestDropMs };
};

export const isOneShotSlideActive = (
  seriesSlug: string,
  allSeries: any[],
  isPlusSubscriber: boolean = false
): { active: boolean; sortMs: number } => {
  const cleanSlug = String(seriesSlug || '').trim().toLowerCase();
  if (!cleanSlug) return { active: false, sortMs: 0 };

  const seriesObj = (allSeries || []).find(
    (s: any) => String(s?.slug || '').trim().toLowerCase() === cleanSlug
  );
  if (!seriesObj || seriesObj.is_hidden) return { active: false, sortMs: 0 };

  const isBrandNewDebut = isInOneShotDebutWindow(seriesObj, allSeries);
  if (isPlusSubscriber && !isBrandNewDebut) {
    return { active: false, sortMs: 0 };
  }

  const unlocked =
    isActiveOneShotWednesday(seriesObj, allSeries) &&
    getOneShotRemainingMs(seriesObj, allSeries) > 0;

  return {
    active: unlocked,
    sortMs: unlocked ? Date.now() : 0
  };
};

const loadCorsImg = (url: string): Promise<HTMLImageElement | null> =>
  new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

const drawPill = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

// Renders a crisp Series Hero Banner (PC 1800x600 or Mobile 900x1350) using:
// 1) Series Detail Hero Image (cover_url) edge-to-edge
// 2) Big prominent Series Logo (logo_url)
// 3) "NEW CHAPTER" or "ONE-SHOT WEDNESDAY" badge
export const renderSeriesHeroBannerBlob = async (
  series: any,
  mode: 'desktop' | 'mobile',
  allSeries: any[] = []
): Promise<Blob | null> => {
  const bgUrl = series?.cover_url || series?.character_url || '';
  if (!bgUrl) return null;

  const isOneshot = isCompletedRunSeries(series, allSeries);
  const badgeLabel = isOneshot ? '⚡ ONE-SHOT WEDNESDAY' : '🔥 NEW CHAPTER';
  const subLabel = isOneshot
    ? 'FREE TO READ TODAY • TAP TO READ NOW'
    : `BY ${String(series?.creator_name || 'SATURDAY AM').toUpperCase()} • READ NOW`;

  const W = mode === 'desktop' ? 1800 : 900;
  const H = mode === 'desktop' ? 600 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, W, H);

  const [bgImg, logoImg] = await Promise.all([
    loadCorsImg(bgUrl),
    series?.logo_url ? loadCorsImg(series.logo_url) : Promise.resolve(null)
  ]);

  if (bgImg) {
    const iw = Math.max(1, bgImg.naturalWidth || W);
    const ih = Math.max(1, bgImg.naturalHeight || H);
    const scale = Math.max(W / iw, H / ih) * 1.04;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) * 0.5;
    const dy = (H - dh) * (mode === 'desktop' ? 0.28 : 0.24);
    ctx.drawImage(bgImg, dx, dy, dw, dh);
  }

  // Cinematic vignette so the big Series Logo & badge pop cleanly over any art
  if (mode === 'desktop') {
    const leftGrad = ctx.createLinearGradient(0, 0, W * 0.68, 0);
    leftGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
    leftGrad.addColorStop(0.55, 'rgba(0,0,0,0.52)');
    leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, W * 0.68, H);

    const botGrad = ctx.createLinearGradient(0, H * 0.58, 0, H);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, 'rgba(0,0,0,0.86)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.58, W, H * 0.42);
  } else {
    const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.26);
    topGrad.addColorStop(0, 'rgba(0,0,0,0.72)');
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, H * 0.26);

    const botGrad = ctx.createLinearGradient(0, H * 0.42, 0, H);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(0.52, 'rgba(0,0,0,0.78)');
    botGrad.addColorStop(1, 'rgba(0,0,0,0.95)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.42, W, H * 0.58);
  }

  if (mode === 'desktop') {
    const padX = 68;

    // Top-left glowing badge pill
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    const bW = ctx.measureText(badgeLabel).width + 44;
    const bH = 48;
    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.55)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, padX, 46, bW, bH, bH / 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, padX + 22, 46 + bH / 2 + 1);

    // Big prominent Series Logo on left/center-left stage
    if (logoImg) {
      const lwNat = Math.max(1, logoImg.naturalWidth || 600);
      const lhNat = Math.max(1, logoImg.naturalHeight || 300);
      const maxLogoW = W * 0.44;
      const maxLogoH = H * 0.56;
      const lScale = Math.min(maxLogoW / lwNat, maxLogoH / lhNat);
      const lw = lwNat * lScale;
      const lh = lhNat * lScale;
      const lx = padX;
      const ly = 118 + (maxLogoH - lh) * 0.5;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.92)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 20;
      ctx.font = 'italic 900 76px "Unbounded", Impact, sans-serif';
      ctx.fillText(String(series?.title || '').toUpperCase(), padX, H * 0.54);
      ctx.restore();
    }

    // Sub-credit bar at bottom-left
    ctx.font = '900 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fe9a00';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(subLabel, padX, H - 46);

    // Bold CTA Button at bottom-right on Desktop (1800x600)
    const ctaText = isOneshot ? 'READ FREE NOW  →' : 'READ CHAPTER  →';
    ctx.font = '900 23px "Plus Jakarta Sans", sans-serif';
    const ctaW = Math.max(270, ctx.measureText(ctaText).width + 68);
    const ctaH = 66;
    const ctaX = W - padX - ctaW;
    const ctaY = H - 40 - ctaH;
    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.55)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, ctaX, ctaY, ctaW, ctaH, 18);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, ctaX + ctaW / 2, ctaY + ctaH / 2 + 1);
    ctx.textAlign = 'left';
  } else {
    // Mobile 2:3 (900x1350): Top pill badge + Huge centered Series Logo + bottom CTA strip
    ctx.font = '900 26px "Plus Jakarta Sans", sans-serif';
    const bW = ctx.measureText(badgeLabel).width + 52;
    const bH = 56;
    const bX = (W - bW) / 2;
    const bY = 54;

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.55)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, bX, bY, bW, bH, bH / 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, W / 2, bY + bH / 2 + 1);

    if (logoImg) {
      const lwNat = Math.max(1, logoImg.naturalWidth || 600);
      const lhNat = Math.max(1, logoImg.naturalHeight || 300);
      const maxLogoW = W * 0.84;
      const maxLogoH = H * 0.30;
      const lScale = Math.min(maxLogoW / lwNat, maxLogoH / lhNat);
      const lw = lwNat * lScale;
      const lh = lhNat * lScale;
      const lx = (W - lw) / 2;
      const ly = H - 238 - lh;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 10;
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 22;
      ctx.font = 'italic 900 64px "Unbounded", Impact, sans-serif';
      ctx.fillText(String(series?.title || '').toUpperCase(), W / 2, H - 290);
      ctx.restore();
    }

    ctx.font = '900 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fe9a00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(subLabel, W / 2, H - 156);

    // Full-width centered Mobile CTA Button (900x1350)
    const mCtaText = isOneshot ? 'READ FREE NOW  →' : 'READ NEW CHAPTER  →';
    const mCtaW = W - 136;
    const mCtaH = 76;
    const mCtaX = 68;
    const mCtaY = H - 52 - mCtaH;
    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.55)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, mCtaX, mCtaY, mCtaW, mCtaH, 22);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.font = '900 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mCtaText, W / 2, mCtaY + mCtaH / 2 + 1);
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
      0.9
    );
  });
};

// Uploads PC & Mobile Series Hero Banners to Supabase Storage + saves to Graphic Library
export const generateAndSaveSeriesHeroPair = async (
  series: any,
  allSeries: any[] = []
): Promise<{ desktopUrl: string; mobileUrl: string; isOneshot: boolean } | null> => {
  if (!series?.slug || !(series?.cover_url || series?.character_url)) return null;
  const isOneshot = isCompletedRunSeries(series, allSeries);

  const [pcBlob, mobBlob] = await Promise.all([
    renderSeriesHeroBannerBlob(series, 'desktop', allSeries),
    renderSeriesHeroBannerBlob(series, 'mobile', allSeries)
  ]);
  if (!pcBlob || !mobBlob) return null;

  const slugClean = String(series.slug).replace(/[^a-z0-9-_]/gi, '').toLowerCase();
  const pcPath = `hero-banners/series_sync_${slugClean}_pc.webp`;
  const mobPath = `hero-banners/series_sync_${slugClean}_mobile.webp`;

  const [upPc, upMob] = await Promise.all([
    supabase.storage.from('assets').upload(pcPath, pcBlob, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600'
    }),
    supabase.storage.from('assets').upload(mobPath, mobBlob, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600'
    })
  ]);

  const bust = `?v=${Date.now()}`;
  const desktopUrl = !upPc.error
    ? (supabase.storage.from('assets').getPublicUrl(pcPath).data?.publicUrl || '') + bust
    : '';
  const mobileUrl = !upMob.error
    ? (supabase.storage.from('assets').getPublicUrl(mobPath).data?.publicUrl || '') + bust
    : '';

  if (!desktopUrl || !mobileUrl) return null;

  const tagLabel = isOneshot ? 'One-Shot Wed Hero' : 'New Chapter Hero';
  await Promise.all([
    saveGraphicAssetRecord({
      title: `${series.title} — ${tagLabel} (PC 3:1)`,
      category: 'home_banner_desktop',
      image_url: desktopUrl,
      width: 1800,
      height: 600,
      preset_id: 'app_hero_desktop_3_1'
    }),
    saveGraphicAssetRecord({
      title: `${series.title} — ${tagLabel} (Mobile 2:3)`,
      category: 'home_banner_mobile',
      image_url: mobileUrl,
      width: 900,
      height: 1350,
      preset_id: 'app_hero_mobile_2_3'
    })
  ]);

  return { desktopUrl, mobileUrl, isOneshot };
};

// Builds editable Banner & Ad Designer template objects (PC + Mobile) for a series
export const buildEditableDesignerTemplatesForSeries = (series: any, allSeries: any[] = []) => {
  const isOneshot = isCompletedRunSeries(series, allSeries);
  const headlineLabel = isOneshot ? 'ONE-SHOT WEDNESDAY' : 'NEW CHAPTER';
  const badgeText = isOneshot ? 'FREE TODAY' : 'OUT NOW';
  const ctaLabel = isOneshot ? 'READ FREE NOW  →' : 'READ CHAPTER  →';
  const subLine = isOneshot
    ? '24-HOUR FREE UNLOCK • TAP TO READ'
    : `BY ${String(series?.creator_name || 'SATURDAY AM').toUpperCase()}`;

  const makeTpl = (isDesktop: boolean) => ({
    id: `tpl_series_${series.slug}_${isDesktop ? 'pc' : 'mob'}`,
    name: `${series.title} (${isDesktop ? 'PC Hero 3:1' : 'Mobile Hero 2:3'})`,
    seriesSlug: series.slug,
    seriesCoverUrl: series.cover_url || series.character_url || '',
    seriesCharUrl: series.character_url || '',
    createdAt: new Date().toISOString(),
    presetId: isDesktop ? 'app_hero_desktop_3_1' : 'app_hero_mobile_2_3',
    layoutMode: 'complete_merch',
    themeId: 'midnight_gold',
    usePhotoOwnBg: true,
    merchFitMode: 'cover',
    hideArtGroup: false,
    hideMainHeadline: false,
    hideMainSubtext: false,
    showFlameWatermark: false,
    flameOpacity: 0.12,
    headlineWrapMode: 'single_line',
    promoText: headlineLabel,
    subText: subLine,
    customHeadlineColor: '#ffffff',
    customSubtextColor: '#fe9a00',
    textStrokeEnabled: true,
    textStrokeColor: '#000000',
    textStrokeWidth: 7,
    textShadowEnabled: true,
    textShadowColor: '#000000',
    textShadowBlur: 20,
    showCtaButton: true,
    ctaButtonText: ctaLabel,
    ctaBgColor: '#fe9a00',
    ctaTextColor: '#000000',
    showPriceBadge: false,
    badgeValue: badgeText,
    badgeSubLabel: '',
    transforms: isDesktop
      ? {
          art: { x: 0.5, y: 0.5, scale: 1.0 },
          headline: { x: 0.27, y: 0.78, scale: 0.76 },
          subtext: { x: 0.27, y: 0.89, scale: 0.92 },
          badge: { x: 0.88, y: 0.20, scale: 0.82 },
          flame: { x: 0.5, y: 0.5, scale: 1.0 },
          cta: { x: 0.84, y: 0.83, scale: 1.0 }
        }
      : {
          art: { x: 0.5, y: 0.38, scale: 1.0 },
          headline: { x: 0.5, y: 0.79, scale: 0.84 },
          subtext: { x: 0.5, y: 0.86, scale: 0.92 },
          badge: { x: 0.5, y: 0.08, scale: 0.82 },
          flame: { x: 0.5, y: 0.5, scale: 1.0 },
          cta: { x: 0.5, y: 0.935, scale: 1.05 }
        },
    characterLayers: [],
    signatureLayers: [],
    logoLayers: series.logo_url
      ? [
          {
            id: `logo_${series.slug}`,
            label: `${series.title} Logo`,
            imageUrl: series.logo_url,
            x: isDesktop ? 0.27 : 0.5,
            y: isDesktop ? 0.42 : 0.62,
            scale: isDesktop ? 1.55 : 1.65,
            shadowEnabled: true,
            glowEnabled: true,
            glowColor: '#ffffff',
            glowBlur: 18,
            hidden: false
          }
        ]
      : [],
    extraCopyBlocks: []
  });

  return [makeTpl(true), makeTpl(false)];
};

export interface SeriesReleaseHeroEntry {
  seriesSlug: string;
  title: string;
  desktopUrl: string;
  mobileUrl: string;
  mode: 'series_release_48h' | 'oneshot_release';
  enabled: boolean;
  isCustomEdited?: boolean;
  desktopLayout?: any;
  mobileLayout?: any;
  updatedAt: string;
}

export type SeriesReleaseHeroRegistry = Record<string, SeriesReleaseHeroEntry>;

export const fetchSeriesHeroRegistry = async (): Promise<SeriesReleaseHeroRegistry> => {
  try {
    const { data } = await supabase
      .from('app_settings')
      .select('leaderboard_prizes_config')
      .eq('id', 1)
      .maybeSingle();
    const map = data?.leaderboard_prizes_config?.seriesReleaseHeroesV1;
    if (map && typeof map === 'object') return map as SeriesReleaseHeroRegistry;
  } catch {}
  return {};
};

export const upsertSeriesHeroRegistryEntries = async (
  entries: SeriesReleaseHeroEntry[]
): Promise<SeriesReleaseHeroRegistry> => {
  const { data: row } = await supabase
    .from('app_settings')
    .select('leaderboard_prizes_config')
    .eq('id', 1)
    .maybeSingle();

  const rawCfg =
    row?.leaderboard_prizes_config && typeof row.leaderboard_prizes_config === 'object'
      ? row.leaderboard_prizes_config
      : {};
  const existingMap: SeriesReleaseHeroRegistry =
    rawCfg.seriesReleaseHeroesV1 && typeof rawCfg.seriesReleaseHeroesV1 === 'object'
      ? { ...rawCfg.seriesReleaseHeroesV1 }
      : {};

  for (const entry of entries) {
    if (!entry?.seriesSlug) continue;
    const key = String(entry.seriesSlug).trim().toLowerCase();
    const prev = existingMap[key];
    existingMap[key] = {
      seriesSlug: entry.seriesSlug,
      title: entry.title || prev?.title || entry.seriesSlug,
      desktopUrl: entry.desktopUrl || prev?.desktopUrl || '',
      mobileUrl: entry.mobileUrl || prev?.mobileUrl || '',
      mode: entry.mode || prev?.mode || 'series_release_48h',
      enabled: entry.enabled !== undefined ? entry.enabled : (prev?.enabled ?? true),
      isCustomEdited:
        entry.isCustomEdited !== undefined
          ? entry.isCustomEdited
          : Boolean(
              prev?.isCustomEdited ||
                String(prev?.desktopUrl || '').includes('series_custom_') ||
                String(prev?.mobileUrl || '').includes('series_custom_')
            ),
      desktopLayout: entry.desktopLayout !== undefined ? entry.desktopLayout : prev?.desktopLayout,
      mobileLayout: entry.mobileLayout !== undefined ? entry.mobileLayout : prev?.mobileLayout,
      updatedAt: new Date().toISOString()
    };
  }

  const { error } = await supabase
    .from('app_settings')
    .update({
      leaderboard_prizes_config: {
        ...rawCfg,
        seriesReleaseHeroesV1: existingMap
      }
    })
    .eq('id', 1);

  if (error) throw error;
  return existingMap;
};
