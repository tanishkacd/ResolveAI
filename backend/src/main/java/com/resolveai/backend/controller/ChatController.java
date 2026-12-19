package com.resolveai.backend.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.resolveai.backend.entity.Chat;
import com.resolveai.backend.entity.ChatMessage;
import com.resolveai.backend.entity.User;
import com.resolveai.backend.repository.UserRepository;
import com.resolveai.backend.service.ChatService;

@RestController
@RequestMapping("/api/chats")
public class ChatController {

    private final ChatService chatService;
    private final UserRepository userRepository;

    public ChatController(
            ChatService chatService,
            UserRepository userRepository) {
        this.chatService = chatService;
        this.userRepository = userRepository;
    }

    private Long getUserId(Authentication authentication) {

        User user = userRepository.findByEmail(
                authentication.getName()
        ).orElseThrow(() ->
                new RuntimeException("User not found"));

        return user.getId();
    }

    // CREATE CHAT
    @PostMapping
    public ResponseEntity<?> createChat(
            @RequestBody CreateChatRequest request,
            Authentication authentication) {

        Long userId = getUserId(authentication);

        String title = request.title();

        if (title == null || title.isBlank()) {
            title = "New Conversation";
        }

        Chat chat = chatService.createChat(userId, title);

       return ResponseEntity.ok(
        new ChatResponse(
                chat.getId(),
                chat.getTitle(),
                chat.getCreatedAt(),
                chat.getUpdatedAt()
        )
);
    }

    // GET ALL CHATS
    @GetMapping
    public ResponseEntity<List<ChatResponse>> getChats(
            Authentication authentication) {

        Long userId = getUserId(authentication);

        List<ChatResponse> chats = chatService
                .getUserChats(userId)
                .stream()
                .map(chat -> new ChatResponse(
                        chat.getId(),
                        chat.getTitle(),
                        chat.getCreatedAt(),
                        chat.getUpdatedAt()
                ))
                .toList();

        return ResponseEntity.ok(chats);
    }

    // GET CHAT MESSAGES
    @GetMapping("/{chatId}/messages")
    public ResponseEntity<List<MessageResponse>> getMessages(
            @PathVariable Long chatId,
            Authentication authentication) {

        Long userId = getUserId(authentication);

        List<MessageResponse> messages = chatService
                .getChatMessages(chatId, userId)
                .stream()
                .map(message -> new MessageResponse(
                        message.getId(),
                        message.getRole(),
                        message.getContent(),
                        message.getCreatedAt()
                ))
                .toList();

        return ResponseEntity.ok(messages);
    }

    // SAVE USER MESSAGE
    @PostMapping("/{chatId}/messages")
    public ResponseEntity<?> saveMessage(
            @PathVariable Long chatId,
            @RequestBody SaveMessageRequest request,
            Authentication authentication) {

        if (request.content() == null ||
                request.content().isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        Long userId = getUserId(authentication);

        ChatMessage message = chatService.saveMessage(
                chatId,
                userId,
                "user",
                request.content()
        );

        return ResponseEntity.ok(
                new MessageResponse(
                        message.getId(),
                        message.getRole(),
                        message.getContent(),
                        message.getCreatedAt()
                )
        );
    }

    // RENAME CHAT
@PutMapping("/{chatId}/rename")
public ResponseEntity<?> renameChat(
        @PathVariable Long chatId,
        @RequestBody RenameChatRequest request,
        Authentication authentication) {

    if (request.title() == null || request.title().isBlank()) {
        return ResponseEntity.badRequest()
                .body("Chat title cannot be empty");
    }

    Long userId = getUserId(authentication);

    Chat chat = chatService.renameChat(
            chatId,
            userId,
            request.title()
    );

    return ResponseEntity.ok(
        new ChatResponse(
                chat.getId(),
                chat.getTitle(),
                chat.getCreatedAt(),
                chat.getUpdatedAt()
        )
);
}

    // DELETE CHAT
    @DeleteMapping("/{chatId}")
    public ResponseEntity<Void> deleteChat(
            @PathVariable Long chatId,
            Authentication authentication) {

        Long userId = getUserId(authentication);

        chatService.deleteChat(chatId, userId);

        return ResponseEntity.noContent().build();
    }

    public record CreateChatRequest(String title) {}

    public record SaveMessageRequest(String content) {}

    public record RenameChatRequest(String title) {}

    public record ChatResponse(
            Long id,
            String title,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record MessageResponse(
            Long id,
            String role,
            String content,
            LocalDateTime createdAt
    ) {}
}