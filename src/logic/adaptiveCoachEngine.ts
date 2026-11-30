import {
  AdaptiveCoachState,
  DailyCoachPlan,
  DailyCoreRecord,
  EnergyMode,
  PrimaryMissionConfig,
  SpiralActionTaken,
  SpiralLogEntry,
  SpiralTrigger,
  WelcomeBackState,
} from '../types/system';

export const SPIRAL_TRIGGER_LABELS: Record<SpiralTrigger, string> = {
  OVERWHELMED: 'Feeling Overwhelmed',
  BORED_SCROLL: 'Small Gap / Boredom Scroll',
  ARGUMENT_STRESS: 'Home / Relationship Stress',
  MONEY_WORRY: 'Money Pressure',
  NO_PLAN: 'No Clear Next Step',
  EXHAUSTED: 'Post-Office Exhaustion',
};

export const MORNING_STEP_SUGGESTIONS: readonly string[] = [
  'Find 5 SaaS/agency prospects & send personalized Reddit service DMs',
  'Follow up with yesterday’s warm leads & send 3 new outreach messages',
  'Draft 3 sample value-first Reddit posts to show prospects as proof',
  'Audit 10 subreddits in client niches & message 5 founders',
] as const;

export const DEFAULT_MORNING_STEP =
  'Find 5 target prospects & send Reddit posting service outreach before 9 AM';

export function createDefaultPrimaryMission(): PrimaryMissionConfig {
  return {
    title: 'Reddit Posting Service — Client Acquisition',
    dailyOutreachTarget: 5,
    metricLabel: 'Client Outreach',
    metricActionLabel: 'Sent',
    wakeTarget24: '06:00',
    bedCutoff24: '00:30',
    officeWindowLabel: '10:00 AM – 6:00 PM · Grameenphone Center',
  };
}

export function getMissionMetricLabel(mission: PrimaryMissionConfig): string {
  const label = mission.metricLabel?.trim();
  return label && label.length > 0 ? label : 'Client Outreach';
}

export function getMissionMetricActionLabel(mission: PrimaryMissionConfig): string {
  const label = mission.metricActionLabel?.trim();
  return label && label.length > 0 ? label : 'Sent';
}

export function createDefaultDailyCoachPlan(
  date: string,
  inheritedMorningStep?: string,
): DailyCoachPlan {
  const step =
    inheritedMorningStep && inheritedMorningStep.trim().length > 0
      ? inheritedMorningStep.trim()
      : DEFAULT_MORNING_STEP;
  return {
    date,
    energyMode: 'NORMAL',
    morningStep: step,
    tomorrowStep: '',
    outreachDone: 0,
    plannedLeisureMinutes: 30,
    plannedLeisureUsed: false,
    nightLockCompleted: false,
    cutoffHonored: false,
  };
}

export function createDefaultAdaptiveCoachState(todayStr: string): AdaptiveCoachState {
  return {
    mission: createDefaultPrimaryMission(),
    dailyPlansByDate: {
      [todayStr]: createDefaultDailyCoachPlan(todayStr),
    },
    spiralLogs: [],
    welcomeBack: null,
  };
}

