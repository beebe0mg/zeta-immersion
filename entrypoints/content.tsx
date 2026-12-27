import { createShadowRootUi } from "wxt/utils/content-script-ui/shadow-root";
import { createRoot, type Root } from "react-dom/client";
import App from "@/app/App";
import "@/styles/panel.css";

// 패널(UI)은 최상위 zeta-ai.io 프레임에. 읽기 효과는 채팅 iframe(frame.pingpong.ai)에서
// reader-frame 스크립트가 적용한다(설정은 storage 로 공유).
const ROUTE_POLL_MS = 800; // 라우트 변화 보강용 폴링 주기

export default defineContentScript({
  matches: ["https://zeta-ai.io/*"],
  cssInjectionMode: "ui",
  async main(ctx) {
    const ui = await createShadowRootUi<Root>(ctx, {
      name: "zeta-immersion",
      position: "inline",
      anchor: "body",
      onMount: (container) => {
        const root = createRoot(container);
        root.render(<App />);
        return root;
      },
      onRemove: (root) => root?.unmount(),
    });

    // 대화방(/rooms/)에서만 패널을 보여준다. 제타는 SPA(Next.js)라 라우트 변화를
    // wxt:locationchange(즉시) + 폴링(보강)으로 감지한다. 폴링은 Navigation API 가
    // URL 확정 전에 먼저 발화해 location 이 아직 옛 경로일 때를 메운다. 둘 다 ctx 가 자동 정리.
    let shown = false;
    let lastPath = location.pathname;
    const sync = () => {
      const inRoom = location.pathname.includes("/rooms/");
      if (inRoom && !shown) { ui.mount(); shown = true; }
      else if (!inRoom && shown) { ui.remove(); shown = false; }
    };
    const onRoute = () => {
      if (location.pathname !== lastPath) { // 실제로 바뀐 경우에만 내부 알림
        lastPath = location.pathname;
        window.dispatchEvent(new Event("za-route")); // 패널 내부(useTheme) 재감지
      }
      sync();
    };
    ctx.addEventListener(window, "wxt:locationchange", onRoute);
    ctx.setInterval(onRoute, ROUTE_POLL_MS);
    sync();
  },
});
