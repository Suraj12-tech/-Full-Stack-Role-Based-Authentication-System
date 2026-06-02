package Role_based.Access.Auth_app.controller;


import Role_based.Access.Auth_app.model.User;
import Role_based.Access.Auth_app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final UserRepository userRepository;
    private static final String ADMIN_ROLE = "ROLE_ADMIN";

    // ✅ Saare users dekho — sirf ADMIN
    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    // ✅ User delete karo — sirf ADMIN
    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        if (!userRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        userRepository.deleteById(id);
        return ResponseEntity.ok("User deleted successfully!");
    }

    @DeleteMapping("/users/unverified")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteUserUnverified() {
        List<User> users = userRepository.findByEnabledAndRoleNot(false, ADMIN_ROLE);
        int deletedCount = users.size();
        userRepository.deleteAll(users);

        return  ResponseEntity.ok(Map.of("User deleted successfully!", deletedCount));
    }

//    @DeleteMapping("/users/verified")
//    @PreAuthorize("hasRole('ADMIN')")
//    public ResponseEntity<?> deleteAllVerifiedUsers() {
//        List<User> users = userRepository.findByEnabledAndRoleNot(true, ADMIN_ROLE);
//        int deletedCount = users.size();
//
//        userRepository.deleteAll(users);
//
//        return ResponseEntity.ok(Map.of(
//                "message", "Verified non-admin users deleted successfully!",
//                "deletedCount", deletedCount
//        ));
//    }





}
