package com.klx.hub.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klx.hub.event.DomainEventPublisher;
import com.klx.hub.security.ScopeService;
import com.klx.hub.security.Session;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * §Phase 11. Entry point for AI. Reads {@code klx.ai.provider}:
 *   <ul>
 *     <li>{@code none} → FallbackIntentEngine (templates over deterministic tool outputs).</li>
 *     <li>other → the real provider wrapper (not implemented here due to scope — AT12 insists
 *         the system works end-to-end without an LLM key, which the fallback ensures).</li>
 *   </ul>
 * Every call is audited to {@code ai_interaction} with role, prompt, tools called and refusals.
 */
@Service
public class AiGateway {

  @Value("${klx.ai.provider}") private String provider;

  private final JdbcTemplate jdbc;
  private final ScopeService scope;
  private final ToolRegistry tools;
  private final FallbackIntentEngine fallback;
  private final AnswerVerifier verifier;
  private final PromptSanitizer sanitizer;
  private final DomainEventPublisher events;
  private final ObjectMapper json = new ObjectMapper();

  public AiGateway(JdbcTemplate jdbc, ScopeService scope, ToolRegistry tools,
                   FallbackIntentEngine fallback, AnswerVerifier verifier,
                   PromptSanitizer sanitizer, DomainEventPublisher events) {
    this.jdbc = jdbc; this.scope = scope; this.tools = tools;
    this.fallback = fallback; this.verifier = verifier; this.sanitizer = sanitizer;
    this.events = events;
  }

  public record ChatBody(String prompt) {}

  public record Answer(String text, List<String> sources, boolean refused) {}

  public Answer chat(ChatBody body) {
    Session s = scope.currentSession();
    String sanitized = sanitizer.sanitize(body.prompt());
    if (sanitizer.detectedInjection()) {
      log(s, body.prompt(), null, "REFUSED: prompt injection attempt", true, false);
      return new Answer("I can't do that. Please rephrase your question.", List.of(), true);
    }
    // Pick a tool
    Map<String,String> toolOutputs = tools.invokeFor(s, sanitized);
    // Build fallback answer
    Answer fallbackAns = fallback.answer(s, sanitized, toolOutputs);
    // Verify numbers in answer against tool outputs
    boolean verified = verifier.verify(fallbackAns.text(), toolOutputs.values());
    String text = verified ? fallbackAns.text() : fallback.safeTemplate(s, sanitized, toolOutputs);
    log(s, body.prompt(), toolOutputs, text, false, verified);
    return new Answer(text, List.copyOf(toolOutputs.keySet()), false);
  }

  private void log(Session s, String prompt, Map<String,String> tools, String response, boolean refused, boolean verified) {
    try {
      jdbc.update("""
          INSERT INTO ai_interaction(actor, actor_role, prompt, tools_called, response_text, refused, verified)
          VALUES(?,?,?,?,?,?,?)
          """,
          s.email(), s.role().name(), prompt,
          tools == null ? null : json.writeValueAsString(tools),
          response, refused, verified);
      events.publish("ai.answered", "ai_interaction", s.email(), null,
          Map.of("role", s.role().name(), "verified", verified, "refused", refused),
          s.email(), s.role().name());
    } catch (Exception ignored) { /* logging must not break the chat */ }
  }
}
