// 시험용 자료. 모두 지어낸 것입니다 (가게·상품·SKU·수량·금액 모두 가짜).
const zlib = require("zlib")

// 시험 기준 시각: 2026-12-26 09:10 (한국 시간). 시험은 TZ=Asia/Seoul 로 돕니다.
const NOW = new Date(2026, 11, 26, 9, 10).getTime()

const sku = (o) => Object.assign({ product_id: "70000001", option_id: "8" + o.sku.slice(1), grade: "NEW", winner: "아이템위너", rev7: o.q7 * 12000, rev30: o.q30 * 12000, doc: 20, coupangRecQty: "0", returns30d: "-", hidden: false, fullName: o.name }, o)
// 스냅샷 (다른 도구가 만들어 주는 JSON 과 같은 모양)
function snapshot() {
  return {
    generated_at: "2026-12-26 09:00", sync_time: "2026-12-25 23:05", source_excel: "inventory_health_sku_info_20261225230505.xlsx",
    hidden_skus: ["90000007"], hidden_groups: [],
    wh_logs: [
      { ts: "12/20 23:08", label: "포근 쿠션커버 (아이보리)", delta: -100, reason: "쿠팡 그로스 입고 자동 차감" },
      { ts: "12/19 19:10", label: "포근 쿠션커버 (아이보리)", delta: 300, reason: "직접 수정" },
    ],
    skus: [
      // 입고 필요(쿠팡 13일치·창고 200) + 급증(1.5배)
      sku({ sku: "90000001", cat: "쿠션커버", name: "포근 쿠션커버", opt: "아이보리", rgStock: 40, inbound: 0, whStock: 200, leadTimeDays: 14, unitCostKrw: 3000, q7: 21, q30: 60 }),
      // 발주 필요(총 20일치 <= 14+7)
      sku({ sku: "90000002", cat: "쿠션커버", name: "포근 쿠션커버", opt: "그레이", rgStock: 20, inbound: 0, whStock: 0, leadTimeDays: 14, unitCostKrw: 3000, q7: 7, q30: 30 }),
      // 넉넉함
      sku({ sku: "90000003", cat: "쿠션커버", name: "포근 쿠션커버", opt: "네이비", rgStock: 100, inbound: 30, whStock: 50, leadTimeDays: 14, unitCostKrw: 3200, q7: 2, q30: 15 }),
      // 신상품: 원가 미입력 + 급증(4.29배) + 발주 필요
      sku({ sku: "90000004", product_id: "70000002", cat: "방석", name: "말랑 방석", opt: "베이지", rgStock: 12, inbound: 0, whStock: 0, leadTimeDays: 21, unitCostKrw: 0, q7: 5, q30: 5 }),
      // 재고도 판매도 없음
      sku({ sku: "90000005", product_id: "70000002", cat: "방석", name: "말랑 방석", opt: "차콜", rgStock: 0, inbound: 0, whStock: 0, leadTimeDays: 21, unitCostKrw: 4000, q7: "-", q30: "-", rev7: 0, rev30: 0 }),
      // 춘절 대비(60일치: 연휴 뒤에 발주하면 늦음)
      sku({ sku: "90000006", product_id: "70000003", cat: "선반", name: "원목 선반", opt: "내추럴", rgStock: 60, inbound: 0, whStock: 60, leadTimeDays: 30, unitCostKrw: 15000, q7: 14, q30: 45 }),
      // 숨김
      sku({ sku: "90000007", product_id: "70000003", cat: "선반", name: "원목 선반", opt: "화이트", rgStock: 10, inbound: 0, whStock: 0, leadTimeDays: 30, unitCostKrw: 15000, q7: 0, q30: 2, hidden: true }),
    ],
  }
}

