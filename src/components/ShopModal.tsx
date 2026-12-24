import React, { useEffect, useRef, useState } from 'react';
import { Check, Crown, Home, PawPrint, Sparkles, Star, Wand2, X } from 'lucide-react';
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
import {
  GOLD_HINT_FADE_START_MS,
  GOLD_HINT_TOTAL_MS,
  getAffordableShopItemIds,
  resolveShopGuideTarget,
  type ShopGuideTab,
} from '../game/update1Helpers';
import { getShopTierBadge } from '../game/phase2Helpers';

type ShopTab = ShopGuideTab;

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
  isLegendary = false,
  className = 'w-20 h-22 sm:w-22 sm:h-24',
}: {
  primary: string;
  spot: string;
  isLegendary?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 88"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="40" cy="80" rx="22" ry="5" fill="#2D231E" opacity="0.16" />
      <path
        d="M40 10 C22 10, 12 34, 12 52 C12 70, 24 80, 40 80 C56 80, 68 70, 68 52 C68 34, 58 10, 40 10 Z"
        fill={primary}
        stroke={isLegendary ? '#B87412' : '#2D231E'}
        strokeWidth="3.5"
      />
      <circle cx="27" cy="40" r="7" fill={spot} opacity="0.85" />
      <circle cx="53" cy="56" r="8" fill={spot} opacity="0.85" />
      <circle cx="31" cy="64" r="4.5" fill={spot} opacity="0.7" />
      <path
        d="M28 24 Q34 17 41 18"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.75"
      />
      {isLegendary && (
        <>
          <path
            d="M28 14 L32 4 L40 10 L48 4 L52 14 Z"
            fill="#FFD44A"
            stroke="#2D231E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="24" r="2.6" fill="#FFD44A" />
          <circle cx="65" cy="26" r="2.6" fill="#FF9ED6" />
        </>
      )}
      <text
        x="40"
        y="54"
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
      <svg viewBox="0 0 80 88" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
        <path
          d="M27 32 C18 8, 26 3, 34 17 C37 24, 36 30, 35 34 Z"
          fill="#FFF3E8"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M28 28 C23 15, 27 10, 32 19 Z" fill="#FFB5C5" />
        <path
          d="M53 32 C62 8, 54 3, 46 17 C43 24, 44 30, 45 34 Z"
          fill="#FFF3E8"
          stroke="#2D231E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M52 28 C57 15, 53 10, 48 19 Z" fill="#FFB5C5" />
        <circle cx="40" cy="52" r="24" fill="#FFF3E8" stroke="#2D231E" strokeWidth="3.2" />
        <ellipse cx="26" cy="58" rx="4.5" ry="2.8" fill="#FF9FB2" opacity="0.7" />
        <ellipse cx="54" cy="58" rx="4.5" ry="2.8" fill="#FF9FB2" opacity="0.7" />
        <circle cx="31" cy="49" r="4" fill="#2D231E" />
        <circle cx="30" cy="47.5" r="1.4" fill="#FFFFFF" />
        <circle cx="49" cy="49" r="4" fill="#2D231E" />
        <circle cx="48" cy="47.5" r="1.4" fill="#FFFFFF" />
        <ellipse cx="40" cy="55" rx="3.2" ry="2.2" fill="#F48A9E" />
        <rect x="37.5" y="61" width="5" height="3.2" rx="1" fill="#FFFFFF" stroke="#2D231E" strokeWidth="1.4" />
        <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (id === 'biscuit') {
    return (
      <svg viewBox="0 0 80 88" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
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
        <path d="M37 62 Q40 69 43 62 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="1.6" />
        <path d="M35 60 Q40 65 45 60" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (id === 'luma') {
    return (
      <svg viewBox="0 0 80 88" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
        <path d="M21 38 L15 16 L33 27 Z" fill="#E3CEFB" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M59 38 L65 16 L47 27 Z" fill="#E3CEFB" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="40" cy="50" r="24" fill="#E3CEFB" stroke="#B87412" strokeWidth="3.4" />
        {/* Spiraling Golden Unicorn Horn & Pastel Rainbow Mane */}
        <path d="M35 28 L40 5 L45 28 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M37 21 L43 17 M38 14 L42 12" stroke="#FFF9D6" strokeWidth="2" strokeLinecap="round" />
        <path d="M28 31 Q35 21 41 29 Q47 21 53 31" fill="#FF9ED6" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M34 29 Q40 24 46 29" stroke="#7BE3D9" strokeWidth="3" strokeLinecap="round" fill="none" />
        <ellipse cx="40" cy="58" rx="12" ry="8.5" fill="#FFFDFB" />
        <circle cx="25" cy="56" r="2" fill="#FFD44A" />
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
      <svg viewBox="0 0 80 88" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
        <circle cx="19" cy="36" r="9" fill="#A67856" stroke="#2D231E" strokeWidth="3" />
        <circle cx="19" cy="36" r="4.5" fill="#F0C7A8" />
        <circle cx="61" cy="36" r="9" fill="#A67856" stroke="#2D231E" strokeWidth="3" />
        <circle cx="61" cy="36" r="4.5" fill="#F0C7A8" />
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

  if (id === 'clover') {
    return (
      <svg viewBox="0 0 80 88" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
        <circle cx="21" cy="30" r="10" fill="#2E2B2A" stroke="#2D231E" strokeWidth="2.8" />
        <circle cx="59" cy="30" r="10" fill="#2E2B2A" stroke="#2D231E" strokeWidth="2.8" />
        <circle cx="40" cy="50" r="24" fill="#FFFFFF" stroke="#2D231E" strokeWidth="3.2" />
        <ellipse cx="30" cy="47" rx="7.5" ry="6.5" transform="rotate(-14 30 47)" fill="#2E2B2A" />
        <ellipse cx="50" cy="47" rx="7.5" ry="6.5" transform="rotate(14 50 47)" fill="#2E2B2A" />
        <circle cx="31" cy="47" r="3" fill="#FFFFFF" />
        <circle cx="31" cy="47" r="1.6" fill="#2D231E" />
        <circle cx="49" cy="47" r="3" fill="#FFFFFF" />
        <circle cx="49" cy="47" r="1.6" fill="#2D231E" />
        <ellipse cx="24" cy="57" rx="4.2" ry="2.6" fill="#FF9EB5" opacity="0.75" />
        <ellipse cx="56" cy="57" rx="4.2" ry="2.6" fill="#FF9EB5" opacity="0.75" />
        <ellipse cx="40" cy="55" rx="3.8" ry="2.6" fill="#2D231E" />
        <path d="M35 61 Q40 65 45 61" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // Pip the orange fox-kit
  return (
    <svg viewBox="0 0 80 88" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <path d="M20 38 L15 16 L33 27 Z" fill="#F59656" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M60 38 L65 16 L47 27 Z" fill="#F59656" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="40" cy="50" r="24" fill="#F59656" stroke="#2D231E" strokeWidth="3.2" />
      <path d="M22 55 C28 48, 52 48, 58 55 C55 67, 46 72, 40 72 C34 72, 25 67, 22 55 Z" fill="#FFF8EC" />
      <path d="M18 55 L26 54 M18 59 L26 57 M62 55 L54 54 M62 59 L54 57" stroke="#2D231E" strokeWidth="1.7" strokeLinecap="round" opacity="0.65" />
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
  const guideTarget = resolveShopGuideTarget({
    coins,
    unlockedPetIds,
    unlockedRoomThemes,
    unlockedFunIds,
  });

  const [activeTab, setActiveTab] = useState<ShopTab>(
    () => guideTarget?.tab ?? 'pets'
  );
  const [guideVisible, setGuideVisible] = useState<boolean>(
    () => guideTarget !== null
  );
  const [guideFading, setGuideFading] = useState(false);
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

  useEffect(() => {
    if (!guideTarget || !guideVisible) return;
    setGuideFading(false);
    const fadeId = window.setTimeout(
      () => setGuideFading(true),
      GOLD_HINT_FADE_START_MS
    );
    const hideId = window.setTimeout(
      () => setGuideVisible(false),
      GOLD_HINT_TOTAL_MS
    );
    return () => {
      window.clearTimeout(fadeId);
      window.clearTimeout(hideId);
    };
  }, [guideTarget?.id, guideVisible]);

  const dismissGuide = () => {
    setGuideVisible(false);
    setGuideFading(false);
  };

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
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Mystery Pet Shop"
      data-testid="shop-modal"
    >
      {(() => {
        const affordable = getAffordableShopItemIds({
          coins,
          unlockedPetIds,
          unlockedRoomThemes,
          unlockedFunIds,
        });

        const renderRoomArt = (themeId: RoomThemePackId) => {
          switch (themeId) {
            case 'pastel_cloud':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M12 42 C10 34, 18 30, 23 32 C26 24, 38 24, 41 32 C48 30, 54 36, 52 43 C51 48, 14 48, 12 42 Z" fill="#FFFDF7" stroke="#2D231E" strokeWidth="2.8" />
                  <path d="M24 38 C24 22, 34 14, 44 16 C40 24, 40 32, 42 38" fill="none" stroke="#F5B83D" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M29 22 V37 M34 20 V37 M39 20 V37" stroke="#F48A9E" strokeWidth="2" />
                  <circle cx="18" cy="18" r="3" fill="#FFD44A" />
                </svg>
              );
            case 'rainbow_meadow':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M10 38 A22 22 0 0 1 54 38" fill="none" stroke="#FF8DA1" strokeWidth="4.5" strokeLinecap="round" />
                  <path d="M16 38 A16 16 0 0 1 48 38" fill="none" stroke="#FFD44A" strokeWidth="4.5" strokeLinecap="round" />
                  <path d="M22 38 A10 10 0 0 1 42 38" fill="none" stroke="#58C472" strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="32" cy="40" r="10" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.6" />
                  <circle cx="29" cy="39" r="1.5" fill="#2D231E" />
                  <circle cx="35" cy="39" r="1.5" fill="#2D231E" />
                  <path d="M29.5 43 Q32 45.5 34.5 43" fill="none" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              );
            case 'starlight_palace':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M32 8 L37 22 L52 24 L40 33 L44 48 L32 39 L20 48 L24 33 L12 24 L27 22 Z" fill="#FFE066" stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
                  <circle cx="32" cy="28" r="5" fill="#C7A8FF" stroke="#2D231E" strokeWidth="2" />
                  <circle cx="15" cy="14" r="3" fill="#FFFDF7" />
                  <circle cx="50" cy="48" r="3" fill="#7BE3D9" />
                </svg>
              );
            case 'golden_palace':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M12 28 L20 14 L32 22 L44 14 L52 28 V48 H12 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
                  <path d="M24 48 V35 C24 30, 40 30, 40 35 V48" fill="#FFF7CC" stroke="#2D231E" strokeWidth="2.5" />
                  <circle cx="32" cy="12" r="5" fill="#FFF3A1" stroke="#2D231E" strokeWidth="2.2" />
                  <circle cx="14" cy="14" r="2.5" fill="#FFE066" />
                  <circle cx="50" cy="14" r="2.5" fill="#FFE066" />
                </svg>
              );
            case 'classic_cottage':
            default:
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M14 30 L32 14 L50 30 V50 H14 Z" fill="#FFE5B8" stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
                  <path d="M10 31 L32 12 L54 31" fill="none" stroke="#F4715E" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="32" cy="33" r="6" fill="#4A2E20" />
                  <circle cx="32" cy="48" r="4.5" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
                </svg>
              );
          }
        };

        const renderToyArt = (toyId: FunUpgradeId) => {
          switch (toyId) {
            case 'giggle_maracas':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <g transform="rotate(-22 24 32)">
                    <rect x="21" y="34" width="6" height="18" rx="3" fill="#F5B83D" stroke="#2D231E" strokeWidth="2.4" />
                    <ellipse cx="24" cy="22" rx="11" ry="13" fill="#F4715E" stroke="#2D231E" strokeWidth="2.6" />
                    <path d="M14 22 H34" stroke="#FFE066" strokeWidth="4" />
                  </g>
                  <g transform="rotate(24 41 34)">
                    <rect x="38" y="35" width="6" height="17" rx="3" fill="#F5B83D" stroke="#2D231E" strokeWidth="2.4" />
                    <ellipse cx="41" cy="24" rx="10.5" ry="12" fill="#2BA89E" stroke="#2D231E" strokeWidth="2.6" />
                    <path d="M31 24 H51" stroke="#FF9ED6" strokeWidth="3.8" />
                  </g>
                </svg>
              );
            case 'squeaky_duck_toy':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M12 40 C12 29, 24 29, 32 32 C41 34, 50 30, 52 40 C52 50, 42 54, 30 54 C18 54, 12 49, 12 40 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
                  <circle cx="38" cy="24" r="11" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
                  <path d="M48 22 L57 25 L48 29 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.4" strokeLinejoin="round" />
                  <circle cx="41" cy="21" r="2.3" fill="#2D231E" />
                  <circle cx="16" cy="18" r="4" fill="#B8F0FF" stroke="#2D231E" strokeWidth="1.8" />
                </svg>
              );
            case 'sparkle_treats':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <rect x="18" y="18" width="28" height="34" rx="9" fill="#FFF4CC" stroke="#2D231E" strokeWidth="2.8" />
                  <rect x="20" y="11" width="24" height="8" rx="4" fill="#F4715E" stroke="#2D231E" strokeWidth="2.5" />
                  <path d="M32 25 L35 32 L42 33 L37 38 L38.5 45 L32 41.5 L25.5 45 L27 38 L22 33 L29 32 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
                </svg>
              );
            case 'disco_wand':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M14 52 L32 32" stroke="#9D7DE0" strokeWidth="6.5" strokeLinecap="round" />
                  <path d="M14 52 L32 32" stroke="#2D231E" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="40" cy="22" r="13" fill="#E3F7FC" stroke="#FF8DA1" strokeWidth="4" />
                  <circle cx="40" cy="22" r="13" fill="none" stroke="#2D231E" strokeWidth="1.8" />
                  <circle cx="52" cy="11" r="4" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.8" />
                </svg>
              );
            case 'rainbow_trail':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M32 34 V56" stroke="#C9831B" strokeWidth="4.5" strokeLinecap="round" />
                  <path d="M32 32 L18 16 C26 12, 34 18, 32 32 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.4" />
                  <path d="M32 32 L48 18 C52 26, 46 34, 32 32 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.4" />
                  <path d="M32 32 L46 48 C38 52, 30 46, 32 32 Z" fill="#2BA89E" stroke="#2D231E" strokeWidth="2.4" />
                  <path d="M32 32 L16 46 C12 38, 18 30, 32 32 Z" fill="#9D7DE0" stroke="#2D231E" strokeWidth="2.4" />
                  <circle cx="32" cy="32" r="5" fill="#FFFDF7" stroke="#2D231E" strokeWidth="2.4" />
                </svg>
              );
            case 'golden_star_wand':
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <path d="M13 53 L33 33" stroke="#D9821E" strokeWidth="6.5" strokeLinecap="round" />
                  <path d="M13 53 L33 33" stroke="#FFE066" strokeWidth="3" strokeLinecap="round" />
                  <path d="M40 8 L44 19 L56 20 L46 27 L49 38 L40 32 L31 38 L34 27 L24 20 L36 19 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.6" strokeLinejoin="round" />
                  <circle cx="19" cy="20" r="3.5" fill="#FFF3A1" stroke="#2D231E" strokeWidth="1.6" />
                  <circle cx="52" cy="44" r="3" fill="#FF9ED6" stroke="#2D231E" strokeWidth="1.5" />
                </svg>
              );
            case 'bubble_machine':
            default:
              return (
                <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
                  <rect x="14" y="26" width="34" height="24" rx="10" fill="#9D7DE0" stroke="#2D231E" strokeWidth="2.8" />
                  <circle cx="31" cy="38" r="8" fill="#E3FAFF" stroke="#2D231E" strokeWidth="2.5" />
                  <circle cx="48" cy="18" r="6" fill="#B8F0FF" stroke="#2D231E" strokeWidth="2.2" />
                  <circle cx="36" cy="14" r="4.5" fill="#FFE8F6" stroke="#2D231E" strokeWidth="2" />
                  <circle cx="22" cy="17" r="3.5" fill="#FFF4CC" stroke="#2D231E" strokeWidth="1.8" />
                </svg>
              );
          }
        };

        return (
          <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-[32px] bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-4 sm:p-6 animate-pop-in flex flex-col gap-3.5">
            {/* Header with instant live Coin Balance */}
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D231E]">
                  Pet Shop
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#5C493E]">
                  Hatch friends, decorate live rooms, and collect playful toys!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div
                  data-testid="shop-coin-balance"
                  className="flex items-center gap-1.5 min-h-[48px] px-3.5 py-1.5 rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#2D231E] font-display text-lg sm:text-xl font-extrabold text-[#B87412] tabular-nums shadow-xs"
                >
                  <CoinIcon className="w-5 h-5 shrink-0" />
                  <span>{coins}</span>
                </div>
                <button
                  type="button"
                  data-testid="shop-close-button"
                  onClick={onClose}
                  aria-label="Close Pet Shop"
                  className="min-w-[52px] min-h-[52px] rounded-full bg-[#F6EFE4] border-[2.5px] border-[#2D231E] flex items-center justify-center hover:bg-[#EDE1CE] active:scale-95 cursor-pointer"
                >
                  <X className="w-6 h-6 text-[#2D231E]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Spacious Toddler-Friendly Category Tabs (>=52px height): Pets | Rooms | Toys */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="shop-tab-pets"
                onClick={() => {
                  setActiveTab('pets');
                  if (guideTarget?.tab !== 'pets') dismissGuide();
                }}
                className={`relative min-h-[54px] flex items-center justify-center gap-2 px-3 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-sm sm:text-base font-extrabold cursor-pointer transition-all active:scale-95 ${
                  activeTab === 'pets'
                    ? 'bg-[#2BA89E] text-[#FFFDF7] shadow-[0_3px_0_#2D231E]'
                    : 'bg-[#FAF2E3] text-[#2D231E] hover:bg-[#F3E5CE]'
                }`}
              >
                <PawPrint className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Pets</span>
                {affordable.pets.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="w-5 h-5 rounded-full bg-[#FFD44A] border-2 border-[#2D231E] text-[10px] font-black text-[#2D231E] flex items-center justify-center"
                  >
                    ★
                  </span>
                )}
              </button>
              <button
                type="button"
                data-testid="shop-tab-rooms"
                onClick={() => {
                  setActiveTab('rooms');
                  if (guideTarget?.tab !== 'rooms') dismissGuide();
                }}
                className={`relative min-h-[54px] flex items-center justify-center gap-2 px-3 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-sm sm:text-base font-extrabold cursor-pointer transition-all active:scale-95 ${
                  activeTab === 'rooms'
                    ? 'bg-[#8B72D6] text-[#FFFDF7] shadow-[0_3px_0_#2D231E]'
                    : 'bg-[#FAF2E3] text-[#2D231E] hover:bg-[#F3E5CE]'
                }`}
              >
                <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Rooms</span>
                {affordable.rooms.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="w-5 h-5 rounded-full bg-[#FFD44A] border-2 border-[#2D231E] text-[10px] font-black text-[#2D231E] flex items-center justify-center"
                  >
                    ★
                  </span>
                )}
              </button>
              <button
                type="button"
                data-testid="shop-tab-fun"
                onClick={() => {
                  setActiveTab('fun');
                  if (guideTarget?.tab !== 'fun') dismissGuide();
                }}
                className={`relative min-h-[54px] flex items-center justify-center gap-2 px-3 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-sm sm:text-base font-extrabold cursor-pointer transition-all active:scale-95 ${
                  activeTab === 'fun'
                    ? 'bg-[#F5B83D] text-[#2D231E] shadow-[0_3px_0_#2D231E]'
                    : 'bg-[#FAF2E3] text-[#2D231E] hover:bg-[#F3E5CE]'
                }`}
              >
                <Wand2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Toys</span>
                {affordable.fun.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="w-5 h-5 rounded-full bg-[#F4715E] border-2 border-[#2D231E] text-[10px] font-black text-white flex items-center justify-center"
                  >
                    ★
                  </span>
                )}
              </button>
            </div>

            {/* TAB 1: PETS (Pip + Mystery Eggs + Golden Luma in final showcase slot) */}
            {activeTab === 'pets' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {MYSTERY_PET_CATALOG.map((pet) => {
                    const isUnlocked =
                      pet.id === 'pip' || unlockedPetIds.includes(pet.id);
                    const isActive = activePetId === pet.id;
                    const isLegendary = pet.tier === 'legendary';
                    const canAfford = coins >= pet.cost;
                    const isAffordableUnowned = !isUnlocked && canAfford;
                    const isWiggling = wiggleId === pet.id;
                    const isGuided =
                      guideVisible &&
                      guideTarget?.tab === 'pets' &&
                      guideTarget.id === pet.id;

                    return (
                      <button
                        key={pet.id}
                        type="button"
                        data-testid={`shop-pet-card-${pet.id}`}
                        data-unlocked={isUnlocked ? 'true' : 'false'}
                        data-affordable={isAffordableUnowned ? 'true' : 'false'}
                        data-shop-guided={isGuided ? 'true' : 'false'}
                        onClick={() => {
                          dismissGuide();
                          handleCardPress(pet);
                        }}
                        className={`relative overflow-hidden flex flex-col items-center justify-between gap-2 p-3.5 min-h-[196px] rounded-[24px] border-[3px] text-center transition-all duration-150 cursor-pointer touch-manipulation select-none active:scale-95 ${
                          isLegendary
                            ? 'border-[#B87412] bg-gradient-to-b from-[#FFFDF0] via-[#FFF6D1] to-[#FFECB0] ring-4 ring-[#FFD44A] shadow-[0_0_24px_rgba(255,212,74,0.85)] hover:brightness-105'
                            : isActive
                              ? 'border-[#2D231E] bg-[#E6FAF7] shadow-[0_5px_0_#2D231E] ring-4 ring-[#2BA89E]/45'
                              : isUnlocked
                                ? 'border-[#2D231E] bg-[#FAF2E3] shadow-[0_4px_0_#2D231E] hover:bg-[#F5E7CE]'
                                : isAffordableUnowned
                                  ? 'border-[#2D231E] bg-[#FFF8DC] shadow-[0_5px_0_#2D231E] ring-4 ring-[#FFD44A]/85 animate-gold-hint-outline hover:bg-[#FFF0BD]'
                                  : 'border-[#2D231E] bg-[#F5EFE6] shadow-[0_4px_0_#2D231E] opacity-92'
                        } ${isGuided ? 'animate-gold-hint-outline' : ''} ${
                          isWiggling ? 'animate-snap-wiggle' : ''
                        }`}
                      >
                        {isGuided && (
                          <span
                            aria-hidden="true"
                            data-testid="shop-guide-ring"
                            className={`pointer-events-none absolute inset-0 rounded-[21px] ring-4 ring-[#FFD44A]/85 transition-opacity duration-500 ${
                              guideFading ? 'opacity-0' : 'opacity-100'
                            }`}
                          />
                        )}
                        {isAffordableUnowned && (
                          <span
                            data-testid="shop-can-get-badge"
                            className="relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#58C472] border-2 border-[#2D231E] font-display text-[10px] sm:text-[11px] font-black text-[#FFFDF7] shadow-xs"
                          >
                            <Star className="w-3 h-3 fill-[#FFE066] text-[#FFE066]" aria-hidden="true" />
                            <span>You can get this!</span>
                          </span>
                        )}
                        {isLegendary && !isAffordableUnowned && (
                          <>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-gold-shimmer"
                            />
                            <span
                              data-testid="legendary-pet-badge"
                              className="relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD44A] border-2 border-[#2D231E] font-display text-[10px] sm:text-[11px] font-black text-[#2D231E] shadow-xs"
                            >
                              <Crown className="w-3 h-3 text-[#B87412]" aria-hidden="true" />
                              <span>#1 Grand Prize</span>
                            </span>
                          </>
                        )}

                        <div className="relative z-10 flex items-center justify-center">
                          {isUnlocked ? (
                            <PetAvatarPreview id={pet.id} className="w-18 h-20 sm:w-20 sm:h-22" />
                          ) : (
                            <MysteryEggSvg
                              primary={pet.eggPrimary}
                              spot={pet.eggSpot}
                              isLegendary={isLegendary}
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
                          <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#2BA89E] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold">
                            <Check className="w-4 h-4" aria-hidden="true" />
                            Playing!
                          </span>
                        ) : isUnlocked ? (
                          <span className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold">
                            Switch!
                          </span>
                        ) : (
                          <span className="relative inline-flex flex-col items-center">
                            {isGuided && (
                              <span
                                aria-hidden="true"
                                data-testid="shop-guide-arrow"
                                className={`pointer-events-none absolute -left-8 top-1/2 -translate-y-1/2 -rotate-90 z-20 transition-opacity duration-500 ${
                                  guideFading ? 'opacity-0' : 'opacity-100'
                                }`}
                              >
                                <svg
                                  viewBox="0 0 28 28"
                                  className="w-7 h-7 animate-guide-arrow-bounce drop-shadow-[0_2px_4px_rgba(45,35,30,0.35)]"
                                >
                                  <path
                                    d="M14 3 V19 M7 13 L14 21 L21 13"
                                    fill="none"
                                    stroke="#FFD44A"
                                    strokeWidth="5.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                  <path
                                    d="M14 3 V19 M7 13 L14 21 L21 13"
                                    fill="none"
                                    stroke="#8A5A12"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold ${
                                canAfford
                                  ? 'bg-[#FFD44A] text-[#2D231E]'
                                  : 'bg-[#EADFD0] text-[#6B574A]'
                              } ${isGuided ? 'ring-3 ring-[#FFD44A]/80' : ''}`}
                            >
                              <CoinIcon className="w-4 h-4 shrink-0" />
                              {canAfford ? `Hatch! ${pet.cost}` : `${pet.cost}`}
                            </span>
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            )}

            {/* TAB 2: ROOMS (Living Themes with Interactive Landmarks) */}
            {activeTab === 'rooms' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ROOM_THEME_CATALOG.map((theme) => {
                  const isUnlocked =
                    theme.cost === 0 || unlockedRoomThemes.includes(theme.id);
                  const isActive = activeRoomTheme === theme.id;
                  const canAfford = coins >= theme.cost;
                  const isAffordableUnowned = !isUnlocked && canAfford;
                  const isWiggling = wiggleId === `room-${theme.id}`;
                  const isGuided =
                    guideVisible &&
                    guideTarget?.tab === 'rooms' &&
                    guideTarget.id === theme.id;
                  const tierBadge = getShopTierBadge(theme.priceTier);
                  const isGoldenShowcase = theme.id === 'golden_palace';

                  return (
                    <button
                      key={theme.id}
                      type="button"
                      data-testid={`shop-room-card-${theme.id}`}
                      data-affordable={isAffordableUnowned ? 'true' : 'false'}
                      data-shop-guided={isGuided ? 'true' : 'false'}
                      onClick={() => {
                        dismissGuide();
                        if (!isUnlocked && !canAfford) {
                          triggerWiggle(`room-${theme.id}`);
                          onNeedMoreCoins(theme.label, theme.cost - coins);
                          return;
                        }
                        onSelectOrUnlockRoomTheme?.(theme.id);
                      }}
                      className={`relative overflow-hidden flex flex-col items-center justify-between gap-2.5 p-4 min-h-[200px] rounded-[26px] border-[3px] text-center cursor-pointer active:scale-95 transition-all ${
                        isGoldenShowcase && !isActive
                          ? 'border-[#B87412] bg-gradient-to-b from-[#FFFDF0] via-[#FFF6D1] to-[#FFECB0] ring-4 ring-[#FFD44A] shadow-[0_0_20px_rgba(255,212,74,0.72)] hover:brightness-105'
                          : isActive
                            ? 'border-[#2D231E] bg-[#F0ECFF] shadow-[0_5px_0_#2D231E] ring-4 ring-[#8B72D6]/45'
                            : isUnlocked
                              ? 'border-[#2D231E] bg-[#FAF2E3] shadow-[0_4px_0_#2D231E] hover:bg-[#F5E7CE]'
                              : isAffordableUnowned
                                ? 'border-[#2D231E] bg-[#FFF8DC] shadow-[0_5px_0_#2D231E] ring-4 ring-[#FFD44A]/85 animate-gold-hint-outline hover:bg-[#FFF0BD]'
                                : 'border-[#2D231E] bg-[#F5EFE6] shadow-[0_4px_0_#2D231E]'
                      } ${isWiggling ? 'animate-snap-wiggle' : ''}`}
                    >
                      {isGuided && (
                        <span
                          aria-hidden="true"
                          data-testid="shop-guide-ring"
                          className={`pointer-events-none absolute inset-0 rounded-[23px] ring-4 ring-[#FFD44A]/85 transition-opacity duration-500 ${
                            guideFading ? 'opacity-0' : 'opacity-100'
                          }`}
                        />
                      )}

                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {isAffordableUnowned ? (
                          <span
                            data-testid="shop-can-get-badge"
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#58C472] border-2 border-[#2D231E] font-display text-[11px] font-black text-[#FFFDF7]"
                          >
                            <Star className="w-3 h-3 fill-[#FFE066] text-[#FFE066]" aria-hidden="true" />
                            <span>You can get this!</span>
                          </span>
                        ) : isGoldenShowcase ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD44A] border-2 border-[#2D231E] font-display text-[10px] font-black text-[#2D231E]">
                            <Crown className="w-3 h-3 text-[#B87412]" aria-hidden="true" />
                            <span>Golden Showcase</span>
                          </span>
                        ) : (
                          theme.cost > 0 && (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full border border-[#2D231E]/25 font-display text-[10px] font-extrabold ${tierBadge.bgClass} ${tierBadge.textClass}`}
                            >
                              {tierBadge.label}
                            </span>
                          )
                        )}
                      </div>

                      <div
                        className="w-18 h-18 rounded-2xl border-[2.5px] border-[#2D231E] flex items-center justify-center shadow-inner"
                        style={{ backgroundColor: `${theme.accent}35` }}
                      >
                        {renderRoomArt(theme.id)}
                      </div>

                      <div>
                        <div className="font-display text-lg font-extrabold text-[#2D231E] leading-tight">
                          {theme.label}
                        </div>
                        <div className="text-xs font-semibold text-[#5C493E] mt-0.5">
                          {theme.tagline}
                        </div>
                        <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#FFFDF7]/90 border border-[#2D231E]/25 text-[11px] font-bold text-[#2D231E]">
                          <Sparkles className="w-3 h-3 text-[#E89B1C] shrink-0" aria-hidden="true" />
                          <span>Tap: {theme.landmarkName}</span>
                        </div>
                      </div>

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#8B72D6] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          Active Room!
                        </span>
                      ) : isUnlocked ? (
                        <span className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold">
                          Use Room!
                        </span>
                      ) : (
                        <span className="relative inline-flex flex-col items-center">
                          {isGuided && (
                            <span
                              aria-hidden="true"
                              data-testid="shop-guide-arrow"
                              className={`pointer-events-none absolute -left-8 top-1/2 -translate-y-1/2 -rotate-90 z-20 transition-opacity duration-500 ${
                                guideFading ? 'opacity-0' : 'opacity-100'
                              }`}
                            >
                              <svg
                                viewBox="0 0 28 28"
                                className="w-7 h-7 animate-guide-arrow-bounce drop-shadow-[0_2px_4px_rgba(45,35,30,0.35)]"
                              >
                                <path
                                  d="M14 3 V19 M7 13 L14 21 L21 13"
                                  fill="none"
                                  stroke="#FFD44A"
                                  strokeWidth="5.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M14 3 V19 M7 13 L14 21 L21 13"
                                  fill="none"
                                  stroke="#8A5A12"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold ${
                              canAfford
                                ? 'bg-[#FFD44A] text-[#2D231E]'
                                : 'bg-[#EADFD0] text-[#6B574A]'
                            } ${isGuided ? 'ring-3 ring-[#FFD44A]/80' : ''}`}
                          >
                            <CoinIcon className="w-4 h-4 shrink-0" />
                            {canAfford ? `Buy ${theme.cost}` : `${theme.cost}`}
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: TOYS & OBJECTS (Interactive Room Toys with Distinct Playful Reactions) */}
            {activeTab === 'fun' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {FUN_SHOP_CATALOG.map((upgrade) => {
                  const isUnlocked = unlockedFunIds.includes(upgrade.id);
                  const isTrailActive =
                    upgrade.id === 'rainbow_trail'
                      ? activeTrail === 'rainbow_trail'
                      : isUnlocked;
                  const canAfford = coins >= upgrade.cost;
                  const isAffordableUnowned = !isUnlocked && canAfford;
                  const isWiggling = wiggleId === `fun-${upgrade.id}`;
                  const isGuided =
                    guideVisible &&
                    guideTarget?.tab === 'fun' &&
                    guideTarget.id === upgrade.id;
                  const tierBadge = getShopTierBadge(upgrade.priceTier);
                  const isGoldenShowcase = upgrade.id === 'golden_star_wand';

                  return (
                    <button
                      key={upgrade.id}
                      type="button"
                      data-testid={`shop-fun-card-${upgrade.id}`}
                      data-affordable={isAffordableUnowned ? 'true' : 'false'}
                      data-shop-guided={isGuided ? 'true' : 'false'}
                      onClick={() => {
                        dismissGuide();
                        if (!isUnlocked && !canAfford) {
                          triggerWiggle(`fun-${upgrade.id}`);
                          onNeedMoreCoins(upgrade.label, upgrade.cost - coins);
                          return;
                        }
                        onSelectOrUnlockFun?.(upgrade.id);
                      }}
                      className={`relative overflow-hidden flex flex-col items-center justify-between gap-2 p-3.5 min-h-[200px] rounded-[24px] border-[3px] text-center cursor-pointer active:scale-95 transition-all ${
                        isGoldenShowcase && !isTrailActive
                          ? 'border-[#B87412] bg-gradient-to-b from-[#FFFDF0] via-[#FFF6D1] to-[#FFECB0] ring-4 ring-[#FFD44A] shadow-[0_0_20px_rgba(255,212,74,0.72)] hover:brightness-105'
                          : isTrailActive
                            ? 'border-[#2D231E] bg-[#FFF7DC] shadow-[0_5px_0_#2D231E] ring-4 ring-[#F5B83D]/50'
                            : isUnlocked
                              ? 'border-[#2D231E] bg-[#FAF2E3] shadow-[0_4px_0_#2D231E]'
                              : isAffordableUnowned
                                ? 'border-[#2D231E] bg-[#FFF8DC] shadow-[0_5px_0_#2D231E] ring-4 ring-[#FFD44A]/85 animate-gold-hint-outline hover:bg-[#FFF0BD]'
                                : 'border-[#2D231E] bg-[#F5EFE6] shadow-[0_4px_0_#2D231E]'
                      } ${isWiggling ? 'animate-snap-wiggle' : ''}`}
                    >
                      {isGuided && (
                        <span
                          aria-hidden="true"
                          data-testid="shop-guide-ring"
                          className={`pointer-events-none absolute inset-0 rounded-[21px] ring-4 ring-[#FFD44A]/85 transition-opacity duration-500 ${
                            guideFading ? 'opacity-0' : 'opacity-100'
                          }`}
                        />
                      )}

                      {isAffordableUnowned ? (
                        <span
                          data-testid="shop-can-get-badge"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#58C472] border-2 border-[#2D231E] font-display text-[10px] sm:text-[11px] font-black text-[#FFFDF7]"
                        >
                          <Star className="w-3 h-3 fill-[#FFE066] text-[#FFE066]" aria-hidden="true" />
                          <span>You can get this!</span>
                        </span>
                      ) : isGoldenShowcase ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD44A] border-2 border-[#2D231E] font-display text-[10px] font-black text-[#2D231E]">
                          <Crown className="w-3 h-3 text-[#B87412]" aria-hidden="true" />
                          <span>Golden Toy</span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border border-[#2D231E]/20 font-display text-[10px] font-extrabold ${tierBadge.bgClass} ${tierBadge.textClass}`}
                        >
                          {tierBadge.label}
                        </span>
                      )}

                      <div
                        className="w-16 h-16 rounded-2xl border-[2.5px] border-[#2D231E] flex items-center justify-center shadow-inner"
                        style={{ backgroundColor: `${upgrade.accent}35` }}
                      >
                        {renderToyArt(upgrade.id)}
                      </div>

                      <div>
                        <div className="font-display text-sm sm:text-base font-extrabold text-[#2D231E] leading-tight">
                          {upgrade.label}
                        </div>
                        <div className="text-[11px] font-semibold text-[#5C493E] mt-0.5">
                          {upgrade.reactionHint}
                        </div>
                      </div>

                      {isTrailActive ? (
                        <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#58C472] text-[#FFFDF7] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          In Room!
                        </span>
                      ) : isUnlocked ? (
                        <span className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-[#FFFDF7] text-[#2D231E] border-2 border-[#2D231E] font-display text-xs font-extrabold">
                          Turn On!
                        </span>
                      ) : (
                        <span className="relative inline-flex flex-col items-center">
                          {isGuided && (
                            <span
                              aria-hidden="true"
                              data-testid="shop-guide-arrow"
                              className={`pointer-events-none absolute -left-8 top-1/2 -translate-y-1/2 -rotate-90 z-20 transition-opacity duration-500 ${
                                guideFading ? 'opacity-0' : 'opacity-100'
                              }`}
                            >
                              <svg
                                viewBox="0 0 28 28"
                                className="w-7 h-7 animate-guide-arrow-bounce drop-shadow-[0_2px_4px_rgba(45,35,30,0.35)]"
                              >
                                <path
                                  d="M14 3 V19 M7 13 L14 21 L21 13"
                                  fill="none"
                                  stroke="#FFD44A"
                                  strokeWidth="5.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M14 3 V19 M7 13 L14 21 L21 13"
                                  fill="none"
                                  stroke="#8A5A12"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold ${
                              canAfford
                                ? 'bg-[#FFD44A] text-[#2D231E]'
                                : 'bg-[#EADFD0] text-[#6B574A]'
                            } ${isGuided ? 'ring-3 ring-[#FFD44A]/80' : ''}`}
                          >
                            <CoinIcon className="w-4 h-4 shrink-0" />
                            {canAfford ? `Buy ${upgrade.cost}` : `${upgrade.cost}`}
                          </span>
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
              className="w-full min-h-[54px] py-2.5 rounded-2xl font-display text-base sm:text-lg font-extrabold bg-[#F4715E] text-[#FFFDF7] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[2px] cursor-pointer"
            >
              Back to Play
            </button>
          </div>
        );
      })()}
    </div>
  );
};
