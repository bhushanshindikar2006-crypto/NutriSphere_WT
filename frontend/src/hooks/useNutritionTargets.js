import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { formatISODate } from "../utils/dateUtils";

export const COMMON_QUICK_FOODS = [
  { name: "Multigrain Phulka", defaultQty: 2, defaultUnit: "pieces" },
  { name: "Paneer", defaultQty: 60, defaultUnit: "g" },
  { name: "Yellow Moong Dal", defaultQty: 1, defaultUnit: "bowls" },
  { name: "Moong Dal Khichdi", defaultQty: 1, defaultUnit: "bowls" },
  { name: "Vegetable Poha", defaultQty: 1, defaultUnit: "bowls" },
  { name: "Roasted Makhana", defaultQty: 30, defaultUnit: "g" },
  { name: "Fresh Dahi", defaultQty: 1, defaultUnit: "cups" },
  { name: "Spiced Chaas", defaultQty: 1, defaultUnit: "cups" },
  { name: "Jowar Bhakri", defaultQty: 1, defaultUnit: "pieces" },
  { name: "Desi Egg Bhurji", defaultQty: 1, defaultUnit: "servings" }
];

export const CALCULATOR_CONDITIONS = [
  "Type 2 Diabetes / Prediabetes",
  "PCOS / Insulin Resistance",
  "Hypertension / Cardiovascular",
  "Chronic Kidney Disease (CKD)",
  "Hypothyroidism",
  "Hyperlipidemia / Elevated LDL"
];

export const CALCULATOR_DEFICIENCIES = [
  "Vitamin D3 Deficiency (<30 ng/mL)",
  "Vitamin B12 Deficiency (<250 pg/mL)",
  "Iron / Serum Ferritin Deficiency",
  "Elevated Fasting Glucose (>100 mg/dL)",
  "Elevated LDL Cholesterol (>100 mg/dL)"
];

