import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSaveState } from './petEngine.ts';
import {
  buildCompactSmartAiPayload,
  executeSmartAiJsonWithFallback,
  extractPartialReplyText,
  incrementDailyAiUsage,
  resetDailyAiUsage,
  resolveDailyAiUsage,
  shouldInvokeSmartAi,
  SMART_AI_SPEECH_COOLDOWN_MS,
  SMART_AI_TACTILE_COOLDOWN_MS,
} from './smartAiRouter.ts';

const BASE_SETTINGS = {
  aiBrainTier: 'lite' as const,
  aiVoiceMode: 'browser' as const,
  dailyAiCallCap: 100 as const,
  dailyAiCallCount: 0,
  dailyAiCallDate: '2026-12-23',
  todayKey: '2026-12-23',
};

test('shouldInvokeSmartAi blocks immediately when tier is off, offline, or daily cap reached', () => {
  const off = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'Tell me a story about stars' },
    { ...BASE_SETTINGS, aiBrainTier: 'off' },
    true,
    10_000
  );
  assert.equal(off.invoke, false);
  assert.equal(off.reason, 'tier_off');

  const offline = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'Why is the sky blue?' },
    BASE_SETTINGS,
    false,
    10_000
  );
  assert.equal(offline.invoke, false);
  assert.equal(offline.reason, 'offline');

  for (const cap of [25, 50, 100, 200] as const) {
    const capped = shouldInvokeSmartAi(
      { kind: 'speech', transcript: 'Why is the sky blue?' },
      { ...BASE_SETTINGS, dailyAiCallCap: cap, dailyAiCallCount: cap },
      true,
      10_000
    );
    assert.equal(capped.invoke, false);
    assert.equal(capped.reason, 'daily_cap_reached');
  }
});

test('shouldInvokeSmartAi enforces daily date rollover, VAD gate, cooldowns, and routine filtering', () => {
  // Previous day count >= cap rolls over to 0 for todayKey
  const rolled = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'Tell me a silly riddle!', speechGateConfirmed: true },
    {
      ...BASE_SETTINGS,
      dailyAiCallCap: 50,
      dailyAiCallCount: 50,
      dailyAiCallDate: '2026-12-22',
      todayKey: '2026-12-23',
    },
    true,
    10_000
  );
  assert.equal(rolled.invoke, true);
  assert.equal(rolled.effectiveDailyCount, 0);
  assert.equal(rolled.thinkingLevel, 'medium');

  // Unconfirmed speech gate (TV/background noise) is rejected
  const noise = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'Tell me a story', speechGateConfirmed: false },
    BASE_SETTINGS,
    true,
    10_000
  );
  assert.equal(noise.invoke, false);
  assert.equal(noise.reason, 'noise_rejected');

  // Routine single-word non-answer speech stays $0 local when no recent conversation occurred
  const singleWord = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'boop', speechGateConfirmed: true },
    BASE_SETTINGS,
    true,
    10_000
  );
  assert.equal(singleWord.invoke, false);
  assert.equal(singleWord.reason, 'routine_local');

  // 1-word toddler answers DO invoke Smart AI when hasRecentConversation or isActiveTurn is true
  for (const answer of ['yes', 'no', 'hi', 'red', 'apple', 'more', 'sleepy', 'bunny', 'Purple']) {
    const replyTurn = shouldInvokeSmartAi(
      {
        kind: 'speech',
        transcript: answer,
        speechGateConfirmed: true,
        hasRecentConversation: true,
      },
      BASE_SETTINGS,
      true,
      10_000
    );
    assert.equal(replyTurn.invoke, true);
    assert.equal(replyTurn.reason, 'ok');

    const activeTurn = shouldInvokeSmartAi(
      {
        kind: 'speech',
        transcript: answer,
        speechGateConfirmed: true,
        isActiveTurn: true,
      },
      BASE_SETTINGS,
      true,
      10_000
    );
    assert.equal(activeTurn.invoke, true);
    assert.equal(activeTurn.reason, 'ok');
  }

  const repeatProp = shouldInvokeSmartAi(
    { kind: 'first_prop_tap', isRepeat: true },
    BASE_SETTINGS,
    true,
    10_000
  );
  assert.equal(repeatProp.invoke, false);
  assert.equal(repeatProp.reason, 'routine_local');

  // Speech cooldown (1.5s) and tactile cooldown (4s)
  const speechCool = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'What is your favorite snack?', speechGateConfirmed: true },
    { ...BASE_SETTINGS, lastSpeechAiAtMs: 10_000 },
    true,
    10_000 + SMART_AI_SPEECH_COOLDOWN_MS - 100
  );
  assert.equal(speechCool.invoke, false);
  assert.equal(speechCool.reason, 'cooldown');

  const tactileCool = shouldInvokeSmartAi(
    { kind: 'favorite_snack' },
    { ...BASE_SETTINGS, lastTactileAiAtMs: 10_000 },
    true,
    10_000 + SMART_AI_TACTILE_COOLDOWN_MS - 100
  );
  assert.equal(tactileCool.invoke, false);
  assert.equal(tactileCool.reason, 'cooldown');
});

