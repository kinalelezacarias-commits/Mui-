import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

  // Act 1 (walk) smoothly glides the two realistic women toward each other,
  // then Act 2 (embrace) blooms into the photorealistic palace embrace!
  useEffect(() => {
    if (phase !== 'walk') return;
    const t = window.setTimeout(() => {
      setPhase('embrace');
    }, 3400);
    return () => window.clearTimeout(t);
  }, [phase, cycleKey]);

  const handleEnterStore = () => {
    if (phase === 'cross') return;
    setPhase('cross');
    window.setTimeout(() => {
      onEnter();
    }, 1550);
  };

  const handleReplayWalk = () => {
    setCycleKey((k) => k + 1);
    setPhase('walk');
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-[#060504] text-[#FBF8F3]"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'cross' ? 0 : 1 }}
      transition={{ duration: 0.65, delay: phase === 'cross' ? 0.9 : 0, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-modal="true"
      aria-label="Boas-vindas cinematográfica MUIÉ Angola"
    >
      {/* Living Animated Liquid Champagne Gold Silk Wallpaper */}
      <AnimatedLuxuryWallpaper theme="obsidian" intensity={1.15} className="absolute inset-0 h-full w-full" />

      {/* ACT 2: Full-bleed Ultra-Realistic Palace Embrace Photograph (Slow Ken Burns) */}
      <AnimatePresence>
        {phase === 'embrace' && (
          <motion.div
            key={`embrace-scene-${cycleKey}`}
            className="absolute inset-0 z-10 overflow-hidden"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1.0 }}
            exit={{ opacity: 0, scale: 1.08, filter: 'blur(4px)' }}
            transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.img
              src={MEDIA.welcomeRealEmbrace}
              alt="Duas mulheres angolanas num abraço real e caloroso no salão MUIÉ em Luanda"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_28%]"
              initial={{ scale: 1.0 }}
              animate={{ scale: 1.08 }}
              transition={{ duration: 14, ease: 'linear', repeat: Infinity, repeatType: 'reverse' }}
            />
            {/* Measured luxury cinema gradient scrim for effortless legibility */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,5,4,0.68) 0%, rgba(6,5,4,0.12) 34%, rgba(6,5,4,0.18) 60%, rgba(6,5,4,0.88) 100%)',
              }}
            />
            {/* Subtle golden diagonal sunbeam shimmer */}
            <motion.div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(115deg, transparent 20%, rgba(245,225,176,0.14) 48%, transparent 72%)',
              }}
              animate={{ x: ['-30%', '30%'] }}
              transition={{ duration: 7, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle architectural vertical gold frames */}
      <div className="pointer-events-none hidden min-[380px]:block absolute inset-y-0 left-3 sm:left-8 z-30 w-px bg-gradient-to-b from-transparent via-[#D4AE6A]/30 to-transparent" />
      <div className="pointer-events-none hidden min-[380px]:block absolute inset-y-0 right-3 sm:right-8 z-30 w-px bg-gradient-to-b from-transparent via-[#D4AE6A]/30 to-transparent" />

      {/* Top Cinema Header */}
      <motion.div
        className="relative z-40 flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-10 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-7 [@media(max-height:520px)]:pt-2.5"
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

      {/* ACTS 1 & 3: Realistic Full-Body Runway Walking & Crossing Paths */}
      {(phase === 'walk' || phase === 'cross') && (
        <div
          key={`stage-${cycleKey}-${phase}`}
          className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden"
        >
          {/* Runway gleaming champagne floor horizon */}
          <div
            className="absolute bottom-[17%] left-0 right-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(235,208,155,0.45) 50%, transparent 95%)',
            }}
          />

          {/* LEFT WOMAN (Velvet Noir Gown + Billowing Cape) — Walks from LEFT -> CENTER -> RIGHT */}
          <motion.div
            className="absolute bottom-[16%] sm:bottom-[12%] h-[56dvh] sm:h-[74dvh] lg:h-[78dvh] [@media(max-height:520px)]:h-[68dvh] w-[54vw] sm:w-[48vw] max-w-[560px] flex items-end justify-center"
            style={{ mixBlendMode: 'lighten' }}
            initial={
              phase === 'walk'
                ? { x: '-42vw', opacity: 0, scale: 0.96 }
                : { x: '-7vw', opacity: 1, scale: 1.03 }
            }
            animate={
              phase === 'walk'
                ? {
                    x: ['-42vw', '-8vw'],
                    y: [0, -10, 0, -9, 0, -8, 0],
                    opacity: [0, 1, 1, 1],
                    scale: [0.95, 1.03],
                  }
                : {
                    x: '68vw',
                    y: [0, -10, 0, -8, 0],
                    opacity: [1, 1, 0],
                    scale: 1.08,
                  }
            }
            transition={{
              duration: phase === 'walk' ? 3.2 : 1.35,
              ease: phase === 'walk' ? [0.22, 1, 0.36, 1] : [0.4, 0, 0.2, 1],
            }}
          >
            <img
              src={MEDIA.welcomeWalkLeft}
              alt="Modelo angolana em vestido de veludo noir caminhando com elegância"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain object-bottom"
              style={{
                maskImage:
                  'radial-gradient(ellipse 84% 92% at 52% 52%, black 58%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 84% 92% at 52% 52%, black 58%, transparent 100%)',
              }}
            />
          </motion.div>

          {/* RIGHT WOMAN (Liquid Champagne Silk Gown) — Walks from RIGHT -> CENTER -> LEFT */}
          <motion.div
            className="absolute bottom-[16%] sm:bottom-[12%] h-[56dvh] sm:h-[74dvh] lg:h-[78dvh] [@media(max-height:520px)]:h-[68dvh] w-[54vw] sm:w-[48vw] max-w-[560px] flex items-end justify-center"
            style={{ mixBlendMode: 'lighten' }}
            initial={
              phase === 'walk'
                ? { x: '42vw', opacity: 0, scale: 0.96 }
                : { x: '7vw', opacity: 1, scale: 1.03 }
            }
            animate={
              phase === 'walk'
                ? {
                    x: ['42vw', '8vw'],
                    y: [0, -9, 0, -11, 0, -8, 0],
                    opacity: [0, 1, 1, 1],
                    scale: [0.95, 1.03],
                  }
                : {
                    x: '-68vw',
                    y: [0, -9, 0, -8, 0],
                    opacity: [1, 1, 0],
                    scale: 1.08,
                  }
            }
            transition={{
              duration: phase === 'walk' ? 3.2 : 1.35,
              ease: phase === 'walk' ? [0.22, 1, 0.36, 1] : [0.4, 0, 0.2, 1],
            }}
          >
            <img
              src={MEDIA.welcomeWalkRight}
              alt="Modelo angolana em vestido champagne caminhando com fluidez"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain object-bottom"
              style={{
                maskImage:
                  'radial-gradient(ellipse 84% 92% at 48% 52%, black 58%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 84% 92% at 48% 52%, black 58%, transparent 100%)',
              }}
            />
          </motion.div>

          {/* Golden meeting flare when they meet at center OR cross paths */}
          <motion.div
            className="absolute z-30 h-72 w-72 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255,236,184,0.85) 0%, rgba(212,174,106,0.35) 45%, transparent 75%)',
            }}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={
              phase === 'walk'
                ? { scale: [0.3, 0.7, 1.7], opacity: [0, 0.25, 0.9] }
                : { scale: [0.7, 2.6], opacity: [0.95, 0] }
            }
            transition={{
              duration: phase === 'walk' ? 3.3 : 1.15,
              times: phase === 'walk' ? [0, 0.72, 1] : [0, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
          />

          {/* Vertical champagne light veil sweeping as they cross */}
          {phase === 'cross' && (
            <motion.div
              className="absolute inset-y-0 z-40 w-[2px] bg-gradient-to-b from-transparent via-[#F5E1B0] to-transparent shadow-[0_0_40px_10px_rgba(235,208,155,0.55)]"
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{ scaleY: 1, opacity: [0, 1, 0] }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
          )}
        </div>
      )}

      {/* Bottom Floating Typography & Prominent "Entrar na Loja" CTA */}
      <motion.div
        className="relative z-40 flex w-full max-w-3xl flex-col items-center text-center px-4 sm:px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-10 [@media(max-height:520px)]:pb-3"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: phase === 'cross' ? 0 : 1, y: phase === 'cross' ? 16 : 0 }}
        transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="text-[10px] sm:text-[11px] font-medium tracking-[0.22em] sm:tracking-[0.3em] text-[#EBD09B] uppercase mb-1.5 sm:mb-2 drop-shadow">
          {phase === 'walk'
            ? 'O Encontro · Alta-Costura em Angola'
            : 'Irmandade · Elegância · Angola'}
        </p>

        <h1
          className="font-display text-[clamp(2rem,7vw,3.75rem)] [@media(max-height:520px)]:text-[clamp(1.75rem,5vw,2.6rem)] font-semibold tracking-tight text-[#FBF8F3] leading-[1.03] drop-shadow-[0_4px_24px_rgba(0,0,0,0.75)]"
          style={{ textWrap: 'balance' }}
        >
          Bem-vinda à <span className="muie-gold-text italic">Muié</span>
        </h1>

        <p className="mt-2 sm:mt-2.5 max-w-lg text-[13px] sm:text-[15.5px] [@media(max-height:520px)]:hidden text-[#F3ECDF]/90 leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
          {phase === 'walk'
            ? 'Duas mulheres que cruzam destinos no brilho da alta-costura angolana.'
            : 'Moda que inspira, eleva e valoriza a sua beleza em cada momento.'}
        </p>

        <div className="mt-4 sm:mt-6 [@media(max-height:520px)]:mt-3 flex flex-wrap items-center justify-center gap-3 sm:gap-4 w-full">
          <motion.button
            type="button"
            onClick={handleEnterStore}
            whileHover={{ scale: 1.035 }}
            whileTap={{ scale: 0.98 }}
            className="muie-shimmer-btn muie-gold-gradient inline-flex min-h-[48px] w-full max-w-[280px] sm:w-auto items-center justify-center gap-2.5 sm:gap-3 rounded-full px-7 sm:px-10 py-3.5 sm:py-4 [@media(max-height:520px)]:py-2.5 text-xs sm:text-sm font-bold tracking-[0.08em] uppercase text-[#0A0908] shadow-[0_14px_42px_rgba(212,174,106,0.5)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5E1B0]"
          >
            <span>Entrar na Loja</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </motion.button>
        </div>

        {/* Subtle scene timeline indicator */}
        <div className="mt-3 sm:mt-5 [@media(max-height:520px)]:mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px] sm:text-[10.5px] tracking-[0.16em] sm:tracking-[0.2em] uppercase text-[#E7DAC4]/75">
          <button
            type="button"
            onClick={handleReplayWalk}
            className={`min-h-[36px] px-1 transition-colors cursor-pointer ${
              phase === 'walk' ? 'text-[#EBD09B] font-semibold' : 'hover:text-[#EBD09B]'
            }`}
          >
            Caminhada
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPhase('embrace')}
            className={`min-h-[36px] px-1 transition-colors cursor-pointer ${
              phase === 'embrace' ? 'text-[#EBD09B] font-semibold' : 'hover:text-[#EBD09B]'
            }`}
          >
            Abraço
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleEnterStore}
            className="min-h-[36px] px-1 hover:text-[#EBD09B] transition-colors cursor-pointer"
          >
            Cruzamento
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