// 쿠팡 윙 '로켓그로스 재고현황' 엑셀과 같은 칸 순서의 표 (머리글 두 줄 + 내용)
const HEAD1 = ["No.", "등록상품 ID", "옵션 ID", "SKU ID", "등록상품명", "옵션명", "상품등급", "판매가능재고", "입고예정재고", "아이템위너", "매출", "", "판매수량", "", "재고예상 소진일(DOC)", "판매 예측", "", "", "추가입고 추천수량", "추가입고날짜", "재고예상 소진일", "이번달 누적보관료", "보관기간별 재고", "", "", "", "", "", "고객반품", "시즌관리", "상품등록일"]
const HEAD2 = ["", "", "", "", "", "", "", "", "", "", "지난 7일", "지난 30일", "지난 7일", "지난 30일", "", "1주", "5주", "10주", "", "", "", "", "1~30일", "31~45일", "46~60일", "61~120일", "121~180일", "181일 이상", "지난 30일", "", ""]
// r: { sku, pid, oid, name, opt, grade, rg, inb, q7, q30, rev7, rev30, doc, rec, ret, winner }
function gridRow(r, i) {
  const row = new Array(31).fill("")
  row[0] = i + 1; row[1] = r.pid || "70000001"; row[2] = r.oid || "8" + String(r.sku).slice(1); row[3] = r.sku
  row[4] = r.name; row[5] = r.opt; row[6] = r.grade || "NEW"; row[7] = r.rg; row[8] = r.inb
  row[9] = r.winner === false ? "아이템위너아님" : "아이템위너"
  row[10] = r.rev7 === undefined ? (r.q7 || 0) * 12000 : r.rev7; row[11] = r.rev30 === undefined ? (r.q30 || 0) * 12000 : r.rev30
  row[12] = r.q7 === undefined ? "-" : r.q7; row[13] = r.q30 === undefined ? "-" : r.q30
  row[14] = r.doc === undefined ? 20 : r.doc; row[18] = r.rec || 0; row[28] = r.ret === undefined ? "-" : r.ret; row[30] = "2026-11-01"
  return row
}
const grid = (rows) => [HEAD1, HEAD2].concat(rows.map(gridRow))
// 스냅샷 직후의 윙 엑셀 내용 (바뀐 것 없음)
const baseRows = () => [
  { sku: "90000001", name: "포근 쿠션커버 45x45 솜 포함 거실 소파", opt: "아이보리", rg: 40, inb: 0, q7: 21, q30: 60 },
  { sku: "90000002", name: "포근 쿠션커버 45x45 솜 포함 거실 소파", opt: "그레이", rg: 20, inb: 0, q7: 7, q30: 30 },
  { sku: "90000003", name: "포근 쿠션커버 45x45 솜 포함 거실 소파", opt: "네이비", rg: 100, inb: 30, q7: 2, q30: 15 },
  { sku: "90000004", pid: "70000002", name: "말랑 방석 사계절 의자 방석", opt: "베이지", rg: 12, inb: 0, q7: 5, q30: 5 },
  { sku: "90000005", pid: "70000002", name: "말랑 방석 사계절 의자 방석", opt: "차콜", rg: 0, inb: 0 },
  { sku: "90000006", pid: "70000003", name: "원목 선반 벽걸이 3단", opt: "내추럴", rg: 60, inb: 0, q7: 14, q30: 45 },
  { sku: "90000007", pid: "70000003", name: "원목 선반 벽걸이 3단", opt: "화이트", rg: 10, inb: 0, q7: 0, q30: 2 },
  { sku: "90000099", name: "포근 쿠션커버 45x45 솜 포함 거실 소파", opt: "아이보리", grade: "RETURN_A", rg: 3, inb: 0 },   // 반품 등급: 추적하지 않음
]

// ---------- 아주 작은 xlsx 만들기 (시험용) ----------
function zip(files) {
  const parts = [], central = []
  let off = 0
  for (const [name, text, store] of files) {
    const raw = Buffer.from(text, "utf8"), data = store ? raw : zlib.deflateRawSync(raw), nm = Buffer.from(name, "utf8")
    const head = Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(store ? 0 : 8, 8)
    head.writeUInt32LE(zlib.crc32(raw), 14); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(nm.length, 26)
    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(0x0800, 8); cd.writeUInt16LE(store ? 0 : 8, 10)
    cd.writeUInt32LE(zlib.crc32(raw), 16); cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(raw.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(off, 42)
    parts.push(head, nm, data); central.push(cd, nm)
    off += 30 + nm.length + data.length
  }
  const cdBuf = Buffer.concat(central), end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(off, 16)
  return Buffer.concat(parts.concat(cdBuf, end))
}
const xesc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const colName = (i) => { let s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s }
// mode "shared": 글자는 공유 문자열 표로 (엑셀이 저장하는 방식) · "inline": 칸 안에 바로 (서버가 만들어 주는 파일에 흔한 방식)
function xlsx(table, mode) {
  const shared = [], idx = {}
  const cell = (v, r, c) => {
    const ref = colName(c) + (r + 1)
    if (v === "" || v === undefined || v === null) return ""
    if (typeof v === "number") return `<c r="${ref}"><v>${v}</v></c>`
    if (mode === "inline") return `<c r="${ref}" t="inlineStr"><is><t>${xesc(v)}</t></is></c>`
    if (idx[v] === undefined) { idx[v] = shared.length; shared.push(v) }
    return `<c r="${ref}" t="s"><v>${idx[v]}</v></c>`
  }
  const rows = table.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => cell(v, r, c)).join("")}</row>`).join("")
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
  const files = [
    ["[Content_Types].xml", X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>', true],
    ["xl/workbook.xml", X + `<workbook xmlns="${NS}"><sheets><sheet name="Excel Data" sheetId="1"/></sheets></workbook>`],
    ["xl/worksheets/sheet1.xml", X + `<worksheet xmlns="${NS}"><sheetData>${rows}</sheetData></worksheet>`],
  ]
  if (mode !== "inline") files.push(["xl/sharedStrings.xml", X + `<sst xmlns="${NS}">${shared.map((s) => `<si><t>${xesc(s)}</t></si>`).join("")}</sst>`])
  return zip(files)
}

module.exports = { NOW, snapshot, grid, gridRow, baseRows, xlsx, HEAD1, HEAD2 }
