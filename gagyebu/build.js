// src/ 의 조각들을 Scriptable에 넣을 단일 파일(gagyebu.js)로 합칩니다.
// 사용: node build.js            → gagyebu.js (아이폰에 넣는 파일)
//       node build.js <다른 경로> → 시험용으로 다른 곳에 만들기
const fs = require("fs")
const path = require("path")
const src = (f) => path.join(__dirname, "src", f)
const read = (f) => fs.readFileSync(src(f), "utf8")
const b64 = (f) => (fs.existsSync(src(f)) ? fs.readFileSync(src(f)).toString("base64") : "")
const lit = (s) => "[\n" + s.split("\n").map((l) => "  " + JSON.stringify(l).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")).join(",\n") + '\n].join("\\n")'
const head = [
  "// Variables used by Scriptable.",
  "// These must be at the very top of the file. Do not edit.",
  "// icon-color: deep-purple; icon-glyph: credit-card;",
  "",
].join("\n")
const parts = read("main.js").split(/^\/\/ @@RUN@@.*\n/m)
if (parts.length !== 2) throw new Error("main.js 에 @@RUN@@ 표시가 하나 있어야 합니다")
// 화면 HTML 안의 자리 표시를 채웁니다: 숫자 글꼴(Unbounded 숫자만), 매눈 그림 함수
let ui = read("ui.html")
const fill = (mark, value) => { if (ui.includes(mark)) ui = ui.split(mark).join(value) }
fill("/*__FONT__*/", b64("unbounded-num.woff2"))
fill("/*__MAENUN__*/", fs.existsSync(src("maenun.js")) ? read("maenun.js") : "")
// 위젯에 넣을 매눈 그림 (tools/maenun-png.js 가 만든 PNG)
const moods = ["watch", "glare", "pleased", "rest"]
const png = "const EYE_PNG = {\n" + moods.map((m) => "  " + m + ': "' + b64("maenun-" + m + ".png") + '",').join("\n") + "\n}\n"
const out = head + parts[0] + "// ---------- 화면 HTML 과 그림 (src/ 에서 생성) ----------\n" +
  "const UI_HTML = " + lit(ui) + "\n" + png + "\n// ---------- 시작 ----------\n" + parts[1]
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, "gagyebu.js")
fs.writeFileSync(target, out)
console.log("built", target, out.length, "bytes,", out.split("\n").length, "lines")
