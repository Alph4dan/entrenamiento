import { useEffect } from 'react';

// Fallback con IntersectionObserver para mostrar degradados de desplazamiento
// cuando el navegador no soporta animation-timeline: scroll().
export function useScrollFade(ref, depKey) {
  useEffect(() => {
    const scroller = ref.current;
    if (!scroller || window.CSS?.supports?.('animation-timeline', 'scroll()')) return;
    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          if (target === first) scroller.classList.toggle('more-start', intersectionRatio < 1);
          if (target === last) scroller.classList.toggle('more-end', intersectionRatio < 1);
        }
      },
      { root: scroller, threshold: 1, rootMargin: '1px' }
    );

    observer.observe(first);
    observer.observe(last);
    return () => {
      observer.disconnect();
      scroller.classList.remove('more-start', 'more-end');
    };
  }, [ref, depKey]);
}
