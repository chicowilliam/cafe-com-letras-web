import { bhNow, isUpcoming } from './agenda-date.ts';
export { bhNow } from './agenda-date.ts';
// Destaque "No palco" e "Esta semana" da home, escolhidos pela data/hora de Belo Horizonte.
// Usado no build (HTML inicial) e no navegador (virada da meia-noite sem novo deploy).
import profilesRaw from '../data/artist-profiles.json' with { type: 'json' };
import highlightsRaw from '../data/home-highlights.json' with { type: 'json' };
import { agendaPresentation, agendaSupplement, isPresentationType, presentationCopy } from './event-presentation.ts';
import { coverCredit, currentExhibition, currentReparar } from './home-exhibitions.ts';
import { renderSoproMark } from './home-culture.ts';
import { setsForArtist } from './artist-sets.ts';
import type { CalendarEvent } from './types';

export type StageEvent = CalendarEvent;
export interface StageArtist { artist_id: number; artist_name: string; artist_release: string }
interface Photo { src: string; small: string; width: number; height: number; alt: string; position: string; ratio?: 'r32' }
interface Profile { artistId: number; slug: string; kind: string; genres: string; photo?: Photo }
interface Highlight { summary?: string; tags?: string; genres?: string }

const profiles = new Map((profilesRaw as Profile[]).map(p => [p.artistId, p]));
const highlights = highlightsRaw as Record<string, Highlight>;
export const SAVASSI = 1;
const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const shortWeekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (html: string) => html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const utc = (day: string) => new Date(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}T12:00:00Z`);
export function addDays(day: string, n: number) { const d = utc(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replaceAll('-', ''); }
const weekday = (day: string) => utc(day).getUTCDay();
const dmy = (day: string) => `${day.slice(6, 8)}/${day.slice(4, 6)}/${day.slice(0, 4)}`;
const hour = (time: string) => `${Number(time.slice(0, 2))}h${time.slice(2) === '00' ? '' : time.slice(2)}`;
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(2));
const longDate = (day: string) => `${weekdays[weekday(day)]}, ${Number(day.slice(6))} de ${months[Number(day.slice(4, 6)) - 1]} de ${day.slice(0, 4)}`;

function displayName(name: string) {
  const book = name.match(/^Lançamento do Livro\s+["“]([^"”]+)["”]/i);
  return book ? `Lançamento: ${book[1]}` : name;
}
function category(event: StageEvent, name: string) {
  const hl = highlights[String(event.calendar_artist)];
  if (hl?.tags) return hl.tags;
  const profile = profiles.get(event.calendar_artist);
  if (profile) return profile.genres.length <= 32 ? `${profile.kind} · ${profile.genres}` : profile.kind;
  if (/^Lançamento/i.test(name)) return 'Livro';
  if (/Piano Bar/i.test(name)) return 'Piano';
  if (/^Festival/i.test(name)) return 'Festival';
  if (/(^|\s)DJs?(\s|$)/.test(name)) return 'DJ';
  return 'Música';
}
const isBook = (name: string) => /^Lançamento/i.test(name);
const link = (event: StageEvent) => { const p = profiles.get(event.calendar_artist); return p ? `/artistas/${p.slug}/` : '/programacao/#agenda'; };
/** Link para o set mais novo da atração na seção Sets, quando houver (ver artist-sets.ts). */
export function eventSet(event: StageEvent, artist?: StageArtist) {
  return setsForArtist(artist?.artist_name, profiles.get(event.calendar_artist)?.kind)[0];
}
/** Link "Ouça o set" que acompanha a linha da agenda (fica fora do <a> da linha). */
export function renderAgendaSet(event: StageEvent, artist?: StageArtist) {
  const set = eventSet(event, artist);
  return set ? `<a class="ev-set" href="${set.href}">Ouça o set de ${esc(artist?.artist_name.trim() ?? set.dj)}</a>` : '';
}
function summary(event: StageEvent, artist?: StageArtist) {
  const hl = highlights[String(event.calendar_artist)];
  if (hl?.summary) return hl.summary;
  const text = plain(artist?.artist_release ?? '');
  const first = text.split(/(?<=[.!?])\s/)[0] ?? '';
  if (first.length <= 170) return first;
  const cut = first.slice(0, 165);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}
const hasPrice = (price: string) => /\d|gratuit|livre/i.test(price);
const couvert = (price: string) => /^R\$/.test(price.trim()) ? `Couvert ${price.trim()}` : price.trim().replace(/^\.$/, '');

export function agendaEvent(event: StageEvent, artist?: StageArtist) {
  const name = artist?.artist_name.trim() || 'Programação do Café';
  const profile = profiles.get(event.calendar_artist);
  const genre = category(event, name);
  const presentation = artist?.artist_name.trim()
    ? agendaPresentation(name, event.calendar_type, profile?.kind, profile?.genres)
    : { type: 'Evento', title: name };
  const editorialGenre = profile && genre === profile.kind && presentation.type !== 'Lançamento de livro' && profile.genres
    ? `${genre} · ${profile.genres}`
    : genre;
  const classification = `${genre} ${name}`.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const kind = isBook(name) || /livro/.test(genre.toLowerCase()) ? 'books'
    : /\bdjs?\b/.test(classification) ? 'dj' : /\bpiano\b/.test(classification) ? 'piano'
    : /chor(o|inho|osas)/.test(classification) ? 'choro' : /bossa/.test(classification) ? 'bossa'
    : /jazz/.test(classification) ? 'jazz' : 'music';
  return {
    title: esc(presentation.title), type: esc(presentation.type), genre: esc(editorialGenre), category: kind,
    href: profiles.has(event.calendar_artist) ? link(event) : '',
    time: hour(event.calendar_time), price: esc(couvert(event.calendar_price)),
  };
}

export function renderAgendaIdentity(details: ReturnType<typeof agendaEvent>, genre = details.genre) {
  const context = details.genre.startsWith(genre + ' · ') ? details.genre : genre;
  const supplement = agendaSupplement(details.type, context) || agendaSupplement(details.type, details.genre);
  return `<span class="info k">${details.type}</span><span class="ev-identidade"><span class="ev-t">${details.title}</span>${supplement ? `<span class="info ev-complemento">${supplement}</span>` : ''}</span>`;
}

export interface HomeState { today: string; openingEvents: StageEvent[]; musicHighlights: StageEvent[]; featured?: StageEvent; music?: StageEvent; next: StageEvent[]; week: StageEvent[] }

function musicCopy(event: StageEvent, artist?: StageArtist) {
  const profile = profiles.get(event.calendar_artist);
  return presentationCopy(event.calendar_type, profile?.kind, artist?.artist_name ?? '', profile?.genres ?? '', plain(artist?.artist_release ?? ''));
}

/** Escolhe a atração do dia: a próxima de hoje que ainda não terminou (≈2h30 após o início); senão a próxima data. */
export function pickHome(events: StageEvent[], now = bhNow(), artists?: ReadonlyMap<number, StageArtist>): HomeState {
  const list = events.filter(e => e.calendar_unity === SAVASSI).sort((a, b) => (a.calendar_date + a.calendar_time).localeCompare(b.calendar_date + b.calendar_time));
  const today = list.filter(e => e.calendar_date === now.day);
  // Regra de duração já usada no destaque da casa (o cadastro só fornece o início).
  const stillOnAgenda = (e: StageEvent) => minutesOf(e.calendar_time) + 150 > now.minutes;
  const openingEvents = today.filter(stillOnAgenda);
  const activeToday = (items: StageEvent[]) => items.find(stillOnAgenda) ?? items.at(-1);
  const music = activeToday(today.filter(e => isPresentationType(musicCopy(e, artists?.get(e.calendar_artist)).category)));
  let featured = activeToday(today);
  if (!featured) featured = list.find(e => e.calendar_date > now.day);
  const index = featured ? list.indexOf(featured) : -1;
  const next = index >= 0 ? list.slice(index + 1, index + 3) : [];
  const end = addDays(now.day, 6);
  const week = list.filter(e => isUpcoming(e.calendar_date, now.day) && e.calendar_date <= end);
  const musical = (e: StageEvent) => isPresentationType(musicCopy(e, artists?.get(e.calendar_artist)).category);
  const todayMusic = today.filter(e => stillOnAgenda(e) && musical(e));
  const nextMusic = todayMusic.length ? undefined : list.find(e => e.calendar_date > now.day && musical(e));
  const musicHighlights = nextMusic ? [nextMusic] : todayMusic;
  return { today: now.day, openingEvents, musicHighlights, featured, music, next, week };
}

const fontFor = (name: string, big: number) => name.length > 40 ? Math.round(big * 0.6) : name.length > 22 ? Math.round(big * 0.78) : big;
function relative(day: string, today: string) {
  if (day === today) return 'Hoje';
  if (day === addDays(today, 1)) return 'Amanhã';
  return weekdays[weekday(day)] ?? '';
}

/** Bloco "No palco" da home desktop (conteúdo entre o título e os botões). */
export function renderStage(state: HomeState, artists: Map<number, StageArtist>) {
  const e = state.featured;
  if (!e) return `<div class="tag" style="opacity:.85">Programação</div><h1 class="disp" style="font-size:132px">No palco</h1><p class="p" style="margin-top:auto;opacity:.9">Confira as próximas datas na programação.</p>`;
  const artist = artists.get(e.calendar_artist);
  const name = displayName(artist?.artist_name ?? 'Programação do Café');
  const photo = profiles.get(e.calendar_artist)?.photo;
  const img = photo ? `<img src="${photo.src}" srcset="${photo.small} 440w, ${photo.src} ${photo.width}w" sizes="(max-width:900px) 100vw, 220px" width="${photo.width}" height="${photo.height}" alt="${esc(photo.alt)}" loading="lazy" decoding="async" style="display:block;width:100%;height:280px;object-fit:cover;object-position:${photo.position};background:var(--color-palco-photo)">` : '';
  const price = hasPrice(e.calendar_price) ? `<div class="mono" style="margin-top:14px;font-size:14px">${esc(couvert(e.calendar_price))}</div>` : '';
  const next = state.next.map(n => `<span><span class="tag" style="opacity:.75">${relative(n.calendar_date, state.today)}</span>  ${hour(n.calendar_time)} · ${esc(displayName(artists.get(n.calendar_artist)?.artist_name ?? ''))}</span>`).join('');
  return `<div class="tag" style="opacity:.85">Programação · ${dmy(e.calendar_date)}</div>
  <h1 class="disp" style="font-size:132px">No palco</h1>
  <div class="gap-[24px] items-end" style="display:grid;grid-template-columns:${img ? 'minmax(0,1fr) 220px' : 'minmax(0,1fr)'};margin-top:auto" data-responsive-grid>
   <div><div class="mono" style="font-size:15px;opacity:.85">${longDate(e.calendar_date)} · ${hour(e.calendar_time)}</div><div class="disp" style="font-size:${fontFor(name, 72)}px;margin-top:10px">${esc(name)}</div><p class="p" style="margin-top:14px;opacity:.9;max-width:420px">${esc(summary(e, artist))}</p>${price}</div>
   ${img}
  </div>
  ${next ? `<div class="flex justify-between gap-[12px] flex-wrap" style="border-top:1.5px solid rgba(255,255,255,.5);padding-top:14px;font-size:15px">${next}</div>` : ''}`;
}

/** Grade "Esta semana no Café" (7 dias a partir de hoje). */
export function renderWeek(state: HomeState, artists: Map<number, StageArtist>) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(state.today, i));
  const cols = days.map(day => {
    const today = day === state.today;
    const items = state.week.filter(e => e.calendar_date === day).map(e => {
      const raw = artists.get(e.calendar_artist)?.artist_name ?? '';
      const name = displayName(raw);
      return `<a href="${link(e)}" class="block no-underline" style="padding:14px 0;border-top:1px solid rgba(22,22,20,.18)"><div class="mono" style="font-size:13px;color:var(--color-text-muted)"><span class="dot" style="background:var(${isBook(raw) ? '--color-ink' : '--color-palco'})"></span>${hour(e.calendar_time)}</div><div class="mt-[6px]" style="font-weight:700;font-size:16px;line-height:1.3">${esc(name)}</div><div class="mt-[4px]" style="font-size:13px;color:var(--color-text-muted)">${esc(category(e, raw))}</div></a>`;
    }).join('');
    return `<div style="min-width:0"><div class="flex items-baseline gap-[8px]" style="padding:10px 12px${today ? ';background:var(--color-palco);color:#fff' : ''}"><span class="tag">${shortWeekdays[weekday(day)]}</span><span class="disp" style="font-size:40px">${Number(day.slice(6))}</span><span class="tag" style="margin-left:auto">${today ? dmy(day) : ''}</span></div><div style="padding:0 12px">${items || '<div style="padding:14px 0;border-top:1px solid rgba(22,22,20,.18);font-size:14px;color:var(--color-text-subtle)">Casa aberta, sem programação</div>'}</div></div>`;
  }).join('');
  return `<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;border-top:1.5px solid var(--color-ink);border-bottom:1.5px solid var(--color-ink)" data-responsive-grid>${cols}</div>`;
}

