package com.klx.hub.learningpath;

import com.klx.hub.config.ReferenceDateProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * §5.9 Learning paths. Progress = completed mandatory modules / total mandatory × 100.
 * Zero mandatory → null (N/A) + validation error, never 100%.
 */
@Service
public class PathProgressService {

  private final JdbcTemplate jdbc;
  private final ReferenceDateProvider refs;

  public PathProgressService(JdbcTemplate jdbc, ReferenceDateProvider refs) {
    this.jdbc = jdbc; this.refs = refs;
  }

  public record PathResult(String pathId, String employeeEmail, Integer completed, Integer totalMandatory,
                           Double progressPct, String errorCode, List<String> evidenceSources) {}

  public PathResult evaluate(String pathId, String employeeEmail) {
    LocalDate ref = refs.referenceDate();
    List<Map<String,Object>> modules = jdbc.queryForList(
        "SELECT module_id, course_id, mandatory FROM path_module WHERE path_id=?", pathId);
    List<Map<String,Object>> mandatory = modules.stream()
        .filter(m -> Boolean.TRUE.equals(m.get("mandatory"))).toList();
    if (mandatory.isEmpty()) {
      return new PathResult(pathId, employeeEmail, 0, 0, null, "PATH_NO_MANDATORY_MODULES", List.of());
    }
    int completed = 0;
    List<String> evidence = new java.util.ArrayList<>();
    for (var m : mandatory) {
      String cid = (String) m.get("course_id");
      Integer done = jdbc.queryForObject("""
          SELECT CASE WHEN COUNT(*) > 0 THEN 1 ELSE 0 END
          FROM learning_activity
          WHERE person_email=? AND course_id=? AND completed_at IS NOT NULL AND completed_at <= CURRENT_TIMESTAMP
          """, Integer.class, employeeEmail, cid);
      if (done != null && done > 0) {
        completed++;
        evidence.add(cid);
      }
    }
    double pct = 100.0 * completed / mandatory.size();
    return new PathResult(pathId, employeeEmail, completed, mandatory.size(), pct, null, evidence);
  }
}
