// 위젯에 넣을 매눈 그림(PNG)을 만듭니다: src/maenun.js → src/maenun-<표정>.png
// 사용: node tools/maenun-png.js   (그림을 바꿨을 때만 다시 돌리면 됩니다)
const fs = require("fs")
const path = require("path")
const { chromium } = require("playwright")

const src = path.join(__dirname, "..", "src")
const W = 360, H = 168 // 위젯에서는 이보다 작게(112~150) 보여서 또렷합니다
;(async () => {
  const code = fs.readFileSync(path.join(src, "maenun.js"), "utf8")
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
  for (const mood of ["watch", "glare", "pleased", "rest"]) {
    // 위젯은 밝은 배경·어두운 배경 그림을 따로 못 쓰므로, 어디서나 보이는 '눈꺼풀 선이 있는' 그림 하나를 씁니다.
    await page.setContent(`<body style="margin:0;background:transparent"><script>${code}</script><script>document.body.innerHTML = maenunSVG("${mood}", ${W}, "#100E1E")</script></body>`)
    const file = path.join(src, `maenun-${mood}.png`)
    await page.screenshot({ path: file, omitBackground: true })
    console.log("wrote", file, fs.statSync(file).size, "bytes")
  }
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
