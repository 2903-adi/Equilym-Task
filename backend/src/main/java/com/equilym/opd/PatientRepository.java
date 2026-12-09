package com.equilym.opd;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findByNameContainingIgnoreCaseOrderByNameAscIdAsc(String name);

    List<Patient> findByNameContainingIgnoreCaseOrPhoneContainingOrderByNameAscIdAsc(String name, String phone);
}
