import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Stethoscope,
  Apple,
  MessageSquare,
  Calendar,
  Clock,
  Send,
  Check,
  CheckCheck,
  Plus,
  X,
  ShieldCheck,
  AlertCircle,
  Phone,
  Mail,
  Building,
  Award,
  FileText,
  Video,
  MapPin,
  RefreshCw,
  Lock
} from "lucide-react";
import careTeamService from "../../services/careTeamService";
import Card from "../../components/common/Card";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import EmptyState from "../../components/common/EmptyState";

export default function HealthcareTeam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";

  // Navigation tab state: "overview", "messages", "appointments", "consultations", "instructions"
  const [activeTab, setActiveTab] = useState(initialTab);

  // Care team overview data
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Private Messaging state
  const [selectedClinician, setSelectedClinician] = useState(null); // active clinician to chat with
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef(null);

  // Appointments state
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentFilter, setAppointmentFilter] = useState("ALL"); // "ALL", "UPCOMING", "COMPLETED", "CANCELLED"
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState({
    clinicianUserId: "",
    appointmentDate: "",
    appointmentType: "TELECONSULTATION",
    reason: "",
    location: ""
  });
  const [submittingBook, setSubmittingBook] = useState(false);
  const [cancelModalAppt, setCancelModalAppt] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancellingAppt, setCancellingAppt] = useState(false);
  const [rescheduleModalAppt, setRescheduleModalAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [reschedulingAppt, setReschedulingAppt] = useState(false);

  // Consultations state
  const [consultations, setConsultations] = useState([]);
  const [consultationsLoading, setConsultationsLoading] = useState(false);
  const [selectedConsultation, setSelectedConsultation] = useState(null);

  // Clinical Instructions state
  const [instructions, setInstructions] = useState([]);
  const [instructionsLoading, setInstructionsLoading] = useState(false);
  const [instructionAuthorFilter, setInstructionAuthorFilter] = useState("ALL"); // "ALL", "DOCTOR", "DIETITIAN"

  // 1. Fetch Care Team Overview
  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const data = await careTeamService.getOverview();
      setOverview(data);

      // Default selected clinician for messaging
      if (!selectedClinician) {
        if (data?.assignedDoctor) {
          setSelectedClinician(data.assignedDoctor);
        } else if (data?.assignedDietitian) {
          setSelectedClinician(data.assignedDietitian);
        }
      }
    } catch (err) {
      console.error("Failed to load care team overview", err);
      setError("Unable to retrieve healthcare team details. Please check your connection.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedClinician]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Sync tab with URL param
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  // 2. Fetch Messages when a clinician is selected in messaging tab
  const loadMessages = useCallback(async (targetUserId, markRead = true) => {
    if (!targetUserId) return;
    try {
      const list = await careTeamService.getMessages(targetUserId);
      setMessages(Array.isArray(list) ? list : []);

      if (markRead) {
        careTeamService.markMessagesRead(targetUserId).catch(() => {});
      }
    } catch (err) {
      console.error("Failed to load messages", err);
    }
  }, []);

  // Polling for new messages every 4 seconds when in "messages" tab
  useEffect(() => {
    if (activeTab === "messages" && selectedClinician?.userId) {
      setMessagesLoading(true);
      loadMessages(selectedClinician.userId, true).finally(() => setMessagesLoading(false));

      const interval = setInterval(() => {
        loadMessages(selectedClinician.userId, false);
      }, 4000);

      return () => clearInterval(interval);
    }
  }, [activeTab, selectedClinician, loadMessages]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Handle Send Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedClinician?.userId || sendingMessage) return;

    const content = messageInput.trim();
    setMessageInput("");
    setSendingMessage(true);

    try {
      const sent = await careTeamService.sendMessage({
        recipientUserId: selectedClinician.userId,
        content: content
      });

      setMessages((prev) => [...prev, sent]);
      loadOverview(true); // update unread counters
    } catch (err) {
      console.error("Failed to send message", err);
      alert(err.response?.data?.message || "Failed to deliver message. Please try again.");
    } finally {
      setSendingMessage(false);
    }
  };

  // 3. Fetch Appointments
  const loadAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    try {
      const list = await careTeamService.getAppointments(appointmentFilter);
      setAppointments(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load appointments", err);
    } finally {
      setAppointmentsLoading(false);
    }
  }, [appointmentFilter]);

  useEffect(() => {
    if (activeTab === "appointments") {
      loadAppointments();
    }
  }, [activeTab, loadAppointments]);

  // Handle Book Appointment Submit
  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!bookForm.clinicianUserId || !bookForm.appointmentDate) {
      alert("Please select a healthcare professional and appointment time.");
      return;
    }

    setSubmittingBook(true);
    try {
      await careTeamService.bookAppointment({
        clinicianUserId: Number(bookForm.clinicianUserId),
        appointmentDate: bookForm.appointmentDate,
        appointmentType: bookForm.appointmentType,
        reason: bookForm.reason || "Routine Health & Nutrition Check-in",
        location: bookForm.location || ""
      });

      setShowBookModal(false);
      setBookForm({
        clinicianUserId: "",
        appointmentDate: "",
        appointmentType: "TELECONSULTATION",
        reason: "",
        location: ""
      });
      loadAppointments();
      loadOverview(true);
    } catch (err) {
      console.error("Failed to book appointment", err);
      alert(err.response?.data?.message || "Failed to schedule appointment.");
    } finally {
      setSubmittingBook(false);
    }
  };

  // Handle Cancel Appointment
  const handleCancelAppointment = async () => {
    if (!cancelModalAppt || !cancelReason.trim()) {
      alert("Please specify a reason for cancellation.");
      return;
    }

    setCancellingAppt(true);
    try {
      await careTeamService.cancelAppointment(cancelModalAppt.id, cancelReason.trim());
      setCancelModalAppt(null);
      setCancelReason("");
      loadAppointments();
      loadOverview(true);
    } catch (err) {
      console.error("Failed to cancel appointment", err);
      alert(err.response?.data?.message || "Failed to cancel appointment.");
    } finally {
      setCancellingAppt(false);
    }
  };

  // Handle Reschedule Appointment
  const handleRescheduleAppointment = async () => {
    if (!rescheduleModalAppt || !rescheduleDate) {
      alert("Please select a new date and time.");
      return;
    }

    setReschedulingAppt(true);
    try {
      await careTeamService.rescheduleAppointment(rescheduleModalAppt.id, rescheduleDate, "Patient requested reschedule");
      setRescheduleModalAppt(null);
      setRescheduleDate("");
      loadAppointments();
      loadOverview(true);
    } catch (err) {
      console.error("Failed to reschedule appointment", err);
      alert(err.response?.data?.message || "Failed to reschedule appointment.");
    } finally {
      setReschedulingAppt(false);
    }
  };

  // 4. Fetch Consultations
  const loadConsultations = useCallback(async () => {
    setConsultationsLoading(true);
    try {
      const list = await careTeamService.getConsultations();
      setConsultations(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load consultations", err);
    } finally {
      setConsultationsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "consultations") {
      loadConsultations();
    }
  }, [activeTab, loadConsultations]);

  // 5. Fetch Clinical Instructions
  const loadInstructions = useCallback(async () => {
    setInstructionsLoading(true);
    try {
      const list = await careTeamService.getInstructions();
      setInstructions(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load instructions", err);
    } finally {
      setInstructionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "instructions") {
      loadInstructions();
    }
  }, [activeTab, loadInstructions]);

  // Filtered Instructions
  const filteredInstructions = instructions.filter((inst) => {
    if (instructionAuthorFilter === "DOCTOR") return inst.authorRole === "DOCTOR";
    if (instructionAuthorFilter === "DIETITIAN") return inst.authorRole === "DIETITIAN";
    return true;
  });

  // Quick switch to chat with a specific clinician
  const openChatWith = (clinician) => {
    setSelectedClinician(clinician);
    handleTabChange("messages");
  };

  // Format Helper for Timestamps
  const formatTime = (isoStr) => {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_e) {
      return "";
    }
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    } catch (_e) {
      return "";
    }
  };

  if (loading && !overview) {
    return (
      <div style={{ maxWidth: "1180px", margin: "0 auto", padding: "1.5rem 0", display: "grid", gap: "1.5rem" }}>
        <div>
          <div style={{ height: "32px", width: "260px", background: "#e2e8f0", borderRadius: "8px", marginBottom: "0.5rem" }} />
          <div style={{ height: "18px", width: "420px", background: "#f1f5f9", borderRadius: "6px" }} />
        </div>
        <LoadingSkeleton count={4} />
      </div>
    );
  }

  const assignedDoc = overview?.assignedDoctor;
  const assignedDiet = overview?.assignedDietitian;

  return (
    <div style={{ maxWidth: "1180px", margin: "0 auto", display: "grid", gap: "1.75rem", paddingBottom: "4rem" }}>
      {/* 1. PAGE HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1.25rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <h1 style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--text-main)", letterSpacing: "-0.025em", margin: 0 }}>
              My Healthcare Team
            </h1>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "rgba(2, 132, 199, 0.1)", color: "var(--primary, #0284c7)", padding: "0.25rem 0.65rem", borderRadius: "9999px" }}>
              Clinical Coordination
            </span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginTop: "0.35rem", marginBottom: 0 }}>
            Connect with your assigned doctor and dietitian, manage consultations and stay updated with your care.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadOverview(true)}
          className="btn btn-outline"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.45rem 0.75rem", fontSize: "0.82rem" }}
          disabled={refreshing}
        >
          <RefreshCw size={14} className={refreshing ? "spin-icon" : ""} />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "0.75rem 1rem", borderRadius: "8px", color: "#b91c1c", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* NAVIGATION TABS */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--border-color)", gap: "0.5rem", overflowX: "auto" }}>
        {[
          { id: "overview", label: "My Doctor & Dietitian", icon: <ShieldCheck size={16} /> },
          {
            id: "messages",
            label: "Private Messages",
            icon: <MessageSquare size={16} />,
            badge: (overview?.unreadMessagesDoctorCount || 0) + (overview?.unreadMessagesDietitianCount || 0)
          },
          {
            id: "appointments",
            label: "Upcoming Appointments",
            icon: <Calendar size={16} />,
            badge: overview?.upcomingAppointmentsCount || 0
          },
          { id: "consultations", label: "Consultation History", icon: <FileText size={16} /> },
          {
            id: "instructions",
            label: "Clinical Instructions",
            icon: <Award size={16} />,
            badge: overview?.activeInstructionsCount || 0
          }
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.75rem 1.15rem",
                border: "none",
                background: "transparent",
                borderBottom: active ? "2.5px solid var(--primary, #0284c7)" : "2.5px solid transparent",
                color: active ? "var(--primary, #0284c7)" : "var(--text-muted)",
                fontWeight: active ? 700 : 500,
                fontSize: "0.88rem",
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap"
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {Boolean(tab.badge) && tab.badge > 0 && (
                <span
                  style={{
                    background: "var(--primary, #0284c7)",
                    color: "#ffffff",
                    borderRadius: "9999px",
                    padding: "0.1rem 0.45rem",
                    fontSize: "0.7rem",
                    fontWeight: 800
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW & PROFILES */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div style={{ display: "grid", gap: "1.75rem" }}>
          {/* Quick Care Team Summary Notice */}
          <div style={{ background: "linear-gradient(135deg, rgba(2, 132, 199, 0.05) 0%, rgba(240, 249, 255, 0.9) 100%)", border: "1px solid rgba(2, 132, 199, 0.2)", borderRadius: "12px", padding: "1.1rem 1.35rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ width: "38px", height: "38px", borderRadius: "8px", background: "rgba(2, 132, 199, 0.15)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)" }}>
                <Lock size={19} />
              </div>
              <div>
                <h4 style={{ margin: "0 0 0.15rem 0", fontSize: "0.95rem", fontWeight: 700, color: "var(--text-main)" }}>
                  Confidential One-to-One Care Network
                </h4>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Only your explicitly assigned doctor and dietitian have clinical access to your telemetry, lab reports, and records.
                </p>
              </div>
            </div>
            <div style={{ display: "inline-flex", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "#ffffff", padding: "0.3rem 0.65rem", borderRadius: "6px", border: "1px solid #e2e8f0", color: "#059669" }}>
                Active Supervision
              </span>
            </div>
          </div>

          {/* TWO PROFILE CARDS: DOCTOR & DIETITIAN */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.5rem", alignItems: "stretch" }}>
            {/* 1. DOCTOR PROFILE CARD */}
            <Card style={{ padding: "1.6rem", background: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div
                      style={{
                        width: "64px",
                        height: "64px",
                        borderRadius: "12px",
                        background: assignedDoc?.profileImageUrl ? "transparent" : "rgba(2, 132, 199, 0.1)",
                        border: "1px solid rgba(2, 132, 199, 0.25)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--primary, #0284c7)",
                        fontWeight: 800,
                        fontSize: "1.3rem",
                        overflow: "hidden"
                      }}
                    >
                      {assignedDoc?.profileImageUrl ? (
                        <img
                          src={assignedDoc.profileImageUrl}
                          alt={assignedDoc.fullName}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <Stethoscope size={30} />
                      )}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)" }}>
                          {assignedDoc ? assignedDoc.fullName : "Attending Physician"}
                        </h3>
                      </div>
                      <div style={{ color: "var(--primary, #0284c7)", fontWeight: 700, fontSize: "0.85rem", marginTop: "0.15rem" }}>
                        {assignedDoc?.specialization || "Medical Specialist"}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                        {assignedDoc?.qualifications || "MBBS, MD"}
                      </div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      padding: "0.25rem 0.65rem",
                      borderRadius: "9999px",
                      background: assignedDoc ? "rgba(16, 185, 129, 0.1)" : "#f1f5f9",
                      color: assignedDoc ? "#059669" : "var(--text-muted)"
                    }}
                  >
                    {assignedDoc ? "Assigned Doctor" : "Not Assigned Yet"}
                  </span>
                </div>

                {assignedDoc ? (
                  <div style={{ display: "grid", gap: "0.85rem", margin: "1.25rem 0" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Building size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: "0.15rem" }} />
                      <div>
                        <div style={{ fontWeight: 600, color: "var(--text-main)" }}>{assignedDoc.institution}</div>
                        <div style={{ color: "var(--text-muted)", fontSize: "0.76rem" }}>{assignedDoc.address}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Award size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <div style={{ color: "var(--text-muted)" }}>
                        License: <strong style={{ color: "var(--text-main)" }}>{assignedDoc.licenseNumber}</strong> • {assignedDoc.yearsExperience} years clinical practice
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Mail size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <span style={{ color: "var(--text-muted)" }}>{assignedDoc.email}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Phone size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <span style={{ color: "var(--text-muted)" }}>{assignedDoc.phoneNumber}</span>
                    </div>

                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "0.75rem 0.95rem", borderRadius: "8px", fontSize: "0.78rem", color: "#475569", lineHeight: 1.45, marginTop: "0.25rem" }}>
                      {assignedDoc.bio}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: "2rem 1rem", textAlign: "center", background: "#f8fafc", borderRadius: "8px", margin: "1.25rem 0" }}>
                    <p style={{ margin: "0 0 0.5rem 0", fontWeight: 600, color: "var(--text-main)", fontSize: "0.95rem" }}>
                      No doctor is currently assigned to your profile.
                    </p>
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Your clinical supervisor can be assigned through clinical intake or connected via the care directory.
                    </p>
                  </div>
                )}
              </div>

              {assignedDoc && (
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid #f1f5f9" }}>
                  <button
                    type="button"
                    onClick={() => openChatWith(assignedDoc)}
                    className="btn btn-primary"
                    style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.45rem", fontSize: "0.85rem" }}
                  >
                    <MessageSquare size={15} /> Message Doctor
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBookForm((prev) => ({ ...prev, clinicianUserId: assignedDoc.userId }));
                      setShowBookModal(true);
                    }}
                    className="btn btn-outline"
                    style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.45rem", fontSize: "0.85rem" }}
                  >
                    <Calendar size={15} /> Book Appointment
                  </button>
                </div>
              )}
            </Card>

            {/* 2. DIETITIAN PROFILE CARD */}
            <Card style={{ padding: "1.6rem", background: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div
                      style={{
                        width: "64px",
                        height: "64px",
                        borderRadius: "12px",
                        background: assignedDiet?.profileImageUrl ? "transparent" : "rgba(2, 132, 199, 0.1)",
                        border: "1px solid rgba(2, 132, 199, 0.25)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--primary, #0284c7)",
                        fontWeight: 800,
                        fontSize: "1.3rem",
                        overflow: "hidden"
                      }}
                    >
                      {assignedDiet?.profileImageUrl ? (
                        <img
                          src={assignedDiet.profileImageUrl}
                          alt={assignedDiet.fullName}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <Apple size={30} />
                      )}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)" }}>
                          {assignedDiet ? assignedDiet.fullName : "Clinical Dietitian"}
                        </h3>
                      </div>
                      <div style={{ color: "var(--primary, #0284c7)", fontWeight: 700, fontSize: "0.85rem", marginTop: "0.15rem" }}>
                        {assignedDiet?.specialization || "Nutrition Specialist"}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                        {assignedDiet?.qualifications || "M.Sc. Clinical Nutrition, RD"}
                      </div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      padding: "0.25rem 0.65rem",
                      borderRadius: "9999px",
                      background: assignedDiet ? "rgba(16, 185, 129, 0.1)" : "#f1f5f9",
                      color: assignedDiet ? "#059669" : "var(--text-muted)"
                    }}
                  >
                    {assignedDiet ? "Assigned Dietitian" : "Not Assigned Yet"}
                  </span>
                </div>

                {assignedDiet ? (
                  <div style={{ display: "grid", gap: "0.85rem", margin: "1.25rem 0" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Building size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: "0.15rem" }} />
                      <div>
                        <div style={{ fontWeight: 600, color: "var(--text-main)" }}>{assignedDiet.institution}</div>
                        <div style={{ color: "var(--text-muted)", fontSize: "0.76rem" }}>{assignedDiet.address}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Award size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <div style={{ color: "var(--text-muted)" }}>
                        Registration: <strong style={{ color: "var(--text-main)" }}>{assignedDiet.licenseNumber}</strong> • {assignedDiet.yearsExperience} years clinical practice
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Mail size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <span style={{ color: "var(--text-muted)" }}>{assignedDiet.email}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.84rem" }}>
                      <Phone size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <span style={{ color: "var(--text-muted)" }}>{assignedDiet.phoneNumber}</span>
                    </div>

                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "0.75rem 0.95rem", borderRadius: "8px", fontSize: "0.78rem", color: "#475569", lineHeight: 1.45, marginTop: "0.25rem" }}>
                      {assignedDiet.bio}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: "2rem 1rem", textAlign: "center", background: "#f8fafc", borderRadius: "8px", margin: "1.25rem 0" }}>
                    <p style={{ margin: "0 0 0.5rem 0", fontWeight: 600, color: "var(--text-main)", fontSize: "0.95rem" }}>
                      No dietitian is currently assigned to your profile.
                    </p>
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Your clinical dietitian formulates your daily meal plans and therapeutic diet schedules.
                    </p>
                  </div>
                )}
              </div>

              {assignedDiet && (
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid #f1f5f9" }}>
                  <button
                    type="button"
                    onClick={() => openChatWith(assignedDiet)}
                    className="btn btn-primary"
                    style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.45rem", fontSize: "0.85rem" }}
                  >
                    <MessageSquare size={15} /> Message Dietitian
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBookForm((prev) => ({ ...prev, clinicianUserId: assignedDiet.userId }));
                      setShowBookModal(true);
                    }}
                    className="btn btn-outline"
                    style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.45rem", fontSize: "0.85rem" }}
                  >
                    <Calendar size={15} /> Book Appointment
                  </button>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PRIVATE MESSAGING */}
      {/* ========================================================================= */}
      {activeTab === "messages" && (
        <Card style={{ padding: "0", background: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "12px", overflow: "hidden", display: "grid", gridTemplateColumns: "280px 1fr", minHeight: "620px" }}>
          {/* Clinician Selector Sidebar */}
          <div style={{ borderRight: "1px solid var(--border-color)", background: "#f8fafc", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--border-color)" }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 800, color: "var(--text-main)" }}>
                Conversations
              </h3>
              <p style={{ margin: "0.15rem 0 0 0", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                End-to-end clinical communication
              </p>
            </div>

            <div style={{ padding: "0.5rem", display: "grid", gap: "0.35rem" }}>
              {/* Doctor Conversation Tab */}
              {assignedDoc ? (
                <button
                  type="button"
                  onClick={() => setSelectedClinician(assignedDoc)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem",
                    borderRadius: "8px",
                    border: "none",
                    background: selectedClinician?.userId === assignedDoc.userId ? "#ffffff" : "transparent",
                    boxShadow: selectedClinician?.userId === assignedDoc.userId ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                    transition: "all 0.15s ease"
                  }}
                >
                  <div style={{ width: "38px", height: "38px", borderRadius: "8px", background: "rgba(2, 132, 199, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)" }}>
                    <Stethoscope size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {assignedDoc.fullName}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--primary, #0284c7)" }}>Doctor</div>
                  </div>
                  {Boolean(overview?.unreadMessagesDoctorCount) && overview.unreadMessagesDoctorCount > 0 && (
                    <span style={{ background: "var(--primary, #0284c7)", color: "#ffffff", borderRadius: "9999px", padding: "0.1rem 0.45rem", fontSize: "0.68rem", fontWeight: 800 }}>
                      {overview.unreadMessagesDoctorCount}
                    </span>
                  )}
                </button>
              ) : (
                <div style={{ padding: "0.85rem", fontSize: "0.76rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  No assigned doctor.
                </div>
              )}

              {/* Dietitian Conversation Tab */}
              {assignedDiet ? (
                <button
                  type="button"
                  onClick={() => setSelectedClinician(assignedDiet)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem",
                    borderRadius: "8px",
                    border: "none",
                    background: selectedClinician?.userId === assignedDiet.userId ? "#ffffff" : "transparent",
                    boxShadow: selectedClinician?.userId === assignedDiet.userId ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                    transition: "all 0.15s ease"
                  }}
                >
                  <div style={{ width: "38px", height: "38px", borderRadius: "8px", background: "rgba(16, 185, 129, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#059669" }}>
                    <Apple size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {assignedDiet.fullName}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#059669" }}>Dietitian</div>
                  </div>
                  {Boolean(overview?.unreadMessagesDietitianCount) && overview.unreadMessagesDietitianCount > 0 && (
                    <span style={{ background: "var(--primary, #0284c7)", color: "#ffffff", borderRadius: "9999px", padding: "0.1rem 0.45rem", fontSize: "0.68rem", fontWeight: 800 }}>
                      {overview.unreadMessagesDietitianCount}
                    </span>
                  )}
                </button>
              ) : (
                <div style={{ padding: "0.85rem", fontSize: "0.76rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  No assigned dietitian.
                </div>
              )}
            </div>

            <div style={{ marginTop: "auto", padding: "1rem", borderTop: "1px solid var(--border-color)", fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
              <strong>Privacy Assurance:</strong> Patients may communicate only with their verified healthcare partners.
            </div>
          </div>

          {/* Active Conversation Chat Window */}
          {selectedClinician ? (
            <div style={{ display: "flex", flexDirection: "column", height: "620px" }}>
              {/* Chat Header */}
              <div style={{ padding: "0.85rem 1.25rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#ffffff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", background: "rgba(2, 132, 199, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)" }}>
                    {selectedClinician.role === "DOCTOR" ? <Stethoscope size={20} /> : <Apple size={20} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-main)" }}>
                      {selectedClinician.fullName}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                      {selectedClinician.specialization} • {selectedClinician.institution}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.72rem", color: "#059669", fontWeight: 700, background: "rgba(16, 185, 129, 0.1)", padding: "0.2rem 0.55rem", borderRadius: "9999px" }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#059669" }} />
                    Active Care Channel
                  </span>
                </div>
              </div>

              {/* Messages Body */}
              <div style={{ flex: 1, padding: "1.25rem", overflowY: "auto", background: "#f8fafc", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {messagesLoading ? (
                  <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                    Loading message history...
                  </div>
                ) : messages.length > 0 ? (
                  messages.map((m) => {
                    const isMe = m.isFromCurrentUser;
                    return (
                      <div
                        key={m.id}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: isMe ? "flex-end" : "flex-start",
                          maxWidth: "75%",
                          alignSelf: isMe ? "flex-end" : "flex-start"
                        }}
                      >
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginBottom: "0.2rem", padding: "0 0.2rem" }}>
                          {isMe ? "You" : m.senderName} • {formatTime(m.sentAt)}
                        </div>
                        <div
                          style={{
                            padding: "0.75rem 1rem",
                            borderRadius: isMe ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                            background: isMe ? "var(--primary, #0284c7)" : "#ffffff",
                            color: isMe ? "#ffffff" : "var(--text-main)",
                            border: isMe ? "none" : "1px solid #e2e8f0",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                            fontSize: "0.85rem",
                            lineHeight: 1.45,
                            wordBreak: "break-word",
                            whiteSpace: "pre-wrap"
                          }}
                        >
                          {m.content}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginTop: "0.15rem", padding: "0 0.2rem" }}>
                          {isMe && (
                            <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                              {m.isRead ? <CheckCheck size={12} color="#0284c7" /> : <Check size={12} color="#94a3b8" />}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: "3rem 1rem", textAlign: "center", color: "var(--text-muted)", margin: "auto" }}>
                    <MessageSquare size={32} color="var(--primary)" style={{ margin: "0 auto 0.75rem auto", opacity: 0.6 }} />
                    <p style={{ margin: "0 0 0.35rem 0", fontWeight: 700, color: "var(--text-main)" }}>
                      Start a private consultation with {selectedClinician.fullName}
                    </p>
                    <p style={{ margin: 0, fontSize: "0.8rem", maxWidth: "340px" }}>
                      Inquire about meal adjustments, symptom reports, or medication questions.
                    </p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Footer */}
              <form onSubmit={handleSendMessage} style={{ padding: "0.85rem 1.15rem", background: "#ffffff", borderTop: "1px solid var(--border-color)", display: "flex", gap: "0.6rem", alignItems: "center" }}>
                <input
                  type="text"
                  className="input-field"
                  placeholder={`Write a message to ${selectedClinician.fullName}...`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  disabled={sendingMessage}
                  style={{ flex: 1, padding: "0.6rem 0.85rem", fontSize: "0.85rem" }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sendingMessage || !messageInput.trim()}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.6rem 1rem", fontSize: "0.85rem" }}
                >
                  <Send size={15} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          ) : (
            <div style={{ padding: "4rem 2rem", textAlign: "center", margin: "auto" }}>
              <EmptyState
                icon={<MessageSquare size={36} color="var(--primary)" />}
                title="No Clinician Selected"
                description="Select an assigned physician or dietitian from the left to open your conversation."
              />
            </div>
          )}
        </Card>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: UPCOMING APPOINTMENTS */}
      {/* ========================================================================= */}
      {activeTab === "appointments" && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          {/* Header & Book Button */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>
                Clinical Appointments
              </h3>
              <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Scheduled teleconsultations and in-person reviews with your assigned care team.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              {/* Filter Pills */}
              <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "0.2rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                {[
                  { id: "ALL", label: "All" },
                  { id: "UPCOMING", label: "Upcoming" },
                  { id: "COMPLETED", label: "Completed" },
                  { id: "CANCELLED", label: "Cancelled" }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAppointmentFilter(f.id)}
                    style={{
                      background: appointmentFilter === f.id ? "#ffffff" : "transparent",
                      color: appointmentFilter === f.id ? "var(--primary, #0284c7)" : "var(--text-muted)",
                      fontWeight: appointmentFilter === f.id ? 700 : 500,
                      border: "none",
                      borderRadius: "6px",
                      padding: "0.35rem 0.65rem",
                      fontSize: "0.78rem",
                      cursor: "pointer"
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (assignedDoc) setBookForm((p) => ({ ...p, clinicianUserId: assignedDoc.userId }));
                  else if (assignedDiet) setBookForm((p) => ({ ...p, clinicianUserId: assignedDiet.userId }));
                  setShowBookModal(true);
                }}
                className="btn btn-primary"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", padding: "0.45rem 0.85rem" }}
              >
                <Plus size={15} /> Book Appointment
              </button>
            </div>
          </div>

          {/* Appointments List */}
          {appointmentsLoading ? (
            <LoadingSkeleton count={3} />
          ) : appointments.length > 0 ? (
            <div style={{ display: "grid", gap: "1rem" }}>
              {appointments.map((appt) => {
                let badgeCol = "#0284c7";
                let badgeBg = "rgba(2, 132, 199, 0.1)";
                if (appt.status === "COMPLETED") {
                  badgeCol = "#059669";
                  badgeBg = "rgba(16, 185, 129, 0.1)";
                } else if (appt.status === "CANCELLED") {
                  badgeCol = "#dc2626";
                  badgeBg = "rgba(239, 68, 68, 0.1)";
                }

                return (
                  <Card key={appt.id} style={{ padding: "1.25rem 1.4rem", background: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                      <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                        <div style={{ width: "46px", height: "46px", borderRadius: "10px", background: "rgba(2, 132, 199, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)" }}>
                          {appt.appointmentType.toLowerCase().includes("tele") || appt.appointmentType.toLowerCase().includes("video") ? (
                            <Video size={22} />
                          ) : (
                            <Calendar size={22} />
                          )}
                        </div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)" }}>
                              {appt.clinicianName}
                            </h4>
                            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600 }}>
                              ({appt.clinicianRole})
                            </span>
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "var(--primary, #0284c7)", fontWeight: 600, marginTop: "0.15rem" }}>
                            {appt.clinicianSpecialization}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                            Reason: <strong style={{ color: "var(--text-main)" }}>{appt.reason || "Health check-up"}</strong>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem" }}>
                        <span style={{ fontSize: "0.74rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "9999px", color: badgeCol, background: badgeBg }}>
                          {appt.status}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem", color: "var(--text-main)", fontWeight: 700 }}>
                          <Clock size={13} color="var(--primary)" />
                          <span>{formatDate(appt.appointmentDate)} at {formatTime(appt.appointmentDate)}</span>
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {appt.appointmentType}
                        </div>
                      </div>
                    </div>

                    {appt.location && (
                      <div style={{ marginTop: "0.75rem", paddingTop: "0.6rem", borderTop: "1px solid #f8fafc", fontSize: "0.78rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <MapPin size={13} color="var(--primary)" />
                        <span>Location: <strong>{appt.location}</strong></span>
                      </div>
                    )}

                    {appt.status === "UPCOMING" && (
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid #f1f5f9" }}>
                        {appt.meetingLink && (
                          <a
                            href={appt.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary"
                            style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.78rem", padding: "0.35rem 0.75rem", textDecoration: "none" }}
                          >
                            <Video size={13} /> Join Consultation
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleModalAppt(appt);
                            setRescheduleDate(appt.appointmentDate ? appt.appointmentDate.slice(0, 16) : "");
                          }}
                          className="btn btn-outline"
                          style={{ fontSize: "0.78rem", padding: "0.35rem 0.75rem" }}
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCancelModalAppt(appt);
                            setCancelReason("");
                          }}
                          className="btn"
                          style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", fontSize: "0.78rem", padding: "0.35rem 0.75rem" }}
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {appt.cancellationReason && (
                      <div style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "#b91c1c", background: "#fef2f2", padding: "0.4rem 0.65rem", borderRadius: "6px" }}>
                        Cancellation Reason: {appt.cancellationReason}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Calendar size={36} color="var(--primary)" />}
              title="No Appointments Found"
              description="You have no scheduled appointments matching this filter."
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CONSULTATION HISTORY */}
      {/* ========================================================================= */}
      {activeTab === "consultations" && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>
              Clinical Consultation History
            </h3>
            <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Past medical examinations, diagnoses, dietary directives, and prescriptions recorded by your physicians.
            </p>
          </div>

          {consultationsLoading ? (
            <LoadingSkeleton count={3} />
          ) : consultations.length > 0 ? (
            <div style={{ display: "grid", gap: "1rem" }}>
              {consultations.map((c) => (
                <Card key={c.id} style={{ padding: "1.25rem 1.4rem", background: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)" }}>
                          {c.physicianName || "Attending Physician"}
                        </h4>
                        <span style={{ fontSize: "0.72rem", background: "rgba(2, 132, 199, 0.1)", color: "var(--primary)", padding: "0.15rem 0.5rem", borderRadius: "9999px", fontWeight: 700 }}>
                          Doctor
                        </span>
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--primary, #0284c7)", fontWeight: 700, marginTop: "0.2rem" }}>
                        Diagnosis: {c.diagnosis || "Comprehensive Clinical Review"} {c.icdCode ? `(${c.icdCode})` : ""}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                        Chief Complaint: <strong style={{ color: "var(--text-main)" }}>{c.chiefComplaint || "General wellness review"}</strong>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.35rem" }}>
                      <span style={{ fontSize: "0.74rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "9999px", color: c.status === "COMPLETED" ? "#059669" : "#b45309", background: c.status === "COMPLETED" ? "rgba(16, 185, 129, 0.1)" : "rgba(245, 158, 11, 0.1)" }}>
                        {c.status || "COMPLETED"}
                      </span>
                      <span style={{ fontSize: "0.8rem", color: "var(--text-main)", fontWeight: 600 }}>
                        {formatDate(c.consultationDate)} at {formatTime(c.consultationDate)}
                      </span>
                    </div>
                  </div>

                  {/* Highlights Summary Box */}
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.75rem 0.95rem", marginTop: "0.85rem", fontSize: "0.8rem", color: "#334155", lineHeight: 1.45 }}>
                    {c.clinicalNotes ? (
                      <div><strong>Clinical Summary:</strong> {c.clinicalNotes}</div>
                    ) : (
                      <div style={{ fontStyle: "italic", color: "var(--text-muted)" }}>Routine diagnostic review completed.</div>
                    )}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid #f1f5f9" }}>
                    <div style={{ display: "flex", gap: "0.6rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {c.prescribedMedicines && <span>💊 Medicines Prescribed</span>}
                      {c.dietaryDirectives && <span>🥗 Dietary Directive</span>}
                      {c.vitalSigns && <span>❤️ Vitals Logged</span>}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedConsultation(c)}
                      className="btn btn-outline"
                      style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.78rem", padding: "0.35rem 0.75rem" }}
                    >
                      <FileText size={13} /> View Full Record
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<FileText size={36} color="var(--primary)" />}
              title="No Consultation Records"
              description="Consultations recorded by your doctor or dietitian will appear here with full notes and prescriptions."
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: CLINICAL INSTRUCTIONS & NOTES */}
      {/* ========================================================================= */}
      {activeTab === "instructions" && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800, color: "var(--text-main)" }}>
                Clinical Instructions & Directives
              </h3>
              <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Authoritative instructions, dietary precautions, and clinical recommendations authored by your doctor or dietitian.
              </p>
            </div>

            <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "0.2rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
              {[
                { id: "ALL", label: "All Directives" },
                { id: "DOCTOR", label: "From Doctor" },
                { id: "DIETITIAN", label: "From Dietitian" }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInstructionAuthorFilter(f.id)}
                  style={{
                    background: instructionAuthorFilter === f.id ? "#ffffff" : "transparent",
                    color: instructionAuthorFilter === f.id ? "var(--primary, #0284c7)" : "var(--text-muted)",
                    fontWeight: instructionAuthorFilter === f.id ? 700 : 500,
                    border: "none",
                    borderRadius: "6px",
                    padding: "0.35rem 0.65rem",
                    fontSize: "0.78rem",
                    cursor: "pointer"
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {instructionsLoading ? (
            <LoadingSkeleton count={3} />
          ) : filteredInstructions.length > 0 ? (
            <div style={{ display: "grid", gap: "1rem" }}>
              {filteredInstructions.map((inst) => {
                const isDoc = inst.authorRole === "DOCTOR";
                return (
                  <Card key={inst.id} style={{ padding: "1.3rem 1.5rem", background: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <span
                            style={{
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              padding: "0.15rem 0.5rem",
                              borderRadius: "9999px",
                              background: isDoc ? "rgba(2, 132, 199, 0.1)" : "rgba(16, 185, 129, 0.1)",
                              color: isDoc ? "var(--primary, #0284c7)" : "#059669"
                            }}
                          >
                            {isDoc ? "Doctor Instruction" : "Dietitian Instruction"}
                          </span>
                          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 600 }}>
                            By {inst.authorName}
                          </span>
                        </div>
                        <h4 style={{ margin: "0.35rem 0 0 0", fontSize: "1.05rem", fontWeight: 800, color: "var(--text-main)" }}>
                          {inst.title}
                        </h4>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            padding: "0.15rem 0.5rem",
                            borderRadius: "6px",
                            background: inst.priority === "HIGH" ? "rgba(239, 68, 68, 0.1)" : "#f1f5f9",
                            color: inst.priority === "HIGH" ? "#dc2626" : "var(--text-muted)"
                          }}
                        >
                          {inst.priority} Priority
                        </span>
                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                          {formatDate(inst.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "0.85rem 1rem", borderRadius: "8px", fontSize: "0.84rem", color: "var(--text-main)", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {inst.instructionDetails}
                    </div>

                    {inst.relatedContext && (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        <span>Related Context: <strong>{inst.relatedContext}</strong></span>
                        <span style={{ fontStyle: "italic" }}>Read-only clinical directive</span>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Award size={36} color="var(--primary)" />}
              title="No Clinical Instructions"
              description="Directives added during daily diet reviews or clinical consultations will be indexed here."
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: BOOK APPOINTMENT */}
      {/* ========================================================================= */}
      {showBookModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-main)" }}>
                <Calendar size={20} color="var(--primary)" /> Schedule Clinical Appointment
              </h3>
              <button
                type="button"
                onClick={() => setShowBookModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleBookAppointment} style={{ display: "grid", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Healthcare Professional <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  className="input-field"
                  value={bookForm.clinicianUserId}
                  onChange={(e) => setBookForm((p) => ({ ...p, clinicianUserId: e.target.value }))}
                  style={{ width: "100%" }}
                >
                  <option value="">Select assigned professional...</option>
                  {assignedDoc && (
                    <option value={assignedDoc.userId}>{assignedDoc.fullName} (Doctor - {assignedDoc.specialization})</option>
                  )}
                  {assignedDiet && (
                    <option value={assignedDiet.userId}>{assignedDiet.fullName} (Dietitian - {assignedDiet.specialization})</option>
                  )}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Appointment Type <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  className="input-field"
                  value={bookForm.appointmentType}
                  onChange={(e) => setBookForm((p) => ({ ...p, appointmentType: e.target.value }))}
                  style={{ width: "100%" }}
                >
                  <option value="TELECONSULTATION">Video Teleconsultation (NutriSphere Live Room)</option>
                  <option value="IN_PERSON">In-Person Consultation</option>
                  <option value="DIETARY_REVIEW">Dietary Protocol Review</option>
                  <option value="FOLLOW_UP">Follow-up Assessment</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Date & Time <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  min={new Date().toISOString().slice(0, 16)}
                  className="input-field"
                  value={bookForm.appointmentDate}
                  onChange={(e) => setBookForm((p) => ({ ...p, appointmentDate: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>
                  Reason / Health Focus (Optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Reviewing fasting glucose levels and fiber intake"
                  value={bookForm.reason}
                  onChange={(e) => setBookForm((p) => ({ ...p, reason: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="btn btn-outline"
                  disabled={submittingBook}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingBook}
                >
                  {submittingBook ? "Booking..." : "Confirm Appointment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CANCEL APPOINTMENT */}
      {/* ========================================================================= */}
      {cancelModalAppt && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "420px", background: "#ffffff", padding: "1.6rem", borderRadius: "12px" }}>
            <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#dc2626" }}>
              Cancel Appointment?
            </h4>
            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0 0 0.85rem 0" }}>
              Appointment with <strong>{cancelModalAppt.clinicianName}</strong> on {formatDate(cancelModalAppt.appointmentDate)} will be cancelled. Please provide a brief cancellation reason.
            </p>
            <textarea
              required
              rows={3}
              className="input-field"
              placeholder="e.g. Schedule conflict, rescheduled for next week..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              style={{ width: "100%", marginBottom: "1rem", fontSize: "0.82rem" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setCancelModalAppt(null)}
                className="btn btn-outline"
                disabled={cancellingAppt}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCancelAppointment}
                className="btn"
                style={{ background: "#dc2626", color: "#ffffff", fontWeight: 700 }}
                disabled={cancellingAppt || !cancelReason.trim()}
              >
                {cancellingAppt ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: RESCHEDULE APPOINTMENT */}
      {/* ========================================================================= */}
      {rescheduleModalAppt && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "420px", background: "#ffffff", padding: "1.6rem", borderRadius: "12px" }}>
            <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>
              Reschedule Appointment
            </h4>
            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0 0 0.85rem 0" }}>
              Select a new date and time with <strong>{rescheduleModalAppt.clinicianName}</strong>.
            </p>
            <input
              type="datetime-local"
              required
              min={new Date().toISOString().slice(0, 16)}
              className="input-field"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              style={{ width: "100%", marginBottom: "1rem" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setRescheduleModalAppt(null)}
                className="btn btn-outline"
                disabled={reschedulingAppt}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRescheduleAppointment}
                className="btn btn-primary"
                disabled={reschedulingAppt || !rescheduleDate}
              >
                {reschedulingAppt ? "Rescheduling..." : "Save Reschedule"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CONSULTATION FULL DETAILS */}
      {/* ========================================================================= */}
      {selectedConsultation && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "600px", maxHeight: "90vh", overflowY: "auto", background: "#ffffff", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-main)" }}>
                <FileText size={20} color="var(--primary)" /> Consultation Record
              </h3>
              <button
                type="button"
                onClick={() => setSelectedConsultation(null)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", background: "#f8fafc", padding: "0.85rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Physician</div>
                  <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-main)" }}>{selectedConsultation.physicianName || "Attending Doctor"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>Date</div>
                  <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)" }}>{formatDate(selectedConsultation.consultationDate)}</div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Diagnosis & Clinical Code</div>
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "var(--primary, #0284c7)", marginTop: "0.2rem" }}>
                  {selectedConsultation.diagnosis || "Clinical Review"} {selectedConsultation.icdCode ? `(${selectedConsultation.icdCode})` : ""}
                </div>
              </div>

              {selectedConsultation.vitalSigns && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", background: "#f8fafc", padding: "0.75rem", borderRadius: "8px" }}>
                  <div>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Blood Pressure:</span>
                    <strong style={{ display: "block", fontSize: "0.95rem" }}>{selectedConsultation.vitalSigns.bloodPressure || "120/80 mmHg"}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Heart Rate:</span>
                    <strong style={{ display: "block", fontSize: "0.95rem" }}>{selectedConsultation.vitalSigns.heartRate || "72 bpm"}</strong>
                  </div>
                </div>
              )}

              {selectedConsultation.clinicalNotes && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Clinical Summary & Findings</div>
                  <div style={{ background: "#f8fafc", padding: "0.75rem", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "0.85rem", marginTop: "0.25rem", lineHeight: 1.45 }}>
                    {selectedConsultation.clinicalNotes}
                  </div>
                </div>
              )}

              {selectedConsultation.prescribedMedicines && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Prescribed Medications</div>
                  <div style={{ background: "#f8fafc", padding: "0.75rem", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "0.85rem", marginTop: "0.25rem", whiteSpace: "pre-wrap" }}>
                    {selectedConsultation.prescribedMedicines}
                  </div>
                </div>
              )}

              {selectedConsultation.dietaryDirectives && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Dietary Directives & Recommendations</div>
                  <div style={{ background: "#f8fafc", padding: "0.75rem", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "0.85rem", marginTop: "0.25rem", whiteSpace: "pre-wrap" }}>
                    {selectedConsultation.dietaryDirectives}
                  </div>
                </div>
              )}

              {selectedConsultation.followUpInstructions && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Follow-up Instructions</div>
                  <div style={{ background: "#f8fafc", padding: "0.75rem", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                    {selectedConsultation.followUpInstructions}
                    {selectedConsultation.followUpDate && (
                      <div style={{ marginTop: "0.35rem", fontSize: "0.75rem", color: "var(--primary)" }}>
                        Follow-up scheduled on: {formatDate(selectedConsultation.followUpDate)}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1.25rem" }}>
              <button
                type="button"
                onClick={() => setSelectedConsultation(null)}
                className="btn btn-outline"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
