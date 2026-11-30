import React, { useState } from 'react';
import { CheckSquare, Compass, Swords } from 'lucide-react';
import {
  DungeonProject,
  HunterTierRank,
  PrimaryMissionConfig,
  QuestCadence,
  QuestDifficulty,
  StatType,
} from '../types/system';
import { DUNGEON_RANK_REWARDS } from '../logic/systemOsEngine';
import {
  computeSleepWindowHours,
  getMissionMetricActionLabel,
  getMissionMetricLabel,
} from '../logic/adaptiveCoachEngine';
import { SystemButton, SystemDialog } from './SystemComponents';

export type QuickCaptureTab = 'TASK' | 'PROJECT' | 'MISSION';

interface QuickCaptureModalProps {
  initialTab?: QuickCaptureTab;
  dungeons: DungeonProject[];
  mission: PrimaryMissionConfig;
  defaultProjectId?: string | null;
  onAddQuest: (params: {
    name: string;
    difficulty: QuestDifficulty;
    isCounter: boolean;
    targetValue: number;
    associatedStat: StatType;
    cadence: QuestCadence;
    dueDate: string | null;
    projectId: string | null;
  }) => void;
  onCreateDungeon: (params: {
    title: string;
    description: string;
    rank: HunterTierRank;
    associatedStat: StatType;
    floorTitles: string[];
    deadlineDate: string | null;
    setAsPrimaryMission?: boolean;
  }) => void;
  onUpdateMission: (next: PrimaryMissionConfig) => void;
  onDismiss: () => void;
}

const RANKS: HunterTierRank[] = ['E-Rank', 'D-Rank', 'C-Rank', 'B-Rank', 'A-Rank', 'S-Rank'];

