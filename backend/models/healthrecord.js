import mongoose from "mongoose";

const healthRecordSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["lab_report", "immunization", "prescription", "physician_note"],
      required: true,
    },    notes: { type: String, default: "" },
    attachmentUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("HealthRecord", healthRecordSchema);