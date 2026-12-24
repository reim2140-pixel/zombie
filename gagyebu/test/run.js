// 사용: node build.js && node test/run.js
// (계좌 번호는 시험용 가짜 숫자입니다: 1234 = 개인, 5678 = 사업)
const fs = require("fs")
const os = require("os")
const path = require("path")
const { load, run, CODE_PATH } = require("./mock")

let pass = 0, fail = 0
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (ok) pass++
  else { fail++; console.log("FAIL", name, "\n   got :", JSON.stringify(got), "\n   want:", JSON.stringify(want)) }
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "gagyebu-"))
const DAY = 86400000

async function main() {
  const { api, env: env0 } = await load({ dir: tmp() })
  api.Store.init()
  const P = (s) => { const r = api.parseNotice(s); return r.ok ? [r.kind, r.amt, r.merchant, r.src] : ["x", r.why] }
  const A = (s) => api.parseNotice(s).acct

  // ----- 알림 글자 읽기 -----
  eq("kb card", P("출금 8,500원 · 잔액 31,500원\n체크카드(1234) | 스타벅스강남점"), ["pay", 8500, "스타벅스강남점", "카카오뱅크"])
  eq("kb card title", P("체크카드 결제 18,500원\n체크카드(1234) | 배달의민족"), ["pay", 18500, "배달의민족", "카카오뱅크"])
  eq("kb out", P("출금 30,000원\n입출금통장(1234) → 김철수\n잔액 120,000원"), ["out", 30000, "김철수", "카카오뱅크"])
  eq("kb in", P("입금 50,000원\n홍길동 → 입출금통장(1234)"), ["in", 50000, "홍길동", "카카오뱅크"])
  eq("kb charge", P("출금 10,000원\n입출금통장(1234) → 카카오페이"), ["out", 10000, "카카오페이", "카카오뱅크"])
  eq("kb cancel", P("결제 취소 18,500원\n체크카드(1234) | 배달의민족"), ["cancel", 18500, "배달의민족", "카카오뱅크"])
  eq("nh sms style", P("NH카드1*2*승인 홍*동 12,300원 일시불 12/24 12:34 스타벅스 총누적123,456원"), ["pay", 12300, "스타벅스", "농협"])
  eq("nh push style", P("NH pay\n[NH카드] 승인 4,500원 일시불 메가커피 역삼점"), ["pay", 4500, "메가커피 역삼점", "농협"])
  eq("nh push style2", P("카드승인 알림\n농협카드 승인 23,000원 12/24 19:02 교촌치킨 누적 345,000원"), ["pay", 23000, "교촌치킨", "농협"])
  eq("kpay", P("결제 완료\n배달의민족에서 18,500원 결제했어요"), ["pay", 18500, "배달의민족", "기타"])
  eq("kpay2", P("카카오페이\n쿠팡에서 32,900원을 결제했어요."), ["pay", 32900, "쿠팡", "카카오페이"])
  eq("kpay2 detail", P("카카오페이\n쿠팡에서 32,900원 결제 완료"), ["pay", 32900, "쿠팡", "카카오페이"])
  eq("biz out", P("출금 1,850,000원\n개인사업자통장(5678) → 1688구매대행"), ["out", 1850000, "1688구매대행", "카카오뱅크"])
  eq("biz in", P("입금 3,420,000원\n쿠팡 → 개인사업자통장(5678)\n잔액 5,000,000원"), ["in", 3420000, "쿠팡", "카카오뱅크"])
  // 겉보기엔 같지만 자모가 풀려서(NFD) 오거나, 안 보이는 글자·특수 공백이 섞여 와도 똑같이 읽어야 합니다
  const KB_OUT = "출금 10,000원\n개인사업자통장(5678) → 김하늘"
  eq("decomposed hangul", P(KB_OUT.normalize("NFD")), ["out", 10000, "김하늘", "카카오뱅크"])
  eq("invisible chars and odd spaces", P("\uFEFF출\u200B금\u00A010,000원\n개인사업자통장(5678)\u2009→\u3000김하늘"), ["out", 10000, "김하늘", "카카오뱅크"])
  eq("tidy keeps normal text", api.tidy(" 출금 10,000원\r\n가게 "), "출금 10,000원\n가게")
  eq("ad", P("(광고) 지금 결제하면 5,000원 캐시백"), ["x", "거래 알림 아님"])
  eq("otp", P("인증번호 [123456] 을 입력해 주세요"), ["x", "거래 알림 아님"])
  eq("no amount", P("카드 결제가 승인되었습니다"), ["x", "금액 없음"])
  eq("no keyword", P("이번 주 5,000원 쿠폰이 도착했어요"), ["x", "거래 단어 없음"])
  eq("scheduled", P("내일 카드대금 결제 예정 금액은 350,000원입니다"), ["x", "거래 알림 아님"])
  // 계좌 구분: 끝 4자리가 있으면 그 숫자, 없으면 은행 이름
  eq("acct digits", [A("체크카드 결제 18,500원\n체크카드(1234) | 배달의민족"), A("입금 3,420,000원\n쿠팡 → 개인사업자통장(5678)"), A("출금 5,000원 계좌 ****5678 편의점")], ["1234", "5678", "5678"])
  eq("acct by name", [A("NH pay\n[NH카드] 승인 4,500원 일시불 메가커피 역삼점"), A("카카오페이\n쿠팡에서 32,900원 결제 완료")], ["농협", "카카오페이"])

  // ----- 기록 / 자동 분류 / 배우기 -----
  const d = api.defaultData()
  let t0 = new Date(2026, 11, 24, 12, 0, 0).getTime()
  let r = api.ingest(d, "체크카드 결제 18,500원\n체크카드(1234) | 배달의민족", t0)
  eq("auto cat", [r.tx.cat, r.ask, d.tx.length, r.tx.acct], ["식비", false, 1, "1234"])
  eq("acct registered", d.accts.map((a) => [a.k, a.name, a.biz]), [["1234", "카카오뱅크 1234", false]])
  r = api.ingest(d, "체크카드 결제 18,500원\n체크카드(1234) | 배달의민족", t0 + 5000)
  eq("dup ignored", [d.tx.length, /중복/.test(r.msg), r.tx], [1, true, null])
  r = api.ingest(d, "출금 7,000원\n체크카드(1234) | 동네이름모를가게", t0 + 600000)
  eq("unknown asks", [r.tx.cat, r.ask], ["", true])
  api.learn(d, "동네이름모를가게", "데이트")
  eq("learned applied to old", d.tx[1].cat, "데이트")
  r = api.ingest(d, "출금 9,000원\n체크카드(1234) | 동네이름모를가게", t0 + 1200000)
  eq("learned applied to new", [r.tx.cat, r.ask], ["데이트", false])
  r = api.ingest(d, "출금 10,000원\n입출금통장(1234) → 카카오페이", t0 + 1300000)
  eq("self transfer excluded", [r.tx.cat, api.isSpend(r.tx)], [api.EXCLUDE, false])
  r = api.ingest(d, "입금 50,000원\n홍길동 → 입출금통장(1234)", t0 + 1400000)
  eq("income not spend", [r.tx.kind, api.isSpend(r.tx), api.isIn(r.tx), r.ask], ["in", false, true, false])
  r = api.ingest(d, "출금 500,000원\n입출금통장(1234) → 월세", t0 + 1500000)
  eq("rent -> 주거", r.tx.cat, "주거")
  // 카드 알림(가게 이름이 '카카오페이') + 카카오페이 알림(진짜 가게) → 한 건으로
  r = api.ingest(d, "[NH카드] 승인 21,000원 일시불 카카오페이", t0 + 2000000)
  const n1 = d.tx.length
  r = api.ingest(d, "카카오페이\n교촌치킨에서 21,000원 결제 완료", t0 + 2030000)
  eq("twin merged", [d.tx.length, d.tx[n1 - 1].m, d.tx[n1 - 1].cat], [n1, "교촌치킨", "식비"])
  r = api.ingest(d, "결제 취소 18,500원\n체크카드(1234) | 배달의민족", t0 + 3000000)
  eq("cancel marks", [!!d.tx[0].cx, api.isSpend(d.tx[0])], [true, false])
  eq("log kept", d.log.length > 5 && d.log.length <= 40, true)

  // ----- 사업 계좌 -----
  const b = api.defaultData()
  eq("addacct", await api.handleUI(b, { type: "addacct", k: "5678", biz: true }), "사업 계좌 5678를 사업 계좌로 등록했어요")
  eq("addacct bad", await api.handleUI(b, { type: "addacct", k: "56", biz: true }), "끝 4자리 숫자를 입력해 주세요")
  r = api.ingest(b, "출금 1,850,000원\n개인사업자통장(5678) → 1688구매대행", t0)
  const buy = r.tx
  eq("biz buy", [buy.biz, buy.cat, r.ask, api.isSpend(buy), api.isOut(buy), r.msg], [1, "매입", false, false, true, "[사업] 기록: 1688구매대행 1,850,000원 (매입)"])
  eq("biz acct renamed", b.accts.map((a) => [a.k, a.name, a.biz]), [["5678", "사업 카카오뱅크 5678", true]])
  eq("biz buy tip", api.insight(b, buy, t0).text, "무엇을 몇 개 샀는지 적어주세요")
  eq("setitems", await api.handleUI(b, { type: "setitems", id: buy.id, items: [{ n: " 실리콘 주걱 ", q: "500", a: 1250000 }, { n: "미니 가습기", q: 200, a: 600000 }, { n: "", q: 3 }] }), "품목을 적었어요")
  eq("items saved", buy.items, [{ n: "실리콘 주걱", q: 500, a: 1250000 }, { n: "미니 가습기", q: 200, a: 600000 }])
  r = api.ingest(b, "입금 3,420,000원\n쿠팡 → 개인사업자통장(5678)\n잔액 5,000,000원", t0 + 60000)
  eq("biz settlement", [r.tx.biz, r.tx.kind, r.tx.cat, r.ask, api.isIn(r.tx)], [1, "in", "정산", false, true])
  r = api.ingest(b, "출금 12,000원\n개인사업자통장(5678) → 이서준", t0 + 120000)
  eq("biz unknown asks", [r.tx.cat, r.ask, api.insight(b, r.tx, t0).text], ["", true, "어떤 돈인지 골라주세요"])
  eq("biz setcat", await api.handleUI(b, { type: "setcat", id: r.tx.id, cat: "페이백" }), "이서준 → 페이백")
  r = api.ingest(b, "출금 15,000원\n개인사업자통장(5678) → 이서준", t0 + 180000)
  eq("biz learned", [r.tx.cat, b.brules["out:이서준"], Object.keys(b.rules).length], ["페이백", "페이백", 0])
  r = api.ingest(b, "체크카드 결제 9,000원\n체크카드(1234) | 김밥천국", t0 + 240000)
  eq("personal stays personal", [r.tx.biz, r.tx.cat, api.isSpend(r.tx)], [undefined, "식비", true])
  eq("personal total excludes biz", api.insight(b, r.tx, t0 + 240000).text, "오늘 1건, 9,000원 썼어요")
  eq("biz tip", api.insight(b, buy, t0 + 240000).text, "이번 달 사업으로 나간 돈 1,877,000원이에요")
  const csv = api.toCSV(b, "buy").split("\n")
  eq("buy ledger csv", csv, ["날짜,받는 곳,품목,수량,금액,개당,메모", '2026-12-24,"1688구매대행","실리콘 주걱",500,1250000,2500,""', '2026-12-24,"1688구매대행","미니 가습기",200,600000,3000,""'])
  eq("csv split", [api.toCSV(b, "biz").split("\n").length, api.toCSV(b, "personal").split("\n").length], [5, 2])
  // 계좌를 개인 ↔ 사업으로 바꾸면 그 계좌 내역이 통째로 옮겨 갑니다
  eq("setacct to biz", await api.handleUI(b, { type: "setacct", k: "1234", biz: true }), "카카오뱅크 1234 → 사업 계좌")
  eq("moved to biz", [r.tx.biz, r.tx.cat, api.isSpend(r.tx)], [1, "", false])
  await api.handleUI(b, { type: "setacct", k: "1234", biz: false })
  eq("moved back", [r.tx.biz, r.tx.cat, api.isSpend(r.tx)], [undefined, "식비", true])
  eq("delacct blocked", await api.handleUI(b, { type: "delacct", k: "1234" }), "내역이 있는 계좌는 지울 수 없어요")
  eq("biz lines", api.maenunLines(b, t0 + 300000, true).map((x) => x.text).slice(0, 2), ["이번 달 1,543,000원 남았어요", "들어온 돈 3,420,000원, 나간 돈 1,877,000원"])

  // ----- 사업 자금: 시작 금액에서 늘고 줄기 -----
  const tb = Date.now() - 3600000 // (잔액 맞춤은 지금 시각으로 기록되므로, 이 묶음은 한 시간 전부터 시작)
  eq("balance read", [api.parseNotice("출금 8,500원 · 잔액 31,500원\n체크카드(1234) | 스타벅스강남점").bal, api.parseNotice("체크카드 결제 18,500원\n체크카드(1234) | 배달의민족").bal], [31500, undefined])
  const m = api.defaultData()
  await api.handleUI(m, { type: "addacct", k: "5678", biz: true })
  api.ingest(m, "출금 99,000원\n개인사업자통장(5678) → 예전거래", tb - DAY)
  eq("no start yet", [api.bizMoney(m).set, api.maenunLines(m, tb, true).some((x) => x.text === "설정에서 사업 자금 시작 금액을 적어주세요")], [false, true])
  eq("bizstart", await api.handleUI(m, { type: "bizstart", start: "30,000,000", ts: tb }), "사업 자금을 30,000,000원에서 시작해요")
  eq("starts at start", [api.bizMoney(m).now, api.bizMoney(m).diff, api.bizMoney(m).pts.length], [30000000, 0, 1])
  r = api.ingest(m, "출금 1,850,000원\n개인사업자통장(5678) → 1688구매대행", tb + 60000)
  eq("buy lowers funds", [api.bizMoney(m).now, api.insight(m, r.tx, tb + 60000)], [28150000, { text: "사업 자금 28,150,000원 남았어요", mood: "watch" }])
  eq("below start line", api.maenunLines(m, tb + 60000, true)[0], { text: "시작보다 1,850,000원 줄었어요", mood: "watch" })
  r = api.ingest(m, "입금 3,420,000원\n쿠팡 → 개인사업자통장(5678)", tb + 120000)
  eq("settlement raises funds", [api.bizMoney(m).now, api.bizMoney(m).diff, api.insight(m, r.tx, tb + 120000)], [31570000, 1570000, { text: "사업 자금이 31,570,000원으로 늘었어요", mood: "pleased" }])
  eq("above start line", api.maenunLines(m, tb + 120000, true)[0], { text: "시작보다 1,570,000원 불었어요", mood: "pleased" })
  // 알림에 잔액이 있으면 그 숫자를 따라갑니다 (놓친 알림이 있어도 실제 통장과 맞게)
  r = api.ingest(m, "출금 185,000원 · 잔액 31,300,000원\n개인사업자통장(5678) → 쿠팡광고", tb + 180000)
  eq("follows balance in notice", [r.tx.bal, api.bizMoney(m).now, api.bizMoney(m).pts.map((x) => x.v)], [31300000, 31300000, [30000000, 28150000, 31570000, 31300000]])
  eq("bizsync", [await api.handleUI(m, { type: "bizsync", bal: "31,250,000" }), api.bizMoney(m).now, m.tx[m.tx.length - 1].cat, m.tx[m.tx.length - 1].kind], ["사업 자금을 31,250,000원으로 맞췄어요", 31250000, api.EXCLUDE, "out"])
  eq("bizsync same", await api.handleUI(m, { type: "bizsync", bal: 31250000 }), "이미 맞아요")
  r = api.ingest(m, "출금 50,000원\n개인사업자통장(5678) → 잘못보낸돈", tb + 240000)
  api.ingest(m, "결제 취소 50,000원\n개인사업자통장(5678) → 잘못보낸돈", tb + 300000)
  eq("cancelled not counted", [!!r.tx.cx, api.bizMoney(m).now], [true, 31250000])
  eq("viewState money", api.viewState(m).money.now, 31250000)

  // ----- 못 읽고 넘긴 알림을 고친 규칙으로 다시 읽기 -----
  const z = api.defaultData()
  await api.handleUI(z, { type: "addacct", k: "5678", biz: true })
  await api.handleUI(z, { type: "bizstart", start: "30,000,000", ts: tb })
  api.ingest(z, "입금 10,000원\n김하늘(하늘상회) → 입출금통장(1234)", tb + 60000)
  z.log.unshift({ ts: tb + 61000, raw: (KB_OUT + "\n" + KB_OUT).normalize("NFD"), r: "무시: 거래 단어 없음" })   // 예전 버전이 놓친 알림
  z.log.unshift({ ts: tb + 62000, raw: "(광고) 5,000원 캐시백 결제", r: "무시: 거래 알림 아님" })
  r = api.ingest(z, KB_OUT.normalize("NFD"), tb + 120000)
  eq("decomposed alert recorded", [r.msg, z.log[0].fix, z.log[0].raw], ["[사업] 기록: 김하늘 10,000원 (미분류)", 1, KB_OUT])
  eq("reread recovers the missed one", [api.reread(z), api.bizMoney(z).now], [1, 29980000])
  eq("reread keeps its place and time", [z.log.map((l) => l.r.slice(0, 9)), z.tx.filter((t) => t.biz).map((t) => t.ts - tb).sort((x, y) => x - y)], [["[사업] 기록: ", "무시: 거래 알림", "다시 읽음 · [", "입금 기록: 김하"], [61000, 120000]])
  eq("reread only once", [api.reread(z), z.tx.length], [0, 3])

  // ----- 사업 계좌 끝자리를 잘못 등록했다가 바로잡기 (숫자는 가짜) -----
  const w = api.defaultData()
  await api.handleUI(w, { type: "addacct", k: "8765", biz: true })                 // 잘못 적은 번호
  await api.handleUI(w, { type: "bizstart", start: "30,000,000", ts: tb })
  api.ingest(w, "출금 10,000원\n개인사업자통장(5678) → 김하늘", tb + 60000)        // 진짜 사업 계좌는 5678
  eq("wrong digits: money leaves a personal account", [w.accts.find((x) => x.k === "5678").biz, api.bizMoney(w).now], [false, 30000000])
  eq("fix: real account to biz", await api.handleUI(w, { type: "setacct", k: "5678", biz: true }), "카카오뱅크 5678 → 사업 계좌")
  eq("fix: earlier payment now counts", api.bizMoney(w).now, 29990000)
  eq("fix: account with history stays", await api.handleUI(w, { type: "delacct", k: "5678" }), "내역이 있는 계좌는 지울 수 없어요")
  eq("fix: wrong one removed", [await api.handleUI(w, { type: "delacct", k: "8765" }), w.accts.map((x) => x.k)], ["지웠어요", ["5678"]])
  eq("viewState tells which accounts are empty", api.viewState(m).accts.every((x) => x.n > 0 || x.k === "직접"), true)

  // ----- 예산 / 매눈 한마디 -----
  const g = api.defaultData()
  for (let i = 0; i < 9; i++) api.ingest(g, "체크카드 결제 " + (15000 + i) + "원\n체크카드(1234) | 배달의민족", t0 - (i + 1) * DAY)
  r = api.ingest(g, "체크카드 결제 18,500원\n체크카드(1234) | 배달의민족", t0)
  eq("delivery count", api.insight(g, r.tx, t0), { text: "이번 달 배달 10번째예요", mood: "glare" })
  eq("budget save", [await api.handleUI(g, { type: "budget", total: "500,000", cats: { 식비: "100,000", 없는것: 5 } }), g.budget], ["예산을 저장했어요", { total: 500000, cats: { 식비: 100000 } }])
  eq("cat budget over", api.insight(g, r.tx, t0), { text: "식비 예산을 53,536원 넘었어요", mood: "glare" })
  g.budget.cats = { 식비: 180000 }
  eq("cat budget near", api.insight(g, r.tx, t0), { text: "식비 예산의 85%를 썼어요", mood: "glare" })
  g.budget = { total: 100000, cats: {} }
  eq("total budget over", api.insight(g, r.tx, t0).text, "이번 달 예산을 53,536원 넘었어요")
  g.budget = { total: 500000, cats: {} }
  r = api.ingest(g, "출금 7,000원\n체크카드(1234) | 처음가는가게", t0 + 60000)
  await api.handleUI(g, { type: "setcat", id: r.tx.id, cat: "문화", memo: "전시" })
  eq("budget left + memo", [api.insight(g, r.tx, t0 + 60000), r.tx.memo], [{ text: "이번 달 예산 339,464원 남았어요", mood: "pleased" }, "전시"])
  const lines = api.maenunLines(g, t0 + 60000, false).map((x) => x.text)
  eq("home lines", [lines[0], lines[1], lines[2]], ["오늘 2건, 25,500원 썼어요", "이번 달 예산 339,464원 남았어요", "오늘 20,100원 더 써도 돼요"])
  eq("empty lines", api.maenunLines(api.defaultData(), t0, false), [{ text: "오늘은 아직 안 썼어요", mood: "rest" }])

  // ----- 고정 지출 -----
  const f = api.defaultData()
  const at = (mo, day, h) => new Date(2026, mo, day, h || 10, 0, 0).getTime()
  api.ingest(f, "카카오페이\n넷플릭스에서 17,000원 결제 완료", at(9, 20))
  api.ingest(f, "카카오페이\n넷플릭스에서 17,000원 결제 완료", at(10, 20))
  api.ingest(f, "출금 500,000원\n입출금통장(1234) → 월세", at(9, 25))
  api.ingest(f, "출금 500,000원\n입출금통장(1234) → 월세", at(10, 25))
  for (const [mo, day] of [[9, 3], [9, 17], [10, 2], [10, 20], [11, 5]]) api.ingest(f, "체크카드 결제 4,500원\n체크카드(1234) | 스타벅스", at(mo, day))
  const now = at(11, 10)
  let fx = api.recurring(f, now)
  eq("recurring found", fx.map((x) => [x.m, x.amt, x.day, api.dayKey(x.next), x.paid, x.cat]), [["넷플릭스", 17000, 20, "2026-12-20", false, "구독"], ["월세", 500000, 25, "2026-12-25", false, "주거"]])
  env0.notifications.length = 0
  await api.scheduleReminders(f, now)
  const byId = (id) => env0.notifications.find((n) => n.identifier === id)
  eq("fixed reminder", [byId("gagyebu-fix-넷플릭스").title, byId("gagyebu-fix-넷플릭스").body, api.dayKey(byId("gagyebu-fix-넷플릭스").when), new Date(byId("gagyebu-fix-넷플릭스").when).getHours()], ["내일 나갈 돈", "넷플릭스 17,000원", "2026-12-19", 9])
  eq("weekly + monthly scheduled", [api.dayKey(byId("gagyebu-weekly").when), new Date(byId("gagyebu-weekly").when).getHours(), api.dayKey(byId("gagyebu-monthly").when), byId("gagyebu-monthly").title], ["2026-12-13", 20, "2027-01-01", "12월 가계부"])
  await api.handleUI(f, { type: "setopt", weekly: false, remind: false })
  eq("reminders off", [!!byId("gagyebu-weekly"), !!byId("gagyebu-fix-넷플릭스"), !!byId("gagyebu-monthly")], [false, false, true])
  const nf = f.tx.find((t) => t.m === "넷플릭스")
  await api.handleUI(f, { type: "save", tx: { id: nf.id, amt: nf.amt, m: nf.m, cat: nf.cat, kind: "pay", ts: nf.ts, fixed: "off" } })
  eq("fixed off by hand", api.recurring(f, now).map((x) => x.m), ["월세"])
  const sb = f.tx.find((t) => t.m === "스타벅스")
  await api.handleUI(f, { type: "save", tx: { id: sb.id, amt: sb.amt, m: sb.m, cat: sb.cat, kind: "pay", ts: sb.ts, fixed: "on" } })
  eq("fixed on by hand", api.recurring(f, now).map((x) => x.m).sort(), ["스타벅스", "월세"])
  api.ingest(f, "출금 500,000원\n입출금통장(1234) → 월세", at(11, 24))
  const rent = api.recurring(f, at(11, 26)).find((x) => x.m === "월세")
  eq("paid this month", [rent.paid, api.dayKey(rent.next)], [true, "2027-01-24"])

  // ----- 화면에서 오는 요청 -----
  const u = api.defaultData()
  eq("manual add", await api.handleUI(u, { type: "save", tx: { amt: "12,000", m: "현금 떡볶이", cat: "식비", kind: "pay", ts: t0, memo: "현금" } }), "추가했어요")
  eq("manual saved", [u.tx[0].amt, u.tx[0].m, u.tx[0].cat, u.tx[0].memo, u.tx[0].acct, u.rules["현금떡볶이"]], [12000, "현금 떡볶이", "식비", "현금", "직접", "식비"])
  eq("manual income", [await api.handleUI(u, { type: "save", tx: { amt: 2500000, m: "월급", kind: "in", ts: t0 } }), api.isIn(u.tx[1]), api.needsCat(u.tx[1])], ["추가했어요", true, false])
  eq("no amount", await api.handleUI(u, { type: "save", tx: { amt: "", m: "x" } }), "금액을 입력해 주세요")
  eq("addcat", [await api.handleUI(u, { type: "addcat", n: "반려동물", i: "paw", c: "orange" }), u.cats[u.cats.length - 1]], ["반려동물 카테고리를 추가했어요", { n: "반려동물", i: "paw", c: "orange" }])
  eq("addcat biz", [await api.handleUI(u, { type: "addcat", n: "샘플비", biz: true, io: "out" }), u.bcats[u.bcats.length - 1]], ["샘플비 카테고리를 추가했어요", { n: "샘플비", i: "tag", c: "gray", io: "out" }])
  u.budget.cats.식비 = 1000
  eq("delcat", [await api.handleUI(u, { type: "delcat", n: "식비" }), u.tx[0].cat, u.rules["현금떡볶이"], u.budget.cats], ["식비 카테고리를 지웠어요", "", undefined, {}])
  eq("delcat buy blocked", await api.handleUI(u, { type: "delcat", n: "매입", biz: true, io: "out" }), "매입은 지울 수 없어요")
  await api.handleUI(u, { type: "setopt", theme: "dark" })
  eq("theme", u.set.theme, "dark")
  const vs = api.viewState(u, { sheet: u.tx[0].id })
  eq("viewState", [vs.version, vs.tx.length, vs.sheet, typeof vs.tips[u.tx[0].id].text, Array.isArray(vs.lines.p), Array.isArray(vs.fixed), vs.set.theme, vs.buy], ["2.1.2", 2, u.tx[0].id, "string", true, true, "dark", "매입"])
  // 백업: 복사 → 되돌리기
  await api.handleUI(u, { type: "copybackup" })
  const backup = env0.pasteboard
  await api.handleUI(u, { type: "del", id: u.tx[0].id })
  eq("deleted", u.tx.length, 1)
  eq("restore", [await api.handleUI(u, { type: "restore", text: backup }), u.tx.length], ["되돌렸어요 (내역 2건)", 2])
  eq("restore bad", await api.handleUI(u, { type: "restore", text: "{oops" }), "백업 내용이 아니에요")
  // (이 파일의 시험 데이터들은 저장 폴더 하나를 같이 써서, 그날 첫 저장을 한 b 에 백업 기록이 남습니다)
  eq("daily snapshot", [api.Store.snaps().length, b.backupWhere, b.backupAt > 0], [1, "iCloud", true])
  eq("restore snapshot", /^되돌렸어요/.test(await api.handleUI(u, { type: "restoresnap", date: api.Store.snaps()[0] })), true)
  // 1.x 데이터에서 넘어오기
  const old = api.migrate({ v: 1, tx: [{ id: "a", ts: t0, amt: 1000, m: "스타벅스", cat: "카페", src: "카카오뱅크", kind: "pay" }], rules: {}, cats: [{ n: "식비", e: "🍚" }, { n: "생활", e: "🏠" }, { n: "반려동물", e: "🐶" }], bypass: { x: 1 }, held: {}, log: [] })
  eq("migrate", [old.v, old.cats, old.bypass, old.bcats.length, old.budget, old.set.theme], [2, [{ n: "식비", i: "bowl", c: "orange" }, { n: "생활", i: "cart", c: "mint" }, { n: "주거", i: "home", c: "cyan" }, { n: "반려동물", i: "tag", c: "gray" }], undefined, 7, { total: 0, cats: {} }, "auto"])

  // ----- 위젯 -----
  for (const fam of ["small", "medium", "large", "accessoryRectangular", "accessoryCircular", "accessoryInline"]) {
    let ok = true
    try { api.buildWidget(g, fam, t0 + 60000); api.buildWidget(api.defaultData(), fam, t0) } catch (e) { ok = String(e) }
    eq("widget " + fam, ok, true)
  }
  const texts = (n) => (n.type === "text" ? [n.text] : (n.children || []).flatMap(texts))
  const kinds = (n) => [n.type].concat((n.children || []).flatMap(kinds))
  const wm = api.buildWidget(g, "medium", t0 + 60000)
  // 매눈이 위젯의 주인공: 작은 위젯 폭의 대부분을 차지하는 큰 그림
  const eye = (w) => { const all = (n) => [n].concat((n.children || []).flatMap(all)); return all(w).find((n) => n.type === "image" && n.image && n.image.png !== undefined) }
  eq("widget eyes are big", [eye(api.buildWidget(g, "small", t0)).imageSize.width >= 100, eye(wm).imageSize.width >= 100, eye(api.buildWidget(g, "large", t0)).imageSize.width >= 120], [true, true, true])
  eq("widget medium words", ["오늘 쓴 돈", "25,500원", "어제보다 10,500원 더 썼어요", "32%", "남은 예산 339,464원"].map((x) => texts(wm).includes(x)).concat([kinds(wm).filter((k) => k === "image").length]), [true, true, true, true, true, 1])
  // 예산 고리는 그림으로 그려서 깔고, 이번 주는 막대 일곱 개
  const allN = (n) => [n].concat((n.children || []).flatMap(allN))
  const ring = allN(wm).find((n) => n.backgroundImage && n.backgroundImage.draw)
  eq("widget medium draws the budget ring", [!!ring, ring.backgroundImage.draw.ops.length > 20, ring.size.width], [true, true, 92])
  const bars = (w) => allN(w).filter((n) => n.type === "stack" && n.size && n.size.width !== 11 && n.size.height < 60 && n.cornerRadius && n.backgroundColor && !(n.children || []).length)
  const wsm = api.buildWidget(g, "small", t0 + 60000)
  eq("widget small: seven bars for the week, today is the tallest", [bars(wsm).length, Math.max(...bars(wsm).map((b) => b.size.height)) === bars(wsm)[3].size.height, !!bars(wsm)[3].backgroundGradient, bars(wsm)[4].size.height], [7, true, true, 4])
  const wl = api.buildWidget(g, "large", t0 + 60000)
  eq("widget large words", ["이번 달", "160,536원", "25,500원", "처음가는가게", "7,000", "목"].map((x) => texts(wl).includes(x)).concat([bars(wl).length]), [true, true, true, true, true, true, 7])
  // 예산을 넘으면 붉은 바탕과 경고 한 줄, 며칠째 안 쓰면 푸른 바탕과 며칠째인지
  // 위젯 배경은 따로 고르지 않으면 늘 새까맣고(글자는 밝은 색 고정), '기본'으로 바꾸면 휴대폰 모드를 따르며 상태에 따라 물듭니다
  const inks = (n) => allN(n).filter((x) => x.type === "text" && x.textColor).map((x) => x.textColor)
  eq("widget background is black unless set otherwise", [wm.backgroundColor.hex, wm.backgroundColor.dark, inks(wm).every((c) => c.dark === undefined), inks(wm).some((c) => c.hex === "#F5F5FA"), api.defaultData().set.wbg], ["#000000", undefined, true, true, "black"])
  const gOld = JSON.parse(JSON.stringify(g)); delete gOld.set.wbg
  eq("widget background: data from before this setting is black too", api.buildWidget(gOld, "small", t0).backgroundColor.hex, "#000000")
  const gAuto = JSON.parse(JSON.stringify(g)); gAuto.set.wbg = "auto"
  const wa = api.buildWidget(gAuto, "medium", t0 + 60000)
  eq("widget background 'auto' follows the phone", [wa.backgroundColor.hex, wa.backgroundColor.dark, inks(wa).some((c) => c.hex === "#100E1E" && c.dark === "#F5F5FA")], ["#FFFFFF", "#14141F", true])
  eq("widget background setting saved", [await api.handleUI(gAuto, { type: "setopt", wbg: "black" }), gAuto.set.wbg, await api.handleUI(gAuto, { type: "setopt", wbg: "pink" }), gAuto.set.wbg], ["", "black", "", "black"])
  gAuto.set.wbg = "auto"
  const gOver = JSON.parse(JSON.stringify(gAuto)); gOver.budget = { total: 100000, cats: {} }
  const wo = api.buildWidget(gOver, "small", t0 + 60000)
  eq("widget over budget", [texts(wo).includes("예산 60,536원 넘음"), wo.backgroundColor.hex, wo.backgroundColor.dark, bars(wo).length], [true, "#FFE9EF", "#2B121C", 0])
  const wq = api.buildWidget(gAuto, "small", t0 + 3 * DAY)
  const wom = api.buildWidget(gOver, "medium", t0 + 60000)
  eq("widget over budget, medium", ["예산을 60,536원 넘었어요", "161%", "한 달 예산 100,000원"].map((x) => texts(wom).includes(x)), [true, true, true])
  eq("widget quiet days", [api.quietDays(g, t0 + 3 * DAY), api.quietDays(g, t0 + 60000), texts(wq).includes("3일째 안 쓰는 중"), wq.backgroundColor.hex, api.buildWidget(g, "small", t0 + 3 * DAY).backgroundColor.hex], [3, 0, true, "#E4F8EF", "#000000"])
  const gUnc = JSON.parse(JSON.stringify(g)); api.ingest(gUnc, "출금 3,300원\n체크카드(1234) | 모르는곳", t0 + 120000)
  eq("widget asks to sort", texts(api.buildWidget(gUnc, "large", t0 + 180000)).includes("미분류 1건 · 눌러서 분류"), true)
  eq("widget without a budget shows the week", [texts(api.buildWidget(api.defaultData(), "medium", t0)).includes("이번 주"), bars(api.buildWidget(api.defaultData(), "medium", t0)).length], [true, 7])

  // ----- 오늘 더 써도 되는 돈 / 월말 예상 -----
  const pc = api.pace(g, t0 + 60000)
  eq("pace", [pc.used, pc.today, pc.yest, pc.total, pc.due, pc.daysLeft, pc.day, pc.left, pc.monthLeft, pc.forecast], [160536, 25500, 15000, 500000, 0, 8, 45600, 20100, 339464, 207000])
  // 곧 나갈 고정 지출은 미리 빼 두고, 월말 예상에는 더합니다
  const gf = JSON.parse(JSON.stringify(g))
  for (const mo of [9, 10]) api.ingest(gf, "출금 500,000원\n입출금통장(1234) → 월세집주인", new Date(2026, mo, 28, 9).getTime())
  const pf = api.pace(gf, t0 + 60000)
  eq("pace keeps fixed costs aside", [pf.due, pf.day, pf.left, pf.forecast], [500000, 0, -25500, 707000])
  eq("pace without a budget", [api.pace(api.defaultData(), t0).day, api.pace(api.defaultData(), t0).left, api.pace(api.defaultData(), t0).forecast], [0, 0, 0])

  // ----- 나눠 낸 돈 -----
  const sp = api.defaultData()
  const dinner = api.ingest(sp, "체크카드 결제 40,000원\n체크카드(1234) | 파스타 부오노", t0).tx
  await api.handleUI(sp, { type: "setcat", id: dinner.id, cat: "데이트" })
  eq("split", [await api.handleUI(sp, { type: "split", id: dinner.id, back: "20,000" }), dinner.back, api.net(dinner), api.pace(sp, t0 + 1000).used, api.sumAmt(api.spendOnDay(sp, "2026-12-24"))], ["내 몫 20,000원만 지출로 잡았어요", 20000, 20000, 20000, 20000])
  eq("split cannot exceed the payment", [await api.handleUI(sp, { type: "split", id: dinner.id, back: 999999 }), dinner.back, api.net(dinner)], ["내 몫 0원만 지출로 잡았어요", 40000, 0])
  eq("split cleared", [await api.handleUI(sp, { type: "split", id: dinner.id, back: 0 }), dinner.back, api.net(dinner)], ["나눠 낸 표시를 지웠어요", undefined, 40000])
  // 친구가 보낸 돈을 그 결제에 이으면: 지출이 줄고, 그 입금은 수입에서 빠집니다
  const friend = api.ingest(sp, "입금 20,000원\n김하늘 → 입출금통장(1234)", t0 + 3600000).tx
  eq("link income to a payment", [await api.handleUI(sp, { type: "linkin", id: friend.id, to: dinner.id }), dinner.back, dinner.backIn, friend.cat, friend.for, api.isIn(friend), api.viewState(sp).tx.find((x) => x.id === dinner.id).back], ["파스타 부오노 지출에서 20,000원을 뺐어요", 20000, 20000, api.EXCLUDE, dinner.id, false, 20000])
  await api.handleUI(sp, { type: "setcat", id: friend.id, cat: "" })
  eq("unlink when the income is put back", [dinner.back, dinner.backIn, friend.for, api.isIn(friend)], [undefined, undefined, undefined, true])
  await api.handleUI(sp, { type: "linkin", id: friend.id, to: dinner.id })
  await api.handleUI(sp, { type: "del", id: friend.id })
  eq("unlink when the income is deleted", [dinner.back, sp.tx.length], [undefined, 1])
  await api.handleUI(sp, { type: "save", tx: { id: dinner.id, amt: 40000, m: "파스타 부오노", cat: "데이트", kind: "pay", biz: false, ts: t0, memo: "", items: [], back: 10000, inst: 3 } })
  eq("edit saves split and instalments", [dinner.back, dinner.inst, api.toCSV(sp, "personal").split("\n")[0].endsWith("메모,돌려받음,할부"), api.toCSV(sp, "personal").split("\n")[1].endsWith(",10000,3개월")], [10000, 3, true, true])

  // ----- 카드 누적 / 할부 / 결제일 -----
  const cd = api.defaultData()
  const c1 = api.ingest(cd, "NH카드1*2*승인 홍*동 120,000원 03개월 12/24 12:34 하늘가전 총누적523,400원", t0)
  eq("card running total and instalments", [c1.tx.inst, cd.accts[0].cum, api.parseNotice("NH pay\n[NH카드] 승인 4,500원 일시불 메가커피 역삼점").inst, api.parseNotice("NH pay\n[NH카드] 승인 4,500원 일시불 메가커피 역삼점").cum], [3, 523400, undefined, undefined])
  api.ingest(cd, "NH카드1*2*승인 홍*동 4,500원 일시불 12/24 13:00 메가커피 총누적527,900원", t0 + 60000)
  eq("card total follows the newest alert", cd.accts[0].cum, 527900)
  eq("card payday", [await api.handleUI(cd, { type: "setacct", k: cd.accts[0].k, payday: "14" }), cd.accts[0].payday, await api.handleUI(cd, { type: "setacct", k: cd.accts[0].k, payday: 0 }), cd.accts[0].payday, api.viewState(cd).accts[0].cum], [cd.accts[0].name + " 결제일을 매달 14일로 적었어요", 14, cd.accts[0].name + " 결제일을 지웠어요", undefined, 527900])

  // ----- 상품별 이익에 쓰는 품목: 매입뿐 아니라 정산·페이백에도 적습니다 -----
  const bz = api.defaultData()
  await api.handleUI(bz, { type: "addacct", k: "5678", biz: true })
  const sale = api.ingest(bz, "입금 1,200,000원\n쿠팡 → 개인사업자통장(5678)", t0).tx
  await api.handleUI(bz, { type: "setcat", id: sale.id, cat: api.SALE })
  eq("items on a settlement", [api.hasItems(sale), await api.handleUI(bz, { type: "setitems", id: sale.id, items: [{ n: "실리콘 주걱", q: "120", a: "" }] }), sale.items, api.insight(bz, api.ingest(bz, "입금 300,000원\n쿠팡 → 개인사업자통장(5678)", t0 + 60000).tx, t0 + 60000).text !== ""], [true, "상품을 적었어요", [{ n: "실리콘 주걱", q: 120 }], true])

  // ----- 실제 실행 흐름 -----
  const dir = tmp()
  const own = (e) => e.notifications.filter((n) => /^gagyebu-t/.test(n.identifier))
  let env = await run({ dir, args: { plainTexts: ["출금 8,500원 · 잔액 31,500원", "체크카드(1234) | 스타벅스강남점"] } })
  eq("run capture", [env.result, own(env).length, own(env)[0].title, own(env)[0].actions.length, own(env)[0].when > Date.now(), env.completed], ["기록: 스타벅스강남점 8,500원 (카페)", 1, "스타벅스강남점 8,500원", 0, true, true])
  env = await run({ dir, args: { plainTexts: ["(광고) 지금 결제하면 5,000원 캐시백"] } })
  eq("run ignored", [env.result, own(env).length], ["무시: 거래 알림 아님", 0])
  env = await run({ dir, args: { plainTexts: ["출금 3,300원\n체크카드(1234) | 모르는곳"] } })
  eq("run capture unknown -> notification", [env.result, own(env).length, own(env)[0].title, own(env)[0].actions.length], ["기록: 모르는곳 3,300원 (미분류)", 1, "어디에 쓴 돈인가요?", 9])
  const saved = JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
  eq("saved file", [saved.v, saved.tx.length, fs.readdirSync(path.join(dir, "gagyebu-data", "backup")).length], [2, 2, 1])
  // 단축어의 두 번째 동작: 방금 결제를 화면 아래 시트로
  let app = await run({ dir, config: { runsInApp: true }, args: { plainTexts: ["sheet"] } })
  eq("sheet opens latest", [app.webviews.length, app.webviews[0].html.includes('"sheet":"' + saved.tx[1].id + '"'), app.removedPending.includes("gagyebu-" + saved.tx[1].id)], [1, true, true])
  const act = own(env)[0].actions[3]
  const q = Object.fromEntries(new URL(act.url.replace("scriptable:///", "https://x/")).searchParams)
  env = await run({ dir, config: { runsInApp: true }, args: { queryParameters: q } })
  const saved2 = JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
  eq("setcat via notification action", [saved2.tx[1].cat, saved2.rules["모르는곳"], env.webviews.length, env.removed.length > 0], ["데이트", "데이트", 1, true])
  env = await run({ dir, config: { runsInApp: true }, args: { queryParameters: { act: "sheet", id: saved.tx[0].id } } })
  eq("open from notification tap", env.webviews[0].html.includes('"sheet":"' + saved.tx[0].id + '"'), true)
  env = await run({ dir, config: { runsInWidget: true, widgetFamily: "small" } })
  eq("widget set", !!env.widget && env.widget.children.length > 3, true)
  env = await run({ dir, args: { shortcutParameter: { title: "출금 2,000원", body: "체크카드(1234) | GS25 역삼점" } } })
  eq("dictionary param", env.result, "기록: GS25 역삼점 2,000원 (식비)")
  // 단축어가 같은 글을 두 군데(Texts, Parameter)로 넘겨도 한 번만 읽습니다
  env = await run({ dir, args: { plainTexts: ["출금 3,300원\n입출금통장(1234) → 박나래"], shortcutParameter: "출금 3,300원\n입출금통장(1234) → 박나래" } })
  eq("same text passed twice is read once", [/^기록: 박나래 3,300원/.test(env.result), JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8")).log[0].raw], [true, "출금 3,300원\n입출금통장(1234) → 박나래"])
  env = await run({ dir })
  eq("plain run", /^오늘 지출 [\d,]+원 \(\d+건\)$/.test(env.result), true)
  // 내용 없이 실행되면 알림 기록에 '빈 입력'이 남습니다 (연달아 와도 한 번만)
  const logOf = () => JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8")).log
  const emptyLen = logOf().length
  eq("empty run is logged", [/^빈 입력/.test(logOf()[0].r), logOf()[0].raw], [true, ""])
  await run({ dir })
  eq("empty runs are not logged twice in a row", logOf().length, emptyLen)
  // 예전 1.0 의 '앱을 열 때 잔소리' 자동화가 남아 있어도 아무 일도 안 생깁니다
  const logLen = JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8")).log.length
  env = await run({ dir, args: { plainTexts: ["nagcheck 배달의민족"] } })
  {
    const d0 = tmp(), e1 = await run({ dir: d0, args: { plainTexts: ["출금 4,500원\n체크카드(1234) | 분식집"] } })
    const tx1 = JSON.parse(fs.readFileSync(path.join(d0, "gagyebu-data", "data.json"), "utf8")).tx[0]
    eq("a payment answers the shortcut with the link that opens its sheet", e1.output, "scriptable:///run/" + encodeURIComponent("가계부") + "?act=sheet&id=" + tx1.id)
    const e2 = await run({ dir: d0, args: { plainTexts: ["(광고) 이번 주 혜택을 확인해 보세요"] } })
    eq("anything else answers with nothing, so the next shortcut action has nothing to open", [e2.output === undefined, /거래 아님|기록 안|아님/.test(String(e2.result))], [true, true])
    const e3 = await run({ dir: d0, args: { plainTexts: [] } })
    eq("no text at all answers with nothing either", e3.output === undefined, true)
  }
  {
    // NH농협카드 앱 알림 (아이폰에서 실제로 온 모양, 이름·숫자는 지어낸 것): 가게·금액을 읽고, '총누적'은 금액으로 보지 않습니다
    const d0 = tmp(), nh = (kind, amt, shop, sum) => "NH농협카드\nNH카드1*3*" + kind + "\n김*늘\n" + amt + "\n12/24 23:59\n" + shop + "\n총누적" + sum + "원"
    const txs = () => JSON.parse(fs.readFileSync(path.join(d0, "gagyebu-data", "data.json"), "utf8")).tx.map((t) => [t.m, t.amt, t.kind, !!t.biz, t.cx ? "취소됨" : "유효"].join("/"))
    const r1 = await run({ dir: d0, args: { plainTexts: [nh("승인", "1,200원 일시불", "분식집 중구점", "52,475")] } })
    const r2 = await run({ dir: d0, args: { plainTexts: [nh("승인", "120,000원 03개월", "하늘가전", "172,475")] } })
    const r3 = await run({ dir: d0, args: { plainTexts: [nh("취소", "1,200원 일시불", "분식집 중구점", "171,275")] } })
    eq("NH card alerts: payment, instalment and cancellation are read", [r1.result, r2.result, r3.result, txs().join(" ")],
      ["기록: 분식집 중구점 1,200원 (식비)", "기록: 하늘가전 120,000원 (미분류)", "취소 처리: 분식집 중구점 1,200원", "분식집 중구점/1200/pay/false/취소됨 하늘가전/120000/pay/false/유효"])
  }
  eq("old nag automation is harmless", [env.result, JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8")).log.length], ["SKIP", logLen])
  // 앱 화면 열기: 내역은 화면을 만들 때 함께 넣습니다. 띄우는 순간과 그 직후에는 화면에 아무 말도 걸지 않습니다
  // (아이폰에서 확인: 그때 말을 걸면 화면이 떨어져 나가 까만 화면만 남습니다)
  env = await run({ dir, config: { runsInApp: true } })
  const sentAfter = env.webviews[0].html.split("\n</html>")[1] || ""
  eq("data is built into the page, nothing is sent to it while it appears", [/var D = \{"now":/.test(env.webviews[0].html), /window\./.test(sentAfter), env.presented, env.alerts.length, env.completed], [true, false, 1, 0, true])
  eq("page carries how long reading took", /"perf":\{"cloud":0,"load":\d+,"wait":0\}/.test(env.webviews[0].html), true)
  // 화면이 '보여요' 인사를 하지 않는 경우(뜨지 않은 것): 7초 뒤 어디까지 왔는지 적힌 창을 보여 줍니다
  class SilentView {
    async loadHTML(html) { this.html = html }
    evaluateJavaScript() { return new Promise(() => {}) }
    present() { return new Promise((res) => setTimeout(res, 400)) }
  }
  env = await run({ dir, config: { runsInApp: true }, WebView: SilentView })
  eq("screen that never says hello: explains with the steps", [env.alerts.length, env.alerts[0] && env.alerts[0].title, /0\.0초  시작 · 앱 O · 단축어 X · 위젯 X · 입력 없음/.test(env.alerts[0] ? env.alerts[0].message : ""), /화면을 띄움/.test(env.alerts[0] ? env.alerts[0].message : ""), /버전 2\.1\.2/.test(env.alerts[0] ? env.alerts[0].message : ""), env.completed], [1, "가계부 화면을 띄우지 못했어요", true, true, true, true])
  // 띄우기가 곧바로 끝나 버리는 경우(띄우지 못함): 조용히 끝나지 않고 알려 줍니다
  class FlopView {
    async loadHTML() {}
    evaluateJavaScript() { return new Promise(() => {}) }
    present() { return Promise.resolve() }
  }
  env = await run({ dir, config: { runsInApp: true }, WebView: FlopView })
  eq("screen that closes at once: explains", [env.alerts.length, env.alerts[0] && env.alerts[0].title, /띄우자마자 끝남/.test(env.alerts[0] ? env.alerts[0].message : ""), env.completed], [1, "가계부 화면을 띄우지 못했어요", true, true])
  // 화면 준비가 끝나지 않는 경우: 끝없이 기다리지 않고 알려 주고 끝납니다
  class DeadView {
    loadHTML() { return new Promise(() => {}) }
    evaluateJavaScript() { return new Promise(() => {}) }
    present() { deadShown++; return new Promise(() => {}) }
  }
  let deadShown = 0
  env = await run({ dir, config: { runsInApp: true }, WebView: DeadView })
  eq("screen that never gets ready: explains and ends", [deadShown, env.alerts.length, env.alerts[0] && env.alerts[0].title, /화면 준비가 끝나지 않음/.test(env.alerts[0] ? env.alerts[0].message : ""), env.completed], [0, 1, "가계부 화면을 만들지 못했어요", true, true])
  // 화면이 말을 걸어 오면(사람이 무언가 눌렀을 때) 그때만 대답합니다
  const talk = { n: 0, sent: [] }
  class TalkView {
    async loadHTML() {}
    evaluateJavaScript(js, wait) {
      if (!wait) { talk.sent.push(js.slice(0, 24)); return Promise.resolve(1) }
      talk.n++
      if (talk.n === 1) return Promise.resolve(JSON.stringify({ type: "hello", vis: "visible", w: 393, h: 800, raf: 30 }))
      if (talk.n === 2) return Promise.resolve(JSON.stringify({ type: "refresh" }))
      return new Promise(() => {})
    }
    present() { return new Promise((res) => setTimeout(res, 300)) }
  }
  env = await run({ dir, config: { runsInApp: true }, WebView: TalkView })
  eq("answers only when the page speaks first (not to the hello)", [talk.n, talk.sent, env.alerts.length], [3, ["window.__setData({\"now\":"], 0])
  // 앱 안에서 열렸으면 무슨 일이 있어도 화면을 띄웁니다: 거래가 아닌 글이 들어와도, 이미 기록한 알림이 다시 들어와도(또 적지는 않습니다)
  const adir = tmp()
  await run({ dir: adir, args: { plainTexts: ["출금 3,000원\n입출금통장(1234) → 김밥천국"] } })
  env = await run({ dir: adir, config: { runsInApp: true }, args: { plainTexts: ["출금 3,000원\n입출금통장(1234) → 김밥천국"] } })
  const again1 = JSON.parse(fs.readFileSync(path.join(adir, "gagyebu-data", "data.json"), "utf8"))
  eq("in app: repeated alert text opens the app without recording twice", [env.webviews.length, env.presented, again1.tx.length, again1.log.length], [1, 1, 1, 1])
  env = await run({ dir: adir, config: { runsInApp: true }, args: { plainTexts: ["오늘의 혜택이 도착했어요"] } })
  eq("in app: non-payment text still opens the app", [env.webviews.length, env.presented, /"toast":"무시: /.test(env.webviews[0] ? env.webviews[0].html : "")], [1, 1, true])
  // 아이클라우드에 둔 경우: 이미 내려받아 둔 파일이면 '내려받기'를 기다리지 않고, 아니면 기다립니다
  const cdir = path.join(tmp(), "Mobile Documents", "iCloud~dk~simonbs~Scriptable", "Documents")
  await run({ dir: cdir, args: { plainTexts: ["출금 3,000원\n입출금통장(1234) → 김밥천국"] } })
  env = await run({ dir: cdir, downloaded: true })
  eq("icloud: no waiting when already on the phone", env.downloads, 0)
  env = await run({ dir: cdir, downloaded: false })
  eq("icloud: waits when not downloaded", env.downloads > 0, true)
  env = await run({ dir: cdir })
  eq("icloud: older app without the check still waits", env.downloads > 0, true)
  env = await run({ dir })
  eq("local: never asks icloud", env.downloads, 0)
  // 아이클라우드가 끝내 답하지 않아도 멈춰 있지 않습니다: 몇 초만 기다리고, 아이폰에 있는 파일이면 그대로 엽니다
  env = await run({ dir: cdir, downloaded: false, stuck: true, config: { runsInApp: true } })
  eq("icloud stuck: opens anyway with the file on the phone", [/var D = \{"now":/.test(env.webviews[0].html), /김밥천국/.test(env.webviews[0].html), /"perf":\{"cloud":1,/.test(env.webviews[0].html), env.alerts.length], [true, true, true, 0])
  // 파일이 아이폰에서 내려가 자리표(.data.json.icloud)만 남았고 끝내 못 받으면: 빈 가계부로 덮어쓰지 않고 못 읽었다고 알려 줍니다
  const gdir = path.join(tmp(), "Mobile Documents", "iCloud~dk~simonbs~Scriptable", "Documents")
  await run({ dir: gdir, args: { plainTexts: ["출금 3,000원\n입출금통장(1234) → 김밥천국"] } })
  const gd = path.join(gdir, "gagyebu-data")
  for (const f of fs.readdirSync(gd)) if (/\.json$/.test(f)) fs.renameSync(path.join(gd, f), path.join(gd, "." + f + ".icloud"))
  env = await run({ dir: gdir, downloaded: false, stuck: true, config: { runsInApp: true } })
  eq("icloud placeholder: says it could not read, never starts empty", [env.alerts.length, env.alerts[0] && env.alerts[0].title, /내역 파일을 읽지 못했어요/.test(env.alerts[0] ? env.alerts[0].message : ""), env.webviews.length, fs.existsSync(path.join(gd, "data.json"))], [1, "가계부 오류", true, 0, false])
  env = await run({ dir: gdir, downloaded: false, stuck: true, args: { plainTexts: ["출금 4,000원\n입출금통장(1234) → 분식집"] } })
  eq("icloud placeholder: alert kept for later instead of lost", [env.result, fs.existsSync(path.join(gd, "data.json")), /분식집/.test(fs.readFileSync(path.join(gd, "inbox.txt"), "utf8"))], ["보관: 나중에 반영", false, true])

  // 업데이트: 새 코드를 내려받아 자기 파일을 바꿉니다
  const self = path.join(dir, "가계부.js")
  const code = fs.readFileSync(CODE_PATH, "utf8")
  fs.writeFileSync(self, code)
  env = await run({ dir, config: { runsInApp: true }, args: { queryParameters: { act: "update" } }, request: async () => code })
  eq("update: already latest", /이미 최신/.test(env.webviews[0].html), true)
  const newer = code.replace(/const VERSION = "[^"]+"/, 'const VERSION = "9.9.9"')
  env = await run({ dir, config: { runsInApp: true }, args: { queryParameters: { act: "update" } }, request: async () => newer })
  eq("update: file replaced", [fs.readFileSync(self, "utf8") === newer, /9\.9\.9로 업데이트/.test(env.webviews[0].html)], [true, true])
  env = await run({ dir, config: { runsInApp: true }, args: { queryParameters: { act: "update" } }, request: async () => "<html>404</html>" }).catch((e) => ({ err: String(e) }))
  eq("update: bad download keeps file", fs.readFileSync(self, "utf8") === newer, true)
  // 데이터 파일이 깨졌을 때: 덮어쓰지 않고 보관
  const dir2 = tmp()
  fs.mkdirSync(path.join(dir2, "gagyebu-data"))
  fs.writeFileSync(path.join(dir2, "gagyebu-data", "data.json"), "{broken")
  env = await run({ dir: dir2, args: { plainTexts: ["출금 1,000원\n체크카드(1234) | 스타벅스"] } })
  eq("broken file not overwritten", [env.result, fs.readFileSync(path.join(dir2, "gagyebu-data", "data.json"), "utf8"), fs.existsSync(path.join(dir2, "gagyebu-data", "inbox.txt"))], ["보관: 나중에 반영", "{broken", true])
  // 1.x 로 쓰던 데이터 파일을 그대로 읽어 이어 씁니다
  const dir3 = tmp()
  fs.mkdirSync(path.join(dir3, "gagyebu-data"))
  fs.writeFileSync(path.join(dir3, "gagyebu-data", "data.json"), JSON.stringify({ v: 1, tx: [{ id: "a", ts: Date.now() - 60000, amt: 4500, m: "스타벅스", cat: "카페", src: "카카오뱅크", kind: "pay" }], rules: { 동네가게: "데이트" }, cats: [{ n: "식비", e: "🍚" }, { n: "카페", e: "☕" }, { n: "데이트", e: "💕" }], bypass: {}, held: {}, log: [] }))
  env = await run({ dir: dir3, args: { plainTexts: ["출금 7,000원\n체크카드(1234) | 동네가게"] } })
  const up = JSON.parse(fs.readFileSync(path.join(dir3, "gagyebu-data", "data.json"), "utf8"))
  eq("v1 data carried over", [env.result, up.v, up.tx.length, up.cats.map((c) => c.n).join(" "), up.bypass], ["기록: 동네가게 7,000원 (데이트)", 2, 2, "식비 카페 데이트 주거", undefined])

  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
