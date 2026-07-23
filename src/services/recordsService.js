const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DATA_FILE = path.join(DATA_DIR, "fees.json");
const LEGACY_TXT = path.join(ROOT_DIR, "fees.txt");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore() {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    tryMigrateFromTxt();
  }
  if (!fs.existsSync(DATA_FILE)) {
    writeStore([]);
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data.records) ? data.records : [];
  } catch {
    return [];
  }
}

function writeStore(records) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify({ records }, null, 2), "utf8");
}

function tryMigrateFromTxt() {
  if (fs.existsSync(DATA_FILE) || !fs.existsSync(LEGACY_TXT)) return;
  const text = fs.readFileSync(LEGACY_TXT, "utf8");
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length <= 1) return;

  const records = [];
  for (let i = 1; i < lines.length; i += 1) {
    const parts = lines[i].trim().split(/\s+/);
    if (parts.length < 3) continue;
    const amount = parts[parts.length - 1];
    const father = parts.length === 3 ? parts[1] : parts.slice(1, -1).join(" ");
    const name = parts[0];
    records.push({
      id: crypto.randomUUID(),
      name,
      father,
      amount,
    });
  }

  if (records.length) {
    writeStore(records);
    console.log(`Imported ${records.length} record(s) from fees.txt into data/fees.json`);
  }
}

function ensureDataReady() {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    tryMigrateFromTxt();
    if (!fs.existsSync(DATA_FILE)) {
      writeStore([]);
    }
  }
}

function listRecords() {
  return readStore();
}

function addRecord(payload) {
  const records = readStore();
  const record = {
    id: crypto.randomUUID(),
    name: payload.name,
    father: payload.father,
    amount: payload.amount,
  };
  records.push(record);
  writeStore(records);
  return record;
}

function editRecord(id, payload) {
  const records = readStore();
  const index = records.findIndex((record) => record.id === id);
  if (index === -1) return null;
  records[index] = { ...records[index], ...payload };
  writeStore(records);
  return records[index];
}

function removeRecord(id) {
  const records = readStore();
  const next = records.filter((record) => record.id !== id);
  if (next.length === records.length) return false;
  writeStore(next);
  return true;
}

module.exports = {
  ensureDataReady,
  listRecords,
  addRecord,
  editRecord,
  removeRecord,
};
