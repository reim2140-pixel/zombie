// 매눈: 눈만 보이는 캐릭터 그림. 화면(ui.html)과 위젯용 PNG(tools/maenun-png.js)가 같이 씁니다.
// mood: watch 지켜봄 | glare 경고 | pleased 만족 | rest 쉼
// line: 눈꺼풀·테두리 색 (화이트 모드용).  "" 이면 테두리 없이 빛나게 (다크 모드용)
// solid: [눈 색, 눈동자 색] 을 주면 한 가지 색으로 찍은 눈 (카드에 박힌 홀로그램용)
var MAENUN_SEQ = 0;
function maenunSVG(mood, w, line, cls, solid) {
  var id = "mn" + (++MAENUN_SEQ);
  var hot = mood === "glare";
  var paint = solid ? solid[0] : 'url(#' + id + ')', eye = solid ? solid[1] : "#0B0A14";
  var fill = 'fill="' + paint + '"';
  var ol = line ? ' stroke="' + line + '" stroke-width="2.5" stroke-linejoin="round"' : "";
  var lid = function (d, sw) { return line ? '<path d="' + d + '" fill="none" stroke="' + line + '" stroke-width="' + sw + '" stroke-linecap="round"></path>' : ""; };
  var pupil = function (cx, cy, rx, ry, hx, hy, hr) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + eye + '"></ellipse><circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="#FFFFFF"></circle>'; };
  var shapes = {
    watch: '<path d="M8 14L52 26Q50 46 30 46Q10 44 8 14Z" ' + fill + ol + '></path>' + pupil(34, 33, 4.5, 9, 31, 28, 2) + lid("M5 10L55 24", 5),
    glare: '<path d="M8 21L52 31Q50 45 32 45Q14 44 8 21Z" ' + fill + ol + '></path>' + pupil(35, 36, 3.5, 6.5, 33, 32.5, 1.6) + lid("M4 15L56 29", 6),
    pleased: '<path d="M8 15L52 26Q53 37 46 40Q30 27 14 38Q8 30 8 15Z" ' + fill + ol + '></path>' + pupil(33, 27.5, 4, 5.5, 31, 24.5, 1.7) + lid("M5 11L55 24", 5),
    rest: (line ? '<path d="M9 30L52 35" fill="none" stroke="' + line + '" stroke-width="10" stroke-linecap="round"></path>' : "") + '<path d="M9 30L52 35" fill="none" stroke="' + paint + '" stroke-width="5.5" stroke-linecap="round"></path>'
  };
  var one = shapes[mood] || shapes.watch;
  return '<svg class="mn' + (line || solid ? "" : " glow") + (cls ? " " + cls : "") + '" aria-hidden="true" width="' + w + '" height="' + Math.round(w * 56 / 120) + '" viewBox="0 0 120 56">' +
    '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + (hot ? "#FF5C8A" : "#C8FF4D") + '"></stop><stop offset="1" stop-color="' + (hot ? "#FFB45C" : "#5EE6FF") + '"></stop></linearGradient></defs>' +
    '<g>' + one + '</g><g transform="translate(120,0) scale(-1,1)">' + one + '</g></svg>';
}
