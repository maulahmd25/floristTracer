# BAB III - Implementation

## 3.1 Network Setup

The Fabric network is started from `test-network` using the following flow:

```bash
cd test-network
./network.sh down
./network.sh up createChannel -c flowerchannel -s couchdb
./network.sh deployCC -ccn flower -ccp ../asset-transfer-basic/chaincode-go -ccl go
```

## 3.2 Chaincode Implementation

The smart contract is implemented in `asset-transfer-basic/chaincode-go/chaincode/smartcontract.go`.

### Main Transactions

- `CreateAsset` registers a bouquet,
- `TransferAsset` updates location, holder, and status,
- `GetAssetHistory` returns a chronological audit trail,
- `ReadAsset` retrieves the current state,
- `GetAllAssets` lists all current bouquets.

### Validation Rules

- Asset IDs must be unique,
- Required fields cannot be empty,
- Status must be one of the allowed lifecycle values,
- History queries must return transaction order from oldest to newest.

## 3.3 REST API Implementation

The backend is implemented in Node.js with Express and Fabric Gateway.
It exposes the following endpoints:

- `GET /api/health`
- `GET /api/flowers`
- `GET /api/flowers/:id`
- `POST /api/flowers`
- `PUT /api/flowers/transfer`
- `GET /api/flowers/:id/history`

## 3.4 Frontend Implementation

The frontend is a lightweight HTML/JavaScript dashboard with:

- register bouquet form,
- transfer form,
- history timeline,
- raw JSON preview,
- API health indicator.

## 3.5 File Locations

- Chaincode: `asset-transfer-basic/chaincode-go/chaincode/smartcontract.go`
- API: `asset-transfer-basic/application-gateway-javascript/src/app.js`
- UI: `medchain-frontend/index.html`
- UI logic: `medchain-frontend/js/app.js`
- API helper: `medchain-frontend/js/api.js`

## 3.6 Implementation Result

The implementation successfully supports bouquet registration, transfer, and history retrieval in a permissioned Fabric environment.
