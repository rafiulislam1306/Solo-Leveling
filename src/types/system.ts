export enum QuestDifficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export enum StatType {
  STR = 'STR',
  VIT = 'VIT',
  AGI = 'AGI',
  INT = 'INT',
  SEN = 'SEN',
}

export enum ActiveTab {
  OS = 'OS',
  STATUS = 'STATUS',
  QUESTS = 'QUESTS',
  DUNGEONS = 'DUNGEONS',
  SHOP = 'SHOP',
}

export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const PRAYER_NAMES: readonly PrayerName[] = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
] as const;

export interface RewardScheme {
  xpReward: number;
  goldReward: number;
  statIncrease: number;
}

export interface CharacterStats {
  id: number;
  level: number;
  xp: number;
  gold: number;
  str: number;
  vit: number;
  agi: number;
  intel: number;
  sen: number;
  equippedTitle: string;
  ibadahDebt: number;
  isGoldFrozen: boolean;
}

export type PrayerCalculationMethod =
  | 'KARACHI'
  | 'MUSLIM_WORLD_LEAGUE'
  | 'EGYPTIAN'
  | 'UMM_AL_QURA'
  | 'NORTH_AMERICA'
  | 'SINGAPORE';

export interface PrayerLocationSettings {
  cityLabel: string;
  latitude: number;
  longitude: number;
  method: PrayerCalculationMethod;
}

export interface IbadahRecord {
  date: string; // YYYY-MM-DD
  fajrCompleted: boolean;
  dhuhrCompleted: boolean;
  asrCompleted: boolean;
  maghribCompleted: boolean;
  ishaCompleted: boolean;
  qadaRequired: number;
  evaluated?: boolean;
}

export type QuestCadence = 'ONCE' | 'DAILY' | 'WEEKLY';

export interface Quest {
  id: number;
  name: string;
  difficulty: QuestDifficulty;
  isCounter: boolean;
  targetValue: number;
  currentValue: number;
  associatedStat: StatType;
  isCompleted: boolean;
  lastCompletedTimestamp: number;
  cadence?: QuestCadence;
  dueDate?: string | null;
  projectId?: string | null;
  rewardClaimedPeriod?: string | null;
}

export type StorePresetCode = 'E2-Gaming' | 'E2-Streaming' | 'E2-CheatMeal' | 'E2-Social';

export interface Reward {
  id: number;
  name: string;
  goldCost: number;
  purchaseCount: number;
  presetCode?: StorePresetCode;
  durationMinutes?: number; // Timed Dopamine Vault pass duration
  linkedAppId?: string;
}

export type AppTier = 'ESSENTIAL' | 'INTENTIONAL' | 'VAULT';

export interface ManagedApp {
  id: string;
  name: string;
  category: string;
  tier: AppTier;
  passCostGold?: number; // For Tier 3 Vault apps
  passDurationMinutes?: number;
}

export interface ActiveAppSession {
  id: string;
  appId: string;
  appName: string;
  kind: 'INTENTIONAL' | 'GOLD_PASS' | 'FREE_LEISURE';
  purpose: string;
  startedAt: number;
  expiresAt: number;
}

export interface DungeonFloor {
  id: string;
  title: string;
  completed: boolean;
}

export interface DungeonProject {
  id: string;
  title: string;
  description: string;
  rank: HunterTierRank;
  associatedStat: StatType;
  floors: DungeonFloor[];
  deadlineDate: string | null;
  focusedMinutesTotal: number;
  isCleared: boolean;
  clearedAt: number | null;
  createdAt: number;
  isPinned: boolean;
}

export type RpgShopItemId = 'iron_will' | 'gold_rush' | 'hunters_focus' | 'shadow_cloak';

export interface ActiveBuffsInventory {
  ironWillCharges: number; // Saves streak / absorbs Penalty Zone once
  goldRushActive: boolean; // 2x Focus Gold on next Deep Raid
  huntersFocusActive: boolean; // +50% XP on next Dungeon clear
  shadowCloakUntil: number | null; // Extended distraction shield timestamp
}

