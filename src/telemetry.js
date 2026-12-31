// Privacy-first, zero-cookie telemetry (GoatCounter).
// Sends directly to https://<code >.goatcounter.com/count with no external JS.
// Never sends personal data, never sets cookies, never runs on localhost,
// and respects Do Not Track / Global Privacy Control.

const RAW = (import.meta.env.VITE_GOATCOUNTER ?? 'binhex').trim();
const CODE = RAW.toLowerCase() === 'off' ? '' : RAW;
const VALID = /^[a-z0-9-]+$/i.test(CODE);

function enabled() {
  if (!VALID || import.meta.env.DEV) return false;
  const host = location.hostname;
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return false;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return false;
  return true;
}

export function track(path, title = '') {
  if (!enabled()) return;
  try {
    const params = { p: path, t: title || path, rnd: Math.random().toString(36).slice(2) };
    if (path.startsWith('/event/')) params.e = 'true';
    const q = new URLSearchParams(params);
    fetch(`https://${CODE}.goatcounter.com/count?${q}`, {
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

// One anonymous ping when someone opens the game.
track('/play', 'The Thirteenth Toll');
