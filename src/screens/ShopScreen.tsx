import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Clock,
  Coins,
  Flame,
  Lock,
  Moon,
  Plus,
  ScrollText,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActiveBuffsInventory,
  ActiveStatPerks,
  Reward,
  RpgShopItemId,
} from '../types/system';
import {
  BLUEPRINT_STORE_PRESETS,
  calculateDiscountedRewardCost,
} from '../logic/rankAndPerksEngine';
import {
  HUNTER_TITLES_CATALOG,
  RPG_SHOP_CATALOG,
} from '../logic/systemOsEngine';
import {
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemProgressBar,
} from '../components/SystemComponents';

function RpgItemMedallion({ itemId }: { itemId: RpgShopItemId }) {
  if (itemId === 'iron_will') {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#22D3EE]/50 bg-gradient-to-b from-[#173042] to-[#0B1722] text-[#67E8F9] shadow-[inset_0_1px_0_rgba(165,243,252,0.22),0_6px_16px_rgba(0,0,0,0.5)]">
        <Shield className="h-7 w-7" aria-hidden="true" />
      </div>
    );
  }
  if (itemId === 'gold_rush') {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#EAB308]/55 bg-gradient-to-b from-[#33270D] to-[#171106] text-[#FDE047] shadow-[inset_0_1px_0_rgba(254,240,138,0.25),0_6px_16px_rgba(0,0,0,0.5)]">
        <Flame className="h-7 w-7" aria-hidden="true" />
      </div>
    );
  }
  if (itemId === 'hunters_focus') {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/55 bg-gradient-to-b from-[#162C42] to-[#0B1522] text-[#7DD3FC] shadow-[inset_0_1px_0_rgba(186,230,253,0.22),0_6px_16px_rgba(0,0,0,0.5)]">
        <ScrollText className="h-7 w-7" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#94A3B8]/45 bg-gradient-to-b from-[#1E2536] to-[#0D111B] text-[#CBD5E1] shadow-[inset_0_1px_0_rgba(226,232,240,0.18),0_6px_16px_rgba(0,0,0,0.5)]">
      <Moon className="h-7 w-7" aria-hidden="true" />
    </div>
  );
}

interface ShopScreenProps {
  rewards: Reward[];
  userGold: number;
  userLevel: number;
  isGoldFrozen: boolean;
  perks: ActiveStatPerks;
  rpgBuffs: ActiveBuffsInventory;
  equippedTitle: string;
  unlockedTitles: string[];
  freeDistractionMinutesUsed: number;
  onAddReward: (name: string, goldCost: number, durationMinutes?: number) => void;
  onDeleteReward: (rewardId: number) => void;
  onPurchaseReward: (rewardId: number) => void;
  onPurchaseRpgItem: (itemId: RpgShopItemId) => string | null;
  onEquipTitle: (title: string) => void;
  onLoadBlueprintPresets: () => void;
  onUseFreeDistractionMinutes: (minutes: number) => void;
}

type ShopCategoryTab = 'PASSES' | 'CONSUMABLES' | 'SPECIAL' | 'TITLES';

