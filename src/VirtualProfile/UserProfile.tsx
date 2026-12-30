import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Award,
  Check,
  Star,
  Settings,
  CreditCard,
  X,
  User,
  Plus,
  Lock,
  Trophy,
  RefreshCw,
  Key,
  Heart,
  ShoppingBag,
  Share2,
  Gift
} from 'lucide-react';
import { supabase, trackTelemetry } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { APP_ICONS } from '../appIcons';
import { GlobalFlexCard } from '../Components/GlobalFlexCard';
import { ShareModal } from '../Components/ShareModal';
import { LikeButton } from '../Components/LikeButton';
import {
  FeatureTutorialModal,
  TutorialHelpButton,
  TUTORIAL_IDS,
  DEFAULT_HYPE_HAVEN_SLIDES
} from '../Components/FeatureTutorialModal';
import { WinnerPrizeClaimBanner } from './WinnerPrizeClaimBanner';
import { HypeBoxProfileBanner } from './HypeBoxProfileBanner';
import { HypeHavenBinder } from './HypeHavenBinder';
import { CardSkinRolodexSection } from './CardSkinRolodexSection';
import { isDefaultBuiltInSkin, isFreeStoreSkin } from '../MainViews/InAppStoreSection';
import { RenderFrameAnimations } from '../AmCommandCenter/FrameMaker';

const fullIconUrl =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/AM%20Hype%20icon%20full.png';
const iconMaskStyle = {
  WebkitMaskImage: `url('${fullIconUrl}')`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskImage: `url('${fullIconUrl}')`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  maskPosition: 'center'
};

const EXCLUDED_STAFF_ADMIN_EMAILS = new Set([
  'odunze.oguguo@yahoo.com',
  'saturday.editorial@gmail.com',
  'demetrene.billups@gmail.com',
  'publisher@saturday-am.com',
  'rayme3000@gmail.com',
  'saturdayam.writer@gmail.com',
  'dropkickanimation@gmail.com',
  'fsimmonds4@gmail.com'
]);

const EXCLUDED_LEADERBOARD_ROLES = new Set([
  'creator',
  'core_creator',
  'staff',
  'influencer',
  'admin',
  'moderator'
]);

const PROMO_JAN5_2027_CUTOFF_MS = Date.parse('2027-01-06T04:59:59Z'); // Jan 5, 2027 11:59 PM EST

const isNewItem = (createdAt: string | undefined) => {
  if (!createdAt) return false;
  return Date.now() - new Date(createdAt).getTime() < 7 * 24 * 60 * 60 * 1000;
};

let memProfileStats: any = null;
let memUserProfile: any = null;

interface FandomTierInfo {
  name: string;
  min?: number;
  max?: number;
  color: string;
  hex: string;
  bar?: string;
  glow?: string;
  isLocked?: boolean;
}

const getFandomTier = (
  lifetimeScore: number,
  isPremium: boolean = false
): { currentTier: FandomTierInfo; nextTier: FandomTierInfo | null; progressPercent: number } => {
  const score = lifetimeScore || 0;
  const tiers: FandomTierInfo[] = [
    {
      name: 'Ember',
      min: 0,
      max: 99,
      color: 'text-rose-900',
      hex: '#881337',
      bar: 'bg-rose-900',
      glow: 'drop-shadow-[0_0_8px_rgba(136,19,55,0.8)]'
    },
    {
      name: 'Glint',
      min: 100,
      max: 999,
      color: 'text-red-700',
      hex: '#b91c1c',
      bar: 'bg-red-700',
      glow: 'drop-shadow-[0_0_8px_rgba(185,28,28,0.8)]'
    },
    {
      name: 'Flare',
      min: 1000,
      max: 4999,
      color: 'text-red-500',
      hex: '#ef4444',
      bar: 'bg-red-500',
      glow: 'drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]'
    },
    {
      name: 'Hearth',
      min: 5000,
      max: 19999,
      color: 'text-orange-500',
      hex: '#f97316',
      bar: 'bg-orange-500',
      glow: 'drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]'
    },
    {
      name: 'Lux',
      min: 20000,
      max: 49999,
      color: 'text-amber-400',
      hex: '#fbbf24',
      bar: 'bg-amber-400',
      glow: 'drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]'
    },
    {
      name: 'Fervor',
      min: 50000,
      max: 99999,
      color: 'text-[#fe9a00]',
      hex: '#fe9a00',
      bar: 'bg-[#fe9a00]',
      glow: 'drop-shadow-[0_0_8px_rgba(254,154,0,0.8)]'
    },
    {
      name: 'Vulcan',
      min: 100000,
      max: Infinity,
      color: 'text-yellow-100',
      hex: '#fef3c7',
      bar: 'bg-yellow-100',
      glow: 'drop-shadow-[0_0_12px_rgba(254,243,199,1)]'
    }
  ];

  if (!isPremium && score >= 1000) {
    return {
      currentTier: tiers[1],
      nextTier: { name: 'Flare', color: 'text-zinc-500', hex: '#71717a', glow: '', isLocked: true },
      progressPercent: 100
    };
  }

  const currentIndex = tiers.findIndex(t => score >= (t.min ?? 0) && score <= (t.max ?? Infinity));
  const currentTier = tiers[currentIndex !== -1 ? currentIndex : 0];
  const nextTier = currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;

  let progressPercent = 100;
  if (
    nextTier &&
    !nextTier.isLocked &&
    nextTier.min !== undefined &&
    currentTier.min !== undefined
  ) {
    progressPercent = Math.min(
      100,
      Math.max(0, ((score - currentTier.min) / (nextTier.min - currentTier.min)) * 100)
    );
  }

  return { currentTier, nextTier, progressPercent };
};

