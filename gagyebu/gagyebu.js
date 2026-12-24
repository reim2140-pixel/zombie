// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: piggy-bank;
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

// ---------- 화면 HTML (src/ui.html, src/nag.html 에서 생성) ----------
const UI_HTML = [
  "<!doctype html>",
  "<html lang=\"ko\">",
  "<head>",
  "<meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover\">",
  "<title>가계부</title>",
  "<style>",
  ":root{--bg:#f3f4f6;--card:#ffffff;--ink:#191919;--sub:#666666;--line:#e7e8eb;--accent:#257de0;--on-accent:#ffffff;--chip:#eef0f3;--warn:#a85400;--warn-bg:#fff1dd;--danger:#c93536;--good:#1e7b34}",
  "@media (prefers-color-scheme:dark){:root{--bg:#0e0e0f;--card:#191919;--ink:#efefef;--sub:#9c9c9c;--line:#2b2b2e;--accent:#338ced;--on-accent:#ffffff;--chip:#262629;--warn:#ffb65c;--warn-bg:#35260f;--danger:#eb6263;--good:#4cc764}}",
  "*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "html,body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.4 -apple-system,BlinkMacSystemFont,\"Apple SD Gothic Neo\",\"Noto Sans KR\",\"Noto Sans CJK KR\",sans-serif;-webkit-text-size-adjust:100%}",
  "body{padding:12px 14px calc(96px + env(safe-area-inset-bottom))}",
  "button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}",
  "input{font:inherit;color:inherit}",
  ".hidden{display:none!important}",
  "h1{font-size:22px;margin:6px 2px 12px;font-weight:800;display:flex;align-items:center;justify-content:space-between}",
  "h2{font-size:14px;margin:20px 4px 8px;color:var(--sub);font-weight:700;display:flex;align-items:center;gap:6px}",
  "h2 em{font-style:normal;background:var(--warn-bg);color:var(--warn);border-radius:10px;padding:1px 8px;font-size:12px}",
  ".card{background:var(--card);border-radius:16px;padding:16px}",
  ".hero .lb{font-size:13px;color:var(--sub);font-weight:600}",
  ".hero .big{font-size:36px;font-weight:800;letter-spacing:-.5px;line-height:1.15;margin-top:2px;font-variant-numeric:tabular-nums}",
  ".hero .big small{font-size:20px;font-weight:700;margin-left:2px}",
  ".hero .sb{font-size:13px;color:var(--sub);margin-top:4px}",
  ".list{padding:4px 16px}",
  ".row{display:flex;align-items:center;gap:12px;width:100%;padding:12px 0;border-bottom:1px solid var(--line)}",
  ".row:last-child{border-bottom:0}",
  ".row .em{width:36px;height:36px;border-radius:12px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}",
  ".row .mid{flex:1;min-width:0;display:flex;flex-direction:column}",
  ".nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".sb{font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".am{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;flex:none}",
  ".am small{font-weight:600;font-size:12px;margin-left:1px}",
  ".row.cx .nm,.row.cx .am{text-decoration:line-through;color:var(--sub)}",
  ".row.ex .nm,.row.ex .am{color:var(--sub)}",
  ".row.in .am{color:var(--good)}",
  ".ask{margin-bottom:10px;border:1.5px solid transparent}",
  ".ask.focus{border-color:var(--accent)}",
  ".askhd{display:flex;justify-content:space-between;gap:10px;align-items:baseline}",
  ".askhd .nm{font-size:17px}",
  ".chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}",
  ".chip{background:var(--chip);border-radius:999px;padding:9px 14px;font-size:14px;font-weight:600;min-height:38px;display:inline-flex;align-items:center;gap:4px}",
  ".chip.on{background:var(--accent);color:var(--on-accent)}",
  ".chip .x{color:var(--sub);margin-left:4px;font-weight:700}",
  ".empty{text-align:center;color:var(--sub);padding:28px 10px;font-size:14px}",
  ".empty .pig{font-size:40px;display:block;margin-bottom:6px}",
  ".mnav{display:flex;align-items:center;justify-content:space-between;margin:2px 0 12px}",
  ".mnav b{font-size:18px}",
  ".mnav button{width:44px;height:44px;border-radius:50%;background:var(--card);font-size:22px;text-align:center;line-height:44px}",
  ".mnav button:disabled{opacity:.3}",
  ".dayhd{display:flex;justify-content:space-between;font-size:13px;color:var(--sub);font-weight:700;margin:16px 4px 6px}",
  ".meter{padding:10px 0}",
  ".meter .mhd{display:flex;justify-content:space-between;gap:10px;align-items:baseline;font-weight:600}",
  ".meter .mv{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}",
  ".meter .mv small{color:var(--sub);font-weight:600;font-size:12px;margin-left:4px}",
  ".meter .bar{height:10px;margin-top:6px}",
  ".meter .bar i{display:block;height:100%;min-width:3px;background:var(--accent);border-radius:0 4px 4px 0}",
  ".kv{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line)}",
  ".kv:last-child{border-bottom:0}",
  ".kv .k{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".kv .v{color:var(--sub);flex:none;display:flex;align-items:center;gap:10px}",
  ".kv .del{color:var(--danger);font-weight:700;padding:6px 4px}",
  ".btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:12px;background:var(--chip);font-weight:700;font-size:15px}",
  ".btn.primary{background:var(--accent);color:var(--on-accent)}",
  ".btn.danger{color:var(--danger)}",
  ".btns{display:flex;gap:10px;margin-top:16px}",
  ".btns .btn{flex:1}",
  ".addcat{display:flex;gap:8px;margin-top:12px}",
  ".addcat input{flex:1;min-width:0}",
  ".field,.addcat input{background:var(--chip);border:0;border-radius:12px;padding:12px 14px;width:100%;min-height:46px;outline:none}",
  ".field:focus,.addcat input:focus{box-shadow:0 0 0 2px var(--accent)}",
  ".addcat .e{flex:none;width:64px;text-align:center}",
  "label.f{display:block;font-size:13px;color:var(--sub);font-weight:700;margin-top:12px}",
  "label.f .field{margin-top:6px;color:var(--ink);font-weight:500;font-size:16px}",
  ".logi{padding:10px 0;border-bottom:1px solid var(--line);font-size:12px}",
  ".logi:last-child{border-bottom:0}",
  ".logi .r{font-weight:700;font-size:13px}",
  ".logi .raw{color:var(--sub);white-space:pre-wrap;word-break:break-all;margin-top:2px}",
  ".note{font-size:12px;color:var(--sub);margin:8px 4px 0}",
  "#tabs{position:fixed;left:0;right:0;bottom:0;display:flex;background:var(--card);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom);z-index:5}",
  "#tabs button{flex:1;text-align:center;padding:9px 0 8px;font-size:11px;font-weight:700;color:var(--sub);display:flex;flex-direction:column;align-items:center;gap:3px}",
  "#tabs button.on{color:var(--accent)}",
  "#tabs svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
  "#fab{position:fixed;right:16px;bottom:calc(72px + env(safe-area-inset-bottom));width:56px;height:56px;border-radius:50%;background:var(--accent);color:var(--on-accent);font-size:30px;line-height:56px;text-align:center;box-shadow:0 6px 16px rgba(0,0,0,.25);z-index:6}",
  "#scrim{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10}",
  "#sheet{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));z-index:11;max-height:88vh;overflow:auto}",
  "#sheet h3{margin:0 0 4px;font-size:18px;display:flex;justify-content:space-between;align-items:center}",
  "#sheet h3 button{font-size:15px;color:var(--sub);font-weight:700;padding:8px}",
  "#toast{position:fixed;left:50%;bottom:calc(140px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(25,25,25,.92);color:#fff;border-radius:999px;padding:10px 18px;font-size:14px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .2s;z-index:20;max-width:86vw;text-align:center}",
  "#toast.on{opacity:1}",
  "</style>",
  "</head>",
  "<body>",
  "<main id=\"main\"></main>",
  "<button id=\"fab\" data-act=\"add\" aria-label=\"직접 추가\">+</button>",
  "<nav id=\"tabs\"></nav>",
  "<div id=\"scrim\" class=\"hidden\" data-act=\"closesheet\"></div>",
  "<section id=\"sheet\" class=\"hidden\"></section>",
  "<div id=\"toast\"></div>",
  "<script>",
  "var D = /*__DATA__*/null;",
  "var S = { tab: (D && D.tab) || 'today', ym: null, sheet: null, confirmDel: false, confirmCat: '', focus: (D && D.focus) || '' };",
  "var WD = ['일','월','화','수','목','금','토'];",
  "",
  "window.__q = []; window.__waiting = false;",
  "window.__pump = function(){ if (window.__q.length) completion(window.__q.shift()); else window.__waiting = true; };",
  "function send(msg){ var s = JSON.stringify(msg); if (window.__waiting){ window.__waiting = false; completion(s); } else window.__q.push(s); }",
  "window.__setData = function(d){ D = d; if (d.toast) toast(d.toast); render(); return 1; };",
  "",
  "function esc(s){ return String(s == null ? '' : s).replace(/[&<>\"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]; }); }",
  "function won(n){ return String(Math.round(Number(n) || 0)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ','); }",
  "function pad(n){ return (n < 10 ? '0' : '') + n; }",
  "function dkey(ts){ var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }",
  "function mkey(ts){ return dkey(ts).slice(0, 7); }",
  "function hm(ts){ var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }",
  "function md(ts){ var d = new Date(ts); return (d.getMonth() + 1) + '.' + d.getDate(); }",
  "function desc(a, b){ return b.ts - a.ts; }",
  "function sum(l){ var s = 0; for (var i = 0; i < l.length; i++) s += l[i].amt; return s; }",
  "function isSpend(t){ return (t.kind === 'pay' || t.kind === 'out') && !t.cx && t.cat !== D.exclude; }",
  "function emoji(cat){ if (cat === D.exclude) return '↔️'; for (var i = 0; i < D.cats.length; i++) if (D.cats[i].n === cat) return D.cats[i].e; return '❓'; }",
  "function byId(id){ for (var i = 0; i < D.tx.length; i++) if (D.tx[i].id === id) return D.tx[i]; return null; }",
  "function toast(s){ var el = document.getElementById('toast'); el.textContent = s; el.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(function(){ el.className = ''; }, 2400); }",
  "",
  "function hero(label, total, sub){",
  "  return '<div class=\"card hero\"><div class=\"lb\">' + esc(label) + '</div><div class=\"big\">' + won(total) + '<small>원</small></div><div class=\"sb\">' + esc(sub) + '</div></div>';",
  "}",
  "function rowHTML(t, withDate){",
  "  var cls = 'row' + (t.cx ? ' cx' : '') + (t.cat === D.exclude ? ' ex' : '') + (t.kind === 'in' ? ' in' : '');",
  "  var sub = [(withDate ? md(t.ts) + ' ' : '') + hm(t.ts)];",
  "  if (t.kind === 'in') sub.push('입금'); else sub.push(t.cx ? '취소됨' : (t.cat || '미분류'));",
  "  if (t.src) sub.push(t.src);",
  "  var em = t.kind === 'in' ? '💰' : emoji(t.cat);",
  "  return '<button class=\"' + cls + '\" data-act=\"edit\" data-id=\"' + t.id + '\"><span class=\"em\">' + em + '</span><span class=\"mid\"><span class=\"nm\">' + esc(t.m) + '</span><span class=\"sb\">' + esc(sub.join(' · ')) + '</span></span><span class=\"am\">' + (t.kind === 'in' ? '+' : '') + won(t.amt) + '<small>원</small></span></button>';",
  "}",
  "function chipsHTML(act, id, current, withExclude){",
  "  var h = '';",
  "  for (var i = 0; i < D.cats.length; i++){",
  "    var c = D.cats[i];",
  "    h += '<button class=\"chip' + (current === c.n ? ' on' : '') + '\" data-act=\"' + act + '\" data-id=\"' + esc(id) + '\" data-cat=\"' + esc(c.n) + '\">' + c.e + ' ' + esc(c.n) + '</button>';",
  "  }",
  "  if (withExclude) h += '<button class=\"chip' + (current === D.exclude ? ' on' : '') + '\" data-act=\"' + act + '\" data-id=\"' + esc(id) + '\" data-cat=\"' + esc(D.exclude) + '\">↔️ 지출 아님</button>';",
  "  return h;",
  "}",
  "function emptyHTML(text){ return '<div class=\"card empty\"><span class=\"pig\">🐷</span>' + esc(text) + '</div>'; }",
  "",
  "function viewToday(){",
  "  var today = dkey(D.now), ym = mkey(D.now);",
  "  var list = D.tx.filter(function(t){ return dkey(t.ts) === today; }).sort(desc);",
  "  var spend = list.filter(isSpend);",
  "  var month = D.tx.filter(function(t){ return isSpend(t) && mkey(t.ts) === ym; });",
  "  var unc = D.tx.filter(function(t){ return isSpend(t) && !t.cat; }).sort(desc);",
  "  var h = '<h1>가계부</h1>' + hero('오늘 지출', sum(spend), spend.length + '건 · 이번 달 ' + won(sum(month)) + '원');",
  "  if (unc.length){",
  "    h += '<h2>어디에 쓴 돈인가요? <em>' + unc.length + '건</em></h2>';",
  "    unc.slice(0, 20).forEach(function(t){",
  "      h += '<div class=\"card ask' + (S.focus === t.id ? ' focus' : '') + '\" id=\"ask-' + t.id + '\"><div class=\"askhd\"><span class=\"nm\">' + esc(t.m) + '</span><span class=\"am\">' + won(t.amt) + '<small>원</small></span></div><div class=\"sb\">' + md(t.ts) + ' ' + hm(t.ts) + (t.src ? ' · ' + esc(t.src) : '') + '</div><div class=\"chips\">' + chipsHTML('setcat', t.id, '', true) + '</div></div>';",
  "    });",
  "  }",
  "  h += '<h2>오늘 내역</h2>';",
  "  h += list.length ? '<div class=\"card list\">' + list.map(function(t){ return rowHTML(t, false); }).join('') + '</div>' : emptyHTML('아직 오늘 쓴 돈이 없어요');",
  "  return h;",
  "}",
  "function monthNav(){",
  "  var p = S.ym.split('-'), isNow = S.ym === mkey(D.now);",
  "  return '<div class=\"mnav\"><button data-act=\"prevm\" aria-label=\"이전 달\">‹</button><b>' + p[0] + '년 ' + Number(p[1]) + '월</b><button data-act=\"nextm\" aria-label=\"다음 달\"' + (isNow ? ' disabled' : '') + '>›</button></div>';",
  "}",
  "function viewList(){",
  "  var list = D.tx.filter(function(t){ return mkey(t.ts) === S.ym; }).sort(desc);",
  "  var spend = list.filter(isSpend);",
  "  var h = monthNav() + hero(Number(S.ym.slice(5)) + '월 지출', sum(spend), spend.length + '건');",
  "  if (!list.length) return h + '<div style=\"height:14px\"></div>' + emptyHTML('이 달에는 내역이 없어요');",
  "  var cur = '', open = false;",
  "  list.forEach(function(t){",
  "    var k = dkey(t.ts);",
  "    if (k !== cur){",
  "      if (open) h += '</div>';",
  "      var d = new Date(t.ts);",
  "      var dayTotal = sum(list.filter(function(x){ return dkey(x.ts) === k && isSpend(x); }));",
  "      h += '<div class=\"dayhd\"><span>' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')</span><span>' + won(dayTotal) + '원</span></div><div class=\"card list\">';",
  "      cur = k; open = true;",
  "    }",
  "    h += rowHTML(t, false);",
  "  });",
  "  return h + '</div>';",
  "}",
  "function viewStats(){",
  "  var spend = D.tx.filter(function(t){ return isSpend(t) && mkey(t.ts) === S.ym; });",
  "  var total = sum(spend);",
  "  var h = monthNav() + hero(Number(S.ym.slice(5)) + '월 지출', total, spend.length + '건');",
  "  if (!spend.length) return h + '<div style=\"height:14px\"></div>' + emptyHTML('이 달에는 지출이 없어요');",
  "  var by = {}, names = [];",
  "  spend.forEach(function(t){ var c = t.cat || '미분류'; if (!(c in by)) { by[c] = 0; names.push(c); } by[c] += t.amt; });",
  "  names.sort(function(a, b){ return by[b] - by[a]; });",
  "  var max = by[names[0]] || 1;",
  "  h += '<h2>카테고리별</h2><div class=\"card\" style=\"padding:6px 16px\">';",
  "  names.forEach(function(c){",
  "    var share = Math.round(by[c] / total * 100);",
  "    h += '<div class=\"meter\"><div class=\"mhd\"><span>' + emoji(c) + ' ' + esc(c) + '</span><span class=\"mv\">' + won(by[c]) + '원<small>' + share + '%</small></span></div><div class=\"bar\"><i style=\"width:' + (by[c] / max * 100).toFixed(1) + '%\"></i></div></div>';",
  "  });",
  "  h += '</div>';",
  "  var shops = {}, keys = [];",
  "  spend.forEach(function(t){ if (!(t.m in shops)) { shops[t.m] = { n: 0, s: 0 }; keys.push(t.m); } shops[t.m].n++; shops[t.m].s += t.amt; });",
  "  keys.sort(function(a, b){ return shops[b].n - shops[a].n || shops[b].s - shops[a].s; });",
  "  h += '<h2>자주 쓴 곳</h2><div class=\"card\" style=\"padding:4px 16px\">';",
  "  keys.slice(0, 6).forEach(function(k){ h += '<div class=\"kv\"><span class=\"k\">' + esc(k) + '</span><span class=\"v\">' + shops[k].n + '번 · <b style=\"color:var(--ink)\">' + won(shops[k].s) + '원</b></span></div>'; });",
  "  return h + '</div>';",
  "}",
  "function viewSet(){",
  "  var h = '<h1>설정</h1><h2>카테고리</h2><div class=\"card\"><div class=\"chips\" style=\"margin-top:0\">';",
  "  D.cats.forEach(function(c){",
  "    var ask = S.confirmCat === c.n;",
  "    h += '<button class=\"chip\" data-act=\"delcat\" data-cat=\"' + esc(c.n) + '\"' + (ask ? ' style=\"color:var(--danger)\"' : '') + '>' + (ask ? '한 번 더 누르면 삭제' : c.e + ' ' + esc(c.n) + '<span class=\"x\">×</span>') + '</button>';",
  "  });",
  "  h += '</div><div class=\"addcat\"><input class=\"e\" id=\"nc-e\" placeholder=\"🙂\" maxlength=\"4\"><input id=\"nc-n\" placeholder=\"새 카테고리 이름\" maxlength=\"8\"><button class=\"btn primary\" data-act=\"addcat\">추가</button></div><div class=\"note\">× 를 누르면 지워지고, 그 카테고리였던 내역은 미분류로 돌아가요.</div></div>';",
  "  var rk = Object.keys(D.rules || {});",
  "  h += '<h2>기억한 가게 <em>' + rk.length + '곳</em></h2><div class=\"card\" style=\"padding:4px 16px\">';",
  "  if (!rk.length) h += '<div class=\"empty\" style=\"padding:16px 0\">카테고리를 한 번 고르면 그 가게는 다음부터 자동으로 분류돼요</div>';",
  "  rk.forEach(function(k){ h += '<div class=\"kv\"><span class=\"k\">' + esc(k) + '</span><span class=\"v\">' + emoji(D.rules[k]) + ' ' + esc(D.rules[k]) + '<button class=\"del\" data-act=\"delrule\" data-k=\"' + esc(k) + '\">지우기</button></span></div>'; });",
  "  h += '</div><h2>최근 받은 알림</h2><div class=\"card\" style=\"padding:4px 16px\">';",
  "  if (!D.log.length) h += '<div class=\"empty\" style=\"padding:16px 0\">아직 받은 알림이 없어요</div>';",
  "  D.log.slice(0, 15).forEach(function(l){ h += '<div class=\"logi\"><div class=\"r\">' + esc(l.r) + ' <span style=\"color:var(--sub);font-weight:500\">· ' + md(l.ts) + ' ' + hm(l.ts) + '</span></div><div class=\"raw\">' + esc(l.raw) + '</div></div>'; });",
  "  h += '</div>';",
  "  if (D.log.length) h += '<div class=\"btns\"><button class=\"btn\" data-act=\"copylog\">알림 기록 복사</button></div><div class=\"note\">자동 분류가 틀리면 이 기록을 복사해서 보내 주세요. 잔액 같은 숫자는 지우고 보내도 돼요.</div>';",
  "  h += '<h2>데이터</h2><div class=\"btns\" style=\"margin-top:0\"><button class=\"btn\" data-act=\"csv\">전체 내역 복사 (CSV)</button><button class=\"btn\" data-act=\"update\">업데이트 확인</button></div><div class=\"note\">버전 ' + esc(D.version) + ' · 모든 내역은 이 아이폰 안에만 저장돼요.</div>';",
  "  return h;",
  "}",
  "function readSheet(){",
  "  var s = S.sheet; if (!s) return;",
  "  var a = document.getElementById('f-amt'); if (!a) return;",
  "  s.amt = Number(String(a.value).replace(/[^\\d]/g, '')) || 0;",
  "  s.m = document.getElementById('f-m').value;",
  "  s.memo = document.getElementById('f-memo').value;",
  "  var v = document.getElementById('f-ts').value;",
  "  if (v) { var t = new Date(v).getTime(); if (!isNaN(t)) s.ts = t; }",
  "}",
  "function localInput(ts){ var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }",
  "function sheetHTML(){",
  "  var s = S.sheet;",
  "  var h = '<h3>' + (s.id ? '내역 수정' : '직접 추가') + '<button data-act=\"closesheet\">닫기</button></h3>';",
  "  if (s.cx) h += '<div class=\"note\" style=\"margin:0 0 4px\">취소된 결제예요. <button data-act=\"uncancel\" style=\"color:var(--accent);font-weight:700\">취소 표시 풀기</button></div>';",
  "  h += '<label class=\"f\">금액<input class=\"field\" id=\"f-amt\" inputmode=\"numeric\" placeholder=\"0\" value=\"' + (s.amt ? won(s.amt) : '') + '\"></label>';",
  "  h += '<label class=\"f\">가게<input class=\"field\" id=\"f-m\" maxlength=\"30\" placeholder=\"어디에서 썼나요?\" value=\"' + esc(s.m === D.unknown ? '' : s.m) + '\"></label>';",
  "  if (s.kind !== 'in') h += '<label class=\"f\">카테고리</label><div class=\"chips\" style=\"margin-top:6px\">' + chipsHTML('pickcat', s.id || '', s.cat, true) + '</div>';",
  "  h += '<label class=\"f\">날짜<input class=\"field\" id=\"f-ts\" type=\"datetime-local\" value=\"' + localInput(s.ts) + '\"></label>';",
  "  h += '<label class=\"f\">메모<input class=\"field\" id=\"f-memo\" maxlength=\"100\" value=\"' + esc(s.memo || '') + '\"></label>';",
  "  h += '<div class=\"btns\">' + (s.id ? '<button class=\"btn danger\" data-act=\"del\">' + (S.confirmDel ? '한 번 더 누르면 삭제' : '삭제') + '</button>' : '') + '<button class=\"btn primary\" data-act=\"save\">저장</button></div>';",
  "  return h;",
  "}",
  "function renderSheet(){",
  "  var sh = document.getElementById('sheet'), sc = document.getElementById('scrim');",
  "  if (!S.sheet){ sh.className = 'hidden'; sc.className = 'hidden'; sh.innerHTML = ''; return; }",
  "  sh.className = ''; sc.className = ''; sh.innerHTML = sheetHTML();",
  "}",
  "var ICON = {",
  "  today: '<svg viewBox=\"0 0 24 24\"><path d=\"M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z\"/></svg>',",
  "  list: '<svg viewBox=\"0 0 24 24\"><path d=\"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01\"/></svg>',",
  "  stats: '<svg viewBox=\"0 0 24 24\"><path d=\"M4 20V4M4 8h10M4 13h15M4 18h7\"/></svg>',",
  "  set: '<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1\"/></svg>'",
  "};",
  "function render(){",
  "  if (!S.ym) S.ym = mkey(D.now);",
  "  var m = document.getElementById('main');",
  "  m.innerHTML = S.tab === 'list' ? viewList() : S.tab === 'stats' ? viewStats() : S.tab === 'set' ? viewSet() : viewToday();",
  "  var tabs = [['today', '오늘'], ['list', '내역'], ['stats', '통계'], ['set', '설정']];",
  "  document.getElementById('tabs').innerHTML = tabs.map(function(t){ return '<button class=\"' + (S.tab === t[0] ? 'on' : '') + '\" data-act=\"tab\" data-tab=\"' + t[0] + '\">' + ICON[t[0]] + t[1] + '</button>'; }).join('');",
  "  document.getElementById('fab').className = S.tab === 'set' ? 'hidden' : '';",
  "  if (S.sheet && S.sheet.id && !byId(S.sheet.id)) S.sheet = null;",
  "  renderSheet();",
  "  if (S.focus){ var el = document.getElementById('ask-' + S.focus); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }",
  "}",
  "function shiftMonth(n){ var p = S.ym.split('-'); var d = new Date(Number(p[0]), Number(p[1]) - 1 + n, 1); var k = d.getFullYear() + '-' + pad(d.getMonth() + 1); if (k > mkey(D.now)) return; S.ym = k; render(); window.scrollTo(0, 0); }",
  "",
  "document.addEventListener('click', function(ev){",
  "  var el = ev.target;",
  "  while (el && el !== document.body && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;",
  "  if (!el || el === document.body || !el.getAttribute) return;",
  "  var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), cat = el.getAttribute('data-cat');",
  "  if (act !== 'del') S.confirmDel = false;",
  "  if (act !== 'delcat') S.confirmCat = '';",
  "  switch (act){",
  "    case 'tab': S.tab = el.getAttribute('data-tab'); S.focus = ''; render(); window.scrollTo(0, 0); break;",
  "    case 'prevm': shiftMonth(-1); break;",
  "    case 'nextm': shiftMonth(1); break;",
  "    case 'setcat': S.focus = ''; send({ type: 'setcat', id: id, cat: cat }); break;",
  "    case 'add': S.sheet = { id: '', amt: 0, m: '', cat: '', ts: Date.now(), memo: '', kind: 'pay' }; renderSheet(); break;",
  "    case 'edit': var t = byId(id); if (t){ S.sheet = { id: t.id, amt: t.amt, m: t.m, cat: t.cat, ts: t.ts, memo: t.memo, kind: t.kind, cx: t.cx }; renderSheet(); } break;",
  "    case 'pickcat': readSheet(); S.sheet.cat = S.sheet.cat === cat ? '' : cat; renderSheet(); break;",
  "    case 'closesheet': S.sheet = null; renderSheet(); break;",
  "    case 'save': readSheet(); if (!(S.sheet.amt > 0)){ toast('금액을 입력해 주세요'); break; } send({ type: 'save', tx: S.sheet }); S.sheet = null; renderSheet(); break;",
  "    case 'del': if (!S.confirmDel){ readSheet(); S.confirmDel = true; renderSheet(); } else { send({ type: 'del', id: S.sheet.id }); S.sheet = null; S.confirmDel = false; renderSheet(); } break;",
  "    case 'uncancel': send({ type: 'uncancel', id: S.sheet.id }); S.sheet = null; renderSheet(); break;",
  "    case 'addcat': var n = document.getElementById('nc-n').value.trim(); if (!n){ toast('이름을 입력해 주세요'); break; } send({ type: 'addcat', n: n, e: document.getElementById('nc-e').value.trim() }); break;",
  "    case 'delcat': if (S.confirmCat !== cat){ S.confirmCat = cat; render(); } else { S.confirmCat = ''; send({ type: 'delcat', n: cat }); } break;",
  "    case 'delrule': send({ type: 'delrule', k: el.getAttribute('data-k') }); break;",
  "    case 'copylog': send({ type: 'copy', text: D.log.map(function(l){ return '[' + l.r + ']\\n' + l.raw; }).join('\\n\\n') }); break;",
  "    case 'csv': send({ type: 'csv' }); break;",
  "    case 'update': toast('확인하는 중…'); send({ type: 'update' }); break;",
  "  }",
  "});",
  "document.addEventListener('input', function(ev){",
  "  if (ev.target && ev.target.id === 'f-amt'){ var v = String(ev.target.value).replace(/[^\\d]/g, ''); ev.target.value = v ? won(v) : ''; }",
  "});",
  "render();",
  "if (D && D.toast) toast(D.toast);",
  "</script>",
  "</body>",
  "</html>",
  ""
].join("\n")
const NAG_HTML = [
  "<!doctype html>",
  "<html lang=\"ko\">",
  "<head>",
  "<meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover\">",
  "<title>잠깐만요</title>",
  "<style>",
  ":root{--bg:#fff6f8;--card:#ffffff;--ink:#191919;--sub:#666666;--accent:#257de0;--on-accent:#ffffff;--chip:#eef0f3;--pig:#ffb7c9;--pig2:#ff96b0;--pig3:#d9607f}",
  "@media (prefers-color-scheme:dark){:root{--bg:#161214;--card:#221c1f;--ink:#efefef;--sub:#a9a2a5;--accent:#338ced;--chip:#2c2629;--pig:#f3a5b9;--pig2:#e9839f;--pig3:#b84a69}}",
  "*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font:17px/1.45 -apple-system,BlinkMacSystemFont,\"Apple SD Gothic Neo\",\"Noto Sans KR\",\"Noto Sans CJK KR\",sans-serif}",
  "body{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 22px calc(28px + env(safe-area-inset-bottom));text-align:center}",
  ".bubble{position:relative;background:var(--card);border-radius:22px;padding:20px 22px;max-width:340px;box-shadow:0 8px 24px rgba(0,0,0,.08)}",
  ".bubble:after{content:\"\";position:absolute;left:50%;bottom:-11px;width:22px;height:22px;background:var(--card);transform:translateX(-50%) rotate(45deg);border-radius:4px}",
  ".line{font-size:20px;font-weight:800;letter-spacing:-.3px}",
  ".ask{font-size:18px;font-weight:700;margin-top:6px}",
  ".sum{font-size:14px;color:var(--sub);margin-top:8px}",
  "svg.pig{width:230px;max-width:70vw;height:auto;margin:26px 0 22px}",
  ".btns{display:flex;flex-direction:column;gap:10px;width:100%;max-width:340px}",
  "button{font:inherit;border:0;border-radius:16px;min-height:54px;font-weight:800;font-size:17px;cursor:pointer}",
  ".stop{background:var(--accent);color:var(--on-accent)}",
  ".go{background:var(--chip);color:var(--ink)}",
  ".hint{font-size:14px;color:var(--sub);margin-top:14px}",
  ".hidden{display:none}",
  "@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}",
  "svg.pig{animation:bob 2.4s ease-in-out infinite}",
  "@media (prefers-reduced-motion:reduce){svg.pig{animation:none}}",
  "</style>",
  "</head>",
  "<body>",
  "<div class=\"bubble\"><div class=\"line\" id=\"line\"></div><div class=\"ask\" id=\"ask\"></div><div class=\"sum\" id=\"sum\"></div></div>",
  "<svg class=\"pig\" id=\"pig\" viewBox=\"0 0 240 200\" role=\"img\" aria-label=\"돼지 저금통 캐릭터\"></svg>",
  "<div class=\"btns\" id=\"btns\">",
  "  <button class=\"stop\" id=\"stop\">참을게요 💪</button>",
  "  <button class=\"go\" id=\"go\">그래도 할래요</button>",
  "</div>",
  "<div class=\"hint hidden\" id=\"hint\"></div>",
  "<script>",
  "var N = /*__DATA__*/null;",
  "window.__q = []; window.__waiting = false;",
  "window.__pump = function(){ if (window.__q.length) completion(window.__q.shift()); else window.__waiting = true; };",
  "function send(s){ if (window.__waiting){ window.__waiting = false; completion(s); } else window.__q.push(s); }",
  "",
  "function pig(mood){",
  "  var eyes, mouth, extra = '';",
  "  if (mood === 'shock'){",
  "    eyes = '<circle cx=\"88\" cy=\"92\" r=\"11\" fill=\"#fff\"/><circle cx=\"152\" cy=\"92\" r=\"11\" fill=\"#fff\"/><circle cx=\"88\" cy=\"94\" r=\"5\" fill=\"#3a2a2f\"/><circle cx=\"152\" cy=\"94\" r=\"5\" fill=\"#3a2a2f\"/>';",
  "    mouth = '<ellipse cx=\"120\" cy=\"152\" rx=\"9\" ry=\"11\" fill=\"#7a3247\"/>';",
  "    extra = '<path d=\"M196 58c7 10 10 15 10 20a10 10 0 0 1-20 0c0-5 3-10 10-20z\" fill=\"#8fd0ff\"/>';",
  "  } else if (mood === 'worry'){",
  "    eyes = '<circle cx=\"88\" cy=\"94\" r=\"6.5\" fill=\"#3a2a2f\"/><circle cx=\"152\" cy=\"94\" r=\"6.5\" fill=\"#3a2a2f\"/><path d=\"M74 78l22 7M166 78l-22 7\" stroke=\"#3a2a2f\" stroke-width=\"4\" stroke-linecap=\"round\"/>';",
  "    mouth = '<path d=\"M108 156q12-10 24 0\" fill=\"none\" stroke=\"#7a3247\" stroke-width=\"4\" stroke-linecap=\"round\"/>';",
  "    extra = '<path d=\"M192 66c5 8 7 11 7 15a7 7 0 0 1-14 0c0-4 2-7 7-15z\" fill=\"#8fd0ff\"/>';",
  "  } else {",
  "    eyes = '<circle cx=\"88\" cy=\"94\" r=\"6.5\" fill=\"#3a2a2f\"/><circle cx=\"152\" cy=\"94\" r=\"6.5\" fill=\"#3a2a2f\"/>';",
  "    mouth = '<path d=\"M108 151q12 10 24 0\" fill=\"none\" stroke=\"#7a3247\" stroke-width=\"4\" stroke-linecap=\"round\"/>';",
  "  }",
  "  return '<ellipse cx=\"120\" cy=\"186\" rx=\"78\" ry=\"9\" fill=\"rgba(0,0,0,.10)\"/>' +",
  "    '<rect x=\"62\" y=\"150\" width=\"24\" height=\"34\" rx=\"10\" fill=\"var(--pig2)\"/><rect x=\"154\" y=\"150\" width=\"24\" height=\"34\" rx=\"10\" fill=\"var(--pig2)\"/>' +",
  "    '<path d=\"M200 112c16-4 22 10 12 14s-10-10 2-10\" fill=\"none\" stroke=\"var(--pig2)\" stroke-width=\"6\" stroke-linecap=\"round\"/>' +",
  "    '<path d=\"M58 62l-10-34 38 16z\" fill=\"var(--pig2)\"/><path d=\"M182 62l10-34-38 16z\" fill=\"var(--pig2)\"/>' +",
  "    '<ellipse cx=\"120\" cy=\"108\" rx=\"86\" ry=\"70\" fill=\"var(--pig)\"/>' +",
  "    '<rect x=\"98\" y=\"40\" width=\"44\" height=\"8\" rx=\"4\" fill=\"var(--pig3)\"/>' +",
  "    '<circle cx=\"120\" cy=\"22\" r=\"15\" fill=\"#f2a600\"/><text x=\"120\" y=\"28\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"800\" fill=\"#7a5200\" font-family=\"-apple-system,sans-serif\">₩</text>' +",
  "    '<circle cx=\"62\" cy=\"116\" r=\"10\" fill=\"var(--pig2)\" opacity=\".55\"/><circle cx=\"178\" cy=\"116\" r=\"10\" fill=\"var(--pig2)\" opacity=\".55\"/>' +",
  "    eyes +",
  "    '<ellipse cx=\"120\" cy=\"124\" rx=\"30\" ry=\"20\" fill=\"var(--pig2)\"/><ellipse cx=\"109\" cy=\"124\" rx=\"5\" ry=\"7\" fill=\"var(--pig3)\"/><ellipse cx=\"131\" cy=\"124\" rx=\"5\" ry=\"7\" fill=\"var(--pig3)\"/>' +",
  "    mouth + extra;",
  "}",
  "function $(id){ return document.getElementById(id); }",
  "$('line').textContent = N.line;",
  "$('ask').textContent = N.ask;",
  "$('sum').textContent = N.n ? '지금까지 ' + N.sumText + '원 썼어요' : '';",
  "if (!N.n) $('sum').className = 'sum hidden';",
  "$('pig').innerHTML = pig(N.mood);",
  "$('stop').onclick = function(){",
  "  send('stop');",
  "  $('line').textContent = '잘 참았어요! 👏';",
  "  $('ask').textContent = '이번 달 ' + (N.held + 1) + '번 참았어요';",
  "  $('sum').className = 'sum hidden';",
  "  $('pig').innerHTML = pig('calm');",
  "  $('btns').className = 'btns hidden';",
  "  $('hint').textContent = '이제 홈 화면으로 나가면 돼요';",
  "  $('hint').className = 'hint';",
  "};",
  "$('go').onclick = function(){",
  "  send('go');",
  "  $('line').textContent = '알겠어요';",
  "  $('ask').textContent = '맛있게, 알뜰하게!';",
  "  $('sum').className = 'sum hidden';",
  "  $('btns').className = 'btns hidden';",
  "  $('hint').textContent = N.scheme ? N.app + ' 앱으로 돌아가는 중…' : '앱 전환 화면에서 ' + N.app + ' 앱으로 돌아가 주세요';",
  "  $('hint').className = 'hint';",
  "};",
  "</script>",
  "</body>",
  "</html>",
  ""
].join("\n")

// ---------- 시작 ----------
if (typeof __GAGYEBU_TEST__ !== "undefined") {
  module.exports = { parseNotice, ingest, categorize, learn, nagInfo, buildWidget, defaultData, viewState, handleUI, toCSV, main, Store, norm, won, dayKey, monthKey, isSpend, EXCLUDE, UNKNOWN }
} else {
  try { await main() } catch (e) {
    try { Script.setShortcutOutput("오류: " + (e && e.message ? e.message : e)) } catch (e2) {}
    if (config.runsInApp) { const a = new Alert(); a.title = "가계부 오류"; a.message = String(e && e.message ? e.message : e); a.addAction("확인"); await a.present() }
  }
  Script.complete()
}
