// ===== 재고 관제센터 · 계산 규칙 =====
// 화면(ui.html)과 앱 본체(main.js)가 똑같이 쓰는 순수 계산입니다. 아이폰 기능은 쓰지 않습니다.
const Core = (() => {
  const DAY = 86400000
  const LEAD_DEFAULT = 14   // 중국 발주 리드타임 기본값(일)
  const ORDER_BUFFER = 7    // 발주 필요: (총 재고 ÷ 하루 판매) <= 리드타임 + 7
  const INBOUND_DAYS = 14   // 쿠팡 입고 필요: (쿠팡측 재고 ÷ 하루 판매) <= 14 이고 창고에 재고가 있을 때
  const SURGE_Q7 = 3        // 판매 급증: 7일 판매 3개 이상이고
  const SURGE_RATIO = 1.4   //            7일 하루 평균이 30일 하루 평균의 1.4배 이상
  const SMALL_RETURN = 3    // 입고중 없이 이만큼 이하로 늘면 취소·반품 재입고로 보고 자동 차감하지 않습니다
  const AUTO_REASON = "쿠팡 그로스 입고 자동 차감"
  const REVIEW_REASON = "쿠팡 재고 소폭 증가 · 자동 차감 안 함"
  const MANUAL_REASON = "직접 수정"
  const NO_CAT = "미분류"
  // 2027년 춘절(중국)·설날(한국)이 겹칩니다 → 1월 중순 전에 발주
  const CNY = { from: [2027, 2, 5], to: [2027, 2, 13], orderBy: [2027, 1, 15], label: "춘절 2/5~2/13 · 설 2/6~2/9" }

  const pad2 = (n) => String(n).padStart(2, "0")
  const str = (v) => (v === undefined || v === null ? "" : String(v).trim())
  const arr = (v) => (Array.isArray(v) ? v : [])
  // 숫자 읽기: "1,234", "34", "-"(없음 → 0), 음수(반품으로 생긴 -4)도 읽습니다
  const int = (v) => {
    if (typeof v === "number") return isFinite(v) ? Math.round(v) : 0
    const s = str(v).replace(/[,\s원개일]/g, "")
    if (!s || s === "-") return 0
    const n = Number(s)
    return isFinite(n) ? Math.round(n) : 0
  }
  const pos = (v) => Math.max(0, int(v))
  const won = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? "-" : "") + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",") }
  const stamp = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) }
  const logTs = (ts) => { const d = new Date(ts); return pad2(d.getMonth() + 1) + "/" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) }
  // "2026-12-25 23:05" → 시각(ms). 읽을 수 없으면 0
  const parseStamp = (s) => { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/.exec(str(s)); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime() : 0 }
  // 쿠팡 윙 엑셀 파일 이름(inventory_health_sku_info_20261225230505.xlsx)에 들어 있는 내려받은 시각
  const stampFromName = (name) => { const m = /(20\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(str(name)); return m ? m[1] + "-" + m[2] + "-" + m[3] + " " + m[4] + ":" + m[5] : "" }
  const label = (s) => s.name + (s.opt ? " (" + s.opt + ")" : "")

  function emptyState() {
    return { v: 1, store: "", theme: "light", syncTime: "", sourceExcel: "", skus: [], whLogs: [], hiddenSkus: [], hiddenGroups: [], syncs: [] }
  }
  function normSku(o) {
    const lead = int(o.leadTimeDays)
    return {
      sku: str(o.sku), product_id: str(o.product_id), option_id: str(o.option_id),
      cat: str(o.cat) || NO_CAT, name: str(o.name) || str(o.fullName) || "이름 없음", fullName: str(o.fullName) || str(o.name), opt: str(o.opt),
      grade: str(o.grade) || "NEW", winner: str(o.winner),
      rgStock: pos(o.rgStock), inbound: pos(o.inbound), whStock: pos(o.whStock),
      leadTimeDays: lead > 0 ? lead : LEAD_DEFAULT, unitCostKrw: pos(o.unitCostKrw),
      q7: int(o.q7), q30: int(o.q30), rev7: int(o.rev7), rev30: int(o.rev30), doc: pos(o.doc),
      coupangRecQty: pos(o.coupangRecQty), returns30d: pos(o.returns30d), custom: !!o.custom,
    }
  }
  function migrate(d) {
    const base = emptyState()
    const st = Object.assign({}, base, d && typeof d === "object" ? d : {})
    st.skus = arr(st.skus).filter((x) => x && str(x.sku)).map(normSku)
    st.whLogs = arr(st.whLogs).filter(Boolean).map((l) => ({ ts: str(l.ts), label: str(l.label), delta: int(l.delta), reason: str(l.reason), sku: str(l.sku), todo: l.todo ? pos(l.todo) : 0 }))
    st.hiddenSkus = arr(st.hiddenSkus).map(String)
    st.hiddenGroups = arr(st.hiddenGroups).map(String)
    st.syncs = arr(st.syncs).slice(0, 30)
    st.theme = st.theme === "dark" ? "dark" : "light"
    st.store = str(st.store)
    st.v = 1
    return st
  }
  const isHidden = (st, s) => st.hiddenSkus.indexOf(s.sku) >= 0 || st.hiddenGroups.indexOf(s.name) >= 0
  const visible = (st) => st.skus.filter((s) => !isHidden(st, s))

  // 다른 도구가 만든 스냅샷(JSON)을 그대로 불러옵니다. 가게 이름·화면 모드는 지금 것을 지킵니다.
  function fromSnapshot(j, keep) {
    if (!j || typeof j !== "object" || !Array.isArray(j.skus)) throw new Error("스냅샷 파일이 아니에요")
    const st = emptyState()
    if (keep) { st.store = str(keep.store); st.theme = keep.theme === "dark" ? "dark" : "light"; st.syncs = arr(keep.syncs).slice() }
    st.syncTime = str(j.sync_time); st.sourceExcel = str(j.source_excel)
    st.hiddenSkus = arr(j.hidden_skus).map(String); st.hiddenGroups = arr(j.hidden_groups).map(String)
    const seen = {}
    for (const o of j.skus) {
      if (!o || !str(o.sku) || seen[str(o.sku)]) continue
      seen[str(o.sku)] = 1
      const s = normSku(o)
      st.skus.push(s)
      if (o.hidden && !isHidden(st, s)) st.hiddenSkus.push(s.sku)
    }
    st.whLogs = arr(j.wh_logs).filter(Boolean).map((l) => ({ ts: str(l.ts), label: str(l.label), delta: int(l.delta), reason: str(l.reason), sku: str(l.sku), todo: 0 }))
    return st
  }
  // 같은 모양의 스냅샷으로 내보냅니다 (다른 도구와 주고받을 수 있게)
  function toSnapshot(st, now) {
    return {
      generated_at: stamp(now), sync_time: st.syncTime, source_excel: st.sourceExcel,
      hidden_skus: st.hiddenSkus.slice(), hidden_groups: st.hiddenGroups.slice(),
      wh_logs: st.whLogs.map((l) => ({ ts: l.ts, label: l.label, delta: l.delta, reason: l.reason })),
      skus: st.skus.map((s) => ({
        sku: s.sku, product_id: s.product_id, option_id: s.option_id, cat: s.cat, name: s.name, fullName: s.fullName, opt: s.opt, grade: s.grade, winner: s.winner,
        rgStock: s.rgStock, inbound: s.inbound, whStock: s.whStock, leadTimeDays: s.leadTimeDays, unitCostKrw: s.unitCostKrw,
        q7: s.q7, q30: s.q30, rev7: s.rev7, rev30: s.rev30, doc: s.doc, coupangRecQty: String(s.coupangRecQty), returns30d: s.returns30d ? String(s.returns30d) : "-", hidden: isHidden(st, s),
      })),
    }
  }

  // ---------- SKU 하나의 계산 ----------
  function metrics(s, now) {
    const rg = pos(s.rgStock), inb = pos(s.inbound), wh = pos(s.whStock)
    const q7 = int(s.q7), q30 = int(s.q30)
    const d7 = q7 / 7, d30 = q30 / 30
    const vel = Math.max(d7, d30, 0)               // 보수적으로, 더 빠른 쪽 속도
    const total = rg + inb + wh, coupang = rg + inb
    const lead = int(s.leadTimeDays) > 0 ? int(s.leadTimeDays) : LEAD_DEFAULT
    const cost = pos(s.unitCostKrw)
    const daysTotal = vel > 0 ? total / vel : Infinity
    const daysCoupang = vel > 0 ? coupang / vel : Infinity
    const ratio = d30 > 0 ? d7 / d30 : d7 > 0 ? Infinity : 0
    const surge = q7 >= SURGE_Q7 && ratio >= SURGE_RATIO
    const order = vel > 0 && daysTotal <= lead + ORDER_BUFFER
    const inbound = vel > 0 && daysCoupang <= INBOUND_DAYS && wh > 0
    const costMissing = s.grade === "NEW" && (rg > 0 || q30 !== 0) && cost === 0
    const m = {
      rg, inb, wh, total, coupang, q7, q30, d7, d30, vel, lead, cost, daysTotal, daysCoupang, ratio, surge, order, inbound, costMissing,
      orderIn: vel > 0 ? daysTotal - (lead + ORDER_BUFFER) : Infinity,   // 며칠 뒤에 발주가 필요해지는지 (0 이하면 지금)
      capCoupang: coupang * cost, capWh: wh * cost, capital: total * cost,
      soldOut: total === 0, idle: vel === 0, cny: false,
    }
    const c = now ? cnyInfo(now) : null
    // 춘절이 끝난 뒤에 발주하면 (끝나는 날 + 리드타임 + 7일)에야 들어옵니다. 그 전에 바닥나면 춘절 전에 발주해야 합니다.
    if (c && vel > 0 && now + daysTotal * DAY < c.to + (lead + ORDER_BUFFER) * DAY) m.cny = true
    m.state = m.order ? "order" : m.inbound ? "inbound" : m.soldOut ? "out" : m.idle ? "idle" : "ok"
    return m
  }
  function cnyInfo(now) {
    const at = (a, h, mi) => new Date(a[0], a[1] - 1, a[2], h, mi).getTime()
    const from = at(CNY.from, 0, 0), to = at(CNY.to, 23, 59), by = at(CNY.orderBy, 23, 59)
    if (now > to || to - now > 150 * DAY) return null
    return { from, to, by, daysToOrderBy: Math.ceil((by - now) / DAY), label: CNY.label }
  }

  // ---------- 전체 요약 (관제 화면) ----------
  function summary(st, now) {
    const list = visible(st).map((s) => ({ s, m: metrics(s, now) }))
    const sum = (f) => list.reduce((a, x) => a + f(x), 0)
    const out = {
      list, count: list.length, active: list.filter((x) => x.m.total > 0 || x.m.vel > 0).length,
      units: sum((x) => x.m.total), unitsCoupang: sum((x) => x.m.coupang), unitsWh: sum((x) => x.m.wh),
      capital: sum((x) => x.m.capital), capCoupang: sum((x) => x.m.capCoupang), capWh: sum((x) => x.m.capWh),
      rev7: sum((x) => x.s.rev7), rev30: sum((x) => x.s.rev30), q7: sum((x) => x.m.q7), q30: sum((x) => x.m.q30),
      order: list.filter((x) => x.m.order), inbound: list.filter((x) => x.m.inbound), surge: list.filter((x) => x.m.surge),
      costMissing: list.filter((x) => x.m.costMissing), cnyRisk: list.filter((x) => x.m.cny && !x.m.order), cny: cnyInfo(now), cats: [],
    }
    const by = {}
    for (const x of list) {
      const c = by[x.s.cat] || (by[x.s.cat] = { cat: x.s.cat, n: 0, units: 0, coupang: 0, inb: 0, rg: 0, wh: 0, capital: 0, rev30: 0, alerts: 0 })
      if (x.m.total > 0 || x.m.vel > 0) c.n++
      c.units += x.m.total; c.rg += x.m.rg; c.inb += x.m.inb; c.wh += x.m.wh; c.capital += x.m.capital; c.rev30 += x.s.rev30
      if (x.m.order || x.m.inbound) c.alerts++
    }
    out.cats = Object.keys(by).map((k) => by[k]).sort((a, b) => b.capital - a.capital || b.units - a.units)
    return out
  }

  // ---------- 쿠팡 윙 엑셀 → 줄 ----------
  // grid: 시트를 [줄][칸] 글자로 읽은 것. 머리글 두 줄 뒤부터 내용이고, 칸 순서는 윙 '로켓그로스 재고현황' 엑셀 그대로입니다.
  function rowsFromGrid(grid) {
    let h = -1, off = 0
    for (let i = 0; i < Math.min(arr(grid).length, 12) && h < 0; i++) {
      const c = arr(grid[i]).findIndex((x) => /SKU\s*ID/i.test(str(x)))
      if (c >= 0) { h = i; off = c - 3 }
    }
    if (h < 0) throw new Error("쿠팡 윙 재고현황 엑셀이 아니에요 (SKU ID 칸을 찾지 못했어요)")
    const sub = arr(grid[h + 1]).some((x) => /지난\s*7일|지난\s*30일/.test(str(x)))
    const rows = []
    for (let i = h + (sub ? 2 : 1); i < grid.length; i++) {
      const r = arr(grid[i]), g = (k) => str(r[k + off])
      const sku = g(3).replace(/\.0$/, "")
      if (!/^\d{3,}$/.test(sku)) continue
      rows.push({
        sku, product_id: g(1).replace(/\.0$/, ""), option_id: g(2).replace(/\.0$/, ""), fullName: g(4), opt: g(5), grade: g(6) || "NEW",
        rgStock: pos(g(7)), inbound: pos(g(8)), winner: /아님/.test(g(9)) ? "아이템위너아님" : g(9) ? "아이템위너" : "",
        rev7: int(g(10)), rev30: int(g(11)), q7: int(g(12)), q30: int(g(13)), doc: pos(g(14)),
        coupangRecQty: pos(g(18)), returns30d: pos(g(28)),
      })
    }
    return rows
  }
  // 스냅샷(JSON)에서 쿠팡 쪽 수치만 뽑아 엑셀 줄과 같은 모양으로 만듭니다
  function rowsFromSnapshot(j) {
    if (!j || !Array.isArray(j.skus)) throw new Error("스냅샷 파일이 아니에요")
    return j.skus.filter((o) => o && str(o.sku)).map((o) => ({
      sku: str(o.sku), product_id: str(o.product_id), option_id: str(o.option_id), fullName: str(o.fullName) || str(o.name), opt: str(o.opt), grade: str(o.grade) || "NEW",
      rgStock: pos(o.rgStock), inbound: pos(o.inbound), winner: str(o.winner), rev7: int(o.rev7), rev30: int(o.rev30), q7: int(o.q7), q30: int(o.q30), doc: pos(o.doc),
      coupangRecQty: pos(o.coupangRecQty), returns30d: pos(o.returns30d), name: str(o.name), cat: str(o.cat),
    }))
  }

  // ---------- 동기화: 새 쿠팡 수치를 반영하고, 그로스로 보낸 만큼 내 창고에서 뺍니다 ----------
  // 지금 상태(st)는 건드리지 않고, 새 상태와 무엇이 바뀌었는지(report)를 돌려줍니다.
  function applySync(st, rows, meta) {
    const next = migrate(JSON.parse(JSON.stringify(st)))
    const now = (meta && meta.now) || Date.now()
    const rep = { updated: [], added: [], deducted: [], review: [], short: [], skipped: 0, total: arr(rows).length }
    const byId = {}
    for (const s of next.skus) byId[s.sku] = s
    const logs = []
    for (const r of arr(rows)) {
      const cur = byId[r.sku]
      if (!cur) {
        // 처음 보는 SKU: 신품이고 재고나 판매가 있을 때만 새로 추적합니다. 원가는 추정하지 않고 0으로 둡니다(입력 요청).
        if (str(r.grade) === "NEW" && (r.rgStock > 0 || r.q30 !== 0 || r.inbound > 0)) {
          const sib = next.skus.find((x) => x.product_id && x.product_id === r.product_id)
          const flat = str(r.fullName).replace(/\s/g, "")
          const cats = next.skus.map((x) => x.cat).filter((c, i, a) => c !== NO_CAT && a.indexOf(c) === i).sort((a, b) => b.length - a.length)
          const s = normSku(Object.assign({}, r, {
            name: str(r.name) || (sib ? sib.name : str(r.fullName)), cat: str(r.cat) || (sib ? sib.cat : cats.find((c) => flat.indexOf(c.replace(/\s/g, "")) >= 0) || NO_CAT),
            whStock: 0, leadTimeDays: sib ? sib.leadTimeDays : LEAD_DEFAULT, unitCostKrw: 0,
          }))
          next.skus.push(s); byId[s.sku] = s
          rep.added.push({ sku: s.sku, label: label(s), rgStock: s.rgStock, inbound: s.inbound })
        } else rep.skipped++
        continue
      }
      const prevStock = cur.rgStock, prevInb = cur.inbound, prevWh = cur.whStock
      for (const k of ["rgStock", "inbound", "rev7", "rev30", "q7", "q30", "doc", "coupangRecQty", "returns30d"]) cur[k] = r[k]
      if (r.winner) cur.winner = r.winner
      if (r.grade) cur.grade = r.grade
      if (r.fullName) cur.fullName = r.fullName
      if (r.opt && !cur.custom) cur.opt = r.opt
      if (r.product_id) cur.product_id = r.product_id
      if (r.option_id) cur.option_id = r.option_id
      const dInb = cur.inbound - prevInb
      const dTot = cur.rgStock + cur.inbound - (prevStock + prevInb)
      let want = 0
      if (dInb > 0) want = dInb                    // 입고중이 늘었다 = 창고에서 그만큼 보냈다
      else if (dTot > SMALL_RETURN) want = dTot    // 입고중을 거치지 않고 쿠팡 쪽이 순증가
      else if (dTot > 0) {                         // 조금 늘었다 = 취소·반품 재입고일 수 있어 빼지 않고 기록만
        if (prevWh > 0) { logs.push({ ts: logTs(now), label: label(cur), delta: 0, reason: REVIEW_REASON, sku: cur.sku, todo: dTot }); rep.review.push({ sku: cur.sku, label: label(cur), qty: dTot }) }
      }
      // (입고중이 줄고 판매가능이 그만큼 늘어난 것은 이미 뺀 물량이 도착한 것이라 다시 빼지 않습니다)
      if (want > 0) {
        const applied = Math.min(prevWh, want)
        if (applied > 0) {
          cur.whStock = prevWh - applied
          logs.push({ ts: logTs(now), label: label(cur), delta: -applied, reason: AUTO_REASON, sku: cur.sku, todo: 0 })
          rep.deducted.push({ sku: cur.sku, label: label(cur), qty: applied, from: prevWh, to: cur.whStock })
        }
        if (applied < want) rep.short.push({ sku: cur.sku, label: label(cur), qty: want - applied })
      }
      if (cur.rgStock !== prevStock || cur.inbound !== prevInb || cur.whStock !== prevWh) {
        rep.updated.push({ sku: cur.sku, label: label(cur), rg: [prevStock, cur.rgStock], inb: [prevInb, cur.inbound], wh: [prevWh, cur.whStock] })
      }
    }
    next.whLogs = logs.concat(next.whLogs).slice(0, 500)
    next.syncTime = (meta && meta.syncTime) || stamp(now)
    next.sourceExcel = (meta && meta.source) || next.sourceExcel
    next.syncs = [{ at: stamp(now), syncTime: next.syncTime, source: str(meta && meta.source), rows: rep.total, updated: rep.updated.length, added: rep.added.length, deducted: rep.deducted.reduce((a, x) => a + x.qty, 0) }].concat(next.syncs).slice(0, 30)
    return { state: next, report: rep }
  }

  // ---------- 직접 고치기 (상태를 그 자리에서 바꿉니다) ----------
  const find = (st, sku) => st.skus.find((s) => s.sku === String(sku))
  function setWh(st, sku, value, reason, now) {
    const s = find(st, sku); if (!s) return 0
    const v = pos(value), delta = v - s.whStock
    if (!delta) return 0
    s.whStock = v
    st.whLogs.unshift({ ts: logTs(now), label: label(s), delta, reason: str(reason) || MANUAL_REASON, sku: s.sku, todo: 0 })
    st.whLogs.length = Math.min(st.whLogs.length, 500)
    return delta
  }
  // '확인 필요'로 남겨 둔 소폭 증가를 창고에서 빼기로 확정합니다
  function confirmReview(st, index, now) {
    const l = st.whLogs[index]; if (!l || !l.todo) return 0
    const s = find(st, l.sku); const qty = s ? Math.min(s.whStock, l.todo) : 0
    l.todo = 0
    if (!qty) { l.reason = REVIEW_REASON + " (확인함)"; return 0 }
    s.whStock -= qty
    l.delta = -qty; l.reason = AUTO_REASON + " (확인 후)"; l.ts = logTs(now)
    return qty
  }
  function dismissReview(st, index) { const l = st.whLogs[index]; if (l && l.todo) { l.todo = 0; l.reason = REVIEW_REASON + " (재입고로 확인)" } }
  function setLead(st, sku, v) { const s = find(st, sku); if (s) s.leadTimeDays = Math.min(365, Math.max(1, int(v) || LEAD_DEFAULT)) }
  function setCost(st, sku, v) { const s = find(st, sku); if (s) s.unitCostKrw = pos(v) }
  function setInfo(st, sku, o) { const s = find(st, sku); if (!s) return; if (str(o.name)) s.name = str(o.name); if (o.opt !== undefined) s.opt = str(o.opt); if (str(o.cat)) s.cat = str(o.cat) }
  function hideSku(st, sku, on) { const k = String(sku), i = st.hiddenSkus.indexOf(k); if (on && i < 0) st.hiddenSkus.push(k); if (!on && i >= 0) st.hiddenSkus.splice(i, 1) }
  function hideGroup(st, name, on) { const i = st.hiddenGroups.indexOf(name); if (on && i < 0) st.hiddenGroups.push(name); if (!on && i >= 0) st.hiddenGroups.splice(i, 1) }
  function addCustom(st, o, now) {
    const s = normSku(Object.assign({}, o, { sku: str(o.sku) || "M" + now.toString(36).toUpperCase(), custom: true, grade: "NEW" }))
    if (find(st, s.sku)) throw new Error("이미 있는 SKU ID예요")
    st.skus.push(s)
    return s
  }
  function removeSku(st, sku) { const i = st.skus.findIndex((s) => s.sku === String(sku)); if (i >= 0) st.skus.splice(i, 1); hideSku(st, sku, false) }

  return {
    DAY, LEAD_DEFAULT, ORDER_BUFFER, INBOUND_DAYS, SURGE_Q7, SURGE_RATIO, SMALL_RETURN, AUTO_REASON, REVIEW_REASON, MANUAL_REASON, NO_CAT,
    int, pos, str, won, stamp, logTs, parseStamp, stampFromName, label,
    emptyState, normSku, migrate, isHidden, visible, fromSnapshot, toSnapshot, metrics, cnyInfo, summary,
    rowsFromGrid, rowsFromSnapshot, applySync, find, setWh, confirmReview, dismissReview, setLead, setCost, setInfo, hideSku, hideGroup, addCustom, removeSku,
  }
})()
