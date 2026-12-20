PINZ STORE — PAKET INTEGRASI VERCEL

ISI PAKET
- index.html: website utama (desain lama dipertahankan, alur order ditambah)
- admin.html: dashboard admin di /admin.html
- api/: endpoint pesanan dan dashboard admin
- package.json: metadata project

SEBELUM DEPLOY
1. Pastikan tabel public.orders sudah dibuat sesuai skema yang sebelumnya disiapkan. RLS tetap aktif dan jangan membuat policy anon untuk membaca/mengubah orders.
2. Di Vercel > Project > Settings > Environment Variables, tambahkan:
   SUPABASE_URL = https://iquausrezraaghwzlhum.supabase.co
   SUPABASE_SERVICE_ROLE_KEY = (Supabase Dashboard > Project Settings > API Keys > secret/service_role key)
   ADMIN_PIN = (buat PIN admin sendiri, jangan kirim ke chat)
   ADMIN_SESSION_SECRET = (buat teks acak panjang minimal 32 karakter)
3. SERVICE_ROLE_KEY hanya disimpan di Vercel Environment Variables. Jangan masukkan ke HTML, GitHub publik, atau kirim ke siapa pun.
4. Deploy ulang setelah Environment Variables disimpan.

CARA PAKAI
- Website: buka domain utama Vercel.
- Admin: buka https://DOMAIN-KAMU/admin.html
- Pesanan masuk ke Supabase dan dashboard admin.
- Pembeli akan mendapat dua tautan WhatsApp. Pembeli harus menekan masing-masing tautan lalu menekan tombol Kirim di WhatsApp; website tidak mengirim pesan otomatis.

CATATAN PENTING
- Untuk tahap awal, total_price disimpan 0 karena harga di katalog HTML belum menjadi katalog harga server yang tervalidasi. Admin perlu mengonfirmasi total harga secara manual sebelum pembayaran. Jangan menganggap nominal dari browser sebagai harga final.
- Endpoint saat ini menyimpan nama produk/kategori, data pelanggan, target, jumlah, dan kode pesanan. Uji dengan pesanan percobaan sebelum dipakai pelanggan.
- Lindungi PIN admin. Jika bocor, ganti ADMIN_PIN dan ADMIN_SESSION_SECRET di Vercel lalu deploy ulang.
- Paket ini tidak menyimpan atau memproses pembayaran otomatis.
