import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { MEDIA } from '../data/catalog';
import { AnimatedLuxuryWallpaper } from './AnimatedLuxuryWallpaper';
import { BrandLogo } from './BrandLogo';

interface WelcomeSplashProps {
  onEnter: () => void;
}

type ScenePhase = 'walk' | 'embrace' | 'cross';

export const WelcomeSplash: React.FC<WelcomeSplashProps> = ({ onEnter }) => {
  const [phase, setPhase] = useState<ScenePhase>('walk');
  const [cycleKey, setCycleKey] = useState(0);
  const enterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
    };
  }, []);

  // Act 1 (walk): both full-proportion 3:4 portraits glide smoothly inward toward center.
  // Act 2 (embrace): they rest side-by-side in full view with zero cropping at any viewport size.
  useEffect(() => {
    if (phase !== 'walk') return;
    const t = window.setTimeout(() => {
      setPhase('embrace');
    }, 2400);
    return () => window.clearTimeout(t);
  }, [phase, cycleKey]);

  const handleEnterStore = () => {
    if (phase === 'cross') return;
    setPhase('cross');
    enterTimerRef.current = window.setTimeout(() => {
      onEnter();
    }, 1450);
  };

  const handleReplayWalk = () => {
    setCycleKey((k) => k + 1);
    setPhase('walk');
  };

  // Both photos are exact natural 3:4 (1200x1600 and 960x1280).
  // Using flexbox side-by-side with height-based sizing guarantees 100% of BOTH photos
  // is completely visible from head to bottom in fullscreen (1920px, 1440px, 1280px) and mobile!
  const leftAnimate =
    phase === 'walk'
      ? { x: 0, y: 0, rotate: -1.5, scale: 0.99, opacity: 1 }
      : phase === 'embrace'
      ? { x: 0, y: [0, -4, 0], rotate: 0, scale: 1, opacity: 1 }
      : { x: '62vw', y: -10, rotate: 4, scale: 1.03, opacity: 0 };

  const rightAnimate =
    phase === 'walk'
      ? { x: 0, y: 0, rotate: 1.5, scale: 0.99, opacity: 1 }
      : phase === 'embrace'
      ? { x: 0, y: [0, -4, 0], rotate: 0, scale: 1, opacity: 1 }
      : { x: '-62vw', y: -10, rotate: -4, scale: 1.03, opacity: 0 };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-[#060504] text-[#FBF8F3]"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'cross' ? 0 : 1 }}
      transition={{ duration: 0.6, delay: phase === 'cross' ? 0.85 : 0, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-modal="true"
      aria-label="Boas-vindas cinematográfica MUIÉ Angola"
    >
      {/* Living Animated Liquid Champagne Gold Silk Wallpaper */}
      <AnimatedLuxuryWallpaper theme="obsidian" intensity={1.15} className="absolute inset-0 h-full w-full" />

      {/* Soft dark vignette around edges for crisp typography legibility */}
      <div
        className="pointer-events-none absolute inset-0 z-[5]"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, transparent 28%, rgba(6,5,4,0.72) 100%)',
        }}
      />

      {/* Subtle architectural vertical gold frames */}
      <div className="pointer-events-none hidden min-[380px]:block absolute inset-y-0 left-3 sm:left-8 z-30 w-px bg-gradient-to-b from-transparent via-[#D4AE6A]/30 to-transparent" />
      <div className="pointer-events-none hidden min-[380px]:block absolute inset-y-0 right-3 sm:right-8 z-30 w-px bg-gradient-to-b from-transparent via-[#D4AE6A]/30 to-transparent" />

      {/* Top Cinema Header */}
      <motion.div
        className="relative z-40 shrink-0 flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-10 pt-[max(0.85rem,env(safe-area-inset-top))] sm:pt-5 [@media(max-height:520px)]:pt-2"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: phase === 'cross' ? 0 : 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <BrandLogo variant="light" />
        <div className="flex items-center gap-3 sm:gap-7 shrink-0">
          <span className="hidden md:inline text-[11px] font-medium tracking-[0.26em] text-[#EBD09B]/85 uppercase whitespace-nowrap">
            Luanda · Angola
          </span>
          {phase === 'embrace' && (
            <button
              type="button"
              onClick={handleReplayWalk}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] text-xs font-medium text-[#E7DAC4]/80 hover:text-[#EBD09B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Rever encontro</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleEnterStore}
            className="inline-flex min-h-[40px] items-center px-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#EBD09B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entrar
          </button>
        </div>
      </motion.div>

      {/* Center Stage: Full, Uncropped 3:4 Side-by-Side Portraits Sized to Always Fit Viewport */}
      <div
        key={`portraits-${cycleKey}`}
        className="relative z-20 flex-1 min-h-0 w-full flex items-center justify-center px-4 sm:px-8 lg:px-14 py-3 sm:py-4 overflow-hidden"
      >
        {/* Ambient golden meeting halo */}
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            width: 'clamp(220px, 46vw, 560px)',
            height: 'clamp(220px, 46vw, 560px)',
            background:
              'radial-gradient(circle, rgba(255,232,174,0.44) 0%, rgba(212,174,106,0.2) 45%, transparent 72%)',
          }}
          animate={
            phase === 'cross'
              ? { scale: 1.9, opacity: 0 }
              : phase === 'embrace'
              ? { scale: [1, 1.1, 1], opacity: [0.6, 0.88, 0.6] }
              : { scale: 0.78, opacity: 0.4 }
          }
          transition={{
            duration: phase === 'embrace' ? 4.5 : 1.1,
            repeat: phase === 'embrace' ? Infinity : 0,
            ease: 'easeInOut',
          }}
        />

        {/* Subtle golden floor horizon */}
        <div
          className="pointer-events-none absolute bottom-1 left-[8%] right-[8%] h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(235,208,155,0.42) 50%, transparent 100%)',
          }}
        />

        {/* Responsive Dual-Photo Container — GUARANTEES BOTH ENTIRE 3:4 PHOTOS SHOW FULLY */}
        <div className="relative flex h-full max-h-[600px] w-full max-w-[980px] items-center justify-center gap-3 sm:gap-5 lg:gap-7">
          {/* LEFT REAL PORTRAIT */}
          <motion.div
            className="relative flex h-full max-h-full w-1/2 max-w-[430px] items-center justify-center will-change-transform"
            style={{ zIndex: phase === 'cross' ? 25 : 22 }}
            initial={{ x: '-45vw', rotate: -6, scale: 0.92, opacity: 0 }}
            animate={leftAnimate}
            transition={
              phase === 'embrace'
                ? {
                    x: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    rotate: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    scale: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                  }
                : {
                    duration: phase === 'walk' ? 2.0 : 1.25,
                    ease: phase === 'walk' ? [0.22, 1, 0.36, 1] : [0.4, 0, 0.2, 1],
                  }
            }
          >
            <div className="inline-flex max-h-full max-w-full rounded-[20px] sm:rounded-[28px] p-[2.5px] bg-gradient-to-br from-[#F5E1B0] via-[#C99B4E] to-[#4A361A] shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_30px_rgba(212,174,106,0.24)]">
              <div className="overflow-hidden rounded-[18px] sm:rounded-[26px] bg-[#14110D] flex items-center justify-center max-h-full max-w-full">
                <img
                  src={MEDIA.welcomeUserLeft}
                  alt="Retrato oficial de boas-vindas MUIÉ"
                  referrerPolicy="no-referrer"
                  className="block max-h-[min(56dvh,560px)] max-w-full w-auto h-auto object-contain"
                />
              </div>
            </div>
          </motion.div>

          {/* RIGHT REAL PORTRAIT */}
          <motion.div
            className="relative flex h-full max-h-full w-1/2 max-w-[430px] items-center justify-center will-change-transform"
            style={{ zIndex: phase === 'cross' ? 22 : 24 }}
            initial={{ x: '45vw', rotate: 6, scale: 0.92, opacity: 0 }}
            animate={rightAnimate}
            transition={
              phase === 'embrace'
                ? {
                    x: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    rotate: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    scale: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.7 },
                  }
                : {
                    duration: phase === 'walk' ? 2.0 : 1.25,
                    ease: phase === 'walk' ? [0.22, 1, 0.36, 1] : [0.4, 0, 0.2, 1],
                  }
            }
          >
            <div className="inline-flex max-h-full max-w-full rounded-[20px] sm:rounded-[28px] p-[2.5px] bg-gradient-to-bl from-[#F5E1B0] via-[#C99B4E] to-[#4A361A] shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_30px_rgba(212,174,106,0.24)]">
              <div className="overflow-hidden rounded-[18px] sm:rounded-[26px] bg-[#14110D] flex items-center justify-center max-h-full max-w-full">
                <img
                  src={MEDIA.welcomeUserRight}
                  alt="Retrato oficial de boas-vindas MUIÉ"
                  referrerPolicy="no-referrer"
                  className="block max-h-[min(56dvh,560px)] max-w-full w-auto h-auto object-contain"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Golden vertical crossing beam when entering the store */}
        {phase === 'cross' && (
          <motion.div
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 z-40 w-[2px] bg-gradient-to-b from-transparent via-[#F5E1B0] to-transparent shadow-[0_0_40px_10px_rgba(235,208,155,0.6)]"
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: [0, 1, 0] }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </div>

      {/* Bottom Floating Typography & Prominent "Entrar na Loja" CTA */}
      <motion.div
        className="relative z-40 shrink-0 flex w-full max-w-3xl flex-col items-center text-center px-4 sm:px-6 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-6 [@media(max-height:520px)]:pb-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: phase === 'cross' ? 0 : 1, y: phase === 'cross' ? 14 : 0 }}
        transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="text-[10px] sm:text-[11px] font-medium tracking-[0.22em] sm:tracking-[0.3em] text-[#EBD09B] uppercase mb-1 drop-shadow">
          {phase === 'walk'
            ? 'O Encontro · Alta-Costura em Angola'
            : 'Elegância · Essência · Angola'}
        </p>

        <h1
          className="font-display text-[clamp(1.75rem,5.5vw,3.15rem)] [@media(max-height:520px)]:text-[clamp(1.4rem,4vw,2rem)] font-semibold tracking-tight text-[#FBF8F3] leading-[1.03] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
          style={{ textWrap: 'balance' }}
        >
          Bem-vinda à <span className="muie-gold-text italic">Muié</span>
        </h1>

        <p className="mt-1 sm:mt-1.5 max-w-lg text-[12.5px] sm:text-[14.5px] [@media(max-height:580px)]:hidden text-[#F3ECDF]/90 leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
          Moda que inspira, eleva e valoriza a sua beleza em cada momento.
        </p>

        <div className="mt-3 sm:mt-4 [@media(max-height:520px)]:mt-2 flex flex-wrap items-center justify-center gap-3 w-full">
          <motion.button
            type="button"
            onClick={handleEnterStore}
            whileHover={{ scale: 1.035 }}
            whileTap={{ scale: 0.98 }}
            className="muie-shimmer-btn muie-gold-gradient inline-flex min-h-[46px] w-full max-w-[260px] sm:w-auto items-center justify-center gap-2.5 sm:gap-3 rounded-full px-7 sm:px-9 py-2.5 sm:py-3 [@media(max-height:520px)]:py-2 text-xs sm:text-sm font-bold tracking-[0.08em] uppercase text-[#0A0908] shadow-[0_14px_42px_rgba(212,174,106,0.5)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5E1B0]"
          >
            <span>Entrar na Loja</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </motion.button>
        </div>

        {/* Subtle scene timeline indicator */}
        <div className="mt-1.5 sm:mt-2.5 [@media(max-height:580px)]:hidden flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px] sm:text-[10.5px] tracking-[0.16em] sm:tracking-[0.2em] uppercase text-[#E7DAC4]/75">
          <button
            type="button"
            onClick={handleReplayWalk}
            className={`min-h-[30px] px-1 transition-colors cursor-pointer ${
              phase === 'walk' ? 'text-[#EBD09B] font-semibold' : 'hover:text-[#EBD09B]'
            }`}
          >
            Chegada
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPhase('embrace')}
            className={`min-h-[30px] px-1 transition-colors cursor-pointer ${
              phase === 'embrace' ? 'text-[#EBD09B] font-semibold' : 'hover:text-[#EBD09B]'
            }`}
          >
            Encontro
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleEnterStore}
            className="min-h-[30px] px-1 hover:text-[#EBD09B] transition-colors cursor-pointer"
          >
            Cruzamento
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
