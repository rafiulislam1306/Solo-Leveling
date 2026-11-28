import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAppBadgeCount,
  createDefaultBackgroundSettings,
  evaluateBackgroundAlerts,
  isWithinAlertWindow,
  parseClockTimeToMinutes,
  pruneSentAlertKeys,
  reconcileStateOnResume,
} from './backgroundEngine';
import { createInitialPersistedState } from './storage';
import { getLocalDateString } from './systemEngine';

test('parseClockTimeToMinutes handles 12-hour AM/PM and 24-hour clock formats', () => {
  assert.equal(parseClockTimeToMinutes('12:00 AM'), 0);
  assert.equal(parseClockTimeToMinutes('05:15 AM'), 5 * 60 + 15);
  assert.equal(parseClockTimeToMinutes('12:00 PM'), 12 * 60);
  assert.equal(parseClockTimeToMinutes('03:30 PM'), 15 * 60 + 30);
  assert.equal(parseClockTimeToMinutes('10:00 PM'), 22 * 60);
  assert.equal(parseClockTimeToMinutes('22:45'), 22 * 60 + 45);
  assert.equal(parseClockTimeToMinutes('--:--'), null);
});

test('isWithinAlertWindow handles normal times and midnight wrap cleanly', () => {
  assert.equal(isWithinAlertWindow(5 * 60 + 5, 5 * 60, 15), true);
  assert.equal(isWithinAlertWindow(5 * 60 + 16, 5 * 60, 15), false);
  assert.equal(isWithinAlertWindow(4 * 60 + 59, 5 * 60, 15), false);
  // Midnight wrap: curfew at 23:55, checked at 00:05 (+10 min)
  assert.equal(isWithinAlertWindow(5, 23 * 60 + 55, 15), true);
});

test('evaluateBackgroundAlerts emits deduplicated prayer, expired session, raid, and curfew alerts', () => {
  const now = new Date(2026, 10, 28, 12, 10, 0); // 12:10 PM
  const todayStr = getLocalDateString(now);
  const state = createInitialPersistedState(now);
  state.settings.ibadahEnabled = true;
  state.settings.background = {
    ...createDefaultBackgroundSettings(),
    notificationsEnabled: true,
  };
  state.activeAppSessions = [
    {
      id: 'sess-yt',
      appId: 'app-youtube',
      appName: 'YouTube',
      kind: 'GOLD_PASS',
      purpose: 'Watch tutorial',
      startedAt: now.getTime() - 35 * 60_000,
      expiresAt: now.getTime() - 5 * 60_000,
    },
  ];
  state.activeTimers.deepRaid = {
    startedAt: now.getTime() - 26 * 60_000,
    durationMinutes: 25,
    dungeonId: 'dg-1',
    dungeonTitle: 'Launch System',
  };

  const prayerTimes = {
    Fajr: '05:00 AM',
    Dhuhr: '12:00 PM',
    Asr: '03:30 PM',
    Maghrib: '05:15 PM',
    Isha: '06:45 PM',
  };

  const first = evaluateBackgroundAlerts({
    state,
    prayerTimes,
    sentAlertKeys: [],
    now,
  });

  assert.equal(first.expiredSessions.length, 1);
  assert.equal(first.completedDeepRaid, true);
  assert.equal(first.alertsToSend.length, 3);
  assert.ok(first.alertsToSend.some((a) => a.key === 'session:sess-yt'));
  assert.ok(first.alertsToSend.some((a) => a.key === `prayer:${todayStr}:Dhuhr`));
  assert.ok(first.alertsToSend.some((a) => a.category === 'RAID'));

  // Re-running with nextSentKeys emits zero duplicates
  const second = evaluateBackgroundAlerts({
    state,
    prayerTimes,
    sentAlertKeys: first.nextSentKeys,
    now,
  });
  assert.equal(second.alertsToSend.length, 0);

  // Master toggle off suppresses all alerts while still reporting expired sessions
  state.settings.background.notificationsEnabled = false;
  const muted = evaluateBackgroundAlerts({
    state,
    prayerTimes,
    sentAlertKeys: [],
    now,
  });
  assert.equal(muted.alertsToSend.length, 0);
  assert.equal(muted.expiredSessions.length, 1);

  // Pausing Layer 0 Ibadah suppresses prayer reminders while keeping timer/session alerts active
  state.settings.background.notificationsEnabled = true;
  state.settings.ibadahEnabled = false;
  const pausedIbadah = evaluateBackgroundAlerts({
    state,
    prayerTimes,
    sentAlertKeys: [],
    now,
  });
  assert.equal(pausedIbadah.alertsToSend.some((a) => a.category === 'PRAYER'), false);
  assert.equal(pausedIbadah.alertsToSend.length, 2);
});

test('pruneSentAlertKeys drops previous day keys while retaining today keys', () => {
  const pruned = pruneSentAlertKeys(
    ['prayer:2026-11-27:Fajr', 'prayer:2026-11-28:Dhuhr', 'session:sess-1'],
    '2026-11-28',
  );
  assert.deepEqual(pruned, ['prayer:2026-11-28:Dhuhr', 'session:sess-1']);
});

test('computeAppBadgeCount sums remaining mandatory core pillars and Ibadah debt', () => {
  const now = new Date(2026, 10, 28, 9, 0, 0);
  const todayStr = getLocalDateString(now);
  const state = createInitialPersistedState(now);
  const core = state.dailyCoreByDate[todayStr];

  // Default 4 mandatory core pillars uncompleted + 2 Ibadah Qada debt = 6 when active, 4 when Ibadah paused
  assert.equal(
    computeAppBadgeCount(core, state.profile, state.settings.mandatoryCoreIds, 2, true),
    6,
  );
  assert.equal(
    computeAppBadgeCount(core, state.profile, state.settings.mandatoryCoreIds, 2, false),
    4,
  );

  // Completing all 4 mandatory pillars and clearing debt -> badge clears to 0
  core.p1Completed = true;
  core.c2Completed = true;
  core.f1Completed = true;
  core.r3Completed = true;
  assert.equal(
    computeAppBadgeCount(core, state.profile, state.settings.mandatoryCoreIds, 0),
    0,
  );
});

test('reconcileStateOnResume immediately expires stale sessions and rolls over midnight', () => {
  const night = new Date(2026, 10, 27, 23, 0, 0);
  const nightStr = getLocalDateString(night);
  const state = createInitialPersistedState(night);
  state.sleepWake.lastActiveAtMs = night.getTime();
  state.activeAppSessions = [
    {
      id: 'sess-old',
      appId: 'app-whatsapp',
      appName: 'WhatsApp',
      kind: 'INTENTIONAL',
      purpose: 'Reply',
      startedAt: night.getTime(),
      expiresAt: night.getTime() + 10 * 60_000,
    },
  ];

  // Morning wake-up at 06:00 AM next day (7h sleep gap)
  const morning = new Date(2026, 10, 28, 6, 0, 0);
  const morningStr = getLocalDateString(morning);
  const resumed = reconcileStateOnResume(state, nightStr, morning);

  assert.equal(resumed.changed, true);
  assert.equal(resumed.todayStr, morningStr);
  assert.equal(resumed.expiredSessions.length, 1);
  assert.equal(resumed.state.activeAppSessions.length, 0);
  assert.ok(resumed.state.sleepWake.todaySession);
  assert.equal(resumed.state.sleepWake.todaySession?.durationHours, 7);
});
