import React, { useEffect, useRef, useState } from 'react';
import { Check, Settings, X } from 'lucide-react';
import { CoinIcon } from './HudIcons';

interface ParentControlsModalProps {
  coins: number;
  onAddBonusCoins: () => void;
  onClose: () => void;
}

export const ParentControlsModal: React.FC<ParentControlsModalProps> = ({
  coins,
  onAddBonusCoins,
  onClose,
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const handleAddCoins = () => {
    onAddBonusCoins();
    setJustAdded(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      timerRef.current = null;
    }, 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Parent & Dev Controls"
      data-testid="parent-controls-modal"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-[32px] bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-5 sm:p-6 animate-pop-in flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-2xl bg-[#E8F6F4] border-2 border-[#2D231E] flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5 text-[#2D231E]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#2D231E] leading-tight">
                Parent &amp; Dev Controls
              </h2>
              <p className="text-xs font-medium text-[#5C493E]">
                Grown-up tools &amp; quick helpers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              data-testid="parent-controls-coin-balance"
              className="flex items-center gap-1.5 px-3 py-1 rounded-2xl bg-[#FFF4CC] border-2 border-[#2D231E] font-display text-base font-extrabold text-[#B87412] tabular-nums"
            >
              <CoinIcon className="w-4 h-4 shrink-0" />
              <span>{coins}</span>
            </div>
            <button
              type="button"
              data-testid="parent-controls-close-button"
              onClick={onClose}
              aria-label="Close Parent & Dev Controls"
              className="w-10 h-10 rounded-full bg-[#F6EFE4] border-2 border-[#2D231E] flex items-center justify-center hover:bg-[#EDE1CE] active:scale-95 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5 text-[#2D231E]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Very first button at the top: +100 Coins */}
        <button
          type="button"
          data-testid="dev-add-100-coins-button"
          onClick={handleAddCoins}
          className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#FFD44A] hover:bg-[#FFC929] text-[#2D231E] border-[3px] border-[#2D231E] shadow-[0_5px_0_#2D231E] active:translate-y-[2px] flex items-center justify-center gap-2.5 font-display text-lg font-extrabold cursor-pointer transition-colors"
        >
          <CoinIcon className="w-6 h-6 shrink-0" />
          <span>+100 Coins</span>
        </button>

        {justAdded && (
          <div
            role="status"
            data-testid="dev-coins-added-toast"
            className="flex items-center justify-center gap-1.5 text-sm font-bold text-[#1F7A72] animate-pop-in"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>+100 Coins added &amp; saved!</span>
          </div>
        )}

        {/* Reserved clean space below for future parent toggles */}
        <div
          aria-label="More Parent Controls"
          className="rounded-2xl bg-[#FAF2E3] border-2 border-dashed border-[#C7B398] p-4 text-center"
        >
          <p className="font-display text-sm font-bold text-[#5C493E]">
            More Parent Controls
          </p>
          <p className="text-xs font-medium text-[#7B6556] mt-1">
            Space reserved for upcoming grown-up settings &amp; toggles.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] py-2.5 rounded-2xl font-display text-base font-extrabold bg-[#F4715E] text-[#FFFDF7] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[2px] cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};
