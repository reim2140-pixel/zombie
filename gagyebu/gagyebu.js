// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: credit-card;
// ===== 자동 가계부 (GAGYEBU_SCRIPT_MARK) =====
// Scriptable 앱에서 돌아가는 스크립트입니다. 데이터는 아이폰 안(스크립트 폴더의 gagyebu-data)에만 저장됩니다.
const VERSION = "2.0.2"
// 화면이 눈으로도 잘 보이는지 한 번만 물어보기 위한 표시 (다시 물어봐야 할 때만 숫자를 올립니다)
const LOOK = 1
const UPDATE_URL = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/gagyebu/gagyebu.js"
const DATA_DIR = "gagyebu-data"
const EXCLUDE = "제외"
const UNKNOWN = "알 수 없음"
const BUY = "매입"
const MIN = 60000
const DAY = 86400000

// 개인 카테고리 (i: 그림, c: 색)
const DEFAULT_CATS = [
  { n: "식비", i: "bowl", c: "orange" }, { n: "카페", i: "cup", c: "yellow" }, { n: "쇼핑", i: "bag", c: "pink" },
  { n: "데이트", i: "heart", c: "rose" }, { n: "교통", i: "bus", c: "blue" }, { n: "생활", i: "cart", c: "mint" },
  { n: "주거", i: "home", c: "cyan" }, { n: "구독", i: "play", c: "violet" }, { n: "의료", i: "plus", c: "red" },
  { n: "문화", i: "ticket", c: "lime" }, { n: "기타", i: "dots", c: "gray" },
]
// 사업 카테고리 (io: 나간 돈 out / 들어온 돈 in)
const DEFAULT_BCATS = [
  { n: BUY, i: "box", c: "violet", io: "out" }, { n: "페이백", i: "gift", c: "pink", io: "out" },
  { n: "광고비", i: "mega", c: "orange", io: "out" }, { n: "배송", i: "truck", c: "blue", io: "out" },
  { n: "기타", i: "dots", c: "gray", io: "out" },
  { n: "정산", i: "coin", c: "mint", io: "in" }, { n: "기타 입금", i: "dots", c: "gray", io: "in" },
]
// 색: [화이트 모드, 다크 모드]
const COLORS = {
  orange: ["#B45A00", "#FFB45C"], yellow: ["#8A6A00", "#FFD95C"], pink: ["#B8127F", "#FF8FD6"], rose: ["#C92A4B", "#FF8A9B"],
  red: ["#C7372B", "#FF8272"], blue: ["#1E5FD0", "#7FB2FF"], cyan: ["#0A7C96", "#5EE6FF"], mint: ["#0B8A6C", "#5CF2D0"],
  lime: ["#5C7A00", "#C8FF4D"], violet: ["#5B3DF5", "#B3A1FF"], gray: ["#5E5B73", "#C4C2D6"],
}
// 위젯에서 쓰는 아이폰 기본 그림 이름
const SF = {
  bowl: "fork.knife", cup: "cup.and.saucer.fill", bag: "bag.fill", heart: "heart.fill", bus: "bus.fill", cart: "cart.fill",
  home: "house.fill", play: "play.rectangle.fill", plus: "cross.case.fill", ticket: "ticket.fill", dots: "ellipsis",
  box: "shippingbox.fill", gift: "gift.fill", mega: "megaphone.fill", truck: "box.truck.fill", coin: "wonsign.circle.fill",
  tag: "tag.fill", paw: "pawprint.fill", book: "book.fill", gym: "dumbbell.fill", plane: "airplane", phone: "phone.fill",
  shirt: "tshirt.fill", game: "gamecontroller.fill", q: "questionmark", swap: "arrow.left.arrow.right",
}
const OLD_EMOJI = { "🍚": "bowl", "☕": "cup", "🛍️": "bag", "🛍": "bag", "💕": "heart", "🚌": "bus", "🏠": "home", "📺": "play", "💊": "plus", "🎬": "ticket", "📦": "dots" }

// 가게 이름에 이 글자가 들어 있으면 해당 카테고리로 자동 분류합니다. (직접 고른 가게가 항상 우선)
const RULE_TABLE = [
  ["식비", "배달의민족 배민 우아한형제들 쿠팡이츠 요기요 땡겨요 맥도날드 버거킹 롯데리아 맘스터치 KFC 써브웨이 서브웨이 김밥 식당 치킨 BBQ BHC 교촌 굽네 피자 도미노 본죽 한솥 국밥 분식 떡볶이 반점 갈비 초밥 스시 돈까스 라멘 마라탕 족발 보쌈 샐러드 도시락 GS25 지에스25 CU 씨유 세븐일레븐 이마트24 미니스톱 편의점"],
  ["카페", "스타벅스 투썸 이디야 메가커피 메가엠지씨 컴포즈 빽다방 할리스 폴바셋 커피빈 파스쿠찌 엔제리너스 카페 커피 공차 배스킨 던킨 파리바게뜨 뚜레쥬르 베이커리 디저트 설빙"],
  ["쇼핑", "쿠팡 11번가 G마켓 지마켓 옥션 SSG 쓱닷컴 무신사 에이블리 지그재그 올리브영 유니클로 자라 아마존 알리익스프레스 테무 이케아 백화점 아울렛 29CM 오늘의집"],
  ["교통", "카카오T 카카오택시 택시 티머니 캐시비 버스 지하철 코레일 SRT KTX 고속버스 시외버스 주유소 GS칼텍스 SK에너지 S-OIL 에쓰오일 현대오일뱅크 하이패스 주차 쏘카 그린카 따릉이 철도"],
  ["구독", "넷플릭스 NETFLIX 유튜브 YOUTUBE 멜론 지니뮤직 스포티파이 SPOTIFY 디즈니 티빙 웨이브 왓챠 쿠팡와우 APPLE.COM 구글플레이 GOOGLE SK텔레콤 SKT LG유플러스 통신요금 ICLOUD CHATGPT OPENAI CLAUDE ANTHROPIC"],
  ["의료", "병원 의원 약국 치과 한의원 안과 피부과 내과 이비인후과 정형외과 메디컬 클리닉"],
  ["문화", "CGV 롯데시네마 메가박스 영화 교보문고 예스24 YES24 알라딘 인터파크 노래 PC방 피시방 볼링 당구 티켓 스팀 STEAM 닌텐도"],
  ["주거", "월세 관리비 전기요금 도시가스 수도요금 한국전력 임대료"],
  ["생활", "이마트 홈플러스 롯데마트 코스트코 마켓컬리 컬리 하나로마트 다이소 미용 헤어 세탁 철물 문구"],
]
// 사업 계좌용 자동 분류: [나간 돈/들어온 돈, 카테고리, 글자들]
const BIZ_TABLE = [
  ["out", BUY, "알리바바 알리익스프레스 ALIBABA ALIEXPRESS 1688 타오바오 TAOBAO 배대지 구매대행 사입"],
  ["out", "광고비", "쿠팡광고 네이버광고 광고 META FACEBOOK 페이스북 인스타그램 구글애즈"],
  ["out", "배송", "택배 대한통운 한진 롯데글로벌 로젠 우체국 물류"],
  ["in", "정산", "쿠팡 COUPANG 정산 스마트스토어 네이버파이낸셜 11번가 지마켓 옥션"],
]
const DELIVERY = ["배달의민족", "배민", "우아한형제들", "쿠팡이츠", "요기요", "땡겨요"]

// ---------- 공통 도구 ----------
const pad2 = (n) => String(n).padStart(2, "0")
const won = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? "-" : "") + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",") }
const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) }
const monthKey = (ts) => dayKey(ts).slice(0, 7)
const hhmm = (ts) => { const d = new Date(ts); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) }
const norm = (s) => String(s || "").toLowerCase().replace(/\(주\)|주식회사|㈜/g, "").replace(/[\s\-_.,()（）\[\]·*'"]/g, "")
const newId = (ts) => "t" + ts.toString(36) + Math.floor(Math.random() * 1679616).toString(36)
const safeJSON = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
const cut = (s, n) => { const a = Array.from(String(s)); return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join("") }
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate()

const table = (rows, idx) => {
  const out = []
  for (const row of rows) for (const w of row[idx].split(" ")) if (w) out.push({ k: norm(w), cat: row[idx - 1], io: idx === 2 ? row[0] : "" })
  return out.sort((a, b) => b.k.length - a.k.length)
}
const BUILTIN = table(RULE_TABLE, 1)
const BIZ_BUILTIN = table(BIZ_TABLE, 2)
const DELIVERY_KEYS = DELIVERY.map(norm)
const hitKey = (key, k) => (/^[a-z0-9]+$/.test(k) && k.length <= 3 ? key.startsWith(k) : key.includes(k))

const RE_PG = /카카오페이|네이버페이|네이버파이낸셜|토스페이|이니시스|나이스페이|NICE|KCP|페이코|PAYCO|스마일페이|SSG페이|쓱페이|삼성페이|애플페이/i
const RE_SELF = /카카오페이|페이머니|충전|카드대금|결제대금|NH카드|농협카드|세이프박스|저금통|내\s*계좌|본인/i

function defaultData() {
  return {
    v: 2, tx: [], rules: {}, brules: {},
    cats: DEFAULT_CATS.map((c) => Object.assign({}, c)), bcats: DEFAULT_BCATS.map((c) => Object.assign({}, c)),
    accts: [], budget: { total: 0, cats: {} }, fixed: { on: {}, off: {} }, biz: { start: 0, startTs: 0 },
    set: { theme: "auto", weekly: true, monthly: true, remind: true }, log: [], backupAt: 0, backupWhere: "",
  }
}
function migrate(d) {
  const base = defaultData()
  for (const k of Object.keys(base)) if (d[k] === undefined || d[k] === null) d[k] = base[k]
  if (!Array.isArray(d.cats) || !d.cats.length) d.cats = base.cats
  if (!Array.isArray(d.bcats) || !d.bcats.length) d.bcats = base.bcats
  // 1.x 에서 넘어온 데이터: 이모지 카테고리를 그림 + 색으로 바꿉니다.
  d.cats = d.cats.map((c) => {
    if (c.i && c.c) return c
    const def = DEFAULT_CATS.find((x) => x.n === c.n)
    return { n: c.n, i: def ? def.i : OLD_EMOJI[c.e] || "tag", c: def ? def.c : "gray" }
  })
  if ((d.v || 1) < 2 && !d.cats.some((c) => c.n === "주거")) {
    const at = d.cats.findIndex((c) => c.n === "생활")
    d.cats.splice(at < 0 ? d.cats.length : at + 1, 0, { n: "주거", i: "home", c: "cyan" })
  }
  for (const k of ["budget", "fixed", "set", "biz"]) d[k] = Object.assign({}, base[k], d[k])
  d.budget.cats = d.budget.cats || {}
  d.fixed.on = d.fixed.on || {}; d.fixed.off = d.fixed.off || {}
  delete d.bypass; delete d.held
  d.v = 2
  return d
}
const catList = (data, t) => (t.biz ? data.bcats.filter((c) => c.io === (t.kind === "in" ? "in" : "out")) : data.cats)
const catInfo = (data, t) => {
  if (t.cat === EXCLUDE) return { n: EXCLUDE, i: "swap", c: "gray" }
  if (!t.biz && t.kind === "in") return { n: "수입", i: "coin", c: "mint" }
  return catList(data, t).find((x) => x.n === t.cat) || { n: "", i: "q", c: "pink" }
}
const isOut = (t) => (t.kind === "pay" || t.kind === "out") && !t.cx && t.cat !== EXCLUDE
const isIn = (t) => t.kind === "in" && !t.cx && t.cat !== EXCLUDE
const isSpend = (t) => isOut(t) && !t.biz
const needsCat = (t) => !t.cx && !t.cat && (t.biz ? true : t.kind !== "in")
const sumAmt = (list) => list.reduce((s, t) => s + t.amt, 0)
const spendOnDay = (data, key) => data.tx.filter((t) => isSpend(t) && dayKey(t.ts) === key).sort((a, b) => b.ts - a.ts)
const spendInMonth = (data, ym) => data.tx.filter((t) => isSpend(t) && monthKey(t.ts) === ym)
const uncategorized = (data) => data.tx.filter(needsCat).sort((a, b) => b.ts - a.ts)

// ---------- 자동 분류 ----------
function categorize(data, merchant) {
  const key = norm(merchant)
  if (!key || merchant === UNKNOWN) return ""
  if (data.rules[key]) return data.rules[key]
  for (const r of BUILTIN) if (hitKey(key, r.k)) return data.cats.some((c) => c.n === r.cat) ? r.cat : ""
  return ""
}
function categorizeBiz(data, merchant, kind) {
  const io = kind === "in" ? "in" : "out"
  const key = norm(merchant)
  if (!key || merchant === UNKNOWN) return ""
  if (data.brules[io + ":" + key]) return data.brules[io + ":" + key]
  for (const r of BIZ_BUILTIN) if (r.io === io && hitKey(key, r.k)) return data.bcats.some((c) => c.n === r.cat && c.io === io) ? r.cat : ""
  return ""
}
function learn(data, merchant, cat) {
  if (!cat || !merchant || merchant === UNKNOWN || RE_PG.test(merchant)) return
  const key = norm(merchant)
  if (key.length < 2) return
  data.rules[key] = cat
  for (const t of data.tx) if (!t.biz && isOut(t) && !t.cat && norm(t.m) === key) t.cat = cat
}
function learnTx(data, t) {
  if (!t.biz) { if (t.kind !== "in") learn(data, t.m, t.cat); return }
  if (!t.cat || !t.m || t.m === UNKNOWN || RE_PG.test(t.m)) return
  const key = norm(t.m)
  if (key.length < 2) return
  const io = t.kind === "in" ? "in" : "out"
  data.brules[io + ":" + key] = t.cat
  for (const x of data.tx) if (x.biz && !x.cx && !x.cat && (x.kind === "in" ? "in" : "out") === io && norm(x.m) === key) x.cat = t.cat
}

// ---------- 계좌 (개인 / 사업) ----------
function touchAcct(data, key, src) {
  let a = data.accts.find((x) => x.k === key)
  if (!a) { a = { k: key, name: /^\d{4}$/.test(key) ? src + " " + key : key, biz: false }; data.accts.push(a) }
  else if (a.auto && /^\d{4}$/.test(key) && src && src !== "기타") { a.name = (a.biz ? "사업 " : "") + src + " " + key; delete a.auto }
  return a
}
function setAcctBiz(data, key, biz) {
  const a = data.accts.find((x) => x.k === key)
  if (!a) return
  a.biz = !!biz
  for (const t of data.tx) {
    if (t.acct !== key) continue
    if (biz) t.biz = 1; else delete t.biz
    if (t.cx || t.cat === EXCLUDE) continue
    t.cat = t.biz ? categorizeBiz(data, t.m, t.kind) : t.kind === "in" ? "" : categorize(data, t.m)
    t.auto = 1
  }
}

// ---------- 알림 글자 읽기 ----------
const RE_SKIP = /인증\s*(번호|코드)|일회용|OTP|\(광고\)|\[광고\]|결제\s*예정|출금\s*예정|이체\s*예정|청구\s*금액|명세서|한도\s*(안내|변경|초과)|거절|실패|미승인|승인\s*요청|결제\s*요청/i
const RE_BAL = /(거래\s*후\s*잔액|잔여\s*잔액|잔여\s*한도|이용\s*한도|잔액|출금\s*가능\s*금액|총\s*누적|누적|이용\s*가능)\s*[:：]?\s*-?[\d,]+\s*원?/g
const RE_ACCT = /(입출금통장|입출금계좌|모임통장|개인사업자통장|사업자통장|저금통|세이프박스|통장|계좌|체크카드|신용카드|카드)\s*(\([^)]*\)|\[[^\]]*\])?\s*$/
const RE_AMT = /([\d,]*\d)\s*원/g
const RE_BALNUM = /(?:거래\s*후\s*잔액|잔여\s*잔액|잔액)\s*[:：]?\s*(-?[\d,]*\d)\s*원?/

// 알림 글자를 읽기 전에 정리합니다. 겉보기엔 같아도 자모가 풀린 한글(NFD), 보이지 않는 글자, 특수 공백이 섞여 오면
// '출금' 같은 단어를 못 알아보기 때문입니다.
function tidy(raw) {
  let s = String(raw === undefined || raw === null ? "" : raw)
  try { s = s.normalize("NFC") } catch (e) {}
  return s.replace(/\r/g, "").replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u00AD]/g, "").replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ").trim()
}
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
  if (/카카오뱅크|체크카드\s*\(|입출금통장|사업자통장|세이프박스|모임통장|저금통/.test(text)) return "카카오뱅크"
  if (/카카오페이|페이머니/.test(text)) return "카카오페이"
  if (/NH|농협/i.test(text)) return "농협"
  return "기타"
}
// 알림에 계좌·카드 끝 4자리가 있으면 그 번호로, 없으면 은행 이름으로 계좌를 구분합니다.
function detectAcct(text, src) {
  const m = text.match(/(?:통장|계좌|카드)\s*\(\s*(\d{4})\s*\)/) || text.match(/\(\s*(\d{4})\s*\)/) || text.match(/[*＊]{2,}-?(\d{4})(?!\d)/)
  return m ? m[1] : src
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
  const text = tidy(raw).replace(/[ \t]+/g, " ").trim()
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
  const src = detectSrc(text)
  const out = { ok: true, kind, amt, merchant, src, acct: detectAcct(text, src) }
  const b = text.match(RE_BALNUM)
  if (b) out.bal = parseInt(b[1].replace(/,/g, ""), 10)
  return out
}

// 알림 한 건을 가계부에 반영합니다.
function ingest(data, raw, now) {
  const text = tidy(raw)
  const fixed = text !== String(raw || "").replace(/\r/g, "").trim()
  const res = { msg: "", tx: null, ask: false }
  const logit = (r) => { const l = { ts: now, raw: text.slice(0, 300), r }; if (fixed) l.fix = 1; data.log.unshift(l); data.log.length = Math.min(data.log.length, 40); res.msg = r; return res }
  if (!text) return logit("무시: 빈 알림")
  if (data.log.some((l) => l.raw === text.slice(0, 300) && Math.abs(now - l.ts) < MIN && !/^무시/.test(l.r))) return logit("무시: 같은 알림 중복")
  const p = parseNotice(text)
  if (!p.ok) return logit("무시: " + p.why)

  const ac = touchAcct(data, p.acct, p.src)
  const biz = ac.biz ? 1 : 0
  const same = (t) => (t.biz ? 1 : 0) === biz
  const tag = biz ? "[사업] " : ""
  const mk = (kind) => { const t = { id: newId(now), ts: now, amt: p.amt, m: p.merchant, cat: "", src: p.src, acct: ac.k, kind }; if (biz) t.biz = 1; if (typeof p.bal === "number") t.bal = p.bal; return t }

  if (p.kind === "cancel") {
    const key = norm(p.merchant)
    const hit = data.tx.filter((t) => same(t) && (t.kind === "pay" || t.kind === "out") && !t.cx && t.amt === p.amt && now - t.ts < 90 * DAY)
      .sort((a, b) => b.ts - a.ts)
      .find((t) => p.merchant === UNKNOWN || t.m === UNKNOWN || norm(t.m) === key || RE_PG.test(t.m))
    if (hit) { hit.cx = now; return logit(tag + "취소 처리: " + hit.m + " " + won(p.amt) + "원") }
    const t = mk("in"); t.memo = "취소/환불"; t.cat = EXCLUDE
    data.tx.push(t); res.tx = t
    return logit(tag + "환불 기록: " + p.merchant + " " + won(p.amt) + "원")
  }
  if (p.kind === "in") {
    const t = mk("in")
    if (RE_SELF.test(p.merchant)) t.cat = EXCLUDE
    else if (biz) { t.cat = categorizeBiz(data, p.merchant, "in"); t.auto = 1 }
    else if (data.rules[norm(p.merchant)] === EXCLUDE) t.cat = EXCLUDE
    data.tx.push(t); res.tx = t; res.ask = needsCat(t)
    return logit(tag + "입금 기록: " + p.merchant + " " + won(p.amt) + "원" + (biz ? " (" + (t.cat || "미분류") + ")" : ""))
  }

  // 같은 결제가 카드 앱과 간편결제 앱에서 따로 알림 올 때 한 건으로 합칩니다.
  const twin = data.tx.find((t) => same(t) && isOut(t) && t.amt === p.amt && Math.abs(now - t.ts) < 3 * MIN)
  if (twin) {
    const newGeneric = RE_PG.test(p.merchant) || p.merchant === UNKNOWN
    const oldGeneric = RE_PG.test(twin.m) || twin.m === UNKNOWN
    if (newGeneric && !oldGeneric) { if (p.src !== twin.src) twin.via = p.src; return logit(tag + "중복 합침: " + twin.m + " " + won(p.amt) + "원") }
    if (oldGeneric && !newGeneric) {
      if (p.src !== twin.src) { twin.via = twin.src; twin.src = p.src }
      twin.m = p.merchant
      if (!twin.cat || twin.auto) { twin.cat = biz ? categorizeBiz(data, p.merchant, "out") : categorize(data, p.merchant); twin.auto = 1 }
      res.tx = twin; res.ask = !twin.cat
      return logit(tag + "중복 합침: " + twin.m + " " + won(p.amt) + "원" + (twin.cat ? " (" + twin.cat + ")" : " (미분류)"))
    }
  }

  const t = mk(p.kind)
  t.auto = 1
  if (p.kind === "out" && RE_SELF.test(p.merchant)) t.cat = EXCLUDE
  else t.cat = biz ? categorizeBiz(data, p.merchant, "out") : categorize(data, p.merchant)
  data.tx.push(t)
  res.tx = t
  res.ask = !t.cat
  return logit(tag + "기록: " + t.m + " " + won(t.amt) + "원 (" + (t.cat || "미분류") + ")")
}

// 예전에 못 읽고 넘긴 알림을 지금 규칙으로 다시 읽어 봅니다. (읽는 법을 고친 뒤 업데이트하면 놓친 내역이 채워집니다)
function reread(data) {
  let n = 0
  for (let i = data.log.length - 1; i >= 0; i--) {
    const l = data.log[i]
    if (!/^무시: (거래 단어 없음|금액 없음|거래 알림 아님)/.test(l.r) || !l.raw || !parseNotice(l.raw).ok) continue
    data.log.splice(i, 1)
    const r = ingest(data, l.raw, l.ts)
    const fresh = data.log.shift()
    if (fresh) { fresh.r = (r.tx ? "다시 읽음 · " : "") + fresh.r; data.log.splice(i, 0, fresh) }
    if (r.tx) n++
  }
  return n
}

// ---------- 고정 지출 (매달 같은 곳에서 나가는 돈) ----------
function recurring(data, now) {
  const groups = {}
  for (const t of data.tx) {
    if (!isSpend(t) || t.m === UNKNOWN || RE_PG.test(t.m)) continue
    const k = norm(t.m)
    if (k.length < 2) continue
    if (!groups[k]) groups[k] = []
    groups[k].push(t)
  }
  const out = []
  for (const k of Object.keys(groups)) {
    if (data.fixed.off[k]) continue
    const list = groups[k].sort((a, b) => a.ts - b.ts)
    const last = list[list.length - 1]
    if (now - last.ts > 70 * DAY) continue
    let ok = !!data.fixed.on[k]
    if (!ok) {
      const recent = list.filter((t) => now - t.ts < 100 * DAY)
      const byMonth = {}
      for (const t of recent) byMonth[monthKey(t.ts)] = (byMonth[monthKey(t.ts)] || 0) + 1
      const months = Object.keys(byMonth)
      if (months.length >= 2 && months.every((m) => byMonth[m] === 1)) {
        const amts = recent.map((t) => t.amt)
        const days = recent.map((t) => new Date(t.ts).getDate())
        const spread = Math.max(...days) - Math.min(...days)
        ok = Math.max(...amts) <= Math.min(...amts) * 1.15 && (spread <= 4 || spread >= 26)
      }
    }
    if (!ok) continue
    const ld = new Date(last.ts)
    const day = ld.getDate()
    const ny = ld.getFullYear() + (ld.getMonth() === 11 ? 1 : 0), nm = (ld.getMonth() + 1) % 12
    const next = new Date(ny, nm, Math.min(day, daysIn(ny, nm)), 9, 0, 0, 0).getTime()
    out.push({ k, m: last.m, amt: last.amt, cat: last.cat || "", day, last: last.ts, next, paid: monthKey(last.ts) === monthKey(now), id: last.id })
  }
  return out.sort((a, b) => a.next - b.next)
}

