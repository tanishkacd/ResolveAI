package com.resolveai.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.resolveai.backend.entity.ChatMessage;

public interface ChatMessageRepository
        extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByChatIdOrderByCreatedAtAsc(Long chatId);

}