export function QuickCaptureModal({
  initialTab = 'TASK',
  dungeons,
  mission,
  defaultProjectId = null,
  onAddQuest,
  onCreateDungeon,
  onUpdateMission,
  onDismiss,
}: QuickCaptureModalProps) {
  const [tab, setTab] = useState<QuickCaptureTab>(initialTab);
  const activeDungeons = dungeons.filter((d) => !d.isCleared);

  // Task state
  const [taskName, setTaskName] = useState('');
  const [taskCadence, setTaskCadence] = useState<QuestCadence>('ONCE');
  const [taskDifficulty, setTaskDifficulty] = useState<QuestDifficulty>(QuestDifficulty.EASY);
  const [taskStat, setTaskStat] = useState<StatType>(StatType.INT);
  const [taskIsCounter, setTaskIsCounter] = useState(false);
  const [taskTarget, setTaskTarget] = useState('5');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskProjectId, setTaskProjectId] = useState<string>(defaultProjectId ?? '');

  // Project state
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projRank, setProjRank] = useState<HunterTierRank>('C-Rank');
  const [projStat, setProjStat] = useState<StatType>(StatType.INT);
  const [projFloors, setProjFloors] = useState('');
  const [projDeadline, setProjDeadline] = useState('');
  const [setAsMission, setSetAsMission] = useState(false);

  // Mission state
  const [missionTitle, setMissionTitle] = useState(mission.title);
  const [metricLabel, setMetricLabel] = useState(getMissionMetricLabel(mission));
  const [metricActionLabel, setMetricActionLabel] = useState(getMissionMetricActionLabel(mission));
  const [dailyTarget, setDailyTarget] = useState(String(mission.dailyOutreachTarget));
  const [wakeTarget24, setWakeTarget24] = useState(mission.wakeTarget24);
  const [bedCutoff24, setBedCutoff24] = useState(mission.bedCutoff24);
  const [officeWindowLabel, setOfficeWindowLabel] = useState(mission.officeWindowLabel);

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = taskName.trim();
    if (!cleaned) return;
    onAddQuest({
      name: cleaned,
      difficulty: taskDifficulty,
      isCounter: taskIsCounter,
      targetValue: taskIsCounter ? Math.max(1, parseInt(taskTarget, 10) || 1) : 1,
      associatedStat: taskStat,
      cadence: taskCadence,
      dueDate: taskDueDate.trim() || null,
      projectId: taskProjectId || null,
    });
    onDismiss();
  };

  const handleProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = projTitle.trim();
    if (!cleaned) return;
    const floorTitles = projFloors
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    onCreateDungeon({
      title: cleaned,
      description: projDesc.trim(),
      rank: projRank,
      associatedStat: projStat,
      floorTitles,
      deadlineDate: projDeadline.trim() || null,
      setAsPrimaryMission: setAsMission,
    });
    onDismiss();
  };

  const handleMissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = missionTitle.trim();
    if (!cleaned) return;
    onUpdateMission({
      title: cleaned,
      metricLabel: metricLabel.trim() || 'Daily Reps',
      metricActionLabel: metricActionLabel.trim() || 'Done',
      dailyOutreachTarget: Math.max(1, Math.min(50, parseInt(dailyTarget, 10) || 5)),
      wakeTarget24: wakeTarget24 || '06:00',
      bedCutoff24: bedCutoff24 || '00:30',
      officeWindowLabel: officeWindowLabel.trim() || 'Main Work Window',
    });
    onDismiss();
  };

  const modalTitle =
    tab === 'TASK'
      ? 'Quick Add Task'
      : tab === 'PROJECT'
        ? 'New Project Gate'
        : 'Edit Primary Mission';

  const modalSubtitle =
    tab === 'TASK'
      ? 'Capture a one-time to-do or recurring habit directly in the app'
      : tab === 'PROJECT'
        ? 'Add a multi-step project with your own milestones & deadline'
        : 'Customize your active focus, daily counter label, and sleep schedule';

  return (
    <SystemDialog title={modalTitle} subtitle={modalSubtitle} onDismiss={onDismiss}>
      <div className="flex flex-col gap-4">
        {/* 3-Tab Switcher */}
        <div
          className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090F17] p-1"
          role="tablist"
          aria-label="Quick capture mode"
        >
          {(
            [
              { id: 'TASK', label: 'Task', icon: CheckSquare },
              { id: 'PROJECT', label: 'Project', icon: Swords },
              { id: 'MISSION', label: 'Mission', icon: Compass },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#153142] text-[#67E8F9]'
                    : 'text-[#9FB0C2] hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: TASK */}
        {tab === 'TASK' && (
          <form onSubmit={handleTaskSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-task-title" className="text-xs font-medium text-[#CBD5E1]">
                Task / Objective
              </label>
              <input
                id="qc-task-title"
                type="text"
                autoFocus
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="e.g., Message 5 prospects or Update portfolio pricing"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-xs font-medium text-[#CBD5E1]">Schedule</legend>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'ONCE', label: 'One-Time' },
                    { id: 'DAILY', label: 'Daily' },
                    { id: 'WEEKLY', label: 'Weekly' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTaskCadence(item.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                      taskCadence === item.id
                        ? 'border-[#22D3EE]/65 bg-[#153142] text-[#67E8F9]'
                        : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-task-project" className="text-xs font-medium text-[#CBD5E1]">
                  Project (Optional)
                </label>
                <select
                  id="qc-task-project"
                  value={taskProjectId}
                  onChange={(e) => setTaskProjectId(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  <option value="">Standalone Task</option>
                  {activeDungeons.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-task-due" className="text-xs font-medium text-[#CBD5E1]">
                  Due Date (Optional)
                </label>
                <input
                  id="qc-task-due"
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-medium text-[#CBD5E1]">Difficulty</legend>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.values(QuestDifficulty).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setTaskDifficulty(diff)}
                      className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                        taskDifficulty === diff
                          ? 'border-[#22D3EE]/65 bg-[#153142] text-[#67E8F9]'
                          : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-medium text-[#CBD5E1]">Attribute</legend>
                <div className="grid grid-cols-5 gap-1">
                  {Object.values(StatType).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTaskStat(st)}
                      className={`cursor-pointer rounded-lg border px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                        taskStat === st
                          ? 'border-[#22D3EE]/65 bg-[#153142] text-[#67E8F9]'
                          : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0A111A] px-3 py-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={taskIsCounter}
                  onChange={(e) => setTaskIsCounter(e.target.checked)}
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Track as counter (e.g., 5 messages / 20 pages)</span>
              </label>
              {taskIsCounter && (
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Counter target"
                  value={taskTarget}
                  onChange={(e) => setTaskTarget(e.target.value.replace(/\D/g, ''))}
                  className="tabular-num w-20 rounded-md border border-white/15 bg-[#060B11] px-2.5 py-1 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              )}
            </div>

            <div className="mt-1 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={onDismiss}>
                Cancel
              </SystemButton>
              <SystemButton
                type="submit"
                glowTone="cyan"
                variant="solid"
                disabled={taskName.trim().length === 0}
              >
                Add Task
              </SystemButton>
            </div>
          </form>
        )}

        {/* TAB 2: PROJECT */}
        {tab === 'PROJECT' && (
          <form onSubmit={handleProjectSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-proj-title" className="text-xs font-medium text-[#CBD5E1]">
                Project Title
              </label>
              <input
                id="qc-proj-title"
                type="text"
                autoFocus
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="e.g., Upwork Profile Overhaul or Build Landing Page"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-proj-desc" className="text-xs font-medium text-[#CBD5E1]">
                Goal Summary (Optional)
              </label>
              <input
                id="qc-proj-desc"
                type="text"
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="What does finishing this project unlock for you?"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-proj-rank" className="text-xs font-medium text-[#CBD5E1]">
                  Project Rank
                </label>
                <select
                  id="qc-proj-rank"
                  value={projRank}
                  onChange={(e) => setProjRank(e.target.value as HunterTierRank)}
                  className="rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  {RANKS.map((r) => (
                    <option key={r} value={r}>
                      {r} (+{DUNGEON_RANK_REWARDS[r].xp} XP / +{DUNGEON_RANK_REWARDS[r].gold} G)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-proj-stat" className="text-xs font-medium text-[#CBD5E1]">
                  Primary Attribute
                </label>
                <select
                  id="qc-proj-stat"
                  value={projStat}
                  onChange={(e) => setProjStat(e.target.value as StatType)}
                  className="rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  {Object.values(StatType).map((s) => (
                    <option key={s} value={s}>
                      +{s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-proj-floors" className="text-xs font-medium text-[#CBD5E1]">
                Milestones / Steps (one per line)
              </label>
              <textarea
                id="qc-proj-floors"
                rows={4}
                value={projFloors}
                onChange={(e) => setProjFloors(e.target.value)}
                placeholder={'Outline offer & pricing\nBuild sample portfolio\nSend first 10 pitches'}
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2 text-xs leading-relaxed text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-proj-deadline" className="text-xs font-medium text-[#CBD5E1]">
                Target Deadline (Optional)
              </label>
              <input
                id="qc-proj-deadline"
                type="date"
                value={projDeadline}
                onChange={(e) => setProjDeadline(e.target.value)}
                className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#22D3EE]/25 bg-[#0C1C29] px-3 py-2.5 text-xs text-[#E6EEF5]">
              <input
                type="checkbox"
                checked={setAsMission}
                onChange={(e) => setSetAsMission(e.target.checked)}
                className="h-4 w-4 accent-[#22D3EE]"
              />
              <span>Pin on Home &amp; set as my active Primary Mission</span>
            </label>

            <div className="mt-1 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={onDismiss}>
                Cancel
              </SystemButton>
              <SystemButton
                type="submit"
                glowTone="cyan"
                variant="solid"
                disabled={projTitle.trim().length === 0}
              >
                Create Project
              </SystemButton>
            </div>
          </form>
        )}

        {/* TAB 3: MISSION */}
        {tab === 'MISSION' && (
          <form onSubmit={handleMissionSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-mission-title" className="text-xs font-medium text-[#CBD5E1]">
                Primary Mission Title
              </label>
              <input
                id="qc-mission-title"
                type="text"
                autoFocus
                value={missionTitle}
                onChange={(e) => setMissionTitle(e.target.value)}
                placeholder="e.g., Reddit Posting Service — Client Acquisition"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-metric-label" className="text-xs font-medium text-[#CBD5E1]">
                  Daily Counter Name
                </label>
                <input
                  id="qc-metric-label"
                  type="text"
                  value={metricLabel}
                  onChange={(e) => setMetricLabel(e.target.value)}
                  placeholder="e.g., Client Outreach, Proposals, Lessons"
                  className="rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-metric-action" className="text-xs font-medium text-[#CBD5E1]">
                  +1 Button Label
                </label>
                <input
                  id="qc-metric-action"
                  type="text"
                  value={metricActionLabel}
                  onChange={(e) => setMetricActionLabel(e.target.value)}
                  placeholder="e.g., Sent, Done, Logged"
                  className="rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-mission-target" className="text-xs font-medium text-[#CBD5E1]">
                  Daily Goal
                </label>
                <input
                  id="qc-mission-target"
                  type="number"
                  min={1}
                  max={50}
                  value={dailyTarget}
                  onChange={(e) => setDailyTarget(e.target.value)}
                  className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-mission-wake" className="text-xs font-medium text-[#CBD5E1]">
                  Wake Target
                </label>
                <input
                  id="qc-mission-wake"
                  type="time"
                  value={wakeTarget24}
                  onChange={(e) => setWakeTarget24(e.target.value)}
                  className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-2.5 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qc-mission-cutoff" className="text-xs font-medium text-[#CBD5E1]">
                  Phone Cutoff
                </label>
                <input
                  id="qc-mission-cutoff"
                  type="time"
                  value={bedCutoff24}
                  onChange={(e) => setBedCutoff24(e.target.value)}
                  className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-2.5 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="qc-office-window" className="text-xs font-medium text-[#CBD5E1]">
                Work / Job Schedule Note
              </label>
              <input
                id="qc-office-window"
                type="text"
                value={officeWindowLabel}
                onChange={(e) => setOfficeWindowLabel(e.target.value)}
                placeholder="e.g., 10:00 AM – 6:00 PM · Grameenphone Center"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <p className="tabular-num text-[11px] text-[#9FB0C2]">
              Sleep window: {computeSleepWindowHours(bedCutoff24, wakeTarget24)}h · Updates your
              Home Coach &amp; morning schedule immediately.
            </p>

            <div className="mt-1 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={onDismiss}>
                Cancel
              </SystemButton>
              <SystemButton
                type="submit"
                glowTone="cyan"
                variant="solid"
                disabled={missionTitle.trim().length === 0}
              >
                Save Primary Mission
              </SystemButton>
            </div>
          </form>
        )}
      </div>
    </SystemDialog>
  );
}
