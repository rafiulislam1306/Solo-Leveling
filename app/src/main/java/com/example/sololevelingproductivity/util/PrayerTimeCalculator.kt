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
    // Hardcoded for Rangpur, Bangladesh as per the blueprint
    private val RANGPUR_COORDINATES = Coordinates(25.7439, 89.2752)
    private val METHOD = CalculationMethod.KARACHI.parameters

    fun getPrayerTimesForToday(): PrayerTimes {
        val calendar = Calendar.getInstance()
        val dateComponents = DateComponents.from(calendar.time)
        return PrayerTimes(RANGPUR_COORDINATES, dateComponents, METHOD)
    }

    fun getPrayerTimesForTomorrow(): PrayerTimes {
        val calendar = Calendar.getInstance()
        calendar.add(Calendar.DAY_OF_YEAR, 1)
        val dateComponents = DateComponents.from(calendar.time)
        return PrayerTimes(RANGPUR_COORDINATES, dateComponents, METHOD)
    }

    fun formatTime(date: Date?): String {
        if (date == null) return "--:--"
        val formatter = SimpleDateFormat("hh:mm a", Locale.getDefault())
        return formatter.format(date)
    }
}
