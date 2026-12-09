# Portofolio — I Nyoman Rangga Pandy Aria

Website portofolio pribadi bergaya **kartu identitas biru-kuning** yang dibangun dengan **HTML, CSS, dan JavaScript murni dalam satu file (`index.html`)** tanpa framework, terhubung ke GitHub (`PANDEV07`), SQLite WASM, dan Vercel.

- **Live Website:** https://own-proflie.vercel.app
- **GitHub:** https://github.com/PANDEV07/own-proflie

## Fitur Utama
- **Kartu Identitas Portofolio (Biru-Kuning):** Foto profil, ringkasan peran, lokasi, statistik karir, dan akses cepat ke GitHub, LinkedIn, serta CV.
- **Showcase Repositori GitHub (`@PANDEV07`):** Menampilkan repositori publik lengkap dengan tombol **Live Demo** & **Kode GitHub**, filter bahasa pemrograman, pencarian, dan sinkronisasi langsung dari GitHub API.
- **Timeline Pendidikan, Pengalaman Kerja & Organisasi:** Riwayat karir profesional, pendidikan di ITB STIKOM Bali, serta pengalaman organisasi dengan tab filter.
- **Pratinjau & Unduh CV PDF:** Menampilkan langsung `assets/I-Nyoman-Rangga-Pandy-Aria-resume.pdf` di halaman, lengkap dengan tombol unduh, layar penuh, dan fitur **Import CV Baru** (PDF/TXT/JSON).
- **Mode Terang & Gelap Persisten:** Pilihan tema tersimpan otomatis di `localStorage` dan SQLite.
- **Database SQLite (`sqlite/sqlite` via WASM):** Menyimpan profil, cache repositori GitHub, timeline, dan CV di IndexedDB browser dengan SQL Inspector serta export/import file `.sqlite`.
