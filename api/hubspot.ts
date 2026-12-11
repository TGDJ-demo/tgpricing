export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const token = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
  const property = process.env.HUBSPOT_PDF_PROPERTY;
  if (!token || !property) return res.status(503).json({ error: 'HubSpot is not configured. Set HUBSPOT_PRIVATE_APP_TOKEN and HUBSPOT_PDF_PROPERTY in Vercel.' });
  const { recordId, objectType, filename, pdfBase64 } = req.body || {};
  if (!/^\d+$/.test(String(recordId || '')) || !['deals', 'contacts', 'companies', 'tickets'].includes(objectType) || typeof filename !== 'string' || typeof pdfBase64 !== 'string') return res.status(400).json({ error: 'A HubSpot record ID, object type and PDF are required.' });
  const pdf = Buffer.from(pdfBase64, 'base64');
  if (pdf.length < 100 || pdf.length > 8_000_000 || pdf.subarray(0, 4).toString() !== '%PDF') return res.status(400).json({ error: 'Invalid or oversized PDF.' });
  try {
    const form = new FormData();
    form.append('file', new Blob([pdf], { type: 'application/pdf' }), filename.replace(/[^a-z0-9._-]/gi, '_'));
    form.append('options', JSON.stringify({ access: 'PRIVATE' }));
    form.append('folderPath', '/TestGrid Quotes');
    const upload = await fetch('https://api.hubapi.com/files/v3/files', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
    const file = await upload.json();
    if (!upload.ok || !file.id) return res.status(502).json({ error: file.message || 'HubSpot PDF upload failed.' });
    const update = await fetch(`https://api.hubapi.com/crm/v3/objects/${objectType}/${recordId}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ properties: { [property]: String(file.id) } }) });
    const result = await update.json();
    if (!update.ok) return res.status(502).json({ error: result.message || 'PDF uploaded, but the HubSpot record could not be updated.', fileId: file.id });
    return res.status(200).json({ fileId: file.id, recordId });
  } catch { return res.status(502).json({ error: 'HubSpot could not be reached.' }); }
}
