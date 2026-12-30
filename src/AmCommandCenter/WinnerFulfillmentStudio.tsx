import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Crown, Check, Copy, Trash2 } from 'lucide-react';
import { supabase } from '../supabase';
import {
  DEFAULT_LEADERBOARD_PRIZES_CONFIG,
  normalizeFivePrizeTiers,
  type GrandPrizeStackItem,
  type LeaderboardPrizesConfig,
  type LeaderboardPrizeTierConfig,
  type PastWinnerRecord,
  type PastWinnersMonthEntry
} from '../MainViews/Leaderboard';

export const HYPE_BOX_ICON_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

export const buildRollingScheduleMonths = () => {
  const now = new Date();
  const list: { key: string; label: string }[] = [];
  for (let offset = -1; offset <= 6; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const monthName = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    list.push({
      key,
      label: offset === 0 ? monthName + ' Contest (Current Month)' : monthName + ' Contest'
    });
  }
  list.push({ key: 'default', label: 'Default / Evergreen Fallback Template' });
  return list;
};

export const UPCOMING_SCHEDULE_MONTHS = buildRollingScheduleMonths();

export const getMonthWindowFromKey = (monthKey: string) => {
  const parts = monthKey.split('-');
  const yr = Number(parts[0]) || 2026;
  const moIdx = Math.max(0, (Number(parts[1]) || 11) - 1);
  const start = new Date(yr, moIdx, 1, 0, 0, 0, 0);
  const end = new Date(yr, moIdx + 1, 1, 0, 0, 0, 0);
  return {
    monthKey,
    monthLabel: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    startIso: start.toISOString(),
    endIso: end.toISOString()
  };
};

