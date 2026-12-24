// ===== 자동 가계부 (GAGYEBU_SCRIPT_MARK) =====
// Scriptable 앱에서 돌아가는 스크립트입니다. 데이터는 아이폰 안(스크립트 폴더의 gagyebu-data)에만 저장됩니다.
const VERSION = "1.0.0"
const UPDATE_URL = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/gagyebu/gagyebu.js"
const DATA_DIR = "gagyebu-data"
const EXCLUDE = "제외"
const UNKNOWN = "알 수 없음"
const MIN = 60000

const DEFAULT_CATS = [
  { n: "식비", e: "🍚" }, { n: "카페", e: "☕" }, { n: "쇼핑", e: "🛍️" }, { n: "데이트", e: "💕" },
  { n: "교통", e: "🚌" }, { n: "생활", e: "🏠" }, { n: "구독", e: "📺" }, { n: "의료", e: "💊" },
  { n: "문화", e: "🎬" }, { n: "기타", e: "📦" },
]

// 가게 이름에 이 글자가 들어 있으면 해당 카테고리로 자동 분류합니다. (직접 고른 가게가 항상 우선)
const RULE_TABLE = [
  ["식비", "배달의민족 배민 우아한형제들 쿠팡이츠 요기요 땡겨요 맥도날드 버거킹 롯데리아 맘스터치 KFC 써브웨이 서브웨이 김밥 식당 치킨 BBQ BHC 교촌 굽네 피자 도미노 본죽 한솥 국밥 분식 떡볶이 반점 갈비 초밥 스시 돈까스 라멘 마라탕 족발 보쌈 샐러드 도시락 GS25 지에스25 CU 씨유 세븐일레븐 이마트24 미니스톱 편의점"],
  ["카페", "스타벅스 투썸 이디야 메가커피 메가엠지씨 컴포즈 빽다방 할리스 폴바셋 커피빈 파스쿠찌 엔제리너스 카페 커피 공차 배스킨 던킨 파리바게뜨 뚜레쥬르 베이커리 디저트 설빙"],
  ["쇼핑", "쿠팡 11번가 G마켓 지마켓 옥션 SSG 쓱닷컴 무신사 에이블리 지그재그 올리브영 유니클로 자라 아마존 알리익스프레스 테무 이케아 백화점 아울렛 29CM 오늘의집"],
  ["교통", "카카오T 카카오택시 택시 티머니 캐시비 버스 지하철 코레일 SRT KTX 고속버스 시외버스 주유소 GS칼텍스 SK에너지 S-OIL 에쓰오일 현대오일뱅크 하이패스 주차 쏘카 그린카 따릉이 철도"],
  ["구독", "넷플릭스 NETFLIX 유튜브 YOUTUBE 멜론 지니뮤직 스포티파이 SPOTIFY 디즈니 티빙 웨이브 왓챠 쿠팡와우 APPLE.COM 구글플레이 GOOGLE SK텔레콤 SKT LG유플러스 통신요금 ICLOUD CHATGPT OPENAI CLAUDE ANTHROPIC"],
  ["의료", "병원 의원 약국 치과 한의원 안과 피부과 내과 이비인후과 정형외과 메디컬 클리닉"],
  ["문화", "CGV 롯데시네마 메가박스 영화 교보문고 예스24 YES24 알라딘 인터파크 노래 PC방 피시방 볼링 당구 티켓 스팀 STEAM 닌텐도"],
  ["생활", "이마트 홈플러스 롯데마트 코스트코 마켓컬리 컬리 하나로마트 다이소 미용 헤어 세탁 관리비 전기요금 도시가스 수도요금 철물 문구"],
]

// 특정 앱을 열 때 띄우는 "잔소리" 묶음. 같은 묶음의 가게는 횟수를 합쳐서 셉니다.
const NAG_GROUPS = [
  { id: "배달", apps: ["배달의민족", "배민", "쿠팡이츠", "요기요", "땡겨요"], keys: ["배달의민족", "배민", "우아한형제들", "쿠팡이츠", "요기요", "땡겨요"] },
]
// "그래도 할래요"를 누르면 돌아갈 앱 주소
const APP_SCHEMES = { "배달의민족": "baemin://", "배민": "baemin://", "쿠팡이츠": "coupangeats://", "요기요": "yogiyoapp://", "쿠팡": "coupang://" }