export function formatTime24To12(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const hrs24 = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const mins = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  const period = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `${hrs12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function computeSleepWindowHours(bedCutoff24: string, wakeTarget24: string): number {
  const parse = (t: string): number | null => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  };
  const bed = parse(bedCutoff24);
  const wake = parse(wakeTarget24);
  if (bed === null || wake === null) return 5.5;
  const diffMin = (wake - bed + 1440) % 1440;
  return Math.round((diffMin / 60) * 10) / 10;
}

export interface AdaptiveDayTargets {
  outreachTarget: number;
  recommendedRaidMinutes: number;
  minFocusMinutes: number;
  pillarsRequiredForWin: number;
  label: string;
  guidance: string;
}

export function getAdaptiveTargets(
  mission: PrimaryMissionConfig,
  energyMode: EnergyMode,
): AdaptiveDayTargets {
  const baseTarget = Math.max(1, Math.round(mission.dailyOutreachTarget || 5));
  const wakeLabel = formatTime24To12(mission.wakeTarget24);
  const metricLower = getMissionMetricLabel(mission).toLowerCase();
  if (energyMode === 'HIGH') {
    return {
      outreachTarget: Math.max(baseTarget + 3, Math.round(baseTarget * 1.6)),
      recommendedRaidMinutes: 50,
      minFocusMinutes: 25,
      pillarsRequiredForWin: 3,
      label: 'High Energy · Push Day',
      guidance: `Use your ${wakeLabel} morning peak window for a 50m focused sprint on your mission.`,
    };
  }
  if (energyMode === 'LOW') {
    return {
      outreachTarget: 1,
      recommendedRaidMinutes: 10,
      minFocusMinutes: 10,
      pillarsRequiredForWin: 2,
      label: 'Low Energy · Minimum Viable Day',
      guidance: `Shrink the bar to stay consistent: 1 ${metricLower} or one 10m Quick-Strike + bedtime cutoff keeps your streak alive.`,
    };
  }
  return {
    outreachTarget: baseTarget,
    recommendedRaidMinutes: 25,
    minFocusMinutes: 15,
    pillarsRequiredForWin: 3,
    label: 'Normal · Steady Tempo',
    guidance: `Run one 25m sprint starting after ${wakeLabel}, then take guilt-free planned rest at night.`,
  };
}

export interface CoachPillarProgress {
  morningDone: boolean;
  sleepDone: boolean;
  nightLockDone: boolean;
  doneCount: number;
  total: number;
  requiredForWin: number;
  isDayWin: boolean;
  targets: AdaptiveDayTargets;
}

export function evaluateCoachPillars(
  plan: DailyCoachPlan,
  mission: PrimaryMissionConfig,
  dailyCoreToday?: DailyCoreRecord,
): CoachPillarProgress {
  const targets = getAdaptiveTargets(mission, plan.energyMode);
  const focusedMinutes = dailyCoreToday?.f1FocusedMinutes ?? 0;

  const morningDone =
    plan.energyMode === 'LOW'
      ? plan.outreachDone >= 1 || focusedMinutes >= targets.minFocusMinutes
      : plan.outreachDone >= targets.outreachTarget ||
        (plan.outreachDone >= 1 && focusedMinutes >= targets.minFocusMinutes);

  const sleepDone = Boolean(
    plan.cutoffHonored || dailyCoreToday?.r3Completed || dailyCoreToday?.r2Completed,
  );
  const nightLockDone = Boolean(
    plan.nightLockCompleted && plan.tomorrowStep.trim().length > 0,
  );

  const doneCount = [morningDone, sleepDone, nightLockDone].filter(Boolean).length;

  return {
    morningDone,
    sleepDone,
    nightLockDone,
    doneCount,
    total: 3,
    requiredForWin: targets.pillarsRequiredForWin,
    isDayWin: doneCount >= targets.pillarsRequiredForWin,
    targets,
  };
}

function daysBetweenIsoDates(earlierIso: string, laterIso: string): number {
  const parse = (iso: string): Date | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  };
  const a = parse(earlierIso);
  const b = parse(laterIso);
  if (!a || !b) return 0;
  const diffMs = b.getTime() - a.getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}

/**
 * Hydrates and rolls over Adaptive Coach state across midnight or multi-day absences:
 * - Carries yesterday's locked `tomorrowStep` directly into today's `morningStep`
 * - Detects 1+ missed/uncompleted days and prepares a calm, zero-shame Welcome Back prompt
 */
export function rolloverAdaptiveCoachState(
  rawCoach: Partial<AdaptiveCoachState> | undefined,
  dailyCoreByDate: Record<string, DailyCoreRecord>,
  todayStr: string,
): AdaptiveCoachState {
  const defaults = createDefaultAdaptiveCoachState(todayStr);
  const mission: PrimaryMissionConfig = {
    ...defaults.mission,
    ...(rawCoach?.mission ?? {}),
  };
  const dailyPlansByDate: Record<string, DailyCoachPlan> = {
    ...(rawCoach?.dailyPlansByDate ?? {}),
  };
  const spiralLogs: SpiralLogEntry[] = Array.isArray(rawCoach?.spiralLogs)
    ? rawCoach.spiralLogs.slice(-60)
    : [];

  const pastDates = Object.keys(dailyPlansByDate)
    .filter((d) => d < todayStr)
    .sort();
  const latestPastDate = pastDates.length > 0 ? pastDates[pastDates.length - 1] : null;
  const latestPastPlan = latestPastDate ? dailyPlansByDate[latestPastDate] : null;

  // Ensure today's plan exists, inheriting locked tomorrowStep from the latest previous day
  if (!dailyPlansByDate[todayStr]) {
    const inheritedStep =
      latestPastPlan?.tomorrowStep?.trim() || latestPastPlan?.morningStep?.trim() || undefined;
    dailyPlansByDate[todayStr] = createDefaultDailyCoachPlan(todayStr, inheritedStep);
  } else {
    dailyPlansByDate[todayStr] = {
      ...createDefaultDailyCoachPlan(todayStr),
      ...dailyPlansByDate[todayStr],
      date: todayStr,
    };
  }

  let welcomeBack: WelcomeBackState | null = rawCoach?.welcomeBack ?? null;

  if (latestPastDate && latestPastPlan) {
    const gapDays = daysBetweenIsoDates(latestPastDate, todayStr);
    const pastProgress = evaluateCoachPillars(
      latestPastPlan,
      mission,
      dailyCoreByDate[latestPastDate],
    );
    const missedGapDays = Math.max(0, gapDays - 1);
    const missedTotal = missedGapDays + (pastProgress.isDayWin ? 0 : 1);

    if (missedTotal > 0 && (!welcomeBack || welcomeBack.lastActiveDate !== latestPastDate)) {
      welcomeBack = {
        missedDaysCount: missedTotal,
        lastActiveDate: latestPastDate,
        dismissed: false,
        loggedReason: null,
      };
    }
  }

  // Retain last 45 days of coach plans to keep localStorage lean
  const sortedDates = Object.keys(dailyPlansByDate).sort();
  if (sortedDates.length > 45) {
    const toDrop = sortedDates.slice(0, sortedDates.length - 45);
    for (const key of toDrop) {
      delete dailyPlansByDate[key];
    }
  }

  return {
    mission,
    dailyPlansByDate,
    spiralLogs,
    welcomeBack,
  };
}

export function logSpiralIntervention(
  coach: AdaptiveCoachState,
  trigger: SpiralTrigger,
  actionTaken: SpiralActionTaken,
  todayStr: string,
  nowMs: number = Date.now(),
): AdaptiveCoachState {
  const entry: SpiralLogEntry = {
    id: `spiral-${nowMs}-${Math.random().toString(36).slice(2, 5)}`,
    date: todayStr,
    timestamp: nowMs,
    trigger,
    actionTaken,
  };
  return {
    ...coach,
    spiralLogs: [...coach.spiralLogs, entry].slice(-60),
  };
}

export function dismissWelcomeBackWithReason(
  coach: AdaptiveCoachState,
  reason: SpiralTrigger | null,
  todayStr: string,
  nowMs: number = Date.now(),
): AdaptiveCoachState {
  const nextWelcome: WelcomeBackState | null = coach.welcomeBack
    ? {
        ...coach.welcomeBack,
        dismissed: true,
        loggedReason: reason,
      }
    : null;

  const nextLogs = reason
    ? [
        ...coach.spiralLogs,
        {
          id: `return-${nowMs}`,
          date: todayStr,
          timestamp: nowMs,
          trigger: reason,
          actionTaken: 'STEP_AWAY' as const,
        },
      ].slice(-60)
    : coach.spiralLogs;

  return {
    ...coach,
    welcomeBack: nextWelcome,
    spiralLogs: nextLogs,
  };
}

export interface WeeklyCoachAudit {
  daysTracked: number;
  daysWon: number;
  totalOutreach: number;
  totalFocusMinutes: number;
  spiralSaves: number;
  topTrigger: SpiralTrigger | null;
  topTriggerLabel: string | null;
  recommendation: string;
}

export function computeWeeklyCoachAudit(
  coach: AdaptiveCoachState,
  dailyCoreByDate: Record<string, DailyCoreRecord>,
  todayStr: string,
): WeeklyCoachAudit {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayStr);
  const baseDate = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();

  const windowDates: string[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - offset);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    windowDates.push(iso);
  }
  const windowSet = new Set(windowDates);

  let daysTracked = 0;
  let daysWon = 0;
  let totalOutreach = 0;
  let totalFocusMinutes = 0;

  for (const iso of windowDates) {
    const plan = coach.dailyPlansByDate[iso];
    const core = dailyCoreByDate[iso];
    if (core?.f1FocusedMinutes) {
      totalFocusMinutes += core.f1FocusedMinutes;
    }
    if (plan) {
      const progress = evaluateCoachPillars(plan, coach.mission, core);
      if (plan.outreachDone > 0 || progress.doneCount > 0 || (core?.f1FocusedMinutes ?? 0) > 0) {
        daysTracked += 1;
      }
      if (progress.isDayWin) {
        daysWon += 1;
      }
      totalOutreach += plan.outreachDone;
    }
  }

  const recentSpirals = coach.spiralLogs.filter((s) => windowSet.has(s.date));
  const triggerCounts: Partial<Record<SpiralTrigger, number>> = {};
  for (const log of recentSpirals) {
    triggerCounts[log.trigger] = (triggerCounts[log.trigger] ?? 0) + 1;
  }

  let topTrigger: SpiralTrigger | null = null;
  let topCount = 0;
  for (const [key, count] of Object.entries(triggerCounts) as [SpiralTrigger, number][]) {
    if (count > topCount) {
      topTrigger = key;
      topCount = count;
    }
  }

  let recommendation: string;
  if (topTrigger === 'BORED_SCROLL') {
    recommendation =
      'Your main leak is small time gaps. Use the 10m Quick-Strike button before office whenever you have under 20 minutes left.';
  } else if (topTrigger === 'NO_PLAN') {
    recommendation =
      'Mornings stall when the step is blank. Spend 2 minutes locking tomorrow’s exact 6 AM outreach task before bed.';
  } else if (topTrigger === 'ARGUMENT_STRESS' || topTrigger === 'OVERWHELMED' || topTrigger === 'MONEY_WORRY') {
    recommendation =
      'Emotional stress is pulling you into late-night screens. Switch to Low Energy mode on heavy days and take a planned 15–30m break instead of scrolling past curfew.';
  } else if (topTrigger === 'EXHAUSTED') {
    recommendation =
      'Post-office exhaustion is real. Keep all client outreach inside 6:00–9:00 AM and protect your bedtime cutoff at night.';
  } else if (totalOutreach === 0) {
    recommendation =
      'Start tiny tomorrow at 6 AM: send just 1 Reddit service outreach message or run one 10m Quick-Strike to break the ice.';
  } else if (daysWon >= 5) {
    recommendation =
      'Strong weekly consistency! You are ready to nudge your daily outreach target up by +2 messages if it feels sustainable.';
  } else {
    recommendation =
      'Momentum is building. Protect your 2-minute Night Mission Lock so tomorrow morning starts on autopilot at 6 AM.';
  }

  return {
    daysTracked,
    daysWon,
    totalOutreach,
    totalFocusMinutes,
    spiralSaves: recentSpirals.length,
    topTrigger,
    topTriggerLabel: topTrigger ? SPIRAL_TRIGGER_LABELS[topTrigger] : null,
    recommendation,
  };
}
