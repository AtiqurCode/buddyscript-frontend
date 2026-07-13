import { useEffect, useRef, useState } from "react";

/**
 * True once the element has scrolled near the viewport — stays true after,
 * it doesn't flip back off-screen. Used to defer a post's comment fetch
 * until the post is actually about to be seen, instead of firing one
 * request per post the instant a feed of dozens (or millions) of them
 * mounts.
 */
export function useInView<T extends Element>(rootMargin = "200px") {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}
