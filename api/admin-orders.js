
const auth = require('./_auth');

module.exports = async (req, res) => {
  if (!auth(req)) {
    return res.status(401).json({
      error: 'Silakan login kembali.'
    });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({
      error: 'Method tidak diizinkan.'
    });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error('Supabase environment variable belum lengkap.');

    return res.status(500).json({
      error: 'Konfigurasi Supabase di Vercel belum lengkap.'
    });
  }

  try {
    const endpoint =
      url.replace(/\/$/, '') +
      '/rest/v1/orders?select=*&order=created_at.desc&limit=100';

    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key
      }
    });

    const body = await response.text();

    if (!response.ok) {
      console.error('Supabase error:', response.status, body);

      return res.status(502).json({
        error: 'Supabase gagal mengambil pesanan.',
        detail: body,
        status: response.status
      });
    }

    return res.status(200).json(JSON.parse(body));

  } catch (error) {
    console.error('Admin orders error:', error);

    return res.status(500).json({
      error: 'Kesalahan server.',
      detail: error.message
    });
  }
};
