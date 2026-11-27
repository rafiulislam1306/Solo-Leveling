package com.example.sololevelingproductivity.logic

import kotlin.math.roundToInt

enum class ActivityLevel(val defaultSteps: Int, val label: String) {
    SEDENTARY(5000, "Sedentary"),
    MODERATE(6500, "Moderate"),
    HIGH(8000, "High")
}

data class HydrationPlan(
    val totalDailyMl: Int,
    val morningTargetMl: Int
)

data class BiologicalSchedule(
    val bedtime: String,
    val wakeUp: String,
    val caffeineBufferEnd: String,
    val morningBootEnd: String,
    val morningBootHours: Int,
    val warmLightStart: String,
    val shutdownCurfew: String,
    val pcLockout: String
)

object ProfileEngine {
    const val DEFAULT_WEIGHT_KG = 70.0
    const val DEFAULT_BEDTIME_HOUR = 23
    const val DEFAULT_BEDTIME_MINUTE = 0
    const val DEFAULT_SLEEP_HOURS = 5
    const val DEFAULT_STEP_BASELINE = 5000
    const val DEFAULT_LATITUDE = 25.7439
    const val DEFAULT_LONGITUDE = 89.2752
    const val DEFAULT_LOCATION_LABEL = "Rangpur, Bangladesh"
    const val DEFAULT_CALC_METHOD = "KARACHI"

    const val HYDRATION_ML_PER_KG = 35
    const val MORNING_HYDRATION_RATIO = 0.20
    const val CAFFEINE_BUFFER_MINUTES = 90
    const val BASE_MORNING_BOOT_HOURS = 2
    const val PENALTY_MORNING_BOOT_HOURS = 3
    const val WARM_LIGHT_OFFSET_MINUTES = 90
    const val SHUTDOWN_CURFEW_OFFSET_MINUTES = 45
    const val PC_LOCKOUT_OFFSET_MINUTES = 44

    fun calculateHydrationPlan(weightKg: Double): HydrationPlan {
        val safeWeight = weightKg.coerceIn(30.0, 250.0)
        val total = (safeWeight * HYDRATION_ML_PER_KG).roundToInt()
        val morning = (total * MORNING_HYDRATION_RATIO).roundToInt()
        return HydrationPlan(
            totalDailyMl = total,
            morningTargetMl = morning
        )
    }

    fun calculateBiologicalSchedule(
        bedtimeHour: Int = DEFAULT_BEDTIME_HOUR,
        bedtimeMinute: Int = DEFAULT_BEDTIME_MINUTE,
        sleepDurationHours: Int = DEFAULT_SLEEP_HOURS,
        isPenaltyMode: Boolean = false
    ): BiologicalSchedule {
        val bedtimeTotalMin = normalizeMinutes(bedtimeHour * 60 + bedtimeMinute)
        val sleepMinutes = sleepDurationHours.coerceIn(4, 12) * 60
        val wakeTotalMin = normalizeMinutes(bedtimeTotalMin + sleepMinutes)
        val caffeineEndMin = normalizeMinutes(wakeTotalMin + CAFFEINE_BUFFER_MINUTES)
        val bootHours = if (isPenaltyMode) PENALTY_MORNING_BOOT_HOURS else BASE_MORNING_BOOT_HOURS
        val bootEndMin = normalizeMinutes(wakeTotalMin + bootHours * 60)
        val warmLightMin = normalizeMinutes(bedtimeTotalMin - WARM_LIGHT_OFFSET_MINUTES)
        val curfewMin = normalizeMinutes(bedtimeTotalMin - SHUTDOWN_CURFEW_OFFSET_MINUTES)
        val pcLockoutMin = normalizeMinutes(bedtimeTotalMin - PC_LOCKOUT_OFFSET_MINUTES)

        return BiologicalSchedule(
            bedtime = formatMinutes12h(bedtimeTotalMin),
            wakeUp = formatMinutes12h(wakeTotalMin),
            caffeineBufferEnd = formatMinutes12h(caffeineEndMin),
            morningBootEnd = formatMinutes12h(bootEndMin),
            morningBootHours = bootHours,
            warmLightStart = formatMinutes12h(warmLightMin),
            shutdownCurfew = formatMinutes12h(curfewMin),
            pcLockout = formatMinutes12h(pcLockoutMin)
        )
    }

    private fun normalizeMinutes(rawMinutes: Int): Int {
        val mod = rawMinutes % 1440
        return if (mod < 0) mod + 1440 else mod
    }

    fun formatMinutes12h(totalMinutes: Int): String {
        val norm = normalizeMinutes(totalMinutes)
        val hour24 = norm / 60
        val minute = norm % 60
        val period = if (hour24 >= 12) "PM" else "AM"
        val hour12 = when {
            hour24 == 0 -> 12
            hour24 > 12 -> hour24 - 12
            else -> hour24
        }
        return String.format(java.util.Locale.US, "%02d:%02d %s", hour12, minute, period)
    }
}
