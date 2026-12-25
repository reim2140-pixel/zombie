// src/ 의 조각들을 Scriptable에 넣을 단일 파일(jaego.js)로 합칩니다.
// 사용: node build.js            → jaego.js (아이폰에 넣는 파일)
//       node build.js <다른 경로> → 시험용으로 다른 곳에 만들기
const fs = require("fs")
const path = require("path")
const read = (f) => fs.readFileSync(path.join(__dirname, "src", f), "utf8")
const lit = (s) => "[\n" + s.split("\n").map((l) => "  " + JSON.stringify(l).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")).join(",\n") + '\n].join("\\n")'
const head = [
  "// Variables used by Scriptable.",
  "// These must be at the very top of the file. Do not edit.",
  "// icon-color: blue; icon-glyph: boxes;",
  "",
].join("\n")
const core = read("core.js")
const parts = read("main.js").split(/^\/\/ @@RUN@@.*\n/m)
if (parts.length !== 2) throw new Error("main.js 에 @@RUN@@ 표시가 하나 있어야 합니다")
// 화면 HTML 안의 자리 표시에 계산 규칙(core.js)을 넣습니다: 화면과 앱 본체가 같은 규칙을 씁니다
const ui = read("ui.html").split("/*__CORE__*/").join(core)
const out = head + core + "\n" + parts[0] + "// ---------- 쿠팡 윙 화면 안에서 도는 코드 (src/wing.js 에서 생성) ----------\n" +
  "const WING_JS = " + lit(read("wing.js")) + "\n\n// ---------- 화면 HTML (src/ui.html 에서 생성) ----------\n" +
  "const UI_HTML = " + lit(ui) + "\n\n// ---------- 시작 ----------\n" + parts[1]
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, "jaego.js")
fs.writeFileSync(target, out)
console.log("built", target, out.length, "bytes,", out.split("\n").length, "lines")
