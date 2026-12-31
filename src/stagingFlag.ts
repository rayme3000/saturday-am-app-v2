export const isStagingEnvironment = (): boolean => {
  if (import.meta.env.VITE_ENABLE_STAGING_FEATURES === 'true') return true;
  if (typeof window === 'undefined') return false;

  const host = window.location.hostname.toLowerCase();

  // Strictly lock live public domains to Production mode
  if (host === 'www.mangahype.com' || host === 'mangahype.com') {
    return false;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('staging') === '1') {
    try {
      sessionStorage.setItem('am_staging_preview', '1');
    } catch {}
    return true;
  }

  try {
    if (sessionStorage.getItem('am_staging_preview') === '1') return true;
  } catch {}

  // Treat localhost and Cloudflare Pages preview/staging domains (*.pages.dev) as Staging
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('staging') ||
    host.endsWith('.pages.dev')
  );
};