package com.klx.hub.approval;

import com.klx.hub.event.DomainEventPublisher;
import com.klx.hub.security.Role;
import com.klx.hub.security.ScopeService;
import com.klx.hub.security.Session;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

/**
 * §5.10 Approval workflow.
 * Fixed sequence: Manager → Training → Finance (Finance only if cost > 0).
 * Any rejection ends it. A role can only act when it is the current stage.
 * State is DERIVED from decision history; we never write it, we read it.
 */
@Service
public class ApprovalService {

  private final JdbcTemplate jdbc;
  private final ScopeService scope;
  private final DomainEventPublisher events;

  public ApprovalService(JdbcTemplate jdbc, ScopeService scope, DomainEventPublisher events) {
    this.jdbc = jdbc; this.scope = scope; this.events = events;
  }

  public record Decision(String requestId, boolean approve, String reason) {}

  /**
   * Compute the current stage given existing decisions and cost. Returns:
   * {@code "Manager" | "Training" | "Finance" | "Approved" | "Rejected"}.
   */
  public String stageOf(String requestId) {
    List<Map<String,Object>> hist = jdbc.queryForList(
        "SELECT stage, decision FROM approval_decision WHERE request_id=? ORDER BY decided_at ASC",
        requestId);
    for (var d : hist) if ("Rejected".equals(d.get("decision"))) return "Rejected";
    Double cost = jdbc.queryForObject("SELECT cost_eur FROM training_request WHERE request_id=?",
        Double.class, requestId);
    // walk sequence
    String[] order = (cost != null && cost > 0)
        ? new String[]{"Manager","Training","Finance"}
        : new String[]{"Manager","Training"};
    for (String s : order) {
      boolean approved = hist.stream().anyMatch(d -> s.equals(d.get("stage")) && "Approved".equals(d.get("decision")));
      if (!approved) return s;
    }
    return "Approved";
  }

  public String decide(Decision d) {
    Session s = scope.currentSession();
    String currentStage = stageOf(d.requestId());
    if (!matchesRole(currentStage, s.role())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT,
          "stage=" + currentStage + " but role=" + s.role());
    }
    String decision = d.approve() ? "Approved" : "Rejected";
    jdbc.update("""
            INSERT INTO approval_decision(request_id, stage, decided_by, decided_role, decision, reason)
            VALUES(?,?,?,?,?,?)
            """,
        d.requestId(), currentStage, s.email(), s.role().name(), decision, d.reason());
    events.publish(d.approve() ? "approval.decided.approved" : "approval.decided.rejected",
        "request", d.requestId(),
        null, Map.of("recipient", requesterOf(d.requestId()),
                     "stage", currentStage),
        s.email(), s.role().name());
    return stageOf(d.requestId());
  }

  private String requesterOf(String requestId) {
    return jdbc.queryForObject(
        "SELECT p.email_klx FROM training_request r JOIN person p ON p.id = r.person_id WHERE r.request_id=?",
        String.class, requestId);
  }

  private boolean matchesRole(String stage, Role role) {
    return switch (stage) {
      case "Manager"  -> role == Role.Manager;
      case "Training" -> role == Role.Training;
      case "Finance"  -> role == Role.Finance;
      default -> false;
    };
  }
}
