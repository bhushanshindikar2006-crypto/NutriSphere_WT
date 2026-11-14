package com.nutrisphere.careteam;

import com.nutrisphere.common.BaseEntity;
import com.nutrisphere.user.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "clinical_instructions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClinicalInstruction extends BaseEntity {

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "author_user_id", nullable = false)
    private Long authorUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "author_role", nullable = false)
    private Role authorRole;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "category", length = 100)
    @Builder.Default
    private String category = "GENERAL";

    @Column(name = "instruction_details", nullable = false, length = 4000)
    private String instructionDetails;

    @Column(name = "related_date")
    private LocalDate relatedDate;

    @Column(name = "related_context")
    private String relatedContext;

    @Column(name = "priority", length = 50)
    @Builder.Default
    private String priority = "NORMAL";
}

