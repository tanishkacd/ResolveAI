package com.resolveai.backend.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.resolveai.backend.dto.ChangePasswordRequest;
import com.resolveai.backend.dto.UpdateProfileRequest;
import com.resolveai.backend.entity.User;
import com.resolveai.backend.repository.UserRepository;
import com.resolveai.backend.service.JwtService;

@RestController
@RequestMapping("/api/user")
public class UserController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService JwtService;

    public UserController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.JwtService = jwtService;
    }

    // GET USER PROFILE
    @GetMapping("/profile")
    public ResponseEntity<?> getUserProfile(
            Authentication authentication) {

        User user = userRepository.findByEmail(authentication.getName())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "User not found"));
        }

        return ResponseEntity.ok(Map.of(
                "message", "Profile fetched successfully",
                "name", user.getName() == null ? "" : user.getName(),
                "email", user.getEmail()
        ));
    }

    // UPDATE USER PROFILE
    @PutMapping("/profile")


    public ResponseEntity<?> updateProfile(
        @RequestBody UpdateProfileRequest request,
        Authentication authentication) {

    User user = userRepository.findByEmail(authentication.getName())
            .orElse(null);

    if (user == null) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found"));
    }

    if (request.getName() == null || request.getName().isBlank()) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "Name cannot be empty"));
    }

    if (request.getEmail() == null || request.getEmail().isBlank()) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "Email cannot be empty"));
    }

    String newEmail = request.getEmail().trim().toLowerCase();

    if (!newEmail.equalsIgnoreCase(user.getEmail())
            && userRepository.existsByEmail(newEmail)) {

        return ResponseEntity.badRequest()
                .body(Map.of("error", "Email is already registered"));
    }

    user.setName(request.getName().trim());
    user.setEmail(newEmail);

    userRepository.save(user);

    String newToken = JwtService.generateToken(user.getEmail());

    return ResponseEntity.ok(Map.of(
            "message", "Profile updated successfully",
            "name", user.getName(),
            "email", user.getEmail(),
            "token", newToken
    ));
}


    // CHANGE PASSWORD
    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody ChangePasswordRequest request,
            Authentication authentication) {

        if (request.getCurrentPassword() == null ||
                request.getNewPassword() == null ||
                request.getNewPassword().length() < 8) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "New password must contain at least 8 characters"
                    ));
        }

        User user = userRepository.findByEmail(authentication.getName())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "User not found"));
        }

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPassword())) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Current password is incorrect"));
        }

        user.setPassword(
                passwordEncoder.encode(request.getNewPassword())
        );

        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Password changed successfully"
        ));
    }
}