// 읽기 설정의 '한 벌 계약' — 패널(useReader)과 채팅 iframe(reader-frame)이 공유한다.
// 키·모양·적용 방법이 한 곳에만 있어야, 한쪽만 바꿔 조용히 깨지는 일이 없다.

export const READER_KEY = "za_reader";

export type NarrMode = "normal" | "dim"; // 서술: 보통 / 흐리게

// type 별칭으로 둔다(interface 는 Record<string, unknown> 에 바로 안 맞아 usePersisted 와 안 맞음)
export type ReaderSettings = {
  narr: NarrMode; // 서술 흐리게
  emph: boolean; // 대사 강조
  font: number; // 글자 크기 배율(1 = 원래 크기)
};

export const READER_DEFAULTS: ReaderSettings = { narr: "normal", emph: false, font: 1 };

// 읽기 설정을 '그 문서'(실제로는 채팅 iframe)의 <html> 에 반영한다.
// CSS(effects.css)는 여기서 세팅한 속성/변수만 본다.
export function applyReader(el: HTMLElement, s: Partial<ReaderSettings>): void {
  el.dataset.zaNarr = s.narr ?? READER_DEFAULTS.narr;
  el.dataset.zaEmph = s.emph ? "on" : "off";
  el.style.setProperty("--za-font-scale", String(s.font ?? READER_DEFAULTS.font));
}
