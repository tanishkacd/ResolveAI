package com.resolveai.backend.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.resolveai.backend.entity.Chat;
import com.resolveai.backend.entity.User;
import com.resolveai.backend.repository.UserRepository;
import com.resolveai.backend.service.ChatService;
import com.resolveai.backend.service.GeminiService;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "http://localhost:5173")
public class AIController {

    private final GeminiService geminiService;
    private final ChatService chatService;
    private final UserRepository userRepository;

    public AIController(
            GeminiService geminiService,
            ChatService chatService,
            UserRepository userRepository) {

        this.geminiService = geminiService;
        this.chatService = chatService;
        this.userRepository = userRepository;
    }

    // AI CHAT WITH POSTGRESQL PERSISTENCE
    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(
            @RequestBody ChatRequest request,
            Authentication authentication) {

        String prompt = request.prompt();

        if (prompt == null || prompt.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Prompt cannot be empty")
            );
        }

        // Identify logged-in user using JWT
        User user = userRepository.findByEmail(
                authentication.getName()
        ).orElseThrow(() ->
                new RuntimeException("User not found"));

        Long userId = user.getId();

        // Create a new conversation if chatId is absent
        Chat chat;

        if (request.chatId() == null) {

            String title = prompt.length() > 50
                    ? prompt.substring(0, 50) + "..."
                    : prompt;

            chat = chatService.createChat(userId, title);

        } else {

            chat = null;
        }

        Long chatId = chat != null
                ? chat.getId()
                : request.chatId();

        // Save user message
        chatService.saveMessage(
                chatId,
                userId,
                "user",
                prompt
        );

        // Generate Gemini response
        String response = geminiService.generateResponse(prompt);

        // Save Gemini response
        chatService.saveMessage(
                chatId,
                userId,
                "assistant",
                response
        );

        return ResponseEntity.ok(
                Map.of(
                        "response", response,
                        "chatId", chatId
                )
        );
    }

    // PROBLEM ANALYZER
    @PostMapping("/analyze")
    public ResponseEntity<Map<String, String>> analyzeProblem(
            @RequestBody Map<String, String> request) {

        String problem = request.get("problem");

        if (problem == null || problem.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "error",
                            "Problem description cannot be empty"
                    )
            );
        }

        String analysis =
                geminiService.analyzeProblem(problem);

        return ResponseEntity.ok(
                Map.of("response", analysis)
        );
    }

    public record ChatRequest(
            String prompt,
            Long chatId
    ) {}
}