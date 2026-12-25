// ===== 재고 관제센터 (JAEGO_SCRIPT_MARK) =====
// Scriptable 앱에서 돌아가는 스크립트입니다. 재고 데이터는 아이폰 안(스크립트 폴더의 jaego-data)에만 저장됩니다.
const VERSION = "1.1.0"
const UPDATE_URL = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/jaego/jaego.js"
const DATA_DIR = "jaego-data"
const DAY = 86400000
const MAX_FILE = 4 * 1024 * 1024
// 쿠팡 윙 › 로켓그로스 › 재고현황 (시험할 때만 다른 주소로 바꿉니다)
const WING_URL = typeof __JAEGO_WING__ === "string" ? __JAEGO_WING__ : "https://wing.coupang.com/tenants/rfm-inventory/management/list"

const pad2 = (n) => String(n).padStart(2, "0")
const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) }
const safeJSON = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
const pause = (ms) => new Promise((res) => { try { Timer.schedule(ms, false, () => res("timeout")) } catch (e) { res("timeout") } })
const within = (p, ms) => Promise.race([Promise.resolve(p).then((v) => v, () => null), pause(ms)])
const errText = (e) => String(e && e.message ? e.message : e)

// 여는 과정 기록: 앱이 열리지 않을 때 어디서 멈췄는지 알 수 있게, 단계마다 걸린 시간을 적어 둡니다.
const TRAIL = { t0: 0, list: [], shown: false, visible: false, done: false, alerting: false, told: "" }
function trail(text) {
  const t = Date.now()
  if (!TRAIL.t0) TRAIL.t0 = t
  TRAIL.list.push([t - TRAIL.t0, String(text)])
  if (TRAIL.list.length > 28) TRAIL.list.splice(8, 1)
  try { console.log("[재고] " + ((t - TRAIL.t0) / 1000).toFixed(1) + "초 " + text) } catch (e) {}
}
const trailText = () => TRAIL.list.map((x) => (x[0] / 1000).toFixed(1) + "초  " + x[1]).concat(((Date.now() - TRAIL.t0) / 1000).toFixed(1) + "초  지금").join("\n")
async function explain(title) {
  if (TRAIL.alerting || TRAIL.told === title) return
  TRAIL.alerting = true
  TRAIL.told = title
  try {
    const a = new Alert()
    a.title = title
    a.message = "이 창을 캡처해서 보내 주세요.\n\n" + trailText() + "\n\n버전 " + VERSION
    a.addAction("확인")
    await a.present()
  } catch (e) {}
  TRAIL.alerting = false
}
function watch() {
  try { Timer.schedule(12000, false, () => { if (!TRAIL.done && !TRAIL.shown) explain("재고 관제센터가 열리지 않고 있어요") }) } catch (e) {}
}

