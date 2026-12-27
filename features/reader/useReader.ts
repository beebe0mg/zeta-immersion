import { usePersisted } from "@/shared/usePersisted";
import { READER_KEY, READER_DEFAULTS, type NarrMode } from "./reader-settings";

export type { NarrMode };

// 읽기 설정 상태만 보관한다. 실제 화면 적용은 채팅 iframe 의 reader-frame 이
// storage 변경을 받아 applyReader() 로 한다(효과 CSS 가 그 프레임에만 있으므로).
export function useReader() {
  const [reader, patch] = usePersisted(READER_KEY, READER_DEFAULTS);
  return {
    narr: reader.narr,
    emph: reader.emph,
    font: reader.font,
    setNarr: (n: NarrMode) => patch({ narr: n }),
    setEmph: (b: boolean) => patch({ emph: b }),
    setFont: (f: number) => patch({ font: f }),
  };
}
