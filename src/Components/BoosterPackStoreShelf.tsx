import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sparkles, Info, X, ShieldCheck, Loader2, Flame, Layers, Crown, Zap } from 'lucide-react';
import { supabase } from '../supabase';
import { isStagingEnvironment } from '../stagingFlag';
import { DEV_CUT_PERCENT } from '../referralAttribution';
import {
  FoilPackWrapperVisual,
  TradingCardPackOpener,
  normalizeRarity,
  type CardRarity,
  type TradingCardItem
} from './TradingCardPackOpener';

const ADMIN_TEST_EMAILS = new Set([
  'odunze.oguguo@yahoo.com',
  'saturday.editorial@gmail.com',
  'demetrene.billups@gmail.com',
  'publisher@saturday-am.com',
  'rayme3000@gmail.com'
]);

if (typeof window !== 'undefined') {
  const params = new URLSearchParams(window.location.search);
  const packSuccessId = params.get('pack_purchase_success');
  const packSessionId = params.get('session_id');
  if (packSuccessId) {
    sessionStorage.setItem('am_pending_pack_purchase_success', packSuccessId);
  }
  if (packSuccessId && packSessionId) {
    sessionStorage.setItem('am_pending_pack_session_id', packSessionId);
  }
}

export const getLocalOwnedCardsKey = (userId: string) =>
  `am_unlocked_trading_cards_${userId}`;

export const readLocalOwnedCards = (
  userId?: string | null
): Record<string, { pull_count: number; first_pulled_at: string }> => {
  if (!userId || typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(getLocalOwnedCardsKey(userId)) || '{}') || {};
  } catch {
    return {};
  }
};

export const writeLocalOwnedCards = (
  userId: string,
  map: Record<string, { pull_count: number; first_pulled_at: string }>
) => {
  if (!userId || typeof window === 'undefined') return;
  try {
    localStorage.setItem(getLocalOwnedCardsKey(userId), JSON.stringify(map));
  } catch {}
};

const isPackLaunchBoostLive = (pk: any): boolean => {
  if (!pk?.launch_boost_enabled) return false;
  if (!pk.launch_boost_until) return true;
  const endMs = new Date(pk.launch_boost_until).getTime();
  return !Number.isNaN(endMs) && endMs > Date.now();
};

const resolveEffectivePackOdds = (
  pk: any
): { slot3RareOdds: number; slot4UltraOdds: number; launchBoostActive: boolean } => {
  const launchBoostActive = isPackLaunchBoostLive(pk);
  const slot3RareOdds = launchBoostActive
    ? Number(pk.launch_slot3_rare_odds ?? pk.slot3_rare_odds ?? 35)
    : Number(pk.slot3_rare_odds ?? 20);
  const slot4UltraOdds = launchBoostActive
    ? Number(pk.launch_slot4_ultra_odds ?? pk.slot4_ultra_odds ?? 25)
    : Number(pk.slot4_ultra_odds ?? 15);

  return {
    slot3RareOdds: Math.max(0, Math.min(100, slot3RareOdds)),
    slot4UltraOdds: Math.max(0, Math.min(100, slot4UltraOdds)),
    launchBoostActive
  };
};

const resolveEffectivePackPrice = (
  pk: any,
  isPlusSubscriber = false
): {
  price: number;
  normalPrice: number | null;
  plusPrice: number;
  hasPlusDiscountActive: boolean;
  isHiddenBySchedule: boolean;
} => {
  const nowMs = Date.now();
  const startMs = pk.available_from ? new Date(pk.available_from).getTime() : null;
  const endMs = pk.available_until ? new Date(pk.available_until).getTime() : null;

  const baseListed = Math.max(0.99, Number(pk.price_dollars ?? 2.99));
  const rawPlus = Number(pk.plus_price_dollars);
  const configuredPlus =
    Number.isFinite(rawPlus) && rawPlus > 0 ? Math.max(0.99, rawPlus) : 1.99;

  if (startMs && !isNaN(startMs) && nowMs < startMs) {
    return {
      price: baseListed,
      normalPrice: null,
      plusPrice: configuredPlus,
      hasPlusDiscountActive: false,
      isHiddenBySchedule: true
    };
  }

  let regularActivePrice = baseListed;
  let regularStrikethrough: number | null =
    Number(pk.normal_price_dollars || 0) > baseListed
      ? Number(pk.normal_price_dollars)
      : null;

  if (endMs && !isNaN(endMs) && nowMs >= endMs) {
    if (pk.expiry_action === 'revert_price' && Number(pk.normal_price_dollars || 0) > 0) {
      regularActivePrice = Number(pk.normal_price_dollars);
      regularStrikethrough = null;
    } else if (pk.expiry_action === 'send_to_draft') {
      return {
        price: baseListed,
        normalPrice: null,
        plusPrice: configuredPlus,
        hasPlusDiscountActive: false,
        isHiddenBySchedule: true
      };
    }
  }

  const effectivePlusPrice = Math.min(regularActivePrice, configuredPlus);

  if (isPlusSubscriber && effectivePlusPrice < regularActivePrice - 0.001) {
    return {
      price: effectivePlusPrice,
      normalPrice: regularActivePrice,
      plusPrice: effectivePlusPrice,
      hasPlusDiscountActive: true,
      isHiddenBySchedule: false
    };
  }

  return {
    price: regularActivePrice,
    normalPrice: regularStrikethrough,
    plusPrice: effectivePlusPrice,
    hasPlusDiscountActive: false,
    isHiddenBySchedule: false
  };
};

interface BoosterPackStoreShelfProps {
  activeCategory?: string;
  searchQuery?: string;
  onLoginClick?: () => void;
  onNavigate?: (dest: any) => void;
}

