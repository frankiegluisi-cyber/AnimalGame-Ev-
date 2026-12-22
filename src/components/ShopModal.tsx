import React, { useEffect, useRef, useState } from 'react';
import { Check, Home, Palette, PawPrint, Sparkles, Wand2, X } from 'lucide-react';
import {
  FUN_SHOP_CATALOG,
  MYSTERY_PET_CATALOG,
  ROOM_THEME_CATALOG,
  type FunUpgradeId,
  type MysteryPetDef,
  type PetId,
  type RoomThemePackId,
} from '../game/petEngine';
import { CoinIcon } from './HudIcons';

type ShopTab = 'pets' | 'rooms' | 'fun';

interface ShopModalProps {
  coins: number;
  unlockedPetIds: readonly string[];
  activePetId: string;
  unlockedRoomThemes?: readonly string[];
  activeRoomTheme?: string;
  unlockedFunIds?: readonly string[];
  activeTrail?: string;
  onUnlockPet: (petId: PetId) => void;
  onSelectPet: (petId: PetId) => void;
  onSelectOrUnlockRoomTheme?: (themeId: RoomThemePackId) => void;
  onSelectOrUnlockFun?: (upgradeId: FunUpgradeId) => void;
  onNeedMoreCoins: (itemLabel: string, coinsNeeded: number) => void;
  onClose: () => void;
}

