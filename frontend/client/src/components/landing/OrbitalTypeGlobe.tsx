"use client";

import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface TextRingConfig {
  text: string;
  latitudeDeg: number; // -58 .. +58
  baseSpeed: number;
  color: string;
  fontSize: number;
  weight: number;
}

const TEXT_RINGS: readonly TextRingConfig[] = [
  {
    text: "AI BRIEF ANALYSIS • STRUCTURED SCOPE • ",
    latitudeDeg: -58,
    baseSpeed: 0.24,
    color: "rgba(139, 156, 255, 0.94)",
    fontSize: 10.5,
    weight: 600,
  },
  {
    text: "CONFIRMED • UNCLEAR • MISSING REQUIREMENTS • ",
    latitudeDeg: -39,
    baseSpeed: -0.2,
    color: "rgba(196, 181, 253, 0.94)",
    fontSize: 11.5,
    weight: 700,
  },
  {
    text: "SMART CLARIFICATION • TALENT MATCHING • ",
    latitudeDeg: -20,
    baseSpeed: 0.22,
    color: "rgba(244, 246, 252, 0.94)",
    fontSize: 12.5,
    weight: 700,
  },
  {
    text: "FROM CHAOS TO CLARITY • BRIEFREADY • ",
    latitudeDeg: 0,
    baseSpeed: -0.18,
    color: "rgba(255, 255, 255, 0.98)",
    fontSize: 15,
    weight: 800,
  },
  {
    text: "CLIENT & SPECIALIST WORKSPACES • ",
    latitudeDeg: 20,
    baseSpeed: 0.21,
    color: "rgba(244, 246, 252, 0.94)",
    fontSize: 12.5,
    weight: 700,
  },
  {
    text: "VERSIONED PREVIEWS • VISUAL ANNOTATIONS • ",
    latitudeDeg: 39,
    baseSpeed: -0.22,
    color: "rgba(196, 181, 253, 0.94)",
    fontSize: 11.5,
    weight: 700,
  },
  {
    text: "GATED MILESTONES • PHASE APPROVALS • ",
    latitudeDeg: 58,
    baseSpeed: 0.25,
    color: "rgba(139, 156, 255, 0.94)",
    fontSize: 10.5,
    weight: 600,
  },
];

interface RingState {
  angle: number;
  twistVelocity: number;
  swell: number;
  swellVelocity: number;
  pulseDelay: number;
  pulseTriggered: boolean;
}

