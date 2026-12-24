import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Lock,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALLOWED_BRAIN_MODELS,
  ALLOWED_DAILY_AI_CAPS,
  MYSTERY_PET_CATALOG,
  type AiBrainTier,
  type AiVoiceMode,
  type CareNudgeFrequency,
  type DailyAiCallCap,
  type PetId,
  type RoomScene,
} from '../game/petEngine';
import { CoinIcon } from './HudIcons';

export type ApiHealthStatus = 'idle' | 'connected' | 'fallback' | 'offline';

interface ParentControlsModalProps {
  coins: number;
  aiBrainTier: AiBrainTier;
  aiVoiceMode: AiVoiceMode;
  dailyAiCallCap: DailyAiCallCap;
  dailyAiCallCount: number;
  fullscreenLockEnabled: boolean;
  maxVolumeCap: number;
  careNudgeFrequency: CareNudgeFrequency;
  activeRoom: RoomScene;
  activePetId: PetId;
  lastApiStatus: ApiHealthStatus;
  lastApiLatencyMs: number | null;
  isOnline: boolean;
  onAddBonusCoins: () => void;
  onChangeAiBrainTier: (tier: AiBrainTier) => void;
  onChangeAiVoiceMode: (mode: AiVoiceMode) => void;
  onChangeDailyAiCallCap: (cap: DailyAiCallCap) => void;
  onResetDailyAiCounter: () => void;
  onChangeFullscreenLock: (enabled: boolean) => void;
  onChangeMaxVolumeCap: (cap: number) => void;
  onChangeCareNudgeFrequency: (freq: CareNudgeFrequency) => void;
  onDevJumpRoom: (room: RoomScene) => void;
  onDevSwitchPet: (petId: PetId) => void;
  onClose: () => void;
}

const BRAIN_TIER_OPTIONS: ReadonlyArray<{
  value: AiBrainTier;
  label: string;
  costBadge: string;
  hint: string;
}> = [
  {
    value: 'off',
    label: 'Local ($0, instant offline)',
    costBadge: '$0',
    hint: 'Zero API calls — instant local replies & Parrot Echo',
  },
  {
    value: 'lite',
    label: 'Fast & Budget — gemini-3.5-flash-lite',
    costBadge: 'Recommended',
    hint: 'Lowest cost (~pennies/mo) & snappy toddler replies',
  },
  {
    value: 'flash',
    label: 'Smartest — gemini-3.8-flash',
    costBadge: 'Richer',
    hint: 'Extra-creative stories & curious Q&A (higher token cost)',
  },
];

const VOICE_MODE_OPTIONS: ReadonlyArray<{
  value: AiVoiceMode;
  label: string;
}> = [
  {
    value: 'browser',
    label: 'Free Browser Voice ($0)',
  },
  {
    value: 'gemini_tts',
    label: 'Cartoon AI Voice — gemini-3.8-flash-lite-tts',
  },
];

const NUDGE_FREQUENCY_OPTIONS: ReadonlyArray<{
  value: CareNudgeFrequency;
  label: string;
}> = [
  { value: 'normal', label: 'Normal' },
  { value: 'rarely', label: 'Rarely' },
  { value: 'off', label: 'Off' },
];

const QUICK_TEST_ROOMS: ReadonlyArray<{ id: RoomScene; label: string }> = [
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bath', label: 'Bath' },
  { id: 'living', label: 'Living' },
  { id: 'night', label: 'Night' },
];

