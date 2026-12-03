package com.meyyurai.app.ui.components

import android.location.Location
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Sms
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.meyyurai.app.ui.theme.MeyyuraiEmergency
import com.meyyurai.app.ui.theme.MeyyuraiTeal
import com.meyyurai.app.util.NativeBridge

private data class QuickHelpline(
    val number: String,
    val label: String,
    val description: String,
)

private val QUICK_HELPLINES = listOf(
    QuickHelpline("112", "Emergency Police / ERSS", "Immediate danger, violence, or rescue"),
    QuickHelpline("108", "Ambulance (Medical)", "Medical crisis requiring ambulance"),
    QuickHelpline("181", "Women Helpline", "Domestic violence & harassment support"),
    QuickHelpline("1098", "Child Helpline", "Child safety, abuse, or abandoned child"),
    QuickHelpline("1930", "Cyber Crime Fraud", "Unauthorized online financial fraud"),
    QuickHelpline("1962", "Animal Rescue Vet", "Injured animals & veterinary emergencies"),
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EmergencyQuickSheet(
    onDismiss: () -> Unit,
    onRequestLocationPermission: () -> Unit,
) {
    val context = LocalContext.current
    var location by remember { mutableStateOf<Location?>(NativeBridge.readBestLocation(context)) }

    val mapsLink = location?.let {
        "https://maps.google.com/?q=${"%.5f".format(it.latitude)},${"%.5f".format(it.longitude)}"
    }
    val emergencyText = buildString {
        append("MEYYURAI EMERGENCY SOS ALERT\n")
        append("I need immediate help.")
        if (mapsLink != null) {
            append("\nLive Location: $mapsLink")
        }
        append("\nIf unreachable, please contact 112.")
    }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    imageVector = Icons.Default.Warning,
                    contentDescription = null,
                    tint = MeyyuraiEmergency,
                )
                Column {
                    Text(
                        text = "Quick Emergency SOS (Offline-Ready)",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Verified India emergency numbers — works directly from your phone dialer.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            // Verified Helpline Buttons
            QUICK_HELPLINES.chunked(2).forEach { pair ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    pair.forEach { helpline ->
                        Button(
                            onClick = { NativeBridge.openDialer(context, helpline.number) },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (helpline.number == "112") MeyyuraiEmergency else MeyyuraiTeal,
                            ),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(Icons.Default.Call, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Column {
                                Text(
                                    text = "Call ${helpline.number}",
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.labelLarge,
                                )
                                Text(
                                    text = helpline.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    maxLines = 1,
                                )
                            }
                        }
                    }
                }
            }

            // GPS + Live Location Sharing
            Surface(
                color = Color(0xFFF1F5F9),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(
                                Icons.Default.LocationOn,
                                contentDescription = null,
                                tint = MeyyuraiTeal,
                            )
                            Text(
                                text = location?.let {
                                    "GPS: ${"%.4f".format(it.latitude)}, ${"%.4f".format(it.longitude)}"
                                } ?: "GPS location not granted yet",
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }

                        OutlinedButton(
                            onClick = {
                                onRequestLocationPermission()
                                location = NativeBridge.readBestLocation(context)
                            },
                            shape = RoundedCornerShape(10.dp),
                        ) {
                            Text("Refresh GPS", style = MaterialTheme.typography.labelSmall)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        OutlinedButton(
                            onClick = { NativeBridge.sendSmsIntent(context, "", emergencyText) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(Icons.Default.Sms, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Text("SMS Alert")
                        }
                        Button(
                            onClick = { NativeBridge.sharePlainText(context, emergencyText) },
                            colors = ButtonDefaults.buttonColors(containerColor = MeyyuraiTeal),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(Icons.Default.Share, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Text("Share Location")
                        }
                    }
                }
            }

            Spacer(Modifier.height(16.dp))
        }
    }
}
