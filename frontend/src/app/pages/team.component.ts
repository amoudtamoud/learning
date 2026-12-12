import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MOCK_TEAM, Status } from '../mock-data';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="section-header">
      <div>
        <h1>Team</h1>
        <p>Your {{ team.length }} direct reports and their compliance status.</p>
      </div>
      <div class="row">
        <input placeholder="Search by name or BU…" [(ngModel)]="q" (ngModelChange)="search($event)" style="width:280px"/>
      </div>
    </div>

    <div class="grid grid-4">
      <div class="stat">
        <span class="label">Active reports</span>
        <span class="value">{{ team.length }}</span>
        <span class="sub">of 8 assigned</span>
      </div>
      <div class="stat">
        <span class="label">Compliant</span>
        <span class="value" style="color:var(--success)">{{ counts.compliant }}</span>
        <span class="delta up">↑ 1 vs last week</span>
      </div>
      <div class="stat">
        <span class="label">At risk</span>
        <span class="value" style="color:var(--warning)">{{ counts.atRisk }}</span>
        <span class="sub">need reminders</span>
      </div>
      <div class="stat">
        <span class="label">Non-compliant</span>
        <span class="value" style="color:var(--danger)">{{ counts.nonCompliant }}</span>
        <span class="delta down">↓ action required</span>
      </div>
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <h2 style="margin:0">Direct reports</h2>
        <div class="spacer"></div>
        <button class="btn secondary sm">Assign training</button>
        <button class="btn sm">Remind at-risk</button>
      </div>
      <table class="tbl">
        <thead>
          <tr><th>Person</th><th>BU · Role</th><th>Obligations</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let m of filtered()">
            <td>
              <div class="row">
                <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#a5b4fc,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:11px">{{ init(m.name) }}</div>
                <div>
                  <div style="font-weight:500">{{ m.name }}</div>
                  <div class="text-xs muted mono">{{ m.code }}</div>
                </div>
              </div>
            </td>
            <td>
              <div>{{ m.bu }}</div>
              <div class="text-xs muted">{{ m.role }}</div>
            </td>
            <td>
              <div class="row text-xs">
                <span>{{ m.obligations.length }} total</span>
                <span style="color:var(--danger)" *ngIf="hasNC(m)">· {{ ncCount(m) }} overdue</span>
                <span style="color:var(--warning)" *ngIf="hasAR(m)">· {{ arCount(m) }} at risk</span>
              </div>
            </td>
            <td>
              <span class="badge"
                [class.success]="m.status==='Compliant'"
                [class.warning]="m.status==='AtRisk'"
                [class.danger]="m.status==='NonCompliant'">
                <span class="status-dot"
                  [class.compliant]="m.status==='Compliant'"
                  [class.at-risk]="m.status==='AtRisk'"
                  [class.non-compliant]="m.status==='NonCompliant'"></span>
                {{ label(m.status) }}
              </span>
            </td>
            <td style="text-align:right">
              <button class="btn ghost sm" (click)="remind(m.name)">Remind</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `
})
export class TeamComponent {
  team = MOCK_TEAM;
  q = '';
  filtered = signal<typeof MOCK_TEAM>(MOCK_TEAM);
  search(q: string) {
    const s = q.toLowerCase().trim();
    this.filtered.set(s ? this.team.filter(m => m.name.toLowerCase().includes(s) || m.bu.toLowerCase().includes(s) || m.role.toLowerCase().includes(s)) : this.team);
  }

  get counts() {
    return {
      compliant:    this.team.filter(m => m.status === 'Compliant').length,
      atRisk:       this.team.filter(m => m.status === 'AtRisk').length,
      nonCompliant: this.team.filter(m => m.status === 'NonCompliant').length,
    };
  }

  init(n: string) { return n.split(' ').map(p => p[0]).join('').slice(0,2).toUpperCase(); }
  hasNC(m: any) { return m.obligations.some((o: any) => o.compliance === 'NonCompliant'); }
  hasAR(m: any) { return m.obligations.some((o: any) => o.compliance === 'AtRisk'); }
  ncCount(m: any) { return m.obligations.filter((o: any) => o.compliance === 'NonCompliant').length; }
  arCount(m: any) { return m.obligations.filter((o: any) => o.compliance === 'AtRisk').length; }
  label(s: Status): string {
    const m: Record<Status, string> = { Compliant:'Compliant', AtRisk:'At Risk', NonCompliant:'Non-Compliant', NotApplicable:'N/A', Unresolved:'Unresolved' };
    return m[s];
  }
  remind(name: string) { alert(`Reminder sent to ${name}`); }
}
