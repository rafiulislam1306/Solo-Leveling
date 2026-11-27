import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDailyQuestReset,
  awardQuestRewards,
  completeCheckboxQuest,
  completeQadaDebt,
  countCompletedPrayers,
  countMissedPrayers,
  createDefaultIbadah,
  createDefaultStats,
  evaluatePastIbadahDays,
  finalizeIbadahDay,
  getHunterRank,
  getXpRequiredForLevel,
  incrementCounterQuest,
  purchaseRewardAction,
  togglePrayerInRecord,
} from './systemEngine';
import { DEFAULT_PRAYER_SETTINGS, getFormattedPrayerTimes } from './prayerTimeCalculator';
import { IbadahRecord, Quest, QuestDifficulty, Reward, StatType } from '../types/system';

test('XP threshold and Hunter Rank progression match SystemConfig.kt', () => {
  assert.equal(getXpRequiredForLevel(1), 100);
  assert.equal(getXpRequiredForLevel(5), 500);
  assert.equal(getHunterRank(1), 'E-Rank');
  assert.equal(getHunterRank(10), 'D-Rank');
  assert.equal(getHunterRank(20), 'C-Rank');
  assert.equal(getHunterRank(30), 'B-Rank');
  assert.equal(getHunterRank(40), 'A-Rank');
  assert.equal(getHunterRank(50), 'S-Rank');
  assert.equal(getHunterRank(80), 'National Level Hunter');
});

test('completing a HARD quest at level 1 triggers exact level up and +1 all-stat bonus', () => {
  const stats = createDefaultStats();
  const { stats: updated, notification } = awardQuestRewards(
    stats,
    QuestDifficulty.HARD,
    StatType.INT,
    'Deep Work',
  );

  assert.equal(updated.level, 2);
  assert.equal(updated.xp, 0);
  assert.equal(updated.gold, 75);
  assert.equal(updated.intel, 15); // 10 base + 4 HARD + 1 level-up bonus
  assert.equal(updated.str, 11);
  assert.equal(updated.vit, 11);
  assert.equal(updated.agi, 11);
  assert.equal(updated.sen, 11);
  assert.deepEqual(notification, {
    type: 'LEVEL_UP',
    oldLevel: 1,
    newLevel: 2,
    rank: 'E-Rank',
  });
});

test('checkbox quest completion awards rewards once and ignores duplicate toggles', () => {
  const stats = createDefaultStats();
  const quest: Quest = {
    id: 1,
    name: 'Morning Meditation',
    difficulty: QuestDifficulty.EASY,
    isCounter: false,
    targetValue: 1,
    currentValue: 0,
    associatedStat: StatType.SEN,
    isCompleted: false,
    lastCompletedTimestamp: 0,
  };

  const now = Date.UTC(2026, 10, 27, 10, 0, 0);
  const first = completeCheckboxQuest(stats, [quest], 1, now);
  assert.equal(first.quests[0].isCompleted, true);
  assert.equal(first.stats.xp, 10);
  assert.equal(first.stats.gold, 10);
  assert.equal(first.stats.sen, 11);
  assert.equal(first.notification?.type, 'QUEST_COMPLETED');

  const second = completeCheckboxQuest(first.stats, first.quests, 1, now + 1000);
  assert.equal(second.stats.xp, 10);
  assert.equal(second.notification, null);
});

test('counter quest clamps values and awards rewards when reaching target', () => {
  const stats = createDefaultStats();
  const quest: Quest = {
    id: 2,
    name: 'Pushups',
    difficulty: QuestDifficulty.MEDIUM,
    isCounter: true,
    targetValue: 10,
    currentValue: 0,
    associatedStat: StatType.STR,
    isCompleted: false,
    lastCompletedTimestamp: 0,
  };

  const step1 = incrementCounterQuest(stats, [quest], 2, -5, 1000);
  assert.equal(step1.quests[0].currentValue, 0);
  assert.equal(step1.quests[0].isCompleted, false);

  const step2 = incrementCounterQuest(step1.stats, step1.quests, 2, 10, 2000);
  assert.equal(step2.quests[0].currentValue, 10);
  assert.equal(step2.quests[0].isCompleted, true);
  assert.equal(step2.stats.xp, 30);
  assert.equal(step2.stats.gold, 25);
  assert.equal(step2.stats.str, 12);
  assert.equal(step2.notification?.type, 'QUEST_COMPLETED');
});

test('shop purchases respect gold balance and frozen state from Ibadah debt', () => {
  const stats = { ...createDefaultStats(), gold: 60, ibadahDebt: 1, isGoldFrozen: true };
  const reward: Reward = { id: 1, name: '1 Hour Gaming', goldCost: 50, purchaseCount: 0 };

  const blocked = purchaseRewardAction(stats, [reward], 1);
  assert.equal(blocked.notification, null);
  assert.equal(blocked.stats.gold, 60);

  const unfrozen = completeQadaDebt(stats);
  assert.equal(unfrozen.ibadahDebt, 0);
  assert.equal(unfrozen.isGoldFrozen, false);

  const bought = purchaseRewardAction(unfrozen, [reward], 1);
  assert.equal(bought.stats.gold, 10);
  assert.equal(bought.rewards[0].purchaseCount, 1);
  assert.equal(bought.notification?.type, 'REWARD_PURCHASED');

  const insufficient = purchaseRewardAction(bought.stats, bought.rewards, 1);
  assert.equal(insufficient.notification, null);
  assert.equal(insufficient.stats.gold, 10);
});

