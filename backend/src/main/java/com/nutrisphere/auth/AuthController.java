package com.nutrisphere.auth;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final SecurityUtils securityUtils;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<TokenResponse> register(
            @Valid @RequestBody RegisterRequest req) {
        return ApiResponse.success(
            "Registration successful",
            authService.register(req)
        );
    }

    @PostMapping("/login")
    public ApiResponse<TokenResponse> login(
            @Valid @RequestBody LoginRequest req) {
        return ApiResponse.success(
            "Login successful",
            authService.login(req)
        );
    }

    @PostMapping("/refresh")
    public ApiResponse<TokenResponse> refresh(
            @Valid @RequestBody RefreshTokenRequest req) {
        return ApiResponse.success(
            authService.refreshToken(req.getRefreshToken())
        );
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout() {
        authService.logout(securityUtils.getCurrentUserId());
        return ApiResponse.success("Logged out", null);
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest req) {
        authService.forgotPassword(req.getEmail());
        return ApiResponse.success(
            "If the account exists, a password reset link has been sent to the email address",
            null
        );
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(
            @Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req.getToken(), req.getNewPassword());
        return ApiResponse.success("Password reset successful", null);
    }

    @PostMapping("/verify-email")
    public ApiResponse<Void> verifyEmail(
            @Valid @RequestBody VerifyEmailRequest req) {
        authService.verifyEmail(req.getToken());
        return ApiResponse.success("Email verified", null);
    }

    @PostMapping("/resend-verification")
    public ApiResponse<Void> resendVerification(
            @Valid @RequestBody ResendVerificationRequest req) {
        authService.resendVerification(req.getEmail());
        return ApiResponse.success(
            "If the account exists and is not yet verified, a new verification email has been sent",
            null
        );
    }

    @GetMapping("/me")
    public ApiResponse<?> getMe() {
        return ApiResponse.success(
            authService.getMe(securityUtils.getCurrentUserId())
        );
    }

    @PostMapping("/2fa/setup")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','ADMIN')")
    public ApiResponse<Map<String, Object>> setup2fa() {
        return ApiResponse.success(authService.setup2fa(securityUtils.getCurrentUserId()));
    }

    @PostMapping("/2fa/enable")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','ADMIN')")
    public ApiResponse<Map<String, Object>> enable2fa(@RequestBody Map<String, String> body) {
        return ApiResponse.success(authService.enable2fa(
            securityUtils.getCurrentUserId(),
            body != null ? body.get("code") : null
        ));
    }

    @PostMapping("/2fa/disable")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','ADMIN')")
    public ApiResponse<Map<String, Object>> disable2fa(@RequestBody(required = false) Map<String, String> body) {
        return ApiResponse.success(authService.disable2fa(
            securityUtils.getCurrentUserId(),
            body != null ? body.get("code") : null,
            body != null ? body.get("password") : null
        ));
    }
}
