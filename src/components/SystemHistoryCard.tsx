import { useState } from 'react';
import { History } from 'lucide-react';
import { SystemHistoryCategory, SystemHistoryEvent } from '../types/system';
import { SystemCard, SystemDivider } from './SystemComponents';

interface SystemHistoryCardProps {
  historyLog: SystemHistoryEvent[];
}

type HistoryFilter = 'ALL' | 'PENALTY' | 'BAILOUT' | 'SYSTEM';

const FILTER_LABELS: Record<HistoryFilter, string> = {
  ALL: 'All',
  PENALTY: 'Penalty',
  BAILOUT: 'Bailouts',
  SYSTEM: 'System',
};

export function SystemHistoryCard({ historyLog }: SystemHistoryCardProps) {
  const [filter, setFilter] = useState<HistoryFilter>('ALL');

  const filtered = historyLog.filter((event) => {
    if (filter === 'ALL') return true;
    if (filter === 'PENALTY') return event.category === 'PENALTY';
    if (filter === 'BAILOUT') return event.category === 'BAILOUT';
    return (
      event.category === 'IBADAH' ||
      event.category === 'QUEST' ||
      event.category === 'LEVEL' ||
      event.category === 'DUNGEON' ||
      event.category === 'SHOP' ||
      event.category === 'OS'
    );
  });

  const severityAccent: Record<SystemHistoryEvent['severity'], string> = {
    CRITICAL: 'text-[#FCA5A5]',
    WARNING: 'text-[#FDE047]',
    SUCCESS: 'text-[#34D399]',
    INFO: 'text-[#67E8F9]',
  };

  const categoryLabels: Record<SystemHistoryCategory, string> = {
    PENALTY: 'Penalty',
    BAILOUT: 'Bailout',
    IBADAH: 'Ibadah',
    QUEST: 'Quest',
    LEVEL: 'Level',
    DUNGEON: 'Dungeon',
    SHOP: 'Shop',
    OS: 'System OS',
  };

  return (
    <SystemCard glowTone="cyan">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">System History</h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Penalty Zone sanctions, Deep Raid bailouts, and daily evaluations
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
          <History className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span className="tabular-num font-medium">{historyLog.length}</span>
        </div>
      </div>

      <div className="my-4">
        <SystemDivider glowTone="gray" />
      </div>

      {/* Clean Segmented Tabs */}
      <div
        className="grid grid-cols-4 rounded-xl bg-white/[0.03] p-1"
        role="tablist"
        aria-label="History filters"
      >
        {(['ALL', 'PENALTY', 'BAILOUT', 'SYSTEM'] as HistoryFilter[]).map((tab) => {
          const selected = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setFilter(tab)}
              className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium transition-all ${
                selected
                  ? 'bg-[#162033] text-white shadow-sm'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {FILTER_LABELS[tab]}
            </button>
          );
        })}
      </div>

      <div className="mt-4 max-h-64 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#64748B]">
            No system events recorded in this category yet.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {filtered.slice(0, 25).map((event) => {
              const timeStr = new Date(event.timestamp).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              });
              return (
                <li key={event.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`font-semibold ${severityAccent[event.severity]}`}>
                      {categoryLabels[event.category]}
                    </span>
                    <span className="tabular-num text-[#64748B]">
                      {event.date} · {timeStr}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#E2E8F0]">{event.message}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </SystemCard>
  );
}
