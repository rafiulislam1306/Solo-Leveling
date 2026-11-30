package com.example.sololevelingproductivity.ui.main

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.ActiveAppSessionEntity
import com.example.sololevelingproductivity.data.AdaptiveCoachEntity
import com.example.sololevelingproductivity.data.BiomarkerEntity
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.DailyCoreEntity
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.IbadahEntity
import com.example.sololevelingproductivity.data.ManagedAppEntity
import com.example.sololevelingproductivity.data.OsRuntimeStateEntity
import com.example.sololevelingproductivity.data.PenaltyZoneEntity
import com.example.sololevelingproductivity.data.ProjectEntity
import com.example.sololevelingproductivity.data.ProjectMilestoneEntity
import com.example.sololevelingproductivity.data.QuestEntity
import com.example.sololevelingproductivity.data.RewardEntity
import com.example.sololevelingproductivity.data.SleepSessionEntity
import com.example.sololevelingproductivity.data.SystemHistoryEntity
import com.example.sololevelingproductivity.data.SystemRepository
import com.example.sololevelingproductivity.launcher.AppTier
import com.example.sololevelingproductivity.launcher.InstalledAppsHelper
import com.example.sololevelingproductivity.launcher.SleepWakeEngine
import com.example.sololevelingproductivity.logic.ActiveStatPerks
import com.example.sololevelingproductivity.logic.AdaptiveCoachEngine
import com.example.sololevelingproductivity.logic.BiologicalSchedule
import com.example.sololevelingproductivity.logic.CoachRecommendation
import com.example.sololevelingproductivity.logic.ComputedRankAssessment
import com.example.sololevelingproductivity.logic.CoreQuestRewardResult
import com.example.sololevelingproductivity.logic.DailyCoreEngine
import com.example.sololevelingproductivity.logic.EnergyLevel
import com.example.sololevelingproductivity.logic.HydrationPlan
import com.example.sololevelingproductivity.logic.PenaltyEngine
import com.example.sololevelingproductivity.logic.ProfileEngine
import com.example.sololevelingproductivity.logic.QuestRecurrence
import com.example.sololevelingproductivity.logic.RankAndPerksEngine
import com.example.sololevelingproductivity.logic.SurvivalOption
import com.example.sololevelingproductivity.logic.SystemMode
import com.example.sololevelingproductivity.util.PrayerTimeCalculator
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.UUID
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

sealed interface SystemNotification {
    data class LevelUp(val oldLevel: Int, val newLevel: Int, val rank: String) : SystemNotification
    data class QuestCompleted(
        val questName: String,
        val xp: Int,
        val gold: Int,
        val statType: StatType,
        val statIncrease: Int
    ) : SystemNotification
    data class RewardPurchased(val rewardName: String, val cost: Int) : SystemNotification
    data class IbadahEvaluated(val missedCount: Int, val totalDebt: Int) : SystemNotification
    data class PenaltyTriggered(val failedCount: Int, val goldDeducted: Int, val senDecayed: Int) : SystemNotification
    data class SurvivalCleared(val option: SurvivalOption, val goldRestored: Int, val senRestored: Int) : SystemNotification
    data class VitShieldDeployed(val goldRefunded: Int, val senRestored: Int, val remainingShields: Int) : SystemNotification
}

enum class ActiveTab(val label: String) {
    OS("HOME"),
    QUESTS("QUESTS"),
    PROJECTS("PROJECTS"),
    STATUS("STATUS"),
    SHOP("SHOP")
}

data class MainUiState(
    val stats: CharacterStatsEntity? = null,
    val profile: HunterProfileEntity = HunterProfileEntity(),
    val quests: List<QuestEntity> = emptyList(),
    val rewards: List<RewardEntity> = emptyList(),
    val ibadahToday: IbadahEntity? = null,
    val dailyCoreToday: DailyCoreEntity? = null,
    val penaltyZone: PenaltyZoneEntity = PenaltyEngine.createDefaultPenaltyZone(),
    val biomarkers: BiomarkerEntity = RankAndPerksEngine.createDefaultBiomarkers(),
    val historyLog: List<SystemHistoryEntity> = emptyList(),
    val managedApps: List<ManagedAppEntity> = emptyList(),
    val activeAppSessions: List<ActiveAppSessionEntity> = emptyList(),
    val sleepToday: SleepSessionEntity? = null,
    val osRuntime: OsRuntimeStateEntity = OsRuntimeStateEntity(),
    val adaptiveCoach: AdaptiveCoachEntity = AdaptiveCoachEntity(),
    val coachRecommendation: CoachRecommendation = AdaptiveCoachEngine.buildRecommendation(
        coach = AdaptiveCoachEntity(),
        todayDate = "",
        nextProjectStep = null
    ),
    val projects: List<ProjectEntity> = emptyList(),
    val projectMilestones: List<ProjectMilestoneEntity> = emptyList(),
    val nextProjectStep: String? = null,
    val prayerTimesFormatted: Map<String, String> = emptyMap(),
    val hydrationPlan: HydrationPlan = ProfileEngine.calculateHydrationPlan(ProfileEngine.DEFAULT_WEIGHT_KG),
    val biologicalSchedule: BiologicalSchedule = ProfileEngine.calculateBiologicalSchedule(),
    val perks: ActiveStatPerks = RankAndPerksEngine.computeActiveStatPerks(
        CharacterStatsEntity(
            level = SystemConfig.STARTING_LEVEL,
            xp = SystemConfig.STARTING_XP,
            gold = SystemConfig.STARTING_GOLD,
            str = SystemConfig.STARTING_STAT_VAL,
            vit = SystemConfig.STARTING_STAT_VAL,
            agi = SystemConfig.STARTING_STAT_VAL,
            intel = SystemConfig.STARTING_STAT_VAL,
            sen = SystemConfig.STARTING_STAT_VAL,
            equippedTitle = SystemConfig.STARTING_TITLE
        )
    ),
    val rankAssessment: ComputedRankAssessment = RankAndPerksEngine.evaluateBiomarkerRanks(
        RankAndPerksEngine.createDefaultBiomarkers()
    ),
    val isPenaltyLockoutActive: Boolean = false,
    val activeTab: ActiveTab = ActiveTab.OS,
    val notification: SystemNotification? = null,
    val isLoading: Boolean = true
)

private data class CoreFlowsBundle(
    val stats: CharacterStatsEntity?,
    val quests: List<QuestEntity>,
    val rewards: List<RewardEntity>,
    val ibadah: IbadahEntity?,
    val profile: HunterProfileEntity?
)

private data class SystemModulesBundle(
    val dailyCore: DailyCoreEntity?,
    val penaltyZone: PenaltyZoneEntity?,
    val biomarkers: BiomarkerEntity?,
    val history: List<SystemHistoryEntity>
)

private data class OsLauncherBundle(
    val managedApps: List<ManagedAppEntity>,
    val activeAppSessions: List<ActiveAppSessionEntity>,
    val sleepToday: SleepSessionEntity?,
    val osRuntime: OsRuntimeStateEntity?
)

private data class CoachAndProjectBundle(
    val coach: AdaptiveCoachEntity?,
    val projects: List<ProjectEntity>,
    val milestones: List<ProjectMilestoneEntity>
)

private data class UiControlBundle(
    val activeTab: ActiveTab,
    val notification: SystemNotification?,
    val isLoading: Boolean
)

class MainScreenViewModel(private val repository: SystemRepository) : ViewModel() {

    private val _activeTab = MutableStateFlow(ActiveTab.OS)
    private val _notification = MutableStateFlow<SystemNotification?>(null)
    private val _isLoading = MutableStateFlow(true)

