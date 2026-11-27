import {
  ActivityLevel,
  ClimateType,
  ComputedHydration,
  ComputedSchedule,
  HunterProfile,
} from '../types/system';

export const BLUEPRINT_DEFAULTS = {
  HUNTER_NAME: 'HUNTER (YOU)',
  WEIGHT_KG: 70,
  HYDRATION_ML_PER_KG: 35,
  MORNING_HYDRATION_RATIO: 0.2,
  ACTIVITY_LEVEL: 'MODERATE' as ActivityLevel,
  CLIMATE: 'HOT_HUMID' as ClimateType,
  BEDTIME: '23:00', // 11:00 PM
  SLEEP_HOURS: 5, // 11:00 PM -> 4:00 AM
  CAFFEINE_BUFFER_MINUTES: 90,
  MORNING_BOOT_HOURS: 2,
  PENALTY_MORNING_BOOT_HOURS: 3,
  WARM_LIGHT_BEFORE_BED_MINUTES: 90, // 9:30 PM
  SHUTDOWN_CURFEW_BEFORE_BED_MINUTES: 45, // 10:15 PM
  PC_LOCKOUT_AFTER_CURFEW_MINUTES: 1, // 10:16 PM
  STARTING_STEP_BASELINE: 5000,
  OPTIMAL_STEP_BASELINE: 8000,
  STEP_LEVEL_UP_INCREMENT: 500,
  STEP_STREAK_DAYS_FOR_LEVEL_UP: 3,
} as const;

export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, string> = {
  SEDENTARY: 'Sedentary (Desk / Freelance)',
  MODERATE: 'Moderate (Daily Calisthenics + Walks)',
  HIGH: 'High (Heavy Training / Active)',
};

export const CLIMATE_LABELS: Record<ClimateType, string> = {
  TEMPERATE: 'Temperate',
  WARM: 'Warm',
  HOT_HUMID: 'Hot & Humid (Bangladesh)',
};

export function createDefaultProfile(): HunterProfile {
  return {
    hunterName: BLUEPRINT_DEFAULTS.HUNTER_NAME,
    weightKg: BLUEPRINT_DEFAULTS.WEIGHT_KG,
    activityLevel: BLUEPRINT_DEFAULTS.ACTIVITY_LEVEL,
    climate: BLUEPRINT_DEFAULTS.CLIMATE,
    bedtime: BLUEPRINT_DEFAULTS.BEDTIME,
    sleepHours: BLUEPRINT_DEFAULTS.SLEEP_HOURS,
    startingStepBaseline: BLUEPRINT_DEFAULTS.STARTING_STEP_BASELINE,
    emergencyContacts: [],
    onboardingCompleted: false,
  };
}

export function computeHydrationPlan(weightKg: number): ComputedHydration {
  const safeWeight = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : BLUEPRINT_DEFAULTS.WEIGHT_KG;
  const dailyTotalMl = Math.round(safeWeight * BLUEPRINT_DEFAULTS.HYDRATION_ML_PER_KG);
  const morningTargetMl = Math.round(dailyTotalMl * BLUEPRINT_DEFAULTS.MORNING_HYDRATION_RATIO);
  return {
    dailyTotalMl,
    morningTargetMl,
    baseMl: dailyTotalMl,
    activityBonusMl: 0,
    climateBonusMl: 0,
  };
}

export function computeAdjustedHydrationPlan(
  weightKg: number,
  activityLevel: ActivityLevel = BLUEPRINT_DEFAULTS.ACTIVITY_LEVEL,
  climate: ClimateType = BLUEPRINT_DEFAULTS.CLIMATE,
): ComputedHydration {
  const base = computeHydrationPlan(weightKg);
  const activityBonusMl =
    activityLevel === 'HIGH' ? 500 : activityLevel === 'MODERATE' ? 200 : 0;
  const climateBonusMl =
    climate === 'HOT_HUMID' ? 350 : climate === 'WARM' ? 150 : 0;
  const dailyTotalMl = base.dailyTotalMl + activityBonusMl + climateBonusMl;
  const morningTargetMl = Math.round(dailyTotalMl * BLUEPRINT_DEFAULTS.MORNING_HYDRATION_RATIO);
  return {
    dailyTotalMl,
    morningTargetMl,
    baseMl: base.dailyTotalMl,
    activityBonusMl,
    climateBonusMl,
  };
}