// ---------- 공통 도구 ----------
const pad2 = (n) => String(n).padStart(2, "0")
const won = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) }
const monthKey = (ts) => dayKey(ts).slice(0, 7)
const hhmm = (ts) => { const d = new Date(ts); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) }
const norm = (s) => String(s || "").toLowerCase().replace(/\(주\)|주식회사|㈜/g, "").replace(/[\s\-_.,()（）\[\]·*'"]/g, "")
const newId = (ts) => "t" + ts.toString(36) + Math.floor(Math.random() * 1679616).toString(36)
const safeJSON = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
const cut = (s, n) => { const a = Array.from(String(s)); return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join("") }

const BUILTIN = []
for (const row of RULE_TABLE) for (const w of row[1].split(" ")) if (w) BUILTIN.push({ k: norm(w), cat: row[0] })
BUILTIN.sort((a, b) => b.k.length - a.k.length)

const RE_PG = /카카오페이|네이버페이|네이버파이낸셜|토스페이|이니시스|나이스페이|NICE|KCP|페이코|PAYCO|스마일페이|SSG페이|쓱페이|삼성페이|애플페이/i
const RE_SELF = /카카오페이|페이머니|충전|카드대금|결제대금|NH카드|농협카드|세이프박스|저금통|내\s*계좌|본인/i

function defaultData() {
  return { v: 1, tx: [], rules: {}, cats: DEFAULT_CATS.map((c) => ({ n: c.n, e: c.e })), bypass: {}, held: {}, log: [] }
}
function migrate(d) {
  const base = defaultData()
  for (const k of Object.keys(base)) if (d[k] === undefined || d[k] === null) d[k] = base[k]
  if (!Array.isArray(d.cats) || !d.cats.length) d.cats = base.cats
  return d
}
const catEmoji = (data, cat) => {
  if (cat === EXCLUDE) return "↔️"
  const c = data.cats.find((x) => x.n === cat)
  return c ? c.e : "❓"
}
const isSpend = (t) => (t.kind === "pay" || t.kind === "out") && !t.cx && t.cat !== EXCLUDE
const sumAmt = (list) => list.reduce((s, t) => s + t.amt, 0)
const spendOnDay = (data, key) => data.tx.filter((t) => isSpend(t) && dayKey(t.ts) === key).sort((a, b) => b.ts - a.ts)
const spendInMonth = (data, ym) => data.tx.filter((t) => isSpend(t) && monthKey(t.ts) === ym)
const uncategorized = (data) => data.tx.filter((t) => isSpend(t) && !t.cat).sort((a, b) => b.ts - a.ts)

// ---------- 자동 분류 ----------
function categorize(data, merchant) {
  const key = norm(merchant)
  if (!key || merchant === UNKNOWN) return ""
  if (data.rules[key]) return data.rules[key]
  for (const r of BUILTIN) {
    const ascii = /^[a-z0-9]+$/.test(r.k)
    if (ascii && r.k.length <= 3 ? key.startsWith(r.k) : key.includes(r.k)) {
      return data.cats.some((c) => c.n === r.cat) ? r.cat : ""
    }
  }
  return ""
}
function learn(data, merchant, cat) {
  if (!cat || !merchant || merchant === UNKNOWN || RE_PG.test(merchant)) return
  const key = norm(merchant)
  if (key.length < 2) return
  data.rules[key] = cat
  for (const t of data.tx) if (isSpend(t) && !t.cat && norm(t.m) === key) t.cat = cat
}

// ---------- 알림 글자 읽기 ----------
const RE_SKIP = /인증\s*(번호|코드)|일회용|OTP|\(광고\)|\[광고\]|결제\s*예정|출금\s*예정|이체\s*예정|청구\s*금액|명세서|한도\s*(안내|변경|초과)|거절|실패|미승인|승인\s*요청|결제\s*요청/i
const RE_BAL = /(거래\s*후\s*잔액|잔여\s*잔액|잔여\s*한도|이용\s*한도|잔액|출금\s*가능\s*금액|총\s*누적|누적|이용\s*가능)\s*[:：]?\s*-?[\d,]+\s*원?/g
const RE_ACCT = /(입출금통장|입출금계좌|모임통장|개인사업자통장|저금통|세이프박스|통장|계좌|체크카드|신용카드|카드)\s*(\([^)]*\)|\[[^\]]*\])?\s*$/
const RE_AMT = /([\d,]*\d)\s*원/g

