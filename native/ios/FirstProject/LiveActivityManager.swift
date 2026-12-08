import Foundation
import ActivityKit
import React

@objc(LiveActivityManager)
class LiveActivityManager: RCTEventEmitter {
    
    // 싱글톤 패턴으로 접근 가능하게 설정 (Notification 수신용)
    public static var shared: LiveActivityManager?
    
    override init() {
        super.init()
        LiveActivityManager.shared = self
        print("[LiveActivity] 🚀 Manager Initialized")
        observeActivityUpdates()
        setupAppStateObserver()
    }
    
    private func setupAppStateObserver() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appDidBecomeActive),
            name: UIApplication.didBecomeActiveNotification,
            object: nil
        )
    }
    
    @objc private func appDidBecomeActive() {
        print("[LiveActivity] 📱 App became active, checking defaults")
        checkSharedDefaults()
    }
    
    // React Native로 보낼 이벤트 정의
    override func supportedEvents() -> [String]! {
        return ["LIVE_ACTIVITY_ACTION"]
    }
    
    private func observeActivityUpdates() {
        let currentActivities = Activity<WorkoutAttributes>.activities
        print("[LiveActivity] 📊 Current activities count: \(currentActivities.count)")
        
        // 1. 이미 실행 중인 액티비티들에 대해 옵저버 시작
        for activity in currentActivities {
            trackActivity(activity)
        }
        
        // 2. 새로 생성되는 액티비티들에 대해 옵저버 시작
        Task {
            for await activity in Activity<WorkoutAttributes>.activityUpdates {
                print("[LiveActivity] 🔄 New activity detected: \(activity.id)")
                trackActivity(activity)
            }
        }
    }
    
    public func handleExternalAction(_ action: String, actionId: String? = nil) {
        let actualId = actionId ?? "\(Date().timeIntervalSince1970)"
        
        // 중복 체크
        if actualId == lastProcessedActionId {
            print("[LiveActivity] ⏭️ Skipping duplicate action: \(action)")
            return
        }
        
        lastProcessedActionId = actualId
        print("[LiveActivity] 🔗 Received external action: \(action) (ID: \(actualId))")
        
        DispatchQueue.main.async {
            self.sendEvent(withName: "LIVE_ACTIVITY_ACTION", body: ["action": action.uppercased()])
        }
    }
    
    private var lastProcessedActionId: String? = nil
    
    private func checkSharedDefaults() {
        guard let sharedDefaults = UserDefaults(suiteName: "group.com.kidstone.linkfit.app") else { return }
        
        if let action = sharedDefaults.string(forKey: "lastAction"),
           let actionId = sharedDefaults.string(forKey: "lastActionId") {
            
            if actionId != lastProcessedActionId {
                lastProcessedActionId = actionId
                print("[LiveActivity] 💾 Action found in UserDefaults: \(action) (ID: \(actionId))")
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: "LIVE_ACTIVITY_ACTION", body: ["action": action])
                }
            }
        }
    }
    
    private func trackActivity(_ activity: Activity<WorkoutAttributes>) {
        Task {
            var lastProcessedActionId: String? = nil
            print("[LiveActivity] 👁️ Tracking activity: \(activity.id)")
            
            for await content in activity.contentUpdates {
                let state = content.state
                if let action = state.lastAction, let actionId = state.lastActionId {
                    if actionId != lastProcessedActionId {
                        lastProcessedActionId = actionId
                        print("[LiveActivity] 🔘 ACTION DETECTED: \(action) (ID: \(actionId))")
                        
                        // ⭐️ 실시간 이벤트 발송
                        DispatchQueue.main.async {
                            self.sendEvent(withName: "LIVE_ACTIVITY_ACTION", body: ["action": action])
                        }
                    }
                }
            }
        }
    }
    
    @objc override static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    // 현재 활성화된 라이브 액티비티를 저장하는 변수
    private var currentActivity: Activity<WorkoutAttributes>?
    
    @objc
    func startActivity(
        _ exerciseName: String, 
        totalSets: Int, 
        currentSet: Int, 
        currentReps: Int, 
        currentWeight: Double, 
        totalTime: Int,
        planTotalSets: Int,
        planCompletedSets: Int
    ) {
        print("[LiveActivity] 🚀 Start requested: \(exerciseName), Plan: \(planCompletedSets)/\(planTotalSets)")
        
        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
            print("[LiveActivity] ❌ Error: Live Activities disabled")
            return
        }

        // 0. 기존에 실행 중인 모든 액티비티 종료 (중복 방지)
        for activity in Activity<WorkoutAttributes>.activities {
            print("[LiveActivity] 🧹 Ending existing activity before new start: \(activity.id)")
            Task {
                await activity.end(dismissalPolicy: .immediate)
            }
        }
        
        let attributes = WorkoutAttributes(sessionId: UUID().uuidString)
        let initialContentState = WorkoutAttributes.ContentState(
            exerciseName: exerciseName,
            totalSets: totalSets,
            currentSet: currentSet,
            currentReps: currentReps,
            currentWeight: Int(currentWeight),
            restEndDate: nil,
            isResting: false,
            lastAction: nil,
            lastActionId: nil,
            totalExerciseTime: TimeInterval(totalTime),
            planTotalSets: planTotalSets,
            planCompletedSets: planCompletedSets
        )
        
        do {
            currentActivity = try Activity<WorkoutAttributes>.request(
                attributes: attributes,
                contentState: initialContentState,
                pushType: nil
            )
            print("[LiveActivity] ✅ Started ID: \(currentActivity?.id ?? "unknown")")
        } catch {
            print("[LiveActivity] ❌ Error: \(error.localizedDescription)")
        }
    }
    
    @objc
    func updateActivity(
        _ exerciseName: String, 
        totalSets: Int, 
        currentSet: Int, 
        currentReps: Int, 
        currentWeight: Double, 
        restEndTime: Double, 
        isResting: Bool, 
        totalTime: Int,
        planTotalSets: Int,
        planCompletedSets: Int
    ) {
        print("[LiveActivity] 🔄 Update: \(exerciseName), Plan: \(planCompletedSets)/\(planTotalSets), Resting: \(isResting)")
        print("[LiveActivity] 🟡 restEndTime: \(restEndTime), isResting: \(isResting)")
        
        let restEndDate: Date? = {
            if isResting && restEndTime > 0 {
                // JavaScript timestamp는 milliseconds이므로 1000으로 나눠서 seconds로 변환
                let date = Date(timeIntervalSince1970: restEndTime / 1000.0)
                print("[LiveActivity] 🟡 Calculated restEndDate: \(date), seconds from now: \(date.timeIntervalSinceNow)")
                return date
            }
            print("[LiveActivity] 🟡 No restEndDate (isResting: \(isResting), timestamp: \(restEndTime))")
            return nil
        }()
        
        Task {
            let updatedContentState = WorkoutAttributes.ContentState(
                exerciseName: exerciseName,
                totalSets: totalSets,
                currentSet: currentSet,
                currentReps: currentReps,
                currentWeight: Int(currentWeight),
                restEndDate: restEndDate,
                isResting: isResting,
                totalExerciseTime: TimeInterval(totalTime),
                planTotalSets: planTotalSets,
                planCompletedSets: planCompletedSets
            )
            
            for activity in Activity<WorkoutAttributes>.activities {
                await activity.update(using: updatedContentState)
            }
        }
    }
    
    @objc
    func endActivity() {
        Task {
            for activity in Activity<WorkoutAttributes>.activities {
                await activity.end(dismissalPolicy: .immediate)
            }
            currentActivity = nil
        }
    }

    @objc
    func checkAuthorization(_ callback: RCTResponseSenderBlock) {
        let isEnabled = ActivityAuthorizationInfo().areActivitiesEnabled
        callback([isEnabled])
    }
}
