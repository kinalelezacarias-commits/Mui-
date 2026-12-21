import React, { useEffect, useRef } from 'react';

interface AnimatedLuxuryWallpaperProps {
  theme: 'obsidian' | 'ivory';
  intensity?: number;
  className?: string;
}

interface DustParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  speed: number;
  isStar: boolean;
}

export const AnimatedLuxuryWallpaper: React.FC<AnimatedLuxuryWallpaperProps> = ({
  theme,
  intensity = 1,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1000, y: -1000, tx: -1000, ty: -1000, active: false });

  useEffect(() => {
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
    let dpr = 1;
    let isMobile = false;
    let isHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastFrameTime = 0;

    const particles: DustParticle[] = [];

    const getParticleCount = (w: number) => {
      if (w < 640) return theme === 'obsidian' ? 30 : 24;
      if (w < 1024) return theme === 'obsidian' ? 52 : 44;
      return theme === 'obsidian' ? 88 : 78;
    };

    const initParticles = () => {
      particles.length = 0;
      const count = getParticleCount(width);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * (theme === 'obsidian' ? 2.6 : 2.5) + 0.7,
          vx: (Math.random() - 0.5) * 0.42,
          vy: -(Math.random() * 0.52 + 0.16),
          alpha: Math.random() * 0.65 + 0.25,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.032 + 0.012,
          isStar: Math.random() > 0.7,
        });
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      isMobile = width < 768;
      // Adaptive DPR keeps visuals crisp while slashing GPU fill-rate on phones
      const maxDpr = width < 640 ? 1.25 : width < 1024 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer || e.pointerType === 'touch') return;
      pointerRef.current.tx = e.clientX;
      pointerRef.current.ty = e.clientY;
      pointerRef.current.active = true;
    };

    const onVisibilityChange = () => {
      isHidden = document.hidden;
      if (!isHidden && !prefersReduced && !rafId) {
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(render);
      }
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    let time = 0;

    const drawSilkWave = (
      baseYRatio: number,
      amplitude: number,
      frequency: number,
      phaseShift: number,
      speedMult: number,
      thickness: number,
      colorTop: string,
      colorMid: string,
      colorBottom: string
    ) => {
      const baseY = height * baseYRatio;
      const t = time * speedMult;
      ctx.beginPath();
      const step = isMobile ? Math.max(26, width / 22) : Math.max(20, width / 46);
      ctx.moveTo(-30, baseY);
      for (let x = -30; x <= width + 50; x += step) {
        const y =
          baseY +
          Math.sin(x * frequency + t + phaseShift) * amplitude +
          Math.cos(x * frequency * 0.54 - t * 0.68 + phaseShift * 1.3) * (amplitude * 0.5);
        ctx.lineTo(x, y);
      }
      for (let x = width + 50; x >= -30; x -= step) {
        const y =
          baseY +
          thickness +
          Math.sin(x * frequency * 0.88 + t * 0.85 + phaseShift + 0.8) * (amplitude * 0.82) +
          Math.cos(x * frequency * 0.42 - t * 0.55 + phaseShift) * (amplitude * 0.36);
        ctx.lineTo(x, y);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amplitude, width, baseY + thickness + amplitude);
      grad.addColorStop(0, colorTop);
      grad.addColorStop(0.5, colorMid);
      grad.addColorStop(1, colorBottom);
      ctx.fillStyle = grad;
      ctx.fill();
    };

    const drawLuminousEdge = (
      baseYRatio: number,
      amplitude: number,
      frequency: number,
      phaseShift: number,
      speedMult: number,
      strokeColor: string,
      lineWidth: number
    ) => {
      const baseY = height * baseYRatio;
      const t = time * speedMult;
      ctx.beginPath();
      const step = isMobile ? Math.max(24, width / 24) : Math.max(18, width / 54);
      for (let x = -15; x <= width + 25; x += step) {
        const y =
          baseY +
          Math.sin(x * frequency + t + phaseShift) * amplitude +
          Math.cos(x * frequency * 0.54 - t * 0.68 + phaseShift * 1.3) * (amplitude * 0.5);
        if (x === -15) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const drawStarGlint = (x: number, y: number, size: number, alpha: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size * 2.3);
      ctx.quadraticCurveTo(size * 0.25, -size * 0.25, size * 2.3, 0);
      ctx.quadraticCurveTo(size * 0.25, size * 0.25, 0, size * 2.3);
      ctx.quadraticCurveTo(-size * 0.25, size * 0.25, -size * 2.3, 0);
      ctx.quadraticCurveTo(-size * 0.25, -size * 0.25, 0, -size * 2.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = (now = 0) => {
      if (isHidden) {
        rafId = 0;
        return;
      }

      // Gently cap to ~30fps on phones (< 768px) to save battery while staying fluid
      if (!prefersReduced && isMobile && lastFrameTime && now - lastFrameTime < 32) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      time += prefersReduced ? 0 : isMobile ? 0.032 : 0.022;

      // Smooth pointer aura easing
      const pRef = pointerRef.current;
      if (pRef.active) {
        pRef.x += (pRef.tx - pRef.x) * 0.08;
        pRef.y += (pRef.ty - pRef.y) * 0.08;
      }

      if (theme === 'obsidian') {
        const bg = ctx.createRadialGradient(
          width * (0.5 + Math.sin(time * 0.35) * 0.08),
          height * (0.44 + Math.cos(time * 0.28) * 0.06),
          width * 0.04,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.85
        );
        bg.addColorStop(0, '#261C10');
        bg.addColorStop(0.45, '#110D08');
        bg.addColorStop(1, '#050403');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const orb1X = width * (0.24 + Math.sin(time * 0.4) * 0.18);
        const orb1Y = height * (0.34 + Math.cos(time * 0.32) * 0.14);
        const orb1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, width * 0.42);
        orb1.addColorStop(0, `rgba(232, 190, 108, ${0.24 * intensity})`);
        orb1.addColorStop(1, 'rgba(218, 178, 102, 0)');
        ctx.fillStyle = orb1;
        ctx.fillRect(0, 0, width, height);

        const orb2X = width * (0.76 + Math.cos(time * 0.32) * 0.15);
        const orb2Y = height * (0.6 + Math.sin(time * 0.38) * 0.14);
        const orb2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, width * 0.4);
        orb2.addColorStop(0, `rgba(248, 224, 162, ${0.18 * intensity})`);
        orb2.addColorStop(1, 'rgba(184, 139, 62, 0)');
        ctx.fillStyle = orb2;
        ctx.fillRect(0, 0, width, height);

        drawSilkWave(0.22, 48, 0.0023, 0, 0.85, 130, 'rgba(212,174,106,0)', `rgba(212,174,106,${0.12 * intensity})`, 'rgba(184,139,62,0)');
        drawSilkWave(0.5, 62, 0.0019, 2.1, 0.72, 165, 'rgba(184,139,62,0)', `rgba(242,216,158,${0.14 * intensity})`, 'rgba(158,115,48,0)');
        drawSilkWave(0.76, 44, 0.0025, 4.2, 0.92, 115, 'rgba(245,225,176,0)', `rgba(212,174,106,${0.11 * intensity})`, 'rgba(10,9,8,0)');

        drawLuminousEdge(0.22, 48, 0.0023, 0, 0.85, `rgba(248,229,178,${0.34 * intensity})`, 1.3);
        drawLuminousEdge(0.5, 62, 0.0019, 2.1, 0.72, `rgba(245,220,162,${0.38 * intensity})`, 1.5);
        drawLuminousEdge(0.76, 44, 0.0025, 4.2, 0.92, `rgba(222,184,112,${0.26 * intensity})`, 1.1);
      } else {
        // DRAMATICALLY ALIVE luxury ivory & liquid champagne-gold storefront wallpaper
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#FDFBF6');
        bg.addColorStop(0.5, '#F5EBDC');
        bg.addColorStop(1, '#EADBC3');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Moving champagne aurora blooms across the store
        const a1X = width * (0.18 + Math.sin(time * 0.34) * 0.2);
        const a1Y = height * (0.24 + Math.cos(time * 0.28) * 0.16);
        const aurora1 = ctx.createRadialGradient(a1X, a1Y, 0, a1X, a1Y, width * 0.48);
        aurora1.addColorStop(0, `rgba(218, 174, 92, ${0.26 * intensity})`);
        aurora1.addColorStop(0.55, `rgba(235, 204, 140, ${0.1 * intensity})`);
        aurora1.addColorStop(1, 'rgba(212, 174, 106, 0)');
        ctx.fillStyle = aurora1;
        ctx.fillRect(0, 0, width, height);

        const a2X = width * (0.82 + Math.cos(time * 0.3) * 0.18);
        const a2Y = height * (0.62 + Math.sin(time * 0.36) * 0.18);
        const aurora2 = ctx.createRadialGradient(a2X, a2Y, 0, a2X, a2Y, width * 0.5);
        aurora2.addColorStop(0, `rgba(202, 152, 68, ${0.24 * intensity})`);
        aurora2.addColorStop(0.6, `rgba(240, 212, 154, ${0.1 * intensity})`);
        aurora2.addColorStop(1, 'rgba(232, 201, 136, 0)');
        ctx.fillStyle = aurora2;
        ctx.fillRect(0, 0, width, height);

        const a3X = width * (0.5 + Math.sin(time * 0.22 + 1.5) * 0.26);
        const a3Y = height * (0.86 + Math.cos(time * 0.25) * 0.1);
        const aurora3 = ctx.createRadialGradient(a3X, a3Y, 0, a3X, a3Y, width * 0.42);
        aurora3.addColorStop(0, `rgba(184, 139, 62, ${0.2 * intensity})`);
        aurora3.addColorStop(1, 'rgba(184, 139, 62, 0)');
        ctx.fillStyle = aurora3;
        ctx.fillRect(0, 0, width, height);

        // 5 lush liquid champagne silk ribbons visibly flowing behind every section
        drawSilkWave(0.14, 42, 0.0021, 0.4, 0.82, 155, 'rgba(212,174,106,0)', `rgba(212,168,86,${0.16 * intensity})`, 'rgba(212,174,106,0)');
        drawSilkWave(0.38, 52, 0.0017, 1.9, 0.68, 175, 'rgba(184,139,62,0)', `rgba(201,152,68,${0.14 * intensity})`, 'rgba(184,139,62,0)');
        drawSilkWave(0.62, 58, 0.002, 3.1, 0.9, 190, 'rgba(224,186,112,0)', `rgba(216,174,94,${0.17 * intensity})`, 'rgba(212,174,106,0)');
        drawSilkWave(0.84, 40, 0.0024, 4.7, 0.78, 145, 'rgba(184,139,62,0)', `rgba(196,148,66,${0.16 * intensity})`, 'rgba(184,139,62,0)');

        // Crisp luminous gold silk filament edges
        drawLuminousEdge(0.14, 42, 0.0021, 0.4, 0.82, `rgba(196,146,56,${0.38 * intensity})`, 1.4);
        drawLuminousEdge(0.38, 52, 0.0017, 1.9, 0.68, `rgba(218,176,96,${0.44 * intensity})`, 1.6);
        drawLuminousEdge(0.62, 58, 0.002, 3.1, 0.9, `rgba(190,142,58,${0.4 * intensity})`, 1.5);
        drawLuminousEdge(0.84, 40, 0.0024, 4.7, 0.78, `rgba(212,168,86,${0.34 * intensity})`, 1.3);

        // Diagonal sweeping golden sunbeam sheen
        const beamX = ((time * 85) % (width + 600)) - 300;
        const beam = ctx.createLinearGradient(beamX - 220, 0, beamX + 220, height);
        beam.addColorStop(0, 'rgba(255, 245, 214, 0)');
        beam.addColorStop(0.5, `rgba(255, 242, 200, ${0.24 * intensity})`);
        beam.addColorStop(1, 'rgba(255, 245, 214, 0)');
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, width, height);
      }

      // Interactive champagne cursor halo (desktop/fine pointer only)
      if (!isCoarsePointer && pRef.active && !prefersReduced) {
        const cursorAura = ctx.createRadialGradient(pRef.x, pRef.y, 0, pRef.x, pRef.y, 240);
        cursorAura.addColorStop(
          0,
          theme === 'obsidian' ? 'rgba(245, 220, 160, 0.16)' : 'rgba(218, 174, 88, 0.22)'
        );
        cursorAura.addColorStop(1, 'rgba(218, 174, 88, 0)');
        ctx.fillStyle = cursorAura;
        ctx.beginPath();
        ctx.arc(pRef.x, pRef.y, 240, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating gold dust & sparkling 4-point diamond starlight glints
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx + Math.sin(time * 0.9 + p.phase) * 0.2;
          p.y += p.vy;
          p.phase += p.speed;
          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }

        const twinkle = 0.4 + Math.sin(p.phase * 2.5) * 0.6;
        const a = p.alpha * twinkle * intensity;

        if (p.isStar) {
          drawStarGlint(
            p.x,
            p.y,
            p.r * 1.45,
            theme === 'obsidian' ? a * 0.95 : a * 0.78,
            theme === 'obsidian' ? '#FFF2C8' : '#C89232'
          );
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.6);
          if (theme === 'obsidian') {
            g.addColorStop(0, `rgba(255, 242, 200, ${a})`);
            g.addColorStop(0.45, `rgba(218, 178, 96, ${a * 0.6})`);
            g.addColorStop(1, 'rgba(212, 174, 106, 0)');
          } else {
            g.addColorStop(0, `rgba(212, 160, 62, ${a * 0.95})`);
            g.addColorStop(0.5, `rgba(232, 194, 118, ${a * 0.45})`);
            g.addColorStop(1, 'rgba(212, 174, 106, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme, intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
};