// ---------- 저장 ----------
const Store = {
  fm: null, dir: "", path: "", bak: "", file: "", snapDir: "", inbox: "", outDir: "", cloud: false,
  init() {
    if (this.fm) return
    const file = (typeof module !== "undefined" && module.filename) || ""
    let fm = null
    if (/Mobile Documents/i.test(file)) { try { fm = FileManager.iCloud(); this.cloud = true } catch (e) { fm = null } }
    if (!fm) fm = FileManager.local()
    const base = file ? file.replace(/\/[^\/]*$/, "") : fm.documentsDirectory()
    this.fm = fm
    this.file = file
    this.dir = fm.joinPath(base, DATA_DIR)
    this.path = fm.joinPath(this.dir, "data.json")
    this.bak = fm.joinPath(this.dir, "data.backup.json")
    this.snapDir = fm.joinPath(this.dir, "backup")
    this.inbox = fm.joinPath(this.dir, "inbox")
    this.outDir = fm.joinPath(this.dir, "export")
  },
  // iCloud 가 파일을 아이폰에서 내려 두고 '.이름.icloud' 자리표만 남겨 둔 상태인지
  ghost(p) {
    try { const d = p.replace(/\/[^\/]*$/, ""); return this.cloud && this.fm.fileExists(this.fm.joinPath(d, "." + p.slice(d.length + 1) + ".icloud")) } catch (e) { return false }
  },
  // iCloud 에 있는 파일은 내려받기를 기다려야 할 때가 있습니다. 이미 내려와 있으면 기다리지 않고, 기다려도 몇 초까지만.
  async ready(p) {
    const fm = this.fm
    let here = fm.fileExists(p)
    if (!here && !this.ghost(p)) return false
    let wait = this.cloud
    try { if (here && wait && typeof fm.isFileDownloaded === "function" && fm.isFileDownloaded(p)) wait = false } catch (e) {}
    if (wait) {
      trail("아이클라우드에서 파일을 받는 중")
      await Promise.race([Promise.resolve().then(() => fm.downloadFileFromiCloud(p)).then(() => 1, () => 0), pause(6000)])
      here = fm.fileExists(p)
    }
    return here
  },
  async load() {
    this.init()
    const fm = this.fm
    let broken = false
    for (const p of [this.path, this.bak]) {
      if (!fm.fileExists(p) && !this.ghost(p)) continue
      try {
        if (!(await this.ready(p))) { broken = true; continue }
        const d = JSON.parse(fm.readString(p))
        if (d && Array.isArray(d.skus)) return Core.migrate(d)
        broken = true
      } catch (e) { broken = true }
    }
    if (broken) throw new Error(this.cloud ? "재고 파일을 읽지 못했어요. 아이클라우드에서 아직 내려받지 못했을 수 있어요." : "재고 데이터를 읽지 못했어요")
    return Core.emptyState()
  },
  save(st) {
    this.init()
    const fm = this.fm
    if (!fm.fileExists(this.dir)) fm.createDirectory(this.dir, true)
    try {
      if (fm.fileExists(this.path)) {
        const stale = !fm.fileExists(this.bak) || Date.now() - fm.modificationDate(this.bak).getTime() > DAY
        if (stale) { if (fm.fileExists(this.bak)) fm.remove(this.bak); fm.copy(this.path, this.bak) }
      }
    } catch (e) {}
    // 하루에 한 번, 그날 처음 저장하기 전의 상태를 날짜 이름으로 남겨 둡니다 (최근 14일)
    try {
      if (!fm.fileExists(this.snapDir)) fm.createDirectory(this.snapDir, true)
      const p = fm.joinPath(this.snapDir, dayKey(Date.now()) + ".json")
      if (!fm.fileExists(p) && fm.fileExists(this.path)) {
        fm.copy(this.path, p)
        const old = fm.listContents(this.snapDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().slice(14)
        for (const f of old) fm.remove(fm.joinPath(this.snapDir, f))
      }
    } catch (e) {}
    fm.writeString(this.path, JSON.stringify(st))
  },
  // 파일 하나를 화면에 넘길 모양으로 읽습니다: 스냅샷(.json)은 글자 그대로, 엑셀(.xlsx)은 base64 로
  async readFile(p, from) {
    const fm = this.fm
    const name = p.slice(p.lastIndexOf("/") + 1).replace(/^\.(.*)\.icloud$/, "$1")
    const real = p.replace(/\/\.([^\/]*)\.icloud$/, "/$1")
    const kind = /\.json$/i.test(name) ? "json" : /\.xlsx$/i.test(name) ? "xlsx" : ""
    if (!kind) return { name, kind: "", err: "엑셀(.xlsx)이나 스냅샷(.json) 파일만 읽을 수 있어요", from: from || "" }
    try {
      if (real !== p || /Mobile Documents/i.test(real)) await Promise.race([Promise.resolve().then(() => fm.downloadFileFromiCloud(real)).then(() => 1, () => 0), pause(6000)])
      if (!fm.fileExists(real)) return { name, kind, err: "파일을 아직 내려받지 못했어요", from: from || "" }
      let size = 0
      try { size = fm.fileSize(real) * 1024 } catch (e) {}
      if (size > MAX_FILE) return { name, kind, err: "파일이 너무 커요", from: from || "" }
      if (kind === "json") return { name, kind, text: fm.readString(real), from: from || "" }
      return { name, kind, b64: fm.read(real).toBase64String(), from: from || "" }
    } catch (e) { return { name, kind, err: "파일을 읽지 못했어요: " + errText(e), from: from || "" } }
  },
  // 받은 파일 폴더(jaego-data/inbox)에 넣어 둔 엑셀·스냅샷: 가장 새 것부터 최대 3개
  async inboxFiles() {
    this.init()
    const fm = this.fm
    try {
      if (!fm.fileExists(this.dir)) fm.createDirectory(this.dir, true)
      if (!fm.fileExists(this.inbox)) { fm.createDirectory(this.inbox, true); return [] }
      const names = fm.listContents(this.inbox).filter((f) => /\.(xlsx|json)(\.icloud)?$/i.test(f)).sort().reverse().slice(0, 3)
      const out = []
      for (const f of names) out.push(await this.readFile(fm.joinPath(this.inbox, f), "inbox"))
      return out
    } catch (e) { return [] }
  },
  inboxDone(name) {
    const fm = this.fm
    try {
      const from = fm.joinPath(this.inbox, name)
      if (!fm.fileExists(from)) return
      const done = fm.joinPath(this.inbox, "done")
      if (!fm.fileExists(done)) fm.createDirectory(done, true)
      const to = fm.joinPath(done, name)
      if (fm.fileExists(to)) fm.remove(to)
      fm.move(from, to)
    } catch (e) {}
  },
}

async function selfUpdate() {
  const req = new Request(UPDATE_URL + "?t=" + Date.now())
  req.timeoutInterval = 20
  const code = await req.loadString()
  if (!code || code.length < 5000 || code.indexOf("JAEGO_SCRIPT_MARK") < 0) throw new Error("내려받기 실패")
  const m = code.match(/const VERSION = "([^"]+)"/)
  let cur = ""
  try { cur = Store.fm.readString(Store.file) } catch (e) {}
  if (cur === code) return "이미 최신이에요 (" + VERSION + ")"
  Store.fm.writeString(Store.file, code)
  return (m ? m[1] : "새 버전") + "로 업데이트했어요. 닫았다가 다시 열어주세요."
}

