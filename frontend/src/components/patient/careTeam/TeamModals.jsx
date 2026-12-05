import {
  Calendar,
  X,
  FileText
} from "lucide-react";
export default function TeamModals({ handleBookAppointment, handleCancelAppointment, handleRescheduleAppointment, formatDate, showBookModal, setShowBookModal, bookForm, setBookForm, submittingBook, cancelModalAppt, setCancelModalAppt, cancelReason, setCancelReason, cancellingAppt, rescheduleModalAppt, setRescheduleModalAppt, rescheduleDate, setRescheduleDate, reschedulingAppt, selectedConsultation, setSelectedConsultation, assignedDoc, assignedDiet }) {
  return (
    <>
      {/* ========================================================================= */}
      {/* MODAL 1: BOOK APPOINTMENT */}
      {/* ========================================================================= */}
      {showBookModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div className="glass-panel" style={{ width: "100%", maxWidth: "480px", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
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
                  min={(() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); })()}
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
          <div className="glass-panel" style={{ width: "100%", maxWidth: "420px", background: "var(--ns-surface)", padding: "1.6rem", borderRadius: "12px" }}>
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
          <div className="glass-panel" style={{ width: "100%", maxWidth: "420px", background: "var(--ns-surface)", padding: "1.6rem", borderRadius: "12px" }}>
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
          <div className="glass-panel" style={{ width: "100%", maxWidth: "600px", maxHeight: "90vh", overflowY: "auto", background: "var(--ns-surface)", padding: "1.75rem", borderRadius: "14px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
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
              <div style={{ display: "flex", justifyContent: "space-between", background: "var(--ns-surface-alt)", padding: "0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border)" }}>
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
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.75rem", borderRadius: "8px" }}>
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
                  <div style={{ background: "var(--ns-surface-alt)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--ns-border)", fontSize: "0.85rem", marginTop: "0.25rem", lineHeight: 1.45 }}>
                    {selectedConsultation.clinicalNotes}
                  </div>
                </div>
              )}

              {selectedConsultation.prescribedMedicines && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Prescribed Medications</div>
                  <div style={{ background: "var(--ns-surface-alt)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--ns-border)", fontSize: "0.85rem", marginTop: "0.25rem", whiteSpace: "pre-wrap" }}>
                    {selectedConsultation.prescribedMedicines}
                  </div>
                </div>
              )}

              {selectedConsultation.dietaryDirectives && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Dietary Directives & Recommendations</div>
                  <div style={{ background: "var(--ns-surface-alt)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--ns-border)", fontSize: "0.85rem", marginTop: "0.25rem", whiteSpace: "pre-wrap" }}>
                    {selectedConsultation.dietaryDirectives}
                  </div>
                </div>
              )}

              {selectedConsultation.followUpInstructions && (
                <div>
                  <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Follow-up Instructions</div>
                  <div style={{ background: "var(--ns-surface-alt)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--ns-border)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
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
    </>
  );
}
