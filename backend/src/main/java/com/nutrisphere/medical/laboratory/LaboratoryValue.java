package com.nutrisphere.medical.laboratory;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "laboratory_values")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LaboratoryValue extends BaseEntity {
    @Column(name = "report_id", nullable = false) private Long reportId;
    @Column(name = "parameter_name", nullable = false) private String parameterName;
    @Column(name = "value") private String value;
    @Column(name = "unit") private String unit;
    @Column(name = "normal_range") private String normalRange;
    @Column(name = "flag") private String flag;
    @Column(name = "numeric_value") private Double numericValue;
    @Column(name = "ref_low") private Double refLow;
    @Column(name = "ref_high") private Double refHigh;
    @Column(name = "abnormality_status") private String abnormalityStatus;
    @Column(name = "confirmed", nullable = false) @Builder.Default private boolean confirmed = true;
    @Column(name = "extraction_method", length = 40) private String extractionMethod;
    @Column(name = "confidence_score") private Double confidenceScore;
    @Column(name = "raw_extracted_label", length = 255) private String rawExtractedLabel;
    @Column(name = "original_extracted_value", length = 255) private String originalExtractedValue;
    @Column(name = "corrected_by_user_id") private Long correctedByUserId;
    @Column(name = "corrected_at") private java.time.LocalDateTime correctedAt;
}
