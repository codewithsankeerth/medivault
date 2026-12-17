import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authroutes.js";
import recordRoutes from "./routes/recordroutes.js";
import consentRoutes from "./routes/consentroutes.js";
import auditRoutes from "./routes/auditroutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : "*",
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "MediVault" }));
app.use("/api/auth", authRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/consents", consentRoutes);
app.use("/api/audit", auditRoutes);

connectDB().then(() => {
  app.listen(PORT, () => console.log(`MediVault API running on port ${PORT}`));
});