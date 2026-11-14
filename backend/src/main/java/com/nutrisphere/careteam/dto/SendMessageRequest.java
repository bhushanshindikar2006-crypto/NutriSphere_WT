package com.nutrisphere.careteam.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class SendMessageRequest {

    @NotNull(message = "Recipient user ID is required")
    private Long recipientUserId;

    @NotBlank(message = "Message content cannot be blank")
    @Size(max = 4000, message = "Message content must not exceed 4000 characters")
    private String content;
}

