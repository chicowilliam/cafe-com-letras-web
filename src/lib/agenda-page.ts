import { isUpcoming } from './agenda-date';
import { agendaEvent, SAVASSI, type StageArtist, type StageEvent } from './home-stage';

const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' });
const key = (date: string, time: string, href: string) => `${date}${time}${href}`;

export function renderAgenda(html: string, events: StageEvent[], artists: Map<number, StageArtist>, today: string) {
  // Keep existing editorial labels for matches. The official calendar controls which occurrences appear.
  const editorial = new Map<string, string>();
  const start = html.indexOf('<div class="mb-[56px]" data-agenda-month=');
  const end = html.indexOf('</section>', start);
  if (start < 0 || end < 0) throw new Error('Agenda v2: grupos mensais ausentes.');
  for (const [row, date, hours, minutes, href] of html.slice(start, end).matchAll(
    /<a class="ev[^"]*"[^>]*data-event-start="(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)[^"]*" href="([^"]+)">[\s\S]*?<\/a>/g,
  )) {
    if (date && hours && minutes && href) editorial.set(key(date.replaceAll('-', ''), hours + minutes, href), row);
  }

  const months = new Map<string, string[]>();
  for (const event of events.filter(event => event.calendar_unity === SAVASSI && isUpcoming(event.calendar_date, today))
    .sort((a, b) => (a.calendar_date + a.calendar_time).localeCompare(b.calendar_date + b.calendar_time))) {
    const day = event.calendar_date;
    const month = day.slice(0, 6);
    const iso = `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`;
    const details = agendaEvent(event, artists.get(event.calendar_artist));
    const old = editorial.get(key(day, event.calendar_time, details.href));
    const category = old?.match(/data-event-category="([^"]+)"/)?.[1] ?? details.category;
    const tags = old?.match(/data-event-tags="([^"]+)"/)?.[1] ?? '';
    const title = (old?.match(/class="ev-t">([\s\S]*?)<\/span><span class="info k">/)?.[1] ?? details.title)
      .replace(/\s*<span class="tag"[^>]*>·\s*\d{2}\/\d{2}\/\d{4}<\/span>/g, '');
    const genre = old?.match(/class="info k">(?:<span class="dot"[^>]*><\/span>)?([^<]*)<\/span>/)?.[1] ?? details.genre;
    const date = new Date(`${iso}T12:00:00Z`);
    const label = weekday.format(date).replace('.', '');
    const tag = details.href ? 'a' : 'div';
    const row = `<li><${tag} class="ev${category === 'books' ? ' livros' : ''}" data-event-category="${category}" data-event-tags="${tags}" data-event-row data-event-day="${day}" data-event-start="${iso}T${event.calendar_time.slice(0, 2)}:${event.calendar_time.slice(2)}:00-03:00"${details.href ? ` href="${details.href}"` : ''}>
      <time class="dia" datetime="${iso}"><b>${day.slice(6)}</b><span>${label}</span></time>
      <span class="hora">${details.time}</span><span class="ev-t">${title}</span>
      <span class="info k">${genre}</span><span class="info couvert">${details.price}</span>
    </${tag}></li>`;
    if (!months.has(month)) months.set(month, []);
    months.get(month)!.push(row);
  }
  const groups = Array.from(months, ([month, rows]) => {
    const label = monthFormat.format(new Date(`${month.slice(0, 4)}-${month.slice(4)}-01T12:00:00Z`));
    return `<div data-agenda-month><h3 class="h3 agenda-month">${label}</h3><ul class="agenda">${rows.join('')}</ul></div>`;
  }).join('');
  return (html.slice(0, start) + groups + '</div></div>' + html.slice(end))
    .replace('<h2 class="h2">Agenda</h2>', '<h2 class="h2" id="t-agenda">Agenda</h2>')
    .replace('<a class="chip" href="/cardapiodigital/#part2">Ver em calendário</a>', '<a class="chip" data-agenda-view href="/cardapiodigital/#part2">Ver em calendário</a>')
    .replace('<div data-agenda="" id="agenda">', `<div data-agenda="" data-agenda-from="${today}" id="agenda"><div data-agenda-calendar hidden></div>`)
    .replace('data-filter-empty="" hidden=""', `data-filter-empty=""${groups ? ' hidden' : ''}`);
}
