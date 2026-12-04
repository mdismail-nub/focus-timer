import SwiftUI

// Minimal Focus — Native iOS SwiftUI Shell & Floating Capsule Navigation
// Matches uploaded onboarding & floating frosted-glass capsule dock references.

enum FocusTab: String, CaseIterable {
    case focus = "Focus"
    case streaks = "Streaks"
    case rankings = "Rankings"
    case settings = "Settings"

    var systemImage: String {
        switch self {
        case .focus: return "timer"
        case .streaks: return "flame"
        case .rankings: return "trophy"
        case .settings: return "gearshape"
        }
    }
}

struct MinimalFocusRootView: View {
    @State private var selectedTab: FocusTab = .focus
    @State private var showDeepFocusSheet = false
    @Namespace private var pillNamespace

    var body: some View {
        ZStack(alignment: .bottom) {
            Group {
                switch selectedTab {
                case .focus: FocusTimerScreen()
                case .streaks: StreaksHeatmapScreen()
                case .rankings: LeaderboardScreen()
                case .settings: SettingsScreen()
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            FloatingCapsuleDock(
                selectedTab: $selectedTab,
                namespace: pillNamespace,
                onDeepFocusTap: { showDeepFocusSheet = true }
            )
            .padding(.horizontal, 20)
            .padding(.bottom, 12)
        }
        .sheet(isPresented: $showDeepFocusSheet) {
            DeepFocusSetupView()
        }
    }
}

struct FloatingCapsuleDock: View {
    @Binding var selectedTab: FocusTab
    var namespace: Namespace.ID
    var onDeepFocusTap: () -> Void

    var body: some View {
        HStack(spacing: 12) {
            HStack(spacing: 4) {
                ForEach(FocusTab.allCases, id: \.self) { tab in
                    Button {
                        withAnimation(.spring(response: 0.28, dampingFraction: 0.82)) {
                            selectedTab = tab
                        }
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: tab.systemImage)
                                .font(.system(size: 16, weight: .semibold))
                            if selectedTab == tab {
                                Text(tab.rawValue)
                                    .font(.system(size: 13, weight: .semibold))
                                    .lineLimit(1)
                            }
                        }
                        .foregroundStyle(selectedTab == tab ? Color(hex: 0x17191C) : Color.secondary)
                        .padding(.horizontal, selectedTab == tab ? 14 : 12)
                        .padding(.vertical, 10)
                        .background {
                            if selectedTab == tab {
                                Capsule()
                                    .fill(Color.black.opacity(0.06))
                                    .matchedGeometryEffect(id: "ACTIVE_TAB", in: namespace)
                            }
                        }
                    }
                    .accessibilityLabel(tab.rawValue)
                }
            }
            .padding(6)
            .background(.ultraThinMaterial, in: Capsule())
            .overlay(
                Capsule()
                    .strokeBorder(Color.white.opacity(0.75), lineWidth: 1)
            )
            .shadow(color: .black.opacity(0.08), radius: 18, y: 8)

            Button(action: onDeepFocusTap) {
                Image(systemName: "shield.lefthalf.filled")
                    .font(.system(size: 19, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 52, height: 52)
                    .background(
                        LinearGradient(
                            colors: [Color(hex: 0x2B7CFF), Color(hex: 0x165DFC)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        in: Circle()
                    )
                    .shadow(color: Color(hex: 0x1D6BFF).opacity(0.32), radius: 12, y: 6)
            }
            .accessibilityLabel("Start Deep Focus")
        }
    }
}

struct OnboardingWelcomeView: View {
    var onGetStarted: () -> Void
    var onLogIn: () -> Void

    var body: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: 34, style: .continuous)
                    .fill(Color(hex: 0xBCE2FA))
                    .frame(height: 360)

                VStack(alignment: .leading, spacing: 10) {
                    Text("It's easy to\nachieve your\ngoals")
                        .font(.system(size: 32, weight: .bold))
                        .foregroundStyle(Color(hex: 0x17191C))
                    Text("with Minimal Focus")
                        .font(.system(size: 16, weight: .medium))
                        .foregroundStyle(Color(hex: 0x17191C).opacity(0.78))
                }
                .padding(28)
            }
            .padding(.horizontal, 20)
            .padding(.top, 24)

            Spacer()

            VStack(spacing: 14) {
                Button(action: onGetStarted) {
                    Text("Get Started")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .frame(height: 54)
                        .background(Color(hex: 0x17191C), in: Capsule())
                }
                Button("Log In", action: onLogIn)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color(hex: 0x17191C))
            }
            .padding(24)
            .background(Color(hex: 0xD7EEFD))
        }
        .background(Color.white.ignoresSafeArea())
    }
}

extension Color {
    init(hex: UInt, alpha: Double = 1) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255,
            opacity: alpha
        )
    }
}
