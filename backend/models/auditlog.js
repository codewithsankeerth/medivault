import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    recordId: { type: mongoose.Schema.Types.ObjectId, ref: "HealthRecord" },
    action: {
      type: String,
      enum: ["CREATE_RECORD", "GRANT_CONSENT", "REVOKE_CONSENT", "VIEW_RECORD", "EMERGENCY_ACCESS"],
      required: true,
    },
    reason: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("AuditLog", auditLogSchema);