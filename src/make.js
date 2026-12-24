// 한 번에 빌드: src/ 소스 → 저장소 루트의 index.html, sw.js (폰 앱이 받는 파일)
// 사용:  node src/make.js      (또는 build.bat / build.command 더블클릭)
const fs = require('fs'), path = require('path');
const SRC = __dirname, ROOT = path.join(SRC, '..'), PWA = path.join(SRC, 'pwa');
process.chdir(SRC);
fs.mkdirSync(PWA, { recursive: true });
// sw.js는 항상 루트 것을 기준으로 (캐시 버전 +1 은 build_pwa.js가 함)
fs.copyFileSync(path.join(ROOT, 'sw.js'), path.join(PWA, 'sw.js'));
require('./build.js');
require('./build_pwa.js');
fs.copyFileSync(path.join(PWA, 'index.html'), path.join(ROOT, 'index.html'));
fs.copyFileSync(path.join(PWA, 'sw.js'), path.join(ROOT, 'sw.js'));
const v = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/icn-fuel-v\d+/)[0];
console.log('\nOK  ' + v + '  → index.html, sw.js 갱신됨');
console.log('PC에서 바로 보기:  src/ICN_Fuel_Calc_offline.html 더블클릭');
console.log('폰 앱에 반영:      git add -A && git commit -m "update" && git push');
