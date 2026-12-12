package com.klx.hub.assignment;

import com.klx.hub.event.DomainEventPublisher;
import com.klx.hub.population.PersonRepository;
import com.klx.hub.population.PersonRow;
import com.klx.hub.security.ScopeService;
import com.klx.hub.security.Session;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Assignments (§AT01, §5.11). Mandatory/recommended, individual or bulk.
 * Emits events so audit + notifications pick them up.
 */
@Service
public class AssignmentService {

  private final JdbcTemplate jdbc;
  private final PersonRepository persons;
  private final ScopeService scope;
  private final DomainEventPublisher events;

  public AssignmentService(JdbcTemplate jdbc, PersonRepository persons,
                           ScopeService scope, DomainEventPublisher events) {
    this.jdbc = jdbc; this.persons = persons; this.scope = scope; this.events = events;
  }

  public record AssignBody(String email, String courseId, boolean mandatory, LocalDate targetDate) {}

  public String assign(AssignBody body) {
    // RBAC — Manager may only assign to direct reports; Training may assign to anyone.
    Session s = scope.currentSession();
    scope.requirePersonScope(body.email());

    PersonRow p = persons.findByEmail(body.email()).orElseThrow(() ->
        new IllegalArgumentException("unknown person " + body.email()));
    if (body.mandatory() && body.targetDate() == null) {
      throw new IllegalArgumentException("mandatory assignment requires a target date");
    }
    String uid = UUID.randomUUID().toString();
    jdbc.update("""
            INSERT INTO assignment(assignment_uid, person_id, course_id, mandatory, target_date, source, status)
            VALUES (?,?,?,?,?,?,?)
            """,
        uid, p.id(), body.courseId(), body.mandatory(),
        body.targetDate() == null ? null : Date.valueOf(body.targetDate()),
        s.role().name(), "Active");
    String ev = body.mandatory() ? "assignment.created.mandatory" : "assignment.recommended";
    events.publish(ev, "assignment", uid,
        null,
        Map.of("recipient", p.emailKlx(),
               "course", body.courseId(),
               "target", String.valueOf(body.targetDate())),
        s.email(), s.role().name());
    return uid;
  }

  public int bulkAssignByBu(String bu, String courseId, boolean mandatory, LocalDate target) {
    scope.requireRole(com.klx.hub.security.Role.Training);
    List<PersonRow> ps = persons.active().stream().filter(p -> bu.equalsIgnoreCase(p.businessUnit())).toList();
    int n = 0;
    for (PersonRow p : ps) {
      assign(new AssignBody(p.emailKlx(), courseId, mandatory, target));
      n++;
    }
    return n;
  }
}
