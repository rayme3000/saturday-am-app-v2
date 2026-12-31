import React, { useState, useEffect, useCallback, Suspense, lazy, useRef } from 'react';
import { ArrowUp, X, Share, Menu, Download, Info, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { supabase, getSyncAuthUserFromStorage } from './supabase';
import { Dropzone, ThumbnailCropperModal } from './Components/UploadTools';
import { recordReferralClick, getActiveReferralAttribution } from './referralAttribution';

// --- IMPORT OUR COMPONENTS ---
import { FloatingPillNav } from './Components/FloatingPillNav';
import { PrizeNotificationDot } from './Components/PrizeNotificationDot';
import { HamburgerMenu } from './Components/HamburgerMenu';
import { ShareModal } from './Components/ShareModal';
import { PromoModal } from './Components/PromoModal';
import { SplashIntro } from './Components/SplashIntro';
import { GlobalHypeTracker } from './Components/GlobalHypeTracker';
import { HypeEconomyProvider } from './HypeEconomyContext';
import { useIntegrations } from './Components/useIntegrations';
import { GlobalPrivacyConsentBanner, hasAnalyticsAndMarketingConsent } from './complianceGuard';

// 1. Keep core UI and Modals loaded instantly; lazy-load heavy FlexCard
import LoginModal from './Auth/LoginModal.tsx';
import { ReferralTrialBanner } from './Components/ReferralTrialBanner';
import { CreatorOnboardingModal, hasAcceptedCreatorTerms } from './Components/CreatorOnboardingModal';

const resolveLazyModule = (mod: any, preferredName?: string) => {
  if (!mod) return { default: () => null };
  if (preferredName && typeof mod[preferredName] === 'function') return { default: mod[preferredName] };
  if (typeof mod.default === 'function') return { default: mod.default };
  if (typeof mod.Subscription === 'function') return { default: mod.Subscription };
  if (typeof mod.SubscriptionPage === 'function') return { default: mod.SubscriptionPage };
  const firstExport = Object.values(mod).find(v => typeof v === 'function');
  return { default: (firstExport as React.ComponentType<any>) || (() => null) };
};

const GlobalFlexCard = lazy<React.ComponentType<any>>(() =>
  import('./Components/GlobalFlexCard').then(mod => resolveLazyModule(mod, 'GlobalFlexCard'))
);

// 2. Lazy Load the views safely
const HomePage = lazy<React.ComponentType<any>>(() => import('./MainViews/HomePage').then(mod => resolveLazyModule(mod, 'HomePage')));
const SeriesDetailPage = lazy<React.ComponentType<any>>(() => import('./MainViews/SeriesDetailPage').then(mod => resolveLazyModule(mod, 'SeriesDetailPage')));
const AdminDashboard = lazy<React.ComponentType<any>>(() => import('./AmCommandCenter/AdminDashboard').then(mod => resolveLazyModule(mod, 'AdminDashboard')));
const ShopifyAssetGen = lazy<React.ComponentType<any>>(() => import('./AmCommandCenter/ShopifyAssetGen').then(mod => resolveLazyModule(mod, 'ShopifyAssetGen')));
const UserProfile = lazy<React.ComponentType<any>>(() => import('./VirtualProfile/UserProfile').then(mod => resolveLazyModule(mod, 'UserProfile')));
const SubscriptionPage = lazy<React.ComponentType<any>>(() => import('./MainViews/Subscription.tsx').then(mod => resolveLazyModule(mod)));
const AMNewsPage = lazy<React.ComponentType<any>>(() => import('./MainViews/AMNewsPage').then(mod => resolveLazyModule(mod, 'AMNewsPage')));
const Shop = lazy<React.ComponentType<any>>(() => import('./MainViews/Shop').then(mod => resolveLazyModule(mod, 'Shop')));
const LegalPages = lazy<React.ComponentType<any>>(() => import('./MainViews/LegalPages').then(mod => resolveLazyModule(mod, 'LegalPages')));
const CharacterRoster = lazy<React.ComponentType<any>>(() => import('./MainViews/CharacterRoster').then(mod => resolveLazyModule(mod, 'CharacterRoster')));
const CreatorsPage = lazy<React.ComponentType<any>>(() => import('./MainViews/CreatorsPage').then(mod => resolveLazyModule(mod, 'CreatorsPage')));
const CreatorStudio = lazy<React.ComponentType<any>>(() => import('./MainViews/CreatorStudio').then(mod => resolveLazyModule(mod, 'CreatorStudio')));
const GlobalMangaListView = lazy<React.ComponentType<any>>(() =>
  import('./MainViews/GlobalMangaListView').then(mod => resolveLazyModule(mod, 'GlobalMangaListView'))
);

// 3. Lazy Load the views that use Default Exports
const SettingsPage = lazy<React.ComponentType<any>>(() => import('./MainViews/Settings.tsx').then(mod => resolveLazyModule(mod)));
const Favorites = lazy<React.ComponentType<any>>(() => import('./MainViews/MyFaves.tsx').then(mod => resolveLazyModule(mod)));
const Browse = lazy<React.ComponentType<any>>(() => import('./MainViews/Browse.tsx').then(mod => resolveLazyModule(mod)));
const Leaderboard = lazy<React.ComponentType<any>>(() => import('./MainViews/Leaderboard.tsx').then(mod => resolveLazyModule(mod)));

// Authorized Saturday AM Admin Emails
export const ADMIN_EMAILS = [
  'odunze.oguguo@yahoo.com',
  'saturday.editorial@gmail.com',
  'demetrene.billups@gmail.com',
  'publisher@saturday-am.com',
  'rayme3000@gmail.com'
];

export const checkIsAdminUser = (userOrProfile: any, sessionEmail?: string): boolean => {
  if (!userOrProfile && !sessionEmail) return false;
  if (userOrProfile?.is_admin === true) return true;
  const email = String(userOrProfile?.email || sessionEmail || '').trim().toLowerCase();
  return ADMIN_EMAILS.includes(email);
};

const CURRENT_USER_CACHE_KEY = (uid: string) => `am_cached_user_profile_${uid}`;

const readInitialCachedCurrentUser = (): any => {
  const syncAuth = getSyncAuthUserFromStorage();
  if (!syncAuth?.id) return null;
  try {
    const raw = sessionStorage.getItem(CURRENT_USER_CACHE_KEY(syncAuth.id));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id === syncAuth.id) return parsed;
    }
  } catch {}
  const fallbackPremium = Boolean(syncAuth.user_metadata?.is_premium);
  return {
    id: syncAuth.id,
    email: syncAuth.email || '',
    username: syncAuth.user_metadata?.username || 'Reader',
    avatar_url: '',
    frame_id: 'none',
    total_hypes: 0,
    super_hypes_left: fallbackPremium ? 3 : 1,
    is_premium: fallbackPremium,
    is_admin: checkIsAdminUser(null, syncAuth.email)
  };
};

