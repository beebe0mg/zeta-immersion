import { MOODS } from "./moods";
import { rgba } from "@/shared/color";
import { useAmbienceContext } from "./AmbienceProvider";
import { Visualizer } from "./Visualizer";

// 사운드 탭 UI (상태/로직은 useAmbience 가 가지고 있고, 여기선 표현만)
export function SoundPane() {
  const { engine, enabled, volume, curKey, togglePower, pickMood, setVolume } = useAmbienceContext();
  const nowText = (() => {
    if (!enabled) return "꺼짐";
    if (!curKey) return "무드를 골라줘";
    const label = MOODS.find((m) => m.key === curKey)?.label ?? "";
    return `재생 중 · ${label}`;
  })();

  return (
    <div className="za-pane">
      <button className={"za-power" + (enabled ? " on" : "")} onClick={togglePower}>
        {enabled ? "소리 끄기" : "소리 켜기"}
      </button>

      <div className="za-moods">
        {MOODS.map((m) => {
          const on = enabled && m.key === curKey;
          return (
            <button
              key={m.key}
              className={"za-chip" + (on ? " za-active" : "")}
              style={on ? { background: rgba(m.color, 0.3), borderColor: m.color } : undefined}
              onClick={() => pickMood(m.key)}
            >
              <span className="za-cdot" style={{ background: m.color }} />{m.label}
            </button>
          );
        })}
      </div>

      <Visualizer engine={engine} active={enabled} />

      <div className="za-row">
        <svg className="za-vicon" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z" />
          <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" d="M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
        </svg>
        <input type="range" className="za-range" min={0} max={100} value={Math.round(volume * 100)} onChange={(e) => setVolume(Number(e.target.value) / 100)} />
      </div>

      <div className="za-now">{nowText}</div>
    </div>
  );
}
