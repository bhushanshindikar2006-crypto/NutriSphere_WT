package com.nutrisphere.careteam.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CareTeamMemberDto {
    private Long userId;
    private String fullName;
    private String role; // "DOCTOR" or "DIETITIAN"
    private String specialization;
    private String qualifications; // degree / achievements
    private String institution; // Hospital name or Clinic name
    private String address;
    private String email;
    private String phoneNumber;
    private String profileImageUrl;
    private LocalDate assignedDate;
    private String status; // "ACTIVE"
    private String licenseNumber;
    private String bio;
    private Integer yearsExperience;
    private Double consultationFee;
}

