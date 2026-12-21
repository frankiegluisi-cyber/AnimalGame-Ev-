import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createMemoryDeck, type MemoryCard } from '../game/petEngine';
import { soundFx } from '../game/soundFx';
import { CoinIcon } from './HudIcons';

export type PlayableMiniGame = 'bubble_pop' | 'memory_match' | 'rhythm_dance';

interface MiniGameModalProps {
  game: PlayableMiniGame;
  petName: string;
  onComplete: (coinsEarned: number, summary: string) => void;
  onClose: () => void;
}

function CardArtwork({ symbolId }: { symbolId: string }) {
  switch (symbolId) {
    case 'cupcake':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path d="M12 24c0-7 5-12 12-12s12 5 12 12H12z" fill="#F48A77" stroke="#2D231E" strokeWidth="2.5" />
          <path d="M14 24h20l-2.5 14a3 3 0 0 1-3 2.5h-9a3 3 0 0 1-3-2.5L14 24z" fill="#F6C86E" stroke="#2D231E" strokeWidth="2.5" />
          <circle cx="24" cy="10" r="3.5" fill="#E34B4B" stroke="#2D231E" strokeWidth="2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path
            d="M24 7l5.2 10.6 11.7 1.7-8.5 8.2 2 11.6L24 33.6 13.6 39.1l2-11.6-8.5-8.2 11.7-1.7L24 7z"
            fill="#F5C04B"
            stroke="#2D231E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <ellipse cx="15" cy="19" rx="9" ry="7" fill="#9E8CE2" stroke="#2D231E" strokeWidth="2.4" />
          <ellipse cx="33" cy="19" rx="9" ry="7" fill="#9E8CE2" stroke="#2D231E" strokeWidth="2.4" />
          <ellipse cx="17" cy="30" rx="6.5" ry="5.5" fill="#C9BEF7" stroke="#2D231E" strokeWidth="2.4" />
          <ellipse cx="31" cy="30" rx="6.5" ry="5.5" fill="#C9BEF7" stroke="#2D231E" strokeWidth="2.4" />
          <rect x="22" y="13" width="4" height="22" rx="2" fill="#2D231E" />
        </svg>
      );
    case 'rainbow':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path d="M8 34a16 16 0 0 1 32 0" fill="none" stroke="#F4715E" strokeWidth="5" strokeLinecap="round" />
          <path d="M13 34a11 11 0 0 1 22 0" fill="none" stroke="#F5C04B" strokeWidth="5" strokeLinecap="round" />
          <path d="M18 34a6 6 0 0 1 12 0" fill="none" stroke="#2BA89E" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'acorn':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path d="M14 23h20c0 9-4.5 15-10 17-5.5-2-10-8-10-17z" fill="#D99457" stroke="#2D231E" strokeWidth="2.5" />
          <path d="M11 23c0-6 5.8-10 13-10s13 4 13 10H11z" fill="#8C5935" stroke="#2D231E" strokeWidth="2.5" />
          <path d="M24 13V8" stroke="#2D231E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path
            d="M10 34L7 16l10 7 7-11 7 11 10-7-3 18H10z"
            fill="#F5C04B"
            stroke="#2D231E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

/* ================= 1. BUBBLE POP MINI-GAME ================= */
interface Bubble {
  id: number;
  x: number; // % 12..88
  y: number; // % 105..-10
  size: number;
  speed: number;
  hue: string;
}

function BubblePopGame({
  onFinish,
}: {
  onFinish: (coins: number, summary: string) => void;
}) {
  const [timeLeft, setTimeLeft] = useState(18);
  const [popped, setPopped] = useState(0);
  const [finished, setFinished] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const nextIdRef = useRef(1);
  const poppedRef = useRef(0);

  useEffect(() => {
    if (finished) return;
    const palette = ['#8EE5F5', '#FFB3A7', '#FDE28A', '#C3B4F5', '#9BE5C4'];
    const spawn = () => {
      setBubbles((prev) => {
        if (prev.length >= 10) return prev;
        const id = nextIdRef.current++;
        return [
          ...prev,
          {
            id,
            x: 12 + Math.random() * 74,
            y: 102,
            size: 56 + Math.round(Math.random() * 24),
            speed: 18 + Math.random() * 14,
            hue: palette[id % palette.length],
          },
        ];
      });
    };

    // Initial burst so bubbles are immediately clickable
    spawn();
    spawn();
    spawn();

    const spawnInt = window.setInterval(spawn, 650);
    const moveInt = window.setInterval(() => {
      setBubbles((prev) =>
        prev
          .map((b) => ({ ...b, y: b.y - b.speed * 0.06 }))
          .filter((b) => b.y > -16)
      );
    }, 60);

    const timerInt = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          soundFx.playCelebrate();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(spawnInt);
      clearInterval(moveInt);
      clearInterval(timerInt);
    };
  }, [finished]);

  const popBubble = (id: number) => {
    if (finished) return;
    soundFx.playPop(1 + Math.min(0.6, poppedRef.current * 0.04));
    poppedRef.current += 1;
    setPopped(poppedRef.current);
    setBubbles((prev) => prev.filter((b) => b.id !== id));
  };

  const rewardCoins = Math.min(15, Math.max(4, Math.round(popped * 1.1)));

  if (finished) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-6">
        <h3 className="font-display text-3xl font-bold text-[#2D231E]">
          Bubble Pop Champion!
        </h3>
        <p className="text-[#5C493E] font-medium">
          You popped <strong className="tabular-nums">{popped}</strong>{' '}
          shimmering bubbles!
        </p>
        <div className="flex items-center gap-2 font-display text-2xl font-bold text-[#C57D14] tabular-nums">
          <CoinIcon className="w-7 h-7" />+{rewardCoins} Coins
        </div>
        <div className="flex items-center gap-3 mt-2">
          <button
            type="button"
            onClick={() => {
              poppedRef.current = 0;
              setPopped(0);
              setTimeLeft(18);
              setBubbles([]);
              setFinished(false);
            }}
            className="px-5 py-2.5 rounded-xl font-display font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EFE3D0] cursor-pointer whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={() =>
              onFinish(rewardCoins, `Popped ${popped} bubbles in Bubble Pop`)
            }
            className="px-6 py-2.5 rounded-xl font-display font-semibold bg-[#2BA89E] text-[#FFFDF7] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] active:translate-y-[2px] cursor-pointer whitespace-nowrap"
          >
            Collect Coins
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm font-semibold text-[#4A3B32]">
        <span className="tabular-nums">Popped: {popped}</span>
        <span className="tabular-nums">Time Left: {timeLeft}s</span>
      </div>

      <div
        data-testid="bubble-pop-arena"
        className="relative w-full h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border-[3px] border-[#2D231E]"
        style={{
          background:
            'linear-gradient(180deg, #D9F2FB 0%, #EFF9FC 65%, #FFF7E8 100%)',
        }}
      >
        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-label={`Pop bubble ${b.id}`}
            onClick={() => popBubble(b.id)}
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              backgroundColor: b.hue,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute rounded-full border-[2.5px] border-[#2D231E] shadow-[inset_-6px_-6px_12px_rgba(255,255,255,0.6),0_4px_10px_rgba(45,35,30,0.14)] cursor-pointer hover:scale-110 active:scale-90 transition-transform duration-100"
          >
            <span className="block w-3 h-3 rounded-full bg-white/80 ml-2.5 -mt-4" />
          </button>
        ))}
      </div>
      <p className="text-xs text-[#6B574A] text-center">
        Tap or click the rising bubbles before they float away!
      </p>
    </div>
  );
}

