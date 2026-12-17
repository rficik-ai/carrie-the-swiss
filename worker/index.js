// Cloudflare Worker: serves the static site and the "Ask Carrie" chat endpoint.
// The Anthropic API key lives only in the Worker secret ANTHROPIC_API_KEY (never in the code or the browser).
import { systemPrompt, splitTopic } from './knowledge.js';
import { event, stats } from './stats.js';
import { subscribe, confirm, unsubscribe, keepAlive } from './mail.js';
export { Stats } from './stats.js';   // the Durable Object that tallies the anonymous events

const MODEL = 'claude-haiku-5-5';
const LANGS = new Set(['en', 'sk', 'cs', 'de', 'pl', 'fr', 'it', 'es', 'uk', 'hu', 'nl']);
const MAX_TURNS = 12;        // messages of history sent to the model
const MAX_CHARS = 600;       // per visitor message

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

async function chat(request, env) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const origin = request.headers.get('origin') || '';
  const host = new URL(request.url).host;
  if (origin && new URL(origin).host !== host) return json({ error: 'origin' }, 403);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'not_configured' }, 503);

  // per-visitor rate limit (Workers Rate Limiting binding)
  if (env.CHAT_LIMIT) {
    const ip = request.headers.get('cf-connecting-ip') || 'anon';
    const { success } = await env.CHAT_LIMIT.limit({ key: ip });
    if (!success) return json({ error: 'rate' }, 429);
  }

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const lang = LANGS.has(body?.lang) ? body.lang : 'en';
  const msgs = Array.isArray(body?.messages) ? body.messages : [];
  const clean = msgs
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? MAX_CHARS : 2000) }));
  while (clean.length && clean[0].role !== 'user') clean.shift();
  if (!clean.length || clean[clean.length - 1].role !== 'user') return json({ error: 'empty' }, 400);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 700, thinking: { type: 'disabled' }, system: systemPrompt(lang), messages: clean }),
  });
  if (!res.ok) {
    console.log('anthropic error', res.status, (await res.text()).slice(0, 300));
    return json({ error: 'upstream' }, 502);
  }
  const data = await res.json();
  const raw = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
  // the topic word goes back to the page, which counts it like any other anonymous event (src/lib/ev.ts respects
  // Global Privacy Control / Do Not Track); the worker stores nothing from the question
  const { reply: text, topic } = splitTopic(raw);
  if (!text) {
    console.log('empty reply', data.stop_reason, JSON.stringify((data.content || []).map((c) => c.type)), JSON.stringify(data).slice(0, 400));
    return json({ error: 'empty_reply' }, 502);
  }
  return json({ reply: text, topic });
}

// ---- "Is a Swissy right for you?": Carrie's detailed evaluation of the visitor's quiz answers
const LANG_NAMES = { en: 'English', sk: 'Slovak', cs: 'Czech', de: 'German', pl: 'Polish', fr: 'French', it: 'Italian', es: 'Spanish', uk: 'Ukrainian', hu: 'Hungarian', nl: 'Dutch' };
const HEADS = {
  sk: ['Prečo áno', 'Prečo nie', 'Čo by som zmenila'], en: ['Why yes', 'Why not', 'What I would change'],
};
async function quiz(request, env) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const origin = request.headers.get('origin') || '';
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: 'origin' }, 403);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'not_configured' }, 503);
  if (env.CHAT_LIMIT) {
    const { success } = await env.CHAT_LIMIT.limit({ key: 'quiz:' + (request.headers.get('cf-connecting-ip') || 'anon') });
    if (!success) return json({ error: 'rate' }, 429);
  }
  let b; try { b = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const lang = LANGS.has(b?.lang) ? b.lang : 'en';
  const str = (x, n) => String(x ?? '').slice(0, n);
  const answers = (Array.isArray(b?.answers) ? b.answers : []).slice(0, 12).map((a) => `- ${str(a?.q, 200)} → ${str(a?.a, 160)}`).join('\n');
  const scores = Object.entries(b?.scores && typeof b.scores === 'object' ? b.scores : {}).slice(0, 8).map(([k, v]) => `${str(k, 40)}: ${Math.max(0, Math.min(100, Number(v) || 0))} %`).join(', ');
  const flags = (Array.isArray(b?.flags) ? b.flags : []).slice(0, 10).map((f) => `- ${str(f, 200)}`).join('\n') || '- none';
  if (!answers) return json({ error: 'empty' }, 400);
  const h = HEADS[lang] || null;
  const task = `A visitor filled in the quiz "Is a Greater Swiss Mountain Dog (Swissy) right for you?". Evaluate honestly, as Carrie, whether a Swissy fits this person.

Their answers:
${answers}

Score by area: ${scores}. Overall: ${Math.max(0, Math.min(100, Number(b?.total) || 0))} %.
Warnings raised by the quiz:
${flags}

Write in ${LANG_NAMES[lang]}. Use exactly three sections, each starting with a markdown heading (###) ${h ? `named "${h[0]}", "${h[1]}" and "${h[2]}"` : 'meaning "Why yes", "Why not" and "What I would change", translated'}. Under each heading 2 to 4 short bullet points (- ). Refer to their actual answers. The area scores are the quiz's baseline: don't call an answer bad if its area scored well, focus the criticism on low areas and on the warnings. Be kind but honest: if a Swissy is a bad fit, say so clearly and, in the last section, you may suggest considering a smaller or calmer breed or an adult dog. In "What I would change" give concrete, practical steps (e.g. meet adult Swissies, puppy classes, a dog walker, savings for the vet). No intro, no outro, no invented numbers or studies, under 220 words. Call the breed "Swissy" (in Slovak and Czech write "swissy"), never invent nicknames, and write correct, natural ${LANG_NAMES[lang]} without words from other languages.`;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 900, thinking: { type: 'disabled' }, system: systemPrompt(lang), messages: [{ role: 'user', content: task }] }),
  });
  if (!res.ok) { console.log('anthropic quiz error', res.status, (await res.text()).slice(0, 300)); return json({ error: 'upstream' }, 502); }
  const data = await res.json();
  // the quiz shares the chat's system prompt, so its reply carries the topic tag too: never show it, never count it here
  const text = splitTopic((data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim()).reply;
  return text ? json({ reply: text }) : json({ error: 'empty_reply' }, 502);
}

