import { FlowerTraceabilityAPI } from './api.js';

const api = new FlowerTraceabilityAPI(window.location.origin.includes('http') ? 'http://localhost:3000' : 'http://localhost:3000');

const apiStatus = document.getElementById('apiStatus');
const message = document.getElementById('message');
const rawResponse = document.getElementById('rawResponse');
const timeline = document.getElementById('timeline');
const assetList = document.getElementById('assetList');
const refreshAll = document.getElementById('refreshAll');

function setMessage(text) {
  message.textContent = text;
}

function setRaw(data) {
  rawResponse.textContent = JSON.stringify(data, null, 2);
}

function renderAssetList(assets) {
  assetList.innerHTML = '';

  if (!assets || assets.length === 0) {
    assetList.innerHTML = '<div class="asset-card"><strong>No bouquets yet</strong><div class="meta">Create a bouquet asset to start the traceability flow.</div></div>';
    return;
  }

  assets.forEach((asset) => {
    const card = document.createElement('article');
    card.className = 'asset-card';
    card.innerHTML = `
      <strong>${asset.ID}</strong>
      <div class="meta">
        <div><b>Type:</b> ${asset.FlowerType}</div>
        <div><b>Florist:</b> ${asset.FloristID}</div>
        <div><b>Location:</b> ${asset.CurrentLocation}</div>
        <div><b>Holder:</b> ${asset.Holder}</div>
        <div><b>Status:</b> ${asset.Status}</div>
      </div>
    `;
    assetList.appendChild(card);
  });
}

function renderTimeline(history) {
  timeline.innerHTML = '';

  if (!history || history.length === 0) {
    timeline.innerHTML = '<li>No history records found.</li>';
    return;
  }

  history.forEach((entry) => {
    const item = document.createElement('li');
    const record = entry.record || {};
    item.innerHTML = `
      <strong>${entry.txId}</strong>
      <small>${entry.timestamp || 'No timestamp'} | Delete: ${entry.isDelete}</small>
      <div>ID: ${record.ID || 'N/A'}</div>
      <div>Type: ${record.FlowerType || 'N/A'} | Location: ${record.CurrentLocation || 'N/A'} | Holder: ${record.Holder || 'N/A'} | Status: ${record.Status || 'N/A'}</div>
    `;
    timeline.appendChild(item);
  });
}

async function loadHealth() {
  try {
    const data = await api.health();
    apiStatus.textContent = `${data.status} (${data.channel}/${data.chaincode})`;
  } catch (error) {
    apiStatus.textContent = 'offline';
    setMessage(error.message);
  }
}

async function loadAllBouquets() {
  try {
    const bouquets = await api.listFlowers();
    renderAssetList(bouquets);
  } catch (error) {
    setMessage(error.message);
  }
}

document.getElementById('createForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());

  try {
    const data = await api.createFlower(payload);
    setMessage(data.message);
    setRaw(data);
    await loadAllBouquets();
  } catch (error) {
    setMessage(error.message);
  }
});

document.getElementById('transferForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());

  try {
    const data = await api.transferFlower(payload);
    setMessage(data.message);
    setRaw(data);
    await loadAllBouquets();
  } catch (error) {
    setMessage(error.message);
  }
});

document.getElementById('historyForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const id = form.get('id');

  try {
    const data = await api.getFlowerHistory(id);
    setMessage(`Loaded history for ${id}`);
    setRaw(data);
    renderTimeline(data.history);
  } catch (error) {
    setMessage(error.message);
    renderTimeline([]);
  }
});

refreshAll.addEventListener('click', async () => {
  await loadAllBouquets();
  setMessage('Bouquet list refreshed.');
});

await loadHealth();
await loadAllBouquets();
