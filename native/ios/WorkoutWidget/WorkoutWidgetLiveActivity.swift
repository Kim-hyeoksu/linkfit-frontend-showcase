import ActivityKit
import WidgetKit
import SwiftUI
import AppIntents

// MARK: - App Intents (백그라운드 처리 로직)
@available(iOS 17.0, *)
public struct CompleteSetIntent: LiveActivityIntent {
    public init() {}
    public static var title: LocalizedStringResource = "세트 완료"
    public static var openAppWhenRun: Bool = true // 🚀 버튼 누르면 즉시 앱을 실행합니다.
    
    public func perform() async throws -> some IntentResult {
        let activities = Activity<WorkoutAttributes>.activities
        print("[LiveActivity] 🔘 CompleteSetIntent triggered. Found \(activities.count) activities.")
        
        // 위젯 state는 웹에서 업데이트할 것이므로 여기서는 액션만 기록
        let actionId = "\(Date().timeIntervalSince1970)"
        
        // 💾 앱이 열렸을 때 읽을 수 있도록 기록
        if let defaults = UserDefaults(suiteName: "group.com.kidstone.linkfit.app") {
            defaults.set("COMPLETE", forKey: "lastAction")
            defaults.set(actionId, forKey: "lastActionId")
            defaults.synchronize()
        }
        
        return .result()
    }
}

@available(iOS 17.0, *)
public struct SkipSetIntent: LiveActivityIntent {
    public init() {}
    public static var title: LocalizedStringResource = "휴식 건너뛰기"
    public static var openAppWhenRun: Bool = true // 🚀 버튼 누르면 즉시 앱을 실행합니다.
    
    public func perform() async throws -> some IntentResult {
        let activities = Activity<WorkoutAttributes>.activities
        print("[LiveActivity] 🔘 SkipSetIntent triggered. Found \(activities.count) activities.")
        
        // 위젯 state는 웹에서 업데이트할 것이므로 여기서는 액션만 기록
        let actionId = "\(Date().timeIntervalSince1970)"
        
        // 💾 앱이 열렸을 때 읽을 수 있도록 기록
        if let defaults = UserDefaults(suiteName: "group.com.kidstone.linkfit.app") {
            defaults.set("SKIP", forKey: "lastAction")
            defaults.set(actionId, forKey: "lastActionId")
            defaults.synchronize()
        }
        
        return .result()
    }
}

// MARK: - UI Configuration (배포용 위젯)
struct WorkoutWidgetLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WorkoutAttributes.self) { context in
            WorkoutWidgetView(context: context)
        } dynamicIsland: { context in
             DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading) {
                        Text("SET")
                            .font(WorkoutWidgetView.pretendard("Bold", size: 10))
                            .foregroundColor(WorkoutWidgetView.mainColor)
                        Text("\(context.state.currentSet)")
                            .font(WorkoutWidgetView.pretendard("Black", size: 20))
                    }
                    .padding(.leading, 8)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing) {
                        Text("REPS")
                            .font(WorkoutWidgetView.pretendard("Bold", size: 10))
                            .foregroundColor(WorkoutWidgetView.mainColor)
                        Text("\(context.state.currentReps)")
                            .font(WorkoutWidgetView.pretendard("Black", size: 20))
                            .monospacedDigit()
                    }
                    .padding(.trailing, 8)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 8) {
                        // 타이머 영역
                        Group {
                            if context.state.isResting, let endDate = context.state.restEndDate {
                                HStack(spacing: 6) {
                                    Spacer()
                                    Image(systemName: "timer")
                                        .foregroundColor(WorkoutWidgetView.mainColor)
                                        .font(.system(size: 12, weight: .bold))
                                    
                                    TimerText(endDate: endDate, fontSize: 22)
                                    Spacer()
                                }
                            } else {
                                Text(context.state.exerciseName)
                                    .font(WorkoutWidgetView.pretendard("SemiBold", size: 15))
                                    .foregroundColor(.white.opacity(0.7))
                            }
                        }
                        
                        // 버튼 영역
                        if #available(iOS 17.0, *) {
                            if context.state.isResting {
                                Link(destination: URL(string: "linkfit://action/skip")!) {
                                    Text("건너뛰기")
                                        .font(WorkoutWidgetView.pretendard("Bold", size: 12))
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 20)
                                        .padding(.vertical, 6)
                                        .background(Color.white.opacity(0.15))
                                        .cornerRadius(8)
                                }
                            } else {
                                Link(destination: URL(string: "linkfit://action/complete")!) {
                                    Text("세트 완료")
                                        .font(WorkoutWidgetView.pretendard("Bold", size: 12))
                                        .foregroundColor(.white)
                                        .padding(.horizontal, 20)
                                        .padding(.vertical, 6)
                                        .background(WorkoutWidgetView.mainColor)
                                        .cornerRadius(8)
                                }
                            }
                        }
                    }
                    .padding(.top, 8)
                    .padding(.bottom, 12)
                }
            } compactLeading: {
                HStack(spacing: 4) {
                    Image(systemName: "figure.strengthtraining.functional")
                        .foregroundColor(WorkoutWidgetView.mainColor)
                        .font(.system(size: 10))
                    Text("\(context.state.currentSet)S")
                        .font(WorkoutWidgetView.pretendard("Black", size: 12))
                }
            } compactTrailing: {
                Text("\(context.state.currentReps)R")
                    .font(WorkoutWidgetView.pretendard("Black", size: 12))
                    .foregroundColor(WorkoutWidgetView.mainColor)
            } minimal: {
                Text("\(context.state.currentReps)")
                    .font(WorkoutWidgetView.pretendard("Black", size: 12))
                    .foregroundColor(WorkoutWidgetView.mainColor)
            }
            .keylineTint(WorkoutWidgetView.mainColor)
        }
    }
}

