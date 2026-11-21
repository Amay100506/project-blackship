package in.blackship.app.ui.screens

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
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

data class CommuterJoinRequest(
    val id: String,
    val name: String,
    val rating: Float,
    val pickupAddress: String,
    val dropoffAddress: String,
    val status: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RequestsScreen(
    groupId: String,
    onNavigateBack: () -> Unit
) {
    val requests = remember {
        mutableStateListOf(
            CommuterJoinRequest("req_1", "Sneha Joshi", 4.9f, "Wakad Bridge", "Hinjewadi Phase 2", "Pending"),
            CommuterJoinRequest("req_2", "Vikram More", 4.7f, "Bhumkar Chowk", "Hinjewadi Phase 1", "Pending")
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Join Requests", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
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
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            items(requests) { req ->
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    shadowElevation = 3.dp
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Surface(shape = CircleShape, color = ElectricBlue.copy(alpha = 0.15f), modifier = Modifier.size(40.dp)) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text(req.name.first().toString(), fontWeight = FontWeight.Bold, color = ElectricBlue)
                                }
                            }
                            Column {
                                Text(req.name, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = DeepNavy)
                                Text("★ ${req.rating} • Verified Commuter", fontSize = 12.sp, color = SavingsGreen)
                            }
                        }

                        Text("Pickup: ${req.pickupAddress}", fontSize = 12.sp, color = Color.Gray)
                        Text("Dropoff: ${req.dropoffAddress}", fontSize = 12.sp, color = Color.Gray)

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(
                                onClick = { requests.remove(req) },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            ) {
                                Text("Decline")
                            }

                            Button(
                                onClick = { requests.remove(req) },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue)
                            ) {
                                Text("Accept")
                            }
                        }
                    }
                }
            }
        }
    }
}
