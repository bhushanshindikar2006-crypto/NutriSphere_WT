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
        // Upsert existing rule for (hotelUserId, mealId, dayOfWeek) so duplicates don't accumulate
        HotelAvailability a = repo.findByHotelUserId(hotelUserId).stream()
            .filter(ex -> java.util.Objects.equals(ex.getMealId(), req.getMealId())
                && ((ex.getDayOfWeek() == null && req.getDayOfWeek() == null)
                    || (ex.getDayOfWeek() != null && ex.getDayOfWeek().equalsIgnoreCase(req.getDayOfWeek()))))
            .findFirst()
            .orElseGet(() -> HotelAvailability.builder().mealId(req.getMealId()).hotelUserId(hotelUserId).build());
        a.setDayOfWeek(req.getDayOfWeek());
        a.setStartTime(req.getStartTime());
        a.setEndTime(req.getEndTime());
        a.setAvailable(req.isAvailable());
        a.setMaxOrders(req.getMaxOrders());
        return toResponse(repo.save(a));
    }

    @Transactional
    public AvailabilityResponse updateAvailability(Long id, Long hotelUserId, AvailabilityRequest req) {
        HotelAvailability a = repo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Availability", id));
        if (!a.getHotelUserId().equals(hotelUserId)) {
            throw new ForbiddenException("Cannot modify another kitchen's availability");
        }
        if (req.getDayOfWeek() != null) a.setDayOfWeek(req.getDayOfWeek());
        if (req.getStartTime() != null) a.setStartTime(req.getStartTime());
        if (req.getEndTime() != null) a.setEndTime(req.getEndTime());
        a.setAvailable(req.isAvailable());
        if (req.getMaxOrders() != null) a.setMaxOrders(req.getMaxOrders());
        return toResponse(repo.save(a));
    }

    @Transactional
    public void deleteAvailability(Long id, Long hotelUserId) {
        HotelAvailability a = repo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Availability", id));
        if (!a.getHotelUserId().equals(hotelUserId)) {
            throw new ForbiddenException("Cannot delete another kitchen's availability");
        }
        repo.delete(a);
    }

    public List<AvailabilityResponse> getForHotel(Long hotelUserId) {
        return repo.findByHotelUserId(hotelUserId).stream().map(this::toResponse).collect(Collectors.toList());
    }
    private AvailabilityResponse toResponse(HotelAvailability a) {
        AvailabilityResponse r = new AvailabilityResponse();
        r.setId(a.getId()); r.setMealId(a.getMealId()); r.setHotelUserId(a.getHotelUserId());
        r.setDayOfWeek(a.getDayOfWeek()); r.setStartTime(a.getStartTime()); r.setEndTime(a.getEndTime());
        r.setAvailable(a.isAvailable()); r.setMaxOrders(a.getMaxOrders());
        return r;
    }
}
