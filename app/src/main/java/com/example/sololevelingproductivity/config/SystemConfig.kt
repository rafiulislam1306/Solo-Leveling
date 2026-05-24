package com.example.sololevelingproductivity.config

enum class QuestDifficulty {
    EASY,
    MEDIUM,
    HARD
}

enum class StatType {
    STR, // Strength
    VIT, // Vitality
    AGI, // Agility
    INT, // Intelligence
    SEN  // Sense
}

data class RewardScheme(
    val xpReward: Int,
    val goldReward: Int,
    val statIncrease: Int
)

object SystemConfig {
    // Reward mappings by difficulty
    val DIFFICULTY_REWARDS = mapOf(
        QuestDifficulty.EASY to RewardScheme(xpReward = 10, goldReward = 10, statIncrease = 1),
        QuestDifficulty.MEDIUM to RewardScheme(xpReward = 30, goldReward = 25, statIncrease = 2),
        QuestDifficulty.HARD to RewardScheme(xpReward = 100, goldReward = 75, statIncrease = 4)
    )

    // Formula for XP required to reach the NEXT level
    fun getXpRequiredForLevel(level: Int): Int {
        return level * 100
    }

    // Get Hunter Rank based on Level
    fun getHunterRank(level: Int): String {
        return when {
            level < 10 -> "E-Rank"
            level < 20 -> "D-Rank"
            level < 30 -> "C-Rank"
            level < 40 -> "B-Rank"
            level < 50 -> "A-Rank"
            level < 80 -> "S-Rank"
            else -> "National Level Hunter"
        }
    }

    // Default starting configurations
    const val STARTING_LEVEL = 1
    const val STARTING_XP = 0
    const val STARTING_GOLD = 0
    const val STARTING_STAT_VAL = 10
    const val STARTING_TITLE = "The One Who Survived"
}
