import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Sparkles,
  Flame,
  ShieldCheck,
  Gift,
  Key,
  ChevronDown,
  ChevronUp,
  Loader2,
  Clock,
  CheckCircle2,
  Package,
  ShoppingBag,
  Zap,
  Heart,
  X,
  AlertTriangle,
  CalendarClock,
  BookOpen
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { DEV_CUT_PERCENT, MAX_CREATOR_POOL_PERCENT } from '../referralAttribution';
import {
  formatOfferCountdown,
  isItemWithinSchedule,
  resolveEffectiveStoreProduct,
  resolveProductViewerPricing,
  resolveViewerBillingTier
} from './InAppStoreSection';
import { PageScopedHeroBanner } from '../Components/PageScopedHeroBanner';
import {
  FeatureTutorialModal,
  TutorialHelpButton,
  TUTORIAL_IDS,
  DEFAULT_ANNUAL_BUNDLE_SLIDES
} from '../Components/FeatureTutorialModal';
import { BundleVisualShowcase } from '../Components/BundleVisualShowcase';
import { HypeCardSkinVisual } from '../VirtualProfile/CardSkinRolodexSection';

const doCreatorNamesMatch = (a?: string, b?: string): boolean => {
  const norm = (s?: string) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const extractParts = (raw?: string) => {
    const m = String(raw || '').toLowerCase().match(/^(.+?)\s*\((.+?)\)$/);
    return m ? [norm(raw), norm(m[1]), norm(m[2])] : [norm(raw)];
  };
  const partsA = extractParts(a);
  const partsB = extractParts(b);
  return partsA.some(pa => pa.length >= 3 && partsB.includes(pa));
};

interface SubscriptionPromoConfig {
  starter_title: string;
  starter_subtitle: string;
  starter_regular_price_dollars: number;
  annual_base_price_dollars: number;
  monthly_base_price_dollars: number;
  starter_hype_box_id: string;
  promo_enabled: boolean;
  promo_target: 'starter_bundle' | 'annual' | 'both';
  promo_code: string;
  promo_badge: string;
  promo_price_dollars: number;
  promo_expires_at: string | null;
  auto_apply_at_checkout: boolean;
}

const DEFAULT_PROMO_CONFIG: SubscriptionPromoConfig = {
  starter_title: 'Official AM+ Starter Bundle',
  starter_subtitle:
    '1-Year PLUS Pass + 2x AM Hype Card Skins + 1x 4-Card Booster Pack + 5x Exclusive Avatars + 10 Vaulted Hypes',
  starter_regular_price_dollars: 24.99,
  annual_base_price_dollars: 19.99,
  monthly_base_price_dollars: 1.99,
  starter_hype_box_id: '',
  promo_enabled: false,
  promo_target: 'starter_bundle',
  promo_code: 'AMSTARTER999',
  promo_badge: 'FLASH STARTER SALE',
  promo_price_dollars: 9.99,
  promo_expires_at: '2027-01-06T04:59:59Z',
  auto_apply_at_checkout: true
};

