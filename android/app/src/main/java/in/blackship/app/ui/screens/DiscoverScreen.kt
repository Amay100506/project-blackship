package in.blackship.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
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

data class CommuteMatchItem(
    val id: String,
    val commuterName: String,
    val rating: Float,
    val vehicleType: String,
    val pickupDistanceKm: Float,
    val destinationDistanceKm: Float,
    val departureTime: String,
    val detourMinutes: Float,
    val savingsInr: Float,
    val matchScore: Float,
    val verifiedBadge: Boolean
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiscoverScreen(
    journeyId: String,
    onNavigateBack: () -> Unit,
    onNavigateToMatchDetail: (String) -> Unit
) {
    val matches = remember {
        listOf(
            CommuteMatchItem(
                id = "match_1",
                commuterName = "Rahul Sharma",
                rating = 4.9f,
                vehicleType = "Cab Share",
                pickupDistanceKm = 0.3f,
                destinationDistanceKm = 0.4f,
                departureTime = "09:20 AM",
                detourMinutes = 3.5f,
                savingsInr = 145f,
                matchScore = 91f,
                verifiedBadge = true
            ),
            CommuteMatchItem(
                id = "match_2",
                commuterName = "Pooja Kulkarni",
                rating = 4.8f,
                vehicleType = "Auto Share",
                pickupDistanceKm = 0.6f,
                destinationDistanceKm = 0.8f,
                departureTime = "09:25 AM",
                detourMinutes = 5.0f,
                savingsInr = 85f,
                matchScore = 84f,
                verifiedBadge = true
            ),
            CommuteMatchItem(
                id = "match_3",
                commuterName = "Amit Patil",
                rating = 4.7f,
                vehicleType = "Bike / Scooter",
                pickupDistanceKm = 0.2f,
                destinationDistanceKm = 1.1f,
                departureTime = "09:15 AM",
                detourMinutes = 4.2f,
                savingsInr = 60f,
                matchScore = 76f,
                verifiedBadge = false
            )
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Compatible Commuters", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Text("${matches.size} matches on Hinjewadi corridor", fontSize = 11.sp, color = Color.Gray)
                    }
                },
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
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            items(matches) { match ->
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = Color.White,
                    shadowElevation = 3.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onNavigateToMatchDetail(match.id) }
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Surface(
                                    shape = CircleShape,
                                    color = ElectricBlue.copy(alpha = 0.15f),
                                    modifier = Modifier.size(42.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(
                                            text = match.commuterName.first().toString(),
                                            fontWeight = FontWeight.Bold,
                                            color = ElectricBlue,
                                            fontSize = 18.sp
                                        )
                                    }
                                }

                                Column {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(match.commuterName, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = DeepNavy)
                                        if (match.verifiedBadge) {
                                            Text("✓", color = ElectricBlue, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        }
                                    }
                                    Text("★ ${match.rating} • ${match.vehicleType}", fontSize = 12.sp, color = Color.Gray)
                                }
                            }

                            MatchScoreBadge(score = match.matchScore)
                        }

                        HorizontalDivider(color = Color.LightGray.copy(alpha = 0.3f))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text("Departure: ${match.departureTime}", fontSize = 12.sp, fontWeight = FontWeight.Medium)
                                Text("Pickup: ~${(match.pickupDistanceKm * 1000).toInt()}m • Detour: +${match.detourMinutes.toInt()} min", fontSize = 12.sp, color = Color.Gray)
                            }

                            SavingsChip(amountInr = match.savingsInr)
                        }
                    }
                }
            }
        }
    }
}
