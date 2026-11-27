# Relatório Técnico — Segurança e Simulação de Ataques em MQTT (Tríade CIA)

> **Disciplina / Módulo:** Computação — Módulo 8 · Semana 7 (Prof. Reginaldo Arakaki)  
> **Atividade:** Autoestudo 6 — Prática de MQTT e Simulação de Ataques de Confidencialidade, Integridade e Disponibilidade

## Identificação da Dupla

| Integrante | GitHub | E-mail | Papel Principal nos Testes |
| :--- | :--- | :--- | :--- |
| **Débora Nogueira** | [deborangueira](https://github.com/deborangueira) | `debora.nogueira@sou.inteli.edu.br` | Subscriber (Assinante) / Atacante em Confidencialidade e Integridade |
| **Mariana Pereira de Souza** | [Mariana-Pereira-de-Souza](https://github.com/Mariana-Pereira-de-Souza) | `mariana.pereira@sou.inteli.edu.br` | Publisher (Publicador) / Teste de Disponibilidade |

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

Este relatório documenta a configuração, validação e análise de segurança de uma comunicação *Publish/Subscribe* baseada no protocolo **MQTT (Message Queuing Telemetry Transport)** utilizando o broker público `broker.hivemq.com` sem camadas adicionais de segurança (TCP em texto claro na porta `1883`, sem autenticação de clientes e sem listas de controle de acesso — ACLs). A partir do cenário legítimo (*baseline*) estabelecido entre a dupla, foram registradas simulações de **Confidencialidade** e **Integridade**. A **Disponibilidade** foi avaliada com uma interrupção controlada do assinante, complementada pela análise do Client ID duplicado segundo a especificação MQTT. O relatório reúne logs e evidências da prática, além das contramedidas para os três pilares da **Tríade CIA**.

---

## 2. Configuração do Ambiente e Comunicação Legítima (Baseline)

### 2.1. Parâmetros Escolhidos

| Parâmetro | Valor Utilizado | Observações |
| :--- | :--- | :--- |
| **Broker Público** | `broker.hivemq.com` | Selecionado da [lista de brokers públicos](https://mntolia.com/10-free-public-private-mqtt-brokers-for-testing-prototyping/) |
| **Porta / Protocolo** | `1883` (TCP, MQTT v3.1.1/v5.0 sem TLS) | Tráfego em texto claro; compatível com WebSockets do HiveMQ na mesma instância |
| **Cliente MQTT — Débora (Subscriber)** | Python `paho-mqtt==2.2.0` (`scripts/01_subscriber_debora.py`) | Executado no macOS em ambiente virtual `.venv` |
| **Cliente MQTT — Mariana (Publisher)** | MQTT.js 5.16.1 em Node.js 22.13.1 (Windows) | MQTT 3.1.1 por TCP na revalidação de 27/11/2026 |
| **Cliente MQTT — Atacantes (Confidencialidade e Integridade)** | Python `paho-mqtt==2.2.0` (`scripts/02_ataque_confidencialidade.py` e `scripts/03_ataque_integridade.py`) | Sessões independentes conectadas diretamente em `broker.hivemq.com:1883` |
| **Tópico da prática inicial** | `inteli/m8/s7/dupla-debora-mariana/telemetria` | Prefixo da dupla no broker público |
| **Client ID — Subscriber (Débora)** | `sub-debora-a8f3c1` | Identificador único aleatório |
| **Tópico da revalidação** | inteli/m8/s7/dupla-debora-mariana/telemetria/baseline-96d85320f69e | Subtópico com sufixo aleatório |
| **Client ID — Publisher (Mariana)** | `pubmariana96d85320f69e` | ID com sufixo aleatório usado na revalidação de 27/11/2026 |
| **Client IDs — Atacantes (Débora)** | `atk-sniffer-c41e9a` (Confidencialidade) e `atk-injetor-7f2b5d` (Integridade) | Sessões distintas de terceiros não autorizados |
| **QoS Utilizado** | `QoS 1` (At least once) | Entrega pelo menos uma vez. Pode haver duplicatas. |

### 2.2. Preparação do Ambiente Reproduzível

Para reproduzir todos os scripts da parte da Débora localmente:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Para reproduzir a publicação e o teste de disponibilidade da Mariana, execute na raiz do repositório com Node.js e npm. A execução registrada usou Node.js 22.13.1 e MQTT.js 5.16.1. [Script da Mariana](./scripts/04_publicacao_disponibilidade_mariana.cjs)

```powershell
npm.cmd install --no-save --package-lock=false mqtt@5.16.1
node scripts/04_publicacao_disponibilidade_mariana.cjs baseline
node scripts/04_publicacao_disponibilidade_mariana.cjs disponibilidade
```

Cada comando cria um subtópico de teste com sufixo aleatório e abre duas conexões com identificadores distintos. O modo `baseline` verifica o recebimento de duas publicações. O modo `disponibilidade` desconecta voluntariamente o assinante de teste e verifica quais mensagens chegam antes e depois da nova inscrição.

### 2.3. Passo a Passo da Comunicação Legítima

1. **Conexão do Subscriber (Débora Nogueira):**
   - Iniciou-se o cliente assinante conectado ao broker `broker.hivemq.com` na porta `1883` com o `Client ID` aleatório `sub-debora-a8f3c1`, realizando subscrição no tópico exclusivo `inteli/m8/s7/dupla-debora-mariana/telemetria` com `QoS 1`:
     ```bash
     .venv/bin/python scripts/01_subscriber_debora.py --client-id sub-debora-a8f3c1
     ```
   - O broker confirmou a conexão (`reason_code=Success`) e ativou a inscrição às `2026-11-26T18:41:50Z`.

2. **Publicação de validação:**
   - O registro do publicador contém os envios de duas mensagens JSON de telemetria com `seq=1` e `seq=2`. O assinante registrou os mesmos payloads no tópico `inteli/m8/s7/dupla-debora-mariana/telemetria`, respectivamente às `18:41:53Z` e `18:41:55Z`, ambos com `QoS 1`. [Log de envio](./logs/00_pub_validacao.log) · [Log do assinante](./logs/01_subscriber.log)
   - **Formato de payload legítimo validado no broker:**
     ```json
     {
       "device_id": "sensor-01",
       "temperatura_c": 24.5,
       "status": "OK",
       "seq": 1,
       "timestamp": "2026-11-26T18:41:53Z"
     }
     ```

3. **Resultado Observado (Validação no Subscriber — Débora):**
   - As mensagens JSON de telemetria publicadas em `inteli/m8/s7/dupla-debora-mariana/telemetria` foram recebidas em tempo real pelo Subscriber `sub-debora-a8f3c1` com os mesmos valores do log de envio (`24.5 °C` às `18:41:53Z` e `24.8 °C` às `18:41:55Z`).
   - **Trecho real do log ([logs/01_subscriber.log](./logs/01_subscriber.log)):**
     ```text
     [2026-11-26T18:41:50Z] [SUBSCRIBER] Conectado a broker.hivemq.com:1883 | reason_code=Success | client_id=sub-debora-a8f3c1
     [2026-11-26T18:41:50Z] [SUBSCRIBER] Inscrito no tópico: inteli/m8/s7/dupla-debora-mariana/telemetria (QoS 1)
     [2026-11-26T18:41:53Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 24.5, "status": "OK", "seq": 1, "timestamp": "2026-11-26T18:41:53Z"}
     [2026-11-26T18:41:55Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 24.8, "status": "OK", "seq": 2, "timestamp": "2026-11-26T18:41:55Z"}
     ```

### 2.4. Evidências (Baseline)

- **Conexão e subscrição (Débora Nogueira):**  
  ![Conexão Subscriber](./evidencias/01-baseline-subscriber.png)
- **Publicação das mensagens legítimas:** [log do publicador de validação](./logs/00_pub_validacao.log), com os dois envios confirmados no [log do assinante](./logs/01_subscriber.log).

### 2.5. Revalidação da publicação em 27/11/2026

Foram usados dois clientes MQTT.js em sessões independentes no broker público, com identificadores aleatórios e distintos. O assinante de teste `subvalidacao96d85320f6` confirmou a inscrição com QoS 1 no subtópico indicado na seção 2.1. O publicador `pubmariana96d85320f69e` enviou duas mensagens JSON com QoS 1 e `retain=false`. O broker confirmou ambos os envios com `PUBACK`, e o assinante registrou o recebimento dos dois payloads, com `seq=1` (24,1 °C) e `seq=2` (24,2 °C). A imagem abaixo foi gerada a partir do log da execução. [Log da revalidação](./logs/04_publicacao_mariana.log)

![Registro da publicação e do recebimento no HiveMQ](./evidencias/02-baseline-publisher.png)

---

## 3. Experimento: O que ocorre se deixarmos o mesmo Client ID?

### 3.1. Cenário analisado

Duas conexões MQTT tentam usar o mesmo `Client ID` no mesmo broker. O caso relevante para a atividade é o de um assinante ativo e uma nova conexão aceita para o mesmo identificador.

### 3.2. Resultado esperado

O broker encerra a conexão anterior e a nova passa a usar o identificador. O assinante original deixa de receber mensagens em tempo real enquanto está desconectado. A entrega de mensagens depois da reconexão depende do estado da sessão e das condições de entrega do MQTT.

### 3.3. Explicação técnica

- **MQTT 3.1.1.** Se o identificador já pertence a um cliente conectado, o servidor deve desconectar esse cliente, conforme o requisito `[MQTT-3.1.4-2]`. [Especificação OASIS MQTT 3.1.1, seção 3.1.4](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html)
- **MQTT 5.0.** Depois de validar a nova conexão, o servidor envia à conexão anterior um `DISCONNECT` com código `0x8E` (`Session taken over`) e fecha a conexão de rede, conforme o requisito `[MQTT-3.1.4-3]`. [Especificação OASIS MQTT 5.0, seção 3.1.4](https://docs.oasis-open.org/mqtt/mqtt/v5.0/os/mqtt-v5.0-os.html)

### 3.4. Evidência disponível

O log do assinante registra `Normal disconnection` em `2026-11-26T18:42:02Z`. O repositório não contém registros de duas conexões concorrentes com o mesmo identificador. O comportamento descrito nesta seção deriva da especificação. O experimento da seção 4.3 mede o efeito da interrupção da entrega por desconexão voluntária. [Log do assinante](./logs/01_subscriber.log)

---

## 4. Simulação de Ataques à Tríade CIA

### 4.1. Ataque à Confidencialidade

- **Vetor de Ataque:** *Eavesdropping* (espionagem passiva) via subscrição com wildcard multinível (`#`) na porta TCP `1883` sem TLS e sem ACLs de leitura no broker.
- **Responsável pela execução:** Débora Nogueira ([deborangueira](https://github.com/deborangueira))
- **Script reproduzível:** [`scripts/02_ataque_confidencialidade.py`](./scripts/02_ataque_confidencialidade.py)

#### Passo a Passo Reproduzível

1. Mantendo o Subscriber legítimo (`sub-debora-a8f3c1`) inscrito em `inteli/m8/s7/dupla-debora-mariana/telemetria` e com telemetria sendo publicada no tópico, conectou-se um **3º cliente não autorizado (Atacante)** ao mesmo broker `broker.hivemq.com:1883` (TCP em texto claro) utilizando o identificador `atk-sniffer-c41e9a`:
   ```bash
   .venv/bin/python scripts/02_ataque_confidencialidade.py --client-id atk-sniffer-c41e9a
   ```
2. O cliente atacante enviou um pacote `SUBSCRIBE` utilizando o filtro wildcard `inteli/m8/s7/dupla-debora-mariana/#`, que abrange todos os subtópicos sob o prefixo da dupla sem precisar conhecer o nome exato do subtópico folha (`telemetria`).
3. Nenhuma credencial ou autorização foi exigida pelo broker, que aceitou a subscrição (`reason_code=Success`) e passou a replicar todas as mensagens publicadas diretamente para o atacante.

#### Resultado Observado

- **100% das mensagens trafegadas foram interceptadas em texto claro** pelo cliente `atk-sniffer-c41e9a` (3 mensagens capturadas, com payloads de 112 a 113 bytes legíveis integralmente em JSON), sem que o Publisher ou o Subscriber legítimo recebessem qualquer notificação ou indício da presença do espião.
- **Log real capturado ([logs/02_confidencialidade.log](./logs/02_confidencialidade.log)):**
  ```text
  [2026-11-26T18:41:50Z] [ATACANTE-CONF] Conectado a broker.hivemq.com:1883 (TCP texto claro) | reason_code=Success | client_id=atk-sniffer-c41e9a
  [2026-11-26T18:41:50Z] [ATACANTE-CONF] Subscrição wildcard ativa em: inteli/m8/s7/dupla-debora-mariana/#
  [2026-11-26T18:41:53Z] [INTERCEPTADO #1] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | bytes=112 | texto_claro={"device_id": "sensor-01", "temperatura_c": 24.5, "status": "OK", "seq": 1, "timestamp": "2026-11-26T18:41:53Z"}
  [2026-11-26T18:41:55Z] [INTERCEPTADO #2] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | bytes=112 | texto_claro={"device_id": "sensor-01", "temperatura_c": 24.8, "status": "OK", "seq": 2, "timestamp": "2026-11-26T18:41:55Z"}
  [2026-11-26T18:41:59Z] [INTERCEPTADO #3] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | bytes=113 | texto_claro={"device_id": "sensor-01", "temperatura_c": 99.9, "status": "CRITICAL_FAKE", "timestamp": "2026-11-26T18:41:58Z"}
  [2026-11-26T18:42:02Z] [ATACANTE-CONF] Sessão encerrada. Total interceptado: 3 mensagem(ns).
  ```

#### Evidência

![Ataque de Confidencialidade](./evidencias/04-ataque-confidencialidade.png)

#### Impacto e Contramedidas

- **Impacto:** Vazamento silencioso e completo de dados de telemetria, identificadores de dispositivos e estados operacionais para qualquer terceiro conectado ao broker (ou observando a rede na porta `1883`).
- **Contramedidas:**
  - Habilitar **TLS/SSL (MQTTS na porta `8883` ou WSS)** para cifrar o tráfego em trânsito e impedir interceptação passiva na rede.
  - Exigir **autenticação (usuário/senha ou mTLS)** e configurar **ACLs (Access Control Lists)** restringindo rigorosamente quais identidades podem subscrever cada tópico e bloqueando wildcards amplos (`#` / `+`) para clientes não administrativos.
  - Aplicar **criptografia na camada de payload** (ex.: **AES-256-GCM** ou **AES-CBC + IV único**) para garantir confidencialidade fim a fim mesmo se o broker for comprometido.

---

### 4.2. Ataque à Integridade

- **Vetor de Ataque:** Injeção / adulteração de mensagens (*payload spoofing*) diretamente no tópico legítimo da vítima.
- **Responsável pela execução:** Débora Nogueira ([deborangueira](https://github.com/deborangueira))
- **Script reproduzível:** [`scripts/03_ataque_integridade.py`](./scripts/03_ataque_integridade.py)

#### Passo a Passo Reproduzível

1. Com o Subscriber legítimo (`sub-debora-a8f3c1`) conectado e recebendo leituras normais (`24.5 °C` e `24.8 °C`, status `"OK"`) em `inteli/m8/s7/dupla-debora-mariana/telemetria`, conectou-se um agente atacante distinto (`atk-injetor-7f2b5d`) ao mesmo broker `broker.hivemq.com:1883`:
   ```bash
   .venv/bin/python scripts/03_ataque_integridade.py --client-id atk-injetor-7f2b5d
   ```
2. O atacante construiu um JSON mimetizando exatamente o esquema e o `device_id` (`"sensor-01"`) do dispositivo legítimo, porém com valores adulterados para simular um falso incidente crítico:
   ```json
   {
     "device_id": "sensor-01",
     "temperatura_c": 99.9,
     "status": "CRITICAL_FAKE",
     "timestamp": "2026-11-26T18:41:58Z"
   }
   ```
3. O payload forjado foi publicado diretamente no tópico `inteli/m8/s7/dupla-debora-mariana/telemetria` com `QoS 1`, sendo aceito e encaminhado imediatamente pelo broker.

#### Resultado Observado

- O broker aceitou a publicação do cliente não autorizado (`mid=1`) sem qualquer verificação de identidade ou permissão de escrita.
- O Subscriber legítimo (`sub-debora-a8f3c1`) recebeu e processou o payload falsificado (`temperatura_c=99.9`, `status=CRITICAL_FAKE`) às `2026-11-26T18:41:59Z` **indistinguivelmente das leituras legítimas**, demonstrando que a ausência de ACL de publicação e de autenticação criptográfica do payload compromete totalmente a integridade dos dados.
- **Log real do atacante ([logs/03_integridade.log](./logs/03_integridade.log)):**
  ```text
  [2026-11-26T18:41:58Z] [ATACANTE-INT] Conectado a broker.hivemq.com:1883 | client_id=atk-injetor-7f2b5d
  [2026-11-26T18:41:59Z] [ATACANTE-INT] Payload adulterado publicado em 'inteli/m8/s7/dupla-debora-mariana/telemetria' (mid=1):
      {"device_id": "sensor-01", "temperatura_c": 99.9, "status": "CRITICAL_FAKE", "timestamp": "2026-11-26T18:41:58Z"}
  ```
- **Aceitação imediata no Subscriber vítima ([logs/01_subscriber.log](./logs/01_subscriber.log)):**
  ```text
  [2026-11-26T18:41:55Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 24.8, "status": "OK", "seq": 2, "timestamp": "2026-11-26T18:41:55Z"}
  [2026-11-26T18:41:59Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 99.9, "status": "CRITICAL_FAKE", "timestamp": "2026-11-26T18:41:58Z"}
  ```

#### Evidência

![Ataque de Integridade](./evidencias/05-ataque-integridade.png)

#### Impacto e Contramedidas

- **Impacto:** Tomada de decisão automatizada com base em telemetria falsificada, disparo de alarmes críticos indevidos, corrupção de históricos analíticos ou acionamento malicioso de atuadores IoT.
- **Contramedidas:**
  - Implementar **autenticação forte e ACLs de publicação** no broker, permitindo `PUBLISH` em `inteli/m8/s7/dupla-debora-mariana/telemetria` apenas para a credencial do Publisher autorizado.
  - Embutir **HMAC-SHA256** (chave simétrica compartilhada) ou **assinatura digital assimétrica (RSA/ECDSA)** em cada mensagem, acompanhada de `timestamp` e `nonce`/número de sequência monotônico (prevenindo *replay attacks*), exigindo que o Subscriber descarte qualquer payload cuja verificação falhe.

---

### 4.3. Ataque à Disponibilidade

O cenário de risco é a perda de acesso do assinante à telemetria em tempo real. Para medir esse efeito, foi simulada uma interrupção do próprio assinante por desconexão voluntária. A seção 3 descreve a colisão de `Client ID` segundo a especificação do protocolo.

#### Procedimento

1. O publicador `pubmariana1762be5774cc` e o assinante `subvalidacao1762be5774` se conectaram ao broker público `broker.hivemq.com:1883` com MQTT.js 5.16.1. Foi usado o tópico `inteli/m8/s7/dupla-debora-mariana/telemetria/disponibilidade-1762be5774cc`, com identificadores distintos e sessão limpa.
2. O publicador enviou uma amostra antes da interrupção, outra após a desconexão voluntária do assinante e a última após sua reconexão e nova inscrição. As três publicações usaram QoS 1 e `retain=false`.

#### Resultado observado

| Momento | Sequência | Confirmação do broker | Recebimento pelo assinante |
| :--- | :--- | :--- | :--- |
| Antes da desconexão | 1 | `PUBACK` às 17:33:06.726 UTC | Recebida |
| Durante a interrupção | 2 | `PUBACK` às 17:33:07.722 UTC | Ausente durante a interrupção e no período observado após a reconexão |
| Após a nova inscrição | 3 | `PUBACK` às 17:33:09.611 UTC | Recebida |

O intervalo entre o fim da desconexão voluntária e a confirmação da nova inscrição foi de **2.403 ms**. A confirmação do broker para a sequência 2 comprova que ele recebeu a publicação. Com sessão limpa e mensagem sem retenção, o assinante não recebeu essa amostra ao voltar. A sequência 3 confirmou a retomada da telemetria. A imagem abaixo foi gerada a partir do log da execução. Ela registra uma desconexão voluntária e a retomada da assinatura. [Log do teste de disponibilidade](./logs/05_disponibilidade.log)

![Registro da desconexão voluntária e da retomada do recebimento](./evidencias/06-disponibilidade-interrupcao.png)

#### Contramedidas

- Usar identificadores distintos para reduzir colisões acidentais. Autenticar os clientes e vincular cada `Client ID` à identidade autorizada restringe o uso indevido do identificador.
- Monitorar desconexões e limitar a frequência de novas conexões. Empregar reconexão automática e avaliar sessões persistentes ou armazenamento na aplicação quando a recuperação de amostras for necessária.
- Usar mTLS para autenticar dispositivos quando houver suporte do broker e aplicar limites de publicação para reduzir riscos de sobrecarga.

---

## 5. Quadro Resumo: Vulnerabilidades e Contramedidas

| Pilar CIA | Cenário | Condição que permite o cenário | Impacto | Principais Contramedidas |
| :--- | :--- | :--- | :--- | :--- |
| **Confidencialidade** | Eavesdropping via wildcard (`inteli/m8/s7/dupla-debora-mariana/#`) em texto claro | Porta `1883` sem TLS e ausência de ACL de leitura | 3/3 mensagens interceptadas silenciosamente em JSON puro (112–113 bytes) por `atk-sniffer-c41e9a` | MQTTS (TLS `8883`), autenticação + ACLs bloqueando `#`, criptografia de payload (AES-256-GCM) |
| **Integridade** | Injeção / adulteração de payload (`99.9 °C` / `CRITICAL_FAKE`) no tópico legítimo | Broker aberto sem autenticação/ACL de escrita nem assinatura no payload | Subscriber `sub-debora-a8f3c1` aceitou o payload forjado por `atk-injetor-7f2b5d` sem qualquer alerta | Autenticação + ACL de publicação, HMAC-SHA256 / Assinatura Digital + `nonce`/`timestamp` |
| **Disponibilidade** | Interrupção controlada do assinante | Desconexão voluntária com sessão limpa e mensagens sem retenção | A publicação feita durante os 2.403 ms até a nova inscrição não chegou ao assinante | IDs distintos, autenticação vinculada ao identificador, monitoramento, reconexão e sessões persistentes conforme a necessidade |

---

## 6. Conclusão

Os registros mostram que o assinante recebeu as duas leituras de validação, que outro cliente conseguiu ler três payloads publicados no tópico e que uma mensagem forjada chegou ao assinante. O primeiro resultado confirma a comunicação legítima, enquanto os dois últimos demonstram exposição de dados e aceitação de conteúdo de origem não autenticada. Para disponibilidade, a especificação estabelece que uma nova conexão aceita com o mesmo `Client ID` encerra a conexão anterior. A interrupção controlada demonstrou o efeito sobre a telemetria: o assinante deixou de receber a publicação feita durante a ausência e voltou a receber após a nova inscrição.

TLS protege o tráfego em trânsito. A autenticação, as ACLs de leitura e publicação e o vínculo entre identidade e identificador restringem o acesso ao tópico e à sessão. A criptografia autenticada do payload preserva seu sigilo e sua integridade, enquanto um HMAC permite verificar a autenticidade e a integridade quando o conteúdo pode ser legível. Limites de conexão e de publicação, combinados com monitoramento, ajudam a manter o serviço disponível.

---

## 7. Referências

- Lista de Brokers Públicos MQTT: https://mntolia.com/10-free-public-private-mqtt-brokers-for-testing-prototyping/
- Laboratório Interativo — Criptografia e Segurança em MQTT (Prof. Reginaldo Arakaki): https://reginaldoarakaki.github.io/lab-Cripto-MQTT/
- OASIS MQTT Version 3.1.1 / 5.0 Specification: https://mqtt.org/mqtt-specification/
- Documentação Eclipse Paho MQTT Python Client: https://eclipse.dev/paho/files/paho.mqtt.python/html/client.html
