# Kartu Identitas Profil Diri

Website profil diri bergaya **kartu identitas (ID Card)** dengan palet warna **biru-kuning**, ditulis dengan **HTML, CSS, dan JavaScript murni dalam satu file (`index.html`)** tanpa framework.

## Fitur Utama
- **Desain Kartu Identitas Biru-Kuning**: Responsif di HP maupun desktop.
- **Mode Terang & Gelap Persisten**: Pilihan tema disimpan di `localStorage` dan tabel `settings` SQLite sehingga tetap sama setelah reload.
- **Objek `profil` Dinamis**: Bagian yang kosong otomatis disembunyikan tanpa data karangan.
- **Timeline Pendidikan & Pengalaman**: Dilengkapi filter `Semua`, `Pendidikan`, dan `Pengalaman`.
- **Database SQLite (`sqlite/sqlite` via WASM)**: Menyimpan data profil, keahlian, timeline, proyek, kontak, dan file CV di browser (IndexedDB), lengkap dengan **SQL Inspector**, **Export `.sqlite`**, dan **Import `.sqlite`**.
- **Import CV (PDF / TXT / JSON)**: Otomatis mengekstrak data CV ke profil & timeline, sekaligus menyimpan file CV di SQLite agar bisa dilihat dan diunduh langsung.

## Cara Mengisi Data Profil
1. **Langsung di Browser (Direkomendasikan)**:
   - Klik **Import CV** untuk mengunggah CV berformat `.pdf`, `.txt`, `.md`, atau `.json`, atau
   - Klik **Edit Profil** untuk mengisi data secara manual.
   - Jika ingin menanamkan data secara permanen ke kode sumber sebelum push ke GitHub, klik **Salin Objek profil** di footer lalu tempel menggantikan `const profil = { ... };` di `index.html`.
2. **Langsung di `index.html`**:
   - Edit objek `const profil` di bagian `<script>` pada `index.html`.

## Deploy ke GitHub
Jalankan perintah berikut di folder proyek (ganti `<URL_REPO_GITHUB_ANDA>` dengan URL repositori GitHub Anda):

```bash
git remote add origin <URL_REPO_GITHUB_ANDA>
git branch -M main
git push -u origin main
```

## Deploy ke Vercel
### Cara 1 — Otomatis via GitHub (Direkomendasikan)
1. Buka [vercel.com/new](https://vercel.com/new).
2. Pilih repositori GitHub proyek ini.
3. Biarkan pengaturan default (**Framework Preset: Other**, **Build Command: kosong**, **Output Directory: `.`**).
4. Klik **Deploy**. Setiap `git push` ke `main` akan otomatis ter-deploy ke Vercel.

### Cara 2 — Via Vercel CLI
```bash
npm i -g vercel
vercel --prod
```
