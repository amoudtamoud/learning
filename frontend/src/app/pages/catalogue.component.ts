import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MOCK_CATALOGUE } from '../mock-data';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="section-header">
      <div>
        <h1>Catalogue</h1>
        <p>{{ MOCK_CATALOGUE.length }} courses across 4 providers. Deactivated courses stay for history; mandatory obligations keep their target dates.</p>
      </div>
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <input [(ngModel)]="q" (ngModelChange)="filter()" placeholder="Search courses…" style="max-width:280px"/>
        <select [(ngModel)]="provider" (ngModelChange)="filter()" style="max-width:180px">
          <option value="">All providers</option>
          <option>LinkedIn Learning</option>
          <option>Pluralsight</option>
          <option>IFCAM</option>
          <option>Internal</option>
        </select>
        <select [(ngModel)]="category" (ngModelChange)="filter()" style="max-width:180px">
          <option value="">All categories</option>
          <option>Compliance</option>
          <option>Security</option>
          <option>Risk</option>
          <option>Tech</option>
          <option>Soft skills</option>
        </select>
        <label class="row" style="margin:0;font-size:12px">
          <input type="checkbox" style="width:auto;margin:0 6px 0 0" [(ngModel)]="showInactive" (ngModelChange)="filter()"/>
          Show inactive
        </label>
        <div class="spacer"></div>
        <button class="btn sm">+ Add course</button>
      </div>

      <div class="grid grid-3">
        <div *ngFor="let c of shown()" style="padding:16px;border:1px solid var(--border);border-radius:10px;background:var(--surface);transition:box-shadow .12s;cursor:pointer"
             onmouseover="this.style.boxShadow='var(--shadow)'" onmouseout="this.style.boxShadow='none'">
          <div class="row" style="margin-bottom:10px">
            <span class="badge brand">{{ c.category }}</span>
            <div class="spacer"></div>
            <span class="badge" *ngIf="!c.active" style="background:var(--surface-2);color:var(--text-muted)">Inactive</span>
          </div>
          <div style="font-weight:600;margin-bottom:6px">{{ c.title }}</div>
          <div class="text-xs muted" style="margin-bottom:10px">{{ c.provider }} · {{ c.id }}</div>
          <div class="row text-sm">
            <span><b>{{ c.duration }}h</b> <span class="muted">duration</span></span>
            <div class="spacer"></div>
            <span *ngIf="c.cost > 0" style="font-weight:600">€{{ c.cost }}</span>
            <span *ngIf="c.cost === 0" class="badge success">Free</span>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CatalogueComponent {
  MOCK_CATALOGUE = MOCK_CATALOGUE;
  q = ''; provider = ''; category = ''; showInactive = false;
  shown = signal(MOCK_CATALOGUE.filter(c => c.active));

  filter() {
    const s = this.q.toLowerCase().trim();
    this.shown.set(MOCK_CATALOGUE.filter(c =>
      (this.showInactive || c.active) &&
      (!this.provider || c.provider === this.provider) &&
      (!this.category || c.category === this.category) &&
      (!s || c.title.toLowerCase().includes(s) || c.id.toLowerCase().includes(s))
    ));
  }
}
