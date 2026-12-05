package com.nutrisphere.hotel.availability;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.hotel.availability.dto.*;
import com.nutrisphere.hotel.menu.HotelMeal;
import com.nutrisphere.hotel.menu.HotelMealRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;
@Service @RequiredArgsConstructor
public class AvailabilityService {
    private final AvailabilityRepository repo;
    @Autowired(required = false)
    private HotelMealRepository mealRepo;

    @Transactional
    public AvailabilityResponse setAvailability(Long hotelUserId, AvailabilityRequest req) {
        if (req.getMealId() != null && mealRepo != null) {
            HotelMeal meal = mealRepo.findById(req.getMealId())
                .orElseThrow(() -> new ResourceNotFoundException("Meal", req.getMealId()));
            if (!meal.getHotelUserId().equals(hotelUserId)) {
                throw new ForbiddenException("Cannot configure availability for another kitchen's meal");
            }
        }
        HotelAvailability a = HotelAvailability.builder()
            .mealId(req.getMealId()).hotelUserId(hotelUserId)
            .dayOfWeek(req.getDayOfWeek()).startTime(req.getStartTime())
            .endTime(req.getEndTime()).available(req.isAvailable())
            .maxOrders(req.getMaxOrders()).build();
        return toResponse(repo.save(a));
    }
    public List<AvailabilityResponse> getForHotel(Long hotelUserId) {
        return repo.findByHotelUserIdAndAvailableTrue(hotelUserId).stream().map(this::toResponse).collect(Collectors.toList());
    }
    private AvailabilityResponse toResponse(HotelAvailability a) {
        AvailabilityResponse r = new AvailabilityResponse();
        r.setId(a.getId()); r.setMealId(a.getMealId()); r.setHotelUserId(a.getHotelUserId());
        r.setDayOfWeek(a.getDayOfWeek()); r.setStartTime(a.getStartTime()); r.setEndTime(a.getEndTime());
        r.setAvailable(a.isAvailable()); r.setMaxOrders(a.getMaxOrders());
        return r;
    }
}
