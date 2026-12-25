// 재고 관제센터 설치: Scriptable 에서 새 스크립트(+)를 만들어 이 내용을 붙여넣고 ▶ 를 한 번 누르세요.
const url = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/jaego/jaego.js"
const code = await new Request(url).loadString()
if (!code.includes("JAEGO_SCRIPT_MARK")) throw new Error("내려받기 실패. 인터넷 연결을 확인해 주세요.")
const fm = /Mobile Documents/.test(module.filename) ? FileManager.iCloud() : FileManager.local()
fm.writeString(module.filename.replace(/[^\/]+$/, "재고관제.js"), code)
const a = new Alert()
a.title = "설치 완료"
a.message = "목록에서 '재고관제'를 눌러 여세요."
a.addAction("확인")
await a.present()
