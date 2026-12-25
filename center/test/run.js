// 시험: 완성본(바탕 스크립트 + 4번 화면)을 Scriptable 없이 처음부터 끝까지 돌려 봅니다. 화면은 진짜 브라우저로 띄웁니다.
//   node test/run.js                 지어낸 자료(test/fake-base.js)로
//   PICKLE=<진짜 스크립트> CENTER_ITEMS=<윙 응답 items JSON> node test/run.js [--shots <폴더>]
const fs = require("fs"), path = require("path"), os = require("os")
const { chromium } = require("playwright")
const { makeEnv, widgetHTML } = require("../../gagyebu/test/mock")
const { build, section4 } = require("../build")
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

const BASE = process.env.PICKLE || path.join(__dirname, "fake-base.js")
const CODE = build(BASE)
const item = (sku, name, opt, stock, inbound, doc, q7, q30, price, more) => Object.assign({ sku, optId: "8" + sku.slice(1), vid: 1, name, opt, grade: "NEW", badge: "", suspended: false, stock, inbound, doc, q7, q30, rev7: q7 * price, rev30: q30 * price, price }, more || {})
const ITEMS = process.env.CENTER_ITEMS ? JSON.parse(fs.readFileSync(process.env.CENTER_ITEMS, "utf8")) : [
  item("90000001", "포근 쿠션커버", "아이보리 2개", 40, 30, 12, 21, 96, 12900),
  item("90000002", "포근 쿠션커버", "그레이 2개", 0, 0, 0, 0, 0, 12900),
  item("90000003", "말랑 방석", "베이지 1개", 210, 0, 70, 14, 30, 15900),
  item("90000004", "원목 선반", "내추럴 1개", 55, 0, 46, 6, 36, 39000),
  item("90000005", "하늘상회 새 상품", "화이트 1개", 80, 0, 60, 2, 9, 9900),
  item("90000006", "반품 재판매", "B급", 3, 0, null, 0, 0, 5000, { grade: "USED" }),
]
const shotsAt = process.argv.indexOf("--shots") >= 0 ? process.argv[process.argv.indexOf("--shots") + 1] : ""
if (shotsAt) fs.mkdirSync(shotsAt, { recursive: true })

let failed = 0
const ok = (cond, what) => { if (cond) console.log("  ✓ " + what); else { failed++; console.log("  ✗ " + what) } }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function until(fn, what, ms) {
  const end = Date.now() + (ms || 15000)
  while (Date.now() < end) { let v; try { v = await fn() } catch (e) { v = false } if (v) return v; await wait(60) }
  throw new Error("기다리다 끝남: " + what)
}

