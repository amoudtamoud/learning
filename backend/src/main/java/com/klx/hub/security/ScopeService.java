package com.klx.hub.security;

import com.klx.hub.population.PersonRepository;
import com.klx.hub.population.PersonRow;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Objects;

/**
 * Centralised authorization check (§1 rule 9, §5.12).
 * Every service entry that touches person-scoped data calls one of these methods.
 */
@Service
public class ScopeService {

  private final PersonRepository persons;

  public ScopeService(PersonRepository persons) {
    this.persons = persons;
  }

  public Session currentSession() {
    var auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null || !(auth.getPrincipal() instanceof Session s)) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "no session");
    }
    return s;
  }

  /** Verify the current user may read/write about {@code targetEmail}. 403 on violation. */
  public void requirePersonScope(String targetEmail) {
    Session s = currentSession();
    switch (s.role()) {
      case Training -> { /* company-wide */ }
      case Employee -> {
        if (!Objects.equals(s.email(), targetEmail)) throw forbidden("employee scope");
      }
      case Manager -> {
        var me = persons.findByEmail(s.email()).orElseThrow(() -> forbidden("unknown manager"));
        List<PersonRow> reports = persons.activeReportsOf(me.emailKlx());
        boolean ok = reports.stream().anyMatch(p -> Objects.equals(p.emailKlx(), targetEmail))
                      || Objects.equals(s.email(), targetEmail);
        if (!ok) throw forbidden("manager scope");
      }
      case Finance -> {
        // Finance can only access approval cost context; direct person reads denied.
        throw forbidden("finance has no learning history");
      }
    }
  }

  public void requireRole(Role... allowed) {
    Session s = currentSession();
    for (Role r : allowed) if (r == s.role()) return;
    throw forbidden("role " + s.role() + " not in " + java.util.Arrays.toString(allowed));
  }

  private ResponseStatusException forbidden(String why) {
    return new ResponseStatusException(HttpStatus.FORBIDDEN, why);
  }
}
