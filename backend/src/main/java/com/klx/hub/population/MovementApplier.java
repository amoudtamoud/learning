package com.klx.hub.population;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.klx.hub.config.ReferenceDateProvider;
import com.klx.hub.ingestion.CsvReader;
import com.klx.hub.ingestion.Diagnostics;
import org.apache.commons.csv.CSVRecord;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Path;
import java.sql.Date;
import java.time.LocalDate;

/**
 * Applies <code>Employee_Movements.csv</code> once per MovementID (§5.2, §Phase 3).
 */
@Service
public class MovementApplier {

  private final JdbcTemplate jdbc;
  private final PersonRepository persons;
  private final ReferenceDateProvider refs;
  private final Diagnostics diag;
  private final ObjectMapper json = new ObjectMapper();

  public MovementApplier(JdbcTemplate jdbc, PersonRepository persons,
                         ReferenceDateProvider refs, Diagnostics diag) {
    this.jdbc = jdbc; this.persons = persons; this.refs = refs; this.diag = diag;
  }

  public int apply(Path movementsCsv) throws IOException {
    LocalDate ref = refs.referenceDate();
    int applied = 0;
    try (CsvReader rdr = new CsvReader(movementsCsv, ',')) {
      for (CSVRecord r : (Iterable<CSVRecord>) rdr::iterator) {
        String id = r.get("MovementID");
        if (id == null || id.isBlank()) continue;
        String eff = r.get("EffectiveDate");
        LocalDate effective = LocalDate.parse(eff);
        if (effective.isAfter(ref)) continue; // only movements on or before ref
        // idempotency
        Integer has = jdbc.queryForObject(
            "SELECT COUNT(*) FROM movement_applied WHERE movement_id=?", Integer.class, id);
        if (has != null && has > 0) continue;

        String scenario = r.get("Scenario");
        String emailBefore = r.get("EmployeeEmailBefore");
        JsonNode after;
        try { after = json.readTree(r.get("AfterJSON")); }
        catch (Exception ex) {
          diag.warn("movement.bad_json", "AfterJSON invalid: " + ex.getMessage(),
              movementsCsv.getFileName().toString(), (int) r.getRecordNumber(), null);
          continue;
        }
        applyScenario(scenario, emailBefore, after);
        jdbc.update("INSERT INTO movement_applied(movement_id, effective_date, scenario) VALUES(?,?,?)",
            id, Date.valueOf(effective), scenario);
        applied++;
      }
    }
    return applied;
  }

  private void applyScenario(String scenario, String emailBefore, JsonNode after) {
    var personOpt = emailBefore == null ? java.util.Optional.<PersonRow>empty()
                                        : persons.findByEmail(emailBefore.toLowerCase());
    switch (scenario == null ? "" : scenario.toLowerCase()) {
      case "departure" -> personOpt.ifPresent(p -> jdbc.update(
          "UPDATE person SET is_active=false, leave_date=? WHERE id=?",
          Date.valueOf(fromJsonDate(after, "LeaveDate", refs.referenceDate())), p.id()));
      case "internalization" -> personOpt.ifPresent(p -> {
          // Flip code X→K, add internalization_date; keep email alias
          String newCode = after.path("InternalKLx").asText(null);
          String newEmail = after.path("EmailKLx").asText(null);
          if (newEmail != null) addAlias(p.id(), emailBefore, "movement");
          jdbc.update("""
              UPDATE person SET
                klx_code = COALESCE(?, klx_code),
                email_klx = COALESCE(?, email_klx),
                employee_type = 'Internal',
                internalization_date = ?
              WHERE id=?
              """, newCode, newEmail == null ? null : newEmail.toLowerCase(),
              Date.valueOf(fromJsonDate(after, "InternalizationDate", refs.referenceDate())),
              p.id());
      });
      case "transfer" -> personOpt.ifPresent(p -> {
          String bu = after.path("BusinessUnit").asText(null);
          String mgr= after.path("ManagerEmail").asText(null);
          jdbc.update("UPDATE person SET business_unit=COALESCE(?,business_unit), manager_email=COALESCE(?,manager_email) WHERE id=?",
              bu, mgr, p.id());
      });
      case "role_change" -> personOpt.ifPresent(p -> {
          String role = after.path("Role").asText(null);
          String title = after.path("JobTitle").asText(null);
          jdbc.update("UPDATE person SET role=COALESCE(?,role), job_title=COALESCE(?,job_title) WHERE id=?",
              role, title, p.id());
      });
      case "name_change" -> personOpt.ifPresent(p -> {
          String name = after.path("FullName").asText(null);
          if (name != null) jdbc.update("UPDATE person SET full_name=? WHERE id=?", name, p.id());
      });
      case "new_joiner", "rehire" -> {
          // Create a new person, if possible
          String code = after.path("InternalKLx").asText(after.path("ExternalKLx").asText(null));
          String email = after.path("EmailKLx").asText(null);
          if (code != null && email != null) {
            jdbc.update("""
                INSERT INTO person(klx_code, full_name, email_klx, employee_type,
                  business_unit, role, job_title, entry_date, is_active)
                VALUES(?,?,?,?,?,?,?,?,?)
                ON CONFLICT (klx_code) DO NOTHING
                """,
                code,
                after.path("FullName").asText(""),
                email.toLowerCase(),
                after.path("EmployeeType").asText(code.startsWith("K") ? "Internal" : "External"),
                after.path("BusinessUnit").asText(null),
                after.path("Role").asText(null),
                after.path("JobTitle").asText(null),
                Date.valueOf(fromJsonDate(after, "EntryDate", refs.referenceDate())),
                true);
          }
      }
      default -> diag.warn("movement.unknown_scenario", "Unknown scenario: " + scenario, null, null, null);
    }
  }

  private LocalDate fromJsonDate(JsonNode node, String field, LocalDate fallback) {
    String s = node.path(field).asText(null);
    if (s == null || s.isBlank()) return fallback;
    try { return LocalDate.parse(s); } catch (Exception ex) { return fallback; }
  }

  private void addAlias(long personId, String email, String source) {
    if (email == null) return;
    jdbc.update("INSERT INTO email_alias(person_id, email, source) VALUES(?,?,?) ON CONFLICT (email, source) DO NOTHING",
        personId, email.toLowerCase(), source);
  }
}
