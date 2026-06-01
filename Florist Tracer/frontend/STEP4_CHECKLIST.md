# Flower Bouquet Traceability Blueprint for Hyperledger Fabric v2.x

## Concept Reframing

This document replaces the original medical-supply-chain context with a new enterprise blockchain use case:

**Permissioned Enterprise Blockchain Traceability for Flower Bouquet Supply Chains**

The implementation must stay inside the Hyperledger Fabric sample ecosystem, using the built-in `test-network` and the `asset-transfer-basic` sample as the technical foundation. No folders should be created outside the Fabric samples boundary.

### Architectural Intent

- Network layer: Hyperledger Fabric v2.x with 2 organizations, one Raft ordering service, and CouchDB world state.
- Smart contract layer: Go chaincode for bouquet traceability.
- Integration layer: Node.js REST API using the latest `@hyperledger/fabric-gateway` package.
- Presentation layer: Lightweight HTML/JavaScript UI for operator simulation and E2E testing.
- Report layer: Academic narrative and functional test matrix for group submission.

---

## 1. Infrastructure and DevOps

### Target Placement

Use the existing Fabric sample directories only:

- `test-network/`
- `asset-transfer-basic/`

### Step-by-Step CLI Instructions

Run the following commands from the repository root on Windows PowerShell or in a Fabric-compatible shell.

#### 1. Move into the network folder

```bash
cd test-network
```

#### 2. Bring the network up with CouchDB and create the channel

```bash
./network.sh down
./network.sh up createChannel -c flowerchannel -s couchdb
```

What this does:

- `down` removes any previous Fabric containers and ledger data.
- `up` starts the two-org test network with the default Raft ordering service.
- `createChannel` creates the channel named `flowerchannel`.
- `-s couchdb` activates CouchDB as the world-state database.

#### 3. Deploy the flower traceability chaincode

```bash
./network.sh deployCC -ccn flower -ccp ../asset-transfer-basic/chaincode-go -ccl go
```

Recommended deployment notes:

- `-ccn flower` sets the chaincode name to `flower`.
- `-ccp ../asset-transfer-basic/chaincode-go` points to the Go chaincode package.
- `-ccl go` selects the Go language.

#### 4. Optional verification commands

```bash
docker ps
peer channel list
```

### Original Configuration Files for MSP and Network Proof

The sample network keeps its original Fabric configuration files inside `test-network`.

#### Channel and orderer configuration

- `test-network/configtx/configtx.yaml`

This file defines the channel profiles, organizations, and consortium parameters used by the sample network.

#### Cryptogen-based organization definitions

- `test-network/organizations/cryptogen/crypto-config-org1.yaml`
- `test-network/organizations/cryptogen/crypto-config-org2.yaml`
- `test-network/organizations/cryptogen/crypto-config-orderer.yaml`

These are the original cryptogen templates used by `test-network` to generate MSP and TLS material.

#### Fabric CA variant

If the team uses Fabric CA instead of cryptogen, the original CA scripts are under:

- `test-network/organizations/fabric-ca/`

#### BFT sample variant

For comparison only, the BFT variant lives under:

- `test-network/bft-config/crypto-config.yaml`

This is not the baseline path for the default 2-org Raft network, but it is useful if the report needs to show that the team intentionally used the standard `test-network` architecture instead of the BFT variant.

---

## 2. Chaincode Developer - Smart Contract

### Target File Location

Create or replace this file:

- `asset-transfer-basic/chaincode-go/chaincode/smartcontract.go`

### Functional Scope

The smart contract models a flower bouquet as a traceable asset with the following fields:

- `ID`
- `FlowerType`
- `FloristID`
- `CurrentLocation`
- `Holder`
- `Status`

Accepted status values:

- `Harvested`
- `Assembled`
- `In-Transit`
- `Delivered`

### Complete Go Chaincode

