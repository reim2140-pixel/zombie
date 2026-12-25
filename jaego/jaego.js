// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: boxes;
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

// ---------- 쿠팡 윙 화면 안에서 도는 코드 (src/wing.js 에서 생성) ----------
const WING_JS = [
  "// ===== 쿠팡 윙 화면 안에서 도는 코드 =====",
  "// 사람이 직접 로그인한 윙 '로켓그로스 재고현황' 화면에서, 윙이 내려 주는 재고현황 엑셀을 받아 둡니다.",
  "// 로그인 화면(비밀번호 칸이 있는 화면)과 윙이 아닌 사이트에서는 아무것도 하지 않습니다. 비밀번호·OTP 는 읽지 않습니다.",
  "(function () {",
  "  if (window.__jg && window.__jg.v === 1) return",
  "  var HOST = \"__HOST__\", PATH = \"__PATH__\"      // 윙 사이트의 재고현황 화면에서만 동작합니다",
  "  var BTN1 = \"엑셀 다운로드\", BTN2 = \"엑셀 다운로드 요청\"",
  "  var J = (window.__jg = { v: 1, caps: [], steps: [], errs: [] })",
  "  var F0 = window.fetch ? window.fetch.bind(window) : null",
  "",
  "  function note(c) { try { c.t = Date.now(); J.caps.push(c); if (J.caps.length > 40) J.caps.shift() } catch (e) {} }",
  "  function norm(s) { return String(s === undefined || s === null ? \"\" : s).replace(/\\s+/g, \" \").trim() }",
  "  // 이 창과, 들여다볼 수 있는 안쪽 창(같은 사이트의 iframe)들",
  "  function wins() {",
  "    var out = []",
  "    ;(function walk(w, depth) {",
  "      try { void w.document.body } catch (e) { return }",
  "      if (out.indexOf(w) >= 0) return",
  "      out.push(w)",
  "      if (depth >= 3) return",
  "      for (var i = 0; i < w.frames.length; i++) { try { walk(w.frames[i], depth + 1) } catch (e) {} }",
  "    })(window, 0)",
  "    return out",
  "  }",
  "  function hasPassword() { var ws = wins(); for (var i = 0; i < ws.length; i++) { try { if (ws[i].document.querySelector(\"input[type=password]\")) return true } catch (e) {} } return false }",
  "  function loggedIn() { return location.host === HOST && !hasPassword() && !/login|signin|xauth/i.test(location.host + location.pathname) }",
  "  function onPage() { return loggedIn() && location.pathname.indexOf(PATH) === 0 }",
  "",
  "  // ---------- 윙이 주고받는 것 지켜보기 (재고현황 화면에서만) ----------",
  "  function finXHR(x) {",
  "    var c = x.__jg",
  "    if (!c || c.done) return",
  "    c.done = 1; c.st = x.status",
  "    try { c.ct = x.getResponseHeader(\"content-type\") || \"\" } catch (e) { c.ct = \"\" }",
  "    try { var cd = x.getResponseHeader(\"content-disposition\"); if (cd) c.cd = cd } catch (e) {}",
  "    var rt = x.responseType",
  "    if (rt === \"blob\" || rt === \"arraybuffer\") { var r = x.response; if (r) { c.n = r.size || r.byteLength || 0; c.bin = r } }",
  "    else if (rt === \"json\") { try { c.text = JSON.stringify(x.response).slice(0, 600000); c.n = c.text.length } catch (e) {} }",
  "    else if (rt === \"\" || rt === \"text\") { var t = \"\"; try { t = x.responseText || \"\" } catch (e) {} c.n = t.length; if (/json/i.test(c.ct) || /^\\s*[\\[{]/.test(t.slice(0, 20))) c.text = t.slice(0, 600000) }",
  "    note(c)",
  "  }",
  "  function finFetch(c, res) {",
  "    c.st = res.status; c.ct = res.headers.get(\"content-type\") || \"\"",
  "    var cd = res.headers.get(\"content-disposition\"); if (cd) c.cd = cd",
  "    if (/json|text\\/plain/i.test(c.ct)) res.text().then(function (t) { c.n = t.length; c.text = t.slice(0, 600000); note(c) }, function () { note(c) })",
  "    else if (cd || /sheet|excel|octet|zip|csv/i.test(c.ct)) res.arrayBuffer().then(function (b) { c.n = b.byteLength; c.bin = b; note(c) }, function () { note(c) })",
  "    else note(c)",
  "  }",
  "  function hook(w) {",
  "    try {",
  "      if (w.__jgHooked) return",
  "      w.__jgHooked = 1",
  "      var XP = w.XMLHttpRequest && w.XMLHttpRequest.prototype",
  "      if (XP) {",
  "        var xo = XP.open, xs = XP.send",
  "        XP.open = function (m, u) { try { this.__jg = { k: \"xhr\", m: String(m || \"GET\").toUpperCase(), u: String(u) } } catch (e) {} return xo.apply(this, arguments) }",
  "        XP.send = function (body) {",
  "          var x = this",
  "          try { if (x.__jg && hasPassword()) x.__jg = null } catch (e) {}",
  "          try { if (x.__jg) { if (typeof body === \"string\") x.__jg.body = body.slice(0, 2000); x.addEventListener(\"loadend\", function () { try { finXHR(x) } catch (e) {} }) } } catch (e) {}",
  "          return xs.apply(this, arguments)",
  "        }",
  "      }",
  "      var wf = w.fetch",
  "      if (wf) w.fetch = function (input, init) {",
  "        try { if (hasPassword()) return wf.apply(this, arguments) } catch (e) {}",
  "        var c = { k: \"fetch\", m: \"GET\", u: \"\" }",
  "        try {",
  "          c.u = String(typeof input === \"string\" ? input : (input && input.url) || input)",
  "          c.m = String((init && init.method) || (input && input.method) || \"GET\").toUpperCase()",
  "          if (init && typeof init.body === \"string\") c.body = init.body.slice(0, 2000)",
  "        } catch (e) {}",
  "        var p = wf.apply(this, arguments)",
  "        try { p.then(function (res) { try { finFetch(c, res.clone()) } catch (e) {} }, function () {}) } catch (e) {}",
  "        return p",
  "      }",
  "      // 화면이 파일을 만들어 내려 줄 때 (blob 주소)",
  "      if (w.URL && w.URL.createObjectURL) {",
  "        var co = w.URL.createObjectURL",
  "        w.URL.createObjectURL = function (b) { try { if (b && b.size > 500 && typeof b.arrayBuffer === \"function\") note({ k: \"blob\", n: b.size, ct: b.type || \"\", bin: b }) } catch (e) {} return co.apply(this, arguments) }",
  "      }",
  "      // 내려받기 링크 · 새 창",
  "      var AP = w.HTMLAnchorElement && w.HTMLAnchorElement.prototype",
  "      if (AP) { var ac = AP.click; AP.click = function () { try { note({ k: \"a\", u: String(this.href || \"\"), name: this.getAttribute(\"download\") || \"\" }) } catch (e) {} return ac.apply(this, arguments) } }",
  "      w.document.addEventListener(\"click\", function (e) {",
  "        try { var a = e.target && e.target.closest && e.target.closest(\"a[href]\"); if (a && (a.hasAttribute(\"download\") || /\\.(xlsx|xls|csv)(\\?|$)|download|excel/i.test(a.href))) note({ k: \"a\", u: String(a.href), name: a.getAttribute(\"download\") || \"\" }) } catch (x) {}",
  "      }, true)",
  "      var wo = w.open",
  "      if (wo) w.open = function (u) { try { if (u) note({ k: \"open\", u: String(u) }) } catch (e) {} return wo.apply(this, arguments) }",
  "    } catch (e) { J.errs.push(\"hook: \" + (e && e.message)) }",
  "  }",
  "",
  "  // ---------- 글자로 단추 찾기 ----------",
  "  function find(text) {",
  "    var ws = wins(), best = null, want = norm(text).replace(/ /g, \"\")",
  "    for (var i = 0; i < ws.length && !best; i++) {",
  "      var els",
  "      try { els = ws[i].document.querySelectorAll(\"button,a,[role=button],[role=menuitem],li,span,div,label,p\") } catch (e) { continue }",
  "      for (var k = 0; k < els.length; k++) {",
  "        var el = els[k]",
  "        if (norm(el.textContent).replace(/ /g, \"\") !== want) continue   // 띄어쓰기는 달라도 같은 글자로 봅니다",
  "        if (!best || best.contains(el)) best = el      // 같은 글자면 가장 안쪽 것",
  "      }",
  "    }",
  "    return best",
  "  }",
  "  J.click = function (text) {",
  "    if (!onPage() || (text !== BTN1 && text !== BTN2)) { J.steps.push(\"누르지 않음: \" + text); return JSON.stringify({ ok: false }) }",
  "    var el = find(text)",
  "    if (!el) { J.steps.push(\"없음: \" + text); return JSON.stringify({ ok: false }) }",
  "    var t = el.closest(\"button,a,[role=button],[role=menuitem]\") || el",
  "    if (t.disabled) { J.steps.push(\"눌 수 없음: \" + text); return JSON.stringify({ ok: false }) }",
  "    t.click()",
  "    J.steps.push(\"누름: \" + text)",
  "    return JSON.stringify({ ok: true })",
  "  }",
  "",
  "  // ---------- 지금 상태 ----------",
  "  var isLink = function (c) { return (c.k === \"a\" || c.k === \"open\") && c.u && !/^(blob|javascript|about):/i.test(c.u) }",
  "  J.state = function () {",
  "    var logged = loggedIn(), pw = hasPassword(), on = onPage()",
  "    if (on) { var ws = wins(); for (var i = 0; i < ws.length; i++) hook(ws[i]) }",
  "    return JSON.stringify({",
  "      href: location.href.slice(0, 200), host: location.host, logged: logged, pw: pw, ready: document.readyState,",
  "      on: on, exp: on && !!find(BTN1), req: on && !!find(BTN2), hooked: !!window.__jgHooked, caps: J.caps.length,",
  "      bin: J.caps.some(function (c) { return !!c.bin }), dl: J.caps.some(isLink),",
  "    })",
  "  }",
  "",
  "  // ---------- 받아 둔 엑셀 꺼내기 ----------",
  "  function b64(u8) { var s = \"\", n = 0x8000; for (var i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n)); return btoa(s) }",
  "  function isXlsx(u8) { return u8.length > 800 && u8[0] === 0x50 && u8[1] === 0x4b }",
  "  function fileName(c) {",
  "    var m = /filename\\*?=(?:UTF-8'')?\"?([^\";]+)/i.exec(c.cd || \"\")",
  "    var n = m ? m[1] : c.name || \"\"",
  "    try { n = decodeURIComponent(n) } catch (e) {}",
  "    if (!n) { var a = J.caps.filter(function (x) { return x.k === \"a\" && x.name }).pop(); if (a) n = a.name }",
  "    return /\\.xlsx$/i.test(n) ? n : \"\"",
  "  }",
  "  J.collect = async function (extra) {",
  "    var bins = J.caps.filter(function (c) { return !!c.bin }).reverse()",
  "    for (var i = 0; i < bins.length; i++) {",
  "      try {",
  "        var raw = bins[i].bin, buf = raw instanceof ArrayBuffer ? raw : raw.byteLength !== undefined && raw.buffer ? raw.buffer : await raw.arrayBuffer()",
  "        var u8 = new Uint8Array(buf)",
  "        if (isXlsx(u8)) return { b64: b64(u8), name: fileName(bins[i]), via: bins[i].k }",
  "      } catch (e) { J.errs.push(\"bin: \" + (e && e.message)) }",
  "    }",
  "    // 내려받기 주소로 보이는 것들을 직접 받아 봅니다 (같은 사이트는 로그인 상태 그대로)",
  "    var urls = (extra || []).concat(J.caps.filter(isLink).map(function (c) { return c.u }))",
  "    J.caps.forEach(function (c) { if (c.text) { var m = c.text.match(/https?:\\\\?\\/\\\\?\\/[^\"'\\s\\\\]+?\\.xlsx[^\"'\\s\\\\]*/gi); if (m) urls = urls.concat(m.map(function (s) { return s.replace(/\\\\\\//g, \"/\") })) } })",
  "    var seen = {}, later = []",
  "    urls = urls.filter(function (u) { if (!u || seen[u]) return false; seen[u] = 1; return true }).slice(-6)",
  "    for (var k = urls.length - 1; k >= 0; k--) {",
  "      var abs = \"\"",
  "      try { abs = new URL(urls[k], location.href).href } catch (e) { continue }",
  "      // 다른 사이트(파일 보관 서버)의 주소는 화면에서 읽을 수 없어, 앱이 직접 받도록 넘깁니다",
  "      if (abs.indexOf(location.origin + \"/\") !== 0) { later.push(abs); continue }",
  "      try {",
  "        if (!F0) throw new Error(\"fetch 없음\")",
  "        var res = await F0(abs, { credentials: \"include\" })",
  "        var body = new Uint8Array(await res.arrayBuffer())",
  "        if (isXlsx(body)) return { b64: b64(body), name: fileName({ cd: res.headers.get(\"content-disposition\") || \"\" }) || (/([^\\/?#]+\\.xlsx)/i.exec(abs) || [])[1] || \"\", via: \"url\" }",
  "      } catch (e) { J.errs.push(\"url: \" + (e && e.message)) }",
  "    }",
  "    return { b64: \"\", open: later }",
  "  }",
  "",
  "  // ---------- 진단: 윙 화면이 어떻게 생겼는지 (값은 빼고 모양만) ----------",
  "  function mask(u) {",
  "    try {",
  "      var x = new URL(u, location.href), keys = []",
  "      x.searchParams.forEach(function (v, k) { if (keys.indexOf(k) < 0) keys.push(k) })",
  "      return (x.origin === location.origin ? \"\" : x.origin) + x.pathname.replace(/\\d{5,}/g, \"#\").replace(/[0-9a-f]{8}-[0-9a-f-]{20,}/gi, \"#\") + (keys.length ? \"?\" + keys.join(\"&\") : \"\")",
  "    } catch (e) { return String(u).slice(0, 60) }",
  "  }",
  "  function shape(text) {",
  "    try {",
  "      var j = JSON.parse(text), best = null",
  "      ;(function walk(v, path, d) {",
  "        if (d > 4 || !v || typeof v !== \"object\") return",
  "        if (Array.isArray(v)) { if (v.length && v[0] && typeof v[0] === \"object\" && !Array.isArray(v[0]) && (!best || v.length > best.n)) best = { at: path, n: v.length, keys: Object.keys(v[0]).slice(0, 45) }; return }",
  "        Object.keys(v).slice(0, 30).forEach(function (k) { walk(v[k], path + \".\" + k, d + 1) })",
  "      })(j, \"\", 0)",
  "      return { top: Array.isArray(j) ? \"[\" + j.length + \"]\" : Object.keys(j).slice(0, 15), list: best }",
  "    } catch (e) { return null }",
  "  }",
  "  J.diag = function (nav) {",
  "    if (!loggedIn()) return JSON.stringify({ v: 1, href: mask(location.href), logged: false, pw: hasPassword() })   // 로그인 화면은 들여다보지 않습니다",
  "    var ws = wins(), out = { v: 1, href: mask(location.href), title: norm(document.title).slice(0, 40), logged: loggedIn(), pw: hasPassword(), vw: [window.innerWidth, window.innerHeight], frames: ws.length - 1, steps: J.steps.slice(-12), errs: J.errs.slice(-8) }",
  "    var btn = [], tables = [], grid = 0",
  "    ws.forEach(function (w) {",
  "      try {",
  "        var d = w.document",
  "        Array.prototype.forEach.call(d.querySelectorAll(\"button,a,[role=button],[role=menuitem],[role=tab]\"), function (el) { var t = norm(el.textContent); if (t && t.length <= 16 && /엑셀|다운|조회|검색|요청|내역|excel/i.test(t) && btn.indexOf(t) < 0 && btn.length < 20) btn.push(t) })",
  "        Array.prototype.forEach.call(d.querySelectorAll(\"table\"), function (t) {",
  "          var cells = function (r) { return Array.prototype.map.call(r ? r.cells : [], function (c) { return norm(c.innerText || c.textContent).slice(0, 22) }).slice(0, 34) }",
  "          var body = t.tBodies && t.tBodies[0] && t.tBodies[0].rows[0]",
  "          tables.push({ rows: t.rows.length, head: [cells(t.rows[0]), cells(t.rows[1])], row: cells(body) })",
  "        })",
  "        grid += d.querySelectorAll(\"[role=grid],[role=row]\").length",
  "      } catch (e) {}",
  "    })",
  "    out.btn = btn",
  "    out.tables = tables.sort(function (a, b) { return b.rows - a.rows }).slice(0, 2)",
  "    out.grid = grid",
  "    try { out.api = performance.getEntriesByType(\"resource\").filter(function (e) { return /xmlhttprequest|fetch/.test(e.initiatorType) }).map(function (e) { return mask(e.name) }).filter(function (u, i, a) { return a.indexOf(u) === i }).slice(-25) } catch (e) {}",
  "    out.nav = (nav || []).map(mask).slice(-12)",
  "    out.caps = J.caps.slice(-20).map(function (c) {",
  "      var o = { k: c.k, m: c.m, u: c.u ? mask(c.u) : undefined, st: c.st, ct: (c.ct || \"\").split(\";\")[0], n: c.n, bin: c.bin ? 1 : undefined, name: c.name || undefined, cd: c.cd ? c.cd.slice(0, 60) : undefined }",
  "      if (c.body) { try { o.body = Object.keys(JSON.parse(c.body)).slice(0, 20) } catch (e) { o.body = \"(\" + c.body.length + \"자)\" } }",
  "      if (c.text) o.json = shape(c.text)",
  "      return o",
  "    })",
  "    return JSON.stringify(out)",
  "  }",
  "})()",
  ""
].join("\n")

