// Publish a package update to Microsoft Edge Add-ons via the Update REST API v1.1.
// Docs: https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/using-addons-api
// The API updates an EXISTING product only; the first submission and listing
// metadata must be done in Partner Center. Credentials come from CI secrets:
// EDGE_PRODUCT_ID, EDGE_CLIENT_ID, EDGE_API_KEY. Never commit them.
import { readFile } from 'node:fs/promises';

const BASE = 'https://api.addons.microsoftedge.microsoft.com/v1.1/products';
const { EDGE_PRODUCT_ID, EDGE_CLIENT_ID, EDGE_API_KEY } = process.env;
const zipPath = process.argv[2];
const notes = process.env.EDGE_RELEASE_NOTES ?? '';
const publish = process.env.EDGE_PUBLISH !== 'false';

for (const [name, value] of Object.entries({ EDGE_PRODUCT_ID, EDGE_CLIENT_ID, EDGE_API_KEY })) {
  if (!value) throw new Error(`Missing secret: ${name}`);
}
if (!zipPath) throw new Error('Usage: node scripts/publish-edge.mjs <package.zip>');

const headers = {
  Authorization: `ApiKey ${EDGE_API_KEY}`,
  'X-ClientID': EDGE_CLIENT_ID,
};

async function poll(url, label) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const res = await fetch(url, { headers });
    const body = await res.json().catch(() => ({}));
    console.log(`${label}: ${body.status ?? res.status}`);
    if (body.status === 'Succeeded') return body;
    if (body.status === 'Failed') throw new Error(`${label} failed: ${JSON.stringify(body)}`);
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error(`${label} timed out`);
}

const zip = await readFile(zipPath);
console.log(`Uploading ${zipPath} (${zip.length} bytes) to product ${EDGE_PRODUCT_ID}...`);
const uploadRes = await fetch(`${BASE}/${EDGE_PRODUCT_ID}/submissions/draft/package`, {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/zip' },
  body: zip,
});
if (uploadRes.status !== 202) {
  throw new Error(`Upload rejected: HTTP ${uploadRes.status} ${await uploadRes.text()}`);
}
const location = uploadRes.headers.get('location');
if (!location) throw new Error('Upload accepted but no operation Location header');
const opId = location.split('/').pop();
await poll(
  `${BASE}/${EDGE_PRODUCT_ID}/submissions/draft/package/operations/${opId}`,
  'Package upload',
);

if (!publish) {
  console.log('Package uploaded to draft. EDGE_PUBLISH=false, not submitting.');
  process.exit(0);
}

const submitRes = await fetch(`${BASE}/${EDGE_PRODUCT_ID}/submissions`, {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json' },
  body: JSON.stringify({ notes }),
});
if (submitRes.status !== 202) {
  throw new Error(`Publish rejected: HTTP ${submitRes.status} ${await submitRes.text()}`);
}
const submitLocation = submitRes.headers.get('location');
const submitOp = submitLocation?.split('/').pop();
if (submitOp) {
  await poll(`${BASE}/${EDGE_PRODUCT_ID}/submissions/operations/${submitOp}`, 'Publish');
}
console.log('Submitted for certification. Microsoft review can take up to 7 business days.');