test('shouldInvokeSmartAi selects minimal vs medium thinkingLevel, brain model, and includeVoice', () => {
  const milestone = shouldInvokeSmartAi(
    { kind: 'egg_hatch' },
    { ...BASE_SETTINGS, aiBrainTier: 'flash', aiVoiceMode: 'gemini_tts' },
    true,
    20_000
  );
  assert.equal(milestone.invoke, true);
  assert.equal(milestone.thinkingLevel, 'minimal');
  assert.equal(milestone.model, 'gemini-3.8-flash');
  assert.equal(milestone.includeVoice, true);

  const openEnded = shouldInvokeSmartAi(
    { kind: 'speech', transcript: 'Tell me a bedtime story about the moon', speechGateConfirmed: true },
    { ...BASE_SETTINGS, aiBrainTier: 'lite', aiVoiceMode: 'browser' },
    true,
    20_000
  );
  assert.equal(openEnded.invoke, true);
  assert.equal(openEnded.thinkingLevel, 'medium');
  assert.equal(openEnded.model, 'gemini-3.5-flash-lite');
  assert.equal(openEnded.includeVoice, false);
});

test('daily counter helpers increment, rollover, and reset cleanly', () => {
  const init = {
    ...createInitialSaveState(1000),
    dailyAiCallCount: 42,
    dailyAiCallDate: '2026-12-22',
  };
  const rolled = resolveDailyAiUsage(init, '2026-12-23');
  assert.equal(rolled.dailyAiCallCount, 0);
  assert.equal(rolled.rolledOver, true);

  const inc1 = incrementDailyAiUsage(init, '2026-12-23', 2000);
  assert.equal(inc1.dailyAiCallCount, 1);
  assert.equal(inc1.dailyAiCallDate, '2026-12-23');

  const inc2 = incrementDailyAiUsage(inc1, '2026-12-23', 3000);
  assert.equal(inc2.dailyAiCallCount, 2);

  const reset = resetDailyAiUsage(inc2, '2026-12-23', 4000);
  assert.equal(reset.dailyAiCallCount, 0);
});

