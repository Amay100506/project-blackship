package in.blackship.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.theme.SavingsGreen

@Composable
fun MatchScoreBadge(
    score: Float,
    modifier: Modifier = Modifier
) {
    val backgroundColor = when {
        score >= 80f -> SavingsGreen
        score >= 65f -> Color(0xFFF59E0B) // Amber
        else -> Color(0xFFEF4444) // Orange-red
    }

    Box(
        modifier = modifier
            .background(color = backgroundColor.copy(alpha = 0.15f), shape = RoundedCornerShape(12.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = "${score.toInt()}% Match",
            color = backgroundColor,
            fontWeight = FontWeight.Bold,
            fontSize = 12.sp
        )
    }
}
