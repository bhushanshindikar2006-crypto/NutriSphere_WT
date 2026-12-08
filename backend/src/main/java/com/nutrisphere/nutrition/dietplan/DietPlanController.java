package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.nutrition.dietplan.dto.*;
import com.nutrisphere.security.SecurityUtils;
import com.nutrisphere.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController 
@RequestMapping({"/api/nutrition/diet-plans", "/api/diet-plans"}) 
@RequiredArgsConstructor
public class DietPlanController {
    private final DietPlanService dietPlanService;
    private final SecurityUtils securityUtils;

    @Autowired(required = false)
    private DietPlanGroceryAndPdfService groceryAndPdfService;

    @PostMapping
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'PATIENT', 'ADMIN')")
    public ApiResponse<DietPlanResponse> create(@Valid @RequestBody DietPlanRequest req) {
        Long patientId = req.getPatientUserId() != null ? req.getPatientUserId() : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(patientId);
        return ApiResponse.success(dietPlanService.createPlan(securityUtils.getCurrentUserId(), req));
    }

    @PostMapping({"/generate", "/generate-ai"})
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> generatePlan(
            @RequestParam(required = false) Long patientUserId,
            @RequestParam(defaultValue = "30") Integer durationDays,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(defaultValue = "false") boolean async) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        LocalDate start = startDate != null ? startDate : LocalDate.now();
        int days = durationDays != null && durationDays > 0 ? durationDays : 30;
        DietPlanResponse response = async
            ? dietPlanService.startAsyncAiPlanGeneration(targetPatientId, securityUtils.getCurrentUserId(), days, start)
            : dietPlanService.generateAiPlanStrict(targetPatientId, securityUtils.getCurrentUserId(), days, start);
        return ApiResponse.success(response);
    }

    @PostMapping("/{id}/resume")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> resumeGeneration(@PathVariable Long id) {
        DietPlanResponse existing = dietPlanService.getPlanById(id);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        return ApiResponse.success(dietPlanService.resumePlanGeneration(id, securityUtils.getCurrentUserId()));
    }

    @GetMapping("/{id}/generation-status")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<Map<String, Object>> getGenerationStatus(@PathVariable Long id) {
        DietPlanResponse existing = dietPlanService.getPlanById(id);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        return ApiResponse.success(dietPlanService.getGenerationStatus(id));
    }

    @PostMapping("/generate-rule-based")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> generateRuleBasedPlan(
            @RequestParam(required = false) Long patientUserId,
            @RequestParam(defaultValue = "30") Integer durationDays,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        LocalDate start = startDate != null ? startDate : LocalDate.now();
        int days = durationDays != null && durationDays > 0 ? durationDays : 30;
        return ApiResponse.success(dietPlanService.generateRuleBasedPlan(targetPatientId, securityUtils.getCurrentUserId(), days, start));
    }

    @PostMapping("/generate-date")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> generateOrRegenerateDate(
            @RequestParam(required = false) Long patientUserId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        return ApiResponse.success(dietPlanService.generateOrRegenerateDate(targetPatientId, securityUtils.getCurrentUserId(), date));
    }

    @GetMapping("/calendar")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<CalendarMonthResponse> getCalendar(
            @RequestParam(required = false) Long patientUserId,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Long planId,
            @RequestParam(defaultValue = "false") boolean approvedOnly) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        LocalDate today = LocalDate.now();
        int y = year != null ? year : today.getYear();
        int m = month != null ? month : today.getMonthValue();
        return ApiResponse.success(dietPlanService.getCalendarMonth(targetPatientId, y, m, planId, approvedOnly));
    }

    @GetMapping("/date/{date}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<DietPlanMealResponse>> getMealsForDate(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long patientUserId,
            @RequestParam(required = false) Long planId,
            @RequestParam(defaultValue = "false") boolean approvedOnly) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        return ApiResponse.success(dietPlanService.getMealsForDate(targetPatientId, date, planId, approvedOnly));
    }

    @GetMapping("/daily-review/{date}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DailyMealReviewResponse> getDailyReview(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long patientUserId) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        return ApiResponse.success(dietPlanService.getDailyReview(targetPatientId, date));
    }

    @PostMapping("/daily-review/{date}")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DailyMealReviewResponse> submitDailyReview(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long patientUserId,
            @RequestBody DailyReviewActionRequest request) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);

        User reviewer = securityUtils.getCurrentUser();
        String reviewerRole = reviewer.getRole().name();
        StringBuilder nameBuilder = new StringBuilder();
        if (reviewer.getFirstName() != null && !reviewer.getFirstName().trim().isEmpty() && !"null".equalsIgnoreCase(reviewer.getFirstName().trim())) {
            nameBuilder.append(reviewer.getFirstName().trim());
        }
        if (reviewer.getLastName() != null && !reviewer.getLastName().trim().isEmpty() && !"null".equalsIgnoreCase(reviewer.getLastName().trim())) {
            if (nameBuilder.length() > 0) nameBuilder.append(" ");
            nameBuilder.append(reviewer.getLastName().trim());
        }
        String reviewerName = nameBuilder.length() > 0 ? nameBuilder.toString() : (reviewer.getEmail() != null ? reviewer.getEmail() : "Clinician");

        return ApiResponse.success(dietPlanService.submitDailyReview(
                targetPatientId,
                date,
                reviewer.getId(),
                reviewerRole,
                reviewerName.trim(),
                request != null ? request : new DailyReviewActionRequest()));
    }

    @PostMapping("/meals/{mealId}/track")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN')")
    public ApiResponse<DietPlanMealResponse> trackMeal(
            @PathVariable Long mealId,
            @Valid @RequestBody MealTrackRequest req) {
        return ApiResponse.success(dietPlanService.trackMeal(mealId, securityUtils.getCurrentUserId(), req));
    }

    @PutMapping("/meals/{mealId}/details")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'PATIENT', 'ADMIN')")
    public ApiResponse<DietPlanMealResponse> updateMealDetails(
            @PathVariable Long mealId,
            @Valid @RequestBody MealUpdateRequest req) {
        return ApiResponse.success(dietPlanService.updateMealDetails(mealId, securityUtils.getCurrentUserId(), req));
    }

    @PutMapping("/{planId}/meals/{mealId}/ingredients")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanMealResponse> updateMealIngredients(
            @PathVariable Long planId,
            @PathVariable Long mealId,
            @Valid @RequestBody MealIngredientUpdateRequest req) {
        return ApiResponse.success(dietPlanService.updateMealIngredients(planId, mealId, securityUtils.getCurrentUserId(), req));
    }

    @PostMapping("/{id}/regenerate-day")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> regenerateDay(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") int day) {
        return ApiResponse.success(dietPlanService.regenerateDayMeals(id, day, securityUtils.getCurrentUserId()));
    }

    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'ADMIN')")
    public ApiResponse<List<DietPlanResponse>> getPendingPlans() {
        return ApiResponse.success(dietPlanService.getPendingPlansForDietitian(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/doctor/pending")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")
    public ApiResponse<List<DietPlanResponse>> getPendingPlansForDoctor() {
        return ApiResponse.success(dietPlanService.getPendingPlansForDoctor(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR')")
    public ApiResponse<List<DietPlanResponse>> getMyPlans() {
        return ApiResponse.success(dietPlanService.getApprovedPlanForPatient(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> getActivePlan(@RequestParam(required = false) Long patientUserId) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        return ApiResponse.success(dietPlanService.getActiveOrLatestPlanForPatient(targetPatientId));
    }

    @GetMapping("/dietitian")
    @PreAuthorize("hasRole('DIETITIAN')")
    public ApiResponse<List<DietPlanResponse>> getForDietitian() {
        return ApiResponse.success(dietPlanService.getPlansForDietitian(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/patient/{patientUserId}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<DietPlanResponse>> getForPatient(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(dietPlanService.getPlansForPatient(patientUserId));
    }

    @GetMapping("/patient/{patientUserId}/approved")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<DietPlanResponse>> getApprovedForPatient(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(dietPlanService.getApprovedPlanForPatient(patientUserId));
    }

    @GetMapping("/patient/{patientUserId}/versions")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<PlanVersionSummaryResponse>> getPlanVersions(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(dietPlanService.getPlanVersions(patientUserId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> getById(@PathVariable Long id) {
        DietPlanResponse plan = dietPlanService.getPlanById(id);
        securityUtils.assertPatientAccess(plan.getPatientUserId());
        return ApiResponse.success(plan);
    }

    @GetMapping("/{id}/reviews")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<ClinicalReviewResponse>> getPlanReviews(@PathVariable Long id) {
        DietPlanResponse plan = dietPlanService.getPlanById(id);
        securityUtils.assertPatientAccess(plan.getPatientUserId());
        return ApiResponse.success(dietPlanService.getPlanReviews(id));
    }

    @PostMapping("/{id}/meals")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanMealResponse> addMeal(@PathVariable Long id,
            @RequestBody DietPlanMealRequest req) {
        return ApiResponse.success(dietPlanService.addMeal(id, securityUtils.getCurrentUserId(), req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> update(@PathVariable Long id, @RequestBody DietPlanRequest req) {
        return ApiResponse.success(dietPlanService.updatePlan(id, securityUtils.getCurrentUserId(), req));
    }

    @PutMapping("/{planId}/meals/{mealId}")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanMealResponse> updateMeal(@PathVariable Long planId, @PathVariable Long mealId,
            @RequestBody DietPlanMealRequest req) {
        return ApiResponse.success(dietPlanService.updateMeal(planId, mealId, securityUtils.getCurrentUserId(), req));
    }

    @DeleteMapping("/{planId}/meals/{mealId}")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<Void> deleteMeal(@PathVariable Long planId, @PathVariable Long mealId) {
        dietPlanService.deleteMeal(planId, mealId, securityUtils.getCurrentUserId());
        return ApiResponse.success(null);
    }

    @DeleteMapping("/{planId}/meals/{mealId}/items/{itemId}")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<Void> deleteMealItem(@PathVariable Long planId, @PathVariable Long mealId,
            @PathVariable Long itemId) {
        dietPlanService.deleteMealItem(planId, mealId, itemId, securityUtils.getCurrentUserId());
        return ApiResponse.success(null);
    }

    @PostMapping("/{id}/review")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> reviewPlan(
            @PathVariable Long id,
            @Valid @RequestBody ClinicalReviewRequest req) {
        String action = req.getAction().toUpperCase();
        switch (action) {
            case "APPROVE":
                PlanApprovalRequest apReq = new PlanApprovalRequest();
                apReq.setApproved(true);
                apReq.setNotes(req.getComments());
                return ApiResponse.success(dietPlanService.approvePlan(id, securityUtils.getCurrentUserId(), apReq));
            case "REQUEST_CHANGES":
                return ApiResponse.success(dietPlanService.requestChanges(id, securityUtils.getCurrentUserId(), req.getComments()));
            case "REJECT":
                return ApiResponse.success(dietPlanService.rejectPlan(id, securityUtils.getCurrentUserId(), req.getComments()));
            case "UNDER_REVIEW":
                return ApiResponse.success(dietPlanService.markUnderReview(id, securityUtils.getCurrentUserId()));
            case "ADD_NOTE":
                return ApiResponse.success(dietPlanService.addClinicalNote(id, securityUtils.getCurrentUserId(), req.getComments()));
            default:
                throw new IllegalArgumentException("Unknown clinical review action: " + req.getAction());
        }
    }

    @RequestMapping(value = "/{id}/approve", method = {RequestMethod.POST, RequestMethod.PUT})
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> approvePlan(
            @PathVariable Long id,
            @RequestBody(required = false) PlanApprovalRequest req) {
        return ApiResponse.success(dietPlanService.approvePlan(id, securityUtils.getCurrentUserId(), req));
    }

    @RequestMapping(value = "/{id}/request-changes", method = {RequestMethod.POST, RequestMethod.PUT})
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> requestChanges(
            @PathVariable Long id,
            @RequestParam(required = false) String comments,
            @RequestBody(required = false) ClinicalReviewRequest body) {
        String note = (body != null && body.getComments() != null) ? body.getComments() : comments;
        return ApiResponse.success(dietPlanService.requestChanges(id, securityUtils.getCurrentUserId(), note));
    }

    @RequestMapping(value = "/{id}/reject", method = {RequestMethod.POST, RequestMethod.PUT})
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> rejectPlan(
            @PathVariable Long id,
            @RequestParam(required = false) String notes,
            @RequestBody(required = false) ClinicalReviewRequest body) {
        String reason = (body != null && body.getComments() != null) ? body.getComments() : notes;
        return ApiResponse.success(dietPlanService.rejectPlan(id, securityUtils.getCurrentUserId(), reason));
    }

    @PostMapping("/{id}/under-review")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> markUnderReview(@PathVariable Long id) {
        return ApiResponse.success(dietPlanService.markUnderReview(id, securityUtils.getCurrentUserId()));
    }

    @PostMapping("/{id}/notes")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> addClinicalNote(
            @PathVariable Long id,
            @RequestParam(required = false) String notes,
            @RequestBody(required = false) ClinicalReviewRequest body) {
        String note = (body != null && body.getComments() != null) ? body.getComments() : notes;
        return ApiResponse.success(dietPlanService.addClinicalNote(id, securityUtils.getCurrentUserId(), note));
    }

    @PostMapping("/{id}/resubmit")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR')")
    public ApiResponse<DietPlanResponse> resubmitPlan(
            @PathVariable Long id,
            @RequestParam(required = false) String notes) {
        return ApiResponse.success(dietPlanService.resubmitPlan(id, securityUtils.getCurrentUserId(), notes));
    }

    @PostMapping("/{id}/new-version")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<DietPlanResponse> createNewVersion(
            @PathVariable Long id,
            @RequestParam(required = false) String reason) {
        DietPlan basePlan = dietPlanService.getPlanEntityById(id);
        securityUtils.assertPatientAccess(basePlan.getPatientUserId());
        DietPlan newPlan = dietPlanService.createPlanVersion(basePlan, securityUtils.getCurrentUserId(), reason);
        return ApiResponse.success(dietPlanService.toResponsePublic(newPlan));
    }

    @GetMapping("/{id}/grocery-list")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<Map<String, Object>> getGroceryList(
            @PathVariable Long id,
            @RequestParam(defaultValue = "7") Integer days) {
        DietPlanResponse plan = dietPlanService.getPlanById(id);
        securityUtils.assertPatientAccess(plan.getPatientUserId());
        DietPlanGroceryAndPdfService svc = groceryAndPdfService != null ? groceryAndPdfService : new DietPlanGroceryAndPdfService();
        return ApiResponse.success(svc.generateGroceryList(plan, days));
    }

    @GetMapping("/{id}/export-pdf")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ResponseEntity<byte[]> exportPlanPdf(@PathVariable Long id) throws IOException {
        DietPlanResponse plan = dietPlanService.getPlanById(id);
        securityUtils.assertPatientAccess(plan.getPatientUserId());
        DietPlanGroceryAndPdfService svc = groceryAndPdfService != null ? groceryAndPdfService : new DietPlanGroceryAndPdfService();
        byte[] pdfBytes = svc.exportPlanPdf(plan);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"nutrisphere-diet-plan-" + id + ".pdf\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdfBytes);
    }
}