    private fun getTodayDateString(): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    }

    private val todayStr: String = getTodayDateString()
    private val _ibadahToday = repository.getIbadahForDateFlow(todayStr)
    private val _dailyCoreToday = repository.getDailyCoreFlow(todayStr)
    private val _sleepToday = repository.getSleepForDateFlow(todayStr)

    private val coreFlows = combine(
        repository.characterStats,
        repository.quests,
        repository.rewards,
        _ibadahToday,
        repository.profile
    ) { stats, quests, rewards, ibadah, profile ->
        CoreFlowsBundle(stats, quests, rewards, ibadah, profile)
    }

    private val moduleFlows = combine(
        _dailyCoreToday,
        repository.penaltyZone,
        repository.biomarkers,
        repository.historyLog
    ) { dailyCore, penaltyZone, biomarkers, history ->
        SystemModulesBundle(dailyCore, penaltyZone, biomarkers, history)
    }

    private val osFlows = combine(
        repository.managedApps,
        repository.activeAppSessions,
        _sleepToday,
        repository.osRuntimeState
    ) { managedApps, activeAppSessions, sleepToday, osRuntime ->
        OsLauncherBundle(managedApps, activeAppSessions, sleepToday, osRuntime)
    }

    private val coachAndProjectFlows = combine(
        repository.adaptiveCoach,
        repository.projects,
        repository.projectMilestones
    ) { coach, projects, milestones ->
        CoachAndProjectBundle(coach, projects, milestones)
    }

    private val uiControlFlows = combine(
        _activeTab,
        _notification,
        _isLoading
    ) { activeTab, notification, isLoading ->
        UiControlBundle(activeTab, notification, isLoading)
    }

    val uiState: StateFlow<MainUiState> = combine(
        coreFlows,
        moduleFlows,
        osFlows,
        coachAndProjectFlows,
        uiControlFlows
    ) { core, modules, osData, coachData, uiCtrl ->
        val profile = core.profile ?: HunterProfileEntity()
        val penalty = modules.penaltyZone ?: PenaltyEngine.createDefaultPenaltyZone()
        val biomarkers = modules.biomarkers ?: RankAndPerksEngine.createDefaultBiomarkers()
        val coach = AdaptiveCoachEngine.normalizeForToday(
            coachData.coach ?: AdaptiveCoachEntity(),
            todayStr
        )
        val isStrict = AdaptiveCoachEngine.parseMode(coach.systemMode) == SystemMode.STRICT_SYSTEM
        val lockoutActive = isStrict && PenaltyEngine.isPenaltyLockoutActive(penalty, todayStr)

        val nextStep = AdaptiveCoachEngine.findNextProjectStep(
            projects = coachData.projects,
            milestones = coachData.milestones,
            activeProjectId = coach.activeProjectId
        )
        val recommendation = AdaptiveCoachEngine.buildRecommendation(
            coach = coach,
            todayDate = todayStr,
            nextProjectStep = nextStep
        )

        val timesFormatted = PrayerTimeCalculator.getFormattedPrayerTimesForToday(
            latitude = profile.latitude,
            longitude = profile.longitude,
            methodName = profile.calculationMethod
        )
        val hydration = ProfileEngine.calculateHydrationPlan(profile.weightKg)
        val schedule = ProfileEngine.calculateBiologicalSchedule(
            bedtimeHour = profile.bedtimeHour,
            bedtimeMinute = profile.bedtimeMinute,
            sleepDurationHours = profile.sleepDurationHours,
            isPenaltyMode = lockoutActive
        )
        val defaultStats = CharacterStatsEntity(
            level = SystemConfig.STARTING_LEVEL,
            xp = SystemConfig.STARTING_XP,
            gold = SystemConfig.STARTING_GOLD,
            str = SystemConfig.STARTING_STAT_VAL,
            vit = SystemConfig.STARTING_STAT_VAL,
            agi = SystemConfig.STARTING_STAT_VAL,
            intel = SystemConfig.STARTING_STAT_VAL,
            sen = SystemConfig.STARTING_STAT_VAL,
            equippedTitle = SystemConfig.STARTING_TITLE
        )
        val perks = RankAndPerksEngine.computeActiveStatPerks(core.stats ?: defaultStats)
        val rankAssessment = RankAndPerksEngine.evaluateBiomarkerRanks(biomarkers)

        MainUiState(
            stats = core.stats,
            profile = profile,
            quests = core.quests,
            rewards = core.rewards,
            ibadahToday = core.ibadah,
            dailyCoreToday = modules.dailyCore,
            penaltyZone = penalty,
            biomarkers = biomarkers,
            historyLog = modules.history,
            managedApps = osData.managedApps,
            activeAppSessions = osData.activeAppSessions,
            sleepToday = osData.sleepToday,
            osRuntime = osData.osRuntime ?: OsRuntimeStateEntity(),
            adaptiveCoach = coach,
            coachRecommendation = recommendation,
            projects = coachData.projects,
            projectMilestones = coachData.milestones,
            nextProjectStep = nextStep,
            prayerTimesFormatted = timesFormatted,
            hydrationPlan = hydration,
            biologicalSchedule = schedule,
            perks = perks,
            rankAssessment = rankAssessment,
            isPenaltyLockoutActive = lockoutActive,
            activeTab = uiCtrl.activeTab,
            notification = uiCtrl.notification,
            isLoading = core.stats == null || uiCtrl.isLoading
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = MainUiState()
    )

    init {
        viewModelScope.launch {
            bootstrapSystemState()
            _isLoading.value = false
        }
    }

    private suspend fun bootstrapSystemState() {
        val currentStats = repository.characterStats.first() ?: initializeDefaultStats()
        val currentProfile = repository.getProfileDirect() ?: HunterProfileEntity().also {
            repository.updateProfile(it)
        }
        if (repository.getPenaltyZoneDirect() == null) {
            repository.updatePenaltyZone(PenaltyEngine.createDefaultPenaltyZone())
        }
        if (repository.getBiomarkerDirect() == null) {
            repository.updateBiomarkers(RankAndPerksEngine.createDefaultBiomarkers())
        }
        if (repository.getOsRuntimeStateDirect() == null) {
            repository.upsertOsRuntimeState(OsRuntimeStateEntity())
        }
        repository.purgeExpiredAppSessions(System.currentTimeMillis())

        // Initialize Adaptive Coach & seed starter Project on first launch
        var coach = repository.getAdaptiveCoachDirect()
        if (coach == null) {
            coach = AdaptiveCoachEntity(
                primaryCounterDate = todayStr,
                nonNegDate = todayStr,
                lastActiveDate = todayStr
            )
            repository.upsertAdaptiveCoach(coach)
        } else {
            val normalized = AdaptiveCoachEngine.normalizeForToday(coach, todayStr)
            if (normalized != coach) {
                repository.upsertAdaptiveCoach(normalized)
                coach = normalized
            }
        }

        if (repository.getAllProjectsDirect().isEmpty()) {
            val (starterProject, starterMilestones) = AdaptiveCoachEngine.createStarterProjectAndMilestones(
                System.currentTimeMillis()
            )
            val projectId = repository.insertProject(starterProject).toInt()
            starterMilestones.forEachIndexed { idx, title ->
                repository.insertMilestone(
                    ProjectMilestoneEntity(
                        projectId = projectId,
                        title = title,
                        isCompleted = false,
                        sortOrder = idx
                    )
                )
            }
            if (coach.activeProjectId == null) {
                repository.upsertAdaptiveCoach(coach.copy(activeProjectId = projectId))
            }
        }

        // Seed official [E2] presets on fresh install
        if (repository.getAllRewardsDirect().isEmpty()) {
            RankAndPerksEngine.createDefaultBlueprintRewards().forEach { reward ->
                repository.insertReward(reward)
            }
        }

        // Always run rollover & ensure today's Layer 0 Ibadah + Layer 1 Core records exist (even on first launch!)
        evaluatePastDaysAndInitializeToday(currentStats, currentProfile)
    }

    private suspend fun initializeDefaultStats(): CharacterStatsEntity {
        val defaultStats = CharacterStatsEntity(
            level = SystemConfig.STARTING_LEVEL,
            xp = SystemConfig.STARTING_XP,
            gold = SystemConfig.STARTING_GOLD,
            str = SystemConfig.STARTING_STAT_VAL,
            vit = SystemConfig.STARTING_STAT_VAL,
            agi = SystemConfig.STARTING_STAT_VAL,
            intel = SystemConfig.STARTING_STAT_VAL,
            sen = SystemConfig.STARTING_STAT_VAL,
            equippedTitle = SystemConfig.STARTING_TITLE
        )
        repository.updateStats(defaultStats)
        return defaultStats
    }

    private suspend fun evaluatePastDaysAndInitializeToday(
        initialStats: CharacterStatsEntity,
        initialProfile: HunterProfileEntity
    ) {
        var workingStats = initialStats
        var workingProfile = initialProfile

        // 1. Layer 0 Ibadah past-day rollover
        val pastIbadahList = repository.getUnevaluatedPastIbadah(todayStr)
        for (pastIbadah in pastIbadahList) {
            val eval = PenaltyEngine.evaluateIbadahRecord(workingStats, pastIbadah)
            workingStats = eval.stats
            repository.updateIbadah(eval.ibadah)
            if (eval.historyMessage.isNotBlank()) {
                logHistory(
                    date = pastIbadah.date,
                    category = "IBADAH",
                    severity = if (eval.missedCount > 0) "CRITICAL" else "INFO",
                    message = eval.historyMessage
                )
            }
        }

        // 2. Layer 1 Core Quests past-day rollover & Mode-aware Penalty Zone activation
        val activeCoach = repository.getAdaptiveCoachDirect() ?: AdaptiveCoachEntity()
        val isStrictMode = AdaptiveCoachEngine.parseMode(activeCoach.systemMode) == SystemMode.STRICT_SYSTEM
        val pastCoreList = repository.getUnevaluatedPastDailyCore(todayStr)
        for (pastCore in pastCoreList) {
            val completedCount = DailyCoreEngine.countCompletedCoreQuests(pastCore)
            val failedCount = 10 - completedCount
            val (nextStepTarget, nextStepStreak) = DailyCoreEngine.advanceStepProgression(
                currentTarget = workingProfile.stepCurrentTarget,
                consecutiveCompletions = workingProfile.stepConsecutiveCompletions,
                completedToday = pastCore.p2Completed
            )
            workingProfile = workingProfile.copy(
                stepCurrentTarget = nextStepTarget,
                stepConsecutiveCompletions = nextStepStreak
            )
            repository.updateDailyCore(pastCore.copy(evaluated = true))

            if (failedCount > 0) {
                if (isStrictMode) {
                    val activation = PenaltyEngine.activatePenaltyZone(
                        stats = workingStats,
                        sourceDate = pastCore.date,
                        activeDate = todayStr,
                        failedCount = failedCount
                    )
                    workingStats = activation.stats
                    repository.updatePenaltyZone(activation.penaltyZone)
                    logHistory(
                        date = todayStr,
                        category = "PENALTY",
                        severity = "CRITICAL",
                        message = activation.historyMessage
                    )
                } else {
                    logHistory(
                        date = todayStr,
                        category = "COACH",
                        severity = "INFO",
                        message = "[ADAPTIVE COACH] Fresh day reset for ${pastCore.date}. No harsh penalties applied — start with one 2-minute step."
                    )
                }
            } else {
                logHistory(
                    date = pastCore.date,
                    category = "DAILY_CORE",
                    severity = "INFO",
                    message = "[LAYER 1 CLEARED: 10/10 non-negotiable survival quests completed on ${pastCore.date}.]"
                )
            }
        }

        if (workingStats != initialStats) {
            repository.updateStats(workingStats)
        }
        if (workingProfile != initialProfile) {
            repository.updateProfile(workingProfile)
        }

        // 3. Ensure today's Ibadah record exists
        if (repository.getIbadahForDate(todayStr) == null) {
            repository.updateIbadah(
                IbadahEntity(
                    date = todayStr,
                    fajrCompleted = false,
                    dhuhrCompleted = false,
                    asrCompleted = false,
                    maghribCompleted = false,
                    ishaCompleted = false,
                    qadaRequired = 0,
                    evaluated = false
                )
            )
        }

        // 4. Ensure today's Layer 1 Daily Core record exists (alternating Day A/B from yesterday)
        if (repository.getDailyCoreDirect(todayStr) == null) {
            val prevCore = repository.getMostRecentPastDailyCore(todayStr)
            val todayDayType = if (prevCore?.p1DayType == "A") "B" else "A"
            repository.updateDailyCore(
                DailyCoreEngine.createDefaultDailyCore(
                    date = todayStr,
                    dayType = todayDayType,
                    targetSteps = workingProfile.stepCurrentTarget
                )
            )
        }

        // 5. Recurrence-aware reset: reset DAILY quests on a new day and WEEKLY quests on a new week; keep ONE_TIME quests finished
        val now = System.currentTimeMillis()
        val todayCal = Calendar.getInstance().apply { timeInMillis = now }
        val questsList = repository.quests.first()
        for (quest in questsList) {
            if (!quest.isCompleted || quest.lastCompletedTimestamp <= 0L) continue
            val recurrence = AdaptiveCoachEngine.parseRecurrence(quest.recurrence)
            if (recurrence == QuestRecurrence.ONE_TIME) continue

            val completedDay = Calendar.getInstance().apply { timeInMillis = quest.lastCompletedTimestamp }
            val crossedDay = todayCal.get(Calendar.DAY_OF_YEAR) != completedDay.get(Calendar.DAY_OF_YEAR) ||
                todayCal.get(Calendar.YEAR) != completedDay.get(Calendar.YEAR)
            val crossedWeek = todayCal.get(Calendar.WEEK_OF_YEAR) != completedDay.get(Calendar.WEEK_OF_YEAR) ||
                todayCal.get(Calendar.YEAR) != completedDay.get(Calendar.YEAR)

            val shouldReset = (recurrence == QuestRecurrence.DAILY && crossedDay) ||
                (recurrence == QuestRecurrence.WEEKLY && crossedWeek)

            if (shouldReset) {
                repository.updateQuest(quest.copy(currentValue = 0, isCompleted = false))
            }
        }
    }

    private suspend fun logHistory(date: String, category: String, severity: String, message: String) {
        repository.insertHistoryEvent(
            SystemHistoryEntity(
                timestamp = System.currentTimeMillis(),
                date = date,
                category = category,
                severity = severity,
                message = message
            )
        )
    }

    private suspend fun applyCoreRewardAndNotify(
        questName: String,
        xpReward: Int,
        goldReward: Int,
        statType: StatType,
        statIncrease: Int
    ) {
        val currentStats = repository.getStatsDirect() ?: return
        val result: CoreQuestRewardResult = DailyCoreEngine.awardCustomRewards(
            currentStats = currentStats,
            xpReward = xpReward,
            goldReward = goldReward,
            statType = statType,
            statIncrease = statIncrease
        )
        repository.updateStats(result.stats)
        if (result.leveledUp) {
            _notification.value = SystemNotification.LevelUp(
                oldLevel = result.oldLevel,
                newLevel = result.stats.level,
                rank = SystemConfig.getHunterRank(result.stats.level)
            )
        } else {
            _notification.value = SystemNotification.QuestCompleted(
                questName = questName,
                xp = result.xpGained,
                gold = result.goldGained,
                statType = result.statType,
                statIncrease = result.statIncrease
            )
        }
    }

    // --- Profile & Calibration Actions ---
    fun saveHunterProfile(
        weightKg: Double,
        activityLevel: String,
        startingStepBaseline: Int,
        bedtimeHour: Int,
        bedtimeMinute: Int,
        sleepDurationHours: Int,
        locationLabel: String? = null,
        latitude: Double? = null,
        longitude: Double? = null,
        calculationMethod: String? = null
    ) {
        viewModelScope.launch {
            val existing = repository.getProfileDirect() ?: HunterProfileEntity()
            val safeSteps = startingStepBaseline.coerceIn(DailyCoreEngine.STEP_BASELINE, DailyCoreEngine.STEP_CEILING)
            val updated = existing.copy(
                weightKg = weightKg.coerceIn(30.0, 250.0),
                activityLevel = activityLevel,
                startingStepBaseline = safeSteps,
                stepCurrentTarget = max(existing.stepCurrentTarget, safeSteps),
                bedtimeHour = bedtimeHour.coerceIn(0, 23),
                bedtimeMinute = bedtimeMinute.coerceIn(0, 59),
                sleepDurationHours = sleepDurationHours.coerceIn(4, 12),
                locationLabel = locationLabel ?: existing.locationLabel,
                latitude = latitude ?: existing.latitude,
                longitude = longitude ?: existing.longitude,
                calculationMethod = calculationMethod ?: existing.calculationMethod,
                onboardingCompleted = true
            )
            repository.updateProfile(updated)
            val todayCore = repository.getDailyCoreDirect(todayStr)
            if (todayCore != null && !todayCore.p2Completed) {
                repository.updateDailyCore(todayCore.copy(p2TargetSteps = updated.stepCurrentTarget))
            }
        }
    }

    fun updatePrayerLocationSettings(
        locationLabel: String,
        latitude: Double,
        longitude: Double,
        calculationMethod: String
    ) {
        viewModelScope.launch {
            val existing = repository.getProfileDirect() ?: HunterProfileEntity()
            repository.updateProfile(
                existing.copy(
                    locationLabel = locationLabel.ifBlank { ProfileEngine.DEFAULT_LOCATION_LABEL },
                    latitude = latitude.coerceIn(-90.0, 90.0),
                    longitude = longitude.coerceIn(-180.0, 180.0),
                    calculationMethod = calculationMethod
                )
            )
        }
    }

    // --- Layer 0: Ibadah Actions ---
    fun togglePrayer(prayerName: String) {
        viewModelScope.launch {
            val ibadah = repository.getIbadahForDate(todayStr) ?: IbadahEntity(
                date = todayStr,
                fajrCompleted = false,
                dhuhrCompleted = false,
                asrCompleted = false,
                maghribCompleted = false,
                ishaCompleted = false,
                qadaRequired = 0,
                evaluated = false
            )
            val updated = when (prayerName.lowercase(Locale.US)) {
                "fajr" -> ibadah.copy(fajrCompleted = !ibadah.fajrCompleted)
                "dhuhr" -> ibadah.copy(dhuhrCompleted = !ibadah.dhuhrCompleted)
                "asr" -> ibadah.copy(asrCompleted = !ibadah.asrCompleted)
                "maghrib" -> ibadah.copy(maghribCompleted = !ibadah.maghribCompleted)
                "isha" -> ibadah.copy(ishaCompleted = !ibadah.ishaCompleted)
                else -> ibadah
            }
            repository.updateIbadah(updated)
        }
    }

    fun finalizeIbadahToday() {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            val ibadah = repository.getIbadahForDate(todayStr) ?: return@launch
            if (ibadah.evaluated) return@launch

            val eval = PenaltyEngine.evaluateIbadahRecord(stats, ibadah)
            repository.updateStats(eval.stats)
            repository.updateIbadah(eval.ibadah)
            if (eval.historyMessage.isNotBlank()) {
                logHistory(
                    date = todayStr,
                    category = "IBADAH",
                    severity = if (eval.missedCount > 0) "CRITICAL" else "INFO",
                    message = eval.historyMessage
                )
            }
            _notification.value = SystemNotification.IbadahEvaluated(
                missedCount = eval.missedCount,
                totalDebt = eval.stats.ibadahDebt
            )
        }
    }

    fun completeQada() {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            if (stats.ibadahDebt > 0) {
                val newDebt = stats.ibadahDebt - 1
                val newStats = stats.copy(
                    ibadahDebt = newDebt,
                    isGoldFrozen = newDebt > 0
                )
                repository.updateStats(newStats)
            }
        }
    }

    // --- Layer 1: Non-Negotiable Core Quests [Q] ---
    private suspend fun getOrCreateTodayCore(): DailyCoreEntity {
        return repository.getDailyCoreDirect(todayStr) ?: DailyCoreEngine.createDefaultDailyCore(
            date = todayStr,
            targetSteps = repository.getProfileDirect()?.stepCurrentTarget ?: DailyCoreEngine.STEP_BASELINE
        ).also { repository.updateDailyCore(it) }
    }

    fun setSunlightSkyCondition(skyCondition: String) {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            repository.updateDailyCore(record.copy(c1SkyCondition = skyCondition))
        }
    }

    fun logSunlightMinutes(deltaMinutes: Int) {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            if (record.c1Completed) return@launch
            val target = DailyCoreEngine.getSunlightTargetMinutes(record.c1SkyCondition)
            val nextMinutes = (record.c1MinutesLogged + deltaMinutes).coerceIn(0, target)
            val completed = nextMinutes >= target
            repository.updateDailyCore(record.copy(c1MinutesLogged = nextMinutes, c1Completed = completed))
            if (completed) {
                applyCoreRewardAndNotify("[C1] Morning Sunlight ($target min)", 15, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 1)
            }
        }
    }

    fun logHydrationWater(deltaMl: Int) {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            val profile = repository.getProfileDirect() ?: HunterProfileEntity()
            val hydration = ProfileEngine.calculateHydrationPlan(profile.weightKg)
            val nextWater = max(0, record.c2WaterLoggedMl + deltaMl)
            val nowCompleted = !record.c2Completed && nextWater >= hydration.morningTargetMl && record.c2SaltLogged
            repository.updateDailyCore(
                record.copy(
                    c2WaterLoggedMl = nextWater,
                    c2Completed = record.c2Completed || nowCompleted
                )
            )
            if (nowCompleted) {
                applyCoreRewardAndNotify("[C2] Morning Hydration + Mineral Salt", 15, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 1)
            }
        }
    }

    fun toggleHydrationSalt() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            val profile = repository.getProfileDirect() ?: HunterProfileEntity()
            val hydration = ProfileEngine.calculateHydrationPlan(profile.weightKg)
            val nextSalt = !record.c2SaltLogged
            val nowCompleted = !record.c2Completed && record.c2WaterLoggedMl >= hydration.morningTargetMl && nextSalt
            repository.updateDailyCore(
                record.copy(
                    c2SaltLogged = nextSalt,
                    c2Completed = record.c2Completed || nowCompleted
                )
            )
            if (nowCompleted) {
                applyCoreRewardAndNotify("[C2] Morning Hydration + Mineral Salt", 15, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 1)
            }
        }
    }

    fun logEarlyCaffeineViolation() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            if (record.c3Completed) return@launch
            repository.updateDailyCore(record.copy(c3EarlyCaffeineLogged = true))
        }
    }

    fun completeCaffeineBuffer() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            if (record.c3Completed || record.c3EarlyCaffeineLogged) return@launch
            repository.updateDailyCore(record.copy(c3Completed = true))
            applyCoreRewardAndNotify("[C3] 90-Min Caffeine Buffer", 15, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 1)
        }
    }

    fun toggleCalisthenicsDayType() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            if (record.p1Completed) return@launch
            val nextType = if (record.p1DayType == "A") "B" else "A"
            repository.updateDailyCore(record.copy(p1DayType = nextType))
        }
    }

    fun toggleCalisthenicsSet(setNumber: Int) {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            if (record.p1Completed) return@launch
            val updatedSets = when (setNumber) {
                1 -> record.copy(p1Set1Done = !record.p1Set1Done)
                2 -> record.copy(p1Set2Done = !record.p1Set2Done)
                3 -> record.copy(p1Set3Done = !record.p1Set3Done)
                else -> record
            }
            val allDone = updatedSets.p1Set1Done && updatedSets.p1Set2Done && updatedSets.p1Set3Done
            repository.updateDailyCore(updatedSets.copy(p1Completed = allDone))
            if (allDone) {
                applyCoreRewardAndNotify(
                    "[P1] Progressive Calisthenics (Day ${updatedSets.p1DayType})",
                    30,
                    DailyCoreEngine.DAILY_QUEST_GOLD,
                    StatType.STR,
                    2
                )
            }
        }
    }

    fun addSteps(deltaSteps: Int, isSedentaryBreak: Boolean = false) {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            val nextSteps = max(0, record.p2StepsLogged + deltaSteps)
            val nextBreaks = if (isSedentaryBreak) record.p2SedentaryBreaks + 1 else record.p2SedentaryBreaks
            val nowCompleted = !record.p2Completed && nextSteps >= record.p2TargetSteps
            repository.updateDailyCore(
                record.copy(
                    p2StepsLogged = nextSteps,
                    p2SedentaryBreaks = nextBreaks,
                    p2Completed = record.p2Completed || nowCompleted
                )
            )
            if (nowCompleted) {
                applyCoreRewardAndNotify(
                    "[P2] Dynamic Steps (${record.p2TargetSteps} steps)",
                    25,
                    DailyCoreEngine.DAILY_QUEST_GOLD,
                    StatType.AGI,
                    2
                )
            }
        }
    }

    fun completeDeepRaid(focusedMinutes: Int = DailyCoreEngine.DEEP_RAID_MINUTES) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            val record = getOrCreateTodayCore()
            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val safeMinutes = max(5, focusedMinutes)
            val focusGold = DailyCoreEngine.calculateDeepRaidFocusGold(safeMinutes, perks.intFocusMultiplier)

            val goldAward = if (record.f1Completed) focusGold else (DailyCoreEngine.DAILY_QUEST_GOLD + focusGold)
            val xpAward = if (record.f1Completed) {
                (max(5, safeMinutes / 3) * perks.intFocusMultiplier).roundToInt()
            } else {
                (DailyCoreEngine.DEEP_RAID_XP * perks.intFocusMultiplier).roundToInt()
            }
            val statInc = if (record.f1Completed) 1 else DailyCoreEngine.DEEP_RAID_STAT

            repository.updateDailyCore(
                record.copy(
                    f1FocusedMinutes = record.f1FocusedMinutes + safeMinutes,
                    f1GoldMinted = record.f1GoldMinted + focusGold,
                    f1Completed = true
                )
            )

            // Auto-update [R3] Cognitive bestFocusMinutes biomarker
            val bio = repository.getBiomarkerDirect() ?: RankAndPerksEngine.createDefaultBiomarkers()
            if (safeMinutes > bio.bestFocusMinutes) {
                repository.updateBiomarkers(
                    bio.copy(bestFocusMinutes = safeMinutes, lastUpdatedDate = todayStr)
                )
            }

            applyCoreRewardAndNotify(
                "[F1] Deep Raid (${safeMinutes}m • ${perks.intFocusMultiplier}x INT)",
                xpAward,
                goldAward,
                StatType.INT,
                statInc
            )
        }
    }

    fun logDeepRaidBailout(elapsedMinutes: Int, reason: String) {
        viewModelScope.launch {
            val cleanReason = reason.trim().ifBlank { "Emergency interrupt" }
            logHistory(
                date = todayStr,
                category = "BAILOUT",
                severity = "WARNING",
                message = "[F1 DEEP RAID BAILOUT at ${elapsedMinutes}m]: $cleanReason"
            )
        }
    }

    fun completeMorningBoot() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            if (record.f2Completed) return@launch
            repository.updateDailyCore(record.copy(f2Completed = true))
            applyCoreRewardAndNotify("[F2] Morning Boot Sequence", 20, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.SEN, 1)
        }
    }

    fun toggleWarmLightAndCompleteR1() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            val nextWarm = !record.r1WarmFilterOn
            val nowCompleted = !record.r1Completed && nextWarm
            repository.updateDailyCore(
                record.copy(
                    r1WarmFilterOn = nextWarm,
                    r1Completed = record.r1Completed || nowCompleted
                )
            )
            if (nowCompleted) {
                applyCoreRewardAndNotify("[R1] Circadian Warm Lighting (-90m)", 15, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 1)
            }
        }
    }

    fun saveBrainDumpAndCompleteR2(note: String) {
        viewModelScope.launch {
            val trimmed = note.trim()
            if (trimmed.isEmpty()) return@launch
            val record = getOrCreateTodayCore()
            val nowCompleted = !record.r2Completed
            repository.updateDailyCore(record.copy(r2BrainDumpNote = trimmed, r2Completed = true))
            if (nowCompleted) {
                applyCoreRewardAndNotify("[R2] Cognitive Offload Brain-Dump", 15, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.SEN, 1)
            }
        }
    }

    fun toggleNightDetoxGrayscale() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            val nextGray = !record.r3GrayscaleActive
            val nowCompleted = !record.r3Completed && nextGray && record.r3PcShutdownVerified
            repository.updateDailyCore(
                record.copy(
                    r3GrayscaleActive = nextGray,
                    r3Completed = record.r3Completed || nowCompleted
                )
            )
            if (nowCompleted) {
                applyCoreRewardAndNotify("[R3] Night Detox & 10:16 PM Lockout", 25, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 2)
            }
        }
    }

    fun toggleNightDetoxPcShutdown() {
        viewModelScope.launch {
            val record = getOrCreateTodayCore()
            val nextShutdown = !record.r3PcShutdownVerified
            val nowCompleted = !record.r3Completed && record.r3GrayscaleActive && nextShutdown
            repository.updateDailyCore(
                record.copy(
                    r3PcShutdownVerified = nextShutdown,
                    r3Completed = record.r3Completed || nowCompleted
                )
            )
            if (nowCompleted) {
                applyCoreRewardAndNotify("[R3] Night Detox & 10:16 PM Lockout", 25, DailyCoreEngine.DAILY_QUEST_GOLD, StatType.VIT, 2)
            }
        }
    }

    fun finalizeDailyCoreToday() {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            val record = getOrCreateTodayCore()
            if (record.evaluated) return@launch
            val completedCount = DailyCoreEngine.countCompletedCoreQuests(record)
            val failedCount = 10 - completedCount

            repository.updateDailyCore(record.copy(evaluated = true))

            val profile = repository.getProfileDirect() ?: HunterProfileEntity()
            val (nextTarget, nextStreak) = DailyCoreEngine.advanceStepProgression(
                currentTarget = profile.stepCurrentTarget,
                consecutiveCompletions = profile.stepConsecutiveCompletions,
                completedToday = record.p2Completed
            )
            repository.updateProfile(
                profile.copy(stepCurrentTarget = nextTarget, stepConsecutiveCompletions = nextStreak)
            )

            if (failedCount > 0) {
                val activation = PenaltyEngine.activatePenaltyZone(
                    stats = stats,
                    sourceDate = todayStr,
                    activeDate = todayStr,
                    failedCount = failedCount
                )
                repository.updateStats(activation.stats)
                repository.updatePenaltyZone(activation.penaltyZone)
                logHistory(todayStr, "PENALTY", "CRITICAL", activation.historyMessage)
                _notification.value = SystemNotification.PenaltyTriggered(
                    failedCount = failedCount,
                    goldDeducted = PenaltyEngine.GOLD_DEDUCTION,
                    senDecayed = activation.penaltyZone.decayedSen
                )
            } else {
                logHistory(
                    todayStr,
                    "DAILY_CORE",
                    "INFO",
                    "[LAYER 1 CLEARED: 10/10 non-negotiable survival quests completed on $todayStr.]"
                )
            }
        }
    }

    // --- Layer 3: Penalty Zone & Survival Quest Actions ---
    fun addSurvivalSquats(delta: Int) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            val penalty = repository.getPenaltyZoneDirect() ?: return@launch
            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val updated = PenaltyEngine.updateSurvivalSquats(penalty, delta, perks.survivalSquatTarget)
            repository.updatePenaltyZone(updated)
        }
    }

    fun completeSurvivalQuest(option: SurvivalOption) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            val penalty = repository.getPenaltyZoneDirect() ?: return@launch
            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val result = PenaltyEngine.completeSurvivalQuest(stats, penalty, option, perks.survivalSquatTarget)
                ?: return@launch
            repository.updateStats(result.stats)
            repository.updatePenaltyZone(result.penaltyZone)
            logHistory(todayStr, "PENALTY", "INFO", result.historyMessage)
            _notification.value = SystemNotification.SurvivalCleared(
                option = option,
                goldRestored = result.goldRestored,
                senRestored = result.senRestored
            )
        }
    }

    fun deployVitStreakShield() {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            val penalty = repository.getPenaltyZoneDirect() ?: return@launch
            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val result = PenaltyEngine.deployVitStreakShield(stats, penalty, perks.vitAvailableShields)
                ?: return@launch
            repository.updateStats(result.stats)
            repository.updatePenaltyZone(result.penaltyZone)
            logHistory(todayStr, "PENALTY", "INFO", result.historyMessage)
            _notification.value = SystemNotification.VitShieldDeployed(
                goldRefunded = result.goldRefunded,
                senRestored = result.senRestored,
                remainingShields = result.remainingShields
            )
        }
    }

    // --- Biomarker Assessment [R] ---
    fun saveBiomarkers(rhrBpm: Int?, vo2Max: Int?, maxPlankSeconds: Int?, bestFocusMinutes: Int) {
        viewModelScope.launch {
            repository.updateBiomarkers(
                BiomarkerEntity(
                    id = 1,
                    restingHeartRateBpm = rhrBpm?.takeIf { it > 0 },
                    vo2Max = vo2Max?.takeIf { it > 0 },
                    maxPlankSeconds = maxPlankSeconds?.takeIf { it > 0 },
                    bestFocusMinutes = max(0, bestFocusMinutes),
                    lastUpdatedDate = todayStr
                )
            )
        }
    }

    // --- Navigation & Notifications ---
    fun selectTab(tab: ActiveTab) {
        _activeTab.value = tab
    }

    fun dismissNotification() {
        _notification.value = null
    }

    // --- Layer 2: Custom Quest Actions (Self-Service Add / Edit / Complete / Undo / Delete) ---
    fun addQuest(
        name: String,
        difficulty: QuestDifficulty,
        isCounter: Boolean,
        targetValue: Int,
        associatedStat: StatType,
        recurrence: QuestRecurrence = QuestRecurrence.DAILY,
        projectId: Int? = null
    ) {
        val cleanName = name.trim()
        if (cleanName.isEmpty()) return
        viewModelScope.launch {
            repository.insertQuest(
                QuestEntity(
                    name = cleanName,
                    difficulty = difficulty,
                    isCounter = isCounter,
                    targetValue = if (isCounter) max(1, targetValue) else 1,
                    currentValue = 0,
                    associatedStat = associatedStat,
                    isCompleted = false,
                    lastCompletedTimestamp = 0L,
                    recurrence = recurrence.name,
                    projectId = projectId
                )
            )
            touchActiveDate()
        }
    }

    fun updateQuestDetails(
        quest: QuestEntity,
        name: String,
        difficulty: QuestDifficulty,
        isCounter: Boolean,
        targetValue: Int,
        associatedStat: StatType,
        recurrence: QuestRecurrence,
        projectId: Int? = quest.projectId
    ) {
        val cleanName = name.trim()
        if (cleanName.isEmpty()) return
        viewModelScope.launch {
            val safeTarget = if (isCounter) max(1, targetValue) else 1
            repository.updateQuest(
                quest.copy(
                    name = cleanName,
                    difficulty = difficulty,
                    isCounter = isCounter,
                    targetValue = safeTarget,
                    currentValue = quest.currentValue.coerceIn(0, safeTarget),
                    associatedStat = associatedStat,
                    recurrence = recurrence.name,
                    projectId = projectId
                )
            )
        }
    }

    fun deleteQuest(quest: QuestEntity) {
        viewModelScope.launch {
            repository.deleteQuest(quest)
        }
    }

    fun toggleQuest(quest: QuestEntity) {
        viewModelScope.launch {
            if (quest.isCompleted) {
                // Safe Undo / Reopen without duplicating rewards later
                repository.updateQuest(
                    quest.copy(
                        currentValue = 0,
                        isCompleted = false
                    )
                )
            } else {
                val alreadyAwardedToday = quest.lastCompletedTimestamp > 0L &&
                    SleepWakeEngine.getLocalDateString(quest.lastCompletedTimestamp) == todayStr
                val updated = quest.copy(
                    currentValue = quest.targetValue,
                    isCompleted = true,
                    lastCompletedTimestamp = System.currentTimeMillis()
                )
                repository.updateQuest(updated)
                if (!alreadyAwardedToday) {
                    awardRewards(quest.difficulty, quest.associatedStat, quest.name)
                }
                touchActiveDate()
            }
        }
    }

    fun incrementQuest(quest: QuestEntity, delta: Int) {
        if (quest.isCompleted) return
        viewModelScope.launch {
            val newValue = (quest.currentValue + delta).coerceIn(0, quest.targetValue)
            val isNowCompleted = newValue >= quest.targetValue
            val alreadyAwardedToday = quest.lastCompletedTimestamp > 0L &&
                SleepWakeEngine.getLocalDateString(quest.lastCompletedTimestamp) == todayStr
            val updated = quest.copy(
                currentValue = newValue,
                isCompleted = isNowCompleted,
                lastCompletedTimestamp = if (isNowCompleted) System.currentTimeMillis() else quest.lastCompletedTimestamp
            )
            repository.updateQuest(updated)
            if (isNowCompleted && !alreadyAwardedToday) {
                awardRewards(quest.difficulty, quest.associatedStat, quest.name)
            }
            touchActiveDate()
        }
    }

    private suspend fun awardRewards(difficulty: QuestDifficulty, stat: StatType, questName: String) {
        val scheme = SystemConfig.DIFFICULTY_REWARDS[difficulty] ?: return
        applyCoreRewardAndNotify(
            questName = questName,
            xpReward = scheme.xpReward,
            goldReward = scheme.goldReward,
            statType = stat,
            statIncrease = scheme.statIncrease
        )
    }

    // --- Dopamine Exchange Store [E] Actions ---
    fun addReward(name: String, goldCost: Int) {
        viewModelScope.launch {
            repository.insertReward(
                RewardEntity(
                    name = name,
                    goldCost = max(1, goldCost),
                    purchaseCount = 0
                )
            )
        }
    }

    fun deleteReward(reward: RewardEntity) {
        viewModelScope.launch {
            repository.deleteReward(reward)
        }
    }

    fun loadBlueprintStorePresets() {
        viewModelScope.launch {
            val existing = repository.getAllRewardsDirect()
            val missing = RankAndPerksEngine.getMissingBlueprintPresets(existing)
            missing.forEach { preset ->
                repository.insertReward(preset)
            }
        }
    }

    fun useFreeDistractionMinutes(minutes: Int) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            if (stats.isGoldFrozen || stats.gold < 0) return@launch
            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val record = getOrCreateTodayCore()
            val nextUsed = min(
                perks.senFreeDistractionMinutesPerDay,
                record.freeDistractionMinutesUsed + max(0, minutes)
            )
            repository.updateDailyCore(record.copy(freeDistractionMinutesUsed = nextUsed))
        }
    }

    fun purchaseReward(reward: RewardEntity) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            // Fix pre-existing bug: enforce both Ibadah Gold freeze AND Gold Debt (< 0) lock
            if (stats.isGoldFrozen || stats.gold < 0) return@launch

            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val effectiveCost = RankAndPerksEngine.calculateDiscountedRewardCost(
                baseCost = reward.goldCost,
                senDiscountPercent = perks.senGoldTaxDiscountPercent
            )
            if (stats.gold >= effectiveCost) {
                val updatedStats = stats.copy(gold = stats.gold - effectiveCost)
                repository.updateStats(updatedStats)

                val updatedReward = reward.copy(purchaseCount = reward.purchaseCount + 1)
                repository.updateReward(updatedReward)

                _notification.value = SystemNotification.RewardPurchased(
                    rewardName = reward.name,
                    cost = effectiveCost
                )
            }
        }
    }

    // --- Phase 2: Native Android System OS Launcher & 3-Tier App Firewall ---
    fun syncInstalledApps(scanned: List<ManagedAppEntity>) {
        viewModelScope.launch {
            if (scanned.isNotEmpty()) {
                repository.upsertManagedApps(scanned)
            }
        }
    }

    fun updateManagedAppTier(packageName: String, newTier: AppTier) {
        viewModelScope.launch {
            val all = repository.getAllManagedAppsDirect()
            val target = all.firstOrNull { it.packageName == packageName } ?: return@launch
            val (defaultCost, defaultDuration) = InstalledAppsHelper.defaultPassCostFor(
                target.packageName,
                target.appName
            )
            repository.upsertManagedApp(
                target.copy(
                    tier = newTier.name,
                    category = when (newTier) {
                        AppTier.ESSENTIAL -> "Utility"
                        AppTier.INTENTIONAL -> "Work"
                        AppTier.VAULT -> "Vault"
                    },
                    passCostGold = if (newTier == AppTier.VAULT && target.passCostGold <= 0) defaultCost else target.passCostGold,
                    passDurationMinutes = if (newTier == AppTier.VAULT && target.passDurationMinutes <= 0) defaultDuration else target.passDurationMinutes
                )
            )
        }
    }

    fun startIntentionalAppSession(
        app: ManagedAppEntity,
        durationMinutes: Int,
        purpose: String,
        onReady: () -> Unit
    ) {
        viewModelScope.launch {
            val nowMs = System.currentTimeMillis()
            repository.purgeExpiredAppSessions(nowMs)
            val safeDuration = durationMinutes.coerceIn(5, 120)
            val cleanPurpose = purpose.trim().ifBlank { "Intentional task" }
            repository.insertAppSession(
                ActiveAppSessionEntity(
                    id = UUID.randomUUID().toString(),
                    packageName = app.packageName,
                    appName = app.appName,
                    kind = "INTENTIONAL",
                    purpose = cleanPurpose,
                    startedAtMs = nowMs,
                    expiresAtMs = nowMs + safeDuration * 60_000L
                )
            )
            logHistory(
                date = todayStr,
                category = "OS",
                severity = "INFO",
                message = "[TIER 2 TIMEBOX] ${app.appName} (${safeDuration}m): $cleanPurpose"
            )
            onReady()
        }
    }

    fun unlockVaultAppWithGold(
        app: ManagedAppEntity,
        onUnlocked: () -> Unit
    ) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            if (stats.isGoldFrozen || stats.gold < 0) return@launch

            val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
            val effectiveCost = RankAndPerksEngine.calculateDiscountedRewardCost(
                baseCost = app.passCostGold,
                senDiscountPercent = perks.senGoldTaxDiscountPercent
            )
            if (stats.gold < effectiveCost) return@launch

            val nowMs = System.currentTimeMillis()
            repository.purgeExpiredAppSessions(nowMs)
            repository.updateStats(stats.copy(gold = stats.gold - effectiveCost))
            val durationMin = app.passDurationMinutes.coerceIn(10, 120)
            repository.insertAppSession(
                ActiveAppSessionEntity(
                    id = UUID.randomUUID().toString(),
                    packageName = app.packageName,
                    appName = app.appName,
                    kind = "GOLD_PASS",
                    purpose = "Dopamine Vault Pass (-${effectiveCost} G)",
                    startedAtMs = nowMs,
                    expiresAtMs = nowMs + durationMin * 60_000L
                )
            )
            logHistory(
                date = todayStr,
                category = "OS",
                severity = "INFO",
                message = "[DOPAMINE VAULT UNLOCKED] ${app.appName} for ${durationMin}m (-${effectiveCost} G)."
            )
            onUnlocked()
        }
    }

    fun endAppSession(sessionId: String) {
        viewModelScope.launch {
            repository.deleteAppSession(sessionId)
        }
    }

    fun startGlobalDeepRaidLock(durationMinutes: Int) {
        viewModelScope.launch {
            val runtime = repository.getOsRuntimeStateDirect() ?: OsRuntimeStateEntity()
            val safeDuration = durationMinutes.coerceIn(5, 180)
            repository.upsertOsRuntimeState(
                runtime.copy(
                    deepRaidStartedAtMs = System.currentTimeMillis(),
                    deepRaidDurationMinutes = safeDuration
                )
            )
            logHistory(
                date = todayStr,
                category = "OS",
                severity = "INFO",
                message = "[DEEP RAID FOCUS LOCK ARMED] ${safeDuration}m system-wide lock active."
            )
        }
    }

    fun finishGlobalDeepRaidLock(completed: Boolean) {
        viewModelScope.launch {
            val runtime = repository.getOsRuntimeStateDirect() ?: OsRuntimeStateEntity()
            val startedAt = runtime.deepRaidStartedAtMs
            val plannedMinutes = runtime.deepRaidDurationMinutes.coerceAtLeast(5)
            repository.upsertOsRuntimeState(
                runtime.copy(
                    deepRaidStartedAtMs = 0L
                )
            )
            if (startedAt > 0L) {
                val elapsedMinutes = ((System.currentTimeMillis() - startedAt) / 60_000L).toInt().coerceAtLeast(1)
                if (completed) {
                    completeDeepRaid(max(elapsedMinutes, plannedMinutes))
                } else {
                    logDeepRaidBailout(elapsedMinutes, "Ended early from OS Launcher")
                }
            }
        }
    }

    fun acknowledgeMorningBriefing() {
        viewModelScope.launch {
            val existing = repository.getSleepForDateDirect(todayStr)
            if (existing != null && !existing.briefingAcknowledged) {
                repository.upsertSleepSession(existing.copy(briefingAcknowledged = true))
            }
        }
    }

    fun calibrateSleepSession(sleptHour: Int, sleptMin: Int, wokeHour: Int, wokeMin: Int) {
        viewModelScope.launch {
            val profile = repository.getProfileDirect() ?: HunterProfileEntity()
            val calibrated = SleepWakeEngine.buildCalibratedSession(
                sleptHour = sleptHour,
                sleptMinute = sleptMin,
                wokeHour = wokeHour,
                wokeMinute = wokeMin,
                profile = profile
            )
            repository.upsertSleepSession(calibrated)
            if (calibrated.curfewHonored && calibrated.durationHours >= (profile.sleepDurationHours - 0.5).coerceAtLeast(4.0)) {
                val todayCore = getOrCreateTodayCore()
                if (!todayCore.r2Completed) {
                    repository.updateDailyCore(todayCore.copy(r2Completed = true))
                }
            }
            logHistory(
                date = todayStr,
                category = "OS",
                severity = "INFO",
                message = "[SLEEP CALIBRATED] ${SleepWakeEngine.formatTime12h(calibrated.sleptAtMs)} -> ${SleepWakeEngine.formatTime12h(calibrated.wokeAtMs)} (${calibrated.durationHours}h)."
            )
        }
    }

    fun toggleAutoSleepDetect(enabled: Boolean) {
        viewModelScope.launch {
            val runtime = repository.getOsRuntimeStateDirect() ?: OsRuntimeStateEntity()
            repository.upsertOsRuntimeState(runtime.copy(autoSleepDetectEnabled = enabled))
        }
    }

    fun toggleOsFirewall(enabled: Boolean) {
        viewModelScope.launch {
            val runtime = repository.getOsRuntimeStateDirect() ?: OsRuntimeStateEntity()
            repository.upsertOsRuntimeState(runtime.copy(osFirewallEnabled = enabled))
        }
    }

    fun toggleShortFormShield(enabled: Boolean) {
        viewModelScope.launch {
            val runtime = repository.getOsRuntimeStateDirect() ?: OsRuntimeStateEntity()
            repository.upsertOsRuntimeState(runtime.copy(shortFormShieldEnabled = enabled))
        }
    }

    // --- Phase 3: Adaptive Coach Mode & Self-Service Mission/Projects ---
    private suspend fun getOrCreateTodayCoach(): AdaptiveCoachEntity {
        val current = repository.getAdaptiveCoachDirect() ?: AdaptiveCoachEntity()
        return AdaptiveCoachEngine.normalizeForToday(current, todayStr)
    }

    private suspend fun touchActiveDate() {
        val coach = getOrCreateTodayCoach()
        if (coach.lastActiveDate != todayStr) {
            repository.upsertAdaptiveCoach(coach.copy(lastActiveDate = todayStr))
        }
    }

    fun setSystemMode(mode: SystemMode) {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            repository.upsertAdaptiveCoach(coach.copy(systemMode = mode.name, lastActiveDate = todayStr))
            logHistory(
                date = todayStr,
                category = "COACH",
                severity = "INFO",
                message = "[MODE SWITCHED] Active discipline engine: ${mode.label}."
            )
        }
    }

    fun setEnergyLevel(level: EnergyLevel) {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            repository.upsertAdaptiveCoach(
                coach.copy(
                    energyLevel = level.name,
                    overwhelmedModeActive = false,
                    lastActiveDate = todayStr
                )
            )
        }
    }

    fun toggleOverwhelmedRescue() {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            repository.upsertAdaptiveCoach(
                coach.copy(
                    overwhelmedModeActive = !coach.overwhelmedModeActive,
                    lastActiveDate = todayStr
                )
            )
        }
    }

    fun togglePlannedLeisure() {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            repository.upsertAdaptiveCoach(
                coach.copy(
                    plannedLeisureActive = !coach.plannedLeisureActive,
                    lastActiveDate = todayStr
                )
            )
        }
    }

    fun incrementPrimaryCounter(delta: Int) {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            val next = (coach.primaryCounterToday + delta).coerceIn(0, 999)
            repository.upsertAdaptiveCoach(
                coach.copy(
                    primaryCounterToday = next,
                    primaryCounterDate = todayStr,
                    lastActiveDate = todayStr
                )
            )
            if (delta > 0 && coach.primaryCounterToday < coach.primaryCounterTarget && next >= coach.primaryCounterTarget) {
                applyCoreRewardAndNotify(
                    questName = "${coach.primaryMissionTitle} (${coach.primaryCounterLabel})",
                    xpReward = 60,
                    goldReward = 25,
                    statType = StatType.INT,
                    statIncrease = 1
                )
            }
        }
    }

    fun saveTomorrowFirstStep(step: String) {
        val clean = step.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            repository.upsertAdaptiveCoach(coach.copy(tomorrowFirstStep = clean, lastActiveDate = todayStr))
        }
    }

    fun toggleNonNegotiable(slot: String) {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            val updated = when (slot) {
                "WAKE" -> coach.copy(nonNegWakeDone = !coach.nonNegWakeDone)
                "CUTOFF" -> coach.copy(nonNegCutoffDone = !coach.nonNegCutoffDone)
                "FOCUS" -> coach.copy(nonNegFocusDone = !coach.nonNegFocusDone)
                else -> coach
            }.copy(nonNegDate = todayStr, lastActiveDate = todayStr)
            repository.upsertAdaptiveCoach(updated)
        }
    }

    fun updatePrimaryMission(
        missionTitle: String,
        counterLabel: String,
        counterTarget: Int,
        wakeTargetLabel: String,
        cutoffTargetLabel: String,
        jobTitle: String,
        jobWindowLabel: String
    ) {
        val cleanTitle = missionTitle.trim()
        if (cleanTitle.isEmpty()) return
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            repository.upsertAdaptiveCoach(
                coach.copy(
                    primaryMissionTitle = cleanTitle,
                    primaryCounterLabel = counterLabel.trim().ifBlank { coach.primaryCounterLabel },
                    primaryCounterTarget = counterTarget.coerceIn(1, 500),
                    wakeTargetLabel = wakeTargetLabel.trim().ifBlank { coach.wakeTargetLabel },
                    cutoffTargetLabel = cutoffTargetLabel.trim().ifBlank { coach.cutoffTargetLabel },
                    jobTitle = jobTitle.trim().ifBlank { coach.jobTitle },
                    jobWindowLabel = jobWindowLabel.trim().ifBlank { coach.jobWindowLabel },
                    lastActiveDate = todayStr
                )
            )
            logHistory(
                date = todayStr,
                category = "COACH",
                severity = "INFO",
                message = "[PRIMARY MISSION UPDATED] $cleanTitle"
            )
        }
    }

    fun createProject(
        title: String,
        category: String,
        rank: String,
        milestoneTitles: List<String>,
        setAsActiveMission: Boolean = false
    ) {
        val cleanTitle = title.trim()
        if (cleanTitle.isEmpty()) return
        viewModelScope.launch {
            val (xp, gold) = when (rank) {
                "S-Rank" -> 800 to 350
                "A-Rank" -> 500 to 220
                "B-Rank" -> 350 to 150
                else -> 200 to 90
            }
            val projectId = repository.insertProject(
                ProjectEntity(
                    title = cleanTitle,
                    category = category.trim().ifBlank { "General" },
                    rank = rank,
                    xpReward = xp,
                    goldReward = gold,
                    isCompleted = false,
                    createdAtMs = System.currentTimeMillis()
                )
            ).toInt()
            val cleanedSteps = milestoneTitles.map { it.trim() }.filter { it.isNotEmpty() }
            cleanedSteps.forEachIndexed { idx, stepTitle ->
                repository.insertMilestone(
                    ProjectMilestoneEntity(
                        projectId = projectId,
                        title = stepTitle,
                        isCompleted = false,
                        sortOrder = idx
                    )
                )
            }
            if (setAsActiveMission) {
                val coach = getOrCreateTodayCoach()
                repository.upsertAdaptiveCoach(
                    coach.copy(
                        primaryMissionTitle = cleanTitle,
                        activeProjectId = projectId,
                        tomorrowFirstStep = cleanedSteps.firstOrNull() ?: coach.tomorrowFirstStep,
                        lastActiveDate = todayStr
                    )
                )
            }
            logHistory(
                date = todayStr,
                category = "PROJECT",
                severity = "INFO",
                message = "[PROJECT CREATED] $cleanTitle ($rank, ${cleanedSteps.size} steps)."
            )
        }
    }

    fun updateProject(project: ProjectEntity, title: String, category: String, rank: String) {
        val clean = title.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch {
            repository.updateProject(
                project.copy(
                    title = clean,
                    category = category.trim().ifBlank { project.category },
                    rank = rank
                )
            )
        }
    }

    fun deleteProject(project: ProjectEntity) {
        viewModelScope.launch {
            repository.deleteMilestonesForProject(project.id)
            repository.deleteProject(project)
            val coach = getOrCreateTodayCoach()
            if (coach.activeProjectId == project.id) {
                repository.upsertAdaptiveCoach(coach.copy(activeProjectId = null))
            }
        }
    }

    fun setActiveMissionProject(project: ProjectEntity) {
        viewModelScope.launch {
            val coach = getOrCreateTodayCoach()
            val milestones = repository.getMilestonesForProjectDirect(project.id)
            val nextStep = milestones.firstOrNull { !it.isCompleted }?.title
            repository.upsertAdaptiveCoach(
                coach.copy(
                    primaryMissionTitle = project.title,
                    activeProjectId = project.id,
                    tomorrowFirstStep = nextStep ?: coach.tomorrowFirstStep,
                    lastActiveDate = todayStr
                )
            )
        }
    }

    fun addMilestone(projectId: Int, title: String) {
        val clean = title.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch {
            val existing = repository.getMilestonesForProjectDirect(projectId)
            val nextOrder = (existing.maxOfOrNull { it.sortOrder } ?: -1) + 1
            repository.insertMilestone(
                ProjectMilestoneEntity(
                    projectId = projectId,
                    title = clean,
                    isCompleted = false,
                    sortOrder = nextOrder
                )
            )
        }
    }

    fun updateMilestone(milestone: ProjectMilestoneEntity, newTitle: String) {
        val clean = newTitle.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch {
            repository.updateMilestone(milestone.copy(title = clean))
        }
    }

    fun toggleMilestone(project: ProjectEntity, milestone: ProjectMilestoneEntity) {
        viewModelScope.launch {
            val toggled = milestone.copy(isCompleted = !milestone.isCompleted)
            repository.updateMilestone(toggled)
            val all = repository.getMilestonesForProjectDirect(project.id)
            val allDone = all.isNotEmpty() && all.all { it.isCompleted }
            if (allDone && !project.isCompleted) {
                repository.updateProject(project.copy(isCompleted = true))
                applyCoreRewardAndNotify(
                    questName = "Project Cleared: ${project.title}",
                    xpReward = project.xpReward,
                    goldReward = project.goldReward,
                    statType = StatType.INT,
                    statIncrease = 2
                )
            } else if (!allDone && project.isCompleted) {
                repository.updateProject(project.copy(isCompleted = false))
            }
            touchActiveDate()
        }
    }

    fun deleteMilestone(milestone: ProjectMilestoneEntity) {
        viewModelScope.launch {
            repository.deleteMilestone(milestone)
        }
    }
}
