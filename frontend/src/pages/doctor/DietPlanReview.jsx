import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck, AlertTriangle, XCircle, FileText, History, Copy, Edit3, User, CheckCircle2 } from "lucide-react";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import { useClinicalPlanReview } from "../../hooks/useClinicalPlanReview";
import PatientDossierCard from "../../components/clinical/dietPlanReview/PatientDossierCard";
import PlanStatusAndTargetsCard from "../../components/clinical/dietPlanReview/PlanStatusAndTargetsCard";
import CalendarAndDailySummary from "../../components/clinical/dietPlanReview/CalendarAndDailySummary";
import PrescribedMealsList from "../../components/clinical/dietPlanReview/PrescribedMealsList";
import ReviewActionModals from "../../components/clinical/dietPlanReview/ReviewActionModals";
import UnifiedHealthAssessmentPanel from "../../components/clinical/UnifiedHealthAssessmentPanel";

export default function DietPlanReview() {
  const { id: patientParamId, planId: directPlanId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const review = useClinicalPlanReview({
    patientParamId,
    directPlanId,
    initialOpenEdit: searchParams.get("edit") === "true",
  });

  if (review.loadingInitial) {
    return (
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2rem 1rem" }}>
        <LoadingSkeleton count={8} />
      </div>
    );
  }

  const status = review.activePlan?.status || "PENDING_REVIEW";
  const isApproved = status === "APPROVED";
  const isRejected = status === "REJECTED";

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gap: "1.5rem", paddingBottom: "5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button
            onClick={() => navigate(review.isDoctor ? "/doctor/patients" : "/dietitian/plans")}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem" }}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 style={{ fontSize: "1.65rem", fontWeight: 800, margin: 0, color: "var(--text-main)", letterSpacing: "-0.02em" }}>
              Clinical Diet Plan Review &amp; Verification
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>
                Attending Clinician: <strong>{review.currentUser?.name || "Healthcare Specialist"}</strong> ({review.roleLabel})
              </p>
              {review.assignedPatients.length > 0 && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "var(--ns-surface-alt)", padding: "0.2rem 0.55rem", borderRadius: "6px", border: "1px solid var(--border-color)" }}>
                  <User size={13} color="var(--primary)" />
                  <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)" }}>Switch Patient:</span>
                  <select
                    value={review.effectivePatientId || ""}
                    onChange={(e) => {
                      const newPatId = e.target.value;
                      if (newPatId) navigate(review.isDoctor ? `/doctor/patients/${newPatId}/diet-plan` : `/dietitian/patients/${newPatId}/diet-plan`);
                    }}
                    style={{ padding: "0.2rem 0.4rem", borderRadius: "4px", border: "1px solid var(--ns-border)", background: "var(--ns-surface)", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    {review.assignedPatients.map((p) => {
                      const pId = p.patientUserId || p.userId || p.id;
                      const pName = p.fullName || p.name || `Patient #${pId}`;
                      return (
                        <option key={pId} value={pId}>
                          {pName} {p.primaryCondition ? `(${p.primaryCondition})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <button onClick={() => review.setAuditModalOpen(true)} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}>
            <History size={15} /> Review Trail ({review.reviewLogs.length})
          </button>
          {!isApproved && (
            <button onClick={() => review.setEditPlanModalOpen(true)} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}>
              <Edit3 size={15} /> Edit Targets
            </button>
          )}
          <button onClick={review.handleCreateNewVersion} disabled={review.actionLoading} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}>
            <Copy size={15} /> New Version
          </button>
          <button onClick={() => review.setNotesModalOpen(true)} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}>
            <FileText size={15} /> Add Notes
          </button>
          {(status === "PENDING_REVIEW" || status === "SUBMITTED") && (
            <button onClick={review.handleMarkUnderReview} disabled={review.actionLoading} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem" }}>
              Mark Under Review
            </button>
          )}
          {!isApproved && (
            <button
              onClick={() => {
                review.setChangesComments("");
                review.setChangesModalOpen(true);
              }}
              disabled={review.actionLoading}
              className="btn btn-outline"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", borderColor: "#f97316", color: "#c2410c" }}
            >
              <AlertTriangle size={15} /> Request Changes
            </button>
          )}
          {!isRejected && (
            <button
              onClick={() => {
                review.setRejectReason("");
                review.setRejectModalOpen(true);
              }}
              disabled={review.actionLoading}
              className="btn btn-outline"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.82rem", borderColor: "#ef4444", color: "#b91c1c" }}
            >
              <XCircle size={15} /> Reject
            </button>
          )}
          {!isApproved && (
            <button
              onClick={() => {
                review.setApprovalNotes("");
                review.setApproveModalOpen(true);
              }}
              disabled={review.actionLoading}
              className="btn btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.85rem", background: "#10b981", borderColor: "#10b981" }}
            >
              <ShieldCheck size={16} /> Approve 30-Day Plan
            </button>
          )}
        </div>
      </div>

      {review.bannerMessage.text && (
        <div
          style={{
            padding: "0.85rem 1.25rem",
            borderRadius: "var(--radius-md)",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            background: review.bannerMessage.type === "success" ? "#ecfdf5" : review.bannerMessage.type === "warning" ? "#fff7ed" : "#fef2f2",
            border: `1.5px solid ${review.bannerMessage.type === "success" ? "#a7f3d0" : review.bannerMessage.type === "warning" ? "#fed7aa" : "#fecaca"}`,
            color: review.bannerMessage.type === "success" ? "#065f46" : review.bannerMessage.type === "warning" ? "#9a3412" : "#991b1b",
          }}
        >
          {review.bannerMessage.type === "success" && <CheckCircle2 size={18} />}
          {review.bannerMessage.type === "warning" && <AlertTriangle size={18} />}
          {review.bannerMessage.type === "error" && <XCircle size={18} />}
          <span style={{ flex: 1 }}>{review.bannerMessage.text}</span>
          <button onClick={() => review.setBannerMessage({ text: "", type: "" })} style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit", fontWeight: 700 }}>
            ✕
          </button>
        </div>
      )}

      <PatientDossierCard
        patient={review.patient}
        effectivePatientId={review.effectivePatientId}
        conditions={review.conditions}
        patientAllergens={review.patientAllergens}
        labReports={review.labReports}
      />

      {review.effectivePatientId && (
        <UnifiedHealthAssessmentPanel patientUserId={review.effectivePatientId} />
      )}

      <PlanStatusAndTargetsCard
        activePlan={review.activePlan}
        planVersions={review.planVersions}
        nutritionReqs={review.nutritionReqs}
        onSwitchVersion={review.handleSwitchVersion}
      />

      <CalendarAndDailySummary
        viewMonth={review.viewMonth}
        viewYear={review.viewYear}
        todayStr={review.todayStr}
        selectedDate={review.selectedDate}
        setSelectedDate={review.setSelectedDate}
        effectivePatientId={review.effectivePatientId}
        calendarGrid={review.calendarGrid}
        dailyTotals={review.dailyTotals}
        activePlan={review.activePlan}
        nutritionReqs={review.nutritionReqs}
        dailyReview={review.dailyReview}
        clinicalNotesInput={review.clinicalNotesInput}
        setClinicalNotesInput={review.setClinicalNotesInput}
        submittingDailyReview={review.submittingDailyReview}
        onPrevMonth={review.handlePrevMonth}
        onNextMonth={review.handleNextMonth}
        onSelectDate={review.fetchMealsForDate}
        onApproveDay={review.handleApproveDailyMeals}
        onRequestChangesDay={review.handleRequestChangesDailyMeals}
        onRejectDay={review.handleRejectDailyMeals}
        onSaveNotes={review.handleSaveClinicalNotes}
        onOpenDailyHistory={() => review.setDailyHistoryModalOpen(true)}
      />

      <PrescribedMealsList
        selectedDate={review.selectedDate}
        loadingMeals={review.loadingMeals}
        dateMeals={review.dateMeals}
        patientAllergens={review.patientAllergens}
        expandedItems={review.expandedItems}
        toggleItemExpand={review.toggleItemExpand}
        onEditMeal={review.handleOpenEditMeal}
      />

      <ReviewActionModals
        patient={review.patient}
        selectedDate={review.selectedDate}
        actionLoading={review.actionLoading}
        approveModalOpen={review.approveModalOpen}
        setApproveModalOpen={review.setApproveModalOpen}
        approvalNotes={review.approvalNotes}
        setApprovalNotes={review.setApprovalNotes}
        onApprove={review.handleApprove}
        changesModalOpen={review.changesModalOpen}
        setChangesModalOpen={review.setChangesModalOpen}
        changesComments={review.changesComments}
        setChangesComments={review.setChangesComments}
        onRequestChanges={review.handleRequestChanges}
        rejectModalOpen={review.rejectModalOpen}
        setRejectModalOpen={review.setRejectModalOpen}
        rejectReason={review.rejectReason}
        setRejectReason={review.setRejectReason}
        onReject={review.handleReject}
        notesModalOpen={review.notesModalOpen}
        setNotesModalOpen={review.setNotesModalOpen}
        clinicalNoteText={review.clinicalNoteText}
        setClinicalNoteText={review.setClinicalNoteText}
        onAddNotes={review.handleAddNotes}
        auditModalOpen={review.auditModalOpen}
        setAuditModalOpen={review.setAuditModalOpen}
        reviewLogs={review.reviewLogs}
        editPlanModalOpen={review.editPlanModalOpen}
        setEditPlanModalOpen={review.setEditPlanModalOpen}
        editPlanForm={review.editPlanForm}
        setEditPlanForm={review.setEditPlanForm}
        onSavePlanTargets={review.handleSavePlanTargets}
        editMealModal={review.editMealModal}
        setEditMealModal={review.setEditMealModal}
        editMealForm={review.editMealForm}
        setEditMealForm={review.setEditMealForm}
        savingMealEdit={review.savingMealEdit}
        onSaveMealIngredients={review.handleSaveMealIngredients}
        dailyHistoryModalOpen={review.dailyHistoryModalOpen}
        setDailyHistoryModalOpen={review.setDailyHistoryModalOpen}
        dailyReview={review.dailyReview}
      />
    </div>
  );
}
