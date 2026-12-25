// 시험용 가짜 '쿠팡 윙' 서버. 진짜 윙과는 아무 관계가 없고, 로그인 → 재고현황 → 엑셀 내려받기의 흐름만 흉내 냅니다.
// mode 로 엑셀을 내려 주는 방식을 바꿔 가며, 앱이 여러 방식에서 파일을 받아내는지 봅니다.
const http = require("http")

const LIST = "/tenants/rfm-inventory/management/list"
const FILE = "inventory_health_sku_info_20261227101500.xlsx"

const appHTML = (mode) => `<!doctype html><meta charset="utf-8"><title>재고현황</title>
<h1>로켓그로스 재고현황</h1><div id="bar"></div><div id="menu"></div>
<table><thead><tr><th>상품정보</th><th>상품등급</th><th>판매가능재고</th><th>입고예정재고</th></tr></thead><tbody id="rows"></tbody></table>
<script>
var MODE = ${JSON.stringify(mode)};
function save(blob){ var u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = ${JSON.stringify(FILE)}; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(u); }
function request(e){
  if (MODE === "trusted" && !(e && e.isTrusted)) return;          // 사람이 직접 눌러야만 되는 화면
  if (MODE === "xhr" || MODE === "trusted" || MODE === "iframe") { var x = new XMLHttpRequest(); x.open("GET", "/api/export"); x.responseType = "blob"; x.onload = function(){ save(x.response); }; x.send(); }
  else if (MODE === "fetch") fetch("/api/export", { method: "POST" }).then(function(r){ return r.blob(); }).then(save);
  else if (MODE === "nav") location.href = "/api/export?dl=1&token=secret-token-123";
  else if (MODE === "s3") fetch("/api/export-request", { method: "POST" }).then(function(r){ return r.json(); }).then(function(j){ window.open(j.downloadUrl); });
  else if (MODE === "json") fetch("/api/export-request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "INVENTORY", vendorId: "A00123456" }) }).then(function(r){ return r.json(); }).then(function(j){ window.open(j.downloadUrl); });
}
setTimeout(function(){                                            // 화면이 조금 늦게 그려지는 것처럼
  fetch("/api/list?page=1&size=20&vendorId=A00123456").then(function(r){ return r.json(); }).then(function(j){
    document.getElementById("rows").innerHTML = j.data.content.map(function(r){ return "<tr><td>" + r.productName + "<br>SKU ID: " + r.skuId + "</td><td>NEW</td><td>" + r.orderableQuantity + "</td><td>" + r.inboundQuantity + "</td></tr>"; }).join("");
  });
  if (MODE === "none") return;                                     // 단추가 없는(바뀐) 화면
  var b = document.createElement("button"); b.innerHTML = "<i></i><span> 엑셀  다운로드 </span>";
  b.onclick = function(e){ if (MODE === "trusted" && !e.isTrusted) return; document.getElementById("menu").innerHTML = '<ul><li role="menuitem" id="req">엑셀 다운로드 요청</li><li role="menuitem">다운로드 내역</li></ul>'; document.getElementById("req").onclick = request; };
  document.getElementById("bar").appendChild(b);
}, 350);
</script>`

function start(getXlsx) {
  const state = { mode: "xhr", hits: [], exports: 0 }
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"), logged = /(^|;\s*)sid=1/.test(req.headers.cookie || "")
    state.hits.push(req.method + " " + u.pathname)
    const html = (body) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(body) }
    const json = (o) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(o)) }
    if (u.pathname === "/login") return html(`<!doctype html><meta charset="utf-8"><title>로그인</title><input id="id"><input id="pw" type="password"><button id="go">로그인</button>
<script>document.getElementById("go").onclick = function(){ fetch("/do-login", { method: "POST", body: document.getElementById("pw").value }).then(function(){ location.href = ${JSON.stringify(LIST)}; }); };</script>`)
    // 로그인 없이 받을 수 있는 임시 주소 (다른 사이트의 파일 보관 서버 흉내: localhost 는 127.0.0.1 과 다른 사이트입니다)
    if (u.pathname.indexOf("/files/") === 0) { state.exports++; res.writeHead(200, { "content-type": "application/octet-stream" }); return res.end(getXlsx()) }
    if (u.pathname === "/do-login") { res.writeHead(200, { "set-cookie": "sid=1; Path=/" }); return res.end("ok") }
    if (!logged) { res.writeHead(302, { location: "/login" }); return res.end() }
    if (u.pathname === LIST) return html(state.mode === "iframe" ? `<!doctype html><meta charset="utf-8"><title>윙</title><h1>윙</h1><iframe src="/inner" style="width:100%;height:500px;border:0"></iframe>` : appHTML(state.mode))
    if (u.pathname === "/inner") return html(appHTML("iframe"))
    if (u.pathname === "/api/list") return json({ data: { content: [{ skuId: 90000001, productName: "포근 쿠션커버", optionName: "아이보리", orderableQuantity: 35, inboundQuantity: 150 }, { skuId: 90000002, productName: "포근 쿠션커버", optionName: "그레이", orderableQuantity: 20, inboundQuantity: 0 }], totalElements: 2 } })
    if (u.pathname === "/api/export-request") return json({ status: "OK", downloadUrl: state.mode === "s3" ? "http://localhost:" + server.address().port + "/files/" + FILE + "?sig=secret-token-123" : "/api/export?token=secret-token-123" })
    if (u.pathname === "/api/export") {
      state.exports++
      res.writeHead(200, { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": 'attachment; filename="' + FILE + '"' })
      return res.end(getXlsx())
    }
    res.writeHead(404); res.end("not found")
  })
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => {
    const origin = "http://127.0.0.1:" + server.address().port
    resolve({ origin, url: origin + LIST, state, FILE, close: () => new Promise((r) => server.close(r)) })
  }))
}

module.exports = { start, LIST, FILE }
