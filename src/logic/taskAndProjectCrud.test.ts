import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDailyQuestReset,
  clearCompletedOneTimeQuests,
  completeCheckboxQuest,
  createDefaultStats,
  editQuestAction,
  reopenQuestAction,
} from './systemEngine';
import {
  createDungeonProject,
  deleteDungeonFloor,
  reopenDungeonProject,
  toggleDungeonFloorAction,
  updateDungeonFloor,
  updateDungeonProject,
  createDefaultActiveBuffs,
} from './systemOsEngine';
import {
  createDefaultPrimaryMission,
  getAdaptiveTargets,
  getMissionMetricActionLabel,
  getMissionMetricLabel,
} from './adaptiveCoachEngine';
import { Quest, QuestDifficulty, StatType } from '../types/system';

test('ONCE tasks do not reset at midnight while DAILY tasks do', () => {
  const day1 = new Date(2026, 4, 10, 10, 0, 0).getTime();
  const day2 = new Date(2026, 4, 11, 8, 0, 0).getTime();

  const quests: Quest[] = [
    {
      id: 1,
      name: 'Send Reddit offer to SaaS founder',
      difficulty: QuestDifficulty.EASY,
      isCounter: false,
      targetValue: 1,
      currentValue: 1,
      associatedStat: StatType.INT,
      isCompleted: true,
      lastCompletedTimestamp: day1,
      cadence: 'ONCE',
      rewardClaimedPeriod: 'ONCE',
    },
    {
      id: 2,
      name: 'Morning stretch',
      difficulty: QuestDifficulty.EASY,
      isCounter: false,
      targetValue: 1,
      currentValue: 1,
      associatedStat: StatType.STR,
      isCompleted: true,
      lastCompletedTimestamp: day1,
      cadence: 'DAILY',
      rewardClaimedPeriod: '2026-05-10',
    },
  ];

  const afterReset = applyDailyQuestReset(quests, day2);
  assert.equal(afterReset[0].isCompleted, true);
  assert.equal(afterReset[1].isCompleted, false);

  const cleaned = clearCompletedOneTimeQuests(afterReset);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].id, 2);
});

test('editing and reopening a task works cleanly without double-awarding XP/Gold', () => {
  const nowMs = new Date(2026, 4, 10, 9, 0, 0).getTime();
  const initialStats = createDefaultStats();
  const initialQuests: Quest[] = [
    {
      id: 1,
      name: 'Draft offer message',
      difficulty: QuestDifficulty.MEDIUM,
      isCounter: false,
      targetValue: 1,
      currentValue: 0,
      associatedStat: StatType.INT,
      isCompleted: false,
      lastCompletedTimestamp: 0,
      cadence: 'ONCE',
      dueDate: null,
      projectId: null,
    },
  ];

  const edited = editQuestAction(initialQuests, 1, {
    name: 'Draft Reddit offer + pricing',
    difficulty: QuestDifficulty.MEDIUM,
    isCounter: false,
    targetValue: 1,
    associatedStat: StatType.SEN,
    cadence: 'ONCE',
    dueDate: '2026-05-12',
    projectId: 'gate-1',
  });
  assert.equal(edited[0].name, 'Draft Reddit offer + pricing');
  assert.equal(edited[0].associatedStat, StatType.SEN);
  assert.equal(edited[0].dueDate, '2026-05-12');
  assert.equal(edited[0].projectId, 'gate-1');

  const firstComplete = completeCheckboxQuest(initialStats, edited, 1, nowMs);
  assert.equal(firstComplete.quests[0].isCompleted, true);
  assert.equal(firstComplete.stats.xp, 30);
  assert.equal(firstComplete.stats.gold, 25);

  const reopened = reopenQuestAction(firstComplete.quests, 1);
  assert.equal(reopened[0].isCompleted, false);

  const secondComplete = completeCheckboxQuest(firstComplete.stats, reopened, 1, nowMs + 60_000);
  assert.equal(secondComplete.quests[0].isCompleted, true);
  assert.equal(secondComplete.stats.xp, 30); // No XP farming
  assert.equal(secondComplete.stats.gold, 25);
  assert.equal(secondComplete.notification, null);
});

test('projects support editing metadata, renaming/deleting floors, and reopening cleared gates', () => {
  const gate = createDungeonProject({
    title: 'Old Project Name',
    description: 'Initial goal',
    rank: 'D-Rank',
    associatedStat: StatType.INT,
    floorTitles: ['Step A', 'Step B'],
    deadlineDate: null,
    nowMs: 1000,
  });

  const updated = updateDungeonProject([gate], gate.id, {
    title: 'Reddit Client Pipeline',
    description: 'Land 3 paying clients',
    rank: 'B-Rank',
    associatedStat: StatType.SEN,
    deadlineDate: '2026-06-01',
  });
  assert.equal(updated[0].title, 'Reddit Client Pipeline');
  assert.equal(updated[0].rank, 'B-Rank');
  assert.equal(updated[0].deadlineDate, '2026-06-01');

  const renamedFloor = updateDungeonFloor(updated, gate.id, updated[0].floors[0].id, 'Pitch 10 founders');
  assert.equal(renamedFloor[0].floors[0].title, 'Pitch 10 founders');

  const deletedOne = deleteDungeonFloor(renamedFloor, gate.id, renamedFloor[0].floors[1].id);
  assert.equal(deletedOne[0].floors.length, 1);

  // Cannot delete the final remaining floor
  const blockedDelete = deleteDungeonFloor(deletedOne, gate.id, deletedOne[0].floors[0].id);
  assert.equal(blockedDelete[0].floors.length, 1);

  // Clearing and then reopening works cleanly
  const clearedRes = toggleDungeonFloorAction(
    createDefaultStats(),
    blockedDelete,
    createDefaultActiveBuffs(),
    [],
    gate.id,
    blockedDelete[0].floors[0].id,
    '2026-05-10',
    2000,
  );
  assert.equal(clearedRes.dungeons[0].isCleared, true);

  const reopened = reopenDungeonProject(clearedRes.dungeons, gate.id);
  assert.equal(reopened[0].isCleared, false);
  assert.equal(reopened[0].clearedAt, null);
});

test('Adaptive Coach custom mission metric labels and wake time flow into dynamic targets', () => {
  const customMission = {
    ...createDefaultPrimaryMission(),
    title: 'Upwork Design Clients',
    metricLabel: 'Proposals',
    metricActionLabel: 'Applied',
    wakeTarget24: '07:00',
    dailyOutreachTarget: 4,
  };

  assert.equal(getMissionMetricLabel(customMission), 'Proposals');
  assert.equal(getMissionMetricActionLabel(customMission), 'Applied');

  const lowTargets = getAdaptiveTargets(customMission, 'LOW');
  assert.match(lowTargets.guidance, /1 proposals/i);

  const normalTargets = getAdaptiveTargets(customMission, 'NORMAL');
  assert.equal(normalTargets.outreachTarget, 4);
  assert.match(normalTargets.guidance, /7:00 AM/i);
});
