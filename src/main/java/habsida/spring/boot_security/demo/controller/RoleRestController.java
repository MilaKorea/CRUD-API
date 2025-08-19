package habsida.spring.boot_security.demo.controller;

import habsida.spring.boot_security.demo.model.Role;
import habsida.spring.boot_security.demo.repository.RoleRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
public class RoleRestController {
    private final RoleRepository roles;
    public RoleRestController(RoleRepository roles) {
        this.roles = roles;
    }

    @GetMapping
    public List<Role> all() {
        return roles.findAll(); // вернёт id + roleName
    }
}