// ---- latest YouTube videos (public RSS, no key), cached for an hour at the edge
const CHANNEL = 'UCDXuilIy2fdJZ6wRTh1yDgA';
const unescape = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

async function cached(request, ctx, ttl, make) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).toString(), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await make();
  if (res.ok) {
    const r = new Response(res.body, res);
    r.headers.set('cache-control', `public, max-age=${ttl}`);
    ctx.waitUntil(cache.put(key, r.clone()));
    return r;
  }
  return res;
}

// YouTube's feed sometimes answers 404/5xx to Cloudflare; try both feed forms, keep the last good list for 30 days
// and never answer with an error (the page keeps its static list when items is empty)
const FEEDS = [`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`, `https://www.youtube.com/feeds/videos.xml?playlist_id=UU${CHANNEL.slice(2)}`];
const jsonList = (items, ttl) => new Response(JSON.stringify({ items }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${ttl}` } });

async function feedItems() {
  for (const u of FEEDS) {
    try {
      const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; carrietheswiss.com feed reader)', accept: 'application/atom+xml, application/xml;q=0.9, */*;q=0.8' }, cf: { cacheTtlByStatus: { '200-299': 1800, '300-599': 0 } } });
      if (!r.ok) { console.log('latest feed', r.status, u.includes('playlist') ? 'playlist' : 'channel'); continue; }
      const xml = await r.text();
      const items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 12).map((m) => {
        const e = m[1];
        const pick = (re) => (e.match(re) || [])[1] || '';
        return { id: pick(/<yt:videoId>([^<]+)<\/yt:videoId>/), title: unescape(pick(/<title>([^<]*)<\/title>/)).replace(/\s*\|\s*Carrie the Swiss.*$/i, ''), published: pick(/<published>([^<]+)<\/published>/) };
      }).filter((v) => /^[\w-]{11}$/.test(v.id));
      if (items.length) return items;
      console.log('latest feed empty', u.includes('playlist') ? 'playlist' : 'channel');
    } catch (err) { console.log('latest feed error', String(err).slice(0, 200)); }
  }
  return null;
}

async function latest(request, ctx) {
  const cache = caches.default;
  const origin = new URL(request.url).origin;
  const key = new Request(`${origin}/api/latest`, { method: 'GET' });
  const lastGood = new Request(`${origin}/api/latest?last-good`, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const items = await feedItems();
  if (items) {
    const res = jsonList(items, 3600);
    ctx.waitUntil(Promise.all([cache.put(key, res.clone()), cache.put(lastGood, jsonList(items, 30 * 86400))]));
    return res;
  }
  const old = await cache.match(lastGood);
  const res = jsonList(old ? (await old.json()).items : [], 600);
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// thumbnails are proxied so visitors' browsers never contact Google (no third-party requests)
async function thumb(request, ctx, id) {
  if (!/^[\w-]{11}$/.test(id)) return new Response('bad id', { status: 400 });
  return cached(request, ctx, 86400, async () => {
    for (const q of ['oardefault', 'hq720', 'hqdefault']) {
      const r = await fetch(`https://i.ytimg.com/vi/${id}/${q}.jpg`);
      if (r.ok) return new Response(r.body, { headers: { 'content-type': 'image/jpeg' } });
    }
    return new Response('not found', { status: 404 });
  });
}

// ---- newsletter: worker/mail.js (double opt-in e-mail in the visitor's language, then the Brevo list)

export default {
  // weekly: keep the Brevo API key in use (worker/mail.js)
  async scheduled(event, env, ctx) { ctx.waitUntil(keepAlive(env)); },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ask') return chat(request, env);
    if (url.pathname === '/api/quiz') return quiz(request, env);
    if (url.pathname === '/api/latest') return latest(request, ctx);
    if (url.pathname === '/api/subscribe') return subscribe(request, env);
    if (url.pathname === '/api/confirm') return confirm(request, env, ctx);
    if (url.pathname === '/api/unsubscribe') return unsubscribe(request, env);
    if (url.pathname === '/api/ev') return event(request, env, ctx);
    if (url.pathname === '/api/stats') return stats(request, env);
    const t = url.pathname.match(/^\/api\/thumb\/([\w-]+)\.jpg$/);
    if (t) return thumb(request, ctx, t[1]);
    return env.ASSETS.fetch(request);
  },
};
