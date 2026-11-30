package com.nutrisphere.nutrition.hydration.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Request body for creating or updating a water log.
 * Fields are left null when not supplied so that updates only change what the client sent.
 */
@Data
public class WaterLogRequest {
    private LocalDate logDate;
    private LocalTime logTime;

    @JsonAlias({"amount", "waterAmount", "ml"})
    private Double amountMl;

    private String notes;
}
