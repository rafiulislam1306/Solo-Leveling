package com.example.sololevelingproductivity.ui.main

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.QuestEntity
import com.example.sololevelingproductivity.data.RewardEntity
import com.example.sololevelingproductivity.data.SystemRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.Calendar

sealed interface SystemNotification {
    data class LevelUp(val oldLevel: Int, val newLevel: Int, val rank: String) : SystemNotification
    data class QuestCompleted(val questName: String, val xp: Int, val gold: Int, val statType: StatType, val statIncrease: Int) : SystemNotification
    data class RewardPurchased(val rewardName: String, val cost: Int) : SystemNotification
}

enum class ActiveTab {
    STATUS,
    QUESTS,
    SHOP
}

data class MainUiState(
    val stats: CharacterStatsEntity? = null,
    val quests: List<QuestEntity> = emptyList(),
    val rewards: List<RewardEntity> = emptyList(),
    val activeTab: ActiveTab = ActiveTab.STATUS,
    val notification: SystemNotification? = null,
    val isLoading: Boolean = true
)

class MainScreenViewModel(private val repository: SystemRepository) : ViewModel() {

    private val _activeTab = MutableStateFlow(ActiveTab.STATUS)
    private val _notification = MutableStateFlow<SystemNotification?>(null)
    private val _isLoading = MutableStateFlow(true)

