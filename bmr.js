// 기초대사량·하루 필요 열량 계산 — 확인일 2026-12-07
// Mifflin-St Jeor(1990, 원 논문 계수): 9.99×kg + 6.25×cm − 4.92×나이 + 5(남) / −161(여)
// Harris-Benedict 개정식(Roza & Shizgal 1984): 남 88.362 + 13.397kg + 4.799cm − 5.677나이 / 여 447.593 + 9.247kg + 3.098cm − 4.330나이
// 에너지필요추정량(한국인 영양소 섭취기준 2020 산출식, 2025 개정에서도 성인 EER 동일): 남 662 − 9.53나이 + PA(15.91kg + 539.6m) / 여 354 − 6.91나이 + PA(9.36kg + 726m)
// 신체활동계수 PA: 남 1.0/1.11/1.25/1.48, 여 1.0/1.12/1.27/1.45 (비활동·저활동·활동·매우 활동)
// 2025 에너지 적정비율: 탄수화물 50~65%, 단백질 10~20%, 지방 15~30%
var PA = { m: [1, 1.11, 1.25, 1.48], f: [1, 1.12, 1.27, 1.45] };
// 2025 한국인 에너지필요추정량(성인, kcal/일): [나이 상한, 남, 여]
var EER_TABLE = [[29, 2600, 2000], [49, 2500, 1900], [64, 2200, 1700], [74, 2000, 1600], [Infinity, 1900, 1500]];
function bmr(sex, age, cm, kg, level) {
  var f = sex === 'f', m = cm / 100, pa = PA[f ? 'f' : 'm'][level];
  var mifflin = 9.99 * kg + 6.25 * cm - 4.92 * age + (f ? -161 : 5);
  var hb = f ? 447.593 + 9.247 * kg + 3.098 * cm - 4.330 * age : 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age;
  var eer = f ? 354 - 6.91 * age + pa * (9.36 * kg + 726 * m) : 662 - 9.53 * age + pa * (15.91 * kg + 539.6 * m);
  var row = EER_TABLE.filter(function (r) { return age <= r[0]; })[0], e = Math.round(eer);
  var g = function (lo, hi, kcalPerG) { return [Math.round(e * lo / kcalPerG), Math.round(e * hi / kcalPerG)]; };
  return {
    mifflin: Math.round(mifflin), hb: Math.round(hb), pa: pa, eer: e, table: f ? row[2] : row[1],
    diet: [e - 500, e - 1000], // 대한비만학회 권고: 하루 500~1,000kcal 적게(저열량식)
    carb: g(0.5, 0.65, 4), protein: g(0.1, 0.2, 4), fat: g(0.15, 0.3, 9)
  };
}
if (typeof module !== 'undefined') module.exports = { bmr: bmr };

// 검증: node bmr.js
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert'), x;
  // 남 30세 175cm 70kg 저활동: EER = 662 − 285.9 + 1.11×(1113.7 + 944.3) = 2660.48
  x = bmr('m', 30, 175, 70, 1);
  a.strictEqual(x.eer, 2660); a.strictEqual(x.mifflin, 1650); a.strictEqual(x.hb, 1696); a.strictEqual(x.table, 2500);
  a.deepStrictEqual(x.diet, [2160, 1660]); a.deepStrictEqual(x.carb, [333, 432]); a.deepStrictEqual(x.protein, [67, 133]); a.deepStrictEqual(x.fat, [44, 89]);
  // 여 30세 160cm 55kg 저활동: EER = 354 − 207.3 + 1.12×(514.8 + 1161.6) = 2024.268, Mifflin 549.45+1000−147.6−161 = 1240.85, HB 447.593+508.585+495.68−129.9 = 1321.958
  x = bmr('f', 30, 160, 55, 1);
  a.strictEqual(x.eer, 2024); a.strictEqual(x.mifflin, 1241); a.strictEqual(x.hb, 1322); a.strictEqual(x.table, 1900);
  // 비활동(PA 1.0)은 계수 없이 그대로: 남 662 − 285.9 + 1113.7 + 944.3 = 2434.1
  a.strictEqual(bmr('m', 30, 175, 70, 0).eer, 2434);
  // 매우 활동 계수: 남 1.48, 여 1.45
  a.strictEqual(bmr('m', 30, 175, 70, 3).pa, 1.48); a.strictEqual(bmr('f', 30, 160, 55, 3).pa, 1.45);
  // 나이 구간 경계: 29세 2600, 30세 2500, 64세 2200, 65세 2000, 75세 1900 (남)
  [[29, 2600], [30, 2500], [49, 2500], [50, 2200], [64, 2200], [65, 2000], [74, 2000], [75, 1900]].forEach(function (c) { a.strictEqual(bmr('m', c[0], 170, 65, 1).table, c[1], String(c[0])); });
  // 상식 점검: 19~29세 기준 체격(남 174cm·69kg, 여 161cm·56kg, 24세) 저활동 EER이 2025 표값(2600/2000)과 ±150 안
  a.ok(Math.abs(bmr('m', 24, 174, 69, 1).eer - 2600) <= 150); a.ok(Math.abs(bmr('f', 24, 161, 56, 1).eer - 2000) <= 150);
  console.log('ok 기초대사량 검증 통과');
}
