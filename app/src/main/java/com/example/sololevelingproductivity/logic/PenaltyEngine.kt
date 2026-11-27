package com.example.sololevelingproductivity.logic

import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.IbadahEntity
import com.example.sololevelingproductivity.data.PenaltyZoneEntity
import kotlin.math.max

enum class SurvivalOption {
    SQUATS,
    MEDITATION
}

data class PenaltyActivationResult(
    val stats: CharacterStatsEntity,
    val penaltyZone: PenaltyZoneEntity,
    val historyMessage: String
)

data class SurvivalRedemptionResult(
    val stats: CharacterStatsEntity,
    val penaltyZone: PenaltyZoneEntity,
    val goldRestored: Int,
    val senRestored: Int,
    val historyMessage: String
)

data class VitShieldResult(
    val stats: CharacterStatsEntity,
    val penaltyZone: PenaltyZoneEntity,
    val goldRefunded: Int,
    val senRestored: Int,
    val remainingShields: Int,
    val historyMessage: String
)

data class IbadahEvaluationResult(
    val stats: CharacterStatsEntity,
    val ibadah: IbadahEntity,
    val missedCount: Int,
    val historyMessage: String
)

object PenaltyEngine {
    const val GOLD_DEDUCTION = 50
    const val SURVIVAL_GOLD_WIPE = 30
    const val SURVIVAL_SQUATS_TARGET = 100
    const val SURVIVAL_MEDITATION_SECONDS = 900
    const val SEN_DECAY_AMOUNT = 1
    const val EXTENDED_BOOT_HOURS = 3

    fun createDefaultPenaltyZone(): PenaltyZoneEntity {
        return PenaltyZoneEntity(
            id = 1,
            isActive = false,
            sourceDate = "",
            activeDate = "",
            failedCount = 0,
            goldPenaltyApplied = 0,
            decayedSen = 0,
            extendedLockoutLifted = true,
            survivalQuestCompleted = false,
            survivalSquatsDone = 0
        )
    }

    fun activatePenaltyZone(
        stats: CharacterStatsEntity,
        sourceDate: String,
        activeDate: String,
        failedCount: Int
    ): PenaltyActivationResult {
        val decayedSen = if (stats.sen > 1) SEN_DECAY_AMOUNT else 0
        val nextStats = stats.copy(
            gold = stats.gold - GOLD_DEDUCTION,
            sen = max(1, stats.sen - decayedSen)
        )
        val nextPenalty = PenaltyZoneEntity(
            id = 1,
            isActive = true,
            sourceDate = sourceDate,
            activeDate = activeDate,
            failedCount = failedCount,
            goldPenaltyApplied = GOLD_DEDUCTION,
            decayedSen = decayedSen,
            extendedLockoutLifted = false,
            survivalQuestCompleted = false,
            survivalSquatsDone = 0
        )
        val msg = "[SYSTEM ALERT: Failure to meet Layer 1 Survival Requirements ($failedCount missed on $sourceDate). Penalty Zone activated: -$GOLD_DEDUCTION G (Balance: ${nextStats.gold} G), -$decayedSen SEN, and 3h Extended Morning Boot.]"
        return PenaltyActivationResult(nextStats, nextPenalty, msg)
    }

    fun updateSurvivalSquats(
        penaltyZone: PenaltyZoneEntity,
        delta: Int,
        squatTarget: Int = SURVIVAL_SQUATS_TARGET
    ): PenaltyZoneEntity {
        if (!penaltyZone.isActive || penaltyZone.survivalQuestCompleted) return penaltyZone
        val safeTarget = max(50, squatTarget)
        val nextSquats = (penaltyZone.survivalSquatsDone + delta).coerceIn(0, safeTarget)
        return penaltyZone.copy(survivalSquatsDone = nextSquats)
    }

