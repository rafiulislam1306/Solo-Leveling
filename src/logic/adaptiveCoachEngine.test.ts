import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSleepWindowHours,
  computeWeeklyCoachAudit,
  createDefaultAdaptiveCoachState,
  createDefaultPrimaryMission,
  dismissWelcomeBackWithReason,
  evaluateCoachPillars,
  formatTime24To12,
  getAdaptiveTargets,
  logSpiralIntervention,
  rolloverAdaptiveCoachState,
} from './adaptiveCoachEngine';
import { createDefaultDailyCoreRecord } from './dailyCoreEngine';

test('getAdaptiveTargets scales outreach and raid length across HIGH, NORMAL, and LOW energy modes', () => {
  const mission = createDefaultPrimaryMission(); // target 5
  const high = getAdaptiveTargets(mission, 'HIGH');
  const normal = getAdaptiveTargets(mission, 'NORMAL');
  const low = getAdaptiveTargets(mission, 'LOW');

  assert.equal(normal.outreachTarget, 5);
  assert.equal(normal.recommendedRaidMinutes, 25);
  assert.equal(high.outreachTarget, 8);
  assert.equal(high.recommendedRaidMinutes, 50);
  assert.equal(low.outreachTarget, 1);
  assert.equal(low.recommendedRaidMinutes, 10);
  assert.equal(low.pillarsRequiredForWin, 2);
});

test('evaluateCoachPillars honors Minimum Viable Day on LOW energy and full 3 pillars on NORMAL', () => {
  const mission = createDefaultPrimaryMission();
  const coach = createDefaultAdaptiveCoachState('2026-11-28');
  const plan = coach.dailyPlansByDate['2026-11-28'];

  // LOW energy day: 10m Quick-Strike + Bedtime Cutoff = 2/3 pillars -> Day Win
  const lowPlan = {
    ...plan,
    energyMode: 'LOW' as const,
    cutoffHonored: true,
  };
  const coreWith10m = {
    ...createDefaultDailyCoreRecord('2026-11-28'),
    f1FocusedMinutes: 10,
  };
  const lowEval = evaluateCoachPillars(lowPlan, mission, coreWith10m);
  assert.equal(lowEval.morningDone, true);
  assert.equal(lowEval.sleepDone, true);
  assert.equal(lowEval.isDayWin, true);

  // NORMAL day with only 1 outreach and no night lock -> not yet won
  const normalEval = evaluateCoachPillars({ ...plan, outreachDone: 1 }, mission);
  assert.equal(normalEval.morningDone, false);
  assert.equal(normalEval.isDayWin, false);

  // NORMAL day with 5 outreach + cutoff + locked tomorrow step -> Day Win
  const fullNormal = evaluateCoachPillars(
    {
      ...plan,
      outreachDone: 5,
      cutoffHonored: true,
      nightLockCompleted: true,
      tomorrowStep: 'Message 5 SaaS founders on Reddit',
    },
    mission,
  );
  assert.equal(fullNormal.doneCount, 3);
  assert.equal(fullNormal.isDayWin, true);
});

test('rolloverAdaptiveCoachState carries locked tomorrowStep into today and opens zero-shame Welcome Back after missed days', () => {
  const day1 = createDefaultAdaptiveCoachState('2026-11-25');
  day1.dailyPlansByDate['2026-11-25'].tomorrowStep = 'Pitch 5 indie SaaS founders';
  day1.dailyPlansByDate['2026-11-25'].nightLockCompleted = true;

  // Return 3 days later (Nov 28) -> 2 skipped days + incomplete Nov 25 = 3 missed days
  const rolled = rolloverAdaptiveCoachState(day1, {}, '2026-11-28');
  assert.equal(rolled.dailyPlansByDate['2026-11-28'].morningStep, 'Pitch 5 indie SaaS founders');
  assert.ok(rolled.welcomeBack);
  assert.equal(rolled.welcomeBack?.missedDaysCount, 3);
  assert.equal(rolled.welcomeBack?.dismissed, false);

  const dismissed = dismissWelcomeBackWithReason(rolled, 'OVERWHELMED', '2026-11-28', 5000);
  assert.equal(dismissed.welcomeBack?.dismissed, true);
  assert.equal(dismissed.spiralLogs.length, 1);
  assert.equal(dismissed.spiralLogs[0].trigger, 'OVERWHELMED');
});

test('computeWeeklyCoachAudit aggregates outreach, focus, spiral triggers, and formats sleep window', () => {
  assert.equal(formatTime24To12('06:00'), '6:00 AM');
  assert.equal(formatTime24To12('00:30'), '12:30 AM');
  assert.equal(computeSleepWindowHours('00:30', '06:00'), 5.5);

  let coach = createDefaultAdaptiveCoachState('2026-11-28');
  coach.dailyPlansByDate['2026-11-28'].outreachDone = 5;
  coach.dailyPlansByDate['2026-11-28'].cutoffHonored = true;
  coach.dailyPlansByDate['2026-11-28'].nightLockCompleted = true;
  coach.dailyPlansByDate['2026-11-28'].tomorrowStep = 'Follow up with 3 leads';

  coach = logSpiralIntervention(coach, 'BORED_SCROLL', 'MICRO_WIN_5M', '2026-11-28', 1000);
  coach = logSpiralIntervention(coach, 'BORED_SCROLL', 'COOLDOWN_15M', '2026-11-28', 2000);

  const coreByDate = {
    '2026-11-28': {
      ...createDefaultDailyCoreRecord('2026-11-28'),
      f1FocusedMinutes: 35,
    },
  };

  const audit = computeWeeklyCoachAudit(coach, coreByDate, '2026-11-28');
  assert.equal(audit.daysWon, 1);
  assert.equal(audit.totalOutreach, 5);
  assert.equal(audit.totalFocusMinutes, 35);
  assert.equal(audit.spiralSaves, 2);
  assert.equal(audit.topTrigger, 'BORED_SCROLL');
  assert.match(audit.recommendation, /10m Quick-Strike/);
});
