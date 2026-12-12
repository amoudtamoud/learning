package com.klx.hub.compliance;

import com.klx.hub.config.ReferenceDateProvider;
import com.klx.hub.ifcam.PiforResolver;
import com.klx.hub.parameter.ParameterService;
import com.klx.hub.population.PersonRepository;
import com.klx.hub.population.PersonRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;

/**
 * Builds the list of obligations per §5.7:
 *  - PIFOR obligations for every active person with supported BU, even without enrolment.
 *  - Plus mandatory assignments.
 *  - Merge duplicates (person, course) → earliest target date.
 */
@Service
public class ObligationBuilder {

  private final JdbcTemplate jdbc;
  private final PersonRepository persons;
  private final PiforResolver pifor;
  private final ParameterService params;
  private final ReferenceDateProvider refs;

  public ObligationBuilder(JdbcTemplate jdbc, PersonRepository persons, PiforResolver pifor,
                           ParameterService params, ReferenceDateProvider refs) {
    this.jdbc = jdbc; this.persons = persons; this.pifor = pifor;
    this.params = params; this.refs = refs;
  }

  public List<Obligation> buildAll() {
    LocalDate ref = refs.referenceDate();
    int deadlineDays = params.getInt("initial_deadline_days", 30);

    // PIFOR mapping: PIFORCode → List<CourseID>
    Map<String,List<String>> piforToCourses = new HashMap<>();
    jdbc.query("SELECT target_group, code FROM pifor_group_code",
        rs -> {
          while (rs.next()) {
            String tg = rs.getString(1);
            String code = rs.getString(2);
            piforToCourses.computeIfAbsent(code, k -> new ArrayList<>()).add("PIFOR-" + code);
          }
          return null;
        });

    Map<String,String> piforCodeToCourse = new HashMap<>();
    try {
      jdbc.query("SELECT pifor_code, course_id FROM pifor_course_mapping",
          (java.sql.ResultSet rs) -> {
            while (rs.next()) piforCodeToCourse.put(rs.getString(1), rs.getString(2));
            return null;
          });
    } catch (org.springframework.dao.DataAccessException ignored) { /* table empty */ }

    Map<String,Obligation> result = new LinkedHashMap<>();

    // 1. PIFOR obligations
    for (PersonRow p : persons.active()) {
      if (!p.isActiveOn(ref)) continue;
      if (p.businessUnit() == null) continue;              // Unresolved — no obligations
      String list = pifor.resolveForPerson(p);
      if (list.isBlank()) continue;
      LocalDate base = p.internalizationDate() != null ? p.internalizationDate() : p.entryDate();
      LocalDate due = base == null ? null : base.plusDays(deadlineDays);
      for (String code : list.split("\\|")) {
        String courseId = piforCodeToCourse.getOrDefault(code, "PIFOR-" + code);
        String key = p.id() + "|" + courseId;
        Obligation existing = result.get(key);
        LocalDate dueNew = earliestIfcamFor(p, courseId, due);
        Obligation o = new Obligation(p.id(), p.emailKlx(), courseId, dueNew, null, "PIFOR");
        if (existing == null || olderDue(dueNew, existing.targetDate())) result.put(key, o);
      }
    }

    // 2. Mandatory assignments
    jdbc.query("""
        SELECT a.person_id, a.course_id, a.target_date, c.duration_hours, p.email_klx
        FROM assignment a
        LEFT JOIN course c ON c.course_id = a.course_id
        JOIN person p ON p.id = a.person_id
        WHERE a.mandatory = TRUE AND p.is_active = TRUE
        """,
        rs -> {
          while (rs.next()) {
            long pid = rs.getLong(1);
            String cid = rs.getString(2);
            java.sql.Date td = rs.getDate(3);
            Double hrs = (Double) rs.getObject(4);
            String email = rs.getString(5);
            String key = pid + "|" + cid;
            LocalDate ld = td == null ? null : td.toLocalDate();
            Obligation existing = result.get(key);
            Obligation o = new Obligation(pid, email, cid, ld, hrs, "Mandatory");
            if (existing == null || olderDue(ld, existing.targetDate())) result.put(key, o);
          }
          return null;
        });

    return List.copyOf(result.values());
  }

  private boolean olderDue(LocalDate a, LocalDate b) {
    if (a == null) return false;
    if (b == null) return true;
    return a.isBefore(b);
  }

  /** §5.7: earliest valid IFCAM End-of-registration for the person + course, else base. */
  private LocalDate earliestIfcamFor(PersonRow p, String courseId, LocalDate fallback) {
    String personEmail = p.emailKlx();
    java.sql.Date d = jdbc.query("""
        SELECT MIN(activity_date) FROM learning_activity
        WHERE person_email=? AND course_id=? AND activity_date IS NOT NULL
        """, rs -> rs.next() ? rs.getDate(1) : null, personEmail, courseId);
    return d != null ? d.toLocalDate() : fallback;
  }
}