function detectKind(text) {
  const t = text.replace(/입출금|출금\s*가능\s*금액/g, "")
  if (/취소|환불/.test(t)) return "cancel"
  if (/입금|받았|환급/.test(t)) return "in"
  if (/체크카드|신용카드|카드|승인|결제|사용/.test(t)) return "pay"
  if (/출금|이체|송금|보냈|인출|납부/.test(t)) return "out"
  return null
}
function detectSrc(text) {
  if (/NH\s*카드|NH\s*pay|NH\s*농협|농협\s*카드|올원|콕뱅크|^\s*\[?NH/i.test(text)) return "농협"
  if (/카카오뱅크|체크카드\s*\(|입출금통장|세이프박스|모임통장|저금통/.test(text)) return "카카오뱅크"
  if (/카카오페이|페이머니/.test(text)) return "카카오페이"
  if (/NH|농협/i.test(text)) return "농협"
  return "기타"
}
function cleanMerchant(s) {
  s = String(s || "").replace(RE_BAL, " ").replace(/\[[^\]]*\]/g, " ").replace(/[\d,]*\d\s*원/g, " ")
  s = s.replace(/\s+/g, " ").replace(/^[\s·|｜:：,\-]+|[\s·|｜:：,\-.]+$/g, "")
  return cut(s, 30)
}
function stripNoise(s) {
  s = String(s || "").replace(RE_BAL, "\n").replace(/[\d,]*\d\s*원/g, "\n")
  s = s.replace(/\d{4}[-.\/]\d{1,2}[-.\/]\d{1,2}/g, "\n").replace(/\d{1,2}[\/.]\d{1,2}(?!\d)/g, "\n").replace(/\d{1,2}:\d{2}(:\d{2})?/g, "\n")
  s = s.replace(/[가-힣]\*+[가-힣]*|\d\*\d\*|\(\d{2,4}\)|\[[^\]]*\]/g, "\n")
  s = s.replace(/승인\s*취소|결제\s*취소|일시불|\d+\s*개월|할부|체크카드|신용카드|승인|결제|출금|입금|취소|환불|완료|알림|내역|거래|이용|사용/g, "\n")
  s = s.replace(/되었습니다|됐습니다|됐어요|했어요|했습니다|하셨습니다|되었어요|드립니다|입니다/g, "\n")
  s = s.replace(/카카오뱅크|NH\s*pay|NH\s*카드|NH농협|농협카드|NH|농협|올원|카드|안내/gi, "\n")
  const chunks = s.split(/[\n|｜·,!]+/).map((x) => x.replace(/\s+/g, " ").trim().replace(/(에서|에게|으로)$/, "").replace(/^[\s:：\-.]+|[\s:：\-.]+$/g, "")).filter((x) => x.length >= 2 && !/^(에서|에게|으로|에서의)$/.test(x))
  chunks.sort((a, b) => b.length - a.length)
  return chunks.length ? cleanMerchant(chunks[0]) : ""
}
function extractMerchant(text, kind) {
  const lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean)
  // 1) "체크카드(1234) | 가게"
  for (const ln of lines) {
    const parts = ln.split(/\s*[|｜]\s*/)
    if (parts.length >= 2) {
      const cand = parts.map(cleanMerchant).filter((p) => p && !RE_ACCT.test(p) && !/^(출금|입금|결제|승인|취소|완료)$/.test(p))
      if (cand.length) return cand[cand.length - 1]
    }
  }
  // 2) "보낸사람 → 입출금통장(1234)"
  for (const ln of lines) {
    if (/→|←|->|<-/.test(ln)) {
      const cand = ln.split(/\s*(?:→|←|->|<-)\s*/).map(cleanMerchant).filter((p) => p && !RE_ACCT.test(p))
      if (cand.length) return kind === "in" ? cand[0] : cand[cand.length - 1]
    }
  }
  // 3) "가게에서 12,000원"
  let m = text.match(/([^\n|｜·,]{1,40}?)\s*에서\s*[\d,]*\d\s*원/)
  if (m) { const s = stripNoise(m[1]) || cleanMerchant(m[1]); if (s) return s }
  // 4) "12/24 12:34 가게"
  m = text.match(/\d{1,2}[\/.]\d{1,2}\s+\d{1,2}:\d{2}(?::\d{2})?\s+([^\n]+)/)
  if (m) { const s = stripNoise(m[1]) || cleanMerchant(m[1]); if (s) return s }
  // 5) 나머지 글자 중 가장 긴 덩어리
  return stripNoise(text)
}
function parseNotice(raw) {
  const text = String(raw || "").replace(/\r/g, "").replace(/[ \t]+/g, " ").trim()
  if (!text) return { ok: false, why: "빈 알림" }
  if (RE_SKIP.test(text)) return { ok: false, why: "거래 알림 아님" }
  const kind = detectKind(text)
  if (!kind) return { ok: false, why: "거래 단어 없음" }
  const noBal = text.replace(RE_BAL, " ")
  let amt = 0
  RE_AMT.lastIndex = 0
  let m
  while ((m = RE_AMT.exec(noBal))) { const v = parseInt(m[1].replace(/,/g, ""), 10); if (v > 0) { amt = v; break } }
  if (!amt) return { ok: false, why: "금액 없음" }
  const merchant = extractMerchant(text, kind) || UNKNOWN
  return { ok: true, kind, amt, merchant, src: detectSrc(text) }
}

