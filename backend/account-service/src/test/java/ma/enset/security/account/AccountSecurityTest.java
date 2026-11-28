package ma.enset.security.account;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=http://localhost:8080/realms/security-lab/protocol/openid-connect/certs"
})
@AutoConfigureMockMvc
class AccountSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void publicEndpointShouldReturn200() throws Exception {
        mockMvc.perform(get("/public/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.service").value("account-service"));
    }

    @Test
    void accountsEndpointWithoutTokenShouldReturn401() throws Exception {
        mockMvc.perform(get("/accounts"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userRoleCanAccessMyAccounts() throws Exception {
        mockMvc.perform(get("/myAccounts")
                        .with(jwt()
                                .jwt(j -> j.subject("user1").claim("preferred_username", "user1"))
                                .authorities(new SimpleGrantedAuthority("USER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userId").value("user1"));
    }

    @Test
    void userRoleCannotAccessAdminAccounts() throws Exception {
        mockMvc.perform(get("/accounts")
                        .with(jwt().authorities(new SimpleGrantedAuthority("USER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void managerRoleCanAccessAccountStats() throws Exception {
        mockMvc.perform(get("/accounts/stats")
                        .with(jwt().authorities(new SimpleGrantedAuthority("MANAGER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requiredRole").value("MANAGER"));
    }

    @Test
    void adminRoleCanAccessAllAccounts() throws Exception {
        mockMvc.perform(get("/accounts")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ADMIN"))))
                .andExpect(status().isOk());
    }
}
