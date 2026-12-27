import { defineConfig } from "@playwright/test";

// 시스템에 설치된 크롬을 사용한다(channel: "chrome") → 별도 브라우저 다운로드 불필요.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  use: {
    channel: "chrome",
    headless: true,
  },
});
