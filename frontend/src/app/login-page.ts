import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { errorMessage, LoginService } from './opd-api';

@Component({
  imports: [FormsModule],
  template: `
    <section class="login-layout">
      <div>
        <p class="eyebrow">Outpatient department</p>
        <h1>Clinic desk</h1>
        <p class="intro">Register patients, book visits and record consultation summaries in one place.</p>
      </div>
      <form class="card form-stack" (ngSubmit)="signIn()" #form="ngForm">
        <h2>Staff sign in</h2>
        <label>Username
          <input name="username" [(ngModel)]="username" autocomplete="username" required>
        </label>
        <label>Password
          <input name="password" type="password" [(ngModel)]="password" autocomplete="current-password" required>
        </label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button [disabled]="form.invalid || working()">{{ working() ? 'Signing in…' : 'Sign in' }}</button>
      </form>
    </section>
  `,
})
export class LoginPage {
  private readonly login = inject(LoginService);
  private readonly router = inject(Router);
  readonly error = signal('');
  readonly working = signal(false);
  username = '';
  password = '';

  async signIn() {
    if (this.working()) return;
    this.error.set('');
    this.working.set(true);
    try {
      await this.login.signIn(this.username.trim(), this.password);
      await this.router.navigateByUrl('/patients', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.working.set(false);
    }
  }
}