// ---------- 매눈 한마디 (매의 눈으로 지출을 지켜보는 캐릭터) ----------
const weekStart = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime() }
const spendBetween = (data, a, b) => sumAmt(data.tx.filter((t) => isSpend(t) && t.ts >= a && t.ts < b))
const bizMonth = (data, ym) => {
  const list = data.tx.filter((t) => t.biz && monthKey(t.ts) === ym)
  const inn = sumAmt(list.filter(isIn)), out = sumAmt(list.filter(isOut))
  return { inn, out, net: inn - out }
}
// 사업 자금: 시작 금액(설정에서 적음)에서 들어온 돈은 더하고 나간 돈은 뺀 값.
// 알림에 잔액이 적혀 있으면(사업 계좌가 하나일 때) 그 숫자를 그대로 써서 실제 통장과 어긋나지 않게 합니다.
function bizMoney(data) {
  const b = data.biz || {}
  const since = b.startTs || 0
  const list = data.tx.filter((t) => t.biz && !t.cx && t.ts >= since).sort((x, y) => x.ts - y.ts)
  const accts = {}
  for (const t of list) if (t.src !== "직접") accts[t.acct || ""] = 1
  const one = Object.keys(accts).length <= 1
  let v = b.start || 0
  const pts = [{ ts: since, v }]
  for (const t of list) {
    v = typeof t.bal === "number" && (one || t.src === "직접") ? t.bal : v + (t.kind === "in" ? t.amt : -t.amt)
    pts.push({ ts: t.ts, v })
  }
  return { set: !!since, start: b.start || 0, since, now: v, diff: v - (b.start || 0), pts: pts.slice(-150) }
}
// 결제 한 건에 대해 매눈이 해 줄 말.  mood: watch 지켜봄 / glare 경고 / pleased 만족 / rest 쉼
function insight(data, t, now) {
  const ym = monthKey(t.ts)
  if (t.biz) {
    const b = bizMonth(data, ym)
    if (needsCat(t)) return { text: "어떤 돈인지 골라주세요", mood: "watch" }
    const m = bizMoney(data)
    if (m.set && t.ts >= m.since && !t.cx) return t.kind === "in" ? { text: "사업 자금이 " + won(m.now) + "원으로 늘었어요", mood: "pleased" } : { text: "사업 자금 " + won(m.now) + "원 남았어요", mood: m.now < m.start ? "watch" : "pleased" }
    if (t.cat === BUY && !(t.items && t.items.length)) return { text: "무엇을 몇 개 샀는지 적어주세요", mood: "watch" }
    if (t.kind === "in") return { text: "이번 달 들어온 돈 " + won(b.inn) + "원이에요", mood: "pleased" }
    return { text: "이번 달 사업으로 나간 돈 " + won(b.out) + "원이에요", mood: b.net < 0 ? "glare" : "watch" }
  }
  if (t.kind === "in") return { text: won(t.amt) + "원 들어왔어요", mood: "pleased" }
  const month = spendInMonth(data, ym)
  const used = sumAmt(month)
  if (t.cat && data.budget.cats[t.cat] > 0) {
    const b = data.budget.cats[t.cat]
    const u = sumAmt(month.filter((x) => x.cat === t.cat))
    if (u > b) return { text: t.cat + " 예산을 " + won(u - b) + "원 넘었어요", mood: "glare" }
    if (u >= b * 0.8) return { text: t.cat + " 예산의 " + Math.round((u / b) * 100) + "%를 썼어요", mood: "glare" }
  }
  const total = data.budget.total || 0
  if (total && used > total) return { text: "이번 달 예산을 " + won(used - total) + "원 넘었어요", mood: "glare" }
  const key = norm(t.m)
  if (DELIVERY_KEYS.some((k) => key.includes(k))) {
    const n = month.filter((x) => DELIVERY_KEYS.some((k) => norm(x.m).includes(k))).length
    if (n >= 2) return { text: "이번 달 배달 " + n + "번째예요", mood: n >= 8 ? "glare" : "watch" }
  }
  if (t.m !== UNKNOWN && !RE_PG.test(t.m)) {
    const n = month.filter((x) => norm(x.m) === key).length
    if (n >= 3) return { text: "이번 달 " + cut(t.m, 10) + " " + n + "번째예요", mood: "watch" }
  }
  if (t.cat) {
    const n = month.filter((x) => x.cat === t.cat).length
    if (n >= 3) return { text: "이번 달 " + t.cat + " " + n + "번째예요", mood: "watch" }
  }
  if (total) return { text: "이번 달 예산 " + won(total - used) + "원 남았어요", mood: "pleased" }
  const today = spendOnDay(data, dayKey(t.ts))
  return { text: "오늘 " + today.length + "건, " + won(sumAmt(today)) + "원 썼어요", mood: "watch" }
}
// 홈 화면에서 매눈이 돌아가며 하는 말
function maenunLines(data, now, biz) {
  const out = []
  const ym = monthKey(now)
  const unc = uncategorized(data).filter((t) => !!t.biz === !!biz).length
  if (unc) out.push({ text: "분류 안 한 돈이 " + unc + "건 있어요", mood: "watch" })
  if (biz) {
    const m = bizMoney(data)
    if (m.set) out.unshift(m.diff >= 0 ? { text: "시작보다 " + won(m.diff) + "원 불었어요", mood: "pleased" } : { text: "시작보다 " + won(-m.diff) + "원 줄었어요", mood: "watch" })
    const b = bizMonth(data, ym)
    if (!b.inn && !b.out) out.push({ text: "이번 달 사업 내역이 아직 없어요", mood: "rest" })
    else {
      out.push({ text: "이번 달 " + (b.net >= 0 ? won(b.net) + "원 남았어요" : won(-b.net) + "원 더 나갔어요"), mood: b.net >= 0 ? "pleased" : "glare" })
      out.push({ text: "들어온 돈 " + won(b.inn) + "원, 나간 돈 " + won(b.out) + "원", mood: "watch" })
    }
    const noItems = data.tx.filter((t) => t.biz && isOut(t) && t.cat === BUY && !(t.items && t.items.length)).length
    if (noItems) out.push({ text: "품목을 안 적은 매입이 " + noItems + "건 있어요", mood: "watch" })
    if (!m.set) out.push({ text: "설정에서 사업 자금 시작 금액을 적어주세요", mood: "watch" })
    return out
  }
  const today = spendOnDay(data, dayKey(now))
  const used = sumAmt(spendInMonth(data, ym))
  const total = data.budget.total || 0
  if (!today.length) out.push({ text: "오늘은 아직 안 썼어요", mood: "rest" })
  else out.push({ text: "오늘 " + today.length + "건, " + won(sumAmt(today)) + "원 썼어요", mood: "watch" })
  if (total) {
    const d = new Date(now)
    const left = total - used
    const daysLeft = daysIn(d.getFullYear(), d.getMonth()) - d.getDate() + 1
    if (left < 0) out.push({ text: "이번 달 예산을 " + won(-left) + "원 넘었어요", mood: "glare" })
    else {
      out.push({ text: "이번 달 예산 " + won(left) + "원 남았어요", mood: "pleased" })
      out.push({ text: "하루 " + won(Math.floor(left / daysLeft / 100) * 100) + "원씩 쓰면 딱 맞아요", mood: "watch" })
    }
  }
  const soon = recurring(data, now).filter((f) => f.next > now && f.next - now < 3 * DAY)[0]
  if (soon) out.push({ text: (dayKey(soon.next) === dayKey(now + DAY) ? "내일 " : "곧 ") + cut(soon.m, 10) + " " + won(soon.amt) + "원이 나가요", mood: "watch" })
  const ws = weekStart(now)
  const thisW = spendBetween(data, ws, now + 1), lastW = spendBetween(data, ws - 7 * DAY, ws - 7 * DAY + (now - ws) + 1)
  if (lastW > 0 && thisW !== lastW) out.push({ text: "지난주 이맘때보다 " + won(Math.abs(thisW - lastW)) + "원 " + (thisW < lastW ? "덜" : "더") + " 썼어요", mood: thisW < lastW ? "pleased" : "watch" })
  let free = 0
  const d0 = new Date(now)
  for (let day = 1; day < d0.getDate(); day++) if (!spendOnDay(data, ym + "-" + pad2(day)).length) free++
  if (free && data.tx.some((t) => t.ts < new Date(d0.getFullYear(), d0.getMonth(), 1).getTime() || monthKey(t.ts) === ym)) out.push({ text: "이번 달 돈 안 쓴 날이 " + free + "일이에요", mood: "pleased" })
  return out
}

// ---------- 저장소 ----------
// 정해진 시간만 기다립니다 (스크립터블에는 setTimeout 이 없어 Timer 를 씁니다).
const pause = (ms) => new Promise((res) => { try { Timer.schedule(ms, false, () => res("timeout")) } catch (e) { res("timeout") } })
// 오래 걸릴 수 있는 일은 정해진 시간까지만 기다립니다. 실패해도 멈추지 않습니다.
const within = (p, ms) => Promise.race([Promise.resolve(p).then((v) => v, () => null), pause(ms)])
// 여는 과정 기록: 앱이 열리지 않을 때 어디서 멈췄는지 알 수 있게, 단계마다 걸린 시간을 적어 둡니다.
const TRAIL = { t0: 0, list: [], alive: false, visible: false, done: false, alerting: false }
function trail(text) {
  const t = Date.now()
  if (!TRAIL.t0) TRAIL.t0 = t
  TRAIL.list.push([t - TRAIL.t0, String(text)])
  if (TRAIL.list.length > 28) TRAIL.list.splice(8, 1)
  try { console.log("[가계부] " + ((t - TRAIL.t0) / 1000).toFixed(1) + "초 " + text) } catch (e) {}
}
const trailText = () => TRAIL.list.map((x) => (x[0] / 1000).toFixed(1) + "초  " + x[1]).concat(((Date.now() - TRAIL.t0) / 1000).toFixed(1) + "초  지금").join("\n")
// 어디까지 왔는지 알림창으로 보여 줍니다 (캡처해서 보내면 원인을 알 수 있게). 한 번에 하나만 띄웁니다.
async function explain(title) {
  if (TRAIL.alerting) return
  TRAIL.alerting = true
  try {
    const a = new Alert()
    a.title = title
    a.message = "이 창을 캡처해서 보내 주세요.\n\n" + trailText() + "\n\n버전 " + VERSION
    a.addAction("확인")
    await a.present()
  } catch (e) {}
  TRAIL.alerting = false
}
// 화면이 제때 준비되지 않으면(5초, 20초) 알려 줍니다. 화면이 대답하기 시작했으면 그 뒤는 runApp 이 살핍니다.
function watch() {
  for (const ms of [5000, 20000]) {
    try { Timer.schedule(ms, false, () => { if (!TRAIL.done && !TRAIL.alive) explain("가계부가 열리지 않고 있어요") }) } catch (e) {}
  }
}
const Store = {
  fm: null, dir: "", path: "", bak: "", inbox: "", file: "", snapDir: "", cloud: false, waited: 0, stage: null,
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
    this.inbox = fm.joinPath(this.dir, "inbox.txt")
    this.snapDir = fm.joinPath(this.dir, "backup")
  },
  // 지금 무엇을 하는 중인지 화면(불러오는 중)에 알려 줍니다.
  async say(text) { try { if (this.stage) await this.stage(text) } catch (e) {} },
  // iCloud 가 파일을 아이폰에서 내려 두고 '.이름.icloud' 자리표만 남겨 둔 상태인지
  ghost(p) {
    try { const d = p.replace(/\/[^\/]*$/, ""); return this.cloud && this.fm.fileExists(this.fm.joinPath(d, "." + p.slice(d.length + 1) + ".icloud")) } catch (e) { return false }
  },
  // iCloud 에 있는 파일은 '내려받기'를 기다려야 할 때가 있는데, 연결이 느리면 여기서 오래 멈춥니다.
  // 이미 아이폰에 내려와 있으면 기다리지 않고, 기다리더라도 몇 초까지만 기다립니다.
  async readText(p) {
    const fm = this.fm
    let here = fm.fileExists(p)
    if (!here && !this.ghost(p)) return null
    let wait = this.cloud
    try { if (here && wait && typeof fm.isFileDownloaded === "function" && fm.isFileDownloaded(p)) wait = false } catch (e) {}
    if (wait) {
      await this.say("아이클라우드에서 내역 파일을 받는 중")
      const t = Date.now()
      await Promise.race([Promise.resolve().then(() => fm.downloadFileFromiCloud(p)).then(() => 1, () => 0), pause(6000)])
      this.waited += Date.now() - t
      here = fm.fileExists(p)
    }
    if (!here) throw new Error("아이클라우드에서 내역 파일을 아직 받지 못했어요")
    await this.say("내역 파일을 여는 중")
    return fm.readString(p)
  },
  async load() {
    this.init()
    const fm = this.fm
    let data = null
    let broken = false
    for (const p of [this.path, this.bak]) {
      if (!fm.fileExists(p) && !this.ghost(p)) continue
      try {
        const d = JSON.parse(await this.readText(p))
        if (d && Array.isArray(d.tx)) { data = migrate(d); break }
        broken = true
      } catch (e) { broken = true }
    }
    if (!data) {
      if (broken) throw new Error(this.cloud ? "내역 파일을 읽지 못했어요. 아이클라우드에서 아직 내려받지 못했을 수 있어요." : "가계부 데이터를 읽지 못했어요")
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
        const stale = !fm.fileExists(this.bak) || Date.now() - fm.modificationDate(this.bak).getTime() > DAY
        if (stale) { if (fm.fileExists(this.bak)) fm.remove(this.bak); fm.copy(this.path, this.bak) }
      }
    } catch (e) {}
    this.snapshot(data)
    fm.writeString(this.path, JSON.stringify(data))
  },
  // 하루에 한 번, 그날 처음 저장할 때의 상태를 날짜 이름으로 남겨 둡니다 (최근 14일).
  snapshot(data) {
    const fm = this.fm
    try {
      const today = dayKey(Date.now())
      if (!fm.fileExists(this.snapDir)) fm.createDirectory(this.snapDir, true)
      const p = fm.joinPath(this.snapDir, today + ".json")
      if (!fm.fileExists(p)) {
        fm.writeString(p, JSON.stringify(data))
        const old = this.snaps().slice(14)
        for (const d of old) fm.remove(fm.joinPath(this.snapDir, d + ".json"))
        // 스크립트가 아이폰에만 있을 때는 iCloud Drive 에도 한 부 복사해 둡니다.
        let where = this.cloud ? "iCloud" : "아이폰"
        if (!this.cloud) {
          try { const ic = FileManager.iCloud(); ic.writeString(ic.joinPath(ic.documentsDirectory(), "gagyebu-backup.json"), JSON.stringify(data)); where = "iCloud" } catch (e) {}
        }
        data.backupAt = Date.now(); data.backupWhere = where
      }
    } catch (e) {}
  },
  snaps() {
    try {
      if (!this.fm.fileExists(this.snapDir)) return []
      return this.fm.listContents(this.snapDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => f.slice(0, 10)).sort().reverse()
    } catch (e) { return [] }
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
  const INK = dyn("#100E1E", "#F5F4FA"), SUB = dyn("#5E5B73", "#A9A7BB"), WARN = dyn("#B8127F", "#FF8FD6")
  const w = new ListWidget()
  const today = spendOnDay(data, dayKey(now))
  const total = sumAmt(today)
  const month = sumAmt(spendInMonth(data, monthKey(now)))
  const unc = uncategorized(data).filter((t) => !t.biz).length
  const bud = data.budget.total || 0
  const mood = bud && month > bud ? "glare" : !today.length ? "rest" : unc ? "watch" : "pleased"
  try { w.url = URLScheme.forRunningScript() } catch (e) {}
  w.refreshAfterDate = new Date(now + 5 * MIN)

  const text = (parent, s, font, color, limit) => { const t = parent.addText(String(s)); t.font = font; if (color) t.textColor = color; t.lineLimit = limit || 1; return t }
  const foot = unc ? "미분류 " + unc + "건 · 눌러서 분류" : bud ? (month > bud ? "예산 " + won(month - bud) + "원 넘음" : "남은 예산 " + won(bud - month) + "원") : "이번 달 " + won(month) + "원"
  const footColor = unc || (bud && month > bud) ? WARN : SUB

  if (family === "accessoryInline") { text(w, "오늘 " + won(total) + "원", Font.systemFont(12)); return w }
  if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true
    const short = total >= 10000 ? (Math.round(total / 1000) / 10) + "만" : won(total)
    text(w, "오늘", Font.systemFont(9)).centerAlignText()
    const t = text(w, short, Font.boldSystemFont(13)); t.minimumScaleFactor = 0.5; t.centerAlignText()
    return w
  }
  if (family === "accessoryRectangular") {
    text(w, "오늘 쓴 돈", Font.systemFont(11))
    const t = text(w, won(total) + "원", Font.boldSystemFont(17)); t.minimumScaleFactor = 0.6
    text(w, foot, Font.systemFont(11))
    return w
  }

  w.backgroundColor = dyn("#FFFFFF", "#14141C")
  // 매눈: 위젯은 움직일 수 없어서, 새로 고쳐질 때마다 자리를 조금씩 옮깁니다.
  const eyesRow = (parent, width, maxDrift) => {
    const r = parent.addStack(); r.layoutHorizontally(); r.centerAlignContent()
    const step = Math.floor(now / (5 * MIN)) % 4
    const drift = [0, 0.5, 1, 0.5][step] * maxDrift
    if (drift) r.addSpacer(drift)
    try { const im = r.addImage(Image.fromData(Data.fromBase64String(EYE_PNG[mood]))); im.imageSize = new Size(width, Math.round(width * 56 / 120)) } catch (e) { text(r, "매눈", Font.boldSystemFont(11), SUB) }
    r.addSpacer()
    return r
  }
  const icon = (parent, t, size) => {
    const c = catInfo(data, t)
    const col = COLORS[c.c] || COLORS.gray
    try {
      const s = SFSymbol.named(SF[c.i] || "circle.fill"); s.applyFont(Font.systemFont(size))
      const im = parent.addImage(s.image); im.imageSize = new Size(size + 3, size + 3); im.tintColor = dyn(col[0], col[1])
    } catch (e) { text(parent, "•", Font.boldSystemFont(size), dyn(col[0], col[1])) }
  }
  const row = (parent, t, size, nameLen) => {
    const r = parent.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.spacing = 6
    icon(r, t, size)
    text(r, cut(t.m, nameLen), Font.semiboldSystemFont(size), INK)
    r.addSpacer()
    text(r, won(t.amt), Font.boldSystemFont(size), INK)
  }
  const empty = (parent, size) => text(parent, "아직 쓴 돈이 없어요", Font.systemFont(size), SUB)
  const head = (parent, big) => {
    text(parent, "오늘 쓴 돈 · " + today.length + "건", Font.semiboldSystemFont(11), SUB)
    parent.addSpacer(2)
    const t = text(parent, won(total) + "원", Font.heavySystemFont(big), INK); t.minimumScaleFactor = 0.5
  }
  const footLine = (parent, size) => { const t = text(parent, foot, Font.semiboldSystemFont(size), footColor); t.minimumScaleFactor = 0.75 }

  // 매눈이 주인공: 위젯 위쪽을 크게 차지하고 지켜봅니다.
  if (family === "small") {
    w.setPadding(13, 14, 12, 14)
    eyesRow(w, 112, 14)
    w.addSpacer()
    head(w, 22)
    w.addSpacer(3)
    footLine(w, 11)
    return w
  }

  if (family === "large" || family === "extraLarge") {
    w.setPadding(16, 16, 14, 16)
    const h = w.addStack(); h.layoutHorizontally(); h.topAlignContent()
    const l = h.addStack(); l.layoutVertically(); l.size = new Size(196, 0)
    eyesRow(l, 150, 40)
    h.addSpacer()
    const r = h.addStack(); r.layoutVertically()
    text(r, "이번 달", Font.systemFont(11), SUB).rightAlignText()
    text(r, won(month) + "원", Font.boldSystemFont(14), INK).rightAlignText()
    w.addSpacer(8)
    head(w, 28)
    w.addSpacer(12)
    if (!today.length) empty(w, 13)
    const max = family === "large" ? 7 : 14
    for (const x of today.slice(0, max)) { row(w, x, 13, 14); w.addSpacer(7) }
    if (today.length > max) text(w, "외 " + (today.length - max) + "건", Font.systemFont(11), SUB)
    w.addSpacer()
    footLine(w, 11)
    return w
  }

  // medium
  w.setPadding(13, 16, 12, 16)
  const main = w.addStack(); main.layoutHorizontally(); main.spacing = 14
  const l = main.addStack(); l.layoutVertically(); l.size = new Size(132, 0)
  eyesRow(l, 116, 14)
  l.addSpacer()
  head(l, 22)
  l.addSpacer(3)
  footLine(l, 10)
  const r = main.addStack(); r.layoutVertically()
  r.addSpacer()
  if (!today.length) empty(r, 12)
  const max = today.length > 4 ? 3 : 4
  for (const x of today.slice(0, max)) { row(r, x, 12, 9); r.addSpacer(8) }
  if (today.length > max) text(r, "외 " + (today.length - max) + "건", Font.systemFont(10), SUB)
  r.addSpacer()
  return w
}

// ---------- 알림 ----------
const runURL = () => { try { return URLScheme.forRunningScript() } catch (e) { return "scriptable:///run/" + encodeURIComponent(Script.name()) } }
const withQuery = (base, q) => base + (base.includes("?") ? "&" : "?") + Object.keys(q).map((k) => k + "=" + encodeURIComponent(q[k])).join("&")
// 결제 한 건을 알림으로 알려 줍니다. 가계부 화면이 바로 열리면 그 전에 지워지도록 몇 초 뒤로 예약합니다.
async function notifyTx(data, t, now, delaySec) {
  try {
    const base = runURL()
    const tip = insight(data, t, now)
    const n = new Notification()
    n.identifier = "gagyebu-" + t.id
    n.threadIdentifier = "gagyebu"
    if (needsCat(t)) {
      n.title = t.biz ? "어떤 돈인가요?" : "어디에 쓴 돈인가요?"
      n.body = (t.biz ? "[사업] " : "") + t.m + " " + won(t.amt) + "원 · 길게 눌러 고르기"
      for (const c of catList(data, t).slice(0, 9)) n.addAction(c.n, withQuery(base, { act: "setcat", id: t.id, cat: c.n }))
    } else {
      n.title = (t.biz ? "[사업] " : "") + t.m + " " + (t.kind === "in" ? "+" : "") + won(t.amt) + "원"
      n.body = (t.cat && t.cat !== EXCLUDE ? t.cat + " · " : "") + tip.text
    }
    n.openURL = withQuery(base, { act: "sheet", id: t.id })
    if (delaySec) n.setTriggerDate(new Date(now + delaySec * 1000))
    await n.schedule()
  } catch (e) {}
}
async function clearAsk(id) {
  try { await Notification.removePending(["gagyebu-" + id]) } catch (e) {}
  try { await Notification.removeDelivered(["gagyebu-" + id]) } catch (e) {}
}
// 주간·월간 요약과 고정 지출 미리 알림을 다시 예약합니다. (같은 이름으로 예약하면 이전 것이 바뀝니다)
async function scheduleReminders(data, now) {
  const put = async (id, when, title, body) => {
    const n = new Notification()
    n.identifier = id; n.threadIdentifier = "gagyebu-info"; n.title = title; n.body = body; n.openURL = runURL()
    n.setTriggerDate(new Date(when))
    await n.schedule()
  }
  try {
    const drop = []
    const d = new Date(now)
    // 주간: 일요일 저녁 8시
    if (data.set.weekly) {
      const ws = weekStart(now)
      let when = ws + 6 * DAY + 20 * 60 * MIN
      let a = ws, b = ws - 7 * DAY
      if (when <= now) { when += 7 * DAY; a = ws + 7 * DAY; b = ws }
      const cur = spendBetween(data, a, a + 7 * DAY), prev = spendBetween(data, b, b + 7 * DAY)
      const diff = cur - prev
      await put("gagyebu-weekly", when, "이번 주 가계부", "이번 주 " + won(cur) + "원 썼어요" + (prev ? " · 지난주보다 " + won(Math.abs(diff)) + "원 " + (diff <= 0 ? "덜" : "더") : ""))
    } else drop.push("gagyebu-weekly")
    // 월간: 다음 달 1일 아침 9시
    if (data.set.monthly) {
      const ym = monthKey(now)
      const list = spendInMonth(data, ym)
      const by = {}
      for (const t of list) by[t.cat || "미분류"] = (by[t.cat || "미분류"] || 0) + t.amt
      const top = Object.keys(by).sort((x, y) => by[y] - by[x])[0]
      const when = new Date(d.getFullYear(), d.getMonth() + 1, 1, 9, 0, 0, 0).getTime()
      await put("gagyebu-monthly", when, (d.getMonth() + 1) + "월 가계부", "총 " + won(sumAmt(list)) + "원 썼어요" + (top ? " · 가장 많이 쓴 곳은 " + top + " " + won(by[top]) + "원" : ""))
    } else drop.push("gagyebu-monthly")
    // 고정 지출: 나가기 전날 아침 9시
    const fixed = recurring(data, now).slice(0, 8)
    for (const f of fixed) {
      const id = "gagyebu-fix-" + f.k
      const when = f.next - DAY
      if (data.set.remind && when > now) await put(id, when, "내일 나갈 돈", f.m + " " + won(f.amt) + "원")
      else drop.push(id)
    }
    if (drop.length) await Notification.removePending(drop)
  } catch (e) {}
}

