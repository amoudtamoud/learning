import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MOCK_KPIS } from '../mock-data';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-header">
      <div>
        <h1>Executive KPIs</h1>
        <p>Deterministic, scoped, no invented trends. Interval: Jan 1 – Dec 10, 2026.</p>
      </div>
      <div class="row">
        <select style="width:160px"><option>All BUs</option><option>CACIB</option><option>AZQORE</option></select>
        <button class="btn" (click)="explain()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
          Explain with AI
        </button>
      </div>
    </div>

    <div class="grid grid-4">
      <div class="stat">
        <span class="label">Training requests</span>
        <span class="value">{{ k.trainingRequests.value }}</span>
        <span class="delta up">↑ {{ k.trainingRequests.delta }} vs last period</span>
      </div>
      <div class="stat">
        <span class="label">Implemented</span>
        <span class="value">{{ k.implementedTrainings.value }}</span>
        <span class="delta up">↑ {{ k.implementedTrainings.delta }}</span>
      </div>
      <div class="stat">
        <span class="label">Implementation rate</span>
        <span class="value">{{ (k.implementationRate.value*100).toFixed(2) }}%</span>
        <span class="sub mono">{{ k.implementationRate.numerator }}/{{ k.implementationRate.denominator }}</span>
      </div>
      <div class="stat">
        <span class="label">Total hours</span>
        <span class="value">{{ k.totalTrainingHours.value.toLocaleString() }}</span>
        <span class="sub">{{ k.totalTrainingHours.missing }} rows missing hours</span>
      </div>
      <div class="stat">
        <span class="label">Avg hours / person</span>
        <span class="value">{{ k.averageTrainingHours }}</span>
        <span class="sub">incl. zero-activity people</span>
      </div>
      <div class="stat">
        <span class="label">Distinct courses</span>
        <span class="value">{{ k.distinctCourses }}</span>
        <span class="sub">across providers</span>
      </div>
      <div class="stat">
        <span class="label">Participations</span>
        <span class="value">{{ k.individualParticipations.toLocaleString() }}</span>
        <span class="sub">distinct person × course</span>
      </div>
      <div class="stat">
        <span class="label">Active population</span>
        <span class="value">{{ k.activePeople.toLocaleString() }}</span>
        <span class="sub">{{ k.internal }} int · {{ k.external }} ext</span>
      </div>
    </div>

    <div class="grid" style="grid-template-columns: 2fr 1fr; margin-top:16px">
      <div class="card">
        <h2 style="margin-bottom:12px">Status distribution</h2>
        <div class="bar-row" *ngFor="let s of k.trainingStatus">
          <div class="label-col">{{ label(s.status) }}</div>
          <div class="bar"><span [style.width.%]="pct(s.count)" [style.background]="s.color"></span></div>
          <div class="val-col">{{ s.count.toLocaleString() }}</div>
        </div>
      </div>

      <div class="card">
        <h2>Coverage</h2>
        <div class="text-sm muted" style="margin-bottom:12px">Never extrapolate outside these windows.</div>
        <div style="display:flex;gap:8px;flex-direction:column">
          <div class="row" style="padding:10px;border:1px solid var(--border);border-radius:8px">
            <div class="badge brand">LinkedIn</div>
            <span class="text-xs mono">{{ k.coverage.linkedin }}</span>
          </div>
          <div class="row" style="padding:10px;border:1px solid var(--border);border-radius:8px">
            <div class="badge" style="background:#fff7ed;color:#c2410c;border-color:#fed7aa">Pluralsight</div>
            <span class="text-xs mono">{{ k.coverage.pluralsight }}</span>
          </div>
          <div class="row" style="padding:10px;border:1px solid var(--border);border-radius:8px">
            <div class="badge success">IFCAM</div>
            <span class="text-xs mono">{{ k.coverage.ifcam }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="card" *ngIf="ai()">
      <div class="row" style="margin-bottom:8px">
        <h3 style="margin:0">AI explanation</h3>
        <div class="spacer"></div>
        <span class="badge brand">Fallback mode</span>
      </div>
      <p style="white-space:pre-wrap;margin:0;font-size:13px;line-height:1.6">{{ ai() }}</p>
      <div class="text-xs muted" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
        Sources used: companyKpis · complianceRate · buCompliance
      </div>
    </div>
  `
})
export class ExecutiveKpisComponent {
  k = MOCK_KPIS;
  ai = signal<string>('');

  label(s: string): string { const m: Record<string,string> = { Completed:'Completed', InProgress:'In Progress', NotStarted:'Not Started', NotCompleted:'Not Completed' }; return m[s] ?? s; }
  pct(count: number) {
    const total = this.k.trainingStatus.reduce((a, b) => a + b.count, 0);
    return (count / total) * 100;
  }

  explain() {
    this.ai.set(
`Company obligation rate is 80.79% (3,104/3,842). That's above target.

Observations:
- Lowest-performing bucket is **Unknown BU** at 52.38% — mostly people with missing BU in HR. Reconciling these would lift the company rate by ~1.2 pts.
- Non-compliant obligations: 80 (6.8%). Driven primarily by FOR-9082 and GRM36A late completions.
- Implementation rate 77.17% (71 of 92 requests) is on track.

Actions:
1. Clear the 2 active people with blank Business Unit (§ Unresolved bucket).
2. Send targeted reminders to the 185 "At Risk" employees within their short-course windows.
3. Verify 17 IFCAM exceptions — all are unresolved manager references.

Coverage caveats: LinkedIn ends 31 Oct; Pluralsight October only. Do not extrapolate November trends from these providers.`);
  }
}
