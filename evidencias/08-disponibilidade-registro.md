# Registro de evidências da disponibilidade

Reunimos abaixo as observações do simulador do professor e os eventos do teste de desconexão voluntária no HiveMQ, de modo que a sequência possa ser conferida mesmo sem abrir a captura de tela.

## Demonstração no simulador

| Momento | Estado mostrado no painel |
| :--- | :--- |
| Comunicação normal | O monitor registrou a entrega da telemetria legítima ao assinante. |
| Após a colisão simulada de Client ID | O painel marcou a disponibilidade como **comprometida**, e o monitor indicou a desconexão do sensor identificado como `sensor_t17_9f2a`. |

Esta tabela resume a observação feita na interface. O painel do simulador representou a substituição da conexão, enquanto o comportamento esperado de um broker MQTT está descrito na seção 3.1.4 da especificação. [Captura do simulador](./07-disponibilidade-simulador.jpg) · [Laboratório do professor](https://reginaldoarakaki.github.io/lab-Cripto-MQTT/#mqtt) · [Especificação MQTT 3.1.1](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html)

## Teste de desconexão voluntária no HiveMQ

| Hora UTC | Evento registrado |
| :--- | :--- |
| 17:33:06.721 | O assinante recebeu a mensagem 1. |
| 17:33:06.987 | O assinante concluiu a desconexão voluntária. |
| 17:33:07.722 | O publicador recebeu `PUBACK` para a mensagem 2 enquanto o assinante estava fora do ar. |
| 17:33:09.389 | O assinante recebeu `SUBACK` após se reconectar e se inscrever novamente. |
| 17:33:09.607 | O assinante recebeu a mensagem 3. |

Ao final da janela de observação, o script registrou as sequências **1 e 3** e indicou que a sequência 2 estava ausente. Foram medidos **2.403 ms** entre o fim da desconexão e a confirmação da nova inscrição, com sessão limpa e publicações sem retenção. A confirmação da mensagem 2 registra que o broker recebeu a publicação, enquanto o log do assinante documenta quais mensagens chegaram a ele. [Log bruto, linhas 6 a 14](../logs/05_disponibilidade.log#L6-L14) · [Script usado no teste](../scripts/04_publicacao_disponibilidade_mariana.cjs)

Com essas evidências, relacionamos a colisão apresentada no simulador à interrupção da entrega que medimos no HiveMQ por desconexão voluntária.
