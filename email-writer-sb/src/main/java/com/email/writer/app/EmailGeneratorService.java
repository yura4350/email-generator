package com.email.writer.app;

import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class EmailGeneratorService {

    private final WebClient webClient;

    public EmailGeneratorService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    @Value("${gemini.api.url:}")
    private String geminiApiUrl;

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    public String generateEmail(EmailRequest emailRequest) {
        // Build the prompt for the email generator
        String prompt = buildPrompt(emailRequest);

        if (geminiApiUrl == null || geminiApiUrl.isBlank()) {
            throw new IllegalStateException("gemini.api.url is not configured");
        }
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            throw new IllegalStateException("gemini.api.key is not configured");
        }

        // Craft a request body as per Gemini API quickstart
        Map<String, Object> requestBody = Map.of(
            "contents", new Object[] {
                Map.of(
                    "parts", new Object[] {
                        Map.of("text", prompt)
                    }
                )
            }
        );

        // Do request and get the response
        String response = webClient.post()
            .uri(geminiApiUrl)
            .header("Content-Type", "application/json")
            .header("x-goog-api-key", geminiApiKey)
            .bodyValue(requestBody)
            .retrieve()
            .bodyToMono(String.class)
            .block();

        
        // Extract response and return the response
        return extrctResponseContent(response);
    }

    private String extrctResponseContent(String response) {
        try {
            ObjectMapper objectMapper = new ObjectMapper();
            JsonNode rootNode = objectMapper.readTree(response);
            return rootNode.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();
        } catch (Exception e) {
            return "Error processing request: " + e.getMessage();
        }
    }

    private String buildPrompt(EmailRequest emailRequest) {
        String mode = emailRequest.getMode() == null || emailRequest.getMode().isBlank() ? "reply" : emailRequest.getMode();
        StringBuilder prompt = new StringBuilder();

        if ("compose".equalsIgnoreCase(mode)) {
            prompt.append("You are a helpful assistant that drafts new emails from user-provided context. ");
            prompt.append("Generate a clear, complete, and well-structured email body. ");
            prompt.append("Do not include a subject line unless explicitly instructed. Only provide the email body. ");
        } else {
            prompt.append("You are a helpful assistant that replies to emails. ");
            prompt.append("Generate a clear, complete, and well-structured reply to the provided email. ");
            prompt.append("Do not include a subject line. Only provide the reply body. ");
        }

        if (emailRequest.getTone() != null && !emailRequest.getTone().isEmpty()) {
            prompt.append("Use a ").append(emailRequest.getTone()).append(" tone. ");
        }

        if (emailRequest.getGuidance() != null && !emailRequest.getGuidance().isEmpty()) {
            prompt.append("Additional guidance from user: \"")
                  .append(emailRequest.getGuidance())
                  .append("\". ");
        }

        if (emailRequest.getEmailContent() != null && !emailRequest.getEmailContent().isEmpty()) {
            if ("compose".equalsIgnoreCase(mode)) {
                prompt.append("User-provided context for composing the email: ")
                      .append(emailRequest.getEmailContent())
                      .append(". ");
            } else {
                prompt.append("Email to reply to: ")
                      .append(emailRequest.getEmailContent())
                      .append(". ");
            }
        }

        return prompt.toString();
    }
}