export function parseTimeToMinutes(time24: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) {
    return 23 * 60;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return 23 * 60;
  }
  return hours * 60 + minutes;
}

export function formatMinutesTo12Hour(rawMinutes: number): string {
  const normalized = ((Math.round(rawMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

export function computeBiologicalSchedule(
  bedtime24: string,
  sleepHours: number,
  isPenaltyMode: boolean = false,
): ComputedSchedule {
  const bedtimeMinutes = parseTimeToMinutes(bedtime24);
  const safeSleepHours =
    Number.isFinite(sleepHours) && sleepHours >= 3 && sleepHours <= 12
      ? sleepHours
      : BLUEPRINT_DEFAULTS.SLEEP_HOURS;

  const wakeUpMinutes = bedtimeMinutes + safeSleepHours * 60;
  const morningBootHours = isPenaltyMode
    ? BLUEPRINT_DEFAULTS.PENALTY_MORNING_BOOT_HOURS
    : BLUEPRINT_DEFAULTS.MORNING_BOOT_HOURS;

  const warmLightMinutes = bedtimeMinutes - BLUEPRINT_DEFAULTS.WARM_LIGHT_BEFORE_BED_MINUTES;
  const curfewMinutes = bedtimeMinutes - BLUEPRINT_DEFAULTS.SHUTDOWN_CURFEW_BEFORE_BED_MINUTES;
  const pcLockoutMinutes = curfewMinutes + BLUEPRINT_DEFAULTS.PC_LOCKOUT_AFTER_CURFEW_MINUTES;
  const caffeineUnlockMinutes = wakeUpMinutes + BLUEPRINT_DEFAULTS.CAFFEINE_BUFFER_MINUTES;
  const morningBootEndMinutes = wakeUpMinutes + morningBootHours * 60;

  return {
    bedtime: formatMinutesTo12Hour(bedtimeMinutes),
    warmLightStart: formatMinutesTo12Hour(warmLightMinutes),
    shutdownCurfew: formatMinutesTo12Hour(curfewMinutes),
    pcLockout: formatMinutesTo12Hour(pcLockoutMinutes),
    wakeUp: formatMinutesTo12Hour(wakeUpMinutes),
    caffeineUnlock: formatMinutesTo12Hour(caffeineUnlockMinutes),
    morningBootEnd: formatMinutesTo12Hour(morningBootEndMinutes),
    morningBootHours,
  };
}

export function validateProfileDraft(draft: {
  hunterName: string;
  weightKg: number;
  sleepHours: number;
  startingStepBaseline: number;
  bedtime: string;
}): string | null {
  if (draft.hunterName.trim().length === 0) {
    return 'Hunter Name is required.';
  }
  if (!Number.isFinite(draft.weightKg) || draft.weightKg < 25 || draft.weightKg > 250) {
    return 'Weight must be between 25 kg and 250 kg.';
  }
  if (!Number.isFinite(draft.sleepHours) || draft.sleepHours < 3 || draft.sleepHours > 12) {
    return 'Sleep duration must be between 3 and 12 hours.';
  }
  if (!/^\d{1,2}:\d{2}$/.test(draft.bedtime.trim())) {
    return 'Bedtime must be a valid time (HH:MM).';
  }
  if (
    !Number.isFinite(draft.startingStepBaseline) ||
    draft.startingStepBaseline < 500 ||
    draft.startingStepBaseline > 30000
  ) {
    return 'Starting step baseline must be between 500 and 30,000.';
  }
  return null;
}
