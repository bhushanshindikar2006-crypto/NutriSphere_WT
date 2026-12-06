package com.nutrisphere.config;

import com.nutrisphere.security.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.*;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final AuthRateLimitFilter rateLimitFilter;
    private final CustomUserDetailsService userDetailsService;
    private final AuthenticationEntryPoint authEntryPoint;
    private final AccessDeniedHandler accessDeniedHandler;

    @Value("${app.docs.public:true}")
    private boolean publicDocs;

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtFilterRegistration(JwtAuthenticationFilter filter) {
        FilterRegistrationBean<JwtAuthenticationFilter> reg = new FilterRegistrationBean<>(filter);
        reg.setEnabled(false);
        return reg;
    }

    @Bean
    public FilterRegistrationBean<AuthRateLimitFilter> rateLimitFilterRegistration(AuthRateLimitFilter filter) {
        FilterRegistrationBean<AuthRateLimitFilter> reg = new FilterRegistrationBean<>(filter);
        reg.setEnabled(false);
        return reg;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(e -> e
                .authenticationEntryPoint(authEntryPoint)
                .accessDeniedHandler(accessDeniedHandler))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/auth/login", "/api/auth/register", "/api/auth/refresh",
                    "/api/auth/forgot-password", "/api/auth/reset-password",
                    "/api/auth/verify-email", "/api/auth/resend-verification").permitAll()
                .requestMatchers("/api/auth/2fa/**").hasAnyRole("DOCTOR", "DIETITIAN", "ADMIN")
                .requestMatchers("/api/auth/me", "/api/auth/logout").authenticated()
                .requestMatchers("/api/files/upload-license", "/api/files/public/**").permitAll()
                .requestMatchers("/api/health", "/actuator/health", "/actuator/health/**", "/actuator/info").permitAll()
                .requestMatchers("/actuator/**").hasRole("ADMIN")
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").access((authentication, ctx) ->
                    new org.springframework.security.authorization.AuthorizationDecision(
                        publicDocs || (authentication.get() != null && authentication.get().getAuthorities().stream()
                            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority())))))
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/doctors/profile", "/api/doctors/dashboard", "/api/doctors/patients/**").hasAnyRole("DOCTOR", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/doctors/directory", "/api/doctors/{id:[0-9]+}").authenticated()
                .requestMatchers("/api/dietitians/profile", "/api/dietitians/dashboard", "/api/dietitians/patients/**").hasAnyRole("DIETITIAN", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/dietitians/directory", "/api/dietitians/{id:[0-9]+}").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/hotel/meals/public", "/api/hotel/meals/available").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/hotel/meals/*").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/hotel/categories/**").hasAnyRole("HOTEL", "PATIENT", "DOCTOR", "DIETITIAN", "ADMIN")
                .requestMatchers("/api/hotel/categories/**").hasAnyRole("HOTEL", "PATIENT", "ADMIN")
                .requestMatchers("/api/hotel/meals/**").hasRole("HOTEL")
                .requestMatchers("/api/hotel/availability/**").hasRole("HOTEL")
                .requestMatchers("/api/hotel/profile/**").hasRole("HOTEL")
                .requestMatchers("/api/orders", "/api/orders/**").authenticated()
                .requestMatchers("/api/assignments/**").authenticated()
                .requestMatchers("/api/care-team/**").authenticated()
                .requestMatchers("/api/doctors/**").hasAnyRole("DOCTOR", "ADMIN")
                .requestMatchers("/api/dietitians/**").hasAnyRole("DIETITIAN", "ADMIN")
                .requestMatchers("/api/patients/**", "/api/patient/**").authenticated()
                .requestMatchers("/api/medical/**").hasAnyRole("DOCTOR", "DIETITIAN", "PATIENT", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/nutrition/progress/**").hasAnyRole("DOCTOR", "DIETITIAN", "PATIENT", "ADMIN")
                .requestMatchers("/api/nutrition/**", "/api/diet-plans/**").hasAnyRole("DOCTOR", "DIETITIAN", "PATIENT", "ADMIN")
                .requestMatchers("/api/food-logs/**").hasAnyRole("PATIENT", "DIETITIAN", "ADMIN")
                .requestMatchers("/api/water-logs/**").hasAnyRole("PATIENT", "DIETITIAN", "ADMIN")
                .requestMatchers("/api/adherence/**").hasAnyRole("DIETITIAN", "DOCTOR", "PATIENT", "ADMIN")
                .requestMatchers("/api/barriers/**").hasAnyRole("DIETITIAN", "DOCTOR", "PATIENT", "ADMIN")
                .requestMatchers("/api/reality-score/**").hasAnyRole("DIETITIAN", "DOCTOR", "PATIENT", "ADMIN")
                .requestMatchers("/api/adaptive/**").hasAnyRole("DIETITIAN", "DOCTOR", "PATIENT", "ADMIN")
                .requestMatchers("/api/home-food/**").hasAnyRole("PATIENT", "DIETITIAN", "ADMIN")
                .requestMatchers("/api/digital-twin/**").hasAnyRole("DIETITIAN", "PATIENT", "DOCTOR", "ADMIN")
                .requestMatchers("/api/ai/**").hasAnyRole("PATIENT", "DIETITIAN", "DOCTOR", "ADMIN")
                .requestMatchers("/api/notifications/**").authenticated()
                .requestMatchers("/api/files/**").authenticated()
                .requestMatchers("/api/audit/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(rateLimitFilter, JwtAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public AuthenticationManager authManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public AuthenticationProvider authProvider() {
        var provider = new org.springframework.security.authentication.dao.DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(new com.nutrisphere.security.PasswordEncoderConfig().passwordEncoder());
        return provider;
    }
}
