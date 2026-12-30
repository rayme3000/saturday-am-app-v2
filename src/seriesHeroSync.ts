import { supabase } from './supabase';
import { saveGraphicAssetRecord } from './Components/GraphicAssetLibraryPicker';
import {
  isCompletedRunSeries,
  isActiveOneShotWednesday,
  getOneShotRemainingMs,
  isChapterReleasedForUser
} from './oneshotWednesday';

// Series Release Hero Banner stays live for 3 days (72 hours) after a chapter drop
export const RELEASE_HERO_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

export interface ReleaseHeroArtFraming {
  pcPanX?: number; // 0..100 (default 50)
  pcPanY?: number; // 0..100 (default 24)
  pcZoom?: number; // 100..240 % (default 100)
  mobilePanX?: number; // 0..100 (default 50)
  mobilePanY?: number; // 0..100 (default 22)
  mobileZoom?: number; // 100..240 % (default 100)
  forceCoverOnlyOnMobile?: boolean; // when true, uses pan/zoom on cover art instead of auto-compositing character cutout
}

export const DEFAULT_RELEASE_HERO_FRAMING: Required<ReleaseHeroArtFraming> = {
  pcPanX: 50,
  pcPanY: 24,
  pcZoom: 100,
  mobilePanX: 50,
  mobilePanY: 22,
  mobileZoom: 100,
  forceCoverOnlyOnMobile: false
};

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

    // For PLUS users, their 24h window starts at Early Access unlock (and also stays active through 24h after official public drop)
    const effectiveUnlockMs =
      isPlusSubscriber && ch.publish_at
        ? releaseMs - 12 * 60 * 60 * 1000
        : releaseMs;

    const ageFromUnlock = now - effectiveUnlockMs;
    const ageFromOfficial = now - releaseMs;
    const withinWindow =
      (ageFromUnlock >= 0 && ageFromUnlock < RELEASE_HERO_WINDOW_MS) ||
      (ageFromOfficial >= 0 && ageFromOfficial < RELEASE_HERO_WINDOW_MS);

    if (withinWindow && releaseMs > newestDropMs) {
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
  if (isPlusSubscriber) return { active: false, sortMs: 0 };
  const cleanSlug = String(seriesSlug || '').trim().toLowerCase();
  if (!cleanSlug) return { active: false, sortMs: 0 };

  const seriesObj = (allSeries || []).find(
    (s: any) => String(s?.slug || '').trim().toLowerCase() === cleanSlug
  );
  if (!seriesObj || seriesObj.is_hidden) return { active: false, sortMs: 0 };

  const remainingMs = getOneShotRemainingMs(seriesObj, allSeries);
  const unlocked = isActiveOneShotWednesday(seriesObj, allSeries) && remainingMs > 0;

  return {
    active: unlocked,
    sortMs: unlocked ? remainingMs : 0
  };
};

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

const loadCorsImage = (url: string): Promise<HTMLImageElement | null> =>
  new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

