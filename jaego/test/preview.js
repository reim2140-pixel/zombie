// 실제 브라우저로 화면을 띄워 눌러 보고 스크린샷을 남깁니다 (앱 본체와 화면이 말을 주고받는 것까지).
// 사용: node build.js && node test/preview.js <출력폴더>
process.env.TZ = "Asia/Seoul"
const fs = require("fs")
const os = require("os")
const path = require("path")
const { chromium } = require("playwright")
const { makeEnv, load, CODE_PATH } = require("./mock")
const F = require("./fixtures")
const FW = require("./fakewing")
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

const out = process.argv[2] || path.join(os.tmpdir(), "jaego-preview")
fs.mkdirSync(out, { recursive: true })
let pass = 0, fail = 0
const ok = (name, cond, info) => { if (cond) pass++; else { fail++; console.log("FAIL", name, info === undefined ? "" : JSON.stringify(info)) } }
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b })
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "jaego-pv-"))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (fn, ms) => { const end = Date.now() + (ms || 8000); for (;;) { let v = null; try { v = await fn() } catch (e) {} if (v) return v; if (Date.now() > end) return null; await sleep(80) } }
const VIEW = { width: 393, height: 852 }

async function seed(dir, state) {
  const { api } = await load({ dir })
  api.Store.init()
  if (state) api.Store.save(state)
  return api
}
// 스크립트를 실제처럼 실행하되, 화면(WebView)은 진짜 브라우저 페이지로 띄웁니다
async function open(browser, dir, opts) {
  opts = opts || {}
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, timezoneId: "Asia/Seoul", locale: "ko-KR", hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()) })
  await page.clock.install({ time: new Date(F.NOW) })   // 화면의 시계는 시험 기준 시각에서 시작해 제 속도로 흐릅니다
  // 앱이 만드는 화면들: loadHTML 로 만든 것은 재고 화면(같은 페이지), loadURL 로 만든 것은 윙 화면(새 페이지)
  const V = { mainShown: 0, mainClose: null, wingShown: 0, wingClose: null, wing: null, wingFail: opts.wingPresentFails || 0 }
  class PWView {
    async loadHTML(html) {
      this.kind = "main"; this.page = page
      if (V.mainShown) await page.goto("about:blank")      // 재고 화면을 다시 열 때: 진짜 폰처럼 새 화면에서 시작
      await page.setContent(html, { waitUntil: "load" })
    }
    async loadURL(url) {
      this.kind = "wing"
      if (!this.page) {
        this.page = V.wing = await ctx.newPage()
        this.page.on("request", (r) => { try { if (r.isNavigationRequest() && this.shouldAllowRequest) this.shouldAllowRequest({ url: r.url() }) } catch (e) {} })
      }
      await this.page.goto(url, { waitUntil: "load" })
    }
    evaluateJavaScript(js, wait) {
      if (!wait) return this.page.evaluate((code) => (0, eval)(code), js)
      return this.page.evaluate((code) => new Promise((res) => { window.completion = res; (0, eval)(code) }), js)
    }
    present() {
      if (this.kind === "wing") {
        if (V.wingFail > 0) { V.wingFail--; return Promise.resolve() }      // 재고 화면 위에 윙을 띄우지 못하는 경우
        return new Promise((res) => { V.wingClose = res; V.wingAt = Date.now(); V.wingShown++ })
      }
      return new Promise((res) => { V.mainClose = res; V.mainShown++ })
    }
  }
  const { env, globals } = makeEnv(Object.assign({ dir, config: { runsInApp: true }, WebView: PWView, realTimers: true }, opts))
  const done = new AsyncFunction(...Object.keys(globals), fs.readFileSync(CODE_PATH, "utf8"))(...Object.values(globals))
  await until(() => V.mainShown > 0)
  const data = () => JSON.parse(fs.readFileSync(path.join(dir, "jaego-data", "data.json"), "utf8"))
  const sku = (id) => data().skus.find((s) => s.sku === id)
  return {
    page, env, errors, data, sku,
    shot: async (name) => { await page.waitForTimeout(420); await page.screenshot({ path: path.join(out, name + ".png") }) },
    text: (sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? el.textContent.replace(/\s+/g, " ").trim() : null }, sel),
    count: (sel) => page.evaluate((s) => document.querySelectorAll(s).length, sel),
    sheetOpen: () => page.evaluate(() => document.getElementById("app").classList.contains("sheet")),
    file: (name, buffer) => page.setInputFiles("#file", { name, mimeType: /json$/.test(name) ? "application/json" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer }),
    V, ctx,
    wing: () => V.wing,
    wingShown: (n) => until(() => V.wingShown >= (n || 1), 20000),           // 윙 화면이 사람에게 보일 때까지
    // 사람이 윙 화면을 닫음 (사람은 화면이 뜨고 1초 안에 닫지 못합니다: 앱은 바로 닫히면 '띄우지 못함'으로 봅니다)
    wingClose: async () => { const wait = 1400 - (Date.now() - V.wingAt); if (wait > 0) await sleep(wait); const c = V.wingClose; V.wingClose = null; if (c) c() },
    mainClose: () => { const c = V.mainClose; V.mainClose = null; if (c) c() },   // 사람이 재고 화면을 닫음
    finish: async () => { if (V.mainClose) V.mainClose(); await Promise.race([done, sleep(3000)]); await ctx.close(); return env },
  }
}
// 가져오기 창 열기 (맨 위 ↻ 단추는 '윙에서 가져오기'라서, 파일 가져오기는 설정에서 엽니다)
const openImport = async (page) => { if (await page.evaluate(() => document.getElementById("app").classList.contains("sheet"))) await page.click('#sheet [data-act="close"]'); await page.click('#dock [data-tab="set"]'); await page.click('.set[data-act="import"]') }
const rowsWith = (change, add) => F.baseRows().map((r) => Object.assign(r, change[r.sku] || {})).concat(add || [])

