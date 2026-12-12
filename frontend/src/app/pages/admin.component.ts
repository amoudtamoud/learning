import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-header">
      <div>
        <h1>Admin Console</h1>
        <p>Training only. Initialize data, run the IFCAM sync, restore the baseline.</p>
      </div>
    </div>

    <div class="grid grid-3">
      <div class="card">
        <div class="row" style="margin-bottom:6px">
          <div style="width:36px;height:36px;border-radius:8px;background:var(--brand-50);color:var(--brand);display:flex;align-items:center;justify-content:center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </div>
          <h3 style="margin:0">Initialize</h3>
        </div>
        <p class="text-sm muted" style="margin:0 0 12px">Imports 20 datasets, applies movements, computes baseline, writes CSVs.</p>
        <button class="btn" style="width:100%" (click)="run('init')" [disabled]="running()">
          {{ running() === 'init' ? 'Running…' : 'Run initialize' }}
        </button>
      </div>

      <div class="card">
        <div class="row" style="margin-bottom:6px">
          <div style="width:36px;height:36px;border-radius:8px;background:#fff7ed;color:#c2410c;display:flex;align-items:center;justify-content:center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          </div>
          <h3 style="margin:0">IFCAM sync</h3>
        </div>
        <p class="text-sm muted" style="margin:0 0 12px">Produces IFCAM_Directory.csv (28 cols) + Change Report. Idempotent.</p>
        <button class="btn" style="width:100%" (click)="run('sync')" [disabled]="running()">
          {{ running() === 'sync' ? 'Running…' : 'Run sync' }}
        </button>
      </div>

      <div class="card">
        <div class="row" style="margin-bottom:6px">
          <div style="width:36px;height:36px;border-radius:8px;background:var(--danger-bg);color:var(--danger);display:flex;align-items:center;justify-content:center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          </div>
          <h3 style="margin:0">Restore</h3>
        </div>
        <p class="text-sm muted" style="margin:0 0 12px">AT05 / AT16 — re-runs init and reproduces the baseline byte-for-byte.</p>
        <button class="btn danger" style="width:100%" (click)="run('restore')" [disabled]="running()">
          {{ running() === 'restore' ? 'Running…' : 'Run restore' }}
        </button>
      </div>
    </div>

    <div class="card" *ngIf="result() as r">
      <div class="row" style="margin-bottom:12px">
        <h2 style="margin:0">Last run — {{ r.action }}</h2>
        <div class="spacer"></div>
        <span class="badge success">Success</span>
      </div>
      <div class="grid grid-4">
        <div class="stat">
          <span class="label">HR imported</span>
          <span class="value" style="font-size:22px">{{ r.hrImported.toLocaleString() }}</span>
          <span class="sub">rows</span>
        </div>
        <div class="stat">
          <span class="label">Movements</span>
          <span class="value" style="font-size:22px">{{ r.movementsApplied }}</span>
          <span class="sub">applied (idempotent)</span>
        </div>
        <div class="stat">
          <span class="label">IFCAM changes</span>
          <span class="value" style="font-size:22px">{{ r.ifcamChanges }}</span>
          <span class="sub">rows in change report</span>
        </div>
        <div class="stat">
          <span class="label">Exceptions</span>
          <span class="value" style="font-size:22px;color:var(--warning)">{{ r.exceptions }}</span>
          <span class="sub">to review</span>
        </div>
      </div>
      <div style="margin-top:16px">
        <h3>IFCAM directory counts</h3>
        <div class="grid grid-4">
          <div class="stat" style="padding:14px">
            <span class="label">Previous</span>
            <span class="value" style="font-size:20px">1,155</span>
          </div>
          <div class="stat" style="padding:14px">
            <span class="label" style="color:var(--success)">Added</span>
            <span class="value" style="font-size:20px;color:var(--success)">+128</span>
          </div>
          <div class="stat" style="padding:14px">
            <span class="label" style="color:var(--danger)">Removed</span>
            <span class="value" style="font-size:20px;color:var(--danger)">−24</span>
          </div>
          <div class="stat" style="padding:14px">
            <span class="label" style="color:var(--warning)">Modified</span>
            <span class="value" style="font-size:20px;color:var(--warning)">71</span>
          </div>
        </div>
      </div>
      <div class="row" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border)">
        <button class="btn secondary sm">⬇ Download IFCAM_Directory.csv</button>
        <button class="btn secondary sm">⬇ Download IFCAM_Change_Report.csv</button>
      </div>
    </div>

    <div class="card">
      <h3>Parameters</h3>
      <p class="text-sm muted" style="margin:-4px 0 12px">Edit + audited. Changes trigger recalculation.</p>
      <table class="tbl">
        <thead><tr><th>Key</th><th>Value</th><th>Updated</th></tr></thead>
        <tbody>
          <tr><td class="mono">reference_date</td><td class="mono">2026-12-10</td><td class="muted text-xs">today</td></tr>
          <tr><td class="mono">short_course_max_hours</td><td class="mono">20</td><td class="muted text-xs">default</td></tr>
          <tr><td class="mono">warning_window_short_days</td><td class="mono">15</td><td class="muted text-xs">default</td></tr>
          <tr><td class="mono">warning_window_long_days</td><td class="mono">30</td><td class="muted text-xs">default</td></tr>
          <tr><td class="mono">cert_warning_window_days</td><td class="mono">60</td><td class="muted text-xs">default</td></tr>
          <tr><td class="mono">initial_deadline_days</td><td class="mono">30</td><td class="muted text-xs">default</td></tr>
        </tbody>
      </table>
    </div>
  `
})
export class AdminComponent {
  running = signal<string | null>(null);
  result = signal<any>(null);

  run(action: string) {
    this.running.set(action);
    setTimeout(() => {
      this.running.set(null);
      this.result.set({
        action,
        hrImported: 2681,
        movementsApplied: 9,
        ifcamChanges: 223,
        exceptions: 17,
      });
    }, 1200);
  }
}
