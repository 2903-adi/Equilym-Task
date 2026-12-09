package com.equilym.opd;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public final class OpdData {
    private OpdData() {}

    public record NewPatient(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 30) String gender,
            @NotNull @Min(0) @Max(130) Integer age,
            @NotBlank @Size(max = 25) String phone) {}

    public record BookAppointment(
            @NotNull @Positive Long patientId,
            @NotBlank @Size(max = 100) String doctor,
            @NotNull LocalDateTime startsAt) {}

    public record CompleteConsultation(
            @NotNull @DecimalMin("25.0") @DecimalMax("50.0") @Digits(integer = 2, fraction = 1)
            BigDecimal temperature,
            @NotNull @Min(20) @Max(300) Integer pulse,
            @NotBlank @Size(max = 500) String notes) {}

    public record PatientView(long id, String name, String gender, int age, String phone) {
        static PatientView from(Patient patient) {
            return new PatientView(patient.getId(), patient.getName(), patient.getGender(),
                    patient.getAge(), patient.getPhone());
        }
    }

    public record ConsultationView(BigDecimal temperature, int pulse, String notes, LocalDateTime completedAt) {
        static ConsultationView from(Consultation summary) {
            return new ConsultationView(summary.getTemperature(), summary.getPulse(),
                    summary.getNotes(), summary.getCompletedAt());
        }
    }

    public record AppointmentView(long id, long patientId, String patientName, String doctor,
                                  LocalDateTime startsAt, ConsultationView consultation) {
        static AppointmentView from(Appointment appointment) {
            Patient patient = appointment.getPatient();
            Consultation summary = appointment.getConsultation();
            return new AppointmentView(appointment.getId(), patient.getId(), patient.getName(),
                    appointment.getDoctor(), appointment.getStartsAt(),
                    summary == null ? null : ConsultationView.from(summary));
        }
    }

    public record TodayView(LocalDate date, List<AppointmentView> appointments) {}

    public record DoctorTotals(String doctor, long booked, long completed) {}

    public record DailyReport(LocalDate date, long patients, long booked, long completed,
                              List<DoctorTotals> byDoctor) {}
}