/* ================= 2. MEMORY MATCH MINI-GAME ================= */
function MemoryMatchGame({
  onFinish,
}: {
  onFinish: (coins: number, summary: string) => void;
}) {
  const [cards, setCards] = useState<MemoryCard[]>(() => createMemoryDeck());
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const matchedCount = cards.filter((c) => c.matched).length / 2;
  const isComplete = matchedCount === 6;

  const handleFlip = (id: number) => {
    if (locked || isComplete) return;
    const target = cards.find((c) => c.id === id);
    if (!target || target.flipped || target.matched) return;

    soundFx.playSoftClick();
    const updated = cards.map((c) =>
      c.id === id ? { ...c, flipped: true } : c
    );
    const nextSelected = [...selectedIds, id];
    setCards(updated);
    setSelectedIds(nextSelected);

    if (nextSelected.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [firstId, secondId] = nextSelected;
      const first = updated.find((c) => c.id === firstId)!;
      const second = updated.find((c) => c.id === secondId)!;

      if (first.symbolId === second.symbolId) {
        window.setTimeout(() => {
          soundFx.playCoin();
          setCards((prev) => {
            const next = prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, matched: true }
                : c
            );
            if (next.every((c) => c.matched)) {
              soundFx.playCelebrate();
            }
            return next;
          });
          setSelectedIds([]);
          setLocked(false);
        }, 320);
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, flipped: false }
                : c
            )
          );
          setSelectedIds([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  const rewardCoins = Math.max(8, 15 - Math.max(0, moves - 8));

  if (isComplete) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-6">
        <h3 className="font-display text-3xl font-bold text-[#2D231E]">
          All Pairs Matched!
        </h3>
        <p className="text-[#5C493E] font-medium">
          Finished in <strong className="tabular-nums">{moves}</strong> moves!
        </p>
        <div className="flex items-center gap-2 font-display text-2xl font-bold text-[#C57D14] tabular-nums">
          <CoinIcon className="w-7 h-7" />+{rewardCoins} Coins
        </div>
        <div className="flex items-center gap-3 mt-2">
          <button
            type="button"
            onClick={() => {
              setCards(createMemoryDeck());
              setSelectedIds([]);
              setMoves(0);
              setLocked(false);
            }}
            className="px-5 py-2.5 rounded-xl font-display font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EFE3D0] cursor-pointer whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={() =>
              onFinish(rewardCoins, `Matched all 6 pairs in ${moves} moves`)
            }
            className="px-6 py-2.5 rounded-xl font-display font-semibold bg-[#7E6BC4] text-[#FFFDF7] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] active:translate-y-[2px] cursor-pointer whitespace-nowrap"
          >
            Collect Coins
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm font-semibold text-[#4A3B32]">
        <span className="tabular-nums">Pairs: {matchedCount}/6</span>
        <span className="tabular-nums">Moves: {moves}</span>
      </div>

      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {cards.map((card) => {
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(card.id)}
              aria-label={
                revealed
                  ? `${card.label} card ${card.matched ? 'matched' : 'revealed'}`
                  : `Flip mystery card ${card.id + 1}`
              }
              className={`h-[72px] sm:h-[82px] rounded-xl border-[2.5px] border-[#2D231E] flex flex-col items-center justify-center transition-transform duration-150 cursor-pointer ${
                card.matched
                  ? 'bg-[#E5F7F4] scale-[0.98]'
                  : revealed
                    ? 'bg-[#FFFDF7]'
                    : 'bg-[#F5C04B] hover:-translate-y-0.5 shadow-[0_3px_0_#2D231E]'
              }`}
            >
              {revealed ? (
                <CardArtwork symbolId={card.symbolId} />
              ) : (
                <span className="font-display text-2xl font-bold text-[#2D231E]">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ================= 3. RHYTHM DANCE MINI-GAME ================= */
interface BeatNote {
  id: number;
  lane: number; // 0..3
  y: number; // 0..100
  hit: boolean;
}

const LANE_CONFIG = [
  { key: 'a', label: 'A', name: 'Coral', color: '#F4715E' },
  { key: 's', label: 'S', name: 'Honey', color: '#F5B83D' },
  { key: 'd', label: 'D', name: 'Mint', color: '#2BA89E' },
  { key: 'f', label: 'F', name: 'Plum', color: '#7E6BC4' },
];

function RhythmDanceGame({
  petName,
  onFinish,
}: {
  petName: string;
  onFinish: (coins: number, summary: string) => void;
}) {
  const [timeLeft, setTimeLeft] = useState(18);
  const [hits, setHits] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState('Tap pads or press A, S, D, F!');
  const [finished, setFinished] = useState(false);
  const [notes, setNotes] = useState<BeatNote[]>([]);
  const nextIdRef = useRef(1);
  const notesRef = useRef<BeatNote[]>([]);
  notesRef.current = notes;

  useEffect(() => {
    if (finished) return;

    const spawnInt = window.setInterval(() => {
      const id = nextIdRef.current++;
      const lane = Math.floor(Math.random() * 4);
      setNotes((prev) => [...prev, { id, lane, y: -8, hit: false }]);
    }, 640);

    const moveInt = window.setInterval(() => {
      setNotes((prev) =>
        prev
          .map((n) => ({ ...n, y: n.y + 3.2 }))
          .filter((n) => !n.hit && n.y < 106)
      );
    }, 50);

    const timerInt = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          soundFx.playCelebrate();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(spawnInt);
      clearInterval(moveInt);
      clearInterval(timerInt);
    };
  }, [finished]);

  const hitLane = useCallback(
    (lane: number) => {
      if (finished) return;
      const target = notesRef.current.find(
        (n) => !n.hit && n.lane === lane && n.y >= 62 && n.y <= 98
      );
      if (target) {
        soundFx.playRhythmNote(lane);
        setNotes((prev) => prev.filter((n) => n.id !== target.id));
        setHits((h) => h + 1);
        setCombo((c) => {
          const next = c + 1;
          setFeedback(
            next >= 4 ? `Super Groove x${next}!` : 'Awesome Beat!'
          );
          return next;
        });
      } else {
        soundFx.playSoftClick();
        setCombo(0);
        setFeedback('Catch notes in the golden bar!');
      }
    },
    [finished]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const idx = LANE_CONFIG.findIndex((l) => l.key === k);
      if (idx >= 0) {
        e.preventDefault();
        hitLane(idx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hitLane]);

  const rewardCoins = Math.min(15, Math.max(5, Math.round(hits * 1.2)));

  if (finished) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-6">
        <h3 className="font-display text-3xl font-bold text-[#2D231E]">
          Groovy Dance Party!
        </h3>
        <p className="text-[#5C493E] font-medium">
          You and {petName} landed{' '}
          <strong className="tabular-nums">{hits}</strong> musical beats!
        </p>
        <div className="flex items-center gap-2 font-display text-2xl font-bold text-[#C57D14] tabular-nums">
          <CoinIcon className="w-7 h-7" />+{rewardCoins} Coins
        </div>
        <div className="flex items-center gap-3 mt-2">
          <button
            type="button"
            onClick={() => {
              setHits(0);
              setCombo(0);
              setTimeLeft(18);
              setNotes([]);
              setFinished(false);
            }}
            className="px-5 py-2.5 rounded-xl font-display font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EFE3D0] cursor-pointer whitespace-nowrap"
          >
            Dance Again
          </button>
          <button
            type="button"
            onClick={() =>
              onFinish(rewardCoins, `Landed ${hits} beats in Rhythm Dance`)
            }
            className="px-6 py-2.5 rounded-xl font-display font-semibold bg-[#F4715E] text-[#FFFDF7] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] active:translate-y-[2px] cursor-pointer whitespace-nowrap"
          >
            Collect Coins
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm font-semibold text-[#4A3B32]">
        <span className="tabular-nums">
          Beats: {hits} · Combo: {combo}
        </span>
        <span className="tabular-nums">Time Left: {timeLeft}s</span>
      </div>

      <div className="relative w-full h-[270px] rounded-2xl overflow-hidden border-[3px] border-[#2D231E] bg-[#FFF8EB] grid grid-cols-4">
        {/* Hit Target Bar */}
        <div className="pointer-events-none absolute left-0 right-0 top-[76%] h-11 bg-[#F5C04B]/35 border-y-2 border-[#E89B2D]" />

        {LANE_CONFIG.map((lane, idx) => (
          <div
            key={lane.key}
            className="relative border-r last:border-r-0 border-[#E5D7C1]"
          >
            {notes
              .filter((n) => n.lane === idx)
              .map((note) => (
                <div
                  key={note.id}
                  style={{
                    top: `${note.y}%`,
                    backgroundColor: lane.color,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="pointer-events-none absolute left-1/2 w-11 h-11 rounded-full border-[2.5px] border-[#2D231E] shadow-sm flex items-center justify-center font-display text-white font-bold"
                >
                  ♪
                </div>
              ))}
          </div>
        ))}
      </div>

      {/* 4 Tap Pads */}
      <div className="grid grid-cols-4 gap-2">
        {LANE_CONFIG.map((lane, idx) => (
          <button
            key={lane.key}
            type="button"
            onClick={() => hitLane(idx)}
            style={{ backgroundColor: lane.color }}
            className="py-3 rounded-xl font-display font-bold text-[#FFFDF7] border-[2.5px] border-[#2D231E] shadow-[0_3px_0_#2D231E] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            {lane.label}
          </button>
        ))}
      </div>
      <p className="text-xs font-semibold text-[#5C493E] text-center">
        {feedback}
      </p>
    </div>
  );
}

export const MiniGameModal: React.FC<MiniGameModalProps> = ({
  game,
  petName,
  onComplete,
  onClose,
}) => {
  const title =
    game === 'bubble_pop'
      ? 'Bubble Pop'
      : game === 'memory_match'
        ? 'Memory Match'
        : 'Rhythm Dance';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-5 sm:p-6 animate-pop-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-[#2D231E]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl text-sm font-semibold bg-[#F6EFE4] text-[#2D231E] border-2 border-[#2D231E] hover:bg-[#EDE1CE] cursor-pointer whitespace-nowrap"
          >
            Close
          </button>
        </div>

        {game === 'bubble_pop' && <BubblePopGame onFinish={onComplete} />}
        {game === 'memory_match' && <MemoryMatchGame onFinish={onComplete} />}
        {game === 'rhythm_dance' && (
          <RhythmDanceGame petName={petName} onFinish={onComplete} />
        )}
      </div>
    </div>
  );
};