export const getNextMonthKey = (monthKey: string): string => {
  const parts = monthKey.split('-');
  const yr = Number(parts[0]) || 2026;
  const mo = Number(parts[1]) || 11;
  const d = new Date(yr, mo, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
};

const FULFILLMENT_EXCLUDED_EMAILS = new Set([
  'odunze.oguguo@yahoo.com',
  'saturday.editorial@gmail.com',
  'demetrene.billups@gmail.com',
  'publisher@saturday-am.com',
  'rayme3000@gmail.com',
  'saturdayam.writer@gmail.com',
  'dropkickanimation@gmail.com',
  'fsimmonds4@gmail.com'
]);

const FULFILLMENT_EXCLUDED_IDS = new Set([
  'abaf26d1-c0d6-4d70-bbbe-9e1784366257',
  '53bf553c-425a-4d1c-978f-e6bc93910099',
  'c1bc4936-b192-45bb-a5c7-57900d24a030',
  '35c470b1-df48-4aa1-bd1c-68a0eb26ee92',
  '203b25d6-7c80-4161-9a13-debd7299982c',
  '79cf838d-a214-4d87-a036-b62328547840',
  '829bc0be-6b8e-42cf-ab61-54624c785c69',
  '6aa6e204-59eb-4444-8fc5-f95d628c16ab'
]);

const FULFILLMENT_EXCLUDED_USERNAMES = new Set([
  'sano2000',
  'sano2026',
  'freemium3000',
  'freeaccount3000',
  'rayme3000',
  'fred@saturday.a',
  'fredtest1',
  'fred_test_2',
  'billsup2000',
  'amapptest1',
  'amapptest2',
  'amapptest3',
  'amapptest4',
  'amapptest5',
  'amapptest6',
  'amtest5',
  'erick pedrucci',
  'franksimmonds',
  'jeyodin',
  'odunzeoguguo',
  'oscar fong',
  'stefanoromano',
  'whyt manga'
]);

const FULFILLMENT_PLACEHOLDER_NAMES = new Set([
  '',
  'saturday fan',
  'unnamed reader',
  'reader',
  'user',
  'anonymous',
  'null',
  'undefined'
]);

export const WinnerFulfillmentStudio = ({
  config,
  setConfig,
  activeSlice,
  onClearLeaderboardSlides,
  onAdvanceStudioMonth
}: {
  config: LeaderboardPrizesConfig;
  setConfig: React.Dispatch<React.SetStateAction<LeaderboardPrizesConfig>>;
  activeSlice: any;
  onClearLeaderboardSlides?: (replacementBannerUrl?: string) => Promise<void>;
  onAdvanceStudioMonth?: (nextMonthKey: string) => void;
}) => {
  const [dbArchives, setDbArchives] = useState<PastWinnersMonthEntry[]>([]);
  const [copiedShipId, setCopiedShipId] = useState<string | null>(null);

  const fetchDbArchives = useCallback(async () => {
    const { data } = await supabase
      .from('contest_archives')
      .select('month_key, month_label, season_title, hero_banner_url, winners, finalized_at')
      .order('finalized_at', { ascending: false })
      .limit(24);
    if (Array.isArray(data)) {
      setDbArchives(
        data.map((r: any) => ({
          monthKey: r.month_key,
          monthLabel: r.month_label,
          seasonTitle: r.season_title,
          heroBannerUrl: r.hero_banner_url,
          finalizedAt: r.finalized_at,
          winners: Array.isArray(r.winners) ? r.winners : []
        }))
      );
    }
  }, []);

  useEffect(() => {
    fetchDbArchives();
  }, [fetchDbArchives]);

  const defaultTargetMonth = useMemo(() => {
    const now = new Date();
    const curKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevKey =
      prevDate.getFullYear() + '-' + String(prevDate.getMonth() + 1).padStart(2, '0');
    const alreadyFinalizedPrev = (config.pastWinnersHistory || []).some(
      (h: PastWinnersMonthEntry) => h.monthKey === prevKey
    );
    if (now.getDate() <= 5 && !alreadyFinalizedPrev) {
      return prevKey;
    }
    return curKey;
  }, [config.pastWinnersHistory]);

  const [targetFinalizeMonthKey, setTargetFinalizeMonthKey] = useState<string>(defaultTargetMonth);
  const [liveTop5, setLiveTop5] = useState<PastWinnerRecord[]>([]);
  const [loadingTop5, setLoadingTop5] = useState(false);
  const [isAwarding, setIsAwarding] = useState(false);
  const [isRunningSelfTest, setIsRunningSelfTest] = useState(false);
  const [selectedSocialMonthKey, setSelectedSocialMonthKey] = useState<string>('live');
  const [winnerShopCodes, setWinnerShopCodes] = useState<Record<string, string>>({});
  const [submittedClaimsList, setSubmittedClaimsList] = useState<any[]>([]);
  const [resendKeyInput, setResendKeyInput] = useState<string>(() =>
    String(config.resendApiKey || '')
  );
  const [fulfillmentEmailsInput, setFulfillmentEmailsInput] = useState<string>(() =>
    String(config.fulfillmentEmails || 'rayme3000@gmail.com, publisher@saturday-am.com')
  );
  const [savingResendKey, setSavingResendKey] = useState(false);

  const targetMonthInfo = useMemo(
    () => getMonthWindowFromKey(targetFinalizeMonthKey),
    [targetFinalizeMonthKey]
  );

  const finalizeSlice = useMemo(() => {
    const monthSpecific = config.scheduledMonths?.[targetFinalizeMonthKey];
    if (monthSpecific && Array.isArray(monthSpecific.tiers) && monthSpecific.tiers.length > 0) {
      return {
        seasonTitle: monthSpecific.seasonTitle || config.seasonTitle,
        heroBannerUrl: monthSpecific.heroBannerUrl || config.heroBannerUrl,
        grandPrizeItems: monthSpecific.grandPrizeItems || config.grandPrizeItems,
        tiers: normalizeFivePrizeTiers(monthSpecific.tiers, monthSpecific.grandPrizeItems)
      };
    }
    return activeSlice;
  }, [config, targetFinalizeMonthKey, activeSlice]);

  useEffect(() => {
    if (liveTop5.length === 0) return;
    const tiersList: LeaderboardPrizeTierConfig[] = finalizeSlice.tiers || [];
    const rank4 = tiersList.find(t => t.place === 4);
    setWinnerShopCodes(prev => {
      const next = { ...prev };
      liveTop5.forEach(w => {
        if (next[w.user_id] !== undefined && next[w.user_id] !== '') return;
        const tCfg =
          w.rank === 5
            ? rank4 || tiersList.find(t => t.place === 5)
            : tiersList.find(t => t.place === w.rank);
        const rawBaked = String(tCfg?.storeDiscountCode || '').trim();
        if (!rawBaked) return;
        const parts = rawBaked
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        if (w.rank === 4 && parts.length >= 1) next[w.user_id] = parts[0];
        else if (w.rank === 5 && parts.length >= 2) next[w.user_id] = parts[1];
        else if (parts[0]) next[w.user_id] = parts[0];
      });
      return next;
    });
  }, [liveTop5, finalizeSlice]);

  const handleSaveEmailConfigAndTest = async (sendTestPing: boolean) => {
    const cleanKey = resendKeyInput.trim();
    const cleanRecipients =
      fulfillmentEmailsInput.trim() || 'rayme3000@gmail.com, publisher@saturday-am.com';
    if (cleanKey && !cleanKey.startsWith('re_')) {
      alert(
        'Resend API keys start with re_ (or leave blank to use automatic FormSubmit delivery).'
      );
      return;
    }
    setSavingResendKey(true);
    try {
      const nextCfg = { ...config, resendApiKey: cleanKey, fulfillmentEmails: cleanRecipients };
      setConfig(nextCfg);
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextCfg));
      await supabase.from('app_settings').upsert({ id: 1, leaderboard_prizes_config: nextCfg });
      if (cleanKey) {
        await supabase.from('app_settings').update({ resend_api_key: cleanKey }).eq('id', 1);
      }

      if (!sendTestPing) {
        alert('Saved fulfillment email settings!');
        return;
      }

      const { data } = await supabase.functions.invoke('submit-winner-claim', {
        body: {
          testPingOnly: true,
          overrideResendKey: cleanKey,
          overrideRecipients: cleanRecipients
        }
      });

      if (data?.emailSent) {
        alert('Test email sent via Resend to: ' + (data.deliveredTo || []).join(', ') + '!');
        return;
      }

      const recList = cleanRecipients
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(s => s.includes('@'));
      const fsSent: string[] = [];
      for (const em of recList) {
        try {
          const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(em), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              _subject: '[TEST] Saturday AM Winner Fulfillment Email Connected!',
              Status: 'Connected! Winner shipping claims will arrive in this inbox.',
              Recipients: recList.join(', ')
            })
          });
          if (r.ok) fsSent.push(em);
        } catch {}
      }
      if (fsSent.length > 0) {
        alert(
          'Test email sent to: ' +
            fsSent.join(', ') +
            '!\n\nIf this is your first time using keyless FormSubmit on that address, click "Activate Form" inside that email once.'
        );
      } else {
        alert('Could not reach email service — verify recipient email address.');
      }
    } finally {
      setSavingResendKey(false);
    }
  };

  const fetchSubmittedClaims = useCallback(async () => {
    const { data } = await supabase
      .from('winner_prize_claims')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (Array.isArray(data)) setSubmittedClaimsList(data);
  }, []);

  useEffect(() => {
    fetchSubmittedClaims();
    window.addEventListener('winnerClaimsUpdated', fetchSubmittedClaims);
    return () => window.removeEventListener('winnerClaimsUpdated', fetchSubmittedClaims);
  }, [fetchSubmittedClaims]);

  const fetchLiveTop5Standings = useCallback(async () => {
    setLoadingTop5(true);
    try {
      const { startIso, endIso } = targetMonthInfo;
      const [
        { data: profiles },
        { data: reads },
        { data: readHistory },
        { data: hypes },
        { data: comments },
        { data: reacts },
        { data: sLikes },
        { data: cLikes },
        { data: charLikes },
        { data: crLikes },
        { data: tips },
        { data: telemetry }
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select(
            'id, username, avatar_url, avatar_frame_id, fandom_score, role, is_admin, email, linked_creator_name'
          ),
        supabase
          .from('completed_reads')
          .select('user_id, chapter_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('reading_history')
          .select('user_id, updated_at')
          .gte('updated_at', startIso)
          .lt('updated_at', endIso),
        supabase
          .from('hypes')
          .select('user_id, target_type, created_at')
          .neq('target_type', 'comment')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('series_comments')
          .select('user_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('page_reacts')
          .select('user_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('series_likes')
          .select('user_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('chapter_likes')
          .select('user_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('character_likes')
          .select('user_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('creator_likes')
          .select('user_id, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('creator_tips')
          .select('*')
          .gte('created_at', startIso)
          .lt('created_at', endIso),
        supabase
          .from('telemetry_events')
          .select('user_id, event_type, metadata, created_at')
          .gte('created_at', startIso)
          .lt('created_at', endIso)
          .limit(20000)
      ]);

      const excludedRoles = new Set([
        'creator',
        'core_creator',
        'staff',
        'influencer',
        'admin',
        'moderator'
      ]);
      const validFanMap = new Map<string, any>();
      (profiles || []).forEach((p: any) => {
        const uid = String(p.id || '').trim();
        const uname = String(p.username || '').trim();
        const lowerUname = uname.toLowerCase();
        const lowerEmail = String(p.email || '').trim().toLowerCase();
        const role = String(p.role || 'reader').trim().toLowerCase();

        if (
          !uid ||
          !uname ||
          FULFILLMENT_PLACEHOLDER_NAMES.has(lowerUname) ||
          Boolean(p.is_admin) ||
          Boolean(String(p.linked_creator_name || '').trim()) ||
          FULFILLMENT_EXCLUDED_IDS.has(uid) ||
          excludedRoles.has(role) ||
          FULFILLMENT_EXCLUDED_EMAILS.has(lowerEmail) ||
          FULFILLMENT_EXCLUDED_USERNAMES.has(lowerUname) ||
          lowerUname.includes('test') ||
          lowerEmail.includes('test')
        ) {
          return;
        }
        validFanMap.set(uid, p);
      });

      const scores = new Map<string, number>();
      const loginDays = new Map<string, Set<string>>();

      const toLocalDayKey = (rawDt: any): string => {
        if (!rawDt) return '';
        const d = new Date(rawDt);
        if (isNaN(d.getTime())) return String(rawDt).slice(0, 10);
        return (
          d.getFullYear() +
          '-' +
          String(d.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(d.getDate()).padStart(2, '0')
        );
      };

      const addPts = (uidRaw: any, pts: number, dt?: any) => {
        const id = String(uidRaw || '').trim();
        if (!validFanMap.has(id)) return;
        if (pts > 0) scores.set(id, (scores.get(id) || 0) + pts);
        if (dt) {
          const dayKey = toLocalDayKey(dt);
          if (dayKey) {
            if (!loginDays.has(id)) loginDays.set(id, new Set());
            loginDays.get(id)!.add(dayKey);
          }
        }
      };

      (tips || []).forEach((t: any) => addPts(t.donor_user_id || t.user_id, 0, t.created_at));

      const seenReads = new Set<string>();
      (reads || []).forEach((r: any) => {
        const k = r.user_id + '_' + r.chapter_id;
        if (!seenReads.has(k)) {
          seenReads.add(k);
          addPts(r.user_id, 10, r.created_at);
        } else {
          addPts(r.user_id, 0, r.created_at);
        }
      });

      (readHistory || []).forEach((rh: any) => addPts(rh.user_id, 0, rh.updated_at));
      const monthlyHypeCapMap = new Map<string, number>();
      (hypes || []).forEach((h: any) => {
        const uidStr = String(h.user_id || '').trim();
        const used = monthlyHypeCapMap.get(uidStr) || 0;
        if (used < 5) {
          monthlyHypeCapMap.set(uidStr, used + 1);
          addPts(h.user_id, 10, h.created_at);
        } else {
          addPts(h.user_id, 0, h.created_at);
        }
      });
      (comments || []).forEach((c: any) => addPts(c.user_id, 3, c.created_at));
      (reacts || []).forEach((pr: any) => addPts(pr.user_id, 2, pr.created_at));
      (sLikes || []).forEach((l: any) => addPts(l.user_id, 1, l.created_at));
      (cLikes || []).forEach((l: any) => addPts(l.user_id, 1, l.created_at));
      (charLikes || []).forEach((l: any) => addPts(l.user_id, 1, l.created_at));
      (crLikes || []).forEach((l: any) => addPts(l.user_id, 1, l.created_at));

      const seenAuthorNotes = new Set<string>();
      const authorNoteDailyCount = new Map<string, number>();
      const seenShareByDay = new Map<string, Set<string>>();

      (telemetry || []).forEach((te: any) => {
        const uid = te.user_id ? String(te.user_id).trim() : '';
        if (!uid || !validFanMap.has(uid)) return;
        addPts(uid, 0, te.created_at);

        const evType = String(te.event_type || '').toLowerCase();
        const meta = te.metadata || {};
        const dayKey = toLocalDayKey(te.created_at);

        if (evType === 'author_note_open') {
          const hId = String(meta.hotspot_id || '');
          const uniqueKey = hId ? uid + '_' + hId : uid + '_' + te.created_at;
          const dayCapKey = uid + '_' + dayKey;
          const used = authorNoteDailyCount.get(dayCapKey) || 0;
          if (!seenAuthorNotes.has(uniqueKey) && used < 15) {
            seenAuthorNotes.add(uniqueKey);
            authorNoteDailyCount.set(dayCapKey, used + 1);
            addPts(uid, 1);
          }
        } else if (evType === 'share' && dayKey) {
          const sSlug = String(meta.series_slug || '').trim();
          const chId = meta.chapter_id ? String(meta.chapter_id).trim() : '';
          const shareType = String(meta.share_type || 'link');
          const targetKey = String(
            meta.target_key || sSlug + '_' + (chId || 'main') + '_' + shareType
          );
          const userDayKey = uid + '_' + dayKey;
          if (!seenShareByDay.has(userDayKey)) seenShareByDay.set(userDayKey, new Set());
          const daySet = seenShareByDay.get(userDayKey)!;
          if (!daySet.has(targetKey) && daySet.size < 3) {
            daySet.add(targetKey);
            addPts(uid, 5);
          }
        }
      });

      loginDays.forEach((dSet, uid) => {
        scores.set(uid, (scores.get(uid) || 0) + dSet.size * 5);
      });

      const candidates: any[] = [];
      validFanMap.forEach((p, id) => {
        const s = scores.get(id) || 0;
        const life = Number(p.fandom_score || 0);
        if (s > 0 || life > 0) {
          candidates.push({
            user_id: id,
            username: String(p.username).trim(),
            avatar_url: p.avatar_url || '',
            frame_id: p.avatar_frame_id || 'none',
            score: s,
            lifetime: life
          });
        }
      });

      candidates.sort((a, b) => (b.score !== a.score ? b.score - a.score : b.lifetime - a.lifetime));

      const deduped: any[] = [];
      const seenLowerNames = new Set<string>();
      for (const c of candidates) {
        const ln = c.username.toLowerCase();
        if (seenLowerNames.has(ln)) continue;
        seenLowerNames.add(ln);
        deduped.push(c);
        if (deduped.length >= 5) break;
      }

      const tiersList: LeaderboardPrizeTierConfig[] = finalizeSlice.tiers || [];
      const rank4Tier = tiersList.find(t => t.place === 4);

      const top5: PastWinnerRecord[] = deduped.map((c, idx) => {
        const place = (idx + 1) as 1 | 2 | 3 | 4 | 5;
        const matchedTier =
          place === 5
            ? rank4Tier || tiersList.find(t => t.place === 5)
            : tiersList.find(t => t.place === place);

        const itemSummary =
          Array.isArray(matchedTier?.prizeItems) && matchedTier!.prizeItems!.length > 0
            ? matchedTier!.prizeItems!.map((it: any) => it.title).filter(Boolean).join(' + ')
            : '';
        return {
          rank: place,
          user_id: c.user_id,
          username: c.username,
          avatar_url: c.avatar_url,
          frame_id: c.frame_id,
          score: c.score,
          prizeTitle: matchedTier?.title || itemSummary || 'Rank #' + place + ' Prize'
        };
      });

      setLiveTop5(top5);
    } finally {
      setLoadingTop5(false);
    }
  }, [targetMonthInfo, finalizeSlice]);

  useEffect(() => {
    fetchLiveTop5Standings();
  }, [fetchLiveTop5Standings]);

  const handleFinalizeAndAutoDropWinners = async () => {
    if (liveTop5.length === 0) return alert('No Top 5 standings found for this month yet.');
    if (
      !window.confirm(
        'Finalize ' +
          targetMonthInfo.monthLabel +
          ' Top 5 Super Fan Winners?\n\nThis will:\n1. Instantly deliver each winner’s Contest Hype Box (Booster Packs, Ultra Rare / Mystery Vault rolls & Private Store Promo Vouchers) directly to their Profile.\n2. Send Gold Winner Bell Notifications (+ Physical Shipping Form prompt for Ranks #1 & #2).\n3. Archive ' +
          targetMonthInfo.monthLabel +
          ' into Past Winners!'
      )
    )
      return;

    setIsAwarding(true);
    try {
      const { data: allHypeBoxes } = await supabase
        .from('collectable_hype_boxes')
        .select('id, fixed_booster_pack_id, fixed_bundle_items');
      const hypeBoxById = new Map<string, any>();
      (allHypeBoxes || []).forEach((hb: any) => hypeBoxById.set(String(hb.id), hb));

      const tiersList: LeaderboardPrizeTierConfig[] = finalizeSlice.tiers || [];
      const rank4Tier = tiersList.find(t => t.place === 4);

      for (const winner of liveTop5) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id, vaulted_hypes')
          .eq('id', winner.user_id)
          .maybeSingle();
        if (!prof) continue;

        const tierCfg =
          winner.rank === 5
            ? rank4Tier || tiersList.find(t => t.place === 5)
            : tiersList.find(t => t.place === winner.rank);

        const tierPrizeItems: GrandPrizeStackItem[] = Array.isArray(tierCfg?.prizeItems)
          ? tierCfg!.prizeItems!
          : winner.rank === 1
          ? finalizeSlice.grandPrizeItems || []
          : [];

        const packIdsInsideHypeBox = new Set<string>();
        tierPrizeItems.forEach(it => {
          const k = String(it.linkedStoreProductId || '');
          if (k.startsWith('hype_box_')) {
            const hb = hypeBoxById.get(k.replace('hype_box_', '').trim());
            if (hb?.fixed_booster_pack_id) {
              packIdsInsideHypeBox.add(String(hb.fixed_booster_pack_id));
            }
            const arr = hb?.fixed_bundle_items?.booster_pack_ids;
            if (Array.isArray(arr)) {
              arr.forEach((pid: any) => packIdsInsideHypeBox.add(String(pid)));
            }
          }
        });

        for (const it of tierPrizeItems) {
          const optKey = String(it.linkedStoreProductId || '');
          if (optKey.startsWith('hype_box_')) {
            const boxId = optKey.replace('hype_box_', '').trim();
            if (boxId) {
              await supabase.rpc('dispatch_hype_box_drop', {
                p_hype_box_id: boxId,
                p_audience: 'specific_user',
                p_target_user_ids: [winner.user_id],
                p_override_title: `🏆 Rank #${winner.rank} Contest Hype Box!`,
                p_override_message: `Congrats on placing #${winner.rank} in ${targetMonthInfo.monthLabel}! Unseal your Golden Contest Hype Box to claim your rewards!`,
                p_expires_in_days: 60
              });
            }
          } else if (optKey.startsWith('booster_pack_')) {
            const packId = optKey.replace('booster_pack_', '').trim();
            if (packId && !packIdsInsideHypeBox.has(packId)) {
              await supabase.from('user_hype_box_inbox').insert([
                {
                  user_id: winner.user_id,
                  title: `🏆 Rank #${winner.rank} Prize Pack!`,
                  sender_message: `Congrats on finishing #${winner.rank} in ${targetMonthInfo.monthLabel}! Rip your winning Booster Pack!`,
                  box_skin: 'contest',
                  box_snapshot: {
                    title: `🏆 Rank #${winner.rank} Prize Pack!`,
                    box_skin: 'contest',
                    fixed_booster_pack_id: packId,
                    random_rolls_count: 0
                  },
                  status: 'unopened'
                }
              ]);
            }
          }
        }

        const tierGoldBonus = Number(tierCfg?.goldHypesBonus ?? 0);
        if (tierGoldBonus > 0) {
          await supabase
            .from('profiles')
            .update({ vaulted_hypes: Number(prof.vaulted_hypes || 0) + tierGoldBonus })
            .eq('id', winner.user_id);
        }

        const discountLabel = String(tierCfg?.storeDiscountLabel || '').trim();
        const rawTierCode = String(tierCfg?.storeDiscountCode || '').trim();
        const tierCodeParts = rawTierCode
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        const fallbackTierCode =
          winner.rank === 5 && tierCodeParts.length >= 2
            ? tierCodeParts[1]
            : tierCodeParts[0] || '';
        const resolvedShopCode = String(
          winnerShopCodes[winner.user_id] ?? fallbackTierCode
        ).trim();

        const hasPhysicalItems = tierPrizeItems.some(
          it =>
            it.itemType === 'physical' ||
            Boolean(it.shippingNote) ||
            String(it.linkedStoreProductId || '').startsWith('shopify_')
        );

        if (hasPhysicalItems || resolvedShopCode) {
          const physicalSummary = tierPrizeItems
            .filter(
              it =>
                it.itemType === 'physical' ||
                Boolean(it.shippingNote) ||
                String(it.linkedStoreProductId || '').startsWith('shopify_')
            )
            .map(it => it.title)
            .filter(Boolean)
            .join(' + ');
          await supabase.from('winner_prize_claims').upsert(
            [
              {
                user_id: winner.user_id,
                username: winner.username,
                contest_month_key: targetMonthInfo.monthKey,
                contest_month_label: targetMonthInfo.monthLabel,
                rank: winner.rank,
                prize_summary: physicalSummary || winner.prizeTitle,
                shop_discount_code: resolvedShopCode || null,
                status: hasPhysicalItems ? 'pending' : 'submitted',
                is_test: false
              }
            ],
            { onConflict: 'user_id,contest_month_key,is_test' }
          );
        }

        const autoCodeSentence = resolvedShopCode
          ? ` Store Promo (${discountLabel || 'VIP Discount'}): ${resolvedShopCode} — saved privately in your Profile Vouchers!`
          : '';
        const formPromptSentence = hasPhysicalItems
          ? ' Tap here to open your Profile, unseal your Hype Box & complete your Physical Prize Shipping Form!'
          : ' Tap here to open your Profile & unseal your Contest Hype Box!';

        const notifPayload = {
          title: '🏆 Congrats! #' + winner.rank + ' Super Fan Winner!',
          message:
            `You finished #${winner.rank} in the ${targetMonthInfo.monthLabel} Super Fan Contest (${winner.prizeTitle})!` +
            autoCodeSentence +
            formPromptSentence,
          thumbnail_url: winner.avatar_url || HYPE_BOX_ICON_URL,
          link_target: 'profile',
          source_key: 'winner_' + targetMonthInfo.monthKey + '_' + winner.user_id
        };

        const { error: notifErr } = await supabase
          .from('app_notifications')
          .insert([notifPayload]);

        if (notifErr && String(notifErr.message || '').includes('source_key')) {
          const { source_key: _sk, ...basicNotif } = notifPayload;
          await supabase.from('app_notifications').insert([basicNotif]);
        }
      }

      const newHistoryEntry: PastWinnersMonthEntry = {
        monthKey: targetMonthInfo.monthKey,
        monthLabel: targetMonthInfo.monthLabel,
        seasonTitle: finalizeSlice.seasonTitle,
        heroBannerUrl: finalizeSlice.heroBannerUrl,
        finalizedAt: new Date().toISOString(),
        winners: liveTop5
      };

      await supabase.from('contest_archives').upsert(
        [
          {
            month_key: targetMonthInfo.monthKey,
            month_label: targetMonthInfo.monthLabel,
            season_title: finalizeSlice.seasonTitle || 'Top 5 Super Fans',
            hero_banner_url: finalizeSlice.heroBannerUrl || '',
            winners: liveTop5,
            tiers_snapshot: finalizeSlice.tiers || [],
            finalized_at: newHistoryEntry.finalizedAt
          }
        ],
        { onConflict: 'month_key' }
      );
      await fetchDbArchives();

      const existingHistory = Array.isArray(config.pastWinnersHistory)
        ? config.pastWinnersHistory.filter(
            (h: PastWinnersMonthEntry) => h.monthKey !== targetMonthInfo.monthKey
          )
        : [];
      const updatedHistory = [newHistoryEntry, ...existingHistory].slice(0, 6);

      const nextContestMonthKey = getNextMonthKey(targetMonthInfo.monthKey);
      const nextScheduledSlice = config.scheduledMonths?.[nextContestMonthKey];
      const nextSliceHasPublishedPrizes =
        Boolean(nextScheduledSlice) &&
        nextScheduledSlice!.status !== 'draft' &&
        !nextScheduledSlice!.cookingPrizesMode &&
        Array.isArray(nextScheduledSlice!.tiers) &&
        nextScheduledSlice!.tiers.some(
          (t: any) => t.place <= 4 && Array.isArray(t.prizeItems) && t.prizeItems.length > 0
        );

      const cleanedMonthsMap: Record<string, any> = {};
      Object.entries(config.scheduledMonths || {}).forEach(([mKey, mVal]) => {
        if (mKey > targetMonthInfo.monthKey) cleanedMonthsMap[mKey] = mVal;
      });

      const rolloverIso = new Date().toISOString();
      let nextConfig: LeaderboardPrizesConfig;

      if (nextSliceHasPublishedPrizes && nextScheduledSlice) {
        nextConfig = {
          ...config,
          ...nextScheduledSlice,
          cookingPrizesMode: false,
          status: 'published',
          publishedAt: rolloverIso,
          scheduledMonths: cleanedMonthsMap,
          pastWinnersHistory: updatedHistory
        };
        if (onClearLeaderboardSlides) {
          await onClearLeaderboardSlides(nextScheduledSlice.heroBannerUrl || '');
        }
      } else {
        const emptyCookingTiers = (config.tiers || DEFAULT_LEADERBOARD_PRIZES_CONFIG.tiers).map(
          (t: LeaderboardPrizeTierConfig) => ({
            ...t,
            title: '',
            storeDiscountLabel: '',
            perks: [],
            prizeItems: []
          })
        );
        nextConfig = {
          ...config,
          cookingPrizesMode: true,
          heroBannerUrl: '',
          grandPrizeItems: [],
          tiers: emptyCookingTiers,
          publishedAt: rolloverIso,
          scheduledMonths: cleanedMonthsMap,
          scheduledRelease: null,
          pastWinnersHistory: updatedHistory
        };
        if (onClearLeaderboardSlides) {
          await onClearLeaderboardSlides('');
        }
      }

      setConfig(nextConfig);
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
      await supabase.from('app_settings').upsert({
        id: 1,
        leaderboard_prizes_config: nextConfig
      });

      window.dispatchEvent(new Event('notificationsUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('tradingCardsUpdated'));
      window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
      window.dispatchEvent(new Event('winnerClaimsUpdated'));
      setSelectedSocialMonthKey(targetMonthInfo.monthKey);
      setTargetFinalizeMonthKey(nextContestMonthKey);
      if (onAdvanceStudioMonth) onAdvanceStudioMonth(nextContestMonthKey);
      alert(
        `SUCCESS! Finalized ${targetMonthInfo.monthLabel} Top 5 Super Fans, delivered all Contest Hype Boxes & Private Store Vouchers, and sent winner notifications!`
      );
    } catch (err: any) {
      alert('Error finalizing winners: ' + err.message);
    } finally {
      setIsAwarding(false);
    }
  };

  const handleRunSelfTestFulfillment = async () => {
    setIsRunningSelfTest(true);
    try {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Please sign in with your admin account first.');

      const { data: prof } = await supabase
        .from('profiles')
        .select(
          'id, username, avatar_url, unlocked_skins, unlocked_avatars, unlocked_autographs, vaulted_hypes'
        )
        .eq('id', user.id)
        .maybeSingle();
      if (!prof) throw new Error('Could not load your profile row.');

      sessionStorage.setItem(
        'am_pre_test_winner_snapshot',
        JSON.stringify({
          user_id: user.id,
          unlocked_skins: prof.unlocked_skins || [],
          unlocked_avatars: prof.unlocked_avatars || [],
          unlocked_autographs: prof.unlocked_autographs || [],
          vaulted_hypes: Number(prof.vaulted_hypes || 0)
        })
      );

      const rank1 =
        (finalizeSlice.tiers || []).find((t: any) => t.place === 1) || finalizeSlice.tiers?.[0];
      const rank1Items: GrandPrizeStackItem[] = Array.isArray(rank1?.prizeItems)
        ? rank1.prizeItems
        : [];
      const tierGoldBonus = Number(rank1?.goldHypesBonus ?? 0);

      const { data: allHypeBoxes } = await supabase
        .from('collectable_hype_boxes')
        .select('id, fixed_booster_pack_id, fixed_bundle_items');
      const hbMap = new Map<string, any>();
      (allHypeBoxes || []).forEach((hb: any) => hbMap.set(String(hb.id), hb));

      const packIdsInsideRank1Box = new Set<string>();
      rank1Items.forEach(it => {
        const k = String(it.linkedStoreProductId || '');
        if (k.startsWith('hype_box_')) {
          const hb = hbMap.get(k.replace('hype_box_', '').trim());
          if (hb?.fixed_booster_pack_id) packIdsInsideRank1Box.add(String(hb.fixed_booster_pack_id));
          const arr = hb?.fixed_bundle_items?.booster_pack_ids;
          if (Array.isArray(arr)) arr.forEach((p: any) => packIdsInsideRank1Box.add(String(p)));
        }
      });

      for (const it of rank1Items) {
        const key = String(it.linkedStoreProductId || '');
        if (key.startsWith('hype_box_')) {
          const bid = key.replace('hype_box_', '').trim();
          if (bid) {
            await supabase.rpc('dispatch_hype_box_drop', {
              p_hype_box_id: bid,
              p_audience: 'specific_user',
              p_target_user_ids: [user.id],
              p_override_title: '🏆 [TEST] Rank #1 Champion Hype Box!',
              p_override_message:
                '[Sandbox Dry-Run] Unseal your Champion Hype Box (Guaranteed Ultra Rare Card + Booster Pack + 20% Store Voucher)!',
              p_expires_in_days: 7
            });
          }
        } else if (key.startsWith('booster_pack_')) {
          const pid = key.replace('booster_pack_', '').trim();
          if (pid && !packIdsInsideRank1Box.has(pid)) {
            await supabase.from('user_hype_box_inbox').insert([
              {
                user_id: user.id,
                title: '🏆 [TEST] Rank #1 Prize Pack!',
                sender_message: '[Sandbox Dry-Run] Rip your winning Booster Pack!',
                box_skin: 'contest',
                box_snapshot: {
                  title: '🏆 [TEST] Rank #1 Prize Pack!',
                  box_skin: 'contest',
                  fixed_booster_pack_id: pid,
                  random_rolls_count: 0
                },
                status: 'unopened'
              }
            ]);
          }
        }
      }

      if (tierGoldBonus > 0) {
        await supabase
          .from('profiles')
          .update({ vaulted_hypes: Number(prof.vaulted_hypes || 0) + tierGoldBonus })
          .eq('id', user.id);
      }

      const physItems = rank1Items.filter(
        it =>
          it.itemType === 'physical' ||
          Boolean(it.shippingNote) ||
          String(it.linkedStoreProductId || '').startsWith('shopify_')
      );
      const physSummary =
        physItems.map(it => it.title).filter(Boolean).join(' + ') ||
        'Rank #1 Physical Merch Prize';

      await supabase
        .from('winner_prize_claims')
        .delete()
        .eq('user_id', user.id)
        .eq('is_test', true);

      const { data: claimRow, error: claimInsErr } = await supabase
        .from('winner_prize_claims')
        .insert([
          {
            user_id: user.id,
            username: prof.username || 'AdminTest',
            contest_month_key: 'TEST-' + targetMonthInfo.monthKey,
            contest_month_label: targetMonthInfo.monthLabel + ' (Sandbox Test)',
            rank: 1,
            prize_summary: physSummary,
            shop_discount_code:
              String(rank1?.storeDiscountCode || '').split(',')[0].trim() || null,
            status: 'pending',
            is_test: true
          }
        ])
        .select('id')
        .maybeSingle();

      if (claimInsErr) throw new Error(claimInsErr.message);
      if (claimRow?.id) sessionStorage.removeItem('am_claim_dismissed_' + claimRow.id);

      const testNotif = {
        title: '🏆 [TEST] Congrats! #1 Super Fan Winner!',
        message: `[Sandbox Dry-Run] Your Rank #1 Champion Hype Box & Store Voucher (${
          String(rank1?.storeDiscountCode || '').split(',')[0].trim() || 'NOV26manga20'
        }) are waiting on your Profile! Tap to unseal & complete your Physical Prize Shipping Form.`,
        thumbnail_url: prof.avatar_url || HYPE_BOX_ICON_URL,
        link_target: 'profile',
        source_key: 'winner_test-' + Date.now() + '_' + user.id
      };
      await supabase.from('app_notifications').delete().ilike('title', '%[TEST] Congrats!%');
      const { error: nErr } = await supabase.from('app_notifications').insert([testNotif]);
      if (nErr && String(nErr.message || '').includes('source_key')) {
        const { source_key: _sk, ...basicN } = testNotif;
        await supabase.from('app_notifications').insert([basicN]);
      }

      window.dispatchEvent(new Event('notificationsUpdated'));
      window.dispatchEvent(new Event('profileUpdated'));
      window.dispatchEvent(new Event('winnerClaimsUpdated'));
      window.dispatchEvent(new Event('hypeBoxInboxUpdated'));

      alert(
        'SANDBOX WINNER TEST TRIGGERED ON YOUR ACCOUNT!\n\n' +
          '1. Check Home Bell Icon -> Gold Winner Notification Dot.\n' +
          '2. Open your Profile -> Unseal your Rank #1 Champion Hype Box (20% Voucher + 100% Ultra Rare 1-Card Pack + 4-Card Booster Pack!) + Physical Shipping Modal.\n' +
          '3. Click "🧹 Reset Test" here anytime when finished!'
      );
    } catch (err: any) {
      alert('Self-test error: ' + err.message);
    } finally {
      setIsRunningSelfTest(false);
    }
  };

  const handleCleanupSelfTest = async () => {
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('winner_prize_claims').delete().eq('user_id', user.id).eq('is_test', true);
    await supabase.from('app_notifications').delete().ilike('title', '%[TEST] Congrats!%');
    await supabase
      .from('user_hype_box_inbox')
      .delete()
      .eq('user_id', user.id)
      .ilike('title', '%[TEST]%');

    const rawSnap = sessionStorage.getItem('am_pre_test_winner_snapshot');
    if (rawSnap) {
      try {
        const snap = JSON.parse(rawSnap);
        if (snap.user_id === user.id) {
          await supabase
            .from('profiles')
            .update({
              unlocked_skins: snap.unlocked_skins,
              unlocked_avatars: snap.unlocked_avatars,
              vaulted_hypes: snap.vaulted_hypes
            })
            .eq('id', user.id);
          sessionStorage.removeItem('am_pre_test_winner_snapshot');
        }
      } catch {}
    }
    window.dispatchEvent(new Event('profileUpdated'));
    window.dispatchEvent(new Event('winnerClaimsUpdated'));
    window.dispatchEvent(new Event('hypeBoxInboxUpdated'));
    alert('Cleaned up test notification, test shipping claim, and test Hype Boxes!');
  };

  const pastHistory: PastWinnersMonthEntry[] = useMemo(() => {
    const map = new Map<string, PastWinnersMonthEntry>();
    dbArchives.forEach(a => {
      if (a?.monthKey) map.set(a.monthKey, a);
    });
    (Array.isArray(config.pastWinnersHistory) ? config.pastWinnersHistory : []).forEach(a => {
      if (a?.monthKey && !map.has(a.monthKey)) map.set(a.monthKey, a);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.finalizedAt || 0).getTime() - new Date(a.finalizedAt || 0).getTime()
    );
  }, [dbArchives, config.pastWinnersHistory]);

  const activeSocialEntry =
    selectedSocialMonthKey === 'live'
      ? {
          monthKey: targetMonthInfo.monthKey,
          monthLabel: targetMonthInfo.monthLabel,
          seasonTitle: finalizeSlice.seasonTitle,
          heroBannerUrl: finalizeSlice.heroBannerUrl,
          winners: liveTop5
        }
      : pastHistory.find((h: PastWinnersMonthEntry) => h.monthKey === selectedSocialMonthKey) || {
          monthKey: targetMonthInfo.monthKey,
          monthLabel: targetMonthInfo.monthLabel,
          seasonTitle: finalizeSlice.seasonTitle,
          heroBannerUrl: finalizeSlice.heroBannerUrl,
          winners: liveTop5
        };

  const socialWinners: PastWinnerRecord[] = activeSocialEntry.winners || [];
  const firstPlace = socialWinners[0];
  const runnersUp = socialWinners.slice(1, 5);

  return (
    <div className="bg-black border-2 border-[#fe9a00]/60 rounded-2xl p-6 space-y-6 mt-6">
      <div className="space-y-4 border-b border-zinc-800 pb-5">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
            🏆 Step 2 — End-of-Month Automated Fulfillment &amp; 1:1 Social Graphic
          </span>
          <h3 className="text-lg sm:text-xl font-black italic uppercase text-white mt-0.5">
            Finalize Monthly Winners &amp; Auto-Drop Contest Hype Boxes
          </h3>
          <p className="text-[11px] text-zinc-400 font-bold mt-1">
            1 click delivers every winner&apos;s Hype Box + Booster Pack + Private Store Voucher, prompts Ranks #1–#2 for shipping, and archives the month!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
          <div className="md:col-span-5">
            <select
              value={targetFinalizeMonthKey}
              onChange={e => setTargetFinalizeMonthKey(e.target.value)}
              className="w-full h-full bg-black border border-[#fe9a00]/70 rounded-xl px-3.5 py-3 text-xs font-black text-white cursor-pointer focus:outline-none focus:border-[#fe9a00]"
            >
              {UPCOMING_SCHEDULE_MONTHS.filter(m => m.key !== 'default').map(m => (
                <option key={m.key} value={m.key}>
                  Finalize: {m.label}
                  {pastHistory.some(h => h.monthKey === m.key) ? ' ✓ (Done)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-7">
            <button
              type="button"
              disabled={isAwarding || loadingTop5 || liveTop5.length === 0}
              onClick={handleFinalizeAndAutoDropWinners}
              className="w-full h-full px-5 py-3 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(254,154,0,0.45)] cursor-pointer disabled:opacity-40 transition-all"
            >
              {isAwarding
                ? 'Finalizing & Dropping Boxes...'
                : `🏆 Finalize ${targetMonthInfo.monthLabel} & Auto-Drop Prizes`}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-emerald-950/35 border border-emerald-500/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">
            🧪 Safe End-to-End Dry Run (Only Touches YOUR Admin Account)
          </span>
          <p className="text-[11px] text-zinc-300 font-bold mt-0.5">
            Sends Rank #1&apos;s Champion Hype Box, Private Store Code, Gold Bell Dot &amp; Physical Shipping Form straight to your own Profile so you can test the entire winner flow anytime!
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isRunningSelfTest}
            onClick={handleRunSelfTestFulfillment}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-[10px] shadow-lg cursor-pointer disabled:opacity-50"
          >
            {isRunningSelfTest ? 'Running Test...' : '🧪 Test Full Winner Flow on Me'}
          </button>
          <button
            type="button"
            onClick={handleCleanupSelfTest}
            className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 font-black uppercase tracking-widest text-[10px] cursor-pointer"
          >
            🧹 Reset Test
          </button>
        </div>
      </div>

      <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
              ✉️ Physical Shipping Form Email Recipients (Ranks #1 &amp; #2)
            </span>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
              Whenever Rank #1 or #2 submits their shipping address, it emails everyone below automatically.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={savingResendKey}
              onClick={() => handleSaveEmailConfigAndTest(false)}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 font-black uppercase tracking-widest text-[10px] cursor-pointer"
            >
              Save Emails
            </button>
            <button
              type="button"
              disabled={savingResendKey}
              onClick={() => handleSaveEmailConfigAndTest(true)}
              className="px-4 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] shadow-lg cursor-pointer disabled:opacity-50"
            >
              {savingResendKey ? 'Sending...' : '✉️ Save & Send Test Email'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-7">
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              Send Winner Shipping Forms To (Comma-Separated):
            </label>
            <input
              type="text"
              value={fulfillmentEmailsInput}
              onChange={e => setFulfillmentEmailsInput(e.target.value)}
              placeholder="rayme3000@gmail.com, publisher@saturday-am.com"
              className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">
              Resend API Key (Optional — Blank Uses Keyless FormSubmit):
            </label>
            <input
              type="password"
              placeholder="Optional: re_xxxxxxxxx..."
              value={resendKeyInput}
              onChange={e => setResendKeyInput(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-[#fe9a00] outline-none"
            />
          </div>
        </div>
      </div>

      {liveTop5.length > 0 && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
              ✓ Live Top 5 Standings for {targetMonthInfo.monthLabel}
            </span>
            <span className="text-[9px] font-bold text-emerald-300">
              Ranks #3–#5 are 100% digital &amp; hands-off • Only Ranks #1–#2 receive the physical shipping form!
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
            {liveTop5.map(w => (
              <div
                key={w.user_id}
                className="bg-black border border-zinc-800 rounded-xl p-2.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black italic text-[#fe9a00]">#{w.rank}</span>
                    <span className="text-[9px] font-black text-zinc-400">
                      {w.score.toLocaleString()} pts
                    </span>
                  </div>
                  <p className="text-xs font-black text-white truncate mt-0.5">{w.username}</p>
                  <p className="text-[8px] font-bold text-zinc-400 line-clamp-2 mt-0.5">
                    {w.prizeTitle}
                  </p>
                </div>
                <input
                  type="text"
                  placeholder="Auto Promo Code..."
                  value={winnerShopCodes[w.user_id] || ''}
                  onChange={e =>
                    setWinnerShopCodes(prev => ({
                      ...prev,
                      [w.user_id]: e.target.value.trim()
                    }))
                  }
                  className="w-full bg-zinc-900 border border-emerald-500/50 rounded-lg px-2 py-1.5 text-[10px] font-mono font-black text-emerald-300 focus:border-[#fe9a00] outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {submittedClaimsList.length > 0 && (
        <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
              📦 Submitted Physical Prize Shipping Claims ({submittedClaimsList.length})
            </span>
            <button
              type="button"
              onClick={fetchSubmittedClaims}
              className="text-[9px] font-black uppercase text-zinc-400 hover:text-white cursor-pointer"
            >
              ↻ Refresh Claims
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
            {submittedClaimsList.map(cl => {
              const fullAddress = cl.address_line1
                ? `${cl.legal_full_name} — ${cl.address_line1}${
                    cl.address_line2 ? ', ' + cl.address_line2 : ''
                  }, ${cl.city}, ${cl.state_province} ${cl.postal_code}, ${cl.country} (${
                    cl.email
                  } • ${cl.phone})`
                : '';

              return (
                <div
                  key={cl.id}
                  className="bg-black border border-zinc-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-[#fe9a00]">
                        #{cl.rank} @{cl.username || 'Winner'}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-bold">
                        ({cl.contest_month_label})
                      </span>
                      <span
                        className={
                          'px-2 py-0.5 rounded text-[8px] font-black uppercase ' +
                          (cl.status === 'submitted'
                            ? 'bg-emerald-500 text-black'
                            : 'bg-amber-950 text-amber-300 border border-amber-500/40')
                        }
                      >
                        {cl.status === 'submitted'
                          ? '✓ Address & Waiver Signed'
                          : '⏳ Awaiting Winner Form'}
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-white">{cl.prize_summary}</div>
                    {fullAddress && (
                      <div className="text-[11px] text-emerald-300 font-bold">{fullAddress}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {fullAddress && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(fullAddress);
                          setCopiedShipId(String(cl.id));
                          setTimeout(() => setCopiedShipId(null), 2000);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-emerald-400 text-zinc-200 hover:text-black border border-zinc-700 text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer"
                      >
                        {copiedShipId === String(cl.id) ? (
                          <>
                            <Check className="w-3 h-3" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy Address
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Remove this claim record?')) return;
                        await supabase.from('winner_prize_claims').delete().eq('id', cl.id);
                        fetchSubmittedClaims();
                      }}
                      className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 1:1 SOCIAL WINNER GRAPHIC */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
            1:1 Social Graphic Month:
          </span>
          <select
            value={selectedSocialMonthKey}
            onChange={e => setSelectedSocialMonthKey(e.target.value)}
            className="bg-zinc-900 border border-[#fe9a00] rounded-xl px-3 py-2 text-xs font-black text-white cursor-pointer"
          >
            <option value="live">Preview Standings ({targetMonthInfo.monthLabel})</option>
            {pastHistory.map((h: PastWinnersMonthEntry) => (
              <option key={h.monthKey} value={h.monthKey}>
                Finalized: {h.monthLabel} ({h.seasonTitle})
              </option>
            ))}
          </select>
        </div>

        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
          📸 Exact 1:1 Square Frame Below — Ready to Screenshot for Instagram, X &amp; Discord!
        </span>
      </div>

      <div className="flex justify-center py-2 overflow-x-auto">
        <div className="relative w-[520px] h-[520px] aspect-square rounded-none overflow-hidden bg-zinc-950 border-2 border-[#fe9a00] shadow-[0_25px_70px_rgba(0,0,0,0.95)] flex flex-col justify-between p-6 select-none shrink-0">
          <img
            src={
              activeSocialEntry.heroBannerUrl ||
              finalizeSlice.heroBannerUrl ||
              DEFAULT_LEADERBOARD_PRIZES_CONFIG.heroBannerUrl
            }
            alt="Winners Backdrop"
            className="absolute inset-0 w-full h-full object-cover object-center scale-105 opacity-65 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/45 pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between border-b border-white/15 pb-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest inline-block mb-1 shadow">
                {activeSocialEntry.monthLabel} • Monthly Fandom Prize Pool
              </span>
              <h4 className="text-2xl font-black italic uppercase tracking-tighter text-white leading-none drop-shadow-lg">
                TOP 5 SUPER FANS
              </h4>
            </div>
            <img
              src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/SATURDAY%20AM%20Logo.png"
              alt="Saturday AM"
              className="h-9 object-contain drop-shadow-lg"
            />
          </div>

          {firstPlace ? (
            <div className="relative z-10 my-auto py-3">
              <div className="bg-gradient-to-r from-amber-950/85 via-black/90 to-black/90 border-2 border-[#fe9a00] rounded-2xl p-4 flex items-center justify-between gap-4 shadow-[0_0_35px_rgba(254,154,0,0.35)]">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={firstPlace.avatar_url || HYPE_BOX_ICON_URL}
                      alt={firstPlace.username}
                      className="w-16 h-16 rounded-full object-cover border-[3px] border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.6)]"
                    />
                    <span className="absolute -top-2 -left-2 w-7 h-7 rounded-full bg-yellow-400 text-black font-black italic text-xs flex items-center justify-center border-2 border-black shadow">
                      #1
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-widest text-yellow-400 flex items-center gap-1">
                      <Crown className="w-3 h-3 fill-yellow-400" /> #1 SUPER FAN GRAND PRIZE CHAMPION
                    </span>
                    <h5 className="text-xl font-black italic uppercase text-white truncate leading-tight mt-0.5">
                      {firstPlace.username}
                    </h5>
                    <span className="text-[9px] font-bold text-zinc-300 block truncate mt-0.5">
                      {firstPlace.prizeTitle}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-3 border-l border-white/15">
                  <span className="text-lg font-black italic text-[#fe9a00] block leading-none">
                    {(firstPlace.score || 0).toLocaleString()}
                  </span>
                  <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400">
                    Monthly Pts
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-3">
                {runnersUp.map((w: PastWinnerRecord) => (
                  <div
                    key={w.rank}
                    className="bg-black/80 backdrop-blur-md border border-white/15 rounded-xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-sm font-black italic text-[#fe9a00] w-5 shrink-0">
                        #{w.rank}
                      </span>
                      <img
                        src={w.avatar_url || HYPE_BOX_ICON_URL}
                        alt={w.username}
                        className="w-9 h-9 rounded-full object-cover border border-[#fe9a00] shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-black uppercase text-white block truncate">
                          {w.username}
                        </span>
                        <span className="text-[8px] font-bold text-zinc-400 block truncate">
                          {(w.score || 0).toLocaleString()} Monthly Pts
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="relative z-10 my-auto text-center py-12">
              <p className="text-xs font-black uppercase tracking-widest text-zinc-400">
                {loadingTop5 ? 'Calculating Standings...' : 'No Monthly Standings Yet'}
              </p>
            </div>
          )}

          <div className="relative z-10 flex items-center justify-between pt-2.5 border-t border-white/15 text-[9px] font-black uppercase tracking-widest text-zinc-300">
            <span>Read &amp; Compete on the Saturday AM App</span>
            <span className="text-[#fe9a00]">MANGAHYPE.COM</span>
          </div>
        </div>
      </div>
    </div>
  );
};