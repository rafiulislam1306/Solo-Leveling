import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDeepRaidGold,
  completeCaffeineBufferQuest,
  completeCalisthenicsQuest,
  completeDeepRaidQuest,
  completeMorningBootQuest,
  completeShutdownCurfewQuest,
  completeSleepWindowQuest,
  completeSunlightQuest,
  completeWarmLightQuest,
  countCompletedCoreQuests,
  createDefaultDailyCoreRecord,
  createDefaultStepProgression,
  getCaffeineBufferStatus,
  getCalisthenicsRoutine,
  getSunlightTargetMinutes,
  isSedentaryAlertActive,
  logEarlyCaffeineAction,
  logHydrationAction,
  logStepsAction,
  recordRaidBailout,
} from './dailyCoreEngine';
import { createDefaultProfile } from './profileEngine';
import { createDefaultStats } from './systemEngine';

test('C1 sunlight targets adjust for sky condition and award VIT + 10G once', () => {
  assert.equal(getSunlightTargetMinutes('CLEAR'), 10);
  assert.equal(getSunlightTargetMinutes('CLOUDY'), 20);
  assert.equal(getSunlightTargetMinutes('OVERCAST'), 30);

  const stats = createDefaultStats();
  const record = createDefaultDailyCoreRecord('2026-11-27', 'A', 5000);
  const res = completeSunlightQuest(stats, record);

  assert.equal(res.record.c1Completed, true);
  assert.equal(res.stats.gold, 10);
  assert.equal(res.stats.vit, 11);

  // Duplicate call is idempotent
  const dup = completeSunlightQuest(res.stats, res.record);
  assert.equal(dup.stats.gold, 10);
  assert.equal(dup.notification, null);
});

test('C2 morning hydration completes only when 20% target AND mineral salt are logged', () => {
  const stats = createDefaultStats();
  const profile = { ...createDefaultProfile(), weightKg: 70 }; // 2450ml daily, 490ml morning 20%
  const record = createDefaultDailyCoreRecord('2026-11-27', 'A', 5000);

  // Water logged without mineral salt does not complete C2 yet
  const step1 = logHydrationAction(stats, record, profile, 500, false);
  assert.equal(step1.record.c2WaterMl, 500);
  assert.equal(step1.record.c2Completed, false);

  // Adding mineral salt completes C2
  const step2 = logHydrationAction(step1.stats, step1.record, profile, 0, true);
  assert.equal(step2.record.c2Completed, true);
  assert.equal(step2.stats.gold, 10);
  assert.equal(step2.stats.vit, 11);
});

test('C3 caffeine buffer detects active 90-min window and prevents clean completion if early caffeine logged', () => {
  // Bedtime 23:00 + 5h = 04:00 AM wake, 05:30 AM unlock
  const at0430 = new Date(2026, 10, 27, 4, 30, 0);
  const statusActive = getCaffeineBufferStatus('23:00', 5, at0430);
  assert.equal(statusActive.isBufferActive, true);
  assert.equal(statusActive.remainingSeconds, 3600);
  assert.equal(statusActive.unlockLabel, '05:30 AM');

  const at0600 = new Date(2026, 10, 27, 6, 0, 0);
  const statusUnlocked = getCaffeineBufferStatus('23:00', 5, at0600);
  assert.equal(statusUnlocked.isBufferActive, false);
  assert.equal(statusUnlocked.remainingSeconds, 0);

  const stats = createDefaultStats();
  const base = createDefaultDailyCoreRecord('2026-11-27', 'A', 5000);
  const early = logEarlyCaffeineAction(base, '04:30 AM');
  assert.equal(early.c3CaffeineEarlyLogged, true);

  const attemptComplete = completeCaffeineBufferQuest(stats, early);
  assert.equal(attemptComplete.record.c3Completed, false);
  assert.equal(attemptComplete.notification, null);

  const clean = completeCaffeineBufferQuest(stats, base);
  assert.equal(clean.record.c3Completed, true);
  assert.equal(clean.stats.sen, 11);
});

test('P1 calisthenics alternates Day A/B and scales reps +1 per STR above baseline 10', () => {
  const dayABase = getCalisthenicsRoutine('A', 10);
  assert.deepEqual(
    dayABase.map((e) => e.targetAmount),
    [15, 10, 15],
  );

  const dayAScaled = getCalisthenicsRoutine('A', 14); // +4 STR
  assert.deepEqual(
    dayAScaled.map((e) => e.targetAmount),
    [19, 14, 19],
  );

  const dayBBase = getCalisthenicsRoutine('B', 10);
  assert.deepEqual(
    dayBBase.map((e) => e.targetAmount),
    [45, 10, 10],
  );

  const stats = createDefaultStats();
  const record = createDefaultDailyCoreRecord('2026-11-27', 'A', 5000);
  const completed = completeCalisthenicsQuest(stats, record);
  assert.equal(completed.record.p1Completed, true);
  assert.equal(completed.nextDay, 'B');
  assert.equal(completed.stats.str, 11);
});