// 알림 한 건을 가계부에 반영합니다.
function ingest(data, raw, now) {
  const text = String(raw || "").replace(/\r/g, "").trim()
  const res = { msg: "", tx: null, ask: false }
  const logit = (r) => { data.log.unshift({ ts: now, raw: text.slice(0, 300), r }); data.log.length = Math.min(data.log.length, 40); res.msg = r; return res }
  if (!text) return logit("무시: 빈 알림")
  if (data.log.some((l) => l.raw === text.slice(0, 300) && now - l.ts < MIN && !/^무시/.test(l.r))) return logit("무시: 같은 알림 중복")
  const p = parseNotice(text)
  if (!p.ok) return logit("무시: " + p.why)

  if (p.kind === "cancel") {
    const key = norm(p.merchant)
    const hit = data.tx.filter((t) => (t.kind === "pay" || t.kind === "out") && !t.cx && t.amt === p.amt && now - t.ts < 90 * 86400000)
      .sort((a, b) => b.ts - a.ts)
      .find((t) => p.merchant === UNKNOWN || t.m === UNKNOWN || norm(t.m) === key || RE_PG.test(t.m))
    if (hit) { hit.cx = now; return logit("취소 처리: " + hit.m + " " + won(p.amt) + "원") }
    const t = { id: newId(now), ts: now, amt: p.amt, m: p.merchant, cat: "", src: p.src, kind: "in", memo: "취소/환불" }
    data.tx.push(t); res.tx = t
    return logit("환불 기록: " + p.merchant + " " + won(p.amt) + "원")
  }
  if (p.kind === "in") {
    const t = { id: newId(now), ts: now, amt: p.amt, m: p.merchant, cat: "", src: p.src, kind: "in" }
    data.tx.push(t); res.tx = t
    return logit("입금 기록: " + p.merchant + " " + won(p.amt) + "원")
  }

  // 같은 결제가 카드 앱과 간편결제 앱에서 따로 알림 올 때 한 건으로 합칩니다.
  const twin = data.tx.find((t) => isSpend(t) && t.amt === p.amt && Math.abs(now - t.ts) < 3 * MIN)
  if (twin) {
    const newGeneric = RE_PG.test(p.merchant) || p.merchant === UNKNOWN
    const oldGeneric = RE_PG.test(twin.m) || twin.m === UNKNOWN
    if (newGeneric && !oldGeneric) { if (p.src !== twin.src) twin.via = p.src; return logit("중복 합침: " + twin.m + " " + won(p.amt) + "원") }
    if (oldGeneric && !newGeneric) {
      if (p.src !== twin.src) { twin.via = twin.src; twin.src = p.src }
      twin.m = p.merchant
      if (!twin.cat || twin.auto) { twin.cat = categorize(data, p.merchant); twin.auto = 1 }
      res.tx = twin; res.ask = !twin.cat
      return logit("중복 합침: " + twin.m + " " + won(p.amt) + "원" + (twin.cat ? " (" + twin.cat + ")" : " (미분류)"))
    }
  }

  const t = { id: newId(now), ts: now, amt: p.amt, m: p.merchant, cat: "", src: p.src, kind: p.kind, auto: 1 }
  if (p.kind === "out" && RE_SELF.test(p.merchant)) t.cat = EXCLUDE
  else t.cat = categorize(data, p.merchant)
  data.tx.push(t)
  res.tx = t
  res.ask = !t.cat
  return logit("기록: " + t.m + " " + won(t.amt) + "원 (" + (t.cat || "미분류") + ")")
}

// ---------- 잔소리(특정 앱 열 때) ----------
function nagInfo(data, app, now) {
  const a = norm(app)
  const g = NAG_GROUPS.find((x) => x.apps.some((n) => norm(n) === a))
  const id = g ? g.id : app
  const keys = (g ? g.keys : [app]).map(norm).filter(Boolean)
  const others = g ? [] : [].concat(...NAG_GROUPS.map((x) => x.keys.map(norm)))
  const hits = spendInMonth(data, monthKey(now)).filter((t) => { const m = norm(t.m); return keys.some((k) => m.includes(k)) && !others.some((k) => m.includes(k)) })
  const n = hits.length
  const sum = sumAmt(hits)
  let line, ask
  if (g && g.id === "배달") {
    line = n ? "이번 달 배달 " + n + "번 시켜먹었어요." : "이번 달은 아직 배달을 안 시켰어요."
    ask = n ? "그래도 시켜먹을건가요?" : "정말 시켜먹을건가요?"
  } else {
    line = n ? "이번 달 " + app + "에서 " + n + "번 썼어요." : "이번 달 " + app + "에서 아직 쓴 돈이 없어요."
    ask = n ? "그래도 쓸 건가요?" : "정말 쓸 건가요?"
  }
  const recent = hits.some((t) => now - t.ts < 120 * MIN && now >= t.ts)
  const skip = (data.bypass[id] || 0) > now || recent
  const held = (data.held[monthKey(now)] || 0)
  return { id, app, n, sum, sumText: won(sum), line, ask, mood: n >= 8 ? "shock" : n >= 3 ? "worry" : "calm", skip, held, scheme: APP_SCHEMES[app] || "" }
}

