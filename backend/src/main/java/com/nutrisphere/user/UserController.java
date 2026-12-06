package com.nutrisphere.user;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.security.SecurityUtils;
import com.nutrisphere.user.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final SecurityUtils securityUtils;

    @Autowired(required = false)
    private ObjectMapper objectMapper;

    @GetMapping("/profile")
    public ApiResponse<UserResponse> getProfile() {
        var user = userRepository.findById(securityUtils.getCurrentUserId())
            .orElseThrow(() -> new ResourceNotFoundException("User", securityUtils.getCurrentUserId()));
        return ApiResponse.success(userMapper.toResponse(user));
    }

    @PutMapping("/profile")
    @Transactional
    public ApiResponse<UserResponse> updateProfile(@Valid @RequestBody UpdateUserRequest req) {
        var user = userRepository.findById(securityUtils.getCurrentUserId())
            .orElseThrow(() -> new ResourceNotFoundException("User", securityUtils.getCurrentUserId()));
        user.setFirstName(req.getFirstName());
        user.setLastName(req.getLastName());
        user.setPhoneNumber(req.getPhoneNumber());
        return ApiResponse.success(userMapper.toResponse(userRepository.save(user)));
    }

    @PostMapping("/change-password")
    @Transactional
    public ApiResponse<Void> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        var user = userRepository.findById(securityUtils.getCurrentUserId())
            .orElseThrow(() -> new ResourceNotFoundException("User", securityUtils.getCurrentUserId()));
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        user.setRefreshToken(null); // Force re-authentication on other devices
        user.setTokenVersion(user.getTokenVersion() + 1); // Revoke existing access JWTs immediately
        userRepository.save(user);
        return ApiResponse.success("Password changed", null);
    }

    @GetMapping("/preferences")
    public ApiResponse<Map<String, Object>> getPreferences() {
        var user = userRepository.findById(securityUtils.getCurrentUserId())
            .orElseThrow(() -> new ResourceNotFoundException("User", securityUtils.getCurrentUserId()));
        return ApiResponse.success(parsePreferences(user.getPreferencesJson()));
    }

    @PutMapping("/preferences")
    @Transactional
    public ApiResponse<Map<String, Object>> updatePreferences(@RequestBody Map<String, Object> updates) {
        var user = userRepository.findById(securityUtils.getCurrentUserId())
            .orElseThrow(() -> new ResourceNotFoundException("User", securityUtils.getCurrentUserId()));
        Map<String, Object> merged = new LinkedHashMap<>(parsePreferences(user.getPreferencesJson()));
        if (updates != null) {
            if (updates.containsKey("mealReminders")) merged.put("mealReminders", Boolean.TRUE.equals(updates.get("mealReminders")));
            if (updates.containsKey("waterReminders")) merged.put("waterReminders", Boolean.TRUE.equals(updates.get("waterReminders")));
            if (updates.containsKey("doctorNotes")) merged.put("doctorNotes", Boolean.TRUE.equals(updates.get("doctorNotes")));
            if (updates.containsKey("orderUpdates")) merged.put("orderUpdates", Boolean.TRUE.equals(updates.get("orderUpdates")));
            if (updates.containsKey("unitSystem") && updates.get("unitSystem") != null) {
                String unit = String.valueOf(updates.get("unitSystem")).trim().toLowerCase();
                if (!"metric".equals(unit) && !"imperial".equals(unit)) {
                    throw new BadRequestException("unitSystem must be 'metric' or 'imperial'");
                }
                merged.put("unitSystem", unit);
            }
        }
        try {
            ObjectMapper om = objectMapper != null ? objectMapper : new ObjectMapper();
            user.setPreferencesJson(om.writeValueAsString(merged));
            userRepository.save(user);
            return ApiResponse.success("Preferences saved", merged);
        } catch (Exception e) {
            throw new BadRequestException("Unable to persist preferences");
        }
    }

    private Map<String, Object> parsePreferences(String rawJson) {
        Map<String, Object> defaults = new LinkedHashMap<>();
        defaults.put("mealReminders", true);
        defaults.put("waterReminders", true);
        defaults.put("doctorNotes", true);
        defaults.put("orderUpdates", true);
        defaults.put("unitSystem", "metric");
        if (rawJson == null || rawJson.isBlank()) {
            return defaults;
        }
        try {
            ObjectMapper om = objectMapper != null ? objectMapper : new ObjectMapper();
            Map<String, Object> parsed = om.readValue(rawJson, new TypeReference<>() {});
            if (parsed != null) {
                defaults.putAll(parsed);
            }
        } catch (Exception ignored) {}
        return defaults;
    }
}
