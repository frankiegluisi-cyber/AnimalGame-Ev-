import React from 'react';
import {
  WARDROBE_CATALOG,
  type AccessorySlot,
  type WardrobeItem,
} from '../game/petEngine';
import { CoinIcon } from './HudIcons';

interface WardrobeModalProps {
  petName: string;
  coins: number;
  ownedAccessories: string[];
  equippedAccessories: Partial<Record<AccessorySlot, string>>;
  feedbackMessage: string | null;
  onSelectAccessory: (itemId: string) => void;
  onClose: () => void;
}

function AccessoryPreview({ item }: { item: WardrobeItem }) {
  switch (item.id) {
    case 'berry_bow':
      return (
        <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
          <path
            d="M32 24 C14 10, 10 38, 32 28 C54 38, 50 10, 32 24 Z"
            fill="#F4715E"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="25" r="5.5" fill="#FF9E8E" stroke="#2D231E" strokeWidth="2.5" />
        </svg>
      );
    case 'starry_crown':
      return (
        <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
          <path
            d="M12 36 L8 14 L23 24 L32 8 L41 24 L56 14 L52 36 Z"
            fill="#F5C04B"
            stroke="#2D231E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="24" r="3.5" fill="#F4715E" />
        </svg>
      );
    case 'wizard_hat':
      return (
        <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
          <ellipse cx="32" cy="36" rx="24" ry="6" fill="#7E6BC4" stroke="#2D231E" strokeWidth="2.6" />
          <path d="M16 35 L34 6 L48 35 Z" fill="#7E6BC4" stroke="#2D231E" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="32" cy="21" r="2.8" fill="#FFF099" />
        </svg>
      );
    case 'cozy_scarf':
      return (
        <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
          <path d="M10 18 Q32 28 54 18 L52 30 Q32 40 12 30 Z" fill="#2BA89E" stroke="#2D231E" strokeWidth="2.6" />
          <path d="M36 28 L42 43 L50 40 L45 25 Z" fill="#238D85" stroke="#2D231E" strokeWidth="2.6" />
        </svg>
      );
    case 'daisy_collar':
      return (
        <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
          <path d="M12 20 Q32 32 52 20" stroke="#F4715E" strokeWidth="8" strokeLinecap="round" fill="none" />
          <circle cx="32" cy="32" r="7" fill="#F5C04B" stroke="#2D231E" strokeWidth="2.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 48" className="w-14 h-11" aria-hidden="true">
          <circle cx="21" cy="24" r="11" fill="#362218" stroke="#E89B2D" strokeWidth="3.2" />
          <circle cx="43" cy="24" r="11" fill="#362218" stroke="#E89B2D" strokeWidth="3.2" />
          <path d="M32 23 h1" stroke="#E89B2D" strokeWidth="3.2" />
        </svg>
      );
  }
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  petName,
  coins,
  ownedAccessories,
  equippedAccessories,
  feedbackMessage,
  onSelectAccessory,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label={`${petName}'s Dress-Up Boutique`}
    >
      <div className="w-full max-w-xl rounded-3xl bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-5 sm:p-6 animate-pop-in max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2D231E]">
              {petName}&apos;s Dress-Up Boutique
            </h2>
            <p className="text-sm text-[#5C493E]">
              Spend earned coins on cozy hats, scarves, and shades.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5 font-display text-lg font-bold text-[#B87412] tabular-nums">
              <CoinIcon className="w-5 h-5" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl text-sm font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EDE1CE] cursor-pointer whitespace-nowrap"
            >
              Done
            </button>
          </div>
        </div>

        {feedbackMessage && (
          <div className="mb-3 px-3.5 py-2 rounded-xl bg-[#FFF4DC] border border-[#E6C57B] text-sm font-semibold text-[#5C3D12]">
            {feedbackMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {WARDROBE_CATALOG.map((item) => {
            const owned = ownedAccessories.includes(item.id);
            const equipped = equippedAccessories[item.slot] === item.id;
            const canAfford = coins >= item.cost;

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border-2 flex items-center gap-3.5 transition-colors ${
                  equipped
                    ? 'bg-[#EAF8F6] border-[#2BA89E]'
                    : 'bg-[#F9F4EA] border-[#D8CBB8]'
                }`}
              >
                <div className="w-16 h-14 rounded-xl bg-[#FFFDF7] border border-[#E2D5C2] flex items-center justify-center shrink-0">
                  <AccessoryPreview item={item} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-display font-bold text-[#2D231E] text-base leading-tight truncate">
                    {item.name}
                  </div>
                  <div className="text-xs text-[#6B574A] mt-0.5 line-clamp-2">
                    {item.description}
                  </div>
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => onSelectAccessory(item.id)}
                      disabled={!owned && !canAfford}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border-2 border-[#2D231E] transition-colors whitespace-nowrap cursor-pointer ${
                        equipped
                          ? 'bg-[#2BA89E] text-white'
                          : owned
                            ? 'bg-[#FFFDF7] text-[#2D231E] hover:bg-[#F3E9D8]'
                            : canAfford
                              ? 'bg-[#F5C04B] text-[#2D231E] hover:bg-[#EBB33B]'
                              : 'bg-[#E6DED2] text-[#8B7A6C] border-[#B4A696] cursor-not-allowed'
                      }`}
                    >
                      {equipped
                        ? 'Wearing · Remove'
                        : owned
                          ? 'Wear'
                          : `Buy · ${item.cost} Coins`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
