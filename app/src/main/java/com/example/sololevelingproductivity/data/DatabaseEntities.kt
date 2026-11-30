package com.example.sololevelingproductivity.data

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.logic.ActivityLevel
import com.example.sololevelingproductivity.logic.ProfileEngine

@Entity(tableName = "character_stats")
data class CharacterStatsEntity(
    @PrimaryKey val id: Int = 1, // Single row entity
    val level: Int,
    val xp: Int,
    val gold: Int,
    val str: Int,
    val vit: Int,
    val agi: Int,
    val intel: Int, // 'int' is a Kotlin/Java reserved keyword, so we use 'intel'
    val sen: Int,
    val equippedTitle: String,
    val ibadahDebt: Int = 0,
    val isGoldFrozen: Boolean = false,
    val vitShieldsUsed: Int = 0
)

@Entity(tableName = "ibadah_tracking")
data class IbadahEntity(
    @PrimaryKey val date: String, // YYYY-MM-DD
    val fajrCompleted: Boolean,
    val dhuhrCompleted: Boolean,
    val asrCompleted: Boolean,
    val maghribCompleted: Boolean,
    val ishaCompleted: Boolean,
    val qadaRequired: Int, // Number of missed prayers needing make-up
    val evaluated: Boolean = false
)

@Entity(tableName = "quests")
data class QuestEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val name: String,
    val difficulty: QuestDifficulty,
    val isCounter: Boolean, // true = counter (e.g. 0/100), false = checkbox
    val targetValue: Int, // e.g. 100
    val currentValue: Int, // progress, e.g. 0
    val associatedStat: StatType,
    val isCompleted: Boolean,
    val lastCompletedTimestamp: Long, // Milliseconds to handle daily resets
    val recurrence: String = "DAILY", // ONE_TIME | DAILY | WEEKLY
    val dueDate: String = "",
    val projectId: Int? = null
)

@Entity(tableName = "rewards")
data class RewardEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val name: String,
    val goldCost: Int,
    val purchaseCount: Int,
    val presetCode: String? = null
)

@Entity(tableName = "hunter_profile")
data class HunterProfileEntity(
    @PrimaryKey val id: Int = 1,
    val weightKg: Double = ProfileEngine.DEFAULT_WEIGHT_KG,
    val activityLevel: String = ActivityLevel.SEDENTARY.name,
    val startingStepBaseline: Int = ProfileEngine.DEFAULT_STEP_BASELINE,
    val bedtimeHour: Int = ProfileEngine.DEFAULT_BEDTIME_HOUR,
    val bedtimeMinute: Int = ProfileEngine.DEFAULT_BEDTIME_MINUTE,
    val sleepDurationHours: Int = ProfileEngine.DEFAULT_SLEEP_HOURS,
    val stepCurrentTarget: Int = ProfileEngine.DEFAULT_STEP_BASELINE,
    val stepConsecutiveCompletions: Int = 0,
    val latitude: Double = ProfileEngine.DEFAULT_LATITUDE,
    val longitude: Double = ProfileEngine.DEFAULT_LONGITUDE,
    val locationLabel: String = ProfileEngine.DEFAULT_LOCATION_LABEL,
    val calculationMethod: String = ProfileEngine.DEFAULT_CALC_METHOD,
    val onboardingCompleted: Boolean = false
)

@Entity(tableName = "daily_core_quests")
data class DailyCoreEntity(
    @PrimaryKey val date: String,
    val c1SkyCondition: String = "CLEAR",
    val c1MinutesLogged: Int = 0,
    val c1Completed: Boolean = false,
    val c2WaterLoggedMl: Int = 0,
    val c2SaltLogged: Boolean = false,
    val c2Completed: Boolean = false,
    val c3EarlyCaffeineLogged: Boolean = false,
    val c3Completed: Boolean = false,
    val p1DayType: String = "A",
    val p1Set1Done: Boolean = false,
    val p1Set2Done: Boolean = false,
    val p1Set3Done: Boolean = false,
    val p1Completed: Boolean = false,
    val p2TargetSteps: Int = 5000,
    val p2StepsLogged: Int = 0,
    val p2SedentaryBreaks: Int = 0,
    val p2Completed: Boolean = false,
    val f1FocusedMinutes: Int = 0,
    val f1GoldMinted: Int = 0,
    val f1Completed: Boolean = false,
    val f2Completed: Boolean = false,
    val r1WarmFilterOn: Boolean = false,
    val r1Completed: Boolean = false,
    val r2BrainDumpNote: String = "",
    val r2Completed: Boolean = false,
    val r3GrayscaleActive: Boolean = false,
    val r3PcShutdownVerified: Boolean = false,
    val r3Completed: Boolean = false,
    val freeDistractionMinutesUsed: Int = 0,
    val evaluated: Boolean = false
)

