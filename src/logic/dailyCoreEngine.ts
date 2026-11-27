import {
  CalisthenicsDay,
  CalisthenicsExercise,
  CharacterStats,
  DailyCoreRecord,
  HunterProfile,
  RaidBailoutEntry,
  SkyCondition,
  StatType,
  StepProgressionState,
  SystemNotification,
} from '../types/system';
import {
  BLUEPRINT_DEFAULTS,
  computeHydrationPlan,
  formatMinutesTo12Hour,
  parseTimeToMinutes,
} from './profileEngine';
import { SYSTEM_CONFIG, awardCustomRewards } from './systemEngine';

export const DAILY_CORE_CONSTANTS = {
  SUNLIGHT_MINUTES: {
    CLEAR: 10,
    CLOUDY: 20,
    OVERCAST: 30,
  } as Record<SkyCondition, number>,
  CAFFEINE_BUFFER_MINUTES: 90,
  DEEP_RAID_MINUTES: 90,
  DEEP_RAID_MINUTES_PER_GOLD: 5,
  BAILOUT_COUNTDOWN_SECONDS: 10,
  SEDENTARY_NUDGE_MINUTES: 120,
  PC_LOCKOUT_COUNTDOWN_SECONDS: 60,
  STEP_CHUNKS: {
    MORNING_WALK: 700, // 5-min post-workout
    FOCUS_RESET: 300, // 3-min break between 90-min blocks
    FAMILY_WALK: 2000, // 15-min post-dinner
    HOUSEHOLD: 500, // natural movement
  },
  STEP_INCREMENT: BLUEPRINT_DEFAULTS.STEP_LEVEL_UP_INCREMENT, // 500
  STEP_STREAK_REQUIRED: BLUEPRINT_DEFAULTS.STEP_STREAK_DAYS_FOR_LEVEL_UP, // 3
  STEP_CEILING: BLUEPRINT_DEFAULTS.OPTIMAL_STEP_BASELINE, // 8000
  DAILY_QUEST_GOLD: 10, // [E1] +10 G per Daily Quest
  DAILY_QUEST_XP: 15,
  DAILY_QUEST_STAT: 1,
  DEEP_RAID_XP: 35,
  DEEP_RAID_STAT: 2,
} as const;

export const SKY_CONDITION_LABELS: Record<SkyCondition, string> = {
  CLEAR: 'Clear Sky (10 min)',
  CLOUDY: 'Cloudy (20 min)',
  OVERCAST: 'Heavy Overcast (30 min)',
};

export function createDefaultStepProgression(
  startingBaseline: number = BLUEPRINT_DEFAULTS.STARTING_STEP_BASELINE,
): StepProgressionState {
  const safeBaseline =
    Number.isFinite(startingBaseline) && startingBaseline >= 500
      ? Math.round(startingBaseline)
      : BLUEPRINT_DEFAULTS.STARTING_STEP_BASELINE;
  return {
    currentTargetSteps: safeBaseline,
    consecutiveCompletions: 0,
    lastCompletedDate: null,
    totalLevelUps: 0,
  };
}

export function createDefaultDailyCoreRecord(
  date: string,
  calisthenicsDay: CalisthenicsDay = 'A',
  targetSteps: number = BLUEPRINT_DEFAULTS.STARTING_STEP_BASELINE,
  nowMs: number = Date.now(),
): DailyCoreRecord {
  return {
    date,
    c1Completed: false,
    c1SkyCondition: 'CLEAR',
    c2Completed: false,
    c2WaterMl: 0,
    c2MineralSaltAdded: false,
    c3Completed: false,
    c3CaffeineEarlyLogged: false,
    c3CaffeineLogTime: null,
    p1Completed: false,
    p1Day: calisthenicsDay,
    p2Completed: false,
    p2Steps: 0,
    p2TargetSteps: targetSteps,
    p2LastMovementAt: nowMs,
    f1Completed: false,
    f1FocusedMinutes: 0,
    f1GoldMinted: 0,
    f2Completed: false,
    r1Completed: false,
    r1AmberModeActive: false,
    r2Completed: false,
    r2LoggedSleepHours: null,
    r3Completed: false,
    r3GrayscaleActive: false,
    r3PcShutdownVerified: false,
  };
}

