package com.example.sololevelingproductivity.logic

import com.example.sololevelingproductivity.data.AdaptiveCoachEntity
import com.example.sololevelingproductivity.data.ProjectEntity
import com.example.sololevelingproductivity.data.ProjectMilestoneEntity
import java.text.SimpleDateFormat
import java.util.Locale
import kotlin.math.max

enum class SystemMode(val label: String) {
    ADAPTIVE_COACH("Adaptive Coach"),
    STRICT_SYSTEM("Strict System")
}

enum class EnergyLevel(val label: String, val recommendedMinutes: Int) {
    LOW("Low", 2),
    NORMAL("Normal", 25),
    HIGH("High", 50)
}

enum class QuestRecurrence(val label: String) {
    ONE_TIME("One-Time"),
    DAILY("Daily"),
    WEEKLY("Weekly")
}

data class CoachRecommendation(
    val headline: String,
    val nextAction: String,
    val suggestedMinutes: Int,
    val showGentleRestart: Boolean,
    val daysAway: Int
)

object AdaptiveCoachEngine {

    fun parseMode(raw: String): SystemMode =
        runCatching { SystemMode.valueOf(raw) }.getOrDefault(SystemMode.ADAPTIVE_COACH)

    fun parseEnergy(raw: String): EnergyLevel =
        runCatching { EnergyLevel.valueOf(raw) }.getOrDefault(EnergyLevel.NORMAL)

    fun parseRecurrence(raw: String): QuestRecurrence =
        runCatching { QuestRecurrence.valueOf(raw) }.getOrDefault(QuestRecurrence.DAILY)

    /**
     * Computes calendar days missed between [lastActiveDate] (YYYY-MM-DD) and [todayDate].
     * Returns 0 if same day, yesterday, or empty/unparseable.
     */
    fun computeMissedDays(lastActiveDate: String, todayDate: String): Int {
        if (lastActiveDate.isBlank() || lastActiveDate >= todayDate) return 0
        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        return runCatching {
            val prev = fmt.parse(lastActiveDate)?.time ?: return 0
            val today = fmt.parse(todayDate)?.time ?: return 0
            val diffDays = ((today - prev) / 86_400_000L).toInt()
            max(0, diffDays - 1)
        }.getOrDefault(0)
    }

    /**
     * Finds the first unfinished milestone of the user's active project (or first active project).
     */
    fun findNextProjectStep(
        projects: List<ProjectEntity>,
        milestones: List<ProjectMilestoneEntity>,
        activeProjectId: Int?
    ): String? {
        val targetProject = projects.firstOrNull { it.id == activeProjectId && !it.isCompleted }
            ?: projects.firstOrNull { !it.isCompleted }
            ?: return null
        return milestones
            .filter { it.projectId == targetProject.id && !it.isCompleted }
            .sortedWith(compareBy<ProjectMilestoneEntity> { it.sortOrder }.thenBy { it.id })
            .firstOrNull()
            ?.title
    }

    fun buildRecommendation(
        coach: AdaptiveCoachEntity,
        todayDate: String,
        nextProjectStep: String?
    ): CoachRecommendation {
        val energy = parseEnergy(coach.energyLevel)
        val daysMissed = computeMissedDays(coach.lastActiveDate, todayDate)
        val anchorStep = coach.tomorrowFirstStep.trim()
            .ifBlank { nextProjectStep ?: "Send 1 outreach message toward ${coach.primaryMissionTitle}" }

        if (coach.overwhelmedModeActive) {
            return CoachRecommendation(
                headline = "OVERWHELMED RESCUE · ONE TINY STEP",
                nextAction = "Ignore everything else. Spend just 2 minutes on: $anchorStep",
                suggestedMinutes = 2,
                showGentleRestart = false,
                daysAway = daysMissed
            )
        }

        if (daysMissed >= 1 && parseMode(coach.systemMode) == SystemMode.ADAPTIVE_COACH) {
            return CoachRecommendation(
                headline = "GENTLE RESTART · ZERO GUILT",
                nextAction = "You were away ${daysMissed + 1} days — no streak guilt. Tap 2-Min Quick Start on: $anchorStep",
                suggestedMinutes = 2,
                showGentleRestart = true,
                daysAway = daysMissed
            )
        }

        return when (energy) {
            EnergyLevel.LOW -> CoachRecommendation(
                headline = "LOW ENERGY · 2-MIN MOMENTUM RULE",
                nextAction = "Start for 2 minutes only — stop or continue after: $anchorStep",
                suggestedMinutes = 2,
                showGentleRestart = false,
                daysAway = 0
            )
            EnergyLevel.NORMAL -> CoachRecommendation(
                headline = "STEADY FOCUS · 25-MIN SPRINT",
                nextAction = "Lock distractions for 25m before your ${coach.jobTitle} shift: $anchorStep",
                suggestedMinutes = 25,
                showGentleRestart = false,
                daysAway = 0
            )
            EnergyLevel.HIGH -> CoachRecommendation(
                headline = "PEAK DRIVE · 50-MIN DEEP RAID",
                nextAction = "Strike your main mission hard for 50m: $anchorStep",
                suggestedMinutes = 50,
                showGentleRestart = false,
                daysAway = 0
            )
        }
    }

    fun normalizeForToday(coach: AdaptiveCoachEntity, todayDate: String): AdaptiveCoachEntity {
        var updated = coach
        if (updated.primaryCounterDate != todayDate) {
            updated = updated.copy(
                primaryCounterToday = 0,
                primaryCounterDate = todayDate
            )
        }
        if (updated.nonNegDate != todayDate) {
            updated = updated.copy(
                nonNegWakeDone = false,
                nonNegCutoffDone = false,
                nonNegFocusDone = false,
                nonNegDate = todayDate
            )
        }
        return updated
    }

    fun createStarterProjectAndMilestones(nowMs: Long): Pair<ProjectEntity, List<String>> {
        val project = ProjectEntity(
            title = "Reddit Posting Service Launch",
            category = "Income",
            rank = "B-Rank",
            xpReward = 350,
            goldReward = 150,
            isCompleted = false,
            createdAtMs = nowMs
        )
        val milestones = listOf(
            "Write a clear 1-paragraph Reddit posting service offer & price",
            "List 20 target subreddits and SaaS/ecommerce founders who need traffic",
            "Send 5 personalized outreach messages during 6 AM sprint",
            "Create 2 sample post outlines to prove quality to prospects",
            "Close first paying Reddit posting client"
        )
        return project to milestones
    }
}
