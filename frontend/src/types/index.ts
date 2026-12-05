export type UserRole = "PATIENT" | "DOCTOR" | "DIETITIAN" | "HOTEL" | "ADMIN";

export interface ApiEnvelope<T = unknown> {
  success?: boolean;
  message?: string;
  data: T;
  timestamp?: string;
}

export interface User {
  id?: number;
  userId?: number;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  phoneNumber?: string;
  role: UserRole;
  verified?: boolean;
  active?: boolean;
  totpEnabled?: boolean;
}

export interface PatientProfile {
  id?: number;
  userId?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  bloodType?: string;
  heightCm?: number;
  weightKg?: number;
  activityLevel?: string;
  dietaryPreference?: string;
  allergies?: string;
  foodIntolerances?: string;
  diagnosedConditions?: string;
  currentMedications?: string;
  medicalHistoryNotes?: string;
  healthGoals?: string;
  nutritionalRequirements?: string;
  targetDailyCalories?: number;
  targetDailyWaterMl?: number;
}

export type GenerationSource = "AI" | "RULE_BASED";

export interface DayValidationResult {
  dayNumber: number;
  passed: boolean;
  regeneratedAttempts?: number;
  replacedByRuleBased?: boolean;
  issues?: string[];
}

export interface PlanValidationReport {
  overallStatus?: string;
  generationSource?: GenerationSource;
  fallbackReason?: string | null;
  totalDays?: number;
  daysPassedInitially?: number;
  daysRegenerated?: number;
  daysReplacedByRuleBased?: number;
  hardBlockedAllergens?: string[];
  activeConditions?: string[];
  dayResults?: DayValidationResult[];
}

export interface DietPlanMealItem {
  id?: number;
  foodName: string;
  quantityG?: number;
  servingDescription?: string;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  fiberG?: number;
  sodiumMg?: number;
  notes?: string;
}

export interface DietPlanMeal {
  id: number;
  dayNumber?: number;
  mealDate?: string;
  mealType: string;
  mealName: string;
  scheduledTime?: string;
  trackingStatus?: string;
  cookingInstructions?: string;
  notes?: string;
  items?: DietPlanMealItem[];
}

export interface DietPlan {
  id: number;
  patientId?: number;
  patientName?: string;
  status: string;
  generationSource?: GenerationSource;
  generationModel?: string;
  validationReport?: string;
  startDate?: string;
  endDate?: string;
  durationDays?: number;
  targetCalories?: number;
  targetWaterMl?: number;
  planVersion?: number;
  meals?: DietPlanMeal[];
}

export interface LabValue {
  id?: number;
  parameterName: string;
  value: string | number;
  unit?: string;
  normalRange?: string;
  status?: string;
  confidence?: number;
  confirmed?: boolean;
}

export interface LabReport {
  id: number;
  title?: string;
  reportType?: string;
  reportDate?: string;
  fileName?: string;
  notes?: string;
  status?: string;
  aiSummary?: string;
  identifiedDeficiencies?: string;
  values?: LabValue[];
}

export interface FoodLog {
  id: number;
  logDate: string;
  logTime?: string;
  mealType: string;
  foodName: string;
  quantityG?: number;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  fiberG?: number;
  notes?: string;
}

export interface NotificationItem {
  id: number;
  title?: string;
  message: string;
  type?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
}
