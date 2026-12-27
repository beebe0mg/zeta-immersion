import { useEffect, useState } from "react";

const LIGHT_LUMINANCE = 150; // 0~255 중 이보다 밝으면 라이트 테마로 본다
const THEME_RECHECK_MS = 1200; // 초기 렌더가 늦게 끝날 때 한 번 더 확인

// 페이지 배경 밝기로 라이트/다크 추정 (제타가 라이트 테마면 패널도 라이트)
function pageIsLight(): boolean {
  try {
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg.match(/\d+/g);
    if (!m || m.length < 3) return false;
    const r = Number(m[0]), g = Number(m[1]), b = Number(m[2]);
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b; // Rec.709 상대 휘도
    return luminance > LIGHT_LUMINANCE;
  } catch {
    return false;
  }
}

export function useTheme(): boolean {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const detect = () => setLight(pageIsLight());
    detect();
    window.addEventListener("za-route", detect);
    const id = window.setTimeout(detect, THEME_RECHECK_MS);
    return () => { window.removeEventListener("za-route", detect); clearTimeout(id); };
  }, []);
  return light;
}
