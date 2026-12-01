<p>Menu Login</p>
<img width="453" height="420" alt="image" src="https://github.com/user-attachments/assets/cf43dc0e-d0ef-4ba4-9ee7-a53443a4014d" />
<p>Menu Utama</p>
<img width="1356" height="579" alt="image" src="https://github.com/user-attachments/assets/03393e5b-224b-4609-b3b9-634c271af3da" />

# Nongky Caffe POS

- `database/schema.sql` – struktur MariaDB/MySQL
- `backend/` – API Node/Express (login JWT, menu, transaksi, pengeluaran, laporan, ekspor Excel)
- `frontend/` – React + Vite + Tailwind
- `frontend-lama/` – versi lama (arsip, tidak diubah)

## Setup

1. Impor database: `mysql -u root -p < database/schema.sql`
2. Backend:
   ```
   cd backend
   cp .env.example .env     # isi DB_PASSWORD dan JWT_SECRET
   npm install
   npm run create-admin     # buat akun admin
   npm start                # http://localhost:3001
   ```
3. Frontend:
   ```
   cd frontend
   cp .env.example .env     # VITE_API_URL=http://localhost:3001/api
   npm install
   npm run dev              # http://localhost:5173
   ```

Token login disimpan di memori, jadi refresh halaman meminta login ulang.
