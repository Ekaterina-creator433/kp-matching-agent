function formatMoney(n) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n);
}

function table(rows) {
  const widths = {};
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      widths[k] = Math.max(widths[k] || 0, String(r[k]).length);
    }
  }
  const header = Object.keys(rows[0] || {}).map((k) => k.padEnd(widths[k])).join("  ");
  const lines = rows.map((r) =>
    Object.keys(r).map((k) => String(r[k]).padEnd(widths[k])).join("  ")
  );
  return [header, "-".repeat(header.length), ...lines].join("\n");
}

module.exports = { formatMoney, table };
