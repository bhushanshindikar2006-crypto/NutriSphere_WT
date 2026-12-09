package com.nutrisphere.hotel.profile;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.hotel.profile.dto.*;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service @RequiredArgsConstructor
public class HotelService {
    private final HotelRepository hotelRepo;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public HotelProfileResponse getProfile(Long userId) {
        HotelProfile p = hotelRepo.findByUserId(userId).orElseGet(() -> {
            var user = userRepo.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User", userId));
            return HotelProfile.builder().user(user).hotelName(user.getFullName()).build();
        });
        return toResponse(p);
    }

    @Transactional
    public HotelProfileResponse updateProfile(Long userId, HotelProfileRequest req) {
        var user = userRepo.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User", userId));
        HotelProfile p = hotelRepo.findByUserId(userId).orElse(new HotelProfile());
        p.setUser(user);
        p.setHotelName(req.getHotelName());
        p.setHotelAddress(req.getHotelAddress());
        p.setPhoneNumber(req.getPhoneNumber());
        p.setDescription(req.getDescription());
        p.setCuisineType(req.getCuisineType());
        return toResponse(hotelRepo.save(p));
    }

    private HotelProfileResponse toResponse(HotelProfile p) {
        HotelProfileResponse r = new HotelProfileResponse();
        r.setId(p.getId()); r.setUserId(p.getUser().getId());
        r.setHotelName(p.getHotelName()); r.setHotelAddress(p.getHotelAddress());
        r.setPhoneNumber(p.getPhoneNumber()); r.setDescription(p.getDescription());
        r.setCuisineType(p.getCuisineType()); r.setActive(p.isActive());
        r.setLicenseNumber(p.getLicenseNumber()); r.setVerificationStatus(p.getVerificationStatus());
        r.setContactName(p.getUser().getFullName()); r.setEmail(p.getUser().getEmail());
        return r;
    }

    /** Admin-approved, active partner kitchens with ACTIVE accounts visible to patients. */
    @Transactional(readOnly = true)
    public java.util.List<HotelProfileResponse> listApprovedKitchens() {
        return hotelRepo.findByVerificationStatus("APPROVED").stream()
            .filter(h -> h.isActive() && h.getUser() != null && h.getUser().getStatus() == com.nutrisphere.common.enums.Status.ACTIVE)
            .map(this::toResponse)
            .collect(java.util.stream.Collectors.toList());
    }

    @Transactional(readOnly = true)
    public HotelProfileResponse getApprovedKitchen(Long hotelUserId) {
        HotelProfile p = hotelRepo.findByUserId(hotelUserId)
            .filter(h -> h.isActive() && "APPROVED".equals(h.getVerificationStatus())
                && h.getUser() != null && h.getUser().getStatus() == com.nutrisphere.common.enums.Status.ACTIVE)
            .orElseThrow(() -> new com.nutrisphere.exception.ResourceNotFoundException("Kitchen", hotelUserId));
        return toResponse(p);
    }
}