/** Destaque "No palco" da home no celular (sem o botão). */
export function renderMobileStage(state: HomeState, artists: Map<number, StageArtist>) {
  const e = state.featured;
  if (!e) return `<div class="tag" style="opacity:.8;font-size:11px">No palco</div><h1 class="disp" style="font-size:56px;margin-top:10px">Programação</h1>`;
  const artist = artists.get(e.calendar_artist);
  const name = displayName(artist?.artist_name ?? 'Programação do Café');
  const hl = highlights[String(e.calendar_artist)];
  const profile = profiles.get(e.calendar_artist);
  let text = hl?.genres ?? profile?.genres ?? summary(e, artist);
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (text && !/[.!?…]$/.test(text)) text += '.';
  if (hasPrice(e.calendar_price)) text += ` ${couvert(e.calendar_price).replace(/\s+por pessoa$/i, '')}.`;
  const photo = profile?.photo;
  const img = photo ? `<img class="aspect-[7/4] mt-[16px]" src="${photo.src}" srcset="${photo.small} 440w, ${photo.src} ${photo.width}w" sizes="(max-width:900px) 100vw, 390px" width="${photo.width}" height="${photo.height}" alt="${esc(photo.alt)}" fetchpriority="high" decoding="async" style="display:block;width:100%;height:auto;object-fit:cover;object-position:${photo.position};background:var(--color-palco-photo)">` : '';
  return `<div class="tag" style="opacity:.8;font-size:11px">No palco · ${dmy(e.calendar_date)}, ${hour(e.calendar_time)}</div>
 <h1 class="disp" style="font-size:${fontFor(name, 56)}px;margin-top:10px">${esc(name)}</h1>
 <p class="p" style="margin-top:10px;font-size:15px;opacity:.9">${esc(text.trim())}</p>
 ${img}`;
}