test('P2 dynamic steps level up +500 after 3 consecutive completions (up to 8,000) and detect 120m stagnation', () => {
  let stats = createDefaultStats();
  let prog = createDefaultStepProgression(5000);

  // Day 1
  const d1 = logStepsAction(stats, createDefaultDailyCoreRecord('2026-11-25', 'A', prog.currentTargetSteps), prog, 5000);
  stats = d1.stats;
  prog = d1.stepProgression;
  assert.equal(prog.consecutiveCompletions, 1);
  assert.equal(prog.currentTargetSteps, 5000);

  // Day 2
  const d2 = logStepsAction(stats, createDefaultDailyCoreRecord('2026-11-26', 'B', prog.currentTargetSteps), prog, 5000);
  stats = d2.stats;
  prog = d2.stepProgression;
  assert.equal(prog.consecutiveCompletions, 2);
  assert.equal(prog.currentTargetSteps, 5000);

  // Day 3 -> Level Up! 5000 -> 5500
  const d3 = logStepsAction(stats, createDefaultDailyCoreRecord('2026-11-27', 'A', prog.currentTargetSteps), prog, 5000);
  prog = d3.stepProgression;
  assert.equal(prog.currentTargetSteps, 5500);
  assert.equal(prog.consecutiveCompletions, 0);
  assert.equal(prog.totalLevelUps, 1);
  assert.equal(d3.notification?.type, 'STEP_LEVEL_UP');

  // Ceiling check at 8,000
  const nearCeiling = {
    currentTargetSteps: 7800,
    consecutiveCompletions: 2,
    lastCompletedDate: '2026-11-27',
    totalLevelUps: 5,
  };
  const d4 = logStepsAction(d3.stats, createDefaultDailyCoreRecord('2026-11-28', 'B', 7800), nearCeiling, 7800);
  assert.equal(d4.stepProgression.currentTargetSteps, 8000);

  // 120-minute sedentary alert check
  const start = 1_700_000_000_000;
  assert.equal(isSedentaryAlertActive(start, start + 119 * 60_000).isStagnant, false);
  assert.equal(isSedentaryAlertActive(start, start + 120 * 60_000).isStagnant, true);
});

test('F1 Deep Raid mints +1G per 5m (+18G for 90m) plus +10G quest reward and logs emergency bailouts', () => {
  assert.equal(calculateDeepRaidGold(90), 18);
  assert.equal(calculateDeepRaidGold(49), 9);

  const stats = createDefaultStats();
  const record = createDefaultDailyCoreRecord('2026-11-27', 'A', 5000);
  const res = completeDeepRaidQuest(stats, record, 90);
  assert.equal(res.record.f1Completed, true);
  assert.equal(res.record.f1GoldMinted, 18);
  assert.equal(res.stats.gold, 28); // 10G quest + 18G focus
  assert.equal(res.stats.intel, 12);

  const bailouts = recordRaidBailout([], '2026-11-27', 32, 'Urgent family call');
  assert.equal(bailouts.length, 1);
  assert.equal(bailouts[0].reason, 'Urgent family call');
});

test('F2 Morning Boot and R1/R2/R3 Recovery quests complete cleanly and count up to 10/10', () => {
  const stats = createDefaultStats();
  const rec = createDefaultDailyCoreRecord('2026-11-27', 'A', 5000);

  const f2 = completeMorningBootQuest(stats, rec);
  assert.equal(f2.record.f2Completed, true);
  assert.equal(f2.notification?.type, 'MORNING_BOOT_COMPLETE');

  const r1 = completeWarmLightQuest(f2.stats, f2.record);
  assert.equal(r1.record.r1Completed, true);
  assert.equal(r1.record.r1AmberModeActive, true);

  const r2 = completeSleepWindowQuest(r1.stats, r1.record, 5);
  assert.equal(r2.record.r2Completed, true);
  assert.equal(r2.record.r2LoggedSleepHours, 5);

  const r3 = completeShutdownCurfewQuest(r2.stats, r2.record);
  assert.equal(r3.record.r3Completed, true);
  assert.equal(r3.record.r3PcShutdownVerified, true);
  assert.equal(r3.record.r3GrayscaleActive, true);

  assert.equal(countCompletedCoreQuests(r3.record), 4);
});
