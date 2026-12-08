import { 
  User,
  Save, 
  Droplet, 
  Flame, 
  Target, 
  HeartPulse, 
  Activity, 
  Stethoscope
} from "lucide-react";

import FormField from "../../common/FormField";
import { DIETARY_OPTIONS as DEFAULT_DIETARY_OPTIONS, ACTIVITY_OPTIONS as DEFAULT_ACTIVITY_OPTIONS } from "../../../hooks/usePatientProfile";

export default function ProfileOverviewTab({ user, activeTab, isEditing, toggleEdit, handleSaveProfile, allergyList, intoleranceList, profileData, editFormData, setEditFormData, profileSaving, saveProfileError, DIETARY_OPTIONS = DEFAULT_DIETARY_OPTIONS, ACTIVITY_OPTIONS = DEFAULT_ACTIVITY_OPTIONS }) {
  return (
    <>
      {/* ============================================================ */}
      {/* TAB 1: PROFILE & BIOMETRICS (OVERVIEW - SINGLE COLUMN)       */}
      {/* ============================================================ */}
      {activeTab === "overview" && (
        isEditing ? (
          <div style={{
            maxWidth: "800px",
            margin: "0 auto",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: "1.75rem"
          }}>

          <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "1.75rem", width: "100%" }}>
            {saveProfileError && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecdd3", color: "#9f1239", padding: "1rem", borderRadius: "12px", fontSize: "0.875rem" }}>
                {saveProfileError}
              </div>
            )}

            {/* Section 1: Personal Identification */}
            <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
                <User size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  1. Personal Identification
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <FormField label="First Name" required name="firstName" value={editFormData.firstName} onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })} placeholder="e.g. Rahul" />
                <FormField label="Last Name" required name="lastName" value={editFormData.lastName} onChange={(e) => setEditFormData({ ...editFormData, lastName: e.target.value })} placeholder="e.g. Sharma" />
                <FormField label="Date of Birth" type="date" name="dateOfBirth" value={editFormData.dateOfBirth} onChange={(e) => setEditFormData({ ...editFormData, dateOfBirth: e.target.value })} />
                <FormField label="Biological Gender" type="select" name="gender" value={editFormData.gender} onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })} options={[{ value: "", label: "Select Gender" }, { value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other / Prefer not to say" }]} />
                <FormField label="Blood Group" type="select" name="bloodType" value={editFormData.bloodType} onChange={(e) => setEditFormData({ ...editFormData, bloodType: e.target.value })} options={[{ value: "", label: "Select Blood Group" }, "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} />
                <FormField label="Contact Phone Number" type="tel" name="phoneNumber" value={editFormData.phoneNumber} onChange={(e) => setEditFormData({ ...editFormData, phoneNumber: e.target.value })} placeholder="+91 98765 43210" />
                <FormField label="Location / City & Address" name="address" value={editFormData.address} onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })} placeholder="e.g. Bandra West, Mumbai, Maharashtra" />
                <FormField label="Occupation" name="occupation" value={editFormData.occupation} onChange={(e) => setEditFormData({ ...editFormData, occupation: e.target.value })} placeholder="e.g. Software Engineer, Teacher" />
                <FormField label="Emergency Contact Name" name="emergencyContactName" value={editFormData.emergencyContactName} onChange={(e) => setEditFormData({ ...editFormData, emergencyContactName: e.target.value })} placeholder="e.g. Priya Sharma (Spouse)" />
                <FormField label="Emergency Contact Phone" type="tel" name="emergencyContactPhone" value={editFormData.emergencyContactPhone} onChange={(e) => setEditFormData({ ...editFormData, emergencyContactPhone: e.target.value })} placeholder="+91 98765 11111" />
              </div>
            </div>

            {/* Section 2: Physical Biometrics & Vital Signs */}
            <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
                <HeartPulse size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  2. Physical Biometrics & Vital Signs
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <FormField label="Height (cm)" type="number" name="heightCm" value={editFormData.heightCm} onChange={(e) => setEditFormData({ ...editFormData, heightCm: e.target.value })} placeholder="e.g. 175" helperText="Height in centimeters" />
                <FormField label="Weight (kg)" type="number" step="0.1" name="weightKg" value={editFormData.weightKg} onChange={(e) => setEditFormData({ ...editFormData, weightKg: e.target.value })} placeholder="e.g. 74.5" helperText="Body weight in kilograms" />
                <FormField label="Blood Pressure (Systolic/Diastolic)" name="bloodPressure" value={editFormData.bloodPressure} onChange={(e) => setEditFormData({ ...editFormData, bloodPressure: e.target.value })} placeholder="e.g. 120/80 mmHg" />
                <FormField label="Resting Heart Rate (BPM)" type="number" name="restingHeartRate" value={editFormData.restingHeartRate} onChange={(e) => setEditFormData({ ...editFormData, restingHeartRate: e.target.value })} placeholder="e.g. 72" />
              </div>
            </div>

            {/* Section 3: Medical Information & Conditions */}
            <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
                <Stethoscope size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  3. Medical Information & Conditions
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <FormField label="Diagnosed Medical Conditions" type="textarea" rows={2} name="diagnosedConditions" value={editFormData.diagnosedConditions} onChange={(e) => setEditFormData({ ...editFormData, diagnosedConditions: e.target.value })} placeholder="e.g. Type 2 Diabetes, Mild Hypertension" helperText="Separate multiple conditions with commas" />
                <FormField label="Diabetes Type (if applicable)" type="select" name="diabetesType" value={editFormData.diabetesType} onChange={(e) => setEditFormData({ ...editFormData, diabetesType: e.target.value })} options={[{ value: "", label: "Not applicable / None" }, { value: "TYPE_1", label: "Type 1 Diabetes" }, { value: "TYPE_2", label: "Type 2 Diabetes" }, { value: "PREDIABETES", label: "Prediabetes / Insulin Resistance" }, { value: "GESTATIONAL", label: "Gestational Diabetes" }]} />
                <FormField label="Current Clinical Symptoms" type="textarea" rows={2} name="currentSymptoms" value={editFormData.currentSymptoms} onChange={(e) => setEditFormData({ ...editFormData, currentSymptoms: e.target.value })} placeholder="e.g. Postprandial fatigue, occasional acid reflux" />
                <FormField label="Past Surgeries & Procedures" type="textarea" rows={2} name="previousSurgeries" value={editFormData.previousSurgeries} onChange={(e) => setEditFormData({ ...editFormData, previousSurgeries: e.target.value })} placeholder="e.g. Appendectomy (2018)" />
                <FormField label="Family Medical & Hereditary History" type="textarea" rows={2} name="familyMedicalHistory" value={editFormData.familyMedicalHistory} onChange={(e) => setEditFormData({ ...editFormData, familyMedicalHistory: e.target.value })} placeholder="e.g. Paternal Type 2 Diabetes, Maternal Hypertension" />
                <FormField label="Current Prescription Medications" type="textarea" rows={2} name="currentMedications" value={editFormData.currentMedications} onChange={(e) => setEditFormData({ ...editFormData, currentMedications: e.target.value })} placeholder="e.g. Metformin 500mg (OD after breakfast)" />
                <FormField label="Vitamins & Dietary Supplements" type="textarea" rows={2} name="vitaminsSupplements" value={editFormData.vitaminsSupplements} onChange={(e) => setEditFormData({ ...editFormData, vitaminsSupplements: e.target.value })} placeholder="e.g. Vitamin D3 60,000 IU (weekly), Methylcobalamin B12" />
              </div>
            </div>

            {/* Section 4: Dietary Information & Allergies */}
            <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
                <Flame size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  4. Dietary Information & Allergies
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <FormField label="Dietary Preference" type="select" name="dietaryPreference" value={editFormData.dietaryPreference} onChange={(e) => setEditFormData({ ...editFormData, dietaryPreference: e.target.value })} options={DIETARY_OPTIONS} />
                <FormField label="Regional Cuisine Preferences" name="regionalFoodPreferences" value={editFormData.regionalFoodPreferences} onChange={(e) => setEditFormData({ ...editFormData, regionalFoodPreferences: e.target.value })} placeholder="e.g. Maharashtrian, South Indian, North Indian home style" />
                <FormField label="Known Allergies (Food / Environmental)" name="allergies" value={editFormData.allergies} onChange={(e) => setEditFormData({ ...editFormData, allergies: e.target.value })} placeholder="e.g. Peanuts, Shellfish, Dairy / Lactose, Gluten" helperText="Crucial for clinical allergen safety engine filtering" />
                <FormField label="Medical / Clinical Food Restrictions" name="dietaryRestrictions" value={editFormData.dietaryRestrictions} onChange={(e) => setEditFormData({ ...editFormData, dietaryRestrictions: e.target.value })} placeholder="e.g. Low sodium, no added sugar, renal potassium limit" />
                <FormField label="Food Intolerances & Dislikes" type="textarea" rows={2} name="foodIntolerances" value={editFormData.foodIntolerances} onChange={(e) => setEditFormData({ ...editFormData, foodIntolerances: e.target.value })} placeholder="e.g. Bitter gourd, excessive oily gravies" />
                <FormField label="Foods Liked" name="foodsLiked" value={editFormData.foodsLiked} onChange={(e) => setEditFormData({ ...editFormData, foodsLiked: e.target.value })} placeholder="e.g. Moong dal chilla, poha, curd rice, bhakri" />
                <FormField label="Foods Disliked / Avoided" name="foodsDisliked" value={editFormData.foodsDisliked} onChange={(e) => setEditFormData({ ...editFormData, foodsDisliked: e.target.value })} placeholder="e.g. Bottle gourd, soya chunks" />
                <FormField label="Cooking Preferences & Kitchen Setup" name="cookingPreferences" value={editFormData.cookingPreferences} onChange={(e) => setEditFormData({ ...editFormData, cookingPreferences: e.target.value })} placeholder="e.g. Quick 20-min home cooking, minimal oil, tiffin-friendly" />
                <FormField label="Daily Water Intake (Liters)" type="number" step="0.1" name="currentWaterIntakeLiters" value={editFormData.currentWaterIntakeLiters} onChange={(e) => setEditFormData({ ...editFormData, currentWaterIntakeLiters: e.target.value })} placeholder="e.g. 2.5" />
                <FormField label="Daily Meal Pattern & Frequency" name="mealsPerDay" value={editFormData.mealsPerDay} onChange={(e) => setEditFormData({ ...editFormData, mealsPerDay: e.target.value })} placeholder="e.g. 3 main meals + 2 snacks" />
                <FormField label="Usual Daily Meal Timings" name="mealTimings" value={editFormData.mealTimings} onChange={(e) => setEditFormData({ ...editFormData, mealTimings: e.target.value })} placeholder="e.g. 8 AM Breakfast, 1:30 PM Lunch, 8 PM Dinner" />
                <FormField label="Typical Daily Food Intake Description" type="textarea" rows={3} name="typicalFoodIntake" value={editFormData.typicalFoodIntake} onChange={(e) => setEditFormData({ ...editFormData, typicalFoodIntake: e.target.value })} placeholder="e.g. Oats with milk for breakfast, roti dal sabzi for lunch, khichdi for dinner" />
              </div>
            </div>

            {/* Section 5: Lifestyle & Physical Activity */}
            <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
                <Activity size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  5. Lifestyle & Physical Activity
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <FormField label="Physical Activity Level" type="select" name="activityLevel" value={editFormData.activityLevel} onChange={(e) => setEditFormData({ ...editFormData, activityLevel: e.target.value })} options={ACTIVITY_OPTIONS} helperText="Used for Harris-Benedict & Mifflin-St Jeor TDEE calculations" />
                <FormField label="Primary Exercise Modality" name="exerciseType" value={editFormData.exerciseType} onChange={(e) => setEditFormData({ ...editFormData, exerciseType: e.target.value })} placeholder="e.g. Morning Brisk Walking & Hatha Yoga" />
                <FormField label="Exercise Frequency & Duration" name="exerciseFrequencyDuration" value={editFormData.exerciseFrequencyDuration} onChange={(e) => setEditFormData({ ...editFormData, exerciseFrequencyDuration: e.target.value })} placeholder="e.g. 45 minutes, 5 days per week" />
                <FormField label="Sleep Routine & Quality" name="sleepRoutine" value={editFormData.sleepRoutine} onChange={(e) => setEditFormData({ ...editFormData, sleepRoutine: e.target.value })} placeholder="e.g. 11:00 PM - 6:30 AM (7.5 hrs)" />
                <FormField label="Work / College Schedule & Daily Routine" name="workSchedule" value={editFormData.workSchedule} onChange={(e) => setEditFormData({ ...editFormData, workSchedule: e.target.value })} placeholder="e.g. 9:30 AM - 6:30 PM office hours, packed lunch" />
                <FormField label="Tobacco & Smoking Habits" name="smokingTobacco" value={editFormData.smokingTobacco} onChange={(e) => setEditFormData({ ...editFormData, smokingTobacco: e.target.value })} placeholder="e.g. Non-smoker" />
                <FormField label="Alcohol Consumption" name="alcoholConsumption" value={editFormData.alcoholConsumption} onChange={(e) => setEditFormData({ ...editFormData, alcoholConsumption: e.target.value })} placeholder="e.g. Occasional social drinking / Non-drinker" />
              </div>
            </div>

            {/* Section 6: Health Goals & Target Requirements */}
            <div className="glass-panel" style={{ background: "var(--ns-surface)", border: "1px solid var(--ns-border)", borderRadius: "16px", padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
                <Target size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                  6. Nutritional Goals & Target Requirements
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <FormField label="Primary Health & Fitness Goals" type="textarea" rows={2} name="healthGoals" value={editFormData.healthGoals} onChange={(e) => setEditFormData({ ...editFormData, healthGoals: e.target.value })} placeholder="e.g. Glycemic stability, HbA1c below 6.0%, gradual 4kg weight management" />
                <FormField label="Clinical Nutritional Requirements" type="textarea" rows={2} name="nutritionalRequirements" value={editFormData.nutritionalRequirements} onChange={(e) => setEditFormData({ ...editFormData, nutritionalRequirements: e.target.value })} placeholder="e.g. High fiber (35g+), controlled glycemic load, adequate hydration" />
                <FormField label="Target Daily Calories (kcal)" type="number" name="targetDailyCalories" value={editFormData.targetDailyCalories} onChange={(e) => setEditFormData({ ...editFormData, targetDailyCalories: e.target.value })} placeholder="e.g. 1850" helperText="Clinical calorie allowance calculated from TDEE" />
                <FormField label="Target Daily Water Intake (ml)" type="number" name="targetDailyWaterMl" value={editFormData.targetDailyWaterMl} onChange={(e) => setEditFormData({ ...editFormData, targetDailyWaterMl: e.target.value })} placeholder="e.g. 2500" />
              </div>
            </div>

            {/* Form Action Controls */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "0.5rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => toggleEdit(false)} disabled={profileSaving}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={profileSaving} style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                <Save size={16} />
                {profileSaving ? "Saving Profile..." : "Save Profile Changes"}
              </button>
            </div>
          </form>

          </div>
        ) : (
        <div style={{
          maxWidth: "800px",
          margin: "0 auto",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "1.75rem"
        }}>
          {profileData && profileData.profileComplete === false && (
            <div role="alert" style={{
              background: "#fffbeb",
              border: "1px solid #fcd34d",
              borderRadius: "14px",
              padding: "1rem 1.25rem",
              color: "#92400e",
              display: "grid",
              gap: "0.4rem"
            }}>
              <strong style={{ fontSize: "0.95rem" }}>Complete Critical Profile Fields Before AI Diet Plan Generation</strong>
              <span style={{ fontSize: "0.86rem" }}>
                Missing required fields: {(profileData.missingCriticalFields || []).join(", ")}.
              </span>
            </div>
          )}
          {/* Section 1: Personal Information */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
              <User size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                1. Personal Information
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Full Name</span>
                <strong style={{ fontSize: "1.05rem", color: "var(--ns-text)" }}>
                  {profileData?.firstName || user?.firstName || "--"} {profileData?.lastName || user?.lastName || ""}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Date of Birth / Age</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.dateOfBirth ? `${profileData.dateOfBirth} (${profileData.age ? `${profileData.age} yrs` : ""})` : "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Gender / Biological Sex</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.gender || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Registered Email Address</span>
                <strong style={{ fontSize: "1rem", color: "#0284c7" }}>
                  {user?.email || profileData?.email || "--"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Phone Number</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.phoneNumber || user?.phoneNumber || "Not provided"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Location / Address</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.address || "Not provided"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Occupation / Status</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.occupation || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Emergency Contact</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.emergencyContactName ? (
                    `${profileData.emergencyContactName} ${profileData.emergencyContactPhone ? `(${profileData.emergencyContactPhone})` : ""}`
                  ) : "None specified"}
                </strong>
              </div>
            </div>
          </div>

          {/* Section 2: Physical Biometrics & Vital Signs */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
              <HeartPulse size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                2. Physical Biometrics & Vital Signs
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Height</span>
                <strong style={{ fontSize: "1.1rem", color: "var(--ns-text)" }}>
                  {profileData?.heightCm ? `${profileData.heightCm} cm` : "--"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Current Weight</span>
                <strong style={{ fontSize: "1.1rem", color: "var(--ns-text)" }}>
                  {profileData?.weightKg ? `${profileData.weightKg} kg` : "--"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Body Mass Index (BMI)</span>
                <strong style={{ fontSize: "1.1rem", color: profileData?.bmi > 25 ? "#f59e0b" : "#10B981" }}>
                  {profileData?.bmi ? `${profileData.bmi} kg/m²` : "--"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Blood Pressure</span>
                <strong style={{ fontSize: "1.05rem", color: "var(--ns-text)" }}>
                  {profileData?.bloodPressure || "--"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Resting Heart Rate</span>
                <strong style={{ fontSize: "1.05rem", color: "var(--ns-text)" }}>
                  {profileData?.restingHeartRate ? `${profileData.restingHeartRate} bpm` : "--"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Blood Group</span>
                <strong style={{ fontSize: "1.05rem", color: "#dc2626" }}>
                  {profileData?.bloodGroup || profileData?.bloodType || "Not specified"}
                </strong>
              </div>
            </div>
          </div>

          {/* Section 3: Medical Information */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
              <Stethoscope size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                3. Medical Information
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Existing Medical Conditions</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.diagnosedConditions || profileData?.activeCondition || "No clinical conditions reported"}
                </strong>
                {profileData?.diabetesType && (
                  <div style={{ fontSize: "0.85rem", color: "#0284c7", marginTop: "0.25rem" }}>
                    Diabetes Type: {profileData.diabetesType}
                  </div>
                )}
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Current Symptoms</span>
                <span style={{ fontSize: "0.95rem", color: "var(--ns-text-secondary)" }}>
                  {profileData?.currentSymptoms || "No acute symptoms reported"}
                </span>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Previous Medical History & Surgeries</span>
                <span style={{ fontSize: "0.95rem", color: "var(--ns-text-secondary)" }}>
                  {profileData?.previousSurgeries || "None reported"}
                </span>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Current Medications</span>
                <span style={{ fontSize: "0.95rem", color: "var(--ns-text-secondary)" }}>
                  {profileData?.currentMedications || "None prescribed"}
                </span>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Vitamins & Supplements</span>
                <span style={{ fontSize: "0.95rem", color: "var(--ns-text-secondary)" }}>
                  {profileData?.vitaminsSupplements || "None reported"}
                </span>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Family Medical History</span>
                <span style={{ fontSize: "0.95rem", color: "var(--ns-text-secondary)" }}>
                  {profileData?.familyMedicalHistory || "None recorded"}
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Dietary Information & Allergies */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
              <Droplet size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                4. Dietary Information & Allergies
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Dietary Preference</span>
                <span style={{
                  display: "inline-block",
                  padding: "0.25rem 0.75rem",
                  borderRadius: "8px",
                  background: "#ecfdf5",
                  color: "#059669",
                  fontWeight: 700,
                  fontSize: "0.9rem"
                }}>
                  {profileData?.dietaryPreference || "Not specified"}
                </span>
                {profileData?.regionalFoodPreferences && (
                  <div style={{ fontSize: "0.86rem", color: "var(--ns-text-secondary)", marginTop: "0.45rem" }}>
                    Regional Cuisine: <strong>{profileData.regionalFoodPreferences}</strong>
                  </div>
                )}
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Foods Liked / Disliked &amp; Cooking Style</span>
                <div style={{ fontSize: "0.9rem", color: "var(--ns-text-secondary)", display: "grid", gap: "0.25rem" }}>
                  <div><strong>Liked:</strong> {profileData?.foodsLiked || "Not specified"}</div>
                  <div><strong>Disliked:</strong> {profileData?.foodsDisliked || "Not specified"}</div>
                  <div><strong>Cooking:</strong> {profileData?.cookingPreferences || "Not specified"}</div>
                  <div><strong>Restrictions:</strong> {profileData?.dietaryRestrictions || "None specified"}</div>
                </div>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.4rem" }}>
                  Known Allergies
                </span>
                {allergyList.length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                    {allergyList.map((alg) => (
                      <span
                        key={alg}
                        style={{
                          background: "#fef2f2",
                          border: "1px solid #fecaca",
                          color: "#dc2626",
                          padding: "0.25rem 0.75rem",
                          borderRadius: "8px",
                          fontSize: "0.85rem",
                          fontWeight: 600
                        }}
                      >
                        ⚠️ {alg}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: "0.9rem", color: "var(--ns-text-muted)" }}>No known food allergies reported</span>
                )}
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.4rem" }}>
                  Food Allergies and Restrictions (Intolerances)
                </span>
                {intoleranceList.length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                    {intoleranceList.map((item) => (
                      <span
                        key={item}
                        style={{
                          background: "#fffbeb",
                          border: "1px solid #fde68a",
                          color: "#d97706",
                          padding: "0.25rem 0.75rem",
                          borderRadius: "8px",
                          fontSize: "0.85rem",
                          fontWeight: 600
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: "0.9rem", color: "var(--ns-text-muted)" }}>
                    {profileData?.foodIntolerances || "None reported"}
                  </span>
                )}
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Daily Water Intake</span>
                <strong style={{ fontSize: "1rem", color: "#0284c7" }}>
                  {profileData?.currentWaterIntakeLiters ? `${profileData.currentWaterIntakeLiters} L/day` : "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Number of Meals Per Day</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.mealsPerDay || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Usual Meal Timings</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.mealTimings || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Typical Daily Food Intake</span>
                <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)", lineHeight: 1.5 }}>
                  {profileData?.typicalFoodIntake || "Not provided"}
                </p>
              </div>
            </div>
          </div>

          {/* Section 5: Lifestyle & Activity Information */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
              <Flame size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                5. Lifestyle & Activity Information
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Daily Activity Level</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.activityLevel || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Type of Exercise</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.exerciseType || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Exercise Frequency & Duration</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.exerciseFrequencyDuration || "Not specified"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Sleep &amp; Work Schedule</span>
                <div style={{ fontSize: "0.9rem", color: "var(--ns-text-secondary)", display: "grid", gap: "0.25rem" }}>
                  <div><strong>Sleep:</strong> {profileData?.sleepRoutine || "Not specified"}</div>
                  <div><strong>Schedule:</strong> {profileData?.workSchedule || "Not specified"}</div>
                </div>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Smoking / Tobacco</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.smokingTobacco || "None / Non-smoker"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Alcohol Consumption</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.alcoholConsumption || "None"}
                </strong>
              </div>
            </div>
          </div>

          {/* Section 6: Nutritional Goals */}
          <div className="glass-panel" style={{
            background: "var(--ns-surface)",
            border: "1px solid var(--ns-border)",
            borderRadius: "16px",
            padding: "1.75rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--ns-border-subtle)", paddingBottom: "0.75rem" }}>
              <Target size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "var(--ns-text)" }}>
                6. Nutritional Goals & Requirements
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Nutritional Goals</span>
                <strong style={{ fontSize: "1rem", color: "var(--ns-text)" }}>
                  {profileData?.healthGoals || "Metabolic Health & Optimization"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Target Daily Calories</span>
                <strong style={{ fontSize: "1.1rem", color: "#0284c7" }}>
                  {profileData?.targetDailyCalories ? `${Math.round(profileData.targetDailyCalories)} kcal/day` : "Calculated from assessment"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Target Daily Hydration</span>
                <strong style={{ fontSize: "1.1rem", color: "#0ea5e9" }}>
                  {profileData?.targetDailyWaterMl ? `${(profileData.targetDailyWaterMl / 1000).toFixed(1)} L/day` : "2.5 L/day"}
                </strong>
              </div>

              <div style={{ background: "var(--ns-surface-alt)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
                <span className="text-muted" style={{ fontSize: "0.8rem", display: "block", marginBottom: "0.25rem" }}>Nutritional Protocol Notes</span>
                <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ns-text-secondary)", lineHeight: 1.5 }}>
                  {profileData?.nutritionalRequirements || "Personalized clinical macronutrient distribution configured in Diet Plan."}
                </p>
              </div>
            </div>
          </div>
        </div>
        )
      )}
    </>
  );
}
