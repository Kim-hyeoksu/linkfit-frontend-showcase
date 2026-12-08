import Foundation
import ActivityKit

public struct WorkoutAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var exerciseName: String
        public var totalSets: Int
        public var currentSet: Int
        public var currentReps: Int
        public var currentWeight: Int
        public var restEndDate: Date?
        public var isResting: Bool
        public var lastAction: String?
        public var lastActionId: String?
        public var totalExerciseTime: TimeInterval
        public var planTotalSets: Int      // 🆕 추가
        public var planCompletedSets: Int   // 🆕 추가

        public init(
            exerciseName: String, 
            totalSets: Int, 
            currentSet: Int, 
            currentReps: Int, 
            currentWeight: Int, 
            restEndDate: Date? = nil, 
            isResting: Bool, 
            lastAction: String? = nil, 
            lastActionId: String? = nil, 
            totalExerciseTime: TimeInterval = 0,
            planTotalSets: Int = 0,        // 🆕 추가
            planCompletedSets: Int = 0      // 🆕 추가
        ) {
            self.exerciseName = exerciseName
            self.totalSets = totalSets
            self.currentSet = currentSet
            self.currentReps = currentReps
            self.currentWeight = currentWeight
            self.restEndDate = restEndDate
            self.isResting = isResting
            self.lastAction = lastAction
            self.lastActionId = lastActionId
            self.totalExerciseTime = totalExerciseTime
            self.planTotalSets = planTotalSets
            self.planCompletedSets = planCompletedSets
        }
    }

    public var sessionId: String

    public init(sessionId: String) {
        self.sessionId = sessionId
    }
}

// ✅ 프리뷰를 위한 샘플 데이터 확장
extension WorkoutAttributes {
    static var preview: WorkoutAttributes {
        WorkoutAttributes(sessionId: "PREVIEW_SESSION")
    }
}
