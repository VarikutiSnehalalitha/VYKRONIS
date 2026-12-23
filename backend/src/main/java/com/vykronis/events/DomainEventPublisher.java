package com.vykronis.events;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vykronis.common.TenantContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class DomainEventPublisher {
    private static final Logger log = LoggerFactory.getLogger(DomainEventPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;

    public DomainEventPublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            SimpMessagingTemplate messagingTemplate,
            ObjectMapper objectMapper
    ) {
        this.kafkaTemplate = kafkaTemplate;
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String topic, String eventType, UUID organizationId, Map<String, Object> payload, boolean synthetic) {
        Map<String, Object> envelope = new LinkedHashMap<>();
        envelope.put("event_id", UUID.randomUUID().toString());
        envelope.put("event_type", eventType);
        envelope.put("schema_version", "1.0.0");
        envelope.put("occurred_at", Instant.now().toString());
        envelope.put("organization_id", organizationId.toString());
        envelope.put("correlation_id", TenantContext.getCorrelationId());
        envelope.put("source", "vykronis-backend");
        envelope.put("is_synthetic", synthetic);
        envelope.put("payload", payload);

        try {
            String json = objectMapper.writeValueAsString(envelope);
            kafkaTemplate.send(topic, organizationId.toString(), json)
                    .whenComplete((res, ex) -> {
                        if (ex != null) {
                            log.warn("Kafka publish failed topic={} type={}: {}", topic, eventType, ex.getMessage());
                        }
                    });
            // Broadcast over tenant-scoped WebSocket channel
            messagingTemplate.convertAndSend("/topic/org/" + organizationId + "/events", envelope);
        } catch (Exception ex) {
            log.error("Failed to serialize domain event type={}", eventType, ex);
        }
    }
}
