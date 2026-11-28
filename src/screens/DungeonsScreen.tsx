import React, { useState } from 'react';
import {
  Check,
  Clock,
  Pin,
  Plus,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  DungeonProject,
  HunterTierRank,
  StatType,
} from '../types/system';
import { DUNGEON_RANK_REWARDS } from '../logic/systemOsEngine';
import {
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemDivider,
  SystemHeader,
  SystemProgressBar,
} from '../components/SystemComponents';
import dungeonPortalImg from '../assets/images/dungeon_gate_portal_1795812025664.jpg';

interface DungeonsScreenProps {
  dungeons: DungeonProject[];
  huntersFocusActive: boolean;
  onCreateDungeon: (params: {
    title: string;
    description: string;
    rank: HunterTierRank;
    associatedStat: StatType;
    floorTitles: string[];
    deadlineDate: string | null;
  }) => void;
  onToggleFloor: (dungeonId: string, floorId: string) => void;
  onAddFloor: (dungeonId: string, floorTitle: string) => void;
  onTogglePin: (dungeonId: string) => void;
  onDeleteDungeon: (dungeonId: string) => void;
  onStartDungeonRaid: (durationMinutes: number, dungeon: DungeonProject) => void;
}

const RANKS: HunterTierRank[] = ['E-Rank', 'D-Rank', 'C-Rank', 'B-Rank', 'A-Rank', 'S-Rank'];
const RAID_DURATIONS = [25, 50, 90] as const;

