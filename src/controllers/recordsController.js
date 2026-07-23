const {
  listRecords,
  addRecord,
  editRecord,
  removeRecord,
} = require("../services/recordsService");
const { HttpError } = require("../utils/httpError");

function normalizePayload(body) {
  const name = String(body?.name ?? "").trim();
  const father = String(body?.father ?? "").trim();
  const amount = String(body?.amount ?? "").trim();
  return { name, father, amount };
}

function validatePayload(payload) {
  if (!payload.name || !payload.father || !payload.amount) {
    throw new HttpError(400, "Name, father name, and amount are required.");
  }
}

function getRecords(_req, res, next) {
  try {
    res.json({ records: listRecords() });
  } catch (err) {
    next(err);
  }
}

function createRecord(req, res, next) {
  try {
    const payload = normalizePayload(req.body);
    validatePayload(payload);
    const record = addRecord(payload);
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
}

function updateRecord(req, res, next) {
  try {
    const payload = normalizePayload(req.body);
    validatePayload(payload);
    const record = editRecord(req.params.id, payload);
    if (!record) {
      throw new HttpError(404, "Record not found.");
    }
    res.json(record);
  } catch (err) {
    next(err);
  }
}

function deleteRecord(req, res, next) {
  try {
    const deleted = removeRecord(req.params.id);
    if (!deleted) {
      throw new HttpError(404, "Record not found.");
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRecords,
  createRecord,
  updateRecord,
  deleteRecord,
};
