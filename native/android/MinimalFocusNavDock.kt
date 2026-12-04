package com.minimalfocus.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

enum class FocusDestination(val label: String, val icon: ImageVector) {
    Focus("Focus", Icons.Outlined.Timer),
    Streaks("Streaks", Icons.Outlined.LocalFireDepartment),
    Rankings("Rankings", Icons.Outlined.EmojiEvents),
    Settings("Settings", Icons.Outlined.Settings)
}

@Composable
fun FloatingCapsuleBottomBar(
    current: FocusDestination,
    onSelect: (FocusDestination) -> Unit,
    onDeepFocusClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically
    ) {
        // Frosted pill dock matching design reference
        Row(
            modifier = Modifier
                .shadow(elevation = 16.dp, shape = CircleShape, spotColor = Color.Black.copy(alpha = 0.12f))
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.92f))
                .border(1.dp, Color(0xFFE5E7EB), CircleShape)
                .padding(horizontal = 8.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            FocusDestination.entries.forEach { dest ->
                val isSelected = dest == current
                Row(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(if (isSelected) Color(0xFFF1F5F9) else Color.Transparent)
                        .clickable { onSelect(dest) }
                        .padding(horizontal = if (isSelected) 14.dp else 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = dest.icon,
                        contentDescription = dest.label,
                        tint = if (isSelected) Color(0xFF17191C) else Color(0xFF64748B),
                        modifier = Modifier.size(20.dp)
                    )
                    AnimatedVisibility(visible = isSelected) {
                        Text(
                            text = dest.label,
                            color = Color(0xFF17191C),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.width(12.dp))

        // Adjacent circular vibrant blue action button
        Box(
            modifier = Modifier
                .size(52.dp)
                .shadow(elevation = 14.dp, shape = CircleShape, spotColor = Color(0xFF1D6BFF))
                .clip(CircleShape)
                .background(
                    Brush.linearGradient(
                        colors = listOf(Color(0xFF2B7CFF), Color(0xFF165DFC))
                    )
                )
                .clickable(onClick = onDeepFocusClick),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Outlined.Shield,
                contentDescription = "Start Deep Focus",
                tint = Color.White,
                modifier = Modifier.size(22.dp)
            )
        }
    }
}
