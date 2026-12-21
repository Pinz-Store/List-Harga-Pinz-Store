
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

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error('Supabase environment variable belum lengkap.');

    return res.status(500).json({
      error: 'Konfigurasi Supabase di Vercel belum lengkap.'
    });
  }

  try {
    const url =
      SUPABASE_URL.replace(/\/+$/, '') +
      '/rest/v1/orders?select=*&order=created_at.desc&limit=100';

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        Accept: 'application/json'
      }
    });

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (!response.ok) {
      console.error('Supabase orders error:', {
        status: response.status,
        response: raw
      });

      return res.status(502).json({
        error: 'Supabase gagal mengambil pesanan.',
        supabase_status: response.status,
        detail:
          data?.message ||
          data?.error ||
          data?.hint ||
          'Supabase mengembalikan respons yang tidak valid.'
      });
    }

    if (!Array.isArray(data)) {
      console.error('Format respons orders bukan array.');

      return res.status(502).json({
        error: 'Format data pesanan dari Supabase tidak valid.'
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error('Admin orders server error:', error.message);

    return res.status(500).json({
      error: 'Kesalahan server saat menghubungi Supabase.'
    });
  }
};
