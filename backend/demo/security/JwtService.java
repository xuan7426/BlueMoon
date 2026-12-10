
package com.example.demo.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs
    ) {
        byte[] keyBytes = Decoders.BASE64.decode(secret);

        // HS256 yêu cầu key tối thiểu 256 bit (32 bytes).
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    // Tạo token từ thông tin UserDetails.
    public String generateToken(UserDetails userDetails) {
        String role = userDetails.getAuthorities()
                .stream()
                .findFirst()
                .map(GrantedAuthority::getAuthority)
                .orElse("ROLE_ADMIN");

        if (role.startsWith("ROLE_")) {
            role = role.substring(5);
        }

        return generateToken(userDetails.getUsername(), role);
    }

    // Tạo token từ username và role.
    public String generateToken(String username, String role) {
        Date now = new Date();
        Date expiration = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(username)
                .claim("role", role)
                .issuedAt(now)
                .expiration(expiration)
                .signWith(signingKey)
                .compact();
    }

    // Đọc toàn bộ claims.
    public Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // Lấy username.
    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    // Lấy role.
    public String extractRole(String token) {
        return extractAllClaims(token).get("role", String.class);
    }

    // Lấy thời điểm hết hạn.
    public Date extractExpiration(String token) {
        return extractAllClaims(token).getExpiration();
    }

    // Kiểm tra token có đúng username và còn hạn không.
    public boolean isTokenValid(String token, UserDetails userDetails) {
        String username = extractUsername(token);

        return username.equals(userDetails.getUsername())
                && extractExpiration(token).after(new Date());
    }
}
