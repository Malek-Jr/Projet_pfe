package com.example.demo.service;

import com.example.demo.model.User;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JavaMailSender mailSender;

    public boolean authenticate(String email, String password) {
        System.out.println("Tentative de connexion pour : " + email);
        Optional<User> userOpt = userRepository.findByEmail(email);
        return userOpt.isPresent() && userOpt.get().getPassword().equals(password);
    }

    public boolean processForgotPassword(String email) {
        System.out.println("DEBUG: Recherche de l'utilisateur avec email : [" + email + "]");
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            String token = java.util.UUID.randomUUID().toString();
            user.setResetToken(token);

            // Expiration dans 5 minutes
            long fiveMinutesInMillis = 5 * 60 * 1000;
            java.util.Date expiry = new java.util.Date(System.currentTimeMillis() + fiveMinutesInMillis);
            user.setTokenExpiry(expiry);

            userRepository.save(user);

            System.out.println("DEBUG: Utilisateur trouvé ! Token généré : " + token);
            sendResetEmail(email, token);
            return true;
        }
        System.out.println("DEBUG: Utilisateur non trouvé dans la collection users.");
        return false;
    }

    public boolean resetPassword(String token, String newPassword) {
        Optional<User> userOpt = userRepository.findAll().stream()
                .filter(u -> token.equals(u.getResetToken()))
                .filter(u -> u.getTokenExpiry() != null && u.getTokenExpiry().after(new java.util.Date()))
                .findFirst();

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPassword(newPassword);
            user.setResetToken(null);
            user.setTokenExpiry(null);
            userRepository.save(user);
            return true;
        }
        return false;
    }

    private void sendResetEmail(String to, String token) {
        try {
            jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(
                    message, true, "UTF-8");

            helper.setTo(to);
            helper.setSubject("Réinitialisation de votre mot de passe");

            String resetLink = "http://10.0.2.2:8080/api/auth/reset-page?token=" + token;

            String htmlContent = "<h3>Bonjour,</h3>" +
                    "<p>Vous avez demandé la réinitialisation de votre mot de passe.</p>" +
                    "<p>Veuillez cliquer sur le bouton ci-dessous pour changer votre mot de passe :</p>" +
                    "<div style='margin: 20px 0;'>" +
                    "<a href='" + resetLink
                    + "' style='background-color: #2962FF; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;'>Réinitialiser mon mot de passe</a>"
                    +
                    "</div>" +
                    "<p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>";

            helper.setText(htmlContent, true);
            mailSender.send(message);
            System.out.println("DEBUG: Email HTML envoyé avec succès à " + to);
        } catch (Exception e) {
            System.err.println("ERROR: Impossible d'envoyer l'email HTML : " + e.getMessage());
        }
    }
}
