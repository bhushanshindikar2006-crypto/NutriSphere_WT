package com.nutrisphere.privacy;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/privacy")
@RequiredArgsConstructor
public class PrivacyConsentController {

    private final PrivacyConsentService privacyService;
    private final SecurityUtils securityUtils;

    @GetMapping("/consents")
    public ApiResponse<UserConsent> getMyConsents() {
        return ApiResponse.success(privacyService.getOrCreateConsent(securityUtils.getCurrentUserId()));
    }

    @PutMapping("/consents")
    public ApiResponse<UserConsent> updateMyConsents(@RequestBody Map<String, Boolean> updates) {
        return ApiResponse.success("Consent preferences saved",
            privacyService.updateConsent(securityUtils.getCurrentUserId(), updates));
    }

    @GetMapping("/export")
    public ApiResponse<Map<String, Object>> exportMyData() {
        return ApiResponse.success(privacyService.exportPersonalData(securityUtils.getCurrentUserId()));
    }

    @DeleteMapping("/account")
    public ApiResponse<Map<String, Object>> deleteMyAccount(
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ApiResponse.success(privacyService.erasePersonalData(securityUtils.getCurrentUserId(), reason));
    }
}
