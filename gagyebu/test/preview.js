// 실제 브라우저로 화면을 띄워 눌러 보고 스크린샷을 남깁니다.  사용: node build.js && node test/preview.js <출력폴더>
const fs = require("fs")
const os = require("os")
const path = require("path")
const { chromium, devices } = require("playwright")
const { load, run, widgetHTML } = require("./mock")

const out = process.argv[2] || path.join(os.tmpdir(), "gagyebu-preview")
fs.mkdirSync(out, { recursive: true })
let pass = 0, fail = 0
const ok = (name, cond, info) => { if (cond) pass++; else { fail++; console.log("FAIL", name, info === undefined ? "" : JSON.stringify(info)) } }

async function seed(dir) {
  const { api } = await load({ dir })
  const d = api.defaultData()
  const now = Date.now()
  const day = 86400000
  const at = (daysAgo, h, m) => { const x = new Date(now - daysAgo * day); x.setHours(h, m, 0, 0); return Math.min(x.getTime(), now - 60000) }
  const feed = [
    [0, 8, 40, "체크카드 결제 4,500원\n체크카드(1234) | 메가커피 역삼점"],
    [0, 12, 20, "[NH카드] 승인 9,000원 일시불 김밥천국 강남점"],
    [0, 13, 5, "출금 32,000원\n체크카드(1234) | 블루밍 플라워"],
    [0, 19, 30, "카카오페이\n배달의민족에서 18,500원 결제 완료"],
    [1, 9, 10, "체크카드 결제 1,450원\n체크카드(1234) | 티머니 버스"],
    [1, 18, 0, "[NH카드] 승인 54,900원 일시불 무신사"],
    [1, 21, 0, "카카오페이\n배달의민족에서 23,000원 결제 완료"],
    [2, 12, 0, "체크카드 결제 13,000원\n체크카드(1234) | 한솥도시락"],
    [3, 20, 0, "카카오페이\n쿠팡이츠에서 16,900원 결제 완료"],
    [4, 15, 0, "체크카드 결제 17,000원\n체크카드(1234) | 넷플릭스"],
    [5, 11, 0, "[NH카드] 승인 62,000원 일시불 이마트 역삼점"],
    [6, 19, 0, "카카오페이\n배달의민족에서 21,500원 결제 완료"],
    [7, 14, 0, "체크카드 결제 8,000원\n체크카드(1234) | 온누리약국"],
    [8, 20, 0, "출금 45,000원\n체크카드(1234) | 파스타 부오노"],
    [2, 10, 0, "입금 300,000원\n홍길동 → 입출금통장(1234)"],
  ]
  for (const [ago, h, m, text] of feed) api.ingest(d, text, at(ago, h, m))
  api.Store.init(); api.Store.save(d)
  return d
}