// ---------- 저장소 ----------
const Store = {
  fm: null, dir: "", path: "", bak: "", inbox: "", file: "",
  init() {
    if (this.fm) return
    const file = (typeof module !== "undefined" && module.filename) || ""
    let fm = null
    if (/Mobile Documents/i.test(file)) { try { fm = FileManager.iCloud() } catch (e) { fm = null } }
    if (!fm) fm = FileManager.local()
    const base = file ? file.replace(/\/[^\/]*$/, "") : fm.documentsDirectory()
    this.fm = fm
    this.file = file
    this.dir = fm.joinPath(base, DATA_DIR)
    this.path = fm.joinPath(this.dir, "data.json")
    this.bak = fm.joinPath(this.dir, "data.backup.json")
    this.inbox = fm.joinPath(this.dir, "inbox.txt")
  },
  async readText(p) {
    const fm = this.fm
    if (!fm.fileExists(p)) return null
    try { await fm.downloadFileFromiCloud(p) } catch (e) {}
    return fm.readString(p)
  },
  async load() {
    this.init()
    const fm = this.fm
    let data = null
    let broken = false
    for (const p of [this.path, this.bak]) {
      if (!fm.fileExists(p)) continue
      try {
        const d = JSON.parse(await this.readText(p))
        if (d && Array.isArray(d.tx)) { data = migrate(d); break }
        broken = true
      } catch (e) { broken = true }
    }
    if (!data) {
      if (broken) throw new Error("가계부 데이터를 읽지 못했어요")
      data = defaultData()
    }
    // 읽기 실패했을 때 따로 보관해 둔 알림을 다시 반영
    try {
      const s = await this.readText(this.inbox)
      if (s) {
        for (const ln of s.split("\n")) { if (!ln.trim()) continue; try { const o = JSON.parse(ln); ingest(data, o.raw, o.ts) } catch (e) {} }
        fm.remove(this.inbox)
        this.save(data)
      }
    } catch (e) {}
    return data
  },
  save(data) {
    this.init()
    const fm = this.fm
    if (!fm.fileExists(this.dir)) fm.createDirectory(this.dir, true)
    try {
      if (fm.fileExists(this.path)) {
        const stale = !fm.fileExists(this.bak) || Date.now() - fm.modificationDate(this.bak).getTime() > 86400000
        if (stale) { if (fm.fileExists(this.bak)) fm.remove(this.bak); fm.copy(this.path, this.bak) }
      }
    } catch (e) {}
    fm.writeString(this.path, JSON.stringify(data))
  },
  stash(raw, ts) {
    this.init()
    const fm = this.fm
    try {
      if (!fm.fileExists(this.dir)) fm.createDirectory(this.dir, true)
      const old = fm.fileExists(this.inbox) ? fm.readString(this.inbox) : ""
      fm.writeString(this.inbox, old + JSON.stringify({ raw, ts }) + "\n")
    } catch (e) {}
  },
}