export function DungeonsScreen({
  dungeons,
  huntersFocusActive,
  onCreateDungeon,
  onToggleFloor,
  onAddFloor,
  onTogglePin,
  onDeleteDungeon,
  onStartDungeonRaid,
}: DungeonsScreenProps) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedDurationByGate, setSelectedDurationByGate] = useState<Record<string, number>>({});
  const [newFloorByGate, setNewFloorByGate] = useState<Record<string, string>>({});

  // Create Gate form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rank, setRank] = useState<HunterTierRank>('C-Rank');
  const [stat, setStat] = useState<StatType>(StatType.INT);
  const [floorsText, setFloorsText] = useState(
    'Define project blueprint\nBuild core milestone\nTest & ship deliverable',
  );
  const [deadlineDate, setDeadlineDate] = useState('');

  const activeDungeons = dungeons.filter((d) => !d.isCleared);
  const clearedDungeons = dungeons.filter((d) => d.isCleared);

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const floorTitles = floorsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    onCreateDungeon({
      title: title.trim(),
      description: description.trim(),
      rank,
      associatedStat: stat,
      floorTitles,
      deadlineDate: deadlineDate.trim() || null,
    });

    setTitle('');
    setDescription('');
    setRank('C-Rank');
    setStat(StatType.INT);
    setFloorsText('Define project blueprint\nBuild core milestone\nTest & ship deliverable');
    setDeadlineDate('');
    setShowCreateDialog(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <SystemHeader
        title="Dungeons"
        subtitle="Multi-day real-life projects conquered floor by floor through Deep Raids"
        action={
          <SystemButton
            glowTone="cyan"
            variant="solid"
            onClick={() => setShowCreateDialog(true)}
            aria-label="Open New Gate"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Gate</span>
          </SystemButton>
        }
      />

      {/* Cinematic Dungeon Gate Hero Banner */}
      <section className="rpg-panel rpg-panel-cyan relative overflow-hidden rounded-xl">
        <div className="absolute inset-0">
          <img
            src={dungeonPortalImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-50"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#070C13]/95 via-[#070C13]/82 to-[#070C13]/55"
          />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#67E8F9]">
              Project Raid Command
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white">
              {activeDungeons.length} Active Gate{activeDungeons.length === 1 ? '' : 's'} ·{' '}
              <span className="text-[#34D399]">{clearedDungeons.length} Conquered</span>
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#CBD5E1]">
              Break real-life projects into persistent Floors. Complete every floor to defeat the
              Gate Boss for massive XP, Gold, and Hunter Titles.
            </p>
            {huntersFocusActive && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE047]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hunter&apos;s Focus Scroll Active · +50% XP on your next Gate Clear</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Active Dungeons Grid */}
      {activeDungeons.length === 0 ? (
        <SystemCard glowTone="cyan" className="py-10 text-center">
          <p className="font-display text-lg font-bold text-white">No Active Dungeon Gates</p>
          <p className="mt-1 text-xs text-[#9FB0C2]">
            Open a real-life project gate (coding project, exam prep, freelance build, fitness goal)
            and conquer it floor by floor.
          </p>
          <SystemButton
            glowTone="cyan"
            variant="solid"
            onClick={() => setShowCreateDialog(true)}
            className="mt-4"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Open First Gate</span>
          </SystemButton>
        </SystemCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {activeDungeons.map((gate) => {
            const doneCount = gate.floors.filter((f) => f.completed).length;
            const totalFloors = gate.floors.length;
            const bossHpRemaining = Math.max(0, totalFloors - doneCount);
            const rewardInfo = DUNGEON_RANK_REWARDS[gate.rank];
            const raidMin = selectedDurationByGate[gate.id] ?? 25;

            return (
              <SystemCard
                key={gate.id}
                glowTone={gate.isPinned ? 'cyan' : 'gray'}
                className="flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3.5">
                  {/* Gate Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="text-[#67E8F9]">{gate.rank}</span>
                        <span className="text-white/20">·</span>
                        <span className="text-[#FDE047]">+{gate.associatedStat}</span>
                        <span className="text-white/20">·</span>
                        <span className="tabular-num text-[#34D399]">
                          Boss Clear: +{rewardInfo.xp} XP / +{rewardInfo.gold} G
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-lg font-bold text-white">
                        {gate.title}
                      </h3>
                      {gate.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[#9FB0C2]">
                          {gate.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onTogglePin(gate.id)}
                        aria-label={gate.isPinned ? 'Unpin from OS Home' : 'Pin to OS Home'}
                        title={gate.isPinned ? 'Pinned to OS Home' : 'Pin to OS Home'}
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                          gate.isPinned
                            ? 'border-[#22D3EE]/55 bg-[#133245] text-[#67E8F9]'
                            : 'border-white/10 bg-[#0B121B] text-[#677B8E] hover:text-white'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDungeon(gate.id)}
                        aria-label={`Delete dungeon ${gate.title}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#677B8E] hover:bg-[#EF4444]/15 hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Boss Progress Bar */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-[#9FB0C2]">
                      <span>
                        Floors Cleared:{' '}
                        <strong className="tabular-num text-white">
                          {doneCount}/{totalFloors}
                        </strong>{' '}
                        ({bossHpRemaining} left)
                      </span>
                      <span className="tabular-num inline-flex items-center gap-1 text-[#67E8F9]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {gate.focusedMinutesTotal}m raided
                        {gate.deadlineDate ? ` · Due ${gate.deadlineDate}` : ''}
                      </span>
                    </div>
                    <SystemProgressBar
                      progress={totalFloors > 0 ? doneCount / totalFloors : 0}
                      barTone="cyan"
                      label={`${gate.title} floor progress`}
                    />
                  </div>

                  {/* Floor Checklist */}
                  <ul className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0A111A] px-3.5">
                    {gate.floors.map((floor, idx) => (
                      <li key={floor.id} className="py-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleFloor(gate.id, floor.id)}
                          className="flex w-full cursor-pointer items-start gap-2.5 text-left text-xs"
                        >
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                              floor.completed
                                ? 'border-[#10B981] bg-[#10B981] text-[#04140E]'
                                : 'border-[#546E88] bg-[#070C13]'
                            }`}
                          >
                            {floor.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                          </span>
                          <span
                            className={
                              floor.completed
                                ? 'text-[#677B8E] line-through'
                                : 'font-medium text-[#E6EEF5]'
                            }
                          >
                            <span className="tabular-num mr-1.5 text-[11px] text-[#67E8F9]">
                              F{idx + 1}{' '}
                            </span>
                            {floor.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  {/* Inline Add Milestone Floor */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const draft = (newFloorByGate[gate.id] ?? '').trim();
                      if (!draft) return;
                      onAddFloor(gate.id, draft);
                      setNewFloorByGate((prev) => ({ ...prev, [gate.id]: '' }));
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      aria-label={`Add new floor to ${gate.title}`}
                      placeholder="Add new floor milestone..."
                      value={newFloorByGate[gate.id] ?? ''}
                      onChange={(e) =>
                        setNewFloorByGate((prev) => ({ ...prev, [gate.id]: e.target.value }))
                      }
                      className="flex-1 rounded-lg border border-white/[0.08] bg-[#070C13] px-3 py-1.5 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
                    />
                    <SystemButton
                      type="submit"
                      glowTone="gray"
                      disabled={!(newFloorByGate[gate.id] ?? '').trim()}
                      className="min-h-[34px] px-3 py-1"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Floor</span>
                    </SystemButton>
                  </form>
                </div>

                {/* Linked Deep Raid Launcher */}
                <div className="border-t border-white/[0.08] pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-lg border border-white/[0.08] bg-[#0A111A] p-0.5">
                      {RAID_DURATIONS.map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() =>
                            setSelectedDurationByGate((prev) => ({ ...prev, [gate.id]: mins }))
                          }
                          className={`tabular-num cursor-pointer rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            raidMin === mins
                              ? 'bg-[#173548] text-[#67E8F9]'
                              : 'text-[#9FB0C2] hover:text-white'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                    <SystemButton
                      glowTone="cyan"
                      variant="solid"
                      onClick={() => onStartDungeonRaid(raidMin, gate)}
                      className="flex-1"
                    >
                      <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Raid Gate ({raidMin}m)</span>
                    </SystemButton>
                  </div>
                </div>
              </SystemCard>
            );
          })}
        </div>
      )}

      {/* Conquered Gates Trophy Archive */}
      {clearedDungeons.length > 0 && (
        <SystemCard glowTone="gold">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#EAB308]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-white">Conquered Gates Archive</h2>
          </div>
          <SystemDivider glowTone="gold" className="my-3.5" />
          <ul className="divide-y divide-white/[0.06] text-xs">
            {clearedDungeons.map((gate) => (
              <li key={gate.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold text-[#FDE047]">{gate.rank}</span>
                  <span className="mx-2 text-white/20">·</span>
                  <span className="font-semibold text-white">{gate.title}</span>
                </div>
                <div className="tabular-num flex items-center gap-3 text-[#9FB0C2]">
                  <span>{gate.floors.length} Floors</span>
                  <span>·</span>
                  <span>{gate.focusedMinutesTotal}m Focus</span>
                  <span>·</span>
                  <span className="text-[#34D399]">
                    {gate.clearedAt ? new Date(gate.clearedAt).toLocaleDateString() : 'Cleared'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </SystemCard>
      )}

      {/* Create New Dungeon Gate Modal */}
      {showCreateDialog && (
        <SystemDialog
          title="Open New Dungeon Gate"
          subtitle="Turn a real-life project into a multi-floor raid"
          onDismiss={() => setShowCreateDialog(false)}
        >
          <form onSubmit={handleCreateSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="gate-title" className="text-xs font-medium text-[#CBD5E1]">
                Project / Gate Title
              </label>
              <input
                id="gate-title"
                type="text"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ship SaaS MVP or Master Data Structures"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="gate-desc" className="text-xs font-medium text-[#CBD5E1]">
                Objective Summary (Optional)
              </label>
              <input
                id="gate-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does clearing this gate achieve in real life?"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gate-rank" className="text-xs font-medium text-[#CBD5E1]">
                  Gate Rank
                </label>
                <select
                  id="gate-rank"
                  value={rank}
                  onChange={(e) => setRank(e.target.value as HunterTierRank)}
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
                <label htmlFor="gate-stat" className="text-xs font-medium text-[#CBD5E1]">
                  Primary Attribute
                </label>
                <select
                  id="gate-stat"
                  value={stat}
                  onChange={(e) => setStat(e.target.value as StatType)}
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
              <label htmlFor="gate-floors" className="text-xs font-medium text-[#CBD5E1]">
                Dungeon Floors (one milestone per line)
              </label>
              <textarea
                id="gate-floors"
                rows={4}
                value={floorsText}
                onChange={(e) => setFloorsText(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2 text-xs leading-relaxed text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="gate-deadline" className="text-xs font-medium text-[#CBD5E1]">
                Target Deadline (Optional)
              </label>
              <input
                id="gate-deadline"
                type="date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div className="mt-1 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </SystemButton>
              <SystemButton
                type="submit"
                glowTone="cyan"
                variant="solid"
                disabled={title.trim().length === 0}
              >
                Open Gate
              </SystemButton>
            </div>
          </form>
        </SystemDialog>
      )}
    </div>
  );
}
