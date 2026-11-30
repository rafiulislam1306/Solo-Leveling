package com.example.sololevelingproductivity.launcher

data class ShortFormDetectionResult(
    val isShortFormFeed: Boolean,
    val platformLabel: String = "",
    val reason: String = ""
)

/**
 * Pure Kotlin detector for addictive short-form feeds (YouTube Shorts, Instagram Reels,
 * Facebook Reels, TikTok) used by [SystemFirewallAccessibilityService].
 */
object ShortFormBlockerEngine {

    private val youtubePackages = setOf(
        "com.google.android.youtube",
        "app.revanced.android.youtube"
    )
    private val instagramPackages = setOf(
        "com.instagram.android",
        "com.instagram.lite"
    )
    private val facebookPackages = setOf(
        "com.facebook.katana",
        "com.facebook.lite"
    )
    private val tiktokPackages = setOf(
        "com.zhiliaoapp.musically",
        "com.ss.android.ugc.trill"
    )

    private val youtubeShortTokens = listOf(
        "reel_watch_fragment",
        "reel_player_page_container",
        "reel_recycler",
        "shorts_player",
        "shorts_container",
        "reel_progress_bar"
    )

    private val instagramReelTokens = listOf(
        "clips_viewer",
        "clips_video_container",
        "reel_viewer",
        "clips_tab_container"
    )

    private val facebookReelTokens = listOf(
        "fb_shorts",
        "reels_viewer",
        "short_form_video"
    )

    fun isMonitoredShortFormApp(packageName: String): Boolean {
        val pkg = packageName.lowercase()
        return pkg in youtubePackages ||
            pkg in instagramPackages ||
            pkg in facebookPackages ||
            pkg in tiktokPackages
    }

    /**
     * Inspects window class name and collected accessibility view resource IDs / content labels
     * to identify whether the user has entered a Reels/Shorts player screen.
     */
    fun detectShortFormScreen(
        packageName: String,
        className: String?,
        viewIdsAndLabels: List<String>
    ): ShortFormDetectionResult {
        val pkg = packageName.lowercase()
        val combinedTokens = buildList {
            if (!className.isNullOrBlank()) add(className.lowercase())
            viewIdsAndLabels.forEach { token ->
                if (token.isNotBlank()) add(token.lowercase())
            }
        }

        if (pkg in tiktokPackages) {
            return ShortFormDetectionResult(
                isShortFormFeed = true,
                platformLabel = "TikTok Short-Form Feed",
                reason = "Short-Form Distraction Shield blocked TikTok infinite feed."
            )
        }

        if (pkg in youtubePackages) {
            val matched = combinedTokens.any { token ->
                youtubeShortTokens.any { needle -> token.contains(needle) }
            }
            if (matched) {
                return ShortFormDetectionResult(
                    isShortFormFeed = true,
                    platformLabel = "YouTube Shorts",
                    reason = "YouTube Shorts blocked by Reels/Shorts Shield. Normal long-form YouTube remains accessible when unlocked."
                )
            }
        }

        if (pkg in instagramPackages) {
            val matched = combinedTokens.any { token ->
                instagramReelTokens.any { needle -> token.contains(needle) }
            }
            if (matched) {
                return ShortFormDetectionResult(
                    isShortFormFeed = true,
                    platformLabel = "Instagram Reels",
                    reason = "Instagram Reels blocked by Reels/Shorts Shield. Messages & intentional checks stay distraction-free."
                )
            }
        }

        if (pkg in facebookPackages) {
            val matched = combinedTokens.any { token ->
                facebookReelTokens.any { needle -> token.contains(needle) }
            }
            if (matched) {
                return ShortFormDetectionResult(
                    isShortFormFeed = true,
                    platformLabel = "Facebook Reels",
                    reason = "Facebook Reels blocked by Reels/Shorts Shield."
                )
            }
        }

        return ShortFormDetectionResult(isShortFormFeed = false)
    }
}
