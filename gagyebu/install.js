// 가계부 설치: Scriptable 에서 새 스크립트에 이 코드를 붙여넣고 ▶ 를 한 번 누르세요.
const url = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/gagyebu/gagyebu.js"
const code = await new Request(url).loadString()
if (!code.includes("GAGYEBU_SCRIPT_MARK")) throw new Error("내려받기 실패. 인터넷 연결을 확인해 주세요.")
const fm = /Mobile Documents/.test(module.filename) ? FileManager.iCloud() : FileManager.local()
fm.writeString(module.filename.replace(/[^\/]+$/, "가계부.js"), code)
const a = new Alert()
a.title = "설치 완료"
a.message = "스크립트 목록에서 '가계부'를 열어 보세요."
a.addAction("확인")
await a.present()
