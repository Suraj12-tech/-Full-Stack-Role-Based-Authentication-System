package Role_based.Access.Auth_app.model;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name="users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true , nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String role; // "ROLE_USER" or "ROLE_ADMIN"

    // Email verification
    private boolean enabled; // false jab tak email verify na ho

    private String verificationToken; // email mein bheja hua token

    private LocalDateTime tokenExpiryTime; // token 24 hours mein expire hoga
}