```go
package chaincode

import (
	"encoding/json"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/hyperledger/fabric-contract-api-go/v2/contractapi"
)

// SmartContract provides the transaction logic for flower bouquet traceability.
type SmartContract struct {
	contractapi.Contract
}

// FlowerBouquet describes the bouquet asset tracked on the ledger.
type FlowerBouquet struct {
	ID              string `json:"ID"`
	FlowerType      string `json:"FlowerType"`
	FloristID       string `json:"FloristID"`
	CurrentLocation string `json:"CurrentLocation"`
	Holder          string `json:"Holder"`
	Status          string `json:"Status"`
}

// FlowerBouquetHistory is the chronological audit trail returned by GetAssetHistory.
type FlowerBouquetHistory struct {
	TxID      string         `json:"txId"`
	Timestamp string         `json:"timestamp"`
	IsDelete  bool           `json:"isDelete"`
	Record    *FlowerBouquet `json:"record,omitempty"`
}

var allowedStatuses = map[string]struct{}{
	"Harvested":  {},
	"Assembled":  {},
	"In-Transit": {},
	"Delivered":  {},
}

// CreateAsset registers a new flower bouquet in the world state.
func (s *SmartContract) CreateAsset(ctx contractapi.TransactionContextInterface, id, flowerType, floristID, currentLocation, holder, status string) error {
	id = strings.TrimSpace(id)
	flowerType = strings.TrimSpace(flowerType)
	floristID = strings.TrimSpace(floristID)
	currentLocation = strings.TrimSpace(currentLocation)
	holder = strings.TrimSpace(holder)
	status = strings.TrimSpace(status)

	if id == "" {
		return fmt.Errorf("id is required")
	}
	if flowerType == "" || floristID == "" || currentLocation == "" || holder == "" {
		return fmt.Errorf("flowerType, floristID, currentLocation, and holder are required")
	}
	if err := validateStatus(status); err != nil {
		return err
	}

	exists, err := s.AssetExists(ctx, id)
	if err != nil {
		return err
	}
	if exists {
		return fmt.Errorf("the flower bouquet %s already exists", id)
	}

	bouquet := FlowerBouquet{
		ID:              id,
		FlowerType:      flowerType,
		FloristID:       floristID,
		CurrentLocation: currentLocation,
		Holder:          holder,
		Status:          status,
	}

	bouquetJSON, err := json.Marshal(bouquet)
	if err != nil {
		return err
	}

	return ctx.GetStub().PutState(id, bouquetJSON)
}

// ReadAsset returns a bouquet by ID.
func (s *SmartContract) ReadAsset(ctx contractapi.TransactionContextInterface, id string) (*FlowerBouquet, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, fmt.Errorf("id is required")
	}

	bouquetJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return nil, fmt.Errorf("failed to read from world state: %v", err)
	}
	if bouquetJSON == nil {
		return nil, fmt.Errorf("the flower bouquet %s does not exist", id)
	}

	var bouquet FlowerBouquet
	if err := json.Unmarshal(bouquetJSON, &bouquet); err != nil {
		return nil, err
	}

	return &bouquet, nil
}

// TransferAsset updates location, holder, and logistics status.
func (s *SmartContract) TransferAsset(ctx contractapi.TransactionContextInterface, id, currentLocation, holder, status string) error {
	id = strings.TrimSpace(id)
	currentLocation = strings.TrimSpace(currentLocation)
	holder = strings.TrimSpace(holder)
	status = strings.TrimSpace(status)

	if id == "" {
		return fmt.Errorf("id is required")
	}
	if currentLocation == "" || holder == "" {
		return fmt.Errorf("currentLocation and holder are required")
	}
	if err := validateStatus(status); err != nil {
		return err
	}

	bouquet, err := s.ReadAsset(ctx, id)
	if err != nil {
		return err
	}

	bouquet.CurrentLocation = currentLocation
	bouquet.Holder = holder
	bouquet.Status = status

	bouquetJSON, err := json.Marshal(bouquet)
	if err != nil {
		return err
	}

	return ctx.GetStub().PutState(id, bouquetJSON)
}

// GetAssetHistory returns the full chronological audit trail for a bouquet.
func (s *SmartContract) GetAssetHistory(ctx contractapi.TransactionContextInterface, id string) ([]FlowerBouquetHistory, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, fmt.Errorf("id is required")
	}

	resultsIterator, err := ctx.GetStub().GetHistoryForKey(id)
	if err != nil {
		return nil, err
	}
	defer resultsIterator.Close()

	var history []FlowerBouquetHistory
	for resultsIterator.HasNext() {
		modification, err := resultsIterator.Next()
		if err != nil {
			return nil, err
		}

		entry := FlowerBouquetHistory{
			TxID:      modification.TxId,
			IsDelete:  modification.IsDelete,
			Timestamp: formatTimestamp(modification.Timestamp),
		}

		if !modification.IsDelete && len(modification.Value) > 0 {
			var bouquet FlowerBouquet
			if err := json.Unmarshal(modification.Value, &bouquet); err != nil {
				return nil, err
			}
			entry.Record = &bouquet
		}

		history = append(history, entry)
	}

	return history, nil
}

// AssetExists checks whether a bouquet already exists in the world state.
func (s *SmartContract) AssetExists(ctx contractapi.TransactionContextInterface, id string) (bool, error) {
	bouquetJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return false, fmt.Errorf("failed to read from world state: %v", err)
	}

	return bouquetJSON != nil, nil
}

func validateStatus(status string) error {
	if status == "" {
		return fmt.Errorf("status is required")
	}
	if _, ok := allowedStatuses[status]; !ok {
		return fmt.Errorf("invalid status %q. allowed values are Harvested, Assembled, In-Transit, Delivered", status)
	}
	return nil
}

func formatTimestamp(ts interface{ AsTime() time.Time }) string {
	if ts == nil {
		return ""
	}
	return ts.AsTime().UTC().Format(time.RFC3339)
}

func main() {
	chaincode, err := contractapi.NewChaincode(&SmartContract{})
	if err != nil {
		log.Panicf("error creating flower bouquet chaincode: %v", err)
	}

	if err := chaincode.Start(); err != nil {
		log.Panicf("error starting flower bouquet chaincode: %v", err)
	}
}
```

