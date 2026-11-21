package in.blackship.app.ui.theme

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

private val DarkColorScheme = darkColorScheme(
    primary = ElectricBlue,
    onPrimary = White,
    primaryContainer = ElectricBlueDark,
    onPrimaryContainer = ElectricBlueLight,
    secondary = EmeraldGreen,
    onSecondary = White,
    secondaryContainer = EmeraldGreenDark,
    onSecondaryContainer = EmeraldGreenLight,
    tertiary = WarmOrange,
    onTertiary = White,
    tertiaryContainer = WarmOrangeDark,
    onTertiaryContainer = WarmOrangeLight,
    background = DeepNavy,
    onBackground = OffWhite,
    surface = SurfaceDark,
    onSurface = OffWhite,
    surfaceVariant = SurfaceDarkVariant,
    onSurfaceVariant = Gray300,
    error = Error,
    onError = White,
    errorContainer = Color(0xFF7F1D1D),
    onErrorContainer = ErrorLight,
    outline = Gray500,
    outlineVariant = Gray700,
    scrim = Gray900
)

private val LightColorScheme = lightColorScheme(
    primary = ElectricBlue,
    onPrimary = White,
    primaryContainer = Color(0xFFDBEAFE),
    onPrimaryContainer = ElectricBlueDark,
    secondary = EmeraldGreen,
    onSecondary = White,
    secondaryContainer = Color(0xFFD1FAE5),
    onSecondaryContainer = EmeraldGreenDark,
    tertiary = WarmOrange,
    onTertiary = White,
    tertiaryContainer = Color(0xFFFEF3C7),
    onTertiaryContainer = WarmOrangeDark,
    background = OffWhite,
    onBackground = Gray800,
    surface = SurfaceLight,
    onSurface = Gray800,
    surfaceVariant = SurfaceLightVariant,
    onSurfaceVariant = Gray500,
    error = Error,
    onError = White,
    errorContainer = ErrorLight,
    onErrorContainer = Color(0xFF7F1D1D),
    outline = Gray300,
    outlineVariant = Gray100,
    scrim = Gray900
)

@Composable
fun BlackShipTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = colorScheme.background.toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !darkTheme
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = BlackShipTypography,
        shapes = BlackShipShapes,
        content = content
    )
}
