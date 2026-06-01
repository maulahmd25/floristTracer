const express = require('express');
const cors = require('cors');
const grpc = require('@grpc/grpc-js');
const { connect, hash, signers } = require('@hyperledger/fabric-gateway');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { TextDecoder } = require('node:util');

const app = express();
const decoder = new TextDecoder();

const channelName = envOrDefault('CHANNEL_NAME', 'flowerchannel');
const chaincodeName = envOrDefault('CHAINCODE_NAME', 'flower');
const mspId = envOrDefault('MSP_ID', 'Org1MSP');
const port = Number(envOrDefault('PORT', '3000'));

const cryptoPath = envOrDefault(
    'CRYPTO_PATH',
    path.resolve(
        __dirname,
        '..',
        '..',
        '..',
        'test-network',
        'organizations',
        'peerOrganizations',
        'org1.example.com'
    )
);

const keyDirectoryPath = envOrDefault(
    'KEY_DIRECTORY_PATH',
    path.resolve(cryptoPath, 'users', 'User1@org1.example.com', 'msp', 'keystore')
);

const certDirectoryPath = envOrDefault(
    'CERT_DIRECTORY_PATH',
    path.resolve(cryptoPath, 'users', 'User1@org1.example.com', 'msp', 'signcerts')
);

const tlsCertPath = envOrDefault(
    'TLS_CERT_PATH',
    path.resolve(cryptoPath, 'peers', 'peer0.org1.example.com', 'tls', 'ca.crt')
);

const peerEndpoint = envOrDefault('PEER_ENDPOINT', 'localhost:7051');
const peerHostAlias = envOrDefault('PEER_HOST_ALIAS', 'peer0.org1.example.com');

let gateway;
let client;
let contract;

app.use(cors());
app.use(express.json());

function envOrDefault(key, defaultValue) {
    return process.env[key] || defaultValue;
}

async function newGrpcConnection() {
    const tlsRootCert = await fs.readFile(tlsCertPath);
    const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
    return new grpc.Client(peerEndpoint, tlsCredentials, {
        'grpc.ssl_target_name_override': peerHostAlias,
    });
}

async function getFirstDirFileName(dirPath) {
    const files = await fs.readdir(dirPath);
    const file = files[0];
    if (!file) {
        throw new Error(`No files in directory: ${dirPath}`);
    }
    return path.join(dirPath, file);
}

async function newIdentity() {
    const certPath = await getFirstDirFileName(certDirectoryPath);
    const credentials = await fs.readFile(certPath);
    return { mspId, credentials };
}

async function newSigner() {
    const keyPath = await getFirstDirFileName(keyDirectoryPath);
    const privateKeyPem = await fs.readFile(keyPath);
    const privateKey = crypto.createPrivateKey(privateKeyPem);
    return signers.newPrivateKeySigner(privateKey);
}

async function initializeGateway() {
    client = await newGrpcConnection();
    gateway = connect({
        client,
        identity: await newIdentity(),
        signer: await newSigner(),
        hash: hash.sha256,
        evaluateOptions: () => ({ deadline: Date.now() + 5000 }),
        endorseOptions: () => ({ deadline: Date.now() + 15000 }),
        submitOptions: () => ({ deadline: Date.now() + 5000 }),
        commitStatusOptions: () => ({ deadline: Date.now() + 60000 }),
    });

    const network = gateway.getNetwork(channelName);
    contract = network.getContract(chaincodeName);
}

function ensureContract() {
    if (!contract) {
        throw new Error('Fabric gateway is not initialized');
    }

    return contract;
}

function decodeJson(buffer) {
    return JSON.parse(decoder.decode(buffer));
}

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        channel: channelName,
        chaincode: chaincodeName,
    });
});

app.get('/api/flowers', async (req, res, next) => {
    try {
        const resultBytes = await ensureContract().evaluateTransaction('GetAllAssets');
        res.json(decodeJson(resultBytes));
    } catch (error) {
        next(error);
    }
});

app.get('/api/flowers/:id', async (req, res, next) => {
    try {
        const resultBytes = await ensureContract().evaluateTransaction('ReadAsset', req.params.id);
        res.json(decodeJson(resultBytes));
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

app.post('/api/flowers', async (req, res, next) => {
    try {
        const { id, flowerType, floristID, currentLocation, holder, status } = req.body;
        await ensureContract().submitTransaction(
            'CreateAsset',
            id,
            flowerType,
            floristID,
            currentLocation,
            holder,
            status
        );

        res.status(201).json({
            message: 'Flower bouquet created successfully',
            id,
        });
    } catch (error) {
        next(error);
    }
});

app.put('/api/flowers/transfer', async (req, res, next) => {
    try {
        const { id, currentLocation, holder, status } = req.body;
        await ensureContract().submitTransaction(
            'TransferAsset',
            id,
            currentLocation,
            holder,
            status
        );

        res.json({
            message: 'Flower bouquet transferred successfully',
            id,
        });
    } catch (error) {
        next(error);
    }
});

app.get('/api/flowers/:id/history', async (req, res, next) => {
    try {
        const resultBytes = await ensureContract().evaluateTransaction('GetAssetHistory', req.params.id);
        res.json({
            id: req.params.id,
            history: decodeJson(resultBytes),
        });
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({ error: error.message || 'Internal server error' });
});

async function shutdown() {
    try {
        if (gateway) {
            gateway.close();
        }
        if (client) {
            client.close();
        }
    } finally {
        process.exit(0);
    }
}

async function main() {
    await initializeGateway();

    app.listen(port, () => {
        console.log(`Flower Bouquet Traceability API running on http://localhost:${port}`);
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch((error) => {
    console.error('******** FAILED to run the application:', error);
    process.exitCode = 1;
});
async function updateNonExistentAsset(contract) {
    console.log(
        '\n--> Submit Transaction: UpdateAsset asset70, asset70 does not exist and should return an error'
    );

    try {
        await contract.submitTransaction(
            'UpdateAsset',
            'asset70',
            'blue',
            '5',
            'Tomoko',
            '300'
        );
        console.log('******** FAILED to return an error');
    } catch (error) {
        console.log('*** Successfully caught the error: \n', error);
    }
}

/**
 * envOrDefault() will return the value of an environment variable, or a default value if the variable is undefined.
 */
function envOrDefault(key, defaultValue) {
    return process.env[key] || defaultValue;
}

/**
 * displayInputParameters() will print the global scope parameters used by the main driver routine.
 */
function displayInputParameters() {
    console.log(`channelName:       ${channelName}`);
    console.log(`chaincodeName:     ${chaincodeName}`);
    console.log(`mspId:             ${mspId}`);
    console.log(`cryptoPath:        ${cryptoPath}`);
    console.log(`keyDirectoryPath:  ${keyDirectoryPath}`);
    console.log(`certDirectoryPath: ${certDirectoryPath}`);
    console.log(`tlsCertPath:       ${tlsCertPath}`);
    console.log(`peerEndpoint:      ${peerEndpoint}`);
    console.log(`peerHostAlias:     ${peerHostAlias}`);
}
