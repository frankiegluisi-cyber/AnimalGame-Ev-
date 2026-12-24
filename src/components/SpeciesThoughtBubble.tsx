import React from 'react';
import {
  getSpeciesThoughtBubble,
  type ThoughtIconKind,
} from '../game/phase2Helpers';

interface SpeciesThoughtBubbleProps {
  petId: string;
  visible: boolean;
}

const ThoughtIconSvg: React.FC<{ icon: ThoughtIconKind; accent: string }> = ({
  icon,
  accent,
}) => {
  switch (icon) {
    case 'paw_acorn':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Cute Golden Acorn + Mini Paw Sparkle for Pip */}
          <path
            d="M15 22 C15 33, 21 40, 24 41 C27 40, 33 33, 33 22 Z"
            fill="#F5A65B"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M12 22 C12 15, 17 12, 24 12 C31 12, 36 15, 36 22 Z"
            fill="#A86134"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M24 12 L26 7" stroke="#2D231E" strokeWidth="3" strokeLinecap="round" />
          <circle cx="21" cy="29" r="2.2" fill="#FFF2D6" />
          <circle cx="38" cy="12" r="2.6" fill={accent} />
        </svg>
      );
    case 'carrot':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Crunchy Carrot for Mochi */}
          <path
            d="M28 11 C31 6, 36 7, 34 12 C38 11, 40 15, 35 17"
            fill="#58C472"
            stroke="#2D231E"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M27 14 C33 16, 35 21, 31 27 L16 39 C13 41, 10 38, 12 35 L21 18 C23 14, 25 13, 27 14 Z"
            fill="#FF8B4C"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M22 23 L27 25 M18 30 L22 32" stroke="#FFF0D6" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'bone_paw':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Cozy Puppy Bone for Biscuit */}
          <path
            d="M15 20 C11 17, 7 21, 10 25 C7 29, 11 33, 15 30 H33 C37 33, 41 29, 38 25 C41 21, 37 17, 33 20 Z"
            fill="#FFF5DA"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="13" r="3" fill={accent} />
          <circle cx="18" cy="15" r="2.2" fill={accent} />
          <circle cx="30" cy="15" r="2.2" fill={accent} />
        </svg>
      );
    case 'bubble_shell':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Iridescent Shell & Bubbles for Puddle */}
          <path
            d="M11 31 C10 20, 17 14, 24 14 C31 14, 38 20, 37 31 L31 36 H17 Z"
            fill="#FFBFD6"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M24 15 V34 M17 18 L20 34 M31 18 L28 34" stroke="#E07A9E" strokeWidth="2" strokeLinecap="round" />
          <circle cx="37" cy="13" r="4" fill="#B5EEFA" stroke="#2D231E" strokeWidth="2" />
          <circle cx="11" cy="15" r="2.8" fill="#E3FAFF" stroke="#2D231E" strokeWidth="1.8" />
        </svg>
      );
    case 'bamboo_leaf':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Fresh Bamboo Leaf for Clover */}
          <path d="M22 40 V12" stroke="#4BA87A" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M22 40 V12" stroke="#2D231E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 22 H26 M18 31 H26" stroke="#2D231E" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M23 19 C31 11, 39 14, 36 22 C33 27, 27 25, 23 19 Z"
            fill="#6DD484"
            stroke="#2D231E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M21 27 C13 21, 9 25, 13 31 C16 34, 20 32, 21 27 Z"
            fill="#58C472"
            stroke="#2D231E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'star_note':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Magic Star & Music Note for Luma */}
          <path
            d="M20 9 L23.5 18 L33 19 L25.5 25 L28 34 L20 29 L12 34 L14.5 25 L7 19 L16.5 18 Z"
            fill="#FFD44A"
            stroke="#2D231E"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M34 33 V18 L41 16 V29"
            fill="none"
            stroke="#2D231E"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="34" r="3.4" fill="#FF9ED6" stroke="#2D231E" strokeWidth="2" />
          <circle cx="39" cy="30" r="3.2" fill="#7BE3D9" stroke="#2D231E" strokeWidth="2" />
        </svg>
      );
    case 'sparkle':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <path
            d="M24 7 L28 19 L40 23 L28 27 L24 39 L20 27 L8 23 L20 19 Z"
            fill="#FFD44A"
            stroke="#2D231E"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="37" cy="12" r="3" fill={accent} />
        </svg>
      );
  }
};

/**
 * Lightweight comic-style thinking thought bubble (2 rising cloud dots + rounded cloud)
 * popping smoothly above the active pet's head while waiting for an AI reply.
 */
export const SpeciesThoughtBubble: React.FC<SpeciesThoughtBubbleProps> = ({
  petId,
  visible,
}) => {
  const cfg = getSpeciesThoughtBubble(petId);

  return (
    <div
      data-testid="species-thought-bubble"
      data-thought-icon={cfg.icon}
      data-visible={visible ? 'true' : 'false'}
      role="status"
      aria-live="polite"
      aria-label={visible ? cfg.label : undefined}
      className={`pointer-events-none absolute -top-3 sm:-top-5 left-[56%] sm:left-[58%] z-35 flex flex-col items-start transition-all duration-250 ease-out origin-bottom-left ${
        visible
          ? 'opacity-100 scale-100 translate-y-0'
          : 'opacity-0 scale-50 translate-y-4'
      }`}
    >
      {/* Floating Rounded Comic Cloud */}
      <div
        className={`relative px-3.5 py-2 rounded-[26px] border-[3px] border-[#2D231E] shadow-[0_6px_0_rgba(45,35,30,0.18)] flex items-center gap-1.5 ${
          visible ? 'animate-thought-cloud-bob' : ''
        }`}
        style={{ backgroundColor: cfg.bgTint }}
      >
        <ThoughtIconSvg icon={cfg.icon} accent={cfg.accentColor} />
        <div className="flex items-center gap-1 pr-0.5" aria-hidden="true">
          <span
            className="w-2 h-2 rounded-full animate-bounce"
            style={{ backgroundColor: cfg.accentColor, animationDelay: '0ms' }}
          />
          <span
            className="w-2 h-2 rounded-full animate-bounce"
            style={{ backgroundColor: cfg.accentColor, animationDelay: '140ms' }}
          />
          <span
            className="w-2 h-2 rounded-full animate-bounce"
            style={{ backgroundColor: cfg.accentColor, animationDelay: '280ms' }}
          />
        </div>
      </div>

      {/* 2 Rising Cloud Dots pointing toward pet's head */}
      <div className="flex flex-col items-start pl-3 -mt-0.5 gap-1" aria-hidden="true">
        <span
          className="w-4 h-4 rounded-full border-[2.5px] border-[#2D231E] shadow-xs animate-thought-dot-rise"
          style={{ backgroundColor: cfg.bgTint, animationDelay: '120ms' }}
        />
        <span
          className="w-2.5 h-2.5 -ml-2 rounded-full border-[2px] border-[#2D231E] animate-thought-dot-rise"
          style={{ backgroundColor: cfg.bgTint, animationDelay: '0ms' }}
        />
      </div>
    </div>
  );
};
