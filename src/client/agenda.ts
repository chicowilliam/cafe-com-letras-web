import {animateReveal} from './motion';
import { bhNow, isUpcoming, watchAgendaDay } from '../lib/agenda-date';

type Category = 'all' | 'music' | 'dj' | 'books';
const categories = new Set<Category>(['all', 'music', 'dj', 'books']);
const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateName = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'UTC' });

export function initAgenda() {
  const agenda = document.querySelector<HTMLElement>('[data-agenda]');
  const calendar = agenda?.querySelector<HTMLElement>('[data-agenda-calendar]');
  const view = document.querySelector<HTMLAnchorElement>('[data-agenda-view]');
  const viewLabel = view?.querySelector('[data-agenda-view-label]');
  if (!agenda || !calendar || !view || !viewLabel) return;

  const rows = [...agenda.querySelectorAll<HTMLElement>('[data-event-row]')];
  const groups = [...agenda.querySelectorAll<HTMLElement>('[data-agenda-month]')];
  const controls = [...document.querySelectorAll<HTMLAnchorElement>('[data-agenda-filter]')];
  const status = agenda.querySelector<HTMLElement>('[data-filter-status]');
  const empty = agenda.querySelector<HTMLElement>('[data-filter-empty]');
  const toolbar = calendar;
  const switcher = view;
  let category: Category = 'all';
  let calendarMode = false;
  let month = '';
  let day = '';
  let lastToday = '';

  function apply(focus?: string) {
    const today = bhNow().day;
    lastToday = today;
    const days = new Map<string, number>();
    const matching = rows.filter(row => {
      const date = row.dataset.eventDay ?? '';
      const kind = row.dataset.eventCategory;
      const match = isUpcoming(date, today) && (category === 'all' || kind === category ||
        (category === 'music' && kind !== 'books' && kind !== 'dj'));
      if (match) days.set(date, (days.get(date) ?? 0) + 1);
      return match;
    });
    if (calendarMode) {
      const months = [...new Set([...days.keys()].map(date => date.slice(0, 6)))];
      if (!months.includes(month)) month = months[0] ?? '';
      const first = [...days.keys()].find(date => date.startsWith(month));
      if (!days.has(day) || !day.startsWith(month)) day = first ?? '';
      if (month) {
        const index = months.indexOf(month);
        const year = Number(month.slice(0, 4));
        const number = Number(month.slice(4));
        const start = new Date(Date.UTC(year, number - 1, 1));
        const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
        const cells = Array.from({ length }, (_, i) => {
          const date = month + String(i + 1).padStart(2, '0');
          const count = days.get(date);
          if (!count) return `<span aria-hidden="true">${i + 1}</span>`;
          const label = dateName.format(new Date(Date.UTC(year, number - 1, i + 1)));
          return `<button type="button" data-day="${date}" aria-pressed="${day === date}" aria-label="${label}, ${count} ${count === 1 ? 'evento' : 'eventos'}"${date === today ? ' aria-current="date"' : ''}>${i + 1}</button>`;
        }).join('');
        toolbar.innerHTML = `<div class="agenda-calendar-nav">
          <button class="chip" type="button" data-month="${months[index - 1] ?? ''}"${index === 0 ? ' disabled' : ''}>Anterior</button>
          <h3 class="h3">${monthName.format(start)}</h3>
          <button class="chip" type="button" data-month="${months[index + 1] ?? ''}"${index === months.length - 1 ? ' disabled' : ''}>Seguinte</button>
        </div>
        <div class="agenda-calendar-grid">
          <span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span>
          ${'<span aria-hidden="true"></span>'.repeat(start.getUTCDay())}${cells}
        </div>`;
        if (focus) toolbar.querySelector<HTMLElement>(`[data-day="${focus}"]`)?.focus({ preventScroll: true });
      } else {
        toolbar.replaceChildren();
      }
    }
    toolbar.hidden = !calendarMode || !month;
    for (const row of rows) row.hidden = true;
    for (const row of matching) row.hidden = calendarMode && row.dataset.eventDay !== day;
    for (const group of groups) group.hidden = !group.querySelector('[data-event-row]:not([hidden])');
    const count = calendarMode ? days.get(day) ?? 0 : matching.length;
    if (status) status.textContent = `${count} ${count === 1 ? 'evento exibido' : 'eventos exibidos'}.`;
    if (empty) empty.hidden = count !== 0;
    agenda!.dataset.activeFilter = category;
    for (const control of controls) {
      const active = control.dataset.agendaFilter === category;
      control.setAttribute('aria-pressed', String(active));
    }
  }

  switcher.setAttribute('role', 'button');
  switcher.setAttribute('aria-pressed', 'false');
  const toggle = (event: MouseEvent | KeyboardEvent) => {
    event.preventDefault();
    calendarMode = !calendarMode;
    switcher.setAttribute('aria-pressed', String(calendarMode));
    viewLabel.textContent = calendarMode ? 'Lista' : 'Calendário';
    for (const icon of switcher.querySelectorAll('[data-agenda-icon]')) {
      icon.toggleAttribute('hidden', icon.getAttribute('data-agenda-icon') !== (calendarMode ? 'list' : 'calendar'));
    }
    apply();
    animateReveal(agenda);
  };
  switcher.addEventListener('click', toggle);
  switcher.addEventListener('keydown', event => { if (event.key === ' ') toggle(event); });
  toolbar.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest('button');
    if (button?.dataset.day) {
      day = button.dataset.day;
      apply(day);
      animateReveal(agenda);
    } else if (button?.dataset.month) {
      month = button.dataset.month;
      apply();
      animateReveal(agenda);
      toolbar.querySelector<HTMLElement>('[data-day][aria-pressed="true"]')?.focus({ preventScroll: true });
    }
  });
  for (const control of controls) {
    function activate(event: MouseEvent | KeyboardEvent) {
      const selected = control.dataset.agendaFilter as Category;
      if (!categories.has(selected)) return;
      event.preventDefault();
      if(category===selected)return;
      category = selected;
      month = '';
      day = '';
      apply();
      animateReveal(agenda);
    }
    control.addEventListener('click', activate);
    control.addEventListener('keydown', event => { if (event.key === ' ') activate(event); });
  }
  try {
    const intent = sessionStorage.getItem('cafe-agenda-filter') as Category;
    sessionStorage.removeItem('cafe-agenda-filter');
    if (categories.has(intent)) category = intent;
    else if (['jazz', 'bossa', 'piano', 'choro', 'mulheres'].includes(intent)) category = 'music';
  } catch {
    // Storage may be unavailable in private browsing.
  }
  watchAgendaDay(() => { if (lastToday !== bhNow().day) apply(); });
}
