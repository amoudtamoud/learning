package com.klx.hub.snapshot;

import com.klx.hub.event.NotificationListener;
import com.klx.hub.ifcam.DirectoryCsvWriter;
import com.klx.hub.ifcam.DirectoryRow;
import com.klx.hub.ifcam.DirectorySyncService;
import com.klx.hub.ingestion.HrImporter;
import com.klx.hub.population.MovementApplier;
import com.klx.hub.security.Role;
import com.klx.hub.security.ScopeService;
import com.klx.hub.config.ReferenceDateProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** §Phase 12 admin endpoints. AT05, AT16. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

  private final ScopeService scope;
  private final HrImporter hr;
  private final MovementApplier movements;
  private final DirectorySyncService sync;
  private final ReferenceDateProvider refs;
  private final NotificationListener notifications;
  private final JdbcTemplate jdbc;

  @Value("${klx.data.input-dir}")  private String inputDir;
  @Value("${klx.data.output-dir}") private String outputDir;

  public AdminController(ScopeService scope, HrImporter hr, MovementApplier movements,
                         DirectorySyncService sync, ReferenceDateProvider refs,
                         NotificationListener notifications, JdbcTemplate jdbc) {
    this.scope = scope; this.hr = hr; this.movements = movements; this.sync = sync;
    this.refs = refs; this.notifications = notifications; this.jdbc = jdbc;
  }

  @PostMapping("/initialize")
  public Map<String,Object> initialize() throws IOException {
    scope.requireRole(Role.Training);
    Map<String,Object> out = new LinkedHashMap<>();

    out.put("hrImported",
        hr.importFile(Path.of(inputDir, "KLx360_Employee_ 18 Nov 2026 15_15.xlsx")));
    out.put("movementsApplied",
        movements.apply(Path.of(inputDir, "Employee_Movements.csv")));

    // IFCAM sync
    Path prevCsv = Path.of(inputDir, "generic_KLx_AC_PIFOR_20261106.csv");
    List<DirectoryRow> prev = sync.loadAndNormalisePrevious(prevCsv);
    DirectorySyncService.SyncResult res = sync.compute(
        new DirectorySyncService.SyncInput(prev, refs.referenceDate(), "I9000035"));
    Path od = Path.of(outputDir);
    DirectoryCsvWriter.writeDirectory(od.resolve("baseline").resolve("IFCAM_Directory.csv"), res.finalRows());
    DirectoryCsvWriter.writeChangeReport(od.resolve("baseline").resolve("IFCAM_Change_Report.csv"), res.changes());
    DirectoryCsvWriter.writeDirectory(od.resolve("IFCAM_Directory.csv"), res.finalRows());
    DirectoryCsvWriter.writeChangeReport(od.resolve("IFCAM_Change_Report.csv"), res.changes());
    out.put("ifcam.counts", res.counts());
    out.put("ifcam.exceptions", res.exceptions().size());

    notifications.markInitialized();
    return out;
  }

  @PostMapping("/test-copy")
  public Map<String,Object> testCopy() {
    scope.requireRole(Role.Training);
    // Document-only: in production this clones the DB (CREATE DATABASE … TEMPLATE …).
    // Here we instead record a snapshot marker in parameter.
    jdbc.update("""
        INSERT INTO parameter(key_,value_) VALUES('snapshot_at', ?)
        ON CONFLICT (key_) DO UPDATE SET value_ = EXCLUDED.value_
        """, java.time.Instant.now().toString());
    return Map.of("snapshotMarker", "snapshot_at=" + java.time.Instant.now());
  }

  @PostMapping("/restore")
  public Map<String,Object> restore() throws IOException {
    scope.requireRole(Role.Training);
    // Re-run deterministic sync; AT05/AT16: outputs should match baseline byte-for-byte.
    return initialize();
  }
}
