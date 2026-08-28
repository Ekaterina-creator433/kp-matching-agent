function formatMoney(n) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n);
}

function buildLetter(zakupka, contractor) {
  return {
    id: `${zakupka.id}-${contractor.id}`,
    to: contractor.email,
    subject: `Запрос КП: ${zakupka.name}`,
    body:
      `Добрый день!\n\n` +
      `Просим направить коммерческое предложение по закупке:\n` +
      `• Заказчик: ${zakupka.customer}\n` +
      `• Предмет: ${zakupka.name}\n` +
      `• НМЦК: ${formatMoney(zakupka.nmck)} руб.\n` +
      `• Дедлайн подачи: ${zakupka.deadline}\n\n` +
      `Ждём Ваше КП до указанного срока. Благодарим за оперативность.\n\n` +
      `С уважением,\nотдел пресейла`
  };
}

module.exports = { buildLetter, formatMoney };
