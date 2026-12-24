// Scriptable 앱 없이 스크립트를 돌려 보기 위한 가짜 환경 (테스트 전용)
const fs = require("fs")
const path = require("path")
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

class Color {
  constructor(hex, alpha) { this.hex = hex; this.alpha = alpha === undefined ? 1 : alpha }
  static dynamic(l, d) { const c = new Color(l.hex); c.dark = d.hex; return c }
}
const Font = new Proxy({}, { get: (_, name) => (size) => ({ name: String(name), size: size || 13 }) })
class Size { constructor(w, h) { this.width = w; this.height = h } }
class Point { constructor(x, y) { this.x = x; this.y = y } }
class Rect { constructor(x, y, w, h) { this.x = x; this.y = y; this.width = w; this.height = h } }
class Path { constructor() { this.lines = [] } addLines(pts) { if (!Array.isArray(pts) || pts.length < 2) throw new Error("addLines needs points"); this.lines.push(pts.map((q) => [q.x, q.y])) } }
class LinearGradient { constructor() { this.colors = []; this.locations = []; this.startPoint = null; this.endPoint = null } }
// 그림 그리기: 그린 것을 적어 두었다가 미리보기에서 SVG 로 보여 줍니다
class DrawContext {
  constructor() { this.size = new Size(0, 0); this.opaque = true; this.respectScreenScale = false; this.ops = []; this.path = null; this.stroke = null; this.fillC = null; this.lw = 1 }
  setStrokeColor(c) { this.stroke = c } setFillColor(c) { this.fillC = c } setLineWidth(n) { this.lw = n }
  addPath(p) { this.path = p }
  strokePath() { for (const l of this.path.lines) this.ops.push({ t: "line", pts: l, c: this.stroke, lw: this.lw }) }
  fillEllipse(r) { this.ops.push({ t: "dot", r, c: this.fillC }) }
  getImage() { return { draw: { w: this.size.width, h: this.size.height, ops: this.ops } } }
}
class WText {
  constructor(text) { this.type = "text"; this.text = text; this.lineLimit = 0; this.align = "left" }
  leftAlignText() { this.align = "left" } centerAlignText() { this.align = "center" } rightAlignText() { this.align = "right" }
}
class WImage { constructor(image) { this.type = "image"; this.image = image; this.imageSize = null; this.tintColor = null } }
class WStack {
  constructor() { this.type = "stack"; this.children = []; this.dir = "h"; this.spacing = 0; this.alignC = "top" }
  addText(t) { const x = new WText(t); this.children.push(x); return x }
  addImage(im) { const x = new WImage(im); this.children.push(x); return x }
  addSpacer(len) { const x = { type: "spacer", length: len === undefined ? null : len }; this.children.push(x); return x }
  addStack() { const x = new WStack(); this.children.push(x); return x }
  setPadding(t, l, b, r) { this.padding = [t, l, b, r] }
  layoutHorizontally() { this.dir = "h" } layoutVertically() { this.dir = "v" }
  centerAlignContent() { this.alignC = "center" } topAlignContent() { this.alignC = "top" } bottomAlignContent() { this.alignC = "bottom" }
}
class ListWidget extends WStack { constructor() { super(); this.dir = "v"; this.padding = [16, 16, 16, 16] } }