// ---------- 화면 HTML (src/ui.html 에서 생성) ----------
const UI_HTML = [
  "<!doctype html>",
  "<html lang=\"ko\" data-theme=\"light\">",
  "<head>",
  "<meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover\">",
  "<title>재고 관제센터</title>",
  "<style>",
  "/* 색: 화이트 모드가 기본, 다크 모드는 data-theme=\"dark\" */",
  ":root{",
  "  --bg:#F2F4F7;--card:#FFFFFF;--cardb:transparent;--well:#F3F5F8;--line:rgba(14,17,22,.08);",
  "  --ink:#0E1116;--ink2:#525A69;--ink3:#8A91A0;",
  "  --accent:#2563EB;--accentink:#FFFFFF;--accentsoft:#E8EFFE;",
  "  --rg:#257DE0;--inb:#00B894;--wh:#F47230;                 /* 재고 구성: 쿠팡 판매가능 · 입고중 · 내 창고 */",
  "  --crit:#DC3C3D;--critink:#C22D2F;--critsoft:#FDECEC;     /* 중국 발주 필요 */",
  "  --warn:#FBB315;--warnink:#8F5F00;--warnsoft:#FFF3D2;     /* 쿠팡 입고 필요 */",
  "  --surge:#6A4CE2;--surgeink:#5A3DD0;--surgesoft:#EFEBFD;  /* 판매 급증 */",
  "  --good:#0AAC23;--goodink:#0B7A1D;--goodsoft:#E4F6E7;",
  "  --infoink:#1B64BE;--infosoft:#E6F0FC;",
  "  --shadow:0 1px 2px rgba(14,17,22,.04),0 10px 28px -8px rgba(14,17,22,.10);",
  "  --hero1:#0A1233;--hero2:#15307F;--hero3:#2F66EA;--heroglow:rgba(37,99,235,.45);",
  "  --dock:rgba(255,255,255,.88);--dim:rgba(10,14,22,.42);",
  "}",
  "[data-theme=\"dark\"]{",
  "  --bg:#07090D;--card:#13161C;--cardb:rgba(255,255,255,.07);--well:#1B1F27;--line:rgba(255,255,255,.09);",
  "  --ink:#F2F4F8;--ink2:#A9B0BE;--ink3:#727A89;",
  "  --accent:#5B93FF;--accentink:#06101F;--accentsoft:rgba(91,147,255,.16);",
  "  --rg:#338CED;--inb:#00A888;--wh:#E76624;",
  "  --crit:#DC3C3D;--critink:#FF8384;--critsoft:rgba(220,60,61,.17);",
  "  --warn:#FBB315;--warnink:#FBB315;--warnsoft:rgba(251,179,21,.13);",
  "  --surge:#9887EF;--surgeink:#B5A8F6;--surgesoft:rgba(152,135,239,.17);",
  "  --good:#0AAC23;--goodink:#53C556;--goodsoft:rgba(10,172,35,.15);",
  "  --infoink:#6AABF1;--infosoft:rgba(51,140,237,.16);",
  "  --shadow:none;",
  "  --hero1:#0A1130;--hero2:#132A70;--hero3:#2A5BD6;--heroglow:rgba(42,91,214,.35);",
  "  --dock:rgba(22,25,32,.88);--dim:rgba(0,0,0,.6);",
  "}",
  "*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,\"SF Pro Text\",\"Apple SD Gothic Neo\",\"Pretendard\",\"Noto Sans KR\",\"Noto Sans CJK KR\",sans-serif;font-size:15px;line-height:1.35;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;overscroll-behavior:none}",
  "button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:inherit;cursor:pointer}",
  "input{font:inherit;color:inherit;border:0;outline:0;background:none;min-width:0}",
  "b{font-weight:700}",
  "svg{display:block;flex:none}",
  ".n{font-variant-numeric:tabular-nums}",
  "#app{position:fixed;inset:0;overflow:hidden}",
  "#view{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:0 16px calc(116px + env(safe-area-inset-bottom))}",
  "",
  "/* 맨 위 */",
  ".top{display:flex;align-items:center;gap:11px;padding:calc(12px + env(safe-area-inset-top)) 2px 10px}",
  ".logo{width:40px;height:40px;border-radius:13px;background:linear-gradient(140deg,var(--hero2),var(--hero3));display:grid;place-items:center;color:#fff;flex:none;box-shadow:0 8px 18px -8px var(--heroglow)}",
  ".brand{flex:1;min-width:0}",
  ".brand b{display:block;font-size:20px;font-weight:800;letter-spacing:-.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".brand span{display:block;font-size:12.5px;color:var(--ink3);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".ib{width:40px;height:40px;border-radius:14px;background:var(--card);border:1px solid var(--cardb);box-shadow:var(--shadow);display:grid;place-items:center;color:var(--ink2);flex:none}",
  ".ib.pri{background:var(--accent);color:var(--accentink);border-color:transparent}",
  "",
  "/* 동기화 줄 */",
  ".sync{display:flex;align-items:center;gap:8px;width:100%;height:38px;padding:0 12px;margin:2px 0 12px;border-radius:13px;background:var(--card);border:1px solid var(--cardb);box-shadow:var(--shadow);font-size:13px;color:var(--ink2)}",
  ".sync i{width:8px;height:8px;border-radius:50%;background:var(--good);flex:none;box-shadow:0 0 0 4px var(--goodsoft)}",
  ".sync.warn i{background:var(--warn);box-shadow:0 0 0 4px var(--warnsoft)}",
  ".sync.crit i{background:var(--crit);box-shadow:0 0 0 4px var(--critsoft)}",
  ".sync span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".sync span b{color:var(--ink);font-weight:700}",
  ".sync em{font-style:normal;color:var(--ink3);font-size:12.5px}",
  "",
  "/* 묶인 자본 */",
  ".hero{position:relative;overflow:hidden;border-radius:28px;padding:22px 22px 20px;color:#fff;background:radial-gradient(130% 150% at 100% 0%,var(--hero3) 0%,var(--hero2) 46%,var(--hero1) 100%);box-shadow:0 22px 44px -22px var(--heroglow)}",
  ".hero .ring{position:absolute;right:-74px;top:-84px;width:250px;height:250px;border-radius:50%;border:1px solid rgba(255,255,255,.16);pointer-events:none}",
  ".hero .ring:before,.hero .ring:after{content:\"\";position:absolute;border-radius:50%;border:1px solid rgba(255,255,255,.12)}",
  ".hero .ring:before{inset:38px}",
  ".hero .ring:after{inset:80px;background:rgba(255,255,255,.05)}",
  ".hero .sweep{position:absolute;right:50px;top:40px;width:126px;height:1px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.5));transform-origin:100% 50%;transform:rotate(-38deg);pointer-events:none}",
  ".hl{position:relative;display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:rgba(255,255,255,.78)}",
  ".hv{position:relative;display:flex;align-items:baseline;gap:4px;margin:6px 0 2px}",
  ".hv b{font-size:42px;font-weight:800;letter-spacing:-.045em;line-height:1.08}",
  ".hv i{font-style:normal;font-size:19px;font-weight:700;color:rgba(255,255,255,.86)}",
  ".hs{position:relative;font-size:13px;color:rgba(255,255,255,.7)}",
  ".split{position:relative;display:flex;gap:3px;height:10px;margin:18px 0 12px}",
  ".split i{display:block;min-width:6px;border-radius:5px}",
  ".split .a,.lg .a{background:#8FBCFF}",
  ".split .b,.lg .b{background:#FFA366}",
  ".lg{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:10px}",
  ".lg div{min-width:0}",
  ".lg span{display:flex;align-items:center;gap:6px;font-size:12.5px;color:rgba(255,255,255,.74)}",
  ".lg u{width:8px;height:8px;border-radius:3px;flex:none}",
  ".lg b{display:block;font-size:17px;font-weight:700;letter-spacing:-.02em;margin-top:2px}",
  ".lg b small{font-size:12px;font-weight:600;color:rgba(255,255,255,.66);margin-left:5px}",
  "",
  "/* 구역 제목 */",
  ".sec{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:24px 4px 10px}",
  ".sec b{font-size:17.5px;font-weight:800;letter-spacing:-.02em}",
  ".sec span,.sec button{font-size:12.5px;color:var(--ink3)}",
  ".card{background:var(--card);border:1px solid var(--cardb);border-radius:22px;box-shadow:var(--shadow)}",
  "",
  "/* 상태 타일 */",
  ".tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}",
  ".tile{display:block;padding:14px 14px 13px;border-radius:20px;background:var(--card);border:1px solid var(--cardb);box-shadow:var(--shadow);min-width:0}",
  ".tile .th{display:flex;align-items:center;justify-content:space-between}",
  ".tile .ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--well);color:var(--ink3)}",
  ".tile .v{font-size:30px;font-weight:800;letter-spacing:-.04em;line-height:1;color:var(--ink3)}",
  ".tile .v small{font-size:14px;font-weight:700;margin-left:2px}",
  ".tile .t{display:block;margin-top:11px;font-size:14px;font-weight:700;color:var(--ink)}",
  ".tile .d{display:block;margin-top:2px;font-size:11.5px;color:var(--ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".tile.on .v{color:var(--ink)}",
  ".tile.on.order .ic{background:var(--critsoft);color:var(--critink)}",
  ".tile.on.inbound .ic{background:var(--warnsoft);color:var(--warnink)}",
  ".tile.on.surge .ic{background:var(--surgesoft);color:var(--surgeink)}",
  ".tile.on.cost .ic{background:var(--infosoft);color:var(--infoink)}",
  "",
  "/* 할 일 */",
  ".todo{display:flex;align-items:center;gap:12px;width:100%;padding:13px 14px;border-bottom:1px solid var(--line)}",
  ".todo:last-child{border-bottom:0}",
  ".todo .ic{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;flex:none}",
  ".k-order .ic{background:var(--critsoft);color:var(--critink)} .k-inbound .ic{background:var(--warnsoft);color:var(--warnink)}",
  ".k-surge .ic{background:var(--surgesoft);color:var(--surgeink)} .k-cost .ic,.k-review .ic{background:var(--infosoft);color:var(--infoink)}",
  ".k-cny .ic{background:var(--critsoft);color:var(--critink)}",
  ".todo .tx{flex:1;min-width:0}",
  ".todo .tx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;line-height:1.3}",
  ".todo .tx b small,.log .tx b small{font-size:13px;font-weight:500;color:var(--ink2);margin-left:5px}",
  ".todo .tx span{display:block;font-size:12.5px;color:var(--ink2);margin-top:1px}",
  ".todo .tag{font-size:11.5px;font-weight:700;margin-right:5px}",
  ".k-order .tag,.k-cny .tag{color:var(--critink)} .k-inbound .tag{color:var(--warnink)} .k-surge .tag{color:var(--surgeink)} .k-cost .tag,.k-review .tag{color:var(--infoink)}",
  ".chev{color:var(--ink3);flex:none}",
  ".calm{display:flex;align-items:center;gap:12px;padding:16px}",
  ".calm .ic{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;background:var(--goodsoft);color:var(--goodink);flex:none}",
  ".calm b{display:block;font-size:14.5px}.calm span{display:block;font-size:12.5px;color:var(--ink2);margin-top:1px}",
  "",
  "/* 춘절 알림 */",
  ".cny{display:flex;align-items:center;gap:12px;padding:14px;margin-top:10px;border-radius:20px;background:var(--critsoft);color:var(--ink)}",
  ".cny .dd{flex:none;min-width:58px;height:46px;padding:0 8px;border-radius:14px;background:var(--card);display:grid;place-items:center;font-weight:800;font-size:16px;color:var(--critink);letter-spacing:-.02em}",
  ".cny b{display:block;font-size:14px}.cny span{display:block;font-size:12.5px;color:var(--ink2);margin-top:1px}",
  "",
  "/* 판매 */",
  ".stats{display:grid;grid-template-columns:1fr 1fr;padding:16px 16px 4px}",
  ".stats div{min-width:0}",
  ".stats div+div{padding-left:16px;border-left:1px solid var(--line)}",
  ".stats span{display:block;font-size:12.5px;color:var(--ink3)}",
  ".stats b{display:block;font-size:21px;font-weight:800;letter-spacing:-.03em;margin-top:2px}",
  ".stats em{display:block;font-style:normal;font-size:12.5px;color:var(--ink2);margin-top:1px}",
  ".rank{padding:10px 16px 14px}",
  ".rank .rk{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;width:100%;padding:8px 0}",
  ".rank .nm{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
  ".rank .nm small{font-weight:500;color:var(--ink3);font-size:12.5px;margin-left:5px}",
  ".rank .vv{font-size:13.5px;font-weight:700}",
  ".rank .bb{grid-column:1/3;height:6px;border-radius:3px;background:var(--well);overflow:hidden}",
  ".rank .bb i{display:block;height:100%;border-radius:3px;background:var(--rg)}",
  "",
  "/* 재고 구성 막대 + 범례 */",
  ".mix{display:flex;gap:2px;height:8px}",
  ".mix i{display:block;min-width:3px;border-radius:4px}",
  ".mix .rg,.dot.rg{background:var(--rg)} .mix .inb,.dot.inb{background:var(--inb)} .mix .wh,.dot.wh{background:var(--wh)}",
  ".mix.none{background:var(--well);border-radius:4px}",
  ".dot{display:inline-block;width:8px;height:8px;border-radius:3px;margin-right:4px;vertical-align:1px}",
  ".legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--ink2);margin:0 4px 10px}",
  "",
  "/* 카테고리 */",
  ".cat{display:block;width:100%;padding:15px 16px}",
  ".cat+.cat{border-top:1px solid var(--line)}",
  ".cat .c1{display:flex;align-items:baseline;gap:8px}",
  ".cat .c1 b{font-size:15.5px;font-weight:800;letter-spacing:-.02em}",
  ".cat .c1 small{font-size:12.5px;color:var(--ink3)}",
  ".cat .c1 em{margin-left:auto;font-style:normal;font-size:15px;font-weight:700}",
  ".cat .mix{margin:10px 0 8px}",
  ".cat .c3{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:12px;color:var(--ink2)}",
  ".cat .c3 .r{margin-left:auto;color:var(--ink3)}",
  "",
  "/* 걸러 보기 */",
  ".chips{display:flex;gap:7px;overflow-x:auto;margin:0 -16px;padding:2px 16px 10px;scrollbar-width:none}",
  ".chips::-webkit-scrollbar{display:none}",
  ".chip{flex:none;height:34px;padding:0 13px;border-radius:17px;background:var(--card);border:1px solid var(--cardb);box-shadow:var(--shadow);font-size:13.5px;font-weight:600;color:var(--ink2);display:flex;align-items:center;gap:6px}",
  ".chip small{font-size:12px;font-weight:700;color:var(--ink3)}",
  ".chip.on{background:var(--ink);color:var(--bg);border-color:transparent}",
  ".chip.on small{color:inherit;opacity:.7}",
  "",
  "/* 상품 묶음 */",
  ".grp{margin-bottom:12px;overflow:hidden}",
  ".gh{display:flex;align-items:center;gap:8px;padding:15px 16px 9px}",
  ".gh .gt{flex:1;min-width:0}",
  ".gh b{display:block;font-size:16px;font-weight:800;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".gh span{display:block;font-size:12.5px;color:var(--ink3);margin-top:1px}",
  ".gh .more{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;color:var(--ink3);flex:none}",
  ".pill{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:8px;background:var(--well);font-size:11.5px;font-weight:700;color:var(--ink2);flex:none}",
  ".row{display:block;width:100%;padding:11px 16px 12px;border-top:1px solid var(--line)}",
  ".row .r1{display:flex;align-items:center;gap:6px;min-width:0}",
  ".row .op{font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
  ".row .tot{margin-left:auto;padding-left:6px;font-size:16px;font-weight:800;letter-spacing:-.02em;flex:none}",
  ".row .tot small{font-size:12px;font-weight:600;color:var(--ink3);margin-left:1px}",
  ".row .track{margin:8px 0 7px}",
  ".row .r3{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink2)}",
  ".row .run{font-weight:700;color:var(--ink)}",
  ".row .run.order{color:var(--critink)} .row .run.inbound{color:var(--warnink)} .row .run.off{color:var(--ink3);font-weight:600}",
  ".row .parts{margin-left:auto;display:flex;gap:9px;color:var(--ink3);flex:none}",
  ".bdg{display:inline-flex;align-items:center;gap:3px;height:21px;padding:0 7px;border-radius:7px;font-size:11.5px;font-weight:700;flex:none;white-space:nowrap}",
  ".bdg.order,.bdg.cny{background:var(--critsoft);color:var(--critink)} .bdg.inbound{background:var(--warnsoft);color:var(--warnink)}",
  ".bdg.surge{background:var(--surgesoft);color:var(--surgeink)} .bdg.cost{background:var(--infosoft);color:var(--infoink)}",
  ".fold{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:46px;margin:2px 0 12px;border-radius:16px;background:var(--well);font-size:13.5px;font-weight:600;color:var(--ink2)}",
  ".empty{padding:40px 20px;text-align:center;color:var(--ink3);font-size:14px}",
  "",
  "/* 기록 */",
  ".lday{margin:18px 4px 8px;font-size:13px;font-weight:700;color:var(--ink3)}",
  ".log{display:flex;align-items:center;gap:12px;padding:12px 14px}",
  ".log+.log{border-top:1px solid var(--line)}",
  ".log .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:var(--well);color:var(--ink2);flex:none}",
  ".log.auto .ic{background:var(--accentsoft);color:var(--accent)} .log.rev .ic{background:var(--infosoft);color:var(--infoink)}",
  ".log .tx{flex:1;min-width:0}",
  ".log .tx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.3}",
  ".log .tx span{display:block;font-size:12.5px;color:var(--ink3);margin-top:1px}",
  ".log .dl{font-size:15.5px;font-weight:800;letter-spacing:-.02em;flex:none}",
  ".log .dl.up{color:var(--goodink)} .log .dl.zero{color:var(--ink3)}",
  ".log .acts{display:flex;gap:6px;margin-top:8px}",
  ".mini{height:30px;padding:0 11px;border-radius:10px;background:var(--well);font-size:12.5px;font-weight:700;color:var(--ink)}",
  ".mini.pri{background:var(--accent);color:var(--accentink)}",
  "",
  "/* 설정 */",
  ".set{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:10px 16px}",
  ".set+.set{border-top:1px solid var(--line)}",
  ".set .ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--well);color:var(--ink2);flex:none}",
  ".set .tx{flex:1;min-width:0}",
  ".set .tx b{display:block;font-size:14.5px;font-weight:600}",
  ".set .tx span{display:block;font-size:12.5px;color:var(--ink3);margin-top:1px}",
  ".set input{flex:1;text-align:right;font-size:14.5px;font-weight:600}",
  ".set input::placeholder{color:var(--ink3);font-weight:500}",
  ".seg{display:flex;padding:3px;border-radius:12px;background:var(--well);flex:none}",
  ".seg button{height:30px;padding:0 13px;border-radius:9px;font-size:13px;font-weight:700;color:var(--ink3)}",
  ".seg button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}",
  ".foot{margin:18px 4px 0;font-size:12px;color:var(--ink3);text-align:center;line-height:1.6}",
  "",
  "/* 처음 화면 */",
  ".onb{padding:calc(60px + env(safe-area-inset-top)) 8px 0;text-align:center}",
  ".onb .big{width:96px;height:96px;margin:0 auto 22px;border-radius:30px;background:radial-gradient(120% 120% at 100% 0%,var(--hero3),var(--hero2) 55%,var(--hero1));display:grid;place-items:center;color:#fff;box-shadow:0 24px 44px -20px var(--heroglow)}",
  ".onb h1{margin:0 0 8px;font-size:26px;font-weight:800;letter-spacing:-.03em}",
  ".onb p{margin:0 0 26px;font-size:14.5px;color:var(--ink2);line-height:1.55}",
  "",
  "/* 아래 메뉴 */",
  "#dock{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10;display:flex;gap:2px;padding:6px;border-radius:26px;background:var(--dock);-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);border:1px solid var(--line);box-shadow:0 14px 34px -12px rgba(0,0,0,.28)}",
  "#dock button{width:74px;height:52px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:700;color:var(--ink3);position:relative}",
  "#dock button.on{background:var(--accentsoft);color:var(--accent)}",
  "#dock .cnt{position:absolute;top:5px;right:17px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--crit);color:#fff;font-size:10.5px;font-weight:800;display:grid;place-items:center}",
  "",
  "/* 아래에서 올라오는 창 */",
  "#dim{position:fixed;inset:0;z-index:20;background:var(--dim);opacity:0;pointer-events:none;transition:opacity .25s}",
  "#sheet{position:fixed;left:0;right:0;bottom:var(--kb,0px);z-index:22;max-height:calc(92% - var(--kb,0px));overflow-y:auto;-webkit-overflow-scrolling:touch;padding:8px 18px calc(22px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:var(--card);border-top:1px solid var(--cardb);transform:translateY(105%);transition:transform .34s cubic-bezier(.2,.9,.25,1);box-shadow:0 -18px 50px -20px rgba(0,0,0,.35)}",
  ".sheet #dim{opacity:1;pointer-events:auto}",
  ".sheet #sheet{transform:none}",
  ".grab{width:38px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 12px}",
  ".sh{display:flex;align-items:flex-start;gap:10px;margin-bottom:14px}",
  ".sh .tt{flex:1;min-width:0}",
  ".sh small{display:block;font-size:12.5px;font-weight:600;color:var(--ink3)}",
  ".sh h2{margin:2px 0 0;font-size:21px;font-weight:800;letter-spacing:-.03em;line-height:1.25}",
  ".sh p{margin:3px 0 0;font-size:13px;color:var(--ink2)}",
  ".xbtn{width:34px;height:34px;border-radius:12px;background:var(--well);display:grid;place-items:center;color:var(--ink2);flex:none}",
  ".note{display:flex;align-items:flex-start;gap:10px;padding:12px 13px;border-radius:16px;margin-bottom:8px;font-size:13px;line-height:1.45}",
  ".note b{display:block;font-size:13.5px}",
  ".note.order,.note.cny{background:var(--critsoft)} .note.order svg,.note.cny svg{color:var(--critink)}",
  ".note.inbound{background:var(--warnsoft)} .note.inbound svg{color:var(--warnink)}",
  ".note.surge{background:var(--surgesoft)} .note.surge svg{color:var(--surgeink)}",
  ".note.cost,.note.info{background:var(--infosoft)} .note.cost svg,.note.info svg{color:var(--infoink)}",
  ".note.good{background:var(--goodsoft)} .note.good svg{color:var(--goodink)}",
  ".trio{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0 10px}",
  ".trio>*{display:block;padding:12px 12px 11px;border-radius:16px;background:var(--well);min-width:0}",
  ".trio span{display:block;font-size:12px;color:var(--ink2);white-space:nowrap}",
  ".trio b{display:block;font-size:23px;font-weight:800;letter-spacing:-.03em;margin-top:3px}",
  ".trio em{display:block;font-style:normal;font-size:11.5px;font-weight:700;color:var(--accent);margin-top:2px}",
  ".blk{margin-top:18px}",
  ".blk h3{margin:0 0 8px;font-size:14px;font-weight:800;color:var(--ink2)}",
  ".runway{padding:14px;border-radius:18px;background:var(--well)}",
  ".runway .rv{display:flex;align-items:baseline;gap:8px}",
  ".runway .rv b{font-size:26px;font-weight:800;letter-spacing:-.03em}",
  ".runway .rv span{font-size:13px;color:var(--ink2)}",
  ".rwbar{position:relative;height:10px;border-radius:5px;background:var(--line);margin:14px 0 22px}",
  ".rwbar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:var(--accent);min-width:4px}",
  ".rwbar i.order{background:var(--crit)}",
  ".rwbar u{position:absolute;top:-4px;bottom:-4px;width:2px;border-radius:1px;background:var(--ink)}",
  ".rwbar em{position:absolute;top:15px;transform:translateX(-50%);font-style:normal;font-size:11px;font-weight:700;color:var(--ink2);white-space:nowrap}",
  ".rwbar em.l{transform:none;left:0;color:var(--ink3);font-weight:600}.rwbar em.r{transform:none;right:0;color:var(--ink3);font-weight:600}",
  ".kv{display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px}",
  ".kv:last-child{border-bottom:0}",
  ".kv span{color:var(--ink2);flex:none}",
  ".kv b{margin-left:auto;font-weight:700;text-align:right}",
  ".kv b small{font-weight:500;color:var(--ink3);font-size:12.5px;margin-left:4px}",
  ".field{margin-left:auto;display:flex;align-items:center;gap:4px;height:36px;padding:0 11px;border-radius:11px;background:var(--well);font-weight:700}",
  ".field input{width:84px;text-align:right;font-weight:700}",
  ".field.wide input{width:150px}",
  ".runway .field{background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}",
  ".btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;border-radius:17px;background:var(--accent);color:var(--accentink);font-size:16px;font-weight:700}",
  ".btn.ghost{background:var(--well);color:var(--ink)}",
  ".btn.danger{background:var(--critsoft);color:var(--critink)}",
  ".btn[disabled]{opacity:.45}",
  ".btns{display:grid;gap:8px;margin-top:16px}",
  ".btns.two{grid-template-columns:1fr 1fr}",
  ".big{display:flex;align-items:center;justify-content:center;gap:10px;height:76px;margin:6px 0 4px;font-size:44px;font-weight:800;letter-spacing:-.04em}",
  ".big input{text-align:center;font-weight:800;min-width:1em;max-width:240px}",
  ".big small{font-size:18px;font-weight:700;color:var(--ink3)}",
  ".quick{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:4px 0 6px}",
  ".quick button{height:36px;padding:0 13px;border-radius:12px;background:var(--well);font-size:13.5px;font-weight:700}",
  ".quick button.on{background:var(--ink);color:var(--bg)}",
  ".hint{font-size:12.5px;color:var(--ink3);text-align:center;margin:6px 0 0;line-height:1.5}",
  ".sumrow{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:4px 0 14px}",
  ".sumrow div{padding:11px 4px;border-radius:14px;background:var(--well);text-align:center}",
  ".sumrow b{display:block;font-size:20px;font-weight:800;letter-spacing:-.03em}",
  ".sumrow span{display:block;font-size:11.5px;color:var(--ink2);margin-top:1px}",
  ".chg{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px}",
  ".chg:last-child{border-bottom:0}",
  ".chg b{flex:1;min-width:0;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".chg span{color:var(--ink2);flex:none;white-space:nowrap}",
  ".chg span i{font-style:normal;color:var(--ink3)}",
  "details{margin-top:12px;font-size:13px;color:var(--ink2)}",
  "details summary{list-style:none;font-weight:700;color:var(--ink3);text-align:center;padding:6px}",
  "details summary::-webkit-details-marker{display:none}",
  ".spin{width:46px;height:46px;margin:28px auto 18px;border-radius:50%;border:4px solid var(--well);border-top-color:var(--accent);animation:spin 1s linear infinite}",
  "@keyframes spin{to{transform:rotate(360deg)}}",
  "#toast{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));z-index:30;transform:translate(-50%,-140px);max-width:88%;padding:12px 18px;border-radius:20px;background:var(--ink);color:var(--bg);font-size:14px;font-weight:600;text-align:center;transition:transform .3s cubic-bezier(.2,.9,.25,1);box-shadow:0 12px 30px -10px rgba(0,0,0,.4)}",
  "#toast.on{transform:translate(-50%,0)}",
  "</style>",
  "</head>",
  "<body>",
  "<div id=\"app\">",
  "<div id=\"view\"></div>",
  "<nav id=\"dock\"></nav>",
  "<div id=\"dim\" data-act=\"close\"></div>",
  "<div id=\"sheet\" role=\"dialog\" aria-label=\"자세히\"></div>",
  "<div id=\"toast\" role=\"status\"></div>",
  "<input type=\"file\" id=\"file\" accept=\".xlsx,.json,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\" style=\"position:absolute;left:-999px;opacity:0;width:1px;height:1px\">",
  "</div>",
  "<script>",
  "var BOOT = /*__DATA__*/null;",
  "// ===== 재고 관제센터 · 계산 규칙 =====",
  "// 화면(ui.html)과 앱 본체(main.js)가 똑같이 쓰는 순수 계산입니다. 아이폰 기능은 쓰지 않습니다.",
  "const Core = (() => {",
  "  const DAY = 86400000",
  "  const LEAD_DEFAULT = 14   // 중국 발주 리드타임 기본값(일)",
  "  const ORDER_BUFFER = 7    // 발주 필요: (총 재고 ÷ 하루 판매) <= 리드타임 + 7",
  "  const INBOUND_DAYS = 14   // 쿠팡 입고 필요: (쿠팡측 재고 ÷ 하루 판매) <= 14 이고 창고에 재고가 있을 때",
  "  const SURGE_Q7 = 3        // 판매 급증: 7일 판매 3개 이상이고",
  "  const SURGE_RATIO = 1.4   //            7일 하루 평균이 30일 하루 평균의 1.4배 이상",
  "  const SMALL_RETURN = 3    // 입고중 없이 이만큼 이하로 늘면 취소·반품 재입고로 보고 자동 차감하지 않습니다",
  "  const AUTO_REASON = \"쿠팡 그로스 입고 자동 차감\"",
  "  const REVIEW_REASON = \"쿠팡 재고 소폭 증가 · 자동 차감 안 함\"",
  "  const MANUAL_REASON = \"직접 수정\"",
  "  const NO_CAT = \"미분류\"",
  "  // 2027년 춘절(중국)·설날(한국)이 겹칩니다 → 1월 중순 전에 발주",
  "  const CNY = { from: [2027, 2, 5], to: [2027, 2, 13], orderBy: [2027, 1, 15], label: \"춘절 2/5~2/13 · 설 2/6~2/9\" }",
  "",
  "  const pad2 = (n) => String(n).padStart(2, \"0\")",
  "  const str = (v) => (v === undefined || v === null ? \"\" : String(v).trim())",
  "  const arr = (v) => (Array.isArray(v) ? v : [])",
  "  // 숫자 읽기: \"1,234\", \"34\", \"-\"(없음 → 0), 음수(반품으로 생긴 -4)도 읽습니다",
  "  const int = (v) => {",
  "    if (typeof v === \"number\") return isFinite(v) ? Math.round(v) : 0",
  "    const s = str(v).replace(/[,\\s원개일]/g, \"\")",
  "    if (!s || s === \"-\") return 0",
  "    const n = Number(s)",
  "    return isFinite(n) ? Math.round(n) : 0",
  "  }",
  "  const pos = (v) => Math.max(0, int(v))",
  "  const won = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? \"-\" : \"\") + String(Math.abs(v)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, \",\") }",
  "  const stamp = (ts) => { const d = new Date(ts); return d.getFullYear() + \"-\" + pad2(d.getMonth() + 1) + \"-\" + pad2(d.getDate()) + \" \" + pad2(d.getHours()) + \":\" + pad2(d.getMinutes()) }",
  "  const logTs = (ts) => { const d = new Date(ts); return pad2(d.getMonth() + 1) + \"/\" + pad2(d.getDate()) + \" \" + pad2(d.getHours()) + \":\" + pad2(d.getMinutes()) }",
  "  // \"2026-12-25 23:05\" → 시각(ms). 읽을 수 없으면 0",
  "  const parseStamp = (s) => { const m = /^(\\d{4})-(\\d{1,2})-(\\d{1,2})[ T](\\d{1,2}):(\\d{2})/.exec(str(s)); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime() : 0 }",
  "  // 쿠팡 윙 엑셀 파일 이름(inventory_health_sku_info_20261225230505.xlsx)에 들어 있는 내려받은 시각",
  "  const stampFromName = (name) => { const m = /(20\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{2})/.exec(str(name)); return m ? m[1] + \"-\" + m[2] + \"-\" + m[3] + \" \" + m[4] + \":\" + m[5] : \"\" }",
  "  const label = (s) => s.name + (s.opt ? \" (\" + s.opt + \")\" : \"\")",
  "",
  "  function emptyState() {",
  "    return { v: 1, store: \"\", theme: \"light\", syncTime: \"\", sourceExcel: \"\", skus: [], whLogs: [], hiddenSkus: [], hiddenGroups: [], syncs: [] }",
  "  }",
  "  function normSku(o) {",
  "    const lead = int(o.leadTimeDays)",
  "    return {",
  "      sku: str(o.sku), product_id: str(o.product_id), option_id: str(o.option_id),",
  "      cat: str(o.cat) || NO_CAT, name: str(o.name) || str(o.fullName) || \"이름 없음\", fullName: str(o.fullName) || str(o.name), opt: str(o.opt),",
  "      grade: str(o.grade) || \"NEW\", winner: str(o.winner),",
  "      rgStock: pos(o.rgStock), inbound: pos(o.inbound), whStock: pos(o.whStock),",
  "      leadTimeDays: lead > 0 ? lead : LEAD_DEFAULT, unitCostKrw: pos(o.unitCostKrw),",
  "      q7: int(o.q7), q30: int(o.q30), rev7: int(o.rev7), rev30: int(o.rev30), doc: pos(o.doc),",
  "      coupangRecQty: pos(o.coupangRecQty), returns30d: pos(o.returns30d), custom: !!o.custom,",
  "    }",
  "  }",
  "  function migrate(d) {",
  "    const base = emptyState()",
  "    const st = Object.assign({}, base, d && typeof d === \"object\" ? d : {})",
  "    st.skus = arr(st.skus).filter((x) => x && str(x.sku)).map(normSku)",
  "    st.whLogs = arr(st.whLogs).filter(Boolean).map((l) => ({ ts: str(l.ts), label: str(l.label), delta: int(l.delta), reason: str(l.reason), sku: str(l.sku), todo: l.todo ? pos(l.todo) : 0 }))",
  "    st.hiddenSkus = arr(st.hiddenSkus).map(String)",
  "    st.hiddenGroups = arr(st.hiddenGroups).map(String)",
  "    st.syncs = arr(st.syncs).slice(0, 30)",
  "    st.theme = st.theme === \"dark\" ? \"dark\" : \"light\"",
  "    st.store = str(st.store)",
  "    st.v = 1",
  "    return st",
  "  }",
  "  const isHidden = (st, s) => st.hiddenSkus.indexOf(s.sku) >= 0 || st.hiddenGroups.indexOf(s.name) >= 0",
  "  const visible = (st) => st.skus.filter((s) => !isHidden(st, s))",
  "",
  "  // 다른 도구가 만든 스냅샷(JSON)을 그대로 불러옵니다. 가게 이름·화면 모드는 지금 것을 지킵니다.",
  "  function fromSnapshot(j, keep) {",
  "    if (!j || typeof j !== \"object\" || !Array.isArray(j.skus)) throw new Error(\"스냅샷 파일이 아니에요\")",
  "    const st = emptyState()",
  "    if (keep) { st.store = str(keep.store); st.theme = keep.theme === \"dark\" ? \"dark\" : \"light\"; st.syncs = arr(keep.syncs).slice() }",
  "    st.syncTime = str(j.sync_time); st.sourceExcel = str(j.source_excel)",
  "    st.hiddenSkus = arr(j.hidden_skus).map(String); st.hiddenGroups = arr(j.hidden_groups).map(String)",
  "    const seen = {}",
  "    for (const o of j.skus) {",
  "      if (!o || !str(o.sku) || seen[str(o.sku)]) continue",
  "      seen[str(o.sku)] = 1",
  "      const s = normSku(o)",
  "      st.skus.push(s)",
  "      if (o.hidden && !isHidden(st, s)) st.hiddenSkus.push(s.sku)",
  "    }",
  "    st.whLogs = arr(j.wh_logs).filter(Boolean).map((l) => ({ ts: str(l.ts), label: str(l.label), delta: int(l.delta), reason: str(l.reason), sku: str(l.sku), todo: 0 }))",
  "    return st",
  "  }",
  "  // 같은 모양의 스냅샷으로 내보냅니다 (다른 도구와 주고받을 수 있게)",
  "  function toSnapshot(st, now) {",
  "    return {",
  "      generated_at: stamp(now), sync_time: st.syncTime, source_excel: st.sourceExcel,",
  "      hidden_skus: st.hiddenSkus.slice(), hidden_groups: st.hiddenGroups.slice(),",
  "      wh_logs: st.whLogs.map((l) => ({ ts: l.ts, label: l.label, delta: l.delta, reason: l.reason })),",
  "      skus: st.skus.map((s) => ({",
  "        sku: s.sku, product_id: s.product_id, option_id: s.option_id, cat: s.cat, name: s.name, fullName: s.fullName, opt: s.opt, grade: s.grade, winner: s.winner,",
  "        rgStock: s.rgStock, inbound: s.inbound, whStock: s.whStock, leadTimeDays: s.leadTimeDays, unitCostKrw: s.unitCostKrw,",
  "        q7: s.q7, q30: s.q30, rev7: s.rev7, rev30: s.rev30, doc: s.doc, coupangRecQty: String(s.coupangRecQty), returns30d: s.returns30d ? String(s.returns30d) : \"-\", hidden: isHidden(st, s),",
  "      })),",
  "    }",
  "  }",
  "",
  "  // ---------- SKU 하나의 계산 ----------",
  "  function metrics(s, now) {",
  "    const rg = pos(s.rgStock), inb = pos(s.inbound), wh = pos(s.whStock)",
  "    const q7 = int(s.q7), q30 = int(s.q30)",
  "    const d7 = q7 / 7, d30 = q30 / 30",
  "    const vel = Math.max(d7, d30, 0)               // 보수적으로, 더 빠른 쪽 속도",
  "    const total = rg + inb + wh, coupang = rg + inb",
  "    const lead = int(s.leadTimeDays) > 0 ? int(s.leadTimeDays) : LEAD_DEFAULT",
  "    const cost = pos(s.unitCostKrw)",
  "    const daysTotal = vel > 0 ? total / vel : Infinity",
  "    const daysCoupang = vel > 0 ? coupang / vel : Infinity",
  "    const ratio = d30 > 0 ? d7 / d30 : d7 > 0 ? Infinity : 0",
  "    const surge = q7 >= SURGE_Q7 && ratio >= SURGE_RATIO",
  "    const order = vel > 0 && daysTotal <= lead + ORDER_BUFFER",
  "    const inbound = vel > 0 && daysCoupang <= INBOUND_DAYS && wh > 0",
  "    const costMissing = s.grade === \"NEW\" && (rg > 0 || q30 !== 0) && cost === 0",
  "    const m = {",
  "      rg, inb, wh, total, coupang, q7, q30, d7, d30, vel, lead, cost, daysTotal, daysCoupang, ratio, surge, order, inbound, costMissing,",
  "      orderIn: vel > 0 ? daysTotal - (lead + ORDER_BUFFER) : Infinity,   // 며칠 뒤에 발주가 필요해지는지 (0 이하면 지금)",
  "      capCoupang: coupang * cost, capWh: wh * cost, capital: total * cost,",
  "      soldOut: total === 0, idle: vel === 0, cny: false,",
  "    }",
  "    const c = now ? cnyInfo(now) : null",
  "    // 춘절이 끝난 뒤에 발주하면 (끝나는 날 + 리드타임 + 7일)에야 들어옵니다. 그 전에 바닥나면 춘절 전에 발주해야 합니다.",
  "    if (c && vel > 0 && now + daysTotal * DAY < c.to + (lead + ORDER_BUFFER) * DAY) m.cny = true",
  "    m.state = m.order ? \"order\" : m.inbound ? \"inbound\" : m.soldOut ? \"out\" : m.idle ? \"idle\" : \"ok\"",
  "    return m",
  "  }",
  "  function cnyInfo(now) {",
  "    const at = (a, h, mi) => new Date(a[0], a[1] - 1, a[2], h, mi).getTime()",
  "    const from = at(CNY.from, 0, 0), to = at(CNY.to, 23, 59), by = at(CNY.orderBy, 23, 59)",
  "    if (now > to || to - now > 150 * DAY) return null",
  "    return { from, to, by, daysToOrderBy: Math.ceil((by - now) / DAY), label: CNY.label }",
  "  }",
  "",
  "  // ---------- 전체 요약 (관제 화면) ----------",
  "  function summary(st, now) {",
  "    const list = visible(st).map((s) => ({ s, m: metrics(s, now) }))",
  "    const sum = (f) => list.reduce((a, x) => a + f(x), 0)",
  "    const out = {",
  "      list, count: list.length, active: list.filter((x) => x.m.total > 0 || x.m.vel > 0).length,",
  "      units: sum((x) => x.m.total), unitsCoupang: sum((x) => x.m.coupang), unitsWh: sum((x) => x.m.wh),",
  "      capital: sum((x) => x.m.capital), capCoupang: sum((x) => x.m.capCoupang), capWh: sum((x) => x.m.capWh),",
  "      rev7: sum((x) => x.s.rev7), rev30: sum((x) => x.s.rev30), q7: sum((x) => x.m.q7), q30: sum((x) => x.m.q30),",
  "      order: list.filter((x) => x.m.order), inbound: list.filter((x) => x.m.inbound), surge: list.filter((x) => x.m.surge),",
  "      costMissing: list.filter((x) => x.m.costMissing), cnyRisk: list.filter((x) => x.m.cny && !x.m.order), cny: cnyInfo(now), cats: [],",
  "    }",
  "    const by = {}",
  "    for (const x of list) {",
  "      const c = by[x.s.cat] || (by[x.s.cat] = { cat: x.s.cat, n: 0, units: 0, coupang: 0, inb: 0, rg: 0, wh: 0, capital: 0, rev30: 0, alerts: 0 })",
  "      if (x.m.total > 0 || x.m.vel > 0) c.n++",
  "      c.units += x.m.total; c.rg += x.m.rg; c.inb += x.m.inb; c.wh += x.m.wh; c.capital += x.m.capital; c.rev30 += x.s.rev30",
  "      if (x.m.order || x.m.inbound) c.alerts++",
  "    }",
  "    out.cats = Object.keys(by).map((k) => by[k]).sort((a, b) => b.capital - a.capital || b.units - a.units)",
  "    return out",
  "  }",
  "",
  "  // ---------- 쿠팡 윙 엑셀 → 줄 ----------",
  "  // grid: 시트를 [줄][칸] 글자로 읽은 것. 머리글 두 줄 뒤부터 내용이고, 칸 순서는 윙 '로켓그로스 재고현황' 엑셀 그대로입니다.",
  "  function rowsFromGrid(grid) {",
  "    let h = -1, off = 0",
  "    for (let i = 0; i < Math.min(arr(grid).length, 12) && h < 0; i++) {",
  "      const c = arr(grid[i]).findIndex((x) => /SKU\\s*ID/i.test(str(x)))",
  "      if (c >= 0) { h = i; off = c - 3 }",
  "    }",
  "    if (h < 0) throw new Error(\"쿠팡 윙 재고현황 엑셀이 아니에요 (SKU ID 칸을 찾지 못했어요)\")",
  "    const sub = arr(grid[h + 1]).some((x) => /지난\\s*7일|지난\\s*30일/.test(str(x)))",
  "    const rows = []",
  "    for (let i = h + (sub ? 2 : 1); i < grid.length; i++) {",
  "      const r = arr(grid[i]), g = (k) => str(r[k + off])",
  "      const sku = g(3).replace(/\\.0$/, \"\")",
  "      if (!/^\\d{3,}$/.test(sku)) continue",
  "      rows.push({",
  "        sku, product_id: g(1).replace(/\\.0$/, \"\"), option_id: g(2).replace(/\\.0$/, \"\"), fullName: g(4), opt: g(5), grade: g(6) || \"NEW\",",
  "        rgStock: pos(g(7)), inbound: pos(g(8)), winner: /아님/.test(g(9)) ? \"아이템위너아님\" : g(9) ? \"아이템위너\" : \"\",",
  "        rev7: int(g(10)), rev30: int(g(11)), q7: int(g(12)), q30: int(g(13)), doc: pos(g(14)),",
  "        coupangRecQty: pos(g(18)), returns30d: pos(g(28)),",
  "      })",
  "    }",
  "    return rows",
  "  }",
  "  // 스냅샷(JSON)에서 쿠팡 쪽 수치만 뽑아 엑셀 줄과 같은 모양으로 만듭니다",
  "  function rowsFromSnapshot(j) {",
  "    if (!j || !Array.isArray(j.skus)) throw new Error(\"스냅샷 파일이 아니에요\")",
  "    return j.skus.filter((o) => o && str(o.sku)).map((o) => ({",
  "      sku: str(o.sku), product_id: str(o.product_id), option_id: str(o.option_id), fullName: str(o.fullName) || str(o.name), opt: str(o.opt), grade: str(o.grade) || \"NEW\",",
  "      rgStock: pos(o.rgStock), inbound: pos(o.inbound), winner: str(o.winner), rev7: int(o.rev7), rev30: int(o.rev30), q7: int(o.q7), q30: int(o.q30), doc: pos(o.doc),",
  "      coupangRecQty: pos(o.coupangRecQty), returns30d: pos(o.returns30d), name: str(o.name), cat: str(o.cat),",
  "    }))",
  "  }",
  "",
  "  // ---------- 동기화: 새 쿠팡 수치를 반영하고, 그로스로 보낸 만큼 내 창고에서 뺍니다 ----------",
  "  // 지금 상태(st)는 건드리지 않고, 새 상태와 무엇이 바뀌었는지(report)를 돌려줍니다.",
  "  function applySync(st, rows, meta) {",
  "    const next = migrate(JSON.parse(JSON.stringify(st)))",
  "    const now = (meta && meta.now) || Date.now()",
  "    const rep = { updated: [], added: [], deducted: [], review: [], short: [], skipped: 0, total: arr(rows).length }",
  "    const byId = {}",
  "    for (const s of next.skus) byId[s.sku] = s",
  "    const logs = []",
  "    for (const r of arr(rows)) {",
  "      const cur = byId[r.sku]",
  "      if (!cur) {",
  "        // 처음 보는 SKU: 신품이고 재고나 판매가 있을 때만 새로 추적합니다. 원가는 추정하지 않고 0으로 둡니다(입력 요청).",
  "        if (str(r.grade) === \"NEW\" && (r.rgStock > 0 || r.q30 !== 0 || r.inbound > 0)) {",
  "          const sib = next.skus.find((x) => x.product_id && x.product_id === r.product_id)",
  "          const flat = str(r.fullName).replace(/\\s/g, \"\")",
  "          const cats = next.skus.map((x) => x.cat).filter((c, i, a) => c !== NO_CAT && a.indexOf(c) === i).sort((a, b) => b.length - a.length)",
  "          const s = normSku(Object.assign({}, r, {",
  "            name: str(r.name) || (sib ? sib.name : str(r.fullName)), cat: str(r.cat) || (sib ? sib.cat : cats.find((c) => flat.indexOf(c.replace(/\\s/g, \"\")) >= 0) || NO_CAT),",
  "            whStock: 0, leadTimeDays: sib ? sib.leadTimeDays : LEAD_DEFAULT, unitCostKrw: 0,",
  "          }))",
  "          next.skus.push(s); byId[s.sku] = s",
  "          rep.added.push({ sku: s.sku, label: label(s), rgStock: s.rgStock, inbound: s.inbound })",
  "        } else rep.skipped++",
  "        continue",
  "      }",
  "      const prevStock = cur.rgStock, prevInb = cur.inbound, prevWh = cur.whStock",
  "      for (const k of [\"rgStock\", \"inbound\", \"rev7\", \"rev30\", \"q7\", \"q30\", \"doc\", \"coupangRecQty\", \"returns30d\"]) cur[k] = r[k]",
  "      if (r.winner) cur.winner = r.winner",
  "      if (r.grade) cur.grade = r.grade",
  "      if (r.fullName) cur.fullName = r.fullName",
  "      if (r.opt && !cur.custom) cur.opt = r.opt",
  "      if (r.product_id) cur.product_id = r.product_id",
  "      if (r.option_id) cur.option_id = r.option_id",
  "      const dInb = cur.inbound - prevInb",
  "      const dTot = cur.rgStock + cur.inbound - (prevStock + prevInb)",
  "      let want = 0",
  "      if (dInb > 0) want = dInb                    // 입고중이 늘었다 = 창고에서 그만큼 보냈다",
  "      else if (dTot > SMALL_RETURN) want = dTot    // 입고중을 거치지 않고 쿠팡 쪽이 순증가",
  "      else if (dTot > 0) {                         // 조금 늘었다 = 취소·반품 재입고일 수 있어 빼지 않고 기록만",
  "        if (prevWh > 0) { logs.push({ ts: logTs(now), label: label(cur), delta: 0, reason: REVIEW_REASON, sku: cur.sku, todo: dTot }); rep.review.push({ sku: cur.sku, label: label(cur), qty: dTot }) }",
  "      }",
  "      // (입고중이 줄고 판매가능이 그만큼 늘어난 것은 이미 뺀 물량이 도착한 것이라 다시 빼지 않습니다)",
  "      if (want > 0) {",
  "        const applied = Math.min(prevWh, want)",
  "        if (applied > 0) {",
  "          cur.whStock = prevWh - applied",
  "          logs.push({ ts: logTs(now), label: label(cur), delta: -applied, reason: AUTO_REASON, sku: cur.sku, todo: 0 })",
  "          rep.deducted.push({ sku: cur.sku, label: label(cur), qty: applied, from: prevWh, to: cur.whStock })",
  "        }",
  "        if (applied < want) rep.short.push({ sku: cur.sku, label: label(cur), qty: want - applied })",
  "      }",
  "      if (cur.rgStock !== prevStock || cur.inbound !== prevInb || cur.whStock !== prevWh) {",
  "        rep.updated.push({ sku: cur.sku, label: label(cur), rg: [prevStock, cur.rgStock], inb: [prevInb, cur.inbound], wh: [prevWh, cur.whStock] })",
  "      }",
  "    }",
  "    next.whLogs = logs.concat(next.whLogs).slice(0, 500)",
  "    next.syncTime = (meta && meta.syncTime) || stamp(now)",
  "    next.sourceExcel = (meta && meta.source) || next.sourceExcel",
  "    next.syncs = [{ at: stamp(now), syncTime: next.syncTime, source: str(meta && meta.source), rows: rep.total, updated: rep.updated.length, added: rep.added.length, deducted: rep.deducted.reduce((a, x) => a + x.qty, 0) }].concat(next.syncs).slice(0, 30)",
  "    return { state: next, report: rep }",
  "  }",
  "",
  "  // ---------- 직접 고치기 (상태를 그 자리에서 바꿉니다) ----------",
  "  const find = (st, sku) => st.skus.find((s) => s.sku === String(sku))",
  "  function setWh(st, sku, value, reason, now) {",
  "    const s = find(st, sku); if (!s) return 0",
  "    const v = pos(value), delta = v - s.whStock",
  "    if (!delta) return 0",
  "    s.whStock = v",
  "    st.whLogs.unshift({ ts: logTs(now), label: label(s), delta, reason: str(reason) || MANUAL_REASON, sku: s.sku, todo: 0 })",
  "    st.whLogs.length = Math.min(st.whLogs.length, 500)",
  "    return delta",
  "  }",
  "  // '확인 필요'로 남겨 둔 소폭 증가를 창고에서 빼기로 확정합니다",
  "  function confirmReview(st, index, now) {",
  "    const l = st.whLogs[index]; if (!l || !l.todo) return 0",
  "    const s = find(st, l.sku); const qty = s ? Math.min(s.whStock, l.todo) : 0",
  "    l.todo = 0",
  "    if (!qty) { l.reason = REVIEW_REASON + \" (확인함)\"; return 0 }",
  "    s.whStock -= qty",
  "    l.delta = -qty; l.reason = AUTO_REASON + \" (확인 후)\"; l.ts = logTs(now)",
  "    return qty",
  "  }",
  "  function dismissReview(st, index) { const l = st.whLogs[index]; if (l && l.todo) { l.todo = 0; l.reason = REVIEW_REASON + \" (재입고로 확인)\" } }",
  "  function setLead(st, sku, v) { const s = find(st, sku); if (s) s.leadTimeDays = Math.min(365, Math.max(1, int(v) || LEAD_DEFAULT)) }",
  "  function setCost(st, sku, v) { const s = find(st, sku); if (s) s.unitCostKrw = pos(v) }",
  "  function setInfo(st, sku, o) { const s = find(st, sku); if (!s) return; if (str(o.name)) s.name = str(o.name); if (o.opt !== undefined) s.opt = str(o.opt); if (str(o.cat)) s.cat = str(o.cat) }",
  "  function hideSku(st, sku, on) { const k = String(sku), i = st.hiddenSkus.indexOf(k); if (on && i < 0) st.hiddenSkus.push(k); if (!on && i >= 0) st.hiddenSkus.splice(i, 1) }",
  "  function hideGroup(st, name, on) { const i = st.hiddenGroups.indexOf(name); if (on && i < 0) st.hiddenGroups.push(name); if (!on && i >= 0) st.hiddenGroups.splice(i, 1) }",
  "  function addCustom(st, o, now) {",
  "    const s = normSku(Object.assign({}, o, { sku: str(o.sku) || \"M\" + now.toString(36).toUpperCase(), custom: true, grade: \"NEW\" }))",
  "    if (find(st, s.sku)) throw new Error(\"이미 있는 SKU ID예요\")",
  "    st.skus.push(s)",
  "    return s",
  "  }",
  "  function removeSku(st, sku) { const i = st.skus.findIndex((s) => s.sku === String(sku)); if (i >= 0) st.skus.splice(i, 1); hideSku(st, sku, false) }",
  "",
  "  return {",
  "    DAY, LEAD_DEFAULT, ORDER_BUFFER, INBOUND_DAYS, SURGE_Q7, SURGE_RATIO, SMALL_RETURN, AUTO_REASON, REVIEW_REASON, MANUAL_REASON, NO_CAT,",
  "    int, pos, str, won, stamp, logTs, parseStamp, stampFromName, label,",
  "    emptyState, normSku, migrate, isHidden, visible, fromSnapshot, toSnapshot, metrics, cnyInfo, summary,",
  "    rowsFromGrid, rowsFromSnapshot, applySync, find, setWh, confirmReview, dismissReview, setLead, setCost, setInfo, hideSku, hideGroup, addCustom, removeSku,",
  "  }",
  "})()",
  "",
  "",
  "// ---------- 앱 본체와 주고받기 ----------",
  "// 화면이 뜨는 동안(띄운 직후)에 앱과 말을 주고받으면 화면이 까맣게 남는 일이 있습니다 (아이폰에서 확인).",
  "// 그래서 보낼 말은 모아 두었다가, 화면이 자리 잡은 뒤(처음 2.5초, 다시 보이게 된 뒤 1.5초)에 하나씩 보냅니다.",
  "window.__q = []; window.__waiting = false;",
  "var holdUntil = Date.now() + 2500, flushT = 0, CB = {}, seq = 0;",
  "function flush(){",
  "  if (!window.__waiting || !window.__q.length) return;",
  "  var wait = holdUntil - Date.now();",
  "  if (wait > 0) { clearTimeout(flushT); flushT = setTimeout(flush, wait + 30); return; }",
  "  if (typeof completion !== \"function\") return;",
  "  window.__waiting = false; completion(window.__q.shift());",
  "}",
  "window.__pump = function(){ window.__waiting = true; flush(); };",
  "function send(msg, cb){ msg.id = ++seq; if (cb) CB[msg.id] = cb; window.__q.push(JSON.stringify(msg)); flush(); }",
  "window.__reply = function(r){ var cb = CB[r.id]; delete CB[r.id]; if (r.toast) toast(r.toast); if (cb) cb(r); else if (r.err) toast(r.err); return 1; };",
  "// 화면이 실제로 보이면 앱에 한 번 인사합니다. 앱은 이 인사가 없으면 화면이 뜨지 않은 것으로 보고 이유를 알려 줍니다.",
  "var rafN = 0, rafEnd = Date.now() + 30000, helloed = false, helloT = 0, seenOnce = !document.hidden;",
  "(function tick(){ rafN++; if (Date.now() < rafEnd && window.requestAnimationFrame) requestAnimationFrame(tick); })();",
  "function helloSoon(){",
  "  if (helloed) return;",
  "  clearTimeout(helloT);",
  "  helloT = setTimeout(function(){",
  "    if (helloed || document.hidden) return;",
  "    if (Date.now() < holdUntil) { helloSoon(); return; }",
  "    helloed = true;",
  "    send({ type: \"hello\", vis: document.visibilityState || \"?\", w: window.innerWidth || 0, h: window.innerHeight || 0, raf: rafN });",
  "  }, Math.max(100, holdUntil - Date.now() + 60));",
  "}",
  "document.addEventListener(\"visibilitychange\", function(){",
  "  if (document.hidden) { saveNow(); return; }",
  "  holdUntil = Math.max(holdUntil, Date.now() + 1500);",
  "  helloSoon();",
  "  if (!seenOnce) { seenOnce = true; return; }",
  "  // 다른 앱에 다녀온 사이 받은 파일 폴더에 새 파일이 생겼는지 봅니다",
  "  if (ST) send({ type: \"refresh\" }, function(r){ if (r.inbox && r.inbox.length && !S.sheet) offerInbox(r.inbox); });",
  "});",
  "helloSoon();",
  "",
  "// ---------- 상태 ----------",
  "var ST = BOOT ? Core.migrate(BOOT.state) : null;     // 재고 상태 (화면이 고치고, 앱 본체가 저장합니다)",
  "var S = { tab: \"home\", f: \"all\", cat: \"\", idle: false, logf: \"all\", sheet: null };",
  "var NOW = Date.now(), SUM = null, dirty = false, saveT = 0, savedAt = 0;",
  "function $(id){ return document.getElementById(id); }",
  "function changed(){ dirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 120); render(); }",
  "function saveNow(){",
  "  if (!dirty || !ST) return;",
  "  dirty = false; clearTimeout(saveT);",
  "  window.__q = window.__q.filter(function(m){ return m.indexOf('\"type\":\"save\"') < 0; });   // 아직 못 보낸 예전 저장은 새것으로 바꿉니다",
  "  send({ type: \"save\", data: ST }, function(r){ if (r.err) { dirty = true; toast(\"저장하지 못했어요: \" + r.err); } else savedAt = r.at || Date.now(); });",
  "}",
  "",
  "// ---------- 도구 ----------",
  "var won = Core.won;",
  "function esc(s){ return String(s === undefined || s === null ? \"\" : s).replace(/[&<>\"']/g, function(c){ return { \"&\": \"&amp;\", \"<\": \"&lt;\", \">\": \"&gt;\", '\"': \"&quot;\", \"'\": \"&#39;\" }[c]; }); }",
  "function f1(x){ return (Math.round(x * 10) / 10).toFixed(1).replace(/\\.0$/, \"\"); }",
  "function f2(x){ return (Math.round(x * 100) / 100).toFixed(2).replace(/0$/, \"\").replace(/\\.0$/, \"\"); }",
  "function fdays(d){ return !isFinite(d) ? \"—\" : d >= 999 ? \"999일+\" : Math.floor(d) + \"일\"; }",
  "function man(n){ n = Math.round(n); return Math.abs(n) < 100000 ? won(n) + \"원\" : won(Math.round(n / 10000)) + \"만원\"; }",
  "function mdText(ts){ var d = new Date(ts); return (d.getMonth() + 1) + \"월 \" + d.getDate() + \"일\"; }",
  "function ago(ts){ var m = (NOW - ts) / 60000; if (m < 1) return \"방금\"; if (m < 60) return Math.round(m) + \"분 전\"; if (m < 2880) return Math.round(m / 60) + \"시간 전\"; return Math.round(m / 1440) + \"일 전\"; }",
  "function wch(v){ return (Math.max(1, String(v).length) * 0.64 + 0.15) + \"em\"; }   // 숫자 길이만큼만 차지하는 입력 칸",
  "function num(v){ return Core.pos(String(v === undefined || v === null ? \"\" : v).replace(/[^\\d]/g, \"\")); }",
  "// \"상품 이름 (옵션)\" 을 이름은 굵게, 옵션은 가볍게",
  "function nameHTML(label){ var m = /^(.*?)\\s*\\(([^()]*(?:\\([^()]*\\)[^()]*)*)\\)$/.exec(String(label)); return m ? esc(m[1]) + \"<small>\" + esc(m[2]) + \"</small>\" : esc(label); }",
  "function toast(t){ var el = $(\"toast\"); el.textContent = t; el.classList.add(\"on\"); clearTimeout(toast.t); toast.t = setTimeout(function(){ el.classList.remove(\"on\"); }, 2600); }",
  "var ICONS = {",
  "  radar: '<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"4.5\"/><path d=\"M12 12l6.2-6.2\"/><circle cx=\"12\" cy=\"12\" r=\".6\" fill=\"currentColor\"/>',",
  "  gauge: '<path d=\"M4 15a8 8 0 1 1 16 0\"/><path d=\"M12 15l3.6-4.6\"/><path d=\"M5 19h14\"/>',",
  "  boxes: '<path d=\"M3 8l9-5 9 5v8l-9 5-9-5z\"/><path d=\"M3 8l9 5 9-5\"/><path d=\"M12 13v8\"/>',",
  "  list: '<path d=\"M9 6h11M9 12h11M9 18h11\"/><path d=\"M4.5 6h.01M4.5 12h.01M4.5 18h.01\"/>',",
  "  sliders: '<path d=\"M4 7h9M18 7h2M4 17h2M11 17h9\"/><circle cx=\"15.5\" cy=\"7\" r=\"2.3\"/><circle cx=\"8.5\" cy=\"17\" r=\"2.3\"/>',",
  "  ship: '<path d=\"M3 16l2 4h14l2-4\"/><path d=\"M5 16v-6h9l5 3.5V16\"/><path d=\"M9 10V6h3v4\"/>',",
  "  truck: '<path d=\"M3 6h11v10H3z\"/><path d=\"M14 10h4l3 3v3h-7z\"/><circle cx=\"7\" cy=\"17.5\" r=\"1.8\"/><circle cx=\"17\" cy=\"17.5\" r=\"1.8\"/>',",
  "  trend: '<path d=\"M3 17l6-6 4 4 8-8\"/><path d=\"M15 7h6v6\"/>',",
  "  coin: '<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M8.3 9.5l1.7 5.5 2-5.5 2 5.5 1.7-5.5M8 12h8\"/>',",
  "  sun: '<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4\"/>',",
  "  moon: '<path d=\"M20 14.5A8 8 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z\"/>',",
  "  sync: '<path d=\"M20 11a8 8 0 0 0-14.3-4.5L4 8\"/><path d=\"M4 4v4h4\"/><path d=\"M4 13a8 8 0 0 0 14.3 4.5L20 16\"/><path d=\"M20 20v-4h-4\"/>',",
  "  chev: '<path d=\"M9 6l6 6-6 6\"/>', plus: '<path d=\"M12 5v14M5 12h14\"/>', x: '<path d=\"M6 6l12 12M18 6L6 18\"/>', check: '<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>',",
  "  down: '<path d=\"M6 9l6 6 6-6\"/>', dots: '<path d=\"M6 12h.01M12 12h.01M18 12h.01\"/>',",
  "  eyeoff: '<path d=\"M3 3l18 18\"/><path d=\"M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.4.7-1.3 1.9-2.6 3.1M6.5 7.6C4.4 9 3 10.9 2.5 12c1 1.5 4.5 6 9.5 6 1.5 0 2.8-.4 4-.9\"/><path d=\"M9.9 9.9a3 3 0 0 0 4.2 4.2\"/>',",
  "  cal: '<rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"3\"/><path d=\"M4 10h16M8 3v4M16 3v4\"/>',",
  "  edit: '<path d=\"M4 20h4l10-10-4-4L4 16z\"/><path d=\"M13 7l4 4\"/>',",
  "  file: '<path d=\"M7 3h7l5 5v13H7z\"/><path d=\"M14 3v5h5\"/>',",
  "  out: '<path d=\"M12 16V4M7 9l5-5 5 5\"/><path d=\"M5 20h14\"/>', inn: '<path d=\"M12 4v12M7 11l5 5 5-5\"/><path d=\"M5 20h14\"/>',",
  "  ask: '<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7\"/><path d=\"M12 17h.01\"/>',",
  "  store: '<path d=\"M4 10v10h16V10\"/><path d=\"M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z\"/>',",
  "  cloud: '<path d=\"M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10.5a3.8 3.8 0 0 1-.5 7.5z\"/>',",
  "  trash: '<path d=\"M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13\"/>',",
  "};",
  "function ic(name, size){ var s = size || 20; return '<svg width=\"' + s + '\" height=\"' + s + '\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">' + (ICONS[name] || \"\") + \"</svg>\"; }",
  "function mixBar(rg, inb, wh, widthPct){",
  "  var tot = rg + inb + wh, w = widthPct === undefined ? 100 : widthPct;",
  "  if (!tot) return '<div class=\"mix none\" style=\"width:100%\"></div>';",
  "  var seg = function(n, c){ return n > 0 ? '<i class=\"' + c + '\" style=\"flex:' + n + '\"></i>' : \"\"; };",
  "  return '<div class=\"mix\" style=\"width:' + Math.max(6, w) + '%\" role=\"img\" aria-label=\"쿠팡 ' + rg + '개, 입고중 ' + inb + '개, 내 창고 ' + wh + '개\">' + seg(rg, \"rg\") + seg(inb, \"inb\") + seg(wh, \"wh\") + \"</div>\";",
  "}",
  "var LEGEND = '<div class=\"legend\"><span><i class=\"dot rg\"></i>쿠팡 판매가능</span><span><i class=\"dot inb\"></i>입고중</span><span><i class=\"dot wh\"></i>내 창고</span></div>';",
  "function badges(m){",
  "  var b = \"\";",
  "  if (m.order) b += '<span class=\"bdg order\">발주</span>';",
  "  if (m.inbound) b += '<span class=\"bdg inbound\">입고</span>';",
  "  if (m.surge) b += '<span class=\"bdg surge\">급증 ' + (isFinite(m.ratio) ? f2(m.ratio) + \"배\" : \"\") + \"</span>\";",
  "  if (m.cny && !m.order) b += '<span class=\"bdg cny\">춘절</span>';",
  "  if (m.costMissing) b += '<span class=\"bdg cost\">원가?</span>';",
  "  return b;",
  "}",
  "",
  "// ---------- 관제 (첫 화면) ----------",
  "function topBar(title, sub){",
  "  return '<header class=\"top\"><div class=\"logo\">' + ic(\"radar\", 22) + '</div><div class=\"brand\"><b>' + esc(title) + \"</b><span>\" + esc(sub) + '</span></div>' +",
  "    '<button class=\"ib\" data-act=\"theme\" aria-label=\"화면 모드 바꾸기\">' + ic(ST.theme === \"dark\" ? \"sun\" : \"moon\", 20) + '</button><button class=\"ib pri\" data-act=\"wing\" aria-label=\"쿠팡 윙에서 가져오기\">' + ic(\"sync\", 20) + \"</button></header>\";",
  "}",
  "function syncBar(){",
  "  var at = Core.parseStamp(ST.syncTime), h = at ? (NOW - at) / 3600000 : 1e9;",
  "  var cls = h < 18 ? \"\" : h < 48 ? \" warn\" : \" crit\";",
  "  var text = at ? \"쿠팡 윙 <b class=\\\"n\\\">\" + esc(ST.syncTime.slice(5).replace(\"-\", \"/\")) + \"</b> 기준\" : \"아직 동기화하지 않았어요\";",
  "  return '<button class=\"sync' + cls + '\" data-act=\"wing\"><i></i><span>' + text + \"</span><em>\" + (at ? ago(at) : \"\") + \"</em>\" + ic(\"chev\", 16) + \"</button>\";",
  "}",
  "function todoList(){",
  "  var out = [], nm = function(x){ return esc(x.s.name) + (x.s.opt ? \"<small>\" + esc(x.s.opt) + \"</small>\" : \"\"); };",
  "  SUM.costMissing.forEach(function(x){ out.push([\"cost\", \"coin\", x.s.sku, \"원가 입력\", nm(x), \"원가가 없어 묶인 자본 계산에서 빠져 있어요\"]); });",
  "  SUM.order.forEach(function(x){ out.push([\"order\", \"ship\", x.s.sku, \"발주\", nm(x), \"총 재고 \" + won(x.m.total) + \"개 · \" + fdays(x.m.daysTotal) + \"치 — 리드타임 \" + x.m.lead + \"일+7일 안에 바닥나요\"]); });",
  "  SUM.inbound.forEach(function(x){ out.push([\"inbound\", \"truck\", x.s.sku, \"입고\", nm(x), \"쿠팡 재고 \" + fdays(x.m.daysCoupang) + \"치 · 창고에 \" + won(x.m.wh) + \"개 있어요\"]); });",
  "  SUM.cnyRisk.forEach(function(x){ out.push([\"cny\", \"cal\", x.s.sku, \"춘절\", nm(x), \"약 \" + fdays(x.m.daysTotal) + \" 뒤 바닥 · 춘절 전에 발주하세요\"]); });",
  "  ST.whLogs.forEach(function(l, i){ if (l.todo) out.push([\"review\", \"ask\", \"\", \"확인\", nameHTML(l.label), \"쿠팡 재고가 \" + l.todo + \"개 늘었어요 · 창고에서 뺄지 확인\", i]); });",
  "  SUM.surge.forEach(function(x){ out.push([\"surge\", \"trend\", x.s.sku, \"급증\", nm(x), \"7일 하루 \" + f1(x.m.d7) + \"개 · 30일 평균의 \" + (isFinite(x.m.ratio) ? f2(x.m.ratio) + \"배\" : \"몇 배\")]); });",
  "  return out;",
  "}",
  "function home(){",
  "  var s = SUM, capTot = s.capital || 1, pc = Math.round(s.capCoupang / capTot * 100);",
  "  var h = topBar(\"재고 관제센터\", ST.store || \"쿠팡 로켓그로스\") + syncBar();",
  "  h += '<section class=\"hero\"><div class=\"ring\"></div><div class=\"sweep\"></div><div class=\"hl\">' + ic(\"coin\", 17) + \"묶인 자본</div>\" +",
  "    '<div class=\"hv\"><b class=\"n\">' + won(s.capital) + \"</b><i>원</i></div>\" +",
  "    '<div class=\"hs\">재고 <b class=\"n\">' + won(s.units) + \"</b>개 · 판매 중 \" + s.active + \"종</div>\" +",
  "    '<div class=\"split\" role=\"img\" aria-label=\"쿠팡에 묶인 돈 ' + pc + \"%, 창고에 묶인 돈 \" + (100 - pc) + '%\">' + (s.capCoupang ? '<i class=\"a\" style=\"flex:' + s.capCoupang + '\"></i>' : \"\") + (s.capWh ? '<i class=\"b\" style=\"flex:' + s.capWh + '\"></i>' : \"\") + \"</div>\" +",
  "    '<div class=\"lg\"><div><span><u class=\"a\"></u>쿠팡에 묶인 돈</span><b class=\"n\">' + man(s.capCoupang) + \"<small>\" + pc + '%</small></b></div><div><span><u class=\"b\"></u>창고에 묶인 돈</span><b class=\"n\">' + man(s.capWh) + \"<small>\" + (s.capital ? 100 - pc : 0) + \"%</small></b></div></div></section>\";",
  "  var tile = function(k, icon, n, t, d){ return '<button class=\"tile ' + k + (n ? \" on\" : \"\") + '\" data-act=\"filter\" data-f=\"' + k + '\"><div class=\"th\"><span class=\"ic\">' + ic(icon, 19) + '</span><span class=\"v n\">' + n + \"<small>건</small></span></div><span class=\\\"t\\\">\" + t + '</span><span class=\"d\">' + d + \"</span></button>\"; };",
  "  h += '<div class=\"tiles\">' + tile(\"order\", \"ship\", s.order.length, \"중국 발주 필요\", \"리드타임+7일 안에 바닥\") + tile(\"inbound\", \"truck\", s.inbound.length, \"쿠팡 입고 필요\", \"쿠팡 재고 14일치 이하\") +",
  "    tile(\"surge\", \"trend\", s.surge.length, \"판매 급증\", \"7일 판매가 평소의 1.4배↑\") + tile(\"cost\", \"coin\", s.costMissing.length, \"원가 미입력\", \"입력해야 자본에 잡혀요\") + \"</div>\";",
  "  if (s.cny) {",
  "    var dd = s.cny.daysToOrderBy;",
  "    h += '<div class=\"cny\"><div class=\"dd n\">' + (dd > 0 ? \"D-\" + dd : dd === 0 ? \"오늘\" : \"지남\") + \"</div><div><b>\" + (dd >= 0 ? \"1월 중순 전에 중국 발주를 넣으세요\" : \"춘절 연휴 전 출고 여부를 확인하세요\") + \"</b><span>2027 \" + esc(s.cny.label) + \" 겹침</span></div></div>\";",
  "  }",
  "  var td = todoList();",
  "  h += '<div class=\"sec\"><b>지금 할 일</b><span>' + (td.length ? td.length + \"건\" : \"\") + \"</span></div>\";",
  "  if (!td.length) h += '<div class=\"card calm\"><span class=\"ic\">' + ic(\"check\", 20) + \"</span><div><b>급한 일이 없어요</b><span>발주·입고가 필요한 상품이 없습니다</span></div></div>\";",
  "  else h += '<div class=\"card\">' + td.map(function(t){",
  "    return '<button class=\"todo k-' + t[0] + '\" data-act=\"' + (t[0] === \"review\" ? \"tab\" : \"sku\") + '\" data-sku=\"' + esc(t[2]) + '\" data-tab=\"log\"><span class=\"ic\">' + ic(t[1], 19) + '</span><span class=\"tx\"><b>' + t[4] + '</b><span><i class=\"tag\" style=\"font-style:normal\">' + t[3] + \"</i>\" + esc(t[5]) + '</span></span><span class=\"chev\">' + ic(\"chev\", 18) + \"</span></button>\";",
  "  }).join(\"\") + \"</div>\";",
  "  // 판매",
  "  var top = s.list.filter(function(x){ return x.s.rev30 > 0; }).sort(function(a, b){ return b.s.rev30 - a.s.rev30; }).slice(0, 5), mx = top.length ? top[0].s.rev30 : 1;",
  "  h += '<div class=\"sec\"><b>최근 판매</b><span>번들 매출 제외</span></div><div class=\"card\"><div class=\"stats\"><div><span>지난 7일</span><b class=\"n\">' + man(s.rev7) + '</b><em class=\"n\">' + won(s.q7) + \"개 판매</em></div><div><span>지난 30일</span><b class=\\\"n\\\">\" + man(s.rev30) + '</b><em class=\"n\">' + won(s.q30) + \"개 판매</em></div></div>\" +",
  "    (top.length ? '<div class=\"rank\">' + top.map(function(x){ return '<button class=\"rk\" data-act=\"sku\" data-sku=\"' + esc(x.s.sku) + '\"><span class=\"nm\">' + esc(x.s.name) + \"<small>\" + esc(x.s.opt) + '</small></span><span class=\"vv n\">' + man(x.s.rev30) + '</span><span class=\"bb\"><i style=\"width:' + Math.max(2, x.s.rev30 / mx * 100) + '%\"></i></span></button>'; }).join(\"\") + \"</div>\" : '<div style=\"height:12px\"></div>') + \"</div>\";",
  "  // 카테고리",
  "  h += '<div class=\"sec\"><b>카테고리</b><span>재고 구성</span></div>' + LEGEND + '<div class=\"card\">' + s.cats.filter(function(c){ return c.units > 0 || c.n > 0; }).map(function(c){",
  "    return '<button class=\"cat\" data-act=\"cat\" data-cat=\"' + esc(c.cat) + '\"><div class=\"c1\"><b>' + esc(c.cat) + \"</b><small>\" + c.n + \"종 · \" + won(c.units) + '개</small><em class=\"n\">' + man(c.capital) + \"</em></div>\" + mixBar(c.rg, c.inb, c.wh) +",
  "      '<div class=\"c3 n\"><span><i class=\"dot rg\"></i>' + won(c.rg) + '</span><span><i class=\"dot inb\"></i>' + won(c.inb) + '</span><span><i class=\"dot wh\"></i>' + won(c.wh) + '</span><span class=\"r\">30일 매출 ' + man(c.rev30) + \"</span></div></button>\";",
  "  }).join(\"\") + \"</div>\";",
  "  return h;",
  "}",
  "",
  "// ---------- 재고 (상품 목록) ----------",
  "var FILTERS = [[\"all\", \"전체\"], [\"order\", \"발주\"], [\"inbound\", \"입고\"], [\"surge\", \"급증\"], [\"cny\", \"춘절\"], [\"cost\", \"원가 미입력\"], [\"none\", \"재고 없음\"]];",
  "function hit(x, f){",
  "  switch (f) { case \"order\": return x.m.order; case \"inbound\": return x.m.inbound; case \"surge\": return x.m.surge; case \"cny\": return x.m.cny; case \"cost\": return x.m.costMissing; case \"none\": return x.m.total === 0; default: return true; }",
  "}",
  "function runText(m){",
  "  if (m.total === 0) return '<span class=\"run off\">재고 없음</span>';",
  "  if (m.vel === 0) return '<span class=\"run off\">판매 없음</span>';",
  "  return '<span class=\"run ' + (m.order ? \"order\" : m.inbound ? \"inbound\" : \"\") + ' n\">' + fdays(m.daysTotal) + \"치</span><span class=\\\"n\\\">하루 \" + f1(m.vel) + \"개</span>\";",
  "}",
  "function rowHTML(x, maxTot){",
  "  var m = x.m;",
  "  return '<button class=\"row\" data-act=\"sku\" data-sku=\"' + esc(x.s.sku) + '\"><div class=\"r1\"><span class=\"op\">' + esc(x.s.opt || x.s.name) + \"</span>\" + badges(m) + '<span class=\"tot n\">' + won(m.total) + \"<small>개</small></span></div>\" +",
  "    '<div class=\"track\">' + mixBar(m.rg, m.inb, m.wh, maxTot ? m.total / maxTot * 100 : 100) + '</div><div class=\"r3\">' + runText(m) +",
  "    '<span class=\"parts n\"><span><i class=\"dot rg\"></i>' + won(m.rg) + '</span><span><i class=\"dot inb\"></i>' + won(m.inb) + '</span><span><i class=\"dot wh\"></i>' + won(m.wh) + \"</span></span></div></button>\";",
  "}",
  "var RANK = { order: 0, inbound: 1, ok: 2, idle: 3, out: 4 };",
  "function groupHTML(g){",
  "  var items = g.items.slice().sort(function(a, b){ return RANK[a.m.state] - RANK[b.m.state] || a.m.daysTotal - b.m.daysTotal || b.m.total - a.m.total; });",
  "  var maxTot = Math.max.apply(null, items.map(function(x){ return x.m.total; })), units = 0, cap = 0;",
  "  items.forEach(function(x){ units += x.m.total; cap += x.m.capital; });",
  "  return '<section class=\"card grp\"><div class=\"gh\"><div class=\"gt\"><b>' + esc(g.name) + '</b><span class=\"n\">' + esc(g.cat) + \" · \" + items.length + \"개 옵션 · \" + won(units) + \"개 · \" + man(cap) + '</span></div><button class=\"more\" data-act=\"gmenu\" data-name=\"' + esc(g.name) + '\" aria-label=\"묶음 메뉴\">' + ic(\"dots\", 20) + \"</button></div>\" +",
  "    items.map(function(x){ return rowHTML(x, maxTot); }).join(\"\") + \"</section>\";",
  "}",
  "function stock(){",
  "  var list = SUM.list, cats = SUM.cats.map(function(c){ return c.cat; });",
  "  var h = topBar(\"재고\", won(SUM.units) + \"개 · \" + SUM.active + \"종 판매 중\");",
  "  h += '<div class=\"chips\">' + FILTERS.filter(function(f){ return f[0] !== \"cny\" || SUM.cny; }).map(function(f){",
  "    var n = f[0] === \"all\" ? list.length : list.filter(function(x){ return hit(x, f[0]); }).length;",
  "    return '<button class=\"chip' + (S.f === f[0] ? \" on\" : \"\") + '\" data-act=\"f\" data-f=\"' + f[0] + '\">' + f[1] + '<small class=\"n\">' + n + \"</small></button>\";",
  "  }).join(\"\") + \"</div>\";",
  "  if (cats.length > 1) h += '<div class=\"chips\">' + [\"\"].concat(cats).map(function(c){ return '<button class=\"chip' + (S.cat === c ? \" on\" : \"\") + '\" data-act=\"cat\" data-cat=\"' + esc(c) + '\">' + esc(c || \"모든 카테고리\") + \"</button>\"; }).join(\"\") + \"</div>\";",
  "  h += LEGEND;",
  "  var shown = list.filter(function(x){ return hit(x, S.f) && (!S.cat || x.s.cat === S.cat); }), by = {}, order = [];",
  "  shown.forEach(function(x){ if (!by[x.s.name]) { by[x.s.name] = { name: x.s.name, cat: x.s.cat, items: [] }; order.push(by[x.s.name]); } by[x.s.name].items.push(x); });",
  "  var live = [], idle = [];",
  "  order.forEach(function(g){",
  "    g.cap = g.items.reduce(function(a, x){ return a + x.m.capital; }, 0); g.units = g.items.reduce(function(a, x){ return a + x.m.total; }, 0);",
  "    g.alert = g.items.some(function(x){ return x.m.order || x.m.inbound; });",
  "    (S.f === \"all\" && g.items.every(function(x){ return x.m.total === 0 && x.m.vel === 0; }) ? idle : live).push(g);",
  "  });",
  "  live.sort(function(a, b){ return (b.alert ? 1 : 0) - (a.alert ? 1 : 0) || b.cap - a.cap || b.units - a.units; });",
  "  h += live.map(groupHTML).join(\"\");",
  "  if (!live.length && !idle.length) h += '<div class=\"empty\">여기에 해당하는 상품이 없어요</div>';",
  "  if (idle.length) {",
  "    var n = idle.reduce(function(a, g){ return a + g.items.length; }, 0);",
  "    h += '<button class=\"fold\" data-act=\"idle\">재고도 판매도 없는 상품 ' + n + \"개 \" + (S.idle ? \"접기\" : \"보기\") + \"</button>\";",
  "    if (S.idle) h += idle.map(groupHTML).join(\"\");",
  "  }",
  "  var hid = ST.skus.length - list.length;",
  "  if (hid) h += '<button class=\"fold\" data-act=\"hidden\">' + ic(\"eyeoff\", 16) + \"숨긴 상품 \" + hid + \"개 관리</button>\";",
  "  return h;",
  "}",
  "",
  "// ---------- 기록 (창고 재고 변동) ----------",
  "function logs(){",
  "  var h = topBar(\"창고 기록\", \"내 창고 재고가 바뀐 내역\");",
  "  var kinds = [[\"all\", \"전체\"], [\"auto\", \"자동 차감\"], [\"manual\", \"직접 수정\"]];",
  "  var kind = function(l){ return l.todo ? \"rev\" : l.reason.indexOf(\"자동 차감\") >= 0 && l.delta < 0 ? \"auto\" : l.delta === 0 ? \"rev\" : \"manual\"; };",
  "  h += '<div class=\"chips\">' + kinds.map(function(k){ return '<button class=\"chip' + (S.logf === k[0] ? \" on\" : \"\") + '\" data-act=\"logf\" data-f=\"' + k[0] + '\">' + k[1] + \"</button>\"; }).join(\"\") + \"</div>\";",
  "  var rows = ST.whLogs.map(function(l, i){ return { l: l, i: i, k: kind(l) }; }).filter(function(r){ return S.logf === \"all\" || r.k === S.logf || (S.logf === \"auto\" && r.k === \"rev\"); });",
  "  if (!rows.length) return h + '<div class=\"empty\">아직 기록이 없어요.<br>창고 재고를 고치거나 동기화하면 여기에 쌓여요.</div>';",
  "  var day = \"\", open = false;",
  "  rows.forEach(function(r){",
  "    var d = r.l.ts.slice(0, 5);",
  "    if (d !== day) { if (open) h += \"</div>\"; day = d; h += '<div class=\"lday n\">' + esc(d.replace(/^0/, \"\").replace(\"/\", \"월 \").replace(/ 0/, \" \") + \"일\") + '</div><div class=\"card\">'; open = true; }",
  "    var dl = r.l.delta;",
  "    h += '<div class=\"log ' + r.k + '\"><span class=\"ic\">' + ic(r.k === \"auto\" ? \"truck\" : r.k === \"rev\" ? \"ask\" : \"edit\", 18) + '</span><div class=\"tx\"><b>' + nameHTML(r.l.label) + '</b><span class=\"n\">' + esc(r.l.ts.slice(6)) + \" · \" + esc(r.l.reason) + \"</span>\" +",
  "      (r.l.todo ? '<div class=\"acts\"><button class=\"mini pri\" data-act=\"revyes\" data-i=\"' + r.i + '\">창고에서 ' + r.l.todo + '개 빼기</button><button class=\"mini\" data-act=\"revno\" data-i=\"' + r.i + '\">재입고라 그대로</button></div>' : \"\") +",
  "      '</div><span class=\"dl n ' + (dl > 0 ? \"up\" : dl === 0 ? \"zero\" : \"\") + '\">' + (dl > 0 ? \"+\" : \"\") + won(dl) + \"</span></div>\";",
  "  });",
  "  return h + \"</div>\";",
  "}",
  "",
  "// ---------- 설정 ----------",
  "function settings(){",
  "  var hid = ST.skus.length - SUM.list.length, last = ST.syncs[0];",
  "  var item = function(icon, t, d, act, right){ return '<button class=\"set\" data-act=\"' + act + '\"><span class=\"ic\">' + ic(icon, 18) + '</span><span class=\"tx\"><b>' + t + \"</b>\" + (d ? \"<span>\" + d + \"</span>\" : \"\") + \"</span>\" + (right || '<span class=\"chev\">' + ic(\"chev\", 18) + \"</span>\") + \"</button>\"; };",
  "  var h = topBar(\"설정\", \"버전 \" + ((BOOT && BOOT.version) || \"\"));",
  "  h += '<div class=\"sec\"><b>동기화</b></div><div class=\"card\">' +",
  "    item(\"sync\", \"쿠팡 윙에서 가져오기\", \"단추 하나로 윙 재고현황을 읽어와요\", \"wing\") +",
  "    item(\"file\", \"엑셀·스냅샷 파일 가져오기\", ST.syncTime ? \"마지막 \" + esc(ST.syncTime) + (last && last.source ? \" · \" + esc(last.source.slice(0, 26)) : \"\") : \"아직 가져온 적 없어요\", \"import\") +",
  "    item(\"out\", \"스냅샷 내보내기\", \"지금 상태를 JSON 파일로 저장하고 복사해요\", \"export\") + \"</div>\";",
  "  h += '<div class=\"sec\"><b>화면</b></div><div class=\"card\"><div class=\"set\"><span class=\"ic\">' + ic(ST.theme === \"dark\" ? \"moon\" : \"sun\", 18) + '</span><span class=\"tx\"><b>화면 모드</b></span><div class=\"seg\"><button class=\"' + (ST.theme === \"light\" ? \"on\" : \"\") + '\" data-act=\"setv\" data-k=\"theme\" data-v=\"light\">화이트</button><button class=\"' + (ST.theme === \"dark\" ? \"on\" : \"\") + '\" data-act=\"setv\" data-k=\"theme\" data-v=\"dark\">다크</button></div></div>' +",
  "    '<label class=\"set\"><span class=\"ic\">' + ic(\"store\", 18) + '</span><span class=\"tx\" style=\"flex:none\"><b>가게 이름</b></span><input id=\"store\" value=\"' + esc(ST.store) + '\" placeholder=\"적으면 맨 위에 보여요\" maxlength=\"20\"></label></div>';",
  "  h += '<div class=\"sec\"><b>상품</b></div><div class=\"card\">' + item(\"plus\", \"상품 직접 추가\", \"쿠팡에 올리기 전 상품도 창고 재고를 적어 둘 수 있어요\", \"add\") + item(\"eyeoff\", \"숨긴 상품 관리\", hid ? hid + \"개 숨김\" : \"숨긴 상품이 없어요\", \"hidden\") + \"</div>\";",
  "  h += '<div class=\"sec\"><b>앱</b></div><div class=\"card\">' + item(\"cloud\", \"업데이트 확인\", \"새 기능이 나오면 여기서 받아요\", \"update\") + item(\"trash\", \"모든 재고 데이터 지우기\", \"되돌릴 수 없어요\", \"wipe\") + \"</div>\";",
  "  h += '<div class=\"foot\">계산 기준 · 하루 판매 = 7일 평균과 30일 평균 중 큰 값<br>발주 필요 = 총 재고 일수 ≤ 리드타임 + 7일 · 입고 필요 = 쿠팡 재고 14일치 이하<br>데이터는 이 아이폰(iCloud의 Scriptable 폴더)에만 저장돼요' + (savedAt ? \"<br>마지막 저장 \" + ago(savedAt) : \"\") + \"</div>\";",
  "  return h;",
  "}",
  "",
  "// ---------- 처음 화면 ----------",
  "function onboard(){",
  "  return '<div class=\"onb\"><div class=\"big\">' + ic(\"radar\", 46) + \"</div><h1>재고 관제센터</h1><p>스냅샷 파일로 시작하거나,<br>쿠팡 윙에서 바로 읽어올 수 있어요.</p>\" +",
  "    '<div class=\"btns\"><button class=\"btn\" data-act=\"pickfile\">' + ic(\"file\", 20) + '스냅샷 파일 고르기</button><button class=\"btn ghost\" data-act=\"wing\">' + ic(\"sync\", 20) + '쿠팡 윙에서 가져오기</button><button class=\"btn ghost\" data-act=\"import\">다른 방법 보기</button></div>' +",
  "    '<p class=\"hint\" style=\"margin-top:18px\">창고 재고·원가가 든 스냅샷(.json)이 있으면 그것부터 고르세요.<br>그 뒤로는 오른쪽 위 ↻ 단추 하나로 쿠팡 재고를 새로 읽어와요.</p></div>';",
  "}",
  "",
  "// ---------- 그리기 ----------",
  "var TABS = [[\"home\", \"관제\", \"gauge\"], [\"stock\", \"재고\", \"boxes\"], [\"log\", \"기록\", \"list\"], [\"set\", \"설정\", \"sliders\"]];",
  "function render(){",
  "  if (!ST) return;",
  "  document.documentElement.setAttribute(\"data-theme\", ST.theme);",
  "  NOW = Date.now(); SUM = Core.summary(ST, NOW);",
  "  var v = $(\"view\"), y = v.scrollTop, same = v.getAttribute(\"data-tab\") === S.tab;",
  "  var empty = !ST.skus.length;",
  "  v.innerHTML = empty ? onboard() : S.tab === \"home\" ? home() : S.tab === \"stock\" ? stock() : S.tab === \"log\" ? logs() : settings();",
  "  v.setAttribute(\"data-tab\", S.tab); v.scrollTop = same ? y : 0;",
  "  var urgent = SUM.order.length + SUM.inbound.length + ST.whLogs.filter(function(l){ return l.todo; }).length;",
  "  $(\"dock\").style.display = empty ? \"none\" : \"\";",
  "  $(\"dock\").innerHTML = TABS.map(function(t){ return '<button class=\"' + (S.tab === t[0] ? \"on\" : \"\") + '\" data-act=\"tab\" data-tab=\"' + t[0] + '\">' + ic(t[2], 22) + t[1] + (t[0] === \"home\" && urgent ? '<span class=\"cnt n\">' + urgent + \"</span>\" : \"\") + \"</button>\"; }).join(\"\");",
  "}",
  "",
  "// ---------- 아래에서 올라오는 창 ----------",
  "function openSheet(sh){ S.sheet = sh; $(\"sheet\").scrollTop = 0; renderSheet(); }",
  "function closeSheet(){ if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); S.sheet = null; renderSheet(); }",
  "function head(small, title, sub){ return '<div class=\"grab\"></div><div class=\"sh\"><div class=\"tt\">' + (small ? \"<small>\" + small + \"</small>\" : \"\") + \"<h2>\" + title + \"</h2>\" + (sub ? \"<p>\" + sub + \"</p>\" : \"\") + '</div><button class=\"xbtn\" data-act=\"close\" aria-label=\"닫기\">' + ic(\"x\", 18) + \"</button></div>\"; }",
  "function note(k, icon, title, text){ return '<div class=\"note ' + k + '\">' + ic(icon, 19) + \"<div><b>\" + title + \"</b>\" + text + \"</div></div>\"; }",
  "function skuSheet(sku){",
  "  var s = Core.find(ST, sku); if (!s) return \"\";",
  "  var m = Core.metrics(s, NOW), hidden = Core.isHidden(ST, s);",
  "  var h = head(esc(s.cat) + \" · SKU \" + esc(s.sku), esc(s.name), esc(s.opt) + (s.winner ? \" · \" + esc(s.winner.replace(\"아님\", \" 아님\")) : \"\") + (s.custom ? \" · 직접 추가\" : \"\"));",
  "  if (m.costMissing) h += note(\"cost\", \"coin\", \"원가를 입력해 주세요\", \"추정하지 않고 비워 뒀어요. 아래 ‘매입 원가’에 적으면 묶인 자본에 잡혀요.\");",
  "  if (m.order) h += note(\"order\", \"ship\", \"중국 발주가 필요해요\", \"총 재고가 \" + fdays(m.daysTotal) + \"치인데, 리드타임 \" + m.lead + \"일 + 여유 7일보다 짧아요.\");",
  "  if (m.inbound) h += note(\"inbound\", \"truck\", \"쿠팡으로 보내야 해요\", \"쿠팡 쪽 재고가 \" + fdays(m.daysCoupang) + \"치예요. 창고에 \" + won(m.wh) + \"개 있어요.\");",
  "  if (m.cny && !m.order) h += note(\"cny\", \"cal\", \"춘절 전에 발주하세요\", \"약 \" + mdText(NOW + m.daysTotal * Core.DAY) + \"쯤 바닥나는데, 연휴가 끝나고 발주하면 그 전에 못 받아요.\");",
  "  if (m.surge) h += note(\"surge\", \"trend\", \"판매가 급증했어요\", \"최근 7일 하루 \" + f1(m.d7) + \"개 · 30일 평균(\" + f1(m.d30) + \"개)의 \" + (isFinite(m.ratio) ? f2(m.ratio) + \"배\" : \"몇 배\") + \"예요.\");",
  "  h += '<div class=\"trio\"><div><span><i class=\"dot rg\"></i>쿠팡 판매가능</span><b class=\"n\">' + won(m.rg) + '</b></div><div><span><i class=\"dot inb\"></i>입고중</span><b class=\"n\">' + won(m.inb) + '</b></div>' +",
  "    '<button data-act=\"wh\" data-sku=\"' + esc(s.sku) + '\"><span><i class=\"dot wh\"></i>내 창고</span><b class=\"n\">' + won(m.wh) + \"</b><em>수정하기</em></button></div>\" + mixBar(m.rg, m.inb, m.wh);",
  "  // 소진 전망",
  "  var line = m.lead + Core.ORDER_BUFFER, scale = Math.min(360, Math.max(90, Math.ceil(Math.max(line * 2, isFinite(m.daysTotal) ? m.daysTotal * 1.1 : 0) / 30) * 30)), pct = function(d){ return Math.min(100, d / scale * 100); };",
  "  h += '<div class=\"blk\"><h3>소진 전망</h3><div class=\"runway\">';",
  "  if (m.vel > 0) {",
  "    h += '<div class=\"rv\"><b class=\"n\">' + fdays(m.daysTotal) + \"치</b><span>\" + (m.total ? \"약 \" + mdText(NOW + m.daysTotal * Core.DAY) + \"쯤 바닥\" : \"지금 재고가 없어요\") + \"</span></div>\" +",
  "      '<div class=\"rwbar\"><i class=\"' + (m.order ? \"order\" : \"\") + '\" style=\"width:' + pct(m.daysTotal) + '%\"></i><u style=\"left:' + pct(line) + '%\"></u><em class=\"l\">오늘</em><em style=\"left:' + pct(line) + '%\">발주선 ' + line + '일</em><em class=\"r n\">' + scale + \"일</em></div>\" +",
  "      '<div class=\"kv\"><span>발주까지 여유</span><b class=\"n\">' + (m.order ? \"지금 발주\" : fdays(m.orderIn) + \"<small>\" + mdText(NOW + m.orderIn * Core.DAY) + \"까지</small>\") + \"</b></div>\";",
  "  } else h += '<div class=\"rv\"><b>' + (m.total ? \"판매 없음\" : \"재고 없음\") + \"</b><span>최근 30일 판매가 없어 계산하지 않아요</span></div>\";",
  "  h += '<div class=\"kv\"><span>하루 판매</span><b class=\"n\">' + f1(m.vel) + \"개<small>7일 \" + f1(m.d7) + \" · 30일 \" + f1(m.d30) + \"</small></b></div>\" +",
  "    '<div class=\"kv\"><span>쿠팡 쪽 재고</span><b class=\"n\">' + (m.vel > 0 ? fdays(m.daysCoupang) + \"치\" : won(m.coupang) + \"개\") + \"<small>쿠팡 예상 소진 \" + s.doc + \"일</small></b></div>\" +",
  "    '<div class=\"kv\"><span>중국 발주 리드타임</span><label class=\"field\"><input class=\"n\" inputmode=\"numeric\" data-edit=\"lead\" data-sku=\"' + esc(s.sku) + '\" value=\"' + m.lead + '\">일</label></div></div></div>';",
  "  h += '<div class=\"blk\"><h3>판매</h3><div class=\"kv\"><span>지난 7일</span><b class=\"n\">' + won(s.q7) + \"개<small>\" + won(s.rev7) + '원</small></b></div><div class=\"kv\"><span>지난 30일</span><b class=\"n\">' + won(s.q30) + \"개<small>\" + won(s.rev30) + '원</small></b></div>' +",
  "    '<div class=\"kv\"><span>고객 반품 30일</span><b class=\"n\">' + (s.returns30d ? won(s.returns30d) + \"개\" : \"없음\") + '</b></div><div class=\"kv\"><span>쿠팡 추천 입고수량</span><b class=\"n\">' + won(s.coupangRecQty) + \"개</b></div></div>\";",
  "  h += '<div class=\"blk\"><h3>돈</h3><div class=\"kv\"><span>매입 원가 <small style=\"color:var(--ink3)\">배송비·관세 포함</small></span><label class=\"field\"><input class=\"n\" inputmode=\"numeric\" data-edit=\"cost\" data-sku=\"' + esc(s.sku) + '\" value=\"' + (m.cost ? won(m.cost) : \"\") + '\" placeholder=\"0\">원</label></div>' +",
  "    '<div class=\"kv\"><span>묶인 자본</span><b class=\"n\">' + won(m.capital) + \"원<small>쿠팡 \" + man(m.capCoupang) + \" · 창고 \" + man(m.capWh) + \"</small></b></div></div>\";",
  "  var mine = ST.whLogs.filter(function(l){ return l.sku ? l.sku === s.sku : l.label === Core.label(s); }).slice(0, 4);",
  "  if (mine.length) h += '<div class=\"blk\"><h3>창고 기록</h3>' + mine.map(function(l){ return '<div class=\"kv\"><span class=\"n\">' + esc(l.ts) + \"<small style=\\\"color:var(--ink3);margin-left:6px\\\">\" + esc(l.reason) + '</small></span><b class=\"n\">' + (l.delta > 0 ? \"+\" : \"\") + won(l.delta) + \"</b></div>\"; }).join(\"\") + \"</div>\";",
  "  h += '<div class=\"btns two\"><button class=\"btn ghost\" data-act=\"info\" data-sku=\"' + esc(s.sku) + '\">' + ic(\"edit\", 18) + '이름·분류</button><button class=\"btn ghost\" data-act=\"hide\" data-sku=\"' + esc(s.sku) + '\">' + ic(\"eyeoff\", 18) + (hidden ? \"다시 보기\" : \"숨기기\") + \"</button></div>\";",
  "  return h;",
  "}",
  "var REASONS = [\"직접 수정\", \"중국 입고\", \"쿠팡으로 보냄\", \"불량·분실\"];",
  "function whSheet(sh){",
  "  var s = Core.find(ST, sh.sku); if (!s) return \"\";",
  "  var cur = s.whStock, val = sh.val === undefined ? cur : sh.val, d = val - cur;",
  "  return head(\"내 창고 재고\", esc(s.name), esc(s.opt)) +",
  "    '<div class=\"big\"><input id=\"whv\" class=\"n\" inputmode=\"numeric\" value=\"' + val + '\" style=\"width:' + wch(val) + '\" aria-label=\"창고 재고\"><small>개</small></div>' +",
  "    '<div class=\"quick\">' + [-100, -50, -10, 10, 50, 100].map(function(n){ return '<button data-act=\"whd\" data-n=\"' + n + '\">' + (n > 0 ? \"+\" : \"\") + n + \"</button>\"; }).join(\"\") + \"</div>\" +",
  "    '<p class=\"hint n\" id=\"whh\">' + (d ? \"지금 \" + won(cur) + \"개 → \" + won(val) + \"개 (\" + (d > 0 ? \"+\" : \"\") + won(d) + \")\" : \"지금 \" + won(cur) + \"개\") + \"</p>\" +",
  "    '<div class=\"blk\"><h3>이유</h3><div class=\"quick\" style=\"justify-content:flex-start\">' + REASONS.map(function(r){ return '<button class=\"' + ((sh.reason || REASONS[0]) === r ? \"on\" : \"\") + '\" data-act=\"whr\" data-r=\"' + r + '\">' + r + \"</button>\"; }).join(\"\") + \"</div></div>\" +",
  "    '<div class=\"btns\"><button class=\"btn\" data-act=\"whsave\">저장</button></div>';",
  "}",
  "function importSheet(){",
  "  var last = ST.syncs[0];",
  "  return head(\"동기화\", \"쿠팡 재고 가져오기\", \"윙에서 바로 읽어오거나, 받아 둔 파일을 고르세요\") +",
  "    '<div class=\"btns\" style=\"margin-top:4px\"><button class=\"btn\" data-act=\"wing\">' + ic(\"sync\", 20) + '쿠팡 윙에서 가져오기</button><button class=\"btn ghost\" data-act=\"pickfile\">' + ic(\"file\", 20) + \"엑셀·스냅샷 파일 고르기</button></div>\" +",
  "    '<p class=\"hint\">엑셀(.xlsx)은 쿠팡 수치를 새로 반영하고, 그로스로 보낸 만큼 내 창고에서 자동으로 빼요.<br>스냅샷(.json)은 통째로 불러오거나 쿠팡 수치만 반영할 수 있어요.</p>' +",
  "    (last ? '<div class=\"blk\"><h3>마지막 동기화</h3><div class=\"kv\"><span>쿠팡 윙 기준</span><b class=\"n\">' + esc(last.syncTime) + '</b></div><div class=\"kv\"><span>바뀐 상품 · 자동 차감</span><b class=\"n\">' + last.updated + \"개 · \" + won(last.deducted) + \"개</b></div></div>\" : \"\") +",
  "    '<details><summary>파일 고르기가 안 될 때</summary><div class=\"btns\"><button class=\"btn ghost\" data-act=\"pickalt\">다른 방법으로 고르기</button><button class=\"btn ghost\" data-act=\"paste\">복사해 둔 스냅샷 붙여넣기</button></div>' +",
  "    '<p class=\"hint\">파일 앱에서 <b>Scriptable › jaego-data › inbox</b> 폴더에 파일을 넣어 두면<br>앱을 열 때 알아서 찾아 줘요.</p></details>';",
  "}",
  "// 쿠팡 윙에서 가져오기: 앱이 윙 화면을 따로 열어 재고현황을 읽어 옵니다. 로그인만 사람이 직접 합니다.",
  "function wingSheet(sh){",
  "  var open = '<button class=\"btn\" data-act=\"wingopen\">' + ic(\"out\", 20) + \"윙 열기</button>\";",
  "  var diag = '<button class=\"btn ghost\" data-act=\"wingdiag\">진단 복사</button>';",
  "  var file = '<p class=\"hint\"><button data-act=\"import\" style=\"text-decoration:underline\">받아 둔 파일로 가져오기</button></p>';",
  "  if (sh.busy) return head(\"동기화\", \"쿠팡 윙에서 가져오는 중\", \"\") + '<div class=\"spin\" role=\"status\" aria-label=\"가져오는 중\"></div><p class=\"hint\" id=\"wingmsg\">' + esc(sh.busy) + \"<br>1분쯤 걸릴 수 있어요. 이 화면을 닫지 말고 기다려 주세요.</p>\";",
  "  if (sh.need === \"login\") return head(\"동기화\", \"윙 로그인이 필요해요\", \"\") +",
  "    note(\"info\", \"ask\", sh.again ? \"아직 로그인되지 않았어요\" : \"윙이 열리면 로그인해 주세요\", \"재고현황 화면이 보이면 왼쪽 위 <b style=\\\"display:inline\\\">Close(닫기)</b>를 누르세요. 그러면 앱이 알아서 읽어와요. 비밀번호는 앱에 저장되지 않아요.\") +",
  "    '<div class=\"btns\">' + open + \"</div>\" + file;",
  "  if (sh.need === \"manual\") return head(\"동기화\", \"자동으로 받지 못했어요\", \"\") +",
  "    note(\"info\", \"ask\", \"한 번만 직접 눌러 주세요\", \"윙이 열리면 재고현황에서 ‘엑셀 다운로드’ → ‘엑셀 다운로드 요청’을 누른 뒤, 왼쪽 위 <b style=\\\"display:inline\\\">Close(닫기)</b>를 눌러 주세요.\") +",
  "    '<div class=\"btns\">' + open + diag + '</div><p class=\"hint\">계속 안 되면 ‘진단 복사’를 눌러 채팅에 붙여넣어 보내 주세요.</p>' + file;",
  "  if (sh.need === \"close\") return head(\"동기화\", \"윙을 이 화면 위에 띄우지 못했어요\", \"\") +",
  "    note(\"info\", \"ask\", \"다른 방법으로 열게요\", \"아래 단추를 누른 뒤 이 화면을 닫으면 윙이 열려요. 로그인하고 윙을 닫으면 재고 화면이 다시 열려요.\") +",
  "    '<div class=\"btns\"><button class=\"btn\" data-act=\"winglater\">닫은 뒤에 윙 열기</button></div>' + file;",
  "  if (sh.need === \"later\") return head(\"동기화\", \"이제 이 화면을 닫아 주세요\", \"\") +",
  "    note(\"good\", \"check\", \"준비됐어요\", \"이 재고 화면을 아래로 쓸어내려 닫으면 윙이 열려요.\");",
  "  return head(\"동기화\", \"윙에서 가져오지 못했어요\", \"\") +",
  "    note(\"order\", \"ask\", esc(sh.why || \"윙 화면을 읽지 못했어요\"), \"다시 시도하거나, 윙을 열어 화면을 확인해 주세요.\") +",
  "    '<div class=\"btns\"><button class=\"btn\" data-act=\"wing\">다시 시도</button>' + open.replace('class=\"btn\"', 'class=\"btn ghost\"') + diag + \"</div>\" + file;",
  "}",
  "function wingReply(r){",
  "  if (r.file) { handleFile(r.file); return; }",
  "  if (r.later) { S.sheet = { type: \"wing\", need: \"later\" }; renderSheet(); return; }",
  "  S.sheet = { type: \"wing\", need: r.need || \"open\", why: r.why || r.err || \"\", again: r.again };",
  "  renderSheet();",
  "}",
  "function wingGo(step, msg){ openSheet({ type: \"wing\", busy: msg }); send({ type: \"wing\", step: step }, wingReply); }",
  "function syncSheet(sh){",
  "  var r = sh.res.report, line = function(a, b){ return a === b ? \"\" : a + \"→\" + b; };",
  "  var h = head(sh.done ? \"동기화 완료\" : \"동기화 미리보기\", sh.done ? \"재고를 정리했어요\" : \"이렇게 반영할게요\", esc(sh.meta.source || \"\") + (sh.meta.syncTime ? \" · \" + esc(sh.meta.syncTime) + \" 기준\" : \"\"));",
  "  h += '<div class=\"sumrow n\"><div><b>' + r.updated.length + \"</b><span>재고 변동</span></div><div><b>\" + r.deducted.length + \"</b><span>자동 차감</span></div><div><b>\" + r.added.length + \"</b><span>새 상품</span></div><div><b>\" + r.review.length + \"</b><span>확인 필요</span></div></div>\";",
  "  if (r.deducted.length) h += '<div class=\"blk\"><h3>' + (sh.done ? \"내 창고에서 자동으로 뺀 것\" : \"내 창고에서 자동으로 빼는 것\") + '</h3>' + r.deducted.map(function(x){ return '<div class=\"chg\"><b>' + esc(x.label) + '</b><span class=\"n\">창고 ' + won(x.from) + \"→\" + won(x.to) + \" <i>(-\" + won(x.qty) + \")</i></span></div>\"; }).join(\"\") + \"</div>\";",
  "  if (r.review.length) h += '<div class=\"blk\"><h3>조금 늘어난 것 (자동으로 빼지 않아요)</h3>' + r.review.map(function(x){ return '<div class=\"chg\"><b>' + esc(x.label) + '</b><span class=\"n\">+' + x.qty + \"개 · 기록에서 확인</span></div>\"; }).join(\"\") + \"</div>\";",
  "  if (r.added.length) h += '<div class=\"blk\"><h3>새로 추적하는 상품 (원가를 입력해 주세요)</h3>' + r.added.map(function(x){ return '<div class=\"chg\"><b>' + esc(x.label) + '</b><span class=\"n\">쿠팡 ' + won(x.rgStock) + (x.inbound ? \" · 입고중 \" + won(x.inbound) : \"\") + \"</span></div>\"; }).join(\"\") + \"</div>\";",
  "  var rest = r.updated.filter(function(u){ return u.rg[0] !== u.rg[1] || u.inb[0] !== u.inb[1]; });",
  "  if (rest.length) h += '<div class=\"blk\"><h3>쿠팡 재고 변동</h3>' + rest.slice(0, 30).map(function(u){ return '<div class=\"chg\"><b>' + esc(u.label) + '</b><span class=\"n\">' + [line(u.rg[0], u.rg[1]) && \"판매가능 \" + line(u.rg[0], u.rg[1]), line(u.inb[0], u.inb[1]) && \"입고중 \" + line(u.inb[0], u.inb[1])].filter(Boolean).join(\" · \") + \"</span></div>\"; }).join(\"\") + \"</div>\";",
  "  if (!r.updated.length && !r.added.length) h += note(\"good\", \"check\", \"재고 수량은 그대로예요\", sh.done ? \"판매·매출 수치만 새로 반영했어요.\" : \"판매·매출 수치만 새로 반영해요.\");",
  "  h += '<p class=\"hint n\">' + (sh.done ? \"윙 재고현황 \" : \"엑셀 \") + r.total + \"줄 중 추적하지 않는 \" + r.skipped + \"줄(반품 등급·판매 없는 상품)은 \" + (sh.done ? \"건너뛰었어요\" : \"건너뛰어요\") + \".</p>\";",
  "  if (sh.done) return h + '<div class=\"btns two\"><button class=\"btn ghost\" data-act=\"syncundo\">되돌리기</button><button class=\"btn\" data-act=\"close\">확인</button></div>';",
  "  return h + '<div class=\"btns two\"><button class=\"btn ghost\" data-act=\"close\">취소</button><button class=\"btn\" data-act=\"syncok\">반영하기</button></div>';",
  "}",
  "function snapSheet(sh){",
  "  var j = sh.json, n = (j.skus || []).length;",
  "  var h = head(\"스냅샷\", \"스냅샷을 불러올까요?\", esc(sh.name || \"\") + (j.sync_time ? \" · \" + esc(j.sync_time) + \" 기준\" : \"\")) +",
  "    '<div class=\"sumrow n\" style=\"grid-template-columns:repeat(3,1fr)\"><div><b>' + n + \"</b><span>상품</span></div><div><b>\" + ((j.wh_logs || []).length) + \"</b><span>창고 기록</span></div><div><b>\" + ((j.hidden_skus || []).length + (j.hidden_groups || []).length) + \"</b><span>숨김</span></div></div>\";",
  "  if (!ST.skus.length) return h + '<div class=\"btns\"><button class=\"btn\" data-act=\"snapall\">불러오기</button></div>';",
  "  return h + '<div class=\"btns\"><button class=\"btn\" data-act=\"snapsync\">쿠팡 수치만 반영<span style=\"font-weight:500;opacity:.8;font-size:13px\">내 창고·원가는 그대로</span></button><button class=\"btn danger\" data-act=\"snapall\">전체를 스냅샷으로 바꾸기</button></div>' +",
  "    '<p class=\"hint\">전체를 바꾸면 지금 창고 재고·원가·기록이 스냅샷 내용으로 바뀌어요.</p>';",
  "}",
  "function infoSheet(sh){",
  "  var s = Core.find(ST, sh.sku); if (!s) return \"\";",
  "  return head(\"이름·분류\", \"표시 이름 바꾸기\", esc(s.fullName)) +",
  "    '<div class=\"kv\"><span>상품 이름</span><label class=\"field wide\"><input id=\"i-name\" value=\"' + esc(s.name) + '\" maxlength=\"40\"></label></div>' +",
  "    '<div class=\"kv\"><span>옵션</span><label class=\"field wide\"><input id=\"i-opt\" value=\"' + esc(s.opt) + '\" maxlength=\"40\"></label></div>' +",
  "    '<div class=\"kv\"><span>카테고리</span><label class=\"field wide\"><input id=\"i-cat\" value=\"' + esc(s.cat) + '\" maxlength=\"16\"></label></div>' +",
  "    '<p class=\"hint\">같은 ‘상품 이름’끼리 한 묶음으로 보여요.</p><div class=\"btns' + (s.custom ? \" two\" : \"\") + '\">' + (s.custom ? '<button class=\"btn danger\" data-act=\"del\" data-sku=\"' + esc(s.sku) + '\">삭제</button>' : \"\") + '<button class=\"btn\" data-act=\"infosave\">저장</button></div>';",
  "}",
  "function addSheet(){",
  "  var f = function(id, label, ph, numeric){ return '<div class=\"kv\"><span>' + label + '</span><label class=\"field wide\"><input id=\"' + id + '\" placeholder=\"' + ph + '\"' + (numeric ? ' inputmode=\"numeric\" class=\"n\"' : \"\") + ' maxlength=\"40\"></label></div>'; };",
  "  return head(\"상품 직접 추가\", \"새 상품\", \"쿠팡 수치는 다음 동기화 때 SKU ID가 같으면 이어져요\") +",
  "    f(\"a-name\", \"상품 이름\", \"예) 쿠션 커버\") + f(\"a-opt\", \"옵션\", \"예) 베이지 2개\") + f(\"a-cat\", \"카테고리\", \"예) 쿠션\") + f(\"a-sku\", \"SKU ID\", \"비워도 돼요\", true) +",
  "    f(\"a-wh\", \"내 창고 재고\", \"0\", true) + f(\"a-lead\", \"리드타임(일)\", \"14\", true) + f(\"a-cost\", \"매입 원가(원)\", \"0\", true) +",
  "    '<div class=\"btns\"><button class=\"btn\" data-act=\"addsave\">추가</button></div>';",
  "}",
  "function hiddenSheet(){",
  "  var skus = ST.skus.filter(function(s){ return ST.hiddenSkus.indexOf(s.sku) >= 0; });",
  "  var h = head(\"숨긴 상품\", \"숨긴 상품 관리\", \"숨긴 상품은 목록·합계·알림에서 빠져요\");",
  "  if (!skus.length && !ST.hiddenGroups.length) return h + '<div class=\"empty\">숨긴 상품이 없어요</div>';",
  "  if (ST.hiddenGroups.length) h += '<div class=\"blk\"><h3>숨긴 묶음</h3>' + ST.hiddenGroups.map(function(g){ return '<div class=\"chg\"><b>' + esc(g) + '</b><button class=\"mini\" data-act=\"showg\" data-name=\"' + esc(g) + '\">다시 보기</button></div>'; }).join(\"\") + \"</div>\";",
  "  if (skus.length) h += '<div class=\"blk\"><h3>숨긴 옵션</h3>' + skus.map(function(s){ return '<div class=\"chg\"><b>' + esc(Core.label(s)) + '</b><button class=\"mini\" data-act=\"shows\" data-sku=\"' + esc(s.sku) + '\">다시 보기</button></div>'; }).join(\"\") + \"</div>\";",
  "  return h;",
  "}",
  "function gmenuSheet(sh){",
  "  return head(\"상품 묶음\", esc(sh.name), \"\") + '<div class=\"btns\"><button class=\"btn ghost\" data-act=\"hideg\" data-name=\"' + esc(sh.name) + '\">' + ic(\"eyeoff\", 18) + \"이 묶음 전체 숨기기</button></div><p class=\\\"hint\\\">숨겨도 데이터는 그대로예요. 설정 › 숨긴 상품 관리에서 다시 볼 수 있어요.</p>\";",
  "}",
  "function wipeSheet(){ return head(\"주의\", \"모든 재고 데이터를 지울까요?\", \"상품·창고 재고·원가·기록이 모두 지워져요\") + '<div class=\"btns two\"><button class=\"btn ghost\" data-act=\"close\">취소</button><button class=\"btn danger\" data-act=\"wipeok\">지우기</button></div>'; }",
  "function renderSheet(){",
  "  var sh = S.sheet, el = $(\"sheet\");",
  "  $(\"app\").classList.toggle(\"sheet\", !!sh);",
  "  if (!sh) return;",
  "  el.innerHTML = sh.type === \"sku\" ? skuSheet(sh.sku) : sh.type === \"wh\" ? whSheet(sh) : sh.type === \"import\" ? importSheet() : sh.type === \"wing\" ? wingSheet(sh) : sh.type === \"sync\" ? syncSheet(sh) : sh.type === \"snap\" ? snapSheet(sh) :",
  "    sh.type === \"info\" ? infoSheet(sh) : sh.type === \"add\" ? addSheet() : sh.type === \"hidden\" ? hiddenSheet() : sh.type === \"gmenu\" ? gmenuSheet(sh) : sh.type === \"wipe\" ? wipeSheet() : \"\";",
  "}",
  "",
  "// ---------- 파일 읽기 (엑셀 .xlsx 는 zip 안의 XML 입니다) ----------",
  "function b64ToBuf(b64){ var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }",
  "async function unzip(buf){",
  "  var dv = new DataView(buf), i = buf.byteLength - 22;",
  "  while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;",
  "  if (i < 0) throw new Error(\"엑셀 파일이 아니에요\");",
  "  var count = dv.getUint16(i + 10, true), off = dv.getUint32(i + 16, true), files = {}, td = new TextDecoder();",
  "  for (var k = 0; k < count && dv.getUint32(off, true) === 0x02014b50; k++) {",
  "    var nlen = dv.getUint16(off + 28, true);",
  "    files[td.decode(new Uint8Array(buf, off + 46, nlen))] = { method: dv.getUint16(off + 10, true), size: dv.getUint32(off + 20, true), at: dv.getUint32(off + 42, true) };",
  "    off += 46 + nlen + dv.getUint16(off + 30, true) + dv.getUint16(off + 32, true);",
  "  }",
  "  return {",
  "    names: Object.keys(files),",
  "    read: async function(name){",
  "      var f = files[name]; if (!f) return null;",
  "      var start = f.at + 30 + dv.getUint16(f.at + 26, true) + dv.getUint16(f.at + 28, true), raw = new Uint8Array(buf, start, f.size);",
  "      if (f.method === 0) return td.decode(raw);",
  "      if (f.method !== 8 || typeof DecompressionStream === \"undefined\") throw new Error(\"이 아이폰에서는 이 엑셀을 풀 수 없어요\");",
  "      return td.decode(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream(\"deflate-raw\"))).arrayBuffer());",
  "    },",
  "  };",
  "}",
  "async function readXlsx(buf){",
  "  var z = await unzip(buf), xml = function(s){ return new DOMParser().parseFromString(s, \"application/xml\"); }, tags = function(n, t){ return n.getElementsByTagNameNS(\"*\", t); };",
  "  var shared = [], sx = await z.read(\"xl/sharedStrings.xml\");",
  "  if (sx) { var si = tags(xml(sx), \"si\"); for (var i = 0; i < si.length; i++) { var ts = tags(si[i], \"t\"), s = \"\"; for (var j = 0; j < ts.length; j++) if (ts[j].parentNode.localName !== \"rPh\") s += ts[j].textContent; shared.push(s); } }",
  "  var sheets = z.names.filter(function(n){ return /^xl\\/worksheets\\/[^\\/]+\\.xml$/.test(n); }).sort(), path = sheets[0];",
  "  if (!path) throw new Error(\"엑셀에 시트가 없어요\");",
  "  var rows = tags(xml(await z.read(path)), \"row\"), grid = [];",
  "  for (var r = 0; r < rows.length; r++) {",
  "    var cells = tags(rows[r], \"c\"), line = [];",
  "    for (var c = 0; c < cells.length; c++) {",
  "      var cell = cells[c], ref = cell.getAttribute(\"r\") || \"\", col = 0, m = /^[A-Z]+/.exec(ref), t = cell.getAttribute(\"t\");",
  "      if (m) { for (var q = 0; q < m[0].length; q++) col = col * 26 + (m[0].charCodeAt(q) - 64); col -= 1; } else col = c;",
  "      var v = tags(cell, \"v\")[0], val = v ? v.textContent : \"\";",
  "      if (t === \"s\") val = shared[+val] || \"\";",
  "      else if (t === \"inlineStr\") { var its = tags(cell, \"t\"); val = \"\"; for (var p = 0; p < its.length; p++) val += its[p].textContent; }",
  "      line[col] = val;",
  "    }",
  "    for (var e = 0; e < line.length; e++) if (line[e] === undefined) line[e] = \"\";",
  "    grid.push(line);",
  "  }",
  "  return grid;",
  "}",
  "// 파일 하나를 받아 알맞은 창을 엽니다. f: { name, kind: \"json\"|\"xlsx\", text | b64 | buf, from, err }",
  "function handleFile(f){",
  "  if (!f) return;",
  "  if (f.err) { toast(f.err); return; }",
  "  if (f.kind === \"json\") {",
  "    var j; try { j = JSON.parse(f.text); } catch (e) { toast(\"스냅샷을 읽지 못했어요\"); return; }",
  "    if (!j || !Array.isArray(j.skus)) { toast(\"스냅샷 파일이 아니에요\"); return; }",
  "    openSheet({ type: \"snap\", json: j, name: f.name, file: f });",
  "    return;",
  "  }",
  "  if (f.kind !== \"xlsx\") { toast(\"엑셀(.xlsx)이나 스냅샷(.json) 파일만 읽을 수 있어요\"); return; }",
  "  var wing = f.from === \"wing\";",
  "  if (!wing) toast(\"엑셀을 읽는 중…\");",
  "  readXlsx(f.buf || b64ToBuf(f.b64)).then(function(grid){",
  "    var rows = Core.rowsFromGrid(grid), meta = { source: wing ? \"쿠팡 윙\" : f.name, syncTime: Core.stampFromName(f.name) || Core.stamp(Date.now()) };",
  "    if (!wing) { previewSync(rows, meta, f); return; }",
  "    if (!rows.length) {",
  "      // 표 모양이 달라졌을 때 알아볼 수 있게, 표 머리글(항목 이름)만 같이 보여 줍니다",
  "      var hd = grid.filter(function(r){ return r && r.filter(function(c){ return String(c || \"\").trim(); }).length >= 3; })[0] || [];",
  "      throw new Error(\"윙에서 받은 표에서 상품을 찾지 못했어요\" + (hd.length ? \" · 표 머리: \" + hd.slice(0, 8).map(function(c){ return String(c || \"\").trim().slice(0, 8); }).join(\" | \") : \"\"));",
  "    }",
  "    // 윙에서 바로 가져온 것은 묻지 않고 반영합니다 (결과를 보여 주고, 되돌릴 수 있습니다)",
  "    meta.now = Date.now();",
  "    var res = Core.applySync(ST, rows, meta), prev = ST;",
  "    ST = res.state; changed();",
  "    openSheet({ type: \"sync\", res: res, meta: meta, file: f, done: true, prev: prev });",
  "  }).catch(function(e){",
  "    var msg = e && e.message ? e.message : \"엑셀을 읽지 못했어요\";",
  "    if (wing) openSheet({ type: \"wing\", need: \"open\", why: msg }); else toast(msg);",
  "  });",
  "}",
  "function previewSync(rows, meta, file){",
  "  if (!rows.length) { toast(\"엑셀에서 상품을 찾지 못했어요\"); return; }",
  "  meta.now = Date.now();",
  "  openSheet({ type: \"sync\", res: Core.applySync(ST, rows, meta), meta: meta, file: file });",
  "}",
  "function fileDone(file){ if (file && file.from === \"inbox\") send({ type: \"inboxdone\", name: file.name }); }",
  "function offerInbox(list){ var f = list.filter(function(x){ return !x.err; })[0] || list[0]; if (f) handleFile(f); }",
  "$(\"file\").addEventListener(\"change\", function(){",
  "  var file = this.files && this.files[0]; this.value = \"\";",
  "  if (!file) return;",
  "  if (/\\.json$/i.test(file.name)) file.text().then(function(t){ handleFile({ name: file.name, kind: \"json\", text: t, from: \"input\" }); });",
  "  else file.arrayBuffer().then(function(b){ handleFile({ name: file.name, kind: /\\.xlsx$/i.test(file.name) ? \"xlsx\" : \"\", buf: b, from: \"input\" }); });",
  "});",
  "",
  "// ---------- 누르기 ----------",
  "var ACT = {",
  "  tab: function(d){ S.tab = d.tab; if (S.sheet) closeSheet(); render(); },",
  "  theme: function(){ ST.theme = ST.theme === \"dark\" ? \"light\" : \"dark\"; changed(); },",
  "  setv: function(d){ if (d.k === \"theme\") { ST.theme = d.v; changed(); } },",
  "  filter: function(d){ S.tab = \"stock\"; S.f = d.f; S.cat = \"\"; render(); },",
  "  f: function(d){ S.f = d.f; render(); },",
  "  cat: function(d){ if (S.tab !== \"stock\") { S.tab = \"stock\"; S.f = \"all\"; } S.cat = d.cat || \"\"; render(); },",
  "  logf: function(d){ S.logf = d.f; render(); },",
  "  idle: function(){ S.idle = !S.idle; render(); },",
  "  close: function(){ closeSheet(); },",
  "  sku: function(d){ if (d.sku) openSheet({ type: \"sku\", sku: d.sku }); },",
  "  wh: function(d){ openSheet({ type: \"wh\", sku: d.sku, back: 1 }); },",
  "  whd: function(d){ var sh = S.sheet; sh.val = Math.max(0, num($(\"whv\").value) + Number(d.n)); renderSheet(); },",
  "  whr: function(d){ var sh = S.sheet; sh.val = num($(\"whv\").value); sh.reason = d.r; renderSheet(); },",
  "  whsave: function(){",
  "    var sh = S.sheet, delta = Core.setWh(ST, sh.sku, num($(\"whv\").value), sh.reason || REASONS[0], Date.now());",
  "    S.sheet = { type: \"sku\", sku: sh.sku }; changed(); renderSheet();",
  "    toast(delta ? \"창고 재고를 \" + (delta > 0 ? \"+\" : \"\") + won(delta) + \"개 고쳤어요\" : \"바뀐 게 없어요\");",
  "  },",
  "  hide: function(d){ var s = Core.find(ST, d.sku), on = !Core.isHidden(ST, s); if (!on && ST.hiddenGroups.indexOf(s.name) >= 0) Core.hideGroup(ST, s.name, false); Core.hideSku(ST, d.sku, on); closeSheet(); changed(); toast(on ? \"숨겼어요\" : \"다시 보여요\"); },",
  "  hideg: function(d){ Core.hideGroup(ST, d.name, true); closeSheet(); changed(); toast(\"묶음을 숨겼어요\"); },",
  "  showg: function(d){ Core.hideGroup(ST, d.name, false); changed(); renderSheet(); },",
  "  shows: function(d){ Core.hideSku(ST, d.sku, false); changed(); renderSheet(); },",
  "  gmenu: function(d){ openSheet({ type: \"gmenu\", name: d.name }); },",
  "  hidden: function(){ openSheet({ type: \"hidden\" }); },",
  "  info: function(d){ openSheet({ type: \"info\", sku: d.sku }); },",
  "  infosave: function(){ var sh = S.sheet; Core.setInfo(ST, sh.sku, { name: $(\"i-name\").value, opt: $(\"i-opt\").value, cat: $(\"i-cat\").value }); S.sheet = { type: \"sku\", sku: sh.sku }; changed(); renderSheet(); },",
  "  del: function(d){ Core.removeSku(ST, d.sku); closeSheet(); changed(); toast(\"삭제했어요\"); },",
  "  add: function(){ openSheet({ type: \"add\" }); },",
  "  addsave: function(){",
  "    var name = $(\"a-name\").value.trim(); if (!name) { toast(\"상품 이름을 적어 주세요\"); return; }",
  "    try { Core.addCustom(ST, { name: name, opt: $(\"a-opt\").value, cat: $(\"a-cat\").value, sku: $(\"a-sku\").value.replace(/[^\\dA-Za-z]/g, \"\"), whStock: num($(\"a-wh\").value), leadTimeDays: num($(\"a-lead\").value), unitCostKrw: num($(\"a-cost\").value) }, Date.now()); }",
  "    catch (e) { toast(e.message); return; }",
  "    closeSheet(); S.tab = \"stock\"; S.f = \"all\"; S.cat = \"\"; S.idle = true; changed(); toast(\"추가했어요\");",
  "  },",
  "  import: function(){ openSheet({ type: \"import\" }); },",
  "  wing: function(){ wingGo(\"auto\", \"윙 재고현황을 읽고 있어요.\"); },",
  "  wingopen: function(){ wingGo(\"open\", \"윙을 여는 중이에요. 윙을 닫으면 이어서 읽어와요.\"); },",
  "  winglater: function(){ send({ type: \"wing\", step: \"later\" }, wingReply); },",
  "  wingdiag: function(){ send({ type: \"wing\", step: \"diag\" }); toast(\"진단 내용을 모으는 중…\"); },",
  "  pickfile: function(){ $(\"file\").click(); },",
  "  pickalt: function(){ send({ type: \"pick\" }, function(r){ if (r.file) handleFile(r.file); else if (r.err) toast(r.err); }); },",
  "  paste: function(){ send({ type: \"paste\" }, function(r){ if (!r.text) { toast(\"복사해 둔 내용이 없어요\"); return; } handleFile({ name: \"붙여넣은 스냅샷\", kind: \"json\", text: r.text, from: \"paste\" }); }); },",
  "  syncok: function(){ var sh = S.sheet, r = sh.res.report; ST = sh.res.state; fileDone(sh.file); closeSheet(); changed(); toast(\"동기화했어요\" + (r.deducted.length ? \" · 창고 자동 차감 \" + r.deducted.length + \"건\" : \"\")); },",
  "  syncundo: function(){ var sh = S.sheet; if (sh && sh.prev) { ST = sh.prev; closeSheet(); changed(); toast(\"가져오기 전으로 되돌렸어요\"); } },",
  "  snapall: function(){ var sh = S.sheet; try { ST = Core.fromSnapshot(sh.json, ST); } catch (e) { toast(e.message); return; } fileDone(sh.file); closeSheet(); S.tab = \"home\"; changed(); toast(\"스냅샷을 불러왔어요 · 상품 \" + ST.skus.length + \"개\"); },",
  "  snapsync: function(){ var sh = S.sheet; try { previewSync(Core.rowsFromSnapshot(sh.json), { source: sh.name, syncTime: Core.str(sh.json.sync_time) || Core.stamp(Date.now()) }, sh.file); } catch (e) { toast(e.message); } },",
  "  export: function(){ var d = new Date(), p = function(n){ return String(n).padStart(2, \"0\"); }; send({ type: \"export\", name: \"inventory_snapshot_\" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes()) + \".json\", text: JSON.stringify(Core.toSnapshot(ST, Date.now()), null, 2) }); toast(\"내보내는 중…\"); },",
  "  update: function(){ toast(\"업데이트를 확인하는 중…\"); send({ type: \"update\" }, function(r){ if (r.err) toast(\"업데이트 실패: \" + r.err); }); },",
  "  wipe: function(){ openSheet({ type: \"wipe\" }); },",
  "  wipeok: function(){ var keep = { store: ST.store, theme: ST.theme }; ST = Core.migrate(Object.assign(Core.emptyState(), keep)); closeSheet(); S.tab = \"home\"; changed(); toast(\"모두 지웠어요\"); },",
  "  revyes: function(d){ var q = Core.confirmReview(ST, Number(d.i), Date.now()); changed(); toast(q ? \"창고에서 \" + q + \"개 뺐어요\" : \"창고 재고가 없어 그대로 뒀어요\"); },",
  "  revno: function(d){ Core.dismissReview(ST, Number(d.i)); changed(); },",
  "};",
  "document.addEventListener(\"click\", function(e){",
  "  var el = e.target.closest ? e.target.closest(\"[data-act]\") : null;",
  "  if (!ST || !el || el.disabled) return;",
  "  var f = ACT[el.getAttribute(\"data-act\")]; if (f) f(el.dataset, el);",
  "});",
  "document.addEventListener(\"input\", function(e){",
  "  var el = e.target;",
  "  if (el.id === \"whv\") { var s = Core.find(ST, S.sheet.sku), v = num(el.value), d = v - s.whStock; el.value = el.value.replace(/[^\\d]/g, \"\"); el.style.width = wch(el.value || \"0\"); S.sheet.val = v; $(\"whh\").textContent = d ? \"지금 \" + won(s.whStock) + \"개 → \" + won(v) + \"개 (\" + (d > 0 ? \"+\" : \"\") + won(d) + \")\" : \"지금 \" + won(s.whStock) + \"개\"; }",
  "  if (el.dataset && el.dataset.edit === \"cost\") { var n = num(el.value); el.value = n ? won(n) : \"\"; }",
  "  if (el.dataset && el.dataset.edit === \"lead\") el.value = el.value.replace(/[^\\d]/g, \"\").slice(0, 3);",
  "});",
  "document.addEventListener(\"change\", function(e){",
  "  var el = e.target;",
  "  if (el.id === \"store\") { ST.store = el.value.trim().slice(0, 20); changed(); return; }",
  "  if (!el.dataset || !el.dataset.edit) return;",
  "  if (el.dataset.edit === \"lead\") Core.setLead(ST, el.dataset.sku, num(el.value));",
  "  if (el.dataset.edit === \"cost\") Core.setCost(ST, el.dataset.sku, num(el.value));",
  "  changed(); if (S.sheet && S.sheet.type === \"sku\") renderSheet();",
  "});",
  "// 창을 손가락으로 아래로 쓸어내리면 닫힙니다 (글자 칸 위에서 시작했거나, 창 안을 읽어 내려간 상태에서는 평소처럼 움직여요)",
  "(function(){",
  "  var el = $(\"sheet\"), x0 = 0, y0 = 0, dy = 0, t0 = 0, armed = false, drag = false;",
  "  function follow(v){ el.style.transform = v === null ? \"\" : \"translateY(\" + v + \"px)\"; el.style.transition = v === null ? \"\" : \"none\"; $(\"dim\").style.opacity = v === null ? \"\" : String(Math.max(.15, 1 - v / (el.offsetHeight || 1))); }",
  "  el.addEventListener(\"touchstart\", function(e){",
  "    var tg = e.target;",
  "    armed = !!S.sheet && e.touches.length === 1 && el.scrollTop <= 0 && !(tg.closest && tg.closest(\"input,textarea,select,.chips\"));",
  "    drag = false; dy = 0; t0 = Date.now(); if (armed) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }",
  "  }, { passive: true });",
  "  el.addEventListener(\"touchmove\", function(e){",
  "    if (!armed) return;",
  "    var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;",
  "    if (!drag) { if (y < -6 || Math.abs(x) > Math.max(8, Math.abs(y))) { armed = false; return; } if (y < 6) return; drag = true; }",
  "    dy = Math.max(0, y); follow(dy);",
  "    if (e.cancelable) e.preventDefault();",
  "  }, { passive: false });",
  "  function end(){",
  "    if (!drag) { armed = false; return; }",
  "    var far = dy > Math.min(120, el.offsetHeight * .25), fast = dy > 36 && dy / Math.max(1, Date.now() - t0) > .5;",
  "    armed = drag = false; follow(null);",
  "    if (far || fast) closeSheet();",
  "  }",
  "  el.addEventListener(\"touchend\", end); el.addEventListener(\"touchcancel\", end);",
  "})();",
  "// 키보드가 올라오면 창을 그 위로",
  "if (window.visualViewport) {",
  "  var vvFix = function(){ var vv = window.visualViewport, kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty(\"--kb\", kb + \"px\"); };",
  "  visualViewport.addEventListener(\"resize\", vvFix); visualViewport.addEventListener(\"scroll\", vvFix);",
  "}",
  "",
  "// ---------- 시작 ----------",
  "if (ST) {",
  "  render();",
  "  if (BOOT.toast) setTimeout(function(){ toast(BOOT.toast); }, 400);",
  "  // 공유로 넘겨받았거나 받은 파일 폴더에 넣어 둔 파일이 있으면 바로 보여 줍니다",
  "  if (BOOT.inbox && BOOT.inbox.length) setTimeout(function(){ offerInbox(BOOT.inbox); }, 900);",
  "} else {",
  "  $(\"dock\").style.display = \"none\";",
  "  $(\"view\").innerHTML = '<div class=\"onb\"><h1>재고 관제센터를 열지 못했어요</h1><p>닫았다가 다시 열어 주세요.</p></div>';",
  "}",
  "</script>",
  "</body>",
  "</html>",
  ""
].join("\n")

// ---------- 시작 ----------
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
