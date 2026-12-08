import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cache = mkdtempSync(path.join(tmpdir(), "linkfit-swift-"));
try {
  const sdk = execFileSync("xcrun", ["--sdk", "iphonesimulator", "--show-sdk-path"], { encoding: "utf8" }).trim();
  const args = ["-typecheck", "-sdk", sdk, "-target", "arm64-apple-ios17.0-simulator", "-module-cache-path", cache,
    "native/ios/FirstProject/WorkoutAttributes.swift", "native/ios/WorkoutWidget/WorkoutWidgetLiveActivity.swift", "native/ios/WorkoutWidget/WorkoutWidgetBundle.swift"];
  execFileSync("xcrun", ["swiftc", ...args], { cwd: root, stdio: "inherit" });
  console.log("ActivityAttributes·Live Activity 위젯 SDK 타입 검사 통과");
  execFileSync("xcrun", ["swiftc", "-frontend", "-parse", "native/ios/FirstProject/LiveActivityManager.swift", "native/ios/FirstProject/AppDelegate.swift"], { cwd: root, stdio: "inherit" });
  console.log("RN Swift 연결부 구문 검사 통과 (React 모듈 타입 검사·앱 빌드 제외)");
} finally { rmSync(cache, { recursive: true, force: true }); }
