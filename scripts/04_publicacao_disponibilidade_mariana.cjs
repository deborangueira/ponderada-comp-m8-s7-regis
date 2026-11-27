const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const mqtt = require('mqtt');
const { version } = require('mqtt/package.json');

const [mode] = process.argv.slice(2);
assert(['baseline', 'disponibilidade'].includes(mode), 'Modo inválido');
const suffix = randomBytes(6).toString('hex');
const broker = 'mqtt://broker.hivemq.com:1883';
const topic = 'inteli/m8/s7/dupla-debora-mariana/telemetria/' + mode + '-' + suffix;
const pubId = 'pubmariana' + suffix;
const subId = 'subvalidacao' + suffix.slice(0, 10);
const received = [];
const clients = [];

function log(message) {
    console.log('[' + new Date().toISOString() + '] ' + message);
}

async function connect(role, clientId) {
    const client = await mqtt.connectAsync(broker, {
        clientId,
        clean: true,
        protocolVersion: 4,
        connectTimeout: 10000,
        reconnectPeriod: 0,
        keepalive: 20,
    });
    clients.push(client);
    log(role + ' CONNECT aceito id=' + clientId);
    return client;
}

async function subscribe() {
    const client = await connect('SUB', subId);
    client.on('message', (messageTopic, payload, packet) => {
        if (messageTopic !== topic) return;
        const sample = JSON.parse(payload.toString());
        received.push(sample.seq);
        log('SUB RECEBIDO seq=' + sample.seq + ' qos=' + packet.qos + ' payload=' + payload.toString());
    });
    const [grant] = await client.subscribeAsync(topic, { qos: 1 });
    assert.equal(grant.qos, 1, 'Broker não concedeu QoS 1');
    log('SUB SUBACK qos=' + grant.qos);
    return client;
}

async function publish(publisher, seq, phase) {
    const payload = JSON.stringify({
        device_id: 'sensor-teste',
        temperatura_c: 24 + seq / 10,
        status: 'OK',
        seq,
        fase: phase,
        timestamp: new Date().toISOString(),
    });
    await publisher.publishAsync(topic, payload, { qos: 1, retain: false });
    log('PUB PUBACK seq=' + seq + ' fase=' + phase + ' qos=1 retain=false payload=' + payload);
}

async function expectDelivery(seq) {
    for (let attempt = 0; attempt < 40 && !received.includes(seq); attempt++) await delay(100);
    assert(received.includes(seq), 'Entrega esperada ausente para seq=' + seq);
}

async function run() {
    log('AMBIENTE MQTT.js ' + version + ' | Node.js ' + process.version + ' | Windows | MQTT 3.1.1');
    log('BROKER ' + broker + ' | TOPICO ' + topic + ' | cleanSession=true');
    const publisher = await connect('PUB', pubId);
    const subscriber = await subscribe();
    if (mode === 'baseline') {
        await publish(publisher, 1, 'validacao');
        await expectDelivery(1);
        await publish(publisher, 2, 'validacao');
        await expectDelivery(2);
        log('RESULTADO recebidas=' + JSON.stringify(received) + ' de 2 publicações');
        return;
    }

    await publish(publisher, 1, 'antes');
    await expectDelivery(1);
    await subscriber.endAsync();
    const offlineStart = performance.now();
    log('SUB DESCONEXAO voluntaria concluida; assinante fora do ar');
    await delay(500);
    await publish(publisher, 2, 'durante');
    await delay(1000);
    await subscribe();
    const offlineMs = Math.round(performance.now() - offlineStart);
    await publish(publisher, 3, 'depois');
    await expectDelivery(3);
    await delay(2000);

    assert(!received.includes(2), 'A mensagem durante a interrupção foi recebida');
    log('RESULTADO recebidas=' + JSON.stringify(received) + ' | seq=2 ausente | intervalo entre fim da desconexao e nova inscricao=' + offlineMs + ' ms');
}

run().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
}).finally(async () => {
    await Promise.all(clients.filter((client) => !client.disconnected).map((client) => client.endAsync(true)));
});