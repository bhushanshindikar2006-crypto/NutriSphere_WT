import { useState, useEffect, useContext, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageSquare, Calendar, FileText, Send, RefreshCw, AlertCircle, CheckCircle2, Plus, Check, CheckCheck } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../services/api";
import careTeamService from "../../services/careTeamService";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

export default function ClinicalCareTeam() {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const isDoctor = user?.role === "DOCTOR";

  const [patients, setPatients] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [activeTab, setActiveTab] = useState("messages");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Messaging
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  // Appointments
  const [appointments, setAppointments] = useState([]);

  // Instructions
  const [instructions, setInstructions] = useState([]);
  const [instForm, setInstForm] = useState({
    title: "",
    category: "DIETARY_PRECAUTION",
    instructionDetails: "",
    priority: "NORMAL",
  });
  const [savingInst, setSavingInst] = useState(false);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const endpoint = isDoctor ? "/doctors/patients" : "/dietitians/patients";
      const [patRes, inboxRes] = await Promise.allSettled([
        api.get(endpoint),
        careTeamService.getInbox(),
      ]);
      const rawList = patRes.status === "fulfilled" ? (patRes.value.data?.data || patRes.value.data || []) : [];
      const arr = Array.isArray(rawList) ? rawList : [];
      const inboxArr = inboxRes.status === "fulfilled" && Array.isArray(inboxRes.value) ? inboxRes.value : [];
      setPatients(arr);
      setInbox(inboxArr);

      const paramPid = searchParams.get("patientId");
      const preferredId =
        (paramPid && (arr.some((p) => String(p.patientUserId || p.userId || p.id) === String(paramPid)) ||
          inboxArr.some((c) => String(c.patientUserId) === String(paramPid)))
          ? String(paramPid)
          : null) ||
        (inboxArr.find((c) => Number(c.unreadCount || 0) > 0)?.patientUserId
          ? String(inboxArr.find((c) => Number(c.unreadCount || 0) > 0).patientUserId)
          : null) ||
        (inboxArr[0]?.patientUserId ? String(inboxArr[0].patientUserId) : null) ||
        (arr[0] ? String(arr[0].patientUserId || arr[0].userId || arr[0].id || "") : "");

      if (preferredId) {
        setSelectedPatientId((prev) => paramPid ? String(paramPid) : (prev || preferredId));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load assigned patient roster.");
    } finally {
      setLoading(false);
    }
  }, [isDoctor, searchParams]);

  const refreshInboxOnly = useCallback(async () => {
    try {
      const data = await careTeamService.getInbox();
      if (Array.isArray(data)) setInbox(data);
    } catch {
      // non-fatal
    }
  }, []);

  const loadPatientCareData = useCallback(async (pid) => {
    if (!pid) return;
    setError("");
    try {
      const [msgRes, apptRes, instRes] = await Promise.allSettled([
        careTeamService.getMessages(pid),
        careTeamService.getAppointments("ALL"),
        careTeamService.getInstructions(pid),
      ]);
      if (msgRes.status === "fulfilled") {
        setMessages(Array.isArray(msgRes.value) ? msgRes.value : []);
        await careTeamService.markMessagesRead(pid).catch(() => {});
        refreshInboxOnly();
      }
      if (apptRes.status === "fulfilled") {
        const allAppts = Array.isArray(apptRes.value) ? apptRes.value : [];
        setAppointments(allAppts.filter((a) => String(a.patientUserId) === String(pid)));
      }
      if (instRes.status === "fulfilled") {
        setInstructions(Array.isArray(instRes.value) ? instRes.value : []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to retrieve care team coordination records.");
    }
  }, [refreshInboxOnly]);

  const handleSelectPatient = (pid) => {
    const strPid = String(pid || "");
    setSelectedPatientId(strPid);
    if (strPid) {
      setSearchParams({ patientId: strPid }, { replace: true });
    }
  };

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (selectedPatientId) {
      loadPatientCareData(selectedPatientId);
    }
  }, [selectedPatientId, loadPatientCareData]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedPatientId || !messageText.trim()) return;
    setSendingMsg(true);
    setError("");
    try {
      const sent = await careTeamService.sendMessage({
        recipientUserId: Number(selectedPatientId),
        content: messageText.trim(),
      });
      setMessages((prev) => [...prev, sent]);
      setMessageText("");
      refreshInboxOnly();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send message.");
    } finally {
      setSendingMsg(false);
    }
  };

  const handleCreateInstruction = async (e) => {
    e.preventDefault();
    if (!selectedPatientId || !instForm.title.trim() || !instForm.instructionDetails.trim()) return;
    setSavingInst(true);
    setError("");
    setFeedback("");
    try {
      const created = await careTeamService.createInstruction({
        patientUserId: Number(selectedPatientId),
        title: instForm.title.trim(),
        category: instForm.category,
        instructionDetails: instForm.instructionDetails.trim(),
        priority: instForm.priority,
      });
      setInstructions((prev) => [created, ...prev]);
      setInstForm({ title: "", category: "DIETARY_PRECAUTION", instructionDetails: "", priority: "NORMAL" });
      setFeedback("Clinical instruction saved and shared with the patient.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to issue clinical instruction.");
    } finally {
      setSavingInst(false);
    }
  };

  const handleCancelAppointment = async (apptId) => {
    setError("");
    try {
      await careTeamService.cancelAppointment(apptId, "Cancelled by clinician from Care Team hub");
      await loadPatientCareData(selectedPatientId);
      setFeedback("Appointment cancelled.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel appointment.");
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "1.5rem 0" }}>
        <LoadingSkeleton count={5} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1120px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: 800 }}>Care Team Coordination</h1>
          <p className="text-muted" style={{ margin: "0.25rem 0 0 0" }}>
            Direct patient messaging, scheduled appointments, and clinical instructions.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <select
            className="input-field"
            value={selectedPatientId}
            onChange={(e) => handleSelectPatient(e.target.value)}
            aria-label="Select assigned patient"
            style={{ minWidth: "220px" }}
          >
            {patients.length === 0 && <option value="">No assigned patients</option>}
            {patients.map((p) => {
              const pid = String(p.patientUserId || p.userId || p.id);
              const name = p.patientName || p.fullName || `${p.firstName || ""} ${p.lastName || ""}`.trim() || `Patient #${pid}`;
              return (
                <option key={pid} value={pid}>
                  {name} (ID #{pid})
                </option>
              );
            })}
          </select>

          <button type="button" className="btn btn-outline btn-sm" onClick={() => loadPatientCareData(selectedPatientId)}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="ns-alert ns-alert-danger">
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="ns-alert ns-alert-success">
          <CheckCircle2 size={16} /> <span>{feedback}</span>
        </div>
      )}

      <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid var(--ns-border)", paddingBottom: "0.75rem", flexWrap: "wrap" }}>
        {[
          { id: "messages", label: `Messages (${messages.length})`, icon: MessageSquare },
          { id: "appointments", label: `Appointments (${appointments.length})`, icon: Calendar },
          { id: "instructions", label: `Clinical Instructions (${instructions.length})`, icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={active ? "btn btn-primary" : "btn btn-outline"}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.86rem" }}
            >
              <Icon size={15} /> {tab.label}
            </button>
          );
        })}
      </div>

      {!selectedPatientId ? (
        <EmptyState title="No Assigned Patients" description="Patient care conversations and instructions appear once a patient is assigned to you." />
      ) : activeTab === "messages" ? (
        <div style={{ display: "grid", gridTemplateColumns: inbox.length > 0 ? "minmax(250px, 310px) 1fr" : "1fr", gap: "1rem", alignItems: "start" }}>
          {inbox.length > 0 && (
            <div className="ns-card" style={{ padding: "0.85rem", display: "grid", gap: "0.55rem" }} data-testid="careteam-inbox-list">
              <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--ns-text-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Patient Inbox ({inbox.length})
              </div>
              {inbox.map((conv) => {
                const active = String(conv.patientUserId) === String(selectedPatientId);
                return (
                  <button
                    key={conv.patientUserId}
                    type="button"
                    onClick={() => handleSelectPatient(conv.patientUserId)}
                    style={{
                      textAlign: "left",
                      padding: "0.7rem 0.8rem",
                      borderRadius: "10px",
                      border: active ? "1.5px solid var(--ns-primary)" : "1px solid var(--ns-border)",
                      background: active ? "rgba(14, 165, 233, 0.08)" : "var(--ns-surface-alt)",
                      cursor: "pointer",
                      display: "grid",
                      gap: "0.2rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                      <strong style={{ fontSize: "0.88rem", color: "var(--ns-text)" }}>
                        {conv.patientName || `Patient #${conv.patientUserId}`}
                      </strong>
                      {Number(conv.unreadCount || 0) > 0 && (
                        <StatusBadge status="PENDING" size="sm">{conv.unreadCount} new</StatusBadge>
                      )}
                    </div>
                    <span style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {conv.lastMessage || "No messages yet"}
                    </span>
                    {conv.lastSentAt && (
                      <span style={{ fontSize: "0.7rem", color: "var(--ns-text-muted)" }}>
                        {new Date(conv.lastSentAt).toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="ns-card" style={{ display: "grid", gap: "1rem" }}>
            <div style={{ display: "grid", gap: "0.65rem", maxHeight: "420px", overflowY: "auto" }}>
              {messages.length === 0 ? (
                <EmptyState title="No Messages Yet" description="Send a direct clinical message to this patient below." />
              ) : (
                messages.map((m) => {
                  const isMine = Number(m.senderUserId) === Number(user?.id);
                  return (
                    <div
                      key={m.id}
                      style={{
                        padding: "0.75rem 1rem",
                        borderRadius: "10px",
                        background: isMine ? "var(--ns-primary-light, #e0f2fe)" : "var(--ns-surface-alt)",
                        border: "1px solid var(--ns-border)",
                        justifySelf: isMine ? "end" : "start",
                        maxWidth: "80%",
                      }}
                    >
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--ns-text-muted)", marginBottom: "0.2rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <span>{isMine ? "You" : m.senderName || "Patient"} • {m.sentAt ? new Date(m.sentAt).toLocaleString() : ""}</span>
                        {isMine && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.15rem" }}>
                            {m.isRead ? <CheckCheck size={13} color="#0284c7" /> : <Check size={13} color="#94a3b8" />}
                            <span>{m.isRead ? "Read" : "Sent"}</span>
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.9rem", color: "var(--ns-text)", whiteSpace: "pre-wrap" }}>{m.content}</div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendMessage} style={{ display: "flex", gap: "0.75rem" }}>
              <input
                type="text"
                className="input-field"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write a clinical follow-up message..."
                style={{ flex: 1 }}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={sendingMsg || !messageText.trim()}>
                <Send size={15} /> {sendingMsg ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </div>
      ) : activeTab === "appointments" ? (
        <div className="ns-card" style={{ display: "grid", gap: "0.85rem" }}>
          {appointments.length === 0 ? (
            <EmptyState title="No Appointments" description="No scheduled appointments were found for this patient." />
          ) : (
            appointments.map((appt) => (
              <div
                key={appt.id}
                style={{
                  padding: "0.9rem 1rem",
                  borderRadius: "10px",
                  border: "1px solid var(--ns-border)",
                  background: "var(--ns-surface-alt)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <strong>{appt.appointmentType || "Consultation"}</strong>
                    <StatusBadge status={appt.status} />
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.82rem", marginTop: "0.2rem" }}>
                    {appt.appointmentDate ? new Date(appt.appointmentDate).toLocaleString() : "TBD"} • {appt.reason || "Follow-up"}
                  </div>
                </div>
                {appt.status === "SCHEDULED" && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: "#dc2626", borderColor: "rgba(220,38,38,0.35)" }}
                    onClick={() => handleCancelAppointment(appt.id)}
                  >
                    Cancel Appointment
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <form onSubmit={handleCreateInstruction} className="ns-card" style={{ display: "grid", gap: "0.85rem" }}>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Issue New Clinical Instruction</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem" }}>
              <input
                type="text"
                className="input-field"
                placeholder="Instruction title (e.g. Low-Sodium Hydration Guidance)"
                value={instForm.title}
                onChange={(e) => setInstForm({ ...instForm, title: e.target.value })}
                required
              />
              <select
                className="input-field"
                value={instForm.category}
                onChange={(e) => setInstForm({ ...instForm, category: e.target.value })}
              >
                <option value="DIETARY_PRECAUTION">Dietary Precaution</option>
                <option value="MEDICATION_GUIDELINE">Medication Guideline</option>
                <option value="LIFESTYLE">Lifestyle</option>
                <option value="GENERAL">General</option>
              </select>
              <select
                className="input-field"
                value={instForm.priority}
                onChange={(e) => setInstForm({ ...instForm, priority: e.target.value })}
              >
                <option value="NORMAL">Normal Priority</option>
                <option value="HIGH">High Priority</option>
                <option value="URGENT">Urgent Priority</option>
              </select>
            </div>
            <textarea
              className="input-field"
              rows={3}
              placeholder="Write specific actionable patient instructions..."
              value={instForm.instructionDetails}
              onChange={(e) => setInstForm({ ...instForm, instructionDetails: e.target.value })}
              required
            />
            <div>
              <button type="submit" className="btn btn-primary" disabled={savingInst}>
                <Plus size={15} /> {savingInst ? "Saving..." : "Publish Instruction"}
              </button>
            </div>
          </form>

          <div className="ns-card" style={{ display: "grid", gap: "0.75rem" }}>
            {instructions.length === 0 ? (
              <EmptyState title="No Clinical Instructions Issued" description="Use the form above to publish patient guidance." />
            ) : (
              instructions.map((inst) => (
                <div
                  key={inst.id}
                  style={{
                    padding: "0.9rem 1rem",
                    borderRadius: "10px",
                    border: "1px solid var(--ns-border)",
                    background: "var(--ns-surface-alt)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <strong>{inst.title}</strong>
                    <span className="ns-chip ns-chip-info">{inst.priority || "NORMAL"} • {inst.category || "GENERAL"}</span>
                  </div>
                  <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.86rem", color: "var(--ns-text-secondary)" }}>
                    {inst.instructionDetails}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
