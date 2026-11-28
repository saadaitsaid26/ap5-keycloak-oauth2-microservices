package ma.enset.security.account;

import ma.enset.security.account.entities.AccountTransaction;
import ma.enset.security.account.entities.BankAccount;
import ma.enset.security.account.repository.AccountTransactionRepository;
import ma.enset.security.account.repository.BankAccountRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Bean;

import java.util.Date;
import java.util.List;

@SpringBootApplication
@EnableFeignClients
public class AccountServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(AccountServiceApplication.class, args);
    }

    @Bean
    CommandLineRunner start(BankAccountRepository accountRepository,
                            AccountTransactionRepository txRepository) {
        return args -> {
            if (accountRepository.count() == 0) {
                List<BankAccount> accounts = List.of(
                        BankAccount.builder().id("AC-1-1").currency("MAD").balance(15400.0).type("CURRENT_ACCOUNT").status("ACTIVATED").customerId(1L).userId("user1").createdAt(new Date()).build(),
                        BankAccount.builder().id("AC-1-2").currency("MAD").balance(42000.0).type("SAVING_ACCOUNT").status("ACTIVATED").customerId(1L).userId("user1").createdAt(new Date()).build(),
                        BankAccount.builder().id("AC-2-1").currency("MAD").balance(28900.0).type("CURRENT_ACCOUNT").status("ACTIVATED").customerId(2L).userId("manager1").createdAt(new Date()).build(),
                        BankAccount.builder().id("AC-2-2").currency("USD").balance(12500.0).type("SAVING_ACCOUNT").status("CREATED").customerId(2L).userId("manager1").createdAt(new Date()).build(),
                        BankAccount.builder().id("AC-3-1").currency("MAD").balance(95000.0).type("CURRENT_ACCOUNT").status("ACTIVATED").customerId(3L).userId("admin1").createdAt(new Date()).build()
                );
                accountRepository.saveAll(accounts);

                txRepository.saveAll(List.of(
                        AccountTransaction.builder().accountId("AC-1-1").type("CREDIT").amount(10000.0).description("Initial deposit").date(new Date()).build(),
                        AccountTransaction.builder().accountId("AC-1-1").type("DEBIT").amount(1200.0).description("Card payment").date(new Date()).build(),
                        AccountTransaction.builder().accountId("AC-2-1").type("CREDIT").amount(5500.0).description("Salary transfer").date(new Date()).build(),
                        AccountTransaction.builder().accountId("AC-3-1").type("CREDIT").amount(25000.0).description("Treasury funding").date(new Date()).build()
                ));
            }
        };
    }
}
