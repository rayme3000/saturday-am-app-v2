import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Crown,
  Plus,
  ChevronUp,
  ChevronDown,
  Image as ImageIcon,
  Package,
  Crop,
  Monitor,
  Smartphone,
  CheckCircle2,
  X,
  XCircle,
  Eye,
  Check,
  CreditCard,
  Layers,
  Loader2,
  Calendar,
  ShoppingBag,
  Trash2,
  BookmarkPlus,
  FolderOpen
} from 'lucide-react';
import { supabase } from '../supabase';
import { invalidateHomeHeroCache } from '../MainViews/HomePage';
import { GraphicAssetLibraryPicker } from '../Components/GraphicAssetLibraryPicker';
import { useSeriesData } from '../userSeriesData';
import {
  DEFAULT_LEADERBOARD_PRIZES_CONFIG,
  SAT_AM_SHOP_LOGO_URL,
  GOLD_HYPE_ICON_URL,
  STORE_DISCOUNT_PRESETS,
  normalizeFivePrizeTiers,
  normalizeGrandPrizeItems,
  type ShopLogoCorner,
  type ContestBannerEdge,
  type GrandPrizeStackItem,
  type LeaderboardPrizesConfig,
  type LeaderboardPrizeTierConfig,
  type PastWinnerRecord,
  type PastWinnersMonthEntry,
  type SavedPrizePoolTemplate,
  type SavedSinglePrizeTemplate
} from '../MainViews/Leaderboard';

const DEFAULT_SHOPIFY_DOMAIN = 'shopsaturdayam.com';

const CREATOR_ALIAS_GROUPS: string[][] = [
  ['odunze oguguo', 'whyt manga', 'whyt', 'odunze oguguo (whyt manga)'],
  ['jeyodin', 'jey odin'],
  ['raymond brown', 'rayme3000'],
  ['frank simmonds', 'effessart'],
  ['stefano romano', 'dropkickanimation'],
  ['erick pedrucci', 'eric pedrucci', 'erick perducci', 'eric perducci'],
  ['huzayfa umar', 'zayf', 'huzayfa umar (zayf)'],
  ['yvan soudy', 'staark', 'yvan soudy (staark)'],
  ['frederick l. jones', 'frederick jones', 'fred jones'],
  ['oscar fong', 'oscar ed fong'],
  ['jr de bard', 'j.r. de bard', 'jr debard']
];

const matchCreatorNames = (nameA?: string, nameB?: string): boolean => {
  if (!nameA || !nameB) return false;
  const cleanA = String(nameA).trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanB = String(nameB).trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleanA || !cleanB) return false;
  if (cleanA === cleanB || cleanA.includes(cleanB) || cleanB.includes(cleanA)) return true;
  for (const group of CREATOR_ALIAS_GROUPS) {
    const aIn = group.some(a => cleanA === a || cleanA.includes(a) || a.includes(cleanA));
    const bIn = group.some(b => cleanB === b || cleanB.includes(b) || b.includes(cleanB));
    if (aIn && bIn) return true;
  }
  return false;
};

const toSlideLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const getActiveCalendarMonthKey = (): string => {
  const now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
};

const buildRollingScheduleMonths = () => {
  const now = new Date();
  const list: { key: string; label: string }[] = [];
  for (let offset = -1; offset <= 6; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const monthName = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    list.push({ key, label: offset === 0 ? monthName + ' Contest (Current Month)' : monthName + ' Contest' });
  }
  list.push({ key: 'default', label: 'Default / Evergreen Fallback Template' });
  return list;
};

const UPCOMING_SCHEDULE_MONTHS = buildRollingScheduleMonths();

interface StudioAssetOption {
  id: string;
  label: string;
  type: 'card_skin' | 'avatar' | 'series_art';
  image_url: string;
}

interface StudioSignature {
  creator_name: string;
  signature_url: string;
}

interface CatalogDropdownOption {
  optionKey: string;
  group: 'shopify_merch' | 'store_bundle' | 'card_skin' | 'avatar';
  itemType: 'physical' | 'digital';
  label: string;
  tag: string;
  title: string;
  description: string;
  imageUrl: string;
  avatarUrls?: string[];
  productUrl?: string;
}

