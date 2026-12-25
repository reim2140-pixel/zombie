// 재고 관제센터 화면(4번) 조립기.
//   node build.js                                       → dist/section4.js (화면 부분만 · 아이폰의 install.js 가 내려받는 파일)
//   node build.js --pickle <피클이 만든 스크립트> --out <완성본>   → 완성본 한 파일 (시험·확인용)
// 피클 스크립트의 1~3번은 한 글자도 건드리지 않고, "4. UI" 부분만 section4.js 로 갈아 끼웁니다.
// 완성본에는 실제 상품·원가가 들어 있으니, 공개 저장소 밖에 두세요. (dist/section4.js 에는 실제 자료가 없습니다)
const fs = require("fs"), path = require("path")
const here = (f) => path.join(__dirname, f), led = (f) => path.join(__dirname, "..", "gagyebu", "src", f)

// 화면: 가계부의 모양(CSS·글꼴·매눈)을 그대로 가져와 ui.html 에 채웁니다
function uiHTML() {
  const g = fs.readFileSync(led("ui.html"), "utf8"), a = g.indexOf("<style>"), b = g.indexOf("</style>")
  if (a < 0 || b < 0) throw new Error("가계부 화면에서 모양(CSS)을 찾지 못함")
  // 가계부의 숫자 전용 글꼴은 쓰지 않습니다 (평범한 글꼴로)
  const css = g.slice(a + 7, b).trim().replace(/@font-face\{[^}]*\}\s*/, "")
  if (css.indexOf("__FONT__") >= 0) throw new Error("글꼴 자리가 남아 있음")
  let ui = fs.readFileSync(here("ui.html"), "utf8")
  const fill = (k, v) => { if (ui.split(k).length !== 2) throw new Error(k + " 자리가 하나가 아님"); ui = ui.replace(k, () => v) }
  fill("/*__CSS__*/", css)
  fill("/*__MAENUN__*/", fs.readFileSync(led("maenun.js"), "utf8").trim())
  const left = ui.replace("/*__DATA__*/", "").match(/\/\*__[A-Z]+__\*\//)
  if (left) throw new Error("채우지 못한 자리: " + left[0])
  return ui
}

const lit = (s) => "[\n" + s.split("\n").map((l) => "  " + JSON.stringify(l).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")).join(",\n") + '\n].join("\\n")'

function build(picklePath) {
  const src = fs.readFileSync(picklePath, "utf8").replace(/\r\n/g, "\n")
  const m4 = /\/\* =+\n\s*4\. UI/.exec(src), mRun = /\/\* =+\n\s*실행 진입점/.exec(src)
  if (!m4 || !mRun || mRun.index < m4.index) throw new Error("피클 스크립트에서 '4. UI' 또는 '실행 진입점' 자리를 찾지 못함")
  for (const need of ["function loadStore()", "function saveStore(s)", "async function doRefresh()", "function computeView(store)", "function sleep(ms)"]) if (src.slice(0, m4.index).indexOf(need) < 0) throw new Error("1~3번에 " + need + " 가 없음")
  return src.slice(0, m4.index) + section4() + "\n\n" + src.slice(mRun.index)
}

// 화면 부분(4번)만: 화면 HTML 과 매눈 그림을 채운 것
function section4() {
  let s4 = fs.readFileSync(here("section4.js"), "utf8")
  if (s4.indexOf("CENTER_UI_MARK") < 0) throw new Error("section4.js 에 표식이 없음")
  if (s4.split("/*__UI_HTML__*/null").length !== 2) throw new Error("section4.js 에 화면 자리가 없음")
  s4 = s4.replace("/*__UI_HTML__*/null", () => lit(uiHTML()))
  if (s4.split("/*__EYES__*/null").length !== 2) throw new Error("section4.js 에 매눈 그림 자리가 없음")
  s4 = s4.replace("/*__EYES__*/null", () => "{\n" + ["watch", "glare", "pleased", "rest"].map((m) => "  " + m + ': "' + fs.readFileSync(led("maenun-" + m + ".png")).toString("base64") + '",').join("\n") + "\n}")
  return s4.trim()
}

module.exports = { uiHTML, build, section4 }
if (require.main === module) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : "" }
  const p = arg("--pickle"), o = arg("--out")
  if (!p && !o) {
    const out = section4() + "\n"
    fs.mkdirSync(here("dist"), { recursive: true })
    fs.writeFileSync(here("dist/section4.js"), out)
    console.log("화면 부분: dist/section4.js · " + Math.round(out.length / 1024) + "KB")
  } else if (!p || !o) { console.error("쓰는 법: node build.js --pickle <피클 스크립트> --out <완성본>"); process.exit(1) }
  else {
    const out = build(p)
    fs.writeFileSync(o, out)
    console.log("완성: " + o + " · " + Math.round(out.length / 1024) + "KB")
  }
}
