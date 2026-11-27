# Relatório Técnico — Segurança e Simulação de Ataques em MQTT (Tríade CIA)

> **Disciplina / Módulo:** Computação — Módulo 8 · Semana 7 (Prof. Reginaldo Arakaki)  
> **Atividade:** Autoestudo 6 — Prática de MQTT e Simulação de Ataques de Confidencialidade, Integridade e Disponibilidade

## Identificação da Dupla

Escolhemos realizar a atividade em dupla e dividimos as funções de publicação, assinatura e análise das evidências entre nós.

| Integrante | GitHub | E-mail | Papel Principal nos Testes |
| :--- | :--- | :--- | :--- |
| **Débora Nogueira** | [deborangueira](https://github.com/deborangueira) | `debora.nogueira@sou.inteli.edu.br` | Atuei como assinante e conduzi os testes de confidencialidade e integridade. |
| **Mariana Pereira de Souza** | [Mariana-Pereira-de-Souza](https://github.com/Mariana-Pereira-de-Souza) | `mariana.pereira@sou.inteli.edu.br` | Validei a publicação e conduzi o teste de disponibilidade. |

---

## Sumário

1. [Objetivo e Visão Geral](#1-objetivo-e-visão-geral)
2. [Configuração do Ambiente e Comunicação Legítima (Baseline)](#2-configuração-do-ambiente-e-comunicação-legítima-baseline)
3. [Análise do Client ID duplicado](#3-análise-do-client-id-duplicado)
4. [Simulação de Ataques à Tríade CIA](#4-simulação-de-ataques-à-tríade-cia)
   - [4.1. Ataque à Confidencialidade](#41-ataque-à-confidencialidade)
   - [4.2. Ataque à Integridade](#42-ataque-à-integridade)
   - [4.3. Disponibilidade — interrupção controlada do assinante](#43-disponibilidade--interrupção-controlada-do-assinante)
5. [Quadro Resumo: Vulnerabilidades e Contramedidas](#5-quadro-resumo-vulnerabilidades-e-contramedidas)
6. [Conclusão](#6-conclusão)
7. [Referências](#7-referências)

---

## 1. Objetivo e Visão Geral

Neste relatório, analisamos uma comunicação *Publish/Subscribe* baseada em MQTT (*Message Queuing Telemetry Transport*) para entender como as condições de acesso ao broker afetam os três pilares da segurança da informação. Começamos pela comunicação legítima no broker público `broker.hivemq.com`, usando TCP em texto claro na porta `1883` e sessões sem credenciais. Com esse cenário como referência, registramos os resultados de confidencialidade e integridade, além de medirmos o efeito de uma interrupção voluntária na disponibilidade do assinante. Ao final, relacionamos o que observamos com a especificação MQTT e com as contramedidas adequadas a cada pilar da Tríade CIA.

---

## 2. Configuração do Ambiente e Comunicação Legítima (Baseline)

### 2.1. Parâmetros Escolhidos

Para que pudéssemos comparar as mensagens publicadas com as recebidas, definimos os parâmetros de conexão e de inscrição e registramos, na tabela a seguir, os dados da prática inicial e da revalidação.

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

**Débora.** Na minha parte da prática, usei o cliente Eclipse Paho em Python e preparei um ambiente virtual no macOS, no qual instalei as dependências registradas em `requirements.txt` com os comandos a seguir.

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

**Mariana.** Para validar a publicação e avaliar a disponibilidade do assinante, usei Node.js 22.13.1 com MQTT.js 5.16.1 e organizei os dois experimentos em um script que executei a partir da raiz do repositório. [Script da minha parte](./scripts/04_publicacao_disponibilidade_mariana.cjs)

```powershell
npm.cmd install --no-save --package-lock=false mqtt@5.16.1
node scripts/04_publicacao_disponibilidade_mariana.cjs baseline
node scripts/04_publicacao_disponibilidade_mariana.cjs disponibilidade
```

Nas duas execuções, usei conexões com identificadores distintos e subtópicos com sufixos aleatórios. No modo `baseline`, conferi se as duas publicações chegavam ao assinante, enquanto no modo `disponibilidade` interrompi voluntariamente a conexão para comparar o recebimento antes e depois da nova inscrição.

### 2.3. Passo a Passo da Comunicação Legítima

1. **Débora — conexão do assinante**
   - Para acompanhar as leituras enviadas ao broker, conectei meu assinante a `broker.hivemq.com:1883` com o identificador `sub-debora-a8f3c1` e solicitei a inscrição com QoS 1 no tópico `inteli/m8/s7/dupla-debora-mariana/telemetria`.
     ```bash
     .venv/bin/python scripts/01_subscriber_debora.py --client-id sub-debora-a8f3c1
     ```
   - Depois que o broker confirmou a conexão com `reason_code=Success`, registrei o início da inscrição às `2026-11-26T18:41:50Z` e usei essa sessão para acompanhar as mensagens de validação.

2. **Publicação de validação:**
   - Na validação da comunicação, comparamos as duas publicações, identificadas por `seq=1` e `seq=2`, com as entradas do assinante e verificamos que os mesmos payloads chegaram ao tópico previsto, respectivamente às `18:41:53Z` e `18:41:55Z`, ambos com QoS 1. [Log de envio](./logs/00_pub_validacao.log) · [Log do assinante](./logs/01_subscriber.log)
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

3. **Débora — resultado no assinante**
   - Ao consultar o log do meu assinante, confirmei que as temperaturas recebidas correspondiam às registradas no envio, pois a primeira mensagem trouxe 24,5 °C às `18:41:53Z`, enquanto a segunda trouxe 24,8 °C às `18:41:55Z`.
   - **Trecho real do log ([logs/01_subscriber.log](./logs/01_subscriber.log)):**
     ```text
     [2026-11-26T18:41:50Z] [SUBSCRIBER] Conectado a broker.hivemq.com:1883 | reason_code=Success | client_id=sub-debora-a8f3c1
     [2026-11-26T18:41:50Z] [SUBSCRIBER] Inscrito no tópico: inteli/m8/s7/dupla-debora-mariana/telemetria (QoS 1)
     [2026-11-26T18:41:53Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 24.5, "status": "OK", "seq": 1, "timestamp": "2026-11-26T18:41:53Z"}
     [2026-11-26T18:41:55Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 24.8, "status": "OK", "seq": 2, "timestamp": "2026-11-26T18:41:55Z"}
     ```

### 2.4. Evidências (Baseline)

**Débora.** Na imagem a seguir, registrei a conexão e a inscrição do meu cliente, assim como o recebimento das duas mensagens da prática inicial.
![Conexão Subscriber](./evidencias/01-baseline-subscriber.png)
Ao reunirmos os logs de publicação e de recebimento, confirmamos a comunicação entre as sessões e estabelecemos uma referência para interpretar os testes seguintes. [Log do publicador](./logs/00_pub_validacao.log) · [Log do assinante](./logs/01_subscriber.log)

### 2.5. Revalidação da publicação em 27/11/2026

**Mariana.** Para revalidar a comunicação em 27/11/2026, usei dois clientes MQTT.js em sessões independentes e atribuí a cada um um identificador aleatório e distinto. Depois que o assinante `subvalidacao96d85320f6` confirmou a inscrição com QoS 1 no subtópico da seção 2.1, enviei duas mensagens JSON com QoS 1 e `retain=false` pelo publicador `pubmariana96d85320f69e`. Como o broker confirmou os dois envios com `PUBACK` e o assinante registrou as sequências 1 e 2, com 24,1 °C e 24,2 °C, respectivamente, confirmei a entrega e gerei a imagem abaixo a partir do log da execução. [Log da revalidação](./logs/04_publicacao_mariana.log)

![Registro da publicação e do recebimento no HiveMQ](./evidencias/02-baseline-publisher.png)

---

## 3. Análise do Client ID duplicado

### 3.1. Cenário analisado

Para entender por que usamos identificadores distintos, analisamos o caso em que um assinante já está conectado e o mesmo broker aceita uma segunda conexão com o `Client ID` que está em uso.

### 3.2. Resultado esperado

Nesse cenário, esperamos que o broker encerre a conexão anterior e que a nova passe a usar o identificador. Como consequência, o assinante original deixa de receber mensagens em tempo real enquanto está desconectado, e a possibilidade de recuperá-las após a reconexão depende do estado da sessão e das condições de entrega do MQTT.

### 3.3. Explicação técnica

Ao consultarmos a especificação do **MQTT 3.1.1**, verificamos que o servidor deve desconectar o cliente original se o identificador apresentado estiver em uso, conforme o requisito `[MQTT-3.1.4-2]`. [Especificação OASIS MQTT 3.1.1, seção 3.1.4](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html)
Já no **MQTT 5.0**, observamos que, após validar a nova conexão, o servidor envia um `DISCONNECT` com o código `0x8E` (`Session taken over`) ao cliente anterior e encerra a conexão de rede, conforme o requisito `[MQTT-3.1.4-3]`. [Especificação OASIS MQTT 5.0, seção 3.1.4](https://docs.oasis-open.org/mqtt/mqtt/v5.0/os/mqtt-v5.0-os.html)

### 3.4. Evidência disponível

Nos registros que reunimos, encontramos uma desconexão normal às `2026-11-26T18:42:02Z`, por isso fundamentamos a explicação da colisão na especificação MQTT e mantivemos esse cenário como análise teórica. Na seção 4.3, apresentamos a medição que obtivemos ao interromper voluntariamente a conexão, com foco no efeito sobre a entrega das mensagens. [Log do assinante](./logs/01_subscriber.log)

### 3.5. Demonstração visual no laboratório do professor

Para complementar a análise da especificação, usamos o simulador visual do laboratório do professor com o identificador fictício `sensor_t17_9f2a`. Primeiro, observamos uma publicação legítima e sua entrega no painel. Em seguida, ao selecionarmos o cenário de colisão de Client ID, o simulador marcou a disponibilidade como **comprometida** e exibiu a desconexão do sensor. [Simulador visual do professor](https://reginaldoarakaki.github.io/lab-Cripto-MQTT/#mqtt)

![Simulador visual do professor com a disponibilidade comprometida após uma colisão de Client ID simulada](./evidencias/07-disponibilidade-simulador.jpg)

**Interpretação da evidência.** Ao comparar as duas entradas do painel, observamos que a primeira registra a entrega de uma publicação legítima e que a segunda representa a desconexão do sensor quando o identificador em uso é reutilizado no cenário simulado. Com isso, relacionamos a regra de substituição da conexão, descrita na especificação MQTT, ao risco de interrupção da telemetria em tempo real.

No teste separado com o HiveMQ, medimos **2.403 ms** entre a desconexão voluntária e a confirmação da nova inscrição. Durante esse intervalo, o broker confirmou a publicação da mensagem de sequência 2 com `PUBACK`, enquanto o assinante registrou somente as sequências 1 e 3, recebidas antes e depois da interrupção. Assim, usamos o simulador para ilustrar a **causa** e o teste no broker para medir o **efeito sobre a entrega**, com sessão limpa e mensagens sem retenção. [Log do teste no HiveMQ](./logs/05_disponibilidade.log) · [Registro textual e linha do tempo](./evidencias/08-disponibilidade-registro.md)

---

## 4. Simulação de Ataques à Tríade CIA

Depois de verificarmos a comunicação legítima, analisamos quem conseguia ler e publicar no tópico de teste e, em seguida, avaliamos o que acontecia com a entrega das mensagens quando o assinante ficava temporariamente fora do ar.

### 4.1. Ataque à Confidencialidade

**Débora.** Para avaliar a confidencialidade, observei se uma sessão adicional conseguia ler a telemetria em texto claro por meio de uma assinatura com wildcard, nas condições de acesso ao broker usadas na prática.
- **Script reproduzível:** [`scripts/02_ataque_confidencialidade.py`](./scripts/02_ataque_confidencialidade.py)

#### Passo a Passo Reproduzível

1. Enquanto mantive meu assinante legítimo conectado e acompanhei as publicações de telemetria, usei uma sessão independente para observar quais mensagens o broker entregava a outro cliente.
   ```bash
   .venv/bin/python scripts/02_ataque_confidencialidade.py --client-id atk-sniffer-c41e9a
   ```
2. Na sessão adicional usada no experimento, observei que o wildcard abrangia o prefixo da dupla e que a telemetria chegava mesmo sem uma assinatura específica no subtópico de publicação.
3. Durante o teste, registrei que o broker aceitou a conexão sem pedir credenciais e encaminhou à sessão adicional os payloads apresentados no log.

#### Resultado Observado

Ao comparar os registros, encontrei três mensagens legíveis em JSON, com payloads de 112 a 113 bytes, recebidas pela sessão adicional. Essas três mensagens correspondem às publicações observadas na janela do teste, e os logs disponíveis do publicador e do assinante legítimo não registram aviso sobre a leitura por outro cliente.
- Registrei a conexão, a assinatura e as três mensagens no log a seguir. [Log de confidencialidade](./logs/02_confidencialidade.log)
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

Com esse resultado, identificamos que uma assinatura sem a devida restrição de acesso pode expor leituras de telemetria, identificadores de dispositivos e estados operacionais a terceiros.
- **Contramedidas:**
  - Para proteger o tráfego em trânsito, recomendamos o uso de TLS, por exemplo, com MQTTS na porta `8883` ou com WSS, conforme o transporte escolhido.
  - Como o broker continua responsável por encaminhar as mensagens, recomendamos autenticar os clientes e usar ACLs que delimitem quais identidades podem assinar cada tópico e quais filtros podem usar.
  - Além disso, recomendamos criptografia autenticada do payload, como AES-256-GCM, para preservar o sigilo da telemetria entre os remetentes e os destinatários que têm acesso à chave.

---

### 4.2. Ataque à Integridade

**Débora.** Depois de observar a exposição das mensagens, analisei a integridade para verificar se o assinante registraria uma leitura falsa publicada no mesmo tópico que as leituras legítimas.
- **Script reproduzível:** [`scripts/03_ataque_integridade.py`](./scripts/03_ataque_integridade.py)

#### Passo a Passo Reproduzível

1. Usei as leituras normais de 24,5 °C e 24,8 °C como referência e mantive o assinante ativo para acompanhar a entrega da mensagem de teste.
   ```bash
   .venv/bin/python scripts/03_ataque_integridade.py --client-id atk-injetor-7f2b5d
   ```
2. No payload de teste, mantive o identificador do sensor, mas registrei valores diferentes dos legítimos, incluindo o estado `CRITICAL_FAKE`, para que a mensagem de teste pudesse ser localizada nos logs.
   ```json
   {
     "device_id": "sensor-01",
     "temperatura_c": 99.9,
     "status": "CRITICAL_FAKE",
     "timestamp": "2026-11-26T18:41:58Z"
   }
   ```
3. Depois da publicação da mensagem de teste com QoS 1, comparei os registros de envio e de recebimento para verificar se o broker a havia encaminhado ao assinante.

#### Resultado Observado

Ao comparar os logs, verifiquei que o broker encaminhou a publicação identificada por `mid=1` e que meu assinante recebeu às `2026-11-26T18:41:59Z` o payload com 99,9 °C e status `CRITICAL_FAKE`. Como o assinante registrou a mensagem sem verificar a autenticidade da origem, identifiquei o risco de aceitar telemetria de um publicador cuja identidade não foi validada.

- Registrei a publicação no log de integridade. [Log de integridade](./logs/03_integridade.log)
  ```text
  [2026-11-26T18:41:58Z] [ATACANTE-INT] Conectado a broker.hivemq.com:1883 | client_id=atk-injetor-7f2b5d
  [2026-11-26T18:41:59Z] [ATACANTE-INT] Payload adulterado publicado em 'inteli/m8/s7/dupla-debora-mariana/telemetria' (mid=1):
      {"device_id": "sensor-01", "temperatura_c": 99.9, "status": "CRITICAL_FAKE", "timestamp": "2026-11-26T18:41:58Z"}
  ```
- No log do meu assinante, comparei a última leitura legítima com o payload de teste. [Log do assinante](./logs/01_subscriber.log)
  ```text
  [2026-11-26T18:41:55Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 24.8, "status": "OK", "seq": 2, "timestamp": "2026-11-26T18:41:55Z"}
  [2026-11-26T18:41:59Z] [MENSAGEM RECEBIDA] tópico=inteli/m8/s7/dupla-debora-mariana/telemetria | qos=1 | payload={"device_id": "sensor-01", "temperatura_c": 99.9, "status": "CRITICAL_FAKE", "timestamp": "2026-11-26T18:41:58Z"}
  ```

#### Evidência

![Ataque de Integridade](./evidencias/05-ataque-integridade.png)

#### Impacto e Contramedidas

A partir desse resultado, concluímos que uma aplicação que confie na origem de qualquer mensagem entregue pelo broker pode armazenar leituras incorretas, disparar alarmes indevidos ou agir com base em um estado que não corresponde ao dispositivo real.
- **Contramedidas:**
  - Para reduzir esse risco, recomendamos autenticar os publicadores e aplicar ACLs de escrita, de modo que apenas as identidades autorizadas possam publicar no tópico.
  - Também recomendamos que a aplicação valide a autenticidade do payload com HMAC-SHA256 ou assinatura digital e verifique um identificador de mensagem, sequência ou janela de tempo para rejeitar repetições conforme as regras do sistema.

---

### 4.3. Disponibilidade — interrupção controlada do assinante

**Mariana.** Para entender como a perda de conexão afeta a entrega de telemetria, interrompi voluntariamente a sessão do assinante de teste e comparei as mensagens publicadas antes, durante e depois da interrupção. Usei esse procedimento para medir o efeito da ausência do assinante, enquanto a seção 3 reúne nossa análise da colisão de `Client ID` segundo a especificação e a demonstração no simulador visual.

#### Procedimento

1. Para preparar a medição, conectei o publicador `pubmariana1762be5774cc` e o assinante `subvalidacao1762be5774` a `broker.hivemq.com:1883` com MQTT.js 5.16.1, usando identificadores distintos, sessão limpa e o tópico `inteli/m8/s7/dupla-debora-mariana/telemetria/disponibilidade-1762be5774cc`.
2. Depois de confirmar a primeira inscrição, publiquei uma amostra com o assinante conectado, enviei a segunda após desconectá-lo voluntariamente e, por fim, publiquei a terceira após a reconexão e a confirmação da nova inscrição. Em todos os envios, usei QoS 1 e `retain=false` para manter as mesmas condições de publicação.

#### Resultado observado

| Momento | Sequência | Confirmação do broker | Recebimento pelo assinante |
| :--- | :--- | :--- | :--- |
| Antes da desconexão | 1 | `PUBACK` às 17:33:06.726 UTC | Recebida |
| Durante a interrupção | 2 | `PUBACK` às 17:33:07.722 UTC | Ausente durante a interrupção e no período observado após a reconexão |
| Após a nova inscrição | 3 | `PUBACK` às 17:33:09.611 UTC | Recebida |

Medi **2.403 ms** entre o fim da desconexão voluntária e a confirmação da nova inscrição. Durante esse intervalo, recebi a confirmação do broker para a sequência 2, mas, como usei uma sessão limpa e a mensagem não foi retida, não encontrei essa amostra no log do assinante após a reconexão. Ao verificar o recebimento da sequência 3, confirmei a retomada da telemetria e reuni esses registros na imagem abaixo. [Log do teste de disponibilidade](./logs/05_disponibilidade.log)

![Registro da desconexão voluntária e da retomada do recebimento](./evidencias/06-disponibilidade-interrupcao.png)

#### Contramedidas

Para diminuir o risco de interrupções, recomendamos usar identificadores distintos, autenticar os clientes e vincular cada `Client ID` à identidade autorizada, de modo que o broker possa controlar quem tem permissão para usar aquele identificador.
Também recomendamos monitorar desconexões, limitar a frequência de novas conexões e prever a reconexão automática, além de avaliar sessões persistentes ou armazenamento na aplicação quando for necessário recuperar amostras após uma interrupção.
Por fim, recomendamos considerar mTLS para autenticar os dispositivos quando houver suporte do broker e aplicar limites de publicação para reduzir o risco de sobrecarga.

---

## 5. Quadro Resumo: Vulnerabilidades e Contramedidas

| Pilar CIA | Cenário | Condição que permite o cenário | Impacto | Principais Contramedidas |
| :--- | :--- | :--- | :--- | :--- |
| **Confidencialidade** | Eavesdropping via wildcard (`inteli/m8/s7/dupla-debora-mariana/#`) em texto claro | Porta `1883` sem TLS e ausência de ACL de leitura | Três mensagens em JSON legível (112–113 bytes) chegaram à sessão adicional | MQTTS (TLS `8883`), autenticação + ACLs bloqueando `#`, criptografia de payload (AES-256-GCM) |
| **Integridade** | Injeção / adulteração de payload (`99.9 °C` / `CRITICAL_FAKE`) no tópico legítimo | Broker aberto sem autenticação/ACL de escrita nem assinatura no payload | O assinante recebeu e registrou o payload de teste sem verificar a origem | Autenticação + ACL de publicação, HMAC-SHA256 / Assinatura Digital + `nonce`/`timestamp` |
| **Disponibilidade** | Interrupção controlada do assinante | Desconexão voluntária com sessão limpa e mensagens sem retenção | A publicação feita durante os 2.403 ms até a nova inscrição não chegou ao assinante | IDs distintos, autenticação vinculada ao identificador, monitoramento, reconexão e sessões persistentes conforme a necessidade |

---

## 6. Conclusão

Ao reunirmos os resultados, confirmamos primeiro que as duas leituras de validação chegaram ao assinante e, depois, observamos que um cliente adicional leu três mensagens em texto claro e que o assinante registrou um payload forjado sem verificar sua origem. Em relação à disponibilidade, verificamos na especificação que uma nova conexão aceita com o mesmo `Client ID` encerra a conexão anterior, e observamos esse efeito no simulador visual. No teste com o HiveMQ, medimos a interrupção da entrega por desconexão voluntária e observamos sua retomada após uma nova inscrição.

Com base nesses resultados, concluímos que a proteção depende de medidas complementares, porque TLS protege o tráfego em trânsito, enquanto a autenticação e as ACLs restringem o acesso aos tópicos e o vínculo entre identidade e identificador protege o uso da sessão. Para os dados transportados, recomendamos criptografia autenticada quando houver necessidade de sigilo e HMAC quando a aplicação precisar verificar a origem e a integridade do conteúdo com uma chave compartilhada. Para a continuidade da operação, recomendamos combinar limites de conexão e publicação com monitoramento e estratégias de reconexão.

---

## 7. Referências

- Lista de Brokers Públicos MQTT: https://mntolia.com/10-free-public-private-mqtt-brokers-for-testing-prototyping/
- Laboratório Interativo — Criptografia e Segurança em MQTT (Prof. Reginaldo Arakaki): https://reginaldoarakaki.github.io/lab-Cripto-MQTT/
- OASIS MQTT Version 3.1.1 / 5.0 Specification: https://mqtt.org/mqtt-specification/
- Documentação Eclipse Paho MQTT Python Client: https://eclipse.dev/paho/files/paho.mqtt.python/html/client.html
