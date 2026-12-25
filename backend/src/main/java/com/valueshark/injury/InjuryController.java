package com.valueshark.injury;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class InjuryController {

    private final InjuryService service;

    public InjuryController(InjuryService service) {
        this.service = service;
    }

    @GetMapping("/api/injuries")
    public InjuriesDto injuries() {
        return service.today();
    }
}