/** Lista "Esta semana" da home no celular. */
export function renderMobileWeek(state: HomeState, artists: Map<number, StageArtist>) {
  const rows = state.week.map(e => {
    const raw = artists.get(e.calendar_artist)?.artist_name ?? '';
    const label = e.calendar_date === state.today ? dmy(e.calendar_date) : `${shortWeekdays[weekday(e.calendar_date)]} ${Number(e.calendar_date.slice(6))}`;
    return `<a href="${link(e)}" class="no-underline gap-[12px]" style="display:grid;grid-template-columns:72px minmax(0,1fr);padding:14px 0;border-bottom:1px solid rgba(22,22,20,.18)"><div><div class="tag" style="font-size:11px">${label}</div><div class="mono" style="font-size:14px;margin-top:2px">${hour(e.calendar_time)}</div></div><div><div style="font-weight:700;font-size:16px;line-height:1.3">${esc(displayName(raw))}</div><div class="mt-[2px]" style="font-size:13px;color:var(--color-text-muted)">${esc(category(e, raw).split(' · ')[0] ?? '')}</div></div></a>`;
  }).join('');
  return rows || '<div style="padding:14px 0;border-bottom:1px solid rgba(22,22,20,.18);font-size:14px;color:var(--color-text-subtle)">Sem programação nos próximos dias.</div>';
}

