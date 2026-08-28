const fs = require("node:fs");
const path = require("node:path");
const DATA = path.join(__dirname, "data");

function load(file) {
  const raw = fs.readFileSync(path.join(DATA, file), "utf8");
  return JSON.parse(raw.replace(/^\uFEFF/, ""));
}

function matchContractor(zakupka) {
  const registry = load("registry.json");
  const profile = String(zakupka.profile || "");
  const regions = zakupka.regions || [zakupka.mrf || ""];

  return registry
    .map((c) => {
      const regionOk = c.regions.some((r) => regions.includes(r));
      const profileOk = profile === "" || c.profile.includes(profile);
      const matchedRegions = c.regions.filter((r) => regions.includes(r));
      const matchedProfiles = c.profile.filter((p) => p === profile);
      return { contractor: c, regionOk, profileOk, matchedRegions, matchedProfiles };
    })
    .filter((r) => r.regionOk && r.profileOk);
}

module.exports = { matchContractor, load };
