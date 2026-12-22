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
  kind: 'dust' | 'star' | 'bokeh';
}

interface ShootingStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

interface CursorSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

export const AnimatedLuxuryWallpaper: React.FC<AnimatedLuxuryWallpaperProps> = ({
  theme,
  intensity = 1,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({
    x: -1000,
    y: -1000,
    tx: -1000,
    ty: -1000,
    lastSparkX: -1000,
    lastSparkY: -1000,
    active: false,
  });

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
    const streaks: ShootingStreak[] = [];
    const sparks: CursorSpark[] = [];
    let nextStreakAt = 1.6;

    const getParticleCount = (w: number) => {
      if (w < 640) return theme === 'obsidian' ? 34 : 30;
      if (w < 1024) return theme === 'obsidian' ? 62 : 56;
      return theme === 'obsidian' ? 105 : 96;
    };

    const initParticles = () => {
      particles.length = 0;
      const count = getParticleCount(width);
      for (let i = 0; i < count; i++) {
        const roll = Math.random();
        const kind: DustParticle['kind'] =
          roll > 0.8 ? 'star' : roll > 0.62 ? 'bokeh' : 'dust';
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r:
            kind === 'bokeh'
              ? Math.random() * 14 + 8
              : kind === 'star'
              ? Math.random() * 3.1 + 1.4
              : Math.random() * 2.5 + 0.7,
          vx: (Math.random() - 0.5) * (kind === 'bokeh' ? 0.22 : 0.45),
          vy: -(Math.random() * (kind === 'bokeh' ? 0.28 : 0.58) + 0.14),
          alpha:
            kind === 'bokeh'
              ? Math.random() * 0.18 + 0.08
              : Math.random() * 0.65 + 0.28,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.032 + 0.012,
          kind,
        });
      }
    };

    const spawnStreak = () => {
      const startX = Math.random() * width * 0.75;
      const startY = Math.random() * height * 0.45;
      const speed = isMobile ? 7.5 : 10.5;
      streaks.push({
        x: startX,
        y: startY,
        vx: speed,
        vy: speed * 0.34,
        length: isMobile ? 120 : 210,
        life: 0,
        maxLife: 1,
      });
    };

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      isMobile = width < 768;
      const maxDpr = width < 640 ? 1.25 : width < 1024 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer || e.pointerType === 'touch') return;
      const pRef = pointerRef.current;
      pRef.tx = e.clientX;
      pRef.ty = e.clientY;
      pRef.active = true;

      if (!prefersReduced) {
        const dx = e.clientX - pRef.lastSparkX;
        const dy = e.clientY - pRef.lastSparkY;
        if (dx * dx + dy * dy > 324 && sparks.length < 28) {
          pRef.lastSparkX = e.clientX;
          pRef.lastSparkY = e.clientY;
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -(Math.random() * 0.9 + 0.35),
            r: Math.random() * 2.2 + 1.1,
            life: 1,
          });
        }
      }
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
      const step = isMobile ? Math.max(26, width / 22) : Math.max(18, width / 50);
      ctx.moveTo(-30, baseY);
      for (let x = -30; x <= width + 50; x += step) {
        const y =
          baseY +
          Math.sin(x * frequency + t + phaseShift) * amplitude +
          Math.cos(x * frequency * 0.52 - t * 0.72 + phaseShift * 1.3) * (amplitude * 0.52);
        ctx.lineTo(x, y);
      }
      for (let x = width + 50; x >= -30; x -= step) {
        const y =
          baseY +
          thickness +
          Math.sin(x * frequency * 0.86 + t * 0.88 + phaseShift + 0.85) * (amplitude * 0.8) +
          Math.cos(x * frequency * 0.44 - t * 0.56 + phaseShift) * (amplitude * 0.36);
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
      const step = isMobile ? Math.max(24, width / 24) : Math.max(16, width / 58);
      for (let x = -15; x <= width + 25; x += step) {
        const y =
          baseY +
          Math.sin(x * frequency + t + phaseShift) * amplitude +
          Math.cos(x * frequency * 0.52 - t * 0.72 + phaseShift * 1.3) * (amplitude * 0.52);
        if (x === -15) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const drawOrbitalRings = () => {
      const cx = width * (0.52 + Math.sin(time * 0.14) * 0.04);
      const cy = height * (0.46 + Math.cos(time * 0.12) * 0.03);
      const baseR = Math.min(width, height) * (isMobile ? 0.38 : 0.42);
      const ringAlpha = theme === 'obsidian' ? 0.14 : 0.16;

      ctx.save();
      ctx.translate(cx, cy);

      for (let i = 0; i < 3; i++) {
        const r = baseR * (0.68 + i * 0.32);
        const angle = time * (i % 2 === 0 ? 0.16 : -0.11) + i * 1.1;
        ctx.save();
        ctx.rotate(angle);
        ctx.scale(1, 0.54 + i * 0.12);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle =
          theme === 'obsidian'
            ? `rgba(235, 208, 155, ${ringAlpha * intensity})`
            : `rgba(186, 136, 48, ${ringAlpha * intensity})`;
        ctx.lineWidth = i === 1 ? 1.35 : 0.9;
        ctx.stroke();

        // Orbiting luminous diamond pearl node on each ring
        const nodeAngle = time * (0.55 - i * 0.12) + i * 2.4;
        const nx = Math.cos(nodeAngle) * r;
        const ny = Math.sin(nodeAngle) * r;
        ctx.beginPath();
        ctx.arc(nx, ny, i === 1 ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle =
          theme === 'obsidian'
            ? `rgba(255, 240, 198, ${0.72 * intensity})`
            : `rgba(202, 146, 44, ${0.65 * intensity})`;
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    const drawStarGlint = (x: number, y: number, size: number, alpha: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size * 2.5);
      ctx.quadraticCurveTo(size * 0.24, -size * 0.24, size * 2.5, 0);
      ctx.quadraticCurveTo(size * 0.24, size * 0.24, 0, size * 2.5);
      ctx.quadraticCurveTo(-size * 0.24, size * 0.24, -size * 2.5, 0);
      ctx.quadraticCurveTo(-size * 0.24, -size * 0.24, 0, -size * 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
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

      time += prefersReduced ? 0 : isMobile ? 0.036 : 0.025;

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
          Math.max(width, height) * 0.88
        );
        bg.addColorStop(0, '#2B2012');
        bg.addColorStop(0.42, '#120E09');
        bg.addColorStop(1, '#050403');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const orb1X = width * (0.24 + Math.sin(time * 0.4) * 0.2);
        const orb1Y = height * (0.32 + Math.cos(time * 0.32) * 0.16);
        const orb1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, width * 0.44);
        orb1.addColorStop(0, `rgba(236, 194, 110, ${0.26 * intensity})`);
        orb1.addColorStop(1, 'rgba(218, 178, 102, 0)');
        ctx.fillStyle = orb1;
        ctx.fillRect(0, 0, width, height);

        const orb2X = width * (0.76 + Math.cos(time * 0.32) * 0.17);
        const orb2Y = height * (0.62 + Math.sin(time * 0.38) * 0.15);
        const orb2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, width * 0.42);
        orb2.addColorStop(0, `rgba(250, 226, 166, ${0.2 * intensity})`);
        orb2.addColorStop(1, 'rgba(184, 139, 62, 0)');
        ctx.fillStyle = orb2;
        ctx.fillRect(0, 0, width, height);

        drawOrbitalRings();

        drawSilkWave(0.18, 48, 0.0023, 0, 0.9, 135, 'rgba(212,174,106,0)', `rgba(212,174,106,${0.14 * intensity})`, 'rgba(184,139,62,0)');
        drawSilkWave(0.46, 62, 0.0019, 2.1, 0.75, 170, 'rgba(184,139,62,0)', `rgba(242,216,158,${0.15 * intensity})`, 'rgba(158,115,48,0)');
        drawSilkWave(0.74, 46, 0.0025, 4.2, 0.96, 125, 'rgba(245,225,176,0)', `rgba(212,174,106,${0.12 * intensity})`, 'rgba(10,9,8,0)');

        drawLuminousEdge(0.18, 48, 0.0023, 0, 0.9, `rgba(248,229,178,${0.36 * intensity})`, 1.4);
        drawLuminousEdge(0.46, 62, 0.0019, 2.1, 0.75, `rgba(245,220,162,${0.42 * intensity})`, 1.6);
        drawLuminousEdge(0.74, 46, 0.0025, 4.2, 0.96, `rgba(222,184,112,${0.3 * intensity})`, 1.2);
      } else {
        // CINEMATIC LUXURY IVORY & LIQUID CHAMPAGNE-GOLD STOREFRONT WALLPAPER
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#FFFDF8');
        bg.addColorStop(0.48, '#F6EBDA');
        bg.addColorStop(1, '#E8D5B6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Moving luminous champagne aurora blooms
        const a1X = width * (0.16 + Math.sin(time * 0.36) * 0.22);
        const a1Y = height * (0.22 + Math.cos(time * 0.3) * 0.16);
        const aurora1 = ctx.createRadialGradient(a1X, a1Y, 0, a1X, a1Y, width * 0.5);
        aurora1.addColorStop(0, `rgba(222, 174, 86, ${0.3 * intensity})`);
        aurora1.addColorStop(0.5, `rgba(240, 210, 146, ${0.14 * intensity})`);
        aurora1.addColorStop(1, 'rgba(212, 174, 106, 0)');
        ctx.fillStyle = aurora1;
        ctx.fillRect(0, 0, width, height);

        const a2X = width * (0.84 + Math.cos(time * 0.32) * 0.2);
        const a2Y = height * (0.58 + Math.sin(time * 0.38) * 0.2);
        const aurora2 = ctx.createRadialGradient(a2X, a2Y, 0, a2X, a2Y, width * 0.52);
        aurora2.addColorStop(0, `rgba(206, 150, 58, ${0.28 * intensity})`);
        aurora2.addColorStop(0.55, `rgba(242, 214, 156, ${0.13 * intensity})`);
        aurora2.addColorStop(1, 'rgba(232, 201, 136, 0)');
        ctx.fillStyle = aurora2;
        ctx.fillRect(0, 0, width, height);

        const a3X = width * (0.5 + Math.sin(time * 0.25 + 1.5) * 0.28);
        const a3Y = height * (0.84 + Math.cos(time * 0.28) * 0.12);
        const aurora3 = ctx.createRadialGradient(a3X, a3Y, 0, a3X, a3Y, width * 0.44);
        aurora3.addColorStop(0, `rgba(184, 134, 52, ${0.24 * intensity})`);
        aurora3.addColorStop(1, 'rgba(184, 139, 62, 0)');
        ctx.fillStyle = aurora3;
        ctx.fillRect(0, 0, width, height);

        // Rotating champagne-gold haute-couture orbital geometry
        drawOrbitalRings();

        // 5 lush liquid champagne silk ribbons gliding gracefully across the screen
        drawSilkWave(0.12, 44, 0.0021, 0.2, 0.88, 155, 'rgba(212,174,106,0)', `rgba(214,166,78,${0.18 * intensity})`, 'rgba(212,174,106,0)');
        drawSilkWave(0.32, 54, 0.0017, 1.7, 0.72, 180, 'rgba(184,139,62,0)', `rgba(204,152,64,${0.15 * intensity})`, 'rgba(184,139,62,0)');
        drawSilkWave(0.54, 60, 0.002, 3.0, 0.94, 195, 'rgba(226,186,108,0)', `rgba(220,174,90,${0.19 * intensity})`, 'rgba(212,174,106,0)');
        drawSilkWave(0.76, 46, 0.0023, 4.4, 0.82, 155, 'rgba(184,139,62,0)', `rgba(198,148,62,${0.17 * intensity})`, 'rgba(184,139,62,0)');
        drawSilkWave(0.92, 36, 0.0026, 5.6, 1.0, 120, 'rgba(232,194,120,0)', `rgba(212,164,76,${0.15 * intensity})`, 'rgba(212,174,106,0)');

        // Luminous gold silk filament edges catching the light
        drawLuminousEdge(0.12, 44, 0.0021, 0.2, 0.88, `rgba(194,140,48,${0.4 * intensity})`, 1.45);
        drawLuminousEdge(0.32, 54, 0.0017, 1.7, 0.72, `rgba(220,174,88,${0.46 * intensity})`, 1.65);
        drawLuminousEdge(0.54, 60, 0.002, 3.0, 0.94, `rgba(188,136,48,${0.44 * intensity})`, 1.6);
        drawLuminousEdge(0.76, 46, 0.0023, 4.4, 0.82, `rgba(214,166,78,${0.36 * intensity})`, 1.35);

        // Sweeping diagonal golden sunbeam shimmer curtain
        const beamX = ((time * 95) % (width + 700)) - 350;
        const beam = ctx.createLinearGradient(beamX - 240, 0, beamX + 240, height);
        beam.addColorStop(0, 'rgba(255, 246, 218, 0)');
        beam.addColorStop(0.5, `rgba(255, 244, 206, ${0.28 * intensity})`);
        beam.addColorStop(1, 'rgba(255, 246, 218, 0)');
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, width, height);
      }

      // Periodic graceful golden shooting light streaks
      if (!prefersReduced) {
        if (time >= nextStreakAt) {
          spawnStreak();
          nextStreakAt = time + 2.8 + Math.random() * 2.4;
        }
        for (let i = streaks.length - 1; i >= 0; i--) {
          const s = streaks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life += 0.018;
          if (s.life >= s.maxLife || s.x - s.length > width) {
            streaks.splice(i, 1);
            continue;
          }
          const alpha = Math.sin(s.life * Math.PI) * (theme === 'obsidian' ? 0.72 : 0.56);
          const norm = Math.hypot(s.vx, s.vy) || 1;
          const tailX = s.x - (s.vx / norm) * s.length;
          const tailY = s.y - (s.vy / norm) * s.length;
          const sg = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
          sg.addColorStop(0, 'rgba(255, 240, 198, 0)');
          sg.addColorStop(
            0.7,
            theme === 'obsidian'
              ? `rgba(245, 216, 148, ${alpha * 0.65})`
              : `rgba(210, 158, 56, ${alpha * 0.6})`
          );
          sg.addColorStop(
            1,
            theme === 'obsidian'
              ? `rgba(255, 248, 224, ${alpha})`
              : `rgba(245, 214, 134, ${alpha})`
          );
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(s.x, s.y);
          ctx.strokeStyle = sg;
          ctx.lineWidth = theme === 'obsidian' ? 1.8 : 2.1;
          ctx.lineCap = 'round';
          ctx.stroke();

          drawStarGlint(
            s.x,
            s.y,
            2.1,
            alpha,
            theme === 'obsidian' ? '#FFF6D8' : '#C88D2A'
          );
        }
      }

      // Interactive champagne cursor aura & golden spark trail (desktop only)
      if (!isCoarsePointer && pRef.active && !prefersReduced) {
        const cursorAura = ctx.createRadialGradient(pRef.x, pRef.y, 0, pRef.x, pRef.y, 260);
        cursorAura.addColorStop(
          0,
          theme === 'obsidian' ? 'rgba(245, 220, 160, 0.18)' : 'rgba(218, 170, 78, 0.24)'
        );
        cursorAura.addColorStop(1, 'rgba(218, 174, 88, 0)');
        ctx.fillStyle = cursorAura;
        ctx.beginPath();
        ctx.arc(pRef.x, pRef.y, 260, 0, Math.PI * 2);
        ctx.fill();

        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= 0.025;
          if (sp.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          drawStarGlint(
            sp.x,
            sp.y,
            sp.r * sp.life,
            sp.life * 0.85,
            theme === 'obsidian' ? '#FFF2C8' : '#C48A28'
          );
        }
      }

      // Floating gold dust, bokeh orbs & sparkling 4-point diamond starlight
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx + Math.sin(time * 0.92 + p.phase) * 0.24;
          p.y += p.vy;
          p.phase += p.speed;
          if (p.y < -30) {
            p.y = height + 30;
            p.x = Math.random() * width;
          }
          if (p.x < -30) p.x = width + 30;
          if (p.x > width + 30) p.x = -30;
        }

        const twinkle = 0.4 + Math.sin(p.phase * 2.5) * 0.6;
        const a = p.alpha * twinkle * intensity;

        if (p.kind === 'star') {
          drawStarGlint(
            p.x,
            p.y,
            p.r * 1.4,
            theme === 'obsidian' ? a * 0.95 : a * 0.82,
            theme === 'obsidian' ? '#FFF4CE' : '#C48B2A'
          );
        } else if (p.kind === 'bokeh') {
          const bg = ctx.createRadialGradient(p.x, p.y, p.r * 0.1, p.x, p.y, p.r);
          if (theme === 'obsidian') {
            bg.addColorStop(0, `rgba(250, 224, 158, ${a * 0.55})`);
            bg.addColorStop(0.7, `rgba(218, 174, 92, ${a * 0.35})`);
            bg.addColorStop(1, 'rgba(212, 174, 106, 0)');
          } else {
            bg.addColorStop(0, `rgba(255, 245, 214, ${a * 0.9})`);
            bg.addColorStop(0.65, `rgba(222, 174, 82, ${a * 0.55})`);
            bg.addColorStop(1, 'rgba(212, 174, 106, 0)');
          }
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.8);
          if (theme === 'obsidian') {
            g.addColorStop(0, `rgba(255, 242, 200, ${a})`);
            g.addColorStop(0.45, `rgba(218, 178, 96, ${a * 0.62})`);
            g.addColorStop(1, 'rgba(212, 174, 106, 0)');
          } else {
            g.addColorStop(0, `rgba(212, 158, 56, ${a})`);
            g.addColorStop(0.5, `rgba(234, 194, 114, ${a * 0.48})`);
            g.addColorStop(1, 'rgba(212, 174, 106, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.8, 0, Math.PI * 2);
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