function makeEnv(opts) {
  const dir = opts.dir
  fs.mkdirSync(dir, { recursive: true })
  const env = { notifications: [], removed: [], removedPending: [], output: undefined, widget: null, opened: [], pasteboard: "", webviews: [], completed: false, downloads: 0, alerts: [], presented: 0 }
  const fm = {
    fileExists: (p) => fs.existsSync(p),
    readString: (p) => fs.readFileSync(p, "utf8"),
    writeString: (p, s) => fs.writeFileSync(p, s),
    createDirectory: (p) => fs.mkdirSync(p, { recursive: true }),
    remove: (p) => fs.rmSync(p, { recursive: true, force: true }),
    copy: (a, b) => fs.copyFileSync(a, b),
    joinPath: (a, b) => path.join(a, b),
    documentsDirectory: () => dir,
    modificationDate: (p) => fs.statSync(p).mtime,
    downloadFileFromiCloud: () => { env.downloads++; return opts.stuck ? new Promise(() => {}) : Promise.resolve() },
    listContents: (p) => fs.readdirSync(p),
  }
  if (opts.downloaded !== undefined) fm.isFileDownloaded = () => opts.downloaded
  class Notification {
    constructor() { this.actions = []; this.userInfo = {}; this.when = null }
    addAction(title, url) { this.actions.push({ title, url }) }
    setTriggerDate(d) { this.when = d.getTime() }
    async schedule() { env.notifications = env.notifications.filter((n) => !this.identifier || n.identifier !== this.identifier); env.notifications.push(this) }
    static async removeDelivered(ids) { env.removed.push(...ids) }
    static async removePending(ids) { env.removedPending.push(...ids); env.notifications = env.notifications.filter((n) => !ids.includes(n.identifier)) }
  }
  class Alert { addAction() {} async present() { env.alerts.push({ title: this.title, message: this.message }); return opts.alertPick || 0 } }
  class Request { constructor(url) { this.url = url } async loadString() { if (opts.request) return opts.request(this.url); throw new Error("no network") } }
  // 가짜 화면: 앱이 화면에 보낸 말은 html 뒤에 붙여 두어 시험에서 찾아볼 수 있게 합니다.
  // 화면의 말을 기다리는 호출에는 '보여요' 인사를 한 번 돌려주고, 그 뒤로는 답하지 않습니다. 띄우면 잠깐 뒤(presentMs)에 사람이 닫은 것처럼 끝납니다.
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
    module: { filename: path.join(dir, "가계부.js"), exports: {} },
    args: Object.assign({ plainTexts: [], shortcutParameter: null, queryParameters: {}, widgetParameter: null }, opts.args || {}),
    config: Object.assign({ runsInApp: false, runsInWidget: false, runsWithSiri: false, widgetFamily: null }, opts.config || {}),
    Script: { name: () => "가계부", complete: () => { env.completed = true }, setShortcutOutput: (v) => { env.output = v }, setWidget: (w) => { env.widget = w } },
    FileManager: { local: () => fm, iCloud: () => fm },
    // 시험에서는 시계를 200배 빠르게 돌립니다. 진짜 브라우저로 보는 시험(realTimers)만 제 속도로 돕니다.
    Timer: { schedule: (ms, repeats, cb) => { const t = setTimeout(cb, opts.realTimers ? ms : Math.max(1, ms / 200)); if (opts.realTimers && t.unref) t.unref(); return t } },
    Notification, Alert, Request, Color, Font, Size, Point, Rect, Path, LinearGradient, DrawContext, ListWidget,
    SFSymbol: { named: (name) => ({ name, applyFont() {}, image: { sf: name } }) },
    Data: { fromBase64String: (s) => ({ b64: s }) },
    Image: { fromData: (d) => ({ png: d.b64 }) },
    WebView: WebViewClass,
    Safari: { open: (u) => env.opened.push(u) },
    Pasteboard: { copy: (s) => { env.pasteboard = s } },
    URLScheme: { forRunningScript: () => "scriptable:///run/%EA%B0%80%EA%B3%84%EB%B6%80" },
    // 스크립트가 남기는 기록 가운데 '결과: …' 줄은 시험에서 볼 수 있게 env.result 에 적어 둡니다 (단축어에 돌려주는 답은 env.output)
    console: opts.console || { log(x) { const m = /^\[가계부\] [\d.]+초 결과: ([\s\S]*)$/.exec(String(x)); if (m) env.result = m[1] }, warn() {}, error() {} },
  }
  return { env, globals }
}

// 시험할 파일: 기본은 아이폰에 넣는 gagyebu.js, GAGYEBU_CODE 로 다른 빌드를 지정할 수 있습니다.
const CODE_PATH = process.env.GAGYEBU_CODE || path.join(__dirname, "..", "gagyebu.js")
const CODE = () => fs.readFileSync(CODE_PATH, "utf8")

// 스크립트의 함수들만 꺼내 씁니다 (main 은 실행하지 않음).
async function load(opts) {
  const { env, globals } = makeEnv(opts)
  const names = Object.keys(globals).concat("__GAGYEBU_TEST__")
  await new AsyncFunction(...names, CODE())(...Object.values(globals), true)
  return { env, api: globals.module.exports, globals }
}
// 스크립트를 실제처럼 처음부터 끝까지 한 번 실행합니다.
async function run(opts) {
  const { env, globals } = makeEnv(opts)
  await new AsyncFunction(...Object.keys(globals), CODE())(...Object.values(globals))
  return env
}

