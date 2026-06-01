# BAB II - Literature Review and System Design

## 2.1 Hyperledger Fabric

Hyperledger Fabric is a permissioned blockchain framework that supports modular identity management, channel-based privacy, and configurable endorsement policies. These properties make Fabric suitable for enterprise traceability systems where participants are known organizations rather than anonymous public users.

## 2.2 CouchDB World State

Fabric supports CouchDB as a state database. In this project, CouchDB is used to store the current bouquet state so the system can query the latest status efficiently, while the ledger history remains immutable for audit purposes.

## 2.3 Traceability Concept

Traceability refers to the ability to reconstruct the history of an object across its lifecycle. For bouquets, traceability includes origin, location changes, holder changes, and final delivery status.

## 2.4 System Architecture

The architecture contains four layers:

- Infrastructure layer: Fabric `test-network` with Raft orderer and CouchDB,
- Chaincode layer: Go smart contract for bouquet lifecycle,
- API layer: Node.js Express server with Fabric Gateway,
- UI layer: HTML/CSS/JavaScript dashboard.

## 2.5 Data Model

The `FlowerBouquet` asset contains:

- ID,
- FlowerType,
- FloristID,
- CurrentLocation,
- Holder,
- Status.

## 2.6 Business Process Design

The system flow is:

1. The flower farm creates a bouquet asset.
2. The bouquet is transferred to logistics or florist actors.
3. Each transfer updates the current state and is recorded in ledger history.
4. The history endpoint returns the full audit trail.

## 2.7 Deployment Constraints

All implementation steps are constrained to the Fabric samples workspace. The repository uses:

- `test-network` for network orchestration,
- `asset-transfer-basic/chaincode-go` for smart contract logic,
- `asset-transfer-basic/application-gateway-javascript` for backend integration,
- `medchain-frontend` for the simulation interface.
