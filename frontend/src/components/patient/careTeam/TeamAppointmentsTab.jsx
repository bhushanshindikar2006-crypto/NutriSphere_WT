import {
  Calendar,
  Clock,
  Plus,
  Video,
  MapPin
} from "lucide-react";
import Card from "../../common/Card";
import LoadingSkeleton from "../../common/LoadingSkeleton";
import EmptyState from "../../common/EmptyState";
export default function TeamAppointmentsTab({ formatTime, formatDate, activeTab, appointments, appointmentsLoading, appointmentFilter, setAppointmentFilter, setShowBookModal, setBookForm, setCancelModalAppt, setCancelReason, setRescheduleModalAppt, setRescheduleDate, assignedDoc, assignedDiet }) {
  return (
    <>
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
              <div style={{ display: "inline-flex", background: "var(--ns-bg-subtle)", padding: "0.2rem", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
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
                  <Card key={appt.id} style={{ padding: "1.25rem 1.4rem", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "10px" }}>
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
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.85rem", paddingTop: "0.65rem", borderTop: "1px solid var(--ns-border-subtle)" }}>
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

    </>
  );
}