    val uiState: StateFlow<MainUiState> = combine(
        repository.characterStats,
        repository.quests,
        repository.rewards,
        _activeTab,
        _notification,
        _isLoading
    ) { stats, quests, rewards, activeTab, notification, isLoading ->
        // Handle initialization of character stats if they don't exist yet
        if (stats == null && !isLoading) {
            initializeDefaultStats()
        }
        MainUiState(
            stats = stats,
            quests = quests,
            rewards = rewards,
            activeTab = activeTab,
            notification = notification,
            isLoading = stats == null || isLoading
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = MainUiState()
    )

    init {
        viewModelScope.launch {
            // Check and initialize default stats if needed
            val current = repository.characterStats.first()
            if (current == null) {
                initializeDefaultStats()
            } else {
                checkDailyReset(current)
            }
            _isLoading.value = false
        }
    }

    private suspend fun initializeDefaultStats() {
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
    }

    private suspend fun checkDailyReset(stats: CharacterStatsEntity) {
        val now = System.currentTimeMillis()
        val today = Calendar.getInstance().apply { timeInMillis = now }
        val questsList = repository.quests.first()
        
        // Find if any quest was completed on a previous day
        val needsReset = questsList.any { quest ->
            if (quest.lastCompletedTimestamp > 0) {
                val completedDay = Calendar.getInstance().apply { timeInMillis = quest.lastCompletedTimestamp }
                today.get(Calendar.DAY_OF_YEAR) != completedDay.get(Calendar.DAY_OF_YEAR) ||
                        today.get(Calendar.YEAR) != completedDay.get(Calendar.YEAR)
            } else {
                false
            }
        }

        if (needsReset) {
            repository.resetAllDailyQuests()
        }
    }

    fun selectTab(tab: ActiveTab) {
        _activeTab.value = tab
    }

    fun dismissNotification() {
        _notification.value = null
    }

    // Quest Actions
    fun addQuest(name: String, difficulty: QuestDifficulty, isCounter: Boolean, targetValue: Int, associatedStat: StatType) {
        viewModelScope.launch {
            repository.insertQuest(
                QuestEntity(
                    name = name,
                    difficulty = difficulty,
                    isCounter = isCounter,
                    targetValue = if (isCounter) targetValue else 1,
                    currentValue = 0,
                    associatedStat = associatedStat,
                    isCompleted = false,
                    lastCompletedTimestamp = 0L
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
        if (quest.isCompleted) return
        viewModelScope.launch {
            val updated = quest.copy(
                currentValue = quest.targetValue,
                isCompleted = true,
                lastCompletedTimestamp = System.currentTimeMillis()
            )
            repository.updateQuest(updated)
            awardRewards(quest.difficulty, quest.associatedStat, quest.name)
        }
    }

    fun incrementQuest(quest: QuestEntity, delta: Int) {
        if (quest.isCompleted) return
        viewModelScope.launch {
            val newValue = (quest.currentValue + delta).coerceIn(0, quest.targetValue)
            val isNowCompleted = newValue >= quest.targetValue
            val updated = quest.copy(
                currentValue = newValue,
                isCompleted = isNowCompleted,
                lastCompletedTimestamp = if (isNowCompleted) System.currentTimeMillis() else quest.lastCompletedTimestamp
            )
            repository.updateQuest(updated)
            if (isNowCompleted) {
                awardRewards(quest.difficulty, quest.associatedStat, quest.name)
            }
        }
    }

    private suspend fun awardRewards(difficulty: QuestDifficulty, stat: StatType, questName: String) {
        val currentStats = repository.getStatsDirect() ?: return
        val scheme = SystemConfig.DIFFICULTY_REWARDS[difficulty] ?: return

        var newXp = currentStats.xp + scheme.xpReward
        var newLevel = currentStats.level
        var leveledUp = false

        // Check level ups
        var xpNeeded = SystemConfig.getXpRequiredForLevel(newLevel)
        while (newXp >= xpNeeded) {
            newXp -= xpNeeded
            newLevel++
            leveledUp = true
            xpNeeded = SystemConfig.getXpRequiredForLevel(newLevel)
        }

        // Stat updates (Associated stat + Level-up overall status bonus of +1 to all stats)
        val overallBonus = if (leveledUp) (newLevel - currentStats.level) else 0
        
        val newStr = currentStats.str + (if (stat == StatType.STR) scheme.statIncrease else 0) + overallBonus
        val newVit = currentStats.vit + (if (stat == StatType.VIT) scheme.statIncrease else 0) + overallBonus
        val newAgi = currentStats.agi + (if (stat == StatType.AGI) scheme.statIncrease else 0) + overallBonus
        val newIntel = currentStats.intel + (if (stat == StatType.INT) scheme.statIncrease else 0) + overallBonus
        val newSen = currentStats.sen + (if (stat == StatType.SEN) scheme.statIncrease else 0) + overallBonus

        val updatedStats = currentStats.copy(
            level = newLevel,
            xp = newXp,
            gold = currentStats.gold + scheme.goldReward,
            str = newStr,
            vit = newVit,
            agi = newAgi,
            intel = newIntel,
            sen = newSen
        )

        repository.updateStats(updatedStats)

        // Queue notifications
        if (leveledUp) {
            _notification.value = SystemNotification.LevelUp(
                oldLevel = currentStats.level,
                newLevel = newLevel,
                rank = SystemConfig.getHunterRank(newLevel)
            )
        } else {
            _notification.value = SystemNotification.QuestCompleted(
                questName = questName,
                xp = scheme.xpReward,
                gold = scheme.goldReward,
                statType = stat,
                statIncrease = scheme.statIncrease
            )
        }
    }

    // Shop Actions
    fun addReward(name: String, goldCost: Int) {
        viewModelScope.launch {
            repository.insertReward(
                RewardEntity(
                    name = name,
                    goldCost = goldCost,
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

    fun purchaseReward(reward: RewardEntity) {
        viewModelScope.launch {
            val stats = repository.getStatsDirect() ?: return@launch
            if (stats.gold >= reward.goldCost) {
                // Deduct Gold
                val updatedStats = stats.copy(gold = stats.gold - reward.goldCost)
                repository.updateStats(updatedStats)

                // Update Reward count
                val updatedReward = reward.copy(purchaseCount = reward.purchaseCount + 1)
                repository.updateReward(updatedReward)

                // Notification
                _notification.value = SystemNotification.RewardPurchased(
                    rewardName = reward.name,
                    cost = reward.goldCost
                )
            }
        }
    }
}
