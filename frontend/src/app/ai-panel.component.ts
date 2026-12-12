import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { aiAnswer } from './mock-data';

interface Message { who: 'me' | 'ai'; text: string; sources?: string[]; refused?: boolean; }

@Component({
  selector: 'klx-ai-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <button class="ai-fab" *ngIf="!open()" (click)="open.set(true)" title="Ask the AI assistant">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 6v6l4 2"/></svg>
    </button>

    <div class="ai-panel" *ngIf="open()">
      <header>
        <div class="title">
          <span class="dot"></span>
          <div>
            <b>AI Assistant</b>
            <div class="text-xs muted">Scope: {{ role }}</div>
          </div>
        </div>
        <button class="close" (click)="open.set(false)">×</button>
      </header>
      <div class="log" #log>
        <div *ngIf="messages().length === 0" class="text-sm muted" style="text-align:center;padding:24px">
          Ask about your scope. Every number is checked against the deterministic engines.
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:16px">
            <button class="btn ghost sm" style="font-size:12px;text-align:left" (click)="suggest('What is my next deadline?')">💡 What is my next deadline?</button>
            <button class="btn ghost sm" style="font-size:12px;text-align:left" (click)="suggest('What is my compliance status?')">💡 What is my compliance status?</button>
            <button class="btn ghost sm" style="font-size:12px;text-align:left" (click)="suggest('Recommend training for my role')">💡 Recommend training for my role</button>
          </div>
        </div>

        <div *ngFor="let m of messages()" class="msg" [ngClass]="m.who">
          <div style="white-space:pre-wrap">{{ m.text }}</div>
          <div class="sources" *ngIf="m.sources?.length">
            <b style="font-weight:600">Sources used:</b> {{ m.sources?.join(' · ') }}
          </div>
          <div class="sources" *ngIf="m.refused" style="color:var(--danger)">
            ⚠ Request refused by prompt sanitizer · logged to audit
          </div>
        </div>
        <div *ngIf="thinking()" class="msg ai">
          <span class="muted">Thinking</span>
          <span class="dot-pulse"></span>
        </div>
      </div>
      <footer>
        <input [(ngModel)]="q" placeholder="Ask about your scope…" (keyup.enter)="send()" />
        <button class="btn" (click)="send()">Send</button>
      </footer>
    </div>
  `,
  styles: [`
    .dot-pulse { display:inline-block; width:4px; height:4px; border-radius:50%; background:var(--text-muted); margin-left:4px; animation: pulse 1.2s infinite; }
    @keyframes pulse { 0%,100% { opacity:.3; transform:scale(1); } 50% { opacity:1; transform:scale(1.3); } }
  `]
})
export class AiPanelComponent {
  role = localStorage.getItem('klx.role') ?? 'Employee';
  email = localStorage.getItem('klx.email') ?? '';
  open = signal(false);
  q = '';
  messages = signal<Message[]>([]);
  thinking = signal(false);

  suggest(text: string) {
    this.q = text;
    this.send();
  }

  send() {
    const prompt = this.q.trim();
    if (!prompt) return;
    this.messages.update(m => [...m, { who: 'me', text: prompt }]);
    this.q = '';
    this.thinking.set(true);
    setTimeout(() => {
      const a = aiAnswer(prompt, this.role, this.email);
      this.messages.update(m => [...m, { who: 'ai', text: a.text, sources: a.sources, refused: a.refused }]);
      this.thinking.set(false);
    }, 600 + Math.random() * 400);
  }
}
