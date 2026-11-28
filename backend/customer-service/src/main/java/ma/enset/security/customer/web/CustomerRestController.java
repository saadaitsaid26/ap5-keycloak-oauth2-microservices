package ma.enset.security.customer.web;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import ma.enset.security.customer.entities.Customer;
import ma.enset.security.customer.repository.CustomerRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@SecurityRequirement(name = "Bearer Authentication")
public class CustomerRestController {

    private final CustomerRepository customerRepository;

    @GetMapping("/public/info")
    public Map<String, Object> publicInfo() {
        return Map.of(
                "service", "customer-service",
                "status", "UP",
                "auth", "none (public endpoint)",
                "timestamp", Instant.now().toString()
        );
    }

    @GetMapping("/customers/me")
    public Map<String, Object> currentUser(Authentication authentication) {
        List<String> authorities = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .sorted()
                .toList();
        Object claims = authentication instanceof JwtAuthenticationToken jwtAuth
                ? jwtAuth.getToken().getClaims()
                : Map.of();
        return Map.of(
                "principal", authentication.getName(),
                "authorities", authorities,
                "claims", claims
        );
    }

    @GetMapping("/customers")
    @PreAuthorize("hasAuthority('USER')")
    public List<Customer> listCustomers() {
        return customerRepository.findAll();
    }

    @GetMapping("/customers/search")
    @PreAuthorize("hasAuthority('USER')")
    public List<Customer> searchCustomers(@RequestParam(name = "keyword", defaultValue = "") String keyword) {
        if (keyword.isBlank()) {
            return customerRepository.findAll();
        }
        return customerRepository.findByFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCase(keyword, keyword);
    }

    @GetMapping("/customers/{id}")
    @PreAuthorize("hasAuthority('USER')")
    public ResponseEntity<?> getCustomerById(@PathVariable Long id) {
        return customerRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("message", "Customer not found: " + id)));
    }

    @GetMapping("/customers/stats")
    @PreAuthorize("hasAuthority('MANAGER')")
    public Map<String, Object> customerStats() {
        return Map.of(
                "totalCustomers", customerRepository.count(),
                "service", "customer-service",
                "requiredRole", "MANAGER"
        );
    }

    @PostMapping("/customers")
    @PreAuthorize("hasAuthority('ADMIN')")
    public Customer saveNewCustomer(@RequestBody Customer customer) {
        customer.setId(null);
        return customerRepository.save(customer);
    }

    @PutMapping("/customers/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<?> updateCustomer(@PathVariable Long id, @RequestBody Customer request) {
        return customerRepository.findById(id)
                .<ResponseEntity<?>>map(existing -> {
                    existing.setFirstName(request.getFirstName());
                    existing.setLastName(request.getLastName());
                    existing.setEmail(request.getEmail());
                    return ResponseEntity.ok(customerRepository.save(existing));
                })
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("message", "Customer not found: " + id)));
    }

    @DeleteMapping("/customers/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<?> deleteCustomer(@PathVariable Long id) {
        if (!customerRepository.existsById(id)) {
            return ResponseEntity.status(404).body(Map.of("message", "Customer not found: " + id));
        }
        customerRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
