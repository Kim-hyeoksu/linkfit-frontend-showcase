import { NativeModules, Platform } from 'react-native';

const { LiveActivityManager } = NativeModules;

/**
 * 전역적으로 사용할 라이브 액티비티 제어 함수들입니다.
 */
export const LiveActivity = {
  /**
   * 라이브 액티비티를 시작합니다.
   */
  start: (
    exerciseName: string,
    totalSets: number,
    currentSet: number,
    currentReps: number,
    currentWeight: number,
    totalExerciseTimeInSeconds: number,
    planTotalSets: number,
    planCompletedSets: number,
  ) => {
    if (Platform.OS === 'ios') {
      LiveActivityManager.startActivity(
        exerciseName,
        totalSets,
        currentSet,
        currentReps,
        currentWeight,
        totalExerciseTimeInSeconds,
        planTotalSets,
        planCompletedSets,
      );
    }
  },

  /**
   * 라이브 액티비티 상태를 실시간으로 업데이트합니다 (예: 세트 종료, 휴식 시작).
   */
  update: (
    exerciseName: string,
    totalSets: number,
    currentSet: number,
    currentReps: number,
    currentWeight: number,
    restEndTime: number | undefined, // timestamp (ms) - undefined면 표시 안 함
    isResting: boolean,
    totalExerciseTimeInSeconds: number,
    planTotalSets: number,
    planCompletedSets: number,
  ) => {
    if (Platform.OS === 'ios') {
      LiveActivityManager.updateActivity(
        exerciseName,
        totalSets,
        currentSet,
        currentReps,
        currentWeight,
        restEndTime || 0, // undefined면 0으로 전달
        isResting,
        totalExerciseTimeInSeconds,
        planTotalSets,
        planCompletedSets,
      );
    }
  },

  /**
   * 라이브 액티비티를 즉시 종료합니다 (운동 완료 시 선택).
   */
  end: () => {
    if (Platform.OS === 'ios') {
      LiveActivityManager.endActivity();
    }
  },

  /**
   * 라이브 액티비티 권한 상태를 확인합니다.
   */
  checkAuthorization: (callback: (isEnabled: boolean) => void) => {
    if (Platform.OS === 'ios' && LiveActivityManager.checkAuthorization) {
      LiveActivityManager.checkAuthorization((isEnabled: boolean) => {
        callback(isEnabled);
      });
    } else {
      callback(false);
    }
  },
};
