import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import UserNotifications
import FirebaseCore
import RNBootSplash

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    FirebaseApp.configure() // Firebase 초기화 추가

    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      withModuleName: "LinkFit",
      in: window,
      launchOptions: launchOptions
    )

    if let rootView = window?.rootViewController?.view {
      RNBootSplash.initWithStoryboard("BootSplash", rootView: rootView)
    }

    // Set the UNUserNotificationCenter delegate
    UNUserNotificationCenter.current().delegate = self
    
    return true
  }

  // Called when a notification is delivered to a foreground app.
  func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
    completionHandler([.alert, .badge, .sound])
  }

  // 💡 APNs 토큰 등록 성공 시 호출되며, 발급된 기기 토큰을 React Native 푸시 라이브러리로 전달합니다.
  func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    RNCPushNotificationIOS.didRegisterForRemoteNotifications(withDeviceToken: deviceToken)
  }

  // 💡 APNs 토큰 등록 실패 시 호출되며, 에러 정보를 React Native 푸시 라이브러리로 전달합니다.
  func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    RNCPushNotificationIOS.didFailToRegisterForRemoteNotificationsWithError(error)
  }

  // 💡 앱이 백그라운드 상태이거나 포그라운드 상태에서 원격 푸시 알림을 수신했을 때 호출되며, 이를 라이브러리로 전달합니다.
  func application(
    _ application: UIApplication,
    didReceiveRemoteNotification userInfo: [AnyHashable : Any],
    fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void
  ) {
    RNCPushNotificationIOS.didReceiveRemoteNotification(userInfo, fetchCompletionHandler: completionHandler)
  }

  // 💡 사용자가 시스템 알림 창의 푸시 알림을 터치(클릭)하여 앱을 열었을 때 호출되며, 알림 수신 이벤트를 처리하도록 라이브러리에 전달합니다.
  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    RNCPushNotificationIOS.didReceive(response)
    completionHandler()
  }

  // 🔗 딥링크 처리
  func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey : Any] = [:]) -> Bool {
    print("[AppDelegate] 🔗 Opened URL: \(url.absoluteString)")
    
    // 라이브 액티비티 전용 딥링크 처리 (linkfit://action/...)
    if url.scheme == "linkfit" && url.host == "action" {
        let action = url.lastPathComponent.uppercased()
        let actionId = "\(Date().timeIntervalSince1970)"
        
        // 1. 즉시 실행 시도
        LiveActivityManager.shared?.handleExternalAction(action, actionId: actionId)
        
        // 2. UserDefaults에 백업 저장 (Cold Start 대응용)
        if let sharedDefaults = UserDefaults(suiteName: "group.com.kidstone.linkfit.app") {
            sharedDefaults.set(action, forKey: "lastAction")
            sharedDefaults.set(actionId, forKey: "lastActionId")
            sharedDefaults.synchronize()
            print("[AppDelegate] 💾 Action backed up to UserDefaults: \(action) (ID: \(actionId))")
        }
        
        return true
    }
    
    // 기존 React Native 딥링크 연동
    return RCTLinkingManager.application(app, open: url, options: options)
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