/** Identifica o conteúdo exibido; o navegador só redesenha quando ele muda. */
export function homeSignature(state: HomeState) {
  return [state.today, state.featured?.calendar_id ?? 0, state.music?.calendar_id ?? 0, ...state.next.map(e => e.calendar_id), ...state.week.map(e => e.calendar_id), ...state.musicHighlights.map(e=>e.calendar_id)].join('-');
}

const closingHour = (day: string) => [0, 1, 2].includes(weekday(day)) ? '22h' : '23h';

export function renderTodayAtCafe(state: HomeState, artists: Map<number, StageArtist>) {
  if (!state.openingEvents.length) {
    return `<p class="opening-hours">Casa aberta das 12h às ${closingHour(state.today)}</p>`;
  }

  const arrow = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>';
  return state.openingEvents.map((event, index) => {
    const artist = artists.get(event.calendar_artist);
    const fullTitle = displayName(artist?.artist_name ?? 'Programação do Café');
    const bookTitle = fullTitle.match(/^Lançamento: ([^:]+)(?:: |$)/i)?.[1];
    const title = bookTitle ?? fullTitle;
    const href = profiles.has(event.calendar_artist) ? link(event) : '';
    const attrs = `class="opening-today-entry" data-opening-event="${event.calendar_id}"${index ? ' inert' : ''}`;
    const time = `${event.calendar_time.slice(0, 2)}:${event.calendar_time.slice(2)}`;
    const entry = `<strong${bookTitle ? ' class="opening-book-title"' : ''}>${esc(title)}</strong><small><time datetime="${time}">${hour(event.calendar_time)}</time> · ${bookTitle ? 'Lançamento de livro' : 'Savassi'}</small>`;
    return href
      ? `<a ${attrs} href="${href}"${title !== fullTitle ? ` aria-label="${esc(fullTitle)} · ${hour(event.calendar_time)}"` : ''}>${entry}${arrow}</a>`
      : `<div ${attrs}>${entry}</div>`;
  }).join('');
}

