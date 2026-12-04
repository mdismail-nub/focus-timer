package com.minimalfocus.app.blocker

import android.accessibilityservice.AccessibilityService
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.CountDownTimer
import android.os.IBinder
import android.view.accessibility.AccessibilityEvent
import androidx.core.app.NotificationCompat

// Native Android App Blocker (AccessibilityService) + Foreground Timer Service

object DeepFocusSessionStore {
    @Volatile var isActive: Boolean = false
    @Volatile var blockedPackages: Set<String> = emptySet()
    @Volatile var remainingSeconds: Long = 0L
}

class AppBlockerAccessibilityService : AccessibilityService() {

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (!DeepFocusSessionStore.isActive || event == null) return
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            val packageName = event.packageName?.toString() ?: return
            if (DeepFocusSessionStore.blockedPackages.contains(packageName)) {
                val shieldIntent = Intent(this, FocusShieldOverlayActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    putExtra("blocked_package", packageName)
                }
                startActivity(shieldIntent)
            }
        }
    }

    override fun onInterrupt() {
        // Required override
    }
}

class FocusForegroundTimerService : Service() {
    private var timer: CountDownTimer? = null
    private val channelId = "minimal_focus_timer_channel"

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val durationMinutes = intent?.getIntExtra("duration_minutes", 25) ?: 25
        val blocked = intent?.getStringArrayListExtra("blocked_packages")?.toSet() ?: emptySet()

        DeepFocusSessionStore.blockedPackages = blocked
        DeepFocusSessionStore.isActive = blocked.isNotEmpty()
        createChannel()

        startForeground(1001, buildNotification("Focus session active — $durationMinutes min"))

        timer?.cancel()
        timer = object : CountDownTimer(durationMinutes * 60_000L, 1_000L) {
            override fun onTick(millisUntilFinished: Long) {
                DeepFocusSessionStore.remainingSeconds = millisUntilFinished / 1000L
            }

            override fun onFinish() {
                DeepFocusSessionStore.isActive = false
                DeepFocusSessionStore.remainingSeconds = 0L
                notifyCompletion(durationMinutes)
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
        }.start()

        return START_STICKY
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Minimal Focus Timer",
                NotificationManager.IMPORTANCE_LOW
            )
            val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            mgr.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(text: String): Notification {
        return NotificationCompat.Builder(this, channelId)
            .setContentTitle("Minimal Focus")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setOngoing(true)
            .build()
    }

    private fun notifyCompletion(minutes: Int) {
        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val done = NotificationCompat.Builder(this, channelId)
            .setContentTitle("Session Complete")
            .setContentText("Great work — you focused for $minutes minutes.")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .build()
        mgr.notify(1002, done)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        timer?.cancel()
        DeepFocusSessionStore.isActive = false
        super.onDestroy()
    }
}
