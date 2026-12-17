import express from "express";
import HealthRecord from "../models/healthrecord.js";
import ConsentGrant from "../models/consentgrant.js";
import AuditLog from "../models/auditlog.js";
import User from "../models/user.js";
import { requireAuth } from "../middleware/auth.js";
const router = express.Router();

// Patient creates a health record
router.post("/", requireAuth, async (req, res) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({ message: "Only patients can add locker records" });
  }
  const { title, category, recordDate, notes, attachmentUrl } = req.body;
  const record = await HealthRecord.create({
    patientId: req.user._id,
    title,
    category,
    recordDate: recordDate || new Date(),
    notes,
    attachmentUrl,
  });

  await AuditLog.create({
    actorId: req.user._id,
    patientId: req.user._id,
    recordId: record._id,
    action: "CREATE_RECORD",
  });

  res.status(201).json(record);
});

// Patient views their own records
router.get("/mine", requireAuth, async (req, res) => {
  const records = await HealthRecord.find({ patientId: req.user._id }).sort({ createdAt: -1 });
  res.json(records);
});

// List patients so clinicians can pick a patient ID/email in the demo UI
router.get("/patients-list", requireAuth, async (req, res) => {
  if (!["doctor", "triage"].includes(req.user.role)) {
    return res.status(403).json({ message: "Clinicians only" });
  }
  const patients = await User.find({ role: "patient" }).select("_id name email");
  res.json(patients);
});

// Clinician views consented records for a patient
router.get("/patient/:patientId", requireAuth, async (req, res) => {
  if (!["doctor", "triage"].includes(req.user.role)) {
    return res.status(403).json({ message: "Clinicians only" });
  }

  const now = new Date();
  const grants = await ConsentGrant.find({
    patientId: req.params.patientId,
    granteeId: req.user._id,
    status: "active",
    expiresAt: { $gt: now },
  });

  const allowedCategories = [...new Set(grants.flatMap((g) => g.categories))];
  if (!allowedCategories.length) {
    return res.status(403).json({ message: "No active consent grant for this patient" });
  }

  const records = await HealthRecord.find({
    patientId: req.params.patientId,
    category: { $in: allowedCategories },
  }).sort({ createdAt: -1 });

  await AuditLog.create({
    actorId: req.user._id,
    patientId: req.params.patientId,
    action: "VIEW_RECORD",
    reason: `Consented categories: ${allowedCategories.join(", ")}`,
  });

  res.json({ allowedCategories, records });
});

// Emergency triage read with mandatory reason + audit trail
router.post("/emergency/:patientId", requireAuth, async (req, res) => {
  if (req.user.role !== "triage") {
    return res.status(403).json({ message: "Emergency access requires triage role" });
  }
  const { reason } = req.body;
  if (!reason || reason.trim().length < 5) {
    return res.status(400).json({ message: "Emergency justification reason is required" });
  }

  const records = await HealthRecord.find({ patientId: req.params.patientId }).sort({ createdAt: -1 });
  await AuditLog.create({
    actorId: req.user._id,
    patientId: req.params.patientId,
    action: "EMERGENCY_ACCESS",
    reason: reason.trim(),
  });

  res.json({ emergency: true, records });
});

export default router;