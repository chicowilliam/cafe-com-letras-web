export function initHomeFeatures() {
  const group = document.querySelector<HTMLElement>('[data-home-features]');
  const tabs = document.querySelector<HTMLElement>('[data-feature-pickers]');
  if (!group || !tabs) return;
  const panels = [...group.querySelectorAll<HTMLElement>('[data-feature]')];
  const compact = matchMedia('(width < 1024px)');
  let selected = 0;
  const buttons = [...tabs.querySelectorAll<HTMLAnchorElement>('a')];
  if (buttons.length !== panels.length) return;
  panels.forEach((panel, i) => {
    const button = buttons[i]!;
    button.id = `${panel.id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    button.removeAttribute('aria-current');
    const image = document.createElement('img');
    image.alt = '';
    image.decoding = 'async';
    button.prepend(image);
    const updateImage = () => {
      if (!compact.matches) {
        image.removeAttribute('src');
        return;
      }
      const source = panel.querySelector<HTMLImageElement>('[data-feature-thumb]');
      const src = source?.dataset.featureThumb;
      if (src && image.getAttribute('src') !== src) image.src = src;
      image.style.objectPosition = source?.style.objectPosition ?? '';
    };
    new MutationObserver(updateImage).observe(panel, {childList:true});
    compact.addEventListener('change', updateImage);
    updateImage();
  });

  function select(index: number, focus = false) {
    selected = index;
    panels.forEach((panel, i) => {
      const button = buttons[i]!;
      const active = i === selected;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panel.hidden = compact.matches && !active;
      if (compact.matches) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', button.id);
      } else {
        panel.removeAttribute('role');
        panel.removeAttribute('aria-labelledby');
      }
    });
    if (focus) buttons[index]?.focus();
  }
  tabs.setAttribute('role', 'tablist');
  tabs.addEventListener('click', event => {
    const index = buttons.indexOf((event.target as HTMLElement).closest('a')!);
    if (index >= 0) {event.preventDefault();select(index);}
  });
  tabs.addEventListener('keydown', event => {
    if (event.key === ' ') {
      event.preventDefault();
      select(selected);
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const offset = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2}[event.key];
    select(event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (selected + (offset ?? 0) + buttons.length) % buttons.length, true);
  });
  compact.addEventListener('change', () => {
    const active = document.activeElement;
    if (compact.matches) {
      const index = panels.findIndex(panel => panel.contains(active));
      if (index >= 0) select(index);
      else select(selected);
    } else {
      const focusedTab = buttons.includes(active as HTMLAnchorElement);
      select(selected);
      if (focusedTab) panels[selected]?.querySelector<HTMLElement>('a,summary')?.focus({preventScroll:true});
    }
  });
  group.dataset.ready = '';
  select(Math.max(0, panels.findIndex(panel => location.hash === `#${panel.id}`)));

  const filters = document.querySelector<HTMLElement>('[data-week-filters]');
  const week = document.querySelector<HTMLElement>('[data-home="v2week"]');
  if (!filters || !week) return;
  let category = 'all';
  const apply = () => {
    week.querySelectorAll<HTMLElement>('[data-week-category]').forEach(row => {
      row.hidden = category !== 'all' && row.dataset.weekCategory !== category;
    });
    const empty = document.querySelector<HTMLElement>('[data-week-empty]');
    if (empty) empty.hidden = !!week.querySelector('li:not([hidden])');
  };
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-week-filter]');
    if (!button) return;
    category = button.dataset.weekFilter ?? 'all';
    for (const control of filters.querySelectorAll('button')) control.setAttribute('aria-pressed', String(control === button));
    apply();
  });
  new MutationObserver(apply).observe(week, {childList:true});
}
