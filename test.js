const { load } = require("./src/match");
const { matchContractor } = require("./src/match");
const { buildLetter } = require("./src/letters");

let pass = 0;
let fail = 0;

function assert(cond, msg) {
  if (cond) {
    pass++;
    console.log(`  ✓ ${msg}`);
  } else {
    fail++;
    console.error(`  ✗ ${msg}`);
  }
}

const z1 = load("zakupki.json")[0]; // оборудование, ЦФО
const z2 = load("zakupki.json")[1]; // СМР, УФО

console.log("Закупка 1 (оборудование, ЦФО):");
const m1 = matchContractor(z1);
assert(m1.length === 2, `подобрано 2 подрядчика (получено ${m1.length})`);
assert(m1.some((m) => m.contractor.id === "p1"), "включён ВолгаЭнергоПоставка (ЦФО+оборудование)");
assert(m1.some((m) => m.contractor.id === "p4"), "включён ЭнергоТехКомплект (ЦФО+оборудование)");
assert(!m1.some((m) => m.contractor.id === "p2"), "исключён УралПромКомплект (не тот регион)");

console.log("Закупка 2 (СМР, УФО):");
const m2 = matchContractor(z2);
assert(m2.length === 1, `подобран 1 подрядчик (получено ${m2.length})`);
assert(m2.some((m) => m.contractor.id === "p2"), "включён УралПромКомплект (УФО+СМР)");

console.log("Письмо:");
const letter = buildLetter(z1, load("registry.json")[0]);
assert(letter.subject.includes("Поставка"), "тема письма содержит предмет закупки");
assert(letter.body.includes("Владимирэнерго"), "тело письма содержит заказчика");
assert(/18[^\d]500[^\d]000/.test(letter.body), "тело письма содержит НМЦК (18 500 000)");

console.log(`\nИтого: ${pass} прошло, ${fail} не прошло`);
process.exit(fail ? 1 : 0);
