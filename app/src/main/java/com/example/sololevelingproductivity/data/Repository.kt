package com.example.sololevelingproductivity.data

import com.example.sololevelingproductivity.config.SystemConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

interface SystemRepository {
    val characterStats: Flow<CharacterStatsEntity?>
    val quests: Flow<List<QuestEntity>>
    val rewards: Flow<List<RewardEntity>>

    suspend fun getStatsDirect(): CharacterStatsEntity?
    suspend fun updateStats(stats: CharacterStatsEntity)
    
    suspend fun insertQuest(quest: QuestEntity)
    suspend fun updateQuest(quest: QuestEntity)
    suspend fun deleteQuest(quest: QuestEntity)
    suspend fun resetAllDailyQuests()
    
    suspend fun insertReward(reward: RewardEntity)
    suspend fun updateReward(reward: RewardEntity)
    suspend fun deleteReward(reward: RewardEntity)
    
    fun getIbadahForDateFlow(date: String): Flow<IbadahEntity?>
    suspend fun getIbadahForDate(date: String): IbadahEntity?
    suspend fun updateIbadah(ibadah: IbadahEntity)
}

class RoomSystemRepository(private val db: AppDatabase) : SystemRepository {
    override val characterStats: Flow<CharacterStatsEntity?> = db.characterStatsDao().getStatsFlow()
    override val quests: Flow<List<QuestEntity>> = db.questDao().getAllQuests()
    override val rewards: Flow<List<RewardEntity>> = db.rewardDao().getAllRewards()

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

    override suspend fun updateIbadah(ibadah: IbadahEntity) {
        db.ibadahDao().insertOrUpdate(ibadah)
    }
}
