import React from 'react';

interface TitleOverlayProps {
  petName: string;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  petName,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none">
      {/* Subtle warm radial scrim on left third so storybook title lockup has effortless legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(255, 249, 238, 0.92) 0%, rgba(255, 249, 238, 0.78) 38%, rgba(255, 249, 238, 0.12) 68%, rgba(255, 249, 238, 0) 100%)',
        }}
      />

      <div className="relative z-10 flex-1 flex items-center">
        <div className="max-w-md flex flex-col items-start gap-6 pointer-events-auto">
          {/* Bespoke inline SVG storybook title emblem */}
          <svg
            viewBox="0 0 380 148"
            className="w-[300px] sm:w-[370px] h-auto overflow-visible"
            role="img"
            aria-label={`${petName} — Evie's Cozy Pet`}
          >
            <defs>
              <filter id="titleShadow" x="-10%" y="-10%" width="125%" height="130%">
                <feDropShadow dx="0" dy="5" stdDeviation="0" floodColor="#D8C2A2" />
              </filter>
            </defs>
            {/* Playful little paw crest above wordmark */}
            <g transform="translate(26, 20)" fill="#F4715E" stroke="#2D231E" strokeWidth="2.5">
              <circle cx="0" cy="4" r="5.2" />
              <circle cx="11" cy="-2" r="5" />
              <circle cx="22" cy="4" r="5.2" />
              <path d="M2 16 C2 10, 20 10, 20 16 C20 22, 2 22, 2 16 Z" />
            </g>
            {/* Main storybook plaque title */}
            <text
              x="16"
              y="98"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize="74"
              fill="#F4715E"
              stroke="#2D231E"
              strokeWidth="7"
              paintOrder="stroke fill"
              filter="url(#titleShadow)"
              letterSpacing="-1"
            >
              {petName}
            </text>
            <text
              x="18"
              y="134"
              fontFamily="Fredoka, sans-serif"
              fontWeight="600"
              fontSize="24"
              fill="#2D231E"
              letterSpacing="0.2"
            >
              Evie&apos;s Interactive Virtual Pet
            </text>
          </svg>

          <p className="text-[15px] sm:text-base text-[#4A3B32] leading-relaxed max-w-sm font-medium">
            Talk, tickle, feed yummy snacks, blow bath bubbles, dress up with
            cozy accessories, and play joyful mini-games together.
          </p>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="font-display text-xl font-semibold px-9 py-4 rounded-2xl bg-[#F4715E] text-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_5px_0_#2D231E] hover:translate-y-[-2px] hover:shadow-[0_7px_0_#2D231E] active:translate-y-[3px] active:shadow-[0_2px_0_#2D231E] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623]"
          >
            Play with {petName}
          </button>
        </div>
      </div>

      {/* Single flat borderless control hint in bottom safe margin */}
      <div className="relative z-10 text-xs sm:text-sm font-semibold text-[#5C493E] tracking-wide">
        Tap Play to start · Just talk to {petName} hands-free · Feed, Bath, Tickle &amp; Play
      </div>
    </div>
  );
};
