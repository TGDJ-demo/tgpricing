import { randomUUID } from 'node:crypto';

const MAX_QUOTE_BYTES = 500_000;
const quoteKey = (id: string) => `tgpricing:quote:${id}`;

async function redisCommand(command: string[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Quote storage is not configured. Add the Upstash Redis REST URL and token in Vercel.');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error('Quote storage request failed.');
  return result.result;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, private');
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(204).end();
  }

  try {
    if (req.method === 'POST') {
      const { quote, summary } = req.body || {};
      if (!quote || typeof quote !== 'object' || typeof quote.id !== 'string' || !quote.customerInfo || !Array.isArray(quote.plans) || !summary || (summary.annualTotal !== null && typeof summary.annualTotal !== 'number') || !Array.isArray(summary.deploymentOptions) || !Array.isArray(summary.lineItems)) {
        return res.status(400).json({ error: 'Invalid quote payload. Include quote data and a calculated summary.' });
      }
      if (Number(quote.discountSettings?.rate || 0) > 20 && String(quote.discountApprovedBy || '').trim().toLowerCase() !== 'jeff fleishman') {
        return res.status(403).json({ error: 'Discounts above 20% require Jeff Fleishman approval before publishing.' });
      }
      const publishedQuote = { schemaVersion: 1, publishedAt: new Date().toISOString(), quote, summary };
      const value = JSON.stringify(publishedQuote);
      if (Buffer.byteLength(value, 'utf8') > MAX_QUOTE_BYTES) return res.status(413).json({ error: 'Quote is too large to publish.' });
      const id = randomUUID();
      await redisCommand(['SET', quoteKey(id), value, 'EX', '31536000']);
      const base = process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host;
      const pullUrl = `https://${String(base).replace(/^https?:\/\//, '')}/api/quotes?id=${encodeURIComponent(id)}`;
      return res.status(201).json({ id, pullUrl, method: 'GET' });
    }

    if (req.method === 'GET') {
      const id = typeof req.query?.id === 'string' ? req.query.id : '';
      if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'A valid quote id is required.' });
      const value = await redisCommand(['GET', quoteKey(id)]);
      if (!value) return res.status(404).json({ error: 'Published quote not found.' });
      return res.status(200).json(JSON.parse(value));
    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected API error.';
    return res.status(message.includes('not configured') ? 503 : 500).json({ error: message });
  }
}
