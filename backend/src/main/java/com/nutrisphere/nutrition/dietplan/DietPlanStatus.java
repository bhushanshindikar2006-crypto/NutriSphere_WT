package com.nutrisphere.nutrition.dietplan;

public enum DietPlanStatus {
    DRAFT,
    SUBMITTED,
    PENDING_REVIEW,
    UNDER_REVIEW,
    CHANGES_REQUESTED,
    APPROVED,
    REJECTED,
    ARCHIVED;

    public boolean isApproved() {
        return this == APPROVED;
    }

    public boolean isUnderReview() {
        return this == UNDER_REVIEW;
    }

    public boolean isPendingReview() {
        return this == PENDING_REVIEW || this == SUBMITTED;
    }

    public boolean isChangesRequested() {
        return this == CHANGES_REQUESTED;
    }

    public boolean isRejected() {
        return this == REJECTED;
    }
}
