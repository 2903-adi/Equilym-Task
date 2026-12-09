# Equilym OPD

An outpatient department demo for patient registration, appointment booking, and consultation summaries. It also includes a staff login and a daily activity report.

- `backend/`: Java 21, Spring Boot, Spring Data JPA, and MySQL
- `frontend/`: Angular 22

## Run locally

Install Java 21, Maven 3.9+, and Node.js 24.15+ (24.x). Confirm with `java -version`, `mvn -version`, and `node -v`.

### 1. Set up MySQL

If MySQL is already running on port `3306`, use an admin account in MySQL Workbench or the MySQL console to run `backend/database/setup.sql`. This creates the `opd` database and an app user. Spring Boot creates the tables on startup.

If you prefer Docker, run `docker compose up -d --wait` from the project root with Docker Desktop running. Docker publishes MySQL on port `3307`. In the PowerShell terminal you will use for the backend, set:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3307/opd"
```

### 2. Start the backend

From `backend/`:

```powershell
mvn spring-boot:run
```

The API listens on `http://127.0.0.1:8080`. Use `DB_URL`, `DB_USER`, and `DB_PASSWORD` to override the local database settings. `OPD_USERNAME` and `OPD_PASSWORD` override the demo login.

### 3. Start the frontend

From `frontend/` in a second terminal:

```powershell
npm ci
npm start
```

Open `http://localhost:4200` and sign in with `demo` / `opd-demo`. The Angular development server forwards `/api` requests to Spring Boot. Use fictional patient data for the demo.

### Optional: load sample data

After the backend has started and created the tables, select the `opd` database and run `backend/database/sample-data.sql` in MySQL Workbench. Or, from the project root, run one of these PowerShell commands:

```powershell
mysql -u opd -p opd -e "source backend/database/sample-data.sql"
Get-Content -Raw backend/database/sample-data.sql | docker compose exec -T mysql mysql -u opd -popd-local opd
```

Use the first command for local MySQL (enter `opd-local` with the default setup) or the second for Docker. The script adds six fictional patients and visits for yesterday, today, and tomorrow, with both completed and pending consultations. Running it again on the same day skips existing sample records.

## Demo in the interview

1. Register a fictional patient such as Mira Sen, age 28, with phone `2025550190`. Search first by `Mira`, then by `0190`. If you want to demo with an existing patient, search for `0116` to find Sam Verma in the seed data.
2. Select **Book** beside the patient, enter a doctor and a time today, and point out their **Waiting** entry on the clinic timeline. **Next in queue** highlights the earliest scheduled visit that isn't complete yet.
3. Open **Consult** on your patient's visit. Enter `36.7` °C, `76` bpm, and a note such as “Routine follow-up.” Select **Mark consultation complete**. Go back to the queue to show the visit marked **Completed** and the counts updated.
4. Open **Patients → History** for that patient to show the newest completed visit, its vitals, and the expandable notes. Finish on **Reports** to show the visit counted under the assigned doctor.

For an extra check, book a visit for tomorrow: it should be absent from today's schedule and present in tomorrow's report.

## Explain the code flow

Angular page → `OpdApi` → Spring `OpdController` → `OpdService` → JPA repositories → MySQL. The controller validates the incoming request and returns response records. Angular uses those responses to refresh the relevant part of the screen.

- `PatientsPage` → `register` and `searchPatients`. Phone numbers are stored in a consistent format. Search accepts a partial phone number or a name in any letter case.
- `AppointmentsPage` → `book` and `today`. Every appointment references a patient. Today's query includes midnight today and excludes midnight tomorrow, using the backend's local date.
- `ConsultationPage` → `complete`; `PatientsPage` → `history`. A visit has at most one summary. It is embedded in the appointment so the timestamp and vitals are saved together. A database write lock prevents two submissions from overwriting each other.
- `LoginPage` and `ReportsPage` → `SecurityConfig` and `report`. One demo staff account protects the API. Reports count appointments scheduled on the selected date and show how many of those visits have a summary.

If asked why there is no doctor table: the assignment only needs a doctor on each visit, so the doctor's name is stored on the appointment. Likewise, the consultation doesn't need its own table because it belongs to exactly one appointment and has no separate lifecycle.

The demo uses HTTP Basic with a single account and keeps the login in browser memory. Refreshing or signing out clears it. Appointment times represent the clinic's local time; there is no time-zone conversion between the form and the server.

## Verify

- `mvn test` in `backend/` tests login, registration/search, the date boundary, consultation history, invalid input, and reports against an isolated in-memory test database.
- `npm run build` in `frontend/` checks the Angular templates and compiles the production build.
