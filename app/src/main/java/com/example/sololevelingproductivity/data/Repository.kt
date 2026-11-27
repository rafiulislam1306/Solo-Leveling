package com.example.sololevelingproductivity.data

import kotlinx.coroutines.flow.Flow

interface SystemRepository {
    val characterStats: Flow<CharacterStatsEntity?>
    val quests: Flow<List<QuestEntity>>
    val rewards: Flow<List<RewardEntity>>
    val profile: Flow<HunterProfileEntity?>
    val penaltyZone: Flow<PenaltyZoneEntity?>
    val biomarkers: Flow<BiomarkerEntity?>
    val historyLog: Flow<List<SystemHistoryEntity>>

    suspend fun getStatsDirect(): CharacterStatsEntity?
    suspend fun updateStats(stats: CharacterStatsEntity)

    suspend fun insertQuest(quest: QuestEntity)
    suspend fun updateQuest(quest: QuestEntity)
    suspend fun deleteQuest(quest: QuestEntity)
    suspend fun resetAllDailyQuests()

    suspend fun getAllRewardsDirect(): List<RewardEntity>
    suspend fun insertReward(reward: RewardEntity)
    suspend fun updateReward(reward: RewardEntity)
    suspend fun deleteReward(reward: RewardEntity)

    fun getIbadahForDateFlow(date: String): Flow<IbadahEntity?>
    suspend fun getIbadahForDate(date: String): IbadahEntity?
    suspend fun getUnevaluatedPastIbadah(todayDate: String): List<IbadahEntity>
    suspend fun updateIbadah(ibadah: IbadahEntity)

    suspend fun getProfileDirect(): HunterProfileEntity?
    suspend fun updateProfile(profile: HunterProfileEntity)

    fun getDailyCoreFlow(date: String): Flow<DailyCoreEntity?>
    suspend fun getDailyCoreDirect(date: String): DailyCoreEntity?
    suspend fun getUnevaluatedPastDailyCore(todayDate: String): List<DailyCoreEntity>
    suspend fun getMostRecentPastDailyCore(todayDate: String): DailyCoreEntity?
    suspend fun updateDailyCore(record: DailyCoreEntity)

    suspend fun getPenaltyZoneDirect(): PenaltyZoneEntity?
    suspend fun updatePenaltyZone(penaltyZone: PenaltyZoneEntity)

    suspend fun getBiomarkerDirect(): BiomarkerEntity?
    suspend fun updateBiomarkers(biomarkers: BiomarkerEntity)

    suspend fun insertHistoryEvent(event: SystemHistoryEntity)
}

class RoomSystemRepository(private val db: AppDatabase) : SystemRepository {
    override val characterStats: Flow<CharacterStatsEntity?> = db.characterStatsDao().getStatsFlow()
    override val quests: Flow<List<QuestEntity>> = db.questDao().getAllQuests()
    override val rewards: Flow<List<RewardEntity>> = db.rewardDao().getAllRewards()
    override val profile: Flow<HunterProfileEntity?> = db.hunterProfileDao().getProfileFlow()
    override val penaltyZone: Flow<PenaltyZoneEntity?> = db.penaltyZoneDao().getPenaltyZoneFlow()
    override val biomarkers: Flow<BiomarkerEntity?> = db.biomarkerDao().getBiomarkerFlow()
    override val historyLog: Flow<List<SystemHistoryEntity>> = db.systemHistoryDao().getHistoryFlow()

    override suspend fun getStatsDirect(): CharacterStatsEntity? = db.characterStatsDao().getStatsDirect()

    override suspend fun updateStats(stats: CharacterStatsEntity) {
        db.characterStatsDao().insertOrUpdate(stats)
    }

    override suspend fun insertQuest(quest: QuestEntity) {
        db.questDao().insertQuest(quest)
    }

    override suspend fun updateQuest(quest: QuestEntity) {
        db.questDao().updateQuest(quest)
    }

    override suspend fun deleteQuest(quest: QuestEntity) {
        db.questDao().deleteQuest(quest)
    }

    override suspend fun resetAllDailyQuests() {
        db.questDao().resetAllDailyQuests()
    }

    override suspend fun getAllRewardsDirect(): List<RewardEntity> = db.rewardDao().getAllRewardsDirect()

    override suspend fun insertReward(reward: RewardEntity) {
        db.rewardDao().insertReward(reward)
    }

    override suspend fun updateReward(reward: RewardEntity) {
        db.rewardDao().updateReward(reward)
    }

    override suspend fun deleteReward(reward: RewardEntity) {
        db.rewardDao().deleteReward(reward)
    }

    override fun getIbadahForDateFlow(date: String): Flow<IbadahEntity?> {
        return db.ibadahDao().getIbadahForDateFlow(date)
    }

    override suspend fun getIbadahForDate(date: String): IbadahEntity? {
        return db.ibadahDao().getIbadahForDate(date)
    }

    override suspend fun getUnevaluatedPastIbadah(todayDate: String): List<IbadahEntity> {
        return db.ibadahDao().getUnevaluatedPastIbadah(todayDate)
    }

    override suspend fun updateIbadah(ibadah: IbadahEntity) {
        db.ibadahDao().insertOrUpdate(ibadah)
    }

    override suspend fun getProfileDirect(): HunterProfileEntity? = db.hunterProfileDao().getProfileDirect()

    override suspend fun updateProfile(profile: HunterProfileEntity) {
        db.hunterProfileDao().insertOrUpdate(profile)
    }

    override fun getDailyCoreFlow(date: String): Flow<DailyCoreEntity?> {
        return db.dailyCoreDao().getDailyCoreFlow(date)
    }

    override suspend fun getDailyCoreDirect(date: String): DailyCoreEntity? {
        return db.dailyCoreDao().getDailyCoreDirect(date)
    }

    override suspend fun getUnevaluatedPastDailyCore(todayDate: String): List<DailyCoreEntity> {
        return db.dailyCoreDao().getUnevaluatedPastDailyCore(todayDate)
    }

    override suspend fun getMostRecentPastDailyCore(todayDate: String): DailyCoreEntity? {
        return db.dailyCoreDao().getMostRecentPastDailyCore(todayDate)
    }

    override suspend fun updateDailyCore(record: DailyCoreEntity) {
        db.dailyCoreDao().insertOrUpdate(record)
    }

    override suspend fun getPenaltyZoneDirect(): PenaltyZoneEntity? = db.penaltyZoneDao().getPenaltyZoneDirect()

    override suspend fun updatePenaltyZone(penaltyZone: PenaltyZoneEntity) {
        db.penaltyZoneDao().insertOrUpdate(penaltyZone)
    }

    override suspend fun getBiomarkerDirect(): BiomarkerEntity? = db.biomarkerDao().getBiomarkerDirect()

    override suspend fun updateBiomarkers(biomarkers: BiomarkerEntity) {
        db.biomarkerDao().insertOrUpdate(biomarkers)
    }

    override suspend fun insertHistoryEvent(event: SystemHistoryEntity) {
        db.systemHistoryDao().insertEvent(event)
    }
}
