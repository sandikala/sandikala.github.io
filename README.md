# sensing.web.id — Profil Profesional Dr. Mindit Eriyadi

Landing page profil profesional resmi **Dr. Mindit Eriyadi** (Doktor STEI ITB & Assistant Professor di Universitas Telkom), dirancang statis tanpa biaya server (**100% gratis di GitHub Pages** akun `sandikala`) dengan custom domain **`sensing.web.id`**.

## Fitur Utama
- **Bright Scientific Studio Aesthetic** (terinspirasi arsitektur visual modern peneliti seperti `corygarms.com` dalam tone siang yang cerah, bersih, dan segar) + **Dwibahasa (ID / EN)**.
- **Full-Bleed Interactive 3D Smart Sensing Point-Cloud Hero**: kanvas 3D yang bisa di-drag orbit 360°, lengkap dengan HUD **3D View ON/PAUSED**, **Scientific Colormap Palette** (Emerald-Cyan, Turbo, Azure-Indigo, Amber-Teal), **Size (Fine/Medium/Bold)**, 4 model 3D (**CitySensing**, **Vehicular**, **HE-SMPC**, **Smart Light**), serta kartu identitas mengambang yang bisa di-**Minimize / Show Info**.
- **Research Highlights + USSenaaS 4-Layer Architecture Explorer** interaktif dengan tautan DOI asli.
- **Katalog Publikasi, Dataset & HKI** lengkap dengan filter kategori, pencarian instan, serta **Modal Sitasi (IEEE & BibTeX)** sekali salin.
- **2-Tier Portfolio Grid**: *Core Science & Systems* dengan diagram ilmiah vektor + *Open Lab & Course Portals* (`@sandikala` GitHub Pages).
- **Verifikasi Metrik Live OpenAlex** (`A5053944724`), **Command Palette (`Ctrl+K` / `⌘K`)**, **Smart Inquiry Composer (`mailto:`)**, **Print-Ready CV**, serta SEO & JSON-LD `Person`.

---

## Panduan Deploy Gratis di GitHub Pages (`sandikala`) + Domain `sensing.web.id`

### 1. Buat Repositori Publik `sandikala.github.io`
Masuk ke akun GitHub **`sandikala`**, lalu buat repositori **Public** baru dengan nama persis:
```text
sandikala.github.io
```
> **Keunggulan memakai User Site (`sandikala.github.io`)**: Semua repositori GitHub Pages Anda lainnya (`simulasi_komputer`, `basisdata`, `sisjarkom`, `sjktrm`, `meylab-ux`) otomatis akan terakses di bawah domain yang sama, misalnya `https://sensing.web.id/simulasi_komputer`!

### 2. Push Kode ke GitHub
Jalankan perintah berikut dari dalam folder `sensing-web-id`:
```bash
git init -b main
git add .
git commit -m "Launch professional profile landing page for sensing.web.id"
git remote add origin https://github.com/sandikala/sandikala.github.io.git
git push -u origin main
```

### 3. Aktifkan GitHub Pages (Gratis)
1. Buka repositori `https://github.com/sandikala/sandikala.github.io` → **Settings** → **Pages**.
2. Pada bagian **Build and deployment**:
   - Pilih **Source**: **GitHub Actions** (akan otomatis memakai `.github/workflows/deploy.yml`), **ATAU**
   - Pilih **Deploy from a branch** → Branch `main`, folder `/ (root)` → **Save**.
3. Pada bagian **Custom domain**, pastikan terisi `sensing.web.id` (otomatis terbaca dari file `CNAME`).

### 4. Konfigurasi DNS `sensing.web.id` di Registrar Domain
Masuk ke panel DNS registrar domain `.web.id` Anda (misalnya Rumahweb, Niagahoster, Cloudflare, Pandi, dsb.) dan tambahkan record berikut:

#### Record `A` (Apex domain `sensing.web.id` → GitHub Pages)
| Type | Name / Host | Value / IP Address | TTL |
|------|-------------|--------------------|-----|
| `A`  | `@`         | `185.199.108.153`  | Auto / 3600 |
| `A`  | `@`         | `185.199.109.153`  | Auto / 3600 |
| `A`  | `@`         | `185.199.110.153`  | Auto / 3600 |
| `A`  | `@`         | `185.199.111.153`  | Auto / 3600 |

#### Record `AAAA` (Opsional IPv6 GitHub Pages)
| Type   | Name / Host | Value |
|--------|-------------|-------|
| `AAAA` | `@`         | `2606:50c0:8000::153` |
| `AAAA` | `@`         | `2606:50c0:8001::153` |
| `AAAA` | `@`         | `2606:50c0:8002::153` |
| `AAAA` | `@`         | `2606:50c0:8003::153` |

#### Record `CNAME` (Subdomain `www.sensing.web.id`)
| Type    | Name / Host | Target / Value        |
|---------|-------------|-----------------------|
| `CNAME` | `www`       | `sandikala.github.io` |

> **Catatan jika memakai Cloudflare DNS:** Set status proxy ke **DNS Only (awan abu-abu)** terlebih dahulu sampai GitHub menerbitkan sertifikat SSL HTTPS-nya.

### 5. Aktifkan HTTPS Gratis
Setelah propagasi DNS selesai (biasanya 5–30 menit), kembali ke **Settings → Pages** di GitHub, pastikan status *DNS check successful*, lalu centang **Enforce HTTPS**.

---

## Cara Memperbarui Konten
- **Foto Profil**: Foto potret studio sudah terpasang di `assets/img/profile.jpg`. Untuk menggantinya kapan saja, cukup timpa file tersebut dengan foto baru Anda.
- **Publikasi, HKI, Proyek, atau Timeline**: Edit file `assets/js/data.js` — seluruh data tersentralisasi di satu file tanpa perlu proses build!
- **Pratinjau Lokal**:
  ```bash
  python3 -m http.server 8080
  ```
  Lalu buka `http://localhost:8080`.
