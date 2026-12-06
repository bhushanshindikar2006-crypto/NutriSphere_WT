package com.nutrisphere.hotel.order;

import com.nutrisphere.exception.*;
import com.nutrisphere.hotel.menu.HotelMeal;
import com.nutrisphere.hotel.order.dto.*;
import com.nutrisphere.notification.*;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final HotelOrderRepository orderRepo;
    private final HotelOrderItemRepository itemRepo;
    private final OrderStatusHistoryRepository historyRepo;
    private final NotificationService notifService;
    private final com.nutrisphere.hotel.menu.HotelMealRepository mealRepo;
    private final PatientRepository patientRepository;
    private final com.nutrisphere.nutrition.safety.AllergenSafetyService allergenSafetyService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.hotel.profile.HotelRepository hotelRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.user.UserRepository userRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.hotel.availability.AvailabilityRepository availabilityRepo;

    @Transactional
    public OrderResponse placeOrder(Long patientUserId, OrderRequest req) {
        if (req.getItems() == null || req.getItems().isEmpty()) {
            throw new BadRequestException("Order must contain at least one item");
        }
        if (req.getDeliveryAddress() == null || req.getDeliveryAddress().isBlank()) {
            throw new BadRequestException("Delivery address is required");
        }

        Long hotelUid = null;
        double total = 0.0;
        PatientProfile patientProfile = patientRepository.findByUserId(patientUserId).orElse(null);

        for (var ir : req.getItems()) {
            if (ir.getMealId() == null) {
                throw new BadRequestException("Every order item must contain a mealId");
            }
            if (ir.getQuantity() == null || ir.getQuantity() <= 0) {
                throw new BadRequestException("Quantity must be greater than zero");
            }

            HotelMeal meal = mealRepo.findById(ir.getMealId())
                .orElseThrow(() -> new ResourceNotFoundException("Meal", ir.getMealId()));

            if (!meal.isAvailable()) {
                throw new BadRequestException("Meal is currently unavailable: " + meal.getName());
            }
            assertMealCompatibleWithPatient(meal, patientProfile);

            if (hotelUid == null) {
                hotelUid = meal.getHotelUserId();
            } else if (!hotelUid.equals(meal.getHotelUserId())) {
                throw new BadRequestException("All order items must belong to the same hotel");
            }

            // Never trust client-supplied name or price.
            ir.setMealName(meal.getName());
            ir.setUnitPrice(meal.getPrice() != null ? meal.getPrice() : 0.0);
            total += ir.getQuantity() * ir.getUnitPrice();
        }

        if (hotelUid == null) {
            throw new BadRequestException("Hotel could not be determined from the selected meals");
        }
        if (hotelRepository != null) {
            var kitchen = hotelRepository.findByUserId(hotelUid).orElse(null);
            if (kitchen == null || !kitchen.isActive() || !"APPROVED".equalsIgnoreCase(kitchen.getVerificationStatus())) {
                throw new BadRequestException("Selected kitchen is not verified or currently inactive");
            }
        }
        if (userRepository != null) {
            var kitchenUser = userRepository.findById(hotelUid).orElse(null);
            if (kitchenUser == null || kitchenUser.getStatus() != com.nutrisphere.common.enums.Status.ACTIVE) {
                throw new BadRequestException("Selected kitchen account is not active");
            }
        }

        // Duplicate order protection within a 60-second window (same patient + hotel + items)
        var recentOrders = orderRepo.findByPatientUserIdAndHotelUserIdAndCreatedAtAfter(
            patientUserId, hotelUid, java.time.LocalDateTime.now().minusSeconds(60));
        if (recentOrders != null && !recentOrders.isEmpty()) {
            String incomingSig = buildItemSignature(req.getItems());
            for (HotelOrder prev : recentOrders) {
                if (prev.getStatus() == OrderStatus.CANCELLED) continue;
                var prevItems = itemRepo.findByOrderId(prev.getId());
                String prevSig = prevItems.stream()
                    .sorted(java.util.Comparator.comparing(HotelOrderItem::getMealId, java.util.Comparator.nullsFirst(Long::compareTo)))
                    .map(pi -> pi.getMealId() + ":" + pi.getQuantity())
                    .collect(Collectors.joining(","));
                if (incomingSig.equals(prevSig)) {
                    throw new DuplicateResourceException("Identical order was just submitted. Please check your active orders before retrying.");
                }
            }
        }

        // Enforce HotelAvailability schedules & max-order caps when configured for a meal
        if (availabilityRepo != null) {
            enforceAvailabilityRules(hotelUid, req.getItems());
        }

        HotelOrder order = HotelOrder.builder()
            .patientUserId(patientUserId)
            .hotelUserId(hotelUid)
            .totalAmount(total)
            .deliveryAddress(req.getDeliveryAddress().trim())
            .specialInstructions(req.getSpecialInstructions())
            .build();
        order = orderRepo.save(order);

        for (var ir : req.getItems()) {
            HotelOrderItem item = HotelOrderItem.builder()
                .order(order)
                .mealId(ir.getMealId())
                .mealName(ir.getMealName())
                .quantity(ir.getQuantity())
                .unitPrice(ir.getUnitPrice())
                .totalPrice(ir.getQuantity() * ir.getUnitPrice())
                .build();
            itemRepo.save(item);
        }

        historyRepo.save(OrderStatusHistory.builder()
            .orderId(order.getId())
            .status(OrderStatus.PENDING)
            .notes("Order placed")
            .changedByUserId(patientUserId)
            .build());

        notifService.send(hotelUid, NotificationType.ORDER_UPDATE, "New Order",
            "New order #" + order.getId() + " received", "ORDER", order.getId());

        return toResponse(order);
    }

    private void assertMealCompatibleWithPatient(HotelMeal meal, PatientProfile profile) {
        if (profile == null) return;

        String restrictions = ((profile.getDietaryRestrictions() != null ? profile.getDietaryRestrictions() : "") + " "
            + (profile.getDietaryPreference() != null ? profile.getDietaryPreference() : "")).toLowerCase(java.util.Locale.ROOT);
        String normalized = restrictions.replace('_', ' ').replace('-', ' ');
        if (normalized.contains("vegan") && !Boolean.TRUE.equals(meal.getVegan())) {
            throw new BadRequestException("Meal conflicts with the patient's vegan dietary restriction");
        }
        boolean mentionsNonVeg = normalized.contains("non veg") || normalized.contains("nonveg");
        boolean isStrictVeg = !mentionsNonVeg
            && (normalized.contains("vegetarian") || normalized.contains("jain"));
        if (isStrictVeg && !Boolean.TRUE.equals(meal.getVegetarian())) {
            throw new BadRequestException("Meal conflicts with the patient's vegetarian dietary restriction");
        }

        allergenSafetyService.validateHotelMealAgainstPatientAllergies(meal, profile.getAllergies());
    }

    @Transactional
    public OrderResponse updateStatus(Long orderId, Long hotelUserId, OrderStatusRequest req) {
        if (req.getStatus() == null) {
            throw new BadRequestException("Order status is required");
        }

        HotelOrder order = orderRepo.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        if (!order.getHotelUserId().equals(hotelUserId)) {
            throw new ForbiddenException("Not your order");
        }

        assertValidTransition(order.getStatus(), req.getStatus());

        order.setStatus(req.getStatus());
        orderRepo.save(order);

        historyRepo.save(OrderStatusHistory.builder()
            .orderId(orderId)
            .status(req.getStatus())
            .notes(req.getNotes())
            .changedByUserId(hotelUserId)
            .build());

        notifService.send(order.getPatientUserId(), NotificationType.ORDER_UPDATE,
            "Order Update", "Your order #" + orderId + " is now: " + req.getStatus().name(),
            "ORDER", orderId);

        return toResponse(order);
    }

    @Transactional
    public OrderResponse cancelOrderByPatient(Long orderId, Long patientUserId, String notes) {
        HotelOrder order = orderRepo.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        if (!order.getPatientUserId().equals(patientUserId)) {
            throw new ForbiddenException("Not your order");
        }
        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new BadRequestException("Order can only be cancelled while PENDING or CONFIRMED");
        }
        order.setStatus(OrderStatus.CANCELLED);
        orderRepo.save(order);
        historyRepo.save(OrderStatusHistory.builder()
            .orderId(orderId)
            .status(OrderStatus.CANCELLED)
            .notes(notes)
            .changedByUserId(patientUserId)
            .build());
        notifService.send(order.getHotelUserId(), NotificationType.ORDER_UPDATE,
            "Order Cancelled", "Order #" + orderId + " was cancelled by the patient.", "ORDER", orderId);
        return toResponse(order);
    }

    private void assertValidTransition(OrderStatus from, OrderStatus to) {
        if (from == to) {
            throw new BadRequestException("Order is already in status " + from);
        }
        if (from == null) return;
        boolean allowed = switch (from) {
            case PENDING -> to == OrderStatus.CONFIRMED || to == OrderStatus.PREPARING || to == OrderStatus.CANCELLED;
            case CONFIRMED -> to == OrderStatus.PREPARING || to == OrderStatus.READY || to == OrderStatus.CANCELLED;
            case PREPARING -> to == OrderStatus.READY || to == OrderStatus.DELIVERED || to == OrderStatus.COMPLETED || to == OrderStatus.CANCELLED;
            case READY -> to == OrderStatus.DELIVERED || to == OrderStatus.COMPLETED;
            case DELIVERED -> to == OrderStatus.COMPLETED;
            case COMPLETED, CANCELLED -> false;
        };
        if (!allowed) {
            throw new BadRequestException("Invalid order status transition from " + from + " to " + to);
        }
    }

    public List<OrderResponse> getPatientOrders(Long patientUserId) {
        return toResponseList(orderRepo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId));
    }

    public List<OrderResponse> getHotelOrders(Long hotelUserId) {
        return toResponseList(orderRepo.findByHotelUserIdOrderByCreatedAtDesc(hotelUserId));
    }

    public List<OrderResponse> getAllOrders() {
        return toResponseList(orderRepo.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")));
    }

    public OrderResponse getById(Long id, Long userId) {
        HotelOrder order = orderRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", id));

        if (!order.getPatientUserId().equals(userId) && !order.getHotelUserId().equals(userId)) {
            throw new ForbiddenException("Not your order");
        }
        return toResponse(order);
    }

    private String buildItemSignature(List<OrderItemRequest> items) {
        return items.stream()
            .sorted(java.util.Comparator.comparing(OrderItemRequest::getMealId, java.util.Comparator.nullsFirst(Long::compareTo)))
            .map(i -> i.getMealId() + ":" + i.getQuantity())
            .collect(Collectors.joining(","));
    }

    private void enforceAvailabilityRules(Long hotelUid, List<OrderItemRequest> items) {
        java.time.LocalDate today = java.time.LocalDate.now();
        String todayDow = today.getDayOfWeek().name();
        java.time.LocalTime nowTime = java.time.LocalTime.now();

        for (OrderItemRequest ir : items) {
            var rules = availabilityRepo.findByMealIdAndAvailableTrue(ir.getMealId());
            if (rules == null || rules.isEmpty()) continue;

            boolean matchedSchedule = rules.stream().anyMatch(r -> {
                boolean dayMatch = r.getDayOfWeek() == null || r.getDayOfWeek().isBlank()
                    || "ALL".equalsIgnoreCase(r.getDayOfWeek().trim())
                    || r.getDayOfWeek().trim().equalsIgnoreCase(todayDow)
                    || todayDow.startsWith(r.getDayOfWeek().trim().toUpperCase(java.util.Locale.ROOT));
                if (!dayMatch) return false;
                if (r.getStartTime() != null && !r.getStartTime().isBlank() && r.getEndTime() != null && !r.getEndTime().isBlank()) {
                    try {
                        java.time.LocalTime st = java.time.LocalTime.parse(r.getStartTime().trim());
                        java.time.LocalTime en = java.time.LocalTime.parse(r.getEndTime().trim());
                        return !nowTime.isBefore(st) && !nowTime.isAfter(en);
                    } catch (Exception ignored) {
                        return true;
                    }
                }
                return true;
            });
            if (!matchedSchedule) {
                throw new BadRequestException("Selected meal is outside its scheduled kitchen service window");
            }
            OptionalMaxCapCheck:
            for (var r : rules) {
                if (r.getMaxOrders() != null && r.getMaxOrders() > 0) {
                    long todayCount = orderRepo.countByHotelUserIdAndCreatedAtBetweenAndStatusNot(
                        hotelUid, today.atStartOfDay(), today.plusDays(1).atStartOfDay(), OrderStatus.CANCELLED);
                    if (todayCount >= r.getMaxOrders()) {
                        throw new BadRequestException("Kitchen daily order capacity reached for this meal window");
                    }
                    break OptionalMaxCapCheck;
                }
            }
        }
    }

    private List<OrderResponse> toResponseList(List<HotelOrder> orders) {
        if (orders == null || orders.isEmpty()) return java.util.Collections.emptyList();
        return orders.stream().map(this::toResponse).collect(Collectors.toList());
    }

    private OrderResponse toResponse(HotelOrder o) {
        OrderResponse r = new OrderResponse();
        r.setId(o.getId());
        r.setPatientUserId(o.getPatientUserId());
        if (userRepository != null && o.getPatientUserId() != null) {
            userRepository.findById(o.getPatientUserId()).ifPresent(u -> r.setPatientName(u.getFullName()));
        }
        r.setHotelUserId(o.getHotelUserId());
        if (hotelRepository != null && o.getHotelUserId() != null) {
            hotelRepository.findByUserId(o.getHotelUserId()).ifPresent(h -> r.setHotelName(h.getHotelName()));
        }
        r.setStatus(o.getStatus());
        r.setTotalAmount(o.getTotalAmount());
        r.setDeliveryAddress(o.getDeliveryAddress());
        r.setSpecialInstructions(o.getSpecialInstructions());
        r.setCreatedAt(o.getCreatedAt());
        r.setItems(itemRepo.findByOrderId(o.getId()).stream().map(i -> {
            OrderResponse.OrderItemResponse ir = new OrderResponse.OrderItemResponse();
            ir.setId(i.getId());
            ir.setMealId(i.getMealId());
            ir.setMealName(i.getMealName());
            ir.setQuantity(i.getQuantity());
            ir.setUnitPrice(i.getUnitPrice());
            ir.setTotalPrice(i.getTotalPrice());
            return ir;
        }).collect(Collectors.toList()));
        return r;
    }
}
