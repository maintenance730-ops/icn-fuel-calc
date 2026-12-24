# ICN Fuel Calculator

ICN 라인정비용 항공사별 급유 계산기 (EK · UL · LO · KC · AI · 3S).
앱 주소: https://maintenance730-ops.github.io/icn-fuel-calc/ (폰 Chrome → 홈 화면에 추가 → 오프라인 작동)

## PC에서 코드로 고치기 (요약)
1. Node.js 설치 (nodejs.org, LTS)
2. 이 폴더에서 `src/` 안의 파일 수정
   - `src/calc.js` — 계산식 / `src/samples.js` — Example 값 / `src/template.html` — 화면·글자·버튼
3. `build.bat`(윈도우) 또는 `build.command`(맥) 더블클릭 → `index.html`, `sw.js`가 새로 만들어짐
4. `src/ICN_Fuel_Calc_offline.html`을 브라우저로 열어 확인
5. 폰 앱에 반영: `git add -A` → `git commit -m "update"` → `git push` (1~2분 뒤 폰에서 앱 껐다 켜기)

계산만 빨리 확인: `node -e "const {runAirline}=require('./src/calc.js');console.log(runAirline('LOT',{sg:'0.790',bu:'L',uplifts:[{v:'91575'}],vals:{arr:'8100',D1in:'80900'}}).o)"`

## 구조
- 루트: 배포 파일 (index.html, sw.js, manifest.webmanifest, 아이콘), build.bat / build.command
- src/: 소스
  - calc.js — 항공사별 계산식 (DOM 없음, node로 테스트 가능)
  - samples.js — 예시값 (실제 급유 사례)
  - logos.js — 항공사 로고 (data URI, src/logos/ 원본에서 생성)
  - fonts.css — 앱에 내장한 글꼴 (base64)
  - shot-lib.js — 화면 캡처 라이브러리 (modern-screenshot, MIT)
  - template.html — 화면 (항공사별 양식 배치)
  - build.js — calc + samples + logos + fonts + template → icn-fuel-calc.html
  - build_pwa.js — icn-fuel-calc.html → pwa/index.html, sw.js 캐시 버전 +1
  - make.js — 위 둘을 실행하고 결과를 루트로 복사 (한 번에 빌드)

## 수정 후 배포
`node src/make.js` → 커밋/푸시. sw.js 캐시 버전이 올라가야 설치된 폰 앱이 새 버전을 받음.