const loadCorsImage = (url: string): Promise<HTMLImageElement | null> => {
  return new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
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

const getMonthWindowFromKey = (monthKey: string) => {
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

const getNextMonthKey = (monthKey: string): string => {
  const parts = monthKey.split('-');
  const yr = Number(parts[0]) || 2026;
  const mo = Number(parts[1]) || 11;
  const d = new Date(yr, mo, 1); // mo is 1-based, so Date(yr, mo, 1) is the 1st of NEXT month!
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
};

const WinnerFulfillmentAndSocialStudio = ({
  config,
  setConfig,
  activeSlice,
  leaderboardHeroUrl,
  onClearLeaderboardSlides,
  onAdvanceStudioMonth
}: {
  config: LeaderboardPrizesConfig;
  setConfig: React.Dispatch<React.SetStateAction<LeaderboardPrizesConfig>>;
  activeSlice: any;
  leaderboardHeroUrl?: string;
  onClearLeaderboardSlides?: (replacementBannerUrl?: string) => Promise<void>;
  onAdvanceStudioMonth?: (nextMonthKey: string) => void;
}) => {
  const [dbArchives, setDbArchives] = useState<PastWinnersMonthEntry[]>([]);
  const fetchDbArchives = useCallback(async () => {
    const { data } = await supabase.from('contest_archives').select('month_key, month_label, season_title, hero_banner_url, winners, finalized_at').order('finalized_at', { ascending: false }).limit(24);
    if (Array.isArray(data)) {
      setDbArchives(data.map((r: any) => ({ monthKey: r.month_key, monthLabel: r.month_label, seasonTitle: r.season_title, heroBannerUrl: r.hero_banner_url, finalizedAt: r.finalized_at, winners: Array.isArray(r.winners) ? r.winners : [] })));
    }
  }, []);
  useEffect(() => { fetchDbArchives(); }, [fetchDbArchives]);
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
  const [selectedSocialMonthKey, setSelectedSocialMonthKey] = useState<string>('live');
  const [winnerShopCodes, setWinnerShopCodes] = useState<Record<string, string>>({});
  const [submittedClaimsList, setSubmittedClaimsList] = useState<any[]>([]);

  useEffect(() => {
    if (liveTop5.length === 0) return;
    const tiersList: LeaderboardPrizeTierConfig[] = finalizeSlice.tiers || [];
    const rank4 = tiersList.find(t => t.place === 4);
    setWinnerShopCodes(prev => {
      const next = { ...prev };
      liveTop5.forEach(w => {
        if (next[w.user_id] !== undefined && next[w.user_id] !== '') return;
        const tCfg = w.rank === 5 ? rank4 || tiersList.find(t => t.place === 5) : tiersList.find(t => t.place === w.rank);
        const rawBaked = String(tCfg?.storeDiscountCode || '').trim();
        if (!rawBaked) return;
        const parts = rawBaked.split(',').map(s => s.trim()).filter(Boolean);
        if (w.rank === 4 && parts.length >= 1) next[w.user_id] = parts[0];
        else if (w.rank === 5 && parts.length >= 2) next[w.user_id] = parts[1];
        else if (parts[0]) next[w.user_id] = parts[0];
      });
      return next;
    });
  }, [liveTop5, finalizeSlice]);
  const [resendKeyInput, setResendKeyInput] = useState<string>(() => String(config.resendApiKey || ""));
  const [fulfillmentEmailsInput, setFulfillmentEmailsInput] = useState<string>(() => String(config.fulfillmentEmails || "rayme3000@gmail.com, publisher@saturday-am.com"));
  const [savingResendKey, setSavingResendKey] = useState(false);

  const handleSaveEmailConfigAndTest = async (sendTestPing: boolean) => {
    const cleanKey = resendKeyInput.trim();
    const cleanRecipients = fulfillmentEmailsInput.trim() || "rayme3000@gmail.com, publisher@saturday-am.com";
    if (cleanKey && !cleanKey.startsWith("re_")) {
      alert("Resend API keys start with re_ (or leave the key box blank to use automatic FormSubmit delivery).");
      return;
    }
    setSavingResendKey(true);
    try {
      const nextCfg = { ...config, resendApiKey: cleanKey, fulfillmentEmails: cleanRecipients };
      setConfig(nextCfg);
      localStorage.setItem("am_leaderboard_prizes_config", JSON.stringify(nextCfg));
      await supabase.from("app_settings").upsert({ id: 1, leaderboard_prizes_config: nextCfg });
      if (cleanKey) {
        await supabase.from("app_settings").update({ resend_api_key: cleanKey }).eq("id", 1);
      }

      if (!sendTestPing) {
        alert("Saved fulfillment email settings!");
        return;
      }

      const { data } = await supabase.functions.invoke("submit-winner-claim", {
        body: {
          testPingOnly: true,
          overrideResendKey: cleanKey,
          overrideRecipients: cleanRecipients
        }
      });

      if (data?.emailSent) {
        alert("Test email sent via Resend to: " + (data.deliveredTo || []).join(", ") + "!");
        return;
      }

      const recList = cleanRecipients.split(/[,;\s]+/).map(s => s.trim()).filter(s => s.includes("@"));
      const fsSent: string[] = [];
      for (const em of recList) {
        try {
          const r = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(em), {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              _subject: "[TEST] Saturday AM Winner Fulfillment Email Connected!",
              Status: "Connected! Winner shipping & shop code claims will arrive in this inbox.",
              Recipients: recList.join(", ")
            })
          });
          if (r.ok) fsSent.push(em);
        } catch {}
      }
      if (fsSent.length > 0) {
        alert("Test email sent to: " + fsSent.join(", ") + "!\n\nCheck your inbox (and Spam/Promotions) — if this is your first time using keyless FormSubmit on that address, click the green \"Activate Form\" button inside that email once and all future winner forms will deliver automatically!");
      } else {
        alert("Could not reach email service: " + ((data?.deliveryErrors || []).join(" | ") || "Check recipient email address."));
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
          .select('id, username, avatar_url, avatar_frame_id, fandom_score, role, is_admin, email, linked_creator_name'),
        supabase.from('completed_reads').select('user_id, chapter_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('reading_history').select('user_id, updated_at').gte('updated_at', startIso).lt('updated_at', endIso),
        supabase.from('hypes').select('user_id, target_type, created_at').neq('target_type', 'comment').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('series_comments').select('user_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('page_reacts').select('user_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('series_likes').select('user_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('chapter_likes').select('user_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('character_likes').select('user_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('creator_likes').select('user_id, created_at').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('creator_tips').select('*').gte('created_at', startIso).lt('created_at', endIso),
        supabase.from('telemetry_events').select('user_id, event_type, metadata, created_at').gte('created_at', startIso).lt('created_at', endIso).limit(20000)
      ]);

      const excludedRoles = new Set(['creator', 'core_creator', 'staff', 'influencer', 'admin', 'moderator']);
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

      // Zero-Pay-to-Win Compliance: Paid Creator Tips count toward All-Time Fandom Score only (0 Monthly Contest pts)
      (tips || []).forEach((t: any) => {
        const tipUid = t.donor_user_id || t.user_id;
        addPts(tipUid, 0, t.created_at);
      });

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
          ' Top 5 Super Fan Winners?\n\nThis will:\n1. Instantly unlock ALL digital rewards (Store Bundles, Themed Bundles, Card Skins, Avatars, Autographs & Vaulted Hypes) configured on Ranks #1-#5 (with #4 & #5 receiving identical rewards).\n2. Send each winner their private Congrats Bell Notification (including any Shopify code entered below).\n3. Save ' +
          targetMonthInfo.monthLabel +
          ' into Past Winners & the 1:1 Social Graphic!'
      )
    )
      return;

    setIsAwarding(true);
    try {
      const [
        { data: allStoreProds },
        { data: allThemedBundles },
        { data: allCardSkins },
        { data: allVaultSkins },
        { data: allVaultAvatars },
        { data: allAvatarsTable }
      ] = await Promise.all([
        supabase.from('in_app_store_products').select('*'),
        supabase.from('themed_annual_bundles').select('*'),
        supabase.from('card_skins').select('id, image_url'),
        supabase.from('vault_card_skins').select('id, image_url'),
        supabase.from('vault_avatars').select('id, image_url'),
        supabase.from('avatars').select('id, image_url')
      ]);

      const storeProdByKey = new Map<string, any>();
      (allStoreProds || []).forEach((sp: any) => storeProdByKey.set('store_' + sp.id, sp));

      const themedByKey = new Map<string, any>();
      (allThemedBundles || []).forEach((tb: any) => themedByKey.set('themed_' + tb.id, tb));

      const masterSkinById = new Map<string, string>();
      const masterSkinByUrl = new Map<string, string>();
      [...(allCardSkins || []), ...(allVaultSkins || [])].forEach((sk: any) => {
        if (sk?.id && sk?.image_url) {
          masterSkinById.set(String(sk.id), String(sk.image_url));
          masterSkinByUrl.set(String(sk.image_url), String(sk.id));
        }
      });

      const knownAvatarUrls = new Set<string>();
      const avatarUrlByKey = new Map<string, string>();
      [...(allVaultAvatars || []), ...(allAvatarsTable || [])].forEach((av: any, idx: number) => {
        if (av?.image_url) {
          knownAvatarUrls.add(String(av.image_url));
          avatarUrlByKey.set('avatar_' + (av.id || idx), String(av.image_url));
        }
      });

      const tiersList: LeaderboardPrizeTierConfig[] = finalizeSlice.tiers || [];
      const rank4Tier = tiersList.find(t => t.place === 4);

      for (const winner of liveTop5) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id, unlocked_skins, unlocked_avatars, unlocked_autographs, vaulted_hypes, is_premium')
          .eq('id', winner.user_id)
          .maybeSingle();

        if (!prof) continue;

        const unlockedSkins = new Set<string>(
          Array.isArray(prof.unlocked_skins) ? prof.unlocked_skins.map(String) : []
        );
        const unlockedAvatars = new Set<string>(
          Array.isArray(prof.unlocked_avatars) ? prof.unlocked_avatars.map(String) : []
        );
        const unlockedAutos = new Set<string>(
          Array.isArray(prof.unlocked_autographs) ? prof.unlocked_autographs.map(String) : []
        );
        const newlyUnlockedAutos: string[] = [];

        const unlockSkinByIdOrUrl = (idOrUrl?: string) => {
          if (!idOrUrl) return;
          const clean = String(idOrUrl).trim();
          if (!clean) return;
          unlockedSkins.add(clean);
          if (masterSkinById.has(clean)) unlockedSkins.add(masterSkinById.get(clean)!);
          if (masterSkinByUrl.has(clean)) unlockedSkins.add(masterSkinByUrl.get(clean)!);
        };

        const unlockAutograph = (creatorName?: string) => {
          const c = String(creatorName || '').trim();
          if (!c) return;
          if (!unlockedAutos.has(c)) newlyUnlockedAutos.push(c);
          unlockedAutos.add(c);
        };

        const applyPrizeItemUnlock = (optKey?: string, imgUrl?: string) => {
          if (optKey && optKey.startsWith('shopify_')) return;

          if (optKey?.startsWith('skin_')) {
            unlockSkinByIdOrUrl(optKey.replace('skin_', ''));
            if (imgUrl) unlockSkinByIdOrUrl(imgUrl);
            return;
          }

          if (optKey?.startsWith('avatar_')) {
            const resolvedAv = imgUrl || avatarUrlByKey.get(optKey) || '';
            if (resolvedAv) unlockedAvatars.add(resolvedAv);
            return;
          }

          if (optKey?.startsWith('store_')) {
            const prod = storeProdByKey.get(optKey);
            if (prod) {
              const skinIds: string[] = [
                ...(Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : []),
                prod.card_skin_id,
                prod.card_skin_2_id
              ].filter(Boolean);
              skinIds.forEach(id => unlockSkinByIdOrUrl(String(id)));
              if (prod.card_skin_url) unlockSkinByIdOrUrl(prod.card_skin_url);

              const avUrls: string[] = Array.isArray(prod.avatar_urls)
                ? prod.avatar_urls.filter(Boolean)
                : [];
              avUrls.forEach(u => unlockedAvatars.add(String(u)));

              const autos: string[] = Array.isArray(prod.autograph_creators)
                ? prod.autograph_creators.filter(Boolean)
                : [];
              autos.forEach(a => unlockAutograph(a));
            }
            return;
          }

          if (optKey?.startsWith('themed_')) {
            const tb = themedByKey.get(optKey);
            if (tb) {
              if (tb.card_skin_id) unlockSkinByIdOrUrl(String(tb.card_skin_id));
              if (tb.card_skin_url) unlockSkinByIdOrUrl(String(tb.card_skin_url));
              const avUrls: string[] = Array.isArray(tb.avatar_urls)
                ? tb.avatar_urls.filter(Boolean)
                : [];
              avUrls.forEach(u => unlockedAvatars.add(String(u)));
              if (tb.creator_autograph) unlockAutograph(tb.creator_autograph);
            }
            return;
          }

          if (imgUrl) {
            if (masterSkinByUrl.has(imgUrl)) unlockSkinByIdOrUrl(imgUrl);
            if (knownAvatarUrls.has(imgUrl)) unlockedAvatars.add(imgUrl);
          }
        };

        const tierCfg =
          winner.rank === 5
            ? rank4Tier || tiersList.find(t => t.place === 5)
            : tiersList.find(t => t.place === winner.rank);

        const tierGoldBonus = Number(
          tierCfg?.goldHypesBonus ??
            (winner.rank === 1 ? 5 : winner.rank === 2 ? 3 : winner.rank === 3 ? 2 : 1)
        );

        const tierPrizeItems: GrandPrizeStackItem[] = Array.isArray(tierCfg?.prizeItems)
          ? tierCfg!.prizeItems!
          : winner.rank === 1
          ? finalizeSlice.grandPrizeItems || []
          : [];

        if (tierPrizeItems.length > 0) {
          tierPrizeItems.forEach(item =>
            applyPrizeItemUnlock(item.linkedStoreProductId, item.imageUrl)
          );
        } else if (tierCfg) {
          applyPrizeItemUnlock(tierCfg.linkedStoreProductId, tierCfg.imageUrl);
          if (tierCfg.secondaryStoreProductId) {
            applyPrizeItemUnlock(tierCfg.secondaryStoreProductId, tierCfg.imageUrl);
          }
        }

        const profilePatch: Record<string, any> = {
          unlocked_skins: Array.from(unlockedSkins),
          unlocked_avatars: Array.from(unlockedAvatars),
          unlocked_autographs: Array.from(unlockedAutos),
          vaulted_hypes: Number(prof.vaulted_hypes || 0) + tierGoldBonus
        };

        const { error: profErr } = await supabase
          .from('profiles')
          .update(profilePatch)
          .eq('id', winner.user_id);

        if (profErr) {
          const { unlocked_autographs: _omit, ...fallbackPatch } = profilePatch;
          await supabase.from('profiles').update(fallbackPatch).eq('id', winner.user_id);
        }

        if (newlyUnlockedAutos.length > 0) {
          for (const cName of newlyUnlockedAutos) {
            await supabase.from('bingo_signatures_log').insert([
              {
                user_id: winner.user_id,
                creator_name: cName,
                event_name: targetMonthInfo.monthLabel + ' #' + winner.rank + ' Contest Winner',
                signature_type: 'Standard'
              }
            ]);
          }
        }

        const discountLabel = String(tierCfg?.storeDiscountLabel || '').trim();
        const rawTierCode = String(tierCfg?.storeDiscountCode || '').trim();
        const tierCodeParts = rawTierCode.split(',').map(s => s.trim()).filter(Boolean);
        const fallbackTierCode = winner.rank === 5 && tierCodeParts.length >= 2 ? tierCodeParts[1] : tierCodeParts[0] || '';
        const resolvedShopCode = String(winnerShopCodes[winner.user_id] ?? fallbackTierCode).trim();

        const hasPhysicalItems = tierPrizeItems.some(
          it => it.itemType === 'physical' || Boolean(it.shippingNote) || String(it.linkedStoreProductId || '').startsWith('shopify_')
        );

        if (hasPhysicalItems) {
          const physicalSummary = tierPrizeItems
            .filter(it => it.itemType === 'physical' || Boolean(it.shippingNote) || String(it.linkedStoreProductId || '').startsWith('shopify_'))
            .map(it => it.title).filter(Boolean).join(' + ');
          await supabase.from('winner_prize_claims').upsert([{
            user_id: winner.user_id,
            username: winner.username,
            contest_month_key: targetMonthInfo.monthKey,
            contest_month_label: targetMonthInfo.monthLabel,
            rank: winner.rank,
            prize_summary: physicalSummary || winner.prizeTitle,
            shop_discount_code: null,
            status: 'pending',
            is_test: false
          }], { onConflict: 'user_id,contest_month_key,is_test' });
        }

        const autoCodeSentence = resolvedShopCode
          ? ' Shop Code (' + (discountLabel || 'Winner Discount') + '): ' + resolvedShopCode + ' — ready to copy & redeem in your Profile!'
          : discountLabel ? ' Plus you won: ' + discountLabel + '!' : '';
        const formPromptSentence = hasPhysicalItems ? ' Tap here to complete your Physical Prize Shipping Form!' : '';
        const combinedExtraSentence = autoCodeSentence + formPromptSentence;

        const notifPayload = {
          title: '🏆 Congrats! #' + winner.rank + ' Super Fan Winner!',
          message:
            'You finished #' +
            winner.rank +
            ' in the ' +
            targetMonthInfo.monthLabel +
            ' Monthly Fandom Prize Pool! Your digital rewards (' +
            winner.prizeTitle +
            ') and +' +
            tierGoldBonus +
            ' Vaulted Hypes are now unlocked in your Profile!' +
            combinedExtraSentence,
          thumbnail_url:
            winner.avatar_url ||
            'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png',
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
        heroBannerUrl: leaderboardHeroUrl || finalizeSlice.heroBannerUrl,
        finalizedAt: new Date().toISOString(),
        winners: liveTop5
      };

      await supabase.from('contest_archives').upsert([{
        month_key: targetMonthInfo.monthKey,
        month_label: targetMonthInfo.monthLabel,
        season_title: finalizeSlice.seasonTitle || 'Top 5 Super Fans',
        hero_banner_url: leaderboardHeroUrl || finalizeSlice.heroBannerUrl || '',
        winners: liveTop5,
        tiers_snapshot: finalizeSlice.tiers || [],
        finalized_at: newHistoryEntry.finalizedAt
      }], { onConflict: 'month_key' });
      await fetchDbArchives();

      const existingHistory = Array.isArray(config.pastWinnersHistory)
        ? config.pastWinnersHistory.filter((h: PastWinnersMonthEntry) => h.monthKey !== targetMonthInfo.monthKey)
        : [];
      const updatedHistory = [newHistoryEntry, ...existingHistory].slice(0, 2);

      const nextContestMonthKey = getNextMonthKey(targetMonthInfo.monthKey);
      const nextScheduledSlice = config.scheduledMonths?.[nextContestMonthKey];
      const nextSliceHasPublishedPrizes =
        Boolean(nextScheduledSlice) &&
        nextScheduledSlice!.status !== 'draft' &&
        !nextScheduledSlice!.cookingPrizesMode &&
        Array.isArray(nextScheduledSlice!.tiers) &&
        nextScheduledSlice!.tiers.some((t: any) => t.place <= 4 && Array.isArray(t.prizeItems) && t.prizeItems.length > 0);

      const cleanedMonthsMap: Record<string, any> = {};
      Object.entries(config.scheduledMonths || {}).forEach(([mKey, mVal]) => {
        if (mKey > targetMonthInfo.monthKey) cleanedMonthsMap[mKey] = mVal;
      });

      let nextConfig: LeaderboardPrizesConfig;
      const rolloverIso = new Date().toISOString();

      if (nextSliceHasPublishedPrizes && nextScheduledSlice) {
        // Automatically promote next month's published/scheduled contest!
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
        // No prizes published for the new month yet -> clear closed contest & turn on "We're cooking..." mode!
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
      setSelectedSocialMonthKey(targetMonthInfo.monthKey);
      setTargetFinalizeMonthKey(nextContestMonthKey);
      if (onAdvanceStudioMonth) onAdvanceStudioMonth(nextContestMonthKey);
      alert(
        'SUCCESS! Finalized ' +
          targetMonthInfo.monthLabel +
          ' Top 5 Super Fans, unlocked all digital Card Skins, Avatars, Bundles & Vaulted Hypes, and sent their winning notifications!'
      );
    } catch (err: any) {
      alert('Error finalizing winners: ' + err.message);
    } finally {
      setIsAwarding(false);
    }
  };

  const [isRunningSelfTest, setIsRunningSelfTest] = useState(false);

  const handleRunSelfTestFulfillment = async () => {
    setIsRunningSelfTest(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Please sign in with your admin account first.');

      const { data: prof } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, unlocked_skins, unlocked_avatars, unlocked_autographs, vaulted_hypes')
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

      const rank1 = (finalizeSlice.tiers || []).find((t: any) => t.place === 1) || finalizeSlice.tiers?.[0];
      const rank1Items: GrandPrizeStackItem[] = Array.isArray(rank1?.prizeItems) ? rank1.prizeItems : [];
      const tierGoldBonus = Number(rank1?.goldHypesBonus ?? 5);

      const [{ data: allStoreProds }, { data: allCardSkins }] = await Promise.all([
        supabase.from('in_app_store_products').select('*'),
        supabase.from('card_skins').select('id, image_url')
      ]);

      const storeMap = new Map<string, any>();
      (allStoreProds || []).forEach((sp: any) => storeMap.set('store_' + sp.id, sp));
      const skinIdToUrl = new Map<string, string>();
      (allCardSkins || []).forEach((sk: any) => {
        if (sk?.id && sk?.image_url) skinIdToUrl.set(String(sk.id), String(sk.image_url));
      });

      const unlockedSkins = new Set<string>(
        Array.isArray(prof.unlocked_skins) ? prof.unlocked_skins.map(String) : []
      );
      const unlockedAvatars = new Set<string>(
        Array.isArray(prof.unlocked_avatars) ? prof.unlocked_avatars.map(String) : []
      );

      rank1Items.forEach(it => {
        const key = String(it.linkedStoreProductId || '');
        if (key.startsWith('skin_')) {
          const sid = key.replace('skin_', '');
          unlockedSkins.add(sid);
          if (skinIdToUrl.has(sid)) unlockedSkins.add(skinIdToUrl.get(sid)!);
          if (it.imageUrl) unlockedSkins.add(it.imageUrl);
        } else if (key.startsWith('avatar_') && it.imageUrl) {
          unlockedAvatars.add(it.imageUrl);
        } else if (key.startsWith('store_')) {
          const prod = storeMap.get(key);
          if (prod) {
            (Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : []).forEach((sid: any) => {
              unlockedSkins.add(String(sid));
              if (skinIdToUrl.has(String(sid))) unlockedSkins.add(skinIdToUrl.get(String(sid))!);
            });
            (Array.isArray(prod.avatar_urls) ? prod.avatar_urls : []).forEach((u: any) => {
              if (u) unlockedAvatars.add(String(u));
            });
          }
        }
      });

      await supabase
        .from('profiles')
        .update({
          unlocked_skins: Array.from(unlockedSkins),
          unlocked_avatars: Array.from(unlockedAvatars),
          vaulted_hypes: Number(prof.vaulted_hypes || 0) + tierGoldBonus
        })
        .eq('id', user.id);

      const physItems = rank1Items.filter(
        it =>
          it.itemType === 'physical' ||
          Boolean(it.shippingNote) ||
          String(it.linkedStoreProductId || '').startsWith('shopify_')
      );
      const physSummary =
        physItems.map(it => it.title).filter(Boolean).join(' + ') ||
        rank1Items[0]?.title ||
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
            shop_discount_code: null,
            status: 'pending',
            is_test: true
          }
        ])
        .select('id')
        .maybeSingle();

      if (claimInsErr) {
        throw new Error('Run Step 1 SQL in Supabase first! (' + claimInsErr.message + ')');
      }

      if (claimRow?.id) {
        sessionStorage.removeItem('am_claim_dismissed_' + claimRow.id);
      }

      const testNotif = {
        title: '🏆 [TEST] Congrats! #1 Super Fan Winner!',
        message:
          '[Sandbox Dry-Run] Your Rank #1 digital rewards (' +
          (rank1?.title || 'Maximo Prize Drop') +
          '), +' +
          tierGoldBonus +
          ' Vaulted Hypes are unlocked! Shop Code (' + (rank1?.storeDiscountLabel || '20% OFF SHOP CODE') + '): ' + (String(rank1?.storeDiscountCode || '').split(',')[0].trim() || 'TEST-VIP-20OFF') + ' — ready to redeem in your Profile! Tap to complete your Physical Prize Shipping Form.',
        thumbnail_url:
          prof.avatar_url ||
          'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png',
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

      alert(
        'SANDBOX WINNER TEST TRIGGERED ON YOUR ACCOUNT!\n\n' +
        '1. Check Home Page Bell Icon -> See your Winner Notification.\n' +
        '2. Open your Profile -> The Physical Prize Shipping & Waiver Modal pops open automatically.\n' +
        '3. Check Customize Loadout -> Rank #1 Skins, Avatars & +' + tierGoldBonus + ' Vaulted Hypes unlocked.\n' +
        '4. Submit Shipping Form -> Check rayme3000@gmail.com & publisher@saturday-am.com!'
      );
    } catch (err: any) {
      alert('Self-test error: ' + err.message);
    } finally {
      setIsRunningSelfTest(false);
    }
  };

  const handleCleanupSelfTest = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('winner_prize_claims').delete().eq('user_id', user.id).eq('is_test', true);
    await supabase.from('app_notifications').delete().ilike('title', '%[TEST] Congrats!%');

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
      } catch {
        // ignore
      }
    }
    window.dispatchEvent(new Event('profileUpdated'));
    window.dispatchEvent(new Event('winnerClaimsUpdated'));
    alert('Cleaned up test notification, test shipping claim, and restored your pre-test Hypes/unlocks!');
  };

  const pastHistory: PastWinnersMonthEntry[] = useMemo(() => {
    const map = new Map<string, PastWinnersMonthEntry>();
    dbArchives.forEach(a => { if (a?.monthKey) map.set(a.monthKey, a); });
    (Array.isArray(config.pastWinnersHistory) ? config.pastWinnersHistory : []).forEach(a => {
      if (a?.monthKey && !map.has(a.monthKey)) map.set(a.monthKey, a);
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.finalizedAt || 0).getTime() - new Date(a.finalizedAt || 0).getTime());
  }, [dbArchives, config.pastWinnersHistory]);
  const activeSocialEntry =
    selectedSocialMonthKey === 'live'
      ? {
          monthKey: targetMonthInfo.monthKey,
          monthLabel: targetMonthInfo.monthLabel,
          seasonTitle: finalizeSlice.seasonTitle,
          heroBannerUrl: leaderboardHeroUrl || finalizeSlice.heroBannerUrl,
          winners: liveTop5
        }
      : pastHistory.find((h: PastWinnersMonthEntry) => h.monthKey === selectedSocialMonthKey) || {
          monthKey: targetMonthInfo.monthKey,
          monthLabel: targetMonthInfo.monthLabel,
          seasonTitle: finalizeSlice.seasonTitle,
          heroBannerUrl: leaderboardHeroUrl || finalizeSlice.heroBannerUrl,
          winners: liveTop5
        };

  const socialWinners: PastWinnerRecord[] = activeSocialEntry.winners || [];
  const firstPlace = socialWinners[0];
  const runnersUp = socialWinners.slice(1, 5);

  return (
    <div className="bg-black border-2 border-[#fe9a00]/60 rounded-2xl p-6 space-y-6 mt-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
            🏆 Automated Winner Fulfillment &amp; Social Studio
          </span>
          <h3 className="text-lg font-black italic uppercase text-white">
            3. Finalize Monthly Winners &amp; 1:1 Social Media Graphic
          </h3>
          <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
            Select any contest month (safe even after midnight!), preview exact Top 5 winners, optionally attach their Shopify codes, and auto-drop all digital prizes + notifications!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={targetFinalizeMonthKey}
            onChange={e => setTargetFinalizeMonthKey(e.target.value)}
            className="bg-zinc-900 border border-[#fe9a00] rounded-xl px-3 py-3 text-xs font-black text-white cursor-pointer"
          >
            {UPCOMING_SCHEDULE_MONTHS.filter(m => m.key !== 'default').map(m => (
              <option key={m.key} value={m.key}>
                Finalize: {m.label}
                {pastHistory.some(h => h.monthKey === m.key) ? ' ✓ (Done)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isAwarding || loadingTop5 || liveTop5.length === 0}
            onClick={handleFinalizeAndAutoDropWinners}
            className="px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(254,154,0,0.5)] cursor-pointer shrink-0 disabled:opacity-40"
          >
            {isAwarding
              ? 'Finalizing & Dropping Prizes...'
              : '🏆 Finalize ' + targetMonthInfo.monthLabel + ' & Auto-Drop Prizes'}
          </button>
        </div>
      </div>

      <div className="bg-emerald-950/35 border border-emerald-500/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">
            🧪 Safe End-to-End Dry Run (Only Touches YOUR Admin Account)
          </span>
          <p className="text-[11px] text-zinc-300 font-bold mt-0.5">
            Drops Rank #1&apos;s exact Digital Skins/Avatars + Vaulted Hypes, Bell Notification, and Physical Prize Shipping Form onto your own account so you can test the email to you &amp; Fred before finalizing real winners!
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
            title="Removes test notification & claim row and restores pre-test Hypes"
          >
            🧹 Reset Test
          </button>
        </div>
      </div>

      <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
              ✉️ Winner Fulfillment Email Delivery (Works With OR Without a Resend Key!)
            </span>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
              Add your open inbox (e.g. rbrown@... alongside rayme3000@gmail.com) and click <strong className="text-white">Save &amp; Send Test Email</strong>!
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
              Send Winner Forms To (Comma-Separated Emails):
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
              ✓ Verified Top 5 Queue for {targetMonthInfo.monthLabel} (Matches Public Leaderboard 100%)
            </span>
            <span className="text-[9px] font-bold text-emerald-300">
              100% Hands-Off for #3–#5 (and any non-physical rank): Shop Codes auto-drop straight to their Profile w/ 1-Click AM Shop Redeem! Shipping forms ONLY go to Physical winners.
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
                    <span className="text-[9px] font-black text-zinc-400">{w.score.toLocaleString()} pts</span>
                  </div>
                  <p className="text-xs font-black text-white truncate mt-0.5">{w.username}</p>
                  <p className="text-[8px] font-bold text-zinc-400 line-clamp-2 mt-0.5">{w.prizeTitle}</p>
                </div>
                <input
                  type="text"
                  placeholder="Auto Shop Code..."
                  value={winnerShopCodes[w.user_id] || ''}
                  onChange={e => setWinnerShopCodes(prev => ({ ...prev, [w.user_id]: e.target.value.toUpperCase() }))}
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
              📦 Winner Physical Prize Shipping &amp; Waiver Claims ({submittedClaimsList.length})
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
            {submittedClaimsList.map(cl => (
              <div
                key={cl.id}
                className="bg-black border border-zinc-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-[#fe9a00]">#{cl.rank} @{cl.username || "Winner"}</span>
                    <span className="text-[10px] text-zinc-400 font-bold">({cl.contest_month_label})</span>
                    <span className={'px-2 py-0.5 rounded text-[8px] font-black uppercase ' + (cl.status === 'submitted' ? 'bg-emerald-500 text-black' : 'bg-amber-950 text-amber-300 border border-amber-500/40')}>
                      {cl.status === 'submitted' ? '✓ Address & Waiver Signed' : '⏳ Awaiting Winner Form'}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-white">{cl.prize_summary}</div>
                  {cl.status === 'submitted' && (
                    <div className="text-[11px] text-emerald-300 font-bold">
                      Ship To: {cl.legal_full_name} • {cl.address_line1}{cl.address_line2 ? ', ' + cl.address_line2 : ''}, {cl.city}, {cl.state_province} {cl.postal_code}, {cl.country} • {cl.email} • {cl.phone}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
            <option value="live">
              Preview Standings ({targetMonthInfo.monthLabel})
            </option>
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
              leaderboardHeroUrl ||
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
                      src={
                        firstPlace.avatar_url ||
                        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png'
                      }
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
                        src={
                          w.avatar_url ||
                          'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png'
                        }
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

export const LeaderboardPrizeManager = ({ Dropzone, setIsDirty }: any) => {
  const {
    seriesList: contextSeriesList = [],
    cardSkins: contextSkins = [],
    vaultAvatars: contextAvatars = []
  } = useSeriesData();

  // --- 1. UNIVERSAL HERO BANNER SLIDES STATE ---
  const [slides, setSlides] = useState<any[]>([]);
  const [allSeries, setAllSeries] = useState<any[]>([]);
  const [storeProducts, setStoreProducts] = useState<any[]>([]);
  const [dbSkins, setDbSkins] = useState<any[]>([]);
  const [dbAvatars, setDbAvatars] = useState<any[]>([]);
  const [creatorSignatures, setCreatorSignatures] = useState<any[]>([]);
  const [isSavingSlides, setIsSavingSlides] = useState<boolean>(false);

  // Studio Composer State
  const [activeStudioSlideId, setActiveStudioSlideId] = useState<any | null>(null);
  const [studioSourceMode, setStudioSourceMode] = useState<'store' | 'series' | 'custom'>('store');
  const [studioProductId, setStudioProductId] = useState<string>('');
  const [studioSeriesSlug, setStudioSeriesSlug] = useState<string>('');
  const [studioBgUrl, setStudioBgUrl] = useState<string>('');
  const [activeCropDevice, setActiveCropDevice] = useState<'pc' | 'mobile'>('pc');

  const [pcZoom, setPcZoom] = useState<number>(112);
  const [pcPanX, setPcPanX] = useState<number>(50);
  const [pcPanY, setPcPanY] = useState<number>(30);
  const [pcVignette, setPcVignette] = useState<number>(40);

  const [mobileZoom, setMobileZoom] = useState<number>(118);
  const [mobilePanX, setMobilePanX] = useState<number>(50);
  const [mobilePanY, setMobilePanY] = useState<number>(25);
  const [mobileVignette, setMobileVignette] = useState<number>(45);

  const [studioBadge, setStudioBadge] = useState<string>('#1 SUPER FAN PRIZE POOL');
  const [studioHeadline, setStudioHeadline] = useState<string>('TOP 5 SUPER FAN DROP');
  const [, setStudioSubheadline] = useState<string>('');
  const [studioPriceLabel, setStudioPriceLabel] = useState<string>('$50 OFF SHOP');
  const [, setStudioOrigPriceLabel] = useState<string>('');
  const [studioCtaLabel, setStudioCtaLabel] = useState<string>('SEE ALL PRIZES');
  const [studioAvatars, setStudioAvatars] = useState<string[]>([]);
  const [, setStudioSigs] = useState<StudioSignature[]>([]);
  const [studioBonusHypes, setStudioBonusHypes] = useState<number>(5);
  const [, setStudioIncludePass] = useState<boolean>(false);
  const [, setStudioCardCount] = useState<number>(0);
  const [studioEdgePosition, setStudioEdgePosition] = useState<ContestBannerEdge>('bottom');
  const [studioHeaderPosition, setStudioHeaderPosition] = useState<'top' | 'bottom'>('top');
  const [isGeneratingBanners, setIsGeneratingBanners] = useState<boolean>(false);

  // --- 2. LEADERBOARD PRIZE POOL STATE ---
  const [config, setConfig] = useState<LeaderboardPrizesConfig>(() => {
    try {
      const cached = localStorage.getItem('am_leaderboard_prizes_config');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.tiers)) {
          const normGrand = normalizeGrandPrizeItems(parsed.grandPrizeItems);
          return {
            ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
            ...parsed,
            grandPrizeItems: normGrand,
            tiers: normalizeFivePrizeTiers(parsed.tiers, normGrand),
            scheduledMonths: parsed.scheduledMonths || {},
            pastWinnersHistory: Array.isArray(parsed.pastWinnersHistory)
              ? parsed.pastWinnersHistory
              : []
          };
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_LEADERBOARD_PRIZES_CONFIG;
  });

  const [storeCatalogOptions, setStoreCatalogOptions] = useState<CatalogDropdownOption[]>([]);
  const [shopifyCount, setShopifyCount] = useState<number>(0);

  const [selectedScheduleKey, setSelectedScheduleKey] = useState<string>(() => {
    const curKey = getActiveCalendarMonthKey();
    const past = Array.isArray(config?.pastWinnersHistory) ? config.pastWinnersHistory : [];
    if (past.some(h => h.monthKey === curKey)) {
      const now = new Date();
      const nxt = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      return nxt.getFullYear() + '-' + String(nxt.getMonth() + 1).padStart(2, '0');
    }
    return curKey;
  });
  const [customMonthInput, setCustomMonthInput] = useState<string>('');
  const [scheduledGoLiveAt, setScheduledGoLiveAt] = useState<string>('');
  const [prizePoolTemplateName, setPrizePoolTemplateName] = useState<string>('');
  const [autoSyncBannerOnPublish, setAutoSyncBannerOnPublish] = useState<boolean>(true);
  const [previewAllPrizesModal, setPreviewAllPrizesModal] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);
  const hasAutoSelectedInitialMonthRef = React.useRef(false);

  useEffect(() => {
    if (hasAutoSelectedInitialMonthRef.current) return;
    const past = Array.isArray(config?.pastWinnersHistory) ? config.pastWinnersHistory : [];
    if (past.length === 0 && Object.keys(config?.scheduledMonths || {}).length === 0) return;
    hasAutoSelectedInitialMonthRef.current = true;
    const curKey = getActiveCalendarMonthKey();
    if (past.some(h => h.monthKey === curKey)) {
      setSelectedScheduleKey(getNextMonthKey(curKey));
    } else {
      setSelectedScheduleKey(curKey);
    }
  }, [config?.pastWinnersHistory, config?.scheduledMonths]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchPrizeStoreCatalog = useCallback(async () => {
    const [
      { data: slideData },
      { data: freshSeriesData },
      { data: settingsData },
      { data: storeProds },
      { data: themedBundles },
      { data: cardSkinsRes },
      { data: vaultSkinsRes },
      { data: avatarsRes },
      { data: sigsData }
    ] = await Promise.all([
      supabase.from('hero_slides').select('*').order('id', { ascending: true }),
      supabase.from('series').select('*').order('title', { ascending: true }),
      supabase
        .from('app_settings')
        .select('leaderboard_prizes_config, shopify_domain')
        .eq('id', 1)
        .maybeSingle(),
      supabase.from('in_app_store_products').select('*').order('created_at', { ascending: false }),
      supabase.from('themed_annual_bundles').select('*').order('created_at', { ascending: false }),
      supabase.from('card_skins').select('*').order('created_at', { ascending: false }),
      supabase.from('vault_card_skins').select('*').order('created_at', { ascending: false }),
      supabase.from('vault_avatars').select('*').order('created_at', { ascending: false }),
      supabase.from('creator_signatures').select('creator_name, signature_url')
    ]);

    // Fetch Live Physical Merch from Shopify Storefront Feed
    const rawDomain = settingsData?.shopify_domain || DEFAULT_SHOPIFY_DOMAIN;
    const cleanDomain = String(rawDomain)
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '');

    let liveShopifyProducts: any[] = [];
    try {
      const shopRes = await fetch(`https://${cleanDomain}/products.json?limit=250`);
      if (shopRes.ok) {
        const shopJson = await shopRes.json();
        if (Array.isArray(shopJson?.products)) {
          liveShopifyProducts = shopJson.products;
        }
      }
    } catch (err) {
      console.warn('Shopify catalog sync note:', err);
    }
    setShopifyCount(liveShopifyProducts.length);

    const effectiveSeries =
      freshSeriesData && freshSeriesData.length > 0 ? freshSeriesData : contextSeriesList;
    setAllSeries(effectiveSeries);
    if (effectiveSeries.length > 0 && !studioSeriesSlug) {
      setStudioSeriesSlug(effectiveSeries[0].slug);
    }

    if (storeProds && storeProds.length > 0) {
      setStoreProducts(storeProds);
      if (!studioProductId) setStudioProductId(String(storeProds[0].id));
    }
    setDbSkins([...(cardSkinsRes || []), ...(vaultSkinsRes || [])]);
    if (avatarsRes) setDbAvatars(avatarsRes);
    if (sigsData) setCreatorSignatures(sigsData);

    if (slideData && slideData.length > 0) {
      setSlides(
        slideData.map((s: any) => {
          const rawType = String(s.link_type || 'series');
          const [placementPart, actualType] = rawType.includes('::')
            ? rawType.split('::')
            : ['home', rawType];
          return {
            id: s.id,
            placement: placementPart || 'home',
            desktop_url: s.desktop_url || '',
            mobile_url: s.mobile_url || '',
            linkType: actualType || 'series',
            linkTarget: s.link_target || '',
            startsAt: toSlideLocalInput(s.starts_at),
            endsAt: toSlideLocalInput(s.ends_at)
          };
        })
      );
    } else {
      setSlides([
        {
          id: Date.now(),
          placement: 'home',
          linkType: 'series',
          linkTarget: '',
          desktop_url: '',
          mobile_url: '',
          startsAt: '',
          endsAt: ''
        }
      ]);
    }

    if (settingsData?.leaderboard_prizes_config) {
      const raw = settingsData.leaderboard_prizes_config;
      const normGrand = normalizeGrandPrizeItems(raw.grandPrizeItems);
      setConfig({
        ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
        ...raw,
        grandPrizeItems: normGrand,
        tiers: normalizeFivePrizeTiers(raw.tiers, normGrand),
        scheduledMonths: raw.scheduledMonths || {},
        pastWinnersHistory: Array.isArray(raw.pastWinnersHistory)
          ? raw.pastWinnersHistory
          : []
      });
    }

    const skinMap = new Map<string, any>();
    [...(cardSkinsRes || []), ...(vaultSkinsRes || []), ...(contextSkins || [])].forEach(
      (sk: any) => {
        if (sk && sk.id && sk.image_url) {
          skinMap.set(String(sk.id), sk);
        }
      }
    );
    const allSkins = Array.from(skinMap.values());

    const avatarMap = new Map<string, any>();
    [...(avatarsRes || []), ...(contextAvatars || [])].forEach((av: any) => {
      if (av && av.image_url) {
        avatarMap.set(String(av.image_url), av);
      }
    });
    const allAvatars = Array.from(avatarMap.values());

    const builtOptions: CatalogDropdownOption[] = [];

    // 1. Live Shopify Physical Merch Options
    liveShopifyProducts.forEach((sp: any) => {
      const imgUrl =
        sp.images?.[0]?.src ||
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png';
      const price = sp.variants?.[0]?.price ? `$${sp.variants[0].price}` : '';
      const cat = String(sp.product_type || 'PHYSICAL MERCH').toUpperCase();
      builtOptions.push({
        optionKey: `shopify_${sp.id}`,
        group: 'shopify_merch',
        itemType: 'physical',
        label: `🛍️ [Shopify Merch] ${sp.title}${price ? ` (${price})` : ''}`,
        tag: cat.length <= 18 ? cat : 'PHYSICAL MERCH',
        title: sp.title || 'Saturday AM Physical Merch',
        description: `${sp.title} from Saturday AM Shop (Winner must cover their own shipping).`,
        imageUrl: imgUrl,
        productUrl: `https://${cleanDomain}/products/${sp.handle}`
      });
    });

    const seenTitles = new Set<string>();

    // 2. In-App Store & Contest Bundles
    (storeProds || []).forEach((prod: any) => {
      const skinIds: string[] = Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : [];
      const firstSkin = allSkins.find(s => String(s.id) === String(skinIds[0]));
      const avUrls: string[] = Array.isArray(prod.avatar_urls) ? prod.avatar_urls : [];
      const resolvedImg =
        firstSkin?.image_url ||
        prod.card_skin_url ||
        prod.background_avatar_url ||
        avUrls[0] ||
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

      const isContest =
        !prod.is_active && String(prod.promo_badge || '').toUpperCase().includes('CONTEST');
      const typeTag =
        prod.product_type === 'bundle'
          ? 'BUNDLE'
          : prod.product_type === 'avatar_pack'
          ? 'AVATAR PACK'
          : 'CARD SKIN';

      seenTitles.add(String(prod.title || '').trim().toLowerCase());

      builtOptions.push({
        optionKey: `store_${prod.id}`,
        group: 'store_bundle',
        itemType: 'digital',
        label: `${isContest ? '🏆 [Contest-Only]' : '🛒 [In-App Store]'} ${prod.title} (${typeTag})`,
        tag: typeTag,
        title: prod.title || 'Store Bundle',
        description:
          prod.description ||
          `Includes ${skinIds.length > 0 ? `${skinIds.length} Card Skin(s), ` : ''}${
            avUrls.length > 0 ? `${avUrls.length} Avatar(s) ` : ''
          }from the Saturday AM Vault.`,
        imageUrl: typeTag === 'AVATAR PACK' && avUrls[0] ? avUrls[0] : resolvedImg,
        avatarUrls: avUrls
      });
    });

    (themedBundles || []).forEach((tb: any) => {
      const lowerTitle = String(tb.title || '').trim().toLowerCase();
      if (!lowerTitle || seenTitles.has(lowerTitle)) return;
      seenTitles.add(lowerTitle);

      const avUrls: string[] = Array.isArray(tb.avatar_urls) ? tb.avatar_urls : [];
      const resolvedImg =
        tb.card_skin_url ||
        avUrls[0] ||
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';

      builtOptions.push({
        optionKey: `themed_${tb.id}`,
        group: 'store_bundle',
        itemType: 'digital',
        label: `${tb.is_active ? '🛒 [Bundle]' : '🏆 [Contest Bundle]'} ${tb.title}`,
        tag: 'BUNDLE',
        title: tb.title,
        description: tb.subtitle || 'Collector Hype Card & Avatar Bundle.',
        imageUrl: resolvedImg,
        avatarUrls: avUrls
      });
    });

    // 3. Vault Card Skins
    allSkins.forEach((sk: any) => {
      builtOptions.push({
        optionKey: `skin_${sk.id}`,
        group: 'card_skin',
        itemType: 'digital',
        label: `🃏 [Card Skin] ${sk.name}${sk.creator_name ? ` by ${sk.creator_name}` : ''}`,
        tag: 'CARD SKIN',
        title: `${sk.name} Hype Card Skin`,
        description: `Exclusive "${sk.name}" collector Hype Card Skin for your profile.`,
        imageUrl: sk.image_url
      });
    });

    // 4. Vault Character Avatars
    allAvatars.forEach((av: any, idx: number) => {
      builtOptions.push({
        optionKey: `avatar_${av.id || idx}`,
        group: 'avatar',
        itemType: 'digital',
        label: `👤 [Avatar] ${av.name || 'Character Avatar'}${
          av.series_title ? ` (${av.series_title})` : ''
        }`,
        tag: 'AVATAR',
        title: `${av.name || 'Exclusive'} Character Avatar`,
        description: `Exclusive "${av.name || 'Character'}" profile avatar unlock.`,
        imageUrl: av.image_url,
        avatarUrls: [av.image_url]
      });
    });

    setStoreCatalogOptions(builtOptions);
  }, [contextSeriesList, contextSkins, contextAvatars, studioProductId, studioSeriesSlug]);

  useEffect(() => {
    fetchPrizeStoreCatalog();
    window.addEventListener('vaultUpdated', fetchPrizeStoreCatalog);
    return () => window.removeEventListener('vaultUpdated', fetchPrizeStoreCatalog);
  }, [fetchPrizeStoreCatalog]);

  const allMasterSkins = useMemo(() => {
    const map = new Map<string, any>();
    [...(contextSkins || []), ...(dbSkins || [])].forEach((sk: any) => {
      if (sk && sk.id && sk.image_url) map.set(String(sk.id), sk);
    });
    return Array.from(map.values());
  }, [contextSkins, dbSkins]);

  const allMasterAvatars = useMemo(() => {
    const map = new Map<string, any>();
    [...(contextAvatars || []), ...(dbAvatars || [])].forEach((av: any) => {
      if (av && av.image_url) map.set(String(av.image_url), av);
    });
    return Array.from(map.values());
  }, [contextAvatars, dbAvatars]);

  const buildProductAssets = useCallback(
    (prod: any): StudioAssetOption[] => {
      if (!prod) return [];
      const list: StudioAssetOption[] = [];
      const seen = new Set<string>();

      const rawSkinIds: string[] = [
        ...(Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : []),
        prod.card_skin_id,
        prod.card_skin_2_id
      ]
        .filter(Boolean)
        .map(String);

      rawSkinIds.forEach((id, idx) => {
        const sk = allMasterSkins.find(s => String(s.id) === String(id));
        if (sk?.image_url && !seen.has(sk.image_url)) {
          seen.add(sk.image_url);
          list.push({
            id: `skin_${sk.id}`,
            label: sk.name || `Hype Card #${idx + 1}`,
            type: 'card_skin',
            image_url: sk.image_url
          });
        }
      });

      const avUrls: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      avUrls.forEach((url, idx) => {
        if (seen.has(url)) return;
        seen.add(url);
        const matchedAv = allMasterAvatars.find(a => a.image_url === url);
        const cleanName = matchedAv?.name
          ? matchedAv.name.replace(/mmwog/i, '').trim()
          : `Avatar #${idx + 1}`;
        list.push({
          id: `av_${idx}_${url.slice(-8)}`,
          label: cleanName,
          type: 'avatar',
          image_url: url
        });
      });

      return list;
    },
    [allMasterSkins, allMasterAvatars]
  );

  const selectedStudioProduct = useMemo(() => {
    return (
      storeProducts.find(p => String(p.id) === String(studioProductId)) ||
      storeProducts[0] ||
      null
    );
  }, [storeProducts, studioProductId]);

  const selectedStudioSeries = useMemo(() => {
    return (
      allSeries.find(s => String(s.slug) === String(studioSeriesSlug)) ||
      allSeries[0] ||
      null
    );
  }, [allSeries, studioSeriesSlug]);

  const studioProductAssets = useMemo(() => {
    return buildProductAssets(selectedStudioProduct);
  }, [selectedStudioProduct, buildProductAssets]);

  const studioCardAssets = useMemo(
    () => studioProductAssets.filter(a => a.type === 'card_skin'),
    [studioProductAssets]
  );

  const studioAvatarAssets = useMemo(
    () => studioProductAssets.filter(a => a.type === 'avatar'),
    [studioProductAssets]
  );

  const syncConsolidatedRank4ToRank5 = useCallback(
    (tiersInput: LeaderboardPrizeTierConfig[]): LeaderboardPrizeTierConfig[] => {
      const rank4 = tiersInput.find(t => t.place === 4);
      if (!rank4) return tiersInput;
      return tiersInput.map(t => {
        if (t.place !== 5) return t;
        const clonedItems = (rank4.prizeItems || []).map((it, idx) => ({
          ...it,
          id: 't5-' + (idx + 1) + '-' + String(it.id || '').slice(-4)
        }));
        return {
          ...rank4,
          place: 5,
          rankLabel: '#5 SUPER FAN',
          prizeItems: clonedItems
        };
      });
    },
    []
  );

  const activeSlice = useMemo(() => {
    const existingMonth = selectedScheduleKey !== 'default' ? config.scheduledMonths?.[selectedScheduleKey] : null;
    const emptyMonthFallback = !existingMonth && selectedScheduleKey !== 'default' && Boolean(config.cookingPrizesMode)
      ? {
          cookingPrizesMode: true,
          contestTheme: 'Monthly Fandom Prize Pool',
          seasonTitle: selectedScheduleKey + ' Super Fan Drop',
          seasonSubtitle: config.seasonSubtitle,
          heroBannerUrl: '',
          grandPrizeItems: [],
          tiers: DEFAULT_LEADERBOARD_PRIZES_CONFIG.tiers.map(t => ({ ...t, title: '', storeDiscountLabel: t.storeDiscountLabel, storeDiscountCode: '', perks: [], prizeItems: [] }))
        }
      : null;
    const baseTarget: any = existingMonth || emptyMonthFallback || config;
    const hasDraft = Boolean(baseTarget?.draftSlice);
    const pendingScheduled =
      selectedScheduleKey === 'default' && config.scheduledRelease
        ? config.scheduledRelease
        : existingMonth?.status === 'scheduled' && existingMonth?.publishAt
        ? {
            publishAt: existingMonth.publishAt,
            targetMonthKey: selectedScheduleKey,
            slice: existingMonth
          }
        : null;

    const src = baseTarget?.draftSlice || pendingScheduled?.slice || baseTarget;

    const normGrand = normalizeGrandPrizeItems(src.grandPrizeItems || config.grandPrizeItems);
    const normTiers = syncConsolidatedRank4ToRank5(
      normalizeFivePrizeTiers(src.tiers || config.tiers, normGrand)
    );

    const totalItemsAcrossRanks = normTiers
      .filter(t => t.place <= 4)
      .reduce((s, t) => s + (Array.isArray(t.prizeItems) ? t.prizeItems.length : 0), 0);

    return {
      cookingPrizesMode: Boolean(src.cookingPrizesMode) || totalItemsAcrossRanks === 0,
      explicitCookingToggle: Boolean(src.cookingPrizesMode),
      isDraftActive: hasDraft || baseTarget?.status === 'draft',
      scheduledPublishIso: pendingScheduled?.publishAt || null,
      contestTheme: src.contestTheme ?? config.contestTheme ?? 'Monthly Fandom Prize Pool',
      seasonTitle: src.seasonTitle || config.seasonTitle,
      seasonSubtitle: src.seasonSubtitle || config.seasonSubtitle,
      heroBannerUrl:
        src.heroBannerUrl ||
        config.heroBannerUrl ||
        DEFAULT_LEADERBOARD_PRIZES_CONFIG.heroBannerUrl,
      grandPrizeItems:
        Array.isArray(normTiers[0]?.prizeItems) && normTiers[0].prizeItems.length > 0
          ? normTiers[0].prizeItems
          : normGrand,
      tiers: normTiers
    };
  }, [config, selectedScheduleKey, syncConsolidatedRank4ToRank5]);

  // Resolves the primary physical merch photo from Rank #1 for the 1.58:1 Contest Banner square box
  const primaryBannerPhysicalMerchUrl = useMemo(() => {
    const rank1Items: GrandPrizeStackItem[] =
      activeSlice.tiers?.[0]?.prizeItems || activeSlice.grandPrizeItems || [];
    const firstPhysical = rank1Items.find(
      it =>
        it.itemType === 'physical' ||
        String(it.linkedStoreProductId || '').startsWith('shopify_')
    );
    return (
      firstPhysical?.imageUrl ||
      rank1Items[0]?.imageUrl ||
      config?.grandPrizeItems?.[0]?.imageUrl ||
      ''
    );
  }, [activeSlice, config]);

  const loadProductIntoBannerStudio = useCallback(
    (prod: any) => {
      if (!prod) return;
      const assets = buildProductAssets(prod);
      const cards = assets.filter(a => a.type === 'card_skin');
      const avatars: string[] = Array.isArray(prod.avatar_urls)
        ? prod.avatar_urls.filter(Boolean)
        : [];
      const autographs: string[] = Array.isArray(prod.autograph_creators)
        ? prod.autograph_creators.filter(Boolean)
        : [];

      const matchedSigs: StudioSignature[] = autographs
        .map(cName => {
          const found = creatorSignatures.find(
            s => s.signature_url && matchCreatorNames(cName, s.creator_name)
          );
          return found ? { creator_name: cName, signature_url: found.signature_url } : null;
        })
        .filter(Boolean) as StudioSignature[];

      const price = Number(prod.listed_price_dollars || 0);
      const normalPrice = Number(prod.normal_price_dollars || 0);
      const isContestBundle = !prod.is_active && String(prod.promo_badge || '').toUpperCase().includes('CONTEST');
      const priceLabel = isContestBundle ? '$50 OFF SHOP' : price === 0 ? 'FREE' : `$${price}`;
      const origLabel = normalPrice > price && normalPrice > 0 ? `$${normalPrice}` : '';

      const bonusHypes = Number(prod.bonus_vaulted_hypes || (isContestBundle ? 5 : 0));
      const includePass = Boolean(prod.include_1yr_sub);

      const subParts: string[] = [];
      if (includePass) subParts.push('1-Yr VIP Pass');
      if (bonusHypes > 0) subParts.push(`+${bonusHypes} Vaulted Hypes`);
      if (cards.length > 0) subParts.push(`${cards.length} Hype Card Skins`);
      if (avatars.length > 0) subParts.push(`${avatars.length} Exclusive Avatars`);

      setStudioBgUrl(cards[0]?.image_url || assets[0]?.image_url || avatars[0] || '');
      setPcZoom(100);
      setPcPanX(50);
      setPcPanY(50);
      setPcVignette(35);

      setMobileZoom(118);
      setMobilePanX(50);
      setMobilePanY(25);
      setMobileVignette(45);

      setStudioBadge(prod.promo_badge || (isContestBundle ? '#1 SUPER FAN PRIZE POOL' : 'SPECIAL STORE DROP'));
      setStudioHeadline(String(prod.title || 'SPECIAL EDITION DROP').toUpperCase());
      setStudioSubheadline(
        subParts.join(' • ') || prod.description || 'Limited-Time Digital Loadout Drop'
      );
      setStudioPriceLabel(priceLabel);
      setStudioOrigPriceLabel(origLabel);
      setStudioCtaLabel(isContestBundle ? 'SEE ALL PRIZES' : price === 0 ? 'CLAIM FREE' : `UNLOCK (${priceLabel})`);
      setStudioAvatars(avatars);
      setStudioSigs(matchedSigs);
      setStudioBonusHypes(bonusHypes);
      setStudioIncludePass(includePass);
      setStudioCardCount(cards.length);
    },
    [buildProductAssets, creatorSignatures]
  );

  const loadSeriesIntoBannerStudio = useCallback((seriesObj: any) => {
    if (!seriesObj) return;
    setStudioBgUrl(seriesObj.cover_url || seriesObj.character_url || '');
    setPcZoom(108);
    setPcPanX(50);
    setPcPanY(25);
    setPcVignette(45);
    setMobileZoom(110);
    setMobilePanX(50);
    setMobilePanY(20);
    setMobileVignette(45);
    setStudioBadge('FEATURED MANGA SERIES');
    setStudioHeadline(String(seriesObj.title || 'FEATURED SERIES').toUpperCase());
    setStudioSubheadline(
      seriesObj.creator_name
        ? `By ${seriesObj.creator_name} • Read Now on Saturday AM`
        : 'Read the Latest Chapters Now on Saturday AM'
    );
    setStudioPriceLabel('');
    setStudioOrigPriceLabel('');
    setStudioCtaLabel('START READING');
    setStudioAvatars([]);
    setStudioSigs([]);
    setStudioBonusHypes(0);
    setStudioIncludePass(false);
    setStudioCardCount(0);
  }, []);

  const openStudioForSlide = (slideId: any) => {
    if (activeStudioSlideId === slideId) {
      setActiveStudioSlideId(null);
      return;
    }
    setActiveStudioSlideId(slideId);
    const defaultProd =
      storeProducts.find(p => String(p.id) === String(studioProductId)) || storeProducts[0];
    if (defaultProd) {
      setStudioSourceMode('store');
      setStudioProductId(String(defaultProd.id));
      loadProductIntoBannerStudio(defaultProd);
    } else if (allSeries[0]) {
      setStudioSourceMode('series');
      setStudioSeriesSlug(allSeries[0].slug);
      loadSeriesIntoBannerStudio(allSeries[0]);
    }
  };

  // --- CONTEST BANNER CANVAS GENERATOR (EXACT SAME LAYOUT PRESERVED!) ---
  const renderBannerCanvasToBlob = async (
    mode: 'desktop' | 'mobile',
    slideId?: any
  ): Promise<Blob | null> => {
    const targetId = slideId ?? activeStudioSlideId;
    const activeSlideObj = slides.find((s: any) => String(s.id) === String(targetId));
    const isHypeCardRatio =
      activeSlideObj?.placement === 'leaderboard' ||
      String(studioBadge || '').toUpperCase().includes('CONTEST') ||
      String(studioBadge || '').toUpperCase().includes('SUPER FAN') ||
      String(studioBadge || '').toUpperCase().includes('PRIZE') ||
      String(studioCtaLabel || '').toUpperCase().includes('PRIZE');

    const effectiveMode = isHypeCardRatio ? 'desktop' : mode;
    const W = isHypeCardRatio ? 1580 : effectiveMode === 'desktop' ? 1800 : 900;
    const H = isHypeCardRatio ? 1000 : effectiveMode === 'desktop' ? 600 : 1350;

    const activeZoom = effectiveMode === 'desktop' ? pcZoom : mobileZoom;
    const activePanX = effectiveMode === 'desktop' ? pcPanX : mobilePanX;
    const activePanY = effectiveMode === 'desktop' ? pcPanY : mobilePanY;
    const activeVig = effectiveMode === 'desktop' ? pcVignette : mobileVignette;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    const bgImg = await loadCorsImage(studioBgUrl);
    if (bgImg) {
      const imgRatio = bgImg.width / Math.max(1, bgImg.height);
      const canvasRatio = W / H;
      let baseW = W;
      let baseH = H;
      if (imgRatio > canvasRatio) {
        baseH = H;
        baseW = H * imgRatio;
      } else {
        baseW = W;
        baseH = W / imgRatio;
      }
      const zoomFactor = Math.max(1, activeZoom / 100);
      const drawW = baseW * zoomFactor;
      const drawH = baseH * zoomFactor;

      const offsetX = (W - drawW) * (activePanX / 100);
      const offsetY = (H - drawH) * (activePanY / 100);
      ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
    }

    const vigAlpha = Math.min(0.92, Math.max(0.2, activeVig / 100));
    const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.26);
    topGrad.addColorStop(0, `rgba(0,0,0,${vigAlpha * 0.85})`);
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, H * 0.26);

    const botGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, `rgba(0,0,0,${vigAlpha})`);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);

    const cardThumbUrls = studioCardAssets.slice(0, 2).map(c => c.image_url);
    const physicalMerchUrl = primaryBannerPhysicalMerchUrl;

    const [loadedAvatars, loadedCards, physicalMerchImg, shopLogoImg, hypeFlameImg] =
      await Promise.all([
        Promise.all(studioAvatars.slice(0, 5).map(u => loadCorsImage(u))),
        Promise.all(cardThumbUrls.map(u => loadCorsImage(u))),
        loadCorsImage(physicalMerchUrl),
        loadCorsImage(SAT_AM_SHOP_LOGO_URL),
        loadCorsImage(GOLD_HYPE_ICON_URL)
      ]);
    const validAvatars = loadedAvatars.filter(Boolean) as HTMLImageElement[];
    const validCards = loadedCards.filter(Boolean) as HTMLImageElement[];

    const barMargin = effectiveMode === 'desktop' ? 28 : 24;
    const isHorizontalItems = studioEdgePosition === 'bottom' || studioEdgePosition === 'top';
    const itemsStripH = effectiveMode === 'desktop' ? 170 : 130;
    const headerRowH = effectiveMode === 'desktop' ? 58 : 66;

    let headerRowY = studioHeaderPosition === 'top' ? barMargin : H - barMargin - headerRowH;

    if (isHorizontalItems && studioHeaderPosition === studioEdgePosition) {
      if (studioEdgePosition === 'bottom') {
        headerRowY = H - barMargin - itemsStripH - headerRowH - 18;
      } else {
        headerRowY = barMargin;
      }
    }

    if (studioHeadline || studioCtaLabel) {
      const hCenterY = headerRowY + headerRowH / 2;
      let leftX = barMargin;
      let rightX = W - barMargin;

      if (!isHorizontalItems && studioEdgePosition === 'left') {
        leftX += (effectiveMode === 'desktop' ? 310 : 250) + 20;
      } else if (!isHorizontalItems && studioEdgePosition === 'right') {
        rightX -= (effectiveMode === 'desktop' ? 310 : 250) + 20;
      }

      if (studioCtaLabel) {
        ctx.font = `900 ${effectiveMode === 'desktop' ? 16 : 18}px sans-serif`;
        const ctaTxt = studioCtaLabel.toUpperCase();
        const ctaW = ctx.measureText(ctaTxt).width + 44;
        const ctaH = effectiveMode === 'desktop' ? 50 : 56;
        const ctaX = rightX - ctaW;

        ctx.fillStyle = '#fe9a00';
        drawRoundedRect(ctx, ctaX, hCenterY - ctaH / 2, ctaW, ctaH, ctaH / 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ctaTxt, ctaX + ctaW / 2, hCenterY + 1);
        ctx.textAlign = 'left';
        rightX = ctaX - 20;
      }

      if (studioHeadline) {
        const maxHeadW = Math.max(240, rightX - leftX);
        let headFont = effectiveMode === 'desktop' ? 40 : 34;
        ctx.font = `900 italic ${headFont}px sans-serif`;
        while (ctx.measureText(studioHeadline.toUpperCase()).width > maxHeadW && headFont > 20) {
          headFont -= 2;
          ctx.font = `900 italic ${headFont}px sans-serif`;
        }
        const textW = Math.min(maxHeadW, ctx.measureText(studioHeadline.toUpperCase()).width);
        const pillW = textW + 36;
        const pillH = effectiveMode === 'desktop' ? 52 : 56;

        ctx.fillStyle = 'rgba(9,9,11,0.82)';
        drawRoundedRect(ctx, leftX, hCenterY - pillH / 2, pillW, pillH, 16);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(254,154,0,0.5)';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.fillText(studioHeadline.toUpperCase(), leftX + 18, hCenterY + 2);
      }
    }

    const drawGoldTintedFlame = (x: number, y: number, w: number, h: number) => {
      if (!hypeFlameImg) return;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.ceil(w));
      off.height = Math.max(1, Math.ceil(h));
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.drawImage(hypeFlameImg, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'source-in';
      const grad = octx.createLinearGradient(0, 0, 0, off.height);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#facc15');
      grad.addColorStop(1, '#fe9a00');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, off.width, off.height);
      ctx.drawImage(off, x, y, w, h);
    };

    const cleanShopValue =
      String(studioPriceLabel || '$50')
        .toUpperCase()
        .replace(/\b(OFF|SHOP|STORE|CODE|COUPON)\b/g, '')
        .trim() || String(studioPriceLabel || '$50').toUpperCase();

    if (isHorizontalItems) {
      const cardH = effectiveMode === 'desktop' ? 162 : 122;
      const cardW = Math.round(cardH * 1.58);
      const cardGap = effectiveMode === 'desktop' ? 16 : 12;

      const rowBottomY =
        studioEdgePosition === 'top'
          ? (studioHeaderPosition === 'top' ? headerRowY + headerRowH + 16 : barMargin) + cardH
          : H - barMargin;
      const cardTopY = rowBottomY - cardH;
      const baselineBottomY = rowBottomY - 4;

      let curX = barMargin;
      validCards.forEach(cImg => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 6;
        drawRoundedRect(ctx, curX, cardTopY, cardW, cardH, 18);
        ctx.fillStyle = '#000000';
        ctx.fill();
        ctx.clip();
        ctx.drawImage(cImg, curX, cardTopY, cardW, cardH);
        ctx.restore();

        ctx.save();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#fe9a00';
        drawRoundedRect(ctx, curX, cardTopY, cardW, cardH, 18);
        ctx.stroke();
        ctx.restore();

        curX += cardW + cardGap;
      });

      const stackPillW = effectiveMode === 'desktop' ? 210 : 164;
      const stackPillH = effectiveMode === 'desktop' ? 66 : 52;
      const stackGap = effectiveMode === 'desktop' ? 10 : 8;
      const totalStackH = stackPillH * 2 + stackGap;

      let rightEdgeX = W - barMargin;
      const stackX = rightEdgeX - stackPillW;
      const topPillY = baselineBottomY - totalStackH;
      const botPillY = baselineBottomY - stackPillH;

      if (studioPriceLabel) {
        const topCenterY = topPillY + stackPillH / 2;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = 'rgba(10,10,12,0.95)';
        drawRoundedRect(ctx, stackX, topPillY, stackPillW, stackPillH, 20);
        ctx.fill();
        ctx.restore();

        ctx.lineWidth = 3;
        ctx.strokeStyle = '#fe9a00';
        drawRoundedRect(ctx, stackX, topPillY, stackPillW, stackPillH, 20);
        ctx.stroke();

        const logoW = shopLogoImg ? (effectiveMode === 'desktop' ? 76 : 58) : 0;
        const logoH = shopLogoImg ? (effectiveMode === 'desktop' ? 44 : 34) : 0;
        if (shopLogoImg) {
          ctx.drawImage(
            shopLogoImg,
            stackX + 16,
            topCenterY - logoH / 2,
            logoW,
            logoH
          );
        }

        ctx.font = `900 italic ${effectiveMode === 'desktop' ? 32 : 24}px sans-serif`;
        ctx.fillStyle = '#fe9a00';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          cleanShopValue,
          stackX + logoW + (stackPillW - logoW) / 2,
          topCenterY + 2
        );
        ctx.textAlign = 'left';
      }

      if (studioBonusHypes > 0) {
        const botCenterY = botPillY + stackPillH / 2;
        const hTxt = `+${studioBonusHypes} HYPES`;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = 'rgba(56,29,6,0.95)';
        drawRoundedRect(ctx, stackX, botPillY, stackPillW, stackPillH, stackPillH / 2);
        ctx.fill();
        ctx.restore();

        ctx.lineWidth = 3;
        ctx.strokeStyle = '#facc15';
        drawRoundedRect(ctx, stackX, botPillY, stackPillW, stackPillH, stackPillH / 2);
        ctx.stroke();

        const flameW = hypeFlameImg ? (effectiveMode === 'desktop' ? 28 : 22) : 0;
        const flameH = hypeFlameImg ? (effectiveMode === 'desktop' ? 32 : 26) : 0;
        if (hypeFlameImg) {
          drawGoldTintedFlame(
            stackX + 20,
            botCenterY - flameH / 2,
            flameW,
            flameH
          );
        }

        ctx.font = `900 ${effectiveMode === 'desktop' ? 22 : 18}px sans-serif`;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          hTxt,
          stackX + flameW + 10 + (stackPillW - flameW - 10) / 2,
          botCenterY + 2
        );
        ctx.textAlign = 'left';
      }

      rightEdgeX = stackX - (effectiveMode === 'desktop' ? 18 : 12);

      if (physicalMerchImg) {
        const merchBoxSize = totalStackH;
        const merchX = rightEdgeX - merchBoxSize;
        const merchY = baselineBottomY - merchBoxSize;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 5;
        drawRoundedRect(ctx, merchX, merchY, merchBoxSize, merchBoxSize, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.clip();
        ctx.drawImage(physicalMerchImg, merchX, merchY, merchBoxSize, merchBoxSize);
        ctx.restore();

        ctx.save();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#fe9a00';
        drawRoundedRect(ctx, merchX, merchY, merchBoxSize, merchBoxSize, 16);
        ctx.stroke();
        ctx.restore();

        rightEdgeX = merchX - (effectiveMode === 'desktop' ? 20 : 14);
      }

      if (validAvatars.length > 0) {
        const avSize = effectiveMode === 'desktop' ? 114 : 86;
        const avStep = effectiveMode === 'desktop' ? 76 : 58;
        const totalAvW = avSize + (validAvatars.length - 1) * avStep;

        const availCenterStart = curX + 4;
        const availCenterEnd = rightEdgeX - 4;
        const centeredStartX = Math.max(
          availCenterStart,
          availCenterStart + (availCenterEnd - availCenterStart - totalAvW) / 2
        );
        const avCenterY = baselineBottomY - avSize / 2;

        validAvatars.forEach((avImg, idx) => {
          const cx = centeredStartX + idx * avStep + avSize / 2;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.88)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 4;
          ctx.beginPath();
          ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fillStyle = '#09090b';
          ctx.fill();
          ctx.clip();
          ctx.drawImage(avImg, cx - avSize / 2, avCenterY - avSize / 2, avSize, avSize);
          ctx.restore();

          ctx.beginPath();
          ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#fe9a00';
          ctx.stroke();
        });
      }
    } else {
      const railW = effectiveMode === 'desktop' ? 340 : 280;
      const railX = studioEdgePosition === 'left' ? barMargin : W - barMargin - railW;
      const centerX = railX + railW / 2;
      let curY = H * 0.18;
      ctx.textAlign = 'center';

      if (validCards.length > 0) {
        const cardH = 92;
        const cardW = Math.round(cardH * 1.58);
        const gap = 12;
        const totalCardsW = validCards.length * cardW + (validCards.length - 1) * gap;
        let startCardX = centerX - totalCardsW / 2;

        validCards.forEach(cImg => {
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.9)';
          ctx.shadowBlur = 18;
          drawRoundedRect(ctx, startCardX, curY, cardW, cardH, 12);
          ctx.clip();
          ctx.drawImage(cImg, startCardX, curY, cardW, cardH);
          ctx.restore();

          ctx.lineWidth = 3;
          ctx.strokeStyle = '#fe9a00';
          drawRoundedRect(ctx, startCardX, curY, cardW, cardH, 12);
          ctx.stroke();
          startCardX += cardW + gap;
        });
        curY += cardH + 20;
      }

      if (validAvatars.length > 0) {
        const avSize = 74;
        const avStep = 54;
        const totalW = avSize + (validAvatars.length - 1) * avStep;
        const startX = centerX - totalW / 2;
        const avY = curY + avSize / 2;
        validAvatars.forEach((avImg, idx) => {
          const cx = startX + idx * avStep + avSize / 2;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(cx, avY, avSize / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(avImg, cx - avSize / 2, avY - avSize / 2, avSize, avSize);
          ctx.restore();
          ctx.beginPath();
          ctx.arc(cx, avY, avSize / 2, 0, Math.PI * 2);
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#fe9a00';
          ctx.stroke();
        });
        curY += avSize + 20;
      }

      if (physicalMerchImg) {
        const mSize = 110;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 18;
        drawRoundedRect(ctx, centerX - mSize / 2, curY, mSize, mSize, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.clip();
        ctx.drawImage(physicalMerchImg, centerX - mSize / 2, curY, mSize, mSize);
        ctx.restore();

        ctx.lineWidth = 3;
        ctx.strokeStyle = '#fe9a00';
        drawRoundedRect(ctx, centerX - mSize / 2, curY, mSize, mSize, 14);
        ctx.stroke();
        curY += mSize + 18;
      }

      if (studioPriceLabel) {
        const badgeW = railW - 36;
        const badgeH = 58;
        ctx.fillStyle = 'rgba(10,10,12,0.95)';
        drawRoundedRect(ctx, centerX - badgeW / 2, curY, badgeW, badgeH, 20);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#fe9a00';
        ctx.stroke();
        ctx.font = '900 italic 28px sans-serif';
        ctx.fillStyle = '#fe9a00';
        ctx.fillText(cleanShopValue, centerX + 34, curY + badgeH / 2 + 2);
        if (shopLogoImg) {
          ctx.drawImage(shopLogoImg, centerX - badgeW / 2 + 22, curY + 10, 68, 38);
        }
        curY += badgeH + 12;
      }

      if (studioBonusHypes > 0) {
        const hW = railW - 36;
        const hH = 56;
        ctx.fillStyle = 'rgba(56,29,6,0.95)';
        drawRoundedRect(ctx, centerX - hW / 2, curY, hW, hH, 28);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#facc15';
        ctx.stroke();
        ctx.font = '900 20px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`+${studioBonusHypes} HYPES`, centerX + 14, curY + hH / 2 + 2);
        if (hypeFlameImg) {
          drawGoldTintedFlame(centerX - hW / 2 + 22, curY + 12, 26, 30);
        }
      }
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
        0.88
      );
    });
  };

  const autoBuildBannerFromRank1Prizes = async (
    tiersForBanner: LeaderboardPrizeTierConfig[],
    bannerHeadlineText?: string
  ): Promise<string | null> => {
    const rank1 = tiersForBanner.find(t => t.place === 1) || tiersForBanner[0];
    if (!rank1) return null;
    const items: GrandPrizeStackItem[] = Array.isArray(rank1.prizeItems) ? rank1.prizeItems : [];

    const explicitSkinUrls: string[] = [];
    const bundleSkinUrls: string[] = [];
    const packAvatarUrls: string[] = [];
    const bundleAvatarUrls: string[] = [];
    let physUrl = '';

    items.forEach(it => {
      const key = String(it.linkedStoreProductId || '').trim();
      const isPhys = it.itemType === 'physical' || Boolean(it.shippingNote) || key.startsWith('shopify_');

      if (isPhys && !physUrl && it.imageUrl) {
        physUrl = it.imageUrl;
      }

      if (key.startsWith('skin_')) {
        const skinId = key.replace('skin_', '');
        const matchedSk = allMasterSkins.find(s => String(s.id) === skinId);
        const u = matchedSk?.image_url || it.imageUrl;
        if (u && !explicitSkinUrls.includes(u)) explicitSkinUrls.push(u);
      } else if (key.startsWith('avatar_')) {
        if (it.imageUrl && !packAvatarUrls.includes(it.imageUrl)) {
          packAvatarUrls.push(it.imageUrl);
        }
      } else if (key.startsWith('store_')) {
        const prodId = key.replace('store_', '');
        const prod = storeProducts.find(p => String(p.id) === prodId);
        if (prod) {
          const pType = String(prod.product_type || '').toLowerCase();
          const rawSkinIds: string[] = [
            ...(Array.isArray(prod.card_skin_ids) ? prod.card_skin_ids : []),
            prod.card_skin_id,
            prod.card_skin_2_id
          ]
            .filter(Boolean)
            .map(String);

          rawSkinIds.forEach(sid => {
            const sk = allMasterSkins.find(s => String(s.id) === sid);
            if (sk?.image_url) {
              if (pType === 'single_skin') {
                if (!explicitSkinUrls.includes(sk.image_url)) explicitSkinUrls.push(sk.image_url);
              } else if (!bundleSkinUrls.includes(sk.image_url)) {
                bundleSkinUrls.push(sk.image_url);
              }
            }
          });

          const avs: string[] = Array.isArray(prod.avatar_urls) ? prod.avatar_urls.filter(Boolean) : [];
          avs.forEach(u => {
            if (pType === 'avatar_pack' || pType === 'single_avatar') {
              if (!packAvatarUrls.includes(u)) packAvatarUrls.push(u);
            } else if (!bundleAvatarUrls.includes(u)) {
              bundleAvatarUrls.push(u);
            }
          });
        }
      }
    });

    // Prioritize explicit Card Skins & Avatar Packs (e.g. Maximo) over older fallback bundles!
    const chosenCardUrls = (
      explicitSkinUrls.length > 0 ? explicitSkinUrls : bundleSkinUrls
    ).slice(0, 2);

    const chosenAvatarUrls = (
      packAvatarUrls.length > 0 ? packAvatarUrls : bundleAvatarUrls
    ).slice(0, 5);

    const chosenBgUrl =
      chosenCardUrls[0] ||
      physUrl ||
      chosenAvatarUrls[0] ||
      items[0]?.imageUrl ||
      studioBgUrl;

    if (!chosenBgUrl) return null;

    const W = 1580;
    const H = 1000;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    const [bgImg, loadedCards, loadedAvatars, physicalMerchImg, shopLogoImg, hypeFlameImg] =
      await Promise.all([
        loadCorsImage(chosenBgUrl),
        Promise.all(chosenCardUrls.map(u => loadCorsImage(u))),
        Promise.all(chosenAvatarUrls.map(u => loadCorsImage(u))),
        loadCorsImage(physUrl),
        loadCorsImage(SAT_AM_SHOP_LOGO_URL),
        loadCorsImage(GOLD_HYPE_ICON_URL)
      ]);

    if (bgImg) {
      const imgRatio = bgImg.width / Math.max(1, bgImg.height);
      const canvasRatio = W / H;
      let drawW = W;
      let drawH = H;
      if (imgRatio > canvasRatio) {
        drawH = H;
        drawW = H * imgRatio;
      } else {
        drawW = W;
        drawH = W / imgRatio;
      }
      const offsetX = (W - drawW) * 0.5;
      const offsetY = (H - drawH) * 0.35;
      ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
    }

    const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.24);
    topGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, H * 0.24);

    const botGrad = ctx.createLinearGradient(0, H * 0.62, 0, H);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, 'rgba(0,0,0,0.82)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.62, W, H * 0.38);

    const barMargin = 28;
    const headerRowH = 58;
    const hCenterY = barMargin + headerRowH / 2;
    let rightTopX = W - barMargin;

    // Top-Right CTA Pill
    ctx.font = '900 16px sans-serif';
    const ctaTxt = 'SEE ALL PRIZES';
    const ctaW = ctx.measureText(ctaTxt).width + 44;
    const ctaH = 50;
    const ctaX = rightTopX - ctaW;
    ctx.fillStyle = '#fe9a00';
    drawRoundedRect(ctx, ctaX, hCenterY - ctaH / 2, ctaW, ctaH, ctaH / 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaTxt, ctaX + ctaW / 2, hCenterY + 1);
    ctx.textAlign = 'left';
    rightTopX = ctaX - 20;

    // Top-Left Headline Pill
    const headTitle = String(bannerHeadlineText || 'TOP 5 SUPER FAN DROP').trim().toUpperCase();
    const maxHeadW = Math.max(240, rightTopX - barMargin);
    let headFont = 38;
    ctx.font = '900 italic ' + headFont + 'px sans-serif';
    while (ctx.measureText(headTitle).width > maxHeadW && headFont > 20) {
      headFont -= 2;
      ctx.font = '900 italic ' + headFont + 'px sans-serif';
    }
    const textW = Math.min(maxHeadW, ctx.measureText(headTitle).width);
    const pillW = textW + 36;
    const pillH = 52;
    ctx.fillStyle = 'rgba(9,9,11,0.84)';
    drawRoundedRect(ctx, barMargin, hCenterY - pillH / 2, pillW, pillH, 16);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(254,154,0,0.55)';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(headTitle, barMargin + 18, hCenterY + 2);

    // Bottom Strip: Card Skins (Left) -> 5x Avatars (Center) -> Physical Book + Shop Code + Hypes (Right)
    const validCards = loadedCards.filter(Boolean) as HTMLImageElement[];
    const validAvatars = loadedAvatars.filter(Boolean) as HTMLImageElement[];
    const cardH = 162;
    const cardW = Math.round(cardH * 1.58);
    const cardGap = 16;
    const rowBottomY = H - barMargin;
    const cardTopY = rowBottomY - cardH;
    const baselineBottomY = rowBottomY - 4;

    let curX = barMargin;
    validCards.forEach(cImg => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 6;
      drawRoundedRect(ctx, curX, cardTopY, cardW, cardH, 18);
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.clip();
      ctx.drawImage(cImg, curX, cardTopY, cardW, cardH);
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fe9a00';
      drawRoundedRect(ctx, curX, cardTopY, cardW, cardH, 18);
      ctx.stroke();
      ctx.restore();

      curX += cardW + cardGap;
    });

    const stackPillW = 210;
    const stackPillH = 66;
    const stackGap = 10;
    const totalStackH = stackPillH * 2 + stackGap;
    let rightEdgeX = W - barMargin;
    const stackX = rightEdgeX - stackPillW;
    const topPillY = baselineBottomY - totalStackH;
    const botPillY = baselineBottomY - stackPillH;

    const rawShopLabel = String(rank1.storeDiscountLabel || '').trim();
    const cleanShopValue =
      rawShopLabel
        .toUpperCase()
        .replace(/\b(OFF|SHOP|STORE|CODE|COUPON)\b/g, '')
        .trim() || rawShopLabel.toUpperCase();

    if (cleanShopValue) {
      const topCenterY = topPillY + stackPillH / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = 'rgba(10,10,12,0.95)';
      drawRoundedRect(ctx, stackX, topPillY, stackPillW, stackPillH, 20);
      ctx.fill();
      ctx.restore();

      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fe9a00';
      drawRoundedRect(ctx, stackX, topPillY, stackPillW, stackPillH, 20);
      ctx.stroke();

      const logoW = shopLogoImg ? 76 : 0;
      const logoH = shopLogoImg ? 44 : 0;
      if (shopLogoImg) {
        ctx.drawImage(shopLogoImg, stackX + 16, topCenterY - logoH / 2, logoW, logoH);
      }

      ctx.font = '900 italic 32px sans-serif';
      ctx.fillStyle = '#fe9a00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cleanShopValue, stackX + logoW + (stackPillW - logoW) / 2, topCenterY + 2);
      ctx.textAlign = 'left';
    }

    const bonusHypesNum = Number(rank1.goldHypesBonus ?? 5);
    if (bonusHypesNum > 0) {
      const botCenterY = botPillY + stackPillH / 2;
      const hTxt = '+' + bonusHypesNum + ' HYPES';

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = 'rgba(56,29,6,0.95)';
      drawRoundedRect(ctx, stackX, botPillY, stackPillW, stackPillH, stackPillH / 2);
      ctx.fill();
      ctx.restore();

      ctx.lineWidth = 3;
      ctx.strokeStyle = '#facc15';
      drawRoundedRect(ctx, stackX, botPillY, stackPillW, stackPillH, stackPillH / 2);
      ctx.stroke();

      const flameW = hypeFlameImg ? 28 : 0;
      const flameH = hypeFlameImg ? 32 : 0;
      if (hypeFlameImg) {
        const off = document.createElement('canvas');
        off.width = flameW;
        off.height = flameH;
        const octx = off.getContext('2d');
        if (octx) {
          octx.drawImage(hypeFlameImg, 0, 0, flameW, flameH);
          octx.globalCompositeOperation = 'source-in';
          octx.fillStyle = '#facc15';
          octx.fillRect(0, 0, flameW, flameH);
          ctx.drawImage(off, stackX + 20, botCenterY - flameH / 2, flameW, flameH);
        }
      }

      ctx.font = '900 22px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        hTxt,
        stackX + flameW + 10 + (stackPillW - flameW - 10) / 2,
        botCenterY + 2
      );
      ctx.textAlign = 'left';
    }

    rightEdgeX = stackX - 18;

    if (physicalMerchImg) {
      const merchBoxSize = totalStackH;
      const merchX = rightEdgeX - merchBoxSize;
      const merchY = baselineBottomY - merchBoxSize;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 5;
      drawRoundedRect(ctx, merchX, merchY, merchBoxSize, merchBoxSize, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      const mRatio = physicalMerchImg.width / Math.max(1, physicalMerchImg.height);
      let mw = merchBoxSize - 10;
      let mh = merchBoxSize - 10;
      if (mRatio > 1) mh = mw / mRatio;
      else mw = mh * mRatio;
      ctx.drawImage(
        physicalMerchImg,
        merchX + (merchBoxSize - mw) / 2,
        merchY + (merchBoxSize - mh) / 2,
        mw,
        mh
      );
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#fe9a00';
      drawRoundedRect(ctx, merchX, merchY, merchBoxSize, merchBoxSize, 16);
      ctx.stroke();
      ctx.restore();

      rightEdgeX = merchX - 20;
    }

    if (validAvatars.length > 0) {
      const avSize = 114;
      const avStep = 76;
      const totalAvW = avSize + (validAvatars.length - 1) * avStep;
      const availStart = curX + 4;
      const availEnd = rightEdgeX - 4;
      const centeredStartX = Math.max(
        availStart,
        availStart + (availEnd - availStart - totalAvW) / 2
      );
      const avCenterY = baselineBottomY - avSize / 2;

      validAvatars.forEach((avImg, idx) => {
        const cx = centeredStartX + idx * avStep + avSize / 2;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.88)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = '#09090b';
        ctx.fill();
        ctx.clip();
        ctx.drawImage(avImg, cx - avSize / 2, avCenterY - avSize / 2, avSize, avSize);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, avCenterY, avSize / 2, 0, Math.PI * 2);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#fe9a00';
        ctx.stroke();
      });
    }

    const blob: Blob | null = await new Promise(resolve =>
      canvas.toBlob(b => resolve(b), 'image/webp', 0.9)
    );
    if (!blob) return null;

    const path = 'hero-banners/contest_hero_' + Date.now() + '.webp';
    const { error: upErr } = await supabase.storage.from('assets').upload(path, blob, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '31536000'
    });

    if (!upErr) {
      return supabase.storage.from('assets').getPublicUrl(path).data?.publicUrl || null;
    }
    return URL.createObjectURL(blob);
  };

  const persistSlidesToDatabase = async (slidesToSave: any[]) => {
    const { error: slideDelErr } = await supabase
      .from('hero_slides')
      .delete()
      .not('id', 'is', null);
    if (slideDelErr) throw slideDelErr;

    const validSlides = slidesToSave
      .filter((s: any) => s.desktop_url || s.mobile_url)
      .map((slide: any) => {
        const p = slide.placement || 'home';
        const baseType = slide.linkType || 'series';
        return {
          desktop_url: slide.desktop_url,
          mobile_url: slide.mobile_url,
          link_type: p === 'home' ? baseType : `${p}::${baseType}`,
          link_target: slide.linkTarget || '',
          starts_at: slide.startsAt ? new Date(slide.startsAt).toISOString() : null,
          ends_at: slide.endsAt ? new Date(slide.endsAt).toISOString() : null
        };
      });

    if (validSlides.length > 0) {
      let { error: slideInsErr } = await supabase.from('hero_slides').insert(validSlides);
      if (slideInsErr && String(slideInsErr.message || '').includes('starts_at')) {
        const fallbackSlides = validSlides.map(({ starts_at, ends_at, ...rest }: any) => rest);
        const retry = await supabase.from('hero_slides').insert(fallbackSlides);
        slideInsErr = retry.error;
      }
      if (slideInsErr) throw slideInsErr;
    }
    invalidateHomeHeroCache();
  };

  const handleGenerateAndApplyBanners = async (slideId: any, silent = false) => {
    if (!studioBgUrl) {
      if (!silent) alert('Please select or upload background artwork first!');
      return;
    }

    setIsGeneratingBanners(true);
    try {
      const [desktopBlob, mobileBlob] = await Promise.all([
        renderBannerCanvasToBlob('desktop', slideId),
        renderBannerCanvasToBlob('mobile', slideId)
      ]);

      if (!desktopBlob || !mobileBlob) {
        throw new Error('Could not generate banner images.');
      }

      const ts = Date.now();
      const desktopPath = `hero-banners/store_hero_pc_${ts}.webp`;
      const mobilePath = `hero-banners/store_hero_mobile_${ts}.webp`;

      const [upDesktop, upMobile] = await Promise.all([
        supabase.storage
          .from('assets')
          .upload(desktopPath, desktopBlob, {
            upsert: true,
            contentType: 'image/webp',
            cacheControl: '31536000'
          }),
        supabase.storage
          .from('assets')
          .upload(mobilePath, mobileBlob, {
            upsert: true,
            contentType: 'image/webp',
            cacheControl: '31536000'
          })
      ]);

      let desktopFinalUrl = '';
      let mobileFinalUrl = '';

      if (!upDesktop.error) {
        desktopFinalUrl =
          supabase.storage.from('assets').getPublicUrl(desktopPath).data?.publicUrl || '';
      }
      if (!upMobile.error) {
        mobileFinalUrl =
          supabase.storage.from('assets').getPublicUrl(mobilePath).data?.publicUrl || '';
      }

      if (!desktopFinalUrl) desktopFinalUrl = URL.createObjectURL(desktopBlob);
      if (!mobileFinalUrl) mobileFinalUrl = URL.createObjectURL(mobileBlob);

      const currentSlideObj = slides.find((s: any) => s.id === slideId);
      const isContestLook =
        currentSlideObj?.placement === 'leaderboard' ||
        String(studioBadge || '').toUpperCase().includes('CONTEST') ||
        String(studioBadge || '').toUpperCase().includes('SUPER FAN') ||
        String(studioCtaLabel || '').toUpperCase().includes('PRIZE');

      const resolvedPlacement = isContestLook
        ? 'leaderboard'
        : currentSlideObj?.placement || 'home';

      const nextLinkType =
        studioSourceMode === 'series' && resolvedPlacement !== 'leaderboard'
          ? 'series'
          : 'external';
      const nextLinkTarget =
        resolvedPlacement === 'leaderboard'
          ? '/?view=leaderboard'
          : studioSourceMode === 'series' && selectedStudioSeries
          ? selectedStudioSeries.slug
          : selectedStudioProduct
          ? `/?view=shop&item=${encodeURIComponent(
              selectedStudioProduct.slug || selectedStudioProduct.id
            )}`
          : `/?view=shop`;

      const autoStartsAt =
        resolvedPlacement === 'home' && selectedStudioProduct?.available_from
          ? toSlideLocalInput(selectedStudioProduct.available_from)
          : undefined;
      const autoEndsAt =
        resolvedPlacement === 'home' && selectedStudioProduct?.available_until
          ? toSlideLocalInput(selectedStudioProduct.available_until)
          : undefined;

      const now = new Date();
      const liveCurrentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const isFutureScheduledLeaderboard =
        resolvedPlacement === 'leaderboard' &&
        selectedScheduleKey !== 'default' &&
        selectedScheduleKey !== liveCurrentMonthKey;

      if (!isFutureScheduledLeaderboard) {
        const updatedSlides = slides.map((s: any) =>
          s.id === slideId
            ? {
                ...s,
                placement: resolvedPlacement,
                desktop_url: desktopFinalUrl,
                mobile_url: mobileFinalUrl,
                linkType: nextLinkType,
                linkTarget: nextLinkTarget,
                startsAt: autoStartsAt || s.startsAt || '',
                endsAt: autoEndsAt || s.endsAt || ''
              }
            : s
        );

        setSlides(updatedSlides);
        await persistSlidesToDatabase(updatedSlides);
      }

      if (resolvedPlacement === 'leaderboard') {
        const generatedHeroUrl = desktopFinalUrl || mobileFinalUrl || config.heroBannerUrl;
        let nextConfig: LeaderboardPrizesConfig;

        if (selectedScheduleKey !== 'default') {
          const prevMonthSlice = config.scheduledMonths?.[selectedScheduleKey] || {
            contestTheme: activeSlice.contestTheme,
            seasonTitle: activeSlice.seasonTitle,
            seasonSubtitle: activeSlice.seasonSubtitle,
            heroBannerUrl: generatedHeroUrl,
            grandPrizeItems: activeSlice.grandPrizeItems,
            tiers: activeSlice.tiers
          };
          nextConfig = {
            ...config,
            scheduledMonths: {
              ...(config.scheduledMonths || {}),
              [selectedScheduleKey]: {
                ...prevMonthSlice,
                heroBannerUrl: generatedHeroUrl
              }
            }
          };
        } else {
          nextConfig = {
            ...config,
            heroBannerUrl: generatedHeroUrl
          };
        }

        setConfig(nextConfig);
        localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
        await supabase.from('app_settings').upsert({
          id: 1,
          leaderboard_prizes_config: nextConfig
        });
      }

      window.dispatchEvent(new Event('seriesUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      if (setIsDirty) setIsDirty(false);
      setActiveStudioSlideId(null);

      if (!silent) {
        alert(
          resolvedPlacement === 'leaderboard'
            ? 'SUCCESS! PC & Mobile Contest Banners generated and published live to the Leaderboard Top Fans tab!'
            : 'SUCCESS! PC & Mobile Hero Banners generated and saved live!'
        );
      }
    } catch (err: any) {
      if (!silent) {
        alert('Failed to generate hero banners: ' + (err.message || 'Please try again.'));
      }
    } finally {
      setIsGeneratingBanners(false);
    }
  };

  const addSlide = () => {
    const newId = Date.now() + Math.floor(Math.random() * 1000);
    setSlides(prev => [
      ...prev,
      {
        id: newId,
        placement: 'leaderboard',
        linkType: 'external',
        linkTarget: '/?view=leaderboard',
        desktop_url: '',
        mobile_url: '',
        startsAt: '',
        endsAt: ''
      }
    ]);
    openStudioForSlide(newId);
    if (setIsDirty) setIsDirty(true);

    setTimeout(() => {
      const el = document.getElementById(`hero-slide-card-${newId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
  };

  const removeSlide = (idToRemove: any) => {
    if (!window.confirm('Delete this hero slide?')) return;
    setSlides(prev => prev.filter((slide: any) => slide.id !== idToRemove));
    if (setIsDirty) setIsDirty(true);
  };

  const moveSlide = (index: number, direction: 'up' | 'down') => {
    setSlides(prev => {
      const next = [...prev];
      if (direction === 'up' && index > 0) {
        [next[index - 1], next[index]] = [next[index], next[index - 1]];
      } else if (direction === 'down' && index < next.length - 1) {
        [next[index + 1], next[index]] = [next[index], next[index + 1]];
      }
      return next;
    });
    if (setIsDirty) setIsDirty(true);
  };

  const updateSlide = (id: any, field: string, value: any) => {
    setSlides(prev =>
      prev.map((slide: any) => (slide.id === id ? { ...slide, [field]: value } : slide))
    );
    if (setIsDirty) setIsDirty(true);
  };

  const handleSaveHeroSlides = async () => {
    setIsSavingSlides(true);
    try {
      await persistSlidesToDatabase(slides);
      window.dispatchEvent(new Event('seriesUpdated'));
      window.dispatchEvent(new Event('vaultUpdated'));
      await fetchPrizeStoreCatalog();
      if (setIsDirty) setIsDirty(false);
      alert('SUCCESS! All Hero Banners saved across the app!');
    } catch (err: any) {
      alert('Failed to save Hero Banners: ' + err.message);
    } finally {
      setIsSavingSlides(false);
    }
  };

  const renderLiveBannerPreview = (mode: 'desktop' | 'mobile') => {
    const activeSlideObj = slides.find((s: any) => String(s.id) === String(activeStudioSlideId));
    const isHypeCardMode = activeSlideObj?.placement === 'leaderboard';
    const effectiveMode = isHypeCardMode ? 'desktop' : mode;

    const zoom = (effectiveMode === 'desktop' ? pcZoom : mobileZoom) / 100;
    const panX = effectiveMode === 'desktop' ? pcPanX : mobilePanX;
    const panY = effectiveMode === 'desktop' ? pcPanY : mobilePanY;
    const isHorizontal = studioEdgePosition === 'bottom' || studioEdgePosition === 'top';

    const HeaderRow = (
      <div className="relative z-10 w-full flex items-center justify-between gap-2 pointer-events-none">
        {studioHeadline ? (
          <div className="px-3.5 py-1.5 rounded-xl bg-zinc-950/85 backdrop-blur-md border border-[#fe9a00]/60 shadow-lg max-w-[68%]">
            <span
              className={`font-black italic uppercase tracking-tight text-white block truncate ${
                effectiveMode === 'desktop' ? 'text-sm sm:text-base' : 'text-xs'
              }`}
            >
              {studioHeadline}
            </span>
          </div>
        ) : (
          <div />
        )}

        {studioCtaLabel && (
          <span
            className={`px-3.5 py-1.5 rounded-full bg-[#fe9a00] text-black font-black uppercase tracking-wider shadow-[0_0_15px_rgba(254,154,0,0.5)] shrink-0 ${
              effectiveMode === 'desktop' ? 'text-[9px] sm:text-[10px]' : 'text-[8px]'
            }`}
          >
            {studioCtaLabel}
          </span>
        )}
      </div>
    );

    const cleanPreviewShopVal =
      String(studioPriceLabel || '$50')
        .toUpperCase()
        .replace(/\b(OFF|SHOP|STORE|CODE|COUPON)\b/g, '')
        .trim() || String(studioPriceLabel || '$50').toUpperCase();

    const previewPhysicalMerchUrl = primaryBannerPhysicalMerchUrl;

    const ItemsBar = (
      <div
        className={`relative z-10 pointer-events-none ${
          isHorizontal
            ? 'w-full flex items-end justify-between gap-2 pt-2'
            : 'w-[48%] flex flex-col items-center text-center gap-2.5 my-auto'
        }`}
      >
        <div className="flex items-end gap-1.5 sm:gap-2 shrink-0">
          {studioCardAssets.slice(0, 2).map(card => (
            <div
              key={card.id}
              className="h-12 sm:h-[68px] aspect-[1.58] rounded-xl overflow-hidden border-2 border-[#fe9a00] bg-black shadow-[0_8px_24px_rgba(0,0,0,0.9)] shrink-0"
            >
              <img
                src={card.image_url}
                alt={card.label}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>

        {studioAvatars.length > 0 && (
          <div className="flex items-center -space-x-2.5 sm:-space-x-3 shrink-0 pb-0.5">
            {studioAvatars.slice(0, 5).map((u, idx) => (
              <img
                key={idx}
                src={u}
                alt=""
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-[#fe9a00] bg-zinc-950 shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
              />
            ))}
          </div>
        )}

        <div className="flex items-end gap-1.5 sm:gap-2 shrink-0">
          {previewPhysicalMerchUrl && (
            <div className="w-14 h-14 sm:w-[66px] sm:h-[66px] rounded-xl overflow-hidden border-2 border-[#fe9a00] bg-white shadow-[0_8px_22px_rgba(0,0,0,0.9)] shrink-0">
              <img
                src={previewPhysicalMerchUrl}
                alt="Physical Item"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="flex flex-col gap-1 sm:gap-1.5 shrink-0">
            {studioPriceLabel && (
              <span className="h-6 sm:h-[30px] px-2.5 sm:px-3 rounded-xl bg-zinc-950/95 border-2 border-[#fe9a00] text-[#fe9a00] text-xs sm:text-sm font-black italic uppercase flex items-center justify-between gap-1.5 shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.9)]">
                <img
                  src={SAT_AM_SHOP_LOGO_URL}
                  alt="Sat AM Shop"
                  className="h-3.5 sm:h-4 w-auto object-contain"
                />
                <span>{cleanPreviewShopVal}</span>
              </span>
            )}

            {studioBonusHypes > 0 && (
              <span className="h-6 sm:h-[30px] px-2.5 sm:px-3 rounded-full bg-[#381d06]/95 border-2 border-yellow-400 text-white text-[9px] sm:text-[10px] font-black uppercase flex items-center justify-center gap-1 shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.9)]">
                <span
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 inline-block shrink-0 bg-gradient-to-b from-yellow-200 via-yellow-400 to-[#fe9a00]"
                  style={{
                    WebkitMaskImage: `url('${GOLD_HYPE_ICON_URL}')`,
                    WebkitMaskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskImage: `url('${GOLD_HYPE_ICON_URL}')`,
                    maskSize: 'contain',
                    maskRepeat: 'no-repeat',
                    maskPosition: 'center'
                  }}
                />
                +{studioBonusHypes} HYPES
              </span>
            )}
          </div>
        </div>
      </div>
    );

    return (
      <div
        onClick={() => setActiveCropDevice(isHypeCardMode || mode === 'desktop' ? 'pc' : 'mobile')}
        className={`relative w-full overflow-hidden rounded-2xl border-2 transition-all bg-zinc-950 select-none shadow-2xl flex flex-col justify-between cursor-pointer ${
          isHypeCardMode
            ? 'aspect-[1.58] p-3.5 sm:p-4'
            : mode === 'desktop'
            ? 'aspect-[3/1] p-2.5 sm:p-3.5'
            : 'aspect-[2/3] max-w-[240px] mx-auto p-2.5'
        } ${
          isHypeCardMode ||
          (mode === 'desktop' && activeCropDevice === 'pc') ||
          (mode === 'mobile' && activeCropDevice === 'mobile')
            ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/40'
            : 'border-zinc-800 hover:border-zinc-600'
        }`}
      >
        {studioBgUrl && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              src={studioBgUrl}
              alt="Hero Preview"
              className="w-full h-full object-cover transition-transform duration-150"
              style={{
                objectPosition: `${panX}% ${panY}%`,
                transform: `scale(${zoom})`,
                transformOrigin: `${panX}% ${panY}%`
              }}
            />
          </div>
        )}

        <div className="relative z-10 flex flex-col gap-1.5 w-full">
          {studioHeaderPosition === 'top' && HeaderRow}
          {studioEdgePosition === 'top' && ItemsBar}
        </div>

        {!isHorizontal && (
          <div
            className={`relative z-10 w-full flex my-auto ${
              studioEdgePosition === 'left' ? 'justify-start' : 'justify-end'
            }`}
          >
            {ItemsBar}
          </div>
        )}

        <div className="relative z-10 flex flex-col gap-1.5 w-full mt-auto">
          {studioHeaderPosition === 'bottom' && HeaderRow}
          {studioEdgePosition === 'bottom' && ItemsBar}
        </div>
      </div>
    );
  };

  // --- UNIFIED 5-TIER PRIZE BUILDER HELPERS ---
  const commitUpdatedTiers = (rawNextTiers: LeaderboardPrizeTierConfig[]) => {
    const nextTiers = syncConsolidatedRank4ToRank5(rawNextTiers);
    const rank1Items =
      Array.isArray(nextTiers[0]?.prizeItems) && nextTiers[0].prizeItems.length > 0
        ? nextTiers[0].prizeItems
        : activeSlice.grandPrizeItems;

    setConfig((prev: LeaderboardPrizesConfig) => {
      if (selectedScheduleKey === 'default') {
        if (prev.draftSlice) {
          return {
            ...prev,
            draftSlice: {
              ...prev.draftSlice,
              grandPrizeItems: rank1Items,
              tiers: nextTiers
            }
          };
        }
        return {
          ...prev,
          grandPrizeItems: rank1Items,
          tiers: nextTiers
        };
      }
      const prevMonth = prev.scheduledMonths?.[selectedScheduleKey] || {
        contestTheme: prev.contestTheme,
        seasonTitle: prev.seasonTitle,
        seasonSubtitle: prev.seasonSubtitle,
        heroBannerUrl: prev.heroBannerUrl,
        grandPrizeItems: rank1Items,
        tiers: nextTiers
      };
      if (prevMonth.draftSlice) {
        return {
          ...prev,
          scheduledMonths: {
            ...(prev.scheduledMonths || {}),
            [selectedScheduleKey]: {
              ...prevMonth,
              draftSlice: {
                ...prevMonth.draftSlice,
                grandPrizeItems: rank1Items,
                tiers: nextTiers
              }
            }
          }
        };
      }
      return {
        ...prev,
        scheduledMonths: {
          ...(prev.scheduledMonths || {}),
          [selectedScheduleKey]: {
            ...prevMonth,
            grandPrizeItems: rank1Items,
            tiers: nextTiers
          }
        }
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const rebuildTierSummaryAndPerks = (tier: LeaderboardPrizeTierConfig): LeaderboardPrizeTierConfig => {
    const items = tier.prizeItems || [];
    const autoPerks: string[] = items.map(it =>
      it.shippingNote ? `${it.title} (Winner covers shipping)` : it.title
    );
    if (tier.storeDiscountLabel?.trim()) {
      autoPerks.push(
        tier.storeDiscountLabel.includes('SHOP')
          ? `Saturday AM ${tier.storeDiscountLabel}`
          : tier.storeDiscountLabel
      );
    }
    if (Number(tier.goldHypesBonus || 0) > 0) {
      autoPerks.push(
        `+${tier.goldHypesBonus} Vaulted Hype${Number(tier.goldHypesBonus) > 1 ? 's' : ''}`
      );
    }

    const summaryParts = items.map(it => it.title).filter(Boolean);
    const nextTitle =
      summaryParts.length > 0
        ? summaryParts.join(' + ')
        : tier.title || `${tier.rankLabel} Prize`;

    return {
      ...tier,
      title: nextTitle,
      imageUrl: items[0]?.imageUrl || tier.imageUrl,
      linkedStoreProductId: items[0]?.linkedStoreProductId || '',
      perks: autoPerks
    };
  };

  const updateTierMeta = (
    place: 1 | 2 | 3 | 4 | 5,
    patch: Partial<LeaderboardPrizeTierConfig>
  ) => {
    const nextTiers = activeSlice.tiers.map((t: LeaderboardPrizeTierConfig) => {
      if (t.place !== place) return t;
      return rebuildTierSummaryAndPerks({ ...t, ...patch });
    });
    commitUpdatedTiers(nextTiers);
  };

  const handleAddPrizeRowToTier = (place: 1 | 2 | 3 | 4 | 5) => {
    const nextTiers = activeSlice.tiers.map((t: LeaderboardPrizeTierConfig) => {
      if (t.place !== place) return t;
      const existing = Array.isArray(t.prizeItems) ? t.prizeItems : [];
      const newItem: GrandPrizeStackItem = {
        id: `t${place}-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        tag: place === 1 ? 'PHYSICAL MERCH' : 'DIGITAL PRIZE',
        title: place === 1 ? 'Select Shopify or Store Prize' : 'Select Store / Vault Prize',
        description: '',
        imageUrl:
          'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png',
        linkedStoreProductId: '',
        itemType: place === 1 ? 'physical' : 'digital',
        shippingNote: place === 1,
        showShopLogo: place === 1,
        shopLogoCorner: 'top-right'
      };
      return rebuildTierSummaryAndPerks({
        ...t,
        prizeItems: [...existing, newItem]
      });
    });
    commitUpdatedTiers(nextTiers);
  };

  const handleRemovePrizeRowFromTier = (place: 1 | 2 | 3 | 4 | 5, itemIdx: number) => {
    const nextTiers = activeSlice.tiers.map((t: LeaderboardPrizeTierConfig) => {
      if (t.place !== place) return t;
      const existing = Array.isArray(t.prizeItems) ? t.prizeItems : [];
      const filtered = existing.filter((_, idx) => idx !== itemIdx);
      return rebuildTierSummaryAndPerks({
        ...t,
        prizeItems: filtered
      });
    });
    commitUpdatedTiers(nextTiers);
  };

  const handleUpdatePrizeRowInTier = (
    place: 1 | 2 | 3 | 4 | 5,
    itemIdx: number,
    patch: Partial<GrandPrizeStackItem>
  ) => {
    const nextTiers = activeSlice.tiers.map((t: LeaderboardPrizeTierConfig) => {
      if (t.place !== place) return t;
      const existing = Array.isArray(t.prizeItems) ? t.prizeItems : [];
      const updatedItems = existing.map((it, idx) =>
        idx === itemIdx ? { ...it, ...patch } : it
      );
      return rebuildTierSummaryAndPerks({
        ...t,
        prizeItems: updatedItems
      });
    });
    commitUpdatedTiers(nextTiers);
  };

  const resolveItemAvatarUrlsForStudio = useCallback(
    (item: GrandPrizeStackItem): string[] => {
      const upperTag = String(item.tag || '').toUpperCase();
      const lowerTitle = String(item.title || '').trim().toLowerCase();
      const linkKey = String(item.linkedStoreProductId || '');
      const hasSkinWord = upperTag.includes('SKIN') || lowerTitle.includes('skin');
      const isAvType =
        !hasSkinWord &&
        (upperTag.includes('AVATAR') ||
          lowerTitle.includes('avatar') ||
          linkKey.startsWith('avatar_'));
      if (!isAvType) return [];

      if (Array.isArray(item.avatarUrls) && item.avatarUrls.length > 0) {
        return item.avatarUrls.filter(Boolean);
      }
      const matchedOpt = storeCatalogOptions.find(
        o =>
          (linkKey && o.optionKey === linkKey) ||
          String(o.title || '').trim().toLowerCase() === lowerTitle
      );
      if (matchedOpt?.avatarUrls && matchedOpt.avatarUrls.length > 0) {
        return matchedOpt.avatarUrls;
      }
      if (linkKey.startsWith('avatar_') && item.imageUrl) {
        return [item.imageUrl];
      }
      return [];
    },
    [storeCatalogOptions]
  );

  const handleSavePrizePoolTemplate = async () => {
    const cleanName =
      prizePoolTemplateName.trim() ||
      window.prompt('Name this Prize Pool Template (saves all Ranks #1-#5 for next time):', activeSlice.seasonTitle || 'Monthly Contest Setup')?.trim() ||
      '';
    if (!cleanName) return;

    const syncedTiers = syncConsolidatedRank4ToRank5(activeSlice.tiers);
    const newTpl: SavedPrizePoolTemplate = {
      id: 'pool_tpl_' + Date.now(),
      name: cleanName,
      createdAt: new Date().toISOString(),
      tiers: JSON.parse(JSON.stringify(syncedTiers))
    };

    const nextTemplates = [
      newTpl,
      ...(config.savedPrizeTemplates || []).filter(t => t.name.toLowerCase() !== cleanName.toLowerCase())
    ];
    const nextConfig: LeaderboardPrizesConfig = {
      ...config,
      savedPrizeTemplates: nextTemplates
    };
    setConfig(nextConfig);
    setPrizePoolTemplateName('');
    try {
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
    } catch {
      // ignore
    }
    await supabase.from('app_settings').upsert({ id: 1, leaderboard_prizes_config: nextConfig });
    setSaveMessage('⭐ Saved Prize Pool Template "' + cleanName + '" for future contests!');
    setTimeout(() => setSaveMessage(null), 4000);
  };

  const handleLoadPrizePoolTemplate = (tpl: SavedPrizePoolTemplate) => {
    const clonedTiers = normalizeFivePrizeTiers(JSON.parse(JSON.stringify(tpl.tiers)));
    commitUpdatedTiers(clonedTiers);
    setSaveMessage('Loaded Prize Pool Template "' + tpl.name + '"! Click Publish or Save Draft below when ready.');
    setTimeout(() => setSaveMessage(null), 4500);
  };

  const handleDeletePrizePoolTemplate = async (id: string) => {
    const nextTemplates = (config.savedPrizeTemplates || []).filter(t => t.id !== id);
    const nextConfig: LeaderboardPrizesConfig = { ...config, savedPrizeTemplates: nextTemplates };
    setConfig(nextConfig);
    try {
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
    } catch {
      // ignore
    }
    await supabase.from('app_settings').upsert({ id: 1, leaderboard_prizes_config: nextConfig });
  };

  const handleSaveSingleItemTemplate = async (item: GrandPrizeStackItem) => {
    const cleanName = window.prompt('Save this prize as a reusable template for future contests:', item.title || 'Saved Prize')?.trim();
    if (!cleanName) return;
    const resolvedAvs = resolveItemAvatarUrlsForStudio(item);
    const newSingle: SavedSinglePrizeTemplate = {
      id: 'item_tpl_' + Date.now(),
      name: cleanName,
      item: JSON.parse(
        JSON.stringify({
          ...item,
          ...(resolvedAvs.length > 0 ? { avatarUrls: resolvedAvs } : {})
        })
      )
    };
    const nextItems = [
      newSingle,
      ...(config.savedItemTemplates || []).filter(x => x.name.toLowerCase() !== cleanName.toLowerCase())
    ];
    const nextConfig: LeaderboardPrizesConfig = { ...config, savedItemTemplates: nextItems };
    setConfig(nextConfig);
    try {
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
    } catch {
      // ignore
    }
    await supabase.from('app_settings').upsert({ id: 1, leaderboard_prizes_config: nextConfig });
    setSaveMessage('⭐ Saved "' + cleanName + '" to your Prize Item Templates dropdown!');
    setTimeout(() => setSaveMessage(null), 4000);
  };

  const handleDeleteSingleItemTemplate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextItems = (config.savedItemTemplates || []).filter(x => x.id !== id);
    const nextConfig: LeaderboardPrizesConfig = { ...config, savedItemTemplates: nextItems };
    setConfig(nextConfig);
    try {
      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
    } catch {
      // ignore
    }
    await supabase.from('app_settings').upsert({ id: 1, leaderboard_prizes_config: nextConfig });
  };

  const handleSelectCatalogProductForPrizeRow = (
    place: 1 | 2 | 3 | 4 | 5,
    itemIdx: number,
    optionKey: string
  ) => {
    if (!optionKey) {
      handleUpdatePrizeRowInTier(place, itemIdx, {
        linkedStoreProductId: '',
        avatarUrls: [],
        itemType: 'custom'
      });
      return;
    }

    if (optionKey.startsWith('saved_tpl_')) {
      const tplId = optionKey.replace('saved_tpl_', '');
      const savedTpl = (config.savedItemTemplates || []).find(x => x.id === tplId);
      if (savedTpl?.item) {
        const { id: _oldId, ...restItem } = savedTpl.item;
        handleUpdatePrizeRowInTier(place, itemIdx, { ...restItem });
      }
      return;
    }

    const found = storeCatalogOptions.find(o => o.optionKey === optionKey);
    if (!found) return;

    const isPhysical = found.itemType === 'physical';
    handleUpdatePrizeRowInTier(place, itemIdx, {
      linkedStoreProductId: found.optionKey,
      itemType: found.itemType,
      tag: found.tag,
      title: found.title,
      description: found.description,
      imageUrl: found.imageUrl,
      avatarUrls: found.avatarUrls || [],
      productUrl: found.productUrl || '',
      shippingNote: isPhysical,
      showShopLogo: isPhysical
    });
  };

  const handleClearScheduledMonth = (monthKey: string) => {
    if (
      !window.confirm(
        `Remove custom schedule for ${monthKey} and revert it to the Default Template?`
      )
    )
      return;
    setConfig((prev: LeaderboardPrizesConfig) => {
      const nextMap = { ...(prev.scheduledMonths || {}) };
      delete nextMap[monthKey];
      return { ...prev, scheduledMonths: nextMap };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const persistContestWithMode = async (
    mode: 'draft' | 'publish_now' | 'schedule_golive'
  ) => {
    if (mode === 'schedule_golive' && !scheduledGoLiveAt) {
      alert('Please choose a Go-Live Date & Time first!');
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);

    try {
      if (mode !== 'draft') {
        if (activeStudioSlideId && studioBgUrl) {
          await handleGenerateAndApplyBanners(activeStudioSlideId, true);
        } else {
          const updatedSlidesForSchedule =
            mode === 'schedule_golive' && scheduledGoLiveAt
              ? slides.map((s: any) =>
                  s.placement === 'leaderboard' ? { ...s, startsAt: scheduledGoLiveAt } : s
                )
              : slides;
          if (mode === 'schedule_golive') setSlides(updatedSlidesForSchedule);
          await persistSlidesToDatabase(updatedSlidesForSchedule);
        }
      }

      const syncedTiers = syncConsolidatedRank4ToRank5(activeSlice.tiers);
      const nowIso = new Date().toISOString();
      const nowObj = new Date();
      const liveMonthKey =
        nowObj.getFullYear() + '-' + String(nowObj.getMonth() + 1).padStart(2, '0');

      let resolvedContestBannerUrl = activeLeaderboardHeroUrl || activeSlice.heroBannerUrl;

      if (autoSyncBannerOnPublish) {
        const autoBanner = await autoBuildBannerFromRank1Prizes(
          syncedTiers,
          activeSlice.seasonTitle || studioHeadline || 'TOP 5 SUPER FAN DROP'
        );
        if (autoBanner) {
          resolvedContestBannerUrl = autoBanner;

          // Replace any old Underground leaderboard slides in hero_slides when publishing live!
          if (mode === 'publish_now' && (selectedScheduleKey === 'default' || selectedScheduleKey === liveMonthKey)) {
            const nonLbSlides = slides.filter((s: any) => s.placement !== 'leaderboard');
            const newLbSlide = {
              id: Date.now(),
              placement: 'leaderboard',
              desktop_url: autoBanner,
              mobile_url: autoBanner,
              linkType: 'external',
              linkTarget: '/?view=leaderboard',
              startsAt: '',
              endsAt: ''
            };
            const mergedSlides = [...nonLbSlides, newLbSlide];
            setSlides(mergedSlides);
            await persistSlidesToDatabase(mergedSlides);
          }
        }
      }

      const hasAnyPrizeItems = syncedTiers
        .filter(t => t.place <= 4)
        .some(t => Array.isArray(t.prizeItems) && t.prizeItems.length > 0);
      const resolvedCookingFlag =
        mode === 'publish_now' && hasAnyPrizeItems
          ? false
          : Boolean(activeSlice.explicitCookingToggle) || !hasAnyPrizeItems;

      const currentSlicePayload = {
        cookingPrizesMode: resolvedCookingFlag,
        contestTheme: activeSlice.contestTheme,
        seasonTitle: activeSlice.seasonTitle,
        seasonSubtitle: activeSlice.seasonSubtitle,
        heroBannerUrl: resolvedContestBannerUrl,
        grandPrizeItems: syncedTiers[0]?.prizeItems || activeSlice.grandPrizeItems,
        tiers: syncedTiers,
        publishedAt: nowIso
      };

      let nextConfig: LeaderboardPrizesConfig = { ...config };

      if (mode === 'draft') {
        if (selectedScheduleKey === 'default') {
          const { data: liveDb } = await supabase
            .from('app_settings')
            .select('leaderboard_prizes_config')
            .eq('id', 1)
            .maybeSingle();
          const liveBase = liveDb?.leaderboard_prizes_config || config;
          nextConfig = {
            ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
            ...liveBase,
            pastWinnersHistory: config.pastWinnersHistory || liveBase.pastWinnersHistory || [],
            draftSlice: { ...currentSlicePayload, status: 'draft' }
          };
        } else {
          const existingM = config.scheduledMonths?.[selectedScheduleKey];
          nextConfig = {
            ...config,
            scheduledMonths: {
              ...(config.scheduledMonths || {}),
              [selectedScheduleKey]:
                existingM && existingM.status === 'published'
                  ? { ...existingM, draftSlice: { ...currentSlicePayload, status: 'draft' } }
                  : { ...currentSlicePayload, status: 'draft', draftSlice: null }
            }
          };
        }
      } else if (mode === 'publish_now') {
        if (selectedScheduleKey === 'default') {
          const cleanedMonths = { ...(config.scheduledMonths || {}) };
          delete cleanedMonths[liveMonthKey];
          nextConfig = {
            ...config,
            ...currentSlicePayload,
            scheduledMonths: cleanedMonths,
            status: 'published',
            publishAt: null,
            publishedAt: nowIso,
            draftSlice: null,
            scheduledRelease: null
          };
        } else {
          nextConfig = {
            ...config,
            scheduledMonths: {
              ...(config.scheduledMonths || {}),
              [selectedScheduleKey]: {
                ...currentSlicePayload,
                status: 'published',
                publishAt: null,
                draftSlice: null
              }
            }
          };
        }
      } else if (mode === 'schedule_golive') {
        const publishIso = new Date(scheduledGoLiveAt).toISOString();
        if (selectedScheduleKey === 'default') {
          const { data: liveDb } = await supabase
            .from('app_settings')
            .select('leaderboard_prizes_config')
            .eq('id', 1)
            .maybeSingle();
          const liveBase = liveDb?.leaderboard_prizes_config || config;
          nextConfig = {
            ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
            ...liveBase,
            pastWinnersHistory: config.pastWinnersHistory || liveBase.pastWinnersHistory || [],
            draftSlice: null,
            scheduledRelease: {
              publishAt: publishIso,
              targetMonthKey: 'default',
              slice: { ...currentSlicePayload, status: 'scheduled', publishAt: publishIso }
            }
          };
        } else {
          nextConfig = {
            ...config,
            scheduledMonths: {
              ...(config.scheduledMonths || {}),
              [selectedScheduleKey]: {
                ...currentSlicePayload,
                status: 'scheduled',
                publishAt: publishIso,
                draftSlice: null
              }
            }
          };
        }
      }

      setConfig(nextConfig);
      try {
        localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
      } catch {
        // ignore
      }

      const { error } = await supabase.from('app_settings').upsert({
        id: 1,
        leaderboard_prizes_config: nextConfig
      });

      if (error) {
        setSaveMessage('Saved to local preview!');
      } else if (mode === 'draft') {
        setSaveMessage(
          '📝 Saved as Private Draft! Live Leaderboard remains unchanged until you Publish or Schedule.'
        );
      } else if (mode === 'schedule_golive') {
        setSaveMessage(
          '⏰ Scheduled! Contest will automatically go live on ' +
            new Date(scheduledGoLiveAt).toLocaleString() +
            '.'
        );
      } else {
        setSaveMessage('🚀 Published Live! Contest Banner & Prizes (#1–#5) are now live!');
      }
      if (setIsDirty) setIsDirty(false);
      setTimeout(() => setSaveMessage(null), 6000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardDraft = async () => {
    if (
      !window.confirm(
        'Discard unsaved draft changes and revert to the currently published contest?'
      )
    )
      return;
    const nextConfig: LeaderboardPrizesConfig =
      selectedScheduleKey === 'default'
        ? { ...config, draftSlice: null }
        : {
            ...config,
            scheduledMonths: {
              ...(config.scheduledMonths || {}),
              [selectedScheduleKey]: {
                ...(config.scheduledMonths?.[selectedScheduleKey] as any),
                draftSlice: null,
                status: 'published'
              }
            }
          };
    setConfig(nextConfig);
    localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextConfig));
    await supabase.from('app_settings').upsert({ id: 1, leaderboard_prizes_config: nextConfig });
    setSaveMessage('Reverted to live published contest.');
    setTimeout(() => setSaveMessage(null), 3500);
  };

  const handleSavePrizes = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistContestWithMode('publish_now');
  };

    const scheduledMonthKeys = Object.keys(config.scheduledMonths || {}).sort();

  const shopifyMerchOpts = storeCatalogOptions.filter(o => o.group === 'shopify_merch');
  const storeBundleOpts = storeCatalogOptions.filter(o => o.group === 'store_bundle');
  const cardSkinOpts = storeCatalogOptions.filter(o => o.group === 'card_skin');
  const avatarOpts = storeCatalogOptions.filter(o => o.group === 'avatar');

  const activeLeaderboardHeroUrl = useMemo(() => {
    const lbSlide = slides.find((s: any) => s.placement === 'leaderboard');
    return lbSlide?.desktop_url || lbSlide?.mobile_url || activeSlice.heroBannerUrl;
  }, [slides, activeSlice.heroBannerUrl]);

  const renderShopDiscountBadge = (label?: string) => {
    if (!label || !label.trim()) return null;
    return (
      <div className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-gradient-to-r from-zinc-900 via-black to-zinc-900 border border-[#fe9a00] shadow-[0_0_12px_rgba(254,154,0,0.3)] shrink-0">
        <img
          src={SAT_AM_SHOP_LOGO_URL}
          alt="Sat AM Shop"
          className="h-4 w-auto object-contain shrink-0"
        />
        <span className="text-[9px] font-black uppercase tracking-wider text-[#fe9a00] whitespace-nowrap">
          {label}
        </span>
      </div>
    );
  };

  const renderGoldHypesBadge = (count?: number) => {
    const num = Number(count || 0);
    if (num <= 0) return null;
    return (
      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-950/90 border border-yellow-400 text-yellow-200 shadow-[0_0_10px_rgba(250,204,21,0.3)] shrink-0">
        <img
          src={GOLD_HYPE_ICON_URL}
          alt="Vaulted Hypes"
          className="w-3.5 h-3.5 object-contain shrink-0"
        />
        <span className="text-[9px] font-black uppercase tracking-wider whitespace-nowrap">
          +{num} Vaulted Hype{num > 1 ? 's' : ''}
        </span>
      </div>
    );
  };

  const [openDropdownRowKey, setOpenDropdownRowKey] = useState<string | null>(null);
  const [expandedCatalogGroup, setExpandedCatalogGroup] = useState<string>('shopify_merch');
  const [catalogMenuSearch, setCatalogMenuSearch] = useState<string>('');

  const renderUnifiedCatalogDropdown = (
    selectedValue: string | undefined,
    onSelect: (optionKey: string) => void,
    rowUid = 'row'
  ) => {
    const selectedOpt = storeCatalogOptions.find(o => o.optionKey === selectedValue);
    const isOpen = openDropdownRowKey === rowUid;
    const q = catalogMenuSearch.trim().toLowerCase();

    const groups = [
      { id: 'shopify_merch', title: '🛍️ Live Shopify Physical Merch', items: shopifyMerchOpts },
      { id: 'store_bundle', title: '🛒 In-App Store & Contest Bundles', items: storeBundleOpts },
      { id: 'card_skin', title: '🃏 Vault Hype Card Skins', items: cardSkinOpts },
      { id: 'avatar', title: '👤 Vault Character Avatars', items: avatarOpts }
    ];

    return (
      <div className="relative w-full">
        <button
          type="button"
          onClick={() => {
            setOpenDropdownRowKey(isOpen ? null : rowUid);
            setCatalogMenuSearch('');
          }}
          className="w-full bg-zinc-900 hover:bg-zinc-800 border border-[#fe9a00]/60 rounded-lg px-3 py-2 text-xs font-bold text-white flex items-center justify-between gap-2 cursor-pointer text-left"
        >
          <span className="truncate">
            {selectedOpt ? selectedOpt.label : '✍️ Custom / Graphic Library / Manual Upload'}
          </span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-[#fe9a00] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#fe9a00] shrink-0" />
          )}
        </button>

        {isOpen && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-[120] bg-zinc-950 border-2 border-[#fe9a00] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.95)] p-2.5 space-y-2 max-h-80 overflow-y-auto custom-scrollbar">
            <input
              type="text"
              autoFocus
              value={catalogMenuSearch}
              onChange={e => setCatalogMenuSearch(e.target.value)}
              placeholder="Filter items across all categories..."
              className="w-full bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
            />

            <button
              type="button"
              onClick={() => {
                onSelect('');
                setOpenDropdownRowKey(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black text-[11px] font-black uppercase tracking-wider cursor-pointer"
            >
              ✍️ Custom / Graphic Library / Manual Photo
            </button>

            {(config.savedItemTemplates || []).length > 0 && (
              <div className="border border-emerald-500/40 rounded-lg overflow-hidden bg-black">
                <div className="px-3 py-1.5 bg-emerald-950/50 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                  ⭐ Saved Prize Templates ({(config.savedItemTemplates || []).length})
                </div>
                <div className="max-h-36 overflow-y-auto divide-y divide-zinc-900 custom-scrollbar">
                  {(config.savedItemTemplates || []).map(st => (
                    <div
                      key={st.id}
                      onClick={() => {
                        onSelect('saved_tpl_' + st.id);
                        setOpenDropdownRowKey(null);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold flex items-center justify-between gap-2 hover:bg-[#fe9a00] hover:text-black text-zinc-100 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={st.item.imageUrl}
                          alt=""
                          className="w-6 h-6 rounded object-cover border border-zinc-700 bg-zinc-900 shrink-0"
                        />
                        <span className="truncate">{st.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={e => handleDeleteSingleItemTemplate(st.id, e)}
                        className="p-1 text-zinc-400 hover:text-red-500 shrink-0 cursor-pointer"
                        title="Delete saved template"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {groups.map(grp => {
              const filteredItems = q
                ? grp.items.filter(it => it.label.toLowerCase().includes(q))
                : grp.items;
              if (filteredItems.length === 0) return null;
              const isGroupExpanded = Boolean(q) || expandedCatalogGroup === grp.id;

              return (
                <div key={grp.id} className="border border-zinc-800 rounded-lg overflow-hidden bg-black">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCatalogGroup(prev => (prev === grp.id ? '' : grp.id))
                    }
                    className="w-full px-3 py-2 bg-zinc-900/90 hover:bg-zinc-800 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-[#fe9a00] cursor-pointer"
                  >
                    <span>
                      {grp.title} ({filteredItems.length})
                    </span>
                    {isGroupExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {isGroupExpanded && (
                    <div className="max-h-44 overflow-y-auto divide-y divide-zinc-900 custom-scrollbar">
                      {filteredItems.map(opt => (
                        <button
                          key={opt.optionKey}
                          type="button"
                          onClick={() => {
                            onSelect(opt.optionKey);
                            setOpenDropdownRowKey(null);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs font-bold flex items-center gap-2.5 hover:bg-[#fe9a00] hover:text-black transition-colors cursor-pointer ${
                            selectedValue === opt.optionKey
                              ? 'bg-[#fe9a00]/20 text-[#fe9a00]'
                              : 'text-zinc-200'
                          }`}
                        >
                          <img
                            src={opt.imageUrl}
                            alt=""
                            className="w-7 h-7 rounded object-cover border border-zinc-700 bg-zinc-900 shrink-0"
                          />
                          <span className="truncate flex-1">{opt.title}</span>
                          <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400 shrink-0">
                            {opt.tag}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg max-w-6xl animate-fade-in space-y-8">
      {/* FULL POPUP PREVIEW MODAL */}
      {previewAllPrizesModal && (
        <div
          className="fixed inset-0 z-[9500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewAllPrizesModal(false)}
        >
          <div
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar shadow-[0_0_60px_rgba(254,154,0,0.3)] relative flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewAllPrizesModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black italic uppercase text-[#fe9a00] mb-4">
              All Prizes Popup Preview (Ranks #1 – #5)
            </h3>

            {activeSlice.cookingPrizesMode ? (
              <div className="my-4 py-12 px-6 rounded-2xl bg-gradient-to-b from-amber-950/35 via-black to-black border-2 border-[#fe9a00]/70 text-center space-y-3">
                <img
                  src={GOLD_HYPE_ICON_URL}
                  alt="Cooking Prizes"
                  className="w-14 h-14 mx-auto object-contain animate-pulse"
                />
                <h4 className="text-lg sm:text-2xl font-black italic uppercase tracking-tight text-[#fe9a00]">
                  We&apos;re cooking this month&apos;s prizes. Stay tuned and keep hyping!
                </h4>
                <p className="text-xs text-zinc-300 font-bold max-w-md mx-auto">
                  No purchase necessary! Every chapter completed, free Hype dropped (up to 5/mo), comment, and daily login counts toward this month&apos;s Top 5 Super Fan standings!
                </p>
              </div>
            ) : (
            <div className="space-y-4">
              {activeSlice.tiers.filter((t: LeaderboardPrizeTierConfig) => t.place <= 4).map((tier: LeaderboardPrizeTierConfig) => {
                const isFirst = tier.place === 1;
                const items = tier.prizeItems || [];
                return (
                  <div
                    key={tier.place}
                    className={`rounded-2xl p-4 border ${
                      isFirst
                        ? 'bg-gradient-to-b from-amber-950/35 via-black to-black border-2 border-[#fe9a00]'
                        : 'bg-black border-zinc-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="px-3 py-1 rounded-full bg-[#fe9a00] text-black text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5">
                        {isFirst && <Crown className="w-3.5 h-3.5 fill-black" />}
                        {tier.place === 4 ? '#4 & #5 SUPER FANS (BOTH WIN)' : tier.rankLabel}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {renderShopDiscountBadge(tier.storeDiscountLabel)}
                        {renderGoldHypesBadge(tier.goldHypesBonus)}
                      </div>
                    </div>

                    {items.length > 0 && (
                      <div
                        className={`grid grid-cols-1 ${
                          items.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                        } gap-3 mb-3`}
                      >
                        {items.map((item, idx) => {
                          const isPureLogo = item.imageUrl === SAT_AM_SHOP_LOGO_URL;
                          const isPhysical =
                            item.itemType === 'physical' ||
                            String(item.linkedStoreProductId || '').startsWith('shopify_');
                          const cornerClass =
                            item.shopLogoCorner === 'top-left'
                              ? 'top-2 left-2'
                              : item.shopLogoCorner === 'bottom-left'
                              ? 'bottom-2 left-2'
                              : item.shopLogoCorner === 'bottom-right'
                              ? 'bottom-2 right-2'
                              : 'top-2 right-2';

                          const packAvs = resolveItemAvatarUrlsForStudio(item);
                          const showAvRow = packAvs.length > 0;

                          return (
                            <div
                              key={item.id || idx}
                              className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden flex flex-col"
                            >
                              <div
                                className={`relative w-full aspect-[7/5] overflow-hidden flex items-center justify-center ${
                                  isPhysical && !isPureLogo && !showAvRow ? 'bg-white' : 'bg-black'
                                }`}
                              >
                                {showAvRow ? (
                                  <div className="w-full h-full bg-gradient-to-b from-zinc-950 via-black to-zinc-950 flex items-center justify-center px-3 pt-4">
                                    {packAvs.length === 1 ? (
                                      <img
                                        src={packAvs[0]}
                                        alt={item.title}
                                        className="w-20 h-20 rounded-full object-cover border-2 border-[#fe9a00] shadow-lg"
                                      />
                                    ) : (
                                      <div className="grid grid-cols-5 gap-1.5 w-full items-center">
                                        {packAvs.slice(0, 5).map((u, aIdx) => (
                                          <div
                                            key={aIdx}
                                            className="aspect-square rounded-full overflow-hidden border-2 border-[#fe9a00] bg-zinc-900 shadow"
                                          >
                                            <img src={u} alt="" className="w-full h-full object-cover" />
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.title}
                                    className={`w-full h-full ${
                                      isPureLogo
                                        ? 'object-contain p-4 bg-gradient-to-br from-zinc-900 via-black to-amber-950/40'
                                        : isPhysical
                                        ? 'object-contain p-2'
                                        : 'object-cover'
                                    }`}
                                  />
                                )}
                                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8px] font-black uppercase shadow z-10">
                                  {item.tag}
                                </span>
                                {item.showShopLogo && !isPureLogo && (
                                  <div
                                    className={`absolute ${cornerClass} z-20 bg-black/85 backdrop-blur-md border border-[#fe9a00] rounded-lg px-1.5 py-1 shadow-lg pointer-events-none`}
                                  >
                                    <img
                                      src={SAT_AM_SHOP_LOGO_URL}
                                      alt="Sat AM Shop"
                                      className="h-4 w-auto object-contain"
                                    />
                                  </div>
                                )}
                              </div>
                              <div className="p-2.5 flex flex-col gap-0.5">
                                <h4 className="text-xs font-black uppercase text-white leading-snug">
                                  {item.title}
                                </h4>
                                {item.shippingNote && (
                                  <span className="text-[9px] font-bold text-amber-400">
                                    * Winner covers shipping
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {Array.isArray(tier.perks) && tier.perks.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-zinc-800/80">
                        {tier.perks.map((perk, pIdx) => (
                          <span
                            key={pIdx}
                            className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-zinc-700 text-[9px] font-black uppercase tracking-wider text-zinc-200"
                          >
                            ✓ {perk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-[#fe9a00]" />
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-widest text-[#fe9a00]">
              Unified Hero Banner &amp; Contest Studio
            </h2>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
              1.58:1 Contest Banner Maker • Simple #1–#5 Prize Blocks • Live Shopify Merch ({shopifyCount}) + In-App Store Dropdown
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchPrizeStoreCatalog}
            className="px-3 py-2 rounded-xl bg-black hover:bg-zinc-800 text-zinc-300 border border-zinc-700 text-[10px] font-black uppercase tracking-widest cursor-pointer"
          >
            ↻ Sync Shopify &amp; Vault ({storeCatalogOptions.length})
          </button>

          <button
            type="button"
            onClick={() => setPreviewAllPrizesModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-950 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all"
          >
            <Eye className="w-3.5 h-3.5 inline mr-1" /> Test Prizes Popup (#1–#5)
          </button>
        </div>
      </div>

      {/* =====================================================================
          PART 1: UNIVERSAL HERO & CONTEST BANNER MAKER (UNCHANGED LAYOUT)
      ===================================================================== */}
      <div className="bg-black border-2 border-[#fe9a00]/60 p-5 sm:p-6 rounded-2xl space-y-5 shadow-[0_0_30px_rgba(254,154,0,0.1)]">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-zinc-800 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <ImageIcon className="w-5 h-5 text-[#fe9a00]" />
            <div>
              <h3 className="font-black uppercase italic tracking-widest text-[#fe9a00] text-sm">
                1. Universal Hero Banner Maker ({slides.length} Active Slides)
              </h3>
              <p className="text-[10px] text-zinc-400 font-bold">
                Target Home Page, Leaderboard, Store, Creators, or Characters • Leaderboard Contest Banners attach to your selected Contest Month ({selectedScheduleKey === 'default' ? 'Live / Default' : selectedScheduleKey})!
              </p>
            </div>

            <div className="flex items-center gap-2 bg-zinc-900 border border-[#fe9a00]/60 rounded-xl px-3 py-1.5">
              <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                🗓️ Active Contest Month:
              </span>
              <select
                value={selectedScheduleKey}
                onChange={e => setSelectedScheduleKey(e.target.value)}
                className="bg-black border border-zinc-700 rounded-lg px-2.5 py-1 text-[10px] font-black text-white cursor-pointer"
              >
                {UPCOMING_SCHEDULE_MONTHS.map(m => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                    {config.scheduledMonths?.[m.key]?.heroBannerUrl ? ' 🖼️ (Banner Scheduled)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addSlide}
              className="text-[10px] font-black uppercase tracking-widest bg-zinc-900 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Banner Slide
            </button>

            <button
              type="button"
              onClick={handleSaveHeroSlides}
              disabled={isSavingSlides}
              className="text-[10px] font-black uppercase tracking-widest bg-[#fe9a00] hover:bg-white text-black px-4 py-2 rounded-xl shadow-[0_0_15px_rgba(254,154,0,0.35)] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isSavingSlides ? 'Saving Banners...' : 'Save All Hero Banners'}
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {slides.map((slide: any, index: number) => {
            const isStudioOpen = activeStudioSlideId === slide.id;
            const nowMs = Date.now();
            const startMs = slide.startsAt ? new Date(slide.startsAt).getTime() : null;
            const endMs = slide.endsAt ? new Date(slide.endsAt).getTime() : null;
            const isScheduledFuture = Boolean(startMs && !isNaN(startMs) && startMs > nowMs);
            const isExpiredSlide = Boolean(endMs && !isNaN(endMs) && endMs <= nowMs);

            return (
              <div
                key={slide.id}
                id={`hero-slide-card-${slide.id}`}
                className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl relative group space-y-4 scroll-mt-24"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black text-[#fe9a00] uppercase tracking-widest bg-[#fe9a00]/10 border border-[#fe9a00]/30 px-2.5 py-1 rounded">
                      Slide #{index + 1}
                    </span>

                    <select
                      value={slide.placement || 'home'}
                      onChange={e => updateSlide(slide.id, 'placement', e.target.value)}
                      className="bg-zinc-900 border border-[#fe9a00]/60 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl cursor-pointer focus:outline-none focus:border-[#fe9a00]"
                    >
                      <option value="home">🏠 Target: Home Page Carousel</option>
                      <option value="leaderboard">🏆 Target: Leaderboard Hero</option>
                      <option value="store">🛒 Target: In-App Store Hero</option>
                      <option value="creators">🎨 Target: Creators Page Hero</option>
                      <option value="characters">⚔️ Target: Characters Page Hero</option>
                    </select>

                    {isScheduledFuture && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-950 text-emerald-400 border border-emerald-500/40 px-2.5 py-1 rounded">
                        🗓️ Scheduled ({new Date(slide.startsAt).toLocaleString()})
                      </span>
                    )}
                    {isExpiredSlide && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-zinc-900 text-zinc-400 border border-zinc-700 px-2.5 py-1 rounded">
                        Ended ({new Date(slide.endsAt).toLocaleString()})
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => openStudioForSlide(slide.id)}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all cursor-pointer border ${
                        isStudioOpen
                          ? 'bg-[#fe9a00] text-black border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.35)]'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-[#fe9a00] border-[#fe9a00]/50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isStudioOpen
                        ? 'Close Banner Composer'
                        : '✨ Open Visual Banner Composer (PC & Mobile)'}
                    </button>

                    {isStudioOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          updateSlide(slide.id, 'placement', 'leaderboard');
                          setStudioBadge('#1 SUPER FAN PRIZE POOL');
                          setStudioHeadline('TOP 5 SUPER FAN DROP');
                          setStudioSubheadline(
                            '1–2x Physical Items • 2x Hype Cards + 5x Avatars • $50 Shop Code • +5 Vaulted Hypes'
                          );
                          setStudioPriceLabel('$50');
                          setStudioBonusHypes(5);
                          setStudioCtaLabel('SEE ALL PRIZES');
                          setStudioEdgePosition('bottom');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                      >
                        🏆 Load #1 Super Fan Contest Strip
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveSlide(index, 'up')}
                      disabled={index === 0}
                      className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Slide Up"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(index, 'down')}
                      disabled={index === slides.length - 1}
                      className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      title="Move Slide Down"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    {slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSlide(slide.id)}
                        className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-red-500 ml-1 cursor-pointer"
                        title="Delete Slide"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* VISUAL BANNER COMPOSER */}
                {isStudioOpen && (
                  <div className="bg-gradient-to-b from-black via-zinc-900/90 to-black border-2 border-[#fe9a00] rounded-2xl p-5 space-y-5 shadow-[0_0_40px_rgba(254,154,0,0.2)] animate-fade-in">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5" /> Choose Banner Source (Auto-Fills Art, 5x Avatars, Copy &amp; Destination)
                        </span>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setStudioSourceMode('store');
                              if (selectedStudioProduct) loadProductIntoBannerStudio(selectedStudioProduct);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border cursor-pointer ${
                              studioSourceMode === 'store'
                                ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                            }`}
                          >
                            🛒 From Store Item / Contest Bundle
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setStudioSourceMode('series');
                              if (selectedStudioSeries) loadSeriesIntoBannerStudio(selectedStudioSeries);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border cursor-pointer ${
                              studioSourceMode === 'series'
                                ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                            }`}
                          >
                            📚 From Manga Series
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setStudioSourceMode('custom');
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border cursor-pointer ${
                              studioSourceMode === 'custom'
                                ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                            }`}
                          >
                            🎨 Custom Upload / From Scratch
                          </button>
                        </div>
                      </div>

                      <div className="min-w-[260px]">
                        {studioSourceMode === 'store' && (
                          <div>
                            <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                              Select Store Item / Bundle (Loads 5x Avatars &amp; Cards):
                            </label>
                            <select
                              value={studioProductId}
                              onChange={e => {
                                const nextId = e.target.value;
                                setStudioProductId(nextId);
                                const found = storeProducts.find(p => String(p.id) === String(nextId));
                                if (found) loadProductIntoBannerStudio(found);
                              }}
                              className="w-full bg-zinc-900 border border-[#fe9a00] rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                            >
                              {storeProducts.map(prod => (
                                <option key={prod.id} value={prod.id}>
                                  {prod.title} (${prod.listed_price_dollars ?? 0})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {studioSourceMode === 'series' && (
                          <div>
                            <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                              Select Manga Series:
                            </label>
                            <select
                              value={studioSeriesSlug}
                              onChange={e => {
                                const nextSlug = e.target.value;
                                setStudioSeriesSlug(nextSlug);
                                const found = allSeries.find(s => String(s.slug) === String(nextSlug));
                                if (found) loadSeriesIntoBannerStudio(found);
                              }}
                              className="w-full bg-zinc-900 border border-[#fe9a00] rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                            >
                              {allSeries.map((s: any) => (
                                <option key={s.slug} value={s.slug}>
                                  {s.title} {s.creator_name ? `(${s.creator_name})` : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {studioSourceMode === 'custom' && (
                          <Dropzone
                            label="Upload Custom Edge-to-Edge Hero Art"
                            height="p-2.5"
                            folderPath="hero-banners"
                            onUploadComplete={(url: string) => setStudioBgUrl(url)}
                          />
                        )}
                      </div>
                    </div>

                    {studioSourceMode === 'store' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5" /> Click Any Included Hype Card ({studioCardAssets.length}) or Upload Custom Photo as Edge-to-Edge Hero BG:
                          </span>
                          <div className="w-64">
                            <Dropzone
                              label="+ Or Upload Custom BG Photo"
                              height="p-1.5"
                              folderPath="hero-banners"
                              onUploadComplete={(url: string) => setStudioBgUrl(url)}
                            />
                          </div>
                        </div>

                        {studioCardAssets.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {studioCardAssets.map(card => {
                              const active = studioBgUrl === card.image_url;
                              return (
                                <button
                                  key={card.id}
                                  type="button"
                                  onClick={() => setStudioBgUrl(card.image_url)}
                                  className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-black ${
                                    active
                                      ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50 shadow-[0_0_20px_rgba(254,154,0,0.4)]'
                                      : 'border-zinc-800 hover:border-zinc-500'
                                  }`}
                                >
                                  <div className="w-full aspect-[1.58] bg-zinc-900 overflow-hidden relative">
                                    <img
                                      src={card.image_url}
                                      alt={card.label}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    {active && (
                                      <span className="absolute top-1.5 right-1.5 bg-emerald-400 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded">
                                        ✓ Active BG
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[9px] font-black uppercase text-white truncate w-full px-2 py-1 text-left bg-zinc-950">
                                    {card.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {studioAvatarAssets.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-zinc-800/80">
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                              <Layers className="w-3 h-3 text-purple-400" /> Included Character Avatars ({studioAvatarAssets.length}) — Automatically Displayed in Edge Strip (Click Any to Use as BG):
                            </span>
                            <div className="grid grid-cols-5 gap-2">
                              {studioAvatarAssets.map(av => {
                                const active = studioBgUrl === av.image_url;
                                return (
                                  <button
                                    key={av.id}
                                    type="button"
                                    onClick={() => setStudioBgUrl(av.image_url)}
                                    className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col bg-black ${
                                      active
                                        ? 'border-[#fe9a00] ring-2 ring-[#fe9a00]/50'
                                        : 'border-zinc-800 hover:border-zinc-600'
                                    }`}
                                  >
                                    <div className="w-full aspect-square bg-zinc-900 overflow-hidden relative">
                                      <img
                                        src={av.image_url}
                                        alt={av.label}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      />
                                      {active && (
                                        <span className="absolute top-1 right-1 bg-emerald-400 text-black text-[7px] font-black uppercase px-1 rounded">
                                          ✓
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[8px] font-black uppercase text-zinc-300 truncate w-full px-1 py-1 text-center bg-zinc-950">
                                      {av.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {studioSourceMode === 'series' && selectedStudioSeries && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {[
                          { label: 'Series Cover Art', url: selectedStudioSeries.cover_url },
                          { label: 'Character / Secondary Art', url: selectedStudioSeries.character_url },
                          { label: 'Sticker Art', url: selectedStudioSeries.sticker_url }
                        ]
                          .filter(item => Boolean(item.url))
                          .map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setStudioBgUrl(item.url)}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase cursor-pointer ${
                                studioBgUrl === item.url
                                  ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                  : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                              }`}
                            >
                              <img src={item.url} alt="" className="w-6 h-6 rounded object-cover" />
                              <span>{item.label}</span>
                            </button>
                          ))}

                        <div className="flex-1 min-w-[200px]">
                          <Dropzone
                            label="Or Upload Custom Background Art for Series"
                            height="p-2"
                            folderPath="hero-banners"
                            onUploadComplete={(url: string) => setStudioBgUrl(url)}
                          />
                        </div>
                      </div>
                    )}

                    {/* CROP SLIDERS + 4-EDGE SELECTOR + LIVE PREVIEWS */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2 border-t border-zinc-800">
                      <div className="lg:col-span-5 bg-black/70 border border-zinc-800 rounded-xl p-4 space-y-4">
                        {slide.placement === 'leaderboard' ? (
                          <div className="bg-zinc-950 p-2 rounded-xl border border-[#fe9a00]/50 text-center">
                            <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center justify-center gap-1.5">
                              <Monitor className="w-3.5 h-3.5" />
                              <Smartphone className="w-3.5 h-3.5" />
                              Unified PC &amp; Mobile Crop (1.58:1 Hype Card Ratio)
                            </span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                            <button
                              type="button"
                              onClick={() => setActiveCropDevice('pc')}
                              className={`py-2 px-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                activeCropDevice === 'pc'
                                  ? 'bg-[#fe9a00] text-black shadow-md'
                                  : 'text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Monitor className="w-3.5 h-3.5" /> PC Crop (3:1)
                            </button>

                            <button
                              type="button"
                              onClick={() => setActiveCropDevice('mobile')}
                              className={`py-2 px-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                activeCropDevice === 'mobile'
                                  ? 'bg-[#fe9a00] text-black shadow-md'
                                  : 'text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Smartphone className="w-3.5 h-3.5" /> Mobile Crop (2:3)
                            </button>
                          </div>
                        )}

                        {activeCropDevice === 'pc' ? (
                          <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-3.5 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                                <Crop className="w-3.5 h-3.5" /> PC / Desktop Sliders
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setPcZoom(112);
                                  setPcPanX(50);
                                  setPcPanY(30);
                                  setPcVignette(40);
                                }}
                                className="text-[8px] font-black uppercase text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                              >
                                Reset PC Crop
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Zoom</span>
                                  <span className="text-[#fe9a00]">{pcZoom}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={100}
                                  max={250}
                                  value={pcZoom}
                                  onChange={e => setPcZoom(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Edge Shade</span>
                                  <span className="text-[#fe9a00]">{pcVignette}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={10}
                                  max={90}
                                  value={pcVignette}
                                  onChange={e => setPcVignette(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Pan X</span>
                                  <span className="text-[#fe9a00]">{pcPanX}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={pcPanX}
                                  onChange={e => setPcPanX(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>PC Pan Y</span>
                                  <span className="text-[#fe9a00]">{pcPanY}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={pcPanY}
                                  onChange={e => setPcPanY(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-3.5 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                                <Crop className="w-3.5 h-3.5" /> Mobile (2:3) Sliders
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setMobileZoom(118);
                                  setMobilePanX(50);
                                  setMobilePanY(25);
                                  setMobileVignette(45);
                                }}
                                className="text-[8px] font-black uppercase text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                              >
                                Reset Mobile Crop
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Zoom</span>
                                  <span className="text-[#fe9a00]">{mobileZoom}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={100}
                                  max={250}
                                  value={mobileZoom}
                                  onChange={e => setMobileZoom(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Edge Shade</span>
                                  <span className="text-[#fe9a00]">{mobileVignette}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={10}
                                  max={90}
                                  value={mobileVignette}
                                  onChange={e => setMobileVignette(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Pan X</span>
                                  <span className="text-[#fe9a00]">{mobilePanX}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={mobilePanX}
                                  onChange={e => setMobilePanX(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>

                              <div>
                                <div className="flex justify-between text-[9px] font-bold uppercase text-zinc-400 mb-1">
                                  <span>Mobile Pan Y</span>
                                  <span className="text-[#fe9a00]">{mobilePanY}%</span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={mobilePanY}
                                  onChange={e => setMobilePanY(Number(e.target.value))}
                                  className="w-full accent-[#fe9a00]"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="space-y-2.5 pt-2 border-t border-zinc-800">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                                1. Headline + &ldquo;See All Prizes&rdquo; Row
                              </label>
                              <div className="grid grid-cols-2 gap-1">
                                {(
                                  [
                                    { id: 'top', label: '⬆ Top Row' },
                                    { id: 'bottom', label: '⬇ Bottom Row' }
                                  ] as const
                                ).map(pos => (
                                  <button
                                    key={pos.id}
                                    type="button"
                                    onClick={() => setStudioHeaderPosition(pos.id)}
                                    className={`py-1.5 rounded-lg text-[8px] font-black uppercase border cursor-pointer ${
                                      studioHeaderPosition === pos.id
                                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                        : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
                                    }`}
                                  >
                                    {pos.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                                2. Reward Items Bar Edge
                              </label>
                              <div className="grid grid-cols-4 gap-1">
                                {(
                                  [
                                    { id: 'bottom', label: '⬇ Bot' },
                                    { id: 'top', label: '⬆ Top' },
                                    { id: 'left', label: '⬅ Left' },
                                    { id: 'right', label: '➡ Right' }
                                  ] as const
                                ).map(ed => (
                                  <button
                                    key={ed.id}
                                    type="button"
                                    onClick={() => setStudioEdgePosition(ed.id)}
                                    className={`py-1.5 rounded-lg text-[8px] font-black uppercase border cursor-pointer ${
                                      studioEdgePosition === ed.id
                                        ? 'bg-[#fe9a00] text-black border-[#fe9a00]'
                                        : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
                                    }`}
                                  >
                                    {ed.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                                Top / Edge Pill Badge
                              </label>
                              <input
                                type="text"
                                value={studioBadge}
                                onChange={e => setStudioBadge(e.target.value)}
                                placeholder="#1 SUPER FAN DROP"
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                                Headline
                              </label>
                              <input
                                type="text"
                                value={studioHeadline}
                                onChange={e => setStudioHeadline(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                                Shop Badge ($50 Off)
                              </label>
                              <input
                                type="text"
                                value={studioPriceLabel}
                                onChange={e => setStudioPriceLabel(e.target.value)}
                                placeholder="$50 OFF SHOP"
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold text-[#fe9a00]"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-black uppercase text-yellow-400 mb-1">
                                Vaulted Hypes (+5)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={studioBonusHypes}
                                onChange={e => setStudioBonusHypes(Number(e.target.value))}
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold text-yellow-300"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                                Button Label
                              </label>
                              <input
                                type="text"
                                value={studioCtaLabel}
                                onChange={e => setStudioCtaLabel(e.target.value)}
                                placeholder="SEE ALL PRIZES"
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs font-bold text-[#fe9a00]"
                              />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isGeneratingBanners}
                          onClick={() => handleGenerateAndApplyBanners(slide.id)}
                          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] cursor-pointer disabled:opacity-50"
                        >
                          {isGeneratingBanners ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Generating PC &amp; Mobile Banners...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 fill-black" /> Generate &amp; Apply PC + Mobile Banners
                            </>
                          )}
                        </button>
                      </div>

                      <div className="lg:col-span-7 space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                              <Monitor className="w-3.5 h-3.5" />
                              {slide.placement === 'leaderboard'
                                ? `Unified PC & Mobile Contest Banner Preview (1.58:1 Hype Card Ratio • Edge: ${studioEdgePosition.toUpperCase()})`
                                : `Live PC / Desktop Hero Preview (3:1 Widescreen • Edge: ${studioEdgePosition.toUpperCase()})`}
                            </span>
                            <span className="text-[9px] font-bold uppercase text-zinc-400">
                              Zoom: {pcZoom}% • X: {pcPanX}% • Y: {pcPanY}%
                            </span>
                          </div>
                          {renderLiveBannerPreview('desktop')}
                        </div>

                        {slide.placement !== 'leaderboard' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                                <Smartphone className="w-3.5 h-3.5" /> Live Mobile Hero Preview (2:3 Vertical • Edge: {studioEdgePosition.toUpperCase()})
                              </span>
                              <span className="text-[9px] font-bold uppercase text-zinc-400">
                                Zoom: {mobileZoom}% • X: {mobilePanX}% • Y: {mobilePanY}%
                              </span>
                            </div>
                            {renderLiveBannerPreview('mobile')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                      {slide.placement === 'leaderboard'
                        ? 'PC Contest Banner (Hype Card 1.58:1 Ratio)'
                        : 'Desktop Banner (Wide 3:1)'}
                    </span>
                    {slide.desktop_url && (
                      <img
                        src={slide.desktop_url}
                        loading="lazy"
                        alt="Desktop Preview"
                        className={`w-full ${
                          slide.placement === 'leaderboard' ? 'aspect-[1.58]' : 'aspect-[3/1]'
                        } object-cover rounded-lg mb-2 border border-zinc-700`}
                      />
                    )}
                    <GraphicAssetLibraryPicker
                      defaultCategory={slide.placement === 'leaderboard' ? 'contest_banner' : 'home_banner_desktop'}
                      buttonLabel="Choose Banner from Graphic Library"
                      currentUrl={slide.desktop_url}
                      onSelect={url => {
                        updateSlide(slide.id, 'desktop_url', url);
                        if (slide.placement === 'leaderboard') {
                          updateSlide(slide.id, 'mobile_url', url);
                        }
                      }}
                    />
                    <Dropzone
                      label={slide.desktop_url ? 'Replace Desktop' : '+ Upload Desktop Banner'}
                      height="p-3"
                      folderPath="hero-banners"
                      onUploadComplete={(url: any) => {
                        updateSlide(slide.id, 'desktop_url', url);
                        if (slide.placement === 'leaderboard') {
                          updateSlide(slide.id, 'mobile_url', url);
                        }
                      }}
                    />
                  </div>
                  <div>
                    <span className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                      {slide.placement === 'leaderboard'
                        ? 'Mobile Contest Banner (Same 1.58:1 Hype Card Ratio)'
                        : 'Mobile Banner (Vertical 2:3)'}
                    </span>
                    {slide.mobile_url && (
                      <img
                        src={slide.mobile_url}
                        loading="lazy"
                        alt="Mobile Preview"
                        className={`${
                          slide.placement === 'leaderboard'
                            ? 'w-full aspect-[1.58]'
                            : 'w-28 aspect-[2/3] mx-auto'
                        } object-cover rounded-lg mb-2 border border-zinc-700`}
                      />
                    )}
                    <GraphicAssetLibraryPicker
                      defaultCategory={slide.placement === 'leaderboard' ? 'contest_banner' : 'home_banner_mobile'}
                      buttonLabel="Choose Mobile Banner from Graphic Library"
                      currentUrl={slide.mobile_url}
                      onSelect={url => updateSlide(slide.id, 'mobile_url', url)}
                    />
                    <Dropzone
                      label={slide.mobile_url ? 'Replace Mobile' : '+ Upload Mobile Banner'}
                      height="p-3"
                      folderPath="hero-banners"
                      onUploadComplete={(url: any) => updateSlide(slide.id, 'mobile_url', url)}
                    />
                  </div>
                </div>

                <div className="border-t border-zinc-800 pt-3 mt-2">
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                    Click Destination Link
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={slide.linkType}
                      onChange={e => updateSlide(slide.id, 'linkType', e.target.value)}
                      className="bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs sm:w-1/3 focus:border-[#fe9a00]"
                    >
                      <option value="series">Specific Series</option>
                      <option value="external">Store Drop / Web URL</option>
                    </select>
                    {slide.linkType === 'external' ? (
                      <input
                        type="text"
                        placeholder="https://... or /?view=shop"
                        value={slide.linkTarget}
                        onChange={e => updateSlide(slide.id, 'linkTarget', e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:border-[#fe9a00]"
                      />
                    ) : (
                      <select
                        value={slide.linkTarget}
                        onChange={e => updateSlide(slide.id, 'linkTarget', e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:border-[#fe9a00]"
                      >
                        <option value="">-- Select Series --</option>
                        {allSeries.map((s: any) => (
                          <option key={s.slug} value={s.slug}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="border-t border-zinc-800 pt-3 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-emerald-400 mb-1">
                      <Calendar className="w-3 h-3 inline mr-1" /> Go Live At (Optional Auto-Start)
                    </label>
                    <input
                      type="datetime-local"
                      value={slide.startsAt || ''}
                      onChange={e => updateSlide(slide.id, 'startsAt', e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white text-xs font-bold focus:border-[#fe9a00]"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-widest text-amber-400 mb-1">
                      <Calendar className="w-3 h-3 inline mr-1" /> Auto-End At (Optional Expiry)
                    </label>
                    <input
                      type="datetime-local"
                      value={slide.endsAt || ''}
                      onChange={e => updateSlide(slide.id, 'endsAt', e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white text-xs font-bold focus:border-[#fe9a00]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          PART 2: SIMPLIFIED 5-BLOCK PRIZE BUILDER (#1 – #5) WITH LIVE SHOPIFY
      ===================================================================== */}
      <div className="bg-black border border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" /> 2. Simplified Monthly Prize Builder (Ranks #1, #2, #3 &amp; Consolidated #4–#5)
            </span>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
              Each Rank (#1–#5) has its own block • Click <strong className="text-white">&ldquo;+ Add Prize&rdquo;</strong> as many times as you want to stack Shopify physical merch, Store Bundles, Card Skins, or Avatars!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedScheduleKey}
              onChange={e => setSelectedScheduleKey(e.target.value)}
              className="bg-zinc-900 border border-[#fe9a00] rounded-xl px-3 py-2 text-xs font-black text-white cursor-pointer"
            >
              {UPCOMING_SCHEDULE_MONTHS.map(m => (
                <option key={m.key} value={m.key}>
                  {m.label}
                  {config.scheduledMonths?.[m.key] ? ' ✓ (Scheduled)' : ''}
                </option>
              ))}
              {scheduledMonthKeys
                .filter(k => !UPCOMING_SCHEDULE_MONTHS.some(m => m.key === k))
                .map(k => (
                  <option key={k} value={k}>
                    {k} Contest ✓ (Scheduled)
                  </option>
                ))}
            </select>

            <div className="flex items-center gap-1">
              <input
                type="month"
                value={customMonthInput}
                onChange={e => setCustomMonthInput(e.target.value)}
                className="bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (customMonthInput) setSelectedScheduleKey(customMonthInput);
                }}
                className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-[#fe9a00] text-zinc-200 hover:text-black text-[9px] font-black uppercase tracking-widest cursor-pointer"
              >
                Jump
              </button>
            </div>
          </div>
        </div>

        {selectedScheduleKey !== 'default' && (
          <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[10px] font-bold text-emerald-200">
              🛡️ <strong className="uppercase text-emerald-400">Safe Mode ({selectedScheduleKey}):</strong>{' '}
              {config.scheduledMonths?.[selectedScheduleKey]
                ? `Editing saved schedule for ${selectedScheduleKey}. Your Default / Live contest is untouched.`
                : `${selectedScheduleKey} is not scheduled yet. Editing any block below creates a separate ${selectedScheduleKey} schedule!`}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfig((prev: LeaderboardPrizesConfig) => ({
                    ...prev,
                    scheduledMonths: {
                      ...(prev.scheduledMonths || {}),
                      [selectedScheduleKey]: {
                        contestTheme: 'Monthly Fandom Prize Pool',
                        seasonTitle: `${selectedScheduleKey} Super Fan Drop`,
                        seasonSubtitle: prev.seasonSubtitle,
                        heroBannerUrl: '',
                        grandPrizeItems: normalizeGrandPrizeItems(
                          DEFAULT_LEADERBOARD_PRIZES_CONFIG.grandPrizeItems
                        ),
                        tiers: normalizeFivePrizeTiers(
                          DEFAULT_LEADERBOARD_PRIZES_CONFIG.tiers
                        )
                      }
                    }
                  }));
                  if (setIsDirty) setIsDirty(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-[9px] transition-colors cursor-pointer"
              >
                🧹 Reset {selectedScheduleKey} to Template
              </button>
              {config.scheduledMonths?.[selectedScheduleKey] && (
                <button
                  type="button"
                  onClick={() => handleClearScheduledMonth(selectedScheduleKey)}
                  className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-600 text-red-300 hover:text-white border border-red-800 text-[9px] font-black uppercase cursor-pointer"
                >
                  Delete Schedule
                </button>
              )}
            </div>
          </div>
        )}

        {/* COOKING THIS MONTH'S PRIZES PLACEHOLDER MODE + CLEAR SLOTS */}
        <div className="bg-zinc-950 border border-amber-500/40 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(activeSlice.explicitCookingToggle)}
              onChange={e => {
                const checked = e.target.checked;
                setConfig((prev: LeaderboardPrizesConfig) => {
                  if (selectedScheduleKey === 'default') {
                    return { ...prev, cookingPrizesMode: checked };
                  }
                  const curM = prev.scheduledMonths?.[selectedScheduleKey] || {
                    contestTheme: activeSlice.contestTheme,
                    seasonTitle: activeSlice.seasonTitle,
                    seasonSubtitle: activeSlice.seasonSubtitle,
                    tiers: activeSlice.tiers
                  };
                  return {
                    ...prev,
                    scheduledMonths: {
                      ...(prev.scheduledMonths || {}),
                      [selectedScheduleKey]: { ...curM, cookingPrizesMode: checked }
                    }
                  };
                });
                if (setIsDirty) setIsDirty(true);
              }}
              className="accent-[#fe9a00] w-4 h-4 cursor-pointer shrink-0"
            />
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#fe9a00] block">
                🔥 Show &ldquo;We&apos;re cooking this month&apos;s prizes. Stay tuned and keep hyping!&rdquo;
              </span>
              <span className="text-[9px] font-bold text-zinc-400">
                Turns on automatically if all prize rows are empty, or check this box anytime while finalizing next month&apos;s lineup!
              </span>
            </div>
          </label>

          <button
            type="button"
            onClick={() => {
              if (!window.confirm('Clear all prize item cards across Ranks #1–#5 so you can start fresh (or show the "Cooking Prizes" message)?')) return;
              const cleared = activeSlice.tiers.map((t: LeaderboardPrizeTierConfig) => ({
                ...t,
                title: '',
                storeDiscountLabel: '',
                perks: [],
                prizeItems: []
              }));
              commitUpdatedTiers(cleared);
            }}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-red-600 text-zinc-300 hover:text-white border border-zinc-700 text-[9px] font-black uppercase tracking-widest shrink-0 cursor-pointer"
          >
            🧹 Clear All Prize Slots
          </button>
        </div>

        {/* REUSABLE PRIZE POOL TEMPLATES BAR */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#fe9a00]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-white">
                Saved Contest Prize Templates ({(config.savedPrizeTemplates || []).length})
              </span>
              <span className="text-[9px] font-bold text-zinc-500 hidden md:inline">
                • Save your #1–#5 setup once and reload it in 1 click next month!
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={prizePoolTemplateName}
                onChange={e => setPrizePoolTemplateName(e.target.value)}
                placeholder="Template name (e.g. Standard Book + Bundle)..."
                className="w-full sm:w-64 bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
              />
              <button
                type="button"
                onClick={handleSavePrizePoolTemplate}
                className="px-3 py-1.5 rounded-lg bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[9px] flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" /> Save Prize Template
              </button>
            </div>
          </div>

          {(config.savedPrizeTemplates || []).length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {(config.savedPrizeTemplates || []).map(tpl => (
                <div
                  key={tpl.id}
                  className="inline-flex items-center gap-1.5 bg-black border border-zinc-700 hover:border-[#fe9a00] rounded-xl px-3 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadPrizePoolTemplate(tpl)}
                    className="text-[10px] font-black uppercase tracking-wider text-white hover:text-[#fe9a00] cursor-pointer"
                  >
                    ⭐ {tpl.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePrizePoolTemplate(tpl.id)}
                    className="text-zinc-500 hover:text-red-400 cursor-pointer ml-1"
                    title="Delete template"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {saveMessage && (
        <div className="bg-emerald-950/90 border border-emerald-500 rounded-xl p-3.5 text-emerald-200 text-xs font-black uppercase tracking-wider flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {(activeSlice.isDraftActive || activeSlice.scheduledPublishIso) && (
        <div className="bg-amber-950/40 border-2 border-[#fe9a00] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold text-amber-100">
            {activeSlice.isDraftActive ? (
              <>
                📝 <strong className="uppercase text-[#fe9a00]">Draft Mode Active:</strong> Editing private draft. Live Leaderboard fans still see your published contest until you click <strong>Publish Contest Live Now</strong> or <strong>Schedule Auto-Publish</strong>.
              </>
            ) : (
              <>
                ⏰ <strong className="uppercase text-emerald-400">Scheduled Contest Queued:</strong> Auto-publishes on{' '}
                <strong>{new Date(activeSlice.scheduledPublishIso!).toLocaleString()}</strong>.
              </>
            )}
          </div>
          {activeSlice.isDraftActive && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-red-600 text-zinc-300 hover:text-white border border-zinc-700 text-[10px] font-black uppercase tracking-widest cursor-pointer"
            >
              Discard Draft
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSavePrizes} className="space-y-5">
        {activeSlice.tiers.filter((t: LeaderboardPrizeTierConfig) => t.place <= 4).map((tier: LeaderboardPrizeTierConfig) => {
          const isRank1 = tier.place === 1;
          const isConsolidated45 = tier.place === 4;
          const rankDisplayTitle = isConsolidated45
            ? 'Ranks #4 & #5 Super Fans (Both Win Same Prizes)'
            : 'Rank #' + tier.place + ' Super Fan';
          const addBtnLabel = isConsolidated45 ? '#4 & #5' : '#' + tier.place;
          const items = Array.isArray(tier.prizeItems) ? tier.prizeItems : [];

          return (
            <div
              key={tier.place}
              className={`rounded-2xl p-5 space-y-4 border ${
                isRank1
                  ? 'bg-gradient-to-b from-amber-950/20 via-black to-black border-2 border-[#fe9a00]'
                  : 'bg-black border-zinc-800'
              }`}
            >
              {/* BLOCK HEADER */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black italic uppercase tracking-wider flex items-center gap-1.5 ${
                      isRank1
                        ? 'bg-[#fe9a00] text-black shadow-[0_0_15px_rgba(254,154,0,0.4)]'
                        : 'bg-zinc-900 text-[#fe9a00] border border-[#fe9a00]/40'
                    }`}
                  >
                    {isRank1 && <Crown className="w-3.5 h-3.5 fill-black" />}
                    {rankDisplayTitle}
                  </span>
                  <span className="text-[10px] font-bold text-zinc-400">
                    ({items.length} Prize{items.length === 1 ? '' : 's'})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {renderShopDiscountBadge(tier.storeDiscountLabel)}
                  {renderGoldHypesBadge(tier.goldHypesBonus)}

                  <button
                    type="button"
                    onClick={() => handleAddPrizeRowToTier(tier.place)}
                    className="px-3.5 py-2 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 shadow-[0_0_15px_rgba(254,154,0,0.3)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add Prize to {addBtnLabel}
                  </button>
                </div>
              </div>

              {/* UNLIMITED PRIZE ROWS */}
              {items.length === 0 ? (
                <div className="bg-zinc-950/70 border border-dashed border-zinc-800 rounded-xl p-4 text-center">
                  <p className="text-[11px] font-bold text-zinc-400">
                    No item cards on Rank #{tier.place} yet — click{' '}
                    <strong className="text-[#fe9a00]">&ldquo;+ Add Prize to #{tier.place}&rdquo;</strong>{' '}
                    to add a Shopify physical item, Store Bundle, Card Skin, or Avatar!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item, itemIdx) => {
                    const isPhysical =
                      item.itemType === 'physical' ||
                      String(item.linkedStoreProductId || '').startsWith('shopify_');
                    const rowAvatars = resolveItemAvatarUrlsForStudio(item);
                    const showRowAvatarPack = rowAvatars.length > 0;

                    return (
                      <div
                        key={item.id || itemIdx}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 flex flex-col md:flex-row gap-4 items-start md:items-center"
                      >
                        {/* THUMBNAIL + UPLOAD */}
                        <div className="w-full md:w-36 shrink-0 space-y-1.5">
                          <div
                            className={`relative w-full aspect-[7/5] rounded-lg overflow-hidden border border-zinc-700 flex items-center justify-center ${
                              isPhysical && !showRowAvatarPack ? 'bg-white' : 'bg-black'
                            }`}
                          >
                            {showRowAvatarPack ? (
                              <div className="w-full h-full bg-black flex items-center justify-center px-1.5 pt-3">
                                {rowAvatars.length === 1 ? (
                                  <img
                                    src={rowAvatars[0]}
                                    alt={item.title}
                                    className="w-12 h-12 rounded-full object-cover border-2 border-[#fe9a00]"
                                  />
                                ) : (
                                  <div className="grid grid-cols-5 gap-1 w-full items-center">
                                    {rowAvatars.slice(0, 5).map((u, aIdx) => (
                                      <div
                                        key={aIdx}
                                        className="aspect-square rounded-full overflow-hidden border border-[#fe9a00] bg-zinc-900"
                                      >
                                        <img src={u} alt="" className="w-full h-full object-cover" />
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className={`w-full h-full ${
                                  isPhysical ? 'object-contain p-1.5' : 'object-cover'
                                }`}
                              />
                            )}
                            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#fe9a00] text-black text-[7px] font-black uppercase shadow">
                              {item.tag}
                            </span>
                            {item.showShopLogo && (
                              <img
                                src={SAT_AM_SHOP_LOGO_URL}
                                alt=""
                                className="absolute top-1 right-1 h-3.5 w-auto bg-black/85 rounded px-1 py-0.5 border border-[#fe9a00]"
                              />
                            )}
                          </div>
                          <GraphicAssetLibraryPicker
                            defaultCategory="prize_image"
                            buttonLabel="Asset Library"
                            compact={true}
                            currentUrl={item.imageUrl}
                            onSelect={url =>
                              handleUpdatePrizeRowInTier(tier.place, itemIdx, { imageUrl: url })
                            }
                          />
                          <Dropzone
                            label="Custom Photo"
                            height="p-1.5"
                            folderPath="leaderboard-prizes"
                            onUploadComplete={(url: string) =>
                              handleUpdatePrizeRowInTier(tier.place, itemIdx, { imageUrl: url })
                            }
                          />
                        </div>

                        {/* DROPDOWN + EDITABLE TITLE + TOGGLES */}
                        <div className="flex-1 w-full space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00]">
                              Prize #{itemIdx + 1} — Pick from Live Shopify or In-App Vault:
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleSaveSingleItemTemplate(item)}
                                className="text-emerald-400 hover:text-[#fe9a00] text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                                title="Save this configured prize to reuse in 1 click next time"
                              >
                                <BookmarkPlus className="w-3.5 h-3.5" /> Save Template
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePrizeRowFromTier(tier.place, itemIdx)}
                                className="text-zinc-500 hover:text-red-400 text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Remove
                              </button>
                            </div>
                          </div>

                          {renderUnifiedCatalogDropdown(
                            item.linkedStoreProductId,
                            optKey => handleSelectCatalogProductForPrizeRow(tier.place, itemIdx, optKey),
                            `tier_${tier.place}_${item.id || itemIdx}`
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[8px] font-black uppercase text-zinc-400 mb-0.5">
                                Badge Tag
                              </label>
                              <input
                                type="text"
                                value={item.tag}
                                onChange={e =>
                                  handleUpdatePrizeRowInTier(tier.place, itemIdx, {
                                    tag: e.target.value.toUpperCase()
                                  })
                                }
                                placeholder="PHYSICAL MERCH"
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-[10px] font-black text-[#fe9a00]"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-[8px] font-black uppercase text-zinc-400 mb-0.5">
                                Display Title
                              </label>
                              <input
                                type="text"
                                value={item.title}
                                onChange={e =>
                                  handleUpdatePrizeRowInTier(tier.place, itemIdx, {
                                    title: e.target.value
                                  })
                                }
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 pt-0.5">
                            <label className="flex items-center gap-1.5 text-[9px] font-black uppercase text-amber-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(item.shippingNote)}
                                onChange={e =>
                                  handleUpdatePrizeRowInTier(tier.place, itemIdx, {
                                    shippingNote: e.target.checked,
                                    itemType: e.target.checked ? 'physical' : item.itemType
                                  })
                                }
                                className="accent-[#fe9a00]"
                              />
                              <span>Physical Item (Winner covers shipping)</span>
                            </label>

                            <label className="flex items-center gap-1.5 text-[9px] font-black uppercase text-zinc-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(item.showShopLogo)}
                                onChange={e =>
                                  handleUpdatePrizeRowInTier(tier.place, itemIdx, {
                                    showShopLogo: e.target.checked
                                  })
                                }
                                className="accent-[#fe9a00]"
                              />
                              <span>Sat AM Shop Corner Logo</span>
                            </label>

                            {item.showShopLogo && (
                              <select
                                value={item.shopLogoCorner || 'top-right'}
                                onChange={e =>
                                  handleUpdatePrizeRowInTier(tier.place, itemIdx, {
                                    shopLogoCorner: e.target.value as ShopLogoCorner
                                  })
                                }
                                className="bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-[8px] font-black uppercase text-[#fe9a00] cursor-pointer"
                              >
                                <option value="top-right">↗ Top-Right</option>
                                <option value="top-left">↖ Top-Left</option>
                                <option value="bottom-right">↘ Bottom-Right</option>
                                <option value="bottom-left">↙ Bottom-Left</option>
                              </select>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SHOP COUPON + VAULTED HYPES ROW */}
              <div className="bg-zinc-950/90 border border-zinc-800/90 rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[9px] font-black uppercase text-[#fe9a00]">
                      Saturday AM Shop Coupon ($ Off or % Off)
                    </label>
                    {(() => {
                      const isPctMode = String(tier.storeDiscountLabel || '').includes('%');
                      const numericVal =
                        String(tier.storeDiscountLabel || '').match(/(\d+(?:\.\d+)?)/)?.[1] || '';
                      return (
                        <div className="flex items-center gap-1 bg-black border border-zinc-700 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              const n = numericVal || '25';
                              updateTierMeta(tier.place, {
                                storeDiscountLabel: '$' + n + ' OFF SHOP CODE'
                              });
                            }}
                            className={
                              'px-2 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer ' +
                              (!isPctMode ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white')
                            }
                          >
                            $ Amount Off
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const n = numericVal || '15';
                              updateTierMeta(tier.place, {
                                storeDiscountLabel: n + '% OFF SHOP CODE'
                              });
                            }}
                            className={
                              'px-2 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer ' +
                              (isPctMode ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white')
                            }
                          >
                            % Percent Off
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      max="500"
                      placeholder="Amt"
                      value={
                        String(tier.storeDiscountLabel || '').match(/(\d+(?:\.\d+)?)/)?.[1] || ''
                      }
                      onChange={e => {
                        const rawNum = e.target.value;
                        if (!rawNum) {
                          updateTierMeta(tier.place, { storeDiscountLabel: '' });
                          return;
                        }
                        const isPct = String(tier.storeDiscountLabel || '').includes('%');
                        updateTierMeta(tier.place, {
                          storeDiscountLabel: isPct
                            ? rawNum + '% OFF SHOP CODE'
                            : '$' + rawNum + ' OFF SHOP CODE'
                        });
                      }}
                      className="w-20 bg-zinc-900 border border-[#fe9a00]/60 rounded-lg px-2.5 py-2 text-xs font-black text-white text-center"
                    />
                    <input
                      type="text"
                      value={tier.storeDiscountLabel}
                      onChange={e =>
                        updateTierMeta(tier.place, { storeDiscountLabel: e.target.value })
                      }
                      placeholder="e.g. $50 OFF SHOP CODE or 15% OFF SHOP CODE"
                      className="flex-1 bg-zinc-900 border border-[#fe9a00]/50 rounded-lg px-3 py-2 text-xs font-black text-[#fe9a00]"
                    />
                  </div>
                </div>

                <div className="md:col-span-5 space-y-1.5">
                  <label className="block text-[9px] font-black uppercase text-emerald-400">
                    {isConsolidated45 ? 'Auto-Redeem Shopify Code (1 Shared or "CODE4, CODE5")' : 'Auto-Redeem Shopify Code (Hands-Off — Auto-Drops to Winner)'}
                  </label>
                  <input
                    type="text"
                    value={tier.storeDiscountCode || ''}
                    onChange={e => updateTierMeta(tier.place, { storeDiscountCode: e.target.value.toUpperCase() })}
                    placeholder={isConsolidated45 ? 'e.g. SATAM10 or CODE4, CODE5' : 'e.g. DEC-VIP-50 (auto-drops on Finalize)'}
                    className="w-full bg-zinc-900 border border-emerald-500/50 rounded-lg px-3 py-2 text-xs font-mono font-black text-emerald-300 focus:border-[#fe9a00] outline-none"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {STORE_DISCOUNT_PRESETS.slice(0, 4).map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateTierMeta(tier.place, { storeDiscountLabel: preset })}
                        className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-[#fe9a00] text-zinc-400 hover:text-black border border-zinc-800 text-[8px] font-black uppercase transition-colors cursor-pointer"
                      >
                        {preset.replace(' SHOP CODE', '')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[9px] font-black uppercase text-yellow-400 mb-1">
                    Bonus Vaulted Hypes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={tier.goldHypesBonus ?? 0}
                    onChange={e =>
                      updateTierMeta(tier.place, {
                        goldHypesBonus: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full bg-zinc-900 border border-yellow-400/50 rounded-lg px-3 py-2 text-xs font-black text-yellow-300"
                  />
                </div>
              </div>
            </div>
          );
        })}

        <div className="bg-black border-2 border-[#fe9a00]/60 rounded-2xl p-5 space-y-4 shadow-[0_0_25px_rgba(254,154,0,0.15)]">
          <label className="flex items-center justify-between gap-3 bg-zinc-950 border border-[#fe9a00]/40 rounded-xl px-3.5 py-2.5 cursor-pointer">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-white">
              ✨ Auto-Generate &amp; Replace Leaderboard Banner from Rank #1 Prizes (Same Card + 5x Avatars + Merch Layout)
            </span>
            <input
              type="checkbox"
              checked={autoSyncBannerOnPublish}
              onChange={e => setAutoSyncBannerOnPublish(e.target.checked)}
              className="accent-[#fe9a00] w-4 h-4 shrink-0 cursor-pointer"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => persistContestWithMode('draft')}
              className="w-full py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-[#fe9a00]/50 font-black uppercase tracking-widest text-xs transition-all cursor-pointer disabled:opacity-50"
            >
              💾 Save Contest as Draft (Private)
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3.5 px-4 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs shadow-[0_0_25px_rgba(254,154,0,0.4)] transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving
                ? 'Publishing Contest...'
                : selectedScheduleKey === 'default'
                ? '🚀 Publish Contest Live Now'
                : '🚀 Publish ' + selectedScheduleKey + ' Contest Live'}
            </button>
          </div>

          <div className="pt-3 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-400">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Or Schedule Contest Go-Live Date &amp; Time:</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1 sm:justify-end">
              <input
                type="datetime-local"
                value={scheduledGoLiveAt}
                onChange={e => setScheduledGoLiveAt(e.target.value)}
                className="bg-zinc-900 border border-emerald-500/50 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
              />
              <button
                type="button"
                disabled={isSaving || !scheduledGoLiveAt}
                onClick={() => persistContestWithMode('schedule_golive')}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-xs cursor-pointer transition-all disabled:opacity-40"
              >
                ⏰ Schedule Auto-Publish
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* PART 3: WINNER AUTO-FULFILLMENT & 1:1 SOCIAL MEDIA GRAPHIC STUDIO */}
      <WinnerFulfillmentAndSocialStudio
        config={config}
        setConfig={setConfig}
        activeSlice={activeSlice}
        leaderboardHeroUrl={activeLeaderboardHeroUrl}
        onAdvanceStudioMonth={(nextMonthKey: string) => setSelectedScheduleKey(nextMonthKey)}
        onClearLeaderboardSlides={async (replacementBannerUrl?: string) => {
          const nonLb = slides.filter((s: any) => s.placement !== 'leaderboard');
          const nextSlides = replacementBannerUrl
            ? [
                ...nonLb,
                {
                  id: Date.now(),
                  placement: 'leaderboard',
                  desktop_url: replacementBannerUrl,
                  mobile_url: replacementBannerUrl,
                  linkType: 'external',
                  linkTarget: '/?view=leaderboard',
                  startsAt: '',
                  endsAt: ''
                }
              ]
            : nonLb;
          setSlides(nextSlides);
          await persistSlidesToDatabase(nextSlides);
        }}
      />
    </div>
  );
};