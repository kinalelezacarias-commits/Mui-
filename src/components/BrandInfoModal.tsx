import React from 'react';
import { MapPin, Mail, Phone, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface BrandInfoModalProps {
  mode: 'sobre' | 'contacto' | null;
  onClose: () => void;
}

export const BrandInfoModal: React.FC<BrandInfoModalProps> = ({ mode, onClose }) => {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0908]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#FBF8F3] border border-[#E7DAC4] p-5 sm:p-9 shadow-2xl muie-scrollbar">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 flex h-9 w-9 items-center justify-center rounded-full text-[#5C5040] hover:bg-[#EFE6D5] cursor-pointer"
          aria-label="Fechar janela"
        >
          <X className="h-5 w-5" />
        </button>

        <BrandLogo variant="dark" />

        {mode === 'sobre' ? (
          <div className="mt-6 space-y-4">
            <h2 className="font-display text-3xl font-semibold text-[#0A0908]">
              Moda que inspira, eleva e valoriza a mulher angolana.
            </h2>
            <p className="text-[15px] leading-relaxed text-[#4D4438]">
              Nascida em Luanda, a <strong>MUIÉ</strong> celebra a força, a irmandade e a sofisticação natural das mulheres de Angola. Cada peça é selecionada com rigor absoluto — tecidos nobres, cortes que abraçam a silhueta e acabamentos dourados intemporais.
            </p>
            <p className="text-[15px] leading-relaxed text-[#4D4438]">
              Enviamos para as 18 províncias com embalagens de luxo e apoio personalizado em cada encomenda, para que se sinta única em cada ocasião.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <h2 className="font-display text-3xl font-semibold text-[#0A0908]">
              Fale Connosco
            </h2>
            <p className="text-sm text-[#5C5040]">
              A nossa equipa de consultoria de imagem está disponível para ajudar na escolha do tamanho ideal, encomendas especiais e entregas em Angola.
            </p>
            <div className="space-y-3 rounded-2xl bg-[#F3ECDF] border border-[#E7DAC4] p-5 text-sm text-[#2C261E]">
              <p className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-[#9C732F] shrink-0" />
                <span>Talatona &amp; Miramar, Luanda — Angola</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#9C732F] shrink-0" />
                <span className="tabular-nums">+244 923 450 880 (WhatsApp)</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#9C732F] shrink-0" />
                <span>atendimento@muie.ao</span>
              </p>
            </div>
          </div>
        )}

        <div className="mt-7">
          <button
            type="button"
            onClick={onClose}
            className="muie-gold-gradient rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
