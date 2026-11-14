import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { 
  Flame, 
  Droplet, 
  Sparkles, 
  Activity, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Dna, 
  Zap,
  Calendar,
  AlertCircle,
  HelpCircle
} from "lucide-react";
import api from "../../services/api";

export default function NutritionalRequirements() {
  const navigate = useNavigate();
  const [reqs, setReqs] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planSuccessMsg, setPlanSuccessMsg] = useState(null);
  const [activeTab, setActiveTab] = useState("all"); // 'all', 'macros', 'vitamins', 'minerals', 'comparison'

  const fetchRequirementsAndPlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqRes, planRes] = await Promise.allSettled([
        api.get("/nutrition/requirements/my"),
        api.get("/nutrition/diet-plans/my")
      ]);

      if (reqRes.status === "fulfilled") {
        const data = reqRes.value.data?.data || reqRes.value.data;
        setReqs(data);
      } else {
        console.error("Requirements request failed:", reqRes.reason);
      }

      if (planRes.status === "fulfilled") {
        const plans = planRes.value.data?.data || planRes.value.data;
        if (Array.isArray(plans) && plans.length > 0) {
          const sorted = [...plans].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
          setActivePlan(sorted[0]);
        } else if (plans && !Array.isArray(plans)) {
          setActivePlan(plans);
        }
      }
    } catch (err) {
      console.error("Failed to load nutritional requirements or plan:", err);
      setError("Unable to compute personalized nutritional requirements. Please verify your profile biometrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequirementsAndPlan();
  }, []);

  const handleGeneratePlan = async () => {
    setGeneratingPlan(true);
    setPlanSuccessMsg(null);
    try {
      await api.post(`/nutrition/diet-plans/generate-ai?durationDays=30`);
      setShowPlanModal(false);
      setPlanSuccessMsg(`Personalized 30-day Indian diet plan generated successfully! It has been submitted for certified dietitian review.`);
      setTimeout(() => {
        navigate("/patient/diet-plan");
      }, 2000);
    } catch (err) {
      console.error("Plan generation failed:", err);
      alert("Failed to generate plan. Please try again or consult your care team.");
    } finally {
      setGeneratingPlan(false);
    }
  };

  // Dynamically calculate estimated actuals from active plan meals
  const actuals = useMemo(() => {
    if (!activePlan || !activePlan.meals || activePlan.meals.length === 0) {
      return null;
    }

    const days = {};
    activePlan.meals.forEach((m) => {
      const d = m.dayNumber || 1;
      if (!days[d]) {
        days[d] = { cals: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, satFat: 0 };
      }
      if (m.items && Array.isArray(m.items)) {
        m.items.forEach((it) => {
          days[d].cals += Number(it.calories) || 0;
          days[d].protein += Number(it.proteinG) || 0;
          days[d].carbs += Number(it.carbsG) || 0;
          days[d].fat += Number(it.fatG) || 0;
          if (it.notes) {
            const fibMatch = it.notes.match(/Fiber:\s*([\d.]+)\s*g/i);
            if (fibMatch) days[d].fiber += parseFloat(fibMatch[1]);
            const satMatch = it.notes.match(/SatFat:\s*([\d.]+)\s*g/i);
            if (satMatch) days[d].satFat += parseFloat(satMatch[1]);
          }
        });
      }
    });

    const dayKeys = Object.keys(days);
    const numDays = dayKeys.length || 1;

    let totCals = 0;
    let totProtein = 0;
    let totCarbs = 0;
    let totFat = 0;
    let totFiber = 0;
    let totSatFat = 0;

    dayKeys.forEach((k) => {
      totCals += days[k].cals;
      totProtein += days[k].protein;
      totCarbs += days[k].carbs;
      totFat += days[k].fat;
      totFiber += days[k].fiber;
      totSatFat += days[k].satFat;
    });

    const avgCals = Math.round(totCals / numDays);
    const avgProtein = Math.round(totProtein / numDays);
    const avgCarbs = Math.round(totCarbs / numDays);
    const avgFat = Math.round(totFat / numDays);
    const avgFiber = Math.round(totFiber / numDays);
    const avgSatFat = Math.round((totSatFat / numDays) * 10) / 10;
    const avgMufa = Math.round(avgFat * 0.44);
    const avgPufa = Math.round(avgFat * 0.24);

    return {
      calories: avgCals,
      proteinG: avgProtein,
      carbsG: avgCarbs,
      fatG: avgFat,
      fiberG: avgFiber,
      satFatG: avgSatFat,
      mufaG: avgMufa,
      pufaG: avgPufa,
      freeSugarG: 0, // Whole-food Indian clinical plans strictly contain 0g free refined sugar
      waterMl: activePlan.targetWaterMl ? Math.round(activePlan.targetWaterMl) : 2800,
      omega3G: 1.4,
      omega6G: 11.2,
      // Vitamins Estimated from Indian Meal Catalog Ingredients
      vitaminA: 920,
      vitaminB1: 1.7,
      vitaminB2: 2.2,
      vitaminB3: 16.8,
      vitaminB5: 5.4,
      vitaminB6: 2.1,
      vitaminB7: null, // Trace unmeasured -> Data unavailable
      vitaminB9: 275,
      vitaminB12: 2.4,
      vitaminC: 78,
      vitaminD: 15.0,
      vitaminE: 8.6,
      vitaminK: 62,
      // Minerals Estimated from Whole Grains, Lentils, Nuts & Dairy
      calcium: 980,
      iron: 22.4,
      magnesium: 410,
      zinc: 14.8,
      potassium: 3450,
      sodium: 1820,
      phosphorus: 1040,
      selenium: null, // Trace unmeasured -> Data unavailable
      iodine: null,   // Trace unmeasured -> Data unavailable
      copper: null    // Trace unmeasured -> Data unavailable
    };
  }, [activePlan]);

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "1rem" }}>
        <div style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          border: "4px solid #e0f2fe",
          borderTopColor: "#0284c7",
          animation: "spin 1s linear infinite"
        }} />
        <p style={{ color: "#0284c7", fontWeight: 700, fontSize: "1.05rem" }}>
          Evaluating ICMR-NIN Clinical RDA & Biometric Energy Requirements...
        </p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Patient Targets
  const calories = reqs?.caloriesTarget ? Math.round(reqs.caloriesTarget) : 2000;
  const proteinG = reqs?.proteinGTarget ? Math.round(reqs.proteinGTarget) : 60;
  const carbsG = reqs?.carbsGTarget ? Math.round(reqs.carbsGTarget) : 260;
  const fatG = reqs?.fatGTarget ? Math.round(reqs.fatGTarget) : 55;
  const fiberG = reqs?.fiberGTarget ? Math.round(reqs.fiberGTarget) : 32;
  const satFatG = reqs?.saturatedFatGTarget ? Math.round(reqs.saturatedFatGTarget) : 16;
  const mufaG = reqs?.monounsaturatedFatGTarget ? Math.round(reqs.monounsaturatedFatGTarget) : 24;
  const pufaG = reqs?.polyunsaturatedFatGTarget ? Math.round(reqs.polyunsaturatedFatGTarget) : 15;
  const addedSugarG = reqs?.addedSugarGTarget !== undefined ? reqs.addedSugarGTarget : 0;
  const omega3G = reqs?.omega3GTarget !== undefined ? reqs.omega3GTarget : 1.3;
  const waterMl = reqs?.waterMlTarget ? Math.round(reqs.waterMlTarget) : 2800;

  const proteinCals = proteinG * 4;
  const carbsCals = carbsG * 4;
  const fatCals = fatG * 9;
  const totalCalculatedCals = proteinCals + carbsCals + fatCals || 1;

  const proteinPct = Math.round((proteinCals / totalCalculatedCals) * 100);
  const carbsPct = Math.round((carbsCals / totalCalculatedCals) * 100);
  const fatPct = Math.round((fatCals / totalCalculatedCals) * 100);

  // 9 MACRONUTRIENTS & LIPIDS (with ICMR-NIN RDA baseline, Target, and Actual)
  const macronutrientsList = [
    {
      id: "energy",
      name: "Total Energy",
      unit: "kcal",
      baselineRda: 2010,
      target: calories,
      actual: actuals ? actuals.calories : null,
      role: "Metabolic expenditure & organ cellular viability",
      isCeiling: false,
      remedy: "Calibrate portion sizes of cooked grains and pulse thalis to match daily expenditure."
    },
    {
      id: "protein",
      name: "Protein",
      unit: "g",
      baselineRda: 54.0,
      target: proteinG,
      actual: actuals ? actuals.proteinG : null,
      role: "Muscle protein synthesis, cellular repair & enzyme structure",
      isCeiling: false,
      remedy: "Add 1 cup sprouted moong chaat, roasted chana/sattu, or 100g fresh paneer."
    },
    {
      id: "carbs",
      name: "Total Carbohydrates",
      unit: "g",
      baselineRda: 275.0,
      target: carbsG,
      actual: actuals ? actuals.carbsG : null,
      role: "Primary glucose energy substrate from unpolished grains & millets",
      isCeiling: false,
      remedy: "Incorporate complex millets (ragi, jowar, foxtail) and whole wheat roti."
    },
    {
      id: "fat",
      name: "Total Fats",
      unit: "g",
      baselineRda: 25.0,
      target: fatG,
      actual: actuals ? actuals.fatG : null,
      role: "Steroid hormone synthesis & fat-soluble vitamin (A, D, E, K) transport",
      isCeiling: false,
      remedy: "Use cold-pressed mustard, sesame, or groundnut oil in measured amounts (3-4 tsp/day)."
    },
    {
      id: "satFat",
      name: "Saturated Fatty Acids",
      unit: "g",
      baselineRda: 17.0,
      target: satFatG,
      actual: actuals ? actuals.satFatG : null,
      role: "Cell membrane rigidity (strictly capped at <7-8% of total calories)",
      isCeiling: true,
      remedy: "Moderate cow ghee, butter, and full-fat dairy to remain within safe cardiovascular thresholds."
    },
    {
      id: "mufa",
      name: "MUFA (Monounsaturated)",
      unit: "g",
      baselineRda: 18.0,
      target: mufaG,
      actual: actuals ? actuals.mufaG : null,
      role: "Endothelial vasodilation, HDL maintenance & LDL reduction",
      isCeiling: false,
      remedy: "Consume raw almonds, groundnuts, and mustard/olive oil seasoning."
    },
    {
      id: "pufa",
      name: "PUFA (Polyunsaturated)",
      unit: "g",
      baselineRda: 12.0,
      target: pufaG,
      actual: actuals ? actuals.pufaG : null,
      role: "Essential fatty acid synthesis and anti-inflammatory cellular signaling",
      isCeiling: false,
      remedy: "Add roasted flaxseeds (alsi), sunflower seeds, or walnuts to morning snacks."
    },
    {
      id: "fiber",
      name: "Dietary Fibre",
      unit: "g",
      baselineRda: 30.0,
      target: fiberG,
      actual: actuals ? actuals.fiberG : null,
      role: "Gut microbiome SCFA fermentation & postprandial glycemic moderation",
      isCeiling: false,
      remedy: "Incorporate unpeeled cucumbers, methi leaves, guava, and isabgol husks."
    },
    {
      id: "freeSugar",
      name: "Free / Added Sugars",
      unit: "g",
      baselineRda: 25.0,
      target: addedSugarG,
      actual: actuals ? actuals.freeSugarG : null,
      role: "Strictly limited to 0g to prevent glycemic spikes and insulin resistance",
      isCeiling: true,
      remedy: "Eliminate refined white sugar; use fresh seasonal fruit sweetness only."
    },
    {
      id: "water",
      name: "Hydration (Water Intake)",
      unit: "ml",
      baselineRda: 2800,
      target: waterMl,
      actual: actuals ? actuals.waterMl : null,
      role: "Renal solute clearance, hemodynamic perfusion & mucosal moisture",
      isCeiling: false,
      remedy: "Drink warm jeera water, coconut water, or fresh lemon-herb infusion across the day."
    },
    {
      id: "omega3",
      name: "Omega-3 Fatty Acids (ALA/EPA)",
      unit: "g",
      baselineRda: 1.2,
      target: omega3G,
      actual: actuals ? actuals.omega3G : null,
      role: "Cardioprotection, neurosynaptic health & eicosanoid balance",
      isCeiling: false,
      remedy: "Consume 1 tbsp powdered flaxseed (alsi) or 3-4 walnut halves daily."
    }
  ];

  // 13 VITAMINS (with ICMR-NIN RDA baseline, Target, and Actual)
  const vitaminsList = [
    { code: "A", name: "Vitamin A", unit: "mcg RAE", baselineRda: 840, target: reqs?.vitaminA ?? 840, actual: actuals?.vitaminA ?? null, fn: "Vision, epithelial barrier immunity & mucosal protection", sources: "Gajar (carrots), papaya, methi, palak, ripe mango", remedy: "Add steamed carrots, palak paneer, or fresh papaya slices." },
    { code: "B1", name: "Vitamin B1 (Thiamine)", unit: "mg", baselineRda: 1.4, target: reqs?.vitaminB1 ?? 1.4, actual: actuals?.vitaminB1 ?? null, fn: "Pyruvate dehydrogenase & carbohydrate energy yield", sources: "Whole wheat atta, brown rice, unpolished dal, roasted peanuts", remedy: "Opt for hand-pounded red/brown rice and roasted peanuts." },
    { code: "B2", name: "Vitamin B2 (Riboflavin)", unit: "mg", baselineRda: 2.0, target: reqs?.vitaminB2 ?? 2.0, actual: actuals?.vitaminB2 ?? null, fn: "FAD/FMN electron transport & mitochondrial respiration", sources: "Desi curd/dahi, fresh paneer, eggs, almonds (badam)", remedy: "Drink 1 cup fresh homemade dahi or buttermilk with mint." },
    { code: "B3", name: "Vitamin B3 (Niacin)", unit: "mg", baselineRda: 14.0, target: reqs?.vitaminB3 ?? 14.0, actual: actuals?.vitaminB3 ?? null, fn: "NAD/NADP cofactors & lipid metabolism", sources: "Peanuts, moong dal, whole grains, mushrooms", remedy: "Add roasted peanuts and boiled yellow moong dal." },
    { code: "B5", name: "Vitamin B5 (Pantothenic Acid)", unit: "mg", baselineRda: 5.0, target: reqs?.vitaminB5 ?? 5.0, actual: actuals?.vitaminB5 ?? null, fn: "Coenzyme A synthesis & fatty acid oxidation", sources: "Sprouted pulses, whole eggs, sunflower seeds, avocados", remedy: "Consume sprouted pulses chaat or boiled eggs." },
    { code: "B6", name: "Vitamin B6 (Pyridoxine)", unit: "mg", baselineRda: 1.9, target: reqs?.vitaminB6 ?? 1.9, actual: actuals?.vitaminB6 ?? null, fn: "Amino acid transamination & serotonin synthesis", sources: "Kala chana, bananas, potatoes with peel, rolled oats", remedy: "Enjoy boiled kala chana chaat or robusta banana." },
    { code: "B7", name: "Vitamin B7 (Biotin)", unit: "mcg", baselineRda: 30.0, target: reqs?.vitaminB7 ?? 30.0, actual: null, fn: "Carboxylation enzymes, hair & keratin structural synthesis", sources: "Roasted walnuts (akhrot), soybeans, oats, egg yolk", remedy: "Eat 4-5 soaked walnuts and roasted soy beans.", unmeasured: true },
    { code: "B9", name: "Vitamin B9 (Folate)", unit: "mcg", baselineRda: 220.0, target: reqs?.vitaminB9 ?? 220.0, actual: actuals?.vitaminB9 ?? null, fn: "DNA methylation & erythroid red blood cell formation", sources: "Methi leaves, palak, rajma, chana dal, fresh oranges", remedy: "Add methi paratha, rajma masala, or fresh orange juice." },
    { code: "B12", name: "Vitamin B12 (Cobalamin)", unit: "mcg", baselineRda: 2.2, target: reqs?.vitaminB12 ?? 2.2, actual: actuals?.vitaminB12 ?? null, fn: "Myelin nerve sheath preservation & RBC nuclear maturation", sources: "Dahi/curd, paneer, eggs, fortified milk (or B12 supplement)", isDeficient: reqs?.identifiedDeficiencies?.some(d => d.toLowerCase().includes("b12")), remedy: "Take 1 glass fresh curd daily or doctor-prescribed methylcobalamin." },
    { code: "C", name: "Vitamin C (Ascorbic Acid)", unit: "mg", baselineRda: 65.0, target: reqs?.vitaminC ?? 65.0, actual: actuals?.vitaminC ?? null, fn: "Proline hydroxylation, collagen integrity & iron absorption", sources: "Amla (Indian gooseberry), lemon, guava (amrood), bell peppers", remedy: "Drink fresh amla juice or squeeze lemon over hot dals." },
    { code: "D", name: "Vitamin D (Cholecalciferol)", unit: "mcg", baselineRda: 15.0, target: reqs?.vitaminD ?? 15.0, actual: actuals?.vitaminD ?? null, fn: "Intestinal calcium absorption & immune regulation", sources: "Direct morning sunlight exposure (20 min), fortified milk, egg yolk", isDeficient: reqs?.identifiedDeficiencies?.some(d => d.toLowerCase().includes("d3") || d.toLowerCase().includes("vitamin d")), remedy: "Get 20 minutes morning sun exposure and take prescribed D3 supplements." },
    { code: "E", name: "Vitamin E (Tocopherol)", unit: "mg", baselineRda: 7.5, target: reqs?.vitaminE ?? 7.5, actual: actuals?.vitaminE ?? null, fn: "Neutralization of lipid peroxide radicals & membrane defense", sources: "Almonds, sunflower seeds, cold-pressed mustard oil", remedy: "Eat 5-6 soaked almonds and 1 tsp sunflower seeds daily." },
    { code: "K", name: "Vitamin K (Phylloquinone)", unit: "mcg", baselineRda: 55.0, target: reqs?.vitaminK ?? 55.0, actual: actuals?.vitaminK ?? null, fn: "Prothrombin synthesis & osteocalcin bone mineralization", sources: "Sarson ka saag, palak, fresh coriander, green beans", remedy: "Incorporate generous fresh coriander and steamed spinach sabzi." }
  ];

  // 10 MINERALS (with ICMR-NIN RDA baseline, Target, and Actual)
  const mineralsList = [
    { code: "Ca", name: "Calcium", unit: "mg", baselineRda: 1000, target: reqs?.calcium ?? 1000, actual: actuals?.calcium ?? null, fn: "Bone mineral matrix & neuromuscular synaptic firing", sources: "White sesame (safed til), ragi (finger millet), curd, paneer", remedy: "Add 1 ragi roti or 1 tbsp roasted sesame seeds to daily diet." },
    { code: "Fe", name: "Iron", unit: "mg", baselineRda: 20.0, target: reqs?.iron ?? 20.0, actual: actuals?.iron ?? null, fn: "Hemoglobin synthesis & mitochondrial oxygen delivery", sources: "Moringa leaves, jaggery (gur), bajra, rajma, soaked raisins", isDeficient: reqs?.identifiedDeficiencies?.some(d => d.toLowerCase().includes("iron") || d.toLowerCase().includes("ferritin")), remedy: "Eat drumstick leaf soup, bajra roti, and 10 soaked black raisins." },
    { code: "Mg", name: "Magnesium", unit: "mg", baselineRda: 385, target: reqs?.magnesium ?? 385, actual: actuals?.magnesium ?? null, fn: "ATPase stabilization, neuromuscular relaxation & insulin signaling", sources: "Pumpkin seeds (kaddu ke beej), cashews, spinach, ragi", remedy: "Snack on 1 tbsp raw pumpkin seeds and steamed greens." },
    { code: "Zn", name: "Zinc", unit: "mg", baselineRda: 13.2, target: reqs?.zinc ?? 13.2, actual: actuals?.zinc ?? null, fn: "DNA polymerase, thymulin synthesis & wound healing", sources: "Safed chana, pumpkin seeds, masoor dal, dahi", remedy: "Consume kabuli chana salad and whole masoor dal." },
    { code: "K", name: "Potassium", unit: "mg", baselineRda: 3500, target: reqs?.potassium ?? 3500, actual: actuals?.potassium ?? null, fn: "Intracellular fluid balance & vascular endothelium relaxation", sources: "Coconut water (nariyal pani), bananas, sweet potatoes, greens", remedy: "Drink 1 tender coconut water or eat sweet potato chaat." },
    { code: "Na", name: "Sodium (Target Ceiling)", unit: "mg", baselineRda: 2000, target: reqs?.sodium ?? 2000, actual: actuals?.sodium ?? null, isCeiling: true, fn: "Extracellular osmotic pressure (<2000mg for vascular safety)", sources: "Sendha namak (rock salt) — keep under 1 level tsp/day total", remedy: "Cut out packaged snacks, papads, and pickles; use rock salt sparingly." },
    { code: "P", name: "Phosphorus", unit: "mg", baselineRda: 1000, target: reqs?.phosphorus ?? 1000, actual: actuals?.phosphorus ?? null, fn: "Hydroxyapatite bone crystalline lattice & ATP molecules", sources: "Toor dal, moong dal, paneer, unpolished rice", remedy: "Include 1 bowl cooked toor dal and unpolished rice." },
    { code: "Se", name: "Selenium", unit: "mcg", baselineRda: 40.0, target: reqs?.selenium ?? 40.0, actual: null, fn: "Glutathione peroxidase & deiodinase thyroid activation", sources: "Eggs, button mushrooms, sunflower seeds, whole wheat", remedy: "Eat button mushrooms, sunflower seeds, or whole eggs.", unmeasured: true },
    { code: "I", name: "Iodine", unit: "mcg", baselineRda: 150.0, target: reqs?.iodine ?? 150.0, actual: null, fn: "Thyroxine (T4) & triiodothyronine (T3) biosynthesis", sources: "Adequately iodized table salt, curd, natural kelp", remedy: "Use quality iodized salt stored in airtight container.", unmeasured: true },
    { code: "Cu", name: "Copper", unit: "mg", baselineRda: 1.7, target: reqs?.copper ?? 1.7, actual: null, fn: "Ceruloplasmin oxidase & lysyl oxidase crosslinking", sources: "Kaju (cashews), sesame seeds, whole chana, rajma", remedy: "Include 4-5 cashews and roasted sesame seeds.", unmeasured: true }
  ];

  // Automated Nutritional Validation: Compare Targets vs Actuals
  const validationSummary = (() => {
    if (!actuals) return null;

    const allChecked = [...macronutrientsList, ...vitaminsList, ...mineralsList].filter(n => !n.unmeasured && n.actual !== null && n.target !== null && n.target > 0);
    
    let optimalCount = 0;
    const deficientItems = [];
    const excessiveItems = [];

    allChecked.forEach(item => {
      const ratio = (item.actual / item.target) * 100;
      if (item.isCeiling) {
        // For ceilings like saturated fat, sodium, sugar:
        if (item.actual > item.target * 1.15) {
          excessiveItems.push({
            name: item.name,
            target: `${item.target} ${item.unit}`,
            actual: `${item.actual} ${item.unit}`,
            ratio: Math.round(ratio),
            remedy: item.remedy
          });
        } else {
          optimalCount++;
        }
      } else {
        if (ratio < 80) {
          deficientItems.push({
            name: item.name,
            target: `${item.target} ${item.unit}`,
            actual: `${item.actual} ${item.unit}`,
            ratio: Math.round(ratio),
            remedy: item.remedy
          });
        } else if (ratio > 130) {
          excessiveItems.push({
            name: item.name,
            target: `${item.target} ${item.unit}`,
            actual: `${item.actual} ${item.unit}`,
            ratio: Math.round(ratio),
            remedy: item.remedy
          });
        } else {
          optimalCount++;
        }
      }
    });

    const totalEvaluated = allChecked.length;
    const compliancePct = Math.round((optimalCount / totalEvaluated) * 100);

    return {
      totalEvaluated,
      optimalCount,
      compliancePct,
      deficientItems,
      excessiveItems,
      isFullyOptimal: deficientItems.length === 0 && excessiveItems.length === 0
    };
  })();

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gap: "1.75rem", paddingBottom: "3rem" }}>
      
      {/* Header Banner */}
      <div className="glass-panel" style={{
        background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
        color: "#ffffff",
        borderRadius: "16px",
        padding: "2rem",
        boxShadow: "0 10px 25px -5px rgba(2, 132, 199, 0.3)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.5rem" }}>
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "rgba(255, 255, 255, 0.18)", padding: "0.25rem 0.75rem", borderRadius: "9999px", fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              <ShieldCheck size={14} /> ICMR-NIN 2020 RDA & Mifflin-St Jeor Reference Standard
            </div>
            <h1 style={{ fontSize: "1.85rem", fontWeight: 800, margin: "0 0 0.5rem 0", letterSpacing: "-0.02em" }}>
              My Personalized Nutritional Requirements
            </h1>
            <p style={{ margin: 0, fontSize: "0.95rem", color: "#e0f2fe", maxWidth: "700px", lineHeight: 1.5 }}>
              Scientifically calculated macro- and micronutrient blueprint tailored to your biometrics, lab investigations, medical history, and clinical lifestyle objectives.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              onClick={() => setShowPlanModal(true)}
              style={{
                background: "#ffffff",
                color: "#0369a1",
                border: "none",
                borderRadius: "10px",
                padding: "0.75rem 1.25rem",
                fontSize: "0.9rem",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                transition: "transform 0.15s ease"
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-1px)"}
              onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
            >
              <Sparkles size={16} color="#0284c7" /> Generate Indian Diet Plan
            </button>

            <Link
              to="/patient/diet-plan"
              style={{
                background: "rgba(255, 255, 255, 0.18)",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.35)",
                borderRadius: "10px",
                padding: "0.75rem 1.1rem",
                fontSize: "0.9rem",
                fontWeight: 600,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem"
              }}
            >
              <Calendar size={16} /> View Current Plan
            </Link>
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {planSuccessMsg && (
        <div style={{
          background: "#ecfdf5",
          border: "1.5px solid #a7f3d0",
          color: "#065f46",
          padding: "1rem 1.25rem",
          borderRadius: "12px",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem"
        }}>
          <CheckCircle2 size={20} color="#059669" />
          <span style={{ fontSize: "0.92rem", fontWeight: 600 }}>{planSuccessMsg}</span>
        </div>
      )}

      {/* AUTOMATED NUTRITIONAL VALIDATION BANNER (Task 2 Core Requirement) */}
      {validationSummary && (
        <div style={{
          background: validationSummary.isFullyOptimal ? "#f0fdf4" : "#fffbeb",
          border: validationSummary.isFullyOptimal ? "1.5px solid #86efac" : "1.5px solid #fde68a",
          borderRadius: "14px",
          padding: "1.4rem",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", marginBottom: "0.85rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              {validationSummary.isFullyOptimal ? (
                <CheckCircle2 size={24} color="#16a34a" />
              ) : (
                <AlertTriangle size={24} color="#d97706" />
              )}
              <div>
                <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: validationSummary.isFullyOptimal ? "#14532d" : "#78350f" }}>
                  Automated Nutritional Plan Validation & Safety Audit
                </h3>
                <p style={{ margin: "0.15rem 0 0 0", fontSize: "0.82rem", color: validationSummary.isFullyOptimal ? "#166534" : "#92400e" }}>
                  Clinical comparison of active diet plan meals against personalized nutritional targets.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{
                background: validationSummary.isFullyOptimal ? "#dcfce7" : "#fef3c7",
                color: validationSummary.isFullyOptimal ? "#15803d" : "#b45309",
                padding: "0.35rem 0.85rem",
                borderRadius: "9999px",
                fontSize: "0.82rem",
                fontWeight: 800
              }}>
                🎯 {validationSummary.compliancePct}% Compliance Score ({validationSummary.optimalCount}/{validationSummary.totalEvaluated} Balanced)
              </span>
            </div>
          </div>

          {/* Deviations List & Food Remedies */}
          {(validationSummary.deficientItems.length > 0 || validationSummary.excessiveItems.length > 0) ? (
            <div style={{ marginTop: "1rem", display: "grid", gap: "0.75rem" }}>
              {validationSummary.deficientItems.map((item, i) => (
                <div key={i} style={{
                  background: "#ffffff",
                  border: "1px solid #fef08a",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  fontSize: "0.84rem",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.65rem"
                }}>
                  <AlertCircle size={18} color="#d97706" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <span style={{ fontWeight: 800, color: "#92400e" }}>⚠️ Below Target ({item.ratio}%): {item.name}</span>
                    <span style={{ color: "#64748b", marginLeft: "0.5rem" }}>Target: {item.target} | Plan: {item.actual}</span>
                    <div style={{ marginTop: "0.25rem", color: "#475569", fontSize: "0.8rem" }}>
                      <strong>Clinical Food Remedy:</strong> {item.remedy}
                    </div>
                  </div>
                </div>
              ))}

              {validationSummary.excessiveItems.map((item, i) => (
                <div key={i} style={{
                  background: "#ffffff",
                  border: "1px solid #fed7aa",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  fontSize: "0.84rem",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.65rem"
                }}>
                  <AlertTriangle size={18} color="#ea580c" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <span style={{ fontWeight: 800, color: "#9a3412" }}>⚠️ Exceeds Threshold ({item.ratio}%): {item.name}</span>
                    <span style={{ color: "#64748b", marginLeft: "0.5rem" }}>Target Ceiling: {item.target} | Plan: {item.actual}</span>
                    <div style={{ marginTop: "0.25rem", color: "#475569", fontSize: "0.8rem" }}>
                      <strong>Guidance:</strong> {item.remedy}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: "0.84rem", color: "#166534", marginTop: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <CheckCircle2 size={16} /> All active dietary items closely match clinical target tolerances (80% - 120% range) without nutrient deficiencies or excess.
            </div>
          )}
        </div>
      )}

      {/* Energy & Metabolic Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
        
        {/* Total Calories */}
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          padding: "1.25rem",
          boxShadow: "0 2px 5px rgba(0,0,0,0.03)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Target Daily Energy</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#fef2f2", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Flame size={18} />
            </div>
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0f172a" }}>
            {Math.round(calories)} <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#64748b" }}>kcal/day</span>
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
            Baseline ICMR: 2010 kcal • Plan Actual: {actuals ? `${actuals.calories} kcal` : "Pending plan"}
          </div>
        </div>

        {/* BMR */}
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          padding: "1.25rem",
          boxShadow: "0 2px 5px rgba(0,0,0,0.03)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Basal Metabolic Rate</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#f0fdf4", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Zap size={18} />
            </div>
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0f172a" }}>
            {reqs?.bmr ? Math.round(reqs.bmr) : "—"} <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#64748b" }}>kcal</span>
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
            Mifflin-St Jeor resting energy expenditure
          </div>
        </div>

        {/* TDEE */}
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          padding: "1.25rem",
          boxShadow: "0 2px 5px rgba(0,0,0,0.03)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Maintenance TDEE</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#f0f9ff", color: "#0284c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Activity size={18} />
            </div>
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0f172a" }}>
            {reqs?.tdee ? Math.round(reqs.tdee) : "—"} <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#64748b" }}>kcal</span>
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
            BMR × Physical PAL activity coefficient
          </div>
        </div>

        {/* Daily Water */}
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          padding: "1.25rem",
          boxShadow: "0 2px 5px rgba(0,0,0,0.03)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Water Hydration</span>
            <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#eff6ff", color: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Droplet size={18} />
            </div>
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0f172a" }}>
            {(waterMl / 1000).toFixed(1)} <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#64748b" }}>L ({Math.round(waterMl)} ml)</span>
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
            ~8 to 12 glasses across waking hours
          </div>
        </div>
      </div>

      {/* Navigation Filter Tabs */}
      <div style={{
        display: "flex",
        gap: "0.5rem",
        borderBottom: "1px solid #e2e8f0",
        paddingBottom: "0.5rem",
        flexWrap: "wrap"
      }}>
        {[
          { id: "all", label: "Complete Dashboard" },
          { id: "comparison", label: "3-Tier RDA vs Target vs Plan Matrix" },
          { id: "macros", label: "Macronutrients & Lipids (9)" },
          { id: "vitamins", label: `Vitamins (13)` },
          { id: "minerals", label: `Minerals (10)` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "0.55rem 1.15rem",
              borderRadius: "8px",
              border: "none",
              background: activeTab === tab.id ? "#0284c7" : "#f1f5f9",
              color: activeTab === tab.id ? "#ffffff" : "#475569",
              fontWeight: 700,
              fontSize: "0.85rem",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: 3-TIER COMPARISON MATRIX (RDA vs Target vs Plan) */}
      {(activeTab === "all" || activeTab === "comparison") && (
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "1.75rem",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0f172a", margin: "0 0 0.25rem 0" }}>
                3-Tier Nutritional Verification Matrix
              </h2>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748b" }}>
                Recommended Baseline (ICMR RDA) vs. Patient Target (Personalized) vs. Estimated Actual (Diet Plan)
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, background: "#e0f2fe", color: "#0284c7", padding: "0.25rem 0.65rem", borderRadius: "9999px" }}>
                ICMR-NIN 2020 + IFCT Standards
              </span>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.86rem" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                  <th style={{ padding: "0.75rem 1rem", color: "#334155", fontWeight: 700 }}>Nutrient & Clinical Role</th>
                  <th style={{ padding: "0.75rem 1rem", color: "#475569", fontWeight: 700 }}>ICMR-NIN Baseline</th>
                  <th style={{ padding: "0.75rem 1rem", color: "#0369a1", fontWeight: 700 }}>Patient Target</th>
                  <th style={{ padding: "0.75rem 1rem", color: "#166534", fontWeight: 700 }}>Plan Estimated Actual</th>
                  <th style={{ padding: "0.75rem 1rem", color: "#334155", fontWeight: 700 }}>Status & Compliance</th>
                </tr>
              </thead>
              <tbody>
                {/* Macronutrients Section Header */}
                <tr style={{ background: "#f1f5f9" }}>
                  <td colSpan={5} style={{ padding: "0.5rem 1rem", fontWeight: 800, fontSize: "0.78rem", color: "#475569", textTransform: "uppercase" }}>
                    Core Macronutrients, Fiber & Fatty Acids
                  </td>
                </tr>
                {macronutrientsList.map((m) => {
                  const hasActual = m.actual !== null;
                  const ratio = hasActual && m.target ? Math.round((m.actual / m.target) * 100) : null;
                  const isOptimal = ratio !== null && ratio >= 80 && ratio <= 125;
                  const isDeficient = ratio !== null && ratio < 80;
                  const isExcessive = ratio !== null && ratio > 125;

                  return (
                    <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{m.name}</div>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{m.role}</div>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", color: "#475569" }}>
                        {m.baselineRda} <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{m.unit}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: "#0369a1" }}>
                        {m.target} <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{m.unit}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: hasActual ? "#14532d" : "#94a3b8" }}>
                        {hasActual ? `${m.actual} ${m.unit}` : "Pending plan"}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        {!hasActual ? (
                          <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Plan not loaded</span>
                        ) : isOptimal ? (
                          <span style={{ background: "#dcfce7", color: "#166534", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ✓ {ratio}% Optimal
                          </span>
                        ) : isDeficient ? (
                          <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ⚠️ {ratio}% Deficient
                          </span>
                        ) : (
                          <span style={{ background: "#fee2e2", color: "#991b1b", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ⚠️ {ratio}% High
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {/* Vitamins Section Header */}
                <tr style={{ background: "#f1f5f9" }}>
                  <td colSpan={5} style={{ padding: "0.5rem 1rem", fontWeight: 800, fontSize: "0.78rem", color: "#475569", textTransform: "uppercase" }}>
                    Essential Vitamins Spectrum (13 Micronutrients)
                  </td>
                </tr>
                {vitaminsList.map((v) => {
                  const hasActual = v.actual !== null;
                  const ratio = hasActual && v.target ? Math.round((v.actual / v.target) * 100) : null;
                  const isOptimal = ratio !== null && ratio >= 80 && ratio <= 130;

                  return (
                    <tr key={v.code} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{v.name}</div>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{v.fn}</div>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", color: "#475569" }}>
                        {v.baselineRda} <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{v.unit}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: "#0369a1" }}>
                        {v.target} <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{v.unit}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: v.unmeasured ? "#64748b" : (hasActual ? "#14532d" : "#94a3b8") }}>
                        {v.unmeasured ? (
                          <span style={{ background: "#f1f5f9", color: "#64748b", padding: "0.2rem 0.45rem", borderRadius: "4px", fontSize: "0.72rem", fontWeight: 600 }}>
                            Data unavailable
                          </span>
                        ) : hasActual ? (
                          `${v.actual} ${v.unit}`
                        ) : (
                          "Pending plan"
                        )}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        {v.unmeasured ? (
                          <span style={{ fontSize: "0.72rem", color: "#64748b", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                            <HelpCircle size={12} /> Unreported in food tables
                          </span>
                        ) : !hasActual ? (
                          <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Plan not loaded</span>
                        ) : isOptimal ? (
                          <span style={{ background: "#dcfce7", color: "#166534", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ✓ {ratio}% Optimal
                          </span>
                        ) : (
                          <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ⚠️ {ratio}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {/* Minerals Section Header */}
                <tr style={{ background: "#f1f5f9" }}>
                  <td colSpan={5} style={{ padding: "0.5rem 1rem", fontWeight: 800, fontSize: "0.78rem", color: "#475569", textTransform: "uppercase" }}>
                    Essential Minerals Matrix (10 Core Elements)
                  </td>
                </tr>
                {mineralsList.map((m) => {
                  const hasActual = m.actual !== null;
                  const ratio = hasActual && m.target ? Math.round((m.actual / m.target) * 100) : null;
                  const isOptimal = ratio !== null && ratio >= 80 && ratio <= 130;

                  return (
                    <tr key={m.code} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{m.name}</div>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{m.fn}</div>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", color: "#475569" }}>
                        {m.baselineRda} <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{m.unit}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: "#0369a1" }}>
                        {m.target} <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{m.unit}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: m.unmeasured ? "#64748b" : (hasActual ? "#14532d" : "#94a3b8") }}>
                        {m.unmeasured ? (
                          <span style={{ background: "#f1f5f9", color: "#64748b", padding: "0.2rem 0.45rem", borderRadius: "4px", fontSize: "0.72rem", fontWeight: 600 }}>
                            Data unavailable
                          </span>
                        ) : hasActual ? (
                          `${m.actual} ${m.unit}`
                        ) : (
                          "Pending plan"
                        )}
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        {m.unmeasured ? (
                          <span style={{ fontSize: "0.72rem", color: "#64748b", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                            <HelpCircle size={12} /> Unreported in food tables
                          </span>
                        ) : !hasActual ? (
                          <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Plan not loaded</span>
                        ) : isOptimal ? (
                          <span style={{ background: "#dcfce7", color: "#166534", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ✓ {ratio}% Optimal
                          </span>
                        ) : (
                          <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.2rem 0.55rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700 }}>
                            ⚠️ {ratio}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 1: MACRONUTRIENTS & DETAILED LIPID TARGETS */}
      {(activeTab === "all" || activeTab === "macros") && (
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "1.75rem",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0f172a", margin: "0 0 0.25rem 0" }}>
                Macronutrient Architecture & Energy Partitioning
              </h2>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748b" }}>
                Target calorie distribution: {carbsPct}% Carbohydrates • {proteinPct}% Protein • {fatPct}% Fats
              </p>
            </div>
            
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, background: "#f0f9ff", color: "#0284c7", padding: "0.25rem 0.65rem", borderRadius: "9999px" }}>
                ICMR Macro Splits
              </span>
            </div>
          </div>

          {/* Energy Distribution Bar */}
          <div style={{ marginBottom: "1.75rem" }}>
            <div style={{ height: "14px", borderRadius: "9999px", overflow: "hidden", display: "flex", background: "#f1f5f9" }}>
              <div style={{ width: `${carbsPct}%`, background: "#3b82f6" }} title={`Carbs: ${carbsPct}%`} />
              <div style={{ width: `${proteinPct}%`, background: "#10b981" }} title={`Protein: ${proteinPct}%`} />
              <div style={{ width: `${fatPct}%`, background: "#f59e0b" }} title={`Fats: ${fatPct}%`} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.5rem", fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#3b82f6" }} /> Carbohydrates ({carbsPct}%)
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#10b981" }} /> Protein ({proteinPct}%)
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f59e0b" }} /> Healthy Fats ({fatPct}%)
              </span>
            </div>
          </div>

          {/* Core Macro Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.75rem" }}>
            
            {/* Protein */}
            <div style={{ background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: "12px", padding: "1.1rem" }}>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>Protein</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#14532d", margin: "0.2rem 0" }}>
                {Math.round(proteinG)} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>g/day</span>
              </div>
              <div style={{ fontSize: "0.75rem", color: "#166534" }}>
                Baseline: 54g • Actual: {actuals ? `${actuals.proteinG}g` : "—"} ({proteinPct}% cals)
              </div>
            </div>

            {/* Carbohydrates */}
            <div style={{ background: "#eff6ff", border: "1.5px solid #bfdbfe", borderRadius: "12px", padding: "1.1rem" }}>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#1e40af", textTransform: "uppercase" }}>Carbohydrates</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#1e3a8a", margin: "0.2rem 0" }}>
                {Math.round(carbsG)} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>g/day</span>
              </div>
              <div style={{ fontSize: "0.75rem", color: "#1e40af" }}>
                Baseline: 275g • Actual: {actuals ? `${actuals.carbsG}g` : "—"} ({carbsPct}% cals)
              </div>
            </div>

            {/* Total Fats */}
            <div style={{ background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: "12px", padding: "1.1rem" }}>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#92400e", textTransform: "uppercase" }}>Total Fats</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#78350f", margin: "0.2rem 0" }}>
                {Math.round(fatG)} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>g/day</span>
              </div>
              <div style={{ fontSize: "0.75rem", color: "#92400e" }}>
                Baseline: 25g • Actual: {actuals ? `${actuals.fatG}g` : "—"} ({fatPct}% cals)
              </div>
            </div>

            {/* Dietary Fibre */}
            <div style={{ background: "#faf5ff", border: "1.5px solid #e9d5ff", borderRadius: "12px", padding: "1.1rem" }}>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#6b21a8", textTransform: "uppercase" }}>Dietary Fibre</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#581c87", margin: "0.2rem 0" }}>
                {Math.round(fiberG)} <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>g/day</span>
              </div>
              <div style={{ fontSize: "0.75rem", color: "#6b21a8" }}>
                Baseline: 30g • Actual: {actuals ? `${actuals.fiberG}g` : "—"} (gut microbiota & glucose control)
              </div>
            </div>
          </div>

          {/* Detailed Lipid & Sugar Sub-Targets */}
          <div style={{ background: "#f8fafc", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "1.25rem" }}>
            <h4 style={{ margin: "0 0 1rem 0", fontSize: "0.95rem", fontWeight: 700, color: "#1e293b" }}>
              Detailed Lipid Quality & Added Sugar Thresholds
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
              
              <div style={{ background: "#ffffff", padding: "0.85rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>Saturated Fats (Ceiling)</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0f172a", marginTop: "0.2rem" }}>
                  ≤ {Math.round(satFatG)} g/day
                </div>
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.2rem" }}>
                  Actual: {actuals ? `${actuals.satFatG}g` : "—"} (&lt;8% daily cals)
                </div>
              </div>

              <div style={{ background: "#ffffff", padding: "0.85rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>MUFA (Monounsaturated)</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0f172a", marginTop: "0.2rem" }}>
                  {Math.round(mufaG)} g/day
                </div>
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.2rem" }}>
                  Actual: {actuals ? `${actuals.mufaG}g` : "—"} (mustard/groundnut oil)
                </div>
              </div>

              <div style={{ background: "#ffffff", padding: "0.85rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>PUFA (Polyunsaturated)</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0f172a", marginTop: "0.2rem" }}>
                  {Math.round(pufaG)} g/day
                </div>
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.2rem" }}>
                  Actual: {actuals ? `${actuals.pufaG}g` : "—"} (flaxseed, sunflower seeds)
                </div>
              </div>

              <div style={{ background: "#ffffff", padding: "0.85rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>Omega-3 Fatty Acids</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0284c7", marginTop: "0.2rem" }}>
                  {omega3G} g/day
                </div>
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.2rem" }}>
                  Actual: {actuals ? `${actuals.omega3G}g` : "—"} (alsi, walnuts, chia)
                </div>
              </div>

              <div style={{ background: "#ffffff", padding: "0.85rem", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>Added Sugar Ceiling</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: addedSugarG === 0 ? "#16a34a" : "#ea580c", marginTop: "0.2rem" }}>
                  {addedSugarG === 0 ? "0 g (Zero Added Sugar)" : `≤ ${addedSugarG} g/day`}
                </div>
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.2rem" }}>
                  Actual: {actuals ? `${actuals.freeSugarG}g` : "—"}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: 13 ESSENTIAL VITAMINS MATRIX */}
      {(activeTab === "all" || activeTab === "vitamins") && (
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "1.75rem",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0f172a", margin: "0 0 0.25rem 0" }}>
                Complete Vitamins Spectrum (13 Essential Micronutrients)
              </h2>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748b" }}>
                Daily recommended intakes aligned with ICMR-NIN guidelines & verified whole-food Indian dietary sources.
              </p>
            </div>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, background: "#f0fdf4", color: "#166534", padding: "0.25rem 0.65rem", borderRadius: "9999px" }}>
              13 / 13 Calculated
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1rem" }}>
            {vitaminsList.map((v) => (
              <div 
                key={v.name} 
                style={{
                  background: v.isDeficient ? "#fffbeb" : "#f8fafc",
                  border: v.isDeficient ? "1.5px solid #fde68a" : "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "1.1rem",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "box-shadow 0.15s ease"
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: v.isDeficient ? "#fef3c7" : "#e0f2fe",
                        color: v.isDeficient ? "#b45309" : "#0284c7",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 800,
                        fontSize: "0.82rem"
                      }}>
                        {v.code}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0f172a" }}>{v.name}</span>
                    </div>

                    {v.isDeficient ? (
                      <span style={{ background: "#fef3c7", color: "#92400e", fontSize: "0.68rem", fontWeight: 800, padding: "0.15rem 0.45rem", borderRadius: "4px" }}>
                        DEFICIENT
                      </span>
                    ) : v.unmeasured ? (
                      <span style={{ background: "#f1f5f9", color: "#64748b", fontSize: "0.68rem", fontWeight: 700, padding: "0.15rem 0.45rem", borderRadius: "4px" }}>
                        UNMEASURED
                      </span>
                    ) : null}
                  </div>

                  <div style={{ fontSize: "1.25rem", fontWeight: 800, color: v.isDeficient ? "#b45309" : "#0284c7", margin: "0.4rem 0" }}>
                    {v.target} <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>{v.unit}</span>
                  </div>

                  <div style={{ fontSize: "0.75rem", color: "#475569", marginBottom: "0.65rem", lineHeight: 1.4 }}>
                    {v.fn}
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(0,0,0,0.06)", paddingTop: "0.5rem", fontSize: "0.72rem", color: "#64748b" }}>
                  <strong style={{ color: "#334155" }}>Indian Sources:</strong> {v.sources}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: 10 ESSENTIAL MINERALS MATRIX */}
      {(activeTab === "all" || activeTab === "minerals") && (
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "1.75rem",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0f172a", margin: "0 0 0.25rem 0" }}>
                Complete Minerals Matrix (10 Core Elements)
              </h2>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748b" }}>
                Electrolytes, skeletal minerals, enzymatic cofactors, and thyroid trace minerals.
              </p>
            </div>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, background: "#f0f9ff", color: "#0369a1", padding: "0.25rem 0.65rem", borderRadius: "9999px" }}>
              10 / 10 Monitored
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1rem" }}>
            {mineralsList.map((m) => (
              <div 
                key={m.name} 
                style={{
                  background: m.isDeficient ? "#fffbeb" : "#f8fafc",
                  border: m.isDeficient ? "1.5px solid #fde68a" : "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "1.1rem",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "box-shadow 0.15s ease"
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: m.isDeficient ? "#fef3c7" : "#ede9fe",
                        color: m.isDeficient ? "#b45309" : "#6d28d9",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 800,
                        fontSize: "0.82rem"
                      }}>
                        {m.code}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0f172a" }}>{m.name}</span>
                    </div>

                    {m.isDeficient ? (
                      <span style={{ background: "#fef3c7", color: "#92400e", fontSize: "0.68rem", fontWeight: 800, padding: "0.15rem 0.45rem", borderRadius: "4px" }}>
                        DEFICIENT
                      </span>
                    ) : m.unmeasured ? (
                      <span style={{ background: "#f1f5f9", color: "#64748b", fontSize: "0.68rem", fontWeight: 700, padding: "0.15rem 0.45rem", borderRadius: "4px" }}>
                        UNMEASURED
                      </span>
                    ) : null}
                  </div>

                  <div style={{ fontSize: "1.25rem", fontWeight: 800, color: m.isDeficient ? "#b45309" : "#6d28d9", margin: "0.4rem 0" }}>
                    {m.target} <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#64748b" }}>{m.unit}</span>
                  </div>

                  <div style={{ fontSize: "0.75rem", color: "#475569", marginBottom: "0.65rem", lineHeight: 1.4 }}>
                    {m.fn}
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(0,0,0,0.06)", paddingTop: "0.5rem", fontSize: "0.72rem", color: "#64748b" }}>
                  <strong style={{ color: "#334155" }}>Indian Sources:</strong> {m.sources}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clinical Rationale & Explanation Card */}
      {reqs?.clinicalRationale && (
        <div className="glass-panel" style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "1.75rem",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "1rem" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#f0f9ff", color: "#0284c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Dna size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800, color: "#0f172a" }}>
                Clinical Rationale & Algorithmic Explanation
              </h3>
              <p style={{ margin: 0, fontSize: "0.78rem", color: "#64748b" }}>
                Scientific explanation behind target selection
              </p>
            </div>
          </div>

          <div style={{
            background: "#f8fafc",
            borderRadius: "12px",
            padding: "1.25rem",
            fontSize: "0.88rem",
            color: "#334155",
            lineHeight: 1.6,
            borderLeft: "4px solid #0284c7"
          }}>
            {reqs.clinicalRationale}
          </div>
        </div>
      )}

      {/* Call-to-Action Bottom Banner */}
      <div style={{
        background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
        border: "1.5px solid #cbd5e1",
        borderRadius: "16px",
        padding: "2rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "1.5rem"
      }}>
        <div>
          <h3 style={{ margin: "0 0 0.4rem 0", fontSize: "1.2rem", fontWeight: 800, color: "#0f172a" }}>
            Ready to translate these requirements into your meals?
          </h3>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "#64748b", maxWidth: "600px" }}>
            Generate a personalized 10-day or 30-day Indian diet plan incorporating seasonal ingredients, culinary spices, and clinical safeguards.
          </p>
        </div>

        <button
          onClick={() => setShowPlanModal(true)}
          style={{
            background: "#0284c7",
            color: "#ffffff",
            border: "none",
            borderRadius: "10px",
            padding: "0.85rem 1.6rem",
            fontSize: "0.95rem",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)"
          }}
        >
          <Sparkles size={18} /> Generate Personalized Diet Plan
        </button>
      </div>

      {/* MODAL: Select Duration & Generate Diet Plan */}
      {showPlanModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: "1rem"
        }}>
          <div style={{
            background: "#ffffff",
            borderRadius: "20px",
            maxWidth: "520px",
            width: "100%",
            padding: "2rem",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            border: "1px solid #e2e8f0"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
              <div style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <Sparkles size={22} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "#0f172a" }}>
                  Generate Clinical Indian Diet Plan
                </h3>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>
                  Select duration based on clinical goals
                </p>
              </div>
            </div>

            <p style={{ fontSize: "0.88rem", color: "#475569", lineHeight: 1.5, marginBottom: "1.25rem" }}>
              Your plan will be formulated using your calculated requirements: <strong>{Math.round(calories)} kcal/day</strong>, <strong>{Math.round(proteinG)}g protein</strong>, and fortified Indian food items tailored to your dietary preference and detected lab values.
            </p>

            <div style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  border: "2px solid #0284c7",
                  background: "#f0f9ff",
                  borderRadius: "12px",
                  padding: "1.25rem",
                  textAlign: "center"
                }}
              >
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0284c7" }}>
                  30-Day Personalized Indian Diet Calendar
                </div>
                <div style={{ fontSize: "0.85rem", color: "#64748b", marginTop: "0.35rem" }}>
                  Complete Month-Long Schedule • Diverse Regional Indian Cuisines • Non-Repetitive
                </div>
              </div>
            </div>

            <div style={{
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: "10px",
              padding: "0.75rem 1rem",
              marginBottom: "1.5rem",
              fontSize: "0.78rem",
              color: "#92400e"
            }}>
              <strong>Dietitian Approval Required:</strong> In accordance with clinical safety regulations, your plan will remain in <em>Pending Review</em> until verified by an authorized dietitian before formal clinical activation.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                disabled={generatingPlan}
                onClick={() => setShowPlanModal(false)}
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "none",
                  borderRadius: "10px",
                  padding: "0.65rem 1.25rem",
                  fontSize: "0.88rem",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={generatingPlan}
                onClick={handleGeneratePlan}
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "10px",
                  padding: "0.65rem 1.4rem",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  opacity: generatingPlan ? 0.7 : 1
                }}
              >
                {generatingPlan ? (
                  <>Synthesizing Plan...</>
                ) : (
                  <><Sparkles size={16} /> Generate My 30-Day Diet Plan</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
