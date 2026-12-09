package com.equilym.opd;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "appointments", indexes = @Index(name = "appointments_by_time", columnList = "starts_at"))
public class Appointment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @Column(nullable = false, length = 100)
    private String doctor;

    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;

    @Embedded
    private Consultation consultation;

    protected Appointment() {}

    Appointment(Patient patient, String doctor, LocalDateTime startsAt) {
        this.patient = patient;
        this.doctor = doctor;
        this.startsAt = startsAt;
    }

    void complete(Consultation summary) {
        consultation = summary;
    }

    public Long getId() { return id; }

    public Patient getPatient() { return patient; }

    public String getDoctor() { return doctor; }

    public LocalDateTime getStartsAt() { return startsAt; }

    public Consultation getConsultation() { return consultation; }
}
