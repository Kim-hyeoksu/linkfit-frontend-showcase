declare module "react-native" {
  export const Platform: { OS: string };
  export const NativeModules: { LiveActivityManager: {
    startActivity: (...args: unknown[]) => void;
    updateActivity: (...args: unknown[]) => void;
    endActivity: () => void;
    checkAuthorization?: (callback: (enabled: boolean) => void) => void;
  } };
}
