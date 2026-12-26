# ICN Fuel Calc — Claude Code 작업 안내

ICN(인천공항) 라인정비용 항공사별 급유 계산 웹앱(PWA). 사용자는 항공정비사 1명, 폰(안드로이드)에서 설치해서 오프라인으로 사용.
배포 주소: https://maintenance730-ops.github.io/icn-fuel-calc/ (GitHub Pages, main 브랜치 루트)

## 사용자와 대화할 때
- 한국어, 짧고 편하게. 답부터 말하기. 고친 뒤에는 "폰에서 확인하는 법"을 단계로 알려주기.
- 사용자는 코드를 직접 읽지 않음. 파일 이름·함수 이름보다 "화면에서 뭐가 바뀌는지"로 설명.
- 계산식이나 양식 칸을 추측으로 바꾸지 말 것. 모르면 실제 양식 사진·영수증을 요청.

## 폴더 구조
- 루트 = 폰 앱이 받는 배포 파일: `index.html`, `sw.js`, `manifest.webmanifest`, 아이콘. **직접 고치지 말 것** (빌드 결과물)
- `src/` = 소스. 여기만 고친다
  - `calc.js` — 항공사별 계산식 (DOM 없음). `AIRLINES[id].compute(v, f)`, `fuelCalc()`, `runAirline(id, state)`
  - `samples.js` — Example 버튼 값 (실제 급유 사례)
  - `template.html` — 화면 전체: CSS + 양식 배치(`FORMS`) + 풀이(`EXPL`) + 이벤트. 줄이 매우 길고 로고가 base64로 들어 있으니 통째로 읽지 말고 검색해서 필요한 부분만 볼 것
  - `logos.js`, `fonts.css`, `shot-lib.js` — 로고·글꼴·캡처 라이브러리(내장, 손대지 않음)
  - `build.js` → `build_pwa.js` → 결과를 루트로 복사하는 것까지 `make.js`가 한 번에 함
  - `forms/` 실제 종이 양식 사진, `logos/` 로고 원본
- `자료/` = 실제 양식·영수증 사진(`사진/1_forms-receipts`), 앱 캡처, 로고, 지난 대화 정리(`대화정리.md`). **이름·서명이 있어 git에서 제외함. 절대 GitHub에 올리지 말 것** (저장소가 공개)

## 빌드 · 확인 · 배포
```
node src/make.js          # 빌드 (index.html, sw.js 갱신, 캐시 버전 +1)
```
- PC에서 보기: `src/ICN_Fuel_Calc_offline.html`을 브라우저로 열기 (폰 폭 360~412px로 확인)
- 계산만 확인:
  `node -e "const {runAirline}=require('./src/calc.js');console.log(runAirline('LOT',{sg:'0.790',bu:'L',uplifts:[{v:'91575'}],vals:{arr:'8100',dep_0:'16700',dep_1:'47500',dep_2:'16700'}}).o)"`
- 폰 앱 반영: `git add -A && git commit -m "..." && git push` → 1~2분 뒤 폰에서 앱을 완전히 껐다 켜기
- `sw.js`의 `icn-fuel-vNN` 버전이 올라가야 폰이 새 버전을 받음 (make.js가 자동으로 올림). 빌드를 여러 번 해도 문제없음
- 푸시는 사용자가 하라고 할 때만

## 꼭 지킬 규칙 (사용자가 정한 것)
- **화면 = 각 항공사 종이 양식의 칸 배치와 겉모습 그대로.** 양식에 없는 칸을 양식 안에 넣지 말 것
- 숫자: 콤마 없음, **항상 정수 반올림**. 급유 kg = round(L × SG)를 먼저 구하고 그 값으로 이후 계산. 예외: %는 소수 2자리, KC 톤 표시는 소수 1자리, SG는 입력한 그대로
- 1 USG = 3.78541 L (3.785 아님)
- UI 글자는 전부 영어. "Calculation steps"(풀이)만 한국어 기본 + English 전환 (`K(ko, en)` 사용)
- Discrepancy 경고 한도 기본 ±1000 kg
- 기록 저장 기능 없음. 30분 안 쓰면 입력값 자동 초기화
- 공급사(Supplier/Vendor) 칸은 기본값 없이 빈칸
- SG 시작값: ICN 현재 기온으로 계산(Open-Meteo), 못 받으면 계절값. 사용자가 손댄 SG는 덮어쓰지 않음
- LOT 영수증은 USG로 입력(기본), 양식의 Uplift [Litres] 칸은 리터로 자동 환산. Adjustment [Litres]는 리터 직접 입력. 추가 영수증 입력칸은 만들지 말 것(12/26 사용자 요청)
- LOT 급유차 최대 3대. UL 단위는 L·USG만
- 폰(짧은 변 600px 미만)은 확대 금지, 핀치 축소만 70%까지(본문만 작아짐, 캡처는 항상 100%. 12/24 사용자 요청), 태블릿은 브라우저 기본 확대 허용
- 어느 폰에서도 비율이 같아야 함: 글꼴은 앱에 내장된 것만 사용, 숫자 박스 크기는 `--bxfs:min(…px, …vw)` 방식 유지

## 항공사별 계산 요약
| | 기종 | 핵심 |
|---|---|---|
| EK | B777/A380 | B 입력 → C=A−B, E=D−C, F=급유kg, H=G−C, J=F−H, %=J/H×100 |
| UL | A330 | E(기장 기입, 비우면 탱크 합), F(비우면 TTL L), H=E−F, Disc=G−H |
| LOT | B787 | Depart1/2 직접 입력(비우면 탱크 합), Remaining=D1−Uplift, ARR와 비교. 추가 급유는 Adjustment L × S.G.2 |
| KC | B767 | 탱크값 100 미만=톤. Lts=USG×3.78541, kg=Lts×SG, Calc=Depart−Pre, Disc=Calc−Bowser(부호 반대) |
| AI | B787/B777 | ELB(기본): Total=FOB+급유kg, Diff=Total−FOB after uplift. PLB(종이): Calc=ΣY−ΣX |
| 3S | B777F | Uplift=USG×3.78541×Density, Calc FOB=Uplift+Prior, 확인=Ind−Calc |

## 검증값 (고친 뒤 이 값이 그대로 나오는지 확인)
- EK 예시: J −1453, −1.12 %
- UL 예시: G 47495, H 47500, Disc −5
- UL 양식 단위: E·F·G·H·Discrepancy 5줄은 `[KG / LBS]` 칸이 있음(계산은 kg). Bowser Uplift는 LITRES / US GALLONS(영수증이 USG) — kg로 바꾸지 말 것
- LOT(91575 L, SG 0.790): Uplift 72344, Remaining 8556
- LOT 예시(24192 USG, SG 0.790): 91577 L, Uplift 72346, Remaining 8554 (영수증 리터는 91575: 영수증 쪽 환산값이 조금 달라 2 L 차이)
- KC 예시(7000 USG, SG 0.7895): kg 20920, Calc 21600, Disc 680
- AI ELB 예시(50939 L, SG 0.792, FOB 5200): 급유 40344, Total 45544, Diff 44
