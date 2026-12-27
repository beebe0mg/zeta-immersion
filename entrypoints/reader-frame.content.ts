// 제타 채팅은 frame.pingpong.ai 크로스-오리진 iframe 안에서 렌더된다.
// 패널(최상위 프레임)에서 바꾼 읽기 설정을 storage 로 받아 이 iframe 의 <html> 에 반영하면,
// effects.css 가 '이탤릭(em) = 서술'을 직접 보고 흐리게/강조를 적용한다(문단 분류·관찰 불필요).
import "@/styles/effects.css"; // 브라우저가 이 프레임에 주입 (CSP 안전)
import { browser } from "wxt/browser";
import { READER_KEY, applyReader, type ReaderSettings } from "@/features/reader/reader-settings";

export default defineContentScript({
  matches: ["https://frame.pingpong.ai/*"],
  allFrames: true,
  runAt: "document_start",
  main() {
    const apply = (s: Partial<ReaderSettings>) => applyReader(document.documentElement, s);
    browser.storage.local
      .get(READER_KEY)
      .then((o: Record<string, unknown>) => apply((o[READER_KEY] as Partial<ReaderSettings>) ?? {}))
      .catch(() => {});
    browser.storage.onChanged.addListener((changes: Record<string, { newValue?: unknown }>, area: string) => {
      const change = changes[READER_KEY];
      if (area === "local" && change) apply((change.newValue as Partial<ReaderSettings>) ?? {});
    });
  },
});
