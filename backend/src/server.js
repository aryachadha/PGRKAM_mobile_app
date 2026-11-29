const http = require('node:http');

const DEFAULT_WEIGHTS = {
  skill: 0.35,
  location: 0.25,
  experience: 0.15,
  education: 0.1,
  salary: 0.08,
  category: 0.07,
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function computeGatewayBaseline(candidate = {}, opportunities = []) {
  const candSkills = new Set((candidate.skills || []).map((s) => String(s).toLowerCase()));
  return opportunities
    .map((opp) => {
      const skills = opp.skills || [];
      const matched = skills.filter((s) => candSkills.has(String(s).toLowerCase()));
      const skillScore = skills.length ? matched.length / skills.length : 0.6;
      const locScore =
        typeof opp.distanceKm === 'number'
          ? opp.distanceKm <= 5
            ? 1
            : opp.distanceKm <= 20
              ? 0.75
              : 0.4
          : 0.5;
      const totalScore = Math.round(
        (skillScore * DEFAULT_WEIGHTS.skill + locScore * DEFAULT_WEIGHTS.location + 0.35) * 100
      );
      return {
        id: opp.id,
        totalScore: Math.max(0, Math.min(100, totalScore)),
        matchedSkills: matched,
        modelVersion: 'gateway-baseline-fallback-v1',
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);
}

function createGatewayServer({ mlServiceUrl = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000/api/v1' } = {}) {
  return http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {});
      return;
    }

    const url = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && (url === '/health' || url === '/api/v1/health')) {
      sendJson(res, 200, {
        status: 'ok',
        service: 'geocareer-backend-gateway',
        mlServiceConfigured: Boolean(mlServiceUrl),
      });
      return;
    }

    if (req.method === 'POST' && url === '/api/v1/recommendations/proxy') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
        return;
      }

      if (!Array.isArray(body.opportunities)) {
        sendJson(res, 400, { error: 'opportunities array is required' });
        return;
      }

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);
        const upstream = await fetch(`${mlServiceUrl}/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (upstream.ok) {
          const data = await upstream.json();
          sendJson(res, 200, { source: 'ml-service', ...data });
          return;
        }
      } catch (_err) {
        // Fallback deterministically when ML service is offline
      }

      sendJson(res, 200, {
        source: 'gateway-fallback',
        modelVersion: 'gateway-baseline-fallback-v1',
        ranked: computeGatewayBaseline(body.candidate, body.opportunities),
      });
      return;
    }

    if (req.method === 'POST' && url === '/api/v1/notifications/dispatch') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
        return;
      }

      if (!body.title || !body.body) {
        sendJson(res, 400, { error: 'title and body are required' });
        return;
      }

      sendJson(res, 202, {
        accepted: true,
        category: body.category || 'job',
        recipientCount: Array.isArray(body.tokens) ? body.tokens.length : 1,
        mode: body.tokens?.length ? 'expo-push-queued' : 'local-audit-logged',
      });
      return;
    }

    sendJson(res, 404, { error: 'Endpoint not found' });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4000);
  const server = createGatewayServer();
  server.listen(port, () => {
    console.log(`GeoCareer AR Backend Gateway listening on port ${port}`);
  });
}

module.exports = { createGatewayServer, computeGatewayBaseline };
