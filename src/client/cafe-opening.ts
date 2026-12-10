const opening = document.querySelector<HTMLElement>('[data-cafe-opening]');
const film = opening?.querySelector('.opening-film');
const pauseButton = opening?.querySelector<HTMLButtonElement>('[data-pause]');

if (opening && film && pauseButton) initOpening(opening, film, pauseButton);

function initOpening(opening: HTMLElement, film: Element, pauseButton: HTMLButtonElement) {
  const photoCount = film.querySelectorAll('[data-photo]').length + 1;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 23_000 / photoCount;
  let ready = false;
  let current = 0;
  let paused = motion.matches;
  let visible = true;
  let request = 0;
  let timer: number | undefined;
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
    pauseButton.textContent = paused ? 'Reproduzir animações da abertura' : 'Pausar animações da abertura';
    schedule();
  }

  const first = frameAt(0).querySelector('img')!;
  void first.decode().catch(() => {}).then(() => {
    ready = true;
    pauseButton.hidden = false;
    setPaused(motion.matches);
  });
  pauseButton.addEventListener('click', () => setPaused(!paused));
  motion.addEventListener('change', () => setPaused(motion.matches));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    schedule();
  }).observe(opening);
}