// ---------- 화면이 보낸 말에 답하기 ----------
// 화면이 재고 상태를 고치고(계산 규칙은 Core 로 같습니다), 여기서는 저장·파일 읽기 같은 아이폰 일을 합니다.
async function handleUI(msg) {
  switch (msg.type) {
    case "save": {
      if (!msg.data || !Array.isArray(msg.data.skus)) return { err: "저장할 내용이 올바르지 않아요" }
      Store.save(Core.migrate(msg.data))
      return { ok: 1, at: Date.now() }
    }
    case "pick": {
      let p = ""
      try { p = await DocumentPicker.openFile() } catch (e) { return { cancel: 1 } }
      if (!p) return { cancel: 1 }
      return { file: await Store.readFile(p, "pick") }
    }
    case "paste": { let t = ""; try { t = Pasteboard.paste() || "" } catch (e) {} return { text: String(t) } }
    case "copy": { Pasteboard.copy(String(msg.text || "")); return { toast: msg.toast || "복사했어요" } }
    case "export": {
      const fm = Store.fm, name = String(msg.name || "inventory_snapshot.json").replace(/[\/\\:]/g, "_")
      if (!fm.fileExists(Store.outDir)) fm.createDirectory(Store.outDir, true)
      fm.writeString(fm.joinPath(Store.outDir, name), String(msg.text || ""))
      Pasteboard.copy(String(msg.text || ""))
      return { toast: "스냅샷을 저장하고 복사했어요 (jaego-data › export)" }
    }
    case "inboxdone": { Store.inboxDone(String(msg.name || "")); return { ok: 1 } }
    case "refresh": return { inbox: await within(Store.inboxFiles(), 8000) || [] }
    case "update": return { toast: await selfUpdate() }
    case "wing": return wingStep(String(msg.step || "auto"))
    default: return {}
  }
}