test('Ibadah prayer toggle and daily quest reset behave accurately', () => {
  const ibadah = createDefaultIbadah('2026-11-27');
  const toggled = togglePrayerInRecord(ibadah, 'Fajr');
  assert.equal(toggled.fajrCompleted, true);
  assert.equal(countCompletedPrayers(toggled), 1);
  assert.equal(countMissedPrayers(toggled), 4);

  const yesterday = new Date(2026, 10, 26, 18, 0, 0).getTime();
  const today = new Date(2026, 10, 27, 9, 0, 0).getTime();
  const quests: Quest[] = [
    {
      id: 1,
      name: 'Read 20 pages',
      difficulty: QuestDifficulty.EASY,
      isCounter: false,
      targetValue: 1,
      currentValue: 1,
      associatedStat: StatType.INT,
      isCompleted: true,
      lastCompletedTimestamp: yesterday,
    },
  ];

  const reset = applyDailyQuestReset(quests, today);
  assert.equal(reset[0].isCompleted, false);
  assert.equal(reset[0].currentValue, 0);
});

test('past-day Ibadah rollover accrues missed prayers to ibadahDebt, freezes Gold, and stays idempotent', () => {
  const stats = createDefaultStats();
  const yesterdayRecord: IbadahRecord = {
    date: '2026-11-26',
    fajrCompleted: true,
    dhuhrCompleted: true,
    asrCompleted: true,
    maghribCompleted: false,
    ishaCompleted: false,
    qadaRequired: 0,
    evaluated: false,
  };
  const todayRecord = createDefaultIbadah('2026-11-27');

  const firstRun = evaluatePastIbadahDays(
    stats,
    { '2026-11-26': yesterdayRecord, '2026-11-27': todayRecord },
    '2026-11-27',
  );

  assert.equal(firstRun.newlyMissedTotal, 2);
  assert.deepEqual(firstRun.evaluatedDates, ['2026-11-26']);
  assert.equal(firstRun.stats.ibadahDebt, 2);
  assert.equal(firstRun.stats.isGoldFrozen, true);
  assert.equal(firstRun.ibadahByDate['2026-11-26'].qadaRequired, 2);
  assert.equal(firstRun.ibadahByDate['2026-11-26'].evaluated, true);
  assert.equal(firstRun.ibadahByDate['2026-11-27'].evaluated, false);

  // Re-running on same day must not double-count
  const secondRun = evaluatePastIbadahDays(
    firstRun.stats,
    firstRun.ibadahByDate,
    '2026-11-27',
  );
  assert.equal(secondRun.newlyMissedTotal, 0);
  assert.equal(secondRun.stats.ibadahDebt, 2);
});

test('finalizeIbadahDay clears 5/5 cleanly or locks Gold on missed prayers', () => {
  const stats = createDefaultStats();
  const perfectDay: IbadahRecord = {
    date: '2026-11-27',
    fajrCompleted: true,
    dhuhrCompleted: true,
    asrCompleted: true,
    maghribCompleted: true,
    ishaCompleted: true,
    qadaRequired: 0,
    evaluated: false,
  };

  const cleared = finalizeIbadahDay(stats, { '2026-11-27': perfectDay }, '2026-11-27');
  assert.equal(cleared.stats.ibadahDebt, 0);
  assert.equal(cleared.stats.isGoldFrozen, false);
  assert.equal(cleared.notification?.type, 'IBADAH_DAY_CLEARED');

  const partialDay: IbadahRecord = {
    ...perfectDay,
    date: '2026-11-28',
    fajrCompleted: false,
    ishaCompleted: false,
  };
  const penalized = finalizeIbadahDay(stats, { '2026-11-28': partialDay }, '2026-11-28');
  assert.equal(penalized.stats.ibadahDebt, 2);
  assert.equal(penalized.stats.isGoldFrozen, true);
  assert.equal(penalized.notification?.type, 'IBADAH_DEBT_ALERT');

  // Cannot toggle prayers once a day is finalized
  const lockedToggle = togglePrayerInRecord(penalized.ibadahByDate['2026-11-28'], 'Fajr');
  assert.equal(lockedToggle.fajrCompleted, false);
});

test('Rangpur default and custom prayer location settings return five formatted times', () => {
  const rangpurTimes = getFormattedPrayerTimes(
    new Date(2026, 10, 27, 12, 0, 0),
    DEFAULT_PRAYER_SETTINGS,
  );
  for (const name of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const) {
    assert.match(rangpurTimes[name], /^\d{2}:\d{2}\s(AM|PM)$/);
  }

  const makkahTimes = getFormattedPrayerTimes(new Date(2026, 10, 27, 12, 0, 0), {
    cityLabel: 'Makkah',
    latitude: 21.4225,
    longitude: 39.8262,
    method: 'UMM_AL_QURA',
  });
  for (const name of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const) {
    assert.match(makkahTimes[name], /^\d{2}:\d{2}\s(AM|PM)$/);
  }
});
