import { createContext, useContext, type ReactNode } from "react";
import { useAmbience, type AmbienceApi } from "./useAmbience";

// 사운드 엔진은 '하나'여야 한다(싱글턴). 그래서 상태를 Context 로 한 번만 만들어
// 헤더 점(현재 무드 색)과 SoundPane 이 같은 인스턴스를 구독하게 한다.
// → App 이 ambience 전체를 들고 SoundPane 에 통째로 넘기던 스프레드(props drilling)를 없앤다.
const AmbienceContext = createContext<AmbienceApi | null>(null);

export function AmbienceProvider({ children }: { children: ReactNode }) {
  const amb = useAmbience();
  return <AmbienceContext.Provider value={amb}>{children}</AmbienceContext.Provider>;
}

export function useAmbienceContext(): AmbienceApi {
  const amb = useContext(AmbienceContext);
  if (!amb) throw new Error("useAmbienceContext 는 <AmbienceProvider> 안에서만 쓸 수 있어요.");
  return amb;
}
