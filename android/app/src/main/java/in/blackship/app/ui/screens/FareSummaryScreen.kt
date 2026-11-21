package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

@Composable
fun FareSummaryScreen(
    groupId: String,
    onNavigateToHome: () -> Unit
) {
    var ratingGiven by remember { mutableIntStateOf(5) }
    var ratingComment by remember { mutableStateOf("") }
    var isSubmitted by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .background(Color(0xFFF8FAFC))
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        Spacer(modifier = Modifier.height(12.dp))

        Surface(
            shape = CircleShape,
            color = SavingsGreen.copy(alpha = 0.15f),
            modifier = Modifier.size(72.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Text("🎉", fontSize = 36.sp)
            }
        }

        Text(
            text = "Trip Completed!",
            fontSize = 24.sp,
            fontWeight = FontWeight.Bold,
            color = DeepNavy
        )

        // Savings highlight card
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = SavingsGreen,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text("YOU SAVED", fontSize = 11.sp, color = Color.White.copy(alpha = 0.8f), letterSpacing = 1.sp)
                Text("₹145", fontSize = 38.sp, fontWeight = FontWeight.Bold, color = Color.White)
                Text("on this commute vs travelling solo", fontSize = 13.sp, color = Color.White.copy(alpha = 0.9f))
            }
        }

        // Cost split breakdown
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color.White,
            shadowElevation = 2.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Fare Reconciliation", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = DeepNavy)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Total Actual Driver Fare:", fontSize = 13.sp, color = Color.Gray)
                    Text("₹240", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Split (2 Passengers):", fontSize = 13.sp, color = Color.Gray)
                    Text("50% Distance-Weighted", fontSize = 13.sp)
                }
                HorizontalDivider(color = Color.LightGray.copy(alpha = 0.2f))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Your Final Contribution:", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = DeepNavy)
                    Text("₹95", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = SavingsGreen)
                }
            }
        }

        // Rate co-rider
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color.White,
            shadowElevation = 2.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Rate Rahul Sharma", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = DeepNavy)

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    (1..5).forEach { star ->
                        Text(
                            text = if (star <= ratingGiven) "★" else "☆",
                            fontSize = 32.sp,
                            color = if (star <= ratingGiven) Color(0xFFF59E0B) else Color.LightGray,
                            modifier = Modifier.clickable { ratingGiven = star }
                        )
                    }
                }

                OutlinedTextField(
                    value = ratingComment,
                    onValueChange = { ratingComment = it },
                    placeholder = { Text("Punctual, polite, great music choice...") },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                )
            }
        }

        Button(
            onClick = {
                isSubmitted = true
                onNavigateToHome()
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue)
        ) {
            Text("Done & Return to Radar", fontWeight = FontWeight.Bold, fontSize = 15.sp)
        }
    }
}
