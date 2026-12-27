import { useEffect, useRef } from "react";
import type { Ambience } from "./ambience";
import { colorOf } from "./moods";

const VIZ_HEIGHT = 26; // 캔버스 높이(px) — 그리기와 <canvas height> 가 같아야 하므로 한 곳에

// 엔진의 analyser 를 읽어 막대 파형을 그린다. active 가 false 면 평평한 선.
export function Visualizer({ engine, active }: { engine: Ambience; active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const BARS = 20, GAP = 2;
    const setup = (g: CanvasRenderingContext2D) => {
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth || 200, h = VIZ_HEIGHT;
      if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      return { w, h, bw: (w - GAP * (BARS - 1)) / BARS };
    };

    if (!active) {
      const g = cv.getContext("2d"); if (!g) return;
      const { h, bw } = setup(g);
      g.fillStyle = "rgba(128,128,128,0.18)";
      for (let i = 0; i < BARS; i++) g.fillRect(i * (bw + GAP), h - 2, bw, 2);
      return;
    }

    let raf = 0;
    let data: Uint8Array<ArrayBuffer> | null = null;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const an = engine.getAnalyser();
      const g = cv.getContext("2d");
      if (!an || !g) return;
      const { h, bw } = setup(g);
      if (!data || data.length !== an.frequencyBinCount) data = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(data);
      g.fillStyle = colorOf(engine.currentKey);
      for (let i = 0; i < BARS; i++) {
        const v = data![i + 1]! / 255;
        const bh = Math.max(2, v * h);
        g.globalAlpha = 0.45 + v * 0.55;
        g.fillRect(i * (bw + GAP), h - bh, bw, bh);
      }
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, engine]);

  return <canvas className="za-viz" height={VIZ_HEIGHT} ref={ref} />;
}
