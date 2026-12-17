import mongoose from "mongoose";

const consentGrantSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    granteeId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    categories: [{ type: String, enum: ["lab_report", "immunization", "prescription", "physician_note"] }],
    expiresAt: { type: Date, required: true },
    status: { type: String, enum: ["active", "revoked"], default: "active" },
  },
  { timestamps: true }
);

export default mongoose.model("ConsentGrant", consentGrantSchema);