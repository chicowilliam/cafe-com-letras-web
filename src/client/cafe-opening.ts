const opening = document.querySelector<HTMLElement>('[data-cafe-opening]');
const film = opening?.querySelector('.opening-film');
const pauseButton = opening?.querySelector<HTMLButtonElement>('[data-pause]');
const agenda = opening?.querySelector<HTMLElement>('[data-home="openingToday"]');

if (opening && film && pauseButton && agenda) initOpening(opening, film, pauseButton, agenda);

function initOpening(opening: HTMLElement, film: Element, pauseButton: HTMLButtonElement, agenda: HTMLElement) {
  const photoCount = film.querySelectorAll('[data-photo]').length + 1;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 23_000 / photoCount;
  let ready = false;
  let current = 0;
  let paused = motion.matches;
  let visible = true;
  let request = 0;
  let timer: number | undefined;
  let agendaTimer: number | undefined;
  let activeEvent: string | undefined;

  function scheduleAgenda() {
    clearTimeout(agendaTimer);
    if (!ready || paused || !visible || document.hidden) return;

    const entries = [...agenda.querySelectorAll<HTMLElement>('[data-opening-event]')];
    if (entries.length < 2) return;
    agendaTimer = window.setTimeout(() => {
      if (!agenda.matches(':focus-within, :hover')) {
        const currentIndex = entries.findIndex(entry => !entry.inert);
        const next = entries[(currentIndex + 1) % entries.length];
        if (next) setActiveEvent(entries, next);
      }
      scheduleAgenda();
    }, 8500);
  }

  function setActiveEvent(entries: HTMLElement[], selected: HTMLElement) {
    activeEvent = selected.dataset.openingEvent;
    for (const entry of entries) entry.inert = entry !== selected;
  }

  function syncAgenda() {
    const entries = [...agenda.querySelectorAll<HTMLElement>('[data-opening-event]')];
    const selected = entries.find(entry => entry.dataset.openingEvent === activeEvent) ?? entries[0];
    if (selected) setActiveEvent(entries, selected);
    else activeEvent = undefined;
    scheduleAgenda();
  }

  function frameAt(index: number) {
    const existing = film.querySelector<HTMLElement>(`[data-frame="${index}"]`);
    if (existing) return existing;

    const template = film.querySelector<HTMLTemplateElement>(`[data-photo="${index}"]`)!;
    const frame = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    film.append(frame);
    return frame;
  }

  function schedule() {
    clearTimeout(timer);
    if (!ready || paused || !visible || document.hidden) return;

    const next = (current + 1) % photoCount;
    frameAt(next);
    timer = window.setTimeout(() => void show(next), interval);
  }

  async function show(index: number) {
    clearTimeout(timer);
    const change = ++request;
    const incoming = frameAt(index);
    try {
      await incoming.querySelector('img')!.decode();
    } catch {
      if (index !== current) incoming.remove();
      if (change === request) {
        const following = (index + 1) % photoCount;
        if (following !== current && !paused && visible && !document.hidden) {
          timer = window.setTimeout(() => void show(following), interval);
        } else {
          schedule();
        }
      }
      return;
    }

    if (change !== request) return;
    if (index !== current) {
      film.querySelector('.is-previous')?.classList.remove('is-previous');
      const outgoing = frameAt(current);
      outgoing.classList.replace('is-current', 'is-previous');
      incoming.classList.add('is-current');
      current = index;
    }
    schedule();
  }

  function setPaused(value: boolean) {
    paused = value;
    request++;
    opening.toggleAttribute('data-paused', paused);
    pauseButton.setAttribute('aria-label', paused ? 'Reproduzir animações da abertura' : 'Pausar animações da abertura');
    schedule();
    scheduleAgenda();
  }

  const first = frameAt(0).querySelector('img')!;
  void first.decode().catch(() => {}).then(() => {
    ready = true;
    pauseButton.hidden = false;
    setPaused(motion.matches);
  });
  pauseButton.addEventListener('click', () => setPaused(!paused));
  motion.addEventListener('change', () => setPaused(motion.matches));
  document.addEventListener('visibilitychange', () => {
    schedule();
    scheduleAgenda();
  });
  new MutationObserver(syncAgenda).observe(agenda, {childList: true});
  syncAgenda();
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    schedule();
    scheduleAgenda();
  }).observe(opening);
}
