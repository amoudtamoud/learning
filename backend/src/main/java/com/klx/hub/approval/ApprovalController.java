package com.klx.hub.approval;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/approvals")
public class ApprovalController {

  private final ApprovalService svc;

  public ApprovalController(ApprovalService svc) { this.svc = svc; }

  @GetMapping("/{requestId}/stage")
  public Map<String,String> stage(@PathVariable String requestId) {
    return Map.of("stage", svc.stageOf(requestId));
  }

  @PostMapping("/decide")
  public Map<String,String> decide(@RequestBody ApprovalService.Decision d) {
    return Map.of("next", svc.decide(d));
  }
}