export function OrbitalTypeGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const stateRef = useRef({
    rotX: 0.12,
    rotY: 0,
    velX: 0,
    velY: 0.0025,
    isDragging: false,
    dragDistance: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    pointerDownY: 0,
    rings: TEXT_RINGS.map(
      (_, i): RingState => ({
        angle: i * 0.45,
        twistVelocity: 0,
        swell: 0,
        swellVelocity: 0,
        pulseDelay: 0,
        pulseTriggered: false,
      })
    ),
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = 560;
    let height = 560;
    let dpr = 1;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(280, Math.round(rect.width));
      height = Math.max(280, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    let rafId: number | null = null;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;

      if (!shouldReduceMotion) {
        if (!s.isDragging) {
          s.rotY += s.velY;
          s.rotX += s.velX;
          s.velY = s.velY * 0.94 + 0.0022 * 0.06;
          s.velX *= 0.92;
          // Gently relax tilt so orbit rings stay straight and crisp
          s.rotX += (0.12 - s.rotX) * 0.025;
        }

        // Keep vertical tilt gentle so text never appears upside down
        s.rotX = Math.max(-0.42, Math.min(0.42, s.rotX));

        for (let i = 0; i < TEXT_RINGS.length; i++) {
          const cfg = TEXT_RINGS[i];
          const ring = s.rings[i];

          if (ring.pulseTriggered) {
            ring.pulseDelay -= dt;
            if (ring.pulseDelay <= 0) {
              ring.pulseTriggered = false;
              ring.twistVelocity += (cfg.baseSpeed >= 0 ? 1 : -1) * 6.8;
              ring.swellVelocity += 1.5;
            }
          }

          ring.angle += (cfg.baseSpeed + ring.twistVelocity) * dt;
          ring.twistVelocity *= Math.pow(0.06, dt);

          const springForce = -48 * ring.swell - 8.5 * ring.swellVelocity;
          ring.swellVelocity += springForce * dt;
          ring.swell += ring.swellVelocity * dt;
        }
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const globeRadius = Math.min(width, height) * 0.34;
      const cosX = Math.cos(s.rotX);
      const sinX = Math.sin(s.rotX);
      const cosY = Math.cos(s.rotY);
      const sinY = Math.sin(s.rotY);

      const projectPoint = (px: number, py: number, pz: number) => {
        const x1 = px * cosY + pz * sinY;
        const z1 = -px * sinY + pz * cosY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;
        const perspective = 1050 / (1050 - z2);
        return {
          sx: cx + x1 * perspective,
          sy: cy + y2 * perspective,
          z: z2,
          scale: perspective,
        };
      };

      // Outer atmospheric halo
      const haloGrad = ctx.createRadialGradient(
        cx,
        cy,
        globeRadius * 0.45,
        cx,
        cy,
        globeRadius * 1.95
      );
      haloGrad.addColorStop(0, "rgba(36, 63, 158, 0.28)");
      haloGrad.addColorStop(0.45, "rgba(112, 71, 199, 0.16)");
      haloGrad.addColorStop(1, "rgba(8, 13, 27, 0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius * 1.95, 0, Math.PI * 2);
      ctx.fill();

      interface ProjectedGlyph {
        char: string;
        sx: number;
        sy: number;
        z: number;
        alpha: number;
        fontSize: number;
        weight: number;
        color: string;
        tiltAngle: number;
        squashX: number;
      }

      const backGlyphs: ProjectedGlyph[] = [];
      const frontGlyphs: ProjectedGlyph[] = [];

      const scaleFactor = Math.min(width, height) / 400;

      for (let rIdx = 0; rIdx < TEXT_RINGS.length; rIdx++) {
        const cfg = TEXT_RINGS[rIdx];
        const ring = s.rings[rIdx];
        const latRad = (cfg.latitudeDeg * Math.PI) / 180;
        const ringRadius = globeRadius * (1.24 + Math.max(-0.04, ring.swell * 0.22));
        const yBase = Math.sin(latRad) * ringRadius * 0.94;
        const rLat = Math.cos(latRad) * ringRadius;

        const chars = Array.from(cfg.text);
        const step = (Math.PI * 2) / chars.length;

        for (let cIdx = 0; cIdx < chars.length; cIdx++) {
          const ch = chars[cIdx];
          if (ch === " ") continue;

          // px = sin(theta), pz = cos(theta) ensures front-facing text reads straight left-to-right (upright)
          const theta = ring.angle + cIdx * step;
          const px = Math.sin(theta) * rLat;
          const pz = Math.cos(theta) * rLat;
          const py = yBase;

          const p = projectPoint(px, py, pz);

          // Tangential derivative for gentle upright curve & foreshortening
          const tx = Math.cos(theta);
          const tz = -Math.sin(theta);
          const pNext = projectPoint(px + tx * 4, py, pz + tz * 4);
          const dx = pNext.sx - p.sx;
          const dy = pNext.sy - p.sy;
          const tangentLen = Math.hypot(dx, dy) || 1;

          // Keep every glyph strictly upright (never upside-down / inverted)
          let tiltAngle = Math.atan2(dy, dx);
          if (dx < 0) {
            tiltAngle += Math.PI;
          }

          const depthNorm = p.z / ringRadius; // -1 (back) .. +1 (front)
          const isFront = depthNorm >= -0.04;
          const alpha = isFront
            ? 0.45 + 0.55 * Math.min(1, (depthNorm + 0.12) / 1.02)
            : Math.max(0.06, 0.2 + depthNorm * 0.16);

          const glyph: ProjectedGlyph = {
            char: ch,
            sx: p.sx,
            sy: p.sy,
            z: p.z,
            alpha,
            fontSize: cfg.fontSize * scaleFactor * p.scale * (1 + ring.swell * 0.08),
            weight: cfg.weight,
            color: cfg.color,
            tiltAngle,
            squashX: Math.max(0.32, Math.min(1.04, tangentLen / 4)),
          };

          if (isFront) {
            frontGlyphs.push(glyph);
          } else {
            backGlyphs.push(glyph);
          }
        }
      }

      const drawGlyph = (g: ProjectedGlyph) => {
        ctx.save();
        ctx.translate(g.sx, g.sy);
        ctx.rotate(g.tiltAngle);
        ctx.scale(g.squashX, 1);
        ctx.globalAlpha = g.alpha;
        ctx.fillStyle = g.color;
        ctx.font = `${g.weight} ${g.fontSize.toFixed(1)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(g.char, 0, 0);
        ctx.restore();
      };

      // 1. Back-hemisphere glyphs behind the globe
      backGlyphs.sort((a, b) => a.z - b.z);
      for (const g of backGlyphs) drawGlyph(g);

      // 2. Core turning globe sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
      const sphereGrad = ctx.createRadialGradient(
        cx - globeRadius * 0.32,
        cy - globeRadius * 0.34,
        globeRadius * 0.08,
        cx,
        cy,
        globeRadius
      );
      sphereGrad.addColorStop(0, "#3D5AFE");
      sphereGrad.addColorStop(0.28, "#243F9E");
      sphereGrad.addColorStop(0.68, "#101936");
      sphereGrad.addColorStop(1, "#060A17");
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // Wireframe meridians & parallels inside sphere
      ctx.clip();
      ctx.strokeStyle = "rgba(139, 156, 255, 0.24)";
      ctx.lineWidth = 1;

      for (let lat = -60; lat <= 60; lat += 30) {
        const lRad = (lat * Math.PI) / 180;
        const rL = Math.cos(lRad) * globeRadius;
        const yL = Math.sin(lRad) * globeRadius;
        ctx.beginPath();
        for (let a = 0; a <= 48; a++) {
          const ang = (a / 48) * Math.PI * 2;
          const pt = projectPoint(Math.sin(ang) * rL, yL, Math.cos(ang) * rL);
          if (a === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.stroke();
      }

      for (let m = 0; m < 6; m++) {
        const mAng = (m / 6) * Math.PI;
        ctx.beginPath();
        for (let a = 0; a <= 48; a++) {
          const phi = (a / 48) * Math.PI * 2;
          const x = Math.cos(phi) * Math.cos(mAng) * globeRadius;
          const y = Math.sin(phi) * globeRadius;
          const z = Math.cos(phi) * Math.sin(mAng) * globeRadius;
          const pt = projectPoint(x, y, z);
          if (a === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Glowing sphere rim
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
      const rimGrad = ctx.createLinearGradient(
        cx - globeRadius,
        cy - globeRadius,
        cx + globeRadius,
        cy + globeRadius
      );
      rimGrad.addColorStop(0, "rgba(139, 156, 255, 0.7)");
      rimGrad.addColorStop(0.5, "rgba(112, 71, 199, 0.45)");
      rimGrad.addColorStop(1, "rgba(36, 63, 158, 0.25)");
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // 3. Front-hemisphere upright text rings wrapping across the globe
      frontGlyphs.sort((a, b) => a.z - b.z);
      for (const g of frontGlyphs) drawGlyph(g);

      ctx.restore();

      if (!shouldReduceMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [shouldReduceMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = stateRef.current;
    s.isDragging = true;
    s.dragDistance = 0;
    s.lastPointerX = e.clientX;
    s.lastPointerY = e.clientY;
    s.pointerDownY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    const dx = e.clientX - s.lastPointerX;
    const dy = e.clientY - s.lastPointerY;
    s.lastPointerX = e.clientX;
    s.lastPointerY = e.clientY;
    s.dragDistance += Math.hypot(dx, dy);

    s.rotY += dx * 0.0085;
    s.rotX = Math.max(-0.42, Math.min(0.42, s.rotX + dy * 0.005));
    s.velY = dx * 0.0085;
    s.velX = dy * 0.004;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (s.dragDistance < 8 && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const relY = (s.pointerDownY - rect.top) / rect.height;
      const targetRing = Math.max(
        0,
        Math.min(TEXT_RINGS.length - 1, Math.round(relY * (TEXT_RINGS.length - 1)))
      );
      s.rings.forEach((ring, idx) => {
        ring.pulseDelay = Math.abs(idx - targetRing) * 0.075;
        ring.pulseTriggered = true;
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative mx-auto flex aspect-square w-full max-w-[580px] lg:max-w-[640px] items-center justify-center"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="Interactive turning BriefReady clarity globe — drag to spin or click to pulse rings"
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
      />
    </div>
  );
}
