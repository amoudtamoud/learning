import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MOCK_AUDIT } from '../mock-data';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-header">
      <div>
        <h1>Audit log</h1>
        <p>Append-only. Every state change — including AI refusals — is recorded here.</p>
      </div>
      <div class="row">
        <button class="btn secondary sm">⬇ Export CSV</button>
      </div>
    </div>

    <div class="card">
      <table class="tbl">
        <thead>
          <tr><th>Time</th><th>Actor</th><th>Role</th><th>Event</th><th>Entity</th><th>Summary</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let e of events">
            <td class="text-xs mono muted">{{ fmt(e.time) }}</td>
            <td class="text-xs mono">{{ shortActor(e.actor) }}</td>
            <td><span class="badge brand">{{ e.role }}</span></td>
            <td><span class="mono text-xs">{{ e.type }}</span></td>
            <td class="text-xs">{{ e.entity }}</td>
            <td class="text-sm">{{ e.summary }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `
})
export class AuditComponent {
  events = MOCK_AUDIT;
  fmt(iso: string) {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) +
      ' · ' + d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }
  shortActor(a: string) { return a.split('@')[0]; }
}