// ---------- 쿠팡 윙에서 가져오기 ----------
// 윙 화면을 따로 하나 열어(사람이 직접 로그인), 그 화면에서 윙이 내려 주는 재고현황 엑셀을 받아옵니다.
// 비밀번호·OTP 는 앱이 읽거나 저장하지 않습니다. 한 번 누를 때 재고현황을 한 번만 받습니다(자동 반복 없음).
const Wing = { view: null, nav: [], afterClose: false }
const wingHost = () => (/^https?:\/\/([^\/]+)/.exec(WING_URL) || [])[1] || ""
const wingPath = () => (/^https?:\/\/[^\/]+(\/[^\/?#]+\/[^\/?#]+\/)/.exec(WING_URL) || [])[1] || "/"     // "/tenants/rfm-inventory/"
// 윙 화면에 심는 코드 + 부를 함수. wait 이면 결과를 completion 으로 돌려받습니다.
function wingJS(call, wait) {
  const boot = WING_JS.replace("__HOST__", () => wingHost()).replace("__PATH__", () => wingPath())
  if (wait) return boot + "\n;(async function(){ var r = null; try { r = await (" + call + ") } catch (e) { r = { err: String(e && e.message || e) } } completion(JSON.stringify(r)) })();null"
  return boot + "\n;(function(){ try { return " + call + " } catch (e) { return JSON.stringify({ err: String(e && e.message || e) }) } })()"
}
async function wingCall(call, wait, ms) {
  if (!Wing.view) return null
  let raw = null
  try { raw = await within(Promise.resolve().then(() => Wing.view.evaluateJavaScript(wingJS(call, wait), !!wait)), ms || 8000) } catch (e) { trail("윙 화면 읽기 오류: " + errText(e)); return null }
  if (raw === "timeout" || raw === null || raw === undefined) return null
  try { return typeof raw === "string" ? JSON.parse(raw) : raw } catch (e) { return null }
}
async function wingLoad() {
  if (!Wing.view) {
    Wing.view = new WebView()
    // 윙 화면이 어디로 이동하는지만 적어 둡니다 (파일을 주소로 내려 주는 경우를 알아채려고). 막지는 않습니다.
    try { Wing.view.shouldAllowRequest = (req) => { try { Wing.nav.push(String(req.url)); if (Wing.nav.length > 80) Wing.nav.shift() } catch (e) {} return true } } catch (e) {}
  }
  Wing.nav = []
  trail("윙을 여는 중")
  const r = await within(Promise.resolve().then(() => Wing.view.loadURL(WING_URL)), 25000)
  trail(r === "timeout" ? "윙이 늦게 열림" : "윙 열림")
  return r !== "timeout"
}
const wingState = async () => (await wingCall("__jg.state()", false, 6000)) || {}
async function wingUntil(test, ms) {
  let s = {}
  for (let i = 0, n = Math.ceil(ms / 700); i < n; i++) { s = await wingState(); if (test(s)) return s; await pause(700) }
  return s
}
const wingFileName = () => { const d = new Date(); return "inventory_health_sku_info_" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()) + ".xlsx" }
// 윙 화면이 받아 둔 엑셀을 꺼냅니다. 못 찾으면 null
async function wingCollect(from) {
  const urls = Wing.nav.slice(from || 0).filter((u) => /^https?:/i.test(u) && u !== WING_URL).slice(-4)
  const r = await wingCall("__jg.collect(" + JSON.stringify(urls) + ")", true, 40000)
  if (r && r.b64) return { name: r.name || wingFileName(), kind: "xlsx", b64: r.b64, from: "wing" }
  // 다른 사이트(파일 보관 서버)의 주소는 앱이 직접 받아 봅니다
  for (const u of ((r && r.open) || []).slice(0, 3)) {
    try {
      const d = await within(Promise.resolve().then(() => new Request(u).load()), 20000)
      const b = d && d !== "timeout" && d.toBase64String ? d.toBase64String() : ""
      if (b.slice(0, 4) === "UEsD") return { name: (/([^\/?#]+\.xlsx)/i.exec(u) || [])[1] || wingFileName(), kind: "xlsx", b64: b, from: "wing" }
    } catch (e) {}
  }
  return null
}
// 윙 재고현황 화면에서 '엑셀 다운로드 → 엑셀 다운로드 요청'을 대신 눌러 파일을 받습니다
async function wingExport() {
  let s = await wingUntil((x) => x.exp || x.bin || (x.href && !x.on && x.ready === "complete"), 15000)
  if (!s.href) return { need: "open", why: "윙 화면을 읽지 못했어요" }
  if (!s.logged) return { need: "login" }
  if (!s.on) return { need: "open", why: "윙 재고현황 화면이 열리지 않았어요" }
  const mark = Wing.nav.length
  if (!s.bin) {
    if (!s.exp) return { need: "manual" }
    trail("윙: 엑셀 다운로드 누름")
    await wingCall('__jg.click("엑셀 다운로드")', false)
    const got = (x) => x.bin || x.dl || Wing.nav.length > mark
    s = await wingUntil((x) => x.req || got(x), 6000)
    if (s.req && !got(s)) {
      trail("윙: 요청 누름")
      await wingCall('__jg.click("엑셀 다운로드 요청")', false)
      s = await wingUntil(got, 30000)          // 윙이 파일을 만드는 동안 기다립니다
    }
    if (!got(s)) { trail("윙: 눌러도 파일이 오지 않음"); return { need: "manual" } }
    if (!s.bin) await pause(1500)
  }
  const file = await wingCollect(mark)
  trail(file ? "윙: 엑셀 받음" : "윙: 엑셀을 받지 못함")
  return file ? { file } : { need: "manual" }
}
// 윙 화면을 사람에게 보여 줍니다 (로그인하거나 직접 누르도록). 닫을 때까지 기다립니다. 띄우지 못했으면 false
async function wingPresent() {
  if (!Wing.view && !(await wingLoad())) return false
  await wingState()            // 재고현황 화면이면 지켜보기 시작 (로그인 화면이면 아무것도 안 함)
  await pause(400)
  const t = Date.now()
  let ok = true
  try { await Wing.view.present(true) } catch (e) { ok = false; trail("윙 띄우기 오류: " + errText(e)) }
  return ok && Date.now() - t > 1200
}
// 사람이 윙 화면을 닫은 뒤: 받아 둔 파일이 있으면 그것을, 없으면 (로그인됐으니) 한 번 더 알아서 받아 봅니다
async function wingAfter() {
  const s = await wingState()
  if (s.bin || s.dl) { const f = await wingCollect(0); if (f) return { file: f } }
  if (s.href && (!s.logged || s.pw)) return { need: "login", again: 1 }
  if (!(await wingLoad())) return { need: "open", why: "윙이 응답하지 않아요" }
  return wingExport()
}
async function wingStep(step) {
  if (step === "auto") {
    if (!(await wingLoad())) return { need: "open", why: "윙이 응답하지 않아요. 인터넷 연결을 확인해 주세요." }
    return wingExport()
  }
  if (step === "open") {
    if (!(await wingPresent())) return { need: "close" }
    return wingAfter()
  }
  if (step === "later") { Wing.afterClose = true; return { later: 1 } }
  if (step === "diag") {
    const d = (await wingCall("__jg.diag(" + JSON.stringify(Wing.nav.slice(-12)) + ")", false, 8000)) || { err: "윙 화면을 읽지 못했어요" }
    d.app = VERSION; d.trail = TRAIL.list.slice(-14).map((x) => x[1])
    Pasteboard.copy(JSON.stringify(d))
    return { toast: "진단 내용을 복사했어요. 채팅에 붙여넣어 보내 주세요." }
  }
  return {}
}
// 재고 화면을 닫은 뒤에 윙을 띄우는 길 (재고 화면 위에 윙을 띄우지 못할 때)
async function wingStandalone() {
  try { const a = new Alert(); a.title = "쿠팡 윙을 열게요"; a.message = "로그인한 뒤 재고현황 화면이 보이면 왼쪽 위 Close(닫기)를 눌러 주세요."; a.addAction("확인"); await a.present() } catch (e) {}
  if (!(await wingPresent())) return { toast: "윙 화면을 띄우지 못했어요" }
  const r = await wingAfter()
  if (r.file) return { file: r.file }
  return { toast: r.need === "login" ? "윙 로그인이 되지 않았어요. 다시 시도해 주세요." : "윙에서 재고를 받지 못했어요. 동기화 › 윙에서 가져오기를 다시 눌러 주세요." }
}

// ---------- 위젯 (간단히: 지금 손봐야 할 것 몇 건인지) ----------
function buildWidget(st, family, now) {
  const sum = Core.summary(st, now)
  const dyn = (l, d) => Color.dynamic(new Color(l), new Color(d))
  const w = new ListWidget()
  w.backgroundColor = dyn("#FFFFFF", "#12151C")
  w.setPadding(14, 16, 14, 16)
  const title = w.addText("재고 관제")
  title.font = Font.semiboldSystemFont(13); title.textColor = dyn("#5B6270", "#A8AFBD")
  w.addSpacer(6)
  if (!st.skus.length) {
    const t = w.addText("앱을 열어 재고를 불러오세요"); t.font = Font.mediumSystemFont(13); t.textColor = dyn("#0E1116", "#F3F5F9")
    return w
  }
  const urgent = sum.order.length + sum.inbound.length
  const head = w.addText(urgent ? "할 일 " + urgent + "건" : "급한 일 없음")
  head.font = Font.boldSystemFont(family === "small" ? 20 : 22); head.textColor = urgent ? dyn("#D92D3A", "#FF6B76") : dyn("#0E1116", "#F3F5F9")
  head.lineLimit = 1; head.minimumScaleFactor = 0.7
  w.addSpacer(8)
  const rows = [["발주 필요", sum.order.length], ["쿠팡 입고", sum.inbound.length], ["판매 급증", sum.surge.length]]
  for (const [name, n] of rows) {
    const r = w.addStack(); r.layoutHorizontally(); r.centerAlignContent()
    const a = r.addText(name); a.font = Font.systemFont(13); a.textColor = dyn("#5B6270", "#A8AFBD")
    r.addSpacer()
    const b = r.addText(String(n)); b.font = Font.semiboldSystemFont(13); b.textColor = dyn("#0E1116", "#F3F5F9")
    w.addSpacer(3)
  }
  w.addSpacer()
  const foot = w.addText(st.syncTime ? "동기화 " + st.syncTime.slice(5) : "동기화 전")
  foot.font = Font.systemFont(11); foot.textColor = dyn("#8B92A0", "#6E7685"); foot.lineLimit = 1
  return w
}

// ---------- 화면 띄우기 ----------
// 꼭 지킬 것 (아이폰에서 확인한 사실): 화면을 띄우는 순간과 그 직후에 화면과 말을 주고받으면(evaluateJavaScript)
// 스크립터블이 화면을 떼어 내 버려 까만 화면만 남습니다. 그래서
//  · 내용은 화면을 만들 때 함께 넣고(띄운 뒤에 따로 넘기지 않습니다),
//  · 화면의 말을 기다리는 호출(__pump)은 띄우기 전에 걸어 두고,
//  · 그 뒤로는 화면이 먼저 말을 걸었을 때만 대답합니다. 화면 쪽도 뜬 직후 얼마 동안은 말을 걸지 않습니다.
async function runApp(extra) {
  TRAIL.visible = false; TRAIL.done = false
  trail("재고를 읽는 중")
  const st = await Store.load()
  trail("재고 읽음 · " + st.skus.length + "개")
  const inbox = ((extra && extra.files) || []).concat((await within(Store.inboxFiles(), 8000)) || [])
  trail("화면을 만드는 중")
  const wv = new WebView()
  const boot = { state: st, version: VERSION, now: Date.now(), inbox, cloud: Store.cloud ? 1 : 0, toast: (extra && extra.toast) || "" }
  const html = UI_HTML.replace("/*__DATA__*/null", () => safeJSON(boot))
  let ready = false
  const making = Promise.resolve().then(() => wv.loadHTML(html)).then(() => { ready = true }, (e) => { trail("화면 만들기 오류: " + errText(e)) })
  await Promise.race([making, pause(10000)])
  if (!ready) { trail("화면 준비가 끝나지 않음"); TRAIL.done = true; await explain("재고 화면을 만들지 못했어요"); return }
  trail("화면 준비됨")
  await pause(Math.max(1, 500 - (Date.now() - TRAIL.t0)))
  let open = true
  const pump = async () => {
    while (open) {
      let raw
      try { raw = await wv.evaluateJavaScript("window.__pump()", true) } catch (e) { trail("화면과 연결이 끊김: " + errText(e)); break }
      if (!open) break
      let msg = null
      try { msg = JSON.parse(raw) } catch (e) { continue }
      if (!msg) continue
      // 화면이 실제로 보이면 한 번 인사를 보냅니다 (대답은 하지 않습니다)
      if (msg.type === "hello") { TRAIL.visible = msg.vis === "visible" && msg.h > 0; trail("화면이 인사함 · " + msg.vis + " · " + msg.w + "×" + msg.h + " · 그림 " + msg.raf + "장"); continue }
      let res
      try { res = (await handleUI(msg)) || {} } catch (e) { res = { err: errText(e) } }
      try { await wv.evaluateJavaScript("window.__reply(" + safeJSON(Object.assign({ id: msg.id || 0 }, res)) + ")", false) } catch (e) {}
    }
  }
  pump()
  trail("화면을 띄움")
  TRAIL.shown = true
  const t2 = Date.now()
  // 7초가 지나도 화면의 인사가 없으면 화면이 뜨지 않은 것이라, 어디까지 왔는지 알려 줍니다
  pause(7000).then(() => { if (open && !TRAIL.visible) explain("재고 화면을 띄우지 못했어요") })
  try { await wv.present(true) } catch (e) { trail("띄우기 오류: " + errText(e)) }
  open = false
  TRAIL.done = true
  if (!TRAIL.visible && Date.now() - t2 < 1500) { trail("띄우자마자 끝남"); await explain("재고 화면을 띄우지 못했어요") }
  // 재고 화면을 닫은 뒤에 윙을 열기로 했으면: 윙 → 받은 파일을 들고 재고 화면을 다시 엽니다
  if (Wing.afterClose) {
    Wing.afterClose = false
    const r = await wingStandalone()
    return runApp({ files: r.file ? [r.file] : [], toast: r.toast || "" })
  }
}

// ---------- 실행 ----------
async function main() {
  trail("시작 · 앱 " + (config.runsInApp ? "O" : "X") + " · 위젯 " + (config.runsInWidget ? "O" : "X"))
  if (config.runsInApp) watch()
  Store.init()
  trail("저장 위치: " + (Store.cloud ? "아이클라우드" : "아이폰"))
  if (config.runsInWidget) {
    let st
    try { st = await Store.load() } catch (e) { st = Core.emptyState() }
    Script.setWidget(buildWidget(st, config.widgetFamily || "small", Date.now()))
    return
  }
  // 공유 시트로 엑셀·스냅샷 파일을 넘겨받았으면 열자마자 그 파일을 보여 줍니다
  const files = []
  try {
    for (const u of args.fileURLs || []) {
      let p = String(u)
      if (/^file:\/\//.test(p)) { p = p.replace(/^file:\/\//, ""); try { p = decodeURIComponent(p) } catch (e) {} }
      files.push(await Store.readFile(p, "share"))
    }
  } catch (e) {}
  const q = args.queryParameters || {}
  if (q.act === "update") { let r = ""; try { r = await selfUpdate() } catch (e) { r = "업데이트 실패: " + errText(e) } return runApp({ toast: r, files }) }
  return runApp({ files })
}

// @@RUN@@ (빌드할 때 이 줄 위에 화면 HTML 이 들어갑니다)
if (typeof __JAEGO_TEST__ !== "undefined") {
  module.exports = { Core, Store, Wing, handleUI, wingStep, wingJS, buildWidget, selfUpdate, runApp, main, VERSION, WING_URL }
} else {
  try { await main() } catch (e) {
    try { trail("오류: " + errText(e)) } catch (e2) {}
    if (config.runsInApp) { TRAIL.done = true; const a = new Alert(); a.title = "재고 관제센터 오류"; a.message = errText(e) + "\n\n" + trailText() + "\n\n버전 " + VERSION; a.addAction("확인"); await a.present() }
  }
  TRAIL.done = true
  Script.complete()
}
