import React, { useState, useEffect, useMemo } from 'react';
import {
  Crown,
  Sparkles,
  Eye,
  Loader2,
  PenTool,
  Layers
} from 'lucide-react';
import { supabase } from '../supabase';
import { fetchSavedGraphicAssets } from './GraphicAssetLibraryPicker';
import {
  FoilPackWrapperVisual,
  normalizeRarity
} from './TradingCardPackOpener';
import {
  HypeCardSkinVisual,
  type CardSkinRolodexItem
} from '../VirtualProfile/CardSkinRolodexSection';

const DEFAULT_FALLBACK_WRAPPER_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const FULL_HYPE_ICON_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const hypeFlameMaskStyle: React.CSSProperties = {
  WebkitMaskImage: `url('${FULL_HYPE_ICON_URL}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${FULL_HYPE_ICON_URL}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

export interface DesignatedSingleCardWrappers {
  commonRareWrapperUrl: string;
  ultraRareWrapperUrl: string;
}

let cachedWrappers: DesignatedSingleCardWrappers | null = null;
let inflightWrappersPromise: Promise<DesignatedSingleCardWrappers> | null = null;

/**
 * Resolves the two designated single-card wrapper artworks from the Shared Graphic & Wrapper Library:
 * - Common / Rare single-card wrapper -> "AM App pack"
 * - Ultra Rare single-card wrapper    -> "AM App pack PREM"
 */
export const resolveDesignatedSingleCardWrappers = async (
  forceRefresh = false
): Promise<DesignatedSingleCardWrappers> => {
  if (!forceRefresh && cachedWrappers) return cachedWrappers;
  if (!forceRefresh && inflightWrappersPromise) return inflightWrappersPromise;

  inflightWrappersPromise = (async () => {
    try {
      const allAssets = await fetchSavedGraphicAssets();
      const wrappers = allAssets.filter(a => a.category === 'foil_wrapper' && a.image_url);

      const norm = (s?: string) =>
        String(s || '')
          .trim()
          .toLowerCase()
          .replace(/[_-]+/g, ' ')
          .replace(/\s+/g, ' ');

      const exactPrem =
        wrappers.find(a => norm(a.title) === 'am app pack prem') ||
        wrappers.find(a => norm(a.title).includes('am app pack prem')) ||
        wrappers.find(a => /\bprem\b/i.test(norm(a.title)));

      const exactStandard =
        wrappers.find(a => norm(a.title) === 'am app pack') ||
        wrappers.find(
          a => norm(a.title).includes('am app pack') && !norm(a.title).includes('prem')
        );

      const resolved: DesignatedSingleCardWrappers = {
        commonRareWrapperUrl:
          exactStandard?.image_url ||
          wrappers.find(w => w.image_url !== exactPrem?.image_url)?.image_url ||
          DEFAULT_FALLBACK_WRAPPER_URL,
        ultraRareWrapperUrl:
          exactPrem?.image_url ||
          exactStandard?.image_url ||
          DEFAULT_FALLBACK_WRAPPER_URL
      };

      cachedWrappers = resolved;
      return resolved;
    } catch {
      return {
        commonRareWrapperUrl: DEFAULT_FALLBACK_WRAPPER_URL,
        ultraRareWrapperUrl: DEFAULT_FALLBACK_WRAPPER_URL
      };
    } finally {
      inflightWrappersPromise = null;
    }
  })();

  return inflightWrappersPromise;
};

export const pickSingleCardWrapperForRarity = (
  rarityRaw: string | undefined,
  wrappers: DesignatedSingleCardWrappers | null | undefined,
  customFallbackUrl?: string | null
): string => {
  const normR = normalizeRarity(rarityRaw);
  if (normR === 'ultra_rare') {
    return (
      wrappers?.ultraRareWrapperUrl ||
      customFallbackUrl ||
      DEFAULT_FALLBACK_WRAPPER_URL
    );
  }
  return (
    wrappers?.commonRareWrapperUrl ||
    customFallbackUrl ||
    DEFAULT_FALLBACK_WRAPPER_URL
  );
};

export const useDesignatedSingleCardWrappers = (): DesignatedSingleCardWrappers => {
  const [state, setState] = useState<DesignatedSingleCardWrappers>(
    () =>
      cachedWrappers || {
        commonRareWrapperUrl: DEFAULT_FALLBACK_WRAPPER_URL,
        ultraRareWrapperUrl: DEFAULT_FALLBACK_WRAPPER_URL
      }
  );

  useEffect(() => {
    let mounted = true;
    resolveDesignatedSingleCardWrappers().then(res => {
      if (mounted) setState(res);
    });
    const onAssetsUpdated = () => {
      resolveDesignatedSingleCardWrappers(true).then(res => {
        if (mounted) setState(res);
      });
    };
    window.addEventListener('graphicAssetsUpdated', onAssetsUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('graphicAssetsUpdated', onAssetsUpdated);
    };
  }, []);

  return state;
};

// Cached Trading Cards lookup so Bundle Cards can distinguish Common/Rare vs Ultra Rare bonus cards
let cachedTradingCardsMeta: Record<string, { id: string; name: string; rarity: string }> | null =
  null;

const useTradingCardsRarityMap = () => {
  const [map, setMap] = useState<Record<string, { id: string; name: string; rarity: string }>>(
    () => cachedTradingCardsMeta || {}
  );

  useEffect(() => {
    if (cachedTradingCardsMeta) return;
    let active = true;
    supabase
      .from('trading_cards')
      .select('id, name, rarity')
      .eq('is_active', true)
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        const next: Record<string, { id: string; name: string; rarity: string }> = {};
        data.forEach((c: any) => {
          if (c?.id) {
            next[String(c.id)] = {
              id: String(c.id),
              name: String(c.name || 'Trading Card'),
              rarity: String(c.rarity || 'common')
            };
          }
        });
        cachedTradingCardsMeta = next;
        setMap(next);
      });
    return () => {
      active = false;
    };
  }, []);

  return map;
};

const LootPillBadge: React.FC<{
  label: string;
  highlightGold?: boolean;
}> = ({ label, highlightGold = false }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider whitespace-nowrap leading-none ${
      highlightGold
        ? 'bg-amber-950/90 border-yellow-300/80 text-yellow-200 shadow-[0_0_12px_rgba(250,204,21,0.22)]'
        : 'bg-zinc-950 border-zinc-700/90 text-zinc-200'
    }`}
  >
    <Layers
      className={`w-2.5 h-2.5 shrink-0 ${
        highlightGold ? 'text-yellow-300' : 'text-[#fe9a00]'
      }`}
    />
    <span>{label}</span>
  </span>
);

