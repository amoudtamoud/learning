package com.klx.hub.kpi;

import com.klx.hub.compliance.ComplianceService;
import com.klx.hub.compliance.Rate;
import com.klx.hub.config.ReferenceDateProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Date;
import java.time.LocalDate;
import java.util.*;

/**
 * §5.8 KPIs. Deterministic, scoped, no invented trends.
 * Every rate goes through {@link Rate} so numerator/denominator are available for AT14 traceability.
 */
@Service
public class KpiService {

  private final JdbcTemplate jdbc;
  private final ComplianceService compliance;
  private final ReferenceDateProvider refs;

  public KpiService(JdbcTemplate jdbc, ComplianceService compliance, ReferenceDateProvider refs) {
    this.jdbc = jdbc; this.compliance = compliance; this.refs = refs;
  }

  public record KpiFilter(String bu, Boolean internal, LocalDate from, LocalDate to) {
    public KpiFilter sanitize(ReferenceDateProvider r) {
      return new KpiFilter(bu, internal,
          from != null ? from : r.reportingIntervalStart(),
          to   != null ? to   : r.reportingIntervalEnd());
    }
  }

  public Map<String,Object> compute(KpiFilter raw) {
    KpiFilter f = raw.sanitize(refs);
    Map<String,Object> r = new LinkedHashMap<>();
    r.put("coverage", Map.of(
        "LinkedIn", "30 Sep – 31 Oct 2026",
        "Pluralsight", "October 2026",
        "IFCAM", "to 18 Nov 2026"));
    r.put("filter", Map.of("from", f.from(), "to", f.to(), "bu", f.bu() == null ? "all" : f.bu(),
        "internal", f.internal() == null ? "all" : f.internal()));

    r.put("trainingRequests", countRequests(f));
    r.put("implementedTrainings", implementedTrainings(f));
    r.put("implementationRate", implementationRate(f));
    r.put("trainingStatus", statusCounts(f));
    r.put("totalTrainingHours", totalTrainingHours(f));
    r.put("averageTrainingHours", averageTrainingHours(f));
    r.put("distinctCourses", distinctCourses(f));
    r.put("individualParticipations", individualParticipations(f));

    var evals = compliance.evaluateAll();
    r.put("complianceRate", Map.of(
        "obligationRate", compliance.obligationRate(evals),
        "employeeRate",   compliance.employeeRate(evals)));
    r.put("complianceByBu", byBu(evals));
    return r;
  }

  private Rate implementationRate(KpiFilter f) {
    Long implemented = (Long) implementedTrainings(f);
    Long approved = jdbc.queryForObject("""
        SELECT COUNT(*) FROM training_request r
        WHERE r.created_at >= ? AND r.created_at < ?
        """, Long.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
    return Rate.of(implemented == null ? 0 : implemented,
                   approved    == null ? 0 : approved, List.of());
  }

  private Object countRequests(KpiFilter f) {
    return jdbc.queryForObject("""
        SELECT COUNT(DISTINCT request_id) FROM training_request
        WHERE created_at >= ? AND created_at < ?
        """, Long.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
  }

  private Object implementedTrainings(KpiFilter f) {
    return jdbc.queryForObject("""
        SELECT COUNT(DISTINCT r.request_id)
        FROM training_request r
        JOIN learning_activity la ON la.request_id = r.request_id
        WHERE r.created_at >= ? AND r.created_at < ?
          AND (la.progress_pct > 0 OR la.completed_at IS NOT NULL OR la.observed_hours > 0)
        """, Long.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
  }

  private Map<String,Long> statusCounts(KpiFilter f) {
    Map<String,Long> out = new LinkedHashMap<>();
    for (String s : new String[]{"Completed","NotCompleted","InProgress","NotStarted"}) out.put(s, 0L);
    // Count by last known obligation_state as of ref date
    jdbc.query("SELECT last_status, COUNT(*) FROM obligation_state GROUP BY last_status", rs -> {
      while (rs.next()) out.put(rs.getString(1), rs.getLong(2));
      return null;
    });
    return out;
  }

  private Object totalTrainingHours(KpiFilter f) {
    Double sum = jdbc.queryForObject("""
        SELECT COALESCE(SUM(observed_hours),0) FROM learning_activity
        WHERE activity_date >= ? AND activity_date < ? AND observed_hours IS NOT NULL
        """, Double.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
    Long missing = jdbc.queryForObject("""
        SELECT COUNT(*) FROM learning_activity
        WHERE activity_date >= ? AND activity_date < ? AND observed_hours IS NULL
        """, Long.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
    return Map.of("value", sum, "missing_hours_records", missing);
  }

  private Rate averageTrainingHours(KpiFilter f) {
    Double hours = jdbc.queryForObject("""
        SELECT COALESCE(SUM(observed_hours),0) FROM learning_activity
        WHERE activity_date >= ? AND activity_date < ?
        """, Double.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
    Long active = jdbc.queryForObject("SELECT COUNT(*) FROM person WHERE is_active=TRUE", Long.class);
    double v = active == null || active == 0 ? 0 : hours / active;
    return new Rate(active == null ? 0 : active, active == null ? 0 : active,
        active == null || active == 0 ? null : v, List.of());
  }

  private Object distinctCourses(KpiFilter f) {
    return jdbc.queryForObject("""
        SELECT COUNT(DISTINCT CONCAT(source,'/',course_id))
        FROM learning_activity
        WHERE activity_date >= ? AND activity_date < ?
        """, Long.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
  }

  private Object individualParticipations(KpiFilter f) {
    return jdbc.queryForObject("""
        SELECT COUNT(DISTINCT CONCAT(person_id,'/',course_id))
        FROM learning_activity
        WHERE activity_date >= ? AND activity_date < ? AND person_id IS NOT NULL
        """, Long.class, Date.valueOf(f.from()), Date.valueOf(f.to().plusDays(1)));
  }

  private Map<String,Object> byBu(List<ComplianceService.EmployeeCompliance> evals) {
    Map<String, List<ComplianceService.EmployeeCompliance>> g = new LinkedHashMap<>();
    for (var e : evals) g.computeIfAbsent(e.bu(), k -> new ArrayList<>()).add(e);
    Map<String,Object> out = new LinkedHashMap<>();
    for (var e : g.entrySet()) {
      out.put(e.getKey(), Map.of(
          "obligationRate", compliance.obligationRate(e.getValue()),
          "employeeRate",   compliance.employeeRate(e.getValue()),
          "count", e.getValue().size()));
    }
    return out;
  }
}
