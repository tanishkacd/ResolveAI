package com.resolveai.backend.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final RestClient restClient;

    public GeminiService(RestClient.Builder builder) {
        this.restClient = builder.build();
    }

    // EXISTING AI CHAT
    public String generateResponse(String prompt) {
        return callGemini(prompt);
    }

    // PROBLEM ANALYZER
    public String analyzeProblem(String problem) {

        String analyzerPrompt = """
                You are ResolveAI, an intelligent technical problem-solving assistant.

                Analyze the following problem carefully.

                PROBLEM:
                %s

                Provide your analysis using these sections:

                1. PROBLEM SUMMARY
                Explain the problem in simple language.

                2. ROOT CAUSE ANALYSIS
                Identify the most likely underlying causes.
                Distinguish confirmed causes from possibilities.

                3. POSSIBLE REASONS
                List potential reasons behind this problem.

                4. STEP-BY-STEP SOLUTION
                Provide clear, numbered steps to solve it.
                Include code examples wherever useful.

                5. PREVENTION TIPS
                Explain how to prevent this problem.

                6. FINAL RECOMMENDATION
                Give the most practical recommendation.

                Keep the explanation beginner-friendly
                and technically accurate.

                If information is insufficient,
                mention what additional details are required.
                """.formatted(problem);

        return callGemini(analyzerPrompt);
    }

    // COMMON GEMINI API METHOD
    private String callGemini(String prompt) {

        Map<String, Object> requestBody = Map.of(
            "contents", List.of(
                Map.of(
                    "parts", List.of(
                        Map.of("text", prompt)
                    )
                )
            )
        );

        Map<?, ?> response = restClient.post()
                .uri(apiUrl)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(Map.class);

        if (response == null) {
            throw new IllegalStateException(
                "Empty response from Gemini"
            );
        }

        // Check Gemini candidates
        List<?> candidates =
                (List<?>) response.get("candidates");

        if (candidates == null || candidates.isEmpty()) {

            Object feedback = response.get("promptFeedback");
            Object error = response.get("error");

            throw new IllegalStateException(
                "Gemini returned no candidates. Feedback: "
                + feedback + ", Error: " + error
            );
        }

        // Extract first candidate
        Map<?, ?> candidate =
                (Map<?, ?>) candidates.get(0);

        if (candidate == null) {
            throw new IllegalStateException(
                "Gemini returned an empty candidate"
            );
        }

        // Extract content
        Map<?, ?> content =
                (Map<?, ?>) candidate.get("content");

        if (content == null) {
            throw new IllegalStateException(
                "Gemini response has no content. Finish reason: "
                + candidate.get("finishReason")
            );
        }

        // Extract parts
        List<?> parts =
                (List<?>) content.get("parts");

        if (parts == null || parts.isEmpty()) {
            throw new IllegalStateException(
                "Gemini response has no text parts. Finish reason: "
                + candidate.get("finishReason")
            );
        }

        // Extract generated text
        StringBuilder result = new StringBuilder();

        for (Object part : parts) {

            if (part instanceof Map<?, ?> partMap) {

                Object text = partMap.get("text");

                if (text instanceof String textValue) {
                    result.append(textValue);
                }
            }
        }

        if (result.isEmpty()) {
            throw new IllegalStateException(
                "Gemini returned no readable text"
            );
        }

        return result.toString();
    }
}