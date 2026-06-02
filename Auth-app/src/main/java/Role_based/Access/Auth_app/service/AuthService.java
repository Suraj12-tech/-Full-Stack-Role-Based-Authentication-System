package Role_based.Access.Auth_app.service;

import Role_based.Access.Auth_app.model.User;
import Role_based.Access.Auth_app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    public String register(String username, String email, String password){
       // Already exists check
        if (userRepository.existsByUsername(username)) {
            return "USERNAME_EXISTS";
        }
        if (userRepository.existsByEmail(email)) {
            return "EMAIL_EXISTS";
        }

        // Unique verification token banao
        String token = UUID.randomUUID().toString();

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role("ROLE_USER")
                .enabled(false)              // verify hone ke baad true hoga
                .verificationToken(token)
                .tokenExpiryTime(LocalDateTime.now().plusHours(24))
                .build();

        userRepository.save(user);

        // Verification email bhejo
        emailService.sendVerificationEmail(email, token);

        return "SUCCESS";
    }

    public String verifyEmail(String token) {
        User user = userRepository.findByVerificationToken(token)
                .orElse(null);

        if (user == null) {
            return "INVALID_TOKEN";
        }

        if (user.getTokenExpiryTime().isBefore(LocalDateTime.now())) {
            return "TOKEN_EXPIRED";
        }

        // User ko enable karo
        user.setEnabled(true);
        user.setVerificationToken(null);
        user.setTokenExpiryTime(null);
        userRepository.save(user);

        return "SUCCESS";
    }
}
