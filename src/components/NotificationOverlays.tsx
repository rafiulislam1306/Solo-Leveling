import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Coins,
  Footprints,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { SystemNotification } from '../types/system';
import { SystemButton, SystemDialog, SystemDivider } from './SystemComponents';

interface NotificationOverlaysProps {
  notification: SystemNotification | null;
  onDismiss: () => void;
}

export function NotificationOverlays({ notification, onDismiss }: NotificationOverlaysProps) {
  if (!notification) {
    return null;
  }

  if (notification.type === 'LEVEL_UP') {
    return (
      <SystemDialog title="Level Up" subtitle="System detected a Hunter advancement" onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-5 text-center">
          <Award className="h-10 w-10 text-[#EAB308]" aria-hidden="true" />

          <div className="flex items-center justify-center gap-3 font-display font-bold">
            <span className="tabular-num text-2xl text-[#677B8E]">Lv. {notification.oldLevel}</span>
            <span className="text-xl text-[#EAB308]">→</span>
            <span className="tabular-num text-4xl text-[#FDE047]">Lv. {notification.newLevel}</span>
          </div>

          <div className="text-sm font-semibold text-[#67E8F9]">
            Current Hunter Rank: {notification.rank}
          </div>

          <p className="text-xs text-[#9FB0C2]">
            All five core attributes (STR, VIT, AGI, INT, SEN) increased by +1.
          </p>

          <SystemButton glowTone="gold" variant="solid" onClick={onDismiss} className="w-full">
            Confirm
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'DUNGEON_CLEARED') {
    return (
      <SystemDialog title="Dungeon Gate Cleared" subtitle={`${notification.rank} Project Conquered`} onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-4 text-center">
          <Swords className="h-10 w-10 text-[#22D3EE]" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-white">{notification.dungeonTitle}</p>
          <div className="flex items-center justify-center gap-6 text-sm font-semibold">
            <span className="tabular-num text-[#67E8F9]">+{notification.xp} XP</span>
            <span className="tabular-num text-[#FDE047]">+{notification.gold} G</span>
          </div>
          <p className="text-xs text-[#9FB0C2]">
            Recorded permanently in your Conquered Gates archive.
          </p>
          <SystemButton glowTone="cyan" variant="solid" onClick={onDismiss} className="w-full">
            Claim Boss Loot
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'ITEM_ACQUIRED') {
    return (
      <SystemDialog title="System Item Acquired" onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-4 text-center">
          <Sparkles className="h-9 w-9 text-[#22D3EE]" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-white">{notification.itemName}</p>
          <p className="text-xs leading-relaxed text-[#9FB0C2]">{notification.effectSummary}</p>
          <SystemButton glowTone="cyan" variant="solid" onClick={onDismiss} className="w-full">
            Confirm
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'QUEST_COMPLETED') {
    return (
      <SystemDialog title="Quest Completed" onDismiss={onDismiss}>
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-[#34D399]">Objective Cleared</p>
              <p className="font-display mt-0.5 text-base font-bold text-white">
                {notification.questName}
              </p>
            </div>
          </div>

          <SystemDivider glowTone="gray" />

          <div className="divide-y divide-white/[0.06] text-sm">
            <div className="flex justify-between py-2">
              <span className="text-[#9FB0C2]">Experience</span>
              <span className="tabular-num font-semibold text-white">+{notification.xp} XP</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#9FB0C2]">Gold Earned</span>
              <span className="tabular-num font-semibold text-[#FDE047]">+{notification.gold} G</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#9FB0C2]">Attribute Gain</span>
              <span className="tabular-num font-semibold text-[#34D399]">
                +{notification.statIncrease} {notification.statType}
              </span>
            </div>
          </div>

          <SystemButton glowTone="green" variant="solid" onClick={onDismiss} className="mt-1 w-full">
            Collect Rewards
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'IBADAH_DEBT_ALERT') {
    return (
      <SystemDialog title="Ibadah Debt Triggered" onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-4 text-center">
          <AlertTriangle className="h-9 w-9 text-[#EF4444]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#FCA5A5]">
            {notification.missedCount} missed prayer{notification.missedCount === 1 ? '' : 's'}{' '}
            detected. Dopamine Vault &amp; Shop are frozen.
          </p>

          <p className="tabular-num font-display text-2xl font-bold text-[#EF4444]">
            Total Qada Debt: {notification.totalDebt}
          </p>

          <p className="text-xs text-[#9FB0C2]">
            Evaluated: {notification.evaluatedDates.join(', ')}. Log Qada make-up prayers in Layer 0
            to restore System Shop access.
          </p>

          <SystemButton glowTone="red" variant="solid" onClick={onDismiss} className="w-full">
            Acknowledge
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'IBADAH_DAY_CLEARED') {
    return (
      <SystemDialog title="Layer 0 Synchronized" onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-4 text-center">
          <CheckCircle2 className="h-9 w-9 text-[#10B981]" aria-hidden="true" />
          <p className="text-sm text-[#E6EEF5]">
            All 5 daily prayers secured for{' '}
            <span className="tabular-num font-semibold text-white">{notification.date}</span>.
          </p>
          <SystemButton glowTone="green" variant="solid" onClick={onDismiss} className="w-full">
            Confirm
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'STEP_LEVEL_UP') {
    return (
      <SystemDialog title="Step Baseline Evolved" onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-4 text-center">
          <Footprints className="h-9 w-9 text-[#10B981]" aria-hidden="true" />
          <p className="text-xs text-[#9FB0C2]">
            3 consecutive step targets cleared. Your daily step target has permanently scaled.
          </p>

          <div className="flex items-center justify-center gap-3 font-display font-bold">
            <span className="tabular-num text-xl text-[#677B8E]">
              {notification.oldTarget.toLocaleString()}
            </span>
            <span className="text-lg text-[#22D3EE]">→</span>
            <span className="tabular-num text-3xl text-[#34D399]">
              {notification.newTarget.toLocaleString()}
            </span>
          </div>

          <p className="text-xs text-[#9FB0C2]">
            Progressive overload continues toward the 8,000 optimal daily baseline ceiling.
          </p>

          <SystemButton glowTone="green" variant="solid" onClick={onDismiss} className="w-full">
            Accept Evolution
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'MORNING_BOOT_COMPLETE') {
    return (
      <SystemDialog title="Morning Boot Complete" onDismiss={onDismiss}>
        <div className="flex flex-col items-center gap-4 text-center">
          <Sparkles className="h-9 w-9 text-[#10B981]" aria-hidden="true" />
          <p className="text-sm text-[#E6EEF5]">
            Baseline morning habits synchronized. OS notification shield deactivated.
          </p>
          <p className="tabular-num text-xs font-semibold text-[#FDE047]">
            +15 XP · +10 G · +1 SEN
          </p>
          <SystemButton glowTone="green" variant="solid" onClick={onDismiss} className="w-full">
            Confirm
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'PENALTY_ZONE_ACTIVATED') {
    return (
      <SystemDialog title="Penalty Zone Activated" onDismiss={onDismiss}>
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-[#FCA5A5]">
              Core Daily Quest incomplete ({notification.failedCount} missed on{' '}
              {notification.sourceDate}). Layer 3 sanctions have been deployed.
            </p>
          </div>

          <div className="divide-y divide-white/[0.06] rounded-lg border border-[#EF4444]/35 bg-[#190B0E] px-4 py-1 text-xs">
            <div className="py-2.5 text-white">
              <strong className="text-[#FCA5A5]">P1 Gold Debt:</strong> -{notification.goldDeducted} G
              deducted (Balance: {notification.newGold} G)
            </div>
            <div className="py-2.5 text-white">
              <strong className="text-[#FCA5A5]">P2 Lockout:</strong> Morning Boot extended 2h → 3h
            </div>
            <div className="py-2.5 text-white">
              <strong className="text-[#FCA5A5]">P3 Survival Quest:</strong> Clear before 12:00 PM
            </div>
            {notification.senDecayed > 0 && (
              <div className="py-2.5 text-[#FDE047]">
                -{notification.senDecayed} SEN decayed (restorable via Survival Quest)
              </div>
            )}
          </div>

          <SystemButton glowTone="red" variant="solid" onClick={onDismiss} className="w-full">
            Enter Penalty Zone
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'SURVIVAL_QUEST_CLEARED') {
    return (
      <SystemDialog title="Survival Quest Cleared" onDismiss={onDismiss}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#34D399]">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {notification.option === 'SQUATS'
                ? 'Bodyweight Squats Redemption Complete'
                : 'Autonomic Meditation Complete'}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06] text-xs">
            <div className="flex justify-between py-2.5">
              <span className="text-[#9FB0C2]">Gold Debt Wiped</span>
              <span className="tabular-num font-semibold text-[#FDE047]">
                +{notification.goldRestored} G
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#9FB0C2]">Morning Boot Lockout</span>
              <span className="font-semibold text-[#67E8F9]">Restored to 2h</span>
            </div>
            {notification.senRestored > 0 && (
              <div className="flex justify-between py-2.5">
                <span className="text-[#9FB0C2]">Sense Restored</span>
                <span className="tabular-num font-semibold text-[#34D399]">
                  +{notification.senRestored} SEN
                </span>
              </div>
            )}
          </div>

          <SystemButton glowTone="green" variant="solid" onClick={onDismiss} className="w-full">
            Exit Penalty Zone
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  if (notification.type === 'VIT_SHIELD_DEPLOYED') {
    return (
      <SystemDialog title="Shield Deployed" onDismiss={onDismiss}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#67E8F9]">
            <Shield className="h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            <span>Penalty sanctions absorbed cleanly</span>
          </div>

          <div className="divide-y divide-white/[0.06] text-xs">
            <div className="flex justify-between py-2.5">
              <span className="text-[#9FB0C2]">Penalty Refunded</span>
              <span className="tabular-num font-semibold text-[#FDE047]">
                +{notification.goldRefunded} G
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#9FB0C2]">Sense Restored</span>
              <span className="tabular-num font-semibold text-[#34D399]">
                +{notification.senRestored} SEN
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#9FB0C2]">Charges Remaining</span>
              <span className="tabular-num font-semibold text-white">
                {notification.remainingShields}
              </span>
            </div>
          </div>

          <SystemButton glowTone="cyan" variant="solid" onClick={onDismiss} className="w-full">
            Confirm
          </SystemButton>
        </div>
      </SystemDialog>
    );
  }

  return (
    <SystemDialog title="Pass & Reward Redeemed" onDismiss={onDismiss}>
      <div className="flex flex-col items-center gap-4 text-center">
        <Coins className="h-9 w-9 text-[#EAB308]" aria-hidden="true" />
        <div>
          <p className="text-xs text-[#9FB0C2]">You have redeemed</p>
          <p className="font-display mt-1 text-lg font-bold text-white">
            {notification.rewardName}
          </p>
        </div>
        <p className="tabular-num text-base font-semibold text-[#FDE047]">
          -{notification.cost} G Deducted
        </p>
        <SystemButton glowTone="gold" variant="solid" onClick={onDismiss} className="w-full">
          Done
        </SystemButton>
      </div>
    </SystemDialog>
  );
}
