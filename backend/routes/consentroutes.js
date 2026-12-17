import express from "express";
import HealthRecord from "../models/healthrecord.js";
import ConsentGrant from "../models/consentgrant.js";
import AuditLog from "../models/auditlog.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({ message: "Only patients can grant consent" });
  }
  const { granteeId, categories, hoursValid = 24 } = req.body;
  const expiresAt = new Date(Date.now() + Number(hoursValid) * 60 * 60 * 1000);

  const grant = await ConsentGrant.create({
    patientId: req.user._id,
    granteeId,
    categories,
    expiresAt,
    status: "active",
  });

  await AuditLog.create({
    actorId: req.user._id,
    patientId: req.user._id,
    action: "GRANT_CONSENT",
    reason: `Granted ${categories.join(", ")} for ${hoursValid}h`,
  });

  res.status(201).json(grant);
});

router.get("/mine", requireAuth, async (req, res) => {
  const grants = await ConsentGrant.find({ patientId: req.user._id })
    .populate("granteeId", "name email role hospitalOrClinic")
    .sort({ createdAt: -1 });
  res.json(grants);
});

router.patch("/:id/revoke", requireAuth, async (req, res) => {
  const grant = await ConsentGrant.findOne({ _id: req.params.id, patientId: req.user._id });
  if (!grant) return res.status(404).json({ message: "Consent grant not found" });

  grant.status = "revoked";
  await grant.save();

  await AuditLog.create({
    actorId: req.user._id,
    patientId: req.user._id,
    action: "REVOKE_CONSENT",
    reason: `Revoked grant ${grant._id}`,
  });

  res.json(grant);
});

export default router;