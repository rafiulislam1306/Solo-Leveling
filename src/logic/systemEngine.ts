import {
  CharacterStats,
  IbadahRecord,
  PrayerName,
  Quest,
  QuestCadence,
  QuestDifficulty,
  Reward,
  RewardScheme,
  StatType,
  SystemNotification,
} from '../types/system';

export const SYSTEM_CONFIG = {
  DIFFICULTY_REWARDS: {
    [QuestDifficulty.EASY]: { xpReward: 10, goldReward: 10, statIncrease: 1 },
    [QuestDifficulty.MEDIUM]: { xpReward: 30, goldReward: 25, statIncrease: 2 },
    [QuestDifficulty.HARD]: { xpReward: 100, goldReward: 75, statIncrease: 4 },
  } as Record<QuestDifficulty, RewardScheme>,
  STARTING_LEVEL: 1,
  STARTING_XP: 0,
  STARTING_GOLD: 0,
  STARTING_STAT_VAL: 10,
  STARTING_TITLE: 'The One Who Survived',
} as const;

export function getXpRequiredForLevel(level: number): number {
  return level * 100;
}

export function getHunterRank(level: number): string {
  if (level < 10) return 'E-Rank';
  if (level < 20) return 'D-Rank';
  if (level < 30) return 'C-Rank';
  if (level < 40) return 'B-Rank';
  if (level < 50) return 'A-Rank';
  if (level < 80) return 'S-Rank';
  return 'National Level Hunter';
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultStats(): CharacterStats {
  return {
    id: 1,
    level: SYSTEM_CONFIG.STARTING_LEVEL,
    xp: SYSTEM_CONFIG.STARTING_XP,
    gold: SYSTEM_CONFIG.STARTING_GOLD,
    str: SYSTEM_CONFIG.STARTING_STAT_VAL,
    vit: SYSTEM_CONFIG.STARTING_STAT_VAL,
    agi: SYSTEM_CONFIG.STARTING_STAT_VAL,
    intel: SYSTEM_CONFIG.STARTING_STAT_VAL,
    sen: SYSTEM_CONFIG.STARTING_STAT_VAL,
    equippedTitle: SYSTEM_CONFIG.STARTING_TITLE,
    ibadahDebt: 0,
    isGoldFrozen: false,
  };
}

export function createDefaultIbadah(date: string): IbadahRecord {
  return {
    date,
    fajrCompleted: false,
    dhuhrCompleted: false,
    asrCompleted: false,
    maghribCompleted: false,
    ishaCompleted: false,
    qadaRequired: 0,
    evaluated: false,
  };
}

export function countCompletedPrayers(record: IbadahRecord): number {
  return [
    record.fajrCompleted,
    record.dhuhrCompleted,
    record.asrCompleted,
    record.maghribCompleted,
    record.ishaCompleted,
  ].filter(Boolean).length;
}

export function countMissedPrayers(record: IbadahRecord): number {
  return 5 - countCompletedPrayers(record);
}

export function evaluatePastIbadahDays(
  stats: CharacterStats,
  ibadahByDate: Record<string, IbadahRecord>,
  todayDateStr: string,
): {
  stats: CharacterStats;
  ibadahByDate: Record<string, IbadahRecord>;
  newlyMissedTotal: number;
  evaluatedDates: string[];
} {
  let newlyMissedTotal = 0;
  const evaluatedDates: string[] = [];
  const nextByDate: Record<string, IbadahRecord> = { ...ibadahByDate };

  const pastDates = Object.keys(nextByDate)
    .filter((dateStr) => dateStr < todayDateStr)
    .sort();

  for (const dateStr of pastDates) {
    const record = nextByDate[dateStr];
    if (!record || record.evaluated) {
      continue;
    }
    const missed = countMissedPrayers(record);
    newlyMissedTotal += missed;
    evaluatedDates.push(dateStr);
    nextByDate[dateStr] = {
      ...record,
      qadaRequired: missed,
      evaluated: true,
    };
  }

  if (newlyMissedTotal === 0) {
    return {
      stats,
      ibadahByDate: nextByDate,
      newlyMissedTotal: 0,
      evaluatedDates,
    };
  }

  const nextDebt = stats.ibadahDebt + newlyMissedTotal;
  return {
    stats: {
      ...stats,
      ibadahDebt: nextDebt,
      isGoldFrozen: nextDebt > 0,
    },
    ibadahByDate: nextByDate,
    newlyMissedTotal,
    evaluatedDates,
  };
}

export function finalizeIbadahDay(
  stats: CharacterStats,
  ibadahByDate: Record<string, IbadahRecord>,
  dateStr: string,
): {
  stats: CharacterStats;
  ibadahByDate: Record<string, IbadahRecord>;
  notification: SystemNotification | null;
} {
  const existing = ibadahByDate[dateStr] ?? createDefaultIbadah(dateStr);
  if (existing.evaluated) {
    return { stats, ibadahByDate, notification: null };
  }

  const missed = countMissedPrayers(existing);
  const updatedRecord: IbadahRecord = {
    ...existing,
    qadaRequired: missed,
    evaluated: true,
  };
  const nextByDate: Record<string, IbadahRecord> = {
    ...ibadahByDate,
    [dateStr]: updatedRecord,
  };

  if (missed === 0) {
    return {
      stats,
      ibadahByDate: nextByDate,
      notification: {
        type: 'IBADAH_DAY_CLEARED',
        date: dateStr,
      },
    };
  }

  const nextDebt = stats.ibadahDebt + missed;
  return {
    stats: {
      ...stats,
      ibadahDebt: nextDebt,
      isGoldFrozen: true,
    },
    ibadahByDate: nextByDate,
    notification: {
      type: 'IBADAH_DEBT_ALERT',
      missedCount: missed,
      totalDebt: nextDebt,
      evaluatedDates: [dateStr],
    },
  };
}

function getIsoWeekKey(date: Date): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (copy.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  copy.setDate(copy.getDate() - day + 3);
  const firstThursday = new Date(copy.getFullYear(), 0, 4);
  const firstDay = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDay + 3);
  const weekNum =
    1 + Math.round((copy.getTime() - firstThursday.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return `${copy.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function getQuestPeriodKey(cadence: QuestCadence | undefined, nowMs: number): string {
  if (cadence === 'ONCE') return 'ONCE';
  const nowDate = new Date(nowMs);
  if (cadence === 'WEEKLY') return getIsoWeekKey(nowDate);
  return getLocalDateString(nowDate);
}

function shouldResetSingleQuest(quest: Quest, todayStr: string, currentWeekKey: string): boolean {
  if (quest.cadence === 'ONCE') return false;
  if (quest.lastCompletedTimestamp <= 0) return false;
  const completedDate = new Date(quest.lastCompletedTimestamp);
  if (quest.cadence === 'WEEKLY') {
    return getIsoWeekKey(completedDate) !== currentWeekKey;
  }
  return getLocalDateString(completedDate) !== todayStr;
}

export function needsDailyQuestReset(quests: Quest[], nowMs: number): boolean {
  const nowDate = new Date(nowMs);
  const todayStr = getLocalDateString(nowDate);
  const currentWeekKey = getIsoWeekKey(nowDate);
  return quests.some((quest) => shouldResetSingleQuest(quest, todayStr, currentWeekKey));
}

export function applyDailyQuestReset(quests: Quest[], nowMs: number): Quest[] {
  const nowDate = new Date(nowMs);
  const todayStr = getLocalDateString(nowDate);
  const currentWeekKey = getIsoWeekKey(nowDate);
  let changed = false;
  const next = quests.map((quest) => {
    if (!shouldResetSingleQuest(quest, todayStr, currentWeekKey)) {
      return quest;
    }
    changed = true;
    return {
      ...quest,
      currentValue: 0,
      isCompleted: false,
    };
  });
  return changed ? next : quests;
}

export function awardCustomRewards(
  currentStats: CharacterStats,
  reward: {
    xpReward: number;
    goldReward: number;
    statIncrease: number;
    stat: StatType;
    questName: string;
  },
): { stats: CharacterStats; notification: SystemNotification } {
  let newXp = currentStats.xp + reward.xpReward;
  let newLevel = currentStats.level;
  let leveledUp = false;

  let xpNeeded = getXpRequiredForLevel(newLevel);
  while (newXp >= xpNeeded) {
    newXp -= xpNeeded;
    newLevel += 1;
    leveledUp = true;
    xpNeeded = getXpRequiredForLevel(newLevel);
  }

  const overallBonus = leveledUp ? newLevel - currentStats.level : 0;

  const updatedStats: CharacterStats = {
    ...currentStats,
    level: newLevel,
    xp: newXp,
    gold: currentStats.gold + reward.goldReward,
    str:
      currentStats.str +
      (reward.stat === StatType.STR ? reward.statIncrease : 0) +
      overallBonus,
    vit:
      currentStats.vit +
      (reward.stat === StatType.VIT ? reward.statIncrease : 0) +
      overallBonus,
    agi:
      currentStats.agi +
      (reward.stat === StatType.AGI ? reward.statIncrease : 0) +
      overallBonus,
    intel:
      currentStats.intel +
      (reward.stat === StatType.INT ? reward.statIncrease : 0) +
      overallBonus,
    sen:
      currentStats.sen +
      (reward.stat === StatType.SEN ? reward.statIncrease : 0) +
      overallBonus,
  };

  const notification: SystemNotification = leveledUp
    ? {
        type: 'LEVEL_UP',
        oldLevel: currentStats.level,
        newLevel,
        rank: getHunterRank(newLevel),
      }
    : {
        type: 'QUEST_COMPLETED',
        questName: reward.questName,
        xp: reward.xpReward,
        gold: reward.goldReward,
        statType: reward.stat,
        statIncrease: reward.statIncrease,
      };

  return { stats: updatedStats, notification };
}

export function awardQuestRewards(
  currentStats: CharacterStats,
  difficulty: QuestDifficulty,
  stat: StatType,
  questName: string,
): { stats: CharacterStats; notification: SystemNotification } {
  const scheme = SYSTEM_CONFIG.DIFFICULTY_REWARDS[difficulty];
  return awardCustomRewards(currentStats, {
    xpReward: scheme.xpReward,
    goldReward: scheme.goldReward,
    statIncrease: scheme.statIncrease,
    stat,
    questName,
  });
}

export function completeCheckboxQuest(
  stats: CharacterStats,
  quests: Quest[],
  questId: number,
  nowMs: number,
): { stats: CharacterStats; quests: Quest[]; notification: SystemNotification | null } {
  const targetQuest = quests.find((q) => q.id === questId);
  if (!targetQuest || targetQuest.isCompleted) {
    return { stats, quests, notification: null };
  }

  const periodKey = getQuestPeriodKey(targetQuest.cadence, nowMs);
  const alreadyClaimedThisPeriod = targetQuest.rewardClaimedPeriod === periodKey;

  const updatedQuests = quests.map((q) =>
    q.id === questId
      ? {
          ...q,
          currentValue: q.targetValue,
          isCompleted: true,
          lastCompletedTimestamp: nowMs,
          rewardClaimedPeriod: periodKey,
        }
      : q,
  );

  if (alreadyClaimedThisPeriod) {
    return { stats, quests: updatedQuests, notification: null };
  }

  const rewardResult = awardQuestRewards(
    stats,
    targetQuest.difficulty,
    targetQuest.associatedStat,
    targetQuest.name,
  );

  return {
    stats: rewardResult.stats,
    quests: updatedQuests,
    notification: rewardResult.notification,
  };
}

export function incrementCounterQuest(
  stats: CharacterStats,
  quests: Quest[],
  questId: number,
  delta: number,
  nowMs: number,
): { stats: CharacterStats; quests: Quest[]; notification: SystemNotification | null } {
  const targetQuest = quests.find((q) => q.id === questId);
  if (!targetQuest || targetQuest.isCompleted) {
    return { stats, quests, notification: null };
  }

  const newValue = Math.max(0, Math.min(targetQuest.targetValue, targetQuest.currentValue + delta));
  const isNowCompleted = newValue >= targetQuest.targetValue;
  const periodKey = getQuestPeriodKey(targetQuest.cadence, nowMs);
  const alreadyClaimedThisPeriod = targetQuest.rewardClaimedPeriod === periodKey;

  const updatedQuests = quests.map((q) =>
    q.id === questId
      ? {
          ...q,
          currentValue: newValue,
          isCompleted: isNowCompleted,
          lastCompletedTimestamp: isNowCompleted ? nowMs : q.lastCompletedTimestamp,
          rewardClaimedPeriod: isNowCompleted ? periodKey : q.rewardClaimedPeriod,
        }
      : q,
  );

  if (!isNowCompleted || alreadyClaimedThisPeriod) {
    return { stats, quests: updatedQuests, notification: null };
  }

  const rewardResult = awardQuestRewards(
    stats,
    targetQuest.difficulty,
    targetQuest.associatedStat,
    targetQuest.name,
  );

  return {
    stats: rewardResult.stats,
    quests: updatedQuests,
    notification: rewardResult.notification,
  };
}

export function reopenQuestAction(quests: Quest[], questId: number): Quest[] {
  return quests.map((q) =>
    q.id === questId
      ? {
          ...q,
          isCompleted: false,
          currentValue: 0,
        }
      : q,
  );
}

export function editQuestAction(
  quests: Quest[],
  questId: number,
  patch: {
    name: string;
    difficulty: QuestDifficulty;
    isCounter: boolean;
    targetValue: number;
    associatedStat: StatType;
    cadence: QuestCadence;
    dueDate?: string | null;
    projectId?: string | null;
  },
): Quest[] {
  const cleanName = patch.name.trim();
  if (!cleanName) return quests;
  const safeTarget = patch.isCounter ? Math.max(1, Math.round(patch.targetValue)) : 1;

  return quests.map((q) => {
    if (q.id !== questId) return q;
    const clampedCurrent = Math.min(q.currentValue, safeTarget);
    const stillCompleted = q.isCompleted && clampedCurrent >= safeTarget;
    return {
      ...q,
      name: cleanName,
      difficulty: patch.difficulty,
      isCounter: patch.isCounter,
      targetValue: safeTarget,
      currentValue: stillCompleted ? safeTarget : clampedCurrent,
      isCompleted: stillCompleted,
      associatedStat: patch.associatedStat,
      cadence: patch.cadence,
      dueDate: patch.dueDate !== undefined ? patch.dueDate : q.dueDate ?? null,
      projectId: patch.projectId !== undefined ? patch.projectId : q.projectId ?? null,
    };
  });
}

export function clearCompletedOneTimeQuests(quests: Quest[]): Quest[] {
  return quests.filter((q) => !(q.cadence === 'ONCE' && q.isCompleted));
}

export function togglePrayerInRecord(record: IbadahRecord, prayerName: PrayerName): IbadahRecord {
  if (record.evaluated) {
    return record;
  }
  switch (prayerName) {
    case 'Fajr':
      return { ...record, fajrCompleted: !record.fajrCompleted };
    case 'Dhuhr':
      return { ...record, dhuhrCompleted: !record.dhuhrCompleted };
    case 'Asr':
      return { ...record, asrCompleted: !record.asrCompleted };
    case 'Maghrib':
      return { ...record, maghribCompleted: !record.maghribCompleted };
    case 'Isha':
      return { ...record, ishaCompleted: !record.ishaCompleted };
  }
}

export function completeQadaDebt(stats: CharacterStats): CharacterStats {
  if (stats.ibadahDebt <= 0) {
    return stats;
  }
  const newDebt = stats.ibadahDebt - 1;
  return {
    ...stats,
    ibadahDebt: newDebt,
    isGoldFrozen: newDebt > 0,
  };
}

export function purchaseRewardAction(
  stats: CharacterStats,
  rewards: Reward[],
  rewardId: number,
  discountPercent: number = 0,
): { stats: CharacterStats; rewards: Reward[]; notification: SystemNotification | null } {
  const reward = rewards.find((r) => r.id === rewardId);
  if (!reward || stats.isGoldFrozen || stats.gold < 0) {
    return { stats, rewards, notification: null };
  }

  const clampedDiscount = Math.max(0, Math.min(40, discountPercent));
  const effectiveCost = Math.max(1, Math.round(reward.goldCost * (1 - clampedDiscount / 100)));

  if (stats.gold < effectiveCost) {
    return { stats, rewards, notification: null };
  }

  const updatedStats: CharacterStats = {
    ...stats,
    gold: stats.gold - effectiveCost,
  };

  const updatedRewards = rewards.map((r) =>
    r.id === rewardId ? { ...r, purchaseCount: r.purchaseCount + 1 } : r,
  );

  return {
    stats: updatedStats,
    rewards: updatedRewards,
    notification: {
      type: 'REWARD_PURCHASED',
      rewardName: reward.name,
      cost: effectiveCost,
    },
  };
}
