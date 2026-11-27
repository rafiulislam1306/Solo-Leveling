package com.example.sololevelingproductivity.logic

import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.BiomarkerEntity
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.RewardEntity
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

data class StorePresetDefinition(
    val presetCode: String,
    val name: String,
    val goldCost: Int
)

data class ComputedRankAssessment(
    val physicalRank: String,
    val cognitiveRank: String,
    val overallBiomarkerRank: String,
    val rhrRank: String?,
    val vo2Rank: String?,
    val plankRank: String?
)

data class ActiveStatPerks(
    val survivalSquatTarget: Int,
    val survivalSquatReduction: Int,
    val vitMaxShields: Int,
    val vitAvailableShields: Int,
    val vitDetoxSpeedBonusPercent: Int,
    val agiPaceBonusPercent: Int,
    val intFocusMultiplier: Double,
    val senGoldTaxDiscountPercent: Int,
    val senFreeDistractionMinutesPerDay: Int
)

object RankAndPerksEngine {
    val BLUEPRINT_STORE_PRESETS = listOf(
        StorePresetDefinition("E2-Gaming", "[E2-Gaming] 1 Hour of Video Games", 50),
        StorePresetDefinition("E2-Streaming", "[E2-Streaming] 1 Hour of Netflix / YouTube", 30),
        StorePresetDefinition("E2-CheatMeal", "[E2-CheatMeal] Cheat Meal / Junk Food", 150),
        StorePresetDefinition("E2-Social", "[E2-Social] 30 Min Social Media Scrolling", 40)
    )

    private val RANK_ORDER = listOf("E-Rank", "D-Rank", "C-Rank", "B-Rank", "A-Rank", "S-Rank")

    fun createDefaultBiomarkers(): BiomarkerEntity {
        return BiomarkerEntity(
            id = 1,
            restingHeartRateBpm = null,
            vo2Max = null,
            maxPlankSeconds = null,
            bestFocusMinutes = 0,
            lastUpdatedDate = null
        )
    }

    fun createDefaultBlueprintRewards(): List<RewardEntity> {
        return BLUEPRINT_STORE_PRESETS.map { preset ->
            RewardEntity(
                name = preset.name,
                goldCost = preset.goldCost,
                purchaseCount = 0,
                presetCode = preset.presetCode
            )
        }
    }

    fun getMissingBlueprintPresets(existingRewards: List<RewardEntity>): List<RewardEntity> {
        val existingCodes = existingRewards.mapNotNull { it.presetCode }.toSet()
        return BLUEPRINT_STORE_PRESETS
            .filter { it.presetCode !in existingCodes }
            .map { preset ->
                RewardEntity(
                    name = preset.name,
                    goldCost = preset.goldCost,
                    purchaseCount = 0,
                    presetCode = preset.presetCode
                )
            }
    }

    fun scoreRhrRank(rhrBpm: Int): String = when {
        rhrBpm < 50 -> "S-Rank"
        rhrBpm <= 57 -> "A-Rank"
        rhrBpm <= 64 -> "B-Rank"
        rhrBpm <= 70 -> "C-Rank"
        rhrBpm <= 75 -> "D-Rank"
        else -> "E-Rank"
    }

    fun scoreVo2Rank(vo2Max: Int): String = when {
        vo2Max > 55 -> "S-Rank"
        vo2Max >= 50 -> "A-Rank"
        vo2Max >= 46 -> "B-Rank"
        vo2Max >= 40 -> "C-Rank"
        vo2Max >= 35 -> "D-Rank"
        else -> "E-Rank"
    }

    fun scorePlankRank(plankSeconds: Int): String = when {
        plankSeconds >= 300 -> "S-Rank"
        plankSeconds >= 240 -> "A-Rank"
        plankSeconds >= 180 -> "B-Rank"
        plankSeconds >= 150 -> "C-Rank"
        plankSeconds >= 60 -> "D-Rank"
        else -> "E-Rank"
    }

