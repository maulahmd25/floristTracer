# Flower Bouquet Traceability Frontend

Lightweight frontend for the Flower Bouquet Traceability System built on Hyperledger Fabric v2.x.
This UI is designed to simulate operator workflows for bouquet registration, transfer, and audit history review.

## Overview

The frontend is a presentation layer for the permissioned enterprise blockchain traceability use case.
It connects to a REST API backed by Fabric Gateway and displays bouquet lifecycle data in a clean dashboard.

## Core Capabilities

- Register a new flower bouquet asset
- Transfer bouquet custody and logistics status
- Display chronological bouquet history
- Show network and API health indicators
- Support responsive desktop, tablet, and mobile layouts

## Suggested Folder Structure

```text
flower-bouquet-frontend/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── api.js
│   └── app.js
├── assets/
└── README.md
```

## API Integration

The frontend is intended to call the REST backend in `asset-transfer-basic/application-gateway/`.

### Register Bouquet

```http
POST /api/flowers
```

Example payload:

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

### Transfer Bouquet

```http
PUT /api/flowers/transfer
```

Example payload:

```json
{
  "id": "BOUQUET001",
  "currentLocation": "Distribution Hub",
  "holder": "Logistics Partner",
  "status": "In-Transit"
}
```

### Get Bouquet History

```http
GET /api/flowers/:id/history
```

## UI Modules

- Asset registration form
- Transfer form
- Timeline-based history viewer
- Raw JSON response panel

## Visual Direction

The design should use a warm floral palette, paper-like backgrounds, soft shadows, and a clear timeline layout so the interface feels appropriate for bouquet provenance tracking.

## Notes for Report Writing

- This frontend is a simulation layer, not the trust anchor.
- All authoritative state lives in the Fabric ledger.
- History is retrieved from Fabric's key modification trail.
- CouchDB stores current state for quick lookup.

## License

Use this material for academic and group-project purposes within the Fabric-samples ecosystem.