export type CorePillarId =
  | 'PHYSICAL'
  | 'HYDRATION'
  | 'FOCUS'
  | 'CURFEW'
  | 'SUNLIGHT'
  | 'CAFFEINE'
  | 'WARM_LIGHT'
  | 'MORNING_BOOT';

export interface BackgroundSettings {
  notificationsEnabled: boolean;
  prayerAlertsEnabled: boolean;
  timerAlertsEnabled: boolean;
  sessionExpiryAlertsEnabled: boolean;
  curfewAlertsEnabled: boolean;
  wakeLockDuringRaid: boolean;
  appBadgeEnabled: boolean;
}

export type CoachingMode = 'ADAPTIVE_COACH' | 'STRICT_SYSTEM';

export type EnergyMode = 'HIGH' | 'NORMAL' | 'LOW';

export type SpiralTrigger =
  | 'OVERWHELMED'
  | 'BORED_SCROLL'
  | 'ARGUMENT_STRESS'
  | 'MONEY_WORRY'
  | 'NO_PLAN'
  | 'EXHAUSTED';

export type SpiralActionTaken = 'MICRO_WIN_5M' | 'COOLDOWN_15M' | 'STEP_AWAY';

export interface SpiralLogEntry {
  id: string;
  date: string;
  timestamp: number;
  trigger: SpiralTrigger;
  actionTaken: SpiralActionTaken;
}

export interface PrimaryMissionConfig {
  title: string;
  dailyOutreachTarget: number;
  metricLabel?: string; // e.g. "Client Outreach", "Proposals Sent", "Deep Blocks"
  metricActionLabel?: string; // e.g. "Sent", "Done"
  wakeTarget24: string; // e.g. "06:00"
  bedCutoff24: string; // e.g. "00:30"
  officeWindowLabel: string; // e.g. "10:00 AM – 6:00 PM"
}

export interface DailyCoachPlan {
  date: string;
  energyMode: EnergyMode;
  morningStep: string;
  tomorrowStep: string;
  outreachDone: number;
  plannedLeisureMinutes: number;
  plannedLeisureUsed: boolean;
  nightLockCompleted: boolean;
  cutoffHonored: boolean;
}

export interface WelcomeBackState {
  missedDaysCount: number;
  lastActiveDate: string;
  dismissed: boolean;
  loggedReason: SpiralTrigger | null;
}

export interface AdaptiveCoachState {
  mission: PrimaryMissionConfig;
  dailyPlansByDate: Record<string, DailyCoachPlan>;
  spiralLogs: SpiralLogEntry[];
  welcomeBack: WelcomeBackState | null;
}

export interface UserSettings {
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  mandatoryCoreIds: CorePillarId[];
  background: BackgroundSettings;
  coachingMode: CoachingMode;
  ibadahEnabled: boolean;
}

export interface StreakState {
  currentStreak: number;
  bestStreak: number;
  clearedDates: string[]; // Sorted YYYY-MM-DD dates when mandatory core cleared
}

export interface ActiveTimersState {
  deepRaid: {
    startedAt: number;
    durationMinutes: number;
    dungeonId: string | null;
    dungeonTitle: string | null;
  } | null;
  sunlight: {
    startedAt: number;
    durationSeconds: number;
  } | null;
  meditation: {
    startedAt: number;
    durationSeconds: number;
  } | null;
}

