package com.example.mobile2;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.transition.AutoTransition;
import android.transition.TransitionManager;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.example.mobile2.network.AuthApi;
import com.example.mobile2.network.RetrofitClient;

import java.util.HashMap;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class LoginActivity extends AppCompatActivity {

    private EditText emailInput;
    private EditText passwordInput;
    private TextView passwordLabel;
    private TextView emailLabel;
    private TextView forgotPasswordLink;
    private Button submitButton;
    private TextView titleText;
    private TextView subtitleText;
    private View resetFields;
    private EditText newPasswordInput;
    private EditText confirmPasswordInput;

    private boolean isForgotPasswordMode = false;
    private boolean isResetMode = false;
    private String resetToken = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);

        // Initialize UI components
        emailInput = findViewById(R.id.emailInput);
        passwordInput = findViewById(R.id.passwordInput);
        passwordLabel = findViewById(R.id.passwordLabel);
        emailLabel = findViewById(R.id.emailLabel);
        forgotPasswordLink = findViewById(R.id.forgotPasswordLink);
        submitButton = findViewById(R.id.submitButton);
        titleText = findViewById(R.id.title);
        subtitleText = findViewById(R.id.subtitle);

        resetFields = findViewById(R.id.resetFields);
        newPasswordInput = findViewById(R.id.newPasswordInput);
        confirmPasswordInput = findViewById(R.id.confirmPasswordInput);

        // Handle Deep Link
        handleIntent(getIntent());

        submitButton.setOnClickListener(v -> {
            if (isResetMode) {
                handleResetPassword();
            } else if (isForgotPasswordMode) {
                handleForgotPassword();
            } else {
                handleLogin();
            }
        });

        forgotPasswordLink.setOnClickListener(v -> {
            if (isResetMode) {
                switchToLoginMode();
            } else {
                toggleForgotPasswordMode();
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent); // Indispensable pour que l'app récupère les nouvelles données
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        Uri data = intent.getData();
        if (data != null && "medina".equals(data.getScheme())) {
            resetToken = data.getQueryParameter("token");
            if (resetToken != null) {
                switchToResetMode();
            }
        }
    }

    private void toggleForgotPasswordMode() {
        AutoTransition transition = new AutoTransition();
        transition.setDuration(300);
        TransitionManager.beginDelayedTransition(findViewById(android.R.id.content), transition);

        if (!isForgotPasswordMode) {
            // Switch to Forgot Password
            passwordInput.setVisibility(View.GONE);
            passwordLabel.setVisibility(View.GONE);
            titleText.setText("Mot de passe oublié");
            subtitleText.setText("Entrez votre email pour réinitialiser");
            submitButton.setText("Envoyer l'email");
            forgotPasswordLink.setText("Retour à la connexion");
            isForgotPasswordMode = true;
        } else {
            // Switch back to Login
            passwordInput.setVisibility(View.VISIBLE);
            passwordLabel.setVisibility(View.VISIBLE);
            titleText.setText("Connexion");
            subtitleText.setText("Accédez à votre espace");
            submitButton.setText("Se connecter");
            forgotPasswordLink.setText("Mot de passe oublié ?");
            isForgotPasswordMode = false;
        }
    }

    private void switchToResetMode() {
        AutoTransition transition = new AutoTransition();
        transition.setDuration(300);
        TransitionManager.beginDelayedTransition(findViewById(android.R.id.content), transition);

        isResetMode = true;
        isForgotPasswordMode = false;

        emailInput.setVisibility(View.GONE);
        emailLabel.setVisibility(View.GONE);
        passwordInput.setVisibility(View.GONE);
        passwordLabel.setVisibility(View.GONE);

        resetFields.setVisibility(View.VISIBLE);
        titleText.setText("Réinitialisation");
        subtitleText.setText("Choisissez un nouveau mot de passe");
        submitButton.setText("Changer le mot de passe");
        forgotPasswordLink.setText("Annuler");
    }

    private void switchToLoginMode() {
        AutoTransition transition = new AutoTransition();
        transition.setDuration(300);
        TransitionManager.beginDelayedTransition(findViewById(android.R.id.content), transition);

        isResetMode = false;
        isForgotPasswordMode = false;

        emailInput.setVisibility(View.VISIBLE);
        emailLabel.setVisibility(View.VISIBLE);
        passwordInput.setVisibility(View.VISIBLE);
        passwordLabel.setVisibility(View.VISIBLE);

        resetFields.setVisibility(View.GONE);
        titleText.setText("Connexion");
        subtitleText.setText("Accédez à votre espace");
        submitButton.setText("Se connecter");
        forgotPasswordLink.setText("Mot de passe oublié ?");
    }

    private void handleLogin() {
        String email = emailInput.getText().toString();
        String password = passwordInput.getText().toString();

        if (email.isEmpty() || password.isEmpty()) {
            Toast.makeText(this, "Veuillez remplir tous les champs", Toast.LENGTH_SHORT).show();
            return;
        }

        Map<String, String> credentials = new HashMap<>();
        credentials.put("email", email);
        credentials.put("password", password);

        RetrofitClient.getInstance().login(credentials).enqueue(new Callback<Map<String, String>>() {
            @Override
            public void onResponse(Call<Map<String, String>> call, Response<Map<String, String>> response) {
                if (response.isSuccessful()) {
                    Toast.makeText(LoginActivity.this, "Connexion réussie", Toast.LENGTH_SHORT).show();
                } else {
                    Toast.makeText(LoginActivity.this, "Email ou mot de passe incorrect", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<Map<String, String>> call, Throwable t) {
                Toast.makeText(LoginActivity.this, "Erreur : " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void handleForgotPassword() {
        String email = emailInput.getText().toString().trim();

        if (email.isEmpty()) {
            Toast.makeText(this, "Veuillez entrer votre email", Toast.LENGTH_SHORT).show();
            return;
        }

        Map<String, String> request = new HashMap<>();
        request.put("email", email);

        RetrofitClient.getInstance().forgotPassword(request).enqueue(new Callback<Map<String, String>>() {
            @Override
            public void onResponse(Call<Map<String, String>> call, Response<Map<String, String>> response) {
                if (response.isSuccessful()) {
                    Toast.makeText(LoginActivity.this, "Lien de réinitialisation envoyé par Email", Toast.LENGTH_SHORT)
                            .show();
                    toggleForgotPasswordMode();
                } else {
                    String message = "Erreur inconnue";
                    if (response.code() == 404)
                        message = "Le compte n'existe pas";
                    else if (response.code() == 500)
                        message = "Erreur serveur";
                    Toast.makeText(LoginActivity.this, message, Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<Map<String, String>> call, Throwable t) {
                Toast.makeText(LoginActivity.this, "Erreur : " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void handleResetPassword() {
        String newPw = newPasswordInput.getText().toString();
        String confirmPw = confirmPasswordInput.getText().toString();

        if (!newPw.equals(confirmPw)) {
            Toast.makeText(this, "Les mots de passe ne correspondent pas", Toast.LENGTH_SHORT).show();
            return;
        }

        if (newPw.length() < 8) {
            Toast.makeText(this, "8 caractères minimum", Toast.LENGTH_SHORT).show();
            return;
        }

        String specialChars = "!@#$%^&*()_+-=[]{}|;:,.<>?";
        boolean hasSpecial = false;
        for (char c : newPw.toCharArray()) {
            if (specialChars.indexOf(c) >= 0) {
                hasSpecial = true;
                break;
            }
        }

        if (!hasSpecial) {
            Toast.makeText(this, "Un caractère spécial requis", Toast.LENGTH_SHORT).show();
            return;
        }

        Map<String, String> request = new HashMap<>();
        request.put("token", resetToken != null ? resetToken : "");
        request.put("password", newPw);

        RetrofitClient.getInstance().resetPassword(request).enqueue(new Callback<Map<String, String>>() {
            @Override
            public void onResponse(Call<Map<String, String>> call, Response<Map<String, String>> response) {
                if (response.isSuccessful()) {
                    Toast.makeText(LoginActivity.this, "Mot de passe changé !", Toast.LENGTH_SHORT).show();
                    switchToLoginMode();
                } else {
                    Toast.makeText(LoginActivity.this, "Token invalide ou expiré", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<Map<String, String>> call, Throwable t) {
                Toast.makeText(LoginActivity.this, "Erreur serveur", Toast.LENGTH_SHORT).show();
            }
        });
    }
}
