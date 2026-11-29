const test = require('node:test');
const assert = require('node:assert/strict');
const { createGatewayServer } = require('../src/server');

async function startTestServer(options) {
  const server = createGatewayServer(options);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('GET /api/v1/health responds ok', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.status, 'ok');
    assert.equal(json.service, 'geocareer-backend-gateway');
  } finally {
    server.close();
  }
});

test('POST /api/v1/recommendations/proxy falls back deterministically when ML service is offline', async () => {
  const { server, baseUrl } = await startTestServer({ mlServiceUrl: 'http://127.0.0.1:59999/api/v1' });
  try {
    const res = await fetch(`${baseUrl}/api/v1/recommendations/proxy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidate: { skills: ['React Native', 'JavaScript'] },
        opportunities: [
          { id: 'job-a', skills: ['Python'], distanceKm: 40 },
          { id: 'job-b', skills: ['React Native', 'JavaScript'], distanceKm: 3 },
        ],
      }),
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.source, 'gateway-fallback');
    assert.equal(json.ranked[0].id, 'job-b');
  } finally {
    server.close();
  }
});

test('POST /api/v1/notifications/dispatch validates and accepts payload', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/notifications/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'job',
        title: 'Nearby Vacancy',
        body: 'React Native role 2 km away',
        tokens: ['ExponentPushToken[demo]'],
      }),
    });
    assert.equal(res.status, 202);
    const json = await res.json();
    assert.equal(json.accepted, true);
    assert.equal(json.recipientCount, 1);
  } finally {
    server.close();
  }
});
