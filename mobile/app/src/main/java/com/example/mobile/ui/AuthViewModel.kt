package com.example.mobile.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.mobile.api.AuthApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

class AuthViewModel : ViewModel() {

    private val retrofit = Retrofit.Builder()
        .baseUrl("http://10.0.2.2:8080/") // Standard Android Emulator loopback to host localhost
        .addConverterFactory(GsonConverterFactory.create())
        .build()

    private val authApi = retrofit.create(AuthApi::class.java)

    private val _uiState = MutableStateFlow<AuthUiState>(AuthUiState.Login)
    val uiState: StateFlow<AuthUiState> = _uiState

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading

    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message

    fun switchToForgotPassword() {
        _uiState.value = AuthUiState.ForgotPassword
    }

    fun switchToLogin() {
        _uiState.value = AuthUiState.Login
    }

    fun login(email: String, pass: String) {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val response = authApi.login(Map.of("email", email, "password", pass))
                if (response.isSuccessful) {
                    _message.value = "Connecté avec succès !"
                } else {
                    _message.value = "Email ou mot de passe incorrect"
                }
            } catch (e: Exception) {
                _message.value = "Erreur de connexion : ${e.message}"
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun forgotPassword(email: String) {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val response = authApi.forgotPassword(Map.of("email", email))
                if (response.isSuccessful) {
                    _message.value = "E-mail de réinitialisation envoyé"
                    switchToLogin()
                } else if (response.code() == 404) {
                    _message.value = "Compte n'existe pas"
                } else {
                    _message.value = "Une erreur est survenue"
                }
            } catch (e: Exception) {
                _message.value = "Erreur : ${e.message}"
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun clearMessage() {
        _message.value = null
    }
}

sealed class AuthUiState {
    object Login : AuthUiState()
    object ForgotPassword : AuthUiState()
}
