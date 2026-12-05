import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, AlertTriangle, ClipboardList, Flame, Activity,
  Droplet, TrendingUp, Calendar, Utensils, PlusCircle, Printer
} from "lucide-react";
import api from "../../../services/api";
import { formatISODate } from "../../../utils/dateUtils";

export default function DailyReportTab() {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(formatISODate(new Date()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDailyReport = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/food-logs/daily-report?date=${selectedDate}`);
        const data = res.data?.data || res.data;
        setReport(data || null);
      } catch {
        setReport(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDailyReport();
  }, [selectedDate]);

  if (loading) return <div className="loading-screen">Compiling Automated Daily Nutrition Report...</div>;

  const plannedCals = report?.plannedCalories || 0;
  const actualCals = report?.actualCalories || 0;
  const calGap = report?.calorieGap !== undefined ? report.calorieGap : (actualCals - plannedCals);
  const adherence = report?.adherencePercentage !== undefined ? report.adherencePercentage : 0;
  const loggedItems = Array.isArray(report?.loggedItems) ? report.loggedItems : [];
  const difficulties = Array.isArray(report?.difficultyReports) ? report.difficultyReports : [];
  const patientNotes = Array.isArray(report?.patientNotes) ? report.patientNotes : [];

  const getDayName = (dateStr) => {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div style={{ maxWidth: "1150px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <button
            type="button"
            onClick={() => navigate("/patient/diet-plan")}
            className="btn btn-outline"
            style={{ marginBottom: "0.5rem", display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.35rem 0.75rem", fontSize: "0.82rem" }}
          >
            <ArrowLeft size={14} /> Back to Meal Plan
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ background: "rgba(2, 132, 199, 0.12)", padding: "0.5rem", borderRadius: "10px", color: "#0284c7" }}>
              <ClipboardList size={22} />
            </div>
            <h2 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 800, color: "var(--ns-text)" }}>
              Daily Meal & Nutrition Intake Report
            </h2>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "#fff", padding: "0.4rem 0.85rem", borderRadius: "8px", border: "1px solid var(--ns-border)" }}>
            <Calendar size={16} color="#0284c7" />
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ border: "none", outline: "none", fontSize: "0.88rem", fontWeight: 600 }} />
          </div>
          <button type="button" onClick={() => window.print()} className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <Printer size={16} /> Print Report
          </button>
        </div>
      </div>

      <div style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(2,132,199,0.05) 100%)", border: "1px solid rgba(16,185,129,0.25)", borderRadius: "14px", padding: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <CheckCircle2 size={26} color="#059669" />
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.98rem", color: "var(--ns-text)" }}>Daily Dietary Telemetry for {getDayName(selectedDate)}</div>
            <div style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)", marginTop: "0.15rem" }}>
              Supervised by: <strong>{report?.assignedDoctorName || "No doctor assigned"}</strong> • <strong>{report?.assignedDietitianName || "No dietitian assigned"}</strong>
            </div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "0.75rem", color: "var(--ns-text-muted)", fontWeight: 700, textTransform: "uppercase" }}>Protocol Adherence Score</div>
          <div style={{ fontSize: "1.7rem", fontWeight: 800, color: adherence >= 80 ? "#059669" : adherence >= 60 ? "#d97706" : "#dc2626" }}>{adherence}%</div>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "6px", background: adherence >= 80 ? "#ecfdf5" : "#fffbeb", color: adherence >= 80 ? "#059669" : "#d97706" }}>
            {report?.adherenceStatus || (adherence === 0 ? "NO_INTAKE" : adherence >= 80 ? "OPTIMAL" : adherence >= 60 ? "MODERATE" : "LOW")}
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "14px", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ns-text-muted)" }}>ENERGY (CALORIES)</span>
            <Flame size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800 }}>{Math.round(actualCals)} <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)", fontWeight: 500 }}>/ {Math.round(plannedCals)} kcal</span></div>
          <div style={{ fontSize: "0.8rem", color: calGap > 50 ? "#e11d48" : calGap < -50 ? "#d97706" : "#059669", fontWeight: 600, marginTop: "0.35rem" }}>
            {calGap > 0 ? `+${Math.round(calGap)} kcal surplus` : `${Math.round(calGap)} kcal deficit`}
          </div>
        </div>
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "14px", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ns-text-muted)" }}>PROTEIN</span>
            <Activity size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800 }}>{Math.round(report?.actualProteinG || 0)} <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)", fontWeight: 500 }}>/ {Math.round(report?.plannedProteinG || 0)} g</span></div>
        </div>
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "14px", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ns-text-muted)" }}>CARBOHYDRATES</span>
            <TrendingUp size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800 }}>{Math.round(report?.actualCarbsG || 0)} <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)", fontWeight: 500 }}>/ {Math.round(report?.plannedCarbsG || 0)} g</span></div>
        </div>
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "14px", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ns-text-muted)" }}>HEALTHY FATS</span>
            <Activity size={18} color="#e11d48" />
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800 }}>{Math.round(report?.actualFatG || 0)} <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)", fontWeight: 500 }}>/ {Math.round(report?.plannedFatG || 0)} g</span></div>
        </div>
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "14px", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ns-text-muted)" }}>HYDRATION</span>
            <Droplet size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800, color: "#0284c7" }}>{Math.round(report?.actualWaterMl || 0)} <span style={{ fontSize: "0.85rem", color: "var(--ns-text-muted)", fontWeight: 500 }}>/ {Math.round(report?.plannedWaterMl || 0)} ml</span></div>
        </div>
      </div>

      <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800 }}>Logged Foods & Meal Diary ({loggedItems.length} entries)</h3>
          <Link to="/patient/diet-plan" className="btn btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem" }}>
            <PlusCircle size={15} /> Log from Diet Plan
          </Link>
        </div>
        {loggedItems.length === 0 ? (
          <div style={{ padding: "2rem 1rem", textAlign: "center", color: "var(--ns-text-muted)" }}>
            <Utensils size={38} style={{ opacity: 0.45, marginBottom: "0.6rem" }} />
            <h4 style={{ margin: "0 0 0.35rem 0", color: "var(--ns-text)" }}>No Meals Logged for {getDayName(selectedDate)}</h4>
            <p style={{ margin: "0 0 1rem 0", fontSize: "0.88rem" }}>Log meals or water entries from your Diet Plan view.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {loggedItems.map((item, idx) => (
              <div key={item.id || idx} style={{ background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border-subtle)", borderRadius: "10px", padding: "0.9rem 1.1rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                <div>
                  <span style={{ background: "#f0f9ff", color: "#0284c7", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, marginRight: "0.5rem" }}>{item.mealType}</span>
                  <strong>{item.foodName}</strong>
                  {item.notes && <div style={{ fontSize: "0.8rem", color: "var(--ns-text-muted)", marginTop: "0.25rem" }}>{item.notes}</div>}
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 800 }}>{Math.round(item.calories || 0)} kcal</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ns-text-muted)" }}>P: {Math.round(item.proteinG || 0)}g • C: {Math.round(item.carbsG || 0)}g • F: {Math.round(item.fatG || 0)}g</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {difficulties.length > 0 && (
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem", color: "#d97706" }}>
            <AlertTriangle size={20} />
            <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800, color: "var(--ns-text)" }}>Adherence Difficulty & Symptom Feedback</h3>
          </div>
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {difficulties.map((d, i) => (
              <div key={i} style={{ background: "#fffbeb", border: "1px solid #fde68a", padding: "0.85rem 1rem", borderRadius: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "0.88rem", color: "#b45309" }}>
                  <span>{d.mealType}: {d.foodName}</span>
                  <span>Difficulty: {d.difficultyRating}/5</span>
                </div>
                {d.difficultyReason && <div style={{ fontSize: "0.82rem", color: "#92400e", marginTop: "0.25rem" }}>Reason: {d.difficultyReason}</div>}
                {d.symptomsReported && <div style={{ fontSize: "0.82rem", color: "#b91c1c", marginTop: "0.2rem", fontWeight: 600 }}>Symptoms: {d.symptomsReported}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {patientNotes.length > 0 && (
        <div className="glass-panel" style={{ background: "#fff", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.25rem" }}>
          <h4 style={{ margin: "0 0 0.6rem 0" }}>Patient Notes</h4>
          <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "var(--ns-text-muted)", fontSize: "0.88rem" }}>
            {patientNotes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
