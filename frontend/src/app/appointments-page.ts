import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookingForm, errorMessage, OpdApi, Patient, Today } from './opd-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <header class="page-heading">
      <p class="eyebrow">02 / Scheduling</p>
      <h1>Appointments</h1>
      <p>Book a visit and see the clinic's schedule for today.</p>
    </header>

    <div class="workspace-grid">
      <form class="card form-stack" (ngSubmit)="book()" #form="ngForm">
        <h2>Book appointment</h2>
        <label>Patient
          <select name="patientId" [(ngModel)]="booking.patientId" required>
            <option [ngValue]="null" disabled>Select patient</option>
            @for (person of patients(); track person.id) {
              <option [ngValue]="person.id">{{ person.name }} · {{ person.phone }}</option>
            }
          </select>
        </label>
        @if (patientError()) {
          <p class="error" role="alert">{{ patientError() }}</p>
          <button type="button" class="secondary" (click)="loadPatients()">Reload patients</button>
        } @else if (patientsReady() && !patients().length) {
          <p class="muted"><a routerLink="/patients">Register a patient</a> before booking.</p>
        }
        <label>Doctor
          <input name="doctor" [(ngModel)]="booking.doctor" placeholder="e.g. Dr. Mehta" required maxlength="100">
        </label>
        <label>Appointment date and time
          <input name="startsAt" type="datetime-local" [(ngModel)]="booking.startsAt" required>
        </label>
        @if (saveError()) { <p class="error" role="alert">{{ saveError() }}</p> }
        @if (saved()) { <p class="success" role="status">{{ saved() }}</p> }
        <button [disabled]="form.invalid || saving() || !patientsReady() || !patients().length">
          {{ saving() ? 'Booking…' : 'Book appointment' }}
        </button>
      </form>

      <section class="card list-card">
        <div class="split-row">
          <h2>Today's appointments</h2>
          <button type="button" class="secondary small" (click)="loadToday()" [disabled]="loading()">Refresh</button>
        </div>
        @if (todayError()) {
          <p class="error" role="alert">{{ todayError() }}</p>
        } @else if (loading()) {
          <p class="muted" role="status">Loading appointments…</p>
        } @else if (today(); as day) {
          <p class="muted">{{ day.date | date:'fullDate' }}</p>
          <ul class="rows">
            @for (visit of day.appointments; track visit.id) {
              <li class="split-row">
                <div>
                  <strong>{{ visit.startsAt | date:'shortTime' }} · {{ visit.patientName }}</strong>
                  <span class="muted row-note">{{ visit.doctor }}</span>
                  <span class="badge" [class.done]="visit.consultation">
                    {{ visit.consultation ? 'Completed' : 'Booked' }}
                  </span>
                </div>
                <a class="button secondary small" [routerLink]="['/appointments', visit.id, 'consultation']">
                  {{ visit.consultation ? 'View summary' : 'Consult' }}
                </a>
              </li>
            } @empty {
              <li class="empty">No appointments booked for today.</li>
            }
          </ul>
        }
      </section>
    </div>
  `,
})
export class AppointmentsPage implements OnInit {
  private readonly api = inject(OpdApi);
  private readonly route = inject(ActivatedRoute);
  private scheduleCount = 0;
  booking: BookingForm = { patientId: null, doctor: '', startsAt: '' };
  readonly patients = signal<Patient[]>([]);
  readonly patientsReady = signal(false);
  readonly today = signal<Today | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly saved = signal('');
  readonly saveError = signal('');
  readonly patientError = signal('');
  readonly todayError = signal('');

  ngOnInit() {
    void this.loadPatients();
    void this.loadToday();
  }

  async loadPatients() {
    this.patientError.set('');
    try {
      const patients = await this.api.patients();
      const chosenId = Number(this.route.snapshot.queryParamMap.get('patient'));
      this.patients.set(patients);
      this.booking.patientId = patients.some((person) => person.id === chosenId) ? chosenId : null;
      this.patientsReady.set(true);
    } catch (error) {
      this.patientError.set(errorMessage(error));
    }
  }

  async loadToday() {
    const request = ++this.scheduleCount;
    this.loading.set(true);
    this.todayError.set('');
    try {
      const today = await this.api.today();
      if (request === this.scheduleCount) this.today.set(today);
    } catch (error) {
      if (request === this.scheduleCount) this.todayError.set(errorMessage(error));
    } finally {
      if (request === this.scheduleCount) this.loading.set(false);
    }
  }

  async book() {
    if (this.saving()) return;
    this.saved.set('');
    this.saveError.set('');
    this.saving.set(true);
    try {
      const visit = await this.api.book(this.booking);
      this.booking = { patientId: null, doctor: '', startsAt: '' };
      await this.loadToday();
      const scheduledDate = visit.startsAt.slice(0, 10);
      this.saved.set(`Appointment booked for ${visit.patientName} on ${scheduledDate}.`);
    } catch (error) {
      this.saveError.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
