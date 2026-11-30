package com.example.sololevelingproductivity.launcher

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import com.example.sololevelingproductivity.data.ManagedAppEntity

object InstalledAppsHelper {

    private val essentialKeywords = listOf(
        "dialer", "telecom", "phone", "contacts", "messaging", "mms", "sms",
        "camera", "maps", "clock", "deskclock", "alarm", "calculator",
        "settings", "calendar", "notes", "keep", "bank", "wallet", "pay", "bkash", "nagad"
    )

    private val vaultKeywords = listOf(
        "youtube", "instagram", "facebook", "katana", "tiktok", "musically",
        "twitter", "reddit", "snapchat", "netflix", "twitch", "pinterest",
        "pubg", "freefire", "supercell", "clash", "roblox", "minecraft", "games", "gaming"
    )

    fun inferDefaultTier(packageName: String, appName: String): AppTier {
        val combined = "${packageName.lowercase()} ${appName.lowercase()}"
        if (essentialKeywords.any { combined.contains(it) }) return AppTier.ESSENTIAL
        if (vaultKeywords.any { combined.contains(it) }) return AppTier.VAULT
        return AppTier.INTENTIONAL
    }

    fun defaultPassCostFor(packageName: String, appName: String): Pair<Int, Int> {
        val combined = "${packageName.lowercase()} ${appName.lowercase()}"
        return when {
            combined.contains("youtube") || combined.contains("netflix") || combined.contains("twitch") -> 30 to 60
            combined.contains("game") || combined.contains("pubg") || combined.contains("clash") || combined.contains("roblox") -> 50 to 60
            else -> 40 to 30
        }
    }

    /**
     * Queries all real launchable apps installed on the Android device (excluding Hunter's System
     * itself) and merges them with any existing tier customizations stored in Room.
     */
    fun scanInstalledApps(
        context: Context,
        existingByPackage: Map<String, ManagedAppEntity>
    ): List<ManagedAppEntity> {
        val pm = context.packageManager
        val selfPkg = context.packageName
        val launcherIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }

        val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.queryIntentActivities(
                launcherIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(launcherIntent, PackageManager.MATCH_ALL)
        }

        val seen = LinkedHashSet<String>()
        val results = ArrayList<ManagedAppEntity>()

        for (info in resolved) {
            val pkg = info.activityInfo?.packageName ?: continue
            if (pkg == selfPkg || !seen.add(pkg)) continue

            val label = info.loadLabel(pm)?.toString()?.trim().takeUnless { it.isNullOrEmpty() } ?: pkg
            val existing = existingByPackage[pkg]
            if (existing != null) {
                results.add(existing.copy(appName = label))
            } else {
                val tier = inferDefaultTier(pkg, label)
                val (cost, duration) = defaultPassCostFor(pkg, label)
                results.add(
                    ManagedAppEntity(
                        packageName = pkg,
                        appName = label,
                        category = when (tier) {
                            AppTier.ESSENTIAL -> "Utility"
                            AppTier.INTENTIONAL -> "Work"
                            AppTier.VAULT -> "Vault"
                        },
                        tier = tier.name,
                        passCostGold = cost,
                        passDurationMinutes = duration
                    )
                )
            }
        }

        return results.sortedBy { it.appName.lowercase() }
    }

    fun launchApp(context: Context, packageName: String): Boolean {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName) ?: return false
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return runCatching {
            context.startActivity(launchIntent)
            true
        }.getOrDefault(false)
    }

    fun isDefaultLauncher(context: Context): Boolean {
        val intent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
        }
        val resolveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.resolveActivity(
                intent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolveInfo?.activityInfo?.packageName == context.packageName
    }

    fun hasUsageStatsPermission(context: Context): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun hasOverlayPermission(context: Context): Boolean {
        return Settings.canDrawOverlays(context)
    }

    fun hasAccessibilityServiceEnabled(context: Context): Boolean {
        val enabled = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        val expectedFull = "${context.packageName}/${SystemFirewallAccessibilityService::class.java.name}"
        val expectedShort = "${context.packageName}/.launcher.SystemFirewallAccessibilityService"
        return enabled.split(':').any { entry ->
            entry.equals(expectedFull, ignoreCase = true) ||
                entry.equals(expectedShort, ignoreCase = true)
        }
    }

    fun openHomeLauncherSettings(context: Context) {
        val intent = Intent(Settings.ACTION_HOME_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun openUsageAccessSettings(context: Context) {
        val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun openOverlaySettings(context: Context) {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${context.packageName}")
        ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun openAccessibilitySettings(context: Context) {
        val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }
}