export function getSunlightTargetMinutes(sky: SkyCondition): number {
  return DAILY_CORE_CONSTANTS.SUNLIGHT_MINUTES[sky];
}

export function getCalisthenicsRoutine(
  day: CalisthenicsDay,
  strStat: number,
): CalisthenicsExercise[] {
  const strBonus = Math.max(0, Math.floor(strStat) - SYSTEM_CONFIG.STARTING_STAT_VAL);

  if (day === 'A') {
    return [
      {
        id: 'air-squats',
        name: 'Air Squats',
        sets: 3,
        targetAmount: 15 + strBonus,
        unit: 'reps',
        focusNote: 'Lower-body blood flow & hip joint mobility',
      },
      {
        id: 'pushups',
        name: 'Pushups',
        sets: 3,
        targetAmount: 10 + strBonus,
        unit: 'reps',
        focusNote: 'Upper-body push & full-body stabilization',
      },
      {
        id: 'glute-bridges',
        name: 'Glute Bridges',
        sets: 3,
        targetAmount: 15 + strBonus,
        unit: 'reps',
        focusNote: 'Targets Gluteal Amnesia from desk sitting & protects lower back',
      },
    ];
  }

  return [
    {
      id: 'plank-hold',
      name: 'Plank Hold',
      sets: 3,
      targetAmount: 45 + strBonus,
      unit: 'sec',
      focusNote: 'Deep isometric core stability for long desk sessions',
    },
    {
      id: 'cat-cow',
      name: 'Cat-Cow Stretch',
      sets: 3,
      targetAmount: 10 + strBonus,
      unit: 'reps',
      focusNote: 'Thoracic & lumbar spine mobilization after 5h sleep',
    },
    {
      id: 'bird-dogs',
      name: 'Bird-Dogs',
      sets: 3,
      targetAmount: 10 + strBonus,
      unit: 'reps',
      focusNote: 'Contralateral posterior chain activation for lower back protection',
    },
  ];
}

export function getCaffeineBufferStatus(
  bedtime24: string,
  sleepHours: number,
  now: Date = new Date(),
): {
  isBufferActive: boolean;
  remainingSeconds: number;
  wakeUpLabel: string;
  unlockLabel: string;
} {
  const bedtimeMinutes = parseTimeToMinutes(bedtime24);
  const wakeUpMinutes = (bedtimeMinutes + Math.round(sleepHours * 60)) % 1440;
  const unlockMinutes = (wakeUpMinutes + DAILY_CORE_CONSTANTS.CAFFEINE_BUFFER_MINUTES) % 1440;

  const nowMinutesFloat =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;

  let isBufferActive = false;
  let remainingMinutesFloat = 0;

  if (wakeUpMinutes < unlockMinutes) {
    if (nowMinutesFloat >= wakeUpMinutes && nowMinutesFloat < unlockMinutes) {
      isBufferActive = true;
      remainingMinutesFloat = unlockMinutes - nowMinutesFloat;
    }
  } else {
    // Wraps past midnight
    if (nowMinutesFloat >= wakeUpMinutes) {
      isBufferActive = true;
      remainingMinutesFloat = 1440 - nowMinutesFloat + unlockMinutes;
    } else if (nowMinutesFloat < unlockMinutes) {
      isBufferActive = true;
      remainingMinutesFloat = unlockMinutes - nowMinutesFloat;
    }
  }

  return {
    isBufferActive,
    remainingSeconds: Math.max(0, Math.ceil(remainingMinutesFloat * 60)),
    wakeUpLabel: formatMinutesTo12Hour(wakeUpMinutes),
    unlockLabel: formatMinutesTo12Hour(unlockMinutes),
  };
}

export function calculateDeepRaidGold(focusedMinutes: number): number {
  if (!Number.isFinite(focusedMinutes) || focusedMinutes <= 0) {
    return 0;
  }
  return Math.floor(focusedMinutes / DAILY_CORE_CONSTANTS.DEEP_RAID_MINUTES_PER_GOLD);
}

