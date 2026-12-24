import React from 'react';

interface IconProps {
  className?: string;
}

export function HungerIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M5 13c0-4 3.1-7 7-7s7 3 7 7H5z"
        fill="#F48A77"
        stroke="#2D231E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 13h11l-1.5 6.2a2 2 0 0 1-1.95 1.55H9.95A2 2 0 0 1 8 19.2L6.5 13z"
        fill="#F6C86E"
        stroke="#2D231E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="5.2" r="2" fill="#E34B4B" stroke="#2D231E" strokeWidth="1.5" />
      <path d="M9.5 10.5h.01M14.5 10h.01M12 9h.01" stroke="#FFFDF7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HygieneIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="9.5" cy="14" r="5.5" fill="#7BD6E8" stroke="#2D231E" strokeWidth="1.8" />
      <circle cx="16.8" cy="8.2" r="3.4" fill="#A9E6F2" stroke="#2D231E" strokeWidth="1.7" />
      <circle cx="17.5" cy="16.5" r="2.2" fill="#D4F4FA" stroke="#2D231E" strokeWidth="1.5" />
      <path d="M7.3 12.2a2.5 2.5 0 0 1 2.2-1.4" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function CoinIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" fill="#F5B83D" stroke="#2D231E" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="6" fill="#FFD978" stroke="#C58316" strokeWidth="1.3" />
      <path
        d="M12 8.2l1 2.3 2.5.2-1.9 1.6.6 2.5L12 13.5l-2.2 1.3.6-2.5-1.9-1.6 2.5-.2 1-2.3z"
        fill="#FFF8DC"
        stroke="#B87612"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SoundOnIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M5 9.5h3.8L14 5.5v13l-5.2-4H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z"
        fill="#F6D7A7"
        stroke="#2D231E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M17.2 9.2a4.3 4.3 0 0 1 0 5.6M19.8 6.8a7.4 7.4 0 0 1 0 10.4" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function SoundOffIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M5 9.5h3.8L14 5.5v13l-5.2-4H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z"
        fill="#E6DFD3"
        stroke="#2D231E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M17 9.5l4 5M21 9.5l-4 5" stroke="#D9534F" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function GamepadHudIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3.5" y="7" width="17" height="10.5" rx="5" fill="#9E8CE2" stroke="#2D231E" strokeWidth="1.8" />
      <path d="M8.5 10.2v4M6.5 12.2h4" stroke="#FFFDF7" strokeWidth="2" strokeLinecap="round" />
      <circle cx="15.2" cy="11.1" r="1.2" fill="#FFD978" />
      <circle cx="17.2" cy="13.2" r="1.2" fill="#F48A77" />
    </svg>
  );
}
