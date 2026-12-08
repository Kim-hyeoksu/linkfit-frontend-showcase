# Lottie 실행 자산

`dotlottie-player.wasm`과 `LICENSE`는 설치된 `@lottiefiles/dotlottie-web` 패키지에서 생성합니다. `npm run dev`, `npm run build`, `npm start`의 준비 과정에서 자동으로 복사합니다. 생성 파일은 Git에 중복 저장하지 않습니다.

원본 LottiePlayer의 동적 import를 유지하고, WASM 경로만 같은 출처의 `/wasm/dotlottie-player.wasm`으로 지정합니다. 런타임에 외부 CDN을 요구하지 않습니다. 애니메이션 JSON은 원본 `public/lottie/check-circle.json`을 사용합니다.

원본 패키지의 MIT 라이선스를 생성된 WASM과 함께 제공합니다.
