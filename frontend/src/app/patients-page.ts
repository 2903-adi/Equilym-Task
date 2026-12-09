import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Appointment, errorMessage, OpdApi, Patient, PatientForm } from './opd-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <header class="page-heading">
      <p class="eyebrow">01 / Front desk</p>
      <h1>Patients</h1>
      <p>Register a patient or look up a previous visit.</p>
    </header>

    <div class="workspace-grid">
      <form class="card form-stack" (ngSubmit)="register()" #form="ngForm">
        <h2>Register patient</h2>
        <label>Full name
          <input name="name" [(ngModel)]="patient.name" required maxlength="100">
        </label>
        <div class="field-grid">
          <label>Gender
            <select name="gender" [(ngModel)]="patient.gender" required>
              <option value="" disabled>Select gender</option>
              <option>Female</option>
              <option>Male</option>
              <option>Other</option>
              <option>Prefer not to say</option>
            </select>
          </label>
          <label>Age
            <input name="age" type="number" [(ngModel)]="patient.age" min="0" max="130" step="1" required>
          </label>
        </div>
        <label>Phone number
          <input name="phone" type="tel" [(ngModel)]="patient.phone" required maxlength="25">
        </label>
        @if (saveError()) { <p class="error" role="alert">{{ saveError() }}</p> }
        @if (saved()) { <p class="success" role="status">{{ saved() }}</p> }
        <button [disabled]="form.invalid || saving()">{{ saving() ? 'Registering…' : 'Register patient' }}</button>
      </form>

      <section class="card list-card">
        <h2>Patient directory</h2>
        <form class="search-bar" (ngSubmit)="loadPatients()">
          <label>Search by name or phone
            <input name="search" type="search" [(ngModel)]="search" placeholder="e.g. Maya or 98765">
          </label>
          <button type="submit" class="secondary">Search</button>
        </form>
        @if (listError()) {
          <p class="error" role="alert">{{ listError() }}</p>
        } @else if (loading()) {
          <p class="muted" role="status">Loading patients…</p>
        } @else {
          <ul class="rows">
            @for (person of patients(); track person.id) {
              <li class="split-row">
                <div>
                  <strong>{{ person.name }}</strong>
                  <span class="muted row-note">{{ person.gender }} · {{ person.age }} yrs · {{ person.phone }}</span>
                </div>
                <div class="row-actions">
                  <button type="button" class="secondary small" (click)="showHistory(person)">History</button>
                  <a class="button small" routerLink="/appointments" [queryParams]="{ patient: person.id }">Book</a>
                </div>
              </li>
            } @empty {
              <li class="empty">No patients found.</li>
            }
          </ul>
        }
      </section>
    </div>

    @if (selectedPatient(); as person) {
      <section class="card history">
        <div class="split-row">
          <h2>Consultation history · {{ person.name }}</h2>
          <button type="button" class="secondary small" (click)="closeHistory()">Close</button>
        </div>
        @if (historyError()) {
          <p class="error" role="alert">{{ historyError() }}</p>
        } @else if (loadingHistory()) {
          <p class="muted" role="status">Loading history…</p>
        } @else {
          <ul class="rows">
            @for (visit of completedVisits(); track visit.id) {
              @if (visit.consultation; as summary) {
                <li class="history-row">
                  <strong>{{ visit.doctor }}</strong>
                  <span class="muted row-note">Visit: {{ visit.startsAt | date:'medium' }}</span>
                  <span class="muted row-note">Completed: {{ summary.completedAt | date:'medium' }}</span>
                  <p>{{ summary.temperature }} °C · {{ summary.pulse }} bpm</p>
                  <p class="notes">{{ summary.notes }}</p>
                </li>
              }
            } @empty {
              <li class="empty">No completed consultations yet.</li>
            }
          </ul>
        }
      </section>
    }
  `,
})
export class PatientsPage implements OnInit {
  private readonly api = inject(OpdApi);
  private searchCount = 0;
  private historyCount = 0;
  patient: PatientForm = this.blankPatient();
  search = '';
  readonly patients = signal<Patient[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly saved = signal('');
  readonly saveError = signal('');
  readonly listError = signal('');
  readonly selectedPatient = signal<Patient | null>(null);
  readonly completedVisits = signal<Appointment[]>([]);
  readonly loadingHistory = signal(false);
  readonly historyError = signal('');

  ngOnInit() {
    void this.loadPatients();
  }

  async loadPatients() {
    const request = ++this.searchCount;
    this.loading.set(true);
    this.listError.set('');
    try {
      const patients = await this.api.patients(this.search);
      if (request === this.searchCount) this.patients.set(patients);
    } catch (error) {
      if (request === this.searchCount) this.listError.set(errorMessage(error));
    } finally {
      if (request === this.searchCount) this.loading.set(false);
    }
  }

  async register() {
    if (this.saving()) return;
    this.saving.set(true);
    this.saved.set('');
    this.saveError.set('');
    try {
      const person = await this.api.register(this.patient);
      this.saved.set(`${person.name} was registered.`);
      this.patient = this.blankPatient();
      this.search = '';
      await this.loadPatients();
    } catch (error) {
      this.saveError.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async showHistory(person: Patient) {
    const request = ++this.historyCount;
    this.selectedPatient.set(person);
    this.loadingHistory.set(true);
    this.historyError.set('');
    try {
      const visits = await this.api.history(person.id);
      if (request === this.historyCount) this.completedVisits.set(visits);
    } catch (error) {
      if (request === this.historyCount) this.historyError.set(errorMessage(error));
    } finally {
      if (request === this.historyCount) this.loadingHistory.set(false);
    }
  }

  closeHistory() {
    this.historyCount++;
    this.selectedPatient.set(null);
  }

  private blankPatient(): PatientForm {
    return { name: '', gender: '', age: null, phone: '' };
  }
}
