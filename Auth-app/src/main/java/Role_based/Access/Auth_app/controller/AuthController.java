package Role_based.Access.Auth_app.controller;


import Role_based.Access.Auth_app.config.JwtUtil;
import Role_based.Access.Auth_app.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

//     ✅ Register
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String username = body.get("username");
        String email    = body.get("email");
        String password = body.get("password");
        String confirm  = body.get("confirmPassword");

        // Password match check
        if (!password.equals(confirm)) {
            return ResponseEntity.badRequest().body("Passwords do not match!");
        }

        String result = authService.register(username, email, password);

        return switch (result) {
            case "USERNAME_EXISTS" -> ResponseEntity.badRequest().body("Username already taken!");
            case "EMAIL_EXISTS"    -> ResponseEntity.badRequest().body("Email already registered!");
            default                -> ResponseEntity.ok("Registration successful! Check your email to verify your account.");
        };
    }


    // ✅ Login
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body){

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            body.get("username"),
                            body.get("password")
                    )
            );


            String role = authentication.getAuthorities()
                    .iterator().next().getAuthority();


            // JWT token banao
            String token = jwtUtil.generateToken(body.get("username"), role);


            return ResponseEntity.ok(Map.of(
                    "message", "Welcome " + body.get("username") + "!",
                    "token", token,  // sessionId ki jagah token
                    "role", role
            ));

        }catch (DisabledException e){
            return ResponseEntity.status(403)
                    .body("Account not verified! Please check your email.");
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401)
                    .body("Wrong username or password!");
        }
    }

    // ✅ Logout
    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok("Logged out successfully!");
    }



    // ✅ Profile
    @GetMapping("/profile")
    public ResponseEntity<?> profile() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return ResponseEntity.ok(Map.of(
                "message", "Welcome " + auth.getName() + "!",
                "username", auth.getName(),
                "role", auth.getAuthorities().toString()
        ));
    }


    // ✅ Email Verify
    @GetMapping("/verify")
    public ResponseEntity<?> verify(@RequestParam String token) {
        String result = authService.verifyEmail(token);

        return switch (result) {
            case "INVALID_TOKEN" -> ResponseEntity.badRequest().body("Invalid verification link!");
            case "TOKEN_EXPIRED" -> ResponseEntity.badRequest().body("Link expired! Please register again.");
            default              -> ResponseEntity.ok("Email verified! You can now login.");
        };
    }

    // ✅ Public
    @GetMapping("/hello")
    public ResponseEntity<?> hello() {
        return ResponseEntity.ok("Hello! Public endpoint.");
    }



}
