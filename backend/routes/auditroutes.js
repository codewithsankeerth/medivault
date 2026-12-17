import express from "express";
import HealthRecord from "../models/healthrecord.js";
import ConsentGrant from "../models/consentgrant.js";
import AuditLog from "../models/auditlog.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/mine", requireAuth, async (req, res) => {
  const logs = await AuditLog.find({ patientId: req.user._id })
    .populate("actorId", "name email role")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(logs);
});

export default router;