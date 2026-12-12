package com.klx.hub.event;

import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * §5.11 Notifications. In-app only. Unique event_key → reprocessing never duplicates.
 * First import is the baseline (no retrospective notifications) — see
 * {@link #initialized} flag toggled by the admin "initialize" endpoint.
 */
@Component
public class NotificationListener {

  private volatile boolean initialized = false;
  private final JdbcTemplate jdbc;

  public NotificationListener(JdbcTemplate jdbc) { this.jdbc = jdbc; }

  public void markInitialized() { this.initialized = true; }

  @EventListener
  public void on(DomainEvent event) {
    if (!initialized) return;
    switch (event.type()) {
      case "assignment.created.mandatory" ->
          insert(event.entityId() + ":new_mandatory",
              recipient(event), "mandatory_assignment",
              "New mandatory training", "A new mandatory training was assigned to you.");
      case "assignment.recommended" ->
          insert(event.entityId() + ":recommendation",
              recipient(event), "recommendation",
              "Recommended training", "A training was recommended to you.");
      case "obligation.transition.AtRisk" ->
          insert(event.entityId() + ":at_risk",
              recipient(event), "at_risk",
              "Training at risk", "An obligation is approaching its deadline.");
      case "obligation.transition.NonCompliant" ->
          insert(event.entityId() + ":non_compliant",
              recipient(event), "non_compliant",
              "Training overdue", "A mandatory obligation is now overdue.");
      case "approval.step.created" ->
          insert(event.entityId() + ":approval_step",
              recipient(event), "approval_step",
              "Approval needed", "A training request needs your decision.");
      case "approval.decided.approved" ->
          insert(event.entityId() + ":approved",
              recipient(event), "approved",
              "Request approved", "Your training request was approved.");
      case "approval.decided.rejected" ->
          insert(event.entityId() + ":rejected",
              recipient(event), "rejected",
              "Request rejected", "Your training request was rejected.");
      case "manager.reminder" ->
          insert(event.entityId() + ":reminder",
              recipient(event), "reminder",
              "Reminder from your manager", "Your manager sent you a training reminder.");
      default -> { /* ignore */ }
    }
  }

  private String recipient(DomainEvent e) {
    Object rec = e.after() != null ? e.after().get("recipient") : null;
    return rec == null ? (e.entityId() == null ? "unknown" : e.entityId()) : rec.toString();
  }

  private void insert(String key, String recipient, String kind, String title, String body) {
    try {
      jdbc.update(
          "INSERT INTO notification(event_key, recipient, kind, title, body) VALUES(?,?,?,?,?)",
          key, recipient, kind, title, body);
    } catch (org.springframework.dao.DuplicateKeyException ignored) {
      // already created — idempotent
    }
  }
}
