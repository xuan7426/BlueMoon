package com.bluemoon.config;

import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.repository.AdminUserRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * CHỈ profile "dev": tạo các tài khoản thử nghiệm khai báo ở app.test.accounts (application-dev.yml)
 * nếu chưa tồn tại. Mật khẩu được băm BCrypt trước khi lưu. Không chạy ở môi trường khác.
 * Đây là cách khởi tạo ADMIN_ROOT đầu tiên cho môi trường dev (đăng ký Admin mới cần ADMIN_ROOT).
 */
@Component
@Profile("dev")
@EnableConfigurationProperties(DevAccountSeeder.TestAccountProperties.class)
public class DevAccountSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevAccountSeeder.class);

    @ConfigurationProperties(prefix = "app.test")
    public record TestAccountProperties(List<Account> accounts) {
        public record Account(String username, String password, String fullName, AdminRole role) {
        }
    }

    private final TestAccountProperties properties;
    private final AdminUserRepository repository;
    private final PasswordEncoder passwordEncoder;

    public DevAccountSeeder(TestAccountProperties properties, AdminUserRepository repository,
                            PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (properties.accounts() == null) {
            return;
        }
        int created = 0;
        for (TestAccountProperties.Account a : properties.accounts()) {
            if (a.username() == null || a.password() == null || repository.existsByUsername(a.username())) {
                continue;
            }
            AdminUser user = new AdminUser();
            user.setUsername(a.username());
            user.setPasswordHash(passwordEncoder.encode(a.password()));
            user.setFullName(a.fullName() != null ? a.fullName() : a.username());
            user.setRole(a.role() != null ? a.role() : AdminRole.ADMIN);
            user.setStatus(AdminStatus.ACTIVE);
            repository.save(user);
            created++;
        }
        log.info("DevAccountSeeder: đã tạo {} tài khoản thử nghiệm", created);
    }
}
