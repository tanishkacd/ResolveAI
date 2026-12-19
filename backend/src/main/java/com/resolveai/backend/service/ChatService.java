package com.resolveai.backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.resolveai.backend.entity.Chat;
import com.resolveai.backend.entity.ChatMessage;
import com.resolveai.backend.entity.User;
import com.resolveai.backend.repository.ChatMessageRepository;
import com.resolveai.backend.repository.ChatRepository;
import com.resolveai.backend.repository.UserRepository;

@Service
public class ChatService {

    private final ChatRepository chatRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;

    public ChatService(
            ChatRepository chatRepository,
            ChatMessageRepository messageRepository,
            UserRepository userRepository) {
        this.chatRepository = chatRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Chat createChat(Long userId, String title) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Chat chat = new Chat();
        chat.setTitle(title);
        chat.setUser(user);

        return chatRepository.save(chat);
    }

    @Transactional
    public ChatMessage saveMessage(
            Long chatId,
            Long userId,
            String role,
            String content) {

        Chat chat = chatRepository.findByIdAndUserId(chatId, userId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        ChatMessage message = new ChatMessage();
        message.setChat(chat);
        message.setRole(role);
        message.setContent(content);

        chat.setUpdatedAt(java.time.LocalDateTime.now());

        chatRepository.save(chat);

        return messageRepository.save(message);
    }

   public List<Chat> getUserChats(Long userId) {
    return chatRepository.findByUserIdOrderByUpdatedAtDesc(userId);

}
    @Transactional
public Chat renameChat(Long chatId, Long userId, String newTitle) {

    if (newTitle == null || newTitle.isBlank()) {
        throw new IllegalArgumentException("Chat title cannot be empty");
    }

    Chat chat = chatRepository.findByIdAndUserId(chatId, userId)
            .orElseThrow(() -> new RuntimeException("Chat not found"));

    chat.setTitle(newTitle.trim());
    chat.setUpdatedAt(java.time.LocalDateTime.now());

    return chatRepository.save(chat);
}


    @Transactional
    public void deleteChat(Long chatId, Long userId) {

        Chat chat = chatRepository.findByIdAndUserId(chatId, userId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        chatRepository.delete(chat);
    }

    public List<ChatMessage> getChatMessages(Long chatId, Long userId) {

        chatRepository.findByIdAndUserId(chatId, userId)
                .orElseThrow(() -> new RuntimeException("Chat not found"));

        return messageRepository.findByChatIdOrderByCreatedAtAsc(chatId);
    }
}
