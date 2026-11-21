package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

@Composable
fun ActiveJourneyScreen(
    groupId: String,
    onNavigateToFareSummary: (String) -> Unit
) {
    var showSosDialog by remember { mutableStateOf(false) }

    Scaffold { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(Color(0xFFF8FAFC))
                .padding(20.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            // Header: Status badge
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = SavingsGreen.copy(alpha = 0.15f)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Surface(shape = CircleShape, color = SavingsGreen, modifier = Modifier.size(8.dp)) {}
                        Text("JOURNEY IN PROGRESS", color = SavingsGreen, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    }
                }

                Text("Hinjewadi Corridor Commute", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = DeepNavy)
                Text("ETA to Phase 1: 12 mins • Shared Cab", fontSize = 13.sp, color = Color.Gray)
            }

            // PIN & Vehicle info
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = Color.White,
                shadowElevation = 4.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Co-Rider Safety PIN", fontSize = 12.sp, color = Color.Gray)
                            Text("4 8 1 2", fontSize = 24.sp, fontWeight = FontWeight.Bold, color = ElectricBlue, letterSpacing = 4.sp)
                        }
                        Surface(shape = RoundedCornerShape(8.dp), color = Color(0xFFF1F5F9)) {
                            Text("Share with driver", fontSize = 11.sp, modifier = Modifier.padding(6.dp), color = DeepNavy)
                        }
                    }

                    HorizontalDivider(color = Color.LightGray.copy(alpha = 0.3f))

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("🚕", fontSize = 28.sp)
                        Column {
                            Text("MH12 AB 3421 • White Ertiga", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = DeepNavy)
                            Text("Driver: Ramesh G. • Arranged via Uber", fontSize = 12.sp, color = Color.Gray)
                        }
                    }
                }
            }

            // Live progress indicator
            Surface(shape = RoundedCornerShape(16.dp), color = Color.White, shadowElevation = 2.dp) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Trip Route Milestones", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = DeepNavy)
                    Text("✓ 09:12 AM — Picked up at Wakad Bridge", fontSize = 12.sp, color = SavingsGreen)
                    Text("🟡 Next — Dropping co-rider at Shivaji Chowk (~4 min)", fontSize = 12.sp, color = Color(0xFFD97706))
                    Text("⚪ 09:30 AM — Dropping you at Hinjewadi Phase 1", fontSize = 12.sp, color = Color.Gray)
                }
            }

            // Actions: SOS + Complete Trip
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(
                    onClick = { showSosDialog = true },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626))
                ) {
                    Text("🚨 Emergency SOS", fontWeight = FontWeight.Bold, color = Color.White)
                }

                Button(
                    onClick = { onNavigateToFareSummary(groupId) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue)
                ) {
                    Text("Destination Reached • Split Fare", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                }
            }
        }

        if (showSosDialog) {
            AlertDialog(
                onDismissRequest = { showSosDialog = false },
                title = { Text("🚨 Trigger Emergency SOS?") },
                text = { Text("This will instantly alert your trusted emergency contacts and local helplines with your current live GPS coordinates.") },
                confirmButton = {
                    Button(
                        onClick = { showSosDialog = false },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626))
                    ) {
                        Text("Confirm SOS Alert")
                    }
                },
                dismissButton = {
                    TextButton(onClick = { showSosDialog = false }) {
                        Text("Cancel")
                    }
                }
            )
        }
    }
}
