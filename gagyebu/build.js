// src/ 의 조각들을 Scriptable에 넣을 단일 파일(gagyebu.js)로 합칩니다.  사용: node build.js
const fs = require("fs")
const path = require("path")
const read = (f) => fs.readFileSync(path.join(__dirname, "src", f), "utf8")
const lit = (s) => "[\n" + s.split("\n").map((l) => "  " + JSON.stringify(l).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")).join(",\n") + '\n].join("\\n")'
const head = [
  "// Variables used by Scriptable.",
  "// These must be at the very top of the file. Do not edit.",
  "// icon-color: blue; icon-glyph: piggy-bank;",
  "",
].join("\n")
const parts = read("main.js").split(/^\/\/ @@RUN@@.*\n/m)
if (parts.length !== 2) throw new Error("main.js 에 @@RUN@@ 표시가 하나 있어야 합니다")
const out = head + parts[0] + "// ---------- 화면 HTML (src/ui.html, src/nag.html 에서 생성) ----------\n" +
  "const UI_HTML = " + lit(read("ui.html")) + "\nconst NAG_HTML = " + lit(read("nag.html")) + "\n\n// ---------- 시작 ----------\n" + parts[1]
fs.writeFileSync(path.join(__dirname, "gagyebu.js"), out)
console.log("built gagyebu.js", out.length, "bytes,", out.split("\n").length, "lines")
