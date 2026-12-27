import { useEffect, useRef, useState } from "react";
import { browser } from "wxt/browser";

// chrome.storage.local 에 객체 한 조각을 읽고/쓰는 작은 훅.
// 반환: [현재값, 부분 패치 함수]
export function usePersisted<T extends Record<string, unknown>>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const loaded = useRef(false);

  useEffect(() => {
    browser.storage.local
      .get(key)
      .then((r: Record<string, unknown>) => {
        const stored = r[key] as Partial<T> | undefined; // 저장소는 신뢰 경계 — 우리 모양으로 단언
        if (stored) setValue((v) => ({ ...v, ...stored }));
      })
      .catch(() => {})
      .finally(() => { loaded.current = true; });
  }, [key]);

  useEffect(() => {
    if (!loaded.current) return; // 초기 마운트 때 기본값으로 덮어쓰지 않음
    browser.storage.local.set({ [key]: value }).catch(() => {});
  }, [key, value]);

  const patch = (p: Partial<T>) => setValue((v) => ({ ...v, ...p }));
  return [value, patch] as const;
}
