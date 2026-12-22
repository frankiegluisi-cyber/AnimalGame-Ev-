import React, { useEffect, useRef, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import {
  MYSTERY_PET_CATALOG,
  type MysteryPetDef,
  type PetId,
} from '../game/petEngine';
import { CoinIcon } from './HudIcons';

interface ShopModalProps {
  coins: number;
  unlockedPetIds: readonly string[];
  activePetId: string;
  onUnlockPet: (petId: PetId) => void;
  onSelectPet: (petId: PetId) => void;
  onNeedMoreCoins: (eggLabel: string, coinsNeeded: number) => void;
  onClose: () => void;
}

function MysteryEggSvg({
  primary,
  spot,
}: {
  primary: string;
  spot: string;
}) {
  return (
    <svg viewBox="0 0 80 88" className="w-20 h-22 sm:w-22 sm:h-24" aria-hidden="true">
      <ellipse cx="40" cy="80" rx="22" ry="5" fill="#2D231E" opacity="0.16" />
      <path
        d="M40 8 C22 8, 12 34, 12 52 C12 70, 24 80, 40 80 C56 80, 68 70, 68 52 C68 34, 58 8, 40 8 Z"
        fill={primary}
        stroke="#2D231E"
        strokeWidth="3.5"
      />
      <circle cx="27" cy="40" r="7" fill={spot} opacity="0.85" />
      <circle cx="53" cy="56" r="8" fill={spot} opacity="0.85" />
      <circle cx="31" cy="64" r="4.5" fill={spot} opacity="0.7" />
      <path
        d="M28 22 Q34 15 41 16"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.75"
      />
      <text
        x="40"
        y="53"
        textAnchor="middle"
        fill="#2D231E"
        fontSize="24"
        fontWeight="800"
        fontFamily="Fredoka, sans-serif"
      >
        ?
      </text>
    </svg>
  );
}

function PetAvatarPreview({ id }: { id: PetId }) {
  if (id === 'mochi') {
    return (
      <svg viewBox="0 0 80 88" className="w-20 h-22 sm:w-22 sm:h-24" aria-hidden="true">
        {/* Tall floppy bunny ears */}
        <path
          d="M27 32 C18 10, 26 4, 34 18 C37 24, 36 30, 35 34 Z"
          fill="#FFF3E8"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M28 28 C23 16, 27 11, 32 20 Z"
          fill="#FFB5C5"
        />
        <path
          d="M53 32 C62 10, 54 4, 46 18 C43 24, 44 30, 45 34 Z"
          fill="#FFF3E8"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M52 28 C57 16, 53 11, 48 20 Z"
          fill="#FFB5C5"
        />
        {/* Bunny head */}
        <circle cx="40" cy="52" r="24" fill="#FFF3E8" stroke="#2D231E" strokeWidth="3.2" />
        <ellipse cx="26" cy="58" rx="4.5" ry="2.8" fill="#FF9FB2" opacity="0.7" />
        <ellipse cx="54" cy="58" rx="4.5" ry="2.8" fill="#FF9FB2" opacity="0.7" />
        <circle cx="31" cy="49" r="4" fill="#2D231E" />
        <circle cx="30" cy="47.5" r="1.4" fill="#FFFFFF" />
        <circle cx="49" cy="49" r="4" fill="#2D231E" />
        <circle cx="48" cy="47.5" r="1.4" fill="#FFFFFF" />
        <ellipse cx="40" cy="55" rx="3.2" ry="2.2" fill="#F48A9E" />
        <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (id === 'biscuit') {
    return (
      <svg viewBox="0 0 80 88" className="w-20 h-22 sm:w-22 sm:h-24" aria-hidden="true">
        {/* Rounded floppy puppy ears */}
        <path
          d="M19 36 C10 42, 10 62, 19 64 C25 65, 27 52, 26 42 Z"
          fill="#C97E36"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M61 36 C70 42, 70 62, 61 64 C55 65, 53 52, 54 42 Z"
          fill="#C97E36"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Golden caramel puppy head */}
        <circle cx="40" cy="50" r="24" fill="#F5C472" stroke="#2D231E" strokeWidth="3.2" />
        {/* Cute eye spot */}
        <circle cx="31" cy="47" r="8" fill="#D98B3E" opacity="0.65" />
        <ellipse cx="40" cy="58" rx="12" ry="8.5" fill="#FFF7E2" />
        <circle cx="31" cy="47" r="4" fill="#2D231E" />
        <circle cx="30" cy="45.5" r="1.4" fill="#FFFFFF" />
        <circle cx="49" cy="47" r="4" fill="#2D231E" />
        <circle cx="48" cy="45.5" r="1.4" fill="#FFFFFF" />
        <ellipse cx="40" cy="54" rx="4" ry="2.8" fill="#3A261B" />
        <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // Pip the orange fox-kit
  return (
    <svg viewBox="0 0 80 88" className="w-20 h-22 sm:w-22 sm:h-24" aria-hidden="true">
      <path d="M20 38 L15 16 L33 27 Z" fill="#F59656" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M60 38 L65 16 L47 27 Z" fill="#F59656" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="40" cy="50" r="24" fill="#F59656" stroke="#2D231E" strokeWidth="3.2" />
      <path d="M22 55 C28 48, 52 48, 58 55 C55 67, 46 72, 40 72 C34 72, 25 67, 22 55 Z" fill="#FFF8EC" />
      <circle cx="31" cy="47" r="4" fill="#2D231E" />
      <circle cx="30" cy="45.5" r="1.4" fill="#FFFFFF" />
      <circle cx="49" cy="47" r="4" fill="#2D231E" />
      <circle cx="48" cy="45.5" r="1.4" fill="#FFFFFF" />
      <ellipse cx="40" cy="54" rx="3.4" ry="2.4" fill="#4A2B22" />
      <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export const ShopModal: React.FC<ShopModalProps> = ({
  coins,
  unlockedPetIds,
  activePetId,
  onUnlockPet,
  onSelectPet,
  onNeedMoreCoins,
  onClose,
}) => {
  const [hatchingId, setHatchingId] = useState<PetId | null>(null);
  const [revealedId, setRevealedId] = useState<PetId | null>(null);
  const [wiggleId, setWiggleId] = useState<PetId | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const scheduleTimer = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const handleCardPress = (pet: MysteryPetDef) => {
    const isUnlocked = pet.id === 'pip' || unlockedPetIds.includes(pet.id);
    if (isUnlocked) {
      onSelectPet(pet.id);
      return;
    }

    if (hatchingId !== null) return;

    if (coins < pet.cost) {
      setWiggleId(pet.id);
      scheduleTimer(380, () =>
        setWiggleId((curr) => (curr === pet.id ? null : curr))
      );
      onNeedMoreCoins(pet.eggLabel, pet.cost - coins);
      return;
    }

    setHatchingId(pet.id);
    scheduleTimer(420, () => {
      setHatchingId(null);
      setRevealedId(pet.id);
      onUnlockPet(pet.id);
      scheduleTimer(1500, () =>
        setRevealedId((curr) => (curr === pet.id ? null : curr))
      );
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Mystery Pet Shop"
      data-testid="shop-modal"
    >
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-[32px] bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-4 sm:p-6 animate-pop-in flex flex-col gap-4">
        {/* Header with live Coin Balance */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D231E]">
              Pet Shop
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#5C493E]">
              Hatch Mystery Eggs with your sparkly coins!
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div
              data-testid="shop-coin-balance"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FFF4CC] border-2 border-[#2D231E] font-display text-base sm:text-lg font-extrabold text-[#B87412] tabular-nums"
            >
              <CoinIcon className="w-5 h-5 shrink-0" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              data-testid="shop-close-button"
              onClick={onClose}
              aria-label="Close Pet Shop"
              className="w-10 h-10 rounded-full bg-[#F6EFE4] border-2 border-[#2D231E] flex items-center justify-center hover:bg-[#EDE1CE] active:scale-95 cursor-pointer"
            >
              <X className="w-5 h-5 text-[#2D231E]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3 Big Toddler-Friendly Pet Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {MYSTERY_PET_CATALOG.map((pet) => {
            const isUnlocked =
              pet.id === 'pip' || unlockedPetIds.includes(pet.id);
            const isActive = activePetId === pet.id;
            const canAfford = coins >= pet.cost;
            const isHatching = hatchingId === pet.id;
            const isJustRevealed = revealedId === pet.id;
            const isWiggling = wiggleId === pet.id;

            return (
              <button
                key={pet.id}
                type="button"
                data-testid={`shop-pet-card-${pet.id}`}
                data-unlocked={isUnlocked ? 'true' : 'false'}
                onClick={() => handleCardPress(pet)}
                className={`relative flex flex-col items-center justify-between gap-2 p-3.5 rounded-[26px] border-[3px] border-[#2D231E] text-center transition-all duration-150 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  isActive
                    ? 'bg-[#E6FAF7] shadow-[0_5px_0_#2D231E] ring-4 ring-[#2BA89E]/45'
                    : isUnlocked
                      ? 'bg-[#FAF2E3] shadow-[0_4px_0_#2D231E] hover:bg-[#F5E7CE]'
                      : canAfford
                        ? 'bg-[#FFF7DC] shadow-[0_4px_0_#2D231E] ring-3 ring-[#FFD44A]/70 hover:bg-[#FFF0BD]'
                        : 'bg-[#F5EFE6] shadow-[0_4px_0_#2D231E] opacity-92'
                } ${isWiggling ? 'animate-snap-wiggle' : ''}`}
              >
                {isJustRevealed && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-[#F5B83D] border-2 border-[#2D231E] font-display text-xs font-extrabold text-[#2D231E] animate-bounce flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    New!
                  </span>
                )}

                <div
                  className={`flex items-center justify-center ${
                    isHatching
                      ? 'animate-egg-shake'
                      : isJustRevealed
                        ? 'animate-pop-in'
                        : ''
                  }`}
                >
                  {isUnlocked ? (
                    <PetAvatarPreview id={pet.id} />
                  ) : (
                    <MysteryEggSvg
                      primary={pet.eggPrimary}
                      spot={pet.eggSpot}
                    />
                  )}
                </div>

                <div>
                  <div className="font-display text-lg font-extrabold text-[#2D231E] leading-tight">
                    {isUnlocked ? pet.name : pet.eggLabel}
                  </div>
                  <div className="text-xs font-semibold text-[#6B574A] mt-0.5">
                    {isUnlocked ? pet.tagline : 'Mystery Animal'}
                  </div>
                </div>

                {isActive ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2BA89E] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Playing!
                  </span>
                ) : isUnlocked ? (
                  <span className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                    Switch!
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-[#2D231E] font-display text-xs font-extrabold ${
                      canAfford
                        ? 'bg-[#FFD44A] text-[#2D231E]'
                        : 'bg-[#EADFD0] text-[#6B574A]'
                    }`}
                  >
                    <CoinIcon className="w-4 h-4 shrink-0" />
                    {canAfford ? `Hatch! ${pet.cost}` : `${pet.cost}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] py-2.5 rounded-2xl font-display text-base font-extrabold bg-[#F4715E] text-[#FFFDF7] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[2px] cursor-pointer"
        >
          Back to Play
        </button>
      </div>
    </div>
  );
};
