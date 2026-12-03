package com.meyyurai.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val MeyyuraiTeal = Color(0xFF0F766E)
val MeyyuraiEmerald = Color(0xFF059669)
val MeyyuraiEmergency = Color(0xFFDC2626)
val MeyyuraiSurface = Color(0xFFF8FAFC)
val MeyyuraiOnSurface = Color(0xFF0F172A)

private val MeyyuraiColorScheme = lightColorScheme(
    primary = MeyyuraiTeal,
    onPrimary = Color.White,
    secondary = MeyyuraiEmerald,
    onSecondary = Color.White,
    error = MeyyuraiEmergency,
    onError = Color.White,
    background = MeyyuraiSurface,
    onBackground = MeyyuraiOnSurface,
    surface = Color.White,
    onSurface = MeyyuraiOnSurface,
)

@Composable
fun MeyyuraiMobileTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MeyyuraiColorScheme,
        content = content,
    )
}
