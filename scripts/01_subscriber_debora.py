"""Cliente Subscriber legítimo (Integrante A — Débora Nogueira).

Conecta-se ao broker público MQTT broker.hivemq.com na porta 1883 (TCP, texto claro)
utilizando um Client ID aleatório e subscreve-se ao tópico único da dupla.
"""

from datetime import datetime, timezone
import argparse
import sys
import uuid

import paho.mqtt.client as mqtt

BROKER = "broker.hivemq.com"
PORTA = 1883
TOPICO = "inteli/m8/s7/dupla-debora-mariana/telemetria"


def agora_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def main() -> None:
    parser = argparse.ArgumentParser(description="Subscriber MQTT legítimo (Débora)")
    parser.add_argument("--broker", default=BROKER, help="Endereço do broker MQTT")
    parser.add_argument("--porta", type=int, default=PORTA, help="Porta TCP do broker")
    parser.add_argument("--topico", default=TOPICO, help="Tópico MQTT para subscrição")
    parser.add_argument(
        "--client-id",
        default=f"sub-debora-{uuid.uuid4().hex[:6]}",
        help="Client ID único (padrão: aleatório)",
    )
    parser.add_argument(
        "--duracao",
        type=int,
        default=0,
        help="Tempo máximo em segundos (0 = executa continuamente até Ctrl+C)",
    )
    args = parser.parse_args()

    def ao_conectar(client, userdata, flags, reason_code, properties=None):
        print(
            f"[{agora_iso()}] [SUBSCRIBER] Conectado a {args.broker}:{args.porta} "
            f"| reason_code={reason_code} | client_id={args.client_id}",
            flush=True,
        )
        client.subscribe(args.topico, qos=1)
        print(f"[{agora_iso()}] [SUBSCRIBER] Inscrito no tópico: {args.topico} (QoS 1)", flush=True)

    def ao_receber(client, userdata, msg):
        payload = msg.payload.decode("utf-8", errors="replace")
        print(
            f"[{agora_iso()}] [MENSAGEM RECEBIDA] tópico={msg.topic} | qos={msg.qos} | payload={payload}",
            flush=True,
        )

    def ao_desconectar(client, userdata, disconnect_flags, reason_code, properties=None):
        print(
            f"[{agora_iso()}] [SUBSCRIBER] Desconectado | reason_code={reason_code}",
            flush=True,
        )

    cliente = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=args.client_id)
    cliente.on_connect = ao_conectar
    cliente.on_message = ao_receber
    cliente.on_disconnect = ao_desconectar

    cliente.connect(args.broker, args.porta, keepalive=60)

    if args.duracao > 0:
        import time

        cliente.loop_start()
        time.sleep(args.duracao)
        cliente.loop_stop()
        cliente.disconnect()
    else:
        try:
            cliente.loop_forever()
        except KeyboardInterrupt:
            print(f"\n[{agora_iso()}] [SUBSCRIBER] Encerrado pelo usuário.", flush=True)
            cliente.disconnect()
            sys.exit(0)


if __name__ == "__main__":
    main()
