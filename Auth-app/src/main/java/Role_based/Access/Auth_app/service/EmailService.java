package Role_based.Access.Auth_app.service;


import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {
    private final JavaMailSender mailSender;

    @Value("${app.base-url}")
    private String baseUrl;

    public void sendVerificationEmail(String toEmail, String token) {
        String verificationLink = baseUrl + "/api/auth/verify?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(toEmail);
        message.setSubject("Email Verify karo — Auth App");
        message.setText(
                "Hi there!\n\n" +
                        "Registration ke liye shukriya.\n\n" +
                        "Apna account verify karne ke liye neeche diye link pe click karo:\n\n" +
                        verificationLink + "\n\n" +
                        "Yeh link 24 ghante mein expire ho jayega.\n\n" +
                        "Agar tumne register nahi kiya toh is email ko ignore karo."
        );

        mailSender.send(message);
    }
}
