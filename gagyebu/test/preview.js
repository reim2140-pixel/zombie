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
const DAY = 86400000
const VIEW = { width: 393, height: 800 }

// 시험용 내역 (계좌 끝자리는 가짜: 1234 개인, 5678 사업)
async function seed(dir) {
  const { api } = await load({ dir })
  api.Store.init()
  const d = api.defaultData()
  const now = Date.now()
  const at = (daysAgo, h, m) => { const x = new Date(now - daysAgo * DAY); x.setHours(h, m, 0, 0); return Math.min(x.getTime(), now - 30 * 60000) }
  await api.handleUI(d, { type: "addacct", k: "5678", biz: true })
  const n = new Date(now)
  const feed = [
    [new Date(n.getFullYear(), n.getMonth() - 2, 25, 9, 0).getTime(), "출금 500,000원\n입출금통장(1234) → 월세"],
    [new Date(n.getFullYear(), n.getMonth() - 1, 25, 9, 0).getTime(), "출금 500,000원\n입출금통장(1234) → 월세"],
    [at(8, 20, 0), "출금 45,000원\n체크카드(1234) | 파스타 부오노"],
    [at(7, 14, 0), "체크카드 결제 8,000원\n체크카드(1234) | 온누리약국"],
    [at(6, 19, 0), "카카오페이\n배달의민족에서 21,500원 결제 완료"],
    [at(5, 11, 0), "[NH카드] 승인 62,000원 일시불 이마트 역삼점"],
    [at(4, 15, 0), "체크카드 결제 17,000원\n체크카드(1234) | 넷플릭스"],
    [at(3, 20, 0), "카카오페이\n쿠팡이츠에서 16,900원 결제 완료"],
    [at(2, 10, 0), "입금 300,000원\n홍길동 → 입출금통장(1234)"],
    [at(2, 12, 0), "체크카드 결제 13,000원\n체크카드(1234) | 한솥도시락"],
    [at(1, 9, 10), "체크카드 결제 1,450원\n체크카드(1234) | 티머니 버스"],
    [at(1, 18, 0), "[NH카드] 승인 54,900원 일시불 무신사"],
    [at(1, 21, 0), "카카오페이\n배달의민족에서 23,000원 결제 완료"],
    [at(0, 8, 40), "체크카드 결제 4,500원\n체크카드(1234) | 메가커피 역삼점"],
    [at(0, 12, 20), "[NH카드] 승인 9,000원 일시불 김밥천국 강남점"],
    [at(0, 13, 5), "출금 32,000원\n체크카드(1234) | 블루밍 플라워"],
    [at(0, 19, 30), "카카오페이\n배달의민족에서 18,500원 결제 완료"],
    // 사업 계좌
    [at(22, 11, 0), "출금 1,850,000원\n개인사업자통장(5678) → 1688구매대행"],
    [at(15, 16, 0), "출금 600,000원\n개인사업자통장(5678) → 타오바오 배대지"],
    [at(12, 10, 0), "출금 86,000원\n개인사업자통장(5678) → CJ대한통운"],
    [at(9, 13, 0), "출금 15,000원\n개인사업자통장(5678) → 김민지"],
    [at(6, 9, 30), "출금 185,000원\n개인사업자통장(5678) → 쿠팡광고"],
    [at(2, 7, 0), "입금 3,420,000원\n쿠팡 → 개인사업자통장(5678)"],
    [at(1, 21, 14), "출금 12,000원\n개인사업자통장(5678) → 이서준"],
  ].sort((a, b) => a[0] - b[0])
  await api.handleUI(d, { type: "bizstart", start: 30000000, ts: at(23, 9, 0) })
  for (const [ts, text] of feed) api.ingest(d, text, ts)
  const kim = d.tx.find((t) => t.m === "김민지")
  if (kim) await api.handleUI(d, { type: "setcat", id: kim.id, cat: "페이백" })
  const tao = d.tx.find((t) => t.amt === 600000 && t.biz)
  if (tao) await api.handleUI(d, { type: "setitems", id: tao.id, items: [{ n: "미니 가습기", q: 200 }] })
  await api.handleUI(d, { type: "budget", total: 500000, cats: { 식비: 300000, 쇼핑: 50000, 카페: 20000 } })
  d.set.look = 1 // '화면이 잘 보이나요?' 는 이미 답한 것으로 둡니다 (그 질문은 run.js 에서 시험합니다)
  api.Store.save(d)
  return api
}

