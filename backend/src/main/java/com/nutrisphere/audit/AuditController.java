package com.nutrisphere.audit;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.exception.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AuditController {
    private final AuditLogRepository repo;

    @GetMapping
    public ApiResponse<?> getLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1) {
            throw new BadRequestException("page must be >= 0 and size must be >= 1");
        }
        int boundedSize = Math.min(size, 100);
        return ApiResponse.success(repo.findAll(PageRequest.of(page, boundedSize, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }
}
