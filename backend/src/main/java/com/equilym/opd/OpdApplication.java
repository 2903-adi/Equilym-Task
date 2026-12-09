package com.equilym.opd;

import java.time.Clock;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class OpdApplication {
    public static void main(String[] args) {
        SpringApplication.run(OpdApplication.class, args);
    }

    @Bean
    Clock clinicClock() {
        return Clock.systemDefaultZone();
    }
}