async function main() {
  const browser = await chromium.launch()
  for (const scheme of ["dark", "light"]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gagyebu-ui-"))
    const api = await seed(dir)
    const ctx = await browser.newContext({ ...devices["iPhone 15"], viewport: VIEW, colorScheme: scheme, locale: "ko-KR" })
    const page = await ctx.newPage()
    const errors = []
    page.on("pageerror", (e) => errors.push(String(e)))
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()) })
    let dismiss
    // 앱이 화면에 말을 건 때(대답 포함)와 화면을 띄운 때를 적어 둡니다: 띄운 직후에는 말을 주고받으면 안 됩니다
    const talk = { shownAt: 0, firstAt: 0, hello: "" }
    const spoke = () => { if (talk.shownAt && !talk.firstAt) talk.firstAt = Date.now() }
    class WebView {
      async loadHTML(html) { await page.setContent(html) }
      evaluateJavaScript(js, useCallback) {
        if (useCallback) {
          const r = page.evaluate((code) => new Promise((res) => { window.completion = res; (0, eval)(code) }), js)
          r.then((v) => { spoke(); if (/"type":"hello"/.test(v)) talk.hello = v }, () => {})
          return r
        }
        spoke()
        return page.evaluate((code) => (0, eval)(code), js)
      }
      present() { if (!talk.shownAt) talk.shownAt = Date.now(); return new Promise((res) => { dismiss = res }) }
    }
    // 사진을 찍을 때는 돌아가는 카드를 보기 좋은 각도에서 잠깐 멈춥니다 (실제 앱에서는 계속 돕니다).
    const freeze = () => page.evaluate(() => document.querySelectorAll(".spin").forEach((e) => { e.style.animation = "none"; e.style.transform = "rotateY(-28deg)" }))
    const shot = async (name, tall) => {
      await page.waitForFunction(() => { const t = document.getElementById("toast"); return !t || t.className !== "on" })
      if (tall) { const h = await page.evaluate(() => document.getElementById("view").scrollHeight); await page.setViewportSize({ width: VIEW.width, height: Math.max(VIEW.height, Math.min(h, 2600)) }) }
      await freeze()
      await page.waitForTimeout(300)
      await page.screenshot({ path: path.join(out, `${name}-${scheme}.png`) })
      if (tall) await page.setViewportSize(VIEW)
    }
    const data = () => JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    const clipped = () => page.evaluate(() => [...document.querySelectorAll("#view .ra, #view .hero h1, #view .tiles b, #sheet .ra")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
    const sheetOpen = () => page.waitForSelector("#sheet.on")
    const sheetClosed = () => page.waitForFunction(() => document.getElementById("sheet").className === "")
    const sheetRatio = () => page.evaluate(() => document.getElementById("sheet").offsetHeight / window.innerHeight)
    const tab = (v) => page.click(`#dock [data-v="${v}"]`)
    const today = api.dayKey(Date.now())
    const sum = (l) => l.reduce((s, t) => s + t.amt, 0)

    // ===== 1. 앱을 그냥 열었을 때 =====
    const done = run({ dir, realTimers: true, config: { runsInApp: true }, WebView })
    await page.waitForSelector(".hero")
    // 뜨자마자 무언가 눌러도(앱에 보낼 말이 생겨도) 화면이 자리 잡을 때까지는 보내지 않고 모아 둡니다
    await page.evaluate(() => send({ type: "refresh" }))
    await page.waitForFunction(() => window.__q.length === 0 && window.__waiting === true, null, { timeout: 15000 })
    await page.waitForTimeout(400)
    ok("nothing passes between app and page while the screen appears", talk.firstAt - talk.shownAt >= 1400, talk.firstAt - talk.shownAt)
    ok("page says hello once it is visible and painting", (() => { try { const p = JSON.parse(talk.hello); return p.vis === "visible" && p.h > 0 && p.raf > 0 } catch (e) { return false } })(), talk.hello)
    const spentToday = data().tx.filter((t) => api.isSpend(t) && api.dayKey(t.ts) === today)
    ok("home shows today's total", (await page.textContent(".hero h1")) === api.won(sum(spentToday)) + "원", await page.textContent(".hero h1"))
    ok("theme follows the phone", (await page.getAttribute("html", "data-theme")) === scheme)
    ok("spinning card and eyes are there", (await page.locator(".card3 .spin").count()) === 1 && (await page.locator("#eyes svg").count()) === 1)
    ok("budget bar shown", (await page.locator(".bud .bar").count()) === 1)
    const unc = data().tx.filter((t) => !t.biz && api.needsCat(t))
    ok("uncategorized listed first", (await page.locator(".row .un").count()) === Math.min(5, unc.length) && unc.length > 0, unc.length)
    ok("no horizontal overflow (home)", (await overflow()) <= 0, await overflow())
    ok("no clipped numbers (home)", (await clipped()).length === 0, await clipped())
    await shot("01-home")
    await shot("01-home-full", true)

    // 미분류 → 아래에서 시트가 올라오고 → 카테고리 고르기 (화면 → 스크립트 → 저장 → 화면 갱신)
    await page.locator(".row", { hasText: "블루밍 플라워" }).click()
    await sheetOpen()
    await page.waitForSelector("#peek.on")
    ok("sheet shows the shop and asks", (await page.textContent("#sheet .sh .rt b")) === "블루밍 플라워" && (await page.locator("#sheet .cc").count()) >= 11)
    await page.waitForTimeout(1000)
    ok("maenun peeks over the sheet", await page.evaluate(() => { const p = document.getElementById("peek").getBoundingClientRect(), s = document.getElementById("sheet").getBoundingClientRect(); return p.top < s.top && p.bottom > s.top && p.height > 60 }), await page.evaluate(() => [document.getElementById("peek").getBoundingClientRect().toJSON(), document.getElementById("sheet").getBoundingClientRect().toJSON()]))
    ok("pick sheet stays in the lower part of the screen", (await sheetRatio()) < 0.5, await sheetRatio())
    await shot("02-sheet-pick")
    await page.click('#sheet .cc[data-v="데이트"]')
    await sheetClosed()
    await page.waitForFunction(() => ![...document.querySelectorAll("#view .row")].some((r) => r.innerText.includes("블루밍 플라워") && r.querySelector(".un")))
    ok("category saved to file", data().tx.find((t) => t.m === "블루밍 플라워").cat === "데이트")
    ok("rule learned", Object.values(data().rules).includes("데이트"), data().rules)

    // 직접 추가
    await page.click('[data-act="add"]')
    await sheetOpen()
    await page.fill("#e-amt", "12000")
    ok("amount formatted", (await page.inputValue("#e-amt")) === "12,000", await page.inputValue("#e-amt"))
    await page.fill("#e-m", "동네 떡볶이")
    await page.click('#sheet .cc[data-v="식비"]')
    ok("sheet keeps typed values after picking a category", (await page.inputValue("#e-m")) === "동네 떡볶이" && (await page.inputValue("#e-amt")) === "12,000")
    await page.waitForTimeout(500)
    await shot("03-add")
    await page.click('#sheet [data-act="save"]')
    await page.waitForFunction(() => document.getElementById("view").innerText.includes("동네 떡볶이"))
    ok("manual entry saved", data().tx.some((t) => t.m === "동네 떡볶이" && t.amt === 12000 && t.cat === "식비" && t.src === "직접"))

    // 홈에서 눌러 → 분류 바꾸기 → 자세히 고치기 → 삭제(두 번 눌러야 삭제)
    await page.locator("#view .row", { hasText: "동네 떡볶이" }).click()
    await sheetOpen()
    ok("known sheet says how it was filed", (await page.textContent("#sheet .st")).includes("식비로 분류했어요"), await page.textContent("#sheet .st"))
    await page.click('#sheet [data-act="pick"]')
    await page.click('#sheet [data-act="edit"]')
    await page.waitForSelector("#e-amt")
    await page.click('#sheet [data-act="del"]')
    ok("delete asks twice", data().tx.some((t) => t.m === "동네 떡볶이"))
    await page.click('#sheet [data-act="del"]')
    await page.waitForFunction(() => !document.getElementById("view").innerText.includes("동네 떡볶이"))
    ok("deleted", !data().tx.some((t) => t.m === "동네 떡볶이"))

    // 내역: 목록, 찾기, 달력
    await tab("list"); await page.waitForSelector("#listbody .row")
    ok("no horizontal overflow (list)", (await overflow()) <= 0, await overflow())
    await shot("04-list")
    await page.fill("#q", "배달")
    const found = await page.locator("#listbody .row .rt b").allTextContents()
    ok("search finds by shop name", found.length >= 2 && found.every((x) => x.includes("배달")), found)
    await page.fill("#q", "")
    await page.click('[data-act="mode"]'); await page.waitForSelector(".cal")
    ok("calendar marks today", (await page.locator(".cal button.on").count()) === 1 && (await page.textContent(".cal button.on span")) !== "")
    ok("no horizontal overflow (calendar)", (await overflow()) <= 0, await overflow())
    await shot("05-calendar")
    await page.click('[data-act="mode"]')

    // 통계
    await tab("stats"); await page.waitForSelector(".tiles")
    ok("stats bars and fixed costs", (await page.locator(".cat").count()) >= 4 && (await page.locator(".panel").innerText()).includes("월세"), await page.locator(".cat").count())
    ok("category budget shown", (await page.locator(".panel").innerText()).includes("예산 300,000원"))
    ok("no horizontal overflow (stats)", (await overflow()) <= 0, await overflow())
    ok("no clipped numbers (stats)", (await clipped()).length === 0, await clipped())
    await shot("06-stats", true)

    // ===== 사업 =====
    await tab("home")
    await page.click('[data-act="space"][data-v="b"]')
    await page.waitForSelector("#flow")
    let money = api.bizMoney(data())
    ok("business home shows funds from the start amount", (await page.textContent(".hero h1")) === api.won(money.now) + "원" && (await page.textContent(".hero .s")).includes("시작 30,000,000원"), await page.textContent(".hero h1"))
    ok("business line says grew or shrank", /불었어요|줄었어요/.test(await page.textContent("#say")), await page.textContent("#say"))
    ok("signed amounts", (await page.locator(".row .ra.plus").first().textContent()).startsWith("+") && (await page.locator(".row .ra:not(.plus)").first().textContent()).startsWith("−"))
    ok("no horizontal overflow (business)", (await overflow()) <= 0, await overflow())
    ok("no clipped numbers (business)", (await clipped()).length === 0, await clipped())
    const fb = await page.locator("#flow").boundingBox()
    await page.dispatchEvent("#flow", "pointerdown", { clientX: fb.x + fb.width * 0.5, clientY: fb.y + 30, bubbles: true, pointerType: "touch" })
    ok("touching the chart reads the balance on that day", /\d+\.\d+ · [\d,]+원/.test(await page.textContent("#flowread")), await page.textContent("#flowread"))
    await page.dispatchEvent("#flow", "pointerup", { bubbles: true })
    await shot("07-biz-home")
    await shot("07-biz-home-full", true)

    // 사업 미분류 → 고르기
    await page.locator("#view .row", { hasText: "이서준" }).click()
    await sheetOpen()
    ok("business sheet offers business categories", (await page.locator("#sheet .cc").allTextContents()).join(",").startsWith("매입,페이백,광고비,배송"), await page.locator("#sheet .cc").allTextContents())
    await page.click('#sheet .cc[data-v="페이백"]')
    await sheetClosed()
    ok("business category saved and learned", data().tx.find((t) => t.m === "이서준").cat === "페이백" && Object.values(data().brules).includes("페이백"))

    // 매입: 무엇을 몇 개 샀는지 적기
    await page.locator("#view .row", { hasText: "1688구매대행" }).click()
    await sheetOpen()
    await page.waitForSelector("#items")
    await page.fill('#items [data-f="n"]', "실리콘 주걱")
    await page.fill('#items [data-f="q"]', "500")
    ok("unit price worked out", (await page.textContent("#unit")) === "개당 3,700원", await page.textContent("#unit"))
    await page.click('#sheet [data-act="additem"]')
    ok("adding a row keeps what was typed", (await page.locator('#items [data-f="n"]').first().inputValue()) === "실리콘 주걱" && (await page.locator("#items > div").count()) === 2)
    await page.waitForTimeout(900)
    await shot("08-biz-sheet")
    await page.click('#sheet [data-act="ok"]')
    await sheetClosed()
    await page.waitForFunction(() => document.getElementById("view").innerText.includes("실리콘 주걱 500개"))
    const buy = data().tx.find((t) => t.m === "1688구매대행")
    ok("items saved", buy.items.length === 1 && buy.items[0].n === "실리콘 주걱" && buy.items[0].q === 500, buy.items)

    // 사업 통계 + 매입 장부
    await tab("stats"); await page.waitForSelector(".ledger")
    const ledger = await page.locator(".ledger").innerText()
    ok("purchase ledger lists items with unit price", ledger.includes("실리콘 주걱") && ledger.includes("3,700") && ledger.includes("미니 가습기") && ledger.includes("3,000"), ledger)
    ok("no horizontal overflow (business stats)", (await overflow()) <= 0, await overflow())
    await shot("09-biz-stats", true)

    // ===== 설정 =====
    await tab("set"); await page.waitForSelector(".box")
    ok("no horizontal overflow (settings)", (await overflow()) <= 0, await overflow())
    const cut = await page.evaluate(() => [...document.querySelectorAll("#view input")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.id + "=" + e.value))
    ok("numbers fit in their boxes (settings)", cut.length === 0, cut)
    await shot("10-settings", true)
    const other = scheme === "dark" ? "light" : "dark"
    await page.click(`[data-act="theme"][data-v="${other}"]`)
    await page.waitForFunction((t) => document.documentElement.dataset.theme === t, other)
    ok("theme switch saved", data().set.theme === other)
    await page.click('[data-act="theme"][data-v="auto"]')
    await page.waitForFunction((t) => document.documentElement.dataset.theme === t, scheme)
    await page.fill("#b-total", "600000")
    await page.click('[data-act="savebudget"]')
    await page.waitForSelector("#toast.on")
    ok("budget saved", data().budget.total === 600000 && data().budget.cats["식비"] === 300000, data().budget)
    await page.click('[data-act="acct"][data-k="5678"][data-v="b"]')
    ok("accounts listed with personal/business switch", (await page.locator('[data-act="acct"].on').count()) >= 3)
    // 끝자리를 잘못 등록한 빈 계좌는 지울 수 있고, 내역이 있는 계좌에는 지우기 버튼이 없습니다
    await page.fill("#a-k", "9999"); await page.click('[data-act="addacct"]')
    await page.waitForSelector('[data-act="delacct"][data-k="9999"]')
    ok("only empty accounts can be removed", (await page.locator('[data-act="delacct"]').count()) === 1 && data().accts.some((x) => x.k === "9999" && x.biz))
    await page.click('[data-act="delacct"][data-k="9999"]')
    await page.waitForFunction(() => !document.querySelector('[data-act="delacct"]'))
    ok("wrong account removed", !data().accts.some((x) => x.k === "9999") && data().accts.length >= 3, data().accts)
    // 실제 잔액과 맞추기
    money = api.bizMoney(data())
    await page.click('[data-act="sync"]'); await sheetOpen()
    await page.fill("#s-amt", String(money.now - 50000))
    await page.click('[data-act="dosync"]'); await sheetClosed()
    await page.waitForFunction((v) => document.getElementById("view").innerText.includes(v), api.won(money.now - 50000))
    ok("funds matched to the real balance", api.bizMoney(data()).now === money.now - 50000, api.bizMoney(data()).now)
    // 카테고리 추가
    await page.click('[data-act="cats"]'); await sheetOpen()
    await page.click('[data-act="c-space"][data-v="p"]')
    await page.fill("#c-n", "반려동물")
    await page.click('[data-act="c-icon"][data-v="paw"]')
    ok("name kept while choosing an icon", (await page.inputValue("#c-n")) === "반려동물")
    await page.click('[data-act="addcat"]')
    await page.waitForFunction(() => document.querySelector("#sheet .list2").innerText.includes("반려동물"))
    ok("category added", data().cats.some((c) => c.n === "반려동물" && c.i === "paw"), data().cats.slice(-1))
    await page.click("#dim", { position: { x: 20, y: 20 } }); await sheetClosed()
    const before = data().set.weekly
    await page.click('[data-act="opt"][data-v="weekly"]')
    await page.waitForFunction((b) => document.querySelector('[data-act="opt"][data-v="weekly"]').getAttribute("aria-checked") === String(!b), before)
    await page.waitForTimeout(150)
    ok("reminder switch saved", data().set.weekly === !before)
    // 가계부를 켜 둔 채 뒤에서 자동화가 돌아도, 돌아오거나 알림 기록을 열면 방금 것이 보여야 합니다
    const behind = (raw) => { const d = data(); d.log.unshift({ ts: Date.now(), raw, r: "빈 입력: 시험" }); fs.writeFileSync(path.join(dir, "gagyebu-data", "data.json"), JSON.stringify(d)) }
    const shown = (raw) => page.waitForFunction((r) => D.log[0] && D.log[0].raw === r, raw, { timeout: 3000 }).then(() => true, () => false)
    behind("뒤에서 온 알림 1")
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))
    ok("coming back to the app reloads data", await shown("뒤에서 온 알림 1"))
    behind("뒤에서 온 알림 2")
    await page.click('[data-act="log"]'); await sheetOpen()
    ok("opening the log reloads data", (await shown("뒤에서 온 알림 2")) && /뒤에서 온 알림 2/.test(await page.locator("#sheet").textContent()))
    ok("notice log listed", (await page.locator(".logi").count()) > 5)
    // 시트는 아래로 쓸어내리면 닫히고, 살짝만 내렸다 놓으면 제자리로 돌아옵니다. ✕ 로도 닫힙니다.
    const cdp = await ctx.newCDPSession(page)
    const swipe = async (from, to) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 196, y: from }] })
      for (let i = 1; i <= 8; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 196, y: from + ((to - from) * i) / 8 }] }); await page.waitForTimeout(16) }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    }
    const top = async () => Math.round((await page.locator("#sheet").boundingBox()).y)
    await page.waitForTimeout(600)
    const top0 = await top()
    await swipe(top0 + 30, top0 + 60); await page.waitForTimeout(700)
    ok("small pull snaps back", (await page.locator("#sheet.on").count()) === 1 && (await top()) === top0, [top0, await top()])
    await swipe(top0 + 30, top0 + 330); await sheetClosed()
    ok("swipe down closes the sheet", true)
    await page.click('[data-act="log"]'); await sheetOpen(); await page.waitForTimeout(500)
    await page.click('#sheet [data-act="close"]'); await sheetClosed()
    ok("close button closes the sheet", true)
    await page.click('[data-act="log"]'); await sheetOpen(); await page.waitForTimeout(500)
    await page.click('[data-act="copylog"]')
    await page.waitForFunction(() => document.getElementById("toast").textContent === "복사했어요")
    await page.click("#dim", { position: { x: 20, y: 20 } }); await sheetClosed()
    await page.click('[data-act="help"]'); await sheetOpen()
    await page.waitForTimeout(600)
    await shot("11-help")
    ok("no page errors", errors.length === 0, errors)
    dismiss(); await done
    // 닫으면 화면 쪽도 일을 멈춥니다: 움직이던 화면을 비우고, 기다리던 것을 끝냅니다

    // ===== 2. 결제 알림이 온 순간: 앱이 열리고 아래에서 시트가 올라옵니다 =====
    errors.length = 0
    let d2 = run({ dir, realTimers: true, config: { runsInApp: true }, args: { plainTexts: ["카카오페이\n배달의민족에서 19,800원 결제 완료"] }, WebView })
    await page.waitForSelector(".hero")
    ok("sheet is not there at first, then slides up", (await page.getAttribute("#sheet", "class")) !== "on")
    // 팝업 모드: 창이 올라오기 전부터 가계부 화면은 어두운 바탕으로 가려져 있습니다
    const veil = () => page.evaluate(() => [document.getElementById("app").classList.contains("solo"), getComputedStyle(document.getElementById("app"), "::before").opacity])
    ok("pop-up mode: the app is hidden behind a dark backdrop", JSON.stringify(await veil()) === '[true,"1"]', await veil())
    await sheetOpen(); await page.waitForSelector("#peek.on")
    ok("pay sheet: shop, amount, auto category", (await page.textContent("#sheet .sh .rt b")) === "배달의민족" && (await page.textContent("#sheet .sh .ra")) === "19,800원" && (await page.textContent("#sheet .st")).includes("식비로 자동 분류했어요"), await page.textContent("#sheet .st"))
    ok("pay sheet: maenun says something", (await page.textContent("#sheet .bubble")).length > 3, await page.textContent("#sheet .bubble"))
    ok("known sheet is about a third of the screen", (await sheetRatio()) < 0.4, await sheetRatio())
    await page.waitForTimeout(1000)
    await shot("12-pay-known")
    await page.click('#sheet [data-act="memo"]')
    await page.fill("#p-memo", "야식")
    await page.click('#sheet [data-act="ok"]'); await sheetClosed()
    await page.waitForTimeout(700)
    ok("pop-up mode ends when the sheet closes: the app appears", JSON.stringify(await veil()) === '[false,"0"]', await veil())
    ok("memo saved from the sheet", data().tx.find((t) => t.amt === 19800).memo === "야식")
    ok("no page errors (pay)", errors.length === 0, errors)
    dismiss(); await d2

    // 단축어 2단계: ① 기록(화면 없이) → 결과로 '그 결제 창을 여는 주소'를 돌려줌 → ② URL 열기가 그 주소로 가계부를 엶
    const env = await run({ dir, args: { plainTexts: ["출금 7,700원\n체크카드(1234) | 처음가본집"] } })
    const link = /^scriptable:\/\/\/run\/[^?]+\?act=sheet&id=([a-z0-9]+)$/.exec(String(env.output))
    ok("step 1 answers with the link that opens this payment", !!link && data().tx.some((t) => t.id === link[1] && t.m === "처음가본집"), env.output)
    d2 = run({ dir, realTimers: true, config: { runsInApp: true }, args: { queryParameters: { act: "sheet", id: link ? link[1] : "" } }, WebView })
    await sheetOpen(); await page.waitForSelector("#peek.on")
    ok("step 2 opens the sheet for that payment", (await page.textContent("#sheet .sh .rt b")) === "처음가본집" && (await page.locator("#sheet .cc").count()) >= 11)
    await page.waitForTimeout(1000)
    await shot("13-pay-unknown")
    await page.click('#sheet .cc[data-v="식비"]'); await sheetClosed()
    await page.waitForTimeout(150)
    ok("picked from the pay sheet", data().tx.find((t) => t.m === "처음가본집").cat === "식비")
    dismiss(); await d2

    // 사업 결제가 온 순간
    d2 = run({ dir, realTimers: true, config: { runsInApp: true }, args: { plainTexts: ["출금 420,000원\n개인사업자통장(5678) → 1688구매대행"] }, WebView })
    await sheetOpen(); await page.waitForSelector("#items")
    ok("business pay sheet opens on the business side with funds left", (await page.textContent("#sheet .bubble")).startsWith("사업 자금 ") && (await page.locator('[data-act="space"][data-v="b"].on').count()) === 1, await page.textContent("#sheet .bubble"))
    await page.waitForTimeout(1000)
    await shot("14-pay-biz")
    dismiss(); await d2

    // ===== 3. 위젯 =====
    const wd = data()
    const sizes = { small: [158, 158], medium: [338, 158], large: [338, 354] }
    const dark = scheme === "dark"
    let html = `<body style="margin:0;padding:24px;background:${dark ? "#000" : "#dfe3ea"};display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start;width:560px">`
    for (const fam of Object.keys(sizes)) html += widgetHTML(api.buildWidget(wd, fam, Date.now()), sizes[fam][0], sizes[fam][1], dark)
    const over = JSON.parse(JSON.stringify(wd)); over.budget.total = 100000; for (const t of over.tx) if (!t.cat && !t.biz) t.cat = "기타"
    html += widgetHTML(api.buildWidget(over, "small", Date.now()), 158, 158, dark)
    html += widgetHTML(api.buildWidget(api.defaultData(), "small", Date.now()), 158, 158, dark) + "</body>"
    await page.setViewportSize({ width: 608, height: 800 })
    await page.setContent(html)
    await page.screenshot({ path: path.join(out, `15-widgets-${scheme}.png`), fullPage: true })
    await ctx.close()
  }
  await browser.close()
  console.log(`\n${pass} passed, ${fail} failed · screenshots in ${out}`)
  process.exit(fail ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