### Deployment Command from `test-network`

```bash
cd test-network
./network.sh deployCC -ccn flower -ccp ../asset-transfer-basic/chaincode-go -ccl go
```

### Academic Rationale

This smart contract models a bouquet as a traceable logistics object rather than a generic product. The state transition is intentionally narrow and auditable:

- `Harvested` represents the origin of the bouquet materials.
- `Assembled` represents florist processing.
- `In-Transit` represents shipment movement.
- `Delivered` closes the logistics cycle.

The audit trail is retrieved through Fabric history queries, while CouchDB supports world-state queries and rich indexing for the current bouquet state.

---

## 3. Backend Developer - SDK Integration

### Target File Location

Create the following folder and file inside `asset-transfer-basic`:

- `asset-transfer-basic/application-gateway/src/app.js`

### Required Runtime Dependencies

```bash
npm install express cors @grpc/grpc-js @hyperledger/fabric-gateway
```

### Complete Node.js REST API Server

```javascript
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

app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 3000);
const CHANNEL_NAME = process.env.CHANNEL_NAME || 'flowerchannel';
const CHAINCODE_NAME = process.env.CHAINCODE_NAME || 'flower';
const MSP_ID = process.env.MSP_ID || 'Org1MSP';
const PEER_ENDPOINT = process.env.PEER_ENDPOINT || 'localhost:7051';
const PEER_HOST_ALIAS = process.env.PEER_HOST_ALIAS || 'peer0.org1.example.com';

const cryptoPath = process.env.CRYPTO_PATH || path.resolve(__dirname, '..', '..', '..', 'test-network', 'organizations', 'peerOrganizations', 'org1.example.com');
const keyDirectoryPath = process.env.KEY_DIRECTORY_PATH || path.resolve(cryptoPath, 'users', 'User1@org1.example.com', 'msp', 'keystore');
const certDirectoryPath = process.env.CERT_DIRECTORY_PATH || path.resolve(cryptoPath, 'users', 'User1@org1.example.com', 'msp', 'signcerts');
const tlsCertPath = process.env.TLS_CERT_PATH || path.resolve(cryptoPath, 'peers', 'peer0.org1.example.com', 'tls', 'ca.crt');

let gateway;
let client;
let contract;

async function getFirstFile(dirPath) {
  const files = await fs.readdir(dirPath);
  const fileName = files[0];
  if (!fileName) {
    throw new Error(`No files found in directory: ${dirPath}`);
  }
  return path.join(dirPath, fileName);
}

async function newGrpcConnection() {
  const tlsRootCert = await fs.readFile(tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
  return new grpc.Client(PEER_ENDPOINT, tlsCredentials, {
    'grpc.ssl_target_name_override': PEER_HOST_ALIAS,
  });
}

async function newIdentity() {
  const certPath = await getFirstFile(certDirectoryPath);
  const credentials = await fs.readFile(certPath);
  return { mspId: MSP_ID, credentials };
}

async function newSigner() {
  const keyPath = await getFirstFile(keyDirectoryPath);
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

  const network = gateway.getNetwork(CHANNEL_NAME);
  contract = network.getContract(CHAINCODE_NAME);
}

function ensureContract() {
  if (!contract) {
    throw new Error('Fabric gateway is not initialized');
  }
  return contract;
}

app.get('/api/health', async (req, res) => {
  try {
    ensureContract();
    res.json({ status: 'ok', channel: CHANNEL_NAME, chaincode: CHAINCODE_NAME });
  } catch (error) {
    res.status(503).json({ status: 'error', message: error.message });
  }
});

app.post('/api/flowers', async (req, res) => {
  try {
    const { id, flowerType, floristID, currentLocation, holder, status } = req.body;
    await ensureContract().submitTransaction('CreateAsset', id, flowerType, floristID, currentLocation, holder, status);
    res.status(201).json({ message: 'Flower bouquet created successfully', id });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/flowers/transfer', async (req, res) => {
  try {
    const { id, currentLocation, holder, status } = req.body;
    await ensureContract().submitTransaction('TransferAsset', id, currentLocation, holder, status);
    res.json({ message: 'Flower bouquet transferred successfully', id });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/flowers/:id/history', async (req, res) => {
  try {
    const historyBytes = await ensureContract().evaluateTransaction('GetAssetHistory', req.params.id);
    const history = JSON.parse(decoder.decode(historyBytes));
    res.json({ id: req.params.id, history });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function start() {
  await initializeGateway();
  app.listen(PORT, () => {
    console.log(`Flower Bouquet Traceability API listening on http://localhost:${PORT}`);
  });
}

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

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((error) => {
  console.error('Failed to start the API server:', error);
  process.exit(1);
});
```

### REST API Contract

#### `POST /api/flowers`
Calls `CreateAsset`.

Example body:

```json
{
  "id": "BOUQUET001",
  "flowerType": "Rose",
  "floristID": "FLORIST-01",
  "currentLocation": "Farm A",
  "holder": "Collector Unit",
  "status": "Harvested"
}
```

#### `PUT /api/flowers/transfer`
Calls `TransferAsset`.

Example body:

```json
{
  "id": "BOUQUET001",
  "currentLocation": "Distribution Hub",
  "holder": "Logistics Partner",
  "status": "In-Transit"
}
```

#### `GET /api/flowers/:id/history`
Calls `GetAssetHistory` and returns the chronological trail.

### Academic Rationale

The backend acts as the trust boundary between the browser UI and the Fabric network. The gateway pattern keeps certificate handling server-side, while the REST layer provides a simple interface for operator workflows and testing.

---

## 4. Frontend and QA Tester

### Suggested Folder Location

Create a lightweight public UI under the new backend app, for example:

- `asset-transfer-basic/application-gateway/public/index.html`

### Simple HTML + JavaScript UI

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Flower Bouquet Traceability Dashboard</title>
  <style>
    :root {
      --bg: #f4efe6;
      --panel: #fffaf3;
      --ink: #1f2937;
      --muted: #6b7280;
      --accent: #7a4e2d;
      --accent-2: #4f7c59;
      --line: #e7dccb;
      --shadow: 0 18px 45px rgba(70, 47, 28, 0.12);
    }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Arial, Helvetica, sans-serif;
      color: var(--ink);
      background:
        radial-gradient(circle at top left, rgba(122, 78, 45, 0.15), transparent 28%),
        radial-gradient(circle at top right, rgba(79, 124, 89, 0.16), transparent 25%),
        linear-gradient(180deg, #f8f2e8 0%, #f4efe6 100%);
      min-height: 100vh;
    }

    .wrap {
      max-width: 1200px;
      margin: 0 auto;
      padding: 32px 20px 64px;
    }

    .hero {
      background: rgba(255, 250, 243, 0.92);
      border: 1px solid var(--line);
      border-radius: 24px;
      padding: 28px;
      box-shadow: var(--shadow);
      margin-bottom: 24px;
    }

    .hero h1 { margin: 0 0 8px; font-size: clamp(28px, 4vw, 44px); }
    .hero p { margin: 0; color: var(--muted); line-height: 1.6; }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 18px;
    }

    .card {
      background: rgba(255, 250, 243, 0.96);
      border: 1px solid var(--line);
      border-radius: 20px;
      padding: 20px;
      box-shadow: var(--shadow);
    }

    .card h2 { margin-top: 0; font-size: 20px; }
    label { display: block; margin-top: 12px; font-size: 13px; color: var(--muted); }
    input, select, button, textarea {
      width: 100%;
      margin-top: 6px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid #d6c7b4;
      font: inherit;
    }

    button {
      cursor: pointer;
      border: none;
      background: linear-gradient(135deg, var(--accent), #b06b3f);
      color: #fff;
      font-weight: 700;
      margin-top: 14px;
    }

    button.secondary {
      background: linear-gradient(135deg, var(--accent-2), #6a9b72);
    }

    .status {
      margin-top: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: #fff;
      border: 1px dashed #d2c2ad;
      color: var(--muted);
      min-height: 48px;
    }

    .timeline {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .timeline li {
      position: relative;
      padding: 14px 14px 14px 22px;
      margin-bottom: 12px;
      border-left: 3px solid var(--accent);
      background: #fff;
      border-radius: 10px;
    }

    .timeline small { color: var(--muted); display: block; margin-top: 4px; }
    pre {
      white-space: pre-wrap;
      word-break: break-word;
      background: #fff;
      padding: 14px;
      border-radius: 12px;
      border: 1px solid #ded0bf;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <section class="hero">
      <h1>Flower Bouquet Traceability Dashboard</h1>
      <p>Simulation interface for bouquet registration, logistics transfer, and chronological audit tracking through Hyperledger Fabric.</p>
    </section>

    <section class="grid">
      <div class="card">
        <h2>Register Bouquet</h2>
        <form id="createForm">
          <label>ID<input name="id" placeholder="BOUQUET001" required /></label>
          <label>Flower Type<input name="flowerType" placeholder="Rose" required /></label>
          <label>Florist ID<input name="floristID" placeholder="FLORIST-01" required /></label>
          <label>Current Location<input name="currentLocation" placeholder="Farm A" required /></label>
          <label>Holder<input name="holder" placeholder="Collector Unit" required /></label>
          <label>Status
            <select name="status">
              <option>Harvested</option>
              <option>Assembled</option>
              <option>In-Transit</option>
              <option>Delivered</option>
            </select>
          </label>
          <button type="submit">Create Asset</button>
        </form>
      </div>

      <div class="card">
        <h2>Transfer Bouquet</h2>
        <form id="transferForm">
          <label>ID<input name="id" placeholder="BOUQUET001" required /></label>
          <label>Current Location<input name="currentLocation" placeholder="Distribution Hub" required /></label>
          <label>Holder<input name="holder" placeholder="Logistics Partner" required /></label>
          <label>Status
            <select name="status">
              <option>In-Transit</option>
              <option>Delivered</option>
              <option>Assembled</option>
              <option>Harvested</option>
            </select>
          </label>
          <button class="secondary" type="submit">Transfer Asset</button>
        </form>
      </div>

      <div class="card">
        <h2>History Timeline</h2>
        <form id="historyForm">
          <label>Asset ID<input name="id" placeholder="BOUQUET001" required /></label>
          <button type="submit">Load History</button>
        </form>
        <div class="status" id="message">Waiting for input.</div>
      </div>
    </section>

    <section class="card" style="margin-top: 18px;">
      <h2>Chronological Tracking View</h2>
      <ul class="timeline" id="timeline"></ul>
      <h3>Raw Response</h3>
      <pre id="rawResponse">No data loaded yet.</pre>
    </section>
  </div>

  <script>
    const API_BASE = 'http://localhost:3000';
    const message = document.getElementById('message');
    const timeline = document.getElementById('timeline');
    const rawResponse = document.getElementById('rawResponse');

    function setMessage(text) {
      message.textContent = text;
    }

    function renderTimeline(history) {
      timeline.innerHTML = '';
      history.forEach((entry) => {
        const li = document.createElement('li');
        const record = entry.record || {};
        li.innerHTML = `
          <strong>${entry.txId}</strong>
          <small>${entry.timestamp || 'No timestamp'} | Delete: ${entry.isDelete}</small>
          <div>ID: ${record.ID || 'N/A'}</div>
          <div>Location: ${record.CurrentLocation || 'N/A'} | Holder: ${record.Holder || 'N/A'} | Status: ${record.Status || 'N/A'}</div>
        `;
        timeline.appendChild(li);
      });
    }

    document.getElementById('createForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.target);
      const payload = Object.fromEntries(form.entries());
      const response = await fetch(`${API_BASE}/api/flowers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      setMessage(response.ok ? 'Bouquet created successfully.' : `Error: ${data.error || data.message}`);
      rawResponse.textContent = JSON.stringify(data, null, 2);
    });

    document.getElementById('transferForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.target);
      const payload = Object.fromEntries(form.entries());
      const response = await fetch(`${API_BASE}/api/flowers/transfer`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      setMessage(response.ok ? 'Bouquet transferred successfully.' : `Error: ${data.error || data.message}`);
      rawResponse.textContent = JSON.stringify(data, null, 2);
    });

    document.getElementById('historyForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = new FormData(event.target);
      const id = form.get('id');
      const response = await fetch(`${API_BASE}/api/flowers/${encodeURIComponent(id)}/history`);
      const data = await response.json();
      if (!response.ok) {
        setMessage(`Error: ${data.error || 'Unable to load history'}`);
        rawResponse.textContent = JSON.stringify(data, null, 2);
        timeline.innerHTML = '';
        return;
      }
      setMessage(`Loaded history for ${id}.`);
      rawResponse.textContent = JSON.stringify(data, null, 2);
      renderTimeline(data.history || []);
    });
  </script>
