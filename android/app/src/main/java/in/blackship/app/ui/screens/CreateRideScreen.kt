package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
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
import in.blackship.app.ui.components.VehicleCategory
import in.blackship.app.ui.components.VehicleChip
import in.blackship.app.ui.theme.DeepNavy
import in.blackship.app.ui.theme.ElectricBlue
import in.blackship.app.ui.theme.SavingsGreen

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CreateRideScreen(
    onNavigateBack: () -> Unit,
    onRidePublished: (String) -> Unit
) {
    var pickupAddress by remember { mutableStateOf("Wakad Bridge, Pune") }
    var destinationAddress by remember { mutableStateOf("Hinjewadi Phase 1, Pune") }
    var selectedVehicle by remember { mutableStateOf(VehicleCategory.CAB) }
    var seatsAvailable by remember { mutableIntStateOf(2) }
    var departureWindow by remember { mutableStateOf("09:15 AM - 09:30 AM") }
    var isPublishing by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Publish Shared Journey", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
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
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            // Route inputs card
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedTextField(
                        value = pickupAddress,
                        onValueChange = { pickupAddress = it },
                        label = { Text("Pickup Location") },
                        leadingIcon = { Text("🟢") },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    )

                    OutlinedTextField(
                        value = destinationAddress,
                        onValueChange = { destinationAddress = it },
                        label = { Text("Destination") },
                        leadingIcon = { Text("🔴") },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    )
                }
            }

            // Vehicle Category selection
            Text(
                text = "Vehicle Category",
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
                color = DeepNavy
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                VehicleCategory.values().forEach { cat ->
                    VehicleChip(
                        category = cat,
                        isSelected = selectedVehicle == cat,
                        onSelect = { selectedVehicle = cat },
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // Seats & Departure window
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                OutlinedTextField(
                    value = seatsAvailable.toString(),
                    onValueChange = { it.toIntOrNull()?.let { s -> if (s in 1..4) seatsAvailable = s } },
                    label = { Text("Seats") },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp)
                )

                OutlinedTextField(
                    value = departureWindow,
                    onValueChange = { departureWindow = it },
                    label = { Text("Departure Window") },
                    modifier = Modifier.weight(2f),
                    shape = RoundedCornerShape(12.dp)
                )
            }

            // Estimated Cost & Savings Preview
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = SavingsGreen.copy(alpha = 0.10f),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Estimated Solo: ₹240", fontSize = 12.sp, color = Color.Gray)
                        Text(
                            text = "Shared Cost: ~₹95 / person",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = DeepNavy
                        )
                    }

                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = SavingsGreen
                    ) {
                        Text(
                            text = "Save ~60%",
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.weight(1f, fill = false))

            Button(
                onClick = {
                    isPublishing = true
                    onRidePublished("published_journey_${System.currentTimeMillis()}")
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue)
            ) {
                Text(
                    text = if (isPublishing) "Matching..." else "Publish & Find Matches",
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp
                )
            }
        }
    }
}
