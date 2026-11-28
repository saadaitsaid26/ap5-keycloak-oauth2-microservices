package ma.enset.security.customer;

import ma.enset.security.customer.entities.Customer;
import ma.enset.security.customer.repository.CustomerRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.util.List;

@SpringBootApplication
public class CustomerServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(CustomerServiceApplication.class, args);
    }

    @Bean
    CommandLineRunner start(CustomerRepository customerRepository) {
        return args -> {
            if (customerRepository.count() == 0) {
                customerRepository.saveAll(List.of(
                        Customer.builder().firstName("Salma").lastName("Bennani").email("user1@security-lab.local").build(),
                        Customer.builder().firstName("Karim").lastName("El Idrissi").email("manager1@security-lab.local").build(),
                        Customer.builder().firstName("Nadia").lastName("Tazi").email("admin1@security-lab.local").build(),
                        Customer.builder().firstName("Youssef").lastName("Alami").email("youssef.alami@security-lab.local").build(),
                        Customer.builder().firstName("Imane").lastName("Yaakoubi").email("imane.yaakoubi@security-lab.local").build()
                ));
            }
        };
    }
}
