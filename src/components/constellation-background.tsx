"use client";

import * as React from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  accent: boolean;
}

const LINK_DISTANCE = 150;
const GRAB_DISTANCE = 180;
const LINK_DISTANCE_SQ = LINK_DISTANCE * LINK_DISTANCE;
const GRAB_DISTANCE_SQ = GRAB_DISTANCE * GRAB_DISTANCE;

export function ConstellationBackground() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    let prefersReduced = reducedMotionQuery.matches;
    let isDark = document.documentElement.classList.contains("dark");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -9999, y: -9999, active: false };
    let particles: Particle[] = [];
    let rafId = 0;

    const createParticles = (w: number, h: number): Particle[] => {
      const targetCount = Math.min(
        52,
        Math.max(18, Math.floor((w * h) / 28000))
      );
      const list: Particle[] = [];
      for (let i = 0; i < targetCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.25 + Math.random() * 0.35;
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.3 + Math.random() * 2.1,
          accent: i % 5 === 0, // Subtle burnt-orange accent on 20% of nodes in dark mode
        });
      }
      return list;
    };

    const syncSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    };

    const drawFrame = (advance: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const nodeRgb = isDark ? "244, 244, 245" : "20, 20, 19";
      const accentRgb = isDark ? "249, 115, 22" : "194, 65, 12";
      const nodeAlpha = isDark ? 0.16 : 0.14;
      const maxEdgeAlpha = isDark ? 0.11 : 0.095;
      const maxGrabAlpha = isDark ? 0.18 : 0.14;

      if (advance) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < -10) p.x = width + 10;
          else if (p.x > width + 10) p.x = -10;

          if (p.y < -10) p.y = height + 10;
          else if (p.y > height + 10) p.y = -10;
        }
      }

      ctx.lineWidth = 1.1;

      // Connect nearby particles
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < LINK_DISTANCE_SQ) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / LINK_DISTANCE) * maxEdgeAlpha;
            ctx.strokeStyle = `rgba(${nodeRgb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Subtle grab web toward pointer
        if (pointer.active) {
          const dx = a.x - pointer.x;
          const dy = a.y - pointer.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < GRAB_DISTANCE_SQ) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / GRAB_DISTANCE) * maxGrabAlpha;
            const grabRgb = isDark && a.accent ? accentRgb : nodeRgb;
            ctx.strokeStyle = `rgba(${grabRgb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw soft particle dots
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.fillStyle =
          isDark && p.accent
            ? `rgba(${accentRgb}, ${(nodeAlpha + 0.04).toFixed(3)})`
            : `rgba(${nodeRgb}, ${nodeAlpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = () => {
      if (prefersReduced || document.visibilityState === "hidden") {
        rafId = 0;
        return;
      }
      drawFrame(true);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReduced) {
        drawFrame(false);
        return;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onMouseLeave = () => {
      pointer.active = false;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      stopLoop();
      startLoop();
    };

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
      if (prefersReduced) drawFrame(false);
    });

    syncSize();
    startLoop();

    window.addEventListener("resize", syncSize, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotionQuery.addEventListener("change", onMotionChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      stopLoop();
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
