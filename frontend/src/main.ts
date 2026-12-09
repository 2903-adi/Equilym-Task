import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CanActivateFn, provideRouter, Router, RouterLink, RouterLinkActive, RouterOutlet, Routes } from '@angular/router';
import { AppointmentsPage } from './app/appointments-page';
import { ConsultationPage } from './app/consultation-page';
import { LoginPage } from './app/login-page';
import { addLogin, LoginService } from './app/opd-api';
import { PatientsPage } from './app/patients-page';
import { ReportsPage } from './app/reports-page';

const staffOnly: CanActivateFn = () => !!inject(LoginService).username() || inject(Router).createUrlTree(['/login']);

const routes: Routes = [
  { path: '', redirectTo: 'patients', pathMatch: 'full' },
  { path: 'login', component: LoginPage },
  { path: 'patients', component: PatientsPage, canActivate: [staffOnly] },
  { path: 'appointments', component: AppointmentsPage, canActivate: [staffOnly] },
  { path: 'appointments/:id/consultation', component: ConsultationPage, canActivate: [staffOnly] },
  { path: 'reports', component: ReportsPage, canActivate: [staffOnly] },
  { path: '**', redirectTo: 'patients' },
];

@Component({
  selector: 'opd-app',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" routerLink="/patients"><span class="brand-mark" aria-hidden="true">+</span> Equilym OPD</a>
        @if (login.username()) {
          <nav aria-label="Main navigation">
            <a routerLink="/patients" routerLinkActive="active" ariaCurrentWhenActive="page">Patients</a>
            <a routerLink="/appointments" routerLinkActive="active" ariaCurrentWhenActive="page">Appointments</a>
            <a routerLink="/reports" routerLinkActive="active" ariaCurrentWhenActive="page">Reports</a>
          </nav>
          <button type="button" class="secondary small" (click)="signOut()">Sign out</button>
        }
      </div>
    </header>
    <main class="shell">
      <router-outlet></router-outlet>
    </main>
  `,
})
class App {
  readonly login = inject(LoginService);
  private readonly router = inject(Router);

  signOut() {
    this.login.signOut();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}

bootstrapApplication(App, {
  providers: [provideRouter(routes), provideHttpClient(withInterceptors([addLogin]))],
}).catch(console.error);