    fun completeSurvivalQuest(
        stats: CharacterStatsEntity,
        penaltyZone: PenaltyZoneEntity,
        option: SurvivalOption,
        squatTarget: Int = SURVIVAL_SQUATS_TARGET
    ): SurvivalRedemptionResult? {
        if (!penaltyZone.isActive || penaltyZone.survivalQuestCompleted) return null
        val safeTarget = max(50, squatTarget)
        val goldRestored = SURVIVAL_GOLD_WIPE
        val senRestored = penaltyZone.decayedSen

        val nextStats = stats.copy(
            gold = stats.gold + goldRestored,
            sen = stats.sen + senRestored
        )
        val nextPenalty = penaltyZone.copy(
            isActive = false,
            extendedLockoutLifted = true,
            survivalQuestCompleted = true,
            survivalSquatsDone = if (option == SurvivalOption.SQUATS) safeTarget else penaltyZone.survivalSquatsDone
        )
        val optionLabel = if (option == SurvivalOption.SQUATS) {
            "Option A ($safeTarget Bodyweight Squats)"
        } else {
            "Option B (15-Min Deep Breathing/Meditation)"
        }
        val msg = "[SURVIVAL QUEST CLEARED: $optionLabel completed. Wiped +$goldRestored G debt, restored +$senRestored SEN, and lifted 3h lockout.]"
        return SurvivalRedemptionResult(nextStats, nextPenalty, goldRestored, senRestored, msg)
    }

    fun deployVitStreakShield(
        stats: CharacterStatsEntity,
        penaltyZone: PenaltyZoneEntity,
        availableShields: Int
    ): VitShieldResult? {
        if (!penaltyZone.isActive || availableShields <= 0) return null
        val goldRefunded = penaltyZone.goldPenaltyApplied
        val senRestored = penaltyZone.decayedSen
        val remainingShields = max(0, availableShields - 1)

        val nextStats = stats.copy(
            gold = stats.gold + goldRefunded,
            sen = stats.sen + senRestored,
            vitShieldsUsed = stats.vitShieldsUsed + 1
        )
        val nextPenalty = penaltyZone.copy(
            isActive = false,
            extendedLockoutLifted = true,
            survivalQuestCompleted = true
        )
        val msg = "[VIT PERK: Streak Protection Shield deployed! Refunded +$goldRefunded G, restored +$senRestored SEN, and lifted Penalty Zone ($remainingShields shield(s) left).]"
        return VitShieldResult(nextStats, nextPenalty, goldRefunded, senRestored, remainingShields, msg)
    }

    fun evaluateIbadahRecord(
        stats: CharacterStatsEntity,
        ibadah: IbadahEntity
    ): IbadahEvaluationResult {
        if (ibadah.evaluated) {
            return IbadahEvaluationResult(stats, ibadah, 0, "")
        }
        val completed = listOf(
            ibadah.fajrCompleted,
            ibadah.dhuhrCompleted,
            ibadah.asrCompleted,
            ibadah.maghribCompleted,
            ibadah.ishaCompleted
        ).count { it }
        val missed = 5 - completed
        val nextIbadah = ibadah.copy(
            qadaRequired = missed,
            evaluated = true
        )
        val nextDebt = stats.ibadahDebt + missed
        val nextStats = stats.copy(
            ibadahDebt = nextDebt,
            isGoldFrozen = nextDebt > 0
        )
        val msg = if (missed > 0) {
            "[LAYER 0 IBADAH ALERT: $missed prayer(s) missed on ${ibadah.date}. Ibadah Debt is now $nextDebt. Gold Store frozen until Qada completed.]"
        } else {
            "[LAYER 0 IBADAH CLEARED: 5/5 prayers completed on ${ibadah.date}. Zero debt.]"
        }
        return IbadahEvaluationResult(nextStats, nextIbadah, missed, msg)
    }

    fun isPenaltyLockoutActive(penaltyZone: PenaltyZoneEntity, todayDateStr: String): Boolean {
        return penaltyZone.isActive &&
            !penaltyZone.extendedLockoutLifted &&
            penaltyZone.activeDate == todayDateStr
    }
}
