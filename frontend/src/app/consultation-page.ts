import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Appointment, ConsultationForm, errorMessage, OpdApi } from './opd-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <header class="page-heading">
      <a routerLink="/appointments" class="back-link">← Today's appointments</a>
      <p class="eyebrow">03 / Clinic visit</p>
      <h1>Consultation</h1>
      <p>Record the patient's vitals and a short summary of the visit.</p>
    </header>

    @if (loadError()) {
      <p class="error" role="alert">{{ loadError() }}</p>
    } @else if (appointment(); as visit) {
      <div class="workspace-grid">
        <section class="card visit-details">
          <h2>{{ visit.patientName }}</h2>
          <p>{{ visit.doctor }} · {{ visit.startsAt | date:'medium' }}</p>
          <span class="badge" [class.done]="visit.consultation">
            {{ visit.consultation ? 'Completed' : 'Booked' }}
          </span>
        </section>

        @if (visit.consultation; as summary) {
          <section class="card form-stack">
            <h2>Completed summary</h2>
            <p class="muted">{{ summary.completedAt | date:'medium' }}</p>
            <div class="field-grid">
              <p><strong>Temperature</strong><br>{{ summary.temperature }} °C</p>
              <p><strong>Pulse</strong><br>{{ summary.pulse }} bpm</p>
            </div>
            <div>
              <strong>Notes</strong>
              <p class="notes">{{ summary.notes }}</p>
            </div>
          </section>
        } @else {
          <form class="card form-stack" (ngSubmit)="complete()" #form="ngForm">
            <h2>Consultation summary</h2>
            <div class="field-grid">
              <label>Temperature (°C)
                <input name="temperature" type="number" step="0.1" min="25" max="50"
                  [(ngModel)]="summaryForm.temperature" required>
              </label>
              <label>Pulse (bpm)
                <input name="pulse" type="number" step="1" min="20" max="300"
                  [(ngModel)]="summaryForm.pulse" required>
              </label>
            </div>
            <label>Short notes
              <textarea name="notes" rows="5" [(ngModel)]="summaryForm.notes" maxlength="500" required></textarea>
            </label>
            @if (saveError()) { <p class="error" role="alert">{{ saveError() }}</p> }
            <button [disabled]="form.invalid || saving()">
              {{ saving() ? 'Saving…' : 'Mark consultation complete' }}
            </button>
          </form>
        }
      </div>
    } @else {
      <p class="muted" role="status">Loading appointment…</p>
    }
  `,
})
export class ConsultationPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(OpdApi);
  readonly appointment = signal<Appointment | null>(null);
  readonly loadError = signal('');
  readonly saveError = signal('');
  readonly saving = signal(false);
  summaryForm: ConsultationForm = { temperature: null, pulse: null, notes: '' };

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isSafeInteger(id) || id < 1) {
      this.loadError.set('Appointment not found.');
      return;
    }
    try {
      this.appointment.set(await this.api.appointment(id));
    } catch (error) {
      this.loadError.set(errorMessage(error));
    }
  }

  async complete() {
    const visit = this.appointment();
    if (!visit || this.saving()) return;
    this.saveError.set('');
    this.saving.set(true);
    try {
      this.appointment.set(await this.api.complete(visit.id, this.summaryForm));
    } catch (error) {
      this.saveError.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