export const UserProfile = ({
  onBack,
  onNavigate,
  onLoginClick,
  onUpsell,
  viewedUsername,
  viewedUserId
}: any) => {
  const { seriesList = [], vaultAvatars = [], cardSkins = [], vaultFrames = [] } = useSeriesData();

  const [showFlexCard, setShowFlexCard] = useState(false);
  const [showProfileShareModal, setShowProfileShareModal] = useState(false);
  const [forceHavenTutorial, setForceHavenTutorial] = useState(false);
  const [authViewerId, setAuthViewerId] = useState<string | null>(null);
  const [ownerReferralCode, setOwnerReferralCode] = useState<string>('');

  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('faves');
  const [selectingSlot, setSelectingSlot] = useState<number | null>(null);
  const [isSubscriber, setIsSubscriber] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isReadOnlyViewer, setIsReadOnlyViewer] = useState(false);
  const [resolvedTargetUserId, setResolvedTargetUserId] = useState<string | null>(null);
  const [havenBgUrl, setHavenBgUrl] = useState<string>('');
  const [upsellConfig, setUpsellConfig] = useState<{ title: string; message: string } | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('Loadout Saved!');
  const [errorToast, setErrorToast] = useState('');
  const [timeLeft, setTimeLeft] = useState('');

  const isStarterPromoActive = Date.now() <= PROMO_JAN5_2027_CUTOFF_MS;

  const saturdayWhiteDefaultUrl = useMemo(() => {
    const whiteSkin = cardSkins.find(
      (sk: any) =>
        isDefaultBuiltInSkin(sk) && String(sk.name || '').toLowerCase().includes('white')
    );
    const anyDefault = cardSkins.find((sk: any) => isDefaultBuiltInSkin(sk));
    return whiteSkin?.image_url || anyDefault?.image_url || '';
  }, [cardSkins]);

  const [userProfile, setUserProfile] = useState(
    memUserProfile || {
      username: 'Reader',
      avatarUrl: '',
      cardSkin: '',
      frameId: '',
      topFive: [null, null, null, null, null] as (string | null)[],
      unlockedSkins: [] as string[],
      unlockedAvatars: [] as string[],
      unlockedFrames: [] as string[]
    }
  );
  const [tempProfile, setTempProfile] = useState({ ...userProfile });
  const [profileStats, setProfileStats] = useState(
    memProfileStats || {
      total_hypes: 0,
      total_likes: 0,
      quick_reacts: 0,
      chapters_read: 0,
      rank: '---',
      score: 0,
      hypes_remaining: 0,
      vaulted_hypes: 0
    }
  );

  const [starterAvatarUrls, setStarterAvatarUrls] = useState<Set<string> | null>(null);
  const [plusPerkAvatarUrls, setPlusPerkAvatarUrls] = useState<Set<string>>(new Set());
  const [exclusiveLockedAvatarUrls, setExclusiveLockedAvatarUrls] = useState<Set<string>>(
    new Set()
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [viewedUsername, viewedUserId]);

  useEffect(() => {
    const calculateTimeUntilSaturday = () => {
      const now = new Date();
      const nextSaturday = new Date();

      nextSaturday.setUTCHours(0, 0, 0, 0);
      const daysUntilSaturday = (6 - now.getUTCDay() + 7) % 7;
      const daysToAdd = daysUntilSaturday === 0 ? 7 : daysUntilSaturday;
      nextSaturday.setUTCDate(now.getUTCDate() + daysToAdd);

      const diff = nextSaturday.getTime() - now.getTime();
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);

      return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
    };

    setTimeLeft(calculateTimeUntilSaturday());
    const timer = setInterval(() => setTimeLeft(calculateTimeUntilSaturday()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleInstantLogout = () => {
      memProfileStats = null;
      memUserProfile = null;
      setIsLoggedIn(false);
      setAuthViewerId(null);
      setOwnerReferralCode('');
      setResolvedTargetUserId(null);
      setHavenBgUrl('');
      setUserProfile({
        username: 'Reader',
        avatarUrl: '',
        cardSkin: saturdayWhiteDefaultUrl,
        frameId: '',
        topFive: [null, null, null, null, null],
        unlockedSkins: [],
        unlockedAvatars: [],
        unlockedFrames: []
      });
      setProfileStats({
        total_hypes: 0,
        total_likes: 0,
        quick_reacts: 0,
        chapters_read: 0,
        rank: '---',
        score: 0,
        hypes_remaining: 0,
        vaulted_hypes: 0
      });
    };

    window.addEventListener('instantLogout', handleInstantLogout);
    return () => window.removeEventListener('instantLogout', handleInstantLogout);
  }, [saturdayWhiteDefaultUrl]);

  const fetchUserStats = useCallback(async () => {
    // Only check ACTIVE Collector Bundles (ignores hidden drafts so drafts don't lock Free Starters!)
    const [storeProdsRes, themedBundlesRes, prizeSettingsRes, dbAvatarsMetaRes] =
      await Promise.all([
        supabase
          .from('in_app_store_products')
          .select('avatar_urls')
          .eq('is_active', true)
          .eq('product_type', 'bundle'),
        supabase
          .from('themed_annual_bundles')
          .select('avatar_urls')
          .eq('is_active', true),
        supabase
          .from('app_settings')
          .select('leaderboard_prizes_config')
          .eq('id', 1)
          .maybeSingle(),
        supabase.from('avatars').select('id, name, image_url, tier, is_free_starter, created_at')
      ]);

    const activeBundleAvatarUrls = new Set<string>();
    (storeProdsRes.data || []).forEach((row: any) => {
      if (Array.isArray(row.avatar_urls)) {
        row.avatar_urls.filter(Boolean).forEach((u: string) => activeBundleAvatarUrls.add(String(u)));
      }
    });
    (themedBundlesRes.data || []).forEach((row: any) => {
      if (Array.isArray(row.avatar_urls)) {
        row.avatar_urls.filter(Boolean).forEach((u: string) => activeBundleAvatarUrls.add(String(u)));
      }
    });

    const rawPrizeCfg = prizeSettingsRes.data?.leaderboard_prizes_config || {};
    const activeTierPrizeStr = JSON.stringify({
      tiers: rawPrizeCfg.tiers || [],
      grandPrizeItems: rawPrizeCfg.grandPrizeItems || [],
      scheduledMonths: rawPrizeCfg.scheduledMonths || {}
    });

    let computedStarterSet: Set<string> | null = null;
    const computedPlusSet = new Set<string>();
    const computedExclusiveSet = new Set<string>(Array.from(activeBundleAvatarUrls));

    if (Array.isArray(dbAvatarsMetaRes.data) && dbAvatarsMetaRes.data.length > 0) {
      const hasStarterCol = dbAvatarsMetaRes.data.some(
        (r: any) => typeof r.is_free_starter === 'boolean'
      );
      computedStarterSet = new Set<string>();

      dbAvatarsMetaRes.data.forEach((r: any) => {
        const url = String(r.image_url || '').trim();
        if (!url) return;

        const rawTier = String(r.tier || '').trim().toLowerCase();
        if (r.is_free_starter === true || rawTier === 'free') {
          if (!activeBundleAvatarUrls.has(url)) {
            computedStarterSet!.add(url);
            computedExclusiveSet.delete(url);
          }
          return;
        }
        if (rawTier === 'premium' || rawTier === 'plus') {
          computedPlusSet.add(url);
          return;
        }
        if (hasStarterCol) {
          computedExclusiveSet.add(url);
          return;
        }
        if (activeTierPrizeStr.includes(url) || isNewItem(r.created_at)) {
          computedExclusiveSet.add(url);
        } else {
          computedStarterSet!.add(url);
        }
      });
    }

    setExclusiveLockedAvatarUrls(computedExclusiveSet);
    setPlusPerkAvatarUrls(computedPlusSet);
    setStarterAvatarUrls(computedStarterSet);

    const {
      data: { user }
    } = await supabase.auth.getUser();

    setIsLoggedIn(Boolean(user));
    setAuthViewerId(user?.id || null);

    let targetProfileData: any = null;
    let viewingSomeoneElse = false;

    if (viewedUserId || viewedUsername) {
      const query = supabase.from('profiles').select('*');
      const { data: pubProf } = viewedUserId
        ? await query.eq('id', viewedUserId).maybeSingle()
        : await query.ilike('username', String(viewedUsername).trim()).maybeSingle();

      if (pubProf) {
        targetProfileData = pubProf;
        viewingSomeoneElse = !user || String(user.id) !== String(pubProf.id);
      }
    }

    if (!targetProfileData && user) {
      const { data: ownProf } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      targetProfileData = ownProf;
      viewingSomeoneElse = false;
    }

    setIsReadOnlyViewer(viewingSomeoneElse);

    if (targetProfileData) {
      const targetUid = String(targetProfileData.id);
      setResolvedTargetUserId(targetUid);
      setHavenBgUrl(targetProfileData.hype_haven_bg_url || '');
      setOwnerReferralCode(
        targetProfileData.referral_code || targetProfileData.vip_code || ''
      );

      const fallbackName =
        targetProfileData.username || user?.user_metadata?.username || 'Reader';
      const cleanEmail = String(
        (!viewingSomeoneElse ? user?.email : targetProfileData.email) || ''
      )
        .trim()
        .toLowerCase();

      const [
        allProfilesMetaRes,
        hypesCountRes,
        reactsCountRes,
        commentsCountRes,
        completedReadsCountRes,
        historyReadsCountRes,
        seriesLikesCountRes,
        chapterLikesCountRes,
        characterLikesCountRes,
        creatorLikesCountRes
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, username, role, is_admin, email, linked_creator_name, fandom_score'),
        supabase
          .from('hypes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid)
          .neq('target_type', 'comment'),
        supabase
          .from('page_reacts')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('series_comments')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('completed_reads')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('reading_history')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('series_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('chapter_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('character_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid),
        supabase
          .from('creator_likes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', targetUid)
      ]);

      const data = targetProfileData;
      const myScore = Number(data.fandom_score || 0);
      const allProfiles = allProfilesMetaRes.data || [];
      const myRole = String(data.role || 'reader').trim().toLowerCase();
      const myUname = String(data.username || '').trim().toLowerCase();
      const isCurrentUserStaffOrCreator =
        Boolean(data.is_admin) ||
        EXCLUDED_LEADERBOARD_ROLES.has(myRole) ||
        EXCLUDED_STAFF_ADMIN_EMAILS.has(cleanEmail) ||
        myUname.includes('test') ||
        cleanEmail.includes('test') ||
        [
          'sano2026',
          'freemium3000',
          'freeaccount3000',
          'rayme3000',
          'fred@saturday.a',
          'fredtest1',
          'fred_test_2',
          'billsup2000'
        ].includes(myUname) ||
        Boolean(String(data.linked_creator_name || '').trim());

      let myRank: string | number = '---';
      if (isCurrentUserStaffOrCreator) {
        myRank = 'CREW';
      } else {
        const higherUniqueNames = new Set<string>();
        allProfiles.forEach((p: any) => {
          if (String(p.id) === targetUid) return;
          const r = String(p.role || 'reader').trim().toLowerCase();
          const em = String(p.email || '').trim().toLowerCase();
          const uname = String(p.username || '').trim().toLowerCase();
          const isExcluded =
            Boolean(p.is_admin) ||
            EXCLUDED_LEADERBOARD_ROLES.has(r) ||
            EXCLUDED_STAFF_ADMIN_EMAILS.has(em) ||
            uname.includes('test') ||
            em.includes('test') ||
            !uname ||
            [
              'saturday fan',
              'unnamed reader',
              'reader',
              'sano2026',
              'freemium3000',
              'freeaccount3000',
              'rayme3000',
              'fred@saturday.a',
              'fredtest1',
              'fred_test_2',
              'billsup2000'
            ].includes(uname) ||
            Boolean(String(p.linked_creator_name || '').trim());
          if (isExcluded) return;
          if (Number(p.fandom_score || 0) > myScore) {
            higherUniqueNames.add(uname);
          }
        });
        myRank = higherUniqueNames.size + 1;
      }

      const isUserPremium = Boolean(data.is_premium);
      const userHypesLeft =
        data.super_hypes_left ?? data.hypes_remaining ?? (isUserPremium ? 3 : 1);
      const userVaultedHypes = Number(data.vaulted_hypes || 0);

      const verifiedTotalHypes = Math.max(
        Number(data.total_hypes || 0),
        Number(hypesCountRes.count || 0)
      );
      const verifiedTotalLikes =
        Number(seriesLikesCountRes.count || 0) +
        Number(chapterLikesCountRes.count || 0) +
        Number(characterLikesCountRes.count || 0) +
        Number(creatorLikesCountRes.count || 0);
      const verifiedSmartComments = Math.max(
        Number(data.quick_reacts || 0),
        Number(reactsCountRes.count || 0) + Number(commentsCountRes.count || 0)
      );
      const verifiedChaptersRead = Math.max(
        Number(data.chapters_read || 0),
        Number(completedReadsCountRes.count || 0),
        Number(historyReadsCountRes.count || 0)
      );

      const newStats = {
        total_hypes: verifiedTotalHypes,
        total_likes: verifiedTotalLikes,
        quick_reacts: verifiedSmartComments,
        chapters_read: verifiedChaptersRead,
        rank: String(myRank),
        score: myScore,
        hypes_remaining: userHypesLeft,
        vaulted_hypes: userVaultedHypes
      };
      setProfileStats(newStats);
      if (!viewingSomeoneElse) memProfileStats = newStats;

      setIsSubscriber(isUserPremium);

      let rawTopFive = (data.top_five || []).map((item: any) =>
        item === 'null' || !item ? null : item
      );
      while (rawTopFive.length < 5) {
        rawTopFive.push(null);
      }
      rawTopFive = rawTopFive.slice(0, 5);

      const dbUnlockedSkins: string[] = Array.isArray(data.unlocked_skins)
        ? data.unlocked_skins.map(String)
        : [];
      let userScopedLocalSkins: string[] = [];
      if (!viewingSomeoneElse) {
        try {
          userScopedLocalSkins = JSON.parse(
            localStorage.getItem(`am_unlocked_skins_${targetUid}`) || '[]'
          ).map(String);
        } catch {}
      }
      const mergedUnlockedSkins = Array.from(
        new Set([...dbUnlockedSkins, ...userScopedLocalSkins].filter(Boolean))
      );

      let verifiedCardSkin = data.card_skin || saturdayWhiteDefaultUrl;
      if (!viewingSomeoneElse && !data.card_skin && saturdayWhiteDefaultUrl) {
        verifiedCardSkin = saturdayWhiteDefaultUrl;
        supabase
          .from('profiles')
          .update({ card_skin: saturdayWhiteDefaultUrl })
          .eq('id', targetUid)
          .then(() => {});
      }

      // NON-DESTRUCTIVE AVATAR & FRAME PRESERVATION:
      // Never auto-wipe an equipped avatar_url or avatar_frame_id from a live user's profile!
      const dbUnlockedAvatars: string[] = Array.isArray(data.unlocked_avatars)
        ? data.unlocked_avatars.map(String).filter(Boolean)
        : [];
      const dbUnlockedFrames: string[] = Array.isArray(data.unlocked_frames)
        ? data.unlocked_frames.map(String).filter(Boolean)
        : [];
      const verifiedAvatarUrl = data.avatar_url || '';

      const loadedProfile = {
        username: data.username || fallbackName,
        topFive: rawTopFive,
        cardSkin: verifiedCardSkin,
        avatarUrl: verifiedAvatarUrl,
        frameId: data.avatar_frame_id || '',
        unlockedSkins: mergedUnlockedSkins,
        unlockedAvatars: dbUnlockedAvatars,
        unlockedFrames: dbUnlockedFrames
      };
      setUserProfile(loadedProfile);
      setTempProfile(loadedProfile);
      if (!viewingSomeoneElse) memUserProfile = loadedProfile;
    } else {
      setResolvedTargetUserId(null);
      setHavenBgUrl('');
      setOwnerReferralCode('');
      setUserProfile({
        username: 'Reader',
        avatarUrl: '',
        cardSkin: saturdayWhiteDefaultUrl,
        frameId: '',
        topFive: [null, null, null, null, null],
        unlockedSkins: [],
        unlockedAvatars: [],
        unlockedFrames: []
      });
    }
  }, [saturdayWhiteDefaultUrl, viewedUserId, viewedUsername]);

  useEffect(() => {
    fetchUserStats();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => fetchUserStats(), 0);
    });

    window.addEventListener('profileUpdated', fetchUserStats);
    return () => {
      authListener.subscription.unsubscribe();
      window.removeEventListener('profileUpdated', fetchUserStats);
    };
  }, [fetchUserStats]);

  useEffect(() => {
    if (isReadOnlyViewer) return;
    const requestedTab = sessionStorage.getItem('am_open_loadout_tab');
    if (!requestedTab || !isLoggedIn) return;

    sessionStorage.removeItem('am_open_loadout_tab');
    setTempProfile({ ...userProfile });
    setActiveTab(requestedTab);
    setSelectingSlot(null);
    setIsEditing(true);
  }, [isLoggedIn, userProfile, isReadOnlyViewer]);

  const openEditor = (targetTab = 'faves', slotIndex: number | null = null) => {
    if (isReadOnlyViewer) return;
    if (!isLoggedIn) {
      const config = {
        title: 'Create a Free Account',
        message:
          'Create a free account to customize your profile loadout, equip your favorite series, and track your stats!'
      };
      if (onUpsell) onUpsell(config);
      else setUpsellConfig(config);
      return;
    }
    setTempProfile({
      ...userProfile,
      cardSkin: userProfile.cardSkin || saturdayWhiteDefaultUrl
    });
    setActiveTab(targetTab);
    setSelectingSlot(slotIndex);
    setIsEditing(true);
  };

  const handleSelectSeriesForSlot = (seriesSlug: string) => {
    if (selectingSlot === null) return;
    const newLoadout = [...tempProfile.topFive];
    const existingIndex = newLoadout.indexOf(seriesSlug);
    if (existingIndex !== -1) {
      newLoadout[existingIndex] = null;
    }
    newLoadout[selectingSlot] = seriesSlug;
    setTempProfile((prev: any) => ({ ...prev, topFive: newLoadout }));
    setSelectingSlot(null);
  };

  const handleConfirmEquipRolodexSkin = async (newSkinUrl: string) => {
    if (isReadOnlyViewer) return;
    if (!isLoggedIn) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ card_skin: newSkinUrl })
      .eq('id', user.id);

    if (error) {
      setErrorToast('Could not equip skin — check your connection.');
      setTimeout(() => setErrorToast(''), 3000);
      return;
    }

    trackTelemetry('profile_rolodex_skin_equipped', { card_skin: newSkinUrl });

    const updatedProf = { ...userProfile, cardSkin: newSkinUrl };
    setUserProfile(updatedProf);
    setTempProfile(updatedProf);
    memUserProfile = updatedProf;

    setToastMessage('Card Skin Equipped!');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 2600);
    window.dispatchEvent(new CustomEvent('profileUpdated'));
  };

  const handleConfirmEquipHavenAvatar = async (newAvatarUrl: string) => {
    if (isReadOnlyViewer) return;
    if (!isLoggedIn) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      if (onLoginClick) onLoginClick();
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: newAvatarUrl || null })
      .eq('id', user.id);

    if (error) {
      setErrorToast('Could not equip avatar — check your connection.');
      setTimeout(() => setErrorToast(''), 3000);
      return;
    }

    trackTelemetry('profile_haven_avatar_equipped', { has_avatar: Boolean(newAvatarUrl) });

    const updatedProf = { ...userProfile, avatarUrl: newAvatarUrl };
    setUserProfile(updatedProf);
    setTempProfile(updatedProf);
    memUserProfile = updatedProf;

    setToastMessage('Avatar Equipped!');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 2600);
    window.dispatchEvent(
      new CustomEvent('profileUpdated', {
        detail: {
          avatar_url: newAvatarUrl,
          avatar_frame_id: userProfile.frameId === '' ? null : userProfile.frameId
        }
      })
    );
  };

  const saveProfile = async () => {
    if (isReadOnlyViewer) return;
    const finalSkinToSave = tempProfile.cardSkin || saturdayWhiteDefaultUrl;
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (user) {
      const realName = user.user_metadata?.username || tempProfile.username;
      const { error } = await supabase
        .from('profiles')
        .update({
          username: realName,
          top_five: tempProfile.topFive,
          card_skin: finalSkinToSave,
          avatar_url: tempProfile.avatarUrl,
          avatar_frame_id: tempProfile.frameId === '' ? null : tempProfile.frameId
        })
        .eq('id', user.id);
      if (error) {
        setErrorToast('Failed to save! Please check your connection.');
        setTimeout(() => setErrorToast(''), 3000);
        return;
      }
    }

    trackTelemetry('profile_loadout_saved', {
      has_avatar: Boolean(tempProfile.avatarUrl),
      has_frame: Boolean(tempProfile.frameId),
      has_skin: Boolean(finalSkinToSave),
      top_five_count: (tempProfile.topFive || []).filter(Boolean).length
    });

    const updatedProf = { ...tempProfile, cardSkin: finalSkinToSave };
    setUserProfile(updatedProf);
    memUserProfile = updatedProf;

    setIsEditing(false);
    setToastMessage('Loadout Saved!');
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3000);
    window.dispatchEvent(
      new CustomEvent('profileUpdated', {
        detail: {
          avatar_url: tempProfile.avatarUrl,
          avatar_frame_id: tempProfile.frameId === '' ? null : tempProfile.frameId
        }
      })
    );
  };

  const handleLogout = async () => {
    window.dispatchEvent(new Event('instantLogout'));
    await supabase.auth.signOut();
  };

  const fallbackSeriesList = [
    {
      slug: 'apple-black',
      title: 'Apple Black',
      creator_name: 'Whyt Manga',
      cover_url: 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/apple-black-cover.jpg'
    },
    {
      slug: 'clock-striker',
      title: 'Clock Striker',
      creator_name: 'Frederick Ward',
      cover_url:
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/clock-striker-cover.jpg'
    }
  ];
  const displaySeriesList =
    seriesList && seriesList.length > 0 ? seriesList : fallbackSeriesList;

  const visibleLoadoutSkins = useMemo(() => {
    return cardSkins.filter((skin: any) => {
      const isBuiltInDefault = isDefaultBuiltInSkin(skin);
      const isFreeStore = isFreeStoreSkin(skin);
      const isUnlockedByUser =
        (userProfile.unlockedSkins || []).includes(String(skin.id)) ||
        (userProfile.unlockedSkins || []).includes(String(skin.image_url)) ||
        (userProfile.cardSkin && skin.image_url === userProfile.cardSkin);
      return isBuiltInDefault || isFreeStore || isUnlockedByUser;
    });
  }, [cardSkins, userProfile.unlockedSkins, userProfile.cardSkin]);

  const rolodexOwnedSkins = useMemo(() => {
    return cardSkins.filter((skin: any) => {
      const isBuiltInDefault = isDefaultBuiltInSkin(skin);
      const isUnlockedByUser =
        (userProfile.unlockedSkins || []).includes(String(skin.id)) ||
        (userProfile.unlockedSkins || []).includes(String(skin.image_url)) ||
        (userProfile.cardSkin && skin.image_url === userProfile.cardSkin);
      return isBuiltInDefault || isUnlockedByUser;
    });
  }, [cardSkins, userProfile.unlockedSkins, userProfile.cardSkin]);

  // Includes: Currently Equipped Avatar + Bundle/Hype-Box/Contest Owned Avatars + PLUS Perks (if Subscriber) + Free Starters!
  const visibleLoadoutAvatars = useMemo(() => {
    const ownedList: string[] = userProfile.unlockedAvatars || [];
    const currentEquipped = String(userProfile.avatarUrl || '').trim();

    return vaultAvatars.filter((avatar: any) => {
      const url = String(avatar.image_url || '').trim();
      if (!url) return false;

      // Always keep the user's currently equipped avatar & permanently unlocked avatars accessible!
      if (currentEquipped && url === currentEquipped) return true;
      if (ownedList.includes(url) || ownedList.includes(String(avatar.id))) return true;

      const rawTier = String(avatar.tier || '').trim().toLowerCase();
      if (rawTier === 'premium' || rawTier === 'plus' || plusPerkAvatarUrls.has(url)) {
        return isSubscriber;
      }

      if (exclusiveLockedAvatarUrls.has(url)) return false;
      if (avatar.is_free_starter === true || rawTier === 'free') return true;
      if (avatar.is_free_starter === false) return false;
      if (starterAvatarUrls) return starterAvatarUrls.has(url);
      return !isNewItem(avatar.created_at);
    });
  }, [
    vaultAvatars,
    userProfile.unlockedAvatars,
    userProfile.avatarUrl,
    isSubscriber,
    plusPerkAvatarUrls,
    exclusiveLockedAvatarUrls,
    starterAvatarUrls
  ]);

  const unlockedExclusiveFrames = useMemo(() => {
    const ownedFrames: string[] = userProfile.unlockedFrames || [];
    return vaultFrames.filter(
      (f: any) =>
        f.tier === 'Exclusive' &&
        (ownedFrames.includes(String(f.id)) ||
          (f.image_url && ownedFrames.includes(String(f.image_url))) ||
          String(userProfile.frameId) === String(f.id))
    );
  }, [vaultFrames, userProfile.unlockedFrames, userProfile.frameId]);

  const renderAvatarWithFrame = (
    avatarUrl: string,
    frameId: string,
    sizeClass = 'w-28 h-28 sm:w-36 sm:h-36',
    iconSize = 'w-11 h-11'
  ) => {
    const frame = vaultFrames.find((f: any) => f.id === frameId);
    const hasCustomArt = Boolean(frame?.image_url);
    const borderColor = frame ? frame.border_color : 'transparent';
    const glowColor =
      frame?.glow_color && frame.glow_color !== 'transparent' ? frame.glow_color : 'transparent';
    const animStyle = frame ? frame.animation_style : 'none';

    return (
      <div className={`relative flex items-center justify-center flex-shrink-0 ${sizeClass}`}>
        <div
          className="rounded-full overflow-hidden bg-zinc-900 flex items-center justify-center z-10 w-full h-full transition-all shadow-xl"
          style={{
            border:
              frame && !hasCustomArt ? `2px solid ${borderColor}` : '2px solid transparent',
            boxShadow: glowColor !== 'transparent' ? `0 0 15px ${glowColor}` : 'none'
          }}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <User className={`${iconSize} text-zinc-500`} />
          )}
        </div>
        {frame && (
          <RenderFrameAnimations
            anim={animStyle}
            color={borderColor}
            imageUrl={frame.image_url}
            frameScale={frame.frame_scale}
          />
        )}
      </div>
    );
  };

  const renderMiniCard = (
    seriesSlug: string,
    isEditingMode: boolean,
    onClick: () => void,
    fluidGridSlot = false
  ) => {
    const series = displaySeriesList.find((s: any) => s.slug === seriesSlug);
    if (!series) return null;
    return (
      <div
        onClick={onClick}
        className={`${
          fluidGridSlot ? 'w-full' : 'w-24 sm:w-28 flex-shrink-0 mb-3'
        } aspect-[2/3] relative rounded-lg overflow-hidden cursor-pointer group/card transition-all duration-300 ${
          isEditingMode
            ? 'border-[1px] border-[#fe9a00] shadow-[4px_4px_0px_0px_#fe9a00] -translate-y-0.5 -translate-x-0.5'
            : 'border-[1px] border-white/85 shadow-[3px_3px_0px_0px_#fe9a00] hover:shadow-[5px_5px_0px_0px_#fe9a00] hover:-translate-y-0.5 hover:-translate-x-0.5'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-black z-0" />
        <img
          src={series.character_url || series.cover_url}
          loading="lazy"
          alt="Character"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[140%] max-w-none h-[120%] object-contain object-bottom transform transition-transform duration-500 ease-out group-hover/card:scale-[1.15] z-10 translate-y-3"
        />
        <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-black via-black/90 to-transparent z-20" />
        <div className="absolute bottom-2 left-0 right-0 flex justify-center z-30 px-1.5 h-6 sm:h-7">
          {series.logo_url ? (
            <img
              src={series.logo_url}
              loading="lazy"
              alt={series.title}
              className="w-full max-h-full object-contain transform transition-transform duration-300 group-hover/card:-translate-y-0.5"
            />
          ) : (
            <span className="text-[6.5px] sm:text-[7.5px] font-black uppercase text-white text-center drop-shadow-md leading-tight line-clamp-2">
              {series.title}
            </span>
          )}
        </div>
        {isEditingMode && (
          <div className="absolute inset-0 bg-black/60 z-40 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity backdrop-blur-[2px]">
            <span className="text-[#fe9a00] font-black text-[8px] uppercase tracking-widest shadow-xl">
              Change
            </span>
          </div>
        )}
        {isNewItem(series.created_at) && (
          <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
            NEW!
          </div>
        )}
      </div>
    );
  };

  const renderEmptySlot = (onClick: () => void, fluidGridSlot = false) => (
    <div
      onClick={isReadOnlyViewer ? undefined : onClick}
      className={`${
        fluidGridSlot ? 'w-full' : 'w-24 sm:w-28 flex-shrink-0 mb-3'
      } aspect-[2/3] border-[1px] border-dashed border-zinc-700 rounded-lg flex flex-col items-center justify-center ${
        isReadOnlyViewer
          ? 'opacity-45 cursor-default bg-black/40'
          : 'cursor-pointer hover:border-white hover:shadow-[3px_3px_0px_0px_#fe9a00] hover:-translate-y-0.5 hover:-translate-x-0.5 bg-black/50 hover:bg-zinc-900/50'
      } transition-all duration-300 group p-1 text-center`}
    >
      {!isReadOnlyViewer && (
        <div className="p-2 bg-zinc-900 border border-zinc-700 rounded-full group-hover:bg-[#fe9a00] group-hover:border-black transition-colors mb-1.5">
          <Plus className="w-3.5 h-3.5 text-zinc-500 group-hover:text-black transition-colors" />
        </div>
      )}
      <span className="text-[7.5px] font-black uppercase tracking-wider text-zinc-600 group-hover:text-white transition-colors leading-tight">
        {isReadOnlyViewer ? 'Empty' : 'Add'}
      </span>
    </div>
  );

  const { currentTier, nextTier, progressPercent } = getFandomTier(
    profileStats.score,
    isSubscriber
  );

  return (
    <div className="min-h-screen bg-transparent text-white relative pb-32 sm:pb-40">
      {!isReadOnlyViewer && (
        <FeatureTutorialModal
          tutorialId={TUTORIAL_IDS.HYPE_HAVEN_PROFILE}
          slides={DEFAULT_HYPE_HAVEN_SLIDES}
          forceOpen={forceHavenTutorial}
          onClose={() => setForceHavenTutorial(false)}
        />
      )}

      <GlobalFlexCard
        isOpen={showFlexCard}
        onClose={() => setShowFlexCard(false)}
        onNavigate={onNavigate}
      />

      <ShareModal
        isOpen={showProfileShareModal}
        onClose={() => setShowProfileShareModal(false)}
        currentUser={authViewerId ? { id: authViewerId } : null}
        profileTarget={{
          userId: resolvedTargetUserId,
          username: userProfile.username,
          avatarUrl: userProfile.avatarUrl,
          cardSkinUrl: userProfile.cardSkin || saturdayWhiteDefaultUrl,
          referralCode: !isReadOnlyViewer ? ownerReferralCode : null
        }}
      />

      <div className="fixed inset-0 z-[-1] bg-black">
        <img
          src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20narrow.png"
          alt="Manga Collage"
          className="w-full h-full object-cover md:hidden"
        />
        <img
          src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20wide.png"
          alt="Manga Collage"
          className="hidden md:block w-full h-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 h-48 sm:h-64 bg-gradient-to-b from-black via-black/50 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-48 sm:h-64 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none" />
      </div>

      {showSuccessToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[5000] bg-[#fe9a00] text-black px-6 py-3 rounded-full font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(254,154,0,0.4)] animate-fade-in">
          <Check className="w-5 h-5" /> {toastMessage}
        </div>
      )}
      {errorToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[5000] bg-red-600 text-white px-6 py-3 rounded-full font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(239,68,68,0.4)] animate-fade-in">
          <X className="w-5 h-5" /> {errorToast}
        </div>
      )}

      {/* STICKY TOP BAR */}
      <div className="sticky top-0 z-50 bg-black/90 backdrop-blur-xl pl-6 pr-20 sm:pr-24 pt-5 pb-3.5 border-b border-zinc-800 flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-0">
        <div>
          <button
            onClick={onBack}
            className="mb-2 flex items-center gap-2 text-zinc-400 hover:text-white transition-colors w-max cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">Back</span>
          </button>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter text-white">
              {isReadOnlyViewer ? `${userProfile.username}'s Hype Haven` : 'Profile'}
            </h1>
            {!isReadOnlyViewer && (
              <TutorialHelpButton onClick={() => setForceHavenTutorial(true)} />
            )}
          </div>
        </div>

        {isReadOnlyViewer ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {resolvedTargetUserId && (
              <LikeButton
                targetType="profile"
                targetId={resolvedTargetUserId}
                userId={authViewerId}
                variant="pill"
                label="Like Profile"
                onRequireAuth={onLoginClick}
              />
            )}
            {resolvedTargetUserId && (
              <button
                type="button"
                onClick={() => setShowProfileShareModal(true)}
                className="flex items-center gap-1.5 bg-zinc-900/90 border border-[#fe9a00]/60 text-[#fe9a00] hover:bg-[#fe9a00] hover:text-black px-3.5 py-1.5 rounded-full font-black uppercase tracking-widest text-[9px] transition-all cursor-pointer"
              >
                <Share2 className="w-3 h-3" /> Share Haven
              </button>
            )}
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => onNavigate({ action: 'profile' })}
                className="flex items-center gap-1.5 bg-black/80 border border-zinc-700 text-zinc-300 hover:border-white hover:text-white px-3.5 py-1.5 rounded-full font-black uppercase tracking-widest text-[9px] transition-all cursor-pointer"
              >
                <User className="w-3 h-3 text-[#fe9a00]" /> My Profile
              </button>
            )}
          </div>
        ) : (
          isLoggedIn && (
            <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 sm:gap-1.5 pt-0 sm:pt-1">
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center gap-2 bg-zinc-950 border border-[#fe9a00]/50 px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(254,154,0,0.2)] cursor-default"
                  title={`Active Weekly Hypes (Rollover Cap: ${isSubscriber ? 10 : 5})`}
                >
                  <div
                    className="w-4 h-4 bg-[#fe9a00] animate-pulse drop-shadow-[0_0_5px_rgba(254,154,0,0.8)]"
                    style={iconMaskStyle}
                  />
                  <span className="text-white font-black text-sm leading-none pt-0.5">
                    {profileStats.hypes_remaining}
                  </span>
                  <span className="text-zinc-400 font-bold text-[9px] uppercase tracking-widest leading-none pt-0.5">
                    Active
                  </span>
                </div>

                {Number(profileStats.vaulted_hypes || 0) > 0 && (
                  <div
                    className="flex items-center gap-2 bg-gradient-to-r from-amber-950/90 via-yellow-900/50 to-amber-950/90 border border-yellow-300/80 px-3 py-1.5 rounded-full shadow-[0_0_18px_rgba(253,224,71,0.35)] cursor-default"
                    title="Vaulted Hypes (Uncapped & Never Expire!)"
                  >
                    <div
                      className="w-4 h-4 bg-gradient-to-t from-amber-400 via-yellow-200 to-white drop-shadow-[0_0_6px_rgba(253,224,71,0.9)]"
                      style={iconMaskStyle}
                    />
                    <span className="text-yellow-200 font-black text-sm leading-none pt-0.5">
                      +{profileStats.vaulted_hypes}
                    </span>
                    <span className="text-yellow-300/90 font-black text-[8px] uppercase tracking-widest leading-none pt-0.5">
                      Vaulted
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[9px] font-bold text-zinc-400 uppercase tracking-widest bg-black/60 px-2.5 py-1 rounded-full backdrop-blur-sm border border-zinc-800">
                <RefreshCw className="w-3 h-3 text-[#fe9a00]" />
                <span>Refills in {timeLeft}</span>
              </div>
            </div>
          )
        )}
      </div>

      <div className="max-w-6xl mx-auto relative pt-4 sm:pt-6">
        {!isReadOnlyViewer && (
          <>
            {isLoggedIn && <WinnerPrizeClaimBanner />}
            {isLoggedIn && (
              <HypeBoxProfileBanner
                userId={resolvedTargetUserId || authViewerId}
                onViewBinder={() => {
                  document
                    .getElementById('hype-haven-binder-root')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="mx-6 mb-5"
              />
            )}

            {/* 1. COMPACT USER HEADER */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 mb-6 px-6">
              <div
                className="relative group cursor-pointer"
                onClick={() => openEditor('frame')}
              >
                {renderAvatarWithFrame(userProfile.avatarUrl, userProfile.frameId)}
              </div>

              <div className="text-center sm:text-left pb-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2.5">
                  <button
                    onClick={() => openEditor('faves')}
                    className="flex items-center gap-2 bg-[#fe9a00] text-black px-5 py-1.5 rounded-full font-black uppercase tracking-widest text-[9.5px] hover:bg-white hover:scale-105 transition-all shadow-[0_0_15px_rgba(254,154,0,0.3)] cursor-pointer"
                  >
                    <Settings className="w-3 h-3" /> Edit Profile
                  </button>

                  {isLoggedIn && resolvedTargetUserId && (
                    <button
                      type="button"
                      onClick={() => setShowProfileShareModal(true)}
                      className="flex items-center gap-1.5 bg-zinc-900/90 border border-[#fe9a00]/60 text-[#fe9a00] hover:bg-[#fe9a00] hover:text-black px-4 py-1.5 rounded-full font-black uppercase tracking-widest text-[9.5px] transition-all shadow-lg cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Share Profile</span>
                    </button>
                  )}

                  {resolvedTargetUserId && (
                    <LikeButton
                      targetType="profile"
                      targetId={resolvedTargetUserId}
                      userId={authViewerId}
                      variant="pill"
                      label="Profile Likes"
                      onRequireAuth={onLoginClick}
                    />
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter drop-shadow-lg leading-none">
                  {userProfile.username}
                </h1>
                <p
                  className={`text-[11px] font-black uppercase tracking-widest mt-1.5 italic drop-shadow-md ${
                    isSubscriber ? 'text-purple-400' : 'text-zinc-400'
                  }`}
                >
                  {isSubscriber ? 'Premium Saturday AM+ Member' : 'Standard Member'}
                </p>
              </div>

              <div className="sm:ml-auto flex items-center justify-center gap-2.5 mt-2 sm:mt-0">
                {isLoggedIn ? (
                  <button
                    onClick={handleLogout}
                    className="bg-zinc-900 border border-zinc-700 text-white px-4 sm:px-5 py-2 rounded-full font-black uppercase tracking-widest text-[10px] hover:bg-red-600 hover:border-red-600 transition-all shadow-md cursor-pointer"
                  >
                    Logout
                  </button>
                ) : (
                  <button
                    onClick={onLoginClick}
                    className="bg-[#fe9a00] text-black px-6 py-2 rounded-full font-black uppercase tracking-widest text-[10px] hover:bg-white transition-all shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
                  >
                    Log In
                  </button>
                )}
                <button
                  onClick={() => onNavigate({ action: 'settings' })}
                  className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-700 p-2.5 rounded-full hover:border-white transition-colors group cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-zinc-400 group-hover:text-white" />
                </button>
              </div>
            </div>

            {/* 2. LEADERBOARD RANK & LIFETIME FANDOM TIER BANNER */}
            <div className="px-6 mb-5">
              <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 bg-gradient-to-r from-zinc-900/90 via-black/80 to-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 right-0 w-28 h-28 bg-[#fe9a00]/10 rounded-bl-full blur-2xl pointer-events-none" />

                <div className="flex items-center gap-3.5">
                  <div className="bg-[#fe9a00]/20 p-3.5 rounded-full border border-[#fe9a00]/50 shadow-[0_0_15px_rgba(254,154,0,0.3)]">
                    <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-[#fe9a00]" />
                  </div>
                  <div className="flex flex-col text-center sm:text-left">
                    <h3 className="text-zinc-400 font-bold uppercase tracking-widest text-[9px] mb-0.5">
                      Monthly Leaderboard Rank
                    </h3>
                    <div className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-[#fe9a00] drop-shadow-md leading-none">
                      <span>
                        {profileStats.rank === 'CREW' ? 'CREW' : `#${profileStats.rank}`}
                      </span>
                    </div>
                    <button
                      onClick={() => onNavigate({ action: 'leaderboard' })}
                      className="mt-1.5 w-max bg-zinc-800 hover:bg-[#fe9a00] hover:text-black text-white border border-zinc-700 hover:border-[#fe9a00] px-3.5 py-1 rounded-full text-[8.5px] font-black uppercase tracking-widest transition-all shadow mx-auto sm:mx-0 cursor-pointer"
                    >
                      View Leaderboard
                    </button>
                  </div>
                </div>

                <div className="w-full sm:w-1/2 flex flex-col border-t sm:border-t-0 sm:border-l border-zinc-800 pt-3.5 sm:pt-0 sm:pl-6 relative z-10">
                  <span className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest block mb-0.5">
                    Lifetime Fandom Tier
                  </span>
                  <h3 className="text-base sm:text-lg font-black uppercase tracking-widest italic text-[#fe9a00] drop-shadow-md leading-tight">
                    AM Super Fan <span className={currentTier.color}>| {currentTier.name}</span>
                  </h3>

                  <div className="relative h-2.5 w-full bg-zinc-900 rounded-full border border-zinc-800 overflow-hidden shadow-inner mt-2">
                    <div
                      className={`absolute top-0 left-0 h-full transition-all duration-1000 ease-out ${currentTier.bar} shadow-[0_0_10px_rgba(255,255,255,0.3)]`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  {nextTier ? (
                    <div className="flex justify-between items-center mt-1.5">
                      {nextTier.isLocked ? (
                        <span
                          className="text-[8.5px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors"
                          onClick={() => {
                            const cfg = {
                              title: 'Rank Capped',
                              message:
                                'Free users are capped at the Glint rank. Subscribe to Saturday AM+ to unlock Flare and beyond!'
                            };
                            if (onUpsell) onUpsell(cfg);
                            else setUpsellConfig(cfg);
                          }}
                        >
                          <Lock className="w-3 h-3 text-[#fe9a00]" /> Max Free Rank
                          <span className="text-[#fe9a00] border-l border-zinc-700 pl-1.5 ml-0.5">
                            Subscribe to Level Up
                          </span>
                        </span>
                      ) : (
                        <span className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest">
                          {Math.round(progressPercent)}% to{' '}
                          <span className={`${nextTier.color} ${nextTier.glow || ''} font-black`}>
                            {nextTier.name}
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-center mt-1.5">
                      <span className="text-[8.5px] font-black text-[#fe9a00] uppercase tracking-widest">
                        Max Rank Achieved
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. CONSOLIDATED 2-COLUMN DASHBOARD */}
            <div className="px-6 mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between">
                  <div className="grid grid-cols-5 gap-2 h-full">
                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <div
                          className="w-5 h-5 sm:w-6 sm:h-6 bg-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]"
                          style={iconMaskStyle}
                        />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {profileStats.total_hypes.toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Hypes
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]" />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {(profileStats.total_likes || 0).toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Likes
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <img
                          src={APP_ICONS.QUICK_REACT}
                          alt="Reacts"
                          className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]"
                        />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {profileStats.quick_reacts.toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Comments
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-lg">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#fe9a00]/10 border border-[#fe9a00]/25 flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]" />
                      </div>
                      <div>
                        <span className="block text-base sm:text-xl font-black leading-tight">
                          {profileStats.chapters_read.toLocaleString()}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          Chapters
                        </span>
                      </div>
                    </div>

                    <div
                      className={`flex flex-col items-center justify-center text-center gap-2.5 p-3 bg-zinc-900/85 backdrop-blur-md rounded-2xl border relative overflow-hidden shadow-lg ${
                        isSubscriber ? 'border-[#fe9a00]/40' : 'border-zinc-800 opacity-60'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 relative z-10 ${
                          isSubscriber
                            ? 'bg-[#fe9a00]/15 border border-[#fe9a00]/35'
                            : 'bg-zinc-800/80 border border-zinc-700'
                        }`}
                      >
                        <Award
                          className={`w-5 h-5 sm:w-6 sm:h-6 ${
                            isSubscriber
                              ? 'text-[#fe9a00] drop-shadow-[0_0_6px_rgba(254,154,0,0.45)]'
                              : 'text-zinc-500'
                          }`}
                        />
                      </div>
                      <div className="relative z-10">
                        <span className="block text-sm sm:text-base font-black text-white leading-tight">
                          {isSubscriber ? 'Active' : 'Free'}
                        </span>
                        <span className="block text-[7.5px] sm:text-[8px] text-zinc-400 uppercase tracking-wider font-bold leading-tight mt-0.5">
                          PLUS
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-zinc-900/65 backdrop-blur-md border border-zinc-800/90 rounded-2xl p-3.5 flex flex-col justify-between shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 text-white">
                      <Star className="w-3.5 h-3.5 text-[#fe9a00]" /> Top 5 Fave Series
                    </h3>
                    <button
                      type="button"
                      onClick={() => openEditor('faves')}
                      className="text-[8.5px] font-black uppercase tracking-widest text-zinc-400 hover:text-[#fe9a00] cursor-pointer"
                    >
                      Edit Slots
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {[0, 1, 2, 3, 4].map(index => {
                      const slug = userProfile.topFive[index];
                      const matchedSeries = slug
                        ? displaySeriesList.find((s: any) => s.slug === slug)
                        : null;

                      return (
                        <React.Fragment key={index}>
                          {matchedSeries
                            ? renderMiniCard(
                                slug!,
                                false,
                                () => openEditor('faves', index),
                                true
                              )
                            : renderEmptySlot(() => openEditor('faves', index), true)}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. EQUIPPED CARD SKIN SHOWCASE + 3D DRUM ROLODEX */}
            <CardSkinRolodexSection
              skins={rolodexOwnedSkins}
              equippedSkinUrl={userProfile.cardSkin || saturdayWhiteDefaultUrl}
              isReadOnlyViewer={false}
              ownerUsername={userProfile.username}
              onConfirmEquip={handleConfirmEquipRolodexSkin}
              onOpenFlexCard={() => {
                if (!isLoggedIn) {
                  if (onLoginClick) onLoginClick();
                  return;
                }
                setShowFlexCard(true);
              }}
            />

            {/* 5. PRIMARY HYPE CARD & STORE CTAs */}
            <div className="flex flex-col items-center justify-center w-full mt-4 mb-6 px-6 gap-3">
              <div className="relative group w-full sm:w-auto flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => {
                    if (!isLoggedIn) {
                      if (onLoginClick) onLoginClick();
                      return;
                    }
                    setShowFlexCard(true);
                  }}
                  className="flex items-center justify-center gap-3.5 bg-white text-black px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#fe9a00] hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.35)] w-full sm:w-max cursor-pointer"
                >
                  <CreditCard className="w-5 h-5" />
                  <span>Flex Your Hype Card</span>
                </button>

                <button
                  onClick={() => onNavigate({ action: 'shop' })}
                  className="flex items-center justify-center gap-3 bg-zinc-900 border border-[#fe9a00]/60 text-[#fe9a00] px-7 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#fe9a00] hover:text-black transition-all shadow-[0_0_20px_rgba(254,154,0,0.2)] w-full sm:w-max cursor-pointer"
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>Booster Packs &amp; Bundles</span>
                </button>
              </div>

              {isLoggedIn && (
                <button
                  onClick={() => onNavigate({ action: 'sub' })}
                  className="flex items-center gap-3 bg-zinc-900 border border-zinc-700 text-zinc-300 px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:border-[#fe9a00] hover:text-[#fe9a00] transition-all shadow w-max mx-auto cursor-pointer"
                >
                  <Key className="w-4 h-4" /> Redeem Upgrade / Bundle Code
                </button>
              )}
            </div>
          </>
        )}

        {/* 6. HYPE HAVEN ADVENTURER PLATE */}
        <HypeHavenBinder
          isLoggedIn={isLoggedIn}
          isSubscriber={isSubscriber}
          isReadOnlyViewer={isReadOnlyViewer}
          targetUserId={resolvedTargetUserId}
          viewerUserId={authViewerId}
          ownerUsername={userProfile.username}
          ownerAvatarNode={renderAvatarWithFrame(
            userProfile.avatarUrl,
            userProfile.frameId,
            'w-12 h-12 sm:w-14 sm:h-14',
            'w-6 h-6'
          )}
          ownerAvatarUrl={userProfile.avatarUrl}
          ownerStats={profileStats}
          rolodexSkins={rolodexOwnedSkins}
          unlockedSkins={userProfile.unlockedSkins}
          equippedSkinUrl={userProfile.cardSkin || saturdayWhiteDefaultUrl}
          collectedAvatars={visibleLoadoutAvatars}
          unlockedAvatarIdsOrUrls={userProfile.unlockedAvatars}
          equippedAvatarUrl={userProfile.avatarUrl}
          onConfirmEquipAvatar={handleConfirmEquipHavenAvatar}
          initialHavenBgUrl={havenBgUrl}
          onUpsell={cfg => {
            if (onUpsell) onUpsell(cfg);
            else setUpsellConfig(cfg);
          }}
          onNavigate={onNavigate}
          onLoginClick={onLoginClick}
        />
      </div>

      {upsellConfig && (
        <div
          className="fixed inset-0 z-[500] bg-black/90 backdrop-blur-md flex items-center justify-center p-6 animate-fade-in"
          onClick={() => setUpsellConfig(null)}
        >
          <div
            className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl w-full max-w-sm flex flex-col items-center text-center shadow-2xl relative"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setUpsellConfig(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(254,154,0,0.2)]">
              <Lock className="w-8 h-8 text-[#fe9a00]" />
            </div>
            <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
              {upsellConfig.title}
            </h2>
            <p className="text-zinc-400 text-xs font-bold leading-relaxed mb-8">
              {upsellConfig.message}
            </p>
            <button
              onClick={() => {
                setUpsellConfig(null);
                onNavigate({ action: 'sub' });
              }}
              className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3.5 rounded-xl hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
            >
              {isStarterPromoActive
                ? 'Get Hype Starter Bundle ($9.99 Yr 1)'
                : 'Upgrade to PLUS ($1.99/mo)'}
            </button>
          </div>
        </div>
      )}

      {isEditing && !isReadOnlyViewer && (
        <div className="fixed inset-0 z-[300] bg-black/95 flex flex-col items-center justify-center p-4 sm:p-6 pb-[120px] sm:pb-[140px] backdrop-blur-md">
          <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col max-h-[calc(100dvh-120px)] sm:max-h-[calc(100dvh-140px)] overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-zinc-800 bg-black">
              <h2 className="text-xl font-black italic uppercase tracking-wider text-[#fe9a00]">
                Customize Loadout
              </h2>
              <button
                onClick={() => setIsEditing(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex border-b border-zinc-800 overflow-x-auto no-scrollbar flex-shrink-0 bg-black">
              <button
                onClick={() => {
                  setActiveTab('faves');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'faves'
                    ? 'bg-zinc-800 text-[#fe9a00]'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Top 5
              </button>
              <button
                onClick={() => {
                  setActiveTab('art');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'art'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Avatar Art
              </button>
              <button
                onClick={() => {
                  setActiveTab('frame');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'frame'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                Border Frame
              </button>
              <button
                onClick={() => {
                  setActiveTab('card');
                  setSelectingSlot(null);
                }}
                className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'card'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-white'
                } flex items-center justify-center gap-1`}
              >
                Hype Card
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-black/40 no-scrollbar">
              {activeTab === 'faves' && (
                <div className="space-y-6">
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-2">
                    Equip your favorite series to your profile slots
                  </p>
                  <div className="flex gap-4 overflow-x-auto pb-4 pt-2 no-scrollbar">
                    {[0, 1, 2, 3, 4].map(index => {
                      const slug = tempProfile.topFive[index];
                      const isSelected = selectingSlot === index;
                      const isValidSeries =
                        slug && displaySeriesList.some((s: any) => s.slug === slug);

                      return (
                        <div
                          key={index}
                          className={`relative transition-transform flex-shrink-0 ${
                            isSelected ? 'scale-110 z-10' : ''
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#fe9a00] animate-bounce shadow-[0_0_10px_#fe9a00]" />
                          )}
                          {isValidSeries
                            ? renderMiniCard(slug, true, () => setSelectingSlot(index))
                            : renderEmptySlot(() => setSelectingSlot(index))}
                        </div>
                      );
                    })}
                  </div>

                  {selectingSlot !== null && (
                    <div className="bg-zinc-900 border border-zinc-700 p-4 rounded-xl mt-4 animate-fade-in-up shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
                      <div className="flex justify-between items-center mb-4 border-b border-zinc-800 pb-3">
                        <h4 className="text-[#fe9a00] text-[10px] font-black uppercase tracking-widest">
                          Select Series for Slot {selectingSlot + 1}
                        </h4>
                        <button
                          onClick={() => {
                            const newLoadout = [...tempProfile.topFive];
                            newLoadout[selectingSlot] = null;
                            setTempProfile({ ...tempProfile, topFive: newLoadout });
                            setSelectingSlot(null);
                          }}
                          className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:text-red-400 border border-red-900/30 px-3 py-1.5 rounded transition-colors bg-red-900/10 hover:bg-red-900/30 cursor-pointer"
                        >
                          Clear Slot
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[30vh] sm:max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                        {displaySeriesList.map((s: any) => {
                          const isCurrentlyInThisSlot = tempProfile.topFive[selectingSlot] === s.slug;
                          const isAlreadyEquipped = tempProfile.topFive.includes(s.slug);

                          return (
                            <div
                              key={s.slug}
                              onClick={() => handleSelectSeriesForSlot(s.slug)}
                              className={`relative rounded overflow-hidden cursor-pointer group border flex items-center gap-2 p-1.5 transition-all ${
                                isCurrentlyInThisSlot
                                  ? 'border-[#fe9a00] bg-zinc-800'
                                  : 'border-zinc-800 hover:border-[#fe9a00] bg-black hover:bg-zinc-900'
                              }`}
                            >
                              <img
                                src={s.cover_url}
                                loading="lazy"
                                className="w-8 h-12 object-cover rounded-sm border border-zinc-800"
                                alt="cover"
                              />
                              <span className="text-[9px] font-bold text-white uppercase leading-tight tracking-wider pr-1">
                                {s.title}
                              </span>
                              {isAlreadyEquipped && !isCurrentlyInThisSlot && (
                                <span className="absolute top-1 right-1 bg-[#fe9a00] text-black text-[7px] font-black uppercase px-1 rounded">
                                  Equipped
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'card' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">
                      Default Skins + Your Unlocked Hype Box &amp; Bundle Skins
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        onNavigate({ action: 'shop' });
                      }}
                      className="text-[9px] font-black uppercase tracking-widest text-[#fe9a00] hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <ShoppingBag className="w-3 h-3" /> Visit Store for More Skins
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {visibleLoadoutSkins.map((skin: any) => {
                      const isBuiltInDefault = isDefaultBuiltInSkin(skin);
                      const isFreeStore = isFreeStoreSkin(skin);
                      const isUnlockedInVault =
                        isBuiltInDefault ||
                        (userProfile.unlockedSkins || []).includes(String(skin.id)) ||
                        (userProfile.unlockedSkins || []).includes(String(skin.image_url)) ||
                        userProfile.cardSkin === skin.image_url;

                      const effectiveSelectedSkin =
                        tempProfile.cardSkin || saturdayWhiteDefaultUrl;
                      const isSelected = effectiveSelectedSkin === skin.image_url;

                      return (
                        <div
                          key={skin.id}
                          onClick={() => {
                            if (!isUnlockedInVault) {
                              setIsEditing(false);
                              onNavigate({ action: 'shop' });
                              return;
                            }
                            setTempProfile({ ...tempProfile, cardSkin: skin.image_url });
                          }}
                          className={`relative cursor-pointer rounded-xl overflow-hidden aspect-[1.58] border-2 transition-all ${
                            isSelected
                              ? 'border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)] scale-105'
                              : 'border-zinc-800 hover:border-[#fe9a00]/50'
                          }`}
                        >
                          <img
                            src={skin.image_url}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover opacity-85"
                            alt={skin.name}
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 hover:opacity-100 transition-opacity">
                            <span className="text-[10px] font-black uppercase tracking-widest text-white text-center px-2">
                              {skin.name}
                            </span>
                          </div>

                          {isBuiltInDefault && (
                            <span className="absolute top-1.5 left-1.5 z-20 bg-zinc-900/90 text-zinc-200 text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                              Default
                            </span>
                          )}

                          {!isUnlockedInVault && (
                            <div className="absolute inset-0 bg-black/65 backdrop-blur-[1px] flex flex-col items-center justify-center z-10 gap-1 p-2 text-center">
                              <ShoppingBag className="w-5 h-5 text-[#fe9a00]" />
                              <span className="text-[8px] font-black uppercase tracking-widest text-black bg-[#fe9a00] px-2 py-0.5 rounded">
                                {isFreeStore ? 'Claim Free in Store' : 'Unlock in Store'}
                              </span>
                            </div>
                          )}

                          {isNewItem(skin.created_at) && (
                            <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                              NEW!
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'art' && (
                <>
                  <div className="flex items-center justify-center mb-6">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-zinc-900 flex items-center justify-center border-2 border-[#fe9a00]/40 shadow-xl">
                      {tempProfile.avatarUrl ? (
                        <img
                          src={tempProfile.avatarUrl}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-12 h-12 text-zinc-500" />
                      )}
                    </div>
                  </div>
                  <p className="text-[10px] text-center text-zinc-400 uppercase tracking-widest font-bold mb-5">
                    Free Starters + Your Unlocked Hype Box, Bundle &amp; Contest Avatars
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    <div
                      onClick={() => setTempProfile({ ...tempProfile, avatarUrl: '' })}
                      className={`relative cursor-pointer rounded-full p-1 transition-all ${
                        !tempProfile.avatarUrl
                          ? 'bg-[#fe9a00] scale-110 shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                          : 'hover:bg-zinc-700'
                      }`}
                    >
                      <div className="w-full aspect-square bg-zinc-800 rounded-full border-2 border-black flex items-center justify-center">
                        <User className="w-8 h-8 text-zinc-500" />
                      </div>
                    </div>
                    {visibleLoadoutAvatars.map((avatar: any) => {
                      const url = String(avatar.image_url || '');
                      const isUnlockedExclusive =
                        (userProfile.unlockedAvatars || []).includes(url) ||
                        (userProfile.unlockedAvatars || []).includes(String(avatar.id));
                      const isPlusPerk =
                        String(avatar.tier || '').toLowerCase() === 'premium' ||
                        plusPerkAvatarUrls.has(url);

                      return (
                        <div
                          key={avatar.id || url}
                          onClick={() =>
                            setTempProfile({ ...tempProfile, avatarUrl: avatar.image_url })
                          }
                          className={`relative cursor-pointer rounded-full p-1 transition-all ${
                            tempProfile.avatarUrl === avatar.image_url
                              ? 'bg-[#fe9a00] scale-110 shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                              : 'hover:bg-zinc-700'
                          }`}
                        >
                          <img
                            src={avatar.image_url}
                            loading="lazy"
                            alt={avatar.name}
                            className="w-full aspect-square object-cover rounded-full border-2 border-black"
                          />
                          {isUnlockedExclusive ? (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 bg-[#fe9a00] text-black text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-black whitespace-nowrap pointer-events-none">
                              EXCLUSIVE
                            </div>
                          ) : isPlusPerk ? (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 bg-purple-500 text-white text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-black whitespace-nowrap pointer-events-none">
                              PLUS
                            </div>
                          ) : null}
                          {isNewItem(avatar.created_at) && (
                            <div className="absolute top-0 right-0 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1 py-0.5 rounded-full shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                              NEW!
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {activeTab === 'frame' && (
                <>
                  <div className="flex items-center justify-center mb-8">
                    {renderAvatarWithFrame(
                      tempProfile.avatarUrl,
                      tempProfile.frameId,
                      'w-24 h-24 sm:w-32 sm:h-32'
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    <div
                      onClick={() => setTempProfile({ ...tempProfile, frameId: '' })}
                      className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                        !tempProfile.frameId
                          ? 'bg-zinc-800 border-2 border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                          : 'bg-black border border-zinc-800 hover:border-zinc-500'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-zinc-700 mb-2 flex items-center justify-center">
                        <X className="w-6 h-6 text-zinc-500" />
                      </div>
                      <span className="text-[9px] font-black uppercase text-zinc-400">None</span>
                    </div>
                  </div>

                  {/* UNLOCKED EXCLUSIVE / HYPE BOX FRAMES */}
                  {unlockedExclusiveFrames.length > 0 && (
                    <>
                      <div className="mt-8 mb-4 border-b border-zinc-800 pb-2">
                        <h3 className="text-sm font-black uppercase tracking-widest text-yellow-300 flex items-center gap-2">
                          <Gift className="w-4 h-4" /> Unlocked Exclusive Frames
                        </h3>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                        {unlockedExclusiveFrames.map((f: any) => (
                          <div
                            key={f.id}
                            onClick={() => setTempProfile({ ...tempProfile, frameId: f.id })}
                            className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                              tempProfile.frameId === f.id
                                ? 'bg-zinc-800 border-2 border-yellow-300 shadow-[0_0_15px_rgba(250,204,21,0.45)]'
                                : 'bg-black border border-yellow-400/40 hover:border-yellow-300'
                            }`}
                          >
                            <div className="relative flex items-center justify-center w-12 h-12 mb-2 flex-shrink-0">
                              <div
                                className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                                style={{
                                  border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                                  boxShadow:
                                    f.glow_color !== 'transparent'
                                      ? `0 0 10px ${f.glow_color}`
                                      : 'none'
                                }}
                              />
                              <RenderFrameAnimations
                                anim={f.animation_style}
                                color={f.border_color}
                                imageUrl={f.image_url}
                                frameScale={f.frame_scale}
                              />
                            </div>
                            <span className="text-[9px] font-black text-white uppercase text-center leading-tight line-clamp-1">
                              {f.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* PLUS MEMBER FRAMES */}
                  <div className="mt-8 mb-4 border-b border-zinc-800 pb-2">
                    <h3 className="text-sm font-black uppercase tracking-widest text-purple-400 flex items-center gap-2">
                      <Award className="w-4 h-4" /> PLUS Member Frames
                    </h3>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    {vaultFrames
                      .filter((f: any) => f.tier === 'Premium')
                      .map((f: any) => {
                        const ownsDirectly =
                          isSubscriber ||
                          String(userProfile.frameId) === String(f.id) ||
                          (userProfile.unlockedFrames || []).includes(String(f.id));
                        return (
                          <div
                            key={f.id}
                            onClick={() => {
                              if (!ownsDirectly) {
                                setUpsellConfig({
                                  title: 'PLUS Member Frame',
                                  message:
                                    'Animated PLUS Border Frames are unlocked for Saturday AM+ subscribers! Upgrade to equip this frame.'
                                });
                                return;
                              }
                              setTempProfile({ ...tempProfile, frameId: f.id });
                            }}
                            className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                              tempProfile.frameId === f.id
                                ? 'bg-zinc-800 border-2 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                                : 'bg-black border border-purple-900/30 hover:border-purple-500'
                            }`}
                          >
                            <div className="relative flex items-center justify-center w-12 h-12 mb-2 flex-shrink-0">
                              <div
                                className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                                style={{
                                  border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                                  boxShadow:
                                    f.glow_color !== 'transparent'
                                      ? `0 0 10px ${f.glow_color}`
                                      : 'none'
                                }}
                              />
                              <RenderFrameAnimations
                                anim={f.animation_style}
                                color={f.border_color}
                                imageUrl={f.image_url}
                                frameScale={f.frame_scale}
                              />
                            </div>

                            <span className="text-[9px] font-black text-white uppercase text-center leading-tight line-clamp-1">
                              {f.name}
                            </span>

                            {!ownsDirectly && (
                              <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center z-20 rounded-xl">
                                <Lock className="w-5 h-5 text-zinc-400" />
                              </div>
                            )}
                            {isNewItem(f.created_at) && (
                              <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                                NEW!
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  {/* BASIC FREE FRAMES */}
                  <div className="mt-8 mb-4 border-b border-zinc-800 pb-2">
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                      <User className="w-4 h-4" /> Basic Frames
                    </h3>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                    {vaultFrames
                      .filter((f: any) => f.tier !== 'Premium' && f.tier !== 'Exclusive')
                      .map((f: any) => (
                        <div
                          key={f.id}
                          onClick={() => setTempProfile({ ...tempProfile, frameId: f.id })}
                          className={`relative flex flex-col items-center justify-center cursor-pointer rounded-xl p-3 transition-all ${
                            tempProfile.frameId === f.id
                              ? 'bg-zinc-800 border-2 border-[#fe9a00] shadow-[0_0_15px_rgba(254,154,0,0.5)]'
                              : 'bg-black border border-zinc-800 hover:border-zinc-500'
                          }`}
                        >
                          <div className="relative flex items-center justify-center w-12 h-12 mb-2 flex-shrink-0">
                            <div
                              className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                              style={{
                                border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                                boxShadow:
                                  f.glow_color !== 'transparent'
                                    ? `0 0 10px ${f.glow_color}`
                                    : 'none'
                              }}
                            />
                            <RenderFrameAnimations
                              anim={f.animation_style}
                              color={f.border_color}
                              imageUrl={f.image_url}
                              frameScale={f.frame_scale}
                            />
                          </div>

                          <span className="text-[9px] font-black text-white uppercase text-center leading-tight line-clamp-1">
                            {f.name}
                          </span>
                          {isNewItem(f.created_at) && (
                            <div className="absolute top-1 right-1 z-30 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow-[0_0_10px_rgba(220,38,38,0.8)] animate-pulse pointer-events-none">
                              NEW!
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-6 border-t border-zinc-800 bg-black">
              <button
                onClick={saveProfile}
                className="w-full py-4 bg-[#fe9a00] text-black font-black uppercase tracking-widest rounded hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
              >
                Save &amp; Equip Loadout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};