export default function useNutritionTargets() {
  const navigate = useNavigate();

  // Requirements & Active Plan
  const [reqs, setReqs] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState("");
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planMode, setPlanMode] = useState("AI");
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planSuccessMsg, setPlanSuccessMsg] = useState(null);

  // Profile & Calculator Inputs
  const [profileData, setProfileData] = useState(null);
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("FEMALE");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [activityLevel, setActivityLevel] = useState("MODERATELY_ACTIVE");
  const [healthGoal, setHealthGoal] = useState("FAT_LOSS");
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [selectedDeficiencies, setSelectedDeficiencies] = useState([]);
  const [applyingTargets, setApplyingTargets] = useState(false);
  const [applySuccessMsg, setApplySuccessMsg] = useState("");

  // Single Food Calculator
  const [foodQuery, setFoodQuery] = useState("");
  const [calcQuantity, setCalcQuantity] = useState("100");
  const [calcUnit, setCalcUnit] = useState("g");
  const [calculating, setCalculating] = useState(false);
  const [calcResult, setCalcResult] = useState(null);
  const [calcError, setCalcError] = useState("");

  // Meal Builder
  const [mealName, setMealName] = useState("");
  const [mealType, setMealType] = useState("BREAKFAST");
  const [mealDate, setMealDate] = useState(formatISODate(new Date()));
  const [mealNotes, setMealNotes] = useState("");
  const [ingredients, setIngredients] = useState([]);
  const [savingMeal, setSavingMeal] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");

  // 7-Day Macro Analysis
  const [analysis, setAnalysis] = useState(null);

  const loadAllData = async () => {
    setLoading(true);
    setError(null);
    setActionError("");
    const to = new Date();
    const from = new Date(Date.now() - 6 * 864e5);
    const iso = (d) => formatISODate(d);

    try {
      const [reqRes, planRes, profRes, labRes, logsRes] = await Promise.allSettled([
        api.get("/nutrition/requirements/my"),
        api.get("/nutrition/diet-plans/my"),
        api.get("/patients/profile"),
        api.get("/medical/laboratory/my"),
        api.get(`/food-logs/range?from=${iso(from)}&to=${iso(to)}`)
      ]);

      let loadedReqs = null;
      if (reqRes.status === "fulfilled") {
        loadedReqs = reqRes.value.data?.data || reqRes.value.data;
        setReqs(loadedReqs);
      } else {
        setError("Unable to load nutritional requirements.");
      }

      if (planRes.status === "fulfilled") {
        const plans = planRes.value.data?.data || planRes.value.data;
        if (Array.isArray(plans) && plans.length > 0) {
          const preferred = plans.find((p) => p.status === "APPROVED" || p.status === "ACTIVE") || plans[0];
          setActivePlan(preferred);
        } else if (plans && !Array.isArray(plans)) {
          setActivePlan(plans);
        }
      }

      if (profRes.status === "fulfilled") {
        const p = profRes.value.data?.data || profRes.value.data;
        if (p) {
          setProfileData(p);
          if (p.heightCm) setHeightCm(p.heightCm);
          if (p.weightKg) setWeightKg(p.weightKg);
          if (p.gender) setGender(p.gender);
          if (p.activityLevel) setActivityLevel(p.activityLevel);
          if (p.dateOfBirth) {
            const dob = new Date(p.dateOfBirth);
            const diffMs = Date.now() - dob.getTime();
            const calculatedAge = Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000));
            if (calculatedAge > 0 && calculatedAge < 120) setAge(calculatedAge);
          }
          const conds = [];
          const condStr = (p.diagnosedConditions || "").toLowerCase();
          if (condStr.includes("diabetes") || condStr.includes("glucose")) conds.push("Type 2 Diabetes / Prediabetes");
          if (condStr.includes("pcos") || condStr.includes("pcod")) conds.push("PCOS / Insulin Resistance");
          if (condStr.includes("hypertension") || condStr.includes("blood pressure")) conds.push("Hypertension / Cardiovascular");
          if (condStr.includes("kidney") || condStr.includes("ckd")) conds.push("Chronic Kidney Disease (CKD)");
          if (condStr.includes("thyroid") || condStr.includes("hypothyroid")) conds.push("Hypothyroidism");
          if (condStr.includes("cholesterol") || condStr.includes("lipid")) conds.push("Hyperlipidemia / Elevated LDL");
          if (conds.length > 0) setSelectedConditions(conds);
        }
      }

      if (labRes.status === "fulfilled") {
        const labs = labRes.value.data?.data || labRes.value.data || [];
        const defs = new Set();
        labs.forEach((lab) => {
          const combined = ((lab.aiSummary || "") + " " + (lab.identifiedDeficiencies || "")).toLowerCase();
          if (combined.includes("vitamin d") || combined.includes("25-oh")) defs.add("Vitamin D3 Deficiency (<30 ng/mL)");
          if (combined.includes("b12") || combined.includes("cobalamin")) defs.add("Vitamin B12 Deficiency (<250 pg/mL)");
          if (combined.includes("iron") || combined.includes("ferritin") || combined.includes("anemia")) defs.add("Iron / Serum Ferritin Deficiency");
          if (combined.includes("glucose") || combined.includes("hba1c")) defs.add("Elevated Fasting Glucose (>100 mg/dL)");
          if (combined.includes("cholesterol") || combined.includes("ldl")) defs.add("Elevated LDL Cholesterol (>100 mg/dL)");
        });
        if (defs.size > 0) setSelectedDeficiencies(Array.from(defs));
      }

      if (logsRes.status === "fulfilled") {
        const logs = logsRes.value.data?.data || [];
        if (logs.length > 0) {
          const sum = (k) => logs.reduce((t, l) => t + (Number(l[k]) || 0), 0);
          const daysLogged = new Set(logs.map((l) => l.logDate)).size || 1;
          const protein = sum("proteinG");
          const carbs = sum("carbsG");
          const fat = sum("fatG");
          const fiber = sum("fiberG");
          const kcalFromMacros = protein * 4 + carbs * 4 + fat * 9;
          const pct = (v) => (kcalFromMacros > 0 ? Math.round((v / kcalFromMacros) * 100) : 0);
          const macroSplit = [
            { name: "Carbohydrates", value: pct(carbs * 4), color: "#10B981" },
            { name: "Protein", value: pct(protein * 4), color: "#3B82F6" },
            { name: "Fats", value: pct(fat * 9), color: "#F59E0B" }
          ];
          const fiberAvg = Math.round((fiber / daysLogged) * 10) / 10;
          const fiberTarget = loadedReqs?.fiberGTarget ?? null;
          const insights = [
            `Based on ${logs.length} logged items across ${daysLogged} day(s) in the last week.`,
            `Energy split: ${macroSplit.map((m) => `${m.name.toLowerCase()} ${m.value}%`).join(", ")}.`,
            fiberTarget
              ? `Average fiber intake is ${fiberAvg} g/day, ${Math.round((fiberAvg / fiberTarget) * 100)}% of your ${fiberTarget} g target.`
              : `Average fiber intake is ${fiberAvg} g/day (no fiber target has been set by your dietitian yet).`
          ];
          setAnalysis({ macroSplit, fiberG: fiberAvg, fiberTargetG: fiberTarget, daysLogged, insights });
        } else {
          setAnalysis(null);
        }
      }
    } catch (err) {
      console.error("Failed loading nutrition targets context", err);
      setError("Failed to load nutrition targets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleGeneratePlan = async () => {
    setGeneratingPlan(true);
    setPlanSuccessMsg(null);
    setActionError("");
    try {
      const endpoint = planMode === "RULE_BASED"
        ? "/nutrition/diet-plans/generate-rule-based?durationDays=30"
        : "/nutrition/diet-plans/generate-ai?durationDays=30&async=true";
      const res = await api.post(endpoint);
      const generated = res.data?.data || res.data;
      const sourceLabel = generated?.generationSource === "AI" ? "AI Personalized Engine" : "Rule-Based ICMR-NIN Catalog";
      setShowPlanModal(false);
      setPlanSuccessMsg(
        planMode === "AI"
          ? `Started 30-day AI diet plan generation (${generated?.daysGenerated || 0}/${generated?.totalDays || 30} days)... Redirecting to your calendar.`
          : `Personalized 30-day Indian diet plan generated via ${sourceLabel}! It is pending certified clinician review.`
      );
      setTimeout(() => {
        navigate("/patient/diet-plan");
      }, 1500);
    } catch (err) {
      console.error("Plan generation failed:", err);
      setShowPlanModal(false);
      setActionError(err.response?.data?.message || "Failed to generate plan. Complete your profile or verify AI configuration.");
    } finally {
      setGeneratingPlan(false);
    }
  };

  const actuals = useMemo(() => {
    if (!activePlan || !activePlan.meals || activePlan.meals.length === 0) return null;
    const days = {};
    activePlan.meals.forEach((m) => {
      const d = m.planDate || (m.dayNumber ? String(m.dayNumber) : "1");
      if (!days[d]) days[d] = { cals: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, satFat: 0 };
      if (Array.isArray(m.items)) {
        m.items.forEach((it) => {
          days[d].cals += Number(it.calories) || 0;
          days[d].protein += Number(it.proteinG) || 0;
          days[d].carbs += Number(it.carbsG) || 0;
          days[d].fat += Number(it.fatG) || 0;
          if (it.fiberG != null) {
            days[d].fiber += Number(it.fiberG) || 0;
          } else if (it.notes) {
            const fibMatch = it.notes.match(/Fiber:\s*([\d.]+)\s*g/i);
            if (fibMatch) days[d].fiber += parseFloat(fibMatch[1]);
          }
          if (it.saturatedFatG != null) {
            days[d].satFat += Number(it.saturatedFatG) || 0;
          } else if (it.notes) {
            const satMatch = it.notes.match(/SatFat:\s*([\d.]+)\s*g/i);
            if (satMatch) days[d].satFat += parseFloat(satMatch[1]);
          }
        });
      }
    });

    const dayKeys = Object.keys(days);
    const numDays = dayKeys.length || 1;
    let totCals = 0, totProtein = 0, totCarbs = 0, totFat = 0, totFiber = 0, totSatFat = 0;
    dayKeys.forEach((k) => {
      totCals += days[k].cals;
      totProtein += days[k].protein;
      totCarbs += days[k].carbs;
      totFat += days[k].fat;
      totFiber += days[k].fiber;
      totSatFat += days[k].satFat;
    });
    const avgFat = Math.round(totFat / numDays);

    return {
      calories: Math.round(totCals / numDays),
      proteinG: Math.round(totProtein / numDays),
      carbsG: Math.round(totCarbs / numDays),
      fatG: avgFat,
      fiberG: totFiber > 0 ? Math.round(totFiber / numDays) : null,
      satFatG: totSatFat > 0 ? Math.round((totSatFat / numDays) * 10) / 10 : null,
      mufaG: null,
      pufaG: null,
      freeSugarG: null,
      waterMl: activePlan.targetWaterMl ? Math.round(activePlan.targetWaterMl) : null,
      omega3G: null,
      vitaminA: null,
      vitaminB1: null,
      vitaminB2: null,
      vitaminB3: null,
      vitaminB5: null,
      vitaminB6: null,
      vitaminB7: null,
      vitaminB9: null,
      vitaminB12: null,
      vitaminC: null,
      vitaminD: null,
      vitaminE: null,
      vitaminK: null,
      calcium: null,
      iron: null,
      magnesium: null,
      zinc: null,
      potassium: null,
      sodium: null,
      phosphorus: null,
      selenium: null,
      iodine: null,
      copper: null
    };
  }, [activePlan]);

  const {
    macronutrientsList,
    vitaminsList,
    mineralsList,
    macroSummary,
    validationSummary
  } = useMemo(() => {
    const calories = reqs?.caloriesTarget != null ? Math.round(reqs.caloriesTarget) : null;
    const proteinG = reqs?.proteinGTarget != null ? Math.round(reqs.proteinGTarget) : null;
    const carbsG = reqs?.carbsGTarget != null ? Math.round(reqs.carbsGTarget) : null;
    const fatG = reqs?.fatGTarget != null ? Math.round(reqs.fatGTarget) : null;
    const fiberG = reqs?.fiberGTarget != null ? Math.round(reqs.fiberGTarget) : null;
    const satFatG = reqs?.saturatedFatGTarget != null ? Math.round(reqs.saturatedFatGTarget) : null;
    const mufaG = reqs?.monounsaturatedFatGTarget != null ? Math.round(reqs.monounsaturatedFatGTarget) : null;
    const pufaG = reqs?.polyunsaturatedFatGTarget != null ? Math.round(reqs.polyunsaturatedFatGTarget) : null;
    const addedSugarG = reqs?.addedSugarGTarget !== undefined ? reqs.addedSugarGTarget : null;
    const omega3G = reqs?.omega3GTarget !== undefined ? reqs.omega3GTarget : null;
    const waterMl = reqs?.waterMlTarget != null ? Math.round(reqs.waterMlTarget) : null;

    const macroTotalCals = (proteinG != null && carbsG != null && fatG != null)
      ? ((proteinG * 4) + (carbsG * 4) + (fatG * 9)) || 1
      : null;
    const summary = {
      calories,
      proteinG,
      carbsG,
      fatG,
      fiberG,
      waterMl,
      proteinPct: macroTotalCals != null ? Math.round(((proteinG * 4) / macroTotalCals) * 100) : null,
      carbsPct: macroTotalCals != null ? Math.round(((carbsG * 4) / macroTotalCals) * 100) : null,
      fatPct: macroTotalCals != null ? Math.round(((fatG * 9) / macroTotalCals) * 100) : null
    };

    const macros = [
      { id: "energy", key: "calories", name: "Total Energy", unit: "kcal", baselineRda: null, target: calories, actual: actuals ? actuals.calories : null, role: "Metabolic expenditure & organ cellular viability", isCeiling: false, remedy: "Calibrate portion sizes of cooked grains and pulse thalis to match daily expenditure." },
      { id: "protein", key: "protein", name: "Protein", unit: "g", baselineRda: null, target: proteinG, actual: actuals ? actuals.proteinG : null, role: "Muscle protein synthesis, cellular repair & enzyme structure", isCeiling: false, remedy: "Add 1 cup sprouted moong chaat, roasted chana/sattu, or 100g fresh paneer." },
      { id: "carbs", key: "carbs", name: "Total Carbohydrates", unit: "g", baselineRda: null, target: carbsG, actual: actuals ? actuals.carbsG : null, role: "Primary glucose energy substrate from unpolished grains & millets", isCeiling: false, remedy: "Incorporate complex millets (ragi, jowar, foxtail) and whole wheat roti." },
      { id: "fat", key: "fat", name: "Total Fats", unit: "g", baselineRda: null, target: fatG, actual: actuals ? actuals.fatG : null, role: "Steroid hormone synthesis & fat-soluble vitamin (A, D, E, K) transport", isCeiling: false, remedy: "Use cold-pressed mustard, sesame, or groundnut oil in measured amounts (3-4 tsp/day)." },
      { id: "satFat", key: "satFat", name: "Saturated Fatty Acids", unit: "g", baselineRda: null, target: satFatG, actual: actuals ? actuals.satFatG : null, role: "Cell membrane rigidity (strictly capped at <7-8% of total calories)", isCeiling: true, remedy: "Moderate cow ghee, butter, and full-fat dairy to remain within safe cardiovascular thresholds." },
      { id: "mufa", key: "mufa", name: "MUFA (Monounsaturated)", unit: "g", baselineRda: null, target: mufaG, actual: actuals ? actuals.mufaG : null, role: "Endothelial vasodilation, HDL maintenance & LDL reduction", isCeiling: false, remedy: "Consume raw almonds, groundnuts, and mustard/olive oil seasoning." },
      { id: "pufa", key: "pufa", name: "PUFA (Polyunsaturated)", unit: "g", baselineRda: null, target: pufaG, actual: actuals ? actuals.pufaG : null, role: "Essential fatty acid synthesis and anti-inflammatory cellular signaling", isCeiling: false, remedy: "Add roasted flaxseeds (alsi), sunflower seeds, or walnuts to morning snacks." },
      { id: "fiber", key: "fiber", name: "Dietary Fibre", unit: "g", baselineRda: null, target: fiberG, actual: actuals ? actuals.fiberG : null, role: "Gut microbiome SCFA fermentation & postprandial glycemic moderation", isCeiling: false, remedy: "Incorporate unpeeled cucumbers, methi leaves, guava, and isabgol husks." },
      { id: "freeSugar", key: "freeSugar", name: "Free / Added Sugars", unit: "g", baselineRda: null, target: addedSugarG, actual: actuals ? actuals.freeSugarG : null, role: "Strictly limited to prevent glycemic spikes and insulin resistance", isCeiling: true, remedy: "Eliminate refined white sugar; use fresh seasonal fruit sweetness only." },
      { id: "water", key: "water", name: "Hydration (Water Intake)", unit: "ml", baselineRda: null, target: waterMl, actual: actuals ? actuals.waterMl : null, role: "Renal solute clearance, hemodynamic perfusion & mucosal moisture", isCeiling: false, remedy: "Drink warm jeera water, coconut water, or fresh lemon-herb infusion across the day." },
      { id: "omega3", key: "omega3", name: "Omega-3 Fatty Acids (ALA/EPA)", unit: "g", baselineRda: null, target: omega3G, actual: actuals ? actuals.omega3G : null, role: "Cardioprotection, neurosynaptic health & eicosanoid balance", isCeiling: false, remedy: "Consume 1 tbsp powdered flaxseed (alsi) or 3-4 walnut halves daily." }
    ];

    const vitamins = [
      { code: "A", key: "vitaminA", name: "Vitamin A", unit: "mcg RAE", baselineRda: null, target: reqs?.vitaminA ?? null, actual: actuals?.vitaminA ?? null, fn: "Vision, epithelial barrier immunity & mucosal protection", sources: "Gajar (carrots), papaya, methi, palak, ripe mango", remedy: "Add steamed carrots, palak paneer, or fresh papaya slices." },
      { code: "B1", key: "vitaminB1", name: "Vitamin B1 (Thiamine)", unit: "mg", baselineRda: null, target: reqs?.vitaminB1 ?? null, actual: actuals?.vitaminB1 ?? null, fn: "Pyruvate dehydrogenase & carbohydrate energy yield", sources: "Whole wheat atta, brown rice, unpolished dal, roasted peanuts", remedy: "Opt for hand-pounded red/brown rice and roasted peanuts." },
      { code: "B2", key: "vitaminB2", name: "Vitamin B2 (Riboflavin)", unit: "mg", baselineRda: null, target: reqs?.vitaminB2 ?? null, actual: actuals?.vitaminB2 ?? null, fn: "FAD/FMN electron transport & mitochondrial respiration", sources: "Desi curd/dahi, fresh paneer, eggs, almonds (badam)", remedy: "Drink 1 cup fresh homemade dahi or buttermilk with mint." },
      { code: "B3", key: "vitaminB3", name: "Vitamin B3 (Niacin)", unit: "mg", baselineRda: null, target: reqs?.vitaminB3 ?? null, actual: actuals?.vitaminB3 ?? null, fn: "NAD/NADP cofactors & lipid metabolism", sources: "Peanuts, moong dal, whole grains, mushrooms", remedy: "Add roasted peanuts and boiled yellow moong dal." },
      { code: "B5", key: "vitaminB5", name: "Vitamin B5 (Pantothenic Acid)", unit: "mg", baselineRda: null, target: reqs?.vitaminB5 ?? null, actual: actuals?.vitaminB5 ?? null, fn: "Coenzyme A synthesis & fatty acid oxidation", sources: "Sprouted pulses, whole eggs, sunflower seeds, avocados", remedy: "Consume sprouted pulses chaat or boiled eggs." },
      { code: "B6", key: "vitaminB6", name: "Vitamin B6 (Pyridoxine)", unit: "mg", baselineRda: null, target: reqs?.vitaminB6 ?? null, actual: actuals?.vitaminB6 ?? null, fn: "Amino acid transamination & serotonin synthesis", sources: "Kala chana, bananas, potatoes with peel, rolled oats", remedy: "Enjoy boiled kala chana chaat or robusta banana." },
      { code: "B7", key: "vitaminB7", name: "Vitamin B7 (Biotin)", unit: "mcg", baselineRda: null, target: reqs?.vitaminB7 ?? null, actual: actuals?.vitaminB7 ?? null, fn: "Carboxylation enzymes, hair & keratin structural synthesis", sources: "Roasted walnuts (akhrot), soybeans, oats, egg yolk", remedy: "Eat 4-5 soaked walnuts and roasted soy beans." },
      { code: "B9", key: "vitaminB9", name: "Vitamin B9 (Folate)", unit: "mcg", baselineRda: null, target: reqs?.vitaminB9 ?? null, actual: actuals?.vitaminB9 ?? null, fn: "DNA methylation & erythroid red blood cell formation", sources: "Methi leaves, palak, rajma, chana dal, fresh oranges", remedy: "Add methi paratha, rajma masala, or fresh orange juice." },
      { code: "B12", key: "vitaminB12", name: "Vitamin B12 (Cobalamin)", unit: "mcg", baselineRda: null, target: reqs?.vitaminB12 ?? null, actual: actuals?.vitaminB12 ?? null, fn: "Myelin nerve sheath preservation & RBC nuclear maturation", sources: "Dahi/curd, paneer, eggs, fortified milk (or B12 supplement)", isDeficient: reqs?.identifiedDeficiencies?.some((d) => d.toLowerCase().includes("b12")), remedy: "Take 1 glass fresh curd daily or doctor-prescribed methylcobalamin." },
      { code: "C", key: "vitaminC", name: "Vitamin C (Ascorbic Acid)", unit: "mg", baselineRda: null, target: reqs?.vitaminC ?? null, actual: actuals?.vitaminC ?? null, fn: "Proline hydroxylation, collagen integrity & iron absorption", sources: "Amla (Indian gooseberry), lemon, guava (amrood), bell peppers", remedy: "Drink fresh amla juice or squeeze lemon over hot dals." },
      { code: "D", key: "vitaminD", name: "Vitamin D (Cholecalciferol)", unit: "mcg", baselineRda: null, target: reqs?.vitaminD ?? null, actual: actuals?.vitaminD ?? null, fn: "Intestinal calcium absorption & immune regulation", sources: "Direct morning sunlight exposure (20 min), fortified milk, egg yolk", isDeficient: reqs?.identifiedDeficiencies?.some((d) => d.toLowerCase().includes("d3") || d.toLowerCase().includes("vitamin d")), remedy: "Get 20 minutes morning sun exposure and take prescribed D3 supplements." },
      { code: "E", key: "vitaminE", name: "Vitamin E (Tocopherol)", unit: "mg", baselineRda: null, target: reqs?.vitaminE ?? null, actual: actuals?.vitaminE ?? null, fn: "Neutralization of lipid peroxide radicals & membrane defense", sources: "Almonds, sunflower seeds, cold-pressed mustard oil", remedy: "Eat 5-6 soaked almonds and 1 tsp sunflower seeds daily." },
      { code: "K", key: "vitaminK", name: "Vitamin K (Phylloquinone)", unit: "mcg", baselineRda: null, target: reqs?.vitaminK ?? null, actual: actuals?.vitaminK ?? null, fn: "Prothrombin synthesis & osteocalcin bone mineralization", sources: "Sarson ka saag, palak, fresh coriander, green beans", remedy: "Incorporate generous fresh coriander and steamed spinach sabzi." }
    ];

    const minerals = [
      { code: "Ca", key: "calcium", name: "Calcium", unit: "mg", baselineRda: null, target: reqs?.calcium ?? null, actual: actuals?.calcium ?? null, fn: "Bone mineral matrix & neuromuscular synaptic firing", sources: "White sesame (safed til), ragi (finger millet), curd, paneer", remedy: "Add 1 ragi roti or 1 tbsp roasted sesame seeds to daily diet." },
      { code: "Fe", key: "iron", name: "Iron", unit: "mg", baselineRda: null, target: reqs?.iron ?? null, actual: actuals?.iron ?? null, fn: "Hemoglobin synthesis & mitochondrial oxygen delivery", sources: "Moringa leaves, jaggery (gur), bajra, rajma, soaked raisins", isDeficient: reqs?.identifiedDeficiencies?.some((d) => d.toLowerCase().includes("iron") || d.toLowerCase().includes("ferritin")), remedy: "Eat drumstick leaf soup, bajra roti, and 10 soaked black raisins." },
      { code: "Mg", key: "magnesium", name: "Magnesium", unit: "mg", baselineRda: null, target: reqs?.magnesium ?? null, actual: actuals?.magnesium ?? null, fn: "ATPase stabilization, neuromuscular relaxation & insulin signaling", sources: "Pumpkin seeds (kaddu ke beej), cashews, spinach, ragi", remedy: "Snack on 1 tbsp raw pumpkin seeds and steamed greens." },
      { code: "Zn", key: "zinc", name: "Zinc", unit: "mg", baselineRda: null, target: reqs?.zinc ?? null, actual: actuals?.zinc ?? null, fn: "DNA polymerase, thymulin synthesis & wound healing", sources: "Safed chana, pumpkin seeds, masoor dal, dahi", remedy: "Consume kabuli chana salad and whole masoor dal." },
      { code: "K", key: "potassium", name: "Potassium", unit: "mg", baselineRda: null, target: reqs?.potassium ?? null, actual: actuals?.potassium ?? null, fn: "Intracellular fluid balance & vascular endothelium relaxation", sources: "Coconut water (nariyal pani), bananas, sweet potatoes, greens", remedy: "Drink 1 tender coconut water or eat sweet potato chaat." },
      { code: "Na", key: "sodium", name: "Sodium (Target Ceiling)", unit: "mg", baselineRda: null, target: reqs?.sodium ?? null, actual: actuals?.sodium ?? null, isCeiling: true, fn: "Extracellular osmotic pressure (<2000mg for vascular safety)", sources: "Sendha namak (rock salt) — keep under 1 level tsp/day total", remedy: "Cut out packaged snacks, papads, and pickles; use rock salt sparingly." },
      { code: "P", key: "phosphorus", name: "Phosphorus", unit: "mg", baselineRda: null, target: reqs?.phosphorus ?? null, actual: actuals?.phosphorus ?? null, fn: "Hydroxyapatite bone crystalline lattice & ATP molecules", sources: "Toor dal, moong dal, paneer, unpolished rice", remedy: "Include 1 bowl cooked toor dal and unpolished rice." },
      { code: "Se", key: "selenium", name: "Selenium", unit: "mcg", baselineRda: null, target: reqs?.selenium ?? null, actual: actuals?.selenium ?? null, fn: "Glutathione peroxidase & deiodinase thyroid activation", sources: "Eggs, button mushrooms, sunflower seeds, whole wheat", remedy: "Eat button mushrooms, sunflower seeds, or whole eggs." },
      { code: "I", key: "iodine", name: "Iodine", unit: "mcg", baselineRda: null, target: reqs?.iodine ?? null, actual: actuals?.iodine ?? null, fn: "Thyroxine (T4) & triiodothyronine (T3) biosynthesis", sources: "Adequately iodized table salt, curd, natural kelp", remedy: "Use quality iodized salt stored in airtight container." },
      { code: "Cu", key: "copper", name: "Copper", unit: "mg", baselineRda: null, target: reqs?.copper ?? null, actual: actuals?.copper ?? null, fn: "Ceruloplasmin oxidase & lysyl oxidase crosslinking", sources: "Kaju (cashews), sesame seeds, whole chana, rajma", remedy: "Include 4-5 cashews and roasted sesame seeds." }
    ];

    const breakdownByKey = {};
    if (Array.isArray(reqs?.nutrientBreakdown)) {
      reqs.nutrientBreakdown.forEach((n) => {
        breakdownByKey[n.key] = n;
      });
    }
    const mergeBreakdown = (list) => list.map((item) => {
      const server = breakdownByKey[item.key || item.id || ""];
      if (!server) return item;
      return {
        ...item,
        baselineRda: server.referenceValue ?? item.baselineRda,
        target: server.patientTarget ?? item.target,
        actual: server.estimatedActual !== undefined ? server.estimatedActual : item.actual,
        backendStatus: server.status,
        whyItMatters: server.whyItMatters || item.role || item.fn,
        foodSources: server.foodSources || item.sources
      };
    });

    const macrosFinal = mergeBreakdown(macros);
    const vitaminsFinal = mergeBreakdown(vitamins);
    const mineralsFinal = mergeBreakdown(minerals);

    let vSummary = null;
    if (actuals || breakdownByKey.calories?.estimatedActual != null) {
      const allChecked = [...macrosFinal, ...vitaminsFinal, ...mineralsFinal].filter(
        (n) => !n.unmeasured && n.actual !== null && n.actual !== undefined && n.target !== null && n.target > 0
      );
      let optimalCount = 0;
      const deficientItems = [];
      const excessiveItems = [];
      allChecked.forEach((item) => {
        const ratio = (item.actual / item.target) * 100;
        if (item.isCeiling) {
          if (item.actual > item.target * 1.15) {
            excessiveItems.push({ name: item.name, target: `${item.target} ${item.unit}`, actual: `${item.actual} ${item.unit}`, ratio: Math.round(ratio), remedy: item.remedy });
          } else {
            optimalCount++;
          }
        } else if (ratio < 80) {
          deficientItems.push({ name: item.name, target: `${item.target} ${item.unit}`, actual: `${item.actual} ${item.unit}`, ratio: Math.round(ratio), remedy: item.remedy });
        } else if (ratio > 130) {
          excessiveItems.push({ name: item.name, target: `${item.target} ${item.unit}`, actual: `${item.actual} ${item.unit}`, ratio: Math.round(ratio), remedy: item.remedy });
        } else {
          optimalCount++;
        }
      });
      const totalEvaluated = allChecked.length || 1;
      vSummary = {
        totalEvaluated: allChecked.length,
        optimalCount,
        compliancePct: Math.round((optimalCount / totalEvaluated) * 100),
        deficientItems,
        excessiveItems,
        isFullyOptimal: deficientItems.length === 0 && excessiveItems.length === 0
      };
    }

    return { macronutrientsList: macrosFinal, vitaminsList: vitaminsFinal, mineralsList: mineralsFinal, macroSummary: summary, validationSummary: vSummary };
  }, [reqs, actuals]);

  const hasBodyInputs = Number(heightCm) > 0 && Number(weightKg) > 0 && Number(age) > 0;
  const calculationResults = useMemo(() => {
    const h = Number(heightCm) || 1;
    const w = Number(weightKg) || 0;
    const a = Number(age) || 0;
    const heightM = h / 100.0;
    const bmi = Math.round((w / (heightM * heightM)) * 10) / 10;
    let bmiCategory = "Normal Weight";
    if (bmi < 18.5) bmiCategory = "Underweight";
    else if (bmi >= 25.0 && bmi < 29.9) bmiCategory = "Overweight";
    else if (bmi >= 30.0) bmiCategory = "Obese";

    let bmr = Math.round((10 * w) + (6.25 * h) - (5 * a) + (gender === "MALE" ? 5 : -161));
    const multipliers = { SEDENTARY: 1.2, LIGHTLY_ACTIVE: 1.375, MODERATELY_ACTIVE: 1.55, VERY_ACTIVE: 1.725, EXTRA_ACTIVE: 1.9, EXTREMELY_ACTIVE: 1.9 };
    const tdee = Math.round(bmr * (multipliers[activityLevel] || 1.375));
    const goalOffsets = { FAT_LOSS: -500, MILD_LOSS: -250, MAINTENANCE: 0, MUSCLE_BUILD: 300, WEIGHT_GAIN: 500 };
    const targetCalories = Math.max(1200, Math.round(tdee + (goalOffsets[healthGoal] || 0)));

    const hasDiabetes = selectedConditions.some((c) => c.toLowerCase().includes("diabetes"));
    const hasPcos = selectedConditions.some((c) => c.toLowerCase().includes("pcos"));
    const hasHypertension = selectedConditions.some((c) => c.toLowerCase().includes("hypertension"));
    const hasCkd = selectedConditions.some((c) => c.toLowerCase().includes("ckd") || c.toLowerCase().includes("kidney"));
    const hasHighCholesterol = selectedConditions.some((c) => c.toLowerCase().includes("cholesterol"));

    let proteinPerKg = 1.3;
    if (hasCkd) proteinPerKg = 0.8;
    else if (healthGoal === "MUSCLE_BUILD") proteinPerKg = 2.0;
    else if (hasPcos || healthGoal === "FAT_LOSS") proteinPerKg = 1.6;
    const targetProteinG = Math.round(w * proteinPerKg);
    const proteinCalories = targetProteinG * 4;
    const proteinPercent = Math.round((proteinCalories / targetCalories) * 100);

    let fatPercent = 25;
    if (hasHighCholesterol) fatPercent = 22;
    else if (hasPcos) fatPercent = 30;
    const fatCalories = targetCalories * (fatPercent / 100);
    const targetFatG = Math.round(fatCalories / 9);

    const carbCalories = Math.max(200, targetCalories - proteinCalories - fatCalories);
    const targetCarbsG = Math.round(carbCalories / 4);
    const carbPercent = Math.round((carbCalories / targetCalories) * 100);

    let targetFiberG = 28;
    if (hasDiabetes || hasHighCholesterol) targetFiberG = 38;
    else if (hasPcos) targetFiberG = 32;

    const targetWaterMl = Math.round((w * 35 + (activityLevel === "VERY_ACTIVE" || activityLevel === "EXTRA_ACTIVE" || activityLevel === "EXTREMELY_ACTIVE" ? 600 : 300)) / 100) * 100;
    const targetWaterL = (targetWaterMl / 1000).toFixed(1);

    const hasVitD = selectedDeficiencies.some((d) => d.toLowerCase().includes("vitamin d"));
    const hasB12 = selectedDeficiencies.some((d) => d.toLowerCase().includes("b12"));
    const hasIron = selectedDeficiencies.some((d) => d.toLowerCase().includes("iron") || d.toLowerCase().includes("ferritin"));

    const micronutrients = [
      { name: "Vitamin D3", target: hasVitD ? "2,000 – 4,000 IU / day" : "1,000 IU / day", status: hasVitD ? "DEFICIENCY PROTOCOL" : "MAINTENANCE", clinicalNote: hasVitD ? "Therapeutic repletion protocol. Prioritize fortified dairy/plant milks, egg yolks, UV mushrooms, and morning sunlight." : "General immune and bone mineral homeostasis." },
      { name: "Vitamin B12", target: hasB12 ? "500 – 1,000 mcg / day" : "2.4 mcg / day", status: hasB12 ? "DEFICIENCY PROTOCOL" : "OPTIMAL", clinicalNote: hasB12 ? "Neurological & red cell synthesis restoration. Emphasize fortified nutritional yeast, dairy, legumes, and sublingual support." : "Standard cellular methylation requirement." },
      { name: "Iron & Ferritin", target: hasIron ? "27 mg / day" : (gender === "FEMALE" ? "18 mg / day" : "10 mg / day"), status: hasIron ? "ANEMIA SUPPORT" : "NORMAL", clinicalNote: hasIron ? "Enhance non-heme iron absorption by pairing with Vitamin C (citrus, bell peppers). Avoid tea/coffee within 90 minutes of meals." : "Oxygen transport and metabolic enzyme cofactor." },
      { name: "Calcium", target: "1,000 – 1,200 mg / day", status: "TARGET", clinicalNote: "Essential for bone density, neuromuscular transmission, and cardiac muscle contraction." },
      { name: "Sodium Threshold", target: hasHypertension ? "< 1,500 mg / day" : "< 2,000 mg / day", status: hasHypertension ? "RESTRICTED (DASH)" : "STANDARD", clinicalNote: hasHypertension ? "Strict DASH restriction to manage vascular resistance and maintain physiological blood pressure." : "Electrolyte and fluid balance ceiling." },
      { name: "Potassium", target: hasHypertension ? "3,500 – 4,700 mg / day" : "2,600 – 3,400 mg / day", status: hasHypertension ? "ELEVATED" : "STANDARD", clinicalNote: hasHypertension ? "Counterbalances sodium and relaxes arterial wall tension (avocados, leafy greens, bananas, sweet potatoes)." : "Intracellular electrolyte balance." }
    ];

    return { bmi, bmiCategory, bmr, tdee, targetCalories, targetProteinG, proteinPercent, targetCarbsG, carbPercent, targetFatG, fatPercent, targetFiberG, targetWaterMl, targetWaterL, micronutrients, hasDiabetes, hasHighCholesterol };
  }, [age, gender, heightCm, weightKg, activityLevel, healthGoal, selectedConditions, selectedDeficiencies]);

  const handleApplyTargetsToProfile = async () => {
    if (!hasBodyInputs) return;
    try {
      setApplyingTargets(true);
      setApplySuccessMsg("");
      const payload = {
        ...(profileData || {}),
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        activityLevel,
        targetDailyCalories: Number(calculationResults.targetCalories),
        targetDailyWaterMl: Number(calculationResults.targetWaterMl),
        nutritionalRequirements: `Calculated Targets: ${calculationResults.targetCalories} kcal (Protein: ${calculationResults.targetProteinG}g, Carbs: ${calculationResults.targetCarbsG}g, Fat: ${calculationResults.targetFatG}g, Fiber: ${calculationResults.targetFiberG}g, Water: ${calculationResults.targetWaterL}L)`
      };
      await api.put("/patients/profile", payload);
      setApplySuccessMsg(`Successfully updated your daily nutritional targets to ${calculationResults.targetCalories} kcal & ${calculationResults.targetWaterL}L water!`);
      loadAllData();
    } catch (err) {
      console.error("Failed to apply targets", err);
      setActionError(err.response?.data?.message || "Failed to update daily targets in your profile.");
    } finally {
      setApplyingTargets(false);
    }
  };

  const handleCalculateSingle = async (e) => {
    if (e) e.preventDefault();
    if (!foodQuery.trim() || !calcQuantity) return;
    try {
      setCalculating(true);
      setCalcError("");
      const res = await api.post("/food/calculate", {
        foodName: foodQuery.trim(),
        quantity: parseFloat(calcQuantity),
        unit: calcUnit
      });
      setCalcResult(res.data?.data || res.data);
    } catch (err) {
      console.error("Calculation failed", err);
      setCalcError(err.response?.data?.message || "Failed to calculate nutrient values. Please check food name.");
    } finally {
      setCalculating(false);
    }
  };

  const handleAddCalculatedToMeal = (onAdded) => {
    if (!calcResult) return;
    const newIngredient = {
      id: Date.now(),
      foodName: calcResult.foodName,
      quantity: calcResult.quantity,
      unit: calcResult.unit,
      grams: calcResult.calculatedGrams || 100,
      calories: calcResult.calories ?? null,
      proteinG: calcResult.proteinG ?? null,
      carbsG: calcResult.carbsG ?? null,
      fatG: calcResult.fatG ?? null
    };
    setIngredients((prev) => [...prev, newIngredient]);
    if (onAdded) onAdded();
  };

  const removeIngredient = (id) => {
    setIngredients((prev) => prev.filter((it) => it.id !== id));
  };

  const handleSaveMealToDiary = async () => {
    setActionError("");
    if (ingredients.length === 0) {
      setActionError("Please add at least one ingredient to your meal.");
      return;
    }
    try {
      setSavingMeal(true);
      setSaveSuccessMsg("");
      const payload = {
        mealType,
        mealName: mealName.trim() || "Custom Assembled Meal",
        logDate: mealDate,
        notes: mealNotes.trim() || "Assembled via Food Nutrition Calculator",
        ingredients: ingredients.map((it) => ({
          foodName: it.foodName,
          quantityG: it.grams || (it.quantity * 10),
          servingDescription: `${it.quantity} ${it.unit}`,
          calories: it.calories,
          proteinG: it.proteinG,
          carbsG: it.carbsG,
          fatG: it.fatG
        }))
      };
      await api.post("/food-logs/meal-builder", payload);
      setSaveSuccessMsg(`Success! "${payload.mealName}" has been logged to your food diary for ${mealDate}.`);
    } catch (err) {
      console.error("Failed to save custom meal", err);
      setActionError(err.response?.data?.message || "Failed to log meal to food diary.");
    } finally {
      setSavingMeal(false);
    }
  };

  const toggleCondition = (cond) => {
    setSelectedConditions((prev) => (prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond]));
  };

  const toggleDeficiency = (def) => {
    setSelectedDeficiencies((prev) => (prev.includes(def) ? prev.filter((d) => d !== def) : [...prev, def]));
  };

  return {
    reqs, activePlan, loading, error, actionError, setActionError, loadAllData,
    generatingPlan, planMode, setPlanMode, showPlanModal, setShowPlanModal, planSuccessMsg, handleGeneratePlan,
    actuals, macronutrientsList, vitaminsList, mineralsList, macroSummary, validationSummary,
    age, setAge, gender, setGender, heightCm, setHeightCm, weightKg, setWeightKg,
    activityLevel, setActivityLevel, healthGoal, setHealthGoal,
    selectedConditions, toggleCondition, selectedDeficiencies, toggleDeficiency,
    hasBodyInputs, calculationResults, applyingTargets, applySuccessMsg, handleApplyTargetsToProfile,
    foodQuery, setFoodQuery, calcQuantity, setCalcQuantity, calcUnit, setCalcUnit,
    calculating, calcResult, calcError, handleCalculateSingle, handleAddCalculatedToMeal,
    mealName, setMealName, mealType, setMealType, mealDate, setMealDate, mealNotes, setMealNotes,
    ingredients, removeIngredient, savingMeal, saveSuccessMsg, handleSaveMealToDiary,
    analysis
  };
}
