import { Link, useSearchParams } from "react-router-dom";
import { ShieldCheck, Sparkles, Calendar, CheckCircle2, Calculator, Layers, BarChart3, Target, AlertCircle } from "lucide-react";
import ErrorState from "../../components/common/ErrorState";
import useNutritionTargets from "../../hooks/useNutritionTargets";
import RequirementsOverviewTab from "../../components/patient/nutritionTargets/RequirementsOverviewTab";
import BmrCalculatorTab from "../../components/patient/nutritionTargets/BmrCalculatorTab";
import FoodMealEstimatorTab from "../../components/patient/nutritionTargets/FoodMealEstimatorTab";
import MacroAnalysisTab from "../../components/patient/nutritionTargets/MacroAnalysisTab";

const TOP_TABS = [
  { id: "requirements", label: "Requirements & Micronutrients", icon: Target },
  { id: "calculator", label: "Requirement Calculator", icon: Calculator },
  { id: "estimator", label: "Food & Meal Estimator", icon: Layers },
  { id: "analysis", label: "7-Day Macro Analysis", icon: BarChart3 }
];

export default function NutritionTargets() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "requirements";
  const activeTab = TOP_TABS.some((t) => t.id === initialTab) ? initialTab : "requirements";

  const state = useNutritionTargets();

  if (state.loading) {
    if (state.error && !state.reqs) {
    return (
      <div style={{ maxWidth: "820px", margin: "2rem auto" }}>
        <ErrorState title="Unable to Load Nutrition Targets" message={state.error} onRetry={state.loadAllData} />
      </div>
    );
  }

  return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "1rem" }}>
        <p style={{ color: "#0284c7", fontWeight: 700, fontSize: "1.05rem" }}>
          Loading Personalized Nutritional Targets & ICMR-NIN Blueprint...
        </p>
      </div>
    );
  }

  if (state.error && !state.reqs) {
    return (
      <div style={{ maxWidth: "820px", margin: "2rem auto" }}>
        <ErrorState title="Unable to Load Nutrition Targets" message={state.error} onRetry={state.loadAllData} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gap: "1.5rem", paddingBottom: "3rem" }}>
      {/* Header Banner */}
      <div style={{ background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)", color: "#ffffff", borderRadius: "16px", padding: "1.75rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.25rem" }}>
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "rgba(255,255,255,0.18)", padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.65rem" }}>
              <ShieldCheck size={14} /> ICMR-NIN 2020 RDA & Mifflin-St Jeor Standard
            </div>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0 0 0.4rem 0" }}>Nutrition Targets & Tools</h1>
            <p style={{ margin: 0, fontSize: "0.92rem", color: "#e0f2fe", maxWidth: "700px" }}>
              Clinical macro- and micronutrient targets, biometric requirement calculator, Indian food estimator, and 7-day intake analysis.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => state.setShowPlanModal(true)}
              style={{ background: "#fff", color: "#0369a1", border: "none", borderRadius: "10px", padding: "0.7rem 1.2rem", fontSize: "0.88rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.45rem", cursor: "pointer" }}
            >
              <Sparkles size={16} /> Generate Indian Diet Plan
            </button>
            <Link
              to="/patient/diet-plan"
              style={{ background: "rgba(255,255,255,0.18)", color: "#fff", border: "1px solid rgba(255,255,255,0.35)", borderRadius: "10px", padding: "0.7rem 1.05rem", fontSize: "0.88rem", fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
            >
              <Calendar size={16} /> View Current Plan
            </Link>
          </div>
        </div>
      </div>

      {state.planSuccessMsg && (
        <div style={{ background: "#ecfdf5", border: "1.5px solid #a7f3d0", color: "#065f46", padding: "0.95rem 1.2rem", borderRadius: "12px", display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <CheckCircle2 size={20} color="#059669" />
          <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>{state.planSuccessMsg}</span>
        </div>
      )}

      {state.actionError && (
        <div role="alert" style={{ background: "#fef2f2", border: "1.5px solid #fecaca", color: "#991b1b", padding: "0.9rem 1.2rem", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.65rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <AlertCircle size={18} color="#dc2626" />
            <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>{state.actionError}</span>
          </div>
          <button type="button" onClick={() => state.setActionError("")} style={{ background: "none", border: "none", color: "#991b1b", cursor: "pointer", fontWeight: 700 }}>Dismiss</button>
        </div>
      )}

      {/* Top Navigation Tabs */}
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", borderBottom: "1px solid var(--ns-border)", paddingBottom: "0.75rem" }}>
        {TOP_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          if (state.error && !state.reqs) {
    return (
      <div style={{ maxWidth: "820px", margin: "2rem auto" }}>
        <ErrorState title="Unable to Load Nutrition Targets" message={state.error} onRetry={state.loadAllData} />
      </div>
    );
  }

  return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSearchParams({ tab: t.id })}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.45rem",
                padding: "0.6rem 1rem", borderRadius: "10px", fontWeight: 700, fontSize: "0.86rem", cursor: "pointer",
                border: active ? "1.5px solid #0284c7" : "1px solid var(--ns-border)",
                background: active ? "#e0f2fe" : "#fff",
                color: active ? "#0369a1" : "#475569"
              }}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "requirements" && <RequirementsOverviewTab {...state} />}
      {activeTab === "calculator" && <BmrCalculatorTab {...state} />}
      {activeTab === "estimator" && <FoodMealEstimatorTab {...state} />}
      {activeTab === "analysis" && <MacroAnalysisTab analysis={state.analysis} />}

      {/* Generate 30-Day Plan Modal */}
      {state.showPlanModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "1.75rem", maxWidth: "480px", width: "100%", display: "grid", gap: "1rem" }}>
            <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 800 }}>Generate 30-Day Indian Diet Plan</h3>
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--ns-text-muted)", lineHeight: 1.5 }}>
              Synthesizes your complete patient profile, confirmed laboratory reports, allergies, and medical conditions into a 30-day nutrition plan.
            </p>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.35rem" }}>Generation Method</label>
              <select
                className="input-field"
                style={{ width: "100%" }}
                value={state.planMode || "AI"}
                onChange={(e) => state.setPlanMode?.(e.target.value)}
              >
                <option value="AI">AI Personalized 30-Day Engine (Requires OpenAI Key)</option>
                <option value="RULE_BASED">Rule-Based ICMR-NIN Clinical Catalog Engine</option>
              </select>
            </div>
            <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "10px", padding: "0.85rem", fontSize: "0.82rem", color: "#92400e" }}>
              <strong>Clinical Review Required:</strong> Generated plans remain in <em>Pending Review</em> until approved by your Dietitian or Doctor.
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" disabled={state.generatingPlan} onClick={() => state.setShowPlanModal(false)} style={{ background: "var(--ns-bg-subtle)", color: "var(--ns-text-muted)", border: "none", borderRadius: "10px", padding: "0.65rem 1.2rem", fontWeight: 600, cursor: "pointer" }}>
                Cancel
              </button>
              <button type="button" disabled={state.generatingPlan} onClick={state.handleGeneratePlan} style={{ background: "#0284c7", color: "#fff", border: "none", borderRadius: "10px", padding: "0.65rem 1.3rem", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                <Sparkles size={16} />
                {state.generatingPlan ? "Starting Generation..." : "Generate My 30-Day Diet Plan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
