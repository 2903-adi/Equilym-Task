SET @sample_day = CAST(COALESCE(@sample_day, CURRENT_DATE()) AS DATE);

START TRANSACTION;

INSERT INTO patients (name, gender, age, phone)
SELECT sample.name, sample.gender, sample.age, sample.phone
FROM (
    SELECT 'Aarav Sharma' AS name, 'Male' AS gender, 34 AS age, '2025550111' AS phone
    UNION ALL SELECT 'Diya Patel', 'Female', 26, '2025550112'
    UNION ALL SELECT 'Kabir Khan', 'Male', 42, '2025550113'
    UNION ALL SELECT 'Nisha Iyer', 'Female', 31, '2025550114'
    UNION ALL SELECT 'Rohan Das', 'Male', 57, '2025550115'
    UNION ALL SELECT 'Sam Verma', 'Other', 22, '2025550116'
) AS sample
WHERE NOT EXISTS (SELECT 1 FROM patients WHERE patients.phone = sample.phone);

INSERT INTO appointments (patient_id, doctor, starts_at, temperature, pulse, notes, completed_at)
SELECT patient.id, sample.doctor, sample.starts_at, sample.temperature, sample.pulse,
       sample.notes, sample.completed_at
FROM (
    SELECT '2025550111' AS phone, 'Dr. Mehta' AS doctor,
           TIMESTAMP(@sample_day, '09:00:00') AS starts_at, 36.6 AS temperature,
           74 AS pulse, 'Routine checkup. No new concerns reported.' AS notes,
           TIMESTAMP(@sample_day, '09:15:00') AS completed_at
    UNION ALL SELECT '2025550112', 'Dr. Singh', TIMESTAMP(@sample_day, '10:00:00'),
           36.8, 78, 'Follow-up visit. Symptoms have improved.',
           TIMESTAMP(@sample_day, '10:20:00')
    UNION ALL SELECT '2025550113', 'Dr. Mehta', TIMESTAMP(@sample_day, '15:20:00'),
           NULL, NULL, NULL, NULL
    UNION ALL SELECT '2025550114', 'Dr. Singh', TIMESTAMP(@sample_day, '16:10:00'),
           NULL, NULL, NULL, NULL
    UNION ALL SELECT '2025550115', 'Dr. Rao', TIMESTAMP(@sample_day, '17:00:00'),
           NULL, NULL, NULL, NULL
    UNION ALL SELECT '2025550111', 'Dr. Mehta', TIMESTAMP(@sample_day - INTERVAL 1 DAY, '11:30:00'),
           36.7, 76, 'Reviewed symptoms and booked a follow-up.',
           TIMESTAMP(@sample_day - INTERVAL 1 DAY, '11:50:00')
    UNION ALL SELECT '2025550115', 'Dr. Rao', TIMESTAMP(@sample_day - INTERVAL 1 DAY, '14:00:00'),
           36.5, 72, 'Recorded baseline vitals for the next visit.',
           TIMESTAMP(@sample_day - INTERVAL 1 DAY, '14:15:00')
    UNION ALL SELECT '2025550113', 'Dr. Singh', TIMESTAMP(@sample_day + INTERVAL 1 DAY, '09:30:00'),
           NULL, NULL, NULL, NULL
    UNION ALL SELECT '2025550114', 'Dr. Rao', TIMESTAMP(@sample_day + INTERVAL 1 DAY, '10:30:00'),
           NULL, NULL, NULL, NULL
) AS sample
JOIN (SELECT phone, MIN(id) AS id FROM patients GROUP BY phone) AS patient ON patient.phone = sample.phone
WHERE NOT EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.patient_id = patient.id
      AND appointments.doctor = sample.doctor
      AND appointments.starts_at = sample.starts_at
);

COMMIT;
