const fs = require("node:fs");
const path = require("node:path");
const { load } = require("./match");

const STATE = path.join(__dirname, "data", "state.json");

function readState() {
  return load("state.json");
}

function writeState(state) {
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2), "utf8");
}

function ensureDeal(state, zakupka) {
  if (!state.deals[zakupka.id]) {
    state.deals[zakupka.id] = {
      zakupka,
      requestors: {}, // contractorId -> { letter, sent, kpReceived }
      outbox: []
    };
  }
  return state.deals[zakupka.id];
}

function createRequests(zakupka, contractors) {
  const state = readState();
  const deal = ensureDeal(state, zakupka);

  for (const { contractor } of contractors) {
    if (!deal.requestors[contractor.id]) {
      deal.requestors[contractor.id] = {
        contractorId: contractor.id,
        name: contractor.name,
        sent: false,
        kpReceived: false
      };
    }
  }
  writeState(state);
  return deal.requestors;
}

function markSent(zakupka, contractors) {
  const state = readState();
  const deal = ensureDeal(state, zakupka);
  for (const { contractor } of contractors) {
    if (deal.requestors[contractor.id]) deal.requestors[contractor.id].sent = true;
  }
  writeState(state);
}

function markKpReceived(zakupka, contractorId) {
  const state = readState();
  const deal = ensureDeal(state, zakupka);
  if (deal.requestors[contractorId]) deal.requestors[contractorId].kpReceived = true;
  writeState(state);
}

function pendingReminders(zakupka) {
  const state = readState();
  const deal = state.deals[zakupka.id];
  if (!deal) return [];
  return Object.values(deal.requestors).filter((r) => r.sent && !r.kpReceived);
}

function getDeal(zakupka) {
  const state = readState();
  return state.deals[zakupka.id] || null;
}

module.exports = {
  readState,
  writeState,
  createRequests,
  markSent,
  markKpReceived,
  pendingReminders,
  getDeal
};