</body>
</html>
```

### Functional Test Matrix for Chapter III

| Test Name | Steps | Expected Result | Status |
|---|---|---|---|
| Network Startup | Run `./network.sh up createChannel -c flowerchannel -s couchdb` | Two organizations, one Raft orderer, and CouchDB containers start successfully | To be filled |
| Channel Creation | Verify the `flowerchannel` channel exists | Peers join the channel and the channel ledger is initialized | To be filled |
| Chaincode Deployment | Run `./network.sh deployCC -ccn flower -ccp ../asset-transfer-basic/chaincode-go -ccl go` | Chaincode package is approved, committed, and available on `flowerchannel` | To be filled |
| Bouquet Registration | Submit `POST /api/flowers` with valid JSON payload | Bouquet is stored in world state with initial status | To be filled |
| Bouquet Transfer | Submit `PUT /api/flowers/transfer` | Location, holder, and status are updated on ledger | To be filled |
| Audit Trail Query | Open `GET /api/flowers/:id/history` | Full chronological history is returned in JSON | To be filled |
| Invalid Status Rejection | Send an unsupported status value | API returns validation error | To be filled |
| Missing Asset Lookup | Request history for a non-existent ID | API returns a not-found style error response | To be filled |
| UI Timeline Rendering | Load history through the browser UI | Timeline cards render in chronological order | To be filled |

### Report Draft Guidance for the Group

For the written report, present the system as a permissioned traceability platform rather than a generic supply-chain dashboard. The strongest academic framing is:

- The consortium operates as a shared trust environment across organizations.
- Each bouquet is treated as a digital traceability asset with immutable lifecycle transitions.
- CouchDB is used for efficient current-state lookup, while Fabric history queries provide the audit trail.
- The REST API isolates client applications from blockchain complexity and enforces a stable service interface.
- The browser UI is a simulation layer for testing user journeys, not the trust anchor.

### Suggested Division of Writing Duties

- Member 1: network topology, channel creation, CouchDB, Raft ordering, and original Fabric sample configuration evidence.
- Member 2: smart contract design, state machine logic, and ledger history interpretation.
- Member 3: REST API gateway, SDK integration, request validation, and service security.
- Member 4: UI simulation, testing matrix, and end-to-end execution results.

---

## 5. Final Deliverable Positioning

### Primary Source of Truth

The blueprint above should be used as the conceptual replacement for the original medical-supply-chain storyline. The recommended implementation order is:

1. Start the Fabric test network.
2. Deploy the Go chaincode.
3. Start the REST API server.
4. Open the HTML UI and validate the full traceability flow.

### Recommended Evidence for the Report

- Screenshot of `flowerchannel` creation.
- Screenshot of chaincode commit.
- Example API call and JSON response.
- Timeline visualization with at least three history records.
- Table of functional test results.

### Closing Statement for the Report

This project demonstrates how Hyperledger Fabric can be used as a permissioned enterprise blockchain for floral supply-chain traceability. Compared with a generic product-tracking application, this design emphasizes provenance, custody transitions, and auditability, which are the core requirements of real-world enterprise traceability systems.
