"use client";

import { useEffect, useRef, useState } from "react";

interface Stat {
  value: number;
  suffix?: string;
  label: string;
  icon?: React.ReactNode;
}

interface StatsCounterProps {
  stats: Stat[];
  duration?: number; // animation duration in ms
}

type Phase = "static" | "armed" | "running";

/**
 * StatsCounter — count-up animation that never lies to a crawler.
 *
 * The server HTML (and the first client paint) always shows the REAL values.
 * Most AI crawlers do not run JavaScript, so a counter that starts at 0 and
 * waits for an IntersectionObserver publishes "٠+ مشروع منجز" as a fact.
 *
 * The count-up is a client-only enhancement: after hydration, a counter that is
 * still off-screen is reset to 0 ("armed") and plays once it scrolls into view.
 * A counter already on screen at hydration keeps its real value (no replay).
 * INP-safe (requestAnimationFrame) and respects prefers-reduced-motion.
 */
export default function StatsCounter({ stats, duration = 1800 }: StatsCounterProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("static");

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = node.getBoundingClientRect();
    const onScreen = rect.top < window.innerHeight && rect.bottom > 0;
    if (onScreen) return; // already visible — leave the real numbers alone

    setPhase("armed");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPhase("running");
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="grid grid-cols-2 md:grid-cols-4 gap-6"
    >
      {stats.map((stat, i) => (
        <StatItem key={i} stat={stat} phase={phase} duration={duration} />
      ))}
    </div>
  );
}

function StatItem({
  stat,
  phase,
  duration,
}: {
  stat: Stat;
  phase: Phase;
  duration: number;
}) {
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    if (phase !== "running") return;

    let startTime: number | null = null;
    let frameId: number;

    function tick(timestamp: number) {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimated(Math.round(stat.value * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [phase, stat.value, duration]);

  // "static" (SSR, first paint, reduced motion, already on screen) = real value.
  const current = phase === "static" ? stat.value : animated;

  return (
    <div className="glass-card p-6 text-center">
      {stat.icon && (
        <span
          className="block mb-3 mx-auto w-fit"
          style={{ color: "var(--color-gold)" }}
          aria-hidden="true"
        >
          {stat.icon}
        </span>
      )}
      <span
        className="text-3xl md:text-4xl font-black block mb-1"
        style={{ color: "var(--color-navy)" }}
      >
        {current.toLocaleString("ar-SA")}
        {stat.suffix && (
          <span style={{ color: "var(--color-gold-dark)" }}>{stat.suffix}</span>
        )}
      </span>
      <span className="text-xs md:text-sm" style={{ color: "rgba(10,25,47,0.6)" }}>
        {stat.label}
      </span>
    </div>
  );
}
