package com.example.sololevelingproductivity.launcher

import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.SleepSessionEntity
import com.example.sololevelingproductivity.logic.ProfileEngine
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.max
import kotlin.math.roundToInt

enum class SleepQualityTier(val label: String) {
    PEAK("Peak Recovery"),
    STEADY("Steady Tempo"),
    LOW("Recovery Protocol")
}

data class LiveWakeAnchors(
    val wakeTimeLabel: String,
    val morningBootEndLabel: String,
    val caffeineUnlockLabel: String,
    val isAnchoredToDetectedWake: Boolean
)

data class MorningAwakeningDirective(
    val headline: String,
    val quality: SleepQualityTier,
    val coachingText: String,
    val recommendedRaidMinutes: Int
)

object SleepWakeEngine {
    const val MIN_OVERNIGHT_SLEEP_HOURS = 3.0
    const val MAX_OVERNIGHT_SLEEP_HOURS = 14.0
    const val CURFEW_GRACE_MINUTES = 15

    fun formatTime12h(timestampMs: Long): String {
        val cal = Calendar.getInstance().apply { timeInMillis = timestampMs }
        val mins = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        return ProfileEngine.formatMinutes12h(mins)
    }

    fun getLocalDateString(timestampMs: Long): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(timestampMs))
    }

    fun classifyQuality(durationHours: Double, targetHours: Int): SleepQualityTier {
        val safeTarget = max(4, targetHours).toDouble()
        return when {
            durationHours >= safeTarget - 0.5 -> SleepQualityTier.PEAK
            durationHours >= safeTarget - 1.5 -> SleepQualityTier.STEADY
            else -> SleepQualityTier.LOW
        }
    }

    fun didHonorCurfew(sleptAtMs: Long, bedtimeHour: Int, bedtimeMinute: Int): Boolean {
        val bedtimeMin = (bedtimeHour * 60 + bedtimeMinute) % 1440
        val cal = Calendar.getInstance().apply { timeInMillis = sleptAtMs }
        val sleptMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)

        var delta = sleptMin - bedtimeMin
        if (delta > 720) delta -= 1440
        if (delta < -720) delta += 1440

        return delta in -180..CURFEW_GRACE_MINUTES
    }

    private fun isWithinNightSleepWindow(timestampMs: Long, bedtimeHour: Int, bedtimeMinute: Int): Boolean {
        val bedtimeMin = (bedtimeHour * 60 + bedtimeMinute) % 1440
        val cal = Calendar.getInstance().apply { timeInMillis = timestampMs }
        val mins = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)

        var delta = mins - bedtimeMin
        if (delta > 720) delta -= 1440
        if (delta < -720) delta += 1440

        return delta in -150..300
    }

    /**
     * Evaluates an Android lockscreen screen-off -> first-unlock interval to detect
     * overnight sleep automatically with zero manual input.
     */
    fun detectOvernightWake(
        lastScreenOffMs: Long,
        wakeNowMs: Long,
        existingTodaySession: SleepSessionEntity?,
        profile: HunterProfileEntity,
        autoDetectEnabled: Boolean
    ): SleepSessionEntity? {
        if (!autoDetectEnabled) return null
        val todayStr = getLocalDateString(wakeNowMs)
        if (existingTodaySession != null && existingTodaySession.date == todayStr) return null
        if (lastScreenOffMs <= 0L || lastScreenOffMs >= wakeNowMs) return null

        val gapHours = (wakeNowMs - lastScreenOffMs).toDouble() / 3_600_000.0
        if (gapHours < MIN_OVERNIGHT_SLEEP_HOURS || gapHours > MAX_OVERNIGHT_SLEEP_HOURS) return null

        val crossedCalendarDay = getLocalDateString(lastScreenOffMs) < todayStr
        val startedInNight = isWithinNightSleepWindow(
            lastScreenOffMs,
            profile.bedtimeHour,
            profile.bedtimeMinute
        )
        if (!crossedCalendarDay && !startedInNight) return null

        val roundedHours = (gapHours * 10.0).roundToInt() / 10.0
        val quality = classifyQuality(roundedHours, profile.sleepDurationHours)
        val curfewHonored = didHonorCurfew(
            lastScreenOffMs,
            profile.bedtimeHour,
            profile.bedtimeMinute
        )

        return SleepSessionEntity(
            date = todayStr,
            sleptAtMs = lastScreenOffMs,
            wokeAtMs = wakeNowMs,
            durationHours = roundedHours,
            targetHours = profile.sleepDurationHours,
            quality = quality.name,
            source = "LOCKSCREEN_AUTO",
            curfewHonored = curfewHonored,
            briefingAcknowledged = false
        )
    }

    fun buildCalibratedSession(
        sleptHour: Int,
        sleptMinute: Int,
        wokeHour: Int,
        wokeMinute: Int,
        profile: HunterProfileEntity,
        nowMs: Long = System.currentTimeMillis()
    ): SleepSessionEntity {
        val todayStr = getLocalDateString(nowMs)
        val wokeCal = Calendar.getInstance().apply {
            timeInMillis = nowMs
            set(Calendar.HOUR_OF_DAY, wokeHour.coerceIn(0, 23))
            set(Calendar.MINUTE, wokeMinute.coerceIn(0, 59))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val sleptCal = Calendar.getInstance().apply {
            timeInMillis = nowMs
            set(Calendar.HOUR_OF_DAY, sleptHour.coerceIn(0, 23))
            set(Calendar.MINUTE, sleptMinute.coerceIn(0, 59))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if (sleptCal.timeInMillis >= wokeCal.timeInMillis) {
            sleptCal.add(Calendar.DAY_OF_YEAR, -1)
        }

        val durationHours = max(
            0.5,
            (((wokeCal.timeInMillis - sleptCal.timeInMillis).toDouble() / 3_600_000.0) * 10.0).roundToInt() / 10.0
        )
        val quality = classifyQuality(durationHours, profile.sleepDurationHours)
        val curfewHonored = didHonorCurfew(sleptCal.timeInMillis, profile.bedtimeHour, profile.bedtimeMinute)

        return SleepSessionEntity(
            date = todayStr,
            sleptAtMs = sleptCal.timeInMillis,
            wokeAtMs = wokeCal.timeInMillis,
            durationHours = durationHours,
            targetHours = profile.sleepDurationHours,
            quality = quality.name,
            source = "ADJUSTED",
            curfewHonored = curfewHonored,
            briefingAcknowledged = true
        )
    }

    fun computeLiveWakeAnchors(
        todaySession: SleepSessionEntity?,
        profile: HunterProfileEntity,
        morningBootHours: Int
    ): LiveWakeAnchors {
        if (todaySession != null) {
            val cal = Calendar.getInstance().apply { timeInMillis = todaySession.wokeAtMs }
            val wakeMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
            return LiveWakeAnchors(
                wakeTimeLabel = ProfileEngine.formatMinutes12h(wakeMin),
                morningBootEndLabel = ProfileEngine.formatMinutes12h(wakeMin + morningBootHours * 60),
                caffeineUnlockLabel = ProfileEngine.formatMinutes12h(wakeMin + ProfileEngine.CAFFEINE_BUFFER_MINUTES),
                isAnchoredToDetectedWake = true
            )
        }

        val bedtimeMin = profile.bedtimeHour * 60 + profile.bedtimeMinute
        val wakeMin = bedtimeMin + profile.sleepDurationHours.coerceIn(4, 12) * 60
        return LiveWakeAnchors(
            wakeTimeLabel = ProfileEngine.formatMinutes12h(wakeMin),
            morningBootEndLabel = ProfileEngine.formatMinutes12h(wakeMin + morningBootHours * 60),
            caffeineUnlockLabel = ProfileEngine.formatMinutes12h(wakeMin + ProfileEngine.CAFFEINE_BUFFER_MINUTES),
            isAnchoredToDetectedWake = false
        )
    }

    fun isMorningBootActiveNow(
        todaySession: SleepSessionEntity?,
        profile: HunterProfileEntity,
        morningBootHours: Int,
        f2Completed: Boolean,
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        if (f2Completed) return false
        if (todaySession != null) {
            val bootEndMs = todaySession.wokeAtMs + morningBootHours * 3_600_000L
            return nowMs in todaySession.wokeAtMs until bootEndMs
        }
        val cal = Calendar.getInstance().apply { timeInMillis = nowMs }
        val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        val wakeMin = (profile.bedtimeHour * 60 + profile.bedtimeMinute + profile.sleepDurationHours * 60) % 1440
        val bootEndMin = (wakeMin + morningBootHours * 60) % 1440
        return if (wakeMin < bootEndMin) {
            nowMin in wakeMin until bootEndMin
        } else {
            nowMin >= wakeMin || nowMin < bootEndMin
        }
    }

    fun isCurfewActiveNow(
        profile: HunterProfileEntity,
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        val cal = Calendar.getInstance().apply { timeInMillis = nowMs }
        val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        val bedtimeMin = (profile.bedtimeHour * 60 + profile.bedtimeMinute) % 1440
        val curfewStart = ((bedtimeMin - ProfileEngine.SHUTDOWN_CURFEW_OFFSET_MINUTES) % 1440 + 1440) % 1440
        val wakeMin = (bedtimeMin + profile.sleepDurationHours.coerceIn(4, 12) * 60) % 1440
        return if (curfewStart < wakeMin) {
            nowMin in curfewStart until wakeMin
        } else {
            nowMin >= curfewStart || nowMin < wakeMin
        }
    }

    fun buildMorningDirective(qualityName: String): MorningAwakeningDirective {
        val tier = runCatching { SleepQualityTier.valueOf(qualityName) }.getOrDefault(SleepQualityTier.STEADY)
        return when (tier) {
            SleepQualityTier.PEAK -> MorningAwakeningDirective(
                headline = "SYSTEM AWAKENED · PEAK VITALITY",
                quality = tier,
                coachingText = "Full sleep target secured. Strike your highest-priority project with a 50-minute Deep Raid right after Morning Boot.",
                recommendedRaidMinutes = 50
            )
            SleepQualityTier.STEADY -> MorningAwakeningDirective(
                headline = "SYSTEM AWAKENED · STEADY TEMPO",
                quality = tier,
                coachingText = "Solid rest detected. Hydrate immediately, get outdoor light, and build momentum with a crisp 25-minute opening raid.",
                recommendedRaidMinutes = 25
            )
            SleepQualityTier.LOW -> MorningAwakeningDirective(
                headline = "SYSTEM AWAKENED · RECOVERY PROTOCOL",
                quality = tier,
                coachingText = "Short sleep detected. Prioritize electrolytes + morning sunlight, delay caffeine 90m, and use focused 25-minute blocks.",
                recommendedRaidMinutes = 25
            )
        }
    }
}
