package com.klx.hub.ai;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

  private final AiGateway gateway;

  public AiController(AiGateway gateway) { this.gateway = gateway; }

  @PostMapping("/chat")
  public AiGateway.Answer chat(@RequestBody AiGateway.ChatBody body) {
    return gateway.chat(body);
  }

  @PostMapping("/explain-kpis")
  public Map<String,Object> explainKpis(@RequestBody Map<String,Object> filter) {
    AiGateway.Answer a = gateway.chat(
        new AiGateway.ChatBody("Explain company KPIs for scope: " + filter));
    return Map.of("text", a.text(), "sources", a.sources());
  }
}
