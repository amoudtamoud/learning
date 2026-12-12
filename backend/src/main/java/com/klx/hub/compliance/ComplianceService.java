package com.klx.hub.compliance;

import com.klx.hub.config.ReferenceDateProvider;
import com.klx.hub.population.PersonRepository;
import com.klx.hub.population.PersonRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Facade over {@link ObligationBuilder} + {@link ComplianceEvaluator} used by:
 *  - API controllers (dashboards),
 *  - AI tools (same numbers, {@code AnswerVerifier} enforces equality),
 *  - KPI service (for Compliance Rate KPIs).
 */
@Service
public class ComplianceService {

  private final ObligationBuilder obligations;
  private final ComplianceEvaluator evaluator;
  private final PersonRepository persons;
  private final JdbcTemplate jdbc;
  private final ReferenceDateProvider refs;

  public ComplianceService(ObligationBuilder obligations, ComplianceEvaluator evaluator,
                           PersonRepository persons, JdbcTemplate jdbc, ReferenceDateProvider refs) {
    this.obligations = obligations; this.evaluator = evaluator;
    this.persons = persons; this.jdbc = jdbc; this.refs = refs;
  }

  public record EmployeeCompliance(
      long personId, String email, String bu,
      ComplianceStatus status,
      List<EvaluatedObligation> obligations
  ) {}

  public record EvaluatedObligation(
      String courseId, LocalDate due, TrainingStatus training, ComplianceStatus compliance
  ) {}

  /** Evaluate every active person. */
  public List<EmployeeCompliance> evaluateAll() {
    List<Obligation> obs = obligations.buildAll();
    LocalDate ref = refs.referenceDate();
    // group obligations by personId
    Map<Long, List<Obligation>> byPerson = obs.stream()
        .collect(Collectors.groupingBy(Obligation::personId));

    Map<String, List<ComplianceEvaluator.ActivityRecord>> actsByPersonCourse = loadActivities();

    List<EmployeeCompliance> result = new ArrayList<>();
    for (PersonRow p : persons.active()) {
      if (!p.isActiveOn(ref)) continue;
      List<Obligation> personObs = byPerson.getOrDefault(p.id(), List.of());
      List<EvaluatedObligation> eobs = new ArrayList<>();
      for (Obligation o : personObs) {
        String key = p.id() + "|" + o.courseId();
        var acts = actsByPersonCourse.getOrDefault(key, List.of());
        TrainingStatus ts = evaluator.trainingStatus(acts, o.targetDate());
        ComplianceStatus cs = evaluator.obligationCompliance(ts, o.targetDate(), o.durationHours());
        evaluator.persistObligationState(p.id(), o.courseId(), cs, o.targetDate());
        eobs.add(new EvaluatedObligation(o.courseId(), o.targetDate(), ts, cs));
      }
      ComplianceStatus emp = evaluator.employeeStatus(
          p.id(), p.businessUnit(),
          eobs.stream().map(EvaluatedObligation::compliance).toList());
      result.add(new EmployeeCompliance(p.id(), p.emailKlx(),
          p.businessUnit() == null ? "Unknown" : p.businessUnit(),
          emp, eobs));
    }
    return result;
  }

  private Map<String, List<ComplianceEvaluator.ActivityRecord>> loadActivities() {
    Map<String, List<ComplianceEvaluator.ActivityRecord>> out = new HashMap<>();
    jdbc.query("""
        SELECT la.person_id, la.course_id, la.completed_at, la.progress_pct, la.observed_hours
        FROM learning_activity la
        WHERE la.person_id IS NOT NULL AND la.course_id IS NOT NULL
        """,
        rs -> {
          while (rs.next()) {
            Long pid = (Long) rs.getObject(1);
            String cid = rs.getString(2);
            java.sql.Timestamp ts = rs.getTimestamp(3);
            Double prog = (Double) rs.getObject(4);
            Double hrs  = (Double) rs.getObject(5);
            LocalDate done = ts == null ? null : ts.toLocalDateTime().toLocalDate();
            out.computeIfAbsent(pid + "|" + cid, k -> new ArrayList<>())
                .add(new ComplianceEvaluator.ActivityRecord(done, prog, hrs));
          }
          return null;
        });
    return out;
  }

  /** §5.7 "Obligation rate": compliant(incl. AtRisk) / total applicable. */
  public Rate obligationRate(List<EmployeeCompliance> evals) {
    long num = 0, den = 0;
    List<String> ids = new ArrayList<>();
    for (EmployeeCompliance ec : evals) {
      for (EvaluatedObligation ob : ec.obligations()) {
        den++;
        if (ob.compliance() != ComplianceStatus.NonCompliant) {
          num++;
          ids.add(ec.personId() + "|" + ob.courseId());
        }
      }
    }
    return Rate.of(num, den, ids);
  }

  /** §5.7 "Employee rate": concerned with no NC obligation / all concerned. */
  public Rate employeeRate(List<EmployeeCompliance> evals) {
    long num = 0, den = 0;
    List<String> ids = new ArrayList<>();
    for (EmployeeCompliance ec : evals) {
      if (ec.status() == ComplianceStatus.Unresolved || ec.status() == ComplianceStatus.NotApplicable) continue;
      den++;
      if (ec.status() != ComplianceStatus.NonCompliant) {
        num++;
        ids.add(String.valueOf(ec.personId()));
      }
    }
    return Rate.of(num, den, ids);
  }

  /** §5.7 "Training-level rate" for a given course_id. */
  public Rate trainingRate(String courseId, List<EmployeeCompliance> evals) {
    long num = 0, den = 0;
    List<String> ids = new ArrayList<>();
    for (EmployeeCompliance ec : evals) {
      for (EvaluatedObligation ob : ec.obligations()) {
        if (!ob.courseId().equals(courseId)) continue;
        den++;
        if (ob.compliance() != ComplianceStatus.NonCompliant) {
          num++;
          ids.add(String.valueOf(ec.personId()));
        }
      }
    }
    return Rate.of(num, den, ids);
  }
}
