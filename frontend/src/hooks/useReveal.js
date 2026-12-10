import { useEffect } from 'react';

export function useReveal(depKey) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.reveal, .photo-reveal'));
    if (!els.length) return;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver !== 'function') {
      els.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= (window.innerHeight || 800)) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [depKey]);
}

export function useParallax(ref, maxOffset = 22) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = null;
    function update() {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const viewH = window.innerHeight || 800;
      if (rect.bottom < 0 || rect.top > viewH) return;
      const centerRatio = (rect.top + rect.height / 2 - viewH / 2) / viewH;
      const offset = Math.max(-maxOffset, Math.min(maxOffset, centerRatio * -maxOffset));
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }

    function onScroll() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [ref, maxOffset]);
}
