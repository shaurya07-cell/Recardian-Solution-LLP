export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const key = String(
    process.env.VITE_WEB3FORMS_ACCESS_KEY || process.env.WEB3FORMS_ACCESS_KEY || ''
  ).trim();

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ web3formsAccessKey: key });
}
