import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MOCK_OBLIGATIONS_ADRIANA, Status } from '../mock-data';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-header">
      <div>
        <h1>My Learning</h1>
        <p>Your training obligations and progress as of Dec 10, 2026.</p>
      </div>
      <span class="badge" [class.success]="status==='Compliant'" [class.warning]="status==='AtRisk'" [class.danger]="status==='NonCompliant'">
        <span class="status-dot" [class.compliant]="status==='Compliant'" [class.at-risk]="status==='AtRisk'" [class.non-compliant]="status==='NonCompliant'"></span>
        {{ statusLabel }}
      </span>
    </div>

    <div class="grid grid-4">
      <div class="stat">
        <span class="label">Compliance</span>
        <span class="value">75%</span>
        <span class="sub">3 of 4 obligations compliant</span>
      </div>
      <div class="stat">
        <span class="label">Total hours</span>
        <span class="value">14.2</span>
        <span class="delta up">+3.5h this quarter</span>
      </div>
      <div class="stat">
        <span class="label">Next deadline</span>
        <span class="value" style="font-size:22px">Nov 30</span>
        <span class="sub" style="color:var(--danger)">FATCA &amp; CRS (overdue)</span>
      </div>
      <div class="stat">
        <span class="label">Completed</span>
        <span class="value">12</span>
        <span class="sub">this year</span>
      </div>
    </div>

    <div class="grid" style="grid-template-columns: 2fr 1fr; margin-top:16px">
      <div class="card">
        <div class="row" style="margin-bottom:12px">
          <h2 style="margin:0">My obligations</h2>
          <div class="spacer"></div>
          <button class="btn secondary sm">Request training</button>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Course</th><th>Due</th><th>Progress</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let o of obligations">
              <td>
                <div style="font-weight:500">{{ o.title }}</div>
                <div class="text-xs muted">{{ o.courseId }} · {{ o.durationHours }}h</div>
              </td>
              <td class="mono">{{ formatDue(o.due) }}</td>
              <td style="width:160px">
                <div class="progress"
                     [class.success]="o.training==='Completed'"
                     [class.warning]="o.compliance==='AtRisk'"
                     [class.danger]="o.compliance==='NonCompliant'">
                  <span [style.width.%]="trainingPct(o.training)"></span>
                </div>
                <div class="text-xs muted" style="margin-top:4px">{{ trainingLabel(o.training) }}</div>
              </td>
              <td>
                <span class="badge"
                  [class.success]="o.compliance==='Compliant'"
                  [class.warning]="o.compliance==='AtRisk'"
                  [class.danger]="o.compliance==='NonCompliant'">
                  <span class="status-dot"
                    [class.compliant]="o.compliance==='Compliant'"
                    [class.at-risk]="o.compliance==='AtRisk'"
                    [class.non-compliant]="o.compliance==='NonCompliant'"></span>
                  {{ complianceLabel(o.compliance) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card" style="display:flex;flex-direction:column;align-items:center">
        <h3 style="align-self:flex-start">Overall</h3>
        <div class="ring" style="--p: 75; --color: var(--warning); margin: 16px 0 12px">
          <div class="val">75%</div>
        </div>
        <div class="text-sm muted" style="text-align:center">
          You have <b style="color:var(--text)">1 overdue</b> obligation.
          Finish it to return to Compliant status.
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Recommended for you</h3>
      <div class="text-sm muted" style="margin-bottom:12px">Based on your role · Analyst / CACIB</div>
      <div class="grid grid-3">
        <div style="padding:14px;border:1px solid var(--border);border-radius:10px">
          <div class="badge brand" style="margin-bottom:8px">Tech</div>
          <div style="font-weight:500">Python for Analysts</div>
          <div class="text-xs muted">Pluralsight · 12h · €220</div>
        </div>
        <div style="padding:14px;border:1px solid var(--border);border-radius:10px">
          <div class="badge brand" style="margin-bottom:8px">Soft skills</div>
          <div style="font-weight:500">Design Thinking 101</div>
          <div class="text-xs muted">LinkedIn · 3h · €110</div>
        </div>
        <div style="padding:14px;border:1px solid var(--border);border-radius:10px">
          <div class="badge brand" style="margin-bottom:8px">Risk</div>
          <div style="font-weight:500">Advanced SQL</div>
          <div class="text-xs muted">Pluralsight · 8h · €180</div>
        </div>
      </div>
    </div>
  `
})
export class MyLearningComponent {
  obligations = MOCK_OBLIGATIONS_ADRIANA;
  get status(): Status {
    if (this.obligations.some(o => o.compliance === 'NonCompliant')) return 'NonCompliant';
    if (this.obligations.some(o => o.compliance === 'AtRisk')) return 'AtRisk';
    return 'Compliant';
  }
  get statusLabel(): string {
    return { Compliant: 'Compliant', AtRisk: 'At Risk', NonCompliant: 'Non-Compliant', NotApplicable: 'N/A', Unresolved: 'Unresolved' }[this.status];
  }
  formatDue(d: string) {
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  trainingPct(t: string): number {
    const m: Record<string, number> = { Completed: 100, InProgress: 60, NotStarted: 0, NotCompleted: 30 };
    return m[t] ?? 0;
  }
  trainingLabel(t: string): string {
    const m: Record<string, string> = { Completed:'Completed', InProgress:'In progress', NotStarted:'Not started', NotCompleted:'Not completed' };
    return m[t] ?? t;
  }
  complianceLabel(c: Status): string {
    const m: Record<Status, string> = { Compliant:'Compliant', AtRisk:'At Risk', NonCompliant:'Non-Compliant', NotApplicable:'N/A', Unresolved:'Unresolved' };
    return m[c];
  }
}
