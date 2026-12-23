#!/bin/sh
set -eu

BOOTSTRAP="${KAFKA_BOOTSTRAP_SERVERS:-kafka:9092}"
KAFKA_TOPICS="/opt/kafka/bin/kafka-topics.sh"

create_topic() {
  name="$1"
  partitions="$2"
  $KAFKA_TOPICS --bootstrap-server "$BOOTSTRAP" --create --if-not-exists \
    --topic "$name" --partitions "$partitions" --replication-factor 1
}

create_topic "vykronis.telemetry.metrics.v1" 6
create_topic "vykronis.telemetry.logs.v1" 6
create_topic "vykronis.telemetry.traces.v1" 6
create_topic "vykronis.telemetry.dlq.v1" 3
create_topic "vykronis.alerts.events.v1" 3
create_topic "vykronis.incidents.events.v1" 3
create_topic "vykronis.investigations.events.v1" 3
create_topic "vykronis.remediations.events.v1" 3
create_topic "vykronis.notifications.events.v1" 3
create_topic "vykronis.audit.events.v1" 3

echo "VYKRONIS Kafka topics initialized."
