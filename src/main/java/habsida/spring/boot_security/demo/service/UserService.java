package habsida.spring.boot_security.demo.service;


import habsida.spring.boot_security.demo.model.User;

import java.util.List;


public interface UserService {
    User findByUsername(String username);   // верни null если нет
    List<User> findAll();
    User findById(Long id);
    User create(User in);
    User update(Long id, User in);
    void delete(Long id);
}