const drawMangaStageHalftone = (
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number
) => {
  ctx.save();
  ctx.fillStyle = 'rgba(254, 154, 0, 0.055)';
  const step = 20;
  for (let x = x0 + 10; x < x0 + w; x += step) {
    for (let y = y0 + 10; y < y0 + h; y += step) {
      const fade = 1 - Math.min(1, (x - x0) / Math.max(1, w * 0.95));
      const r = Math.max(0.8, 2.4 * fade);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
};

const clampPct = (val: number | undefined, fallback: number) =>
  typeof val === 'number' && Number.isFinite(val)
    ? Math.max(0, Math.min(100, val))
    : fallback;

const clampZoom = (val: number | undefined, fallback = 100) =>
  typeof val === 'number' && Number.isFinite(val)
    ? Math.max(70, Math.min(260, val))
    : fallback;

const drawArtworkInViewport = (
  ctx: CanvasRenderingContext2D,
  primaryImg: HTMLImageElement | null,
  secondaryImg: HTMLImageElement | null,
  vx: number,
  vy: number,
  vw: number,
  vh: number,
  isMobileViewport: boolean,
  framing?: ReleaseHeroArtFraming
) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(vx, vy, vw, vh);
  ctx.clip();

  ctx.fillStyle = '#121215';
  ctx.fillRect(vx, vy, vw, vh);

  const panX = isMobileViewport
    ? clampPct(framing?.mobilePanX, DEFAULT_RELEASE_HERO_FRAMING.mobilePanX)
    : clampPct(framing?.pcPanX, DEFAULT_RELEASE_HERO_FRAMING.pcPanX);
  const panY = isMobileViewport
    ? clampPct(framing?.mobilePanY, DEFAULT_RELEASE_HERO_FRAMING.mobilePanY)
    : clampPct(framing?.pcPanY, DEFAULT_RELEASE_HERO_FRAMING.pcPanY);
  const zoomFactor =
    (isMobileViewport
      ? clampZoom(framing?.mobileZoom, DEFAULT_RELEASE_HERO_FRAMING.mobileZoom)
      : clampZoom(framing?.pcZoom, DEFAULT_RELEASE_HERO_FRAMING.pcZoom)) / 100;

  const hasCustomMobileAdjustment =
    isMobileViewport &&
    (Math.abs(panX - DEFAULT_RELEASE_HERO_FRAMING.mobilePanX) > 0.5 ||
      Math.abs(panY - DEFAULT_RELEASE_HERO_FRAMING.mobilePanY) > 0.5 ||
      Math.abs(zoomFactor - 1) > 0.01 ||
      Boolean(framing?.forceCoverOnlyOnMobile));

  const bgSource = primaryImg || secondaryImg;
  if (bgSource) {
    const bw = Math.max(1, bgSource.naturalWidth || vw);
    const bh = Math.max(1, bgSource.naturalHeight || vh);

    // 1. Atmospheric dark blurred fill behind everything (guarantees zero empty bars even when zoomed out < 100%)
    const blurScale = Math.max(vw / bw, vh / bh) * 1.14;
    ctx.save();
    ctx.filter = 'blur(24px) brightness(0.45) saturate(1.15)';
    ctx.drawImage(
      bgSource,
      vx + (vw - bw * blurScale) / 2,
      vy + (vh - bh * blurScale) / 2,
      bw * blurScale,
      bh * blurScale
    );
    ctx.restore();

    const imgAspect = bw / bh;
    const viewAspect = vw / vh;

    if (!isMobileViewport) {
      // PC Right Viewport (~1.86:1): panX / panY / zoomFactor control exact framing!
      const coverScale = Math.max(vw / bw, vh / bh) * zoomFactor;
      const dw = bw * coverScale;
      const dh = bh * coverScale;
      const dx = vx + (vw - dw) * (panX / 100);
      const dy = vy + (vh - dh) * (panY / 100);
      ctx.drawImage(bgSource, dx, dy, dw, dh);
    } else {
      // Mobile Top Viewport (900 x 870):
      // If user dragged/zoomed mobile framing OR toggled cover-only, apply panX/panY/zoom directly so what they drag matches 1:1!
      if (
        !hasCustomMobileAdjustment &&
        imgAspect > 2.15 &&
        secondaryImg &&
        secondaryImg !== bgSource
      ) {
        const bgSc = Math.max(vw / bw, vh / bh);
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.drawImage(
          bgSource,
          vx + (vw - bw * bgSc) * (panX / 100),
          vy + (vh - bh * bgSc) * 0.3,
          bw * bgSc,
          bh * bgSc
        );
        ctx.restore();

        const cw = Math.max(1, secondaryImg.naturalWidth || 600);
        const ch = Math.max(1, secondaryImg.naturalHeight || 900);
        const charSc = Math.min((vw * 0.94) / cw, (vh * 0.96) / ch) * zoomFactor;
        const cdw = cw * charSc;
        const cdh = ch * charSc;
        const charDx = vx + (vw - cdw) * (panX / 100);
        const charDy = vy + (vh - cdh) * Math.min(1, Math.max(0, panY / 100 + 0.55));
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 28;
        ctx.drawImage(secondaryImg, charDx, charDy, cdw, cdh);
        ctx.restore();
      } else {
        const baseCoverScale =
          !hasCustomMobileAdjustment && imgAspect / viewAspect > 2.2
            ? Math.max((vw * 1.0) / bw, (vh * 0.82) / bh)
            : Math.max(vw / bw, vh / bh);
        const sc = baseCoverScale * zoomFactor;
        const dw = bw * sc;
        const dh = bh * sc;
        const dx = vx + (vw - dw) * (panX / 100);
        const dy = vy + (vh - dh) * (panY / 100);
        ctx.drawImage(bgSource, dx, dy, dw, dh);
      }
    }
  }

  // Subtle inner edge vignette
  const vig = ctx.createLinearGradient(vx, vy, vx, vy + vh);
  vig.addColorStop(0, 'rgba(0,0,0,0.18)');
  vig.addColorStop(0.2, 'rgba(0,0,0,0)');
  vig.addColorStop(0.82, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(vx, vy, vw, vh);

  ctx.restore();
};

export const renderSeriesHeroBannerBlob = async (
  series: any,
  variant: 'desktop' | 'mobile',
  opts?: { isOneshot?: boolean; framing?: ReleaseHeroArtFraming }
): Promise<Blob | null> => {
  const isDesktop = variant === 'desktop';
  const W = isDesktop ? 1800 : 900;
  const H = isDesktop ? 600 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const [coverImg, charImg, logoImg] = await Promise.all([
    loadCorsImage(series?.cover_url || ''),
    loadCorsImage(series?.character_url || ''),
    loadCorsImage(series?.logo_url || '')
  ]);

  const isOneshot = Boolean(opts?.isOneshot);
  const badgeLabel = isOneshot ? '⚡ ONE-SHOT WEDNESDAY' : '🔥 NEW CHAPTER OUT NOW';
  const subLabel = isOneshot
    ? 'FREE 24-HOUR VAULT UNLOCK'
    : `BY ${String(series?.creator_name || 'SATURDAY AM').toUpperCase()}`;
  const ctaText = isOneshot ? 'READ FREE NOW  →' : 'READ CHAPTER  →';

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, W, H);

  if (isDesktop) {
    const cutTopX = 716;
    const cutBotX = 652;
    const stageCenterX = 338;

    drawArtworkInViewport(
      ctx,
      coverImg,
      charImg,
      cutBotX - 12,
      0,
      W - (cutBotX - 12),
      H,
      false,
      opts?.framing
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cutTopX + 18, 0);
    ctx.lineTo(cutBotX + 18, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.filter = 'blur(14px)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cutTopX, 0);
    ctx.lineTo(cutBotX, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const panelGrad = ctx.createLinearGradient(0, 0, cutTopX, H);
    panelGrad.addColorStop(0, '#09090b');
    panelGrad.addColorStop(0.7, '#0e0e12');
    panelGrad.addColorStop(1, '#16161d');
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.clip();
    drawMangaStageHalftone(ctx, 0, 0, cutTopX, H);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.75)';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#fe9a00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cutTopX, -4);
    ctx.lineTo(cutBotX, H + 4);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cutTopX - 8, 0);
    ctx.lineTo(cutBotX - 8, H);
    ctx.stroke();
    ctx.restore();

    ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
    const pillW = Math.min(560, ctx.measureText(badgeLabel).width + 44);
    const pillH = 42;
    const pillX = stageCenterX - pillW / 2;
    const pillY = 44;

    ctx.save();
    ctx.fillStyle = 'rgba(254, 154, 0, 0.14)';
    drawPill(ctx, pillX, pillY, pillW, pillH, 21);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fe9a00';
    ctx.stroke();
    ctx.fillStyle = '#fe9a00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, stageCenterX, pillY + pillH / 2 + 1);
    ctx.restore();

    const logoZoneTop = 112;
    const logoZoneH = 286;
    const maxLogoW = 552;
    const maxLogoH = 264;

    if (logoImg) {
      const lwNat = Math.max(1, logoImg.naturalWidth || 600);
      const lhNat = Math.max(1, logoImg.naturalHeight || 300);
      const lScale = Math.min(maxLogoW / lwNat, maxLogoH / lhNat);
      const lw = lwNat * lScale;
      const lh = lhNat * lScale;
      const lx = stageCenterX - lw / 2;
      const ly = logoZoneTop + (logoZoneH - lh) / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.22)';
      ctx.shadowBlur = 22;
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let titleFont = 56;
      const upTitle = String(series?.title || '').toUpperCase();
      ctx.font = `italic 900 ${titleFont}px "Unbounded", Impact, sans-serif`;
      while (ctx.measureText(upTitle).width > maxLogoW && titleFont > 26) {
        titleFont -= 2;
        ctx.font = `italic 900 ${titleFont}px "Unbounded", Impact, sans-serif`;
      }
      ctx.fillText(upTitle, stageCenterX, logoZoneTop + logoZoneH / 2);
      ctx.restore();
    }

    ctx.save();
    ctx.font = '800 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#d4d4d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subLabel, stageCenterX, 434);
    ctx.restore();

    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    const ctaW = Math.min(540, Math.max(330, ctx.measureText(ctaText).width + 82));
    const ctaH = 66;
    const ctaX = stageCenterX - ctaW / 2;
    const ctaY = 476;

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.45)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, ctaX, ctaY, ctaW, ctaH, 18);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, stageCenterX, ctaY + ctaH / 2 + 1);
    ctx.restore();
  } else {
    const cutLeftY = 858;
    const cutRightY = 824;

    drawArtworkInViewport(
      ctx,
      coverImg,
      charImg,
      0,
      0,
      W,
      cutLeftY + 12,
      true,
      opts?.framing
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, cutLeftY - 16);
    ctx.lineTo(W, cutRightY - 16);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.filter = 'blur(16px)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, cutLeftY);
    ctx.lineTo(W, cutRightY);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const mobGrad = ctx.createLinearGradient(0, cutRightY, 0, H);
    mobGrad.addColorStop(0, '#0c0c10');
    mobGrad.addColorStop(0.35, '#09090b');
    mobGrad.addColorStop(1, '#050507');
    ctx.fillStyle = mobGrad;
    ctx.fill();
    ctx.clip();
    drawMangaStageHalftone(ctx, 0, cutRightY, W, H - cutRightY);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.8)';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#fe9a00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-4, cutLeftY);
    ctx.lineTo(W + 4, cutRightY);
    ctx.stroke();
    ctx.restore();

    ctx.font = '900 20px "Plus Jakarta Sans", sans-serif';
    const mPillW = Math.min(W - 96, ctx.measureText(badgeLabel).width + 56);
    const mPillH = 48;
    const mPillX = (W - mPillW) / 2;
    const midSlashY = (cutLeftY + cutRightY) / 2;
    const mPillY = midSlashY - mPillH / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#09090b';
    drawPill(ctx, mPillX, mPillY, mPillW, mPillH, 24);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fe9a00';
    ctx.stroke();
    ctx.fillStyle = '#fe9a00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, W / 2, mPillY + mPillH / 2 + 1);
    ctx.restore();

    const mLogoTop = 884;
    const mLogoZoneH = 248;
    const maxMLogoW = W * 0.8;
    const maxMLogoH = 228;

    if (logoImg) {
      const lwNat = Math.max(1, logoImg.naturalWidth || 600);
      const lhNat = Math.max(1, logoImg.naturalHeight || 300);
      const lScale = Math.min(maxMLogoW / lwNat, maxMLogoH / lhNat);
      const lw = lwNat * lScale;
      const lh = lhNat * lScale;
      const lx = (W - lw) / 2;
      const ly = mLogoTop + (mLogoZoneH - lh) / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.22)';
      ctx.shadowBlur = 22;
      ctx.drawImage(logoImg, lx, ly, lw, lh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let tSize = 62;
      const upT = String(series?.title || '').toUpperCase();
      ctx.font = `italic 900 ${tSize}px "Unbounded", Impact, sans-serif`;
      while (ctx.measureText(upT).width > maxMLogoW && tSize > 28) {
        tSize -= 2;
        ctx.font = `italic 900 ${tSize}px "Unbounded", Impact, sans-serif`;
      }
      ctx.fillText(upT, W / 2, mLogoTop + mLogoZoneH / 2);
      ctx.restore();
    }

    ctx.save();
    ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#d4d4d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subLabel, W / 2, 1166);
    ctx.restore();

    const mCtaText = isOneshot ? 'READ FREE NOW  →' : 'READ NEW CHAPTER  →';
    const mCtaW = W - 128;
    const mCtaH = 80;
    const mCtaX = 64;
    const mCtaY = 1212;

    ctx.save();
    ctx.shadowColor = 'rgba(254, 154, 0, 0.48)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#fe9a00';
    drawPill(ctx, mCtaX, mCtaY, mCtaW, mCtaH, 22);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = '900 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mCtaText, W / 2, mCtaY + mCtaH / 2 + 1);
    ctx.restore();
  }

  return new Promise(resolve => {
    canvas.toBlob(b => resolve(b), 'image/webp', 0.92);
  });
};

