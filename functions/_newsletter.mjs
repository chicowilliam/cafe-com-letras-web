const contacts = 'https://api.egoiapp.com/lists/1/contacts';

export async function subscribeNewsletter(email, key) {
  if (!key?.trim()) return 503;
  try {
    const headers = { Apikey: key.trim() };
    const signal = AbortSignal.timeout(8000);
    const response = await fetch(contacts, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ base: { email } }),
      redirect: 'manual',
      signal,
    });
    void response.body?.cancel().catch(() => {});
    if (response.status === 201) return 201;
    if (response.status === 409) {
      const query = new URLSearchParams({ email, limit: '10' });
      const lookup = await fetch(contacts + '?' + query, { headers, redirect: 'manual', signal });
      if (lookup.ok) {
        const { items } = await lookup.json();
        const contact = Array.isArray(items) && items.find(({ base }) =>
          base?.email?.toLowerCase() === email.toLowerCase());
        if (contact) {
          return contact.base.status === 'active' && contact.base.email_status === 'active'
            && contact.base.consent !== 'withdrawn' ? 200 : 409;
        }
      } else {
        void lookup.body?.cancel().catch(() => {});
      }
    }
    console.error({ event: 'newsletter_delivery_failed', upstream_status: response.status });
  } catch (error) {
    console.error({ event: 'newsletter_delivery_failed', reason: error?.name === 'TimeoutError' ? 'timeout' : 'request_failed' });
  }
  return 502;
}

function json(status, message, created = false) {
  return Response.json({ ok: status === 200, message, ...(created && { created }) }, {
    status,
    headers: { 'Cache-Control': 'no-store', ...(status === 405 ? { Allow: 'POST' } : {}) },
  });
}

export async function handleNewsletter(request, key) {
  if (request.method !== 'POST') return json(405, 'Use POST.');
  if (request.headers.get('Origin') !== new URL(request.url).origin ||
      request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return json(403, 'Origem não permitida.');
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json(415, 'Formato de envio inválido.');
  }

  let data;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    let bytes = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2048) {
        void reader.cancel().catch(() => {});
        return json(413, 'Dados longos demais.');
      }
      text += decoder.decode(value, { stream: true });
    }
    data = JSON.parse(text + decoder.decode());
  } catch {
    return json(400, 'Dados inválidos.');
  }
  const success = 'Inscrição registrada. Você receberá as novidades do Café com Letras.';
  if (!data || typeof data !== 'object' || Array.isArray(data)) return json(400, 'Dados inválidos.');
  if (data.website) return json(200, success);
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, 'Informe um e-mail válido.');
  if (data.consent !== true) return json(400, 'Marque a opção de consentimento para se inscrever.');

  const status = await subscribeNewsletter(email, key);
  if (status === 201) return json(200, success, true);
  if (status === 200) return json(200, success);
  if (status === 409) return json(409, 'Não foi possível inscrever este e-mail. Se você cancelou uma inscrição anterior, entre em contato com o Café.');
  return json(status, 'Não foi possível concluir a inscrição agora. Tente novamente mais tarde.');
}
