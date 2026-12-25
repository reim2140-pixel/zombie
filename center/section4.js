/* ============================================================
   4. UI — 가계부와 같은 모양의 화면 + 위젯 (매눈 포함)
      · 1~3번은 그대로입니다. 이 부분만 갈아 끼웠습니다.
      · 화면은 WebView 하나에 그립니다. '불러오기'를 누르면 3번의 doRefresh()를 한 번 부릅니다(자동 반복 없음).
      · 쿠팡 윙 로그인 정보는 여기서도 읽거나 저장하지 않습니다.
   ============================================================ */

const UI_VERSION = '1.0.0';                           // CENTER_UI_MARK (화면 버전)
const UI_FILE = 'inventory_center_ui.json';          // 화면 설정(화이트·다크)만 따로 둡니다
const UI_PATH = fm.joinPath(fm.documentsDirectory(), UI_FILE);
const UI_HTML = /*__UI_HTML__*/null;
const EYE_PNG = /*__EYES__*/null;                     // 위젯에 넣는 매눈 그림

function loadUi() {
  try { if (fm.fileExists(UI_PATH)) return JSON.parse(fm.readString(UI_PATH)) || {}; } catch (e) {}
  return {};
}
function saveUi(o) { try { fm.writeString(UI_PATH, JSON.stringify(o)); } catch (e) {} }
function safeJSON(o) {
  return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

// 화면에 넘길 내용: computeView 결과 그대로
function screenData(extra) {
  const store = loadStore();
  const view = computeView(store);
  return Object.assign({ rows: view.rows, summary: view.summary, fetchedAt: store.fetchedAt, theme: loadUi().theme || '', ver: UI_VERSION }, extra || {});
}

// 화면이 보낸 말에 대답한다
async function handleScreen(msg) {
  if (msg.type === 'refresh') {
    const res = await doRefresh();
    await sleep(600);   // 로그인 창이 닫힌 직후에는 화면에 바로 말을 걸지 않는다
    return { ok: !!res.ok, count: res.count || 0, error: res.error || '', data: screenData() };
  }
  if (msg.type === 'set') {
    // 내 창고 재고 · 리드타임 · 원가 고치기 (2번 저장소의 settings 에 그대로 저장)
    const sku = String(msg.sku || '');
    if (!sku) return { err: 'SKU 없음' };
    const n = v => Math.max(0, Math.round(Number(v) || 0));
    const store = loadStore();
    const old = store.settings[sku] || { wh: 0, lead: 14, cost: 0 };
    store.settings[sku] = { wh: n(msg.wh), lead: n(msg.lead) || old.lead || 14, cost: n(msg.cost) };
    saveStore(store);
    return { data: screenData() };
  }
  if (msg.type === 'theme') {
    const u = loadUi();
    u.theme = msg.theme === 'light' ? 'light' : 'dark';
    saveUi(u);
    return {};
  }
  return {};
}

/* 화면 띄우기
   꼭 지킬 것 (아이폰에서 확인한 사실): 화면을 띄우는 순간과 그 직후에 화면과 말을 주고받으면 까만 화면만 남습니다. 그래서
   · 내용은 화면을 만들 때 함께 넣고,
   · 화면의 말을 기다리는 호출(__pump)은 띄우기 전에 걸어 두고,
   · 그 뒤로는 화면이 먼저 말을 걸었을 때만 대답합니다. */
async function showScreen(extra) {
  const t0 = Date.now();
  const wv = new WebView();
  const html = UI_HTML.replace('/*__DATA__*/null', () => safeJSON(screenData(extra)));
  let ready = false;
  const making = Promise.resolve().then(() => wv.loadHTML(html)).then(() => { ready = true; }, () => {});
  await Promise.race([making, sleep(10000)]);
  if (!ready) return { broken: true };
  await sleep(Math.max(1, 500 - (Date.now() - t0)));

  const st = { open: true, visible: false, busy: null, undelivered: null };
  const pump = async () => {
    while (st.open) {
      let raw;
      try { raw = await wv.evaluateJavaScript('window.__pump()', true); } catch (e) { break; }
      if (!st.open) break;
      let msg = null;
      try { msg = JSON.parse(raw); } catch (e) { continue; }
      if (!msg) continue;
      if (msg.type === 'hello') { st.visible = true; continue; }   // 화면이 실제로 보인다는 인사 (대답하지 않음)
      const isRefresh = msg.type === 'refresh';
      const work = handleScreen(msg).then(r => r || {}, e => ({ ok: false, error: String(e), err: String(e) }));
      if (isRefresh) st.busy = work;
      const res = await work;
      if (isRefresh) { st.busy = null; st.undelivered = res; }
      if (!st.open) break;
      let sent = true;
      try { await wv.evaluateJavaScript('window.__reply(' + safeJSON(Object.assign({ id: msg.id || 0 }, res)) + ')', false); } catch (e) { sent = false; }
      if (isRefresh && sent && st.open) st.undelivered = null;
    }
  };
  pump();
  const shownAt = Date.now();
  try { await wv.present(true); } catch (e) {}
  st.open = false;
  const stayed = Date.now() - shownAt;

  // 불러오는 도중에 화면이 닫혔으면: 끝날 때까지 기다렸다가, 결과를 들고 화면을 다시 엽니다
  let res = st.undelivered;
  if (st.busy) res = await st.busy;
  if (res) return { again: true, extra: res.ok ? { toast: '불러왔어요 · ' + (res.count || 0) + '개' } : { fail: res.error || '알 수 없는 오류' } };
  // 화면이 한 번도 인사하지 않았는데 띄우자마자 끝났거나(안 뜸) 한참 뒤에 닫혔으면(까만 화면) 제대로 뜨지 않은 것
  if (!st.visible && (stayed < 1500 || stayed > 4000)) return { broken: true };
  return {};
}

async function runApp() {
  let extra = null;
  while (true) {
    const r = await showScreen(extra);
    extra = null;
    if (r.again) { extra = r.extra; continue; }
    if (r.broken) {
      const a = new Alert();
      a.title = '화면이 제대로 안 떴나요?';
      a.message = '다시 열어 보거나, 간단한 목록으로 볼 수 있어요.';
      a.addAction('다시 열기');
      a.addAction('간단한 목록으로 보기');
      a.addCancelAction('닫기');
      const k = await a.present();
      if (k === 0) continue;
      if (k === 1) await runSimple();
    }
    break;
  }
}

/* 간단한 목록 (화면이 뜨지 않을 때만 쓰는 예비용 · 피클의 임시 UI 그대로) */
function simpleTable(store, onRefresh) {
  const view = computeView(store);
  const table = new UITable();
  table.showSeparators = true;

  const head = new UITableRow();
  head.addText('재고 관제센터', store.fetchedAt ? '마지막 불러오기: ' + store.fetchedAt : '아직 불러온 적 없어요');
  table.addRow(head);

  const btnRow = new UITableRow();
  const btn = btnRow.addButton('🔄 쿠팡 윙에서 불러오기');
  btn.dismissOnTap = true;
  btn.onTap = () => { onRefresh(); };
  table.addRow(btnRow);

  const s = view.summary;
  if (store.fetchedAt) {
    const sumRow = new UITableRow();
    sumRow.addText('품절 ' + s.outOfStock + ' · 품절임박 ' + s.almostOut + ' · 급증 ' + s.surge + ' · 발주필요 ' + s.orderNeeded,
      '윙 전체 ' + s.totalItems + '개 · 품절·임박은 NEW 등급 기준');
    table.addRow(sumRow);
  }

  const order = view.rows.slice().sort((a, b) => {
    const rank = x => (x.flags.indexOf('품절') >= 0 ? 0 : x.flags.indexOf('품절임박') >= 0 ? 1 : x.flags.indexOf('급증') >= 0 ? 2 : x.flags.indexOf('발주필요') >= 0 ? 3 : 4);
    const d = rank(a) - rank(b);
    return d !== 0 ? d : b.q7 - a.q7;
  });

  order.forEach(r => {
    const row = new UITableRow();
    const badge = r.flags.length ? r.flags.map(f => '[' + f + ']').join(' ') + ' ' : '';
    const docTxt = r.doc == null ? '-' : (r.doc >= 70 ? '70일+' : r.doc + '일');
    row.addText(badge + r.name + ' · ' + r.opt,
      '재고 ' + r.stock + ' (+입고 ' + r.inbound + ' / 창고 ' + r.wh + ') · 7일 ' + r.q7 + '개 · DOC ' + docTxt);
    table.addRow(row);
  });

  return table;
}

async function runSimple() {
  let store = loadStore();
  while (true) {
    let action = null;
    const table = simpleTable(store, () => { action = 'refresh'; });
    await table.present();
    if (action === 'refresh') {
      const res = await doRefresh();
      if (!res.ok) {
        const a = new Alert();
        a.title = '불러오기 실패';
        a.message = res.error;
        a.addAction('확인');
        await a.present();
      }
      store = loadStore();
      continue;
    }
    break;
  }
}

/* ------------------------------------------------------------
   위젯 (가계부 위젯과 같은 모양: 까만 바탕 + 매눈)
   ------------------------------------------------------------ */

// 위젯에 보여 줄 모양으로 정리 (화면과 같은 기준)
function widgetModel(store) {
  const view = computeView(store);
  const RANK = { crit: 0, ser: 1, warn: 2, move: 3, surge: 4, stop: 5, ok: 9 };
  let units = 0, cap = 0;
  const rows = view.rows.map(r => {
    const has = k => r.flags.indexOf(k) >= 0;
    const sell = r.q30 > 0 || r.q7 > 0;
    const active = !!r.found && (r.total > 0 || sell);
    const sd = !r.found ? null : r.stock <= 0 ? 0 : r.doc != null ? r.doc : r.vel > 0 ? r.stock / r.vel : Infinity;
    const td = r.vel > 0 ? r.total / r.vel : Infinity;
    const ratio = r.q30 > 0 ? (r.q7 / 7) / (r.q30 / 30) : 0;
    // 재고도 판매도 없는 품절 옵션은 급한 일로 치지 않는다
    const st = has('품절') && (sell || r.wh > 0 || r.inbound > 0) ? 'crit' : has('품절임박') ? 'ser' : has('발주필요') ? 'warn' : has('입고필요') ? 'move' : has('급증') ? 'surge' : has('판매중지') ? 'stop' : 'ok';
    units += r.total; cap += r.total * (r.cost || 0);
    const dayTxt = d => (d == null ? '-' : !isFinite(d) ? '넉넉' : d >= 70 ? '70일+' : Math.floor(d) + '일');
    const fig = st === 'crit' ? '품절' : st === 'warn' ? dayTxt(td) : st === 'surge' ? '×' + (Math.round(ratio * 10) / 10) : st === 'stop' ? '중지' : dayTxt(sd);
    return { name: r.name, opt: r.opt, st: st, sell: sell, active: active, sd: sd, q7: r.q7, fig: fig };
  });
  const alerts = rows.filter(r => r.st !== 'ok' && (r.active || r.st === 'stop'))
    .sort((a, b) => RANK[a.st] - RANK[b.st] || (a.sd == null ? 999 : a.sd) - (b.sd == null ? 999 : b.sd) || b.q7 - a.q7);
  const calm = rows.filter(r => r.st === 'ok' && r.active && r.sell && r.sd != null).sort((a, b) => a.sd - b.sd);
  const mood = !store.fetchedAt ? 'rest' : alerts.some(r => r.st === 'crit' || r.st === 'ser') ? 'glare' : alerts.length ? 'watch' : 'pleased';
  return { alerts: alerts, list: alerts.concat(calm), summary: view.summary, units: units, cap: cap, mood: mood, fetchedAt: store.fetchedAt };
}

function buildWidget(store) {
  const family = (typeof config !== 'undefined' && config.widgetFamily) || 'medium';
  const m = widgetModel(store);
  const s = m.summary;
  const n = m.alerts.length;
  const C = h => new Color(h);
  const INK = C('#F5F5FA'), SUB = C('#A9A9C2'), TRACK = C('#2E2E42');
  const TONE = { crit: C('#FF9BDC'), ser: C('#FFD95C'), warn: C('#A99CFF'), move: C('#7CFFD8'), surge: C('#C8FF4D'), stop: SUB, ok: SUB };
  const NAME = { crit: '품절', ser: '품절 임박', warn: '발주 필요', move: '입고 필요', surge: '판매 급증', stop: '판매 중지' };
  const won = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const cut = (t, len) => { t = String(t || ''); return t.length > len ? t.slice(0, len - 1) + '…' : t; };

  const w = new ListWidget();
  try { w.url = URLScheme.forRunningScript(); } catch (e) {}
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  const text = (parent, str, font, color, limit) => {
    const t = parent.addText(String(str)); t.font = font; if (color) t.textColor = color; t.lineLimit = limit || 1; return t;
  };
  const when = m.fetchedAt ? m.fetchedAt.slice(5).replace('-', '/') : '';
  const label = m.fetchedAt ? '확인할 상품' : '재고 관제센터';
  const headline = !m.fetchedAt ? '불러오기 전' : n ? n + '개' : '이상 없음';
  const top = m.alerts[0];
  const what = top ? (top.st === 'crit' ? '품절' : NAME[top.st] + ' ' + top.fig) : '';
  // 가장 급한 일 한 줄 (상품 이름은 아래 목록에 나오므로 여기서는 뺀다)
  const status = !m.fetchedAt ? ['눌러서 재고 불러오기', SUB]
    : top ? [what, TONE[top.st]]
    : ['재고가 넉넉해요', C('#7CFFD8')];

  // 잠금 화면용
  if (family === 'accessoryInline') { text(w, m.fetchedAt ? '재고 확인 ' + n + '개' : '재고 불러오기', Font.systemFont(12)); return w; }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    text(w, '재고', Font.systemFont(9)).centerAlignText();
    const t = text(w, m.fetchedAt ? String(n) : '-', Font.boldSystemFont(16)); t.centerAlignText();
    return w;
  }
  if (family === 'accessoryRectangular') {
    text(w, label, Font.systemFont(11));
    const t = text(w, headline, Font.boldSystemFont(17)); t.minimumScaleFactor = 0.6;
    text(w, status[0], Font.systemFont(11));
    return w;
  }

  w.backgroundColor = C('#000000');
  // 매눈: 위젯은 움직일 수 없어서, 새로 고쳐질 때마다 자리를 조금씩 옮긴다
  const eyesRow = (parent, width, maxDrift) => {
    const r = parent.addStack(); r.layoutHorizontally(); r.centerAlignContent();
    const drift = [0, 0.5, 1, 0.5][Math.floor(Date.now() / (30 * 60 * 1000)) % 4] * maxDrift;
    if (drift) r.addSpacer(drift);
    try {
      const im = r.addImage(Image.fromData(Data.fromBase64String(EYE_PNG[m.mood])));
      im.imageSize = new Size(width, Math.round(width * 56 / 120));
    } catch (e) { text(r, '매눈', Font.boldSystemFont(11), SUB); }
    r.addSpacer();
    return r;
  };
  const head = (parent, big) => {
    text(parent, label, Font.semiboldSystemFont(11), SUB);
    parent.addSpacer(1);
    const t = text(parent, headline, Font.heavySystemFont(big), INK); t.minimumScaleFactor = 0.5;
  };
  const line = (parent, size) => { const t = text(parent, status[0], Font.boldSystemFont(size), status[1]); t.minimumScaleFactor = 0.7; return t; };
  const row = (parent, r, size, len) => {
    const x = parent.addStack(); x.layoutHorizontally(); x.centerAlignContent(); x.spacing = 8;
    const dot = x.addStack(); dot.size = new Size(11, 11); dot.cornerRadius = 4; dot.backgroundColor = r.st === 'ok' ? TRACK : TONE[r.st];
    text(x, cut(r.opt || r.name, len), Font.semiboldSystemFont(size), INK);
    x.addSpacer();
    text(x, r.fig, Font.boldSystemFont(size), r.st === 'ok' ? SUB : TONE[r.st]);
  };
  // 품절 · 임박 · 급증 · 발주 네 칸
  const counts = (parent, size) => {
    const x = parent.addStack(); x.layoutHorizontally(); x.spacing = 6;
    [['품절', s.outOfStock, 'crit'], ['임박', s.almostOut, 'ser'], ['급증', s.surge, 'surge'], ['발주', s.orderNeeded, 'warn']].forEach(c => {
      const cell = x.addStack(); cell.layoutVertically(); cell.setPadding(7, 9, 7, 9); cell.cornerRadius = 12; cell.backgroundColor = C('#14141F');
      text(cell, String(c[1] || 0), Font.heavySystemFont(size), c[1] ? TONE[c[2]] : SUB);
      text(cell, c[0], Font.semiboldSystemFont(10), SUB);
      cell.addSpacer(0);
      x.addSpacer();
    });
  };

  // 작은 위젯: 매눈 · 확인할 상품 수 · 가장 급한 한 줄
  if (family === 'small') {
    w.setPadding(13, 14, 13, 14);
    eyesRow(w, 104, 16);
    w.addSpacer();
    head(w, 22);
    w.addSpacer(6);
    line(w, 12);
    return w;
  }

  // 큰 위젯: 매눈 · 숫자 · 네 칸 · 목록
  if (family === 'large' || family === 'extraLarge') {
    w.setPadding(16, 16, 15, 16);
    const h = w.addStack(); h.layoutHorizontally(); h.topAlignContent();
    const l = h.addStack(); l.layoutVertically();
    head(l, 28);
    l.addSpacer(3);
    line(l, 13);
    h.addSpacer();
    const e = h.addStack(); e.layoutVertically(); e.size = new Size(124, 58);
    eyesRow(e, 112, 10);
    w.addSpacer(12);
    if (m.fetchedAt) counts(w, 17);
    w.addSpacer(12);
    const max = family === 'extraLarge' ? 10 : 6;
    if (!m.list.length && m.fetchedAt) text(w, '판매 중인 상품이 없어요', Font.systemFont(13), SUB);
    m.list.slice(0, max).forEach((r, i) => { if (i) w.addSpacer(8); row(w, r, 13, 17); });
    w.addSpacer();
    text(w, when ? '마지막 불러오기 ' + when + ' · 재고 ' + won(m.units) + '개' : '아직 불러온 적 없어요', Font.systemFont(11), SUB);
    return w;
  }

  // 중간 위젯: 왼쪽 매눈·숫자, 오른쪽 급한 순서 3개
  w.setPadding(14, 16, 14, 16);
  const h = w.addStack(); h.layoutHorizontally();
  const l = h.addStack(); l.layoutVertically();
  if (m.list.length) l.size = new Size(132, 0);
  eyesRow(l, 100, 14);
  l.addSpacer();
  head(l, 24);
  l.addSpacer(2);
  text(l, !m.fetchedAt ? '눌러서 쿠팡 윙 재고를 불러와 주세요' : m.list.length ? when + ' 기준' : '판매 중인 상품이 없어요', Font.systemFont(11), SUB);
  if (m.list.length) {
    h.addSpacer(14);
    const r2 = h.addStack(); r2.layoutVertically();
    text(r2, n ? '급한 순서' : '쿠팡 재고 남은 날', Font.semiboldSystemFont(11), SUB);
    r2.addSpacer(7);
    m.list.slice(0, 4).forEach((r, i) => { if (i) r2.addSpacer(7); row(r2, r, 12, 9); });
    r2.addSpacer();
  }
  return w;
}
