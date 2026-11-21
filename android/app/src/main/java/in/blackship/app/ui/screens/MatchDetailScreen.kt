package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.components.MatchScoreBadge
import in.blackship.app.ui.components.SavingsChip
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MatchDetailScreen(
    matchId: String,
    onNavigateBack: () -> Unit,
    onNavigateToGroupChat: (String) -> Unit
) {
    var isRequestSent by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Match Analysis", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Profile & Score Card
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = Color.White,
                shadowElevation = 4.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Surface(shape = CircleShape, color = ElectricBlue.copy(alpha = 0.15f), modifier = Modifier.size(52.dp)) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text("R", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = ElectricBlue)
                                }
                            }
                            Column {
                                Text("Rahul Sharma", fontWeight = FontWeight.Bold, fontSize = 17.sp, color = DeepNavy)
                                Text("Tech Lead • Hinjewadi Phase 1", fontSize = 12.sp, color = Color.Gray)
                                Text("★ 4.9 (42 completed commutes)", fontSize = 12.sp, color = SavingsGreen, fontWeight = FontWeight.Medium)
                            }
                        }
                        MatchScoreBadge(score = 91f)
                    }

                    HorizontalDivider(color = Color.LightGray.copy(alpha = 0.3f))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Surface(shape = RoundedCornerShape(8.dp), color = Color(0xFFF1F5F9)) {
                            Text("✓ Phone Verified", fontSize = 11.sp, modifier = Modifier.padding(6.dp), color = DeepNavy)
                        }
                        Surface(shape = RoundedCornerShape(8.dp), color = Color(0xFFF1F5F9)) {
                            Text("✓ Work Email", fontSize = 11.sp, modifier = Modifier.padding(6.dp), color = DeepNavy)
                        }
                        Surface(shape = RoundedCornerShape(8.dp), color = Color(0xFFF1F5F9)) {
                            Text("✓ Govt ID", fontSize = 11.sp, modifier = Modifier.padding(6.dp), color = DeepNavy)
                        }
                    }
                }
            }

            // Route Overlap & Compatibility Factors
            Text("5-Factor Algorithm Breakdown", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = DeepNavy)

            Surface(shape = RoundedCornerShape(16.dp), color = Color.White, shadowElevation = 2.dp) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    FactorRow("Route Overlap", "85% shared corridor (6.4 km)", 85)
                    FactorRow("Pickup Proximity", "300m walk to common stop", 95)
                    FactorRow("Destination Proximity", "400m walk at destination", 90)
                    FactorRow("Departure Timing", "Leaves 09:20 AM (5 min gap)", 92)
                    FactorRow("Fare Savings", "Save ₹145 vs booking solo cab", 88)
                }
            }

            // Fare Calculation
            Surface(shape = RoundedCornerShape(16.dp), color = SavingsGreen.copy(alpha = 0.08f)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Transparent Cost Estimate", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = DeepNavy)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Individual Solo Booking:", fontSize = 13.sp, color = Color.Gray)
                        Text("₹240", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Your Shared Share:", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = DeepNavy)
                        Text("₹95", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = SavingsGreen)
                    }
                }
            }

            Spacer(modifier = Modifier.weight(1f, fill = false))

            Button(
                onClick = {
                    isRequestSent = true
                    onNavigateToGroupChat("demo_group_${matchId}")
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue)
            ) {
                Text(
                    text = if (isRequestSent) "Connected! Opening Chat..." else "Coordinate & Join Ride",
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp
                )
            }
        }
    }
}

@Composable
private fun FactorRow(title: String, detail: String, percent: Int) {
    Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(title, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            Text("$percent%", fontSize = 12.sp, color = ElectricBlue, fontWeight = FontWeight.Bold)
        }
        Text(detail, fontSize = 11.sp, color = Color.Gray)
        LinearProgressIndicator(
            progress = { percent / 100f },
            modifier = Modifier
                .fillMaxWidth()
                .height(4.dp),
            color = ElectricBlue,
            trackColor = Color(0xFFE2E8F0)
        )
    }
}