export function renderV2Stage(state: HomeState, artists: Map<number, StageArtist>) {
  const [event] = state.musicHighlights;
  if (!event || (event.calendar_date !== state.today && (currentExhibition(state.today) || currentReparar(state.today)))) {
    return renderV2Exhibition(state.today);
  }
  const artist = artists.get(event.calendar_artist);
  const name = displayName(artist?.artist_name ?? 'Programação musical');
  const profile = profiles.get(event.calendar_artist);
  const { category: label, cta } = musicCopy(event, artist);
  const photo = profile?.photo;
  const href = link(event);
  const set = eventSet(event, artist);
  // Foto de grupo (ratio r32) ocupa a largura do bloco, para caber o grupo inteiro.
  const wide = photo?.ratio === 'r32';
  const image = photo ? `<figure class="foto ${photo.ratio ?? 'r45'}"><img src="${photo.src}" srcset="${photo.small} 440w, ${photo.src} ${photo.width}w" sizes="(max-width: 767px) 100vw, ${wide ? 620 : 280}px" width="${photo.width}" height="${photo.height}" alt="${esc(photo.alt)}" decoding="async" style="object-position:${photo.position}"></figure>` : '';
  const price = hasPrice(event.calendar_price) ? `<p class="meta">${esc(couvert(event.calendar_price))}</p>` : '';
  return `<h2 class="titulo-bloco">No palco <span class="meta">${event.calendar_date === state.today ? 'Hoje' : dmy(event.calendar_date)}, ${hour(event.calendar_time)}</span></h2>
   <div class="palco-corpo${image ? (wide ? ' palco-grupo' : '') : ' palco-sem-foto'}">${image}<div class="pilha">
    <p class="meta">${esc(label)}</p>
    <h1 class="ev-nome"><a href="${href}">${esc(name)}</a></h1>
    <p>${esc(summary(event, artist))}</p>${price}
   </div></div>
   <div class="rodape-bloco"><a class="link" href="${href}">${cta}</a>${set ? `<a class="link" href="${set.href}">Ouça o set de ${esc(name)}</a>` : ''}${state.musicHighlights.slice(1).map(other=>`<a class="link" href="${link(other)}">${hour(other.calendar_time)} · ${esc(displayName(artists.get(other.calendar_artist)?.artist_name??'Atração musical'))}</a>`).join('')}</div>`;
}

