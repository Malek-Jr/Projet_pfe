package com.example.mobile2.network;

import java.util.Map;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.POST;

public interface AuthApi {
    @POST("api/auth/login")
    Call<Map<String, String>> login(@Body Map<String, String> credentials);

    @POST("api/auth/forgot-password")
    Call<Map<String, String>> forgotPassword(@Body Map<String, String> request);

    @POST("api/auth/reset-password")
    Call<Map<String, String>> resetPassword(@Body Map<String, String> request);
}
