import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultProfile } from './profileEngine';
import { createDefaultIbadah } from './systemEngine';
import { createDefaultDailyCoreRecord } from './dailyCoreEngine';
import { createDefaultDungeons } from './systemOsEngine';
import {
  adjustSleepWakeSession,
  buildAwakeningBriefing,
  classifySleepQuality,
  computeLiveWakeAnchors,
  createDefaultSleepWakeState,
  detectAutomaticSleepWake,
  didHonorCurfew,
  isMorningBootActiveWithWake,
} from './sleepWakeEngine';

test('auto-detects overnight sleep & wake without manual entry when quiet gap crosses night', () => {
  const profile = createDefaultProfile();
  profile.bedtime = '23:00';
  profile.sleepHours = 6;

  const sleptAt = new Date(2026, 10, 26, 22, 55, 0); // 10:55 PM
  const wokeAt = new Date(2026, 10, 27, 5, 25, 0); // 5:25 AM (6.5h later)

  const initial = createDefaultSleepWakeState(sleptAt.getTime());
  const result = detectAutomaticSleepWake(initial, profile, wokeAt);

  assert.ok(result.newlyDetectedSession, 'should detect overnight sleep automatically');
  assert.equal(result.newlyDetectedSession.durationHours, 6.5);
  assert.equal(result.newlyDetectedSession.quality, 'PEAK');
  assert.equal(result.newlyDetectedSession.source, 'AUTO_INACTIVITY');
  assert.equal(result.newlyDetectedSession.curfewHonored, true);
  assert.equal(result.newlyDetectedSession.briefingAcknowledged, false);
  assert.equal(result.sleepWake.recentSessions.length, 1);

  // Calling again later the same morning must NOT re-trigger detection
  const laterMorning = new Date(2026, 10, 27, 9, 0, 0);
  const second = detectAutomaticSleepWake(result.sleepWake, profile, laterMorning);
  assert.equal(second.newlyDetectedSession, null);
  assert.equal(second.sleepWake.todaySession?.durationHours, 6.5);
});

test('ignores short daytime gaps (< 3h) and afternoon breaks', () => {
  const profile = createDefaultProfile();
  const activeAt = new Date(2026, 10, 27, 13, 0, 0); // 1:00 PM
  const returnedAt = new Date(2026, 10, 27, 16, 30, 0); // 4:30 PM (3.5h daytime)

  const initial = createDefaultSleepWakeState(activeAt.getTime());
  const result = detectAutomaticSleepWake(initial, profile, returnedAt);

  assert.equal(result.newlyDetectedSession, null);
  assert.equal(result.sleepWake.todaySession, null);
});

test('detects late bedtime as curfew missed and classifies sleep debt accurately', () => {
  const profile = createDefaultProfile();
  profile.bedtime = '23:00';
  profile.sleepHours = 7;

  const sleptLate = new Date(2026, 10, 27, 1, 30, 0); // 1:30 AM (2.5h past curfew)
  const wokeEarly = new Date(2026, 10, 27, 5, 30, 0); // 5:30 AM (4.0h)

  assert.equal(didHonorCurfew(sleptLate.getTime(), profile.bedtime), false);
  assert.equal(classifySleepQuality(4.0, 7), 'LOW');

  const initial = createDefaultSleepWakeState(sleptLate.getTime());
  const result = detectAutomaticSleepWake(initial, profile, wokeEarly);

  assert.ok(result.newlyDetectedSession);
  assert.equal(result.newlyDetectedSession.curfewHonored, false);
  assert.equal(result.newlyDetectedSession.quality, 'LOW');
  assert.equal(result.newlyDetectedSession.durationHours, 4);
});

test('live Morning Boot & Caffeine anchors dynamically shift to real detected wake-up time', () => {
  const profile = createDefaultProfile();
  profile.bedtime = '23:00';
  profile.sleepHours = 5; // Baseline wake: 4:00 AM

  const sleptAt = new Date(2026, 10, 26, 23, 30, 0);
  const wokeAt = new Date(2026, 10, 27, 6, 15, 0); // Actually woke at 6:15 AM
  const { sleepWake } = detectAutomaticSleepWake(
    createDefaultSleepWakeState(sleptAt.getTime()),
    profile,
    wokeAt,
  );

  const anchors = computeLiveWakeAnchors(sleepWake.todaySession, profile, 1);
  assert.equal(anchors.isAnchoredToDetectedWake, true);
  assert.equal(anchors.wakeTimeLabel, '06:15 AM');
  assert.equal(anchors.morningBootEndLabel, '07:15 AM');
  assert.equal(anchors.caffeineUnlockLabel, '07:45 AM');

  // At 6:45 AM (30m after actual wake), Morning Boot is active
  assert.equal(
    isMorningBootActiveWithWake(
      sleepWake.todaySession,
      profile,
      1,
      false,
      new Date(2026, 10, 27, 6, 45, 0),
    ),
    true,
  );
  // At 7:30 AM (after 1h Morning Boot), Morning Boot has ended
  assert.equal(
    isMorningBootActiveWithWake(
      sleepWake.todaySession,
      profile,
      1,
      false,
      new Date(2026, 10, 27, 7, 30, 0),
    ),
    false,
  );
});

test('adjustSleepWakeSession handles overnight wrap and updates quality + briefing recommendations', () => {
  const profile = createDefaultProfile();
  profile.bedtime = '23:00';
  profile.sleepHours = 7;
  const now = new Date(2026, 10, 27, 7, 10, 0);

  const adjusted = adjustSleepWakeSession(
    createDefaultSleepWakeState(now.getTime()),
    profile,
    '22:45',
    '06:15',
    now,
  );

  assert.ok(adjusted.todaySession);
  assert.equal(adjusted.todaySession.durationHours, 7.5);
  assert.equal(adjusted.todaySession.quality, 'PEAK');
  assert.equal(adjusted.todaySession.curfewHonored, true);
  assert.equal(adjusted.todaySession.source, 'ADJUSTED');

  const briefing = buildAwakeningBriefing({
    session: adjusted.todaySession,
    profile,
    ibadahToday: createDefaultIbadah('2026-11-27'),
    prayerTimes: {
      Fajr: '05:15 AM',
      Dhuhr: '12:15 PM',
      Asr: '03:30 PM',
      Maghrib: '05:45 PM',
      Isha: '07:10 PM',
    },
    dailyCoreToday: createDefaultDailyCoreRecord('2026-11-27', 'A', 5000, now.getTime()),
    pinnedDungeon: createDefaultDungeons(now.getTime())[0],
    morningBootHours: 1,
    now,
  });

  assert.equal(briefing.recommendedRaidMinutes, 50);
  assert.ok(briefing.primaryFloorTitle?.includes('Define project scope'));
});
