
package com.bluemoon.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            // Cấu hình CORS
            .cors(cors -> {})

            // REST API sử dụng JWT nên không cần CSRF
            .csrf(csrf -> csrf.disable())

            // Không sử dụng session
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            // Phân quyền truy cập
            .authorizeHttpRequests(auth -> auth

                // Endpoint đăng nhập công khai
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/login"
                ).permitAll()

                // Swagger / OpenAPI
                .requestMatchers(
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/v3/api-docs/**"
                ).permitAll()

                // Các endpoint còn lại cần xác thực
                .anyRequest().authenticated()
            )

            // Không sử dụng form login
            .formLogin(form -> form.disable())

            // Không sử dụng HTTP Basic
            .httpBasic(basic -> basic.disable());

        return http.build();
    }
}
