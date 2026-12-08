package com.nutrisphere.careteam;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByPatientUserIdAndClinicianUserIdOrderByCreatedAtAsc(Long patientUserId, Long clinicianUserId);

    List<ChatMessage> findByClinicianUserIdOrderByCreatedAtDesc(Long clinicianUserId);

    List<ChatMessage> findByPatientUserId(Long patientUserId);

    long countByRecipientUserIdAndReadFalse(Long recipientUserId);

    long countByRecipientUserIdAndSenderUserIdAndReadFalse(Long recipientUserId, Long senderUserId);

    @Modifying
    @Query("UPDATE ChatMessage m SET m.read = true, m.readAt = :now WHERE m.recipientUserId = :recipientId AND m.senderUserId = :senderId AND m.read = false")
    int markConversationRead(@Param("recipientId") Long recipientId, @Param("senderId") Long senderId, @Param("now") LocalDateTime now);
}

