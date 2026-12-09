package com.equilym.opd;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:opd-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "opd.login.username=demo",
        "opd.login.password=opd-demo"
})
@AutoConfigureMockMvc
class OpdFlowTest {
    private static final String AUTH = "Basic ZGVtbzpvcGQtZGVtbw==";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired PatientRepository patients;
    @Autowired AppointmentRepository appointments;

    @BeforeEach
    void clearVisits() {
        appointments.deleteAll();
        patients.deleteAll();
    }

    @Test
    void requiresValidLogin() throws Exception {
        mvc.perform(get("/api/patients")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/login").header("Authorization", "Basic ZGVtbzp3cm9uZw=="))
                .andExpect(status().isUnauthorized());
        read("/api/login").andExpect(status().isOk()).andExpect(jsonPath("$.username").value("demo"));
    }

    @Test
    void registersSearchesBooksCompletesAndReports() throws Exception {
        long maya = register("Maya Rao", "+91 (98765) 43210");
        long sam = register("Sam Shah", "9990011122");

        mvc.perform(get("/api/patients").header("Authorization", AUTH).param("search", "mAYA"))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].id").value(maya));
        mvc.perform(get("/api/patients").header("Authorization", AUTH).param("search", "98765 43"))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].phone").value("+919876543210"));

        long visit = book(maya, "Dr. Mehta", "2026-12-10T00:00");
        long later = book(maya, "dr. mehta", "2026-12-10T23:59:59.999999999");
        book(sam, "Dr. Singh", "2026-12-11T00:00");
        book(maya, "Dr. Mehta", "2026-12-09T23:59");

        read("/api/appointments/today").andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value("2026-12-10"))
                .andExpect(jsonPath("$.appointments.length()").value(2))
                .andExpect(jsonPath("$.appointments[0].id").value(visit))
                .andExpect(jsonPath("$.appointments[1].id").value(later));
        read("/api/patients/" + maya + "/consultations").andExpect(jsonPath("$.length()").value(0));

        String path = "/api/appointments/" + visit + "/consultation";
        send(path, """
                {"temperature":36.7,"pulse":77,"notes":"Routine follow-up"}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.consultation.temperature").value(36.7));
        send(path, """
                {"temperature":38.0,"pulse":90,"notes":"Should not replace the first summary"}
                """).andExpect(status().isConflict());
        read("/api/appointments/" + visit).andExpect(jsonPath("$.consultation.notes").value("Routine follow-up"));
        read("/api/patients/" + maya + "/consultations").andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(visit));
        read("/api/patients/" + sam + "/consultations").andExpect(jsonPath("$.length()").value(0));

        read("/api/reports/daily").andExpect(status().isOk())
                .andExpect(jsonPath("$.patients").value(2))
                .andExpect(jsonPath("$.booked").value(2)).andExpect(jsonPath("$.completed").value(1))
                .andExpect(jsonPath("$.byDoctor.length()").value(1))
                .andExpect(jsonPath("$.byDoctor[0].booked").value(2));
        mvc.perform(get("/api/reports/daily").header("Authorization", AUTH).param("date", "2026-12-11"))
                .andExpect(jsonPath("$.booked").value(1)).andExpect(jsonPath("$.completed").value(0));
    }

    @Test
    void rejectsInvalidInputAndMissingRecords() throws Exception {
        send("/api/patients", """
                {"name":" ","age":-1,"gender":"Other","phone":"123"}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.name").exists())
                .andExpect(jsonPath("$.fields.age").exists());
        send("/api/patients", """
                {"name":"Maya","age":25.5,"gender":"Other","phone":"9876543210"}
                """).andExpect(status().isBadRequest());
        send("/api/patients", """
                {"name":"Maya","age":25,"gender":"Other","phone":"987text3210"}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").exists());
        send("/api/appointments", """
                {"patientId":999,"doctor":"Dr. Mehta","startsAt":"2026-12-10T08:30"}
                """).andExpect(status().isNotFound());
        read("/api/patients/999/consultations").andExpect(status().isNotFound());

        long person = register("Maya Rao", "9876543210");
        long visit = book(person, "Dr. Mehta", "2026-12-10T08:30");
        send("/api/appointments/" + visit + "/consultation", """
                {"temperature":36.78,"pulse":77,"notes":" "}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.temperature").exists());
        read("/api/patients/" + person + "/consultations").andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void acceptsDateBoundariesAndRejectsYearsOutsideMySqlRange() throws Exception {
        long person = register("Maya Rao", "9876543210");
        book(person, "Dr. Mehta", "1000-01-01T00:00");
        long lastVisit = book(person, "Dr. Mehta", "9999-12-31T23:59:59.999999999");

        read("/api/appointments/" + lastVisit)
                .andExpect(jsonPath("$.startsAt").value("9999-12-31T23:59:59.999999"));
        for (String date : new String[] {"1000-01-01", "9999-12-31"}) {
            mvc.perform(get("/api/reports/daily").header("Authorization", AUTH).param("date", date))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.booked").value(1));
        }

        for (String date : new String[] {"0999-12-31", "+10000-01-01", "+999999999-12-31"}) {
            mvc.perform(get("/api/reports/daily").header("Authorization", AUTH).param("date", date))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").exists());
            send("/api/appointments", """
                    {"patientId":%d,"doctor":"Dr. Mehta","startsAt":"%sT12:00"}
                    """.formatted(person, date)).andExpect(status().isBadRequest());
        }
    }

    private long register(String name, String phone) throws Exception {
        return idFrom(send("/api/patients", """
                {"name":"%s","gender":"Other","age":30,"phone":"%s"}
                """.formatted(name, phone)));
    }

    private long book(long patientId, String doctor, String startsAt) throws Exception {
        return idFrom(send("/api/appointments", """
                {"patientId":%d,"doctor":"%s","startsAt":"%s"}
                """.formatted(patientId, doctor, startsAt)));
    }

    private long idFrom(ResultActions result) throws Exception {
        return json.readTree(result.andExpect(status().isCreated()).andReturn()
                .getResponse().getContentAsString()).get("id").asLong();
    }

    private ResultActions read(String path) throws Exception {
        return mvc.perform(get(path).header("Authorization", AUTH));
    }

    private ResultActions send(String path, String body) throws Exception {
        return mvc.perform(post(path).header("Authorization", AUTH).contentType(APPLICATION_JSON).content(body));
    }

    @TestConfiguration
    static class TestClock {
        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(Instant.parse("2026-12-09T19:00:00Z"), ZoneId.of("Asia/Kolkata"));
        }
    }
}
