// ===== 자동 가계부 (GAGYEBU_SCRIPT_MARK) =====
// Scriptable 앱에서 돌아가는 스크립트입니다. 데이터는 아이폰 안(스크립트 폴더의 gagyebu-data)에만 저장됩니다.
const VERSION = "2.1.1"
const UPDATE_URL = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/gagyebu/gagyebu.js"
const DATA_DIR = "gagyebu-data"
const EXCLUDE = "제외"
const UNKNOWN = "알 수 없음"
const BUY = "매입"
const SALE = "정산"
const PAYBACK = "페이백"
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
  orange: ["#A85400", "#FFB45C"], yellow: ["#8A6200", "#FFD95C"], pink: ["#B8207F", "#FF7AD9"], rose: ["#C22A52", "#FF6B8B"],
  red: ["#C7372B", "#FF8272"], blue: ["#2F6FDB", "#6BA8FF"], cyan: ["#0A7C96", "#5EE6FF"], mint: ["#0A7D5A", "#5CE6B8"],
  lime: ["#4E7A00", "#C8FF4D"], violet: ["#5B45D6", "#A08CFF"], gray: ["#5F5D75", "#B9B7CC"],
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
    set: { theme: "auto", wbg: "black", weekly: true, monthly: true, remind: true }, log: [], backupAt: 0, backupWhere: "",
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
// 나눠 낸 결제는 돌려받은 돈(back)을 뺀 내 몫만 셉니다
const net = (t) => Math.max(0, t.amt - (t.back || 0))
const sumAmt = (list) => list.reduce((s, t) => s + net(t), 0)
// 품목(상품)을 적을 수 있는 사업 내역: 매입 · 정산 · 페이백 (상품별 이익 계산에 씁니다)
const hasItems = (t) => !!t.biz && (t.cat === BUY || t.cat === SALE || t.cat === PAYBACK)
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
const RE_CUM = /총\s*누적\s*[:：]?\s*([\d,]*\d)\s*원?/
const RE_INST = /원\s*\(?\s*(\d{1,2})\s*개월|할부\s*(\d{1,2})\s*개월|(\d{1,2})\s*개월\s*할부/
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
  // 카드 알림의 '총누적 352,475원'(이번에 청구될 금액)과 할부 개월 수
  const c = text.match(RE_CUM)
  if (c) out.cum = parseInt(c[1].replace(/,/g, ""), 10)
  const im = kind === "pay" ? text.match(RE_INST) : null
  if (im) { const mo = parseInt(im[1] || im[2] || im[3], 10); if (mo >= 2 && mo <= 60) out.inst = mo }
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
  if (typeof p.cum === "number" && !(ac.cumTs > now)) { ac.cum = p.cum; ac.cumTs = now }
  const biz = ac.biz ? 1 : 0
  const same = (t) => (t.biz ? 1 : 0) === biz
  const tag = biz ? "[사업] " : ""
  const mk = (kind) => { const t = { id: newId(now), ts: now, amt: p.amt, m: p.merchant, cat: "", src: p.src, acct: ac.k, kind }; if (biz) t.biz = 1; if (typeof p.bal === "number") t.bal = p.bal; if (p.inst && kind !== "in") t.inst = p.inst; return t }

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
      if (p.inst && !twin.inst) twin.inst = p.inst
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
    if (t.cat === SALE && !(t.items && t.items.length)) return { text: "어떤 상품이 팔린 돈인지 적어주세요", mood: "pleased" }
    if (t.kind === "in") return { text: "이번 달 들어온 돈 " + won(b.inn) + "원이에요", mood: "pleased" }
    return { text: "이번 달 사업으로 나간 돈 " + won(b.out) + "원이에요", mood: b.net < 0 ? "glare" : "watch" }
  }
  if (t.kind === "in") return { text: won(t.amt) + "원 들어왔어요", mood: "pleased" }
  if (needsCat(t)) {
    const k0 = norm(t.m)
    const been = t.m !== UNKNOWN && data.tx.some((x) => x !== t && !x.biz && x.ts < t.ts && norm(x.m) === k0)
    return { text: been ? "어디에 쓴 돈인지 골라주세요" : "처음 가 본 곳이네요. 뭐 샀어요?", mood: "watch" }
  }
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
// 예산 흐름: 오늘 더 써도 되는 돈과, 이 속도면 월말에 얼마가 되는지.
//  · 하루 씀씀이는 고정 지출(월세처럼 매달 나가는 돈)을 빼고 셉니다. 아직 안 나간 이번 달 고정 지출(due)은 따로 챙깁니다.
//  · day: 오늘 하루 몫 (오늘 아침에 남아 있던 예산 ÷ 남은 날).  left: 그중 아직 안 쓴 돈 (넘겼으면 음수)
function pace(data, now) {
  const d = new Date(now), ym = monthKey(now), today = dayKey(now)
  const dim = daysIn(d.getFullYear(), d.getMonth()), dom = d.getDate()
  const month = spendInMonth(data, ym)
  const used = sumAmt(month)
  const spentToday = sumAmt(month.filter((t) => dayKey(t.ts) === today))
  const yest = sumAmt(spendOnDay(data, dayKey(new Date(d.getFullYear(), d.getMonth(), dom - 1, 12).getTime())))
  const total = data.budget.total || 0
  const fixed = recurring(data, now)
  const keys = {}
  for (const f of fixed) keys[f.k] = 1
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
  const due = fixed.filter((f) => !f.paid && f.next < end).reduce((s, f) => s + f.amt, 0)
  const variable = sumAmt(month.filter((t) => !keys[norm(t.m)]))
  const rate = variable / dom
  const forecast = Math.round((used + rate * (dim - dom) + due) / 1000) * 1000
  const daysLeft = dim - dom + 1
  const out = { used, today: spentToday, yest, total, due, rate: Math.round(rate), forecast: Math.max(forecast, used), daysLeft, dom, dim, day: 0, left: 0, monthLeft: total - used }
  if (total) {
    out.day = Math.max(0, Math.floor((total - (used - spentToday) - due) / daysLeft / 100) * 100)
    out.left = out.day - spentToday
  }
  return out
}
// 오늘까지 며칠째 한 푼도 안 썼는지 (오늘 썼으면 0). 기록을 시작하기 전 날은 세지 않습니다.
function quietDays(data, now) {
  const spends = data.tx.filter(isSpend)
  if (!spends.length) return 0
  const first = Math.min.apply(null, spends.map((t) => t.ts))
  const d = new Date(now)
  let n = 0
  for (let i = 0; i < 60; i++) {
    const ts = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i, 12).getTime()
    if (dayKey(ts) < dayKey(first) || spendOnDay(data, dayKey(ts)).length) break
    n++
  }
  return n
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
    const left = total - used
    if (left < 0) out.push({ text: "이번 달 예산을 " + won(-left) + "원 넘었어요", mood: "glare" })
    else {
      out.push({ text: "이번 달 예산 " + won(left) + "원 남았어요", mood: "pleased" })
      const p = pace(data, now)
      out.push(p.left >= 0 ? { text: "오늘 " + won(p.left) + "원 더 써도 돼요", mood: "pleased" } : { text: "오늘 쓸 돈보다 " + won(-p.left) + "원 더 썼어요", mood: "watch" })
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
const TRAIL = { t0: 0, list: [], shown: false, visible: false, done: false, alerting: false, told: "" }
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
// 12초가 지나도록 화면을 띄우는 데까지도 못 갔으면 어디서 멈췄는지 알려 줍니다.
function watch() {
  try { Timer.schedule(12000, false, () => { if (!TRAIL.done && !TRAIL.shown) explain("가계부가 열리지 않고 있어요") }) } catch (e) {}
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
const mixHex = (stops, f) => {
  const x = Math.min(0.9999, Math.max(0, f)) * (stops.length - 1), i = Math.floor(x), r = x - i
  const a = parseInt(stops[i].slice(1), 16), b = parseInt(stops[i + 1].slice(1), 16)
  const ch = (sh) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * r)
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1).toUpperCase()
}
// 예산 고리 그림: 쓴 만큼 색이 차오릅니다 (위젯에는 도형이 없어서 그림으로 그려 넣습니다)
function ringImage(pct, size, lw, hot) {
  const ctx = new DrawContext()
  ctx.size = new Size(size, size); ctx.opaque = false; ctx.respectScreenScale = true
  const c = size / 2, r = (size - lw) / 2
  const pt = (a) => new Point(c + r * Math.cos(a), c + r * Math.sin(a))
  const arc = (a0, a1, color) => {
    const n = Math.max(2, Math.ceil((a1 - a0) / 0.05)), pts = []
    for (let i = 0; i <= n; i++) pts.push(pt(a0 + ((a1 - a0) * i) / n))
    const p = new Path(); p.addLines(pts)
    ctx.addPath(p); ctx.setStrokeColor(color); ctx.setLineWidth(lw); ctx.strokePath()
  }
  const stops = hot ? ["#FF5C8A", "#FFB45C"] : ["#3FD9B0", "#9C86FF", "#FF7AD9"]
  const a0 = -Math.PI / 2, full = Math.PI * 2, f = Math.min(1, Math.max(0, pct))
  arc(a0, a0 + full, new Color("#8E8EA8", 0.28))
  if (f > 0) {
    const N = 28, end = a0 + full * f
    for (let i = 0; i < N; i++) arc(a0 + ((end - a0) * i) / N, Math.min(end, a0 + ((end - a0) * (i + 1)) / N + 0.03), new Color(mixHex(stops, (i + 0.5) / N)))
    const cap = (a, hex) => { const q = pt(a); ctx.setFillColor(new Color(hex)); ctx.fillEllipse(new Rect(q.x - lw / 2, q.y - lw / 2, lw, lw)) }
    cap(a0, stops[0]); if (f < 0.97) cap(end, stops[stops.length - 1])
  }
  return ctx.getImage()
}
function buildWidget(data, family, now) {
  // 위젯 배경: "black"(기본값)이면 휴대폰 모드와 상관없이 늘 새까만 바탕 + 밝은 글자, "auto"면 휴대폰 모드를 따르고 상태에 따라 물듭니다
  const black = !data.set || data.set.wbg !== "auto"
  const dyn = (l, d) => (black ? new Color(d) : Color.dynamic(new Color(l), new Color(d)))
  const INK = dyn("#100E1E", "#F5F5FA"), SUB = dyn("#5F5D75", "#A9A9C2"), WARN = dyn("#B8207F", "#FF9BDC"), GOOD = dyn("#006B4D", "#7CFFD8")
  const TRACK = dyn("#E4E2EE", "#2E2E42"), BAR = dyn("#C9C6DC", "#4A4A6A")
  const w = new ListWidget()
  const today = spendOnDay(data, dayKey(now))
  const total = sumAmt(today)
  const p = pace(data, now)
  const month = p.used
  const unc = uncategorized(data).filter((t) => !t.biz).length
  const bud = p.total
  const over = !!bud && month > bud
  const quiet = quietDays(data, now)
  const mood = over ? "glare" : !today.length ? "rest" : unc ? "watch" : "pleased"
  try { w.url = URLScheme.forRunningScript() } catch (e) {}
  w.refreshAfterDate = new Date(now + 5 * MIN)

  const text = (parent, s, font, color, limit) => { const t = parent.addText(String(s)); t.font = font; if (color) t.textColor = color; t.lineLimit = limit || 1; return t }
  // 한 줄 상태: 급한 것부터 (예산 넘음 → 미분류 → 안 쓴 날 → 어제와 비교 → 남은 예산)
  const status = () => {
    if (over) return [(family === "small" ? "예산 " : "예산을 ") + won(month - bud) + (family === "small" ? "원 넘음" : "원 넘었어요"), WARN]
    if (unc) return ["미분류 " + unc + "건 · 눌러서 분류", WARN]
    if (!today.length) return [quiet >= 2 ? quiet + "일째 안 쓰는 중" : "오늘은 아직 안 썼어요", GOOD]
    if (p.yest && p.yest !== total) return ["어제보다 " + won(Math.abs(total - p.yest)) + "원 " + (total < p.yest ? "적어요" : "더 썼어요"), total < p.yest ? GOOD : SUB]
    if (bud) return ["남은 예산 " + won(bud - month) + "원", SUB]
    return ["이번 달 " + won(month) + "원", SUB]
  }
  const st = status()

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
    text(w, st[0], Font.systemFont(11))
    return w
  }

  // 바탕: 예산을 넘은 날은 붉게, 한 푼도 안 쓴 날은 푸르게 물듭니다
  w.backgroundColor = black ? new Color("#000000") : over ? dyn("#FFE9EF", "#2B121C") : !today.length && quiet >= 1 ? dyn("#E4F8EF", "#10261F") : dyn("#FFFFFF", "#14141F")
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
  const head = (parent, big) => {
    text(parent, "오늘 쓴 돈", Font.semiboldSystemFont(11), SUB)
    parent.addSpacer(1)
    const t = text(parent, won(total) + "원", Font.heavySystemFont(big), INK); t.minimumScaleFactor = 0.5
  }
  const line = (parent, size) => { const t = text(parent, st[0], Font.boldSystemFont(size), st[1]); t.minimumScaleFactor = 0.7; return t }
  // 이번 주 막대 (월~일). 오늘은 밝은 색, 아직 안 온 날은 낮은 받침만.
  const ws = weekStart(now), dow = (new Date(now).getDay() + 6) % 7
  const week = []
  for (let i = 0; i < 7; i++) { const d = new Date(ws); d.setDate(d.getDate() + i); week.push(i > dow ? 0 : sumAmt(spendOnDay(data, dayKey(d.getTime())))) }
  const wmax = Math.max(1, Math.max.apply(null, week))
  const bars = (parent, width, height, gap, labels) => {
    const row = parent.addStack(); row.layoutHorizontally(); row.bottomAlignContent(); row.spacing = gap
    const bw = Math.floor((width - gap * 6) / 7)
    for (let i = 0; i < 7; i++) {
      const col = row.addStack(); col.layoutVertically(); col.spacing = 4
      const h = week[i] ? Math.max(5, Math.round((week[i] / wmax) * height)) : 4
      const bar = col.addStack(); bar.size = new Size(bw, h); bar.cornerRadius = Math.min(6, Math.floor(bw / 3), Math.floor(h / 2))
      bar.backgroundColor = i === dow && week[i] ? new Color("#7ED957") : week[i] ? BAR : TRACK
      if (i === dow && week[i]) { try { const g = new LinearGradient(); g.colors = [new Color("#B4F03C"), new Color("#3CCBEE")]; g.locations = [0, 1]; g.startPoint = new Point(0.5, 0); g.endPoint = new Point(0.5, 1); bar.backgroundGradient = g } catch (e) {} }
      if (labels) {
        const lb = col.addStack(); lb.size = new Size(bw, 13); lb.layoutHorizontally(); lb.addSpacer()
        text(lb, "월화수목금토일"[i], i === dow ? Font.boldSystemFont(10) : Font.systemFont(10), i === dow ? INK : SUB); lb.addSpacer()
      }
    }
    return row
  }
  const row = (parent, t, size, nameLen) => {
    const r = parent.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.spacing = 8
    const c = COLORS[catInfo(data, t).c] || COLORS.gray
    const dot = r.addStack(); dot.size = new Size(11, 11); dot.cornerRadius = 4; dot.backgroundColor = new Color(c[1])
    text(r, cut(t.m, nameLen), Font.semiboldSystemFont(size), INK)
    r.addSpacer()
    text(r, won(net(t)), Font.boldSystemFont(size), INK)
  }

  // 작은 위젯: 매눈 · 오늘 쓴 돈 · 이번 주 막대 (급한 일이 있으면 막대 자리에 한 줄)
  if (family === "small") {
    w.setPadding(13, 14, 13, 14)
    eyesRow(w, 104, 16)
    w.addSpacer()
    head(w, 22)
    w.addSpacer(6)
    if (over || unc || !today.length) line(w, 12)
    else bars(w, 124, 22, 4, false)
    return w
  }

  if (family === "large" || family === "extraLarge") {
    w.setPadding(16, 16, 15, 16)
    const h = w.addStack(); h.layoutHorizontally(); h.topAlignContent()
    const l = h.addStack(); l.layoutVertically(); l.size = new Size(190, 0)
    eyesRow(l, 124, 46)
    h.addSpacer()
    const r = h.addStack(); r.layoutVertically()
    text(r, "이번 달", Font.systemFont(11), SUB).rightAlignText()
    text(r, won(month) + "원", Font.boldSystemFont(14), INK).rightAlignText()
    w.addSpacer(6)
    head(w, 30)
    w.addSpacer(10)
    bars(w, 306, 54, 9, true)
    w.addSpacer(10)
    const max = family === "large" ? 3 : 9
    if (!today.length) text(w, "오늘은 아직 쓴 돈이 없어요", Font.systemFont(13), SUB)
    for (const x of today.slice(0, max)) { row(w, x, 13, 15); w.addSpacer(8) }
    if (today.length > max) text(w, "외 " + (today.length - max) + "건", Font.systemFont(11), SUB)
    w.addSpacer()
    line(w, 12)
    return w
  }

  // 중간 위젯: 왼쪽에 매눈과 오늘 쓴 돈, 오른쪽에 예산 고리 (예산을 안 정했으면 이번 주 막대)
  w.setPadding(13, 16, 13, 16)
  const main = w.addStack(); main.layoutHorizontally(); main.centerAlignContent()
  const l = main.addStack(); l.layoutVertically(); l.size = new Size(176, 0)
  eyesRow(l, 104, 22)
  l.addSpacer()
  head(l, 22)
  l.addSpacer(2)
  line(l, 11)
  main.addSpacer()
  const r = main.addStack(); r.layoutVertically()
  if (bud) {
    const pct = month / bud
    const mid = r.addStack(); mid.layoutHorizontally(); mid.addSpacer()
    const ring = mid.addStack(); ring.size = new Size(92, 92); ring.layoutVertically()
    try { ring.backgroundImage = ringImage(pct, 92, 11, over) } catch (e) {}
    ring.addSpacer()
    const a = ring.addStack(); a.layoutHorizontally(); a.addSpacer(); text(a, Math.round(pct * 100) + "%", Font.heavySystemFont(17), INK); a.addSpacer()
    const b = ring.addStack(); b.layoutHorizontally(); b.addSpacer(); text(b, "예산", Font.systemFont(10), SUB); b.addSpacer()
    ring.addSpacer()
    mid.addSpacer()
    r.addSpacer(6)
    const f = r.addStack(); f.layoutHorizontally(); f.addSpacer()
    const ft = text(f, over ? "한 달 예산 " + won(bud) + "원" : "남은 예산 " + won(bud - month) + "원", Font.semiboldSystemFont(11), over ? WARN : SUB); ft.minimumScaleFactor = 0.7
    f.addSpacer()
  } else {
    text(r, "이번 주", Font.semiboldSystemFont(11), SUB)
    r.addSpacer(8)
    bars(r, 118, 62, 5, true)
    r.addSpacer(6)
    text(r, won(week.reduce((s2, v) => s2 + v, 0)) + "원", Font.boldSystemFont(13), INK)
  }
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
    set: data.set, log: data.log, fixed: recurring(data, now), fixedOn: data.fixed.on, tips, pace: pace(data, now), quiet: quietDays(data, now), sale: SALE, payback: PAYBACK,
    lines: { p: maenunLines(data, now, false), b: maenunLines(data, now, true) },
    snaps: Store.snaps(), backupAt: data.backupAt || 0, backupWhere: data.backupWhere || "",
    tx: data.tx.map((t) => ({ id: t.id, ts: t.ts, amt: t.amt, m: t.m, cat: t.cat || "", src: t.src || "", acct: t.acct || "", via: t.via || "", kind: t.kind, cx: t.cx || 0, memo: t.memo || "", biz: t.biz ? 1 : 0, items: t.items || [], auto: t.auto ? 1 : 0, bal: typeof t.bal === "number" ? t.bal : null, back: Math.min(t.amt, t.back || 0), inst: t.inst || 0, for: t.for || "" })),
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
  const rows = [["날짜", "시간", "가게", "금액", "카테고리", "계좌", "종류", "취소", "메모", "돌려받음", "할부"].join(",")]
  const kinds = { pay: "결제", out: "출금", in: "입금" }
  for (const t of sorted) {
    if (!!t.biz !== biz) continue
    rows.push([dayKey(t.ts), hhmm(t.ts), q(t.m), t.amt, q(t.cat || (needsCat(t) ? "미분류" : "")), q(acctName(t.acct) || t.src), kinds[t.kind] || t.kind, t.cx ? "취소" : "", q(t.memo), t.back || "", t.inst ? t.inst + "개월" : ""].join(","))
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
  // '나눠 낸 돈 받음'으로 이어 둔 입금을 풀 때: 그 결제에서 깎았던 만큼 되돌립니다
  const unlink = (inc) => {
    const p = inc && inc.for ? find(inc.for) : null
    if (p) { p.backIn = Math.max(0, (p.backIn || 0) - inc.amt); p.back = Math.min(p.back || 0, p.backIn); if (!p.back) delete p.back; if (!p.backIn) delete p.backIn }
    if (inc) delete inc.for
  }
  switch (msg.type) {
    case "seen": { await clearAsk(msg.id); return "" }
    case "setcat": {
      const t = find(msg.id); if (!t) return "항목을 찾지 못했어요"
      if (t.for) unlink(t)
      t.cat = msg.cat || ""; delete t.auto
      if (msg.memo !== undefined) t.memo = String(msg.memo || "").slice(0, 100)
      if (hasItems(t) && msg.items) t.items = cleanItems(msg.items)
      learnTx(data, t)
      Store.save(data); await clearAsk(t.id)
      return t.m + " → " + (t.cat === EXCLUDE ? (t.kind === "in" ? "수입 아님" : "지출 아님") : t.cat || "미분류")
    }
    case "setitems": {
      const t = find(msg.id); if (!t) return "항목을 찾지 못했어요"
      t.items = cleanItems(msg.items)
      if (msg.memo !== undefined) t.memo = String(msg.memo || "").slice(0, 100)
      Store.save(data)
      await clearAsk(t.id)
      const word = t.cat === BUY ? "품목" : "상품"
      return t.items.length ? word + "을 적었어요" : word + "을 비웠어요"
    }
    // 나눠 낸 결제: 돌려받은(받을) 돈을 적으면 내 몫만 지출로 셉니다
    case "split": {
      const t = find(msg.id); if (!t || t.biz || t.kind === "in") return "항목을 찾지 못했어요"
      const back = Math.min(t.amt, num(msg.back))
      if (back) t.back = back; else { delete t.back; delete t.backIn }
      Store.save(data); await clearAsk(t.id)
      return back ? "내 몫 " + won(net(t)) + "원만 지출로 잡았어요" : "나눠 낸 표시를 지웠어요"
    }
    // 들어온 돈이 '나눠 낸 돈을 받은 것'일 때: 그 결제의 지출을 깎고, 이 입금은 수입에서 뺍니다
    case "linkin": {
      const inc = find(msg.id), p = find(msg.to)
      if (!inc || !p || inc.kind !== "in" || inc.biz || p.biz || p.kind === "in") return "항목을 찾지 못했어요"
      if (inc.for) unlink(inc)
      p.backIn = (p.backIn || 0) + inc.amt
      p.back = Math.min(p.amt, Math.max(p.back || 0, p.backIn))
      inc.cat = EXCLUDE; inc.for = p.id; delete inc.auto
      if (!inc.memo) inc.memo = cut(p.m, 16) + " 나눠 낸 돈"
      Store.save(data); await clearAsk(inc.id)
      return cut(p.m, 12) + " 지출에서 " + won(Math.min(inc.amt, p.amt)) + "원을 뺐어요"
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
      if (hasItems(t) && f.items) t.items = cleanItems(f.items)
      if (t.for && t.cat !== EXCLUDE) unlink(t)
      if (t.biz || t.kind === "in") { delete t.back; delete t.backIn; delete t.inst }
      else {
        if (f.back !== undefined) { const b = Math.min(amt, num(f.back)); if (b) t.back = b; else { delete t.back; delete t.backIn } }
        if (t.back > amt) t.back = amt
        if (f.inst !== undefined) { const mo = Math.round(Number(f.inst) || 0); if (mo >= 2 && mo <= 60) t.inst = mo; else delete t.inst }
      }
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
      if (data.tx[i].for) unlink(data.tx[i])
      for (const x of data.tx) if (x.for === msg.id) delete x.for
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
      // 카드 결제일(매달 며칠에 빠져나가는지)
      if (msg.payday !== undefined) { const day = Math.round(Number(msg.payday) || 0); if (day >= 1 && day <= 31) a.payday = day; else delete a.payday }
      Store.save(data)
      if (msg.payday !== undefined) return a.payday ? a.name + " 결제일을 매달 " + a.payday + "일로 적었어요" : a.name + " 결제일을 지웠어요"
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
      if (["auto", "black"].includes(msg.wbg)) data.set.wbg = msg.wbg
      for (const k of ["weekly", "monthly", "remind"]) if (msg[k] !== undefined) data.set[k] = !!msg[k]
      Store.save(data)
      if (msg.theme === undefined && msg.wbg === undefined) await scheduleReminders(data, Date.now())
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
// 앱 화면을 엽니다: 내역을 읽고 → 내역을 담은 화면을 만들고 → 띄웁니다.
//
// 꼭 지킬 것 (아이폰에서 확인한 사실): 화면을 띄우는 순간과 그 직후에 화면과 말을 주고받으면(evaluateJavaScript)
// 스크립터블이 화면을 떼어 내 버려 까만 화면만 남습니다. 그래서
//  · 내역은 화면을 만들 때 함께 넣고(띄운 뒤에 따로 넘기지 않습니다),
//  · 화면의 말을 기다리는 호출(__pump)은 띄우기 전에 걸어 두고,
//  · 그 뒤로는 화면이 먼저 말을 걸었을 때만 대답합니다. 화면 쪽도 뜬 직후 얼마 동안은 말을 걸지 않습니다.
async function runApp(extra) {
  const perf = { cloud: Store.cloud ? 1 : 0 }
  trail("내역을 읽는 중")
  Store.stage = (text) => trail(text)
  const t1 = Date.now()
  let data
  try { data = await Store.load() } finally { Store.stage = null }
  perf.load = Date.now() - t1
  perf.wait = Store.waited
  trail("내역 읽음")
  if (extra && extra.sheet) await within(clearAsk(extra.sheet), 3000)
  const again = reread(data)
  if (again) { Store.save(data); extra = Object.assign({}, extra); if (!extra.toast) extra.toast = "놓친 알림 " + again + "건을 다시 읽어 적었어요" }
  trail("화면을 만드는 중")
  const wv = new WebView()
  const html = UI_HTML.replace("/*__DATA__*/null", () => safeJSON(viewState(data, Object.assign({}, extra, { perf }))))
  let ready = false
  const making = Promise.resolve().then(() => wv.loadHTML(html)).then(() => { ready = true }, (e) => { trail("화면 만들기 오류: " + (e && e.message ? e.message : e)) })
  await Promise.race([making, pause(10000)])
  if (!ready) { trail("화면 준비가 끝나지 않음"); TRAIL.done = true; await explain("가계부 화면을 만들지 못했어요"); return }
  trail("화면 준비됨")
  await pause(Math.max(1, 500 - (Date.now() - TRAIL.t0)))
  let open = true
  const pump = async () => {
    while (open) {
      let raw
      try { raw = await wv.evaluateJavaScript("window.__pump()", true) } catch (e) { trail("화면과 연결이 끊김: " + (e && e.message ? e.message : e)); break }
      if (!open) break
      let msg = null
      try { msg = JSON.parse(raw) } catch (e) { continue }
      if (!msg) continue
      // 화면이 실제로 보이면 한 번 인사를 보냅니다 (대답은 하지 않습니다)
      if (msg.type === "hello") { TRAIL.visible = msg.vis === "visible" && msg.h > 0; trail("화면이 인사함 · " + msg.vis + " · " + msg.w + "×" + msg.h + " · 그림 " + msg.raf + "장"); continue }
      let toast = ""
      try { data = await Store.load(); toast = (await handleUI(data, msg)) || "" } catch (e) { toast = "오류: " + (e && e.message ? e.message : e) }
      try { await wv.evaluateJavaScript("window.__setData(" + safeJSON(viewState(data, { toast })) + ")", false) } catch (e) {}
    }
  }
  pump()
  trail("화면을 띄움")
  TRAIL.shown = true
  const t2 = Date.now()
  // 7초가 지나도 화면의 인사가 없으면 화면이 뜨지 않은 것이라, 어디까지 왔는지 알려 줍니다
  pause(7000).then(() => { if (open && !TRAIL.visible) explain("가계부 화면을 띄우지 못했어요") })
  try { await wv.present(true) } catch (e) { trail("띄우기 오류: " + (e && e.message ? e.message : e)) }
  open = false
  TRAIL.done = true
  // 한 번도 보이지 않은 채 곧바로 끝났다면 띄우지 못한 것입니다
  if (!TRAIL.visible && Date.now() - t2 < 1500) { trail("띄우자마자 끝남"); await explain("가계부 화면을 띄우지 못했어요") }
  // 닫은 뒤 뒷정리도 끝없이 기다리지 않습니다
  await within(Store.load().then((d) => scheduleReminders(d, Date.now())), 6000)
}

// ---------- 실행 ----------
// 단축어에 돌려주는 답. 거래를 적었을 때만 '그 결제의 창을 여는 주소'를 돌려주고, 그 밖에는 아무것도 돌려주지 않습니다.
// 그래서 단축어에는 'URL 열기' 동작 하나만 이어 붙이면 됩니다: 거래면 가계부가 열려 창이 올라오고, 아니면 아무 일도 없습니다.
function answer(msg, tx) {
  trail("결과: " + msg)
  if (tx) Script.setShortcutOutput(runURL() + "?act=sheet&id=" + encodeURIComponent(tx.id))
}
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
    return runApp({ toast, tab: "home", space: t && t.biz ? "b" : "p", sheet: t && hasItems(t) ? t.id : "" })
  }
  if ((q.act === "sheet" || q.act === "pick") && q.id) return runApp({ sheet: q.id })
  if (q.act === "update") { const r = await selfUpdate(); return runApp({ toast: r, tab: "set" }) }

  // 예전(1.0) '앱을 열 때 잔소리' 자동화가 남아 있어도 아무 일 없이 지나가게 합니다. (그 자동화는 지워도 됩니다)
  if (/^nag(check|show)(\s|$)/i.test(text)) { answer("SKIP"); return }

  // (예전 연결 방식) 글자 sheet 를 넘기면: 방금 기록한 결제를 화면 아래 시트로 보여 줍니다.
  if (/^\s*sheet\s*$/i.test(text)) {
    const data = await Store.load()
    const last = data.tx.filter((t) => now - t.ts < 15 * MIN && now >= t.ts).sort((a, b) => b.ts - a.ts)[0]
    if (config.runsInApp) return runApp(last ? { sheet: last.id } : {})
    answer(last ? "방금 결제 있음" : "방금 결제 없음", last)
    return
  }

  if (text) {
    let data
    try { data = await Store.load() } catch (e) { Store.stash(text, now); answer("보관: 나중에 반영"); if (config.runsInApp) return runApp({}); return }
    // 앱 안에서 열렸는데 이미 기록한 알림 글이 또 들어온 경우(지난 알림이 남아서 다시 넘어온 것)에는 또 적지 않고 화면만 엽니다
    if (config.runsInApp && data.log.some((l) => l.raw === tidy(text).slice(0, 300) && now - l.ts < 12 * 60 * MIN)) { trail("이미 기록한 알림이 다시 들어옴"); return runApp({}) }
    const r = ingest(data, text, now)
    Store.save(data)
    // 앱 안에서 열렸으면 거래가 아니어도 화면을 띄웁니다 (아무것도 안 뜨고 끝나는 일이 없게)
    if (config.runsInApp) { await within(scheduleReminders(data, now), 6000); return runApp(r.tx ? { sheet: r.tx.id } : { toast: r.msg }) }
    if (r.tx) await within(notifyTx(data, r.tx, now, 6), 6000)
    await within(scheduleReminders(data, now), 6000)
    answer(r.msg, r.tx)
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
  answer("오늘 지출 " + won(sumAmt(today)) + "원 (" + today.length + "건)")
}

// @@RUN@@ (빌드할 때 이 줄 위에 화면 HTML 과 그림이 들어갑니다)
if (typeof __GAGYEBU_TEST__ !== "undefined") {
  module.exports = { bizMoney, parseNotice, ingest, reread, tidy, categorize, categorizeBiz, learn, learnTx, recurring, insight, maenunLines, setAcctBiz, scheduleReminders, notifyTx, buildWidget, defaultData, migrate, viewState, handleUI, toCSV, main, Store, norm, won, dayKey, monthKey, isSpend, isOut, isIn, needsCat, uncategorized, pace, quietDays, net, sumAmt, hasItems, spendOnDay, EXCLUDE, UNKNOWN, BUY, SALE, PAYBACK, COLORS, VERSION }
} else {
  try { await main() } catch (e) {
    try { trail("결과: 오류: " + (e && e.message ? e.message : e)) } catch (e2) {}
    if (config.runsInApp) { TRAIL.done = true; const a = new Alert(); a.title = "가계부 오류"; a.message = String(e && e.message ? e.message : e) + "\n\n" + trailText() + "\n\n버전 " + VERSION; a.addAction("확인"); await a.present() }
  }
  TRAIL.done = true
  Script.complete()
}
