import { useReader, type NarrMode } from "./useReader";

// 읽기 탭 UI (상태/적용은 useReader 가 담당)
export function ReaderPane() {
  const { narr, emph, font, setNarr, setEmph, setFont } = useReader();

  return (
    <div className="za-pane">
      <div className="za-row za-between">
        <span>서술</span>
        <div className="zr-seg">
          {(["normal", "dim"] as NarrMode[]).map((n) => (
            <button key={n} className={narr === n ? "on" : ""} onClick={() => setNarr(n)}>
              {n === "normal" ? "보통" : "흐리게"}
            </button>
          ))}
        </div>
      </div>

      <label className="za-row za-between">
        <span>대사 강조</span>
        <input type="checkbox" className="za-check" checked={emph} onChange={(e) => setEmph(e.target.checked)} />
      </label>

      <div className="za-row za-between">
        <span>글자</span>
        <input type="range" className="zr-font" min={80} max={140} value={Math.round(font * 100)} onChange={(e) => setFont(Number(e.target.value) / 100)} />
      </div>
    </div>
  );
}