test('buildCompactSmartAiPayload caps history to 8 turns (140 chars each) and maps species voice', () => {
  const longText = 'A'.repeat(180);
  const payload = buildCompactSmartAiPayload({
    aiBrainTier: 'lite',
    includeVoice: true,
    thinkingLevel: 'minimal',
    saveState: {
      activePetId: 'luma',
      petName: 'Luma',
      meters: { hunger: 80, happiness: 90, energy: 70, hygiene: 85 },
    },
    room: 'night',
    bedtimeMode: true,
    lastAction: 'bedtime_on',
    recentTranscript: 'Goodnight Luma!',
    history: [
      { role: 'evie', text: '0' },
      { role: 'pet', text: '1' },
      { role: 'evie', text: '2' },
      { role: 'pet', text: '3' },
      { role: 'evie', text: '4' },
      { role: 'pet', text: '5' },
      { role: 'evie', text: '6' },
      { role: 'pet', text: '7' },
      { role: 'evie', text: '8' },
      { role: 'pet', text: longText },
    ],
  });
  assert.equal(payload.voice, 'Zephyr');
  assert.equal(payload.species, 'Unicorn');
  assert.equal(payload.timeOfDay, 'night');
  assert.equal(payload.history.length, 8);
  assert.equal(payload.history[0].text, '2');
  assert.equal(payload.history[7].text.length, 140);
});

test('executeSmartAiJsonWithFallback falls back silently on offline, timeout, HTTP 429/500/503, and network errors', async () => {
  const payload = buildCompactSmartAiPayload({
    aiBrainTier: 'lite',
    includeVoice: false,
    thinkingLevel: 'minimal',
    saveState: createInitialSaveState(1000),
    room: 'living',
    bedtimeMode: false,
    lastAction: 'talking',
  });
  const fallbackReply = () => ({
    replyText: 'Local $0 fallback!',
    emotion: 'happy' as const,
    animationCue: 'wave' as const,
    suggestedActivity: 'none' as const,
    coinBonus: 0,
  });

  // 1. Offline
  const offlineRes = await executeSmartAiJsonWithFallback({
    payload,
    fallbackReply,
    isOnline: () => false,
  });
  assert.equal(offlineRes.source, 'local');
  assert.equal(offlineRes.reply.replyText, 'Local $0 fallback!');

  // 2. Non-2xx (429 / 500 / 503)
  for (const status of [429, 500, 503]) {
    const httpErrRes = await executeSmartAiJsonWithFallback({
      payload,
      fallbackReply,
      fetchImpl: (async () =>
        new Response(JSON.stringify({ error: 'rate limit' }), {
          status,
        })) as typeof fetch,
    });
    assert.equal(httpErrRes.source, 'local');
    assert.equal(httpErrRes.reply.replyText, 'Local $0 fallback!');
  }

  // 3. Timeout abort
  const timeoutRes = await executeSmartAiJsonWithFallback({
    payload,
    fallbackReply,
    timeoutMs: 20,
    fetchImpl: ((_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      })) as typeof fetch,
  });
  assert.equal(timeoutRes.source, 'local');
  assert.equal(timeoutRes.reply.replyText, 'Local $0 fallback!');

  // 4. Success
  const okRes = await executeSmartAiJsonWithFallback({
    payload,
    fallbackReply,
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({
          replyText: 'Hello from Gemini!',
          emotion: 'excited',
          animationCue: 'jump_happy',
          suggestedActivity: 'none',
          coinBonus: 5,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch,
  });
  assert.equal(okRes.source, 'ai');
  assert.equal(okRes.reply.replyText, 'Hello from Gemini!');
  assert.equal(okRes.reply.coinBonus, 5);
});

test('extractPartialReplyText incrementally extracts text and firstSentence from streaming JSON', () => {
  assert.deepEqual(extractPartialReplyText('{"emo'), {
    text: '',
    firstSentence: null,
    complete: false,
  });

  const mid = extractPartialReplyText('{"replyText":"Yum-yum! I love crisp');
  assert.equal(mid.text, 'Yum-yum! I love crisp');
  assert.equal(mid.firstSentence, 'Yum-yum!');
  assert.equal(mid.complete, false);

  const done = extractPartialReplyText(
    '{"replyText":"Yum-yum! I love crispy apples!","emotion":"happy"}'
  );
  assert.equal(done.text, 'Yum-yum! I love crispy apples!');
  assert.equal(done.firstSentence, 'Yum-yum!');
  assert.equal(done.complete, true);
});
