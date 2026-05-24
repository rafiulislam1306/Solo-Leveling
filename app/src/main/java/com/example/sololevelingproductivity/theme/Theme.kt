package com.example.sololevelingproductivity.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val SystemDarkColorScheme = darkColorScheme(
    primary = SystemCyan,
    onPrimary = TextDark,
    secondary = SystemBlue,
    onSecondary = TextWhite,
    background = SystemBg,
    onBackground = TextWhite,
    surface = SystemCardBg,
    onSurface = TextWhite,
    error = SystemRed,
    onError = TextWhite
)

@Composable
fun SoloLevelingProductivityTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = SystemDarkColorScheme,
        typography = Typography,
        content = content
    )
}