// MARK: - Widget View (실제 레이아웃)
struct WorkoutWidgetView: View {
    let context: ActivityViewContext<WorkoutAttributes>
    
    static let mainColor = Color(red: 14/255, green: 165/255, blue: 233/255)
    static let bgColor = Color(red: 0.05, green: 0.05, blue: 0.06)
    
    static func pretendard(_ weight: String, size: CGFloat) -> Font {
        return .custom("Pretendard-\(weight)", size: size)
    }
    
    var body: some View {
        WorkoutWidgetView_Content(contextState: context.state, contextAttributes: context.attributes, isRealWidget: true)
    }
}

// MARK: - Core Content (디자인 핵심 - 프리뷰와 배포 공유)
struct WorkoutWidgetView_Content: View {
    let contextState: WorkoutAttributes.ContentState
    let contextAttributes: WorkoutAttributes
    var isRealWidget: Bool = false
    
    var body: some View {
        VStack(spacing: 0) {
            // 🏷️ Top Brand Logo Area
            HStack {
                HStack(spacing: 0) {
                    Text("Link")
                        .font(WorkoutWidgetView.pretendard("Black", size: 20))
                        .foregroundColor(WorkoutWidgetView.mainColor)
                    Text("Fit")
                        .font(WorkoutWidgetView.pretendard("Black", size: 20))
                        .foregroundColor(Color(red: 120/255, green: 129/255, blue: 138/255))
                }
                .tracking(-0.8)
                
                Spacer()
                
                Text("sets \(contextState.currentSet)/\(contextState.totalSets)")
                    .font(WorkoutWidgetView.pretendard("Bold", size: 10))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(WorkoutWidgetView.mainColor.opacity(0.12))
                    .foregroundColor(WorkoutWidgetView.mainColor)
                    .cornerRadius(5)
            }
            .padding(.horizontal, 24)
            .padding(.top, 20)
            .padding(.bottom, 8)

            // 🏋️ Exercise Info Area
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(contextState.exerciseName)
                        .font(WorkoutWidgetView.pretendard("Bold", size: 17))
                        .foregroundColor(.white)
                        .lineLimit(1)
                    
                    Text("\(contextState.currentWeight)kg x \(contextState.currentReps)reps")
                        .font(WorkoutWidgetView.pretendard("Medium", size: 12))
                        .foregroundColor(.white.opacity(0.4))
                }
                Spacer()
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 4)
            
            // 📊 진행률 바
            HStack(spacing: 8) {
                GeometryReader { geometry in
                    ZStack(alignment: .leading) {
                        RoundedRectangle(cornerRadius: 2)
                            .fill(Color.white.opacity(0.1))
                            .frame(height: 4)
                        
                        let progress = Double(contextState.planCompletedSets) / Double(max(contextState.planTotalSets, 1))
                        RoundedRectangle(cornerRadius: 2)
                            .fill(WorkoutWidgetView.mainColor)
                            .frame(width: max(0, min(CGFloat(progress), 1.0)) * geometry.size.width, height: 4)
                            .animation(.easeInOut, value: contextState.planCompletedSets)
                    }
                }
                .frame(height: 4)
                
                let percent = Int(max(0, min(Double(contextState.planCompletedSets) / Double(max(contextState.planTotalSets, 1)), 1.0)) * 100)
                Text("\(percent)%")
                    .font(WorkoutWidgetView.pretendard("Bold", size: 10))
                    .foregroundColor(WorkoutWidgetView.mainColor)
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 6)
            
