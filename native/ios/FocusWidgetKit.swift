import WidgetKit
import SwiftUI
import ActivityKit

// Native iOS Home-Screen Widgets & Live Activity (Dynamic Island)

struct FocusEntry: TimelineEntry {
    let date: Date
    let todayMinutes: Int
    let dailyGoalMinutes: Int
    let currentStreak: Int
    let isTimerRunning: Bool
    let endDate: Date?
}

struct FocusTimelineProvider: TimelineProvider {
    private let sharedDefaults = UserDefaults(suiteName: "group.com.minimalfocus.app")

    func placeholder(in context: Context) -> FocusEntry {
        FocusEntry(date: .now, todayMinutes: 75, dailyGoalMinutes: 120, currentStreak: 7, isTimerRunning: false, endDate: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (FocusEntry) -> Void) {
        completion(loadEntry())
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<FocusEntry>) -> Void) {
        let entry = loadEntry()
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: .now) ?? .now
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }

    private func loadEntry() -> FocusEntry {
        let today = sharedDefaults?.integer(forKey: "todayMinutes") ?? 0
        let goal = sharedDefaults?.integer(forKey: "dailyGoalMinutes") ?? 120
        let streak = sharedDefaults?.integer(forKey: "currentStreak") ?? 0
        return FocusEntry(
            date: .now,
            todayMinutes: today,
            dailyGoalMinutes: max(1, goal),
            currentStreak: streak,
            isTimerRunning: false,
            endDate: nil
        )
    }
}

struct FocusStreakWidgetView: View {
    var entry: FocusEntry

    private var progress: Double {
        min(1.0, Double(entry.todayMinutes) / Double(entry.dailyGoalMinutes))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Minimal Focus")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Spacer()
                Label("\(entry.currentStreak)d", systemImage: "flame.fill")
                    .font(.caption.bold())
                    .foregroundStyle(Color(red: 0.09, green: 0.10, blue: 0.11))
            }

            Spacer()

            ZStack(alignment: .leading) {
                Capsule().fill(Color.black.opacity(0.08)).frame(height: 8)
                Capsule()
                    .fill(Color(red: 0.11, green: 0.42, blue: 1.0))
                    .frame(width: max(12, 120 * progress), height: 8)
            }

            Text("\(entry.todayMinutes) / \(entry.dailyGoalMinutes) min")
                .font(.headline.monospacedDigit())
        }
        .padding()
        .containerBackground(Color(red: 0.74, green: 0.89, blue: 0.98), for: .widget)
    }
}

struct FocusLiveAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var remainingSeconds: Int
        var isDeepFocus: Bool
    }
    var sessionTitle: String
}
