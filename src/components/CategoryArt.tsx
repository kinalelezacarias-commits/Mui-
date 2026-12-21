import React from 'react';
import { CategorySlug } from '../types/store';

interface CategoryArtProps {
  slug: CategorySlug;
  className?: string;
}

export const CategoryArt: React.FC<CategoryArtProps> = ({ slug, className = 'w-16 h-16' }) => {
  switch (slug) {
    case 'vestidos':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M31 12L35 20H45L49 12L53 16L48 30L59 68H21L32 30L27 16L31 12Z" fill="#7D1D2C" />
          <path d="M32 30H48L46.5 34H33.5L32 30Z" fill="#D4AE6A" />
          <path d="M35 20L40 27L45 20" stroke="#FBF8F3" strokeWidth="1.2" opacity="0.6" />
        </svg>
      );
    case 'blusas':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M30 15L40 22L50 15L66 30L60 40L52 34V64H28V34L20 40L14 30L30 15Z" fill="#DFC39B" stroke="#A6824B" strokeWidth="1.3" />
          <path d="M40 22V64" stroke="#A6824B" strokeWidth="1.2" />
          <circle cx="40" cy="30" r="1.4" fill="#6E542B" />
          <circle cx="40" cy="39" r="1.4" fill="#6E542B" />
          <circle cx="40" cy="48" r="1.4" fill="#6E542B" />
        </svg>
      );
    case 'calcas':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M25 14H55L57 68H43L40 34L37 68H23L25 14Z" fill="#181614" />
          <rect x="25" y="14" width="30" height="5" fill="#0A0908" />
          <rect x="37" y="14" width="6" height="5" rx="1" fill="#D4AE6A" />
          <path d="M31 21V64M49 21V64" stroke="#3B352D" strokeWidth="1.1" />
        </svg>
      );
    case 'saias':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M27 18H53L63 62C52 66 28 66 17 62L27 18Z" fill="#141210" />
          <rect x="27" y="18" width="26" height="5" fill="#D4AE6A" opacity="0.85" />
          <path d="M35 23L29 63M40 23V64M45 23L51 63" stroke="#2D2924" strokeWidth="1.2" />
        </svg>
      );
    case 'casacos':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M27 14L40 22L53 14L63 28L60 66H44V32L40 28L36 32V66H20L17 28L27 14Z" fill="#D7B98E" stroke="#9C7B47" strokeWidth="1.2" />
          <path d="M27 14L35 32L40 24L45 32L53 14" stroke="#7A5D30" strokeWidth="1.4" />
          <circle cx="34" cy="44" r="1.8" fill="#4D391C" />
          <circle cx="34" cy="54" r="1.8" fill="#4D391C" />
        </svg>
      );
    case 'conjuntos':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M26 14L40 20L54 14L62 28L54 31L51 24V38H29V24L26 31L18 28L26 14Z" fill="#6E1926" />
          <path d="M28 42H52L55 68H42L40 52L38 68H25L28 42Z" fill="#6E1926" />
          <rect x="28" y="42" width="24" height="3" fill="#D4AE6A" />
        </svg>
      );
    case 'lingerie':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M23 16V26M57 16V26" stroke="#6B1D2C" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 26C19 36 29 40 40 33C51 40 61 36 61 26C56 26 48 29 40 33C32 29 24 26 19 26Z" fill="#7D1D2C" />
          <path d="M22 48H58L40 65L22 48Z" fill="#7D1D2C" />
          <path d="M22 48H58" stroke="#D4AE6A" strokeWidth="1.6" />
        </svg>
      );
    case 'acessorios':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M29 28V22C29 16 34 12 40 12C46 12 51 16 51 22V28" stroke="#181614" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="16" y="28" width="48" height="36" rx="5" fill="#141210" />
          <path d="M16 39C28 45 52 45 64 39" stroke="#2D2924" strokeWidth="1.6" />
          <rect x="35" y="40" width="10" height="8" rx="1.5" fill="#D4AE6A" />
        </svg>
      );
    case 'calcado':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M14 48C26 48 34 40 44 26L48 29C44 42 52 50 66 52C68 53 68 58 62 58H42C36 58 30 51 24 51V66H18V48H14Z" fill="#141210" />
          <path d="M24 51H42" stroke="#D4AE6A" strokeWidth="1.5" />
          <path d="M44 26L48 29" stroke="#D4AE6A" strokeWidth="1.4" />
        </svg>
      );
  }
};
