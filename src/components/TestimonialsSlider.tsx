"use client";

import { useState, useEffect, useRef } from "react";
import { Star, ChevronLeft, ChevronRight, Quote, MapPin, CheckCircle } from "lucide-react";
import { TESTIMONIALS, type Testimonial } from "@/lib/testimonials";

/**
 * TestimonialsSlider — CSS scroll-snap carousel
 *
 * Every review is rendered in the HTML and laid out in normal flow (one per
 * "page" of a horizontal scroll-snap track). That is deliberate:
 * - Non-JS crawlers (most AI answer engines) read the raw HTML. A carousel that
 *   only mounts the active slide publishes 1 review while the JSON-LD declares
 *   all of them — and text extractors drop `hidden`/`display:none` slides.
 * - With no JS at all the track still swipes/scrolls natively.
 * JS only adds: arrows, dots, keyboard, and auto-advance (paused on hover/focus,
 * off-screen, and for prefers-reduced-motion).
 */
export default function TestimonialsSlider() {
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  // Slide an arrow/dot/auto-advance is currently scrolling to. While it is set,
  // intermediate scroll positions must not overwrite `active` — otherwise the
  // counter flickers back and a quick second click computes from a stale index.
  const pendingTarget = useRef<number | null>(null);
  const total = TESTIMONIALS.length;

  // ─── Visibility Observer — stops auto-advance when off-screen ───
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // ─── Keep the dots/counter in sync with native scrolling (swipe, trackpad) ───
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!track || !track.clientWidth) return;
        // RTL scrollLeft runs 0 → negative, so compare magnitudes.
        const index = Math.max(
          0,
          Math.min(total - 1, Math.round(Math.abs(track.scrollLeft) / track.clientWidth))
        );
        if (pendingTarget.current !== null) {
          if (index !== pendingTarget.current) return; // still travelling
          pendingTarget.current = null;
        }
        setActive(index);
      });
    }
    // A swipe / wheel / drag is the user taking over: native scrolling wins again.
    const release = () => {
      pendingTarget.current = null;
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("scrollend", release);
    track.addEventListener("touchstart", release, { passive: true });
    track.addEventListener("wheel", release, { passive: true });
    track.addEventListener("pointerdown", release);
    return () => {
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("scrollend", release);
      track.removeEventListener("touchstart", release);
      track.removeEventListener("wheel", release);
      track.removeEventListener("pointerdown", release);
      cancelAnimationFrame(frame);
    };
  }, [total]);

  // Scrolls the track itself (never the page) so auto-advance can't move the viewport.
  function goTo(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const target = ((index % total) + total) % total;
    const rtl = getComputedStyle(track).direction === "rtl";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Wrapping last → first would rewind through every slide; jump instead.
    const adjacent = Math.abs(target - active) === 1;
    pendingTarget.current = target;
    track.scrollTo({
      left: (rtl ? -1 : 1) * target * track.clientWidth,
      behavior: adjacent && !reduced ? "smooth" : "auto",
    });
    setActive(target);
  }

  useEffect(() => {
    if (isPaused || !isVisible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => goTo(active + 1), 6000);
    return () => clearInterval(interval);
    // goTo reads refs + `active`; re-arming on `active` keeps a full 6s per slide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, isVisible, active]);

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(active + 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(active - 1);
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onKeyDown={handleKey}
      role="region"
      aria-roledescription="carousel"
      aria-label="آراء عملائنا"
    >
      {/* All reviews — real, visible content; one per snap page */}
      <div ref={trackRef} className="testimonials-track" tabIndex={0}>
        {TESTIMONIALS.map((t, i) => (
          <div
            key={t.id}
            className="testimonials-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} من ${total}`}
          >
            <TestimonialCard testimonial={t} />
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 mt-8">
        <button
          type="button"
          onClick={() => goTo(active - 1)}
          aria-label="التقييم السابق"
          className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:-translate-y-0.5"
          style={{
            background: "rgba(212,175,55,0.08)",
            border: "1px solid rgba(212,175,55,0.2)",
            color: "var(--color-gold-dark)",
          }}
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Dots */}
        <div className="flex items-center gap-2">
          {TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`الانتقال للتقييم ${i + 1}`}
              aria-current={active === i}
              // padded transparent hit-area (~28px) around the 8px visual pill
              className="flex items-center justify-center p-2.5 -m-2.5"
            >
              <span
                className="block transition-all"
                style={{
                  width: active === i ? "24px" : "8px",
                  height: "8px",
                  borderRadius: "4px",
                  background:
                    active === i ? "var(--color-gold)" : "rgba(10,25,47,0.2)",
                }}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => goTo(active + 1)}
          aria-label="التقييم التالي"
          className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:-translate-y-0.5"
          style={{
            background: "rgba(212,175,55,0.08)",
            border: "1px solid rgba(212,175,55,0.2)",
            color: "var(--color-gold-dark)",
          }}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Counter */}
      <p
        className="text-center text-xs mt-4"
        style={{ color: "rgba(10,25,47,0.62)" }}
        aria-live="polite"
      >
        {active + 1} من {total}
      </p>
    </div>
  );
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <article
      className="glass-card p-8 md:p-10 h-full"
      style={{ minHeight: "320px" }}
    >
      {/* Quote icon */}
      <Quote
        className="w-8 h-8 mb-4 opacity-30"
        style={{ color: "var(--color-gold-dark)" }}
        aria-hidden="true"
      />

      {/* Stars */}
      <div
        className="flex items-center gap-1 mb-4"
        aria-label={`تقييم ${testimonial.rating} من ٥`}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className="w-4 h-4"
            style={{
              color: i < testimonial.rating ? "var(--color-gold)" : "rgba(10,25,47,0.15)",
              fill: i < testimonial.rating ? "var(--color-gold)" : "transparent",
            }}
          />
        ))}
        <time
          dateTime={testimonial.date}
          className="text-xs ms-2"
          style={{ color: "rgba(10,25,47,0.62)" }}
        >
          {testimonial.date}
        </time>
      </div>

      {/* Text */}
      <p
        className="text-sm md:text-base leading-loose mb-6"
        style={{ color: "rgba(10,25,47,0.78)" }}
      >
        {testimonial.text}
      </p>

      {/* Footer */}
      <div
        className="flex items-center gap-4 pt-5"
        style={{ borderTop: "1px solid rgba(10,25,47,0.06)" }}
      >
        {/* Initials avatar */}
        <span
          className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-base shrink-0"
          style={{
            background:
              "linear-gradient(135deg, var(--color-gold), var(--color-gold-dark))",
            color: "var(--color-navy-dark)",
          }}
        >
          {testimonial.initials}
        </span>

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-bold truncate">{testimonial.name}</h3>
            <CheckCircle
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: "var(--color-success)" }}
              aria-label="عميل موثّق"
            />
          </div>
          <div
            className="flex items-center gap-2 text-xs flex-wrap"
            style={{ color: "rgba(10,25,47,0.55)" }}
          >
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {testimonial.district}
            </span>
            <span>·</span>
            <span style={{ color: "var(--color-gold-dark)" }}>
              {testimonial.serviceType}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
