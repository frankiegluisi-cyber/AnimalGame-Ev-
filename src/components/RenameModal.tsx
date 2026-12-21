import React, { useState } from 'react';
import { sanitizePetName, type CareMeters } from '../game/petEngine';
import { CoinIcon } from './HudIcons';

interface RenameModalProps {
  currentName: string;
  onSave: (newName: string) => void;
  onClose: () => void;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  currentName,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState(currentName);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.replace(/[^a-zA-Z0-9 '\-]/g, '').trim();
    if (!cleaned) {
      setError('Please enter a fun name for your pet!');
      return;
    }
    onSave(sanitizePetName(cleaned));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Rename your virtual pet"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-3xl bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-6 animate-pop-in flex flex-col gap-4"
      >
        <div>
          <h2 className="font-display text-2xl font-bold text-[#2D231E]">
            Rename Your Pet
          </h2>
          <p className="text-sm text-[#5C493E] mt-1">
            Give your companion a cozy name anytime!
          </p>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-[#4A3B32]">Pet Name</span>
          <input
            type="text"
            value={draft}
            maxLength={16}
            autoFocus
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
            placeholder="Pip"
            className="px-4 py-3 rounded-xl bg-[#FAF4E8] border-2 border-[#2D231E] font-display text-lg font-semibold text-[#2D231E] focus:outline-none focus:ring-3 focus:ring-[#F5A623]"
          />
        </label>

        {error && (
          <p className="text-xs font-semibold text-[#C93C38]" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EDE1CE] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl font-display font-semibold bg-[#F4715E] text-[#FFFDF7] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] active:translate-y-[2px] cursor-pointer"
          >
            Save Name
          </button>
        </div>
      </form>
    </div>
  );
};

interface PauseModalProps {
  petName: string;
  coins: number;
  meters: CareMeters;
  totalInteractions: number;
  onResume: () => void;
  onReset: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  petName,
  coins,
  meters,
  totalInteractions,
  onResume,
  onReset,
  onTitle,
}) => {
  const averageCare = Math.round(
    (meters.hunger + meters.happiness + meters.energy + meters.hygiene) / 4
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-6 animate-pop-in flex flex-col gap-5">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold text-[#2D231E]">
            Taking a Breather
          </h2>
          <p className="text-sm text-[#5C493E] mt-1">
            {petName} is waiting right on the rug for you!
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-2xl bg-[#F9F2E4] border-2 border-[#DFD2BC]">
            <div className="text-xs font-semibold text-[#6B574A]">Care Score</div>
            <div className="font-display text-2xl font-bold text-[#2D231E] tabular-nums mt-0.5">
              {averageCare}%
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-[#F9F2E4] border-2 border-[#DFD2BC]">
            <div className="text-xs font-semibold text-[#6B574A]">Coins</div>
            <div className="font-display text-2xl font-bold text-[#B87412] tabular-nums mt-0.5 flex items-center justify-center gap-1">
              <CoinIcon className="w-5 h-5" />
              {coins}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-[#F9F2E4] border-2 border-[#DFD2BC]">
            <div className="text-xs font-semibold text-[#6B574A]">Play Moments</div>
            <div className="font-display text-2xl font-bold text-[#2BA89E] tabular-nums mt-0.5">
              {totalInteractions}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl font-display text-lg font-semibold bg-[#F4715E] text-[#FFFDF7] border-2 border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[2px] cursor-pointer"
          >
            Resume Playing
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onTitle}
              className="py-2.5 rounded-xl font-display font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EDE1CE] cursor-pointer"
            >
              Title Screen
            </button>
            <button
              type="button"
              onClick={onReset}
              className="py-2.5 rounded-xl font-display font-semibold bg-[#FFF0ED] text-[#A8382B] border-2 border-[#2D231E] hover:bg-[#FDE2DC] cursor-pointer"
            >
              Start Fresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
