import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { MysteryPetDef } from '../game/petEngine';
import { soundFx } from '../game/soundFx';
import { MysteryEggSvg, PetAvatarPreview } from './ShopModal';

type HatchPhase = 'wobble' | 'cracking' | 'hatched';

interface NurseryHatchViewProps {
  pet: MysteryPetDef;
  onComplete: (pet: MysteryPetDef) => void;
}

export const NurseryHatchView: React.FC<NurseryHatchViewProps> = ({
  pet,
  onComplete,
}) => {
  const [phase, setPhase] = useState<HatchPhase>('wobble');
  const [tapCount, setTapCount] = useState(0);
  const [tapPulse, setTapPulse] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    const crackTimer = window.setTimeout(() => {
      soundFx.playSparkleChime();
      setPhase('cracking');
    }, 1350);

    const hatchTimer = window.setTimeout(() => {
      soundFx.playCelebrate();
      setPhase('hatched');
    }, 2650);

    timersRef.current.push(crackTimer, hatchTimer);

    return () => {
      clearAllTimers();
    };
  }, [pet.id]);

  const handleEggTap = () => {
    if (phase === 'hatched') return;
    soundFx.unlock();
    soundFx.playBoing();
    setTapPulse(true);
    const pulseTimer = window.setTimeout(() => setTapPulse(false), 260);
    timersRef.current.push(pulseTimer);

    setTapCount((prev) => {
      const next = prev + 1;
      if (next >= 2 && phase === 'wobble') {
        clearAllTimers();
        soundFx.playSparkleChime();
        setPhase('cracking');
        const hatchTimer = window.setTimeout(() => {
          soundFx.playCelebrate();
          setPhase('hatched');
        }, 900);
        timersRef.current.push(hatchTimer);
      } else if (next >= 4 && phase === 'cracking') {
        clearAllTimers();
        soundFx.playCelebrate();
        setPhase('hatched');
      }
      return next;
    });
  };

  return (
    <div
      data-testid="nursery-hatch-view"
      role="dialog"
      aria-modal="true"
      aria-label={`Hatching ${pet.name}`}
      className="fixed inset-0 z-40 flex flex-col items-center justify-center p-4 pointer-events-auto"
    >
      <div className="w-full max-w-md flex flex-col items-center text-center gap-4 rounded-[34px] bg-[#FFFDF7]/92 backdrop-blur-[3px] border-[3.5px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-6 sm:p-8 animate-pop-in">
        {phase !== 'hatched' ? (
          <>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF4CC] border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold text-[#B87412]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                {phase === 'wobble'
                  ? 'Tap the egg to help it hatch!'
                  : 'Ooh! It is cracking open!'}
              </span>
            </div>

            <button
              type="button"
              data-testid="nursery-egg-button"
              aria-label="Tap Mystery Egg to help it hatch"
              onClick={handleEggTap}
              className={`relative flex items-center justify-center p-4 rounded-full cursor-pointer touch-manipulation select-none transition-transform duration-150 ${
                tapPulse ? 'scale-110' : 'scale-100'
              } ${
                phase === 'cracking'
                  ? 'animate-egg-shake ring-8 ring-[#FFE066]/70 bg-[#FFF9DC]'
                  : 'animate-egg-shake'
              }`}
            >
              <MysteryEggSvg
                primary={pet.eggPrimary}
                spot={pet.eggSpot}
                className="w-36 h-40 sm:w-44 sm:h-48 drop-shadow-[0_8px_0_rgba(45,35,30,0.2)]"
              />
              {phase === 'cracking' && (
                <svg
                  viewBox="0 0 80 88"
                  className="pointer-events-none absolute inset-0 w-full h-full p-4"
                  aria-hidden="true"
                >
                  <path
                    d="M22 44 L33 38 L41 48 L51 39 L59 46"
                    fill="none"
                    stroke="#FFD44A"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22 44 L33 38 L41 48 L51 39 L59 46"
                    fill="none"
                    stroke="#2D231E"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              {tapCount > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 right-2 text-2xl text-[#FFD44A] animate-sparkle-pop"
                >
                  ✦
                </span>
              )}
            </button>

            <p className="font-display text-lg sm:text-xl font-extrabold text-[#2D231E]">
              {pet.eggLabel}
            </p>
          </>
        ) : (
          <>
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 flex items-center justify-center animate-sparkle-pop"
              >
                <span className="absolute top-0 left-3 text-2xl text-[#F4715E]">★</span>
                <span className="absolute top-1 right-2 text-3xl text-[#FFD44A]">✦</span>
                <span className="absolute bottom-2 left-0 text-2xl text-[#58C472]">✦</span>
                <span className="absolute bottom-1 right-3 text-2xl text-[#38B6D8]">★</span>
              </div>
              <div className="animate-pop-in">
                <PetAvatarPreview
                  id={pet.id}
                  className="w-36 h-40 sm:w-44 sm:h-48 drop-shadow-[0_6px_0_rgba(45,35,30,0.18)]"
                />
              </div>
            </div>

            <div>
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#E6FAF7] border-2 border-[#2D231E] font-display text-xs font-extrabold text-[#1F7A72] mb-1">
                {pet.species}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#2D231E]">
                Welcome, {pet.name}!
              </h2>
              <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#5C493E]">
                {pet.greeting}
              </p>
            </div>

            <button
              type="button"
              data-testid="nursery-play-button"
              onClick={() => onComplete(pet)}
              className="w-full min-h-[60px] px-6 py-3 rounded-[24px] bg-[#58C472] hover:bg-[#48B663] text-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_5px_0_#2D231E] active:translate-y-[2px] active:scale-95 font-display text-xl sm:text-2xl font-extrabold cursor-pointer transition-all"
            >
              Play with {pet.name}!
            </button>
          </>
        )}
      </div>
    </div>
  );
};