// ---------- 위젯 ----------
const dyn = (l, d) => Color.dynamic(new Color(l), new Color(d))
function buildWidget(data, family, now) {
  const INK = dyn("#191919", "#efefef"), SUB = dyn("#666666", "#9c9c9c"), WARN = dyn("#b25c00", "#ffb65c")
  const w = new ListWidget()
  const today = spendOnDay(data, dayKey(now))
  const total = sumAmt(today)
  const month = sumAmt(spendInMonth(data, monthKey(now)))
  const unc = uncategorized(data).length
  try { w.url = URLScheme.forRunningScript() } catch (e) {}
  w.refreshAfterDate = new Date(now + 5 * MIN)

  const text = (parent, s, font, color, limit) => { const t = parent.addText(String(s)); t.font = font; if (color) t.textColor = color; t.lineLimit = limit || 1; return t }

  if (family === "accessoryInline") { text(w, "오늘 " + won(total) + "원", Font.systemFont(12)); return w }
  if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true
    const short = total >= 10000 ? (Math.round(total / 1000) / 10) + "만" : won(total)
    text(w, "오늘", Font.systemFont(9)).centerAlignText()
    const t = text(w, short, Font.boldSystemFont(13)); t.minimumScaleFactor = 0.5; t.centerAlignText()
    return w
  }
  if (family === "accessoryRectangular") {
    text(w, "오늘 지출", Font.systemFont(11))
    const t = text(w, won(total) + "원", Font.boldSystemFont(17)); t.minimumScaleFactor = 0.6
    text(w, today.length + "건" + (unc ? " · 미분류 " + unc + "건" : ""), Font.systemFont(11))
    return w
  }

  w.backgroundColor = dyn("#ffffff", "#191919")
  const row = (parent, t, size, nameLen, withTime) => {
    const r = parent.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.spacing = 4
    if (withTime) text(r, hhmm(t.ts), Font.regularMonospacedSystemFont(size - 2), SUB)
    text(r, catEmoji(data, t.cat), Font.systemFont(size))
    text(r, cut(t.m, nameLen), Font.systemFont(size), INK)
    r.addSpacer()
    text(r, won(t.amt), Font.mediumSystemFont(size), INK)
  }
  const footer = (parent, size) => {
    if (unc) text(parent, "미분류 " + unc + "건 · 눌러서 분류", Font.semiboldSystemFont(size), WARN)
    else text(parent, "이번 달 " + won(month) + "원", Font.systemFont(size), SUB)
  }
  const empty = (parent, size) => text(parent, "아직 쓴 돈이 없어요", Font.systemFont(size), SUB)

  if (family === "small") {
    w.setPadding(14, 14, 12, 14)
    const h = w.addStack(); h.layoutHorizontally(); h.centerAlignContent()
    text(h, "오늘 지출", Font.semiboldSystemFont(12), SUB); h.addSpacer(); text(h, today.length + "건", Font.systemFont(11), SUB)
    const t = text(w, won(total) + "원", Font.boldRoundedSystemFont(24), INK); t.minimumScaleFactor = 0.5
    w.addSpacer(6)
    if (!today.length) empty(w, 12)
    for (const x of today.slice(0, 3)) { row(w, x, 11, 6, false); w.addSpacer(3) }
    w.addSpacer()
    footer(w, 10)
    return w
  }

  if (family === "large" || family === "extraLarge") {
    w.setPadding(16, 16, 14, 16)
    const h = w.addStack(); h.layoutHorizontally(); h.bottomAlignContent()
    const l = h.addStack(); l.layoutVertically()
    text(l, "오늘 지출", Font.semiboldSystemFont(13), SUB)
    const t = text(l, won(total) + "원", Font.boldRoundedSystemFont(30), INK); t.minimumScaleFactor = 0.5
    h.addSpacer()
    const r = h.addStack(); r.layoutVertically()
    text(r, "이번 달", Font.systemFont(11), SUB).rightAlignText()
    text(r, won(month) + "원", Font.semiboldSystemFont(14), INK).rightAlignText()
    w.addSpacer(10)
    if (!today.length) empty(w, 13)
    const max = 10
    for (const x of today.slice(0, max)) { row(w, x, 13, 13, true); w.addSpacer(5) }
    if (today.length > max) text(w, "외 " + (today.length - max) + "건", Font.systemFont(11), SUB)
    w.addSpacer()
    footer(w, 11)
    return w
  }

  // medium
  w.setPadding(14, 16, 14, 16)
  const main = w.addStack(); main.layoutHorizontally(); main.spacing = 14
  const l = main.addStack(); l.layoutVertically(); l.size = new Size(112, 0)
  text(l, "오늘 지출", Font.semiboldSystemFont(12), SUB)
  const t = text(l, won(total) + "원", Font.boldRoundedSystemFont(22), INK); t.minimumScaleFactor = 0.5
  text(l, today.length + "건", Font.systemFont(11), SUB)
  l.addSpacer()
  footer(l, 10)
  const r = main.addStack(); r.layoutVertically()
  if (!today.length) empty(r, 12)
  const max = today.length > 5 ? 4 : 5
  for (const x of today.slice(0, max)) { row(r, x, 12, 9, false); r.addSpacer(4) }
  if (today.length > max) text(r, "외 " + (today.length - max) + "건", Font.systemFont(10), SUB)
  r.addSpacer()
  return w
}

// ---------- 알림(미분류 물어보기) ----------
const runURL = () => { try { return URLScheme.forRunningScript() } catch (e) { return "scriptable:///run/" + encodeURIComponent(Script.name()) } }
const withQuery = (base, q) => base + (base.includes("?") ? "&" : "?") + Object.keys(q).map((k) => k + "=" + encodeURIComponent(q[k])).join("&")
async function askCategory(data, t) {
  try {
    const base = runURL()
    const n = new Notification()
    n.identifier = "gagyebu-" + t.id
    n.threadIdentifier = "gagyebu"
    n.title = "어디에 쓴 돈인가요?"
    n.body = t.m + " " + won(t.amt) + "원 · 길게 눌러 고르기"
    n.openURL = withQuery(base, { act: "pick", id: t.id })
    for (const c of data.cats.slice(0, 9)) n.addAction(c.e + " " + c.n, withQuery(base, { act: "setcat", id: t.id, cat: c.n }))
    await n.schedule()
  } catch (e) {}
}
async function clearAsk(id) { try { await Notification.removeDelivered(["gagyebu-" + id]) } catch (e) {} }

