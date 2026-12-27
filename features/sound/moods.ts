// 제타 몰입 — 분위기(무드) 정의 (수동 선택 전용)

// 무드 키의 단일 소스. 칩 목록(MOODS)과 합성 로직(ambience.ts BUILDERS)이
// 이 유니온을 함께 만족해야 하므로, 한쪽에만 추가하면 컴파일 에러로 잡힌다.
export type MoodKey =
  | "rain" | "night" | "cafe" | "tension" | "ocean"
  | "warm" | "forest" | "snow" | "festival" | "mystic";

export type Mood = {
  key: MoodKey;
  label: string;
  color: string;
};

export const MOODS: Mood[] = [
  { key: "rain", label: "비", color: "#5b8bd0" },
  { key: "night", label: "밤·고요", color: "#6b6bb0" },
  { key: "cafe", label: "일상·카페", color: "#b08968" },
  { key: "tension", label: "긴장", color: "#c0504d" },
  { key: "ocean", label: "바다", color: "#2f9fb0" },
  { key: "warm", label: "따뜻·설렘", color: "#d98cae" },
  { key: "forest", label: "숲·새벽", color: "#5fa05f" },
  { key: "snow", label: "눈·겨울", color: "#8fb8d8" },
  { key: "festival", label: "축제·시장", color: "#e0953a" },
  { key: "mystic", label: "몽환·신비", color: "#9b6cd0" },
];

export function colorOf(key: MoodKey | null): string {
  const m = MOODS.find((x) => x.key === key);
  return m ? m.color : "#7c5cff";
}
