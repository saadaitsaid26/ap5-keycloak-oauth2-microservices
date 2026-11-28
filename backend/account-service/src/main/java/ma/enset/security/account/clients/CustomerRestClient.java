package ma.enset.security.account.clients;

import lombok.Data;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "CUSTOMER-SERVICE")
public interface CustomerRestClient {

    @GetMapping("/customers/{id}")
    CustomerDTO findCustomerById(@PathVariable("id") Long id);

    @Data
    class CustomerDTO {
        private Long id;
        private String firstName;
        private String lastName;
        private String email;
    }
}
