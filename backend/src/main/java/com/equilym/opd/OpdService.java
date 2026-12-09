package com.equilym.opd;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.equilym.opd.OpdData.AppointmentView;
import com.equilym.opd.OpdData.BookAppointment;
import com.equilym.opd.OpdData.CompleteConsultation;
import com.equilym.opd.OpdData.DailyReport;
import com.equilym.opd.OpdData.DoctorTotals;
import com.equilym.opd.OpdData.NewPatient;
import com.equilym.opd.OpdData.PatientView;
import com.equilym.opd.OpdData.TodayView;

@Service
@Transactional(readOnly = true)
public class OpdService {
    private static final LocalDate EARLIEST_DATE = LocalDate.of(1000, 1, 1);
    private static final LocalDate LATEST_DATE = LocalDate.of(9999, 12, 31);
    private final PatientRepository patients;
    private final AppointmentRepository appointments;
    private final Clock clock;

    OpdService(PatientRepository patients, AppointmentRepository appointments, Clock clock) {
        this.patients = patients;
        this.appointments = appointments;
        this.clock = clock;
    }

    @Transactional
    public PatientView register(NewPatient form) {
        String phone = form.phone().strip();
        String digits = phone.replaceAll("\\D", "");
        if (!phone.matches("\\+?[0-9(). -]+") || digits.length() < 7 || digits.length() > 15) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a phone number with 7 to 15 digits.");
        }
        String savedPhone = phone.startsWith("+") ? "+" + digits : digits;
        Patient patient = new Patient(form.name().strip(), form.gender().strip(), form.age(), savedPhone);
        return PatientView.from(patients.save(patient));
    }

    public List<PatientView> searchPatients(String search) {
        String query = search.strip();
        String digits = query.replaceAll("\\D", "");
        List<Patient> matches = !digits.isEmpty() && query.matches("\\+?[0-9(). -]+")
                ? patients.findByNameContainingIgnoreCaseOrPhoneContainingOrderByNameAscIdAsc(query, digits)
                : patients.findByNameContainingIgnoreCaseOrderByNameAscIdAsc(query);
        return matches.stream().map(PatientView::from).toList();
    }

    @Transactional
    public AppointmentView book(BookAppointment form) {
        checkDate(form.startsAt().toLocalDate());
        Patient patient = findPatient(form.patientId());
        LocalDateTime startsAt = form.startsAt().truncatedTo(ChronoUnit.MICROS);
        Appointment appointment = new Appointment(patient, form.doctor().strip(), startsAt);
        return AppointmentView.from(appointments.save(appointment));
    }

    public TodayView today() {
        LocalDate date = LocalDate.now(clock);
        return new TodayView(date, appointmentsOn(date).stream().map(AppointmentView::from).toList());
    }

    public AppointmentView appointment(long id) {
        Appointment appointment = appointments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found."));
        return AppointmentView.from(appointment);
    }

    @Transactional
    public AppointmentView complete(long id, CompleteConsultation form) {
        Appointment appointment = appointments.findLockedById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found."));
        if (appointment.getConsultation() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This consultation is already complete.");
        }
        appointment.complete(new Consultation(form.temperature(), form.pulse(), form.notes().strip(),
                LocalDateTime.now(clock)));
        return AppointmentView.from(appointment);
    }

    public List<AppointmentView> history(long patientId) {
        findPatient(patientId);
        return appointments.findByPatientIdAndConsultationCompletedAtIsNotNullOrderByConsultationCompletedAtDescIdDesc(
                patientId).stream().map(AppointmentView::from).toList();
    }

    public DailyReport report(LocalDate requestedDate) {
        LocalDate date = requestedDate == null ? LocalDate.now(clock) : requestedDate;
        List<Appointment> visits = appointmentsOn(date);
        var groups = visits.stream().collect(Collectors.groupingBy(Appointment::getDoctor,
                () -> new TreeMap<>(String.CASE_INSENSITIVE_ORDER), Collectors.toList()));
        List<DoctorTotals> byDoctor = groups.entrySet().stream()
                .map(group -> new DoctorTotals(group.getKey(), group.getValue().size(), completedCount(group.getValue())))
                .toList();
        return new DailyReport(date, patients.count(), visits.size(), completedCount(visits), byDoctor);
    }

    private Patient findPatient(long id) {
        return patients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found."));
    }

    private List<Appointment> appointmentsOn(LocalDate date) {
        checkDate(date);
        LocalDateTime lastMoment = date.atTime(LocalTime.MAX.truncatedTo(ChronoUnit.MICROS));
        return appointments.findByStartsAtBetweenOrderByStartsAtAscIdAsc(date.atStartOfDay(), lastMoment);
    }

    private void checkDate(LocalDate date) {
        if (date.isBefore(EARLIEST_DATE) || date.isAfter(LATEST_DATE)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pick a date from year 1000 to 9999.");
        }
    }

    private long completedCount(List<Appointment> visits) {
        return visits.stream().filter(appointment -> appointment.getConsultation() != null).count();
    }
}
