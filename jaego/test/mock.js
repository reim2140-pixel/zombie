// Scriptable 앱 없이 스크립트를 돌려 보기 위한 가짜 환경 (테스트 전용)
const fs = require("fs")
const path = require("path")
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

class Color {
  constructor(hex, alpha) { this.hex = hex; this.alpha = alpha === undefined ? 1 : alpha }
  static dynamic(l, d) { const c = new Color(l.hex); c.dark = d.hex; return c }
}
const Font = new Proxy({}, { get: (_, name) => (size) => ({ name: String(name), size: size || 13 }) })
class WText { constructor(text) { this.type = "text"; this.text = text } }
class WStack {
  constructor() { this.type = "stack"; this.children = [] }
  addText(t) { const x = new WText(t); this.children.push(x); return x }
  addSpacer(len) { const x = { type: "spacer", length: len === undefined ? null : len }; this.children.push(x); return x }
  addStack() { const x = new WStack(); this.children.push(x); return x }
  setPadding() {} layoutHorizontally() {} layoutVertically() {} centerAlignContent() {}
}
class ListWidget extends WStack {}
// 위젯에 적힌 글자를 차례로 모읍니다
const widgetTexts = (n) => (n.type === "text" ? [n.text] : (n.children || []).flatMap(widgetTexts))

function makeEnv(opts) {
  const dir = opts.dir
  fs.mkdirSync(dir, { recursive: true })
  const env = { widget: null, pasteboard: opts.pasteboard || "", webviews: [], completed: false, downloads: 0, alerts: [], presented: 0, picks: 0 }
  const fm = {
    fileExists: (p) => fs.existsSync(p),
    readString: (p) => fs.readFileSync(p, "utf8"),
    read: (p) => { const b = fs.readFileSync(p); return { toBase64String: () => b.toString("base64") } },
    writeString: (p, s) => fs.writeFileSync(p, s),
    createDirectory: (p) => fs.mkdirSync(p, { recursive: true }),
    remove: (p) => fs.rmSync(p, { recursive: true, force: true }),
    copy: (a, b) => fs.copyFileSync(a, b),
    move: (a, b) => fs.renameSync(a, b),
    joinPath: (a, b) => path.join(a, b),
    documentsDirectory: () => dir,
    modificationDate: (p) => fs.statSync(p).mtime,
    fileSize: (p) => Math.ceil(fs.statSync(p).size / 1024),   // Scriptable 은 KB 로 돌려줍니다
    downloadFileFromiCloud: () => { env.downloads++; return opts.stuck ? new Promise(() => {}) : Promise.resolve() },
    listContents: (p) => fs.readdirSync(p),
  }
  class Alert { addAction() {} async present() { env.alerts.push({ title: this.title, message: this.message }); return 0 } }
  class Request { constructor(url) { this.url = url } async loadString() { if (opts.request) return opts.request(this.url); throw new Error("no network") }
    async load() { if (!opts.requestData) throw new Error("no network"); const b = await opts.requestData(this.url); return { toBase64String: () => Buffer.from(b).toString("base64") } } }
  // 가짜 화면: 화면의 말을 기다리는 호출에는 '보여요' 인사를 한 번 돌려주고, 그 뒤로는 답하지 않습니다. 띄우면 잠깐 뒤에 사람이 닫은 것처럼 끝납니다.
  const WebViewClass = opts.WebView || class {
    async loadHTML(html) { this.html = html; this.said = 0; env.webviews.push(this) }
    evaluateJavaScript(js, wait) {
      if (wait) return this.said++ ? new Promise(() => {}) : Promise.resolve(JSON.stringify({ type: "hello", vis: "visible", w: 393, h: 800, raf: 9 }))
      this.html += "\n" + js
      return Promise.resolve(1)
    }
    present() { env.presented++; return new Promise((res) => setTimeout(res, opts.presentMs || 60)) }
  }
  const globals = {
    module: { filename: path.join(dir, "재고관제.js"), exports: {} },
    args: Object.assign({ plainTexts: [], fileURLs: [], shortcutParameter: null, queryParameters: {}, widgetParameter: null }, opts.args || {}),
    config: Object.assign({ runsInApp: false, runsInWidget: false, widgetFamily: null }, opts.config || {}),
    Script: { name: () => "재고관제", complete: () => { env.completed = true }, setWidget: (w) => { env.widget = w } },
    FileManager: { local: () => fm, iCloud: () => fm },
    // 시험에서는 시계를 200배 빠르게 돌립니다. 진짜 브라우저로 보는 시험(realTimers)만 제 속도로 돕니다.
    Timer: { schedule: (ms, repeats, cb) => { const t = setTimeout(cb, opts.realTimers ? ms : Math.max(1, ms / 200)); if (opts.realTimers && t.unref) t.unref(); return t } },
    Alert, Request, Color, Font, ListWidget,
    WebView: WebViewClass,
    DocumentPicker: { openFile: async () => { env.picks++; if (!opts.pick) throw new Error("cancelled"); return opts.pick } },
    Pasteboard: { copy: (s) => { env.pasteboard = s }, paste: () => env.pasteboard },
    console: opts.console || { log() {}, warn() {}, error() {} },
  }
  if (opts.wingUrl) globals.__JAEGO_WING__ = opts.wingUrl      // 시험에서는 가짜 윙 주소를 씁니다
  return { env, globals }
}

// 시험할 파일: 기본은 아이폰에 넣는 jaego.js, JAEGO_CODE 로 다른 빌드를 지정할 수 있습니다.
const CODE_PATH = process.env.JAEGO_CODE || path.join(__dirname, "..", "jaego.js")
const CODE = () => fs.readFileSync(CODE_PATH, "utf8")

// 스크립트의 함수들만 꺼내 씁니다 (main 은 실행하지 않음).
async function load(opts) {
  const { env, globals } = makeEnv(opts)
  const names = Object.keys(globals).concat("__JAEGO_TEST__")
  await new AsyncFunction(...names, CODE())(...Object.values(globals), true)
  return { env, api: globals.module.exports, globals }
}
// 스크립트를 실제처럼 처음부터 끝까지 한 번 실행합니다.
async function run(opts) {
  const { env, globals } = makeEnv(opts)
  await new AsyncFunction(...Object.keys(globals), CODE())(...Object.values(globals))
  return env
}

module.exports = { makeEnv, load, run, widgetTexts, CODE_PATH }