            // 🔘 컴팩트 하단 액션 구역
            HStack(spacing: 12) {
                // ⏳ 타이머 구역 (절대 중앙 정렬: overlay 방식)
                RoundedRectangle(cornerRadius: 10)
                    .fill(Color.white.opacity(0.06))
                    .frame(height: 42)
                    .overlay(
                        HStack(spacing: 6) {
                            Spacer()
                            Image(systemName: "timer")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundColor(WorkoutWidgetView.mainColor)
                            
                            if let endDate = contextState.restEndDate {
                                TimerText(endDate: endDate, fontSize: 18)
                            } else {
                                Text("--:--")
                                    .font(WorkoutWidgetView.pretendard("Bold", size: 18))
                                    .monospacedDigit()
                                    .foregroundColor(.white.opacity(0.15))
                            }
                            Spacer()
                        }
                        , alignment: .center
                    )
                    .frame(maxWidth: .infinity)
                
                // 🔗 상황에 맞는 버튼
                if isRealWidget {
                    if #available(iOS 17.0, *) {
                        Group {
                            if contextState.isResting {
                                Link(destination: URL(string: "linkfit://action/skip")!) {
                                    buttonText("SKIP", color: Color.white.opacity(0.12))
                                }
                            } else {
                                Link(destination: URL(string: "linkfit://action/complete")!) {
                                    buttonText("세트 완료", color: WorkoutWidgetView.mainColor)
                                }
                            }
                        }
                        .frame(maxWidth: .infinity)
                    }
                } else {
                    // 프리뷰용 더미 버튼
                    Text(contextState.isResting ? "SKIP" : "세트 완료")
                        .font(WorkoutWidgetView.pretendard("Bold", size: 13))
                        .frame(maxWidth: .infinity)
                        .frame(height: 42)
                        .background(contextState.isResting ? Color.white.opacity(0.12) : WorkoutWidgetView.mainColor)
                        .foregroundColor(.white)
                        .cornerRadius(10)
                }
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 16)
            .padding(.top, 0)
        }
        .background(WorkoutWidgetView.bgColor)
    }
    
    func buttonText(_ text: String, color: Color) -> some View {
        Text(text)
            .font(WorkoutWidgetView.pretendard("Bold", size: 13))
            .frame(maxWidth: .infinity)
            .frame(height: 42)
            .background(color)
            .foregroundColor(.white)
            .cornerRadius(10)
    }
}

// MARK: - Timer Text View (커스텀 타이머 포맷팅)
struct TimerText: View {
    let endDate: Date
    let fontSize: CGFloat
    
    var body: some View {
        Text(timerInterval: Date.now...endDate, countsDown: true)
            .font(WorkoutWidgetView.pretendard("Bold", size: fontSize))
            .monospacedDigit()
            .foregroundColor(.white)
            .multilineTextAlignment(.center)
    }
}

// MARK: - Previews (Xcode 미리보기 전용)
@available(iOS 17.0, *)
#Preview("알림 배너", as: .content, using: WorkoutAttributes.preview) {
   WorkoutWidgetLiveActivity()
} contentStates: {
    WorkoutAttributes.ContentState(
        exerciseName: "스쿼트",
        totalSets: 5,
        currentSet: 3,
        currentReps: 12,
        currentWeight: 80,
        restEndDate: nil,
        isResting: false,
        totalExerciseTime: 120,
        planTotalSets: 20,      // 플랜 전체 세트 수
        planCompletedSets: 12   // 플랜 중 완료한 세트 수 (60%)
    )
    WorkoutAttributes.ContentState(
        exerciseName: "스쿼트",
        totalSets: 5,
        currentSet: 3,
        currentReps: 12,
        currentWeight: 80,
        restEndDate: Date().addingTimeInterval(60),
        isResting: true,
        totalExerciseTime: 120,
        planTotalSets: 20,
        planCompletedSets: 12
    )
}

