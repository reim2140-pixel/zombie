# 자동 가계부 (아이폰 · Scriptable)

아이폰에 오는 카드·은행 앱 알림을 읽어 자동으로 가계부를 쓰는 개인용 스크립트입니다.
무료 앱 [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) 안에서 돌아가고, 모든 내역은 아이폰 안에만 저장됩니다.

- 결제 알림이 오면 가게 이름과 금액을 읽어 자동 기록 (iOS 27 단축어의 "앱에서 알림을 수신할 때" 자동화)
- 아는 가게는 자동 분류(예: 배달의민족 → 식비), 모르는 가게는 카테고리 버튼으로 한 번만 골라 주면 다음부터 자동
- 홈 화면·잠금 화면 위젯: 오늘 지출
- 특정 앱(예: 배달의민족)을 열면 캐릭터가 "이번 달 배달 N번 시켜먹었어요. 그래도 시켜먹을건가요?"

## 설치

1. App Store에서 **Scriptable** 설치
2. Scriptable에서 `+` → [`install.js`](install.js) 내용을 붙여넣고 ▶ 실행 → 목록에 **가계부** 생성
3. 홈 화면에 Scriptable 위젯 추가 → 위젯 편집 → Script: **가계부**

## 단축어 자동화

### 결제 알림 → 자동 기록
- 자동화: **알림** → 카드·은행 앱 선택 → **즉시 실행**
- 동작: Scriptable **Run Script** → Script: `가계부`, Texts: 알림의 **제목**과 **본문** 변수, Run In App: 끔

### 앱을 열 때 캐릭터 띄우기 (예: 배달의민족)
- 자동화: **앱** → 배달의민족 → **열릴 때** → **즉시 실행**
- 동작
  1. Scriptable **Run Script** → Script: `가계부`, Texts: `nagcheck 배달의민족`, Run In App: 끔
  2. **만약(If)** → 위 결과가 `SHOW` 와 같으면
  3. (만약 안에) Scriptable **Run Script** → Script: `가계부`, Texts: `nagshow 배달의민족`, Run In App: 켬
- 간단한 방식: 동작 하나만 `nag 배달의민족` 으로 두면 화면 위쪽 알림 배너로 뜹니다.

## 개발

```
node build.js          # src/ → gagyebu.js (Scriptable에 들어가는 단일 파일)
node test/run.js       # 알림 읽기·분류·저장 테스트 (가짜 Scriptable 환경)
node test/preview.js   # 브라우저로 화면을 띄워 눌러 보고 스크린샷 저장 (playwright 필요)
```

- `src/main.js` 알림 읽기, 자동 분류, 저장, 위젯, 실행 분기
- `src/ui.html` 가계부 화면, `src/nag.html` 캐릭터 화면
- 알림 형식은 앱마다 달라서, 설정 탭의 "최근 받은 알림" 기록을 보고 `parseNotice` 를 맞춰 갑니다.
