import React from "react";
import { useEffect, useState } from "react";
import api from "./api";

const ALL_CATEGORIES = ["lab_report", "immunization", "prescription", "physician_note"];

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("mv_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [authMode, setAuthMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "patient", hospitalOrClinic: "" });
  const [msg, setMsg] = useState("");

  // Patient state
  const [records, setRecords] = useState([]);
  const [newRec, setNewRec] = useState({ title: "", category: "lab_report", notes: "", attachmentUrl: "" });
  const [clinicians, setClinicians] = useState([]);
  const [consentForm, setConsentForm] = useState({ granteeId: "", categories: ["lab_report"], hoursValid: 24 });
  const [grants, setGrants] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Clinician state
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [patientRecords, setPatientRecords] = useState([]);
  const [emergencyReason, setEmergencyReason] = useState("");

  const saveSession = (data) => {
    localStorage.setItem("mv_token", data.token);
    localStorage.setItem("mv_user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("mv_token");
    localStorage.removeItem("mv_user");
    setUser(null);
    setMsg("");
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post(endpoint, form);
      saveSession(data);
    } catch (err) {
      setMsg(err.response?.data?.message || "Authentication failed");
    }
  };

  const loadPatientData = async () => {
    const [recRes, grantRes, logRes, clinRes] = await Promise.all([
      api.get("/records/mine"),
      api.get("/consents/mine"),
      api.get("/audit/mine"),
      api.get("/auth/clinicians"),
    ]);
    setRecords(recRes.data);
    setGrants(grantRes.data);
    setAuditLogs(logRes.data);
    setClinicians(clinRes.data);
    if (clinRes.data[0] && !consentForm.granteeId) {
      setConsentForm((prev) => ({ ...prev, granteeId: clinRes.data[0]._id }));
    }
  };

  const loadClinicianData = async () => {
    const { data } = await api.get("/records/patients-list");
    setPatients(data);
    if (data[0] && !selectedPatient) setSelectedPatient(data[0]._id);
  };

  useEffect(() => {
    if (!user) return;
    if (user.role === "patient") loadPatientData();
    else loadClinicianData();
  }, [user]);

  const addRecord = async (e) => {
    e.preventDefault();
    await api.post("/records", newRec);
    setNewRec({ title: "", category: "lab_report", notes: "", attachmentUrl: "" });
    loadPatientData();
    setMsg("Record saved to your vault.");
  };

  const createConsent = async (e) => {
    e.preventDefault();
    await api.post("/consents", consentForm);
    loadPatientData();
    setMsg("Consent grant created.");
  };

  const revokeConsent = async (id) => {
    await api.patch(`/consents/${id}/revoke`);
    loadPatientData();
    setMsg("Consent revoked.");
  };

  const fetchConsentedRecords = async () => {
    setMsg("");
    try {
      const { data } = await api.get(`/records/patient/${selectedPatient}`);
      setPatientRecords(data.records);
    } catch (err) {
      setPatientRecords([]);
      setMsg(err.response?.data?.message || "Access denied");
    }
  };

  const triggerEmergencyAccess = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      const { data } = await api.post(`/records/emergency/${selectedPatient}`, { reason: emergencyReason });
      setPatientRecords(data.records);
      setEmergencyReason("");
      setMsg("Emergency triage access granted and logged to patient audit trail.");
    } catch (err) {
      setMsg(err.response?.data?.message || "Emergency access failed");
    }
  };

  if (!user) {
    return (
      <div style={{ maxWidth: 440, margin: "40px auto", fontFamily: "system-ui, sans-serif", padding: 16 }}>
        <h1>MediVault</h1>
        <p>Cross-Hospital Patient Health Locker with Granular Consent Control</p>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button onClick={() => setAuthMode("login")}>Login</button>
          <button onClick={() => setAuthMode("register")}>Register</button>
        </div>
        {msg && <p style={{ color: "crimson" }}>{msg}</p>}
        <form onSubmit={handleAuth} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {authMode === "register" && (
            <>
              <input
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="triage">Emergency Triage</option>
              </select>
              <input
                placeholder="Hospital / Clinic (optional)"
                value={form.hospitalOrClinic}
                onChange={(e) => setForm({ ...form, hospitalOrClinic: e.target.value })}
              />
            </>
          )}
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <button type="submit">{authMode === "login" ? "Sign In" : "Create Account"}</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 960, margin: "24px auto", fontFamily: "system-ui, sans-serif", padding: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2>MediVault — {user.name}</h2>
          <small>Role: <strong>{user.role}</strong> | {user.email}</small>
        </div>
        <button onClick={logout}>Logout</button>
      </header>
      {msg && <p style={{ background: "#f3f4f6", padding: 10, borderRadius: 6 }}>{msg}</p>}

      {user.role === "patient" ? (
        <div style={{ display: "grid", gap: 24, marginTop: 20 }}>
          <section>
            <h3>1. Add Health Record</h3>
            <form onSubmit={addRecord} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <input
                placeholder="Title (e.g., CBC Blood Panel)"
                value={newRec.title}
                onChange={(e) => setNewRec({ ...newRec, title: e.target.value })}
                required
              />
              <select value={newRec.category} onChange={(e) => setNewRec({ ...newRec, category: e.target.value })}>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                placeholder="Clinical notes / summary"
                value={newRec.notes}
                onChange={(e) => setNewRec({ ...newRec, notes: e.target.value })}
              />
              <input
                placeholder="Report URL (optional)"
                value={newRec.attachmentUrl}
                onChange={(e) => setNewRec({ ...newRec, attachmentUrl: e.target.value })}
              />
              <button type="submit">Save Record</button>
            </form>
            <ul>
              {records.map((r) => (
                <li key={r._id}>
                  <strong>{r.title}</strong> [{r.category}] — {r.notes}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3>2. Granular Consent Control</h3>
            <form onSubmit={createConsent} style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <select
                value={consentForm.granteeId}
                onChange={(e) => setConsentForm({ ...consentForm, granteeId: e.target.value })}
              >
                {clinicians.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.role})
                  </option>
                ))}
              </select>
              {ALL_CATEGORIES.map((cat) => (
                <label key={cat}>
                  <input
                    type="checkbox"
                    checked={consentForm.categories.includes(cat)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...consentForm.categories, cat]
                        : consentForm.categories.filter((x) => x !== cat);
                      setConsentForm({ ...consentForm, categories: next });
                    }}
                  />
                  {cat}
                </label>
              ))}
              <input
                type="number"
                min="1"
                max="720"
                style={{ width: 70 }}
                value={consentForm.hoursValid}
                onChange={(e) => setConsentForm({ ...consentForm, hoursValid: e.target.value })}
              />
              <span>hours</span>
              <button type="submit">Grant Access</button>
            </form>
            <ul>
              {grants.map((g) => (
                <li key={g._id}>
                  To <strong>{g.granteeId?.name || g.granteeId}</strong> | Categories: {g.categories.join(", ")} |
                  Expires: {new Date(g.expiresAt).toLocaleString()} | Status: <strong>{g.status}</strong>{" "}
                  {g.status === "active" && <button onClick={() => revokeConsent(g._id)}>Revoke</button>}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3>3. Access Audit Log</h3>
            <ul>
              {auditLogs.map((l) => (
                <li key={l._id}>
                  {new Date(l.createdAt).toLocaleString()} — <strong>{l.action}</strong> by{" "}
                  {l.actorId?.name || "System"} ({l.actorId?.role || ""}) {l.reason ? `— ${l.reason}` : ""}
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 20, marginTop: 20 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <label>Patient:</label>
            <select value={selectedPatient} onChange={(e) => setSelectedPatient(e.target.value)}>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
            <button onClick={fetchConsentedRecords}>View Consented Records</button>
          </div>

          {user.role === "triage" && (
            <form onSubmit={triggerEmergencyAccess} style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="Emergency triage justification (required)"
                value={emergencyReason}
                onChange={(e) => setEmergencyReason(e.target.value)}
                style={{ flex: 1 }}
                required
              />
              <button type="submit">Emergency Triage Override</button>
            </form>
          )}

          <ul>
            {patientRecords.map((r) => (
              <li key={r._id}>
                <strong>{r.title}</strong> [{r.category}] — {r.notes}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}