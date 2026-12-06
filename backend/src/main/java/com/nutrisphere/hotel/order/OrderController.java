package com.nutrisphere.hotel.order;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.hotel.order.dto.*;
import com.nutrisphere.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/orders") @RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;
    private final SecurityUtils securityUtils;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private OrderStatusService orderStatusService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<OrderResponse> placeOrder(@Valid @RequestBody OrderRequest req) {
        return ApiResponse.success(orderService.placeOrder(securityUtils.getCurrentUserId(), req));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PATIENT', 'HOTEL', 'ADMIN')")
    public ApiResponse<List<OrderResponse>> getOrders() {
        if (securityUtils.hasRole("ADMIN")) {
            return ApiResponse.success(orderService.getAllOrders());
        }
        if (securityUtils.hasRole("HOTEL")) {
            return ApiResponse.success(orderService.getHotelOrders(securityUtils.getCurrentUserId()));
        }
        return ApiResponse.success(orderService.getPatientOrders(securityUtils.getCurrentUserId()));
    }

    @GetMapping({"/my", "/my-orders"})
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<List<OrderResponse>> getMyOrders() {
        return ApiResponse.success(orderService.getPatientOrders(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/hotel")
    @PreAuthorize("hasRole('HOTEL')")
    public ApiResponse<List<OrderResponse>> getHotelOrders() {
        return ApiResponse.success(orderService.getHotelOrders(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<OrderResponse> getById(@PathVariable Long id) {
        return ApiResponse.success(orderService.getById(id, securityUtils.getCurrentUserId()));
    }

    @RequestMapping(value = "/{id}/status", method = {RequestMethod.PATCH, RequestMethod.PUT})
    @PreAuthorize("hasRole('HOTEL')")
    public ApiResponse<OrderResponse> updateStatus(@PathVariable Long id,
            @RequestBody OrderStatusRequest req) {
        return ApiResponse.success(orderService.updateStatus(id, securityUtils.getCurrentUserId(), req));
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("hasAnyRole('PATIENT', 'HOTEL', 'ADMIN')")
    public ApiResponse<List<OrderHistoryResponse>> getOrderHistory(@PathVariable Long id) {
        if (!securityUtils.hasRole("ADMIN")) {
            orderService.getById(id, securityUtils.getCurrentUserId());
        }
        return ApiResponse.success(orderStatusService != null ? orderStatusService.getHistory(id) : List.of());
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<OrderResponse> cancelOrder(@PathVariable Long id,
            @RequestBody(required = false) OrderStatusRequest req) {
        String notes = req != null && req.getNotes() != null ? req.getNotes() : "Cancelled by patient";
        return ApiResponse.success(orderService.cancelOrderByPatient(id, securityUtils.getCurrentUserId(), notes));
    }
}
