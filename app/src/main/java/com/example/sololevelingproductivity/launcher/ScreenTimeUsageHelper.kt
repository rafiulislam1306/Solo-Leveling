package com.example.sololevelingproductivity.launcher

import android.app.usage.UsageStatsManager
import android.content.Context
import com.example.sololevelingproductivity.data.ManagedAppEntity
import java.util.Calendar
import kotlin.math.roundToInt

data class AppScreenTimeEntry(
    val packageName: String,
    val appName: String,
    val minutes: Int,
    val tier: AppTier
)

data class DailyScreenTimeSummary(
    val totalMinutes: Int = 0,
    val vaultMinutes: Int = 0,
    val topApps: List<AppScreenTimeEntry> = emptyList(),
    val permissionGranted: Boolean = false
)

/**
 * Reads real daily foreground screen-time totals directly from Android [UsageStatsManager].
 */
object ScreenTimeUsageHelper {

    fun queryTodaySummary(
        context: Context,
        managedApps: List<ManagedAppEntity>,
        nowMs: Long = System.currentTimeMillis()
    ): DailyScreenTimeSummary {
        if (!InstalledAppsHelper.hasUsageStatsPermission(context)) {
            return DailyScreenTimeSummary(permissionGranted = false)
        }
        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return DailyScreenTimeSummary(permissionGranted = false)

        val startOfDayCal = Calendar.getInstance().apply {
            timeInMillis = nowMs
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }

        val stats = runCatching {
            usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, startOfDayCal.timeInMillis, nowMs)
        }.getOrNull().orEmpty()

        val managedByPkg = managedApps.associateBy { it.packageName }
        val selfPkg = context.packageName

        val perPkgMs = LinkedHashMap<String, Long>()
        for (item in stats) {
            val pkg = item.packageName ?: continue
            if (pkg == selfPkg || pkg == "com.android.systemui" || pkg == "android") continue
            val fgMs = item.totalTimeInForeground
            if (fgMs > 30_000L) {
                perPkgMs[pkg] = (perPkgMs[pkg] ?: 0L) + fgMs
            }
        }

        var totalMin = 0
        var vaultMin = 0
        val entries = ArrayList<AppScreenTimeEntry>()

        for ((pkg, ms) in perPkgMs) {
            val mins = (ms / 60_000.0).roundToInt().coerceAtLeast(1)
            val managed = managedByPkg[pkg]
            val appName = managed?.appName ?: pkg.substringAfterLast('.')
            val tier = managed?.let { AppFirewallEngine.parseTier(it.tier) }
                ?: InstalledAppsHelper.inferDefaultTier(pkg, appName)

            totalMin += mins
            if (tier == AppTier.VAULT) {
                vaultMin += mins
            }
            entries.add(
                AppScreenTimeEntry(
                    packageName = pkg,
                    appName = appName,
                    minutes = mins,
                    tier = tier
                )
            )
        }

        val topApps = entries.sortedByDescending { it.minutes }.take(5)
        return DailyScreenTimeSummary(
            totalMinutes = totalMin,
            vaultMinutes = vaultMin,
            topApps = topApps,
            permissionGranted = true
        )
    }

    fun formatDuration(minutes: Int): String {
        val safe = minutes.coerceAtLeast(0)
        val hours = safe / 60
        val mins = safe % 60
        return when {
            hours > 0 && mins > 0 -> "${hours}h ${mins}m"
            hours > 0 -> "${hours}h"
            else -> "${mins}m"
        }
    }
}
