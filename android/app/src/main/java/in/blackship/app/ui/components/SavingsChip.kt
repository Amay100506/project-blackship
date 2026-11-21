package in.blackship.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.theme.SavingsGreen

@Composable
fun SavingsChip(
    amountInr: Float,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .background(color = SavingsGreen.copy(alpha = 0.15f), shape = RoundedCornerShape(12.dp))
            .padding(horizontal = 8.dp, vertical = 4.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = "Save ₹${amountInr.toInt()}",
            color = SavingsGreen,
            fontWeight = FontWeight.Bold,
            fontSize = 12.sp
        )
    }
}