export function isSedentaryAlertActive(
  lastMovementAt: number,
  nowMs: number = Date.now(),
): { isStagnant: boolean; minutesStationary: number } {
  const elapsedMs = Math.max(0, nowMs - lastMovementAt);
  const minutesStationary = Math.floor(elapsedMs / 60000);
  return {
    isStagnant: minutesStationary >= DAILY_CORE_CONSTANTS.SEDENTARY_NUDGE_MINUTES,
    minutesStationary,
  };
}

export function countCompletedCoreQuests(record: DailyCoreRecord): number {
  return [
    record.c1Completed,
    record.c2Completed,
    record.c3Completed,
    record.p1Completed,
    record.p2Completed,
    record.f1Completed,
    record.f2Completed,
    record.r1Completed,
    record.r2Completed,
    record.r3Completed,
  ].filter(Boolean).length;
}

export function isPreviousCalendarDay(prevDateStr: string, currentDateStr: string): boolean {
  const prevMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(prevDateStr);
  const currMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(currentDateStr);
  if (!prevMatch || !currMatch) return false;

  const prevUtc = Date.UTC(Number(prevMatch[1]), Number(prevMatch[2]) - 1, Number(prevMatch[3]));
  const currUtc = Date.UTC(Number(currMatch[1]), Number(currMatch[2]) - 1, Number(currMatch[3]));
  return currUtc - prevUtc === 86400000;
}

export function completeSunlightQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
): { stats: CharacterStats; record: DailyCoreRecord; notification: SystemNotification | null } {
  if (record.c1Completed) {
    return { stats, record, notification: null };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.VIT,
    questName: `[C1] Morning Sunlight (${getSunlightTargetMinutes(record.c1SkyCondition)}m)`,
  });
  return {
    stats: reward.stats,
    record: { ...record, c1Completed: true },
    notification: reward.notification,
  };
}

export function logHydrationAction(
  stats: CharacterStats,
  record: DailyCoreRecord,
  profile: HunterProfile,
  deltaMl: number,
  markMineralSalt?: boolean,
): { stats: CharacterStats; record: DailyCoreRecord; notification: SystemNotification | null } {
  const hydration = computeHydrationPlan(profile.weightKg);
  const nextWaterMl = Math.max(0, record.c2WaterMl + Math.round(deltaMl));
  const nextSalt =
    markMineralSalt !== undefined ? markMineralSalt : record.c2MineralSaltAdded;

  const baseRecord: DailyCoreRecord = {
    ...record,
    c2WaterMl: nextWaterMl,
    c2MineralSaltAdded: nextSalt,
  };

  if (record.c2Completed) {
    return { stats, record: baseRecord, notification: null };
  }

  if (nextWaterMl >= hydration.morningTargetMl && nextSalt) {
    const reward = awardCustomRewards(stats, {
      xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
      goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
      statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
      stat: StatType.VIT,
      questName: `[C2] Morning Hydration (${hydration.morningTargetMl}ml + Salt)`,
    });
    return {
      stats: reward.stats,
      record: { ...baseRecord, c2Completed: true },
      notification: reward.notification,
    };
  }

  return { stats, record: baseRecord, notification: null };
}

export function logEarlyCaffeineAction(
  record: DailyCoreRecord,
  timeLabel: string,
): DailyCoreRecord {
  return {
    ...record,
    c3CaffeineEarlyLogged: true,
    c3CaffeineLogTime: timeLabel,
  };
}

export function completeCaffeineBufferQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
): { stats: CharacterStats; record: DailyCoreRecord; notification: SystemNotification | null } {
  if (record.c3Completed || record.c3CaffeineEarlyLogged) {
    return { stats, record, notification: null };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.SEN,
    questName: '[C3] 90-Min Caffeine Buffer Cleared',
  });
  return {
    stats: reward.stats,
    record: { ...record, c3Completed: true },
    notification: reward.notification,
  };
}

