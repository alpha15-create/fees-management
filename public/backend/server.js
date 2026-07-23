const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "records.json");
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

app.use(express.json());
app.use(express.static(FRONTEND_DIR));

async function ensureDataFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf8");
  }
}

async function readRecords() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeRecords(records) {
  await ensureDataFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2), "utf8");
}

function normalizePayload(body = {}) {
  return {
    name: String(body.name || "").trim(),
    father: String(body.father || "").trim(),
    studentClass: String(body.studentClass || "").trim(),
    feeMonth: String(body.feeMonth || "").trim(),
    amount: Number(body.amount || 0),
    discount: Number(body.discount || 0),
    paidAmount: Number(body.paidAmount || 0),
    dueDate: String(body.dueDate || "").trim(),
    paymentMode: String(body.paymentMode || "Cash").trim(),
    rollNo: String(body.rollNo || "").trim(),
    notes: String(body.notes || "").trim(),
    createdAt: body.createdAt || new Date().toISOString(),
  };
}

function validateRecord(record) {
  if (!record.name || !record.father || !record.studentClass || !record.feeMonth || !record.dueDate) {
    return "Missing required fields.";
  }
  if (!Number.isFinite(record.amount) || record.amount <= 0) {
    return "Invalid amount.";
  }
  if (!Number.isFinite(record.discount) || record.discount < 0) {
    return "Invalid discount.";
  }
  if (!Number.isFinite(record.paidAmount) || record.paidAmount < 0) {
    return "Invalid paid amount.";
  }
  if (record.discount > record.amount) return "Discount cannot exceed amount.";
  if (record.paidAmount > record.amount - record.discount) return "Paid amount cannot exceed net amount.";
  return "";
}

app.get("/api/records", async (_req, res) => {
  try {
    const records = await readRecords();
    res.json({ records });
  } catch (error) {
    res.status(500).json({ error: "Failed to load records." });
  }
});

app.post("/api/records", async (req, res) => {
  try {
    const payload = normalizePayload(req.body);
    const error = validateRecord(payload);
    if (error) return res.status(400).json({ error });

    const records = await readRecords();
    const record = { id: crypto.randomUUID(), ...payload, createdAt: new Date().toISOString() };
    records.unshift(record);
    await writeRecords(records);
    res.status(201).json({ record });
  } catch {
    res.status(500).json({ error: "Failed to create record." });
  }
});

app.put("/api/records/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const payload = normalizePayload(req.body);
    const error = validateRecord(payload);
    if (error) return res.status(400).json({ error });

    const records = await readRecords();
    const idx = records.findIndex((r) => r.id === id);
    if (idx < 0) return res.status(404).json({ error: "Record not found." });

    records[idx] = { ...records[idx], ...payload, id };
    await writeRecords(records);
    res.json({ record: records[idx] });
  } catch {
    res.status(500).json({ error: "Failed to update record." });
  }
});

app.delete("/api/records/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const records = await readRecords();
    const next = records.filter((r) => r.id !== id);
    if (next.length === records.length) return res.status(404).json({ error: "Record not found." });
    await writeRecords(next);
    res.status(204).end();
  } catch {
    res.status(500).json({ error: "Failed to delete record." });
  }
});

app.use((_req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

ensureDataFile()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