    fun scoreCognitiveRank(bestFocusMinutes: Int): String = when {
        bestFocusMinutes >= 90 -> "S-Rank"
        bestFocusMinutes >= 75 -> "A-Rank"
        bestFocusMinutes >= 60 -> "B-Rank"
        bestFocusMinutes >= 45 -> "C-Rank"
        bestFocusMinutes >= 20 -> "D-Rank"
        else -> "E-Rank"
    }

    private fun averageRanks(ranks: List<String>): String {
        if (ranks.isEmpty()) return "E-Rank"
        val sum = ranks.sumOf { max(0, RANK_ORDER.indexOf(it)) }
        val avgIdx = (sum.toDouble() / ranks.size.toDouble()).roundToInt()
            .coerceIn(0, RANK_ORDER.lastIndex)
        return RANK_ORDER[avgIdx]
    }

    fun evaluateBiomarkerRanks(biomarkers: BiomarkerEntity): ComputedRankAssessment {
        val rhrRank = biomarkers.restingHeartRateBpm?.takeIf { it > 0 }?.let { scoreRhrRank(it) }
        val vo2Rank = biomarkers.vo2Max?.takeIf { it > 0 }?.let { scoreVo2Rank(it) }
        val plankRank = biomarkers.maxPlankSeconds?.takeIf { it > 0 }?.let { scorePlankRank(it) }

        val physicalMetrics = listOfNotNull(rhrRank, vo2Rank, plankRank)
        val physicalRank = averageRanks(physicalMetrics)
        val cognitiveRank = scoreCognitiveRank(biomarkers.bestFocusMinutes)
        val overallRank = if (physicalMetrics.isNotEmpty()) {
            averageRanks(listOf(physicalRank, cognitiveRank))
        } else {
            cognitiveRank
        }

        return ComputedRankAssessment(
            physicalRank = physicalRank,
            cognitiveRank = cognitiveRank,
            overallBiomarkerRank = overallRank,
            rhrRank = rhrRank,
            vo2Rank = vo2Rank,
            plankRank = plankRank
        )
    }

    fun computeActiveStatPerks(stats: CharacterStatsEntity): ActiveStatPerks {
        val base = SystemConfig.STARTING_STAT_VAL
        val strBonus = max(0, stats.str - base)
        val vitBonus = max(0, stats.vit - base)
        val agiBonus = max(0, stats.agi - base)
        val intBonus = max(0, stats.intel - base)
        val senBonus = max(0, stats.sen - base)

        val survivalSquatReduction = min(50, strBonus * 2)
        val survivalSquatTarget = max(50, PenaltyEngine.SURVIVAL_SQUATS_TARGET - survivalSquatReduction)

        val vitMaxShields = min(3, vitBonus / 5)
        val vitAvailableShields = max(0, vitMaxShields - max(0, stats.vitShieldsUsed))
        val vitDetoxSpeedBonusPercent = min(30, vitBonus * 2)

        val agiPaceBonusPercent = min(40, agiBonus * 2)
        val intFocusMultiplier = ((1.0 + min(1.0, intBonus * 0.05)) * 100.0).roundToInt() / 100.0

        val senGoldTaxDiscountPercent = min(30, senBonus * 2)
        val senFreeDistractionMinutesPerDay = min(30, senBonus * 2)

        return ActiveStatPerks(
            survivalSquatTarget = survivalSquatTarget,
            survivalSquatReduction = survivalSquatReduction,
            vitMaxShields = vitMaxShields,
            vitAvailableShields = vitAvailableShields,
            vitDetoxSpeedBonusPercent = vitDetoxSpeedBonusPercent,
            agiPaceBonusPercent = agiPaceBonusPercent,
            intFocusMultiplier = intFocusMultiplier,
            senGoldTaxDiscountPercent = senGoldTaxDiscountPercent,
            senFreeDistractionMinutesPerDay = senFreeDistractionMinutesPerDay
        )
    }

    fun calculateDiscountedRewardCost(baseCost: Int, senDiscountPercent: Int): Int {
        val safeBase = max(1, baseCost)
        val clamped = senDiscountPercent.coerceIn(0, 30)
        return max(1, (safeBase * (1.0 - clamped / 100.0)).roundToInt())
    }
}
