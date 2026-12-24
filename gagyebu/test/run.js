// 사용: node build.js && node test/run.js
const fs = require("fs")
const os = require("os")
const path = require("path")
const { load, run } = require("./mock")

let pass = 0, fail = 0
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (ok) pass++
  else { fail++; console.log("FAIL", name, "\n   got :", JSON.stringify(got), "\n   want:", JSON.stringify(want)) }
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "gagyebu-"))

async function main() {
  const { api } = await load({ dir: tmp() })
  const P = (s) => { const r = api.parseNotice(s); return r.ok ? [r.kind, r.amt, r.merchant, r.src] : ["x", r.why] }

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
  eq("ad", P("(광고) 지금 결제하면 5,000원 캐시백"), ["x", "거래 알림 아님"])
  eq("otp", P("인증번호 [123456] 을 입력해 주세요"), ["x", "거래 알림 아님"])
  eq("no amount", P("카드 결제가 승인되었습니다"), ["x", "금액 없음"])
  eq("no keyword", P("이번 주 5,000원 쿠폰이 도착했어요"), ["x", "거래 단어 없음"])
  eq("scheduled", P("내일 카드대금 결제 예정 금액은 350,000원입니다"), ["x", "거래 알림 아님"])

  // ----- 기록 / 자동 분류 / 배우기 -----
  const d = api.defaultData()
  let t0 = new Date(2026, 11, 24, 12, 0, 0).getTime()
  let r = api.ingest(d, "체크카드 결제 18,500원\n체크카드(1234) | 배달의민족", t0)
  eq("auto cat", [r.tx.cat, r.ask, d.tx.length], ["식비", false, 1])
  r = api.ingest(d, "체크카드 결제 18,500원\n체크카드(1234) | 배달의민족", t0 + 5000)
  eq("dup ignored", [d.tx.length, /중복/.test(r.msg)], [1, true])
  r = api.ingest(d, "출금 7,000원\n체크카드(1234) | 동네이름모를가게", t0 + 600000)
  eq("unknown asks", [r.tx.cat, r.ask], ["", true])
  api.learn(d, "동네이름모를가게", "데이트")
  eq("learned applied to old", d.tx[1].cat, "데이트")
  r = api.ingest(d, "출금 9,000원\n체크카드(1234) | 동네이름모를가게", t0 + 1200000)
  eq("learned applied to new", [r.tx.cat, r.ask], ["데이트", false])
  r = api.ingest(d, "출금 10,000원\n입출금통장(1234) → 카카오페이", t0 + 1300000)
  eq("self transfer excluded", [r.tx.cat, api.isSpend(r.tx)], [api.EXCLUDE, false])
  r = api.ingest(d, "입금 50,000원\n홍길동 → 입출금통장(1234)", t0 + 1400000)
  eq("income not spend", [r.tx.kind, api.isSpend(r.tx), r.ask], ["in", false, false])
  // 카드 알림(가게 이름이 '카카오페이') + 카카오페이 알림(진짜 가게) → 한 건으로
  r = api.ingest(d, "[NH카드] 승인 21,000원 일시불 카카오페이", t0 + 2000000)
  const n1 = d.tx.length
  r = api.ingest(d, "카카오페이\n교촌치킨에서 21,000원 결제 완료", t0 + 2030000)
  eq("twin merged", [d.tx.length, d.tx[n1 - 1].m, d.tx[n1 - 1].cat], [n1, "교촌치킨", "식비"])
  r = api.ingest(d, "결제 취소 18,500원\n체크카드(1234) | 배달의민족", t0 + 3000000)
  eq("cancel marks", [!!d.tx[0].cx, api.isSpend(d.tx[0])], [true, false])
  eq("log kept", d.log.length > 5 && d.log.length <= 40, true)

  // ----- 잔소리 -----
  const d2 = api.defaultData()
  for (let i = 0; i < 10; i++) api.ingest(d2, "체크카드 결제 " + (15000 + i) + "원\n체크카드(1234) | 배달의민족", t0 - (i + 1) * 86400000)
  let ni = api.nagInfo(d2, "배달의민족", t0)
  eq("nag count", [ni.n, ni.line, ni.ask, ni.mood, ni.skip], [10, "이번 달 배달 10번 시켜먹었어요.", "그래도 시켜먹을건가요?", "shock", false])
  d2.bypass[ni.id] = t0 + 1000
  eq("nag bypass", api.nagInfo(d2, "쿠팡이츠", t0).skip, true)
  eq("nag generic", api.nagInfo(d2, "무신사", t0).line, "이번 달 무신사에서 아직 쓴 돈이 없어요.")

  // ----- 실제 실행 흐름 -----
  const dir = tmp()
  let env = await run({ dir, args: { plainTexts: ["출금 8,500원 · 잔액 31,500원", "체크카드(1234) | 스타벅스강남점"] } })
  eq("run capture", [env.output, env.notifications.length, env.completed], ["기록: 스타벅스강남점 8,500원 (카페)", 0, true])
  env = await run({ dir, args: { plainTexts: ["출금 3,300원\n체크카드(1234) | 모르는곳"] } })
  eq("run capture unknown -> notification", [env.output, env.notifications.length, env.notifications[0] && env.notifications[0].actions.length], ["기록: 모르는곳 3,300원 (미분류)", 1, 9])
  const saved = JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
  eq("saved file", saved.tx.length, 2)
  const act = env.notifications[0].actions[3]
  const q = Object.fromEntries(new URL(act.url.replace("scriptable:///", "https://x/")).searchParams)
  env = await run({ dir, config: { runsInApp: true }, args: { queryParameters: q } })
  const saved2 = JSON.parse(fs.readFileSync(path.join(dir, "gagyebu-data", "data.json"), "utf8"))
  eq("setcat via notification action", [saved2.tx[1].cat, saved2.rules["모르는곳"], env.webviews.length, env.removed.length], ["데이트", "데이트", 1, 1])
  env = await run({ dir, args: { plainTexts: ["nagcheck 배달의민족"] } })
  eq("nagcheck", env.output, "SHOW")
  env = await run({ dir, args: { plainTexts: ["nag 배달의민족"] } })
  eq("nag banner", [env.notifications.length, env.notifications[0].title], [1, "🐷 이번 달은 아직 배달을 안 시켰어요."])
  env = await run({ dir, config: { runsInWidget: true, widgetFamily: "small" } })
  eq("widget set", !!env.widget && env.widget.children.length > 3, true)
  env = await run({ dir, args: { shortcutParameter: { title: "출금 2,000원", body: "체크카드(1234) | GS25 역삼점" } } })
  eq("dictionary param", env.output, "기록: GS25 역삼점 2,000원 (식비)")
  // 업데이트: 새 코드를 내려받아 자기 파일을 바꿉니다
  const self = path.join(dir, "가계부.js")
  const code = fs.readFileSync(path.join(__dirname, "..", "gagyebu.js"), "utf8")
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
  eq("broken file not overwritten", [env.output, fs.readFileSync(path.join(dir2, "gagyebu-data", "data.json"), "utf8"), fs.existsSync(path.join(dir2, "gagyebu-data", "inbox.txt"))], ["보관: 나중에 반영", "{broken", true])

  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