export function ShopScreen({
  rewards,
  userGold,
  userLevel,
  isGoldFrozen,
  perks,
  rpgBuffs,
  equippedTitle,
  unlockedTitles,
  freeDistractionMinutesUsed,
  onAddReward,
  onDeleteReward,
  onPurchaseReward,
  onPurchaseRpgItem,
  onEquipTitle,
  onLoadBlueprintPresets,
  onUseFreeDistractionMinutes,
}: ShopScreenProps) {
  const [activeCat, setActiveCat] = useState<ShopCategoryTab>('PASSES');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCost, setNewCost] = useState('40');
  const [newDuration, setNewDuration] = useState('30');
  const [shopError, setShopError] = useState<string | null>(null);

  const inGoldDebt = userGold < 0;
  const effectiveLocked = isGoldFrozen || inGoldDebt;
  const shadowCloakActive = Boolean(
    rpgBuffs.shadowCloakUntil && rpgBuffs.shadowCloakUntil > Date.now(),
  );
  const totalTaxDiscount = Math.min(
    40,
    perks.senGoldTaxDiscountPercent + (shadowCloakActive ? 10 : 0),
  );

  const existingPresetCodes = new Set(rewards.map((r) => r.presetCode).filter(Boolean));
  const missingPresetCount = BLUEPRINT_STORE_PRESETS.filter(
    (p) => !existingPresetCodes.has(p.presetCode),
  ).length;

  const remainingFreeMin = Math.max(
    0,
    perks.senFreeDistractionMinutesPerDay - freeDistractionMinutesUsed,
  );
  const freeMinRatio =
    perks.senFreeDistractionMinutesPerDay > 0
      ? remainingFreeMin / perks.senFreeDistractionMinutesPerDay
      : 0;

  const handleAddSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const cost = Math.max(5, parseInt(newCost, 10) || 40);
    const dur = parseInt(newDuration, 10);
    onAddReward(trimmed, cost, Number.isFinite(dur) && dur > 0 ? dur : undefined);
    setNewName('');
    setNewCost('40');
    setNewDuration('30');
    setShowAddDialog(false);
  };

  const handleBuyRpgItem = (itemId: RpgShopItemId) => {
    const err = onPurchaseRpgItem(itemId);
    setShopError(err);
  };

  const shopItemsForTab = RPG_SHOP_CATALOG.filter((item) => item.category === activeCat);

  return (
    <div className="flex flex-col gap-5">
      {/* Top SYSTEM SHOP Header Matching Dark Fantasy Mockup */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider text-[#F0F7FF] sm:text-3xl">
            SYSTEM SHOP
          </h1>
          <p className="mt-0.5 text-xs text-[#9FB0C2]">
            Unlock timed Dopamine Vault passes, RPG buffs, and Hunter Titles with earned Gold
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`rpg-stat-plate flex items-center gap-2 rounded-lg px-3.5 py-2 ${
              inGoldDebt ? 'border-[#EF4444]/50' : 'border-[#EAB308]/45'
            }`}
          >
            <Coins
              className={`h-4 w-4 ${inGoldDebt ? 'text-[#EF4444]' : 'text-[#EAB308]'}`}
              aria-hidden="true"
            />
            <span
              className={`tabular-num font-display text-lg font-bold ${
                inGoldDebt ? 'text-[#FCA5A5]' : 'text-[#FDE047]'
              }`}
            >
              {userGold} G
            </span>
          </div>
          {activeCat === 'PASSES' && (
            <SystemButton
              glowTone="gold"
              variant="solid"
              onClick={() => setShowAddDialog(true)}
              aria-label="Add Reward Pass"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">New Pass</span>
            </SystemButton>
          )}
        </div>
      </header>

      {/* Reference-Inspired Segmented Category Rail: PASSES | CONSUMABLES | SPECIAL | TITLES */}
      <div
        className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-[#090F17] p-1"
        role="tablist"
        aria-label="System Shop categories"
      >
        {(
          [
            { id: 'PASSES', label: 'PASSES' },
            { id: 'CONSUMABLES', label: 'CONSUMABLES' },
            { id: 'SPECIAL', label: 'SPECIAL' },
            { id: 'TITLES', label: 'TITLES' },
          ] as { id: ShopCategoryTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeCat === tab.id}
            onClick={() => {
              setActiveCat(tab.id);
              setShopError(null);
            }}
            className={`cursor-pointer truncate rounded-lg px-2 py-2.5 text-[11px] font-bold tracking-wider transition-colors sm:text-xs ${
              activeCat === tab.id
                ? 'border border-[#22D3EE]/40 bg-[#152838] text-[#67E8F9]'
                : 'border border-transparent text-[#9FB0C2] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Freeze / Debt / Error Alerts */}
      {isGoldFrozen && (
        <SystemCard glowTone="red">
          <div className="flex items-start gap-3 text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#FCA5A5]">Shop Frozen — Ibadah Qada Debt Active</p>
              <p className="mt-0.5 text-[#9FB0C2]">
                Log make-up Qada prayers in Quests → Layer 0 to unlock Gold spending.
              </p>
            </div>
          </div>
        </SystemCard>
      )}

      {inGoldDebt && (
        <SystemCard glowTone="red">
          <div className="flex items-start gap-3 text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#FCA5A5]">
                Sanction P1: Gold Debt ({Math.abs(userGold)} G Owed)
              </p>
              <p className="mt-0.5 text-[#9FB0C2]">
                Clear your Survival Quest (+30 G) or earn Gold through Quests &amp; Deep Raids.
              </p>
            </div>
          </div>
        </SystemCard>
      )}

      {shopError && (
        <p
          role="alert"
          className="rounded-lg border border-[#EF4444]/40 bg-[#230E13] px-4 py-2.5 text-xs font-medium text-[#FCA5A5]"
        >
          {shopError}
        </p>
      )}

      {/* TAB 1: TIMED VAULT ACCESS PASSES & SEN DISTRACTION SHIELD */}
      {activeCat === 'PASSES' && (
        <div className="flex flex-col gap-5">
          {/* SEN Distraction Shield Bar */}
          <SystemCard glowTone="cyan">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#67E8F9]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>SEN Distraction Shield</span>
                {shadowCloakActive && (
                  <span className="text-[#FDE047]">· Shadow Cloak (-10% Extra)</span>
                )}
              </div>
              <span className="tabular-num text-xs font-semibold text-[#34D399]">
                -{totalTaxDiscount}% Total Tax · {remainingFreeMin}/
                {perks.senFreeDistractionMinutesPerDay}m Free
              </span>
            </div>

            <div className="mt-3">
              <SystemProgressBar
                progress={freeMinRatio}
                barTone="cyan"
                label="Daily free distraction minutes remaining"
              />
            </div>

            {perks.senFreeDistractionMinutesPerDay > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#9FB0C2]">
                  Claiming starts a live timed Vault unlock pass on your OS Home screen.
                </span>
                <SystemButton
                  glowTone="cyan"
                  disabled={remainingFreeMin <= 0 || effectiveLocked}
                  onClick={() => onUseFreeDistractionMinutes(Math.min(5, remainingFreeMin))}
                  className="min-h-[36px] px-3 py-1.5"
                >
                  {remainingFreeMin > 0
                    ? `Activate ${Math.min(5, remainingFreeMin)}m Free Vault Pass`
                    : '0m Remaining Today'}
                </SystemButton>
              </div>
            )}
          </SystemCard>

          {missingPresetCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAB308]/30 bg-[#1B1509] px-4 py-3 text-xs">
              <span className="text-[#FDE047]">
                {missingPresetCount} official Vault pass preset{missingPresetCount === 1 ? '' : 's'}{' '}
                available to restore.
              </span>
              <SystemButton glowTone="gold" onClick={onLoadBlueprintPresets}>
                Restore Presets
              </SystemButton>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {rewards.map((reward) => {
              const effectiveCost = calculateDiscountedRewardCost(
                reward.goldCost,
                totalTaxDiscount,
              );
              const hasDiscount = effectiveCost < reward.goldCost;
              const canAfford = userGold >= effectiveCost && !effectiveLocked;
              const cleanName = reward.name.replace(/^\[E2-[^\]]+\]\s*/, '');

              return (
                <SystemCard
                  key={reward.id}
                  glowTone={canAfford ? 'gold' : 'gray'}
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#FDE047]">
                        {reward.durationMinutes ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {reward.durationMinutes}m Vault Unlock
                          </span>
                        ) : (
                          <span>Leisure Reward</span>
                        )}
                        <span className="text-white/20">·</span>
                        <span className="text-[#9FB0C2]">Used {reward.purchaseCount}×</span>
                      </div>
                      <h3 className="font-display mt-1 text-base font-bold text-white">
                        {cleanName}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteReward(reward.id)}
                      aria-label={`Delete reward ${cleanName}`}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#677B8E] hover:bg-[#EF4444]/15 hover:text-[#FCA5A5]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
                    <div className="flex items-baseline gap-2">
                      <span className="tabular-num font-display text-xl font-bold text-[#FDE047]">
                        {effectiveCost} G
                      </span>
                      {hasDiscount && (
                        <span className="tabular-num text-xs text-[#677B8E] line-through">
                          {reward.goldCost} G
                        </span>
                      )}
                    </div>
                    <SystemButton
                      glowTone="gold"
                      variant={canAfford ? 'solid' : 'subtle'}
                      disabled={!canAfford}
                      onClick={() => onPurchaseReward(reward.id)}
                    >
                      Buy Pass
                    </SystemButton>
                  </div>
                </SystemCard>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2 & 3: RPG CONSUMABLES & SPECIAL ARTIFACTS */}
      {(activeCat === 'CONSUMABLES' || activeCat === 'SPECIAL') && (
        <div className="flex flex-col gap-3.5">
          {shopItemsForTab.map((item) => {
            const levelLocked = userLevel < item.minLevel;
            const canBuy = !levelLocked && !effectiveLocked && userGold >= item.goldCost;
            const ownedTag =
              item.id === 'iron_will' && rpgBuffs.ironWillCharges > 0
                ? `Owned: ${rpgBuffs.ironWillCharges}`
                : item.id === 'gold_rush' && rpgBuffs.goldRushActive
                  ? 'Active'
                  : item.id === 'hunters_focus' && rpgBuffs.huntersFocusActive
                    ? 'Active'
                    : item.id === 'shadow_cloak' && shadowCloakActive
                      ? 'Active (24h)'
                      : null;

            return (
              <div
                key={item.id}
                className={`rpg-panel flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 ${
                  levelLocked ? 'opacity-75' : 'rpg-panel-gold'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <RpgItemMedallion itemId={item.id} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-white">{item.name}</h3>
                      {ownedTag && (
                        <span className="text-xs font-semibold text-[#34D399]">· {ownedTag}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#9FB0C2]">{item.subtitle}</p>
                    <p className="tabular-num mt-1 text-xs font-bold text-[#FDE047]">
                      {levelLocked ? `Unlocks at Level ${item.minLevel}` : `${item.goldCost} G`}
                    </p>
                  </div>
                </div>

                <SystemButton
                  glowTone={levelLocked ? 'gray' : 'gold'}
                  variant={canBuy ? 'solid' : 'subtle'}
                  disabled={!canBuy}
                  onClick={() => handleBuyRpgItem(item.id)}
                >
                  {levelLocked ? (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lvl {item.minLevel}</span>
                    </>
                  ) : (
                    <span>Buy</span>
                  )}
                </SystemButton>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: HUNTER TITLES */}
      {activeCat === 'TITLES' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {HUNTER_TITLES_CATALOG.map((def) => {
            const isUnlocked = unlockedTitles.includes(def.title);
            const isEquipped = equippedTitle === def.title;
            return (
              <div
                key={def.id}
                className={`rpg-panel flex items-center justify-between gap-3 rounded-xl p-4 ${
                  isEquipped ? 'rpg-panel-cyan' : ''
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Award
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      isEquipped
                        ? 'text-[#22D3EE]'
                        : isUnlocked
                          ? 'text-[#EAB308]'
                          : 'text-[#677B8E]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-white">{def.title}</h3>
                    <p className="mt-0.5 text-xs text-[#9FB0C2]">{def.requirementLabel}</p>
                  </div>
                </div>

                {isEquipped ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#67E8F9]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Equipped</span>
                  </span>
                ) : isUnlocked ? (
                  <SystemButton
                    glowTone="cyan"
                    onClick={() => onEquipTitle(def.title)}
                    className="min-h-[34px] px-3 py-1"
                  >
                    Equip
                  </SystemButton>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#677B8E]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Locked</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Custom Pass Modal */}
      {showAddDialog && (
        <SystemDialog
          title="Add Vault Pass / Reward"
          subtitle="Price guilt-free leisure or app unlocks in earned Gold"
          onDismiss={() => setShowAddDialog(false)}
        >
          <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="shop-reward-name" className="text-xs font-medium text-[#CBD5E1]">
                Pass / Reward Name
              </label>
              <input
                id="shop-reward-name"
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., 45m Anime Episode Pass"
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#EAB308] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="shop-reward-cost" className="text-xs font-medium text-[#CBD5E1]">
                  Gold Cost
                </label>
                <input
                  id="shop-reward-cost"
                  type="text"
                  inputMode="numeric"
                  value={newCost}
                  onChange={(e) => setNewCost(e.target.value.replace(/\D/g, ''))}
                  className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white focus:border-[#EAB308] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="shop-reward-dur" className="text-xs font-medium text-[#CBD5E1]">
                  Timer Minutes (Optional)
                </label>
                <input
                  id="shop-reward-dur"
                  type="text"
                  inputMode="numeric"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value.replace(/\D/g, ''))}
                  placeholder="30"
                  className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white focus:border-[#EAB308] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-1 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={() => setShowAddDialog(false)}>
                Cancel
              </SystemButton>
              <SystemButton
                type="submit"
                glowTone="gold"
                variant="solid"
                disabled={newName.trim().length === 0}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create Pass</span>
              </SystemButton>
            </div>
          </form>
        </SystemDialog>
      )}
    </div>
  );
}