// ---------- 화면(가계부) ----------
function viewState(data, extra) {
  const now = Date.now()
  const tips = {}
  const recent = data.tx.slice().sort((a, b) => b.ts - a.ts).slice(0, 30)
  for (const t of recent.concat(uncategorized(data).slice(0, 30))) if (!tips[t.id]) tips[t.id] = insight(data, t, now)
  const s = {
    now, version: VERSION, exclude: EXCLUDE, unknown: UNKNOWN, buy: BUY, colors: COLORS, icons: Object.keys(SF),
    cats: data.cats, bcats: data.bcats, rules: data.rules, brules: data.brules, accts: data.accts.map((x) => Object.assign({}, x, { n: data.tx.filter((t) => t.acct === x.k).length })), budget: data.budget, money: bizMoney(data),
    set: data.set, log: data.log, fixed: recurring(data, now), fixedOn: data.fixed.on, tips,
    lines: { p: maenunLines(data, now, false), b: maenunLines(data, now, true) },
    snaps: Store.snaps(), backupAt: data.backupAt || 0, backupWhere: data.backupWhere || "",
    tx: data.tx.map((t) => ({ id: t.id, ts: t.ts, amt: t.amt, m: t.m, cat: t.cat || "", src: t.src || "", acct: t.acct || "", via: t.via || "", kind: t.kind, cx: t.cx || 0, memo: t.memo || "", biz: t.biz ? 1 : 0, items: t.items || [], auto: t.auto ? 1 : 0, bal: typeof t.bal === "number" ? t.bal : null })),
  }
  return Object.assign(s, extra || {})
}
function toCSV(data, what) {
  const q = (s) => '"' + String(s === undefined || s === null ? "" : s).replace(/"/g, '""') + '"'
  const acctName = (k) => { const a = data.accts.find((x) => x.k === k); return a ? a.name : k || "" }
  const sorted = data.tx.slice().sort((a, b) => a.ts - b.ts)
  if (what === "buy") {
    const rows = [["날짜", "받는 곳", "품목", "수량", "금액", "개당", "메모"].join(",")]
    for (const t of sorted) {
      if (!t.biz || !isOut(t) || t.cat !== BUY) continue
      const items = t.items && t.items.length ? t.items : [{ n: "", q: 0 }]
      for (const it of items) {
        const a = it.a || (items.length === 1 ? t.amt : 0)
        rows.push([dayKey(t.ts), q(t.m), q(it.n), it.q || "", a || "", a && it.q ? Math.round(a / it.q) : "", q(t.memo)].join(","))
      }
    }
    return rows.join("\n")
  }
  const biz = what === "biz"
  const rows = [["날짜", "시간", "가게", "금액", "카테고리", "계좌", "종류", "취소", "메모"].join(",")]
  const kinds = { pay: "결제", out: "출금", in: "입금" }
  for (const t of sorted) {
    if (!!t.biz !== biz) continue
    rows.push([dayKey(t.ts), hhmm(t.ts), q(t.m), t.amt, q(t.cat || (needsCat(t) ? "미분류" : "")), q(acctName(t.acct) || t.src), kinds[t.kind] || t.kind, t.cx ? "취소" : "", q(t.memo)].join(","))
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
const cleanItems = (list) => (Array.isArray(list) ? list : []).map((it) => ({ n: cut(String(it.n || "").trim(), 30), q: Math.max(0, Math.round(Number(it.q) || 0)), a: Math.max(0, Math.round(Number(it.a) || 0)) }))
  .filter((it) => it.n).map((it) => (it.a ? it : { n: it.n, q: it.q })).slice(0, 20)
async function handleUI(data, msg) {
  const find = (id) => data.tx.find((t) => t.id === id)
  const num = (v) => Math.max(0, Math.round(Number(String(v === undefined || v === null ? "" : v).replace(/[^\d.]/g, "")) || 0))
  switch (msg.type) {
    case "seen": { await clearAsk(msg.id); return "" }
    case "setcat": {
      const t = find(msg.id); if (!t) return "항목을 찾지 못했어요"
      t.cat = msg.cat || ""; delete t.auto
      if (msg.memo !== undefined) t.memo = String(msg.memo || "").slice(0, 100)
      if (t.biz && t.cat === BUY && msg.items) t.items = cleanItems(msg.items)
      learnTx(data, t)
      Store.save(data); await clearAsk(t.id)
      return t.m + " → " + (t.cat === EXCLUDE ? (t.kind === "in" ? "수입 아님" : "지출 아님") : t.cat || "미분류")
    }
    case "setitems": {
      const t = find(msg.id); if (!t) return "항목을 찾지 못했어요"
      t.items = cleanItems(msg.items)
      if (msg.memo !== undefined) t.memo = String(msg.memo || "").slice(0, 100)
      Store.save(data)
      return t.items.length ? "품목을 적었어요" : "품목을 비웠어요"
    }
    case "memo": {
      const t = find(msg.id); if (!t) return ""
      t.memo = String(msg.memo || "").slice(0, 100); Store.save(data)
      return "메모를 남겼어요"
    }
    case "save": {
      const f = msg.tx || {}
      const amt = num(f.amt)
      if (!(amt > 0)) return "금액을 입력해 주세요"
      let t = f.id ? find(f.id) : null
      const isNew = !t
      if (isNew) { const ts = Number(f.ts) || Date.now(); t = { id: newId(Date.now()), ts, amt, m: UNKNOWN, cat: "", src: "직접", acct: "직접", kind: "pay" }; data.tx.push(t) }
      const before = t.cat
      t.amt = amt
      t.m = cut(String(f.m || "").trim() || UNKNOWN, 30)
      if (f.kind === "in" || f.kind === "pay") { if (isNew || (t.kind === "in") !== (f.kind === "in")) t.kind = f.kind }
      if (f.biz) t.biz = 1; else delete t.biz
      t.cat = f.cat || ""
      if (t.cat && t.cat !== EXCLUDE && !(!t.biz && t.kind === "in") && !catList(data, t).some((c) => c.n === t.cat)) t.cat = ""
      if (!t.biz && t.kind === "in" && t.cat !== EXCLUDE) t.cat = ""
      if (Number(f.ts)) t.ts = Number(f.ts)
      t.memo = String(f.memo || "").slice(0, 100)
      if (t.biz && t.cat === BUY && f.items) t.items = cleanItems(f.items)
      delete t.auto
      if (t.cat && (isNew || t.cat !== before)) learnTx(data, t)
      if (f.fixed && !t.biz && t.kind !== "in") {
        const k = norm(t.m)
        delete data.fixed.on[k]; delete data.fixed.off[k]
        if (f.fixed === "on") data.fixed.on[k] = 1
        if (f.fixed === "off") data.fixed.off[k] = 1
      }
      Store.save(data); if (!needsCat(t)) await clearAsk(t.id)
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
      const list = msg.biz ? data.bcats : data.cats
      const io = msg.io === "in" ? "in" : "out"
      if (!n || n === EXCLUDE) return "이름을 입력해 주세요"
      if (list.some((c) => c.n === n && (!msg.biz || c.io === io))) return "이미 있는 카테고리예요"
      const c = { n, i: SF[msg.i] ? msg.i : "tag", c: COLORS[msg.c] ? msg.c : "gray" }
      if (msg.biz) c.io = io
      list.push(c); Store.save(data)
      return n + " 카테고리를 추가했어요"
    }
    case "delcat": {
      const io = msg.io === "in" ? "in" : "out"
      if (msg.biz) {
        if (msg.n === BUY) return "매입은 지울 수 없어요"
        data.bcats = data.bcats.filter((c) => !(c.n === msg.n && c.io === io))
        for (const k of Object.keys(data.brules)) if (k.indexOf(io + ":") === 0 && data.brules[k] === msg.n) delete data.brules[k]
        for (const t of data.tx) if (t.biz && t.cat === msg.n && (t.kind === "in" ? "in" : "out") === io) t.cat = ""
      } else {
        if (data.cats.length <= 1) return "카테고리는 하나 이상 있어야 해요"
        data.cats = data.cats.filter((c) => c.n !== msg.n)
        for (const k of Object.keys(data.rules)) if (data.rules[k] === msg.n) delete data.rules[k]
        for (const t of data.tx) if (!t.biz && t.cat === msg.n) t.cat = ""
        delete data.budget.cats[msg.n]
      }
      Store.save(data)
      return msg.n + " 카테고리를 지웠어요"
    }
    case "delrule": { if (msg.biz) delete data.brules[msg.k]; else delete data.rules[msg.k]; Store.save(data); return "지웠어요" }
    case "budget": {
      data.budget.total = num(msg.total)
      const cats = {}
      for (const c of data.cats) { const v = num((msg.cats || {})[c.n]); if (v) cats[c.n] = v }
      data.budget.cats = cats
      Store.save(data)
      return "예산을 저장했어요"
    }
    case "setacct": {
      const a = data.accts.find((x) => x.k === msg.k); if (!a) return ""
      if (msg.name !== undefined) a.name = cut(String(msg.name).trim() || a.k, 16)
      if (msg.biz !== undefined && !!msg.biz !== !!a.biz) setAcctBiz(data, a.k, !!msg.biz)
      Store.save(data)
      return a.name + " → " + (a.biz ? "사업" : "개인") + " 계좌"
    }
    case "addacct": {
      const k = String(msg.k || "").replace(/\D/g, "")
      if (k.length !== 4) return "끝 4자리 숫자를 입력해 주세요"
      let a = data.accts.find((x) => x.k === k)
      if (!a) { a = { k, name: (msg.biz ? "사업 계좌 " : "계좌 ") + k, biz: false, auto: 1 }; data.accts.push(a) }
      setAcctBiz(data, k, !!msg.biz)
      Store.save(data)
      return a.name + "를 " + (a.biz ? "사업" : "개인") + " 계좌로 등록했어요"
    }
    case "delacct": {
      if (data.tx.some((t) => t.acct === msg.k)) return "내역이 있는 계좌는 지울 수 없어요"
      data.accts = data.accts.filter((x) => x.k !== msg.k); Store.save(data)
      return "지웠어요"
    }
    case "bizstart": {
      const start = num(msg.start)
      data.biz = { start, startTs: Number(msg.ts) || data.biz.startTs || Date.now() }
      Store.save(data)
      return "사업 자금을 " + won(start) + "원에서 시작해요"
    }
    case "bizsync": {
      const m = bizMoney(data)
      if (!m.set) return "먼저 시작 금액을 적어주세요"
      const target = num(msg.bal)
      const diff = target - m.now
      if (!diff) return "이미 맞아요"
      const now = Date.now()
      data.tx.push({ id: newId(now), ts: now, amt: Math.abs(diff), m: "잔액 맞춤", cat: EXCLUDE, src: "직접", acct: "직접", kind: diff > 0 ? "in" : "out", biz: 1, bal: target })
      Store.save(data)
      return "사업 자금을 " + won(target) + "원으로 맞췄어요"
    }
    case "setopt": {
      if (["auto", "dark", "light"].includes(msg.theme)) data.set.theme = msg.theme
      for (const k of ["weekly", "monthly", "remind"]) if (msg[k] !== undefined) data.set[k] = !!msg[k]
      Store.save(data)
      if (msg.theme === undefined) await scheduleReminders(data, Date.now())
      return ""
    }
    case "copy": { Pasteboard.copy(String(msg.text || "")); return "복사했어요" }
    case "csv": { Pasteboard.copy(toCSV(data, msg.what)); return msg.what === "buy" ? "매입 장부를 복사했어요" : (msg.what === "biz" ? "사업" : "개인") + " 내역을 복사했어요" }
    case "copybackup": { Pasteboard.copy(JSON.stringify(data)); return "백업 내용을 복사했어요" }
    case "restore": case "restoresnap": {
      let text = String(msg.text || "")
      if (msg.type === "restoresnap") {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(msg.date))) return "날짜를 골라주세요"
        text = (await Store.readText(Store.fm.joinPath(Store.snapDir, msg.date + ".json"))) || ""
      }
      let d = null
      try { d = JSON.parse(text) } catch (e) {}
      if (!d || !Array.isArray(d.tx)) return "백업 내용이 아니에요"
      try { Store.fm.writeString(Store.fm.joinPath(Store.dir, "before-restore.json"), JSON.stringify(data)) } catch (e) {}
      d = migrate(d)
      for (const k of Object.keys(data)) delete data[k]
      Object.assign(data, d)
      Store.save(data)
      return "되돌렸어요 (내역 " + data.tx.length + "건)"
    }
    case "update": return await selfUpdate()
    default: return ""
  }
}
// 화면을 먼저 띄운 다음(불러오는 중) 내역을 읽어 채웁니다. 어느 단계든 끝없이 기다리지 않습니다.
// 띄운 뒤에는 정말 화면에 보이는지 확인하고, 보이지 않으면 다시 띄웁니다.
async function runApp(extra) {
  const t0 = Date.now()
  const perf = { cloud: Store.cloud ? 1 : 0, html: 0 }
  const page = UI_HTML.replace('"__VER__"', () => JSON.stringify(VERSION))
  trail("화면을 만드는 중")
  const wv = new WebView()
  let ready = false
  const make = () => Promise.resolve().then(() => wv.loadHTML(page)).then(() => { ready = true; perf.html = Date.now() - t0 }, (e) => { trail("화면 만들기 오류: " + (e && e.message ? e.message : e)) })
  let making = make()
  // 스크립터블이 자기 화면을 여는 동안(누른 직후)에 우리 화면을 띄우면 뜨지 않고 까맣게 남는 일이 있어, 시작하고 1초가 지난 뒤에 띄웁니다
  await Promise.all([Promise.race([making, pause(3000)]), pause(Math.max(1, 1000 - (Date.now() - TRAIL.t0)))])
  trail(ready ? "화면 준비됨" : "화면 준비가 늦어 먼저 띄움")
  let open = true, shows = 0, end
  const closed = new Promise((res) => { end = res })
  const show = () => {
    const mine = ++shows, t = Date.now()
    trail(mine === 1 ? "화면을 띄움" : "화면을 다시 띄움 · " + mine + "번째")
    Promise.resolve().then(() => wv.present(true)).then(() => "", (e) => String(e && e.message ? e.message : e)).then(async (err) => {
      if (err) trail("띄우기 오류: " + err)
      if (mine !== shows || !open) return
      // 띄우기가 끝났다는 것은 보통 사람이 닫았다는 뜻입니다. 하지만 한 번도 보이지 않은 채 곧바로 끝났다면 띄우지 못한 것입니다.
      if (!TRAIL.visible && Date.now() - t < 1200) {
        trail("띄우자마자 끝남")
        if (mine < 3) { await pause(800); if (mine === shows && open) show(); return }
        await explain("가계부 화면을 띄우지 못했어요")
      }
      open = false
      end()
    })
  }
  show()
  // 보이지 않는 화면은 아이폰이 준비를 미루는 일이 있어, 띄운 뒤에 조금 더 기다리고 그래도 안 되면 한 번 다시 만듭니다
  if (!ready) await Promise.race([making, pause(6000), closed])
  if (!ready && open) { trail("화면을 다시 만드는 중"); making = make(); await Promise.race([making, closed]); if (ready) trail("다시 만들어 준비됨") }
  const tell = async (fn, arg, ms) => {
    try { return await Promise.race([Promise.resolve().then(() => wv.evaluateJavaScript("window." + fn + "&&window." + fn + "(" + arg + ")", false)), pause(ms)]) } catch (e) { return null }
  }
  const probe = async () => { try { const p = JSON.parse(await tell("__probe", "", 2000)); return p && typeof p === "object" ? p : null } catch (e) { return null } }
  const seen = (p) => (p ? p.vis + " · " + p.w + "×" + p.h + " · 그림 " + p.raf + "장" : "대답 없음")
  const bye = async () => {
    TRAIL.done = true
    await tell("__bye", "", 1500)
  }
  if (!ready) { await bye(); return }
  let data = null, booted
  const boot = new Promise((res) => { booted = res })
  // 띄운 화면이 정말 보이는지 확인합니다. 보이지 않으면 다시 띄우고, 끝내 안 되면 이유를 알려 줍니다.
  const guard = async () => {
    for (const ms of [1300, 1700, 2500]) {
      await Promise.race([pause(ms), closed])
      if (!open) return
      const p = await probe()
      if (!open) return
      if (p && p.vis === "visible" && p.h > 0) { TRAIL.visible = true; trail("화면이 보임 · " + seen(p)); break }
      trail("화면이 안 보임 · " + seen(p))
      if (p && shows < 3) show()
    }
    if (!open) return
    if (!TRAIL.visible) { await explain("가계부 화면을 띄우지 못했어요"); return }
    // 눈으로도 잘 보이는지 한 번만 물어봅니다 (화면은 떴다고 나오는데 까맣게만 보이는 경우를 가려내려고)
    if (!(await boot) || !open || !data || data.set.look === LOOK) return
    await Promise.race([pause(Math.max(1, 6000 - (Date.now() - TRAIL.t0))), closed])
    if (!open || TRAIL.alerting) return
    TRAIL.alerting = true
    let pick = 0
    try {
      const a = new Alert()
      a.title = "가계부 화면이 잘 보이나요?"
      a.message = "화면이 까맣게만 보이던 문제를 고친 뒤라 한 번만 여쭤봐요."
      a.addAction("잘 보여요")
      a.addAction("까맣게 보여요")
      pick = await a.present()
    } catch (e) {}
    TRAIL.alerting = false
    if (pick === 0) { await tell("__look", "", 2000); return }
    trail("까맣게 보인다고 답함")
    if (open && shows < 4) { show(); await Promise.race([pause(1500), closed]) }
    trail("다시 띄운 뒤 · " + seen(await probe()))
    await explain("화면이 까맣게 보이는 문제")
  }
  guard()
  try {
    const hello = await tell("__stage", JSON.stringify("내역 파일을 찾는 중"), 4000)
    if (hello === "timeout") trail("화면이 대답하지 않음")
    else { TRAIL.alive = true; trail("화면이 대답함") }
    Store.stage = (text) => { trail(text); return tell("__stage", JSON.stringify(text), 1500) }
    const t1 = Date.now()
    data = await Store.load()
    Store.stage = null
    trail("내역 읽음")
    perf.load = Date.now() - t1
    perf.wait = Store.waited
    if (extra && extra.sheet) await within(clearAsk(extra.sheet), 3000)
    const again = reread(data)
    if (again) { Store.save(data); extra = Object.assign({}, extra); if (!extra.toast) extra.toast = "놓친 알림 " + again + "건을 다시 읽어 적었어요" }
    const view = viewState(data, Object.assign({}, extra, { perf }))
    perf.total = Date.now() - t0
    const sent = await tell("__boot", safeJSON(view), 20000)
    if (sent === "timeout") { trail("화면이 내역을 받지 못함"); TRAIL.alive = false } else { trail("화면에 채움"); TRAIL.alive = true }
    booted(true)
  } catch (e) {
    Store.stage = null
    booted(false)
    trail("오류: " + (e && e.message ? e.message : e))
    await tell("__fail", JSON.stringify(String(e && e.message ? e.message : e)), 3000)
    await closed
    await bye()
    return
  }
  const pump = async () => {
    while (open) {
      let raw
      try { raw = await wv.evaluateJavaScript("window.__pump()", true) } catch (e) { break }
      if (!open) break
      let msg = null
      try { msg = JSON.parse(raw) } catch (e) { continue }
      if (!msg) continue
      // '잘 보여요' 라고 답한 것을 적어 둡니다 (화면은 다시 그리지 않습니다)
      if (msg.type === "look") { try { data = await Store.load(); data.set.look = LOOK; Store.save(data) } catch (e) {} continue }
      let toast = ""
      try { data = await Store.load(); toast = (await handleUI(data, msg)) || "" } catch (e) { toast = "오류: " + (e && e.message ? e.message : e) }
      try { await wv.evaluateJavaScript("window.__setData(" + safeJSON(viewState(data, { toast })) + ")", false) } catch (e) {}
    }
  }
  pump()
  await closed
  // 닫은 뒤 정리: 화면 쪽에서 기다리던 것을 끝내고 움직이는 그림을 멈춥니다. 뒷정리도 끝없이 기다리지 않습니다.
  await bye()
  await within(Store.load().then((d) => scheduleReminders(d, Date.now())), 6000)
}

// ---------- 실행 ----------
function inputText() {
  const parts = []
  try { for (const s of args.plainTexts || []) parts.push(String(s)) } catch (e) {}
  const sp = args.shortcutParameter
  if (typeof sp === "string" || typeof sp === "number") parts.push(String(sp))
  else if (Array.isArray(sp)) for (const s of sp) parts.push(typeof s === "string" ? s : JSON.stringify(s))
  else if (sp && typeof sp === "object") for (const k of Object.keys(sp)) parts.push(String(sp[k]))
  const seen = {}
  return parts.map((x) => x.trim()).filter((x) => x && !seen[x] && (seen[x] = 1)).join("\n").trim()
}
async function main() {
  const now = Date.now()
  const q = args.queryParameters || {}
  const text = inputText()
  trail("시작 · 앱 " + (config.runsInApp ? "O" : "X") + " · 단축어 " + (config.runsWithSiri ? "O" : "X") + " · 위젯 " + (config.runsInWidget ? "O" : "X") + " · 입력 " + (text ? text.length + "자" : "없음") + (q.act ? " · " + q.act : ""))
  if (config.runsInApp) watch()
  Store.init()
  trail("저장 위치: " + (Store.cloud ? "아이클라우드" : "아이폰"))

  if (config.runsInWidget) {
    let data
    try { data = await Store.load() } catch (e) { data = defaultData() }
    Script.setWidget(buildWidget(data, config.widgetFamily || "medium", now))
    return
  }

  if (q.act === "setcat" && q.id) {
    const data = await Store.load()
    const toast = await handleUI(data, { type: "setcat", id: q.id, cat: q.cat || "" })
    const t = data.tx.find((x) => x.id === q.id)
    return runApp({ toast, tab: "home", space: t && t.biz ? "b" : "p", sheet: t && t.biz && t.cat === BUY ? t.id : "" })
  }
  if ((q.act === "sheet" || q.act === "pick") && q.id) return runApp({ sheet: q.id })
  if (q.act === "update") { const r = await selfUpdate(); return runApp({ toast: r, tab: "set" }) }

  // 예전(1.0) '앱을 열 때 잔소리' 자동화가 남아 있어도 아무 일 없이 지나가게 합니다. (그 자동화는 지워도 됩니다)
  if (/^nag(check|show)(\s|$)/i.test(text)) { Script.setShortcutOutput("SKIP"); return }

  // 단축어 두 번째 동작: 방금 기록한 결제를 화면 아래 시트로 보여 줍니다.
  if (/^\s*sheet\s*$/i.test(text)) {
    const data = await Store.load()
    const last = data.tx.filter((t) => now - t.ts < 15 * MIN && now >= t.ts).sort((a, b) => b.ts - a.ts)[0]
    if (config.runsInApp) return runApp(last ? { sheet: last.id } : {})
    Script.setShortcutOutput(last ? last.id : "")
    return
  }

  if (text) {
    let data
    try { data = await Store.load() } catch (e) { Store.stash(text, now); Script.setShortcutOutput("보관: 나중에 반영"); if (config.runsInApp) return runApp({}); return }
    // 앱 안에서 열렸는데 이미 기록한 알림 글이 또 들어온 경우(지난 알림이 남아서 다시 넘어온 것)에는 또 적지 않고 화면만 엽니다
    if (config.runsInApp && data.log.some((l) => l.raw === tidy(text).slice(0, 300) && now - l.ts < 12 * 60 * MIN)) { trail("이미 기록한 알림이 다시 들어옴"); return runApp({}) }
    const r = ingest(data, text, now)
    Store.save(data)
    // 앱 안에서 열렸으면 거래가 아니어도 화면을 띄웁니다 (아무것도 안 뜨고 끝나는 일이 없게)
    if (config.runsInApp) { await within(scheduleReminders(data, now), 6000); return runApp(r.tx ? { sheet: r.tx.id } : { toast: r.msg }) }
    if (r.tx) await within(notifyTx(data, r.tx, now, 6), 6000)
    await within(scheduleReminders(data, now), 6000)
    Script.setShortcutOutput((r.tx ? "SHEET " : "") + r.msg)
    return
  }

  if (config.runsInApp) return runApp({})

  const data = await Store.load()
  // 단축어가 내용 없이 실행한 경우도 기록에 남겨, 연결이 어디서 막혔는지 알 수 있게 합니다.
  const EMPTY = "빈 입력: 단축어가 알림 내용을 넘기지 않았어요"
  if (!(data.log[0] && data.log[0].r === EMPTY && now - data.log[0].ts < MIN)) {
    data.log.unshift({ ts: now, raw: "", r: EMPTY }); data.log.length = Math.min(data.log.length, 40); Store.save(data)
  }
  const today = spendOnDay(data, dayKey(now))
  Script.setShortcutOutput("오늘 지출 " + won(sumAmt(today)) + "원 (" + today.length + "건)")
}

// ---------- 화면 HTML 과 그림 (src/ 에서 생성) ----------
const UI_HTML = [
  "<!doctype html>",
  "<html lang=\"ko\" data-theme=\"dark\">",
  "<head>",
  "<meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover\">",
  "<title>가계부</title>",
  "<style>",
  "@font-face{font-family:Unb;src:url(data:font/woff2;base64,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) format(\"woff2\");font-weight:500 800;font-display:block}",
  ":root{--kr:'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',system-ui,sans-serif;--num:Unb,'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',sans-serif;",
  "--holo:linear-gradient(120deg,#B49BFF 0%,#FF9EDD 22%,#FFD38A 44%,#8FF5D8 66%,#8FC2FF 84%,#B49BFF 100%);--kb:0px}",
  "[data-theme=dark]{--bg:#08080D;--panel:#14141C;--raise:#22222F;--sheet:#1A1A25;--ink:#F5F4FA;--sub:#A9A7BB;--accent:#B3A1FF;--dock:#F5F4FA;--dockidle:#5E5B73;--dockon:#100E1E;--dockonink:#FFFFFF;--btn:#F5F4FA;--btnink:#100E1E;--bar:#8F78FF;--track:#262633;--hbtn:#22222F;--field:#22222F;--warn:#FF8FD6;--good:#5CF2D0;--aura:.62;--aura2:.34;--sp2:#FFB8E6;--sp3:#FFE0A8;--shadow:0 -18px 50px rgba(0,0,0,.5);",
  "--floor:radial-gradient(closest-side,rgba(201,184,255,.8),rgba(255,184,230,.35) 55%,rgba(184,255,233,0) 100%)}",
  "[data-theme=light]{--bg:#EEEDF4;--panel:#FFFFFF;--raise:#F0EFF6;--sheet:#FFFFFF;--ink:#100E1E;--sub:#5E5B73;--accent:#5B3DF5;--dock:#100E1E;--dockidle:#A9A7BB;--dockon:#FFFFFF;--dockonink:#100E1E;--btn:#100E1E;--btnink:#FFFFFF;--bar:#5B3DF5;--track:#E6E5EE;--hbtn:#FFFFFF;--field:#F0EFF6;--warn:#B8127F;--good:#0B7A5C;--aura:.95;--aura2:.8;--sp2:#FF6FC8;--sp3:#F2A029;--shadow:0 -18px 50px rgba(16,14,30,.22);",
  "--floor:radial-gradient(closest-side,rgba(16,14,30,.36),rgba(91,61,245,.14) 60%,rgba(16,14,30,0) 100%)}",
  "*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font-family:var(--kr);-webkit-text-size-adjust:100%;overscroll-behavior:none}",
  "button,input,textarea{font-family:inherit;color:inherit;font-size:inherit}",
  "button{border:none;background:none;padding:0;margin:0;cursor:pointer}",
  "h1,h2{margin:0}",
  ".n{font-family:var(--num)}.w{font-family:var(--kr);font-weight:800;margin-left:2px;font-size:.6em}",
  "#app{position:fixed;inset:0;overflow:hidden}",
  "#view{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch}",
  "#view.pad{padding-bottom:calc(120px + env(safe-area-inset-bottom))}",
  ".top{display:flex;align-items:center;justify-content:space-between;gap:8px;height:48px;padding:0 20px;margin-top:calc(10px + env(safe-area-inset-top))}",
  ".seg{display:flex;padding:4px;border-radius:22px;background:var(--hbtn);flex:none}",
  ".seg button{height:36px;padding:0 16px;border-radius:18px;color:var(--sub);font-size:14px;font-weight:800;white-space:nowrap}",
  ".seg button.on{background:var(--btn);color:var(--btnink)}",
  ".seg.sm{background:var(--field);border-radius:19px}.seg.sm button{height:30px;border-radius:15px;padding:0 13px;font-size:13px}",
  ".rb{width:44px;height:44px;border-radius:50%;background:var(--hbtn);display:flex;align-items:center;justify-content:center;flex:none;color:var(--ink)}",
  ".rb[disabled]{opacity:.35}",
  ".mnav{display:flex;align-items:center;gap:8px;height:48px;padding:0 20px;margin-top:8px}",
  ".mnav b{flex:1;text-align:center;font-size:18px;font-weight:800;letter-spacing:-.02em}",
  ".search{display:flex;align-items:center;gap:10px;height:46px;margin:10px 20px 0;padding:0 16px;border-radius:23px;background:var(--hbtn);color:var(--sub)}",
  ".search input{flex:1;min-width:0;height:44px;border:none;outline:none;background:transparent;color:var(--ink);font-size:16px;-webkit-appearance:none}",
  ".search input::placeholder,.fld::placeholder{color:var(--sub);opacity:.8}",
  "/* 카드가 떠 있는 무대 */",
  ".stage{position:relative;height:240px;display:flex;align-items:center;justify-content:center;padding-bottom:6px}",
  ".stage>i{position:absolute;display:block}",
  ".aura{left:50%;top:4px;width:330px;height:220px;margin-left:-165px;border-radius:50%;background:radial-gradient(closest-side,rgba(201,184,255,.95),rgba(255,184,230,.55) 48%,rgba(184,255,233,0) 100%);filter:blur(38px);opacity:var(--aura)}",
  ".aura2{left:50%;top:80px;width:210px;height:150px;margin-left:10px;border-radius:50%;background:radial-gradient(closest-side,rgba(143,245,216,.85),rgba(143,194,255,.45) 50%,rgba(143,194,255,0) 100%);filter:blur(40px);opacity:var(--aura2)}",
  ".floor{left:50%;bottom:0;width:230px;height:24px;margin-left:-115px;border-radius:50%;background:var(--floor);filter:blur(7px);animation:floor 9s linear infinite}",
  ".tw{position:absolute;animation:tw 1.6s ease-in-out infinite alternate}",
  ".eyes{position:absolute;left:24px;top:0;animation:bob 3.2s ease-in-out infinite alternate}",
  ".mn{overflow:visible;flex:none;display:block}.mn.glow{filter:drop-shadow(0 0 7px rgba(170,255,120,.45))}",
  ".blink{animation:blink 4.6s infinite;transform-origin:50% 60%}",
  ".card3{position:relative;width:280px;height:176px;perspective:900px;flex:none;margin-top:26px;animation:bob 3.2s ease-in-out infinite alternate}",
  ".tilt{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(16deg) rotateZ(-10deg)}",
  ".spin{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateY(-30deg);animation:spin 9s linear infinite}",
  ".slab{position:absolute;display:block;inset:0;border-radius:18px;background:linear-gradient(90deg,#A894FF,#FF9BDD,#FFD38A,#8FF2D6,#9CC6FF)}",
  ".face{position:absolute;inset:0;border-radius:18px;overflow:hidden;-webkit-backface-visibility:hidden;backface-visibility:hidden}",
  ".face i{position:absolute;display:block}",
  ".front{transform:translateZ(3px);color:#17142E}",
  ".back{transform:rotateY(180deg) translateZ(3px);background:#17142E;color:#F5F4FA}",
  ".foil{background:var(--holo);background-size:260% 260%;animation:foil 4.5s ease-in-out infinite alternate}",
  ".fill{inset:0}",
  ".groove{inset:0;background:repeating-linear-gradient(118deg,rgba(255,255,255,.2) 0,rgba(255,255,255,.2) 1px,rgba(255,255,255,0) 1px,rgba(255,255,255,0) 8px)}",
  ".glr{inset:0;background:linear-gradient(105deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.9) 50%,rgba(255,255,255,0) 62%);background-size:300% 100%;animation:glare 4.5s linear infinite}",
  ".bizc{color:#F5F4FA}.bizc .fbg{inset:0;background:#14122B}.bizc .stripe{left:-20%;right:-20%;top:66px;height:26px;transform:rotate(-12deg)}",
  ".bizc .groove{opacity:.25}.bizc .glr{opacity:.3}",
  ".cname{position:absolute;left:18px;top:15px;font-size:17px;font-weight:800;letter-spacing:-.02em}",
  ".cwave{position:absolute;right:18px;top:16px}",
  ".chipg{left:18px;top:56px;width:40px;height:30px;border-radius:7px;background:linear-gradient(135deg,#FFF3C4,#E2BE62);box-shadow:inset 0 0 0 1px rgba(23,20,46,.28)}",
  ".chl{top:56px;width:1px;height:30px;background:rgba(23,20,46,.28)}",
  ".camt{position:absolute;left:18px;bottom:15px;display:flex;flex-direction:column;gap:3px}",
  ".camt span{font-size:11px;font-weight:700;opacity:.8}.camt b{font-weight:700;letter-spacing:.02em;line-height:1}.camt .w{font-size:13px;opacity:1}",
  ".cexp{position:absolute;right:18px;bottom:16px;font-size:11px;font-weight:500;opacity:.75}",
  ".edge{inset:0;border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 1px rgba(255,255,255,.45)}",
  ".bizc .edge,.edge2{inset:0;border-radius:18px;box-shadow:inset 0 0 0 1px rgba(201,184,255,.45)}",
  ".mag{left:0;right:0;top:22px;height:34px;background:#05040B}",
  ".sig{position:absolute;left:18px;right:74px;top:76px;height:34px;border-radius:6px;background:#ECEAF8;color:#17142E;display:flex;align-items:center;padding:0 12px;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden}",
  ".holo{right:18px;top:74px;width:40px;height:38px;border-radius:9px}",
  ".cb1{position:absolute;left:18px;bottom:16px;font-size:11px;font-weight:600;color:#B9B6D4}",
  "@keyframes spin{from{transform:rotateY(0)}to{transform:rotateY(360deg)}}",
  "@keyframes bob{from{transform:translateY(-5px)}to{transform:translateY(7px)}}",
  "@keyframes foil{from{background-position:0% 50%}to{background-position:100% 50%}}",
  "@keyframes glare{from{background-position:130% 0}to{background-position:-30% 0}}",
  "@keyframes floor{0%,50%,100%{transform:scaleX(1);opacity:.95}25%,75%{transform:scaleX(.2);opacity:.5}}",
  "@keyframes tw{from{transform:scale(.35);opacity:.2}to{transform:scale(1);opacity:1}}",
  "@keyframes blink{0%,91%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}",
  ".hero{display:flex;flex-direction:column;align-items:center;gap:7px;margin-top:6px;padding:0 16px;text-align:center}",
  ".hero .l{font-size:14px;font-weight:700;color:var(--sub)}",
  ".hero h1{font-family:var(--num);font-weight:800;letter-spacing:-.02em;line-height:1;white-space:nowrap}",
  ".hero h1 .w{font-size:24px}",
  ".hero .s{font-size:14px;color:var(--sub)}",
  ".sayrow{display:flex;justify-content:center;margin-top:14px;padding:0 16px}",
  ".say{display:flex;align-items:center;gap:9px;min-height:38px;padding:4px 16px 4px 12px;border-radius:19px;background:var(--hbtn);font-size:13px;font-weight:700;text-align:left}",
  ".say.act{background:var(--btn);color:var(--btnink);padding:0 18px;font-weight:800;min-height:44px;border-radius:22px}",
  ".up{color:var(--good);margin:0 4px;white-space:nowrap}.dn{color:var(--warn);margin:0 4px;white-space:nowrap}",
  ".panel{margin-top:22px;padding:18px 20px calc(120px + env(safe-area-inset-bottom));border-radius:32px 32px 0 0;background:var(--panel);min-height:48vh}",
  ".sec{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:30px;padding:0 4px;margin-top:16px}",
  ".sec:first-child{margin-top:0}",
  ".sec h2{font-size:16px;font-weight:800}.sec>span{font-size:13px;color:var(--sub);white-space:nowrap}",
  ".bud{display:flex;flex-direction:column;gap:10px;padding:4px 4px 2px;width:100%;text-align:left}",
  ".bud>span{display:flex;align-items:baseline;justify-content:space-between}",
  ".bud b{font-size:15px;font-weight:800}.bud em{font-style:normal;font-size:13px;color:var(--sub)}.bud em .n{font-weight:700;color:var(--ink);font-size:12px}",
  ".bar{display:block;height:8px;border-radius:4px;background:var(--track);overflow:hidden}.bar i{display:block;height:8px;border-radius:4px;background:var(--bar)}.bar i.over{background:var(--warn)}",
  ".row{display:flex;align-items:center;gap:12px;min-height:56px;width:100%;text-align:left;padding:4px 0}",
  ".chip{width:40px;height:40px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex:none}",
  ".chip.md{width:36px;height:36px;border-radius:12px}.chip.sm{width:32px;height:32px;border-radius:11px}.chip.lg{width:52px;height:52px;border-radius:18px}",
  ".rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}",
  ".rt b{font-size:15px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rt span{font-size:12px;line-height:1.25;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rt .un{color:var(--warn);font-weight:700}",
  ".ra{font-family:var(--num);font-size:14px;font-weight:700;flex:none;white-space:nowrap}.ra .w{font-size:12px}",
  ".ra.plus{color:var(--good)}.cx b,.cx .ra{text-decoration:line-through;opacity:.55}",
  ".more{display:block;width:100%;height:44px;font-size:13px;font-weight:800;color:var(--accent);text-align:left;padding:0 4px}",
  "#dock:empty{display:none}",
  ".boot{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 34px 80px;text-align:center;color:var(--sub);font-size:14px;line-height:1.55}",
  ".boot b{color:var(--ink);font-size:18px;font-weight:800;margin-top:14px}.boot #boot-h{font-size:12.5px;min-height:40px}.boot .ver{font-size:11.5px;opacity:.6}",
  ".empty{display:flex;flex-direction:column;align-items:center;gap:14px;padding:30px 10px 10px;color:var(--sub);font-size:14px;text-align:center;line-height:1.55}",
  ".tiles{display:flex;gap:12px;margin:12px 20px 0;padding:18px;border-radius:26px;background:var(--panel)}",
  ".tiles div{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}",
  ".tiles span{font-size:12px;font-weight:700;color:var(--sub)}.tiles b{font-family:var(--num);font-size:12.5px;font-weight:800;letter-spacing:-.03em;line-height:1;white-space:nowrap}",
  ".good{color:var(--good)}.warn{color:var(--warn)}",
  ".cat{display:flex;flex-direction:column;gap:8px;padding:8px 0;width:100%;text-align:left}",
  ".cat>span:first-child{display:flex;align-items:center;gap:10px}",
  ".pay{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;text-align:left;padding:0 4px}",
  ".pay b{flex:1;font-size:15px;font-weight:700}.pay i{width:38px;text-align:right;font-size:12px;color:var(--sub);font-style:normal}",
  ".cal{margin:12px 20px 0;padding:14px 10px 10px;border-radius:26px;background:var(--panel)}",
  ".cal .g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center}",
  ".cal .h{font-size:12px;font-weight:700;color:var(--sub);padding-bottom:8px}",
  ".cal button{height:48px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}",
  ".cal button b{font-size:14px;font-weight:700;line-height:1}.cal button span{font-family:var(--num);font-size:9px;font-weight:500;line-height:1;height:9px;color:var(--accent);white-space:nowrap}",
  ".cal button.fu b{color:var(--sub)}.cal button.on{background:var(--btn)}.cal button.on b,.cal button.on span{color:var(--btnink)}",
  ".ledger{width:100%;border-collapse:separate;border-spacing:0;margin-top:10px}",
  ".ledger th,.ledger td{padding:13px 6px;text-align:right;border-bottom:1px solid var(--track);font-family:var(--num);font-size:12px;font-weight:700;white-space:nowrap}",
  ".ledger thead th{padding:0 6px 10px;font-family:var(--kr);font-weight:700;color:var(--sub)}",
  ".ledger th:first-child{text-align:left}.ledger tbody th{font-family:var(--kr);font-size:15px;white-space:normal}",
  ".box{margin:12px 20px 0;padding:18px 18px 16px;border-radius:26px;background:var(--panel);display:flex;flex-direction:column;gap:12px}",
  ".box h2{font-size:16px;font-weight:800}",
  ".line{display:flex;align-items:center;gap:10px;min-height:44px}",
  ".line>b{flex:1;min-width:0;font-size:15px;font-weight:700}.line>span{font-size:14px;color:var(--sub)}",
  ".line small{display:block;font-size:12px;font-weight:400;color:var(--sub);margin-top:3px}",
  ".fld{height:44px;padding:0 12px;border-radius:12px;border:none;outline:none;background:var(--field);color:var(--ink);font-size:16px;font-weight:700;min-width:0;width:100%;-webkit-appearance:none}",
  ".fld.num{font-family:var(--num);font-size:16px;text-align:right;letter-spacing:-.03em}",
  ".fld.mini{width:168px;flex:none;height:40px}",
  "textarea.fld{height:110px;padding:12px;font-weight:400;resize:none}",
  ".note{font-size:12px;line-height:1.55;color:var(--sub)}",
  ".b{flex:1;min-width:0;height:46px;padding:0 12px;border-radius:14px;background:var(--field);color:var(--ink);font-size:14px;font-weight:800;white-space:nowrap}",
  ".b.p{background:var(--btn);color:var(--btnink)}.b.big{height:50px;border-radius:16px;font-size:15px}.b.dng{color:var(--warn)}",
  ".btns{display:flex;gap:10px}",
  ".link{height:44px;padding:0 4px;color:var(--accent);font-size:14px;font-weight:800;align-self:flex-start}",
  ".tog{width:50px;height:30px;padding:3px;border-radius:15px;background:var(--track);display:flex;flex:none}",
  ".tog i{display:block;width:24px;height:24px;border-radius:50%;background:#FFF;transition:transform .2s}.tog.on{background:var(--bar)}.tog.on i{transform:translateX(20px)}",
  "/* 아래에서 올라오는 시트 */",
  "#dim{position:fixed;inset:0;z-index:20;background:rgba(4,4,10,.5);opacity:0;pointer-events:none;transition:opacity .3s}",
  "#dim.on{opacity:1;pointer-events:auto}",
  "#peek{position:fixed;left:50%;margin-left:-84px;bottom:0;z-index:21;pointer-events:none;opacity:0;transform:translateY(70%);transition:none}",
  "#peek.on{opacity:1;transform:none;transition:transform .5s cubic-bezier(.2,.85,.25,1) .32s,opacity .2s .32s}",
  "#sheet{position:fixed;left:0;right:0;bottom:var(--kb);z-index:22;max-height:calc(90% - var(--kb));overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 20px calc(18px + env(safe-area-inset-bottom));border-radius:30px 30px 0 0;background:var(--sheet);box-shadow:var(--shadow);display:flex;flex-direction:column;transform:translateY(105%);visibility:hidden;transition:transform .45s cubic-bezier(.2,.85,.25,1),visibility 0s .45s}",
  "#sheet.on{transform:none;visibility:visible;transition:transform .45s cubic-bezier(.2,.85,.25,1)}",
  "#sheet{overscroll-behavior:none}",
  "#sheet>*{flex:none}",
  ".sx{position:absolute;top:8px;right:10px;background:var(--raise)}",
  ".logi i{font-style:normal;color:var(--sub)}",
  "#sheet .fld,#sheet .seg.sm,#sheet .b{background-color:var(--raise)}#sheet .b.p{background:var(--btn)}",
  ".grab{align-self:center;width:44px;height:5px;border-radius:3px;background:var(--holo)}",
  ".bubble{align-self:center;margin-top:14px;padding:8px 16px;border-radius:17px;background:var(--raise);font-size:14px;font-weight:800;text-align:center}",
  ".sh{display:flex;align-items:center;gap:12px;margin-top:14px}",
  ".sh .rt b{font-size:19px;font-weight:800;letter-spacing:-.02em}.sh .rt span{font-size:13px}",
  ".sh .ra{font-size:22px;font-weight:800}.sh .ra.long{font-size:17px}",
  ".q{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:16px}",
  ".q b{font-size:15px;font-weight:800}.q span{font-size:12px;color:var(--sub)}",
  ".chips{display:flex;gap:8px;margin:12px -20px 0;padding:0 20px;overflow-x:auto;scrollbar-width:none}",
  ".chips::-webkit-scrollbar{display:none}",
  ".chips.wrap{flex-wrap:wrap;margin:8px 0 0;padding:0;overflow:visible}",
  ".cc{flex:none;width:62px;height:76px;border-radius:18px;background:var(--raise);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;font-size:12px;font-weight:700;border:2px solid transparent;white-space:nowrap}",
  ".cc.on{border-color:var(--accent)}",
  ".st{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;min-height:36px}",
  ".st>span{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700}",
  ".st button{height:40px;padding:0 4px;color:var(--accent);font-size:13px;font-weight:800;white-space:nowrap}",
  ".items{display:flex;flex-direction:column;gap:8px;margin-top:10px}",
  ".items>div{display:flex;gap:8px}",
  ".items label{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}",
  ".items label span,.lab{font-size:11px;font-weight:700;color:var(--sub)}",
  ".items .q2{flex:none;width:70px}.items .a2{flex:none;width:122px}.items .fld{padding:0 10px}.items .num{font-size:16px}",
  ".form{display:flex;flex-direction:column;gap:6px;margin-top:14px}",
  ".form .lab{margin-top:8px}",
  ".stitle{font-size:17px;font-weight:800;margin-top:14px}",
  ".list2{display:flex;flex-direction:column}",
  ".list2>div{display:flex;align-items:center;gap:10px;min-height:48px;border-bottom:1px solid var(--track);font-size:14px}",
  ".list2 b{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".list2 span{color:var(--sub);font-size:13px;flex:none}",
  ".x{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--sub);flex:none}",
  ".dots{display:flex;flex-wrap:wrap;gap:8px}",
  ".dots button{width:40px;height:40px;border-radius:12px;background:var(--raise);display:flex;align-items:center;justify-content:center;border:2px solid transparent}",
  ".dots button.on{border-color:var(--accent)}",
  ".dots .cd{display:block;width:20px;height:20px;border-radius:50%}",
  ".logi{padding:10px 0;border-bottom:1px solid var(--track);font-size:12px;line-height:1.5;white-space:pre-wrap;word-break:break-all}",
  ".logi b{display:block;font-size:13px}.logi span{color:var(--sub)}",
  "ol.steps{margin:8px 0 0;padding-left:20px;font-size:14px;line-height:1.65}ol.steps li span{color:var(--sub);font-size:12.5px}",
  "ol.steps li{margin-bottom:6px}",
  "/* 탭 */",
  "#dock{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));z-index:10;width:288px;height:60px;margin-left:-144px;padding:0 8px;border-radius:30px;background:var(--dock);display:flex;align-items:center;justify-content:space-between;box-shadow:0 14px 34px rgba(0,0,0,.32)}",
  "#dock button{width:52px;height:44px;display:flex;align-items:center;justify-content:center;gap:6px;color:var(--dockidle);font-size:14px;font-weight:800;border-radius:22px;white-space:nowrap}",
  "#dock button.on{width:auto;padding:0 16px;background:var(--dockon);color:var(--dockonink)}",
  "#toast{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));z-index:30;transform:translate(-50%,-120px);max-width:86%;padding:12px 18px;border-radius:18px;background:var(--btn);color:var(--btnink);font-size:14px;font-weight:800;text-align:center;transition:transform .3s;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.3)}",
  "#toast.on{transform:translate(-50%,0)}",
  ".flow{display:block;width:100%;height:auto;touch-action:pan-y}",
  ".flow text{font-family:var(--kr)}",
  "@media (prefers-reduced-motion:reduce){.spin,.card3,.foil,.glr,.floor,.tw,.blink,.eyes{animation:none}#sheet,#sheet.on,#dim,#peek,#peek.on,#toast,.tog i{transition:none}}",
  "</style>",
  "</head>",
  "<body>",
  "<div id=\"app\">",
  "<main id=\"view\"></main>",
  "<nav id=\"dock\" aria-label=\"탭\"></nav>",
  "<div id=\"dim\" data-act=\"close\"></div>",
  "<div id=\"peek\" aria-hidden=\"true\"></div>",
  "<div id=\"sheet\" role=\"dialog\" aria-label=\"자세히\"></div>",
  "<div id=\"toast\" role=\"status\"></div>",
  "</div>",
  "<script>",
  "var D = /*__DATA__*/null;",
  "// 매눈: 눈만 보이는 캐릭터 그림. 화면(ui.html)과 위젯용 PNG(tools/maenun-png.js)가 같이 씁니다.",
  "// mood: watch 지켜봄 | glare 경고 | pleased 만족 | rest 쉼",
  "// line: 눈꺼풀·테두리 색 (화이트 모드용).  \"\" 이면 테두리 없이 빛나게 (다크 모드용)",
  "var MAENUN_SEQ = 0;",
  "function maenunSVG(mood, w, line, cls) {",
  "  var id = \"mn\" + (++MAENUN_SEQ);",
  "  var hot = mood === \"glare\";",
  "  var fill = 'fill=\"url(#' + id + ')\"';",
  "  var ol = line ? ' stroke=\"' + line + '\" stroke-width=\"2.5\" stroke-linejoin=\"round\"' : \"\";",
  "  var lid = function (d, sw) { return line ? '<path d=\"' + d + '\" fill=\"none\" stroke=\"' + line + '\" stroke-width=\"' + sw + '\" stroke-linecap=\"round\"></path>' : \"\"; };",
  "  var pupil = function (cx, cy, rx, ry, hx, hy, hr) { return '<ellipse cx=\"' + cx + '\" cy=\"' + cy + '\" rx=\"' + rx + '\" ry=\"' + ry + '\" fill=\"#0B0A14\"></ellipse><circle cx=\"' + hx + '\" cy=\"' + hy + '\" r=\"' + hr + '\" fill=\"#FFFFFF\"></circle>'; };",
  "  var shapes = {",
  "    watch: '<path d=\"M8 14L52 26Q50 46 30 46Q10 44 8 14Z\" ' + fill + ol + '></path>' + pupil(34, 33, 4.5, 9, 31, 28, 2) + lid(\"M5 10L55 24\", 5),",
  "    glare: '<path d=\"M8 21L52 31Q50 45 32 45Q14 44 8 21Z\" ' + fill + ol + '></path>' + pupil(35, 36, 3.5, 6.5, 33, 32.5, 1.6) + lid(\"M4 15L56 29\", 6),",
  "    pleased: '<path d=\"M8 15L52 26Q53 37 46 40Q30 27 14 38Q8 30 8 15Z\" ' + fill + ol + '></path>' + pupil(33, 27.5, 4, 5.5, 31, 24.5, 1.7) + lid(\"M5 11L55 24\", 5),",
  "    rest: (line ? '<path d=\"M9 30L52 35\" fill=\"none\" stroke=\"' + line + '\" stroke-width=\"10\" stroke-linecap=\"round\"></path>' : \"\") + '<path d=\"M9 30L52 35\" fill=\"none\" stroke=\"url(#' + id + ')\" stroke-width=\"5.5\" stroke-linecap=\"round\"></path>'",
  "  };",
  "  var one = shapes[mood] || shapes.watch;",
  "  return '<svg class=\"mn' + (line ? \"\" : \" glow\") + (cls ? \" \" + cls : \"\") + '\" aria-hidden=\"true\" width=\"' + w + '\" height=\"' + Math.round(w * 56 / 120) + '\" viewBox=\"0 0 120 56\">' +",
  "    '<defs><linearGradient id=\"' + id + '\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"' + (hot ? \"#FF5C8A\" : \"#C8FF4D\") + '\"></stop><stop offset=\"1\" stop-color=\"' + (hot ? \"#FFB45C\" : \"#5EE6FF\") + '\"></stop></linearGradient></defs>' +",
  "    '<g>' + one + '</g><g transform=\"translate(120,0) scale(-1,1)\">' + one + '</g></svg>';",
  "}",
  "",
  "",
  "// ---------- 스크립트(가계부 본체)와 주고받기 ----------",
  "window.__q = []; window.__waiting = false;",
  "window.__pump = function(){ if (window.__q.length) completion(window.__q.shift()); else window.__waiting = true; };",
  "function send(msg){ var s = JSON.stringify(msg); if (window.__waiting){ window.__waiting = false; completion(s); } else window.__q.push(s); }",
  "window.__setData = function(d){ if (!D) return 0; grabEdit(); grabPay(); D = d; if (d.toast) toast(d.toast); render(); return 1; };",
  "// 다른 앱에 갔다 돌아오면(그 사이 알림으로 내역이 적혔을 수 있으니) 최신 내용으로 다시 그립니다.",
  "document.addEventListener(\"visibilitychange\", function(){ if (D && !document.hidden) send({ type: \"refresh\" }); });",
  "",
  "// ---------- 도구 ----------",
  "var DAY = 86400000, WD = [\"일\",\"월\",\"화\",\"수\",\"목\",\"금\",\"토\"];",
  "var $ = function(id){ return document.getElementById(id); };",
  "var esc = function(s){ return String(s === undefined || s === null ? \"\" : s).replace(/&/g,\"&amp;\").replace(/</g,\"&lt;\").replace(/>/g,\"&gt;\").replace(/\"/g,\"&quot;\"); };",
  "var pad2 = function(n){ return String(n).padStart(2,\"0\"); };",
  "var won = function(n){ var v = Math.round(Number(n) || 0); return (v < 0 ? \"-\" : \"\") + String(Math.abs(v)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, \",\"); };",
  "var W = function(n, sign){ return (sign || \"\") + won(n) + '<span class=\"w\">원</span>'; };",
  "var dayKey = function(ts){ var d = new Date(ts); return d.getFullYear() + \"-\" + pad2(d.getMonth()+1) + \"-\" + pad2(d.getDate()); };",
  "var monthKey = function(ts){ return dayKey(ts).slice(0,7); };",
  "var hhmm = function(ts){ var d = new Date(ts); return pad2(d.getHours()) + \":\" + pad2(d.getMinutes()); };",
  "var md = function(ts){ var d = new Date(ts); return (d.getMonth()+1) + \".\" + d.getDate(); };",
  "var norm = function(s){ return String(s || \"\").toLowerCase().replace(/\\(주\\)|주식회사|㈜/g,\"\").replace(/[\\s\\-_.,()（）\\[\\]·*'\"]/g,\"\"); };",
  "var num = function(v){ return Math.max(0, Math.round(Number(String(v === undefined || v === null ? \"\" : v).replace(/[^\\d]/g,\"\")) || 0)); };",
  "var short = function(v){ var a = Math.abs(v); return a >= 10000 ? (Math.round(a / 1000) / 10) + \"만\" : won(a); };",
  "var man = function(v){ return Math.abs(v) >= 10000 ? won(Math.round(v / 10000)) + \"만\" : won(v); };",
  "var sum = function(l){ return l.reduce(function(s,t){ return s + t.amt; }, 0); };",
  "var ro = function(word){ var c = String(word).charCodeAt(String(word).length - 1) - 0xAC00; if (c < 0 || c > 11171) return \"(으)로\"; var j = c % 28; return j === 0 || j === 8 ? \"로\" : \"으로\"; };",
  "var ph = function(p){ return \"animation-delay:-\" + ((performance.now() / 1000) % p).toFixed(2) + \"s\"; };",
  "var isDark = function(){ return document.documentElement.dataset.theme === \"dark\"; };",
  "var hexa = function(h, a){ var n = parseInt(h.slice(1), 16); return \"rgba(\" + (n >> 16) + \",\" + ((n >> 8) & 255) + \",\" + (n & 255) + \",\" + a + \")\"; };",
  "var colorOf = function(key){ var c = D.colors[key] || D.colors.gray; return c[isDark() ? 1 : 0]; };",
  "var eyes = function(mood, w, cls){ return maenunSVG(mood, w, isDark() ? \"\" : \"#100E1E\", cls); };",
  "",
  "var P = function(d){ return '<path d=\"' + d + '\"></path>'; };",
  "var IC = {",
  "  bowl: P(\"M4 11h16a8 8 0 0 1-16 0Z\") + P(\"M9 4v3M12 3v4M15 4v3\"),",
  "  cup: P(\"M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z\") + P(\"M16 11h1.5a2 2 0 0 1 0 4H16\") + P(\"M8.5 3.5v2M12 3.5v2\"),",
  "  bag: P(\"M5 8h14l-1 12H6L5 8Z\") + P(\"M9 8V7a3 3 0 0 1 6 0v1\"),",
  "  heart: P(\"M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z\"),",
  "  bus: '<rect x=\"5\" y=\"4\" width=\"14\" height=\"13\" rx=\"3\"></rect>' + P(\"M5 11h14M8 20v-3M16 20v-3\"),",
  "  cart: P(\"M3 5h2.5l2 10h10l2-7H7\") + '<circle cx=\"9\" cy=\"19\" r=\"1.4\"></circle><circle cx=\"16.5\" cy=\"19\" r=\"1.4\"></circle>',",
  "  home: P(\"M4 11l8-7 8 7\") + P(\"M6 10v9h12v-9\") + P(\"M10 19v-5h4v5\"),",
  "  play: '<rect x=\"3\" y=\"5\" width=\"18\" height=\"13\" rx=\"3\"></rect>' + P(\"M10 9l5 2.5-5 2.5V9Z\"),",
  "  plus: '<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"4\"></rect>' + P(\"M12 8v8M8 12h8\"),",
  "  ticket: P(\"M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z\") + P(\"M14 7v10\"),",
  "  dots: '<circle cx=\"6\" cy=\"12\" r=\"0.9\"></circle><circle cx=\"12\" cy=\"12\" r=\"0.9\"></circle><circle cx=\"18\" cy=\"12\" r=\"0.9\"></circle>',",
  "  box: P(\"M4 8l8-4 8 4v8l-8 4-8-4V8Z\") + P(\"M4 8l8 4 8-4M12 12v8\"),",
  "  gift: '<rect x=\"4\" y=\"9\" width=\"16\" height=\"11\" rx=\"2\"></rect>' + P(\"M3 9h18M12 9v11\") + P(\"M12 9C10 5 6.5 6 7.5 9M12 9c2-4 5.5-3 4.5 0\"),",
  "  mega: P(\"M5 10v4h3l8 4V6l-8 4H5Z\") + P(\"M19 10.5a2.5 2.5 0 0 1 0 3\"),",
  "  truck: '<rect x=\"3\" y=\"7\" width=\"10\" height=\"9\" rx=\"1.5\"></rect>' + P(\"M13 10h4l3 3v3h-7\") + '<circle cx=\"7\" cy=\"17.5\" r=\"1.6\"></circle><circle cx=\"16.5\" cy=\"17.5\" r=\"1.6\"></circle>',",
  "  coin: '<circle cx=\"12\" cy=\"12\" r=\"8\"></circle>' + P(\"M8.5 9.5l1.5 5 2-4 2 4 1.5-5M8 12h8\"),",
  "  tag: P(\"M4 5h7l9 9-7 7-9-9V5Z\") + '<circle cx=\"8.5\" cy=\"9.5\" r=\"1.3\"></circle>',",
  "  paw: '<circle cx=\"7\" cy=\"10\" r=\"1.6\"></circle><circle cx=\"11\" cy=\"7\" r=\"1.6\"></circle><circle cx=\"15.5\" cy=\"8\" r=\"1.6\"></circle><circle cx=\"18\" cy=\"12\" r=\"1.6\"></circle>' + P(\"M8.5 17c0-2.5 2-4.5 4.5-4.5s4 2 4 4-2 2.5-4.5 2.5-4-.5-4-2Z\"),",
  "  book: P(\"M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5V5Z\") + P(\"M19 5h-4a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h4V5Z\"),",
  "  gym: P(\"M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10\"),",
  "  plane: P(\"M3 12l18-7-6 16-3-7-9-2Z\"),",
  "  phone: '<rect x=\"7\" y=\"3\" width=\"10\" height=\"18\" rx=\"2.5\"></rect>' + P(\"M11 17.5h2\"),",
  "  shirt: P(\"M8 4l-5 4 2.5 3L7 10v10h10V10l1.5 1L21 8l-5-4a4 4 0 0 1-8 0Z\"),",
  "  game: '<rect x=\"3\" y=\"8\" width=\"18\" height=\"10\" rx=\"5\"></rect>' + P(\"M8 11v4M6 13h4M15.5 12h.01M18 14h.01\"),",
  "  q: P(\"M9.5 9a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8\") + P(\"M12 17h.01\"),",
  "  swap: P(\"M7 8h11l-3-3M17 16H6l3 3\")",
  "};",
  "var TAB = [[\"home\",\"오늘\",P(\"M4 11l8-7 8 7\") + P(\"M6 10v9h12v-9\")],[\"list\",\"내역\",P(\"M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01\")],[\"stats\",\"통계\",P(\"M5 20V10M12 20V4M19 20v-7\")],[\"set\",\"설정\",P(\"M4 8h9M17 8h3M4 16h3M11 16h9\") + '<circle cx=\"15\" cy=\"8\" r=\"2\"></circle><circle cx=\"9\" cy=\"16\" r=\"2\"></circle>']];",
  "var XP = P(\"M6 6l12 12M18 6L6 18\");",
  "var svg = function(paths, color, size, sw){ return '<svg aria-hidden=\"true\" width=\"' + (size || 22) + '\" height=\"' + (size || 22) + '\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"' + color + '\" stroke-width=\"' + (sw || 1.8) + '\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex:none\">' + paths + '</svg>'; };",
  "var ico = function(key, color, size, sw){ return svg(IC[key] || IC.tag, color, size, sw); };",
  "var chip = function(info, cls){ var c = colorOf(info.c), s = cls === \"lg\" ? 28 : cls === \"sm\" ? 18 : cls === \"md\" ? 20 : 22; return '<span class=\"chip' + (cls ? \" \" + cls : \"\") + '\" style=\"background:' + hexa(c, isDark() ? .17 : .12) + '\">' + ico(info.i, c, s) + '</span>'; };",
  "var spark = function(c, size, pos, delay){ return '<svg class=\"tw\" aria-hidden=\"true\" width=\"' + size + '\" height=\"' + size + '\" viewBox=\"0 0 24 24\" style=\"' + pos + ';animation-delay:' + (delay - (performance.now() / 1000) % 3.2).toFixed(2) + 's\"><path d=\"M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z\" fill=\"var(' + c + ')\"></path></svg>'; };",
  "",
  "// ---------- 데이터 읽기 ----------",
  "var isOut = function(t){ return (t.kind === \"pay\" || t.kind === \"out\") && !t.cx && t.cat !== D.exclude; };",
  "var isIn = function(t){ return t.kind === \"in\" && !t.cx && t.cat !== D.exclude; };",
  "var isSpend = function(t){ return isOut(t) && !t.biz; };",
  "var needsCat = function(t){ return !t.cx && !t.cat && (t.biz ? true : t.kind !== \"in\"); };",
  "var find = function(id){ for (var i = 0; i < D.tx.length; i++) if (D.tx[i].id === id) return D.tx[i]; return null; };",
  "var catsFor = function(biz, kind){ return biz ? D.bcats.filter(function(c){ return c.io === (kind === \"in\" ? \"in\" : \"out\"); }) : D.cats; };",
  "var exName = function(t){ return t.kind === \"in\" ? \"수입 아님\" : t.biz ? \"사업 아님\" : \"지출 아님\"; };",
  "function catInfo(t){",
  "  if (t.cat === D.exclude) return { n: t.biz && typeof t.bal === \"number\" && t.src === \"직접\" ? \"잔액 맞춤\" : exName(t), i: \"swap\", c: \"gray\" };",
  "  if (!t.biz && t.kind === \"in\") return { n: \"수입\", i: \"coin\", c: \"mint\" };",
  "  var l = catsFor(t.biz, t.kind);",
  "  for (var i = 0; i < l.length; i++) if (l[i].n === t.cat) return l[i];",
  "  return { n: \"미분류\", i: \"q\", c: \"pink\", un: 1 };",
  "}",
  "var acctName = function(t){ for (var i = 0; i < D.accts.length; i++) if (D.accts[i].k === t.acct) return D.accts[i].name; return t.acct || t.src || \"\"; };",
  "var signOf = function(t){ return t.kind === \"in\" ? \"+\" : t.biz ? \"−\" : \"\"; };",
  "var byNew = function(a, b){ return b.ts - a.ts; };",
  "",
  "// ---------- 화면 상태 ----------",
  "var S = { tab: \"home\", space: \"p\", ym: \"\", mode: \"list\", q: \"\", day: \"\", sheet: null, say: 0, all: false, budAll: false };",
  "function theme(){",
  "  var t = D ? D.set.theme : \"auto\", dark = t === \"dark\" || (t !== \"light\" && window.matchMedia && matchMedia(\"(prefers-color-scheme: dark)\").matches);",
  "  document.documentElement.dataset.theme = dark ? \"dark\" : \"light\";",
  "}",
  "var toastTimer;",
  "function toast(msg){ var t = $(\"toast\"); t.textContent = msg; t.className = \"on\"; clearTimeout(toastTimer); toastTimer = setTimeout(function(){ t.className = \"\"; }, 2200); }",
  "",
  "// ---------- 공통 조각 ----------",
  "function topBar(){",
  "  return '<div class=\"top\"><div class=\"seg\" role=\"tablist\"><button role=\"tab\" aria-selected=\"' + (S.space === \"p\") + '\" data-act=\"space\" data-v=\"p\" class=\"' + (S.space === \"p\" ? \"on\" : \"\") + '\">개인</button><button role=\"tab\" aria-selected=\"' + (S.space === \"b\") + '\" data-act=\"space\" data-v=\"b\" class=\"' + (S.space === \"b\" ? \"on\" : \"\") + '\">사업</button></div>' +",
  "    '<button class=\"rb\" aria-label=\"직접 추가\" data-act=\"add\">' + svg(P(\"M12 5v14M5 12h14\"), \"currentColor\", 22, 2.2) + '</button></div>';",
  "}",
  "function monthNav(extra){",
  "  var p = S.ym.split(\"-\"), cur = monthKey(D.now);",
  "  return '<div class=\"mnav\"><button class=\"rb\" aria-label=\"이전 달\" data-act=\"month\" data-v=\"-1\">' + svg(P(\"M14.5 6l-6 6 6 6\"), \"currentColor\", 22, 2.2) + '</button><b>' + p[0] + '년 ' + Number(p[1]) + '월</b>' +",
  "    '<button class=\"rb\" aria-label=\"다음 달\" data-act=\"month\" data-v=\"1\"' + (S.ym >= cur ? \" disabled\" : \"\") + '>' + svg(P(\"M9.5 6l6 6-6 6\"), \"currentColor\", 22, 2.2) + '</button>' + (extra || \"\") + '</div>';",
  "}",
  "function rowHTML(t, act, when){",
  "  var info = catInfo(t), day = when === \"date\" ? md(t.ts) : hhmm(t.ts);",
  "  var meta = (info.un ? '<span class=\"un\">미분류</span>' : esc(info.n)) + \" · \" + day + \" · \" + esc(acctName(t)) + (t.cx ? \" · 취소됨\" : \"\") + (t.memo ? \" · \" + esc(t.memo) : \"\");",
  "  if (t.biz && t.cat === D.buy && t.items.length) meta = esc(info.n) + \" · \" + day + \" · \" + esc(t.items[0].n) + (t.items[0].q ? \" \" + won(t.items[0].q) + \"개\" : \"\") + (t.items.length > 1 ? \" 외 \" + (t.items.length - 1) : \"\");",
  "  return '<button class=\"row' + (t.cx ? \" cx\" : \"\") + '\" data-act=\"' + act + '\" data-id=\"' + t.id + '\">' + chip(info) + '<span class=\"rt\"><b>' + esc(t.m) + '</b><span>' + meta + '</span></span><span class=\"ra' + (t.kind === \"in\" ? \" plus\" : \"\") + '\">' + W(t.amt, signOf(t)) + '</span></button>';",
  "}",
  "var sec = function(title, right, id){ return '<div class=\"sec\"><h2>' + title + '</h2><span' + (id ? ' id=\"' + id + '\"' : \"\") + '>' + (right || \"\") + '</span></div>'; };",
  "function budgetBlock(used, label){",
  "  var total = D.budget.total;",
  "  if (!total) return '<button class=\"more\" data-act=\"goset\">한 달 예산 정하기</button>';",
  "  var over = used > total;",
  "  return '<button class=\"bud\" data-act=\"goset\"><span><b>' + label + '</b><em><span class=\"n\">' + won(used) + '</span> / ' + won(total) + '원</em></span><span class=\"bar\"><i class=\"' + (over ? \"over\" : \"\") + '\" style=\"width:' + Math.min(100, used / total * 100).toFixed(1) + '%\"></i></span>' +",
  "    '<span><em class=\"' + (over ? \"warn\" : \"\") + '\">' + (over ? won(used - total) + \"원 넘었어요\" : won(total - used) + \"원 남았어요\") + '</em></span></button>';",
  "}",
  "function cardHTML(biz, label, amt, back){",
  "  var slabs = \"\", d = new Date(D.now), exp = pad2(d.getMonth() + 1) + \"/\" + String(d.getFullYear()).slice(2);",
  "  for (var z = -2; z <= 2; z++) slabs += '<i class=\"slab\" style=\"transform:translateZ(' + z + 'px)\"></i>';",
  "  var wave = '<svg class=\"cwave\" aria-hidden=\"true\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M7 8.5a6 6 0 0 1 0 7\"></path><path d=\"M11 6a10 10 0 0 1 0 12\"></path><path d=\"M15 3.5a14 14 0 0 1 0 17\"></path></svg>';",
  "  return '<div class=\"card3\" aria-hidden=\"true\" style=\"' + ph(6.4) + '\"><div class=\"tilt\"><div class=\"spin\" style=\"' + ph(9) + '\">' + slabs +",
  "    '<div class=\"face front' + (biz ? \" bizc\" : \"\") + '\">' + (biz ? '<i class=\"fbg\"></i><i class=\"stripe foil\" style=\"' + ph(9) + '\"></i>' : '<i class=\"foil fill\" style=\"' + ph(9) + '\"></i>') +",
  "    '<i class=\"groove\"></i><i class=\"glr\" style=\"' + ph(4.5) + '\"></i><b class=\"cname\">' + (biz ? \"사업\" : \"가계부\") + '</b>' + wave + '<i class=\"chipg\"></i><i class=\"chl\" style=\"left:31px\"></i><i class=\"chl\" style=\"left:44px\"></i>' +",
  "    '<div class=\"camt\"><span>' + label + '</span><b class=\"n\" style=\"font-size:' + (amt.length > 9 ? 16 : 20) + 'px\">' + amt + '<span class=\"w\">원</span></b></div><span class=\"cexp n\">' + exp + '</span><i class=\"edge\"></i></div>' +",
  "    '<div class=\"face back\"><i class=\"mag\"></i><div class=\"sig\">' + back + '</div><i class=\"holo foil\" style=\"' + ph(9) + '\"></i><span class=\"cb1\">자동 가계부</span><span class=\"cexp n\">' + exp + '</span><i class=\"edge2\"></i></div>' +",
  "    '</div></div></div>';",
  "}",
  "function stageHTML(card, mood){",
  "  return '<div class=\"stage\"><i class=\"aura\"></i><i class=\"aura2\"></i>' + spark(\"--sp2\", 14, \"right:30px;top:148px\", .9) + spark(\"--sp3\", 11, \"left:64px;top:204px\", 1.7) + '<i class=\"floor\" style=\"' + ph(9) + '\"></i>' + card +",
  "    '<div class=\"eyes\" id=\"eyes\" style=\"' + ph(6.4) + '\">' + eyes(mood, 78, \"blink\") + '</div></div>';",
  "}",
  "function heroHTML(label, amt, sub){",
  "  var s = won(amt), size = s.length > 9 ? 34 : s.length > 7 ? 40 : 46;",
  "  return '<div class=\"hero\"><div class=\"l\">' + label + '</div><h1 style=\"font-size:' + size + 'px\">' + s + '<span class=\"w\">원</span></h1><div class=\"s\">' + sub + '</div></div>';",
  "}",
  "// 매눈이 돌아가며 하는 말",
  "function sayList(){",
  "  var biz = S.space === \"b\", l = (biz ? D.lines.b : D.lines.p).map(function(x){ return { html: esc(x.text), mood: x.mood }; });",
  "  var m = D.money;",
  "  if (biz && m.set && l.length) l[0] = m.diff >= 0 ? { html: '시작보다<span class=\"up\">▲ ' + won(m.diff) + '원</span>불었어요', mood: \"pleased\" } : { html: '시작보다<span class=\"dn\">▼ ' + won(-m.diff) + '원</span>줄었어요', mood: \"watch\" };",
  "  return l.length ? l : [{ html: \"지켜보고 있어요\", mood: \"watch\" }];",
  "}",
  "function sayNow(){ var l = sayList(); return l[S.say % l.length]; }",
  "function sayHTML(){",
  "  var x = sayNow();",
  "  return '<div class=\"sayrow\"><button class=\"say\" id=\"say\" data-act=\"say\">' + eyes(x.mood, 36) + '<span>' + x.html + '</span></button></div>';",
  "}",
  "",
  "// ---------- 오늘 ----------",
  "function homeView(){",
  "  var biz = S.space === \"b\", now = D.now, ym = monthKey(now), today = dayKey(now);",
  "  var mine = D.tx.filter(function(t){ return !!t.biz === biz; });",
  "  var unc = mine.filter(needsCat).sort(byNew);",
  "  var mood = sayNow().mood, h = topBar(), p = \"\";",
  "  var uncHTML = function(){",
  "    if (!unc.length) return \"\";",
  "    return sec(\"분류할 돈\", unc.length + \"건\") + unc.slice(0, 5).map(function(t){ return rowHTML(t, \"pay\", dayKey(t.ts) === today ? \"\" : \"date\"); }).join(\"\") + (unc.length > 5 ? '<button class=\"more\" data-act=\"tab\" data-v=\"list\">외 ' + (unc.length - 5) + '건 더 보기</button>' : \"\");",
  "  };",
  "  if (!biz) {",
  "    var tod = mine.filter(function(t){ return dayKey(t.ts) === today; }).sort(byNew);",
  "    var spent = tod.filter(isSpend), month = sum(mine.filter(function(t){ return isSpend(t) && monthKey(t.ts) === ym; }));",
  "    h += stageHTML(cardHTML(false, \"이번 달\", won(month), \"오늘 \" + spent.length + \"건 · \" + won(sum(spent)) + \"원\"), mood);",
  "    h += heroHTML(\"오늘 쓴 돈\", sum(spent), spent.length + \"건 · 이번 달 \" + won(month) + \"원\") + sayHTML();",
  "    p += budgetBlock(month, \"이번 달 예산\") + uncHTML();",
  "    var rest = tod.filter(function(t){ return !needsCat(t); });",
  "    if (rest.length) p += sec(\"오늘 내역\", rest.length + \"건\") + rest.map(function(t){ return rowHTML(t, \"pay\"); }).join(\"\");",
  "    else if (!unc.length) p += '<div class=\"empty\">' + eyes(\"rest\", 96) + (mine.length ? \"오늘은 아직 쓴 돈이 없어요\" : \"결제 알림이 오면 여기에 자동으로 쌓여요.<br>설정 탭의 ‘단축어 연결 방법’을 먼저 따라 해주세요.\") + '</div>';",
  "    var soon = D.fixed.filter(function(f){ return !f.paid && f.next > now - DAY; }).slice(0, 3);",
  "    if (soon.length) p += sec(\"곧 나갈 돈\", \"고정 지출\") + soon.map(fixedRow).join(\"\");",
  "  } else {",
  "    var m = D.money, mon = mine.filter(function(t){ return monthKey(t.ts) === ym; });",
  "    var inn = sum(mon.filter(isIn)), out = sum(mon.filter(isOut));",
  "    if (m.set) {",
  "      var sd = new Date(m.since);",
  "      h += stageHTML(cardHTML(true, \"사업 자금\", won(m.now), \"시작 \" + won(m.start) + \"원\"), mood);",
  "      h += heroHTML(\"사업 자금\", m.now, \"시작 \" + won(m.start) + \"원 · \" + (sd.getMonth() + 1) + \"월 \" + sd.getDate() + \"일부터\") + sayHTML();",
  "      p += sec(\"자금 흐름\", flowPct(m), \"flowread\") + flowChart(m);",
  "    } else {",
  "      h += stageHTML(cardHTML(true, \"이번 달 남은 돈\", won(inn - out), \"들어온 돈 \" + won(inn) + \"원\"), mood);",
  "      h += heroHTML(\"이번 달 남은 돈\", inn - out, \"들어온 돈 \" + won(inn) + \" · 나간 돈 \" + won(out));",
  "      h += '<div class=\"sayrow\"><button class=\"say act\" data-act=\"start\">사업 자금 시작 금액 정하기</button></div>';",
  "    }",
  "    p += uncHTML();",
  "    var list = mon.filter(function(t){ return !needsCat(t); }).sort(byNew);",
  "    if (list.length) p += sec(\"이번 달 내역\", list.length + \"건\") + list.slice(0, 30).map(function(t){ return rowHTML(t, \"pay\", \"date\"); }).join(\"\") + (list.length > 30 ? '<button class=\"more\" data-act=\"tab\" data-v=\"list\">전체 내역 보기</button>' : \"\");",
  "    else if (!unc.length) p += '<div class=\"empty\">' + eyes(\"rest\", 96) + \"이번 달 사업 내역이 아직 없어요.<br>설정 탭에서 사업 계좌를 지정하면 여기로 모여요.</div>\";",
  "  }",
  "  return h + '<div class=\"panel\">' + p + '</div>';",
  "}",
  "function fixedRow(f){",
  "  var days = Math.round((new Date(dayKey(f.next)).getTime() - new Date(dayKey(D.now)).getTime()) / DAY);",
  "  var when = f.paid ? \"이번 달 나감\" : days <= 0 ? \"오늘\" : days === 1 ? \"내일\" : days + \"일 뒤\";",
  "  var info = catInfo({ cat: f.cat, kind: \"pay\", biz: 0 });",
  "  return '<button class=\"row\" data-act=\"edit\" data-id=\"' + f.id + '\">' + chip(info) + '<span class=\"rt\"><b>' + esc(f.m) + '</b><span>' + esc(info.n) + ' · 매달 ' + f.day + '일 · ' + when + '</span></span><span class=\"ra\">' + W(f.amt) + '</span></button>';",
  "}",
  "// 자금 흐름: 시작 금액(점선)에서 잔액이 움직인 모습 (계단 선 하나)",
  "var FLOW = null;",
  "var flowPct = function(m){ return m.start ? (m.diff >= 0 ? \"+\" : \"−\") + (Math.abs(m.diff) / m.start * 100).toFixed(1) + \"%\" : \"\"; };",
  "function flowChart(m){",
  "  var x0 = 6, x1 = 306, yT = 24, yB = 98, pts = m.pts, tA = pts[0].ts, tB = Math.max(D.now, pts[pts.length - 1].ts);",
  "  if (tB - tA < DAY) tB = tA + DAY;",
  "  var vs = pts.map(function(p){ return p.v; }).concat([m.start]), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);",
  "  if (hi === lo) { hi += 1; lo -= 1; }",
  "  var X = function(t){ return x0 + (t - tA) / (tB - tA) * (x1 - x0); }, Y = function(v){ return yB - (v - lo) / (hi - lo) * (yB - yT); };",
  "  var d = \"M\" + x0 + \" \" + Y(pts[0].v).toFixed(1);",
  "  for (var i = 1; i < pts.length; i++) d += \"H\" + X(pts[i].ts).toFixed(1) + \"V\" + Y(pts[i].v).toFixed(1);",
  "  d += \"H\" + x1;",
  "  var ys = Y(m.start), ye = Y(m.now), bar = \"var(--bar)\", firstDown = true;",
  "  for (i = 1; i < pts.length; i++) if (pts[i].v !== m.start) { firstDown = pts[i].v < m.start; break; }",
  "  FLOW = { pts: pts, tA: tA, tB: tB, x0: x0, x1: x1, def: flowPct(m) };",
  "  return '<svg class=\"flow\" id=\"flow\" role=\"img\" aria-label=\"사업 자금 흐름. ' + won(m.start) + '원에서 시작해 지금 ' + won(m.now) + '원\" viewBox=\"0 0 342 126\">' +",
  "    '<path d=\"' + d + 'V112H' + x0 + 'Z\" fill=\"' + bar + '\" opacity=\".14\"></path>' +",
  "    '<path d=\"M' + x0 + ' ' + ys.toFixed(1) + 'H336\" fill=\"none\" stroke=\"var(--sub)\" stroke-width=\"1\" stroke-dasharray=\"3 4\" opacity=\".7\"></path>' +",
  "    '<text x=\"10\" y=\"' + (firstDown ? ys - 6 : ys + 15).toFixed(1) + '\" font-size=\"11\" fill=\"var(--sub)\">시작 ' + man(m.start) + '</text>' +",
  "    '<path d=\"' + d + '\" fill=\"none\" stroke=\"' + bar + '\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"></path>' +",
  "    '<line id=\"flowmark\" x1=\"0\" x2=\"0\" y1=\"' + yT + '\" y2=\"112\" stroke=\"var(--ink)\" stroke-width=\"1\" opacity=\"0\"></line>' +",
  "    '<circle cx=\"' + x1 + '\" cy=\"' + ye.toFixed(1) + '\" r=\"5\" fill=\"' + bar + '\" stroke=\"var(--panel)\" stroke-width=\"2\"></circle>' +",
  "    '<text x=\"' + (x1 + 8) + '\" y=\"' + (ye - 10).toFixed(1) + '\" text-anchor=\"end\" font-size=\"12\" font-weight=\"700\" fill=\"var(--ink)\">지금 ' + man(m.now) + '</text>' +",
  "    '<text x=\"' + x0 + '\" y=\"124\" font-size=\"11\" fill=\"var(--sub)\">' + md(tA) + '</text><text x=\"' + (x1 + 8) + '\" y=\"124\" text-anchor=\"end\" font-size=\"11\" fill=\"var(--sub)\">' + md(tB) + '</text></svg>';",
  "}",
  "function flowTouch(e){",
  "  var el = $(\"flow\"); if (!el || !FLOW) return;",
  "  var r = el.getBoundingClientRect(), x = Math.max(FLOW.x0, Math.min(FLOW.x1, (e.clientX - r.left) / r.width * 342));",
  "  var t = FLOW.tA + (x - FLOW.x0) / (FLOW.x1 - FLOW.x0) * (FLOW.tB - FLOW.tA), v = FLOW.pts[0].v;",
  "  for (var i = 0; i < FLOW.pts.length; i++) if (FLOW.pts[i].ts <= t) v = FLOW.pts[i].v;",
  "  var mk = $(\"flowmark\"); mk.setAttribute(\"x1\", x.toFixed(1)); mk.setAttribute(\"x2\", x.toFixed(1)); mk.setAttribute(\"opacity\", \".5\");",
  "  $(\"flowread\").textContent = md(t) + \" · \" + won(v) + \"원\";",
  "}",
  "function flowEnd(){ if ($(\"flowmark\") && FLOW) { $(\"flowmark\").setAttribute(\"opacity\", \"0\"); $(\"flowread\").textContent = FLOW.def; } }",
  "",
  "// ---------- 내역 ----------",
  "function txText(t){ return (t.m + \" \" + t.memo + \" \" + catInfo(t).n + \" \" + acctName(t) + \" \" + t.items.map(function(i){ return i.n; }).join(\" \")).toLowerCase(); }",
  "function dayAmount(list, biz){",
  "  if (!biz) return { v: sum(list.filter(isSpend)), s: \"\" };",
  "  var v = sum(list.filter(isIn)) - sum(list.filter(isOut)); return { v: Math.abs(v), s: v > 0 ? \"+\" : v < 0 ? \"−\" : \"\" };",
  "}",
  "function listBody(){",
  "  var biz = S.space === \"b\", q = S.q.trim().toLowerCase();",
  "  var mine = D.tx.filter(function(t){ return !!t.biz === biz; }), list;",
  "  if (q) list = mine.filter(function(t){ return txText(t).indexOf(q) >= 0; }).sort(byNew).slice(0, 150);",
  "  else if (S.mode === \"cal\") list = mine.filter(function(t){ return dayKey(t.ts) === S.day; }).sort(byNew);",
  "  else list = mine.filter(function(t){ return monthKey(t.ts) === S.ym; }).sort(byNew);",
  "  if (!list.length) return '<div class=\"empty\">' + eyes(\"rest\", 96) + (q ? \"찾는 내역이 없어요\" : S.mode === \"cal\" ? \"이 날은 내역이 없어요\" : \"이 달은 내역이 없어요\") + '</div>';",
  "  var h = \"\", cur = \"\", groups = {};",
  "  list.forEach(function(t){ var k = dayKey(t.ts); (groups[k] = groups[k] || []).push(t); });",
  "  list.forEach(function(t){",
  "    var k = dayKey(t.ts);",
  "    if (k !== cur) { cur = k; var d = new Date(t.ts), a = dayAmount(groups[k], biz); h += sec((q ? (d.getMonth() + 1) + \"월 \" : \"\") + d.getDate() + \"일 \" + WD[d.getDay()] + \"요일\", a.s + won(a.v) + \"원\"); }",
  "    h += rowHTML(t, \"edit\");",
  "  });",
  "  return h;",
  "}",
  "function calHTML(){",
  "  var biz = S.space === \"b\", p = S.ym.split(\"-\"), y = Number(p[0]), mo = Number(p[1]) - 1, n = new Date(y, mo + 1, 0).getDate(), lead = (new Date(y, mo, 1).getDay() + 6) % 7, today = dayKey(D.now);",
  "  var by = {};",
  "  D.tx.forEach(function(t){ if (!!t.biz === biz && monthKey(t.ts) === S.ym) { var k = dayKey(t.ts); (by[k] = by[k] || []).push(t); } });",
  "  var h = '<div class=\"cal\"><div class=\"g h\"><div>월</div><div>화</div><div>수</div><div>목</div><div>금</div><div>토</div><div>일</div></div><div class=\"g\">';",
  "  for (var i = 0; i < lead; i++) h += \"<div></div>\";",
  "  for (var d = 1; d <= n; d++) {",
  "    var k = S.ym + \"-\" + pad2(d), a = by[k] ? dayAmount(by[k], biz) : null;",
  "    h += '<button data-act=\"day\" data-v=\"' + k + '\" class=\"' + (k === S.day ? \"on\" : k > today ? \"fu\" : \"\") + '\" aria-label=\"' + d + '일\"' + (k === S.day ? ' aria-current=\"date\"' : \"\") + '><b>' + d + '</b><span>' + (a && a.v ? a.s + short(a.v) : \"\") + '</span></button>';",
  "  }",
  "  return h + '</div></div>';",
  "}",
  "function listView(){",
  "  var calBtn = '<button class=\"rb\" aria-label=\"' + (S.mode === \"cal\" ? \"목록으로 보기\" : \"달력으로 보기\") + '\" data-act=\"mode\" style=\"color:var(--accent)\">' + svg(S.mode === \"cal\" ? TAB[1][2] : P(\"M5 6h14v13H5zM5 10h14M9 4v3M15 4v3\"), \"currentColor\", 22, 2) + '</button>';",
  "  return topBar() + monthNav(calBtn) +",
  "    '<label class=\"search\">' + svg('<circle cx=\"11\" cy=\"11\" r=\"6\"></circle>' + P(\"M16 16l4 4\"), \"currentColor\", 20, 2) + '<input id=\"q\" type=\"search\" placeholder=\"가게 이름이나 메모로 찾기\" aria-label=\"찾기\" autocomplete=\"off\" value=\"' + esc(S.q) + '\"></label>' +",
  "    '<div id=\"calwrap\">' + (S.mode === \"cal\" && !S.q.trim() ? calHTML() : \"\") + '</div><div class=\"panel\" id=\"listbody\">' + listBody() + '</div>';",
  "}",
  "",
  "// ---------- 통계 ----------",
  "function barRow(info, amt, max, sub, over){",
  "  return '<button class=\"cat\" data-act=\"find\" data-v=\"' + esc(info.n) + '\"><span>' + chip(info, \"md\") + '<span class=\"rt\"><b>' + esc(info.n) + '</b>' + (sub ? '<span class=\"' + (over ? \"un\" : \"\") + '\">' + sub + '</span>' : \"\") + '</span><span class=\"ra\">' + W(amt) + '</span></span><span class=\"bar\"><i class=\"' + (over ? \"over\" : \"\") + '\" style=\"width:' + (max ? Math.max(1.5, amt / max * 100) : 0).toFixed(1) + '%\"></i></span></button>';",
  "}",
  "function groupBars(list, biz, kind, budgets){",
  "  var by = {}, order = [];",
  "  list.forEach(function(t){ var k = t.cat || \"\"; if (!(k in by)) { by[k] = 0; order.push(k); } by[k] += t.amt; });",
  "  order.sort(function(a, b){ return by[b] - by[a]; });",
  "  var max = order.length ? by[order[0]] : 0;",
  "  return order.map(function(k){",
  "    var info = catInfo({ cat: k, kind: kind, biz: biz ? 1 : 0 }), b = budgets && budgets[k], sub = \"\", over = false;",
  "    if (b) { over = by[k] > b; sub = over ? \"예산 \" + won(b) + \"원을 \" + won(by[k] - b) + \"원 넘었어요\" : \"예산 \" + won(b) + \"원의 \" + Math.round(by[k] / b * 100) + \"%\"; }",
  "    return barRow(info, by[k], max, sub, over);",
  "  }).join(\"\");",
  "}",
  "function statsView(){",
  "  var biz = S.space === \"b\", ym = S.ym, cur = monthKey(D.now);",
  "  var mon = D.tx.filter(function(t){ return !!t.biz === biz && monthKey(t.ts) === ym; });",
  "  var h = topBar() + monthNav(), p = \"\";",
  "  if (!biz) {",
  "    var spend = mon.filter(isSpend), spent = sum(spend), income = sum(mon.filter(isIn));",
  "    h += '<div class=\"tiles\"><div><span>쓴 돈</span><b>' + won(spent) + '</b></div><div><span>수입</span><b class=\"good\">' + won(income) + '</b></div><div><span>남은 돈</span><b>' + won(income - spent) + '</b></div></div>';",
  "    var pd = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 2, 1), pym = monthKey(pd.getTime()), dom = ym === cur ? new Date(D.now).getDate() : 31;",
  "    var prev = sum(D.tx.filter(function(t){ return isSpend(t) && monthKey(t.ts) === pym && new Date(t.ts).getDate() <= dom; }));",
  "    if (prev && prev !== spent) h += '<div class=\"sayrow\"><div class=\"say\">' + eyes(spent < prev ? \"pleased\" : \"watch\", 36) + '<span>' + (ym === cur ? \"지난달 이맘때보다 \" : \"그 전달보다 \") + won(Math.abs(spent - prev)) + \"원 \" + (spent < prev ? \"덜\" : \"더\") + ' 썼어요</span></div></div>';",
  "    if (D.budget.total) p += budgetBlock(spent, \"이 달 예산\");",
  "    if (!spend.length) p += '<div class=\"empty\">' + eyes(\"rest\", 96) + \"이 달은 쓴 돈이 없어요</div>\";",
  "    else {",
  "      p += sec(\"카테고리별\") + groupBars(spend, false, \"pay\", D.budget.cats);",
  "      var by = {}, names = [];",
  "      spend.forEach(function(t){ var k = acctName(t); if (!(k in by)) { by[k] = 0; names.push(k); } by[k] += t.amt; });",
  "      names.sort(function(a, b){ return by[b] - by[a]; });",
  "      p += sec(\"결제 수단별\") + names.map(function(k){ return '<button class=\"pay\" data-act=\"find\" data-v=\"' + esc(k) + '\"><b>' + esc(k) + '</b><span class=\"ra\">' + W(by[k]) + '</span><i>' + Math.round(by[k] / spent * 100) + '%</i></button>'; }).join(\"\");",
  "    }",
  "    p += sec(\"고정 지출\", D.fixed.length ? \"매달 \" + won(sum(D.fixed)) + \"원\" : \"\");",
  "    p += D.fixed.length ? D.fixed.map(fixedRow).join(\"\") : '<div class=\"note\" style=\"padding:4px\">매달 같은 곳에서 비슷한 금액이 나가면 자동으로 찾아서 여기에 모아요. 내역을 눌러 ‘매달 나가는 돈’으로 직접 표시할 수도 있어요.</div>';",
  "  } else {",
  "    var ins = mon.filter(isIn), outs = mon.filter(isOut), a = sum(ins), b = sum(outs), net = a - b;",
  "    h += '<div class=\"tiles\"><div><span>들어온 돈</span><b class=\"good\">' + won(a) + '</b></div><div><span>나간 돈</span><b>' + won(b) + '</b></div><div><span>이 달 증감</span><b class=\"' + (net < 0 ? \"warn\" : \"good\") + '\">' + (net < 0 ? \"−\" : \"+\") + won(Math.abs(net)) + '</b></div></div>';",
  "    if (!mon.length) p += '<div class=\"empty\">' + eyes(\"rest\", 96) + \"이 달은 사업 내역이 없어요</div>\";",
  "    if (outs.length) p += sec(\"나간 돈\") + groupBars(outs, true, \"out\");",
  "    if (ins.length) p += sec(\"들어온 돈\") + groupBars(ins, true, \"in\");",
  "    p += ledgerHTML();",
  "  }",
  "  return h + '<div class=\"panel\">' + p + '</div>';",
  "}",
  "// 매입 장부: 품목별로 몇 개를 얼마에 샀는지",
  "function ledgerHTML(){",
  "  var buys = D.tx.filter(function(t){ return t.biz && isOut(t) && t.cat === D.buy && (S.all || monthKey(t.ts) === S.ym); }).sort(byNew);",
  "  var by = {}, names = [], missing = [];",
  "  buys.forEach(function(t){",
  "    if (!t.items.length) { missing.push(t); return; }",
  "    t.items.forEach(function(it){",
  "      var k = it.n, amt = it.a || (t.items.length === 1 ? t.amt : 0);",
  "      if (!by[k]) { by[k] = { q: 0, a: 0 }; names.push(k); }",
  "      by[k].q += it.q || 0; by[k].a += amt;",
  "    });",
  "  });",
  "  names.sort(function(x, y){ return by[y].a - by[x].a; });",
  "  var h = '<div class=\"sec\"><h2>매입 장부</h2><div class=\"seg sm\"><button data-act=\"ledger\" data-v=\"\" class=\"' + (S.all ? \"\" : \"on\") + '\">이 달</button><button data-act=\"ledger\" data-v=\"1\" class=\"' + (S.all ? \"on\" : \"\") + '\">전체</button></div></div>';",
  "  if (names.length) h += '<table class=\"ledger\"><thead><tr><th scope=\"col\">품목</th><th scope=\"col\">수량</th><th scope=\"col\">금액</th><th scope=\"col\">개당</th></tr></thead><tbody>' + names.map(function(k){",
  "    var r = by[k]; return '<tr><th scope=\"row\">' + esc(k) + '</th><td>' + (r.q ? won(r.q) : \"\") + '</td><td>' + (r.a ? won(r.a) : \"\") + '</td><td>' + (r.q && r.a ? won(Math.round(r.a / r.q)) : \"\") + '</td></tr>';",
  "  }).join(\"\") + '</tbody></table>';",
  "  else if (!missing.length) h += '<div class=\"note\" style=\"padding:8px 4px\">매입한 돈에 품목과 수량을 적으면 여기에 품목별로 모여요.</div>';",
  "  if (missing.length) h += '<button class=\"more\" data-act=\"pay\" data-id=\"' + missing[0].id + '\">품목을 안 적은 매입 ' + missing.length + '건 적기</button>';",
  "  return h;",
  "}",
  "",
  "// ---------- 설정 ----------",
  "var seg = function(act, opts, cur, extra){ return '<div class=\"seg sm\">' + opts.map(function(o){ return '<button data-act=\"' + act + '\" data-v=\"' + o[0] + '\"' + (extra || \"\") + ' aria-pressed=\"' + (o[0] === cur) + '\" class=\"' + (o[0] === cur ? \"on\" : \"\") + '\">' + o[1] + '</button>'; }).join(\"\") + '</div>'; };",
  "var money = function(id, v, label, attrs){ return '<input class=\"fld num money mini\" id=\"' + id + '\"' + (attrs || \"\") + ' inputmode=\"numeric\" aria-label=\"' + esc(label) + '\" value=\"' + (v ? won(v) : \"\") + '\" placeholder=\"0\">'; };",
  "function setView(){",
  "  var b = D.budget, m = D.money, st = D.set;",
  "  var cats = D.cats.filter(function(c){ return S.budAll || b.cats[c.n]; });",
  "  var h = '<div class=\"top\"><h1 style=\"font-size:26px;font-weight:800;letter-spacing:-.02em;padding:0 4px\">설정</h1></div>';",
  "  h += '<section class=\"box\"><h2>화면 모드</h2><div style=\"display:flex\">' + seg(\"theme\", [[\"auto\",\"자동\"],[\"dark\",\"다크\"],[\"light\",\"화이트\"]], st.theme) + '</div></section>';",
  "  h += '<section class=\"box\" id=\"budget\"><h2>예산</h2><div class=\"line\"><b>한 달 총 예산</b>' + money(\"b-total\", b.total, \"한 달 총 예산\") + '</div>' +",
  "    cats.map(function(c, i){ return '<div class=\"line\">' + chip(c, \"sm\") + '<b>' + esc(c.n) + '</b>' + money(\"b-c\" + i, b.cats[c.n], c.n + \" 예산\", ' data-cat=\"' + esc(c.n) + '\"') + '</div>'; }).join(\"\") +",
  "    (S.budAll ? \"\" : '<button class=\"link\" data-act=\"budall\">+ 카테고리 예산 추가</button>') + '<div class=\"btns\"><button class=\"b p\" data-act=\"savebudget\">예산 저장</button></div></section>';",
  "  h += '<section class=\"box\"><h2>계좌</h2>' + (D.accts.length ? D.accts.map(function(a){ return '<div class=\"line\"><b>' + esc(a.name) + '</b>' + seg(\"acct\", [[\"p\",\"개인\"],[\"b\",\"사업\"]], a.biz ? \"b\" : \"p\", ' data-k=\"' + esc(a.k) + '\"') + (a.n ? \"\" : '<button class=\"x\" aria-label=\"' + esc(a.name) + ' 지우기\" data-act=\"delacct\" data-k=\"' + esc(a.k) + '\">' + svg(XP, \"currentColor\", 18, 2) + '</button>') + '</div>'; }).join(\"\") : '<div class=\"note\">결제 알림이 오면 계좌가 여기에 자동으로 생겨요.</div>') +",
  "    '<div class=\"line\"><input class=\"fld num\" id=\"a-k\" inputmode=\"numeric\" maxlength=\"4\" placeholder=\"끝 4자리\" aria-label=\"계좌번호 끝 4자리\" style=\"width:118px;flex:none;text-align:left\"><button class=\"b\" data-act=\"addacct\" data-v=\"b\">사업 계좌로 등록</button></div>' +",
  "    '<div class=\"note\">사업으로 바꾼 계좌의 돈은 개인 지출과 예산에 섞이지 않아요. 알림이 오기 전에 미리 등록하려면 계좌번호 끝 4자리를 적어주세요. 잘못 등록해서 내역이 없는 계좌는 ✕로 지울 수 있어요.</div></section>';",
  "  var sd = new Date(m.since);",
  "  h += '<section class=\"box\"><h2>사업 자금</h2><div class=\"line\"><b>시작 금액</b>' + money(\"z-start\", m.start, \"시작 금액\") + '</div>' +",
  "    (m.set ? '<div class=\"line\"><b>시작한 날</b><span>' + sd.getFullYear() + \"년 \" + (sd.getMonth() + 1) + \"월 \" + sd.getDate() + '일</span></div><div class=\"line\"><b>지금 자금</b><span class=\"ra\" style=\"color:var(--ink)\">' + W(m.now) + '</span></div>' : \"\") +",
  "    '<div class=\"btns\"><button class=\"b p\" data-act=\"savestart\">' + (m.set ? \"시작 금액 고치기\" : \"이 금액에서 시작\") + '</button>' + (m.set ? '<button class=\"b\" data-act=\"sync\">실제 잔액과 맞추기</button>' : \"\") + '</div>' +",
  "    '<div class=\"note\">지금 사업 통장에 있는 돈을 적으면 거기서부터 들어온 돈은 더하고 나간 돈은 빼서 보여줘요. 알림을 놓쳐 실제 통장과 달라지면 ‘실제 잔액과 맞추기’로 고칠 수 있어요.</div></section>';",
  "  var tg = function(k, t, s){ return '<div class=\"line\"><b>' + t + '<small>' + s + '</small></b><button class=\"tog' + (st[k] ? \" on\" : \"\") + '\" role=\"switch\" aria-checked=\"' + !!st[k] + '\" aria-label=\"' + t + '\" data-act=\"opt\" data-v=\"' + k + '\"><i></i></button></div>'; };",
  "  h += '<section class=\"box\"><h2>알림</h2>' + tg(\"weekly\", \"주간 요약\", \"일요일 저녁 8시\") + tg(\"monthly\", \"월간 요약\", \"매달 1일 아침 9시\") + tg(\"remind\", \"고정 지출 미리 알림\", \"나가기 전날 아침 9시\") + '</section>';",
  "  h += '<section class=\"box\"><h2>카테고리와 자동 분류</h2><div class=\"btns\"><button class=\"b\" data-act=\"cats\">카테고리 관리</button><button class=\"b\" data-act=\"rules\">배운 가게 ' + (Object.keys(D.rules).length + Object.keys(D.brules).length) + '곳</button></div></section>';",
  "  var ba = D.backupAt ? new Date(D.backupAt) : null;",
  "  h += '<section class=\"box\"><h2>백업</h2><div class=\"note\">' + (ba ? \"마지막 백업 · \" + (ba.getMonth() + 1) + \"월 \" + ba.getDate() + \"일 \" + hhmm(D.backupAt) + (D.backupWhere ? \" · \" + esc(D.backupWhere) : \"\") : \"하루에 한 번 자동으로 백업해요 (최근 14일)\") + '</div><div class=\"btns\"><button class=\"b\" data-act=\"copybackup\">백업 내용 복사</button><button class=\"b\" data-act=\"restore\">되돌리기</button></div></section>';",
  "  h += '<section class=\"box\"><h2>내보내기</h2><div class=\"btns\"><button class=\"b\" data-act=\"csv\" data-v=\"personal\">개인 내역</button><button class=\"b\" data-act=\"csv\" data-v=\"biz\">사업 내역</button><button class=\"b\" data-act=\"csv\" data-v=\"buy\">매입 장부</button></div><div class=\"note\">복사한 뒤 엑셀이나 메모에 붙여넣으면 돼요.</div></section>';",
  "  h += '<section class=\"box\"><h2>도움말</h2><div class=\"btns\"><button class=\"b\" data-act=\"help\">단축어 연결 방법</button><button class=\"b\" data-act=\"log\">알림 기록</button></div><div class=\"btns\"><button class=\"b\" data-act=\"update\">업데이트 확인</button></div><div class=\"note\">버전 ' + esc(D.version) + ' · 데이터는 이 아이폰 안에만 저장돼요.' + (PERF ? '<br>여는 데 ' + sec1(PERF.total) + ' (화면 ' + sec1(PERF.html) + ' · 내역 읽기 ' + sec1(PERF.load) + (PERF.wait > 200 ? ' · 그중 아이클라우드 기다림 ' + sec1(PERF.wait) : \"\") + ') · 저장 위치 ' + (PERF.cloud ? \"아이클라우드\" : \"아이폰\") : \"\") + '</div></section>';",
  "  return h;",
  "}",
  "",
  "// ---------- 시트 (아래에서 올라오는 창) ----------",
  "var grab = '<div class=\"grab\" aria-hidden=\"true\"></div>';",
  "function catChips(biz, kind, cur, act, wrap){",
  "  var l = catsFor(biz, kind).concat([{ n: D.exclude, i: \"swap\", c: \"gray\", label: exName({ kind: kind, biz: biz }) }]);",
  "  if (!biz && kind === \"in\") l = [{ n: \"\", i: \"coin\", c: \"mint\", label: \"수입\" }, l[l.length - 1]];",
  "  return '<div class=\"chips' + (wrap ? \" wrap\" : \"\") + '\">' + l.map(function(c){ return '<button class=\"cc' + (c.n === cur ? \" on\" : \"\") + '\" aria-pressed=\"' + (c.n === cur) + '\" data-act=\"' + act + '\" data-v=\"' + esc(c.n) + '\">' + ico(c.i, colorOf(c.c), 24) + esc(c.label || c.n) + '</button>'; }).join(\"\") + '</div>';",
  "}",
  "function itemsHTML(items, amt){",
  "  var h = '<div class=\"items\" id=\"items\">';",
  "  items.forEach(function(it){",
  "    h += '<div><label><span>품목</span><input class=\"fld\" data-f=\"n\" maxlength=\"30\" value=\"' + esc(it.n) + '\" placeholder=\"예: 실리콘 주걱\"></label><label class=\"q2\"><span>수량</span><input class=\"fld num money\" data-f=\"q\" inputmode=\"numeric\" value=\"' + (it.q ? won(it.q) : \"\") + '\" placeholder=\"0\"></label><label class=\"a2\"><span>금액</span><input class=\"fld num money\" data-f=\"a\" inputmode=\"numeric\" value=\"' + (it.a ? won(it.a) : \"\") + '\" placeholder=\"' + (items.length === 1 && amt ? won(amt) : \"0\") + '\"></label></div>';",
  "  });",
  "  return h + '</div><div class=\"st\"><button data-act=\"additem\">+ 품목 추가</button><span class=\"note\" id=\"unit\" style=\"font-weight:400\"></span></div>';",
  "}",
  "function readItems(){",
  "  var out = [];",
  "  document.querySelectorAll(\"#items>div\").forEach(function(r){ out.push({ n: r.querySelector(\"[data-f=n]\").value.trim(), q: num(r.querySelector(\"[data-f=q]\").value), a: num(r.querySelector(\"[data-f=a]\").value) }); });",
  "  return out;",
  "}",
  "function unitLine(){",
  "  var el = $(\"unit\"), sh = S.sheet; if (!el || !sh) return;",
  "  var total = sh.type === \"pay\" ? (find(sh.id) || { amt: 0 }).amt : num(($(\"e-amt\") || {}).value), its = readItems().filter(function(i){ return i.n && i.q; });",
  "  el.textContent = its.length ? \"개당 \" + its.map(function(i){ var a = i.a || (its.length === 1 ? total : 0); return a ? won(Math.round(a / i.q)) + \"원\" : \"?\"; }).join(\" · \") : \"\";",
  "}",
  "function paySheet(sh){",
  "  var t = find(sh.id); if (!t) return \"\";",
  "  var info = catInfo(t), tip = D.tips[t.id] || { text: \"\", mood: \"watch\" }, fresh = D.now - t.ts < 10 * 60000;",
  "  var pick = sh.pick || needsCat(t), buy = t.biz && t.cat === D.buy && !pick;",
  "  var meta = esc(acctName(t)) + \" · \" + (fresh ? (t.kind === \"in\" ? \"방금 들어옴\" : t.kind === \"out\" ? \"방금 나감\" : \"방금 결제\") : md(t.ts) + \" \" + hhmm(t.ts)) + (t.cx ? \" · 취소됨\" : \"\");",
  "  var a = won(t.amt), h = grab, memoOn = sh.memo || t.memo;",
  "  sh.mood = tip.mood;",
  "  if (tip.text) h += '<div class=\"bubble\">' + esc(tip.text) + '</div>';",
  "  h += '<div class=\"sh\">' + chip(info, \"lg\") + '<span class=\"rt\"><b>' + esc(t.m) + '</b><span>' + meta + '</span></span><span class=\"ra' + (a.length > 7 ? \" long\" : \"\") + (t.kind === \"in\" ? \" plus\" : \"\") + '\">' + W(t.amt, signOf(t)) + '</span></div>';",
  "  if (pick) h += '<div class=\"q\"><b>' + (t.biz ? \"어떤 돈인가요?\" : t.kind === \"in\" ? \"수입이 맞나요?\" : \"어디에 쓴 돈인가요?\") + '</b><span>한 번 고르면 다음부터 자동</span></div>' + catChips(t.biz, t.kind, t.cat, \"setcat\") +",
  "    '<div class=\"st\">' + (memoOn ? \"<span></span>\" : '<button data-act=\"memo\">+ 메모</button>') + '<button data-act=\"edit\" data-id=\"' + t.id + '\">자세히 고치기</button></div>';",
  "  else h += '<div class=\"st\"><span>' + svg(P(\"M5 12.5l4.5 4.5L19 7.5\"), \"var(--accent)\", 18, 2.4) + (t.cat === D.exclude ? esc(info.n) + ro(info.n) + \" 뺐어요\" : esc(info.n) + ro(info.n) + (t.auto ? \" 자동 분류했어요\" : \" 분류했어요\")) + '</span>' + (memoOn ? \"\" : '<button data-act=\"memo\">+ 메모</button>') + '</div>';",
  "  if (buy) { if (!sh.items) sh.items = t.items.length ? t.items.map(function(i){ return { n: i.n, q: i.q, a: i.a || 0 }; }) : [{ n: \"\", q: 0, a: 0 }]; h += '<div class=\"q\"><b>무엇을 몇 개 샀나요?</b></div>' + itemsHTML(sh.items, t.amt); }",
  "  if (memoOn) h += '<input class=\"fld\" id=\"p-memo\" style=\"margin-top:12px\" placeholder=\"메모\" aria-label=\"메모\" maxlength=\"100\" value=\"' + esc(sh.memoText !== undefined ? sh.memoText : t.memo) + '\">';",
  "  if (!pick) h += '<div class=\"btns\" style=\"margin-top:12px\"><button class=\"b big\" data-act=\"pick\">분류 바꾸기</button><button class=\"b big p\" style=\"flex:1.4\" data-act=\"ok\">' + (buy ? \"저장\" : \"확인\") + '</button></div>';",
  "  return h;",
  "}",
  "function grabPay(){",
  "  var sh = S.sheet; if (!sh || sh.type !== \"pay\") return;",
  "  if ($(\"items\")) sh.items = readItems();",
  "  if ($(\"p-memo\")) { sh.memo = true; sh.memoText = $(\"p-memo\").value; }",
  "}",
  "function editSheet(sh){",
  "  var f = sh.f, biz = f.biz, kind = f.kind, d = new Date(f.ts), local = d.getFullYear() + \"-\" + pad2(d.getMonth() + 1) + \"-\" + pad2(d.getDate()) + \"T\" + hhmm(f.ts);",
  "  var buy = biz && kind !== \"in\" && f.cat === D.buy;",
  "  var h = grab + '<div class=\"stitle\">' + (f.id ? \"내역 고치기\" : \"직접 추가\") + '</div><div class=\"form\">';",
  "  if (f.cx) h += '<div class=\"line\"><b class=\"warn\">취소된 결제예요</b><button class=\"b\" style=\"flex:none\" data-act=\"uncancel\">취소 표시 풀기</button></div>';",
  "  h += '<div class=\"line\">' + seg(\"e-kind\", [[\"pay\",\"나간 돈\"],[\"in\",\"들어온 돈\"]], kind === \"in\" ? \"in\" : \"pay\") + '<span style=\"flex:1\"></span>' + seg(\"e-biz\", [[\"p\",\"개인\"],[\"b\",\"사업\"]], biz ? \"b\" : \"p\") + '</div>';",
  "  h += '<label class=\"lab\" for=\"e-amt\">금액</label><input class=\"fld num money\" id=\"e-amt\" inputmode=\"numeric\" placeholder=\"0\" value=\"' + (f.amt ? won(f.amt) : \"\") + '\" style=\"font-size:18px;height:50px\">';",
  "  h += '<label class=\"lab\" for=\"e-m\">' + (kind === \"in\" ? \"보낸 곳\" : \"쓴 곳\") + '</label><input class=\"fld\" id=\"e-m\" maxlength=\"30\" placeholder=\"가게 이름\" value=\"' + esc(f.m) + '\">';",
  "  h += '<label class=\"lab\" for=\"e-ts\">날짜와 시간</label><input class=\"fld\" id=\"e-ts\" type=\"datetime-local\" value=\"' + local + '\">';",
  "  h += '<span class=\"lab\">카테고리</span>' + catChips(biz, kind, f.cat, \"e-cat\", true);",
  "  if (buy) h += '<span class=\"lab\">매입 품목</span>' + itemsHTML(f.items, f.amt);",
  "  h += '<label class=\"lab\" for=\"e-memo\">메모</label><input class=\"fld\" id=\"e-memo\" maxlength=\"100\" placeholder=\"메모\" value=\"' + esc(f.memo) + '\">';",
  "  if (!biz && kind !== \"in\") h += '<div class=\"line\" style=\"margin-top:6px\"><b>매달 나가는 돈<small>고정 지출로 모아 보고, 전날 알려줘요</small></b><button class=\"tog' + (f.fixed ? \" on\" : \"\") + '\" role=\"switch\" aria-checked=\"' + !!f.fixed + '\" aria-label=\"매달 나가는 돈\" data-act=\"e-fixed\"><i></i></button></div>';",
  "  h += '</div><div class=\"btns\" style=\"margin-top:14px\">' + (f.id ? '<button class=\"b big dng\" style=\"flex:.7\" data-act=\"del\">' + (sh.sure ? \"한 번 더 누르면 삭제\" : \"삭제\") + '</button>' : \"\") + '<button class=\"b big p\" data-act=\"save\">저장</button></div>';",
  "  return h;",
  "}",
  "function grabEdit(){",
  "  var sh = S.sheet; if (!sh || sh.type !== \"edit\" || !$(\"e-amt\")) return;",
  "  var f = sh.f, ts = new Date($(\"e-ts\").value).getTime();",
  "  f.amt = num($(\"e-amt\").value); f.m = $(\"e-m\").value; f.memo = $(\"e-memo\").value; if (ts) f.ts = ts;",
  "  if ($(\"items\")) f.items = readItems();",
  "}",
  "function simpleSheet(sh){",
  "  var h = grab + '<button class=\"x sx\" data-act=\"close\" aria-label=\"닫기\">' + svg(XP, \"currentColor\", 18, 2) + '</button>', t = sh.type;",
  "  if (t === \"start\" || t === \"sync\") {",
  "    h += '<div class=\"stitle\">' + (t === \"start\" ? \"사업 자금 시작 금액\" : \"실제 잔액과 맞추기\") + '</div><div class=\"note\" style=\"margin-top:6px\">' + (t === \"start\" ? \"지금 사업 통장에 있는 돈을 적어주세요. 여기서부터 늘고 줄어드는 걸 보여줘요.\" : \"지금 사업 통장에 실제로 있는 돈을 적어주세요. 차이만큼 ‘잔액 맞춤’으로 기록해요.\") + '</div>' +",
  "      '<input class=\"fld num money\" id=\"s-amt\" inputmode=\"numeric\" placeholder=\"0\" aria-label=\"금액\" value=\"' + (t === \"sync\" ? won(D.money.now) : D.money.start ? won(D.money.start) : \"\") + '\" style=\"font-size:20px;height:56px;margin-top:14px\"><div class=\"btns\" style=\"margin-top:14px\"><button class=\"b big p\" data-act=\"' + (t === \"start\" ? \"dostart\" : \"dosync\") + '\">' + (t === \"start\" ? \"이 금액에서 시작\" : \"맞추기\") + '</button></div>';",
  "  } else if (t === \"cats\") {",
  "    var biz = sh.biz, io = sh.io || \"out\", list = biz ? D.bcats.filter(function(c){ return c.io === io; }) : D.cats;",
  "    h += '<div class=\"stitle\">카테고리 관리</div><div class=\"line\" style=\"margin-top:8px\">' + seg(\"c-space\", [[\"p\",\"개인\"],[\"bo\",\"사업 나간 돈\"],[\"bi\",\"사업 들어온 돈\"]], biz ? (io === \"in\" ? \"bi\" : \"bo\") : \"p\") + '</div><div class=\"list2\">' +",
  "      list.map(function(c){ return '<div>' + ico(c.i, colorOf(c.c), 20) + '<b>' + esc(c.n) + '</b><button class=\"x\" aria-label=\"' + esc(c.n) + ' 지우기\" data-act=\"delcat\" data-v=\"' + esc(c.n) + '\">' + svg(XP, \"currentColor\", 18, 2) + '</button></div>'; }).join(\"\") + '</div>' +",
  "      '<label class=\"lab\" for=\"c-n\" style=\"margin-top:14px\">새 카테고리</label><input class=\"fld\" id=\"c-n\" maxlength=\"8\" placeholder=\"이름 (8자까지)\" style=\"margin-top:6px\" value=\"' + esc(sh.n || \"\") + '\">' +",
  "      '<div class=\"dots\" style=\"margin-top:10px\">' + D.icons.filter(function(k){ return k !== \"q\" && k !== \"swap\"; }).map(function(k){ return '<button aria-label=\"그림 ' + k + '\" aria-pressed=\"' + (sh.i === k) + '\" data-act=\"c-icon\" data-v=\"' + k + '\" class=\"' + (sh.i === k ? \"on\" : \"\") + '\">' + ico(k, \"var(--ink)\", 20) + '</button>'; }).join(\"\") + '</div>' +",
  "      '<div class=\"dots\" style=\"margin-top:10px\">' + Object.keys(D.colors).map(function(k){ return '<button aria-label=\"색 ' + k + '\" aria-pressed=\"' + (sh.c === k) + '\" data-act=\"c-color\" data-v=\"' + k + '\" class=\"' + (sh.c === k ? \"on\" : \"\") + '\"><i class=\"cd\" style=\"background:' + colorOf(k) + '\"></i></button>'; }).join(\"\") + '</div>' +",
  "      '<div class=\"btns\" style=\"margin-top:14px\"><button class=\"b big p\" data-act=\"addcat\">추가</button></div>';",
  "  } else if (t === \"rules\") {",
  "    var rows = Object.keys(D.rules).map(function(k){ return [k, D.rules[k], 0, k]; }).concat(Object.keys(D.brules).map(function(k){ return [k, D.brules[k], 1, k.replace(/^(in|out):/, \"\")]; }));",
  "    h += '<div class=\"stitle\">배운 가게</div><div class=\"note\" style=\"margin-top:6px\">한 번 고른 가게는 다음부터 자동으로 분류해요. 잘못 배운 건 지우면 돼요.</div><div class=\"list2\" style=\"margin-top:8px\">' +",
  "      (rows.length ? rows.map(function(r){ return '<div><b>' + esc(r[3]) + '</b><span>' + (r[2] ? \"사업 · \" : \"\") + esc(r[1] === D.exclude ? \"제외\" : r[1]) + '</span><button class=\"x\" aria-label=\"' + esc(r[3]) + ' 지우기\" data-act=\"delrule\" data-v=\"' + esc(r[0]) + '\" data-biz=\"' + r[2] + '\">' + svg(XP, \"currentColor\", 18, 2) + '</button></div>'; }).join(\"\") : '<div><span>아직 배운 가게가 없어요</span></div>') + '</div>';",
  "  } else if (t === \"log\") {",
  "    h += '<div class=\"stitle\">알림 기록</div><div class=\"note\" style=\"margin-top:6px\">최근에 받은 알림과 처리 결과예요. 잘못 읽힌 알림이 있으면 복사해서 보여주세요. (보내기 전에 잔액 같은 숫자는 지워도 돼요)</div><div class=\"btns\" style=\"margin-top:10px\"><button class=\"b\" data-act=\"copylog\">기록 복사</button></div>' +",
  "      (D.log.length ? D.log.map(function(l){ return '<div class=\"logi\"><b>' + esc(l.r) + '</b><span>' + md(l.ts) + \" \" + hhmm(l.ts) + (l.fix ? \" · 글자 정리함\" : \"\") + '</span>\\n' + esc(l.raw) + (/^무시: (거래 단어|금액) 없음/.test(l.r) ? '\\n<i>글자 코드 ' + codes(l.raw) + '</i>' : \"\") + '</div>'; }).join(\"\") : '<div class=\"empty\">아직 받은 알림이 없어요</div>');",
  "  } else if (t === \"restore\") {",
  "    h += '<div class=\"stitle\">되돌리기</div><div class=\"note\" style=\"margin-top:6px\">자동으로 남겨둔 날짜를 고르면 그날 상태로 돌아가요. 되돌리기 직전 상태도 따로 보관해요.</div><div class=\"list2\" style=\"margin-top:8px\">' +",
  "      (D.snaps.length ? D.snaps.map(function(d){ return '<div><b>' + esc(d) + '</b><button class=\"b\" style=\"flex:none;height:38px\" data-act=\"snap\" data-v=\"' + esc(d) + '\">' + (sh.sure === d ? \"한 번 더 누르기\" : \"이 날로\") + '</button></div>'; }).join(\"\") : '<div><span>아직 남겨둔 날짜가 없어요</span></div>') + '</div>' +",
  "      '<label class=\"lab\" for=\"r-text\" style=\"margin-top:14px\">복사해 둔 백업 붙여넣기</label><textarea class=\"fld\" id=\"r-text\" style=\"margin-top:6px\" placeholder=\"‘백업 내용 복사’로 복사한 글을 여기에 붙여넣어요\"></textarea><div class=\"btns\" style=\"margin-top:10px\"><button class=\"b big p\" data-act=\"dorestore\">붙여넣은 내용으로 되돌리기</button></div>';",
  "  } else if (t === \"help\") {",
  "    h += '<div class=\"stitle\">단축어 연결 방법</div><div class=\"note\" style=\"margin-top:6px\">은행·카드 앱 알림이 오면 가계부가 자동으로 적히게 하는 설정이에요. 아이폰에 원래 있는 <b>단축어</b> 앱에서 해요. (화면 이름은 아이폰 버전에 따라 조금 달라요)</div>' +",
  "      '<div class=\"q\"><b>1단계 · 자동으로 적기</b><span>이것만 해도 돼요</span></div><ol class=\"steps\">' +",
  "      '<li><b>단축어</b> 앱에서 <b>+</b> 로 새로 만들고, 검색 칸 아래 <b>자동화</b> → <b>알림</b>(앱에서 알림을 수신할 때)</li><li>알림을 보내는 앱을 골라요. <b>+</b> 로 은행·카드 앱을 여러 개 넣어도 돼요</li>' +",
  "      '<li>검색에 <b>Scriptable</b> → <b>Run Script</b> → 흐린 글씨 Script 를 눌러 <b>가계부</b></li><li>옆의 동그란 화살표로 펼쳐서 <b>Input Type</b> 을 <b>Text</b> 로 → <b>새로운 항목 추가</b> → 키보드 위의 <b>단축어 입력</b></li>' +",
  "      '<li><b>실행 시 보기</b>, <b>실행 시 열기</b>는 둘 다 꺼요 <span>(예전 화면에서는 Texts 칸에 단축어 입력, Run In App 끔)</span></li></ol>' +",
  "      '<div class=\"q\"><b>2단계 · 결제하자마자 시트 띄우기</b><span>나중에 추가</span></div><ol class=\"steps\" start=\"6\">' +",
  "      '<li>같은 단축어에 동작 추가: <b>만약</b> → 조건 <b>포함</b> → <b>SHEET</b></li><li><b>Run Script</b> 를 하나 더: 가계부, Input Type Text 에 <b>sheet</b> 라고 직접 적고, <b>실행 시 열기</b>를 켜요</li>' +",
  "      '<li>이 동작을 꾹 눌러 <b>만약 바로 아래</b>로 끌어다 놓아요</li></ol>' +",
  "      '<div class=\"note\" style=\"margin-top:8px\">1단계만 해도 결제 몇 초 뒤 알림이 오고, 누르면 시트가 열려요. 화면에 알림이 뜨지 않는 지출은 자동으로 적을 수 없어요. 잘 안 읽히면 설정의 알림 기록을 확인해 주세요.</div>';",
  "  }",
  "  return h;",
  "}",
  "function renderSheet(){",
  "  var sh = S.sheet, el = $(\"sheet\"), on = !!sh, keep = el.scrollTop;",
  "  if (on) { var html = sh.type === \"pay\" ? paySheet(sh) : sh.type === \"edit\" ? editSheet(sh) : simpleSheet(sh); if (html) el.innerHTML = html; else { S.sheet = sh = null; on = false; } }",
  "  el.className = on ? \"on\" : \"\"; $(\"dim\").className = on ? \"on\" : \"\";",
  "  if (on) { el.scrollTop = keep; unitLine(); }",
  "  var pk = $(\"peek\"), show = on && sh.type === \"pay\";",
  "  if (show) { pk.innerHTML = eyes(sh.mood || \"watch\", 168, \"blink\"); placePeek(); }",
  "  pk.className = show ? \"on\" : \"\";",
  "}",
  "function placePeek(){",
  "  var el = $(\"sheet\"), pk = $(\"peek\"), kb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(\"--kb\")) || 0;",
  "  pk.style.bottom = (kb + el.offsetHeight - 24) + \"px\";",
  "  pk.style.visibility = kb > 0 || el.offsetHeight > window.innerHeight * .72 ? \"hidden\" : \"visible\";",
  "}",
  "function sec1(ms){ return (Math.round((ms || 0) / 100) / 10) + \"초\"; }",
  "function codes(x){ var o = [], i; x = String(x || \"\"); for (i = 0; i < x.length && i < 10; i++) o.push(x.charCodeAt(i).toString(16)); return o.join(\" \"); }",
  "function openSheet(sh){ grabEdit(); S.sheet = sh; $(\"sheet\").scrollTop = 0; renderSheet(); }",
  "function closeSheet(){ if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); S.sheet = null; renderSheet(); }",
  "function openEdit(id){",
  "  var t = id ? find(id) : null, now = Date.now(), blank = function(){ return [{ n: \"\", q: 0, a: 0 }]; };",
  "  var f = t ? { id: t.id, amt: t.amt, m: t.m === D.unknown ? \"\" : t.m, cat: t.cat, kind: t.kind, biz: !!t.biz, ts: t.ts, memo: t.memo, cx: t.cx, items: t.items.length ? t.items.map(function(i){ return { n: i.n, q: i.q, a: i.a || 0 }; }) : blank() }",
  "    : { id: \"\", amt: 0, m: \"\", cat: \"\", kind: \"pay\", biz: S.space === \"b\", ts: now, memo: \"\", cx: 0, items: blank() };",
  "  f.fixed0 = !!t && !t.biz && D.fixed.some(function(x){ return x.k === norm(t.m); }); f.fixed = f.fixed0;",
  "  openSheet({ type: \"edit\", f: f });",
  "}",
  "",
  "// ---------- 그리기 ----------",
  "var VIEWS = { home: homeView, list: listView, stats: statsView, set: setView };",
  "var lastKey = \"\";",
  "function render(){",
  "  theme();",
  "  if (!S.ym) S.ym = monthKey(D.now);",
  "  if (!S.day || S.day.slice(0, 7) !== S.ym) S.day = S.ym === monthKey(D.now) ? dayKey(D.now) : S.ym + \"-01\";",
  "  var v = $(\"view\"), key = S.tab + S.space, top = key === lastKey ? v.scrollTop : 0, hadQ = document.activeElement && document.activeElement.id === \"q\";",
  "  v.className = S.tab === \"set\" ? \"pad\" : \"\";",
  "  v.innerHTML = VIEWS[S.tab]();",
  "  v.scrollTop = top; lastKey = key;",
  "  if (hadQ && $(\"q\")) { $(\"q\").focus(); try { $(\"q\").setSelectionRange(S.q.length, S.q.length); } catch (e) {} }",
  "  $(\"dock\").innerHTML = TAB.map(function(t){ var on = t[0] === S.tab; return '<button data-act=\"tab\" data-v=\"' + t[0] + '\" class=\"' + (on ? \"on\" : \"\") + '\"' + (on ? ' aria-current=\"page\"' : ' aria-label=\"' + t[1] + '\"') + '>' + svg(t[2], \"currentColor\", on ? 20 : 22, 2) + (on ? t[1] : \"\") + '</button>'; }).join(\"\");",
  "  renderSheet();",
  "}",
  "",
  "// ---------- 누르기 ----------",
  "var ACT = {",
  "  tab: function(d){ S.tab = d.v; if (d.v !== \"list\") S.q = \"\"; render(); },",
  "  space: function(d){ S.space = d.v; S.say = 0; render(); },",
  "  add: function(){ openEdit(\"\"); },",
  "  month: function(d){ var p = S.ym.split(\"-\"), x = new Date(Number(p[0]), Number(p[1]) - 1 + Number(d.v), 1); S.ym = monthKey(x.getTime()); S.day = \"\"; render(); },",
  "  mode: function(){ S.mode = S.mode === \"cal\" ? \"list\" : \"cal\"; S.q = \"\"; render(); },",
  "  day: function(d){ S.day = d.v; render(); },",
  "  find: function(d){ S.q = d.v; S.tab = \"list\"; S.mode = \"list\"; render(); },",
  "  ledger: function(d){ S.all = !!d.v; render(); },",
  "  say: function(){ S.say++; render(); },",
  "  goset: function(){ S.tab = \"set\"; render(); var b = $(\"budget\"); if (b) $(\"view\").scrollTop = b.offsetTop - 70; },",
  "  close: function(){ closeSheet(); },",
  "  pay: function(d){ if (find(d.id)) openSheet({ type: \"pay\", id: d.id }); },",
  "  edit: function(d){ openEdit(d.id); },",
  "  pick: function(){ grabPay(); S.sheet.pick = true; renderSheet(); },",
  "  memo: function(){ grabPay(); S.sheet.memo = true; renderSheet(); var m = $(\"p-memo\"); if (m) m.focus(); },",
  "  setcat: function(d){",
  "    grabPay();",
  "    var sh = S.sheet, t = find(sh.id), msg = { type: \"setcat\", id: sh.id, cat: d.v };",
  "    if (sh.memoText !== undefined) msg.memo = sh.memoText;",
  "    send(msg);",
  "    if (t && t.biz && d.v === D.buy) { sh.pick = false; t.cat = d.v; renderSheet(); } else closeSheet();",
  "  },",
  "  ok: function(){",
  "    grabPay();",
  "    var sh = S.sheet, t = find(sh.id), memo = sh.memoText;",
  "    if (sh.items && t && t.biz && t.cat === D.buy) send({ type: \"setitems\", id: sh.id, items: sh.items, memo: memo === undefined ? (t ? t.memo : \"\") : memo });",
  "    else if (memo !== undefined && t && memo !== t.memo) send({ type: \"memo\", id: sh.id, memo: memo });",
  "    else send({ type: \"seen\", id: sh.id });",
  "    closeSheet();",
  "  },",
  "  additem: function(){ var sh = S.sheet; grabEdit(); grabPay(); (sh.type === \"edit\" ? sh.f : sh).items.push({ n: \"\", q: 0, a: 0 }); renderSheet(); },",
  "  \"e-kind\": function(d){ grabEdit(); var f = S.sheet.f; if ((f.kind === \"in\") !== (d.v === \"in\")) { f.kind = d.v; f.cat = \"\"; } renderSheet(); },",
  "  \"e-biz\": function(d){ grabEdit(); var f = S.sheet.f, b = d.v === \"b\"; if (f.biz !== b) { f.biz = b; f.cat = \"\"; } renderSheet(); },",
  "  \"e-cat\": function(d){ grabEdit(); S.sheet.f.cat = d.v; renderSheet(); },",
  "  \"e-fixed\": function(){ grabEdit(); S.sheet.f.fixed = !S.sheet.f.fixed; renderSheet(); },",
  "  save: function(){",
  "    grabEdit(); var f = S.sheet.f;",
  "    if (!f.amt) { toast(\"금액을 입력해 주세요\"); return; }",
  "    send({ type: \"save\", tx: { id: f.id, amt: f.amt, m: f.m, cat: f.cat, kind: f.kind === \"in\" ? \"in\" : \"pay\", biz: f.biz, ts: f.ts, memo: f.memo, items: f.items, fixed: f.fixed === f.fixed0 ? \"\" : f.fixed ? \"on\" : \"off\" } });",
  "    closeSheet();",
  "  },",
  "  del: function(){ var sh = S.sheet; if (!sh.sure) { grabEdit(); sh.sure = true; renderSheet(); return; } send({ type: \"del\", id: sh.f.id }); closeSheet(); },",
  "  uncancel: function(){ send({ type: \"uncancel\", id: S.sheet.f.id }); closeSheet(); },",
  "  theme: function(d){ D.set.theme = d.v; send({ type: \"setopt\", theme: d.v }); render(); },",
  "  opt: function(d){ var m = { type: \"setopt\" }; D.set[d.v] = !D.set[d.v]; m[d.v] = D.set[d.v]; send(m); render(); },",
  "  budall: function(){ S.budAll = true; render(); },",
  "  savebudget: function(){ var cats = {}, k; for (k in D.budget.cats) cats[k] = D.budget.cats[k]; document.querySelectorAll(\"[data-cat]\").forEach(function(i){ cats[i.dataset.cat] = num(i.value); }); S.budAll = false; send({ type: \"budget\", total: num($(\"b-total\").value), cats: cats }); },",
  "  acct: function(d){ send({ type: \"setacct\", k: d.k, biz: d.v === \"b\" }); },",
  "  addacct: function(d){ send({ type: \"addacct\", k: $(\"a-k\").value, biz: d.v === \"b\" }); },",
  "  delacct: function(d){ send({ type: \"delacct\", k: d.k }); },",
  "  start: function(){ openSheet({ type: \"start\" }); },",
  "  sync: function(){ openSheet({ type: \"sync\" }); },",
  "  savestart: function(){ send({ type: \"bizstart\", start: num($(\"z-start\").value) }); },",
  "  dostart: function(){ send({ type: \"bizstart\", start: num($(\"s-amt\").value) }); closeSheet(); },",
  "  dosync: function(){ send({ type: \"bizsync\", bal: num($(\"s-amt\").value) }); closeSheet(); },",
  "  cats: function(){ openSheet({ type: \"cats\", biz: S.space === \"b\", io: \"out\", i: \"tag\", c: \"violet\", n: \"\" }); },",
  "  \"c-space\": function(d){ var sh = S.sheet; sh.n = $(\"c-n\").value; sh.biz = d.v !== \"p\"; sh.io = d.v === \"bi\" ? \"in\" : \"out\"; renderSheet(); },",
  "  \"c-icon\": function(d){ S.sheet.n = $(\"c-n\").value; S.sheet.i = d.v; renderSheet(); },",
  "  \"c-color\": function(d){ S.sheet.n = $(\"c-n\").value; S.sheet.c = d.v; renderSheet(); },",
  "  addcat: function(){ var sh = S.sheet; send({ type: \"addcat\", n: $(\"c-n\").value, i: sh.i, c: sh.c, biz: sh.biz, io: sh.io }); sh.n = \"\"; },",
  "  delcat: function(d){ var sh = S.sheet; sh.n = $(\"c-n\").value; send({ type: \"delcat\", n: d.v, biz: sh.biz, io: sh.io }); },",
  "  rules: function(){ openSheet({ type: \"rules\" }); },",
  "  delrule: function(d){ send({ type: \"delrule\", k: d.v, biz: d.biz === \"1\" }); },",
  "  log: function(){ openSheet({ type: \"log\" }); send({ type: \"refresh\" }); },",
  "  copylog: function(){ send({ type: \"copy\", text: D.log.map(function(l){ return \"[\" + l.r + \"]\\n\" + l.raw; }).join(\"\\n\\n\") }); },",
  "  help: function(){ openSheet({ type: \"help\" }); },",
  "  restore: function(){ openSheet({ type: \"restore\" }); },",
  "  snap: function(d){ var sh = S.sheet; if (sh.sure !== d.v) { sh.sure = d.v; renderSheet(); return; } send({ type: \"restoresnap\", date: d.v }); closeSheet(); },",
  "  dorestore: function(){ var x = $(\"r-text\").value.trim(); if (!x) { toast(\"백업 내용을 붙여넣어 주세요\"); return; } send({ type: \"restore\", text: x }); closeSheet(); },",
  "  copybackup: function(){ send({ type: \"copybackup\" }); },",
  "  csv: function(d){ send({ type: \"csv\", what: d.v }); },",
  "  update: function(){ toast(\"확인하는 중이에요\"); send({ type: \"update\" }); }",
  "};",
  "document.addEventListener(\"click\", function(e){",
  "  var el = e.target.closest ? e.target.closest(\"[data-act]\") : null;",
  "  if (!D || !el || el.disabled) return;",
  "  var f = ACT[el.dataset.act]; if (f) f(el.dataset, el);",
  "});",
  "// 시트를 손가락으로 아래로 쓸어내리면 닫힙니다. (글자 칸 위에서 시작했거나, 시트 안을 아래로 읽어 내려간 상태에서는 평소처럼 움직여요)",
  "(function(){",
  "  var el = $(\"sheet\"), x0 = 0, y0 = 0, dy = 0, t0 = 0, armed = false, drag = false;",
  "  function follow(v){ var pk = $(\"peek\"); el.style.transform = v === null ? \"\" : \"translateY(\" + v + \"px)\"; el.style.transition = v === null ? \"\" : \"none\"; $(\"dim\").style.opacity = v === null ? \"\" : String(Math.max(.15, 1 - v / (el.offsetHeight || 1))); pk.style.transition = v === null ? \"\" : \"none\"; pk.style.transform = v === null ? \"\" : \"translateY(\" + v + \"px)\"; }",
  "  el.addEventListener(\"touchstart\", function(e){",
  "    var tg = e.target;",
  "    armed = !!S.sheet && e.touches.length === 1 && el.scrollTop <= 0 && !(tg.closest && tg.closest(\"input,textarea,select\"));",
  "    drag = false; dy = 0; t0 = Date.now(); if (armed) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }",
  "  }, { passive: true });",
  "  el.addEventListener(\"touchmove\", function(e){",
  "    if (!armed) return;",
  "    var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;",
  "    if (!drag) {",
  "      if (y < -6 || Math.abs(x) > Math.max(8, Math.abs(y))) { armed = false; return; }",
  "      if (y < 6) return;",
  "      drag = true;",
  "    }",
  "    dy = Math.max(0, y); follow(dy);",
  "    if (e.cancelable) e.preventDefault();",
  "  }, { passive: false });",
  "  function end(){",
  "    if (!drag) { armed = false; return; }",
  "    var far = dy > Math.min(120, el.offsetHeight * .25), fast = dy > 36 && dy / Math.max(1, Date.now() - t0) > .5;",
  "    armed = drag = false; follow(null);",
  "    if (far || fast) ACT.close();",
  "  }",
  "  el.addEventListener(\"touchend\", end); el.addEventListener(\"touchcancel\", end);",
  "})();",
  "document.addEventListener(\"input\", function(e){",
  "  var el = e.target;",
  "  if (el.classList && el.classList.contains(\"money\")) { var n = num(el.value); el.value = n ? won(n) : \"\"; }",
  "  if (el.id === \"q\") { S.q = el.value; $(\"calwrap\").innerHTML = S.mode === \"cal\" && !S.q.trim() ? calHTML() : \"\"; $(\"listbody\").innerHTML = listBody(); }",
  "  if ((el.closest && el.closest(\"#items\")) || el.id === \"e-amt\") unitLine();",
  "});",
  "document.addEventListener(\"pointerdown\", function(e){ if (e.target.closest && e.target.closest(\"#flow\")) flowTouch(e); });",
  "document.addEventListener(\"pointermove\", function(e){ if ((e.buttons || e.pointerType === \"touch\") && e.target.closest && e.target.closest(\"#flow\")) flowTouch(e); });",
  "document.addEventListener(\"pointerup\", flowEnd); document.addEventListener(\"pointercancel\", flowEnd);",
  "// 키보드가 올라오면 시트를 그 위로",
  "if (window.visualViewport) {",
  "  var vvFix = function(){ var vv = window.visualViewport, kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty(\"--kb\", kb + \"px\"); if (S.sheet) placePeek(); };",
  "  visualViewport.addEventListener(\"resize\", vvFix); visualViewport.addEventListener(\"scroll\", vvFix);",
  "}",
  "if (window.matchMedia) { var mq = matchMedia(\"(prefers-color-scheme: dark)\"), onMq = function(){ if (!D) { theme(); return; } grabEdit(); grabPay(); render(); }; if (mq.addEventListener) mq.addEventListener(\"change\", onMq); else if (mq.addListener) mq.addListener(onMq); }",
  "// 매눈 한마디는 몇 초마다 바뀝니다",
  "var sayTimer = setInterval(function(){",
  "  if (!D || S.tab !== \"home\" || S.sheet || !$(\"say\")) return;",
  "  S.say++; var x = sayNow();",
  "  $(\"say\").innerHTML = eyes(x.mood, 36) + \"<span>\" + x.html + \"</span>\";",
  "  if ($(\"eyes\")) $(\"eyes\").innerHTML = eyes(x.mood, 78, \"blink\");",
  "}, 6000);",
  "",
  "// ---------- 시작 ----------",
  "// 앱은 화면부터 띄우고(불러오는 중) 내역을 다 읽으면 __boot 로 넘겨줍니다. 읽기가 느려도 빈 화면만 보이지 않게 하려는 것입니다.",
  "var PERF = null, bootAt = Date.now(), bootTimer = 0, VER = \"__VER__\";",
  "function start(){",
  "  if (D.perf) PERF = D.perf;",
  "  if (D.tab) S.tab = D.tab;",
  "  if (D.space) S.space = D.space;",
  "  var first = D.sheet ? find(D.sheet) : null;",
  "  if (first) S.space = first.biz ? \"b\" : \"p\";",
  "  render();",
  "  if (D.toast) setTimeout(function(){ toast(D.toast); }, 300);",
  "  // 결제 직후에 열렸다면: 화면이 뜬 뒤 시트가 아래에서 올라옵니다",
  "  if (first) setTimeout(function(){ openSheet({ type: \"pay\", id: first.id }); }, 350);",
  "}",
  "function bootTick(){",
  "  var sec = Math.round((Date.now() - bootAt) / 1000), t = $(\"boot-t\"), h = $(\"boot-h\");",
  "  if (t) t.textContent = sec >= 3 ? sec + \"초째\" : \"\";",
  "  if (h) h.textContent = sec >= 8 ? \"오래 걸리면 아이클라우드에서 내역 파일을 받는 중일 수 있어요. 와이파이나 데이터 연결을 확인해 주세요.\" : \"\";",
  "}",
  "function bootScreen(){",
  "  theme();",
  "  $(\"view\").innerHTML = '<div class=\"boot\">' + eyes(\"watch\", 120, \"blink\") + '<b>가계부를 여는 중</b><span id=\"boot-s\">화면을 준비하는 중</span><span id=\"boot-t\"></span><span id=\"boot-h\"></span>' + (VER.charAt(0) === \"_\" ? \"\" : '<span class=\"ver\">버전 ' + esc(VER) + '</span>') + '</div>';",
  "  bootTimer = setInterval(bootTick, 1000);",
  "}",
  "window.__stage = function(x){ var e = $(\"boot-s\"); if (e) e.textContent = x; return 1; };",
  "window.__fail = function(x){ clearInterval(bootTimer); var v = $(\"view\"); if (v) v.innerHTML = '<div class=\"boot\">' + eyes(\"glare\", 120) + '<b>가계부를 열지 못했어요</b><span>' + esc(x) + '</span><span>닫았다가 다시 열어주세요.</span></div>'; return 1; };",
  "// 화면이 정말 보이는 중인지 앱이 물어봅니다: 보임 여부, 크기, 그려진 장면 수(처음 30초 동안만 셉니다)",
  "var rafN = 0, rafEnd = Date.now() + 30000;",
  "(function tick(){ rafN++; if (Date.now() < rafEnd && window.requestAnimationFrame) requestAnimationFrame(tick); })();",
  "window.__probe = function(){ return JSON.stringify({ vis: document.visibilityState || \"?\", w: window.innerWidth || 0, h: window.innerHeight || 0, raf: rafN, boot: D ? 1 : 0 }); };",
  "window.__look = function(){ send({ type: \"look\" }); return 1; };",
  "// 앱을 닫을 때: 기다리던 것을 끝내고, 움직이는 그림과 시계를 멈춥니다 (닫힌 화면이 뒤에서 계속 일하지 않게)",
  "window.__bye = function(){",
  "  clearInterval(bootTimer); clearInterval(sayTimer);",
  "  try { $(\"app\").innerHTML = \"\"; } catch (e) {}",
  "  if (window.__waiting) { window.__waiting = false; try { completion(\"null\"); } catch (e) {} }",
  "  window.__q = [];",
  "  return 1;",
  "};",
  "window.__boot = function(d){ if (D) return 0; clearInterval(bootTimer); D = d; start(); return 1; };",
  "if (D) start(); else bootScreen();",
  "</script>",
  "</body>",
  "</html>",
  ""
].join("\n")
const EYE_PNG = {
  watch: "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",
  glare: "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",
  pleased: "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",
  rest: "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",
}

// ---------- 시작 ----------
if (typeof __GAGYEBU_TEST__ !== "undefined") {
  module.exports = { bizMoney, parseNotice, ingest, reread, tidy, categorize, categorizeBiz, learn, learnTx, recurring, insight, maenunLines, setAcctBiz, scheduleReminders, notifyTx, buildWidget, defaultData, migrate, viewState, handleUI, toCSV, main, Store, norm, won, dayKey, monthKey, isSpend, isOut, isIn, needsCat, uncategorized, EXCLUDE, UNKNOWN, BUY }
} else {
  try { await main() } catch (e) {
    try { Script.setShortcutOutput("오류: " + (e && e.message ? e.message : e)) } catch (e2) {}
    if (config.runsInApp) { TRAIL.done = true; const a = new Alert(); a.title = "가계부 오류"; a.message = String(e && e.message ? e.message : e) + "\n\n" + trailText() + "\n\n버전 " + VERSION; a.addAction("확인"); await a.present() }
  }
  TRAIL.done = true
  Script.complete()
}
