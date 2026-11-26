# Relatório Técnico — Segurança e Simulação de Ataques em MQTT (Tríade CIA)

> **Disciplina / Módulo:** Computação — Módulo 8 · Semana 7 (Prof. Reginaldo Arakaki)  
> **Atividade:** Autoestudo 6 — Prática de MQTT e Simulação de Ataques de Confidencialidade, Integridade e Disponibilidade

## Identificação da Dupla

| Integrante | GitHub | E-mail | Papel Principal nos Testes |
| :--- | :--- | :--- | :--- |
| **Débora Nogueira** | [deborangueira](https://github.com/deborangueira) | `debora.nogueira@sou.inteli.edu.br` | Subscriber (Assinante) / Atacante em `[definir]` |
| **Mariana Pereira de Souza** | [Mariana-Pereira-de-Souza](https://github.com/Mariana-Pereira-de-Souza) | `mariana.pereira@sou.inteli.edu.br` | Publisher (Publicador) / Atacante em `[definir]` |

---

## Sumário

1. [Objetivo e Visão Geral](#1-objetivo-e-visão-geral)
2. [Configuração do Ambiente e Comunicação Legítima (Baseline)](#2-configuração-do-ambiente-e-comunicação-legítima-baseline)
3. [Experimento: O que ocorre se deixarmos o mesmo Client ID?](#3-experimento-o-que-ocorre-se-deixarmos-o-mesmo-client-id)
4. [Simulação de Ataques à Tríade CIA](#4-simulação-de-ataques-à-tríade-cia)
   - [4.1. Ataque à Confidencialidade](#41-ataque-à-confidencialidade)
   - [4.2. Ataque à Integridade](#42-ataque-à-integridade)
   - [4.3. Ataque à Disponibilidade](#43-ataque-à-disponibilidade)
5. [Quadro Resumo: Vulnerabilidades e Contramedidas](#5-quadro-resumo-vulnerabilidades-e-contramedidas)
6. [Conclusão](#6-conclusão)
7. [Referências](#7-referências)

---

## 1. Objetivo e Visão Geral

[Resumir em 1 parágrafo o objetivo do experimento: configurar uma comunicação Publish/Subscribe via MQTT em um broker público sem camadas adicionais de segurança, validar o funcionamento normal entre a dupla e simular ataques reais aos três pilares da segurança da informação — Confidencialidade, Integridade e Disponibilidade — documentando evidências e contramedidas.]

---

## 2. Configuração do Ambiente e Comunicação Legítima (Baseline)

### 2.1. Parâmetros Escolhidos

| Parâmetro | Valor Utilizado | Observações |
| :--- | :--- | :--- |
| **Broker Público** | `[ex.: broker.hivemq.com ou test.mosquitto.org]` | Escolhido a partir da [lista de brokers públicos](https://mntolia.com/10-free-public-private-mqtt-brokers-for-testing-prototyping/) |
| **Porta / Protocolo** | `[ex.: 1883 (TCP) e/ou 8000/8080 (WebSockets sem TLS)]` | Sem criptografia de transporte (texto claro) |
| **Cliente MQTT — Integrante A** | `[ex.: HiveMQ Websocket Client / MQTTX / MQTTool / MQTT Dash / Python paho-mqtt]` | Sistema operacional / navegador |
| **Cliente MQTT — Integrante B** | `[ex.: HiveMQ Websocket Client / MQTTX / MQTTool / MQTT Dash / Python paho-mqtt]` | Sistema operacional / navegador |
| **Cliente MQTT — Atacante (3ª sessão)** | `[ex.: aba anônima HiveMQ / script Python paho-mqtt]` | Simulação do agente malicioso |
| **Tópico Único** | `[ex.: inteli/m8/s7/dupla-debora-mariana/telemetria]` | Namespace exclusivo para evitar colisão no broker público |
| **Client ID — Subscriber (A)** | `[ex.: sub-inteli-a8f3c1]` | Identificador aleatório único |
| **Client ID — Publisher (B)** | `[ex.: pub-inteli-9b4e2d]` | Identificador aleatório único |
| **QoS Utilizado** | `[ex.: QoS 0 ou QoS 1]` | Nível de garantia de entrega |

### 2.2. Passo a Passo da Comunicação Legítima

1. **Conexão do Subscriber (Integrante A):**
   - [Descrever exatamente como o cliente foi aberto, host/porta informados, Client ID gerado e tópico subscrito.]
2. **Conexão e Publicação pelo Publisher (Integrante B):**
   - [Descrever a conexão no mesmo broker com outro Client ID aleatório e o envio das mensagens legítimas.]
   - **Exemplo de payload legítimo enviado:**
     ```json
     {
       "device_id": "sensor-01",
       "temperatura_c": 24.5,
       "status": "OK",
       "timestamp": "2026-XX-XXT00:00:00Z"
     }
     ```
3. **Resultado Observado:**
   - [Confirmar o recebimento imediato das mensagens pelo Subscriber, com timestamp e payload íntegro.]

### 2.3. Evidências (Baseline)

<!-- Salvar os prints na pasta ./evidencias/ e manter os nomes abaixo ou ajustar os caminhos -->

- **Conexão e subscrição (Integrante A):**  
  `![Conexão Subscriber](./evidencias/01-baseline-subscriber.png)`
- **Publicação de mensagens legítimas (Integrante B):**  
  `![Publicação Legítima](./evidencias/02-baseline-publisher.png)`

---

## 3. Experimento: O que ocorre se deixarmos o mesmo Client ID?

### 3.1. Procedimento Realizado

1. Com o **Integrante A** já conectado ao broker utilizando o `Client ID` `[ex.: sub-inteli-a8f3c1]` e subscrito no tópico `[tópico]`,
2. O **Integrante B** (ou uma segunda sessão) conectou-se ao **mesmo broker** utilizando **exatamente o mesmo `Client ID`** (`[ex.: sub-inteli-a8f3c1]`).

### 3.2. Resultado Observado

- [Descrever o que aconteceu na tela/log do Integrante A e na tela/log do Integrante B — ex.: mensagem de desconexão, perda de conexão ativa, status "Disconnected" no primeiro cliente enquanto o segundo permaneceu conectado.]

### 3.3. Explicação Técnica

- [Explicar o comportamento segundo a especificação do protocolo MQTT (v3.1.1 / v5.0): o `Client ID` identifica unicamente uma sessão no broker. Ao receber um pacote `CONNECT` com um `Client ID` já ativo, o broker executa o *Session Takeover* — aceita a nova conexão e encerra imediatamente a sessão anterior. Destacar também a relação direta disso com o ataque de **Disponibilidade (Client ID Hijacking)**.]

### 3.4. Evidência

`![Teste Client ID Duplicado](./evidencias/03-client-id-duplicado.png)`

---

## 4. Simulação de Ataques à Tríade CIA

### 4.1. Ataque à Confidencialidade

- **Vetor de Ataque:** `[ex.: Eavesdropping via subscrição com wildcard (# ou +) em broker público sem autenticação/ACL e/ou captura de tráfego em texto claro na porta 1883]`
- **Responsável pela execução:** `[Nome]`

#### Passo a Passo Reproduzível

1. [Ex.: Manter o Publisher (Integrante B) enviando payloads legítimos no tópico `inteli/m8/s7/dupla-.../telemetria`.]
2. [Ex.: Conectar um 3º cliente (Atacante) ao mesmo broker na porta sem TLS (`1883` / WebSocket `8000`) usando um Client ID distinto (`atk-sniffer-...`).]
3. [Ex.: Subscrever o Atacante no filtro wildcard `inteli/m8/s7/dupla-.../#` (ou nível superior com `+`/`#`).]
4. [Opcional: se usou Wireshark/tcpdump na porta 1883, descrever o filtro `mqtt` aplicado.]

#### Resultado Observado

- [Descrever que todas as mensagens trafegadas entre Publisher e Subscriber foram interceptadas em **texto claro** pelo agente atacante, sem que o Publisher ou o Subscriber fossem notificados da presença de um ouvinte não autorizado.]
- **Trecho de log / payload capturado:**
  ```text
  [Colar aqui o log ou payload capturado pelo cliente atacante]
  ```

#### Evidência

`![Ataque de Confidencialidade](./evidencias/04-ataque-confidencialidade.png)`

#### Impacto e Contramedidas

- **Impacto:** Exposição integral de dados sensíveis/telemetria a terceiros não autorizados.
- **Contramedidas:**
  - Habilitar **TLS/SSL (MQTTS na porta 8883 ou WSS)** para cifrar o tráfego em trânsito.
  - Configurar **autenticação (usuário/senha ou mTLS)** e **ACLs (Access Control Lists)** restringindo quais clientes podem subscrever tópicos específicos e bloqueando wildcards amplos (`#`).
  - Aplicar **criptografia na camada de payload** (ex.: AES-256-GCM) para proteção fim a fim mesmo contra comprometimento do broker.

---

### 4.2. Ataque à Integridade

- **Vetor de Ataque:** `[ex.: Injeção / adulteração de mensagens falsas (spoofing) diretamente no tópico legítimo]`
- **Responsável pela execução:** `[Nome]`

#### Passo a Passo Reproduzível

1. [Ex.: Com o Subscriber (Integrante A) inscrito no tópico e recebendo leituras normais do Publisher (Integrante B), conectar o cliente Atacante ao mesmo broker.]
2. [Ex.: Publicar pelo cliente Atacante uma mensagem forjada no **mesmo tópico** (`inteli/m8/s7/dupla-.../telemetria`) contendo valores adulterados ou comandos maliciosos.]
   - **Payload adulterado injetado:**
     ```json
     {
       "device_id": "sensor-01",
       "temperatura_c": 99.9,
       "status": "CRITICAL_FAKE",
       "timestamp": "2026-XX-XXT00:00:00Z"
     }
     ```
3. [Ex.: Observar a reação do cliente Subscriber (Integrante A).]

#### Resultado Observado

- [Descrever que o Subscriber recebeu e exibiu o payload adulterado indistinguivelmente das mensagens legítimas, pois o broker não verifica quem tem permissão de escrita no tópico e o payload não possui assinatura ou código de autenticação.]

#### Evidência

`![Ataque de Integridade](./evidencias/05-ataque-integridade.png)`

#### Impacto e Contramedidas

- **Impacto:** Tomada de decisão baseada em dados falsificados, disparo de alarmes indevidos ou execução de comandos não autorizados em atuadores IoT.
- **Contramedidas:**
  - Exigir **autenticação e ACLs de publicação** por tópico no broker (apenas o Publisher autorizado pode dar `PUBLISH`).
  - Incluir **HMAC-SHA256** (chave simétrica compartilhada) ou **assinatura digital (RSA/ECDSA)** no payload + `timestamp`/`nonce` (prevenindo *replay attacks*), validados pelo Subscriber antes de aceitar a mensagem.

---

### 4.3. Ataque à Disponibilidade

- **Vetor(es) de Ataque:** `[ex.: Client ID Hijacking (Session Takeover repetido) e/ou Message Flooding controlado]`
- **Responsável pela execução:** `[Nome]`

#### Cenário A — Client ID Hijacking (Session Takeover)

1. [Ex.: Identificar o `Client ID` ativo da vítima (Subscriber — Integrante A).]
2. [Ex.: Conectar o agente Atacante utilizando o **mesmo `Client ID`** da vítima.]
3. [Ex.: Caso a vítima tente reconectar automaticamente, repetir o ciclo de conexão do atacante (manualmente ou via script Python em intervalo controlado), mantendo a vítima em loop de desconexão.]

#### Cenário B — Message Flooding (Opcional / Complementar)

> *Nota: realizar sempre de forma controlada (ex.: rajada curta com limite de mensagens) para não prejudicar outros usuários do broker público.*

1. [Ex.: Enviar uma rajada controlada de `N` mensagens (ex.: 100–300 mensagens rápidas via script Python `paho-mqtt`) para o tópico exclusivo da dupla.]
2. [Ex.: Observar o comportamento da interface do Subscriber (travamento visual, atraso na entrega, perda de visibilidade das mensagens legítimas ou queda da sessão).]

#### Resultado Observado

- [Descrever o impacto concreto na disponibilidade do Subscriber/Publisher: desconexão imediata, impossibilidade de receber mensagens legítimas durante o sequestro da sessão e/ou degradação do cliente sob flooding.]

#### Evidências

`![Ataque de Disponibilidade - Hijacking](./evidencias/06-ataque-disponibilidade-hijack.png)`

<!-- Se executarem também o cenário de flooding: -->
`![Ataque de Disponibilidade - Flooding](./evidencias/07-ataque-disponibilidade-flood.png)`

#### Impacto e Contramedidas

- **Impacto:** Interrupção contínua do recebimento de telemetria (negação de serviço ao cliente legítimo) e degradação da comunicação em tempo real.
- **Contramedidas:**
  - Utilizar **Client IDs imprevisíveis** (ex.: UUIDv4) e vincular o `Client ID` à identidade autenticada no broker (impedindo que outro usuário assuma o mesmo ID).
  - Aplicar **Rate Limiting** (limite de mensagens/s, limite de tamanho de payload e limite de conexões por IP/cliente) e monitoramento no broker.
  - Utilizar **mTLS** (certificados por dispositivo) e isolamento de rede (VPN/rede privada) em ambientes de produção.

---

## 5. Quadro Resumo: Vulnerabilidades e Contramedidas

| Pilar CIA | Ataque Simulado | Causa Raiz no Ambiente Testado | Impacto Observado | Principais Contramedidas |
| :--- | :--- | :--- | :--- | :--- |
| **Confidencialidade** | Eavesdropping via wildcard (`#`) / texto claro | Porta 1883 sem TLS e ausência de ACL de leitura | `[Resumir resultado]` | MQTTS (TLS 8883), ACLs, criptografia de payload (AES-GCM) |
| **Integridade** | Injeção / adulteração de payload no tópico | Broker aberto sem autenticação/ACL de escrita nem assinatura | `[Resumir resultado]` | Autenticação + ACL de publicação, HMAC-SHA256 / Assinatura Digital + Nonce |
| **Disponibilidade** | Client ID Hijacking (e/ou Flooding) | Session Takeover sem vínculo com credencial e ausência de rate limit | `[Resumir resultado]` | UUID + vínculo Client ID/credencial, mTLS, Rate Limiting no broker |

---

## 6. Conclusão

[Sintetizar em 1–2 parágrafos os aprendizados práticos da dupla: como o protocolo MQTT prioriza leveza e simplicidade por padrão, delegando segurança à infraestrutura e à camada de aplicação; por que brokers públicos sem TLS/ACL são adequados apenas para prototipagem; e como a combinação de TLS, autenticação/ACLs, criptografia/HMAC no payload e rate limiting mitiga os ataques demonstrados.]

---

## 7. Referências

- Lista de Brokers Públicos MQTT: https://mntolia.com/10-free-public-private-mqtt-brokers-for-testing-prototyping/
- Laboratório Interativo — Criptografia e Segurança em MQTT (Prof. Reginaldo Arakaki): https://reginaldoarakaki.github.io/lab-Cripto-MQTT/
- OASIS MQTT Version 3.1.1 / 5.0 Specification: https://mqtt.org/mqtt-specification/