export type SystemNotification =
  | {
      type: 'LEVEL_UP';
      oldLevel: number;
      newLevel: number;
      rank: string;
    }
  | {
      type: 'QUEST_COMPLETED';
      questName: string;
      xp: number;
      gold: number;
      statType: StatType;
      statIncrease: number;
    }
  | {
      type: 'REWARD_PURCHASED';
      rewardName: string;
      cost: number;
    }
  | {
      type: 'IBADAH_DEBT_ALERT';
      missedCount: number;
      totalDebt: number;
      evaluatedDates: string[];
    }
  | {
      type: 'IBADAH_DAY_CLEARED';
      date: string;
    }
  | {
      type: 'STEP_LEVEL_UP';
      oldTarget: number;
      newTarget: number;
    }
  | {
      type: 'MORNING_BOOT_COMPLETE';
    }
  | {
      type: 'PENALTY_ZONE_ACTIVATED';
      failedCount: number;
      sourceDate: string;
      goldDeducted: number;
      newGold: number;
      senDecayed: number;
    }
  | {
      type: 'SURVIVAL_QUEST_CLEARED';
      option: SurvivalOption;
      goldRestored: number;
      senRestored: number;
    }
  | {
      type: 'VIT_SHIELD_DEPLOYED';
      goldRefunded: number;
      senRestored: number;
      remainingShields: number;
    }
  | {
      type: 'DUNGEON_CLEARED';
      dungeonTitle: string;
      rank: HunterTierRank;
      xp: number;
      gold: number;
    }
  | {
      type: 'ITEM_ACQUIRED';
      itemName: string;
      effectSummary: string;
    };

export type ActivityLevel = 'SEDENTARY' | 'MODERATE' | 'HIGH';

export type ClimateType = 'TEMPERATE' | 'WARM' | 'HOT_HUMID';

export interface EmergencyContact {
  id: number;
  name: string;
  contact: string;
}

export interface HunterProfile {
  hunterName: string;
  weightKg: number;
  activityLevel: ActivityLevel;
  climate: ClimateType;
  bedtime: string; // HH:MM (24h), default "23:00" (11:00 PM)
  sleepHours: number; // default 5 (11:00 PM -> 4:00 AM)
  startingStepBaseline: number; // default 5000 (auto-scales +500/3 days -> 8000)
  emergencyContacts: EmergencyContact[];
  onboardingCompleted: boolean;
}

export interface ComputedHydration {
  dailyTotalMl: number;
  morningTargetMl: number;
  baseMl?: number;
  activityBonusMl?: number;
  climateBonusMl?: number;
}

export interface ComputedSchedule {
  bedtime: string;
  warmLightStart: string;
  shutdownCurfew: string;
  pcLockout: string;
  wakeUp: string;
  caffeineUnlock: string;
  morningBootEnd: string;
  morningBootHours: number;
}

export type DailyPillar = 'CIRCADIAN' | 'PHYSICAL' | 'COGNITIVE' | 'RECOVERY';

export type SkyCondition = 'CLEAR' | 'CLOUDY' | 'OVERCAST';

export type CalisthenicsDay = 'A' | 'B';

export interface CalisthenicsExercise {
  id: string;
  name: string;
  sets: number;
  targetAmount: number;
  unit: 'reps' | 'sec';
  focusNote: string;
}

export interface RaidBailoutEntry {
  id: number;
  date: string;
  timestamp: number;
  elapsedMinutes: number;
  reason: string;
}

export interface StepProgressionState {
  currentTargetSteps: number;
  consecutiveCompletions: number;
  lastCompletedDate: string | null;
  totalLevelUps: number;
}

export interface DailyCoreRecord {
  date: string; // YYYY-MM-DD
  c1Completed: boolean;
  c1SkyCondition: SkyCondition;
  c2Completed: boolean;
  c2WaterMl: number;
  c2MineralSaltAdded: boolean;
  c3Completed: boolean;
  c3CaffeineEarlyLogged: boolean;
  c3CaffeineLogTime: string | null;
  p1Completed: boolean;
  p1Day: CalisthenicsDay;
  p2Completed: boolean;
  p2Steps: number;
  p2TargetSteps: number;
  p2LastMovementAt: number;
  f1Completed: boolean;
  f1FocusedMinutes: number;
  f1GoldMinted: number;
  f2Completed: boolean;
  r1Completed: boolean;
  r1AmberModeActive: boolean;
  r2Completed: boolean;
  r2LoggedSleepHours: number | null;
  r3Completed: boolean;
  r3GrayscaleActive: boolean;
  r3PcShutdownVerified: boolean;
  freeDistractionMinutesUsed?: number;
  evaluated?: boolean;
}

export type SurvivalOption = 'SQUATS' | 'MEDITATION';

