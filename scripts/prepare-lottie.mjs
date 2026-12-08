import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// 로컬 Lottie WASM 자산
export async function prepareLottieAssets() {
  const require = createRequire(import.meta.url);
  const lottieRequire = createRequire(require.resolve("@lottiefiles/dotlottie-react"));
  const source = lottieRequire.resolve("@lottiefiles/dotlottie-web/dotlottie-player.wasm");
  const target = fileURLToPath(new URL("../public/wasm/dotlottie-player.wasm", import.meta.url));
  await mkdir(dirname(target), { recursive: true });
  await copyFile(source, target);
  await copyFile(join(dirname(dirname(source)), "LICENSE"), join(dirname(target), "LICENSE"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await prepareLottieAssets();
