import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { AiPanelComponent } from './ai-panel.component';
import { filter } from 'rxjs';

@Component({
  selector: 'klx-app',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, AiPanelComponent],
  template: `
    <!-- Login screen (no shell) -->
    <router-outlet *ngIf="!role()"></router-outlet>

    <!-- Main shell -->
    <div class="shell" *ngIf="role() as r">
      <aside class="sidebar">
        <div class="brand">
          <div class="logo">K</div>
          <div>
            <b>KLX Hub</b>
            <div class="sub">Learning</div>
          </div>
        </div>

        <div class="section-label">Workspace</div>
        <nav>
          <a routerLink="/mine" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            My Learning
          </a>
          <a *ngIf="r === 'Manager' || r === 'Training'" routerLink="/team" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Team
          </a>
          <a *ngIf="r === 'Training'" routerLink="/company" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>
            Company
          </a>
          <a *ngIf="r === 'Training' || r === 'Finance'" routerLink="/kpis" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>
            Executive KPIs
          </a>
          <a routerLink="/catalogue" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            Catalogue
          </a>
        </nav>

        <div class="section-label" *ngIf="r === 'Training'">Admin</div>
        <nav *ngIf="r === 'Training'">
          <a routerLink="/admin" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            Admin Console
          </a>
          <a routerLink="/audit" routerLinkActive="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h6"/></svg>
            Audit Log
          </a>
        </nav>

        <div class="user">
          <div class="av">{{ initials() }}</div>
          <div class="info">
            <b>{{ displayName() }}</b>
            <span>{{ r }}</span>
          </div>
          <button (click)="logout()">Sign out</button>
        </div>
      </aside>

      <div class="main">
        <div class="topbar">
          <div>
            <div class="breadcrumb">KLX Hub · {{ pageTitle() }}</div>
            <h1>{{ pageTitle() }}</h1>
          </div>
          <div class="right">
            <span class="badge brand">{{ r }}</span>
          </div>
        </div>
        <div class="content">
          <router-outlet></router-outlet>
        </div>
      </div>
    </div>

    <klx-ai-panel *ngIf="role()"></klx-ai-panel>
  `
})
export class AppComponent {
  role = signal<string | null>(localStorage.getItem('klx.role'));
  email = signal<string | null>(localStorage.getItem('klx.email'));
  pageTitle = signal<string>('My Learning');

  constructor(private router: Router) {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const url: string = e.urlAfterRedirects || e.url || '';
      const map: Record<string,string> = {
        '/mine': 'My Learning', '/team': 'Team', '/company': 'Company',
        '/kpis': 'Executive KPIs', '/catalogue': 'Catalogue',
        '/admin': 'Admin Console', '/audit': 'Audit Log'
      };
      this.pageTitle.set(map[url] ?? 'KLX Hub');
    });
  }

  initials(): string {
    const e = this.email() ?? '';
    const n = e.split('@')[0].split('.').filter(x => x && !/^\d+$/.test(x));
    return (n[0]?.[0] ?? '?').toUpperCase() + (n[1]?.[0] ?? '').toUpperCase();
  }

  displayName(): string {
    const e = this.email() ?? '';
    const parts = e.split('@')[0].split('.').filter(x => x && !/^\d+$/.test(x));
    return parts.map(p => p[0].toUpperCase() + p.slice(1)).join(' ');
  }

  logout() {
    localStorage.clear();
    // Hard-navigate to the login page — a single sync action, no router/reload race.
    window.location.assign('/');
  }
}