export const getOrCreateVisitorId = (): string => {
  try {
    let vid = localStorage.getItem('am_visitor_id');
    if (!vid) {
      vid =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `vis_${crypto.randomUUID()}`
          : `vis_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem('am_visitor_id', vid);
    }
    return vid;
  } catch {
    return `vis_anon_${Date.now()}`;
  }
};

const TZ_TO_COUNTRY_FALLBACK: Record<string, { country: string; continent: string }> = {
  'America/New_York': { country: 'US', continent: 'NA' },
  'America/Chicago': { country: 'US', continent: 'NA' },
  'America/Denver': { country: 'US', continent: 'NA' },
  'America/Los_Angeles': { country: 'US', continent: 'NA' },
  'America/Phoenix': { country: 'US', continent: 'NA' },
  'America/Anchorage': { country: 'US', continent: 'NA' },
  'Pacific/Honolulu': { country: 'US', continent: 'NA' },
  'America/Toronto': { country: 'CA', continent: 'NA' },
  'America/Vancouver': { country: 'CA', continent: 'NA' },
  'America/Mexico_City': { country: 'MX', continent: 'NA' },
  'America/Sao_Paulo': { country: 'BR', continent: 'SA' },
  'Europe/London': { country: 'GB', continent: 'EU' },
  'Europe/Paris': { country: 'FR', continent: 'EU' },
  'Europe/Berlin': { country: 'DE', continent: 'EU' },
  'Europe/Madrid': { country: 'ES', continent: 'EU' },
  'Europe/Rome': { country: 'IT', continent: 'EU' },
  'Europe/Amsterdam': { country: 'NL', continent: 'EU' },
  'Africa/Lagos': { country: 'NG', continent: 'AF' },
  'Africa/Accra': { country: 'GH', continent: 'AF' },
  'Africa/Johannesburg': { country: 'ZA', continent: 'AF' },
  'Africa/Nairobi': { country: 'KE', continent: 'AF' },
  'Africa/Cairo': { country: 'EG', continent: 'AF' },
  'Asia/Tokyo': { country: 'JP', continent: 'AS' },
  'Asia/Seoul': { country: 'KR', continent: 'AS' },
  'Asia/Manila': { country: 'PH', continent: 'AS' },
  'Asia/Singapore': { country: 'SG', continent: 'AS' },
  'Asia/Kolkata': { country: 'IN', continent: 'AS' },
  'Australia/Sydney': { country: 'AU', continent: 'OC' },
  'Pacific/Auckland': { country: 'NZ', continent: 'OC' }
};

export interface VisitorGeoInfo {
  country: string;
  continent: string;
  region: string;
  timezone: string;
}

let cachedGeoPromise: Promise<VisitorGeoInfo> | null = null;

export const resolveVisitorGeo = (): Promise<VisitorGeoInfo> => {
  if (cachedGeoPromise) return cachedGeoPromise;

  cachedGeoPromise = (async () => {
    const browserTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch {
        return '';
      }
    })();

    try {
      const saved = sessionStorage.getItem('am_visitor_geo_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.country) return parsed;
      }
    } catch {
      // ignore storage read errors
    }

    try {
      if (
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        const res = await fetch('/api/geo', { method: 'GET', credentials: 'same-origin' });
        if (res.ok) {
          const data = await res.json();
          if (data?.country) {
            const resolved: VisitorGeoInfo = {
              country: String(data.country).toUpperCase(),
              continent: String(data.continent || '').toUpperCase(),
              region: String(data.region || ''),
              timezone: String(data.timezone || browserTz)
            };
            try {
              sessionStorage.setItem('am_visitor_geo_v1', JSON.stringify(resolved));
            } catch {
              // ignore
            }
            return resolved;
          }
        }
      }
    } catch {
      // fall through to timezone inference
    }

    const tzGuess = TZ_TO_COUNTRY_FALLBACK[browserTz] || {
      country: browserTz.startsWith('Europe/')
        ? 'EU'
        : browserTz.startsWith('Africa/')
        ? 'NG'
        : browserTz.startsWith('Asia/')
        ? 'AS'
        : browserTz.startsWith('Australia/')
        ? 'AU'
        : browserTz.startsWith('America/')
        ? 'US'
        : '',
      continent: browserTz.startsWith('Europe/')
        ? 'EU'
        : browserTz.startsWith('Africa/')
        ? 'AF'
        : browserTz.startsWith('Asia/')
        ? 'AS'
        : browserTz.startsWith('Australia/') || browserTz.startsWith('Pacific/')
        ? 'OC'
        : browserTz.startsWith('America/')
        ? 'NA'
        : ''
    };

    const fallback: VisitorGeoInfo = {
      country: tzGuess.country,
      continent: tzGuess.continent,
      region: '',
      timezone: browserTz
    };
    try {
      if (fallback.country) {
        sessionStorage.setItem('am_visitor_geo_v1', JSON.stringify(fallback));
      }
    } catch {
      // ignore
    }
    return fallback;
  })();

  return cachedGeoPromise;
};

const CLEAN_VIEW_ROUTES = [
  'discover',
  'browse',
  'creators',
  'characters',
  'leaderboard',
  'news',
  'shop',
  'sub',
  'legal',
  'ad-studio',
  'admin',
  'creator-studio'
];

const buildCrawlableUrl = (
  view: string,
  seriesObj: any,
  publicProfileTarget?: { username?: string | null; userId?: string | null } | null
): string => {
  let basePath = '/';
  if (view === 'series' && seriesObj?.slug) {
    basePath = `/series/${encodeURIComponent(seriesObj.slug)}`;
  } else if (view === 'discover' && window.location.pathname.startsWith('/discover')) {
    basePath = window.location.pathname;
  } else if (view === 'profile' && publicProfileTarget?.username) {
    basePath = `/u/${encodeURIComponent(publicProfileTarget.username)}`;
  } else if (CLEAN_VIEW_ROUTES.includes(view)) {
    basePath = `/${encodeURIComponent(view)}`;
  }

  try {
    const currentParams = new URLSearchParams(window.location.search);
    const preserved = new URLSearchParams();
    const preservedKeys = [
      'ref',
      'referral',
      'vip',
      'invited_by',
      'donation_status',
      'amount',
      'stripe_connected',
      'acct',
      'stripe_connect_error',
      'store_product_success',
      'bundle_status',
      'bundle_id',
      'status',
      'sub_status'
    ];

    preservedKeys.forEach(k => {
      const val = currentParams.get(k);
      if (val) preserved.set(k, val);
    });

    if (
      view === 'profile' &&
      !publicProfileTarget?.username &&
      publicProfileTarget?.userId
    ) {
      preserved.set('uid', String(publicProfileTarget.userId));
    }
    if (view === 'creators' && currentParams.get('creator')) {
      preserved.set('creator', currentParams.get('creator')!);
    }
    if (view === 'shop' && currentParams.get('item')) {
      preserved.set('item', currentParams.get('item')!);
    }
    if (view === 'browse' && currentParams.get('q')) {
      preserved.set('q', currentParams.get('q')!);
    }
    if (view === 'series' && currentParams.get('chapter')) {
      preserved.set('chapter', currentParams.get('chapter')!);
    }

    const qs = preserved.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  } catch {
    return basePath;
  }
};

class AppErrorBoundary extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) {
    try {
      sessionStorage.setItem('currentView', 'home');
      sessionStorage.removeItem('selectedSeries');
      sessionStorage.removeItem('viewedPublicProfile');
    } catch {
      // Ignore storage errors
    }
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 text-center z-[9999] relative">
          <h2 className="text-[#fe9a00] font-black text-3xl italic uppercase tracking-tighter mb-4">
            System Glitch
          </h2>
          <p className="text-zinc-400 font-bold mb-8 max-w-md">
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            onClick={() => {
              try {
                sessionStorage.clear();
              } catch {
                // Ignore
              }
              window.location.replace('/');
            }}
            className="bg-[#fe9a00] text-black px-8 py-3 rounded-full font-black uppercase tracking-widest hover:bg-white transition-colors cursor-pointer"
          >
            Return to Home Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ScrollToTopButton = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!isVisible) return null;

  return (
    <button
      onClick={scrollToTop}
      className="fixed right-6 z-50 p-3 bg-[#fe9a00] text-black rounded-full shadow-[0_0_15px_rgba(254,154,0,0.4)] hover:bg-white hover:scale-110 transition-all duration-300 group pb-[max(0.75rem,env(safe-area-inset-bottom))] bottom-[calc(6rem+env(safe-area-inset-bottom))] cursor-pointer"
      aria-label="Back to top"
    >
      <ArrowUp className="w-6 h-6 group-hover:-translate-y-1 transition-transform" />
    </button>
  );
};

export default function App() {
  useIntegrations();

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const checkForUpdates = async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          await reg.update();
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      } catch {
        // Ignore SW update check errors
      }
    };

    checkForUpdates();

    let refreshing = false;
    const handleControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    const handleFocus = () => {
      if (document.visibilityState === 'visible') checkForUpdates();
    };
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, []);

  const [currentView, setCurrentView] = useState(() => {
    const pathname = window.location.pathname;
    if (/^\/u\/[^/?#]+/i.test(pathname)) return 'profile';
    if (/^\/discover(?:\/|$)/i.test(pathname)) return 'discover';
    if (/^\/series\/[^/?#]+/i.test(pathname)) return 'series';
    const cleanViewMatch = pathname.match(/^\/([a-z0-9-]+)\/?$/i);
    if (cleanViewMatch) {
      const matchedClean = cleanViewMatch[1].toLowerCase();
      if (matchedClean === 'bingobook' || matchedClean === 'hype-haven') {
        try {
          sessionStorage.setItem('am_scroll_to_hype_haven', '1');
          if (matchedClean === 'bingobook') sessionStorage.setItem('am_open_haven_tab', 'autographs');
        } catch {}
        return 'profile';
      }
      if (CLEAN_VIEW_ROUTES.includes(matchedClean)) {
        return matchedClean;
      }
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('user') || params.get('uid')) return 'profile';
    if (params.get('series') || params.get('slug')) return 'series';
    if (params.get('creator') && !params.has('donation_status')) return 'creators';
    const urlView = params.get('view');
    if (urlView) {
      const lower = urlView.toLowerCase();
      if (lower === 'bingobook' || lower === 'hype-haven') {
        try {
          sessionStorage.setItem('am_scroll_to_hype_haven', '1');
          if (lower === 'bingobook') sessionStorage.setItem('am_open_haven_tab', 'autographs');
        } catch {}
        return 'profile';
      }
      return lower;
    }
    const saved = sessionStorage.getItem('currentView');
    if (saved === 'bingobook' || saved === 'hype-haven') return 'profile';
    if (saved === 'sub' && !urlView) return 'home';
    return saved || 'home';
  });

  const [selectedSeries, setSelectedSeries] = useState(() => {
    const saved = sessionStorage.getItem('selectedSeries');
    return saved ? JSON.parse(saved) : null;
  });

  const [viewedPublicProfile, setViewedPublicProfile] = useState<{
    username?: string | null;
    userId?: string | null;
  } | null>(() => {
    const pathMatch = window.location.pathname.match(/^\/u\/([^/?#]+)/i);
    if (pathMatch) {
      return { username: decodeURIComponent(pathMatch[1]).trim(), userId: null };
    }
    const params = new URLSearchParams(window.location.search);
    const uParam = params.get('user');
    const idParam = params.get('uid');
    if (uParam || idParam) {
      return { username: uParam ? uParam.trim() : null, userId: idParam ? idParam.trim() : null };
    }
    try {
      const saved = sessionStorage.getItem('viewedPublicProfile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [showIntro, setShowIntro] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    if (
      params.has('series') ||
      params.has('slug') ||
      params.has('creator') ||
      params.has('user') ||
      params.has('uid') ||
      params.has('view') ||
      (pathname !== '/' && pathname !== '/index.html') ||
      /bot|googlebot|bingbot|crawler|spider|robot|crawling|discordbot|twitterbot|facebookexternalhit|bluesky/i.test(
        navigator.userAgent
      )
    ) {
      return false;
    }
    return !localStorage.getItem('am_has_seen_intro');
  });

  const [showLogin, setShowLogin] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFlexCardOpen, setIsFlexCardOpen] = useState(false);
  const [upsellConfig, setUpsellConfig] = useState<{ title: string; message: string; target?: 'signup' | 'sub'; buttonText?: string } | null>(null);
  const [showGlobalShareModal, setShowGlobalShareModal] = useState(false);

  const [pendingCreatorInvite, setPendingCreatorInvite] = useState<string | null>(() => {
    return localStorage.getItem('am_pending_creator_invite') || null;
  });

  const [stripeConnectNotice, setStripeConnectNotice] = useState<{
    status: 'success' | 'error';
    accountId?: string;
    message?: string;
  } | null>(null);

  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const [currentUser, setCurrentUser] = useState<any>(() => readInitialCachedCurrentUser());
  const [userTier, setUserTier] = useState<'visitor' | 'free' | 'premium'>(() => {
    const initial = readInitialCachedCurrentUser();
    if (!initial?.id) return 'visitor';
    return initial.is_premium ? 'premium' : 'free';
  });
  const [authResolved, setAuthResolved] = useState<boolean>(() => Boolean(getSyncAuthUserFromStorage()));

  const [deferredPrompt, setDeferredPrompt] = useState<any>(() => (window as any).deferredPrompt || null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    return (
      localStorage.getItem('am_pwa_installed') === 'true' ||
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && Boolean((navigator as any).standalone)) ||
      document.referrer.includes('android-app://')
    );
  });
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [isIOSDevice, setIsIOSDevice] = useState(false);
  const [desktopShowHelp, setDesktopShowHelp] = useState(false);

  const isPopState = useRef(false);
  const isFetchingProfile = useRef(false);
  const presenceChannelRef = useRef<any>(null);

  const isUserAdmin = checkIsAdminUser(currentUser);

  // --- DYNAMIC SEO ENGINE (SYNCED WITH CLEAN EDGE CANONICAL PATHS) ---
  useEffect(() => {
    if (currentView === 'discover') {
      return;
    }

    const setMetaContent = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    const setCanonicalHref = (href: string) => {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = href;
    };

    const setDynamicJsonLd = (schemaObj: Record<string, any> | null) => {
      let scriptEl = document.getElementById('dynamic-seo-jsonld') as HTMLScriptElement | null;
      if (!schemaObj) {
        if (scriptEl) scriptEl.remove();
        return;
      }
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = 'dynamic-seo-jsonld';
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(schemaObj);
    };

    if (currentView === 'profile' && (viewedPublicProfile?.username || viewedPublicProfile?.userId)) {
      const handleLabel = viewedPublicProfile.username || 'Super Fan';
      const canonicalUrl = viewedPublicProfile.username
        ? `https://www.mangahype.com/u/${encodeURIComponent(viewedPublicProfile.username)}`
        : `https://www.mangahype.com/?uid=${encodeURIComponent(String(viewedPublicProfile.userId))}`;
      const profTitle = `${handleLabel}'s Hype Haven & Profile | Saturday AM Manga Hype`;
      const profDesc = `Check out ${handleLabel}'s Hype Haven binder, 3D Trading Cards, Creator Autographs, Card Skins, and Top 5 Manga Series on Saturday AM!`;
      document.title = profTitle;
      setMetaContent('meta[name="description"]', profDesc);
      setMetaContent('meta[property="og:title"]', profTitle);
      setMetaContent('meta[property="og:description"]', profDesc);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', profTitle);
      setMetaContent('meta[name="twitter:description"]', profDesc);
      setCanonicalHref(canonicalUrl);
      setDynamicJsonLd(null);
      return;
    }

    if (currentView === 'series' && selectedSeries?.slug) {
      const sTitle = selectedSeries.title || selectedSeries.slug;
      const sCreator = selectedSeries.creator_name || 'Saturday AM';
      const sGenre = selectedSeries.genre || 'Shonen Manga';
      const sSynopsis =
        selectedSeries.synopsis ||
        selectedSeries.description ||
        `Read ${sTitle} by ${sCreator} online on Saturday AM Manga Hype. Discover original diverse ${sGenre} manga chapters, characters, and creator updates.`;
      const sImage =
        selectedSeries.cover_url ||
        selectedSeries.character_url ||
        'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';
      const canonicalUrl = `https://www.mangahype.com/series/${encodeURIComponent(selectedSeries.slug)}`;

      const fullTitle = `${sTitle} Manga by ${sCreator} | Read Online on Saturday AM`;
      document.title = fullTitle;
      setMetaContent('meta[name="description"]', sSynopsis.slice(0, 160));
      setMetaContent('meta[property="og:title"]', fullTitle);
      setMetaContent('meta[property="og:description"]', sSynopsis.slice(0, 200));
      setMetaContent('meta[property="og:image"]', sImage);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', fullTitle);
      setMetaContent('meta[name="twitter:description"]', sSynopsis.slice(0, 200));
      setMetaContent('meta[name="twitter:image"]', sImage);
      setCanonicalHref(canonicalUrl);

      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@type': 'ComicSeries',
        name: sTitle,
        url: canonicalUrl,
        image: sImage,
        genre: sGenre,
        description: sSynopsis,
        publisher: {
          '@type': 'Organization',
          name: 'Saturday AM'
        },
        author: {
          '@type': 'Person',
          name: sCreator
        }
      });
      return;
    }

    const viewMetaMap: Record<string, { title: string; desc: string; path: string }> = {
      creators: {
        title: 'Manga Creators Roster | Saturday AM Manga Hype',
        desc: 'Meet the global manga creators behind Apple Black, Clock Striker, Bully Eater, Hammer, Orisha, Oblivion Rouge, and more on Saturday AM.',
        path: '/creators'
      },
      browse: {
        title: 'Browse Diverse Manga Series & One-Shots | Saturday AM',
        desc: 'Browse the complete Saturday AM manga vault. Read shonen action, fantasy, sci-fi, and exclusive One-Shot Wednesdays online.',
        path: '/browse'
      },
      characters: {
        title: 'Manga Character Roster & Combat Files | Saturday AM',
        desc: 'Explore official character bios, stats, and combat files from Saturday AM flagship manga series.',
        path: '/characters'
      },
      leaderboard: {
        title: 'Global Manga Hype Leaderboards | Saturday AM',
        desc: 'See the top-ranked manga series, chapters, characters, creators, and Super Fans on the Saturday AM Hype Leaderboards.',
        path: '/leaderboard'
      },
      news: {
        title: 'Saturday AM News & Manga Announcements | Manga Hype',
        desc: 'Stay updated with the latest Saturday AM manga releases, creator interviews, convention appearances, and anime/game news.',
        path: '/news'
      },
      shop: {
        title: 'AM Shop - Official Manga Volumes & Merch | Saturday AM',
        desc: 'Shop official Saturday AM graphic novels, manga volumes, apparel, and collectibles while earning bonus Hypes.',
        path: '/shop'
      },
      sub: {
        title: 'Saturday AM+ PLUS Membership - Read Manga Without Limits',
        desc: 'Upgrade to Saturday AM+ PLUS for $1.99/mo or $20/yr to unlock the entire manga vault, 12-hour early access, and Super Hypes.',
        path: '/sub'
      }
    };

    const matchedView = viewMetaMap[currentView];
    if (matchedView) {
      const canonicalUrl = `https://www.mangahype.com${matchedView.path}`;
      document.title = matchedView.title;
      setMetaContent('meta[name="description"]', matchedView.desc);
      setMetaContent('meta[property="og:title"]', matchedView.title);
      setMetaContent('meta[property="og:description"]', matchedView.desc);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', matchedView.title);
      setMetaContent('meta[name="twitter:description"]', matchedView.desc);
      setCanonicalHref(canonicalUrl);
      setDynamicJsonLd(null);
    } else {
      const defaultTitle = 'Saturday AM App - Read Diverse Manga Online';
      const defaultDesc =
        'Read original diverse manga online with Saturday AM. Explore Apple Black, Clock Striker, Bully Eater, Hammer, Underground, Gun+Bone, Orisha, Oblivion Rouge, and more by global creators.';
      document.title = defaultTitle;
      setMetaContent('meta[name="description"]', defaultDesc);
      setMetaContent('meta[property="og:title"]', 'Saturday AM - Manga Hype');
      setMetaContent('meta[property="og:description"]', defaultDesc);
      setMetaContent('meta[property="og:url"]', 'https://www.mangahype.com/');
      setMetaContent('meta[name="twitter:title"]', 'Saturday AM - Manga Hype');
      setMetaContent('meta[name="twitter:description"]', defaultDesc);
      setCanonicalHref('https://www.mangahype.com/');
      setDynamicJsonLd(null);
    }
  }, [currentView, selectedSeries, viewedPublicProfile]);

  // --- 1. SINGLE UNIFIED REALTIME ONLINE PRESENCE CHANNEL (WITH LIVE COUNTRY GEO) ---
  useEffect(() => {
    const visitorId = getOrCreateVisitorId();
    const channel = supabase.channel('am_live_presence_v2', {
      config: { presence: { key: visitorId } }
    });

    presenceChannelRef.current = channel;

    const broadcastPresenceToWindow = () => {
      try {
        const state = channel.presenceState();
        const list: any[] = [];
        Object.values(state).forEach((entries: any) => {
          if (Array.isArray(entries) && entries.length > 0) {
            list.push(entries[0]);
          }
        });
        (window as any).__amLiveOnlineUsers = list;
        window.dispatchEvent(new CustomEvent('amPresenceUpdated', { detail: list }));
      } catch {
        // Ignore presence sync errors
      }
    };

    channel
      .on('presence', { event: 'sync' }, broadcastPresenceToWindow)
      .on('presence', { event: 'join' }, broadcastPresenceToWindow)
      .on('presence', { event: 'leave' }, broadcastPresenceToWindow)
      .subscribe(async (status: string) => {
        if (status === 'SUBSCRIBED') {
          const geo = await resolveVisitorGeo();
          await channel.track({
            visitor_id: visitorId,
            user_id: currentUser?.id || null,
            username: currentUser?.username || 'Visitor',
            tier: currentUser?.is_premium ? 'premium' : currentUser?.id ? 'free' : 'visitor',
            is_admin: Boolean(currentUser?.is_admin),
            role: currentUser?.role || 'visitor',
            view: currentView,
            country: geo.country || '',
            continent: geo.continent || '',
            online_at: new Date().toISOString()
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
      presenceChannelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!presenceChannelRef.current) return;
    const visitorId = getOrCreateVisitorId();
    resolveVisitorGeo().then(geo => {
      presenceChannelRef.current
        ?.track({
          visitor_id: visitorId,
          user_id: currentUser?.id || null,
          username: currentUser?.username || 'Visitor',
          tier: currentUser?.is_premium ? 'premium' : currentUser?.id ? 'free' : 'visitor',
          is_admin: Boolean(currentUser?.is_admin),
          role: currentUser?.role || 'visitor',
          view: currentView,
          country: geo.country || '',
          continent: geo.continent || '',
          online_at: new Date().toISOString()
        })
        .catch(() => {});
    });
  }, [currentView, currentUser]);

  // --- 2. LIGHTWEIGHT DAILY UNIQUE VISITOR PING (HUMAN-ONLY + CLOUDFLARE GEO) ---
  useEffect(() => {
    if (!authResolved) return;
    try {
      const ua = navigator.userAgent || '';
      const isAutomatedCrawler =
        Boolean(navigator.webdriver) ||
        /bot|googlebot|bingbot|yandex|duckduckbot|baiduspider|slurp|crawler|spider|robot|crawling|headlesschrome|lighthouse|pagespeed|gtmetrix|discordbot|twitterbot|facebookexternalhit|bluesky|whatsapp|telegrambot|applebot|semrush|ahrefs|mj12bot|bytespider|gptbot|claudebot|perplexitybot/i.test(
          ua
        );

      const host = window.location.hostname;
      if (isAutomatedCrawler || host === 'localhost' || host === '127.0.0.1') {
        return;
      }
      if (!hasAnalyticsAndMarketingConsent(Boolean(currentUser?.id))) {
        return;
      }

      const todayKey = new Date().toISOString().split('T')[0];
      const lastPingDate = localStorage.getItem('am_last_visit_ping_date');
      const visitorId = getOrCreateVisitorId();

      if (lastPingDate !== todayKey) {
        localStorage.setItem('am_last_visit_ping_date', todayKey);
        resolveVisitorGeo().then(geo => {
          supabase
            .from('telemetry_events')
            .insert([
              {
                user_id: currentUser?.id || null,
                session_id: visitorId,
                event_type: 'app_visit',
                metadata: {
                  visitor_id: visitorId,
                  tier: userTier,
                  landing_view: currentView,
                  landing_path: window.location.pathname,
                  country: geo.country || null,
                  continent: geo.continent || null,
                  region: geo.region || null,
                  timezone: geo.timezone || null
                }
              }
            ])
            .then(() => {});
        });
      }
    } catch {
      // Non-blocking visitor ping
    }
  }, [authResolved, currentUser?.id, userTier, currentView]);

  const handleTriggerUpsell = useCallback((config: any) => {
    if (userTier === 'premium' || currentUser?.is_premium) {
      setUpsellConfig(null);
      return;
    }
    setUpsellConfig(config);
  }, [userTier, currentUser?.is_premium]);

  useEffect(() => {
    if (userTier === 'premium' || currentUser?.is_premium) {
      setUpsellConfig(null);
    }
  }, [userTier, currentUser?.is_premium]);

  // --- AUTO-CAPTURE DEEP LINKS ---
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    const creatorInviteParam = params.get('creator_invite');
    const magicPromo = params.get('promo') || params.get('code');
    const stripeConnected = params.get('stripe_connected');
    const stripeConnectError = params.get('stripe_connect_error');

    const refParam = params.get('ref') || params.get('referral') || params.get('vip');
    if (refParam && refParam.trim().toUpperCase().startsWith('VIP-')) {
      const freshRefCode = recordReferralClick(refParam);
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user && freshRefCode) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('is_premium, referral_commission_paid_at')
            .eq('id', session.user.id)
            .maybeSingle();
          if (prof && !prof.is_premium && !prof.referral_commission_paid_at) {
            await supabase
              .from('profiles')
              .update({
                referred_by_code: freshRefCode,
                referred_at: new Date().toISOString()
              })
              .eq('id', session.user.id);
          }
        }
      });
    }

    const pathDiscoverMatch = /^\/discover(?:\/|$)/i.test(pathname);
    if (pathDiscoverMatch) {
      setViewedPublicProfile(null);
      setCurrentView('discover');
    }

    const pathPublicUserMatch = pathname.match(/^\/u\/([^/?#]+)/i);
    if (pathPublicUserMatch) {
      const handle = decodeURIComponent(pathPublicUserMatch[1]).trim();
      if (handle) {
        setViewedPublicProfile({ username: handle, userId: null });
        setCurrentView('profile');
      }
    } else if (params.get('user') || params.get('uid')) {
      setViewedPublicProfile({
        username: params.get('user')?.trim() || null,
        userId: params.get('uid')?.trim() || null
      });
      setCurrentView('profile');
    }

    const pathSeriesMatch = pathname.match(/^\/series\/([^/?#]+)/i);
    const pathViewMatch = pathname.match(/^\/([a-z0-9-]+)\/?$/i);

    const seriesSlugParam =
      params.get('series') ||
      params.get('slug') ||
      (pathSeriesMatch ? decodeURIComponent(pathSeriesMatch[1]) : null);
    const chapterParam = params.get('chapter');

    if (seriesSlugParam && seriesSlugParam !== 'app') {
      const cleanSlug = seriesSlugParam.trim().toLowerCase();
      supabase
        .from('series')
        .select('*')
        .ilike('slug', cleanSlug)
        .maybeSingle()
        .then(({ data: foundSeries }) => {
          if (foundSeries) {
            const payload = chapterParam
              ? { ...foundSeries, autoOpenChapterId: chapterParam }
              : foundSeries;
            setViewedPublicProfile(null);
            setSelectedSeries(payload);
            setCurrentView('series');
          }
        });
    }

    const creatorParam = params.get('creator');
    if (creatorParam && !params.has('donation_status')) {
      sessionStorage.setItem('am_target_creator', creatorParam.trim());
      setViewedPublicProfile(null);
      setCurrentView('creators');
    }

    const rawViewParam =
      params.get('view') ||
      (pathViewMatch ? pathViewMatch[1] : null);

    if (
      rawViewParam &&
      !seriesSlugParam &&
      !pathDiscoverMatch &&
      !pathPublicUserMatch &&
      !params.get('user') &&
      !params.get('uid')
    ) {
      const lowerV = rawViewParam.toLowerCase();
      if (lowerV === 'bingobook' || lowerV === 'hype-haven') {
        sessionStorage.setItem('am_scroll_to_hype_haven', '1');
        if (lowerV === 'bingobook') sessionStorage.setItem('am_open_haven_tab', 'autographs');
        setViewedPublicProfile(null);
        setCurrentView('profile');
      } else if (['home', 'profile', ...CLEAN_VIEW_ROUTES].includes(lowerV)) {
        if (lowerV === 'profile') setViewedPublicProfile(null);
        setCurrentView(lowerV);
      }
    }

    if (creatorInviteParam) {
      const cleanInvite = creatorInviteParam.trim().toUpperCase();
      localStorage.setItem('am_pending_creator_invite', cleanInvite);
      setPendingCreatorInvite(cleanInvite);
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (stripeConnected === 'success') {
      const acctId = params.get('acct') || '';
      setStripeConnectNotice({
        status: 'success',
        accountId: acctId
      });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (stripeConnectError) {
      setStripeConnectNotice({
        status: 'error',
        message: stripeConnectError
      });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (magicPromo) {
      const cleanCode = magicPromo.trim().toUpperCase();
      if (cleanCode.startsWith('SAM-CR-')) {
        localStorage.setItem('am_pending_creator_invite', cleanCode);
        setPendingCreatorInvite(cleanCode);
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
      localStorage.setItem('auto_fill_premium_code', cleanCode);
      window.history.replaceState({}, '', window.location.pathname);

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setCurrentView('sub');
        } else {
          setShowLogin(true);
        }
      });
    } else if (params.has('v')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    window.history.replaceState(
      { view: currentView, series: selectedSeries, publicProfile: viewedPublicProfile },
      '',
      buildCrawlableUrl(currentView, selectedSeries, viewedPublicProfile)
    );

    const handlePopState = (e: PopStateEvent) => {
      isPopState.current = true;

      if (e.state && e.state.view) {
        setSelectedSeries(e.state.series || null);
        setViewedPublicProfile(e.state.publicProfile || null);
        setCurrentView(e.state.view);
        return;
      }

      const pName = window.location.pathname;
      if (/^\/discover(?:\/|$)/i.test(pName)) {
        setViewedPublicProfile(null);
        setCurrentView('discover');
        return;
      }

      const uMatch = pName.match(/^\/u\/([^/?#]+)/i);
      if (uMatch) {
        setViewedPublicProfile({ username: decodeURIComponent(uMatch[1]).trim(), userId: null });
        setCurrentView('profile');
        return;
      }

      const pMatch = pName.match(/^\/([a-z0-9-]+)\/?$/i);
      if (pMatch && CLEAN_VIEW_ROUTES.includes(pMatch[1].toLowerCase())) {
        setViewedPublicProfile(null);
        setCurrentView(pMatch[1].toLowerCase());
      } else {
        const qParams = new URLSearchParams(window.location.search);
        if (qParams.get('user') || qParams.get('uid')) {
          setViewedPublicProfile({
            username: qParams.get('user'),
            userId: qParams.get('uid')
          });
          setCurrentView('profile');
          return;
        }
        setViewedPublicProfile(null);
        const qView = qParams.get('view');
        setCurrentView(qView ? qView.toLowerCase() : 'home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isPopState.current) {
      isPopState.current = false;
    } else {
      const nextUrl = buildCrawlableUrl(currentView, selectedSeries, viewedPublicProfile);
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.pushState(
          { view: currentView, series: selectedSeries, publicProfile: viewedPublicProfile },
          '',
          nextUrl
        );
      }
    }
  }, [currentView, selectedSeries, viewedPublicProfile]);

  useEffect(() => {
    sessionStorage.setItem('currentView', currentView);
    if (selectedSeries) {
      sessionStorage.setItem('selectedSeries', JSON.stringify(selectedSeries));
    } else {
      sessionStorage.removeItem('selectedSeries');
    }
    if (currentView === 'profile' && viewedPublicProfile) {
      sessionStorage.setItem('viewedPublicProfile', JSON.stringify(viewedPublicProfile));
    } else {
      sessionStorage.removeItem('viewedPublicProfile');
    }
  }, [currentView, selectedSeries, viewedPublicProfile]);

  // --- AUTOMATIC PAGE VISIT UPSELL TRACKER ---
  useEffect(() => {
    if (!authResolved) return;

    if (userTier === 'premium' || currentUser?.is_premium) {
      setUpsellConfig(null);
      return;
    }

    if (
      ['sub', 'admin', 'ad-studio', 'settings', 'legal', 'creator-studio'].includes(currentView) ||
      showLogin ||
      Boolean(pendingCreatorInvite)
    ) {
      return;
    }

    const rawVisits = sessionStorage.getItem('am_nav_counter') || '0';
    const nextVisits = parseInt(rawVisits, 10) + 1;
    sessionStorage.setItem('am_nav_counter', nextVisits.toString());

    if (userTier === 'visitor' && nextVisits % 3 === 0) {
      setUpsellConfig({
        title: '',
        message: '',
        target: 'signup'
      });
      return;
    }

    if (userTier === 'free' && nextVisits % 7 === 0) {
      setUpsellConfig({
        title: '',
        message: '',
        target: 'sub'
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, selectedSeries?.slug, authResolved]);

  const handleIntroComplete = () => {
    localStorage.setItem('am_has_seen_intro', 'true');
    setShowIntro(false);
  };

  useEffect(() => {
    const fetchUserProfile = async (sessionUser: any) => {
      if (!sessionUser?.id || isFetchingProfile.current) return;
      isFetchingProfile.current = true;

      try {
        const fallbackName = sessionUser.user_metadata?.username || 'Reader';
        const fallbackPremium = Boolean(sessionUser.user_metadata?.is_premium);
        const fallbackAdmin = checkIsAdminUser(null, sessionUser.email);

        setCurrentUser((prev: any) => prev || {
          id: sessionUser.id,
          email: sessionUser.email,
          username: fallbackName,
          avatar_url: '',
          frame_id: 'none',
          total_hypes: 0,
          super_hypes_left: fallbackPremium ? 3 : 1,
          is_premium: fallbackPremium,
          is_admin: fallbackAdmin
        });

        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .maybeSingle();

        let resolvedUserObj: any = null;

        if (data) {
          const verifiedAdmin = checkIsAdminUser(data, sessionUser.email);
          resolvedUserObj = {
            ...data,
            email: data.email || sessionUser.email,
            is_admin: verifiedAdmin
          };
          setCurrentUser(resolvedUserObj);
          try {
            sessionStorage.setItem(
              CURRENT_USER_CACHE_KEY(sessionUser.id),
              JSON.stringify(resolvedUserObj)
            );
          } catch {}

          if (!resolvedUserObj.is_premium && !resolvedUserObj.referral_commission_paid_at) {
            const activeRef = getActiveReferralAttribution(resolvedUserObj);
            if (activeRef && activeRef.code !== resolvedUserObj.referred_by_code) {
              supabase
                .from('profiles')
                .update({
                  referred_by_code: activeRef.code,
                  referred_at: activeRef.clickedAt || new Date().toISOString(),
                  ...(resolvedUserObj.signup_referred_by ? {} : { signup_referred_by: activeRef.code })
                })
                .eq('id', sessionUser.id)
                .then(() => {});
            }
          }

          const isPro = Boolean(data.is_premium);
          setUserTier(isPro ? 'premium' : 'free');
          if (isPro) setUpsellConfig(null);
        } else {
          setUserTier(fallbackPremium ? 'premium' : 'free');
          if (fallbackPremium) setUpsellConfig(null);
          const pendingRef = getActiveReferralAttribution();
          await supabase.from('profiles').upsert([
            {
              id: sessionUser.id,
              email: sessionUser.email,
              username: fallbackName,
              is_premium: fallbackPremium,
              is_admin: fallbackAdmin,
              super_hypes_left: fallbackPremium ? 3 : 1,
              ...(pendingRef
                ? {
                    signup_referred_by: pendingRef.code,
                    referred_by_code: pendingRef.code,
                    referred_at: pendingRef.clickedAt
                  }
                : {})
            }
          ], { onConflict: 'id' });
          resolvedUserObj = {
            id: sessionUser.id,
            email: sessionUser.email,
            username: fallbackName,
            avatar_url: '',
            frame_id: 'none',
            total_hypes: 0,
            super_hypes_left: fallbackPremium ? 3 : 1,
            is_premium: fallbackPremium,
            is_admin: fallbackAdmin
          };
          setCurrentUser(resolvedUserObj);
          try {
            sessionStorage.setItem(
              CURRENT_USER_CACHE_KEY(sessionUser.id),
              JSON.stringify(resolvedUserObj)
            );
          } catch {}
        }

        const metaInvite = String(sessionUser.user_metadata?.pending_creator_invite || '').trim().toUpperCase();
        const alreadyAccepted =
          Boolean(resolvedUserObj?.creator_terms_accepted_at) ||
          Boolean(sessionUser.user_metadata?.creator_terms_accepted_at) ||
          Boolean(localStorage.getItem(`am_creator_tos_accepted_${sessionUser.id}`));

        if (metaInvite && !alreadyAccepted) {
          localStorage.setItem('am_pending_creator_invite', metaInvite);
          setPendingCreatorInvite(metaInvite);
        }

        const visitorId = getOrCreateVisitorId();
        const convKey = `am_conv_logged_${sessionUser.id}`;
        if (!localStorage.getItem(convKey)) {
          localStorage.setItem(convKey, 'true');
          resolveVisitorGeo().then(geo => {
            supabase
              .from('telemetry_events')
              .insert([
                {
                  user_id: sessionUser.id,
                  session_id: visitorId,
                  event_type: 'visitor_converted_signup',
                  metadata: {
                    visitor_id: visitorId,
                    email: sessionUser.email,
                    country: geo.country || null,
                    continent: geo.continent || null,
                    timezone: geo.timezone || null
                  }
                }
              ])
              .then(() => {});
          });
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
      } finally {
        isFetchingProfile.current = false;
        setAuthResolved(true);
      }
    };

    const checkSessionAndFetch = () => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          fetchUserProfile(session.user);
        } else {
          setCurrentUser(null);
          setUserTier('visitor');
          setAuthResolved(true);
        }
      });
    };

    checkSessionAndFetch();

    const handleProfileUpdate = (e: any) => {
      if (e.detail) {
        setCurrentUser((prev: any) => {
          const next = {
            ...prev,
            frame_id: e.detail.avatar_frame_id,
            avatar_frame_id: e.detail.avatar_frame_id,
            avatar_url: e.detail.avatar_url
          };
          if (next?.id) {
            try {
              sessionStorage.setItem(CURRENT_USER_CACHE_KEY(next.id), JSON.stringify(next));
            } catch {}
          }
          return next;
        });
      } else {
        setTimeout(() => {
          checkSessionAndFetch();
        }, 50);
      }
    };

    const handleInstantLogout = () => {
      setCurrentUser(null);
      setUserTier('visitor');
      setAuthResolved(true);
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);
    window.addEventListener('instantLogout', handleInstantLogout);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setShowPasswordReset(true);
      }
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setUserTier('visitor');
        setAuthResolved(true);
      } else if (session?.user) {
        const user = session.user;
        setShowLogin(false);
        setTimeout(() => {
          fetchUserProfile(user);
        }, 0);
      } else if (event === 'INITIAL_SESSION' && !session) {
        setCurrentUser(null);
        setUserTier('visitor');
        setAuthResolved(true);
      }
    });

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('profileUpdated', handleProfileUpdate);
      window.removeEventListener('instantLogout', handleInstantLogout);
    };
  }, []);

  // --- NATIVE 1-CLICK PWA INSTALL CONTROLLER ---
  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && Boolean((navigator as any).standalone)) ||
      document.referrer.includes('android-app://');

    if (isStandalone) {
      localStorage.setItem('am_pwa_installed', 'true');
      setIsAppInstalled(true);
      setShowInstallPrompt(false);
      setShowIosPrompt(false);
      return;
    }

    if ('getInstalledRelatedApps' in navigator) {
      (navigator as any).getInstalledRelatedApps().then((apps: any[]) => {
        if (Array.isArray(apps) && apps.length > 0) {
          localStorage.setItem('am_pwa_installed', 'true');
          setIsAppInstalled(true);
          setShowInstallPrompt(false);
        }
      }).catch(() => {});
    }

    const checkCooldown = (key: string) => {
      const val = localStorage.getItem(key);
      if (!val) return false;
      if (val === 'true') {
        localStorage.removeItem(key);
        return false;
      }
      const time = Number(val);
      if (isNaN(time)) return false;
      return Date.now() - time < 24 * 60 * 60 * 1000;
    };

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(userAgent);
    setIsIOSDevice(isIOS);

    if (isIOS) {
      if (!checkCooldown('am_ios_prompt_dismissed') && localStorage.getItem('am_pwa_installed') !== 'true') {
        const timer = setTimeout(() => setShowIosPrompt(true), 2000);
        return () => clearTimeout(timer);
      }
      return;
    }

    if ((window as any).deferredPrompt) {
      localStorage.removeItem('am_pwa_installed');
      setIsAppInstalled(false);
      setDeferredPrompt((window as any).deferredPrompt);
      if (!checkCooldown('am_install_prompt_dismissed')) {
        setShowInstallPrompt(true);
      }
    }

    const handleBeforeInstall = (e: any) => {
      e.preventDefault?.();
      localStorage.removeItem('am_pwa_installed');
      setIsAppInstalled(false);
      (window as any).deferredPrompt = e;
      setDeferredPrompt(e);
      if (!checkCooldown('am_install_prompt_dismissed')) {
        setShowInstallPrompt(true);
      }
    };

    const handlePwaReady = () => {
      if ((window as any).deferredPrompt) {
        localStorage.removeItem('am_pwa_installed');
        setIsAppInstalled(false);
        setDeferredPrompt((window as any).deferredPrompt);
        if (!checkCooldown('am_install_prompt_dismissed')) {
          setShowInstallPrompt(true);
        }
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('pwa-install-ready', handlePwaReady);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('pwa-install-ready', handlePwaReady);
    };
  }, []);

  useEffect(() => {
    const handleAppInstalled = () => {
      localStorage.setItem('am_pwa_installed', 'true');
      setIsAppInstalled(true);
      setShowInstallPrompt(false);
      setShowIosPrompt(false);
      setDesktopShowHelp(false);
      setDeferredPrompt(null);
      (window as any).deferredPrompt = null;
    };

    const displayModeQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        handleAppInstalled();
      }
    };

    window.addEventListener('appinstalled', handleAppInstalled);
    displayModeQuery.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
      displayModeQuery.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOSDevice) {
      setShowIosPrompt(true);
      setShowInstallPrompt(false);
      return;
    }

    const activePrompt = deferredPrompt || (window as any).deferredPrompt;

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const { outcome } = await activePrompt.userChoice;
        if (outcome === 'accepted') {
          localStorage.setItem('am_pwa_installed', 'true');
          setIsAppInstalled(true);
          setShowInstallPrompt(false);
          setDesktopShowHelp(false);
          setDeferredPrompt(null);
          (window as any).deferredPrompt = null;
        }
      } catch (err) {
        console.error('Install prompt error:', err);
      }
    } else {
      setDesktopShowHelp(prev => !prev);
    }
  };

  const dismissInstallPrompt = () => {
    setShowInstallPrompt(false);
    setDesktopShowHelp(false);
    localStorage.setItem('am_install_prompt_dismissed', Date.now().toString());
  };

  const dismissIosPrompt = () => {
    setShowIosPrompt(false);
    localStorage.setItem('am_ios_prompt_dismissed', Date.now().toString());
  };

  const handleNavigate = useCallback((data: any) => {
    if (data.action === 'login' || data.action === 'signup') {
      setShowLogin(true);
      return;
    }
    if (data.action === 'public-profile') {
      const target = {
        username: data.username ? String(data.username).trim() : null,
        userId: data.userId ? String(data.userId).trim() : null
      };
      try {
        sessionStorage.setItem('currentView', 'profile');
        sessionStorage.setItem('viewedPublicProfile', JSON.stringify(target));
        sessionStorage.removeItem('selectedSeries');
      } catch {}
      setViewedPublicProfile(target);
      setCurrentView('profile');
      return;
    }
    if (data.action === 'bingobook' || data.action === 'hype-haven') {
      try {
        sessionStorage.setItem('currentView', 'profile');
        sessionStorage.removeItem('viewedPublicProfile');
        sessionStorage.setItem('am_scroll_to_hype_haven', '1');
        if (data.action === 'bingobook') {
          sessionStorage.setItem('am_open_haven_tab', 'autographs');
        }
        sessionStorage.removeItem('selectedSeries');
      } catch {}
      setViewedPublicProfile(null);
      setCurrentView('profile');
      return;
    }
    if (data.action === 'discover') {
      try {
        sessionStorage.setItem('currentView', 'discover');
        sessionStorage.removeItem('selectedSeries');
        sessionStorage.removeItem('viewedPublicProfile');
      } catch {}
      if (window.location.pathname !== '/discover') {
        window.history.pushState({ view: 'discover' }, '', '/discover');
      }
      setViewedPublicProfile(null);
      setCurrentView('discover');
      return;
    }
    if (data.action && data.action !== 'series') {
      try {
        sessionStorage.setItem('currentView', data.action);
        sessionStorage.removeItem('selectedSeries');
        sessionStorage.removeItem('viewedPublicProfile');
      } catch {}
      setViewedPublicProfile(null);
      setCurrentView(data.action);
      return;
    }
    try {
      sessionStorage.setItem('currentView', 'series');
      sessionStorage.setItem('selectedSeries', JSON.stringify(data));
      sessionStorage.removeItem('viewedPublicProfile');
    } catch {}
    setViewedPublicProfile(null);
    setSelectedSeries(data);
    setCurrentView('series');
  }, []);

  return (
    <HypeEconomyProvider>
      {showIntro && <SplashIntro onComplete={handleIntroComplete} />}

      <style>
        {`
          @keyframes fade-out { 0% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; } }
          .animate-fade-out { animation: fade-out 3s forwards; }
          
          @keyframes hype-pulse-glow {
            0%, 100% { filter: drop-shadow(0 0 15px rgba(254,154,0,0.6)); transform: scale(1); }
            50% { filter: drop-shadow(0 0 35px rgba(254,154,0,1)); transform: scale(1.06); }
          }
          .animate-hype-glow { animation: hype-pulse-glow 2s ease-in-out infinite; }

          html, body { font-family: 'Plus Jakarta Sans', sans-serif; overscroll-behavior-y: none; -webkit-overflow-scrolling: touch; background-color: #000000; }
          h1, h2, h3, h4, h5, h6, .font-black { font-family: 'Unbounded', sans-serif !important; font-style: italic !important; letter-spacing: -0.03em !important; }
          .tracking-widest { letter-spacing: 0.15em !important; font-style: normal !important; font-family: 'Plus Jakarta Sans', sans-serif !important; font-weight: 800; }
          .no-scrollbar::-webkit-scrollbar { display: none; }
          .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
          .card-perspective { perspective: 1000px; }
          .card-flipper { transition: transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275); transform-style: preserve-3d; }
          .card-flipper.is-flipped { transform: rotateY(180deg); }
          .card-face { -webkit-backface-visibility: hidden; backface-visibility: hidden; }
          .card-back { transform: rotateY(180deg); }
          #main-app-container > div { background-color: transparent !important; }
          .z-\\[-1\\].bg-black.fixed.inset-0 { display: none !important; }
        `}
      </style>

      {/* SVG Color Filter */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <filter id="hype-flame-color" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0.004  0      0      0.996  0
              0      0.396  0      0.604  0
              0      0      1      0      0
              0      0      0      1      0"
          />
        </filter>
      </svg>

      <div className="fixed inset-0 z-0 bg-black pointer-events-none">
        <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20narrow.png" alt="Manga Collage" className="w-full h-full object-cover md:hidden opacity-100" />
        <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20Backdrop%20wide.png" alt="Manga Collage" className="hidden md:block w-full h-full object-cover opacity-100" />
        <div className="absolute inset-x-0 top-0 h-48 sm:h-64 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-48 sm:h-64 bg-gradient-to-t from-black/90 via-black/60 to-transparent pointer-events-none" />
      </div>

      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />}
      <ShareModal isOpen={showGlobalShareModal} onClose={() => setShowGlobalShareModal(false)} currentUser={currentUser} series={null} />

      <CreatorOnboardingModal
        isOpen={
          !showLogin &&
          (Boolean(pendingCreatorInvite) ||
            (currentView === 'creator-studio' &&
              Boolean(currentUser) &&
              !isUserAdmin &&
              !hasAcceptedCreatorTerms(currentUser)))
        }
        currentUser={currentUser}
        inviteCode={pendingCreatorInvite}
        onRequireLogin={() => setShowLogin(true)}
        onCancel={() => {
          setPendingCreatorInvite(null);
          localStorage.removeItem('am_pending_creator_invite');
          if (currentView === 'creator-studio') setCurrentView('home');
        }}
        onSuccess={(updatedProfile: any) => {
          setCurrentUser(updatedProfile);
          setUserTier('premium');
          setPendingCreatorInvite(null);
          localStorage.removeItem('am_pending_creator_invite');
          setCurrentView('creator-studio');
        }}
      />

      {stripeConnectNotice && (
        <div className="fixed inset-0 z-[7500] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in" onClick={() => setStripeConnectNotice(null)}>
          <div className="bg-zinc-950 border-2 border-[#fe9a00] p-8 rounded-3xl w-full max-w-md flex flex-col items-center text-center shadow-[0_0_50px_rgba(254,154,0,0.25)] relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setStripeConnectNotice(null)} className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"><X className="w-5 h-5" /></button>
            {stripeConnectNotice.status === 'success' ? (
              <>
                <div className="w-20 h-20 bg-emerald-500/20 border-2 border-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                </div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                  Stripe Connected!
                </h2>
                <p className="text-zinc-300 text-xs sm:text-sm font-bold leading-relaxed mb-4">
                  Your creator payout account is now linked to Saturday AM Manga Hype! You are ready to receive <span className="text-[#fe9a00]">Creator Tips & Fan Mail</span> directly from fans.
                </p>
                {stripeConnectNotice.accountId && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 mb-6 text-[11px] font-mono text-[#fe9a00]">
                    Connected ID: {stripeConnectNotice.accountId}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="w-20 h-20 bg-red-500/20 border-2 border-red-500 rounded-full flex items-center justify-center mb-6">
                  <AlertTriangle className="w-10 h-10 text-red-500" />
                </div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                  Connection Incomplete
                </h2>
                <p className="text-zinc-400 text-xs font-bold leading-relaxed mb-6">
                  {stripeConnectNotice.message || 'We could not finish linking your Stripe account. Please try the onboarding link again or contact Saturday AM support.'}
                </p>
              </>
            )}
            <button
              onClick={() => setStripeConnectNotice(null)}
              className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3.5 rounded-xl hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer"
            >
              Continue to Saturday AM
            </button>
          </div>
        </div>
      )}

      {showPasswordReset && (
        <div className="fixed inset-0 z-[6000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl w-full max-w-sm flex flex-col shadow-2xl relative">
            <button onClick={() => setShowPasswordReset(false)} className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors cursor-pointer"><X className="w-5 h-5" /></button>
            <h2 className="text-2xl font-black italic uppercase text-[#fe9a00] mb-2">New Password</h2>
            <p className="text-xs text-zinc-400 font-bold mb-6">Enter your new password below.</p>
            <input type="password" placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full bg-black border border-zinc-700 text-white px-4 py-3 rounded-lg mb-4 focus:border-[#fe9a00] outline-none font-bold" />
            <button onClick={async () => { const { error } = await supabase.auth.updateUser({ password: newPassword }); if (!error) { alert('Password updated successfully!'); setShowPasswordReset(false); setNewPassword(''); } else { alert(error.message); } }} className="w-full bg-[#fe9a00] text-black font-black uppercase tracking-widest py-3 rounded-lg hover:bg-white transition-colors shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer">Save Password</button>
          </div>
        </div>
      )}

      {upsellConfig && !showLogin && userTier !== 'premium' && !currentUser?.is_premium && (
        <PromoModal
          userTier={userTier}
          forceMode={upsellConfig.target === 'signup' || userTier === 'visitor' ? 'visitor' : 'premium'}
          customTitle={upsellConfig.title || undefined}
          customMessage={upsellConfig.message || undefined}
          onClose={() => setUpsellConfig(null)}
          onAction={(code?: string) => {
            if (code) localStorage.setItem('auto_fill_premium_code', code);
            const isSignup = upsellConfig.target === 'signup' || userTier === 'visitor';
            setUpsellConfig(null);
            if (isSignup) {
              setShowLogin(true);
            } else {
              handleNavigate({ action: 'sub' });
            }
          }}
        />
      )}

      <HamburgerMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onNavigate={handleNavigate}
        onOpenFlexCard={() => setIsFlexCardOpen(true)}
        userTier={userTier}
        onUpsell={handleTriggerUpsell}
        currentUser={currentUser}
        canInstall={!isAppInstalled && (Boolean(deferredPrompt) || isIOSDevice)}
        onInstall={handleInstallClick}
        onLoginClick={() => setShowLogin(true)}
        onShareClick={() => setShowGlobalShareModal(true)}
      />

      {isFlexCardOpen && (
        <Suspense fallback={null}>
          <GlobalFlexCard isOpen={isFlexCardOpen} onClose={() => setIsFlexCardOpen(false)} onNavigate={handleNavigate} />
        </Suspense>
      )}

      <AppErrorBoundary>
        <ReferralTrialBanner
          currentUser={currentUser}
          currentView={currentView}
          onManageClick={() => setCurrentView('settings')}
        />
        <Suspense fallback={
          <div className="min-h-[100dvh] bg-transparent flex flex-col items-center justify-center gap-4 pb-20">
            <div className="relative flex items-center justify-center animate-hype-glow">
              <img
                src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/other%20icons/Hype%20flame.png"
                alt="Saturday AM Loading"
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                style={{ filter: 'url(#hype-flame-color)' }}
              />
            </div>
          </div>
        }>
          <div id="main-app-container" className="relative z-10 min-h-screen w-full bg-transparent">
            {currentView === 'home' && (<HomePage userTier={userTier} currentUser={currentUser} onNavigate={handleNavigate} onAdminAccess={() => setCurrentView('admin')} onLoginClick={() => setShowLogin(true)} onMenuToggle={() => setIsMenuOpen(true)} />)}
            {currentView === 'series' && (<SeriesDetailPage userTier={userTier} series={selectedSeries} onBack={() => { setCurrentView('home'); setSelectedSeries(null); }} onLoginClick={() => setShowLogin(true)} onNavigate={handleNavigate} onUpsell={handleTriggerUpsell} />)}
            {currentView === 'admin' && (
              !authResolved ? (
                <div className="min-h-screen bg-black flex items-center justify-center text-[#fe9a00] font-black uppercase tracking-widest text-xs">Verifying Command Center Access...</div>
              ) : isUserAdmin ? (
                <AdminDashboard onBack={() => setCurrentView('home')} Dropzone={Dropzone} ThumbnailCropperModal={ThumbnailCropperModal} />
              ) : (
                <div className="min-h-screen bg-black/95 text-white flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center mb-5">
                    <ShieldAlert className="w-8 h-8 text-red-500" />
                  </div>
                  <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-2">
                    Admin Access Required
                  </h2>
                  <p className="text-xs text-zinc-400 font-bold max-w-sm mb-6 leading-relaxed">
                    Please sign in with an authorized Saturday AM administrator account to access the AM Command Center.
                  </p>
                  <div className="flex items-center gap-3">
                    {!currentUser && (
                      <button
                        onClick={() => setShowLogin(true)}
                        className="px-6 py-3 bg-[#fe9a00] text-black font-black uppercase tracking-widest text-xs rounded-xl hover:bg-white transition-colors cursor-pointer"
                      >
                        Sign In
                      </button>
                    )}
                    <button
                      onClick={() => setCurrentView('home')}
                      className="px-6 py-3 bg-zinc-900 border border-zinc-700 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:border-white transition-colors cursor-pointer"
                    >
                      Return Home
                    </button>
                  </div>
                </div>
              )
            )}
            {currentView === 'profile' && (
              <UserProfile
                userTier={userTier}
                currentUser={currentUser}
                viewedUsername={viewedPublicProfile?.username || null}
                viewedUserId={viewedPublicProfile?.userId || null}
                onBack={() => {
                  setViewedPublicProfile(null);
                  setCurrentView('home');
                }}
                onNavigate={handleNavigate}
                onLoginClick={() => setShowLogin(true)}
                onUpsell={handleTriggerUpsell}
              />
            )}
            {currentView === 'sub' && (<SubscriptionPage userTier={userTier} onBack={() => setCurrentView('home')} onLoginClick={() => setShowLogin(true)} onNavigate={handleNavigate} />)}
            {currentView === 'leaderboard' && (<Leaderboard userTier={userTier} currentUser={currentUser} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'settings' && (<SettingsPage userTier={userTier} onNavigate={handleNavigate} onLoginClick={() => setShowLogin(true)} onBack={() => setCurrentView('home')} onSignOut={() => { setCurrentView('home'); }} />)}
            {currentView === 'news' && (<AMNewsPage onBack={() => setCurrentView('home')} />)}
            {currentView === 'faves' && (<Favorites userTier={userTier} setActiveTab={setCurrentView} onNavigate={handleNavigate} />)}
            {currentView === 'browse' && (<Browse userTier={userTier} onNavigate={handleNavigate} />)}
            {currentView === 'discover' && (
              <GlobalMangaListView
                userTier={userTier}
                onNavigate={handleNavigate}
                standaloneRoute={true}
              />
            )}
            {currentView === 'creators' && (<CreatorsPage userTier={userTier} currentUser={currentUser} onNavigate={handleNavigate} onLoginClick={() => setShowLogin(true)} />)}
            {currentView === 'creator-studio' && (<CreatorStudio currentUser={currentUser} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'shop' && (<Shop userTier={userTier} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'legal' && (<LegalPages onBack={() => setCurrentView('home')} />)}
            {currentView === 'characters' && (<CharacterRoster currentUser={currentUser} onBack={() => setCurrentView('home')} onNavigate={handleNavigate} />)}
            {currentView === 'ad-studio' && (
              ['rayme3000@gmail.com', 'publisher@saturday-am.com', 'dbillups1632@gmail.com'].includes(
                String(currentUser?.email || '').trim().toLowerCase()
              ) ? (
                <ShopifyAssetGen isStandalonePortal={true} onExitStandalone={() => setCurrentView('home')} />
              ) : (
                <div className="min-h-screen bg-black/95 text-white flex flex-col items-center justify-center p-6 text-center">
                  <ShieldAlert className="w-10 h-10 text-red-500 mb-4" />
                  <h2 className="text-2xl font-black italic uppercase text-white mb-4">Authorized Admin Access Required</h2>
                  <button onClick={() => setCurrentView('home')} className="px-6 py-3 bg-[#fe9a00] text-black font-black uppercase text-xs rounded-xl cursor-pointer">Return Home</button>
                </div>
              )
            )}
          </div>
        </Suspense>
      </AppErrorBoundary>

      {!['settings', 'admin', 'ad-studio', 'sub'].includes(currentView) && (
        <>
          <FloatingPillNav
            currentView={currentView}
            onNavigate={handleNavigate}
            currentUser={currentUser}
            userTier={userTier}
            onOpenFlexCard={() => setIsFlexCardOpen(true)}
            onUpsell={handleTriggerUpsell}
          />
          <PrizeNotificationDot currentUser={currentUser} currentView={currentView} onNavigate={handleNavigate} />
        </>
      )}

      {!['admin', 'ad-studio', 'sub', 'settings', 'legal'].includes(currentView) && currentUser && userTier !== 'visitor' && (
        <GlobalHypeTracker currentUser={currentUser} />
      )}

      {!['home', 'settings', 'admin', 'ad-studio', 'sub', 'shop', 'legal'].includes(currentView) && (
        <button
          onClick={() => setIsMenuOpen(true)}
          className="fixed top-4 sm:top-6 right-4 sm:right-6 z-[150] p-3 bg-black/60 backdrop-blur-md border border-zinc-800 rounded-full text-white hover:text-[#fe9a00] hover:border-[#fe9a00] shadow-lg transition-all group cursor-pointer"
          aria-label="Open Menu"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform" />
        </button>
      )}

      {showInstallPrompt && !isAppInstalled && !showIosPrompt && currentView !== 'admin' && currentView !== 'ad-studio' && (
        <div className="fixed top-3 sm:top-5 left-1/2 -translate-x-1/2 w-[90%] max-w-sm z-[6000] bg-zinc-950/95 border border-[#fe9a00]/70 p-2.5 sm:p-3 rounded-xl shadow-[0_10px_35px_rgba(0,0,0,0.9)] flex flex-col gap-2 animate-fade-in backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-black rounded-lg border border-zinc-700 p-0.5 flex items-center justify-center shrink-0">
                <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png" className="w-full h-full object-contain" alt="Logo" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-white font-black italic uppercase text-[11px] sm:text-xs tracking-wider leading-tight truncate">Saturday AM</span>
                <span className="text-[#fe9a00] text-[9px] font-bold tracking-tight mt-0.5 truncate">For the best experience, install the app</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleInstallClick}
                className="bg-[#fe9a00] hover:bg-white text-black px-3 py-1.5 rounded-lg font-black uppercase text-[9px] tracking-wider transition-all shadow-[0_0_10px_rgba(254,154,0,0.3)] cursor-pointer flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Install
              </button>
              <button
                onClick={dismissInstallPrompt}
                className="p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {desktopShowHelp && (
            <div className="bg-black/70 border border-zinc-800 p-2 rounded-lg text-[9px] text-zinc-400 font-bold leading-relaxed animate-fade-in flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#fe9a00] shrink-0 mt-0.5" />
              <span>
                Look for the <strong className="text-white">Install icon</strong> in your browser's address bar or click Chrome menu (<strong className="text-white">⋮</strong>) &gt; <strong className="text-white">Install Saturday AM</strong>.
              </span>
            </div>
          )}
        </div>
      )}

      {showIosPrompt && !isAppInstalled && currentView !== 'admin' && currentView !== 'ad-studio' && (
        <div className="fixed bottom-0 left-0 w-full z-[6000] bg-zinc-950 border-t border-zinc-800 p-4 sm:p-5 shadow-[0_-10px_40px_rgba(0,0,0,0.8)] flex flex-col gap-3 animate-fade-in-up pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-black rounded-lg border border-zinc-700 p-1 flex items-center justify-center shadow-inner shrink-0">
                <img src="https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/logos/saturdayam%20LOGO%20cleaned%20ToBeVectored%20foot.png" className="w-full h-full object-contain" alt="Logo" />
              </div>
              <div className="flex flex-col">
                <span className="text-white font-black italic uppercase text-xs tracking-wider leading-tight">Install App</span>
                <span className="text-[#fe9a00] text-[9px] font-bold mt-0.5 leading-snug">For the best experience, install the app</span>
              </div>
            </div>
            <button onClick={dismissIosPrompt} className="p-1.5 text-zinc-500 hover:text-white bg-zinc-900 rounded-full transition-colors cursor-pointer shrink-0"><X className="w-3.5 h-3.5" /></button>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 flex flex-col gap-2">
            <p className="text-[11px] text-zinc-300 font-bold flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-[#fe9a00] text-black flex items-center justify-center text-[9px] font-black shrink-0">1</span>Tap the <Share className="w-3.5 h-3.5 text-[#fe9a00] mx-0.5 shrink-0" /> icon in your Safari menu bar</p>
            <p className="text-[11px] text-zinc-300 font-bold flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-[#fe9a00] text-black flex items-center justify-center text-[9px] font-black shrink-0">2</span>Scroll down and select <strong className="text-white">"Add to Home Screen"</strong></p>
          </div>
        </div>
      )}

      <GlobalPrivacyConsentBanner onOpenLegal={() => setCurrentView('legal')} />
      <ScrollToTopButton />
    </HypeEconomyProvider>
  );
}