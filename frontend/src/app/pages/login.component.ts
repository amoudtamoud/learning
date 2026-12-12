import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

interface RoleCard { role: string; email: string; name: string; subtitle: string; emoji: string; }

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="login-shell">
      <div class="login-card">
        <div class="brand">
          <div class="logo">K</div>
          <div>
            <h1>KLX Learning Hub</h1>
            <div class="sub">Training management &amp; intelligence</div>
          </div>
        </div>

        <label style="margin-bottom:12px;color:var(--text);font-weight:500">Choose a demo role</label>

        <div class="role-card"
             *ngFor="let r of roles"
             [class.selected]="selected() === r.role"
             (click)="selected.set(r.role)">
          <div class="role-ico">
            <span style="font-size:16px">{{ r.emoji }}</span>
          </div>
          <div class="role-text" style="flex:1">
            <b>{{ r.role }}</b>
            <span>{{ r.name }} · {{ r.subtitle }}</span>
          </div>
          <svg *ngIf="selected() === r.role" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
        </div>

        <button class="btn" style="width:100%;margin-top:16px;padding:10px"
                (click)="start()">
          Start demo session
        </button>
        <p class="text-xs muted" style="margin-top:12px;text-align:center">
          Training and Finance are the same person in <b>separate</b> sessions — never combined.
        </p>
      </div>
    </div>
  `
})
export class LoginComponent {
  roles: RoleCard[] = [
    { role:'Employee', email:'adriana.esteves.00279@example.invalid',       name:'Adriana Esteves',     subtitle:'External · CACIB',               emoji:'👤' },
    { role:'Manager',  email:'adriana.ramos.01875@example.invalid',         name:'Adriana Ramos',        subtitle:'Internal · 78 reports',          emoji:'👥' },
    { role:'Training', email:'pedro.almeida.luar.00030@example.invalid',    name:'Pedro Almeida Luar',   subtitle:'Internal · Corporate Services',  emoji:'🎓' },
    { role:'Finance',  email:'pedro.almeida.luar.00030@example.invalid',    name:'Pedro Almeida Luar',   subtitle:'Finance scope',                  emoji:'💰' },
  ];
  selected = signal<string>('Training');

  constructor(private router: Router) {}

  start() {
    const r = this.roles.find(x => x.role === this.selected())!;
    localStorage.setItem('klx.role', r.role);
    localStorage.setItem('klx.email', r.email);
    localStorage.setItem('klx.token', 'mock-demo-token');
    const landing = r.role === 'Employee' ? '/mine' :
                    r.role === 'Manager'  ? '/team' :
                    r.role === 'Finance'  ? '/kpis' : '/company';
    // Single hard navigation — avoids the race between router.navigateByUrl() (async)
    // and location.reload() (sync), which otherwise reloaded "/" and dumped us back on login.
    window.location.assign(landing);
  }
}