// ---------- 화면(가계부) ----------
function viewState(data, extra) {
  const s = {
    now: Date.now(), version: VERSION, exclude: EXCLUDE, unknown: UNKNOWN, cats: data.cats, rules: data.rules, log: data.log,
    tx: data.tx.map((t) => ({ id: t.id, ts: t.ts, amt: t.amt, m: t.m, cat: t.cat || "", src: t.src || "", via: t.via || "", kind: t.kind, cx: t.cx || 0, memo: t.memo || "" })),
  }
  return Object.assign(s, extra || {})
}
function toCSV(data) {
  const q = (s) => '"' + String(s === undefined || s === null ? "" : s).replace(/"/g, '""') + '"'
  const rows = [["날짜", "시간", "가게", "금액", "카테고리", "결제수단", "종류", "취소", "메모"].join(",")]
  const kinds = { pay: "결제", out: "출금", in: "입금" }
  for (const t of data.tx.slice().sort((a, b) => a.ts - b.ts)) {
    rows.push([dayKey(t.ts), hhmm(t.ts), q(t.m), t.amt, q(t.cat || "미분류"), q(t.src), kinds[t.kind] || t.kind, t.cx ? "취소" : "", q(t.memo)].join(","))
  }
  return rows.join("\n")
}
async function selfUpdate() {
  const req = new Request(UPDATE_URL + "?t=" + Date.now())
  req.timeoutInterval = 20
  const code = await req.loadString()
  if (!code || code.length < 5000 || code.indexOf("GAGYEBU_SCRIPT_MARK") < 0) throw new Error("내려받기 실패")
  const m = code.match(/const VERSION = "([^"]+)"/)
  const v = m ? m[1] : "?"
  let cur = ""
  try { cur = Store.fm.readString(Store.file) } catch (e) {}
  if (cur === code) return "이미 최신이에요 (" + VERSION + ")"
  Store.fm.writeString(Store.file, code)
  return v + "로 업데이트했어요. 닫았다가 다시 열어주세요."
}
async function handleUI(data, msg) {
  const find = (id) => data.tx.find((t) => t.id === id)
  switch (msg.type) {
    case "setcat": {
      const t = find(msg.id); if (!t) return "항목을 찾지 못했어요"
      t.cat = msg.cat || ""; delete t.auto
      learn(data, t.m, t.cat)
      Store.save(data); await clearAsk(t.id)
      return t.m + " → " + (t.cat || "미분류")
    }
    case "save": {
      const f = msg.tx || {}
      const amt = Math.round(Number(f.amt) || 0)
      if (!(amt > 0)) return "금액을 입력해 주세요"
      let t = f.id ? find(f.id) : null
      const isNew = !t
      if (isNew) { const ts = Number(f.ts) || Date.now(); t = { id: newId(Date.now()), ts, amt, m: UNKNOWN, cat: "", src: "직접", kind: "pay" }; data.tx.push(t) }
      const before = t.cat
      t.amt = amt
      t.m = cut(String(f.m || "").trim() || UNKNOWN, 30)
      t.cat = f.cat || ""
      if (Number(f.ts)) t.ts = Number(f.ts)
      t.memo = String(f.memo || "").slice(0, 100)
      delete t.auto
      if (t.cat && (isNew || t.cat !== before)) learn(data, t.m, t.cat)
      Store.save(data); if (t.cat) await clearAsk(t.id)
      return isNew ? "추가했어요" : "저장했어요"
    }
    case "del": {
      const i = data.tx.findIndex((t) => t.id === msg.id); if (i < 0) return ""
      data.tx.splice(i, 1); Store.save(data); await clearAsk(msg.id)
      return "삭제했어요"
    }
    case "uncancel": { const t = find(msg.id); if (t) { delete t.cx; Store.save(data) } return "취소 표시를 풀었어요" }
    case "addcat": {
      const n = String(msg.n || "").trim().slice(0, 8)
      if (!n || n === EXCLUDE) return "이름을 입력해 주세요"
      if (data.cats.some((c) => c.n === n)) return "이미 있는 카테고리예요"
      data.cats.push({ n, e: String(msg.e || "").trim() || "🏷" }); Store.save(data)
      return n + " 카테고리를 추가했어요"
    }
    case "delcat": {
      if (data.cats.length <= 1) return "카테고리는 하나 이상 있어야 해요"
      data.cats = data.cats.filter((c) => c.n !== msg.n)
      for (const k of Object.keys(data.rules)) if (data.rules[k] === msg.n) delete data.rules[k]
      for (const t of data.tx) if (t.cat === msg.n) t.cat = ""
      Store.save(data)
      return msg.n + " 카테고리를 지웠어요"
    }
    case "delrule": { delete data.rules[msg.k]; Store.save(data); return "지웠어요" }
    case "copy": { Pasteboard.copy(String(msg.text || "")); return "복사했어요" }
    case "csv": { Pasteboard.copy(toCSV(data)); return "전체 내역을 복사했어요" }
    case "update": return await selfUpdate()
    default: return ""
  }
}
async function runApp(extra) {
  let data = await Store.load()
  const wv = new WebView()
  await wv.loadHTML(UI_HTML.replace("/*__DATA__*/null", () => safeJSON(viewState(data, extra))))
  let open = true
  const pump = async () => {
    while (open) {
      let raw
      try { raw = await wv.evaluateJavaScript("window.__pump()", true) } catch (e) { break }
      if (!open) break
      let msg = null
      try { msg = JSON.parse(raw) } catch (e) { continue }
      let toast = ""
      try { data = await Store.load(); toast = (await handleUI(data, msg)) || "" } catch (e) { toast = "오류: " + (e && e.message ? e.message : e) }
      try { await wv.evaluateJavaScript("window.__setData(" + safeJSON(viewState(data, { toast })) + ")", false) } catch (e) {}
    }
  }
  pump()
  await wv.present(true)
  open = false
}
async function runNag(app) {
  const now = Date.now()
  const data = await Store.load()
  const info = nagInfo(data, app, now)
  const wv = new WebView()
  await wv.loadHTML(NAG_HTML.replace("/*__DATA__*/null", () => safeJSON(info)))
  const choice = wv.evaluateJavaScript("window.__pump()", true).catch(() => "closed")
  const shown = wv.present(true).then(() => "closed")
  const r = await Promise.race([choice, shown])
  if (r === "go") {
    const d = await Store.load()
    d.bypass[info.id] = Date.now() + 30 * MIN
    Store.save(d)
    if (info.scheme) Safari.open(info.scheme)
  } else if (r === "stop") {
    const d = await Store.load()
    const ym = monthKey(Date.now())
    d.held[ym] = (d.held[ym] || 0) + 1
    Store.save(d)
    await shown
  }
}
async function nagBanner(info) {
  try {
    const n = new Notification()
    n.identifier = "gagyebu-nag"
    n.threadIdentifier = "gagyebu-nag"
    n.title = "🐷 " + info.line
    n.body = info.ask + (info.n ? " (이번 달 " + info.sumText + "원)" : "")
    n.openURL = withQuery(runURL(), { act: "nag", app: info.app })
    await n.schedule()
  } catch (e) {}
}

