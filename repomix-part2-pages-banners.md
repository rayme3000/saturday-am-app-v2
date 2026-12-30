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
- Only files matching these patterns are included: src/MainViews/HomePage.tsx, src/MainViews/Shop.tsx, src/MainViews/InAppStoreSection.tsx, src/MainViews/Subscription.tsx, src/Components/BoosterPackStoreShelf.tsx
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  Components/
    BoosterPackStoreShelf.tsx
  MainViews/
    HomePage.tsx
    InAppStoreSection.tsx
    Shop.tsx
    Subscription.tsx
```

# Files

## File: src/Components/BoosterPackStoreShelf.tsx
```typescript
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
```

## File: src/MainViews/Shop.tsx
```typescript
import { useState, useEffect } from 'react';
import { ArrowLeft, ShoppingBag, ExternalLink, PackageX, Sparkles } from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { InAppStoreSection } from './InAppStoreSection';

const HYPE_FLAME_URL = "https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png";
const DEFAULT_SHOPIFY_DOMAIN = "shopsaturdayam.com";

export const Shop = ({ onBack, onLoginClick, onNavigate }: any) => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [shopDomain, setShopDomain] = useState<string>(DEFAULT_SHOPIFY_DOMAIN);

  useEffect(() => {
    window.scrollTo(0, 0);
    trackTelemetry('shop_visit', {});

    const initShop = async () => {
      try {
        const { data } = await supabase
          .from('app_settings')
          .select('shopify_domain')
          .eq('id', 1)
          .maybeSingle();

        const rawDomain = data?.shopify_domain || DEFAULT_SHOPIFY_DOMAIN;
        const cleanDomain = rawDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
        setShopDomain(cleanDomain);

        const res = await fetch(`https://${cleanDomain}/products.json?limit=24`);
        if (!res.ok) throw new Error('Failed to fetch store feed');

        const storeData = await res.json();
        setProducts(Array.isArray(storeData?.products) ? storeData.products : []);
      } catch (err) {
        console.error("Error fetching shop products:", err);
      } finally {
        setLoading(false);
      }
    };

    initShop();
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-white relative pb-48 sm:pb-52 font-sans">
      {/* HEADER */}
      <div className="sticky top-0 z-40 bg-black/90 backdrop-blur-xl px-4 sm:px-6 pt-6 pb-4 border-b border-zinc-800 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shadow-xl">
        <div>
          <button
            onClick={onBack}
            className="mb-4 flex items-center gap-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">Back</span>
          </button>
          <h1 className="text-3xl font-black italic uppercase tracking-tighter text-[#fe9a00] drop-shadow-md flex items-center gap-3">
            <ShoppingBag className="w-8 h-8 text-[#fe9a00]" />
            AM Shop & Digital Store
          </h1>
        </div>

        {shopDomain && (
          <a
            href={`https://${shopDomain}?utm_source=saturday_am_app&utm_medium=in_app_shop`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-white hover:text-[#fe9a00] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-colors bg-zinc-900 border border-zinc-700 px-5 py-3 rounded-full hover:border-[#fe9a00] shadow-lg mb-1 w-full sm:w-auto"
          >
            View Physical Merch Store <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* ===================================================================
            STANDALONE IN-APP DIGITAL STORE (BOOSTERS, CARD SKINS & BUNDLES)
        =================================================================== */}
        <InAppStoreSection onLoginClick={onLoginClick} onNavigate={onNavigate} />

        {/* ===================================================================
            PHYSICAL MERCHANDISE FEED (SATURDAY AM SHOPIFY)
        =================================================================== */}
        <div className="border-t border-zinc-800 pt-10 mt-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#fe9a00] mb-1">
                <Sparkles className="w-3.5 h-3.5" /> Official Physical Books & Apparel
              </span>
              <h2 className="text-2xl font-black italic uppercase tracking-tight text-white">
                Saturday AM <span className="text-[#fe9a00]">Merchandise</span>
              </h2>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 sm:py-36 gap-5 bg-zinc-950/80 rounded-3xl border border-zinc-800">
              <div className="relative flex items-center justify-center animate-hype-glow">
                <img
                  src={HYPE_FLAME_URL}
                  alt="Saturday AM Loading"
                  className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                  style={{ filter: 'url(#hype-flame-color)' }}
                />
              </div>
              <span className="text-zinc-500 font-black tracking-widest text-xs uppercase animate-pulse">
                Loading Inventory...
              </span>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-28 gap-6 bg-zinc-950/80 rounded-3xl border border-zinc-800 text-center px-4">
              <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center border-2 border-zinc-800 shadow-[0_0_30px_rgba(254,154,0,0.1)]">
                <PackageX className="w-10 h-10 text-zinc-600" />
              </div>
              <div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                  Visit Official Store
                </h2>
                <p className="text-zinc-400 text-xs font-bold tracking-widest uppercase max-w-sm mx-auto mb-6">
                  Browse official Saturday AM graphic novels, apparel, and collectibles directly on our store!
                </p>
                <a
                  href={`https://${shopDomain}?utm_source=saturday_am_app&utm_medium=in_app_shop`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-full transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)]"
                >
                  Open Saturday AM Shop <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {products.map(product => {
                const imageUrl =
                  product.images?.[0]?.src ||
                  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/placeholder-thumb.jpg';
                const price = product.variants?.[0]?.price || '0.00';
                const category = product.product_type || 'Merch';

                return (
                  <a
                    key={product.id}
                    href={`https://${shopDomain}/products/${product.handle}?utm_source=saturday_am_app&utm_medium=in_app_shop`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden group cursor-pointer hover:border-[#fe9a00] transition-all shadow-lg flex flex-col"
                  >
                    <div className="aspect-square bg-white relative p-4 flex items-center justify-center overflow-hidden">
                      <img
                        src={imageUrl}
                        alt={product.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain transform group-hover:scale-110 transition-transform duration-500 drop-shadow-xl"
                      />
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <span className="bg-[#fe9a00] text-black font-black uppercase tracking-widest text-[10px] px-6 py-3 rounded-full shadow-xl flex items-center gap-2">
                          Buy Now <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                    <div className="p-4 flex flex-col flex-1 bg-zinc-950">
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500 mb-1">
                        {category}
                      </p>
                      <h3 className="text-sm font-bold text-white mb-4 leading-snug line-clamp-2 group-hover:text-[#fe9a00] transition-colors">
                        {product.title}
                      </h3>
                      <div className="mt-auto flex items-center justify-between border-t border-zinc-800 pt-3">
                        <span className="text-lg font-black italic text-[#fe9a00]">${price}</span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Shop;
```

## File: src/MainViews/InAppStoreSection.tsx
```typescript
import { isStagingEnvironment } from '../stagingFlag';
import { BoosterPackStoreShelf } from '../Components/BoosterPackStoreShelf';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  CreditCard,
  Sparkles,
  Loader2,
  Gift,
  Crown,
  PenTool,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  X,
  Eye,
  Heart,
  Package
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { DEV_CUT_PERCENT, MAX_CREATOR_POOL_PERCENT } from '../referralAttribution';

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

// Capture URL params immediately at module load BEFORE App.tsx router strips window.location.search
const captureInitialUrlParams = () => {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const successId = params.get('store_product_success');
  const plusCosmeticFlag = params.get('plus_cosmetic_upgrade');
  const sessionIdParam = params.get('session_id');
  const itemTarget = params.get('item');

  if (successId) {
    sessionStorage.setItem('am_pending_store_product_success', successId);
    if (plusCosmeticFlag === '1') {
      sessionStorage.setItem('am_pending_plus_cosmetic_upgrade', '1');
    }
    if (sessionIdParam) {
      sessionStorage.setItem('am_pending_store_session_id', sessionIdParam);
    }
  }
  if (itemTarget) {
    if (/^pack_/i.test(itemTarget)) {
      sessionStorage.setItem('am_pending_pack_inspect', itemTarget);
    } else {
      sessionStorage.setItem('am_pending_store_item_inspect', itemTarget);
    }
  }
};
captureInitialUrlParams();

const fullHypeIconUrl =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const hypeIconMaskStyle: React.CSSProperties = {
  WebkitMaskImage: `url('${fullHypeIconUrl}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${fullHypeIconUrl}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

export const DEFAULT_LOADOUT_SKIN_NAMES = new Set([
  'carbon black',
  'karbon black',
  'saturday white',
  'saturday karbon black',
  'saturday carbon black'
]);

export const isDefaultBuiltInSkin = (skin: any): boolean => {
  if (!skin) return false;
  if (skin.is_default_skin === true) return true;
  const cleanName = String(skin.name || '').trim().toLowerCase();
  return DEFAULT_LOADOUT_SKIN_NAMES.has(cleanName);
};

export const isFreeStoreSkin = (skin: any): boolean => {
  if (!skin) return false;
  return Number(skin.price_cents ?? 99) === 0;
};

export const formatOfferCountdown = (endIso?: string | null, nowMs = Date.now()): string | null => {
  if (!endIso) return null;
  const endMs = new Date(endIso).getTime();
  if (isNaN(endMs)) return null;
  const diff = endMs - nowMs;
  if (diff <= 0) return null;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return days + 'd ' + pad(hours) + 'h ' + pad(mins) + 'm ' + pad(secs) + 's';
  return pad(hours) + 'h : ' + pad(mins) + 'm : ' + pad(secs) + 's';
};

export const isItemWithinSchedule = (item: any, nowMs = Date.now()): boolean => {
  if (!item || !item.is_active) return false;
  if (item.product_type === 'avatar_pack' || item.product_type === 'single_avatar') return false;
  if (item.available_from) {
    const startMs = new Date(item.available_from).getTime();
    if (!isNaN(startMs) && nowMs < startMs) return false;
  }
  if (item.available_until) {
    const endMs = new Date(item.available_until).getTime();
    if (!isNaN(endMs) && nowMs >= endMs) {
      if (item.expiry_action === 'revert_price') return true;
      return false;
    }
  }
  return true;
};

export const isPackWithinSchedule = (pk: any, nowMs = Date.now()): boolean => {
  if (!pk || pk.is_active === false || !pk.in_store) return false;
  if (pk.available_from) {
    const startMs = new Date(pk.available_from).getTime();
    if (!isNaN(startMs) && nowMs < startMs) return false;
  }
  if (pk.available_until) {
    const endMs = new Date(pk.available_until).getTime();
    if (!isNaN(endMs) && nowMs >= endMs && pk.expiry_action === 'send_to_draft') {
      return false;
    }
  }
  return true;
};

export const resolveEffectiveStoreProduct = (rawProd: any, nowMs = Date.now()): any => {
  if (!rawProd) return rawProd;
  const endMs = rawProd.available_until ? new Date(rawProd.available_until).getTime() : null;
  const hasEnded = Boolean(endMs && !isNaN(endMs) && nowMs >= endMs);
  if (!hasEnded || rawProd.expiry_action !== 'revert_price') {
    return { ...rawProd, hasActiveCountdown: Boolean(endMs && !isNaN(endMs) && nowMs < endMs) };
  }
  const regPrice = Number(rawProd.normal_price_dollars || rawProd.listed_price_dollars || 0);
  const safePrice = Math.max(0.01, regPrice);
  const maxPoolDollars = Number(((safePrice * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
  const existingSplits: any[] = Array.isArray(rawProd.creator_splits) ? rawProd.creator_splits : [];
  const postMode = rawProd.post_expiry_pool_mode;
  const hasCustomPostPool =
    (postMode === 'flat' || postMode === 'percent') &&
    rawProd.post_expiry_pool_value !== null &&
    rawProd.post_expiry_pool_value !== undefined;
  let nextSplits = existingSplits.map(s => ({ ...s }));
  let nextBountyDollars = Number(rawProd.commission_bounty_dollars || 0);
  let nextCommPct = Number(rawProd.commission_percent || rawProd.commission_percentage || 0);
  if (hasCustomPostPool) {
    const rawPoolVal = Math.max(0, Number(rawProd.post_expiry_pool_value || 0));
    const targetPoolDollars =
      postMode === 'percent'
        ? Math.min(
            maxPoolDollars,
            Number(((safePrice * Math.min(MAX_CREATOR_POOL_PERCENT, rawPoolVal)) / 100).toFixed(2))
          )
        : Math.min(maxPoolDollars, rawPoolVal);
    nextBountyDollars = targetPoolDollars;
    nextCommPct = Number(((targetPoolDollars / safePrice) * 100).toFixed(2));
    if (nextSplits.length > 0) {
      const oldSum = nextSplits.reduce((s, r) => s + Math.max(0, Number(r.dollars || 0)), 0);
      nextSplits = nextSplits.map((r, idx) => {
        const shareRatio =
          oldSum > 0 ? Math.max(0, Number(r.dollars || 0)) / oldSum : 1 / nextSplits.length;
        const d =
          idx === 0 && nextSplits.length === 1
            ? targetPoolDollars
            : Number((targetPoolDollars * shareRatio).toFixed(2));
        return { ...r, dollars: d, percent: Number(((d / safePrice) * 100).toFixed(2)) };
      });
    }
  } else if (rawProd.commission_mode === 'percent' && nextSplits.length > 0) {
    nextSplits = nextSplits.map(r => {
      const pct = Math.max(0, Number(r.percent || 0));
      return { ...r, percent: pct, dollars: Number(((safePrice * pct) / 100).toFixed(2)) };
    });
    nextBountyDollars = Math.min(
      maxPoolDollars,
      Number(nextSplits.reduce((s, r) => s + r.dollars, 0).toFixed(2))
    );
    nextCommPct = Number(((nextBountyDollars / safePrice) * 100).toFixed(2));
  }
  return {
    ...rawProd,
    listed_price_dollars: regPrice,
    monthly_plus_price_dollars: rawProd.monthly_plus_price_dollars,
    plus_price_dollars: rawProd.plus_price_dollars,
    normal_price_dollars: null,
    available_until: null,
    hasActiveCountdown: false,
    wasRevertedFromSale: true,
    commission_mode: hasCustomPostPool ? postMode : rawProd.commission_mode,
    commission_bounty_dollars: nextBountyDollars,
    commission_percent: nextCommPct,
    commission_percentage: nextCommPct,
    creator_splits: nextSplits
  };
};

export type ViewerBillingTier = 'free' | 'month' | 'year';

export const resolveViewerBillingTier = (prof?: any): ViewerBillingTier => {
  if (!prof || !prof.is_premium) return 'free';
  const rawInterval = String(prof.billing_interval || '').trim().toLowerCase();
  if (rawInterval === 'year' || rawInterval === 'annual' || rawInterval === 'yearly') {
    return 'year';
  }
  if (rawInterval === 'month' || rawInterval === 'monthly') {
    return 'month';
  }
  const rawPlan = String(prof.subscription_plan || prof.referred_plan || '')
    .trim()
    .toLowerCase();
  if (
    rawPlan === 'annual' ||
    rawPlan === 'yearly' ||
    rawPlan === 'starter_bundle' ||
    rawPlan === 'starter'
  ) {
    return 'year';
  }
  if (prof.premium_until) {
    const endMs = new Date(prof.premium_until).getTime();
    if (!isNaN(endMs) && endMs - Date.now() > 45 * 24 * 60 * 60 * 1000) {
      return 'year';
    }
  }
  return 'month';
};

// Resolves 3-Tier Pricing cleanly: Visitor ($24.99) -> Monthly PLUS ($15.99) -> Annual VIP ($9.99)
export const resolveProductViewerPricing = (
  prod: any,
  isPlusSubscriber: boolean,
  billingInterval?: string | null
): {
  effectivePrice: number;
  strikethroughPrice: number | null;
  configuredPlusPrice: number | null;
  configuredMonthlyPlusPrice: number | null;
  configuredAnnualPlusPrice: number | null;
  viewerTier: ViewerBillingTier;
  isPlusVipDiscountActive: boolean;
  isPlusCosmeticUpgradeOnly: boolean;
  discountPct: number;
  annualSavingsOverMonthly: number;
} => {
  const visitorPrice = Math.max(0, Number(prod?.listed_price_dollars || 0));
  const normalPrice = Number(prod?.normal_price_dollars || 0);
  const isBundle = prod?.product_type === 'bundle';
  const isBundleWithSub = isBundle && prod?.include_1yr_sub !== false;

  const normInt = String(billingInterval || '').trim().toLowerCase();
  const viewerTier: ViewerBillingTier = !isPlusSubscriber
    ? 'free'
    : normInt === 'month' || normInt === 'monthly'
    ? 'month'
    : 'year';

  let configuredAnnual: number | null = null;
  if (
    prod?.plus_price_dollars !== null &&
    prod?.plus_price_dollars !== undefined &&
    Number(prod.plus_price_dollars) > 0
  ) {
    configuredAnnual = Number(prod.plus_price_dollars);
  } else if (isBundleWithSub && visitorPrice > 0) {
    configuredAnnual = prod?.is_flagship_bundle || visitorPrice >= 30 ? 14.99 : 9.99;
  } else if (prod?.product_type === 'single_skin' && visitorPrice >= 2.99) {
    configuredAnnual = Math.max(0.99, Number((visitorPrice - 1).toFixed(2)));
  }

  let configuredMonthly: number | null = configuredAnnual;
  if (isBundle) {
    if (
      prod?.monthly_plus_price_dollars !== null &&
      prod?.monthly_plus_price_dollars !== undefined &&
      Number(prod.monthly_plus_price_dollars) > 0
    ) {
      configuredMonthly = Number(prod.monthly_plus_price_dollars);
    } else if (visitorPrice > 0) {
      configuredMonthly = prod?.is_flagship_bundle || visitorPrice >= 30 ? 22.99 : 15.99;
    }
  }

  const activeMemberPrice =
    viewerTier === 'year'
      ? configuredAnnual
      : viewerTier === 'month'
      ? configuredMonthly
      : null;

  const annualSavingsOverMonthly =
    configuredAnnual !== null &&
    configuredMonthly !== null &&
    configuredMonthly > configuredAnnual
      ? Number((configuredMonthly - configuredAnnual).toFixed(2))
      : 0;

  if (
    isPlusSubscriber &&
    activeMemberPrice !== null &&
    activeMemberPrice > 0 &&
    activeMemberPrice < visitorPrice
  ) {
    const strike = Math.max(visitorPrice, normalPrice);
    const pct = strike > 0 ? Math.round(((strike - activeMemberPrice) / strike) * 100) : 0;
    return {
      effectivePrice: activeMemberPrice,
      strikethroughPrice: strike,
      configuredPlusPrice: configuredAnnual,
      configuredMonthlyPlusPrice: configuredMonthly,
      configuredAnnualPlusPrice: configuredAnnual,
      viewerTier,
      isPlusVipDiscountActive: true,
      isPlusCosmeticUpgradeOnly: isBundleWithSub,
      discountPct: pct,
      annualSavingsOverMonthly
    };
  }

  const hasRegDiscount = normalPrice > visitorPrice && normalPrice > 0;
  const regPct = hasRegDiscount
    ? Math.round(((normalPrice - visitorPrice) / normalPrice) * 100)
    : 0;

  return {
    effectivePrice: visitorPrice,
    strikethroughPrice: hasRegDiscount ? normalPrice : null,
    configuredPlusPrice:
      configuredAnnual !== null && configuredAnnual < visitorPrice ? configuredAnnual : null,
    configuredMonthlyPlusPrice:
      configuredMonthly !== null && configuredMonthly < visitorPrice ? configuredMonthly : null,
    configuredAnnualPlusPrice:
      configuredAnnual !== null && configuredAnnual < visitorPrice ? configuredAnnual : null,
    viewerTier: 'free',
    isPlusVipDiscountActive: false,
    isPlusCosmeticUpgradeOnly: false,
    discountPct: regPct,
    annualSavingsOverMonthly
  };
};

type StoreFilterCategory = 'all' | 'bundles' | 'boosters' | 'skins' | 'free';

const normalizeStoreCategory = (raw?: string | null): StoreFilterCategory => {
  if (raw === 'avatars') return 'bundles';
  if (
    raw === 'all' ||
    raw === 'bundles' ||
    raw === 'boosters' ||
    raw === 'skins' ||
    raw === 'free'
  ) {
    return raw;
  }
  return 'all';
};

interface InAppStoreSectionProps {
  onLoginClick?: () => void;
  onNavigate?: (dest: any) => void;
}

const INITIAL_GRID_LIMIT = 6;

export const InAppStoreSection: React.FC<InAppStoreSectionProps> = ({
  onLoginClick,
  onNavigate
}) => {
  const { seriesList = [], cardSkins = [], vaultAvatars = [] } = useSeriesData();
  const [storeProducts, setStoreProducts] = useState<any[]>([]);
  const [liveBoosterPacks, setLiveBoosterPacks] = useState<any[]>([]);
  const [creatorProfiles, setCreatorProfiles] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>([]);
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>([]);
  const [claimedStarterEditions, setClaimedStarterEditions] = useState<string[]>([]);
  const [purchasedProductIds, setPurchasedProductIds] = useState<string[]>([]);
  const [equippedSkinUrl, setEquippedSkinUrl] = useState<string>('');
  const [masterSignatures, setMasterSignatures] = useState<Record<string, string>>({});
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const [storeToast, setStoreToast] = useState<string | null>(null);

  const [alreadyOwnedProduct, setAlreadyOwnedProduct] = useState<any | null>(null);

  const isPlusSubscriber = Boolean(currentUser?.is_premium);
  const viewerBillingTier = useMemo(() => resolveViewerBillingTier(currentUser), [currentUser]);

  const [activeCategory, setActiveCategory] = useState<StoreFilterCategory>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const itemParam =
        params.get('item') || sessionStorage.getItem('am_pending_pack_inspect') || '';
      if (/^pack_/i.test(itemParam)) {
        return 'all';
      }
      const requestedCat = sessionStorage.getItem('am_open_store_category');
      if (requestedCat) {
        sessionStorage.removeItem('am_open_store_category');
        return normalizeStoreCategory(requestedCat);
      }
    }
    return 'all';
  });

  useEffect(() => {
    const requestedCat = sessionStorage.getItem('am_open_store_category');
    if (requestedCat) {
      sessionStorage.removeItem('am_open_store_category');
      setActiveCategory(normalizeStoreCategory(requestedCat));
      setShowAllGridItems(false);
    }
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [showAllGridItems, setShowAllGridItems] = useState(false);
  const [activeBundleIdx, setActiveBundleIdx] = useState(0);
  const [inspectedProduct, setInspectedProduct] = useState<any | null>(null);

  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());
  const syncedExpiredIdsRef = useRef<Set<string>>(new Set());
  const bundleCarouselRef = useRef<HTMLDivElement | null>(null);
  const processedSuccessRef = useRef<string | null>(null);
  const checkedLoyaltyRef = useRef<string | null>(null);

  useEffect(() => {
    const hasTimedItem =
      storeProducts.some(p => Boolean(p?.is_active && p?.available_until)) ||
      liveBoosterPacks.some(pk => Boolean(pk?.in_store && pk?.available_until));
    if (!hasTimedItem) return;
    const timer = window.setInterval(() => setLiveNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [storeProducts, liveBoosterPacks]);

  useEffect(() => {
    storeProducts.forEach(rawProd => {
      if (!rawProd?.is_active || !rawProd?.available_until) return;
      const endMs = new Date(rawProd.available_until).getTime();
      if (isNaN(endMs) || liveNowMs < endMs) return;
      const pid = String(rawProd.id);
      if (syncedExpiredIdsRef.current.has(pid)) return;
      syncedExpiredIdsRef.current.add(pid);
      if (rawProd.expiry_action === 'revert_price') {
        const reverted = resolveEffectiveStoreProduct(rawProd, liveNowMs);
        supabase
          .from('in_app_store_products')
          .update({
            listed_price_dollars: reverted.listed_price_dollars,
            normal_price_dollars: null,
            available_until: null,
            commission_mode: reverted.commission_mode,
            commission_bounty_dollars: reverted.commission_bounty_dollars,
            commission_percent: reverted.commission_percent,
            commission_percentage: reverted.commission_percentage,
            creator_splits: reverted.creator_splits
          })
          .eq('id', rawProd.id)
          .then(() => {});
        if (rawProd.product_type === 'bundle') {
          supabase
            .from('themed_annual_bundles')
            .update({
              price_dollars: reverted.listed_price_dollars,
              original_price_dollars: reverted.listed_price_dollars,
              available_until: null
            })
            .eq('title', rawProd.title)
            .then(() => {});
        }
      } else {
        supabase
          .from('in_app_store_products')
          .update({ is_active: false })
          .eq('id', rawProd.id)
          .then(() => {});
        if (rawProd.product_type === 'bundle') {
          supabase
            .from('themed_annual_bundles')
            .update({ is_active: false })
            .eq('title', rawProd.title)
            .then(() => {});
        }
      }
    });
  }, [storeProducts, liveNowMs]);

  useEffect(() => {
    captureInitialUrlParams();
  }, []);

  useEffect(() => {
    if (!inspectedProduct && !alreadyOwnedProduct) return;
    window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
    return () => {
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
    };
  }, [inspectedProduct, alreadyOwnedProduct]);

  const navigateToUserProfile = useCallback(() => {
    setAlreadyOwnedProduct(null);
    setInspectedProduct(null);
    if (onNavigate) {
      onNavigate({ action: 'profile' });
      return;
    }
    window.location.href = `${window.location.origin}/?view=profile`;
  }, [onNavigate]);

  const fetchStoreData = useCallback(async () => {
    const [
      { data: prodRows },
      { data: packRows },
      { data: sigRows },
      { data: creatorRows },
      {
        data: { user }
      }
    ] = await Promise.all([
      supabase
        .from('in_app_store_products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('trading_card_packs')
        .select('*')
        .eq('is_active', true)
        .eq('in_store', true)
        .order('created_at', { ascending: false }),
      supabase.from('creator_signatures').select('creator_name, signature_url'),
      supabase.from('series_creators').select('name, avatar_url'),
      supabase.auth.getUser()
    ]);

    if (creatorRows) {
      setCreatorProfiles(creatorRows);
    }

    if (packRows) {
      setLiveBoosterPacks(packRows);
    }

    if (prodRows) {
      setStoreProducts(prodRows);
      const params = new URLSearchParams(window.location.search);
      const targetItem =
        params.get('item') ||
        sessionStorage.getItem('am_target_store_item') ||
        sessionStorage.getItem('am_pending_store_item_inspect');

      if (targetItem) {
        if (/^pack_/i.test(targetItem)) {
          sessionStorage.setItem('am_pending_pack_inspect', targetItem);
          sessionStorage.removeItem('am_target_store_item');
          sessionStorage.removeItem('am_pending_store_item_inspect');
          setActiveCategory(prev =>
            prev === 'all' || prev === 'boosters' ? prev : 'boosters'
          );
        } else {
          const matchedPackBySlug = (packRows || []).find(
            (pk: any) =>
              (pk.slug && String(pk.slug).toLowerCase() === targetItem.toLowerCase()) ||
              String(pk.id).toLowerCase() === targetItem.toLowerCase()
          );
          sessionStorage.removeItem('am_target_store_item');
          sessionStorage.removeItem('am_pending_store_item_inspect');

          if (matchedPackBySlug) {
            sessionStorage.setItem('am_pending_pack_inspect', `pack_${matchedPackBySlug.id}`);
            setActiveCategory(prev =>
              prev === 'all' || prev === 'boosters' ? prev : 'boosters'
            );
          } else {
            const matched = prodRows.find(
              (p: any) => p.slug === targetItem || String(p.id) === targetItem
            );
            if (matched && isItemWithinSchedule(matched)) {
              setInspectedProduct(matched);
            } else if (matched) {
              setStoreToast(`⏰ "${matched.title}" is no longer available.`);
            }
          }
        }
      }
    }

    if (sigRows) {
      const map: Record<string, string> = {};
      sigRows.forEach((r: any) => {
        if (r.creator_name && r.signature_url) {
          map[r.creator_name.trim()] = r.signature_url;
        }
      });
      setMasterSignatures(map);
    }

    if (user) {
      const [{ data: prof }, { data: ledgerRows }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('store_payout_ledger')
          .select('product_id')
          .eq('user_id', user.id)
      ]);

      if (ledgerRows) {
        setPurchasedProductIds(
          Array.from(
            new Set(ledgerRows.map((r: any) => String(r.product_id || '')).filter(Boolean))
          )
        );
      }

      if (prof) {
        setCurrentUser(prof);
        const currentEquipped = prof.card_skin || '';
        setEquippedSkinUrl(currentEquipped);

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
          Array.from(new Set([...dbSkins, ...localSkins, currentEquipped].filter(Boolean)))
        );

        const dbAvs: string[] = Array.isArray(prof.unlocked_avatars)
          ? prof.unlocked_avatars.map(String)
          : [];
        setUnlockedAvatars(dbAvs);

        const dbEditions: string[] = Array.isArray(prof.claimed_starter_editions)
          ? prof.claimed_starter_editions.map((x: any) => String(x || '').trim().toLowerCase()).filter(Boolean)
          : [];
        setClaimedStarterEditions(dbEditions);

        // Background check for 3-Month / 6-Month / 7-Day Pre-Renewal Loyalty Hype Box Drops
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
    }
  }, []);

  useEffect(() => {
    fetchStoreData();
    window.addEventListener('profileUpdated', fetchStoreData);
    window.addEventListener('vaultUpdated', fetchStoreData);
    window.addEventListener('storeCatalogUpdated', fetchStoreData);
    window.addEventListener('tradingCardPacksUpdated', fetchStoreData);
    return () => {
      window.removeEventListener('profileUpdated', fetchStoreData);
      window.removeEventListener('vaultUpdated', fetchStoreData);
      window.removeEventListener('storeCatalogUpdated', fetchStoreData);
      window.removeEventListener('tradingCardPacksUpdated', fetchStoreData);
    };
  }, [fetchStoreData]);

  const isProductOwnedByUser = useCallback(
    (prod: any): boolean => {
      if (!prod || !currentUser) return false;

      if (purchasedProductIds.includes(String(prod.id))) return true;

      if (prod.is_starter_bundle) {
        const edKey = String(prod.starter_edition_key || 'starter_v1').trim().toLowerCase();
        if (claimedStarterEditions.includes(edKey)) return true;
      }

      const skinIds: string[] = Array.isArray(prod.card_skin_ids)
        ? prod.card_skin_ids.filter(Boolean).map(String)
        : [];
      const prodSkins = skinIds
        .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
        .filter(Boolean);
      const avatars: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean).map(String)
        : [];

      const hasAllSkins =
        skinIds.length > 0 &&
        skinIds.every((id, idx) => {
          const skinObj = prodSkins[idx];
          return (
            unlockedSkins.includes(String(id)) ||
            (skinObj?.image_url && unlockedSkins.includes(String(skinObj.image_url))) ||
            (skinObj?.image_url && equippedSkinUrl === skinObj.image_url)
          );
        });

      const hasAllAvatars =
        avatars.length > 0 && avatars.every(url => unlockedAvatars.includes(String(url)));

      if (prod.product_type === 'bundle') {
        if (skinIds.length > 0 && avatars.length > 0) return hasAllSkins && hasAllAvatars;
        if (skinIds.length > 0) return hasAllSkins;
        if (avatars.length > 0) return hasAllAvatars;
      }

      if (skinIds.length > 0 && hasAllSkins) return true;
      if (avatars.length > 0 && hasAllAvatars) return true;

      return false;
    },
    [
      currentUser,
      purchasedProductIds,
      claimedStarterEditions,
      cardSkins,
      unlockedSkins,
      unlockedAvatars,
      equippedSkinUrl
    ]
  );
  // Grant unlocked items & ensure store_payout_ledger row exists (syncs cleanly with stripe-webhook!)
  const grantStoreProductToUser = useCallback(
    async (
      prod: any,
      userId: string,
      prof: any,
      recordLedger = true,
      isPlusCosmeticUpgrade = false,
      stripeSessionId?: string | null
    ) => {
      const { data: existingPurchase } = await supabase
        .from('store_payout_ledger')
        .select('id')
        .eq('user_id', userId)
        .eq('product_id', String(prod.id))
        .limit(1)
        .maybeSingle();

      const skinIds: string[] = Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : [];
      const resolvedSkins = skinIds
        .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
        .filter(Boolean);
      const skinUrls = resolvedSkins.map((s: any) => s.image_url).filter(Boolean);

      const existingSkins: string[] = Array.isArray(prof.unlocked_skins)
        ? prof.unlocked_skins.map(String)
        : [];
      const nextSkins = Array.from(
        new Set([...existingSkins, ...skinIds.map(String), ...skinUrls].filter(Boolean))
      );

      const existingAvatars: string[] = Array.isArray(prof.unlocked_avatars)
        ? prof.unlocked_avatars.map(String)
        : [];
      const prodAvatars: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      const nextAvatars = Array.from(new Set([...existingAvatars, ...prodAvatars]));

      const existingAutographs: string[] = Array.isArray(prof.unlocked_autographs)
        ? prof.unlocked_autographs.map(String)
        : [];
      const explicitAutographs: string[] = Array.isArray(prod.autograph_creators)
        ? prod.autograph_creators.filter(Boolean)
        : [];
      const stampedAutographs: string[] = resolvedSkins.flatMap((s: any) =>
        Array.isArray(s?.signature_stamps)
          ? s.signature_stamps
              .map((st: any) => String(st?.creator_name || '').trim())
              .filter(Boolean)
          : []
      );
      const fallbackBundleAutographs: string[] =
        explicitAutographs.length === 0 &&
        stampedAutographs.length === 0 &&
        prod.product_type === 'bundle'
          ? (Array.isArray(prod.commission_creators) ? prod.commission_creators : []).filter(
              (cName: string) =>
                Object.keys(masterSignatures).some(sigName => doCreatorNamesMatch(cName, sigName))
            )
          : [];
      const prodAutographs = Array.from(
        new Set(
          [...explicitAutographs, ...stampedAutographs, ...fallbackBundleAutographs].filter(Boolean)
        )
      );
      const canonicalAutographs = prodAutographs.flatMap(cName => {
        const matchedMaster = Object.keys(masterSignatures).find(k =>
          doCreatorNamesMatch(cName, k)
        );
        return matchedMaster ? [cName, matchedMaster] : [cName];
      });
      const nextAutographs = Array.from(new Set([...existingAutographs, ...canonicalAutographs]));

      if (canonicalAutographs.length > 0) {
        const { data: existingLogs } = await supabase
          .from('bingo_signatures_log')
          .select('creator_name')
          .eq('user_id', userId);

        for (const cName of Array.from(new Set(canonicalAutographs))) {
          const alreadyLogged = (existingLogs || []).some((row: any) =>
            doCreatorNamesMatch(row.creator_name, cName)
          );
          if (!alreadyLogged) {
            await supabase.from('bingo_signatures_log').insert([
              {
                user_id: userId,
                creator_name: cName,
                event_name: prod.title || 'Annual Collector Bundle',
                signature_type: 'Standard'
              }
            ]);
          }
        }
      }

      try {
        if (canonicalAutographs.length > 0) {
          const savedHunts = JSON.parse(localStorage.getItem('am_bingo_hunts') || '[]');
          localStorage.setItem(
            'am_bingo_hunts',
            JSON.stringify(Array.from(new Set([...savedHunts, ...canonicalAutographs])))
          );
        }
        localStorage.setItem(`am_unlocked_skins_${userId}`, JSON.stringify(nextSkins));
      } catch {
        // ignore
      }

      const bonusVaulted = Number(prod.bonus_vaulted_hypes || 0);
      const currentVaulted = Number(prof.vaulted_hypes || 0);
      const nextVaulted = existingPurchase ? currentVaulted : currentVaulted + bonusVaulted;

      const existingStarterEds: string[] = Array.isArray(prof.claimed_starter_editions)
        ? prof.claimed_starter_editions.map((x: any) => String(x || '').trim().toLowerCase()).filter(Boolean)
        : [];
      const editionKey = prod.is_starter_bundle
        ? String(prod.starter_edition_key || 'starter_v1').trim().toLowerCase()
        : '';
      const nextStarterEds = editionKey
        ? Array.from(new Set([...existingStarterEds, editionKey]))
        : existingStarterEds;

      const patch: Record<string, any> = {
        unlocked_skins: nextSkins,
        unlocked_avatars: nextAvatars,
        unlocked_autographs: nextAutographs,
        vaulted_hypes: nextVaulted,
        ...(editionKey ? { claimed_starter_editions: nextStarterEds } : {})
      };

      // Only extend 1-Year PLUS pass when NOT bought as a PLUS VIP Cosmetics-Only Upgrade!
      if (prod.include_1yr_sub && !isPlusCosmeticUpgrade) {
        patch.is_premium = true;
        patch.billing_interval = 'year';
        patch.subscription_plan = prod.is_starter_bundle ? 'starter_bundle' : 'annual';
        if (!prof.subscription_started_at) {
          patch.subscription_started_at = new Date().toISOString();
        }
        if (!existingPurchase) {
          const now = new Date();
          const baseDate =
            prof.premium_until && new Date(prof.premium_until) > now
              ? new Date(prof.premium_until)
              : now;
          patch.premium_until = new Date(
            baseDate.getTime() + 365 * 24 * 60 * 60 * 1000
          ).toISOString();
        }
        const currentActive = Number(prof.hypes_remaining ?? prof.super_hypes_left ?? 3);
        const toppedActive = Math.min(10, Math.max(3, currentActive));
        patch.hypes_remaining = toppedActive;
        patch.super_hypes_left = toppedActive;
      }

      if (skinUrls[0] && !prof.card_skin) {
        patch.card_skin = skinUrls[0];
        setEquippedSkinUrl(skinUrls[0]);
      }
      if (prodAvatars[0] && !prof.avatar_url) {
        patch.avatar_url = prodAvatars[0];
      }

      const { error: updateErr } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', userId);

      if (updateErr) {
        const fallbackPatch: Record<string, any> = {
          unlocked_skins: nextSkins,
          unlocked_avatars: nextAvatars,
          vaulted_hypes: nextVaulted
        };
        if (prod.include_1yr_sub && !isPlusCosmeticUpgrade) {
          fallbackPatch.is_premium = true;
          fallbackPatch.hypes_remaining = patch.hypes_remaining;
          fallbackPatch.super_hypes_left = patch.super_hypes_left;
        }
        if (skinUrls[0] && !prof.card_skin) fallbackPatch.card_skin = skinUrls[0];
        if (prodAvatars[0] && !prof.avatar_url) fallbackPatch.avatar_url = prodAvatars[0];
        await supabase.from('profiles').update(fallbackPatch).eq('id', userId);
      }

      if (!existingPurchase && prod.booster_pack_id) {
        const promoTag = `bundle_pack_${prod.id}_${userId}`;
        const { data: existingPackDrop } = await supabase
          .from('user_hype_box_inbox')
          .select('id')
          .eq('user_id', userId)
          .filter('box_snapshot->>promo_tag', 'eq', promoTag)
          .limit(1)
          .maybeSingle();

        if (!existingPackDrop) {
          await supabase.from('user_hype_box_inbox').insert([
            {
              user_id: userId,
              title: `🎁 ${prod.title} Booster Pack`,
              sender_message: `Included with your ${prod.title} bundle! Unseal to rip your Booster Pack.`,
              box_skin: 'creator',
              status: 'unopened',
              box_snapshot: {
                title: `🎁 ${prod.title} Booster Pack`,
                box_skin: 'creator',
                fixed_booster_pack_id: prod.booster_pack_id,
                random_rolls_count: 0,
                promo_tag: promoTag
              }
            }
          ]);
          window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
        }
      }

      if (
        typeof window !== 'undefined' &&
        window.location.search.includes('store_product_success')
      ) {
        window.history.replaceState({}, '', '/?view=shop');
      }

      if (editionKey) {
        setClaimedStarterEditions(nextStarterEds);
      }

      if (existingPurchase) {
        setPurchasedProductIds(prev => Array.from(new Set([...prev, String(prod.id)])));
        setUnlockedSkins(nextSkins);
        setUnlockedAvatars(nextAvatars);
        setStoreToast(
          `🎉 Unlocked "${prod.title}"! ${
            bonusVaulted > 0 ? `+${bonusVaulted} Vaulted Hypes & ` : ''
          }Your new items & autographs are ready in your Profile & Series Pages!`
        );
        window.dispatchEvent(new Event('profileUpdated'));
        window.dispatchEvent(new Event('bingoUpdated'));
        return;
      }

      const profTier = resolveViewerBillingTier(prof);
      const viewerPricing = resolveProductViewerPricing(
        prod,
        Boolean(prof?.is_premium) || isPlusCosmeticUpgrade,
        profTier === 'free' && isPlusCosmeticUpgrade ? 'month' : profTier
      );
      const gross = Math.max(0, viewerPricing.effectivePrice);

      if (recordLedger && gross > 0) {
        const stripeFee = Number((gross * 0.029 + 0.3).toFixed(2));
        const maxPoolDollars = Number(((gross * MAX_CREATOR_POOL_PERCENT) / 100).toFixed(2));
        const regListed = Math.max(0.01, Number(prod.listed_price_dollars || gross));
        const flatScaleRatio =
          viewerPricing.isPlusVipDiscountActive && gross < regListed
            ? gross / regListed
            : 1;

        const savedSplits: any[] = Array.isArray(prod.creator_splits)
          ? prod.creator_splits
          : [];
        const commCreators: string[] =
          savedSplits.length > 0
            ? savedSplits.map(s => s.creator_name).filter(Boolean)
            : Array.isArray(prod.commission_creators)
            ? prod.commission_creators.filter(Boolean)
            : [];

        const rawBounty =
          prod.commission_mode === 'percent'
            ? (gross * Number(prod.commission_percent || prod.commission_percentage || 0)) / 100
            : Number(prod.commission_bounty_dollars ?? 0) * flatScaleRatio;

        const creatorBounty = Math.min(
          maxPoolDollars,
          commCreators.length > 0 ? Number(rawBounty.toFixed(2)) : 0
        );
        const devAllocation = Number(((gross * DEV_CUT_PERCENT) / 100).toFixed(2));
        const netSatAm = Math.max(
          0,
          Number((gross - stripeFee - creatorBounty - devAllocation).toFixed(2))
        );

        await supabase.from('store_payout_ledger').insert([
          {
            ...(stripeSessionId ? { stripe_session_id: stripeSessionId } : {}),
            user_id: userId,
            user_email: prof.email || null,
            product_id: String(prod.id),
            product_title: viewerPricing.isPlusCosmeticUpgradeOnly
              ? `${prod.title} (PLUS VIP Cosmetics Upgrade)`
              : prod.title,
            product_type: prod.product_type || 'bundle',
            commission_mode: prod.commission_mode || 'flat',
            gross_amount_dollars: gross,
            stripe_fee_dollars: stripeFee,
            creator_bounty_dollars: creatorBounty,
            creator_names: commCreators,
            creator_splits: savedSplits,
            dev_allocation_dollars: devAllocation,
            net_saturday_am_dollars: netSatAm,
            status: 'completed'
          }
        ]);
      }

      setPurchasedProductIds(prev => Array.from(new Set([...prev, String(prod.id)])));
      setUnlockedSkins(nextSkins);
      setUnlockedAvatars(nextAvatars);
      setStoreToast(
        `🎉 Unlocked "${prod.title}"! ${
          bonusVaulted > 0 ? `+${bonusVaulted} Vaulted Hypes & ` : ''
        }Your new items are ready in your Profile Loadout!`
      );
      window.dispatchEvent(new Event('profileUpdated'));
      window.dispatchEvent(new Event('bingoUpdated'));
    },
    [cardSkins, masterSignatures]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const successProdId =
      params.get('store_product_success') ||
      sessionStorage.getItem('am_pending_store_product_success');
    const isPlusCosmeticParam =
      params.get('plus_cosmetic_upgrade') === '1' ||
      sessionStorage.getItem('am_pending_plus_cosmetic_upgrade') === '1';
    const stripeSessId =
      params.get('session_id') || sessionStorage.getItem('am_pending_store_session_id');

    if (!successProdId || storeProducts.length === 0) return;
    if (processedSuccessRef.current === successProdId) return;

    const matchedProd =
      successProdId === 'latest'
        ? storeProducts.find((p: any) => p.product_type === 'bundle') || storeProducts[0]
        : storeProducts.find(
            (p: any) =>
              String(p.id) === successProdId ||
              String(p.slug) === successProdId ||
              String(p.id).startsWith(successProdId.slice(0, 8))
          );

    if (!matchedProd) return;
    processedSuccessRef.current = successProdId;
    sessionStorage.removeItem('am_pending_store_product_success');
    sessionStorage.removeItem('am_pending_plus_cosmetic_upgrade');
    sessionStorage.removeItem('am_pending_store_session_id');

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (prof) {
        await grantStoreProductToUser(
          matchedProd,
          user.id,
          prof,
          true,
          isPlusCosmeticParam,
          stripeSessId
        );
      }
    });
  }, [storeProducts, grantStoreProductToUser]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return storeProducts
      .filter(p => {
        if (p.product_type === 'avatar_pack' || p.product_type === 'single_avatar') return false;
        if (!p.is_active || !isItemWithinSchedule(p, liveNowMs)) return false;
        if (q) {
          const matchTitle = String(p.title || '').toLowerCase().includes(q);
          const matchDesc = String(p.description || '').toLowerCase().includes(q);
          const matchBadge = String(p.promo_badge || '').toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchBadge) return false;
        }
        return true;
      })
      .map(p => resolveEffectiveStoreProduct(p, liveNowMs));
  }, [storeProducts, searchQuery, liveNowMs]);

  const visibleLivePacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveBoosterPacks.filter(pk => {
      if (!isPackWithinSchedule(pk, liveNowMs)) return false;
      if (q) {
        const matchTitle = String(pk.title || '').toLowerCase().includes(q);
        const matchSet = String(pk.set_name || '').toLowerCase().includes(q);
        const matchDesc = String(pk.description || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSet && !matchDesc) return false;
      }
      return true;
    });
  }, [liveBoosterPacks, searchQuery, liveNowMs]);

  // Sort unowned bundles ahead of owned bundles (and prioritize unowned Starter Bundle first!)
  const bundlesList = useMemo(() => {
    if (activeCategory === 'boosters' || activeCategory === 'skins') return [];
    const list = visibleProducts.filter(p => {
      if (p.product_type !== 'bundle') return false;
      if (activeCategory === 'free' && Number(p.listed_price_dollars || 0) > 0) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const aOwned = isProductOwnedByUser(a) ? 1 : 0;
      const bOwned = isProductOwnedByUser(b) ? 1 : 0;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const aStarter = Boolean(a.is_starter_bundle) ? 1 : 0;
      const bStarter = Boolean(b.is_starter_bundle) ? 1 : 0;
      return bStarter - aStarter;
    });
  }, [visibleProducts, activeCategory, isProductOwnedByUser]);

  const singleItemsList = useMemo(() => {
    if (activeCategory === 'bundles' || activeCategory === 'boosters') return [];
    const list = visibleProducts.filter(p => {
      if (p.product_type === 'bundle') return false;
      if (activeCategory === 'skins' && p.product_type !== 'single_skin') return false;
      if (activeCategory === 'free' && Number(p.listed_price_dollars || 0) > 0) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const aOwned = isProductOwnedByUser(a) ? 1 : 0;
      const bOwned = isProductOwnedByUser(b) ? 1 : 0;
      return aOwned - bOwned;
    });
  }, [visibleProducts, activeCategory, isProductOwnedByUser]);

  const displayedGridItems = useMemo(() => {
    if (showAllGridItems) return singleItemsList;
    return singleItemsList.slice(0, INITIAL_GRID_LIMIT);
  }, [singleItemsList, showAllGridItems]);

  const scrollBundleCarouselTo = (index: number) => {
    if (!bundleCarouselRef.current || bundlesList.length === 0) return;
    const bounded = Math.max(0, Math.min(bundlesList.length - 1, index));
    setActiveBundleIdx(bounded);
    const container = bundleCarouselRef.current;
    const child = container.children[bounded] as HTMLElement | undefined;
    if (child) {
      container.scrollTo({
        left: child.offsetLeft - container.offsetLeft,
        behavior: 'smooth'
      });
    }
  };

  const handleCarouselScroll = () => {
    if (!bundleCarouselRef.current) return;
    const container = bundleCarouselRef.current;
    const idx = Math.round(container.scrollLeft / Math.max(1, container.clientWidth * 0.85));
    setActiveBundleIdx(Math.max(0, Math.min(bundlesList.length - 1, idx)));
  };

  const handleUnlockOrClaimProduct = async (rawClickedProd: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const clickNow = Date.now();
    if (!isItemWithinSchedule(rawClickedProd, clickNow)) {
      setInspectedProduct(null);
      setStoreToast(
        '⏳ "' +
          (rawClickedProd?.title || 'This drop') +
          '" just entered the Saturday AM Vault! Stay tuned for future reruns.'
      );
      fetchStoreData();
      return;
    }
    const prod = resolveEffectiveStoreProduct(rawClickedProd, clickNow);
    const {
      data: { user }
    } = await supabase.auth.getUser();
    const activeUserId = currentUser?.id || user?.id;
    if (!activeUserId) {
      if (onLoginClick) onLoginClick();
      return;
    }

    if (isProductOwnedByUser(prod)) {
      setInspectedProduct(null);
      setAlreadyOwnedProduct(prod);
      return;
    }

    setLoadingActionId(prod.id);
    try {
      const [{ data: existingLedger }, { data: freshProf }] = await Promise.all([
        supabase
          .from('store_payout_ledger')
          .select('id')
          .eq('user_id', activeUserId)
          .eq('product_id', String(prod.id))
          .limit(1)
          .maybeSingle(),
        supabase.from('profiles').select('*').eq('id', activeUserId).maybeSingle()
      ]);

      const dbUnlockedSkins: string[] = Array.isArray(freshProf?.unlocked_skins)
        ? freshProf.unlocked_skins.map(String)
        : [];
      const prodSkinIds: string[] = Array.isArray(prod.card_skin_ids)
        ? prod.card_skin_ids.filter(Boolean).map(String)
        : [];
      const alreadyHasSkinsInDb =
        prodSkinIds.length > 0 && prodSkinIds.every(id => dbUnlockedSkins.includes(id));

      const freshEditions: string[] = Array.isArray(freshProf?.claimed_starter_editions)
        ? freshProf.claimed_starter_editions.map((x: any) => String(x || '').trim().toLowerCase())
        : [];
      const alreadyClaimedStarterEd =
        Boolean(prod.is_starter_bundle) &&
        freshEditions.includes(String(prod.starter_edition_key || 'starter_v1').trim().toLowerCase());

      if (existingLedger || alreadyHasSkinsInDb || alreadyClaimedStarterEd) {
        setPurchasedProductIds(prev => Array.from(new Set([...prev, String(prod.id)])));
        setInspectedProduct(null);
        setAlreadyOwnedProduct(prod);
        return;
      }

      const freshTier = resolveViewerBillingTier(freshProf);
      const viewerPricing = resolveProductViewerPricing(
        prod,
        Boolean(freshProf?.is_premium),
        freshTier
      );
      const effectiveCheckoutPrice = viewerPricing.effectivePrice;

      if (effectiveCheckoutPrice <= 0) {
        if (freshProf) {
          await grantStoreProductToUser(prod, activeUserId, freshProf, false, false, null);
          setInspectedProduct(null);
        }
        return;
      }

      const returnUrl = `${window.location.origin}/?view=shop&store_product_success=${encodeURIComponent(
        prod.id
      )}`;

      const commCreators: string[] = Array.isArray(prod.commission_creators)
        ? prod.commission_creators.filter(Boolean)
        : [];
      const savedSplits: any[] = Array.isArray(prod.creator_splits)
        ? prod.creator_splits
        : [];
      const creatorBountyDollars =
        commCreators.length > 0 ? Number(prod.commission_bounty_dollars ?? 0) : 0;

      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          type: prod.product_type === 'bundle' ? 'themed_bundle' : 'store_item',
          productType: prod.product_type,
          plan:
            prod.include_1yr_sub && !viewerPricing.isPlusCosmeticUpgradeOnly
              ? 'annual'
              : undefined,
          billingCycle:
            prod.include_1yr_sub && !viewerPricing.isPlusCosmeticUpgradeOnly
              ? 'annual'
              : undefined,
          bundleId: prod.id,
          bundleTitle: prod.title,
          amountDollars: effectiveCheckoutPrice,
          amountCents: Math.round(effectiveCheckoutPrice * 100),
          creatorNames: commCreators,
          creatorSplits: savedSplits,
          commissionMode: prod.commission_mode || 'flat',
          commissionPercent: Number(prod.commission_percent || 0),
          splitEvenly: prod.split_evenly !== false,
          creatorBountyDollars,
          userId: activeUserId,
          userEmail: user?.email || currentUser?.email,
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
      alert('Unable to start checkout: ' + (err.message || 'Please try again.'));
    } finally {
      setLoadingActionId(null);
    }
  };

  const getSignatureUrlForCreator = (creatorName?: string) => {
    if (!creatorName) return '';
    for (const [k, url] of Object.entries(masterSignatures)) {
      if (url && doCreatorNamesMatch(creatorName, k)) return url;
    }
    return '';
  };

  const getSupportedCreatorsForProduct = useCallback(
    (prod: any): { name: string; avatarUrl: string }[] => {
      if (!prod || Number(prod.listed_price_dollars || 0) <= 0) return [];

      let rawNames: string[] = [];
      if (Array.isArray(prod.creator_splits) && prod.creator_splits.length > 0) {
        rawNames = prod.creator_splits
          .filter(
            (s: any) =>
              Number(s?.dollars ?? s?.amount_dollars ?? 0) > 0 ||
              Number(s?.percent ?? 0) > 0
          )
          .map((s: any) => String(s?.creator_name || s?.name || '').trim())
          .filter(Boolean);
      } else if (
        (Number(prod.commission_bounty_dollars || 0) > 0 ||
          Number(prod.commission_percent || prod.commission_percentage || 0) > 0) &&
        Array.isArray(prod.commission_creators)
      ) {
        rawNames = prod.commission_creators
          .map((c: any) => String(c || '').trim())
          .filter(Boolean);
      }

      if (rawNames.length === 0) return [];

      const uniqueNames: string[] = [];
      rawNames.forEach(cName => {
        if (!uniqueNames.some(existing => doCreatorNamesMatch(existing, cName))) {
          uniqueNames.push(cName);
        }
      });

      return uniqueNames.map(cName => {
        const matchedCr = creatorProfiles.find(
          (cr: any) =>
            cr?.avatar_url &&
            cr.avatar_url !== 'null' &&
            doCreatorNamesMatch(cName, cr.name)
        );
        let avatarUrl = matchedCr?.avatar_url || '';

        if (!avatarUrl) {
          for (const s of seriesList) {
            const nestedCr = Array.isArray(s?.creators)
              ? s.creators.find(
                  (nc: any) =>
                    nc?.avatar_url &&
                    nc.avatar_url !== 'null' &&
                    doCreatorNamesMatch(cName, nc.name)
                )
              : null;
            if (nestedCr?.avatar_url) {
              avatarUrl = nestedCr.avatar_url;
              break;
            }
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

  const renderCreatorSupportStrip = (prod: any, mode: 'compact' | 'full' = 'compact') => {
    const creators = getSupportedCreatorsForProduct(prod);
    if (creators.length === 0) return null;

    const namesText =
      creators.length === 1
        ? creators[0].name
        : creators.length === 2
        ? `${creators[0].name} & ${creators[1].name}`
        : `${creators.slice(0, -1).map(c => c.name).join(', ')} & ${
            creators[creators.length - 1].name
          }`;

    if (mode === 'full') {
      return (
        <div className="mt-2.5 bg-gradient-to-r from-emerald-950/45 via-zinc-950 to-black border border-emerald-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              {creators.slice(0, 4).map((cr, idx) =>
                cr.avatarUrl ? (
                  <img
                    key={idx}
                    src={cr.avatarUrl}
                    alt={cr.name}
                    className="w-6 h-6 rounded-full object-cover border border-[#fe9a00] bg-zinc-900 shadow"
                  />
                ) : (
                  <div
                    key={idx}
                    className="w-6 h-6 rounded-full border border-[#fe9a00] bg-zinc-900 text-[#fe9a00] text-[9px] font-black flex items-center justify-center uppercase"
                  >
                    {cr.name.charAt(0)}
                  </div>
                )
              )}
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-300 truncate">
              This purchase directly supports{' '}
              <strong className="text-[#fe9a00] font-black">{namesText}</strong>
            </span>
          </div>
          <Heart className="w-3 h-3 text-emerald-400 fill-emerald-400 shrink-0" />
        </div>
      );
    }

    return (
      <div className="px-2.5 py-1.5 bg-gradient-to-r from-emerald-950/40 via-black to-zinc-950 border-t border-zinc-900 flex items-center gap-2">
        <div className="flex -space-x-1.5 shrink-0">
          {creators.slice(0, 3).map((cr, idx) =>
            cr.avatarUrl ? (
              <img
                key={idx}
                src={cr.avatarUrl}
                alt={cr.name}
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover border border-[#fe9a00] bg-zinc-900"
              />
            ) : (
              <div
                key={idx}
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-[#fe9a00] bg-zinc-900 text-[#fe9a00] text-[7px] font-black flex items-center justify-center uppercase"
              >
                {cr.name.charAt(0)}
              </div>
            )
          )}
        </div>
        <span className="text-[8px] sm:text-[9px] font-bold text-zinc-400 leading-tight line-clamp-1">
          Directly supports <strong className="text-[#fe9a00] font-black">{namesText}</strong>
        </span>
      </div>
    );
  };

  const renderOfferCountdownBanner = (
    item: any,
    variant: 'bundle' | 'grid' | 'modal' = 'grid'
  ) => {
    const timeStr = formatOfferCountdown(item?.available_until, liveNowMs);
    if (!timeStr) return null;
    const isFlashSale = item?.expiry_action === 'revert_price';
    if (variant === 'grid') {
      return (
        <div
          className={
            'w-full px-2.5 py-1.5 flex items-center justify-center gap-1.5 text-[8px] sm:text-[9px] font-black uppercase tracking-wider border-t ' +
            (isFlashSale
              ? 'bg-gradient-to-r from-amber-950 via-[#2b1700] to-amber-950 text-[#fe9a00] border-[#fe9a00]/50'
              : 'bg-gradient-to-r from-red-950 via-[#2a070b] to-amber-950 text-amber-200 border-red-500/50')
          }
        >
          <Clock
            className={
              'w-3 h-3 shrink-0 animate-pulse ' +
              (isFlashSale ? 'text-[#fe9a00]' : 'text-red-400')
            }
          />
          <span className="truncate tabular-nums">
            {isFlashSale ? '⚡ SALE ENDS: ' + timeStr : '⏳ LEAVING SHOP: ' + timeStr}
          </span>
        </div>
      );
    }
    if (variant === 'modal') {
      return (
        <div
          className={
            'rounded-2xl p-3.5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-lg ' +
            (isFlashSale
              ? 'bg-gradient-to-r from-amber-950/80 via-black to-amber-950/60 border-[#fe9a00]'
              : 'bg-gradient-to-r from-red-950/85 via-black to-amber-950/70 border-red-500/80')
          }
        >
          <div className="flex items-center gap-2.5">
            <Clock
              className={
                'w-5 h-5 shrink-0 animate-pulse ' +
                (isFlashSale ? 'text-[#fe9a00]' : 'text-red-400')
              }
            />
            <div>
              <div className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white">
                {isFlashSale
                  ? '⚡ Limited-Time Launch Price Active'
                  : '⏳ Limited Banner Drop • Entering the Vault Soon'}
              </div>
              <div className="text-[10px] font-bold text-zinc-300">
                {isFlashSale
                  ? isPlusSubscriber
                    ? 'Your PLUS Member VIP Discount stays active even after the visitor launch sale ends!'
                    : 'Returns to regular price automatically when the countdown hits zero!'
                  : 'Leaves the shop when the timer ends — future reruns are never guaranteed!'}
              </div>
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-black border border-[#fe9a00]/60 text-[#fe9a00] font-black italic text-sm sm:text-base tabular-nums shrink-0 text-center">
            {timeStr}
          </div>
        </div>
      );
    }
    return (
      <div
        className={
          'mb-4 rounded-2xl px-4 py-2.5 border flex flex-wrap items-center justify-between gap-2 shadow-md ' +
          (isFlashSale
            ? 'bg-gradient-to-r from-amber-950/85 via-black to-amber-950/85 border-[#fe9a00]/80'
            : 'bg-gradient-to-r from-red-950/85 via-black to-amber-950/80 border-red-500/70')
        }
      >
        <div className="flex items-center gap-2">
          <Clock
            className={
              'w-4 h-4 shrink-0 animate-pulse ' +
              (isFlashSale ? 'text-[#fe9a00]' : 'text-red-400')
            }
          />
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white">
            {isFlashSale
              ? '⚡ LAUNCH SALE ENDS IN:'
              : '⏳ LEAVING THE SHOP • ENTERING THE VAULT IN:'}
          </span>
        </div>
        <span className="text-xs sm:text-sm font-black italic text-[#fe9a00] tabular-nums">
          {timeStr}
        </span>
      </div>
    );
  };

  const renderStampedCardPreview = (skin: any, compact = false) => {
    const stamps: any[] = Array.isArray(skin?.signature_stamps) ? skin.signature_stamps : [];
    return (
      <div
        key={skin.id}
        className="relative w-full aspect-[1.58] rounded-xl sm:rounded-2xl overflow-hidden border-2 border-[#fe9a00]/80 bg-zinc-900 shadow-[0_10px_25px_rgba(0,0,0,0.85)] group/card transition-all duration-300 hover:border-white"
        style={{ containerType: 'inline-size' }}
      >
        <img
          src={skin.image_url}
          alt={skin.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
        />
        <div
          className="absolute inset-0 pointer-events-none z-10 mix-blend-overlay"
          style={{
            background:
              'linear-gradient(105deg, transparent 20%, rgba(255,255,255,0.22) 25%, transparent 30%, transparent 45%, rgba(255,255,255,0.12) 50%, transparent 55%)'
          }}
        />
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

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-3 py-2 flex items-center justify-between z-30">
          <span
            className={`${
              compact ? 'text-[9px]' : 'text-[10px] sm:text-xs'
            } font-black italic uppercase tracking-wider text-white drop-shadow-md truncate`}
          >
            {skin.name}
          </span>
          {!compact && (
            <span className="text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#fe9a00] text-black shrink-0">
              Hype Card
            </span>
          )}
        </div>
      </div>
    );
  };

  const totalAllDropsCount = visibleProducts.length + visibleLivePacks.length;
  const showBoosterCategoryTab = visibleLivePacks.length > 0 || isStagingEnvironment();

  if (
    storeProducts.length === 0 &&
    liveBoosterPacks.length === 0 &&
    !isStagingEnvironment()
  ) {
    return null;
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 mb-12 animate-fade-in">
      {storeToast && (
        <div className="bg-emerald-950/90 border-2 border-emerald-500 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
              {storeToast}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={navigateToUserProfile}
              className="px-3.5 py-1.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-[10px] font-black uppercase tracking-widest cursor-pointer"
            >
              View My Loadout
            </button>
            <button
              type="button"
              onClick={() => setStoreToast(null)}
              className="text-[10px] font-black uppercase text-emerald-300 hover:text-white cursor-pointer px-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* PLUS VIP MEMBER ACTIVE BANNER */}
      {isPlusSubscriber && (
        <div className="bg-gradient-to-r from-purple-950/80 via-zinc-950 to-purple-950/60 border border-purple-400/50 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-purple-200">
            <Crown className="w-4 h-4 text-yellow-300 shrink-0" />
            <span>
              {viewerBillingTier === 'year'
                ? 'Annual VIP Member Pricing Active — Up to 60% Off Select Store Items & $1.99 Booster Packs!'
                : 'Monthly PLUS Member Pricing Active — Up to 35% Off Select Store Items & $1.99 Booster Packs!'}
            </span>
          </div>
          {viewerBillingTier === 'month' && (
            <button
              type="button"
              onClick={() => onNavigate && onNavigate({ action: 'sub' })}
              className="text-[9.5px] font-black uppercase tracking-widest text-yellow-300 hover:text-white cursor-pointer"
            >
              👑 Annual VIPs Save Up to 60% →
            </button>
          )}
        </div>
      )}

      {/* STICKY FILTER PILLS + SEARCH BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950/90 border border-zinc-800 p-3 rounded-2xl">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {[
            { id: 'all', label: `All Drops (${totalAllDropsCount})` },
            { id: 'bundles', label: 'Collector Bundles' },
            ...(showBoosterCategoryTab
              ? [
                  {
                    id: 'boosters',
                    label: `🃏 Booster Packs${
                      visibleLivePacks.length > 0 ? ` (${visibleLivePacks.length})` : ''
                    }`
                  }
                ]
              : []),
            { id: 'skins', label: 'Card Skins' },
            { id: 'free', label: 'Free Claims' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveCategory(tab.id as StoreFilterCategory);
                setShowAllGridItems(false);
              }}
              className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                activeCategory === tab.id
                  ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.35)]'
                  : 'bg-black text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search drops, packs, series..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-black border border-zinc-800 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
            />
          </div>
          <button
            type="button"
            onClick={navigateToUserProfile}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase tracking-widest transition-colors shrink-0 cursor-pointer"
          >
            My Loadout
          </button>
        </div>
      </div>

      {/* 1. 3D MANGA BOOSTER PACK STAND */}
      <BoosterPackStoreShelf
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onLoginClick={onLoginClick}
        onNavigate={onNavigate}
      />

      {/* 2. HORIZONTAL SNAP-SCROLL BUNDLE CAROUSEL */}
      {bundlesList.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#fe9a00]" />
              <h2 className="text-base sm:text-lg font-black italic uppercase tracking-wider text-white">
                {isPlusSubscriber ? 'PLUS VIP Collector ' : 'Special Edition '}
                <span className="text-[#fe9a00]">Bundles ({bundlesList.length})</span>
              </h2>
            </div>

            {bundlesList.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                  Swipe ({activeBundleIdx + 1}/{bundlesList.length})
                </span>
                <button
                  type="button"
                  onClick={() => scrollBundleCarouselTo(activeBundleIdx - 1)}
                  className="p-1.5 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBundleCarouselTo(activeBundleIdx + 1)}
                  className="p-1.5 rounded-full bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={bundleCarouselRef}
            onScroll={handleCarouselScroll}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2"
          >
            {bundlesList.map(bundle => {
              const skinIds: string[] = Array.isArray(bundle.card_skin_ids)
                ? bundle.card_skin_ids
                : [];
              const bundleSkins = skinIds
                .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
                .filter(Boolean);
              const avatars: string[] = Array.isArray(bundle.avatar_urls)
                ? bundle.avatar_urls.filter(Boolean)
                : [];
              const autographs: string[] = Array.isArray(bundle.autograph_creators)
                ? bundle.autograph_creators.filter(Boolean)
                : [];
              const bonusHypes = Number(bundle.bonus_vaulted_hypes || 0);
              const isBundleOwned = isProductOwnedByUser(bundle);
              const isFlagship = Boolean(bundle.is_flagship_bundle);
              const isStarter = Boolean(bundle.is_starter_bundle);

              const {
                effectivePrice,
                strikethroughPrice,
                configuredAnnualPlusPrice,
                isPlusVipDiscountActive,
                isPlusCosmeticUpgradeOnly,
                discountPct,
                annualSavingsOverMonthly
              } = resolveProductViewerPricing(bundle, isPlusSubscriber, viewerBillingTier);

              return (
                <div
                  key={bundle.id}
                  onClick={() => setInspectedProduct(bundle)}
                  className={`snap-center shrink-0 ${
                    bundlesList.length > 1 ? 'w-[92%] sm:w-[88%] lg:w-[92%]' : 'w-full'
                  } relative overflow-hidden bg-gradient-to-b from-zinc-950 via-zinc-900/95 to-black border-2 ${
                    isBundleOwned
                      ? 'border-emerald-500/70 shadow-[0_0_28px_rgba(16,185,129,0.18)]'
                      : isStarter
                      ? 'border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.28)]'
                      : isPlusCosmeticUpgradeOnly
                      ? 'border-purple-400 shadow-[0_0_35px_rgba(168,85,247,0.24)]'
                      : isFlagship
                      ? 'border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.25)]'
                      : 'border-[#fe9a00] shadow-[0_0_35px_rgba(254,154,0,0.18)]'
                  } rounded-3xl p-4 sm:p-6 cursor-pointer group/bundle`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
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
                      {bundle.promo_badge && !isStarter && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fe9a00] text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
                          <Sparkles className="w-2.5 h-2.5 fill-black" />
                          {bundle.promo_badge}
                        </span>
                      )}
                      {isBundleOwned ? (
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

                      <h3 className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-white">
                        {bundle.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isPlusCosmeticUpgradeOnly ? (
                        <span className="px-2.5 py-1 rounded-xl bg-purple-950/90 border border-purple-400/60 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-purple-200 flex items-center gap-1">
                          <Crown className="w-3 h-3 text-yellow-300" /> PLUS VIP • Cosmetics Only
                        </span>
                      ) : (
                        bundle.include_1yr_sub && (
                          <span className="px-2.5 py-1 rounded-xl bg-black/90 border border-[#fe9a00]/50 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-white flex items-center gap-1">
                            <Crown className="w-3 h-3 text-[#fe9a00]" /> 1-Yr Pass
                          </span>
                        )
                      )}
                      {bundle.booster_pack_id && (
                        <span className="px-2.5 py-1 rounded-xl bg-black/90 border border-yellow-400/60 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-yellow-200 flex items-center gap-1">
                          <Package className="w-3 h-3 text-yellow-300" /> +1 Foil Pack
                        </span>
                      )}
                      {bonusHypes > 0 && (
                        <span className="px-2.5 py-1 rounded-xl bg-amber-950/90 border border-yellow-300 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-yellow-200 flex items-center gap-1">
                          <div
                            className="w-3 h-3 bg-gradient-to-t from-amber-400 via-yellow-200 to-white"
                            style={hypeIconMaskStyle}
                          />
                          +{bonusHypes} Vaulted Hypes
                        </span>
                      )}
                    </div>
                  </div>

                  {renderOfferCountdownBanner(bundle, 'bundle')}

                  {bundleSkins.length > 0 && (
                    <div
                      className={`grid gap-2.5 sm:gap-4 mb-4 ${
                        bundleSkins.length === 1
                          ? 'grid-cols-1 max-w-md mx-auto'
                          : 'grid-cols-2'
                      }`}
                    >
                      {bundleSkins.map((sk: any) => renderStampedCardPreview(sk, true))}
                    </div>
                  )}

                  <div className="bg-black/85 border border-zinc-800/90 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                      {avatars.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          {avatars.slice(0, 5).map((avUrl, idx) => (
                            <img
                              key={idx}
                              src={avUrl}
                              alt={`Avatar ${idx + 1}`}
                              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-900 shadow-md"
                            />
                          ))}
                        </div>
                      )}

                      {autographs.length > 0 && (
                        <div className="flex items-center gap-2 md:border-l md:border-zinc-800 md:pl-4">
                          {autographs.map((cName, idx) => {
                            const sigUrl = getSignatureUrlForCreator(cName);
                            return (
                              <div
                                key={idx}
                                className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl px-2.5 py-1.5 flex flex-col items-center justify-center"
                              >
                                {sigUrl && (
                                  <div className="w-16 sm:w-20 h-7 flex items-center justify-center">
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
                                )}
                                <span className="text-[7px] font-black uppercase tracking-widest text-[#fe9a00]">
                                  {cName}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="w-full md:w-auto flex flex-wrap items-center justify-between md:justify-end gap-2.5 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-800 shrink-0">
                      <div className="text-left md:text-right mr-1">
                        {isBundleOwned ? (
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

                        {!isBundleOwned && !isPlusSubscriber ? (
                          <span
                            onClick={e => {
                              e.stopPropagation();
                              if (onNavigate) onNavigate({ action: 'sub' });
                            }}
                            className="text-[8.5px] font-black uppercase tracking-wider text-purple-300 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <Crown className="w-2.5 h-2.5 text-yellow-300" /> PLUS Members Save Up to 60% →
                          </span>
                        ) : !isBundleOwned &&
                          viewerBillingTier === 'month' &&
                          annualSavingsOverMonthly > 0 &&
                          configuredAnnualPlusPrice !== null ? (
                          <span
                            onClick={e => {
                              e.stopPropagation();
                              if (onNavigate) onNavigate({ action: 'sub' });
                            }}
                            className="text-[8.5px] font-black uppercase tracking-wider text-yellow-300 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <Crown className="w-2.5 h-2.5 text-yellow-300" /> Annual VIPs Save Up to 60% →
                          </span>
                        ) : (
                          <span className="text-[8px] font-bold uppercase tracking-widest text-[#fe9a00] flex items-center gap-1">
                            <Eye className="w-2.5 h-2.5" /> Tap Card to Inspect
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={loadingActionId === bundle.id}
                        onClick={e => handleUnlockOrClaimProduct(bundle, e)}
                        className={`px-5 py-3.5 font-black uppercase tracking-widest text-[11px] rounded-xl transition-all cursor-pointer shrink-0 ${
                          isBundleOwned
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 hover:bg-emerald-400 hover:text-black'
                            : isPlusCosmeticUpgradeOnly
                            ? 'bg-gradient-to-r from-purple-400 via-fuchsia-300 to-amber-300 hover:from-white hover:to-white text-black shadow-[0_0_20px_rgba(168,85,247,0.45)]'
                            : 'bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black shadow-[0_0_20px_rgba(254,154,0,0.4)]'
                        }`}
                      >
                        {loadingActionId === bundle.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : isBundleOwned ? (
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

                  {renderCreatorSupportStrip(bundle, 'full')}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. INDIVIDUAL HYPE CARD SKIN DROPS */}
      {singleItemsList.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#fe9a00]" />
              <h2 className="text-base sm:text-lg font-black italic uppercase tracking-wider text-white">
                Spotlight Hype Card{' '}
                <span className="text-[#fe9a00]">Skins ({singleItemsList.length})</span>
              </h2>
            </div>

            {singleItemsList.length > INITIAL_GRID_LIMIT && (
              <button
                type="button"
                onClick={() => setShowAllGridItems(!showAllGridItems)}
                className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] hover:text-white flex items-center gap-1 cursor-pointer"
              >
                {showAllGridItems ? 'Show Less' : `View All (${singleItemsList.length})`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {displayedGridItems.map(item => {
              const skinId = item.card_skin_ids?.[0];
              const linkedSkin = (cardSkins || []).find(
                (s: any) => String(s.id) === String(skinId)
              );
              const previewImg = linkedSkin?.image_url || '';
              const stamps: any[] = Array.isArray(linkedSkin?.signature_stamps)
                ? linkedSkin.signature_stamps
                : [];

              const {
                effectivePrice: price,
                strikethroughPrice,
                isPlusVipDiscountActive,
                discountPct: pctOff
              } = resolveProductViewerPricing(item, isPlusSubscriber, viewerBillingTier);

              const bonusHypes = Number(item.bonus_vaulted_hypes || 0);
              const isOwned = isProductOwnedByUser(item);
              const isEquipped = Boolean(linkedSkin && equippedSkinUrl === linkedSkin.image_url);

              return (
                <div
                  key={item.id}
                  onClick={() => setInspectedProduct(item)}
                  className="bg-black border border-zinc-800 hover:border-[#fe9a00] rounded-2xl overflow-hidden flex flex-col justify-between transition-all group cursor-pointer shadow-lg"
                >
                  <div
                    className="relative aspect-[1.58] bg-zinc-950 overflow-hidden flex items-center justify-center"
                    style={{ containerType: 'inline-size' }}
                  >
                    {previewImg && (
                      <img
                        src={previewImg}
                        alt={item.title}
                        loading="lazy"
                        className="relative z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/30 pointer-events-none z-10" />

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
                            className={`w-full h-full ${bgClass}`}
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

                    <div className="absolute top-2 left-2 z-30 flex gap-1">
                      {isPlusVipDiscountActive ? (
                        <span className="bg-purple-500 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                          PLUS VIP
                        </span>
                      ) : (
                        pctOff > 0 && (
                          <span className="bg-emerald-400 text-black text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                            {pctOff}% OFF
                          </span>
                        )
                      )}
                    </div>

                    <span className="absolute top-2 right-2 z-30 bg-black/85 border border-[#fe9a00] text-[#fe9a00] text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shadow">
                      {isOwned ? (
                        '✓ OWNED'
                      ) : (
                        <>
                          {strikethroughPrice !== null && (
                            <span className="line-through text-zinc-500 mr-1">
                              ${strikethroughPrice.toFixed(2)}
                            </span>
                          )}
                          {price === 0 ? 'FREE' : `$${price.toFixed(2)}`}
                        </>
                      )}
                    </span>

                    {bonusHypes > 0 && (
                      <span className="absolute bottom-2 left-2.5 z-30 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/95 border border-yellow-300/90 text-yellow-200 text-[8px] sm:text-[9px] font-black uppercase tracking-wider shadow-[0_0_12px_rgba(253,224,71,0.35)]">
                        <span
                          className="w-2.5 h-2.5 bg-gradient-to-t from-amber-400 via-yellow-200 to-white shrink-0"
                          style={hypeIconMaskStyle}
                        />
                        +{bonusHypes} Vaulted Hypes
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col bg-zinc-950">
                    {renderOfferCountdownBanner(item, 'grid')}
                    <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2 border-t border-zinc-900 min-h-[52px]">
                      <h3 className="text-[10px] sm:text-xs font-black italic uppercase tracking-wider text-white leading-tight line-clamp-2 break-words flex-1">
                        {item.title}
                      </h3>

                      {isEquipped ? (
                        <button
                          type="button"
                          onClick={e => handleUnlockOrClaimProduct(item, e)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-900 text-[#fe9a00] text-[8px] font-black uppercase shrink-0 cursor-pointer"
                        >
                          Active
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={e => handleUnlockOrClaimProduct(item, e)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase shrink-0 cursor-pointer"
                        >
                          ✓ Owned
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={loadingActionId === item.id}
                          onClick={e => handleUnlockOrClaimProduct(item, e)}
                          className="px-3 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black text-[8px] sm:text-[9px] font-black uppercase tracking-widest transition-colors cursor-pointer shrink-0"
                        >
                          {price === 0 ? 'Claim' : 'Get'}
                        </button>
                      )}
                    </div>

                    {renderCreatorSupportStrip(item, 'compact')}
                  </div>
                </div>
              );
            })}
          </div>

          {singleItemsList.length > INITIAL_GRID_LIMIT && (
            <button
              type="button"
              onClick={() => setShowAllGridItems(!showAllGridItems)}
              className="w-full py-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {showAllGridItems ? (
                <>
                  <ChevronUp className="w-4 h-4 text-[#fe9a00]" /> Collapse Card Skin Drops
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 text-[#fe9a00]" /> Show All{' '}
                  {singleItemsList.length} Card Skin Drops
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* 4. TAP-TO-INSPECT MODAL */}
      {inspectedProduct && (
        <div
          className="fixed inset-0 z-[9000] bg-black/92 backdrop-blur-xl flex items-start justify-center p-4 pt-24 sm:pt-28 pb-36 sm:pb-40 overflow-y-auto animate-fade-in"
          onClick={() => setInspectedProduct(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-gradient-to-b from-zinc-950 via-zinc-900 to-black border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-7 max-w-3xl w-full space-y-5 shadow-[0_0_60px_rgba(254,154,0,0.3)] relative"
          >
            <button
              type="button"
              onClick={() => setInspectedProduct(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/80 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {(() => {
              const prod = resolveEffectiveStoreProduct(inspectedProduct, liveNowMs);
              const skinIds: string[] = Array.isArray(prod.card_skin_ids)
                ? prod.card_skin_ids
                : [];
              const prodSkins = skinIds
                .map(id => (cardSkins || []).find((s: any) => String(s.id) === String(id)))
                .filter(Boolean);
              const avatars: string[] = Array.isArray(prod.avatar_urls)
                ? prod.avatar_urls.filter(Boolean)
                : [];
              const autographs: string[] = Array.isArray(prod.autograph_creators)
                ? prod.autograph_creators.filter(Boolean)
                : [];

              const {
                effectivePrice: price,
                strikethroughPrice,
                isPlusVipDiscountActive,
                isPlusCosmeticUpgradeOnly,
                discountPct,
                annualSavingsOverMonthly
              } = resolveProductViewerPricing(prod, isPlusSubscriber, viewerBillingTier);

              const bonusHypes = Number(prod.bonus_vaulted_hypes || 0);
              const isOwned = isProductOwnedByUser(prod);

              return (
                <>
                  <div className="pt-1 pr-10">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {prod.is_starter_bundle && (
                        <span className="px-3 py-0.5 rounded-full bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
                          👑 OFFICIAL AM+ STARTER
                        </span>
                      )}
                      {prod.is_flagship_bundle && !prod.is_starter_bundle && (
                        <span className="px-3 py-0.5 rounded-full bg-yellow-300 text-black text-[9px] font-black uppercase tracking-widest">
                          ★ FLAGSHIP SERIES
                        </span>
                      )}
                      {prod.promo_badge && !prod.is_starter_bundle && (
                        <span className="px-3 py-0.5 rounded-full bg-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest">
                          {prod.promo_badge}
                        </span>
                      )}
                      {isOwned ? (
                        <span className="px-3 py-0.5 rounded-full bg-emerald-400 text-black text-[9px] font-black uppercase tracking-widest">
                          ✓ OWNED
                        </span>
                      ) : isPlusVipDiscountActive ? (
                        <span className="px-3 py-0.5 rounded-full bg-purple-500 text-white text-[9px] font-black uppercase tracking-widest">
                          ✦ {viewerBillingTier === 'year' ? 'ANNUAL VIP' : 'MONTHLY PLUS'} ({discountPct}% OFF)
                        </span>
                      ) : (
                        discountPct > 0 && (
                          <span className="px-3 py-0.5 rounded-full bg-emerald-400 text-black text-[9px] font-black uppercase tracking-widest">
                            SAVE {discountPct}% OFF
                          </span>
                        )
                      )}
                      {isPlusCosmeticUpgradeOnly ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-950 border border-purple-400/60 text-purple-200 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                          <Crown className="w-3 h-3 text-yellow-300" /> PLUS VIP • Cosmetics Only
                        </span>
                      ) : (
                        prod.include_1yr_sub && (
                          <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-[#fe9a00]/50 text-white text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                            <Crown className="w-3 h-3 text-[#fe9a00]" /> 1-Year VIP Pass
                          </span>
                        )
                      )}
                      {prod.booster_pack_id && (
                        <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-yellow-400/60 text-yellow-200 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                          <Package className="w-3 h-3 text-yellow-300" /> +1 Foil Booster Pack
                        </span>
                      )}
                      {bonusHypes > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-950 border border-yellow-300 text-yellow-200 text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-[0_0_12px_rgba(253,224,71,0.25)]">
                          <span
                            className="w-3 h-3 bg-gradient-to-t from-amber-400 via-yellow-200 to-white shrink-0"
                            style={hypeIconMaskStyle}
                          />
                          +{bonusHypes} Vaulted Hypes
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-white">
                      {prod.title}
                    </h3>
                    {prod.description && (
                      <p className="text-xs sm:text-sm text-zinc-300 font-bold mt-2 leading-relaxed">
                        {prod.description}
                      </p>
                    )}
                    {isPlusCosmeticUpgradeOnly && !isOwned && (
                      <p className="text-[11px] font-bold text-purple-200 bg-purple-950/60 border border-purple-400/40 rounded-xl px-3 py-2 mt-2.5">
                        ✦ Because you are an active Saturday AM+ {viewerBillingTier === 'year' ? 'Annual VIP' : 'Monthly PLUS'} member, you unlock all included Card Skins, Avatars, Autographs &amp; Vaulted Hypes for <strong className="text-white">${price.toFixed(2)}</strong> without paying for a duplicate subscription!
                      </p>
                    )}
                  </div>

                  {renderOfferCountdownBanner(inspectedProduct, 'modal')}

                  {prodSkins.length > 0 && (
                    <div
                      className={`grid gap-4 ${
                        prodSkins.length === 1
                          ? 'grid-cols-1 max-w-md mx-auto'
                          : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {prodSkins.map((sk: any) => renderStampedCardPreview(sk))}
                    </div>
                  )}

                  {avatars.length > 0 && (
                    <div className="relative overflow-hidden bg-black/80 border border-zinc-800 rounded-2xl p-5">
                      <span className="relative z-10 block text-[9px] font-black uppercase tracking-widest text-zinc-300 mb-3.5 text-center">
                        Includes {avatars.length} Exclusive Character Avatar{avatars.length > 1 ? 's' : ''}
                      </span>
                      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
                        {avatars.map((avUrl, idx) => {
                          const matchedAv = (vaultAvatars || []).find(
                            (a: any) => a.image_url === avUrl
                          );
                          return (
                            <div key={idx} className="flex flex-col items-center gap-1">
                              <img
                                src={avUrl}
                                alt={matchedAv?.name || 'Avatar'}
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-900 shadow-lg"
                              />
                              {matchedAv?.name && (
                                <span className="text-[9px] font-black uppercase text-zinc-200">
                                  {matchedAv.name.replace(/mmwog/i, '').trim()}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {autographs.length > 0 && (
                    <div className="bg-black/70 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-center gap-4">
                      {autographs.map((cName, idx) => {
                        const sigUrl = getSignatureUrlForCreator(cName);
                        return (
                          <div
                            key={idx}
                            className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl px-4 py-2 flex flex-col items-center"
                          >
                            {sigUrl ? (
                              <div className="w-24 h-10 flex items-center justify-center mb-1">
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
                              <PenTool className="w-5 h-5 text-[#fe9a00] my-1" />
                            )}
                            <span className="text-[8px] font-black uppercase tracking-widest text-[#fe9a00]">
                              {cName} Autograph
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {renderCreatorSupportStrip(prod, 'full')}

                  <div className="bg-black border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                      {isOwned ? (
                        <span className="text-2xl sm:text-3xl font-black italic uppercase text-emerald-400">
                          ✓ OWNED
                        </span>
                      ) : (
                        <div className="flex items-baseline gap-2">
                          {strikethroughPrice !== null && (
                            <span className="text-lg font-black italic text-zinc-500 line-through">
                              ${strikethroughPrice.toFixed(2)}
                            </span>
                          )}
                          <span className="text-3xl sm:text-4xl font-black italic text-[#fe9a00]">
                            {price === 0 ? 'FREE' : `$${price.toFixed(2)}`}
                          </span>
                        </div>
                      )}

                      {!isOwned && !isPlusSubscriber && (
                        <div
                          onClick={() => {
                            setInspectedProduct(null);
                            if (onNavigate) onNavigate({ action: 'sub' });
                          }}
                          className="text-[10px] font-black uppercase tracking-wider text-purple-300 hover:text-white mt-0.5 cursor-pointer flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3 text-yellow-300" /> PLUS Members save up to 60% on select sets →
                        </div>
                      )}

                      {!isOwned && viewerBillingTier === 'month' && annualSavingsOverMonthly > 0 && (
                        <div
                          onClick={() => {
                            setInspectedProduct(null);
                            if (onNavigate) onNavigate({ action: 'sub' });
                          }}
                          className="text-[10px] font-black uppercase tracking-wider text-yellow-300 hover:text-white mt-0.5 cursor-pointer flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3 text-yellow-300" /> Annual VIPs save up to 60% on Collector Sets →
                        </div>
                      )}

                      <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-widest text-zinc-500 mt-1">
                        <ShieldCheck className="w-3 h-3 text-[#fe9a00]" />{' '}
                        {isOwned
                          ? 'Duplicate Purchase Protection Active'
                          : 'Instant Digital Unlock • Proceeding consents to immediate delivery (EU/UK 14-day withdrawal waived upon unlock)'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      {isOwned ? (
                        <button
                          type="button"
                          onClick={navigateToUserProfile}
                          className="w-full sm:w-auto px-7 py-4 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(16,185,129,0.4)] cursor-pointer"
                        >
                          ✓ Owned • View in Profile
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={loadingActionId === prod.id}
                          onClick={e => handleUnlockOrClaimProduct(prod, e)}
                          className={`w-full sm:w-auto px-8 py-4 rounded-xl font-black uppercase tracking-widest text-xs cursor-pointer ${
                            isPlusCosmeticUpgradeOnly
                              ? 'bg-gradient-to-r from-purple-400 via-fuchsia-300 to-amber-300 hover:from-white hover:to-white text-black shadow-[0_0_25px_rgba(168,85,247,0.45)]'
                              : 'bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black shadow-[0_0_25px_rgba(254,154,0,0.45)]'
                          }`}
                        >
                          {loadingActionId === prod.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : price === 0 ? (
                            'Claim Free Now'
                          ) : isPlusCosmeticUpgradeOnly ? (
                            `VIP Unlock ($${price.toFixed(2)})`
                          ) : (
                            `Unlock Now ($${price.toFixed(2)})`
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 5. DUPLICATE PURCHASE SAFETY MODAL */}
      {alreadyOwnedProduct && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in"
          onClick={() => setAlreadyOwnedProduct(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-emerald-500 rounded-3xl p-7 sm:p-8 max-w-md w-full flex flex-col items-center text-center shadow-[0_0_50px_rgba(16,185,129,0.3)] relative"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(16,185,129,0.3)]">
              <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            </div>

            <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black uppercase tracking-widest mb-2">
              Duplicate Purchase Protection
            </span>

            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
              Already in Your Collection!
            </h3>

            <p className="text-xs sm:text-sm text-zinc-300 font-bold leading-relaxed mb-6">
              You already unlocked{' '}
              <span className="text-[#fe9a00] font-black">
                &ldquo;{alreadyOwnedProduct.title}&rdquo;
              </span>
              ! All included Card Skins, Avatars, and Autographs are ready to equip in your Profile.
            </p>

            <button
              type="button"
              onClick={navigateToUserProfile}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(254,154,0,0.4)] mb-2.5 cursor-pointer"
            >
              View in My Profile &amp; Loadout
            </button>

            <button
              type="button"
              onClick={() => setAlreadyOwnedProduct(null)}
              className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-black uppercase tracking-widest text-[11px] transition-colors cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
// === END OF InAppStoreSection.tsx ===
```

## File: src/MainViews/Subscription.tsx
```typescript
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
  PenTool,
  Package,
  ShoppingBag,
  Zap,
  Heart,
  Eye,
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

const fullHypeIconUrl =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

const hypeIconMaskStyle: React.CSSProperties = {
  WebkitMaskImage: `url('${fullHypeIconUrl}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${fullHypeIconUrl}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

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

  const renderStampedSkinCard = (skin: any) => {
    const stamps: any[] = Array.isArray(skin?.signature_stamps) ? skin.signature_stamps : [];
    return (
      <div
        key={skin.id}
        className="relative w-full aspect-[1.58] rounded-xl sm:rounded-2xl overflow-hidden border-2 border-[#fe9a00]/80 bg-zinc-900 shadow-xl"
        style={{ containerType: 'inline-size' }}
      >
        <img
          src={skin.image_url}
          alt={skin.name}
          loading="lazy"
          className="w-full h-full object-cover"
        />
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
                className={`w-full h-full ${bgClass}`}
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
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 py-1.5 z-30">
          <span className="text-[9px] sm:text-[10px] font-black italic uppercase tracking-wider text-white truncate block">
            {skin.name}
          </span>
        </div>
      </div>
    );
  };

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
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-10">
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
              <div className="relative bg-gradient-to-b from-amber-950/45 via-zinc-950 to-black border-2 border-yellow-300 rounded-3xl p-6 flex flex-col justify-between shadow-[0_0_40px_rgba(250,204,21,0.25)]">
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
                const avatars: string[] = Array.isArray(bundle.avatar_urls)
                  ? bundle.avatar_urls.filter(Boolean)
                  : [];
                const autographs: string[] = Array.isArray(bundle.autograph_creators)
                  ? bundle.autograph_creators.filter(Boolean)
                  : [];
                const bonusHypes = Number(bundle.bonus_vaulted_hypes || 0);
                const isOwned = isBundleOwnedByUser(bundle);
                const isFlagship = Boolean(bundle.is_flagship_bundle);
                const isStarter = Boolean(bundle.is_starter_bundle);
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

                return (
                  <div
                    key={bundle.id}
                    onClick={() => setInspectedBundle(bundle)}
                    className={`bg-gradient-to-b from-zinc-950 via-zinc-900/95 to-black border-2 ${
                      isOwned
                        ? 'border-emerald-500/70 shadow-[0_0_25px_rgba(16,185,129,0.16)]'
                        : isStarter
                        ? 'border-yellow-300 shadow-[0_0_35px_rgba(250,204,21,0.24)]'
                        : isPlusCosmeticUpgradeOnly && !isOwned
                        ? 'border-purple-400 shadow-[0_0_35px_rgba(168,85,247,0.2)]'
                        : isFlagship
                        ? 'border-yellow-300 shadow-[0_0_35px_rgba(250,204,21,0.22)]'
                        : 'border-[#fe9a00]/85 shadow-[0_0_30px_rgba(254,154,0,0.15)]'
                    } rounded-3xl p-5 sm:p-6 space-y-4 cursor-pointer transition-all hover:brightness-105`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {isStarter && (
                          <span className="px-2.5 py-0.5 rounded-full bg-yellow-300 text-black text-[8.5px] font-black uppercase tracking-widest">
                            👑 OFFICIAL AM+ STARTER
                          </span>
                        )}
                        {isFlagship && !isStarter && (
                          <span className="px-2.5 py-0.5 rounded-full bg-yellow-300 text-black text-[8.5px] font-black uppercase tracking-widest">
                            ★ FLAGSHIP SERIES
                          </span>
                        )}
                        {bundle.promo_badge && !isStarter && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#fe9a00] text-black text-[8.5px] font-black uppercase tracking-widest">
                            {bundle.promo_badge}
                          </span>
                        )}
                        {isOwned ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[8.5px] font-black uppercase tracking-widest">
                            ✓ OWNED
                          </span>
                        ) : isPlusVipDiscountActive ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-500 text-white text-[8.5px] font-black uppercase tracking-widest">
                            ✦ {viewerBillingTier === 'year' ? 'ANNUAL VIP' : 'MONTHLY PLUS'} ({discountPct}% OFF)
                          </span>
                        ) : (
                          discountPct > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[8.5px] font-black uppercase tracking-widest">
                              SAVE {discountPct}% OFF
                            </span>
                          )
                        )}
                        <h3 className="text-xl sm:text-2xl font-black italic uppercase text-white">
                          {bundle.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {isPlusCosmeticUpgradeOnly ? (
                          <span className="px-2.5 py-1 rounded-xl bg-purple-950/90 border border-purple-400/60 text-[8.5px] font-black uppercase tracking-widest text-purple-200 flex items-center gap-1">
                            <Crown className="w-3 h-3 text-yellow-300" /> PLUS VIP • Cosmetics Only
                          </span>
                        ) : (
                          bundle.include_1yr_sub && (
                            <span className="px-2.5 py-1 rounded-xl bg-black border border-[#fe9a00]/50 text-[8.5px] font-black uppercase tracking-widest text-white flex items-center gap-1">
                              <Crown className="w-3 h-3 text-[#fe9a00]" /> 1-Yr PLUS Pass
                            </span>
                          )
                        )}
                        {bundle.booster_pack_id && (
                          <span className="px-2.5 py-1 rounded-xl bg-black border border-yellow-400/60 text-[8.5px] font-black uppercase tracking-widest text-yellow-200 flex items-center gap-1">
                            <Package className="w-3 h-3 text-yellow-300" /> +1 Foil Pack
                          </span>
                        )}
                        {bonusHypes > 0 && (
                          <span className="px-2.5 py-1 rounded-xl bg-amber-950 border border-yellow-300 text-[8.5px] font-black uppercase tracking-widest text-yellow-200 flex items-center gap-1">
                            <span
                              className="w-3 h-3 bg-gradient-to-t from-amber-400 via-yellow-200 to-white"
                              style={hypeIconMaskStyle}
                            />
                            +{bonusHypes} Vaulted Hypes
                          </span>
                        )}
                      </div>
                    </div>

                    {countdownStr && (
                      <div className="rounded-2xl px-4 py-2 bg-gradient-to-r from-amber-950/85 via-black to-amber-950/85 border border-[#fe9a00]/70 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#fe9a00] animate-pulse" />
                          ⚡ LAUNCH FLASH SALE ENDS IN:
                        </span>
                        <span className="text-xs sm:text-sm font-black italic text-[#fe9a00] tabular-nums">
                          {countdownStr}
                        </span>
                      </div>
                    )}

                    {bundleSkins.length > 0 && (
                      <div
                        className={`grid gap-3 ${
                          bundleSkins.length === 1
                            ? 'grid-cols-1 max-w-md mx-auto'
                            : 'grid-cols-1 sm:grid-cols-2'
                        }`}
                      >
                        {bundleSkins.map((sk: any) => renderStampedSkinCard(sk))}
                      </div>
                    )}

                    <div className="bg-black/85 border border-zinc-800 rounded-2xl p-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                        {avatars.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            {avatars.slice(0, 5).map((avUrl, idx) => (
                              <img
                                key={idx}
                                src={avUrl}
                                alt=""
                                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-900"
                              />
                            ))}
                          </div>
                        )}

                        {autographs.length > 0 && (
                          <div className="flex items-center gap-2 md:border-l md:border-zinc-800 md:pl-4">
                            {autographs.map((cName, idx) => {
                              const sigUrl = getSignatureUrlForCreator(cName);
                              return (
                                <div
                                  key={idx}
                                  className="bg-zinc-950 border border-[#fe9a00]/40 rounded-xl px-2.5 py-1.5 flex flex-col items-center"
                                >
                                  {sigUrl ? (
                                    <div className="w-16 sm:w-20 h-6 flex items-center justify-center">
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
                                  <span className="text-[7px] font-black uppercase tracking-widest text-[#fe9a00]">
                                    {cName}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-800 shrink-0">
                        <div className="text-left md:text-right">
                          {isOwned ? (
                            <span className="text-xl sm:text-2xl font-black italic uppercase text-emerald-400">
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
                                ${effectivePrice.toFixed(2)}
                              </span>
                            </div>
                          )}

                          {!isOwned && !isPremium ? (
                            <span className="text-[8.5px] font-black uppercase tracking-wider text-purple-300 flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5 text-yellow-300" /> PLUS Members save up to 60%
                            </span>
                          ) : !isOwned &&
                            viewerBillingTier === 'month' &&
                            annualSavingsOverMonthly > 0 &&
                            configuredAnnualPlusPrice !== null ? (
                            <span className="text-[8.5px] font-black uppercase tracking-wider text-yellow-300 flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5 text-yellow-300" /> Annual VIPs save up to 60%
                            </span>
                          ) : (
                            <span className="text-[8px] font-bold uppercase tracking-widest text-[#fe9a00] flex items-center gap-1">
                              <Eye className="w-2.5 h-2.5" /> Tap to Inspect
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={busyPlanId === `bundle_${bundle.id}`}
                          onClick={e => handleBuySeriesBundle(bundle, e)}
                          className={`px-5 py-3.5 rounded-xl font-black uppercase tracking-widest text-[11px] cursor-pointer shrink-0 ${
                            isOwned
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                              : isPlusCosmeticUpgradeOnly
                              ? 'bg-gradient-to-r from-purple-400 via-fuchsia-300 to-amber-300 hover:from-white hover:to-white text-black shadow-lg'
                              : 'bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black shadow-lg'
                          }`}
                        >
                          {busyPlanId === `bundle_${bundle.id}` ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : isOwned ? (
                            '✓ OWNED'
                          ) : isPlusCosmeticUpgradeOnly ? (
                            `VIP Unlock ($${effectivePrice.toFixed(2)})`
                          ) : (
                            `Unlock ($${effectivePrice.toFixed(2)})`
                          )}
                        </button>
                      </div>
                    </div>

                    {supportedCreators.length > 0 && (
                      <div className="bg-gradient-to-r from-emerald-950/45 via-zinc-950 to-black border border-emerald-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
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
                    )}
                  </div>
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
```

## File: src/MainViews/HomePage.tsx
```typescript
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { SeriesSection } from './SeriesSection';
import { DecoratedAvatar } from '../Components/DecoratedAvatar';
import {
  Menu,
  X,
  Bell,
  CheckCircle,
  RefreshCw,
  Clock,
  ChevronLeft,
  ChevronRight,
  Zap,
  KeyRound,
  Sparkles,
  CheckCircle2,
  Lock,
  Loader2,
  UserPlus,
  Crown,
  ArrowRight
} from 'lucide-react';
import { useTelemetry } from '../Components/useTelemetry';
import { FeatureTutorialModal, TutorialHelpButton } from '../Components/FeatureTutorialModal';
import {
  isChapterReleasedForUser,
  isActiveOneShotWednesday,
  isInOneShotDebutWindow,
  getOneShotFreeCountdown,
  getOneShotRemainingMs
} from '../oneshotWednesday';
import { redeemUniversalCode } from './Subscription';
import { isStagingEnvironment } from '../stagingFlag';
import {
  isSeriesReleaseSlideActive,
  isOneShotSlideActive
} from '../seriesHeroSync';

const CLOUDFLARE_BASE_URL = 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev';

// Strict 3-Day Window for Latest Chapters Reel
const LATEST_CHAPTERS_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const EARLY_ACCESS_LEAD_MS = 12 * 60 * 60 * 1000;

const getLocalCalendarDateKey = (dateObj = new Date()): string => {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
    dateObj.getDate()
  ).padStart(2, '0')}`;
};

const isNewRelease = (publishAt?: string | null, createdAt?: string | null) => {
  const now = Date.now();
  const candidates = [publishAt, createdAt].filter(Boolean);
  for (const dateStr of candidates) {
    const t = new Date(dateStr as string).getTime();
    if (!isNaN(t) && t <= now + EARLY_ACCESS_LEAD_MS && now - t <= LATEST_CHAPTERS_WINDOW_MS) {
      return true;
    }
  }
  return false;
};

const isWithin24HourDebutSpotlight = (
  seriesData: any,
  latestActivityMs: number,
  allSeries: any[]
) => {
  if (!seriesData) return false;
  const now = Date.now();
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;

  const seriesReleaseMs = new Date(seriesData.publish_at || seriesData.created_at || 0).getTime();
  const effectiveDebutMs =
    !isNaN(seriesReleaseMs) && seriesReleaseMs > 0 ? seriesReleaseMs : latestActivityMs;

  if (effectiveDebutMs <= 0) return false;
  const ageMs = now - effectiveDebutMs;
  if (ageMs < -EARLY_ACCESS_LEAD_MS || ageMs > twentyFourHoursMs) return false;

  return isInOneShotDebutWindow(seriesData, allSeries) || ageMs <= twentyFourHoursMs;
};

const isRecentAddition = (createdAt?: string | null, days = 14) => {
  if (!createdAt) return false;
  const createdTime = new Date(createdAt).getTime();
  if (isNaN(createdTime)) return false;
  const now = Date.now();
  return createdTime <= now && now - createdTime < days * 24 * 60 * 60 * 1000;
};

const isReleasedYet = (publishAt?: string | null) => {
  if (!publishAt) return true;
  return new Date(publishAt).getTime() <= Date.now();
};

let memHeroSlides: any = null;
let memSeriesHeroRegistry: Record<string, any> | null = null;
let memHomeSections: any = null;
let memLatestChapters: any = null;
let memRecentReads: any = null;
let memCompletedChapterIds: Set<string> | null = null;
let memNotifications: any = null;
let memRecentCreators: any = null;
let memRecentCharacters: any = null;
let lastHomeFetchTime = 0;

export const invalidateHomeHeroCache = () => {
  try {
    localStorage.removeItem('am_notifications_cache');
  } catch {}
  memHeroSlides = null;
  memSeriesHeroRegistry = null;
  memHomeSections = null;
  memLatestChapters = null;
  lastHomeFetchTime = 0;
};

if (typeof window !== 'undefined') {
  window.addEventListener('seriesUpdated', () => {
    memLatestChapters = null;
    memSeriesHeroRegistry = null;
    lastHomeFetchTime = 0;
  });
  window.addEventListener('vaultUpdated', () => {
    memLatestChapters = null;
    memSeriesHeroRegistry = null;
    lastHomeFetchTime = 0;
  });
}

const homeTutorialSlides = [
  {
    id: 'am-console',
    title: 'The AM Console',
    description:
      'Your personal command center. Navigate the app, track your weekly Hype balance, and access the shop. Tap your avatar in the center to access your profile, and customize the console by unlocking new artwork and glowing border frames.',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/AMConsole.mp4'
  },
  {
    id: 'user-profile',
    title: 'Your Profile',
    description:
      'Track your reading stats, equip your top 5 favorite series, and show off your Global Fandom Rank. Customize your digital loadout to flex your achievements on the leaderboards.',
    mediaUrl:
      'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/Tutorial%20Videos/UserProfileloadout.mp4'
  }
];

export const HomePage = ({
  onNavigate,
  onLoginClick,
  onMenuToggle,
  currentUser,
  userTier
}: any) => {
  const [notifRefreshTick, setNotifRefreshTick] = useState(0);
  useEffect(() => {
    const onNotifRefresh = () => {
      memNotifications = null;
      setNotifRefreshTick(t => t + 1);
    };
    window.addEventListener('notificationsUpdated', onNotifRefresh);
    window.addEventListener('focus', onNotifRefresh);
    return () => {
      window.removeEventListener('notificationsUpdated', onNotifRefresh);
      window.removeEventListener('focus', onNotifRefresh);
    };
  }, []);

  const {
    seriesList = [],
    vaultAvatars = [],
    cardSkins = [],
    vaultFrames = [],
    isLoading
  } = useSeriesData();
  const { trackEvent } = useTelemetry(currentUser?.id);

  const latestChaptersScrollRef = useRef<HTMLDivElement | null>(null);
  const recentReadsScrollRef = useRef<HTMLDivElement | null>(null);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [heroSlides, setHeroSlides] = useState<any[]>(memHeroSlides || []);
  const [seriesHeroRegistry, setSeriesHeroRegistry] = useState<Record<string, any>>(
    memSeriesHeroRegistry || {}
  );
  const [homeSections, setHomeSections] = useState<any[]>(memHomeSections || []);
  const [latestChapters, setLatestChapters] = useState<any[]>(memLatestChapters || []);
  const [recentCreators, setRecentCreators] = useState<any[]>(memRecentCreators || []);
  const [recentCharacters, setRecentCharacters] = useState<any[]>(memRecentCharacters || []);
  const [isLoadingSlides, setIsLoadingSlides] = useState(!memHeroSlides);

  const [recentReads, setRecentReads] = useState<any[]>(memRecentReads || []);
  const [completedChapterIds, setCompletedChapterIds] = useState<Set<string>>(
    () => memCompletedChapterIds || new Set()
  );
  const [notifications, setNotifications] = useState<any[]>(memNotifications || []);
  const [showNotifications, setShowNotifications] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const [personalWinnerNotifs, setPersonalWinnerNotifs] = useState<any[]>([]);

  const [forceTutorial, setForceTutorial] = useState(false);
  const [isRefreshingApp, setIsRefreshingApp] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [secondTick, setSecondTick] = useState<number>(0);

  // --- QUICK-REDEEM MODAL STATE ---
  const [showQuickRedeemModal, setShowQuickRedeemModal] = useState(false);
  const [quickCodeInput, setQuickCodeInput] = useState('');
  const [isRedeemingQuickCode, setIsRedeemingQuickCode] = useState(false);
  const [quickRedeemFeedback, setQuickRedeemFeedback] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    unlockedCreator?: string;
  } | null>(null);

  const isVisitor = !currentUser || userTier === 'visitor';
  const isPlusSubscriber = userTier === 'premium' || Boolean(currentUser?.is_premium);
  const isFreeMember = !isVisitor && !isPlusSubscriber;

  // Award +5 Fandom Points once per local calendar day
  useEffect(() => {
    if (!currentUser?.id) return;

    const checkAndAwardDailyLogin = () => {
      const todayKey = getLocalCalendarDateKey();
      const storageKey = `am_daily_login_pts_${currentUser.id}_${todayKey}`;
      if (localStorage.getItem(storageKey)) return;

      localStorage.setItem(storageKey, '1');
      trackTelemetry('daily_login_bonus', { user_id: currentUser.id, date: todayKey });

      supabase
        .from('profiles')
        .select('fandom_score')
        .eq('id', currentUser.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            supabase
              .from('profiles')
              .update({ fandom_score: (Number(data.fandom_score) || 0) + 5 })
              .eq('id', currentUser.id)
              .then(() => window.dispatchEvent(new Event('profileUpdated')));
          }
        });
    };

    checkAndAwardDailyLogin();

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAndAwardDailyLogin();
      }
    };

    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);
    return () => {
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
    };
  }, [currentUser?.id, nowTick]);

  // Check if currentUser won a Top 5 Monthly Contest spot to trigger the Gold Notification Dot
  useEffect(() => {
    if (!currentUser?.id) {
      setPersonalWinnerNotifs([]);
      return;
    }

    supabase
      .from('app_settings')
      .select('leaderboard_prizes_config')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const history = data?.leaderboard_prizes_config?.pastWinnersHistory;
        if (!Array.isArray(history)) return;

        const myWins: any[] = [];
        history.slice(0, 6).forEach((monthEntry: any) => {
          const winners = Array.isArray(monthEntry?.winners) ? monthEntry.winners : [];
          const foundMe = winners.find(
            (w: any) => String(w.user_id || w.id) === String(currentUser.id)
          );
          if (foundMe) {
            const winKey = `contest_win_${monthEntry.monthKey}_${currentUser.id}`;
            myWins.push({
              id: winKey,
              dedupeKey: winKey,
              isContestWinnerNotif: true,
              title: `🏆 Congrats! Rank #${foundMe.rank} in ${monthEntry.monthLabel}!`,
              message: `You finished #${foundMe.rank} in the ${monthEntry.monthLabel} Monthly Fandom Prize Pool (${
                foundMe.prizeTitle || 'Top 5 Winner'
              })! Your digital rewards have been unlocked in your Profile & Bingo Book!`,
              thumbnail_url:
                foundMe.avatar_url ||
                'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png',
              navPayload: { action: 'profile', openLoadoutTab: 'card' },
              publish_at: monthEntry.finalizedAt || new Date().toISOString(),
              created_at: monthEntry.finalizedAt || new Date().toISOString()
            });
          }
        });
        setPersonalWinnerNotifs(myWins);
      });
  }, [currentUser?.id]);

  // --- UNIFIED CODE & PIN REDEEMER (MATCHED TO SUBSCRIPTION.TSX SIGNATURE) ---
  const handleUniversalCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = quickCodeInput.trim().toUpperCase();
    if (!cleanCode) return;

    setQuickRedeemFeedback(null);

    if (cleanCode.startsWith('SAM-CR-')) {
      localStorage.setItem('am_pending_creator_invite', cleanCode);
      window.location.href = `/?creator_invite=${encodeURIComponent(cleanCode)}`;
      return;
    }

    if (cleanCode.startsWith('VIP-')) {
      localStorage.setItem('am_referral_code', cleanCode);
      setQuickCodeInput('');
      setShowQuickRedeemModal(false);
      onNavigate({ action: 'sub' });
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    const activeUserId = String(currentUser?.id || user?.id || '');

    if (!activeUserId) {
      localStorage.setItem('auto_fill_premium_code', cleanCode);
      setShowQuickRedeemModal(false);
      if (onLoginClick) onLoginClick();
      return;
    }

    setIsRedeemingQuickCode(true);

    try {
      // Handle 5-digit Creator Autograph PINs directly on Home Quick-Redeem too
      if (/^\d{5}$/.test(cleanCode)) {
        const { data: pinRow, error: pinErr } = await supabase
          .from('bingo_codes')
          .select('*')
          .eq('code', cleanCode)
          .maybeSingle();

        if (!pinErr && pinRow) {
          if (pinRow.expires_at && new Date() > new Date(pinRow.expires_at)) {
            throw new Error('This 5-digit Autograph PIN has expired.');
          }
          const used = Number(pinRow.times_used || 0);
          const max = Number(pinRow.max_uses || 999999);
          if (max > 0 && used >= max) {
            throw new Error('This 5-digit Autograph PIN has reached its redemption limit.');
          }

          const creatorName = String(pinRow.creator_name || '').trim();
          await supabase.from('bingo_signatures_log').insert([
            {
              user_id: activeUserId,
              creator_name: creatorName,
              event_name: 'Home Quick-Redeem PIN',
              signature_type: 'Standard'
            }
          ]);

          const { data: prof } = await supabase
            .from('profiles')
            .select('fandom_score, unlocked_autographs')
            .eq('id', activeUserId)
            .maybeSingle();

          if (prof) {
            const prevAutos = Array.isArray(prof.unlocked_autographs)
              ? prof.unlocked_autographs.map(String)
              : [];
            await supabase
              .from('profiles')
              .update({
                fandom_score: (Number(prof.fandom_score) || 0) + 25,
                unlocked_autographs: Array.from(new Set([...prevAutos, creatorName]))
              })
              .eq('id', activeUserId);
          }

          await supabase
            .from('bingo_codes')
            .update({ times_used: used + 1 })
            .eq('id', pinRow.id);

          try {
            const localHunts: string[] = JSON.parse(
              localStorage.getItem('am_bingo_hunts') || '[]'
            );
            localStorage.setItem(
              'am_bingo_hunts',
              JSON.stringify(Array.from(new Set([...localHunts, creatorName])))
            );
          } catch {}

          window.dispatchEvent(new Event('bingoUpdated'));
          window.dispatchEvent(new Event('profileUpdated'));

          setQuickCodeInput('');
          setQuickRedeemFeedback({
            type: 'success',
            title: 'Autograph Unlocked!',
            message: `Unlocked ${creatorName}'s Gold Autograph (+25 Fandom PTS)!`,
            unlockedCreator: creatorName
          });
          return;
        }
      }

      const result = await redeemUniversalCode(cleanCode, activeUserId);

      if (!result.success) {
        setQuickRedeemFeedback({
          type: 'error',
          title: 'Redemption Notice',
          message: result.message || 'Unable to redeem code. Please check and try again.'
        });
        return;
      }

      if (result.codeType === 'referral' || result.codeType === 'promo_discount') {
        setQuickCodeInput('');
        setShowQuickRedeemModal(false);
        onNavigate({ action: 'sub' });
        return;
      }

      setQuickCodeInput('');
      setQuickRedeemFeedback({
        type: 'success',
        title: 'Code Redeemed!',
        message: result.message
      });
    } catch (err: any) {
      setQuickRedeemFeedback({
        type: 'error',
        title: 'Redemption Notice',
        message: err.message || 'Unable to redeem code. Please check and try again.'
      });
    } finally {
      setIsRedeemingQuickCode(false);
    }
  };

  const scrollContainerByRef = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right'
  ) => {
    if (!ref.current) return;
    const container = ref.current;
    const step = Math.max(240, Math.floor(container.clientWidth * 0.75));
    container.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const hasActiveFreeOneshot = seriesList.some((s: any) =>
      isActiveOneShotWednesday(s, seriesList)
    );
    if (!hasActiveFreeOneshot) return;
    const secTimer = setInterval(() => {
      setSecondTick(prev => (prev + 1) % 60);
    }, 1000);
    return () => clearInterval(secTimer);
  }, [seriesList, nowTick]);

  const handleHardRefresh = async () => {
    if (isRefreshingApp) return;
    setIsRefreshingApp(true);
    try {
      memHeroSlides = null;
      memSeriesHeroRegistry = null;
      memHomeSections = null;
      memLatestChapters = null;
      memRecentReads = null;
      memCompletedChapterIds = null;
      memNotifications = null;
      memRecentCreators = null;
      memRecentCharacters = null;
      lastHomeFetchTime = 0;
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(reg => reg.unregister()));
      }
      if ('caches' in window) {
        const cacheNames = await window.caches.keys();
        await Promise.all(cacheNames.map(name => window.caches.delete(name)));
      }
    } catch (err) {
      console.error('Cache clear error:', err);
    }
    const url = new URL(window.location.href);
    url.searchParams.set('v', Date.now().toString());
    window.location.replace(url.toString());
  };

  const readChapterIdSet = useMemo(() => {
    const set = new Set<string>(completedChapterIds);
    recentReads.forEach((r: any) => {
      if (r?.chapter_id) set.add(String(r.chapter_id));
    });
    return set;
  }, [completedChapterIds, recentReads]);

  // =========================================================================
  // STRICT 3-DAY LATEST CHAPTERS REEL (NO 21-DAY OR ALL-SERIES FALLBACK!)
  // =========================================================================
  const visibleLatestChapters = useMemo(() => {
    const now = Date.now();

    const releasedPool = latestChapters.filter(chapter => {
      if (!chapter.is_published) return false;
      const seriesData = seriesList.find((s: any) => s.slug === chapter.series_slug);
      if (!seriesData || seriesData.is_hidden) return false;

      const isFreeOswOrDebut =
        isActiveOneShotWednesday(seriesData, seriesList) &&
        getOneShotRemainingMs(seriesData, seriesList) > 0;
      if (isFreeOswOrDebut) return true;

      if (!isReleasedYet(seriesData.publish_at)) return false;
      if (!isChapterReleasedForUser(chapter.publish_at, isPlusSubscriber)) return false;
      return true;
    });

    const highestChapterBySeries = new Map<
      string,
      { chapter: any; latestSeriesActivityMs: number; isActiveOsw: boolean }
    >();

    releasedPool.forEach(ch => {
      const slug = String(ch.series_slug || '');
      if (!slug) return;
      const seriesData = seriesList.find((s: any) => s.slug === slug);
      const isActiveOsw = Boolean(
        seriesData &&
          isActiveOneShotWednesday(seriesData, seriesList) &&
          getOneShotRemainingMs(seriesData, seriesList) > 0
      );

      const chTime = new Date(ch.publish_at || ch.created_at || 0).getTime();
      const validTime = isNaN(chTime) ? 0 : chTime;
      const existing = highestChapterBySeries.get(slug);

      if (!existing) {
        highestChapterBySeries.set(slug, {
          chapter: ch,
          latestSeriesActivityMs: validTime,
          isActiveOsw
        });
      } else {
        const shouldReplaceChapter = isActiveOsw
          ? Number(ch.chapter_number) < Number(existing.chapter.chapter_number)
          : Number(ch.chapter_number) > Number(existing.chapter.chapter_number);
        const chosenChap = shouldReplaceChapter ? ch : existing.chapter;
        const chosenTime = new Date(
          chosenChap.publish_at || chosenChap.created_at || 0
        ).getTime();

        highestChapterBySeries.set(slug, {
          chapter: chosenChap,
          latestSeriesActivityMs:
            !isNaN(chosenTime) && chosenTime > 0
              ? chosenTime
              : Math.max(existing.latestSeriesActivityMs, validTime),
          isActiveOsw: existing.isActiveOsw || isActiveOsw
        });
      }
    });

    seriesList.forEach((s: any) => {
      if (!s?.slug || s.is_hidden) return;
      const slug = String(s.slug);
      if (highestChapterBySeries.has(slug)) return;
      const isActiveOsw =
        isActiveOneShotWednesday(s, seriesList) &&
        getOneShotRemainingMs(s, seriesList) > 0;
      if (isActiveOsw) {
        const sTime = new Date(s.publish_at || s.created_at || 0).getTime();
        highestChapterBySeries.set(slug, {
          chapter: {
            id: `osw_${slug}`,
            series_slug: slug,
            chapter_number: 1,
            title: s.title || 'One-Shot Wednesday',
            thumbnail_url: s.cover_url || s.character_url || '',
            is_published: true,
            publish_at: s.publish_at || s.created_at
          },
          latestSeriesActivityMs: isNaN(sTime) ? 0 : sTime,
          isActiveOsw: true
        });
      }
    });

    const allSeriesEntries = Array.from(highestChapterBySeries.values());

    const freshEntries = allSeriesEntries.filter(entry => {
      if (entry.isActiveOsw) return true;
      if (entry.latestSeriesActivityMs <= 0) return false;
      const ageMs = now - entry.latestSeriesActivityMs;
      return ageMs >= -EARLY_ACCESS_LEAD_MS && ageMs <= LATEST_CHAPTERS_WINDOW_MS;
    });

    return freshEntries
      .sort((a, b) => {
        if (a.isActiveOsw && !b.isActiveOsw) return -1;
        if (!a.isActiveOsw && b.isActiveOsw) return 1;

        const aRead = readChapterIdSet.has(String(a.chapter.id));
        const bRead = readChapterIdSet.has(String(b.chapter.id));

        if (aRead !== bRead) return aRead ? 1 : -1;

        const seriesA = seriesList.find((s: any) => s.slug === a.chapter.series_slug);
        const seriesB = seriesList.find((s: any) => s.slug === b.chapter.series_slug);
        const aIsFreshDebut = isWithin24HourDebutSpotlight(
          seriesA,
          a.latestSeriesActivityMs,
          seriesList
        );
        const bIsFreshDebut = isWithin24HourDebutSpotlight(
          seriesB,
          b.latestSeriesActivityMs,
          seriesList
        );
        if (aIsFreshDebut && !bIsFreshDebut) return -1;
        if (!aIsFreshDebut && bIsFreshDebut) return 1;

        return b.latestSeriesActivityMs - a.latestSeriesActivityMs;
      })
      .map(entry => ({
        ...entry.chapter,
        isActiveOsw: entry.isActiveOsw,
        isAlreadyRead: readChapterIdSet.has(String(entry.chapter.id)),
        publish_at:
          entry.latestSeriesActivityMs > 0
            ? new Date(entry.latestSeriesActivityMs).toISOString()
            : entry.chapter.publish_at
      }))
      .slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestChapters, seriesList, nowTick, secondTick, isPlusSubscriber, readChapterIdSet]);

  const visibleNotifications = useMemo(() => {
    const chaptersById = new Map<string, any>();
    latestChapters.forEach((ch: any) => chaptersById.set(String(ch.id), ch));

    const unifiedMap = new Map<string, any>();
    const isDismissed = (key: string) => dismissedNotifs.includes(key);

    personalWinnerNotifs.forEach((wn: any) => {
      if (!isDismissed(String(wn.id)) && !isDismissed(String(wn.dedupeKey))) {
        unifiedMap.set(wn.dedupeKey, wn);
      }
    });

    notifications.forEach((n: any) => {
      if (!n || !n.id || !n.title) return;
      const sourceKey = String(n.source_key || '');
      if (sourceKey.startsWith('winner_')) {
        const parts = sourceKey.split('_');
        const targetUid = parts.slice(2).join('_');
        if (!currentUser?.id || String(currentUser.id) !== targetUid) return;
        const dedupeKey = `custom_${n.id}`;
        if (isDismissed(String(n.id)) || isDismissed(dedupeKey)) return;
        unifiedMap.set(dedupeKey, {
          ...n,
          id: String(n.id),
          dedupeKey,
          isContestWinnerNotif: true,
          navPayload: { action: 'profile', openLoadoutTab: 'card' }
        });
      } else if (sourceKey.startsWith('chapter_')) {
        const chapId = sourceKey.replace('chapter_', '');
        const matchedChap = chaptersById.get(chapId);
        if (!matchedChap || !matchedChap.is_published) return;
        const parentSeries = seriesList.find((s: any) => s.slug === matchedChap.series_slug);
        if (!parentSeries || parentSeries.is_hidden) return;
        const effectivePublishAt = matchedChap.publish_at || n.publish_at;
        const isFreeOswOrDebut = isActiveOneShotWednesday(parentSeries, seriesList);
        if (!isFreeOswOrDebut && !isChapterReleasedForUser(effectivePublishAt, isPlusSubscriber))
          return;
        const dedupeKey = `chapter_${chapId}`;
        if (isDismissed(String(n.id)) || isDismissed(dedupeKey)) return;
        unifiedMap.set(dedupeKey, {
          ...n,
          id: String(n.id),
          dedupeKey,
          chapter_id: matchedChap.id,
          link_target: parentSeries.slug,
          thumbnail_url: matchedChap.thumbnail_url || parentSeries.cover_url || n.thumbnail_url,
          publish_at: effectivePublishAt,
          created_at: matchedChap.created_at || n.created_at
        });
      } else if (sourceKey.startsWith('series_')) {
        const sSlug = sourceKey.replace('series_', '');
        const matchedSeries = seriesList.find((s: any) => s.slug === sSlug);
        if (!matchedSeries || matchedSeries.is_hidden) return;
        const effectivePublishAt = matchedSeries.publish_at || n.publish_at;
        const isFreeOswOrDebut = isActiveOneShotWednesday(matchedSeries, seriesList);
        if (!isFreeOswOrDebut && !isReleasedYet(effectivePublishAt)) return;
        const dedupeKey = `series_${sSlug}`;
        if (isDismissed(String(n.id)) || isDismissed(dedupeKey)) return;
        unifiedMap.set(dedupeKey, {
          ...n,
          id: String(n.id),
          dedupeKey,
          link_target: matchedSeries.slug,
          thumbnail_url: matchedSeries.cover_url || matchedSeries.character_url || n.thumbnail_url,
          publish_at: effectivePublishAt,
          created_at: matchedSeries.created_at || n.created_at
        });
      } else {
        if (isDismissed(String(n.id))) return;
        if (!isChapterReleasedForUser(n.publish_at, isPlusSubscriber)) return;
        if (n.link_target && !n.link_target.startsWith('http') && n.link_target !== 'news') {
          const matchedSeries = seriesList.find((s: any) => s.slug === n.link_target);
          if (
            matchedSeries &&
            (matchedSeries.is_hidden || !isReleasedYet(matchedSeries.publish_at))
          )
            return;
        }
        unifiedMap.set(`custom_${n.id}`, { ...n, id: String(n.id), dedupeKey: `custom_${n.id}` });
      }
    });

    visibleLatestChapters.forEach((ch: any) => {
      const dedupeKey = `chapter_${ch.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey) || isDismissed(String(ch.id))) return;
      const parentSeries = seriesList.find((s: any) => s.slug === ch.series_slug);
      if (!parentSeries) return;
      const alreadyHasManualMatch = Array.from(unifiedMap.values()).some(
        existing =>
          existing.link_target === parentSeries.slug &&
          String(existing.message || '').includes(`Chapter ${ch.chapter_number}`)
      );
      if (alreadyHasManualMatch) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        chapter_id: ch.id,
        title: 'New Chapter Drop!',
        message: `${parentSeries.title} • Chapter ${ch.chapter_number}${
          ch.title ? `: "${ch.title}"` : ''
        } is now live!`,
        thumbnail_url: ch.thumbnail_url || parentSeries.cover_url || null,
        link_target: parentSeries.slug,
        publish_at: ch.publish_at || ch.created_at,
        created_at: ch.created_at
      });
    });

    seriesList.forEach((s: any) => {
      if (!s?.slug || s.is_hidden) return;
      const effectiveSeriesDate = s.publish_at || s.created_at;
      if (!isRecentAddition(effectiveSeriesDate, 14)) return;
      const dedupeKey = `series_${s.slug}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      const hasCustomSeriesNotif = Array.from(unifiedMap.values()).some(
        existing =>
          existing.link_target === s.slug &&
          String(existing.title || '').toLowerCase().includes('series')
      );
      if (hasCustomSeriesNotif) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Series Drop!',
        message: `${s.title}${
          s.creator_name ? ` by ${s.creator_name}` : ''
        } is now on Saturday AM! Tap to start reading.`,
        thumbnail_url: s.cover_url || s.character_url || null,
        link_target: s.slug,
        publish_at: effectiveSeriesDate,
        created_at: s.created_at || effectiveSeriesDate
      });
    });

    const seenCreatorNames = new Set<string>();
    recentCreators.forEach((cr: any) => {
      if (!cr?.name || cr.is_visible === false) return;
      const cleanName = String(cr.name).trim();
      const normName = cleanName.toLowerCase();
      if (seenCreatorNames.has(normName)) return;
      seenCreatorNames.add(normName);
      if (!isRecentAddition(cr.created_at, 14)) return;
      const dedupeKey = `creator_${normName.replace(/\s+/g, '_')}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      const parentSeries = seriesList.find((s: any) => s.slug === cr.series_slug);
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'Meet the Creator!',
        message: `${cleanName}${
          parentSeries?.title ? ` (${parentSeries.title})` : ''
        } has been added to the Creators Roster. Tap to view their bio & works!`,
        thumbnail_url:
          cr.avatar_url ||
          parentSeries?.creator_avatar ||
          parentSeries?.cover_url ||
          `${CLOUDFLARE_BASE_URL}/assets/creator-avatar.jpg`,
        navPayload: { action: 'creators', targetCreatorName: cleanName },
        publish_at: cr.created_at,
        created_at: cr.created_at
      });
    });

    recentCharacters.forEach((ch: any) => {
      if (!ch?.id || !ch?.name || ch.is_hidden) return;
      if (!isRecentAddition(ch.created_at, 14)) return;
      const dedupeKey = `character_${ch.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      const parentSeries = seriesList.find((s: any) => s.slug === ch.series_slug);
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Character Unlocked!',
        message: `${ch.name}${
          parentSeries?.title ? ` from ${parentSeries.title}` : ''
        } joined the Character Roster! Tap to inspect their combat file.`,
        thumbnail_url: ch.headshot_url || parentSeries?.cover_url || null,
        navPayload: {
          action: 'characters',
          targetCharacterId: ch.id,
          targetCharacterName: ch.name
        },
        publish_at: ch.created_at,
        created_at: ch.created_at
      });
    });

    (cardSkins || []).forEach((skin: any) => {
      if (!skin?.id || skin.is_active === false || !isRecentAddition(skin.created_at, 14)) return;
      const dedupeKey = `skin_${skin.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Hype Card Skin!',
        message: `The "${skin.name}" Hype Card skin is now available in the Vault! Tap to equip it to your pass.`,
        thumbnail_url: skin.image_url || null,
        navPayload: { action: 'profile', openLoadoutTab: 'card' },
        publish_at: skin.created_at,
        created_at: skin.created_at
      });
    });

    (vaultAvatars || []).forEach((av: any) => {
      if (!av?.id || !isRecentAddition(av.created_at, 14)) return;
      const dedupeKey = `avatar_${av.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Avatar Art Added!',
        message: `New "${
          av.name || 'Character'
        }" avatar art is live! Tap to customize your profile avatar.`,
        thumbnail_url: av.image_url || null,
        navPayload: { action: 'profile', openLoadoutTab: 'art' },
        publish_at: av.created_at,
        created_at: av.created_at
      });
    });

    (vaultFrames || []).forEach((fr: any) => {
      if (!fr?.id || fr.is_active === false || !isRecentAddition(fr.created_at, 14)) return;
      const dedupeKey = `frame_${fr.id}`;
      if (unifiedMap.has(dedupeKey) || isDismissed(dedupeKey)) return;
      unifiedMap.set(dedupeKey, {
        id: dedupeKey,
        dedupeKey,
        title: 'New Border Frame Added!',
        message: `The "${fr.name}" (${
          fr.tier || 'Basic'
        }) border frame has been added! Tap to preview & equip it.`,
        thumbnail_url: `${CLOUDFLARE_BASE_URL}/other%20icons/Hype%20flame.png`,
        navPayload: { action: 'profile', openLoadoutTab: 'frame' },
        publish_at: fr.created_at,
        created_at: fr.created_at
      });
    });

    return Array.from(unifiedMap.values())
      .sort((a, b) => {
        if (a.isContestWinnerNotif && !b.isContestWinnerNotif) return -1;
        if (!a.isContestWinnerNotif && b.isContestWinnerNotif) return 1;
        return (
          new Date(b.publish_at || b.created_at || 0).getTime() -
          new Date(a.publish_at || a.created_at || 0).getTime()
        );
      })
      .slice(0, 20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    notifications,
    personalWinnerNotifs,
    visibleLatestChapters,
    latestChapters,
    recentCreators,
    recentCharacters,
    cardSkins,
    vaultAvatars,
    vaultFrames,
    seriesList,
    dismissedNotifs,
    nowTick,
    isPlusSubscriber,
    currentUser?.id,
    notifRefreshTick
  ]);

  const hasUnreadWinnerGoldNotif = useMemo(
    () => visibleNotifications.some((n: any) => Boolean(n.isContestWinnerNotif)),
    [visibleNotifications]
  );

  const fetchGlobalNotifications = async () => {
    try {
      const { data: notifData } = await supabase
        .from('app_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);
      if (notifData) {
        const validData = notifData.filter(n => n && n.id && n.title);
        setNotifications(validData);
        memNotifications = validData;
      }
    } catch (e) {
      console.error('Error fetching notifs:', e);
    }
  };

  useEffect(() => {
    const savedDismissed = JSON.parse(localStorage.getItem('am_dismissed_notifs') || '[]');
    setDismissedNotifs(savedDismissed);

    const fetchHomeData = async (force = false) => {
      if (
        !force &&
        memHeroSlides &&
        memHomeSections &&
        memLatestChapters &&
        Date.now() - lastHomeFetchTime < 3 * 60 * 1000
      ) {
        setHeroSlides(memHeroSlides);
        setHomeSections(memHomeSections);
        setLatestChapters(memLatestChapters);
        if (memSeriesHeroRegistry) setSeriesHeroRegistry(memSeriesHeroRegistry);
        if (memRecentCreators) setRecentCreators(memRecentCreators);
        if (memRecentCharacters) setRecentCharacters(memRecentCharacters);
        setIsLoadingSlides(false);
        return;
      }

      try {
        const [
          { data: slideData },
          { data: sectionData },
          { data: chapData },
          { data: creatorsData },
          { data: charsData },
          { data: appSettingsRow }
        ] = await Promise.all([
          supabase.from('hero_slides').select('*').order('id', { ascending: true }),
          supabase
            .from('home_sections')
            .select('title, display_order')
            .order('display_order', { ascending: true }),
          supabase
            .from('chapters')
            .select(
              'id, series_slug, chapter_number, title, thumbnail_url, is_published, publish_at, created_at'
            )
            .eq('is_published', true)
            .order('chapter_number', { ascending: true })
            .limit(2000),
          supabase
            .from('series_creators')
            .select('id, name, series_slug, avatar_url, is_visible, created_at')
            .order('id', { ascending: false })
            .limit(30),
          supabase
            .from('series_characters')
            .select('id, name, series_slug, headshot_url, is_hidden, created_at')
            .order('id', { ascending: false })
            .limit(30),
          supabase
            .from('app_settings')
            .select('leaderboard_prizes_config')
            .eq('id', 1)
            .maybeSingle(),
          fetchGlobalNotifications()
        ]);

        if (slideData) {
          const homeOnlySlides = slideData.filter((s: any) => {
            const lt = String(s.link_type || 'series');
            return (
              !lt.includes('::') ||
              lt.startsWith('home::') ||
              (isStagingEnvironment() && lt.startsWith('staging::'))
            );
          });
          setHeroSlides(homeOnlySlides);
          memHeroSlides = homeOnlySlides;
        }
        if (sectionData) {
          setHomeSections(sectionData);
          memHomeSections = sectionData;
        }
        if (chapData) {
          setLatestChapters(chapData);
          memLatestChapters = chapData;
        }
        if (creatorsData) {
          setRecentCreators(creatorsData);
          memRecentCreators = creatorsData;
        }
        if (charsData) {
          setRecentCharacters(charsData);
          memRecentCharacters = charsData;
        }
        const regMap = appSettingsRow?.leaderboard_prizes_config?.seriesReleaseHeroesV1 || {};
        setSeriesHeroRegistry(regMap);
        memSeriesHeroRegistry = regMap;
        lastHomeFetchTime = Date.now();
      } catch (err: any) {
        console.error('Error fetching home data:', err.message);
      } finally {
        setIsLoadingSlides(false);
      }
    };

    fetchHomeData();

    const handleSeriesOrChaptersUpdated = () => fetchHomeData(true);
    const handleVisibilityRefresh = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastHomeFetchTime > 5 * 60 * 1000
      )
        fetchHomeData(true);
    };

    window.addEventListener('seriesUpdated', handleSeriesOrChaptersUpdated);
    window.addEventListener('vaultUpdated', handleSeriesOrChaptersUpdated);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);
    return () => {
      window.removeEventListener('seriesUpdated', handleSeriesOrChaptersUpdated);
      window.removeEventListener('vaultUpdated', handleSeriesOrChaptersUpdated);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
    };
  }, []);

  useEffect(() => {
    if (showNotifications) fetchGlobalNotifications();
  }, [showNotifications]);

  const handleDismissNotif = (e: React.MouseEvent, notif: any) => {
    e.stopPropagation();
    const keysToDismiss = [String(notif.id), String(notif.dedupeKey || '')].filter(Boolean);
    const updated = Array.from(new Set([...dismissedNotifs, ...keysToDismiss]));
    setDismissedNotifs(updated);
    localStorage.setItem('am_dismissed_notifs', JSON.stringify(updated));
  };

  const handleClearAllNotifs = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allLoadedIds = visibleNotifications.flatMap(n =>
      [String(n.id), String(n.dedupeKey || '')].filter(Boolean)
    );
    const updated = Array.from(new Set([...dismissedNotifs, ...allLoadedIds]));
    setDismissedNotifs(updated);
    localStorage.setItem('am_dismissed_notifs', JSON.stringify(updated));
  };

  const handleNotificationClick = (n: any) => {
    setShowNotifications(false);
    if (n.navPayload) {
      if (n.navPayload.targetCreatorName)
        sessionStorage.setItem('am_target_creator', n.navPayload.targetCreatorName);
      if (n.navPayload.targetCharacterId)
        sessionStorage.setItem(
          'am_target_character_id',
          String(n.navPayload.targetCharacterId)
        );
      if (n.navPayload.targetCharacterName)
        sessionStorage.setItem(
          'am_target_character_name',
          String(n.navPayload.targetCharacterName)
        );
      if (n.navPayload.openLoadoutTab)
        sessionStorage.setItem('am_open_loadout_tab', String(n.navPayload.openLoadoutTab));
      onNavigate(n.navPayload);
      return;
    }
    if (n.link_target) {
      const target = String(n.link_target).trim();
      if (target.startsWith('http')) {
        window.open(target, '_blank');
        return;
      }
      const matchedSeries = seriesList.find((s: any) => s.slug === target);
      if (matchedSeries && !matchedSeries.is_hidden) {
        onNavigate(
          n.chapter_id ? { ...matchedSeries, autoOpenChapterId: n.chapter_id } : matchedSeries
        );
      } else onNavigate({ action: target });
    }
  };

  useEffect(() => {
    const fetchRecentReads = async (forceRefresh = false) => {
      if (isLoading || !currentUser) {
        setRecentReads([]);
        setCompletedChapterIds(new Set());
        return;
      }
      if (!forceRefresh && memRecentReads && memCompletedChapterIds) {
        setRecentReads(memRecentReads);
        setCompletedChapterIds(memCompletedChapterIds);
        return;
      }
      try {
        const [{ data: history }, { data: completedRows }] = await Promise.all([
          supabase
            .from('reading_history')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('updated_at', { ascending: false })
            .limit(25),
          supabase
            .from('completed_reads')
            .select('chapter_id')
            .eq('user_id', currentUser.id)
            .limit(500)
        ]);

        const compSet = new Set<string>(
          (completedRows || []).map((r: any) => String(r.chapter_id))
        );
        setCompletedChapterIds(compSet);
        memCompletedChapterIds = compSet;

        if (!history || history.length === 0) {
          setRecentReads([]);
          memRecentReads = [];
          return;
        }
        const allIds = history.map((h: any) => h.chapter_id);
        let chapters: any[] = [];
        if (allIds.length > 0) {
          const { data: chapterData } = await supabase
            .from('chapters')
            .select('*')
            .in('id', allIds);
          if (chapterData) chapters = chapterData;
        }

        const seenSeriesSlugs = new Set<string>();
        const combined: any[] = [];

        for (const h of history) {
          const chapIdStr = String(h.chapter_id);
          const chap = chapters.find((c: any) => String(c.id) === chapIdStr);
          if (!chap || !chap.is_published) continue;

          const slug = String(chap.series_slug || '').trim().toLowerCase();
          if (!slug || seenSeriesSlugs.has(slug)) continue;

          const series = seriesList.find(
            (s: any) => String(s.slug || '').toLowerCase() === slug
          );
          if (!series || series.is_hidden) continue;

          const isFreeOswOrDebut = isActiveOneShotWednesday(series, seriesList);
          if (
            !isFreeOswOrDebut &&
            !isChapterReleasedForUser(chap.publish_at, isPlusSubscriber)
          ) {
            continue;
          }

          seenSeriesSlugs.add(slug);

          if (compSet.has(chapIdStr)) continue;
          const totalPages = Number(chap.page_count || 0);
          if (totalPages > 1 && Number(h.page_index || 0) >= totalPages - 1) {
            continue;
          }

          combined.push({
            ...h,
            type: 'series',
            target: { ...series, action: 'series' },
            title: series.title,
            subtitle: `Chapter ${chap.chapter_number}`,
            image: chap.thumbnail_url || series.cover_url
          });
        }

        setRecentReads(combined);
        memRecentReads = combined;
      } catch (err: any) {
        console.error('Critical Error fetching recent reads:', err);
      }
    };

    fetchRecentReads();

    const handleProgressOrProfileRefresh = () => {
      memRecentReads = null;
      memCompletedChapterIds = null;
      fetchRecentReads(true);
    };

    window.addEventListener('progressUpdated', handleProgressOrProfileRefresh);
    window.addEventListener('profileUpdated', handleProgressOrProfileRefresh);
    return () => {
      window.removeEventListener('progressUpdated', handleProgressOrProfileRefresh);
      window.removeEventListener('profileUpdated', handleProgressOrProfileRefresh);
    };
  }, [seriesList, isLoading, currentUser, isPlusSubscriber]);

  // Filter Home Hero Slides by schedule + 24h Series Release Auto-Sync + One-Shot Wednesday Auto-Sync
  const activeHeroSlides = useMemo(() => {
    const now = Date.now();
    const seenReleaseSeries = new Set<string>();
    const promotedReleaseSlides: { slide: any; sortMs: number }[] = [];
    const standardSlides: any[] = [];

    for (const s of heroSlides) {
      if (s.starts_at) {
        const startMs = new Date(s.starts_at).getTime();
        if (!isNaN(startMs) && now < startMs) continue;
      }
      if (s.ends_at) {
        const endMs = new Date(s.ends_at).getTime();
        if (!isNaN(endMs) && now >= endMs) continue;
      }

      const rawType = String(s.link_type || 'series');
      const cleanType = rawType.includes('::') ? rawType.split('::')[1] : rawType;
      const targetSlug = String(s.link_target || '').trim().toLowerCase();

      if (cleanType === 'series_release_48h') {
        if (!targetSlug || seenReleaseSeries.has(targetSlug)) continue;
        const check = isSeriesReleaseSlideActive(
          targetSlug,
          seriesList,
          latestChapters,
          isPlusSubscriber
        );
        if (!check.active) continue;
        seenReleaseSeries.add(targetSlug);
        promotedReleaseSlides.push({ slide: s, sortMs: check.latestPublishMs });
        continue;
      }

      if (cleanType === 'oneshot_release') {
        if (!targetSlug || seenReleaseSeries.has(targetSlug)) continue;
        const oswCheck = isOneShotSlideActive(targetSlug, seriesList, isPlusSubscriber);
        if (!oswCheck.active) continue;
        seenReleaseSeries.add(targetSlug);
        promotedReleaseSlides.push({ slide: s, sortMs: oswCheck.sortMs });
        continue;
      }

      standardSlides.push(s);
    }

    if (seriesHeroRegistry && typeof seriesHeroRegistry === 'object') {
      for (const entry of Object.values(seriesHeroRegistry) as any[]) {
        if (!entry || entry.enabled === false) continue;
        if (!entry.desktopUrl && !entry.mobileUrl) continue;
        const slugKey = String(entry.seriesSlug || '').trim().toLowerCase();
        if (!slugKey || seenReleaseSeries.has(slugKey)) continue;

        const matchedSeries = seriesList.find(
          (sr: any) => String(sr?.slug || '').trim().toLowerCase() === slugKey
        );
        if (!matchedSeries || matchedSeries.is_hidden) continue;

        const isOneshotEntry =
          entry.mode === 'oneshot_release' || matchedSeries.home_section === 'Completed Runs';

        if (isOneshotEntry) {
          const oswCheck = isOneShotSlideActive(slugKey, seriesList, isPlusSubscriber);
          if (!oswCheck.active) continue;
          seenReleaseSeries.add(slugKey);
          promotedReleaseSlides.push({
            slide: {
              id: `auto_osw_${slugKey}`,
              desktop_url: entry.desktopUrl || entry.mobileUrl,
              mobile_url: entry.mobileUrl || entry.desktopUrl,
              link_type: 'oneshot_release',
              link_target: matchedSeries.slug
            },
            sortMs: oswCheck.sortMs
          });
        } else {
          const relCheck = isSeriesReleaseSlideActive(
            slugKey,
            seriesList,
            latestChapters,
            isPlusSubscriber
          );
          if (!relCheck.active) continue;
          seenReleaseSeries.add(slugKey);
          promotedReleaseSlides.push({
            slide: {
              id: `auto_rel_${slugKey}`,
              desktop_url: entry.desktopUrl || entry.mobileUrl,
              mobile_url: entry.mobileUrl || entry.desktopUrl,
              link_type: 'series_release_48h',
              link_target: matchedSeries.slug
            },
            sortMs: relCheck.latestPublishMs
          });
        }
      }
    }

    promotedReleaseSlides.sort((a, b) => b.sortMs - a.sortMs);
    return [...promotedReleaseSlides.map(p => p.slide), ...standardSlides];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    heroSlides,
    seriesHeroRegistry,
    seriesList,
    latestChapters,
    isPlusSubscriber,
    nowTick,
    secondTick
  ]);

  useEffect(() => {
    if (currentSlide >= activeHeroSlides.length && activeHeroSlides.length > 0) {
      setCurrentSlide(0);
    }
  }, [activeHeroSlides.length, currentSlide]);

  useEffect(() => {
    const timer = setInterval(
      () =>
        setCurrentSlide(prev =>
          activeHeroSlides.length > 0 ? (prev + 1) % activeHeroSlides.length : 0
        ),
      9000
    );
    return () => clearInterval(timer);
  }, [activeHeroSlides.length]);

  useEffect(() => {
    const handleInstantLogout = () => {
      memRecentReads = null;
      memCompletedChapterIds = null;
      setRecentReads([]);
      setCompletedChapterIds(new Set());
    };
    window.addEventListener('instantLogout', handleInstantLogout);
    return () => window.removeEventListener('instantLogout', handleInstantLogout);
  }, []);

  const handleSlideClick = (slide: any) => {
    const rawType = String(slide.link_type || 'series');
    const actualType = rawType.includes('::') ? rawType.split('::')[1] : rawType;
    const rawTarget = String(slide.link_target || '').trim();
    trackEvent('banner_click', { target: rawTarget || actualType, link_type: actualType });

    if (actualType === 'news') {
      if (rawTarget && rawTarget !== 'all' && rawTarget !== 'news') {
        try {
          sessionStorage.setItem('am_target_news_post_id', rawTarget);
        } catch {}
      }
      onNavigate({ action: 'news' });
      return;
    }
    if (actualType === 'app_view') {
      if (rawTarget === 'feedback-support') {
        window.dispatchEvent(new CustomEvent('openFeedbackSupport'));
        return;
      }
      onNavigate({ action: rawTarget || 'news' });
      return;
    }
    if (!rawTarget) return;

    if (actualType === 'external') {
      if (rawTarget.startsWith('/') || rawTarget.startsWith('?')) {
        const cleanQuery = rawTarget.replace(/^\/\?/, '?');
        const params = new URLSearchParams(cleanQuery.startsWith('?') ? cleanQuery : '');
        const itemSlug = params.get('item');
        const viewTarget = params.get('view') || rawTarget.replace(/^\//, '').split('?')[0];
        if (itemSlug) sessionStorage.setItem('am_target_store_item', itemSlug);
        if (viewTarget) {
          onNavigate({ action: viewTarget });
          return;
        }
      }

      const normalizedExternalUrl = /^https?:\/\//i.test(rawTarget)
        ? rawTarget
        : `https://${rawTarget.replace(/^\/+/, '')}`;

      const anchor = document.createElement('a');
      anchor.href = normalizedExternalUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } else if (
      actualType === 'series' ||
      actualType === 'series_release_48h' ||
      actualType === 'oneshot_release'
    ) {
      const matchedSeries = seriesList.find((s: any) => s.slug === rawTarget);
      if (matchedSeries && !matchedSeries.is_hidden) onNavigate(matchedSeries);
    }
  };

  const nextScheduledBySeries = useMemo(() => {
    const map: Record<string, string> = {};
    latestChapters.forEach((ch: any) => {
      if (!ch.is_published || !ch.publish_at) return;
      if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) {
        const existing = map[ch.series_slug];
        if (!existing || new Date(ch.publish_at).getTime() < new Date(existing).getTime()) {
          map[ch.series_slug] = ch.publish_at;
        }
      }
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestChapters, isPlusSubscriber, nowTick]);

  if (isLoading || isLoadingSlides) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center gap-4 pb-20">
        <div className="relative flex items-center justify-center animate-hype-glow">
          <img
            src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png"
            alt="Saturday AM Loading"
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
            style={{ filter: 'url(#hype-flame-color)' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-transparent text-white pb-24">
      <FeatureTutorialModal
        tutorialId="home_page_basics"
        slides={homeTutorialSlides}
        forceOpen={forceTutorial}
        onClose={() => setForceTutorial(false)}
      />

      {/* =====================================================================
          INSTANT QUICK-REDEEM & UPGRADE MODAL
      ===================================================================== */}
      {showQuickRedeemModal && (
        <div
          className="fixed inset-0 z-[7500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowQuickRedeemModal(false)}
        >
          <div
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-[0_0_50px_rgba(254,154,0,0.28)] relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setShowQuickRedeemModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-[#fe9a00]/15 border border-[#fe9a00]/50 flex items-center justify-center text-[#fe9a00] shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] block">
                  Instant Home Unlock
                </span>
                <h3 className="text-xl font-black italic uppercase text-white leading-tight">
                  Redeem Code or Autograph PIN
                </h3>
              </div>
            </div>

            <p className="text-xs text-zinc-400 font-bold leading-relaxed mb-5">
              Enter a <span className="text-white">Flash Contest Code</span>,{' '}
              <span className="text-white">5-Digit Creator Autograph PIN</span>,{' '}
              <span className="text-white">1-Year Store Key</span>, or{' '}
              <span className="text-[#fe9a00]">VIP Referral Code</span> below:
            </p>

            <form onSubmit={handleUniversalCodeSubmit} className="space-y-3">
              <input
                type="text"
                placeholder="e.g. GUNBONE-FLASH or 5-Digit PIN"
                value={quickCodeInput}
                onChange={e => setQuickCodeInput(e.target.value.toUpperCase())}
                className="w-full bg-black border border-zinc-700 rounded-xl px-4 py-3.5 text-center font-black uppercase tracking-widest text-sm text-[#fe9a00] focus:outline-none focus:border-[#fe9a00]"
                autoFocus
              />
              <button
                type="submit"
                disabled={isRedeemingQuickCode || !quickCodeInput.trim()}
                className="w-full py-3.5 bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl transition-all shadow-[0_0_20px_rgba(254,154,0,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                {isRedeemingQuickCode ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Unlocking...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Unlock Now
                  </>
                )}
              </button>
            </form>

            {quickRedeemFeedback && (
              <div
                className={`mt-4 p-4 rounded-xl border text-xs font-bold leading-relaxed ${
                  quickRedeemFeedback.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200'
                    : 'bg-red-950/70 border-red-500 text-red-200'
                }`}
              >
                <div className="flex items-center gap-2 font-black uppercase tracking-wider text-white mb-1">
                  {quickRedeemFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span>{quickRedeemFeedback.title}</span>
                </div>
                <p>{quickRedeemFeedback.message}</p>
                {quickRedeemFeedback.unlockedCreator && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickRedeemModal(false);
                      try {
                        sessionStorage.setItem('am_open_haven_tab', 'autographs');
                        sessionStorage.setItem('am_scroll_to_hype_haven', '1');
                      } catch {}
                      onNavigate({ action: 'profile' });
                    }}
                    className="mt-3 w-full py-2 bg-[#fe9a00] text-black font-black uppercase tracking-widest text-[10px] rounded-lg hover:bg-white transition-colors cursor-pointer"
                  >
                    Open Hype Haven to View Autograph
                  </button>
                )}
              </div>
            )}

            {!isPlusSubscriber && (
              <div className="mt-6 pt-5 border-t border-zinc-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white block">
                    {isVisitor ? 'New to Saturday AM?' : 'Want Unlimited Manga?'}
                  </span>
                  <span className="text-[10px] font-bold text-zinc-400">
                    {isVisitor ? (
                      'Create a Free Account to read Ch. 1-3 & earn Fandom pts!'
                    ) : (
                      <>
                        <span className="line-through text-zinc-600 mr-1">$2.99</span>$1.99/mo or{' '}
                        <span className="line-through text-zinc-600 mr-1">$35.99</span>$20/yr
                      </>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowQuickRedeemModal(false);
                    if (isVisitor && onLoginClick) onLoginClick();
                    else onNavigate({ action: 'sub' });
                  }}
                  className="px-4 py-2.5 bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 font-black uppercase tracking-widest text-[10px] rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  {isVisitor ? 'Join Free →' : 'Get PLUS →'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          STICKY NAVBAR: VISITORS -> "JOIN FREE" + "PLUS" | FREE USERS -> "👑 GET PLUS"
      ===================================================================== */}
      <nav className="sticky top-0 w-full z-[100] px-4 py-3 sm:px-6 sm:py-4 flex justify-between items-center bg-black/85 backdrop-blur-xl border-b border-white/5 shadow-2xl mb-6">
        <div
          className="flex items-center cursor-pointer flex-shrink-0"
          onClick={() => onNavigate({ action: 'home' })}
        >
          <img
            src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20Logo.png"
            alt="Saturday AM"
            className="h-9 sm:h-11 md:h-12 object-contain drop-shadow-md hover:scale-105 transition-transform"
          />
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
          {isVisitor ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate({ action: 'sub' })}
                className="hidden sm:flex whitespace-nowrap items-center gap-1 bg-zinc-900 hover:bg-yellow-300 text-yellow-300 hover:text-black border border-yellow-400/60 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all cursor-pointer"
                title="Explore Saturday AM+ PLUS Perks & Starter Bundle"
              >
                <Crown className="w-3 h-3 shrink-0" />
                <span>PLUS</span>
              </button>
              <button
                type="button"
                onClick={onLoginClick}
                className="whitespace-nowrap flex items-center gap-1.5 bg-gradient-to-r from-[#fe9a00] to-amber-400 hover:from-white hover:to-white text-black px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all shadow-[0_0_15px_rgba(254,154,0,0.45)] hover:scale-105 cursor-pointer"
                title="Create a Free Saturday AM Account"
              >
                <UserPlus className="w-3 h-3 shrink-0" />
                <span>Join Free</span>
              </button>
            </>
          ) : isFreeMember ? (
            <button
              type="button"
              onClick={() => onNavigate({ action: 'sub' })}
              className="whitespace-nowrap flex items-center gap-1.5 bg-gradient-to-r from-yellow-300 via-[#fe9a00] to-amber-400 hover:from-white hover:to-white text-black px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all shadow-[0_0_18px_rgba(254,154,0,0.5)] hover:scale-105 cursor-pointer"
              title="Upgrade to Saturday AM+ PLUS ($1.99/mo or Hype Starter Bundle)"
            >
              <Crown className="w-3 h-3 fill-black shrink-0" />
              <span>Get PLUS</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setQuickRedeemFeedback(null);
              setShowQuickRedeemModal(true);
            }}
            className="whitespace-nowrap flex items-center gap-1 bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all cursor-pointer"
            title="Redeem Flash Contest Code, Store Key, or 5-Digit Autograph PIN"
          >
            <KeyRound className="w-3 h-3 shrink-0" />
            <span className="hidden xs:inline sm:inline">Redeem</span>
          </button>

          {!currentUser ? null : (
            <div
              className="hidden sm:flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity mr-0.5"
              onClick={() => onNavigate({ action: 'profile' })}
            >
              <DecoratedAvatar
                avatarUrl={currentUser.avatar_url}
                frameId={currentUser.frame_id}
                size="w-8 h-8"
                iconSize="w-4 h-4"
              />
              {isPlusSubscriber && (
                <span className="bg-purple-900/40 border border-purple-500 text-purple-400 px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-black tracking-widest uppercase">
                  PLUS
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleHardRefresh}
            disabled={isRefreshingApp}
            className="p-2 bg-zinc-900 border border-zinc-700 rounded-full hover:bg-[#fe9a00] hover:border-[#fe9a00] group transition-all cursor-pointer"
            title="Refresh App & Clear Cache"
          >
            <RefreshCw
              className={`w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 group-hover:text-black transition-colors ${
                isRefreshingApp ? 'animate-spin text-[#fe9a00]' : ''
              }`}
            />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 bg-zinc-900 border border-zinc-700 rounded-full hover:bg-[#fe9a00] hover:border-[#fe9a00] group transition-all relative cursor-pointer"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 group-hover:text-black transition-colors" />
              {visibleNotifications.length > 0 &&
                (hasUnreadWinnerGoldNotif ? (
                  <span
                    title="You won a Monthly Leaderboard Prize!"
                    className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-gradient-to-tr from-yellow-300 via-[#fe9a00] to-amber-500 rounded-full border-2 border-black shadow-[0_0_12px_rgba(254,154,0,1)] animate-bounce"
                  />
                ) : (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-zinc-900 animate-pulse" />
                ))}
            </button>
            {showNotifications && (
              <>
                <div className="fixed inset-0 z-[190]" onClick={() => setShowNotifications(false)} />
                <div className="absolute top-full mt-2 right-0 w-72 sm:w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-[200] animate-fade-in-up">
                  <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-black/50">
                    <h3 className="font-black italic uppercase text-white tracking-widest text-sm">
                      Updates
                    </h3>
                    <div className="flex items-center gap-3">
                      {visibleNotifications.length > 0 && (
                        <button
                          onClick={handleClearAllNotifs}
                          className="text-[9px] text-zinc-500 hover:text-white uppercase tracking-widest font-black cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                      <button
                        onClick={() => setShowNotifications(false)}
                        className="text-zinc-500 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="max-h-96 min-h-[120px] overflow-y-auto no-scrollbar relative bg-black/20">
                    {visibleNotifications.length === 0 ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                        <CheckCircle className="w-8 h-8 text-zinc-700 mb-3" />
                        <span className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest">
                          You&apos;re all caught up
                        </span>
                      </div>
                    ) : (
                      visibleNotifications.map(n => (
                        <div
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={`relative group p-4 border-b cursor-pointer flex gap-3.5 transition-colors pr-10 ${
                            n.isContestWinnerNotif
                              ? 'bg-gradient-to-r from-amber-950/80 via-zinc-900 to-black border-[#fe9a00] hover:from-amber-900/80 shadow-[inset_0_0_20px_rgba(254,154,0,0.25)]'
                              : 'border-zinc-800/50 hover:bg-zinc-800'
                          }`}
                        >
                          <button
                            onClick={e => handleDismissNotif(e, n)}
                            className="absolute top-2 right-2 p-1.5 text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 rounded-full z-10 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          {n.thumbnail_url && (
                            <img
                              src={n.thumbnail_url}
                              className={`w-12 h-12 rounded object-cover flex-shrink-0 border bg-black ${
                                n.isContestWinnerNotif
                                  ? 'border-2 border-[#fe9a00] shadow-[0_0_10px_rgba(254,154,0,0.7)]'
                                  : 'border-zinc-700'
                              }`}
                              alt="Notification"
                            />
                          )}
                          <div className="flex flex-col justify-center w-full min-w-0">
                            <span
                              className={`font-black text-xs uppercase tracking-wider truncate ${
                                n.isContestWinnerNotif ? 'text-[#fe9a00]' : 'text-white'
                              }`}
                            >
                              {n.title}
                            </span>
                            <span className="text-zinc-200 text-[10px] font-bold mt-1 line-clamp-3">
                              {n.message}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={onMenuToggle}
            className="p-2 bg-zinc-900 border border-zinc-700 hover:bg-[#fe9a00] hover:border-[#fe9a00] group rounded-full transition-colors cursor-pointer"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 group-hover:text-black transition-colors" />
          </button>
        </div>
      </nav>

      <div className="px-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl md:text-3xl font-black italic uppercase text-white drop-shadow-md">
            Discover
          </h1>
          <TutorialHelpButton onClick={() => setForceTutorial(true)} />
        </div>

        {/* Hero Banner Carousel with Left/Right Arrows & Scheduled Auto-Swaps */}
        {activeHeroSlides.length > 0 && (
          <div className="mb-8 w-full flex flex-col items-center">
            <div className="w-full relative overflow-hidden rounded-lg mb-4 aspect-[2/3] md:aspect-[3/1] bg-zinc-900/80 border border-zinc-800/50 shadow-xl group">
              {activeHeroSlides.map((slide, index) => (
                <div
                  key={slide.id}
                  onClick={() => handleSlideClick(slide)}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out cursor-pointer ${
                    index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                >
                  <img
                    src={slide.mobile_url}
                    alt={`Slide ${index}`}
                    className="md:hidden w-full h-full object-cover"
                  />
                  <img
                    src={slide.desktop_url}
                    alt={`Slide ${index}`}
                    className="hidden md:block w-full h-full object-cover"
                  />
                </div>
              ))}

              {activeHeroSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setCurrentSlide(
                        prev => (prev - 1 + activeHeroSlides.length) % activeHeroSlides.length
                      );
                    }}
                    aria-label="Previous slide"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setCurrentSlide(prev => (prev + 1) % activeHeroSlides.length);
                    }}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center gap-2">
                    {activeHeroSlides.map((_, index) => (
                      <button
                        key={index}
                        onClick={e => {
                          e.stopPropagation();
                          setCurrentSlide(index);
                        }}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          index === currentSlide
                            ? 'bg-[#fe9a00] w-6'
                            : 'bg-white/50 w-1.5 hover:bg-white'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Latest Chapters Slider (Strict 3-Day Freshness Window + Inline PLUS Early Access CTA) */}
        {visibleLatestChapters.length > 0 ? (
          <div className="mb-10 relative group px-2">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-3">
                <svg
                  className="w-5 h-5 text-[#fe9a00] ml-1 drop-shadow-[0_0_8px_rgba(254,154,0,0.8)] shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <polygon points="0,0 8,0 8,24 0,24" />
                  <polygon points="10,0 24,0 24,14 10,8" />
                  <polygon points="10,10 24,16 24,24 10,24" />
                </svg>
                <h2 className="text-xl font-black text-white tracking-wider uppercase drop-shadow-md">
                  Latest Chapters
                </h2>

                {!isPlusSubscriber && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ action: 'sub' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/75 hover:bg-[#fe9a00] text-amber-200 hover:text-black border border-[#fe9a00]/60 text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-[#fe9a00] fill-current" />
                    <span>PLUS Reads 12h Early + $1.99 Packs →</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(latestChaptersScrollRef, 'left')}
                  aria-label="Scroll Latest Chapters left"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(latestChaptersScrollRef, 'right')}
                  aria-label="Scroll Latest Chapters right"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            <div
              ref={latestChaptersScrollRef}
              className="flex overflow-x-auto gap-4 pb-4 scroll-smooth snap-x no-scrollbar items-start"
            >
              {visibleLatestChapters.map(chapter => {
                const seriesData =
                  seriesList.find((s: any) => s.slug === chapter.series_slug) || {};
                const isOswUnlockedNow =
                  Boolean(chapter.isActiveOsw) ||
                  (isActiveOneShotWednesday(seriesData, seriesList) &&
                    getOneShotRemainingMs(seriesData, seriesList) > 0);
                const freeOneshotCountdown = isOswUnlockedNow
                  ? getOneShotFreeCountdown(seriesData, seriesList)
                  : null;
                const isDebutOneshot =
                  isOswUnlockedNow && isInOneShotDebutWindow(seriesData, seriesList);
                const showNewBadge = isNewRelease(chapter.publish_at, chapter.created_at);

                return (
                  <div
                    key={chapter.id}
                    onClick={() =>
                      onNavigate(
                        String(chapter.id).startsWith('osw_')
                          ? seriesData
                          : { ...seriesData, autoOpenChapterId: chapter.id }
                      )
                    }
                    className={`w-[45%] sm:w-[35%] md:w-[25%] flex-shrink-0 cursor-pointer group/card snap-start flex flex-col transition-opacity ${
                      chapter.isAlreadyRead && !isOswUnlockedNow
                        ? 'opacity-75 hover:opacity-100'
                        : ''
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-lg aspect-square border-[1px] ${
                        isOswUnlockedNow
                          ? 'border-[#fe9a00] shadow-[0_0_25px_rgba(254,154,0,0.65)]'
                          : 'border-[#fe9a00]/50 shadow-[0_0_20px_rgba(254,154,0,0.4)]'
                      } group-hover/card:-translate-y-1 group-hover/card:border-[#fe9a00] group-hover/card:shadow-[0_0_30px_rgba(254,154,0,0.8)] transition-all duration-300`}
                    >
                      <img
                        src={
                          chapter.thumbnail_url ||
                          seriesData.cover_url ||
                          `${CLOUDFLARE_BASE_URL}/assets/placeholder-thumb.jpg`
                        }
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: chapter.thumbnail_position || '50% 50%',
                          transform: `scale(${(chapter.thumbnail_scale || 100) / 100})`
                        }}
                        alt="Chapter Thumbnail"
                      />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-12 flex items-center justify-between">
                        <p className="text-[#fe9a00] font-black text-[10px] uppercase tracking-widest drop-shadow-[0_0_5px_rgba(254,154,0,0.8)]">
                          {isOswUnlockedNow ? 'ONE-SHOT WED' : `CH. ${chapter.chapter_number}`}
                        </p>
                        {chapter.isAlreadyRead && !isOswUnlockedNow && (
                          <span className="text-[8px] font-black uppercase tracking-widest bg-zinc-900/90 text-zinc-400 border border-zinc-700 px-1.5 py-0.5 rounded">
                            Read
                          </span>
                        )}
                      </div>
                      {freeOneshotCountdown ? (
                        <div className="absolute top-1.5 right-1.5 z-30 bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-tight px-2 py-0.5 rounded shadow-[0_0_12px_rgba(254,154,0,0.95)] flex items-center gap-1 pointer-events-none animate-pulse">
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>
                            {isDebutOneshot
                              ? `48H FREE: ${freeOneshotCountdown}`
                              : `FREE OSW: ${freeOneshotCountdown}`}
                          </span>
                        </div>
                      ) : (
                        showNewBadge &&
                        !chapter.isAlreadyRead && (
                          <div className="absolute top-1.5 right-1.5 z-30 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                            NEW!
                          </div>
                        )
                      )}
                    </div>
                    <div className="mt-3 px-1 flex flex-col flex-1">
                      <h3 className="text-white font-bold text-xs truncate group-hover/card:text-[#fe9a00] transition-colors">
                        {seriesData.title}
                      </h3>
                      <p className="text-zinc-400 text-[10px] font-bold truncate mt-0.5">
                        {isOswUnlockedNow
                          ? `⚡ Unlocked Today • Ch. ${chapter.chapter_number}`
                          : chapter.title || `Chapter ${chapter.chapter_number}`}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* End-of-Reel Saturday AM+ VIP Upgrade Card (Hidden for Active PLUS Members) */}
              {!isPlusSubscriber && (
                <div
                  onClick={() => onNavigate({ action: 'sub' })}
                  className="w-[45%] sm:w-[35%] md:w-[25%] flex-shrink-0 cursor-pointer group/plus snap-start flex flex-col"
                >
                  <div className="relative overflow-hidden rounded-lg aspect-square border-2 border-[#fe9a00]/80 bg-gradient-to-br from-amber-950/75 via-zinc-950 to-black p-4 flex flex-col justify-between shadow-[0_0_24px_rgba(254,154,0,0.3)] group-hover/plus:-translate-y-1 group-hover/plus:border-yellow-300 transition-all duration-300">
                    <span className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fe9a00] text-black text-[8px] font-black uppercase tracking-widest">
                      <Crown className="w-2.5 h-2.5 fill-black" /> VIP PASS
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-black italic uppercase tracking-tight text-white leading-tight">
                        Read Drops <span className="text-yellow-300">12h Early</span> + Unlock The Vault
                      </h4>
                      <p className="text-[9.5px] font-bold text-zinc-300 line-clamp-2">
                        100% Ad-Free • $1.99 Foil Packs • 3x Weekly Super Hypes
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-[#fe9a00] group-hover/plus:text-white">
                      <span>Get Saturday AM+</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          !isPlusSubscriber && (
            <div
              onClick={() => onNavigate({ action: 'sub' })}
              className="mb-10 rounded-2xl border border-[#fe9a00]/60 bg-gradient-to-r from-amber-950/45 via-zinc-950 to-black px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:border-[#fe9a00] transition-all shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-[#fe9a00] shrink-0" />
                <p className="text-xs font-bold text-zinc-200">
                  <strong className="text-[#fe9a00] uppercase">Saturday AM+ VIP:</strong> Read upcoming chapter drops <strong className="text-white">12 hours early</strong>, binge Completed Runs ad-free, and rip <strong className="text-yellow-300">$1.99 Booster Packs</strong>!
                </p>
              </div>
              <span className="px-4 py-2 rounded-full bg-[#fe9a00] text-black text-[10px] font-black uppercase tracking-widest shrink-0 text-center">
                Explore PLUS →
              </span>
            </div>
          )
        )}

        {/* Jump Back In Slider */}
        {recentReads.length > 0 && (
          <div className="mb-12 animate-fade-in bg-black/40 p-4 rounded-xl border border-zinc-800/50">
            <div className="flex items-center justify-between gap-3 mb-4 px-2">
              <h2 className="text-xl md:text-2xl font-black italic uppercase tracking-wider text-white drop-shadow-md">
                Jump Back In
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(recentReadsScrollRef, 'left')}
                  aria-label="Scroll Jump Back In left"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainerByRef(recentReadsScrollRef, 'right')}
                  aria-label="Scroll Jump Back In right"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-900/90 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>
            <div
              ref={recentReadsScrollRef}
              className="flex gap-4 overflow-x-auto pb-4 px-2 scroll-smooth no-scrollbar"
            >
              {recentReads.map(read => (
                <div
                  key={read.id}
                  onClick={() =>
                    onNavigate({
                      ...read.target,
                      autoOpenChapterId: read.chapter_id,
                      autoOpenPage: read.page_index
                    })
                  }
                  className="relative min-w-[140px] w-[140px] md:min-w-[180px] md:w-[180px] aspect-[2/3] rounded-xl overflow-hidden cursor-pointer group border-[1px] border-white shadow-[5px_5px_0px_0px_#fe9a00] hover:-translate-y-1 transition-all duration-300 flex-shrink-0 mb-3"
                >
                  <img
                    src={read.image}
                    alt={read.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-3 z-10">
                    <h3 className="text-white font-black uppercase text-xs md:text-sm leading-tight line-clamp-1">
                      {read.title}
                    </h3>
                    <div className="flex justify-between items-center mt-1">
                      <p className="text-[#fe9a00] font-bold text-[9px] md:text-[10px] uppercase tracking-widest">
                        {read.subtitle}
                      </p>
                      <p className="text-zinc-300 font-bold text-[8px] md:text-[9px] uppercase tracking-widest bg-black/60 px-1.5 py-0.5 rounded border border-zinc-700">
                        Pg. {read.page_index + 1}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(() => {
          const getEstCalendarInfo = (d: Date) => {
            try {
              const parts = new Intl.DateTimeFormat('en-US', {
                timeZone: 'America/New_York',
                weekday: 'short',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
              }).formatToParts(d);
              const wk = parts.find(p => p.type === 'weekday')?.value || '';
              const yr = parts.find(p => p.type === 'year')?.value || '';
              const mo = parts.find(p => p.type === 'month')?.value || '';
              const da = parts.find(p => p.type === 'day')?.value || '';
              const dowMap: Record<string, number> = {
                Sun: 0,
                Mon: 1,
                Tue: 2,
                Wed: 3,
                Thu: 4,
                Fri: 5,
                Sat: 6
              };
              return { dow: dowMap[wk] ?? d.getDay(), dateKey: `${yr}-${mo}-${da}` };
            } catch {
              return { dow: d.getDay(), dateKey: getLocalCalendarDateKey(d) };
            }
          };

          const todayEst = getEstCalendarInfo(new Date());
          const isOfficialReleaseDay =
            todayEst.dow === 1 || todayEst.dow === 3 || todayEst.dow === 6;

          const droppingTodayCounts = new Map<string, number>();
          if (isOfficialReleaseDay) {
            latestChapters.forEach((ch: any) => {
              if (!ch?.is_published || !ch?.series_slug || !ch?.publish_at) return;
              if (!isChapterReleasedForUser(ch.publish_at, isPlusSubscriber)) return;
              const chapEst = getEstCalendarInfo(new Date(ch.publish_at));
              if (chapEst.dateKey === todayEst.dateKey) {
                const slugKey = String(ch.series_slug).toLowerCase();
                droppingTodayCounts.set(slugKey, (droppingTodayCounts.get(slugKey) || 0) + 1);
              }
            });

            seriesList.forEach((s: any) => {
              if (!s?.slug || s.is_hidden) return;
              const slugKey = String(s.slug).toLowerCase();
              if (todayEst.dow === 3 && isActiveOneShotWednesday(s, seriesList)) {
                if (!droppingTodayCounts.has(slugKey)) droppingTodayCounts.set(slugKey, 1);
              } else if (isInOneShotDebutWindow(s, seriesList) && s.publish_at) {
                const sEst = getEstCalendarInfo(new Date(s.publish_at));
                if (sEst.dateKey === todayEst.dateKey && !droppingTodayCounts.has(slugKey)) {
                  droppingTodayCounts.set(slugKey, 1);
                }
              }
            });
          }

          return homeSections.map(section => {
            const seriesInSection = seriesList
              .filter(
                (s: any) =>
                  s.home_section === section.title &&
                  !s.is_hidden &&
                  isReleasedYet(s.publish_at)
              )
              .map((s: any) => {
                const dropCount = droppingTodayCounts.get(String(s.slug || '').toLowerCase()) || 0;
                return {
                  ...s,
                  isReleaseDayDrop: dropCount > 0,
                  releaseDayDropCount: dropCount
                };
              })
              .sort((a: any, b: any) => {
                if (a.isReleaseDayDrop && !b.isReleaseDayDrop) return -1;
                if (!a.isReleaseDayDrop && b.isReleaseDayDrop) return 1;
                return (a.display_order || 99) - (b.display_order || 99);
              });

            if (seriesInSection.length === 0) return null;
            return (
              <SeriesSection
                key={section.id}
                title={section.title}
                series={seriesInSection}
                onSeriesClick={onNavigate}
                currentUser={currentUser}
                userTier={userTier}
                nextScheduledBySeries={nextScheduledBySeries}
                onRequireAuth={onLoginClick}
              />
            );
          });
        })()}
      </div>
    </div>
  );
};
```
