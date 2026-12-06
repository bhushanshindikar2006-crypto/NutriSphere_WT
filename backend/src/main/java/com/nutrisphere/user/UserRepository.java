package com.nutrisphere.user;

import com.nutrisphere.common.enums.Status;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    Optional<User> findByPasswordResetToken(String token);
    Optional<User> findByEmailVerifyToken(String token);
    Optional<User> findByRefreshToken(String token);
    List<User> findByStatus(Status status);
    long countByStatus(Status status);
    long countByRoleAndStatus(Role role, Status status);
}
