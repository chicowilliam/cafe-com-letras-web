const preferenceKey = 'cafe-analytics-consent';
const denied = {
  analytics_storage: 'denied', ad_storage: 'denied',
  ad_user_data: 'denied', ad_personalization: 'denied',
};
const aiDomains = new Map([
  ['chatgpt.com', 'chatgpt'], ['chat.openai.com', 'chatgpt'],
  ['perplexity.ai', 'perplexity'], ['copilot.microsoft.com', 'copilot'],
  ['gemini.google.com', 'gemini'], ['claude.ai', 'claude'],
]);
const socials = new Map([
  ['instagram.com', 'instagram'], ['facebook.com', 'facebook'],
  ['youtube.com', 'youtube'], ['youtu.be', 'youtube'], ['tiktok.com', 'tiktok'],
  ['linkedin.com', 'linkedin'], ['soundcloud.com', 'soundcloud'], ['mixcloud.com', 'mixcloud'],
]);
const cleanHost = (url: URL) => url.hostname.replace(/^(www|m)\./, '');

export function initAnalytics(dialog: HTMLDialogElement) {
  const id = dialog.dataset.ga4 ?? '';
  const controls = dialog.querySelector<HTMLElement>('[data-analytics-controls]');
  const gaEnabled = /^G-[A-Z0-9]+$/.test(id);
  const rumEnabled = dialog.dataset.webAnalytics === 'enabled';
  if ((!gaEnabled && !rumEnabled) || !controls) return;

  const allow = controls.querySelector<HTMLButtonElement>('[data-analytics-allow]')!;
  const status = controls.querySelector<HTMLElement>('[data-analytics-status]')!;
  const layer: unknown[] = [];
  const optOut = `ga-disable-${id}`;
  let active = false;
  let initialized = false;
  let beacon: HTMLScriptElement | undefined;
  let pendingBeacon: AbortController | undefined;

  async function loadBeacon() {
    if (!rumEnabled || beacon || pendingBeacon || document.querySelector('script[data-cf-beacon]')) return;
    const request = new AbortController();
    pendingBeacon = request;
    try {
      const response = await fetch('/api/web-analytics', { signal: request.signal });
      if (!response.ok || response.status === 204 || pendingBeacon !== request) return;
      const { token } = await response.json();
      if (!active || request.signal.aborted || typeof token !== 'string' || !/^[a-f0-9]{32}$/i.test(token)) return;
      if (document.querySelector('script[data-cf-beacon]')) return;
      beacon = document.createElement('script');
      beacon.type = 'module';
      beacon.async = true;
      beacon.referrerPolicy = 'no-referrer';
      beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      beacon.dataset.cfBeacon = JSON.stringify({ token });
      document.head.append(beacon);
    } catch {
      // A medição opcional não interfere na navegação.
    } finally {
      if (pendingBeacon === request) pendingBeacon = undefined;
    }
  }

  const current = new URL(location.href);
  const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]');
  const page = new URL(canonical?.href ?? '/', current.origin);
  page.search = '';
  page.hash = '';
  const referrer = document.referrer ? new URL(document.referrer) : undefined;
  const host = referrer ? cleanHost(referrer) : '';
  const tagged = aiDomains.get(current.searchParams.get('utm_source')?.toLowerCase() ?? '');
  const ai = tagged ?? aiDomains.get(host);
  const medium = current.searchParams.get('utm_medium');
  const referredSource = aiDomains.get(host) ?? (/^google\.(?:com|com\.br|[a-z]{2})$/.test(host) ? 'google' : socials.get(host));
  const source = ai ?? referredSource;
  if (ai) {
    page.searchParams.set('utm_source', ai);
    page.searchParams.set('utm_medium', medium === 'organic' ? 'organic' : 'referral');
  }
  const context = {
    page_location: page.href,
    page_referrer: referrer && referredSource ? referrer.origin + '/' : '',
    page_title: 'Café com Letras',
    ...(source && { traffic_source: source }),
    ...(ai && { ai_source: ai }),
  };

  function tag(..._args: unknown[]) { layer.push(arguments); }

  function send(name: string, details: Record<string, string> = {}) {
    if (active && gaEnabled) tag('event', name, { ...context, ...details, send_to: id });
  }

  function setPreference(allowed: boolean) {
    const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
    allow.disabled = gpc;
    const consent = allowed && !gpc;
    status.textContent = gpc ? 'Métricas desativadas pelo Global Privacy Control.' :
      consent ? 'Métricas permitidas.' : 'Métricas desativadas.';
    if (gaEnabled) Reflect.set(window, optOut, !consent);
    if (consent === active) return;
    active = consent;
    if (!consent) {
      if (initialized) tag('consent', 'update', denied);
      pendingBeacon?.abort();
      pendingBeacon = undefined;
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.trim().split('=')[0];
        if (!name || !/^_ga(?:_[A-Z0-9]+)?$/.test(name)) continue;
        document.cookie = name + '=; Max-Age=0; Path=/; Secure';
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; Domain=' + location.hostname;
      }
      // O recarregamento encerra os listeners do beacon.
      if (beacon) location.reload();
      return;
    }

    void loadBeacon();
    if (!gaEnabled) return;
    const granted = { ...denied, analytics_storage: 'granted' };
    if (initialized) {
      tag('consent', 'update', granted);
      return;
    }
    initialized = true;
    Reflect.set(window, 'dataLayer', layer);
    tag('consent', 'default', denied);
    tag('consent', 'update', granted);
    tag('js', new Date());
    tag('config', id, {
      ...context, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    });
    send('page_view');
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  function restorePreference() {
    try { setPreference(localStorage.getItem(preferenceKey) === 'allow'); }
    catch { setPreference(false); }
  }

  function choose(allowed: boolean) {
    try { localStorage.setItem(preferenceKey, allowed ? 'allow' : 'deny'); } catch { /* Página atual. */ }
    setPreference(allowed);
  }

  function trackClick(event: MouseEvent) {
    if (!active || (event.type === 'auxclick' && event.button !== 1) || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    const host = cleanHost(url);
    if (url.origin === current.origin) {
      if (/^\/(?:gastronomia|(?:liberdade\/)?cardapio(?:digital)?|carta-de-vinhos)(?:\/|$)/.test(url.pathname)) send('menu_click');
      else if (/^\/programacao(?:\/|$)/.test(url.pathname)) send('schedule_click');
    } else if (url.protocol === 'https:') {
      if (host === 'reservation.getin.app') send('getin_click');
      else if (['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(host)) send('whatsapp_click');
      else if (socials.has(host)) send('social_click', { network: socials.get(host)! });
    }
  }

  controls.hidden = false;
  allow.addEventListener('click', () => choose(true));
  controls.querySelector('[data-analytics-deny]')?.addEventListener('click', () => choose(false));
  dialog.querySelector('[data-clear-preferences]')?.addEventListener('click', () => choose(false));
  window.addEventListener('storage', event => {
    if (event.key === preferenceKey || event.key === null) restorePreference();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restorePreference(); });
  document.addEventListener('click', trackClick);
  document.addEventListener('auxclick', trackClick);
  document.addEventListener('cafe-newsletter-created', () => send('newsletter_signup'));
  restorePreference();
}
