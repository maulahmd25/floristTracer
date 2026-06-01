# Flower Bouquet Traceability Frontend Deployment Guide

This guide explains how to run and test the frontend for the Flower Bouquet Traceability System.

## Prerequisites

- Fabric network is running with `flowerchannel`
- Chaincode `flower` is deployed
- REST API server is running on the configured port
- A modern browser is available

## Quick Start

### Open Directly

Open `index.html` in a browser, or use VS Code Live Server for local testing.

### Development Server

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Functional Testing Checklist

### Dashboard Loading

- Statistics cards render correctly
- Navigation or section links work
- API health indicator shows the backend status

### Bouquet Registration

- Open the register form
- Fill in bouquet ID, flower type, florist ID, location, holder, and status
- Submit the form
- Verify the bouquet is created on the ledger

### Bouquet Transfer

- Open the transfer form
- Enter bouquet ID, new location, new holder, and status
- Submit the form
- Verify the custody and logistics status change

### Bouquet History

- Enter an existing bouquet ID
- Load the history timeline
- Confirm the records appear in chronological order

## Deployment Options

### Static Hosting

You can serve the frontend from Nginx or Apache as a static site.

### Simple Node.js Server

```javascript
const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;

app.use(express.static(path.join(__dirname)));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(port, () => {
  console.log(`Flower Bouquet Traceability Frontend running on http://localhost:${port}`);
});
```

## Production Notes

- Update the API base URL before deployment
- Enable CORS only for trusted domains
- Use HTTPS in production
- Keep the chaincode name and channel name aligned with the backend

## Troubleshooting

- If history is empty, confirm the asset exists and at least one transfer was submitted.
- If the API fails, confirm the gateway certificates still point to the `test-network` crypto material.
- If CouchDB queries fail, confirm the network was started with CouchDB enabled.

## Report Evidence

- Screenshot of channel creation
- Screenshot of chaincode deployment
- Screenshot of bouquet registration
- Screenshot of history timeline rendering
