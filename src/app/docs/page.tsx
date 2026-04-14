import React from 'react';
import Link from 'next/link';

const DocsPage: React.FC = () => {
  return (
    <div className="page-shell docs-shell">
      <section className="hero-card reveal-up docs-hero">
        <div>
          <p className="eyebrow">Public REST API</p>
          <h1 className="hero-title">Modern Speedtest API</h1>
          <p className="hero-subtitle">
            Secure, versioned endpoints for external consumers. The public API supports authenticated ISP
            lookup and profile-aware network analysis with rate limiting and strict input validation.
          </p>
        </div>
        <div className="docs-pill-row">
          <span className="isp-pill">Base path: /api/v1</span>
          <span className="isp-pill">Auth: x-api-key or Bearer token</span>
          <span className="isp-pill">Rate limit: configurable per deployment</span>
        </div>
        <div className="docs-actions">
          <Link href="/" className="docs-back-link">Back to main</Link>
        </div>
      </section>

      <section className="panel reveal-up delay-1 docs-grid">
        <article className="docs-card">
          <p className="eyebrow">Authentication</p>
          <h2 className="docs-title">API key protection</h2>
          <p className="docs-copy">
            All public business endpoints require an API key. Configure one or more keys in the server
            environment through SPEEDTEST_API_KEYS.
          </p>
          <div className="docs-code-block">
            <pre>{`SPEEDTEST_API_KEYS=prod_key_1,prod_key_2
SPEEDTEST_API_RATE_LIMIT=60
SPEEDTEST_API_RATE_LIMIT_WINDOW_MS=60000`}</pre>
          </div>
        </article>

        <article className="docs-card">
          <p className="eyebrow">Security model</p>
          <h2 className="docs-title">What is enforced</h2>
          <ul className="docs-list">
            <li>Constant-time API key comparison</li>
            <li>Per-IP and per-key rate limiting</li>
            <li>Strict JSON validation on POST routes</li>
            <li>No-store API responses with hardened response headers</li>
            <li>Versioned endpoints under /api/v1</li>
          </ul>
        </article>
      </section>

      <section className="panel reveal-up delay-2 docs-section">
        <div className="section-head compact">
          <div>
            <p className="eyebrow">Endpoints</p>
            <h2 className="docs-title">Available routes</h2>
          </div>
        </div>

        <div className="docs-endpoint-list">
          <article className="docs-endpoint-card">
            <div className="docs-endpoint-head">
              <span className="docs-method get">GET</span>
              <code>/api/v1/health</code>
            </div>
            <p className="docs-copy">Public health check for infrastructure verification.</p>
            <div className="docs-code-block">
              <pre>{`curl https://your-domain.com/api/v1/health`}</pre>
            </div>
          </article>

          <article className="docs-endpoint-card">
            <div className="docs-endpoint-head">
              <span className="docs-method get">GET</span>
              <code>/api/v1/network/identity</code>
            </div>
            <p className="docs-copy">Returns the detected public IP and ISP for the caller context.</p>
            <div className="docs-code-block">
              <pre>{`curl https://your-domain.com/api/v1/network/identity \
  -H "x-api-key: YOUR_API_KEY"`}</pre>
            </div>
          </article>

          <article className="docs-endpoint-card">
            <div className="docs-endpoint-head">
              <span className="docs-method post">POST</span>
              <code>/api/v1/network/analyze</code>
            </div>
            <p className="docs-copy">
              Analyzes measured metrics and returns inferred capability tier, latency quality, and
              a profile-aware health score.
            </p>
            <div className="docs-code-block">
              <pre>{`curl https://your-domain.com/api/v1/network/analyze \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "downloadSpeed": 934.42,
    "uploadSpeed": 612.11,
    "latencyMs": 12.5,
    "jitterMs": 2.1,
    "packetLossPct": 0.0,
    "qualityProfile": "gaming",
    "bestDownloadSpeed": 958.33,
    "bestUploadSpeed": 640.10,
    "isp": "Example Fiber"
  }'`}</pre>
            </div>
          </article>
        </div>
      </section>

      <section className="panel reveal-up delay-3 docs-section">
        <p className="eyebrow">Request body</p>
        <h2 className="docs-title">POST /api/v1/network/analyze</h2>
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Required</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>downloadSpeed</td>
                <td>number</td>
                <td>Yes</td>
                <td>Measured download speed in Mbps.</td>
              </tr>
              <tr>
                <td>uploadSpeed</td>
                <td>number</td>
                <td>Yes</td>
                <td>Measured upload speed in Mbps.</td>
              </tr>
              <tr>
                <td>bestDownloadSpeed</td>
                <td>number</td>
                <td>No</td>
                <td>Best historical download speed in Mbps.</td>
              </tr>
              <tr>
                <td>bestUploadSpeed</td>
                <td>number</td>
                <td>No</td>
                <td>Best historical upload speed in Mbps.</td>
              </tr>
              <tr>
                <td>latencyMs</td>
                <td>number</td>
                <td>No</td>
                <td>Measured latency in milliseconds.</td>
              </tr>
              <tr>
                <td>jitterMs</td>
                <td>number</td>
                <td>No</td>
                <td>Measured jitter in milliseconds.</td>
              </tr>
              <tr>
                <td>packetLossPct</td>
                <td>number</td>
                <td>No</td>
                <td>Estimated packet loss percentage (0-100).</td>
              </tr>
              <tr>
                <td>qualityProfile</td>
                <td>string</td>
                <td>No</td>
                <td>One of: general, gaming, video-calls, streaming, remote-work. Default: general.</td>
              </tr>
              <tr>
                <td>isp</td>
                <td>string</td>
                <td>No</td>
                <td>Optional ISP name supplied by the caller.</td>
              </tr>
              <tr>
                <td>timestamp</td>
                <td>string</td>
                <td>No</td>
                <td>Optional ISO timestamp associated with the measurement.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel reveal-up docs-section">
        <p className="eyebrow">Example response</p>
        <h2 className="docs-title">Successful analysis payload</h2>
        <div className="docs-code-block">
          <pre>{`{
  "data": {
    "input": {
      "downloadSpeed": 934.42,
      "uploadSpeed": 612.11,
      "latencyMs": 12.5,
      "jitterMs": 2.1,
      "packetLossPct": 0,
      "qualityProfile": "gaming",
      "bestDownloadSpeed": 958.33,
      "bestUploadSpeed": 640.1,
      "isp": "Example Fiber",
      "timestamp": null
    },
    "analysis": {
      "observedPeakMbps": 958.33,
      "thresholdMbps": 900,
      "scaleMaxMbps": 10000,
      "tier": "gigabit",
      "supportsGigabit": true,
      "isNearGigabit": false,
      "latencyQuality": "good",
      "health": {
        "score": 96.4,
        "grade": "A",
        "profile": "gaming",
        "latencyQuality": "good",
        "breakdown": {
          "speed": 100,
          "latency": 95.8,
          "jitter": 100,
          "packetLoss": 100
        }
      }
    }
  },
  "meta": {
    "scope": "network-analyze",
    "evaluatedAt": "2026-04-14T00:00:00.000Z"
  }
}`}</pre>
        </div>
      </section>
    </div>
  );
};

export default DocsPage;