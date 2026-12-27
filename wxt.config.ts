import { defineConfig } from "wxt";

// https://wxt.dev
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "제타 몰입 — 사운드 & 읽기",
    description:
      "제타 롤플레이 몰입을 돕는 크롬 확장: 장면 분위기 사운드(Web Audio 합성) + 서술 흐리게·대사 강조·글자 크기.",
    permissions: ["storage"],
    // 채팅이 렌더되는 크로스-오리진 iframe(frame.pingpong.ai)에 읽기 효과를 주입하려면 필요
    host_permissions: ["https://zeta-ai.io/*", "https://frame.pingpong.ai/*"],
  },
});
