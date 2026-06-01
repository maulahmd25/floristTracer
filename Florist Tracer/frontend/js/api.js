const defaultBaseUrl = 'http://localhost:3000';

export class FlowerTraceabilityAPI {
  constructor(baseUrl = defaultBaseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async request(path, options = {}) {
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });

    const rawText = await response.text();
    const data = rawText ? JSON.parse(rawText) : null;

    if (!response.ok) {
      const message = data?.error || data?.message || `Request failed with status ${response.status}`;
      throw new Error(message);
    }

    return data;
  }

  health() {
    return this.request('/api/health');
  }

  listFlowers() {
    return this.request('/api/flowers');
  }

  getFlower(id) {
    return this.request(`/api/flowers/${encodeURIComponent(id)}`);
  }

  createFlower(payload) {
    return this.request('/api/flowers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  transferFlower(payload) {
    return this.request('/api/flowers/transfer', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  getFlowerHistory(id) {
    return this.request(`/api/flowers/${encodeURIComponent(id)}/history`);
  }
}
