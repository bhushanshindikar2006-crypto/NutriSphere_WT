package com.nutrisphere.nutrition.dietplan.dto;
import lombok.Data;

@Data
public class PlanApprovalRequest {
    private Boolean approved = true;
    private String notes;
}
