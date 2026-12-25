// ===== 쿠팡 윙 화면 안에서 도는 코드 =====
// 사람이 직접 로그인한 윙 '로켓그로스 재고현황' 화면에서, 윙이 내려 주는 재고현황 엑셀을 받아 둡니다.
// 로그인 화면(비밀번호 칸이 있는 화면)과 윙이 아닌 사이트에서는 아무것도 하지 않습니다. 비밀번호·OTP 는 읽지 않습니다.
(function () {
  if (window.__jg && window.__jg.v === 1) return
  var HOST = "__HOST__", PATH = "__PATH__"      // 윙 사이트의 재고현황 화면에서만 동작합니다
  var BTN1 = "엑셀 다운로드", BTN2 = "엑셀 다운로드 요청"
  var J = (window.__jg = { v: 1, caps: [], steps: [], errs: [] })
  var F0 = window.fetch ? window.fetch.bind(window) : null

  function note(c) { try { c.t = Date.now(); J.caps.push(c); if (J.caps.length > 40) J.caps.shift() } catch (e) {} }
  function norm(s) { return String(s === undefined || s === null ? "" : s).replace(/\s+/g, " ").trim() }
  // 이 창과, 들여다볼 수 있는 안쪽 창(같은 사이트의 iframe)들
  function wins() {
    var out = []
    ;(function walk(w, depth) {
      try { void w.document.body } catch (e) { return }
      if (out.indexOf(w) >= 0) return
      out.push(w)
      if (depth >= 3) return
      for (var i = 0; i < w.frames.length; i++) { try { walk(w.frames[i], depth + 1) } catch (e) {} }
    })(window, 0)
    return out
  }
  function hasPassword() { var ws = wins(); for (var i = 0; i < ws.length; i++) { try { if (ws[i].document.querySelector("input[type=password]")) return true } catch (e) {} } return false }
  function loggedIn() { return location.host === HOST && !hasPassword() && !/login|signin|xauth/i.test(location.host + location.pathname) }
  function onPage() { return loggedIn() && location.pathname.indexOf(PATH) === 0 }

  // ---------- 윙이 주고받는 것 지켜보기 (재고현황 화면에서만) ----------
  function finXHR(x) {
    var c = x.__jg
    if (!c || c.done) return
    c.done = 1; c.st = x.status
    try { c.ct = x.getResponseHeader("content-type") || "" } catch (e) { c.ct = "" }
    try { var cd = x.getResponseHeader("content-disposition"); if (cd) c.cd = cd } catch (e) {}
    var rt = x.responseType
    if (rt === "blob" || rt === "arraybuffer") { var r = x.response; if (r) { c.n = r.size || r.byteLength || 0; c.bin = r } }
    else if (rt === "json") { try { c.text = JSON.stringify(x.response).slice(0, 600000); c.n = c.text.length } catch (e) {} }
    else if (rt === "" || rt === "text") { var t = ""; try { t = x.responseText || "" } catch (e) {} c.n = t.length; if (/json/i.test(c.ct) || /^\s*[\[{]/.test(t.slice(0, 20))) c.text = t.slice(0, 600000) }
    note(c)
  }
  function finFetch(c, res) {
    c.st = res.status; c.ct = res.headers.get("content-type") || ""
    var cd = res.headers.get("content-disposition"); if (cd) c.cd = cd
    if (/json|text\/plain/i.test(c.ct)) res.text().then(function (t) { c.n = t.length; c.text = t.slice(0, 600000); note(c) }, function () { note(c) })
    else if (cd || /sheet|excel|octet|zip|csv/i.test(c.ct)) res.arrayBuffer().then(function (b) { c.n = b.byteLength; c.bin = b; note(c) }, function () { note(c) })
    else note(c)
  }
  function hook(w) {
    try {
      if (w.__jgHooked) return
      w.__jgHooked = 1
      var XP = w.XMLHttpRequest && w.XMLHttpRequest.prototype
      if (XP) {
        var xo = XP.open, xs = XP.send
        XP.open = function (m, u) { try { this.__jg = { k: "xhr", m: String(m || "GET").toUpperCase(), u: String(u) } } catch (e) {} return xo.apply(this, arguments) }
        XP.send = function (body) {
          var x = this
          try { if (x.__jg && hasPassword()) x.__jg = null } catch (e) {}
          try { if (x.__jg) { if (typeof body === "string") x.__jg.body = body.slice(0, 2000); x.addEventListener("loadend", function () { try { finXHR(x) } catch (e) {} }) } } catch (e) {}
          return xs.apply(this, arguments)
        }
      }
      var wf = w.fetch
      if (wf) w.fetch = function (input, init) {
        try { if (hasPassword()) return wf.apply(this, arguments) } catch (e) {}
        var c = { k: "fetch", m: "GET", u: "" }
        try {
          c.u = String(typeof input === "string" ? input : (input && input.url) || input)
          c.m = String((init && init.method) || (input && input.method) || "GET").toUpperCase()
          if (init && typeof init.body === "string") c.body = init.body.slice(0, 2000)
        } catch (e) {}
        var p = wf.apply(this, arguments)
        try { p.then(function (res) { try { finFetch(c, res.clone()) } catch (e) {} }, function () {}) } catch (e) {}
        return p
      }
      // 화면이 파일을 만들어 내려 줄 때 (blob 주소)
      if (w.URL && w.URL.createObjectURL) {
        var co = w.URL.createObjectURL
        w.URL.createObjectURL = function (b) { try { if (b && b.size > 500 && typeof b.arrayBuffer === "function") note({ k: "blob", n: b.size, ct: b.type || "", bin: b }) } catch (e) {} return co.apply(this, arguments) }
      }
      // 내려받기 링크 · 새 창
      var AP = w.HTMLAnchorElement && w.HTMLAnchorElement.prototype
      if (AP) { var ac = AP.click; AP.click = function () { try { note({ k: "a", u: String(this.href || ""), name: this.getAttribute("download") || "" }) } catch (e) {} return ac.apply(this, arguments) } }
      w.document.addEventListener("click", function (e) {
        try { var a = e.target && e.target.closest && e.target.closest("a[href]"); if (a && (a.hasAttribute("download") || /\.(xlsx|xls|csv)(\?|$)|download|excel/i.test(a.href))) note({ k: "a", u: String(a.href), name: a.getAttribute("download") || "" }) } catch (x) {}
      }, true)
      var wo = w.open
      if (wo) w.open = function (u) { try { if (u) note({ k: "open", u: String(u) }) } catch (e) {} return wo.apply(this, arguments) }
    } catch (e) { J.errs.push("hook: " + (e && e.message)) }
  }

  // ---------- 글자로 단추 찾기 ----------
  function find(text) {
    var ws = wins(), best = null, want = norm(text).replace(/ /g, "")
    for (var i = 0; i < ws.length && !best; i++) {
      var els
      try { els = ws[i].document.querySelectorAll("button,a,[role=button],[role=menuitem],li,span,div,label,p") } catch (e) { continue }
      for (var k = 0; k < els.length; k++) {
        var el = els[k]
        if (norm(el.textContent).replace(/ /g, "") !== want) continue   // 띄어쓰기는 달라도 같은 글자로 봅니다
        if (!best || best.contains(el)) best = el      // 같은 글자면 가장 안쪽 것
      }
    }
    return best
  }
  J.click = function (text) {
    if (!onPage() || (text !== BTN1 && text !== BTN2)) { J.steps.push("누르지 않음: " + text); return JSON.stringify({ ok: false }) }
    var el = find(text)
    if (!el) { J.steps.push("없음: " + text); return JSON.stringify({ ok: false }) }
    var t = el.closest("button,a,[role=button],[role=menuitem]") || el
    if (t.disabled) { J.steps.push("눌 수 없음: " + text); return JSON.stringify({ ok: false }) }
    t.click()
    J.steps.push("누름: " + text)
    return JSON.stringify({ ok: true })
  }

  // ---------- 지금 상태 ----------
  var isLink = function (c) { return (c.k === "a" || c.k === "open") && c.u && !/^(blob|javascript|about):/i.test(c.u) }
  J.state = function () {
    var logged = loggedIn(), pw = hasPassword(), on = onPage()
    if (on) { var ws = wins(); for (var i = 0; i < ws.length; i++) hook(ws[i]) }
    return JSON.stringify({
      href: location.href.slice(0, 200), host: location.host, logged: logged, pw: pw, ready: document.readyState,
      on: on, exp: on && !!find(BTN1), req: on && !!find(BTN2), hooked: !!window.__jgHooked, caps: J.caps.length,
      bin: J.caps.some(function (c) { return !!c.bin }), dl: J.caps.some(isLink),
    })
  }

  // ---------- 받아 둔 엑셀 꺼내기 ----------
  function b64(u8) { var s = "", n = 0x8000; for (var i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n)); return btoa(s) }
  function isXlsx(u8) { return u8.length > 800 && u8[0] === 0x50 && u8[1] === 0x4b }
  function fileName(c) {
    var m = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(c.cd || "")
    var n = m ? m[1] : c.name || ""
    try { n = decodeURIComponent(n) } catch (e) {}
    if (!n) { var a = J.caps.filter(function (x) { return x.k === "a" && x.name }).pop(); if (a) n = a.name }
    return /\.xlsx$/i.test(n) ? n : ""
  }
  J.collect = async function (extra) {
    var bins = J.caps.filter(function (c) { return !!c.bin }).reverse()
    for (var i = 0; i < bins.length; i++) {
      try {
        var raw = bins[i].bin, buf = raw instanceof ArrayBuffer ? raw : raw.byteLength !== undefined && raw.buffer ? raw.buffer : await raw.arrayBuffer()
        var u8 = new Uint8Array(buf)
        if (isXlsx(u8)) return { b64: b64(u8), name: fileName(bins[i]), via: bins[i].k }
      } catch (e) { J.errs.push("bin: " + (e && e.message)) }
    }
    // 내려받기 주소로 보이는 것들을 직접 받아 봅니다 (같은 사이트는 로그인 상태 그대로)
    var urls = (extra || []).concat(J.caps.filter(isLink).map(function (c) { return c.u }))
    J.caps.forEach(function (c) { if (c.text) { var m = c.text.match(/https?:\\?\/\\?\/[^"'\s\\]+?\.xlsx[^"'\s\\]*/gi); if (m) urls = urls.concat(m.map(function (s) { return s.replace(/\\\//g, "/") })) } })
    var seen = {}, later = []
    urls = urls.filter(function (u) { if (!u || seen[u]) return false; seen[u] = 1; return true }).slice(-6)
    for (var k = urls.length - 1; k >= 0; k--) {
      var abs = ""
      try { abs = new URL(urls[k], location.href).href } catch (e) { continue }
      // 다른 사이트(파일 보관 서버)의 주소는 화면에서 읽을 수 없어, 앱이 직접 받도록 넘깁니다
      if (abs.indexOf(location.origin + "/") !== 0) { later.push(abs); continue }
      try {
        if (!F0) throw new Error("fetch 없음")
        var res = await F0(abs, { credentials: "include" })
        var body = new Uint8Array(await res.arrayBuffer())
        if (isXlsx(body)) return { b64: b64(body), name: fileName({ cd: res.headers.get("content-disposition") || "" }) || (/([^\/?#]+\.xlsx)/i.exec(abs) || [])[1] || "", via: "url" }
      } catch (e) { J.errs.push("url: " + (e && e.message)) }
    }
    return { b64: "", open: later }
  }

  // ---------- 진단: 윙 화면이 어떻게 생겼는지 (값은 빼고 모양만) ----------
  function mask(u) {
    try {
      var x = new URL(u, location.href), keys = []
      x.searchParams.forEach(function (v, k) { if (keys.indexOf(k) < 0) keys.push(k) })
      return (x.origin === location.origin ? "" : x.origin) + x.pathname.replace(/\d{5,}/g, "#").replace(/[0-9a-f]{8}-[0-9a-f-]{20,}/gi, "#") + (keys.length ? "?" + keys.join("&") : "")
    } catch (e) { return String(u).slice(0, 60) }
  }
  function shape(text) {
    try {
      var j = JSON.parse(text), best = null
      ;(function walk(v, path, d) {
        if (d > 4 || !v || typeof v !== "object") return
        if (Array.isArray(v)) { if (v.length && v[0] && typeof v[0] === "object" && !Array.isArray(v[0]) && (!best || v.length > best.n)) best = { at: path, n: v.length, keys: Object.keys(v[0]).slice(0, 45) }; return }
        Object.keys(v).slice(0, 30).forEach(function (k) { walk(v[k], path + "." + k, d + 1) })
      })(j, "", 0)
      return { top: Array.isArray(j) ? "[" + j.length + "]" : Object.keys(j).slice(0, 15), list: best }
    } catch (e) { return null }
  }
  J.diag = function (nav) {
    if (!loggedIn()) return JSON.stringify({ v: 1, href: mask(location.href), logged: false, pw: hasPassword() })   // 로그인 화면은 들여다보지 않습니다
    var ws = wins(), out = { v: 1, href: mask(location.href), title: norm(document.title).slice(0, 40), logged: loggedIn(), pw: hasPassword(), vw: [window.innerWidth, window.innerHeight], frames: ws.length - 1, steps: J.steps.slice(-12), errs: J.errs.slice(-8) }
    var btn = [], tables = [], grid = 0
    ws.forEach(function (w) {
      try {
        var d = w.document
        Array.prototype.forEach.call(d.querySelectorAll("button,a,[role=button],[role=menuitem],[role=tab]"), function (el) { var t = norm(el.textContent); if (t && t.length <= 16 && /엑셀|다운|조회|검색|요청|내역|excel/i.test(t) && btn.indexOf(t) < 0 && btn.length < 20) btn.push(t) })
        Array.prototype.forEach.call(d.querySelectorAll("table"), function (t) {
          var cells = function (r) { return Array.prototype.map.call(r ? r.cells : [], function (c) { return norm(c.innerText || c.textContent).slice(0, 22) }).slice(0, 34) }
          var body = t.tBodies && t.tBodies[0] && t.tBodies[0].rows[0]
          tables.push({ rows: t.rows.length, head: [cells(t.rows[0]), cells(t.rows[1])], row: cells(body) })
        })
        grid += d.querySelectorAll("[role=grid],[role=row]").length
      } catch (e) {}
    })
    out.btn = btn
    out.tables = tables.sort(function (a, b) { return b.rows - a.rows }).slice(0, 2)
    out.grid = grid
    try { out.api = performance.getEntriesByType("resource").filter(function (e) { return /xmlhttprequest|fetch/.test(e.initiatorType) }).map(function (e) { return mask(e.name) }).filter(function (u, i, a) { return a.indexOf(u) === i }).slice(-25) } catch (e) {}
    out.nav = (nav || []).map(mask).slice(-12)
    out.caps = J.caps.slice(-20).map(function (c) {
      var o = { k: c.k, m: c.m, u: c.u ? mask(c.u) : undefined, st: c.st, ct: (c.ct || "").split(";")[0], n: c.n, bin: c.bin ? 1 : undefined, name: c.name || undefined, cd: c.cd ? c.cd.slice(0, 60) : undefined }
      if (c.body) { try { o.body = Object.keys(JSON.parse(c.body)).slice(0, 20) } catch (e) { o.body = "(" + c.body.length + "자)" } }
      if (c.text) o.json = shape(c.text)
      return o
    })
    return JSON.stringify(out)
  }
})()
