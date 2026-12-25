// 시험용 가짜 바탕: 피클이 만든 스크립트의 1~3번 '모양'(함수 이름·주고받는 값)만 흉내 낸 것입니다.
// 자료는 모두 지어낸 것이고, 진짜 스크립트는 공개 저장소에 두지 않습니다.
// 진짜 스크립트로 시험하려면:  PICKLE=<진짜 스크립트 경로> node test/run.js

const WING_LIST_URL = 'https://wing.coupang.com/fake/inventory/list';
const STORE_FILE = 'inventory_center_store.json';
const fm = FileManager.local();
const STORE_PATH = fm.joinPath(fm.documentsDirectory(), STORE_FILE);

/* ============================================================
   1. 추적 상품 (지어낸 자료)
   ============================================================ */
const TRACKED = [
  { sku: '90000001', optId: '80000001', name: '포근 쿠션커버', opt: '아이보리 2개', cost: 3000, lead: 21, wh: 120 },
  { sku: '90000002', optId: '80000002', name: '포근 쿠션커버', opt: '그레이 2개', cost: 3000, lead: 21, wh: 0 },
  { sku: '90000003', optId: '80000003', name: '말랑 방석', opt: '베이지 1개', cost: 5200, lead: 14, wh: 40 },
  { sku: '90000004', optId: '80000004', name: '원목 선반', opt: '내추럴 1개', cost: 9800, lead: 30, wh: 0 },
];

/* ============================================================
   2. 저장
   ============================================================ */
function defaultSettings() {
  const o = {};
  TRACKED.forEach(t => { o[t.sku] = { wh: t.wh, lead: t.lead, cost: t.cost }; });
  return o;
}
function loadStore() {
  const empty = () => ({ fetchedAt: null, items: [], settings: defaultSettings() });
  if (!fm.fileExists(STORE_PATH)) return empty();
  try {
    const s = JSON.parse(fm.readString(STORE_PATH));
    s.items = s.items || [];
    s.fetchedAt = s.fetchedAt || null;
    s.settings = Object.assign(defaultSettings(), s.settings || {});
    return s;
  } catch (e) { return empty(); }
}
function saveStore(s) { fm.writeString(STORE_PATH, JSON.stringify(s)); }

/* ============================================================
   3. 쿠팡 윙 불러오기 (흉내)
   ============================================================ */
const SEARCH_JS = '/* 시험에서는 가짜 화면이 대신 대답합니다 */';

function sleep(ms) {
  return new Promise(resolve => {
    const t = new Timer();
    t.timeInterval = ms;
    t.schedule(() => resolve());
  });
}

async function trySearch(wv) {
  try { return JSON.parse(await wv.evaluateJavaScript(SEARCH_JS, true)); } catch (e) { return { ok: false, error: String(e) }; }
}

async function fetchFromWing() {
  const wv = new WebView();
  try { await wv.loadURL(WING_LIST_URL); } catch (e) { return { ok: false, error: '쿠팡 윙에 연결하지 못했어요: ' + String(e) }; }
  const out = await trySearch(wv);
  if (out.ok) return out;

  let closed = false;
  const presented = wv.present(true).then(() => { closed = true; });
  let done = null;
  for (let i = 0; i < 120; i++) {
    await sleep(2000);
    if (closed) break;
    const o = await trySearch(wv);
    if (o.ok) { done = o; break; }
  }
  if (!closed) await presented;
  return done || { ok: false, needLogin: true, error: '로그인이 끝나지 않았어요.' };
}

function nowStr() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

async function doRefresh() {
  const res = await fetchFromWing();
  if (!res.ok) return { ok: false, error: res.needLogin ? '로그인이 안 된 것 같아요. 다시 시도해 주세요.' : (res.error || '알 수 없는 오류') };
  const store = loadStore();
  store.items = res.items;
  res.items.forEach(it => { if (it.sku && it.grade === 'NEW' && !store.settings[it.sku]) store.settings[it.sku] = { wh: 0, lead: 14, cost: 0 }; });
  store.fetchedAt = nowStr();
  saveStore(store);
  return { ok: true, count: res.items.length };
}

/* ============================================================
   3-1. 알림 계산 (흉내: 돌려주는 모양만 같습니다)
   ============================================================ */
function computeView(store) {
  const bySku = {};
  store.items.forEach(it => { if (it.sku) bySku[it.sku] = it; });
  const row = (sku, optId, name, opt, it) => {
    const st = store.settings[sku] || { wh: 0, lead: 14, cost: 0 };
    const stock = it ? it.stock : 0, inbound = it ? it.inbound : 0, wh = st.wh || 0;
    const q7 = it ? it.q7 : 0, q30 = it ? it.q30 : 0, vel = Math.max(q7 / 7, q30 / 30), total = stock + inbound + wh;
    const doc = it ? it.doc : null, flags = [];
    if (it) {
      if (stock <= 0) flags.push('품절');
      if (doc != null && doc <= 14 && stock > 0) flags.push('품절임박');
      if (q7 >= 3 && (q30 === 0 || (q7 / 7) / (q30 / 30) >= 1.4)) flags.push('급증');
      if (vel > 0 && total / vel <= st.lead + 7) flags.push('발주필요');
      if (vel > 0 && (stock + inbound) / vel <= 14 && wh > 0) flags.push('입고필요');
      if (it.suspended) flags.push('판매중지');
    }
    return { sku, optId, name, opt, stock, inbound, wh, total, q7, q30, rev7: it ? it.rev7 : 0, rev30: it ? it.rev30 : 0, doc, vel, cost: st.cost, lead: st.lead, flags, found: !!it, raw: it };
  };
  const tracked = {};
  const rows = TRACKED.map(t => { tracked[t.sku] = true; return row(t.sku, t.optId, t.name, t.opt, bySku[t.sku] || null); });
  store.items.forEach(it => { if (it.sku && it.grade === 'NEW' && !tracked[it.sku]) rows.push(row(it.sku, it.optId, it.name || '', it.opt || '', it)); });
  const allNew = store.items.filter(x => x.grade === 'NEW');
  return {
    rows,
    summary: {
      totalItems: store.items.length,
      outOfStock: allNew.filter(x => x.stock <= 0).length,
      almostOut: allNew.filter(x => x.doc != null && x.doc <= 14 && x.stock > 0).length,
      surge: rows.filter(r => r.flags.indexOf('급증') >= 0).length,
      orderNeeded: rows.filter(r => r.flags.indexOf('발주필요') >= 0).length,
    },
  };
}

/* ============================================================
   4. UI (임시) — 이 부분이 center/section4.js 로 바뀝니다
   ============================================================ */
function buildTable() { return null; }
async function runApp() {}
function buildWidget() { return new ListWidget(); }

/* ============================================================
   실행 진입점
   ============================================================ */
(async () => {
  if (config.runsInWidget) {
    const w = buildWidget(loadStore());
    Script.setWidget(w);
    Script.complete();
    return;
  }
  if (config.runsInApp) {
    await runApp();
  }
  Script.complete();
})();
