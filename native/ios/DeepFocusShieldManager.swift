import Foundation
import FamilyControls
import ManagedSettings
import DeviceActivity
import UserNotifications

// Native iOS App Blocking & Background Session Manager
// Requires com.apple.developer.family-controls entitlement.

@MainActor
final class DeepFocusShieldManager: ObservableObject {
    @Published var selection = FamilyActivitySelection()
    @Published var isAuthorized = false
    @Published var isDeepFocusActive = false
    @Published var sessionEndDate: Date?

    private let store = ManagedSettingsStore()
    private let center = DeviceActivityCenter()
    private let activityName = DeviceActivityName("minimalfocus.deepfocus")

    func requestAuthorization() async {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
            isAuthorized = AuthorizationCenter.shared.authorizationStatus == .approved
        } catch {
            isAuthorized = false
        }
    }

    func startDeepFocus(durationMinutes: Int) {
        guard isAuthorized else { return }

        store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
        store.shield.applicationCategories = selection.categoryTokens.isEmpty
            ? nil
            : .specific(selection.categoryTokens)

        let now = Date()
        let end = Calendar.current.date(byAdding: .minute, value: durationMinutes, to: now) ?? now
        sessionEndDate = end
        isDeepFocusActive = true

        let startComponents = Calendar.current.dateComponents([.hour, .minute, .second], from: now)
        let endComponents = Calendar.current.dateComponents([.hour, .minute, .second], from: end)
        let schedule = DeviceActivitySchedule(
            intervalStart: startComponents,
            intervalEnd: endComponents,
            repeats: false
        )

        try? center.startMonitoring(activityName, during: schedule)
        scheduleCompletionNotification(at: end, durationMinutes: durationMinutes)
    }

    func endDeepFocus() {
        store.clearAllSettings()
        center.stopMonitoring([activityName])
        isDeepFocusActive = false
        sessionEndDate = nil
    }

    private func scheduleCompletionNotification(at date: Date, durationMinutes: Int) {
        let content = UNMutableNotificationContent()
        content.title = "Deep Focus Complete"
        content.body = "You completed a \(durationMinutes)-minute distraction-free session."
        content.sound = .default

        let trigger = UNTimeIntervalNotificationTrigger(
            timeInterval: max(1, date.timeIntervalSinceNow),
            repeats: false
        )
        let request = UNNotificationRequest(
            identifier: "minimalfocus.session.complete",
            content: content,
            trigger: trigger
        )
        UNUserNotificationCenter.current().add(request)
    }
}
