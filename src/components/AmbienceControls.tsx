import React from 'react';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';

interface AmbienceControlsProps {
  musicOn: boolean;
  starsOn: boolean;
  onToggleMusic: () => void;
  onToggleStars: () => void;
}

export const AmbienceControls: React.FC<AmbienceControlsProps> = ({
  musicOn,
  starsOn,
  onToggleMusic,
  onToggleStars,
}) => {
  return (
    <div
      role="region"
      aria-label="Controlos de ambiente da loja"
      className="fixed right-3 sm:right-5 bottom-[max(0.9rem,env(safe-area-inset-bottom))] z-[38] flex items-center gap-1.5 rounded-full bg-[#0A0908]/90 border border-[#D4AE6A]/45 p-1.5 shadow-[0_12px_34px_rgba(10,9,8,0.42),0_0_20px_rgba(212,174,106,0.16)] backdrop-blur-md"
    >
      {/* Music Toggle */}
      <button
        type="button"
        onClick={onToggleMusic}
        aria-pressed={musicOn}
        aria-label={musicOn ? 'Desligar violino, guitarra e piano' : 'Ligar violino, guitarra e piano'}
        title={musicOn ? 'Desligar música' : 'Ligar violino, guitarra e piano'}
        className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 text-xs font-semibold tracking-wide transition-all cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EBD09B] ${
          musicOn
            ? 'muie-gold-gradient text-[#0A0908] shadow-[0_0_16px_rgba(212,174,106,0.5)]'
            : 'text-[#F3ECDF] hover:bg-white/10 hover:text-[#EBD09B]'
        }`}
      >
        {musicOn ? (
          <>
            <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
              <span className="muie-eq-bar w-[2px] rounded-full bg-[#0A0908]" style={{ animationDelay: '0ms' }} />
              <span className="muie-eq-bar w-[2px] rounded-full bg-[#0A0908]" style={{ animationDelay: '180ms' }} />
              <span className="muie-eq-bar w-[2px] rounded-full bg-[#0A0908]" style={{ animationDelay: '340ms' }} />
            </span>
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
          </>
        ) : (
          <VolumeX className="h-4 w-4 shrink-0 text-[#D4AE6A]" />
        )}
        <span className="hidden min-[400px]:inline whitespace-nowrap">
          {musicOn ? 'Música' : 'Música off'}
        </span>
      </button>

      <span className="h-5 w-px bg-[#D4AE6A]/25" aria-hidden="true" />

      {/* Starlight Effect Toggle */}
      <button
        type="button"
        onClick={onToggleStars}
        aria-pressed={starsOn}
        aria-label={starsOn ? 'Desligar efeito de estrelinhas' : 'Ligar efeito de estrelinhas'}
        title={starsOn ? 'Desligar estrelinhas' : 'Ligar estrelinhas'}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold tracking-wide transition-all cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EBD09B] ${
          starsOn
            ? 'bg-gradient-to-r from-[#2D2118] via-[#4A2D39] to-[#2B2235] text-[#FBE9C4] border border-[#E8A8B8]/55 shadow-[0_0_16px_rgba(232,168,184,0.34)]'
            : 'text-[#C9BDA6] hover:bg-white/10 hover:text-[#EBD09B]'
        }`}
      >
        <Sparkles
          className={`h-4 w-4 shrink-0 ${
            starsOn ? 'muie-star-twinkle text-[#F5D8E2]' : 'text-[#9C907D]'
          }`}
        />
        <span className="hidden min-[400px]:inline whitespace-nowrap">
          {starsOn ? 'Estrelinhas' : 'Sem estrelas'}
        </span>
      </button>
    </div>
  );
};
