package com.equilym.opd;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class Consultation {
    @Column(precision = 3, scale = 1)
    private BigDecimal temperature;

    private Integer pulse;

    @Column(length = 500)
    private String notes;

    private LocalDateTime completedAt;

    protected Consultation() {}

    Consultation(BigDecimal temperature, int pulse, String notes, LocalDateTime completedAt) {
        this.temperature = temperature;
        this.pulse = pulse;
        this.notes = notes;
        this.completedAt = completedAt;
    }

    public BigDecimal getTemperature() { return temperature; }

    public Integer getPulse() { return pulse; }

    public String getNotes() { return notes; }

    public LocalDateTime getCompletedAt() { return completedAt; }
}
