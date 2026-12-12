package com.klx.hub.kpi;

import com.klx.hub.security.Role;
import com.klx.hub.security.ScopeService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/kpis")
public class KpiController {

  private final KpiService svc;
  private final ScopeService scope;

  public KpiController(KpiService svc, ScopeService scope) { this.svc = svc; this.scope = scope; }

  @GetMapping
  public Map<String,Object> get(
      @RequestParam(required = false) String bu,
      @RequestParam(required = false) Boolean internal,
      @RequestParam(required = false) String from,
      @RequestParam(required = false) String to) {
    scope.requireRole(Role.Training, Role.Finance, Role.Manager);
    return svc.compute(new KpiService.KpiFilter(bu, internal,
        from == null ? null : LocalDate.parse(from),
        to   == null ? null : LocalDate.parse(to)));
  }
}
