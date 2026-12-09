package com.equilym.opd;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.equilym.opd.OpdData.AppointmentView;
import com.equilym.opd.OpdData.BookAppointment;
import com.equilym.opd.OpdData.CompleteConsultation;
import com.equilym.opd.OpdData.DailyReport;
import com.equilym.opd.OpdData.NewPatient;
import com.equilym.opd.OpdData.PatientView;
import com.equilym.opd.OpdData.TodayView;

@RestController
@RequestMapping("/api")
public class OpdController {
    private final OpdService opd;

    OpdController(OpdService opd) {
        this.opd = opd;
    }

    @GetMapping("/login")
    public Map<String, String> login(Principal user) {
        return Map.of("username", user.getName());
    }

    @PostMapping("/patients")
    @ResponseStatus(HttpStatus.CREATED)
    public PatientView register(@Valid @RequestBody NewPatient form) {
        return opd.register(form);
    }

    @GetMapping("/patients")
    public List<PatientView> patients(@RequestParam(defaultValue = "") String search) {
        return opd.searchPatients(search);
    }

    @PostMapping("/appointments")
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentView book(@Valid @RequestBody BookAppointment form) {
        return opd.book(form);
    }

    @GetMapping("/appointments/today")
    public TodayView today() {
        return opd.today();
    }

    @GetMapping("/appointments/{id}")
    public AppointmentView appointment(@PathVariable long id) {
        return opd.appointment(id);
    }

    @PostMapping("/appointments/{id}/consultation")
    public AppointmentView complete(@PathVariable long id, @Valid @RequestBody CompleteConsultation form) {
        return opd.complete(id, form);
    }

    @GetMapping("/patients/{id}/consultations")
    public List<AppointmentView> history(@PathVariable long id) {
        return opd.history(id);
    }

    @GetMapping("/reports/daily")
    public DailyReport report(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return opd.report(date);
    }
}
