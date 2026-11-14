package com.nutrisphere.careteam.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CareTeamOverviewResponse {
    private CareTeamMemberDto assignedDoctor;
    private CareTeamMemberDto assignedDietitian;
    private int unreadMessagesDoctorCount;
    private int unreadMessagesDietitianCount;
    private int upcomingAppointmentsCount;
    private int activeInstructionsCount;
}

