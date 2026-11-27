package com.example.sololevelingproductivity.util

import com.batoulapps.adhan.CalculationMethod
import com.batoulapps.adhan.Coordinates
import com.batoulapps.adhan.PrayerTimes
import com.batoulapps.adhan.data.DateComponents
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

object PrayerTimeCalculator {
    // Default for Rangpur, Bangladesh as per the blueprint
    const val DEFAULT_LATITUDE = 25.7439
    const val DEFAULT_LONGITUDE = 89.2752
    const val DEFAULT_METHOD = "KARACHI"

    private fun resolveMethod(methodName: String): CalculationMethod {
        return when (methodName.uppercase(Locale.US)) {
            "MUSLIM_WORLD_LEAGUE", "MWL" -> CalculationMethod.MUSLIM_WORLD_LEAGUE
            "NORTH_AMERICA", "ISNA" -> CalculationMethod.NORTH_AMERICA
            "EGYPTIAN" -> CalculationMethod.EGYPTIAN
            "UMM_AL_QURA" -> CalculationMethod.UMM_AL_QURA
            else -> CalculationMethod.KARACHI
        }
    }

    fun getPrayerTimesForToday(
        latitude: Double = DEFAULT_LATITUDE,
        longitude: Double = DEFAULT_LONGITUDE,
        methodName: String = DEFAULT_METHOD
    ): PrayerTimes {
        val calendar = Calendar.getInstance()
        val dateComponents = DateComponents.from(calendar.time)
        return PrayerTimes(
            Coordinates(latitude, longitude),
            dateComponents,
            resolveMethod(methodName).parameters
        )
    }

    fun getFormattedPrayerTimesForToday(
        latitude: Double = DEFAULT_LATITUDE,
        longitude: Double = DEFAULT_LONGITUDE,
        methodName: String = DEFAULT_METHOD
    ): Map<String, String> {
        val times = getPrayerTimesForToday(latitude, longitude, methodName)
        return mapOf(
            "Fajr" to formatTime(times.fajr),
            "Dhuhr" to formatTime(times.dhuhr),
            "Asr" to formatTime(times.asr),
            "Maghrib" to formatTime(times.maghrib),
            "Isha" to formatTime(times.isha)
        )
    }

    fun getPrayerTimesForTomorrow(
        latitude: Double = DEFAULT_LATITUDE,
        longitude: Double = DEFAULT_LONGITUDE,
        methodName: String = DEFAULT_METHOD
    ): PrayerTimes {
        val calendar = Calendar.getInstance()
        calendar.add(Calendar.DAY_OF_YEAR, 1)
        val dateComponents = DateComponents.from(calendar.time)
        return PrayerTimes(
            Coordinates(latitude, longitude),
            dateComponents,
            resolveMethod(methodName).parameters
        )
    }

    fun formatTime(date: Date?): String {
        if (date == null) return "--:--"
        val formatter = SimpleDateFormat("hh:mm a", Locale.getDefault())
        return formatter.format(date)
    }
}