function world(browser, opts) {
  opts = opts || {}
  const dir = opts.dir || fs.mkdtempSync(path.join(os.tmpdir(), "center-"))
  const { env, globals } = makeEnv({ dir, config: opts.config || { runsInApp: true } })
  const w = { env, dir, uis: [], wings: [], alerts: [], tables: [], wing: Object.assign({ loggedIn: true }, opts.wing), alertPick: opts.alertPick === undefined ? -1 : opts.alertPick }
  class WebView {
    async loadHTML(html) {
      if (opts.stuck) return new Promise(() => {})
      this.kind = "ui"; this.calls = []; this.errors = []
      this.page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shotsAt ? 2 : 1 })
      this.page.on("pageerror", (e) => this.errors.push(String(e)))
      await this.page.setContent(html); w.uis.push(this)
    }
    async loadURL(url) { this.kind = "wing"; this.url = url; this.banners = []; this.searches = 0; w.wings.push(this) }
    evaluateJavaScript(js, cb) {
      if (this.kind === "wing") {
        if (cb) { this.searches++; if (w.wing.loggedIn) this.read = true; return Promise.resolve(JSON.stringify(w.wing.loggedIn ? { ok: true, total: ITEMS.length, items: ITEMS } : { ok: false, error: "Error: HTTP 401" })) }
        if (/location\.hostname/.test(js)) return Promise.resolve(w.wing.loggedIn ? "wing.coupang.com/tenants/x" : "xauth.coupang.com/auth")
        this.banners.push(js); return Promise.resolve(null)
      }
      if (this.closed) return new Promise(() => {})                       // 닫힌 화면은 대답하지 않습니다
      this.calls.push({ at: Date.now(), cb: !!cb, shown: !!this.shownAt, js: js.slice(0, 40) })
      if (cb) return this.page.evaluate((code) => new Promise((res) => { window.completion = res; (0, eval)(code) }), js).catch(() => new Promise(() => {}))
      return this.page.evaluate((code) => (0, eval)(code), js)
    }
    present() { this.shownAt = Date.now(); return new Promise((res) => { this.close = () => { this.closed = true; this.closedAt = Date.now(); res() } }) }
  }
  class Timer { constructor() { this.timeInterval = 0 } schedule(cb) { setTimeout(cb, this.timeInterval >= 2000 ? this.timeInterval / 5 : this.timeInterval) } }   // 긴 기다림만 5배 빠르게
  class Alert { constructor() { this.actions = [] } addAction(t) { this.actions.push(t) } addCancelAction(t) { this.cancel = t } async present() { w.alerts.push({ title: this.title, message: this.message, actions: this.actions }); return w.alertPick } }
  class UITableRow { constructor() { this.cells = [] } addText(t, s) { this.cells.push({ t, s }); return {} } addButton(t) { const b = { title: t }; this.cells.push(b); return b } }
  class UITable { constructor() { this.rows = [] } addRow(r) { this.rows.push(r) } async present() { w.tables.push(this) } }
  Object.assign(globals, { WebView, Timer, Alert, UITable, UITableRow })
  w.start = () => { env.completed = false; return new AsyncFunction(...Object.keys(globals), CODE)(...Object.values(globals)) }
  w.store = () => JSON.parse(fs.readFileSync(path.join(dir, "inventory_center_store.json"), "utf8"))
  w.uiFile = () => JSON.parse(fs.readFileSync(path.join(dir, "inventory_center_ui.json"), "utf8"))
  return w
}
const text = (ui) => ui.page.evaluate(() => document.body.innerText)
const helloed = (ui) => until(() => ui.calls.filter((c) => c.cb).length >= 2, "화면의 첫 인사")
const shot = async (ui, name, full) => {
  if (!shotsAt) return
  if (full) { const h = await ui.page.evaluate(() => { const v = document.getElementById("view"); return v.scrollHeight }); await ui.page.setViewportSize({ width: 390, height: Math.max(844, h) }); await wait(150) }
  await ui.page.screenshot({ path: path.join(shotsAt, name + ".png") })
  if (full) await ui.page.setViewportSize({ width: 390, height: 844 })
}

