export const Platform = { OS: "ios" };
export const NativeModules = { LiveActivityManager: {
  startActivity: (..._args: unknown[]) => {},
  updateActivity: (..._args: unknown[]) => {},
  endActivity: () => {},
  checkAuthorization: undefined as undefined | ((callback: (enabled: boolean) => void) => void),
} };