// 위젯 미리보기: 가짜 위젯 트리를 HTML 로 그립니다.
function widgetHTML(w, width, height, dark) {
  const col = (c, fb) => (c ? (dark && c.dark ? c.dark : c.hex) : fb)
  const weight = (n) => (/bold|heavy|black/i.test(n) ? 700 : /semibold/i.test(n) ? 600 : /medium/i.test(n) ? 500 : 400)
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
  const node = (n, parentDir) => {
    if (n.type === "spacer") return n.length === null ? '<div style="flex:1 1 0"></div>' : `<div style="flex:none;${parentDir === "h" ? "width" : "height"}:${n.length}px"></div>`
    if (n.type === "text") {
      const f = n.font || { name: "system", size: 13 }
      return `<div style="flex:0 1 auto;min-width:0;font-size:${f.size}px;font-weight:${weight(f.name)};${/mono/i.test(f.name) ? "font-family:ui-monospace,monospace;" : ""}color:${col(n.textColor, dark ? "#efefef" : "#191919")};text-align:${n.align};${n.lineLimit === 1 ? "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" : ""}line-height:1.2">${esc(n.text)}</div>`
    }
    if (n.type === "image") {
      const sz = n.imageSize || { width: 16, height: 16 }
      const box = `flex:none;width:${sz.width}px;height:${sz.height}px;`
      if (n.image && n.image.png) return `<img alt="" src="data:image/png;base64,${n.image.png}" style="${box}display:block">`
      return `<div title="${esc((n.image && n.image.sf) || "")}" style="${box}border-radius:35%;background:${col(n.tintColor, "#888")}"></div>`
    }
    const p = n.padding || [0, 0, 0, 0]
    const size = n.size ? (n.size.width ? `width:${n.size.width}px;flex:none;` : "") + (n.size.height ? `height:${n.size.height}px;` : "") : ""
    const rgba = (c) => { const h = col(c, "#888"), v = parseInt(h.slice(1), 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${c.alpha === undefined ? 1 : c.alpha})` }
    let look = (n.backgroundGradient ? `background:linear-gradient(180deg,${n.backgroundGradient.colors.map((c) => col(c)).join(",")});` : n.backgroundColor ? `background:${col(n.backgroundColor)};` : "") + (n.cornerRadius ? `border-radius:${n.cornerRadius}px;` : "")
    let under = ""
    if (n.backgroundImage && n.backgroundImage.draw) {
      const d = n.backgroundImage.draw
      under = `<svg width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}" style="position:absolute;left:0;top:0">` + d.ops.map((o) => o.t === "line" ? `<polyline points="${o.pts.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ")}" fill="none" stroke="${rgba(o.c)}" stroke-width="${o.lw}"></polyline>` : `<ellipse cx="${o.r.x + o.r.width / 2}" cy="${o.r.y + o.r.height / 2}" rx="${o.r.width / 2}" ry="${o.r.height / 2}" fill="${rgba(o.c)}"></ellipse>`).join("") + "</svg>"
      look += "position:relative;"
    }
    const align = n.dir === "h" ? { top: "flex-start", center: "center", bottom: "flex-end" }[n.alignC] : "stretch"
    return `<div style="display:flex;flex-direction:${n.dir === "h" ? "row" : "column"};gap:${n.spacing || 0}px;align-items:${align};padding:${p[0]}px ${p[3]}px ${p[2]}px ${p[1]}px;${size}${parentDir === "h" && !n.size ? "flex:1 1 auto;min-width:0;" : ""}${parentDir === "v" && !(n.size && n.size.width) ? "align-self:stretch;" : ""}${look}">${under}${under ? `<div style="position:relative;flex:1;display:flex;flex-direction:${n.dir === "h" ? "row" : "column"}">${n.children.map((c) => node(c, n.dir)).join("")}</div>` : n.children.map((c) => node(c, n.dir)).join("")}</div>`
  }
  return `<div style="width:${width}px;height:${height}px;border-radius:22px;overflow:hidden;background:${col(w.backgroundColor, dark ? "#191919" : "#fff")};display:flex;flex-direction:column;font-family:-apple-system,'Noto Sans KR','Noto Sans CJK KR',sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.18)"><div style="flex:1;display:flex;flex-direction:column;min-height:0">${node(Object.assign(Object.create(Object.getPrototypeOf(w)), w, { size: null }), "v").replace('style="', 'style="flex:1;')}</div></div>`
}

module.exports = { makeEnv, load, run, widgetHTML, CODE_PATH }
