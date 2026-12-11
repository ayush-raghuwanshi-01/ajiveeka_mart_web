import React, { useRef, useState, useEffect } from "react";

/**
 * Renders children only when the section scrolls into view.
 * Uses IntersectionObserver for zero-cost until visible.
 * 
 * Props:
 *  - height: placeholder height before loading (default "400px")
 *  - rootMargin: how early to trigger (default "200px" = 200px before visible)
 */
function LazySection({ children, height = "400px", rootMargin = "200px" }) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [rootMargin]);

  if (isVisible) return <>{children}</>;

  return <div ref={ref} style={{ minHeight: height }} />;
}

export default LazySection;
