package com.example.sololevelingproductivity.ui.main

import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.QuestEntity
import com.example.sololevelingproductivity.data.RewardEntity
import com.example.sololevelingproductivity.data.SystemRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Test

class MainScreenViewModelTest {
    @Test
    fun uiState_initialization() = runTest {
        val fakeRepository = FakeSystemRepository()
        val viewModel = MainScreenViewModel(fakeRepository)
        // Verify initial state is set
        assertEquals(viewModel.uiState.value.activeTab, ActiveTab.STATUS)
    }
}

private class FakeSystemRepository : SystemRepository {
    private val _stats = MutableStateFlow<CharacterStatsEntity?>(null)
    private val _quests = MutableStateFlow<List<QuestEntity>>(emptyList())
    private val _rewards = MutableStateFlow<List<RewardEntity>>(emptyList())

    override val characterStats: Flow<CharacterStatsEntity?> = _stats
    override val quests: Flow<List<QuestEntity>> = _quests
    override val rewards: Flow<List<RewardEntity>> = _rewards

    override suspend fun getStatsDirect(): CharacterStatsEntity? = _stats.value
    override suspend fun updateStats(stats: CharacterStatsEntity) {
        _stats.value = stats
    }
    
    override suspend fun insertQuest(quest: QuestEntity) {}
    override suspend fun updateQuest(quest: QuestEntity) {}
    override suspend fun deleteQuest(quest: QuestEntity) {}
    override suspend fun resetAllDailyQuests() {}
    
    override suspend fun insertReward(reward: RewardEntity) {}
    override suspend fun updateReward(reward: RewardEntity) {}
    override suspend fun deleteReward(reward: RewardEntity) {}
}
