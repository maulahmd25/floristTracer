# Flower Bouquet Traceability System

A permissioned enterprise blockchain traceability solution built on **Hyperledger Fabric v2.x**.
This repository has been reframed from the original medical-supply-chain theme into a complete **Flower Bouquet Traceability System** that tracks bouquet provenance from origin to delivery.

## Abstract

This project demonstrates how Hyperledger Fabric can be applied to a real-world enterprise traceability scenario: tracking flower bouquets across multiple organizations in a permissioned consortium. The system records bouquet creation, logistics transfers, and full history auditing on-chain while using a REST API and a lightweight browser UI as access layers.

The implementation is intentionally constrained to the built-in Fabric samples ecosystem, especially `test-network` and `asset-transfer-basic`, so the solution remains reproducible, academically defensible, and aligned with Hyperledger Fabric best practices.

## Problem Statement

Flower bouquets move through several custody stages before reaching the final customer. In a conventional centralized database, records can be edited without a clear chain of custody. This project addresses the need for:

- Immutable lifecycle recording
- Provenance and custody tracking
- Multi-organization trust without a single controlling party
- Audit-ready transaction history
- Simple operator-facing tools for registration and logistics transfer

## Project Goal

The goal is to build a **permissioned enterprise blockchain traceability system** for flower bouquet logistics using Hyperledger Fabric. The solution must:

- Run entirely inside the Fabric samples workspace
- Use the default `test-network` architecture
- Use CouchDB as world-state storage
- Deploy Go chaincode named `flower`
- Expose a REST API based on `@hyperledger/fabric-gateway`
- Provide a browser UI for simulation and testing
- Produce a report-ready structure for academic submission

## Scope and Boundaries

### In Scope

- Bouquet registration on the ledger
- Bouquet transfer between logistics actors
- Bouquet audit trail retrieval
- Two-organization Fabric network
- CouchDB world state
- REST API integration
- Simple browser UI for testing
- Functional test scenarios for report inclusion

### Out of Scope

- Public blockchain deployment
- Token economics or crypto-assets
- Off-chain ERP integration
- Mobile application development
- AI/analytics modules
- Production hardening beyond the academic scope

## Architecture Overview

### Layered Architecture

```mermaid
flowchart TB
    UI[Frontend UI\nHTML + JavaScript] --> API[REST API\nExpress + Fabric Gateway]
    API --> CHAINCODE[Go Chaincode\nflower]
    CHAINCODE --> FABRIC[Hyperledger Fabric Network]
    FABRIC --> COUCH[CouchDB World State]
    FABRIC --> LEDGER[Immutable Ledger + History]
```

### Logical Stack

- **Presentation Layer**: HTML/CSS/JavaScript dashboard for bouquet operations
- **Application Layer**: Express REST API using the Fabric Gateway SDK
- **Business Layer**: Go chaincode implementing bouquet traceability rules
- **Network Layer**: Hyperledger Fabric test network with two organizations and Raft orderer
- **Storage Layer**: CouchDB for queryable world state plus Fabric ledger history

## Network Design

The system uses the Fabric `test-network` pattern with two organizations and a single Raft ordering service.

### Organizations

- **FlowerFarmOrg**: Represents the bouquet origin side
- **FloristOrg**: Represents the assembly and distribution side
- **OrdererOrg**: Runs the ordering service (`orderer.example.com`)

### Core Network Parameters

- **Channel name**: `flowerchannel`
- **Chaincode name**: `flower`
- **Consensus**: Raft
- **World state**: CouchDB
- **Platform**: Hyperledger Fabric v2.x

## Asset Model

The tracked asset is a flower bouquet, represented by the `FlowerBouquet` structure.

### Fields

- `ID`
- `FlowerType`
- `FloristID`
- `CurrentLocation`
- `Holder`
- `Status`

### Status Lifecycle

- `Harvested`
- `Assembled`
- `In-Transit`
- `Delivered`

These statuses represent the bouquet lifecycle from origin to final delivery.

## Smart Contract Design

The Go chaincode in `asset-transfer-basic/chaincode-go/chaincode/smartcontract.go` implements the traceability business rules.

### Supported Transactions

- `CreateAsset` - Register a new bouquet asset
- `TransferAsset` - Update location, holder, and logistics status
- `GetAssetHistory` - Return the full audit trail for one bouquet
- `ReadAsset` - Read the current bouquet state
- `GetAllAssets` - List all bouquets currently in world state

### Design Notes

- `CreateAsset` validates required fields and prevents duplicate IDs.
- `TransferAsset` enforces status validation and updates the current state.
- `GetAssetHistory` uses Fabric's history query API to return chronological modification records.
- `GetAllAssets` works with CouchDB-backed world state for current inventory views.

## REST API Design

The backend service is implemented in Node.js with Express and `@hyperledger/fabric-gateway`.
The API is designed as a simple trust boundary between browser clients and the Fabric network.

### Main Endpoints

- `GET /api/health` - Service and network health check
- `GET /api/flowers` - List all bouquets
- `GET /api/flowers/:id` - Read bouquet by ID
- `POST /api/flowers` - Create bouquet
- `PUT /api/flowers/transfer` - Transfer bouquet
- `GET /api/flowers/:id/history` - Get bouquet audit history

### Example Create Payload

```json
{
  "id": "BOUQUET001",
  "flowerType": "Rose",
  "floristID": "FLORIST-01",
  "currentLocation": "Flower Farm A",
  "holder": "Collector Unit",
  "status": "Harvested"
}
```

### Example Transfer Payload

```json
{
  "id": "BOUQUET001",
  "currentLocation": "Distribution Hub",
  "holder": "Logistics Partner",
  "status": "In-Transit"
}
```

