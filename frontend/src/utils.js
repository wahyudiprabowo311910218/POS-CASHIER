export const fmt = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

// Tanggal lokal (bukan UTC) format YYYY-MM-DD
export const ymd = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const monthRange = () => {
  const d = new Date();
  return [ymd(new Date(d.getFullYear(), d.getMonth(), 1)), ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
};

export const MENU_CATEGORIES = ['All', 'Coffee', 'Non-Coffee', 'Food', 'Snack'];
export const EXPENSE_CATEGORIES = ['Belanja Bahan', 'Operasional', 'Gaji', 'Lainnya'];
export const PAY_METHODS = ['Cash', 'QRIS', 'Debit', 'Transfer'];
export const PAY_ICONS = { Cash: '💵', QRIS: '📱', Debit: '💳', Transfer: '🏦' };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function printHtml(html) {
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  iframe.onload = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => document.body.contains(iframe) && document.body.removeChild(iframe), 2000);
  };
  iframe.contentWindow.document.open();
  iframe.contentWindow.document.write(html);
  iframe.contentWindow.document.close();
}

export function printReceipt(tx) {
  const itemLines = (tx.items || [])
    .map(
      (i) => `<div style="font-size:8pt;margin-top:2px">${esc(i.name)}</div>
     <div style="display:flex;justify-content:space-between;font-size:8pt;padding-left:2mm">
       <span>${i.qty} x ${fmt(i.price)}</span><span>${fmt(i.qty * i.price)}</span></div>`
    )
    .join('');
  printHtml(`<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    @page{size:40mm auto;margin:0}*{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Arial;font-size:5pt;width:40mm;line-height:1.4;color:#000}
    .toko{font-size:10pt;font-weight:bold;text-align:center}.info{font-size:7.5pt;text-align:center}
    .dash{border-top:1px dashed #000;margin:3px 0}.lr{display:flex;justify-content:space-between;font-size:8pt;margin:1px 0}
    .total{display:flex;justify-content:space-between;font-size:9pt;font-weight:bold;margin:2px 0}
    .footer{text-align:center;font-size:8pt;font-weight:bold;margin-top:4px}
  </style></head><body>
    <div class="toko">NONGKY CAFFE</div>
    <div class="info">Jl. Kp. Pulo Kapuk No.5b</div>
    <div class="info">Mekarmukti, Cikarang Utara</div><div class="info">Telp: 082114223680</div>
    <div class="dash"></div>
    <div class="lr"><span>No: ${esc(tx.id)}</span><span>${esc(tx.date)} ${esc(tx.time || '')}</span></div>
    <div class="lr"><span>Kasir: ${esc(tx.cashier || 'Admin')}</span><span>${esc(tx.payMethod || 'Cash')}</span></div>
    <div class="dash"></div>${itemLines}<div class="dash"></div>
    ${tx.discount > 0 ? `<div class="lr"><span>Diskon</span><span>-${fmt(tx.discount)}</span></div>` : ''}
    <div class="total"><span>TOTAL</span><span>${fmt(tx.total)}</span></div>
    <div class="lr"><span>Bayar</span><span>${fmt(tx.paid)}</span></div>
    <div class="lr"><span>Kembalian</span><span>${fmt(Math.max(0, tx.change || 0))}</span></div>
    <div class="dash"></div>
    <div class="footer">Terima Kasih!<br>Selamat Belanja Kembali</div>
    <div class="info" style="margin-top:2px">*** Struk Bukti Pembayaran ***</div>
  </body></html>`);
}

export function printReport(s, txs, expenses) {
  printHtml(`<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    @page{size:A4;margin:10mm}body{font-family:Arial;font-size:11pt;line-height:1.5}
    h2{text-align:center;margin-bottom:4px}.sub{text-align:center;font-size:10pt;color:#666;margin-bottom:6px}
    table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #000;padding:5px;font-size:10pt}
    th{background:#f0e4d0}h3{margin-top:16px}.r{text-align:right}
  </style></head><body>
    <h2>NONGKY CAFFE</h2>
    <div class="sub">Laporan <b>${esc(s.from)}</b> s/d <b>${esc(s.to)}</b></div>
    <div class="sub">Penjualan <b>${fmt(s.sales)}</b> | Pengeluaran <b>${fmt(s.expenses)}</b> | Laba Kotor <b>${fmt(s.profit)}</b></div>
    <h3>Penjualan (${txs.length} transaksi)</h3>
    <table><thead><tr><th>ID</th><th>Waktu</th><th>Item</th><th>Metode</th><th>Total</th></tr></thead><tbody>
    ${txs.map((t) => `<tr><td>${esc(t.id)}</td><td>${esc(t.date)} ${esc(t.time)}</td><td>${t.items.map((i) => `${esc(i.name)}(${i.qty})`).join(', ')}</td><td>${esc(t.payMethod)}</td><td class="r">${fmt(t.total)}</td></tr>`).join('')}
    </tbody></table>
    <h3>Pengeluaran</h3>
    <table><thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Jumlah</th></tr></thead><tbody>
    ${expenses.map((e) => `<tr><td>${esc(e.date)}</td><td>${esc(e.category)}</td><td>${esc(e.description)}</td><td class="r">${fmt(e.amount)}</td></tr>`).join('')}
    </tbody></table>
  </body></html>`);
}
