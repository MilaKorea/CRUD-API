package habsida.spring.boot_security.demo.service;

import habsida.spring.boot_security.demo.model.Role;
import habsida.spring.boot_security.demo.model.User;
import habsida.spring.boot_security.demo.repository.RoleRepository;
import habsida.spring.boot_security.demo.repository.UserRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.annotation.PostConstruct;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final PasswordEncoder encoder;

    public UserServiceImpl(UserRepository userRepo, RoleRepository roleRepo, PasswordEncoder encoder) {
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.encoder = encoder;
    }

    @PostConstruct
    public void init() {
        if (roleRepo.findByRoleName("ROLE_USER").isEmpty()) {
            roleRepo.save(new Role("ROLE_USER"));
        }
        if (roleRepo.findByRoleName("ROLE_ADMIN").isEmpty()) {
            roleRepo.save(new Role("ROLE_ADMIN"));
        }

        if (userRepo.count() == 0) {
            //--Admin--
            User admin = new User();
            admin.setUsername("admin");
            admin.setPassword(encoder.encode("admin"));
            admin.setName("Default");
            admin.setLastName("Admin");
            admin.setEmail("admin@example.com");
            admin.setAge(30);

            Set<Role> roles = new HashSet<>();
            roles.add(roleRepo.findByRoleName("ROLE_ADMIN").orElseThrow());
            roles.add(roleRepo.findByRoleName("ROLE_USER").orElseThrow());
            admin.setRoles(roles);

            userRepo.save(admin);

            //--User--
            User user = new User();
            user.setUsername("user");
            user.setPassword(encoder.encode("user"));
            user.setName("Default");
            user.setLastName("User");
            user.setEmail("user@example.com");
            user.setAge(20);

            Set<Role> userRoles = new HashSet<>();
            userRoles.add(roleRepo.findByRoleName("ROLE_USER").orElseThrow());
            user.setRoles(userRoles);
            userRepo.save(user);
        }
    }

    @Transactional(readOnly = true)
    @Override
    public User findByUsername(String username) {
        return userRepo.findByUsername(username).orElse(null);
    }

    @Transactional(readOnly = true)
    @Override
    public List<User> findAll() {
        return userRepo.findAll();
    }

    @Transactional(readOnly = true)
    @Override
    public User findById(Long id) {
        return userRepo.findById(id).orElseThrow();
    }

    @Override
    public User create(User in) {
        if(userRepo.findByEmail(in.getEmail()).isPresent()){
            throw new DuplicateKeyException("Email already exists: " + in.getEmail());
        }
        if(userRepo.findByUsername(in.getUsername()).isPresent()){
            throw new DuplicateKeyException("Username already exists: " + in.getUsername());
        }
        User u = new User();
        u.setUsername(in.getUsername());
        u.setName(in.getName());
        u.setLastName(in.getLastName());
        u.setAge(in.getAge());
        u.setEmail(in.getEmail());

        if (in.getPassword() == null || in.getPassword().isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }
        u.setPassword(encoder.encode(in.getPassword()));


        u.setRoles(resolveRoles(in.getRoles()));
        return userRepo.save(u);
    }

    @Override
    public User update(Long id, User in) {
        User u = userRepo.findById(id).orElseThrow();

        if(in.getEmail() != null && userRepo.existsByEmailAndIdNot(in.getEmail(), id) ){
            throw new DuplicateKeyException("Email already exists: " + in.getEmail());
        }
        if(in.getUsername() != null && userRepo.existsByUsernameAndIdNot(in.getUsername(), id) ){
            throw new DuplicateKeyException("Username already exists: " + in.getUsername());
        }

        u.setUsername(in.getUsername());
        u.setName(in.getName());
        u.setLastName(in.getLastName());
        u.setAge(in.getAge());
        u.setEmail(in.getEmail());

        if (in.getPassword() != null && !in.getPassword().isBlank()) {
            u.setPassword(encoder.encode(in.getPassword()));
        }

        u.setRoles(resolveRoles(in.getRoles()));
        return u;
    }

    @Override
    public void delete(Long id) {
        userRepo.deleteById(id);
    }

    private Set<Role> resolveRoles(Collection<Role> incoming) {
        if (incoming == null || incoming.isEmpty()) {
            return Set.of(roleRepo.findByRoleName("ROLE_USER")
                    .orElseThrow(() -> new IllegalStateException("No role ROLE_USER")));
        }
        return incoming.stream()
                .filter(Objects::nonNull)
                .map(r -> {
                    if (r.getId() != null) {
                        return roleRepo.findById(r.getId())
                                .orElseThrow(() -> new IllegalArgumentException("Role id=" + r.getId() + " not found"));
                    }
                    String n = r.getRoleName();
                    if (n != null && !n.isBlank()) {
                        return roleRepo.findByRoleName(n)
                                .orElseThrow(() -> new IllegalArgumentException("Role " + n + " not found"));
                    }
                    throw new IllegalArgumentException("Invalid role: " + r + " - id and name are null or blank");
                })
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }
}


