import React from 'react';
import { Gift, MessageCircle, Sparkles, Star, Utensils, Wand2 } from 'lucide-react';
import {
  MYSTERY_PET_CATALOG,
  type DailyPlayBoardState,
  type PetId,
} from '../game/petEngine';
import {
  countDailyBoardStars,
  DAILY_BOARD_CHEST_REWARD,
  type ActiveMiniEvent,
} from '../game/phase2Helpers';
import { PetAvatarPreview } from './ShopModal';
import { CoinIcon } from './HudIcons';

interface MiniEventsLayerProps {
  dailyBoard: DailyPlayBoardState;
  activeMiniEvent: ActiveMiniEvent | null;
  bedtimeMode: boolean;
  hideOverlays?: boolean;
  onClaimDailyChest: (cx: number, cy: number) => void;
  onTapPeekaboo: (cx: number, cy: number) => void;
  onTapRainbowTreat: (cx: number, cy: number) => void;
  onTapPlaydateWave: (visitorPetId: PetId, cx: number, cy: number) => void;
}

export const MiniEventsLayer: React.FC<MiniEventsLayerProps> = ({
  dailyBoard,
  activeMiniEvent,
  bedtimeMode,
  hideOverlays = false,
  onClaimDailyChest,
  onTapPeekaboo,
  onTapRainbowTreat,
  onTapPlaydateWave,
}) => {
  const starCount = countDailyBoardStars(dailyBoard);
  const chestReady = starCount >= 3 && !dailyBoard.chestClaimed;

  return (
    <>
      {/* 1. DAILY 3-STAR PLAY BOARD (Compact below top-left Coin Jar, zero HUD overlap) */}
      {!bedtimeMode && !hideOverlays && (
        <div
          data-testid="daily-play-board"
          className="fixed top-[122px] lg:top-[76px] left-3 sm:left-4 z-30 flex flex-col items-start gap-1.5"
        >
          {chestReady ? (
            <button
              type="button"
              data-testid="daily-board-chest"
              aria-label={`Open 3-star bonus chest for ${DAILY_BOARD_CHEST_REWARD} coins`}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onClaimDailyChest(rect.left + rect.width / 2, rect.top + rect.height / 2);
              }}
              className="pointer-events-auto flex items-center gap-2 min-h-[52px] px-3.5 py-2 rounded-2xl bg-[#FFE066] hover:bg-[#FFD43B] border-[2.5px] border-[#2D231E] ring-4 ring-[#FFD44A]/80 shadow-[0_4px_0_#2D231E] active:translate-y-[2px] active:scale-95 transition-transform cursor-pointer"
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#FFFDF7] border-2 border-[#2D231E] animate-pulse">
                <Gift className="w-4 h-4 text-[#D95B43]" strokeWidth={2.6} />
              </span>
              <span className="flex flex-col items-start leading-tight">
                <span className="font-display text-xs sm:text-sm font-extrabold text-[#2D231E]">
                  Open Chest!
                </span>
                <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold text-[#6F430C]">
                  <CoinIcon className="w-3.5 h-3.5" />+{DAILY_BOARD_CHEST_REWARD}
                </span>
              </span>
            </button>
          ) : (
            <div
              aria-label={`Daily 3-star play board: ${starCount} of 3 stars`}
              className="pointer-events-none flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#FFFDF7]/92 border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E]"
            >
              {(
                [
                  { key: 'feed', done: dailyBoard.feed, label: 'Feed', Icon: Utensils },
                  { key: 'play', done: dailyBoard.play, label: 'Play', Icon: Wand2 },
                  { key: 'chat', done: dailyBoard.chat, label: 'Chat', Icon: MessageCircle },
                ] as const
              ).map(({ key, done, label, Icon }) => (
                <div
                  key={key}
                  data-testid={`daily-goal-${key}`}
                  data-done={done ? 'true' : 'false'}
                  title={label}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded-xl border transition-colors ${
                    done
                      ? 'bg-[#FFF3BF] border-[#D9821E] text-[#6F430C]'
                      : 'bg-[#FAF2E3] border-[#E4D5BC] text-[#8E7B6A]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" strokeWidth={2.4} />
                  <Star
                    className={`w-3.5 h-3.5 ${
                      done ? 'text-[#F5B83D] fill-[#FFD43B]' : 'text-[#CBBBA7]'
                    }`}
                    strokeWidth={2.3}
                  />
                </div>
              ))}
              {dailyBoard.chestClaimed && (
                <span className="font-display text-[10px] font-extrabold text-[#1E7A56] pl-0.5">
                  3/3!
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. PEEK-A-BOO HIDE & FIND (Cozy storybook bush in front of hiding pet) */}
      {!bedtimeMode && !hideOverlays && activeMiniEvent?.kind === 'peekaboo' && (
        <button
          type="button"
          data-testid="mini-event-peekaboo"
          aria-label="Peek-a-Boo! Tap the hiding bush to find your pet"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onTapPeekaboo(rect.left + rect.width / 2, rect.top + rect.height / 2);
          }}
          className="fixed left-[12%] sm:left-[16%] bottom-[34%] sm:bottom-[36%] z-35 flex flex-col items-center cursor-pointer group focus:outline-none animate-rainbow-treat"
        >
          <span className="mb-1 px-3 py-1 rounded-full bg-[#FFE066] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] font-display text-xs sm:text-sm font-extrabold text-[#2D231E]">
            Peek-a-Boo! Tap!
          </span>
          <svg
            viewBox="0 0 180 120"
            className="w-32 h-24 sm:w-36 sm:h-28 drop-shadow-[0_6px_0_rgba(45,35,30,0.22)] group-hover:scale-105 group-active:scale-95 transition-transform"
            aria-hidden="true"
          >
            {/* Cozy storybook hedge bush with two peeking sparkles */}
            <ellipse cx="90" cy="108" rx="72" ry="10" fill="#2D231E" opacity="0.18" />
            <path
              d="M20 96 C14 70, 34 46, 56 54 C64 28, 114 26, 124 52 C148 46, 168 68, 160 96 C154 108, 28 108, 20 96 Z"
              fill="#6AD198"
              stroke="#2D231E"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M36 92 C34 74, 52 58, 68 64 C76 46, 108 46, 116 64 C132 58, 148 74, 144 92"
              fill="#8CE5B1"
              opacity="0.7"
            />
            {/* Peeking glowing eyes */}
            <circle cx="76" cy="70" r="6" fill="#2D231E" />
            <circle cx="104" cy="70" r="6" fill="#2D231E" />
            <circle cx="74" cy="68" r="2.2" fill="#FFFDF7" />
            <circle cx="102" cy="68" r="2.2" fill="#FFFDF7" />
            {/* Little berries */}
            <circle cx="44" cy="78" r="5" fill="#FF8DA1" stroke="#2D231E" strokeWidth="2" />
            <circle cx="136" cy="78" r="5" fill="#FFD43B" stroke="#2D231E" strokeWidth="2" />
            <circle cx="90" cy="44" r="4.5" fill="#FF8DA1" stroke="#2D231E" strokeWidth="2" />
          </svg>
        </button>
      )}

      {/* 3. MYSTERY RAINBOW TREAT (Rare sparkling surprise snack) */}
      {!bedtimeMode && !hideOverlays && activeMiniEvent?.kind === 'rainbow_treat' && (
        <button
          type="button"
          data-testid="mini-event-rainbow-treat"
          aria-label="Tap the Mystery Rainbow Treat for a sparkling surprise"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onTapRainbowTreat(rect.left + rect.width / 2, rect.top + rect.height / 2);
          }}
          className="fixed right-3 sm:right-6 top-[27%] sm:top-[26%] z-25 flex flex-col items-center justify-center min-w-[72px] min-h-[72px] p-2 rounded-[26px] bg-gradient-to-br from-[#FFF3BF] via-[#FFD8EB] to-[#D6F5FF] border-[3px] border-[#2D231E] shadow-[0_5px_0_#2D231E] active:translate-y-[2px] active:scale-95 transition-transform cursor-pointer animate-rainbow-treat"
        >
          <Sparkles className="w-4 h-4 text-[#D9821E] absolute -top-2 -right-2 fill-[#FFE066]" />
          <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
            <path
              d="M16 36 L22 54 H42 L48 36 Z"
              fill="#F6C88A"
              stroke="#2D231E"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M12 36 C12 22, 22 14, 32 14 C42 14, 52 22, 52 36 Z"
              fill="#FF8DA1"
              stroke="#2D231E"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M18 32 Q32 20 46 32"
              fill="none"
              stroke="#FFE066"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M22 36 Q32 27 42 36"
              fill="none"
              stroke="#7AD7F0"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="32" cy="12" r="5" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.4" />
          </svg>
          <span className="font-display text-[11px] font-extrabold text-[#2D231E] leading-none">
            Rainbow!
          </span>
        </button>
      )}

      {/* 4. PLAYDATE WAVE-IN (Friendly visiting pet pops in to wave) */}
      {!bedtimeMode &&
        !hideOverlays &&
        activeMiniEvent?.kind === 'playdate_wave' &&
        activeMiniEvent.visitorPetId && (
          <button
            type="button"
            data-testid="mini-event-playdate"
            aria-label={`Wave back to ${
              activeMiniEvent.visitorPetName ??
              MYSTERY_PET_CATALOG.find((p) => p.id === activeMiniEvent.visitorPetId)?.name ??
              'Bestie'
            }`}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              onTapPlaydateWave(
                activeMiniEvent.visitorPetId!,
                rect.left + rect.width / 2,
                rect.top + rect.height / 2
              );
            }}
            className="fixed right-3 sm:right-6 top-[22%] sm:top-[20%] z-35 flex flex-col items-center justify-center min-w-[78px] min-h-[78px] p-2 rounded-[26px] bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_5px_0_#2D231E] active:translate-y-[2px] active:scale-95 transition-transform cursor-pointer animate-playdate-wave"
          >
            <span className="px-2 py-0.5 mb-0.5 rounded-full bg-[#FFE066] border border-[#2D231E] font-display text-[10px] font-extrabold text-[#2D231E]">
              Hi! Wave!
            </span>
            <PetAvatarPreview id={activeMiniEvent.visitorPetId} className="w-12 h-14 sm:w-14 sm:h-16" />
            <span className="font-display text-[11px] font-extrabold text-[#2D231E] leading-none">
              {activeMiniEvent.visitorPetName ??
                MYSTERY_PET_CATALOG.find((p) => p.id === activeMiniEvent.visitorPetId)?.name ??
                'Bestie'}
            </span>
          </button>
        )}
    </>
  );
};
