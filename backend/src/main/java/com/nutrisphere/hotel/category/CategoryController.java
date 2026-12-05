package com.nutrisphere.hotel.category;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.hotel.category.dto.*;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.List;
@RestController @RequestMapping("/api/hotel/categories") @RequiredArgsConstructor
public class CategoryController {
    private final CategoryService categoryService;
    private final SecurityUtils securityUtils;
    @PostMapping
    @PreAuthorize("hasRole('HOTEL')")
    public ApiResponse<CategoryResponse> create(@RequestBody CategoryRequest req) {
        return ApiResponse.success(categoryService.create(securityUtils.getCurrentUserId(), req));
    }
    @GetMapping
    @PreAuthorize("hasAnyRole('HOTEL', 'PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<CategoryResponse>> getAll(@RequestParam(required = false) Long hotelUserId) {
        Long targetHotelId = hotelUserId != null ? hotelUserId : securityUtils.getCurrentUserId();
        return ApiResponse.success(categoryService.getAll(targetHotelId));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('HOTEL')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        categoryService.delete(id, securityUtils.getCurrentUserId());
        return ApiResponse.success("Category removed", null);
    }
}
