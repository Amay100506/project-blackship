package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import in.blackship.app.ui.components.RideRadarPulse
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

@Composable
fun HomeScreen(
    onNavigateToCreateRide: () -> Unit,
    onNavigateToDiscover: (String) -> Unit,
    onNavigateToGroupChat: (String) -> Unit,
    onNavigateToProfile: () -> Unit,
    onNavigateToSavings: () -> Unit
) {
    var isRideRadarActive by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFF1F5F9))
    ) {
        // Map placeholder simulation with stylized road grid
        Column(
            modifier = Modifier.fillMaxSize(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            if (isRideRadarActive) {
                RideRadarPulse(size = 200.dp)
                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = "Scanning Hinjewadi-Wakad corridor...",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = ElectricBlue
                )
                Text(
                    text = "Matching route overlap & departure windows",
                    fontSize = 12.sp,
                    color = Color.Gray
                )
            } else {
                Text(
                    text = "🗺️",
                    fontSize = 64.sp
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Pune Commute Radar",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = DeepNavy
                )
                Text(
                    text = "Tap below to create or find a shared journey",
                    fontSize = 13.sp,
                    color = Color.Gray
                )
            }
        }

        // Top App Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = DeepNavy,
                shadowElevation = 4.dp
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text("📍", fontSize = 14.sp)
                    Text(
                        text = "Pune Corridor",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Surface(
                    shape = CircleShape,
                    color = SavingsGreen.copy(alpha = 0.15f),
                    modifier = Modifier
                        .size(42.dp)
                        .clickable { onNavigateToSavings() }
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text("💰", fontSize = 18.sp)
                    }
                }

                Surface(
                    shape = CircleShape,
                    color = Color.White,
                    shadowElevation = 2.dp,
                    modifier = Modifier
                        .size(42.dp)
                        .clickable { onNavigateToProfile() }
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Default.Person, contentDescription = "Profile", tint = DeepNavy)
                    }
                }
            }
        }

        // Bottom Action Sheet
        Surface(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(16.dp),
            shape = RoundedCornerShape(24.dp),
            color = Color.White,
            shadowElevation = 12.dp
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "Daily Commute",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = DeepNavy
                        )
                        Text(
                            text = "Split fuel & fares with verified peers",
                            fontSize = 12.sp,
                            color = Color.Gray
                        )
                    }

                    Switch(
                        checked = isRideRadarActive,
                        onCheckedChange = { isRideRadarActive = it },
                        colors = SwitchDefaults.colors(checkedThumbColor = ElectricBlue)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Button(
                        onClick = onNavigateToCreateRide,
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Create Ride", fontWeight = FontWeight.Bold)
                    }

                    OutlinedButton(
                        onClick = {
                            // Demo: navigate to discover with dummy journey ID
                            onNavigateToDiscover("demo_journey_pune")
                        },
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Find Rides", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