export const Subscription = ({ onBack, onNavigate, onLoginClick }: any) => {
  const { seriesList = [], cardSkins = [], vaultAvatars = [] } = useSeriesData();

  const [userProfile, setUserProfile] = useState<any>(null);
  const [promoCfg, setPromoCfg] = useState<SubscriptionPromoConfig>(DEFAULT_PROMO_CONFIG);
  const [storeBundles, setStoreBundles] = useState<any[]>([]);
  const [boosterPacks, setBoosterPacks] = useState<any[]>([]);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [masterSignatures, setMasterSignatures] = useState<Record<string, string>>({});
  const [purchasedProductIds, setPurchasedProductIds] = useState<string[]>([]);
  const [claimedStarterEditions, setClaimedStarterEditions] = useState<string[]>([]);
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>([]);
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>([]);

  // Checkout & Promo / Referral State
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [skipReferralTrial, setSkipReferralTrial] = useState<boolean>(false);
  const [activeReferralCode, setActiveReferralCode] = useState<string>('');
  const [referralPartnerName, setReferralPartnerName] = useState<string>('');
  const [referralRole, setReferralRole] = useState<string>('creator');

  // 1-Click Legal Cancellation Modal & State
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelingSub, setCancelingSub] = useState<boolean>(false);

  // Collapsible Code Redemption Drawer
  const [isCodeDrawerOpen, setIsCodeDrawerOpen] = useState<boolean>(false);
  const [codeEntry, setCodeEntry] = useState<string>('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>('');
  const [redeemingCode, setRedeemingCode] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const [inspectedBundle, setInspectedBundle] = useState<any | null>(null);
  const [forceSubTutorial, setForceSubTutorial] = useState<boolean>(false);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());
  const processedReturnRef = useRef<string | null>(null);
  const checkedLoyaltyRef = useRef<string | null>(null);

  const isPremium = Boolean(userProfile?.is_premium);
  const viewerBillingTier = useMemo(() => resolveViewerBillingTier(userProfile), [userProfile]);
  const rawSubStatus = String(userProfile?.subscription_status || '').trim().toLowerCase();
  const isTrialing = rawSubStatus === 'trialing';
  const isAutoRenewCanceled = rawSubStatus === 'canceled' || rawSubStatus === 'cancelled';

  useEffect(() => {
    const timer = window.setInterval(() => setLiveNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!inspectedBundle && !showCancelModal) return;
    window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
    return () => {
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
    };
  }, [inspectedBundle, showCancelModal]);

  const loadSubscriptionData = useCallback(async () => {
    const [
      { data: appSet },
      { data: prodRows },
      { data: packRows },
      { data: sigRows },
      { data: creatorRows },
      {
        data: { user }
      }
    ] = await Promise.all([
      supabase
        .from('app_settings')
        .select('subscription_promo_config')
        .eq('id', 1)
        .maybeSingle(),
      supabase
        .from('in_app_store_products')
        .select('*')
        .eq('is_active', true)
        .eq('product_type', 'bundle')
        .order('created_at', { ascending: false }),
      supabase
        .from('trading_card_packs')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase.from('creator_signatures').select('creator_name, signature_url'),
      supabase.from('series_creators').select('name, avatar_url'),
      supabase.auth.getUser()
    ]);

    const officialStoreStarter = (prodRows || []).find((p: any) => Boolean(p.is_starter_bundle));

    if (appSet?.subscription_promo_config && typeof appSet.subscription_promo_config === 'object') {
      const cfg = appSet.subscription_promo_config;
      const rawAnnualBase = Number(cfg.annual_base_price_dollars ?? 19.99);
      const normalizedAnnualBase =
        !Number.isFinite(rawAnnualBase) || rawAnnualBase <= 0 || rawAnnualBase === 20
          ? 19.99
          : rawAnnualBase;

      setPromoCfg({
        starter_title:
          officialStoreStarter?.title || cfg.starter_title || DEFAULT_PROMO_CONFIG.starter_title,
        starter_subtitle:
          officialStoreStarter?.description ||
          cfg.starter_subtitle ||
          DEFAULT_PROMO_CONFIG.starter_subtitle,
        starter_regular_price_dollars: Number(
          officialStoreStarter?.listed_price_dollars ??
            cfg.starter_regular_price_dollars ??
            DEFAULT_PROMO_CONFIG.starter_regular_price_dollars
        ),
        annual_base_price_dollars: normalizedAnnualBase,
        monthly_base_price_dollars: Number(cfg.monthly_base_price_dollars ?? 1.99),
        starter_hype_box_id: cfg.starter_hype_box_id || '',
        promo_enabled: Boolean(cfg.promo_enabled),
        promo_target: cfg.promo_target || 'starter_bundle',
        promo_code: String(cfg.promo_code || '').trim().toUpperCase(),
        promo_badge: cfg.promo_badge || 'SPECIAL OFFER',
        promo_price_dollars: Number(cfg.promo_price_dollars ?? 9.99),
        promo_expires_at: cfg.promo_expires_at || null,
        auto_apply_at_checkout: cfg.auto_apply_at_checkout !== false
      });
    } else if (officialStoreStarter) {
      setPromoCfg(prev => ({
        ...prev,
        starter_title: officialStoreStarter.title || prev.starter_title,
        starter_subtitle: officialStoreStarter.description || prev.starter_subtitle,
        starter_regular_price_dollars: Number(
          officialStoreStarter.listed_price_dollars ?? prev.starter_regular_price_dollars
        )
      }));
    }

    if (prodRows) setStoreBundles(prodRows);
    if (packRows) setBoosterPacks(packRows);
    if (creatorRows) setCreatorProfiles(creatorRows);

    if (sigRows) {
      const sMap: Record<string, string> = {};
      sigRows.forEach((r: any) => {
        if (r.creator_name && r.signature_url) {
          sMap[r.creator_name.trim()] = r.signature_url;
        }
      });
      setMasterSignatures(sMap);
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlRef =
        params.get('ref') ||
        params.get('vip') ||
        localStorage.getItem('am_referral_code') ||
        sessionStorage.getItem('am_referral_code') ||
        '';
      const urlPromo = params.get('promo') || sessionStorage.getItem('am_pending_promo_code') || '';

      if (urlRef) {
        const cleanRef = urlRef.trim().toUpperCase();
        setActiveReferralCode(cleanRef);
        const storedPartner = localStorage.getItem('am_referral_partner_name') || '';
        const storedRole = localStorage.getItem('am_referral_role') || 'creator';
        if (storedPartner) setReferralPartnerName(storedPartner);
        if (storedRole) setReferralRole(storedRole);
      }

      if (urlPromo) {
        const cleanP = urlPromo.trim().toUpperCase();
        setCodeEntry(cleanP);
        setAppliedPromoCode(cleanP);
        setIsCodeDrawerOpen(true);
        sessionStorage.removeItem('am_pending_promo_code');
      }
    }

    if (user) {
      const [{ data: prof }, { data: ledgerRows }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('store_payout_ledger')
          .select('product_id')
          .eq('user_id', user.id)
      ]);

      if (prof) {
        setUserProfile(prof);
        if (!activeReferralCode && prof.referred_by_code) {
          setActiveReferralCode(String(prof.referred_by_code).trim().toUpperCase());
        }
        const dbSkins: string[] = Array.isArray(prof.unlocked_skins)
          ? prof.unlocked_skins.map(String)
          : [];
        let localSkins: string[] = [];
        try {
          localSkins = JSON.parse(
            localStorage.getItem(`am_unlocked_skins_${user.id}`) || '[]'
          ).map(String);
        } catch {
          // ignore
        }
        setUnlockedSkins(
          Array.from(new Set([...dbSkins, ...localSkins, prof.card_skin || ''].filter(Boolean)))
        );
        setUnlockedAvatars(
          Array.isArray(prof.unlocked_avatars) ? prof.unlocked_avatars.map(String) : []
        );
        setClaimedStarterEditions(
          Array.isArray(prof.claimed_starter_editions)
            ? prof.claimed_starter_editions
                .map((x: any) => String(x || '').trim().toLowerCase())
                .filter(Boolean)
            : []
        );

        if (prof.is_premium && checkedLoyaltyRef.current !== user.id) {
          checkedLoyaltyRef.current = user.id;
          supabase
            .rpc('check_and_grant_subscription_loyalty_drops')
            .then(
              ({ data }) => {
                if (Array.isArray(data?.dropped) && data.dropped.length > 0) {
                  window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
                }
              },
              () => {}
            );
        }
      }

      if (ledgerRows) {
        setPurchasedProductIds(
          Array.from(
            new Set(ledgerRows.map((r: any) => String(r.product_id || '')).filter(Boolean))
          )
        );
      }
    } else {
      setUserProfile(null);
    }
  }, [activeReferralCode]);

  useEffect(() => {
    loadSubscriptionData();
    window.addEventListener('profileUpdated', loadSubscriptionData);
    window.addEventListener('storeCatalogUpdated', loadSubscriptionData);
    return () => {
      window.removeEventListener('profileUpdated', loadSubscriptionData);
      window.removeEventListener('storeCatalogUpdated', loadSubscriptionData);
    };
  }, [loadSubscriptionData]);

  // Handle Stripe Return URLs (`?status=sub_success` or `?store_product_success=...`)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const subStatus = params.get('status');
    const planReturned = params.get('plan');
    const trialFlag = params.get('trial');
    const bundleSuccessId = params.get('store_product_success');
    const isPlusCosmeticReturn = params.get('plus_cosmetic_upgrade') === '1';
    const stripeSessId = params.get('session_id');

    if (subStatus === 'sub_success' && processedReturnRef.current !== 'sub_success') {
      processedReturnRef.current = 'sub_success';
      const isStarter = planReturned === 'starter_bundle';
      const isAnnual = isStarter || planReturned === 'annual';
      const onTrial = trialFlag === '1';
      setStatusBanner({
        tone: 'success',
        text: isStarter
          ? onTrial
            ? '🎉 Welcome to your 3-Day Free PLUS Trial! Enjoy full vault reading today — your Golden AM+ Starter Box unlocks automatically in your Profile once Year-1 payment clears.'
            : '🎉 Welcome to Saturday AM+ VIP! Your Golden AM+ Starter Box is waiting to be unsealed at the top of your Profile!'
          : isAnnual
          ? '🎉 Welcome to Saturday AM+ Annual VIP! Full Vault reading, 3 weekly Super Hypes & up to 60% off select Store items are now active!'
          : '🎉 Welcome to Saturday AM+ Monthly PLUS! Full Vault reading, 3 weekly Super Hypes & up to 35% off select Store items are now active!'
      });
      window.history.replaceState({}, '', '/?view=sub');
      loadSubscriptionData();
      window.dispatchEvent(new Event('profileUpdated'));
      window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
    }

    if (
      bundleSuccessId &&
      storeBundles.length > 0 &&
      processedReturnRef.current !== bundleSuccessId
    ) {
      const matched = storeBundles.find(
        b => String(b.id) === bundleSuccessId || String(b.slug) === bundleSuccessId
      );
      if (matched) {
        processedReturnRef.current = bundleSuccessId;
        supabase.auth.getUser().then(async ({ data: { user } }) => {
          if (!user) return;
          const [{ data: prof }, { data: existingPurchase }] = await Promise.all([
            supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
            supabase
              .from('store_payout_ledger')
              .select('id')
              .eq('user_id', user.id)
              .eq('product_id', String(matched.id))
              .limit(1)
              .maybeSingle()
          ]);

          if (prof && !existingPurchase) {
            const skinIds: string[] = Array.isArray(matched.card_skin_ids)
              ? matched.card_skin_ids.map(String)
              : [];
            const resolvedSkins = skinIds
              .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
              .filter(Boolean);
            const skinUrls = resolvedSkins.map((s: any) => s.image_url).filter(Boolean);
            const nextSkins = Array.from(
              new Set([
                ...(Array.isArray(prof.unlocked_skins) ? prof.unlocked_skins.map(String) : []),
                ...skinIds,
                ...skinUrls
              ].filter(Boolean))
            );
            const prodAvatars: string[] = Array.isArray(matched.avatar_urls)
              ? matched.avatar_urls.filter(Boolean)
              : [];
            const nextAvatars = Array.from(
              new Set([
                ...(Array.isArray(prof.unlocked_avatars) ? prof.unlocked_avatars.map(String) : []),
                ...prodAvatars
              ])
            );

            const existingStarterEds: string[] = Array.isArray(prof.claimed_starter_editions)
              ? prof.claimed_starter_editions
                  .map((x: any) => String(x || '').trim().toLowerCase())
                  .filter(Boolean)
              : [];
            const editionKey = matched.is_starter_bundle
              ? String(matched.starter_edition_key || 'starter_v1').trim().toLowerCase()
              : '';
            const nextStarterEds = editionKey
              ? Array.from(new Set([...existingStarterEds, editionKey]))
              : existingStarterEds;

            const bonusVaulted = Number(matched.bonus_vaulted_hypes || 0);
            const patch: Record<string, any> = {
              unlocked_skins: nextSkins,
              unlocked_avatars: nextAvatars,
              vaulted_hypes: Number(prof.vaulted_hypes || 0) + bonusVaulted,
              ...(editionKey ? { claimed_starter_editions: nextStarterEds } : {})
            };

            if (matched.include_1yr_sub && !isPlusCosmeticReturn) {
              patch.is_premium = true;
              patch.billing_interval = 'year';
              patch.subscription_plan = matched.is_starter_bundle ? 'starter_bundle' : 'annual';
              if (!prof.subscription_started_at) {
                patch.subscription_started_at = new Date().toISOString();
              }
              const now = new Date();
              const baseDate =
                prof.premium_until && new Date(prof.premium_until) > now
                  ? new Date(prof.premium_until)
                  : now;
              patch.premium_until = new Date(
                baseDate.getTime() + 365 * 24 * 60 * 60 * 1000
              ).toISOString();
            }
            if (skinUrls[0] && !prof.card_skin) patch.card_skin = skinUrls[0];
            if (prodAvatars[0] && !prof.avatar_url) patch.avatar_url = prodAvatars[0];

            const { error: pErr } = await supabase
              .from('profiles')
              .update(patch)
              .eq('id', user.id);

            if (pErr) {
              const {
                claimed_starter_editions: _cse,
                billing_interval: _bi,
                subscription_plan: _sp,
                subscription_started_at: _ssa,
                ...fallbackPatch
              } = patch;
              await supabase.from('profiles').update(fallbackPatch).eq('id', user.id);
            }

            if (matched.booster_pack_id) {
              const promoTag = `bundle_pack_${matched.id}_${user.id}`;
              const { data: existingPackDrop } = await supabase
                .from('user_hype_box_inbox')
                .select('id')
                .eq('user_id', user.id)
                .filter('box_snapshot->>promo_tag', 'eq', promoTag)
                .limit(1)
                .maybeSingle();
              if (!existingPackDrop) {
                await supabase.from('user_hype_box_inbox').insert([
                  {
                    user_id: user.id,
                    title: `🎁 ${matched.title} Booster Pack`,
                    sender_message: `Included with your ${matched.title} bundle! Unseal to rip your Booster Pack.`,
                    box_skin: 'creator',
                    status: 'unopened',
                    box_snapshot: {
                      title: `🎁 ${matched.title} Booster Pack`,
                      box_skin: 'creator',
                      fixed_booster_pack_id: matched.booster_pack_id,
                      random_rolls_count: 0,
                      promo_tag: promoTag
                    }
                  }
                ]);
                window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
              }
            }

            const profTier = resolveViewerBillingTier(prof);
            const viewerPricing = resolveProductViewerPricing(
              matched,
              Boolean(prof.is_premium) || isPlusCosmeticReturn,
              profTier === 'free' && isPlusCosmeticReturn ? 'month' : profTier
            );
            const gross = Math.max(0, viewerPricing.effectivePrice);
            if (gross > 0) {
              const stripeFee = Number((gross * 0.029 + 0.3).toFixed(2));
              const maxPool = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
              const regPrice = Math.max(0.01, Number(matched.listed_price_dollars || gross));
              const ratio =
                viewerPricing.isPlusVipDiscountActive && gross < regPrice ? gross / regPrice : 1;
              const rawBounty =
                matched.commission_mode === 'percent'
                  ? (gross *
                      Number(matched.commission_percent || matched.commission_percentage || 0)) /
                    100
                  : Number(matched.commission_bounty_dollars || 0) * ratio;
              const creatorBounty = Math.min(maxPool, Number(rawBounty.toFixed(2)));
              const devAlloc = Number(((gross * DEV_CUT_PERCENT) / 100).toFixed(2));
              const netSatAm = Math.max(
                0,
                Number((gross - stripeFee - creatorBounty - devAlloc).toFixed(2))
              );

              await supabase.from('store_payout_ledger').insert([
                {
                  ...(stripeSessId ? { stripe_session_id: stripeSessId } : {}),
                  user_id: user.id,
                  user_email: prof.email || null,
                  product_id: String(matched.id),
                  product_title: isPlusCosmeticReturn
                    ? `${matched.title} (PLUS VIP Cosmetics Upgrade)`
                    : matched.title,
                  product_type: 'bundle',
                  commission_mode: matched.commission_mode || 'flat',
                  gross_amount_dollars: gross,
                  stripe_fee_dollars: stripeFee,
                  creator_bounty_dollars: creatorBounty,
                  creator_names: Array.isArray(matched.commission_creators)
                    ? matched.commission_creators
                    : [],
                  creator_splits: Array.isArray(matched.creator_splits)
                    ? matched.creator_splits
                    : [],
                  dev_allocation_dollars: devAlloc,
                  net_saturday_am_dollars: netSatAm,
                  status: 'completed'
                }
              ]);
            }
          }

          window.history.replaceState({}, '', '/?view=sub');
          setStatusBanner({
            tone: 'success',
            text: `🎉 Unlocked "${matched.title}"! Your exclusive Card Skins, Avatars & Vaulted Hypes are ready in your Profile!`
          });
          loadSubscriptionData();
          window.dispatchEvent(new Event('profileUpdated'));
        });
      }
    }
  }, [storeBundles, cardSkins, loadSubscriptionData]);

  // FTC-Compliant Easy 1-Click Cancellation Handler
  const handleConfirmCancelSubscription = async () => {
    setCancelingSub(true);
    try {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Please sign in to manage your subscription.');

      const { data, error } = await supabase.functions.invoke('cancel-subscription', {
        body: {
          userId: user.id,
          userEmail: user.email || userProfile?.email
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setShowCancelModal(false);
      const endStr = data?.accessEndsAt
        ? new Date(data.accessEndsAt).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          })
        : userProfile?.premium_until
        ? new Date(userProfile.premium_until).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          })
        : null;

      setStatusBanner({
        tone: 'success',
        text: isTrialing
          ? '✓ Your 3-Day Free Trial has been canceled. You will not be billed.'
          : data?.hadRecurringStripeSub === false
          ? `✓ No recurring billing is attached to your account — you will not be auto-charged${
              endStr ? `, and your PLUS access remains active through ${endStr}` : ''
            }.`
          : `✓ Auto-renewal canceled! You will not be billed again, and all of your Saturday AM+ PLUS benefits remain active${
              endStr ? ` through ${endStr}` : ' until the end of your current billing period'
            }.`
      });

      await loadSubscriptionData();
      window.dispatchEvent(new Event('profileUpdated'));
    } catch (err: any) {
      setStatusBanner({
        tone: 'error',
        text: 'Could not cancel subscription: ' + (err.message || 'Please try again.')
      });
    } finally {
      setCancelingSub(false);
    }
  };
  // Dynamic Year-1 Promo Status Calculation (for Non-PLUS Visitors)
  const promoWindowActive = useMemo(() => {
    if (!promoCfg.promo_enabled) return false;
    if (!promoCfg.promo_expires_at) return true;
    const endMs = new Date(promoCfg.promo_expires_at).getTime();
    return isNaN(endMs) || liveNowMs <= endMs;
  }, [promoCfg, liveNowMs]);

  const isPromoUnlockedByUser = useMemo(() => {
    if (!promoWindowActive) return false;
    if (promoCfg.auto_apply_at_checkout) return true;
    return (
      Boolean(promoCfg.promo_code) &&
      appliedPromoCode.trim().toUpperCase() === promoCfg.promo_code.trim().toUpperCase()
    );
  }, [promoWindowActive, promoCfg, appliedPromoCode]);

  const starterPromoActive =
    isPromoUnlockedByUser &&
    (promoCfg.promo_target === 'starter_bundle' || promoCfg.promo_target === 'both');
  const annualPromoActive =
    isPromoUnlockedByUser &&
    (promoCfg.promo_target === 'annual' || promoCfg.promo_target === 'both');

  const starterDisplayPrice = starterPromoActive
    ? promoCfg.promo_price_dollars
    : promoCfg.starter_regular_price_dollars;
  const annualDisplayPrice = annualPromoActive
    ? promoCfg.promo_price_dollars
    : promoCfg.annual_base_price_dollars;

  const starterCountdownStr = useMemo(() => {
    if (!promoWindowActive || !promoCfg.promo_expires_at) return null;
    return formatOfferCountdown(promoCfg.promo_expires_at, liveNowMs);
  }, [promoWindowActive, promoCfg.promo_expires_at, liveNowMs]);

  const eligibleFor3DayReferralTrial = useMemo(() => {
    if (!activeReferralCode) return false;
    if (userProfile?.has_used_referral_trial) return false;
    if (userProfile?.referral_commission_paid_at) return false;
    if (isPremium) return false;
    return true;
  }, [activeReferralCode, userProfile, isPremium]);

  const isBundleOwnedByUser = useCallback(
    (bundle: any): boolean => {
      if (!bundle || !userProfile) return false;
      if (purchasedProductIds.includes(String(bundle.id))) return true;

      if (bundle.is_starter_bundle) {
        const edKey = String(bundle.starter_edition_key || 'starter_v1').trim().toLowerCase();
        if (claimedStarterEditions.includes(edKey)) return true;
      }

      const skinIds: string[] = Array.isArray(bundle.card_skin_ids)
        ? bundle.card_skin_ids.filter(Boolean).map(String)
        : [];
      const prodSkins = skinIds
        .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
        .filter(Boolean);
      const avatars: string[] = Array.isArray(bundle.avatar_urls)
        ? bundle.avatar_urls.filter(Boolean).map(String)
        : [];

      const hasAllSkins =
        skinIds.length > 0 &&
        skinIds.every((id, idx) => {
          const skinObj = prodSkins[idx];
          return (
            unlockedSkins.includes(String(id)) ||
            (skinObj?.image_url && unlockedSkins.includes(String(skinObj.image_url)))
          );
        });
      const hasAllAvatars =
        avatars.length > 0 && avatars.every(url => unlockedAvatars.includes(String(url)));

      if (skinIds.length > 0 && avatars.length > 0) return hasAllSkins && hasAllAvatars;
      if (skinIds.length > 0) return hasAllSkins;
      if (avatars.length > 0) return hasAllAvatars;
      return false;
    },
    [
      userProfile,
      purchasedProductIds,
      claimedStarterEditions,
      cardSkins,
      unlockedSkins,
      unlockedAvatars
    ]
  );

  const hasOfficialStarterOwned = useMemo(
    () =>
      claimedStarterEditions.includes('starter_v1') ||
      storeBundles.some(b => Boolean(b.is_starter_bundle) && isBundleOwnedByUser(b)),
    [claimedStarterEditions, storeBundles, isBundleOwnedByUser]
  );

  const visibleSeriesBundles = useMemo(() => {
    const live = storeBundles
      .filter(b => isItemWithinSchedule(b, liveNowMs))
      .map(b => resolveEffectiveStoreProduct(b, liveNowMs));

    return [...live].sort((a, b) => {
      const aOwned = isBundleOwnedByUser(a) ? 1 : 0;
      const bOwned = isBundleOwnedByUser(b) ? 1 : 0;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const aStarter = Boolean(a.is_starter_bundle) ? 1 : 0;
      const bStarter = Boolean(b.is_starter_bundle) ? 1 : 0;
      return bStarter - aStarter;
    });
  }, [storeBundles, liveNowMs, isBundleOwnedByUser]);

  const handleStartSubscriptionCheckout = async (
    targetPlan: 'monthly' | 'annual' | 'starter_bundle'
  ) => {
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    setBusyPlanId(targetPlan);
    try {
      const returnUrl = `${window.location.origin}/?view=sub`;
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          type: 'subscription',
          plan: targetPlan,
          billingCycle: targetPlan === 'monthly' ? 'monthly' : 'annual',
          skipTrial: skipReferralTrial,
          appliedPromoCode: appliedPromoCode || promoCfg.promo_code || '',
          starterHypeBoxId:
            targetPlan === 'starter_bundle' ? promoCfg.starter_hype_box_id : '',
          referralCode: activeReferralCode || '',
          referralPartnerName: referralPartnerName || '',
          referralRole: referralRole || 'creator',
          userId: user.id,
          userEmail: user.email || userProfile?.email,
          returnUrl
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL returned from Stripe.');
      }
    } catch (err: any) {
      setStatusBanner({
        tone: 'error',
        text: 'Unable to start checkout: ' + (err.message || 'Please try again.')
      });
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleBuySeriesBundle = async (rawBundle: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const bundle = resolveEffectiveStoreProduct(rawBundle, Date.now());
    if (isBundleOwnedByUser(bundle)) {
      setInspectedBundle(null);
      if (onNavigate) onNavigate({ action: 'profile' });
      return;
    }

    const viewerPricing = resolveProductViewerPricing(bundle, isPremium, viewerBillingTier);
    const checkoutPrice = viewerPricing.effectivePrice;

    setBusyPlanId(`bundle_${bundle.id}`);
    try {
      const returnUrl = `${window.location.origin}/?view=sub&store_product_success=${encodeURIComponent(
        bundle.id
      )}`;
      const commCreators: string[] = Array.isArray(bundle.commission_creators)
        ? bundle.commission_creators.filter(Boolean)
        : [];
      const savedSplits: any[] = Array.isArray(bundle.creator_splits)
        ? bundle.creator_splits
        : [];

      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          type: 'themed_bundle',
          productType: 'bundle',
          plan:
            bundle.include_1yr_sub && !viewerPricing.isPlusCosmeticUpgradeOnly
              ? 'annual'
              : undefined,
          billingCycle:
            bundle.include_1yr_sub && !viewerPricing.isPlusCosmeticUpgradeOnly
              ? 'annual'
              : undefined,
          bundleId: bundle.id,
          bundleTitle: bundle.title,
          amountDollars: checkoutPrice,
          amountCents: Math.round(checkoutPrice * 100),
          creatorNames: commCreators,
          creatorSplits: savedSplits,
          commissionMode: bundle.commission_mode || 'flat',
          commissionPercent: Number(bundle.commission_percent || 0),
          splitEvenly: bundle.split_evenly !== false,
          creatorBountyDollars: Number(bundle.commission_bounty_dollars ?? 0),
          userId: user.id,
          userEmail: user.email || userProfile?.email,
          returnUrl
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL returned from Stripe.');
      }
    } catch (err: any) {
      setStatusBanner({
        tone: 'error',
        text: 'Unable to open bundle checkout: ' + (err.message || 'Please try again.')
      });
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleRedeemOrApplyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeEntry.trim().toUpperCase().replace(/\s+/g, '-');
    if (!clean) return;

    if (
      !isPremium &&
      promoWindowActive &&
      promoCfg.promo_code &&
      clean === promoCfg.promo_code.trim().toUpperCase()
    ) {
      setAppliedPromoCode(clean);
      setStatusBanner({
        tone: 'success',
        text: `⚡ Promo "${clean}" applied! Year-1 discounted to $${promoCfg.promo_price_dollars.toFixed(
          2
        )}.`
      });
      return;
    }

    if (!isPremium && clean.startsWith('VIP-')) {
      setActiveReferralCode(clean);
      try {
        localStorage.setItem('am_referral_code', clean);
      } catch {}
      setStatusBanner({
        tone: 'success',
        text: `👑 Creator Referral Code "${clean}" applied! Select Annual or Official AM+ Starter Bundle above.`
      });
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      sessionStorage.setItem('am_pending_promo_code', clean);
      if (onLoginClick) onLoginClick();
      return;
    }

    setRedeemingCode(true);
    try {
      const res = await redeemUniversalCode(clean, user.id);
      if (!res.success) throw new Error(res.message);
      setCodeEntry('');
      setStatusBanner({ tone: 'success', text: `🎉 ${res.message}` });
      await loadSubscriptionData();
    } catch (err: any) {
      setStatusBanner({
        tone: 'error',
        text: err.message || `Could not redeem code "${clean}".`
      });
    } finally {
      setRedeemingCode(false);
    }
  };

  const getSignatureUrlForCreator = (creatorName?: string) => {
    if (!creatorName) return '';
    for (const [k, url] of Object.entries(masterSignatures)) {
      if (url && doCreatorNamesMatch(creatorName, k)) return url;
    }
    return '';
  };

  const getSupportedCreatorsForBundle = useCallback(
    (prod: any): { name: string; avatarUrl: string }[] => {
      if (!prod) return [];
      let rawNames: string[] = [];
      if (Array.isArray(prod.creator_splits) && prod.creator_splits.length > 0) {
        rawNames = prod.creator_splits
          .filter(
            (s: any) =>
              Number(s?.dollars ?? s?.amount_dollars ?? 0) > 0 || Number(s?.percent ?? 0) > 0
          )
          .map((s: any) => String(s?.creator_name || s?.name || '').trim())
          .filter(Boolean);
      } else if (Array.isArray(prod.commission_creators)) {
        rawNames = prod.commission_creators.map((c: any) => String(c || '').trim()).filter(Boolean);
      }

      const uniqueNames: string[] = [];
      rawNames.forEach(cName => {
        if (!uniqueNames.some(ex => doCreatorNamesMatch(ex, cName))) uniqueNames.push(cName);
      });

      return uniqueNames.map(cName => {
        const matchedCr = creatorProfiles.find(
          (cr: any) =>
            cr?.avatar_url && cr.avatar_url !== 'null' && doCreatorNamesMatch(cName, cr.name)
        );
        let avatarUrl = matchedCr?.avatar_url || '';
        if (!avatarUrl) {
          for (const s of seriesList) {
            if (
              s?.creator_avatar &&
              s.creator_avatar !== 'null' &&
              doCreatorNamesMatch(cName, s.creator_name)
            ) {
              avatarUrl = s.creator_avatar;
              break;
            }
          }
        }
        return { name: cName, avatarUrl };
      });
    },
    [creatorProfiles, seriesList]
  );

  const renderStampedSkinCard = (skin: any) => (
    <HypeCardSkinVisual
      key={skin.id}
      skin={skin}
      interactiveTilt={true}
    />
  );

  const formattedBillingDate = useMemo(() => {
    if (!userProfile?.premium_until) return null;
    const d = new Date(userProfile.premium_until);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }, [userProfile?.premium_until]);

  const showRenewalWeekBanner = useMemo(() => {
    if (!isPremium || isAutoRenewCanceled || !userProfile?.premium_until) return false;
    const daysLeft = (new Date(userProfile.premium_until).getTime() - liveNowMs) / 86400000;
    return daysLeft > 0 && daysLeft <= 14;
  }, [isPremium, isAutoRenewCanceled, userProfile?.premium_until, liveNowMs]);

  return (
    <div className="min-h-screen bg-black text-white pb-36 sm:pb-44 relative overflow-x-hidden">
      {(!isPremium || forceSubTutorial) && (
        <FeatureTutorialModal
          tutorialId={TUTORIAL_IDS.ANNUAL_STARTER_BUNDLE}
          slides={DEFAULT_ANNUAL_BUNDLE_SLIDES}
          forceOpen={forceSubTutorial}
          onClose={() => setForceSubTutorial(false)}
        />
      )}

      {/* AMBIENT BACKDROP */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-25">
        <img
          src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20wide.png"
          alt=""
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black via-black/80 to-black" />
      </div>

      {/* TOP STICKY BAR */}
      <div className="sticky top-0 z-40 bg-black/90 backdrop-blur-xl border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-[10px] font-black uppercase tracking-widest">Back</span>
        </button>

        <div className="flex items-center gap-2.5">
          {isPremium ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400/60 text-purple-200 text-[9.5px] font-black uppercase tracking-widest">
              <Crown className="w-3.5 h-3.5 text-yellow-300" />
              {isTrialing
                ? 'PLUS 3-Day Free Trial Active'
                : isAutoRenewCanceled
                ? 'PLUS Active (Auto-Renew Off)'
                : viewerBillingTier === 'year'
                ? 'Active Annual VIP Member'
                : 'Active Monthly PLUS Member'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] text-[9.5px] font-black uppercase tracking-widest">
              <Sparkles className="w-3 h-3" /> Upgrade to Saturday AM+
            </span>
          )}
          <TutorialHelpButton onClick={() => setForceSubTutorial(true)} />
        </div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-10">
        {/* SUBSCRIBE-ONLY PROMO BANNER CAROUSEL (AM+ STARTER KIT) */}
        <PageScopedHeroBanner pageScope="sub" onNavigate={onNavigate} />
        {/* STATUS / REDEMPTION BANNER */}
        {statusBanner && (
          <div
            className={`rounded-2xl p-4 border-2 flex items-center justify-between gap-3 ${
              statusBanner.tone === 'success'
                ? 'bg-emerald-950/90 border-emerald-500 text-emerald-100'
                : statusBanner.tone === 'error'
                ? 'bg-red-950/90 border-red-500 text-red-100'
                : 'bg-purple-950/90 border-purple-400 text-purple-100'
            }`}
          >
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider">
              {statusBanner.text}
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="p-1 text-zinc-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {isPremium ? (
          /* ===================================================================
             ACTIVE PLUS SUBSCRIBER DASHBOARD (NO PRICING TIERS + 1-CLICK CANCEL)
          =================================================================== */
          <div className="space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-yellow-300 via-amber-300 to-[#fe9a00] text-black text-[10px] font-black uppercase tracking-widest shadow-lg">
                <Crown className="w-3.5 h-3.5 fill-black" /> You&apos;re Already a Saturday AM+ Subscriber
              </span>
              <h1 className="text-3xl sm:text-5xl font-black italic uppercase tracking-tighter leading-none">
                Your <span className="text-[#fe9a00]">Saturday AM+</span> Membership
              </h1>
              <p className="text-xs sm:text-sm font-bold text-zinc-300 leading-relaxed">
                Thank you for supporting diverse indie manga creators worldwide! All of your VIP reading perks, weekly Super Hypes, and Digital Store discounts are active right now.
              </p>
            </div>

            {showRenewalWeekBanner && (
              <div className="bg-gradient-to-r from-amber-950/90 via-zinc-950 to-amber-950/90 border-2 border-yellow-300/80 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_0_25px_rgba(250,204,21,0.18)]">
                <div className="flex items-center gap-2.5 text-xs font-black uppercase tracking-wider text-yellow-200">
                  <Sparkles className="w-4 h-4 text-yellow-300 shrink-0" />
                  <span>
                    Renewal Window Approaching — Thank you for staying in the AM+ Vault! Check your Profile inbox for any active surprise drops.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate({ action: 'profile' })}
                  className="px-4 py-1.5 rounded-xl bg-yellow-300 text-black text-[10px] font-black uppercase tracking-widest cursor-pointer"
                >
                  Open Inbox
                </button>
              </div>
            )}

            {/* MAIN MEMBERSHIP CARD: STATUS + PERKS + LEGAL 1-CLICK CANCELLATION */}
            <div className="bg-gradient-to-b from-zinc-950 via-zinc-900/95 to-black border-2 border-[#fe9a00] rounded-3xl p-6 sm:p-8 space-y-7 shadow-[0_0_45px_rgba(254,154,0,0.18)]">
              {/* Top Status Row */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {isTrialing
                        ? '3-Day Free Trial Active'
                        : isAutoRenewCanceled
                        ? 'Active Through End of Period (Auto-Renew Off)'
                        : viewerBillingTier === 'year'
                        ? 'Annual VIP Active'
                        : 'Monthly PLUS Active'}
                    </span>

                    {formattedBillingDate && (
                      <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-[#fe9a00]" />
                        {isAutoRenewCanceled
                          ? `PLUS Access Valid Until ${formattedBillingDate}`
                          : `Current Period Through ${formattedBillingDate}`}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black italic uppercase text-white">
                    {userProfile?.username || 'VIP Reader'} • Saturday AM+{' '}
                    {viewerBillingTier === 'year' ? 'Annual VIP' : 'Monthly PLUS'}
                  </h2>
                  <p className="text-xs font-bold text-zinc-400">
                    Active Weekly Super Hypes:{' '}
                    <strong className="text-[#fe9a00]">
                      {Number(userProfile?.hypes_remaining ?? userProfile?.super_hypes_left ?? 3)}
                    </strong>{' '}
                    • Uncapped Vaulted Hypes:{' '}
                    <strong className="text-yellow-300">
                      {Number(userProfile?.vaulted_hypes ?? 0)}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate({ action: 'browse' })}
                    className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-black uppercase tracking-widest text-[11px] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-[#fe9a00]" /> Read Manga Vault
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate({ action: 'shop' })}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-yellow-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-[11px] flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(254,154,0,0.35)]"
                  >
                    <ShoppingBag className="w-4 h-4" /> Open VIP Store ($1.99 Packs)
                  </button>
                </div>
              </div>

              {/* Monthly -> Annual VIP Upgrade Card */}
              {viewerBillingTier === 'month' && !isTrialing && (
                <div className="bg-gradient-to-r from-purple-950/65 via-zinc-950 to-amber-950/55 border-2 border-yellow-300/70 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-widest text-yellow-300">
                      <Crown className="w-3.5 h-3.5" /> Annual VIP Upgrade Perk
                    </span>
                    <h3 className="text-base sm:text-lg font-black italic uppercase text-white">
                      Unlock Up to 60% Off Select Store Items &amp; Lock In ${promoCfg.annual_base_price_dollars.toFixed(2)}/yr
                    </h3>
                    <p className="text-[11px] font-bold text-zinc-300">
                      Upgrade from Monthly PLUS to Annual VIP and your existing monthly recurring billing is switched over automatically.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyPlanId === 'annual'}
                      onClick={() => handleStartSubscriptionCheckout('annual')}
                      className="px-4 py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10.5px] cursor-pointer"
                    >
                      {busyPlanId === 'annual' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        `Upgrade to Annual ($${promoCfg.annual_base_price_dollars.toFixed(2)}/yr)`
                      )}
                    </button>
                    {!hasOfficialStarterOwned && (
                      <button
                        type="button"
                        disabled={busyPlanId === 'starter_bundle'}
                        onClick={() => handleStartSubscriptionCheckout('starter_bundle')}
                        className="px-4 py-3 rounded-xl bg-gradient-to-r from-yellow-200 via-yellow-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-[10.5px] cursor-pointer"
                      >
                        {busyPlanId === 'starter_bundle' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          `Annual + Starter Bundle ($${starterDisplayPrice.toFixed(2)})`
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Active Perks Grid */}
              <div className="space-y-3">
                <span className="text-[10.5px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  Your Active Saturday AM+ Perks
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {[
                    {
                      icon: BookOpen,
                      title: '100% Ad-Free Manga Vault',
                      desc: 'Unlimited access to every chapter across Saturday AM, Saturday PM & Completed Runs.'
                    },
                    {
                      icon: Zap,
                      title: '12-Hour Early Chapter Drops',
                      desc: 'Read brand-new Mon / Wed / Sat releases 12 hours before free readers.'
                    },
                    {
                      icon: Flame,
                      title: '3x Weekly Super Hypes',
                      desc: 'Refills every week (up to 10 rollover cap) to boost your favorite series & creators.'
                    },
                    {
                      icon: Package,
                      title: '$1.99 VIP Booster Packs',
                      desc: 'Save $1.00 on every 3D Manga Foil Booster Pack in the AM Digital Store (reg. $2.99).'
                    },
                    {
                      icon: Gift,
                      title:
                        viewerBillingTier === 'year'
                          ? 'Up to 60% Off Select Store Items'
                          : 'Up to 35% Off Select Store Items',
                      desc:
                        viewerBillingTier === 'year'
                          ? 'Maximum Annual VIP member pricing on select Collector Bundles & Starter sets.'
                          : 'Member pricing on select Collector Bundles — upgrade to Annual VIP for up to 60% off.'
                    },
                    {
                      icon: Crown,
                      title: 'PLUS Frames, Haven BG & Autographs',
                      desc: 'Equip exclusive animated avatar frames, custom Hype Haven backdrops & unlimited gold creator autographs.'
                    }
                  ].map((perk, idx) => {
                    const IconComp = perk.icon;
                    return (
                      <div
                        key={idx}
                        className="bg-black/85 border border-zinc-800 rounded-2xl p-4 flex items-start gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#fe9a00]/15 border border-[#fe9a00]/40 flex items-center justify-center shrink-0 mt-0.5">
                          <IconComp className="w-4 h-4 text-[#fe9a00]" />
                        </div>
                        <div className="space-y-0.5">
                          <h3 className="text-xs font-black uppercase tracking-wider text-white">
                            {perk.title}
                          </h3>
                          <p className="text-[11px] font-bold text-zinc-400 leading-relaxed">
                            {perk.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Legal Compliance: Clear, Frictionless 1-Click Cancellation Section */}
              <div className="pt-5 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-black/60 border border-zinc-800/90 rounded-2xl p-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Billing &amp; Cancellation Management
                  </span>
                  <p className="text-[11px] font-bold text-zinc-400 leading-relaxed max-w-2xl">
                    {isAutoRenewCanceled
                      ? `Auto-renewal is already turned OFF on your account. You will not be charged again${
                          formattedBillingDate
                            ? `, and you keep full PLUS benefits until ${formattedBillingDate}`
                            : ''
                        }. All unlocked Card Skins, Trading Cards, Avatars, and Vaulted Hypes remain yours permanently.`
                      : 'Need to take a break? Cancel auto-renewal anytime online in one step — no phone calls or support tickets required. You keep full PLUS access through the end of your current paid period, and all collected items stay yours.'}
                  </p>
                </div>

                {isAutoRenewCanceled ? (
                  <span className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-400 text-[10.5px] font-black uppercase tracking-widest shrink-0 text-center">
                    ✓ Auto-Renewal Canceled
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(true)}
                    className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-red-950 text-zinc-200 hover:text-red-200 border border-zinc-700 hover:border-red-500/60 font-black uppercase tracking-widest text-[10.5px] shrink-0 cursor-pointer transition-colors"
                  >
                    Cancel Subscription
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ===================================================================
             NON-SUBSCRIBER / FREE READER VIEW (PATH 1: 3 PRICING TIERS)
          =================================================================== */
          <>
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <h1 className="text-3xl sm:text-5xl font-black italic uppercase tracking-tighter leading-none">
                Unlock <span className="text-[#fe9a00]">Saturday AM+</span> PLUS
              </h1>
              <p className="text-xs sm:text-sm font-bold text-zinc-300 leading-relaxed">
                Read the entire diverse manga vault ad-free, get 12-hour early chapter drops, 3 weekly Super Hypes, and{' '}
                <span className="text-purple-300 font-black">
                  up to 60% off select Store items &amp; $1.99 VIP Booster Packs
                </span>
                !
              </p>

              {starterCountdownStr && (starterPromoActive || annualPromoActive) && (
                <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-950 via-black to-amber-950 border border-yellow-400/80 shadow-[0_0_25px_rgba(250,204,21,0.22)] mt-2">
                  <Clock className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                  <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-yellow-200">
                    {promoCfg.promo_badge}: ${promoCfg.promo_price_dollars.toFixed(2)} Year-1 Ends In{' '}
                    <strong className="text-white tabular-nums">{starterCountdownStr}</strong>
                  </span>
                </div>
              )}

              {activeReferralCode && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/85 border border-emerald-400/50 text-emerald-200 text-[10px] font-black uppercase tracking-widest">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Partner Referral Active: {referralPartnerName || activeReferralCode}
                  {eligibleFor3DayReferralTrial && !skipReferralTrial && ' • Includes 3-Day Free Trial'}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {/* CARD 1: MONTHLY PLUS ($1.99/mo) */}
              <div className="bg-zinc-950/95 border border-zinc-800 hover:border-zinc-600 rounded-3xl p-6 flex flex-col justify-between transition-all shadow-xl">
                <div className="space-y-5">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 text-[9px] font-black uppercase tracking-widest mb-2">
                      Flexible Monthly
                    </span>
                    <h2 className="text-xl font-black italic uppercase tracking-wider text-white">
                      Monthly PLUS
                    </h2>
                    <div className="flex items-baseline gap-1 mt-2">
                      <span className="text-4xl font-black italic text-white">
                        ${promoCfg.monthly_base_price_dollars.toFixed(2)}
                      </span>
                      <span className="text-xs font-bold uppercase text-zinc-400">/ month</span>
                    </div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mt-1">
                      Cancel anytime in 1 click
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-xs font-bold text-zinc-300 border-t border-zinc-800/80 pt-4">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>Unlimited Ad-Free Manga Vault Access</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>12-Hour Early Access to New Chapters</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>3x Weekly Super Hypes (10 Rollover Cap)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-purple-300">Up to 35% off</strong> select Store items &amp; $1.99 Booster Packs
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>Unlock PLUS Avatar &amp; Animated Border Frames</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={busyPlanId === 'monthly'}
                  onClick={() => handleStartSubscriptionCheckout('monthly')}
                  className="mt-6 w-full py-3.5 rounded-xl bg-zinc-900 hover:bg-white text-white hover:text-black border border-zinc-700 font-black uppercase tracking-widest text-xs transition-all cursor-pointer disabled:opacity-45"
                >
                  {busyPlanId === 'monthly' ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : (
                    `Start Monthly ($${promoCfg.monthly_base_price_dollars.toFixed(2)}/mo)`
                  )}
                </button>
              </div>

              {/* CARD 2: STANDARD ANNUAL PLUS ($19.99/yr) */}
              <div className="bg-zinc-950/95 border-2 border-[#fe9a00]/75 hover:border-[#fe9a00] rounded-3xl p-6 flex flex-col justify-between transition-all shadow-[0_0_28px_rgba(254,154,0,0.14)]">
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#fe9a00]/20 border border-[#fe9a00]/50 text-[#fe9a00] text-[9px] font-black uppercase tracking-widest">
                        Save 16% vs Monthly
                      </span>
                      {annualPromoActive && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-black text-[8.5px] font-black uppercase">
                          {promoCfg.promo_badge}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-black italic uppercase tracking-wider text-white">
                      Annual PLUS Pass
                    </h2>

                    <div className="flex items-baseline gap-2 mt-2">
                      {annualPromoActive && (
                        <span className="text-lg font-black italic text-zinc-500 line-through">
                          ${promoCfg.annual_base_price_dollars.toFixed(2)}
                        </span>
                      )}
                      <span className="text-4xl font-black italic text-white">
                        ${annualDisplayPrice.toFixed(2)}
                      </span>
                      <span className="text-xs font-bold uppercase text-zinc-400">
                        {annualPromoActive ? 'Year 1' : '/ year'}
                      </span>
                    </div>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-1">
                      {annualPromoActive
                        ? `Renews at $${promoCfg.annual_base_price_dollars.toFixed(2)}/yr ($1.67/mo equivalent)`
                        : 'Just $1.67/month • Billed annually'}
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-xs font-bold text-zinc-300 border-t border-zinc-800/80 pt-4">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>Full Year of Ad-Free Saturday AM+ Vault Access</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>12-Hour Early Chapter Releases &amp; Uncapped Ranks</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5" />
                      <span>3x Weekly Super Hypes (156+ Hypes/Year)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-purple-300">Up to 60% off</strong> select Store items &amp; $1.99 Booster Packs
                      </span>
                    </li>
                    {eligibleFor3DayReferralTrial && (
                      <li className="flex items-start gap-2 text-emerald-300">
                        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>Includes 3-Day Free Referral Trial ($0 today)</span>
                      </li>
                    )}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={busyPlanId === 'annual'}
                  onClick={() => handleStartSubscriptionCheckout('annual')}
                  className="mt-6 w-full py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs transition-all cursor-pointer shadow-[0_0_20px_rgba(254,154,0,0.3)] disabled:opacity-45"
                >
                  {busyPlanId === 'annual' ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : eligibleFor3DayReferralTrial && !skipReferralTrial ? (
                    `Start 3-Day Free Trial (Then $${annualDisplayPrice.toFixed(2)}/yr)`
                  ) : (
                    `Get Annual PLUS ($${annualDisplayPrice.toFixed(2)})`
                  )}
                </button>
              </div>

              {/* CARD 3: ANNUAL PLUS + OFFICIAL AM+ STARTER BUNDLE ($24.99 YR 1 -> $19.99/YR) */}
              <div
                id="sub-starter-bundle-anchor"
                className="relative bg-gradient-to-b from-amber-950/45 via-zinc-950 to-black border-2 border-yellow-300 rounded-3xl p-6 flex flex-col justify-between shadow-[0_0_40px_rgba(250,204,21,0.25)]"
              >
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-yellow-200 via-yellow-400 to-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest shadow-lg whitespace-nowrap">
                  {starterPromoActive
                    ? `⚡ ${promoCfg.promo_badge} • BEST VALUE`
                    : '👑 MOST POPULAR • +$5 STARTER LOOT'}
                </div>

                <div className="space-y-5 pt-1">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-yellow-300/15 border border-yellow-300/50 text-yellow-200 text-[9px] font-black uppercase tracking-widest">
                        <Gift className="w-3 h-3 text-yellow-300" /> 1-Yr Pass + Golden Hype Box
                      </span>
                      {starterPromoActive && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-black text-[8.5px] font-black uppercase">
                          SAVE{' '}
                          {Math.round(
                            ((promoCfg.starter_regular_price_dollars - starterDisplayPrice) /
                              promoCfg.starter_regular_price_dollars) *
                              100
                          )}
                          %
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-black italic uppercase tracking-wider text-yellow-200">
                      {promoCfg.starter_title}
                    </h2>

                    <div className="flex items-baseline gap-2 mt-2">
                      {starterPromoActive && (
                        <span className="text-lg font-black italic text-zinc-500 line-through">
                          ${promoCfg.starter_regular_price_dollars.toFixed(2)}
                        </span>
                      )}
                      <span className="text-4xl font-black italic text-yellow-300">
                        ${starterDisplayPrice.toFixed(2)}
                      </span>
                      <span className="text-xs font-bold uppercase text-zinc-300">Year 1</span>
                    </div>
                    <p className="text-[10px] font-bold text-amber-200/80 uppercase tracking-wider mt-1">
                      Renews at ${promoCfg.annual_base_price_dollars.toFixed(2)}/yr • Starter Loot is yours forever
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-xs font-bold text-zinc-200 border-t border-yellow-400/25 pt-4">
                    <li className="flex items-start gap-2">
                      <Crown className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-white">Everything in Annual PLUS</strong> + up to 60% off select Store items
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-yellow-200">2x Exclusive AM Hype Card Skins</strong> for your 3D Rolodex
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Package className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-yellow-200">1x 4-Card 3D Foil Booster Pack</strong> to rip in Hype Haven
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Gift className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-yellow-200">5x Exclusive Character Avatars</strong>
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Flame className="w-4 h-4 text-yellow-300 fill-yellow-300 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-yellow-200">+10 Uncapped Vaulted Hypes</strong> (Never Expire)
                      </span>
                    </li>
                  </ul>

                  {eligibleFor3DayReferralTrial && (
                    <label className="flex items-start gap-2.5 bg-black/80 border border-yellow-400/40 rounded-xl p-2.5 cursor-pointer text-[10px] font-bold text-zinc-300">
                      <input
                        type="checkbox"
                        checked={skipReferralTrial}
                        onChange={e => setSkipReferralTrial(e.target.checked)}
                        className="accent-yellow-300 w-3.5 h-3.5 mt-0.5 shrink-0 cursor-pointer"
                      />
                      <span>
                        <strong className="text-yellow-200">
                          Skip 3-day trial &amp; unseal Starter Hype Box today
                        </strong>{' '}
                        (Trial users receive the Starter Hype Box automatically once Year-1 payment clears)
                      </span>
                    </label>
                  )}
                </div>

                <button
                  type="button"
                  disabled={busyPlanId === 'starter_bundle'}
                  onClick={() => handleStartSubscriptionCheckout('starter_bundle')}
                  className="mt-6 w-full py-4 rounded-xl bg-gradient-to-r from-yellow-200 via-yellow-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs transition-all cursor-pointer shadow-[0_0_25px_rgba(250,204,21,0.45)] disabled:opacity-45"
                >
                  {busyPlanId === 'starter_bundle' ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : eligibleFor3DayReferralTrial && !skipReferralTrial ? (
                    `Start 3-Day Trial (Then $${starterDisplayPrice.toFixed(2)} Yr 1)`
                  ) : (
                    `Get Hype Starter ($${starterDisplayPrice.toFixed(2)} Yr 1)`
                  )}
                </button>
              </div>
            </div>
          </>
        )}

        {/* COLLAPSIBLE PROMO / GIFT ACCESS CODE DRAWER */}
        <div className="max-w-xl mx-auto bg-zinc-950/90 border border-zinc-800 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setIsCodeDrawerOpen(prev => !prev)}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-zinc-900/70 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-zinc-300">
              <Key className="w-4 h-4 text-[#fe9a00]" />
              {isPremium
                ? 'Have a Gift Bundle or Bonus Access Code?'
                : 'Have a Promo, Creator Referral, or 1-Year Gift Access Code?'}
            </span>
            {isCodeDrawerOpen ? (
              <ChevronUp className="w-4 h-4 text-zinc-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-zinc-400" />
            )}
          </button>

          {isCodeDrawerOpen && (
            <form
              onSubmit={handleRedeemOrApplyCode}
              className="px-5 pb-4 pt-1 border-t border-zinc-800/80 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={codeEntry}
                onChange={e => setCodeEntry(e.target.value.toUpperCase())}
                placeholder={
                  isPremium
                    ? 'Enter Gift Bundle or Access Code...'
                    : 'Enter VIP-CREATOR, Promo, or Gift Code...'
                }
                className="flex-1 bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-mono font-black text-[#fe9a00] focus:outline-none focus:border-[#fe9a00]"
              />
              <button
                type="submit"
                disabled={redeemingCode || !codeEntry.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[11px] cursor-pointer disabled:opacity-40 shrink-0"
              >
                {redeemingCode ? 'Applying...' : 'Apply / Redeem'}
              </button>
            </form>
          )}
        </div>

        {/* SERIES COLLECTOR & STARTER BUNDLES */}
        {visibleSeriesBundles.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-zinc-800/80">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Official Creator Series &amp; Starter Editions
                </span>
                <h2 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-white">
                  {isPremium ? 'Your PLUS VIP Series Collector Sets' : 'Series Collector Annual Bundles'}
                </h2>
                <p className="text-xs font-bold text-zinc-400">
                  {isPremium
                    ? viewerBillingTier === 'year'
                      ? 'Unlock any Series Collector Loadout below at your Annual VIP member price (up to 60% off) without paying for a duplicate pass!'
                      : 'Unlock any Series Collector Loadout below at your Monthly PLUS member price (up to 35% off) — or upgrade to Annual VIP for up to 60% off!'
                    : 'Includes a full 1-Year Saturday AM+ PLUS Pass, Exclusive Stamped Hype Cards, 5 Avatars & Direct Creator Revenue Support.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {visibleSeriesBundles.map(bundle => {
                const skinIds: string[] = Array.isArray(bundle.card_skin_ids)
                  ? bundle.card_skin_ids
                  : [];
                const bundleSkins = skinIds
                  .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
                  .filter(Boolean);
                const isOwned = isBundleOwnedByUser(bundle);
                const countdownStr = formatOfferCountdown(bundle.available_until, liveNowMs);
                const supportedCreators = getSupportedCreatorsForBundle(bundle);

                const {
                  effectivePrice,
                  strikethroughPrice,
                  configuredAnnualPlusPrice,
                  isPlusVipDiscountActive,
                  isPlusCosmeticUpgradeOnly,
                  discountPct,
                  annualSavingsOverMonthly
                } = resolveProductViewerPricing(bundle, isPremium, viewerBillingTier);

                const countdownNode = countdownStr ? (
                  <div className="mb-4 rounded-2xl px-4 py-2 bg-gradient-to-r from-amber-950/85 via-black to-amber-950/85 border border-[#fe9a00]/70 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#fe9a00] animate-pulse" />
                      ⚡ LAUNCH FLASH SALE ENDS IN:
                    </span>
                    <span className="text-xs sm:text-sm font-black italic text-[#fe9a00] tabular-nums">
                      {countdownStr}
                    </span>
                  </div>
                ) : null;

                const creatorNode =
                  supportedCreators.length > 0 ? (
                    <div className="mt-3 bg-gradient-to-r from-emerald-950/45 via-zinc-950 to-black border border-emerald-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex -space-x-1.5 shrink-0">
                          {supportedCreators.slice(0, 3).map((cr, idx) =>
                            cr.avatarUrl ? (
                              <img
                                key={idx}
                                src={cr.avatarUrl}
                                alt={cr.name}
                                className="w-5 h-5 rounded-full object-cover border border-[#fe9a00]"
                              />
                            ) : (
                              <div
                                key={idx}
                                className="w-5 h-5 rounded-full border border-[#fe9a00] bg-zinc-900 text-[#fe9a00] text-[8px] font-black flex items-center justify-center"
                              >
                                {cr.name.charAt(0)}
                              </div>
                            )
                          )}
                        </div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-300 truncate">
                          Directly supports{' '}
                          <strong className="text-[#fe9a00]">
                            {supportedCreators.map(c => c.name).join(' & ')}
                          </strong>
                        </span>
                      </div>
                      <Heart className="w-3 h-3 text-emerald-400 fill-emerald-400 shrink-0" />
                    </div>
                  ) : null;

                return (
                  <BundleVisualShowcase
                    key={bundle.id}
                    bundle={bundle}
                    bundleSkins={bundleSkins}
                    boosterPacksCatalog={boosterPacks}
                    isOwned={isOwned}
                    isPlusSubscriber={isPremium}
                    viewerBillingTier={viewerBillingTier}
                    effectivePrice={effectivePrice}
                    strikethroughPrice={strikethroughPrice}
                    configuredAnnualPlusPrice={configuredAnnualPlusPrice}
                    isPlusVipDiscountActive={isPlusVipDiscountActive}
                    isPlusCosmeticUpgradeOnly={isPlusCosmeticUpgradeOnly}
                    discountPct={discountPct}
                    annualSavingsOverMonthly={annualSavingsOverMonthly}
                    isBusy={busyPlanId === `bundle_${bundle.id}`}
                    countdownBannerNode={countdownNode}
                    creatorSupportNode={creatorNode}
                    getSignatureUrlForCreator={getSignatureUrlForCreator}
                    onInspect={() => setInspectedBundle(bundle)}
                    onPrimaryAction={e => handleBuySeriesBundle(bundle, e)}
                    onNavigateToSub={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* TRUST FOOTER */}
        <div className="text-center text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex flex-wrap items-center justify-center gap-2 pt-2">
          <ShieldCheck className="w-4 h-4 text-[#fe9a00]" />
          <span>
            256-Bit Stripe Encrypted Checkout • Online 1-Click Cancellation • Instant Digital Delivery
          </span>
        </div>
      </div>

      {/* 1-CLICK LEGAL CANCELLATION CONFIRMATION MODAL */}
      {showCancelModal && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => !cancelingSub && setShowCancelModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-zinc-700 rounded-3xl p-6 sm:p-7 max-w-md w-full space-y-5 text-white shadow-2xl relative"
          >
            <button
              type="button"
              disabled={cancelingSub}
              onClick={() => setShowCancelModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-8">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-amber-300">
                  Confirm Cancellation
                </span>
                <h3 className="text-lg font-black italic uppercase text-white leading-tight">
                  Cancel Saturday AM+ Auto-Renewal?
                </h3>
              </div>
            </div>

            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-2 text-xs font-bold text-zinc-300 leading-relaxed">
              {isTrialing ? (
                <p>
                  • Your 3-Day Free Trial will end immediately and <strong className="text-white">you will not be billed</strong>.
                </p>
              ) : (
                <p>
                  • Auto-renewal stops immediately — <strong className="text-white">you will not be billed again</strong>, and you keep full Saturday AM+ PLUS access{formattedBillingDate ? ` through ${formattedBillingDate}` : ' until the end of your current billing cycle'}.
                </p>
              )}
              <p>
                • All unlocked <strong className="text-[#fe9a00]">3D Trading Cards, Card Skins, Avatars, Autographs &amp; Vaulted Hypes</strong> stay permanently in your Hype Haven.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
              <button
                type="button"
                disabled={cancelingSub}
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs cursor-pointer transition-colors"
              >
                Keep My PLUS Perks
              </button>
              <button
                type="button"
                disabled={cancelingSub}
                onClick={handleConfirmCancelSubscription}
                className="flex-1 py-3.5 rounded-xl bg-red-950/70 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/50 font-black uppercase tracking-widest text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
              >
                {cancelingSub ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Canceling...
                  </>
                ) : (
                  'Confirm Cancel'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAP-TO-INSPECT SERIES BUNDLE MODAL */}
      {inspectedBundle && (
        <div
          className="fixed inset-0 z-[9000] bg-black/92 backdrop-blur-xl flex items-start justify-center p-4 pt-20 pb-36 overflow-y-auto animate-fade-in"
          onClick={() => setInspectedBundle(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-2xl w-full space-y-5 relative shadow-[0_0_60px_rgba(254,154,0,0.3)]"
          >
            <button
              type="button"
              onClick={() => setInspectedBundle(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {(() => {
              const b = resolveEffectiveStoreProduct(inspectedBundle, liveNowMs);
              const isOwned = isBundleOwnedByUser(b);
              const {
                effectivePrice,
                strikethroughPrice,
                isPlusCosmeticUpgradeOnly
              } = resolveProductViewerPricing(b, isPremium, viewerBillingTier);
              const avatars: string[] = Array.isArray(b.avatar_urls)
                ? b.avatar_urls.filter(Boolean)
                : [];
              const modalSkinIds: string[] = Array.isArray(b.card_skin_ids)
                ? b.card_skin_ids
                : [];
              const modalSkins = modalSkinIds
                .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
                .filter(Boolean);

              return (
                <>
                  <div className="pr-10">
                    <h3 className="text-2xl font-black italic uppercase text-white">{b.title}</h3>
                    {b.description && (
                      <p className="text-xs sm:text-sm font-bold text-zinc-300 mt-1.5 leading-relaxed">
                        {b.description}
                      </p>
                    )}
                    {isPlusCosmeticUpgradeOnly && !isOwned && (
                      <p className="text-[11px] font-bold text-purple-200 bg-purple-950/60 border border-purple-400/40 rounded-xl px-3 py-2 mt-3">
                        ✦ PLUS VIP Upgrade: Unlocks all included Card Skins, Avatars, Autographs &amp; Vaulted Hypes for{' '}
                        <strong className="text-white">${effectivePrice.toFixed(2)}</strong> without adding a duplicate subscription!
                      </p>
                    )}
                  </div>

                  {modalSkins.length > 0 && (
                    <div
                      className={`grid gap-3.5 ${
                        modalSkins.length === 1
                          ? 'grid-cols-1 max-w-md mx-auto'
                          : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {modalSkins.map((sk: any) => renderStampedSkinCard(sk))}
                    </div>
                  )}

                  {avatars.length > 0 && (
                    <div className="bg-black border border-zinc-800 rounded-2xl p-4">
                      <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 text-center mb-3">
                        Includes {avatars.length} Exclusive Character Avatars
                      </span>
                      <div className="flex flex-wrap items-center justify-center gap-3.5">
                        {avatars.map((u, i) => {
                          const matchedAv = (vaultAvatars || []).find((a: any) => a.image_url === u);
                          return (
                            <div key={i} className="flex flex-col items-center gap-1">
                              <img
                                src={u}
                                alt=""
                                className="w-16 h-16 rounded-full object-cover border-2 border-[#fe9a00]"
                              />
                              {matchedAv?.name && (
                                <span className="text-[8.5px] font-black uppercase text-zinc-300">
                                  {matchedAv.name}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-4 pt-2 border-t border-zinc-800">
                    {isOwned ? (
                      <span className="text-2xl font-black italic uppercase text-emerald-400">
                        ✓ OWNED
                      </span>
                    ) : (
                      <div className="flex items-baseline gap-2">
                        {strikethroughPrice !== null && (
                          <span className="text-base font-black italic text-zinc-500 line-through">
                            ${strikethroughPrice.toFixed(2)}
                          </span>
                        )}
                        <span className="text-3xl font-black italic text-[#fe9a00]">
                          ${effectivePrice.toFixed(2)}
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={busyPlanId === `bundle_${b.id}`}
                      onClick={e => handleBuySeriesBundle(b, e)}
                      className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-yellow-300 hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs cursor-pointer"
                    >
                      {isOwned
                        ? '✓ OWNED • View Profile'
                        : isPlusCosmeticUpgradeOnly
                        ? `VIP Unlock ($${effectivePrice.toFixed(2)})`
                        : `Unlock Now ($${effectivePrice.toFixed(2)})`}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export const redeemUniversalCode = async (
  rawCode: string,
  explicitUserId?: string | null
): Promise<{
  success: boolean;
  message: string;
  codeType?: 'promo_discount' | 'referral' | 'bundle_grant' | 'premium_code';
  code?: string;
}> => {
  const clean = String(rawCode || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-');

  if (!clean) {
    return { success: false, message: 'Please enter a valid code.' };
  }

  if (clean.startsWith('VIP-')) {
    try {
      localStorage.setItem('am_referral_code', clean);
      sessionStorage.setItem('am_referral_code', clean);
    } catch {}
    return {
      success: true,
      codeType: 'referral',
      code: clean,
      message: `Creator Referral Code "${clean}" applied!`
    };
  }

  const { data: appSet } = await supabase
    .from('app_settings')
    .select('subscription_promo_config')
    .eq('id', 1)
    .maybeSingle();

  const subPromo = appSet?.subscription_promo_config;
  const activeStripeCode = String(subPromo?.promo_code || '')
    .trim()
    .toUpperCase();

  if (subPromo?.promo_enabled && activeStripeCode && clean === activeStripeCode) {
    const expMs = subPromo.promo_expires_at ? new Date(subPromo.promo_expires_at).getTime() : null;
    if (!expMs || isNaN(expMs) || Date.now() <= expMs) {
      try {
        sessionStorage.setItem('am_pending_promo_code', clean);
      } catch {}
      return {
        success: true,
        codeType: 'promo_discount',
        code: clean,
        message: `Promo "${clean}" applied! Year-1 discounted to $${Number(
          subPromo.promo_price_dollars ?? 9.99
        ).toFixed(2)}.`
      };
    }
  }

  let uid = explicitUserId || null;
  if (!uid) {
    const {
      data: { user }
    } = await supabase.auth.getUser();
    uid = user?.id || null;
  }

  if (!uid) {
    try {
      sessionStorage.setItem('am_pending_promo_code', clean);
    } catch {}
    return {
      success: false,
      code: clean,
      message: 'Please log in or create a free account to redeem this code.'
    };
  }

  const { data: promoRow } = await supabase
    .from('promo_codes')
    .select('*')
    .ilike('code', clean)
    .maybeSingle();

  if (promoRow) {
    const used = Number(promoRow.times_used || 0);
    const max = Number(promoRow.max_uses || 1);
    const expired = promoRow.expires_at && Date.now() > new Date(promoRow.expires_at).getTime();

    if (used >= max) {
      return {
        success: false,
        code: clean,
        message: `Code "${clean}" has already reached its maximum claims.`
      };
    }
    if (expired) {
      return {
        success: false,
        code: clean,
        message: `Code "${clean}" has expired.`
      };
    }

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    const bCfg = promoRow.bundle_config || {};
    const nextSkins = Array.from(
      new Set([
        ...(Array.isArray(prof?.unlocked_skins) ? prof.unlocked_skins.map(String) : []),
        bCfg.card_skin_id ? String(bCfg.card_skin_id) : '',
        bCfg.card_skin_url ? String(bCfg.card_skin_url) : ''
      ].filter(Boolean))
    );
    const nextAvs = Array.from(
      new Set([
        ...(Array.isArray(prof?.unlocked_avatars) ? prof.unlocked_avatars.map(String) : []),
        ...(Array.isArray(bCfg.avatar_urls) ? bCfg.avatar_urls.filter(Boolean) : [])
      ])
    );

    const patch: Record<string, any> = {
      unlocked_skins: nextSkins,
      unlocked_avatars: nextAvs,
      vaulted_hypes: Number(prof?.vaulted_hypes || 0) + Number(bCfg.bonus_hypes || 0)
    };

    if (bCfg.include_1yr_sub !== false) {
      patch.is_premium = true;
      patch.subscription_status = 'active';
      patch.billing_interval = 'year';
      patch.subscription_plan = 'annual';
      const now = new Date();
      const baseDate =
        prof?.premium_until && new Date(prof.premium_until) > now
          ? new Date(prof.premium_until)
          : now;
      patch.premium_until = new Date(
        baseDate.getTime() + 365 * 24 * 60 * 60 * 1000
      ).toISOString();
      patch.hypes_remaining = Math.max(3, Number(prof?.hypes_remaining || 3));
      patch.super_hypes_left = patch.hypes_remaining;
    }

    await supabase.from('profiles').update(patch).eq('id', uid);
    await supabase
      .from('promo_codes')
      .update({ times_used: used + 1 })
      .eq('id', promoRow.id);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('profileUpdated'));
    }

    return {
      success: true,
      codeType: 'bundle_grant',
      code: clean,
      message: `Redeemed "${clean}"! Your account upgrades & rewards are now active!`
    };
  }

  const { data: rpcRes, error: rpcErr } = await supabase.rpc('redeem_premium_code', {
    input_code: clean
  });

  if (rpcErr || rpcRes === false || rpcRes?.success === false) {
    return {
      success: false,
      code: clean,
      message:
        rpcRes?.message || rpcErr?.message || `Invalid or already-redeemed code "${clean}".`
    };
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('profileUpdated'));
  }

  return {
    success: true,
    codeType: 'premium_code',
    code: clean,
    message: `Code "${clean}" redeemed! 1-Year Saturday AM+ PLUS is now active!`
  };
};
// === END OF Subscription.tsx ===