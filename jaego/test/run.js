// 계산 규칙과 앱 본체를 시험합니다.  사용: node build.js && node test/run.js
process.env.TZ = "Asia/Seoul"
const fs = require("fs")
const os = require("os")
const path = require("path")
const { load, run, widgetTexts } = require("./mock")
const F = require("./fixtures")

let pass = 0, fail = 0
const ok = (name, cond, info) => { if (cond) pass++; else { fail++; console.log("FAIL", name, info === undefined ? "" : JSON.stringify(info)) } }
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b })
const near = (name, a, b) => ok(name, Math.abs(a - b) < 1e-6, { got: a, want: b })
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "jaego-"))
const DAY = 86400000

;(async () => {
  const { api } = await load({ dir: tmp() })
  const C = api.Core
  const NOW = F.NOW
  const st0 = () => C.fromSnapshot(F.snapshot(), null)
  const M = (st, id) => C.metrics(C.find(st, id), NOW)

  // ---------- 숫자 읽기 ----------
  eq("int: 쉼표", C.int("1,234"), 1234)
  eq("int: '-' 는 0", C.int("-"), 0)
  eq("int: 음수", C.int("-4"), -4)
  eq("int: 빈칸", C.int(""), 0)
  eq("int: 소수", C.int("34.0"), 34)
  eq("pos: 음수는 0", C.pos(-4), 0)
  eq("won", C.won(13303950), "13,303,950")
  eq("엑셀 이름의 시각", C.stampFromName("inventory_health_sku_info_20261225230505.xlsx"), "2026-12-25 23:05")
  eq("시각 읽기", C.parseStamp("2026-12-25 23:05"), new Date(2026, 11, 25, 23, 5).getTime())

  // ---------- 스냅샷 불러오기 ----------
  const st = st0()
  eq("스냅샷: 상품 수", st.skus.length, 7)
  eq("스냅샷: 숨김", st.hiddenSkus, ["90000007"])
  eq("스냅샷: 동기화 시각", st.syncTime, "2026-12-25 23:05")
  eq("스냅샷: 기록", st.whLogs.length, 2)
  eq("스냅샷: '-' 판매는 0", [C.find(st, "90000005").q7, C.find(st, "90000005").q30], [0, 0])
  eq("스냅샷: 기본은 화이트", st.theme, "light")
  let threw = false
  try { C.fromSnapshot({ hello: 1 }, null) } catch (e) { threw = true }
  ok("스냅샷이 아니면 거절", threw)
  const kept = C.fromSnapshot(F.snapshot(), { store: "하늘상회", theme: "dark", syncs: [{ at: "x" }] })
  eq("불러와도 가게 이름·화면 모드는 그대로", [kept.store, kept.theme, kept.syncs.length], ["하늘상회", "dark", 1])

  // ---------- 1. 판매 속도 ----------
  let m = M(st, "90000001")
  near("속도: d7 = q7/7", m.d7, 3); near("속도: d30 = q30/30", m.d30, 2); near("속도: 큰 쪽", m.vel, 3)
  m = M(st, "90000003")
  near("속도: 30일이 더 빠르면 30일", m.vel, 0.5)
  // ---------- 3. 급증 ----------
  ok("급증: 1.5배", M(st, "90000001").surge)
  ok("급증 아님: 1.0배", !M(st, "90000002").surge)
  ok("급증 아님: 1.33배", !M(st, "90000006").surge)
  near("급증: 신상품(q7=q30)은 4.29배", M(st, "90000004").ratio, 30 / 7)
  ok("급증: 신상품", M(st, "90000004").surge)
  ok("급증 아님: 7일 판매 3개 미만", !C.metrics({ q7: 2, q30: 2, rgStock: 10, grade: "NEW" }, NOW).surge)
  ok("급증: 경계 1.4배 (q7 49, q30 150)", C.metrics({ q7: 49, q30: 150, rgStock: 10, grade: "NEW" }, NOW).surge)
  ok("급증 아님: 1.39배", !C.metrics({ q7: 139, q30: 429, rgStock: 10, grade: "NEW" }, NOW).surge)
  // ---------- 4. 중국 발주 필요 ----------
  m = M(st, "90000002")
  near("발주: 총 재고 일수", m.daysTotal, 20); ok("발주 필요: 20일 <= 14+7", m.order)
  ok("발주 불필요: 80일", !M(st, "90000001").order)
  ok("발주: 경계 21일", C.metrics({ rgStock: 21, q7: 7, q30: 30, leadTimeDays: 14, grade: "NEW" }, NOW).order)
  ok("발주 아님: 22일", !C.metrics({ rgStock: 22, q7: 7, q30: 30, leadTimeDays: 14, grade: "NEW" }, NOW).order)
  ok("발주: 리드타임 21일이면 28일까지", C.metrics({ rgStock: 28, q7: 7, q30: 30, leadTimeDays: 21, grade: "NEW" }, NOW).order)
  ok("발주: 창고·입고중도 총 재고에 포함", !C.metrics({ rgStock: 5, inbound: 10, whStock: 10, q7: 7, q30: 30, leadTimeDays: 14, grade: "NEW" }, NOW).order)
  ok("발주 아님: 판매 없음", !M(st, "90000005").order)
  eq("리드타임 기본 14일", C.metrics({ rgStock: 1, q7: 1, q30: 1 }, NOW).lead, 14)
  // ---------- 5. 쿠팡 입고 필요 ----------
  m = M(st, "90000001")
  near("입고: 쿠팡 쪽 일수", m.daysCoupang, 40 / 3); ok("입고 필요: 13일 & 창고 있음", m.inbound)
  ok("입고 아님: 창고 0", !M(st, "90000002").inbound)
  ok("입고 아님: 쿠팡 30일치", !M(st, "90000006").inbound)
  ok("입고: 경계 14일", C.metrics({ rgStock: 10, inbound: 4, whStock: 1, q7: 7, q30: 30, grade: "NEW" }, NOW).inbound)
  ok("입고 아님: 15일", !C.metrics({ rgStock: 10, inbound: 5, whStock: 1, q7: 7, q30: 30, grade: "NEW" }, NOW).inbound)
  // ---------- 6. 원가 미입력 ----------
  ok("원가 미입력: 신상품", M(st, "90000004").costMissing)
  ok("원가 있음", !M(st, "90000001").costMissing)
  ok("원가 미입력 아님: 재고도 판매도 없음", !C.metrics({ grade: "NEW", rgStock: 0, q30: 0, unitCostKrw: 0 }, NOW).costMissing)
  ok("원가 미입력: 재고는 없지만 판매 있음", C.metrics({ grade: "NEW", rgStock: 0, q30: 3, unitCostKrw: 0 }, NOW).costMissing)
  ok("원가 미입력 아님: 신품 등급이 아님", !C.metrics({ grade: "RETURN_A", rgStock: 3, q30: 3, unitCostKrw: 0 }, NOW).costMissing)
  eq("원가는 추정하지 않음 (0 그대로)", M(st, "90000004").capital, 0)
  // ---------- 7. 묶인 자본 ----------
  m = M(st, "90000001")
  eq("자본: SKU", [m.capital, m.capCoupang, m.capWh], [720000, 120000, 600000])
  const sum = C.summary(st, NOW)
  eq("자본: 전체", [sum.capital, sum.capCoupang, sum.capWh], [3156000, 1496000, 1660000])
  eq("자본: 쿠팡 + 창고 = 전체", sum.capCoupang + sum.capWh, sum.capital)
  eq("요약: 숨긴 상품 제외", [sum.count, sum.active, sum.units], [6, 5, 572])
  eq("요약: 판매", [sum.q7, sum.q30, sum.rev7, sum.rev30], [49, 155, 588000, 1860000])
  eq("요약: 발주", sum.order.map((x) => x.s.sku), ["90000002", "90000004"])
  eq("요약: 입고", sum.inbound.map((x) => x.s.sku), ["90000001"])
  eq("요약: 급증", sum.surge.map((x) => x.s.sku), ["90000001", "90000004"])
  eq("요약: 원가 미입력", sum.costMissing.map((x) => x.s.sku), ["90000004"])
  eq("요약: 카테고리 (자본 큰 순)", sum.cats.map((c) => [c.cat, c.units, c.capital]), [["선반", 120, 1800000], ["쿠션커버", 440, 1356000], ["방석", 12, 0]])
  // ---------- 춘절 ----------
  eq("춘절: 1월 중순까지 남은 날", sum.cny.daysToOrderBy, 21)
  eq("춘절 대비 (발주 필요인 것은 빼고)", sum.cnyRisk.map((x) => x.s.sku), ["90000006"])
  ok("춘절 대비 아님: 80일치", !M(st, "90000001").cny)
  ok("춘절이 지나면 알림 없음", C.cnyInfo(new Date(2027, 1, 14, 9, 0).getTime()) === null)
  ok("너무 이르면 알림 없음", C.cnyInfo(new Date(2026, 6, 1).getTime()) === null)
  ok("춘절 지나면 배지 없음", !C.metrics(C.find(st, "90000006"), new Date(2027, 1, 20).getTime()).cny)

  // ---------- 엑셀 읽기 ----------
  const rows = C.rowsFromGrid(F.grid(F.baseRows()))
  eq("엑셀: 줄 수", rows.length, 8)
  eq("엑셀: 첫 줄", [rows[0].sku, rows[0].product_id, rows[0].opt, rows[0].grade, rows[0].rgStock, rows[0].inbound, rows[0].q7, rows[0].q30, rows[0].rev30], ["90000001", "70000001", "아이보리", "NEW", 40, 0, 21, 60, 720000])
  eq("엑셀: '-' 판매는 0", [rows[4].q7, rows[4].q30, rows[4].returns30d], [0, 0, 0])
  eq("엑셀: 위너", rows[0].winner, "아이템위너")
  const shifted = F.grid(F.baseRows()).map((r) => ["x"].concat(r))
  eq("엑셀: 칸이 한 칸 밀려 있어도", C.rowsFromGrid(shifted)[2].rgStock, 100)
  const strGrid = F.grid(F.baseRows()).map((r) => r.map((v) => (typeof v === "number" ? v.toLocaleString("en-US") + (v % 1 ? "" : "") : v)))
  eq("엑셀: 숫자가 글자('1,234')여도", C.rowsFromGrid(strGrid)[0].rev30, 720000)
  eq("엑셀: 숫자 SKU 가 '90000001.0' 이어도", C.rowsFromGrid(F.grid([{ sku: "90000001.0", name: "가", opt: "나", rg: 1, inb: 0 }]))[0].sku, "90000001")
  threw = false
  try { C.rowsFromGrid([["이름", "수량"], ["가", 1]]) } catch (e) { threw = true }
  ok("엑셀: 윙 파일이 아니면 거절", threw)

  // ---------- 2. 동기화 · 창고 자동 차감 ----------
  const meta = (extra) => Object.assign({ now: NOW, syncTime: "2026-12-26 09:00", source: "inventory_health_sku_info_20261226090000.xlsx" }, extra)
  const sync = (state, change, extra) => C.applySync(state, C.rowsFromGrid(F.grid(F.baseRows().map((r) => Object.assign(r, change[r.sku] || {})).concat(change.add || []))), meta(extra))
  // 바뀐 것 없음
  let r = sync(st, {})
  eq("동기화: 변동 없음", [r.report.updated.length, r.report.deducted.length, r.report.added.length, r.report.review.length, r.report.skipped, r.report.total], [0, 0, 0, 0, 1, 8])
  eq("동기화: 원래 상태는 건드리지 않음", C.find(st, "90000001").fullName, "포근 쿠션커버")
  eq("동기화: 등록상품명 갱신", C.find(r.state, "90000001").fullName, "포근 쿠션커버 45x45 솜 포함 거실 소파")
  eq("동기화: 표시 이름·분류·원가·리드타임은 그대로", [C.find(r.state, "90000006").name, C.find(r.state, "90000006").cat, C.find(r.state, "90000006").unitCostKrw, C.find(r.state, "90000006").leadTimeDays], ["원목 선반", "선반", 15000, 30])
  eq("동기화: 시각·출처", [r.state.syncTime, r.state.sourceExcel, r.state.syncs.length], ["2026-12-26 09:00", "inventory_health_sku_info_20261226090000.xlsx", 1])
  // A. 입고중 증가 → 그만큼 창고에서 차감
  r = sync(st, { "90000001": { rg: 35, inb: 150 } })
  eq("차감 A: 창고 200 → 50", C.find(r.state, "90000001").whStock, 50)
  eq("차감 A: 기록", r.state.whLogs[0], { ts: "12/26 09:10", label: "포근 쿠션커버 (아이보리)", delta: -150, reason: "쿠팡 그로스 입고 자동 차감", sku: "90000001", todo: 0 })
  eq("차감 A: 보고", r.report.deducted, [{ sku: "90000001", label: "포근 쿠션커버 (아이보리)", qty: 150, from: 200, to: 50 }])
  eq("차감 A: 쿠팡 수치 반영", [C.find(r.state, "90000001").rgStock, C.find(r.state, "90000001").inbound], [35, 150])
  eq("차감 A: 기록은 최신이 맨 위", r.state.whLogs.length, 3)
  // B. 입고중이 판매가능으로 전환 → 다시 차감하지 않음
  const afterA = r.state
  r = C.applySync(afterA, C.rowsFromGrid(F.grid(F.baseRows().map((x) => (x.sku === "90000001" ? Object.assign(x, { rg: 180, inb: 0 }) : x)))), meta({ now: NOW + DAY }))
  eq("차감 B: 입고 완료는 이중 차감 없음", [C.find(r.state, "90000001").whStock, r.report.deducted.length, r.report.review.length], [50, 0, 0])
  // B'. 입고중 일부만 전환 + 새로 더 보냄 (입고중 150 → 180)
  r = C.applySync(afterA, C.rowsFromGrid(F.grid(F.baseRows().map((x) => (x.sku === "90000001" ? Object.assign(x, { rg: 35, inb: 180 }) : x)))), meta())
  eq("차감 B': 늘어난 만큼만", [C.find(r.state, "90000001").whStock, r.report.deducted[0].qty], [20, 30])
  // C. 입고중 증가 없이 순증가 → 차감
  r = sync(st, { "90000003": { rg: 140, inb: 30 } })
  eq("차감 C: 순증가 40 → 창고 50 → 10", [C.find(r.state, "90000003").whStock, r.state.whLogs[0].delta, r.state.whLogs[0].reason], [10, -40, "쿠팡 그로스 입고 자동 차감"])
  // C'. 창고보다 많이 늘면 0 까지만 (음수 없음)
  r = sync(st, { "90000003": { rg: 160, inb: 30 } })
  eq("차감 C': 0 밑으로 내려가지 않음", [C.find(r.state, "90000003").whStock, r.report.deducted[0].qty, r.report.short[0].qty], [0, 50, 10])
  // D. 소폭 증가(취소·반품 재입고) → 차감하지 않고 기록에 남김
  r = sync(st, { "90000001": { rg: 42, inb: 0 } })
  eq("소폭 D: 창고 그대로", C.find(r.state, "90000001").whStock, 200)
  eq("소폭 D: 기록에 남음", [r.state.whLogs[0].delta, r.state.whLogs[0].todo, r.state.whLogs[0].reason, r.report.review.length, r.report.deducted.length], [0, 2, C.REVIEW_REASON, 1, 0])
  const dState = r.state
  eq("소폭 D: 확인 → 창고에서 빼기", [C.confirmReview(dState, 0, NOW), C.find(dState, "90000001").whStock, dState.whLogs[0].delta, dState.whLogs[0].todo], [2, 198, -2, 0])
  r = sync(st, { "90000001": { rg: 43, inb: 0 } })
  C.dismissReview(r.state, 0)
  eq("소폭 D: 재입고로 확인 → 그대로", [C.find(r.state, "90000001").whStock, r.state.whLogs[0].todo], [200, 0])
  r = sync(st, { "90000001": { rg: 43, inb: 0 } })
  eq("소폭 경계: 3개까지는 차감 안 함", r.report.deducted.length, 0)
  r = sync(st, { "90000001": { rg: 44, inb: 0 } })
  eq("소폭 경계: 4개부터 차감", [r.report.deducted[0].qty, C.find(r.state, "90000001").whStock], [4, 196])
  // 창고 재고가 없으면 뺄 것도, 남길 기록도 없음
  r = sync(st, { "90000002": { rg: 22, inb: 0 } })
  eq("창고 0: 소폭 증가 기록 없음", [r.report.review.length, r.state.whLogs.length], [0, 2])
  r = sync(st, { "90000002": { rg: 20, inb: 100 } })
  eq("창고 0: 입고중이 늘어도 차감 기록 없음", [r.report.deducted.length, r.state.whLogs.length, C.find(r.state, "90000002").whStock, r.report.short[0].qty], [0, 2, 0, 100])
  // 팔려서 줄어든 것은 차감 없음
  r = sync(st, { "90000001": { rg: 30, inb: 0 }, "90000006": { rg: 55, inb: 0 } })
  eq("판매로 감소: 차감 없음", [r.report.deducted.length, r.report.updated.length, C.find(r.state, "90000001").whStock], [0, 2, 200])
  // E. 새 상품
  r = sync(st, { add: [{ sku: "90000008", pid: "70000002", name: "말랑 방석 사계절 의자 방석", opt: "핑크", rg: 30, inb: 0 }, { sku: "90000009", pid: "70000009", name: "포근 쿠션커버 러그 세트", opt: "단품", rg: 0, inb: 40 }, { sku: "90000010", pid: "70000010", name: "아직 안 파는 상품", opt: "단품", rg: 0, inb: 0 }] })
  eq("새 상품: 추가", r.report.added.map((x) => x.sku), ["90000008", "90000009"])
  const n8 = C.find(r.state, "90000008")
  eq("새 상품: 같은 등록상품의 이름·분류·리드타임을 따름", [n8.name, n8.cat, n8.opt, n8.leadTimeDays], ["말랑 방석", "방석", "핑크", 21])
  eq("새 상품: 원가는 0 (추정 안 함), 창고 0", [n8.unitCostKrw, n8.whStock], [0, 0])
  ok("새 상품: 원가 입력 요청", C.metrics(n8, NOW).costMissing)
  eq("새 상품: 형제가 없으면 이름으로 분류 추정", [C.find(r.state, "90000009").name, C.find(r.state, "90000009").cat], ["포근 쿠션커버 러그 세트", "쿠션커버"])
  ok("새 상품: 재고도 판매도 없으면 추적 안 함", !C.find(r.state, "90000010"))
  ok("반품 등급은 추적 안 함", !C.find(r.state, "90000099"))
  eq("새 상품: 건너뛴 줄", r.report.skipped, 2)
  // 빈 상태에서 엑셀만으로 시작
  r = C.applySync(C.emptyState(), rows, meta())
  eq("빈 상태 + 엑셀: 신품이고 재고·판매 있는 것만", r.state.skus.map((x) => x.sku), ["90000001", "90000002", "90000003", "90000004", "90000006", "90000007"])
  eq("빈 상태 + 엑셀: 창고 차감 없음", [r.report.deducted.length, r.state.whLogs.length], [0, 0])
  // 스냅샷의 쿠팡 수치만 반영
  const snap2 = F.snapshot(); snap2.skus[0].inbound = 120; snap2.skus[0].whStock = 999; snap2.skus[0].unitCostKrw = 1
  r = C.applySync(st, C.rowsFromSnapshot(snap2), meta())
  eq("스냅샷 수치만: 쿠팡 수치 반영 + 자동 차감, 원가는 그대로", [C.find(r.state, "90000001").inbound, C.find(r.state, "90000001").whStock, C.find(r.state, "90000001").unitCostKrw], [120, 80, 3000])

  // ---------- 직접 고치기 ----------
  const e = st0()
  eq("창고 수정: 변화량", C.setWh(e, "90000002", 150, "중국 입고", NOW), 150)
  eq("창고 수정: 기록", e.whLogs[0], { ts: "12/26 09:10", label: "포근 쿠션커버 (그레이)", delta: 150, reason: "중국 입고", sku: "90000002", todo: 0 })
  eq("창고 수정: 같은 값이면 기록 없음", [C.setWh(e, "90000002", 150, "", NOW), e.whLogs.length], [0, 3])
  ok("창고 수정 뒤: 발주 필요 해제", !C.metrics(C.find(e, "90000002"), NOW).order && !C.metrics(C.find(e, "90000002"), NOW).inbound)
  C.setCost(e, "90000004", "5,500"); C.setLead(e, "90000004", 0)
  eq("원가·리드타임 수정", [C.find(e, "90000004").unitCostKrw, C.find(e, "90000004").leadTimeDays, C.metrics(C.find(e, "90000004"), NOW).costMissing], [5500, 14, false])
  C.hideSku(e, "90000006", true)
  eq("숨기기: 합계에서 빠짐", C.summary(e, NOW).cats.map((c) => c.cat).indexOf("선반"), -1)
  C.hideSku(e, "90000006", false); C.hideGroup(e, "포근 쿠션커버", true)
  eq("묶음 숨기기", C.summary(e, NOW).list.map((x) => x.s.sku), ["90000004", "90000005", "90000006"])
  C.hideGroup(e, "포근 쿠션커버", false)
  const added = C.addCustom(e, { name: "새 상품", opt: "단품", cat: "기타", whStock: 30, unitCostKrw: 2000 }, NOW)
  eq("직접 추가", [added.custom, added.whStock, added.leadTimeDays, C.metrics(added, NOW).capital], [true, 30, 14, 60000])
  threw = false
  try { C.addCustom(e, { name: "중복", sku: "90000001" }, NOW) } catch (x) { threw = true }
  ok("직접 추가: 같은 SKU 거절", threw)
  C.setInfo(e, added.sku, { name: "새 이름", opt: "", cat: "잡화" })
  eq("이름·분류 수정", [C.find(e, added.sku).name, C.find(e, added.sku).opt, C.find(e, added.sku).cat], ["새 이름", "", "잡화"])
  C.removeSku(e, added.sku)
  ok("삭제", !C.find(e, added.sku))

  // ---------- 내보내기 → 다시 불러오기 ----------
  const back = C.fromSnapshot(JSON.parse(JSON.stringify(C.toSnapshot(st, NOW))), null)
  eq("내보낸 스냅샷을 다시 불러오면 같음", [back.skus, back.hiddenSkus, back.syncTime], [st.skus, st.hiddenSkus, st.syncTime])
  eq("내보내기: 같은 모양", Object.keys(C.toSnapshot(st, NOW)), ["generated_at", "sync_time", "source_excel", "hidden_skus", "hidden_groups", "wh_logs", "skus"])
  eq("저장본 다시 읽기(migrate)", C.migrate(JSON.parse(JSON.stringify(st))).skus, st.skus)
  eq("망가진 저장본도 안전하게", C.migrate({ skus: [null, { sku: "" }, { sku: "1", whStock: -5, leadTimeDays: "x" }], theme: "pink" }), Object.assign(C.emptyState(), { skus: [C.normSku({ sku: "1" })] }))

  // ---------- 앱 본체: 저장 ----------
  {
    const dir = tmp(), { api: a, env } = await load({ dir })
    a.Store.init()
    eq("처음엔 빈 상태", (await a.Store.load()).skus.length, 0)
    eq("저장", (await a.handleUI({ type: "save", data: st })).ok, 1)
    eq("저장한 것을 다시 읽음", (await a.Store.load()).skus, st.skus)
    ok("이상한 내용은 저장하지 않음", !!(await a.handleUI({ type: "save", data: { hello: 1 } })).err)
    const p = path.join(dir, "jaego-data", "data.json")
    const old = new Date(Date.now() - 2 * DAY); fs.utimesSync(p, old, old)
    const st2 = JSON.parse(JSON.stringify(st)); st2.store = "하늘상회"
    await a.handleUI({ type: "save", data: st2 })
    ok("백업 파일", fs.existsSync(path.join(dir, "jaego-data", "data.backup.json")))
    ok("날짜별 보관", fs.readdirSync(path.join(dir, "jaego-data", "backup")).length === 1)
    fs.writeFileSync(p, "{broken")
    eq("본 파일이 깨지면 백업에서", (await a.Store.load()).skus.length, 7)
    fs.writeFileSync(path.join(dir, "jaego-data", "data.backup.json"), "{broken")
    threw = false
    try { await a.Store.load() } catch (x) { threw = true }
    ok("둘 다 깨지면 덮어쓰지 않고 알림", threw)
    // 파일 고르기 · 붙여넣기 · 내보내기
    const xl = path.join(dir, "inventory_health_sku_info_20261226090000.xlsx"), js = path.join(dir, "snap.json"), txt = path.join(dir, "memo.txt")
    fs.writeFileSync(xl, F.xlsx(F.grid(F.baseRows()))); fs.writeFileSync(js, JSON.stringify(F.snapshot())); fs.writeFileSync(txt, "hi")
    const pick = async (file) => (await load({ dir, pick: file })).api
    let f = (await (async () => { const b = await pick(xl); b.Store.init(); return b.handleUI({ type: "pick" }) })()).file
    eq("고르기: 엑셀은 base64", [f.name, f.kind, Buffer.from(f.b64, "base64").length], ["inventory_health_sku_info_20261226090000.xlsx", "xlsx", fs.statSync(xl).size])
    f = (await (async () => { const b = await pick(js); b.Store.init(); return b.handleUI({ type: "pick" }) })()).file
    eq("고르기: 스냅샷은 글자", [f.kind, JSON.parse(f.text).skus.length], ["json", 7])
    f = (await (async () => { const b = await pick(txt); b.Store.init(); return b.handleUI({ type: "pick" }) })()).file
    ok("고르기: 다른 파일은 거절", !!f.err)
    eq("고르기: 취소", (await a.handleUI({ type: "pick" })).cancel, 1)
    env.pasteboard = "붙여넣을 글"
    eq("붙여넣기", (await a.handleUI({ type: "paste" })).text, "붙여넣을 글")
    await a.handleUI({ type: "export", name: "inventory_snapshot_202612260910.json", text: '{"skus":[]}' })
    eq("내보내기: 파일 + 복사", [fs.readFileSync(path.join(dir, "jaego-data", "export", "inventory_snapshot_202612260910.json"), "utf8"), env.pasteboard], ['{"skus":[]}', '{"skus":[]}'])
    // 받은 파일 폴더
    eq("받은 파일 폴더: 처음엔 비어 있고 폴더가 생김", [(await a.Store.inboxFiles()).length, fs.existsSync(path.join(dir, "jaego-data", "inbox"))], [0, true])
    fs.copyFileSync(xl, path.join(dir, "jaego-data", "inbox", path.basename(xl))); fs.writeFileSync(path.join(dir, "jaego-data", "inbox", "메모.txt"), "x")
    const inbox = await a.Store.inboxFiles()
    eq("받은 파일 폴더: 엑셀을 찾음", inbox.map((x) => [x.name, x.kind, x.from]), [[path.basename(xl), "xlsx", "inbox"]])
    eq("다시 보기", (await a.handleUI({ type: "refresh" })).inbox.length, 1)
    await a.handleUI({ type: "inboxdone", name: path.basename(xl) })
    eq("받은 파일 폴더: 반영한 파일은 done 으로", [(await a.Store.inboxFiles()).length, fs.existsSync(path.join(dir, "jaego-data", "inbox", "done", path.basename(xl)))], [0, true])
  }
  // ---------- 앱 본체: 업데이트 ----------
  {
    const dir = tmp(), code = fs.readFileSync(require("./mock").CODE_PATH, "utf8")
    fs.writeFileSync(path.join(dir, "재고관제.js"), code)
    let b = (await load({ dir, request: () => code })).api; b.Store.init()
    ok("업데이트: 이미 최신", /이미 최신/.test(await b.selfUpdate()))
    const next = code.replace(/const VERSION = "[^"]+"/, 'const VERSION = "9.9.9"')
    b = (await load({ dir, request: () => next })).api; b.Store.init()
    ok("업데이트: 새 버전", /9\.9\.9/.test(await b.selfUpdate()))
    eq("업데이트: 파일 교체", fs.readFileSync(path.join(dir, "재고관제.js"), "utf8"), next)
    b = (await load({ dir, request: () => "<html>404</html>" })).api; b.Store.init()
    threw = false
    try { await b.selfUpdate() } catch (x) { threw = true }
    ok("업데이트: 이상한 응답은 거절", threw && fs.readFileSync(path.join(dir, "재고관제.js"), "utf8") === next)
  }
  // ---------- 처음부터 끝까지 실행 ----------
  {
    const dir = tmp()
    let env = await run({ dir, config: { runsInApp: true } })
    eq("앱: 화면을 한 번 띄우고 끝남", [env.presented, env.completed, env.alerts.length], [1, true, 0])
    ok("앱: 화면에 빈 상태가 들어 있음", env.webviews[0].html.indexOf('"skus":[]') > 0 && env.webviews[0].html.indexOf("/*__DATA__*/null") < 0)
    ok("앱: 화면에 계산 규칙이 들어 있음", env.webviews[0].html.indexOf("const Core = (") > 0 && env.webviews[0].html.indexOf("/*__CORE__*/") < 0)
    const { api: a } = await load({ dir }); a.Store.init(); a.Store.save(st)
    const xl = path.join(dir, "inventory_health_sku_info_20261226090000.xlsx"); fs.writeFileSync(xl, F.xlsx(F.grid(F.baseRows())))
    env = await run({ dir, config: { runsInApp: true }, args: { fileURLs: ["file://" + encodeURI(xl)] } })
    const boot = JSON.parse(/var BOOT = (\{.*\});/.exec(env.webviews[0].html)[1])
    eq("앱: 저장된 재고 + 공유받은 파일이 화면에 들어감", [boot.state.skus.length, boot.inbox.length, boot.inbox[0].kind, boot.inbox[0].from], [7, 1, "xlsx", "share"])
    env = await run({ dir, config: { runsInWidget: true, widgetFamily: "small" } })
    const texts = widgetTexts(env.widget)
    ok("위젯: 할 일 수", texts.indexOf("할 일 3건") >= 0 && texts.indexOf("동기화 12-25 23:05") >= 0, texts)
    env = await run({ dir: tmp(), config: { runsInWidget: true, widgetFamily: "small" } })
    ok("위젯: 빈 상태", widgetTexts(env.widget).indexOf("앱을 열어 재고를 불러오세요") >= 0)
    fs.writeFileSync(path.join(dir, "jaego-data", "data.json"), "{broken"); fs.rmSync(path.join(dir, "jaego-data", "data.backup.json"), { force: true })
    env = await run({ dir, config: { runsInApp: true } })
    eq("앱: 저장본이 깨졌으면 띄우지 않고 알림", [env.presented, env.alerts.length], [0, 1])
    env = await run({ dir: tmp(), config: { runsInApp: true }, WebView: class { loadHTML() { return new Promise(() => {}) } evaluateJavaScript() { return new Promise(() => {}) } present() { return Promise.resolve() } } })
    ok("앱: 화면이 만들어지지 않으면 알림", env.alerts.length === 1 && /만들지 못했어요/.test(env.alerts[0].title), env.alerts)
  }
  // 쿠팡 윙에서 가져오기: 앱 본체 쪽 (화면까지 눌러 보는 시험은 test/preview.js)
  {
    // 가짜 윙 화면: 정해 둔 상태만 돌려줍니다
    const wingView = (state, log) => class {
      async loadURL(u) { log.push("load " + u) }
      async evaluateJavaScript(js, wait) { log.push(wait ? "collect" : /__jg\.click/.test(js) ? "click" : /__jg\.diag/.test(js) ? "diag" : "state"); return wait ? JSON.stringify({ b64: "" }) : JSON.stringify(state) }
      present() { log.push("present"); return Promise.resolve() }
    }
    const a = await load({ dir: tmp() })
    eq("윙: 기본 주소는 로켓그로스 재고현황", a.api.WING_URL, "https://wing.coupang.com/tenants/rfm-inventory/management/list")
    ok("윙: 윙 화면 코드는 윙 사이트에서만 동작하게 묶임", /var HOST = "wing\.coupang\.com"/.test(a.api.wingJS("__jg.state()")) && /PATH = "\/tenants\/rfm-inventory\/"/.test(a.api.wingJS("__jg.state()")) && !/__HOST__|__PATH__/.test(a.api.wingJS("__jg.state()")))
    ok("윙: 윙 화면 코드에 저장·전송하는 곳이 없음", !/localStorage|sendBeacon|document\.cookie|WebSocket/.test(a.api.wingJS("__jg.state()")))

    let log = []
    const b = await load({ dir: tmp(), WebView: wingView({ href: "https://xauth.example/login", logged: false, pw: true, ready: "complete" }, log) })
    eq("윙: 로그인 화면이면 로그인 안내만", await b.api.handleUI({ type: "wing", step: "auto" }), { need: "login" })
    ok("윙: 로그인 화면에서는 아무것도 누르지 않음", !log.includes("click") && !log.includes("collect"), log)
    ok("윙: 정해진 주소 하나만 엶", log.filter((x) => /^load /.test(x)).join() === "load https://wing.coupang.com/tenants/rfm-inventory/management/list", log)

    log = []
    const c = await load({ dir: tmp(), WebView: wingView({ href: "https://wing.coupang.com/x", logged: true, on: true, ready: "complete" }, log) })
    eq("윙: 단추를 못 찾으면 직접 눌러 달라고 안내", await c.api.handleUI({ type: "wing", step: "auto" }), { need: "manual" })
    ok("윙: 못 찾았으면 누르지 않음", !log.includes("click"), log)
    eq("윙: 바로 닫히면(못 띄움) 다른 방법 안내", await c.api.handleUI({ type: "wing", step: "open" }), { need: "close" })
    eq("윙: 닫은 뒤에 열기 예약", [await c.api.handleUI({ type: "wing", step: "later" }), c.api.Wing.afterClose], [{ later: 1 }, true])
    const dg = await c.api.handleUI({ type: "wing", step: "diag" })
    ok("윙: 진단은 클립보드로만", /복사/.test(dg.toast) && JSON.parse(c.env.pasteboard).app === c.api.VERSION, c.env.pasteboard)

    const d = await load({ dir: tmp(), WebView: class { loadURL() { return new Promise(() => {}) } evaluateJavaScript() { return new Promise(() => {}) } } })
    const r = await d.api.handleUI({ type: "wing", step: "auto" })
    ok("윙: 윙이 응답하지 않으면 멈추지 않고 알려 줌", r.need === "open" && /응답/.test(r.why), r)
  }
  // 저장소에 올리는 파일에 실제 정보가 섞이지 않았는지 (지어낸 시험 자료만 있어야 함)
  {
    const files = ["src/core.js", "src/main.js", "src/ui.html", "src/wing.js", "jaego.js", "install.js", "README.md", "test/fixtures.js", "test/fakewing.js", "test/run.js", "test/preview.js"].map((f) => path.join(__dirname, "..", f)).filter((f) => fs.existsSync(f))
    const bad = new RegExp(["\\uCEE4\\uBC84\\uD558\\uC6B0\\uC2A4", "\\uCF54\\uCF54\\uB204\\uB9AC", "\\uC704\\uB300\\uD55C\\uC5EC\\uC815"].join("|"))
    for (const f of files) ok("실제 상호·상품 이름 없음: " + path.basename(f), !bad.test(fs.readFileSync(f, "utf8")))
  }

  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