export function completeCalisthenicsQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  nextDay: CalisthenicsDay;
  notification: SystemNotification | null;
} {
  if (record.p1Completed) {
    return {
      stats,
      record,
      nextDay: record.p1Day === 'A' ? 'B' : 'A',
      notification: null,
    };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.STR,
    questName: `[P1] Calisthenics Day ${record.p1Day}`,
  });
  return {
    stats: reward.stats,
    record: { ...record, p1Completed: true },
    nextDay: record.p1Day === 'A' ? 'B' : 'A',
    notification: reward.notification,
  };
}

export function logStepsAction(
  stats: CharacterStats,
  record: DailyCoreRecord,
  progression: StepProgressionState,
  deltaSteps: number,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  stepProgression: StepProgressionState;
  notification: SystemNotification | null;
} {
  const safeDelta = Math.max(0, Math.round(deltaSteps));
  const nextSteps = record.p2Steps + safeDelta;
  const baseRecord: DailyCoreRecord = {
    ...record,
    p2Steps: nextSteps,
    p2LastMovementAt: safeDelta > 0 ? nowMs : record.p2LastMovementAt,
  };

  if (record.p2Completed || nextSteps < record.p2TargetSteps) {
    return {
      stats,
      record: baseRecord,
      stepProgression: progression,
      notification: null,
    };
  }

  // First completion of today's step baseline
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.AGI,
    questName: `[P2] Step Baseline (${record.p2TargetSteps.toLocaleString()} steps)`,
  });

  const isConsecutive =
    progression.lastCompletedDate !== null &&
    isPreviousCalendarDay(progression.lastCompletedDate, record.date);

  const nextStreak =
    progression.lastCompletedDate === record.date
      ? progression.consecutiveCompletions
      : isConsecutive
        ? progression.consecutiveCompletions + 1
        : 1;

  let nextTarget = progression.currentTargetSteps;
  let finalStreak = nextStreak;
  let totalLevelUps = progression.totalLevelUps;
  let notification: SystemNotification = reward.notification;

  if (
    nextStreak >= DAILY_CORE_CONSTANTS.STEP_STREAK_REQUIRED &&
    progression.currentTargetSteps < DAILY_CORE_CONSTANTS.STEP_CEILING
  ) {
    const oldTarget = progression.currentTargetSteps;
    nextTarget = Math.min(
      DAILY_CORE_CONSTANTS.STEP_CEILING,
      progression.currentTargetSteps + DAILY_CORE_CONSTANTS.STEP_INCREMENT,
    );
    finalStreak = 0;
    totalLevelUps += 1;
    notification = {
      type: 'STEP_LEVEL_UP',
      oldTarget,
      newTarget: nextTarget,
    };
  }

  return {
    stats: reward.stats,
    record: { ...baseRecord, p2Completed: true },
    stepProgression: {
      currentTargetSteps: nextTarget,
      consecutiveCompletions: finalStreak,
      lastCompletedDate: record.date,
      totalLevelUps,
    },
    notification,
  };
}

export function completeDeepRaidQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
  focusedMinutes: number = DAILY_CORE_CONSTANTS.DEEP_RAID_MINUTES,
  intMultiplier: number = 1,
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  notification: SystemNotification | null;
} {
  const safeMinutes = Math.max(0, Math.round(focusedMinutes));
  const safeMultiplier = Number.isFinite(intMultiplier) && intMultiplier >= 1 ? intMultiplier : 1;
  const baseFocusGold = calculateDeepRaidGold(safeMinutes);
  const focusGold = Math.round(baseFocusGold * safeMultiplier);

  if (record.f1Completed) {
    // Allow additional deep raids to mint focus gold (+1 G / 5m * INT perk) without double-claiming F1 quest bonus
    if (focusGold <= 0) {
      return { stats, record, notification: null };
    }
    const bonusXp = Math.round(Math.max(5, Math.round(safeMinutes / 3)) * safeMultiplier);
    const bonusReward = awardCustomRewards(stats, {
      xpReward: bonusXp,
      goldReward: focusGold,
      statIncrease: 1,
      stat: StatType.INT,
      questName: `[F1] Bonus Deep Raid (${safeMinutes}m • ${safeMultiplier}x INT)`,
    });
    return {
      stats: bonusReward.stats,
      record: {
        ...record,
        f1FocusedMinutes: record.f1FocusedMinutes + safeMinutes,
        f1GoldMinted: record.f1GoldMinted + focusGold,
      },
      notification: bonusReward.notification,
    };
  }

  const totalGold = DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD + focusGold;
  const totalXp = Math.round(DAILY_CORE_CONSTANTS.DEEP_RAID_XP * safeMultiplier);
  const reward = awardCustomRewards(stats, {
    xpReward: totalXp,
    goldReward: totalGold,
    statIncrease: DAILY_CORE_CONSTANTS.DEEP_RAID_STAT,
    stat: StatType.INT,
    questName:
      safeMultiplier > 1
        ? `[F1] Deep Raid Complete (${safeMinutes}m • ${safeMultiplier}x INT)`
        : `[F1] Deep Raid Complete (${safeMinutes}m)`,
  });

  return {
    stats: reward.stats,
    record: {
      ...record,
      f1Completed: true,
      f1FocusedMinutes: record.f1FocusedMinutes + safeMinutes,
      f1GoldMinted: record.f1GoldMinted + focusGold,
    },
    notification: reward.notification,
  };
}

