import { useEffect, useRef, type ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * Fades a block in as it comes up the page. The block starts hidden, so the
 * reveal has to be fail-safe: if the browser has no IntersectionObserver, if
 * the visitor asked for less motion, or if the block is already on screen when
 * it mounts, it is shown at once instead of waiting for a scroll that may
 * never come.
 */
function Reveal({ children, className = "" }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      el.classList.add("active");
      return;
    }

    // Already in view (or just below the fold) when it mounts: show it now.
    const box = el.getBoundingClientRect();

    if (box.top < window.innerHeight * 1.25) {
      el.classList.add("active");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add("active");
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -10% 0px" }
    );

    observer.observe(el);

    return () => observer.unobserve(el);
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}

export default Reveal;
