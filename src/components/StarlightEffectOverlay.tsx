import React, { useEffect, useRef } from 'react';

interface StarlightEffectOverlayProps {
  enabled: boolean;
}

interface CelestialStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  twinkleSpeed: number;
  color: string;
  haloColor: string;
  kind: 'diamond' | 'pearl' | 'rose' | 'cluster';
  connectable: boolean;
}

interface StardustComet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  color: string;
}

interface TouchBurstStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
  color: string;
  rotation: number;
  rotSpeed: number;
}

const FEMININE_STAR_PALETTE = [
  { color: '#FFF7DF', halo: 'rgba(245, 212, 134, 0.55)', kind: 'diamond' as const },
  { color: '#D9A74A', halo: 'rgba(212, 164, 72, 0.45)', kind: 'diamond' as const },
  { color: '#E8A8B8', halo: 'rgba(232, 168, 184, 0.48)', kind: 'rose' as const },
  { color: '#D8C2E8', halo: 'rgba(216, 194, 232, 0.42)', kind: 'pearl' as const },
  { color: '#FFFFFF', halo: 'rgba(255, 240, 218, 0.62)', kind: 'cluster' as const },
];

export const StarlightEffectOverlay: React.FC<StarlightEffectOverlayProps> = ({ enabled }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let isMobile = false;
    let isHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastFrameTime = 0;
    let time = 0;

    const stars: CelestialStar[] = [];
    const comets: StardustComet[] = [];
    const burstStars: TouchBurstStar[] = [];
    let nextCometAt = 2.0;
    let lastTrailX = -999;
    let lastTrailY = -999;

    const buildStars = () => {
      stars.length = 0;
      const count = width < 640 ? 34 : width < 1024 ? 54 : 76;
      for (let i = 0; i < count; i++) {
        const swatch = FEMININE_STAR_PALETTE[i % FEMININE_STAR_PALETTE.length];
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.24,
          vy: -(Math.random() * 0.2 + 0.06),
          size:
            swatch.kind === 'diamond'
              ? Math.random() * 3.1 + 1.8
              : swatch.kind === 'cluster'
              ? Math.random() * 2.4 + 1.4
              : Math.random() * 2.2 + 1.2,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: Math.random() * 0.04 + 0.018,
          color: swatch.color,
          haloColor: swatch.halo,
          kind: swatch.kind,
          connectable: i % 3 === 0,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      const maxDpr = width < 640 ? 1.25 : width < 1024 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
    };

    const spawnBurst = (x: number, y: number, count: number) => {
      if (prefersReduced) return;
      for (let i = 0; i < count; i++) {
        if (burstStars.length >= 90) break;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const speed = 0.7 + Math.random() * 2.1;
        const swatch = FEMININE_STAR_PALETTE[Math.floor(Math.random() * FEMININE_STAR_PALETTE.length)];
        burstStars.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.45,
          size: 1.8 + Math.random() * 2.7,
          life: 1,
          decay: 0.016 + Math.random() * 0.014,
          color: swatch.color,
          rotation: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.09,
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced || isCoarsePointer || e.pointerType === 'touch') return;
      const dx = e.clientX - lastTrailX;
      const dy = e.clientY - lastTrailY;
      if (dx * dx + dy * dy > 420 && burstStars.length < 70) {
        lastTrailX = e.clientX;
        lastTrailY = e.clientY;
        const swatch = FEMININE_STAR_PALETTE[Math.floor(Math.random() * FEMININE_STAR_PALETTE.length)];
        burstStars.push({
          x: e.clientX + (Math.random() - 0.5) * 10,
          y: e.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.55,
          vy: -(0.35 + Math.random() * 0.65),
          size: 1.6 + Math.random() * 2.4,
          life: 1,
          decay: 0.022 + Math.random() * 0.012,
          color: swatch.color,
          rotation: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.07,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      spawnBurst(e.clientX, e.clientY, isMobile ? 7 : 10);
    };

    const onVisibilityChange = () => {
      isHidden = document.hidden;
      if (!isHidden && !prefersReduced && !rafId) {
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const drawFourPointStar = (
      x: number,
      y: number,
      size: number,
      alpha: number,
      color: string,
      rotation = 0
    ) => {
      ctx.save();
      ctx.translate(x, y);
      if (rotation) ctx.rotate(rotation);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.beginPath();
      const outer = size * 2.8;
      const inner = size * 0.34;
      ctx.moveTo(0, -outer);
      ctx.quadraticCurveTo(inner, -inner, outer, 0);
      ctx.quadraticCurveTo(inner, inner, 0, outer);
      ctx.quadraticCurveTo(-inner, inner, -outer, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -outer);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 160;
    moonCanvas.height = 160;
    const moonCtx = moonCanvas.getContext('2d');
    if (moonCtx) {
      const mcx = 80;
      const mcy = 80;
      const mr = 48;
      const mGrad = moonCtx.createRadialGradient(mcx - 10, mcy - 8, 6, mcx, mcy, mr * 1.15);
      mGrad.addColorStop(0, '#FFF8E6');
      mGrad.addColorStop(0.58, '#E6BF78');
      mGrad.addColorStop(1, 'rgba(223, 181, 110, 0.2)');
      moonCtx.fillStyle = mGrad;
      moonCtx.beginPath();
      moonCtx.arc(mcx, mcy, mr, 0, Math.PI * 2);
      moonCtx.fill();

      moonCtx.globalCompositeOperation = 'destination-out';
      moonCtx.beginPath();
      moonCtx.arc(mcx + mr * 0.36, mcy - mr * 0.14, mr * 0.84, 0, Math.PI * 2);
      moonCtx.fill();
      moonCtx.globalCompositeOperation = 'source-over';
    }

    const drawDelicateCrescent = (x: number, y: number, r: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.42 + Math.sin(time * 0.15) * 0.06);
      ctx.globalAlpha = alpha;

      // Soft ambient pearlescent halo around the crescent
      const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.2);
      halo.addColorStop(0, 'rgba(255, 240, 206, 0.45)');
      halo.addColorStop(0.55, 'rgba(232, 168, 184, 0.18)');
      halo.addColorStop(1, 'rgba(232, 168, 184, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
      ctx.fill();

      const drawSize = r * 3.3;
      ctx.drawImage(moonCanvas, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    };

    const spawnComet = () => {
      const fromLeft = Math.random() > 0.35;
      const startX = fromLeft ? Math.random() * width * 0.65 : width * (0.4 + Math.random() * 0.45);
      const startY = Math.random() * height * 0.42;
      const speed = isMobile ? 6.8 : 9.4;
      const paletteColors = ['#EBD09B', '#F0B6C5', '#E0CAF0'];
      comets.push({
        x: startX,
        y: startY,
        vx: fromLeft ? speed : -speed * 0.85,
        vy: speed * 0.38,
        length: isMobile ? 105 : 175,
        life: 0,
        color: paletteColors[Math.floor(Math.random() * paletteColors.length)],
      });
    };

    const render = (now = 0) => {
      if (isHidden) {
        rafId = 0;
        return;
      }

      if (!prefersReduced && isMobile && lastFrameTime && now - lastFrameTime < 32) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      time += prefersReduced ? 0 : 0.022;
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle rose-quartz & lilac cosmic mist drifting gently at corners
      const nebulaA = ctx.createRadialGradient(
        width * (0.85 + Math.sin(time * 0.2) * 0.05),
        height * (0.18 + Math.cos(time * 0.16) * 0.04),
        0,
        width * 0.85,
        height * 0.18,
        Math.min(width, height) * 0.48
      );
      nebulaA.addColorStop(0, 'rgba(232, 168, 184, 0.09)');
      nebulaA.addColorStop(0.5, 'rgba(216, 194, 232, 0.05)');
      nebulaA.addColorStop(1, 'rgba(216, 194, 232, 0)');
      ctx.fillStyle = nebulaA;
      ctx.fillRect(0, 0, width, height);

      const nebulaB = ctx.createRadialGradient(
        width * (0.14 + Math.cos(time * 0.18) * 0.04),
        height * (0.78 + Math.sin(time * 0.22) * 0.04),
        0,
        width * 0.14,
        height * 0.78,
        Math.min(width, height) * 0.44
      );
      nebulaB.addColorStop(0, 'rgba(235, 208, 155, 0.09)');
      nebulaB.addColorStop(0.55, 'rgba(232, 178, 194, 0.04)');
      nebulaB.addColorStop(1, 'rgba(235, 208, 155, 0)');
      ctx.fillStyle = nebulaB;
      ctx.fillRect(0, 0, width, height);

      // 2. Delicate poetic crescent moon glint in upper-right celestial sky
      if (width >= 420) {
        drawDelicateCrescent(
          width * 0.9,
          height * 0.19,
          Math.min(34, width * 0.028),
          0.34 + Math.sin(time * 0.65) * 0.08
        );
      }

      // 3. Gossamer constellation threads linking nearby luminous stars
      const maxDist = isMobile ? 95 : 135;
      const maxDistSq = maxDist * maxDist;
      ctx.save();
      ctx.lineWidth = 0.65;
      for (let i = 0; i < stars.length; i++) {
        const a = stars[i];
        if (!a.connectable) continue;
        for (let j = i + 1; j < stars.length; j++) {
          const b = stars[j];
          if (!b.connectable) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxDistSq) {
            const lineAlpha = (1 - Math.sqrt(dSq) / maxDist) * 0.22;
            ctx.strokeStyle = `rgba(218, 176, 108, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // 4. Floating feminine diamond stars, rose-gold specks & pearlescent halos
      for (const s of stars) {
        if (!prefersReduced) {
          s.x += s.vx + Math.sin(time * 0.7 + s.phase) * 0.14;
          s.y += s.vy;
          s.phase += s.twinkleSpeed;

          if (s.y < -20) {
            s.y = height + 20;
            s.x = Math.random() * width;
          }
          if (s.x < -20) s.x = width + 20;
          if (s.x > width + 20) s.x = -20;
        }

        const twinkle = 0.35 + Math.pow(0.5 + 0.5 * Math.sin(s.phase * 2.1), 1.6) * 0.65;

        // Soft luminous halo behind star
        const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size * 4.2);
        halo.addColorStop(0, s.haloColor);
        halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.save();
        ctx.globalAlpha = twinkle * 0.75;
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (s.kind === 'diamond' || s.kind === 'cluster') {
          drawFourPointStar(s.x, s.y, s.size, twinkle * 0.92, s.color, Math.sin(time + s.phase) * 0.18);
          if (s.kind === 'cluster') {
            drawFourPointStar(
              s.x + s.size * 3.1,
              s.y - s.size * 2.4,
              s.size * 0.48,
              twinkle * 0.72,
              '#E8A8B8'
            );
          }
        } else {
          ctx.save();
          ctx.globalAlpha = twinkle * 0.85;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 5. Graceful rose-gold & champagne shooting stars
      if (!prefersReduced) {
        if (time >= nextCometAt) {
          spawnComet();
          nextCometAt = time + 3.2 + Math.random() * 2.8;
        }
        for (let i = comets.length - 1; i >= 0; i--) {
          const c = comets[i];
          c.x += c.vx;
          c.y += c.vy;
          c.life += 0.017;
          if (c.life >= 1 || c.x < -c.length || c.x > width + c.length || c.y > height + 40) {
            comets.splice(i, 1);
            continue;
          }
          const alpha = Math.sin(c.life * Math.PI) * 0.78;
          const norm = Math.hypot(c.vx, c.vy) || 1;
          const tailX = c.x - (c.vx / norm) * c.length;
          const tailY = c.y - (c.vy / norm) * c.length;

          const grad = ctx.createLinearGradient(tailX, tailY, c.x, c.y);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          grad.addColorStop(0.68, c.color);
          grad.addColorStop(1, '#FFFFFF');

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
          ctx.restore();

          drawFourPointStar(c.x, c.y, 2.9, alpha, '#FFF7DF');
        }
      }

      // 6. Interactive stardust trail & click/tap bursts
      for (let i = burstStars.length - 1; i >= 0; i--) {
        const b = burstStars[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.018;
        b.rotation += b.rotSpeed;
        b.life -= b.decay;
        if (b.life <= 0) {
          burstStars.splice(i, 1);
          continue;
        }
        drawFourPointStar(b.x, b.y, b.size * (0.45 + b.life * 0.55), b.life * 0.9, b.color, b.rotation);
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    try {
      resize();
      window.addEventListener('resize', resize, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      document.addEventListener('visibilitychange', onVisibilityChange);
      render();
    } catch {
      // Gracefully skip effect if canvas is restricted
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[35] h-full w-full select-none transition-opacity duration-700 ease-out ${
        enabled ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
};
