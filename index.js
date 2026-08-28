#!/usr/bin/env node
const { load } = require("./src/match");
const { matchContractor } = require("./src/match");
const { buildLetter, formatMoney } = require("./src/letters");
const { createRequests, markSent, markKpReceived, pendingReminders, getDeal } = require("./src/mail");
const { table } = require("./src/format");
const fs = require("node:fs");
const path = require("node:path");

const HELP = `
Автоподбор подрядчиков и рассылка запросов КП по госзакупкам

Использование:
  node index.js <команда> [--id <закупка>] [--contractor <id>]

Команды:
  process   Подбор подрядчиков по закупке + подготовка запроса КП
  letters   Показать готовые письма-запросы для выбранной закупки
  send      «Отправить» запросы (mock: помечает sent) и вывести письма
  remind    Список подрядчиков, кому напомнить (запрос отправлен, КП нет)
  kp        Отметить, что КП получено: --id <закупка> --contractor <id>
  status    Сводка по закупке
  list      Список закупок и реестр подрядчиков
  help      Эта справка

Параметры:
  --id <id>        id закупки (по умолчанию первая)
  --contractor <id> id подрядчика (для kp)

Примеры:
  node index.js list
  node index.js process --id 32123045678
  node index.js send --id 32123045678
  node index.js kp --id 32123045678 --contractor p1
  node index.js remind --id 32123045678
  node index.js status --id 32123045678
`;

function findZakupka(id) {
  const zakupki = load("zakupki.json");
  return zakupki.find((z) => z.id === id) || zakupki[0];
}

function argVal(args, flag, def) {
  const i = args.indexOf(flag);
  if (i >= 0 && args[i + 1]) return args[i + 1];
  return def;
}

function main() {
  const args = process.argv.slice(2);
  const cmd = (args[0] || "help").toLowerCase();
  const id = argVal(args, "--id");

  switch (cmd) {
    case "help":
    case "-h":
    case "--help":
      console.log(HELP);
      break;

    case "list": {
      console.log("ЗАКУПКИ\n");
      console.log(
        table(
          load("zakupki.json").map((z) => ({
            id: z.id,
            заказчик: z.customer,
            предмет: z.name.slice(0, 40),
            НМЦК: formatMoney(z.nmck),
            дедлайн: z.deadline,
            профиль: z.profile
          }))
        )
      );
      console.log("\nРЕЕСТР ПОДРЯДЧИКОВ\n");
      console.log(
        table(
          load("registry.json").map((c) => ({
            id: c.id,
            название: c.name,
            email: c.email,
            регионы: c.regions.join(","),
            профиль: c.profile.join(",")
          }))
        )
      );
      break;
    }

    case "process": {
      const z = findZakupka(id);
      const matched = matchContractor(z);
      createRequests(z, matched);

      console.log(`ЗАКУПКА: ${z.id} — ${z.name}\n`);
      console.log(`Заказчик: ${z.customer}`);
      console.log(`НМЦК: ${formatMoney(z.nmck)} руб.`);
      console.log(`Дедлайн: ${z.deadline} | Регион: ${z.mrf} | Профиль: ${z.profile}\n`);

      if (matched.length === 0) {
        console.log("Нет подходящих подрядчиков (регион + профиль).");
        break;
      }

      console.log(`ПОДОБРАНО ПОДРЯДЧИКОВ: ${matched.length}\n`);
      console.log(
        table(
          matched.map((m) => ({
            id: m.contractor.id,
            название: m.contractor.name,
            email: m.contractor.email,
            регионы: m.matchedRegions.join(","),
            профиль: m.matchedProfiles.join(",")
          }))
        )
      );

      const letters = matched.map((m) => buildLetter(z, m.contractor));
      console.log(`\nПИСЕМ-ЗАПРОСОВ ПОДГОТОВЛЕНО: ${letters.length}`);
      console.log("Используйте: node index.js send --id " + z.id);
      break;
    }

    case "letters": {
      const z = findZakupka(id);
      const matched = matchContractor(z);
      matched.forEach((m, i) => {
        const l = buildLetter(z, m.contractor);
        console.log(`--- Письмо ${i + 1}: ${m.contractor.name} <${l.to}> ---\n`);
        console.log(`Тема: ${l.subject}\n`);
        console.log(l.body + "\n");
      });
      if (!matched.length) console.log("Нет подходящих подрядчиков.");
      break;
    }

    case "send": {
      const z = findZakupka(id);
      const matched = matchContractor(z);
      markSent(z, matched);
      console.log(`Отправлено запросов КП по закупке ${z.id}: ${matched.length}\n`);
      matched.forEach((m) => {
        const l = buildLetter(z, m.contractor);
        console.log(`→ ${m.contractor.name} <${l.to}>`);
      });
      break;
    }

    case "remind": {
      const z = findZakupka(id);
      const list = pendingReminders(z);
      if (list.length === 0) {
        console.log(`По закупке ${z.id} напоминания не требуются (все КП получены или запросы не отправлены).`);
        break;
      }
      console.log(`НАПОМНИТЬ (${list.length}): не прислали КП к дедлайну ${z.deadline}\n`);
      list.forEach((r) => {
        console.log(`• ${r.name} (id ${r.contractorId})`);
      });
      break;
    }

    case "kp": {
      const z = findZakupka(id);
      const cid = argVal(args, "--contractor");
      if (!cid) {
        console.log("Укажите --contractor <id>.");
        break;
      }
      markKpReceived(z, cid);
      console.log(`КП получено от ${cid} по закупке ${z.id}.`);
      break;
    }

    case "status": {
      const z = findZakupka(id);
      const deal = getDeal(z);
      console.log(`СТАТУС ПО ЗАКУПКЕ ${z.id} — ${z.name}\n`);
      if (!deal) {
        console.log("Ещё не обработана. Запустите: node index.js process --id " + z.id);
        break;
      }
      const rows = Object.values(deal.requestors).map((r) => ({
        подрядчик: r.name,
        запрос: r.sent ? "отправлен" : "не отправлен",
        КП: r.kpReceived ? "получено" : "нет"
      }));
      console.log(table(rows));
      console.log(`\nДедлайн КП: ${z.deadline}`);
      break;
    }

    default:
      console.log(`Неизвестная команда "${cmd}". Введите "node index.js help".`);
      process.exitCode = 1;
  }
}

main();
