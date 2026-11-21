package in.blackship.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Settings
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    onNavigateBack: () -> Unit,
    onNavigateToSettings: () -> Unit,
    onNavigateToSavings: () -> Unit
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Commuter Profile", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = onNavigateToSettings) {
                        Icon(Icons.Default.Settings, contentDescription = "Settings")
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
            // Profile Header
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = Color.White,
                shadowElevation = 3.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Surface(shape = CircleShape, color = ElectricBlue.copy(alpha = 0.15f), modifier = Modifier.size(72.dp)) {
                        Box(contentAlignment = Alignment.Center) {
                            Text("A", fontSize = 28.sp, fontWeight = FontWeight.Bold, color = ElectricBlue)
                        }
                    }

                    Text("Amay Deshmukh", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = DeepNavy)
                    Text("+91 98765 43210 • Hinjewadi Tech Park", fontSize = 13.sp, color = Color.Gray)

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Surface(shape = RoundedCornerShape(8.dp), color = SavingsGreen.copy(alpha = 0.12f)) {
                            Text("★ 4.95 Rating", fontSize = 12.sp, color = SavingsGreen, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                        }
                        Surface(shape = RoundedCornerShape(8.dp), color = ElectricBlue.copy(alpha = 0.12f)) {
                            Text("✓ Govt ID Verified", fontSize = 12.sp, color = ElectricBlue, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                        }
                    }
                }
            }

            // Stats grid
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    shadowElevation = 2.dp,
                    modifier = Modifier.weight(1f)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Trips Shared", fontSize = 12.sp, color = Color.Gray)
                        Text("38", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = DeepNavy)
                        Text("corridor journeys", fontSize = 11.sp, color = Color.Gray)
                    }
                }

                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    shadowElevation = 2.dp,
                    modifier = Modifier.weight(1f)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Money Saved", fontSize = 12.sp, color = Color.Gray)
                        Text("₹3,420", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = SavingsGreen)
                        Text("vs solo rides", fontSize = 11.sp, color = Color.Gray)
                    }
                }
            }

            // Trust & Safety Badges
            Text("Trust & Verification Status", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = DeepNavy)

            Surface(shape = RoundedCornerShape(16.dp), color = Color.White, shadowElevation = 2.dp) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    VerificationItem("📱 Mobile OTP Verified", "Verified on +91 98765 43210", true)
                    VerificationItem("🏢 Corporate Email", "Verified at tech company domain", true)
                    VerificationItem("🪪 Government ID Check", "DigiLocker compliant check", true)
                    VerificationItem("🚨 2 Trusted Emergency Contacts", "Configured for SOS alerts", true)
                }
            }
        }
    }
}

@Composable
private fun VerificationItem(title: String, subtitle: String, isVerified: Boolean) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column {
            Text(title, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = DeepNavy)
            Text(subtitle, fontSize = 11.sp, color = Color.Gray)
        }
        Text(if (isVerified) "Verified ✓" else "Pending", fontSize = 11.sp, color = if (isVerified) SavingsGreen else Color.Gray, fontWeight = FontWeight.Bold)
    }
}
