import { useEffect, useRef, useState } from "react";
import { Ambience } from "./ambience";
import type { MoodKey } from "./moods";
import { usePersisted } from "@/shared/usePersisted";

const SOUND_DEFAULTS: { volume: number; mood: MoodKey } = { volume: 0.6, mood: "rain" }; // 첫 재생 전 기본

// 사운드 상태(볼륨·무드·재생 여부)와 Web Audio 엔진 제어를 한데 묶은 훅.
export function useAmbience() {
  const engineRef = useRef<Ambience | null>(null);
  if (!engineRef.current) engineRef.current = new Ambience();
  const engine = engineRef.current;

  const [sound, patch] = usePersisted("za_sound", SOUND_DEFAULTS);
  const [enabled, setEnabled] = useState(false); // 소리 on/off (새로고침 시 꺼짐 — 저장 안 함)
  const [curKey, setCurKey] = useState<MoodKey | null>(null);

  useEffect(() => { engine.setVolume(sound.volume); }, [sound.volume]);

  async function togglePower() {
    const next = !enabled;
    setEnabled(next);
    if (next) await engine.play(sound.mood);
    else engine.stop();
    setCurKey(engine.currentKey);
  }

  async function pickMood(key: MoodKey) {
    patch({ mood: key });
    if (!enabled) setEnabled(true);
    await engine.play(key);
    setCurKey(engine.currentKey);
  }

  const setVolume = (v: number) => patch({ volume: v });

  return { engine, enabled, mood: sound.mood, volume: sound.volume, curKey, togglePower, pickMood, setVolume };
}

export type AmbienceApi = ReturnType<typeof useAmbience>;