;(async () => {
  const browser = await chromium.launch()
  const { api } = await load({ dir: tmp() })
  const C = api.Core

  // ===== 1. 저장된 재고로 열기: 보기 · 고치기 · 동기화 =====
  {
    const dir = tmp()
    await seed(dir, C.fromSnapshot(F.snapshot(), { store: "하늘상회", theme: "light" }))
    const xlPick = path.join(dir, "inventory_health_sku_info_20261227080000.xlsx")
    fs.writeFileSync(xlPick, F.xlsx(F.grid(rowsWith({ "90000006": { rg: 110, inb: 0 } }))))
    const s = await open(browser, dir, { pick: xlPick })
    const { page } = s

    // --- 관제 ---
    eq("관제: 묶인 자본", await s.text(".hv b"), "3,156,000")
    eq("관제: 가게 이름", await s.text(".brand span"), "하늘상회")
    eq("관제: 쿠팡/창고 나눔", [await s.text(".lg div:nth-child(1) b"), await s.text(".lg div:nth-child(2) b")], ["150만원47%", "166만원53%"])
    eq("관제: 타일", [await s.text(".tile.order .v"), await s.text(".tile.inbound .v"), await s.text(".tile.surge .v"), await s.text(".tile.cost .v")], ["2건", "1건", "2건", "1건"])
    eq("관제: 춘절 D-day", await s.text(".cny .dd"), "D-21")
    eq("관제: 할 일 수 (원가1 발주2 입고1 춘절1 급증2)", await s.count(".todo"), 7)
    eq("관제: 아래 메뉴 배지", await s.text("#dock .cnt"), "3")
    eq("관제: 동기화 줄", await s.text(".sync span"), "쿠팡 윙 12/25 23:05 기준")
    eq("관제: 기본은 화이트", await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "light")
    await s.shot("light-1-home")
    await page.evaluate(() => { document.getElementById("view").scrollTop = 520 }); await s.shot("light-2-home-todo")
    await page.evaluate(() => { document.getElementById("view").scrollTop = 99999 }); await s.shot("light-3-home-cats")
    eq("관제: 카테고리 수", await s.count(".cat"), 3)

    // --- 앱 본체와 연결: 화면이 인사했고, 알림창은 없음 ---
    ok("연결: 화면이 인사를 보냄", await until(() => page.evaluate(() => helloed === true), 6000))

    // --- 재고 목록 ---
    await page.click(".tile.order")
    eq("재고: 발주 필터", await s.count(".row"), 2)
    await page.click('.chip[data-act="f"][data-f="all"]')
    eq("재고: 전체 (같은 상품에 파는 옵션이 있으면 재고 없는 옵션도 함께)", await s.count(".row"), 6)
    eq("재고: 묶음 순서 (알림 있는 것 먼저, 그다음 자본 큰 순)", await page.evaluate(() => Array.from(document.querySelectorAll(".gh b")).map((x) => x.textContent)), ["포근 쿠션커버", "말랑 방석", "원목 선반"])
    await s.shot("light-4-stock")
    await page.click('.chips [data-cat="선반"]')
    eq("재고: 카테고리 필터", await s.count(".row"), 1)
    await page.click('.chips [data-cat=""]')

    // --- 상품 상세 + 창고 재고 수정 ---
    await page.click('.row[data-sku="90000001"]')
    ok("상세: 창이 열림", await s.sheetOpen())
    eq("상세: 알림 (입고 + 급증)", [await s.count("#sheet .note.inbound"), await s.count("#sheet .note.surge"), await s.count("#sheet .note.order")], [1, 1, 0])
    eq("상세: 재고 셋", await page.evaluate(() => Array.from(document.querySelectorAll("#sheet .trio b")).map((x) => x.textContent)), ["40", "0", "200"])
    eq("상세: 소진 일수", await s.text("#sheet .runway .rv b"), "80일치")
    await s.shot("light-5-sku")
    await page.click('#sheet [data-act="wh"]')
    await s.shot("light-6-wh")
    await page.click('#sheet [data-act="whd"][data-n="50"]')
    eq("창고 수정: +50", await page.inputValue("#whv"), "250")
    await page.click('#sheet [data-act="whr"][data-r="중국 입고"]')
    eq("창고 수정: 이유를 골라도 숫자는 그대로", await page.inputValue("#whv"), "250")
    await page.click('#sheet [data-act="whsave"]')
    eq("창고 수정: 상세로 돌아옴", await page.evaluate(() => Array.from(document.querySelectorAll("#sheet .trio b")).map((x) => x.textContent)), ["40", "0", "250"])
    ok("창고 수정: 아이폰에 저장됨", await until(() => s.sku("90000001").whStock === 250))
    eq("창고 수정: 기록", (({ label, delta, reason }) => [label, delta, reason])(s.data().whLogs[0]), ["포근 쿠션커버 (아이보리)", 50, "중국 입고"])
    // 직접 입력
    await page.click('#sheet [data-act="wh"]')
    await page.fill("#whv", "200")
    eq("창고 수정: 직접 입력 안내", await s.text("#whh"), "지금 250개 → 200개 (-50)")
    await page.click('#sheet [data-act="whsave"]')
    ok("창고 수정: 직접 입력 저장", await until(() => s.sku("90000001").whStock === 200))
    await page.click('#sheet [data-act="close"]')
    ok("상세: 닫힘", !(await s.sheetOpen()))

    // --- 원가 · 리드타임 ---
    await page.click('.row[data-sku="90000004"]')
    eq("원가 미입력: 안내", await s.count("#sheet .note.cost"), 1)
    await page.fill('#sheet [data-edit="cost"]', "5500")
    eq("원가: 쉼표 표시", await page.inputValue('#sheet [data-edit="cost"]'), "5,500")
    await page.locator('#sheet [data-edit="cost"]').blur()
    ok("원가: 저장", await until(() => s.sku("90000004").unitCostKrw === 5500))
    eq("원가: 안내 사라짐", await s.count("#sheet .note.cost"), 0)
    await page.fill('#sheet [data-edit="lead"]', "10")
    await page.locator('#sheet [data-edit="lead"]').blur()
    ok("리드타임: 저장", await until(() => s.sku("90000004").leadTimeDays === 10))
    eq("리드타임 10일이면 발주선 17일 → 16.8일치는 여전히 발주", await s.count("#sheet .note.order"), 1)
    // 창을 아래로 쓸어내려 닫기
    await page.evaluate(() => {
      const el = document.getElementById("sheet"); el.scrollTop = 0   // 내용을 읽어 내려간 상태에서는 닫히지 않고 평소처럼 움직입니다
      const g = el.querySelector(".grab"), r = g.getBoundingClientRect()
      const fire = (type, y) => { const t = new Touch({ identifier: 1, target: g, clientX: r.left + 10, clientY: y }); el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === "touchend" ? [] : [t], changedTouches: [t] })) }
      fire("touchstart", r.top + 2); fire("touchmove", r.top + 60); fire("touchmove", r.top + 260); fire("touchend", r.top + 260)
    })
    ok("상세: 쓸어내려 닫기", await until(async () => !(await s.sheetOpen()), 1500))
    await page.click('#dock [data-tab="home"]')
    eq("관제: 원가 입력 뒤 타일·자본", [await s.text(".tile.cost .v"), await s.text(".hv b")], ["0건", "3,222,000"])

    // --- 다크 모드 ---
    await page.click('.top [data-act="theme"]')
    eq("다크: 전환", await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark")
    ok("다크: 저장", await until(() => s.data().theme === "dark"))
    await s.shot("dark-1-home")
    await page.click('#dock [data-tab="stock"]'); await s.shot("dark-4-stock")
    await page.click('.row[data-sku="90000001"]'); await s.shot("dark-5-sku")
    await page.click('#sheet [data-act="close"]')
    await page.click('#dock [data-tab="set"]'); await s.shot("dark-8-set")
    await page.click('.seg [data-v="light"]')
    eq("화이트로 되돌림", await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "light")
    await s.shot("light-8-set")

    // --- 엑셀 동기화: 입고중이 150 늘면 창고에서 150 차감 ---
    await openImport(page)
    await s.shot("light-9-import")
    await s.file("inventory_health_sku_info_20261226090000.xlsx", F.xlsx(F.grid(rowsWith({ "90000001": { rg: 35, inb: 150 } }))))
    ok("엑셀: 미리보기가 열림", await until(() => s.count("#sheet .sumrow")))
    eq("엑셀: 미리보기 숫자 (변동·차감·새 상품·확인)", await page.evaluate(() => Array.from(document.querySelectorAll("#sheet .sumrow b")).map((x) => x.textContent)), ["1", "1", "0", "0"])
    eq("엑셀: 차감 내용", await s.text("#sheet .chg span"), "창고 200→50 (-150)")
    await s.shot("light-10-sync")
    eq("엑셀: 반영 전에는 그대로", s.sku("90000001").whStock, 200)
    await page.click('#sheet [data-act="syncok"]')
    ok("엑셀: 반영 → 저장", await until(() => s.sku("90000001").whStock === 50 && s.sku("90000001").inbound === 150))
    eq("엑셀: 자동 차감 기록", (({ label, delta, reason }) => [label, delta, reason])(s.data().whLogs[0]), ["포근 쿠션커버 (아이보리)", -150, "쿠팡 그로스 입고 자동 차감"])
    eq("엑셀: 기준 시각은 파일 이름에서", [s.data().syncTime, s.data().syncs.length], ["2026-12-26 09:00", 1])
    // 입고 완료(입고중 → 판매가능): 다시 빼지 않음
    await openImport(page)
    await s.file("inventory_health_sku_info_20261226210000.xlsx", F.xlsx(F.grid(rowsWith({ "90000001": { rg: 180, inb: 0 } })), "inline"))
    ok("엑셀(칸 안 글자 방식): 미리보기", await until(() => s.count("#sheet .sumrow")))
    eq("엑셀: 입고 완료는 이중 차감 없음", await page.evaluate(() => Array.from(document.querySelectorAll("#sheet .sumrow b")).map((x) => x.textContent)), ["1", "0", "0", "0"])
    await page.click('#sheet [data-act="syncok"]')
    ok("엑셀: 창고 그대로", await until(() => s.sku("90000001").rgStock === 180 && s.sku("90000001").whStock === 50))
    // 새 상품 + 소폭 증가
    await openImport(page)
    await s.file("inventory_health_sku_info_20261227080000.xlsx", F.xlsx(F.grid(rowsWith({ "90000001": { rg: 182, inb: 0 } }, [{ sku: "90000008", pid: "70000002", name: "말랑 방석 사계절 의자 방석", opt: "핑크", rg: 30, inb: 0 }]))))
    ok("엑셀: 미리보기", await until(() => s.count("#sheet .sumrow")))
    eq("엑셀: 새 상품 1 · 확인 필요 1", await page.evaluate(() => Array.from(document.querySelectorAll("#sheet .sumrow b")).map((x) => x.textContent)), ["1", "0", "1", "1"])
    await s.shot("light-11-sync-new")
    await page.click('#sheet [data-act="syncok"]')
    ok("새 상품: 추가되고 원가는 0", await until(() => s.sku("90000008") && s.sku("90000008").unitCostKrw === 0 && s.sku("90000008").name === "말랑 방석"))
    await page.click('#dock [data-tab="home"]')
    eq("새 상품: 원가 입력 알림", await s.text(".tile.cost .v"), "1건")
    await page.click('#dock [data-tab="log"]')
    eq("기록: 확인 필요 단추", await s.text('.log.rev [data-act="revyes"]'), "창고에서 2개 빼기")
    await s.shot("light-7-log")
    await page.click('.log.rev [data-act="revyes"]')
    ok("기록: 확인 → 창고에서 뺌", await until(() => s.sku("90000001").whStock === 48 && s.data().whLogs[0].delta === -2))
    await page.click('.chip[data-act="logf"][data-f="manual"]')
    eq("기록: 직접 수정만", await s.count(".log"), 3)

    // --- 다른 방법들 ---
    await openImport(page)
    await page.click("#sheet details summary")
    await page.click('#sheet [data-act="pickalt"]')
    ok("다른 방법으로 고르기: 미리보기", await until(() => s.count("#sheet .sumrow"), 6000))
    eq("다른 방법으로 고르기: 순증가 50 → 창고 60 에서 차감", await s.text("#sheet .chg span"), "창고 60→10 (-50)")
    await page.click('#sheet [data-act="close"]')
    s.env.pasteboard = JSON.stringify(F.snapshot())
    await openImport(page)
    await page.click("#sheet details summary")
    await page.click('#sheet [data-act="paste"]')
    ok("붙여넣기: 스냅샷 창", await until(() => s.count('#sheet [data-act="snapsync"]'), 6000))
    await s.shot("light-12-snap")
    await page.click('#sheet [data-act="snapsync"]')
    ok("스냅샷 수치만 반영: 미리보기", await until(() => s.count("#sheet .sumrow")))
    await page.click('#sheet [data-act="close"]')
    // 스냅샷 파일을 골라 전체 바꾸기
    await openImport(page)
    await s.file("inventory_snapshot.json", Buffer.from(JSON.stringify(F.snapshot())))
    ok("스냅샷 파일: 창", await until(() => s.count('#sheet [data-act="snapall"]')))
    await page.click('#sheet [data-act="snapall"]')
    ok("스냅샷 전체 바꾸기: 저장 (가게 이름은 유지)", await until(() => s.sku("90000001").whStock === 200 && !s.sku("90000008") && s.data().store === "하늘상회"))

    // --- 숨기기 · 직접 추가 · 내보내기 ---
    await page.click('#dock [data-tab="stock"]')
    await page.click('.row[data-sku="90000006"]')
    await page.click('#sheet [data-act="hide"]')
    ok("숨기기: 저장", await until(() => s.data().hiddenSkus.indexOf("90000006") >= 0))
    await page.click('#dock [data-tab="home"]')
    eq("숨기기: 자본에서 빠짐", await s.text(".hv b"), "1,356,000")
    await page.click('#dock [data-tab="set"]')
    await page.click('.set[data-act="hidden"]')
    eq("숨긴 상품 관리: 2개", await s.count('#sheet [data-act="shows"]'), 2)
    await page.click('#sheet [data-act="shows"][data-sku="90000006"]')
    ok("다시 보기: 저장", await until(() => s.data().hiddenSkus.indexOf("90000006") < 0))
    await page.click('#sheet [data-act="close"]')
    await page.click('.set[data-act="add"]')
    await page.fill("#a-name", "새 러그"); await page.fill("#a-opt", "단품"); await page.fill("#a-cat", "러그"); await page.fill("#a-wh", "30"); await page.fill("#a-cost", "8000")
    await s.shot("light-13-add")
    await page.click('#sheet [data-act="addsave"]')
    ok("직접 추가: 저장", await until(() => s.data().skus.some((x) => x.name === "새 러그" && x.custom && x.whStock === 30 && x.unitCostKrw === 8000)))
    await page.click('#dock [data-tab="set"]')
    await page.click('.set[data-act="add"]')
    await page.fill("#a-name", "아직 없는 상품")
    await page.click('#sheet [data-act="addsave"]')
    eq("재고·판매 없는 상품 묶음은 따로 접힘 (추가 직후에는 펼쳐 보여 줌)", [await s.text('.fold[data-act="idle"]'), await s.count(".row")], ["재고도 판매도 없는 상품 1개 접기", 8])
    await page.click('.fold[data-act="idle"]')
    eq("접기", await s.count(".row"), 7)
    await page.click('#dock [data-tab="set"]')
    await page.fill("#store", "하늘상회 2호점"); await page.locator("#store").blur()
    ok("가게 이름: 저장", await until(() => s.data().store === "하늘상회 2호점"))
    await page.click('.set[data-act="export"]')
    ok("내보내기: 파일 + 복사", await until(() => fs.existsSync(path.join(dir, "jaego-data", "export")) && fs.readdirSync(path.join(dir, "jaego-data", "export")).length === 1 && JSON.parse(s.env.pasteboard).skus.length === 9))
    eq("내보내기: 스냅샷 모양", Object.keys(JSON.parse(s.env.pasteboard)), ["generated_at", "sync_time", "source_excel", "hidden_skus", "hidden_groups", "wh_logs", "skus"])
    // 엑셀이 아닌 파일
    await openImport(page)
    await s.file("memo.xlsx", Buffer.from("이건 엑셀이 아님"))
    ok("엑셀이 아닌 파일: 안내만 하고 그대로", await until(async () => /엑셀/.test(await s.text("#toast"))))
    await page.click('#sheet [data-act="close"]')

    const env = await s.finish()
    eq("1: 화면 오류 없음", s.errors, [])
    eq("1: 알림창 없음", env.alerts, [])
  }

  // ===== 2. 처음 실행: 빈 화면 → 스냅샷 불러오기 =====
  {
    const dir = tmp()
    await seed(dir, null)
    const s = await open(browser, dir)
    const { page } = s
    eq("처음: 안내 화면", await s.text(".onb h1"), "재고 관제센터")
    eq("처음: 아래 메뉴 숨김", await page.evaluate(() => document.getElementById("dock").style.display), "none")
    await s.shot("light-0-first")
    await s.file("inventory_snapshot_for_test.json", Buffer.from(JSON.stringify(F.snapshot())))
    ok("처음: 스냅샷 창", await until(() => s.count('#sheet [data-act="snapall"]')))
    eq("처음: 빈 상태에서는 '불러오기' 하나만", await s.count('#sheet [data-act="snapsync"]'), 0)
    await page.click('#sheet [data-act="snapall"]')
    eq("처음: 불러온 뒤 관제 화면", await s.text(".hv b"), "3,156,000")
    ok("처음: 저장", await until(() => fs.existsSync(path.join(dir, "jaego-data", "data.json")) && s.data().skus.length === 7))
    eq("처음: 숨김·기록도 함께", [s.data().hiddenSkus, s.data().whLogs.length], [["90000007"], 2])
    const env = await s.finish()
    eq("2: 화면 오류 없음", s.errors, [])
    eq("2: 알림창 없음", env.alerts, [])
  }
  // ===== 3. 빈 상태에서 엑셀만으로 시작 =====
  {
    const dir = tmp()
    await seed(dir, null)
    const s = await open(browser, dir)
    await s.file("inventory_health_sku_info_20261226090000.xlsx", F.xlsx(F.grid(F.baseRows())))
    ok("엑셀로 시작: 미리보기", await until(() => s.count("#sheet .sumrow")))
    eq("엑셀로 시작: 새 상품 6", await s.page.evaluate(() => document.querySelectorAll("#sheet .sumrow b")[2].textContent), "6")
    await s.page.click('#sheet [data-act="syncok"]')
    ok("엑셀로 시작: 저장", await until(() => fs.existsSync(path.join(dir, "jaego-data", "data.json")) && s.data().skus.length === 6))
    eq("엑셀로 시작: 원가 입력 알림 6건", await s.text(".tile.cost .v"), "6건")
    await s.finish()
    eq("3: 화면 오류 없음", s.errors, [])
  }
  // ===== 4. 받은 파일 폴더에 넣어 둔 엑셀: 열자마자 보여 줌 =====
  {
    const dir = tmp()
    await seed(dir, C.fromSnapshot(F.snapshot(), null))
    const inbox = path.join(dir, "jaego-data", "inbox"), name = "inventory_health_sku_info_20261226090000.xlsx"
    fs.mkdirSync(inbox, { recursive: true })
    fs.writeFileSync(path.join(inbox, name), F.xlsx(F.grid(rowsWith({ "90000003": { rg: 100, inb: 70 } }))))
    const s = await open(browser, dir)
    ok("받은 파일: 열자마자 미리보기", await until(() => s.count("#sheet .sumrow"), 6000))
    eq("받은 파일: 입고중 +40 → 창고 50 → 10", await s.text("#sheet .chg span"), "창고 50→10 (-40)")
    await s.page.click('#sheet [data-act="syncok"]')
    ok("받은 파일: 반영 · 저장", await until(() => s.sku("90000003").whStock === 10))
    ok("받은 파일: 반영한 파일은 치움", await until(() => !fs.existsSync(path.join(inbox, name)) && fs.existsSync(path.join(inbox, "done", name))))
    const env = await s.finish()
    eq("4: 화면 오류 없음", s.errors, [])
    eq("4: 알림창 없음", env.alerts, [])
  }

  // ===== 5. 쿠팡 윙에서 가져오기 (가짜 윙 사이트로 시험: 로그인 → 단추 한 번 → 재고 정리) =====
  {
    const dir = tmp()
    await seed(dir, C.fromSnapshot(F.snapshot(), { store: "하늘상회", theme: "light" }))
    let rows = rowsWith({ "90000003": { inb: 70 } })                  // 입고중 30 → 70
    const fw = await FW.start(() => F.xlsx(F.grid(rows)))
    const requestData = (u) => fetch(u.replace("//localhost:", "//127.0.0.1:")).then((r) => r.arrayBuffer()).then((b) => Buffer.from(b))
    const s = await open(browser, dir, { wingUrl: fw.url, requestData })
    const { page } = s
    const sheetHas = (t, ms) => until(async () => ((await s.text("#sheet")) || "").includes(t), ms || 40000)
    const PW = "p@ss-9f3k-secret", ID = "seller-id-zz"

    // --- 로그인이 안 된 상태에서 누름 ---
    await page.click('.top [data-act="wing"]')
    ok("윙: 누르면 가져오는 중 표시", await sheetHas("가져오는 중", 3000))
    await s.shot("wing-1-busy")
    ok("윙: 로그인이 필요하다고 알려 줌", await sheetHas("윙 로그인이 필요해요"))
    eq("윙: 로그인 전에는 아무것도 받지 않음", fw.state.exports, 0)
    await s.shot("wing-2-login")
    await page.click('#sheet [data-act="wingopen"]')
    ok("윙: 윙 화면을 띄움", await s.wingShown(1))
    const wing = s.wing()
    ok("윙: 로그인 화면에는 손대지 않음", await wing.evaluate(() => !!document.querySelector("#pw") && !window.__jgHooked && window.__jg.caps.length === 0))
    eq("윙: 로그인 화면에서는 어떤 단추도 대신 누르지 않음", await wing.evaluate(() => [JSON.parse(window.__jg.click("로그인")).ok, JSON.parse(window.__jg.click("엑셀 다운로드")).ok, JSON.parse(window.__jg.diag([])).tables]), [false, false, null])
    await wing.fill("#id", ID); await wing.fill("#pw", PW)             // 로그인은 사람이 직접
    await wing.click("#go")
    await wing.waitForURL("**" + FW.LIST)
    await s.wingClose()                                                       // 윙을 닫으면 앱이 이어서 읽어 옴
    ok("윙: 로그인 뒤 알아서 받아 반영", await until(() => s.sku("90000003").whStock === 10, 40000))
    ok("윙: 결과를 보여 줌", await sheetHas("재고를 정리했어요", 5000))
    eq("윙: 입고중 +40 → 창고 50 → 10", await s.text("#sheet .chg span"), "창고 50→10 (-40)")
    eq("윙: 한 번 누르면 한 번만 받음", fw.state.exports, 1)
    eq("윙: 동기화 기록", [s.data().syncs[0].source, /10:15/.test(s.data().syncTime)], ["쿠팡 윙", true])
    await s.shot("wing-3-done")

    // --- 되돌리기 ---
    await page.click('#sheet [data-act="syncundo"]')
    ok("윙: 되돌리기", await until(() => s.sku("90000003").whStock === 50 && s.sku("90000003").inbound === 30))

    // --- 로그인된 뒤에는 단추 한 번이면 끝 (윙이 파일을 주는 여러 방식) ---
    let n = 39
    for (const mode of ["xhr", "fetch", "nav", "json", "iframe", "s3"]) {
      fw.state.mode = mode
      rows = rowsWith({ "90000003": { inb: 70 }, "90000001": { rg: n } })
      const before = fw.state.exports
      await page.click('.top [data-act="wing"]')
      ok("윙(" + mode + "): 단추 한 번으로 반영", await until(() => s.sku("90000001").rgStock === n, 40000), { got: s.sku("90000001").rgStock, want: n })
      ok("윙(" + mode + "): 결과 창", await sheetHas("재고를 정리했어요", 5000))
      ok("윙(" + mode + "): 재고현황을 한두 번만 요청", fw.state.exports - before >= 1 && fw.state.exports - before <= 2, fw.state.exports - before)
      await page.click('#sheet [data-act="close"]')
      n--
    }
    eq("윙: 창고 자동 차감은 한 번만", s.sku("90000003").whStock, 10)
    eq("윙: 사람에게 윙 화면을 다시 띄우지 않음", s.V.wingShown, 1)

    // --- 대신 눌러도 안 되는 화면: 사람이 한 번 직접 누름 ---
    fw.state.mode = "trusted"
    rows = rowsWith({ "90000003": { inb: 70 }, "90000001": { rg: 20 } })
    await page.click('.top [data-act="wing"]')
    ok("윙(직접): 자동으로 못 받으면 안내", await sheetHas("자동으로 받지 못했어요"))
    await s.shot("wing-4-manual")
    await page.click('#sheet [data-act="wingopen"]')
    ok("윙(직접): 윙 화면을 띄움", await s.wingShown(2))
    eq("윙(직접): 정해 둔 두 단추 말고는 누르지 않음", await wing.evaluate(() => JSON.parse(window.__jg.click("다운로드 내역")).ok), false)
    await wing.click("#bar button"); await wing.click("#req")
    ok("윙(직접): 사람이 누른 파일을 받아 둠", await until(() => wing.evaluate(() => window.__jg.caps.some((c) => !!c.bin))))
    await s.wingClose()
    ok("윙(직접): 닫으면 반영", await until(() => s.sku("90000001").rgStock === 20, 40000))
    await page.click('#sheet [data-act="close"]')

    // --- 단추가 없는(바뀐) 화면: 진단 복사 ---
    fw.state.mode = "none"
    await page.click('.top [data-act="wing"]')
    ok("윙(진단): 안내", await sheetHas("자동으로 받지 못했어요"))
    await page.click('#sheet [data-act="wingdiag"]')
    const diag = await until(() => /"tables"/.test(s.env.pasteboard) && s.env.pasteboard)
    const d = JSON.parse(diag || "{}")
    ok("윙(진단): 화면 모양을 담음", d.logged === true && d.tables && d.tables[0].head[0].includes("판매가능재고") && d.caps.some((c) => c.u === "/api/list?page&size&vendorId" && c.json.list.keys.includes("skuId")), d)
    ok("윙(진단): 주소의 값·토큰은 담지 않음", !/secret-token|A00123456/.test(diag), diag)
    await page.click('#sheet [data-act="close"]')

    // --- 비밀번호·아이디는 어디에도 남지 않음 ---
    const all = []
    ;(function walk(p) { for (const f of fs.readdirSync(p)) { const q = path.join(p, f); if (fs.statSync(q).isDirectory()) walk(q); else all.push(fs.readFileSync(q, "latin1")) } })(dir)
    ok("윙: 비밀번호·아이디를 저장하지 않음", !all.concat(s.env.pasteboard).some((t) => t.includes(PW) || t.includes(ID)))
    const env = await s.finish()
    eq("5: 화면 오류 없음", s.errors, [])
    eq("5: 알림창 없음", env.alerts, [])
    await fw.close()
  }

  // ===== 6. 재고 화면 위에 윙을 띄우지 못하는 경우: 재고 화면을 닫은 뒤 윙 → 다시 재고 화면 =====
  {
    const dir = tmp()
    await seed(dir, C.fromSnapshot(F.snapshot(), { store: "하늘상회", theme: "light" }))
    const fw = await FW.start(() => F.xlsx(F.grid(rowsWith({ "90000003": { inb: 70 } }))))
    const s = await open(browser, dir, { wingUrl: fw.url, wingPresentFails: 1 })
    const { page } = s
    const sheetHas = (t, ms) => until(async () => ((await s.text("#sheet")) || "").includes(t), ms || 40000)
    await page.click('.top [data-act="wing"]')
    ok("윙(닫은 뒤): 로그인 안내", await sheetHas("윙 로그인이 필요해요"))
    await page.click('#sheet [data-act="wingopen"]')
    ok("윙(닫은 뒤): 못 띄우면 다른 방법 안내", await sheetHas("띄우지 못했어요"))
    await page.click('#sheet [data-act="winglater"]')
    ok("윙(닫은 뒤): 닫으라고 안내", await sheetHas("이제 이 화면을 닫아 주세요", 5000))
    await s.shot("wing-5-close-first")
    s.mainClose()
    ok("윙(닫은 뒤): 윙 화면을 띄움", await s.wingShown(1))
    eq("윙(닫은 뒤): 안내 알림 한 번", s.env.alerts.map((a) => a.title), ["쿠팡 윙을 열게요"])
    const wing = s.wing()
    await wing.fill("#pw", "x"); await wing.click("#go"); await wing.waitForURL("**" + FW.LIST)
    await s.wingClose()
    ok("윙(닫은 뒤): 재고 화면이 다시 열림", await until(() => s.V.mainShown === 2, 40000))
    ok("윙(닫은 뒤): 받아서 반영", await until(() => s.sku("90000003").whStock === 10, 10000))
    ok("윙(닫은 뒤): 결과 창", await sheetHas("재고를 정리했어요", 5000))
    await s.finish()
    eq("6: 화면 오류 없음", s.errors, [])
    await fw.close()
  }

  await browser.close()
  console.log(`\n${pass} passed, ${fail} failed  ·  스크린샷: ${out}`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