@Entity(tableName = "penalty_zone")
data class PenaltyZoneEntity(
    @PrimaryKey val id: Int = 1,
    val isActive: Boolean = false,
    val sourceDate: String = "",
    val activeDate: String = "",
    val failedCount: Int = 0,
    val goldPenaltyApplied: Int = 0,
    val decayedSen: Int = 0,
    val extendedLockoutLifted: Boolean = true,
    val survivalQuestCompleted: Boolean = false,
    val survivalSquatsDone: Int = 0
)

@Entity(tableName = "biomarkers")
data class BiomarkerEntity(
    @PrimaryKey val id: Int = 1,
    val restingHeartRateBpm: Int? = null,
    val vo2Max: Int? = null,
    val maxPlankSeconds: Int? = null,
    val bestFocusMinutes: Int = 0,
    val lastUpdatedDate: String? = null
)

@Entity(tableName = "system_history")
data class SystemHistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val timestamp: Long,
    val date: String,
    val category: String,
    val severity: String,
    val message: String
)

// --- Phase 2: Native System OS Launcher, App Blocker & Lockscreen Sleep/Wake ---

@Entity(tableName = "managed_apps")
data class ManagedAppEntity(
    @PrimaryKey val packageName: String,
    val appName: String,
    val category: String = "App",
    val tier: String = "INTENTIONAL", // ESSENTIAL | INTENTIONAL | VAULT
    val passCostGold: Int = 40,
    val passDurationMinutes: Int = 30
)

@Entity(tableName = "active_app_sessions")
data class ActiveAppSessionEntity(
    @PrimaryKey val id: String,
    val packageName: String, // Specific packageName or "ALL_VAULT"
    val appName: String,
    val kind: String, // INTENTIONAL | GOLD_PASS | FREE_LEISURE
    val purpose: String,
    val startedAtMs: Long,
    val expiresAtMs: Long
)

@Entity(tableName = "sleep_sessions")
data class SleepSessionEntity(
    @PrimaryKey val date: String, // Wake-up calendar date (YYYY-MM-DD)
    val sleptAtMs: Long,
    val wokeAtMs: Long,
    val durationHours: Double,
    val targetHours: Int,
    val quality: String, // PEAK | STEADY | LOW
    val source: String, // LOCKSCREEN_AUTO | ADJUSTED
    val curfewHonored: Boolean,
    val briefingAcknowledged: Boolean = false
)

@Entity(tableName = "os_runtime_state")
data class OsRuntimeStateEntity(
    @PrimaryKey val id: Int = 1,
    val lastScreenOffMs: Long = 0L,
    val lastActiveMs: Long = 0L,
    val deepRaidStartedAtMs: Long = 0L,
    val deepRaidDurationMinutes: Int = 0,
    val autoSleepDetectEnabled: Boolean = true,
    val osFirewallEnabled: Boolean = true,
    val shortFormShieldEnabled: Boolean = true
)

// --- Phase 3: Adaptive Coach, Self-Service Projects & Milestones ---

@Entity(tableName = "adaptive_coach_state")
data class AdaptiveCoachEntity(
    @PrimaryKey val id: Int = 1,
    val systemMode: String = "ADAPTIVE_COACH", // ADAPTIVE_COACH | STRICT_SYSTEM
    val energyLevel: String = "NORMAL", // LOW | NORMAL | HIGH
    val primaryMissionTitle: String = "Land Reddit Posting Service Clients",
    val primaryCounterLabel: String = "Outreach Sent",
    val primaryCounterTarget: Int = 5,
    val primaryCounterToday: Int = 0,
    val primaryCounterDate: String = "",
    val tomorrowFirstStep: String = "Send 3 Reddit outreach DMs to SaaS founders at 6:05 AM",
    val wakeTargetLabel: String = "06:00 AM",
    val cutoffTargetLabel: String = "12:30 AM",
    val jobWindowLabel: String = "10:00 AM - 6:00 PM",
    val jobTitle: String = "Grameenphone Center",
    val lastActiveDate: String = "",
    val nonNegWakeDone: Boolean = false,
    val nonNegCutoffDone: Boolean = false,
    val nonNegFocusDone: Boolean = false,
    val nonNegDate: String = "",
    val overwhelmedModeActive: Boolean = false,
    val plannedLeisureActive: Boolean = false,
    val activeProjectId: Int? = null
)

@Entity(tableName = "projects")
data class ProjectEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val title: String,
    val category: String = "Income",
    val rank: String = "B-Rank",
    val xpReward: Int = 250,
    val goldReward: Int = 120,
    val isCompleted: Boolean = false,
    val createdAtMs: Long = 0L
)

@Entity(tableName = "project_milestones")
data class ProjectMilestoneEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val projectId: Int,
    val title: String,
    val isCompleted: Boolean = false,
    val sortOrder: Int = 0
)


