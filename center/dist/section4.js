/* ============================================================
   4. UI — 가계부와 같은 모양의 화면 + 위젯 (매눈 포함)
      · 1~3번은 그대로입니다. 이 부분만 갈아 끼웠습니다.
      · 화면은 WebView 하나에 그립니다. '불러오기'를 누르면 3번의 doRefresh()를 한 번 부릅니다(자동 반복 없음).
      · 쿠팡 윙 로그인 정보는 여기서도 읽거나 저장하지 않습니다.
   ============================================================ */

const UI_VERSION = '1.0.0';                           // CENTER_UI_MARK (화면 버전)
const UI_FILE = 'inventory_center_ui.json';          // 화면 설정(화이트·다크)만 따로 둡니다
const UI_PATH = fm.joinPath(fm.documentsDirectory(), UI_FILE);
const UI_HTML = [
  "<!doctype html>",
  "<html lang=\"ko\" data-theme=\"dark\">",
  "<head>",
  "<meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover\">",
  "<title>재고 관제센터</title>",
  "<style>",
  ":root{--kr:'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',system-ui,sans-serif;--num:Unb,'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',sans-serif;",
  "--holo:conic-gradient(from 215deg at 32% 38%,#7CFFD8,#7CC8FF,#B59CFF,#FF9BDC,#FFE08A,#A6FFB4,#7CFFD8);--holo2:linear-gradient(110deg,#7CFFD8,#7CC8FF 40%,#B59CFF 75%,#FF9BDC);--holo3:linear-gradient(90deg,#B59CFF,#FF9BDC,#FFE08A,#7CFFD8,#7CC8FF);--goldg:linear-gradient(110deg,#FFF1B8,#FFD98A 45%,#C8FF4D);--kb:0px}",
  "[data-theme=dark]{--bg:#07070D;--card:#12121C;--raise:#1B1B29;--raise2:#1F1F2E;--sheet:#14141F;--ink:#F5F5FA;--sub:#A9A9C2;--dim:#8E8EA8;--line:rgba(255,255,255,.08);--line2:rgba(255,255,255,.14);--dash:rgba(255,255,255,.3);",
  "--track:#2E2E42;--bar:#3A3A55;--base:#232334;--accent:#A99CFF;--vio:#8B7CFF;--lime:#C8FF4D;--limeline:rgba(200,255,77,.38);--good:#7CFFD8;--warn:#FF9BDC;--pink:#FF7AD9;--pinkline:rgba(255,122,217,.4);--gold:#FFD95C;",
  "--goodbg:rgba(124,255,216,.16);--warnbg:rgba(255,122,217,.18);--btn:#F5F5FA;--btnink:#0B0A14;--heat1:#2A2850;--heat2:#4B3F9E;--ring:#C8FF4D;",
  "--todaybar:linear-gradient(180deg,#C8FF4D,#5EE6FF);--todayglow:0 0 18px rgba(200,255,77,.45);--g1:rgba(139,124,255,.42);--g2:rgba(92,225,255,.14);--g3:rgba(255,155,220,.5);--gg1:rgba(255,217,138,.34);--gg2:rgba(200,255,77,.1);",
  "--dock:#1B1B29;--dockshadow:0 16px 40px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.14);--shadow:0 -1px 0 rgba(255,255,255,.22),0 -30px 80px rgba(139,124,255,.32);--flowa:#FFD98A;--flowb:#C8FF4D;--dot:#07070D;--cshadow:rgba(0,0,0,.6);--tm:#1D2B24;--tr:#2B1D27}",
  "[data-theme=light]{--bg:#F5F4FA;--card:#FFFFFF;--raise:#E9E6F2;--raise2:#EEEBF6;--sheet:#FFFFFF;--ink:#100E1E;--sub:#5F5D75;--dim:#737188;--line:rgba(16,14,30,.08);--line2:rgba(16,14,30,.12);--dash:rgba(16,14,30,.3);",
  "--track:#E4E2EE;--bar:#C9C6DC;--base:#E4E2EE;--accent:#5B45D6;--vio:#8B7CFF;--lime:#2F7D00;--limeline:rgba(63,143,0,.5);--good:#006B4D;--warn:#B8207F;--pink:#B8207F;--pinkline:rgba(184,32,127,.35);--gold:#8A6200;",
  "--goodbg:rgba(0,160,110,.14);--warnbg:rgba(184,32,127,.1);--btn:#100E1E;--btnink:#FFFFFF;--heat1:#E3DEFF;--heat2:#B9ADFF;--ring:#100E1E;",
  "--todaybar:linear-gradient(180deg,#8FD400,#19B8E0);--todayglow:none;--g1:rgba(139,124,255,.42);--g2:rgba(92,225,255,.14);--g3:rgba(255,155,220,.5);--gg1:rgba(255,200,90,.4);--gg2:rgba(200,255,77,.12);",
  "--dock:#FFFFFF;--dockshadow:0 14px 36px rgba(40,30,90,.22),inset 0 0 0 1px rgba(16,14,30,.06);--shadow:0 -1px 0 rgba(16,14,30,.06),0 -24px 60px rgba(40,30,90,.3);--flowa:#E2A300;--flowb:#5FAF00;--dot:#FFFFFF;--cshadow:rgba(40,30,90,.3);--tm:#DDF7EC;--tr:#FBE4F1}",
  "*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font-family:var(--kr);-webkit-text-size-adjust:100%;overscroll-behavior:none}",
  "button,input,textarea{font-family:inherit;color:inherit;font-size:inherit}",
  "button{border:none;background:none;padding:0;margin:0;cursor:pointer}",
  "h1,h2{margin:0}",
  ".n{font-family:var(--num)}.w{font-family:var(--kr);font-weight:800;margin-left:2px;font-size:.62em}",
  ".good{color:var(--good)}.warn{color:var(--warn)}.lime{color:var(--lime)}",
  "#app{position:fixed;inset:0;overflow:hidden}",
  "#view{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding-bottom:calc(124px + env(safe-area-inset-bottom))}",
  ".top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;padding:0 20px;margin-top:calc(10px + env(safe-area-inset-top))}",
  ".seg{display:flex;padding:4px;border-radius:26px;background:var(--raise);flex:none}",
  ".seg button{height:44px;padding:0 20px;border-radius:22px;color:var(--sub);font-size:15px;font-weight:700;white-space:nowrap}",
  ".seg button.on{background:var(--btn);color:var(--btnink);font-weight:800}",
  ".seg.sm{padding:3px;border-radius:24px}.seg.sm button{height:40px;border-radius:20px;padding:0 14px;font-size:13px}",
  ".seg.wide{flex:1}.seg.wide button{flex:1}",
  ".rb{width:48px;height:48px;border-radius:24px;background:var(--raise);display:flex;align-items:center;justify-content:center;flex:none;color:var(--ink)}",
  ".rb[disabled]{opacity:.35}.rb.on{background:var(--btn);color:var(--btnink)}",
  ".mnav{display:flex;align-items:center;gap:8px;height:52px;padding:0 20px;margin-top:8px}",
  ".mnav b{flex:1;text-align:center;font-size:19px;font-weight:800;letter-spacing:-.02em}",
  ".lbar{display:flex;align-items:center;gap:10px;padding:10px 20px 0}",
  ".search{display:flex;align-items:center;gap:10px;height:48px;margin:10px 20px 0;padding:0 16px;border-radius:24px;background:var(--raise);color:var(--sub)}",
  ".search input{flex:1;min-width:0;height:44px;border:none;outline:none;background:transparent;color:var(--ink);font-size:16px;-webkit-appearance:none}",
  ".search input::placeholder,.fld::placeholder{color:var(--sub);opacity:.8}",
  "/* 카드가 떠 있는 무대 */",
  "/* 카드 아래 빛은 잘라내지 않고 아래 글자 뒤까지 스르르 옅어지게 둡니다 (잘라내면 가로줄이 생깁니다) */",
  ".stage{position:relative;height:290px;overflow-x:clip;pointer-events:none}",
  ".hwrap{position:absolute;left:50%;top:0;width:390px;height:290px;margin-left:-195px}",
  ".hwrap>i{position:absolute;display:block;border-radius:50%}",
  ".aura{left:30px;top:28px;width:330px;height:240px;background:radial-gradient(closest-side,var(--g1),var(--g2) 60%,rgba(127,127,160,0));filter:blur(6px)}",
  ".aura.au{background:radial-gradient(closest-side,var(--gg1),var(--gg2) 60%,rgba(127,127,160,0))}",
  ".under{left:-5px;top:110px;width:400px;height:270px;background:radial-gradient(closest-side,rgba(139,124,255,.46),rgba(139,124,255,.17) 55%,rgba(139,124,255,0))}",
  ".under.au{background:radial-gradient(closest-side,var(--gg1),rgba(255,217,138,.1) 55%,rgba(255,217,138,0))}",
  ".floorg{left:70px;top:248px;width:250px;height:30px;background:radial-gradient(closest-side,var(--g3),rgba(255,155,220,0));filter:blur(4px)}",
  ".hcard{position:absolute;overflow:hidden}",
  ".hcard.back{left:122px;top:30px;width:232px;height:146px;border-radius:18px;padding:16px;box-shadow:0 18px 40px var(--cshadow);font-size:13px;font-weight:800;letter-spacing:.04em;text-align:right;transform:perspective(900px) rotateY(20deg) rotateX(10deg) rotateZ(13deg);animation:sway2 7s ease-in-out infinite alternate}",
  ".hcard.front{left:44px;top:70px;width:292px;height:184px;border-radius:22px;padding:18px 20px;transform:perspective(900px) rotateY(-24deg) rotateX(13deg) rotateZ(-9deg);animation:sway 6s ease-in-out infinite alternate}",
  ".holo{color:#14122B;background:repeating-linear-gradient(115deg,rgba(255,255,255,.22) 0 2px,rgba(255,255,255,0) 2px 8px),var(--holo)}",
  ".front.holo{box-shadow:0 1px 0 #E6DCFF,0 2px 0 #CFC2FA,0 3px 0 #B9ABF0,0 4px 0 #A395E3,inset 0 0 0 1.5px rgba(255,255,255,.75)}",
  ".gold{color:#FFD98A;background:repeating-linear-gradient(115deg,rgba(255,217,138,.13) 0 2px,rgba(255,217,138,0) 2px 8px),linear-gradient(135deg,#0E0E16,#2E2E46 45%,#0B0B12)}",
  ".front.gold{box-shadow:0 1px 0 #C9A85A,0 2px 0 #A88A45,0 3px 0 #8A7035,0 4px 0 #6E5928,inset 0 0 0 1.5px rgba(255,217,138,.8)}",
  ".back.dark{background:linear-gradient(135deg,#23233A,#4A4A6A 45%,#14141F);border:1px solid rgba(255,255,255,.22);color:#FFD98A}",
  ".back.holo{opacity:.85}",
  ".sweep{position:absolute;top:-20px;left:0;width:34%;height:240px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0));transform:translateX(-140%) skewX(-20deg);animation:sweep 4.5s ease-in-out infinite}",
  ".gold .sweep{background:linear-gradient(90deg,rgba(255,235,180,0),rgba(255,235,180,.5),rgba(255,235,180,0))}",
  ".hcard .c1,.hcard .c2,.hcard .c3{position:relative;display:flex;justify-content:space-between}",
  ".hcard .c1{align-items:flex-start;font-size:16px;font-weight:800;letter-spacing:.02em}",
  ".hcard .c2{align-items:center;margin-top:12px}.hcard .c3{align-items:flex-end;margin-top:14px}",
  ".emv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:42px;height:32px;border-radius:7px;background:linear-gradient(135deg,#FFF1B8,#E2B24A 55%,#FFE9A0);box-shadow:inset 0 0 0 1px rgba(120,80,0,.45)}",
  ".emv i{display:block;border-right:1px solid rgba(120,80,0,.45)}.emv i:last-child{border:0}",
  ".hcard .c3 div>span{display:block;font-size:12px;font-weight:700}.hcard .c3 b{display:block;font-weight:800;letter-spacing:-.02em;line-height:1.25;white-space:nowrap}.hcard .c3 b .w{font-size:15px}.gold .c3 b{color:#FFF4D6}",
  ".hcard .c3 em{font-style:normal;font-size:12px;font-weight:700;padding-bottom:5px}",
  ".tw{position:absolute;animation:tw 1.6s ease-in-out infinite alternate}",
  ".mn{overflow:visible;flex:none;display:block}.mn.glow{filter:drop-shadow(0 0 7px rgba(170,255,120,.45))}",
  ".blink{animation:blink 4.6s infinite;transform-origin:50% 60%}",
  "@keyframes sway{from{transform:perspective(900px) rotateY(-24deg) rotateX(13deg) rotateZ(-9deg)}to{transform:perspective(900px) rotateY(-8deg) rotateX(8deg) rotateZ(-5deg) translateY(-8px)}}",
  "@keyframes sway2{from{transform:perspective(900px) rotateY(20deg) rotateX(10deg) rotateZ(13deg)}to{transform:perspective(900px) rotateY(10deg) rotateX(6deg) rotateZ(9deg) translateY(6px)}}",
  "@keyframes sweep{from{transform:translateX(-140%) skewX(-20deg)}to{transform:translateX(260%) skewX(-20deg)}}",
  "@keyframes tw{from{opacity:.25;transform:scale(.7)}to{opacity:1;transform:scale(1.1)}}",
  "@keyframes blink{0%,91%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}",
  ".hero{position:relative;z-index:1;text-align:center;padding:0 16px}",
  ".hero .l{font-size:14px;font-weight:500;color:var(--sub)}",
  ".hero h1{margin-top:2px;font-family:var(--num);font-weight:800;letter-spacing:-.03em;line-height:1.15;white-space:nowrap}",
  ".hero h1 .w{font-size:.52em;margin-left:3px}",
  ".hero .s{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:14px;font-weight:700;color:var(--sub)}",
  ".hero .s.good{color:var(--good)}",
  ".hero .s.pill{margin-top:8px;padding:7px 14px;border-radius:16px;background:var(--goodbg);color:var(--good);font-weight:800}.hero .s.pill.bad{background:var(--warnbg);color:var(--warn)}",
  ".duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:18px 20px 0}",
  ".duo.one{grid-template-columns:minmax(0,1fr)}",
  ".tile{display:block;padding:14px 16px;border-radius:20px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);text-align:left;min-width:0}",
  ".tile.mint{background:linear-gradient(160deg,var(--tm),var(--card) 70%)}.tile.rose{background:linear-gradient(160deg,var(--tr),var(--card) 70%)}.tile.hi{box-shadow:inset 0 0 0 1px var(--limeline)}.tile.bad{box-shadow:inset 0 0 0 1px var(--pinkline)}",
  ".tile>span{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--sub)}",
  ".tile>b{display:block;margin-top:4px;font-family:var(--num);font-size:17px;font-weight:800;white-space:nowrap}.tile>b .w{font-size:13px}",
  ".tile>small{display:block;margin-top:3px;font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".sayrow{padding:12px 20px 0}",
  ".say{width:100%;min-height:52px;padding:8px 16px;border-radius:26px;background:var(--raise);display:flex;align-items:center;gap:12px;font-size:15px;font-weight:700;text-align:left}",
  ".say>span{flex:1;min-width:0}",
  ".say.act{justify-content:center;background:var(--btn);color:var(--btnink);font-weight:800}",
  ".card{margin:12px 12px 0;padding:20px 18px 18px;border-radius:28px;background:var(--card)}",
  ".card.first{margin-top:18px}",
  ".ch{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px}",
  ".ch h2,.sec h2{font-size:17px;font-weight:800}",
  ".ch>span,.sec>span{font-size:13px;color:var(--sub);white-space:nowrap}.ch>span b{color:var(--ink);font-weight:700}.ch>span .n{font-size:12px}",
  ".sec{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px;padding:24px 20px 0}",
  ".rows{padding:6px 20px 0}",
  ".wk{position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;align-items:end;height:136px;margin-top:14px}",
  ".wk>button{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;min-width:0;height:136px}",
  ".wk i{display:block;width:100%;border-radius:10px;background:var(--bar)}",
  ".wk i.z{height:8px;border-radius:4px;background:var(--base)}",
  ".wk i.t{background:var(--todaybar);box-shadow:var(--todayglow)}",
  ".wk span{font-size:12px;line-height:16px;color:var(--sub)}.wk .on span{font-weight:800;color:var(--ink)}",
  ".wk em{font-style:normal;font-family:var(--num);font-size:10px;font-weight:700;color:var(--lime);white-space:nowrap}",
  ".wk u{position:absolute;left:0;right:0;border-top:1.5px dashed var(--dash)}",
  ".chart{display:block;width:100%;height:auto;margin-top:12px;touch-action:pan-y}",
  ".chart text{font-family:var(--kr)}",
  ".cx3{position:relative;height:18px;margin-top:4px;font-size:12px;color:var(--sub)}",
  ".cx3 span{position:absolute;top:0;white-space:nowrap}",
  ".fc{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:12px 14px;border-radius:16px;background:var(--raise);font-size:14px;font-weight:500;width:100%;text-align:left}",
  ".fc b{font-weight:800}.tag{flex:none;padding:5px 10px;border-radius:12px;background:var(--goodbg);color:var(--good);font-size:12px;font-weight:800}.tag.bad{background:var(--warnbg);color:var(--warn)}",
  ".note{font-size:12px;line-height:1.55;color:var(--sub)}",
  ".ucards{display:flex;gap:10px;padding:12px 20px 4px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-left:20px;scrollbar-width:none}",
  ".ucards::-webkit-scrollbar,.chips::-webkit-scrollbar{display:none}",
  ".ucard{width:268px;flex:none;padding:16px;border-radius:24px;background:var(--card);box-shadow:inset 0 0 0 1px var(--pinkline);scroll-snap-align:start}",
  ".ucards.one .ucard{width:100%}",
  ".uh{display:flex;align-items:center;gap:12px;width:100%;text-align:left}.uh .rt b{font-size:15px}.uh .rt span{font-size:12px}",
  ".ua{margin-top:10px;font-family:var(--num);font-size:20px;font-weight:800}.ua .w{font-size:14px}",
  ".ub{display:flex;gap:6px;margin-top:12px}",
  ".qb{height:44px;padding:0 14px;border-radius:22px;background:var(--raise);font-size:14px;font-weight:700;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}.qb.p{color:#14122B;font-weight:800}",
  ".row{display:flex;align-items:center;gap:14px;min-height:64px;width:100%;text-align:left;padding:8px 0}",
  ".chip{width:48px;height:48px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:none}",
  ".chip.md{width:40px;height:40px;border-radius:14px}.chip.sm{width:32px;height:32px;border-radius:11px}.chip.lg{width:56px;height:56px;border-radius:19px}.chip.u{width:44px;height:44px;border-radius:15px}",
  ".rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}",
  ".rt b{font-size:16px;font-weight:800;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rt span{font-size:13px;line-height:1.3;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rt em{font-style:normal;font-size:12px;font-weight:700;color:var(--good);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rt em.au{color:var(--gold)}",
  ".rt .un{color:var(--pink);font-weight:700}",
  ".ra{font-family:var(--num);font-size:14px;font-weight:700;flex:none;white-space:nowrap}.ra .w{font-size:12px}",
  ".ra.plus{color:var(--good)}.cx b,.cx .ra{text-decoration:line-through;opacity:.55}",
  ".more{display:block;width:100%;height:44px;font-size:13px;font-weight:800;color:var(--accent);text-align:left}",
  "#dock:empty{display:none}",
  ".boot{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 34px 80px;text-align:center;color:var(--sub);font-size:14px;line-height:1.55}",
  ".boot b{color:var(--ink);font-size:18px;font-weight:800;margin-top:14px}",
  ".empty{display:flex;flex-direction:column;align-items:center;gap:14px;padding:34px 24px 10px;color:var(--sub);font-size:14px;text-align:center;line-height:1.55}",
  ".tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px 12px 0}",
  ".tiles div{padding:14px 8px 14px 12px;border-radius:20px;background:var(--card);min-width:0}",
  ".tiles span{display:block;font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".tiles b{display:block;margin-top:6px;font-family:var(--num);font-size:11.5px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}",
  "/* 통계 */",
  ".donut{position:relative;width:176px;height:176px;margin:6px auto 0}",
  ".donut svg{display:block}",
  ".dc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center}",
  ".dc span{font-size:11px;color:var(--sub)}.dc b{font-family:var(--num);font-size:17px;font-weight:800;letter-spacing:-.03em;white-space:nowrap}.dc b .w{font-size:11px}",
  ".dc em{font-style:normal;padding:3px 9px;border-radius:10px;background:var(--goodbg);color:var(--good);font-size:11px;font-weight:800}.dc em.bad{background:var(--warnbg);color:var(--warn)}",
  ".lg2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px;margin-top:12px}",
  ".lg2 button{display:flex;align-items:center;gap:8px;height:36px;font-size:13px;font-weight:700;text-align:left;min-width:0}",
  ".lg2 i,.pay i.d,.cap i{display:block;width:10px;height:10px;border-radius:4px;flex:none}",
  ".lg2 b{flex:1;min-width:0;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lg2 span{font-family:var(--num);font-size:11px;color:var(--sub)}",
  ".days{display:flex;align-items:flex-end;gap:2px;height:96px;margin-top:14px;border-bottom:1px solid var(--line2)}",
  ".days button{flex:1;min-width:0;height:96px;display:flex;align-items:flex-end}.days i{display:block;width:100%;border-radius:3px 3px 0 0;background:var(--vio)}",
  ".days i.e{height:2px;background:var(--track)}.days i.mx{background:var(--pink)}.days i.td{background:var(--todaybar)}",
  ".cap{display:flex;align-items:center;gap:8px;margin-top:12px;padding:10px 14px;border-radius:16px;background:var(--raise);font-size:13px;color:var(--sub)}.cap b{color:var(--ink)}",
  ".cat{display:block;width:100%;text-align:left;padding:10px 0}",
  ".cat .ct{display:flex;align-items:center;gap:10px}",
  ".bar{display:block;height:8px;margin-top:8px;border-radius:4px;background:var(--track);overflow:hidden}.bar i{display:block;height:8px;border-radius:4px;background:var(--vio)}",
  ".bar.pv{height:5px;margin-top:4px;background:transparent}.bar.pv i{height:5px;background:var(--bar)}",
  ".dl{display:block;margin-top:6px;font-style:normal;font-size:12px;font-weight:700;color:var(--sub)}",
  ".rank{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 0}",
  ".rank>i{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:13px;background:var(--holo2);color:#14122B;font-family:var(--num);font-style:normal;font-size:13px;font-weight:800;flex:none}",
  ".rank .rt .bar{margin-top:6px;height:5px}.rank .rt .bar i{height:5px}",
  ".stack{display:flex;gap:3px;height:14px;margin-top:14px}.stack i{display:block;border-radius:7px;min-width:6px}",
  ".pay{display:flex;align-items:center;gap:10px;min-height:44px;width:100%;text-align:left}",
  ".pay b{flex:1;min-width:0;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pay>em{width:38px;text-align:right;font-size:12px;color:var(--sub);font-style:normal}",
  ".prod{display:block;margin-top:16px}",
  ".prod .p1{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.prod .p1 b{font-size:15px;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".prod .p2{font-size:12px;color:var(--sub);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".prod .p3{display:flex;align-items:center;gap:10px;margin-top:8px}.prod .p3 .bar{flex:1;height:10px;margin:0;border-radius:5px}.prod .p3 .bar i{height:10px;border-radius:5px}",
  ".prod .p3 em{flex:none;width:74px;text-align:right;font-style:normal;font-size:12px;font-weight:700}",
  "/* 달력 */",
  ".cal{margin:12px 12px 0;padding:16px 12px 14px;border-radius:28px;background:var(--card)}",
  ".cal .g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;text-align:center}",
  ".cal .h{font-size:12px;font-weight:700;color:var(--sub);padding-bottom:8px}",
  ".cal button{position:relative;height:46px;border-radius:14px;font-size:14px;font-weight:800}",
  ".cal button.h1{background:var(--heat1)}.cal button.h2{background:var(--heat2)}.cal button.h3{background:#8B7CFF;color:#14122B}.cal button.h4{background:#FF7AD9;color:#14122B}",
  ".cal button.fu{color:var(--dim);font-weight:500}",
  ".cal button.on{box-shadow:0 0 0 2.5px var(--ring)}",
  ".cal button.qd::after{content:\"\";position:absolute;left:50%;bottom:6px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--good)}",
  ".cal .lg{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding:0 6px;font-size:12px;color:var(--sub)}",
  ".cal .lg i{display:inline-block;width:14px;height:14px;border-radius:5px;margin-left:4px;vertical-align:-2px}",
  ".cal .lg b{color:var(--good);font-weight:800}",
  ".dayh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:22px 20px 0}",
  ".dayh h2{font-size:17px;font-weight:800}.dayh span{font-size:13px;color:var(--sub);white-space:nowrap}.dayh span b{color:var(--ink);font-weight:700}",
  ".ledger{width:100%;border-collapse:separate;border-spacing:0;margin-top:10px}",
  ".ledger th,.ledger td{padding:13px 6px;text-align:right;border-bottom:1px solid var(--track);font-family:var(--num);font-size:12px;font-weight:700;white-space:nowrap}",
  ".ledger thead th{padding:0 6px 10px;font-family:var(--kr);font-weight:700;color:var(--sub)}",
  ".ledger th:first-child{text-align:left}.ledger tbody th{font-family:var(--kr);font-size:15px;white-space:normal}",
  "/* 설정 */",
  ".box{margin:12px 12px 0;padding:20px 18px 18px;border-radius:28px;background:var(--card);display:flex;flex-direction:column;gap:12px}",
  ".box h2{font-size:17px;font-weight:800}",
  ".line{display:flex;align-items:center;gap:10px;min-height:44px}",
  ".line>b{flex:1;min-width:0;font-size:15px;font-weight:700}.line>span{font-size:14px;color:var(--sub)}",
  ".line small{display:block;font-size:12px;font-weight:400;color:var(--sub);margin-top:3px}",
  ".line.in{margin-top:-6px;padding-left:2px}.line.in>span{flex:1;font-size:13px}",
  ".fld{height:46px;padding:0 14px;border-radius:14px;border:none;outline:none;background:var(--raise);color:var(--ink);font-size:16px;font-weight:700;min-width:0;width:100%;-webkit-appearance:none}",
  ".fld.num{font-family:var(--num);font-size:16px;text-align:right;letter-spacing:-.03em}",
  ".fld.mini{width:168px;flex:none;height:44px}.fld.tiny{width:64px;flex:none;height:44px;text-align:center;padding:0 6px}",
  "textarea.fld{height:110px;padding:12px;font-weight:400;resize:none}",
  ".b{flex:1;min-width:0;height:48px;padding:0 12px;border-radius:24px;background:var(--raise);color:var(--ink);font-size:14px;font-weight:800;white-space:nowrap}",
  ".b.p{background:var(--btn);color:var(--btnink)}.b.big{height:52px;border-radius:26px;font-size:15px}.b.dng{color:var(--warn)}.b.g{color:var(--good)}",
  ".btns{display:flex;gap:8px}",
  ".link{height:44px;padding:0 4px;color:var(--accent);font-size:14px;font-weight:800;align-self:flex-start}",
  ".tog{width:50px;height:30px;padding:3px;border-radius:15px;background:var(--track);display:flex;flex:none}",
  ".tog i{display:block;width:24px;height:24px;border-radius:50%;background:#FFF;transition:transform .2s}.tog.on{background:var(--vio)}.tog.on i{transform:translateX(20px)}",
  "/* 아래에서 올라오는 시트 */",
  "#app::before{content:\"\";position:fixed;inset:0;z-index:19;background:radial-gradient(70% 34% at 50% 26%,rgba(139,124,255,.36),rgba(5,5,11,0) 75%),#05050B;opacity:0;pointer-events:none;transition:opacity .45s}",
  "#app.solo::before{opacity:1;pointer-events:auto;transition:none}",
  "#dim{position:fixed;inset:0;z-index:20;background:rgba(4,4,10,.55);opacity:0;pointer-events:none;transition:opacity .3s}",
  "#dim.on{opacity:1;pointer-events:auto}",
  "#pophead{position:fixed;left:0;right:0;top:60px;z-index:21;text-align:center;color:#F5F5FA;opacity:0;pointer-events:none}",
  "#pophead.on{opacity:1;transition:opacity .4s .3s}",
  "#pophead>span{display:block;font-size:14px;font-weight:700;color:#A9A9C2}#pophead b{display:block;margin-top:4px;font-size:38px;font-weight:800;letter-spacing:-.03em;white-space:nowrap}#pophead b .w{font-size:21px}",
  "#peek{position:fixed;left:50%;margin-left:-84px;bottom:0;z-index:21;pointer-events:none;opacity:0;transform:translateY(70%);transition:none}",
  "#peek.on{opacity:1;transform:none;transition:transform .5s cubic-bezier(.2,.85,.25,1) .32s,opacity .2s .32s}",
  "#app.roomy #sheet .sh .ra{display:none}#app.solo #peek .mn.glow{filter:drop-shadow(0 0 14px rgba(200,255,77,.6))}",
  "#sheet{position:fixed;left:0;right:0;bottom:var(--kb);z-index:22;max-height:calc(90% - var(--kb));overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 20px calc(22px + env(safe-area-inset-bottom));border-radius:34px 34px 0 0;background:var(--sheet);box-shadow:var(--shadow);display:flex;flex-direction:column;transform:translateY(105%);visibility:hidden;transition:transform .45s cubic-bezier(.2,.85,.25,1),visibility 0s .45s}",
  "#sheet.on{transform:none;visibility:visible;transition:transform .45s cubic-bezier(.2,.85,.25,1)}",
  "#sheet{overscroll-behavior:none}",
  "#sheet>*{flex:none}",
  ".sx{position:absolute;top:10px;right:12px;background:var(--raise2)}",
  ".logi i{font-style:normal;color:var(--sub)}",
  "#sheet .fld,#sheet .seg.sm,#sheet .b{background-color:var(--raise2)}#sheet .b.p{background:var(--btn)}",
  ".grab{align-self:center;width:56px;height:6px;border-radius:3px;background:var(--holo3)}",
  ".bubble{align-self:center;margin-top:16px;padding:10px 18px;border-radius:22px;background:var(--raise2);font-size:14px;font-weight:700;text-align:center}",
  ".sh{display:flex;align-items:center;gap:14px;margin-top:18px}",
  ".sh .rt b{font-size:20px;font-weight:800;letter-spacing:-.02em}.sh .rt span{font-size:13px}",
  ".sh .ra{font-size:20px;font-weight:800}.sh .ra.long{font-size:16px}",
  ".imp{margin-top:16px;padding:14px 16px;border-radius:20px;background:var(--raise)}",
  ".imp .i1{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:13px;color:var(--sub)}.imp .i1 b{font-family:var(--num);font-size:14px;color:var(--lime)}.imp .i1 b.warn{color:var(--warn)}",
  ".imp .i2{display:flex;gap:3px;height:12px;margin-top:10px}.imp .i2 i{display:block;border-radius:6px;min-width:6px}.imp .i2 .a{background:var(--vio)}.imp .i2 .b2{background:#FF7AD9;box-shadow:0 0 12px rgba(255,122,217,.7)}.imp .i2 .c{flex:1;background:var(--track);min-width:0}",
  ".imp .i3{display:flex;gap:14px;margin-top:8px;font-size:12px;color:var(--sub)}.imp .i3 i{display:inline-block;width:8px;height:8px;border-radius:4px;margin-right:5px}",
  ".q{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:20px}",
  ".q b{font-size:17px;font-weight:800}.q span{font-size:12px;color:var(--sub)}",
  ".cgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}",
  ".cgrid.three{grid-template-columns:repeat(3,minmax(0,1fr))}",
  ".cc{position:relative;height:84px;border-radius:22px;background:var(--raise2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:700;white-space:nowrap;min-width:0}",
  ".cc.on{font-weight:800}",
  ".cc .rec{position:absolute;top:-8px;right:-4px;padding:2px 8px;border-radius:10px;color:#14122B;font-size:11px;font-weight:800}",
  ".chips{display:flex;gap:8px;margin:12px -20px 0;padding:0 20px;overflow-x:auto;scrollbar-width:none}",
  ".pc{flex:none;height:44px;padding:0 16px;border-radius:22px;background:var(--raise2);font-size:14px;font-weight:700;white-space:nowrap}",
  ".acts{display:flex;gap:8px;margin-top:16px}",
  ".st{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;min-height:36px}",
  ".st>span{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700}",
  ".st button{height:44px;padding:0 4px;color:var(--accent);font-size:13px;font-weight:800;white-space:nowrap}",
  ".items{display:flex;flex-direction:column;gap:8px;margin-top:10px}",
  ".items>div,.two{display:flex;gap:8px}",
  ".items label,.two label{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}",
  ".items label span,.lab{font-size:12px;font-weight:700;color:var(--sub)}",
  ".items .q2{flex:none;width:70px}.items .a2{flex:none;width:122px}.items .fld{padding:0 10px}.items .num{font-size:16px}",
  ".form{display:flex;flex-direction:column;gap:6px;margin-top:14px}",
  ".form .lab{margin-top:8px}.form .two .lab{margin-top:8px}",
  ".stitle{font-size:19px;font-weight:800;margin-top:16px}",
  ".list2{display:flex;flex-direction:column}",
  ".list2>div{display:flex;align-items:center;gap:10px;min-height:48px;border-bottom:1px solid var(--track);font-size:14px}",
  ".list2 b{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".list2 span{color:var(--sub);font-size:13px;flex:none}",
  ".x{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--sub);flex:none}",
  ".dots{display:flex;flex-wrap:wrap;gap:8px}",
  ".dots button{width:44px;height:44px;border-radius:14px;background:var(--raise2);display:flex;align-items:center;justify-content:center;border:2px solid transparent}",
  ".dots button.on{border-color:var(--accent)}",
  ".dots .cd{display:block;width:20px;height:20px;border-radius:50%}",
  ".logi{padding:10px 0;border-bottom:1px solid var(--track);font-size:12px;line-height:1.5;white-space:pre-wrap;word-break:break-all}",
  ".logi b{display:block;font-size:13px}.logi span{color:var(--sub)}",
  "ol.steps{margin:8px 0 0;padding-left:20px;font-size:14px;line-height:1.65}ol.steps li span{color:var(--sub);font-size:12.5px}",
  "ol.steps li{margin-bottom:6px}",
  "/* 탭 */",
  "#dock{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));z-index:10;width:312px;height:64px;margin-left:-156px;padding:0 8px;border-radius:32px;background:var(--dock);display:flex;align-items:center;justify-content:space-between;box-shadow:var(--dockshadow)}",
  "#dock button{width:56px;height:48px;display:flex;align-items:center;justify-content:center;gap:8px;color:var(--sub);font-size:15px;font-weight:800;border-radius:24px;white-space:nowrap}",
  "#dock button.on{width:auto;padding:0 18px;background:var(--holo2);color:#14122B}",
  "#dock.biz button.on{background:var(--goldg)}",
  "#toast{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));z-index:30;transform:translate(-50%,-120px);max-width:86%;padding:12px 18px;border-radius:22px;background:var(--btn);color:var(--btnink);font-size:14px;font-weight:800;text-align:center;transition:transform .3s;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.3)}",
  "#toast.on{transform:translate(-50%,0)}",
  "@media (prefers-reduced-motion:reduce){.hcard,.sweep,.tw,.blink{animation:none}#sheet,#sheet.on,#dim,#peek,#peek.on,#pophead.on,#toast,.tog i{transition:none}}",
  "/* ---------- 재고 관제센터에만 있는 것 (나머지는 가계부와 같은 모양) ---------- */",
  ":root{--num:var(--kr)}",
  "[data-theme=dark]{--cp:#8B7CFF;--ib:#10A3C6;--wh:#C98F24}",
  "#dock button.on{background:var(--btn);color:var(--btnink)}",
  ".grab{background:var(--line2)}",
  ".rank>i{background:var(--raise);color:var(--ink);font-size:15px}",
  ".n,.ra,.tile>b,.tiles b{font-variant-numeric:tabular-nums}",
  ".ra{font-size:15px;font-weight:800}.ra .w{font-size:12px}",
  ".tiles b{font-size:15px}",
  ".top{align-items:flex-start;margin-top:calc(14px + env(safe-area-inset-top))}",
  ".hd b{display:block;font-size:22px;font-weight:800;letter-spacing:-.03em;line-height:1.25}",
  ".hd span{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:13px;font-weight:600;color:var(--sub)}",
  ".hd span i{width:7px;height:7px;border-radius:50%;background:var(--good);flex:none}.hd span i.old{background:var(--warn)}",
  ".sum{display:block;width:calc(100% - 24px);text-align:left;margin-top:14px;color:var(--ink);font-family:var(--kr)}",
  ".sum .r1{display:flex;align-items:center;gap:12px}",
  ".sum .tx{flex:1;min-width:0}",
  ".sum .l{font-size:13px;font-weight:700;color:var(--sub)}",
  ".sum .v{font-size:40px;font-weight:800;letter-spacing:-.03em;line-height:1.15;margin-top:2px;white-space:nowrap}",
  ".sum .v small{font-size:20px;font-weight:800;margin-left:2px}",
  ".sum .a{font-size:13.5px;font-weight:700;margin-top:6px;color:var(--c);line-height:1.45}",
  ".sum3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}",
  ".sum3 span{display:block;font-size:12px;font-weight:700;color:var(--sub)}",
  ".sum3 b{display:block;font-size:16px;font-weight:800;margin-top:3px;white-space:nowrap}",
  "[data-theme=light]{--cp:#6B57E8;--ib:#0FA3C7;--wh:#D99A00}",
  ".tools{display:flex;gap:8px;flex:none}",
  ".ttl{font-size:24px;font-weight:800;letter-spacing:-.03em;line-height:48px}",
  ".sec h2{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sec>span{flex:none}",
  ".tiles b .w{display:inline;font-size:.8em;color:inherit;margin-top:0}",
  ".tiles.four{grid-template-columns:repeat(4,minmax(0,1fr));padding:16px 12px 0}",
  ".tiles.four div{padding:14px 4px 13px;text-align:center}",
  ".tiles.four b{font-size:22px;margin-top:0;color:var(--c)}",
  ".tiles.four span{margin-top:6px}",
  ".tiles.four .z b{color:var(--dim)}",
  ".s-crit{--c:var(--warn)}.s-ser{--c:var(--gold)}.s-warn{--c:var(--accent)}.s-move{--c:var(--good)}.s-surge{--c:var(--lime)}.s-stop,.s-ok{--c:var(--sub)}",
  ".chip.sc{background:color-mix(in srgb,var(--c) 18%,transparent)}",
  ".ra.fig{font-size:17px;font-weight:800;color:var(--c);text-align:right}",
  ".ra.fig small{display:block;font-family:var(--kr);font-size:11px;font-weight:700;color:var(--sub);margin-top:2px}",
  ".s-ok .ra.fig{color:var(--ink)}",
  ".row.idle{opacity:.5}",
  ".bar.mix{display:flex;gap:2px;background:none}",
  ".bar.mix i{min-width:3px}",
  ".bar.mix.empty{background:var(--track)}",
  ".lg3{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:16px;font-size:12px;font-weight:700;color:var(--sub)}",
  ".lg3 span{display:flex;align-items:center;gap:6px}",
  ".lg3 i{width:9px;height:9px;border-radius:3px;display:block}",
  ".lg3 i.m{width:3px;height:12px;border-radius:2px;background:var(--ink)}",
  ".fps{display:flex;gap:8px;padding:14px 20px 0;overflow-x:auto;scrollbar-width:none}.fps::-webkit-scrollbar{display:none}",
  ".fp{flex:none;height:40px;padding:0 15px;border-radius:20px;background:var(--raise);color:var(--sub);font-size:13px;font-weight:700;white-space:nowrap}",
  ".fp b{font-family:var(--num);font-size:12px;margin-left:6px;font-weight:700}",
  ".fp.on{background:var(--btn);color:var(--btnink);font-weight:800}",
  ".qty{display:flex;gap:10px}.qty u{text-decoration:none;display:inline-flex;align-items:center;gap:4px}.qty u:before{content:\"\";width:6px;height:6px;border-radius:2px;background:var(--k)}",
  ".prod .p3 .bar.run{position:relative;overflow:visible;background:var(--track)}",
  ".prod .p3 .bar.run>span{display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden}",
  ".prod .p3 .bar.run>u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--ink)}",
  ".bigm{margin-top:10px;font-family:var(--num);font-size:28px;font-weight:800;letter-spacing:-.03em}.bigm .w{font-size:15px}",
  ".kv{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:42px;font-size:14px;border-top:1px solid var(--line)}",
  ".kv:first-child{border-top:0}",
  ".kv>span{color:var(--sub);font-weight:700;display:flex;align-items:center;gap:8px}.kv>span i{width:9px;height:9px;border-radius:3px;display:block}",
  ".kv b{font-family:var(--num);font-size:15px;font-weight:800;white-space:nowrap}.kv b .w{font-size:12px}",
  ".blk{margin-top:18px;padding:16px;border-radius:22px;background:var(--raise2)}",
  ".blk h3{margin:0 0 6px;font-size:13px;font-weight:800;color:var(--sub)}",
  ".blk p{margin:10px 0 0;font-size:13px;line-height:1.55;color:var(--sub)}.blk p b{color:var(--ink)}",
  ".t3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px}",
  ".t3 div{padding:13px 12px;border-radius:18px;background:var(--raise2);min-width:0}",
  ".t3 div>span{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}.t3 div>span i{width:8px;height:8px;border-radius:3px;display:block}",
  ".t3 b{display:block;margin-top:6px;font-family:var(--num);font-size:22px;font-weight:800;letter-spacing:-.02em}",
  ".ed{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:54px}",
  ".ed label{font-size:14px;font-weight:700;color:var(--sub)}",
  ".ed .f{display:flex;align-items:center;gap:6px}",
  ".ed .fld{width:104px}#sheet .ed .fld{background-color:var(--track)}",
  ".ed .stp{width:46px;height:46px;border-radius:14px;background:var(--track);color:var(--ink);font-size:20px;font-weight:800;flex:none}",
  ".ed .u{width:16px;font-size:13px;font-weight:700;color:var(--sub)}",
  "#load{position:fixed;inset:0;z-index:26;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center;background:radial-gradient(70% 34% at 50% 40%,rgba(139,124,255,.36),rgba(5,5,11,0) 75%),rgba(5,5,11,.94);color:#F5F5FA}",
  "#app.loading #load{display:flex}",
  "#load b{font-size:19px;font-weight:800;margin-top:8px}",
  "#load span{font-size:14px;line-height:1.6;color:#A9A9C2}",
  "#load em{font-style:normal;font-size:13px;line-height:1.6;color:#FFD98A;display:none}",
  "#load.slow em{display:block}",
  ".empty.pad{padding-top:60px}",
  "</style>",
  "</head>",
  "<body>",
  "<div id=\"app\">",
  "<main id=\"view\"></main>",
  "<nav id=\"dock\" aria-label=\"탭\"></nav>",
  "<div id=\"dim\" data-act=\"close\"></div>",
  "<div id=\"sheet\" role=\"dialog\" aria-label=\"자세히\"></div>",
  "<div id=\"load\" role=\"status\"></div>",
  "<div id=\"toast\" role=\"status\"></div>",
  "</div>",
  "<script>",
  "var BOOT = /*__DATA__*/null;",
  "// 매눈: 눈만 보이는 캐릭터 그림. 화면(ui.html)과 위젯용 PNG(tools/maenun-png.js)가 같이 씁니다.",
  "// mood: watch 지켜봄 | glare 경고 | pleased 만족 | rest 쉼",
  "// line: 눈꺼풀·테두리 색 (화이트 모드용).  \"\" 이면 테두리 없이 빛나게 (다크 모드용)",
  "// solid: [눈 색, 눈동자 색] 을 주면 한 가지 색으로 찍은 눈 (카드에 박힌 홀로그램용)",
  "var MAENUN_SEQ = 0;",
  "function maenunSVG(mood, w, line, cls, solid) {",
  "  var id = \"mn\" + (++MAENUN_SEQ);",
  "  var hot = mood === \"glare\";",
  "  var paint = solid ? solid[0] : 'url(#' + id + ')', eye = solid ? solid[1] : \"#0B0A14\";",
  "  var fill = 'fill=\"' + paint + '\"';",
  "  var ol = line ? ' stroke=\"' + line + '\" stroke-width=\"2.5\" stroke-linejoin=\"round\"' : \"\";",
  "  var lid = function (d, sw) { return line ? '<path d=\"' + d + '\" fill=\"none\" stroke=\"' + line + '\" stroke-width=\"' + sw + '\" stroke-linecap=\"round\"></path>' : \"\"; };",
  "  var pupil = function (cx, cy, rx, ry, hx, hy, hr) { return '<ellipse cx=\"' + cx + '\" cy=\"' + cy + '\" rx=\"' + rx + '\" ry=\"' + ry + '\" fill=\"' + eye + '\"></ellipse><circle cx=\"' + hx + '\" cy=\"' + hy + '\" r=\"' + hr + '\" fill=\"#FFFFFF\"></circle>'; };",
  "  var shapes = {",
  "    watch: '<path d=\"M8 14L52 26Q50 46 30 46Q10 44 8 14Z\" ' + fill + ol + '></path>' + pupil(34, 33, 4.5, 9, 31, 28, 2) + lid(\"M5 10L55 24\", 5),",
  "    glare: '<path d=\"M8 21L52 31Q50 45 32 45Q14 44 8 21Z\" ' + fill + ol + '></path>' + pupil(35, 36, 3.5, 6.5, 33, 32.5, 1.6) + lid(\"M4 15L56 29\", 6),",
  "    pleased: '<path d=\"M8 15L52 26Q53 37 46 40Q30 27 14 38Q8 30 8 15Z\" ' + fill + ol + '></path>' + pupil(33, 27.5, 4, 5.5, 31, 24.5, 1.7) + lid(\"M5 11L55 24\", 5),",
  "    rest: (line ? '<path d=\"M9 30L52 35\" fill=\"none\" stroke=\"' + line + '\" stroke-width=\"10\" stroke-linecap=\"round\"></path>' : \"\") + '<path d=\"M9 30L52 35\" fill=\"none\" stroke=\"' + paint + '\" stroke-width=\"5.5\" stroke-linecap=\"round\"></path>'",
  "  };",
  "  var one = shapes[mood] || shapes.watch;",
  "  return '<svg class=\"mn' + (line || solid ? \"\" : \" glow\") + (cls ? \" \" + cls : \"\") + '\" aria-hidden=\"true\" width=\"' + w + '\" height=\"' + Math.round(w * 56 / 120) + '\" viewBox=\"0 0 120 56\">' +",
  "    '<defs><linearGradient id=\"' + id + '\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"' + (hot ? \"#FF5C8A\" : \"#C8FF4D\") + '\"></stop><stop offset=\"1\" stop-color=\"' + (hot ? \"#FFB45C\" : \"#5EE6FF\") + '\"></stop></linearGradient></defs>' +",
  "    '<g>' + one + '</g><g transform=\"translate(120,0) scale(-1,1)\">' + one + '</g></svg>';",
  "}",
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
  "window.__reply = function(r){ var cb = CB[r.id]; delete CB[r.id]; if (cb) cb(r); return 1; };",
  "var rafN = 0, rafEnd = Date.now() + 30000, helloed = false, helloT = 0;",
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
  "document.addEventListener(\"visibilitychange\", function(){ if (document.hidden) return; holdUntil = Math.max(holdUntil, Date.now() + 1500); helloSoon(); flush(); });",
  "helloSoon();",
  "",
  "// ---------- 도구 ----------",
  "var $ = function(id){ return document.getElementById(id); };",
  "var esc = function(s){ return String(s === undefined || s === null ? \"\" : s).replace(/[&<>\"']/g, function(c){ return { \"&\": \"&amp;\", \"<\": \"&lt;\", \">\": \"&gt;\", '\"': \"&quot;\", \"'\": \"&#39;\" }[c]; }); };",
  "var won = function(n){ return Math.round(Number(n) || 0).toLocaleString(\"en-US\"); };",
  "var U = function(n, unit){ return won(n) + '<span class=\"w\">' + unit + \"</span>\"; };",
  "var man = function(v){ v = Number(v) || 0; return Math.abs(v) >= 1e8 ? (Math.round(v / 1e7) / 10) + \"억\" : Math.abs(v) >= 1e4 ? won(v / 1e4) + \"만\" : won(v); };",
  "var f1 = function(n){ return (Math.round(n * 10) / 10).toFixed(n >= 10 ? 0 : 1).replace(/\\.0$/, \"\"); };",
  "var days = function(d, plus){ if (d === null || d === undefined) return \"–\"; if (!isFinite(d)) return \"넉넉\"; if (plus && d >= plus) return plus + \"일+\"; return Math.floor(d) + \"일\"; };",
  "var isDark = function(){ return document.documentElement.dataset.theme === \"dark\"; };",
  "var eyes = function(mood, w, cls){ return maenunSVG(mood, w, isDark() ? \"\" : \"#100E1E\", cls); };",
  "var P = function(d){ return '<path d=\"' + d + '\"></path>'; };",
  "var svg = function(paths, color, size, sw){ return '<svg aria-hidden=\"true\" width=\"' + (size || 22) + '\" height=\"' + (size || 22) + '\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"' + (color || \"currentColor\") + '\" stroke-width=\"' + (sw || 1.8) + '\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex:none\">' + paths + \"</svg>\"; };",
  "var IC = {",
  "  sync: P(\"M20 11a8 8 0 0 0-14.5-4.5L4 8\") + P(\"M4 4v4h4\") + P(\"M4 13a8 8 0 0 0 14.5 4.5L20 16\") + P(\"M20 20v-4h-4\"),",
  "  moon: P(\"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z\"),",
  "  sun: '<circle cx=\"12\" cy=\"12\" r=\"4\"></circle>' + P(\"M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4\"),",
  "  home: P(\"M4 11l8-7 8 7\") + P(\"M6 10v9h12v-9\") + P(\"M10 19v-5h4v5\"),",
  "  list: P(\"M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11\"),",
  "  chart: P(\"M5 19V10M12 19V5M19 19v-6\"),",
  "  crit: P(\"M4 8l8-4 8 4v8l-8 4-8-4z\") + P(\"M9.5 10l5 5M14.5 10l-5 5\"),",
  "  ser: '<circle cx=\"12\" cy=\"12\" r=\"8.5\"></circle>' + P(\"M12 7.5V12l3 2\"),",
  "  warn: P(\"M4 5h2l2.2 10h9.3L20 8H7\") + '<circle cx=\"10\" cy=\"19\" r=\"1.3\"></circle><circle cx=\"17\" cy=\"19\" r=\"1.3\"></circle>',",
  "  move: P(\"M3 7h11v9H3z\") + P(\"M14 10h4l3 3v3h-7\") + '<circle cx=\"7.5\" cy=\"17.5\" r=\"1.6\"></circle><circle cx=\"17.5\" cy=\"17.5\" r=\"1.6\"></circle>',",
  "  surge: P(\"M4 16l5-5 4 4 7-8\") + P(\"M15 7h5v5\"),",
  "  stop: P(\"M9 6v12M15 6v12\"),",
  "  ok: P(\"M4 8l8-4 8 4v8l-8 4-8-4z\") + P(\"M4 8l8 4 8-4M12 12v8\")",
  "};",
  "var XP = P(\"M6 6l12 12M18 6L6 18\"), CHEV = P(\"M9 6l6 6-6 6\");",
  "var toastT = 0;",
  "function toast(msg){ var t = $(\"toast\"); t.textContent = msg; t.className = \"on\"; clearTimeout(toastT); toastT = setTimeout(function(){ t.className = \"\"; }, 2600); }",
  "",
  "// ---------- 보여 줄 모양으로 정리 (계산은 앱 본체의 computeView 결과를 그대로 씁니다) ----------",
  "var FLAG = { \"품절\": \"crit\", \"품절임박\": \"ser\", \"발주필요\": \"warn\", \"입고필요\": \"move\", \"급증\": \"surge\", \"판매중지\": \"stop\" };",
  "var FNAME = { crit: \"품절\", ser: \"품절 임박\", warn: \"발주 필요\", move: \"입고 필요\", surge: \"판매 급증\", stop: \"판매 중지\", ok: \"넉넉\" };",
  "var RANK = { crit: 0, ser: 1, warn: 2, move: 3, surge: 4, stop: 5, ok: 9 };",
  "var M = null, S = { tab: \"home\", f: \"all\", open: {}, sheet: null };",
  "function derive(B){",
  "  var rows = (B.rows || []).map(function(r){",
  "    var x = Object.assign({}, r), raw = r.raw || {}, f = r.flags || [], has = function(k){ return f.indexOf(k) >= 0; };",
  "    x.d7 = r.q7 / 7; x.d30 = r.q30 / 30;",
  "    x.sell = r.q30 > 0 || r.q7 > 0;",
  "    x.active = !!r.found && (r.total > 0 || x.sell);",
  "    // 쿠팡 재고로 버티는 날(윙의 DOC), 입고중까지, 창고까지 합친 날",
  "    x.sd = !r.found ? null : r.stock <= 0 ? 0 : r.doc !== null && r.doc !== undefined ? r.doc : r.vel > 0 ? r.stock / r.vel : Infinity;",
  "    x.cd = r.vel > 0 ? (r.stock + r.inbound) / r.vel : r.stock + r.inbound > 0 ? Infinity : 0;",
  "    x.td = r.vel > 0 ? r.total / r.vel : r.total > 0 ? Infinity : 0;",
  "    x.ratio = x.d30 > 0 ? x.d7 / x.d30 : 0;",
  "    x.price = raw.price || 0;",
  "    // 재고도 판매도 없는 품절 옵션은 급한 일로 치지 않습니다",
  "    x.st = has(\"품절\") && (x.sell || r.wh > 0 || r.inbound > 0) ? \"crit\" : has(\"품절임박\") ? \"ser\" : has(\"발주필요\") ? \"warn\" : has(\"입고필요\") ? \"move\" : has(\"급증\") ? \"surge\" : has(\"판매중지\") ? \"stop\" : \"ok\";",
  "    return x;",
  "  });",
  "  var gmap = {}, groups = [];",
  "  rows.forEach(function(r){ var g = gmap[r.name]; if (!g) { g = gmap[r.name] = { name: r.name, rows: [], rev30: 0, q30: 0, total: 0, cp: 0, ib: 0, wh: 0, rank: 9, min: Infinity }; groups.push(g); } g.rows.push(r); g.rev30 += r.rev30 || 0; g.q30 += r.q30 || 0; g.total += r.total || 0; g.cp += r.stock; g.ib += r.inbound; g.wh += r.wh; g.rank = Math.min(g.rank, RANK[r.st]); if (r.active && r.sell && r.sd !== null) g.min = Math.min(g.min, r.sd); });",
  "  groups.forEach(function(g){ g.rows.sort(function(a, b){ return RANK[a.st] - RANK[b.st] || b.q30 - a.q30 || b.total - a.total; }); g.active = g.rows.some(function(r){ return r.active; }); });",
  "  var alerts = rows.filter(function(r){ return r.st !== \"ok\" && (r.active || r.st === \"stop\"); }).sort(function(a, b){ return RANK[a.st] - RANK[b.st] || (a.sd === null ? 999 : a.sd) - (b.sd === null ? 999 : b.sd) || b.q7 - a.q7; });",
  "  var t = { cp: 0, ib: 0, wh: 0, rev7: 0, rev30: 0, q7: 0, q30: 0, nocost: 0, units: 0 };",
  "  rows.forEach(function(r){ t.cp += r.stock * r.cost; t.ib += r.inbound * r.cost; t.wh += r.wh * r.cost; t.rev7 += r.rev7 || 0; t.rev30 += r.rev30 || 0; t.q7 += r.q7 || 0; t.q30 += r.q30 || 0; t.units += r.total; if (!r.cost && r.total > 0) t.nocost++; });",
  "  t.cap = t.cp + t.ib + t.wh;",
  "  return { rows: rows, groups: groups, alerts: alerts, act: rows.filter(function(r){ return r.active; }), t: t, sum: B.summary || {}, fetchedAt: B.fetchedAt };",
  "}",
  "function find(sku){ return M.rows.filter(function(r){ return r.sku === sku; })[0]; }",
  "function when(){",
  "  if (!M.fetchedAt) return null;",
  "  var m = /(\\d+)-(\\d+)-(\\d+) (\\d+):(\\d+)/.exec(M.fetchedAt), d = m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;",
  "  var min = d ? Math.max(0, Math.round((Date.now() - d.getTime()) / 60000)) : 0;",
  "  return { md: m ? m[2] + \"/\" + m[3] : \"\", hm: m ? m[4] + \":\" + m[5] : \"\", ago: min < 2 ? \"방금\" : min < 60 ? min + \"분 전\" : min < 1440 ? Math.floor(min / 60) + \"시간 전\" : Math.floor(min / 1440) + \"일 전\", old: min >= 1440 };",
  "}",
  "// 숫자를 보고 무엇을 하면 되는지 한 줄로",
  "function advice(r){",
  "  if (r.st === \"crit\") return r.wh > 0 ? \"창고 \" + won(r.wh) + \"개를 쿠팡으로 보내세요\" : r.inbound > 0 ? \"입고중 \" + won(r.inbound) + \"개가 도착하길 기다려요\" : \"재고가 없어요 · 발주하세요\";",
  "  if (r.st === \"ser\") return r.wh > 0 ? \"창고 \" + won(r.wh) + \"개를 쿠팡으로 보내세요\" : r.inbound > 0 ? \"입고중 \" + won(r.inbound) + \"개가 오고 있어요\" : \"보낼 재고가 없어요 · 발주하세요\";",
  "  if (r.st === \"warn\") return \"다 합쳐 \" + days(r.td) + \"치 · 지금 발주하세요\";",
  "  if (r.st === \"move\") return \"창고 \" + won(r.wh) + \"개를 쿠팡으로 보내세요\";",
  "  if (r.st === \"surge\") return \"7일 \" + won(r.q7) + \"개 판매\" + (r.ratio ? \" · 평소의 \" + f1(r.ratio) + \"배\" : \"\");",
  "  if (r.st === \"stop\") return \"쿠팡에서 판매가 멈춰 있어요\";",
  "  return \"\";",
  "}",
  "function figure(r){",
  "  if (r.st === \"crit\") return [\"품절\", \"쿠팡 재고\"];",
  "  if (r.st === \"warn\") return [days(r.td), \"전체 재고\"];",
  "  if (r.st === \"surge\") return [\"×\" + f1(r.ratio || 0), \"판매 속도\"];",
  "  if (r.st === \"stop\") return [\"중지\", \"\"];",
  "  return [r.sd === null ? \"–\" : days(r.sd, 70), \"쿠팡 재고\"];",
  "}",
  "function mood(){ if (!M.fetchedAt) return \"rest\"; if (M.alerts.some(function(r){ return r.st === \"crit\" || r.st === \"ser\"; })) return \"glare\"; return M.alerts.length ? \"watch\" : \"pleased\"; }",
  "var stChip = function(st, cls){ return '<span class=\"chip sc' + (cls ? \" \" + cls : \"\") + '\">' + svg(IC[st] || IC.ok, \"var(--c)\", cls === \"lg\" ? 28 : 24, 2.1) + \"</span>\"; };",
  "function mixBar(a, b, c){",
  "  if (a + b + c <= 0) return '<span class=\"bar mix empty\"></span>';",
  "  return '<span class=\"bar mix\">' + [[a, \"cp\"], [b, \"ib\"], [c, \"wh\"]].filter(function(x){ return x[0] > 0; }).map(function(x){ return '<i style=\"flex:' + x[0] + \";background:var(--\" + x[1] + ')\"></i>'; }).join(\"\") + \"</span>\";",
  "}",
  "var LEG = '<div class=\"lg3\"><span><i style=\"background:var(--cp)\"></i>쿠팡 판매가능</span><span><i style=\"background:var(--ib)\"></i>입고중</span><span><i style=\"background:var(--wh)\"></i>내 창고</span></div>';",
  "var sec = function(title, right){ return '<div class=\"sec\"><h2>' + title + \"</h2><span>\" + (right || \"\") + \"</span></div>\"; };",
  "",
  "// ---------- 맨 위 · 떠 있는 카드 ----------",
  "function topBar(title){",
  "  var w = when();",
  "  return '<div class=\"top\">' + (title ? '<div class=\"ttl\">' + title + \"</div>\" : '<div class=\"hd\"><b>재고 관제센터</b><span>' + (w ? '<i class=\"' + (w.old ? \"old\" : \"\") + '\"></i>' + w.md + \" \" + w.hm + \" · \" + w.ago : \"아직 불러온 적 없어요\") + \"</span></div>\") +",
  "    '<div class=\"tools\"><button class=\"rb\" aria-label=\"화이트·다크 바꾸기\" data-act=\"theme\">' + svg(isDark() ? IC.sun : IC.moon, \"currentColor\", 21, 2.1) + '</button><button class=\"rb on\" aria-label=\"쿠팡 윙에서 불러오기\" data-act=\"refresh\">' + svg(IC.sync, \"currentColor\", 21, 2.3) + \"</button></div></div>\";",
  "}",
  "function summaryCard(){",
  "  var t = M.t, na = M.alerts.length, a = M.alerts[0];",
  "  return '<button class=\"card first sum s-' + (a ? a.st : \"move\") + '\" data-act=\"' + (na ? \"todo\" : \"tab\") + '\" data-v=\"stock\"><span class=\"r1\"><span class=\"tx\"><span class=\"l\">확인할 상품</span><span class=\"v n\" style=\"display:block\">' + (na ? na + \"<small>개</small>\" : \"없어요\") + '</span></span>' + eyes(mood(), 104, \"blink\") + '</span><span class=\"a\" style=\"display:block\">' + (a ? esc(a.opt || a.name) + \" · \" + advice(a) : \"재고가 모두 넉넉해요\") + \"</span>\" +",
  "    '<span class=\"sum3\"><span><span>총 재고</span><b class=\"n\">' + won(t.units) + '개</b></span><span><span>재고에 묶인 돈</span><b class=\"n\">' + man(t.cap) + '원</b></span><span><span>7일 판매</span><b class=\"n\">' + won(t.q7) + \"개</b></span></span></button>\";",
  "}",
  "",
  "// ---------- 관제 (첫 화면) ----------",
  "function rowHTML(r, big){",
  "  var f = figure(r), meta = big ? esc(r.name) + \" · \" + FNAME[r.st] : '<span class=\"qty n\"><u style=\"--k:var(--cp)\">' + won(r.stock) + '</u><u style=\"--k:var(--ib)\">' + won(r.inbound) + '</u><u style=\"--k:var(--wh)\">' + won(r.wh) + \"</u></span>\";",
  "  var sub = big ? advice(r) : \"\";",
  "  return '<button class=\"row s-' + r.st + (r.active || big ? \"\" : \" idle\") + '\" data-act=\"sku\" data-sku=\"' + esc(r.sku) + '\">' + stChip(r.st) + '<span class=\"rt\"><b>' + esc(r.opt || r.name) + \"</b><span>\" + meta + \"</span>\" + (sub ? '<em style=\"color:var(--c)\">' + sub + \"</em>\" : \"\") + '</span><span class=\"ra fig n\">' + f[0] + (big && f[1] ? \"<small>\" + f[1] + \"</small>\" : !big ? \"<small>\" + (r.vel > 0 ? \"하루 \" + f1(r.vel) + \"개\" : r.found ? \"판매 없음\" : \"못 불러옴\") + \"</small>\" : \"\") + \"</span></button>\";",
  "}",
  "function coverCard(){",
  "  var rs = M.act.filter(function(r){ return r.sell && r.sd !== null; }).sort(function(a, b){ return a.sd - b.sd; });",
  "  var h = '<div class=\"card first\"><div class=\"ch\"><h2>며칠 버틸까</h2><span>쿠팡 재고 기준</span></div>';",
  "  if (!rs.length) return h + '<div class=\"note\" style=\"margin-top:12px\">판매 기록이 생기면, 쿠팡 재고가 며칠 버티는지 여기에 보여요.</div></div>';",
  "  rs.slice(0, 5).forEach(function(r){",
  "    var low = r.sd <= 14, w = Math.max(3, Math.min(100, (isFinite(r.sd) ? r.sd : 70) / 70 * 100));",
  "    h += '<button class=\"prod\" data-act=\"sku\" data-sku=\"' + esc(r.sku) + '\" style=\"width:100%;text-align:left\"><span class=\"p1\"><b>' + esc(r.opt || r.name) + '</b><span class=\"ra ' + (low ? \"warn\" : \"\") + '\">' + days(r.sd, 70) + '</span></span><span class=\"p2\" style=\"display:block\">' + esc(r.name) + \" · 하루 \" + f1(r.vel) + \"개씩 팔려요</span>\" +",
  "      '<span class=\"p3\"><span class=\"bar\"><i style=\"width:' + w.toFixed(1) + \"%;background:\" + (low ? \"var(--warn)\" : \"var(--vio)\") + '\"></i></span></span></button>';",
  "  });",
  "  if (rs.length > 5) h += '<button class=\"more\" style=\"margin-top:8px\" data-act=\"tab\" data-v=\"stock\">전체 ' + M.rows.length + \"개 재고 보기</button>\";",
  "  return h + \"</div>\";",
  "}",
  "function groupCard(){",
  "  var gs = M.groups.filter(function(g){ return g.active; }).sort(function(a, b){ return b.total - a.total; });",
  "  if (!gs.length) return \"\";",
  "  var h = '<div class=\"card\"><div class=\"ch\"><h2>상품별 재고</h2><span>모두 <b class=\"n\">' + won(M.t.units) + \"</b>개</span></div>\";",
  "  gs.slice(0, 8).forEach(function(g){",
  "    h += '<button class=\"prod\" data-act=\"group\" data-g=\"' + esc(g.name) + '\" style=\"width:100%;text-align:left\"><span class=\"p1\"><b>' + esc(g.name) + '</b><span class=\"ra\">' + U(g.total, \"개\") + '</span></span><span class=\"p2\" style=\"display:block\">쿠팡 ' + won(g.cp) + \" · 입고중 \" + won(g.ib) + \" · 창고 \" + won(g.wh) + '</span><span class=\"p3\">' + mixBar(g.cp, g.ib, g.wh) + \"<em>30일 \" + won(g.q30) + \"개</em></span></button>\";",
  "  });",
  "  return h + LEG + \"</div>\";",
  "}",
  "function homeView(){",
  "  var t = M.t, s = M.sum, na = M.alerts.length, h = topBar();",
  "  if (!M.fetchedAt) {",
  "    return h + '<div class=\"empty pad\">' + eyes(\"rest\", 120) + '<span><b style=\"display:block;font-size:19px;color:var(--ink);margin-bottom:6px\">재고를 불러와 주세요</b>처음 한 번만 쿠팡 윙에 로그인하면 돼요.<br>비밀번호는 저장하지 않아요.</span></div><div class=\"sayrow\" style=\"padding-top:22px\"><button class=\"say act\" data-act=\"refresh\">' + svg(IC.sync, \"currentColor\", 20, 2.4) + \"쿠팡 윙에서 불러오기</button></div>\";",
  "  }",
  "  h += summaryCard();",
  "  h += '<div class=\"tiles four\">' + [[\"품절\", s.outOfStock, \"crit\", \"품절\"], [\"품절 임박\", s.almostOut, \"ser\", \"품절임박\"], [\"판매 급증\", s.surge, \"surge\", \"급증\"], [\"발주 필요\", s.orderNeeded, \"warn\", \"발주필요\"]].map(function(x){ return '<div class=\"s-' + x[2] + (x[1] ? \"\" : \" z\") + '\" role=\"button\" data-act=\"f\" data-f=\"' + x[3] + '\"><b>' + (x[1] || 0) + \"</b><span>\" + x[0] + \"</span></div>\"; }).join(\"\") + \"</div>\";",
  "  h += '<div id=\"todo\"></div>' + sec(\"지금 할 일\", na ? na + \"건\" : \"\");",
  "  if (na) h += '<div class=\"rows\">' + M.alerts.slice(0, 6).map(function(r){ return rowHTML(r, true); }).join(\"\") + (na > 6 ? '<button class=\"more\" data-act=\"f\" data-f=\"주의\">나머지 ' + (na - 6) + \"건 더 보기</button>\" : \"\") + \"</div>\";",
  "  else h += '<div class=\"empty\" style=\"padding-top:18px\">' + eyes(\"pleased\", 96) + \"<span>급한 일이 없어요</span></div>\";",
  "  var dead = M.rows.filter(function(r){ return (r.flags || []).indexOf(\"품절\") >= 0 && r.st !== \"crit\"; }).length;",
  "  if (dead) h += '<div class=\"note\" style=\"padding:8px 20px 0\">재고도 판매도 없는 품절 옵션 ' + dead + \"개는 ‘재고’ 탭에 모아 뒀어요.</div>\";",
  "  h += coverCard().replace('class=\"card first\"', 'class=\"card\"') + groupCard();",
  "  if (t.nocost) h += '<div class=\"note\" style=\"padding:14px 24px 0\">원가가 0원인 상품 ' + t.nocost + \"개는 묶인 돈 계산에서 빠져 있어요. 상품을 눌러 원가를 넣어 주세요.</div>\";",
  "  return h;",
  "}",
  "",
  "// ---------- 재고 ----------",
  "var FILTERS = [[\"all\", \"전체\"], [\"주의\", \"주의\"], [\"품절\", \"품절\"], [\"품절임박\", \"임박\"], [\"발주필요\", \"발주\"], [\"입고필요\", \"입고\"], [\"급증\", \"급증\"]];",
  "function pass(r, f){ if (f === \"all\") return true; if (f === \"주의\") return r.st !== \"ok\"; return (r.flags || []).indexOf(f) >= 0; }",
  "function stockView(){",
  "  var h = topBar(\"재고\") + '<div class=\"fps\">' + FILTERS.map(function(f){ var n = M.rows.filter(function(r){ return pass(r, f[0]); }).length; return '<button class=\"fp' + (S.f === f[0] ? \" on\" : \"\") + '\" data-act=\"f\" data-f=\"' + f[0] + '\">' + f[1] + \"<b>\" + n + \"</b></button>\"; }).join(\"\") + \"</div>\";",
  "  h += '<div style=\"padding:0 20px\">' + LEG + \"</div>\";",
  "  var groups = M.groups.slice().sort(function(a, b){ return (b.active ? 1 : 0) - (a.active ? 1 : 0) || a.rank - b.rank || b.total - a.total; }), shown = 0;",
  "  groups.forEach(function(g){",
  "    var rs = g.rows.filter(function(r){ return pass(r, S.f); }); if (!rs.length) return; shown++;",
  "    var live = rs.filter(function(r){ return r.active || S.f !== \"all\"; }), idle = rs.filter(function(r){ return !r.active && S.f === \"all\"; }), open = S.open[g.name];",
  "    h += '<div id=\"g-' + esc(g.name) + '\"></div>' + sec(esc(g.name), \"옵션 \" + g.rows.length + \" · \" + won(g.total) + \"개\") + '<div class=\"rows\">' + live.map(function(r){ return rowHTML(r); }).join(\"\") + (open ? idle.map(function(r){ return rowHTML(r); }).join(\"\") : \"\") +",
  "      (idle.length ? '<button class=\"more\" data-act=\"fold\" data-g=\"' + esc(g.name) + '\">' + (open ? \"접기\" : \"재고·판매 없는 옵션 \" + idle.length + \"개 보기\") + \"</button>\" : \"\") + \"</div>\";",
  "  });",
  "  if (!shown) h += '<div class=\"empty pad\">' + eyes(\"rest\", 96) + \"<span>\" + (M.fetchedAt ? \"해당하는 상품이 없어요\" : \"아직 불러온 재고가 없어요\") + \"</span></div>\";",
  "  return h;",
  "}",
  "",
  "// ---------- 분석 ----------",
  "function runwayCard(){",
  "  var rs = M.act.filter(function(r){ return r.vel > 0; }).sort(function(a, b){ return a.td - b.td; });",
  "  var h = '<div class=\"card first\"><div class=\"ch\"><h2>재고 런웨이</h2><span>창고·입고중 포함</span></div>';",
  "  if (!rs.length) return h + '<div class=\"note\" style=\"margin-top:12px\">판매 기록이 생기면, 전체 재고가 며칠 버티는지 보여요.</div></div>';",
  "  var mx = 120, pc = function(d){ return Math.max(0, Math.min(100, d / mx * 100)); };",
  "  rs.slice(0, 10).forEach(function(r){",
  "    var a = r.stock / r.vel, b = r.inbound / r.vel, c = r.wh / r.vel, tot = a + b + c, need = tot <= r.lead + 7;",
  "    h += '<button class=\"prod\" data-act=\"sku\" data-sku=\"' + esc(r.sku) + '\" style=\"width:100%;text-align:left\"><span class=\"p1\"><b>' + esc(r.opt || r.name) + '</b><span class=\"ra ' + (need ? \"warn\" : \"\") + '\">' + (tot > mx ? mx + \"일+\" : Math.floor(tot) + \"일\") + '</span></span><span class=\"p2\" style=\"display:block\">' + esc(r.name) + (need ? \" · 지금 발주해도 늦어요\" : \"\") + \"</span>\" +",
  "      '<span class=\"p3\"><span class=\"bar run\"><span style=\"width:' + pc(tot).toFixed(1) + '%\">' + [[a, \"cp\"], [b, \"ib\"], [c, \"wh\"]].filter(function(x){ return x[0] > 0; }).map(function(x){ return '<i style=\"flex:' + x[0].toFixed(2) + \";background:var(--\" + x[1] + ')\"></i>'; }).join(\"\") + '</span><u style=\"left:' + pc(r.lead + 7).toFixed(1) + '%\"></u></span></span></button>';",
  "  });",
  "  return h + LEG.replace(\"</div>\", '<span><i class=\"m\"></i>발주 기준선 (리드타임+7일)</span></div>') + \"</div>\";",
  "}",
  "function speedCard(){",
  "  var rs = M.act.filter(function(r){ return r.vel > 0; }).sort(function(a, b){ return b.d7 - a.d7 || b.d30 - a.d30; }).slice(0, 8);",
  "  var h = '<div class=\"card\"><div class=\"ch\"><h2>판매 속도</h2><span>하루 평균</span></div>';",
  "  if (!rs.length) return h + '<div class=\"note\" style=\"margin-top:12px\">판매 기록이 생기면 보여요.</div></div>';",
  "  var mx = Math.max.apply(null, rs.map(function(r){ return Math.max(r.d7, r.d30); })) || 1;",
  "  rs.forEach(function(r){",
  "    var up = (r.flags || []).indexOf(\"급증\") >= 0;",
  "    h += '<button class=\"prod\" data-act=\"sku\" data-sku=\"' + esc(r.sku) + '\" style=\"width:100%;text-align:left\"><span class=\"p1\"><b>' + esc(r.opt || r.name) + '</b><span class=\"ra ' + (up ? \"lime\" : \"\") + '\">' + f1(r.d7) + '<span class=\"w\">개</span></span></span><span class=\"p2\" style=\"display:block\">7일 ' + won(r.q7) + \"개 · 30일 \" + won(r.q30) + \"개\" + (r.ratio ? \" · 평소의 \" + f1(r.ratio) + \"배\" : \"\") + \"</span>\" +",
  "      '<span class=\"bar\"><i style=\"width:' + Math.max(2, r.d7 / mx * 100).toFixed(1) + \"%;background:\" + (up ? \"var(--lime)\" : \"var(--vio)\") + '\"></i></span><span class=\"bar pv\"><i style=\"width:' + Math.max(2, r.d30 / mx * 100).toFixed(1) + '%\"></i></span></button>';",
  "  });",
  "  return h + '<div class=\"lg3\"><span><i style=\"background:var(--vio)\"></i>최근 7일</span><span><i style=\"background:var(--bar)\"></i>최근 30일</span><span><i style=\"background:var(--lime)\"></i>급증</span></div></div>';",
  "}",
  "function revCard(){",
  "  var gs = M.groups.filter(function(g){ return g.rev30 > 0; }).sort(function(a, b){ return b.rev30 - a.rev30; }).slice(0, 6);",
  "  var h = '<div class=\"card\"><div class=\"ch\"><h2>상품별 매출</h2><span>30일 <b class=\"n\">' + man(M.t.rev30) + \"</b>원</span></div>\";",
  "  if (!gs.length) return h + '<div class=\"note\" style=\"margin-top:12px\">매출 기록이 생기면 보여요.</div></div>';",
  "  h += '<div style=\"margin-top:8px\">';",
  "  gs.forEach(function(g, i){ h += '<button class=\"rank\" data-act=\"group\" data-g=\"' + esc(g.name) + '\"><i>' + (i + 1) + '</i><span class=\"rt\"><b>' + esc(g.name) + \"</b><span>30일 \" + won(g.q30) + \"개 · 전체의 \" + Math.round(g.rev30 / (M.t.rev30 || 1) * 100) + '%</span><span class=\"bar\"><i style=\"width:' + (g.rev30 / gs[0].rev30 * 100).toFixed(1) + '%\"></i></span></span><span class=\"ra\">' + man(g.rev30) + '<span class=\"w\">원</span></span></button>'; });",
  "  return h + \"</div></div>\";",
  "}",
  "function capCard(){",
  "  var t = M.t, pc = function(v){ return t.cap > 0 ? Math.round(v / t.cap * 100) : 0; };",
  "  return '<div class=\"card\"><div class=\"ch\"><h2>재고에 묶인 돈</h2><span>원가 기준</span></div><div class=\"bigm\">' + U(t.cap, \"원\") + '</div><div style=\"margin-top:14px\">' + mixBar(t.cp, t.ib, t.wh).replace('class=\"bar mix', 'style=\"height:12px;border-radius:6px\" class=\"bar mix') + '</div><div style=\"margin-top:10px\">' +",
  "    [[\"cp\", \"쿠팡 판매가능\", t.cp], [\"ib\", \"입고중\", t.ib], [\"wh\", \"내 창고\", t.wh]].map(function(x){ return '<div class=\"kv\"><span><i style=\"background:var(--' + x[0] + ')\"></i>' + x[1] + \" · \" + pc(x[2]) + \"%</span><b>\" + U(x[2], \"원\") + \"</b></div>\"; }).join(\"\") + \"</div></div>\";",
  "}",
  "function statsView(){",
  "  if (!M.fetchedAt) return topBar(\"분석\") + '<div class=\"empty pad\">' + eyes(\"rest\", 96) + \"<span>재고를 불러오면 그래프가 그려져요</span></div>\";",
  "  var t = M.t, pace = t.rev30 > 0 ? (t.rev7 / 7) / (t.rev30 / 30) - 1 : null;",
  "  var h = topBar(\"분석\") + '<div class=\"tiles\" style=\"padding-top:14px\"><div><span>7일 매출</span><b>' + U(t.rev7, \"원\") + \"</b></div><div><span>7일 판매</span><b>\" + U(t.q7, \"개\") + \"</b></div><div><span>30일 평균 대비</span><b class=\\\"\" + (pace !== null && pace >= 0 ? \"lime\" : \"\") + '\">' + (pace === null ? \"–\" : (pace >= 0 ? \"+\" : \"−\") + Math.abs(Math.round(pace * 100)) + '<span class=\"w\">%</span>') + \"</b></div></div>\";",
  "  return h + runwayCard() + speedCard() + revCard() + capCard() + '<div class=\"note\" style=\"text-align:center;margin-top:18px\">화면 버전 ' + esc(BOOT.ver || \"\") + \"</div>\";",
  "}",
  "",
  "// ---------- 상품 하나 자세히 ----------",
  "function skuSheet(r){",
  "  var h = '<div class=\"grab\"></div><div class=\"sh s-' + r.st + '\">' + stChip(r.st, \"lg\") + '<span class=\"rt\"><b>' + esc(r.opt || r.name) + \"</b><span>\" + esc(r.name) + \" · \" + FNAME[r.st] + '</span></span><button class=\"x\" aria-label=\"닫기\" data-act=\"close\">' + svg(XP, \"currentColor\", 22, 2.2) + \"</button></div>\";",
  "  h += '<div class=\"t3\"><div><span><i style=\"background:var(--cp)\"></i>쿠팡</span><b>' + won(r.stock) + '</b></div><div><span><i style=\"background:var(--ib)\"></i>입고중</span><b>' + won(r.inbound) + '</b></div><div><span><i style=\"background:var(--wh)\"></i>내 창고</span><b id=\"t-wh\">' + won(r.wh) + \"</b></div></div>\";",
  "  if (r.vel > 0) {",
  "    var a = r.stock / r.vel, b = r.inbound / r.vel, c = r.wh / r.vel, tot = a + b + c, mx = Math.max(45, Math.min(180, Math.max(tot, r.lead + 7) * 1.15)), pc = function(d){ return Math.min(100, d / mx * 100); }, say = advice(r);",
  "    h += '<div class=\"blk\"><h3>며칠 버틸까</h3><div class=\"prod\" style=\"margin-top:14px\"><span class=\"p3\" style=\"margin-top:0\"><span class=\"bar run\"><span style=\"width:' + pc(tot).toFixed(1) + '%\">' + [[a, \"cp\"], [b, \"ib\"], [c, \"wh\"]].filter(function(x){ return x[0] > 0; }).map(function(x){ return '<i style=\"flex:' + x[0].toFixed(2) + \";background:var(--\" + x[1] + ')\"></i>'; }).join(\"\") + '</span><u style=\"left:' + pc(r.lead + 7).toFixed(1) + '%\"></u></span></span></div>' +",
  "      \"<p>쿠팡 재고로 <b>\" + days(r.sd, 70) + \"</b>, 입고중·창고까지 합치면 <b>\" + days(tot) + \"</b> 버텨요. 세로선은 발주 기준선(\" + (r.lead + 7) + \"일)이에요.\" + (say ? \"<br><b>→ \" + say + \"</b>\" : \"\") + \"</p></div>\";",
  "  }",
  "  h += '<div class=\"blk\"><h3>판매</h3><div class=\"kv\"><span>최근 7일</span><b>' + U(r.q7, \"개\") + \" · \" + man(r.rev7) + '<span class=\"w\">원</span></b></div><div class=\"kv\"><span>최근 30일</span><b>' + U(r.q30, \"개\") + \" · \" + man(r.rev30) + '<span class=\"w\">원</span></b></div><div class=\"kv\"><span>하루 평균</span><b>' + f1(r.vel) + '<span class=\"w\">개</span></b></div>' + (r.price ? '<div class=\"kv\"><span>판매가</span><b>' + U(r.price, \"원\") + \"</b></div>\" : \"\") + \"</div>\";",
  "  h += '<div class=\"blk\"><h3>내 기준값 · 바꾸면 바로 저장돼요</h3>' +",
  "    '<div class=\"ed\"><label for=\"e-wh\">내 창고 재고</label><div class=\"f\"><button class=\"stp\" data-act=\"step\" data-d=\"-10\" aria-label=\"10개 빼기\">−</button><input class=\"fld num\" id=\"e-wh\" inputmode=\"numeric\" value=\"' + r.wh + '\" data-edit=\"1\"><button class=\"stp\" data-act=\"step\" data-d=\"10\" aria-label=\"10개 더하기\">+</button><span class=\"u\">개</span></div></div>' +",
  "    '<div class=\"ed\"><label for=\"e-lead\">리드타임</label><div class=\"f\"><input class=\"fld num\" id=\"e-lead\" inputmode=\"numeric\" value=\"' + r.lead + '\" data-edit=\"1\"><span class=\"u\">일</span></div></div>' +",
  "    '<div class=\"ed\"><label for=\"e-cost\">원가</label><div class=\"f\"><input class=\"fld num\" id=\"e-cost\" inputmode=\"numeric\" value=\"' + r.cost + '\" data-edit=\"1\"><span class=\"u\">원</span></div></div></div>';",
  "  return h + '<div class=\"note\" style=\"margin-top:12px\">SKU ' + esc(r.sku) + \"</div>\";",
  "}",
  "function failSheet(sh){",
  "  return '<div class=\"grab\"></div><div class=\"empty\" style=\"padding-top:22px\">' + eyes(\"glare\", 96) + '<span><b style=\"display:block;font-size:19px;color:var(--ink);margin-bottom:6px\">불러오지 못했어요</b>' + esc(sh.error || \"알 수 없는 오류\") + '</span></div><div style=\"display:flex;gap:8px;margin-top:18px\"><button class=\"b\" data-act=\"close\">닫기</button><button class=\"b p\" data-act=\"refresh\">다시 시도</button></div>' +",
  "    '<div class=\"note\" style=\"margin-top:14px\">계속 안 되면 왼쪽 위 Close로 이 화면을 닫고, 스크립트를 다시 실행해 주세요.</div>';",
  "}",
  "",
  "// ---------- 그리기 ----------",
  "var TAB = [[\"home\", \"관제\", IC.home], [\"stock\", \"재고\", IC.list], [\"stats\", \"분석\", IC.chart]], VIEWS = { home: homeView, stock: stockView, stats: statsView }, lastTab = \"\";",
  "function render(){",
  "  var v = $(\"view\"), top = S.tab === lastTab ? v.scrollTop : 0;",
  "  v.innerHTML = VIEWS[S.tab]();",
  "  v.scrollTop = top; lastTab = S.tab;",
  "  $(\"dock\").style.width = \"250px\"; $(\"dock\").style.marginLeft = \"-125px\";",
  "  $(\"dock\").innerHTML = TAB.map(function(t){ var on = t[0] === S.tab; return '<button data-act=\"tab\" data-v=\"' + t[0] + '\" class=\"' + (on ? \"on\" : \"\") + '\"' + (on ? ' aria-current=\"page\"' : ' aria-label=\"' + t[1] + '\"') + \">\" + svg(t[2], \"currentColor\", on ? 20 : 22, on ? 2.4 : 2) + (on ? t[1] : \"\") + \"</button>\"; }).join(\"\");",
  "  renderSheet();",
  "}",
  "function renderSheet(){",
  "  var sh = S.sheet, r = sh && sh.type === \"sku\" ? find(sh.sku) : null;",
  "  if (sh && sh.type === \"sku\" && !r) sh = S.sheet = null;",
  "  $(\"dim\").className = sh ? \"on\" : \"\"; $(\"sheet\").className = sh ? \"on\" : \"\";",
  "  if (sh) $(\"sheet\").innerHTML = sh.type === \"sku\" ? skuSheet(r) : failSheet(sh);",
  "}",
  "function openSheet(sh){ S.sheet = sh; $(\"sheet\").scrollTop = 0; renderSheet(); }",
  "function closeSheet(){ if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); S.sheet = null; renderSheet(); }",
  "function apply(data){ if (!data) return; var th = BOOT.theme; BOOT = data; BOOT.theme = th; M = derive(BOOT); render(); }",
  "var slowT = 0;",
  "function refresh(){",
  "  closeSheet();",
  "  clearTimeout(toastT); $(\"toast\").className = \"\";",
  "  $(\"load\").className = \"\"; $(\"load\").innerHTML = eyes(\"watch\", 120, \"blink\") + \"<b>쿠팡 윙에서 불러오는 중</b><span>로그인 창이 뜨면 로그인해 주세요.<br>다 불러오면 알려 드려요.</span><em>로그인 창이 안 보이면<br>왼쪽 위 Close를 한 번 눌러 주세요.</em>\";",
  "  $(\"app\").classList.add(\"loading\");",
  "  clearTimeout(slowT); slowT = setTimeout(function(){ $(\"load\").className = \"slow\"; }, 12000);",
  "  send({ type: \"refresh\" }, function(r){",
  "    clearTimeout(slowT); $(\"app\").classList.remove(\"loading\");",
  "    if (r.data) apply(r.data);",
  "    if (r.ok) toast(\"불러왔어요 · \" + (r.count || 0) + \"개\"); else openSheet({ type: \"fail\", error: r.error || r.err });",
  "  });",
  "}",
  "function saveEdit(){",
  "  var sh = S.sheet; if (!sh || sh.type !== \"sku\") return;",
  "  var num = function(id){ var el = $(id); return el ? Math.max(0, Math.round(Number(String(el.value).replace(/[^\\d.]/g, \"\")) || 0)) : 0; };",
  "  send({ type: \"set\", sku: sh.sku, wh: num(\"e-wh\"), lead: num(\"e-lead\"), cost: num(\"e-cost\") }, function(r){",
  "    if (r.err || !r.data) { toast(\"저장하지 못했어요\"); return; }",
  "    var a = document.activeElement, id = a && a.id, typing = a && a.tagName === \"INPUT\";",
  "    var th = BOOT.theme; BOOT = r.data; BOOT.theme = th; M = derive(BOOT);",
  "    if (typing) { var v = $(\"view\"), top = v.scrollTop; v.innerHTML = VIEWS[S.tab](); v.scrollTop = top; var x = find(sh.sku); if (x && $(\"t-wh\")) $(\"t-wh\").textContent = won(x.wh); }   // 고치던 칸은 건드리지 않습니다",
  "    else render();",
  "    toast(\"저장했어요\");",
  "  });",
  "}",
  "var ACT = {",
  "  tab: function(d){ S.tab = d.v; render(); },",
  "  theme: function(){ var th = isDark() ? \"light\" : \"dark\"; document.documentElement.dataset.theme = th; BOOT.theme = th; render(); send({ type: \"theme\", theme: th }); },",
  "  refresh: refresh,",
  "  todo: function(){ var t = $(\"todo\"); if (t) $(\"view\").scrollTo({ top: t.offsetTop - 8, behavior: \"smooth\" }); },",
  "  f: function(d){ S.f = d.f; S.tab = \"stock\"; render(); },",
  "  fold: function(d){ S.open[d.g] = !S.open[d.g]; render(); },",
  "  group: function(d){ S.f = \"all\"; S.tab = \"stock\"; render(); var t = $(\"g-\" + d.g); if (t) $(\"view\").scrollTop = t.offsetTop - 8; },",
  "  sku: function(d){ openSheet({ type: \"sku\", sku: d.sku }); },",
  "  close: closeSheet,",
  "  step: function(d){ var el = $(\"e-wh\"); el.value = Math.max(0, (Number(el.value) || 0) + Number(d.d)); saveEdit(); }",
  "};",
  "document.addEventListener(\"click\", function(e){",
  "  var el = e.target.closest ? e.target.closest(\"[data-act]\") : null; if (!el) return;",
  "  var fn = ACT[el.getAttribute(\"data-act\")]; if (fn) { e.preventDefault(); fn(el.dataset, el); }",
  "});",
  "document.addEventListener(\"change\", function(e){ if (e.target && e.target.getAttribute && e.target.getAttribute(\"data-edit\")) saveEdit(); });",
  "document.addEventListener(\"focusin\", function(e){ if (e.target && e.target.tagName === \"INPUT\") setTimeout(function(){ try { e.target.select(); } catch (x) {} }, 30); });",
  "// 자판이 올라오면 아래 창을 그 위로 올립니다",
  "if (window.visualViewport) { var kb = function(){ var vv = window.visualViewport; document.documentElement.style.setProperty(\"--kb\", Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + \"px\"); }; window.visualViewport.addEventListener(\"resize\", kb); window.visualViewport.addEventListener(\"scroll\", kb); }",
  "",
  "if (BOOT) {",
  "  document.documentElement.dataset.theme = BOOT.theme === \"dark\" || BOOT.theme === \"light\" ? BOOT.theme : (window.matchMedia && window.matchMedia(\"(prefers-color-scheme: light)\").matches ? \"light\" : \"dark\");",
  "  BOOT.theme = document.documentElement.dataset.theme;",
  "  M = derive(BOOT); render();",
  "  if (BOOT.toast) setTimeout(function(){ toast(BOOT.toast); }, 600);",
  "  if (BOOT.fail) setTimeout(function(){ openSheet({ type: \"fail\", error: BOOT.fail }); }, 600);",
  "}",
  "</script>",
  "</body>",
  "</html>",
  ""
].join("\n");
const EYE_PNG = {
  watch: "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",
  glare: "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",
  pleased: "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",
  rest: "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",
};                     // 위젯에 넣는 매눈 그림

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
