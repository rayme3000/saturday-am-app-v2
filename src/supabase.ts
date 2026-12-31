import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Synchronously reads the active Supabase session user from localStorage on Frame 0 (0ms),
 * eliminating the 200-500ms async auth waterfall on cold page loads & refreshes.
 */
export const getSyncAuthUserFromStorage = (): { id: string; email?: string; user_metadata?: any } | null => {
  if (typeof window === 'undefined') return null;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const user = parsed?.user || parsed?.currentSession?.user || null;
        if (user?.id) return user;
      }
    }
  } catch {
    // ignore storage parse errors
  }
  return null;
};

export const getOrCreatePersistentVisitorId = (): string => {
  try {
    if (localStorage.getItem('am_age_gate_blocked_until')) return 'vis_restricted';
    const consent = localStorage.getItem('am_privacy_consent_v1');
    const hasAuthToken = Boolean(getSyncAuthUserFromStorage());
    if (consent !== 'accepted' && !hasAuthToken) {
      let ephem = sessionStorage.getItem('am_ephemeral_vid');
      if (!ephem) {
        ephem =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? `ephem_${crypto.randomUUID()}`
            : `ephem_${Date.now()}`;
        sessionStorage.setItem('am_ephemeral_vid', ephem);
      }
      return ephem;
    }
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

// --- GLOBAL TELEMETRY TRACKER ---
export const trackTelemetry = async (eventType: string, metadata: any = {}) => {
  try {
    const syncUser = getSyncAuthUserFromStorage();
    let userId: string | null = syncUser?.id || null;
    if (!userId) {
      const { data: sessionData } = await supabase.auth.getSession();
      userId = sessionData?.session?.user?.id || null;
    }
    const visitorId = getOrCreatePersistentVisitorId();

    let sessionId = sessionStorage.getItem('am_session_id');
    if (!sessionId) {
      sessionId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      sessionStorage.setItem('am_session_id', sessionId);
    }

    const enrichedMetadata = {
      ...(metadata && typeof metadata === 'object' ? metadata : {}),
      visitor_id: metadata?.visitor_id || visitorId
    };

    await supabase.from('telemetry_events').insert([
      {
        event_type: eventType,
        user_id: userId,
        session_id: sessionId,
        metadata: enrichedMetadata
      }
    ]);
  } catch {
    // non-blocking telemetry
  }
};