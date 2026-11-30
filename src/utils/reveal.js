// v-reveal: плавное появление блока при прокрутке. v-reveal="150" — задержка в мс.
let observer;

function getObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return observer;
  observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        observer.unobserve(e.target);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  return observer;
}

export const reveal = {
  mounted(el, binding) {
    const obs = getObserver();
    if (!obs || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.classList.add('reveal');
    if (binding.value) el.style.transitionDelay = `${binding.value}ms`;
    obs.observe(el);
  },
  unmounted(el) {
    observer?.unobserve(el);
  },
};