export const ParentControlsModal: React.FC<ParentControlsModalProps> = ({
  coins,
  aiBrainTier,
  aiVoiceMode,
  dailyAiCallCap,
  dailyAiCallCount,
  fullscreenLockEnabled,
  maxVolumeCap,
  careNudgeFrequency,
  activeRoom,
  activePetId,
  lastApiStatus,
  lastApiLatencyMs,
  isOnline,
  onAddBonusCoins,
  onChangeAiBrainTier,
  onChangeAiVoiceMode,
  onChangeDailyAiCallCap,
  onResetDailyAiCounter,
  onChangeFullscreenLock,
  onChangeMaxVolumeCap,
  onChangeCareNudgeFrequency,
  onDevJumpRoom,
  onDevSwitchPet,
  onClose,
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const [backendStatus, setBackendStatus] = useState<
    'checking' | 'connected' | 'offline'
  >(() => (isOnline ? 'checking' : 'offline'));
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOnline) {
      setBackendStatus('offline');
      return;
    }

    const controller = new AbortController();
    setBackendStatus('checking');

    fetch('/api/health', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          setBackendStatus('offline');
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          aiConfigured?: boolean;
        };
        setBackendStatus(
          data?.ok && data?.aiConfigured === true ? 'connected' : 'offline'
        );
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setBackendStatus('offline');
      });

    return () => controller.abort();
  }, [isOnline]);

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

  const capReached = dailyAiCallCount >= dailyAiCallCap;
  const usagePct = Math.min(
    100,
    Math.round((dailyAiCallCount / Math.max(1, dailyAiCallCap)) * 100)
  );
  const volumePct = Math.round(Math.max(0.2, Math.min(1, maxVolumeCap)) * 100);

  const selectedModelLabel =
    aiBrainTier === 'off'
      ? 'Local ($0)'
      : ALLOWED_BRAIN_MODELS[aiBrainTier];

  const effectiveStatusLabel =
    !isOnline || backendStatus === 'offline'
      ? 'Offline'
      : lastApiStatus === 'fallback' || capReached || aiBrainTier === 'off'
        ? 'Fallback'
        : backendStatus === 'connected'
          ? 'Connected'
          : 'Checking...';

  const statusBadgeClass =
    effectiveStatusLabel === 'Connected'
      ? 'bg-[#E6FAF7] text-[#1F7A72] border-[#2BA89E]/50'
      : effectiveStatusLabel === 'Fallback'
        ? 'bg-[#FFF5CC] text-[#9A6208] border-[#E0A92D]/50'
        : 'bg-[#FFF0E8] text-[#B8543C] border-[#F4715E]/50';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#2D231E]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Parent & Dev Controls"
      data-testid="parent-controls-modal"
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-[32px] bg-[#FFFDF7] border-[3px] border-[#2D231E] shadow-[0_10px_0_#2D231E] p-4 sm:p-5 animate-pop-in flex flex-col gap-3.5">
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
                Quotas, volume safety, tablet lock &amp; quick testing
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
          className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl bg-[#FFD44A] hover:bg-[#FFC929] text-[#2D231E] border-[3px] border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[2px] flex items-center justify-center gap-2.5 font-display text-lg font-extrabold cursor-pointer transition-colors"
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

        {/* Compact Health & Quick-Test Strip */}
        <section
          aria-label="Live Health & Quick-Test Strip"
          data-testid="dev-health-strip"
          className="rounded-2xl bg-[#F3F8F7] border-2 border-[#2D231E]/85 p-3 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#1F7A72]" aria-hidden="true" />
              <h3 className="font-display text-sm font-extrabold text-[#2D231E]">
                Health &amp; Quick-Test
              </h3>
            </div>
            <span
              data-testid="parent-health-status-badge"
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${statusBadgeClass}`}
            >
              {effectiveStatusLabel}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-[#FFFDF7] border border-[#D4E2DF] px-2 py-1.5">
              <div className="text-[10px] font-bold uppercase text-[#6B574A]">
                Model
              </div>
              <div
                data-testid="health-selected-model"
                className="font-display text-[11px] font-extrabold text-[#2D231E] truncate"
                title={selectedModelLabel}
              >
                {selectedModelLabel}
              </div>
            </div>
            <div className="rounded-xl bg-[#FFFDF7] border border-[#D4E2DF] px-2 py-1.5">
              <div className="text-[10px] font-bold uppercase text-[#6B574A]">
                Last Latency
              </div>
              <div
                data-testid="health-last-latency"
                className="font-display text-xs font-extrabold text-[#2D231E] tabular-nums"
              >
                {lastApiLatencyMs !== null ? `${lastApiLatencyMs} ms` : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FFFDF7] border border-[#D4E2DF] px-2 py-1.5">
              <div className="text-[10px] font-bold uppercase text-[#6B574A]">
                Daily Turns
              </div>
              <div
                data-testid="health-daily-turns"
                className="font-display text-xs font-extrabold text-[#2D231E] tabular-nums"
              >
                {dailyAiCallCount} / {dailyAiCallCap}
              </div>
            </div>
          </div>

          {/* Quick Jump Rooms */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#5C493E]">
              Quick Room Jump
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_TEST_ROOMS.map((r) => {
                const isCurrent = activeRoom === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    data-testid={`dev-jump-room-${r.id}`}
                    onClick={() => onDevJumpRoom(r.id)}
                    className={`py-1.5 px-2 rounded-xl border-2 font-display text-xs font-extrabold cursor-pointer transition-all active:scale-95 ${
                      isCurrent
                        ? 'bg-[#2BA89E] border-[#2D231E] text-[#FFFDF7]'
                        : 'bg-[#FFFDF7] border-[#CBDAD7] text-[#2D231E] hover:bg-[#E6FAF7]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Switch Pet */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#5C493E]">
              Quick Pet Switch
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {MYSTERY_PET_CATALOG.map((pet) => {
                const isCurrent = activePetId === pet.id;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    data-testid={`dev-switch-pet-${pet.id}`}
                    onClick={() => onDevSwitchPet(pet.id)}
                    className={`py-1.5 px-2 rounded-xl border-2 font-display text-xs font-extrabold cursor-pointer transition-all active:scale-95 ${
                      isCurrent
                        ? 'bg-[#8B72D6] border-[#2D231E] text-[#FFFDF7]'
                        : 'bg-[#FFFDF7] border-[#CBDAD7] text-[#2D231E] hover:bg-[#EDE6FF]'
                    }`}
                  >
                    {pet.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Model & Quota Picker */}
        <section
          aria-label="Smart AI & Voice Settings"
          className="rounded-2xl bg-[#FAF2E3] border-2 border-[#2D231E]/85 p-3.5 flex flex-col gap-3"
        >
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#8B72D6]" aria-hidden="true" />
                <h3 className="font-display text-sm sm:text-base font-extrabold text-[#2D231E]">
                  Model &amp; Quota Picker
                </h3>
              </div>
              <span
                data-testid="parent-online-status"
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  isOnline
                    ? 'bg-[#E6FAF7] text-[#1F7A72] border-[#2BA89E]/40'
                    : 'bg-[#FFF0E8] text-[#B8543C] border-[#F4715E]/40'
                }`}
              >
                {isOnline ? 'Online' : 'Offline — Local $0'}
              </span>
            </div>
            <p
              data-testid="parent-backend-status"
              className="text-[11px] font-semibold text-[#5C493E]"
            >
              API Status:{' '}
              {backendStatus === 'connected'
                ? 'Connected (auto-falls back to Local $0 if slow or over cap)'
                : backendStatus === 'checking'
                  ? 'Checking...'
                  : 'Offline — Local $0 active'}
            </p>
          </div>

          {/* 3-Tier Brain Picker */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#5C493E]">
              AI Brain Tier
            </span>
            <div
              role="radiogroup"
              aria-label="AI Brain Tier"
              className="flex flex-col gap-1.5"
            >
              {BRAIN_TIER_OPTIONS.map((opt) => {
                const selected = aiBrainTier === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`ai-tier-${opt.value}`}
                    onClick={() => onChangeAiBrainTier(opt.value)}
                    className={`w-full text-left px-3 py-2 rounded-xl border-2 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#E8F6F4] border-[#2BA89E] text-[#154F4A] shadow-[0_2px_0_#2BA89E]'
                        : 'bg-[#FFFDF7] border-[#D8CBB8] text-[#2D231E] hover:bg-[#FFF7E8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs sm:text-sm font-bold">
                        {opt.label}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-1.5 py-0.5 rounded-md bg-[#FFF4CC] border border-[#D8CBB8] text-[10px] font-extrabold text-[#7D5008]">
                          {opt.costBadge}
                        </span>
                        {selected && (
                          <Check
                            className="w-4 h-4 text-[#1F7A72] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] font-medium text-[#6B574A]">
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2-Way Pet Voice Mode */}
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1 text-xs font-extrabold uppercase tracking-wide text-[#5C493E]">
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pet Voice Mode</span>
            </span>
            <div
              role="radiogroup"
              aria-label="Pet Voice Mode"
              className="flex flex-col gap-1.5"
            >
              {VOICE_MODE_OPTIONS.map((opt) => {
                const selected = aiVoiceMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`ai-voice-${opt.value}`}
                    onClick={() => onChangeAiVoiceMode(opt.value)}
                    className={`w-full text-left px-3 py-2 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-[#EDE6FF] border-[#8B72D6] text-[#3B2874] shadow-[0_2px_0_#8B72D6]'
                        : 'bg-[#FFFDF7] border-[#D8CBB8] text-[#2D231E] hover:bg-[#FFF7E8]'
                    }`}
                  >
                    <span className="font-display text-xs sm:text-sm font-bold">
                      {opt.label}
                    </span>
                    {selected && (
                      <Check
                        className="w-4 h-4 text-[#6B4EC4] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily AI Turn Cap + Progress Bar */}
          <div className="flex flex-col gap-2 pt-2 border-t border-[#E4D7C3]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#5C493E]">
                Daily AI Turn Cap
              </span>
              <span
                data-testid="daily-ai-call-counter"
                className="font-display text-xs sm:text-sm font-extrabold text-[#2D231E] tabular-nums"
              >
                Today: {dailyAiCallCount} / {dailyAiCallCap}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-[#EDE3D1] border border-[#D8CBB8] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  capReached ? 'bg-[#F4715E]' : 'bg-[#2BA89E]'
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>

            <p className="text-[11px] font-medium text-[#5C493E]">
              {capReached
                ? 'Daily turn cap reached — automatically using Local ($0) until tomorrow.'
                : 'Once the daily cap is reached, the game automatically switches to Local ($0) with no interruption.'}
            </p>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <div
                role="radiogroup"
                aria-label="Daily AI Turn Cap"
                className="grid grid-cols-4 gap-1.5 flex-1 min-w-[180px]"
              >
                {ALLOWED_DAILY_AI_CAPS.map((cap) => {
                  const selected = dailyAiCallCap === cap;
                  return (
                    <button
                      key={cap}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`ai-cap-${cap}`}
                      onClick={() => onChangeDailyAiCallCap(cap)}
                      className={`py-1.5 rounded-xl border-2 font-display text-xs sm:text-sm font-extrabold tabular-nums cursor-pointer transition-all ${
                        selected
                          ? 'bg-[#FFD44A] border-[#2D231E] text-[#2D231E] shadow-[0_2px_0_#2D231E]'
                          : 'bg-[#FFFDF7] border-[#D8CBB8] text-[#5C493E] hover:bg-[#FFF7E8]'
                      }`}
                    >
                      {cap}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="reset-daily-ai-counter-button"
                onClick={onResetDailyAiCounter}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFFDF7] hover:bg-[#F3E7D4] border-2 border-[#2D231E] text-xs font-display font-bold text-[#2D231E] cursor-pointer active:scale-95 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </section>

        {/* Safety Controls + Fire Tablet Fullscreen Lock */}
        <section
          aria-label="Safety Controls & Tablet Lock"
          className="rounded-2xl bg-[#FFF6EC] border-2 border-[#2D231E]/85 p-3.5 flex flex-col gap-3"
        >
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#F4715E]" aria-hidden="true" />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#2D231E]">
              Safety Controls &amp; Tablet Lock
            </h3>
          </div>

          {/* Fullscreen Lock Toggle (Amazon Kids Fire Tablet) */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FFFDF7] border-2 border-[#E6D6C3] px-3 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold text-[#2D231E]">
                <Lock className="w-3.5 h-3.5 text-[#F4715E] shrink-0" aria-hidden="true" />
                <span>Fullscreen Lock (Fire Tablet)</span>
              </div>
              <p className="text-[11px] font-medium text-[#6B574A]">
                Auto-enters fullscreen on start; requires 1.8s hold to exit.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={fullscreenLockEnabled}
              data-testid="fullscreen-lock-toggle"
              onClick={() => onChangeFullscreenLock(!fullscreenLockEnabled)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-[#2D231E] transition-colors cursor-pointer ${
                fullscreenLockEnabled ? 'bg-[#2BA89E]' : 'bg-[#DDD3C5]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-[#FFFDF7] border-2 border-[#2D231E] transition-transform ${
                  fullscreenLockEnabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Max Volume Cap Slider */}
          <div className="flex flex-col gap-1.5 rounded-xl bg-[#FFFDF7] border-2 border-[#E6D6C3] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="max-volume-cap-slider"
                className="font-display text-xs sm:text-sm font-extrabold text-[#2D231E]"
              >
                Max Volume Cap
              </label>
              <span
                data-testid="max-volume-value"
                className="font-display text-xs sm:text-sm font-extrabold text-[#1F7A72] tabular-nums"
              >
                {volumePct}%
              </span>
            </div>
            <input
              id="max-volume-cap-slider"
              data-testid="max-volume-slider"
              type="range"
              min={20}
              max={100}
              step={5}
              value={volumePct}
              onChange={(e) =>
                onChangeMaxVolumeCap(Number(e.target.value) / 100)
              }
              className="w-full accent-[#2BA89E] cursor-pointer"
            />
            <p className="text-[11px] font-medium text-[#6B574A]">
              Toddler-safe volume ceiling across voices, echo, and sound effects.
            </p>
          </div>

          {/* Care Nudge Frequency Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#5C493E]">
              Care Nudge Frequency
            </span>
            <div
              role="radiogroup"
              aria-label="Care Nudge Frequency"
              className="grid grid-cols-3 gap-1.5"
            >
              {NUDGE_FREQUENCY_OPTIONS.map((opt) => {
                const selected = careNudgeFrequency === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`nudge-freq-${opt.value}`}
                    onClick={() => onChangeCareNudgeFrequency(opt.value)}
                    className={`py-1.5 px-2 rounded-xl border-2 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
                      selected
                        ? 'bg-[#FFD44A] border-[#2D231E] text-[#2D231E] shadow-[0_2px_0_#2D231E]'
                        : 'bg-[#FFFDF7] border-[#D8CBB8] text-[#5C493E] hover:bg-[#FFF7E8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] font-medium text-[#6B574A]">
              At most 1 gentle suggestion with a glowing icon that fades after 7s.
            </p>
          </div>
        </section>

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