export interface BundleVisualShowcaseProps {
  bundle: any;
  bundleSkins: CardSkinRolodexItem[];
  boosterPacksCatalog?: any[];
  isOwned: boolean;
  isPlusSubscriber: boolean;
  viewerBillingTier: 'free' | 'month' | 'year';
  effectivePrice: number;
  strikethroughPrice: number | null;
  configuredAnnualPlusPrice: number | null;
  isPlusVipDiscountActive: boolean;
  isPlusCosmeticUpgradeOnly: boolean;
  discountPct: number;
  annualSavingsOverMonthly: number;
  isBusy: boolean;
  countdownBannerNode?: React.ReactNode;
  creatorSupportNode?: React.ReactNode;
  getSignatureUrlForCreator: (creatorName?: string) => string;
  onInspect: () => void;
  onPrimaryAction: (e: React.MouseEvent) => void;
  onNavigateToSub?: () => void;
  className?: string;
}

export const BundleVisualShowcase: React.FC<BundleVisualShowcaseProps> = ({
  bundle,
  bundleSkins,
  boosterPacksCatalog = [],
  isOwned,
  isPlusSubscriber,
  viewerBillingTier,
  effectivePrice,
  strikethroughPrice,
  configuredAnnualPlusPrice,
  isPlusVipDiscountActive,
  isPlusCosmeticUpgradeOnly,
  discountPct,
  annualSavingsOverMonthly,
  isBusy,
  countdownBannerNode,
  creatorSupportNode,
  getSignatureUrlForCreator,
  onInspect,
  onPrimaryAction,
  onNavigateToSub,
  className = ''
}) => {
  const designatedWrappers = useDesignatedSingleCardWrappers();
  const cardsRarityMap = useTradingCardsRarityMap();

  const isFlagship = Boolean(bundle?.is_flagship_bundle);
  const isStarter = Boolean(bundle?.is_starter_bundle);

  const avatars: string[] = useMemo(
    () =>
      Array.isArray(bundle?.avatar_urls)
        ? bundle.avatar_urls.filter(Boolean).map(String)
        : [],
    [bundle?.avatar_urls]
  );

  const autographs: string[] = useMemo(
    () =>
      Array.isArray(bundle?.autograph_creators)
        ? bundle.autograph_creators.filter(Boolean).map(String)
        : [],
    [bundle?.autograph_creators]
  );

  const bonusHypes = Number(bundle?.bonus_vaulted_hypes || 0);

  // Resolve all attached Booster Packs (supports single `booster_pack_id` AND array `booster_pack_ids`)
  const attachedPackIds: string[] = useMemo(() => {
    const rawList: string[] = [];
    if (Array.isArray(bundle?.booster_pack_ids) && bundle.booster_pack_ids.length > 0) {
      bundle.booster_pack_ids.filter(Boolean).forEach((id: any) => rawList.push(String(id)));
    } else if (bundle?.booster_pack_id) {
      rawList.push(String(bundle.booster_pack_id));
    }
    return rawList;
  }, [bundle?.booster_pack_id, bundle?.booster_pack_ids]);

  const primaryPackObj = useMemo(() => {
    if (attachedPackIds.length === 0) return null;
    return (
      boosterPacksCatalog.find(pk => String(pk.id) === String(attachedPackIds[0])) || null
    );
  }, [attachedPackIds, boosterPacksCatalog]);

  const isPackGuaranteedUltraSlot4 = useMemo(() => {
    if (!primaryPackObj) return false;
    if (Number(primaryPackObj.slot4_ultra_odds) >= 100) return true;
    if (primaryPackObj.pinned_slot4_card_id) {
      const pinnedMeta = cardsRarityMap[String(primaryPackObj.pinned_slot4_card_id)];
      if (pinnedMeta && normalizeRarity(pinnedMeta.rarity) === 'ultra_rare') return true;
    }
    return false;
  }, [primaryPackObj, cardsRarityMap]);

  // Resolve any attached Single Trading Cards (distinguishes Common/Rare vs Ultra Rare)
  const { standardCardCount, ultraCardCount } = useMemo(() => {
    const ids: string[] = Array.isArray(bundle?.trading_card_ids)
      ? bundle.trading_card_ids.filter(Boolean).map(String)
      : [];
    let std = 0;
    let ult = 0;
    ids.forEach(cid => {
      if (cid === '__RNG_ULTRA_RARE__') {
        ult += 1;
      } else if (cid === '__RNG_COMMON_RARE__') {
        std += 1;
      } else {
        const meta = cardsRarityMap[cid];
        if (meta && normalizeRarity(meta.rarity) === 'ultra_rare') ult += 1;
        else std += 1;
      }
    });
    return { standardCardCount: std, ultraCardCount: ult };
  }, [bundle?.trading_card_ids, cardsRarityMap]);

  const packWrapperThumbUrl = useMemo(() => {
    if (primaryPackObj?.wrapper_image_url) {
      return primaryPackObj.wrapper_image_url;
    }
    return isPackGuaranteedUltraSlot4
      ? designatedWrappers.ultraRareWrapperUrl
      : designatedWrappers.commonRareWrapperUrl;
  }, [primaryPackObj, isPackGuaranteedUltraSlot4, designatedWrappers]);

  return (
    <div
      onClick={onInspect}
      className={`relative overflow-hidden bg-gradient-to-b from-zinc-950 via-zinc-900/95 to-black border-2 ${
        isOwned
          ? 'border-emerald-500/70 shadow-[0_0_28px_rgba(16,185,129,0.18)]'
          : isStarter
          ? 'border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.28)]'
          : isPlusCosmeticUpgradeOnly
          ? 'border-purple-400 shadow-[0_0_35px_rgba(168,85,247,0.24)]'
          : isFlagship
          ? 'border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.25)]'
          : 'border-[#fe9a00] shadow-[0_0_35px_rgba(254,154,0,0.18)]'
      } rounded-3xl p-4 sm:p-6 cursor-pointer group/bundle transition-all ${className}`}
    >
      {/* =====================================================================
          1. CLEAN TOP HEADER ROW (STATUS PILLS + BUNDLE TITLE ONLY)
      ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {isStarter && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-300 text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
              <Crown className="w-2.5 h-2.5 fill-black" /> OFFICIAL AM+ STARTER
            </span>
          )}
          {isFlagship && !isStarter && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-300 text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
              <Crown className="w-2.5 h-2.5 fill-black" /> FLAGSHIP SERIES
            </span>
          )}
          {bundle?.promo_badge && !isStarter && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fe9a00] text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
              <Sparkles className="w-2.5 h-2.5 fill-black" />
              {bundle.promo_badge}
            </span>
          )}

          {isOwned ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
              ✓ OWNED
            </span>
          ) : isPlusVipDiscountActive ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500 text-white text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
              ✦ {viewerBillingTier === 'year' ? 'ANNUAL VIP' : 'MONTHLY PLUS'} ({discountPct}% OFF)
            </span>
          ) : (
            discountPct > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
                SAVE {discountPct}% OFF
              </span>
            )
          )}

          {isPlusCosmeticUpgradeOnly ? (
            <span className="px-2.5 py-0.5 rounded-full bg-purple-950/90 border border-purple-400/60 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-purple-200 inline-flex items-center gap-1">
              <Crown className="w-2.5 h-2.5 text-yellow-300" /> PLUS VIP • COSMETICS ONLY
            </span>
          ) : (
            bundle?.include_1yr_sub && (
              <span className="px-2.5 py-0.5 rounded-full bg-black/90 border border-[#fe9a00]/50 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-white inline-flex items-center gap-1">
                <Crown className="w-2.5 h-2.5 text-[#fe9a00]" /> +1-YR PLUS PASS
              </span>
            )
          )}
        </div>

        <h3 className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-white">
          {bundle?.title}
        </h3>
      </div>

      {countdownBannerNode}

      {/* =====================================================================
          2. INTERACTIVE 3D-TILT HYPE CARD SKIN PREVIEWS (FLAT TILT + SHEEN)
      ===================================================================== */}
      {bundleSkins.length > 0 && (
        <div
          className={`grid gap-3 sm:gap-4 mb-4 ${
            bundleSkins.length === 1
              ? 'grid-cols-1 max-w-md mx-auto'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {bundleSkins.map(sk => (
            <HypeCardSkinVisual
              key={sk.id}
              skin={sk}
              interactiveTilt={true}
            />
          ))}
        </div>
      )}

      {/* =====================================================================
          3. IMAGE-DRIVEN LOOT DOCK (THUMBNAILS ON TOP • PILL LABELS UNDERNEATH)
      ===================================================================== */}
      <div className="bg-black/85 border border-zinc-800/90 rounded-2xl p-3.5 sm:p-4 flex flex-col xl:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-end justify-center xl:justify-start gap-4 sm:gap-5">
          {/* AVATARS SLOT */}
          {avatars.length > 0 && (
            <div className="flex flex-col items-center gap-2">
              <div className="min-h-[56px] flex items-center justify-center gap-1.5">
                {avatars.slice(0, 5).map((avUrl, idx) => (
                  <img
                    key={idx}
                    src={avUrl}
                    alt={`Avatar ${idx + 1}`}
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-900 shadow-md"
                  />
                ))}
              </div>
              <LootPillBadge
                label={`+${avatars.length} AVATAR${avatars.length > 1 ? 'S' : ''}`}
              />
            </div>
          )}

          {/* BOOSTER PACK SLOT */}
          {attachedPackIds.length > 0 && (
            <div className="flex flex-col items-center gap-2">
              <div className="min-h-[56px] flex items-center justify-center">
                <div className="w-10 sm:w-11 transition-transform duration-200 group-hover/bundle:scale-105">
                  <FoilPackWrapperVisual
                    wrapperUrl={packWrapperThumbUrl}
                    title={primaryPackObj?.title || 'Booster Pack'}
                  />
                </div>
              </div>
              <LootPillBadge
                highlightGold={isPackGuaranteedUltraSlot4}
                label={
                  isPackGuaranteedUltraSlot4
                    ? `+${attachedPackIds.length} ULTRA RARE PACK${
                        attachedPackIds.length > 1 ? 'S' : ''
                      }`
                    : `+${attachedPackIds.length} BOOSTER PACK${
                        attachedPackIds.length > 1 ? 'S' : ''
                      }`
                }
              />
            </div>
          )}

          {/* SINGLE BONUS TRADING CARD SLOT (COMMON / RARE — WRAPPED IN "AM App pack") */}
          {standardCardCount > 0 && (
            <div className="flex flex-col items-center gap-2">
              <div className="min-h-[56px] flex items-center justify-center">
                <div className="w-9 sm:w-10 transition-transform duration-200 group-hover/bundle:scale-105">
                  <FoilPackWrapperVisual
                    wrapperUrl={designatedWrappers.commonRareWrapperUrl}
                    title="Bonus Trading Card"
                  />
                </div>
              </div>
              <LootPillBadge
                label={`+${standardCardCount} TRADING CARD${
                  standardCardCount > 1 ? 'S' : ''
                }`}
              />
            </div>
          )}

          {/* SINGLE ULTRA RARE TRADING CARD SLOT (WRAPPED IN "AM App pack PREM") */}
          {ultraCardCount > 0 && (
            <div className="flex flex-col items-center gap-2">
              <div className="min-h-[56px] flex items-center justify-center">
                <div className="w-9 sm:w-10 transition-transform duration-200 group-hover/bundle:scale-105">
                  <FoilPackWrapperVisual
                    wrapperUrl={designatedWrappers.ultraRareWrapperUrl}
                    title="Ultra Rare Trading Card"
                  />
                </div>
              </div>
              <LootPillBadge
                highlightGold
                label={`+${ultraCardCount} ULTRA RARE CARD${
                  ultraCardCount > 1 ? 'S' : ''
                }`}
              />
            </div>
          )}

          {/* CREATOR SIGNATURES / AUTOGRAPHS SLOT */}
          {autographs.length > 0 && (
            <div className="flex flex-col items-center gap-2">
              <div className="min-h-[56px] flex items-center justify-center gap-2">
                {autographs.map((cName, idx) => {
                  const sigUrl = getSignatureUrlForCreator(cName);
                  return (
                    <div
                      key={idx}
                      title={`${cName} Gold Autograph`}
                      className="h-12 px-2.5 rounded-xl bg-zinc-950 border border-[#fe9a00]/50 flex flex-col items-center justify-center"
                    >
                      {sigUrl ? (
                        <div className="w-14 sm:w-16 h-6 flex items-center justify-center">
                          <div
                            className="w-full h-full bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-yellow-500"
                            style={{
                              WebkitMaskImage: `url('${sigUrl}')`,
                              WebkitMaskSize: 'contain',
                              WebkitMaskRepeat: 'no-repeat',
                              WebkitMaskPosition: 'center',
                              maskImage: `url('${sigUrl}')`,
                              maskSize: 'contain',
                              maskRepeat: 'no-repeat',
                              maskPosition: 'center'
                            }}
                          />
                        </div>
                      ) : (
                        <PenTool className="w-4 h-4 text-[#fe9a00]" />
                      )}
                      <span className="text-[6.5px] font-black uppercase tracking-widest text-[#fe9a00] truncate max-w-[72px]">
                        {cName}
                      </span>
                    </div>
                  );
                })}
              </div>
              <LootPillBadge
                label={`+${autographs.length} SIGNATURE${autographs.length > 1 ? 'S' : ''}`}
              />
            </div>
          )}

          {/* VAULTED HYPES SLOT */}
          {bonusHypes > 0 && (
            <div className="flex flex-col items-center gap-2">
              <div className="min-h-[56px] flex items-center justify-center">
                <div className="w-11 h-11 rounded-2xl bg-amber-950/75 border border-yellow-300/80 flex items-center justify-center shadow-[0_0_16px_rgba(250,204,21,0.3)]">
                  <span
                    aria-hidden="true"
                    style={hypeFlameMaskStyle}
                    className="w-6 h-6 bg-gradient-to-t from-amber-400 via-yellow-200 to-white inline-block"
                  />
                </div>
              </div>
              <LootPillBadge
                highlightGold
                label={`+${bonusHypes} VAULTED HYPES`}
              />
            </div>
          )}
        </div>

        {/* PRICE + CTA BLOCK */}
        <div className="w-full xl:w-auto flex flex-wrap items-center justify-between xl:justify-end gap-3 pt-3 xl:pt-0 border-t xl:border-t-0 border-zinc-800 shrink-0">
          <div className="text-left xl:text-right mr-1">
            {isOwned ? (
              <span className="text-lg sm:text-xl font-black italic uppercase text-emerald-400">
                ✓ OWNED
              </span>
            ) : (
              <div className="flex items-baseline gap-1.5">
                {strikethroughPrice !== null && (
                  <span className="text-sm font-black italic text-zinc-500 line-through">
                    ${strikethroughPrice.toFixed(2)}
                  </span>
                )}
                <span className="text-2xl sm:text-3xl font-black italic text-white leading-none">
                  {effectivePrice === 0 ? 'FREE' : `$${effectivePrice.toFixed(2)}`}
                </span>
              </div>
            )}

            {!isOwned && !isPlusSubscriber && onNavigateToSub ? (
              <span
                onClick={e => {
                  e.stopPropagation();
                  onNavigateToSub();
                }}
                className="text-[8.5px] font-black uppercase tracking-wider text-purple-300 hover:text-white flex items-center gap-1 cursor-pointer mt-0.5"
              >
                <Crown className="w-2.5 h-2.5 text-yellow-300" /> PLUS Members Save Up to 60% →
              </span>
            ) : !isOwned &&
              viewerBillingTier === 'month' &&
              annualSavingsOverMonthly > 0 &&
              configuredAnnualPlusPrice !== null &&
              onNavigateToSub ? (
              <span
                onClick={e => {
                  e.stopPropagation();
                  onNavigateToSub();
                }}
                className="text-[8.5px] font-black uppercase tracking-wider text-yellow-300 hover:text-white flex items-center gap-1 cursor-pointer mt-0.5"
              >
                <Crown className="w-2.5 h-2.5 text-yellow-300" /> Annual VIPs Save Up to 60% →
              </span>
            ) : (
              <span className="text-[8px] font-bold uppercase tracking-widest text-[#fe9a00] flex items-center xl:justify-end gap-1 mt-0.5">
                <Eye className="w-2.5 h-2.5" /> Tap Card to Inspect
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onPrimaryAction}
            className={`px-5 py-3.5 font-black uppercase tracking-widest text-[11px] rounded-xl transition-all cursor-pointer shrink-0 ${
              isOwned
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 hover:bg-emerald-400 hover:text-black'
                : isPlusCosmeticUpgradeOnly
                ? 'bg-gradient-to-r from-purple-400 via-fuchsia-300 to-amber-300 hover:from-white hover:to-white text-black shadow-[0_0_20px_rgba(168,85,247,0.45)]'
                : 'bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black shadow-[0_0_20px_rgba(254,154,0,0.4)]'
            }`}
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isOwned ? (
              '✓ Owned • View Loadout'
            ) : effectivePrice === 0 ? (
              'Claim Free'
            ) : isPlusCosmeticUpgradeOnly ? (
              `VIP Unlock ($${effectivePrice.toFixed(2)})`
            ) : (
              `Unlock ($${effectivePrice.toFixed(2)})`
            )}
          </button>
        </div>
      </div>

      {creatorSupportNode}
    </div>
  );
};