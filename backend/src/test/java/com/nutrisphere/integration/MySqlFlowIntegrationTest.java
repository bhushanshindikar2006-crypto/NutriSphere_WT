package com.nutrisphere.integration;

import com.nutrisphere.medical.laboratory.LaboratoryReport;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Full MySQL 8.0 + Flyway (V1..V22) integration test via Testcontainers.
 * Automatically skipped when Docker daemon is absent (`disabledWithoutDocker = true`).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class MySqlFlowIntegrationTest {

    @Container
    static final MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0")
        .withDatabaseName("nutrisphere")
        .withUsername("test")
        .withPassword("test");

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("app.jwt.secret", () -> "testcontainers-mysql-integration-signing-key-32bytes");
        registry.add("nutrisphere.ai.enabled", () -> "false");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LaboratoryReportRepository labReportRepository;

    @Test
    void flywayMigrationsBootCleanlyOnMysqlAndServeActuatorHealth() throws Exception {
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
        assertNotNull(userRepository);
        LaboratoryReport saved = labReportRepository.save(LaboratoryReport.builder()
            .patientUserId(1L)
            .title("MySQL Container Smoke Panel")
            .reportDate(LocalDate.now())
            .extractionStatus("CONFIRMED")
            .build());
        assertNotNull(saved.getId());
    }
}
