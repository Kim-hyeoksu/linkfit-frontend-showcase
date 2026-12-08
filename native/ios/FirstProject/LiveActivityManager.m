#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(LiveActivityManager, RCTEventEmitter)

RCT_EXTERN_METHOD(checkAuthorization:(RCTResponseSenderBlock)callback)

RCT_EXTERN_METHOD(startActivity:(NSString *)exerciseName
                  totalSets:(NSInteger)totalSets
                  currentSet:(NSInteger)currentSet
                  currentReps:(NSInteger)currentReps
                  currentWeight:(double)currentWeight
                  totalTime:(NSInteger)totalTime
                  planTotalSets:(NSInteger)planTotalSets
                  planCompletedSets:(NSInteger)planCompletedSets)

RCT_EXTERN_METHOD(updateActivity:(NSString *)exerciseName
                  totalSets:(NSInteger)totalSets
                  currentSet:(NSInteger)currentSet
                  currentReps:(NSInteger)currentReps
                  currentWeight:(double)currentWeight
                  restEndTime:(double)restEndTime
                  isResting:(BOOL)isResting
                  totalTime:(NSInteger)totalTime
                  planTotalSets:(NSInteger)planTotalSets
                  planCompletedSets:(NSInteger)planCompletedSets)

RCT_EXTERN_METHOD(endActivity)

@end