async function main() {
  const browser = await chromium.launch()
  for (const scheme of ["light", "dark"]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gagyebu-ui-"))
    await seed(dir)
    const ctx = await browser.newContext({ ...devices["iPhone 15"], colorScheme: scheme, locale: "ko-KR" })
    const page = await ctx.newPage()
    const errors = []
    page.on("pageerror", (e) => errors.push(String(e)))
    let dismiss
    class WebView {
      async loadHTML(html) { await page.setContent(html) }
      evaluateJavaScript(js, useCallback) {
        if (useCallback) return page.evaluate((code) => new Promise((res) => { window.completion = res; (0, eval)(code) }), js)
        return page.evaluate((code) => (0, eval)(code), js)
      }
      present() { return new Promise((res) => { dismiss = res }) }
    }
    const shot = async (name) => {
      await page.waitForFunction(() => { const t = document.getElementById("toast"); return !t || t.className !== "on" })
      await page.waitForTimeout(250)
      await page.screenshot({ path: path.join(out, `${name}-${scheme}.png`) })
    }
    const data = () => JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

    const done = run({ dir, config: { runsInApp: true }, WebView })
    await page.waitForSelector(".hero")
    ok("today renders uncategorized cards", (await page.locator(".ask").count()) === 2, await page.locator(".ask").count())
    ok("no horizontal overflow (today)", (await overflow()) <= 0, await overflow())
    await shot("1-today")

    // 미분류 → 카테고리 고르기 (화면 → 스크립트 → 저장 → 화면 갱신)
    const firstAsk = page.locator(".ask").first()
    const shop = await firstAsk.locator(".nm").textContent()
    await firstAsk.locator('.chip[data-cat="데이트"]').click()
    await page.waitForFunction(() => document.querySelectorAll(".ask").length === 1)
    const tx = data().tx.find((t) => t.m === shop)
    ok("category saved to file", tx && tx.cat === "데이트", tx)
    ok("rule learned", Object.values(data().rules).includes("데이트"), data().rules)
    await page.waitForSelector("#toast.on")

    // 직접 추가
    await page.click("#fab")
    await page.fill("#f-amt", "12000")
    ok("amount formatted", (await page.inputValue("#f-amt")) === "12,000", await page.inputValue("#f-amt"))
    await page.fill("#f-m", "동네 떡볶이")
    await page.click('#sheet .chip[data-cat="식비"]')
    ok("sheet keeps typed values after picking a category", (await page.inputValue("#f-m")) === "동네 떡볶이")
    await shot("2-add")
    await page.click('#sheet [data-act="save"]')
    await page.waitForFunction(() => document.body.innerText.includes("동네 떡볶이"))
    ok("manual entry saved", data().tx.some((t) => t.m === "동네 떡볶이" && t.amt === 12000 && t.cat === "식비" && t.src === "직접"))

    // 수정 → 삭제(두 번 눌러야 삭제)
    await page.locator(".row", { hasText: "동네 떡볶이" }).click()
    await page.click('#sheet [data-act="del"]')
    ok("delete asks twice", data().tx.some((t) => t.m === "동네 떡볶이"))
    await page.click('#sheet [data-act="del"]')
    await page.waitForFunction(() => !document.body.innerText.includes("동네 떡볶이"))
    ok("deleted", !data().tx.some((t) => t.m === "동네 떡볶이"))

    await page.click('#tabs [data-tab="list"]'); await page.waitForSelector(".dayhd")
    ok("no horizontal overflow (list)", (await overflow()) <= 0, await overflow())
    await shot("3-list")
    await page.click('#tabs [data-tab="stats"]'); await page.waitForSelector(".meter")
    ok("no horizontal overflow (stats)", (await overflow()) <= 0, await overflow())
    await shot("4-stats")
    await page.click('#tabs [data-tab="set"]'); await page.waitForSelector(".logi")
    ok("no horizontal overflow (settings)", (await overflow()) <= 0, await overflow())
    await shot("5-settings")
    await page.fill("#nc-n", "반려동물"); await page.fill("#nc-e", "🐶")
    await page.click('[data-act="addcat"]')
    await page.waitForFunction(() => document.body.innerText.includes("반려동물"))
    ok("category added", data().cats.some((c) => c.n === "반려동물" && c.e === "🐶"))
    await page.click('[data-act="copylog"]')
    await page.waitForFunction(() => document.getElementById("toast").textContent === "복사했어요")
    ok("no page errors", errors.length === 0, errors)
    dismiss(); await done

    // 잔소리 화면
    const nagDir = fs.mkdtempSync(path.join(os.tmpdir(), "gagyebu-nag-"))
    await seed(nagDir)
    const nagData = () => JSON.parse(fs.readFileSync(path.join(nagDir, "gagyebu-data", "data.json"), "utf8"))
    let env
    let nagDone = run({ dir: nagDir, config: { runsInApp: true }, args: { plainTexts: ["nagshow 쿠팡"] }, WebView }).then((e) => { env = e })
    await page.waitForSelector("#stop")
    ok("coupang does not count coupang eats", (await page.textContent("#line")) === "이번 달 쿠팡에서 아직 쓴 돈이 없어요.", await page.textContent("#line"))
    await shot("6-nag")
    await page.click("#go")
    await nagDone
    ok("go opens the app and sets bypass", env.opened[0] === "coupang://" && nagData().bypass["쿠팡"] > Date.now(), [env.opened, nagData().bypass])
    env = await run({ dir: nagDir, args: { plainTexts: ["nagcheck 쿠팡"] } })
    ok("after go, check says SKIP", env.output === "SKIP", env.output)
    nagDone = run({ dir: nagDir, config: { runsInApp: true }, args: { queryParameters: { act: "nag", app: "무신사" } }, WebView })
    await page.waitForSelector("#stop")
    await page.click("#stop")
    await page.waitForFunction(() => document.getElementById("line").textContent.includes("잘 참았어요"))
    await shot("7-nag-stop")
    dismiss(); await nagDone
    ok("stop counted", Object.values(nagData().held)[0] === 1, nagData().held)

    // 배달 잔소리 (오늘 주문 건이 있으면 건너뛰므로, 오늘 건을 지운 데이터로 확인)
    const d3 = nagData(); d3.tx = d3.tx.filter((t) => Date.now() - t.ts > 3 * 3600000); fs.writeFileSync(path.join(nagDir, "gagyebu-data", "data.json"), JSON.stringify(d3))
    nagDone = run({ dir: nagDir, config: { runsInApp: true }, args: { plainTexts: ["nagshow 배달의민족"] }, WebView })
    await page.waitForSelector("#stop")
    ok("delivery line", (await page.textContent("#line")).startsWith("이번 달 배달 "), await page.textContent("#line"))
    await shot("8-nag-baemin")
    dismiss(); await nagDone

    // 위젯 미리보기
    const { api } = await load({ dir })
    const wd = JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
    const sizes = { small: [158, 158], medium: [338, 158], large: [338, 354] }
    let html = `<body style="margin:0;padding:20px;background:${scheme === "dark" ? "#000" : "#dfe3ea"};display:flex;flex-direction:column;gap:18px;align-items:flex-start">`
    for (const fam of Object.keys(sizes)) html += widgetHTML(api.buildWidget(wd, fam, Date.now()), sizes[fam][0], sizes[fam][1], scheme === "dark")
    const empty = api.defaultData()
    html += widgetHTML(api.buildWidget(empty, "small", Date.now()), 158, 158, scheme === "dark") + "</body>"
    await page.setContent(html)
    await page.screenshot({ path: path.join(out, `9-widgets-${scheme}.png`), fullPage: true })
    await ctx.close()
  }
  await browser.close()
  console.log(`\n${pass} passed, ${fail} failed · screenshots in ${out}`)
  process.exit(fail ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
