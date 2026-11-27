import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_DEFAULTS,
  computeBiologicalSchedule,
  computeHydrationPlan,
  createDefaultProfile,
  validateProfileDraft,
} from './profileEngine';

test('hydration formula matches Weight(kg) * 35 ml with locked 20% morning volume', () => {
  // Blueprint example: ~85.71 kg -> 3,000 ml daily, 600 ml morning
  const blueprintExample = computeHydrationPlan(3000 / 35);
  assert.equal(blueprintExample.dailyTotalMl, 3000);
  assert.equal(blueprintExample.morningTargetMl, 600);

  // Default 70 kg -> 2,450 ml daily, 490 ml morning
  const defaultPlan = computeHydrationPlan(BLUEPRINT_DEFAULTS.WEIGHT_KG);
  assert.equal(defaultPlan.dailyTotalMl, 2450);
  assert.equal(defaultPlan.morningTargetMl, 490);
});

test('biological schedule matches exact blueprint times (11:00 PM bedtime, 5h sleep)', () => {
  const normal = computeBiologicalSchedule('23:00', 5, false);
  assert.equal(normal.bedtime, '11:00 PM');
  assert.equal(normal.warmLightStart, '09:30 PM');
  assert.equal(normal.shutdownCurfew, '10:15 PM');
  assert.equal(normal.pcLockout, '10:16 PM');
  assert.equal(normal.wakeUp, '04:00 AM');
  assert.equal(normal.caffeineUnlock, '05:30 AM');
  assert.equal(normal.morningBootEnd, '06:00 AM');
  assert.equal(normal.morningBootHours, 2);

  // Penalty Zone extends Morning Boot from 2 hours to 3 hours (04:00 AM -> 07:00 AM)
  const penalty = computeBiologicalSchedule('23:00', 5, true);
  assert.equal(penalty.morningBootEnd, '07:00 AM');
  assert.equal(penalty.morningBootHours, 3);
});

test('default profile uses exact blueprint defaults and validates invalid input', () => {
  const profile = createDefaultProfile();
  assert.equal(profile.bedtime, '23:00');
  assert.equal(profile.sleepHours, 5);
  assert.equal(profile.startingStepBaseline, 5000);
  assert.equal(profile.onboardingCompleted, false);

  assert.equal(
    validateProfileDraft({
      hunterName: 'Sung Jinwoo',
      weightKg: 72,
      sleepHours: 5,
      startingStepBaseline: 5000,
      bedtime: '23:00',
    }),
    null,
  );

  assert.match(
    validateProfileDraft({
      hunterName: '   ',
      weightKg: 72,
      sleepHours: 5,
      startingStepBaseline: 5000,
      bedtime: '23:00',
    }) ?? '',
    /Hunter Name/,
  );

  assert.match(
    validateProfileDraft({
      hunterName: 'Hunter',
      weightKg: 10,
      sleepHours: 5,
      startingStepBaseline: 5000,
      bedtime: '23:00',
    }) ?? '',
    /Weight/,
  );
});
