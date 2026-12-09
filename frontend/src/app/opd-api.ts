import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, tap } from 'rxjs';

export interface PatientForm {
  name: string;
  gender: string;
  age: number | null;
  phone: string;
}

export interface Patient extends PatientForm {
  id: number;
  age: number;
}

export interface BookingForm {
  patientId: number | null;
  doctor: string;
  startsAt: string;
}

export interface ConsultationForm {
  temperature: number | null;
  pulse: number | null;
  notes: string;
}

export interface Consultation extends ConsultationForm {
  temperature: number;
  pulse: number;
  completedAt: string;
}

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  doctor: string;
  startsAt: string;
  consultation: Consultation | null;
}

export interface Today {
  date: string;
  appointments: Appointment[];
}

export interface DailyReport {
  date: string;
  patients: number;
  booked: number;
  completed: number;
  byDoctor: { doctor: string; booked: number; completed: number }[];
}

@Injectable({ providedIn: 'root' })
export class LoginService {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal('');
  private authorization = '';
  readonly username = this.currentUser.asReadonly();

  async signIn(username: string, password: string) {
    const bytes = new TextEncoder().encode(`${username}:${password}`);
    const encoded = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
    const authorization = `Basic ${btoa(encoded)}`;
    const user = await firstValueFrom(
      this.http.get<{ username: string }>('/api/login', { headers: { Authorization: authorization } }),
    );
    this.authorization = authorization;
    this.currentUser.set(user.username);
  }

  authHeader() {
    return this.authorization;
  }

  signOut() {
    this.authorization = '';
    this.currentUser.set('');
  }
}

export const addLogin: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || request.url === '/api/login') return next(request);

  const login = inject(LoginService);
  const router = inject(Router);
  const authorization = login.authHeader();
  const signedRequest = authorization
    ? request.clone({ setHeaders: { Authorization: authorization } })
    : request;

  return next(signedRequest).pipe(tap({
    error: (error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 &&
          authorization && login.authHeader() === authorization) {
        login.signOut();
        void router.navigateByUrl('/login', { replaceUrl: true });
      }
    },
  }));
};

export function errorMessage(error: unknown) {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 401) return 'Check your username and password.';
    if (error.status === 0 || error.status >= 500) return 'Could not reach the OPD service. Try again.';
    const fields = error.error?.fields as Record<string, string> | undefined;
    if (fields) {
      const fieldNames: Record<string, string> = { patientId: 'patient', startsAt: 'date and time' };
      return Object.entries(fields).map(([field, message]) => `${fieldNames[field] ?? field}: ${message}.`).join(' ');
    }
    if (typeof error.error?.message === 'string') return error.error.message;
  }
  return 'Something went wrong. Try again.';
}

@Injectable({ providedIn: 'root' })
export class OpdApi {
  private readonly http = inject(HttpClient);

  patients(search = '') {
    return firstValueFrom(this.http.get<Patient[]>('/api/patients', { params: { search } }));
  }

  register(form: PatientForm) {
    return firstValueFrom(this.http.post<Patient>('/api/patients', form));
  }

  book(form: BookingForm) {
    return firstValueFrom(this.http.post<Appointment>('/api/appointments', form));
  }

  today() {
    return firstValueFrom(this.http.get<Today>('/api/appointments/today'));
  }

  appointment(id: number) {
    return firstValueFrom(this.http.get<Appointment>(`/api/appointments/${id}`));
  }

  complete(id: number, form: ConsultationForm) {
    return firstValueFrom(this.http.post<Appointment>(`/api/appointments/${id}/consultation`, form));
  }

  history(id: number) {
    return firstValueFrom(this.http.get<Appointment[]>(`/api/patients/${id}/consultations`));
  }

  report(date = '') {
    return firstValueFrom(this.http.get<DailyReport>('/api/reports/daily', {
      params: date ? { date } : {},
    }));
  }
}