export const generateAndSaveSeriesHeroPair = async (
  series: any,
  allSeries: any[] = [],
  opts?: { isOneshotOverride?: boolean; framing?: ReleaseHeroArtFraming }
): Promise<{ desktopUrl: string; mobileUrl: string; isOneshot: boolean } | null> => {
  if (!series?.slug || !(series?.cover_url || series?.character_url)) return null;
  const isOneshot =
    opts?.isOneshotOverride !== undefined
      ? opts.isOneshotOverride
      : isCompletedRunSeries(series, allSeries);

  const [pcBlob, mobBlob] = await Promise.all([
    renderSeriesHeroBannerBlob(series, 'desktop', {
      isOneshot,
      framing: opts?.framing
    }),
    renderSeriesHeroBannerBlob(series, 'mobile', {
      isOneshot,
      framing: opts?.framing
    })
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

export const buildEditableDesignerTemplatesForSeries = (series: any, allSeries: any[] = []) => {
  const isOneshot = isCompletedRunSeries(series, allSeries);
  const headlineLabel = isOneshot ? '⚡ ONE-SHOT WEDNESDAY' : '🔥 NEW CHAPTER OUT NOW';
  const badgeText = isOneshot ? 'FREE TODAY' : 'OUT NOW';
  const ctaLabel = isOneshot ? 'READ FREE NOW  →' : 'READ CHAPTER  →';
  const subLine = isOneshot
    ? 'FREE 24-HOUR VAULT UNLOCK'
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
    artBlurBackdrop: true,
    splitStagePanel: true,
    hideArtGroup: false,
    hideMainHeadline: false,
    hideMainSubtext: false,
    showFlameWatermark: false,
    flameOpacity: 0.12,
    headlineWrapMode: 'single_line',
    promoText: headlineLabel,
    subText: subLine,
    customHeadlineColor: '#fe9a00',
    customSubtextColor: '#d4d4d8',
    textStrokeEnabled: false,
    textStrokeColor: '#000000',
    textStrokeWidth: 5,
    textShadowEnabled: true,
    textShadowColor: '#000000',
    textShadowBlur: 12,
    showCtaButton: true,
    ctaButtonText: isDesktop ? ctaLabel : isOneshot ? 'READ FREE NOW  →' : 'READ NEW CHAPTER  →',
    ctaBgColor: '#fe9a00',
    ctaTextColor: '#000000',
    showPriceBadge: false,
    badgeValue: badgeText,
    badgeSubLabel: '',
    transforms: isDesktop
      ? {
          art: { x: 0.685, y: 0.5, scale: 1.0 },
          headline: { x: 0.188, y: 0.115, scale: 0.36 },
          subtext: { x: 0.188, y: 0.725, scale: 0.9 },
          badge: { x: 0.188, y: 0.12, scale: 0.65 },
          flame: { x: 0.18, y: 0.5, scale: 0.9 },
          cta: { x: 0.188, y: 0.85, scale: 0.96 }
        }
      : {
          art: { x: 0.5, y: 0.315, scale: 1.0 },
          headline: { x: 0.5, y: 0.625, scale: 0.44 },
          subtext: { x: 0.5, y: 0.864, scale: 0.92 },
          badge: { x: 0.5, y: 0.62, scale: 0.75 },
          flame: { x: 0.5, y: 0.8, scale: 0.9 },
          cta: { x: 0.5, y: 0.928, scale: 1.08 }
        },
    characterLayers: [],
    signatureLayers: [],
    logoLayers: series.logo_url
      ? [
          {
            id: `logo_${series.slug}`,
            label: `${series.title} Logo`,
            imageUrl: series.logo_url,
            x: isDesktop ? 0.188 : 0.5,
            y: isDesktop ? 0.425 : 0.748,
            scale: isDesktop ? 1.48 : 1.72,
            shadowEnabled: true,
            glowEnabled: true,
            glowColor: '#ffffff',
            glowBlur: 14,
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
  framing?: ReleaseHeroArtFraming | null;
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
  entries: SeriesReleaseHeroEntry[],
  opts?: { forceOverwriteAll?: boolean }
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
    const prev = opts?.forceOverwriteAll ? undefined : existingMap[key];
    existingMap[key] = {
      seriesSlug: entry.seriesSlug,
      title: entry.title || prev?.title || entry.seriesSlug,
      desktopUrl: entry.desktopUrl || prev?.desktopUrl || '',
      mobileUrl: entry.mobileUrl || prev?.mobileUrl || '',
      mode: entry.mode || prev?.mode || 'series_release_48h',
      enabled: entry.enabled !== undefined ? entry.enabled : prev?.enabled ?? true,
      isCustomEdited: opts?.forceOverwriteAll
        ? false
        : entry.isCustomEdited !== undefined
        ? entry.isCustomEdited
        : Boolean(
            prev?.isCustomEdited ||
              String(prev?.desktopUrl || '').includes('series_custom_') ||
              String(prev?.mobileUrl || '').includes('series_custom_')
          ),
      framing: opts?.forceOverwriteAll
        ? null
        : entry.framing !== undefined
        ? entry.framing
        : prev?.framing ?? null,
      desktopLayout: opts?.forceOverwriteAll
        ? null
        : entry.desktopLayout !== undefined
        ? entry.desktopLayout
        : prev?.desktopLayout,
      mobileLayout: opts?.forceOverwriteAll
        ? null
        : entry.mobileLayout !== undefined
        ? entry.mobileLayout
        : prev?.mobileLayout,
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