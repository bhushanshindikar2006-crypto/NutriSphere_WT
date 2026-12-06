package com.nutrisphere.user;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.nutrisphere.common.BaseEntity;
import com.nutrisphere.common.enums.Status;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users",
    uniqueConstraints = @UniqueConstraint(columnNames = "email"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String email;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "first_name", nullable = false)
    private String firstName;

    @Column(name = "last_name", nullable = false)
    private String lastName;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.ACTIVE;

    @Column(name = "email_verified")
    @Builder.Default
    private boolean emailVerified = false;

    @Column(name = "profile_image_url")
    private String profileImageUrl;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @JsonIgnore
    @Column(name = "refresh_token", length = 512)
    private String refreshToken;

    @JsonIgnore
    @Column(name = "password_reset_token")
    private String passwordResetToken;

    @Column(name = "password_reset_expires")
    private LocalDateTime passwordResetExpires;

    @JsonIgnore
    @Column(name = "email_verify_token")
    private String emailVerifyToken;

    @Column(name = "email_verify_expires")
    private LocalDateTime emailVerifyExpires;

    @JsonIgnore
    @Column(name = "totp_secret")
    private String totpSecret;

    @Column(name = "totp_enabled", nullable = false)
    @Builder.Default
    private boolean totpEnabled = false;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "anonymized", nullable = false)
    @Builder.Default
    private boolean anonymized = false;

    @Column(name = "token_version", nullable = false)
    @Builder.Default
    private int tokenVersion = 0;

    @JsonIgnore
    @Column(name = "last_totp_bucket")
    private Long lastTotpBucket;

    @Column(name = "preferences_json", columnDefinition = "TEXT")
    private String preferencesJson;

    public String getFullName() {
        return firstName + " " + lastName;
    }
}
