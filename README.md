# Website Pendataan LPG 3 Kg — KDKMP Grabag

Aplikasi React + Vite + Supabase untuk login petugas, pencarian pelanggan, input/edit data, ekspor CSV, dan riwayat perubahan untuk Admin.

## 1. Siapkan koneksi

1. Salin `.env.example` menjadi `.env` (atau `.env.local`).
2. Isi:
   - `VITE_SUPABASE_URL` dengan Project URL Supabase.
   - `VITE_SUPABASE_PUBLISHABLE_KEY` dengan Publishable Key.
3. Jangan pernah memasukkan `service_role` atau Secret Key ke frontend.

## 2. Jalankan lokal

```bash
npm install
npm run dev
```

## 3. Persyaratan database

Aplikasi mengharapkan tabel `public.petugas`, `public.pelanggan`, dan `public.riwayat_perubahan` sesuai SQL yang dibuat pada panduan chat. Pastikan RLS dan policy sudah aktif.

## 4. Buat akun Admin

Buat user melalui Supabase Authentication → Users. Kemudian jalankan SQL berikut dengan UID user yang benar:

```sql
INSERT INTO public.petugas (id, nama, role, aktif)
SELECT id, 'Admin KDKMP Grabag', 'admin', true
FROM auth.users
WHERE email = 'EMAIL_ADMIN_ANDA'
ON CONFLICT (id) DO UPDATE
SET nama = EXCLUDED.nama, role = 'admin', aktif = true;
```

Jangan mengarang UID dan jangan menggunakan email contoh apa adanya.

## 5. Tambahkan petugas

Buat user baru melalui Authentication → Users. Setelah itu, Admin menjalankan:

```sql
INSERT INTO public.petugas (id, nama, role, aktif)
SELECT id, 'Nama Petugas', 'petugas', true
FROM auth.users
WHERE email = 'EMAIL_PETUGAS_ANDA'
ON CONFLICT (id) DO UPDATE
SET nama = EXCLUDED.nama, role = 'petugas', aktif = true;
```

## 6. Deploy

Build dengan `npm run build`, lalu deploy folder `dist` ke layanan hosting statis seperti Vercel atau Netlify. Atur dua environment variables yang sama di dashboard hosting.

## Catatan penting

- NIK dan KK adalah data pribadi. Gunakan hanya untuk tujuan yang sah, batasi akses, dan jangan mengunggah data nyata ke chat atau repositori publik.
- CSV hasil ekspor berisi data pribadi; simpan dan bagikan secara terbatas.
- Publishable key boleh berada di frontend hanya jika RLS sudah benar. Jangan pernah memasukkan Secret Key/service_role ke frontend.
- Pada skema awal, petugas bisa mengedit semua data pelanggan dan Admin bisa menghapus. Sesuaikan policy jika ingin membatasi perubahan.
- Aplikasi ini belum menyediakan pembuatan akun dari halaman web; akun dibuat oleh Admin melalui Supabase Authentication lalu didaftarkan di tabel `petugas`.