export interface PenaltyZoneState {
  isActive: boolean;
  triggeredForDate: string | null;
  sourceFailedDate: string | null;
  failedQuestCount: number;
  goldPenaltyApplied: number;
  decayedSen: number;
  extendedLockoutLifted: boolean;
  survivalQuestCompleted: boolean;
  survivalSquatsDone: number;
  survivalMeditationSeconds: number;
  completedOption: SurvivalOption | null;
}

export type SystemHistoryCategory =
  | 'PENALTY'
  | 'BAILOUT'
  | 'IBADAH'
  | 'QUEST'
  | 'LEVEL'
  | 'DUNGEON'
  | 'SHOP'
  | 'OS';

export type SystemHistorySeverity = 'CRITICAL' | 'WARNING' | 'SUCCESS' | 'INFO';

export interface SystemHistoryEvent {
  id: number;
  timestamp: number;
  date: string;
  category: SystemHistoryCategory;
  severity: SystemHistorySeverity;
  message: string;
}

export type HunterTierRank = 'E-Rank' | 'D-Rank' | 'C-Rank' | 'B-Rank' | 'A-Rank' | 'S-Rank';

export interface BiomarkerAssessment {
  restingHeartRateBpm: number | null;
  vo2Max: number | null;
  maxPlankSeconds: number | null;
  bestFocusMinutes: number;
  lastUpdatedDate: string | null;
}

export interface ComputedRankAssessment {
  physicalRank: HunterTierRank;
  cognitiveRank: HunterTierRank;
  overallBiomarkerRank: HunterTierRank;
  rhrRank: HunterTierRank | null;
  vo2Rank: HunterTierRank | null;
  plankRank: HunterTierRank | null;
}

export interface ActiveStatPerks {
  survivalSquatTarget: number;
  survivalSquatReduction: number;
  vitMaxShields: number;
  vitAvailableShields: number;
  vitDetoxSpeedBonusPercent: number;
  survivalMeditationSeconds: number; // Real mechanical effect of VIT Detox %
  agiPaceBonusPercent: number;
  calisthenicsRestSeconds: number; // Real mechanical effect of AGI Pace %
  intFocusMultiplier: number;
  senGoldTaxDiscountPercent: number;
  senFreeDistractionMinutesPerDay: number;
}

export type SleepQualityTier = 'PEAK' | 'STEADY' | 'LOW';

export type SleepDetectionSource = 'AUTO_INACTIVITY' | 'BASELINE_PREVIEW' | 'ADJUSTED';

export interface DetectedSleepSession {
  id: string;
  date: string; // Wake-up local calendar date (YYYY-MM-DD)
  sleptAtMs: number;
  wokeAtMs: number;
  durationHours: number;
  targetHours: number;
  quality: SleepQualityTier;
  source: SleepDetectionSource;
  curfewHonored: boolean;
  briefingAcknowledged: boolean;
}

export interface SleepWakeState {
  lastActiveAtMs: number;
  todaySession: DetectedSleepSession | null;
  recentSessions: DetectedSleepSession[]; // Up to 14 most recent nights
  autoDetectEnabled: boolean;
}

export interface PersistedSystemState {
  stats: CharacterStats;
  quests: Quest[];
  rewards: Reward[];
  ibadahByDate: Record<string, IbadahRecord>;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  stepProgression: StepProgressionState;
  calisthenicsNextDay: CalisthenicsDay;
  raidBailouts: RaidBailoutEntry[];
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  biomarkers: BiomarkerAssessment;
  vitShieldsUsed: number;
  prayerSettings: PrayerLocationSettings;
  profile: HunterProfile;
  nextQuestId: number;
  nextRewardId: number;
  // System OS & Dark Fantasy RPG extensions
  managedApps: ManagedApp[];
  activeAppSessions: ActiveAppSession[];
  dungeons: DungeonProject[];
  rpgBuffs: ActiveBuffsInventory;
  unlockedTitles: string[];
  settings: UserSettings;
  streak: StreakState;
  activeTimers: ActiveTimersState;
  sleepWake: SleepWakeState;
  coach: AdaptiveCoachState;
}
