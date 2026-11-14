package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "diet_plan_status_history")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DietPlanStatusHistory extends BaseEntity {

    @Column(name = "diet_plan_id", nullable = false)
    private Long dietPlanId;

    @Column(name = "plan_version", nullable = false)
    @Builder.Default
    private Integer planVersion = 1;

    @Enumerated(EnumType.STRING)
    @Column(name = "from_status")
    private DietPlanStatus fromStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", nullable = false)
    private DietPlanStatus toStatus;

    @Column(name = "changed_by_user_id", nullable = false)
    private Long changedByUserId;

    @Column(name = "changed_by_role", length = 50)
    private String changedByRole;

    @Column(name = "changed_by_name", length = 150)
    private String changedByName;

    @Column(name = "action", length = 50)
    private String action;

    @Column(name = "notes", length = 2000)
    private String notes;

    @Column(name = "review_comments", columnDefinition = "TEXT")
    private String reviewComments;
}
