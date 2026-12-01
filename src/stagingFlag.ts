// Staging-only feature gate: keeps production (www.mangahype.com) untouched until explicit promotion
export const isStagingEnvironment = (): boolean => {
  if (import.meta.env.VITE_ENABLE_STAGING_FEATURES === 'true') return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (params.get('staging') === '1') {
    try { sessionStorage.setItem('am_staging_preview', '1'); } catch {}
    return true;
  }
  try {
    if (sessionStorage.getItem('am_staging_preview') === '1') return true;
  } catch {}
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('staging') ||
    host.endsWith('.pages.dev')
  );
};