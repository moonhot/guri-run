# 구리네 러닝

형과 아내가 같이 쓰는 커플 러닝 웹앱. 두 사람의 갤럭시 폰에서 같은 데이터를 실시간으로 봅니다.

## 주소
- 앱: https://moonhot.github.io/guri-run/
- 예시 데이터로 둘러보기: https://moonhot.github.io/guri-run/?demo (저장 안 됨)

## 파일
| 파일 | 하는 일 |
|---|---|
| index.html | 화면 뼈대와 디자인 (검정·주황, 휴대폰 기준) |
| app.js | 화면 동작 전체 (홈·캘린더·도전·오운완·러닝화, 미션·칭호 판정, AI 코치, 오운완 카드) |
| cloud.js | 구글 로그인, 두 폰 동기화(Firebase), AI(Gemini), 경로 저장 |
| firebase-config.js | Firebase 연결값, 관리자 이메일, 이름, 날씨 위치(아산) |
| manifest.webmanifest, *.png | 홈 화면 아이콘 |

## 로그인·데이터 (구리네 냉장고와 같이 씀)
- Firebase 프로젝트: guri-fridge (구리네 냉장고와 같은 로그인·가족 승인)
- 관리자 계정(ansgkr1208@gmail.com) = 문학, 승인된 다른 계정 = 승현
- 새 가족 승인은 구리네 냉장고의 👪 가족 관리에서 합니다.
- 데이터: Firestore `households/guri-run` (기록·계획·미션·칭호·별명 등), 경로는 `households/guri-run-route-기록ID`에 따로 저장
- 보안 규칙은 구리네 냉장고의 firestore.rules 그대로 (households는 승인된 가족만 읽고 씀)

## 외부 서비스
- AI(코치·미션 추천·별명·코칭 리포트): Gemini — 구리네 냉장고와 같은 열쇠(Firestore `config/ai`)
- 날씨: Open-Meteo (열쇠 필요 없음). 기록을 올리면 그 시각 날씨를 자동으로 붙임
- 지도: Leaflet + CARTO 어두운 지도(OpenStreetMap 데이터)

## 기록 넣기
- 지금: 캘린더 → 날짜 → 기록 직접 올리기 (삼성 헬스 GPX 파일 또는 직접 입력)
- 다음 단계: 헬스 커넥트 브릿지 앱(안드로이드)으로 워치 기록 자동 업로드

## 설치 (갤럭시)
크롬으로 앱 주소 열기 → 메뉴(⋮) → 홈 화면에 추가(앱 설치)

## 고칠 때
0. index.html의 `?v=...` 숫자를 바꿔야 폰이 새 파일을 바로 받아 갑니다.
1. 이 폴더의 파일을 고친 뒤 GitHub 저장소(moonhot/guri-run)에 같은 파일을 올리면 1~2분 뒤 반영됩니다.
2. 데이터는 Firebase에 있어서 앱을 고쳐도 지워지지 않습니다.

## 안드로이드 앱 (구리네 러닝)
- 소스: `bridge.zip` (안에 `bridge/` 프로젝트, 패키지 com.moonhot.gurirun). 올리면 GitHub Actions(`.github/workflows/bridge.yml`)가 APK를 만들어 Releases에 올림
- 설치 파일: https://github.com/moonhot/guri-run/releases/latest/download/guri-run.apk
- 앱 안에서 이 웹 화면을 그대로 열고(WebView), `window.GuriApp`으로 구글 로그인·헬스 커넥트·사진 저장을 해 줌
- 앱을 열 때마다 헬스 커넥트 최근 30일 러닝 중 새 기록을 GPX로 만들어 웹으로 넘김 → `addGpxRuns`가 저장(같은 세션ID는 건너뜀)
- 구글 로그인: Credential Manager로 받은 ID 토큰 → `Cloud.loginToken` (Firebase에 안드로이드 앱 등록 + SHA-1 완료, 웹 클라이언트 ID는 앱에 고정)
- 서명 키 SHA-1: 9C:6B:61:1C:B1:A4:8D:C8:59:7C:4C:C8:BB:13:70:78:A0:4C:01:8F (`bridge/app/guri.jks`, 업데이트 설치용 고정 키)
- 웹 브라우저에서 쓸 때는 공유(share_target, `sw.js`)로 GPX를 받는 방식도 그대로 남아 있음