export function MysteryEggSvg({
  primary,
  spot,
  className = 'w-20 h-22 sm:w-22 sm:h-24',
}: {
  primary: string;
  spot: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 80 88" className={className} aria-hidden="true">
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

export function PetAvatarPreview({
  id,
  className = 'w-20 h-22 sm:w-22 sm:h-24',
}: {
  id: PetId;
  className?: string;
}) {
  if (id === 'mochi') {
    return (
      <svg viewBox="0 0 80 88" className={className} aria-hidden="true">
        <path
          d="M27 32 C18 10, 26 4, 34 18 C37 24, 36 30, 35 34 Z"
          fill="#FFF3E8"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M28 28 C23 16, 27 11, 32 20 Z" fill="#FFB5C5" />
        <path
          d="M53 32 C62 10, 54 4, 46 18 C43 24, 44 30, 45 34 Z"
          fill="#FFF3E8"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M52 28 C57 16, 53 11, 48 20 Z" fill="#FFB5C5" />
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
      <svg viewBox="0 0 80 88" className={className} aria-hidden="true">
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
        <circle cx="40" cy="50" r="24" fill="#F5C472" stroke="#2D231E" strokeWidth="3.2" />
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

  if (id === 'luma') {
    return (
      <svg viewBox="0 0 80 88" className={className} aria-hidden="true">
        <path d="M21 38 L15 16 L33 27 Z" fill="#E3CEFB" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M59 38 L65 16 L47 27 Z" fill="#E3CEFB" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="40" cy="50" r="24" fill="#E3CEFB" stroke="#2D231E" strokeWidth="3.2" />
        {/* Golden Unicorn Horn */}
        <path d="M35 28 L40 6 L45 28 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M32 30 Q40 23 48 30" fill="#FF9ED6" stroke="#2D231E" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="40" cy="58" rx="12" ry="8.5" fill="#FFFDFB" />
        <circle cx="31" cy="47" r="4" fill="#2D231E" />
        <circle cx="30" cy="45.5" r="1.4" fill="#FFFFFF" />
        <circle cx="49" cy="47" r="4" fill="#2D231E" />
        <circle cx="48" cy="45.5" r="1.4" fill="#FFFFFF" />
        <ellipse cx="40" cy="54" rx="3.4" ry="2.4" fill="#9D6EC8" />
        <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (id === 'puddle') {
    return (
      <svg viewBox="0 0 80 88" className={className} aria-hidden="true">
        <circle cx="20" cy="34" r="9" fill="#A67856" stroke="#2D231E" strokeWidth="3" />
        <circle cx="20" cy="34" r="4.5" fill="#F0C7A8" />
        <circle cx="60" cy="34" r="9" fill="#A67856" stroke="#2D231E" strokeWidth="3" />
        <circle cx="60" cy="34" r="4.5" fill="#F0C7A8" />
        <circle cx="40" cy="50" r="24" fill="#A67856" stroke="#2D231E" strokeWidth="3.2" />
        <ellipse cx="40" cy="58" rx="14" ry="9.5" fill="#FFF5E4" />
        <path d="M22 57 L29 56 M22 61 L29 59 M58 57 L51 56 M58 61 L51 59" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        <circle cx="31" cy="47" r="4" fill="#2D231E" />
        <circle cx="30" cy="45.5" r="1.4" fill="#FFFFFF" />
        <circle cx="49" cy="47" r="4" fill="#2D231E" />
        <circle cx="48" cy="45.5" r="1.4" fill="#FFFFFF" />
        <ellipse cx="40" cy="54" rx="3.8" ry="2.6" fill="#3A261B" />
        <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // Pip the orange fox-kit
  return (
    <svg viewBox="0 0 80 88" className={className} aria-hidden="true">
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
  unlockedRoomThemes = ['classic_cottage'],
  activeRoomTheme = 'classic_cottage',
  unlockedFunIds = [],
  activeTrail = '',
  onUnlockPet,
  onSelectPet,
  onSelectOrUnlockRoomTheme,
  onSelectOrUnlockFun,
  onNeedMoreCoins,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ShopTab>('pets');
  const [wiggleId, setWiggleId] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, [onClose]);

  const triggerWiggle = (id: string) => {
    setWiggleId(id);
    const timerId = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== timerId);
      setWiggleId((curr) => (curr === id ? null : curr));
    }, 380);
    timersRef.current.push(timerId);
  };

  const handleCardPress = (pet: MysteryPetDef) => {
    const isUnlocked = pet.id === 'pip' || unlockedPetIds.includes(pet.id);
    if (isUnlocked) {
      onSelectPet(pet.id);
      return;
    }

    if (coins < pet.cost) {
      triggerWiggle(pet.id);
      onNeedMoreCoins(pet.eggLabel, pet.cost - coins);
      return;
    }

    // Launch Nursery Hatching Sequence immediately
    onUnlockPet(pet.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Mystery Pet Shop"
      data-testid="shop-modal"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-[32px] bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-4 sm:p-6 animate-pop-in flex flex-col gap-3.5">
        {/* Header with live Coin Balance */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D231E]">
              Pet Shop
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#5C493E]">
              Hatch Mystery Eggs, decorate rooms, and unlock magic!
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

        {/* Big Clear Icon Tabs: Pets | Rooms | Fun */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            data-testid="shop-tab-pets"
            onClick={() => setActiveTab('pets')}
            className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-sm sm:text-base font-extrabold cursor-pointer transition-all active:scale-95 ${
              activeTab === 'pets'
                ? 'bg-[#2BA89E] text-[#FFFDF7] shadow-[0_3px_0_#2D231E]'
                : 'bg-[#FAF2E3] text-[#2D231E] hover:bg-[#F3E5CE]'
            }`}
          >
            <PawPrint className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Pets</span>
          </button>
          <button
            type="button"
            data-testid="shop-tab-rooms"
            onClick={() => setActiveTab('rooms')}
            className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-sm sm:text-base font-extrabold cursor-pointer transition-all active:scale-95 ${
              activeTab === 'rooms'
                ? 'bg-[#8B72D6] text-[#FFFDF7] shadow-[0_3px_0_#2D231E]'
                : 'bg-[#FAF2E3] text-[#2D231E] hover:bg-[#F3E5CE]'
            }`}
          >
            <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Rooms</span>
          </button>
          <button
            type="button"
            data-testid="shop-tab-fun"
            onClick={() => setActiveTab('fun')}
            className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-sm sm:text-base font-extrabold cursor-pointer transition-all active:scale-95 ${
              activeTab === 'fun'
                ? 'bg-[#F5B83D] text-[#2D231E] shadow-[0_3px_0_#2D231E]'
                : 'bg-[#FAF2E3] text-[#2D231E] hover:bg-[#F3E5CE]'
            }`}
          >
            <Wand2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Fun</span>
          </button>
        </div>

        {/* TAB 1: PETS (Pip + 4 Mystery Eggs) */}
        {activeTab === 'pets' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {MYSTERY_PET_CATALOG.map((pet) => {
              const isUnlocked =
                pet.id === 'pip' || unlockedPetIds.includes(pet.id);
              const isActive = activePetId === pet.id;
              const canAfford = coins >= pet.cost;
              const isWiggling = wiggleId === pet.id;

              return (
                <button
                  key={pet.id}
                  type="button"
                  data-testid={`shop-pet-card-${pet.id}`}
                  data-unlocked={isUnlocked ? 'true' : 'false'}
                  onClick={() => handleCardPress(pet)}
                  className={`relative flex flex-col items-center justify-between gap-2 p-3 rounded-[24px] border-[3px] border-[#2D231E] text-center transition-all duration-150 cursor-pointer touch-manipulation select-none active:scale-95 ${
                    isActive
                      ? 'bg-[#E6FAF7] shadow-[0_5px_0_#2D231E] ring-4 ring-[#2BA89E]/45'
                      : isUnlocked
                        ? 'bg-[#FAF2E3] shadow-[0_4px_0_#2D231E] hover:bg-[#F5E7CE]'
                        : canAfford
                          ? 'bg-[#FFF7DC] shadow-[0_4px_0_#2D231E] ring-3 ring-[#FFD44A]/70 hover:bg-[#FFF0BD]'
                          : 'bg-[#F5EFE6] shadow-[0_4px_0_#2D231E] opacity-92'
                  } ${isWiggling ? 'animate-snap-wiggle' : ''}`}
                >
                  <div className="flex items-center justify-center">
                    {isUnlocked ? (
                      <PetAvatarPreview id={pet.id} className="w-18 h-20 sm:w-20 sm:h-22" />
                    ) : (
                      <MysteryEggSvg
                        primary={pet.eggPrimary}
                        spot={pet.eggSpot}
                        className="w-18 h-20 sm:w-20 sm:h-22"
                      />
                    )}
                  </div>

                  <div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-[#2D231E] leading-tight">
                      {isUnlocked ? pet.name : pet.eggLabel}
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-[#6B574A] mt-0.5">
                      {isUnlocked ? `${pet.species} • ${pet.tagline}` : 'Mystery Animal'}
                    </div>
                  </div>

                  {isActive ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2BA89E] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Playing!
                    </span>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                      Switch!
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border-2 border-[#2D231E] font-display text-xs font-extrabold ${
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
        )}

        {/* TAB 2: ROOMS (Unlockable Room Theme Packs) */}
        {activeTab === 'rooms' && (
          <div className="grid grid-cols-2 gap-3">
            {ROOM_THEME_CATALOG.map((theme) => {
              const isUnlocked =
                theme.cost === 0 || unlockedRoomThemes.includes(theme.id);
              const isActive = activeRoomTheme === theme.id;
              const canAfford = coins >= theme.cost;
              const isWiggling = wiggleId === `room-${theme.id}`;

              return (
                <button
                  key={theme.id}
                  type="button"
                  data-testid={`shop-room-card-${theme.id}`}
                  onClick={() => {
                    if (!isUnlocked && !canAfford) {
                      triggerWiggle(`room-${theme.id}`);
                      onNeedMoreCoins(theme.label, theme.cost - coins);
                      return;
                    }
                    onSelectOrUnlockRoomTheme?.(theme.id);
                  }}
                  className={`flex flex-col items-center justify-between gap-2.5 p-3.5 rounded-[24px] border-[3px] border-[#2D231E] text-center cursor-pointer active:scale-95 transition-all ${
                    isActive
                      ? 'bg-[#F0ECFF] shadow-[0_5px_0_#2D231E] ring-4 ring-[#8B72D6]/45'
                      : isUnlocked
                        ? 'bg-[#FAF2E3] shadow-[0_4px_0_#2D231E] hover:bg-[#F5E7CE]'
                        : canAfford
                          ? 'bg-[#FFF7DC] shadow-[0_4px_0_#2D231E] hover:bg-[#FFF0BD]'
                          : 'bg-[#F5EFE6] shadow-[0_4px_0_#2D231E]'
                  } ${isWiggling ? 'animate-snap-wiggle' : ''}`}
                >
                  <div
                    className="w-16 h-16 rounded-2xl border-[2.5px] border-[#2D231E] flex items-center justify-center shadow-inner"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <Palette className="w-8 h-8 text-[#FFFDF7]" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-display text-base sm:text-lg font-extrabold text-[#2D231E]">
                      {theme.label}
                    </div>
                    <div className="text-xs font-semibold text-[#6B574A]">
                      {theme.tagline}
                    </div>
                  </div>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8B72D6] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Active!
                    </span>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                      Use!
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border-2 border-[#2D231E] font-display text-xs font-extrabold ${
                        canAfford
                          ? 'bg-[#FFD44A] text-[#2D231E]'
                          : 'bg-[#EADFD0] text-[#6B574A]'
                      }`}
                    >
                      <CoinIcon className="w-4 h-4 shrink-0" />
                      {theme.cost}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* TAB 3: FUN (Sparkle Treats, Disco Bubble Wand, Drag-Trail Sparkles) */}
        {activeTab === 'fun' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {FUN_SHOP_CATALOG.map((upgrade) => {
              const isUnlocked = unlockedFunIds.includes(upgrade.id);
              const isTrailActive =
                upgrade.id === 'rainbow_trail'
                  ? activeTrail === 'rainbow_trail'
                  : isUnlocked;
              const canAfford = coins >= upgrade.cost;
              const isWiggling = wiggleId === `fun-${upgrade.id}`;

              return (
                <button
                  key={upgrade.id}
                  type="button"
                  data-testid={`shop-fun-card-${upgrade.id}`}
                  onClick={() => {
                    if (!isUnlocked && !canAfford) {
                      triggerWiggle(`fun-${upgrade.id}`);
                      onNeedMoreCoins(upgrade.label, upgrade.cost - coins);
                      return;
                    }
                    onSelectOrUnlockFun?.(upgrade.id);
                  }}
                  className={`flex flex-col items-center justify-between gap-2.5 p-3.5 rounded-[24px] border-[3px] border-[#2D231E] text-center cursor-pointer active:scale-95 transition-all ${
                    isTrailActive
                      ? 'bg-[#FFF7DC] shadow-[0_5px_0_#2D231E] ring-4 ring-[#F5B83D]/50'
                      : isUnlocked
                        ? 'bg-[#FAF2E3] shadow-[0_4px_0_#2D231E]'
                        : canAfford
                          ? 'bg-[#FFF7DC] shadow-[0_4px_0_#2D231E] hover:bg-[#FFF0BD]'
                          : 'bg-[#F5EFE6] shadow-[0_4px_0_#2D231E]'
                  } ${isWiggling ? 'animate-snap-wiggle' : ''}`}
                >
                  <div
                    className="w-16 h-16 rounded-2xl border-[2.5px] border-[#2D231E] flex items-center justify-center shadow-inner"
                    style={{ backgroundColor: upgrade.accent }}
                  >
                    <Sparkles className="w-8 h-8 text-[#FFFDF7]" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-display text-base font-extrabold text-[#2D231E]">
                      {upgrade.label}
                    </div>
                    <div className="text-xs font-semibold text-[#6B574A]">
                      {upgrade.tagline}
                    </div>
                  </div>
                  {isTrailActive ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#58C472] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      On!
                    </span>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                      Turn On!
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border-2 border-[#2D231E] font-display text-xs font-extrabold ${
                        canAfford
                          ? 'bg-[#FFD44A] text-[#2D231E]'
                          : 'bg-[#EADFD0] text-[#6B574A]'
                      }`}
                    >
                      <CoinIcon className="w-4 h-4 shrink-0" />
                      {upgrade.cost}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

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
