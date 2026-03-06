package com.example.demo.controller;

import com.example.demo.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String email = credentials.get("email");
        String password = credentials.get("password");

        if (authService.authenticate(email, password)) {
            return ResponseEntity.ok(Map.of("message", "Success"));
        } else {
            return ResponseEntity.status(401).body(Map.of("message", "Email ou mot de passe incorrect"));
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        System.out.println("DEBUG: Requête forgot-password reçue pour email : [" + email + "]");

        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "L'email est requis"));
        }

        try {
            if (authService.processForgotPassword(email.trim())) {
                return ResponseEntity.ok(Map.of("message", "Email envoyé"));
            } else {
                return ResponseEntity.status(404).body(Map.of("message", "Le compte n'existe pas"));
            }
        } catch (Exception e) {
            System.err.println("Erreur lors de l'envoi de l'email : " + e.getMessage());
            return ResponseEntity.status(500).body(Map.of("message", "Erreur serveur lors de l'envoi de l'email"));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String token = request.get("token");
        String password = request.get("password");
        if (authService.resetPassword(token, password)) {
            return ResponseEntity.ok(Map.of("message", "Mot de passe réinitialisé"));
        }
        return ResponseEntity.status(400).body(Map.of("error", "Token invalide ou expiré"));
    }

    @GetMapping("/reset-page")
    public String getResetPage(@RequestParam String token) {
        String appLink = "medina://reset?token=" + token;
        return "<html><body style='font-family: Arial, sans-serif; text-align: center; padding-top: 50px;'>" +
                "<h2>Réinitialisation Medina</h2>" +
                "<p>Cliquez sur le bouton ci-dessous pour ouvrir l'application et changer votre mot de passe.</p>" +
                "<a href='" + appLink
                + "' style='display: inline-block; background-color: #2962FF; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 18px;'>OUVRIR L'APPLICATION</a>"
                +
                "<p style='margin-top: 20px; color: #666;'>Si l'application ne s'ouvre pas, assurez-vous qu'elle est installée sur votre téléphone.</p>"
                +
                "</body></html>";
    }
}