// ---------- 실행 ----------
function inputText() {
  const parts = []
  try { for (const s of args.plainTexts || []) parts.push(String(s)) } catch (e) {}
  const sp = args.shortcutParameter
  if (typeof sp === "string" || typeof sp === "number") parts.push(String(sp))
  else if (Array.isArray(sp)) for (const s of sp) parts.push(typeof s === "string" ? s : JSON.stringify(s))
  else if (sp && typeof sp === "object") for (const k of Object.keys(sp)) parts.push(String(sp[k]))
  return parts.join("\n").trim()
}
async function main() {
  Store.init()
  const now = Date.now()
  const q = args.queryParameters || {}
  const text = inputText()

  if (config.runsInWidget) {
    let data
    try { data = await Store.load() } catch (e) { data = defaultData() }
    Script.setWidget(buildWidget(data, config.widgetFamily || "medium", now))
    return
  }

  if (q.act === "setcat" && q.id) {
    const data = await Store.load()
    const toast = await handleUI(data, { type: "setcat", id: q.id, cat: q.cat || "" })
    return runApp({ toast, tab: "today" })
  }
  if (q.act === "pick") return runApp({ tab: "today", focus: q.id || "" })
  if (q.act === "nag" && q.app) return runNag(q.app)
  if (q.act === "update") { const r = await selfUpdate(); return runApp({ toast: r, tab: "set" }) }

  const cmd = text.match(/^\s*(nagcheck|nagshow|nag)\s+(.+?)\s*$/i)
  if (cmd) {
    const mode = cmd[1].toLowerCase()
    const app = cmd[2]
    if (mode === "nagshow" && config.runsInApp) return runNag(app)
    const data = await Store.load()
    const info = nagInfo(data, app, now)
    if (info.skip) { Script.setShortcutOutput("SKIP"); return }
    if (mode !== "nagcheck") await nagBanner(info)
    Script.setShortcutOutput(mode === "nagcheck" ? "SHOW" : info.line + " " + info.ask)
    return
  }

  if (text) {
    let data
    try { data = await Store.load() } catch (e) { Store.stash(text, now); Script.setShortcutOutput("보관: 나중에 반영"); return }
    const r = ingest(data, text, now)
    Store.save(data)
    if (r.ask && r.tx) await askCategory(data, r.tx)
    Script.setShortcutOutput(r.msg)
    return
  }

  if (config.runsInApp) return runApp({})

  const data = await Store.load()
  const today = spendOnDay(data, dayKey(now))
  Script.setShortcutOutput("오늘 지출 " + won(sumAmt(today)) + "원 (" + today.length + "건)")
}

// @@RUN@@ (빌드할 때 이 줄 위에 화면 HTML이 들어갑니다)
if (typeof __GAGYEBU_TEST__ !== "undefined") {
  module.exports = { parseNotice, ingest, categorize, learn, nagInfo, buildWidget, defaultData, viewState, handleUI, toCSV, main, Store, norm, won, dayKey, monthKey, isSpend, EXCLUDE, UNKNOWN }
} else {
  try { await main() } catch (e) {
    try { Script.setShortcutOutput("오류: " + (e && e.message ? e.message : e)) } catch (e2) {}
    if (config.runsInApp) { const a = new Alert(); a.title = "가계부 오류"; a.message = String(e && e.message ? e.message : e); a.addAction("확인"); await a.present() }
  }
  Script.complete()
}
