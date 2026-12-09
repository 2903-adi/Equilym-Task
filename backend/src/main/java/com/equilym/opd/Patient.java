package com.equilym.opd;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "patients")
public class Patient {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 30)
    private String gender;

    @Column(nullable = false)
    private int age;

    @Column(nullable = false, length = 16)
    private String phone;

    protected Patient() {}

    Patient(String name, String gender, int age, String phone) {
        this.name = name;
        this.gender = gender;
        this.age = age;
        this.phone = phone;
    }

    public Long getId() { return id; }

    public String getName() { return name; }

    public String getGender() { return gender; }

    public int getAge() { return age; }

    public String getPhone() { return phone; }
}