export const BoosterPackStoreShelf: React.FC<BoosterPackStoreShelfProps> = ({
  activeCategory = 'all',
  searchQuery = '',
  onLoginClick,
  onNavigate
}) => {
  const [packs, setPacks] = useState<any[]>([]);
  const [allCards, setAllCards] = useState<any[]>([]);
  const [ownedCardIds, setOwnedCardIds] = useState<Set<string>>(new Set());
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [highlightedPackId, setHighlightedPackId] = useState<string | null>(null);

  const [oddsModalPack, setOddsModalPack] = useState<any | null>(null);
  const [busyPackId, setBusyPackId] = useState<string | null>(null);
  const [activePackOpening, setActivePackOpening] = useState<{
    packId: string;
    userId: string;
    title: string;
    wrapper: string;
    pulls: TradingCardItem[];
    pityCounter: number;
    pityThreshold: number;
    slot3RareOdds: number;
    slot4UltraOdds: number;
    pinnedSlot4Title: string | null;
    countsTowardPity: boolean;
    featuredRateUpEnabled: boolean;
    dupeHypesCommon: number;
    dupeHypesRare: number;
    dupeHypesUltra: number;
    setCardCount: number;
  } | null>(null);

  const processedPackReturnRef = useRef<string | null>(null);
  const isPlusSubscriber = Boolean(userProfile?.is_premium);

  const resolveActiveAuthUser = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session?.user) return sessionData.session.user;
    const { data: userData } = await supabase.auth.getUser();
    return userData?.user || null;
  };

  const isCurrentUserAdmin = useCallback((authUser?: any, prof?: any): boolean => {
    const email = String(authUser?.email || prof?.email || '')
      .trim()
      .toLowerCase();
    const role = String(prof?.role || '').trim().toLowerCase();
    return Boolean(
      (email && ADMIN_TEST_EMAILS.has(email)) ||
        role === 'admin' ||
        prof?.is_admin === true
    );
  }, []);

  const fetchShelfData = useCallback(async () => {
    const [{ data: packRows }, { data: cardRows }, user] = await Promise.all([
      supabase
        .from('trading_card_packs')
        .select('*')
        .eq('is_active', true)
        .eq('in_store', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('trading_cards')
        .select('*')
        .eq('is_active', true)
        .order('card_number', { ascending: true }),
      resolveActiveAuthUser()
    ]);

    if (packRows) setPacks(packRows);
    if (cardRows) setAllCards(cardRows);
    setCurrentUser(user);

    if (user) {
      const [{ data: prof }, { data: ownedRows }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('user_trading_cards').select('*').eq('user_id', user.id)
      ]);
      if (prof) setUserProfile(prof);

      const localOwned = readLocalOwnedCards(user.id);
      const mergedIds = new Set<string>(Object.keys(localOwned));
      (ownedRows || []).forEach((r: any) => {
        if (r.card_id) mergedIds.add(String(r.card_id));
      });
      setOwnedCardIds(mergedIds);
    } else {
      setUserProfile(null);
      setOwnedCardIds(new Set());
    }
  }, []);

  useEffect(() => {
    fetchShelfData();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      fetchShelfData();
    });
    window.addEventListener('vaultUpdated', fetchShelfData);
    window.addEventListener('storeCatalogUpdated', fetchShelfData);
    window.addEventListener('profileUpdated', fetchShelfData);
    window.addEventListener('tradingCardsUpdated', fetchShelfData);
    window.addEventListener('tradingCardPacksUpdated', fetchShelfData);
    return () => {
      authListener.subscription.unsubscribe();
      window.removeEventListener('vaultUpdated', fetchShelfData);
      window.removeEventListener('storeCatalogUpdated', fetchShelfData);
      window.removeEventListener('profileUpdated', fetchShelfData);
      window.removeEventListener('tradingCardsUpdated', fetchShelfData);
      window.removeEventListener('tradingCardPacksUpdated', fetchShelfData);
    };
  }, [fetchShelfData]);

  useEffect(() => {
    if (typeof window === 'undefined' || packs.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const rawItemParam =
      params.get('item') || sessionStorage.getItem('am_pending_pack_inspect');
    if (rawItemParam) sessionStorage.removeItem('am_pending_pack_inspect');
    if (!rawItemParam) return;

    const cleanTarget = rawItemParam.replace(/^pack_/i, '').trim().toLowerCase();
    const matched = packs.find(
      p =>
        String(p.id).toLowerCase() === cleanTarget ||
        (p.slug && String(p.slug).toLowerCase() === cleanTarget)
    );

    if (matched) {
      const pid = String(matched.id);
      setHighlightedPackId(pid);
      setTimeout(() => {
        const el = document.getElementById(`booster-pack-card-${pid}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 180);
      setTimeout(() => setHighlightedPackId(null), 5000);
    }
  }, [packs]);

  const executePackRollAndGrant = useCallback(
    async (
      pack: any,
      userId: string,
      recordPaidLedgerFallback: boolean,
      stripeSessionId?: string | null
    ) => {
      const pityLimit = Math.max(2, Number(pack.pity_threshold || 10));
      const { slot3RareOdds, slot4UltraOdds } = resolveEffectivePackOdds(pack);
      const pinnedCardObj = pack.pinned_slot4_card_id
        ? allCards.find((c: any) => String(c.id) === String(pack.pinned_slot4_card_id))
        : null;

      if (stripeSessionId) {
        try {
          const { data: inboxRows } = await supabase
            .from('user_hype_box_inbox')
            .select('id, status, box_snapshot')
            .eq('user_id', userId)
            .eq('status', 'unopened')
            .order('created_at', { ascending: false })
            .limit(10);

          const matchingInbox = (inboxRows || []).find(
            (r: any) => r?.box_snapshot?.stripe_session_id === stripeSessionId
          );
          if (matchingInbox?.id) {
            await supabase
              .from('user_hype_box_inbox')
              .update({ status: 'opened' })
              .eq('id', matchingInbox.id);
            window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
          }
        } catch {}
      }

      let rolledPulls: TradingCardItem[] = [];
      let nextUltraPityCounter = Number(userProfile?.pack_pity_counter || 0);

      const { data: rpcResult, error: rpcErr } = await supabase.rpc(
        'open_trading_card_pack_v2',
        {
          p_pack_id: pack.id,
          p_user_id: userId
        }
      );

      if (!rpcErr && rpcResult && Array.isArray(rpcResult.pulls)) {
        rolledPulls = rpcResult.pulls.map((p: any) => {
          const normR = normalizeRarity(p.rarity);
          const cappedDupeReward =
            normR === 'ultra_rare'
              ? Number(pack.dupe_hypes_ultra ?? 2)
              : normR === 'rare'
              ? Number(pack.dupe_hypes_rare ?? 1)
              : Number(pack.dupe_hypes_common ?? 0);
          return {
            ...p,
            rarity: normR,
            dupeHypesAwarded: cappedDupeReward
          };
        });
        nextUltraPityCounter = Number(rpcResult.pity_counter ?? 0);

        const localMap = readLocalOwnedCards(userId);
        const nowIso = new Date().toISOString();
        rolledPulls.forEach(c => {
          const cid = String(c.id);
          localMap[cid] = {
            pull_count: (localMap[cid]?.pull_count || 0) + 1,
            first_pulled_at: localMap[cid]?.first_pulled_at || nowIso
          };
        });
        writeLocalOwnedCards(userId, localMap);
      } else {
        const [{ data: freshCards }, { data: freshOwned }, { data: freshProf }] =
          await Promise.all([
            supabase.from('trading_cards').select('*').eq('is_active', true),
            supabase.from('user_trading_cards').select('*').eq('user_id', userId),
            supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
          ]);

        const vaultCards = (freshCards && freshCards.length > 0 ? freshCards : allCards).filter(
          (c: any) => !c.is_secret_preview
        );
        if (vaultCards.length === 0) {
          alert('No active trading cards are in the Vault yet!');
          return;
        }

        const explicitIds: string[] = Array.isArray(pack.card_pool_ids)
          ? pack.card_pool_ids.filter(Boolean).map(String)
          : [];

        let pool =
          explicitIds.length > 0
            ? vaultCards.filter((c: any) => explicitIds.includes(String(c.id)))
            : vaultCards.filter((c: any) => !pack.set_name || c.set_name === pack.set_name);

        if (pool.length === 0) pool = vaultCards;

        const localMap = readLocalOwnedCards(userId);
        const ownedCountMap = new Map<string, number>();
        Object.entries(localMap).forEach(([cid, info]) => {
          ownedCountMap.set(String(cid), Number(info?.pull_count || 1));
        });
        (freshOwned || []).forEach((r: any) => {
          const cid = String(r.card_id);
          ownedCountMap.set(cid, Math.max(ownedCountMap.get(cid) || 0, Number(r.pull_count || 1)));
        });

        const count = Math.max(1, Number(pack.cards_per_pack || 4));
        const pityEnabledForPack = pack.counts_toward_pity !== false && !pinnedCardObj;
        const currentUltraPity = pityEnabledForPack
          ? Number(freshProf?.pack_pity_counter || 0) + 1
          : Number(freshProf?.pack_pity_counter || 0);
        const effectiveUltraOdds = !pityEnabledForPack
          ? slot4UltraOdds
          : currentUltraPity >= pityLimit
          ? 100
          : currentUltraPity === pityLimit - 1
          ? Math.max(slot4UltraOdds, 60)
          : currentUltraPity === pityLimit - 2
          ? Math.max(slot4UltraOdds, 35)
          : slot4UltraOdds;

        let gotUltraThisPack = false;
        const pickedInThisPack = new Set<string>(
          pack.pinned_slot4_card_id ? [String(pack.pinned_slot4_card_id)] : []
        );
        const nowIso = new Date().toISOString();

        for (let i = 0; i < count; i++) {
          const slotNum = i + 1;
          let picked: any = null;

          if (slotNum === count && pinnedCardObj) {
            picked = pinnedCardObj;
          } else {
            const roll = Math.random() * 100;
            let targetRarity: CardRarity = 'common';
            if (slotNum < count - 1) {
              targetRarity = 'common';
            } else if (slotNum === count - 1 && count >= 3) {
              targetRarity = roll < slot3RareOdds ? 'rare' : 'common';
            } else {
              targetRarity = roll < effectiveUltraOdds ? 'ultra_rare' : 'rare';
            }

            let candidates = pool.filter(
              (c: any) =>
                normalizeRarity(c.rarity) === targetRarity &&
                !pickedInThisPack.has(String(c.id))
            );
            if (candidates.length === 0) {
              candidates = pool.filter((c: any) => !pickedInThisPack.has(String(c.id)));
            }
            if (candidates.length === 0) candidates = pool;

            picked = candidates[Math.floor(Math.random() * candidates.length)];
          }

          const pickedId = String(picked.id);
          pickedInThisPack.add(pickedId);
          const effectiveRarity = normalizeRarity(picked.rarity);
          if (effectiveRarity === 'ultra_rare') gotUltraThisPack = true;

          const priorCount = ownedCountMap.get(pickedId) || 0;
          const isDupe = priorCount > 0;
          const nextPullCount = priorCount + 1;
          ownedCountMap.set(pickedId, nextPullCount);

          localMap[pickedId] = {
            pull_count: nextPullCount,
            first_pulled_at: localMap[pickedId]?.first_pulled_at || nowIso
          };

          const dupeReward =
            effectiveRarity === 'ultra_rare'
              ? Number(pack.dupe_hypes_ultra ?? 2)
              : effectiveRarity === 'rare'
              ? Number(pack.dupe_hypes_rare ?? 1)
              : Number(pack.dupe_hypes_common ?? 0);

          await supabase.from('user_trading_cards').upsert(
            [
              {
                user_id: userId,
                card_id: pickedId,
                pull_count: nextPullCount,
                last_pulled_at: nowIso
              }
            ],
            { onConflict: 'user_id,card_id' }
          );

          rolledPulls.push({
            ...picked,
            rarity: effectiveRarity,
            isDuplicate: isDupe,
            dupeHypesAwarded: dupeReward,
            slotNumber: slotNum
          });
        }

        writeLocalOwnedCards(userId, localMap);
        nextUltraPityCounter = !pityEnabledForPack
          ? Number(freshProf?.pack_pity_counter || 0)
          : gotUltraThisPack
          ? 0
          : currentUltraPity;

        await supabase
          .from('profiles')
          .update({ pack_pity_counter: nextUltraPityCounter })
          .eq('id', userId);
      }

      if (recordPaidLedgerFallback) {
        const { price: gross } = resolveEffectivePackPrice(
          pack,
          Boolean(userProfile?.is_premium)
        );
        if (gross > 0) {
          let alreadyRecorded = false;
          if (stripeSessionId) {
            const { data: existingRow } = await supabase
              .from('store_payout_ledger')
              .select('id')
              .eq('stripe_session_id', stripeSessionId)
              .limit(1)
              .maybeSingle();
            if (existingRow?.id) alreadyRecorded = true;
          }

          if (!alreadyRecorded) {
            const stripeFee = Number((gross * 0.029 + 0.3).toFixed(2));
            const devAlloc = Number(((gross * DEV_CUT_PERCENT) / 100).toFixed(2));
            const regPrice = Math.max(0.99, Number(pack.price_dollars ?? 2.99));
            const scaleRatio = gross < regPrice ? gross / regPrice : 1;
            const rawSplits: any[] = Array.isArray(pack.creator_splits)
              ? pack.creator_splits
              : [];
            const creatorBounty = Number(
              rawSplits
                .reduce(
                  (s, r) =>
                    s +
                    Math.max(0, Number(r.dollars ?? r.amount_dollars ?? 0)) *
                      (pack.commission_mode === 'percent' ? 1 : scaleRatio),
                  0
                )
                .toFixed(2)
            );
            const netSatAm = Math.max(
              0,
              Number((gross - stripeFee - devAlloc - creatorBounty).toFixed(2))
            );
            await supabase.from('store_payout_ledger').insert([
              {
                ...(stripeSessionId ? { stripe_session_id: stripeSessionId } : {}),
                user_id: userId,
                user_email: userProfile?.email || currentUser?.email || null,
                product_id: String(pack.id),
                product_title: pack.title,
                product_type: 'booster_pack',
                commission_mode: pack.commission_mode || 'flat',
                gross_amount_dollars: gross,
                stripe_fee_dollars: stripeFee,
                creator_bounty_dollars: creatorBounty,
                creator_names: rawSplits.map(s => s.creator_name || s.name).filter(Boolean),
                creator_splits: rawSplits,
                dev_allocation_dollars: devAlloc,
                net_saturday_am_dollars: netSatAm,
                status: 'completed'
              }
            ]);
          }
        }
      }

      const explicitPoolIds: string[] = Array.isArray(pack.card_pool_ids)
        ? pack.card_pool_ids.filter(Boolean).map(String)
        : [];
      const activeAssignedCount =
        explicitPoolIds.length > 0
          ? allCards.filter(
              (c: any) => !c.is_secret_preview && explicitPoolIds.includes(String(c.id))
            ).length
          : allCards.filter(
              (c: any) =>
                !c.is_secret_preview && (!pack.set_name || c.set_name === pack.set_name)
            ).length;
      const resolvedSetCardCount = Math.max(
        activeAssignedCount,
        Number(pack.target_set_size || 0)
      );

      setActivePackOpening({
        packId: String(pack.id),
        userId,
        title: pack.title,
        wrapper: pack.wrapper_image_url,
        pulls: rolledPulls,
        pityCounter: nextUltraPityCounter,
        pityThreshold: pityLimit,
        slot3RareOdds,
        slot4UltraOdds,
        pinnedSlot4Title: pinnedCardObj ? pinnedCardObj.name : null,
        countsTowardPity: pack.counts_toward_pity !== false,
        featuredRateUpEnabled: Boolean(pack.featured_rate_up_enabled),
        dupeHypesCommon: Number(pack.dupe_hypes_common ?? 0),
        dupeHypesRare: Number(pack.dupe_hypes_rare ?? 1),
        dupeHypesUltra: Number(pack.dupe_hypes_ultra ?? 2),
        setCardCount: resolvedSetCardCount
      });

      await fetchShelfData();
      window.dispatchEvent(new Event('profileUpdated'));
      window.dispatchEvent(new Event('tradingCardsUpdated'));
    },
    [allCards, userProfile, currentUser, fetchShelfData]
  );

  useEffect(() => {
    if (packs.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const pendingPackId =
      params.get('pack_purchase_success') ||
      sessionStorage.getItem('am_pending_pack_purchase_success');
    const pendingSessionId =
      params.get('session_id') || sessionStorage.getItem('am_pending_pack_session_id');

    const dedupeToken = pendingSessionId || pendingPackId;
    if (!pendingPackId || !dedupeToken || processedPackReturnRef.current === dedupeToken) return;

    const matchedPack = packs.find((p: any) => String(p.id) === String(pendingPackId));
    if (!matchedPack) return;

    processedPackReturnRef.current = dedupeToken;
    sessionStorage.removeItem('am_pending_pack_purchase_success');
    sessionStorage.removeItem('am_pending_pack_session_id');

    if (
      typeof window !== 'undefined' &&
      window.location.search.includes('pack_purchase_success')
    ) {
      window.history.replaceState({}, '', '/?view=shop');
    }

    resolveActiveAuthUser().then(async user => {
      if (!user) return;
      await executePackRollAndGrant(matchedPack, user.id, true, pendingSessionId);
    });
  }, [packs, executePackRollAndGrant]);

  if (activeCategory !== 'all' && activeCategory !== 'boosters') return null;

  const q = searchQuery.trim().toLowerCase();
  const visiblePacks = packs.filter(pk => {
    const { isHiddenBySchedule } = resolveEffectivePackPrice(pk, isPlusSubscriber);
    if (isHiddenBySchedule) return false;
    if (!q) return true;
    return (
      String(pk.title || '').toLowerCase().includes(q) ||
      String(pk.set_name || '').toLowerCase().includes(q) ||
      String(pk.description || '').toLowerCase().includes(q)
    );
  });

  if (visiblePacks.length === 0) return null;

  const showAdminStagingTestButton =
    isStagingEnvironment() && isCurrentUserAdmin(currentUser, userProfile);

  const handleBuyBoosterPack = async (pack: any) => {
    const liveUser = await resolveActiveAuthUser();
    if (!liveUser?.id) {
      if (onLoginClick) onLoginClick();
      else alert('Please click Log In first so your pulled cards save to your Hype Haven!');
      return;
    }

    const { price } = resolveEffectivePackPrice(pack, isPlusSubscriber);
    const packSplits: any[] = Array.isArray(pack.creator_splits) ? pack.creator_splits : [];
    const packBounty = Number(
      packSplits
        .reduce((s, r) => s + Math.max(0, Number(r.dollars ?? r.amount_dollars ?? 0)), 0)
        .toFixed(2)
    );

    setBusyPackId(String(pack.id));
    try {
      const returnUrl = `${window.location.origin}/?view=shop&pack_purchase_success=${encodeURIComponent(
        pack.id
      )}`;

      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          type: 'store_item',
          productType: 'booster_pack',
          bundleId: pack.id,
          bundleTitle: pack.title,
          amountDollars: price,
          amountCents: Math.round(price * 100),
          creatorNames: packSplits.map(s => s.creator_name || s.name).filter(Boolean),
          creatorSplits: packSplits,
          commissionMode: pack.commission_mode || 'flat',
          commissionPercent: Number(pack.commission_percent || 0),
          creatorBountyDollars: packBounty,
          userId: liveUser.id,
          userEmail: liveUser.email || userProfile?.email,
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
      alert('Unable to start pack checkout: ' + (err.message || 'Please try again.'));
    } finally {
      setBusyPackId(null);
    }
  };

  const handleStagingTestPull = async (pack: any) => {
    const liveUser = await resolveActiveAuthUser();
    if (!liveUser?.id) {
      if (onLoginClick) onLoginClick();
      else alert('Your login session expired — please log in so your cards save to Hype Haven!');
      return;
    }
    if (!isStagingEnvironment() || !isCurrentUserAdmin(liveUser, userProfile)) {
      return;
    }
    setBusyPackId(`test_${pack.id}`);
    try {
      await executePackRollAndGrant(pack, liveUser.id, false, null);
    } finally {
      setBusyPackId(null);
    }
  };

  const ultraPityProgress = Number(userProfile?.pack_pity_counter || 0);
  const livePlayableCards = allCards.filter((c: any) => !c.is_secret_preview);
  const totalDeckSlotsHint = Math.max(
    livePlayableCards.length,
    ...visiblePacks.map(p => Number(p.target_set_size || 0))
  );

  return (
    <div className="space-y-4">
      {activePackOpening && (
        <TradingCardPackOpener
          isOpen={true}
          packId={activePackOpening.packId}
          userId={activePackOpening.userId}
          packTitle={activePackOpening.title}
          wrapperImageUrl={activePackOpening.wrapper}
          pulledCards={activePackOpening.pulls}
          pityCounter={activePackOpening.pityCounter}
          pityThreshold={activePackOpening.pityThreshold}
          slot3RareOdds={activePackOpening.slot3RareOdds}
          slot4UltraOdds={activePackOpening.slot4UltraOdds}
          pinnedSlot4Title={activePackOpening.pinnedSlot4Title}
          countsTowardPity={activePackOpening.countsTowardPity}
          featuredRateUpEnabled={activePackOpening.featuredRateUpEnabled}
          dupeHypesCommon={activePackOpening.dupeHypesCommon}
          dupeHypesRare={activePackOpening.dupeHypesRare}
          dupeHypesUltra={activePackOpening.dupeHypesUltra}
          setCardCount={activePackOpening.setCardCount}
          onClose={() => {
            setActivePackOpening(null);
            fetchShelfData();
            window.dispatchEvent(new Event('tradingCardsUpdated'));
            window.dispatchEvent(new Event('profileUpdated'));
          }}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950/85 border border-zinc-800/90 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#fe9a00]" />
          <h2 className="text-base sm:text-lg font-black italic uppercase tracking-wider text-white">
            3D Manga <span className="text-[#fe9a00]">Booster Packs ({visiblePacks.length})</span>
          </h2>
          {isPlusSubscriber ? (
            <span className="px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-400/60 text-purple-200 text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1">
              <Crown className="w-3 h-3 text-yellow-300" /> PLUS VIP Discount Active ($1.99/Pack)
            </span>
          ) : (
            <span
              onClick={() => onNavigate && onNavigate({ action: 'sub' })}
              className="px-2.5 py-0.5 rounded-full bg-zinc-900 hover:bg-purple-950/80 border border-zinc-700 hover:border-purple-400/60 text-zinc-300 hover:text-purple-200 text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Crown className="w-3 h-3 text-[#fe9a00]" /> PLUS Members Pay $1.99/Pack
            </span>
          )}
          {showAdminStagingTestButton && (
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[8px] font-black uppercase tracking-widest">
              Admin Sandbox
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            sessionStorage.setItem('am_scroll_to_hype_haven', '1');
            if (onNavigate) onNavigate({ action: 'profile' });
          }}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-zinc-900 via-black to-zinc-900 hover:from-[#fe9a00] hover:via-amber-400 hover:to-[#fe9a00] text-white hover:text-black border-2 border-[#fe9a00] shadow-[0_0_20px_rgba(254,154,0,0.28)] hover:shadow-[0_0_28px_rgba(254,154,0,0.55)] font-black uppercase tracking-widest text-[11px] flex items-center justify-center gap-2 transition-all cursor-pointer group"
        >
          <Layers className="w-4 h-4 text-[#fe9a00] group-hover:text-black transition-colors" />
          <span>View My Deck</span>
          <span className="px-2 py-0.5 rounded-md bg-[#fe9a00] group-hover:bg-black text-black group-hover:text-[#fe9a00] text-[9.5px] font-mono font-black transition-colors">
            {ownedCardIds.size}/{totalDeckSlotsHint || livePlayableCards.length}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visiblePacks.map(pk => {
          const explicitIds: string[] = Array.isArray(pk.card_pool_ids)
            ? pk.card_pool_ids.filter(Boolean).map(String)
            : [];
          const packPool =
            explicitIds.length > 0
              ? livePlayableCards.filter((c: any) => explicitIds.includes(String(c.id)))
              : livePlayableCards.filter((c: any) => !pk.set_name || c.set_name === pk.set_name);
          const effectivePool = packPool.length > 0 ? packPool : livePlayableCards;
          const totalSetSlots = Math.max(
            effectivePool.length,
            Number(pk.target_set_size || 0)
          );
          const ownedInSet = effectivePool.filter((c: any) =>
            ownedCardIds.has(String(c.id))
          ).length;

          const { price, normalPrice, plusPrice, hasPlusDiscountActive } =
            resolveEffectivePackPrice(pk, isPlusSubscriber);
          const { launchBoostActive } = resolveEffectivePackOdds(pk);
          const pctOff =
            normalPrice && normalPrice > price
              ? Math.round(((normalPrice - price) / normalPrice) * 100)
              : 0;

          const cardsPerPack = Math.max(1, Number(pk.cards_per_pack || 4));
          const pityMax = Math.max(2, Number(pk.pity_threshold || 10));
          const pityEnabled = pk.counts_toward_pity !== false && !pk.pinned_slot4_card_id;
          const packsUntilUltra = Math.max(1, pityMax - ultraPityProgress);
          const pityBarPct = Math.min(100, Math.round((ultraPityProgress / pityMax) * 100));
          const isHighlighted = highlightedPackId === String(pk.id);

          return (
            <div
              id={`booster-pack-card-${pk.id}`}
              key={pk.id}
              className={`relative overflow-hidden bg-gradient-to-br from-zinc-950 via-zinc-900/95 to-black border-2 rounded-3xl p-5 flex flex-col sm:flex-row items-center gap-5 transition-all ${
                isHighlighted
                  ? 'border-yellow-300 ring-4 ring-[#fe9a00]/50 shadow-[0_0_45px_rgba(254,154,0,0.45)]'
                  : 'border-[#fe9a00]/80 hover:border-amber-300 shadow-[0_0_35px_rgba(254,154,0,0.16)]'
              }`}
            >
              <div
                onClick={() => handleBuyBoosterPack(pk)}
                className="w-36 sm:w-40 shrink-0 transition-transform duration-300 hover:scale-105 cursor-pointer"
              >
                <FoilPackWrapperVisual wrapperUrl={pk.wrapper_image_url} title={pk.title} />
              </div>

              <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                <div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mb-1">
                    {launchBoostActive && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[8px] font-black uppercase tracking-widest inline-flex items-center gap-1 animate-pulse">
                        <Zap className="w-2.5 h-2.5 fill-black" /> LAUNCH RATE-UP
                      </span>
                    )}
                    {hasPlusDiscountActive ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-500 text-white text-[8px] font-black uppercase tracking-widest inline-flex items-center gap-1">
                        <Crown className="w-2.5 h-2.5 text-yellow-300" /> PLUS VIP -$
                        {((normalPrice || 2.99) - price).toFixed(2)}
                      </span>
                    ) : (
                      pctOff > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[8px] font-black uppercase tracking-widest">
                          SAVE {pctOff}%
                        </span>
                      )
                    )}
                    {pk.promo_badge && (
                      <span className="px-2.5 py-0.5 rounded-full bg-yellow-300 text-black text-[8px] font-black uppercase tracking-widest">
                        {pk.promo_badge}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-widest">
                      {cardsPerPack} {cardsPerPack === 1 ? 'Card' : 'Cards'} / Pack
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/50 text-purple-200 text-[8px] font-black uppercase tracking-widest">
                      {pk.pinned_slot4_card_id
                        ? `Slot ${cardsPerPack} Pinned Bonus`
                        : `Slot ${cardsPerPack} Rare+ Hit`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOddsModalPack(pk)}
                      className="px-2 py-0.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white text-[8px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Info className="w-2.5 h-2.5 text-[#fe9a00]" /> Rules &amp; Odds
                    </button>
                  </div>

                  <h3 className="text-lg sm:text-xl font-black italic uppercase tracking-tight text-white leading-tight">
                    {pk.title}
                  </h3>
                  <p className="text-[11px] font-bold text-zinc-400 mt-1 line-clamp-2">
                    {pk.description ||
                      `Collect full-bleed 3D manga cards from ${
                        pk.set_name || pk.title || 'Saturday AM'
                      }! Includes Rare+ Climax Slot${
                        pityEnabled ? `, ${pityMax}-Pack Ultra Pity,` : ''
                      } and 1x Wildcard Dupe Action.`}
                  </p>
                </div>

                {/* SET PROGRESS + AUTO-SYNCED ULTRA PITY BAR */}
                <div className="bg-black/80 border border-zinc-800 rounded-xl p-2.5 space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] font-black uppercase">
                      <span className="text-zinc-400">
                        {pk.set_name || pk.title || 'Set Checklist'}
                      </span>
                      <span className="text-[#fe9a00]">
                        {ownedInSet} / {totalSetSlots} Set Slots
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                      <div
                        style={{
                          width: `${
                            totalSetSlots > 0
                              ? Math.min(100, (ownedInSet / totalSetSlots) * 100)
                              : 0
                          }%`
                        }}
                        className="h-full bg-gradient-to-r from-[#fe9a00] to-yellow-300 transition-all duration-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 pt-1 border-t border-zinc-800/80">
                    <div className="flex items-center justify-between text-[8px] font-bold text-zinc-400">
                      <span className="flex items-center gap-1 text-yellow-300/90">
                        <Flame className="w-2.5 h-2.5 fill-yellow-300 text-yellow-300" /> 1 Dupe
                        Action/Pack: Reroll 1x or Rare +{pk.dupe_hypes_rare ?? 1} / Ultra +
                        {pk.dupe_hypes_ultra ?? 2} Hypes
                      </span>
                      {pityEnabled ? (
                        <span>
                          Ultra Pity:{' '}
                          <strong className="text-yellow-300">
                            {ultraPityProgress}/{pityMax}
                          </strong>{' '}
                          ({packsUntilUltra} left)
                        </span>
                      ) : (
                        <span className="text-amber-300">Special Promo Configuration</span>
                      )}
                    </div>
                    {pityEnabled && (
                      <div className="w-full h-1 bg-zinc-900 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pityBarPct}%` }}
                          className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-white transition-all duration-500"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-col sm:flex-row items-stretch gap-2">
                    <button
                      type="button"
                      disabled={busyPackId === String(pk.id)}
                      onClick={() => handleBuyBoosterPack(pk)}
                      className="flex-1 min-w-0 h-11 px-5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-wider text-xs shadow-[0_0_20px_rgba(254,154,0,0.35)] flex items-center justify-center gap-2 whitespace-nowrap transition-all cursor-pointer disabled:opacity-60"
                    >
                      {busyPackId === String(pk.id) ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <span>⚡ Buy &amp; Rip</span>
                            <span className="px-2 py-0.5 rounded-md bg-black/15 font-mono text-[11px] font-black">
                              ${price.toFixed(2)}
                            </span>
                          </span>
                          {normalPrice && (
                            <span className="line-through text-black/55 font-mono text-[10px] shrink-0">
                              ${normalPrice.toFixed(2)}
                            </span>
                          )}
                        </>
                      )}
                    </button>

                    {showAdminStagingTestButton && (
                      <button
                        type="button"
                        disabled={busyPackId === `test_${pk.id}`}
                        onClick={() => handleStagingTestPull(pk)}
                        title="Admin-Only Staging Sandbox: Roll real server RNG cards into your Deck without Stripe checkout"
                        className="h-11 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40 font-black uppercase tracking-wider text-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        {busyPackId === `test_${pk.id}` ? 'Rolling...' : '🧪 Admin Test Rip'}
                      </button>
                    )}
                  </div>

                  {!isPlusSubscriber && plusPrice < price && (
                    <div
                      onClick={() => onNavigate && onNavigate({ action: 'sub' })}
                      className="text-[9px] font-black uppercase tracking-wider text-purple-300 hover:text-white flex items-center justify-center sm:justify-start gap-1 cursor-pointer"
                    >
                      <Crown className="w-3 h-3 text-yellow-300 shrink-0" />
                      <span>PLUS VIP Perk: Rip packs for ${plusPrice.toFixed(2)} →</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AUTO-SYNCED PUBLIC ODDS, SET SIZE, PITY & DUPLICATE RULES MODAL */}
      {oddsModalPack && (() => {
        const modalCardsPerPack = Math.max(1, Number(oddsModalPack.cards_per_pack || 4));
        const modalPityMax = Math.max(2, Number(oddsModalPack.pity_threshold || 10));
        const {
          slot3RareOdds: s3Rare,
          slot4UltraOdds: s4Ultra,
          launchBoostActive
        } = resolveEffectivePackOdds(oddsModalPack);
        const modalPinnedCard = oddsModalPack.pinned_slot4_card_id
          ? livePlayableCards.find(
              (c: any) => String(c.id) === String(oddsModalPack.pinned_slot4_card_id)
            )
          : null;
        const modalPityEnabled =
          oddsModalPack.counts_toward_pity !== false && !modalPinnedCard;
        const modalRateUp = Boolean(oddsModalPack.featured_rate_up_enabled);

        const explicitModalIds: string[] = Array.isArray(oddsModalPack.card_pool_ids)
          ? oddsModalPack.card_pool_ids.filter(Boolean).map(String)
          : [];
        const modalActiveCount =
          explicitModalIds.length > 0
            ? livePlayableCards.filter((c: any) => explicitModalIds.includes(String(c.id))).length
            : livePlayableCards.filter(
                (c: any) => !oddsModalPack.set_name || c.set_name === oddsModalPack.set_name
              ).length;
        const modalTotalSlots = Math.max(
          modalActiveCount,
          Number(oddsModalPack.target_set_size || 0)
        );

        const slotRows =
          modalCardsPerPack === 1
            ? [
                {
                  label: 'Slot 1 (Climax Hit)',
                  tone: 'text-yellow-300',
                  odds: modalPinnedCard
                    ? `Fixed Bonus: ${modalPinnedCard.name}`
                    : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`
                }
              ]
            : modalCardsPerPack === 2
            ? [
                { label: 'Slot 1 (Base)', tone: 'text-sky-300', odds: '100% Common' },
                {
                  label: 'Slot 2 (Climax Hit)',
                  tone: 'text-yellow-300',
                  odds: modalPinnedCard
                    ? `Fixed Bonus: ${modalPinnedCard.name}`
                    : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`
                }
              ]
            : [
                {
                  label:
                    modalCardsPerPack - 2 === 1
                      ? 'Slot 1 (Base)'
                      : `Slots 1–${modalCardsPerPack - 2} (Base)`,
                  tone: 'text-sky-300',
                  odds: '100% Common'
                },
                {
                  label: `Slot ${modalCardsPerPack - 1} (Flex Bonus)`,
                  tone: 'text-purple-300',
                  odds: `${100 - s3Rare}% Common / ${s3Rare}% Rare`
                },
                {
                  label: `Slot ${modalCardsPerPack} (Climax Hit)`,
                  tone: 'text-yellow-300',
                  odds: modalPinnedCard
                    ? `Fixed Bonus: ${modalPinnedCard.name}`
                    : `${100 - s4Ultra}% Rare / ${s4Ultra}% Ultra Rare`
                }
              ];

        return (
          <div
            onClick={() => setOddsModalPack(null)}
            className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-md w-full space-y-4 text-white shadow-[0_0_50px_rgba(254,154,0,0.3)] relative"
            >
              <button
                type="button"
                onClick={() => setOddsModalPack(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                  Official {modalCardsPerPack}-Card Drop Rates, Pity &amp; Reroll Rules
                </span>
                <h3 className="text-xl font-black italic uppercase text-white mt-0.5">
                  {oddsModalPack.title}
                </h3>
                <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
                  {modalCardsPerPack} {modalCardsPerPack === 1 ? 'Card' : 'Cards'} Per Pack •{' '}
                  {modalActiveCount}/{modalTotalSlots} Set Slots Active
                  {launchBoostActive ? ' • ⚡ Launch Rate-Up Live' : ''}
                </p>
              </div>

              <div className="space-y-2 bg-black border border-zinc-800 rounded-2xl p-4 text-xs font-bold">
                {slotRows.map((row, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between py-1 ${
                      idx < slotRows.length - 1 ? 'border-b border-zinc-800/80' : ''
                    }`}
                  >
                    <span className={`${row.tone} uppercase font-black`}>{row.label}</span>
                    <span className="text-white font-mono text-right">{row.odds}</span>
                  </div>
                ))}
              </div>

              <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3.5 space-y-2 text-[11px] font-bold text-zinc-300 leading-relaxed">
                <p>
                  • <strong className="text-sky-300">No Intra-Pack Duplicates:</strong> Each slot
                  within the same pack pulls a distinct card ID from the {modalActiveCount} active
                  cards ({modalTotalSlots} total slots in set).
                </p>

                {modalPityEnabled ? (
                  <p>
                    • <strong className="text-yellow-300">{modalPityMax}-Pack Ultra Rare Pity:</strong>{' '}
                    Ultra Rare odds ramp up on packs <strong>#{modalPityMax - 2}</strong> (
                    {Math.max(s4Ultra, 35)}%) and <strong>#{modalPityMax - 1}</strong> (
                    {Math.max(s4Ultra, 60)}%), reaching{' '}
                    <strong>hard pity on pack #{modalPityMax}</strong>. Resets whenever an Ultra Rare
                    is pulled early.
                  </p>
                ) : (
                  <p>
                    • <strong className="text-zinc-200">Fixed / Promo Pack Rules:</strong>{' '}
                    {modalPinnedCard
                      ? `Slot ${modalCardsPerPack} awards ${modalPinnedCard.name}. `
                      : ''}
                    Opening this pack does not increment or reset your Ultra Rare Pity counter.
                  </p>
                )}

                {modalRateUp && !modalPinnedCard && (
                  <p>
                    • <strong className="text-[#fe9a00]">Featured Ultra Rate-Up:</strong> Featured
                    rate-up Ultra Rare cards receive 50% prioritized weighting when Slot{' '}
                    {modalCardsPerPack} rolls Ultra Rare.
                  </p>
                )}

                <p>
                  • <strong className="text-amber-300">1 Wildcard Dupe Action Per Pack:</strong> If
                  your pack contains duplicate cards, you may spend <strong>1 Pack Action</strong> on
                  any single duplicate: <strong>Common dupes</strong> can be rerolled 1x (0 Hypes),{' '}
                  <strong>Rare dupes</strong> can be rerolled 1x or cashed in for{' '}
                  <strong>+{oddsModalPack.dupe_hypes_rare ?? 1} Vaulted Hype</strong>, and{' '}
                  <strong>Ultra Rare dupes</strong> can be rerolled 1x or cashed in for{' '}
                  <strong>+{oddsModalPack.dupe_hypes_ultra ?? 2} Vaulted Hypes</strong>. Remaining
                  duplicates add to your Binder copy count (×2, ×3).
                </p>
                <p className="text-[9px] text-zinc-400 flex items-center gap-1 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#fe9a00] shrink-0" /> Server-side RNG •
                  Booster Packs are sold via USD or awarded through official Saturday AM events.
                </p>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};