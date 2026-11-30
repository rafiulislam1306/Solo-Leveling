package com.example.sololevelingproductivity.ui.main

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
import com.example.sololevelingproductivity.launcher.AppAccessStatus
import com.example.sololevelingproductivity.launcher.AppFirewallContext
import com.example.sololevelingproductivity.launcher.AppFirewallEngine
import com.example.sololevelingproductivity.launcher.AppTier
import com.example.sololevelingproductivity.launcher.ShortFormBlockerEngine
import com.example.sololevelingproductivity.launcher.SleepQualityTier
import com.example.sololevelingproductivity.launcher.SleepWakeEngine
import com.example.sololevelingproductivity.logic.AdaptiveCoachEngine
import com.example.sololevelingproductivity.logic.DailyCoreEngine
import com.example.sololevelingproductivity.logic.EnergyLevel
import com.example.sololevelingproductivity.logic.PenaltyEngine
import com.example.sololevelingproductivity.logic.ProfileEngine
import com.example.sololevelingproductivity.logic.QuestRecurrence
import com.example.sololevelingproductivity.logic.RankAndPerksEngine
import com.example.sololevelingproductivity.logic.SurvivalOption
import com.example.sololevelingproductivity.logic.SystemMode
import java.util.Calendar
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class MainScreenViewModelTest {
    private val testDispatcher = StandardTestDispatcher()

    @Before
    fun setUp() {
        Dispatchers.setMain(testDispatcher)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun uiState_initializesDefaultsIbadahDailyCoreAndBlueprintPresetsOnFirstLaunch() = runTest {
        val fakeRepository = FakeSystemRepository()
        val viewModel = MainScreenViewModel(fakeRepository)
        advanceUntilIdle()

        assertEquals(ActiveTab.OS, viewModel.uiState.value.activeTab)
        assertNotNull(fakeRepository.getStatsDirect())
        assertNotNull(fakeRepository.getProfileDirect())
        assertNotNull(fakeRepository.getOsRuntimeStateDirect())
        assertTrue(fakeRepository.getAllRewardsDirect().size == 4)
        assertTrue(fakeRepository.ibadahCount() >= 1)
        assertTrue(fakeRepository.dailyCoreCount() >= 1)
    }

    @Test
    fun purchaseReward_blocksWhenGoldFrozenOrInGoldDebtAndAppliesSenDiscount() = runTest {
        val fakeRepository = FakeSystemRepository()
        val viewModel = MainScreenViewModel(fakeRepository)
        advanceUntilIdle()

        val gamingReward = fakeRepository.getAllRewardsDirect().first { it.presetCode == "E2-Gaming" }
        assertEquals(50, gamingReward.goldCost)

        // 1. Frozen due to Ibadah Debt -> purchase must be rejected even with 100G
        val baseStats = fakeRepository.getStatsDirect()!!
        fakeRepository.updateStats(baseStats.copy(gold = 100, ibadahDebt = 1, isGoldFrozen = true))
        viewModel.purchaseReward(gamingReward)
        advanceUntilIdle()
        assertEquals(100, fakeRepository.getStatsDirect()!!.gold)

        // 2. Unfrozen with SEN 20 (-20% discount -> 50G becomes 40G)
        fakeRepository.updateStats(baseStats.copy(gold = 45, sen = 20, ibadahDebt = 0, isGoldFrozen = false))
        viewModel.purchaseReward(gamingReward)
        advanceUntilIdle()
        assertEquals(5, fakeRepository.getStatsDirect()!!.gold)
        assertEquals(1, fakeRepository.getAllRewardsDirect().first { it.id == gamingReward.id }.purchaseCount)
    }

    @Test
    fun profileEngine_matchesExactBlueprintHydrationAndCircadianSchedule() {
        val hydration = ProfileEngine.calculateHydrationPlan(70.0)
        assertEquals(2450, hydration.totalDailyMl)
        assertEquals(490, hydration.morningTargetMl)

        val normal = ProfileEngine.calculateBiologicalSchedule(23, 0, 5, isPenaltyMode = false)
        assertEquals("11:00 PM", normal.bedtime)
        assertEquals("04:00 AM", normal.wakeUp)
        assertEquals("05:30 AM", normal.caffeineBufferEnd)
        assertEquals("06:00 AM", normal.morningBootEnd)
        assertEquals(2, normal.morningBootHours)
        assertEquals("09:30 PM", normal.warmLightStart)
        assertEquals("10:15 PM", normal.shutdownCurfew)
        assertEquals("10:16 PM", normal.pcLockout)

        val penalty = ProfileEngine.calculateBiologicalSchedule(23, 0, 5, isPenaltyMode = true)
        assertEquals("07:00 AM", penalty.morningBootEnd)
        assertEquals(3, penalty.morningBootHours)
    }

    @Test
    fun dailyCoreEngine_scalesCalisthenicsStepsAndDeepRaidGold() {
        val dayA = DailyCoreEngine.getCalisthenicsPlan("A", 13) // +3 STR above 10
        assertEquals(18, dayA[0].targetPerSet) // 15 + 3 Air Squats
        assertEquals(13, dayA[1].targetPerSet) // 10 + 3 Pushups

        val (targetAfter3, streakAfter3) = DailyCoreEngine.advanceStepProgression(5000, 2, true)
        assertEquals(5500, targetAfter3)
        assertEquals(0, streakAfter3)

        assertEquals(18, DailyCoreEngine.calculateDeepRaidFocusGold(90, 1.0))
        assertEquals(27, DailyCoreEngine.calculateDeepRaidFocusGold(90, 1.5))
    }

    @Test
    fun penaltyAndRankEngines_enforcesSanctionsSurvivalVitShieldAndBiomarkerRanks() {
        val stats = CharacterStatsEntity(
            level = 1,
            xp = 0,
            gold = 10,
            str = 15, // -10 squats -> 90 target
            vit = 20, // 2 VIT Streak Shields
            agi = 10,
            intel = 20, // 1.5x INT focus multiplier
            sen = 15, // -10% Store tax
            equippedTitle = SystemConfig.STARTING_TITLE
        )
        val perks = RankAndPerksEngine.computeActiveStatPerks(stats)
        assertEquals(90, perks.survivalSquatTarget)
        assertEquals(2, perks.vitAvailableShields)
        assertEquals(1.5, perks.intFocusMultiplier, 0.001)
        assertEquals(10, perks.senGoldTaxDiscountPercent)

        // Activate Penalty Zone: -50G -> -40G debt, -1 SEN
        val activated = PenaltyEngine.activatePenaltyZone(stats, "2026-11-26", "2026-11-27", 3)
        assertEquals(-40, activated.stats.gold)
        assertEquals(14, activated.stats.sen)
        assertTrue(activated.penaltyZone.isActive)

        // Complete Survival Quest: wipes +30G (-10G), restores +1 SEN, lifts lockout
        val cleared = PenaltyEngine.completeSurvivalQuest(
            activated.stats,
            activated.penaltyZone,
            SurvivalOption.SQUATS,
            perks.survivalSquatTarget
        )!!
        assertEquals(-10, cleared.stats.gold)
        assertEquals(15, cleared.stats.sen)
        assertFalse(cleared.penaltyZone.isActive)

        // VIT Streak Shield absorbs Penalty Zone completely
        val shielded = PenaltyEngine.deployVitStreakShield(
            activated.stats,
            activated.penaltyZone,
            perks.vitAvailableShields
        )!!
        assertEquals(10, shielded.stats.gold)
        assertEquals(15, shielded.stats.sen)
        assertEquals(1, shielded.stats.vitShieldsUsed)
        assertFalse(shielded.penaltyZone.isActive)

        // Biomarker ranks [R2] & [R3]
        val assessment = RankAndPerksEngine.evaluateBiomarkerRanks(
            BiomarkerEntity(
                restingHeartRateBpm = 48,
                vo2Max = 58,
                maxPlankSeconds = 310,
                bestFocusMinutes = 90
            )
        )
        assertEquals("S-Rank", assessment.physicalRank)
        assertEquals("S-Rank", assessment.cognitiveRank)
        assertEquals("S-Rank", assessment.overallBiomarkerRank)
    }

    @Test
    fun sleepWakeEngine_detectsOvernightLockscreenSleepAndAnchorsMorningSchedule() {
        val profile = HunterProfileEntity(
            bedtimeHour = 23,
            bedtimeMinute = 0,
            sleepDurationHours = 7
        )
        val sleepCal = Calendar.getInstance().apply {
            set(2026, Calendar.NOVEMBER, 26, 22, 50, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val wakeCal = Calendar.getInstance().apply {
            set(2026, Calendar.NOVEMBER, 27, 5, 50, 0)
            set(Calendar.MILLISECOND, 0)
        }

        val detected = SleepWakeEngine.detectOvernightWake(
            lastScreenOffMs = sleepCal.timeInMillis,
            wakeNowMs = wakeCal.timeInMillis,
            existingTodaySession = null,
            profile = profile,
            autoDetectEnabled = true
        )
        assertNotNull(detected)
        assertEquals(7.0, detected!!.durationHours, 0.01)
        assertEquals(SleepQualityTier.PEAK.name, detected.quality)
        assertTrue(detected.curfewHonored)
        assertFalse(detected.briefingAcknowledged)

        val anchors = SleepWakeEngine.computeLiveWakeAnchors(detected, profile, morningBootHours = 2)
        assertTrue(anchors.isAnchoredToDetectedWake)
        assertEquals("05:50 AM", anchors.wakeTimeLabel)
        assertEquals("07:20 AM", anchors.caffeineUnlockLabel)
        assertEquals("07:50 AM", anchors.morningBootEndLabel)
    }

    @Test
    fun appFirewallEngine_enforcesThreeTierDisciplineAndGoldPassAccess() {
        val nowMs = 1_700_000_000_000L
        val phoneApp = ManagedAppEntity("com.android.dialer", "Phone", "Utility", AppTier.ESSENTIAL.name)
        val docsApp = ManagedAppEntity("com.google.android.apps.docs", "Docs", "Work", AppTier.INTENTIONAL.name)
        val youtubeApp = ManagedAppEntity("com.google.android.youtube", "YouTube", "Vault", AppTier.VAULT.name, 30, 60)

        val baseCtx = AppFirewallContext(
            activeSessions = emptyList(),
            isDeepRaidActive = false,
            isMorningBootActive = false,
            isCurfewActive = false,
            isGoldFrozen = false,
            inGoldDebt = false,
            nowMs = nowMs
        )

        // Tier 1 Essential is always open, even during Deep Raid + Curfew + Debt
        val raidCtx = baseCtx.copy(isDeepRaidActive = true, isCurfewActive = true, isGoldFrozen = true)
        assertEquals(AppAccessStatus.OPEN, AppFirewallEngine.evaluateAccess(phoneApp, raidCtx).status)

        // Tier 2 Intentional needs purpose normally, hard-blocked during Deep Raid
        assertEquals(AppAccessStatus.NEEDS_PURPOSE, AppFirewallEngine.evaluateAccess(docsApp, baseCtx).status)
        assertEquals(AppAccessStatus.HARD_BLOCKED, AppFirewallEngine.evaluateAccess(docsApp, raidCtx).status)

        // Tier 3 Vault is locked by default, unlocks with active Gold Pass, hard-blocked on Ibadah Debt
        assertEquals(AppAccessStatus.LOCKED_VAULT, AppFirewallEngine.evaluateAccess(youtubeApp, baseCtx).status)
        val passSession = ActiveAppSessionEntity(
            id = "pass-1",
            packageName = youtubeApp.packageName,
            appName = youtubeApp.appName,
            kind = "GOLD_PASS",
            purpose = "Dopamine Vault Pass",
            startedAtMs = nowMs - 60_000L,
            expiresAtMs = nowMs + 1_800_000L
        )
        assertEquals(
            AppAccessStatus.PASS_ACTIVE,
            AppFirewallEngine.evaluateAccess(youtubeApp, baseCtx.copy(activeSessions = listOf(passSession))).status
        )
        assertEquals(
            AppAccessStatus.HARD_BLOCKED,
            AppFirewallEngine.evaluateAccess(youtubeApp, baseCtx.copy(isGoldFrozen = true, activeSessions = listOf(passSession))).status
        )
    }

    @Test
    fun shortFormBlockerEngine_detectsReelsAndShortsWhileAllowingNormalScreens() {
        // YouTube Shorts view IDs trigger block
        val ytShorts = ShortFormBlockerEngine.detectShortFormScreen(
            packageName = "com.google.android.youtube",
            className = "com.google.android.apps.youtube.app.watchwhile.MainActivity",
            viewIdsAndLabels = listOf("com.google.android.youtube:id/reel_watch_fragment")
        )
        assertTrue(ytShorts.isShortFormFeed)
        assertEquals("YouTube Shorts", ytShorts.platformLabel)

        // Normal YouTube long-form watch screen is allowed
        val ytLong = ShortFormBlockerEngine.detectShortFormScreen(
            packageName = "com.google.android.youtube",
            className = "com.google.android.apps.youtube.app.watchwhile.MainActivity",
            viewIdsAndLabels = listOf("com.google.android.youtube:id/watch_player")
        )
        assertFalse(ytLong.isShortFormFeed)

        // Instagram Reels triggers block; Instagram DMs stay allowed
        val igReels = ShortFormBlockerEngine.detectShortFormScreen(
            packageName = "com.instagram.android",
            className = "com.instagram.mainactivity.InstagramMainActivity",
            viewIdsAndLabels = listOf("com.instagram.android:id/clips_viewer_view_pager")
        )
        assertTrue(igReels.isShortFormFeed)

        val igDm = ShortFormBlockerEngine.detectShortFormScreen(
            packageName = "com.instagram.android",
            className = "com.instagram.mainactivity.InstagramMainActivity",
            viewIdsAndLabels = listOf("com.instagram.android:id/direct_inbox_list")
        )
        assertFalse(igDm.isShortFormFeed)

        // TikTok is always short-form
        val tiktok = ShortFormBlockerEngine.detectShortFormScreen(
            packageName = "com.zhiliaoapp.musically",
            className = "MainActivity",
            viewIdsAndLabels = emptyList()
        )
        assertTrue(tiktok.isShortFormFeed)
    }

    @Test
    fun adaptiveCoachEngine_buildsGentleRestartAndEnergyRecommendations() {
        val coach = AdaptiveCoachEntity(
            systemMode = SystemMode.ADAPTIVE_COACH.name,
            energyLevel = EnergyLevel.LOW.name,
            lastActiveDate = "2026-11-24",
            tomorrowFirstStep = "Send 3 Reddit DMs at 6:05 AM"
        )
        assertEquals(4, AdaptiveCoachEngine.computeMissedDays("2026-11-24", "2026-11-29"))
        val gentle = AdaptiveCoachEngine.buildRecommendation(coach, "2026-11-29", null)
        assertTrue(gentle.showGentleRestart)
        assertEquals(2, gentle.suggestedMinutes)

        val highRec = AdaptiveCoachEngine.buildRecommendation(
            coach.copy(lastActiveDate = "2026-11-29", energyLevel = EnergyLevel.HIGH.name),
            "2026-11-29",
            null
        )
        assertFalse(highRec.showGentleRestart)
        assertEquals(50, highRec.suggestedMinutes)
    }

    @Test
    fun selfServiceCrud_projectsMilestonesQuestEditAndSafeUndoWorkEndToEnd() = runTest {
        val fakeRepository = FakeSystemRepository()
        val viewModel = MainScreenViewModel(fakeRepository)
        advanceUntilIdle()

        // Starter project is seeded automatically
        assertTrue(fakeRepository.getAllProjectsDirect().isNotEmpty())

        // Create custom project with milestones and set as Active Mission
        viewModel.createProject(
            title = "Client Funnel Upgrade",
            category = "Income",
            rank = "A-Rank",
            milestoneTitles = listOf("Draft offer", "Send 10 DMs"),
            setAsActiveMission = true
        )
        advanceUntilIdle()

        val createdProject = fakeRepository.getAllProjectsDirect().first { it.title == "Client Funnel Upgrade" }
        assertEquals(createdProject.id, fakeRepository.getAdaptiveCoachDirect()?.activeProjectId)
        val steps = fakeRepository.getMilestonesForProjectDirect(createdProject.id)
        assertEquals(2, steps.size)

        // Add, edit, complete, and undo a quest without double-awarding Gold
        val goldBefore = fakeRepository.getStatsDirect()!!.gold
        viewModel.addQuest(
            name = "Draft Reddit Case Study",
            difficulty = QuestDifficulty.MEDIUM,
            isCounter = false,
            targetValue = 1,
            associatedStat = StatType.INT,
            recurrence = QuestRecurrence.ONE_TIME,
            projectId = createdProject.id
        )
        advanceUntilIdle()

        val quest = fakeRepository.questsDirect().first { it.name == "Draft Reddit Case Study" }
        viewModel.updateQuestDetails(
            quest = quest,
            name = "Publish Reddit Case Study",
            difficulty = QuestDifficulty.MEDIUM,
            isCounter = false,
            targetValue = 1,
            associatedStat = StatType.INT,
            recurrence = QuestRecurrence.ONE_TIME
        )
        advanceUntilIdle()

        val edited = fakeRepository.questsDirect().first { it.id == quest.id }
        assertEquals("Publish Reddit Case Study", edited.name)

        viewModel.toggleQuest(edited)
        advanceUntilIdle()
        val goldAfterFirstComplete = fakeRepository.getStatsDirect()!!.gold
        assertTrue(goldAfterFirstComplete > goldBefore)

        // Undo and re-complete same day -> must NOT double-award gold
        val completed = fakeRepository.questsDirect().first { it.id == quest.id }
        assertTrue(completed.isCompleted)
        viewModel.toggleQuest(completed)
        advanceUntilIdle()
        val reopened = fakeRepository.questsDirect().first { it.id == quest.id }
        assertFalse(reopened.isCompleted)

        viewModel.toggleQuest(reopened)
        advanceUntilIdle()
        assertEquals(goldAfterFirstComplete, fakeRepository.getStatsDirect()!!.gold)
    }
}

private class FakeSystemRepository : SystemRepository {
    private val _stats = MutableStateFlow<CharacterStatsEntity?>(null)
    private val _quests = MutableStateFlow<List<QuestEntity>>(emptyList())
    private val _rewards = MutableStateFlow<List<RewardEntity>>(emptyList())
    private val _profile = MutableStateFlow<HunterProfileEntity?>(null)
    private val _penaltyZone = MutableStateFlow<PenaltyZoneEntity?>(null)
    private val _biomarkers = MutableStateFlow<BiomarkerEntity?>(null)
    private val _history = MutableStateFlow<List<SystemHistoryEntity>>(emptyList())
    private val _ibadahMap = MutableStateFlow<Map<String, IbadahEntity>>(emptyMap())
    private val _dailyCoreMap = MutableStateFlow<Map<String, DailyCoreEntity>>(emptyMap())
    private val _managedApps = MutableStateFlow<List<ManagedAppEntity>>(emptyList())
    private val _activeAppSessions = MutableStateFlow<List<ActiveAppSessionEntity>>(emptyList())
    private val _osRuntimeState = MutableStateFlow<OsRuntimeStateEntity?>(null)
    private val _sleepMap = MutableStateFlow<Map<String, SleepSessionEntity>>(emptyMap())
    private val _adaptiveCoach = MutableStateFlow<AdaptiveCoachEntity?>(null)
    private val _projects = MutableStateFlow<List<ProjectEntity>>(emptyList())
    private val _milestones = MutableStateFlow<List<ProjectMilestoneEntity>>(emptyList())
    private var nextQuestId = 1
    private var nextRewardId = 1
    private var nextHistoryId = 1
    private var nextProjectId = 1
    private var nextMilestoneId = 1

    override val characterStats: Flow<CharacterStatsEntity?> = _stats
    override val quests: Flow<List<QuestEntity>> = _quests
    override val rewards: Flow<List<RewardEntity>> = _rewards
    override val profile: Flow<HunterProfileEntity?> = _profile
    override val penaltyZone: Flow<PenaltyZoneEntity?> = _penaltyZone
    override val biomarkers: Flow<BiomarkerEntity?> = _biomarkers
    override val historyLog: Flow<List<SystemHistoryEntity>> = _history
    override val managedApps: Flow<List<ManagedAppEntity>> = _managedApps
    override val activeAppSessions: Flow<List<ActiveAppSessionEntity>> = _activeAppSessions
    override val osRuntimeState: Flow<OsRuntimeStateEntity?> = _osRuntimeState
    override val recentSleepSessions: Flow<List<SleepSessionEntity>> =
        _sleepMap.map { it.values.sortedByDescending { s -> s.date } }
    override val adaptiveCoach: Flow<AdaptiveCoachEntity?> = _adaptiveCoach
    override val projects: Flow<List<ProjectEntity>> = _projects
    override val projectMilestones: Flow<List<ProjectMilestoneEntity>> = _milestones

    fun ibadahCount(): Int = _ibadahMap.value.size
    fun dailyCoreCount(): Int = _dailyCoreMap.value.size
    fun questsDirect(): List<QuestEntity> = _quests.value

    override suspend fun getStatsDirect(): CharacterStatsEntity? = _stats.value
    override suspend fun updateStats(stats: CharacterStatsEntity) {
        _stats.value = stats
    }

    override suspend fun insertQuest(quest: QuestEntity) {
        val withId = if (quest.id == 0) quest.copy(id = nextQuestId++) else quest
        _quests.value = _quests.value + withId
    }

    override suspend fun updateQuest(quest: QuestEntity) {
        _quests.value = _quests.value.map { if (it.id == quest.id) quest else it }
    }

    override suspend fun deleteQuest(quest: QuestEntity) {
        _quests.value = _quests.value.filterNot { it.id == quest.id }
    }

    override suspend fun resetAllDailyQuests() {
        _quests.value = _quests.value.map { it.copy(currentValue = 0, isCompleted = false) }
    }

    override suspend fun getAllRewardsDirect(): List<RewardEntity> = _rewards.value

    override suspend fun insertReward(reward: RewardEntity) {
        val withId = if (reward.id == 0) reward.copy(id = nextRewardId++) else reward
        _rewards.value = _rewards.value + withId
    }

    override suspend fun updateReward(reward: RewardEntity) {
        _rewards.value = _rewards.value.map { if (it.id == reward.id) reward else it }
    }

    override suspend fun deleteReward(reward: RewardEntity) {
        _rewards.value = _rewards.value.filterNot { it.id == reward.id }
    }

    override fun getIbadahForDateFlow(date: String): Flow<IbadahEntity?> =
        _ibadahMap.map { it[date] }

    override suspend fun getIbadahForDate(date: String): IbadahEntity? = _ibadahMap.value[date]

    override suspend fun getUnevaluatedPastIbadah(todayDate: String): List<IbadahEntity> =
        _ibadahMap.value.values.filter { it.date < todayDate && !it.evaluated }.sortedBy { it.date }

    override suspend fun updateIbadah(ibadah: IbadahEntity) {
        _ibadahMap.value = _ibadahMap.value + (ibadah.date to ibadah)
    }

    override suspend fun getProfileDirect(): HunterProfileEntity? = _profile.value

    override suspend fun updateProfile(profile: HunterProfileEntity) {
        _profile.value = profile
    }

    override fun getDailyCoreFlow(date: String): Flow<DailyCoreEntity?> =
        _dailyCoreMap.map { it[date] }

    override suspend fun getDailyCoreDirect(date: String): DailyCoreEntity? = _dailyCoreMap.value[date]

    override suspend fun getUnevaluatedPastDailyCore(todayDate: String): List<DailyCoreEntity> =
        _dailyCoreMap.value.values.filter { it.date < todayDate && !it.evaluated }.sortedBy { it.date }

    override suspend fun getMostRecentPastDailyCore(todayDate: String): DailyCoreEntity? =
        _dailyCoreMap.value.values.filter { it.date < todayDate }.maxByOrNull { it.date }

    override suspend fun updateDailyCore(record: DailyCoreEntity) {
        _dailyCoreMap.value = _dailyCoreMap.value + (record.date to record)
    }

    override suspend fun getPenaltyZoneDirect(): PenaltyZoneEntity? = _penaltyZone.value

    override suspend fun updatePenaltyZone(penaltyZone: PenaltyZoneEntity) {
        _penaltyZone.value = penaltyZone
    }

    override suspend fun getBiomarkerDirect(): BiomarkerEntity? = _biomarkers.value

    override suspend fun updateBiomarkers(biomarkers: BiomarkerEntity) {
        _biomarkers.value = biomarkers
    }

    override suspend fun insertHistoryEvent(event: SystemHistoryEntity) {
        val withId = if (event.id == 0) event.copy(id = nextHistoryId++) else event
        _history.value = listOf(withId) + _history.value
    }

    override suspend fun getAllManagedAppsDirect(): List<ManagedAppEntity> = _managedApps.value

    override suspend fun upsertManagedApps(apps: List<ManagedAppEntity>) {
        val byPkg = _managedApps.value.associateBy { it.packageName }.toMutableMap()
        apps.forEach { byPkg[it.packageName] = it }
        _managedApps.value = byPkg.values.sortedBy { it.appName.lowercase() }
    }

    override suspend fun upsertManagedApp(app: ManagedAppEntity) {
        upsertManagedApps(listOf(app))
    }

    override suspend fun getLiveAppSessionsDirect(nowMs: Long): List<ActiveAppSessionEntity> =
        _activeAppSessions.value.filter { it.expiresAtMs > nowMs }

    override suspend fun insertAppSession(session: ActiveAppSessionEntity) {
        _activeAppSessions.value = _activeAppSessions.value.filterNot { it.id == session.id } + session
    }

    override suspend fun deleteAppSession(id: String) {
        _activeAppSessions.value = _activeAppSessions.value.filterNot { it.id == id }
    }

    override suspend fun purgeExpiredAppSessions(nowMs: Long) {
        _activeAppSessions.value = _activeAppSessions.value.filter { it.expiresAtMs > nowMs }
    }

    override fun getSleepForDateFlow(date: String): Flow<SleepSessionEntity?> =
        _sleepMap.map { it[date] }

    override suspend fun getSleepForDateDirect(date: String): SleepSessionEntity? = _sleepMap.value[date]

    override suspend fun upsertSleepSession(session: SleepSessionEntity) {
        _sleepMap.value = _sleepMap.value + (session.date to session)
    }

    override suspend fun getOsRuntimeStateDirect(): OsRuntimeStateEntity? = _osRuntimeState.value

    override suspend fun upsertOsRuntimeState(state: OsRuntimeStateEntity) {
        _osRuntimeState.value = state
    }

    override suspend fun getAdaptiveCoachDirect(): AdaptiveCoachEntity? = _adaptiveCoach.value

    override suspend fun upsertAdaptiveCoach(state: AdaptiveCoachEntity) {
        _adaptiveCoach.value = state
    }

    override suspend fun getAllProjectsDirect(): List<ProjectEntity> = _projects.value

    override suspend fun insertProject(project: ProjectEntity): Long {
        val withId = if (project.id == 0) project.copy(id = nextProjectId++) else project
        _projects.value = listOf(withId) + _projects.value.filterNot { it.id == withId.id }
        return withId.id.toLong()
    }

    override suspend fun updateProject(project: ProjectEntity) {
        _projects.value = _projects.value.map { if (it.id == project.id) project else it }
    }

    override suspend fun deleteProject(project: ProjectEntity) {
        _projects.value = _projects.value.filterNot { it.id == project.id }
    }

    override suspend fun getMilestonesForProjectDirect(projectId: Int): List<ProjectMilestoneEntity> =
        _milestones.value.filter { it.projectId == projectId }.sortedWith(compareBy({ it.sortOrder }, { it.id }))

    override suspend fun insertMilestone(milestone: ProjectMilestoneEntity): Long {
        val withId = if (milestone.id == 0) milestone.copy(id = nextMilestoneId++) else milestone
        _milestones.value = _milestones.value.filterNot { it.id == withId.id } + withId
        return withId.id.toLong()
    }

    override suspend fun updateMilestone(milestone: ProjectMilestoneEntity) {
        _milestones.value = _milestones.value.map { if (it.id == milestone.id) milestone else it }
    }

    override suspend fun deleteMilestone(milestone: ProjectMilestoneEntity) {
        _milestones.value = _milestones.value.filterNot { it.id == milestone.id }
    }

    override suspend fun deleteMilestonesForProject(projectId: Int) {
        _milestones.value = _milestones.value.filterNot { it.projectId == projectId }
    }
}