## Frontend Design

The browser UI in `medchain-frontend` has been reframed into a bouquet traceability dashboard.
It provides a simple but complete operator workflow simulation.

### UI Capabilities

- Bouquet registration form
- Bouquet transfer form
- History timeline viewer
- Raw JSON response panel
- API health display
- Asset inventory cards

### Visual Direction

The UI uses a warm floral palette, soft shadows, and a timeline layout so the interface visually matches the bouquet provenance theme.

## Repository Structure

```text
fabric-medchainnn-main/
├── README.md
├── test-network/
│   ├── configtx/
│   ├── organizations/
│   ├── scripts/
│   └── bft-config/
├── asset-transfer-basic/
│   ├── chaincode-go/
│   │   └── chaincode/
│   │       ├── smartcontract.go
│   │       └── smartcontract_test.go
│   └── application-gateway-javascript/
│       └── src/
│           └── app.js
└── medchain-frontend/
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        ├── api.js
        └── app.js
```

## Key File Locations

### Network and Fabric Configuration

- `test-network/configtx/configtx.yaml`
- `test-network/organizations/cryptogen/crypto-config-org1.yaml`
- `test-network/organizations/cryptogen/crypto-config-org2.yaml`
- `test-network/organizations/cryptogen/crypto-config-orderer.yaml`
- `test-network/bft-config/configtx.yaml`
- `test-network/bft-config/crypto-config.yaml`
- `test-network/bft-config/docker-compose-net.yaml`

### Smart Contract

- `asset-transfer-basic/chaincode-go/chaincode/smartcontract.go`
- `asset-transfer-basic/chaincode-go/chaincode/smartcontract_test.go`

### REST API

- `asset-transfer-basic/application-gateway-javascript/src/app.js`
- `asset-transfer-basic/application-gateway-javascript/package.json`

### Frontend

- `medchain-frontend/index.html`
- `medchain-frontend/css/style.css`
- `medchain-frontend/js/api.js`
- `medchain-frontend/js/app.js`

## Implementation Workflow

### 1. Start the Fabric Network

```bash
cd test-network
./network.sh down
./network.sh up createChannel -c flowerchannel -s couchdb
```

### 2. Deploy the Chaincode

```bash
./network.sh deployCC -ccn flower -ccp ../asset-transfer-basic/chaincode-go -ccl go
```

### 3. Start the REST API

```bash
cd asset-transfer-basic/application-gateway-javascript
npm install
npm start
```

### 4. Open the Frontend

Open `medchain-frontend/index.html` in a browser or use Live Server.

## Fabric Configuration Notes

The project keeps the Fabric-supplied configuration inside the sample ecosystem and does not create folders outside `fabric-samples`.
The BFT configuration sources now use flower traceability naming, and generated artifacts can be rebuilt from those sources as needed.

## Audit and Traceability Properties

This system demonstrates three core enterprise blockchain properties:

- **Immutability**: Once a bouquet event is committed, it becomes part of the ledger history.
- **Traceability**: Every custody or logistics update is recorded with a transaction ID and timestamp.
- **Trust partitioning**: No single organization controls the full record; validation occurs through Fabric consensus and endorsement.

## Testing Strategy

### Functional Tests

- Network bootstrap
- Channel creation
- Chaincode deployment
- Bouquet registration
- Bouquet transfer
- History retrieval
- UI timeline rendering
- Validation of unsupported status values

### Example Test Cases

| Test Name | Steps | Expected Result |
|---|---|---|
| Network Startup | Run the Fabric network with CouchDB | Peers, orderer, and CouchDB start successfully |
| Channel Creation | Create `flowerchannel` | Channel is created and peers can join |
| Bouquet Registration | Submit `POST /api/flowers` | Bouquet is created on the ledger |
| Bouquet Transfer | Submit `PUT /api/flowers/transfer` | Location, holder, and status are updated |
| History Query | Call `GET /api/flowers/:id/history` | Chronological audit trail is returned |

## Report Writing Guide

### Recommended Chapter Flow

1. **Introduction**: Explain the problem of bouquet provenance and the need for traceability.
2. **System Design**: Describe the layered architecture and network topology.
3. **Implementation**: Explain the chaincode, API, and frontend components.
4. **Testing and Results**: Summarize test cases and observed outputs.
5. **Conclusion**: State why permissioned blockchain fits enterprise traceability.

### Suggested Division by Team Member

- **Member 1**: Infrastructure, DevOps, network bootstrap, channel creation, and config evidence.
- **Member 2**: Chaincode design, smart contract logic, and audit history.
- **Member 3**: REST API integration, Fabric Gateway setup, and backend testing.
- **Member 4**: Frontend simulation, UI testing, and end-to-end demonstration.

## Academic Narrative

This project is appropriate for a platform-based development course because it demonstrates:

- enterprise blockchain modeling,
- decentralized trust coordination,
- stateful application design,
- operational traceability,
- and end-to-end integration across infrastructure, chaincode, backend, and frontend.

The bouquet traceability use case is deliberately chosen because it is easy to explain academically while still covering the essential Fabric concepts: identities, MSP, endorsement, channels, world state, and immutable history.

## Build and Validation Status

- Go chaincode tests: passing
- REST API source: updated for `flowerchannel` and `flower`
- Frontend UI: updated to bouquet traceability branding
- BFT config sources: updated and cleaned from old artifacts

## Notes

- All generated artifacts can be recreated from the updated `bft-config` source files.
- The repository now uses flower traceability terminology consistently.
- If the network is regenerated, the old medical-supply-chain naming should not reappear unless an outdated artifact is restored manually.

## License

This repository follows the existing project license. The rewritten documentation is intended for academic use within the Hyperledger Fabric samples ecosystem.
