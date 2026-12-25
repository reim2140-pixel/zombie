// 재고 관제센터에 새 화면 입히기 · Scriptable 에 붙여넣고 ▶ 한 번 (나중에 화면을 고치면 다시 ▶ 만 누르면 됩니다)
// 피클이 만든 재고 스크립트의 1~3번은 그대로 두고, "4. UI" 부분만 새 화면으로 바꿉니다. 원래 것은 따로 보관합니다.
const url = "https://raw.githubusercontent.com/reim2140-pixel/zombie/claude/sleepy-dirac-3yqk5q/center/dist/section4.js"
const say = async (title, message) => { const a = new Alert(); a.title = title; a.message = message; a.addAction("확인"); await a.present() }
let ui = ""
try { ui = await new Request(url).loadString() } catch (e) {}
if (!ui.includes("CENTER_UI_MARK")) await say("내려받지 못했어요", "인터넷 연결을 확인하고 다시 ▶ 를 눌러 주세요.")
else {
  const cloud = /Mobile Documents/.test(module.filename)
  const fm = cloud ? FileManager.iCloud() : FileManager.local(), keep = FileManager.local()
  const dir = module.filename.replace(/[^\/]+$/, "")
  const done = []
  for (const name of fm.listContents(dir)) {
    const p = dir + name
    if (!/\.js$/.test(name) || p === module.filename) continue
    let src = ""
    try { if (cloud) await fm.downloadFileFromiCloud(p); src = fm.readString(p) || "" } catch (e) {}
    const a = src.search(/\/\* =+\r?\n\s*4\. UI/), b = src.search(/\/\* =+\r?\n\s*실행 진입점/)
    if (a < 0 || b < a) continue
    const head = src.slice(0, a)
    if (!["loadStore", "saveStore", "doRefresh", "computeView", "sleep"].every((f) => head.includes("function " + f + "("))) continue
    // 피클이 준 원래 스크립트는 한 번만 보관합니다 (이미 새 화면인 것은 덮어쓰지 않음)
    if (!src.includes("CENTER_UI_MARK")) keep.writeString(keep.joinPath(keep.documentsDirectory(), "inventory_center_original_" + name + ".txt"), src)
    fm.writeString(p, head + ui.trim() + "\n\n" + src.slice(b))
    done.push(name.replace(/\.js$/, ""))
  }
  if (done.length) await say("새 화면을 입혔어요", "Scriptable 목록에서 '" + done.join("', '") + "' 을(를) 열어 보세요.")
  else await say("재고 스크립트를 못 찾았어요", "피클이 만든 재고 스크립트를 먼저 Scriptable 에 넣은 뒤, 다시 ▶ 를 눌러 주세요.")
}
