package com.resolveai.backend.controller;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.resolveai.backend.dto.LoginRequest;
import com.resolveai.backend.dto.RegisterRequest;
import com.resolveai.backend.entity.User;
import com.resolveai.backend.service.AuthService;
import com.resolveai.backend.service.JwtService;

import jakarta.validation.Valid;
@RestController
@RequestMapping("/api/auth")
public class AuthController {

private final AuthService authService;
private final JwtService jwtService;
public AuthController(AuthService authService, JwtService jwtService) {
    this.authService = authService;
    this.jwtService = jwtService;
}
@PostMapping("/signup")
public ResponseEntity<?> signup(@Valid @RequestBody RegisterRequest request) {
    try {
        User user = authService.registerUser(request);
        return ResponseEntity.ok(Map.of(
            "message", "Account created successfully!",
            "userId", user.getId(),
            "name", user.getName(),
            "email", user.getEmail()
        ));
    } catch (RuntimeException e) {
        return ResponseEntity.badRequest().body(
            Map.of("message", e.getMessage())
        );
    }
}
@PostMapping("/login")
public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
    try {
        User user = authService.loginUser(request);
        String token = jwtService.generateToken(user.getEmail());
        return ResponseEntity.ok(Map.of(
            "message", "Login successful!",
            "userId", user.getId(),
            "name", user.getName(),
            "email", user.getEmail(),
            "token", token
        ));
    } catch (RuntimeException e) {
        return ResponseEntity.status(401).body(
            Map.of("message", e.getMessage())
        );
    }
}

}