package com.example.sololevelingproductivity.logic

import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.DailyCoreEntity
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

data class CalisthenicsExercise(
    val name: String,
    val sets: Int,
    val targetPerSet: Int,
    val unit: String
)

data class CoreQuestRewardResult(
    val stats: CharacterStatsEntity,
    val xpGained: Int,
    val goldGained: Int,
    val statType: StatType,
    val statIncrease: Int,
    val leveledUp: Boolean,
    val oldLevel: Int
)

object DailyCoreEngine {
    const val SUNLIGHT_CLEAR_MINUTES = 10
    const val SUNLIGHT_CLOUDY_MINUTES = 20
    const val CAFFEINE_BUFFER_MINUTES = 90
    const val DEEP_RAID_MINUTES = 90
    const val DAILY_QUEST_GOLD = 10
    const val STEP_BASELINE = 5000
    const val STEP_CEILING = 8000
    const val STEP_INCREMENT = 500
    const val STEP_STREAK_TO_LEVEL_UP = 3
    const val SEDENTARY_BREAK_STEPS = 300

    const val DEEP_RAID_XP = 40
    const val DEEP_RAID_STAT = 2

    fun getSunlightTargetMinutes(skyCondition: String): Int {
        return if (skyCondition.equals("CLOUDY", ignoreCase = true)) {
            SUNLIGHT_CLOUDY_MINUTES
        } else {
            SUNLIGHT_CLEAR_MINUTES
        }
    }

    fun getCalisthenicsPlan(dayType: String, strStat: Int): List<CalisthenicsExercise> {
        val bonus = max(0, strStat - SystemConfig.STARTING_STAT_VAL)
        return if (dayType.equals("B", ignoreCase = true)) {
            listOf(
                CalisthenicsExercise("Plank Hold", 3, 45 + bonus, "sec"),
                CalisthenicsExercise("Cat-Cow Stretch", 3, 10 + bonus, "reps"),
                CalisthenicsExercise("Bird-Dogs", 3, 10 + bonus, "reps")
            )
        } else {
            listOf(
                CalisthenicsExercise("Air Squats", 3, 15 + bonus, "reps"),
                CalisthenicsExercise("Pushups", 3, 10 + bonus, "reps"),
                CalisthenicsExercise("Glute Bridges", 3, 15 + bonus, "reps")
            )
        }
    }

    fun calculateDeepRaidFocusGold(focusedMinutes: Int, intMultiplier: Double = 1.0): Int {
        val baseGold = max(0, focusedMinutes) / 5
        val safeMult = if (intMultiplier >= 1.0) intMultiplier else 1.0
        return (baseGold * safeMult).roundToInt()
    }

    fun countCompletedCoreQuests(record: DailyCoreEntity): Int {
        var count = 0
        if (record.c1Completed) count++
        if (record.c2Completed) count++
        if (record.c3Completed) count++
        if (record.p1Completed) count++
        if (record.p2Completed) count++
        if (record.f1Completed) count++
        if (record.f2Completed) count++
        if (record.r1Completed) count++
        if (record.r2Completed) count++
        if (record.r3Completed) count++
        return count
    }

    fun advanceStepProgression(
        currentTarget: Int,
        consecutiveCompletions: Int,
        completedToday: Boolean
    ): Pair<Int, Int> {
        if (!completedToday) {
            return Pair(currentTarget.coerceIn(STEP_BASELINE, STEP_CEILING), 0)
        }
        val nextStreak = consecutiveCompletions + 1
        return if (nextStreak >= STEP_STREAK_TO_LEVEL_UP && currentTarget < STEP_CEILING) {
            Pair(min(STEP_CEILING, currentTarget + STEP_INCREMENT), 0)
        } else {
            Pair(currentTarget.coerceIn(STEP_BASELINE, STEP_CEILING), nextStreak)
        }
    }

    fun awardCustomRewards(
        currentStats: CharacterStatsEntity,
        xpReward: Int,
        goldReward: Int,
        statType: StatType,
        statIncrease: Int
    ): CoreQuestRewardResult {
        var newXp = currentStats.xp + xpReward
        var newLevel = currentStats.level
        var leveledUp = false

        var xpNeeded = SystemConfig.getXpRequiredForLevel(newLevel)
        while (newXp >= xpNeeded) {
            newXp -= xpNeeded
            newLevel++
            leveledUp = true
            xpNeeded = SystemConfig.getXpRequiredForLevel(newLevel)
        }

        val overallBonus = if (leveledUp) (newLevel - currentStats.level) else 0

        val updated = currentStats.copy(
            level = newLevel,
            xp = newXp,
            gold = currentStats.gold + goldReward,
            str = currentStats.str + (if (statType == StatType.STR) statIncrease else 0) + overallBonus,
            vit = currentStats.vit + (if (statType == StatType.VIT) statIncrease else 0) + overallBonus,
            agi = currentStats.agi + (if (statType == StatType.AGI) statIncrease else 0) + overallBonus,
            intel = currentStats.intel + (if (statType == StatType.INT) statIncrease else 0) + overallBonus,
            sen = currentStats.sen + (if (statType == StatType.SEN) statIncrease else 0) + overallBonus
        )

        return CoreQuestRewardResult(
            stats = updated,
            xpGained = xpReward,
            goldGained = goldReward,
            statType = statType,
            statIncrease = statIncrease,
            leveledUp = leveledUp,
            oldLevel = currentStats.level
        )
    }

    fun createDefaultDailyCore(date: String, dayType: String = "A", targetSteps: Int = STEP_BASELINE): DailyCoreEntity {
        return DailyCoreEntity(
            date = date,
            c1SkyCondition = "CLEAR",
            c1MinutesLogged = 0,
            c1Completed = false,
            c2WaterLoggedMl = 0,
            c2SaltLogged = false,
            c2Completed = false,
            c3EarlyCaffeineLogged = false,
            c3Completed = false,
            p1DayType = dayType,
            p1Set1Done = false,
            p1Set2Done = false,
            p1Set3Done = false,
            p1Completed = false,
            p2TargetSteps = targetSteps.coerceIn(STEP_BASELINE, STEP_CEILING),
            p2StepsLogged = 0,
            p2SedentaryBreaks = 0,
            p2Completed = false,
            f1FocusedMinutes = 0,
            f1GoldMinted = 0,
            f1Completed = false,
            f2Completed = false,
            r1WarmFilterOn = false,
            r1Completed = false,
            r2BrainDumpNote = "",
            r2Completed = false,
            r3GrayscaleActive = false,
            r3PcShutdownVerified = false,
            r3Completed = false,
            freeDistractionMinutesUsed = 0,
            evaluated = false
        )
    }
}
