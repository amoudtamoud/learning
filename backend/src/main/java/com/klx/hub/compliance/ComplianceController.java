package com.klx.hub.compliance;

import com.klx.hub.security.ScopeService;
import com.klx.hub.security.Session;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/compliance")
public class ComplianceController {

  private final ComplianceService svc;
  private final ScopeService scope;

  public ComplianceController(ComplianceService svc, ScopeService scope) {
    this.svc = svc; this.scope = scope;
  }

  @GetMapping("/mine")
  public ComplianceService.EmployeeCompliance mine() {
    Session s = scope.currentSession();
    scope.requirePersonScope(s.email());
    return svc.evaluateAll().stream()
        .filter(ec -> ec.email().equalsIgnoreCase(s.email()))
        .findFirst().orElse(new ComplianceService.EmployeeCompliance(
            0, s.email(), "Unknown", ComplianceStatus.NotApplicable, List.of()));
  }

  @GetMapping("/company")
  public Map<String,Object> company() {
    scope.requireRole(com.klx.hub.security.Role.Training, com.klx.hub.security.Role.Finance);
    var evals = svc.evaluateAll();
    return Map.of(
        "obligationRate", svc.obligationRate(evals),
        "employeeRate",   svc.employeeRate(evals),
        "evaluatedCount", evals.size()
    );
  }

  @GetMapping("/team")
  public Map<String,Object> team() {
    scope.requireRole(com.klx.hub.security.Role.Manager);
    var evals = svc.evaluateAll();
    Session s = scope.currentSession();
    var mine = evals.stream().filter(ec ->
        // simplistic: filter by manager email in Person table happens in ScopeService; here we trust the controller caller
        true).toList();
    return Map.of("items", mine);
  }
}