export function recordRaidBailout(
  bailouts: RaidBailoutEntry[],
  date: string,
  elapsedMinutes: number,
  reason: string,
  nowMs: number = Date.now(),
): RaidBailoutEntry[] {
  const nextId = bailouts.reduce((max, b) => Math.max(max, b.id), 0) + 1;
  return [
    {
      id: nextId,
      date,
      timestamp: nowMs,
      elapsedMinutes: Math.max(0, Math.round(elapsedMinutes)),
      reason: reason.trim(),
    },
    ...bailouts,
  ];
}

export function completeMorningBootQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  notification: SystemNotification | null;
} {
  if (record.f2Completed) {
    return { stats, record, notification: null };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.SEN,
    questName: '[F2] Morning Boot Synchronized',
  });
  return {
    stats: reward.stats,
    record: { ...record, f2Completed: true },
    notification:
      reward.notification.type === 'LEVEL_UP'
        ? reward.notification
        : { type: 'MORNING_BOOT_COMPLETE' },
  };
}

export function completeWarmLightQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  notification: SystemNotification | null;
} {
  if (record.r1Completed) {
    return { stats, record, notification: null };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.VIT,
    questName: '[R1] Warm Light Transition (-90m)',
  });
  return {
    stats: reward.stats,
    record: { ...record, r1Completed: true, r1AmberModeActive: true },
    notification: reward.notification,
  };
}

export function completeSleepWindowQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
  sleepHours: number,
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  notification: SystemNotification | null;
} {
  const safeHours = Number.isFinite(sleepHours) && sleepHours > 0 ? Math.round(sleepHours * 10) / 10 : 5;
  if (record.r2Completed) {
    return {
      stats,
      record: { ...record, r2LoggedSleepHours: safeHours },
      notification: null,
    };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.VIT,
    questName: `[R2] Sleep Window (${safeHours}h Logged)`,
  });
  return {
    stats: reward.stats,
    record: { ...record, r2Completed: true, r2LoggedSleepHours: safeHours },
    notification: reward.notification,
  };
}

export function completeShutdownCurfewQuest(
  stats: CharacterStats,
  record: DailyCoreRecord,
): {
  stats: CharacterStats;
  record: DailyCoreRecord;
  notification: SystemNotification | null;
} {
  if (record.r3Completed) {
    return { stats, record, notification: null };
  }
  const reward = awardCustomRewards(stats, {
    xpReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_XP,
    goldReward: DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD,
    statIncrease: DAILY_CORE_CONSTANTS.DAILY_QUEST_STAT,
    stat: StatType.SEN,
    questName: '[R3] PC & Phone Shutdown Curfew (-45m)',
  });
  return {
    stats: reward.stats,
    record: {
      ...record,
      r3Completed: true,
      r3PcShutdownVerified: true,
      r3GrayscaleActive: true,
    },
    notification: reward.notification,
  };
}
