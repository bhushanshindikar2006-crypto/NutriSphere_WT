import {
  Stethoscope,
  Apple,
  MessageSquare,
  Calendar,
  Phone,
  Mail,
  Building,
  Award,
  Lock
} from "lucide-react";
import Card from "../../common/Card";
export default function TeamOverviewTab({ openChatWith, activeTab, overview, setShowBookModal, setBookForm, assignedDoc, assignedDiet }) {
  return (
    <>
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
              <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "var(--ns-surface)", padding: "0.3rem 0.65rem", borderRadius: "6px", border: "1px solid var(--ns-border)", color: "#059669" }}>
                Active Supervision
              </span>
            </div>
          </div>

          {/* TWO PROFILE CARDS: DOCTOR & DIETITIAN */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "1.5rem", alignItems: "stretch" }}>
            {/* 1. DOCTOR PROFILE CARD */}
            <Card style={{ padding: "1.6rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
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

                    <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", padding: "0.75rem 0.95rem", borderRadius: "8px", fontSize: "0.78rem", color: "var(--ns-text-muted)", lineHeight: 1.45, marginTop: "0.25rem" }}>
                      {assignedDoc.bio}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: "2rem 1rem", textAlign: "center", background: "var(--ns-surface-alt)", borderRadius: "8px", margin: "1.25rem 0" }}>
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
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--ns-border-subtle)" }}>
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
            <Card style={{ padding: "1.6rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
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

                    <div style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", padding: "0.75rem 0.95rem", borderRadius: "8px", fontSize: "0.78rem", color: "var(--ns-text-muted)", lineHeight: 1.45, marginTop: "0.25rem" }}>
                      {assignedDiet.bio}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: "2rem 1rem", textAlign: "center", background: "var(--ns-surface-alt)", borderRadius: "8px", margin: "1.25rem 0" }}>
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
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--ns-border-subtle)" }}>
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

    </>
  );
}
