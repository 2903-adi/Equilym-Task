package com.equilym.opd;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    @EntityGraph(attributePaths = "patient")
    List<Appointment> findByStartsAtBetweenOrderByStartsAtAscIdAsc(
            LocalDateTime start, LocalDateTime end);

    @EntityGraph(attributePaths = "patient")
    List<Appointment> findByPatientIdAndConsultationCompletedAtIsNotNullOrderByConsultationCompletedAtDescIdDesc(
            long patientId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Appointment> findLockedById(long id);
}
