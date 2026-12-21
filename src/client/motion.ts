const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const activeReveals = new WeakMap<HTMLElement, Animation>();

export function motionTiming(token = '--motion-reveal') {
  const styles = getComputedStyle(document.documentElement);
  return {
    duration: parseFloat(styles.getPropertyValue(token)),
    easing: styles.getPropertyValue('--ease-ui').trim() || 'ease-out',
  };
}

export function animateReveal(element: HTMLElement | null | undefined) {
  if (!element || reducedMotion.matches || document.body.dataset.input === 'keyboard' || !element.animate) return;
  activeReveals.get(element)?.cancel();
  const animation = element.animate([{ opacity: .86 }, { opacity: 1 }], motionTiming());
  activeReveals.set(element, animation);
}
