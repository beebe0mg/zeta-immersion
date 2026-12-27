# 제타 몰입 (Zeta Immersion)

제타([zeta-ai.io](https://zeta-ai.io/ko))에서 롤플레이 할 때 몰입을 돕는 크롬 확장이에요. 분위기 사운드와 읽기 편의, 두 가지를 패널 하나에 담았어요. WXT + React + TypeScript (MV3).

![제타 몰입 데모](docs/demo.gif)

> 기획 의도와 개발 과정(어려웠던 점·해결)은 별도 **설명서(PDF)** 에 자세히 정리했어요.

## 기능

- **분위기 사운드** — 무드 10종을 골라 재생해요. 소리는 전부 Web Audio로 실시간 합성해서 음원 파일이 없어요.
- **읽기 편의** — 서술(이탤릭 지문) 흐리게 / 대사 강조 / 글자 크기 조절.

## 설치

**준비물**: Node.js 18+ · 크롬

```bash
git clone https://github.com/beebe0mg/zeta-immersion.git
cd zeta-immersion
npm install
npm run build        # → .output/chrome-mv3 생성
```

크롬 `chrome://extensions` → 우측 상단 개발자 모드 켜기 → **압축해제된 확장 프로그램을 로드**(Load unpacked) → `.output/chrome-mv3` 선택.

`zeta-ai.io` 대화방에 들어가면 우하단에 패널이 떠요. 소리는 **소리 켜기**를 한 번 눌러야 시작돼요.

**주의할 점**

- 명령은 **프로젝트 폴더 안**(`package.json` 있는 곳)에서 실행. 홈(`~`)에서 돌리면 `ENOENT` 에러.
- macOS 파일 선택창에 `.output`(숨김 폴더)이 안 보이면 `Cmd` + `Shift` + `.` 로 표시.
- 패널이 안 뜨면: 대화방(`/rooms/`)인지 확인 → 페이지 새로고침 → `chrome://extensions`에서 확장 새로고침(↻).
- 코드 수정 후: `npm run build` → 확장 새로고침. (개발 중엔 `npm run dev` 자동 반영)

## 실행 · 테스트

```bash
npm run dev    # 개발 모드 (HMR)
npm test       # 읽기 효과 Playwright 검증
npm run build  # 빌드 → .output/chrome-mv3
```

## 사용법

- 상단 탭 **[사운드] / [읽기]**
- 사운드: 소리 켜기 → 무드 칩 누르기
- 읽기: 흐리게 / 대사 강조 / 글자 크기
- 설정은 저장되고, 헤더 ▾ 로 접어요.

## 라이선스

MIT