function renderV2Exhibition(day: string) {
  const current = currentExhibition(day);
  const solo = current ? undefined : currentReparar(day);
  const exhibition = current ? { ...current, href: `/exposicoes/${current.slug}/` } : solo;
  if (!exhibition) return `<div class="palco-editorial"><h2 class="titulo-bloco">Programação</h2>
    <div class="pilha"><h1 class="ev-nome">Próximas atrações</h1><p>Hoje, sem programação musical. Confira as próximas atrações e atividades do Café.</p></div>
    <div class="rodape-bloco"><a class="link" href="/programacao/">Programação completa</a></div></div>`;
  const credit = current && coverCredit(current);
  const caption = solo ? esc(solo.credit) : credit ? `<cite>${esc(credit.title)}</cite>, de ${esc(credit.artist)}` : '';
  const { cover } = exhibition;
  return `<div class="palco-editorial palco-sopro"><h2 class="sopro-cabeca"><span class="meta sopro-rotulo">Exposições</span><span class="sopro-marca">${renderSoproMark()}</span></h2>
    <div class="palco-corpo">
     <figure><img src="${esc(cover.src)}" srcset="${esc(cover.small)} ${solo ? 640 : 440}w, ${esc(cover.src)} ${cover.width}w" sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 400px, 380px" width="${cover.width}" height="${cover.height}" alt="${esc(cover.alt)}" decoding="async">${caption ? `<figcaption class="credito">${caption}</figcaption>` : ''}</figure>
     <div class="pilha"><h1 class="ev-nome">${esc(exhibition.title)}</h1><p class="palco-artista">${esc(exhibition.artistsLine)}</p>
      <p class="meta">${esc(exhibition.period)}</p><p>${esc(exhibition.intro)}</p></div>
    </div>
    <div class="rodape-bloco"><a class="link" href="${esc(exhibition.href)}">Conheça a exposição</a></div></div>`;
}

export function renderV2Week(state: HomeState, artists: Map<number, StageArtist>) {
  return state.week.map(event => {
    const raw = artists.get(event.calendar_artist)?.artist_name ?? 'Programação do Café';
    const details = agendaEvent(event, artists.get(event.calendar_artist));
    const time = details.time;
    return `<li class="ev-item"><a class="ev ev-agenda${isBook(raw) ? ' livros' : ''}${event.calendar_date === state.today ? ' hoje-ev' : ''}" href="${link(event)}">
      <span class="dia"><b>${Number(event.calendar_date.slice(6))}</b><span>${shortWeekdays[weekday(event.calendar_date)]}</span></span>
      <span class="hora">${time}</span>${renderAgendaIdentity(details)}
      <span class="info couvert"><span class="hora-m">${time} </span>${details.price}</span>
    </a>${renderAgendaSet(event, artists.get(event.calendar_artist))}</li>`;
  }).join('') || '<li>Sem programação confirmada nos próximos dias.</li>';
}
