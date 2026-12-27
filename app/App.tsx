import { usePersisted } from "@/shared/usePersisted";
import { useTheme } from "@/shared/useTheme";
import { colorOf } from "@/features/sound/moods";
import { rgba } from "@/shared/color";
import { AmbienceProvider, useAmbienceContext } from "@/features/sound/AmbienceProvider";
import { SoundPane } from "@/features/sound/SoundPane";
import { ReaderPane } from "@/features/reader/ReaderPane";

export default function App() {
  // 사운드 엔진(싱글턴)을 Context 로 올려, 헤더 점과 SoundPane 이 같은 인스턴스를 공유한다.
  return (
    <AmbienceProvider>
      <Panel />
    </AmbienceProvider>
  );
}

// 패널 셸: 헤더 + 탭만 담당하고, 실제 내용은 각 Pane 에 합성한다.
function Panel() {
  const amb = useAmbienceContext(); // 헤더 점(현재 무드 색)에만 사용
  const light = useTheme();
  const [ui, patchUi] = usePersisted("za_ui", { collapsed: false, tab: "sound" as "sound" | "reader" });
  const { collapsed, tab } = ui;

  const dotStyle = amb.enabled && amb.curKey
    ? { background: colorOf(amb.curKey), boxShadow: `0 0 10px 1px ${rgba(colorOf(amb.curKey), 0.7)}` }
    : undefined;

  return (
    <div id="za-panel" data-theme={light ? "light" : "dark"} className={collapsed ? "za-collapsed" : undefined}>
      <div className="za-head">
        <span className="za-brand"><span className="za-dot" style={dotStyle} />제타 몰입</span>
        <button className="za-collapse" title="접기/펼치기" onClick={() => patchUi({ collapsed: !collapsed })}>
          {collapsed ? "▸" : "▾"}
        </button>
      </div>

      {!collapsed && (
        <>
          <div className="za-tabs">
            <button className={"za-tab" + (tab === "sound" ? " on" : "")} onClick={() => patchUi({ tab: "sound" })}>사운드</button>
            <button className={"za-tab" + (tab === "reader" ? " on" : "")} onClick={() => patchUi({ tab: "reader" })}>읽기</button>
          </div>
          <div className="za-body">
            {tab === "sound" ? <SoundPane /> : <ReaderPane />}
          </div>
        </>
      )}
    </div>
  );
}
