import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DailyReport, errorMessage, OpdApi } from './opd-api';

@Component({
  imports: [DatePipe, FormsModule],
  template: `
    <header class="page-heading">
      <p class="eyebrow">Daily activity</p>
      <h1>Reports</h1>
      <p>See how many appointments were scheduled and completed for any clinic day.</p>
    </header>

    <form class="card search-bar report-filter" (ngSubmit)="load()">
      <label>Report date
        <input type="date" name="date" [(ngModel)]="date">
      </label>
      <button [disabled]="loading()">Run report</button>
    </form>

    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    } @else if (loading()) {
      <p class="muted" role="status">Loading report…</p>
    } @else if (report(); as day) {
      <p class="muted report-date">{{ day.date | date:'fullDate' }}</p>
      <div class="report-grid">
        <section class="card stat"><span>Total registered patients</span><strong>{{ day.patients }}</strong></section>
        <section class="card stat"><span>Appointments booked</span><strong>{{ day.booked }}</strong></section>
        <section class="card stat"><span>Consultations completed</span><strong>{{ day.completed }}</strong></section>
        <section class="card stat"><span>Awaiting consultation</span><strong>{{ day.booked - day.completed }}</strong></section>
      </div>
      <section class="card list-card report-breakdown">
        <h2>By doctor</h2>
        @if (day.byDoctor.length) {
          <table>
            <thead><tr><th scope="col">Doctor</th><th scope="col">Booked</th><th scope="col">Completed</th></tr></thead>
            <tbody>
              @for (row of day.byDoctor; track row.doctor) {
                <tr><th scope="row">{{ row.doctor }}</th><td>{{ row.booked }}</td><td>{{ row.completed }}</td></tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="empty">No appointments on this date.</p>
        }
      </section>
    }
  `,
})
export class ReportsPage implements OnInit {
  private readonly api = inject(OpdApi);
  date = '';
  readonly report = signal<DailyReport | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  ngOnInit() {
    void this.load();
  }

  async load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const report = await this.api.report(this.date);
      this.report.set(report);
      this.date = report.date;
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
