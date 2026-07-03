# AgroFinance — Aplikasi Keuangan Pertanian

🌾 **Sistem Keuangan Pertanian Digital** berbasis PWA (Progressive Web App) — bekerja offline, data tersimpan lokal.

## ✨ Fitur Utama

| Fitur | Keterangan |
|-------|-----------|
| 🔐 Multi-Company | Registrasi banyak perusahaan pertanian |
| 📒 Jurnal Umum | Catat transaksi debit/kredit dengan validasi |
| 📚 Buku Besar | General Ledger & Neraca Saldo |
| 📈 Laba Rugi | Income Statement otomatis |
| ⚖️ Neraca | Balance Sheet dengan aset & liabilitas |
| 📄 Export PDF | Download laporan keuangan sebagai PDF |
| 💾 Backup/Restore | Export-Import data JSON |
| 📴 Offline PWA | Bekerja tanpa internet |
| 📱 Installable | Bisa diinstall di HP & PC |

## 🚀 Cara Pakai

### 1. Hosting di GitHub Pages

1. Fork atau upload repo ini ke GitHub
2. Masuk **Settings → Pages**
3. Set source: `Deploy from a branch → main → / (root)`
4. Akses di: `https://username.github.io/agrofinance/`

### 2. Deploy ke Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

Atau langsung drag-drop folder ke [vercel.com](https://vercel.com)

### 3. Jalankan Lokal

```bash
# Python
python -m http.server 8080

# Node.js
npx serve .

# PHP
php -S localhost:8080
```

Akses: `http://localhost:8080`

## 📁 Struktur File

```
agrofinance/
├── index.html          # Entry Point SPA
├── manifest.json       # PWA Manifest
├── sw.js               # Service Worker (Offline)
├── css/
│   └── style.css       # Design System
├── js/
│   ├── app.js          # Controller & Router
│   ├── db.js           # LocalStorage Database
│   ├── auth.js         # Autentikasi
│   ├── accounts.js     # Bagan Akun
│   ├── journal.js      # Jurnal Umum
│   ├── ledger.js       # Buku Besar
│   ├── reports.js      # Laporan Keuangan
│   └── export.js       # PDF & JSON Export
└── icons/              # PWA Icons
```

## 🔄 Alur Akuntansi

```
Registrasi Perusahaan
        ↓
   Login / Masuk
        ↓
  Bagan Akun (CoA)
        ↓
   Jurnal Umum ← Input semua transaksi
        ↓
  Buku Besar ← Rekap per akun
        ↓
  Neraca Saldo ← Validasi D = K
        ↓
  Laporan Laba Rugi
        ↓
  Neraca (Balance Sheet)
        ↓
  Download PDF / Export JSON
```

## 🌾 Akun Bawaan Pertanian

- **Aset:** Kas, Bank, Piutang, Persediaan Bibit/Pupuk/Pestisida, Lahan, Mesin
- **Liabilitas:** Utang Usaha, Utang Bank, Utang Gaji
- **Ekuitas:** Modal, Prive, Laba Ditahan
- **Pendapatan:** Penjualan Hasil Panen, Sewa Lahan
- **HPP:** Biaya Bibit, Pupuk, Pestisida, Tenaga Kerja
- **Beban:** Gaji, Sewa, Listrik, BBM, Penyusutan, dll

## 🛠️ Teknologi

- HTML5, CSS3, Vanilla JavaScript
- LocalStorage (database lokal)
- Service Worker (PWA offline)
- jsPDF (generate PDF)
- Google Fonts (Inter)

## 📝 Lisensi

MIT License — bebas digunakan dan dimodifikasi.

---
*Dibuat dengan ❤️ untuk petani Indonesia*
