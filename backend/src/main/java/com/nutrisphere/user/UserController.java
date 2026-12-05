package com.nutrisphere.user;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.security.SecurityUtils;
import com.nutrisphere.user.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/users") @RequiredArgsConstructor
public class UserController {
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final SecurityUtils securityUtils;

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
            throw new com.nutrisphere.exception.BadRequestException("Current password incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        user.setRefreshToken(null); // Force re-authentication on other devices
        userRepository.save(user);
        return ApiResponse.success("Password changed", null);
    }
}
