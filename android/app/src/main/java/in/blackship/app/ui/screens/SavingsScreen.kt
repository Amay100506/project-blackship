package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

data class TripSavingRecord(
    val route: String,
    val date: String,
    val savedAmount: Float,
    val vehicle: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SavingsScreen(
    onNavigateBack: () -> Unit
) {
    val history = listOf(
        TripSavingRecord("Wakad ➔ Hinjewadi Phase 1", "Today, 09:30 AM", 145f, "Cab Share"),
        TripSavingRecord("Hinjewadi Phase 1 ➔ Wakad", "Yesterday, 06:45 PM", 120f, "Auto Share"),
        TripSavingRecord("Wakad Bridge ➔ Baner", "20 Nov, 08:50 AM", 80f, "Bike Pool"),
        TripSavingRecord("Baner ➔ Wakad", "19 Nov, 07:15 PM", 95f, "Auto Share")
    )

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Savings Dashboard", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background)
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = SavingsGreen,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text("TOTAL COMMUTE SAVINGS", fontSize = 11.sp, color = Color.White.copy(alpha = 0.8f), letterSpacing = 1.sp)
                        Text("₹3,420", fontSize = 42.sp, fontWeight = FontWeight.Bold, color = Color.White)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text("🌿 ~41 kg CO₂ offset by pooling rides", fontSize = 13.sp, color = Color.White.copy(alpha = 0.95f))
                    }
                }
            }

            item {
                Text("Recent Commute Savings", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = DeepNavy)
            }

            items(history) { item ->
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White,
                    shadowElevation = 2.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(item.route, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = DeepNavy)
                            Text("${item.date} • ${item.vehicle}", fontSize = 12.sp, color = Color.Gray)
                        }

                        Surface(shape = RoundedCornerShape(8.dp), color = SavingsGreen.copy(alpha = 0.12f)) {
                            Text(
                                text = "+₹${item.savedAmount.toInt()}",
                                color = SavingsGreen,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}
