import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PENALTY_CONSTANTS,
  activatePenaltyZone,
  completeSurvivalQuest,
  createDefaultPenaltyZone,
  evaluatePastDailyCoreDays,
  finalizeDailyCoreDay,
  getSurvivalDeadlineStatus,
  isExtendedLockoutActive,
  isStoreLockedByDebt,
  updateSurvivalSquats,
} from './penaltyEngine';
import { createDefaultDailyCoreRecord } from './dailyCoreEngine';
import { computeBiologicalSchedule } from './profileEngine';
import { createDefaultStats, purchaseRewardAction } from './systemEngine';

test('Sanction P1 deducts -50 Gold into Gold Debt, freezes Store, and logs exact critical history message', () => {
  const stats = { ...createDefaultStats(), gold: 10, sen: 12 };
  const result = activatePenaltyZone(stats, [], {
    sourceDate: '2026-11-26',
    activeDate: '2026-11-27',
    failedCount: 4,
    nowMs: 1_700_000_000_000,
  });

  assert.equal(result.stats.gold, -40);
  assert.equal(result.stats.sen, 11);
  assert.equal(result.penaltyZone.isActive, true);
  assert.equal(isExtendedLockoutActive(result.penaltyZone), true);

  // Store is locked due to Gold Debt
  const lock = isStoreLockedByDebt(result.stats);
  assert.equal(lock.isLocked, true);
  assert.equal(lock.hasGoldDebt, true);
  assert.equal(lock.goldDebtAmount, 40);

  const shopTry = purchaseRewardAction(
    result.stats,
    [{ id: 1, name: '1h Gaming', goldCost: 50, purchaseCount: 0 }],
    1,
  );
  assert.equal(shopTry.notification, null);

  // Extended lockout extends Morning Boot from 2h to 3h (04:00 AM -> 07:00 AM)
  const penaltySchedule = computeBiologicalSchedule(
    '23:00',
    5,
    isExtendedLockoutActive(result.penaltyZone),
  );
  assert.equal(penaltySchedule.morningBootHours, 3);
  assert.equal(penaltySchedule.morningBootEnd, '07:00 AM');

  // Exact blueprint history entry
  assert.equal(result.historyLog.length, 1);
  assert.equal(
    result.historyLog[0].message,
    '[SYSTEM CRITICAL: Daily Quest Incomplete. Failure to clear baseline objectives. Penalty Zone activated.]',
  );
});

test('Sanction P3 Survival Quest wipes 30 Gold debt, restores decayed SEN, lifts 3h lockout, and is idempotent', () => {
  const stats = { ...createDefaultStats(), gold: 10, sen: 12 };
  const activated = activatePenaltyZone(stats, [], {
    sourceDate: '2026-11-26',
    activeDate: '2026-11-27',
    failedCount: 2,
    nowMs: 1_700_000_000_000,
  });

  const midSquats = updateSurvivalSquats(activated.penaltyZone, 60);
  assert.equal(midSquats.survivalSquatsDone, 60);

  const cleared = completeSurvivalQuest(
    activated.stats,
    midSquats,
    activated.historyLog,
    'SQUATS',
    '2026-11-27',
    1_700_000_060_000,
  );

  assert.equal(cleared.stats.gold, -10); // -40 + 30 = -10
  assert.equal(cleared.stats.sen, 12); // 11 + 1 restored
  assert.equal(cleared.penaltyZone.isActive, false);
  assert.equal(cleared.penaltyZone.extendedLockoutLifted, true);
  assert.equal(cleared.penaltyZone.survivalQuestCompleted, true);
  assert.equal(cleared.penaltyZone.survivalSquatsDone, PENALTY_CONSTANTS.SURVIVAL_SQUATS_TARGET);
  assert.equal(isExtendedLockoutActive(cleared.penaltyZone), false);
  assert.equal(cleared.notification?.type, 'SURVIVAL_QUEST_CLEARED');

  // Duplicate clear is idempotent
  const dup = completeSurvivalQuest(
    cleared.stats,
    cleared.penaltyZone,
    cleared.historyLog,
    'MEDITATION',
    '2026-11-27',
    1_700_000_120_000,
  );
  assert.equal(dup.stats.gold, -10);
  assert.equal(dup.notification, null);
});

test('past-day Layer 1 rollover activates Penalty Zone once and stays idempotent on reload', () => {
  const stats = { ...createDefaultStats(), gold: 60 };
  const yesterday = createDefaultDailyCoreRecord('2026-11-26', 'A', 5000);
  yesterday.c1Completed = true; // 1/10 completed -> 9 failed

  const firstRollover = evaluatePastDailyCoreDays(
    stats,
    { '2026-11-26': yesterday },
    createDefaultPenaltyZone(),
    [],
    '2026-11-27',
    1_700_000_000_000,
  );

  assert.equal(firstRollover.stats.gold, 10); // 60 - 50
  assert.equal(firstRollover.penaltyZone.isActive, true);
  assert.equal(firstRollover.dailyCoreByDate['2026-11-26'].evaluated, true);
  assert.equal(firstRollover.notification?.type, 'PENALTY_ZONE_ACTIVATED');

  // Reloading same day does not penalize again
  const secondRollover = evaluatePastDailyCoreDays(
    firstRollover.stats,
    firstRollover.dailyCoreByDate,
    firstRollover.penaltyZone,
    firstRollover.historyLog,
    '2026-11-27',
    1_700_000_050_000,
  );
  assert.equal(secondRollover.stats.gold, 10);
  assert.equal(secondRollover.notification, null);
});

test('finalizeDailyCoreDay clears 10/10 without penalty and detects noon deadline accurately', () => {
  const stats = createDefaultStats();
  const perfectDay = {
    ...createDefaultDailyCoreRecord('2026-11-27', 'A', 5000),
    c1Completed: true,
    c2Completed: true,
    c3Completed: true,
    p1Completed: true,
    p2Completed: true,
    f1Completed: true,
    f2Completed: true,
    r1Completed: true,
    r2Completed: true,
    r3Completed: true,
  };

  const res = finalizeDailyCoreDay(
    stats,
    { '2026-11-27': perfectDay },
    createDefaultPenaltyZone(),
    [],
    '2026-11-27',
    1_700_000_000_000,
  );
  assert.equal(res.penaltyZone.isActive, false);
  assert.equal(res.stats.gold, 0);
  assert.equal(res.dailyCoreByDate['2026-11-27'].evaluated, true);

  const beforeNoon = getSurvivalDeadlineStatus(new Date(2026, 10, 27, 10, 30, 0));
  assert.equal(beforeNoon.isPastNoon, false);
  assert.equal(beforeNoon.remainingSeconds, 90 * 60);

  const afterNoon = getSurvivalDeadlineStatus(new Date(2026, 10, 27, 13, 0, 0));
  assert.equal(afterNoon.isPastNoon, true);
  assert.equal(afterNoon.remainingSeconds, 0);
});