;(async () => {
  const browser = await chromium.launch()
  let w, ui
  try {
    console.log("바탕: " + path.basename(BASE) + " · 완성본 " + Math.round(CODE.length / 1024) + "KB · 윙 상품 " + ITEMS.length + "개")

    console.log("1. 처음 열기 → 불러오기 (로그인이 살아 있을 때)")
    w = world(browser)
    await w.start()
    ui = await until(() => w.uis[0] && w.uis[0].shownAt && w.uis[0], "화면 뜨기")
    ok(ui.calls[0] && ui.calls[0].cb && !ui.calls[0].shown, "화면의 말을 기다리는 호출을 띄우기 전에 걸어 둠")
    ok((await text(ui)).includes("재고를 불러와 주세요"), "처음에는 불러오기 안내가 보임")
    await shot(ui, "0-처음")
    await helloed(ui)
    ok(ui.calls.every((c) => c.cb), "화면이 말을 걸기 전에는 앱이 먼저 말하지 않음")
    await ui.page.click(".say.act")
    await until(async () => (await text(ui)).includes("확인할 상품"), "불러온 뒤 화면")
    ok(w.wings.length === 1 && !w.wings[0].shownAt && w.wings[0].searches === 1, "윙을 한 번만 읽고, 로그인 창은 띄우지 않음")
    ok(w.store().items.length === ITEMS.length && !!w.store().fetchedAt, "저장: 상품 " + ITEMS.length + "개 + 불러온 때")
    ok((await text(ui)).includes("불러왔어요 · " + ITEMS.length + "개"), "화면에 '불러왔어요' 알림")
    await wait(400); await shot(ui, "1-관제", true)

    console.log("2. 상품 눌러서 내 창고 재고 고치기")
    const sku = await ui.page.getAttribute("#view [data-act=sku]", "data-sku")
    const before = w.store().settings[sku]
    await ui.page.click("#view [data-act=sku]")
    await until(() => ui.page.evaluate(() => document.getElementById("sheet").className === "on"), "상품 창")
    await wait(450); await shot(ui, "2-상품")
    await ui.page.click('[data-act=step][data-d="10"]')
    await until(() => w.store().settings[sku].wh === before.wh + 10, "창고 +10 저장")
    const after = w.store().settings[sku]
    ok(after.wh === before.wh + 10 && after.lead === before.lead && after.cost === before.cost, "창고만 +10, 리드타임·원가는 그대로 (" + JSON.stringify(after) + ")")
    await ui.page.fill("#e-lead", "33"); await ui.page.dispatchEvent("#e-lead", "change")
    await until(() => w.store().settings[sku].lead === 33, "리드타임 저장")
    ok(w.store().settings[sku].lead === 33 && w.store().items.length === ITEMS.length, "리드타임 33일 저장, 불러온 재고는 그대로")
    await ui.page.click("#sheet [data-act=close]")

    console.log("3. 화이트·다크 바꾸기, 탭 넘기기, 닫기")
    const th0 = await ui.page.evaluate(() => document.documentElement.dataset.theme)
    await ui.page.click("[data-act=theme]")
    await until(() => w.uiFile().theme && w.uiFile().theme !== th0, "모드 저장")
    ok(true, "모드 저장: " + th0 + " → " + w.uiFile().theme)
    await ui.page.click('#dock [data-v=stock]'); await wait(200); await shot(ui, "3-재고", true)
    await ui.page.click('#dock [data-v=stats]'); await wait(200); await shot(ui, "4-분석", true)
    ok(ui.errors.length === 0, "화면 오류 없음" + (ui.errors.length ? ": " + ui.errors[0] : ""))
    ui.close()
    await until(() => w.env.completed, "끝내기")
    ok(w.uis.length === 1 && w.alerts.length === 0, "닫으면 그대로 끝남")

    console.log("4. 다시 열기 → 로그인이 풀렸을 때 불러오기")
    w = world(browser, { dir: w.dir, wing: { loggedIn: false } })
    await w.start()
    ui = await until(() => w.uis[0] && w.uis[0].shownAt && w.uis[0], "화면 뜨기")
    ok((await ui.page.evaluate(() => document.documentElement.dataset.theme)) === w.uiFile().theme, "고른 모드로 열림")
    ok((await text(ui)).includes("확인할 상품"), "지난번 재고가 바로 보임")
    await helloed(ui)
    await ui.page.click(".tools [data-act=refresh]")
    let wing = await until(() => w.wings[0] && w.wings[0].shownAt && w.wings[0], "로그인 창")
    ok(await ui.page.evaluate(() => document.getElementById("app").classList.contains("loading")), "기다리는 동안 '불러오는 중' 표시")
    await shot(ui, "5-불러오는중")
    await wait(700); w.wing.loggedIn = true                                  // 사람이 로그인함
    await until(() => wing.read && (BASE.endsWith("fake-base.js") || wing.banners.some((b) => b.includes("다 불러왔어요"))), "로그인 뒤 읽기")
    const n = ui.calls.length
    await wait(300); wing.close()                                           // 사람이 윙 창을 닫음
    await until(async () => (await text(ui)).includes("불러왔어요 · "), "화면에 결과")
    const reply = ui.calls.slice(n).find((c) => !c.cb)
    ok(reply && reply.at - wing.closedAt >= 550, "윙 창이 닫히고 0.6초 뒤에 화면에 알림 (" + (reply ? reply.at - wing.closedAt : "?") + "ms)")
    ok(!(await ui.page.evaluate(() => document.getElementById("app").classList.contains("loading"))), "'불러오는 중' 표시가 걷힘")

    console.log("5. 로그인하지 않고 닫았을 때")
    w.wing.loggedIn = false
    await ui.page.click(".tools [data-act=refresh]")
    wing = await until(() => w.wings[1] && w.wings[1].shownAt && w.wings[1], "로그인 창")
    await wait(500); wing.close()
    await until(async () => (await text(ui)).includes("불러오지 못했어요"), "실패 안내")
    ok((await text(ui)).includes("로그인"), "이유를 알려 줌")
    await wait(450); await shot(ui, "6-실패")
    ok(w.store().items.length === ITEMS.length, "실패해도 지난번 재고는 그대로")

    console.log("6. 불러오는 도중에 화면을 닫았을 때 → 결과를 들고 다시 열림")
    await ui.page.click("#sheet [data-act=refresh]")
    wing = await until(() => w.wings[2] && w.wings[2].shownAt && w.wings[2], "로그인 창")
    ui.close()                                                              // 화면이 먼저 닫힘
    await wait(600); w.wing.loggedIn = true
    await until(() => wing.read, "로그인 뒤 읽기"); await wait(700); wing.close()
    const ui2 = await until(() => w.uis[1] && w.uis[1].shownAt && w.uis[1], "화면 다시 뜨기")
    await until(async () => (await text(ui2)).includes("불러왔어요 · " + ITEMS.length + "개"), "다시 뜬 화면의 알림")
    ok(true, "화면이 다시 열리고 '불러왔어요' 알림")
    ok(!w.env.completed, "다시 열린 화면이 떠 있는 동안은 끝나지 않음")
    ok(ui2.errors.length === 0 && ui.errors.length === 0, "화면 오류 없음")
    await helloed(ui2)
    ui2.close()
    await until(() => w.env.completed, "끝내기")
    ok(w.uis.length === 2 && w.alerts.length === 0, "닫으면 끝남")

    console.log("7. 화면이 안 뜰 때 → 물어보고 간단한 목록")
    w = world(browser, { dir: w.dir, stuck: true, alertPick: 1 })
    await w.start()
    await until(() => w.env.completed, "끝내기", 20000)
    ok(w.alerts.length === 1 && w.alerts[0].actions.length === 2, "알림: " + (w.alerts[0] && w.alerts[0].title))
    ok(w.tables.length === 1 && w.tables[0].rows.length > 3, "간단한 목록 " + (w.tables[0] ? w.tables[0].rows.length : 0) + "줄")

    console.log("8. 위젯")
    let html = "<body style='margin:0;padding:24px;background:#3a3a44;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start'>"
    const sizes = { small: [158, 158], medium: [338, 158], large: [338, 354] }
    for (const fresh of [false, true]) {
      for (const fam of ["small", "medium", "large", "accessoryInline", "accessoryCircular", "accessoryRectangular"]) {
        const x = world(browser, { dir: fresh ? undefined : w.dir, config: { runsInWidget: true, widgetFamily: fam } })
        await x.start(); await until(() => x.env.completed, "위젯")
        const texts = []; const walk = (n) => { if (n.type === "text") texts.push(n.text); (n.children || []).forEach(walk) }; walk(x.env.widget)
        ok(texts.length > 0 && texts.every((t) => !/undefined|NaN|null/.test(t)), (fresh ? "처음 " : "") + fam + ": " + texts.join(" | ").slice(0, 110))
        if (sizes[fam]) html += widgetHTML(x.env.widget, sizes[fam][0], sizes[fam][1], true)
      }
    }
    if (shotsAt) { const p = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 2 }); await p.setContent(html + "</body>"); await p.screenshot({ path: path.join(shotsAt, "7-위젯.png"), fullPage: true }); await p.close() }

    console.log("9. 아이폰에서 화면 입히기 (install.js)")
    {
      const dist = path.join(__dirname, "..", "dist", "section4.js")
      ok(fs.existsSync(dist) && fs.readFileSync(dist, "utf8") === section4() + "\n", "dist/section4.js 가 지금 소스와 같음 (다르면 node build.js)")
      const install = fs.readFileSync(path.join(__dirname, "..", "install.js"), "utf8")
      const base = fs.readFileSync(BASE, "utf8")
      const phone = async (files, net) => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "center-phone-"))
        for (const k of Object.keys(files)) fs.writeFileSync(path.join(dir, k), files[k])
        const { env, globals } = makeEnv({ dir, request: async () => { if (!net) throw new Error("no network"); return fs.readFileSync(dist, "utf8") } })
        globals.module.filename = path.join(dir, "설치.js"); fs.writeFileSync(globals.module.filename, install)
        const go = () => new AsyncFunction(...Object.keys(globals), install)(...Object.values(globals))
        return { dir, env, go, read: (k) => fs.readFileSync(path.join(dir, k), "utf8") }
      }
      let ph = await phone({ "재고센터.js": base, "다른것.js": "console.log(1)\n", "메모.txt": "x" }, true)
      await ph.go()
      ok(ph.read("재고센터.js") === CODE, "재고 스크립트의 4번만 바뀜 (컴퓨터에서 조립한 완성본과 똑같음)")
      ok(ph.read("다른것.js") === "console.log(1)\n" && ph.read("설치.js") === install, "다른 스크립트는 건드리지 않음")
      ok(ph.read("inventory_center_original_재고센터.js.txt") === base, "원래 스크립트를 따로 보관")
      ok(ph.env.alerts.length === 1 && ph.env.alerts[0].title === "새 화면을 입혔어요" && ph.env.alerts[0].message.includes("재고센터"), "알림: " + ph.env.alerts[0].title)
      await ph.go()
      ok(ph.read("재고센터.js") === CODE && ph.read("inventory_center_original_재고센터.js.txt") === base, "한 번 더 눌러도 그대로, 보관해 둔 원래 것도 그대로")
      ph = await phone({ "다른것.js": "console.log(1)\n" }, true); await ph.go()
      ok(ph.env.alerts[0].title === "재고 스크립트를 못 찾았어요" && ph.read("다른것.js") === "console.log(1)\n", "재고 스크립트가 없으면 알려 주고 아무것도 안 바꿈")
      ph = await phone({ "재고센터.js": base }, false); await ph.go()
      ok(ph.env.alerts[0].title === "내려받지 못했어요" && ph.read("재고센터.js") === base, "인터넷이 안 되면 아무것도 안 바꿈")
    }

    console.log("10. 공개 저장소에 실제 정보가 섞이지 않았는지")
    {
      const bad = new RegExp(["\\uCEE4\\uBC84\\uD558\\uC6B0\\uC2A4", "\\uCF54\\uCF54\\uB204\\uB9AC", "\\uC704\\uB300\\uD55C\\uC5EC\\uC815"].join("|"))
      const all = []; const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : all.push(path.join(d, e.name)))); walk(path.join(__dirname, ".."))
      const hit = all.filter((f) => bad.test(fs.readFileSync(f, "utf8")))
      ok(hit.length === 0, "실제 상호·상품 이름 없음 (파일 " + all.length + "개)" + (hit.length ? ": " + hit.join(", ") : ""))
      const dist = fs.readFileSync(path.join(__dirname, "..", "dist", "section4.js"), "utf8")
      ok(!/password|passwd|otp|document\.cookie|localStorage/i.test(dist) && !/https?:\/\//.test(dist), "화면 부분에 로그인 정보를 다루는 코드·바깥 주소 없음")
    }
  } catch (e) {
    failed++; console.log("  ✗ " + (e && e.stack || e))
    try { console.log("    [그때 화면] " + (await text(ui)).replace(/\s+/g, " ").slice(0, 300)); console.log("    [주고받은 말] " + JSON.stringify(ui.calls.slice(-6)) + " 오류 " + JSON.stringify(ui.errors)); console.log("    [윙] " + JSON.stringify(w.wings.map((x) => ({ s: x.searches, shown: !!x.shownAt, closed: !!x.closed })))) } catch (x) {}
  }
  await browser.close()
  console.log(failed ? "\n실패 " + failed + "개" : "\n모두 통과")
  process.exit(failed ? 1 : 0)
})()
