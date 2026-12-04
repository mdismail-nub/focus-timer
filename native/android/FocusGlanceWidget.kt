package com.minimalfocus.app.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.*
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

// Native Android Jetpack Glance Home-Screen Widget

class FocusGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val prefs = context.getSharedPreferences("minimal_focus_prefs", Context.MODE_PRIVATE)
        val todayMinutes = prefs.getInt("today_minutes", 50)
        val dailyGoal = prefs.getInt("daily_goal", 120)
        val streak = prefs.getInt("current_streak", 4)

        provideContent {
            FocusWidgetContent(todayMinutes, dailyGoal, streak)
        }
    }
}

@Composable
private fun FocusWidgetContent(todayMinutes: Int, dailyGoal: Int, streak: Int) {
    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(Color(0xFFBCE2FA))
            .padding(16.dp)
            .clickable(actionStartActivity(com.minimalfocus.app.MainActivity::class.java)),
        verticalAlignment = Alignment.Vertical.CenterVertically
    ) {
        Row(
            modifier = GlanceModifier.fillMaxWidth(),
            horizontalAlignment = Alignment.Horizontal.Start
        ) {
            Text(
                text = "Minimal Focus",
                style = TextStyle(
                    color = ColorProvider(Color(0xFF17191C)),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            )
            Spacer(modifier = GlanceModifier.defaultWeight())
            Text(
                text = "${streak}d streak",
                style = TextStyle(
                    color = ColorProvider(Color(0xFF17191C)),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold
                )
            )
        }
        Spacer(modifier = GlanceModifier.height(10.dp))
        Text(
            text = "$todayMinutes / $dailyGoal min",
            style = TextStyle(
                color = ColorProvider(Color(0xFF17191C)),
                fontSize = 22.sp,
                fontWeight = FontWeight.Bold
            )
        )
    }
}

class FocusGlanceWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = FocusGlanceWidget()
}
