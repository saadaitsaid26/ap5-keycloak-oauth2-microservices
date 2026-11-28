package ma.enset.security.account.web;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import ma.enset.security.account.clients.CustomerRestClient;
import ma.enset.security.account.entities.AccountTransaction;
import ma.enset.security.account.entities.BankAccount;
import ma.enset.security.account.repository.AccountTransactionRepository;
import ma.enset.security.account.repository.BankAccountRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequiredArgsConstructor
@SecurityRequirement(name = "Bearer Authentication")
public class BankAccountRestController {

    private final BankAccountRepository accountRepository;
    private final AccountTransactionRepository transactionRepository;
    private final CustomerRestClient customerRestClient;

    @GetMapping("/public/info")
    public Map<String, Object> publicInfo() {
        return Map.of(
                "service", "account-service",
                "status", "UP",
                "auth", "none (public endpoint)",
                "timestamp", Instant.now().toString()
        );
    }

    @GetMapping("/myProfile")
    public Map<String, Object> myProfile(Authentication authentication) {
        List<String> authorities = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .sorted()
                .toList();
        Map<String, Object> claims = authentication instanceof JwtAuthenticationToken jwtAuth
                ? jwtAuth.getToken().getClaims()
                : Map.of();
        return Map.of(
                "username", authentication.getName(),
                "authorities", authorities,
                "claims", claims
        );
    }

    @GetMapping("/myAccounts")
    @PreAuthorize("hasAuthority('USER')")
    public List<BankAccount> myAccounts(Authentication authentication) {
        return accountRepository.findByUserId(authentication.getName());
    }

    @GetMapping("/accounts")
    @PreAuthorize("hasAuthority('ADMIN')")
    public List<BankAccount> allAccounts() {
        return accountRepository.findAll();
    }

    @GetMapping("/accountsByCustomer")
    @PreAuthorize("hasAuthority('USER')")
    public List<BankAccount> accountsByCustomer(@RequestParam(name = "customerId") Long customerId) {
        return accountRepository.findByCustomerId(customerId);
    }

    @GetMapping("/accounts/stats")
    @PreAuthorize("hasAuthority('MANAGER')")
    public Map<String, Object> accountStats() {
        List<BankAccount> all = accountRepository.findAll();
        double totalBalance = all.stream().mapToDouble(BankAccount::getBalance).sum();
        return Map.of(
                "totalAccounts", all.size(),
                "totalBalance", totalBalance,
                "requiredRole", "MANAGER"
        );
    }

    @GetMapping("/accountDetails/{accountId}")
    @PreAuthorize("hasAuthority('USER')")
    public ResponseEntity<?> accountDetails(@PathVariable String accountId) {
        Optional<BankAccount> opt = accountRepository.findById(accountId);
        if (opt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("message", "Account not found: " + accountId));
        }
        BankAccount account = opt.get();
        List<AccountTransaction> txs = transactionRepository.findByAccountIdOrderByDateDesc(accountId);

        String firstName = "N/A";
        String lastName = "N/A";
        String email = "N/A";
        try {
            CustomerRestClient.CustomerDTO customer = customerRestClient.findCustomerById(account.getCustomerId());
            if (customer != null) {
                firstName = customer.getFirstName();
                lastName = customer.getLastName();
                email = customer.getEmail();
            }
        } catch (Exception ignored) {
            // Fallback when CUSTOMER-SERVICE is unavailable
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("accountId", account.getId());
        response.put("balance", account.getBalance());
        response.put("currency", account.getCurrency());
        response.put("type", account.getType());
        response.put("status", account.getStatus());
        response.put("customerId", account.getCustomerId());
        response.put("customerFirstName", firstName);
        response.put("customerLastName", lastName);
        response.put("customerEmail", email);
        response.put("transactions", txs);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/accounts/credit")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<?> creditAccount(@RequestBody Map<String, Object> body) {
        String accountId = String.valueOf(body.get("accountId"));
        double amount = Double.parseDouble(String.valueOf(body.get("amount")));
        if (amount <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Amount must be positive"));
        }
        return accountRepository.findById(accountId).<ResponseEntity<?>>map(acc -> {
            acc.setBalance(acc.getBalance() + amount);
            accountRepository.save(acc);
            transactionRepository.save(AccountTransaction.builder()
                    .accountId(accountId).type("CREDIT").amount(amount)
                    .description("Credit operation").date(new Date()).build());
            return ResponseEntity.ok(acc);
        }).orElseGet(() -> ResponseEntity.status(404).body(Map.of("message", "Account not found")));
    }

    @PutMapping("/accounts/debit")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<?> debitAccount(@RequestBody Map<String, Object> body) {
        String accountId = String.valueOf(body.get("accountId"));
        double amount = Double.parseDouble(String.valueOf(body.get("amount")));
        if (amount <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Amount must be positive"));
        }
        return accountRepository.findById(accountId).<ResponseEntity<?>>map(acc -> {
            if (acc.getBalance() < amount) {
                return ResponseEntity.badRequest().body(Map.of("message", "Insufficient balance"));
            }
            acc.setBalance(acc.getBalance() - amount);
            accountRepository.save(acc);
            transactionRepository.save(AccountTransaction.builder()
                    .accountId(accountId).type("DEBIT").amount(amount)
                    .description("Debit operation").date(new Date()).build());
            return ResponseEntity.ok(acc);
        }).orElseGet(() -> ResponseEntity.status(404).body(Map.of("message", "Account not found")));
    }

    @PutMapping("/accounts/transfer")
    @PreAuthorize("hasAnyAuthority('USER','ADMIN')")
    public ResponseEntity<?> transfer(@RequestBody Map<String, Object> body) {
        String sourceId = String.valueOf(body.get("accountIdSource"));
        String destId = String.valueOf(body.get("accountIdDestination"));
        double amount = Double.parseDouble(String.valueOf(body.get("amount")));
        if (amount <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Amount must be positive"));
        }
        Optional<BankAccount> srcOpt = accountRepository.findById(sourceId);
        Optional<BankAccount> dstOpt = accountRepository.findById(destId);
        if (srcOpt.isEmpty() || dstOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("message", "Source or destination account not found"));
        }
        BankAccount src = srcOpt.get();
        BankAccount dst = dstOpt.get();
        if (src.getBalance() < amount) {
            return ResponseEntity.badRequest().body(Map.of("message", "Insufficient balance"));
        }
        src.setBalance(src.getBalance() - amount);
        dst.setBalance(dst.getBalance() + amount);
        accountRepository.save(src);
        accountRepository.save(dst);
        transactionRepository.save(AccountTransaction.builder()
                .accountId(sourceId).type("DEBIT").amount(amount)
                .description("Transfer to " + destId).date(new Date()).build());
        transactionRepository.save(AccountTransaction.builder()
                .accountId(destId).type("CREDIT").amount(amount)
                .description("Transfer from " + sourceId).date(new Date()).build());
        return ResponseEntity.ok(Map.of(
                "sourceAccountId", sourceId,
                "destinationAccountId", destId,
                "amount", amount,
                "status", "COMPLETED"
        ));
    }
}
