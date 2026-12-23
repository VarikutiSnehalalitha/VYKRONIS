package com.vykronis.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import reactor.core.publisher.Mono;

import java.util.Objects;

@SpringBootApplication
public class VykronisGatewayApplication {
    public static void main(String[] args) {
        SpringApplication.run(VykronisGatewayApplication.class, args);
    }

    @Bean
    public KeyResolver clientIpKeyResolver() {
        return exchange -> Mono.just(
                Objects.requireNonNullElse(
                        exchange.getRequest().getRemoteAddress() != null
                                ? exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
                                : "unknown",
                        "unknown"
                )
        );
    }
}
