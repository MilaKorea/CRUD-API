package habsida.spring.boot_security.demo.repository;


import habsida.spring.boot_security.demo.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
//    Optional<User> findByEmail(String email);

    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);
    boolean existsByUsernameAndIdNot(String username, Long id);


}
