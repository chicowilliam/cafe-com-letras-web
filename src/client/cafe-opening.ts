const opening = document.querySelector<HTMLElement>('[data-cafe-opening]');
const film = opening?.querySelector('.opening-film');
const controls = opening?.querySelector<HTMLElement>('.opening-controls');
const pauseButton = controls?.querySelector<HTMLButtonElement>('[data-pause]');

if (opening && film && controls && pauseButton) initOpening(opening, film, controls, pauseButton);

function initOpening(opening: HTMLElement, film: Element, controls: HTMLElement, pauseButton: HTMLButtonElement) {
  const slides = [...controls.querySelectorAll<HTMLButtonElement>('[data-slide]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 23_000 / slides.length;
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

    const next = (current + 1) % slides.length;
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
        const following = (index + 1) % slides.length;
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
      slides[current]?.removeAttribute('aria-current');
      slides[index]?.setAttribute('aria-current', 'true');
      current = index;
    }
    schedule();
  }

  function setPaused(value: boolean) {
    paused = value;
    request++;
    opening.toggleAttribute('data-paused', paused);
    pauseButton.setAttribute('aria-label', paused ? 'Reproduzir fotografias' : 'Pausar fotografias');
    schedule();
  }

  const first = frameAt(0).querySelector('img')!;
  void first.decode().catch(() => {}).then(() => {
    ready = true;
    controls.hidden = false;
    setPaused(motion.matches);
  });
  pauseButton.addEventListener('click', () => setPaused(!paused));
  slides.forEach((slide, index) => slide.addEventListener('click', () => void show(index)));
  motion.addEventListener('change', () => setPaused(motion.matches));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    schedule();
  }).observe(opening);
}
