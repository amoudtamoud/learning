import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MOCK_KPIS } from '../mock-data';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-header">
      <div>
        <h1>Company compliance</h1>
        <p>Deterministic numbers aggregated from HR, IFCAM, LinkedIn Learning and Pluralsight.</p>
      </div>
      <div class="row">
        <span class="badge">As of Dec 10, 2026</span>
      </div>
    </div>

    <div class="grid grid-3">
      <div class="card" style="display:flex;flex-direction:column;align-items:center;padding:28px">
        <h3 style="align-self:flex-start">Obligation rate</h3>
        <div class="ring" style="--p: 80; --size: 180px; --color: var(--brand); margin:16px 0 12px">
          <div style="text-align:center">
            <div class="val" style="font-size:36px">80.79%</div>
            <div class="text-xs muted mono" style="margin-top:4px">3,104 / 3,842</div>
          </div>
        </div>
        <div class="text-sm muted" style="text-align:center">
          compliant (incl. At Risk) obligations<br>divided by all applicable obligations
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;align-items:center;padding:28px">
        <h3 style="align-self:flex-start">Employee rate</h3>
        <div class="ring" style="--p: 83; --size: 180px; --color: var(--success); margin:16px 0 12px">
          <div style="text-align:center">
            <div class="val" style="font-size:36px">82.92%</div>
            <div class="text-xs muted mono" style="margin-top:4px">981 / 1,183</div>
          </div>
        </div>
        <div class="text-sm muted" style="text-align:center">
          concerned employees with no NC obligation
        </div>
      </div>

      <div class="card">
        <h3>Compliance breakdown</h3>
        <div style="margin-top:12px">
          <div class="bar-row" *ngFor="let s of statusBreakdown">
            <div class="label-col">
              <span class="status-dot"
                [class.compliant]="s.key==='Compliant'"
                [class.at-risk]="s.key==='AtRisk'"
                [class.non-compliant]="s.key==='NonCompliant'"
                [class.not-applicable]="s.key==='NotApplicable'"
                style="margin-right:6px"></span>
              {{ s.label }}
            </div>
            <div class="bar"><span [style.width.%]="s.pct" [style.background]="s.color"></span></div>
            <div class="val-col">{{ s.value }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <div>
          <h2 style="margin:0">Compliance by BU</h2>
          <div class="text-sm muted">Company = Σ BU (never averaged %)</div>
        </div>
        <div class="spacer"></div>
        <button class="btn secondary sm">Export CSV</button>
      </div>
      <table class="tbl">
        <thead>
          <tr><th>Business Unit</th><th>People</th><th>Compliance</th><th style="width:32%">Distribution</th><th>Rate</th></tr>
        </thead>
        <tbody>
          <tr *ngFor="let b of bu">
            <td>
              <div style="font-weight:500">{{ b.bu }}</div>
            </td>
            <td class="mono">{{ b.count }}</td>
            <td>
              <div class="text-sm">
                <span style="color:var(--success)">{{ b.compliant }}</span> ·
                <span style="color:var(--warning)">{{ b.atRisk }}</span> ·
                <span style="color:var(--danger)">{{ b.nonCompliant }}</span>
              </div>
            </td>
            <td>
              <div style="display:flex;height:8px;border-radius:999px;overflow:hidden;background:var(--surface-2)">
                <span [style.width.%]="(b.compliant/b.count*100)" style="background:var(--success)"></span>
                <span [style.width.%]="(b.atRisk/b.count*100)" style="background:var(--warning)"></span>
                <span [style.width.%]="(b.nonCompliant/b.count*100)" style="background:var(--danger)"></span>
              </div>
            </td>
            <td>
              <span class="mono" [style.color]="b.rate < 0.7 ? 'var(--danger)' : (b.rate < 0.85 ? 'var(--warning)' : 'var(--success)')">
                {{ (b.rate*100).toFixed(2) }}%
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <h3>Coverage</h3>
        <div class="text-sm muted" style="margin-bottom:12px">Date range each provider covers. Numbers outside these windows are N/A.</div>
        <div class="bar-row">
          <div class="label-col">LinkedIn</div>
          <div class="bar"><span style="width:80%;background:var(--brand)"></span></div>
          <div class="val-col text-xs">{{ kpis.coverage.linkedin }}</div>
        </div>
        <div class="bar-row">
          <div class="label-col">Pluralsight</div>
          <div class="bar"><span style="width:60%;background:#f97316"></span></div>
          <div class="val-col text-xs">{{ kpis.coverage.pluralsight }}</div>
        </div>
        <div class="bar-row">
          <div class="label-col">IFCAM</div>
          <div class="bar"><span style="width:90%;background:#10b981"></span></div>
          <div class="val-col text-xs">{{ kpis.coverage.ifcam }}</div>
        </div>
      </div>
      <div class="card">
        <h3>Data health</h3>
        <div class="grid grid-2">
          <div class="stat" style="padding:14px">
            <span class="label">Active people</span>
            <span class="value" style="font-size:22px">{{ kpis.activePeople.toLocaleString() }}</span>
            <span class="sub">{{ kpis.internal }} int · {{ kpis.external }} ext</span>
          </div>
          <div class="stat" style="padding:14px">
            <span class="label">Diagnostics</span>
            <span class="value" style="font-size:22px">{{ 17 }}</span>
            <span class="sub" style="color:var(--warning)">Exceptions to review</span>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CompanyComponent {
  kpis = MOCK_KPIS;
  bu = MOCK_KPIS.byBu;

  statusBreakdown = [
    { key:'Compliant',    label:'Compliant',      value: 904, pct: 76.4, color: 'var(--success)' },
    { key:'AtRisk',       label:'At Risk',        value: 185, pct: 15.6, color: 'var(--warning)' },
    { key:'NonCompliant', label:'Non-Compliant',  value:  80, pct:  6.8, color: 'var(--danger)'  },
    { key:'NotApplicable',label:'Not Applicable', value:  77, pct:  6.5, color: 'var(--text-subtle)' },
  ];
}
