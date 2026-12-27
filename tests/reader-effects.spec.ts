import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

// 실제 effects.css 를, 사용자가 실측해 준 제타 메시지 구조(.chat)에 입혀
// '읽기 효과'(대사 강조·서술 흐리게·글자 크기)가 계산된 스타일로 맞는지 검증한다.
// 로그인·실제 제타 없이 효과 로직 자체를 재현 가능한 수준에서 보증한다.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(resolve(root, "styles/effects.css"), "utf8");

// 제타 실측 DOM: 순수 대사는 .chat 안 '맨 텍스트', 섞인 말풍선은 .chat 안 <em>서술</em> + 대사
const FIXTURE = `<!doctype html><meta charset="utf-8"><style>${css}</style>
  <div class="chat [overflow-wrap:anywhere] whitespace-pre-wrap text-white" id="pure">난 네게 퀘이사의 의지를 이으라고 했지, 퀘이사를 대신하라고 한 기억은 없는데.</div>
  <div class="chat [overflow-wrap:anywhere] whitespace-pre-wrap text-white" id="mixed"><em id="narr">차떠살이의 벽 옆을 주먹으로 쾅 쳐서 벽에 금이가게하며</em> 퀘이사처럼?</div>`;

const fontWeight = (page: Page, sel: string) => page.$eval(sel, (el) => getComputedStyle(el).fontWeight);
const opacity = (page: Page, sel: string) => page.$eval(sel, (el) => getComputedStyle(el).opacity);
const fontPx = (page: Page, sel: string) => page.$eval(sel, (el) => parseFloat(getComputedStyle(el).fontSize));
const setFlag = (page: Page, key: "zaEmph" | "zaNarr", value: string) =>
  page.evaluate(([k, v]) => (document.documentElement.dataset[k] = v), [key, value] as const);

test.beforeEach(async ({ page }) => {
  await page.setContent(FIXTURE, { waitUntil: "load" });
});

test("기본 상태: 대사 강조·서술 흐리게가 적용되지 않는다", async ({ page }) => {
  expect(await fontWeight(page, "#pure")).toBe("400");
  expect(await opacity(page, "#narr")).toBe("1");
});

test("대사 강조 ON: 대사는 굵게(700), 서술(em)은 원래 굵기(400)로 제외", async ({ page }) => {
  await setFlag(page, "zaEmph", "on");
  expect(await fontWeight(page, "#pure")).toBe("700"); // 순수 대사(.chat 맨 텍스트)
  expect(await fontWeight(page, "#mixed")).toBe("700"); // 섞인 말풍선도 대사는 굵게
  expect(await fontWeight(page, "#narr")).toBe("400"); // 서술만 강조에서 제외
});

test("서술 흐리게 ON: 서술(em)만 흐려지고 대사는 보존된다", async ({ page }) => {
  await setFlag(page, "zaNarr", "dim");
  expect(await opacity(page, "#narr")).toBe("0.4"); // 서술만 흐림
  expect(await opacity(page, "#pure")).toBe("1"); // 대사는 그대로 (사라지는 사고 없음)
});

test("글자 크기: --za-font-scale 1.4 면 본문이 1.4배", async ({ page }) => {
  await page.evaluate(() => document.documentElement.style.setProperty("--za-font-scale", "1"));
  const base = await fontPx(page, "#pure");
  await page.evaluate(() => document.documentElement.style.setProperty("--za-font-scale", "1.4"));
  const scaled = await fontPx(page, "#pure");
  expect(Math.round((scaled / base) * 100) / 100).toBe(1.4);
});
