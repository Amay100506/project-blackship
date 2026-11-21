package in.blackship.app.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import in.blackship.app.ui.theme.ElectricBlue

@Composable
fun RideRadarPulse(
    modifier: Modifier = Modifier,
    size: Dp = 120.dp,
    color: Color = ElectricBlue
) {
    val infiniteTransition = rememberInfiniteTransition(label = "RadarPulse")

    val pulse1 by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "Pulse1"
    )

    val pulse2 by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, delayMillis = 1000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "Pulse2"
    )

    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.matchParentSize()) {
            val maxRadius = size.toPx() / 2f

            // Inner circle
            drawCircle(
                color = color,
                radius = 12.dp.toPx()
            )

            // Pulse wave 1
            drawCircle(
                color = color.copy(alpha = (1f - pulse1) * 0.6f),
                radius = maxRadius * pulse1,
                style = Stroke(width = 3.dp.toPx())
            )

            // Pulse wave 2
            drawCircle(
                color = color.copy(alpha = (1f - pulse2) * 0.6f),
                radius = maxRadius * pulse2,
                style = Stroke(width = 2.dp.toPx())
            )
        }
    }
}
