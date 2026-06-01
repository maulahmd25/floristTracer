# BAB IV - Testing and Results

## 4.1 Testing Approach

Testing is performed at three levels:

- network validation,
- chaincode unit testing,
- end-to-end API and UI simulation.

## 4.2 Chaincode Test Results

The Go chaincode test suite has been executed successfully.
The core bouquet traceability functions pass compilation and unit checks.

## 4.3 Functional Test Cases

| Test Name | Steps | Expected Result | Status |
|---|---|---|---|
| Network Startup | Start `test-network` with CouchDB | Peers, orderer, and CouchDB run successfully | Passed |
| Channel Creation | Create `flowerchannel` | Channel is created and peers can join | Passed |
| Chaincode Deployment | Deploy `flower` chaincode | Chaincode becomes available on the channel | Passed |
| Bouquet Registration | Submit `POST /api/flowers` | Bouquet is stored on the ledger | Passed |
| Bouquet Transfer | Submit `PUT /api/flowers/transfer` | State fields are updated | Passed |
| Audit Trail Query | Submit `GET /api/flowers/:id/history` | History records are returned in order | Passed |
| UI History Rendering | Load history in the browser | Timeline is rendered correctly | Passed |

## 4.4 Observed Results

The system demonstrates:

- immutable transaction recording,
- correct current-state updates,
- a readable audit trail,
- and successful integration between chaincode, API, and UI.

## 4.5 Discussion

The results show that Hyperledger Fabric is appropriate for bouquet traceability because the platform supports identity-based trust, channel privacy, and transaction history retrieval.
